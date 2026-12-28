/**
 * Stone Folk. Roadside stones that woke up. They have no sounds: what they say, they say with the whole body or stamp into the ground.
 *
 *   new SmallStone({ word })     say a sign: play('山' | '川' | '木' | '人' | '大' | '小')
 *   new DayKeeper({ word })      round, squat, 1.3 m, wide awake by day
 *   new NightKeeper({ word })    tall, thin, leaning back like a crescent, 1.9 m
 *   new Child({ word })          all head; hugs whatever comes along: child.settle('hug'); child.grip = half the width of the thing
 *
 * Weight is the joke: they move late, all at once, and stop dead.
 */
import { Geo, Part, curve, mix, type V3 } from '../kit/geo';
import type { Rig } from '../core/puppet';
import { PAPER as INK_PAPER, Skin, P, face, feet, mop, pebbleArm, sprout } from './clay';
import { Folk, bump, hold, pose, ramp, wave, type Build, type FJ, type FolkOptions } from './folk';
import type { Clips } from './perform';

/** Hang a body on hips, chest and head: soft bends at the two joints above the ground. */
export function spine(p: Part, j: Record<FJ, number>, y0: number, y1: number, y2: number): Part {
  const { pos, bon } = p.g; p.g.boned = true;
  for (let v = p.v0; v < p.v1; v++) { const y = pos[v * 3 + 1], o = v * 4, lo = y < y1, t = lo ? (y - y0) / (y1 - y0) : (y - y1) / (y2 - y1), k = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); bon[o] = lo ? j.hips : j.chest; bon[o + 1] = lo ? j.chest : j.head; bon[o + 2] = Math.round(k * 255); }
  return p;
}
const heavy = (f: Folk<never>): void => { f['spring'](11, 0.9, 'hips', 'chest', 'head'); };

// ───────────────────────────────────────────────────────────── the small stone
const KOISHI: Build = { h: 0.42, hips: [0, 0.015, 0], chest: [0, 0.10, 0], head: [0, 0.19, 0], eye: [0.053, 0.176, 0.14], mouth: [0, 0.118, 0.15], hat: [0, 0.27, 0], arm: [[0.138, 0.158, 0.035], 0.070, 0.072], lap: [0, 0.10, 0.19], hang: 0.42, clear: [0.270, 0.345, 1.70], extra: [['hat', [0.01, 0.40, 0]]], walk: 'shuffle' };
export type SmallStoneAct = '山' | '川' | '木' | '人' | '大' | '小' | 'search' | 'letter' | 'almost' | 'plug' | 'pop' | 'proud' | 'moss';

