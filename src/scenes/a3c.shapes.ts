/**
 * a3c: a thing is what it is counted as. Twenty things in one draw call, each with its own place and its own shape: pressed flat, pulled long, poured into a cup,
 * opened like a book; and whatever a thing needs to be a bird, a small animal, a person or a machine is already there, folded up to nothing.
 *
 *   const goods = new Goods(ctx, ['trumpet', 'piano'], (i) => 24 + i);
 *   goods.put(0, [1, 0.9, 0], 0.2);   goods.count(0, '羽', true);   goods.update(dt);
 *
 * Everything moves in the vertex shader; the processor only pulls nine springs per thing.
 */
import type { Mesh, RawShaderMaterial } from 'three';
import { INK, PIGMENT as P } from '../core/look-palette';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, circle, curve, type Brush, type Geo, type Part, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { formOf, PLAIN, type Form } from './a3c.count';
import { MODELS } from './a3c.things';

/** Things per draw call: 20 x (3 + 2) vectors, so that 256 are enough for everything (core/materials.ts, live()). */
export const ROOM = 20;
/** What is stuck to a thing: number in bone.y. 0 = the thing itself. */
const K = { wingL: 1, wingR: 2, paws: 3, legL: 4, legR: 5, hat: 6, cup: 7, wheel: 8, pages: 9, tail: 10, boot: 11 } as const;

const HEAD = '//GOODS';
/** uF: flat, long (below 0: upwards, as a giraffe is long), cup, book (below 0: one boot, for a thing that has become a pair). uA: wings, paws, legs, wheels. */
const DECL = /* glsl */ `
uniform vec4 uF[${ROOM}]; uniform vec4 uA[${ROOM}];
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
vec3 goods(vec3 p, int k, vec4 F, vec4 A, float ph, float high, inout vec3 n) {
  float t = uTime + ph * 7.3;
  if (k == 0) {
    if (F.y >= 0.) { p.x += F.y * .5 * clamp(p.x / .075, -1., 1.); p.y += F.y * .05 * sin(p.x * 2.6 - t * 2.2) * smoothstep(.0, .5, abs(p.x)); }
    else { float up = clamp((p.y - high * .42) / .07 + .5, 0., 1.); p.y -= F.y * up; float q = p.y / (high - F.y); p.x += (-F.y * .11 * sin(t * 1.5) + .05 * F.y * sin(q * 7. - t * 1.5)) * q * q; }
    float w = sin(p.x * 7. + t * 3.1) * .5 + sin(p.y * 9. - t * 2.3) * .5;
    p.z = mix(p.z, p.z * .035 + .060 * w * smoothstep(.05, .6, p.y) - p.y * .12, F.x); p.xy *= 1. + F.x * vec2(.16, .04);
    n = mix(n, normalize(vec3(n.xy * .12, n.z >= 0. ? 1. : -1.)), min(F.x, 1.));
    float r = length(p.xz); vec2 d = p.xz / max(r, 1e-3); p.xz = mix(p.xz, d * (.165 * tanh(r / .165)), F.z);
    p.y = mix(p.y, max(.10, .50 - high * .74) + p.y * .74 + .016 * sin(t * 2.6 + p.x * 14.), F.z);
    float bk = max(F.w, 0.), a = bk * .62; p.z += abs(p.x) * sin(a) * 1.1; p.x *= cos(a) + bk * .12;
  } else if (k <= 2) {
    float s = k == 1 ? 1. : -1., b = sin(t * 11.) * .75 + .25; vec3 h = vec3(s * .02, 0., 0.); p -= h; p.xy = turn(p.xy, s * (b * .85)); n.xy = turn(n.xy, s * (b * .85)); p = h + p * A.x;
    // (the hinge is where the vertex colour says nothing: it is baked at the shoulder of each thing, see add())
  } else if (k == 3) p *= A.y;
  else if (k == 10) { p.xy = turn(p.xy, .35 * sin(t * 9.)); p *= A.y; }
  else if (k <= 5) { float s = k == 4 ? 1. : -1., b = sin(t * 5.2) * s; p.yz = turn(p.yz, b * .42); p.y += max(0., b) * .03; p *= A.z; }
  else if (k == 6) { p.y += .012 * abs(sin(t * 5.2)); p *= A.z; }
  else if (k == 7) p *= F.z;
  else if (k == 8) { p.xy = turn(p.xy, -t * 6.); p *= A.w; }
  else if (k == 11) p *= max(-F.w, 0.);
  else { float bk = max(F.w, 0.), a = bk * .62; p.z += abs(p.x) * sin(a) * 1.1 + .02; p.x *= cos(a); p *= bk; }
  return p;
}`;
/** The pivot of a part travels in uv (x, y) and in the last byte of the bone (z): what is stuck to a thing grows out of the place where it is stuck. */
const VERT = /* glsl */ `
{ int gi = int(bone.x + .5), gk = int(bone.y + .5); vec3 gn = normal, piv = gk == 0 ? vec3(0.) : vec3(uv.x, uv.y, bone.w * .004 - .5);
  vec3 q = piv + goods(position - piv, gk, uF[gi], uA[gi], float(gi), bone.w * .01, gn); wp = J * vec4(q, 1.); n = normalize(mat3(J) * gn); }`;

