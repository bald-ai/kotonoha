/**
 * River Folk. Straw, wet noses, and an opinion about everything.
 *
 *   const nagi = ctx.actor(new Nagi({ word }), [0, 0, 0]);      // ferrywoman, otter, 1.5 m, a pole of five metres
 *   nagi.settle('nap');  await nagi.play('emerge');             // a haystack, and then it is somebody
 *   nagi.settle('row');  nagi.tempo = 2;  nagi.fury = 1;        // strokes per 2.4 s; how angry; nagi.hush = 1 rows without breathing
 *   nagi.aim = v;  nagi.settle('pole');  void nagi.play('tap'); // points at a place in the world; one tap (contact at once: call it on the beat)
 *   nagi.staff = 'hands' | 'stuck' | 'none';                    // where the pole is; 'stuck' = upright at nagi.stick (her own coordinates)
 *
 *   new Frog('か' | 'え' | 'る', { word })    a pancake, a ball, a bottle. frog.belly is an Object3D on the belly: hang the sign on it
 *   new Kachi({ word })                       theatre man, a cupboard on two very thin legs: kachi.cupboard, kachi.sticks = true | false
 *   new Gama({ word })                        gardener, a cushion with a balloon for a throat: gama.wind = 0..1, gama.can = true | false
 *
 * Everybody knows the common acts of folk.ts too, and all of them can sit.
 */
import { Object3D, Quaternion, Matrix4, Vector3 } from 'three';
import { CH_ALWAYS, Geo, curve, type Brush, type Col, type Part, type V3 } from '../kit/geo';
import { INK } from '../core/look-palette';
import { Rig, type Joint, type JointDef } from '../core/puppet';
import { P, Skin, face, mir, sleeve } from './clay';
import { COMMON, Folk, bump, folkRig, hold, ramp, wave, type Build, type FJ, type FolkOptions } from './folk';
import type { Clips } from './perform';
import { spine } from './stone';

type J = Record<FJ, number>;
/** The common skeleton plus a few joints of one's own. */
function rigWith(b: Build, ...more: JointDef<string>[]): Rig<FJ> {
  const r = folkRig(b), d = r.names.map((n, i): JointDef<string> => [n, r.parent[i] < 0 ? null : r.names[r.parent[i]], [r.rest[i * 3], r.rest[i * 3 + 1], r.rest[i * 3 + 2]]]);
  return new Rig([...d, ...more]) as unknown as Rig<FJ>;
}
const local: [number, number, number] = [0, 0, 0];
/** Undo one joint of the goal pose. */
function undo(j: Joint, r: V3): void {
  const x = local[0] - r[0] - j.x, y = local[1] - r[1] - j.y, z = local[2] - r[2] - j.z, cy = Math.cos(j.ry), sy = Math.sin(j.ry), cx = Math.cos(j.rx), sx = Math.sin(j.rx), cz = Math.cos(j.rz), sz = Math.sin(j.rz);
  const a = cy * x - sy * z, c = sy * x + cy * z, b = cx * y + sx * c, e = -sx * y + cx * c;
  local[0] = (cz * a + sz * b) / j.sx + r[0]; local[1] = (-sz * a + cz * b) / j.sy + r[1]; local[2] = e / j.sz + r[2];
}

// ─────────────────────────────────────────────────────────────────────────── straw
interface Straw { y0: number; r0: number; y1: number; r1: number; n: number; joint: number; word?: number; seed: number; from?: Col; to?: Col; z?: number; deep?: number; id?: number }
/** One tier of a straw coat: locks that lie over each other, ragged at the hem. */
function tier(g: Geo, o: Straw): void {
  const R = g.rnd.fork(o.seed), nu = o.n * 2, len = Array.from({ length: nu }, () => R()), id = o.id ?? g.newId(), z = o.z ?? 1, from = o.from ?? P.straw, to = o.to ?? '#a97a35';
  const lay = (grow: number, drop: number, turn: number, shade: number) => g.sheet(nu, 4, (u, v) => {
    const i = Math.round(u * nu) % nu, long = i % 2 === 0, th = (i / nu) * Math.PI * 2 + turn, y1 = o.y1 - (long ? 0.05 + 0.11 * len[i] : -0.035) * (o.y0 - o.y1) * drop, k = Math.pow(v, 0.72), belly = Math.sin(v * Math.PI) * 0.05;
    const r = (o.r0 + (o.r1 - o.r0) * k) * (grow + (long ? 0.055 : -0.035) * v + belly) * (v === 1 && long ? 1.03 : 1), y = o.y0 + (y1 - o.y0) * v;
    return [Math.sin(th) * r, y, Math.cos(th) * r * z];
  }, { double: true, closedU: true, color: from, kind: 'straw', word: o.word, joint: o.joint, id, shade }).gradient(to, from, 'y', 0, 0.75).vary(0.10);
  lay(0.94, 1.5, 0.21, 0.72); lay(1, 1, 0, 1);
  // stray ends
  for (let i = 0; i < o.n; i++) { const a = R() * Math.PI * 2, r = o.r1 * R.range(0.86, 1.0), y = o.y1 + (o.y0 - o.y1) * R.range(0.0, 0.35), L = (o.y0 - o.y1) * R.range(0.22, 0.42), w = 0.010 + 0.008 * R(), s = Math.sin(a), c = Math.cos(a), out = R.range(0.02, 0.09); g.tri([s * r - c * w, y, (c * r + s * w) * z], [s * r + c * w, y, (c * r - s * w) * z], [s * (r + out), y - L, c * (r + out) * z], { double: true, color: i % 3 ? from : to, kind: 'straw', word: o.word, joint: o.joint, id }); }
}

// ─────────────────────────────────────────────────────────────────────────── Nagi
const NAGI: Build = { h: 1.5, hips: [0, 0.30, -0.02], chest: [0, 0.64, 0], head: [0, 1.04, 0.05], eye: [0.070, 1.168, 0.17], mouth: [0, 1.078, 0.24], hat: [0, 1.245, 0.02], arm: [[0.180, 0.83, 0.07], 0.26, 0.28], leg: [[0.10, 0.26, 0.02], [0.10, 0.045, 0.05]], lap: [0, 0.64, 0.38], hang: 0.24, extra: [['hips', [0, 0.20, -0.20]], ['x1', [0, 0.10, -0.55]], ['chest', [0, 0.88, 0]], ['hips', [0, 0.56, 0]]], walk: 'shuffle' };
/** Length of the pole. */
export const POLE = 5;
export type NagiAct = 'nap' | 'emerge' | 'ride' | 'row' | 'pole' | 'tap' | 'toFox' | 'toHer' | 'kick' | 'sitHard' | 'splash' | 'hatdown' | 'oar' | 'sniff' | 'innocent' | 'count' | 'cold' | 'me' | 'hatup';

