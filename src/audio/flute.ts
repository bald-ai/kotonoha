/**
 * Bamboo flutes: shakuhachi (end-blown, breathy, bending) and shinobue (the bright festival flute).
 *
 * One player, one breath: notes arrive as a phrase and the phase never jumps. What makes it a flute and not an organ pipe:
 *  - the breath is heard before the tone and the tone climbs up to its pitch;
 *  - noise is coloured by the bore (resonances on the note and its octave) and pulses with the vibration, so that it fuses with the tone;
 *  - vibrato (yuri) arrives late, grows, speeds up, and moves pitch, loudness and brightness together;
 *  - louder is brighter; long notes swell and fall; ends sag a little; nothing is ever exactly steady.
 */
import { Drift, Rng, Svf, TAU, clamp, db, mix, mtof, smooth } from './dsp.ts';

export interface FluteTone {
  low: number[]; high: number[]; // dB of harmonics 1.. in the low and in the high register, blown normally
  split: number;                 // midi note where the register changes
  noise: number; air: number;    // dB: breath through the bore, breath around it
  atk: number; rel: number; scoop: number; vib: number; glide: number;
}
export const FLUTES: Record<'shaku' | 'bue' | 'lips', FluteTone> = {
  shaku: { low: [0, -6, -11, -19, -23, -29, -33, -38], high: [0, -13, -19, -29, -36, -44, -50, -56], split: 72, noise: -17, air: -31, atk: 0.075, rel: 0.1, scoop: 75, vib: 24, glide: 0.085 },
  bue: { low: [0, -11, -17, -27, -34, -42, -50, -58], high: [0, -16, -24, -36, -46, -56, -66, -76], split: 79, noise: -24, air: -38, atk: 0.028, rel: 0.05, scoop: 30, vib: 15, glide: 0.035 },
  // somebody who whistles to himself: nearly a pure tone, breath around it, and he slides from note to note
  lips: { low: [0, -30, -42, -54, -64, -72, -80, -88], high: [0, -34, -46, -58, -68, -76, -84, -92], split: 90, noise: -19, air: -30, atk: 0.05, rel: 0.09, scoop: 70, vib: 26, glide: 0.1 },
};
export interface FluteArt {
  tie?: boolean;      // slurred from the note before
  slide?: number;     // suri: climbs in from this many semitones (negative = from below)
  grace?: number;     // a quick finger-hit this many semitones away
  fall?: number;      // the end sinks by this many semitones
  breath?: number;    // muraiki: 0..1, how much of the attack is wind
  vib?: number;       // multiplies the vibrato
  end?: boolean;      // last note of a phrase: longer fade
}
interface Ev { wait: number; midi: number; vel: number; dur: number; art: FluteArt }
const STEP = 32;

export class Flute {
  on = false; tone: FluteTone;
  private q: Ev[] = []; private sr: number; private rng: Rng;
  private ph = 0; private vp = 0; private cur = 69; private from = 69; private to = 69; private gt = 1; private age = 0; private dur = 0; private left = 0; private vel = 0; private art: FluteArt = {};
  private e1 = 0; private e2 = 0; private amp = 0; private frq = 440; private n1 = 77123; private vr = 5; private sc = 0; private vd = 0.4; private nz = 0;
  private r1 = new Svf(); private r2 = new Svf(); private r3 = new Svf(); private a = new Float64Array(8);
  private dp: Drift; private da: Drift; private gate = false;
  constructor(sr: number, seed: number, tone: FluteTone) {
    this.sr = sr; this.tone = tone; this.rng = new Rng(seed); this.dp = new Drift(seed + 1, 1.7, sr / STEP); this.da = new Drift(seed + 2, 5, sr / STEP);
  }

  /** dur in seconds. */
  note(midi: number, vel: number, dur: number, art: FluteArt, wait: number): void { this.q.push({ wait, midi, vel, dur, art }); this.on = true; }

  private begin(e: Ev): void {
    const slur = !!e.art.tie && (this.gate || this.e2 > 0.02);
    this.from = slur ? this.cur : e.midi; this.to = e.midi; this.gt = slur ? 0 : 1; this.age = 0; this.dur = e.dur; this.left = e.dur * this.sr; this.vel = e.vel; this.art = e.art; this.gate = true;
    if (!slur) { this.sc = -this.tone.scoop * this.rng.r(0.5, 1.2) / 100; this.nz = 1; this.vp = this.rng.u() * TAU; this.cur = e.midi; } else this.sc = 0;
    if (slur && this.from === e.midi && !e.art.grace) this.art = { ...e.art, grace: -2 }; // same note again without a new breath: the finger hits the hole
    if (e.art.slide) this.sc = e.art.slide;
    this.vr = this.rng.r(4.5, 5.2); this.vd = Math.min(0.5, 0.18 + e.dur * 0.22);
  }

