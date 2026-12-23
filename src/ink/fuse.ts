// Characters melt together: 人 + 木 → 休. Every stroke of the parts slides, squeezes and settles into its place in the new
// character. Nothing fades and nothing is swapped: it is the same ink all the way.
//
//   const fuse = new Fusion(painter);
//   const sign = new InkGlyphs(fuse, 1); sign.add('', { position: [0, 2, 0], size: 1 }); fxScene.add(sign.mesh);
//   await fuse.play(['人', '木'], '休');            // call fuse.update(dt) every frame; it costs nothing when it is done
import { Vector4 } from 'three';
import type { InkSource } from './atlas.ts';
import type { InkTarget } from './gpu.ts';
import type { InkPainter, PaintOptions } from './painter.ts';
import { hash, SAMPLES, shapeGlyph, STRIDE } from './shape.ts';
import type { InkShape } from './shape.ts';
import { boundsOf, glyph } from './strokes.ts';
import type { GlyphDef } from './strokes.ts';

/** Where a part waits before the fusion, in units of the new character's square: centre (0.5, 0.5 = its middle, y down) and size. */
export interface FuseSeat { x: number; y: number; size: number }

/** One stroke's journey. Several threads may share a source (a stroke splits) or a goal (strokes run together). */
export interface Thread { part: number; from: number; to: number }
export interface FusePlan { parts: string[]; result: string; threads: Thread[]; seats: FuseSeat[]; meet: [number, number] }

const LEN = SAMPLES * STRIDE;
const DROPS = 14;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Which strokes of `result` belong to which part. Uses the components KanjiVG names, then order and size for what is left. */
export function seatStrokes(parts: string[], result: GlyphDef): number[][] {
  const free = new Set(result.strokes.map((_, i) => i)), out: (number[] | null)[] = parts.map(() => null);
  const take = (i: number, list: number[]) => { out[i] = list; for (const s of list) free.delete(s); };
  if (parts.length === 1) return [[...free]];
  // Longest parts first, so that 林 inside 森 is not eaten by a single 木.
  const order = parts.map((_, i) => i).sort((a, b) => glyph(parts[b]).strokes.length - glyph(parts[a]).strokes.length || a - b);
  for (const i of order) {
    const hit = result.components.find((c) => (c.el === parts[i] || c.orig === parts[i]) && c.strokes.every((s) => free.has(s)) && (c.strokes.length < result.strokes.length));
    if (hit) take(i, hit.strokes);
  }
  // The rest: strokes in writing order, dealt out in proportion.
  const left = parts.map((_, i) => i).filter((i) => !out[i]), strokes = [...free].sort((a, b) => a - b);
  let need = left.reduce((n, i) => n + glyph(parts[i]).strokes.length, 0), at = 0;
  left.forEach((i, k) => {
    const n = k === left.length - 1 ? strokes.length - at : Math.max(1, Math.min(strokes.length - at - (left.length - 1 - k), Math.round(((strokes.length - at) * glyph(parts[i]).strokes.length) / need)));
    need -= glyph(parts[i]).strokes.length;
    take(i, strokes.slice(at, at + n)); at += n;
  });
  // Strokes nobody claimed (the mark that turns 木 into 本) grow out of the nearest part.
  for (const s of [...free]) {
    const c = boundsOf(result.strokes, [s]);
    let best = 0, near = 9;
    out.forEach((list, i) => { if (!list?.length) return; const b = boundsOf(result.strokes, list), d = Math.hypot((b[0] + b[2] - c[0] - c[2]) / 2, (b[1] + b[3] - c[1] - c[3]) / 2); if (d < near) { near = d; best = i; } });
    out[best] = [...(out[best] ?? []), s].sort((a, b) => a - b); free.delete(s);
  }
  return out.map((l) => l ?? []);
}

