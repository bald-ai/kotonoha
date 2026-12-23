/**
 * A tiny offline studio: every drum hit and every sound effect is built here, once, into a buffer.
 * Times in seconds, pitches in Hz. An envelope is either a function of time, [attack, T60 of the decay] or [attack, hold, release].
 */
import { BELLS, ModalVoice, type BellName, type BellTone } from './modal.ts';
import { PluckVoice, TONES, type PluckArt } from './pluck.ts';
import { Biquad, Rng, Svf, TAU, clamp, db, smooth } from './dsp.ts';

export type Fn = (t: number) => number;
export type Env = Fn | [number, number] | [number, number, number];
const env = (e: Env): Fn => {
  if (typeof e === 'function') return (t) => { const v = e(t); return v === v ? v : 0; }; // (a root of a sine that is just over is not a number)
  if (e.length === 2) { const [a, d] = e, k = -6.9078 / d; return (t) => (t < a ? smooth(t / a) : Math.exp((t - a) * k)); }
  const [a, h, r] = e; return (t) => (t < a ? smooth(t / a) : t < a + h ? 1 : 1 - smooth((t - a - h) / r));
};
const fn = (f: number | Fn): Fn => (typeof f === 'number' ? () => f : f);

export class Studio {
  l: Float32Array<ArrayBuffer>; r: Float32Array<ArrayBuffer>; n: number; sr: number; rng: Rng; stereo: boolean; private s1: number;
  constructor(sr: number, sec: number, seed: number, stereo = false) {
    this.sr = sr; this.n = Math.ceil(sec * sr); this.l = new Float32Array(this.n); this.r = stereo ? new Float32Array(this.n) : this.l; this.rng = new Rng(seed); this.stereo = stereo; this.s1 = (seed * 2654435761) | 1;
  }
  private put(at: number, x: Float32Array, pan: number, g = 1): void {
    const o = Math.round(at * this.sr), m = Math.min(x.length, this.n - o); if (!this.stereo) { for (let i = Math.max(0, -o); i < m; i++) this.l[i + o] += x[i] * g; return; }
    const th = (clamp(pan, -1, 1) + 1) * Math.PI * 0.25, a = Math.cos(th) * 1.414 * g, b = Math.sin(th) * 1.414 * g; for (let i = Math.max(0, -o); i < m; i++) { this.l[i + o] += x[i] * a; this.r[i + o] += x[i] * b; }
  }
  private white(): number { let s = this.s1; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s1 = s; return s * 4.656e-10; }