function nagi(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(71), j = rig.id as J & { pole: number }, fur = '#80553a', dark = '#5a3a2a', cream = '#f0dfc0', id = g.newId(), S: Brush = { color: fur, kind: 'cloth', word: w, id };
  // one long S under the straw
  spine(g.tube(curve([[0, 0.12, -0.05], [0, 0.30, 0.02], [0, 0.55, 0.03], [0, 0.78, -0.01], [0, 0.95, 0.00], [0, 1.10, 0.05]], 14), (t) => [0.13, 0.17, 0.165, 0.14, 0.100, 0.088, 0.085][Math.min(6, Math.round(t * 6))], { ...S, sides: 12 }), j, 0.34, 0.66, 1.03).tint((_x, y, z) => (y > 0.70 && z > 0.045 ? cream : undefined));
  // head: broad and flat, all nose and cheeks
  const head = g.sphere(1, { ...S, seg: 18, joint: j.head }).scale(0.150, 0.112, 0.152).move(0, 1.148, 0.075).tint((x, y, z) => (y < 1.118 - Math.max(0, 0.05 - z) * 0.6 && z > -0.02 ? cream : Math.abs(x) > 0.2 ? dark : undefined));
  const s = new Skin(g, head);
  for (const k of [1, -1]) {
    g.sphere(1, { ...S, color: cream, seg: 11, joint: j.head }).scale(0.060, 0.047, 0.058).move(k * 0.040, 1.105, 0.202);
    g.sphere(1, { ...S, color: dark, seg: 8, joint: j.head }).scale(0.034, 0.034, 0.020).move(k * 0.132, 1.205, 0.045);
    for (const q of [0, 1, 2]) g.tri([k * 0.070, 1.108 - q * 0.013, 0.236], [k * 0.070, 1.1125 - q * 0.013, 0.236], [k * (0.205 - q * 0.012), 1.122 - q * 0.036, 0.200], { color: dark, kind: 'ink', word: CH_ALWAYS, joint: j.head, double: true, id: 0 });
  }
  g.sphere(1, { ...S, color: cream, seg: 9, joint: j.head }).scale(0.046, 0.026, 0.040).move(0, 1.072, 0.190);
  g.sphere(1, { color: INK.sumi, kind: 'ink', word: CH_ALWAYS, seg: 10, joint: j.head }).scale(0.037, 0.024, 0.024).move(0, 1.138, 0.247);
  g.sphere(1, { color: INK.paper, kind: 'ink', word: CH_ALWAYS, seg: 6, joint: j.head, id: 0 }).scale(0.009, 0.006, 0.005).move(0.010, 1.150, 0.268);
  face(g, s, NAGI, j, { rx: 0.0165, ry: 0.0205, word: w });
  // the mouth sits between the two cheeks
  const ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS, id: 0 };
  g.tube([[-0.034, 1.082, 0.248], [-0.014, 1.070, 0.260], [0, 1.080, 0.262], [0.014, 1.070, 0.260], [0.034, 1.082, 0.248]], 0.0042, { ...ink, sides: 4, joint: j.smile });
  g.sphere(1, { ...ink, color: '#4a2222', seg: 9, joint: j.oh }).scale(0.028, 0.030, 0.016).move(0, 1.068, 0.246);
  // hat of sedge: a wide shallow cone, tipped back a little so that one can see who is talking
  const H = g.group(() => {
    const hid = g.newId(), b: Brush = { kind: 'straw', word: w, joint: j.hat, id: hid };
    g.lathe([[0.02, 0.205], [0.10, 0.165], [0.24, 0.085], [0.385, 0.004], [0.378, -0.008], [0.22, 0.060], [0, 0.120]], { ...b, sides: 22, color: '#ecd296' }).tint((x, y, z) => (Math.hypot(x, z) > 0.32 ? '#c79a4e' : y > 0.175 ? '#c79a4e' : undefined));
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); g.rod([c * 0.03, 0.206, q * 0.03], [c * 0.375, 0.009, q * 0.375], 0.0038, { ...b, color: '#c79a4e', sides: 3, line: 'thin' }); }
    g.sphere(0.022, { ...b, color: '#b98842', seg: 7 }).move(0, 0.212, 0);
  }); H.rotX(-0.20).move(0, 1.245, 0.005);
  // the cord under the chin
  for (const k of [1, -1]) g.tube([[k * 0.150, 1.235, 0.050], [k * 0.146, 1.130, 0.085], [k * 0.080, 1.055, 0.115], [0, 1.035, 0.130]], 0.0085, { color: P.vermilion, kind: 'cloth', word: w, joint: j.head, sides: 5, id: g.newId() });
  // straw coat, three tiers
  const straw = g.newId();
  tier(g, { y0: 0.62, r0: 0.255, y1: 0.17, r1: 0.455, n: 17, joint: j.x4, word: w, seed: 1, to: '#99692c', id: straw });
  tier(g, { y0: 0.88, r0: 0.150, y1: 0.46, r1: 0.435, n: 15, joint: j.x3, word: w, seed: 2, id: g.newId() });
  tier(g, { y0: 0.985, r0: 0.105, y1: 0.76, r1: 0.300, n: 13, joint: j.x3, word: w, seed: 3, from: '#efcf82', id: g.newId() });
  for (const k of [1, -1] as const) {
    sleeve(g, NAGI, j, k, (t) => 0.056 - 0.014 * t, { ...S, id: g.newId() });
    const x = k * 0.180, y = 0.83 - 0.54, h = k > 0 ? j.handL : j.handR; g.group(() => { g.sphere(0.052, { seg: 9 }).scale(0.9, 1.15, 0.8).move(x, y, 0.07); for (const q of [-1, 0, 1]) g.sphere(0.019, { seg: 6 }).scale(0.9, 1.5, 1).move(x + q * 0.026, y - 0.050, 0.075); g.sphere(0.018, { seg: 6 }).scale(0.9, 1.5, 1).move(x - k * 0.018, y - 0.012, 0.115); }, { color: dark, kind: 'cloth', word: w, joint: h, oneId: true });
    // webbed feet
    const f = k > 0 ? j.footL : j.footR; g.group(() => { g.sphere(1, { seg: 9 }).scale(0.062, 0.040, 0.10).move(k * 0.10, 0.030, 0.07); for (const q of [-1, 0, 1]) g.sphere(1, { seg: 7 }).scale(0.026, 0.022, 0.050).rotY(q * 0.32).move(k * 0.10 + q * 0.044, 0.022, 0.165); g.poly([[k * 0.10 - 0.075, 0.022, 0.185], [k * 0.10, 0.022, 0.215], [k * 0.10 + 0.075, 0.022, 0.185], [k * 0.10 + 0.03, 0.03, 0.06], [k * 0.10 - 0.03, 0.03, 0.06]], { double: true }); }, { color: dark, kind: 'cloth', word: w, joint: f, oneId: true });
    g.tube([[k * 0.10, 0.28, 0.0], [k * 0.10, 0.16, 0.02], [k * 0.10, 0.04, 0.03]], 0.060, { ...S, sides: 7, joint: k > 0 ? j.legL : j.legR });
  }
  // tail: as thick as her patience is thin
  { const v0 = g.nv; g.tube(curve([[0, 0.24, -0.10], [0, 0.16, -0.26], [0, 0.085, -0.46], [0, 0.055, -0.68], [0, 0.065, -0.90]], 12), (t) => 0.098 * (1 - t) ** 0.8 + 0.014, { ...S, sides: 10 }).tint((_x, _y, z) => (z < -0.72 ? dark : undefined)); for (let v = v0; v < g.nv; v++) { const z = g.pos[v * 3 + 2], o = v * 4, k = Math.max(0, Math.min(1, (-0.42 - z) / 0.24)), a = Math.max(0, Math.min(1, (-0.14 - z) / 0.14)); g.bon[o] = z > -0.42 ? j.hips : j.x1; g.bon[o + 1] = z > -0.42 ? j.x1 : j.x2; g.bon[o + 2] = Math.round(255 * (z > -0.42 ? a : k)); } g.boned = true; }
  // the pole: bamboo, five metres, polished by a hundred years of paws
  const pid = g.newId(); g.cyl(0.027, 0.020, POLE, { sides: 7, color: '#d9b566', kind: 'wood', word: w, joint: j.pole, id: pid, smooth: true } as Brush);
  for (let y = 0.35; y < POLE; y += 0.52) g.cyl(0.033, 0.033, 0.022, { sides: 7, color: '#8d6a34', kind: 'wood', word: w, joint: j.pole, id: pid }).move(0, y, 0);
  g.cyl(0.034, 0.030, 0.16, { sides: 7, color: '#4a4038', kind: 'metal', word: w, joint: j.pole, id: pid }).move(0, 0, 0);
  return g;
}
type PJ = Record<FJ | 'pole', Joint>;
export class Nagi extends Folk<NagiAct> {
  /** Strokes: 1 = calm. */
  tempo = 1;
  /** 0 .. 1: she is rowing AT something. */
  fury = -0;
  /** 0 .. 1: rows without breathing. */
  hush = -0;
  /** What the pole points at ('pole', 'tap'), in the world. */
  aim: Vector3 | null = null;
  /** Where the pole is. */
  staff: 'hands' | 'stuck' | 'none' = 'hands';
  /** Foot of the pole while it is stuck, her own coordinates, and how it leans. */
  stick: [number, number, number] = [-0.46, 0, 0.05]; lean: [number, number] = [0.05, 0.6];
  /** Where in the stroke she is, 0..1. The push goes from .15 to .68. */
  stroke = -0;
  private slide = 1.1;
  /** Metres of the pole below the right paw. */
  slideTo = 1.1;
  private readonly pj: PJ;
  private strokes = 0;
  /** Called when the pole goes into the water (0) and when it comes out (1). */
  onStroke: ((part: 0 | 1) => void) | null = null;
  constructor(o: FolkOptions = {}) {
    super('nagi', NAGI, (r) => nagi(r, o.word).bake(), NAGI_ACTS as unknown as Clips<never, NagiAct>, rigWith(NAGI, ['pole', null, [0, 0, 0]]));
    this.pj = this.body.j as unknown as PJ;
    this.scale = o.scale ?? 1; this.speed = 1.1; this.stride = 0.34; this.busyHands = true; // the pole goes through her right paw
    this.spring(7, 0.45, 'x1'); this.spring(6, 0.4, 'x2'); this.spring(10, 0.5, 'x3'); this.spring(8, 0.45, 'x4'); this.spring(10, 0.5, 'hat'); this.spring(11, 0.8, 'pole' as FJ);
  }
  get rod(): Joint { return (this.g as unknown as PJ).pole; }
  /** A paw to a point in her own upright coordinates, however her body leans just now. */
  grab(side: 1 | -1, x: number, y: number, z: number, k = 1): void { local[0] = x; local[1] = y; local[2] = z; undo(this.g.hips, NAGI.hips); undo(this.g.chest, NAGI.chest); this.reach(side, local[0], local[1], local[2], k); }
  /** Both paws on the pole: right paw at (x, y, z), the pole tilted by `tilt` from upright towards `turn` (0 = ahead, -PI/2 = her right), `s` metres of it below the right paw. */
  hold2(x: number, y: number, z: number, tilt: number, turn: number, s: number, gap = 0.34, k = 1): void {
    this.rod.rx = tilt; this.rod.ry = turn; this.slideTo = s;
    const dx = Math.sin(turn) * Math.sin(tilt), dy = Math.cos(tilt), dz = Math.cos(turn) * Math.sin(tilt);
    this.grab(-1, x, y, z, k); this.grab(1, x + dx * gap, y + dy * gap, z + dz * gap, k);
  }
  /** Direction to `aim` from her shoulders: [tilt, turn]. */
  toAim(): readonly [number, number] {
    if (!this.aim) return [0.9, 0];
    const dx = this.aim.x - this.pos.x, dy = this.aim.y - (this.pos.y + 0.95), dz = this.aim.z - this.pos.z; let t = Math.atan2(dx, dz) - this.yaw; t = Math.atan2(Math.sin(t), Math.cos(t));
    return [Math.atan2(Math.hypot(dx, dz), dy), t];
  }
  protected override after(dt: number): void {
    super.after(dt);
    // strokes go on whatever she is doing: scenes read them for the boat
    const before = this.stroke; if (this.base === 'row') { this.stroke = (this.stroke + dt * this.tempo / 2.4) % 1; if (this.onStroke && !this.act) { if (before < 0.15 && this.stroke >= 0.15) this.onStroke(0); if (before < 0.70 && this.stroke >= 0.70) this.onStroke(1); } }
    const p = this.pj.pole, s = p.sx;
    this.slide += (this.slideTo - this.slide) * (1 - Math.exp(-dt * 11));
    if (this.staff === 'none') { p.sx = p.sy = p.sz = 0.0001; return; }
    if (s < 0.01) p.sx = p.sy = p.sz = 1;
    if (this.staff === 'stuck') { p.rx = this.lean[0]; p.ry = this.lean[1]; p.x = this.stick[0]; p.y = this.stick[1]; p.z = this.stick[2]; return; }
    const h = this.hand.position, k = this.slide; p.x = h.x - Math.sin(p.ry) * Math.sin(p.rx) * k; p.y = h.y - Math.cos(p.rx) * k; p.z = h.z - Math.cos(p.ry) * Math.sin(p.rx) * k;
  }
  /** The end of the pole that is not in the water, in the world. */
  tip(out: Vector3): Vector3 { local[0] = 0; local[1] = POLE; local[2] = 0; return this.body.point('pole' as FJ, local, out); }
  foot(out: Vector3): Vector3 { local[0] = local[1] = local[2] = 0; return this.body.point('pole' as FJ, local, out); }
}
type N = Nagi;
const tail = (p: N, up: number, side: number): void => { p.g.x1.rx = -up; p.g.x2.rx = -up * 1.2; p.g.x1.ry = side; p.g.x2.ry = side * 1.3; };
/** Standing with the pole upright beside her, one paw on it: how she waits. */
const wait = (p: N, t: number, k = 1): void => { p.breathe(wave(t, 0.25)); p.hang(); p.rod.rx = 0.06; p.rod.ry = 0.4; p.slideTo = 0.98; p.grab(-1, -0.40, 0.98, 0.20, k); p.lids(0.86); p.lips(1); tail(p, 0.02, wave(t, 0.21) * 0.25); };
/** The stroke: in at .15, push, out at .70. */
const stroke = (p: N, t: number): void => {
  const u = p.stroke, a = u < 0.15 ? ramp(u, 0, 0.15) : u < 0.68 ? 1 : 1 - ramp(u, 0.68, 0.86), push = ramp(u, 0.17, 0.66) * (1 - ramp(u, 0.72, 0.98)), F = 1 + 0.35 * p.fury, q = 1 - 0.62 * p.hush;
  p.g.hips.rx = (0.02 + 0.30 * push * F) * q; p.g.chest.rx = (-0.10 * a * (1 - push) + 0.24 * push * F) * q; p.g.chest.ry = -0.42; p.g.hips.ry = -0.12; p.g.hips.y = -0.05 * push * q; p.g.legL.rx = -0.25 * push; p.g.legR.rx = 0.22 * push;
  p.hold2(-0.42, 1.02 - 0.30 * push * q + 0.05 * (1 - a), 0.36 + 0.08 * push, (-0.14 + 0.86 * push * F) * q, 0.10, 1.35 + 0.95 * a, 0.32);
  p.g.head.rx = -0.18 * push * q; p.g.head.ry = 0.34; p.lids(p.hush > 0.5 ? 1.18 : 0.88 - 0.42 * p.fury - 0.25 * push * p.fury); if (p.hush > 0.5) { p.wide(0.16); p.g.head.sx = 1.10; p.g.head.sz = 1.03; } else p.breathe(-push * 1.5 + a, 1.6);
  p.lips(p.fury > 0.5 ? 0.7 : 1); tail(p, 0.10 * push, wave(t, 0.4) * 0.15 - 0.15); p.g.x4.sx = p.g.x4.sz = 1 + 0.05 * push; p.g.hat.rx = -0.06 * push;
};
const point = (p: N, t: number, fwd: number, dip: number): void => {
  const [tilt, turn] = p.toAim(), c = Math.max(-1.1, Math.min(1.1, turn)) * 0.55; p.breathe(wave(t, 0.3)); p.g.hips.ry = c * 0.4; p.g.chest.ry = c * 0.8; p.g.chest.rx = 0.05 + fwd * 0.4;
  const sx = Math.sin(turn), sz = Math.cos(turn), d = 0.26 + fwd; p.hold2(sx * d - sz * 0.10, 0.88, sz * d + sx * 0.10, tilt + dip, turn, 0.62, 0.36);
  p.g.head.ry = turn * 0.30; p.g.head.rx = Math.max(-0.35, (tilt - 1.5) * 0.45); p.lids(0.9); p.lips(1); tail(p, 0.05, -c * 0.4);
};
const NAGI_ACTS: Clips<N, NagiAct> = {
  // a heap of straw with a lid. It snores, but one has to know
  nap: { d: 0, f: (p, t) => { const b = wave(t, 0.17); p.breathe(b, 2.4); p.g.hips.y = -0.215; p.g.legL.rx = p.g.legR.rx = -1.5; p.g.chest.rx = 0.12; p.g.chest.y = -0.02 + b * 0.008; p.g.head.y = -0.175 + b * 0.012; p.g.head.rx = 0.36; p.g.hat.rx = 0.06; p.g.hat.y = -0.045; p.g.x4.sx = p.g.x4.sz = 1.12 + b * 0.012; p.g.x4.y = 0.055; p.g.x3.sx = p.g.x3.sz = 1.16 + b * 0.016; p.g.x3.y = -0.02; p.reach(1, 0.06, 0.60, 0.20); p.reach(-1, -0.06, 0.60, 0.20); p.lids(0); p.lips(b > 0.2 ? 0 : 0.8, b > 0.2 ? 0.5 : 0); tail(p, -0.02, 0.9 + bump(t % 6.1, 0, 0.7) * 0.4); }, eyes: false, k: 0.8 },
  // the straw shakes. The lid goes up. There is a nose
  emerge: { d: 2.7, f: (p, t) => { const sh = hold(t, 0, 0.08, 0.55, 0.75), up = ramp(t, 0.62, 1.05), pk = hold(t, 0.95, 1.15, 1.95, 2.4), q = 1 - up; p.g.hips.y = -0.215 * q; p.g.legL.rx = p.g.legR.rx = -1.5 * q; p.g.chest.ry = wave(t, 5.5) * 0.16 * sh; p.g.x4.ry = wave(t, 5.5, 0.2) * 0.22 * sh; p.g.x3.sx = p.g.x3.sz = 1 + 0.12 * sh; p.g.chest.rx = 0.12 * q; p.g.head.y = -0.175 * q + 0.13 * pk; p.g.head.rx = 0.36 * q - 0.08 * pk; p.g.head.ry = pk * (0.55 * hold(t, 1.05, 1.2, 1.45, 1.6) - 0.5 * hold(t, 1.5, 1.7, 2.0, 2.2)); p.g.hat.y = 0.05 * bump(t, 0.6, 1.0); p.g.hat.rx = 0.10 * q - 0.22 * pk; p.hang(0.25 * pk); p.lids(ramp(t, 1.0, 1.08) - 0.9 * bump(t, 1.35, 1.5)); p.wide(0.10 * pk); p.lips(1 - 0.4 * pk); tail(p, 0.18 * pk, 0.3); }, eyes: false, k: 1.5 },
  ride: { d: 0, f: (p, t) => wait(p, t), walk: true },
  row: { d: 0, f: (p, t) => stroke(p, t), k: 1.25 },
  pole: { d: 0, f: (p, t) => point(p, t, 0, wave(t, 0.4) * 0.006), k: 1.1, eyes: false },
  tap: { d: 0.30, f: (p, t) => { const k = bump(t, 0, 0.17); point(p, t, 0.10 * k, 0.055 * k - 0.05 * bump(t, 0.17, 0.30)); p.g.head.rx += 0.07 * k; p.lips(1 - k, 0.9 * k); }, k: 2.6, eyes: false },
  // there is a LETTER in that bag
  toFox: { d: 2.4, f: (p, t) => { const k = hold(t, 0.02, 0.22, 1.9, 2.3), n = wave(t, 2.6) * 0.012 * k; wait(p, t); p.g.chest.rx = 0.20 * k; p.g.hips.rx = 0.14 * k; p.g.head.y = 0.07 * k; p.g.head.z = 0.10 * k; p.g.head.rx = -0.10 * k; p.grab(1, 0.16, 0.86 + n, 0.60, k); p.g.handL.rx += 0.2 * k; p.wide(0.18 * k); p.lips(1 - k, k * (0.75 + 0.25 * wave(t, 3.4))); tail(p, 0.25 * k, 0); }, k: 1.7, eyes: false },
  // … yours?
  toHer: { d: 2.2, f: (p, t) => { const k = hold(t, 0.02, 0.25, 1.7, 2.1); wait(p, t); p.g.chest.rx = 0.05 * k; p.grab(1, 0.30, 1.02, 0.50, k); p.g.handL.rz = 0.5 * k; p.g.head.rz = 0.22 * k; p.g.head.rx = -0.06 * k; p.lids(1.05); p.lips(1 - k * 0.6, k * 0.35 * Math.max(0, wave(t, 3.0))); tail(p, 0.05, 0.3 * wave(t, 0.8)); }, k: 1.5, eyes: false },
  // the crank has it coming. The crank is stone
  kick: { d: 2.2, f: (p, t) => { const back = hold(t, 0.05, 0.28, 0.34, 0.42), hit = hold(t, 0.36, 0.42, 0.55, 0.75), ow = hold(t, 0.75, 0.9, 1.8, 2.1), h = Math.abs(wave(t, 1.9)) * ow; wait(p, t, 1 - ow * 0.4); p.g.legR.rx = 0.75 * back - 1.25 * hit - 1.05 * ow; p.g.footR.rx = 0.4 * back - 0.2 * hit; p.g.legR.z = 0.24 * (hit + ow); p.g.legR.y = 0.10 * (hit + ow); p.g.hips.rx = 0.10 * back - 0.16 * hit; p.g.hips.y = h * 0.05; p.g.chest.rx = 0.20 * ow; p.g.head.rx = 0.15 * ow; p.grab(1, 0.0, 0.36 + h * 0.05, 0.34, ow); p.lids(1 - 0.85 * hit - 0.9 * ow); p.lips(1 - hit - ow > 0 ? 1 - hit - ow : 0, hit + ow * 0.8); tail(p, 0.3 * hit + 0.2 * ow, 0.2); p.g.hat.y = 0.03 * hit; }, k: 2.1, eyes: false },
  // and there is the bottom of the boat
  sitHard: { d: 2.8, f: (p, t) => { const f = hold(t, 0.10, 0.26, 2.2, 2.7), b = bump(t, 0.26, 0.50), hat = hold(t, 0.28, 0.36, 1.2, 1.45), up = hold(t, 1.1, 1.3, 1.6, 1.9); p.hang(0.9 * hold(t, 0.05, 0.14, 0.9, 1.1)); p.rod.rx = 0.5 * f; p.rod.ry = -1.2; p.slideTo = 1.0; p.g.hips.rx = -0.30 * f; p.g.hips.y = -0.235 * f + b * 0.09; p.g.hips.z = -0.10 * f; p.g.legL.rx = -1.45 * f - 0.5 * b; p.g.legR.rx = -1.25 * f - 0.7 * b; p.g.legL.rz = 0.25 * f; p.g.legR.rz = -0.25 * f; p.g.hat.rx = 0.62 * hat; p.g.hat.y = 0.09 * b - 0.05 * hat; p.grab(1, 0.16, 1.18, 0.34, up); p.g.head.rx = 0.12 * f; p.lids(1 - 0.9 * hat); p.lips(1 - f, 0.8 * f); p.g.x3.sx = p.g.x3.sz = 1 + 0.16 * b; tail(p, 0.45 * f, 0.4); }, k: 2.2, eyes: false },
  // wet through. A pause. Then everything that was in the coat goes everywhere else
  splash: { d: 3.6, f: (p, t) => { const hit = hold(t, 0, 0.06, 0.25, 0.4), still = hold(t, 0.2, 0.35, 1.3, 1.5), sh = hold(t, 1.45, 1.6, 2.5, 2.8), w = wave(t, 6.2); wait(p, t); p.g.chest.rx = -0.18 * hit + 0.05 * sh; p.g.head.rx = -0.25 * hit + 0.05 * still; p.g.hat.rx = 0.30 * still - 0.35 * hit; p.g.chest.ry = w * 0.30 * sh; p.g.head.ry = -wave(t, 6.2, 0.12) * 0.55 * sh; p.g.x3.ry = wave(t, 6.2, 0.25) * 0.4 * sh; p.g.x4.ry = wave(t, 6.2, 0.35) * 0.5 * sh; p.g.x3.sx = p.g.x3.sz = 1 + 0.20 * sh; p.g.x4.sx = p.g.x4.sz = 1 + 0.16 * sh; p.lids(hit > 0.2 ? 0 : still > 0.5 ? 0.55 : 1 - 0.95 * sh); p.lips(1 - hit - bump(t, 0.6, 1.2), hit + 0.55 * bump(t, 0.6, 1.2)); tail(p, 0.35 * sh, w * 0.5 * sh); }, k: 1.9, eyes: false },
  // nobody is in here
  hatdown: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.3)); p.g.chest.rx = 0.14; p.g.head.y = -0.075; p.g.head.rx = 0.20; p.g.hat.rx = 0.50; p.g.hat.y = -0.060; p.g.hat.z = 0.03; p.reach(1, 0.30, 1.10, 0.22); p.reach(-1, -0.30, 1.10, 0.22); p.g.head.rz = wave(t, 0.35) * 0.02; p.lids(0.8); p.lips(0.6); tail(p, 0, 0.5); }, eyes: false, walk: true, k: 1.5 },
  // she looks at the pole. The pole does not say anything either
  oar: { d: 3.2, f: (p, t) => { const k = hold(t, 0.1, 0.5, 2.7, 3.1), a = hold(t, 0.7, 1.0, 1.4, 1.7) - hold(t, 1.6, 1.9, 2.3, 2.6); p.hang(); p.g.chest.rx = 0.06; p.hold2(-0.24, 0.90 + 0.02 * k, 0.42, 1.46 * k + 0.1, 1.571, 1.9, 0.46); p.g.head.ry = a * 0.75; p.g.head.rx = 0.16 * k; p.g.head.y = 0.04 * k; p.g.head.rz = 0.18 * hold(t, 2.2, 2.4, 2.8, 3.0); p.lids(0.8 - 0.25 * k); p.lips(0.75); tail(p, 0.05, 0.2); }, k: 1.3, eyes: false },
  // is that … orange?
  sniff: { d: 3.4, f: (p, t) => { const k = hold(t, 0.05, 0.4, 1.5, 1.8), n = Math.max(0, wave(t, 3.6)) * hold(t, 0.35, 0.45, 1.4, 1.5), l = hold(t, 1.8, 2.0, 2.4, 2.5) - hold(t, 2.5, 2.7, 3.1, 3.3); wait(p, t); p.g.hips.rx = 0.16 * k; p.g.chest.rx = 0.26 * k; p.g.head.y = 0.09 * k; p.g.head.z = 0.16 * k; p.g.head.rx = -0.16 * k - 0.10 * n; p.g.head.ry = l * 0.85; p.g.head.sz = 1 + 0.05 * n; p.lids(1 - 0.65 * k); p.lips(1); tail(p, 0.15 * k, wave(t, 1.2) * 0.4 * k); }, k: 1.7, eyes: false },
  // what bridge
  innocent: { d: 0, f: (p, t) => { wait(p, t); p.g.head.rx = -0.32; p.g.head.ry = 0.42; p.g.hat.rx = -0.12; p.lids(0.95); p.lips(0, 0.42 + 0.08 * wave(t, 1.4)); tail(p, 0.06, wave(t, 0.5) * 0.45); }, eyes: false },
  // one paw up: that makes one more
  count: { d: 1.5, f: (p, t) => { const k = hold(t, 0.02, 0.2, 1.1, 1.4); wait(p, t); p.grab(1, 0.34, 1.34, 0.26, k); p.g.head.rx = 0.16 * bump(t, 0.1, 0.5); p.g.head.rz = -0.08 * k; p.lips(1.25); }, k: 1.7 },
  // paws under the straw
  cold: { d: 0, f: (p, t) => { const s = wave(t, 9) * hold(t % 3.7, 0.4, 0.6, 1.5, 1.7); COMMON.sit.f(p as unknown as Folk<string>, t, 0); p.reach(1, 0.03, 0.62, 0.20); p.reach(-1, -0.03, 0.62, 0.20); p.g.head.y = -0.07; p.g.chest.rz = s * 0.02; p.g.x3.ry = s * 0.05; p.lids(0.7); }, walk: true },
  me: { d: 1.9, f: (p, t) => { const k = hold(t, 0.05, 0.3, 1.5, 1.85), n = bump(t, 0.35, 0.6) + bump(t, 0.65, 0.9); p.hang(); p.reach(1, 0.03, 0.80 - 0.02 * n, 0.26, k); p.g.chest.rx = -0.08 * k; p.g.head.rx = -0.06 * k + 0.12 * n; p.g.head.y = 0.05 * k; p.lids(0.9); p.lips(1.1); }, k: 1.5 },
  // lifts the lid a finger's breadth and has a look
  hatup: { d: 2.4, f: (p, t) => { const k = hold(t, 0.1, 0.4, 1.8, 2.3); NAGI_ACTS.hatdown.f(p, t, 0); p.g.hat.rx = 0.50 - 0.42 * k; p.g.head.rx = 0.20 - 0.22 * k; p.g.head.ry = 0.5 * hold(t, 0.6, 0.8, 1.1, 1.3) - 0.5 * hold(t, 1.2, 1.4, 1.7, 1.9); p.lids(0.8 + 0.3 * k); }, k: 1.4, eyes: false },
};

