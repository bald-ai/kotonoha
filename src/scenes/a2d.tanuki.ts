/**
 * たぬき. Round, a leaf on his head, a straw hat on his back. He turns into anything, says pon, and cannot write one word without his own name getting into it.
 *
 *   const him = ctx.actor(new Tanuki({ word }), [2, 0, 1]);     // everything villagers can do (docs/CHARS.md), and:
 *   him.settle('drum'); him.beat_(0) … him.beat_(1)              // left paw, right paw, on his belly
 *   him.play('roll' | 'pon' | 'tease' | 'caught' | 'proud')      him.settle('pant' | 'hide' | 'dig')
 *
 *   const t = new Troop(ctx, { word, seats })                    // his twenty friends: one drawing. t.put(i, …), t.hit(i, paw)
 */
import { InstancedBufferAttribute, type InstancedMesh } from 'three';
import { Folk, folkRig, type Build, type FJ, type FolkOptions } from '../chars/folk';
import { feet, mitten, Skin, sleeve } from '../chars/clay';
import { bump, hold, ramp, wave, type Clips } from '../chars/perform';
import { INK } from '../core/look-palette';
import { live, worldMaterial, depthMaterial, type WorldMaterialOptions } from '../core/materials';
import type { Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, curve, Geo, type Brush, type V3 } from '../kit/geo';

export const FUR = '#a87c52', DARK = '#4d3528', CREAM = '#f6e6c6', LEAF = '#86b552', BAND = '#5d4232';

const B: Build = {
  h: 1.0, hips: [0, 0.17, 0], chest: [0, 0.45, 0], head: [0, 0.665, 0.02], eye: [0.083, 0.822, 0.200], mouth: [0, 0.722, 0.262], hat: [0, 0.975, 0.015],
  arm: [[0.205, 0.590, 0.050], 0.155, 0.150], leg: [[0.125, 0.15, 0.04], [0.130, 0.035, 0.07]], lap: [0, 0.40, 0.345], hang: 0.42, clear: [0.27, 0.78, 1.45],
  extra: [['hips', [0, 0.19, -0.24]], ['x1', [0, 0.24, -0.50]], ['chest', [0, 0.36, 0.14]], ['chest', [0, 0.60, -0.20]]], walk: 'step',
};
type J = Record<FJ, number>;

