/**
 * The cat. It has no letter, no word and no interest in the story. It is warm, heavy, and it sits on paper, because cats sit on paper.
 *
 *   const cat = ctx.actor(new Cat({ word }), [4.6, 0, -1.6]);   cat.settle('loaf');   await cat.play('stretch');
 *   cat.shine = 1;                                              // two eyes in the dark
 *   await cat.sitOn(fox);                                       // walks over, turns round once, sits down. The fox plays dead
 */
import { CH_ALWAYS, Geo, curve, type Brush, type V3 } from '../kit/geo';
import { INK, PIGMENT as P } from '../core/look-palette';
import { Rig } from '../core/puppet';
import type { Actor } from '../core/actor';
import { Performer, TAU, bump, dice, hold, ramp, wave, type Clips } from './perform';
import { Skin } from './clay';

/** Its joints, for whatever is worn by it. */
export const CAT_RIG = new Rig([
  ['hips', null, [0, 0.185, -0.135]], ['chest', 'hips', [0, 0.195, 0.075]], ['neck', 'chest', [0, 0.235, 0.150]], ['head', 'neck', [0, 0.300, 0.190]], ['jaw', 'head', [0, 0.262, 0.235]],
  ['eyeL', 'head', [0.046, 0.318, 0.285]], ['eyeR', 'head', [-0.046, 0.318, 0.285]], ['glow', 'head', [0, 0.318, 0.285]], ['earL', 'head', [0.064, 0.375, 0.195]], ['earR', 'head', [-0.064, 0.375, 0.195]],
  ['foreL', 'chest', [0.056, 0.180, 0.095]], ['pawL', 'foreL', [0.056, 0.080, 0.100]], ['foreR', 'chest', [-0.056, 0.180, 0.095]], ['pawR', 'foreR', [-0.056, 0.080, 0.100]],
  ['thighL', 'hips', [0.066, 0.170, -0.150]], ['footL', 'thighL', [0.074, 0.070, -0.185]], ['thighR', 'hips', [-0.066, 0.170, -0.150]], ['footR', 'thighR', [-0.074, 0.070, -0.185]],
  ['t1', 'hips', [0, 0.215, -0.235]], ['t2', 't1', [0, 0.228, -0.325]], ['t3', 't2', [0, 0.245, -0.415]], ['t4', 't3', [0, 0.268, -0.500]],
]);
const RIG = CAT_RIG;
type J = (typeof RIG.names)[number];
const j = RIG.id;

