/** Sounds of the long way round (docs/EXPANSION.md): the lost property office (a3c), the tea house (a4d), the hiding lights. Short and dry, and whatever has a pitch is in tune: `pitch` = semitones up. */
import { mtof, smooth } from './dsp.ts';
import type { Studio } from './studio.ts';

const TAU = Math.PI * 2, CUP: [number, number, number][] = [[1, 0, 0.3], [2.71, -7, 0.13], [5.2, -15, 0.06]];
type Recipe = [takes: number, sec: number, lufs: number, make: (s: Studio, take: number) => void, o?: { send?: number; vary?: number; gap?: number }];
export const DETOUR_SOUNDS = {
  // ---- a3c: the cat that is poured ----
  catpour: [2, 3.3, -31, (s, k) => { // a purr that runs through a pipe: round the first bend, a little faster, round the second, and out
    const e = (t: number): number => smooth(t / 0.35) * (1 - smooth((t - 2.5) / 0.7)), beat = (t: number): number => (24 + k) * t + 1.2 * t * t, a = (t: number): number => e(t) * (0.22 + 0.78 * Math.max(0, Math.sin(TAU * beat(t))) ** 1.5), pipe = (t: number): number => 330 + 150 * Math.sin(t * 2.1) + 90 * t;
    s.noise(0, 3.2, 'lp', 300, 1.1, 1.0, a).noise(0, 3.2, 'bp', pipe, 7, 0.9, a).noise(0, 3.2, 'bp', (t) => pipe(t) * 2.4, 6, 0.3, a).tone(0, 3.2, 74, 0.25, a, 0, [-4, -8, -13]); for (let i = 0; i < 5; i++) { const t = 0.5 + i * 0.5 + s.rng.r(0, 0.2), f = s.rng.r(320, 620); s.tone(t, 0.12, (u) => f * (1 + 0.3 * (1 - Math.exp(-u / 0.03))), 0.1, [0.004, 0.09]); } }, { send: 0.3, vary: 0.1 }],
  brolly: [4, 0.65, -30, (s) => { s.noise(0, 0.16, 'bp', (t) => 1500 + 6000 * t, 0.8, 0.5, (t) => smooth(t / 0.02) * (0.5 + 0.5 * Math.sin(TAU * 31 * t)) * (1 - smooth((t - 0.1) / 0.06))); s.modes(0.13, 392 * s.rng.r(0.97, 1.03), [[1, 0, 0.05], [2.3, -7, 0.03]], 0.35, 0, 0.6); s.noise(0.14, 0.34, 'lp', (t) => 320 + 1500 * Math.exp(-t / 0.05), 0.8, 1.1, [0.006, 0.2]); s.noise(0.16, 0.3, 'bp', 2700, 0.6, 0.12, [0.03, 0.22]); }],
  chute: [2, 1.9, -29, (s, k) => { // down the tin slide, faster and faster, and thump
    const f = (t: number): number => 520 + 260 * t; s.noise(0, 1.15, 'bp', f, 5, 0.8, (t) => smooth(t / 0.25) * (0.75 + 0.25 * Math.sin(TAU * (9 + 6 * t) * t)) * (1 - smooth((t - 1.05) / 0.08))); s.noise(0, 1.15, 'bp', (t) => 2300 + 1200 * t, 1.2, 0.2, (t) => smooth(t / 0.5) * (1 - smooth((t - 1.05) / 0.08)));
    s.tone(1.12, 0.25, (t) => 92 * (1 + 0.5 * Math.exp(-t / 0.012)), 1, [0.002, 0.17], 0, [-8, -15]); s.modes(1.12, 247 + 20 * k, [[1, 0, 0.2], [2.71, -9, 0.1], [4.6, -14, 0.06]], 0.35, 0, 0.8); s.noise(1.13, 0.3, 'lp', 900, 0.8, 0.35, [0.005, 0.16]); }, { send: 0.25 }],
  // ---- a4d: the table band and the old till ----
  slurp: [3, 0.62, -31, (s, k) => { const d = 0.42 + 0.05 * k; s.noise(0, d + 0.1, 'bp', (t) => 480 + 1700 * (t / d) ** 1.6, 5, 1, (t) => smooth(t / 0.05) * (0.45 + 0.55 * Math.sin(TAU * (21 + 9 * t) * t) ** 2) * (1 - smooth((t - d) / 0.05))); s.tone(d, 0.07, (t) => 620 + 2600 * t, 0.35, [0.002, 0.045]); }, { send: 0.08 }],
  crunch: [4, 0.3, -31, (s) => { for (let i = 0; i < 3; i++) { const t = i * 0.055 + s.rng.r(0, 0.012), f = s.rng.r(1500, 3100); s.noise(t, 0.05, 'bp', f, 1.1, 0.9 - 0.2 * i, [0.0008, 0.032]); s.noise(t, 0.04, 'lp', 520, 0.8, 0.5, [0.001, 0.028]); } }, { send: 0.06 }],
  spoon: [3, 0.7, -32, (s, k) => { const f = mtof([86, 88, 86][k]); for (const [t, g] of [[0, 1], [0.085, 0.45], [0.14, 0.2]]) s.modes(t, f * (1 + 0.004 * s.rng.g()), CUP, 0.5 * g, 0, 0.12); s.noise(0, 0.012, 'bp', 2600, 0.9, 0.12, [0.0005, 0.008]); }, { send: 0.12 }],
  hm: [3, 0.55, -31, (s, k) => { const f0 = [185, 220, 165][k], f = (t: number): number => f0 * (1 + 0.42 * smooth((t - 0.14) / 0.24)), e = (t: number): number => smooth(t / 0.05) * (1 - smooth((t - 0.34) / 0.12)); s.tone(0, 0.5, f, 0.5, e, 0, [-7, -13, -19, -27]); s.noise(0, 0.5, 'bp', (t) => f(t) * 2, 8, 0.05, e); }, { send: 0.08 }],
  string: [2, 1.4, -28, (s) => { s.pluck(0, 'bass', 50, 0.7); }, { send: 0.08, vary: 0.1 }], // one plucked bass note, D3
  ching: [3, 1.5, -30, (s, k) => { for (let i = 0; i < 4; i++) { const t = 0.02 + i * 0.045; s.modes(t, 1050 + 90 * i, [[1, 0, 0.025], [2.4, -7, 0.015]], 0.28, 0, 0.12); } s.tone(0.2, 0.12, 110, 0.5, [0.002, 0.07], 0, [-9]); s.modes(0.2, 415, [[1, 0, 0.07], [2.2, -8, 0.04]], 0.25, 0, 0.6); s.bell(0.215, 'box', [93, 90, 93][k], 0.62, 0, 1.2); s.bell(0.225, 'rin', [93, 90, 93][k], 0.22, 0, 1.3); }, { send: 0.2, vary: 0.15 }],
  ratchet: [5, 0.09, -37, (s) => { s.modes(0, 720 * s.rng.r(0.96, 1.04), [[1, 0, 0.035], [2.76, -8, 0.02]], 0.5, 0, 0.25); s.tone(0, 0.05, 140, 0.35, [0.001, 0.03]); s.noise(0, 0.008, 'bp', 2100, 1, 0.12, [0.0005, 0.005]); }, { send: 0.05, gap: 25 }],
  kettle: [2, 2.9, -28, (s, k) => { // it has been waiting for this: up, wobble, and the lid jumps
    const up = (t: number): number => 520 * (1 + 0.95 * smooth(t / 1.5)) * (1 + 0.011 * Math.sin(TAU * (5 + 2.4 * t) * t)) * (k ? 1.06 : 1), e = (t: number): number => smooth(t / 0.7) * (1 - smooth((t - 2.25) / 0.35)); s.tone(0, 2.7, up, 0.34, e, -0.1, [-16, -24]); s.tone(0.3, 2.4, (t) => up(t + 0.3) * 1.2, 0.14, (t) => e(t + 0.3), 0.1, [-22]); s.noise(0, 2.7, 'bp', (t) => up(t) * 1.5, 1.4, 0.16, e);
    for (let i = 0; i < 9; i++) s.modes(1.2 + i * 0.125 + s.rng.r(0, 0.03), 1046 * s.rng.r(0.95, 1.05), [[1, 0, 0.06], [2.7, -8, 0.03]], 0.12 + 0.012 * i, 0, 0.2); }, { send: 0.25 }],
} satisfies Record<string, Recipe>;
