/**
 * a3c: one cat, in six shapes. It goes into each of them by itself, is comfortable there, and bored. Never a sound of pain, never a face that is not a cat's.
 *
 *   枚 a rug with ears that ripples when it walks      本 front half here, back half there          羽 small wings; it does not come when it is called
 *   杯 a cup, full to the brim with cat                匹 a cat                                      人 two legs, a cap, glasses, and no time
 *
 *   const cat = new LostCats(ctx, C.cat);   await cat.become('枚', true);   cat.who.walkTo(...)      // who = the one that is on stage now
 */
import type { Mesh, RawShaderMaterial } from 'three';
import { Cat, CAT_RIG } from '../chars/cat';
import { Skin } from '../chars/clay';
import { bump, hold, Performer, ramp, wave, type Clips } from '../chars/perform';
import type { Actor } from '../core/actor';
import { INK, PIGMENT as P } from '../core/look-palette';
import { puppetMaterials, worldMaterial } from '../core/materials';
import { Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { CH_ALWAYS, circle, curve, Geo, type Brush, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';

const CREAM = '#f6ecd8', SOFT = '#d98a43', DARK = '#4a3b38', PINK = '#eab7a2';

// ───────────────────────────────────────── the real one: long, upright, with wings

type Long = 'stretch';
export type LostAct = 'upright' | 'upsit' | 'hurry' | 'rap' | 'glasses' | 'inspect' | 'unlock' | 'fly' | 'perchup' | 'longst' | 'wiggle' | 'nosein' | 'shakeoff' | 'carry';

export class LostCat extends Cat {
  /** Metres between its front half and its back half. */ long = 0; private longV = 0; private longNow = 0;
  /** 0..1 */ wings = 0; cap = 0; specs = 0;
  readonly u = { uCat: { value: new Float32Array(8) } };
  readonly extras: Mesh;
  constructor(ctx: SceneCtx, o: { word: number; scale?: number }) {
    super({ ...o, rings: 44 }); this.spring(70, 1, 'chest');
    // between the halves it hangs through a little, and purrs: a wave runs along it
    this.body.reskin({ head: 'uniform vec4 uCat[2];', uniforms: this.u, vert: `if (uCat[0].x > .02 && bone.z > .5 && bone.x < .5) { float q = bone.z / 255., L = uCat[0].x, s = q * L, e = smoothstep(0., .1, q) * smoothstep(1., .9, q); wp.y += -uCat[0].y * 4. * q * (1. - q) + L * .0042 * sin(q * 34. - uTime * 15.) * e - uCat[1].y * .13 * exp(-pow((q - uCat[1].x) * L / .55, 2.)) * e;
      float up = position.y - .175 + .02 * sin(s * 9.), side = position.x; float k1 = smoothstep(.16, .0, abs(s - .30 * L) - .075 * L) * smoothstep(-.03, .02, up - side * .5), k2 = smoothstep(.16, .0, abs(s - .56 * L) - .10 * L) * smoothstep(-.05, .0, up + side * .6), k3 = smoothstep(.14, .0, abs(s - .80 * L) - .05 * L) * smoothstep(-.04, .01, up - side * .3), on = smoothstep(.3, .9, L);
      vec3 pc = mix(vec3(.965, .925, .847), vec3(.29, .231, .22), max(k1, k3)); pc = mix(pc, vec3(.851, .541, .263), k2); col.rgb = mix(col.rgb, pc, on); }` });
    const uJ = (this.body.mesh.material as RawShaderMaterial).uniforms.uJ.value as Float32Array, g = new Geo(62), j = CAT_RIG.id;
    // wings (kind 1, 2), cap (3), glasses and a bunch of keys (4)
    const mark = (v0: number, k: number, at: V3): void => { for (let v = v0; v < g.nv; v++) { g.uvs[v * 2] = k; g.uvs[v * 2 + 1] = at[1]; g.bon[v * 4 + 2] = 0; } };
    for (const s of [1, -1] as const) { const v0 = g.nv, br: Brush = { color: P.gofun, kind: 'cloth', word: CH_ALWAYS, joint: j.chest, line: 'bold' }; const o: [number, number][] = [[0, -0.03], [0.10, -0.075], [0.17, -0.04], [0.21, -0.055], [0.26, 0], [0.305, -0.005], [0.35, 0.09], [0.29, 0.135], [0.16, 0.115], [0, 0.05]]; g.group(() => { g.plate(s > 0 ? o : o.map(([x, y]) => [-x, y] as [number, number]).reverse(), 0.018, { ...br, bevel: 0.005 }); for (const x of [0.09, 0.16, 0.23]) g.rod([s * x, -0.035, 0.012], [s * (x + 0.04), 0.06, 0.012], 0.0035, { color: INK.grey, sides: 4, word: CH_ALWAYS, joint: j.chest, line: 'thin' }); }).rotX(-0.9).move(s * 0.05, 0.285, 0.03); mark(v0, s > 0 ? 1 : 2, [0, 0.285, 0]); }
    { const v0 = g.nv, y = 0.395, b: Brush = { color: P.indigo, kind: 'cloth', word: CH_ALWAYS, joint: j.head, line: 'bold' }; g.group(() => { g.lathe([[0.078, 0], [0.082, 0.004], [0.084, 0.030], [0.104, 0.050], [0.102, 0.062], [0.07, 0.076], [0, 0.080]], { sides: 18, ...b, crease: 34 }); g.cyl(0.085, 0.086, 0.020, { sides: 18, caps: false, ...b, color: P.goldLeaf, kind: 'metal' }).move(0, 0.006, 0); g.sheet(8, 2, (u, v) => { const a = (u - 0.5) * 2.0, r = 0.08 + v * 0.045 * Math.cos(a * 0.75); return [Math.sin(a) * r, 0.004 - v * 0.018, Math.cos(a) * r]; }, { ...b, color: '#241d26', double: true }); g.sphere(0.012, { ...b, color: P.goldLeaf, seg: 7 }).move(0, 0.040, 0.094); }).rotX(-0.10).move(0, y, 0.19); mark(v0, 3, [0, y, 0]); }
    { const v0 = g.nv, b: Brush = { ...{ color: P.goldLeaf, kind: 'metal' as const }, word: CH_ALWAYS, joint: j.head, line: 'thin' }; for (const s of [1, -1]) g.tube(circle(0.034, 14).map(([x, y]) => [s * 0.045 + x, 0.308 + y, 0.318] as V3), 0.0042, { ...b, closed: true, sides: 5 }); g.rod([-0.012, 0.312, 0.318], [0.012, 0.312, 0.318], 0.004, b); mark(v0, 4, [0, 0.308, 0]); }
    const [m] = puppetMaterials(uJ, { head: '//CATEX', uniforms: this.u, vert: `{ float k = uv.x; vec3 q = position; float a = k < 2.5 ? uCat[0].z : k < 3.5 ? uCat[0].w : max(uCat[0].w * 2. - 1., 0.); vec3 piv = vec3(k < 1.5 ? .05 : k < 2.5 ? -.05 : 0., uv.y, k < 2.5 ? .03 : .2);
      if (k < 2.5) { float s = k < 1.5 ? 1. : -1., b = s * (sin(uTime * 13.) * .7 + .15), c = cos(b), d = sin(b); vec2 r = q.xy - piv.xy; q.xy = piv.xy + vec2(r.x * c - r.y * d, r.x * d + r.y * c); } q = piv + (q - piv) * a; wp = joint(bone.x) * vec4(q, 1.); }` });
    ctx.own(perStage(m, '//CATEX', 'uniform vec4 uCat[2];', '')); this.extras = ctx.prop(g, { material: m, shadow: false }); this.extras.frustumCulled = false;
    const G = this.g, self = this as unknown as { clips: Record<string, unknown>; seat(k: number): void };
    const up = (k = 1): void => { G.hips.rx = -1.32 * k; G.hips.y = 0.062 * k; G.hips.z = 0.09 * k; G.chest.rx = 0.05 * k; G.thighL.rx = G.thighR.rx = 1.30 * k; G.footL.rx = G.footR.rx = 0.06 * k; G.neck.rx = 0.52 * k; G.head.rx = 0.74 * k; G.foreL.rx = G.foreR.rx = 0.92 * k; G.foreL.rz = 0.24 * k; G.foreR.rz = -0.24 * k; this.tail(-1.0 * k, 0.32, 0.5); };
    const more: Record<LostAct, { d: number; f: (p: Cat, t: number) => void; k?: number; walk?: boolean; eyes?: boolean; loop?: boolean }> = {
      // on two legs, one paw behind its back. It looks at a watch that it does not have
      upright: { d: 0, f: (_p, t) => { up(); const w = hold(t % 5.2, 1.2, 1.5, 2.6, 2.9); G.hips.rz = 0.03 * wave(t, 0.4); G.foreR.rx += -0.9 * w; G.pawR.rx = -0.9 * w; G.head.rx += 0.30 * w; G.head.ry = -0.35 * w; G.footL.rx += -0.35 * bump(t % 1.1, 0, 0.3); } },
      upsit: { d: 0, f: (_p, t) => { up(); G.hips.y = -0.06; G.thighL.rx = 0.05; G.thighR.rx = 0.25; G.footL.rx = 1.1; G.footR.rx = 0.8 + 0.25 * wave(t, 0.8); G.head.ry = 0.5 * wave(t, 0.09); const w = hold(t % 6, 2, 2.3, 3.4, 3.7); G.foreR.rx += -0.9 * w; G.head.rx += 0.25 * w; } },
      hurry: { d: 0, f: (_p, t) => { up(); G.foreL.rx += 0.55 * wave(t, 1.9); G.foreR.rx -= 0.55 * wave(t, 1.9); G.thighL.rx -= 0.5 * wave(t, 1.9); G.thighR.rx += 0.5 * wave(t, 1.9); G.hips.y += 0.014 * Math.abs(wave(t, 1.9)); G.hips.rx += 0.10; } },
      rap: { d: 1.8, f: (_p, t) => { up(); const k = hold(t, 0.1, 0.35, 1.4, 1.7), n = Math.max(0, wave(t - 0.3, 2.6)) * hold(t, 0.35, 0.4, 1.3, 1.35); G.foreR.rx += -1.25 * k + 0.35 * n; G.pawR.rx = -0.4 * k; }, k: 1.6, eyes: false },
      glasses: { d: 2.4, f: (_p, t) => { up(); const k = hold(t, 0.2, 0.6, 1.8, 2.2); G.foreL.rx += -1.9 * k; G.foreR.rx += -1.9 * k; G.pawL.rx = G.pawR.rx = -0.7 * k; G.head.rx += 0.18 * k; }, k: 1.4, eyes: false },
      inspect: { d: 3.6, f: (_p, t) => { up(); G.head.rx += -0.30 * hold(t, 0.2, 0.6, 1.2, 1.7) + 0.42 * hold(t, 1.4, 2.1, 2.8, 3.3); G.head.ry = 0.10 * wave(t, 0.5); this.lids(0.62); }, eyes: false },
      unlock: { d: 1.6, f: (_p, t) => { up(); const k = hold(t, 0.1, 0.4, 1.2, 1.5); G.foreR.rx += -1.15 * k; G.foreR.rz -= 0.5 * bump(t, 0.6, 1.0); G.hips.rx += 0.10 * k; }, k: 1.6, eyes: false },
      fly: { d: 0, f: (_p, t) => { G.hips.rx = -0.10 + 0.05 * wave(t, 0.7); for (const q of [G.foreL, G.foreR]) q.rx = -0.75 + 0.12 * wave(t, 1.1); G.thighL.rx = G.thighR.rx = 0.65 + 0.12 * wave(t, 1.3); G.footL.rx = G.footR.rx = 0.5; this.tail(0.2, 0.15, 0.3 * wave(t, 0.8)); this.lids(0.62); }, eyes: true },
      perchup: { d: 0, f: (_p, t) => { self.seat(1); const b = wave(t, 0.26); G.chest.rx += b * 0.01; this.tail(-0.75, -0.25, 0.25 * wave(t, 0.21)); this.lids(0.5); } },
      longst: { d: 0, f: (_p, t) => { this.tail(0.5 + 0.1 * wave(t, 0.3), 0.2, 0.3 * wave(t, 0.23)); G.neck.rx = 0.05; const l = hold(t % 6.4, 1.0, 1.5, 3.2, 3.7); G.head.ry = 2.35 * l; G.neck.ry = 0.35 * l; this.lids(0.7); G.thighL.rx = 0.5 * bump(t % 3.7, 3.0, 3.5); } },
      wiggle: { d: 1.2, f: (_p, t) => { G.hips.rz = 0.25 * wave(t, 3) * hold(t, 0, 0.2, 0.9, 1.1); G.hips.y = -0.03 * hold(t, 0, 0.2, 0.9, 1.1); this.wideEyes(0.2); }, eyes: false, k: 1.6 },
      nosein: { d: 2.6, f: (_p, t) => { const k = hold(t, 0.2, 0.7, 2.0, 2.4); G.neck.rx = 0.5 * k; G.head.rx = 0.3 * k; G.chest.z = 0.10 * k; G.chest.y = -0.02 * k; this.tail(0.8 * k, 0.1, 0.8 * wave(t, 1.4) * k); }, eyes: false },
      shakeoff: { d: 1.0, f: (_p, t) => { const k = hold(t, 0.05, 0.15, 0.7, 0.95), s = wave(t, 7) * k; G.head.rz = 0.45 * s; G.neck.rz = 0.2 * s; G.chest.rz = -0.18 * s; G.hips.rz = 0.14 * s; this.tail(0.5, 0.2, s); this.lids(0.1 + 0.9 * (1 - k)); }, eyes: false, k: 2 },
      carry: { d: 0, f: (_p, t) => { self.seat(1); G.head.rx -= 0.12; this.tail(-0.4, 0.05, 1.05 + 0.2 * wave(t, 0.3)); } },
    };
    Object.assign(self.clips, more);
  }
  /** Any act of its own, or of any cat. */
  do(a: LostAct | Parameters<Cat['play']>[0], o?: { speed?: number }): Promise<boolean> { return this.play(a as never, o); }
  pose(a: LostAct | Parameters<Cat['settle']>[0]): this { this.settle(a as never); return this; }
  override set visible(on: boolean) { super.visible = on; if (this.extras) this.extras.visible = on; } override get visible(): boolean { return super.visible; }
  protected override face(dt: number): void {
    super.face(dt); // the front half goes away by itself, like something on a very good spring
    const h = Math.min(dt, 0.05); this.longV = (this.longV + (this.long - this.longNow) * 62 * h) / (1 + 7.5 * h); this.longNow += this.longV * h; const L = Math.max(0, this.longNow), u = this.u.uCat.value; if (L > 0.004) this.g.chest.z += L / this.scale;
    u[0] = L; u[1] = L * 0.028 + Math.min(0.1, Math.abs(this.longV) * 0.012); u[2] = this.wings; u[3] = this.cap; u[4] = this.stood; u[5] = this.weight; this.extras.visible = this.visible && (this.wings > 0.01 || this.cap > 0.01);
  }
  /** Somebody stands on it, 0..1, and where: 0 = at its tail, 1 = at its shoulders. */ weight = 0; stood = 0.5;
  get stretched(): number { return this.longNow; }
  snapLong(m: number): void { this.long = this.longNow = m; this.longV = 0; this.cutNow = true; }
}
export type { Long };

// ───────────────────────────────────────── the face, for the two that are built anew

type FaceJ = { head: number; jaw: number; eyeL: number; eyeR: number; earL: number; earR: number };
/** The same face as in src/chars/cat.ts, where it is explained; at the same place: middle of the head (0, .308, .205). */
export function face(g: Geo, j: FaceJ, w: number): void {
  const fur: Brush = { color: CREAM, kind: 'cloth', word: w, line: 'bold' }, ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS };
  const head = g.sphere(0.098, { ...fur, seg: 16, joint: j.head, id: g.newId() }).scale(1.16, 0.92, 0.94).move(0, 0.308, 0.205), hid = g.aux[head.v0 * 4 + 3];
  head.tint((x, y) => (x > 0.012 && y > 0.322 ? DARK : x < -0.030 && y > 0.332 ? SOFT : undefined)); const s = new Skin(g, head);
  for (const k of [1, -1]) {
    const E = k > 0 ? j.eyeL : j.eyeR, x = k * 0.046, e = g.newId(), c = k > 0 ? DARK : SOFT, J = k > 0 ? j.earL : j.earR, a: V3 = [k * 0.022, 0.378, 0.205], b: V3 = [k * 0.103, 0.340, 0.190], d: V3 = [k * 0.062, 0.360, 0.160], tp: V3 = [k * 0.082, 0.445, 0.188];
    s.drop(x, 0.316, 0.0175, 0.0165, { ...ink, joint: E, id: e, up: 0.001 }); s.drop(x + 0.006, 0.3225, 0.0056, 0.0056, { ...ink, color: INK.paper, joint: E, id: e, up: 0.0062, seg: 6 }); g.sphere(0.027, { ...fur, seg: 9, joint: j.head, id: hid }).scale(1.05, 0.80, 0.9).move(k * 0.019, 0.279, 0.290);
    const ear = (...q: V3[]) => g.poly(k > 0 ? q : q.reverse(), { ...fur, color: c, joint: J, id: e }); ear(a, b, tp); ear(b, d, tp); ear(d, a, tp); g.poly(((q: V3[]) => (k > 0 ? q : q.reverse()))([[k * 0.036, 0.378, 0.2075], [k * 0.090, 0.352, 0.1965], [k * 0.079, 0.422, 0.1935]]), { ...fur, color: PINK, joint: J, id: e });
    for (const q of [0, 1]) g.tri([k * 0.036, 0.283 - q * 0.010, 0.306], [k * 0.036, 0.2855 - q * 0.010, 0.306], [k * (0.112 - q * 0.004), 0.290 - q * 0.026, 0.285], { ...ink, joint: j.head, double: true, id: 0 });
  }
  g.sphere(0.0085, { ...ink, color: '#8a4a42', word: w, seg: 6, joint: j.head }).scale(1.25, 0.75, 0.8).move(0, 0.2905, 0.3165); g.sphere(0.024, { ...fur, seg: 8, joint: j.jaw, id: hid }).scale(1.15, 0.62, 0.95).move(0, 0.264, 0.280);
}

// ───────────────────────────────────────── 枚, a rug with ears

const NS = 9, Z0 = -0.62, Z1 = 0.40, SPINE = Array.from({ length: NS }, (_, i) => Z0 + ((Z1 - Z0) * i) / (NS - 1));
const FLAT_RIG = new Rig([['root', null, [0, 0, 0]], ...SPINE.map((z, i) => [`s${i}`, 'root', [0, 0.012, z]] as const), ['head', 'root', [0, 0.02, 0.42]], ['jaw', 'head', [0, 0.02, 0.62]], ['eyeL', 'head', [0.066, 0.05, 0.58]], ['eyeR', 'head', [-0.066, 0.05, 0.58]], ['earL', 'head', [0.10, 0.03, 0.50]], ['earR', 'head', [-0.10, 0.03, 0.50]], ['t1', 's0', [0, 0.012, -0.62]], ['t2', 't1', [0, 0.012, -0.80]], ['t3', 't2', [0, 0.012, -0.98]]] as [string, string | null, V3][]);
export type FlatAct = 'rug' | 'peer' | 'folded' | 'slip' | 'hang';

export class FlatCat extends Performer<string, FlatAct> {
  constructor(o: { word: number; scale?: number }) {
    const g = new Geo(63).paint({ line: 'bold' }), j = FLAT_RIG.id, w = o.word, fur: Brush = { color: CREAM, kind: 'cloth', word: w }, ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS }, id = g.newId(); g.boned = true;
    const half = (z: number): number => { const t = (z - Z0) / (Z1 - Z0); return 0.235 + 0.055 * Math.sin(t * 9.4 + 0.6) - 0.10 * Math.max(0, t - 0.86) / 0.14 - 0.12 * Math.max(0, 0.08 - t) / 0.08; };
    const coat = (x: number, z: number): string => (z < -0.24 && x < 0.16 - 0.25 * Math.max(0, z + 0.36) ? DARK : z > -0.10 && z < 0.26 && x > -0.09 + 0.10 * Math.sin(z * 14) ? SOFT : CREAM);
    const spineOf = (v: number, z: number): void => { const u = Math.max(0, Math.min(NS - 1.001, ((z - Z0) / (Z1 - Z0)) * (NS - 1))), i = Math.floor(u), q = v * 4; g.bon[q] = j[`s${i}`]; g.bon[q + 1] = j[`s${i + 1}`]; g.bon[q + 2] = Math.round((u - i) * 255); };
    const body = g.sheet(16, 32, (u, v) => { const z = Z1 - v * (Z1 - Z0), h = half(z); return [(u - 0.5) * 2 * h, 0.026 * (1 - (2 * u - 1) ** 6), z]; }, { ...fur, double: false, id }).tint((x, _y, z) => coat(x, z)); for (let v = body.v0; v < body.v1; v++) spineOf(v, g.pos[v * 3 + 2]);
    const rim = Array.from({ length: 56 }, (_, i): V3 => { const t = i / 56, side = t < 0.5 ? 1 : -1, z = t < 0.5 ? Z0 + (Z1 - Z0) * t * 2 : Z1 - (Z1 - Z0) * (t * 2 - 1); return [side * half(z), 0.006, z]; }), hem = g.tube(rim, 0.011, { ...fur, closed: true, sides: 4, id }).tint((x, _y, z) => coat(x, z)); for (let v = hem.v0; v < hem.v1; v++) spineOf(v, g.pos[v * 3 + 2]);
    for (const s of [1, -1]) for (const z of [0.24, -0.46]) { const p = g.sphere(0.075, { ...fur, seg: 10, id }).scale(1.55, 0.16, 1).rotY(s * (z > 0 ? -0.35 : 0.35)).move(s * 0.335, 0.014, z); for (let v = p.v0; v < p.v1; v++) spineOf(v, z); for (const q of [-0.028, 0, 0.028]) { const r = g.rod([s * 0.40, 0.027, z + q], [s * 0.442, 0.02, z + q * 1.2], 0.0035, { ...ink, sides: 4, line: 'thin' }); for (let v = r.v0; v < r.v1; v++) spineOf(v, z); } }
    // the head lies on its chin and looks at the ceiling: face on top
    const hid = g.newId(), top = 0.032; g.sphere(0.15, { ...fur, seg: 20, joint: j.head, id: hid }).scale(1.18, 0.17, 0.92).move(0, 0.014, 0.55).tint((x, _y, z) => (x > 0.02 && z < 0.55 ? DARK : x < -0.05 && z < 0.53 ? SOFT : undefined));
    for (const k of [1, -1]) {
      const E = k > 0 ? j.eyeL : j.eyeR; g.sphere(0.026, { ...ink, seg: 10, joint: E, id: g.newId() }).scale(1, 0.25, 0.95).move(k * 0.066, top + 0.006, 0.575); g.sphere(0.0085, { color: INK.paper, kind: 'paper', word: CH_ALWAYS, seg: 6, joint: E, line: 'thin' }).scale(1, 0.4, 1).move(k * 0.066 + 0.009, top + 0.014, 0.566);
      g.plate((k > 0 ? [[0.02, 0], [0.125, -0.02], [0.115, 0.115]] : [[-0.115, 0.115], [-0.125, -0.02], [-0.02, 0]]) as [number, number][], 0.012, { ...fur, color: k > 0 ? DARK : SOFT, joint: k > 0 ? j.earL : j.earR }).rotX(-Math.PI / 2).move(0, 0.020, 0.475); g.plate((k > 0 ? [[0.05, 0.008], [0.105, 0], [0.102, 0.075]] : [[-0.102, 0.075], [-0.105, 0], [-0.05, 0.008]]) as [number, number][], 0.004, { ...fur, color: PINK, joint: k > 0 ? j.earL : j.earR, line: 'thin' }).rotX(-Math.PI / 2).move(0, 0.030, 0.475);
      for (const q of [0, 1]) g.rod([k * 0.045, top + 0.004, 0.635 + q * 0.014], [k * 0.185, 0.03, 0.625 + q * 0.034], 0.0032, { ...ink, sides: 4, joint: j.head, line: 'thin' });
      g.sphere(0.030, { ...fur, seg: 8, joint: j.head, id: hid }).scale(1, 0.4, 0.8).move(k * 0.022, top - 0.004, 0.645);
    }
    g.sphere(0.013, { ...ink, color: '#8a4a42', word: w, seg: 7, joint: j.head }).scale(1.25, 0.4, 0.8).move(0, top + 0.008, 0.628);
    const tl = g.ribbon([[0, 0.014, -0.60], [0, 0.014, -0.72], [0, 0.014, -0.86], [0, 0.014, -1.0], [0, 0.014, -1.12]], (t) => 0.085 - 0.03 * t, { ...fur, color: DARK, id }).tint((_x, _y, z) => (z < -1.02 ? CREAM : undefined)); for (let v = tl.v0; v < tl.v1; v++) { const z = g.pos[v * 3 + 2], q = v * 4; g.bon[q] = z > -0.80 ? j.t1 : j.t2; g.bon[q + 1] = z > -0.80 ? j.t2 : j.t3; g.bon[q + 2] = Math.round(255 * Math.max(0, Math.min(1, z > -0.80 ? (-0.70 - z) / 0.1 : (-0.90 - z) / 0.1))); }
    super('cat', FLAT_RIG, g.bake(), 'rug', {}); this.scale = o.scale ?? 1.05; this.speed = 0.85; this.stride = 1e6; this.eyeLevel = 0.1; for (const n of FLAT_RIG.names) this.spring(n[0] === 's' ? 26 : 14, 0.8, n);
  }
  /** Where the spine runs: a line in the plane of its walk, from the tail (0) to the neck (1). */
  private lay(f: (u: number, i: number) => void): void { for (let i = 0; i < NS; i++) f(i / (NS - 1), i); }
  private ripple(t: number, a: number, k: number, v: number): void { this.lay((u, i) => { const s = this.g[`s${i}`], p = u * k - t * v; s.y = a * (0.5 + 0.5 * Math.sin(p)) * (0.35 + 0.65 * Math.sin(u * Math.PI)); s.rx = -a * 0.5 * Math.cos(p) * k * 1.0; }); }
  private lids(k: number): void { this.g.eyeL.sz = this.g.eyeR.sz = Math.max(0.12, k); }
  /** The head goes with the end of the rug (0), or stands up in front of it like a plate on a shelf (1): then one sees what it thinks. */
  private rise(k: number): void { const g = this.g, s = g.s8, e = k * k * (3 - 2 * k); g.s6.y += 0.02 * e; g.s7.y += 0.10 * e; g.s7.rx -= 0.55 * e; s.y += 0.245 * e; s.rx -= 0.95 * e; s.z -= 0.03 * e; g.head.y = s.y * (1 - e) + 0.275 * e; g.head.rx = s.rx * (1 - e) + 1.22 * e; g.head.z = -0.02 * e; g.earL.rx = g.earR.rx = -0.10 * e; }
  protected readonly clips: Clips<never, FlatAct> = {
    rug: { d: 0, f: (p: FlatCat, t) => { p.ripple(t, 0.010, 7, 1.1); p.rise(0.92 + 0.05 * wave(t, 0.16)); p.g.head.ry = 0.10 * wave(t, 0.09); p.lids(0.62 - 0.5 * hold(t % 7, 5, 5.4, 6, 6.4)); p.g.earL.rx = -0.8 * bump(t % 5.1, 0, 0.3); p.g.t3.ry = 0.5 * bump(t % 3.3, 0, 0.6); } },
    // lifts nothing but its head and looks whether anything has happened. No
    peer: { d: 3.2, f: (p: FlatCat, t) => { p.ripple(t, 0.010, 7, 1.1); p.rise(1); const q = 0.55 * hold(t, 0.5, 0.8, 1.3, 1.6) - 0.5 * hold(t, 1.5, 1.8, 2.4, 2.8); p.g.head.ry = q; p.lids(0.7 - 0.5 * hold(t, 2.4, 2.7, 3.0, 3.2)); }, eyes: false },
    // out of a pipe, like a towel
    folded: { d: 0, f: (p: FlatCat, t) => { p.lay((u, i) => { const s = p.g[`s${i}`], leg = u * 3, n = Math.min(2, Math.floor(leg)), q = leg - n, z = n % 2 ? 0.30 - q * 0.42 : -0.12 + q * 0.42; s.z = z - SPINE[i] - 0.05; s.y = 0.02 + n * 0.055 + (q > 0.8 ? 0.02 : 0); s.rx = n % 2 ? Math.PI : 0; }); p.g.head.y = 0.36; p.g.head.z = -0.44; p.g.head.rx = 1.05 + 0.03 * wave(t, 0.2); p.lids(0.5 - 0.4 * hold(t % 6, 3, 3.4, 4.2, 4.6)); }, eyes: false },
    // slides off the bench as if it were made of cloth
    slip: { d: 1.0, f: (p: FlatCat, t) => { const k = bump(t, 0, 1); p.lay((u, i) => { const s = p.g[`s${i}`]; s.y = 0.16 * k * Math.sin(u * Math.PI); s.rx = -0.6 * k * Math.cos(u * Math.PI); }); }, eyes: false, k: 1.4 },
    // over an edge, like a towel to dry
    hang: { d: 0, f: (p: FlatCat, t) => { p.lay((u, i) => { const s = p.g[`s${i}`], over = Math.max(0, u - 0.55) / 0.45; s.rx = 1.45 * Math.min(1, over * 3); s.z = -SPINE[i] + (Z0 + (Z1 - Z0) * Math.min(u, 0.58)) + 0.02 * over; s.y = -(Z1 - Z0) * Math.max(0, u - 0.58) + 0.02 * wave(t, 0.3, u); }); p.g.head.rx = 1.45; p.g.head.y = p.g.s8.y - 0.02; p.g.head.z = p.g.s8.z + (Z1 - 0.42) + 0.03; p.lids(0.5); }, eyes: false },
  };
  protected legs(w: number): void { this.ripple(this.walked * 1.0, 0.075 * w, 9.5, 9.5); this.rise(0.80 * w); this.g.t1.ry = 0.25 * w * Math.sin(this.walked * 7); this.g.t2.ry = 0.3 * w * Math.sin(this.walked * 7 - 1); this.lids(0.6); }
  protected face(_dt: number): void { if (this.eyesOn) { this.g.head.ry += this.lookYaw * 0.35; } }
}

