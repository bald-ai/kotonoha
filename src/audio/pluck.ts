/**
 * Plucked strings: koto with ivory picks, koto played with the finger, the 17-string bass koto, shamisen.
 *
 * A string is a digital waveguide (extended Karplus-Strong): a delay line one period long, a loss filter that makes high partials die first,
 * an allpass for stiffness, and a third-order interpolated read so that it stays in tune and can be bent. Each note has TWO of them, slightly
 * detuned and with different decays, because a real string moves in two directions: a quick bloom, then the long slow-beating tail.
 * It is not excited with noise but with the wave a pick really leaves on a string plucked at a fraction `at` of its length:
 * a pulse of that width, rounded by the softness of the pick. That is what makes it sound like a string and not like a beep.
 */
import { Rng, TAU, clamp, mtof, smooth } from './dsp.ts';

export interface PluckTone {
  t1: number;     // T60 in seconds of the fundamental at A3
  t2: number;     // T60 at 5 kHz
  keep: number;   // how fast T60 falls with pitch (0 = same everywhere, 1 = halves per octave)
  at: number;     // where the string is plucked at A3, 0..0.5 of its length (small = near the bridge = bright); higher strings are shorter, so it grows with pitch
  edge: number;   // roundness of the pick in ms at a normal stroke (small = hard pick)
  click: number;  // pick noise
  slap: number;   // the plectrum hitting the body (shamisen)
  stiff: number;  // inharmonicity 0..0.5
  tail: number;   // level of the second polarisation
  long: number;   // how much longer that one rings
  beat: number;   // detuning of the two, Hz
  twang: number;  // cents of extra pitch right after a strong stroke
  buzz: number;   // sawari: the string grazing the neck
  body: [f: number, q: number, dB: number][]; dry: number; hp: number; lp: number;
}

export const TONES: Record<'koto' | 'finger' | 'bass' | 'shami', PluckTone> = {
  koto: { t1: 3.4, t2: 0.5, keep: 0.42, at: 0.06, edge: 0.032, click: 0.5, slap: 0.05, stiff: 0.12, tail: 0.3, long: 2.1, beat: 0.34, twang: 14, buzz: 0,
    body: [[104, 7, 1], [196, 9, 3], [287, 10, 2.5], [420, 9, 2], [655, 8, 0], [980, 7, -2], [1650, 5, -1], [2900, 3, 1]], dry: 0.75, hp: 82, lp: 9500 },
  finger: { t1: 3.8, t2: 0.34, keep: 0.42, at: 0.13, edge: 0.07, click: 0.14, slap: 0.02, stiff: 0.08, tail: 0.32, long: 2, beat: 0.28, twang: 5, buzz: 0,
    body: [[104, 7, 1], [196, 9, 3], [287, 10, 2.5], [420, 9, 1.5], [655, 8, 0], [980, 7, -2], [1900, 4, -2]], dry: 0.8, hp: 80, lp: 9000 },
  bass: { t1: 5.2, t2: 0.34, keep: 0.3, at: 0.11, edge: 0.1, click: 0.2, slap: 0.06, stiff: 0.2, tail: 0.3, long: 1.8, beat: 0.2, twang: 9, buzz: 0,
    body: [[72, 5, 2], [110, 7, 3], [178, 8, 2], [262, 8, 1], [410, 7, -1], [700, 6, -3]], dry: 0.85, hp: 42, lp: 5200 },
  shami: { t1: 1.15, t2: 0.24, keep: 0.35, at: 0.1, edge: 0.03, click: 0.6, slap: 0.9, stiff: 0.16, tail: 0.18, long: 1.9, beat: 0.5, twang: 22, buzz: 0.5,
    body: [[215, 5, 0], [330, 6, 4], [495, 6, 4], [760, 5, 3], [1150, 4, 1], [2300, 2.5, 2]], dry: 0.42, hp: 120, lp: 8200 },
};

/** Ornaments of the left hand and the pick, as they appear in the scores. */
export interface PluckArt {
  damp?: number;       // stop the string after so many seconds
  bend?: number;       // ato-oshi: press after the stroke, semitones up
  release?: number;    // oki-hanashi: starts bent up by this many semitones, then let go
  vib?: number;        // yuri: depth in cents
  harm?: boolean;      // flageolet: rings an octave higher, pure
  soft?: number;       // 0..1 rounder pick
}

const N = 2048, M = N - 1;

