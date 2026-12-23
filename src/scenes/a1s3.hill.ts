/**
 * The hill. A very small mountain with a very short temper: 3 metres high, two cracks for eyes, and the crater is the mouth.
 * It burns every tree that is planted near it, and then it studies the sky. Its smoke, sparks and rings are in a1s3.fx.ts.
 *
 *   const hill = ctx.actor(new Hill({ word: ctx.ch('火山') }), [0, 2.4, -6.3]);
 *   await hill.play('spit');  hill.settle('sleep');  hill.crater(v)   // where the smoke comes from
 */
import { Vector3 } from 'three';
import { CH_ALWAYS, Geo, clamp, curve, hash3, lerp, noise3, rng, type Part, type V2, type V3 } from '../kit/geo';
import { Rig } from '../core/puppet';
import { Performer, type Clip } from '../chars';

const TAU = Math.PI * 2;
const ramp = (t: number, a: number, b: number): number => { const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return x * x * (3 - 2 * x); };
const hold = (t: number, a: number, b: number, c: number, d: number): number => ramp(t, a, b) * (1 - ramp(t, c, d));
const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
const wave = (t: number, hz: number, phase = 0): number => Math.sin((t * hz + phase) * TAU);

const RIG = new Rig([
  ['base', null, [0, 0, 0]], ['mid', 'base', [0, 0.75, 0]], ['top', 'mid', [0, 1.75, 0]], ['rim', 'top', [0, 2.72, 0]],
  ['eyeL', 'mid', [0.43, 1.50, 1.24]], ['eyeR', 'mid', [-0.43, 1.50, 1.24]], ['pupL', 'eyeL', [0.43, 1.50, 1.26]], ['pupR', 'eyeR', [-0.43, 1.50, 1.26]],
  ['browL', 'mid', [0.45, 1.80, 1.16]], ['browR', 'mid', [-0.45, 1.80, 1.16]], ['grass', 'base', [0, 0.05, 0]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id;
export const HILL = { r: 2.95, h: 3.0 } as const;
/** Height of the rope round its belly. */
export const ROPE = 1.17;
/** Bamboo twigs stuck under the rope, as for wishes in July: their tips hold the two slips and the ring away from the slope. Left slip, right slip, ring. */
export const TIPS: readonly V3[] = [[-0.42, 1.36, 2.46], [0.40, 1.34, 2.46], [-1.62, 1.44, 1.94]];

// height, radius: the long line of a famous mountain, on a very small one
const LINE: readonly V2[] = [[-0.12, 3.02], [0.0, 2.95], [0.22, 2.50], [0.55, 2.10], [1.0, 1.71], [1.5, 1.36], [2.0, 1.08], [2.45, 0.90], [2.75, 0.82], [2.93, 0.79], [3.0, 0.70]];
const radius = (y: number): number => { let i = 0; while (i < LINE.length - 2 && LINE[i + 1][0] < y) i++; const a = LINE[i], b = LINE[i + 1]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]), 0, 1)); };
/** A point of the slope: a = 0 looks at the viewer. */
export function slope(a: number, y: number, up = 0): V3 {
  const k = clamp(y / HILL.h, 0, 1), rib = Math.sin(a * 7 + 0.8 + y * 0.5) * 0.045 + Math.sin(a * 13 + y * 1.7) * 0.020 + noise3(Math.sin(a) * 1.6, y * 1.1, Math.cos(a) * 1.6, 4) * 0.07;
  const r = radius(y) * (1 + rib * (1.1 - 0.6 * k)) + up, lip = y > 2.6 ? 0.07 * Math.sin(a * 5 + 1) * ramp(y, 2.6, 3) : 0;
  return [Math.sin(a) * r, y + lip, Math.cos(a) * r];
}
function bones(p: Part): void {
  const g = p.g; g.boned = true;
  for (let v = p.v0; v < p.v1; v++) { const y = g.pos[v * 3 + 1], o = v * 4, up = y > 1.25; g.bon[o] = up ? j.mid : j.base; g.bon[o + 1] = up ? j.top : j.mid; g.bon[o + 2] = Math.round(ramp(y, up ? 1.35 : 0.25, up ? 2.15 : 1.05) * 255); if (y > 2.30) { g.bon[o] = j.top; g.bon[o + 1] = j.rim; g.bon[o + 2] = Math.round(ramp(y, 2.25, 2.88) * 255); } }
}