// ─────────────────────────────────────────────────────────────────────────── the three frogs
export type FrogSign = 'か' | 'え' | 'る';
interface FrogShape { rx: number; rz: number; h: number; waist: number; skin: string; dark: string; eye: number; gap: number; arm: number; seed: number }
const FROGS: Record<FrogSign, FrogShape> = {
  か: { rx: 0.40, rz: 0.31, h: 0.36, waist: 0.40, skin: '#86b35d', dark: '#4f8145', eye: 0.082, gap: 0.205, arm: 0.36, seed: 81 },
  え: { rx: 0.315, rz: 0.29, h: 0.56, waist: 0.40, skin: '#a7bf5e', dark: '#6b8c3f', eye: 0.080, gap: 0.150, arm: 0.36, seed: 82 },
  る: { rx: 0.200, rz: 0.19, h: 0.84, waist: 0.34, skin: '#5fa08a', dark: '#33705f', eye: 0.074, gap: 0.112, arm: 0.42, seed: 83 },
};
const frogBuild = (f: FrogShape): Build => { const ey = f.h + 0.015, belly = f.h * f.waist; return { h: f.h + 0.10, hips: [0, 0.02, 0], chest: [0, belly, 0], head: [0, f.h * 0.66, 0], eye: [f.gap, ey, f.rz * 0.42], mouth: [0, f.h * 0.74, f.rz * 0.9], hat: [0, f.h + 0.04, 0], arm: [[f.rx * 0.90, f.h * 0.54, f.rz * 0.30], f.arm * 0.48, f.arm * 0.52], leg: [[f.rx * 0.80, 0.10, -0.03], [f.rx * 0.86, 0.03, 0.06]], lap: [0, belly * 0.95, f.rz * 1.25], hang: 0.42, walk: 'hop' }; };
export type FrogAct = 'sing' | 'moon' | 'handOut' | 'gape' | 'gulp' | 'highfive' | 'roll' | 'gasp' | 'turn' | 'belly' | 'hangOn' | 'cheer' | 'argue' | 'friends' | 'snooze';