export class PluckVoice {
  on = false; level = 0; midi = -1;
  /** Kick for the body filter, set by start(): the plectrum (or finger) also hits the instrument. */
  slap = 0;
  private a = new Float32Array(N); private b = new Float32Array(N); private ex = new Float32Array(N * 2);
  private w = 0; private wait = 0; private ei = 0; private en = 0; private age = 0; private last = 0;
  private f = 220; private base = 0; private g = 0.99; private p = 0.1; private c = 0; private gb = 0.99; private pb = 0.1;
  private la = 0; private lb = 0; private xa = 0; private ya = 0; private xb = 0; private yb = 0; private step = 0;
  private tail = 0.3; private dBeat = 0; private art: PluckArt = {}; private tw = 0; private vibR = 5; private vibP = 0;
  private dampAt = Infinity; private dampT = 0.09; private ck = 0; private ckd = 0; private n1 = 1; private bz = 0; private env = 0;
  private sr: number; private rng: Rng;
  constructor(sr: number, seed: number) { this.sr = sr; this.rng = new Rng(seed); this.n1 = seed * 7919 + 13; }

  start(midi: number, vel: number, tone: PluckTone, art: PluckArt, wait: number): void {
    const { sr, rng, ex } = this;
    this.step = this.on ? this.last : 0; // stolen voice: fade its last value instead of cutting it
    this.a.fill(0); this.b.fill(0); this.la = this.lb = this.xa = this.ya = this.xb = this.yb = 0;
    this.midi = midi; this.on = true; this.wait = wait; this.art = art; this.age = 0; this.ei = 0; this.env = 0;
    this.dampAt = art.damp ? art.damp * sr : Infinity; this.dampT = 0.09;
    const f = mtof(midi + (art.harm ? 12 : 0)) * 2 ** ((rng.g() * 2.2) / 1200), P = sr / f;
    this.f = f;
    // losses: one time constant for the fundamental, another for 5 kHz
    const T = tone.t1 * (220 / f) ** tone.keep * (art.harm ? 1.25 : 1), T2 = Math.min(T * 0.6, tone.t2 * (art.harm ? 0.6 : 1));
    const w1 = (TAU * f) / sr, w2 = (TAU * Math.min(Math.max(5000, f * 2.5), sr * 0.4)) / sr;
    const loss = (t: number, t2: number): [number, number] => {
      const g1 = 10 ** (-3 / (f * t)), r = 10 ** (-3 / (f * t2)) / g1, r2 = r * r, k = 1 - r2 * Math.cos(w2);
      const p = r2 >= 0.999999 ? 0 : (k - Math.sqrt(Math.max(0, k * k - (1 - r2) ** 2))) / (1 - r2);
      return [Math.min(0.99999, (g1 * Math.sqrt(1 - 2 * p * Math.cos(w1) + p * p)) / (1 - p)), p];
    };
    [this.g, this.p] = loss(T, T2); [this.gb, this.pb] = loss(T * tone.long, T2 * 1.3);
    const c = (this.c = -tone.stiff * clamp(P / 220, 0.25, 1));
    const ap = (Math.atan2(Math.sin(w1), c + Math.cos(w1)) - Math.atan2(c * Math.sin(w1), 1 + c * Math.cos(w1))) / w1;
    this.base = Math.atan2(this.p * Math.sin(w1), 1 - this.p * Math.cos(w1)) / w1 + ap;
    this.tail = tone.tail; this.dBeat = tone.beat * rng.r(0.7, 1.35);
    this.tw = tone.twang * vel * vel; this.vibR = rng.r(4.6, 5.5); this.vibP = 0; this.bz = tone.buzz * clamp((62 - midi) / 14, 0.15, 1);
    // the shape the pick leaves on the string
    const n = Math.round(P), W = clamp(tone.at * (f / 220) ** 0.35 * rng.r(0.88, 1.14) * (art.harm ? 2.2 : 1), 0.02, 0.5) * P, soft = clamp(art.soft ?? 0, 0, 1);
    const edge = (tone.edge * (1 + soft * 2.5) * (art.harm ? 3 : 1) * (1.75 - 1.05 * vel) * sr) / 1000, q = Math.exp(-1 / Math.max(0.3, edge));
    this.en = Math.min(N * 2, n + Math.ceil(edge * 5) + 4);
    let s1 = 0, s2 = 0, e = 0;
    for (let i = 0; i < this.en; i++) {
      const x = i < n ? clamp(W - i, 0, 1) - W / n + rng.g() * 0.05 * tone.click * Math.exp(-i / (0.0025 * sr)) : 0;
      s1 = x + (s1 - x) * q; s2 = s1 + (s2 - s1) * q; ex[i] = s2; e += s2 * s2;
    }
    const amp = (0.2 * vel ** 1.5) / Math.sqrt(e / n + 1e-9);
    for (let i = 0; i < this.en; i++) ex[i] *= amp;
    this.ck = art.harm ? 0 : tone.click * 0.11 * vel ** 1.7 * (1 - soft * 0.8); this.ckd = Math.exp(-1 / (0.0016 * sr));
    this.slap = tone.slap * vel ** 1.4 * (1 - soft * 0.7);
    this.level = 0.05;
  }