// ───────────────────────────────────────── 杯, a cup of cat

const CUP_RIG = new Rig([['cup', null, [0, 0, 0]], ['dome', 'cup', [0, 0.20, 0]], ['head', 'dome', [0, 0.30, 0.02]], ['jaw', 'head', [0, 0.262, 0.08]], ['eyeL', 'head', [0.046, 0.318, 0.12]], ['eyeR', 'head', [-0.046, 0.318, 0.12]], ['earL', 'head', [0.064, 0.375, 0.03]], ['earR', 'head', [-0.064, 0.375, 0.03]], ['pawL', 'dome', [0.07, 0.25, 0.13]], ['pawR', 'dome', [-0.07, 0.25, 0.13]], ['t1', 'dome', [0.16, 0.26, 0]], ['t2', 't1', [0.24, 0.24, 0]], ['t3', 't2', [0.26, 0.16, 0]]]);
export type CupAct = 'full' | 'steam' | 'tip';
type CJ = (typeof CUP_RIG.names)[number];
export class CupCat extends Performer<CJ, CupAct> {
  /** 0..1: how far it is tipped over, towards the left of the picture (yaw 0). */ tip = 0; /** 1 = full .. 0 = poured out */ full = 1;
  constructor(o: { word: number; scale?: number }) {
    const g = new Geo(64).paint({ line: 'bold' }), j = CUP_RIG.id, w = o.word, fur: Brush = { color: CREAM, kind: 'cloth', word: w }, c: Brush = { color: P.gofun, kind: 'stone', word: CH_ALWAYS, joint: j.cup };
    g.lathe([[0, 0], [0.13, 0], [0.15, 0.025], [0.175, 0.09], [0.195, 0.20], [0.202, 0.225], [0.186, 0.228], [0.175, 0.19], [0, 0.17]], { sides: 24, ...c, crease: 46 }); g.tube(curve([[-0.185, 0.19, 0], [-0.285, 0.195, 0], [-0.29, 0.10, 0], [-0.16, 0.06, 0]], 10), 0.019, { ...c, sides: 7 }); g.tube(circle(0.190, 22).map(([x, z]) => [x, 0.150, z] as V3), 0.006, { closed: true, sides: 4, color: P.azurite, word: CH_ALWAYS, joint: j.cup, line: 'thin' }); g.tube(circle(0.186, 22).map(([x, z]) => [x, 0.128, z] as V3), 0.004, { closed: true, sides: 4, color: P.azurite, word: CH_ALWAYS, joint: j.cup, line: 'thin' });
    const id = g.newId(); g.sphere(0.182, { ...fur, seg: 18, joint: j.dome, id }).scale(1, 0.52, 1).move(0, 0.215, 0).tint((x, _y, z) => (z < -0.03 && x < 0.06 ? DARK : x > 0.05 ? SOFT : undefined));
    const h0 = g.nv; face(g, j, w); for (let v = h0; v < g.nv; v++) { g.pos[v * 3 + 2] -= 0.165; g.pos[v * 3 + 1] += 0.02; }
    for (const k of [1, -1]) { g.sphere(0.036, { ...fur, seg: 9, joint: k > 0 ? j.pawL : j.pawR, id: g.newId() }).scale(0.95, 0.72, 1.25).move(k * 0.075, 0.238, 0.172); for (const q of [-0.012, 0.012]) g.rod([k * 0.075 + q, 0.235, 0.212], [k * 0.075 + q, 0.215, 0.214], 0.003, { color: INK.sumi, kind: 'ink', word: CH_ALWAYS, sides: 4, joint: k > 0 ? j.pawL : j.pawR, line: 'thin' }); }
    const tp: V3[] = [[0.13, 0.24, 0], [0.19, 0.265, 0.01], [0.235, 0.235, 0.015], [0.25, 0.17, 0.02], [0.262, 0.10, 0.02]], v0 = g.nv; g.tube(curve(tp, 10), (t) => 0.028 - 0.006 * t, { ...fur, color: DARK, sides: 8, id }).tint((_x, y) => (y < 0.125 ? CREAM : undefined)); for (let v = v0; v < g.nv; v++) { const y = g.pos[v * 3 + 1], x = g.pos[v * 3], q = v * 4; g.bon[q] = x < 0.20 ? j.t1 : j.t2; g.bon[q + 1] = y < 0.17 ? j.t3 : j.t2; g.bon[q + 2] = 128; }
    super('cat', CUP_RIG, g.bake(), 'full', {}); this.scale = o.scale ?? 1.05; this.eyeLevel = 0.35; this.stride = 1e6; this.spring(9, 0.45, 'dome', 'head'); this.spring(26, 0.6, 'earL', 'earR');
  }
  private lids(k: number): void { this.g.eyeL.sy = this.g.eyeR.sy = Math.max(0.1, k); }
  protected readonly clips: Clips<never, CupAct> = {
    // full to the brim, and a little more: it wobbles when something moves
    full: { d: 0, f: (p: CupCat, t) => { const b = wave(t, 0.24); p.g.dome.sy = 1 + 0.05 * b; p.g.dome.sx = p.g.dome.sz = 1 - 0.012 * b; p.g.head.rz = 0.05 * wave(t, 0.11); p.g.head.ry = 0.25 * wave(t, 0.07); p.lids(0.62 - 0.55 * hold(t % 6.6, 3.6, 4.2, 5.0, 5.7)); p.g.t3.rz = 0.45 * bump(t % 3.7, 0, 0.6); p.g.earL.rz = -0.4 * bump(t % 5.3, 0, 0.2); } },
    steam: { d: 2, f: () => { /* */ } },
    tip: { d: 0, f: (p: CupCat, t) => { p.g.dome.sy = 1 + 0.05 * wave(t, 0.5); p.lids(0.6); } },
  };
  protected legs(): void { /* a cup */ }
  protected face(_dt: number): void { const k = this.tip, f = Math.max(0.02, this.full); this.g.cup.rz = 1.9 * k; if (f < 0.999) { this.g.dome.sx = this.g.dome.sz = this.g.dome.sy = f; } if (this.eyesOn) this.g.head.ry += this.lookYaw * 0.7; }
}

