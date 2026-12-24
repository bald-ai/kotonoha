/**
 * Rooms made of filtered noise. A real reverb is a cloud of echoes whose high notes die before the low ones, so each impulse response is
 * white noise split into six bands, each with its own decay, plus a few early reflections, plus (in the valley) the mountain answering back.
 */
import { Biquad, Rng, db } from './dsp.ts';

export type SpaceId = 'valley' | 'water' | 'snow' | 'room' | 'summit' | 'hall';
interface Space {
  pre: number;                    // s before the cloud begins
  t60: number[];                  // s for each band: <200, 200-500, 500-1.2k, 1.2-3k, 3-7k, >7k Hz
  tilt: number[];                 // dB of each band at the start
  build: number;                  // s until the cloud is dense
  early: [s: number, dB: number, pan: number][];
  echo?: [s: number, dB: number, pan: number, lp: number][];
  hp: number;
}
export const SPACES: Record<SpaceId, Space> = {
  valley: { pre: 0.026, t60: [2.4, 3.1, 3.1, 2.4, 1.4, 0.7], tilt: [-4, 0, 0, -2, -6, -11], build: 0.07, hp: 130,
    early: [[0.019, -9, -0.5], [0.031, -11, 0.6], [0.047, -12, -0.2], [0.066, -13, 0.4]], echo: [[0.43, -11, -0.55, 2400], [0.74, -15, 0.6, 1700], [1.21, -21, -0.3, 1200]] },
  water: { pre: 0.014, t60: [1.7, 2.3, 2.6, 2.4, 1.8, 1.0], tilt: [-7, -2, 0, 0, -3, -7], build: 0.035, hp: 170,
    early: [[0.009, -8, 0.5], [0.014, -9, -0.6], [0.023, -10, 0.2], [0.034, -10, -0.3], [0.049, -12, 0.7]] },
  snow: { pre: 0.012, t60: [1.7, 1.45, 1.1, 0.75, 0.42, 0.22], tilt: [-4, 0, -1, -4, -10, -18], build: 0.03, hp: 130, early: [[0.011, -9, -0.4], [0.02, -11, 0.5], [0.033, -14, 0.1]] },
  room: { pre: 0.004, t60: [0.5, 0.62, 0.6, 0.52, 0.38, 0.22], tilt: [-5, 1, 0, -2, -5, -10], build: 0.01, hp: 110,
    early: [[0.0031, -5, -0.6], [0.0047, -6, 0.6], [0.0079, -7, 0.1], [0.0113, -8, -0.4], [0.0159, -9, 0.7], [0.0211, -11, -0.2]] },
  summit: { pre: 0.034, t60: [3.2, 4.3, 4.6, 3.8, 2.3, 1.1], tilt: [-6, -1, 0, -1, -4, -9], build: 0.12, hp: 150, early: [[0.041, -14, -0.7], [0.067, -14, 0.7]], echo: [[0.62, -16, 0.6, 2800], [1.08, -20, -0.6, 1900]] },
  hall: { pre: 0.022, t60: [2.3, 2.7, 2.7, 2.3, 1.5, 0.8], tilt: [-4, 0, 0, -1, -5, -10], build: 0.05, hp: 120, early: [[0.013, -9, -0.5], [0.021, -10, 0.5], [0.032, -11, -0.1], [0.045, -12, 0.3]] },
};

/** Two channels. A send of 1 comes back 3 to 6 dB louder than it went in, at every sample rate: with the sends of the scores the room lies 7 dB behind the players, and the tune stays in front of it. */
export function impulse(id: SpaceId, sr: number): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const s = SPACES[id], n = Math.ceil((s.pre + Math.max(...s.t60) * 0.62) * sr) /* the last third of the decay is 37 dB down: nobody hears it go, and it costs as much as the rest */, cuts = [200, 500, 1200, 3000, 7000], seed = id.length * 977 + id.charCodeAt(0);
  return [0, 1].map((ch) => {
    const x = new Float32Array(n), rng = new Rng(seed + ch * 5557), f = cuts.map((c) => [new Biquad('lp', c, 0.6, sr), new Biquad('lp', c, 0.6, sr)]);
    const p = Math.round(s.pre * sr), d = s.t60.map((t) => Math.exp(-6.9078 / (t * sr))), g = s.tilt.map((t) => db(t));
    for (let i = p, k = 0; i < n; i++, k++) {
      const w = rng.u() * 2 - 1; let lo = 0, y = 0;
      for (let b = 0; b < 5; b++) { const v = f[b][0].tick(w); y += (v - lo) * g[b]; lo = v; g[b] *= d[b]; }
      y += (w - lo) * g[5]; g[5] *= d[5]; x[i] = y * (1 - Math.exp(-k / (s.build * 0.35 * sr)));
    }
    const pan = (v: number): number => Math.sqrt(0.5 * (1 + (ch ? v : -v))); let e = 0; for (const v of x) e += v * v; const lvl = Math.sqrt(e);
    for (const [t, dB, v] of s.early) { const o = Math.round((t + (ch ? 0.00037 : 0)) * sr), a = db(dB) * pan(v) * lvl * 1.1; for (let i = 0; i < 40; i++) x[o + i] += a * 0.35 * Math.exp(-i / 7) * (i ? rng.g() : 1.4); }
    for (const [t, dB, v, lp] of s.echo ?? []) { const m = Math.round(0.06 * sr), b = new Float32Array(m), q = new Biquad('lp', lp, 0.7, sr); let z = 0; for (let i = 0; i < m; i++) { b[i] = q.tick(rng.g() * Math.sin((Math.PI * i) / m) ** 2); z += b[i] * b[i]; } const o = Math.round(t * sr), a = (db(dB) * pan(v) * lvl) / Math.sqrt(z); for (let i = 0; i < m && o + i < n; i++) x[o + i] += b[i] * a; }
    new Biquad('hp', s.hp, 0.7, sr).run(x); const fade = Math.round(Math.min(0.5 * sr, n / 3)); for (let i = 0; i < fade; i++) x[n - 1 - i] *= i / fade;
    e = 0; for (const v of x) e += v * v; const k = 0.75 / Math.sqrt((e * sr) / 24000); // (by samples alone a room would be 3 dB louder at twice the rate: its energy lies below 5 kHz at any rate)
    for (let i = 0; i < n; i++) x[i] *= k; return x;
  }) as [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];
}
