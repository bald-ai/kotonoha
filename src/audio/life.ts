/**
 * What lives around her. The endless sounds (LOOPS) are the air of a place: water, wind, a square full of people, the same to the left and to the right. In front of that
 * air sit the ones who make a noise now and then: a bird in one tree and another in the next, somebody who walks past in wooden clogs, snow that slides from a branch
 * far away. Nobody has to ask for them: `audio.loop('birds', 0.5)` brings them along, and they leave with it. With headphones they have a place: a sound comes a third of a
 * millisecond later to the ear that is turned away, and duller, and from far away it is mostly room.
 */
import { mtof, smooth } from './dsp.ts';
import type { Loop } from './names.ts';
import type { Studio } from './studio.ts';

/** takes, seconds, LUFS, recipe. They are soft: 6 to 12 dB below a step. */
export const LIFE_SOUNDS: Record<string, [takes: number, sec: number, lufs: number, make: (s: Studio, take: number) => void]> = {
  chirp: [6, 0.9, -35, (s, k) => { const n = (t: number, f0: number, f1: number, d: number, g: number): void => { s.tone(t, d * 1.3, (u) => f0 + (f1 - f0) * Math.min(1, u / d), g, [0.006, d], 0, [-24]); };
    if (k === 0) { n(0, 4186, 3729, 0.09, 0.5); n(0.13, 3136, 3322, 0.11, 0.4); } else if (k === 1) for (let i = 0; i < 6; i++) n(i * 0.07, 3951 + 90 * (i & 1), 3520, 0.045, 0.3 + 0.03 * i); else if (k === 2) { n(0, 2637, 3520, 0.14, 0.4); n(0.2, 3520, 3951, 0.1, 0.45); n(0.33, 3951, 3136, 0.13, 0.35); }
    else if (k === 3) { n(0, 4699, 4186, 0.05, 0.4); n(0.09, 4699, 4186, 0.05, 0.45); n(0.18, 5274, 3951, 0.1, 0.45); } else if (k === 4) { n(0, 3136, 2794, 0.16, 0.45); n(0.26, 2637, 2349, 0.2, 0.4); } else { n(0, 3520, 4699, 0.07, 0.35); n(0.1, 3520, 4699, 0.07, 0.35); n(0.32, 4186, 3520, 0.14, 0.45); } }],
  // a long breath and then its own name: ho … hokekyo
  warbler: [2, 1.8, -36, (s, k) => { const u0 = k ? 1.06 : 1; s.tone(0, 0.95, 1568 * u0, 0.34, (u) => smooth(u / 0.5) * (1 - smooth((u - 0.85) / 0.1)), 0, [-26]); s.tone(1, 0.12, (u) => (2350 + 7000 * u) * u0, 0.34, [0.012, 0.1], 0, [-24]); s.tone(1.12, 0.14, 2093 * u0, 0.3, [0.01, 0.11], 0, [-24]); s.tone(1.27, 0.34, (u) => (3520 - 2600 * u) * u0, 0.34, [0.012, 0.28], 0, [-24]); }],
  owl: [2, 1.9, -33, (s, k) => { const f = k ? 370 : 392; s.tone(0, 0.5, f, 0.3, [0.09, 0.16, 0.2], 0, [-20, -30]); for (const t of [0.62, 0.84]) s.tone(t, 0.2, f * 0.97, 0.18, [0.04, 0.04, 0.1], 0, [-20]); s.tone(1.12, 0.7, (u) => f * (1.02 - 0.06 * u), 0.32, [0.09, 0.3, 0.28], 0, [-20, -30]); s.noise(0, 1.8, 'bp', f * 2, 3, 0.012, (t) => (t < 0.5 || t > 1.1 ? 1 : 0.3)); }],
  // the bell cricket: it does not chirp, it rings
  bellbug: [3, 1.5, -36, (s, k) => { const f = [3951, 4186, 3729][k]; s.tone(0, 1.4, (t) => f * (1 + 0.003 * Math.sin(t * 60)), 0.24, (t) => Math.max(0, Math.sin(Math.PI * t / 1.4)) ** 1.3 * (0.35 + 0.65 * Math.abs(Math.sin(t * (44 + 3 * k))))); }],
  higurashi: [2, 2.6, -36, (s, k) => { const f = k ? 3729 : 3951; for (let i = 0; i < 17; i++) { const t = 0.05 + i * (0.1 + 0.0035 * i); if (t < 2.4) s.tone(t, 0.09, f * (1 - 0.006 * i), 0.3 * Math.sin((Math.PI * (i + 1)) / 18), [0.012, 0.07], 0, [-16]); } }],
  croak: [4, 0.7, -36, (s, k) => { const f = [392, 494, 330, 440][k], n = [6, 4, 8, 5][k]; for (let i = 0; i < n; i++) s.modes(i * (0.03 + 0.005 * k), f * (1 + 0.02 * i), [[1, 0, 0.05], [2.1, -3, 0.04], [3.3, -9, 0.02]], 0.7 * Math.sin((Math.PI * (i + 1)) / (n + 1)), 0, 0.5); }],
  gurgle: [5, 0.8, -36, (s) => { const n = 3 + s.rng.i(4); let t = 0; for (let i = 0; i < n; i++) { const f = s.rng.r(330, 1100), d = s.rng.r(0.05, 0.1); s.tone(t, d * 1.6, (u) => f * (1 + 0.4 * (1 - Math.exp(-u / (d * 0.35)))), s.rng.r(0.25, 0.7), (u) => Math.min(1, u / 0.002) * Math.exp((-u * 5) / d)); t += s.rng.r(0.05, 0.16); } }],
  fish: [2, 0.8, -36, (s, k) => { s.tone(0, 0.1, (u) => 520 * (1 + 1.2 * u / 0.1), 0.6, [0.003, 0.07]); s.noise(0.05, 0.3, 'bp', (t) => 1900 - 2400 * t, 0.7, 0.3, [0.01, 0.2]); for (let i = 0; i < 4 + k; i++) s.tone(0.1 + i * 0.06, 0.08, s.rng.r(700, 1700), 0.12, [0.002, 0.05]); }],
  // water that falls from the edge of a roof into a jar
  eave: [5, 0.6, -36, (s, k) => { const f = mtof([79, 81, 83, 86, 76][k]); s.tone(0, 0.4, (u) => f * (1 + 0.16 * (1 - Math.exp(-u / 0.02))), 0.6, (u) => Math.min(1, u / 0.002) * Math.exp(-u / 0.05), 0, [-18]); s.noise(0, 0.02, 'bp', 3400, 0.8, 0.12, [0.0008, 0.012]); }],
  gust: [3, 5.2, -35, (s, k) => { const top = [760, 620, 900][k]; s.noise(0, 5.2, 'bp', (t) => 240 + top * Math.sin((Math.PI * t) / 5.2) ** 1.6, 1.3, 0.8, (t) => Math.sin((Math.PI * t) / 5.2) ** 2 * (0.85 + 0.15 * Math.sin(t * 5.3 + k))); s.noise(0, 5.2, 'hp', 3200, 0.7, 0.05, (t) => Math.sin((Math.PI * t) / 5.2) ** 3); }],
  // a branch lets go of its snow
  slide: [3, 1.6, -35, (s) => { s.noise(0, 0.9, 'bp', (t) => 2600 - 1500 * t, 0.7, 0.4, (t) => smooth(t / 0.35) * (1 - smooth((t - 0.55) / 0.35))); s.noise(0.72, 0.4, 'lp', 420, 0.8, 0.9, [0.02, 0.24]); s.noise(0.74, 0.7, 'bp', 3800, 0.6, 0.16, [0.02, 0.5]); }],
  ember: [5, 0.25, -36, (s) => { const f = s.rng.r(900, 2400); s.noise(0, 0.03, 'bp', f, 1.2, 0.9, [0.0006, 0.018]); s.modes(0, f * 0.42, [[1, 0, 0.05], [1.9, -7, 0.03]], 0.4); if (s.rng.u() < 0.5) s.noise(s.rng.r(0.05, 0.13), 0.02, 'bp', f * 1.5, 1.2, 0.35, [0.0006, 0.012]); }],
  // somebody says something to somebody, and not one word of it
  murmur: [6, 1.3, -37, (s, k) => { const f0 = [147, 220, 165, 247, 131, 196][k], V = [[420, 900], [560, 1150], [350, 1500], [480, 800], [620, 1300]]; let t = 0.02; const n = 3 + (k % 3); for (let i = 0; i < n; i++) { const [a, b] = V[(i * 2 + k) % 5], d = s.rng.r(0.13, 0.26), p = f0 * s.rng.r(0.92, 1.12); for (const [f, g] of [[a, 1], [b, 0.35]]) s.noise(t, d * 1.2, 'bp', f, 9, 0.5 * g, [0.03, d * 0.5, d * 0.5]); s.tone(t, d * 1.2, (u) => p * (1.03 - 0.1 * (u / d)), 0.2, [0.03, d * 0.5, d * 0.5], 0, [-5, -8, -15]); t += d + s.rng.r(0.01, 0.07); } }],
  // karan, koron: wooden clogs go past
  clogs: [2, 4.4, -37, (s, k) => { const dt = k ? 0.46 : 0.53; for (let i = 0; i < 8; i++) { const t = 0.05 + i * dt, f = i & 1 ? 392 : 523; for (const [o, g] of [[0, 1], [0.09, 0.6]]) s.modes(t + o, f * (o ? 0.89 : 1) * s.rng.r(0.985, 1.015), [[1, 0, 0.09], [1.72, -5, 0.06], [2.61, -9, 0.04]], 0.6 * g * (0.75 + 0.25 * Math.sin((Math.PI * i) / 7)), 0, 0.6); } }],
  stallbell: [2, 1.6, -38, (s, k) => { for (const t of k ? [0, 0.17] : [0]) s.bell(t, 'rin', k ? 93 : 88, 0.4); }],
  // the wheels go over the joint of the rail: front, then back
  joint: [3, 0.5, -34, (s) => { for (const [t, g] of [[0, 1], [0.12, 0.7]]) { s.modes(t, 262 * s.rng.r(0.98, 1.02), [[1, 0, 0.09], [1.72, -4, 0.07], [3.1, -10, 0.03]], 0.7 * g, 0, 1); s.noise(t, 0.03, 'lp', 900, 0.8, 0.3 * g, [0.001, 0.02]); } }],
};

