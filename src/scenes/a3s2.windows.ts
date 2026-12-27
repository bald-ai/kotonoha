/**
 * III-2: the paper windows and who works behind them.
 *
 * Behind every window lives a lantern, and a lantern is its own light: his head shines through the paper, and whatever stands between it and us
 * throws its shadow. So when he bends down the light of the shop bends with him. One mesh for all windows, no texture is ever uploaded: a keeper is
 * a handful of numbers (head, chest, hips, two elbows, two hands, the thing), his verbs are plain functions of time, the shader draws the rest.
 *
 *   w.thing(2, 'coffee');  w.light(2, 1, 0.8);  w.act(2, 'drink');
 */
import type { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { perStage } from '../kit/shine';
import { CUT_GLSL, type Sheet } from './a3s2.cuts';
import { mirror } from './a3s2.street';
import { SHOPS } from './a3s2.plan';

/** What a sign tells its keeper to do with whatever he has. The last ones belong to words that a missing lamp leaves behind. */
export type Verb = 'gone' | 'nap' | 'wake' | 'idle' | 'look' | 'play' | 'drink' | 'sleep' | 'eat' | 'wear' | 'ride' | 'stroke' | 'throw' | 'write' | 'shy' | 'miss' | 'love' | 'dart' | 'walk' | 'gaze' | 'read' | 'glance';
const N = 10, V = 28;

/** A pose, in metres of a window 2.24 wide and 1.72 high: x from its middle, y from its sill. */
class Pose { hx = 0.55; hy = 1.04; ht = 0; cx = 0.55; cy = 0.62; px = 0.55; py = 0.2; lx = 0.36; ly = 0.35; rx = 0.74; ry = 0.35; tx = -0.44; ty = 0.52; tr = 0; ts = 1.05; sq = 1; shut = 0; gape = 0; flash = 0; dim = 1; show = 1; key = 9;
  rest(): void { this.hx = this.cx = this.px = 0.55; this.hy = 1.04; this.ht = 0; this.cy = 0.62; this.py = 0.2; this.lx = 0.37; this.ly = 0.33; this.rx = 0.73; this.ry = 0.33; this.tx = -0.44; this.ty = 0.52; this.tr = 0; this.ts = 1.05; this.sq = 1; this.shut = 0; this.gape = 0; this.flash = 0; this.dim = 1; this.show = 1; this.key = 9; }
  /** The whole man moved: his middle to x, his head to a height. */
  at(x: number, y = 1.04, lean = 0): void { const k = y - 1.04; this.px = x - lean * 0.6; this.cx = x; this.hx = x + lean * 0.7; this.py = 0.2 + k; this.cy = 0.62 + k; this.hy = y; this.ht = lean; this.lx = x - 0.18; this.rx = x + 0.18; this.ly = this.ry = 0.33 + k; } }
const s = Math.sin, c = Math.cos, abs = Math.abs, clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x), up = (t: number, a: number, b: number): number => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); }, hold = (t: number, a: number, b: number, d: number, e: number): number => up(t, a, b) * (1 - up(t, d, e));

