/**
 * Everything that is held: chords that breathe under the melody. All stereo, all slow.
 *  - sho    the mouth organ of court music: thin bright reeds, clusters that swell and fade like light through paper
 *  - paper  wind blown through tuned resonators: half breath, half note
 *  - warm   almost a sine, two of them, drifting against each other
 *  - bow    a small string section for the ending: several detuned players per note, each with their own vibrato
 */
import { Biquad, Drift, Rng, TAU, clamp, db, mtof, pole, smooth } from './dsp.ts';

export type PadKind = 'sho' | 'paper' | 'warm' | 'bow';
const T = 2048;
function table(h: number[]): Float32Array { // one cycle, harmonics in dB, alternating signs to keep the peaks low
  const t = new Float32Array(T + 1); let p = 0;
  for (let i = 0; i < T; i++) for (let k = 0; k < h.length; k++) t[i] += db(h[k]) * Math.sin((TAU * i * (k + 1)) / T + k * k * 0.9);
  for (let i = 0; i < T; i++) p = Math.max(p, Math.abs(t[i])); for (let i = 0; i < T; i++) t[i] /= p; t[T] = t[0];
  return t;
}
let REED: Float32Array, REED_HI: Float32Array, SOFT: Float32Array;

interface V { kind: PadKind; midi: number; f: number; amp: number; age: number; dur: number; atk: number; rel: number; on: boolean; wait: number; env: number; pan: number; ph: Float64Array; inc: Float64Array; z: Float64Array; q: Float64Array; vp: Float64Array; vr: Float64Array; lp: Float64Array; d: Drift; bright: number }

export class Pad {
  on = false; private v: V[] = []; private sr: number; private rng: Rng; private n1 = 9137; private n2 = 55333; private bodyL: Biquad[]; private bodyR: Biquad[]; private tl = new Float32Array(128); private tr = new Float32Array(128);
  constructor(sr: number, seed: number) {
    this.sr = sr; this.rng = new Rng(seed); REED ??= table([0, -3, -6, -8, -12, -14, -17, -20, -23, -26, -29]); REED_HI ??= table([0, -5, -9, -14, -20, -27]); SOFT ??= table([0, -15, -21, -33, -37]);
    const eq = (): Biquad[] => [new Biquad('peak', 290, 1.1, sr, 2.5), new Biquad('peak', 620, 1.4, sr, -2), new Biquad('peak', 1250, 1.3, sr, 2), new Biquad('hs', 3600, 0.7, sr, -7), new Biquad('hp', 90, 0.7, sr)];
    this.bodyL = eq(); this.bodyR = eq();
  }

  /** One held note. atk and rel in seconds; it starts to fade at dur. */
  note(kind: PadKind, midi: number, vel: number, dur: number, atk: number, rel: number, wait: number, bright = 0.5): void {
    const { rng, sr } = this, f = mtof(midi) * Math.exp(rng.g() * 0.0006); let v = this.v.find((x) => !x.on);
    if (!v) { v = { ph: new Float64Array(6), inc: new Float64Array(6), z: new Float64Array(16), q: new Float64Array(12), vp: new Float64Array(6), vr: new Float64Array(6), lp: new Float64Array(12), d: new Drift(this.v.length * 97 + 5, 0.7, sr / 128) } as V; this.v.push(v); }
    Object.assign(v, { kind, midi, f, amp: vel, age: 0, dur: dur * sr, atk: Math.max(0.02, atk) * sr, rel: rel * sr, on: true, wait, env: 0, pan: rng.r(-0.6, 0.6), bright });
    v.z.fill(0); v.lp.fill(0);
    for (let k = 0; k < 6; k++) { v.ph[k] = rng.u(); v.vp[k] = rng.u() * TAU; v.vr[k] = rng.r(4.7, 5.9); }
    const det = kind === 'bow' ? [-7, 1, 6, -3, 4, -5] : kind === 'sho' ? [-1.4, 1.4] : [-4, 4];
    for (let k = 0; k < det.length; k++) v.inc[k] = (f * Math.exp(((det[k] + rng.g()) / 1200) * Math.LN2)) / sr;
    if (kind === 'paper') for (let k = 0; k < 4; k++) { // four resonators: note and octave, left and right
      const fr = f * (k & 1 ? 2.003 : 1) * (1 + (k >> 1 ? 0.0007 : 0)), w = (TAU * fr) / sr, r = Math.exp((-Math.PI * (fr / (k & 1 ? 75 : 58))) / sr); v.q[k * 2] = 2 * r * Math.cos(w); v.q[k * 2 + 1] = r * r; const r2 = r * r; // unit power out of white noise in, then the balance
      v.lp[k] = Math.sqrt((3 * (1 - r2) * (1 + r2 * r2 - 2 * r2 * Math.cos(2 * w))) / (1 + r2)) * (k & 1 ? 0.02 : 0.06);
    }
    this.on = true;
  }