  /** A sine whose pitch may move. h = dB of the 2nd, 3rd… harmonic. */
  tone(at: number, sec: number, f: number | Fn, g: number, e: Env, pan = 0, h: number[] = []): this {
    const m = Math.ceil(sec * this.sr), x = new Float32Array(m), F = fn(f), E = env(e), hh = h.map((d) => db(d)); let ph = 0, fr = F(0), a = 0, da = 0;
    for (let i = 0; i < m; i++) {
      if (i % 16 === 0) { const t = i / this.sr; fr = F(t); const b = E(t + 16 / this.sr); if (!i) a = E(0); da = (b - a) / 16; }
      ph += (TAU * fr) / this.sr; let s = Math.sin(ph); for (let k = 0; k < hh.length; k++) if (fr * (k + 2) < this.sr * 0.45) s += hh[k] * Math.sin(ph * (k + 2)); x[i] = s * a * g; a += da;
    }
    this.put(at, x, pan); return this;
  }
  /** Filtered noise; f and q may move. gate(t) can chop it up. */
  noise(at: number, sec: number, kind: 'lp' | 'bp' | 'hp', f: number | Fn, q: number, g: number, e: Env, pan = 0, src?: () => number): this {
    const m = Math.ceil(sec * this.sr), x = new Float32Array(m), F = fn(f), E = env(e), v = new Svf(), w = src ?? (() => this.white()); let a = 0, da = 0; const ng = kind === 'bp' ? 1 / Math.sqrt(q) : 1;
    for (let i = 0; i < m; i++) {
      if (i % 16 === 0) { const t = i / this.sr; v.set(F(t), q, this.sr); const b = E(t + 16 / this.sr); if (!i) a = E(0); da = (b - a) / 16; }
      v.tick(w()); x[i] = v[kind] * a * g * ng; a += da;
    }
    this.put(at, x, pan); return this;
  }
  /** Struck object: [ratio, dB, T60]. bend = how much the pitch starts too high (drum skins), settling in tb seconds. soft in ms. */
  modes(at: number, f: number, p: [number, number, number][], g: number, pan = 0, soft = 0.1, bend = 0, tb = 0.035): this {
    const T = Math.max(...p.map((x) => x[2])) * 1.15, m = Math.ceil(T * this.sr), x = new Float32Array(m), sr = this.sr;
    for (const [ratio, dB, t60] of p) {
      const fr = f * ratio; if (fr > sr * 0.45) continue; const A = (g * db(dB + this.rng.g() * 0.7)) / (1 + (fr * soft * 0.0016) ** 2), d = Math.exp(-6.9078 / (t60 * sr)); let ph = 0, a = A; const M = Math.min(m, Math.ceil(t60 * 1.15 * sr));
      for (let i = 0; i < M; i++) { x[i] += Math.sin(ph) * a; ph += (TAU * fr * (bend ? 1 + bend * Math.exp(-i / (tb * sr)) : 1)) / sr; a *= d; } // (it starts at nothing: a stroke, not a step)
    }
    this.put(at, x, pan); return this;
  }
  /** Many small events: dens(t) per second, each drawn by f(time, index). */
  grains(at: number, sec: number, dens: number | Fn, f: (t: number, i: number) => void): this {
    const D = fn(dens); let t = 0, i = 0; while (t < sec) { const d = Math.max(0.01, D(t)); t += -Math.log(1 - this.rng.u() * 0.9999) / d; if (t < sec) f(at + t, i++); } return this;
  }
  bell(at: number, name: BellName | BellTone, midi: number, vel: number, pan = 0, damp = 99, g = 1): this {
    const v = new ModalVoice(this.sr, this.rng.i(1e9)), o = Math.round(at * this.sr), m = this.n - o, a = new Float32Array(256), b = new Float32Array(256);
    v.start(midi, vel, typeof name === 'string' ? BELLS[name] : name, 0, this.stereo ? pan : 0, damp);
    for (let i = 0; i < m && v.on; i += 256) { a.fill(0); b.fill(0); const c = Math.min(256, m - i); v.render(a, b, c); for (let j = 0; j < c; j++) if (this.stereo) { this.l[o + i + j] += a[j] * g; this.r[o + i + j] += b[j] * g; } else this.l[o + i + j] += (a[j] + b[j]) * 0.707 * g; }
    return this;
  }
  pluck(at: number, tone: keyof typeof TONES, midi: number, vel: number, art: PluckArt = {}, pan = 0, g = 1): this {
    const v = new PluckVoice(this.sr, this.rng.i(1e9)), o = Math.round(at * this.sr), m = this.n - o, x = new Float32Array(m), t = TONES[tone]; v.start(midi, vel, t, art, 0);
    const buf = new Float32Array(256); for (let i = 0; i < m && v.on; i += 256) { buf.fill(0); const c = Math.min(256, m - i); v.render(buf, c); x.set(c < 256 ? buf.subarray(0, c) : buf, i); }
    body(x, t, v.slap, this.sr); this.put(at, x, pan, g); return this;
  }
  /** Run a filter over everything recorded so far. */
  eq(kind: 'lp' | 'hp' | 'peak' | 'ls' | 'hs' | 'bp', f: number, q = 0.707, gain = 0): this { new Biquad(kind, f, q, this.sr, gain).run(this.l); if (this.stereo) new Biquad(kind, f, q, this.sr, gain).run(this.r); return this; }
  /** Multiply by an envelope. */
  shape(e: Env): this { const E = env(e); for (let i = 0; i < this.n; i++) { const g = E(i / this.sr); this.l[i] *= g; if (this.stereo) this.r[i] *= g; } return this; }
  /** Soft saturation: glue and warmth. */
  warm(d: number): this { for (const c of this.stereo ? [this.l, this.r] : [this.l]) for (let i = 0; i < this.n; i++) c[i] = Math.tanh(c[i] * d) / d; return this; }
  /** Make the end flow into the beginning: the last sec seconds are cross-faded under the first. The buffer gets shorter by sec. */
  loop(sec: number): this {
    const m = Math.round(sec * this.sr), k = this.n - m; for (const c of this.stereo ? [this.l, this.r] : [this.l]) for (let i = 0; i < m; i++) { const t = (i / m) * Math.PI * 0.5; c[i] = c[i] * Math.sin(t) + c[k + i] * Math.cos(t); }
    this.n = k; this.l = this.l.slice(0, k); this.r = this.stereo ? this.r.slice(0, k) : this.l; return this;
  }
  /** Scale by g, fade the last few milliseconds, drop silence at the end. */
  private finish(g: number, p: number, tidy: boolean): this {
    let end = this.n; if (tidy) { const th = p * 0.0006; while (end > 1 && Math.abs(this.l[end - 1]) < th && Math.abs(this.r[end - 1]) < th) end--; end = Math.min(this.n, end + 64); }
    for (const c of this.stereo ? [this.l, this.r] : [this.l]) { for (let i = 0; i < this.n; i++) c[i] *= g; if (tidy) { const f = Math.min(480, end >> 2), h = Math.min(Math.round(0.0004 * this.sr), end >> 2); for (let i = 0; i < f; i++) c[end - 1 - i] *= i / f; for (let i = 0; i < h; i++) c[i] *= i / h; } }
    if (end < this.n) { this.n = end; this.l = this.l.slice(0, end); this.r = this.stereo ? this.r.slice(0, end) : this.l; }
    return this;
  }
  private peak(): number { let p = 1e-9; for (const c of [this.l, this.r]) for (let i = 0; i < this.n; i++) { const a = Math.abs(c[i]); if (a > p) p = a; } return p; }
  /** Normalise to a peak in dB. */
  done(peak: number, tidy = true): this { this.eq('hp', 26, 0.6); const p = this.peak(); return this.finish(db(peak) / p, p, tidy); }
  /** Laptops and phones play nothing below about 180 Hz, and there a heart, a gong or the voice of a gate would be gone. A deep sound gets the overtones that every real drum has, until no more than 6 dB of it is lost on a small speaker. */
  private overtones(): void {
    const { sr } = this, all = this.stereo ? [this.l, this.r] : [this.l], up = (): Biquad[] => [new Biquad('hp', 180, 0.541, sr), new Biquad('hp', 180, 1.307, sr)]; let whole = 0, high = 0;
    for (const c of all) { const [a, b] = up(); for (let i = 0; i < this.n; i++) { const y = b.tick(a.tick(c[i])); whole += c[i] * c[i]; high += y * y; } } if (high > whole * 0.25) return;
    const made = all.map((c) => { const x = c.slice(0, this.n); new Biquad('lp', 160, 0.6, sr).run(x); let p = 1e-9; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(2.4 * (x[i] / p + 0.3)) - 0.6169; for (const f of [...up(), new Biquad('lp', 700, 0.6, sr)]) f.run(x); return x; });
    let e = 1e-12; for (const x of made) for (const v of x) e += v * v; const k = Math.sqrt((whole * 0.25 - high) / e); made.forEach((x, j) => { for (let i = 0; i < x.length; i++) all[j][i] += x[i] * k; });
  }
  /** Normalise to a loudness: the loudest 0.4 s (K-weighted, as in broadcast) gets `lufs`, unless the peak would pass -4 dB. This is how all effects stay in proportion. */
  level(lufs: number, tidy = true): this {
    this.eq('hp', 30, 0.6); // nothing below hearing: it only eats headroom
    this.overtones();
    const { sr } = this, p = this.peak(), w = Math.round(0.4 * sr), hop = Math.round(0.05 * sr), e = new Float64Array(Math.ceil(this.n / hop) + 9); let best = 1e-15;
    for (const c of this.stereo ? [this.l, this.r] : [this.l]) { const a = new Biquad('hs', 1500, 0.707, sr, 4), b = new Biquad('hp', 38, 0.5, sr); for (let i = 0; i < this.n; i++) { const y = b.tick(a.tick(c[i])); e[Math.floor(i / hop)] += y * y; } }
    for (let i = 0; i + 8 <= e.length; i++) { let s = 0; for (let k = 0; k < 8; k++) s += e[i + k]; if (s / w > best) best = s / w; }
    // crackling things have needle peaks: round them off at 18 dB above the loudness, or the ear hears clicks instead of paper
    const g = db(lufs + 0.7) / Math.sqrt(best), cap = Math.min(db(-4), db(lufs + 18)), k = cap / g; if (p > k * 0.6) for (const c of this.stereo ? [this.l, this.r] : [this.l]) for (let i = 0; i < this.n; i++) { const a = Math.abs(c[i]); if (a > k * 0.6) c[i] = Math.sign(c[i]) * k * (0.6 + 0.4 * Math.tanh((a / k - 0.6) / 0.4)); }
    return this.finish(g, Math.min(p, k), tidy);
  }
}

/** Resonances of the instrument's body, in place. slap = the kick the plectrum gives it. */
export function body(x: Float32Array, t: { body: [number, number, number][]; dry: number; hp: number; lp: number }, slap: number, sr: number): void {
  const m = Math.round(0.0016 * sr), y = new Float32Array(x.length), src = x.slice(); for (let i = 0; i < m && i < x.length; i++) src[i] += slap * 0.5 * Math.sin((Math.PI * i) / m);
  for (const [f, q, g] of t.body) { const b = new Biquad('bp', f, q, sr), k = db(g) * 0.5; const c = src.slice(); b.run(c); for (let i = 0; i < x.length; i++) y[i] += c[i] * k; }
  for (let i = 0; i < x.length; i++) x[i] = x[i] * t.dry + y[i]; new Biquad('hp', t.hp, 0.7, sr).run(x); new Biquad('lp', t.lp, 0.6, sr).run(x);
}
