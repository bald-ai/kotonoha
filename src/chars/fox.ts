/**
 * The fox everyone calls Tegami. One sheet of paper, folded: sharp ears, sharp nose, a tail like a brush that was dipped in ink.
 * It wants to be read. It is afraid of being read. Everything it does comes from those two sentences, and nobody ever says them.
 *
 *   const fox = new Fox();                 app.addCompanion(fox);
 *   fox.settle('sit');                     await fox.play('sneeze');
 *   fox.play('point')                      // points with its nose at whatever lookAt() was given
 *   await fox.shy(her)                     // the hand joke: jumps back a metre from someone
 *
 * Timing (STORY.md §2): the joke is in the pause. It freezes before it reacts, one ear moves first, it never looks into the camera.
 */
import { BufferAttribute, Vector3, type RawShaderMaterial, type Texture } from 'three';
import { CH_ALWAYS, Geo, mix, type FaceOpts, type V3 } from '../kit/geo';
import { INK as INKS, PIGMENT } from '../core/look-palette';
import { Rig, type Joint } from '../core/puppet';
import { U } from '../core/materials';
import type { Actor } from '../core/actor';
import { CH } from './channels';
import { Performer, TAU, bump, dice, hold, ramp, wave, type Clips } from './perform';
import { LETTER_SKIN, foxPage, inked } from './sheet';

// Standing: back 26 cm high, ears at 53, tail tip behind. Built facing +Z.
const RIG = new Rig([
  ['hips', null, [0, 0.200, -0.095]], ['chest', 'hips', [0, 0.215, 0.020]], ['neck', 'chest', [0, 0.235, 0.088]], ['head', 'neck', [0, 0.292, 0.112]],
  ['jaw', 'head', [0, 0.272, 0.165]], ['eyes', 'head', [0, 0.322, 0.185]], ['earL', 'head', [0.060, 0.372, 0.112]], ['earR', 'head', [-0.060, 0.372, 0.112]],
  ['foreL', 'chest', [0.040, 0.195, 0.070]], ['pawL', 'foreL', [0.038, 0.085, 0.066]], ['foreR', 'chest', [-0.040, 0.195, 0.070]], ['pawR', 'foreR', [-0.038, 0.085, 0.066]],
  ['thighL', 'hips', [0.046, 0.190, -0.098]], ['footL', 'thighL', [0.050, 0.082, -0.150]], ['thighR', 'hips', [-0.046, 0.190, -0.098]], ['footR', 'thighR', [-0.050, 0.082, -0.150]],
  ['t1', 'hips', [0, 0.218, -0.150]], ['t2', 't1', [0, 0.262, -0.232]], ['t3', 't2', [0, 0.330, -0.305]], ['t4', 't3', [0, 0.420, -0.352]],
  ['tag', 't1', [0, 0.196, -0.160]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id, PAPER = INKS.paper, INNER = mix(INKS.paper, PIGMENT.earth, 0.22), INK = INKS.sumi;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Folds: facets that turn themselves outwards, away from a point inside the part. */
class Fold {
  constructor(readonly g: Geo, readonly o: FaceOpts, readonly c: V3) {}
  f(...p: V3[]): this {
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0])), m = p.reduce<V3>((a, q) => add(a, q, 1 / p.length), [0, 0, 0]);
    this.g.poly(dot(n, sub(m, this.c)) < 0 ? p.reverse() : p, this.o); return this;
  }
  /** The same on both sides of the body. */
  ff(...p: V3[]): this { this.f(...p); return this.f(...p.map((q): V3 => [-q[0], q[1], q[2]])); }
}