/** what, seconds between two of them, how far to the sides (0..1), how far away (0..1); `past`: it does not sit there, it goes from one side to the other */
interface Kind { what: string; every: [number, number]; wide: number; far: [number, number]; past?: boolean; gain?: number }
export const LIFE: Partial<Record<Loop, Kind[]>> = {
  birds: [{ what: 'chirp', every: [2.5, 8], wide: 0.95, far: [0.15, 0.75] }, { what: 'warbler', every: [20, 48], wide: 0.8, far: [0.5, 0.85] }],
  insects: [{ what: 'bellbug', every: [4, 11], wide: 0.95, far: [0.1, 0.6] }], crickets: [{ what: 'bellbug', every: [5, 13], wide: 0.95, far: [0.1, 0.6] }, { what: 'owl', every: [28, 65], wide: 0.8, far: [0.7, 0.9] }], cicadas: [{ what: 'higurashi', every: [8, 21], wide: 0.9, far: [0.4, 0.85] }],
  frogs: [{ what: 'croak', every: [1.4, 5], wide: 0.95, far: [0.05, 0.7] }], river: [{ what: 'gurgle', every: [2.8, 8.5], wide: 0.9, far: [0, 0.4] }, { what: 'fish', every: [20, 55], wide: 0.7, far: [0.3, 0.7] }], waterfall: [{ what: 'gurgle', every: [3.5, 10], wide: 0.6, far: [0.2, 0.5] }],
  rain: [{ what: 'eave', every: [0.9, 3.4], wide: 0.95, far: [0, 0.35] }], wind: [{ what: 'gust', every: [7, 17], wide: 0.9, far: [0.25, 0.6], past: true }], snow: [{ what: 'slide', every: [15, 42], wide: 0.95, far: [0.35, 0.8] }],
  fire: [{ what: 'ember', every: [1.5, 6.5], wide: 0.3, far: [0, 0.1] }], cablecar: [{ what: 'joint', every: [4.9, 5.3], wide: 0.7, far: [0.05, 0.2] }],
  crowd: [{ what: 'murmur', every: [2.2, 6], wide: 0.95, far: [0.1, 0.6] }, { what: 'clogs', every: [12, 30], wide: 0.95, far: [0.15, 0.4], past: true }, { what: 'stallbell', every: [15, 40], wide: 0.8, far: [0.3, 0.7] }],
};
export interface Call { what: string; pan: number; far: number; gain: number; to?: number }
/** Everybody of one kind: three of them have a seat, they answer each other, and now and then one of them sits down somewhere else. */
export class Flock {
  private seats: { pan: number; far: number }[] = []; private who = 0; private next = 0;
  constructor(readonly k: Kind, private r: () => number) { for (let i = 0; i < 3; i++) this.seats.push(this.seat(i)); this.next = this.wait() * 0.5; }
  private seat(i: number): { pan: number; far: number } { const { wide, far } = this.k; return { pan: wide * Math.max(-1, Math.min(1, (i - 1) * 0.75 + (this.r() - 0.5) * 0.6)), far: far[0] + (far[1] - far[0]) * this.r() }; }
  private wait(): number { const [a, b] = this.k.every; return a + (b - a) * this.r(); }
  /** Called every so often with the seconds that have passed: does somebody make a noise? */
  step(dt: number): Call | null {
    if ((this.next -= dt) > 0) return null; const answer = this.k.every[1] < 12 && this.k.every[1] > this.k.every[0] * 1.5 && this.r() < 0.35; this.next = answer ? 0.5 + this.r() : this.wait();
    if (this.r() < 0.18) this.seats[this.who] = this.seat(this.who); this.who = (this.who + 1 + Math.floor(this.r() * 2)) % 3; const s = this.seats[this.who], left = this.r() < 0.5 ? -1 : 1;
    return { what: this.k.what, pan: this.k.past ? left * this.k.wide : s.pan, far: s.far, gain: (this.k.gain ?? 1) * (0.7 + 0.3 * this.r()), ...(this.k.past ? { to: -left * this.k.wide } : {}) };
  }
}