/** The verbs: o is the pose at second t of the loop. `it` = the picture he has to do with. Every combination is allowed, that is the joke. */
const VERBS: Record<Verb, (o: Pose, t: number, it: string) => void> = {
  gone: (o) => { o.show = 0; o.dim = 0.75; },
  nap: (o, t) => { const b = s(t * 1.5); o.at(0.55, 0.98 + 0.012 * b, 0.06); o.ht = 0.42 + 0.05 * b; o.hx += 0.09; o.shut = 1; o.dim = 0.5; },
  wake: (o, t) => { const a = hold(t, 0.1, 0.5, 1.0, 1.5); o.at(0.55, 1.04 + 0.10 * a, 0); o.lx = 0.55 - 0.20 - 0.28 * a; o.rx = 0.55 + 0.20 + 0.28 * a; o.ly = o.ry = 0.33 + 1.02 * a; o.gape = a; o.shut = 1 - up(t, 0.9, 1.2); o.ht = 0.10 * s(t * 5) * a; o.dim = 0.6 + 0.5 * up(t, 0.2, 0.9); },
  idle: (o, t) => { const b = s(t * 1.7); o.at(0.55 + 0.03 * s(t * 0.6), 1.04 + 0.010 * b, 0.05 * s(t * 0.45)); if (s(t * 0.31) > 0.72) { o.rx = 0.70; o.ry = 1.02 + 0.03 * s(t * 14); } },
  // looks through it. A real camera also flashes
  look: (o, t, it) => {
    const u = t % 3.4, k = hold(u, 0.2, 0.8, 2.3, 2.8);
    if (it === 'camera') { o.at(0.55 - 0.60 * k, 1.04 - 0.16 * k, -0.26 * k); o.lx = 0.37 - 0.72 * k; o.ly = 0.33 + 0.36 * k; o.rx = 0.73 - 0.55 * k; o.ry = 0.33 + 0.30 * k; o.flash = u > 1.7 ? Math.exp(-(u - 1.7) * 9) : 0; o.shut = u > 1.72 && u < 2.0 ? 1 : 0; o.key = 1.7; return; }
    o.at(0.55 - 0.05 * k, 1.04, -0.10 * k); o.tx = -0.44 + 0.62 * k; o.ty = 0.52 + 0.54 * k; o.ts = 1.05 - 0.42 * k; o.lx = 0.37 - 0.24 * k; o.rx = 0.73 - 0.42 * k; o.ly = 0.33 + 0.56 * k; o.ry = 0.33 + 0.50 * k; if (u > 2.6) o.shut = s(u * 22) > 0 ? 1 : 0; o.key = 1.0;
  },
  play: (o, t) => { const b = t * 9.2, l = abs(s(b * 0.5)), r = abs(c(b * 0.5)); o.at(0.30, 1.02 + 0.02 * s(b), -0.13 + 0.07 * s(b * 0.25)); o.lx = -0.30 + 0.20 * s(t * 1.3); o.rx = 0.02 + 0.16 * s(t * 1.7 + 1); o.ly = 0.66 + 0.12 * l; o.ry = 0.66 + 0.12 * r; o.ty = 0.52 + 0.012 * s(b); o.shut = s(t * 1.1) > 0.3 ? 1 : 0; o.key = 0.68; },
  drink: (o, t) => { const u = t % 3.6, k = hold(u, 0.15, 0.8, 2.3, 2.9), tip = hold(u, 0.8, 1.2, 2.0, 2.4); o.at(0.55, 1.04, 0.02 + 0.22 * tip); o.tx = -0.44 + 0.62 * k; o.ty = 0.52 + 0.50 * k + 0.10 * tip; o.ts = 1.05 - 0.40 * k; o.tr = -0.9 * tip; o.lx = 0.37 - 0.22 * k; o.ly = 0.33 + 0.50 * k; o.rx = 0.73 - 0.44 * k; o.ry = 0.33 + 0.46 * k + 0.08 * tip; o.gape = tip; o.shut = tip; if (u > 2.9) { o.hy += 0.04 * hold(u, 2.95, 3.02, 3.05, 3.2); o.gape = hold(u, 2.95, 3.0, 3.05, 3.15); } o.key = 1.1; },
  sleep: (o, t, it) => { const b = 0.018 * s(t * 1.6), y = it === 'bed' ? 0.60 : it === 'coffee' ? 0.62 : 0.86; if (it === 'coffee') { o.at(-0.47, 1.10 + b, 0.05); o.ht = 0.34; o.lx = -0.72; o.rx = -0.22; o.ly = o.ry = 0.66; } else { o.px = -0.02; o.py = y + 0.02; o.cx = -0.40; o.cy = y + 0.08 + b; o.hx = -0.74; o.hy = y + 0.16 + b; o.ht = 1.25; o.lx = -0.30; o.rx = -0.16; o.ly = o.ry = y + 0.22 + b; if (it !== 'bed') o.tr = 0.03 * s(t * 1.6); } o.shut = 1; o.dim = 0.62; o.gape = 0.35 + 0.35 * s(t * 1.6); o.key = 1.9; },
  eat: (o, t) => { const u = t % 3.0, k = up(u, 0.1, 0.6), bites = u < 0.8 ? 0 : Math.min(3, Math.floor((u - 0.8) / 0.5) + 1), m = u > 0.8 && u < 2.4 ? abs(s((u - 0.8) * 6.28)) : 0; o.at(0.55, 1.04 - 0.03 * m, -0.05); o.tx = -0.44 + 0.68 * k; o.ty = 0.52 + 0.44 * k + 0.04 * m; o.ts = (1.05 - 0.45 * k) * (1 - 0.14 * bites) * (u > 2.6 ? 1 - up(u, 2.6, 2.8) : 1) * (u < 0.1 ? up(u, 0, 0.1) : 1); o.lx = 0.37 - 0.12 * k; o.ly = 0.33 + 0.48 * k; o.rx = 0.73 - 0.32 * k; o.ry = 0.33 + 0.48 * k; o.gape = m; o.key = 0.85; },
  wear: (o, t) => { const u = t % 4.4, k = up(u, 0.1, 0.9), turn = hold(u, 1.3, 1.5, 3.8, 4.0); o.at(0.42 + 0.10 * s(u * 1.4) * turn, 0.96, 0.08 * s(u * 2.8) * turn); o.tx = -0.44 + (o.hx + 0.44) * k; o.ty = 0.52 + (o.hy + 0.33 - 0.52) * k; o.ts = 1.05 - 0.41 * k; o.sq = 1 - 2 * hold(u, 1.6, 2.0, 2.8, 3.2); o.tr = -o.ht; const h = hold(u, 0.1, 0.8, 1.0, 1.3); o.lx = o.cx - 0.30 + 0.1 * h; o.rx = o.cx + 0.30 - 0.1 * h; o.ly = 0.34 + 0.95 * h; o.ry = 0.34 + 0.95 * h; o.shut = turn > 0.5 ? 0.7 : 0; o.key = 1.4; },
  ride: (o, t) => { const b = abs(s(t * 6)), x = -0.05 + 0.32 * s(t * 1.1); o.at(x, 1.14 + 0.07 * b, 0.20); o.py = 0.70 + 0.07 * b; o.tx = x - 0.05; o.ty = 0.36 + 0.05 * b; o.ts = 0.86; o.tr = 0.05 * s(t * 12); o.lx = x + 0.24; o.rx = x + 0.28; o.ly = 0.86 + 0.07 * b; o.ry = 0.80 + 0.07 * b; o.gape = 0.8; o.key = 0.52; },
  stroke: (o, t) => { const u = t % 4.6, off = hold(u, 3.0, 3.4, 4.0, 4.5), b = s(u * 4.2); o.at(0.30 - 0.18 * off, 1.0, -0.18 - 0.10 * off); o.lx = -0.36 + 0.16 * b * (1 - off); o.ly = 1.02 + 0.03 * b; o.rx = 0.46; o.tx = -0.44 - 0.42 * off; o.ty = 0.50 + 0.02 * s(u * 8.4) + 0.24 * hold(u, 3.0, 3.15, 3.2, 3.5); o.tr = 0.05 * s(u * 8.4); o.ts = 0.92; o.gape = off; o.key = 3.0; },
  throw: (o, t) => { const u = (t % 1.5) / 1.5, h = 4 * u * (1 - u); o.at(0.22, 1.0 - 0.05 * (1 - h), 0); o.tx = 0.20; o.ty = 1.05 + 0.44 * h; o.ts = 0.52; o.tr = t * 4.2; o.lx = 0.02; o.rx = 0.40; o.ly = 0.74 + 0.20 * h; o.ry = 0.74 + 0.20 * h; o.gape = 0.5 * h; o.key = 0.0; },
  write: (o, t) => { const u = t % 4.0, x = -0.62 + 0.20 * u; o.at(0.10 + 0.15 * u, 0.98, -0.16); o.rx = x + 0.05 * s(t * 11); o.ry = 0.92 + 0.07 * s(t * 8.3); o.tx = o.rx + 0.12; o.ty = o.ry + 0.16; o.ts = 0.46; o.tr = -0.2; o.lx = o.cx - 0.1; o.shut = 0.3; o.key = 0.7; },
  // アノ…: he would like to ask something. He does not
  shy: (o, t) => { const u = t % 5.2, k = hold(u, 0.4, 1.3, 2.4, 3.2); o.at(0.62 - 0.42 * k, 1.0, -0.10 * k); o.ht = 0.22 - 0.30 * k; o.rx = o.cx - 0.02; o.lx = o.cx - 0.10 - 0.18 * k; o.ry = 0.86; o.ly = 0.80 + 0.06 * k; o.gape = hold(u, 1.5, 1.6, 2.1, 2.2) * 0.7; o.shut = u > 2.5 ? 0.9 : 0; o.key = 1.5; },
  // カラ: there was something here
  miss: (o, t) => { const u = t % 4.4; o.at(0.20 + 0.42 * s(u * 1.4), 1.0, 0.24 * s(u * 1.4 + 0.6)); o.rx = o.hx + 0.10; o.ry = 1.12 + 0.03 * s(t * 14); o.ts = 0.001; o.key = 1.1; },
  // スキ
  love: (o, t) => { const b = Math.max(0, s(t * 5.6)) ** 6; o.at(0.50, 1.02, -0.12); o.lx = 0.30; o.rx = 0.62; o.ly = o.ry = 0.80; o.ts = 0.86 + 0.20 * b; o.ty = 0.66; o.shut = 1; o.key = 0.0; },
  dart: (o, t) => { const u = t % 2.4, k = hold(u, 0.2, 0.6, 1.0, 1.12), f = up(u, 1.0, 1.15); o.at(0.62, 1.02, 0.14 * k - 0.16 * f * (1 - up(u, 1.6, 2.1))); o.rx = 0.80 + 0.06 * k - 0.62 * f * (1 - up(u, 1.6, 2.1)); o.ry = 0.96 + 0.10 * k; o.tr = u > 1.15 ? 0.05 * s(u * 40) * Math.exp(-(u - 1.15) * 6) : 0; o.shut = k > 0.5 ? 0.4 : 0; o.key = 1.15; },
  // the thing has legs now and he has not noticed that this is no trick
  walk: (o, t) => { const u = t % 9, x = -0.85 + 0.19 * Math.min(u, 7); o.at(0.72, 0.98, -0.10); o.tx = x; o.ty = 0.28 + 0.015 * abs(s(t * 5)); o.ts = 0.84; o.tr = 0.03 * s(t * 5); o.sq = -1; o.lx = 0.55; o.ly = 0.86; o.rx = 0.66; o.ry = 1.1; o.gape = 0.8; o.key = 2.0; },
  // something bumps against the wall over his window: up he comes, looks, and says nothing
  glance: (o, t) => { const u = Math.min(t, 2.7), k = hold(u, 0.05, 0.42, 2.0, 2.6), n = hold(u, 0.55, 0.85, 1.45, 1.8); o.at(0.80, 0.42 + 0.60 * k, 0.04); o.ht = -0.38 * n + 0.20 * hold(u, 1.6, 1.8, 2.0, 2.3); o.rx = 0.98; o.ry = 0.33 + 0.80 * n; o.gape = 0.5 * n; o.dim = 0.7; o.tx = 0; o.ty = 0.80; o.ts = 1.42; },
  gaze: (o, t) => { o.at(0.40, 1.02, -0.10 + 0.05 * s(t)); o.ht = -0.30; o.ts = 0.001; o.lx = 0.22; o.rx = 0.56; o.ly = o.ry = 0.60; o.gape = 0.4; o.key = 2.0; },
  read: (o, t) => { const u = t % 4.2; o.at(0.45, 1.06, -0.10); o.ht = -0.34 * hold(u, 0.2, 0.6, 1.8, 2.2) + 0.30 * hold(u, 2.2, 2.5, 3.6, 4.0); o.rx = 0.62; o.ry = u > 2.2 ? 1.20 + 0.02 * s(t * 14) : 0.33; o.key = 2.3; },
};

