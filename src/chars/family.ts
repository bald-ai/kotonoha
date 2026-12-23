/**
 * The family of the valley (I-4). When the wind came, each of them saved somebody else's word.
 *
 *   new Mother({ word })     two stones, wide as a wall. settle('dam'): her back holds up the pond. play('力') lifts it a hand higher
 *   new Father({ word })     a slab with shoulders. settle('stuck'): only the top half looks out of the field. play('plop') and he is out, one boot is not
 *   The child: stone.ts.
 */
import { Geo, mix, type V3 } from '../kit/geo';
import type { Rig } from '../core/puppet';
import { Skin, P, face, feet, mop, pebbleArm } from './clay';
import { Folk, TAU, bump, hold, ramp, wave, type Build, type FJ, type FolkOptions } from './folk';
import type { Clips } from './perform';
import { spine } from './stone';

const MUM: Build = { h: 1.55, hips: [0, 0.05, 0], chest: [0, 0.42, 0], head: [0, 0.98, 0.02], eye: [0.112, 1.225, 0.3], mouth: [0, 1.105, 0.3], hat: [0, 1.36, -0.06], arm: [[0.560, 0.830, 0.120], 0.330, 0.350], leg: [[0.27, 0.12, 0.32], [0.27, 0, 0.50]], lap: [0, 0.62, 0.78], hang: 0.34, extra: [['hat', [0, 1.52, -0.10]]], walk: 'shuffle' };
export type MotherAct = 'dam' | '力' | 'down' | 'over' | 'leapIn' | 'tub' | 'armsTo' | 'teeth';
function mother(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(101).paint({ line: 'bold' }), j = rig.id, id = g.newId(), hid = g.newId(), skin = mix(P.stone, P.plum, 0.24);
  spine(g.lathe([[0, 0], [0.50, 0], [0.70, 0.045], [0.785, 0.20], [0.770, 0.42], [0.665, 0.66], [0.500, 0.86], [0.330, 0.985], [0.16, 1.03], [0, 1.035]], { sides: 22, color: skin, kind: 'stone', word: w, id }).scale(1.04, 1, 0.80), j, 0.06, 0.42, 0.90).shade(0.7, 1);
  const head = g.lathe([[0, 0.925], [0.14, 0.93], [0.255, 0.985], [0.325, 1.085], [0.340, 1.190], [0.305, 1.305], [0.215, 1.405], [0.10, 1.455], [0, 1.465]], { sides: 20, color: skin, kind: 'stone', word: w, id: hid, joint: j.head }).scale(1.04, 1, 0.92).move(0, 0, 0.03).shade(0.8, 1);
  const s = new Skin(g, head); face(g, s, MUM, j, { rx: 0.026, ry: 0.036, m: 0.044, word: w, id: hid, cheeks: [0.205, 1.135, 0.044, 0.031], cheek: mix(P.persimmon, P.plum, 0.4) });
  // moss hair, parted in the middle, and a bun with a twig through it
  mop(g, { c: [0, 1.225, 0.0], r: [0.375, 0.285, 0.350], front: 1.345, back: 1.02, strands: 13, joint: j.hat, word: w, color: P.pine, tip: P.moss, seed: 9, fat: 0.07, part: 1.25 });
  g.ico(0.150, 2, { color: P.moss, kind: 'cloth', word: w, joint: j.x1, id: g.newId() }).noise(0.016, 8).scale(1.05, 0.86, 1).move(0, 1.575, -0.10);
  g.group(() => { g.rod([-0.26, 1.545, -0.06], [0.27, 1.625, -0.13], 0.013, { sides: 5, color: P.bark, kind: 'wood' }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, c: V3 = [0.285, 1.632, -0.125], q = (r: number, b: number): V3 => [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r, c[2] + 0.012]; g.poly([c, q(0.044, a - 0.42), q(0.060, a), q(0.044, a + 0.42)], { double: true, color: P.gofun, kind: 'paper' }); } g.sphere(0.014, { seg: 6, color: P.goldLeaf }).move(0.285, 1.632, -0.108); }, { word: w, joint: j.x1 });
  for (const k of [1, -1] as const) pebbleArm(g, MUM, j, k, 0.112, { color: skin, kind: 'stone', word: w, fist: 1.08 });
  feet(g, MUM, j, [0.185, 0.115, 0.22], { color: P.clay, kind: 'stone', word: w });
  return g;
}
export class Mother extends Folk<MotherAct> {
  /** 'dam': how heavy the water is, 0..1. */
  strain = 0.4;
  constructor(o: FolkOptions = {}) { super('mother', MUM, (r) => mother(r, o.word).bake(), MOTHER_ACTS); this.scale = o.scale ?? 1; this.spring(11, 0.9, 'hips', 'chest'); this.spring(13, 0.8, 'head'); this.spring(8, 0.3, 'x1'); this.speed = 0.9; this.stride = 0.42; this.eyeLevel = 1.2; }
}
type M = Mother;
/** Back against the wall, arms along it, feet dug in. */
const dam = (p: M | Father, t: number, k: number, arm: number, reachX: number, up = 0): void => { const q = p.strain, s = wave(t, 8.3) * 0.004 * q, h = p.m.h; p.g.hips.rx = -0.10 * k; p.g.hips.x = s; p.g.chest.rx = -0.04 * k; p.reach(1, reachX, arm + up, -0.06, k); p.reach(-1, -reachX, arm + up, -0.06, k); p.g.armL.sy = p.g.armR.sy = 1 + 0.16 * k; p.g.legL.z = p.g.legR.z = h * 0.05 * k; p.g.hips.sy = 1 - 0.03 * q * k; };
const MOTHER_ACTS: Clips<never, MotherAct> = {
  dam: { d: 0, f: (p: M, t) => { const b = wave(t, 0.24); p.breathe(b, 0.6); dam(p, t, 1, 0.90, 1.40); p.g.head.ry = 0.30 * wave(t, 0.07); p.g.head.rx = 0.05; p.lids(1 - 0.35 * p.strain); p.lips(0.9 - 0.4 * p.strain); }, k: 1.2 },
  // the wall goes up a hand. She knew it would
  力: { d: 3.0, f: (p: M, t) => { const c = hold(t, 0.2, 0.55, 0.75, 0.95), u = hold(t, 0.80, 1.15, 2.1, 2.6); p.strain = 0.4 + 0.6 * Math.max(c, u); dam(p, t, 1, 0.90 - 0.10 * c, 1.36, 0.42 * u); p.g.hips.sy = 1 - 0.10 * c + 0.12 * u; p.g.hips.sx = p.g.hips.sz = 1 + 0.05 * c - 0.03 * u; p.g.head.rx = 0.16 * c - 0.14 * u; p.g.x1.y = 0.02 * u; p.lids(1 - 0.85 * Math.max(c, u * (t < 1.7 ? 1 : 0.2))); p.lips(1 - 0.5 * c + 0.4 * u * (t > 1.7 ? 1 : 0)); }, k: 1.9, eyes: false },
  // far down there is somebody very small
  down: { d: 0, f: (p: M, t) => { const b = wave(t, 0.24); p.breathe(b, 0.6); dam(p, t, 1, 0.90, 1.40); p.g.head.rx = 0.42; p.g.head.ry = p.side * 0.25; p.g.head.rz = -p.side * 0.08; p.g.chest.rx = 0.06; p.lids(0.75); p.lips(1.1); }, eyes: false },
  // hands the wall over the way one hands over a baby
  over: { d: 4.2, f: (p: M, t) => { const o = 1 - ramp(t, 0.3, 1.1), c = ramp(t, 0.5, 1.3) * (1 - ramp(t, 2.9, 3.6)), s = hold(t, 1.5, 1.9, 2.4, 2.9), n = bump(t, 2.9, 3.4); p.hang(); dam(p, t, o, 0.90, 1.40); p.both(p.side * 0.30 * s, 0.66 + 0.04 * wave(t, 0.8), 0.80 + 0.16 * s, 0.44, c); p.g.chest.ry = p.side * 0.40 * s; p.g.head.rx = 0.24 * c; p.g.head.rz = 0.10 * c * wave(t, 0.4); p.g.chest.rx = 0.10 * s + 0.12 * n; p.lids(0.8); p.lips(1.2); }, k: 1.1, eyes: false },
  // looks at the tub. At the child. At the tub
  leapIn: { d: 3.4, begin: (p: M) => { p.hopIn(2.35, 0.75); }, f: (p: M, t) => { const a = hold(t, 0.1, 0.25, 0.6, 0.7), b = hold(t, 0.75, 0.9, 1.3, 1.4), d = hold(t, 1.45, 1.6, 1.9, 2.0), c = hold(t, 1.95, 2.15, 2.30, 2.36), u = hold(t, 2.36, 2.5, 2.75, 2.95), l = bump(t, 2.72, 3.1); p.hang(0.2 * c + 1.0 * u); p.g.head.rx = 0.34 * (a + d) + 0.06 * b; p.g.head.ry = p.side * 0.50 * b; p.g.hips.sy = 1 - 0.18 * c + 0.12 * u - 0.12 * l; p.g.hips.sx = p.g.hips.sz = 1 + 0.08 * c - 0.05 * u + 0.08 * l; p.g.legL.rx = p.g.legR.rx = 0.4 * u; p.lids(1 - 0.6 * c); p.lips(1 - u, u); p.g.hat.y = 0.05 * u; }, k: 2, eyes: false },
  // sits in the washtub, holds on to its rim, and would not be anywhere else
  tub: { d: 0, f: (p: M, t) => { const r = wave(t, 0.33); p.breathe(wave(t, 0.24)); p.g.hips.y = -0.10; p.g.hips.rz = 0.035 * r; p.g.legL.z = p.g.legR.z = -0.25; p.reach(1, 0.76, 0.62, 0.22); p.reach(-1, -0.76, 0.62, 0.22); p.g.head.rz = -0.05 * r; p.g.head.rx = 0.04; p.lids(0.95); p.lips(1.3); }, k: 1.1 },
  // as far as arms go, and a little further
  armsTo: { d: 0, f: (p: M, t) => { const b = wave(t, 0.9); p.reach(1, 0.24, 0.82, 1.4); p.reach(-1, -0.24, 0.82, 1.4); p.g.armL.sy = p.g.armR.sy = 1.32 + 0.05 * b; p.g.chest.rx = 0.36; p.g.hips.rx = 0.08; p.g.hips.y = -0.08; p.g.legL.z = p.g.legR.z = -0.25; p.g.head.rx = -0.18; p.g.handL.rz = 0.08 * b; p.g.handR.rz = -0.08 * b; p.wide(0.08); p.lips(0, 0.7); }, k: 1.4, eyes: false },
  // something between her teeth, so she only lifts her chin at it
  teeth: { d: 1.8, f: (p: M, t) => { dam(p, t, 1, 0.90, 1.40); const n = bump(t, 0.1, 0.5) + 0.8 * bump(t, 0.6, 0.95); p.g.head.rx = -0.22 * n; p.lids(1); p.lips(0.6); }, k: 1.6 },
};