function model(word: number): Geo {
  const g = new Geo(23), id = g.newId(), ROCK = '#8a4029', TOP = '#54201a', FOOT = '#ad6840';
  g.paint({ color: ROCK, kind: 'rock', word, line: 'bold' });
  bones(g.sheet(54, 20, (u, v) => { const p = slope(-u * TAU, -0.12 + 3.12 * Math.pow(v, 0.85)); return p; }, { closedU: true, id }).flip().shade(0.75, 1).gradient(FOOT, TOP, 'y', 0.05, 0.85));
  // the crater: a rim, a throat, and an ember that never went out
  const rim = g.sheet(30, 5, (u, v) => { const a = -u * TAU, p = slope(a, 3.0), k = 1 - v * 0.42, d = v < 0.25 ? 0 : (v - 0.25) * 0.75; return [p[0] * k, p[1] + 0.03 * Math.sin(v * 3) - d, p[2] * k]; }, { closedU: true, id, color: '#5a2a22', kind: 'stone' }).flip(); rim.tint((_x, y) => (y < 2.84 ? '#1c1114' : undefined));
  rim.paint({ joint: j.rim });
  g.sphere(1, { seg: 16, color: '#ff9e45', kind: 'emissive', word: CH_ALWAYS, joint: j.rim, line: 'thin' }).scale(0.44, 0.06, 0.44).move(0, 2.58, 0);
  // eyes: two cracks in the rock with fire behind them
  for (const s of [1, -1]) {
    const E = s > 0 ? j.eyeL : j.eyeR, P = s > 0 ? j.pupL : j.pupR, B = s > 0 ? j.browL : j.browR, x = s * 0.43, tilt = -0.52, e = g.newId();
    const plate = (rx: number, ry: number, up: number, o: Parameters<Geo['poly']>[1], sharp = 0.75) => { const pts: V3[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, c = Math.cos(a), t = Math.sin(a); pts.push([c * rx, Math.sign(t) * Math.pow(Math.abs(t), sharp) * ry * (1 - 0.28 * Math.max(0, -c * s) * Math.sign(t)), up]); } return g.poly(pts, o).rotX(tilt).rotY(s * 0.33).move(x, 1.50, 1.255); };
    plate(0.250, 0.165, 0, { color: '#2a1a1c', kind: 'ink', word: CH_ALWAYS, joint: E, id: e, line: 'bold' }); plate(0.215, 0.135, 0.016, { color: '#ffb04f', kind: 'emissive', word: CH_ALWAYS, joint: E, id: e, line: 'thin' }); plate(0.060, 0.098, 0.034, { color: '#241418', kind: 'ink', word: CH_ALWAYS, joint: P, id: e, line: 'thin' });
    // the cracks go on where the eye ends
    const c1 = [[0.64, 1.50], [0.76, 1.58], [0.83, 1.50], [0.96, 1.57]] as const, c2 = [[0.24, 1.47], [0.17, 1.55], [0.12, 1.47]] as const;
    for (const c of [c1, c2]) bones(g.tube(curve(c.map(([px, y]) => slope(s * Math.asin(px / radius(y)), y, 0.004)), 8), (t) => 0.020 * Math.sin(Math.PI * (0.15 + 0.8 * t)), { sides: 4, color: '#3a2226', kind: 'ink', word: CH_ALWAYS, id, line: 'thin' }));
    g.tube(curve([slope(s * 0.10, 1.79, 0.02), slope(s * 0.30, 1.86, 0.05), slope(s * 0.52, 1.82, 0.03), slope(s * 0.68, 1.72, 0.0)], 8), (t) => 0.085 * Math.sin(Math.PI * (0.18 + 0.72 * t)), { sides: 7, color: TOP, kind: 'rock', joint: B });
  }
  // a holy mountain wears a rope. Somebody tied it on, long ago, with great respect and one arm in front of the face
  const knot = (a: number): V3 => slope(a, ROPE + 0.05 * Math.cos(a) + 0.02 * Math.sin(a * 6), 0.045);
  for (const k of [0, 1, 2]) bones(g.tube(Array.from({ length: 74 }, (_, i): V3 => { const a = (i / 74) * TAU, t = a * 30 + (k / 3) * TAU, p = knot(a), n = Math.sin(a), c = Math.cos(a); return [p[0] + n * Math.cos(t) * 0.032, p[1] + Math.sin(t) * 0.032, p[2] + c * Math.cos(t) * 0.032]; }), 0.034, { closed: true, sides: 4, color: k ? '#dcb872' : '#cfa65e', kind: 'straw', line: 'thin', word: CH_ALWAYS, id: 201 }));
  for (const a of [-1.15, 1.02]) { const p = knot(a); bones(g.cone(0.085, 0.30, { sides: 7, color: '#dcb872', kind: 'straw', word: CH_ALWAYS, line: 'thin' }).move(p[0] * 1.05, p[1] - 0.30, p[2] * 1.05)); }
  for (const [i, t] of TIPS.entries()) {
    const a = Math.atan2(t[0], t[2]), b = slope(a, ROPE + 0.02, -0.12), twig = curve([b, [(b[0] + t[0]) / 2, 1.44, (b[2] + t[2]) / 2], [t[0], t[1] + 0.03, t[2]], [t[0] * 1.03, t[1] - 0.02, t[2] + 0.10]], 9), o = { joint: j.mid, word: CH_ALWAYS, line: 'thin' as const };
    g.tube(twig, (k) => 0.021 - 0.010 * k, { sides: 5, color: '#8a9a4c', kind: 'wood', ...o });
    for (const [k, s, l] of [[4, 1, 0.24], [5, -1, 0.21], [7, 1, 0.19], [8, -1, 0.16]] as const) { const p = twig[k], w = s * (0.5 + 0.25 * hash3(i, k, 2)); g.plate([[0, 0], [l * 0.35, 0.032], [l, 0.0], [l * 0.35, -0.026]], 0.008, { color: k % 2 ? '#6f9a55' : '#8db263', kind: 'foliage', ...o }).rotX(-1.1).rotY(-Math.PI / 2 + w).rotX(-0.25).move(p[0], p[1], p[2]); }
  }
  // brush strokes down the ribs, longest in the shade
  const r = rng(9);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, y0 = r.range(1.3, 2.75), l = r.range(0.5, 1.3); if (Math.cos(a) > 0.80 && y0 > 1.2 && y0 - l < 1.9) continue; const pts: V3[] = [0, 0.33, 0.66, 1].map((t) => slope(a + t * 0.05 * r.sign(), y0 - l * t, -0.006)); bones(g.tube(curve(pts, 7), (t) => 0.024 * Math.sin(Math.PI * (0.08 + 0.85 * t)), { sides: 3, color: '#54271f', kind: 'ink', id, line: 'thin' })); }
  // loose stones at the foot, and grass that has stopped hoping
  for (let i = 0; i < 9; i++) { const a = r.range(-1.9, 1.9), p = slope(a, 0.02, r.range(0.05, 0.4)); g.ico(r.range(0.09, 0.2), 1, { color: FOOT, kind: 'stone', joint: j.base, line: 'thin' }).scale(1.2, 0.8, 1).noise(0.03, 5, i).move(p[0], 0.05, p[2]); }
  for (let i = 0; i < 70; i++) { const a = r.range(-2.0, 2.0), y = Math.pow(r(), 1.8) * 1.0, p = slope(a, y, -0.02), h = r.range(0.16, 0.34), b = r.range(-0.5, 0.5); g.tri([p[0] - 0.022, p[1], p[2]], [p[0] + 0.022, p[1], p[2]], [p[0] + b * h * 0.6, p[1] + h, p[2] + 0.05], { double: true, color: r.pick(['#74b088', '#8fb06a', '#5f9c78']), kind: 'foliage', joint: j.grass, id: 0, sway: 0.25 }); }
  return g;
}