function model(): Geo {
  const g = new Geo(77); g.paint({ color: PAPER, kind: 'paper', word: CH.fox, line: 'bold' });
  // one animal, one bold outline: body, head, legs and tail are parts of it, with fainter lines between them
  const ID = g.newId(), of = (joint: number) => ID + (joint === j.head || joint === j.jaw || joint === j.earL || joint === j.earR || joint === j.eyes ? 1 : joint >= j.foreL && joint <= j.footR ? 2 : joint >= j.t1 ? 3 : 0);
  const part = (joint: number, c: V3, o: FaceOpts = {}) => new Fold(g, { joint, id: of(joint), ...o }, c);
  // ── body: two rigid halves and a waist that bends
  const T: V3[] = [[0, 0.232, 0.112], [0, 0.262, 0.050], [0, 0.236, -0.028], [0, 0.254, -0.100], [0, 0.218, -0.156]];
  const S: V3[] = [[0.036, 0.200, 0.106], [0.062, 0.198, 0.052], [0.044, 0.196, -0.024], [0.060, 0.196, -0.098], [0.026, 0.190, -0.154]];
  const B: V3[] = [[0, 0.150, 0.110], [0, 0.118, 0.056], [0, 0.152, -0.024], [0, 0.140, -0.092], [0, 0.166, -0.148]];
  const v0 = g.nv, body = part(j.chest, [0, 0.19, -0.02]);
  for (let i = 0; i < 4; i++) { body.ff(T[i], T[i + 1], S[i + 1]); body.ff(T[i], S[i + 1], S[i]); body.ff(S[i], S[i + 1], B[i + 1]); body.ff(S[i], B[i + 1], B[i]); }
  body.f(T[0], S[0], B[0], [-S[0][0], S[0][1], S[0][2]]); body.f(T[4], S[4], B[4], [-S[4][0], S[4][1], S[4][2]]);
  for (let v = v0; v < g.nv; v++) { const z = g.pos[v * 3 + 2], k = z > 0.03 ? 0 : z < -0.08 ? 255 : 128, o = v * 4; g.bon[o] = j.chest; g.bon[o + 1] = j.hips; g.bon[o + 2] = k; }
  // ruff: three points of a second sheet over the chest
  const ruff = part(j.neck, [0, 0.21, 0.03], { double: true });
  ruff.f([0.056, 0.252, 0.086], [0.004, 0.262, 0.120], [0.030, 0.158, 0.142]); ruff.f([-0.056, 0.252, 0.086], [-0.004, 0.262, 0.120], [-0.030, 0.158, 0.142]);
  part(j.neck, [0, 0.21, 0.03], { double: true }).f([0.028, 0.262, 0.118], [-0.028, 0.262, 0.118], [0, 0.126, 0.158]);
  // neck: a short folded collar between chest and head
  const nk = part(j.neck, [0, 0.262, 0.085]); nk.ff([0, 0.262, 0.050], [0, 0.318, 0.070], [0.046, 0.292, 0.096]); nk.ff([0, 0.262, 0.050], [0.046, 0.292, 0.096], [0.052, 0.225, 0.080]); nk.ff([0.052, 0.225, 0.080], [0.046, 0.292, 0.096], [0, 0.262, 0.132]); nk.ff([0.052, 0.225, 0.080], [0, 0.262, 0.132], [0, 0.190, 0.120]);
  // ── legs: strips folded in three, creased at the wrist
  for (const s of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * s, p[1], p[2]], F = s > 0 ? j.foreL : j.foreR, P = s > 0 ? j.pawL : j.pawR, H = s > 0 ? j.thighL : j.thighR, K = s > 0 ? j.footL : j.footR;
    const a = part(F, m([0.040, 0.14, 0.070])), up: V3[] = [[0.016, 0.200, 0.094], [0.060, 0.212, 0.070], [0.030, 0.196, 0.046]].map((q) => m(q as unknown as V3)), lo: V3[] = [[0.026, 0.080, 0.080], [0.050, 0.083, 0.066], [0.032, 0.080, 0.052]].map((q) => m(q as unknown as V3));
    for (let i = 0; i < 3; i++) { const k = (i + 1) % 3; a.f(up[i], up[k], lo[k], lo[i]); }
    const b = part(P, m([0.037, 0.045, 0.068])), top: V3[] = [[0.024, 0.090, 0.083], [0.052, 0.090, 0.066], [0.031, 0.090, 0.050]].map((q) => m(q as unknown as V3)), an: V3[] = [[0.027, 0.018, 0.080], [0.047, 0.018, 0.070], [0.034, 0.012, 0.058]].map((q) => m(q as unknown as V3)), toe = m([0.036, 0, 0.122]), heel = m([0.036, 0, 0.058]);
    for (let i = 0; i < 3; i++) { const k = (i + 1) % 3; b.f(top[i], top[k], an[k], an[i]); }
    b.f(an[0], an[1], toe); b.f(an[1], heel, toe); b.f(an[0], toe, heel); b.f(an[1], an[2], heel); b.f(an[2], an[0], heel);
    // haunch: one squash fold, the biggest facet on the animal
    const h = part(H, m([0.040, 0.15, -0.105])), hip = m([0.040, 0.236, -0.110]), kn = m([0.056, 0.108, -0.040]), hk = m([0.050, 0.074, -0.152]), ou = m([0.080, 0.158, -0.100]), rm = m([0.030, 0.196, -0.158]), inn = m([0.026, 0.130, -0.095]);
    h.f(hip, ou, kn); h.f(ou, hk, kn); h.f(hip, rm, ou); h.f(rm, hk, ou); h.f(hip, kn, inn); h.f(kn, hk, inn); h.f(hk, rm, inn); h.f(rm, hip, inn);
    const c = part(K, m([0.049, 0.04, -0.142])), a1: V3[] = [[0.038, 0.086, -0.146], [0.060, 0.086, -0.146], [0.049, 0.078, -0.168]].map((q) => m(q as unknown as V3)), a2: V3[] = [[0.041, 0.018, -0.134], [0.058, 0.018, -0.134], [0.049, 0.010, -0.150]].map((q) => m(q as unknown as V3)), t2 = m([0.049, 0, -0.082]), h2 = m([0.049, 0, -0.150]);
    for (let i = 0; i < 3; i++) { const k = (i + 1) % 3; c.f(a1[i], a1[k], a2[k], a2[i]); }
    c.f(a2[0], a2[1], t2); c.f(a2[1], h2, t2); c.f(a2[0], t2, h2); c.f(a2[1], a2[2], h2); c.f(a2[2], a2[0], h2);
  }
  // ── tail: a brush. The last third was dipped.
  const TP: V3[] = [[0, 0.214, -0.140], [0, 0.236, -0.192], [0, 0.272, -0.246], [0, 0.322, -0.298], [0, 0.384, -0.336], [0, 0.452, -0.352], [0, 0.530, -0.346]], W = [0.014, 0.036, 0.058, 0.070, 0.064, 0.040, 0], tj = [[j.t1, j.t1, 0], [j.t1, j.t2, 90], [j.t1, j.t2, 255], [j.t2, j.t3, 230], [j.t3, j.t4, 90], [j.t3, j.t4, 255], [j.t4, j.t4, 0]] as const;
  const ring = (i: number, w = W[i]): V3[] => { const a = TP[Math.max(0, i - 1)], b = TP[Math.min(6, i + 1)], t = unit(sub(b, a)), up = unit(cross(t, [1, 0, 0])); return [[w, TP[i][1], TP[i][2]], add(TP[i], up, w * 0.46), [-w, TP[i][1], TP[i][2]], add(TP[i], up, -w * 0.46)]; };
  const tv = g.nv, tail = part(j.t1, [0, 0, 0]), rings = TP.map((_, i) => ring(i));
  const seg = (A: V3[], Bq: V3[], c: V3, o: FaceOpts) => { const f = new Fold(g, { ...tail.o, ...o }, c); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; if (dist2(Bq[i], Bq[k]) < 1e-9) f.f(A[i], A[k], Bq[i]); else f.f(A[i], A[k], Bq[k], Bq[i]); } };
  for (let i = 0; i < 4; i++) seg(rings[i], rings[i + 1], add(TP[i], sub(TP[i + 1], TP[i]), 0.5), {});
  { // the tide line of the ink: one tooth on every side
    const A = rings[4], C = rings[5], c = add(TP[4], sub(TP[5], TP[4]), 0.5), mid = (a: V3, b: V3, k: number) => add(a, sub(b, a), k), ink: FaceOpts = { color: INK, kind: 'ink', word: CH_ALWAYS }, fp = new Fold(g, tail.o, c), fi = new Fold(g, { ...tail.o, ...ink }, c);
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, a = mid(A[i], C[i], 0.12), b = mid(A[k], C[k], 0.12), up = mid(mid(A[i], A[k], 0.5), mid(C[i], C[k], 0.5), 0.72); fp.f(A[i], A[k], b, a); fp.f(a, b, up); fi.f(a, up, C[i]); fi.f(up, b, C[k]); fi.f(up, C[k], C[i]); }
    seg(rings[5], rings[6], mid(TP[5], TP[6], 0.4), ink);
  }
  for (let v = tv; v < g.nv; v++) { let best = 0, d = 1e9; for (let i = 0; i < 7; i++) { const q = (g.pos[v * 3 + 1] - TP[i][1]) ** 2 + (g.pos[v * 3 + 2] - TP[i][2]) ** 2; if (q < d) { d = q; best = i; } } const o = v * 4; g.bon[o] = tj[best][0]; g.bon[o + 1] = tj[best][1]; g.bon[o + 2] = tj[best][2]; }
  // ── head
  const hc: V3 = [0, 0.292, 0.100], H = 0.50, at = (x: number, y: number, z: number): V3 => [x * H, hc[1] + 0.030 + y * H, hc[2] + 0.012 + z * H];
  const nose = at(0, -0.078, 0.335), stop = at(0, 0.045, 0.165), fore = at(0, 0.150, 0.085), crown = at(0, 0.175, -0.050), e1 = at(0.045, 0.168, 0.030), e2 = at(0.205, 0.070, -0.005), e3 = at(0.105, 0.115, -0.110), ck = at(0.262, -0.055, 0), mz = at(0.078, -0.052, 0.170), chin = at(0, -0.118, 0.150), jaw = at(0, -0.120, -0.020), back = at(0, 0.030, -0.180);
  const hd = part(j.head, at(0, 0, 0.02));
  hd.ff(nose, mz, stop); hd.ff(stop, mz, ck); hd.ff(stop, ck, e2); hd.ff(stop, e2, e1); hd.ff(stop, e1, fore); hd.ff(fore, e1, crown); hd.ff(jaw, back, ck); hd.ff(ck, back, e2); hd.ff(e2, back, e3); hd.ff(e3, back, crown); hd.ff(e1, e3, crown); hd.ff(e1, e2, e3); /* (under the ear: when it turns back to listen one saw through its head) */ hd.ff(mz, at(0, -0.062, 0.12), ck); hd.ff(ck, at(0, -0.062, 0.12), jaw);
  part(j.head, at(0, 0.2, 0.2), { color: INNER }).f(nose, mz, at(0, -0.062, 0.12), at(-0.078, -0.052, 0.170));
  // cheek fluff: a second sheet, folded back
  part(j.head, at(0, 0, 0), { double: true }).ff(at(0.165, 0.020, 0.060), at(0.290, -0.030, -0.030), at(0.245, -0.098, -0.020)).ff(at(0.165, 0.020, 0.060), at(0.245, -0.098, -0.020), at(0.180, -0.070, 0.035));
  const jw = part(j.jaw, at(0, -0.06, 0.12)), tip = at(0, -0.092, 0.285); jw.ff(tip, at(0.066, -0.060, 0.165), chin); jw.ff(at(0.066, -0.060, 0.165), at(0.12, -0.075, 0.075), chin); jw.f(tip, at(0.066, -0.060, 0.165), at(0, -0.056, 0.12), at(-0.066, -0.060, 0.165)); jw.ff(chin, at(0.12, -0.075, 0.075), jaw);
  for (const s of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * s, p[1], p[2]], E = s > 0 ? j.earL : j.earR, tp = m(at(0.215, 0.470, -0.005)), md = m(at(0.108, 0.168, 0.052)), a = m(at(0.042, 0.160, 0.026)), b = m(at(0.208, 0.058, -0.005)), c = m(at(0.105, 0.105, -0.110));
    const e = part(E, m(at(0.13, 0.16, -0.05))); e.f(a, md, tp); e.f(md, b, tp); e.f(b, c, tp); e.f(c, a, tp);
    // the shaded inside of the ear, one sheet deeper
    const L3 = (p: V3, q: V3, r: V3, u: number, w: number, x: number): V3 => [0, 1, 2].map((i) => p[i] * u + q[i] * w + r[i] * x) as unknown as V3, o: V3 = [0, 0.001, 0.0030];
    const f = part(E, m(at(0.13, 0.16, -0.2)), { color: INNER }); f.f(add(L3(a, md, tp, 0.66, 0.14, 0.20), o), add(L3(a, md, tp, 0.10, 0.72, 0.18), o), add(L3(a, md, tp, 0.12, 0.08, 0.80), o)); f.f(add(L3(b, md, tp, 0.10, 0.72, 0.18), o), add(L3(b, md, tp, 0.64, 0.14, 0.22), o), add(L3(b, md, tp, 0.10, 0.08, 0.82), o));
    // eye: one drop of ink, big enough to be seen from far away
    const q2 = (p: V3) => m(p), n0 = unit(cross(sub(q2(ck), stop), sub(q2(e2), stop))), n: V3 = n0[2] < 0 ? [-n0[0], -n0[1], -n0[2]] : n0, ec = add(L3(stop, q2(ck), q2(e2), 0.43, 0.29, 0.28), n, 0.0022), T2 = unit(cross([s * -0.2, 1, 0], n)), B2 = cross(n, T2);
    const disc = (cc: V3, rx: number, ry: number, k: number, op: FaceOpts) => { const pts: V3[] = []; for (let i = 0; i < k; i++) { const an = (i / k) * TAU; pts.push(add(add(cc, T2, Math.cos(an) * rx), B2, Math.sin(an) * ry)); } g.poly(pts, op); };
    const id = ID + 1; disc(ec, 0.0185, 0.0262, 14, { color: INK, kind: 'ink', word: CH_ALWAYS, joint: j.eyes, id }); disc(add(add(ec, n, 0.0012), [0.0046, 0.0094, 0]), 0.0056, 0.0070, 8, { color: '#fffdf6', kind: 'ink', word: CH_ALWAYS, joint: j.eyes, id });
  }
  const no = part(j.head, at(0, -0.06, 0.28), { color: INK, kind: 'ink', word: CH_ALWAYS }), nt = add(nose, [0, 0.0015, 0.007]), n1 = at(0.030, -0.046, 0.292), n2 = at(0, -0.030, 0.290), n3 = at(0, -0.092, 0.296); no.ff(nt, n1, n2); no.ff(nt, n3, n1);
  // ── the blank tag. A loop of thread lies loosely round the root of the tail: up there it stays with the tail, its knot goes with the tag
  const thread: FaceOpts = { color: INKS.grey, kind: 'ink', joint: j.tag, line: 'thin' }, lo = g.nv;
  for (const s of [1, -1]) g.rod([s * 0.0255, 0.2255, -0.1685], [0, 0.196, -0.160], 0.0016, { ...thread, sides: 3 });
  g.tube([[-0.0262, 0.2250, -0.1682], [-0.0140, 0.2342, -0.1646], [0, 0.2392, -0.1626], [0.0140, 0.2342, -0.1646], [0.0262, 0.2250, -0.1682]], 0.0016, { ...thread, sides: 3, id: ID });
  for (let v = lo; v < g.nv; v++) if (g.pos[v * 3 + 1] > 0.211) { g.bon[v * 4 + 1] = j.t1; g.bon[v * 4 + 2] = 255; }
  g.rod([0, 0.196, -0.160], [0, 0.148, -0.160], 0.0016, { ...thread, sides: 3 });
  g.plate([[-0.017, -0.058], [0.017, -0.058], [0.017, -0.010], [0.008, 0], [-0.008, 0], [-0.017, -0.010]], 0.0035, { joint: j.tag, color: PAPER }).rotY(Math.PI / 2).move(0, 0.150, -0.160);
  return g;
}
const dist2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export type FoxAct = 'stand' | 'sit' | 'lie' | 'sleep' | 'sulk' | 'innocent' | 'flat' | 'sniff' | 'tilt' | 'sneeze' | 'cough' | 'point' | 'eat' | 'shiver' | 'shake' | 'joy' | 'proud' | 'leap' | 'push' | 'paw' | 'offended' | 'listen' | 'yawn' | 'bow' | 'scratch' | 'back' | 'nod' | 'look'
  | 'wary' | 'palm' | 'paws' | 'draw' | 'small' | 'peep';

