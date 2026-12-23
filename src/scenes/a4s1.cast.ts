/**
 * Who lives in the garden. The bear is made here; the gardener is a stone out of src/chars.
 *
 *   const bear = ctx.actor(new Bear({ word: ctx.ch('熊') }), [-12.1, 0, -2.45]);
 *   bear.settle('den' | 'hungry' | 'fan' | 'stuck' | 'munch' | 'happy');   bear.girth = 1.3;    // thin in spring, round in autumn
 */
import { Object3D } from 'three';
import type { Rig } from '../core/puppet';
import { curve, Geo, type V3 } from '../kit/geo';
import { face, mir, mitten, Skin, sleeve } from '../chars/clay';
import { Folk, type Build, type FJ, type FolkOptions } from '../chars/folk';
import { bump, hold, ramp, wave, type Clips } from '../chars/perform';
import { spine } from '../chars/stone';

const FUR = '#8a5a3c', PALE = '#c79a6c', CREAM = '#f3e3c2', SOLE = '#6b4431';
const BEAR: Build = {
  h: 1.72, hips: [0, 0.30, 0], chest: [0, 0.66, 0], head: [0, 1.10, 0.04], eye: [0.135, 1.385, 0.3], mouth: [0, 1.185, 0.5], hat: [0, 1.66, 0], arm: [[0.355, 0.93, 0.10], 0.32, 0.33], leg: [[0.24, 0.26, 0.10], [0.24, 0.10, 0.16]], lap: [0, 0.60, 0.62], hang: 0.30,
  extra: [['head', [0.27, 1.60, 0]], ['head', [-0.27, 1.60, 0]], ['hips', [0, 0.32, -0.46]]], walk: 'step',
};
function bearGeometry(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(71), j = rig.id, id = g.newId(), fur = { color: FUR, kind: 'cloth' as const, word: w };
  // a pear with a light belly
  const body = spine(g.lathe([[0, 0.05], [0.24, 0.06], [0.42, 0.16], [0.52, 0.36], [0.525, 0.58], [0.46, 0.80], [0.36, 0.98], [0.26, 1.10], [0, 1.14]], { sides: 24, ...fur, id }).scale(1, 1, 0.94), j, 0.16, 0.62, 1.06).shade(0.62, 1), sb = new Skin(g, body);
  spine(sb.drop(0, 0.44, 0.33, 0.35, { color: PALE, kind: 'cloth', word: w, id, up: -0.004, thick: 0.03, seg: 16 }), j, 0.16, 0.62, 1.06);
  // the moon on his chest: every bear of these mountains has one
  spine(g.sheet(12, 2, (u, v) => { const a = -1.25 + u * 2.5, k = Math.sin(Math.PI * u) * 0.052 + 0.004, r = 0.235 + (v - 0.5) * 2 * k; return sb.at(Math.sin(a) * r, 1.00 - Math.cos(a) * r * 0.74, 0.012).p; }, { color: CREAM, kind: 'cloth', word: w, id, double: true }), j, 0.16, 0.62, 1.06);
  // head, muzzle, ears
  const head = g.lathe([[0, 1.04], [0.17, 1.055], [0.31, 1.15], [0.375, 1.30], [0.365, 1.44], [0.28, 1.57], [0.15, 1.645], [0, 1.665]], { sides: 22, ...fur, id, joint: j.head }).scale(1.04, 1, 0.92).move(0, 0, 0.03).shade(0.72, 1), sh = new Skin(g, head);
  const snout = g.sphere(1, { seg: 14, color: CREAM, kind: 'cloth', word: w, id, joint: j.head }).scale(0.175, 0.128, 0.19).move(0, 1.215, 0.34), sn = new Skin(g, snout);
  sn.drop(0, 1.285, 0.060, 0.040, { color: '#241f26', kind: 'ink', word: 63, joint: j.head, up: 0.012 });
  for (const s of [1, -1] as const) { const e = s > 0 ? j.x1 : j.x2; g.group(() => { g.sphere(0.125, { seg: 12, ...fur }).scale(1, 1, 0.5); g.sphere(0.075, { seg: 10, color: PALE, kind: 'cloth', word: w }).scale(1, 1, 0.4).move(0, -0.005, 0.045); }, { joint: e, oneId: true }).move(s * 0.27, 1.62, 0.02); }
  for (const s of [1, -1]) sh.drop(s * 0.135, 1.385, 0.078, 0.092, { color: '#b07a4e', kind: 'cloth', word: w, joint: j.head, id, up: -0.004, thick: 0.012, seg: 14 }); // lighter skin round the eyes, so that they can be read
  face(g, sh, { ...BEAR, mouth: [0, 1.10, 0.4] }, j, { rx: 0.040, ry: 0.054, word: w, id, cheeks: [0.250, 1.255, 0.058, 0.040], cheek: '#d9805a' });
  { const m: V3[] = [-1, -0.5, 0, 0.5, 1].map((t): V3 => { const p = sn.at(t * 0.062, 1.165 + Math.abs(t) * 0.022, 0.006).p; return p; }), e = g.newId(); g.tube(m, 0.010, { color: '#241f26', kind: 'ink', word: 63, id: e, sides: 4, joint: j.smile }); sn.drop(0, 1.160, 0.045, 0.055, { color: '#5a2a26', kind: 'ink', word: 63, id: e, joint: j.oh, up: 0.004, thick: 0.02 }); }
  // arms and legs
  for (const s of [1, -1] as const) {
    sleeve(g, BEAR, j, s, (t) => (0.142 - 0.035 * t) * Math.min(1, Math.sqrt(Math.max(0.02, t * 9 + 0.12))), { ...fur, sides: 12, id: g.newId() }); mitten(g, BEAR, j, s, 0.135, { ...fur, color: SOLE });
    const L = s > 0 ? j.legL : j.legR, F = s > 0 ? j.footL : j.footR, x = s * 0.24;
    g.tube(curve([[x, 0.34, 0.02], [x, 0.24, 0.10], [x, 0.10, 0.15]], 6), (t) => 0.17 - 0.03 * t, { sides: 12, ...fur, joint: L });
    g.group(() => { g.sphere(1, { seg: 12, ...fur }).scale(0.135, 0.105, 0.19).move(x, 0.10, 0.24); g.sphere(1, { seg: 10, color: PALE, kind: 'cloth', word: w }).scale(0.075, 0.062, 0.02).move(x, 0.115, 0.425); for (const q of [-1, 0, 1]) g.sphere(0.022, { seg: 6, color: PALE, kind: 'cloth', word: w }).move(x + q * 0.055, 0.190, 0.395); }, { joint: F, oneId: true });
  }
  g.sphere(0.10, { seg: 10, ...fur, joint: j.x3 }).move(0, 0.34, -0.50);
  void mir; return g;
}
export type BearAct = 'den' | 'hungry' | 'fan' | 'stuck' | 'munch' | 'happy' | 'sunsleep' | 'up' | 'sniff' | 'wriggle' | 'toe' | 'roll';
type B = Bear;
/** Sits on the ground with his legs out in front of him. */
const seated = (p: B, b: number): void => { const g = p.g, w = p.girth; g.hips.y = -0.05; g.legL.rx = g.legR.rx = -0.80; g.legL.rz = 0.22; g.legR.rz = -0.22; g.legL.z = g.legR.z = 0.20 + (w - 1) * 0.5; g.legL.x = 0.06 + (w - 1) * 0.2; g.legR.x = -g.legL.x; g.legL.y = g.legR.y = -0.05; g.footL.rx = g.footR.rx = 0.10; g.chest.sx = w * (1 + b * 0.010); g.chest.sz = w * (1 + b * 0.014); g.chest.sy = 1 + (w - 1) * 0.10 + b * 0.008; g.head.sx = g.head.sz = 1 / Math.sqrt(w); g.head.sy = 1; };
/** Poses that other acts start from. */
const POSE = { den: (p: B, t: number): void => ACTS.den.f(p as never, t, 0), stuck: (p: B, t: number): void => ACTS.stuck.f(p as never, t, 0), fan: (p: B, t: number): void => ACTS.fan.f(p as never, t, 0) };
const ACTS: Clips<never, BearAct> = {
  // winter: a heap of fur with its chin on its paws
  den: { d: 0, f: (p: B, t) => { const b = wave(t, 0.16), g = p.g; g.hips.rx = 1.28; g.hips.y = 0.16; g.hips.z = -0.55; g.chest.sx = 1.10 + b * 0.02; g.chest.sz = 1.02 + b * 0.05; g.chest.rx = 0.10; g.head.rx = -1.22 + b * 0.012; g.head.rz = 0.10; g.head.y = 0.02; g.armL.rx = g.armR.rx = -2.75; g.armL.rz = -0.12; g.armR.rz = 0.12; g.handL.rx = g.handR.rx = -0.35; g.legL.rx = g.legR.rx = -1.35; g.legL.rz = 0.5; g.legR.rz = -0.5; g.x1.rx = g.x2.rx = 0.2 + b * 0.05; p.lids(0); p.lips(b > 0.35 ? 0 : 1, b > 0.35 ? 0.45 + b * 0.5 : 0); }, eyes: false },
  // spring: thin, an empty bowl, and the belly says what he thinks about it
  hungry: { d: 5.6, loop: true, f: (p: B, t) => { const b = wave(t, 0.3), g = p.g, k = hold(t, 3.2, 3.5, 4.7, 5.1), q = wave(t, 5.5) * k; seated(p, b); g.chest.rx = 0.12 + 0.05 * k; p.both(0, 0.50, 0.62, 0.30); g.chest.sx += 0.03 * q; g.head.rx = 0.12 + 0.24 * k; g.head.rz = 0.10 * Math.sin(t * 1.1); p.lids(0.85 - 0.35 * k); p.lips(0.5 * (1 - k), 0.35 * k); g.x1.rz = 0.25; g.x2.rz = -0.25; }, eyes: false },
  // summer: flat on his back, one paw is the fan
  fan: { d: 0, f: (p: B, t) => { const b = wave(t, 0.22), g = p.g, f = wave(t, 1.35); g.hips.rx = -1.42; g.hips.y = 0.24; g.chest.sx = p.girth * (1 + b * 0.02); g.chest.sz = p.girth * (1 + b * 0.05); g.head.rx = 0.22; g.head.ry = -0.95; g.legL.rx = -0.85; g.legR.rx = -0.55; g.legL.rz = 0.35; g.legR.rz = -0.45; g.footL.rx = 0.3; p.reach(1, 0.40, 1.34, 0.42); g.armL.rz += f * 0.30; g.handL.rz = f * 0.55; g.armR.rz = -1.5; g.armR.rx = -0.4; p.lids(0.35); p.lips(0, 0.55 + 0.15 * wave(t, 0.9)); }, eyes: false },
  // autumn: as round as a ball, and exactly as wide as the hole
  stuck: { d: 6.2, loop: true, f: (p: B, t) => { const b = wave(t, 0.26), g = p.g, k = hold(t, 3.4, 3.7, 4.7, 5.0), s = wave(t, 7) * k; seated(p, b); g.hips.rz = s * 0.05; g.hips.x = s * 0.02; g.chest.sx *= 1 - 0.05 * k; g.chest.sy *= 1 + 0.06 * k; p.reach(1, 0.50 - 0.16 * k, 0.62 + 0.03 * b - 0.34 * k, 0.62 - 0.05 * k); p.reach(-1, -0.50 + 0.16 * k, 0.62 + 0.03 * b - 0.34 * k, 0.62 - 0.05 * k); g.head.rx = -0.05 + 0.14 * k; g.head.rz = s * 0.05; p.lids(k > 0.3 ? 0.12 : 0.8); p.lips(1 - k, k * 0.7); }, eyes: false },
  // breakfast
  munch: { d: 1.5, loop: true, f: (p: B, t) => { const g = p.g, k = hold(t, 0.1, 0.35, 0.6, 0.85), m = Math.abs(wave(t, 2.6)) * hold(t, 0.7, 0.8, 1.35, 1.5); seated(p, 0); g.chest.rx = 0.10 + 0.22 * k; p.both(0, 0.72, 0.80, 0.78); g.head.rx = 0.05 + 0.26 * k; g.head.sy = 1 - 0.05 * m; p.lids(k > 0.4 ? 0.1 : 0.9); p.lips(m > 0.3 ? 0.3 : 1, k * 1.1 + m * 0.4); g.x1.rx = g.x2.rx = m * 0.15; }, k: 1.5, eyes: false },
  // the best day of the year
  happy: { d: 0, f: (p: B, t) => { const b = wave(t, 0.24), g = p.g, q = wave(t, 1.1) * hold(t % 5.2, 0.4, 0.8, 2.6, 3.0); seated(p, b); p.reach(1, 0.32 + 0.05 * q, 0.52 + 0.10 * q, 0.66); p.reach(-1, -0.34, 0.50, 0.64); g.hips.rz = wave(t, 0.24) * 0.03; g.head.rz = wave(t, 0.24, 0.1) * 0.07; g.head.rx = -0.06; p.lids(0.12); p.lips(1.5); g.footL.rz = wave(t, 0.48) * 0.12; g.footR.rz = wave(t, 0.48, 0.3) * 0.12; }, eyes: false },
  sunsleep: { d: 0, f: (p: B, t) => { const b = wave(t, 0.16), g = p.g; seated(p, b); g.chest.rx = 0.20 + b * 0.02; g.head.rx = 0.42 + b * 0.06; g.head.rz = 0.16; p.reach(1, 0.24, 0.46, 0.62); p.reach(-1, -0.24, 0.46, 0.62); p.lids(0); p.lips(b > 0.3 ? 0 : 0.8, b > 0.3 ? 0.4 + b * 0.4 : 0); }, eyes: false },
  // wakes up: one eye, the other, a stretch that shakes the snow off
  up: { d: 3.4, f: (p: B, t) => { const g = p.g, k = ramp(t, 0.8, 1.6), s = hold(t, 1.7, 2.1, 2.7, 3.1); POSE.den(p, 0); const j = 1 - k; g.hips.rx *= j; g.hips.y = 0.16 * j - 0.05 * k; g.hips.z *= j; g.head.rx = g.head.rx * j - 0.25 * s; g.chest.rx = 0.10 * j - 0.16 * s; g.legL.rx = -1.35 * j - 0.95 * k; g.legR.rx = g.legL.rx; if (k > 0.5) { p.reach(1, 0.62, 1.45, 0.20, s); p.reach(-1, -0.62, 1.45, 0.20, s); if (s < 0.05) p.both(0, 0.5, 0.6, 0.4); } p.lids(t > 0.35 ? 0.8 : 0, t > 0.7 ? 0.8 : 0); if (s > 0.2) p.lids(0.09); p.lips(1 - s, s * 1.4); }, k: 1.2, eyes: false },
  // there is something at his nose
  sniff: { d: 2.2, f: (p: B, t) => { const g = p.g, n = Math.abs(wave(t, 3.2)) * hold(t, 0.1, 0.3, 1.2, 1.4), w = hold(t, 1.4, 1.5, 2.0, 2.2); seated(p, 0); g.chest.rx = 0.20 - 0.24 * w; g.head.rx = 0.22 - 0.06 * n - 0.20 * w; p.both(0, 0.5, 0.66, 0.5); p.wide(0.35 * w); p.lids(1 + 0.3 * w); p.lips(1 - w, w); g.x1.rz = -0.2 * w; g.x2.rz = 0.2 * w; }, k: 1.7, eyes: false },
  wriggle: { d: 1.8, f: (p: B, t) => { const g = p.g, s = wave(t, 6) * hold(t, 0.1, 0.3, 1.2, 1.5); POSE.stuck(p, 1); g.hips.rz = s * 0.12; g.head.rz = -s * 0.10; p.lids(0.1); p.lips(0, 0.8); }, k: 1.6, eyes: false },
  // too hot for breakfast: pushes it away with one toe
  toe: { d: 2.6, f: (p: B, t) => { const g = p.g, k = hold(t, 0.5, 0.9, 1.3, 1.9); POSE.fan(p, t); g.legL.rx = -0.85 - 0.5 * k; g.footL.rx = 0.3 + 0.5 * k; }, eyes: false },
  // on all fours, both paws on the thing in front of him
  roll: { d: 0, f: (p: B, t) => { const g = p.g; g.chest.rx = 0.42; g.head.rx = -0.30; p.reach(1, 0.34, 0.86 + 0.05 * wave(t, 1.6), 0.80); p.reach(-1, -0.34, 0.86 - 0.05 * wave(t, 1.6), 0.80); p.lids(0.9); p.lips(1.4); }, walk: true, eyes: false },
};
export class Bear extends Folk<BearAct> {
  /** 0.84 thin .. 1.32 as round as a ball. */
  girth = 1;
  /** Things in his paws. */
  readonly bowl = new Object3D();
  constructor(o: FolkOptions = {}) {
    super('bear', BEAR, (r) => bearGeometry(r, o.word).bake(), ACTS);
    this.scale = o.scale ?? 1.12; this.speed = 1.15; this.stride = 0.42; this.curious = 0.5;
    this.spring(7, 0.9, 'hips', 'chest'); this.spring(8, 0.8, 'head'); this.spring(13, 0.45, 'x1', 'x2'); this.spring(9, 0.7, 'x3');
  }
}