/** Everybody of his kind. q = 1 near, 0.6 for the twenty on the hill. */
function body(g: Geo, rig: Rig<FJ>, w: number, q: number): void {
  const j = rig.id as J, id = g.newId(), seg = (n: number) => Math.max(5, Math.round(n * q)), fur: Brush = { color: FUR, kind: 'cloth', word: w, id, line: 'bold' };
  // a pear that has eaten another pear
  const trunk = g.lathe([[0, 0.045], [0.19, 0.055], [0.275, 0.12], [0.322, 0.22], [0.332, 0.32], [0.312, 0.43], [0.262, 0.54], [0.205, 0.625], [0.14, 0.68], [0, 0.70]], { ...fur, sides: seg(22), crease: 80 }).scale(1, 1, 0.93).skin(j.hips, j.chest, 'y', 0.18, 0.62);
  void trunk;
  // the belly is a thing of its own: it is what he makes music on
  const bel = g.newId(); g.sphere(1, { color: CREAM, kind: 'skin', word: w, id: bel, seg: seg(26), joint: j.x3, line: 'normal' }).scale(0.255, 0.262, 0.158).move(0, 0.340, 0.198);
  { const n: V3[] = [[-0.024, 0.352, 0.3545], [0, 0.338, 0.3585], [0.024, 0.352, 0.3545]]; g.tube(n, 0.0062, { color: '#8a6242', kind: 'ink', word: w, sides: 4, joint: j.x3, id: bel + 1, line: 'thin' }); }
  // head: wide, with ruffs on both cheeks. Whoever is seen from far away is known by them
  const hid = g.newId(), H: Brush = { ...fur, id: hid, joint: j.head }, head = g.sphere(1, { ...H, seg: seg(20) }).scale(0.240, 0.186, 0.196).move(0, 0.812, 0.025), s = new Skin(g, head);
  for (const e of [1, -1]) {
    for (const [y, l, a] of [[0.795, 0.125, 1.78], [0.738, 0.135, 2.06], [0.690, 0.095, 2.38]] as const) g.cone(0.050, l, { ...H, sides: seg(6) }).scale(1, 1, 0.75).rotZ(-e * a).move(e * 0.168, y, 0.035);
    // ears: small, round, dark at the edge
    g.sphere(1, { ...H, color: DARK, id: hid + 1, seg: seg(12) }).scale(0.080, 0.078, 0.036).rotZ(-e * 0.35).move(e * 0.158, 0.968, -0.005); g.sphere(1, { ...H, color: '#e9b893', id: hid + 1, seg: seg(9), line: 'thin' }).scale(0.045, 0.045, 0.020).rotZ(-e * 0.35).move(e * 0.154, 0.960, 0.024);
    // the mask hangs down to the sides: always a little sorry
    s.drop(e * 0.100, 0.800, 0.084, 0.060, { color: DARK, kind: 'cloth', word: w, joint: j.head, id: hid + 2, up: 0.004, thick: 0.013, tilt: -e * 0.62, seg: seg(14), line: 'thin' });
    s.drop(e * 0.088, 0.900, 0.058, 0.024, { color: CREAM, kind: 'cloth', word: w, joint: j.head, id: hid + 3, up: 0.004, thick: 0.008, tilt: e * 0.20, seg: seg(10), line: 'thin' });
    const J = e > 0 ? j.eyeL : j.eyeR; s.drop(e * 0.083, 0.822, 0.039, 0.046, { color: '#fffaf0', kind: 'letter', word: CH_ALWAYS, joint: J, id: hid + 3, up: 0.017, thick: 0.014, seg: seg(12), line: 'thin' });
    s.drop(e * 0.079, 0.820, 0.0275, 0.0345, { color: INK.sumi, kind: 'ink', word: CH_ALWAYS, joint: J, id: 0, up: 0.028, thick: 0.010, seg: seg(10) }); if (q > 0.8) s.drop(e * 0.079 + 0.009, 0.834, 0.0095, 0.0110, { color: '#fffaf0', kind: 'letter', word: CH_ALWAYS, joint: J, id: 0, up: 0.0375, thick: 0.005, seg: 7 });
  }
  // muzzle, nose, and a mouth that is a small wave
  const m = g.newId(); g.sphere(1, { color: CREAM, kind: 'skin', word: w, id: m, seg: seg(13), joint: j.head, line: 'normal' }).scale(0.104, 0.066, 0.080).move(0, 0.742, 0.192);
  g.sphere(1, { color: INK.sumi, kind: 'ink', word: CH_ALWAYS, seg: seg(10), joint: j.head, id: 0 }).scale(0.041, 0.028, 0.026).move(0, 0.779, 0.262); if (q > 0.8) g.sphere(1, { color: '#fffaf0', kind: 'letter', word: CH_ALWAYS, seg: 6, joint: j.head, id: 0 }).scale(0.011, 0.007, 0.005).move(0.011, 0.791, 0.284);
  if (q > 0.8) g.tube(curve([[-0.050, 0.733, 0.254], [-0.040, 0.715, 0.262], [-0.022, 0.708, 0.270], [-0.005, 0.722, 0.275], [0, 0.733, 0.276], [0.005, 0.722, 0.275], [0.022, 0.708, 0.270], [0.040, 0.715, 0.262], [0.050, 0.733, 0.254]], 17), 0.0050, { color: INK.sumi, kind: 'ink', word: CH_ALWAYS, sides: 4, joint: j.smile, id: 0 });
  g.sphere(1, { color: '#6b2323', kind: 'ink', word: CH_ALWAYS, seg: seg(11), joint: j.oh, id: 0 }).scale(0.046, 0.044, 0.018).move(0, 0.712, 0.262); if (q > 0.8) g.sphere(1, { color: '#e98a7c', kind: 'skin', word: w, seg: 8, joint: j.oh, id: 0 }).scale(0.029, 0.020, 0.010).move(0, 0.694, 0.276);
  // the leaf. Without it he can do nothing at all
  { const L = g.newId(), n = 7, wide = [0.002, 0.052, 0.082, 0.090, 0.076, 0.045, 0.002], at = (i: number, e: number): V3 => { const t = i / (n - 1), y = 0.985 + 0.215 * t - 0.05 * t * t, z = 0.075 - 0.225 * t + 0.09 * t * t; return [e * wide[i] * 1.05, y - 0.020 * e * e, z + 0.030 * Math.abs(e)]; };
    g.sheet(2, n - 1, (u, v) => at(Math.round(v * (n - 1)), (u - 0.5) * 2), { color: LEAF, kind: 'cloth', word: w, id: L, joint: j.hat, double: true, line: 'bold' }); g.tube([at(6, 0), at(3, 0), at(0, 0), [0, 0.968, 0.105]], 0.0075, { color: '#5e8a38', kind: 'cloth', word: w, sides: 4, id: L, joint: j.hat }); }
  // the hat of somebody who has been out in the rain for a hundred years, on his back
  { const S = g.newId(); g.group(() => { g.lathe([[0.245, 0], [0.240, 0.012], [0.150, 0.062], [0.055, 0.118], [0, 0.132]], { sides: seg(20), crease: 60 }); g.lathe([[0.243, 0.001], [0.14, 0.050], [0, 0.106]], { sides: seg(20), crease: 60, shade: 0.55 }).flip(); }, { color: '#dfb566', kind: 'straw', word: w, joint: j.x4, id: S, line: 'normal' }).rotX(-Math.PI / 2 - 0.22).move(0, 0.640, -0.232); }
  // short arms, short legs, dark, as if he had put on socks
  for (const e of [1, -1] as const) {
    sleeve(g, B, j, e, (t) => 0.064 - 0.010 * t, { ...fur, id: id + 1, sides: seg(9) }).tint((_x, y) => (y < 0.47 ? DARK : undefined)); mitten(g, B, j, e, 0.060, { color: DARK, kind: 'cloth', word: w, line: 'bold' });
    g.tube([[e * 0.125, 0.18, 0.03], [e * 0.130, 0.05, 0.05]], 0.080, { ...fur, color: DARK, id: id + 2, sides: seg(9), joint: e > 0 ? j.legL : j.legR });
  }
  feet(g, B, j, [0.082, 0.050, 0.118], { color: DARK, kind: 'cloth', word: w, line: 'bold', seg: seg(10) } as Brush);
  // the tail: this is what gives everybody away
  { const v0 = g.nv, T = g.newId(), path = curve([[0, 0.20, -0.22], [0, 0.17, -0.36], [0, 0.20, -0.50], [0, 0.32, -0.62], [0, 0.47, -0.66]], 13); let k = 0; g.tube(path, (t) => 0.050 + 0.088 * Math.sin(Math.min(1, t * 1.06) * Math.PI) ** 0.75 * (1 - 0.18 * t), { ...fur, id: T, sides: seg(11) });
    const ring = seg(11); void k; for (let v = v0; v < g.nv; v++) { const o = v * 4, i = Math.min(12, Math.floor((v - v0) / ring)), t = i / 12, c = t > 0.90 ? 0 : Math.floor(t * 6.2) % 2; k = c; const col = t > 0.88 || c ? [0x5d, 0x42, 0x32] : [0xd8, 0xb0, 0x7c]; if (v - v0 < ring * 13) { g.col[o] = col[0]; g.col[o + 1] = col[1]; g.col[o + 2] = col[2]; } const z = g.pos[v * 3 + 2], y = g.pos[v * 3 + 1], a = Math.max(0, Math.min(1, (-0.22 - z) / 0.12)), f = Math.max(0, Math.min(1, ((-0.42 - z) + (y - 0.2)) / 0.20)); g.bon[o] = f > 0 ? j.x1 : j.hips; g.bon[o + 1] = f > 0 ? j.x2 : j.x1; g.bon[o + 2] = Math.round(255 * (f > 0 ? f : a)); } g.boned = true; }
}