  render(l: Float32Array, r: Float32Array, n: number): void {
    if (!this.on) return;
    const { sr } = this; let any = false, bow = false;
    for (const v of this.v) {
      if (!v.on) continue; any = true;
      let from = 0; if (v.wait > 0) { from = Math.min(v.wait, n); v.wait -= from; if (from === n) continue; }
      v.age += n - from; const drift = v.d.step();
      const up = smooth(v.age / v.atk), down = v.age > v.dur ? 1 - smooth((v.age - v.dur) / v.rel) : 1, e = v.amp * up * down * (1 + drift * 0.09);
      const e0 = v.env, de = (e - e0) / (n - from); v.env = e;
      if (v.age > v.dur + v.rel && e < 1e-6) { v.on = false; continue; }
      let g = e0;
      if (v.kind === 'paper') {
        const { q, z, lp } = v; let n1 = this.n1, n2 = this.n2; const [c0, r0, c1, r1, c2, r2, c3, r3] = q; let [a0, b0, a1, b1, a2, b2, a3, b3, a4, a5] = z; const [g0, g1, g2, g3] = lp, inc = v.inc[0], s = SOFT;
        let ph = v.ph[0];
        for (let i = from; i < n; i++) {
          n1 ^= n1 << 13; n1 ^= n1 >>> 17; n1 ^= n1 << 5; n2 ^= n2 << 13; n2 ^= n2 >>> 17; n2 ^= n2 << 5; const x = n1 * 4.656e-10, y = n2 * 4.656e-10; g += de;
          const o0 = x * g0 + c0 * a0 - r0 * b0; b0 = a0; a0 = o0; const o1 = x * g1 + c1 * a1 - r1 * b1; b1 = a1; a1 = o1;
          const o2 = y * g2 + c2 * a2 - r2 * b2; b2 = a2; a2 = o2; const o3 = y * g3 + c3 * a3 - r3 * b3; b3 = a3; a3 = o3;
          a4 += (x - a4) * 0.25; a5 += (y - a5) * 0.25;
          ph += inc; if (ph >= 1) ph -= 1; const p = ph * T, k = p | 0, t = s[k] + (s[k + 1] - s[k]) * (p - k), tone = t * 0.05;
          l[i] += g * (o0 + o1 + tone + a4 * 0.004); r[i] += g * (o2 + o3 + tone + a5 * 0.004);
        }
        this.n1 = n1; this.n2 = n2; z[0] = a0; z[1] = b0; z[2] = a1; z[3] = b1; z[4] = a2; z[5] = b2; z[6] = a3; z[7] = b3; z[8] = a4; z[9] = a5; v.ph[0] = ph;
      } else if (v.kind === 'bow') {
        bow = true; if (this.tl.length < n) { this.tl = new Float32Array(n); this.tr = new Float32Array(n); }
        const fc = Math.min(sr * 0.4, v.f * (2.2 + 3.5 * v.bright) + 500 + 2600 * v.bright * e / (v.amp + 1e-6)), k1 = 1 - Math.exp((-TAU * fc) / sr);
        for (let k = 0; k < 6; k++) {
          v.vp[k] += (TAU * v.vr[k] * (n - from)) / sr; const vd = 0.0052 * smooth((v.age / sr - 0.35) / 1.1), inc = v.inc[k] * (1 + Math.sin(v.vp[k]) * vd + drift * 0.0006 * (k - 2.5));
          let ph = v.ph[k], a = v.lp[k * 2], b = v.lp[k * 2 + 1]; g = e0; const out = k & 1 ? this.tr : this.tl, oth = k & 1 ? this.tl : this.tr, w = 0.32 + 0.1 * (k % 3);
          for (let i = from; i < n; i++) {
            ph += inc; if (ph >= 1) ph -= 1; let s = 2 * ph - 1; // polyBLEP saw
            if (ph < inc) { const t = ph / inc; s -= t + t - t * t - 1; } else if (ph > 1 - inc) { const t = (ph - 1) / inc; s -= t * t + t + t + 1; }
            a += (s - a) * k1; b += (a - b) * k1; g += de; const o = b * g * 0.055; out[i] += o; oth[i] += o * w;
          }
          v.ph[k] = ph; v.lp[k * 2] = a; v.lp[k * 2 + 1] = b;
        }
      } else {
        const t = v.kind === 'sho' ? (v.f > 900 ? REED_HI : REED) : SOFT, i0 = v.inc[0] * (1 + drift * 0.0004), i1 = v.inc[1] * (1 - drift * 0.0004); let p0 = v.ph[0], p1 = v.ph[1], a = v.lp[0], b = v.lp[1];
        const c = v.kind === 'sho' ? 1 - Math.exp((-TAU * (1400 + 4200 * v.bright * up * down)) / sr) : 1, gg = v.kind === 'sho' ? 0.05 : 0.085, pl = 0.5 + 0.35 * v.pan, pr = 0.5 - 0.35 * v.pan;
        for (let i = from; i < n; i++) {
          p0 += i0; if (p0 >= 1) p0 -= 1; p1 += i1; if (p1 >= 1) p1 -= 1; g += de; let x = p0 * T, k = x | 0; const A = t[k] + (t[k + 1] - t[k]) * (x - k); x = p1 * T; k = x | 0; const B = t[k] + (t[k + 1] - t[k]) * (x - k);
          a += (A * pr + B * (1 - pr) - a) * c; b += (A * (1 - pl) + B * pl - b) * c; l[i] += a * g * gg; r[i] += b * g * gg;
        }
        v.ph[0] = p0; v.ph[1] = p1; v.lp[0] = a; v.lp[1] = b;
      }
    }
    if (bow || this.tail > 0) { this.tail = bow ? 40 : this.tail - 1; const { tl, tr } = this; for (const b of this.bodyL) b.run(tl, 0, n); for (const b of this.bodyR) b.run(tr, 0, n); for (let i = 0; i < n; i++) { l[i] += tl[i]; r[i] += tr[i]; tl[i] = tr[i] = 0; } }
    this.on = any || this.tail > 0;
  }
  private tail = 0;
  /** Let everything go within sec seconds. */
  release(sec: number): void { for (const v of this.v) if (v.on && v.age < v.dur) { v.dur = v.age; v.rel = sec * this.sr; } }
}
export { clamp, pole };
