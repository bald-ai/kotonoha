/**
 * Beru, stationmaster of the lantern people: a bell with buttons, a lamp for a head, a watch as big as that head. A hundred years on time.
 * Built on the villagers' skeleton (src/chars/folk.ts), so he knows every common act. His own: hush (cap up, something is fed to the flame),
 * tock (taps with the wheel hammer), flicker.
 *
 *   const beru = ctx.actor(new Beru({ word }), at, yaw);   beru.settle('sit');   beru.flame = 1;     // 0 low .. 1 a chimney fire
 */
import { Geo, TAU, curve, type V3 } from '../kit/geo';
import type { Rig } from '../core/puppet';
import { P, Skin, face, mitten, sleeve, SUMI } from './clay';
import { Folk, bump, hold, ramp, wave, type Build, type FJ, type FolkOptions } from './folk';
import type { Clips } from './perform';
import { CH_ALWAYS } from '../kit/geo';

const BERU: Build = {
  h: 1.55, hips: [0, 0.17, 0], chest: [0, 0.52, 0], head: [0, 0.985, 0], eye: [0.070, 1.225, 0.18], mouth: [0, 1.118, 0.18], hat: [0, 1.385, 0], arm: [[0.205, 0.880, 0.015], 0.225, 0.225],
  leg: [[0.115, 0.17, 0.03], [0.115, 0.03, 0.05]], lap: [0, 0.62, 0.36], hang: 0.30, extra: [['head', [0, 1.40, 0]], ['chest', [0, 0.70, 0.27]], ['handR', [-0.205, 0.40, 0.05]]], walk: 'shuffle',
};
export type BeruAct = 'feed' | 'tock' | 'proudly' | 'iced' | 'tally';