// ───────────────────────────────────────── all of them together

export type CatShape = '枚' | '本' | '羽' | '杯' | '匹' | '人' | null;
/** How big the long one is: it has to carry somebody. */
export const LONG_S = 1.6;

export class LostCats {
  readonly cat: LostCat; readonly flat: FlatCat; readonly cup: CupCat; shape: CatShape = null; private readonly small = 1.3;
  constructor(readonly ctx: SceneCtx, word: number) {
    this.cat = ctx.actor(new LostCat(ctx, { word, scale: this.small }), [0, -50, 0]); this.flat = ctx.actor(new FlatCat({ word, scale: 1.3 }), [0, -50, 0]); this.cup = ctx.actor(new CupCat({ word, scale: 1.45 }), [0, -50, 0]);
    for (const c of [this.cat, this.flat, this.cup] as Actor[]) { c.nav = null; c.prints = false; } this.show();
  }
  /** The one on stage. */
  get who(): Actor { return this.shape === '枚' ? this.flat : this.shape === '杯' ? this.cup : this.cat; }
  get pos() { return this.who.pos; }
  hidden = false;
  show(): void { const w = this.who; for (const c of [this.cat, this.flat, this.cup] as Actor[]) c.visible = c === w && !this.hidden; }
  place(at: V3, yaw: number): void { for (const c of [this.cat, this.flat, this.cup]) c.place(at, yaw); }
  /** Changes on the spot. `live`: a puff, and a moment in which it is neither one nor the other. */
  async become(s: CatShape, live: boolean, o: { at?: V3; yaw?: number } = {}): Promise<void> {
    const { ctx, cat, flat, cup } = this, old = this.who, was = this.shape, at: V3 = o.at ?? [old.pos.x, old.pos.y, old.pos.z], yaw = o.yaw ?? old.yaw; old.stop(); for (const c of [cat, flat, cup]) { c.relax(); c.air = 0; }
    if (live) {
      if (was === '本') { cat.long = 0; await ctx.until(() => cat.stretched < 0.12); }
      const cs = cat.scale, fs = flat.scale; // squash: into the paper, into the cup, or up
      if (old === cat) { await ctx.tween(0.12, (k) => { cat.scale = cs * (1 + 0.10 * Math.sin(k * Math.PI)); }); cat.scale = cs; } else if (old === flat) { void flat.play('slip'); await ctx.wait(0.18); flat.scale = fs; }
      puff(ctx, at, s === '枚' ? 0.5 : 0.75);
    }
    this.shape = s; cat.scale = s === '人' ? 1.6 : s === '本' ? LONG_S : this.small; cat.long = 0; this.place(at, yaw); cat.cap = cat.wings = 0; if (!live) cat.snapLong(0); this.show(); const w = this.who, W = w.scale;
    if (w === cat) { if (s === '羽') cat.pose('fly'); else if (s === '人') cat.pose('upright'); else if (s === '本') cat.pose('longst'); else cat.pose('sit'); } else if (w === flat) flat.settle('rug'); else { cup.settle('full'); cup.tip = 0; cup.full = 1; }
    if (s === '羽') void ctx.tween(live ? 0.35 : 0, (k) => { if (this.shape === '羽') cat.wings = k * (1 + 0.35 * Math.sin(k * Math.PI)); }); if (s === '人') void ctx.tween(live ? 0.4 : 0, (k) => { if (this.shape === '人') cat.cap = k; });
    if (live) await ctx.tween(0.42, (k) => { const q = 1 + 0.30 * Math.exp(-k * 5) * Math.cos(k * 15) * (k < 1 ? 1 : 0); w.scale = W * (k < 0.05 ? 0.6 : q); }); w.scale = W;
  }
}
/** Paper dust. */
export function puff(ctx: SceneCtx, at: V3, size: number): void { void ctx; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.4; fx?.mark('dot', at[0] + Math.cos(a) * 0.16, at[1] + 0.22 + Math.sin(a) * 0.12, at[2] + 0.35, Math.cos(a) * 0.5, Math.sin(a) * 0.35 + 0.25, 0, { size: size * (0.42 + 0.12 * (i % 3)), life: 0.55 + 0.08 * (i % 2), color: '#f4efe4', alpha: 0.9, from: 0.35 }); } }
export { ramp, worldMaterial };