  render(out: Float32Array, n: number): void {
    if (!this.on) return;
    const { sr, tone, a, r1, r2, r3 } = this; let i = 0;
    while (i < n) {
      let end = Math.min(n, i + STEP);
      const e = this.q[0];
      if (e) { if (e.wait <= 0) { this.q.shift(); this.begin(e); continue; } end = Math.min(end, i + e.wait); for (const x of this.q) x.wait -= end - i; }
      const cnt = end - i, t = this.age / sr, T = this.dur, dt = cnt / sr;
      this.age += cnt; this.left -= cnt; if (this.left <= 0) this.gate = false;
      // loudness: a breath, not a switch
      const longish = clamp((T - 0.5) / 1.2, 0, 1), x = clamp(t / Math.max(0.05, T), 0, 1);
      const swell = mix(1 - 0.18 * x, 0.66 + 0.34 * Math.sin(Math.PI * Math.min(1, x * 0.92 + 0.08) ** 0.8), longish);
      const target = this.gate ? this.vel * swell : 0, tc = this.gate ? tone.atk * (1.35 - 0.7 * this.vel) * (this.art.breath ? 0.6 : 1) : tone.rel * (this.art.end ? 1.8 : 1);
      const k = 1 - Math.exp(-dt / (tc * 0.45)); this.e1 += (target - this.e1) * k; this.e2 += (this.e1 - this.e2) * k;
      // pitch
      if (this.gt < 1) this.gt = Math.min(1, this.gt + dt / (tone.glide * (1 + Math.abs(this.to - this.from) * 0.08)));
      this.cur = this.from + (this.to - this.from) * smooth(this.gt);
      this.sc *= Math.exp(-dt / (this.art.slide ? 0.11 : 0.045));
      const yuri = T > 0.62 ? smooth((t - this.vd) / 0.75) * (this.art.vib ?? 1) : 0; this.vp += TAU * this.vr * (1 + 0.16 * x) * dt;
      const vib = Math.sin(this.vp) * yuri;
      let m = this.cur + this.sc + (vib * tone.vib) / 100 + this.dp.step() * 0.045;
      if (this.art.grace && t < 0.05) m += this.art.grace;
      if (this.art.fall) m -= this.art.fall * smooth((x - 0.82) / 0.2) + (this.gate ? 0 : this.art.fall * 0.3); else if (!this.gate) m -= 0.25 * (1 - this.e2 / (this.vel + 1e-3));
      const f = mtof(m), da = this.da.step(), lvl = this.e2 * (1 + vib * 0.13 + da * 0.05) * (this.gt < 1 ? 1 - 0.22 * Math.sin(Math.PI * this.gt) : 1) * (this.art.grace && t < 0.05 ? 0.75 : 1);
      // colour
      const reg = clamp((m - tone.split + 4) / 8, 0, 1), blow = clamp(this.e2, 0, 1) - 0.62 + vib * 0.1 + (this.art.breath ?? 0) * Math.exp(-t / 0.15) * 0.8;
      for (let h = 0; h < 8; h++) a[h] = f * (h + 1) > sr * 0.45 ? 0 : db(mix(tone.low[h], tone.high[h], reg) + blow * 9 * Math.log2(h + 1));
      this.nz *= Math.exp(-dt / 0.07);
      const breath = (db(tone.noise) * (0.75 + 0.25 * da) * lvl * (1.25 - 0.5 * this.e2) + this.nz * (0.075 + 0.35 * (this.art.breath ?? 0)) * Math.min(1, t / 0.012) * (0.35 + this.vel) * (this.gate ? 1 : 0)) * 3.2, air = breath * db(tone.air - tone.noise);
      r1.set(f, 9, sr); r2.set(f * 2.01, 11, sr); r3.set(Math.min(sr * 0.4, 2300 + f * 0.8), 0.7, sr);
      const a0 = this.amp * 0.3, da0 = (lvl * 0.3 - a0) / cnt, dph = (TAU * (this.frq + f) * 0.5) / sr, cr = Math.cos(dph), sr2 = Math.sin(dph);
      let c = Math.cos(this.ph), s = Math.sin(this.ph), n1 = this.n1, am = a0;
      const a1 = a[0], a2 = a[1], a3 = a[2], a4 = a[3], a5 = a[4], a6 = a[5], a7 = a[6], a8 = a[7];
      // three bore resonances, inlined: this is the hottest loop of the orchestra
      let p1 = r1.a, q1 = r1.b, p2 = r2.a, q2 = r2.b, p3 = r3.a, q3 = r3.b; const g1 = r1.g, k1 = r1.g + r1.k, h1 = r1.h, g2 = r2.g, k2 = r2.g + r2.k, h2 = r2.h, g3 = r3.g, k3 = r3.g + r3.k, h3 = r3.h, n12 = breath * 0.11, n22 = breath * 0.06;
      for (; i < end; i++) {
        const cc = c * cr - s * sr2; s = s * cr + c * sr2; c = cc;
        const d = 2 * c, s2 = d * s, s3 = d * s2 - s, s4 = d * s3 - s2, s5 = d * s4 - s3, s6 = d * s5 - s4, s7 = d * s6 - s5, s8 = d * s7 - s6;
        n1 ^= n1 << 13; n1 ^= n1 >>> 17; n1 ^= n1 << 5; const w = n1 * 4.656e-10 * (0.65 + 0.35 * c);
        let v = g1 * ((w - k1 * p1 - q1) * h1), b1 = v + p1, u = g1 * b1; p1 = b1 + v; q1 += 2 * u;
        v = g2 * ((w - k2 * p2 - q2) * h2); const b2 = v + p2; u = g2 * b2; p2 = b2 + v; q2 += 2 * u;
        v = g3 * ((w - k3 * p3 - q3) * h3); const b3 = v + p3; u = g3 * b3; p3 = b3 + v; q3 += 2 * u;
        out[i] += (am += da0) * (a1 * s + a2 * s2 - a3 * s3 - a4 * s4 + a5 * s5 - a6 * s6 + a7 * s7 + a8 * s8) + n12 * b1 + n22 * b2 + air * b3;
      }
      r1.a = p1; r1.b = q1; r2.a = p2; r2.b = q2; r3.a = p3; r3.b = q3; const ph = this.ph + dph * cnt;
      this.ph = ph % TAU; this.n1 = n1; this.amp = lvl; this.frq = f;
    }
    if (!this.gate && !this.q.length && this.e2 < 2e-5 && this.nz < 1e-4) { this.on = false; this.amp = 0; this.e1 = this.e2 = 0; }
  }
}
