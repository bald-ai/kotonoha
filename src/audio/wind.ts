/** Wind and paper: what is left of the world's sound when its words are gone. */
import { Drift, Svf, clamp, mtof, smooth } from './dsp.ts';

export interface WindTone { low: number; howl: number; air: number; tune: [number, number]; speed: number }

export class Wind {
  /** 0..1, how hard it blows at rest. */
  base = 0.35;
  private sr: number; private t: WindTone; private f = [new Svf(), new Svf(), new Svf(), new Svf(), new Svf(), new Svf(), new Svf(), new Svf()]; private n1 = 777; private n2 = 424242; private d: Drift[]; private g = 0; private gust = 0; private gt = 0; private lv = new Float64Array(8); private goal = new Float64Array(8); private s = new Float64Array(8); private q = new Float64Array(8);
  constructor(sr: number, seed: number, t: WindTone) { this.sr = sr; this.t = t; const c = sr / 128; this.d = [0.05, 0.13, 0.21, 0.17, 0.4, 0.33].map((h, i) => new Drift(seed + i * 17, h * t.speed, c)); }
  /** Blow once: size 0..1. */
  blow(x: number): void { this.gt = Math.max(this.gt, x); }

  render(l: Float32Array, r: Float32Array, n: number): void {
    const { sr, t, f, d, lv, goal, s, q } = this, dt = n / sr, a = d[0].step(), b = d[1].step(), c = d[2].step(), e = d[3].step(), h = d[4].step(), k = d[5].step();
    this.gt *= Math.exp(-dt / 1.1); this.gust += (this.gt - this.gust) * (1 - Math.exp(-dt / 0.55));
    const w = clamp(this.base * (0.75 + 0.6 * a) + 0.8 * this.gust, 0.02, 1.2); this.g = w;
    const howl = 330 + 420 * w + 120 * b, tune = smooth((w - 0.25) / 0.6);
    f[0].set(150 + 70 * w, 0.6, sr); f[1].set(160 + 70 * w, 0.6, sr); f[2].set(howl, 2.2, sr); f[3].set(howl * (1.09 + 0.05 * c), 2.2, sr);
    f[4].set(mtof(t.tune[0]) * (1 + 0.004 * e), 26, sr); f[5].set(mtof(t.tune[1]) * (1 + 0.004 * h), 30, sr); f[6].set(3400 + 1500 * k, 0.6, sr); f[7].set(3700 - 1300 * k, 0.6, sr);
    goal[0] = goal[1] = w * w * t.low; goal[2] = w ** 1.6 * t.howl * (0.8 + 0.35 * b); goal[3] = w ** 1.6 * t.howl * (0.8 - 0.35 * b); goal[4] = tune * t.howl * 0.42 * (0.6 + 0.4 * e); goal[5] = tune * t.howl * 0.32 * (0.6 + 0.4 * h); goal[6] = goal[7] = w * t.air;
    let { n1, n2 } = this; const [f0, f1, f2, f3, f4, f5, f6, f7] = f; s.set(lv); for (let i = 0; i < 8; i++) q[i] = (goal[i] - lv[i]) / n;
    for (let i = 0; i < n; i++) {
      n1 ^= n1 << 13; n1 ^= n1 >>> 17; n1 ^= n1 << 5; n2 ^= n2 << 13; n2 ^= n2 >>> 17; n2 ^= n2 << 5; const x = n1 * 4.656e-10, y = n2 * 4.656e-10;
      f0.tick(x); f1.tick(y); f2.tick(x); f3.tick(y); f4.tick(x); f5.tick(y); f6.tick(x); f7.tick(y);
      const m4 = f4.bp * (s[4] += q[4]) * 0.2, m5 = f5.bp * (s[5] += q[5]) * 0.18;
      l[i] += f0.lp * (s[0] += q[0]) + f2.bp * (s[2] += q[2]) * 0.6 + m4 * 0.8 + m5 * 0.4 + f6.bp * (s[6] += q[6]); r[i] += f1.lp * (s[1] += q[1]) + f3.bp * (s[3] += q[3]) * 0.6 + m4 * 0.4 + m5 * 0.8 + f7.bp * (s[7] += q[7]);
    }
    this.n1 = n1; this.n2 = n2; for (let i = 0; i < 8; i++) lv[i] = goal[i];
  }
  get level(): number { return this.g; }
}