/** A number on its way to where it should be. (A function of its own: one made anew for every window in every frame is rubbish.) */
const near = (P: Float32Array, i: number, v: number, k: number): void => { P[i] += (v - P[i]) * k; };
interface Win { verb: Verb; t: number; it: string; cell: number; /** of the light: now, wanted, seconds to get there */ on: number; want: number; pace: number; named: number; sign: number; show: number; flips: number; next: string | null; loops: number }
const o = new Pose();

export class Windows {
  readonly list: Win[] = Array.from({ length: N }, () => ({ verb: 'gone', t: 0, it: '', cell: -1, on: 0, want: 0, pace: 1, named: 0, sign: 0, show: 0, flips: 1, next: null, loops: 0 }));
  private readonly u = { uP: { value: new Float32Array(N * V) } }; private readonly fresh = new Uint8Array(N).fill(1);
  mesh!: Mesh;
  /** A sound or a note belongs here: the verb has reached its key moment. */
  key: (i: number, verb: Verb, it: string) => void = () => { /* silent */ };
  /** Colour of each window's light. */
  readonly hue: readonly (readonly [number, number, number])[] = [[1, 0.70, 0.34], [1, 0.62, 0.30], [1, 0.66, 0.28], [1, 0.60, 0.36], [1, 0.68, 0.32], [1, 0.60, 0.32], [1, 0.70, 0.36], [1, 0.62, 0.34], [1, 0.66, 0.30], [1, 0.62, 0.32]];
  constructor(readonly ctx: SceneCtx, readonly sheet: Sheet, readonly n: number) {}