/** What he always forgets. It looks out from under whatever he is. Root at 0, 0, 0; it curls to the right. */
export function strayTail(g: Geo, word: number): Geo {
  const path = curve([[0, 0, 0], [0.13, -0.05, -0.02], [0.30, -0.01, -0.02], [0.42, 0.15, 0], [0.43, 0.35, 0.01]], 15), v0 = g.nv, S = 10; g.tube(path, (t) => 0.034 + 0.078 * Math.sin(Math.min(1, t * 1.05) * Math.PI) ** 0.75, { color: FUR, kind: 'cloth', word, line: 'bold', sides: S, id: g.newId() });
  for (let v = v0; v < Math.min(g.nv, v0 + S * 15); v++) { const i = Math.floor((v - v0) / S), c = i > 12 || Math.floor(i / 2.1) % 2 === 1 ? [0x5d, 0x42, 0x32] : [0xd8, 0xb0, 0x7c]; g.col[v * 4] = c[0]; g.col[v * 4 + 1] = c[1]; g.col[v * 4 + 2] = c[2]; }
  return g;
}
/** The leaf one needs for it. */
export function looseLeaf(g: Geo, word: number): Geo { const n = 7, wide = [0.002, 0.040, 0.062, 0.068, 0.058, 0.034, 0.002], at = (i: number, e: number): V3 => { const t = i / (n - 1); return [e * wide[i], 0.010 + 0.10 * t - 0.03 * t * t - 0.012 * e * e, 0.06 - 0.17 * t]; }; g.sheet(2, n - 1, (u, v) => at(Math.round(v * (n - 1)), (u - 0.5) * 2), { color: LEAF, kind: 'cloth', word, double: true, line: 'bold' }); return g; }

