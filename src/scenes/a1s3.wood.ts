/**
 * 森. The forest that comes up in one breath: about 240 trees in a wave that runs outwards from the looking stone, a sea of crowns behind
 * them up to the horizon, and the crowns she walks on. All of it follows one number, the radius of the wave in metres.
 *
 *   const wood = new Wood(ctx, { word, height });     // invisible, costs nothing
 *   wood.show(true); wood.wave = 12;                   // every tree within 12 m of the stone is up or on its way
 *   wood.front = false;                                // the trees between the lens and the clearing (only wanted from above)
 */
import { Vector4, type Mesh, type RawShaderMaterial } from 'three';
import type { SceneCtx, Placement } from '../core/scene';
import { depthMaterial, worldMaterial } from '../core/materials';
import { Geo, clamp, lerp, rng, TAU, type Rng, type V2, type V3 } from '../kit/geo';
import { Leaves, leafMaterial, Nature, PAL } from '../kit/nature';
import { pad } from '../kit/nature/trees';
import { AT, Y } from './a1s3.plan';

const OVER = /* glsl */ `float over(float k) { k = clamp(k, 0., 1.) - 1.; return 1. + 2.9 * k * k * k + 1.9 * k * k; }`;
const HEAD = `uniform vec4 uWood;\n${OVER}`; // xz of the stone, radius of the wave, metres a tree needs to grow
/** One tree is 1 high, foot at the origin. sway marks the crown. */
const TREE = /* glsl */ `
  { vec3 foot = instanceMatrix[3].xyz, q = position, old = (instanceMatrix * vec4(q, 1.)).xyz; float g = (uWood.z - distance(foot.xz, uWood.xy)) / uWood.w, up = over(g / .62);
    if (aux.y > 20.) { float s = g < .30 ? 0. : over((g - .30) / .55); vec3 C = vec3(0., .80, 0.); q = C + (q - C) * s; q.y += (up - 1.) * .80; } else { q.y *= up; q.xz *= mix(.3, 1., clamp(g * 1.4, 0., 1.)); }
    if (g <= 0.) q *= 0.;
    wp += (instanceMatrix * vec4(q, 1.)).xyz - old; }`;
/** The lower edge of a cushion is leaves, not a line: whole leaves of the painted pattern are left out there. */
const EDGE = /* glsl */ `
  if (kind == 1 && vAux.y > .04) { float near = smoothstep(9., 26., 900. / dep), e = smoothstep(.40, .84, uv.y) * near; vec4 lf = textureLod(uNoise, vec2(dot(W.xz, vec2(-uFwd.z, uFwd.x)), W.y) * 1.05 + nf.rg * .05, 0.);
    if (lf.a < e * .96) discard; ao -= .18 * smoothstep(.45, .8, uv.y); line *= 1. - .82 * smoothstep(.30, .52, uv.y) * near; }`; // and hardly any outline there: black rings round every hole look like burnt lace
const CARD = /* glsl */ `{ float g = (uWood.z - distance(iPos.xz, uWood.xy)) / uWood.w - .42 - iRot.z * .35, s = g <= 0. ? 0. : over(g / .42); c += normalize(iNor.xyz - 128.) * (s - 1.) * .7; gr *= s; }`;

type Tone = 0 | 1 | 2 | 3;
const TONES: readonly { heart: string; leaf: readonly string[] }[] = [
  { heart: '#bf4128', leaf: PAL.maple.autumn }, { heart: '#d9672f', leaf: ['#cf4c28', '#dd612f', '#e67c35', '#ee9a41', '#f3b552', '#f6c873'] },
  { heart: '#dd9a3a', leaf: PAL.gold.autumn }, { heart: '#38775f', leaf: ['#2f7461', '#3f8a6e', '#579b74', '#6fae80'] },
];
/** A crown is a heap of small cushions: x, y, z of the middle, radius across and up, for a tree 1 high with a crown of radius 1. */
type Cushion = readonly [number, number, number, number, number];
const FULL: readonly Cushion[] = [[0.05, 0.875, 0.02, 0.56, 0.115], [0.56, 0.755, 0.20, 0.50, 0.10], [-0.30, 0.765, 0.52, 0.50, 0.10], [-0.48, 0.74, -0.32, 0.52, 0.10], [0.24, 0.75, -0.56, 0.48, 0.095], [0.62, 0.635, -0.30, 0.38, 0.07], [-0.64, 0.625, 0.26, 0.38, 0.07], [0.22, 0.62, 0.64, 0.38, 0.07]];
const FAR: readonly Cushion[] = [[0.0, 0.87, 0.05, 0.62, 0.115], [0.50, 0.755, 0.24, 0.58, 0.10], [-0.50, 0.745, -0.06, 0.58, 0.10], [0.06, 0.74, 0.52, 0.54, 0.095]];
interface Tree { x: number; z: number; y: number; h: number; r: number; tone: Tone; yaw: number; far?: boolean }