/** Pairs the strokes of a part with their goals, in order, at least once each. */
export function pairStrokes(a: GlyphDef, ai: number[], b: GlyphDef, bi: number[]): [number, number][] {
  const n = ai.length, m = bi.length;
  if (!n || !m) return [];
  if (n === m) return ai.map((s, i) => [s, bi[i]]);
  const A = boundsOf(a.strokes, ai), B = boundsOf(b.strokes, bi);
  const norm = (d: GlyphDef, s: number, box: number[]) => { const c = d.strokes[s].curve, e = c.length, w = Math.max(0.1, box[2] - box[0]), h = Math.max(0.1, box[3] - box[1]); return [(c[0] - box[0]) / w, (c[1] - box[1]) / h, (c[e - 2] - box[0]) / w, (c[e - 1] - box[1]) / h]; };
  const cost = ai.map((s) => { const p = norm(a, s, A); return bi.map((t) => { const q = norm(b, t, B); return Math.hypot(p[0] - q[0], p[1] - q[1]) + Math.hypot(p[2] - q[2], p[3] - q[3]); }); });
  const best = cost.map((r) => r.map(() => Infinity)), back = cost.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    // one step in both, or the longer side repeats
    const opts = [i && j ? best[i - 1][j - 1] : i + j === 0 ? 0 : Infinity, n > m && i ? best[i - 1][j] : Infinity, m > n && j ? best[i][j - 1] : Infinity];
    const k = opts.indexOf(Math.min(...opts)); best[i][j] = opts[k] + cost[i][j]; back[i][j] = k;
  }
  const out: [number, number][] = [];
  for (let i = n - 1, j = m - 1; i >= 0 && j >= 0; ) { out.push([ai[i], bi[j]]); const k = back[i][j]; if (i + j === 0) break; if (k !== 2) i--; if (k !== 1) j--; }
  return out.reverse();
}

export function planFuse(parts: string[], result: string, seats?: FuseSeat[]): FusePlan {
  const r = glyph(result), homes = seatStrokes(parts, r), threads: Thread[] = [];
  parts.forEach((p, i) => { const g = glyph(p); for (const [from, to] of pairStrokes(g, g.strokes.map((_, k) => k), r, homes[i])) threads.push({ part: i, from, to }); });
  threads.sort((a, b) => a.to - b.to);
  const centre = homes.map((h) => { const b = h.length ? boundsOf(r.strokes, h) : [0.5, 0.5, 0.5, 0.5]; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; });
  // Without seats the parts wait on the side they will come from, almost full size. Something that goes inside a frame comes from the right.
  const box = homes.map((h) => (h.length ? boundsOf(r.strokes, h) : [0.4, 0.4, 0.6, 0.6])), inside = parts.length === 2 && box[1][0] > box[0][0] && box[1][2] < box[0][2] && box[1][1] > box[0][1];
  const wide = parts.length === 2 && (inside || Math.abs(centre[1][0] - centre[0][0]) >= Math.abs(centre[1][1] - centre[0][1]));
  const spread = seats ?? centre.map(([x, y], i) => {
    if (parts.length === 1) return { x: 0.5, y: 0.5, size: 1 };
    if (parts.length === 2) return wide ? { x: i ? 1.12 : -0.12, y: 0.5, size: 0.92 } : { x: 0.5, y: i ? 1.10 : -0.10, size: 0.92 };
    const dx = x - 0.5, dy = y - 0.5, d = Math.max(0.05, Math.hypot(dx, dy));
    return { x: 0.5 + (dx / d) * 0.60, y: 0.5 + (dy / d) * 0.56, size: 0.74 };
  });
  const meet: [number, number] = [centre.reduce((s, c) => s + c[0], 0) / centre.length, centre.reduce((s, c) => s + c[1], 0) / centre.length];
  return { parts, result, threads, seats: spread, meet };
}