  build(): void {
    const { ctx } = this, g = ctx.geo(51); g.paint({ kind: 'paper', word: 63, color: '#fff6e4', line: 'thin' });
    for (let i = 0; i < this.n; i++) { const p = SHOPS[i], { x, w, h, y } = p.win, X = p.at[0] + x, Y = p.at[1] + y, Z = p.at[2] + 0.055, k = this.scale(i), q = g.begin(), v = (a: number, b: number): number => g.v(X + a, Y + b, Z, a / k + i * 100, b / k); g.q(v(-w / 2, 0), v(w / 2, 0), v(w / 2, h), v(-w / 2, h)); g.end(q); mirror(i, 0, 0, this.hue[i]); }
    const m = perStage(worldMaterial({ head: '//WINDOW', uniforms: { ...this.u, tCut: { value: this.sheet.tex } }, vert: 'vI = floor((uv.x + 50.) / 100.); vQ = vec2(uv.x - vI * 100., uv.y);', frag: PAPER }), '//WINDOW', 'flat out float vI; out vec2 vQ;', `flat in float vI; in vec2 vQ; uniform vec4 uP[${N * (V / 4)}]; uniform sampler2D tCut;${CUT_GLSL}`);
    this.mesh = ctx.add(g, { material: ctx.own(m), shadow: false }); this.update(0);
  }
  private scale(i: number): number { return SHOPS[i].win.h / 1.72; }