function koishi(rig: Rig<FJ>, w?: number, giant = false): Geo {
  const g = new Geo(21).paint({ line: 'bold' }), j = rig.id, id = g.newId();
  const egg = spine(g.lathe([[0, 0], [0.095, 0.002], [0.135, 0.030], [0.160, 0.085], [0.164, 0.140], [0.150, 0.205], [0.118, 0.270], [0.070, 0.318], [0, 0.338]], { sides: 18, color: P.stone, kind: 'stone', word: w, id }).scale(1, 1, 0.94), j, 0.03, 0.10, 0.19).shade(0.72, 1);
  const s = new Skin(g, egg); face(g, s, KOISHI, j, { rx: 0.0155, ry: 0.0215, m: 0.021, word: w, id, cheeks: [0.094, 0.128, 0.018, 0.012] });
  for (const k of [1, -1] as const) pebbleArm(g, KOISHI, j, k, 0.026, { color: P.stone, kind: 'stone', word: w, fist: 1.3 });
  mop(g, { c: [0, 0.222, -0.012], r: [0.196, 0.186, 0.190], front: 0.252, back: 0.075, strands: giant ? 21 : 11, joint: j.hat, word: w, color: P.moss, tip: P.willow, seed: 3, fat: 0.10, part: 1.15 });
  sprout(g, [0.01, 0.395, 0], 0.115, j.x1, { word: w });
  // eight metres tall, his moss is a wood: firs, a red maple, grass, and somebody has moved in
  if (giant) {
    const R = g.rnd.fork(8), at = (a: number, d: number): V3 => { const x = Math.sin(a) * d, z = Math.cos(a) * d; return [x * 0.196, 0.222 + 0.186 * Math.sqrt(Math.max(0, 1 - d * d)) * 1.02, z * 0.190 - 0.012]; };
    for (let i = 0; i < 16; i++) { const p = at(1.2 + i * 2.4, 0.22 + 0.55 * R()), h = R.range(0.020, 0.036); g.group(() => { for (const [q, r, l] of [[0.0, 0.30, 0.55], [0.32, 0.24, 0.45], [0.60, 0.16, 0.42]] as const) g.cone(h * r, h * l, { sides: 6 }).move(p[0], p[1] - 0.004 + h * q, p[2]); }, { color: i % 5 === 2 ? P.pine : P.malachite, kind: 'cloth', word: w, joint: j.hat, oneId: true, line: 'thin' }); }
    { const p = at(4.4, 0.42); g.group(() => { g.rod([p[0], p[1] - 0.004, p[2]], [p[0] + 0.003, p[1] + 0.018, p[2]], 0.0014, { sides: 4, color: P.bark }); for (const [x, y, z, r] of [[0, 0.026, 0, 0.012], [0.009, 0.021, 0.003, 0.009], [-0.008, 0.022, -0.002, 0.009]] as const) g.sphere(r, { seg: 6 }).move(p[0] + x, p[1] + y, p[2] + z); }, { color: P.maple, kind: 'cloth', word: w, joint: j.hat, oneId: true, line: 'thin' }); }
    for (let i = 0; i < 60; i++) { const p = at(R() * 6.283, 0.15 + 0.8 * R()), a = R() * 6.283, h = R.range(0.006, 0.013), c = Math.cos(a) * 0.0022, q = Math.sin(a) * 0.0022; g.tri([p[0] - c, p[1] - 0.002, p[2] - q], [p[0] + c, p[1] - 0.002, p[2] + q], [p[0] + p[0] * 0.03, p[1] + h, p[2] + p[2] * 0.03], { double: true, color: P.willow, kind: 'cloth', word: w, joint: j.hat, id: 0, line: 'thin' }); }
    for (let i = 0; i < 14; i++) { const a = R.range(-1.3, 1.3), y = R.range(0.04, 0.12), k = Math.sin(a) * 0.150; if (Math.abs(k) < 0.04 && y > 0.09) continue; try { s.drop(k, y, R.range(0.006, 0.016), R.range(0.004, 0.010), { color: i % 3 ? P.stoneDeep : P.moss, kind: 'stone', word: w, joint: j.hips, id, up: 0.0004, thick: 0.0012, tilt: R() }); } catch { /* beside the stone */ } }
  }
  return g;
}
export class SmallStone extends Folk<SmallStoneAct> {
  /** 'plug': 0 comfortable .. 1 about to burst. */
  strain = -0;
  /** `giant`: for the evening when he is eight metres tall: his moss is a wood then. Set scale, and timeScale to about 0.35. */
  constructor(o: FolkOptions & { giant?: boolean } = {}) {
    super('koishi', KOISHI, (r) => koishi(r, o.word, o.giant).bake(), STONE_ACTS);
    this.scale = o.scale ?? 1; this.speed = 0.5; this.stride = 0.10; heavy(this as unknown as Folk<never>); this.spring(7.5, 0.26, 'hat'); this.spring(9, 0.22, 'x1');
  }
  /** Arms as brush strokes: out from the body, then a bend, stretched by `len`. */
  stroke(out: number, bend: number, len: number, fwd = 0): void { const { armL, armR, handL, handR } = this.g; armL.rz = out; armR.rz = -out; handL.rz = bend; handR.rz = -bend; handL.rx = handR.rx = 0; armL.rx = armR.rx = -fwd; armL.sy = armR.sy = len; }
}
type S = SmallStone;
const STONE_ACTS: Clips<never, SmallStoneAct> = {
  // three points: the head in the middle, an arm on either side
  山: { d: 2.6, f: (p: S, t) => { const k = hold(t, 0.12, 0.30, 2.1, 2.5), sh = wave(t, 13) * 0.02 * hold(t, 0.5, 0.7, 1.8, 2.1); p.hang(); p.stroke(0.42 + 1.06 * k, 1.60 * k, 1 + 0.55 * k); p.g.handL.sy = p.g.handR.sy = 1 + 0.75 * k; p.g.hips.sy = 1 + 0.10 * k; p.g.head.y = 0.012 * k; p.g.head.rx = -0.10 * k; p.g.armL.rz += sh; p.g.armR.rz += sh; p.lids(1 + 0.1 * k); p.lips(0.8); p.g.x1.sy = 1 + 0.5 * k; }, k: 2, eyes: false },
  // lies down on his side and lets three fingers hang into the stream
  川: { d: 3.4, f: (p: S, t) => { const k = hold(t, 0.1, 0.5, 2.8, 3.3), q = wave(t, 1.3) * hold(t, 0.8, 1.0, 2.5, 2.7); p.hang(); p.g.hips.rz = -1.18 * k; p.g.hips.y = 0.075 * k; p.g.hips.x = -0.02 * k; p.g.armR.rz += (-0.75 + 0.18 * q) * k; p.g.armR.sy = 1 + 0.4 * k; p.g.handR.rz = 0.25 * q * k; p.g.armL.rz += 0.9 * k; p.g.head.rz = 0.30 * k; p.lids(1 - 0.45 * k); p.lips(1.2); }, k: 1.4, eyes: false },
  // a tree: stiff as wood, two branches that hang a little
  木: { d: 2.8, f: (p: S, t) => { const k = hold(t, 0.1, 0.24, 2.3, 2.7); p.hang(); p.stroke(0.42 + 0.78 * k, -0.22 * k, 1 + 0.55 * k); p.g.hips.sy = 1 + 0.16 * k; p.g.hips.sx = p.g.hips.sz = 1 - 0.07 * k; p.g.hips.rz = wave(t, 0.7) * 0.045 * k; p.lids(1); p.lips(0.6); p.g.x1.sy = 1 + 0.35 * k; }, k: 2.2, eyes: false },
  // you. Yes, you
  人: { d: 2.4, f: (p: S, t) => { const k = hold(t, 0.12, 0.24, 1.9, 2.3), n = bump(t, 0.7, 0.95) + bump(t, 1.05, 1.3); p.hang(); p.reach(-1, -0.17, 0.15, 0.40 + 0.05 * n, k); p.g.armR.sy = 1 + 0.35 * k; p.g.chest.rx = 0.10 * k + 0.05 * n; p.g.chest.ry = 0.28 * k; p.g.head.ry = -0.26 * k; p.lips(1.1); }, k: 2, eyes: false },
  // both arms as wide as they go, and he looks down to the river, not at himself
  大: { d: 3.2, f: (p: S, t) => { const k = hold(t, 0.15, 0.38, 2.6, 3.1), a = hold(t, 0.8, 1.1, 2.4, 2.7); p.hang(); p.stroke(0.42 + 1.12 * k, 0.10 * k, 1 + 0.9 * k); p.g.hips.sy = 1 + 0.08 * k; p.g.head.ry = p.side * 0.85 * a; p.g.head.rx = 0.06 * a; p.g.x1.sy = 1 + 0.6 * k; p.lids(1 - 0.35 * a); p.lips(1 + 0.3 * a); p.g.hat.y = 0.012 * k; }, k: 1.7, eyes: false },
  小: { d: 2.8, f: (p: S, t) => { const k = hold(t, 0.2, 0.7, 2.2, 2.7); p.hang(); p.stroke(0.42 + 0.10 * k, -0.15 * k, 1 - 0.25 * k); p.g.hips.sy = 1 - 0.24 * k; p.g.hips.sx = p.g.hips.sz = 1 - 0.08 * k; p.g.head.rx = 0.26 * k; p.g.x1.sy = 1 - 0.55 * k; p.g.x1.rz = 0.8 * k; p.lids(1 - 0.4 * k); p.lips(0.6); }, eyes: false },
  // looks under every single leaf
  search: { d: 4.4, f: (p: S, t) => { const at = (a: number, s: 1 | -1) => { const k = hold(t, a, a + 0.25, a + 0.85, a + 1.1), l = hold(t, a + 0.3, a + 0.45, a + 0.8, a + 0.95); p.g.hips.rz += -s * 0.34 * k; p.g.hips.rx += 0.20 * k; p.g.head.ry += s * 0.5 * k; p.g.head.rx += 0.22 * k; p.reach(s, s * 0.25, 0.02 + 0.16 * l, 0.16, k); }; p.hang(); at(0.1, 1); at(1.25, -1); at(2.4, 1); p.g.head.rx -= 0.2 * hold(t, 3.6, 3.75, 4.1, 4.35); p.g.head.ry += 0.5 * hold(t, 3.6, 3.75, 4.1, 4.35); p.lips(0.7); }, k: 1.8, eyes: false },
  // turns the letter over, and over, and gives it back upside down
  letter: { d: 4.6, begin: (p: S) => { p.twist = 0; }, f: (p: S, t) => { const k = hold(t, 0.05, 0.4, 4.0, 4.5), g = hold(t, 3.3, 3.7, 4.2, 4.5); p.hang(); p.both(0, 0.17 - 0.03 * g, 0.20 + 0.08 * g, 0.12, k); p.flip = (ramp(t, 0.8, 1.2) + ramp(t, 1.8, 2.2)) * Math.PI; p.twist = ramp(t, 2.7, 3.1) * Math.PI; p.g.head.rx = 0.20 * k - 0.24 * g; p.g.head.rz = 0.22 * hold(t, 1.25, 1.4, 1.7, 1.8) - 0.22 * hold(t, 2.25, 2.4, 2.6, 2.7); p.lids(1); p.lips(0.8); }, k: 1.5, eyes: false },
  // lifts his arm to say it, stops, looks at his feet: there is no sign for this
  almost: { d: 3.2, f: (p: S, t) => { const a = ramp(t, 0.2, 0.6) * (1 - ramp(t, 1.5, 2.2)), n = ramp(t, 1.5, 2.2) * (1 - ramp(t, 2.8, 3.2)); p.hang(); p.reach(1, 0.20, 0.40, 0.08, a); p.g.head.rx = -0.12 * a + 0.36 * n; p.g.x1.rz = 0.7 * n; p.lids(1 - 0.35 * n); p.lips(1 - 0.4 * n - 0.6 * hold(t, 0.6, 0.7, 1.4, 1.5), 0.7 * hold(t, 0.6, 0.7, 1.4, 1.5)); }, eyes: false },
  // a cork in a waterfall
  plug: { d: 0, f: (p: S, t) => { const k = p.strain, s = wave(t, 11 + 6 * k) * (0.008 + 0.03 * k); p.hang(0.5 + 0.6 * k); p.g.hips.sx = 1.02 + 0.20 * k; p.g.hips.sz = 1 + 0.16 * k; p.g.hips.sy = 0.98 - 0.08 * k; p.g.hips.rz = s; p.g.head.rz = -s; p.g.hat.y = 0.02 * k; p.wide(0.25 * k); p.lips(1 - k, k * 0.7); }, k: 1.8, eyes: false },
  pop: { d: 1.5, f: (p: S, t) => { const k = hold(t, 0, 0.06, 1.0, 1.4); p.hang(); p.stroke(0.42 + 2.1 * k, 0.2 * k, 1 + 0.6 * k); p.g.hips.sy = 1 + 0.26 * k; p.g.hips.sx = p.g.hips.sz = 1 - 0.10 * k; p.g.hat.y = 0.05 * k; p.g.hips.rz = wave(t, 1.8) * 0.25 * k; p.wide(0.35 * k); p.lips(0, 1.3); }, k: 2.6, eyes: false },
  // lifts his moss with one arm, like a hat, and looks up at what is under it
  moss: { d: 2.6, f: (p: S, t) => { const k = hold(t, 0.1, 0.42, 1.9, 2.3), up = hold(t, 0.55, 0.8, 1.7, 2.0); p.hang(); p.reach(1, 0.20, 0.44, 0.04, k); p.g.armL.sy = 1 + 0.45 * k; p.g.hat.y = 0.15 * k; p.g.hat.x = 0.075 * k; p.g.hat.rz = -0.50 * k; p.g.chest.rx = -0.06 * up; p.g.head.rx = -0.16 * up; p.wide(0.10 * up); p.lids(1); p.lips(1 + 0.4 * up); }, k: 1.8, eyes: false },
  proud: { d: 0, f: (p: S, t) => { p.breathe(wave(t, 0.25), 2); const h = 0.42; p.reach(1, h * 0.36, h * 0.30, 0.03); p.reach(-1, -h * 0.36, h * 0.30, 0.03); p.g.chest.rx = -0.14; p.g.head.rx = -0.08; p.lids(0.18); p.lips(1.3); p.g.x1.sy = 1.4; }, eyes: false },
};