/** The moon stands behind them: a warm edge, and a little of it everywhere. uInk: before the moon they are black, like something that has been written. */
const MOONLIGHT = 'C = mix(C, vec3(.020, .030, .055), uInk * .93); C *= 1. + (1. - uInk) * uRim * (vec3(.34, .26, .10) + vec3(2.5, 1.9, .9) * pow(1. - max(dot(N, normalize(uEye - W)), 0.), 2.2) * smoothstep(-.3, .5, N.y));';

export type TanukiAct = 'drum' | 'pant' | 'hide' | 'dig' | 'roll' | 'pon' | 'tease' | 'caught' | 'proud' | 'sheepish';
export class Tanuki extends Folk<TanukiAct> {
  /** Light of the moon, 0..1, as on his friends (Troop.rim). */ readonly rim = { value: 0 }; readonly ink = { value: 0 };
  /** How hard each paw is on the belly right now. */
  readonly paws = new Float32Array(2);
  constructor(o: FolkOptions = {}) {
    super('tanuki', B, (r) => { const g = new Geo(171); body(g, r, o.word ?? 0, 1); return g.bake(); }, ACTS as unknown as Clips<never, TanukiAct>);
    this.body.reskin({ head: 'uniform float uRim; uniform float uInk;', uniforms: { uRim: this.rim, uInk: this.ink }, surface: MOONLIGHT });
    this.scale = o.scale ?? 1; this.speed = 1.7; this.stride = 0.42; this.spring(11, 0.30, 'x3'); this.spring(8, 0.34, 'x1', 'x2'); this.spring(10, 0.28, 'hat'); this.spring(9, 0.4, 'x4'); this.spring(15, 0.6, 'hips');
  }
  /** One beat: 0 his left paw, 1 his right one. */
  beat_(paw: number, k = 1): void { this.paws[paw & 1] = k; }
  override update(dt: number): void { const p = this.paws, e = Math.exp(-dt * 9); p[0] *= e; p[1] *= e; super.update(dt); }
}
type T = Tanuki;
const ACTS: Clips<T, TanukiAct> = {
  // left, right, on the drum everybody is born with
  drum: { d: 0, f: (p, t) => {
    const a = p.paws[0], b = p.paws[1], h = a + b; p.breathe(wave(t, 0.25)); p.reach(1, 0.10 + 0.24 * (1 - a), 0.40 + 0.16 * (1 - a), 0.36 - 0.03 * (1 - a)); p.reach(-1, -0.10 - 0.24 * (1 - b), 0.40 + 0.16 * (1 - b), 0.36 - 0.03 * (1 - b));
    p.g.x3.sx = 1 + 0.16 * h; p.g.x3.sy = 1 - 0.08 * h; p.g.x3.sz = 1 + 0.12 * h; p.g.hips.sy = 1 - 0.05 * h; p.g.hips.sx = p.g.hips.sz = 1 + 0.03 * h; p.g.head.rz = 0.13 * (a - b); p.g.head.rx = -0.10 + 0.10 * h; p.g.chest.rx = -0.10; p.g.hat.rx = -0.25 * h; p.g.x1.ry = 0.3 * (a - b); p.lids(1 - 0.92 * Math.min(1, h * 1.6)); p.lips(1 - Math.min(1, h * 1.5), 0.2 + 0.9 * h);
  }, k: 1.7 },
  // out of breath: he is not made for running
  pant: { d: 0, f: (p, t) => { const b = wave(t, 1.25); p.g.hips.y = -0.105; p.g.legL.rx = p.g.legR.rx = -1.35; p.g.legL.rz = 0.22; p.g.legR.rz = -0.22; p.breathe(b, 3.4); p.g.x3.sz = 1 + 0.07 * b; p.g.chest.rx = -0.10 + 0.03 * b; p.g.head.rx = -0.12 + 0.05 * b; p.reach(1, 0.32, 0.13, 0.02); p.reach(-1, -0.32, 0.13, 0.02); p.lids(0.6); p.lips(0, 0.95 + 0.25 * b); } },
  // if he cannot see anybody, nobody can see him
  hide: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.5)); p.reach(1, 0.085, 0.80, 0.30); p.reach(-1, -0.085, 0.80, 0.30); p.g.head.rx = 0.18; p.g.chest.rx = 0.12; p.g.x1.rx = 0.25 + 0.05 * wave(t, 7); p.lids(0.09); p.lips(1.1); }, eyes: false },
  dig: { d: 0, f: (p, t) => { const b = wave(t, 2.6), c = wave(t, 2.6, 0.5); p.g.hips.rx = 0.62; p.g.head.rx = -0.25; p.reach(1, 0.12, 0.16 + 0.10 * b, 0.42 - 0.10 * b); p.reach(-1, -0.12, 0.16 + 0.10 * c, 0.42 - 0.10 * c); p.g.x1.rx = -0.4 + 0.1 * b; p.lips(1); }, eyes: false, k: 1.6 },
  // on his back, all four paws in the air, and cannot stop
  roll: { d: 4.2, f: (p, t) => { const k = hold(t, 0.05, 0.4, 3.4, 4.0), s = Math.abs(wave(t, 2.9)), r = wave(t, 0.85) * k; p.g.hips.rx = -1.36 * k; p.g.hips.y = 0.03 * k + 0.03 * s * k; p.g.hips.z = -0.12 * k; p.g.hips.rz = 0.42 * r; p.g.legL.rx = (-0.5 + 0.55 * wave(t, 3.1)) * k; p.g.legR.rx = (-0.5 + 0.55 * wave(t, 3.1, 0.5)) * k; p.both(0, 0.42 + 0.03 * s, 0.35, 0.22, k); p.g.head.rx = (0.35 - 0.12 * s) * k; p.g.x3.sz = 1 + 0.12 * s * k; p.g.x3.sx = 1 + 0.05 * s * k; p.g.hat.rx = 0.3 * r; p.lids(1 - 0.91 * k); p.lips(1 - k, k * (0.95 + 0.4 * s)); }, k: 1.7, eyes: false },
  // both paws together before his nose, eyes shut, and a very big wish. The swap is at 0.62 s
  pon: { d: 1.0, begin: (p) => { p.hopIn(0.52, 0.20); }, f: (p, t) => { const k = hold(t, 0.02, 0.18, 0.60, 0.72), u = ramp(t, 0.5, 0.6); p.hang(); p.both(0, 0.60, 0.36, 0.05, k); p.g.hips.sy = 1 - 0.18 * k * (1 - u) + 0.10 * u * k; p.g.hips.sx = p.g.hips.sz = 1 + 0.09 * k * (1 - u); p.g.head.rx = 0.16 * k; p.g.hat.sy = 1 + 0.25 * k; p.g.x1.rx = -0.5 * k; p.lids(1 - 0.92 * k); p.lips(0.6); }, k: 2.2, eyes: false },
  // one paw pulls an eyelid down, and a tongue. Every child in Japan can do this
  tease: { d: 2.0, f: (p, t) => { const k = hold(t, 0.05, 0.25, 1.6, 1.9); p.hang(); p.reach(1, 0.105, 0.760, 0.265, k); p.g.head.rz = -0.16 * k; p.g.chest.rz = 0.10 * k; p.g.eyeL.sy = 1 + 0.35 * k; p.g.eyeR.sy = 1 - 0.85 * k; p.lips(1 - k, k * 1.05); p.g.x1.ry = 0.5 * wave(t, 2.2) * k; }, k: 1.7, eyes: false },
  // both paws up: all right, all right
  caught: { d: 2.4, begin: (p) => { p.hopIn(0.02, 0.22); }, f: (p, t) => { const k = hold(t, 0.02, 0.14, 1.8, 2.3), w = wave(t, 2.6) * 0.03; p.hang(); p.reach(1, 0.40 + w, 0.92, 0.10, k); p.reach(-1, -0.40 + w, 0.92, 0.10, k); p.g.head.rx = -0.06 * k; p.g.head.rz = w * 2; p.lids(1 + 0.2 * k); p.lips(1 - k, 0.9 * k); }, k: 2.2 },
  sheepish: { d: 2.6, f: (p, t) => { const k = hold(t, 0.05, 0.35, 2.1, 2.5), s = wave(t, 2.4) * 0.03 * k; p.hang(); p.reach(-1, -0.17 + s, 1.0, 0.02, k); p.g.head.rz = 0.16 * k; p.g.head.rx = 0.12 * k; p.g.chest.ry = 0.12 * wave(t, 0.8) * k; p.lids(1 - 0.75 * k); p.lips(1.3); }, k: 1.4, eyes: false },
  // the belly comes first
  proud: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.breathe(b, 1.8); p.g.chest.rx = -0.20; p.g.x3.sz = 1.16 + 0.03 * b; p.g.x3.sx = 1.05; p.reach(1, 0.27, 0.36, 0.10); p.reach(-1, -0.27, 0.36, 0.10); p.g.head.rx = -0.10; p.lids(0.55); p.lips(1.35); } },
};
void bump;