const DAD: Build = { h: 1.78, hips: [0, 0.22, 0], chest: [0, 0.66, 0], head: [0, 1.14, 0], eye: [0.132, 1.400, 0.3], mouth: [0, 1.235, 0.33], hat: [0, 1.66, -0.02], arm: [[0.545, 1.080, 0.060], 0.345, 0.360], leg: [[0.205, 0.330, 0], [0.205, 0.120, 0.02]], lap: [0, 0.78, 0.60], hang: 0.16, extra: [['footL', [0.205, 0.12, 0.02]], ['head', [0, 1.49, 0.30]]], walk: 'step' };
export type FatherAct = 'stuck' | 'heave' | 'fist' | '田' | 'plop' | 'dam' | 'breathIn' | 'wavesUp' | 'boot';
function father(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(111).paint({ line: 'bold' }), j = rig.id, id = g.newId(), skin = mix(P.stoneDeep, P.sand, 0.35);
  // a slab: round corners, broad at the top
  const sq = (p: [number, number, number], e: number) => { const a = Math.atan2(p[2], p[0]), c = Math.cos(a), s = Math.sin(a), r = Math.hypot(p[0], p[2]), k = 1 / Math.pow(Math.abs(c) ** e + Math.abs(s) ** e, 1 / e); p[0] = c * r * k; p[2] = s * r * k; };
  const body = spine(g.lathe([[0, 0.25], [0.27, 0.25], [0.355, 0.30], [0.395, 0.50], [0.435, 0.80], [0.470, 1.10], [0.465, 1.36], [0.405, 1.54], [0.26, 1.645], [0, 1.665]], { sides: 24, color: skin, kind: 'stone', word: w, id }).warp((p) => sq(p, 3.4)).scale(1.06, 1, 0.66), j, 0.26, 0.66, 1.18).shade(0.72, 1).tint((x, y, z) => (z > 0.05 && y > 1.10 && y < 1.215 && Math.abs(x) < 0.24 ? mix(skin, P.pine, 0.30) : undefined));
  const s = new Skin(g, body); face(g, s, DAD, j, { rx: 0.028, ry: 0.038, m: 0.054, word: w, id, cheeks: [0.255, 1.275, 0.046, 0.030], cheek: P.persimmon });
  // two brows of moss that say everything he does not
  g.group(() => { for (const k of [1, -1]) { const y = 1.470, q = [-0.085, -0.03, 0.03, 0.085].map((d): V3 => s.at(k * 0.138 + d, y + (0.014 - Math.abs(d) * 0.18), 0.020).p); g.tube(q, (t) => 0.034 * Math.sin(0.35 + t * 2.4), { sides: 6 }); } }, { color: P.pine, kind: 'cloth', word: w, joint: j.x2, oneId: true });
  // moss cut straight across the top, like a hedge
  mop(g, { c: [0, 1.52, 0], r: [0.50, 0.250, 0.50], front: 1.600, back: 1.40, strands: 15, joint: j.hat, word: w, color: P.pine, tip: P.moss, seed: 12, fat: 0.03, part: 1.0 }).warp((p) => { sq(p, 3.4); p[1] = 1.4 + (p[1] - 1.4) * (p[1] > 1.4 ? 1 : 1); const f = Math.min(1, Math.max(0, (p[1] - 1.55) / 0.2)); p[1] = Math.min(p[1] + f * 0.10, 1.845 + 0.012 * Math.sin(p[0] * 40) * Math.cos(p[2] * 37)); const k = 1 + 0.55 * f * (1 - Math.min(1, Math.hypot(p[0], p[2]) / 0.5)); p[0] *= k; p[2] *= k; }).scale(1.06, 1, 0.68);
  for (const k of [1, -1] as const) pebbleArm(g, DAD, j, k, 0.105, { color: skin, kind: 'stone', word: w, fist: 1.16 });
  for (const k of [1, -1]) { const L = k > 0 ? j.legL : j.legR, F = k > 0 ? j.footL : j.footR, x = k * 0.205; g.sphere(1, { seg: 9, color: skin, kind: 'stone', word: w, joint: L }).scale(0.105, 0.150, 0.110).move(x, 0.24, 0); g.group(() => { g.sphere(1, { seg: 9 }).scale(0.105, 0.075, 0.170).warp((p) => { if (p[1] < -0.05) p[1] = -0.05; }).move(x, 0.05, 0.07); for (const q of [-1, 0, 1]) g.sphere(0.033, { seg: 6 }).move(x + q * 0.052, 0.035, 0.225 - Math.abs(q) * 0.016); }, { color: skin, kind: 'stone', word: w, joint: F, oneId: true });
    // straw boots. The left one stays in the mud
    g.group(() => { g.cyl(0.128, 0.140, 0.23, { sides: 10, caps: false }).move(x, 0.05, 0); g.sphere(1, { seg: 10 }).scale(0.138, 0.098, 0.225).warp((p) => { if (p[1] < -0.055) p[1] = -0.055; }).move(x, 0.056, 0.075); g.tube(Array.from({ length: 10 }, (_, i): V3 => [x + Math.sin((i / 10) * TAU) * 0.146, 0.275, Math.cos((i / 10) * TAU) * 0.146]), 0.022, { closed: true, sides: 5 }); }, { color: P.straw, kind: 'straw', word: w, joint: k > 0 ? j.x1 : F, oneId: true }); }
  return g;
}
export class Father extends Folk<FatherAct> {
  strain = 0.4;
  /** How deep he sits in the mud, metres ('stuck', 'heave'). */
  deep = 0.98;
  /** He has both boots. 'plop' leaves the left one behind. */
  boots = true;
  constructor(o: FolkOptions = {}) { super('father', DAD, (r) => father(r, o.word).bake(), FATHER_ACTS); this.scale = o.scale ?? 1; this.spring(12, 0.9, 'hips', 'chest', 'head'); this.spring(18, 0.7, 'x2'); this.spring(10, 0.4, 'hat'); this.speed = 1.1; this.stride = 0.50; this.eyeLevel = 1.35; }
  protected override face(dt: number): void { super.face(dt); const q = this.g.x1; q.sx = q.sy = q.sz = this.boots ? 1 : 0.0001; }
  /** Brows: up is surprised, down is stubborn, turn is worried. */
  brows(up: number): void { this.g.x2.y = 0.035 * up; this.g.x2.rx = -0.1 * up; }
}
type D = Father;
const sunk = (p: D, t: number, k = 1): void => { p.g.hips.y = -p.deep * k; p.g.hips.rx = 0.02 * wave(t, 0.2); };
const FATHER_ACTS: Clips<never, FatherAct> = {
  // up to the chest in his own field, elbows on the mud as if it were a table
  stuck: { d: 0, f: (p: D, t) => { const b = wave(t, 0.23); p.breathe(b); sunk(p, t); p.reach(1, 0.56, 0.98, 0.42); p.reach(-1, -0.56, 0.98, 0.42); p.g.head.rx = -0.16; p.brows(0.2 + 0.3 * wave(t, 0.09)); p.lips(0.9); } },
  // pulls at his own leg. The leg does not mind
  heave: { d: 2.2, loop: true, f: (p: D, t) => { const k = ramp(t, 0.2, 0.7) * (1 - ramp(t, 1.4, 1.7)), s = wave(t, 7) * 0.008 * k; sunk(p, t); p.g.hips.y += 0.10 * k; p.g.hips.x = s; p.both(0.02, 0.90 + 0.10 * k, 0.44, 0.24); p.g.chest.rx = 0.26 - 0.30 * k; p.g.chest.sy = 1 + 0.07 * k; p.g.head.rx = 0.10 - 0.20 * k; p.lids(1 - 0.85 * k); p.brows(-0.8 * k); p.lips(0.6); }, k: 1.6, eyes: false },
  // opens his fist: there is something in it (from 1.1 s on)
  fist: { d: 3.6, f: (p: D, t) => { const k = hold(t, 0.1, 0.5, 3.0, 3.5), o = ramp(t, 0.9, 1.15); if (p.base === 'stuck') sunk(p, t); p.hang(); if (p.base === 'stuck') p.reach(1, 0.56, 0.98, 0.42); p.reach(-1, -0.18, 1.16, 0.66, k); p.g.handR.sx = 1 + 0.14 * o * k; p.g.handR.sz = 1 + 0.10 * o * k; p.g.handR.ry += 0.9 * o * k; p.g.head.rx = 0.12 * k - 0.24 * hold(t, 1.7, 2.0, 2.7, 3.0); p.g.head.ry = -0.14 * k; p.brows(0.8 * hold(t, 1.7, 2.0, 2.7, 3.0)); p.lips(1.1); }, k: 1.3, eyes: false },
  // all this is mine: four squares
  田: { d: 2.8, f: (p: D, t) => { const k = hold(t, 0.15, 0.45, 2.1, 2.7), s = hold(t, 0.9, 1.2, 1.9, 2.2); if (p.base === 'stuck') sunk(p, t); p.hang(); p.reach(1, 1.10, 1.24, 0.32, k); p.reach(-1, -1.10, 1.24, 0.32, k); p.g.chest.rx = -0.12 * k; p.g.head.rx = -0.06 * k; p.g.head.ry = 0.55 * s * wave(t - 0.9, 0.7); p.g.chest.sx = 1 + 0.04 * k; p.brows(0.9 * k); p.lids(1 - 0.35 * k); p.lips(1.4); }, k: 1.5, eyes: false },
  // like a radish
  plop: { d: 1.7, begin: (p: D) => { p.boots = false; p.hopIn(0.30, 0.55); p.settle('stand'); }, f: (p: D, t) => { const o = ramp(t, 0.28, 0.42), u = hold(t, 0.30, 0.42, 0.7, 0.9), l = bump(t, 0.66, 1.1); sunk(p, t, 1 - o); p.hang(1.5 * u + 0.3 * l); p.g.hips.sy = 1 + 0.16 * u - 0.12 * l; p.g.hips.sx = p.g.hips.sz = 1 - 0.07 * u + 0.07 * l; p.g.legL.rx = -0.4 * u; p.g.legR.rx = 0.3 * u; p.g.hat.y = 0.05 * u; p.brows(1.2 * u); p.wide(0.25 * u); p.lips(1 - u, u * 1.2); }, k: 2.4, eyes: false },
  // back, hands, and one bare foot
  dam: { d: 0, f: (p: D, t) => { p.breathe(wave(t, 0.24), 0.6); dam(p, t, 1, 1.12, 1.18); p.g.legL.rx = 0.55; p.g.legL.rz = 0.10; p.g.footL.rx = 0.45; p.g.head.rx = 0.04; p.brows(-0.4 * p.strain); p.lids(1 - 0.3 * p.strain); p.lips(0.9 - 0.3 * p.strain); }, k: 1.2 },
  // makes himself thin so that somebody can pass
  breathIn: { d: 3.0, f: (p: D, t) => { const k = hold(t, 0.1, 0.6, 2.0, 2.3), o = bump(t, 2.3, 2.8); if (p.base === 'dam') dam(p, t, 1, 1.12, 1.18); else p.hang(); p.g.chest.sz = 1 - 0.24 * k + 0.06 * o; p.g.hips.sz = 1 - 0.20 * k; p.g.hips.sy = 1 + 0.06 * k; p.g.head.y = 0.02 * k; p.wide(0.22 * k); p.brows(0.9 * k); p.lips(0.5 * (1 - o), o * 1.1); }, k: 1.5, eyes: false },
  // up here! no, down here!
  wavesUp: { d: 2.4, f: (p: D, t) => { const k = hold(t, 0.05, 0.3, 1.9, 2.3), s = wave(t, 1.9); if (p.base === 'stuck') sunk(p, t); p.hang(); p.reach(1, 0.40 + 0.14 * s, 1.95, 0.10, k); p.reach(-1, -0.40 + 0.14 * s, 1.95, 0.10, k); p.g.head.rx = -0.26 * k; p.g.hips.rz = 0.05 * s * k; p.brows(0.8 * k); p.lips(1 - k, k * 0.9); }, k: 1.5, eyes: false },
  // stands on one leg and looks at the other foot
  boot: { d: 2.6, f: (p: D, t) => { const k = hold(t, 0.1, 0.4, 2.0, 2.5), s = wave(t, 3) * 0.1 * hold(t, 0.8, 0.9, 1.6, 1.7); p.hang(0.6 * k); p.g.legL.rx = -0.75 * k + s; p.g.hips.rz = -0.08 * k; p.g.chest.rx = 0.10 * k; p.g.head.rx = 0.34 * k; p.g.head.ry = 0.18 * k; p.brows(-0.5 * k); p.lips(0.6); }, k: 1.5, eyes: false },
};
