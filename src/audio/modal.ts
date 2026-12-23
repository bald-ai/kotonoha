/**
 * Things that ring: temple bell, singing bowls (rin), glass wind chimes (furin), celesta, music box, wooden bars, water-drop jar, small gongs.
 *
 * Each partial is one decaying resonator, and most of them are pairs a fraction of a hertz apart: no bell is perfectly round,
 * and that is where the slow "wan… wan… wan…" of a temple bell comes from. The ratios of the big bell are nudged towards fifths and fourths
 * so that it can sit inside a pentatonic scale without fighting it.
 */
import { Rng, TAU, clamp, db, mtof } from './dsp.ts';

export interface BellTone {
  p: [ratio: number, dB: number, t60: number][];
  split: number;    // Hz between the two halves of a partial (0 = single)
  soft: number;     // ms of contact of the mallet: longer = darker
  hit: [dB: number, hz: number, ms: number]; // the knock itself
  wide: number;     // 0..1 how far the partials spread left and right
  keep: number;     // T60 falls with pitch: (ref/f)^keep
  ref: number;      // midi note the T60s are given for
}
export const BELLS = {
  bonsho: { p: [[1, 0, 21], [1.503, -7, 13], [2.008, -3, 12], [2.52, -14, 8], [2.68, -9, 8], [3.02, -10, 7], [3.61, -15, 5], [4.05, -13, 4.6], [4.86, -17, 3.4], [5.94, -19, 2.5], [6.97, -23, 1.8], [8.3, -26, 1.2], [9.9, -30, 0.8]], split: 0.55, soft: 3.2, hit: [-17, 240, 45], wide: 0.35, keep: 0.4, ref: 45 },
  rin: { p: [[1, 0, 8], [2.71, -8, 4.6], [5.07, -17, 2.2], [7.9, -27, 1], [11.3, -36, 0.5]], split: 0.9, soft: 0.5, hit: [-34, 2600, 6], wide: 0.3, keep: 0.5, ref: 74 },
  furin: { p: [[1, 0, 1.3], [1.004, -6, 1], [2.31, -7, 0.6], [3.86, -11, 0.34], [5.2, -15, 0.2], [7.4, -21, 0.09]], split: 5, soft: 0.05, hit: [-24, 6500, 2], wide: 0.2, keep: 0.4, ref: 98 },
  celesta: { p: [[1, 0, 2.4], [2.76, -25, 0.6], [4.0, -17, 0.55], [5.42, -27, 0.28], [8.9, -33, 0.1]], split: 0.25, soft: 0.42, hit: [-30, 900, 7], wide: 0.15, keep: 0.65, ref: 76 },
  box: { p: [[1, 0, 2.6], [2.003, -19, 1.6], [3.01, -27, 0.9], [6.27, -15, 0.32], [11.2, -30, 0.1], [17.5, -27, 0.05]], split: 0.5, soft: 0.1, hit: [-26, 3800, 3], wide: 0.15, keep: 0.6, ref: 79 },
  wood: { p: [[1, 0, 0.42], [3.93, -13, 0.1], [9.4, -22, 0.035]], split: 0, soft: 0.5, hit: [-20, 700, 8], wide: 0.05, keep: 0.6, ref: 67 },
  // ringing stones: sanukite, the "kan-kan" stones of Shikoku, struck with a small wooden hammer
  ishi: { p: [[1, 0, 2.1], [2.73, -11, 0.9], [5.31, -19, 0.42], [8.6, -27, 0.18]], split: 0.5, soft: 0.16, hit: [-15, 2700, 5], wide: 0.2, keep: 0.5, ref: 76 },
  jar: { p: [[1, 0, 1.1], [2.02, -13, 0.6], [3.42, -19, 0.35], [5.1, -26, 0.2]], split: 1.6, soft: 0.4, hit: [-40, 1500, 3], wide: 0.35, keep: 0.4, ref: 76 },
  kane: { p: [[1, 0, 0.9], [1.483, -4, 0.7], [2.09, -6, 0.6], [2.57, -8, 0.45], [3.24, -10, 0.36], [4.17, -13, 0.25], [5.6, -17, 0.15]], split: 6, soft: 0.12, hit: [-20, 3000, 4], wide: 0.1, keep: 0.4, ref: 86 },
} satisfies Record<string, BellTone>;
export type BellName = keyof typeof BELLS;