export class Wood {
  private readonly u: { uWood: { value: Vector4 } };
  private readonly v = { uWood: { value: new Vector4(AT.lift[0], AT.lift[2], 400, 11) } };
  private readonly all: Mesh[] = [];
  private readonly near: Mesh[] = [];
  /** What throws their shadows: [the wood, the trees in front]. */
  private readonly casts: Mesh[] = [];
  private on = false; private fr = true;
  get wave(): number { return this.u.uWood.value.z; }
  set wave(r: number) { this.u.uWood.value.z = r; }
  /** The same for the trees between the lens and the clearing: they come up a moment later, towards us. */
  set waveFront(r: number) { this.v.uWood.value.z = r; }
  get front(): boolean { return this.fr; }
  set front(v: boolean) { this.fr = v; for (const m of this.near) m.visible = this.on && v; this.casts[0].visible = this.on; this.casts[1].visible = this.on && v; this.ctx.app.shadows.dirty = true; }
  show(v: boolean): void { this.on = v; for (const m of this.all) m.visible = v; this.front = this.fr; }

  private readonly mats;
  /** xz of the stone, radius of the wave, metres a tree needs to grow. Shared with everything that makes room for the new wood. */
  static waveUniform(): { value: Vector4 } { return { value: new Vector4(AT.lift[0], AT.lift[2], 0, 11) }; }
  constructor(private readonly ctx: SceneCtx, private readonly o: { word: number; height: (x: number, z: number) => number; wave: { value: Vector4 } }) {
    this.u = { uWood: o.wave };
    this.mats = [this.u, this.v].map((u) => ({ mat: ctx.own(worldMaterial({ inst: true, uniforms: u, head: HEAD, vert: TREE, surface: EDGE })), dep: ctx.own(depthMaterial({ inst: true, uniforms: u, head: HEAD, vert: TREE })), card: ctx.own(leafMaterial({ uniforms: u, head: HEAD, leaf: CARD })) }));
  }

