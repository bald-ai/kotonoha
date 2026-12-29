/**
 * The language of yes and no (stage 6, G4). Every leaf that she hangs is answered at once, several hundred times in the game, so these have to be a pleasure the hundredth time:
 * short, dry, warm, and never twice exactly the same.
 *
 *   take  a leaf comes off and flies  ·  caught  it lies in the hand  ·  lift  she takes one out of the hand  ·  near  it snaps into the empty place, as a preview
 *   lock  the "tok" of a yes: a go stone on a board of kaya wood. Then two notes (yesSound below): one hand with one string in the whole game, and on top the light of the act
 *   no    four small jokes, soft; the leaf is back in the hand in all of them, and has the last word
 *   card  the large card: a breath of paper (its one string is cardSound)  ·  keep  the card flies into the notebook, which closes on it
 *   strike  the strip ticks off what is done: one stroke of the brush  ·  line  the next line writes itself  ·  glow  a place that waits for the leaf in her hand
 */
import { Rng, TAU, mtof, smooth } from './dsp.ts';
import { pitch } from './score.ts';
import { Studio } from './studio.ts';

type Env = [number, number] | [number, number, number] | ((t: number) => number);
/** What sfx.ts lends: the ways paper and wood move. */
export interface Kit {
  crackle: (s: Studio, at: number, sec: number, dens: number, f: number | ((t: number) => number), q: number, g: number, e: Env, pan?: number) => Studio;
  rustle: (s: Studio, at: number, sec: number, g: number, f0?: number, f1?: number, pan?: number) => Studio;
  snap: (s: Studio, at: number, g: number, f?: number, pan?: number) => Studio;
}
const WOOD: [number, number, number][] = [[1, 0, 0.12], [1.72, -4, 0.08], [2.61, -8, 0.05], [3.9, -13, 0.03]];
/** The leaf lies in the hand again: a pat of paper on wool. */
const pat = (k: Kit, s: Studio, at: number, g: number): Studio => { s.noise(at, 0.09, 'lp', 460, 0.8, g, [0.004, 0.06]); return k.snap(s, at + 0.004, g * 0.32, 2100); };
type Recipe = [takes: number, sec: number, lufs: number, make: (s: Studio, take: number) => void, o?: { send?: number; vary?: number; gap?: number; stereo?: boolean }];

