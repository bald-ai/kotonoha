/**
 * Writing by hand, with the game's brush: the note on the back of the letter, and her answer after the end. Mouse, finger or pen.
 *
 *   const pad = new BrushPad(host, { ratio: 1.5, strokes: gift().drawing, change: (s) => … });   pad.undo(); pad.clear(); pad.strokes
 *   drawNote(ctx, strokes, x, y, width)                                                          the same writing, anywhere, at any size
 *
 * A stroke is a flat list x, y, p, x, y, p … in units of the sheet's width; p = how hard the brush was pressed, 0..1.
 */
import { keep } from '../core/keep';
import { SAMPLES, STRIDE } from '../ink/shape';
import { paintStroke, SUMI } from './brush';
import { el } from './dom';
import type { Stroke } from './gift';

export interface PadOptions {
  /** Width : height of the sheet. */ ratio?: number;
  strokes?: readonly Stroke[]; color?: string;
  /** Thickness of the line in units of the width. */ weight?: number;
  change?: (all: readonly Stroke[]) => void;
  /** While the brush is on the paper, 0..1: for the sound of it. */ speed?: (v: number) => void;
}

/** Turns the raw line into brush movement: smooth, pointed where it lands and leaves, thinner when quick, running dry at the end. */
function samples(s: Stroke, weight: number): Float32Array {
  const n = Math.floor(s.length / 3), out = new Float32Array(SAMPLES * STRIDE), X: number[] = [], Y: number[] = [], P: number[] = [], S: number[] = [0];
  for (let i = 0; i < n; i++) { X.push(s[i * 3]); Y.push(s[i * 3 + 1]); P.push(s[i * 3 + 2]); if (i) S.push(S[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1])); }
  const L = S[n - 1], dot = L < weight * 0.8;
  for (let i = 0, k = 0; i < SAMPLES; i++) {
    const want = (L * i) / (SAMPLES - 1); while (k < n - 2 && S[k + 1] < want) k++;
    const f = L > 0 ? Math.min(1, Math.max(0, (want - S[k]) / Math.max(1e-9, S[k + 1] - S[k]))) : 0, a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), c = Math.min(n - 1, k + 2), o = i * STRIDE, u = SAMPLES > 1 ? i / (SAMPLES - 1) : 0;
    const cr = (q: number[]) => { const p0 = q[a], p1 = q[k], p2 = q[b], p3 = q[c]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
    const p = P[k] + (P[b] - P[k]) * f, land = dot ? 1 : Math.min(1, 0.45 + want / (weight * 1.1)), left = dot ? 1 : Math.min(1, 0.12 + (L - want) / (weight * 2.6)), r = weight * 0.5 * (0.35 + 0.95 * p) * land * left;
    out[o] = dot ? X[0] + (u - 0.5) * weight * 0.24 : cr(X); out[o + 1] = dot ? Y[0] + (u - 0.5) * weight * 0.3 : cr(Y); out[o + 2] = Math.max(weight * 0.03, r); out[o + 3] = want; out[o + 4] = Math.min(0.75, (want / (weight * 60)) * (1.15 - p) + (1 - left) * 0.35); out[o + 5] = Math.max(0, 0.6 - want / weight); out[o + 6] = u; out[o + 7] = Math.min(0.99, weight * 4);
  }
  return out;
}
export function drawNote(ctx: CanvasRenderingContext2D, strokes: readonly Stroke[], x: number, y: number, width: number, o: { color?: string; weight?: number } = {}): void {
  strokes.forEach((s, i) => { if (s.length >= 3) paintStroke(ctx, samples(s, o.weight ?? 0.016), x, y, width, o.color ?? SUMI, 3 + i, width * (o.weight ?? 0.016)); });
}
/** Lowest point of a drawing, in units of the width: how much room it needs. */
export const noteHeight = (strokes: readonly Stroke[]): number => { let h = 0; for (const s of strokes) for (let i = 1; i < s.length; i += 3) h = Math.max(h, s[i]); return h; };