export type HillAct = 'stand' | 'watch' | 'spit' | 'sky' | 'hrrumpf' | 'proud' | 'burn' | 'noble' | 'yawn' | 'sleep' | 'nestle' | 'hiss' | 'moon' | 'wear' | 'huff' | 'peek' | 'dream';

export class Hill extends Performer<J, HillAct> {
  /** 1 = grass on the slopes, 0 = burnt off. */
  grass = 1;
  /** How much it smokes right now, 0..1.4. The smoke reads it. */
  smoke = 0.6;
  /** Called at the moment of the pff. */
  onSpit: (() => void) | null = null;
  private spitAt = -1; private blinkAt = 3; private winks = 0; private hopT = -1; private hops = 0;
  private readonly v = new Vector3();

  constructor(o: { word?: number } = {}) {
    super('hill', RIG, model(o.word ?? 0).bake(), 'stand');
    this.spring(13, 0.62, 'base', 'mid'); this.spring(12, 0.55, 'top'); this.spring(13, 0.5, 'rim'); this.spring(24, 0.9, 'eyeL', 'eyeR', 'pupL', 'pupR'); this.spring(20, 0.8, 'browL', 'browR'); this.spring(9, 0.5, 'grass');
  }
  /** The middle of the mouth, in the world. */
  crater(out: Vector3 = this.v): Vector3 { return this.body.point('rim', [0, 2.86, 0], out); }