// ─────────────────────────────────────────────────────────────────────────── the twenty
const rig = folkRig(B), at = (n: FJ): string => { const i = rig.id[n] * 3; return `vec3(${rig.rest[i].toFixed(3)}, ${rig.rest[i + 1].toFixed(3)}, ${rig.rest[i + 2].toFixed(3)})`; }, is = (...n: FJ[]): string => n.map((x) => `b == ${rig.id[x]}`).join(' || ');
/** iPose: left paw, right paw, nod, and how much of a mouth. A negative nod below -9 = asleep on its feet. */
const POSE = /* glsl */ `
{ int b = int(bone.x + .5); vec3 q = position, m = normal; float hl = iPose.x, hr = iPose.y, hit = hl + hr, side = 0., h = 0.; float shut = clamp(hit * 1.7, 0., 1.);
  if (${is('x3')}) { vec3 o = vec3(0., .345, .12); q = o + (q - o) * vec3(1. + .16 * hit, 1. - .07 * hit, 1. + .16 * hit); }
  shut = max(shut, uCover);
  if (${is('eyeL')}) q.y = mix(q.y, .822 + (q.y - .822) * .10, shut); if (${is('eyeR')}) q.y = mix(q.y, .822 + (q.y - .822) * .10, shut);
  if (${is('oh')}) { vec3 o = ${at('oh')}; q = o + (q - o) * (.001 + iPose.w * 1.25); }
  if (${is('hat')}) { q.z -= (q.y - .975) * .5 * hit; }
  if (${is('head', 'eyeL', 'eyeR', 'smile', 'oh', 'hat')}) { vec3 o = ${at('head')}; float c = cos(iPose.z), s = sin(iPose.z), r = (hl - hr) * .14, C = cos(r), S = sin(r); vec3 p = q - o; p = vec3(p.x * C - p.y * S, p.x * S + p.y * C, p.z); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); q = p + o; m = vec3(m.x, m.y * c - m.z * s, m.y * s + m.z * c); }
  if (${is('armL', 'handL')}) { side = 1.; h = hl; } if (${is('armR', 'handR')}) { side = -1.; h = hr; }
  if (side != 0.) { vec3 o = vec3(side * .205, .59, .05), d = normalize(mix(mix(vec3(side * .34, -.02, .52), vec3(-side * .30, -.56, .80), h), vec3(-side * .15, .30, .40), uCover)), y = -d, x = normalize(cross(y, vec3(0., .2, 1.))), z = cross(x, y); q = o + x * (q.x - o.x) + y * (q.y - o.y) * 1.12 + z * (q.z - o.z); m = x * m.x + y * m.y + z * m.z; }
  if (${is('legL', 'footL', 'legR', 'footR')}) { vec3 o = vec3(0., .16, .04), p = q - o; q = o + vec3(p.x * 1.25, p.z * .95 + .02, -p.y * 1.05); m = vec3(m.x, m.z, -m.y); }
  q.y -= .055; wp = (instanceMatrix * vec4(q, 1.)).xyz; n = normalize(mat3(instanceMatrix) * m); }`;