/** A plan with its geometry: call frame(t) with t in seconds and paint `shape`. Allocates only here. */
export class FuseMotion {
  readonly shape: InkShape;
  readonly samples: number;
  /** Seconds from the first twitch until the ink lies still. */
  static readonly SECONDS = 1.35;
  /** When the parts touch. Good moment for a sound and for the world to answer. */
  static readonly CONTACT = 0.52;
  private readonly a: Float32Array;
  private readonly b: Float32Array;
  constructor(readonly plan: FusePlan, options: { thirst?: number; seed?: number } = {}) {
    const n = plan.threads.length, seed = options.seed ?? 5, thirst = options.thirst ?? 0.35, goal = shapeGlyph(glyph(plan.result), { seed, thirst });
    const starts = plan.parts.map((p, i) => shapeGlyph(glyph(p), { seed: seed + i, thirst }));
    this.a = new Float32Array(n * LEN); this.b = new Float32Array(n * LEN);
    plan.threads.forEach((t, k) => {
      this.a.set(starts[t.part].data.subarray(t.from * LEN, t.from * LEN + LEN), k * LEN);
      this.b.set(goal.data.subarray(t.to * LEN, t.to * LEN + LEN), k * LEN);
      const s = plan.seats[t.part];
      for (let i = 0; i < SAMPLES; i++) {
        const p = k * LEN + i * STRIDE;
        this.a[p] = s.x + (this.a[p] - 0.5) * s.size; this.a[p + 1] = s.y + (this.a[p + 1] - 0.5) * s.size;
        this.a[p + 2] *= s.size; this.a[p + 3] *= s.size; this.a[p + 7] = (this.a[p + 7] % 1) * s.size; this.b[p + 7] %= 1;
      }
    });
    this.samples = n * SAMPLES + DROPS * 2;
    this.shape = { data: new Float32Array(this.samples * STRIDE), strokes: n, times: new Float32Array(0), duration: 1, seed };
    this.frame(0);
  }

  /** Writes the picture at time t (seconds). Returns true while things still move. */
  frame(t: number): boolean {
    const { a, b, plan } = this, d = this.shape.data, C = FuseMotion.CONTACT, n = plan.threads.length;
    // Breathe out, rush in, press together a little too far, spring back.
    const lean = -0.055 * Math.sin(clamp(t / 0.20) * Math.PI) * (t < 0.2 ? 1 : 0);
    const after = Math.max(0, t - C), spring = after > 0 ? Math.exp(-after * 9) * Math.sin(after * 21) : 0;
    const wet = t < C ? smooth(0, 0.35, t) : Math.exp(-(t - C) * 2.1);
    for (let k = 0; k < n; k++) {
      const sx = plan.seats[plan.threads[k].part].x - 0.5, sy = plan.seats[plan.threads[k].part].y - 0.5, far = Math.hypot(sx, sy), seatX = far > 1e-3 ? sx / far : 0, seatY = far > 1e-3 ? sy / far : 1; // the way it comes from; what waits in the middle comes from below
      const late = 0.045 * hash(k, 7); // not all strokes start at once
      for (let i = 0; i < SAMPLES; i++) {
        const p = k * LEN + i * STRIDE, drag = 0.075 * (i / SAMPLES); // the end of a stroke follows its beginning like a tail
        const u = clamp((t - 0.17 - late - drag) / (C - 0.17 - 0.06)), e = u * u * (3 - 2 * u) * 0.35 + u ** 2.6 * 0.65 + (u >= 1 ? 0 : 0);
        const m = e + lean, flow = Math.sin(u * Math.PI);
        // sideways sway while the ink is liquid
        const sway = flow * 0.022 * Math.sin(i * 0.11 + k * 2.1 + t * 17);
        let x = a[p] + (b[p] - a[p]) * m - seatY * sway, y = a[p + 1] + (b[p + 1] - a[p + 1]) * m + seatX * sway;
        // the squeeze: pressed along the way they came, bulging across it
        if (spring) { const q = spring * 0.075, dx = x - 0.5, dy = y - 0.5, nx = seatX, ny = seatY, along = dx * nx + dy * ny, cross = -dx * ny + dy * nx; x = 0.5 + nx * along * (1 - q) - ny * cross * (1 + q * 0.55); y = 0.5 + ny * along * (1 - q) + nx * cross * (1 + q * 0.55); }
        d[p] = x; d[p + 1] = y;
        d[p + 2] = (a[p + 2] + (b[p + 2] - a[p + 2]) * e) * (1 - 0.20 * flow + 0.16 * Math.max(0, spring));
        d[p + 3] = a[p + 3] + (b[p + 3] - a[p + 3]) * e;
        d[p + 4] = (a[p + 4] + (b[p + 4] - a[p + 4]) * e) * (1 - 0.8 * wet);
        d[p + 5] = clamp(a[p + 5] + (b[p + 5] - a[p + 5]) * e + 0.45 * wet);
        d[p + 6] = wet > 0.02 ? 1 + Math.log(wet) / 5 : 0.2;      // how wet it looks: see InkGlyphs, wet = exp(-5 * age)
        d[p + 7] = k + (a[p + 7] + (b[p + 7] - a[p + 7]) * e);
      }
    }
    // A few drops jump out where the parts meet.
    for (let i = 0; i < DROPS; i++) {
      const p = (n * SAMPLES + i * 2) * STRIDE, life = 0.30 + 0.34 * hash(i, 1), u = (t - C + 0.03 - 0.05 * hash(i, 2)) / life;
      const an = hash(i, 3) * 6.283, far = (0.20 + 0.38 * hash(i, 4)) * (1 - (1 - clamp(u)) ** 2.4), r = u <= 0 || u >= 1 ? 0 : (0.0055 + 0.013 * hash(i, 5) ** 2) * smooth(0, 0.1, u) * (1 - smooth(0.62, 1, u));
      const x = plan.meet[0] + Math.cos(an) * (0.06 + far), y = plan.meet[1] + Math.sin(an) * (0.10 + far) + 0.10 * clamp(u) ** 2;
      for (let j = 0; j < 2; j++) {
        const q = p + j * STRIDE, s = j * r * 0.9;
        d[q] = x - Math.cos(an) * s; d[q + 1] = y - Math.sin(an) * s; d[q + 2] = Math.max(1e-5, r * (1 - 0.35 * j)); d[q + 3] = s; d[q + 4] = 0; d[q + 5] = 1; d[q + 6] = 1; d[q + 7] = r > 0 ? n + i + 0.1 : -1;
      }
    }
    return t < FuseMotion.SECONDS;
  }
}