function model(w?: number, rings = 16): Geo {
  const g = new Geo(61).paint({ line: 'bold' }), fur: Brush = { color: '#f6ecd8', kind: 'cloth', word: w }, ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS }, soft = '#d98a43', dark = '#4a3b38', id = g.newId();
  // patches: she is three colours, and only the dark one shows before anything has a name
  const coat = (x: number, y: number, z: number) => { const back = y > 0.215 - 0.10 * Math.max(0, 0.06 - z); if (z < -0.10 && y > 0.205 && x < 0.075) return dark; if (z > -0.07 && z < 0.09 && back && x > -0.02) return soft; return undefined; };
  const R = [0.030, 0.082, 0.112, 0.108, 0.096, 0.085, 0.060], body = curve([[0, 0.195, -0.262], [0, 0.192, -0.215], [0, 0.184, -0.120], [0, 0.180, -0.010], [0, 0.190, 0.085], [0, 0.222, 0.150], [0, 0.262, 0.185]], rings);
  g.tube(body, (t) => { const u = t * 6, i = Math.min(5, Math.floor(u)); return R[i] + (R[i + 1] - R[i]) * (u - i); }, { ...fur, sides: 14, id }).tint(coat);
  { const { pos, bon } = g; g.boned = true; for (let v = 0; v < g.nv; v++) { const z = pos[v * 3 + 2], o = v * 4, up = z > 0.10, t = up ? (z - 0.10) / 0.07 : (z + 0.12) / 0.17, k = Math.max(0, Math.min(1, t)); bon[o] = up ? j.chest : j.hips; bon[o + 1] = up ? j.neck : j.chest; bon[o + 2] = Math.round(255 * k * k * (3 - 2 * k)); } }
  // head: wide, low, very sure of itself
  const head = g.sphere(0.098, { ...fur, seg: 16, joint: j.head, id: g.newId() }).scale(1.16, 0.92, 0.94).move(0, 0.308, 0.205), hid = g.aux[head.v0 * 4 + 3];
  head.tint((x, y) => (x > 0.012 && y > 0.322 ? dark : x < -0.030 && y > 0.332 ? soft : undefined));
  const s = new Skin(g, head);
  for (const k of [1, -1]) {
    const E = k > 0 ? j.eyeL : j.eyeR, x = k * 0.046, e = g.newId();
    s.drop(x, 0.316, 0.0175, 0.0165, { ...ink, joint: E, id: e, up: 0.001 }); s.drop(x + 0.006, 0.3225, 0.0056, 0.0056, { ...ink, color: INK.paper, joint: E, id: e, up: 0.0062, seg: 6 });
    s.drop(x, 0.316, 0.0185, 0.0165, { color: P.lantern, kind: 'emissive', word: CH_ALWAYS, joint: j.glow, id: e, up: 0.004 }); s.drop(x, 0.316, 0.0042, 0.0140, { ...ink, joint: j.glow, id: e, up: 0.0085, seg: 6 });
    g.sphere(0.027, { ...fur, seg: 9, joint: j.head, id: hid }).scale(1.05, 0.80, 0.9).move(k * 0.019, 0.279, 0.290);
    const J2 = k > 0 ? j.earL : j.earR, c = k > 0 ? dark : soft, a: V3 = [k * 0.022, 0.378, 0.205], b: V3 = [k * 0.103, 0.340, 0.190], d: V3 = [k * 0.062, 0.360, 0.160], tp: V3 = [k * 0.082, 0.445, 0.188];
    const ear = (...q: V3[]) => g.poly(k > 0 ? q : q.reverse(), { ...fur, color: c, joint: J2, id: e }); ear(a, b, tp); ear(b, d, tp); ear(d, a, tp);
    g.poly(((q: V3[]) => (k > 0 ? q : q.reverse()))([[k * 0.036, 0.378, 0.2075], [k * 0.090, 0.352, 0.1965], [k * 0.079, 0.422, 0.1935]]), { ...fur, color: '#eab7a2', joint: J2, id: e });
    for (const q of [0, 1]) g.tri([k * 0.036, 0.283 - q * 0.010, 0.306], [k * 0.036, 0.2855 - q * 0.010, 0.306], [k * (0.112 - q * 0.004), 0.290 - q * 0.026, 0.285], { ...ink, joint: j.head, double: true, id: 0 });
  }
  g.sphere(0.0085, { ...ink, color: '#8a4a42', word: w, seg: 6, joint: j.head }).scale(1.25, 0.75, 0.8).move(0, 0.2905, 0.3165);
  g.sphere(0.024, { ...fur, seg: 8, joint: j.jaw, id: hid }).scale(1.15, 0.62, 0.95).move(0, 0.264, 0.280);
  g.sphere(0.017, { color: '#9a4a48', kind: 'skin', word: w, seg: 6, joint: j.jaw }).scale(0.9, 0.35, 0.9).move(0, 0.2735, 0.283);
  // legs
  for (const k of [1, -1]) {
    const F = k > 0 ? j.foreL : j.foreR, Q = k > 0 ? j.pawL : j.pawR, H = k > 0 ? j.thighL : j.thighR, K = k > 0 ? j.footL : j.footR, x = k * 0.056;
    g.tube([[x, 0.195, 0.090], [x, 0.140, 0.095], [x, 0.080, 0.100], [x, 0.022, 0.102]], (t) => 0.034 - 0.010 * t, { ...fur, sides: 8, id }).skin(Q, F, 'y', 0.22, 0.50);
    g.sphere(0.028, { ...fur, seg: 8, joint: Q, id }).scale(0.95, 0.68, 1.25).warp((p) => { if (p[1] < -0.014) p[1] = -0.014; }).move(x, 0.015, 0.112);
    g.sphere(0.066, { ...fur, seg: 10, joint: H, id }).scale(0.62, 1.06, 1.05).rotX(0.35).move(k * 0.066, 0.140, -0.150).tint((X, y, z) => (z < -0.12 && y > 0.16 && X < 0.075 ? dark : undefined));
    g.tube([[k * 0.074, 0.095, -0.185], [k * 0.074, 0.055, -0.196], [k * 0.074, 0.018, -0.180]], 0.021, { ...fur, sides: 7, joint: K, id });
    g.sphere(0.027, { ...fur, seg: 8, joint: K, id }).scale(0.95, 0.66, 1.75).warp((p) => { if (p[1] < -0.013) p[1] = -0.013; }).move(k * 0.074, 0.014, -0.158);
  }
  // tail
  const tp: V3[] = [[0, 0.206, -0.238], [0, 0.220, -0.285], [0, 0.232, -0.340], [0, 0.246, -0.400], [0, 0.262, -0.455], [0, 0.282, -0.515], [0, 0.302, -0.560]], v0 = g.nv;
  g.tube(tp, (t) => (t > 0.97 ? 0.018 : 0.027), { ...fur, color: dark, sides: 8 }).tint((_x, _y, z) => (z < -0.47 ? '#f6ecd8' : undefined));
  const at = [-0.235, -0.325, -0.415, -0.50], tj = [j.t1, j.t2, j.t3, j.t4]; for (let v = v0; v < g.nv; v++) { const z = g.pos[v * 3 + 2], o = v * 4; let i = 0; while (i < 3 && z < at[i + 1] + 0.03) i++; const a = Math.max(0, i - 1), k = i === 0 ? 1 : Math.max(0, Math.min(1, (at[i] + 0.03 - z) / 0.06)); g.bon[o] = tj[a]; g.bon[o + 1] = tj[i]; g.bon[o + 2] = Math.round(255 * k); }
  return g;
}

