/**
 * The room behind the music. The music is made more than a second ahead, so its echoes can be laid behind it right here, in one large piece at a time: that costs
 * a tenth of what a browser needs, which has to do it 128 samples at a time, and nothing at all on the page. (Steps and voices cannot wait: they have ConvolverNodes, index.ts.)
 */
import { TAU } from './dsp.ts';

/** In-place FFT of complex numbers, always the same length, so that its tables are made once. */
class Fft {
  private c: Float64Array; private s: Float64Array; private rev: Uint32Array; readonly n: number;
  constructor(n: number) {
    this.n = n; this.c = new Float64Array(n / 2); this.s = new Float64Array(n / 2); this.rev = new Uint32Array(n); const bits = Math.round(Math.log2(n));
    for (let i = 0; i < n / 2; i++) { this.c[i] = Math.cos((TAU * i) / n); this.s[i] = -Math.sin((TAU * i) / n); } for (let i = 0; i < n; i++) this.rev[i] = (this.rev[i >> 1] >> 1) | ((i & 1) << (bits - 1));
  }
  run(re: Float64Array, im: Float64Array): void {
    const { n, c, s, rev } = this; for (let i = 0; i < n; i++) { const j = rev[i]; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let i = 0; i < n; i += 2) { const a = re[i], b = im[i], x = re[i + 1], y = im[i + 1]; re[i] = a + x; im[i] = b + y; re[i + 1] = a - x; im[i + 1] = b - y; }
    for (let len = 4, st = n >> 2; len <= n; len <<= 1, st >>= 1) { const h = len >> 1; for (let i = 0; i < n; i += len) for (let k = 0, w = 0; k < h; k++, w += st) { const a = i + k, b = a + h, p = re[b], q = im[b], x = p * c[w] - q * s[w], y = p * s[w] + q * c[w]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  }
}
/** Spectra of an impulse response in pieces of `size` samples, two channels. */
export interface Echo { size: number; re: Float32Array[][]; im: Float32Array[][] }
let fft: Fft | undefined; let zr = new Float64Array(0), zi = new Float64Array(0);
const tables = (size: number): Fft => { if (fft?.n !== size * 2) { fft = new Fft(size * 2); zr = new Float64Array(size * 2); zi = new Float64Array(size * 2); } return fft; };
/** Two real signals through one complex transform: left in the real part, right in the imaginary one, and apart again. */
function apart(size: number, lr: Float32Array, li: Float32Array, rr: Float32Array, ri: Float32Array): void {
  const n = size * 2; for (let k = 0; k <= size; k++) { const j = (n - k) & (n - 1), a = zr[k], b = zi[k], c = zr[j], d = zi[j]; lr[k] = (a + c) * 0.5; li[k] = (b - d) * 0.5; rr[k] = (b + d) * 0.5; ri[k] = (c - a) * 0.5; }
}
export function echo(ir: [Float32Array, Float32Array], size: number): Echo {
  const f = tables(size), e: Echo = { size, re: [[], []], im: [[], []] };
  for (let p = 0; p < ir[0].length; p += size) { zr.fill(0); zi.fill(0); zr.set(ir[0].subarray(p, p + size)); zi.set(ir[1].subarray(p, p + size)); f.run(zr, zi); const a = [0, 1, 2, 3].map(() => new Float32Array(size + 1)); apart(size, a[0], a[1], a[2], a[3]); e.re[0].push(a[0]); e.im[0].push(a[1]); e.re[1].push(a[2]); e.im[1].push(a[3]); }
  return e;
}
/** One piece of music goes in, its echoes and those of the pieces before it come out. */
export class Behind {
  private past: Float32Array[][] = []; private at = 0; private rest: [Float32Array, Float32Array]; private y: Float64Array[]; readonly e: Echo;
  constructor(e: Echo) { this.e = e; const { size } = e; for (let i = 0; i < e.re[0].length; i++) this.past.push([0, 1, 2, 3].map(() => new Float32Array(size + 1))); this.rest = [new Float32Array(size), new Float32Array(size)]; this.y = [0, 1, 2, 3].map(() => new Float64Array(size + 1)); }
  /** Adds into outL and outR. */
  run(l: Float32Array, r: Float32Array, outL: Float32Array, outR: Float32Array): void {
    const { e, past, rest, y } = this, { size } = e, f = tables(size), n = size * 2, P = past.length; zr.fill(0); zi.fill(0); zr.set(l); zi.set(r); f.run(zr, zi); this.at = (this.at + P - 1) % P; const now = past[this.at]; apart(size, now[0], now[1], now[2], now[3]);
    for (const x of y) x.fill(0);
    for (let p = 0; p < P; p++) { const x = past[(this.at + p) % P]; for (let q = 0; q < 2; q++) { const a = x[q * 2], b = x[q * 2 + 1], c = e.re[q][p], d = e.im[q][p], u = y[q * 2], v = y[q * 2 + 1]; for (let k = 0; k <= size; k++) { u[k] += a[k] * c[k] - b[k] * d[k]; v[k] += a[k] * d[k] + b[k] * c[k]; } } }
    // together again, and back: conjugate, transform, conjugate
    const [a, b, c, d] = y; for (let k = 0; k <= size; k++) { zr[k] = a[k] - d[k]; zi[k] = -(b[k] + c[k]); } for (let k = 1; k < size; k++) { zr[n - k] = a[k] + d[k]; zi[n - k] = b[k] - c[k]; }
    f.run(zr, zi); const g = 1 / n; for (let i = 0; i < size; i++) { outL[i] += zr[i] * g + rest[0][i]; outR[i] += -zi[i] * g + rest[1][i]; rest[0][i] = zr[i + size] * g; rest[1][i] = -zi[i + size] * g; }
  }
}