// ───────────────────────────────────────────────────────────── the two keepers
const DAY: Build = { h: 1.3, hips: [0, 0.05, 0], chest: [0, 0.38, 0], head: [0, 0.68, 0], eye: [0.150, 0.800, 0.5], mouth: [0, 0.665, 0.55], hat: [0, 1.05, 0], arm: [[0.462, 0.640, 0.250], 0.245, 0.265], leg: [[0.21, 0.10, 0.28], [0.21, 0, 0.42]], lap: [0, 0.50, 0.66], hang: 0.30, extra: [['hat', [0.30, 1.17, 0.18]]], walk: 'shuffle' };
export type KeeperAct = 'light' | 'pour' | 'miss' | 'see';

function dayKeeper(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(31).paint({ line: 'bold' }), j = rig.id, id = g.newId(), skin = '#e3cfa4';
  const body = spine(g.lathe([[0, 0], [0.30, 0], [0.44, 0.04], [0.545, 0.20], [0.580, 0.42], [0.555, 0.66], [0.470, 0.88], [0.330, 1.05], [0.16, 1.14], [0, 1.16]], { sides: 22, color: skin, kind: 'stone', word: w, id }).scale(1.02, 1, 0.95), j, 0.06, 0.38, 0.72).shade(0.7, 1);
  const s = new Skin(g, body); face(g, s, DAY, j, { rx: 0.040, ry: 0.054, m: 0.066, word: w, id, cheeks: [0.285, 0.690, 0.066, 0.046], cheek: '#ee9a66' });
  // a flat river stone that somebody once put on his head. He never took it off again
  g.lathe([[0, 0], [0.36, 0], [0.505, 0.030], [0.535, 0.070], [0.50, 0.120], [0.38, 0.150], [0.16, 0.158], [0, 0.158]], { sides: 13, color: P.stoneDeep, kind: 'stone', word: w, joint: j.hat, crease: 50 }).noise(0.022, 2.4).rotX(-0.05).rotZ(-0.07).move(0, 1.005, -0.02);
  g.group(() => { for (const [x, y, z, r] of [[0.20, 1.150, 0.12, 0.15], [0.33, 1.140, 0.00, 0.11], [0.05, 1.155, 0.02, 0.12], [-0.05, 1.150, 0.18, 0.09]] as const) g.sphere(r, { seg: 9 }).scale(1, 0.42, 1).noise(0.018, 9).move(x, y, z); }, { color: P.moss, kind: 'cloth', word: w, joint: j.hat, oneId: true });
  sprout(g, [0.30, 1.19, 0.12], 0.20, j.x1, { word: w, color: P.willow });
  for (const k of [1, -1] as const) pebbleArm(g, DAY, j, k, 0.092, { color: skin, kind: 'stone', word: w, fist: 1.16 });
  feet(g, DAY, j, [0.155, 0.10, 0.20], { color: '#cdb183', kind: 'stone', word: w });
  // one rope around the round belly: a round thing with a stroke through its middle. Whoever looks at 日 and then at him knows who it is
  spine(g.tube(Array.from({ length: 30 }, (_, i): V3 => { const a = (i / 30) * 6.2832; return [Math.sin(a) * 0.606, 0.405 + 0.012 * Math.sin(a * 2), Math.cos(a) * 0.567]; }), (t) => 0.043 + 0.005 * Math.sin(t * 118), { closed: true, sides: 7, color: P.vermilion, kind: 'cloth', word: w }), j, 0.06, 0.38, 0.72);
  return g;
}
const NIGHT: Build = { h: 1.9, hips: [-0.02, 0.08, 0.03], chest: [0.165, 0.64, -0.12], head: [0.225, 1.10, -0.17], eye: [0.284, 1.300, 0.065], eyeR: [0.116, 1.300, 0.065], mouth: [0.205, 1.178, 0.092], hat: [0.06, 1.62, -0.05], off: 0.215, arm: [[0.240, 0.960, -0.060], 0.33, 0.36], leg: [[0.10, 0.10, 0.08], [0.10, 0, 0.19]], lap: [0.18, 0.76, 0.28], hang: 0.10, extra: [['hat', [-0.21, 1.80, 0.10]]], walk: 'shuffle' };

