/**
 * The game's one brush, on a 2D canvas, for everything written in the interface. It uses the same strokes and the same hand as the
 * signs in the world (src/ink/shape.ts), so 木 in the Leafbook is the 木 she saw on the stone.
 *
 *   const c = inkGlyph('木', 120);                         // a canvas, ready to put into the page (cached drawing, new element)
 *   drawInk(ctx, '木', x, y, size, { color: '#241f26' });  // onto your own canvas
 *   const w = new InkWriter(ctx, '言', x, y, size); w.to(0.4) // half written; only draws what is new
 *
 * Drawing happens once per picture, never per frame.
 *
 * All these canvases ask for `willReadFrequently`: then they live in main memory and leave the graphics card alone. After a reset of the card they
 * paint themselves again (src/core/keep.ts).
 */
import { glyph, hasGlyph, shapeGlyph, type InkShape } from '../ink';
import { keep } from '../core/keep';
import { FOOT_ANGLE, FOOT_RATIO, SAMPLES, STRIDE, hash } from '../ink/shape';

const CA = Math.cos(FOOT_ANGLE), SA = Math.sin(FOOT_ANGLE), K = 1 / FOOT_RATIO;
export const SUMI = '#241f26';

export interface BrushOptions {
  color?: string;
  /** Another number, another time the same hand wrote it. */
  seed?: number;
  /** 1 = the brush of the world. A little heavier for small sizes by default. */
  weight?: number;
  /** 0 = wet brush, 1 = running dry. */
  thirst?: number;
  /** Show the hairs of the brush. Default: from 40 px up. */
  hairs?: boolean;
}

const shapes = new Map<string, InkShape>();
function shape(char: string, o: BrushOptions, px: number): InkShape {
  const weight = o.weight ?? (px < 34 ? 1.16 : px < 60 ? 1.08 : 1), key = `${char}|${o.seed ?? 1}|${weight}|${o.thirst ?? 0.35}`;
  let s = shapes.get(key);
  if (!s) { s = shapeGlyph(glyph(char), { seed: o.seed ?? 1, weight, thirst: o.thirst ?? 0.35 }); if (shapes.size > 400) shapes.clear(); shapes.set(key, s); }
  return s;
}

const noise = (x: number, seed: number): number => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return hash(i, seed, 11) * (1 - t) + hash(i + 1, seed, 11) * t; };
const noise2 = (x: number, y: number, seed: number): number => { const j = Math.floor(y), f = y - j, t = f * f * (3 - 2 * f); return noise(x, seed + j * 131) * (1 - t) + noise(x, seed + (j + 1) * 131) * t; };