/** Up to 21 of them (that is how many fit into one drawing without a buffer being sent). */
export class Troop {
  /** Light of the moon behind them, 0..1. */ readonly rim = { value: 0 };
  /** 1 = both paws before the eyes, all of them: they are counting. */ readonly cover = { value: 0 };
  /** 1 = they are ink. */ readonly ink = { value: 0 };
  readonly mesh: InstancedMesh; readonly pose: Float32Array; private readonly m: Float32Array; private readonly paw: Float32Array;
  constructor(ctx: SceneCtx, o: { word: number; count: number }) {
    const g = ctx.geo(173); body(g, rig, o.word, 0.62); const n = o.count, own: WorldMaterialOptions = { inst: true, head: 'uniform float uRim; uniform float uInk; uniform float uCover;\n#ifdef TROOP_V\nin vec4 bone; in vec4 iPose;\n#endif', vert: POSE, uniforms: { uRim: this.rim, uInk: this.ink, uCover: this.cover }, surface: MOONLIGHT }, m = worldMaterial(own), d = depthMaterial(own);
    for (const x of [m, d]) x.vertexShader = x.vertexShader.replace('#ifdef TROOP_V', '#if 1'); m.fragmentShader = m.fragmentShader.replace('#ifdef TROOP_V', '#if 0'); d.fragmentShader = d.fragmentShader.replace('#ifdef TROOP_V', '#if 0');
    const geo = g.bake(), p = new InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('iPose', p);
    this.mesh = ctx.instances(geo, Array.from({ length: n }, (_, i) => ({ at: [0, -3, 0] as V3, scale: 0.01, bright: [1, 0.84, 1.14, 0.93, 1.06][i % 5] })), { material: ctx.own(live(m, ['instanceMatrix', 'iPose'])), depth: ctx.own(live(d, ['instanceMatrix', 'iPose'])) }); this.mesh.frustumCulled = false; this.mesh.name = 'troop';
    this.pose = p.array as Float32Array; this.m = this.mesh.instanceMatrix.array as Float32Array; this.paw = new Float32Array(n * 2);
    ctx.onUpdate((dt) => { const e = Math.exp(-dt * 8.5), P = this.paw, q = this.pose; for (let i = 0; i < n; i++) { P[i * 2] *= e; P[i * 2 + 1] *= e; const k = i * 4, h = P[i * 2] + P[i * 2 + 1]; q[k] = P[i * 2]; q[k + 1] = P[i * 2 + 1]; q[k + 3] += ((h > 0.25 ? 1 : 0) - q[k + 3]) * Math.min(1, dt * 14); } });
  }
  /** Where number i is: place, size, which way, squashed by q (0 = not), and rolled over by a. */
  put(i: number, x: number, y: number, z: number, size: number, yaw: number, q = 0, a = 0): void {
    const m = this.m, o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw), w = size * (1 - q * 0.5), h = size * (1 + q), C = Math.cos(a), S = Math.sin(a);
    m[o] = c * C * w; m[o + 1] = S * w; m[o + 2] = -s * C * w; m[o + 4] = -c * S * h; m[o + 5] = C * h; m[o + 6] = s * S * h; m[o + 8] = s * w; m[o + 9] = 0; m[o + 10] = c * w; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
  }
  away(i: number): void { this.put(i, 0, -3, 0, 0.001, 0); }
  nod(i: number, a: number): void { this.pose[i * 4 + 2] = a; }
  hit(i: number, paw: number, k = 1): void { this.paw[i * 2 + (paw & 1)] = k; }
}