export const leafSounds = (k: Kit): Record<'take' | 'lift' | 'near' | 'lock' | 'no' | 'card' | 'keep' | 'strike' | 'line' | 'glow' | 'fill' | 'stick' | 'caught', Recipe> => ({
  // the stalk lets go, and the air carries it. (That it lies in the hand is 'caught', at the end of the list: only the picture knows when)
  take: [4, 0.46, -31.5, (s, i) => { k.snap(s, 0, 0.75, 3300 + 200 * i); s.modes(0.001, 1180 + 60 * i, WOOD, 0.16, 0, 0.4); s.noise(0.02, 0.27, 'bp', (t) => 900 + 9200 * t, 1.1, 0.5, (t) => smooth(t / 0.17) * (1 - smooth((t - 0.18) / 0.09))); k.crackle(s, 0.03, 0.24, 700, (t) => 2400 + 7000 * t, 0.9, 0.45, [0.1, 0.05, 0.08]); }, { send: 0.12, vary: 0.8 }],
  lift: [4, 0.2, -34, (s, i) => { k.rustle(s, 0, 0.11, 0.7, 2300 + 150 * i, 4700); k.snap(s, 0.052, 0.5, 3500); }, { send: 0.08, vary: 1 }],
  // a small lid that finds its box. It asks with a note, and that is the first of the two notes the yes would have, an octave higher (index.ts tunes it: D6 is its zero)
  near: [4, 0.16, -33.5, (s, i) => { k.snap(s, 0, 0.34, 3700 + 250 * i); s.modes(0.003, 1174.7, [[1, 0, 0.09], [1.72, -9, 0.03]], 0.55, 0, 0.6); s.modes(0.004, 420, WOOD, 0.2, 0, 1.2); }, { send: 0.06, vary: 0.06, gap: 90 }],
  // a go stone on kaya: the click of the stone, the short dry voice of the board, and its belly
  lock: [6, 0.32, -27, (s, i) => { const f = [602, 624, 588, 640, 611, 596][i]; s.noise(0, 0.012, 'bp', 2900, 0.8, 0.5, [0.0004, 0.008]); s.modes(0, f, [[1, 0, 0.075], [1.61, -4, 0.05], [2.73, -9, 0.03], [4.1, -15, 0.016]], 0.75, 0, 0.45); s.modes(0.0012, 214 + 3 * i, [[1, 0, 0.13], [1.58, -6, 0.08]], 0.62, 0, 1.5); s.tone(0, 0.12, (t) => 118 * (1 + 0.5 * Math.exp(-t / 0.01)), 0.42, [0.0015, 0.075]); }, { send: 0.14, vary: 0.25, gap: 60 }],
  // Four small jokes, all built the same way and laid along the film of the leaf: it shakes its head (to 0.55 s): somebody believes in it; it flies home (to 1.17 s): it goes wrong; it lies in the hand (that is 'caught', the game plays it);
  // a pause, and then the leaf has the last word, much too late and very small.
  no: [4, 1.7, -28, (s, i) => {
    if (i === 0) { // a bamboo whistle climbs, hangs in the air, looks down, and falls all the way home; and then into a bucket
      const f = (t: number): number => (t < 0.26 ? 470 * 2 ** (1.12 * smooth(t / 0.26)) : t < 0.55 ? 1022 * (1 + 0.012 * (1 + 4 * (t - 0.26)) * Math.sin((t - 0.26) * 88)) * (1 - 0.1 * (t - 0.26)) : 992 * Math.exp(-(t - 0.55) * 3.15)), e = (t: number): number => smooth(t / 0.03) * (t < 0.55 ? 0.62 + 0.38 * smooth(t / 0.26) : Math.exp(-(t - 0.55) * 1.6)) * (1 - smooth((t - 1.02) / 0.07));
      s.tone(0, 1.1, f, 0.3, e, 0, [-15, -24]).noise(0, 1.1, 'bp', (t) => f(t) * 2.02, 2.6, 0.2, e); s.tone(1.47, 0.09, (t) => 290 + 5200 * t, 0.74, [0.004, 0.05]).noise(1.47, 0.04, 'lp', 700, 0.8, 0.5, [0.002, 0.03]);
    } else if (i === 1) { // a hollow wooden head: no. No. … And one hair stands up again
      const pok = (at: number, f: number, g: number): void => { s.modes(at, f, [[1, 0, 0.15], [1.52, -9, 0.07], [2.41, -15, 0.04]], g, 0, 1.3, 0.09, 0.02); s.noise(at, 0.02, 'bp', f * 3.1, 1.2, 0.2 * g, [0.0008, 0.014]); };
      pok(0.02, 338, 0.85); pok(0.25, 268, 0.95); k.rustle(s, 0.56, 0.24, 0.2, 1700, 4300); k.rustle(s, 0.8, 0.24, 0.14, 3900, 1500); s.modes(1.48, 1244, [[1, 0, 0.08], [1.72, -9, 0.04]], 0.74, 0, 0.5);
    } else if (i === 2) { // a ruler over the edge of a table: it is pulled in, faster and faster, off it goes, and one bit of it does not want to stop
      const hit = (at: number, f: number, g: number): void => { s.modes(at, f, [[1, 0, 0.075], [2.02, -7, 0.045], [3.03, -13, 0.03]], g, 0, 1.1); s.noise(at, 0.012, 'bp', 1500, 0.9, 0.16 * g, [0.0006, 0.009]); };
      let t = 0, d = 0.098, f = 142; while (t < 0.6) { hit(t, f, 0.8 - 0.4 * (t / 0.6)); t += d; d = Math.max(0.0175, d * 0.865); f *= 1.062; } k.snap(s, 0.61, 0.4, 2600); s.noise(0.62, 0.42, 'bp', (u) => 2300 - 1500 * smooth(u / 0.42), 1.3, 0.1, (u) => smooth(u / 0.08) * (1 - smooth((u - 0.2) / 0.22))); hit(1.46, 330, 0.62); hit(1.505, 352, 0.36);
    } else { // somebody has stepped on it: meep. On the way home it fills up again, slowly, and it is a question
      const v = (at: number, sec: number, f: (t: number) => number, g: number, e: Env): void => { s.tone(at, sec, f, g, e, 0, [-5, -8, -12, -17]).noise(at, sec, 'bp', (t) => f(t) * 2.4, 1.6, g * 0.5, e); };
      v(0, 0.15, (t) => 1010 - 1500 * Math.max(0, t - 0.03), 0.27, [0.006, 0.075, 0.06]); v(0.5, 0.52, (t) => 455 * 2 ** (1.05 * (t / 0.52) ** 1.8) * (1 + 0.012 * Math.sin(t * 118)), 0.085, (t) => smooth(t / 0.1) * (0.5 + 0.5 * (t / 0.52)) * (1 - smooth((t - 0.46) / 0.06))); v(1.47, 0.08, (t) => 1130 + 900 * t, 0.2, [0.005, 0.035, 0.035]);
    }
  }, { send: 0.16, vary: 0.35, gap: 120 }],
  // the large card opens: one breath
  card: [3, 0.62, -35, (s, i) => { const e = (t: number): number => smooth(t / 0.17) * (1 - smooth((t - 0.2) / 0.36)); s.noise(0, 0.6, 'bp', (t) => 620 + 1500 * Math.sin(Math.min(1, t / 0.5) * Math.PI * 0.6) + 60 * i, 0.9, 0.8, e); k.crackle(s, 0.02, 0.4, 420, 3000, 0.8, 0.5, [0.12, 0.05, 0.2]); }, { send: 0.2, vary: 0.4 }],
  // … and flies into the notebook: air, a page, and it is shut
  keep: [3, 0.62, -35, (s) => { s.noise(0, 0.3, 'bp', (t) => 1100 + 6500 * t, 0.9, 0.45, (t) => smooth(t / 0.16) * (1 - smooth((t - 0.2) / 0.1))); k.crackle(s, 0.03, 0.26, 520, 3500, 0.9, 0.4, [0.1, 0.06, 0.1]); s.noise(0.33, 0.1, 'lp', 520, 0.8, 0.7, [0.003, 0.07]); k.snap(s, 0.331, 0.34, 2300); s.modes(0.333, 196, WOOD, 0.22, 0, 1.6); }, { send: 0.1, vary: 0.5 }],
  // ticked off: the brush lands, a short stroke down, a long one up, and where it lifts there is a little wood under the paper
  strike: [4, 0.62, -35, (s, i) => {
    const long = 0.26 + 0.015 * i, stroke = (t: number, d: number, g: number, f0: number, f1: number): void => { const e = (u: number): number => smooth(u / 0.014) * (0.7 + 0.3 * Math.sin((u / d) * Math.PI)) * (1 - smooth((u - d * 0.68) / (d * 0.36))), f = (u: number): number => f0 + (f1 - f0) * smooth(u / d); s.noise(t, d + 0.03, 'bp', f, 0.5, 0.6 * g, e); k.crackle(s, t, d + 0.02, 2600, (u) => f(u) * 1.2, 0.7, 0.9 * g, e); k.crackle(s, t, d + 0.02, 320, 1200, 0.8, 0.8 * g, e); };
    s.noise(0, 0.05, 'lp', 700, 0.8, 0.5, [0.003, 0.035]); stroke(0, 0.1, 0.8, 2500, 1500); stroke(0.115, long, 1, 1300, 4700); s.modes(0.13 + long, [587, 659, 587, 494][i], [[1, 0, 0.12], [1.72, -7, 0.06]], 0.13, 0, 1.4); }, { send: 0.08, vary: 0.4 }],
  // somebody writes in the next room
  line: [4, 0.72, -46, (s) => { let t = 0; for (let j = 0; j < 4; j++) { const d = s.rng.r(0.07, 0.15), f = s.rng.r(2100, 3100); s.noise(t, d + 0.02, 'bp', (u) => f + 2600 * u, 0.8, 0.5, [0.012, d * 0.5, d * 0.45]); k.crackle(s, t, d, 1500, f * 1.2, 0.8, 0.7, [0.01, d * 0.5, d * 0.45]); t += d + s.rng.r(0.02, 0.06); } }, { send: 0.05, vary: 0.8 }],
  // light on glass, from where the place is: D, E, A, B, which are in every key of the game; they come in this order
  glow: [5, 1.5, -35, (s, i) => { const f = mtof([93, 95, 98, 100, 105][i]), e = (t: number): number => smooth(t / 0.16) * Math.exp(-Math.max(0, t - 0.16) / 0.3); s.tone(0, 1.45, f, 0.3, (t) => e(t) * (0.8 + 0.2 * Math.sin(t * 39 + i)), 0, [-19]).tone(0, 1.45, f * 1.003, 0.17, (t) => e(t) * (0.8 + 0.2 * Math.sin(t * 31)), 0); s.tone(0.03, 1.4, f / 2, 0.12, (t) => e(t)); s.noise(0, 0.9, 'bp', 7600, 1.2, 0.05, (t) => e(t) * (0.5 + 0.5 * Math.sin(t * 47) ** 2)); }, { send: 0.5, vary: 0, gap: 0 }],

  // ---- the first valley ----
  // a bottle that fills up, and he is the cork: the note climbs, the bubbles hurry, and at the end his cheeks tremble
  fill: [2, 2.8, -28, (s, i) => {
    const D = 2.72, up = (t: number): number => (t / D) ** 1.5, f = (t: number): number => (178 + 14 * i) * 4.1 ** up(t), e = (t: number): number => smooth(t / 0.12) * (0.35 + 0.65 * up(t)) * (1 - smooth((t - D + 0.05) / 0.05)), shake = (t: number): number => { const k = smooth((t - 1.5) / 1.1); return 1 - 0.55 * k * (0.5 + 0.5 * Math.sin(TAU * (11 + 7 * k) * t)); };
    s.noise(0, D, 'bp', f, 9, 1.3, (t) => e(t) * shake(t)).noise(0, D, 'bp', (t) => f(t) * 2.02, 11, 0.55, (t) => e(t) * shake(t)).tone(0, D, f, 0.13, (t) => e(t) * shake(t), 0, [-15]); s.noise(0, D, 'lp', (t) => 300 + 500 * up(t), 0.8, 0.3, e);
    s.grains(0.05, D - 0.15, (t) => 7 + 34 * up(t), (t) => { const h = f(t) * s.rng.r(1.7, 3.1); s.tone(t, 0.07, (u) => h * (1 + 0.4 * (1 - Math.exp(-u / 0.016))), 0.16 * s.rng.r(0.3, 1), (u) => Math.min(1, u / 0.0015) * Math.exp(-u / 0.012)); });
    s.tone(1.75, D - 1.75, (t) => 760 + 420 * (t / 0.97) + 26 * Math.sin(TAU * 17 * t), 0.05, (t) => smooth(t / 0.4) * (1 - smooth((t - 0.93) / 0.04)), 0, [-8, -14]); }, { send: 0.2, vary: 0.2, gap: 200 }],
  // paper on wool: it lands, it clings, one hair crackles
  stick: [3, 0.4, -32, (s, i) => { s.noise(0, 0.13, 'lp', 520 - 30 * i, 0.8, 1, [0.006, 0.085]); s.tone(0, 0.12, (t) => 148 * (1 + 0.3 * Math.exp(-t / 0.012)), 0.3, [0.003, 0.07]); k.snap(s, 0.003, 0.32, 1900); k.crackle(s, 0.045, 0.24, 900, 4600, 0.9, 0.13, [0.03, 0.2]); }, { send: 0.08, vary: 0.5 }],
  // it lies in the hand
  caught: [3, 0.2, -36, (s, i) => { pat(k, s, 0, 1); s.tone(0, 0.09, (t) => (172 + 9 * i) * (1 + 0.25 * Math.exp(-t / 0.01)), 0.22, [0.002, 0.055]); k.rustle(s, 0.02, 0.09, 0.16, 2600, 3600); }, { send: 0.06, vary: 0.7 }],
});