const v = new Vector3();
/** The knot of the tag's thread, in the rest pose. */
const TIED: V3 = [0, 0.196, -0.160];

export class Fox extends Performer<J, FoxAct> {
  private blinkAt = 1.3; private earAt = 2.0000000000000004; private earSide = 1; private earT = 9.5; private tagSide = 1; private hopAt = -1.5; private hopH = -0;
  /** How much the tail swishes: 0 still .. 1 pleased. */
  wag = 0.25;

  constructor() {
    super('fox', RIG, model().bake(), 'sit');
    this.scale = 1.35; this.eyeLevel = 0.44; this.speed = 2.7; this.stride = 0.40;
    this.spring(30, 0.42, 'earL', 'earR'); this.spring(10, 0.55, 't1', 'tag'); this.spring(9, 0.5, 't2'); this.spring(8.4, 0.46, 't3'); this.spring(8, 0.42, 't4'); this.spring(24, 0.9, 'eyes', 'jaw'); this.spring(22, 0.85, 'pawL', 'pawR', 'footL', 'footR');
  }
  // ── poses are built from a few words of body language
  private ears(back: number, out: number): void { const a = this.g.earL, b = this.g.earR; a.rx = b.rx = -back; a.rz = -out; b.rz = out; }
  private tail(up: number, curl: number, side = 0): void { const g = this.g; g.t1.rx = up; g.t2.rx = curl; g.t3.rx = curl; g.t4.rx = curl; g.t1.ry = side; g.t2.ry = side * 0.6; g.t3.ry = side * 0.5; g.t4.ry = side * 0.4; }
  private eyelid(open: number): void { this.g.eyes.sy = Math.max(0.07, open); }
  /** Sitting: the back end goes down, the front stays up on two straight paper legs. */
  private seat(k: number): void {
    const g = this.g; g.hips.rx = -0.88 * k; g.hips.y = -0.118 * k; g.hips.z = 0.012 * k; g.chest.rx = 0.10 * k;
    g.foreL.rx = g.foreR.rx = 0.80 * k; g.pawL.rx = g.pawR.rx = -0.02 * k; g.neck.rx = 0.42 * k; g.head.rx = 0.34 * k;
    g.thighL.rx = g.thighR.rx = -0.62 * k; g.footL.rx = g.footR.rx = 1.42 * k; g.thighL.rz = 0.16 * k; g.thighR.rz = -0.16 * k;
  }