  /** 0 = a crack, 1 = open, 1.3 = shocked. */
  private open(l: number, r = l): void { const a = this.g.eyeL, b = this.g.eyeR; a.sy = Math.max(0.07, l); b.sy = Math.max(0.07, r); a.sx = 1 - 0.12 * Math.max(0, 0.4 - l); b.sx = 1 - 0.12 * Math.max(0, 0.4 - r); }
  private pupils(x: number, y: number): void { const a = this.g.pupL, b = this.g.pupR; a.x = b.x = x * 0.11; a.y = b.y = y * 0.05; a.z = b.z = -y * 0.03; }
  /** 1 = furious, -1 = worried. */
  private brows(angry: number, up = 0): void { const a = this.g.browL, b = this.g.browR; a.rz = 0.42 * angry; b.rz = -0.42 * angry; a.y = b.y = 0.10 * up - 0.05 * Math.max(0, angry); }
  /** wide > 0 opens the crater, < 0 purses it. fat = the whole hill takes a deep breath. */
  private body3(tall: number, fat: number, wide = 0): void { const g = this.g; g.base.sy = 1 + tall * 0.6; g.base.sx = g.base.sz = 1 + fat; g.top.sy = 1 + tall * 0.8; g.rim.sx = g.rim.sz = 1 + wide; g.rim.sy = 1 + wide * 0.4; }