  // ───────────────────────────────────────── what one can ask of a window

  /** What stands in it. `turn` = like a paper cut that is turned over. */
  thing(i: number, id: string, turn = false): void { const w = this.list[i]; if (turn && w.it !== id) { w.next = id; w.flips = 0; return; } w.it = id; w.cell = this.sheet.cell(id); w.next = null; w.flips = 1; this.fresh[i] = 1; }
  /** What its keeper does from now on. */
  act(i: number, verb: Verb): void { const w = this.list[i]; if (w.verb === verb) return; w.verb = verb; w.t = 0; w.loops = 0; }
  /** How brightly it shines: 0 dark .. 1. named: is the shop awake? (dark windows of a shop that is awake are blue, not white) */
  light(i: number, to: number, seconds = 0.6): void { const w = this.list[i]; w.want = to; w.pace = 1 / Math.max(0.02, seconds); if (seconds <= 0) w.on = to; }
  named(i: number, k: number): void { this.list[i].named = k; }
  /** The lamps over it, for the wet snow. */
  sign(i: number, k: number): void { this.list[i].sign = k; }
  /** Head of the keeper in the world. */
  head(i: number): [number, number, number] { const p = SHOPS[i], k = this.scale(i), P = this.u.uP.value, q = i * V; return [p.at[0] + p.win.x + P[q + 4] * k, p.at[1] + p.win.y + P[q + 5] * k, p.at[2] + 0.1]; }

