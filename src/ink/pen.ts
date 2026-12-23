// The line under the brush right now, already in the painter's sample format. It only ever grows at its end, so drawing costs the same
// whether the line is short or long.
import { footWidth, STRIDE } from './shape.ts';
import type { InkShape } from './shape.ts';

const CAPACITY = 1400;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Pen implements InkShape {
  readonly data = new Float32Array(CAPACITY * STRIDE);
  readonly times = new Float32Array(0);
  strokes = 1; duration = 1; seed = 1;
  /** Samples so far. */
  n = 0;
  /** Travelled, in squares. */
  length = 0;
  private id = 0; private R = 0.04;

  /** A new stroke: `id` seeds the bristles, `width` is what this stroke should be about. */
  begin(id: number, width: number, seed: number, x: number, y: number, now: number): void {
    this.n = 0; this.length = 0; this.R = width / 2; this.id = id + Math.min(0.99, this.R * 8); this.seed = seed;
    this.add(x, y, 1, 0.7, 0, now);
  }
  /** The brush has moved. weight 1 = the usual width, speed in squares per second. */
  add(x: number, y: number, weight: number, pool: number, speed: number, now: number): void {
    if (this.n >= CAPACITY) return;
    const d = this.data, p = this.n * STRIDE;
    let foot = 1;
    if (this.n > 0) {
      const dx = x - d[p - STRIDE], dy = y - d[p - STRIDE + 1], l = Math.hypot(dx, dy);
      if (l < 1e-6) return;
      this.length += l; foot = footWidth(dx / l, dy / l);
      if (this.n === 1) d[p - STRIDE + 2] /= foot;
    }
    const s = this.length, W = this.R * 2;
    d[p] = x; d[p + 1] = y;
    d[p + 2] = (this.R * weight * (0.45 + 0.55 * smooth(0, W * 0.55, s + 0.003))) / foot;
    d[p + 3] = s;
    d[p + 4] = clamp(0.06 + 0.34 * smooth(1.2, 5, speed) + 0.24 * smooth(0.15, 1.3, s), 0, 1);
    d[p + 5] = Math.max(0.75 * Math.exp(-((s / (W * 0.8)) ** 2)), pool);
    d[p + 6] = now; d[p + 7] = this.id;
    this.n++;
  }
  /** Standing still: the ink spreads. */
  linger(dt: number): void {
    const p = (this.n - 1) * STRIDE, d = this.data;
    if (p < 0) return;
    d[p + 2] = Math.min(this.R * 1.75, d[p + 2] + this.R * dt * 0.75); d[p + 5] = Math.min(1, d[p + 5] + dt * 2.4);
  }
  /**
   * Writes `count` samples of this line at out[at], spaced like the stroke at like[at] (the ideal one), so that the two can be blended sample by sample.
   * Only the first `used` of the line counts; it covers the first `reach` of the ideal. What lies beyond piles up at the end: the ink runs on from there.
   */
  resample(out: Float32Array, at: number, count: number, like: Float32Array, used: number, reach: number): void {
    const d = this.data, n = this.n, L = Math.max(1e-6, this.length * used), whole = like[at + (count - 1) * STRIDE + 3];
    let j = 1;
    for (let i = 0; i < count; i++) {
      const p = at + i * STRIDE, f = like[p + 3] / whole / reach, s = L * Math.min(1, f);
      while (j < n - 1 && d[j * STRIDE + 3] < s) j++;
      const a = Math.max(0, j - 1) * STRIDE, b = Math.min(n - 1, j) * STRIDE, seg = d[b + 3] - d[a + 3], m = seg > 1e-7 ? clamp((s - d[a + 3]) / seg, 0, 1) : 0;
      for (let c = 0; c < 7; c++) out[p + c] = d[a + c] + (d[b + c] - d[a + c]) * m;
      out[p + 7] = this.id;
      if (f > 1.0001) out[p + 2] *= 0.35;
    }
  }
}