  /** Damp the string `wait` samples from now; `sec` is the T60 under the finger. */
  stop(wait = 0, sec = 0.07): void { if (this.on && this.wait <= 0) { this.dampAt = Math.min(this.dampAt, this.age + wait); this.dampT = sec; } }

  /** Adds into out[0..n). */
  render(out: Float32Array, n: number): void {
    if (!this.on) return;
    const { a, b, ex, sr, art, c, tail, bz } = this, pa = this.p, pb = this.pb;
    let { w, la, lb, xa, ya, xb, yb, ck, n1, env, step } = this, i = 0, peak = 0, o = 0;
    if (step !== 0) { for (let j = 0; j < n; j++) { out[j] += step; step *= 0.975; } this.step = Math.abs(step) < 1e-6 ? 0 : step; }
    if (this.wait > 0) { i = Math.min(this.wait, n); this.wait -= i; }
    while (i < n) {
      const end = Math.min(n, i + 16), t = this.age / sr;
      let cents = this.tw * Math.exp(-t / 0.055);
      if (art.bend) cents += art.bend * 100 * smooth((t - 0.13) / 0.1);
      if (art.release) cents += art.release * 100 * (1 - smooth((t - 0.16) / 0.12));
      if (art.vib) { this.vibP += (TAU * this.vibR * (end - i)) / sr; cents += art.vib * clamp((t - 0.18) / 0.35, 0, 1) * Math.exp(-t / 1.6) * Math.sin(this.vibP); }
      const f = this.f * 2 ** (cents / 1200), dg = this.age >= this.dampAt ? 10 ** (-3 / (f * this.dampT)) : 1;
      const ga = this.g * (1 - pa) * dg, gb = this.gb * (1 - pb) * dg, d1 = Math.max(2, sr / f - this.base), d2 = Math.max(2, sr / (f + this.dBeat) - this.base);
      const D1 = d1 | 0, t1 = d1 - D1, D2 = d2 | 0, t2 = d2 - D2;
      const h0 = (-t1 * (t1 - 1) * (t1 - 2)) / 6, h1 = ((t1 + 1) * (t1 - 1) * (t1 - 2)) / 2, h2 = (-(t1 + 1) * t1 * (t1 - 2)) / 2, h3 = ((t1 + 1) * t1 * (t1 - 1)) / 6;
      const k0 = (-t2 * (t2 - 1) * (t2 - 2)) / 6, k1 = ((t2 + 1) * (t2 - 1) * (t2 - 2)) / 2, k2 = (-(t2 + 1) * t2 * (t2 - 2)) / 2, k3 = ((t2 + 1) * t2 * (t2 - 1)) / 6;
      this.age += end - i;
      for (; i < end; i++) {
        const e = this.ei < this.en ? ex[this.ei++] : 0;
        let r = w - D1, y = h0 * a[(r + 1) & M] + h1 * a[r & M] + h2 * a[(r - 1) & M] + h3 * a[(r - 2) & M];
        la = ga * y + pa * la; ya = c * la + xa - c * ya; xa = la;
        let v = ya + e; o = v;
        if (bz > 0) { // the string grazes the neck: its peaks are flattened and the scraping is heard
          const m = v < 0 ? -v : v; env = m > env ? m : env * 0.99985;
          const lim = env * (1 - 0.42 * bz); if (v > lim) { const over = v - lim; v = lim + over * 0.55; o = v + over * 1.6 * bz; }
        }
        a[w & M] = v;
        r = w - D2; y = k0 * b[(r + 1) & M] + k1 * b[r & M] + k2 * b[(r - 1) & M] + k3 * b[(r - 2) & M];
        lb = gb * y + pb * lb; yb = c * lb + xb - c * yb; xb = lb;
        const v2 = yb + e; b[w & M] = v2; w = (w + 1) | 0;
        o += v2 * tail;
        if (ck > 1e-5) { n1 ^= n1 << 13; n1 ^= n1 >>> 17; n1 ^= n1 << 5; o += n1 * 4.656e-10 * ck; ck *= this.ckd; }
        const m = o < 0 ? -o : o; if (m > peak) peak = m;
        out[i] += o;
      }
    }
    this.w = w; this.la = la; this.lb = lb; this.xa = xa; this.ya = ya; this.xb = xb; this.yb = yb; this.ck = ck; this.n1 = n1; this.env = env; this.last = o;
    if (this.wait <= 0) { this.level = this.age < 0.03 * sr ? Math.max(peak, 0.01) : peak; if (this.age > 0.03 * sr && peak < 1.2e-4 /* 60 dB below its stroke */) { this.on = false; this.level = 0; } }
  }
}