function frogGeo(rig: Rig<FJ>, f: FrogShape, b: Build, w?: number): Geo {
  const g = new Geo(f.seed), j = rig.id, id = g.newId(), cream = '#f6eed4', S: Brush = { color: f.skin, kind: 'cloth', word: w, id };
  const prof = (t: number): number => { const y = t; return Math.sqrt(Math.max(0, 1 - ((y - 0.40) / (y < 0.40 ? 0.46 : 0.62)) ** 2)) * (y < 0.40 ? 1 : 1 - 0.10 * (y - 0.40)); };
  const pts: [number, number][] = [[0, 0.004]]; for (let i = 0; i <= 11; i++) { const t = 0.02 + (0.97 * i) / 11; pts.push([prof(t), t * f.h]); } pts.push([0, f.h]);
  const body = spine(g.lathe(pts, { ...S, sides: 22, crease: 90 }).scale(f.rx, 1, f.rz), j, f.h * 0.10, b.chest[1], f.h * 0.80);
  body.tint((x, y, z) => (z > f.rz * 0.30 && Math.abs(x) < f.rx * 0.70 * Math.sqrt(Math.max(0, 1 - ((y - f.h * 0.36) / (f.h * 0.38)) ** 2)) ? cream : undefined));
  const s = new Skin(g, body), ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS };
  // spots on the back and forehead
  const R = g.rnd.fork(3); for (let i = 0; i < 7; i++) { const a = Math.PI + R.range(-1.5, 1.5), y = f.h * R.range(0.45, 0.9), k = prof(y / f.h); g.sphere(1, { ...S, color: f.dark, seg: 7, joint: y > f.h * 0.7 ? j.head : j.chest }).scale(f.rx * R.range(0.10, 0.17), f.rx * R.range(0.08, 0.13), 0.012).rotY(a).move(Math.sin(a) * k * f.rx, y, Math.cos(a) * k * f.rz); }
  // eyes on top, like two lamps on a bus
  for (const k of [1, -1]) {
    const E = k > 0 ? j.eyeL : j.eyeR, c: V3 = [k * f.gap, f.h + 0.012, f.rz * 0.42], r = f.eye; g.sphere(r, { ...S, seg: 12, joint: j.head }).move(...c);
    const e = g.newId(); g.sphere(1, { color: '#fffaf0', kind: 'skin', word: CH_ALWAYS, seg: 12, joint: E, id: e }).scale(r * 0.76, r * 0.80, r * 0.42).move(c[0] + k * r * 0.06, c[1] + r * 0.06, c[2] + r * 0.70);
    g.sphere(1, { ...ink, seg: 10, joint: E, id: e }).scale(r * 0.40, r * 0.46, r * 0.20).move(c[0] - k * r * 0.02, c[1] + r * 0.04, c[2] + r * 1.02); g.sphere(1, { ...ink, color: INK.paper, seg: 6, joint: E, id: e }).scale(r * 0.13, r * 0.13, r * 0.07).move(c[0] + r * 0.12, c[1] + r * 0.20, c[2] + r * 1.19);
  }
  // a mouth from here to there
  const m = f.rx * 0.62, my = b.mouth[1], line = Array.from({ length: 9 }, (_, i): V3 => { const t = i / 4 - 1; return s.at(t * m, my - (1 - t * t) * f.h * 0.045 + f.h * 0.02, 0.003).p; });
  g.tube(line, 0.0075, { ...ink, sides: 4, joint: j.smile, id: g.newId() }); for (const k of [0, 8]) g.sphere(0.012, { ...ink, seg: 6, joint: j.smile }).at(line[k]);
  { const o = g.newId(), c = s.at(0, my - f.h * 0.03); s.drop(0, my - f.h * 0.03, m * 0.60, f.h * 0.115, { ...ink, color: '#5a2526', joint: j.oh, up: 0.003, thick: 0.012, seg: 14, id: o }); g.sphere(1, { color: '#e58a7a', kind: 'skin', word: w, seg: 9, joint: j.oh, id: o }).scale(m * 0.36, f.h * 0.045, 0.012).move(0, my - f.h * 0.085, c.p[2] + 0.010); }
  for (const k of [1, -1]) s.drop(k * f.rx * 0.60, my - f.h * 0.06, f.rx * 0.12, f.rx * 0.08, { color: '#eda58a', kind: 'skin', word: w, joint: j.head, id, up: 0.001, thick: 0.004 });
  for (const k of [1, -1] as const) {
    const H = k > 0 ? j.handL : j.handR, L = k > 0 ? j.legL : j.legR, F = k > 0 ? j.footL : j.footR, x = k * b.arm[0][0], y = b.arm[0][1] - f.arm, z = b.arm[0][2];
    sleeve(g, b, j, k, (t) => 0.034 - 0.010 * t, { ...S, sides: 7 }); g.sphere(0.040, { ...S, seg: 8, joint: k > 0 ? j.armL : j.armR }).move(x, b.arm[0][1], z);
    g.group(() => { g.sphere(0.030, { seg: 8 }).move(x, y, z); for (const q of [-1, 0, 1]) { g.rod([x, y, z], [x + q * 0.034, y - 0.046, z + 0.012], 0.010, { sides: 5 }); g.sphere(0.0165, { seg: 6 }).move(x + q * 0.036, y - 0.052, z + 0.013); } }, { color: f.skin, kind: 'cloth', word: w, joint: H, oneId: true });
    const lx = b.leg![0][0] * k, th = 0.075 + f.rx * 0.10; g.sphere(1, { ...S, seg: 11, joint: L }).scale(th * 0.62, th, th * 1.28).rotX(-0.35).move(lx + k * 0.045, 0.115, -0.045);
    g.group(() => { const fx = lx + k * 0.05; g.sphere(1, { seg: 8 }).scale(0.034, 0.022, 0.085).move(fx, 0.020, 0.05); for (const q of [-1, 0, 1]) { g.rod([fx, 0.018, 0.09], [fx + q * 0.052, 0.014, 0.175], 0.012, { sides: 5 }); g.sphere(0.0185, { seg: 6 }).scale(1, 0.7, 1).move(fx + q * 0.054, 0.013, 0.182); } g.poly([[fx - 0.052, 0.014, 0.170], [fx, 0.014, 0.178], [fx + 0.052, 0.014, 0.170], [fx, 0.018, 0.06]], { double: true }); }, { color: f.skin, kind: 'cloth', word: w, joint: F, oneId: true });
  }
  return g;
}
const m4 = new Matrix4(), px = new Vector3(), py = new Vector3(), pz = new Vector3(), po = new Vector3(), q4 = new Quaternion();
export class Frog extends Folk<FrogAct> {
  /** Sits on the belly, facing out: hang the sign on it. Its square: frog.signSize metres. */
  readonly belly = new Object3D();
  readonly signSize: number;
  /** How far the mouth is open while singing or gaping, 0..1; a scene can drive it note by note. */
  voice = -0;
  private readonly navel: V3;
  constructor(readonly sign: FrogSign, o: FolkOptions = {}) {
    const f = FROGS[sign], b = frogBuild(f); super(`frog ${sign}`, b, (r) => frogGeo(r, f, b, o.word).bake(), FROG_ACTS as unknown as Clips<never, FrogAct>);
    this.navel = [0, b.chest[1] + f.h * 0.02, f.rz * 1.005 + 0.012]; this.signSize = Math.min(f.rx * 0.98, f.h * 0.62);
    this.scale = o.scale ?? 1; this.speed = 1.6; this.stride = 0.55; this.root.add(this.belly); this.spring(17, 0.55, 'hips'); this.spring(13, 0.6, 'chest', 'head');
  }
  protected override after(dt: number): void {
    super.after(dt); const { navel: at, body } = this; body.point('chest', at, po);
    local[0] = at[0] + 0.1; local[1] = at[1]; local[2] = at[2]; body.point('chest', local, px).sub(po).normalize(); local[0] = at[0]; local[1] = at[1] + 0.1; body.point('chest', local, py).sub(po).normalize(); pz.crossVectors(px, py).normalize();
    m4.makeBasis(px, py, pz); this.belly.quaternion.setFromRotationMatrix(m4); q4.setFromAxisAngle(UP, -this.yaw); this.belly.quaternion.premultiply(q4);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = po.x - this.pos.x, z = po.z - this.pos.z; this.belly.position.set((x * c - z * s) / this.scale, (po.y - this.pos.y - this.air) / this.scale, (x * s + z * c) / this.scale);
  }
  /** Where the sign belongs, in the world (for signs that are drawn with the scene's own ink). */
  signAt(p: Vector3, q: Quaternion): void { p.copy(this.belly.position).multiplyScalar(this.scale).applyAxisAngle(UP, this.yaw).add(this.pos); p.y += this.air; q.setFromAxisAngle(UP, this.yaw).multiply(this.belly.quaternion); }
}
const UP = new Vector3(0, 1, 0);
type F = Frog;
/** Squash and stretch: k > 0 longer, k < 0 flatter. */
const stretch = (p: F, k: number): void => { p.g.hips.sy = 1 + k; p.g.hips.sx = p.g.hips.sz = 1 - k * 0.55; };
const FROG_ACTS: Clips<F, FrogAct> = {
  // one note, as long as somebody lets him
  sing: { d: 0.9, f: (p, t) => { const k = hold(t, 0, 0.07, 0.50, 0.80); p.hang(0.35 * k); stretch(p, 0.10 * k - 0.10 * bump(t, 0.62, 0.9)); p.g.chest.sx = p.g.chest.sz = 1 + 0.10 * k; p.g.head.rx = -0.30 * k; p.lids(1 - 0.75 * k); p.lips(1 - k, 1.25 * k); }, k: 2.1, eyes: false },
  // up there. There used to be something up there
  moon: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.24), 1.6); p.hang(); p.g.head.rx = -0.34; p.g.chest.rx = -0.10; p.g.head.rz = wave(t, 0.13) * 0.06; const v = p.voice; p.lids(1.04); p.lips(v > 0.05 ? 0 : 1, v > 0.05 ? 0.4 + v * 0.9 : 0); stretch(p, v * 0.07); }, eyes: false, k: 1.4 },
  // a hand out to the sky: was that a drop?
  handOut: { d: 0, f: (p, t) => { const h = p.m.h; p.breathe(wave(t, 0.25)); p.hang(); const s = p.m.arm[0]; p.reach(p.side, p.side * (s[0] + h * 0.10), s[1] + h * 0.16, s[2] + h * 0.30); (p.side > 0 ? p.g.handL : p.g.handR).rx += 0.35; p.g.head.rx = -0.26; p.g.head.rz = -p.side * 0.08; p.lids(1); p.lips(1); }, eyes: false },
  // whatever falls down, falls in here
  gape: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.3)); p.hang(0.1); p.g.head.rx = -0.42; p.g.chest.rx = -0.10; p.lids(0.12); p.lips(0, 1.65 + 0.12 * wave(t, 0.7)); }, eyes: false, k: 1.5 },
  gulp: { d: 1.5, f: (p, t) => { const g1 = bump(t, 0.05, 0.35), k = bump(t, 0.45, 0.8); p.hang(); p.g.head.rx = -0.25 * g1 + 0.12 * k; stretch(p, 0.12 * g1 - 0.16 * k); p.g.chest.sx = p.g.chest.sz = 1 + 0.14 * bump(t, 0.6, 1.1); p.lids(1 - 0.85 * Math.max(g1, k)); p.lips(t > 0.32 ? 1.2 : 0, t > 0.32 ? 0 : 1.4 * g1); }, k: 2.2, eyes: false },
  highfive: { d: 1.0, begin: (p) => p.hopIn(0.04, 0.20), f: (p, t) => { const h = p.m.h, k = hold(t, 0, 0.12, 0.45, 0.8), s = p.side, a = p.m.arm[0]; p.hang(); p.reach(s, s * (a[0] + h * 0.10), h * 1.05, a[2] + h * 0.35, k); stretch(p, 0.10 * k - 0.12 * bump(t, 0.5, 0.8)); p.lips(1.3); p.lids(1 - 0.7 * k); }, k: 2.2, eyes: false },
  // leans on something round until it rolls
  roll: { d: 1.8, f: (p, t) => { const h = p.m.h, k = hold(t, 0.05, 0.35, 1.2, 1.6), q = ramp(t, 0.5, 1.2); p.hang(); p.both(0, h * 0.28, p.m.lap[2] + h * 0.14 + 0.05 * q, h * 0.24, k); p.g.hips.rx = 0.22 * k + 0.10 * q * k; p.g.legL.rx = 0.4 * q * k; p.g.legR.rx = -0.2 * k; p.lids(1 - 0.7 * q * k); p.lips(0.7); }, k: 1.5, eyes: false },
  // the whole front row does this at once
  gasp: { d: 1.4, begin: (p) => p.hopIn(0.05, 0.26), f: (p, t) => { const k = hold(t, 0.02, 0.1, 0.9, 1.3); p.hang(0.6 * k); stretch(p, 0.14 * k); p.lids(1 + 0.25 * k); p.wide(0.22 * k); p.lips(1 - k, 1.3 * k); }, k: 2.4, eyes: false },
  // looks round at whoever is watching
  turn: { d: 2.6, f: (p, t) => { const k = hold(t, 0.05, 0.5, 1.9, 2.4), s = p.side; p.hang(); p.g.hips.ry = s * 0.9 * k; p.g.chest.ry = s * 0.75 * k; p.g.head.ry = s * 0.75 * k; p.lids(1 - 0.9 * bump(t, 1.2, 1.4)); p.lips(1.1); }, k: 1.3, eyes: false },
  // what does it say down there?
  belly: { d: 2.4, f: (p, t) => { const h = p.m.h, k = hold(t, 0.05, 0.4, 1.9, 2.3), [x, y, z] = p.m.lap; p.hang(); p.both(x, y + h * 0.02, z - h * 0.02, p.m.arm[0][0] * 1.5, k); p.g.head.rx = 0.42 * k; p.g.chest.rx = -0.12 * k; p.lids(1 - 0.3 * k); p.lips(0.9); }, k: 1.4, eyes: false },
  // from a hook, by both hands
  hangOn: { d: 0, f: (p, t) => { const h = p.m.h, w = wave(t, 0.55) * 0.09; const x = p.m.eye[0] + 0.10; p.reach(1, x, h * 1.30, 0.04); p.reach(-1, -x, h * 1.30, 0.04); p.g.hips.rz = w; p.g.legL.rx = p.g.legR.rx = 0.55 + w; p.g.footL.rx = p.g.footR.rx = 0.5; stretch(p, 0.10); p.lids(1); p.lips(0.8); }, eyes: false },
  cheer: { d: 0, f: (p, t) => { const h = p.m.h, u = Math.abs(wave(t, 1.15, p.phase)), a = p.m.arm[0][0]; p.g.hips.y = u * h * 0.22; stretch(p, 0.12 * u - 0.10 * (1 - u) ** 3); p.reach(1, a + h * 0.18, h * (1.0 + 0.1 * u), h * 0.06); p.reach(-1, -a - h * 0.18, h * (1.0 + 0.1 * u), h * 0.06); p.g.legL.rx = p.g.legR.rx = 0.5 * u; p.lids(0.10); p.lips(0, 1.1); }, k: 1.9, eyes: false },
  // no, YOU stand over there
  argue: { d: 2.2, f: (p, t) => { const h = p.m.h, k = hold(t, 0.02, 0.2, 1.8, 2.1), s = p.side, a = p.m.arm[0], n = Math.abs(wave(t, 1.7)); p.hang(0.2 * k); p.g.chest.ry = s * 0.5 * k; p.g.head.ry = s * 0.3 * k; p.reach(s, s * (a[0] + h * 0.40), a[1] + h * (0.05 + 0.10 * n), a[2] + h * 0.20, k); p.g.hips.y = n * h * 0.03 * k; p.lids(1 - 0.45 * k); p.chatter(t, k); }, k: 1.9, eyes: false },
  // arms round whoever stands next to him
  friends: { d: 0, f: (p, t) => { const h = p.m.h, a = p.m.arm[0], w = wave(t, 0.4); p.breathe(wave(t, 0.25)); p.reach(1, a[0] + h * 0.42, a[1] + h * 0.05, -h * 0.02); p.reach(-1, -a[0] - h * 0.42, a[1] + h * 0.05, -h * 0.02); p.g.hips.rz = w * 0.06; p.g.head.rz = -w * 0.08; p.lids(0.12); p.lips(1.35); } },
  snooze: { d: 0, f: (p, t) => { const b = wave(t, 0.18); p.breathe(b, 2.6); p.hang(-0.1); stretch(p, -0.10 + b * 0.02); p.g.head.rx = 0.16; p.g.head.rz = 0.10; p.lids(0); p.lips(b > 0.2 ? 0 : 0.9, b > 0.2 ? 0.35 + 0.3 * b : 0); }, eyes: false },
};

