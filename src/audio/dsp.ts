/** Small signal-processing toolbox. Pure functions and classes, no Web APIs: runs in the worker, in the page and in node. */

export const TAU = Math.PI * 2;
export const mtof = (m: number): number => 440 * Math.exp((m - 69) * 0.057762265046662105);
export const db = (x: number): number => Math.exp(x * 0.11512925464970229);
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** One-pole coefficient for a time constant in seconds. */
export const pole = (sec: number, sr: number): number => Math.exp(-1 / Math.max(1e-6, sec * sr));

/** Seeded random numbers, so that everything we play can be rendered and checked again bit for bit. */
export class Rng {
  s: number;
  constructor(seed = 1) { this.s = seed | 0; }
  /** 0..1 */
  u(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** a..b */
  r(a: number, b: number): number { return a + (b - a) * this.u(); }
  /** bell-shaped, about -1..1 */
  g(): number { return (this.u() + this.u() + this.u()) * (2 / 3) - 1; }
  i(n: number): number { return Math.floor(this.u() * n); }
  pick<T>(a: readonly T[]): T { return a[this.i(a.length)]; }
  chance(p: number): boolean { return this.u() < p; }
}

/** RBJ biquad, transposed direct form II. */
export class Biquad {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0; z1 = 0; z2 = 0;
  constructor(kind?: 'lp' | 'hp' | 'bp' | 'peak' | 'ls' | 'hs' | 'notch' | 'ap', f = 1000, q = 0.707, sr = 48000, gain = 0) { if (kind) this.set(kind, f, q, sr, gain); }
  set(kind: 'lp' | 'hp' | 'bp' | 'peak' | 'ls' | 'hs' | 'notch' | 'ap', f: number, q: number, sr: number, gain = 0): this {
    const w = TAU * clamp(f / sr, 1e-5, 0.49), c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (gain / 40);
    let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
    if (kind === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'notch') { b0 = 1; b1 = -2 * c; b2 = 1; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'ap') { b0 = 1 - al; b1 = -2 * c; b2 = 1 + al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'peak') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
    else {
      const k = 2 * Math.sqrt(A) * al, S = kind === 'ls' ? 1 : -1;
      b0 = A * (A + 1 - S * (A - 1) * c + k); b1 = S * 2 * A * (A - 1 - S * (A + 1) * c); b2 = A * (A + 1 - S * (A - 1) * c - k);
      a0 = A + 1 + S * (A - 1) * c + k; a1 = S * -2 * (A - 1 + S * (A + 1) * c); a2 = A + 1 + S * (A - 1) * c - k;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }
  tick(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
  run(b: Float32Array, from = 0, to = b.length): void {
    const { b0, b1, b2, a1, a2 } = this; let z1 = this.z1, z2 = this.z2;
    for (let i = from; i < to; i++) { const x = b[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; b[i] = y; }
    this.z1 = Math.abs(z1) < 1e-20 ? 0 : z1; this.z2 = Math.abs(z2) < 1e-20 ? 0 : z2;
  }
}

/** State-variable filter whose cutoff may move at every sample (topology-preserving transform). */
export class Svf {
  a = 0; b = 0; g = 0; k = 1; h = 0; lp = 0; bp = 0; hp = 0;
  set(f: number, q: number, sr: number): this {
    this.g = Math.tan(Math.PI * clamp(f / sr, 1e-5, 0.48)); this.k = 1 / q; this.h = 1 / (1 + this.g * (this.g + this.k));
    return this;
  }
  tick(x: number): void {
    const hp = (x - (this.g + this.k) * this.a - this.b) * this.h, v = this.g * hp, bp = v + this.a, w = this.g * bp;
    this.a = bp + v; this.lp = w + this.b; this.b = this.lp + w; this.bp = bp; this.hp = hp;
  }
}

/** Slow, bounded wandering, for everything that should feel alive. */
export class Drift {
  v = 0; t = 0; private r: Rng; private k: number;
  constructor(seed: number, hz: number, stepsPerSec: number) { this.r = new Rng(seed); this.k = Math.min(1, (hz * TAU) / stepsPerSec); this.v = this.t = this.r.g(); }
  step(): number { if (this.r.u() < this.k * 0.5) this.t = this.r.g(); this.v += (this.t - this.v) * this.k; return this.v; }
}

/** In-place radix-2 complex FFT. inverse=true also divides by n. */
export function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, an = ((inverse ? 1 : -1) * TAU) / len;
    const cw = new Float64Array(h), sw = new Float64Array(h);
    for (let k = 0; k < h; k++) { cw[k] = Math.cos(an * k); sw[k] = Math.sin(an * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) {
      const a = i + k, b = a + h, xr = re[b] * cw[k] - im[b] * sw[k], xi = re[b] * sw[k] + im[b] * cw[k];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