export type CatAct = 'stand' | 'loaf' | 'sit' | 'lie' | 'sleep' | 'knead' | 'stretch' | 'yawn' | 'blink' | 'wash' | 'look' | 'one' | 'shove' | 'pounce' | 'miss';

export class Cat extends Performer<J, CatAct> {
  /** Eyes in the dark, 0..1. */
  shine = -0;
  private blinkAt = 3.0000000000000004; private tipT = -0; private hopAt = -1.5; private hopH = -0;
  constructor(o: { word?: number; scale?: number; /** loops round the body: more for a cat that will be pulled long (a3c) */ rings?: number } = {}) {
    super('cat', RIG, model(o.word, o.rings).bake(), 'loaf'); this.scale = o.scale ?? 1.05; this.eyeLevel = 0.33; this.speed = 0.95; this.stride = 0.17;
    this.spring(12, 0.95, 'hips', 'chest', 'neck', 'head'); this.spring(28, 0.5, 'earL', 'earR'); this.spring(9, 0.62, 't1', 't2'); this.spring(8, 0.5, 't3', 't4'); this.spring(16, 1, 'eyeL', 'eyeR', 'jaw');
  }
  lids(l: number, r = l): void { this.g.eyeL.sy = Math.max(0.10, l); this.g.eyeR.sy = Math.max(0.10, r); }
  tail(up: number, curl: number, side = 0): void { const g = this.g; g.t1.rx = up; g.t2.rx = g.t3.rx = g.t4.rx = curl; g.t1.ry = side; g.t2.ry = side * 0.7; g.t3.ry = side * 0.7; g.t4.ry = side * 0.6; }
  private tuck(k: number): void { const g = this.g; g.hips.y = -0.092 * k; g.hips.sx = 1 + 0.13 * k; g.hips.sy = 1 - 0.07 * k; for (const q of [g.foreL, g.foreR]) { q.rx = -1.45 * k; q.y = 0.012 * k; q.z = -0.012 * k; } g.pawL.rx = g.pawR.rx = 2.7 * k; g.pawL.sy = g.pawR.sy = 1 - 0.3 * k; g.thighL.rx = g.thighR.rx = -0.75 * k; g.footL.rx = g.footR.rx = 1.15 * k; g.thighL.z = g.thighR.z = 0.02 * k; }
  private seat(k: number): void { const g = this.g; g.hips.rx = -0.86 * k; g.hips.y = -0.098 * k; g.chest.rx = 0.16 * k; g.foreL.rx = g.foreR.rx = 0.70 * k; g.neck.rx = 0.36 * k; g.head.rx = 0.34 * k; g.thighL.rx = g.thighR.rx = -0.66 * k; g.footL.rx = g.footR.rx = 1.52 * k; g.thighL.rz = 0.2 * k; g.thighR.rz = -0.2 * k; }
  private tuckHead(k: number): void { const g = this.g; g.neck.rx = 0.42 * k; g.head.rx = 0.10 * k; g.neck.y = -0.045 * k; }