// ─────────────────────────────────────────────────────────────────────────── Kachi
const KACHI: Build = { h: 1.42, hips: [0, 0.52, 0], chest: [0, 0.70, 0.02], head: [0, 0.94, 0.10], eye: [0.108, 1.150, 0.22], mouth: [0, 1.02, 0.30], hat: [0, 1.15, 0.12], arm: [[0.175, 0.86, 0.10], 0.24, 0.26], leg: [[0.085, 0.52, 0], [0.085, 0.045, 0.02]], lap: [0, 0.78, 0.40], hang: 0.20, extra: [['handL', [0.175, 0.36, 0.10]], ['handR', [-0.175, 0.36, 0.10]], ['chest', [0, 0.66, -0.16]], ['x3', [0, 0.66, 0.02]]], walk: 'step' };
export type KachiAct = 'clack' | 'proclaim' | 'scrap' | 'drawer' | 'foldBall' | 'despair' | 'happyTears' | 'begin' | 'drip' | 'longing';
function kachi(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(91), j = rig.id, skin = '#93a955', dark = '#66803c', cream = '#f3ead0', coat = '#33507f', id = g.newId(), S: Brush = { color: skin, kind: 'cloth', word: w, id };
  // legs like two brush handles
  for (const k of [1, -1]) { const L = k > 0 ? j.legL : j.legR, F2 = k > 0 ? j.footL : j.footR, x = k * 0.085; g.tube([[x, 0.56, 0], [x + k * 0.012, 0.36, 0.025], [x, 0.20, 0.005], [x, 0.04, 0.0]], (t) => (Math.abs(t - 0.42) < 0.13 ? 0.027 : 0.020), { ...S, sides: 7, joint: L }); g.group(() => { g.sphere(1, { seg: 8 }).scale(0.034, 0.024, 0.075).move(x, 0.022, 0.04); for (const q of [-1, 0, 1]) { g.rod([x, 0.02, 0.07], [x + q * 0.050, 0.016, 0.160], 0.012, { sides: 5 }); g.sphere(0.019, { seg: 6 }).scale(1, 0.7, 1).move(x + q * 0.052, 0.014, 0.166); } }, { color: skin, kind: 'cloth', word: w, joint: F2, oneId: true }); }
  // a short coat with a red collar
  spine(g.lathe([[0.02, 0.44], [0.155, 0.46], [0.165, 0.52], [0.150, 0.66], [0.135, 0.80], [0.105, 0.90], [0.05, 0.95]], { sides: 16, color: coat, kind: 'cloth', word: w, crease: 80 }).scale(1, 1, 0.86).move(0, 0, 0.03), j, 0.50, 0.72, 0.96).tint((_x, y) => (y < 0.485 ? '#f1e6cc' : undefined));
  for (const k of [1, -1]) spine(g.ribbon([[k * 0.060, 0.925, 0.115], [k * 0.050, 0.82, 0.150], [k * 0.018, 0.68, 0.168], [k * 0.004, 0.50, 0.178]], 0.036, { color: P.vermilion, kind: 'cloth', word: w, up: [0, 0, 1], id: g.newId() }), j, 0.50, 0.72, 0.96);
  // head: wide, thin, worried
  const head = g.sphere(1, { ...S, seg: 18, joint: j.head }).scale(0.205, 0.112, 0.165).move(0, 1.045, 0.135).tint((_x, y, z) => (y < 1.005 && z > 0.05 ? cream : undefined)), s = new Skin(g, head), ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS };
  for (const k of [1, -1]) { const E = k > 0 ? j.eyeL : j.eyeR, c: V3 = [k * 0.108, 1.142, 0.155], r = 0.066, e = g.newId(); g.sphere(r, { ...S, seg: 12, joint: j.head }).move(...c); g.sphere(1, { color: '#fffaf0', kind: 'skin', word: CH_ALWAYS, seg: 11, joint: E, id: e }).scale(r * 0.76, r * 0.80, r * 0.42).move(c[0], c[1] + r * 0.02, c[2] + r * 0.72); g.sphere(1, { ...ink, seg: 9, joint: E, id: e }).scale(r * 0.34, r * 0.40, r * 0.20).move(c[0] - k * r * 0.10, c[1] - r * 0.02, c[2] + r * 1.04); g.sphere(1, { ...ink, color: INK.paper, seg: 6, joint: E, id: e }).scale(r * 0.12, r * 0.12, r * 0.07).move(c[0] + r * 0.04, c[1] + r * 0.14, c[2] + r * 1.20); // brows: a man of the theatre
    g.tube([[k * 0.060, 1.214, 0.200], [k * 0.105, 1.236, 0.205], [k * 0.158, 1.216, 0.190]], (t) => 0.010 * Math.sin(Math.PI * (0.12 + 0.76 * t)), { ...ink, sides: 5, joint: j.hat, id: 0 }); }
  { const m = 0.125, my = 1.022, line = Array.from({ length: 9 }, (_, i): V3 => { const t = i / 4 - 1; return s.at(t * m, my - (1 - t * t) * 0.014 + 0.004, 0.003).p; }); g.tube(line, 0.0066, { ...ink, sides: 4, joint: j.smile, id: g.newId() }); s.drop(0, my - 0.022, 0.072, 0.040, { ...ink, color: '#5a2526', joint: j.oh, up: 0.003, thick: 0.010, seg: 12 }); }
  for (const k of [1, -1] as const) { sleeve(g, KACHI, j, k, (t) => (t < 0.55 ? 0.052 + 0.016 * t : 0.026), { color: coat, kind: 'cloth', word: w, id: g.newId(), sides: 9 }).tint((_x, y) => (y < 0.86 - 0.5 * 0.58 ? skin : undefined)); const x = k * 0.175, y = 0.36, H = k > 0 ? j.handL : j.handR; g.group(() => { g.sphere(0.028, { seg: 8 }).move(x, y, 0.10); for (const q of [-1, 0, 1]) { g.rod([x, y, 0.10], [x + q * 0.030, y - 0.044, 0.112], 0.009, { sides: 5 }); g.sphere(0.0150, { seg: 6 }).move(x + q * 0.032, y - 0.050, 0.113); } }, { color: skin, kind: 'cloth', word: w, joint: H, oneId: true });
    // the two sticks, on a red cord
    const T = k > 0 ? j.x1 : j.x2; g.box(0.034, 0.034, 0.26, { color: '#d9a35a', kind: 'wood', word: w, joint: T, bevel: 0.005 }).move(x - k * 0.012, y - 0.030, 0.150); g.tube([[x - k * 0.012, y - 0.03, 0.025], [x - k * 0.01, y - 0.09, 0.02], [x - k * 0.03, y - 0.13, 0.03]], 0.006, { color: P.vermilion, kind: 'cloth', word: w, joint: T, sides: 4 }); }
  // the cupboard: his house, his stage and his whole fortune
  const lac = '#a5452f', trim = '#5b2a22', gold = P.goldLeaf, C: Brush = { kind: 'wood', word: w, joint: j.x3 }, W = 0.86, H = 0.86, D = 0.34, y0 = 0.50, z0 = -0.22;
  g.box(W, H, D, { ...C, color: lac, bevel: 0.015 }).move(0, y0, z0);
  for (const y of [y0 + 0.005, y0 + 0.245, y0 + H - 0.035]) g.box(W + 0.03, 0.036, D + 0.03, { ...C, color: trim, bevel: 0.006 }).move(0, y, z0);
  for (const k of [1, -1]) g.box(0.040, H, 0.040, { ...C, color: trim, bevel: 0.006 }).move(k * (W / 2 - 0.01), y0, z0 + D / 2);
  // doors with a painted curtain
  for (const k of [1, -1]) { for (let i = 0; i < 4; i++) g.box(0.092, 0.50, 0.016, { ...C, kind: 'cloth', color: i % 2 ? '#f3e8d0' : P.vermilion, bevel: 0.004 }).move(k * (0.055 + i * 0.096), y0 + 0.300, z0 + D / 2 + 0.006); g.sphere(0.020, { ...C, kind: 'metal', color: gold, seg: 7 }).move(k * 0.030, y0 + 0.53, z0 + D / 2 + 0.026); }
  // drawers: brushes, paper, supper
  for (const q of [-1, 0]) { g.box(W / 2 - 0.06, 0.16, 0.030, { ...C, color: '#8c3a28', bevel: 0.006 }).move((q + 0.5) * (W / 2 - 0.02), y0 + 0.062, z0 + D / 2); g.sphere(0.018, { ...C, kind: 'metal', color: gold, seg: 7 }).move((q + 0.5) * (W / 2 - 0.02), y0 + 0.142, z0 + D / 2 + 0.030); }
  g.box(0.30, 0.13, 0.26, { ...C, joint: j.x4, color: '#c98f55', bevel: 0.008 }).move(0.21, y0 + 0.075, z0 + 0.03);
  // a little roof with a bell