/** The light that an act puts on top of the string: which bell, how many octaves higher, how strong. */
const LIGHT: Record<string, ['ishi' | 'jar' | 'box' | 'celesta' | 'rin', number, number]> = { stone: ['ishi', 0, 0.34], river: ['jar', 0, 0.62], lantern: ['box', 0, 0.5], summit: ['celesta', 12, 0.36], home: ['box', 0, 0.44] };
/** The last right answer does not come to rest: root and fifth of the dominant, open, so that the finale can walk in. [bass, three notes]; the second three are for a long puzzle, whose steps have climbed higher already. */
const OPEN: Record<string, [string, [string, string, string], [string, string, string]]> = {
  stone: ['D3', ['A4', 'D5', 'A5'], ['D5', 'A5', 'D6']], river: ['B2', ['B4', 'E5', 'B5'], ['E5', 'B5', 'D6']], lantern: ['E3', ['B4', 'E5', 'B5'], ['E5', 'B5', 'E6']], summit: ['A2', ['A4', 'E5', 'A5'], ['E5', 'A5', 'B5']], home: ['A2', ['A4', 'E5', 'A5'], ['E5', 'A5', 'B5']],
};
/** How many steps the stair of the right leaves has (index.ts: every right leaf of a place is one step higher than the one before it). */
export const STEPS = 8;
/** Note number i of the ladder of an act; above its last note it goes on in the next octave. */
export const rungOf = (ladder: readonly string[], i: number): number => (i < ladder.length ? pitch(ladder[i])[0] : pitch(ladder[ladder.length - 5 + (i - ladder.length)])[0] + 12);
/**
 * The two notes of a yes. `step` = 0…7: from this step of the ladder of the act to the next but one, a third or a fourth, always upwards; so both notes are higher than those of the leaf before. 'a', 'b' = the last one of a puzzle (b: high up on the stair).
 * A string plucked with the finger, the second note a little later than one expects and a little longer; the higher it climbs, the more light lies on it.
 */