  update(dt: number): void {
    const P = this.u.uP.value;
    for (let i = 0; i < this.n; i++) {
      const w = this.list[i], q = i * V; w.t += dt; w.on += clamp(w.want - w.on, -dt * w.pace, dt * w.pace); mirror(i, w.on * (0.75 + 0.25 * P[q + 3]), w.sign);
      if (w.flips < 1) { const was = w.flips; w.flips = Math.min(1, w.flips + dt / 0.7); if (was < 0.5 && w.flips >= 0.5 && w.next !== null) { w.it = w.next; w.cell = this.sheet.cell(w.next); w.next = null; } }
      const to = w.verb === 'gone' ? 0 : 1; w.show += clamp(to - w.show, -dt * 2.4, dt * 2.4);
      if (w.on < 0.004 && w.named < 0.01 && !this.fresh[i] && P[q] === w.on) { continue; } // asleep: nothing to work out
      o.rest(); if (w.on > 0.004) { const before = w.t - dt; VERBS[w.verb](o, w.t, w.it); const loop = LOOP[w.verb]; if (loop && dt > 0 && Math.floor((before - o.key) / loop) !== Math.floor((w.t - o.key) / loop) && w.t >= o.key) { w.loops++; this.key(i, w.verb, w.it); } } else o.show = 0; if (w.named < 0.5 && (w.on <= 0.004 || w.verb === 'gone')) { o.tx = 0; o.ty = 0.80; o.ts = 1.42; }
      const k = this.fresh[i] ? 1 : 1 - Math.exp(-dt * 11); this.fresh[i] = 0;
      const sx = w.flips < 1 ? Math.max(0.04, abs(c(w.flips * Math.PI))) : 1;
      P[q] = w.on * (1 + 0.9 * o.flash); P[q + 1] = w.cell; P[q + 2] = w.named; near(P, q + 3, o.dim, k);
      near(P, q + 4, o.hx, k); near(P, q + 5, o.hy, k); near(P, q + 6, o.ht, k); P[q + 7] = o.gape;
      near(P, q + 8, o.cx, k); near(P, q + 9, o.cy, k); near(P, q + 10, o.px, k); near(P, q + 11, o.py, k);
      this.reach(P, q + 12, o.cx - 0.12, o.cy + 0.05, o.lx, o.ly, -1, k); this.reach(P, q + 16, o.cx + 0.12, o.cy + 0.05, o.rx, o.ry, 1, k);
      if (w.verb === 'throw' || w.verb === 'ride') { P[q + 20] = o.tx; P[q + 21] = o.ty; P[q + 22] = o.tr; near(P, q + 23, o.ts, k); } else { near(P, q + 20, o.tx, k); near(P, q + 21, o.ty, k); near(P, q + 22, o.tr, k); near(P, q + 23, o.ts, k); }
      near(P, q + 24, o.sq, k); P[q + 25] = Math.max(o.shut, (w.t + i * 1.7) % 4.1 < 0.13 ? 1 : 0); P[q + 26] = w.show * o.show; P[q + 27] = sx;
    }
  }
  /** Elbow between a shoulder and a hand, on the side that looks natural. */
  private reach(P: Float32Array, q: number, ax: number, ay: number, x: number, y: number, side: number, k: number): void {
    const L = 0.27; let dx = x - ax, dy = y - ay, d = Math.sqrt(dx * dx + dy * dy) || 1e-4; if (d > L * 1.98) { const f = (L * 1.98) / d; dx *= f; dy *= f; d = L * 1.98; }
    const h = Math.sqrt(Math.max(0, L * L - (d * d) / 4)), ex = ax + dx / 2 + (dy / d) * h * -side, ey = ay + dy / 2 - (dx / d) * h * -side, down = ey > ay + dy / 2 ? -1 : 1, fx = down < 0 ? ax + dx / 2 - (dy / d) * h * -side : ex, fy = down < 0 ? ay + dy / 2 + (dx / d) * h * -side : ey;
    P[q] += (fx - P[q]) * k; P[q + 1] += (fy - P[q + 1]) * k; P[q + 2] += (ax + dx - P[q + 2]) * k; P[q + 3] += (ay + dy - P[q + 3]) * k;
  }
}
/** Length of a verb's loop: when it comes round again, key() is called. */
const LOOP: Partial<Record<Verb, number>> = { look: 3.4, play: 0.68, drink: 3.6, sleep: 3.9, eat: 0.5, wear: 4.4, ride: 0.52, stroke: 4.6, throw: 1.5, write: 1.0, shy: 5.2, miss: 4.4, love: 1.12, dart: 2.4, read: 4.2 };