for (const k of [1, -1]) { g.box(W / 2 + 0.13, 0.034, D + 0.17, { kind: 'roof', color: P.roof, word: w, joint: j.x3, bevel: 0.008, id: 0 }).move(k * (W / 4 + 0.05), 0, 0).rotZ(-k * 0.24).move(0, y0 + H + 0.128, z0 + 0.01); g.box(0.030, 0.060, D + 0.18, { ...C, color: trim, bevel: 0.006 }).move(k * (W / 2 + 0.085), y0 + H + 0.012, z0 + 0.01); }
  g.extrude([[-W / 2, 0], [W / 2, 0], [0, -0.115]], D - 0.02, { ...C, color: '#8c3a28' }).rotX(Math.PI / 2).move(0, y0 + H + 0.005, z0 - D / 2 + 0.01); g.box(0.050, 0.046, D + 0.20, { ...C, color: trim, bevel: 0.010 }).move(0, y0 + H + 0.122, z0 + 0.01);
  g.sphere(0.032, { ...C, kind: 'metal', color: gold, seg: 9 }).move(0, y0 + H + 0.05, z0 + D / 2 + 0.085);
  for (const k of [1, -1]) g.tube([[k * 0.13, 0.98, -0.06], [k * 0.150, 0.955, 0.06], [k * 0.145, 0.84, 0.155], [k * 0.150, 0.66, 0.10], [k * 0.14, 0.56, -0.05]], 0.016, { color: '#e8d3a2', kind: 'cloth', word: w, joint: j.chest, sides: 5, id: g.newId() });
  return g;
}
export class Kachi extends Folk<KachiAct> {
  /** On his back, or standing somewhere on its own. */
  cupboard = true;
  /** The two clappers in his hands. */
  sticks = true;
  constructor(o: FolkOptions = {}) { super('kachi', KACHI, (r) => kachi(r, o.word).bake(), KACHI_ACTS as unknown as Clips<never, KachiAct>); this.scale = o.scale ?? 1; this.speed = 0.95; this.stride = 0.36; this.spring(8, 0.42, 'x3'); this.spring(20, 0.8, 'x1', 'x2'); this.spring(12, 0.6, 'hat'); }
  protected override after(dt: number): void { super.after(dt); const b = this.body.j, s = this.sticks ? 1 : 0.0001, c = this.cupboard ? 1 : 0.0001; b.x1.sx = b.x1.sy = b.x1.sz = b.x2.sx = b.x2.sy = b.x2.sz = s; b.x3.sx *= c; b.x3.sy *= c; b.x3.sz *= c; }
}
type Ka = Kachi;
const KACHI_ACTS: Clips<Ka, KachiAct> = {
  // tock, tock. Only then can anything happen. Contacts at 0.30 and 0.62 s
  clack: { d: 1.3, f: (p, t) => { const k = hold(t, 0.02, 0.14, 0.95, 1.25), o = t < 0.30 ? 1 - ramp(t, 0.18, 0.30) : t < 0.46 ? ramp(t, 0.32, 0.46) : 1 - ramp(t, 0.50, 0.62), q = t > 0.7 ? 0 : o; p.hang(); p.both(0, 0.92, 0.36, 0.075 + 0.42 * q, k); p.g.handL.ry = p.g.handR.ry = 0; p.g.chest.rx = 0.08 * (1 - q) * k; p.g.head.rx = -0.10 * k; p.g.hat.y = 0.018 * k; p.lids(1 - 0.75 * (1 - q) * k); p.lips(1.1); }, k: 2.6, eyes: false },
  // arm out: hear, hear
  proclaim: { d: 2.6, f: (p, t) => { const k = hold(t, 0.05, 0.3, 2.1, 2.5), s = p.side; p.hang(); p.reach(s, s * 0.52, 1.10 + 0.03 * wave(t, 1.3), 0.30, k); p.reach(-s as 1 | -1, -s * 0.05, 0.80, 0.24, k); p.g.chest.ry = s * 0.25 * k; p.g.chest.rx = -0.08 * k; p.g.head.ry = s * 0.18 * k; p.g.head.rx = -0.10 * k; p.g.hat.y = 0.022 * k; p.chatter(t, k); }, k: 1.5, eyes: false },
  // this is all the paper there is
  scrap: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.24)); p.reach(-1, -0.14, 1.02 + 0.01 * wave(t, 0.5), 0.40); p.reach(1, 0.18, 0.62, 0.14); p.g.head.rz = 0.16; p.g.head.rx = 0.06; p.g.hat.rz = 0.05; p.lids(0.72); p.lips(0.7); } },
  // opens the drawer, turns round to it, shakes it. Nothing
  drawer: { d: 2.8, f: (p, t) => { const o = hold(t, 0.2, 0.45, 2.3, 2.6), sh = wave(t, 5) * hold(t, 0.9, 1.0, 1.7, 1.8); p.hang(); p.g.x4.z = 0.24 * o; p.g.x4.y = 0.010 * sh; p.g.x4.rz = 0.05 * sh; p.g.chest.ry = -0.35 * o; p.g.head.ry = 0.75 * o; p.g.head.rx = 0.20 * o; p.reach(1, 0.34, 0.66, 0.16, o); p.g.chest.rz = 0.02 * sh; p.lids(1 - 0.2 * o); p.lips(0.6); }, k: 1.7, eyes: false },
  // folds a bird. It is a ball
  foldBall: { d: 3.4, f: (p, t) => { const k = hold(t, 0.05, 0.3, 2.9, 3.3), w = hold(t, 0.3, 0.4, 2.0, 2.2), sh = hold(t, 2.2, 2.4, 2.9, 3.2); p.hang(); p.reach(1, 0.05 + 0.035 * wave(t, 2.6) * w, 0.86 + 0.14 * sh, 0.36, k); p.reach(-1, -0.05 - 0.035 * wave(t, 2.6, 0.3) * w, 0.86 + 0.14 * sh, 0.36, k); p.g.head.rx = 0.26 * w - 0.02 * sh; p.g.head.rz = 0.16 * sh; p.lids(1 - 0.35 * w); p.lips(0.8); }, k: 1.7, eyes: false },
  // sits with his head in his hands
  despair: { d: 0, f: (p, t) => { COMMON.sit.f(p as unknown as Folk<string>, t, 0); const b = wave(t, 0.18); p.reach(1, 0.095, 0.99, 0.30); p.reach(-1, -0.095, 0.99, 0.30); p.g.chest.rx = 0.16 + b * 0.01; p.g.head.rx = 0.20; p.g.hat.rx = 0.1; p.lids(0.5); p.lips(0.6); }, eyes: false },
  // the most beautiful ending he has ever seen. He says so every time
  happyTears: { d: 0, f: (p, t) => { const s = Math.abs(wave(t, 1.8)) * hold(t % 3, 0.1, 0.4, 2.2, 2.6); p.g.chest.rx = -0.06 + 0.06 * s; p.g.chest.y = s * 0.014; p.g.head.rx = -0.14 + 0.05 * s; p.both(0, 0.84, 0.32, 0.06); p.g.hat.y = 0.02; p.lids(0.1); p.lips(0, 0.6 + 0.6 * s); }, eyes: false },
  // both arms: ladies and gentlemen
  begin: { d: 2.4, f: (p, t) => { const k = hold(t, 0.05, 0.35, 1.8, 2.3); p.hang(); p.reach(1, 0.55, 1.06, 0.22, k); p.reach(-1, -0.55, 1.06, 0.22, k); p.g.chest.rx = -0.10 * k; p.g.head.rx = -0.12 * k; p.g.hat.y = 0.025 * k; p.wide(0.10 * k); p.lips(1 - k * 0.8, k * 0.9 * (0.6 + 0.4 * wave(t, 3))); }, k: 1.6, eyes: false },
  // a drop on the head. He looks up. The next one
  drip: { d: 0, f: (p, t) => { const u = t % 2.6, h = bump(u, 0.02, 0.30), up = hold(u, 0.5, 0.75, 1.9, 2.3); p.breathe(wave(t, 0.25)); p.hang(-0.05); p.g.head.y = -0.030 * h; p.g.head.rx = 0.10 * h - 0.32 * up; p.g.chest.rx = 0.05; p.g.hat.y = -0.01 * h; p.lids(1 - 0.92 * Math.max(h, bump(u, 1.85, 2.15))); p.lips(0.7); }, k: 1.6, eyes: false, walk: true },
  // an empty umbrella stand. He turns round to it once more
  longing: { d: 0, f: (p, t) => { const a = hold(t % 5, 0.3, 0.8, 2.4, 2.9); p.breathe(wave(t, 0.22)); p.hang(); p.g.head.ry = p.side * 0.8 * a; p.g.chest.ry = p.side * 0.25 * a; p.g.head.rx = 0.16 * a; p.g.head.rz = -p.side * 0.1 * a; p.g.hat.rz = 0.03; p.lids(0.8); p.lips(0.7); }, eyes: false },
};