  protected readonly clips: Record<HillAct, Clip<Hill>> = {
    // In a mood. Smokes. Opens one crack now and then to see who is there.
    stand: { d: 0, f: (p, t) => { const b = wave(t, 0.26), c = t % 9.5, peek = hold(c, 6.2, 6.4, 7.8, 8.0); p.body3(b * 0.018, b * 0.010, 0.04 * b); p.open(0.10 + 0.55 * peek, 0.10); p.pupils(0.6 * peek, 0); p.brows(0.55 + 0.2 * b, 0.6 * peek); p.smoke = 0.55 + 0.15 * b; } },
    // It has noticed something.
    watch: { d: 0, f: (p, t) => { const b = wave(t, 0.4); p.body3(0.02 + b * 0.012, 0.005, -0.05); p.open(0.85); p.pupils(p.lookYaw * 1.1, -p.lookPitch * 1.4); p.brows(0.9); p.smoke = 0.35; } },
    // Swells, holds it, pff.
    spit: { d: 1.9, begin: (p) => { p.spitAt = 1.02; }, f: (p, t) => { const s = ramp(t, 0.05, 0.92) * (1 - ramp(t, 1.0, 1.07)), out = bump(t, 1.0, 1.45), sh = wave(t, 13) * hold(t, 0.55, 0.9, 0.98, 1.0); p.body3(0.05 * s - 0.13 * out, 0.10 * s - 0.02 * out, -0.42 * s + 0.40 * out); p.open(0.7 + 0.5 * s - 0.5 * out); p.pupils(p.lookYaw * 1.1, 0.2); p.brows(1.2 * s + 0.6); p.g.top.rx = -0.10 * s + 0.22 * out; p.g.top.rz = sh * 0.012; p.g.base.x = sh * 0.02; p.smoke = 0.15 + 1.0 * out; }, k: 1.6, eyes: false },
    // It was not me.
    sky: { d: 3.2, f: (p, t) => { const k = hold(t, 0.15, 0.45, 2.6, 3.0), w = 0.5 + 0.5 * wave(t, 1.9); p.g.base.ry = 0.42 * k; p.g.top.rx = -0.12 * k; p.g.top.rz = -0.07 * k; p.body3(0.03 * k * w, 0, -0.34 * k * (0.7 + 0.3 * w)); p.open(0.75 - 0.25 * bump(t, 1.4, 1.6)); p.pupils(0.75 * k, 1.0 * k); p.brows(-0.5 * k, 0.8 * k); p.smoke = 0.10 + 0.22 * k * w; }, eyes: false },
    // They really call it that!
    hrrumpf: { d: 3.4, k: 1.4, begin: (p) => { p.spitAt = 1.30; }, f: (p, t) => { const s = ramp(t, 0.05, 1.15) * (1 - ramp(t, 1.26, 1.34)), e = hold(t, 1.28, 1.36, 2.2, 2.9), sh = wave(t, 12) * hold(t, 0.6, 1.1, 1.25, 1.3); p.body3(-0.16 * s + 0.15 * e, 0.13 * s - 0.05 * e, -0.38 * s + 0.75 * e); p.open(0.5 * s + 1.15 * e); p.pupils(0, 0.4 * e); p.brows(1.0 * s - 0.2 * e, 0.8 * e); p.g.base.x = sh * 0.03; p.smoke = 0.1 + 1.6 * e; }, eyes: false },
    // Tall, because somebody has said its name.
    proud: { d: 0, f: (p, t) => { const b = wave(t, 0.30); p.body3(0.05 + 0.015 * b, -0.015, 0.06); p.open(0.52); p.pupils(0.15 * wave(t, 0.12), 0.35); p.brows(-0.15, 0.5); p.g.top.rx = -0.05; p.g.base.rz = 0.012 * wave(t, 0.15); p.smoke = 0.95; } },
    // The grass on its own slopes is burning. Hop. Hop. Hop.
    burn: { d: 2.6, k: 1.8, begin: (p) => { p.hopT = 0.05; p.hops = 4; }, end: (p) => { p.grass = 0; }, f: (p, t) => { const h = (t * 1.75) % 1, sq = bump(h, 0.0, 0.32), up = hold(t, 0.05, 0.1, 2.25, 2.5); p.body3((-0.16 * sq + 0.05) * up, (0.09 * sq - 0.02) * up, 0.25 * up); p.open(1.25 * up + 0.1); p.pupils(wave(t, 1.7), -0.6); p.brows(-1.1 * up, 0.9 * up); p.g.base.rz = 0.05 * wave(t, 0.87) * up; p.grass = 1 - ramp(t, 0.3, 2.3); p.smoke = 1.1 * up; }, eyes: false },
    // A painted landscape does not move.
    noble: { d: 2.4, f: (p, t) => { const k = hold(t, 0.1, 0.35, 2.1, 2.35); p.body3(0.04 * k, -0.02 * k, 0); p.open(0.10); p.brows(-0.25 * k, 0.4 * k); p.g.top.rx = -0.03 * k; p.smoke = 0.5 * (1 - k); }, eyes: false },
    yawn: { d: 3.0, f: (p, t) => { const k = hold(t, 0.25, 1.05, 1.75, 2.4), pre = hold(t, 0, 0.25, 0.35, 0.7), sm = Math.max(0, wave(t, 2.4)) * hold(t, 2.4, 2.5, 2.85, 2.95); p.body3(0.13 * k - 0.05 * pre, -0.035 * k + 0.02 * pre, 0.72 * k - 0.1 * sm); p.g.top.rx = 0.10 * k; p.open(0.30 * (1 - k) * (1 - ramp(t, 2.2, 2.8)) + 0.07); p.brows(-0.7 * k, 0.8 * k); p.smoke = 0.25 * (1 - k); }, eyes: false },
    // Settles like a hen.
    nestle: { d: 2.6, begin: (p) => { p.hopT = 0.15; p.hops = 1; }, f: (p, t) => { const k = ramp(t, 0.3, 1.9), w = wave(t, 2.2) * hold(t, 0.4, 0.6, 1.5, 1.9); p.body3(-0.17 * k, 0.075 * k, 0.05 * k); p.g.base.rz = 0.045 * w; p.g.base.ry = 0.10 * w; p.g.top.rz = -0.05 * w; p.open(0.35 * (1 - ramp(t, 1.0, 1.9)) + 0.07); p.brows(-0.3 * k, 0.1); p.smoke = 0.12 * (1 - k); }, eyes: false },
    sleep: { d: 0, f: (p, t) => { const c = (t % 4.6) / 4.6, inn = ramp(c, 0, 0.42) * (1 - ramp(c, 0.50, 0.95)); p.body3(-0.17 + 0.045 * inn, 0.075 + 0.020 * inn, 0.05 + 0.10 * hold(c, 0.44, 0.50, 0.60, 0.80)); p.g.top.rz = 0.035; p.open(0.07); p.brows(-0.35, 0.05 + 0.2 * inn); p.smoke = 0; }, eyes: false },
    // Water! It hisses, goes out, thinks, and lights itself again, angrier.
    hiss: { d: 3.4, k: 1.5, begin: (p) => { p.spitAt = 2.35; }, f: (p, t) => { const a = hold(t, 0.0, 0.1, 0.9, 1.4), sad = hold(t, 0.8, 1.2, 1.9, 2.1), s = ramp(t, 1.9, 2.3) * (1 - ramp(t, 2.34, 2.42)), e = hold(t, 2.34, 2.42, 2.9, 3.3), sh = wave(t, 11) * a; p.body3(-0.10 * sad - 0.06 * s + 0.10 * e, 0.05 * s, -0.30 * a - 0.25 * s + 0.5 * e); p.g.base.x = sh * 0.02; p.g.top.rz = 0.03 * sh; p.open(0.07 + 0.5 * sad + 1.0 * e); p.pupils(0, -0.4 * sad); p.brows(-0.9 * sad + 1.3 * (s + e), 0.4 * sad); p.smoke = 1.3 * a + 1.2 * e; }, eyes: false },
    // It looks up at the moon. A long breath. Almost.
    moon: { d: 3.8, f: (p, t) => { const k = hold(t, 0.2, 0.8, 2.7, 3.3), s = bump(t, 1.5, 2.8); p.g.top.rx = -0.16 * k; p.open(0.75 * k * (1 - 0.7 * ramp(t, 1.6, 2.4)) + 0.10); p.pupils(0.1, 1.0 * k); p.brows(-0.6 * k, 0.6 * k); p.body3(0.05 * k - 0.10 * s, 0.03 * s, 0.10 * s); p.smoke = 0.5 * (1 - k) + 0.2 * s; }, eyes: false },
    // Somebody has put a tree on it. It tries to see it.
    wear: { d: 2.4, f: (p, t) => { const k = hold(t, 0.1, 0.3, 2.0, 2.3); p.open(0.95 * k + 0.1); p.pupils(0.5 * wave(t, 0.8), 1.0 * k); p.brows(0.7 * k, 0.6 * k); p.g.top.rz = 0.05 * wave(t, 0.8) * k; p.body3(-0.03 * k, 0.02 * k, -0.1 * k); p.smoke = 0.2; }, eyes: false },
    huff: { d: 1.2, k: 1.5, f: (p, t) => { const s = hold(t, 0.05, 0.45, 0.5, 0.6), o = bump(t, 0.55, 0.95); p.body3(0.03 * s - 0.07 * o, 0.05 * s, -0.25 * s + 0.35 * o); p.open(0.5 * s + 0.1); p.brows(1.1); p.smoke = 0.3 + 0.9 * o; } },
    peek: { d: 2.4, f: (p, t) => { const k = hold(t, 0.2, 0.35, 1.7, 1.9); p.open(0.08 + 0.85 * k, 0.08); p.pupils(p.lookYaw * 1.2, 0.1); p.brows(0.6, 0.5 * k); p.smoke = 0.5; } },
    // asleep, and something has tickled it
    dream: { d: 2.0, f: (p, t) => { p.clips.sleep.f(p, t, 1); const k = hold(t, 0.1, 0.3, 1.4, 1.8); p.g.base.rz = 0.03 * wave(t, 2.5) * k; p.g.rim.sx = p.g.rim.sz = 1.05 - 0.25 * k; p.brows(0.4 * k - 0.35, 0.1); }, eyes: false },
  };

  protected legs(_w: number): void { /* it has never gone anywhere */ }
  protected face(dt: number): void {
    const g = this.g;
    this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 2.5 + ((++this.winks * 0.618) % 1) * 4;
    if (this.blinkAt < 0.12 && g.eyeL.sy > 0.3) g.eyeL.sy = g.eyeR.sy = 0.08;
    g.grass.sy = Math.max(0.001, this.grass); g.grass.sx = g.grass.sz = 1;
    if (this.spitAt >= 0) { this.spitAt -= dt; if (this.spitAt < 0) { this.spitAt = -1; this.onSpit?.(); } }
    if (this.hopT >= 0) { this.hopT -= dt; if (this.hopT < 0) { this.hop(this.hops > 1 ? 0.42 : 0.18); this.hopT = --this.hops > 0 ? 0.57 : -1; } }
  }
}
