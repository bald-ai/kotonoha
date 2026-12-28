/**
 * Magic: the small shared effects of every scene, one line each.
 *
 *   import { fx } from '../fx';
 *   fx.splash([x, y, z]);  fx.drip(at);  fx.puff(at);  fx.gold(at);  fx.scraps(at);  fx.leaves(at);  fx.petals(at);  fx.sparkle(at);  fx.note(at, 3);
 *   fx.rays(at);  fx.ring(at);  fx.dust(at, 'snow');  fx.trail(sheet);  fx.stamp(at, '木');  void fx.wind(from, to);
 *
 * Every effect is pooled and made at start-up: calling one costs a few numbers, nothing is created, nothing is drawn while nothing happens.
 * Points are [x, y, z] in the world. Sizes are metres. Sounds belong to the call; { quiet: true } leaves them out.
 */
import type { Vector3 } from 'three';
import { audio, type Sfx, type SfxOpts } from '../audio/index.ts';
import type { App } from '../core/app';
import type { SceneCtx } from '../core/scene';
import { rgb, type Col, type V3 } from '../kit/geo';
import { Bits, type BitStyle } from './bits';
import { dice } from './curves';
import { Marks, type MarkStyle } from './marks';
import type { FloatingSigns } from './signs';
import { WindBrush, type WindOpts } from './windline';

const SUMI = '#1b191d', PALE = '#eef1f6', PAPER = '#fbf7ee';
const LEAVES = ['#cf4c28', '#dd612f', '#e67c35', '#e5ae41', '#b93a22'], PETALS = ['#f6cdd3', '#fae3e4', '#eab0bb'], GOLD = ['#e3b653', '#f0cf7c', '#c9973a'], GREEN = ['#74b088', '#9bb062', '#4f9d7e'];

export interface FxOpts { size?: number; n?: number; color?: Col; /** height where things land; default: a little below */ floor?: number; quiet?: boolean; delay?: number; /** how loud its sound is, on top of what is usual */ gain?: number }

export class Magic {
  readonly blobs = new Bits(true, 96);
  readonly flakes = new Bits(false, 160);
  readonly marks = new Marks(176, 64);
  readonly winds = new WindBrush();
  signs!: FloatingSigns;
  ctx: SceneCtx | null = null;
  private seed = 1;
  constructor(readonly app: App) {}
  /** The next repeatable random number, 0..1. */
  rnd = (): number => dice(++this.seed % 9973, 3);
  private r(a: number, b: number): number { return a + (b - a) * this.rnd(); }

  /** The colour of ink here: black, or the colour of moonlight where the night has its colour. */
  ink(at: V3): string { const c = this.ctx; return c && c.mood.num('night') * c.reveal.strength(0) * c.reveal.reached(0, at[0], at[1], at[2]) > 0.45 ? PALE : SUMI; }
  /** Where something is on the screen, -1 left .. 1 right, for sounds. */
  pan(at: V3): number { const s = P2; return this.app.cam.project(at[0], at[1], at[2], s) ? Math.max(-1, Math.min(1, (s.x / this.app.width) * 2 - 1)) : 0; }
  sound(name: Sfx, at: V3, o: SfxOpts = {}): void { audio.sfx(name, { pan: this.pan(at) * 0.7, ...o }); }

  // ───────────────────────────────────────── raw: right and up in the picture, for the jokes
  /** Throws one solid bit: speeds are right, up, towards the viewer. */
  bit(round: boolean, x: number, y: number, z: number, right: number, up: number, near: number, o: BitStyle, delay = 0): void { const c = this.app.cam.right; (round ? this.blobs : this.flakes).add(x, y, z, c.x * right - c.z * near, up, c.z * right + c.x * near, o, this.rnd(), delay); }
  mark(shape: Parameters<Marks['add']>[0], x: number, y: number, z: number, right: number, up: number, near: number, o: MarkStyle, delay = 0, keep = false): void { const c = this.app.cam.right; this.marks.add(shape, x, y, z, c.x * right - c.z * near, up, c.z * right + c.x * near, o, this.rnd(), delay, keep); }