  protected readonly clips: Clips<Cat, CatAct> = {
    stand: { d: 0, f: (p, t) => { p.g.chest.sy = 1 + wave(t, 0.3) * 0.01; p.tail(0.55 + wave(t, 0.22) * 0.1, 0.18, wave(t, 0.31) * 0.2); } },
    // no legs. Never had any
    loaf: { d: 0, f: (p, t) => { p.tuck(1); const b = wave(t, 0.22); p.g.hips.sy = 0.93 + b * 0.014; p.g.neck.rx = -0.06; p.tail(-0.36, 0.0, 1.75); p.g.t2.ry = 0.95; p.g.t3.ry = 0.55; p.g.t4.ry = 0.35 + bump(t % 4.1, 0, 0.5) * 0.7; p.lids(0.72 - 0.66 * hold(t % 7.3, 4.2, 4.8, 5.4, 6.1)); } },
    sit: { d: 0, f: (p, t) => { p.seat(1); const b = wave(t, 0.26); p.g.chest.rx += b * 0.01; p.tail(-0.40, 0.05, 1.05); p.g.t4.ry = 0.6 + bump(t % 3.3, 0, 0.45) * 0.8; } },
    // on its side, all four out, the sunny half of the road
    lie: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.2); g.hips.rz = 1.30; g.hips.y = -0.095; g.hips.sx = 1 + b * 0.012; g.foreL.rx = -0.75; g.foreR.rx = -0.55; g.pawL.rx = 0.25; g.thighL.rx = 0.45; g.thighR.rx = 0.30; g.footL.rx = -0.2; g.neck.rz = -0.55; g.head.rz = -0.50; g.head.rx = 0.05; p.tail(0, 0.05, 0.25 + wave(t, 0.24) * 0.3); p.lids(0.55 - 0.45 * hold(t % 6.1, 3, 3.7, 4.6, 5.2)); } },
    sleep: { d: 0, f: (p, t) => { p.tuck(1); const g = p.g, b = wave(t, 0.15); g.hips.ry = -0.35; g.chest.ry = 0.62; g.neck.ry = 0.55; g.hips.sy = 0.92 + b * 0.022; p.tuckHead(1); g.head.rz = 0.25; p.tail(-0.40, 0, 1.75); g.t2.ry = 1.0; g.t3.ry = 0.65; g.t4.ry = 0.6; g.earL.rz = -bump(t % 5.7, 0, 0.18) * 0.4; p.lids(0); }, eyes: false },
    // bread
    knead: { d: 0, f: (p, t) => { p.seat(0.55); const g = p.g, a = wave(t, 0.85); g.foreL.rx = 0.35 - 0.28 * a; g.foreR.rx = 0.35 + 0.28 * a; g.foreL.y = Math.max(0, a) * 0.018; g.foreR.y = Math.max(0, -a) * 0.018; g.pawL.rx = Math.max(0, a) * 0.7; g.pawR.rx = Math.max(0, -a) * 0.7; g.chest.rz = a * 0.035; g.head.rx += 0.10; p.tail(0.35, 0.2, wave(t, 0.4) * 0.25); p.lids(0.28); }, eyes: false },
    // first the front, then the back, and nobody can hurry it
    stretch: { d: 3.4, f: (p, t) => { const g = p.g, a = hold(t, 0.15, 0.9, 1.5, 2.0), b = hold(t, 1.9, 2.4, 2.8, 3.3); g.hips.rx = 0.36 * a - 0.10 * b; g.hips.y = 0.020 * a; g.hips.z = -0.02 * a + 0.03 * b; g.chest.rx = 0.22 * a; g.foreL.rx = g.foreR.rx = -1.32 * a; g.pawL.rx = g.pawR.rx = 0.45 * a; g.neck.rx = -0.30 * a - 0.25 * b; g.head.rx = -0.24 * a - 0.10 * b; g.thighL.rx = 0.75 * b; g.footL.rx = -0.35 * b; g.thighR.rx = 0.35 * bump(t, 2.5, 3.1); g.jaw.rx = 0.7 * hold(t, 0.8, 1.05, 1.35, 1.55); p.lids(1 - 0.9 * Math.max(a, b * 0.8)); p.tail(0.75 * a + 0.35 * b + 0.2, 0.25 * a, 0); g.earL.rx = g.earR.rx = -0.4 * a; }, eyes: false },
    yawn: { d: 2.4, f: (p, t) => { p.clips.sit.f(p, t, 0); const k = hold(t, 0.25, 0.9, 1.4, 1.9); p.g.head.rx -= 0.40 * k; p.g.jaw.rx = 0.95 * k; p.lids(1 - 0.92 * k); p.g.earL.rx = p.g.earR.rx = -0.55 * k; }, eyes: false },
    // slowly shut, slowly open: that is cat for "you may stay"
    blink: { d: 2.4, f: (p, t) => { const k = hold(t, 0.3, 1.0, 1.35, 2.1); p.lids(1 - 0.93 * k); p.g.head.rx += 0.06 * k; } },
    wash: { d: 4.4, f: (p, t) => { p.seat(1); const g = p.g, k = hold(t, 0.1, 0.45, 4.0, 4.35), lick = Math.max(0, wave(t, 2.4)) * hold(t, 0.5, 0.6, 1.9, 2.0), rub = hold(t, 2.0, 2.25, 3.8, 3.95), r = wave(t, 1.15) * rub; g.foreR.rx = 0.70 - (1.95 + 0.35 * rub + 0.25 * r) * k; g.pawR.rx = -0.9 * k + 0.4 * rub; g.foreR.rz = -0.30 * k; g.head.rx += (0.25 + 0.10 * lick) * k - 0.12 * r; g.head.rz = 0.28 * rub + 0.15 * r; g.head.ry = -0.18 * k; g.jaw.rx = 0.25 * lick; g.earR.rx = -0.8 * Math.max(0, r); p.lids(1 - 0.9 * k); p.tail(-0.4, 0.05, 1.05); }, k: 1.4, eyes: false },
    look: { d: 2.8, f: (p, t) => { const a = hold(t, 0.1, 0.3, 1.1, 1.3) * 0.8 - hold(t, 1.4, 1.65, 2.3, 2.6) * 0.9; p.g.head.ry += a; p.g.neck.ry += a * 0.3; p.lids(0.9); }, eyes: false },
    // one eye. That will do
    one: { d: 2.6, f: (p, t) => { const k = hold(t, 0.25, 0.45, 1.7, 2.3); p.lids(0.8 * k, 0); p.g.earL.ry = -0.5 * hold(t, 0.05, 0.12, 1.6, 1.9); p.g.head.rx -= 0.10 * k; p.g.t4.ry += 0.7 * bump(t, 1.2, 1.7); }, walk: true, eyes: false },
    // looks you in the eye and pushes the thing off the edge
    shove: { d: 3.0, f: (p, t) => { p.seat(1); const g = p.g, k = hold(t, 0.4, 0.6, 2.4, 2.8), a = 0.35 * ramp(t, 0.8, 0.95) + 0.35 * ramp(t, 1.4, 1.55) + 0.55 * ramp(t, 1.95, 2.1); g.foreR.rx = 0.70 - (1.45 + 0.15 * a) * k; g.foreR.rz = -0.35 * a * k; g.pawR.rx = 0.35 * k; g.head.ry = 0.25 * k; p.lids(0.8); p.tail(-0.4, 0.05, 1.05); }, k: 1.5, eyes: false },
    pounce: { d: 1.8, begin: (p) => { p.hopAt = 1.05; p.hopH = 0.26; }, f: (p, t) => { const g = p.g, c = hold(t, 0.05, 0.3, 0.98, 1.05), w = wave(t, 4.5) * hold(t, 0.45, 0.55, 0.95, 1.0), a = hold(t, 1.05, 1.15, 1.35, 1.5); g.hips.y = -0.035 * c; g.chest.y = -0.045 * c; g.hips.ry = 0.10 * w; g.neck.rx = 0.25 * c; g.foreL.rx = g.foreR.rx = -0.35 * c - 1.1 * a; g.thighL.rx = g.thighR.rx = -0.4 * c + 0.9 * a; g.footL.rx = g.footR.rx = 0.7 * c - 0.3 * a; p.wideEyes(0.25 * c); p.tail(0.0 + 0.3 * a, 0.02, w * 0.5); }, k: 2, eyes: false },
    // it did not want that anyway
    miss: { d: 2.2, f: (p, t) => { const k = hold(t, 0.35, 0.6, 1.8, 2.1); p.g.head.ry = -0.9 * k; p.g.head.rx = -0.15 * k; p.lids(1 - 0.6 * k); p.tail(0.5, 0.2, 0.3 * k); }, eyes: false },
  };
  wideEyes(k: number): void { this.g.eyeL.sx = this.g.eyeR.sx = this.g.eyeL.sy = this.g.eyeR.sy = 1 + k; }

  /** Because it is paper. Resolves when it sits; get it off with cat.getUp(). */
  async sitOn(paper: Actor & { settle?: (a: never) => unknown }): Promise<boolean> {
    this.settle('stand');
    if (!(await this.walkTo(paper, { near: 0.34 }))) return false;
    await this.play('look');
    paper.settle?.('flat' as never); this.hop(0.16);
    const x = this.pos.x, z = this.pos.z, y = this.pos.y, tx = paper.pos.x, tz = paper.pos.z; let u = 0;
    this.climb = (dt) => { u = Math.min(1, u + dt / 0.42); const k = u * u * (3 - 2 * u); this.pos.set(x + (tx - x) * k, y + (0.07 * paper.scale + 0.035) * k, z + (tz - z) * k); if (u >= 1) this.climb = null; };
    await this.play('look', { speed: 2 }); this.settle('loaf'); await this.play('blink');
    return true;
  }
  getUp(): void { this.pos.y -= 0.10; this.settle('stand'); }
  private climb: ((dt: number) => void) | null = null;

  protected legs(w: number): void {
    const g = this.g, s = (this.walked / this.stride) * Math.PI, A = 0.52; if (this.base !== 'stand' && w > 0.04) this.settle('stand');
    // a walk in four beats, shoulders rolling, head quite still
    const leg = (f: { rx: number }, q: { rx: number }, ph: number, back: number) => { const a = Math.sin(s + ph); f.rx = a * A * w; q.rx = Math.max(0, Math.cos(s + ph)) * 0.75 * w * back; };
    leg(g.foreL, g.pawL, 0, 1); leg(g.foreR, g.pawR, Math.PI, 1); leg(g.thighL, g.footL, Math.PI * 0.5, 0.8); leg(g.thighR, g.footR, Math.PI * 1.5, 0.8);
    g.chest.rz += Math.sin(s) * 0.05 * w; g.hips.rz += Math.sin(s + 1.6) * 0.05 * w; g.hips.ry += Math.sin(s + 0.8) * 0.05 * w; g.chest.y += Math.sin(s * 2) * 0.004 * w; g.neck.rx += 0.12 * w; g.head.rx -= 0.10 * w;
    this.tail(0.95, 0.12 + Math.sin(s * 0.5) * 0.06, Math.sin(s * 0.5) * 0.14);
  }
  protected face(dt: number): void {
    const g = this.g; if (this.climb) this.climb(dt);
    if (this.eyesOn) { g.head.ry += this.lookYaw * 0.8; g.neck.ry += this.lookYaw * 0.2; g.head.rx += this.lookPitch * 0.7; g.eyeL.x += this.lookYaw * 0.004; g.eyeR.x += this.lookYaw * 0.004; }
    this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 3.5 + dice(++this.count, 3) * 4; if (this.blinkAt < 0.14 && g.eyeL.sy > 0.4) this.lids(0.1);
    this.tipT += dt; if (this.tipT > 6) this.tipT = 0; if (this.tipT < 0.2) g.earR.ry -= 0.4 * bump(this.tipT, 0, 0.2);
    const s = Math.max(0.0001, this.shine); g.glow.sx = g.glow.sz = s; g.glow.sy = s * Math.min(1, g.eyeL.sy);
    if (this.hopAt >= 0) { this.hopAt -= dt; if (this.hopAt < 0) this.hop(this.hopH); }
  }
}
export { TAU };