export function goodsMaterials(ctx: SceneCtx, u: { uJ: { value: Float32Array }; uF: { value: Float32Array }; uA: { value: Float32Array } }): { mat: RawShaderMaterial; depth: RawShaderMaterial } {
  const o = { defines: { PUPPET: 1, JOINTS: ROOM }, uniforms: u, head: HEAD, vert: VERT }, d = depthMaterial(o); d.vertexShader = d.vertexShader.replace(HEAD, () => DECL);
  return { mat: ctx.own(perStage(worldMaterial(o), HEAD, DECL, '')), depth: ctx.own(d) };
}

const N = 10;
/** Order of the ten springs. */
const KEYS = ['flat', 'long', 'cup', 'book', 'size', 'wings', 'paws', 'legs', 'wheels', 'twin'] as const satisfies readonly (keyof Form)[];

/** Models one thing and everything it could need, number i of its batch. */
export function add(g: Geo, id: string, i: number, word: number): { w: number; h: number; d: number } {
  g.paint({ word, line: 'normal', kind: 'matte', color: '#ffffff' }); const v0 = g.nv, body = g.group(() => MODELS[id](g)), b = body.bounds(), w = b.max[0] - b.min[0], h = b.max[1], cx = (b.min[0] + b.max[0]) / 2, zf = b.max[2]; body.move(-cx, 0, 0);
  const mark = (from: number, to: number, kind: number): void => { g.boned = true; for (let v = from; v < to; v++) { const o = v * 4; g.bon[o] = i; g.bon[o + 1] = kind; g.bon[o + 2] = 0; g.bon[o + 3] = 125; } };
  mark(v0, g.nv, 0); for (let v = v0; v < g.nv; v++) g.bon[v * 4 + 3] = Math.min(255, Math.round(h / 0.01)); // the thing itself has no pivot: it carries its height there
  const stick = (kind: number, at: V3, f: () => Part | void, br: Brush = {}): void => { const s = g.nv; g.group(() => { f(); }, { word, ...br }).move(at[0], at[1], at[2]); mark(s, g.nv, kind); const z = Math.max(0, Math.min(255, Math.round((at[2] + 0.5) / 0.004))); for (let v = s; v < g.nv; v++) { g.uvs[v * 2] = at[0]; g.uvs[v * 2 + 1] = at[1]; g.bon[v * 4 + 3] = z; } };
  const hw = w / 2, feather: Brush = { color: P.gofun, kind: 'cloth', line: 'normal' };
  for (const s of [1, -1] as const) stick(s > 0 ? K.wingL : K.wingR, [s * Math.min(hw * 0.75, 0.24), h * 0.62, -0.03], () => { const o: V2[] = [[0, -0.05], [0.12, -0.10], [0.20, -0.055], [0.25, -0.075], [0.315, -0.01], [0.365, -0.02], [0.43, 0.09], [0.36, 0.15], [0.20, 0.13], [0, 0.06]]; g.plate(s > 0 ? o : o.map(([x, y]) => [-x, y] as V2).reverse(), 0.022, { ...feather, bevel: 0.006 }); for (const [x, y] of [[0.12, 0.0], [0.20, 0.02], [0.28, 0.04]]) g.rod([s * x, y - 0.06, 0.014], [s * (x + 0.045), y + 0.05, 0.014], 0.004, { color: INK.grey, sides: 4, line: 'thin' }); });
  // a small animal: four paws, two ears, a face, a tail
  const fur: Brush = { color: '#e9c79a', kind: 'cloth' }, ex = Math.min(hw * 0.55, 0.13), px = Math.min(hw * 0.7, 0.22);
  for (const sx of [-1, 1]) for (const z of [zf * 0.55, b.min[2] * 0.55]) stick(K.paws, [sx * px, 0, z], () => { g.sphere(0.052, { ...fur, seg: 6 }).scale(1, 0.72, 1.35).warp((p) => { if (p[1] < -0.02) p[1] = -0.02; }).move(0, -0.035, 0.02); g.cyl(0.032, 0.03, 0.06, { ...fur, sides: 7 }).move(0, -0.04, 0); });
  for (const sx of [-1, 1]) stick(K.paws, [sx * ex, h * 0.96, 0], () => { g.cone(0.062, 0.13, { ...fur, sides: 4 }).scale(1, 1, 0.45).rotZ(-sx * 0.25); g.cone(0.036, 0.085, { color: P.plum, sides: 4, line: 'thin' }).scale(1, 1, 0.3).rotZ(-sx * 0.25).move(0, 0.012, 0.02); });
  stick(K.paws, [0, h * 0.62, zf + 0.012], () => { for (const sx of [-1, 1]) { g.sphere(0.024, { color: INK.sumi, kind: 'ink', seg: 7, line: 'thin' }).scale(1, 1.15, 0.5).move(sx * 0.062, 0.02, 0); g.sphere(0.0085, { color: P.gofun, seg: 5, line: 'thin' }).move(sx * 0.062 + 0.007, 0.03, 0.011); for (const q of [-0.012, 0.012]) g.rod([sx * 0.05, -0.022 + q * 0.4, 0.004], [sx * 0.15, -0.022 + q * 2, 0.0], 0.0032, { color: INK.sumi, sides: 4, line: 'thin' }); } g.sphere(0.014, { color: P.peony, seg: 6, line: 'thin' }).scale(1.3, 0.8, 0.6).move(0, -0.012, 0.006); });
  stick(K.tail, [-hw * 0.92, h * 0.30, b.min[2] * 0.5], () => { g.tube(curve([[0, 0, 0], [-0.10, 0.03, 0], [-0.17, 0.12, 0], [-0.16, 0.22, 0]], 8), (t) => 0.024 - 0.006 * t, { ...fur, sides: 6 }); });
  // a person: two legs in good shoes, a hat, a bow tie. No time
  for (const s of [1, -1] as const) stick(s > 0 ? K.legL : K.legR, [s * Math.min(hw * 0.4, 0.09), 0.02, 0], () => { g.tube([[0, 0, 0], [0, -0.16, 0], [0, -0.33, 0]], 0.028, { color: P.indigo, kind: 'cloth', sides: 7 }); g.sphere(0.045, { color: INK.sumi, seg: 8 }).scale(0.95, 0.7, 1.7).warp((p) => { if (p[1] < -0.02) p[1] = -0.02; }).move(0, -0.345, 0.028); });
  stick(K.hat, [0, h * 0.965, 0], () => { g.lathe([[0, 0], [0.16, 0], [0.175, 0.012], [0.165, 0.022], [0.105, 0.024], [0.108, 0.09], [0.085, 0.13], [0, 0.142]], { sides: 12, color: INK.sumi, kind: 'cloth', crease: 50 }).scale(1, 1, 0.85); g.cyl(0.108, 0.108, 0.026, { sides: 12, caps: false, color: P.bengara }).scale(1, 1, 0.85).move(0, 0.024, 0); });
  stick(K.hat, [0, h * 0.34, zf + 0.014], () => { for (const s of [-1, 1]) g.tri([0, 0, 0], [s * 0.085, s > 0 ? -0.04 : 0.04, 0], [s * 0.085, s > 0 ? 0.04 : -0.04, 0], { color: P.vermilionDeep, double: true }); g.sphere(0.018, { color: P.vermilionDeep, seg: 6 }).scale(1, 1, 0.5); });
  // a cup, and a saucer
  stick(K.cup, [0, 0, 0], () => { const c: Brush = { color: P.gofun, kind: 'stone' }; g.lathe([[0, 0], [0.17, 0], [0.245, 0.024], [0.11, 0.03]], { sides: 16, ...c }); g.lathe([[0.10, 0.03], [0.15, 0.06], [0.195, 0.19], [0.21, 0.295], [0.19, 0.295], [0.17, 0.19], [0, 0.17]], { sides: 18, ...c, crease: 50 }); g.tube(curve([[0.185, 0.24, 0], [0.285, 0.245, 0], [0.30, 0.16, 0], [0.165, 0.10, 0]], 7), 0.019, { ...c, sides: 5, caps: false }); g.lathe([[0.199, 0.20], [0.204, 0.225]], { sides: 18, color: P.azurite, line: 'thin' }); });
  // a machine: four wheels, and it hums
  for (const sx of [-1, 1]) for (const z of [zf * 0.8 + 0.03, b.min[2] * 0.8 - 0.03]) stick(K.wheel, [sx * Math.min(hw * 0.68, 0.26), 0, z], () => { g.cyl(0.088, 0.088, 0.045, { sides: 12, color: INK.sumi }).rotX(Math.PI / 2).move(0, 0, -0.022); g.cyl(0.046, 0.046, 0.052, { sides: 10, color: P.goldLeaf, kind: 'metal' }).rotX(Math.PI / 2).move(0, 0, -0.026); g.box(0.15, 0.014, 0.05, { color: P.goldLeaf, kind: 'metal', line: 'thin' }).move(0, -0.007, -0.022); });
  // pages
  stick(K.pages, [0, 0, zf], () => { for (const s of [-1, 1]) { g.quad(...((s > 0 ? [[0, 0.02, 0], [hw * 0.86, 0.03, 0], [hw * 0.86, h * 0.60, 0], [0, h * 0.57, 0]] : [[-hw * 0.86, 0.03, 0], [0, 0.02, 0], [0, h * 0.57, 0], [-hw * 0.86, h * 0.60, 0]]) as [V3, V3, V3, V3]), { color: '#f8f0dc', kind: 'paper' }); for (let q = 0; q < 5; q++) g.box(hw * 0.6, 0.012, 0.002, { color: INK.grey, line: 'thin' }).move(s * hw * 0.44, h * (0.11 + q * 0.09), 0.002); } });
  // a pair: there are two of it then (Goods.pair), left and right, each in one boot
  stick(K.boot, [0, 0.03, 0], () => { const c: Brush = { color: P.ginkgo, kind: 'cloth' }; g.lathe([[0.075, 0.0], [0.088, 0.0], [0.080, -0.10], [0.074, -0.24]], { sides: 11, ...c, crease: 60 }); g.cyl(0.092, 0.092, 0.03, { sides: 11, color: P.vermilionDeep, caps: false }).move(0, -0.032, 0); g.sphere(0.085, { ...c, seg: 9 }).scale(0.95, 0.80, 1.75).warp((p) => { if (p[1] < -0.035) p[1] = -0.035; }).move(0, -0.255, 0.055); g.box(0.165, 0.028, 0.30, { color: INK.sumi, bevel: 0.01, line: 'thin' }).move(0, -0.318, 0.055); });
  return { w, h, d: zf };
}