  // ───────────────────────────────────────── ink and water
  /** A splash of ink: one blot, drops that fly and land. */
  splash(at: V3, o: FxOpts = {}): void {
    const s = o.size ?? 0.5, c = o.color ?? this.ink(at), f = o.floor ?? at[1] - s * 0.6; this.mark('blot', at[0], at[1], at[2], 0, 0, 0, { size: s, life: 0.9, turn: this.r(0, 6), color: c, from: 0.35 }, o.delay);
    for (let i = 0, n = o.n ?? 9; i < n; i++) { const a = (i / n) * 6.28 + this.r(-0.3, 0.3), v = s * this.r(2.4, 5), up = Math.sin(a) * v * 0.7 + s * 3, T = this.land(at[1] - f, up, 9); this.mark('drop', at[0], at[1], at[2], Math.cos(a) * v, up, 0.4, { size: s * this.r(0.05, 0.12), stretch: 1.5, lie: 'flight', pull: 9, life: T, color: c, from: 1 }, o.delay); this.mark('dot', at[0] + this.app.cam.right.x * Math.cos(a) * v * T, f + 0.02, at[2] + this.app.cam.right.z * Math.cos(a) * v * T + 0.4 * T, 0, 0, 0, { size: s * this.r(0.05, 0.11), lie: 'ground', life: 2.2, color: c, alpha: 0.75 }, (o.delay ?? 0) + T); }
    if (!o.quiet) this.sound('inkdrop', at, { gain: 0.9 });
  }
  private land(drop: number, up: number, pull: number): number { return Math.max(0.12, (up + Math.sqrt(Math.max(0, up * up + 2 * pull * Math.max(0.02, drop)))) / pull); }
  /** One drop falls and leaves a dot. */
  drip(at: V3, o: FxOpts = {}): void { const s = o.size ?? 0.06, f = o.floor ?? at[1] - 0.8, T = this.land(at[1] - f, 0, 9), c = o.color ?? this.ink(at); this.mark('drop', at[0], at[1], at[2], 0, 0, 0, { size: s, stretch: 1.5, pull: 9, life: T, color: c, from: 1 }, o.delay); this.mark('blot', at[0], f + 0.02, at[2], 0, 0, 0, { size: s * 2.6, lie: 'ground', life: 2.4, color: c, alpha: 0.8 }, (o.delay ?? 0) + T); if (!o.quiet) this.sound('inkdrop', at, { gain: 0.5 * (o.gain ?? 1), delay: (o.delay ?? 0) + T }); }
  /** Water, not ink: a crown of real drops. */
  water(at: V3, o: FxOpts = {}): void { const s = o.size ?? 0.5, f = o.floor ?? at[1] - s, n = o.n ?? 12; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + this.r(-0.2, 0.2), v = s * this.r(1.6, 3.2); this.bit(true, at[0], at[1], at[2], Math.cos(a) * v, s * this.r(2.6, 5), Math.sin(a) * v * 0.7, { color: i % 3 ? '#8fc4dc' : '#dff0f5', kind: 'matte', size: s * this.r(0.05, 0.12), pull: 9.5, life: this.r(0.6, 0.95), from: 1, to: 0.4, floor: f }, o.delay); } if (!o.quiet) this.sound('splash', at, { gain: 0.7 }); }
  /** Rings on water. */
  ring(at: V3, o: FxOpts = {}): void { const s = o.size ?? 0.45, c = o.color ?? this.ink(at); for (let i = 0; i < (o.n ?? 2); i++) this.mark('ring', at[0], at[1] + 0.02, at[2], 0, 0, 0, { size: s * (1 - i * 0.3), lie: 'ground', life: 1.1 + i * 0.2, color: c, alpha: 0.7, from: 0.12 }, (o.delay ?? 0) + i * 0.16); if (!o.quiet) this.sound('plip', at, { gain: 0.6 }); }

  /** A vermilion seal comes down with a thump: red ground, paper-white sign, as in the corner of a painting. lie: 'ground' puts it flat on the floor. */
  stamp(at: V3, sign: string, o: FxOpts & { seconds?: number; lie?: 'eye' | 'ground'; turn?: number } = {}): void {
    const s = o.size ?? 0.5, L = o.seconds ?? 2.4, d = o.delay ?? 0, lie = o.lie ?? 'eye', turn = o.turn ?? this.r(-0.06, 0.06); this.mark('seal', at[0], at[1], at[2], 0, 0, 0, { size: s / 1.72, life: L, color: o.color ?? '#c8472e', alpha: 0.96, from: 1.8, lie, turn }, d);
    this.signs.add(sign, at[0], at[1], at[2], { size: s * 0.80, up: 0, right: 0, sway: 0, slam: 1.8, life: L, turn, lie, delay: d, color: PAPER }); this.gold(at, { size: s * 0.8, n: 5, quiet: true, delay: d + 0.12, floor: at[1] - s }); if (!o.quiet) this.sound('stamp', at, { delay: d + 0.06 });
  }

  // ───────────────────────────────────────── air
  /** Wind runs from here to there: a line from a nearly dry brush, and a leaf or two that ride on it. Resolves when its head arrives. */
  async wind(from: V3, to: V3, o: WindOpts = {}): Promise<void> {
    const d = o.seconds ?? 1.1, t0 = o.delay ?? 0, mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], up = this.winds.add(from, to, o, this.rnd(), this.ink(mid)); if (!o.quiet) this.sound('whoosh', mid, { gain: 0.35, pitch: 3, delay: t0 });
    for (let i = 0, n = o.leaves ?? 2; i < n; i++) this.flakes.add(from[0], from[1] + this.r(-0.1, 0.1), from[2], (to[0] - from[0]) / d, (to[1] - from[1]) / d + (2 * up[1]) / d, (to[2] - from[2]) / d, { ...LEAFBIT[i % 3], size: 0.055, pull: (4 * up[1]) / (d * d), drag: 0, flutter: 0.14, spin: 7, life: d * 0.98, from: 0.8, to: 0.2, floor: -99 }, this.rnd(), t0 + 0.05 + i * 0.09 * d);
    await this.ctx?.wait(t0 + d * 0.5);
  }
  /** A puff: one cloud of paper that swells and is gone. */
  puff(at: V3, o: FxOpts & { up?: number } = {}): void {
    const s = o.size ?? 0.5, n = o.n ?? 8, id = 4 * (1 + (++this.seed % 60)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + this.r(0, 0.5), v = s * this.r(1.3, 2.1); this.bit(true, at[0], at[1], at[2], Math.cos(a) * v, Math.sin(a) * v * 0.75 + (o.up ?? 0.25) * s, this.r(-0.2, 0.5) * s, { color: o.color ?? PAPER, kind: 'paper', size: s * this.r(0.26, 0.42), drag: 5.5, life: this.r(0.45, 0.72), from: 0.35, to: 0.05, id }, o.delay); }
    if (!o.quiet) this.sound('pof', at, { gain: 0.8, delay: o.delay });
  }
  /** Lines that say "bang": short strokes all round. */
  rays(at: V3, o: FxOpts & { spread?: number; from?: number } = {}): void { const s = o.size ?? 0.5, n = o.n ?? 9, c = o.color ?? this.ink(at), r = this.app.cam.right, k = o.spread ?? 6.2832, a0 = Math.PI / 2 - k / 2; for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * k + this.r(-0.06, 0.06), q = s * (o.from ?? 0.85), L = s * this.r(0.18, 0.34), x = Math.cos(a), y = Math.sin(a); this.mark('streak', at[0] + r.x * x * (q + L), at[1] + y * (q + L), at[2] + r.z * x * (q + L), x * s * 0.5, y * s * 0.5, 0, { size: L, stretch: 1, turn: a - Math.PI / 2, life: 0.32, color: c, from: 0.5 }, o.delay); } }
  private strew(at: V3, o: FxOpts, base: BitStyle, cols: readonly string[], speed: number, up: number): void { const s = o.size ?? 0.5, n = o.n ?? 12, f = o.floor ?? at[1] - s * 1.6; for (let i = 0; i < n; i++) { const a = this.r(0, 6.28), v = s * speed * this.r(0.35, 1); this.bit(false, at[0], at[1], at[2], Math.cos(a) * v, up * s * this.r(0.5, 1.1) + Math.sin(a) * v * 0.4, Math.sin(a * 1.7) * v * 0.6, { ...base, size: (base.size ?? 0.1) * this.r(0.75, 1.25), color: o.color ?? cols[Math.floor(this.rnd() * cols.length)], life: (base.life ?? 1.6) * this.r(0.75, 1.15), floor: f }, o.delay); } }
  /** Scraps of paper, as if somebody had torn a page. */
  scraps(at: V3, o: FxOpts = {}): void { this.strew(at, o, { shape: 'scrap', size: 0.075, pull: 2.6, drag: 1.7, spin: 7, flutter: 0.10, life: 1.9, from: 1, to: 0 }, [PAPER, '#f3ecda', '#ffffff'], 3.4, 4.2); if (!o.quiet) this.sound('page', at, { gain: 0.5 }); }
  /** Red leaves; o.color for others. */
  leaves(at: V3, o: FxOpts & { green?: boolean } = {}): void { this.strew(at, o, { shape: o.green ? 'leaf' : 'maple', kind: 'matte', size: 0.085, pull: 1.5, drag: 1.5, spin: 4, flutter: 0.16, life: 2.2, from: 0.6, to: 0 }, o.green ? GREEN : LEAVES, 2.6, 2.6); if (!o.quiet) this.sound('leaf', at, { gain: 0.6 }); }
  petals(at: V3, o: FxOpts = {}): void { this.strew(at, o, { shape: 'petal', kind: 'matte', size: 0.06, pull: 0.9, drag: 1.6, spin: 3.4, flutter: 0.18, life: 2.4, from: 0.6, to: 0 }, PETALS, 2.4, 2.2); }
  feathers(at: V3, o: FxOpts = {}): void { this.strew(at, { n: 4, ...o }, { shape: 'feather', kind: 'paper', size: 0.12, pull: 0.8, drag: 2.2, spin: 1.6, flutter: 0.26, life: 2.4, from: 0.8, to: 0 }, [PAPER, '#e9e2d2'], 2.2, 2.4); }
  /** Flecks of gold leaf. */
  gold(at: V3, o: FxOpts = {}): void { this.strew(at, o, { shape: 'gold', kind: 'gold', size: 0.042, pull: 1.6, drag: 2, spin: 8, flutter: 0.12, life: 1.9, from: 1, to: 0 }, GOLD, 3.4, 3.4); if (!o.quiet) this.sound('sparkle', at, { gain: 0.35 }); }
  /** A few flecks of paper in one colour, with a lighter and a darker one among them. */
  flecks(at: V3, o: FxOpts = {}): void { const [r, g, b] = rgb(o.color ?? '#d79b2c'), mix = (k: number, to: number): readonly [number, number, number] => [r + (to - r) * k, g + (to - g) * k, b + (to - b) * k], cols = [[r, g, b], [r, g, b], mix(0.34, 1), mix(0.22, 0)] as const; for (let i = 0, n = o.n ?? 9; i < n; i++) this.strew(at, { ...o, n: 1, color: cols[i % 4] }, { shape: i % 3 ? 'scrap' : 'leaf', kind: 'matte', size: Math.max(0.035, (o.size ?? 0.5) * 0.10), pull: 2.4, drag: 2.4, spin: 9, flutter: 0.10, life: 1.25, from: 0.4, to: 0 }, GOLD, 5.2, 3.6); }
  /** A soft ring of light that goes out from here. */
  halo(at: V3, o: FxOpts = {}): void { this.mark('halo', at[0], at[1], at[2], 0, 0, 0, { size: o.size ?? 0.8, life: 0.62, color: o.color ?? '#ffcf6b', alpha: 1.05 * (o.gain ?? 1), from: 0.22 }, o.delay); }
  /** Glints: small four-pointed lights. */
  sparkle(at: V3, o: FxOpts = {}): void { const s = o.size ?? 0.5, n = o.n ?? 6, r = this.app.cam.right; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + this.r(0, 1), q = s * this.r(0.35, 1); this.mark('glint', at[0] + r.x * Math.cos(a) * q, at[1] + Math.sin(a) * q, at[2] + r.z * Math.cos(a) * q, 0, 0.05, 0, { size: s * this.r(0.14, 0.34), life: this.r(0.35, 0.6), color: o.color ?? '#d79b2c', from: 0.1, alpha: 1 }, (o.delay ?? 0) + i * 0.05); } if (!o.quiet) this.sound('sparkle', at, { gain: 0.45 }); }
  /** A note rises. i = which one of the scale it is, higher ones start higher. */
  note(at: V3, i = 0, o: FxOpts = {}): void { this.mark('note', at[0], at[1] + (i % 8) * 0.04, at[2], this.r(-0.12, 0.2), 0.55, 0, { size: o.size ?? 0.16, life: 1.2, color: o.color ?? this.ink(at), turn: this.r(-0.25, 0.25), from: 0.4 }, o.delay); this.mark('glint', at[0], at[1] + (i % 8) * 0.04, at[2], 0, 0.3, 0, { size: 0.13, life: 0.45, color: '#d79b2c', from: 0.1 }, o.delay); if (!o.quiet) this.sound('right', at, { gain: 0.5, pitch: [0, 2, 5, 7, 9, 12, 14, 17][i % 8] }); }
  /** A curl of smoke or steam. */
  smoke(at: V3, o: FxOpts = {}): void { for (let i = 0; i < (o.n ?? 3); i++) this.mark('smoke', at[0] + this.app.cam.right.x * this.r(-0.06, 0.06), at[1], at[2], this.r(-0.08, 0.08), (o.size ?? 0.35) * 1.5, 0, { size: (o.size ?? 0.35) * this.r(0.7, 1.1), life: 1.1, color: o.color ?? this.ink(at), alpha: 0.6, from: 0.3 }, (o.delay ?? 0) + i * 0.14); }

  // ───────────────────────────────────────── ground
  /** What a heavy or a light foot throws up. */
  dust(at: V3, surface = 'ground', o: FxOpts = {}): void {
    const s = o.size ?? 0.16; if (surface === 'water') { this.ring(at, { size: s * 2.2, quiet: true }); this.water(at, { size: s * 0.8, n: 4, quiet: true, floor: at[1] }); return; }
    if (surface === 'leaves' || surface === 'grass') { this.strew(at, { size: s, n: o.n ?? 2, floor: at[1] }, { shape: surface === 'leaves' ? 'maple' : 'slip', kind: 'matte', size: surface === 'leaves' ? 0.06 : 0.05, pull: 3, drag: 1.8, spin: 5, flutter: 0.05, life: 0.9, from: 1, to: 0 }, surface === 'leaves' ? LEAVES : GREEN, 4, 7); return; }
    const snow = surface === 'snow', id = 4 * (1 + (++this.seed % 60)); for (let i = 0, n = o.n ?? 3; i < n; i++) this.bit(true, at[0], at[1] + 0.02, at[2], this.r(-1, 1) * s * 3.5, s * this.r(1.2, 3), this.r(-0.5, 1) * s, { color: snow ? '#ffffff' : PAPER, kind: 'paper', size: s * this.r(0.22, 0.4), drag: 5, pull: snow ? 5 : 0, life: this.r(0.3, 0.5) + (o.floor === undefined ? 0 : 0.25), from: 0.4, to: 0.05, floor: o.floor ?? at[1], id }, o.delay);
  }
  private left = false; private lastX = 0; private lastZ = 0;
  /** Footprints and dust under everybody who walks. Connected to the event 'step', nobody has to call it. */
  step(who: string, surface: string, x: number, z: number): void {
    const c = this.ctx; if (!c) return; let a = null as (typeof c.actors)[number] | null; for (const q of c.actors) if (q.name === who) { a = q; break; } if (!a || !a.visible) return;
    const y = a.pos.y, fox = who === 'fox', yaw = a.yaw, soft = surface === 'snow' || surface === 'sand' || surface === 'paper' || surface === 'ground', white = c.reveal.strength(0) < 0.05; this.left = !this.left; const side = (this.left ? 1 : -1) * (fox ? 0.035 : 0.065), px = x + Math.cos(yaw) * side, pz = z - Math.sin(yaw) * side; D3[0] = px; D3[1] = y; D3[2] = pz;
    if (soft && a.prints && Math.hypot(px - this.lastX, pz - this.lastZ) > 0.12) { const snow = surface === 'snow'; this.marks.add(fox ? 'paw' : 'boot', px, y + 0.015, pz, 0, 0, 0, { lie: 'ground', size: fox ? 0.045 : 0.085, stretch: 1.35, turn: -yaw + Math.PI, life: snow || surface === 'sand' || white ? 26 : 7, color: snow ? '#7f93b8' : white ? SUMI : '#6b5a45', alpha: snow ? 0.42 : white ? 0.5 : 0.22, from: 0.85 }, this.rnd(), 0, true); this.lastX = px; this.lastZ = pz; }
    if (a.gait > 0.75 && !fox && surface !== 'stone' && surface !== 'wood') this.dust(D3, surface, { size: 0.10, n: 2 }); else if (surface === 'water') this.dust(D3, 'water', { size: 0.1 });
  }

  // ───────────────────────────────────────── things that move
  private readonly runs: Run[] = Array.from({ length: 5 }, () => ({ pos: null, x: 0, y: 0, z: 0, left: 0, kind: 'leaf', gap: 0.2, i: 0 }));
  /** Something flies (a leaf to its thing): it leaves a trail behind until it stops. Give it anything with a position. */
  trail(what: { readonly pos: Vector3 }, o: { kind?: 'leaf' | 'gold' | 'ink' | 'petal'; seconds?: number; every?: number } = {}): void {
    let r = this.runs[0]; for (const q of this.runs) { if (q.pos === what.pos || q.left <= 0) { r = q; break; } } r.pos = what.pos; r.x = what.pos.x; r.y = what.pos.y; r.z = what.pos.z; r.left = o.seconds ?? 1.2; r.kind = o.kind ?? 'leaf'; r.gap = o.every ?? 0.2; r.i = 0;
  }
  private follow(dt: number): void {
    for (let i = 0; i < this.runs.length; i++) {
      const r = this.runs[i], p = r.pos; if (!p || r.left <= 0) continue; r.left -= dt; const dx = p.x - r.x, dy = p.y - r.y, dz = p.z - r.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (r.left <= 0) { r.pos = null; continue; }
      if (d < r.gap) continue; const n = Math.min(4, Math.floor(d / r.gap));
      for (let k = 1; k <= n; k++) { const u = k / n; this.crumb(r, r.x + dx * u, r.y + dy * u, r.z + dz * u); } r.x = p.x; r.y = p.y; r.z = p.z;
    }
  }
  private crumb(r: Run, x: number, y: number, z: number): void {
    const n = r.i++, a = this.r(-0.12, 0.12), b = this.r(-0.05, 0.15);
    if (r.kind === 'ink') this.mark('blot', x, y + a, z, 0, -0.1, 0, INKDOT, 0); else this.bit(false, x, y + a, z, b, b, a, r.kind === 'gold' || n % 3 === 0 ? GOLDBIT : r.kind === 'petal' ? PETALBIT : LEAFBIT[n % 3], 0);
  }

  private quiet = -1;
  /** The wind stops: music and loops fall silent for a moment and come back by themselves. Does nothing while a scene is silent on its own account. */
  hush(seconds: number): void { const g = (audio as unknown as { still?: { gain: { value: number } } }).still; if (!g || g.gain.value < 0.9) return; audio.hush(0, 0.25); this.quiet = this.app.time + seconds; }
  private unhush(): void { if (this.quiet < 0) return; this.quiet = -1; audio.hush(1, 0.8); }

  // ───────────────────────────────────────── engine side
  update(dt: number): void { if (this.quiet > 0 && this.app.time > this.quiet) this.unhush(); this.follow(dt); this.blobs.update(); this.flakes.update(); this.marks.update(); this.winds.update(); this.signs?.update(); }
  clear(): void { this.unhush(); this.blobs.clear(); this.flakes.clear(); this.marks.clear(); this.winds.clear(); for (const r of this.runs) { r.pos = null; r.left = 0; } }
}
interface Run { pos: Vector3 | null; x: number; y: number; z: number; left: number; kind: string; gap: number; i: number }
const P2 = { x: 0, y: 0 }, D3: [number, number, number] = [0, 0, 0];
const INKDOT: MarkStyle = { size: 0.045, life: 0.7, alpha: 0.7, from: 0.6 };
const GOLDBIT: BitStyle = { shape: 'gold', kind: 'gold', color: '#e3b653', size: 0.034, pull: 0.7, drag: 1.5, spin: 6, flutter: 0.08, life: 1, from: 1, to: 0 }, PETALBIT: BitStyle = { shape: 'petal', kind: 'matte', color: '#f6cdd3', size: 0.05, pull: 0.5, drag: 1.5, spin: 3, flutter: 0.1, life: 1.2, from: 0.6, to: 0 };
const LEAFBIT: BitStyle[] = ['#cf4c28', '#e67c35', '#9bb062'].map((color) => ({ shape: 'leaf', kind: 'matte', color, size: 0.05, pull: 0.6, drag: 1.4, spin: 4, flutter: 0.1, life: 1.1, from: 0.6, to: 0 }));