function model(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(61), j = rig.id, NAVY = P.azurite, DARK = P.indigo, GOLD = P.goldLeaf;
  // ── the coat: a bell, lip and all
  g.group(() => {
    const coat = g.lathe([[0, 0.115], [0.30, 0.115], [0.375, 0.128], [0.392, 0.165], [0.372, 0.205], [0.342, 0.27], [0.300, 0.40], [0.268, 0.56], [0.250, 0.72], [0.232, 0.84], [0.185, 0.925], [0.112, 0.965], [0, 0.972]], { sides: 26, color: NAVY, kind: 'cloth', word: w, crease: 36 });
    coat.tint((_x, y) => (y < 0.196 ? DARK : undefined)).shade(0.72, 1); const { pos, bon } = g; g.boned = true;
    for (let v = coat.v0; v < coat.v1; v++) { const y = pos[v * 3 + 1], k = Math.min(1, Math.max(0, (y - 0.30) / 0.34)), o = v * 4; bon[o] = j.hips; bon[o + 1] = j.chest; bon[o + 2] = Math.round(255 * k * k * (3 - 2 * k)); }
    for (const [y, r] of [[0.222, 0.368], [0.250, 0.354]] as const) g.tube(Array.from({ length: 26 }, (_, i): V3 => { const a = (i / 26) * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.0075, { closed: true, sides: 4, color: GOLD, kind: 'metal', word: w, joint: j.hips });
  });
  const R = (y: number) => 0.250 + (0.72 - y) * 0.105;                                   // front of the coat at height y
  for (const y of [0.48, 0.60, 0.72, 0.84]) for (const s of [1, -1]) g.sphere(0.0165, { seg: 7, color: GOLD, kind: 'metal', word: w, joint: j.chest }).scale(1, 1, 0.6).move(s * (0.075 + (y - 0.48) * 0.035), y, R(y) * 0.965 - (y > 0.8 ? 0.012 : 0));
  g.tube([0.30, 0.42, 0.55, 0.68, 0.80, 0.90].map((y): V3 => [0.012, y, R(y) + (y < 0.42 ? 0.018 : 0) + 0.002 - (y > 0.85 ? 0.03 : 0)]), 0.0055, { sides: 4, color: DARK, kind: 'cloth', word: w, joint: j.chest });
  g.lathe([[0.118, 0.935], [0.128, 0.945], [0.124, 1.000], [0.110, 1.004]], { sides: 18, color: GOLD, kind: 'cloth', word: w, joint: j.chest });      // stand-up collar
  for (const s of [1, -1]) g.group(() => { g.box(0.105, 0.022, 0.082, { bevel: 0.008 }).rotZ(-s * 0.30).move(s * 0.185, 0.905, 0.01); for (let i = 0; i < 5; i++) g.rod([s * (0.222 + 0.008 * i), 0.895 - i * 0.004, -0.028 + i * 0.019], [s * (0.232 + 0.008 * i), 0.855 - i * 0.004, -0.028 + i * 0.019], 0.0055, { sides: 4 }); }, { color: GOLD, kind: 'metal', word: w, joint: j.chest, line: 'thin' });
  // ── legs, polished boots
  for (const s of [1, -1]) {
    const L = s > 0 ? j.legL : j.legR, F = s > 0 ? j.footL : j.footR, x = s * 0.115;
    g.cyl(0.058, 0.064, 0.16, { sides: 9, color: DARK, kind: 'cloth', word: w, joint: L }).move(x, 0.055, 0.03);
    g.group(() => { g.cyl(0.066, 0.070, 0.055, { sides: 10 }).move(x, 0.030, 0.035); g.sphere(0.066, { seg: 10 }).scale(1.02, 0.66, 1.55).warp((p) => { if (p[1] < -0.026) p[1] = -0.026; }).move(x, 0.026, 0.072); }, { color: '#2a2430', word: w, joint: F, oneId: true });
  }
  // ── arms, white gloves
  for (const s of [1, -1] as const) {
    sleeve(g, BERU, j, s, (t) => 0.066 - 0.008 * t + 0.012 * Math.sin(t * 5), { color: NAVY, kind: 'cloth', word: w, sides: 9 });
    const y = 0.880 - 0.45; g.tube(Array.from({ length: 12 }, (_, i): V3 => { const a = (i / 12) * TAU; return [s * 0.205 + Math.cos(a) * 0.063, y + 0.055, 0.015 + Math.sin(a) * 0.063]; }), 0.009, { closed: true, sides: 4, color: GOLD, kind: 'metal', word: w, joint: s > 0 ? j.handL : j.handR });
    mitten(g, BERU, j, s, 0.060, { color: P.gofun, kind: 'cloth', word: w });
  }
  // ── the head: a paper lantern with ribs. Whatever he means shows on it
  const id = g.newId(), H0 = 1.022, H1 = 1.392;
  const lamp = g.lathe([[0, H0], [0.118, H0], [0.158, H0 + 0.03], [0.186, H0 + 0.095], [0.194, H0 + 0.185], [0.186, H0 + 0.275], [0.158, H0 + 0.340], [0.118, H1], [0, H1]], { sides: 26, color: '#ffe0a0', kind: 'emissive', word: w, joint: j.head, id, crease: 60 }).tint((_x, y) => (Math.abs(y - 1.2) > 0.13 ? '#ffd083' : undefined));
  for (let i = 0; i < 7; i++) { const y = H0 + 0.035 + i * 0.050, t = (y - H0) / (H1 - H0), r = 0.1945 * Math.sqrt(1 - ((t - 0.5) * 1.62) ** 2 * 0.62) + 0.0012; g.tube(Array.from({ length: 24 }, (_, k): V3 => { const a = (k / 24) * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.0022, { closed: true, sides: 3, color: '#c98f45', kind: 'paper', word: w, joint: j.head, id, line: 'thin' }); }
  for (const [y, h] of [[H0 - 0.030, 0.036], [H1 - 0.006, 0.034]] as const) g.cyl(0.126, 0.126, h, { sides: 22, bevel: 0.007, color: '#33262b', kind: 'wood', word: w, joint: j.head }).move(0, y, 0);
  const s = new Skin(g, lamp); face(g, s, BERU, j, { rx: 0.0185, ry: 0.0265, m: 0.026, word: w, id, curve: 0.4, cheeks: [0.118, 1.150, 0.026, 0.017], cheek: '#ef9a4c' });
  // moustache: two strokes of a wide brush, ends turned up. Eyebrows like roofs
  const on = (x: number, y: number, up: number): V3 => s.at(x, y, up).p;
  for (const k of [1, -1]) {
    g.tube(curve([on(k * 0.006, 1.160, 0.006), on(k * 0.045, 1.166, 0.010), on(k * 0.088, 1.146, 0.010), on(k * 0.122, 1.158, 0.012), on(k * 0.133, 1.186, 0.016)], 10), (t) => 0.0145 * Math.sin(Math.min(1, t * 1.35 + 0.22) * Math.PI * 0.62) * (1 - t * 0.72) + 0.0025, { sides: 6, color: SUMI, kind: 'ink', word: CH_ALWAYS, joint: j.head, id });
    g.tube([on(k * 0.045, 1.276, 0.006), on(k * 0.075, 1.289, 0.007), on(k * 0.105, 1.274, 0.006)], (t) => 0.0068 * (1 - 0.6 * Math.abs(t - 0.4)), { sides: 5, color: SUMI, kind: 'ink', word: CH_ALWAYS, joint: j.head, id });
  }
  // the flame, asleep under the cap
  for (const [x, z, h, r, c] of [[0, 0, 0.30, 0.070, '#ff9d3c'], [0.02, 0.03, 0.20, 0.044, '#ffd06a']] as const) g.lathe([[0, 0], [r * 0.8, h * 0.12], [r, h * 0.30], [r * 0.62, h * 0.62], [r * 0.2, h * 0.88], [0, h]], { sides: 9, color: c, kind: 'emissive', word: CH_ALWAYS, joint: j.x1, crease: 70 }).move(x, 1.375, z);
  // ── the cap
  g.group(() => {
    g.lathe([[0.165, 1.392], [0.172, 1.396], [0.176, 1.452], [0.206, 1.486], [0.206, 1.506], [0.165, 1.530], [0, 1.540]], { sides: 26, color: DARK, crease: 34 });
    g.cyl(0.178, 0.180, 0.040, { sides: 26, caps: false, color: GOLD, kind: 'metal' }).move(0, 1.408, 0);
    g.sheet(12, 2, (u, v) => { const a = (u - 0.5) * 2.1, r = 0.170 + v * 0.085 * Math.cos(a * 0.75); return [Math.sin(a) * r, 1.400 - v * 0.030 - 0.02 * v * Math.cos(a), Math.cos(a) * r + 0.004]; }, { double: true, color: '#241d26', kind: 'metal' });
    g.sphere(0.021, { seg: 8, color: GOLD, kind: 'metal' }).scale(1, 1, 0.5).move(0, 1.476, 0.196);
  }, { kind: 'cloth', word: w, joint: j.hat }).rotX(-0.03);
  // ── the watch, as big as his head, on a chain
  g.group(() => {
    g.lathe([[0, 0], [0.148, 0], [0.160, 0.012], [0.160, 0.030], [0.148, 0.040], [0.138, 0.034], [0.136, 0.030], [0, 0.030]], { sides: 26, crease: 32 }).rotX(Math.PI / 2);
    g.cyl(0.135, 0.135, 0.004, { sides: 24, color: P.gofun, kind: 'paper' }).rotX(Math.PI / 2).move(0, 0, 0.031);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = i % 3 ? 0.010 : 0.020; g.rod([Math.sin(a) * 0.120, Math.cos(a) * 0.120, 0.037], [Math.sin(a) * (0.120 - q), Math.cos(a) * (0.120 - q), 0.037], 0.0032, { sides: 4, color: SUMI, kind: 'ink' }); }
    g.rod([0, 0, 0.040], [-0.045, 0.052, 0.040], 0.0052, { sides: 4, color: SUMI, kind: 'ink' }); g.rod([0, 0, 0.041], [0.022, 0.094, 0.041], 0.0038, { sides: 4, color: SUMI, kind: 'ink' });
    g.cyl(0.018, 0.018, 0.03, { sides: 7 }).move(0, 0.158, 0.02); g.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 9) * TAU; return [Math.sin(a) * 0.022, 0.206 + Math.cos(a) * 0.022, 0.02]; }), 0.005, { closed: true, sides: 4 });
  }, { color: GOLD, kind: 'metal', word: w, joint: j.x2 }).move(0, 0.500, 0.300);
  g.tube(curve([[0.03, 0.905, 0.205], [0.012, 0.82, 0.268], [0, 0.735, 0.312]], 6), 0.0055, { sides: 4, color: GOLD, kind: 'metal', word: w, joint: j.chest });
  // ── the wheel hammer: a long thin handle, a small head
  g.group(() => { g.rod([-0.205, 0.405, -0.10], [-0.205, 0.405, 0.42], 0.0115, { sides: 6, color: P.wood, kind: 'wood' }); g.cyl(0.030, 0.030, 0.125, { sides: 8, bevel: 0.007, color: '#6b6f7c', kind: 'metal' }).move(-0.205, 0.345, 0.405); }, { word: w, joint: j.x3 });
  return g;
}