  /** Builds everything. A few breaths. */
  async build(): Promise<this> {
    const { ctx } = this, r = rng(77), trees: Tree[] = [], front: Tree[] = [];
    const taken: [number, number, number][] = [[AT.ringG[0], AT.ringG[2], 2.4], [0, 3, 1.8], [AT.r1[0], AT.r1[2], 2.6], [AT.r2[0], AT.r2[2], 2.6], [AT.r3[0], AT.r3[2], 3.0], [AT.lift[0], AT.lift[2], 1.9], [AT.cedar[0], AT.cedar[2], 1.8], [AT.echo[0], AT.echo[2], 3.4], [AT.mori[0], AT.mori[2], 2.2], [AT.exit[0], AT.exit[2], 4.2], [AT.bench[0], AT.bench[2], 1.6], [AT.tunnel[0], AT.tunnel[2] + 1.6, 2.6]];
    const free = (x: number, z: number, d: number): boolean => {
      for (const [a, b, q] of taken) if ((a - x) * (a - x) + (b - z) * (b - z) < q * q) return false;
      for (let i = 0; i < n; i++) { const p = xs[i] - x, q = zs[i] - z; if (p * p + q * q < d * d) return false; }
      return true;
    };
    const xs = new Float64Array(400), zs = new Float64Array(400), put = (to: Tree[], t: Tree): void => { xs[n] = t.x; zs[n++] = t.z; to.push(t); }; let n = 0; // feet of all trees so far
    const strew = (to: Tree[], count: number, d: number, box: readonly [number, number, number, number], y: (x: number, z: number) => number, top: number, ok: (x: number, z: number) => boolean = () => true, far = false) => {
      for (let k = 0, t = 0; k < count && t < count * 30; t++) { const x = r.range(box[0], box[2]), z = r.range(box[1], box[3]); if (!ok(x, z) || !free(x, z, d)) continue; const g = y(x, z), h = Math.max(3.2, top - g + r.range(-0.9, 0.7)), q = r(); put(to, { x, z, y: g, h, r: r.range(1.45, 2.1) * (0.85 + h * 0.02), tone: q < 0.42 ? 0 : q < 0.74 ? 1 : q < 0.90 ? 2 : 3, yaw: r() * TAU, far }); k++; }
    };
    const H = this.o.height, deep = () => 0.4;
    // The crowns she walks on, from the stone to the cliff: flat ones, close together.
    this.path.forEach(([x, z], i) => { put(trees, { x, z, y: H(x, z), h: Y.top - 0.16 - H(x, z), r: 1.75, tone: (i % 2) as Tone, yaw: i * 2.1 }); });
    strew(trees, 34, 2.5, [-9.5, -13, 10.5, -0.5], H, 8.2, (x, z) => Math.abs(x) > 3.2 || z < -8.5);
    strew(trees, 26, 2.6, [-21, -9.5, -9, 4.6], H, 9.6, (x, z) => x < -10.5 || z < -2);
    strew(trees, 22, 2.7, [12, -12, 25, 3], H, 9.2);
    strew(trees, 62, 2.6, [-34, -46, 2, -14.5], deep, 8.6, undefined, true); strew(trees, 22, 3, [9.8, -26, 26, -14], H, 13.2, (x, z) => x > 12.5 || z < -20); strew(trees, 16, 3, [-2, -48, 26, -26], deep, 9.4, undefined, true);
    // between the lens and the clearing: only wanted when she looks down on them
    strew(front, 52, 2.35, [-19, 2.6, 23, 25], H, 8.3);
    for (const t of trees) if (t.x > -11 && t.x < 13 && t.z > -9 && t.z < 0.2) this.trunks.push([t.x, t.z]);
    await ctx.breathe();
    await this.plant(trees, r, this.all); await this.plant(front, r, this.near); this.all.push(...this.near); await ctx.breathe();
    this.sea(r); await ctx.breathe();
    // the floor of the wood behind: dark, so that the gaps between the trunks have a depth
    const f = new Geo(9); f.sheet(10, 9, (u, v) => { const x = -52 + u * 57, z = -13.2 - v * 74; return [x, 0.5 + 0.5 * Math.sin(x * 0.4) * Math.sin(z * 0.3), z]; }, { color: '#6e3626', kind: 'ground', word: this.o.word, line: 'thin' }).shade(0.7, 1); this.all.push(ctx.add(f, { shadow: false }));
    this.show(false);
    return this;
  }
  /** Feet of the trees that stand where people walk. */
  readonly trunks: V2[] = [];
  /** Middle of the way over the crowns, from the stone to the cliff. */
  readonly path: readonly V2[] = [[0.25, -4.1], [0.75, -6.0], [1.35, -7.9], [2.05, -9.8], [2.75, -11.6]];

