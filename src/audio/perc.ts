/** The drum rack: one-shots that the music plays. Each has a few takes so that no two strokes are the same. */
import { mtof } from './dsp.ts';
import { Studio } from './studio.ts';

const SKIN: [number, number, number][] = [[1, 0, 1.15], [1.594, -9, 0.5], [2.136, -12, 0.36], [2.296, -7, 0.4], [2.653, -15, 0.26], [2.918, -16, 0.22], [3.6, -14, 0.2], [4.23, -20, 0.13]];
type Hit = (s: Studio) => Studio;
/** name -> [seconds, takes, recipe]. Levels are matched by ear-model in tools/audio-check.mjs, not here. */
export const HITS: Record<string, [sec: number, takes: number, make: Hit]> = {
  // big drum, played softly with felt-wrapped sticks: the heartbeat of the mountain
  taiko: [1.5, 3, (s) => { const f = 66 * s.rng.r(0.985, 1.015); return s.modes(0, f, SKIN, 0.9, 0, 5, 0.3, 0.03).noise(0, 0.05, 'lp', 700, 0.8, 0.5, [0.001, 0.03]).modes(0, 172, [[1, 0, 0.16], [1.9, -5, 0.09]], 0.16, 0, 2).done(-6); }],
  taikoSoft: [1.2, 3, (s) => { const f = 71 * s.rng.r(0.985, 1.015); return s.modes(0, f, SKIN.map(([a, b, c]) => [a, b * 1.35, c * 0.8]), 0.8, 0, 9, 0.18, 0.03).noise(0, 0.04, 'lp', 380, 0.8, 0.3, [0.002, 0.03]).done(-9); }],
  // a heart under a coat: two soft thumps in one, felt more than heard
  heart: [0.7, 2, (s) => { for (const [t, f, g] of [[0, 66, 1]]) s.tone(t, 0.4, (u) => f * (1 + 0.5 * Math.exp(-u / 0.018)), 0.8 * g, [0.004, 0.2], 0, [-5, -9, -15, -21]).noise(t, 0.06, 'lp', 420, 0.8, 0.35 * g, [0.004, 0.045]); return s.done(-10); }],
  rim: [0.25, 3, (s) => s.modes(0, 905 * s.rng.r(0.97, 1.03), [[1, 0, 0.07], [1.71, -3, 0.05], [2.63, -8, 0.03]], 0.7).modes(0, 210, [[1, 0, 0.09]], 0.3, 0, 1).noise(0, 0.01, 'hp', 2500, 0.7, 0.3, [0.0004, 0.006]).done(-9)],
  shime: [0.35, 4, (s) => { const f = 372 * s.rng.r(0.985, 1.015); return s.modes(0, f, SKIN.map(([a, b, c]) => [a, b * 0.7, c * 0.17 + 0.02]), 0.7, 0, 0.35, 0.05, 0.02).noise(0, 0.03, 'bp', 2900, 0.8, 0.5, [0.0005, 0.018]).done(-9); }],
  // small hourglass drum: the player squeezes the ropes after the stroke, so it says "pon" with a question mark
  tsuzumi: [0.8, 3, (s) => { const f = 186 * s.rng.r(0.98, 1.02), F = (t: number): number => f * (1 + 0.27 * (1 - Math.exp(-Math.max(0, t - 0.012) / 0.06))); return s.tone(0, 0.75, F, 0.8, [0.002, 0.5], 0, [-13, -24]).tone(0, 0.3, (t) => F(t) * 1.61, 0.22, [0.002, 0.16]).noise(0, 0.03, 'bp', 1300, 0.9, 0.35, [0.0007, 0.02]).done(-8); }],
  mokugyo: [0.35, 4, (s) => { const f = 312 * s.rng.r(0.975, 1.025); return s.modes(0, f, [[1, 0, 0.16], [1.74, -7, 0.09], [2.87, -14, 0.05]], 0.8, 0, 1.3, 0.03, 0.02).noise(0, 0.02, 'lp', 1100, 0.7, 0.25, [0.0012, 0.012]).done(-9); }],
  mokuHi: [0.3, 4, (s) => { const f = 468 * s.rng.r(0.975, 1.025); return s.modes(0, f, [[1, 0, 0.13], [1.71, -7, 0.07], [2.9, -14, 0.04]], 0.8, 0, 1, 0.03, 0.02).noise(0, 0.02, 'lp', 1500, 0.7, 0.22, [0.001, 0.01]).done(-9); }],
  block: [0.2, 4, (s) => { const f = 1040 * s.rng.r(0.98, 1.02); return s.modes(0, f, [[1, 0, 0.085], [1.53, -6, 0.05], [2.68, -11, 0.03]], 0.7, 0, 0.35).noise(0, 0.008, 'bp', 3000, 0.7, 0.25, [0.0003, 0.005]).done(-10); }],
  // two hardwood clappers: the sound that opens the curtain in a theatre
  hyoshigi: [0.5, 3, (s) => { const f = 2050 * s.rng.r(0.985, 1.015); for (const [at, g] of [[0, 0.8], [0.0016, 0.45]]) s.modes(at, f * s.rng.r(0.99, 1.01), [[1, 0, 0.17], [1.58, -4, 0.1], [2.37, -8, 0.06], [3.4, -13, 0.03]], g).noise(at, 0.006, 'hp', 3500, 0.7, 0.35 * g, [0.0002, 0.004]); return s.done(-8); }],
  // shrine bells on a handle; also, quietly, sleigh bells
  suzu: [0.5, 5, (s) => s.grains(0, 0.11, (t) => 150 * Math.exp(-t / 0.05) + 6, (t) => s.modes(t, s.rng.pick([4150, 4720, 5330, 5980, 6610, 7420]) * s.rng.r(0.985, 1.015), [[1, 0, 0.26], [1.47, -8, 0.12]], 0.16 * s.rng.r(0.4, 1) * Math.exp(-(t) / 0.06), s.rng.r(-0.5, 0.5), 0.02)).noise(0, 0.05, 'hp', 7000, 0.7, 0.03, [0.002, 0.05]).done(-12)],
  suzuLong: [1.3, 2, (s) => s.grains(0, 0.75, (t) => 90 * Math.exp(-t / 0.4) * (0.45 + 0.55 * Math.abs(Math.sin(t * 21))), (t) => s.modes(t, s.rng.pick([4150, 4720, 5330, 5980, 6610, 7420]) * s.rng.r(0.985, 1.015), [[1, 0, 0.3], [1.47, -8, 0.14]], 0.12 * s.rng.r(0.4, 1) * Math.exp(-t / 0.5), s.rng.r(-0.6, 0.6), 0.02)).done(-13)],
  // paper brushed with the palm, the softest shaker there is
  brush: [0.3, 5, (s) => { const a = s.rng.r(0.018, 0.034); return s.noise(0, 0.2, 'bp', (t) => 3300 + 1500 * Math.sin(t * 40), 0.8, 0.4, [a, 0.13]).grains(0, 0.09, 260, (t) => s.noise(t, 0.003, 'hp', 4500, 0.7, 0.2 * s.rng.u(), [0.0004, 0.002])).done(-14); }],
  // a drop falling into a buried jar
  drop: [1.4, 5, (s) => { const f = mtof(s.rng.pick([76, 78, 81, 83, 71])), up = s.rng.r(0.2, 0.5); return s.tone(0, 0.09, (t) => f * 1.9 * (1 + up * (1 - Math.exp(-t / 0.018))), 0.4, [0.0015, 0.05]).bell(0.012, 'jar', 69 + 12 * Math.log2(f / 440), 0.8, 0, 99, 1.6).done(-12); }],
  frog: [0.42, 3, (s) => { const n = 4 + s.rng.i(3); for (let i = 0; i < n; i++) s.modes(i * s.rng.r(0.024, 0.029) + i * i * 0.0006, 640 * s.rng.r(0.96, 1.04) * (1 + i * 0.03), [[1, 0, 0.05], [1.66, -5, 0.03], [2.7, -11, 0.02]], 0.25 + 0.5 * (i / n), 0, 0.4); return s.done(-12); }],
};