const HIDE = 0.0001;
export class Beru extends Folk<BeruAct> {
  /** 0 = burning low under the cap .. 1 = a chimney fire. */
  flame = -0;
  /** The hammer is in his hand. */
  hammer = false;
  constructor(o: FolkOptions = {}) {
    super('beru', BERU, (r) => model(r, o.word).bake(), ACTS);
    this.scale = o.scale ?? 1; this.speed = 0.9; this.stride = 0.34; this.spring(12, 0.8, 'head'); this.spring(7, 0.3, 'x2'); this.spring(16, 0.6, 'x1'); this.spring(16, 0.7, 'hat'); this.curious = 0.6;
  }
  protected override face(dt: number): void {
    super.face(dt);
    const f = this.g.x1, k = Math.max(HIDE, this.flame), t = this.t; f.sx = f.sz = k * (1 + 0.10 * wave(t, 6.1)); f.sy = k * (1.25 + 0.25 * wave(t, 4.3) * wave(t, 7.7));
    const h = this.g.x3; h.sx = h.sy = h.sz = this.hammer ? 1 : HIDE;
  }
}
type B = Beru;
const ACTS: Clips<never, BeruAct> = {
  // lifts his cap, feeds a piece of paper to his own head (at 1.35 s), and closes the lid on it
  feed: { d: 3.4, f: (p: B, t) => { const k = hold(t, 0.15, 0.6, 2.5, 3.1), d = ramp(t, 1.0, 1.35), up = hold(t, 0.35, 0.75, 2.45, 2.8), [x, y, z] = p.m.lap; p.hang(); p.reach(1, 0.24, 1.46, 0.02, k); p.g.hat.y = 0.17 * up; p.g.hat.x = 0.13 * up; p.g.hat.rz = -0.55 * up; p.reach(-1, x - 0.06 - 0.02 * d, y + 0.40 + 0.52 * ramp(t, 0.5, 0.95) - 0.14 * d, z * (1 - ramp(t, 0.5, 0.95)) + 0.10 * (1 - d), k * (1 - ramp(t, 1.5, 2.1))); p.flame = 0.35 * up + 1.05 * bump(t, 1.35, 2.3); p.g.head.rx = -0.10 * bump(t, 1.35, 2.0); p.lids(1 - 0.8 * bump(t, 1.35, 1.7) + 0.2 * hold(t, 1.7, 1.8, 2.3, 2.5)); p.lips(1); if (t > 3.3) p.flame = 0; }, k: 1.5, eyes: false },
  // cannot help himself: a wheel is a wheel. Three taps, at .55 .85 and 1.15 s
  tock: { d: 2.0, begin: (p: B) => { p.hammer = true; }, end: (p: B) => { p.hammer = false; }, f: (p: B, t) => { const k = hold(t, 0.05, 0.35, 1.45, 1.9), n = Math.max(0, wave(t - 0.25, 3.33)) * hold(t, 0.4, 0.5, 1.2, 1.3), h = p.m.h; p.hang(); p.reach(-1, -0.20, 0.86 - 0.20 * n, 0.32 + 0.06 * n, k); p.g.x3.rx = (-0.6 + 0.75 * n) * k; p.g.chest.rx = 0.08 * k + 0.05 * n; p.g.head.rx = 0.18 * k; p.g.head.rz = 0.10 * k; p.lids(0.8); p.lips(1.1); void h; }, k: 1.8, eyes: false },
  // frozen in the middle of a salute, a counter in the other hand. Only the teeth move
  iced: { d: 0, f: (p: B, t) => { const e = p.m.eye, h = p.m.h, s = wave(t, 9.5) * hold(t % 3.1, 0.4, 0.55, 1.5, 1.7); p.hang(); p.reach(-1, e[0] * -1 - h * 0.06, e[1] + h * 0.09, e[2] + h * 0.02); p.reach(1, 0.16, 0.72, 0.30); p.g.head.rz = s * 0.02; p.g.head.rx = -0.03; p.lids(0.7); p.lips(0.8, 0.25 + 0.2 * Math.abs(s)); }, eyes: false },
  // his counter in both hands: looks at it, at somebody on his right, at it, at somebody … and presses (at 2.95 s)
  tally: { d: 3.9, f: (p: B, t) => { const h = p.m.h, k = hold(t, 0.05, 0.42, 3.35, 3.85), down = hold(t, 0.35, 0.55, 1.10, 1.28) + hold(t, 2.00, 2.16, 2.50, 2.66), push = bump(t, 2.86, 3.14); p.hang(); p.reach(1, 0.13, h * 0.55 - 0.04 * push, 0.38, k); p.reach(-1, 0.0, h * 0.57 + 0.08 - 0.08 * push, 0.40, k); p.g.head.rx = 0.26 * down - 0.04; p.g.head.ry = -0.62 * k * (1 - down); p.g.chest.rx = 0.05 * push; p.lids(0.85 + 0.3 * push); p.lips(0.9 + 0.3 * push); }, eyes: false },
  // the bill, held up for everybody to see
  proudly: { d: 0, f: (p: B, t) => { const h = p.m.h; p.breathe(wave(t, 0.25)); p.both(0, h * 0.66, 0.42, 0.34); p.g.chest.rx = -0.06; p.g.head.rx = -0.10; p.g.head.ry = 0.28 * hold(t % 5, 1.2, 1.6, 3.2, 3.6); p.lids(0.72); p.lips(0.9); }, eyes: false },
};