export class BrushPad {
  readonly root = el('div', 'pad');
  private readonly still = el('canvas', 'pad-ink'); private readonly wet = el('canvas', 'pad-ink');
  strokes: number[][];
  private now: number[] | null = null; private id = -1; private px = 0; private py = 0; private pt = 0; private press = 0.5; private queued = false;
  private w = 1; private k = 1; private box: DOMRect | null = null;
  constructor(host: HTMLElement, private readonly o: PadOptions = {}) {
    this.strokes = (o.strokes ?? []).map((s) => [...s]); this.root.append(this.still, this.wet); this.root.style.aspectRatio = String(o.ratio ?? 1.5); host.append(this.root); keep(this.still, () => this.paint(this.still, this.strokes));
    const r = this.root; r.tabIndex = -1;
    r.addEventListener('pointerdown', (e) => { if (this.id >= 0 || e.button) return; e.preventDefault(); this.id = e.pointerId; this.box = r.getBoundingClientRect(); try { r.setPointerCapture(e.pointerId); } catch { /* synthetic */ } this.now = []; this.press = e.pointerType === 'pen' ? e.pressure : 0.75; this.px = NaN; this.point(e); });
    r.addEventListener('pointermove', (e) => { if (e.pointerId !== this.id) return; const all = e.getCoalescedEvents?.() ?? []; if (all.length) for (const q of all) this.point(q); else this.point(e); });
    const up = (e: PointerEvent) => { if (e.pointerId !== this.id) return; this.id = -1; const s = this.now; this.now = null; this.o.speed?.(0); if (s && s.length) { this.strokes.push(s); this.paint(this.still, [s]); this.clean(this.wet); this.o.change?.(this.strokes); } };
    r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(r);
  }
  /** Quick strokes are thin, slow ones are full; a pen says it itself. */
  private point(e: PointerEvent): void {
    const b = this.box!, x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.width, s = this.now!, t = e.timeStamp;
    if (!Number.isNaN(this.px)) { const d = Math.hypot(x - this.px, y - this.py); if (d < 0.0035) return; const v = d / Math.max(1, t - this.pt) * 1000; const want = e.pointerType === 'pen' ? e.pressure : Math.max(0.22, 1 - v * 0.42); this.press += (want - this.press) * 0.35; this.o.speed?.(Math.min(1, v * 0.6)); }
    this.px = x; this.py = y; this.pt = t; s.push(Math.round(x * 2000) / 2000, Math.round(y * 2000) / 2000, Math.round(this.press * 100) / 100);
    if (!this.queued) { this.queued = true; requestAnimationFrame(() => { this.queued = false; if (this.now) { this.clean(this.wet); this.paint(this.wet, [this.now]); } }); }
  }
  private clean(c: HTMLCanvasElement): void { c.getContext('2d', { willReadFrequently: true })!.clearRect(0, 0, c.width, c.height); }
  private paint(c: HTMLCanvasElement, s: readonly Stroke[]): void { drawNote(c.getContext('2d', { willReadFrequently: true })!, s, 0, 0, this.w * this.k, { color: this.o.color, weight: this.o.weight }); }
  private fit(): void { const w = this.root.clientWidth, h = this.root.clientHeight; if (w < 2) return; this.w = w; this.k = Math.min(3, Math.max(1, devicePixelRatio || 1)); for (const c of [this.still, this.wet]) { c.width = Math.round(w * this.k); c.height = Math.round(h * this.k); } this.paint(this.still, this.strokes); }
  undo(): void { this.strokes.pop(); this.clean(this.still); this.paint(this.still, this.strokes); this.o.change?.(this.strokes); }
  clear(): void { this.strokes = []; this.clean(this.still); this.o.change?.(this.strokes); }
  get empty(): boolean { return !this.strokes.length; }
}