  private async plant(list: readonly Tree[], r: Rng, to: Mesh[]): Promise<void> {
    const { ctx } = this, M = this.mats[to === this.near ? 1 : 0];
    for (const far of [false, true]) for (let tone = 0; tone < 4; tone++) {
      const mine = list.filter((t) => t.tone === tone && !!t.far === far); if (!mine.length) continue;
      const g = new Geo(31 + tone), id = g.newId(), wood = g.newId(), C = TONES[tone];
      g.tube([[0, -0.03, 0], [0.03, 0.3, 0], [-0.03, 0.62, 0], [0.02, 0.86, 0]], (t) => 0.127 * (1.25 - 0.75 * t), { sides: 6, color: '#6a4338', kind: 'wood', id: wood, caps: false, line: 'thin' });
      if (!far) for (const s of [1, -1]) g.tube([[0, 0.56, 0], [s * 0.36, 0.63, 0.05], [s * 0.72, 0.70, 0.10]], (t) => 0.062 * (1 - 0.6 * t), { sides: 4, color: '#6a4338', kind: 'wood', id: wood, caps: false, line: 'thin' });
      (far ? FAR : FULL).forEach((c, i) => pad({ g } as Nature, [c[0], c[1], c[2]], c[3], c[4], c[3] * 0.94, { color: C.heart, id, seed: i + tone * 3, sway: 0.16, low: 0.42, nu: 7, amp: 0.12, lobes: far ? 4 : 5 }));
      g.all().paint({ word: this.o.word });
      to.push(ctx.instances(g, mine.map((t): Placement => ({ at: [t.x, t.y, t.z], yaw: t.yaw, scale: [t.r, t.h, t.r], bright: r.range(0.92, 1.1) })), { material: M.mat, shadow: false })); await ctx.breathe();
    }
    this.casts.push(this.shade(list, M)); await ctx.breathe();
    const l = new Leaves();
    for (const t of list) {
      const C = TONES[t.tone].leaf, cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), P = t.far ? FAR : FULL, m = t.far ? 22 : 62;
      for (let i = 0; i < m; i++) { // most of them along the lower edges, where a cushion ends in leaves
        const c = P[i % P.length], a = r() * TAU, v = r.chance(0.7) ? r.range(-0.30, 0.22) : r.range(0.2, 0.95), e = Math.sqrt(Math.max(0, 1 - v * v)), q = r.range(0.97, 1.16), x = Math.cos(a) * e, z = Math.sin(a) * e;
        const px = (c[0] + x * c[3] * q) * t.r, pz = (c[2] + z * c[3] * 0.94 * q) * t.r, hi = clamp(v * 0.45 + 0.40 + (c[1] - 0.75) * 0.7 + r.bell() * 0.26, 0, 0.999), nx = x * cs + z * sn, nz = z * cs - x * sn;
        l.add([t.x + px * cs + pz * sn, t.y + (c[1] + v * c[4] * q * 1.04) * t.h, t.z + pz * cs - px * sn], r.range(0.105, 0.175), { shape: 'maple', color: C[Math.floor(hi * C.length)], shade: clamp(0.42 + v * 0.5 + (c[1] - 0.75), 0.1, 1), rot: r() * TAU, thin: r() * 0.4, normal: [nx * 0.9, v * 0.8 + 0.4, nz * 0.7 + 0.2], sway: 0.3, word: this.o.word, id: 0 });
      }
    }
    to.push(ctx.add(l.bake(), { material: M.card, shadow: false }));
  }

  /** One plain tree of 120 triangles for every painted one of 630 throws the shadows, all of them in one call: nobody can tell, and the light redraws them in every frame while the wood grows. */
  private shade(list: readonly Tree[], M: { mat: RawShaderMaterial; dep: RawShaderMaterial }): Mesh {
    const g = new Geo(52), { ctx } = this;
    g.tube([[0, -0.03, 0], [0.02, 0.86, 0]], (t) => 0.127 * (1.25 - 0.75 * t), { sides: 5, kind: 'wood', caps: false });
    for (const [x, y, z, r, up] of FULL) g.lathe([[0, -up * 0.45], [r, up * 0.12], [0, up]], { sides: 7, crease: 180, sway: 0.16 }).move(x, y, z);
    const m = ctx.instances(g, list.map((t): Placement => ({ at: [t.x, t.y, t.z], yaw: t.yaw, scale: [t.r, t.h, t.r] })), { material: M.mat, depth: M.dep });
    m.visible = false; return ctx.castStill.children[ctx.castStill.children.length - 1] as Mesh;
  }

  /** Crowns to the horizon, the further the calmer. */
  private sea(r: Rng): void {
    const { ctx } = this;
    for (const [k, col] of (['#cb552d', '#e08c3d', '#bb4429', '#e6ab4c'] as const).entries()) {
      const s = new Geo(60 + k), id = s.newId(), mine: Placement[] = [];
      pad({ g: s } as Nature, [0, 0, 0], 0.72, 0.62, 0.72, { color: col, id, lobes: 4, seed: 3 + k, sway: 0.08, low: 0.5, nu: 8, amp: 0.18 }); pad({ g: s } as Nature, [0.55, -0.16, 0.38], 0.52, 0.42, 0.5, { color: col, id, lobes: 4, seed: 6 + k, sway: 0.08, low: 0.5, nu: 7, amp: 0.18 });
      s.all().paint({ word: this.o.word, line: 'thin' });
      const N = [84, 78, 72, 30][k];
      for (let i = 0; i < N; i++) {
        const d = 24 + Math.pow(r(), 1.55) * 210, a = r.range(-2.35, 0.75), x = Math.sin(a) * d * 0.95, z = -Math.cos(a) * d - 4; if (z > -24 && x > -30 && x < 26) continue; const w = lerp(2.5, 8.6, clamp(d / 200, 0, 1)) * r.range(0.8, 1.3);
        mine.push({ at: [x, 6.9 + r.range(-0.8, 0.9) - d * 0.012 + Math.sin(x * 0.05 + z * 0.03) * 1.5, z], scale: [w, w * 0.46, w], yaw: r() * TAU, bright: r.range(0.9, 1.12) });
      }
      const m = ctx.instances(s, mine, { material: this.mats[0].mat, shadow: false }); m.frustumCulled = false; this.all.push(m);
    }
  }
}
export type { V3 };