function nightKeeper(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(41).paint({ line: 'bold' }), j = rig.id, id = g.newId(), skin = '#cfd8dc';
  // the crescent: thin at the feet, full in the middle, and the tip coming round again
  const path = curve([[-0.06, 0.0, 0.10], [0.055, 0.28, 0.0], [0.170, 0.66, -0.12], [0.225, 1.05, -0.17], [0.180, 1.40, -0.13], [0.035, 1.68, -0.02], [-0.155, 1.84, 0.10]], 20), R = [0.140, 0.215, 0.285, 0.285, 0.228, 0.140, 0.045];
  const body = spine(g.tube(path, (t) => { const u = t * 6, i = Math.min(5, Math.floor(u)); return R[i] + (R[i + 1] - R[i]) * (u - i); }, { sides: 16, color: skin, kind: 'stone', word: w, id }), j, 0.08, 0.64, 1.12).shade(0.7, 1);
  const s = new Skin(g, body); face(g, s, NIGHT, j, { rx: 0.030, ry: 0.044, m: 0.046, word: w, id });
  for (const k of [1, -1]) s.drop(0.204 + k * 0.158, 1.188, 0.036, 0.026, { color: '#b7a9d3', kind: 'skin', word: w, joint: j.head, id, up: 0.001, thick: 0.004 });
  // lichen as pale as moonlight. It goes on where the stone ends: together they are the crescent
  const v0 = g.nv, id2 = g.newId(), pale = '#e3e8e0', lock = (p: V3[], r: number, thin: number) => g.tube(curve(p, 14), (t) => r * (1 - t) ** thin * (t < 0.03 ? 0.96 : 1) + 0.005, { sides: 9, color: pale, kind: 'cloth', word: w, joint: j.hat, id: id2 });
  lock([[0.150, 1.485, -0.110], [0.065, 1.650, -0.045], [-0.085, 1.805, 0.050], [-0.245, 1.870, 0.105], [-0.395, 1.835, 0.130]], 0.236, 0.95);
  lock([[0.10, 1.600, 0.030], [-0.040, 1.735, 0.125], [-0.165, 1.745, 0.175], [-0.262, 1.665, 0.185]], 0.125, 0.8); lock([[0.05, 1.630, -0.130], [-0.100, 1.790, -0.045], [-0.235, 1.800, 0.015], [-0.330, 1.715, 0.035]], 0.125, 0.8);
  { const n = 11, c: V3 = [0.150, 1.478, -0.112]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x = Math.sin(a), z = Math.cos(a), q = 0.224, h = 0.040 + 0.035 * ((i * 7) % 5) / 4 - (z > 0.4 ? 0.025 : 0), e = 0.30; g.tri([c[0] + Math.sin(a - e) * q, c[1] + 0.035, c[2] + Math.cos(a - e) * q], [c[0] + x * q * 1.03, c[1] - h, c[2] + z * q * 1.03], [c[0] + Math.sin(a + e) * q, c[1] + 0.035, c[2] + Math.cos(a + e) * q], { color: pale, kind: 'cloth', word: w, joint: j.hat, id: id2, double: true }); } }
  for (let v = v0; v < g.nv; v++) { const k = Math.min(1, Math.max(0, (-0.10 - g.pos[v * 3]) / 0.18)), o = v * 4; g.bon[o + 1] = j.x1; g.bon[o + 2] = Math.round(255 * k * k * (3 - 2 * k)); }
  new Part(g, v0, g.nv, 0, 0).gradient(P.gofun, pale, 'x', 0, 0.45);
  for (const k of [1, -1] as const) pebbleArm(g, NIGHT, j, k, 0.064, { color: skin, kind: 'stone', word: w, fist: 1.2 });
  feet(g, NIGHT, j, [0.095, 0.07, 0.17], { color: '#b9c4cc', kind: 'stone', word: w });
  // two ropes around the thin one: a crescent with two strokes in it, 月
  for (const q of [0.265, 0.435]) {
    const u = q * 6, n = Math.min(5, Math.floor(u)), r = R[n] + (R[n + 1] - R[n]) * (u - n) + 0.014, m = q * (path.length - 1), i = Math.floor(m), f = m - i, A = path[i], B = path[i + 1], c: V3 = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), d: V3 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L], l = Math.hypot(d[1], d[0]), X: V3 = [d[1] / l, -d[0] / l, 0], Z: V3 = [X[1] * d[2] - X[2] * d[1], X[2] * d[0] - X[0] * d[2], X[0] * d[1] - X[1] * d[0]];
    spine(g.tube(Array.from({ length: 22 }, (_, k): V3 => { const a = (k / 22) * 6.2832, x = Math.sin(a) * r, z = Math.cos(a) * r; return [c[0] + X[0] * x + Z[0] * z, c[1] + X[1] * x + Z[1] * z, c[2] + X[2] * x + Z[2] * z]; }), (t) => 0.031 + 0.004 * Math.sin(t * 94), { closed: true, sides: 6, color: P.indigo, kind: 'cloth', word: w }), j, 0.08, 0.64, 1.12);
  }
  return g;
}
abstract class Keeper extends Folk<KeeperAct> {
  constructor(name: string, b: Build, geo: (r: Rig<FJ>) => Geo, o: FolkOptions) {
    super(name, b, (r) => geo(r).bake(), KEEPER_ACTS); this.scale = o.scale ?? 1; heavy(this as unknown as Folk<never>); this.spring(9, 0.8, 'hat'); this.speed = 0.75; this.stride = 0.30; this.curious = 0.8;
  }
}
type K = Keeper;
const KEEPER_ACTS: Clips<never, KeeperAct> = {
  // strikes a light between his hands and blows on it: the fire is there at 1.5 s
  light: { d: 3.2, f: (p: K, t) => { const h = p.m.h, [x, y, z] = p.m.lap, k = hold(t, 0.1, 0.4, 2.7, 3.1), s = Math.max(0, wave(t, 2.6)) * hold(t, 0.4, 0.5, 1.4, 1.5), b = hold(t, 1.6, 1.8, 2.4, 2.6); p.hang(); p.reach(1, x + h * (0.05 + 0.06 * s), y + h * (0.02 + 0.05 * s), z + h * 0.04, k); p.reach(-1, x - h * 0.05, y, z + h * 0.04, k); p.g.chest.rx = 0.14 * k + 0.05 * b; p.g.head.rx = 0.16 * k; p.lips(1 - b, b * 0.6); p.lids(0.8); }, k: 1.5, eyes: false },
  // fills the cup: one hand holds it, the other pours, and the tongue would be out if he had one
  pour: { d: 3.0, f: (p: K, t) => { const h = p.m.h, [x, y, z] = p.m.lap, k = hold(t, 0.1, 0.5, 2.4, 2.9), a = hold(t, 0.6, 0.9, 1.9, 2.2); p.hang(); p.reach(1, x + h * 0.02, y, z + h * 0.04, k); p.reach(-1, x - h * 0.08, y + h * (0.10 + 0.10 * a), z + h * 0.03, k); p.g.handR.rz = 0.8 * a; p.g.chest.rx = 0.10 * k; p.g.head.rx = 0.18 * k; p.g.head.rz = 0.10 * a; p.lids(0.7); p.lips(0.8); }, eyes: false },
  // looks at the empty seat beside him, for a while
  miss: { d: 3.6, f: (p: K, t) => { const k = hold(t, 0.3, 0.9, 2.9, 3.5), s = p.side, d = hold(t, 1.8, 2.3, 2.9, 3.4); p.hang(-0.05); p.breathe(wave(t, 0.2)); p.g.head.ry = s * 0.85 * k; p.g.chest.ry = s * 0.22 * k; p.g.head.rx = 0.20 * d; p.lids(1 - 0.4 * d); p.lips(1 - 0.35 * k); }, eyes: false },
  // so that is who you are
  see: { d: 3.0, f: (p: K, t) => { const k = hold(t, 0.35, 0.45, 2.5, 2.9), n = bump(t, 1.4, 1.75) * 0.8; p.hang(0.12 * k); p.wide(0.22 * k); if (t > 2.0) p.lids(1 - 0.85 * hold(t, 2.0, 2.1, 2.6, 2.8)); p.g.head.rx = -0.05 * k + 0.2 * n; p.g.chest.rx = 0.06 * k; p.lips(1 - 0.7 * k * (t < 1.4 ? 1 : 0) + 0.3 * (t > 1.4 ? k : 0), t < 1.4 ? 0.5 * k : 0); }, k: 1.6 },
};
export class DayKeeper extends Keeper { constructor(o: FolkOptions = {}) { super('day', DAY, (r) => dayKeeper(r, o.word), o); this.side = 1; } }
export class NightKeeper extends Keeper { constructor(o: FolkOptions = {}) { super('night', NIGHT, (r) => nightKeeper(r, o.word), o); this.side = -1; this.spring(5.5, 0.3, 'x1'); } }