export interface Item { readonly id: string; readonly w: number; readonly h: number; readonly d: number; readonly pos: [number, number, number]; yaw: number; roll: number; scale: number; on: boolean; stamp: string | null; /** seconds since it was counted */ t: number; /** somebody else moves it */ free: boolean }

export class Goods {
  readonly list: Item[] = []; readonly mesh: Mesh;
  /** The other one of a pair: the same things once more, only there while something is counted as 足. */ pair: Mesh | null = null; private readonly uJ2 = { value: new Float32Array(ROOM * 12) };
  readonly uJ = { value: new Float32Array(ROOM * 12) }; readonly uF = { value: new Float32Array(ROOM * 4) }; readonly uA = { value: new Float32Array(ROOM * 4) };
  private readonly now: Float32Array; private readonly vel: Float32Array; private readonly goal: Float32Array;
  /** Heavy things are slow, small ones quick. */ stiff = 15; bounce = 0.42;
  constructor(readonly ctx: SceneCtx, ids: readonly string[], word: (i: number) => number, seed = 300, private readonly o: { pairs?: boolean; /** metres 本 makes it longer: lying, standing */ wide?: number; tall?: number; /** too big for the table: how far down and back it steps */ giant?: V2 } = {}) {
    if (ids.length > ROOM) throw new Error(`Goods: at most ${ROOM} things`);
    const g = ctx.geo(seed); ids.forEach((id, i) => { const s = add(g, id, i, word(i)); this.list.push({ id, ...s, pos: [0, 0, 0], yaw: 0, roll: 0, scale: 1, on: true, stamp: null, t: 9, free: false }); });
    const m = goodsMaterials(ctx, { uJ: this.uJ, uF: this.uF, uA: this.uA }); const geo = g.bake(); this.mesh = ctx.prop(geo, { material: m.mat, shadow: false }); this.mesh.frustumCulled = false; if (o.pairs) { this.pair = ctx.prop(geo, { material: goodsMaterials(ctx, { uJ: this.uJ2, uF: this.uF, uA: this.uA }).mat, shadow: false }); this.pair.frustumCulled = false; this.pair.visible = false; }
    this.now = new Float32Array(ids.length * N); this.vel = new Float32Array(ids.length * N); this.goal = new Float32Array(ids.length * N); for (let i = 0; i < ids.length; i++) { this.aim(i, PLAIN); this.jump(i); } this.update(0);
  }
  index(id: string): number { return this.list.findIndex((x) => x.id === id); }
  put(i: number, at: V3, yaw = 0, scale = 1): this { const l = this.list[i]; l.pos[0] = at[0]; l.pos[1] = at[1]; l.pos[2] = at[2]; l.yaw = yaw; l.scale = scale; l.roll = 0; return this; }
  private aim(i: number, f: Readonly<Form>): void { for (let k = 0; k < N; k++) this.goal[i * N + k] = f[KEYS[k]]; }
  /** No springs: it has been like that for a long time. */
  jump(i: number): void { for (let k = 0; k < N; k++) { this.now[i * N + k] = this.goal[i * N + k]; this.vel[i * N + k] = 0; } }
  count(i: number, stamp: string | null, live = true): void { const l = this.list[i]; l.stamp = stamp; l.t = 0; this.aim(i, formOf(stamp)); if (!live) { this.jump(i); l.t = 9; } else { this.vel[i * N + 4] -= 3.2; } }
  /** Where its head is now, for sparks and words. */
  top(i: number): number { const l = this.list[i]; return l.pos[1] + l.h * l.scale * this.now[i * N + 4]; }
  update(dt: number): void {
    const { now, vel, goal, list } = this, J = this.uJ.value, F = this.uF.value, A = this.uA.value, h = Math.min(dt, 0.05) / 2, w2 = this.stiff * this.stiff, z = 2 * this.bounce * this.stiff, T = this.ctx.time; let any = false;
    for (let i = 0; i < list.length; i++) {
      const l = list[i], o = i * N; // o: where its springs begin
      l.t += dt;
      for (let s = 0; s < 2; s++) for (let k = 0; k < N; k++) { const a = o + k; vel[a] = (vel[a] + (goal[a] - now[a]) * w2 * h) / (1 + z * h); now[a] += vel[a] * h; }
      F[i * 4] = Math.max(0, now[o]); F[i * 4 + 1] = l.h > l.w * 1.05 ? Math.min(0, -now[o + 1] * (this.o.tall ?? 0.45)) : Math.max(0, now[o + 1] * (this.o.wide ?? 1.15)); F[i * 4 + 2] = Math.max(0, now[o + 2]); const two = Math.max(0, now[o + 9]); F[i * 4 + 3] = Math.max(0, now[o + 3]) - two;
      const wing = Math.max(0, now[o + 5]), paw = Math.max(0, now[o + 6]), leg = Math.max(0, now[o + 7]), whl = Math.max(0, now[o + 8]); A[i * 4] = wing; A[i * 4 + 1] = paw; A[i * 4 + 2] = leg; A[i * 4 + 3] = whl;
      const ph = i * 1.7, S = l.on ? l.scale * Math.max(0.02, now[o + 4]) : 0, squash = 1 - vel[o + 4] * 0.035, hop = paw > 0.01 ? Math.max(0, Math.sin(T * 6 + ph)) * hold(T + ph, 4.4) * paw : 0;
      const paper = F[i * 4], yaw = l.yaw + paper * 1.05 * Math.sin(T * 1.7 + ph) + paw * 0.35 * Math.sin(T * 0.9 + ph) + leg * 0.4 * Math.sin(T * 1.3 + ph), roll = l.roll + paper * 0.10 * Math.sin(T * 1.7 + ph + 0.8) + leg * 0.05 * Math.sin(T * 5.2 + ph) + wing * 0.10 * Math.sin(T * 2.1 + ph) + whl * 0.012 * Math.sin(T * 31 + ph);
      const x = l.pos[0] + (paw * 0.10 * Math.sin(T * 0.7 + ph) + leg * 0.12 * Math.sin(T * 0.8 + ph) + whl * 0.13 * Math.sin(T * 0.9 + ph)) * l.scale, y = l.pos[1] + (hop * 0.13 + paw * 0.055 + leg * 0.27 * S + wing * (0.20 + 0.05 * Math.sin(T * 2.7 + ph)) + whl * 0.088 * S), big = this.o.giant && !l.free ? Math.max(0, Math.min(1, (now[o + 4] - 1.2) / 1.3)) : 0, Z = l.pos[2] + now[o + 1] * 0.10 - big * (this.o.giant?.[1] ?? 0);
      const step = two > 0.01 ? Math.sin(T * 6.4 + ph) : 0, side = two * S * (0.10 + 0.5 * Math.min(l.w, 1.3)), y2 = y + two * (0.30 * S + 0.16 * Math.max(0, -step) * l.scale); any = any || two > 0.01;
      const down = big * (this.o.giant?.[0] ?? 0), c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), q = i * 12, sx = S * (2 - squash), sy = S * squash;
      J[q] = c * cr * sx; J[q + 1] = -c * sr * sy; J[q + 2] = s * S; J[q + 3] = x - side; J[q + 4] = sr * sx; J[q + 5] = cr * sy; J[q + 6] = 0; J[q + 7] = y - down + two * (0.30 * S + 0.16 * Math.max(0, step) * l.scale); J[q + 8] = -s * cr * sx; J[q + 9] = s * sr * sy; J[q + 10] = c * S; J[q + 11] = Z;
      if (this.pair) { const K2 = this.uJ2.value, on = two > 0.01 ? 1 : 0; for (let k = 0; k < 12; k++) K2[q + k] = k % 4 === 3 ? J[q + k] : J[q + k] * on; K2[q + 3] = x + side; K2[q + 7] = y2; }
    }
    if (this.pair) this.pair.visible = any && this.mesh.visible;
  }
}
/** Now and then: a few hops, then a rest. */
const hold = (t: number, every: number): number => { const u = (t % every) / every; return u < 0.38 ? 1 : 0; };
export { CH_ALWAYS };