// ─────────────────────────────────────────────────────────────────────────── Gama
const GAMA: Build = { h: 0.66, hips: [0, 0.03, 0], chest: [0, 0.20, 0], head: [0, 0.36, 0.03], eye: [0.150, 0.560, 0.20], mouth: [0, 0.425, 0.36], hat: [0, 0.575, 0.04], arm: [[0.330, 0.30, 0.10], 0.17, 0.18], leg: [[0.30, 0.12, -0.02], [0.31, 0.03, 0.10]], lap: [0, 0.22, 0.50], hang: 0.46, extra: [['chest', [0, 0.330, 0.24]], ['hips', [-0.56, 0, 0.16]]], walk: 'shuffle' };
export type GamaAct = 'breath' | 'ribbon' | 'water' | 'blue' | 'relief';
function gama(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(97), j = rig.id, skin = '#a98d58', dark = '#7d6439', cream = '#f1e3bd', id = g.newId(), S: Brush = { color: skin, kind: 'cloth', word: w, id };
  // a cushion somebody has sat on
  const body = spine(g.lathe([[0, 0.004], [0.25, 0.012], [0.385, 0.060], [0.430, 0.145], [0.420, 0.240], [0.375, 0.335], [0.330, 0.415], [0.265, 0.490], [0.160, 0.545], [0, 0.565]], { ...S, sides: 24, crease: 90 }).scale(1, 1, 0.86), j, 0.05, 0.20, 0.42).tint((x, y, z) => (z > 0.10 && y < 0.36 && Math.abs(x) < 0.29 ? cream : undefined));
  const s = new Skin(g, body), R = g.rnd.fork(9), ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS };
  for (let i = 0; i < 22; i++) { const a = R.range(0, Math.PI * 2), y = R.range(0.20, 0.50); if (Math.cos(a) > 0.35 && y < 0.40) continue; const k = y < 0.24 ? 0.42 : 0.42 - (y - 0.24) * 0.62; g.sphere(R.range(0.014, 0.026), { ...S, color: i % 3 ? dark : skin, seg: 7, joint: y > 0.36 ? j.head : j.chest }).move(Math.sin(a) * k, y, Math.cos(a) * k * 0.86); }
  for (const k of [1, -1]) { const E = k > 0 ? j.eyeL : j.eyeR, c: V3 = [k * 0.150, 0.552, 0.130], r = 0.076, e = g.newId(); g.sphere(r, { ...S, seg: 12, joint: j.head }).move(...c); g.sphere(1, { color: '#fff3cf', kind: 'skin', word: CH_ALWAYS, seg: 11, joint: E, id: e }).scale(r * 0.76, r * 0.66, r * 0.42).move(c[0], c[1] + r * 0.02, c[2] + r * 0.72); g.sphere(1, { ...ink, seg: 9, joint: E, id: e }).scale(r * 0.44, r * 0.26, r * 0.20).move(c[0], c[1], c[2] + r * 1.04); g.sphere(1, { ...S, color: dark, seg: 10, joint: j.head }).scale(r * 0.96, r * 0.42, r * 0.80).move(c[0], c[1] + r * 0.62, c[2] + r * 0.22); }
  { const m = 0.215, my = 0.425, line = Array.from({ length: 9 }, (_, i): V3 => { const t = i / 4 - 1; return s.at(t * m, my + (1 - t * t) * 0.004 - 0.010, 0.004).p; }); g.tube(line, 0.0088, { ...ink, sides: 4, joint: j.smile, id: g.newId() }); s.drop(0, my - 0.02, 0.075, 0.050, { ...ink, color: '#5a2526', joint: j.oh, up: 0.004, thick: 0.012, seg: 12 }); }
  // the balloon
  g.sphere(1, { color: '#f0c9a6', kind: 'skin', word: w, seg: 16, joint: j.x1, id: g.newId() }).scale(0.165, 0.118, 0.115).move(0, 0.305, 0.285).tint((_x, y) => (y > 0.355 ? '#e6b48f' : undefined));
  for (const k of [1, -1] as const) {
    const H = k > 0 ? j.handL : j.handR, L = k > 0 ? j.legL : j.legR, F2 = k > 0 ? j.footL : j.footR, x = k * 0.33, y = -0.05; sleeve(g, GAMA, j, k, (t) => 0.050 - 0.012 * t, { ...S, sides: 8 }); g.sphere(0.060, { ...S, seg: 9, joint: k > 0 ? j.armL : j.armR }).move(x, 0.30, 0.10);
    g.group(() => { g.sphere(0.040, { seg: 8 }).move(x, y, 0.10); for (const q of [-1, 0, 1]) g.sphere(0.021, { seg: 6 }).move(x + q * 0.034, y - 0.034, 0.118); }, { color: skin, kind: 'cloth', word: w, joint: H, oneId: true });
    g.sphere(1, { ...S, seg: 11, joint: L }).scale(0.105, 0.120, 0.165).move(k * 0.345, 0.125, -0.050); g.group(() => { g.sphere(1, { seg: 8 }).scale(0.055, 0.030, 0.11).move(k * 0.345, 0.028, 0.12); for (const q of [-1, 0, 1]) g.sphere(1, { seg: 7 }).scale(0.024, 0.020, 0.040).move(k * 0.345 + q * 0.046, 0.020, 0.215); }, { color: skin, kind: 'cloth', word: w, joint: F2, oneId: true });
  }
  // a leaf for a hat, stalk and all
  g.group(() => { g.lathe([[0.012, 0.058], [0.09, 0.050], [0.17, 0.028], [0.235, -0.012], [0.262, -0.055], [0.250, -0.052], [0.16, 0.012], [0, 0.036]], { sides: 18, kind: 'foliage', color: '#7fae5c' }).warp((q) => { const r = Math.hypot(q[0], q[2]), a = Math.atan2(q[0], q[2]); q[1] += Math.max(0, r - 0.12) * 0.22 * Math.sin(a * 5 + 1); }).tint((x, _y, z) => (Math.hypot(x, z) > 0.245 ? '#5f8f49' : undefined)); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2, c = Math.cos(a), q = Math.sin(a); g.rod([c * 0.02, 0.060, q * 0.02], [c * 0.215, 0.008, q * 0.215], 0.0036, { sides: 3, kind: 'foliage', color: '#cfdf9a', line: 'thin' }); } g.tube([[0, 0.045, 0], [0.004, 0.105, -0.005], [0.030, 0.155, -0.010], [0.075, 0.170, 0.0]], (t) => 0.0125 - 0.004 * t, { sides: 6, kind: 'foliage', color: '#5f8f49' }); }, { word: w, joint: j.hat, oneId: true }).rotX(-0.10).rotZ(0.10).move(0.012, 0.590, 0.045);
  // watering can: it stands beside him until he needs it
  g.group(() => { const c: V3 = [-0.56, 0, 0.16]; g.cyl(0.100, 0.085, 0.165, { sides: 14, kind: 'metal', color: '#5d86a8' }).move(...c); g.cyl(0.104, 0.104, 0.018, { sides: 14, kind: 'metal', color: '#3d5f7e' }).move(c[0], c[1] + 0.155, c[2]); g.tube([[c[0], c[1] + 0.05, c[2] + 0.08], [c[0], c[1] + 0.09, c[2] + 0.19], [c[0], c[1] + 0.20, c[2] + 0.27]], (t) => 0.024 - 0.008 * t, { sides: 7, kind: 'metal', color: '#5d86a8' }); g.cyl(0.018, 0.045, 0.040, { sides: 10, kind: 'metal', color: '#3d5f7e' }).rotX(0.6).move(c[0], c[1] + 0.195, c[2] + 0.268); g.tube([[c[0], c[1] + 0.16, c[2] - 0.08], [c[0], c[1] + 0.27, c[2] - 0.04], [c[0], c[1] + 0.27, c[2] + 0.05], [c[0], c[1] + 0.16, c[2] + 0.08]], 0.011, { sides: 6, kind: 'metal', color: '#3d5f7e' }); }, { word: w, joint: j.x2 });
  return g;
}
export class Gama extends Folk<GamaAct> {
  /** How much air is in him, 0..1. */
  wind = -0;
  /** The watering can in his right hand. */
  can = true;
  private full = -0;
  constructor(o: FolkOptions = {}) { super('gama', GAMA, (r) => gama(r, o.word).bake(), GAMA_ACTS as unknown as Clips<never, GamaAct>); this.scale = o.scale ?? 1; this.speed = 0.7; this.stride = 0.30; this.spring(12, 0.35, 'x1'); this.spring(8, 0.3, 'x2'); }
  protected override after(dt: number): void {
    super.after(dt); const b = this.body.j, c = this.can ? 1 : 0.0001; b.x2.sx = b.x2.sy = b.x2.sz = c;
      }
  protected override face(dt: number): void {
    super.face(dt); this.full += (this.wind - this.full) * (1 - Math.exp(-dt * 9)); const k = this.full, g = this.g; g.x1.sx = 1 + 0.85 * k; g.x1.sy = 1 + 1.15 * k; g.x1.sz = 1 + 1.35 * k; g.chest.sx *= 1 + 0.07 * k; g.chest.sz *= 1 + 0.07 * k;
    // the can goes where he goes, and the hand knows where the can is
    if (this.can && !this.act) { const w = this.gait; g.x2.y = 0.10 * w; g.x2.x = 0.06 * w; g.x2.rz = Math.sin(this.walked * 9) * 0.12 * w; this.reach(-1, -0.52 + 0.05 * w, 0.275 + 0.10 * w, 0.17, 1); }
  }
}
type G = Gama;
const GAMA_ACTS: Clips<G, GamaAct> = {
  // in goes the evening. All of it
  breath: { d: 2.6, end: (p) => { p.wind = 0; }, f: (p, t) => { const k = ramp(t, 0.1, 1.7), q = wave(t, 9) * 0.012 * hold(t, 1.7, 1.8, 2.4, 2.6); p.wind = k * (1 - ramp(t, 2.35, 2.6)); p.hang(0.5 * k); p.g.hips.y = 0.05 * k; p.g.hips.sy = 1 + 0.08 * k; p.g.chest.rz = q; p.g.head.rx = -0.12 * k; p.lids(1 + 0.25 * k); p.wide(0.2 * k); p.lips(1 - 0.35 * k); }, k: 1.6, eyes: false },
  // and out it comes, in one ribbon
  ribbon: { d: 2.8, begin: (p) => { p.wind = 1; }, end: (p) => { p.wind = 0; }, f: (p, t) => { const k = 1 - ramp(t, 0, 2.3), q = wave(t, 7) * 0.02 * k; p.wind = k; p.hang(0.5 * k); p.g.hips.sy = 1 + 0.08 * k - 0.10 * hold(t, 2.2, 2.4, 2.6, 2.8); p.g.chest.rz = q; p.g.head.rx = -0.08 * k + 0.10 * (1 - k); p.lids(1 - 0.5 * (1 - k)); p.lips(0, 0.7 + 0.25 * wave(t, 5.3)); }, k: 1.7, eyes: false },
  water: { d: 2.6, f: (p, t) => { const k = hold(t, 0.05, 0.4, 2.1, 2.5); const q = 0.80 * hold(t, 0.4, 0.7, 1.8, 2.1); p.hang(); p.g.x2.x = 0.20 * k; p.g.x2.y = 0.16 * k; p.g.x2.z = 0.20 * k; p.g.x2.rx = q; p.reach(-1, -0.52 + 0.20 * k, 0.275 + 0.16 * k - 0.05 * q, 0.17 + 0.20 * k + 0.20 * q, 1); p.g.chest.rx = 0.08 * k; p.g.head.rx = 0.10 * k; p.lids(0.6); p.lips(1.2); }, k: 1.4, eyes: false },
  // no air left at all, and still in the middle of the sentence
  blue: { d: 0, f: (p, t) => { const q = wave(t, 6) * 0.018; p.hang(0.3); p.g.hips.sy = 0.90; p.g.chest.rz = q; p.g.head.rx = 0.05; p.g.head.sx = 0.96; p.lids(1.1); p.wide(0.22); p.lips(0, 0.35); }, eyes: false, k: 1.4 },
  // so that is what a breath is
  relief: { d: 3.2, f: (p, t) => { const k = hold(t, 0.1, 1.2, 1.5, 2.6); p.wind = 0.45 * k; p.hang(0.2 * k); p.g.hips.y = 0.02 * k; p.g.head.rx = -0.10 * k + 0.08 * ramp(t, 2.0, 2.8); p.lids(1 - 0.85 * hold(t, 0.6, 1.1, 2.8, 3.1)); p.lips(1 - 0.0, 0); if (t > 1.6 && t < 2.6) p.lips(0, 0.5); }, end: (p) => { p.wind = 0; }, k: 1, eyes: false },
};
export { mir, type Part };