  protected readonly clips: Clips<Fox, FoxAct> = {
    stand: { d: 0, f: (p, t) => { const b = wave(t, 0.4); p.g.chest.y = b * 0.0025; p.g.neck.rx = -0.05; p.tail(0.12 + b * 0.03, 0.05, wave(t, 0.45) * 0.22 * p.wag * 2); } },
    sit: { d: 0, f: (p, t) => { p.seat(1); const b = wave(t, 0.33); p.g.chest.rx += b * 0.012; p.tail(0.62, 0.10, 0.62 + wave(t, 0.4) * 0.16 * p.wag * 2); p.g.t4.rx += wave(t, 0.8) * 0.16 * p.wag; } },
    // sits with its back to you, one ear left behind to listen. The scene turns it round; this is the rest of it.
    sulk: { d: 0, f: (p, t) => { p.seat(1); p.g.chest.rx = 0.20; p.g.neck.rx = 0.30; p.g.head.rx = 0.02; p.g.head.rz = -0.05; p.ears(0.35, 0.10); p.g.earR.ry = 1.9 + wave(t, 0.23) * 0.2; p.g.earR.rx = 0.05; p.tail(0.30, -0.10, 1.15); p.g.t4.ry = 0.5 + bump(t % 2.6, 0, 0.28) * 0.9; p.eyelid(0.55); }, eyes: false },
    offended: { d: 1.5, f: (p, t) => { const k = hold(t, 0.45, 0.6, 1.3, 1.5); p.g.head.rx += -0.42 * k; p.g.neck.rx += -0.12 * k; p.g.head.ry = 0.55 * k; p.ears(0.55 * k, 0.12 * k); p.eyelid(1 - 0.9 * k); p.g.chest.rx -= 0.06 * k; }, k: 1.4, eyes: false },
    lie: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.3); g.hips.y = -0.118; g.hips.rx = 0.02; g.thighL.rx = g.thighR.rx = -1.05; g.footL.rx = g.footR.rx = 1.35; g.thighL.rz = 0.22; g.thighR.rz = -0.22; g.foreL.rx = g.foreR.rx = -1.42; g.pawL.rx = g.pawR.rx = 0.02; g.foreL.rz = 0.05; g.foreR.rz = -0.05; g.chest.rx = -0.02 + b * 0.01; g.neck.rx = 0.10; g.head.rx = 0.05; p.tail(-0.35, 0.05, 0.9 + wave(t, 0.3) * 0.1); } },
    // curled up: the size of an envelope
    sleep: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.16); g.hips.y = -0.126; g.hips.ry = -0.55; g.chest.ry = 0.95; g.chest.rx = 0.03 + b * 0.02; g.chest.sy = 1 + b * 0.02; g.neck.ry = 0.85; g.neck.rx = 0.78; g.neck.y = -0.016; g.head.ry = 0.35; g.head.rx = -0.60 + b * 0.015; g.head.y = -0.012; g.thighL.rx = g.thighR.rx = -1.15; g.footL.rx = g.footR.rx = 1.45; g.foreL.rx = g.foreR.rx = -1.40; g.pawL.rx = g.pawR.rx = 0.2; g.foreL.ry = 0.7; g.foreR.ry = 0.7; g.t1.rx = -0.82; g.t1.ry = -1.25; g.t2.rx = -0.27; g.t2.ry = -0.85; g.t3.rx = -0.33; g.t3.ry = -0.80; g.t4.rx = -0.55; g.t4.ry = -0.70; p.ears(1.15 - bump(t % 5.3, 0, 0.2) * 0.5, -0.02); p.eyelid(0); }, eyes: false },
    // folds itself up small and plays dead
    flat: { d: 0, f: (p, t) => { const g = p.g; g.hips.y = -0.148; g.hips.rx = 0.05; g.thighL.rx = g.thighR.rx = -1.35; g.footL.rx = g.footR.rx = 1.5; g.foreL.rx = g.foreR.rx = -1.52; g.chest.rx = -0.04; g.neck.rx = 0.52; g.head.rx = -0.25; g.chest.sy = 0.86; g.hips.sy = 0.86; p.ears(1.35, 0.42); p.tail(-0.75, -0.06, 0); p.eyelid(1 + wave(t, 7) * 0.02); g.eyes.sx = 1.12; g.hips.x = wave(t, 13) * 0.0016; }, k: 1.8, eyes: false },
    // the great innocent: chest out, eyes on a very interesting cloud
    innocent: { d: 0, f: (p, t) => { p.seat(1); p.g.neck.rx = 0.12; p.g.head.rx = -0.62 + wave(t, 0.14) * 0.05; p.g.head.ry = 0.42 + wave(t, 0.11) * 0.16; p.g.head.rz = 0.10; p.ears(-0.08, 0.02); p.g.earR.ry = 0.25; p.tail(0.62, 0.12, 0.62 + wave(t, 0.5) * 0.12); p.g.eyes.y = 0.003; }, eyes: false },
    sniff: { d: 1.9, f: (p, t) => { const k = hold(t, 0.05, 0.35, 1.5, 1.85), s = Math.max(0, wave(t, 5.2)) * hold(t, 0.4, 0.5, 1.35, 1.45); const g = p.g; g.hips.rx = 0.12 * k; g.chest.rx = 0.26 * k; g.neck.rx = (0.62 - 0.05 * s) * k; g.head.rx = (-0.10 - 0.10 * s) * k; g.foreL.rx = g.foreR.rx = -0.40 * k; g.foreL.y = g.foreR.y = 0; g.hips.y = -0.010 * k; p.ears(-0.20 * k, 0.05 * k); p.tail(0.5 * k + 0.12, 0.10, 0.1); g.jaw.rx = 0.10 * s; }, k: 1.4, eyes: false },
    tilt: { d: 1.9, f: (p, t) => { const k = hold(t, 0.30, 0.48, 1.55, 1.8), pre = hold(t, 0.04, 0.12, 1.6, 1.8); p.g.head.rz = 0.46 * k; p.g.head.y = 0.004 * k; p.g.earL.rz = -0.24 * pre; p.g.earL.rx = 0.12 * pre; p.g.earR.rz = 0.10 * k; }, walk: false },
    // the sneeze: it builds, it does not come, it comes, and it is much bigger than the fox
    sneeze: { d: 2.3, begin: (p) => { p.hopAt = 1.27; p.hopH = 0.07; }, f: (p, t) => {
      const a = ramp(t, 0.1, 0.45) * (1 - ramp(t, 0.55, 0.75)) * 0.5 + ramp(t, 0.8, 1.18) * (1 - ramp(t, 1.24, 1.28)), z = ramp(t, 1.24, 1.29) * (1 - ramp(t, 1.42, 1.75)), after = hold(t, 1.75, 1.85, 2.0, 2.2);
      p.g.head.rx += -0.62 * a + 0.85 * z; p.g.neck.rx += -0.22 * a + 0.42 * z; p.g.chest.rx += -0.10 * a + 0.22 * z; p.g.jaw.rx = 0.28 * a + 0.55 * z; p.eyelid(1 - 0.8 * a - 0.95 * z); p.ears(0.25 * a - 0.75 * z, 0.05 + 0.55 * z); p.g.t1.rx += 0.5 * z; p.g.t3.rx += 0.4 * z;
      p.g.head.ry += wave(t, 6) * 0.28 * after; p.g.head.sy = 1 + 0.06 * a - 0.10 * z; p.g.head.sz = 1 + 0.10 * z;
    }, k: 2.2, eyes: false },
    cough: { d: 1.0, f: (p, t) => { const z = bump(t, 0.15, 0.32) + 0.8 * bump(t, 0.42, 0.58); p.g.head.rx += 0.28 * z; p.g.jaw.rx = 0.35 * z; p.g.chest.rx += 0.06 * z; p.eyelid(1 - 0.9 * z); p.ears(0.2 * z, 0.1 * z); }, k: 2, eyes: false },
    // a pointer, but proud of it: nose, back and tail in one line, one paw up
    point: { d: 0, f: (p, t) => { const g = p.g; g.neck.rx = 0.30; g.head.rx = -0.10; g.head.z = 0.012; g.foreR.rx = -0.75; g.pawR.rx = 1.35; g.chest.rx = -0.02; g.hips.rx = -0.03; p.tail(-0.42, -0.24, wave(t, 6) * 0.014); p.ears(-0.25, 0.02); g.head.ry = p.lookYaw * 0.9; g.neck.ry = p.lookYaw * 0.25; g.head.rx += p.lookPitch * 0.8; }, k: 1.5, eyes: false },
    // eats the leaf: three bites, a stop, an innocent swallow
    eat: { d: 3.1, f: (p, t) => { const g = p.g, k = hold(t, 0.05, 0.30, 1.75, 1.95), c = Math.max(0, wave(t, 3.4)) * hold(t, 0.35, 0.4, 1.65, 1.7), sw = bump(t, 2.35, 2.75); g.neck.rx += 0.40 * k - 0.15 * sw; g.head.rx += 0.18 * k - 0.30 * hold(t, 1.95, 2.15, 2.8, 3.05); g.jaw.rx = 0.42 * c + 0.06 * k; g.head.rz = 0.10 * c; p.ears(0.12 * c, 0.06); g.neck.sy = 1 + 0.10 * sw; g.head.ry += 0.55 * hold(t, 1.95, 2.2, 2.85, 3.1); p.eyelid(1 - 0.35 * k); }, k: 1.6, eyes: false },
    shiver: { d: 1.7, f: (p, t) => { const k = hold(t, 0.05, 0.25, 1.3, 1.6), s = wave(t, 12.5); const g = p.g; g.hips.x = s * 0.0035 * k; g.chest.rz = s * 0.030 * k; g.head.rz = -s * 0.045 * k; g.head.y = -0.012 * k; g.neck.rx += 0.16 * k; p.ears(0.55 * k + s * 0.05 * k, 0.30 * k); p.eyelid(1 - 0.72 * k); g.t1.rx -= 0.35 * k; g.t2.ry = s * 0.10 * k; }, k: 2, eyes: false },
    // shakes the water off (paper hates it): starts at the nose, ends at the tail
    shake: { d: 1.25, f: (p, t) => { const g = p.g, s = (d: number) => wave(t - d, 6.4) * hold(t, 0.12 + d, 0.2 + d, 0.72 + d, 0.9 + d); g.head.rz = s(0) * 0.55; g.neck.rz = s(0.03) * 0.30; g.chest.rz = s(0.08) * 0.26; g.hips.rz = s(0.14) * 0.20; g.t1.rz = s(0.20) * 0.5; g.t2.ry = s(0.24) * 0.7; g.t3.ry = s(0.28) * 0.7; g.earL.rz = -0.2 + s(0.02) * 0.9; g.earR.rz = 0.2 + s(0.02) * 0.9; p.eyelid(0.1); }, k: 2.4, eyes: false },
    // joy: one spin, as if by accident, then it sits down as if nothing had happened
    joy: { d: 1.7, begin: (p) => { p.spin = p.yaw; p.hopAt = 0.02; p.hopH = 0.15; p.hop2 = 0.62; }, end: (p) => { p.yaw = p.spin; }, f: (p, t) => { const u = ramp(t, 0.02, 1.05); p.yaw = p.spin + u * TAU; const g = p.g, k = hold(t, 0, 0.1, 1.05, 1.3), s = wave(t, 3.1); g.foreL.rx = -0.65 * k * (0.5 + 0.5 * s); g.foreR.rx = -0.65 * k * (0.5 - 0.5 * s); g.thighL.rx = 0.55 * k * s; g.thighR.rx = -0.55 * k * s; g.head.rx = -0.22 * k; g.head.rz = 0.14 * k; p.ears(-0.10 * k, 0.16 * k); p.tail(0.75 * k + 0.12, 0.18 * k, 0.75 * k); g.jaw.rx = 0.16 * k; }, k: 1.6, eyes: false },
    proud: { d: 0, f: (p, t) => { const g = p.g; g.chest.rx = -0.16; g.neck.rx = -0.30; g.head.rx = 0.10; p.ears(-0.12, -0.03); p.tail(0.68, 0.16, wave(t, 0.9) * 0.18); p.eyelid(0.52); g.foreL.rx = 0.10; g.foreR.rx = 0.10; }, walk: true, eyes: false },
    leap: { d: 0.9, begin: (p) => { p.hopAt = 0.16; p.hopH = 0.30; }, f: (p, t) => { const g = p.g, c = hold(t, 0, 0.12, 0.14, 0.22), a = hold(t, 0.16, 0.24, 0.42, 0.52), l = bump(t, 0.50, 0.72); g.hips.y = -0.045 * c - 0.030 * l; g.foreL.rx = g.foreR.rx = -1.15 * a + 0.15 * c; g.pawL.rx = g.pawR.rx = 0.35 * a; g.thighL.rx = g.thighR.rx = 0.95 * a - 0.35 * c - 0.2 * l; g.footL.rx = g.footR.rx = -0.3 * a + 0.55 * c + 0.3 * l; g.hips.rx = -0.22 * a + 0.10 * l; p.tail(0.12 - 0.35 * a + 0.35 * l, 0.05 - 0.10 * a, 0); p.ears(0.75 * a, 0.10 * a); }, k: 2, eyes: false },
    // pushes a leaf towards you and looks the other way
    push: { d: 2.4, f: (p, t) => { const g = p.g, k = hold(t, 0.05, 0.35, 1.2, 1.4), n = hold(t, 0.4, 0.75, 1.1, 1.25), away = hold(t, 1.45, 1.65, 2.1, 2.35); g.chest.rx = 0.22 * k; g.neck.rx = 0.70 * k; g.head.rx = -0.32 * k; g.foreL.rx = g.foreR.rx = -0.32 * k; g.hips.z = 0.035 * n; g.chest.z = 0.012 * n; g.head.ry = -0.95 * away; g.head.rx += -0.30 * away; p.ears(0.05 + 0.2 * k, 0.05); g.earR.ry = 0.5 * away; }, k: 1.4, eyes: false },
    // one paw in the hand, then it looks at the paw, surprised
    paw: { d: 2.6, f: (p, t) => { p.seat(1); const g = p.g, k = hold(t, 0.45, 0.85, 2.0, 2.4), s = hold(t, 1.25, 1.35, 2.1, 2.3); g.foreR.rx = 0.80 - 1.55 * k; g.pawR.rx = 0.45 * k; g.head.rx = 0.34 + 0.16 * k + 0.12 * s; g.head.ry = -0.22 * s; p.ears(-0.10 - 0.18 * s, 0.05); g.eyes.sx = g.eyes.sy = 1 + 0.14 * s; }, eyes: false },
    listen: { d: 2.0, f: (p, t) => { const g = p.g, a = hold(t, 0.10, 0.18, 1.6, 1.9), b = hold(t, 0.55, 0.63, 1.7, 1.95); g.earL.ry = -0.95 * a; g.earL.rx = 0.18 * a; g.earR.ry = -0.55 * b; g.head.ry += 0.50 * b; g.head.rz = -0.12 * b; }, eyes: false },
    yawn: { d: 2.4, f: (p, t) => { const g = p.g, k = hold(t, 0.2, 0.9, 1.35, 1.8); g.head.rx += -0.50 * k; g.jaw.rx = 0.75 * k; p.eyelid(1 - 0.95 * k); p.ears(0.60 * k, 0.28 * k); g.neck.sy = 1 + 0.05 * k; g.t4.rx = 0.6 * k; }, eyes: false },
    // it bows the way she has bowed to everything on this mountain (IV-3)
    bow: { d: 2.4, f: (p, t) => { const g = p.g, k = hold(t, 0.10, 0.75, 1.6, 2.2); g.hips.rx = 0.28 * k; g.chest.rx = 0.26 * k; g.foreL.rx = g.foreR.rx = -1.05 * k; g.pawL.rx = g.pawR.rx = 0.45 * k; g.neck.rx = 0.38 * k; g.head.rx = 0.22 * k; p.eyelid(1 - 0.95 * hold(t, 0.5, 0.75, 1.5, 1.7)); p.ears(0.50 * k, 0.16 * k); p.tail(0.12 + 0.35 * k, 0.05, 0); }, eyes: false },
    scratch: { d: 1.9, f: (p, t) => { p.seat(1); const g = p.g, k = hold(t, 0.1, 0.35, 1.45, 1.8), s = wave(t, 7.5) * k; g.thighL.rx = -0.62 - 1.35 * k + s * 0.22; g.footL.rx = 1.42 - 0.5 * k - s * 0.3; g.thighL.rz = 0.16 + 0.5 * k; g.head.rz = 0.42 * k; g.head.rx = 0.34 + 0.12 * k; g.chest.rz = 0.14 * k; g.earL.rz = -0.3 * k + s * 0.2; p.eyelid(1 - 0.92 * k); }, k: 1.5, eyes: false },
    // steps back from a hand: freeze, then it is suddenly somewhere else
    back: { d: 1.2, begin: (p) => { p.hopAt = 0.42; p.hopH = 0.16; }, f: (p, t) => { const g = p.g, fr = hold(t, 0, 0.03, 0.40, 0.44), a = hold(t, 0.42, 0.50, 0.66, 0.80), l = bump(t, 0.74, 1.05); g.neck.rx += -0.14 * fr - 0.35 * a; g.head.rx += 0.16 * fr; g.foreL.rx = g.foreR.rx = 0.55 * a - 0.35 * l; g.thighL.rx = g.thighR.rx = -0.50 * a - 0.3 * l; g.hips.y = -0.028 * l; g.earL.rx = -0.85 * hold(t, 0.14, 0.18, 0.95, 1.15); g.earR.rx = -0.85 * hold(t, 0.40, 0.43, 0.95, 1.15); p.tail(0.12 + 0.5 * a, 0.1, 0); g.eyes.sx = g.eyes.sy = 1 + 0.12 * fr; }, k: 2.2, eyes: false },
    // comes nearer, against its better judgement: low, neck long, ears not sure. Walk it slowly (speed 0.35)
    wary: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.7); g.hips.y = -0.030; g.chest.y = -0.020; g.chest.rx = 0.10; g.foreL.rx = g.foreR.rx = -0.22; g.thighL.rx = g.thighR.rx = -0.30; g.footL.rx = g.footR.rx = 0.50; g.neck.rx = 0.52; g.neck.z = 0.012; g.head.rx = -0.34 + b * 0.02; g.head.z = 0.016; p.ears(0.55, 0.16); g.earL.rx = -0.18 + 0.12 * b; p.tail(-0.38, 0.06, wave(t, 0.4) * 0.12); }, walk: true, k: 1.1, eyes: false },
    // its forehead in her hand. Everything lets go at once, from the ears to the tail
    palm: { d: 0, f: (p, t) => { p.seat(0.66); const g = p.g, b = wave(t, 0.17); g.chest.rx += 0.24; g.neck.rx = 0.98 + b * 0.012; g.neck.z = 0.022; g.head.rx = 0.34 + b * 0.02; g.head.rz = 0.10; g.head.z = 0.012; p.ears(0.92 + b * 0.05, 0.40); p.eyelid(0); g.chest.sy = 1 + b * 0.02; p.tail(0.30, 0.06, 0.45 + wave(t, 0.22) * 0.22); }, k: 0.7, eyes: false },
    // one paw. The other paw. There are words on them
    paws: { d: 4.6, f: (p, t) => { p.seat(1); const g = p.g, a = hold(t, 0.3, 0.75, 1.75, 2.1), b = hold(t, 2.3, 2.75, 3.75, 4.2), w = 0.18 * (hold(t, 0.8, 0.95, 1.6, 1.8) + hold(t, 2.8, 2.95, 3.6, 3.8)); g.foreL.rx = 0.80 - 1.62 * a; g.pawL.rx = 0.55 * a; g.foreR.rx = 0.80 - 1.62 * b; g.pawR.rx = 0.55 * b; g.head.rx = 0.34 + 0.34 * Math.max(a, b); g.head.ry = 0.30 * a - 0.30 * b; g.head.rz = -0.14 * a + 0.14 * b; g.neck.rx += 0.10 * Math.max(a, b); g.eyes.sx = g.eyes.sy = 1 + w; p.ears(-0.12, 0.04); }, k: 1.1, eyes: false },
    // writes on the ground with the wet tip of its tail and watches over its shoulder, as if somebody else were doing it
    draw: { d: 3.4, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.45, 2.9, 3.3), a = wave(t, 0.85, -0.1) * hold(t, 0.5, 0.6, 2.8, 2.9), d = Math.abs(wave(t, 0.85, 0.15)) * hold(t, 0.5, 0.6, 2.8, 2.9); g.hips.rx = -0.16 * k; g.hips.y = -0.014 * k; g.t1.rx = 0.12 - 1.22 * k; g.t2.rx = 0.05 - (0.40 + 0.05 * d) * k; g.t3.rx = 0.05 - (0.16 - 0.10 * d) * k; g.t4.rx = 0.05 + (0.34 - 0.30 * d) * k; g.t1.ry = 0.42 * a; g.t2.ry = 0.36 * a; g.t3.ry = 0.30 * a; g.t4.ry = 0.25 * a; g.hips.ry = -0.10 * a; g.head.ry = 1.05 * k; g.neck.ry = 0.55 * k; g.chest.ry = 0.22 * k; g.head.rx = 0.12 * k; p.ears(0.10, 0.02); g.earL.ry = 0.5 * k; }, k: 1.5, eyes: false },
    // folds itself up to the size of an envelope
    small: { d: 0, f: (p) => { p.clips.sleep.f(p, 0, 1); const g = p.g; g.hips.sx = 0.82; g.hips.sy = 0.62; p.ears(1.5, 0.05); p.eyelid(0.9); }, k: 1.6, eyes: false },
    // the head comes out of the envelope, looks left, looks right, sees her
    peep: { d: 3.0, f: (p, t) => { p.clips.sleep.f(p, 0, 1); const g = p.g, k = ramp(t, 0.2, 0.55), a = hold(t, 0.8, 0.95, 1.4, 1.55) - hold(t, 1.6, 1.8, 2.3, 2.45); g.neck.rx = 0.78 - 1.0 * k; g.neck.ry *= 1 - k; g.chest.ry *= 1 - 0.7 * k; g.head.rx = -0.60 + 0.75 * k; g.head.ry = 0.35 * (1 - k) + 0.75 * a; p.ears(1.15 * (1 - k) - 0.1 * k, 0.05); p.eyelid(k); }, k: 1.6, eyes: false },
    nod: { d: 0.9, f: (p, t) => { p.g.head.rx += 0.32 * (bump(t, 0.05, 0.36) + 0.7 * bump(t, 0.4, 0.72)); } },
    look: { d: 2.6, f: (p, t) => { const a = hold(t, 0.12, 0.3, 1.0, 1.2) * 0.75 - hold(t, 1.25, 1.45, 2.1, 2.4) * 0.8; p.g.head.ry += a; p.g.neck.ry += a * 0.25; p.g.earL.ry = -0.4 * hold(t, 0.02, 0.1, 0.9, 1.1); p.g.earR.ry = 0.4 * hold(t, 1.15, 1.23, 2.1, 2.3); }, eyes: false },
  };
  private spin = -0; private hop2 = -1.5;

  /** The hand joke (Act I): freeze, one ear, and it is a metre further away. */
  async shy(from: Actor, metres = 0.9): Promise<void> {
    this.settle('stand');
    const dx = this.pos.x - from.pos.x, dz = this.pos.z - from.pos.z, d = Math.hypot(dx, dz) || 1, x0 = this.pos.x, z0 = this.pos.z; let gone = 0;
    this.slide = (dt) => { if (this.actTime < 0.42 || this.act !== 'back') { if (this.act !== 'back') this.slide = null; return; } const k = ramp(this.actTime, 0.42, 0.80) * metres, step = k - gone; gone = k; if (this.nav && !this.nav.empty) this.nav.move(this.pos, (dx / d) * step, (dz / d) * step); else { this.pos.x = x0 + (dx / d) * k; this.pos.z = z0 + (dz / d) * k; } void dt; };
    await this.play('back');
    this.slide = null;
  }
  private slide: ((dt: number) => void) | null = null;
  /** Where it has to stand so that its forehead lies in her palm (she: settle('palm'), it: settle('palm')). `away` = metres before that, on the same line. */
  palmSpot(her: Actor, away = 0): { x: number; z: number; yaw: number } {
    const q = this.size || this.scale, d = 0.266 * her.scale + 0.245 * q + away, s = 0.079 * her.scale + 0.010 * q, y = her.yaw; return { x: her.pos.x + Math.sin(y) * d - Math.cos(y) * s, z: her.pos.z + Math.cos(y) * d + Math.sin(y) * s, yaw: y + Math.PI };
  }
  private size = -0;
  /** Into the envelope (or her bag) at this place: a hop, and it is as small as a folded sheet. Then it is hidden. `rest` 1 = stays visible, asleep. */
  async into(x: number, y: number, z: number, o: { small?: number; rest?: boolean } = {}): Promise<void> {
    this.size ||= this.scale; const s0 = this.scale, s1 = this.size * (o.small ?? 0.42), x0 = this.pos.x, y0 = this.pos.y, z0 = this.pos.z; this.settle('stand'); await this.play('sniff', { speed: 1.4 });
    this.settle('small'); this.hop(0.30 * this.size); let u = 0;
    await new Promise<void>((done) => { this.slide = (dt) => { u = Math.min(1, u + dt / 0.40); const k = u * u * (3 - 2 * u); this.pos.set(x0 + (x - x0) * k, y0 + (y - y0) * k, z0 + (z - z0) * k); this.scale = s0 + (s1 - s0) * k; if (u >= 1) { this.slide = null; done(); } }; });
    if (o.rest) { this.settle('sleep'); return; } this.visible = false;
  }
  /** Out again: the head first, then all of it at once, offended. */
  async outOf(x: number, y: number, z: number, o: { peep?: boolean } = {}): Promise<void> {
    const s1 = this.size || this.scale, s0 = this.scale, x0 = this.pos.x, y0 = this.pos.y, z0 = this.pos.z; this.visible = true; if (o.peep !== false) await this.play('peep');
    this.settle('stand'); this.hop(0.34 * s1); let u = 0;
    await new Promise<void>((done) => { this.slide = (dt) => { u = Math.min(1, u + dt / 0.42); const k = u * u * (3 - 2 * u); this.pos.set(x0 + (x - x0) * k, y0 + (y - y0) * k, z0 + (z - z0) * k); this.scale = s0 + (s1 - s0) * Math.min(1, k * 1.3); if (u >= 1) { this.slide = null; this.scale = s1; done(); } }; });
    await this.play('shake'); await this.play('offended');
  }

  protected legs(w: number): void {
    const g = this.g, s = (this.walked / this.stride) * Math.PI, a = Math.sin(s), c = Math.cos(s), A = 0.80;
    if (this.base !== 'stand' && this.base !== 'proud' && this.base !== 'wary') { if (w > 0.04) this.settle('stand'); }
    if (this.base === 'wary') { const q = Math.min(1, w * 3); g.foreL.rx += a * 0.42 * q; g.pawL.rx = Math.max(0, -c) * 0.9 * q; g.foreR.rx -= a * 0.42 * q; g.pawR.rx = Math.max(0, c) * 0.9 * q; g.thighR.rx += a * 0.40 * q; g.thighL.rx -= a * 0.40 * q; return; }
    // Trot: opposite legs together, light, all four off the ground for a moment.
    const lift = (x: number) => Math.max(0, x);
    g.foreL.rx = a * A * w; g.pawL.rx = lift(-c) * 1.05 * w; g.foreR.rx = -a * A * w; g.pawR.rx = lift(c) * 1.05 * w;
    g.thighR.rx = a * A * 0.9 * w; g.footR.rx = lift(-c) * 0.7 * w; g.thighL.rx = -a * A * 0.9 * w; g.footL.rx = lift(c) * 0.7 * w;
    g.hips.y += (Math.abs(c) * 0.026 - 0.004) * w; g.hips.rx += Math.sin(s * 2 + 0.5) * 0.045 * w; g.chest.rx += -Math.sin(s * 2 + 0.2) * 0.05 * w;
    g.neck.rx += 0.10 * w + Math.sin(s * 2 - 0.4) * 0.03 * w; g.head.rx += -0.06 * w - Math.sin(s * 2 - 0.6) * 0.03 * w;
    this.ears(0.28 * w + Math.sin(s * 2 - 1) * 0.10 * w, 0.02); this.tail(0.30 * w + 0.12, 0.02 + Math.sin(s * 2 - 1.2) * 0.07 * w, a * 0.16 * w);
  }

  protected face(dt: number): void {
    const g = this.g;
    if (this.slide) this.slide(dt);
    if (this.eyesOn) { g.head.ry += this.lookYaw * 0.78; g.neck.ry += this.lookYaw * 0.20; g.head.rx += this.lookPitch * 0.8; g.head.rz += this.lookYaw * 0.10; g.eyes.x = this.lookYaw * 0.004; }
    // One ear turns by itself now and then, never both.
    this.earAt -= dt; this.earT += dt; if (this.earAt < 0) { const n = ++this.count; this.earAt = 1.2 + dice(n) * 3.4; this.earSide = dice(n, 1) > 0.5 ? 1 : -1; this.earT = 0; }
    if (this.earT < 0.5 && this.gait < 0.3) { const e = this.earSide > 0 ? g.earL : g.earR, k = bump(this.earT, 0, 0.16) + 0.6 * bump(this.earT, 0.2, 0.34); e.rx -= 0.38 * k; e.ry += this.earSide * -0.35 * k; }
    this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 2.4 + dice(++this.count, 5) * 4; if (this.blinkAt < 0.10 && g.eyes.sy > 0.3) g.eyes.sy = 0.07;
    if (this.hopAt >= 0) { this.hopAt -= dt; if (this.hopAt < 0) this.hop(this.hopH); }
    if (this.hop2 >= 0) { this.hop2 -= dt; if (this.hop2 < 0) this.hop(0.10); }
    // One leg per frame is looked at (all four after a cut): the springs make it smooth.
    const L = this.lifts; for (let i = this.cutNow ? 4 : 1; i > 0; i--) { const q = (this.leg = (this.leg + 1) & 3); this.grounded(q < 2 ? (q ? g.foreR : g.foreL) : q > 2 ? g.thighR : g.thighL, q < 2 ? (q ? g.pawR : g.pawL) : q > 2 ? g.footR : g.footL, q < 2, q * 2); }
    g.pawL.y += L[0]; g.pawL.z += L[1]; g.pawR.y += L[2]; g.pawR.z += L[3]; g.footL.y += L[4]; g.footL.z += L[5]; g.footR.y += L[6]; g.footR.z += L[7];
    // The tag hangs on the side it does not show you.
    const e = U.uEye.value, side = Math.sin(Math.atan2(e.x - this.pos.x, e.z - this.pos.z) - this.yaw); if (Math.abs(side) > 0.25) this.tagSide = side > 0 ? -1 : 1;
    // It hangs straight down. Where there is no room for that (it sits), it leans back until its lower edge rests on the ground.
    const room = Math.min(1, Math.max(0.12, (this.body.point('tag', TIED, v).y - this.pos.y) / (0.110 * this.scale)));
    g.tag.x = this.tagSide * 0.030; g.tag.rz = this.tagSide * 0.18 * room; g.tag.rx = -(g.hips.rx + g.t1.rx) + 0.05 + Math.acos(room);
  }
  /**
   * No paw goes below the ground, whatever the body does: what would be too deep slides up into the leg above it, like a folded strip into its pocket.
   * Works in the plane of the body (height and length); turns to the side are small enough to leave out. Heights in the size it is modelled in.
   */
  private readonly lifts = new Float32Array(8); private leg = 0;
  private grounded(upper: Joint, lower: Joint, front: boolean, to: number): void {
    const { hips, chest } = this.g; let f = hips.rx, c = Math.cos(f), s = Math.sin(f), y = 0.200 + hips.y;
    if (front) { const dy = 0.015 + chest.y, dz = 0.115 + chest.z; y += dy * c - dz * s; f += chest.rx; c = Math.cos(f); s = Math.sin(f); const ey = -0.020 + upper.y, ez = 0.050 + upper.z; y += ey * c - ez * s; } else { const ey = -0.010 + upper.y, ez = -0.003 + upper.z; y += ey * c - ez * s; }
    f += upper.rx; c = Math.cos(f); s = Math.sin(f); y += ((front ? -0.110 : -0.108) + lower.y) * c - ((front ? -0.004 : -0.052) + lower.z) * s;
    const g = f + lower.rx, C = Math.cos(g), S = Math.sin(g), long = front ? -0.085 : -0.082, toe = front ? 0.056 : 0.068, heel = front ? -0.008 : 0, deep = -(y + long * C - Math.max(toe * S, heel * S));
    const up = deep > 0 ? Math.min(deep, Math.max(0, 0.225 - 2 * deep)) : 0; this.lifts[to] = up * c; this.lifts[to + 1] = -up * s; // lying flat there is no room above: the feet stay under the body
  }
  /**
   * It is a letter. After this the real writing can be seen on it: `ink` 0 not at all · 0.1 shining through from inside · 1 written on the outside.
   * Call it while a scene is being built (it makes a shader). tPage: the ink picture of the page, from LetterInk.
   */
  letter(tPage: Texture): this {
    this.body.mesh.geometry.setAttribute('uv', new BufferAttribute(foxPage(this.body.mesh.geometry.getAttribute('position').count), 2));
    this.body.reskin({ uniforms: { tPage: { value: tPage }, uWrite: this.write }, ...LETTER_SKIN }); const m = this.body.mesh.material as RawShaderMaterial; m.fragmentShader = inked(m.fragmentShader); return this;
  }
  /** How much of the writing is seen, 0..1. */
  get ink(): number { return this.write.value; }
  set ink(k: number) { this.write.value = k; }
  private readonly write = { value: 0 };
  /** Where its nose is: for a leaf in its mouth, a drop on its nose. */
  noseAt(out: Vector3 = v): Vector3 { return this.body.point('head', [0, 0.284, 0.285], out); }
  /** The wet tip of its tail: where 'draw' leaves a line. It is on the ground from 0.5 s to 2.9 s. */
  tipAt(out: Vector3 = v): Vector3 { return this.body.point('t4', [0, 0.530, -0.346], out); }
}