const K = 28;
export class ModalVoice {
  on = false; level = 0; midi = -1;
  private n = 0; private c = new Float64Array(K); private r = new Float64Array(K); private y1 = new Float64Array(K); private y2 = new Float64Array(K); private gl = new Float64Array(K); private gr = new Float64Array(K);
  private wait = 0; private age = 0; private hk = 0; private hd = 0; private hc = 0; private hr = 0; private h1 = 0; private h2 = 0; private n1: number; private rng: Rng; private sr: number;
  constructor(sr: number, seed: number) { this.sr = sr; this.rng = new Rng(seed); this.n1 = seed * 104729 + 1; }

  /** pan -1..1; damp shortens every T60 to at most that many seconds. */
  start(midi: number, vel: number, tone: BellTone, wait = 0, pan = 0, damp = 99): void {
    const { sr, rng } = this, f = mtof(midi) * Math.exp(rng.g() * 0.0009), kt = (mtof(tone.ref) / f) ** tone.keep;
    let k = 0, sum = 0;
    for (let j = 0; j < tone.p.length; j++) {
      const [ratio, dB, t] = tone.p[j], fr = f * ratio; if (fr > sr * 0.42) continue;
      const contact = 1 / (1 + (fr * tone.soft * 0.001 * (1.5 - 0.8 * vel) * 1.6) ** 2), A = db(dB + rng.g() * 0.8) * contact, T = Math.min(damp, t * kt * rng.r(0.93, 1.07));
      const halves = tone.split > 0 ? 2 : 1;
      for (let h = 0; h < halves && k < K; h++, k++) {
        const fq = fr + (h ? tone.split * (0.6 + 0.5 * rng.u()) * ratio ** 0.35 : 0), w = (TAU * fq) / sr, r = 10 ** (-3 / (T * sr)), amp = A * (halves === 1 ? 1 : h ? 0.24 : 0.76), ph = h ? rng.r(0, 0.6) : 0;
        this.c[k] = 2 * r * Math.cos(w); this.r[k] = r * r; this.y1[k] = Math.sin(ph - w) / r; this.y2[k] = Math.sin(ph - 2 * w) / (r * r);
        const pn = clamp(pan + tone.wide * (j & 1 ? 1 : -1) * (h ? -0.6 : 1) * (0.3 + 0.7 * rng.u()), -1, 1), th = (pn + 1) * Math.PI * 0.25;
        this.gl[k] = amp * Math.cos(th); this.gr[k] = amp * Math.sin(th); sum += amp;
      }
    }
    const g = (0.32 * vel ** 1.4) / Math.sqrt(sum); for (let j = 0; j < k; j++) { this.gl[j] *= g; this.gr[j] *= g; }
    this.n = k; this.midi = midi; this.on = true; this.wait = wait; this.age = 0; this.level = vel;
    const w = (TAU * tone.hit[1]) / sr; this.hr = 0.86; this.hc = 2 * this.hr * Math.cos(w); this.hr *= this.hr; this.h1 = this.h2 = 0;
    this.hk = db(tone.hit[0]) * 0.4 * vel ** 1.6; this.hd = Math.exp(-1 / (tone.hit[2] * 0.001 * 0.35 * sr));
  }

  render(l: Float32Array, r: Float32Array, n: number): void {
    if (!this.on) return;
    let from = 0; if (this.wait > 0) { from = Math.min(this.wait, n); this.wait -= from; if (from === n) return; }
    let e = 0;
    for (let k = 0; k < this.n; k++) {
      const c = this.c[k], q = this.r[k], gl = this.gl[k], gr = this.gr[k]; if (gl === 0 && gr === 0) continue;
      let a = this.y1[k], b = this.y2[k];
      for (let i = from; i < n; i++) { const y = c * a - q * b; b = a; a = y; l[i] += gl * y; r[i] += gr * y; }
      this.y1[k] = a; this.y2[k] = b; const m = (Math.abs(a) + Math.abs(b)) * (gl + gr); e += m; if (this.age > 2000 && m < 2e-6) this.gl[k] = this.gr[k] = 0;
    }
    if (this.hk > 1e-5) {
      let { hk, n1, h1, h2 } = this; const { hc, hr, hd } = this;
      for (let i = from; i < n; i++) { n1 ^= n1 << 13; n1 ^= n1 >>> 17; n1 ^= n1 << 5; const y = n1 * 4.656e-10 * hk * 0.35 + hc * h1 - hr * h2; h2 = h1; h1 = y; hk *= hd; l[i] += y; r[i] += y; }
      this.hk = hk; this.n1 = n1; this.h1 = h1; this.h2 = h2;
    }
    this.age += n - from; this.level = e; if (this.age > 2000 && e < 2e-5) { this.on = false; this.level = 0; }
  }
}