export function yesSound(sr: number, act: string, step: string, ladder: readonly string[]): Studio {
  const [bell, oct, much] = LIGHT[act] ?? LIGHT.home, n = (x: string): number => pitch(x)[0], last = step === 'a' || step === 'b';
  if (!last) {
    const k = Math.max(0, Math.min(STEPS - 1, parseInt(step) || 0)), a = rungOf(ladder, k), b = rungOf(ladder, k + 2), d = 0.135, s = new Studio(sr, 1.75, 7001 + k * 37 + act.length * 911), r = new Rng(17 + k);
    s.pluck(0, 'finger', a, 0.52 + 0.015 * k, {}).pluck(d, 'finger', b, 0.68 + 0.015 * k, {}).pluck(d + 0.006, 'finger', b - 12, 0.3, {}, 0, 0.7);
    const up = b + oct > 96 ? 0 : oct; /* (light, but never a needle) */ s.bell(0.002, bell, a + up, much * 0.72 * r.r(0.95, 1.05)).bell(d + 0.002, bell, b + up, much); if (k > 0) s.bell(d + 0.012, 'rin', b + (b < 80 ? 12 : 0), 0.1 + 0.035 * k, 0, 1.6);
    s.tone(0, 0.8, mtof(a - 12), 0.035, [0.03, 0.6], 0, [-14]).tone(d, 1.4, mtof(b - 12), 0.055, [0.05, 1.1], 0, [-13, -22]); return s.shape((t) => 1 - smooth((t - 0.85) / 0.85)).level(-24);
  }
  const [low, one, two] = OPEN[act] ?? OPEN.home, [x, y, z] = (step === 'a' ? one : two).map(n), s = new Studio(sr, 2.9, 7331 + act.length * 911, true), at = [0, 0.115, 0.25];
  [x, y, z].forEach((m, i) => { s.pluck(at[i], 'finger', m, 0.52 + 0.09 * i, {}, -0.25 + 0.25 * i).bell(at[i] + 0.002, bell, m + oct, much * (0.75 + 0.14 * i), -0.3 + 0.3 * i); }); s.pluck(at[2], 'bass', n(low), 0.62, {}, 0, 0.9).bell(at[2] + 0.01, 'rin', z + (z < 80 ? 12 : 0), 0.32, 0.25, 2.2);
  s.tone(at[2], 2.2, mtof(n(low) + 12), 0.05, [0.12, 1.8], -0.2, [-12, -20]).tone(at[2], 2.2, mtof(x), 0.03, [0.2, 1.7], 0.2, [-15]);
  // … and a breath goes in that belongs to what comes next: it is at its fullest at 0.95 s, when the finale begins
  for (const p of [-0.6, 0.6]) s.noise(0.3, 0.95, 'bp', (t) => 700 + 3600 * smooth(t / 0.7), 0.8, 0.12, (t) => smooth(t / 0.62) ** 1.5 * (1 - smooth((t - 0.64) / 0.22)), p);
  return s.shape((t) => 1 - smooth((t - 1.05) / 1.8)).level(-22.5);
}
/** What she writes is built like a chord: every stroke is one note of the chord of the act, from below upwards (12 are enough for every sign she writes); 'z' = after the last stroke the hand strums it once. */
const RUNGS: Record<string, string> = { stone: 'G3 D4 G4 A4 B4 D5 E5 G5 A5 B5 D6 G6', river: 'E3 B3 E4 G4 A4 B4 D5 E5 G5 A5 B5 E6', lantern: 'A3 E4 A4 B4 C#5 E5 F#5 A5 B5 C#6 E6 A6', summit: 'D3 A3 D4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6', home: 'D3 A3 D4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6' };
export function strokeSound(sr: number, act: string, step: string): Studio {
  const m = (RUNGS[act] ?? RUNGS.home).split(' ').map((x) => pitch(x)[0]), [bell, oct, much] = LIGHT[act] ?? LIGHT.home;
  if (step === 'z') { const s = new Studio(sr, 3.2, 7900 + act.length, true); [0, 1, 2, 4, 7].forEach((j, i) => { const at = i * 0.042 + i * i * 0.004; s.pluck(at, i ? 'finger' : 'bass', m[j], 0.5 + 0.05 * i, {}, -0.4 + 0.2 * i, i ? 1 : 0.7); if (i > 1) s.bell(at + 0.003, bell, m[j] + oct, much * 0.55, -0.4 + 0.25 * i); }); return s.shape((t) => 1 - smooth((t - 1.3) / 1.9)).level(-24); }
  const i = Math.max(0, Math.min(11, +step || 0)), s = new Studio(sr, 1.9, 7920 + i * 31 + act.length); s.pluck(0, 'finger', m[i], 0.62, {}); s.bell(0.004, bell, m[i] + (m[i] < 62 ? 12 : 0) + oct, much * 0.5); s.tone(0, 1.2, mtof(m[i]), 0.04, [0.03, 0.9], 0, [-12, -20]); return s.shape((t) => 1 - smooth((t - 0.9) / 0.95)).level(-26.5);
}
/** The one string of the large card: low, plucked with the finger, and its octave a moment later as if it had been thought of. */
export function cardSound(sr: number, act: string): Studio {
  const m = pitch({ stone: 'G3', river: 'E3', lantern: 'A3', summit: 'A3', home: 'D3' }[act] ?? 'D3')[0], s = new Studio(sr, 2.1, 7800 + act.length); s.pluck(0, 'finger', m, 0.62, {}).pluck(0.02, 'finger', m + 12, 0.24, {}, 0, 0.6); s.tone(0.01, 1.6, mtof(m), 0.05, [0.04, 1.3], 0, [-9, -16]); return s.shape((t) => 1 - smooth((t - 1.0) / 1.05)).level(-28);
}