// ───────────────────────────────────────────────────────────── the child
const KID: Build = { h: 0.95, hips: [0, 0.03, 0], chest: [0, 0.16, 0], head: [0, 0.32, 0], eye: [0.125, 0.520, 0.3], mouth: [0, 0.425, 0.3], hat: [0, 0.80, 0], arm: [[0.150, 0.300, 0.050], 0.125, 0.135], leg: [[0.080, 0.10, 0.02], [0.080, 0, 0.05]], lap: [0, 0.24, 0.24], hang: 0.45, clear: [0.440, 0.640, 1.75], extra: [['hat', [0, 0.86, 0]]], walk: 'step' };
export type ChildAct = '好' | 'reachUp' | 'armsOut' | 'legs';
function child(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(51).paint({ line: 'bold' }), j = rig.id, id = g.newId(), skin = '#e9dcc0';
  spine(g.lathe([[0, 0.02], [0.10, 0.02], [0.155, 0.06], [0.175, 0.14], [0.155, 0.24], [0.115, 0.33], [0, 0.36]], { sides: 14, color: '#c9b48c', kind: 'stone', word: w }), j, 0.04, 0.14, 0.30);
  const head = g.lathe([[0, 0.265], [0.12, 0.272], [0.235, 0.315], [0.318, 0.400], [0.350, 0.500], [0.335, 0.610], [0.268, 0.715], [0.155, 0.790], [0, 0.815]], { sides: 22, color: skin, kind: 'stone', word: w, id, joint: j.head }).scale(1, 1, 0.94).shade(0.75, 1);
  const s = new Skin(g, head); face(g, s, KID, j, { rx: 0.030, ry: 0.042, m: 0.036, word: w, id, cheeks: [0.205, 0.440, 0.044, 0.030] });
  g.group(() => { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, c = Math.cos(a), q = Math.sin(a); g.tri([c * 0.10, 0.785, q * 0.10], [Math.cos(a + 1.1) * 0.10, 0.785, Math.sin(a + 1.1) * 0.10], [c * 0.085, 0.72, q * 0.12 + 0.03], { double: true }); } g.sphere(0.115, { seg: 10 }).scale(1, 0.55, 1).noise(0.014, 12).move(0, 0.80, 0); }, { color: P.moss, kind: 'cloth', word: w, joint: j.hat, oneId: true });
  sprout(g, [0, 0.85, 0], 0.16, j.x1, { word: w, leaves: 3 });
  for (const k of [1, -1] as const) pebbleArm(g, KID, j, k, 0.044, { color: skin, kind: 'stone', word: w, fist: 1.2 });
  feet(g, KID, j, [0.070, 0.055, 0.10], { color: '#c9b48c', kind: 'stone', word: w });
  return g;
}
export class Child extends Folk<ChildAct> {
  /** Half the width of whatever it is hugging, metres. */
  grip = 0.10;
  constructor(o: FolkOptions = {}) { super('child', KID, (r) => child(r, o.word).bake(), CHILD_ACTS); this.scale = o.scale ?? 1; this.speed = 1.7; this.stride = 0.20; this.spring(13, 0.6, 'head'); this.spring(8, 0.24, 'x1'); }
}
type C = Child;
const cuddle = (p: C, t: number, k: number): void => { const b = wave(t, 0.26), w = p.grip, r = Math.min(0.24, 0.05 + w); p.breathe(b, 1.4); p.reach(1, 0.10 + w, 0.30, 0.10 + r, k); p.reach(-1, -0.10 - w, 0.26, 0.10 + r, k); p.g.armL.sy = p.g.armR.sy = 1 + (0.25 + w) * k; p.g.head.ry = 0.95 * k; p.g.head.rz = 0.10 * k; p.g.head.rx = 0.04 + b * 0.012; p.g.chest.rx = 0.08 * k; p.lids(1 - 0.92 * k); p.lips(1.5); };
const CHILD_ACTS: Clips<never, ChildAct> = {
  // squeezes it with everything it has: this one is good
  好: { d: 2.2, f: (p: C, t) => { const k = hold(t, 0, 0.12, 1.9, 2.2), s = hold(t, 0.35, 0.5, 1.3, 1.6); cuddle(p, t, 1); p.g.hips.sx = 1 + 0.05 * s; p.g.hips.sy = 1 - 0.06 * s; p.g.head.rz = 0.10 + wave(t, 2.2) * 0.13 * s; p.g.hips.y = Math.abs(wave(t, 2.2)) * 0.022 * s; p.lips(1.5 + 0.3 * s * k); }, k: 1.6, eyes: false },
  // up! up!
  reachUp: { d: 0, f: (p: C, t) => { const s = Math.abs(wave(t, 1.5)); p.g.hips.y = s * 0.035; p.reach(1, 0.30, 1.12 + 0.10 * s, 0.10); p.reach(-1, -0.30, 1.12 + 0.10 * (1 - s), 0.10); p.g.head.rx = -0.30; p.lids(1.05); p.lips(0, 0.8 + 0.3 * s); }, k: 1.5 },
  // the two arms of 子, as far as they go
  armsOut: { d: 0, f: (p: C, t) => { const b = wave(t, 0.5); p.hang(); p.g.armL.rz = 1.50 + b * 0.04; p.g.armR.rz = -1.50 - b * 0.04; p.g.handL.rx = p.g.handR.rx = -0.05; p.g.armL.sy = p.g.armR.sy = 1.7; p.g.head.rx = -0.10; p.g.chest.rx = 0.10; p.wide(0.10); p.lips(1.5); }, k: 1.5 },
  // changes the leg it stands on
  legs: { d: 1.4, f: (p: C, t) => { const k = bump(t, 0.1, 0.65), q = bump(t, 0.65, 1.3); p.g.hips.rz += 0.10 * k - 0.10 * q; p.g.legL.y = 0.05 * k; p.g.legR.y = 0.05 * q; p.g.hips.y += 0.012 * (k + q); }, walk: true },
};
Object.assign(CHILD_ACTS, { hug: pose<ChildAct>((p, t) => cuddle(p as C, t, 1), { eyes: false }) });