const PAPER = /* glsl */ `
{
  int k = int(vI + .5) * 7; vec4 a = uP[k], hd = uP[k + 1], bd = uP[k + 2], aL = uP[k + 3], aR = uP[k + 4], th = uP[k + 5], ex = uP[k + 6];
  vec2 p = vQ, H = hd.xy; float px = dep * uMpp, on = a.x, him = ex.z, r = length(p - H);
  // the thing: its shadow leans away from his head, and is soft because it stands a hand's breadth behind the paper
  vec2 q = p - th.xy - (th.xy - H) * .035 * him; float cs = cos(th.z), sn = sin(th.z), size = max(th.w, .002); q = vec2(q.x * cs + q.y * sn, q.y * cs - q.x * sn) / size; q.x /= (abs(ex.x) < .04 ? .04 : ex.x) * ex.w;
  float it = size < .01 ? 0. : cutAt(a.y, vec2(q.x + .5, .5 - q.y), px / size * (1. + .7 * min(on, 1.)));
  // he: a coat like a bell, two arms, a lantern for a head
  vec2 ab = bd.xy - bd.zw, pa = p - bd.zw; float t = clamp(dot(pa, ab) / max(dot(ab, ab), .001), -.35, 1.), body = length(pa - ab * t) - mix(.215, .095, clamp(t, 0., 1.));
  vec2 s0 = bd.xy + vec2(-.12, .05), s1 = bd.xy + vec2(.12, .05), u; float arm;
  #define SEG(A, B, R) (u = (B) - (A), arm = length(p - (A) - u * clamp(dot(p - (A), u) / max(dot(u, u), .001), 0., 1.)) - (R))
  body = min(body, SEG(s0, aL.xy, .052)); body = min(body, SEG(aL.xy, aL.zw, .043)); body = min(body, SEG(s1, aR.xy, .052)); body = min(body, SEG(aR.xy, aR.zw, .043)); body = min(body, min(length(p - aL.zw), length(p - aR.zw)) - .062);
  cs = cos(hd.z); sn = sin(hd.z); vec2 h = p - H; h = vec2(h.x * cs - h.y * sn, h.y * cs + h.x * sn);
  float bulge = .205 - .055 * smoothstep(.06, .23, abs(h.y)), head = max(abs(h.x) - bulge, abs(h.y) - .215), rim = max(abs(h.x) - .125, abs(abs(h.y) - .222) - .022);
  float soft = .012 + px, sh = max(it, him * smoothstep(soft * 1.6, -soft * 1.6, body)), hm = him * smoothstep(soft, -soft, head);
  // the light: warm at its edges, almost white at his head; the paper is not the same everywhere
  float fl = .965 + .035 * sin(uTime * 7. + vI * 2.1) * sin(uTime * 3.1 + vI), near = him * exp(-r * r * 1.5), L = (.60 + .52 * near + .20 * (1. - him)) * a.w * fl * (.94 + .12 * nf.g);
  vec3 warm = mix(vec3(1., .56, .20), vec3(1., .88, .60), clamp(L - .30, 0., 1.)) * (.42 + .72 * L);
  vec3 lit = mix(warm, vec3(.15, .050, .035) * (.7 + .4 * a.w), sh * .95);
  float ribs = smoothstep(.55, .95, abs(fract(h.y * 15.) - .5) * 2.) * .16; lit = mix(lit, vec3(1., .93, .72) * (1.02 - ribs) * (.50 + .55 * a.w), hm); lit = mix(lit, vec3(.16, .06, .04), him * max(smoothstep(soft, -soft, rim), .92 * smoothstep(.011 + px * 1.2, .004, abs(head + .006))));
  vec2 e = vec2(abs(h.x) - .068, h.y - .010); float eye = length(e / vec2(1., mix(1.75, .28, ex.y))) - .021, mouth = length((h - vec2(0., -.082)) / vec2(1., .5 + .9 * hd.w)) - .010 - .013 * hd.w; lit = mix(lit, vec3(.13, .05, .04), hm * smoothstep(px, -px, min(eye, mouth)));
  // wooden bars in front of the paper
  float bars = max(smoothstep(.013 + px, .013, abs(abs(vQ.x) - .375)), smoothstep(.013 + px, .013, abs(vQ.y - 1.16))); lit = mix(lit, vec3(.22, .09, .05), bars * .78);
  // before there is any light: ink on paper. In a shop that is awake but dark: blue paper
  float ink = it * (.93 + .07 * nf.r), sleep = step(on, .004) * step(a.z, .5); vec3 blank = mix(vec3(.955, .940, .895) * (.965 + .06 * nf.g), vec3(.33, .39, .55), a.z), dark = mix(blank, mix(vec3(.13, .12, .15), vec3(.08, .09, .16), a.z), max(ink, bars * .62));
  float m = smoothstep(.0, .22, on), dim = mix(.62, 1., clamp(on, 0., 1.)); C = mix(shine(dark, N, W), shine(lit * max(on, 1.) * dim, N, W), m * step(.004, on)); tone = mix(0., max(max(ink, bars * .66), .36 + .10 * smoothstep(.3, 2., vQ.y) + .16 * (nz.r - .5)), sleep); flood = mix(900., -900., sleep); lum = m * (1. - max(sh, bars * .8)) * (1. - hm) * .30; fog *= .3;
}`;