/** Goes to brush space: there the slanted footprint of the brush is a plain circle. */
function enter(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.transform(CA, SA, -SA / K, CA / K, 0, 0);
}
/** Samples a..b of one stroke as one filled shape. */
function body(ctx: CanvasRenderingContext2D, d: Float32Array, base: number, a: number, b: number, seed: number, rough: number, step = 1): void {
  ctx.beginPath();
  let pu = 0, pv = 0, pl = 0, pr = 0, pnx = 0, pny = 0, has = false;
  for (let n = a; ; n += step) {
    const i = Math.min(b, n);
    const p = base + i * STRIDE, x = d[p], y = d[p + 1], u = CA * x + SA * y, v = (-SA * x + CA * y) * K, r = d[p + 2], s = d[p + 3] / Math.max(0.004, r);
    const q = base + Math.min(SAMPLES - 1, i + 1) * STRIDE, o = base + Math.max(0, i - 1) * STRIDE;
    const dx = d[q] - d[o], dy = d[q + 1] - d[o + 1], du = CA * dx + SA * dy, dv = (-SA * dx + CA * dy) * K, l = Math.hypot(du, dv) || 1, nx = -dv / l, ny = du / l;
    const w = rough * (0.05 + 0.2 * d[p + 4]), rl = r * (1 + (noise(s * 0.9, seed) - 0.5) * w), rr = r * (1 + (noise(s * 0.9 + 40, seed + 7) - 0.5) * w);
    ctx.moveTo(u + r * 0.985, v); ctx.arc(u, v, r * 0.985, 0, 6.2832);
    if (has) {
      // Always wind the same way, so overlapping pieces add up instead of cancelling out.
      const ax = pu + pnx * pl, ay = pv + pny * pl, bx = u + nx * rl, by = v + ny * rl, cx = u - nx * rr, cy = v - ny * rr, ex = pu - pnx * pr, ey = pv - pny * pr;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay) + (cx - ax) * (ey - ay) - (ex - ax) * (cy - ay);
      if (area >= 0) { ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.lineTo(ex, ey); } else { ctx.moveTo(ex, ey); ctx.lineTo(cx, cy); ctx.lineTo(bx, by); ctx.lineTo(ax, ay); }
      ctx.closePath();
    }
    pu = u; pv = v; pl = rl; pr = rr; pnx = nx; pny = ny; has = true;
    if (i >= b) break;
  }
  ctx.fill();
}
/** Where the brush runs dry its hairs part: thin tracks of paper along the stroke. */
function hairs(ctx: CanvasRenderingContext2D, d: Float32Array, base: number, a: number, b: number, seed: number, px: number): void {
  const n = Math.max(5, Math.min(15, Math.round(px / 11)));
  ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'butt';
  for (let h = 0; h < n; h++) {
    const c = ((h + 0.5 + (hash(h, seed, 5) - 0.5) * 0.7) / n) * 2 - 1;
    let pu = 0, pv = 0, has = false;
    for (let i = a; i <= b; i++) {
      const p = base + i * STRIDE, x = d[p], y = d[p + 1], r = d[p + 2], q = base + Math.min(SAMPLES - 1, i + 1) * STRIDE, o = base + Math.max(0, i - 1) * STRIDE;
      const dx = d[q] - d[o], dy = d[q + 1] - d[o + 1], du = CA * dx + SA * dy, dv = (-SA * dx + CA * dy) * K, l = Math.hypot(du, dv) || 1;
      const u = CA * x + SA * y - (dv / l) * c * r, v = (-SA * x + CA * y) * K + (du / l) * c * r;
      const R = Math.max(0.02, (d[p + 7] - Math.floor(d[p + 7])) / 8), along = d[p + 3] / R, dry = d[p + 4], pool = d[p + 5];
      const track = noise2(along * 0.16 + seed, c * 3.1, seed) * 0.45 + noise2(along * 0.34 + seed, c * 9 + 4, seed + 3) * 0.55;
      const gap = dry * 1.12 - 0.13 + 0.12 * dry * c * c - track, faint = (0.42 - track) * 0.4 * (1 - pool);
      const k = Math.max(gap > 0 ? Math.min(1, gap * 5) : 0, faint > 0 ? faint : 0);
      if (has && k > 0.03) { ctx.globalAlpha = Math.min(0.95, k); ctx.lineWidth = (r * 2 * 0.95) / n; ctx.beginPath(); ctx.moveTo(pu, pv); ctx.lineTo(u, v); ctx.stroke(); }
      pu = u; pv = v; has = true;
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

let pad: HTMLCanvasElement | null = null;
/** Every stroke is made on its own sheet first: the hairs of one must not scratch the other. */
function sheet(px: number): CanvasRenderingContext2D {
  pad ??= document.createElement('canvas');
  const n = Math.ceil(px * 1.3); if (pad.width < n || pad.height < n) pad.width = pad.height = Math.max(n, pad.width); /* (a new canvas is 300 x 150: signs between 116 and 230 px lost their feet) */
  const c = pad.getContext('2d', { willReadFrequently: true })!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, pad.width, pad.height); return c;
}

/** Every sign of the game, and our own small drawings, which have private names from U+E000 (src/game/doodles.ts). */
export function canWrite(char: string): boolean { return hasGlyph(char) || (char >= '\ue000' && char <= '\uf8ff'); }

/** Writes one character into the square at x, y. Returns false if the brush does not know it. */
export function drawInk(ctx: CanvasRenderingContext2D, char: string, x: number, y: number, size: number, o: BrushOptions = {}): boolean {
  if (!canWrite(char)) return false;
  const s = shape(char, o, size), dry = o.hairs ?? size >= 40, ink = o.color ?? SUMI, m = size * 0.15, step = size < 46 ? 3 : size < 110 ? 2 : 1; // small signs need fewer points
  for (let i = 0; i < s.strokes; i++) {
    const base = i * SAMPLES * STRIDE, seed = (o.seed ?? 1) * 131 + i * 17;
    if (!dry) { ctx.fillStyle = ink; enter(ctx, x, y, size); body(ctx, s.data, base, 0, SAMPLES - 1, seed, 1, step); ctx.restore(); continue; }
    const c = sheet(size);
    c.fillStyle = ink; enter(c, m, m, size); body(c, s.data, base, 0, SAMPLES - 1, seed, 1, step); hairs(c, s.data, base, 0, SAMPLES - 1, seed, size); c.restore();
    ctx.drawImage(pad!, 0, 0, size * 1.3, size * 1.3, x - m, y - m, size * 1.3, size * 1.3);
  }
  return true;
}

/** Writes a character bit by bit: call to(k) with a growing k, 0..1. Only the new piece of the line is drawn. */
export class InkWriter {
  private readonly s: InkShape;
  private stroke = 0;
  private sample = 0;
  readonly seconds: number;
  constructor(private ctx: CanvasRenderingContext2D, char: string, private x: number, private y: number, private size: number, private o: BrushOptions = {}) {
    this.s = shape(char, o, size); this.seconds = this.s.duration;
  }
  to(k: number): void {
    const s = this.s, t = k >= 1 ? 1e9 : k * s.duration;
    this.ctx.fillStyle = this.o.color ?? SUMI;
    while (this.stroke < s.strokes) {
      const base = this.stroke * SAMPLES * STRIDE; let e = this.sample;
      while (e < SAMPLES - 1 && s.data[base + (e + 1) * STRIDE + 6] <= t) e++;
      const seed = (this.o.seed ?? 1) * 131 + this.stroke * 17;
      if (e > this.sample) { enter(this.ctx, this.x, this.y, this.size); body(this.ctx, s.data, base, this.sample, e, seed, 1); this.ctx.restore(); }
      if (e < SAMPLES - 1) { this.sample = e; return; }
      this.stroke++; this.sample = 0;
      if (this.stroke < s.strokes && s.times[this.stroke * 2] > t) return;
    }
  }
  /** Lay the finished character, with the hairs of the brush, over the plain one. */
  finish(): void { this.to(1); }
}

const pictures = new Map<string, HTMLCanvasElement>();
const RATIO = (): number => Math.min(3, Math.max(1, (typeof window === 'undefined' ? 1 : window.devicePixelRatio) || 1));

/**
 * One character as a small canvas of `size` CSS pixels (shown a little larger than its square, so that long strokes are not cut off).
 * Drawings are cached; the element is yours.
 */
export function inkGlyph(char: string, size: number, o: BrushOptions = {}): HTMLCanvasElement {
  const px = Math.round(size * RATIO()), key = `${char}|${px}|${o.color ?? ''}|${o.seed ?? 1}|${o.weight ?? ''}|${o.thirst ?? ''}|${o.hairs ?? ''}`;
  const paint = (to: HTMLCanvasElement): void => {
    const c = to.getContext('2d', { willReadFrequently: true })!; c.clearRect(0, 0, to.width, to.height);
    if (!drawInk(c, char, px * 0.12, px * 0.12, px, o)) { c.fillStyle = o.color ?? SUMI; c.font = `600 ${px * 0.94}px Klee, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(char, px * 0.62, px * 0.64); }
  };
  let pic = pictures.get(key);
  if (!pic) {
    pic = document.createElement('canvas'); pic.width = pic.height = Math.ceil(px * 1.24);
    paint(pic); keep(pic, () => paint(pic!));
    if (pictures.size > 260) pictures.delete(pictures.keys().next().value!);
    pictures.set(key, pic);
  }
  const e = document.createElement('canvas'); e.width = e.height = pic.width; e.className = 'ink-glyph';
  e.style.width = e.style.height = `${size * 1.24}px`; e.style.margin = `${-size * 0.12}px`;
  e.getContext('2d', { willReadFrequently: true })!.drawImage(pic, 0, 0); keep(e, () => paint(e));
  e.setAttribute('role', 'img'); e.setAttribute('aria-label', char); e.lang = 'ja';
  return e;
}
/** Throw drawings away (after the blindfold swap or a change of screen sharpness). */
export function forgetInk(): void { shapes.clear(); pictures.clear(); }

/** One free stroke (pad.ts): SAMPLES samples in units of `size`. `px` = how wide the line is on the canvas. */
export function paintStroke(ctx: CanvasRenderingContext2D, d: Float32Array, x: number, y: number, size: number, color: string, seed: number, px: number): void {
  ctx.fillStyle = color; enter(ctx, x, y, size); body(ctx, d, 0, 0, SAMPLES - 1, seed * 17, 1); ctx.restore();
  if (px < 5) return;
  // The hairs may only scratch this stroke, not what lies under it: paper-coloured streaks would need a sheet of their own, so thin gaps are enough here.
}

/** Draws a moving character (FuseMotion in src/ink/fuse.ts) onto a canvas: call every frame of the animation with the samples it hands out. */
export function drawSamples(ctx: CanvasRenderingContext2D, data: Float32Array, strokes: number, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color; enter(ctx, x, y, size);
  for (let i = 0; i < strokes; i++) body(ctx, data, i * SAMPLES * STRIDE, 0, SAMPLES - 1, 7 + i * 17, 0.7);
  ctx.restore();
}