// ───────────────────────────────────────────────────────────── the gardener
const NIWASHI: Build = { h: 0.98, hips: [0, 0.04, 0], chest: [0, 0.28, 0], head: [0, 0.50, 0], eye: [0.098, 0.610, 0.3], mouth: [0, 0.505, 0.33], hat: [0, 0.74, 0], arm: [[0.295, 0.480, 0.110], 0.175, 0.185], leg: [[0.13, 0.09, 0.14], [0.13, 0, 0.22]], lap: [0, 0.36, 0.42], hang: 0.30, clear: [0.430, 0.800, 1.30], extra: [['hat', [0.10, 0.90, -0.05]], [null, [-0.295, 0, 0.13]]], walk: 'shuffle' };
export type GardenerAct = 'asleep' | 'rest' | 'sweep' | 'seek' | 'dig' | 'shrug' | 'kneel' | 'snip' | 'corners';
function gardener(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(81).paint({ line: 'bold' }), j = rig.id, id = g.newId(), skin = P.stone;
  const body = spine(g.lathe([[0, 0], [0.24, 0], [0.335, 0.035], [0.385, 0.15], [0.392, 0.30], [0.350, 0.48], [0.285, 0.64], [0.195, 0.765], [0.09, 0.825], [0, 0.835]], { sides: 20, color: skin, kind: 'stone', word: w, id }).scale(1, 1, 0.93), j, 0.05, 0.28, 0.54).shade(0.7, 1);
  const s = new Skin(g, body); face(g, s, NIWASHI, j, { rx: 0.025, ry: 0.034, m: 0.042, word: w, id, cheeks: [0.180, 0.520, 0.040, 0.028], cheek: P.persimmon });
  // a towel round his head, knotted in front, moss coming out at the top
  g.group(() => { g.lathe([[0.262, 0.690], [0.272, 0.705], [0.262, 0.745], [0.222, 0.795], [0.206, 0.800]], { sides: 20 }).scale(1, 1, 0.93); for (const k of [1, -1]) g.sphere(1, { seg: 7 }).scale(0.055, 0.026, 0.022).rotZ(k * 0.75).move(k * 0.052, 0.775, 0.255).rotY(0.95); g.sphere(0.026, { seg: 7 }).move(0, 0.758, 0.262).rotY(0.95); }, { color: INK_PAPER, kind: 'cloth', word: w, joint: j.hat, oneId: true }).tint((x, y) => (Math.abs(((x * 9 + y * 4) % 1 + 1) % 1 - 0.5) < 0.16 && y < 0.79 ? P.azurite : undefined));
  g.group(() => { for (const [x, y, z, r] of [[0, 0.785, 0, 0.212], [0.10, 0.83, -0.05, 0.11], [-0.10, 0.82, -0.02, 0.11], [0, 0.85, 0.05, 0.10]] as const) g.sphere(r, { seg: 9 }).scale(1, 0.62, 1).noise(0.02, 9).move(x, y, z); }, { color: P.moss, kind: 'cloth', word: w, joint: j.hat, oneId: true });
  sprout(g, [0.10, 0.88, -0.05], 0.13, j.x1, { word: w, color: P.willow, leaves: 3 });
  for (const k of [1, -1] as const) pebbleArm(g, NIWASHI, j, k, 0.060, { color: skin, kind: 'stone', word: w, fist: 1.2 });
  feet(g, NIWASHI, j, [0.10, 0.072, 0.145], { color: P.clay, kind: 'stone', word: w });
  // the broom: a stick and a whole bush
  g.group(() => { g.rod([-0.295, 0.20, 0.13], [-0.295, 1.12, 0.13], 0.014, { sides: 6, color: P.bamboo, kind: 'wood' }); g.cyl(0.105, 0.026, 0.26, { sides: 9, color: P.straw, kind: 'straw', rings: 2 }).jitter(0.016).move(-0.295, 0.0, 0.13); g.cyl(0.036, 0.034, 0.03, { sides: 8, color: P.vermilionDeep, kind: 'cloth' }).move(-0.295, 0.225, 0.13); }, { word: w, joint: j.x2 });
  return g;
}
export class Gardener extends Folk<GardenerAct> {
  /** The broom is in his hand. */
  broom = true;
  constructor(o: FolkOptions = {}) { super('gardener', NIWASHI, (r) => gardener(r, o.word).bake(), GARDENER_ACTS); this.scale = o.scale ?? 1; heavy(this as unknown as Folk<never>); this.spring(22, 0.9, 'x2'); this.speed = 0.8; this.stride = 0.22; this.busyHands = true; }
  /** Where the bristles are on the ground: sideways and forwards from under his hand. */
  readonly tip: [number, number] = [0, 0];
  // the bristles stay on the ground, and the stick goes through his right hand wherever that is
  protected override after(dt: number): void {
    super.after(dt); const q = this.body.j.x2, h = this.hand.position, on = this.broom && this.base !== 'asleep' && this.base !== 'kneel' && this.act !== 'snip' ? 1 : 0.0001, x = h.x + this.tip[0], z = h.z + this.tip[1], dx = h.x - x, dy = Math.max(0.1, h.y), dz = h.z - z, l = Math.hypot(dx, dy, dz);
    q.x = x + 0.295; q.z = z - 0.13; q.y = 0; q.rz = -Math.asin(dx / l); q.rx = Math.atan2(dz, dy); q.ry = 0; q.sx = q.sy = q.sz = on; this.tip[0] = this.tip[1] = 0;
  }
}
type N = Gardener;
const GARDENER_ACTS: Clips<never, GardenerAct> = {
  // just a stone
  asleep: { d: 0, f: (p: N, t) => { p.g.hips.y = -0.03; p.g.chest.rx = 0.05; p.g.head.rx = 0.10; p.breathe(wave(t, 0.14), 0.6); p.reach(1, 0.20, 0.24, 0.24); p.reach(-1, -0.20, 0.24, 0.24); p.lids(0); p.lips(0.5); p.g.legL.z = p.g.legR.z = -0.10; }, eyes: false },
  // in the shade, feet out
  rest: { d: 0, f: (p: N, t) => { const b = wave(t, 0.2); p.breathe(b, 1.6); p.hang(0.1); p.g.hips.rx = -0.24; p.g.hips.y = -0.01; p.g.legL.rx = p.g.legR.rx = -0.5; p.g.head.rx = 0.05; p.lids(0.35 + 0.1 * b); p.lips(1.2); } },
  sweep: { d: 1.7, loop: true, f: (p: N, t) => { const a = Math.sin((t / 1.7) * Math.PI * 2), l = Math.max(0, Math.cos((t / 1.7) * Math.PI * 2)); p.reach(-1, -0.33 + 0.16 * a, 0.40, 0.43); p.reach(1, 0.24, 0.32, -0.30); p.g.chest.ry = 0.26 * a; p.g.hips.rz = -0.05 * a; p.g.chest.rx = 0.16; p.g.head.rx = 0.08; p.g.head.ry = -0.10 * a; p.tip[0] = 0.26 * a; p.tip[1] = 0.26 - 0.05 * l; p.lids(0.75); p.lips(1.1); }, k: 1.4, eyes: false },
  // is there really nothing left to sweep?
  seek: { d: 3.6, f: (p: N, t) => { const a = hold(t, 0.1, 0.4, 1.2, 1.5) - hold(t, 1.6, 1.95, 2.8, 3.2), l = hold(t, 0.6, 0.75, 1.1, 1.2) + hold(t, 2.1, 2.25, 2.7, 2.8); p.hang(); p.reach(-1, -0.40, 0.46, 0.22); p.g.hips.rz = -a * 0.14; p.g.chest.ry = a * 0.55; p.g.head.ry = a * 0.55; p.g.chest.rx = 0.12; p.g.head.rx = 0.10 + 0.22 * l; p.reach(1, 0.10 + 0.05 * a, 0.66, 0.36, Math.abs(a) * 0.9); p.lips(0.6); }, k: 1.3, eyes: false },
  // there is always something in the moss. It is yours from 2.0 s on
  dig: { d: 4.0, f: (p: N, t) => { const k = hold(t, 0.1, 0.45, 1.3, 1.7), s = wave(t, 3.4) * 0.035 * hold(t, 0.45, 0.55, 1.2, 1.3), g = hold(t, 1.7, 2.1, 3.3, 3.8); p.hang(); grip(p); p.reach(1, 0.12 + s, 0.93, 0.02 + s, k); p.reach(1, 0.10, 0.46, 0.50, g); p.g.head.rz = 0.14 * k; p.g.head.rx = 0.08 * k + 0.10 * g; p.g.hat.rz = s * 3; p.g.chest.rx = 0.14 * g; p.lids(1 - 0.55 * k); p.g.eyeL.y = p.g.eyeR.y = 0.006 * k; p.lips(0.7 + 0.7 * g); }, k: 1.3, eyes: false },
  shrug: { d: 2.0, f: (p: N, t) => { const k = hold(t, 0.1, 0.3, 1.3, 1.8); p.hang(); p.reach(1, 0.46, 0.50, 0.24, k); grip(p); p.g.armR.rz -= 0.12 * k; p.g.chest.y = 0.018 * k; p.g.head.rz = 0.14 * k; p.g.head.y = -0.012 * k; p.lids(1 - 0.4 * k); p.lips(0.6); }, k: 1.6 },
  // down to the ground: something is coming up here
  kneel: { d: 0, f: (p: N, t) => { const b = wave(t, 0.23); p.breathe(b); p.g.hips.y = -0.02; p.g.hips.rx = 0.34; p.g.chest.rx = 0.34; p.g.head.rx = 0.10; p.g.head.rz = 0.10 + b * 0.02; p.reach(1, 0.16, 0.10, 0.40); p.reach(-1, -0.18, 0.20, 0.34); p.g.legL.z = p.g.legR.z = -0.12; p.lids(1.05); p.lips(1.2); }, eyes: false },
  // two fingers make a pair of scissors
  snip: { d: 1.8, f: (p: N, t) => { const k = hold(t, 0.05, 0.3, 1.4, 1.75), s = Math.max(0, wave(t, 2.8)) * hold(t, 0.4, 0.45, 1.3, 1.35); p.hang(); p.reach(1, 0.06, 0.60, 0.46, k); p.reach(-1, -0.06, 0.50, 0.46, k); p.g.handL.rz = (0.10 - 0.25 * s) * k; p.g.handR.rz = (-0.10 + 0.25 * s) * k; p.g.chest.rx = 0.10 * k; p.g.head.rx = 0.08 * k; p.lids(1 - 0.35 * s); p.lips(0.7); }, k: 1.9, eyes: false },
  // four corners, and in every one it is another time of the year
  corners: { d: 5.0, f: (p: N, t) => { const at = (a: number, y: number, x: number) => { const k = hold(t, a, a + 0.22, a + 0.95, a + 1.15); p.g.head.ry += y * k; p.g.chest.ry += y * 0.45 * k; p.g.head.rx += x * k; }; p.hang(); grip(p); at(0.1, 0.65, -0.12); at(1.25, -0.65, -0.12); at(2.4, -0.55, 0.12); at(3.55, 0.6, 0.12); p.wide(0.14); p.lips(0, 0.6); }, k: 1.5, eyes: false },
};
/** Whatever else he does, his right hand keeps the broom. */
const grip = (p: N, k = 1): void => { if (p.broom) p.reach(-1, -0.42, 0.46, 0.20, 0.92 * k); };
Object.assign(GARDENER_ACTS, {
  stand: pose<GardenerAct>((p, t) => { p.breathe(wave(t, 0.27)); p.hang(wave(t, 0.27) * 0.02); grip(p as N); p.g.hips.rz = wave(t, 0.06) * 0.012; p.lips(1); }),
  rest: pose<GardenerAct>((p, t) => { const b = wave(t, 0.2); p.breathe(b, 1.6); p.hang(0.1); grip(p as N); p.g.hips.rx = -0.24; p.g.hips.y = -0.01; p.g.legL.rx = p.g.legR.rx = -0.5; p.g.head.rx = 0.05; p.lids(0.35 + 0.1 * b); p.lips(1.2); }),
});