/** Plays fusions into one ink buffer that InkGlyphs can show anywhere: on a wall, on a leaf, on the screen. */
export class Fusion implements InkSource {
  readonly target: InkTarget;
  readonly uniforms: InkSource['uniforms'];
  private motion: FuseMotion | null = null;
  private t = 0; private speed = 1; private dirty = false; private busy = false; private touched = false;
  private done: (() => void) | null = null; private onContact: (() => void) | null = null;
  private readonly options: PaintOptions;

  /** `room` = how far outside the new character's square the parts may start, in squares. */
  constructor(readonly painter: InkPainter, options: { size?: number; room?: number } = {}) {
    const size = options.size ?? 896, room = options.room ?? 0.72, t = this.target = painter.gpu.target(size, size, { half: true, mips: true });
    this.uniforms = { tInk: { get value() { return t.tex; }, set value(_) { /* follows the target */ } }, uInkGrid: { value: new Vector4(1, 1, room, 0) } };
    this.options = { pad: room, clock: 1, count: 0 };
  }
  /** InkGlyphs asks for this; there is only one picture. */
  slot(): number { return 0; }
  flush(): void {
    if (!this.dirty || !this.motion) return;
    this.dirty = false;
    this.options.count = this.motion.samples;
    this.painter.paint(this.motion.shape, this.target, null, this.options);
    this.painter.gpu.mips(this.target);
  }
  get playing(): boolean { return this.busy; }

  /** Shows the parts at rest, waiting. play() continues from here. */
  prepare(parts: string[], result: string, seats?: FuseSeat[]): void { this.motion = new FuseMotion(planFuse(parts, result, seats)); this.t = 0; this.dirty = true; this.busy = false; }
  /** Resolves when the new character lies still. `contact` is called when the parts touch. */
  play(parts: string[], result: string, o: { seats?: FuseSeat[]; speed?: number; contact?: () => void } = {}): Promise<void> {
    const m = this.motion;
    if (!m || this.t > 0 || m.plan.result !== result || m.plan.parts.join() !== parts.join() || o.seats) this.prepare(parts, result, o.seats);
    this.speed = o.speed ?? 1; this.busy = true; this.touched = false; this.onContact = o.contact ?? null;
    return new Promise((r) => { this.done = r; });
  }
  update(dt: number): void {
    if (!this.busy || !this.motion) return;
    this.t += Math.min(dt, 0.05) * this.speed;
    if (!this.touched && this.t >= FuseMotion.CONTACT) { this.touched = true; this.onContact?.(); }
    this.busy = this.motion.frame(this.t); this.dirty = true;
    if (!this.busy) { const f = this.done; this.done = null; f?.(); }
  }
  dispose(): void { this.painter.gpu.free(this.target); }
}
