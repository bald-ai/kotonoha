/**
 * Every sound effect, as a recipe. One family: paper, wood, water, glass, bronze and strings; nothing electronic, nothing sharp. Tuned things use the notes
 * D E G A B, which belong to every key of the score, so an effect never disagrees with the music. Loudness is given in LUFS and measured when it is made.
 */
import { Biquad, Rng, TAU, mtof, smooth } from './dsp.ts';
import { DETOUR_SOUNDS } from './detours.ts';
import { LIFE_SOUNDS } from './life.ts';
import { HITS } from './perc.ts';
import { Studio } from './studio.ts';
import type { Ground, Loop, Sfx, Touch, Voice } from './names.ts';
import { leafSounds } from './yesno.ts';

export interface Sound { takes: number; make: (sr: number, take: number) => Studio; send: number; vary: number; gap: number }
interface More { send?: number; vary?: number; gap?: number; stereo?: boolean }
let serial = 0;
/** takes, seconds, loudness, recipe */
function S(takes: number, sec: number, lufs: number, f: (s: Studio, take: number) => void, o: More = {}): Sound {
  const seed = ++serial * 7919; return { takes, send: o.send ?? 0.16, vary: o.vary ?? 0.3, gap: o.gap ?? 35, make: (sr, take) => { const s = new Studio(sr, sec, seed + take * 101, o.stereo); f(s, take); return s.level(lufs); } };
}

// ---- materials ----
/** Sparse clicks through a filter: paper fibres, snow crystals, embers. dens per second. */
const crackle = (s: Studio, at: number, sec: number, dens: number, f: number | ((t: number) => number), q: number, g: number, e: [number, number] | [number, number, number] | ((t: number) => number), pan = 0): Studio => {
  const p = dens / s.sr, r = s.rng; return s.noise(at, sec, 'bp', f, q, g * 6, e, pan, () => (r.u() < p ? (r.u() < 0.5 ? -1 : 1) * r.u() ** 2 : 0));
};
/** Paper being moved: a breath of noise with fibres in it. */
const rustle = (s: Studio, at: number, sec: number, g: number, f0 = 2600, f1 = 4200, pan = 0): Studio => { const a = s.rng.r(17, 26), ph = s.rng.r(0, 6); return crackle(s.noise(at, sec, 'bp', (t) => f0 + (f1 - f0) * (t / sec), 0.7, g * 0.5, (t) => smooth(t / (sec * 0.3)) * (1 - smooth((t - sec * 0.4) / (sec * 0.6))) * (0.65 + 0.35 * Math.sin(t * a + ph)), pan), at, sec, 1500, (f0 + f1) / 2, 0.8, g * 0.7, [sec * 0.2, sec * 0.3, sec * 0.5], pan); };
/** A crease or a corner snapping: very short, dry. */
const snap = (s: Studio, at: number, g: number, f = 3200, pan = 0): Studio => crackle(s.noise(at, 0.03, 'bp', f, 0.9, g, [0.0008, 0.02], pan).noise(at, 0.05, 'lp', 700, 0.7, g * 0.35, [0.001, 0.03], pan), at, 0.05, 900, f * 1.3, 0.8, g * 0.5, [0.001, 0.04], pan);
/** Air bubble closing in water: the pitch climbs as it shrinks. */
const bubble = (s: Studio, at: number, f: number, g: number, d = 0.06, up = 0.35, pan = 0): Studio => s.tone(at, d * 1.6, (t) => f * (1 + up * (1 - Math.exp(-t / (d * 0.35)))), g, (t) => Math.min(1, t / 0.0015) * Math.exp((-t * 5) / d), pan);
const thump = (s: Studio, at: number, f: number, g: number, d = 0.12): Studio => s.tone(at, d * 1.4, (t) => f * (1 + 0.5 * Math.exp(-t / 0.012)), g, [0.002, d]);
const water = (s: Studio, at: number, sec: number, g: number, f = 1500): Studio => { s.noise(at, sec, 'bp', (t) => f * (1 + 0.9 * Math.exp(-t / 0.05)), 0.6, g * 0.6, [0.004, sec * 0.8]); return s.grains(at + 0.01, sec * 0.8, (t) => 70 * Math.exp(-t / (sec * 0.4)), (t) => bubble(s, t, s.rng.r(480, 1700), g * s.rng.r(0.1, 0.45), s.rng.r(0.02, 0.05), 0.4, s.rng.r(-0.5, 0.5))); };
const WOOD: [number, number, number][] = [[1, 0, 0.12], [1.72, -4, 0.08], [2.61, -8, 0.05], [3.9, -13, 0.03]];
const plank = (s: Studio, at: number, f: number, g: number, soft = 0.8): Studio => s.modes(at, f * s.rng.r(0.97, 1.03), WOOD, g, 0, soft).noise(at, 0.02, 'lp', f * 4, 0.7, g * 0.3, [0.001, 0.012]);
const NOTE = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93, 95]; // D E G A B …
/** Dry wood rubbing on wood: stick and slip, slower at the ends. */
const creak = (s: Studio, at: number, sec: number, f: number, g: number): Studio => { let ph = 0; const r = s.rng, sr = s.sr; let k = 0; const sp = (t: number): number => 16 + 34 * Math.sin((Math.PI * t) / sec); for (const [m, q, a] of [[1, 9, 1], [2.3, 10, 0.6], [3.7, 8, 0.35]]) { ph = 0; k = 0; s.noise(at, sec, 'bp', (t) => f * m * (1 + 0.12 * Math.sin((t / sec) * 4)), q, g * a * 3, (t) => smooth(t / 0.08) * (1 - smooth((t - sec + 0.2) / 0.2)), 0, () => { const t = k++ / sr; ph += (sp(t) * (0.8 + 0.4 * r.u())) / sr; if (ph >= 1) { ph -= 1; return 0.6 + 0.4 * r.u(); } return 0; }); } return s; };

// ---- feet ----
const FEET: Record<Ground, (s: Studio, heavy: number) => void> = {
  paper: (s, h) => { s.noise(0, 0.07, 'lp', 520, 0.8, 0.5 * h, [0.002, 0.05]); snap(s, 0.004, 0.18, 2400); crackle(s, 0.02, 0.1, 700, 3600, 0.8, 0.25, [0.01, 0.07]); thump(s, 0, 95, 0.3 * h, 0.07); },
  stone: (s, h) => { thump(s, 0, 118, 0.5 * h, 0.06); s.noise(0, 0.03, 'bp', 1350, 0.8, 0.4, [0.0012, 0.02]); crackle(s, 0.012, 0.08, 1500, 3000, 0.7, 0.22, [0.01, 0.055]); s.noise(0.05, 0.05, 'bp', 1000, 0.8, 0.12, [0.004, 0.03]); },
  wood: (s, h) => { plank(s, 0, 172, 0.7 * h, 1.4); s.modes(0.055, 236 * s.rng.r(0.97, 1.03), WOOD, 0.24, 0, 1.6); s.noise(0, 0.03, 'bp', 1500, 0.8, 0.12, [0.001, 0.02]); },
  grass: (s, h) => { thump(s, 0, 88, 0.3 * h, 0.06); s.noise(0, 0.17, 'bp', (t) => 3200 + 1600 * Math.sin(t * 34), 0.8, 0.35, (t) => smooth(t / 0.03) * Math.exp(-t / 0.05) * (0.6 + 0.4 * Math.sin(t * 160))); crackle(s, 0.02, 0.13, 420, 5200, 0.9, 0.18, [0.02, 0.1]); },
  leaves: (s, h) => { thump(s, 0, 92, 0.3 * h, 0.06); crackle(s, 0, 0.2, 520, 4300, 0.8, 0.8, [0.012, 0.16]); crackle(s, 0.05, 0.16, 260, 2300, 1, 0.55, [0.02, 0.12]); s.noise(0, 0.14, 'bp', 3300, 0.7, 0.16, [0.015, 0.1]); },
  // two crunches: heel, then toe, and very cold snow squeaks a little
  snow: (s, h) => { const f = s.rng.r(0.92, 1.08); crackle(s, 0, 0.1, 5200, (t) => (2300 + 900 * t * 10) * f, 0.8, 0.9, [0.012, 0.075]); crackle(s, 0.075 * s.rng.r(0.9, 1.15), 0.13, 4300, 2900 * f, 0.9, 0.7, [0.02, 0.1]); s.noise(0, 0.12, 'lp', 260, 0.9, 0.55 * h, [0.008, 0.09]); s.noise(0.02, 0.13, 'bp', (t) => (980 - 1500 * t) * f, 9, 0.35, [0.02, 0.09]); },
  water: (s, h) => { thump(s, 0, 84, 0.25 * h, 0.05); water(s, 0, 0.32, 0.8, 1250); bubble(s, 0.05, s.rng.r(420, 620), 0.4, 0.07); },
};

// ---- a finger on a thing: what it is made of, and a note (D5; the engine moves it to the next note of the tune of the place) ----
const D5 = mtof(74), SKIN: Record<Touch, (s: Studio) => void> = {
  paper: (s) => { snap(s, 0, 0.35, 2800); rustle(s, 0.01, 0.12, 0.4, 2600, 4200); s.modes(0.004, D5, [[1, 0, 0.42], [2, -10, 0.2], [3, -18, 0.1]], 0.42, 0, 0.7); },
  wood: (s) => { plank(s, 0, 330, 0.35, 0.8); s.modes(0.002, D5, [[1, 0, 0.3], [2.76, -11, 0.09], [5.2, -20, 0.03]], 0.55, 0, 0.9); },
  stone: (s) => { s.noise(0, 0.02, 'bp', 1900, 0.9, 0.3, [0.0006, 0.013]); s.modes(0, D5, [[1, 0, 0.55], [1.58, -11, 0.22], [2.44, -14, 0.12], [3.6, -20, 0.05]], 0.55, 0, 0.5); },
  metal: (s) => { s.noise(0, 0.008, 'hp', 2800, 0.7, 0.16, [0.0004, 0.005]); s.modes(0, D5, [[1, 0, 1], [2.76, -9, 0.6], [5.4, -18, 0.25]], 0.5, 0, 0.3); },
  glass: (s) => { s.noise(0, 0.01, 'hp', 4200, 0.7, 0.12, [0.0004, 0.006]); s.modes(0, D5 * 2, [[1, 0, 0.9], [2.32, -13, 0.5], [4.2, -22, 0.2]], 0.45, 0, 0.25); },
  water: (s) => { bubble(s, 0, D5, 0.7, 0.09, 0.12); bubble(s, 0.07, D5 * 1.5, 0.25, 0.06, 0.2); s.tone(0.01, 0.6, D5, 0.16, [0.02, 0.5], 0, [-16]); s.noise(0, 0.06, 'bp', 2300, 0.8, 0.05, [0.004, 0.04]); },
  cloth: (s) => { s.noise(0, 0.12, 'lp', 700, 0.7, 0.5, [0.008, 0.08]); s.noise(0.01, 0.1, 'bp', 2400, 0.7, 0.08, [0.01, 0.07]); s.tone(0, 0.5, D5, 0.2, [0.02, 0.4], 0, [-9, -18]); },
  leaf: (s) => { rustle(s, 0, 0.2, 0.7, 3200, 5400); s.modes(0.02, D5, WOOD.map(([a, b, c]) => [a, b, c * 1.6]), 0.4, 0, 0.8); },
  snow: (s) => { crackle(s, 0, 0.14, 3600, 3300, 0.8, 0.8, [0.012, 0.1]); s.modes(0.02, D5 * 2, [[1, 0, 0.7], [2.76, -14, 0.3]], 0.25, 0, 0.2); },
};

// ---- little voices ----
const VOICE: Record<Voice, [takes: number, sec: number, lufs: number, make: (s: Studio, take: number) => void, o?: More]> = {
  stone: [5, 0.5, -29, (s, k) => { const f = [262, 294, 233, 311, 247][k % 5]; s.modes(0, f, [[1, 0, 0.17], [1.58, -4, 0.11], [2.44, -8, 0.07], [3.6, -13, 0.04]], 0.8, 0, 0.9).noise(0, 0.03, 'bp', 1900, 0.9, 0.35, [0.0006, 0.018]); crackle(s, 0.03, 0.16, 420, 2600, 0.9, 0.2, [0.01, 0.12]); }],
  river: [6, 0.6, -30, (s, k) => { const f = mtof(NOTE[[5, 6, 8, 7, 9, 4][k % 6]]); bubble(s, 0, f, 0.8, 0.075, 0.28); bubble(s, 0.055, f * 1.5, 0.22, 0.05, 0.3); s.tone(0.01, 0.5, f, 0.16, [0.02, 0.4], 0, [-14]); s.noise(0, 0.05, 'bp', 2400, 0.9, 0.05, [0.004, 0.035]); }, { send: 0.35 }],
  lantern: [6, 0.6, -30, (s, k) => { const m = NOTE[[8, 10, 9, 11, 7, 12][k % 6]]; s.modes(0, mtof(m), [[1, 0, 0.34], [2.76, -13, 0.12], [5.4, -20, 0.05]], 0.6, 0, 0.18).noise(0, 0.09, 'bp', 1700, 0.7, 0.14, [0.012, 0.07]); s.noise(0, 0.006, 'hp', 3000, 0.7, 0.2, [0.0003, 0.004]); }, { send: 0.2 }],
  robot: [5, 0.45, -29, (s, k) => { const m = NOTE[[5, 8, 6, 9, 7][k % 5]]; for (const [t, d] of [[0, 0], [0.085, [5, -5, 7, -3, 3][k % 5]]]) { s.modes(t, mtof(m + d), [[1, 0, 0.14], [3.02, -8, 0.06], [5.9, -15, 0.03]], 0.6, 0, 0.3).tone(t, 0.09, mtof(m + d), 0.13, [0.004, 0.04, 0.03], 0, [-30, -9, -40, -16]); } s.noise(0, 0.02, 'bp', 2600, 2, 0.15, [0.001, 0.012]); }],
  frog: [5, 0.5, -29, (s, k) => { const f = [420, 540, 330, 480, 380][k % 5], n = [5, 4, 6, 7, 5][k % 5]; for (let i = 0; i < n; i++) { const t = i * (0.026 + 0.004 * (k % 3)), a = Math.sin((Math.PI * (i + 1)) / (n + 1)); s.modes(t, f * (1 + 0.03 * i), [[1, 0, 0.045], [2.1, -3, 0.035], [3.3, -9, 0.02]], a * 0.7, 0, 0.5); } }, { send: 0.22 }],
  fox: [5, 0.3, -33, (s, k) => { snap(s, 0, 0.6, 2500 + 350 * k); rustle(s, 0.02, 0.12 + 0.02 * k, 0.6, 2300, 4300); }],
  gate: [3, 1.9, -27, (s, k) => { creak(s, 0, 0.75, 210 + 25 * k, 0.9); s.modes(0.12, [73.4, 82.4, 65.4][k % 3], [[1, 0, 1.5], [1.5, -7, 1.1], [2.02, -9, 0.8], [3.1, -15, 0.5]], 0.5, 0, 6); }, { send: 0.4 }],
  child: [5, 0.4, -31, (s, k) => { const f = [523, 587, 659, 494, 698][k % 5]; s.modes(0, f, [[1, 0, 0.13], [1.6, -5, 0.07], [2.5, -10, 0.04]], 0.7, 0, 0.5).noise(0, 0.02, 'bp', 2600, 0.9, 0.2, [0.0006, 0.012]); }],
};

const hit = (n: string, k: number, s: Studio, at: number, g: number): Studio => { const t = HITS[n][2](new Studio(s.sr, HITS[n][0], k * 31 + 5)), o = Math.round(at * s.sr); for (let i = 0; i < t.n && i + o < s.n; i++) { s.l[i + o] += t.l[i] * g; if (s.stereo) s.r[i + o] += t.l[i] * g; } return s; };
const bell = (lufs: number, sec: number, f: (s: Studio, k: number) => void, takes = 1, send = 0.4): Sound => S(takes, sec, lufs, f, { stereo: true, send, vary: 0, gap: 60 });

type Key = Exclude<Sfx, 'step' | 'land' | 'say' | 'touch' | 'answer'> | `touch:${Touch}` | `step:${Ground}` | `land:${Ground}` | `say:${Voice}`;
const each = <K extends string, P extends string>(p: P, o: Record<K, Sound>): Record<`${P}:${K}`, Sound> => Object.fromEntries(Object.entries(o).map(([k, v]) => [`${p}:${k}`, v])) as Record<`${P}:${K}`, Sound>;
const grounds = Object.keys(FEET) as Ground[];

export const SOUNDS = {
  // who lives around her (life.ts): nobody asks for them by name
  ...(Object.fromEntries(Object.entries(LIFE_SOUNDS).map(([k, [n, sec, lufs, make]]) => [`life:${k}`, S(n, sec, lufs, make, { vary: 0.5, send: 0.2, gap: 0 })])) as Record<string, Sound>),
  ...each('touch', Object.fromEntries((Object.keys(SKIN) as Touch[]).map((t) => [t, S(2, 1.2, -33, SKIN[t], { vary: 0, send: 0.3, gap: 40 })])) as Record<Touch, Sound>),
  ...each('step', Object.fromEntries(grounds.map((g) => [g, S(5, 0.45, g === 'water' ? -34 : g === 'grass' || g === 'paper' ? -38 : -36, (s) => FEET[g](s, 1), { vary: 0.8, gap: 60 })])) as Record<Ground, Sound>),
  ...each('land', Object.fromEntries(grounds.map((g) => [g, S(2, 0.6, g === 'water' ? -26 : -29, (s) => { FEET[g](s, 2.2); thump(s, 0, 70, 0.9, 0.13); }, { vary: 0.4 })])) as Record<Ground, Sound>),
  ...each('say', Object.fromEntries((Object.keys(VOICE) as Voice[]).map((k) => [k, S(VOICE[k][0], VOICE[k][1], VOICE[k][2], VOICE[k][3], VOICE[k][4])])) as Record<Voice, Sound>),

  // ---- paper and fox ----
  fold: S(4, 0.5, -30, (s) => { rustle(s, 0, 0.16, 0.7, 2200, 4600); snap(s, 0.15, 0.9, 2900); crackle(s, 0.15, 0.16, 1900, (t) => 3300 + 9000 * t, 1, 0.7, [0.01, 0.13]); s.noise(0.15, 0.05, 'lp', 420, 0.8, 0.4, [0.002, 0.035]); }),
  unfold: S(3, 0.7, -30, (s) => { crackle(s, 0, 0.26, 900, 3000, 0.9, 0.8, (t) => smooth(t / 0.2)); snap(s, 0.22, 0.8, 2100); rustle(s, 0.22, 0.34, 0.9, 3800, 1900); s.noise(0.23, 0.14, 'lp', 340, 0.7, 0.5, [0.03, 0.1]); }),
  // tail, nose, ear, ear: one crease and one note each, the last one slowest
  unfoldstep: S(4, 2.6, -27, (s, k) => { const m = [83, 81, 78, 74][k], d = 0.1 + 0.05 * k; crackle(s, 0, 0.2 + d, 900, 2700, 0.9, 0.7, (t) => smooth(t / (0.1 + d))); snap(s, 0.12 + d, 0.6, 2100); rustle(s, 0.12 + d, 0.2 + d, 0.6, 3400, 1900); s.bell(0.12 + d, 'box', m, 0.6).bell(0.12 + d, 'celesta', m - 12, 0.4); }, { stereo: true, send: 0.35, vary: 0 }),
  flutter: S(3, 0.9, -32, (s) => { const r = s.rng.r(15, 19); s.noise(0, 0.85, 'bp', (t) => 2500 + 900 * Math.sin(t * 9), 0.7, 0.6, (t) => { const c = 0.5 + 0.5 * Math.sin(TAU * (r * t - 4 * t * t)); return smooth(t / 0.06) * (1 - smooth((t - 0.35) / 0.5)) * c * c * c; }); crackle(s, 0, 0.8, 600, 3800, 0.9, 0.5, [0.05, 0.3, 0.4]); }),
  foxstep: S(6, 0.16, -40, (s) => { snap(s, 0, 0.7, s.rng.r(2700, 3900)); snap(s, s.rng.r(0.035, 0.05), 0.4, s.rng.r(3000, 4200)); }, { vary: 1, gap: 40 }),
  foxhop: S(4, 0.5, -34, (s) => { rustle(s, 0, 0.12, 0.7, 1800, 4800); s.noise(0.05, 0.2, 'bp', (t) => 1100 + 4200 * t, 1.1, 0.25, [0.06, 0.12]); snap(s, 0.27, 0.8, 2600); snap(s, 0.31, 0.45, 3400); }, { vary: 0.8 }),
  fox: S(4, 0.5, -33, (s, k) => { snap(s, 0, 0.6, 3000); for (const [t, f] of [[0.03, 1], [0.13, [1.12, 0.94, 1.26, 1.06][k]]]) { s.tone(t, 0.09, (u) => 940 * f * (1 + 0.22 * Math.sin(u * 32)), 0.16, [0.012, 0.03, 0.04], 0, [-16, -22]).noise(t, 0.09, 'bp', 2600 * f, 1.4, 0.35, [0.012, 0.07]); } rustle(s, 0.02, 0.2, 0.3); }),
  ear: S(4, 0.12, -36, (s) => { snap(s, 0, 1, 3600); }, { vary: 1.2 }),
  cough: S(3, 0.5, -31, (s) => { for (const [t, g] of [[0, 1], [0.17, 0.7]]) { s.noise(t, 0.1, 'bp', (u) => 1500 - 3500 * u, 1.3, 0.8 * g, [0.006, 0.07]); crackle(s, t, 0.1, 900, 2900, 0.9, 0.7 * g, [0.004, 0.08]); s.tone(t, 0.06, (u) => 420 - 1600 * u, 0.12 * g, [0.004, 0.05]); } }),
  // two little breaths in, and then all the paper at once
  sneeze: S(2, 1.1, -27, (s) => { for (const [t, d, f] of [[0, 0.13, 1500], [0.21, 0.17, 1900]]) s.noise(t, d, 'bp', (u) => f + 9000 * u, 1.5, 0.35, (u) => smooth(u / (d * 0.8)) * (1 - smooth((u - d * 0.85) / (d * 0.15)))).tone(t, d, (u) => 700 + 2600 * u, 0.05, [d * 0.6, d * 0.4]); const b = 0.52; s.noise(b, 0.16, 'hp', (u) => 3200 - 8000 * u, 0.7, 0.75, [0.002, 0.1]).tone(b, 0.12, (u) => 1500 * Math.exp(-u * 9), 0.2, [0.003, 0.09], 0, [-12]); snap(s, b, 1.2, 2300); crackle(s, b, 0.35, 1800, 3400, 0.8, 1, [0.004, 0.3]); rustle(s, b + 0.08, 0.35, 0.6, 3500, 1800); }),
  sniff: S(3, 0.45, -36, (s) => { for (const t of [0, 0.12, 0.22]) s.noise(t, 0.08, 'bp', (u) => 1900 + 9000 * u, 1.2, 0.6, [0.03, 0.02, 0.025]); }),
  page: S(4, 0.7, -31, (s) => { s.noise(0, 0.34, 'bp', (t) => 1500 + 9500 * t, 0.8, 0.5, (t) => smooth(t / 0.16) * (1 - smooth((t - 0.2) / 0.14))); crackle(s, 0.02, 0.32, 700, 3600, 0.8, 0.5, [0.1, 0.1, 0.12]); s.noise(0.33, 0.1, 'lp', 480, 0.8, 0.7, [0.004, 0.07]); snap(s, 0.33, 0.45, 2200); rustle(s, 0.35, 0.2, 0.3, 3200, 2200); }),
  leaf: S(4, 0.4, -33, (s) => { rustle(s, 0, 0.16, 0.7, 3000, 5200); s.modes(0.07, 880 * s.rng.r(0.97, 1.03), WOOD, 0.14, 0, 0.5); snap(s, 0.06, 0.4, 3800); }),

  // ---- ink ----
  brushdown: S(4, 0.3, -36, (s) => { s.noise(0, 0.13, 'lp', (t) => 900 - 3500 * t, 0.9, 0.7, [0.012, 0.09]); bubble(s, 0.03, s.rng.r(300, 420), 0.22, 0.05); s.noise(0.01, 0.1, 'bp', 3200, 0.7, 0.1, [0.02, 0.07]); }),
  brushup: S(3, 0.22, -40, (s) => { s.noise(0, 0.12, 'bp', (t) => 1800 + 16000 * t, 0.8, 0.5, [0.03, 0.07]); }),
  inkdrop: S(4, 1, -31, (s, k) => { const f = mtof(NOTE[[3, 4, 5, 2][k]]); bubble(s, 0, f, 0.9, 0.09, 0.55); bubble(s, 0.09, f * 1.5, 0.25, 0.06, 0.4); s.modes(0.01, f, [[1, 0, 0.6], [2.03, -15, 0.3]], 0.12, 0, 1); }, { send: 0.4 }),
  // colour floods out of a word: a wet bloom, water running into fibres, light on top. The signature of the game
  flood: S(2, 3.4, -21, (s) => {
    s.tone(0, 1.1, (t) => 62 + 26 * smooth(t / 0.4), 0.5, (t) => smooth(t / 0.16) * Math.exp(-t / 0.36)); s.noise(0, 2.6, 'bp', (t) => 280 + 3300 * smooth(t / 0.8), 0.55, 0.5, (t) => smooth(t / 0.45) * Math.exp(-Math.max(0, t - 0.45) / 0.55), -0.4).noise(0.05, 2.6, 'bp', (t) => 340 + 3900 * smooth(t / 0.9), 0.55, 0.5, (t) => smooth(t / 0.5) * Math.exp(-Math.max(0, t - 0.5) / 0.6), 0.4);
    for (const p of [-0.6, 0.6]) crackle(s, 0.1, 2.8, 420, (t) => 1500 + 1500 * t, 0.8, 0.55, (t) => smooth(t / 0.4) * Math.exp(-t / 0.9), p);
    s.grains(0.12, 1.8, (t) => 16 * Math.exp(-Math.max(0, t - 0.5) / 0.7), (t) => bubble(s, t, s.rng.r(380, 1500), 0.09 * s.rng.r(0.4, 1), s.rng.r(0.03, 0.07), 0.4, s.rng.r(-0.8, 0.8)));
    s.grains(0.25, 1.7, 11, (t, i) => s.bell(t, 'celesta', NOTE[Math.min(14, 5 + (i % 9) + s.rng.i(2))], 0.22 + 0.2 * s.rng.u(), s.rng.r(-0.8, 0.8), 1.6, 0.8));
  }, { stereo: true, send: 0.45, vary: 0, gap: 120 }),
  stamp: S(3, 0.45, -30, (s) => { thump(s, 0, 105, 0.9, 0.08); plank(s, 0, 240, 0.35, 1.2); s.noise(0, 0.05, 'lp', 900, 0.8, 0.4, [0.0015, 0.03]); s.noise(0.15, 0.06, 'bp', 1700, 1.2, 0.18, [0.02, 0.03]); snap(s, 0.19, 0.25, 2600); }),

  // ---- words and puzzles ----
  hang: S(4, 0.5, -30, (s, k) => { snap(s, 0, 0.35, 3300); hit('mokuHi', k, s, 0.02, 0.8); s.modes(0.02, 960, WOOD, 0.1, 0, 0.5); s.modes(0.1, 742, WOOD, 0.1, 0, 0.8); rustle(s, 0.03, 0.2, 0.25); }),
  unhang: S(3, 0.35, -33, (s, k) => { rustle(s, 0, 0.12, 0.5, 2600, 4600); s.modes(0.05, 420 + 20 * k, WOOD, 0.4, 0, 1); snap(s, 0.05, 0.3, 2800); }),
  // the wind reads the tags, one after the other
  windtest: S(2, 2.4, -26, (s) => {
    const e = (t: number): number => smooth(t / 0.9) * (1 - smooth((t - 1.2) / 1.1)); for (const p of [-0.5, 0.5]) { s.noise(0, 2.4, 'bp', (t) => 320 + 900 * e(t) + 60 * Math.sin(t * 5 + p), 1.6, 0.8, e, p); s.noise(0, 2.4, 'bp', (t) => 900 + 2600 * e(t), 0.7, 0.25, e, -p); }
    crackle(s, 0.3, 1.8, 380, 3600, 0.8, 0.6, (t) => e(t + 0.3) * (0.5 + 0.5 * Math.sin(t * 60) ** 2), 0.2); s.grains(0.7, 1.0, 9, (t) => s.modes(t, s.rng.pick([740, 832, 988, 1110]) * s.rng.r(0.98, 1.02), WOOD, 0.1 * s.rng.r(0.4, 1), s.rng.r(-0.6, 0.6), 0.5));
  }, { stereo: true, send: 0.35, vary: 0 }),
  right: S(5, 1.8, -27, (s, k) => { const m = NOTE[5 + k]; s.pluck(0, 'koto', m, 0.62, { harm: false }, -0.1, 0.8).bell(0.004, 'rin', m + 12, 0.3, 0.2, 1.6, 0.6); snap(s, 0, 0.1, 3600); }, { send: 0.35, vary: 0 }),
  // soft and a little silly: a bamboo whistle loses heart, a leaf lands on its bottom
  wrong: S(3, 0.95, -29, (s, k) => { const f = [760, 690, 820][k]; s.tone(0, 0.42, (t) => f * Math.exp(-t * 1.9) * (1 + 0.035 * Math.sin(t * 44)), 0.3, [0.03, 0.22, 0.16], 0, [-15, -21]).noise(0, 0.42, 'bp', (t) => f * 2.1 * Math.exp(-t * 1.9), 2.2, 0.35, [0.03, 0.2, 0.18]); const b = 0.5; s.noise(b, 0.09, 'lp', 600, 0.8, 0.6, [0.004, 0.07]); snap(s, b, 0.4, 2100); s.tone(b, 0.2, (t) => 196 * (1 + 0.16 * (1 - Math.exp(-t / 0.05))), 0.3, [0.003, 0.16], 0, [-14]); snap(s, b + 0.15, 0.14, 2700); }),
  // two signs find each other: two notes lean together, wood closes on wood, a bowl agrees
  fuse: S(3, 2.4, -23, (s, k) => { const m = 62 + [0, 2, 5][k]; for (const [a, b, p] of [[m - 0, m + 7, -0.6], [m + 14, m + 7, 0.6]]) s.tone(0, 0.5, (t) => mtof(a + (b - a) * smooth(t / 0.4)), 0.17, [0.1, 0.28, 0.12], p, [-12, -20]).noise(0, 0.45, 'bp', (t) => 700 + 3600 * t, 1, 0.12, [0.25, 0.1, 0.08], p); const c = 0.42; plank(s, c, 330, 0.7, 0.6); s.modes(c, 1180, WOOD, 0.25, 0, 0.3); thump(s, c, 82, 0.6, 0.12); s.bell(c + 0.01, 'rin', m + 19, 0.6, 0, 3, 0.9).bell(c + 0.03, 'celesta', m + 31, 0.35, 0.3, 2, 0.8).bell(c + 0.09, 'celesta', m + 26, 0.3, -0.3, 2, 0.8); }, { stereo: true, send: 0.4, vary: 0 }),
  split: S(2, 0.8, -29, (s) => { s.modes(0, 700, WOOD, 0.5, 0, 0.4); snap(s, 0, 0.5, 3000); for (const [a, b] of [[74, 69], [74, 79]]) s.tone(0.02, 0.4, (t) => mtof(a + (b - a) * smooth(t / 0.3)), 0.12, [0.02, 0.3], 0, [-13]); rustle(s, 0.05, 0.25, 0.4); }),
  grow: S(3, 1.7, -26, (s, k) => { creak(s, 0, 0.8, 330 + 30 * k, 0.6); s.grains(0.1, 1.0, (t) => 10 + 26 * t, (t) => rustle(s, t, 0.12, 0.16, 2800, 5200, s.rng.r(-0.7, 0.7))); [62, 64, 67, 69, 71, 74, 76, 79].forEach((m, i) => s.pluck(0.1 + 0.8 * (i / 8) ** 0.85, 'finger', m + [0, 5, 7][k], 0.35 + 0.03 * i, {}, -0.5 + i * 0.13, 0.55)); }, { stereo: true, send: 0.35, vary: 0 }),

  // ---- interface: quieter than breathing ----
  hover: S(4, 0.06, -46, (s) => { snap(s, 0, 0.5, s.rng.r(3200, 4300)); }, { vary: 1, gap: 45, send: 0.05 }),
  click: S(4, 0.2, -35, (s) => { s.modes(0, 620 * s.rng.r(0.97, 1.03), WOOD, 0.6, 0, 0.7); snap(s, 0, 0.25, 2900); }, { send: 0.08 }),
  open: S(2, 0.7, -31, (s) => { plank(s, 0, 260, 0.4, 1.3); s.noise(0.02, 0.3, 'bp', (t) => 1300 + 9000 * t, 0.8, 0.45, (t) => smooth(t / 0.15) * (1 - smooth((t - 0.18) / 0.12))); crackle(s, 0.03, 0.3, 600, 3500, 0.8, 0.45, [0.1, 0.1, 0.1]); s.noise(0.3, 0.08, 'lp', 420, 0.8, 0.4, [0.004, 0.06]); }),
  close: S(2, 0.5, -31, (s) => { s.noise(0, 0.18, 'bp', (t) => 3200 - 9000 * t, 0.8, 0.4, [0.07, 0.03, 0.08]); s.noise(0.17, 0.09, 'lp', 380, 0.8, 0.8, [0.003, 0.07]); plank(s, 0.17, 215, 0.5, 1.4); }),
  tick: S(5, 0.08, -42, (s) => { s.modes(0, s.rng.pick([1174, 1318, 1568, 1046]), WOOD, 0.5, 0, 0.35); }, { vary: 0.6, gap: 28, send: 0.05 }),

  // ---- water ----
  plip: S(6, 0.7, -33, (s, k) => { const f = mtof(NOTE[[5, 7, 8, 6, 9, 10][k]]); bubble(s, 0, f, 0.8, 0.06, 0.45); s.modes(0.01, f * 1.02, [[1, 0, 0.42], [2.02, -14, 0.2]], 0.14, 0, 0.8); s.noise(0, 0.02, 'bp', 3400, 1, 0.08, [0.001, 0.012]); }, { send: 0.4 }),
  splash: S(3, 1.1, -27, (s) => { thump(s, 0, 74, 0.5, 0.12); water(s, 0, 0.8, 1, 1300); s.noise(0.03, 0.5, 'hp', 3500, 0.7, 0.16, [0.02, 0.35]); s.grains(0.25, 0.7, (t) => 26 * Math.exp(-t / 0.3), (t) => bubble(s, t, s.rng.r(600, 1900), 0.22 * s.rng.r(0.3, 1), 0.035, 0.4)); }, { send: 0.3 }),
  // a sign is laid on the Echo Pool: a drop, and the buried jar answers
  pool: S(5, 2.4, -27, (s, k) => { const m = NOTE[[5, 7, 8, 9, 10][k]]; bubble(s, 0, mtof(m), 0.7, 0.08, 0.4, -0.1); s.bell(0.015, 'jar', m, 0.75, 0, 99, 1).bell(0.36, 'jar', m, 0.32, 0.5, 99, 1).bell(0.72, 'jar', m, 0.14, -0.5, 99, 1); water(s, 0, 0.2, 0.2, 1800); }, { stereo: true, send: 0.5, vary: 0 }),
  rise: S(2, 1.9, -25, (s) => { s.grains(0, 0.75, (t) => 10 + 70 * t, (t) => bubble(s, t, 240 + 900 * t + s.rng.r(-60, 200), 0.3 * (0.3 + t), 0.06, 0.5, s.rng.r(-0.5, 0.5))); s.noise(0, 0.8, 'lp', (t) => 220 + 900 * t, 0.9, 0.35, (t) => smooth(t / 0.7) * (1 - smooth((t - 0.72) / 0.08))); water(s, 0.75, 0.7, 1.1, 1400); thump(s, 0.75, 88, 0.6, 0.16); s.grains(0.95, 0.9, (t) => 20 * Math.exp(-t / 0.35), (t) => bubble(s, t, s.rng.pick([1174, 1318, 1568, 1760]), 0.16 * s.rng.u(), 0.035, 0.4, s.rng.r(-0.6, 0.6))); }, { stereo: true, send: 0.4, vary: 0 }),
  sink: S(2, 1.2, -29, (s) => { water(s, 0, 0.35, 0.7, 900); s.grains(0.12, 0.8, (t) => 34 * Math.exp(-t / 0.45), (t) => bubble(s, t, 620 - 520 * (t - 0.12) + s.rng.r(-50, 50), 0.4 * Math.exp(-(t - 0.12) / 0.5), 0.08, 0.3)); }, { send: 0.35 }),
  bubble: S(4, 0.3, -36, (s) => { bubble(s, 0, s.rng.r(330, 700), 0.8, 0.07, 0.6); bubble(s, 0.07, s.rng.r(500, 900), 0.3, 0.05, 0.5); }, { vary: 1.5 }),

  // ---- fire, wood, bronze ----
  // a flame takes: a scratch, a breath, and a warm fifth that stays a moment
  light: S(4, 1.6, -28, (s, k) => { s.noise(0, 0.12, 'bp', (t) => 4200 - 9000 * t, 0.8, 0.4, [0.012, 0.08]); s.noise(0.05, 0.5, 'lp', (t) => 260 + 700 * Math.exp(-t / 0.12), 0.9, 0.8, [0.06, 0.36]); crackle(s, 0.08, 0.6, 70, 2600, 1, 0.8, [0.05, 0.45]); const m = NOTE[[3, 4, 5, 6][k]]; s.tone(0.08, 1.4, mtof(m), 0.09, [0.12, 1.1], -0.3, [-13, -22]).tone(0.14, 1.3, mtof(m + 7), 0.06, [0.14, 1], 0.3, [-16]); }, { stereo: true, send: 0.3, vary: 0 }),
  snuff: S(3, 0.5, -33, (s) => { s.noise(0, 0.22, 'bp', (t) => 1100 - 2600 * t, 0.9, 0.7, [0.03, 0.15]); s.noise(0.12, 0.3, 'hp', 3800, 0.7, 0.1, [0.05, 0.2]); }),
  fire: S(2, 1.9, -25, (s) => { s.noise(0, 1.2, 'lp', (t) => 180 + 900 * Math.exp(-Math.abs(t - 0.22) / 0.2), 0.9, 1, (t) => smooth(t / 0.2) * Math.exp(-Math.max(0, t - 0.2) / 0.4)); s.noise(0.05, 0.9, 'bp', 1700, 0.7, 0.2, [0.18, 0.6]); crackle(s, 0.12, 1.7, 46, 2300, 1.2, 1.5, [0.1, 1.5]); crackle(s, 0.12, 1.7, 160, 4200, 1, 0.5, [0.1, 1.2]); }, { send: 0.2 }),
  gate: S(1, 4.2, -24, (s) => { creak(s, 0, 1.5, 150, 1); creak(s, 0.25, 1.5, 205, 0.7); s.noise(0.05, 1.9, 'bp', (t) => 150 + 50 * Math.sin(t * 3), 0.7, 0.9, [0.4, 0.8, 0.7]); thump(s, 1.95, 64, 1.1, 0.42); plank(s, 1.95, 118, 0.9, 2.2); s.modes(1.95, 73.4, [[1, 0, 1.9], [1.5, -8, 1.3], [2.02, -9, 0.9], [2.7, -14, 0.6]], 0.45, 0, 5); s.noise(1.97, 0.7, 'bp', 700, 0.7, 0.1, [0.02, 0.6]); }, { send: 0.45, vary: 0 }),
  bolt: S(2, 0.9, -26, (s) => { s.noise(0, 0.36, 'bp', (t) => 520 + 500 * t, 1.6, 0.6, (t) => smooth(t / 0.06) * (0.6 + 0.4 * Math.sin(t * 120)) * (1 - smooth((t - 0.28) / 0.07))); plank(s, 0.36, 150, 1, 1); s.modes(0.38, 430, WOOD, 0.35, 0, 0.7); thump(s, 0.36, 72, 0.6, 0.12); }, { send: 0.3 }),
  thud: S(3, 0.5, -28, (s) => { thump(s, 0, 66, 1, 0.16); s.noise(0, 0.1, 'lp', 420, 0.8, 0.68, [0.002, 0.07]); }),
  bell: bell(-21, 9, (s) => s.bell(0, 'bonsho', 45, 0.8), 1, 0.5),
  rin: bell(-26, 5, (s, k) => s.bell(0, 'rin', NOTE[[8, 5, 9, 10][k]], 0.6), 4),
  chime: bell(-33, 2.6, (s) => { let t = 0; for (let i = 0; i < 3 + s.rng.i(4); i++) { s.bell(t, 'furin', s.rng.pick([98, 100, 103, 105, 107]) - 2, 0.35 + 0.4 * s.rng.u(), s.rng.r(-0.6, 0.6)); t += s.rng.r(0.05, 0.42); } }, 4),
  drum: S(3, 1.5, -23.5, (s, k) => { hit('taiko', k, s, 0, 1); }, { send: 0.3, vary: 0 }),
  clap: S(3, 0.5, -28, (s, k) => { hit('hyoshigi', k, s, 0, 1); }, { send: 0.4, vary: 0 }),
  pole: S(4, 0.6, -30, (s) => { plank(s, 0, 205, 0.7, 0.9); s.modes(0.003, 520, WOOD, 0.25, 0, 0.6); water(s, 0.05, 0.25, 0.25, 1100); }, { send: 0.3 }),

  // ---- snow ----
  // a branch lets go: hiss, and then the soft landing the Japanese call "dosa"
  snowfall: S(3, 1.4, -28, (s) => { s.noise(0, 0.5, 'bp', (t) => 3600 - 3400 * t, 0.6, 0.5, (t) => smooth(t / 0.3) * (1 - smooth((t - 0.36) / 0.14))); crackle(s, 0, 0.5, 1200, 4200, 0.7, 0.4, [0.3, 0.1, 0.1]); s.noise(0.42, 0.3, 'lp', 300, 0.8, 1, [0.012, 0.2]); thump(s, 0.42, 62, 0.6, 0.16); crackle(s, 0.42, 0.5, 2400, 2200, 0.7, 0.6, [0.01, 0.32]); }, { send: 0.12 }),
  hush: S(1, 3, -32, (s) => { for (const p of [-0.6, 0.6]) s.noise(0, 3, 'bp', (t) => 4200 - 900 * t, 0.5, 0.5, (t) => smooth(t / 0.7) * (1 - smooth((t - 0.9) / 2)), p); s.tone(0.2, 2.6, 73.4, 0.12, [0.6, 0.4, 1.5]); }, { stereo: true, send: 0.2, vary: 0 }),

  // ---- Lantern town ----
  switch: S(3, 0.2, -31, (s) => { s.modes(0, 1450 * s.rng.r(0.97, 1.03), [[1, 0, 0.04], [2.2, -5, 0.025]], 0.6, 0, 0.1); s.modes(0.028, 880, WOOD, 0.5, 0, 0.3); thump(s, 0.028, 160, 0.3, 0.04); }, { send: 0.1 }),
  lever: S(2, 0.8, -27, (s) => { for (let i = 0; i < 5; i++) s.modes(0.03 + i * 0.055, 1250 + 60 * i, [[1, 0, 0.03], [2.4, -6, 0.02]], 0.35, 0, 0.1); thump(s, 0.34, 95, 0.9, 0.12); s.modes(0.34, 392, [[1, 0, 0.22], [2.71, -9, 0.1], [5.1, -16, 0.05]], 0.45, 0, 0.4); s.noise(0.34, 0.05, 'bp', 1500, 1, 0.3, [0.001, 0.035]); }, { send: 0.2 }),
  ding: bell(-27, 2.2, (s, k) => { s.bell(0, 'kane', [81, 86, 88][k], 0.7, 0, 1.4); s.bell(0, 'rin', [81, 86, 88][k], 0.35, 0.1, 2); }, 3, 0.25),
  cabledoor: S(2, 1.2, -26, (s) => { s.noise(0, 0.62, 'bp', (t) => 420 + 260 * t, 1.3, 0.55, (t) => smooth(t / 0.08) * (0.55 + 0.45 * Math.sin(TAU * 19 * t) ** 2) * (1 - smooth((t - 0.54) / 0.08))); s.grains(0.02, 0.58, 34, (t) => s.modes(t, s.rng.r(1300, 2100), [[1, 0, 0.03]], 0.08)); plank(s, 0.64, 175, 0.9, 1.2); s.modes(0.64, 620, WOOD, 0.3); thump(s, 0.64, 80, 0.5, 0.1); }, { send: 0.15 }),
  beep: S(5, 0.4, -31, (s, k) => { const m = [86, 81, 88, 83, 79][k]; s.modes(0, mtof(m), [[1, 0, 0.2], [3.93, -13, 0.05]], 0.5, 0, 0.3).tone(0, 0.13, mtof(m), 0.16, [0.005, 0.07, 0.05], 0, [-32, -10, -40, -17]); }),
  whirr: S(3, 1, -31, (s, k) => { const e = (t: number): number => smooth(t / 0.12) * (1 - smooth((t - 0.6) / 0.3)), F = (t: number): number => (150 + 40 * k) * (1 + 0.9 * smooth(t / 0.3) - 0.7 * smooth((t - 0.6) / 0.3)); s.tone(0, 0.95, F, 0.25, e, 0, [-5, -9, -8, -14, -12]).noise(0, 0.95, 'bp', (t) => F(t) * 9, 3, 0.4, e); }),
  clank: S(4, 0.7, -28, (s) => { s.modes(0, 420 * s.rng.r(0.9, 1.12), [[1, 0, 0.3], [1.57, -3, 0.24], [2.36, -5, 0.2], [3.17, -8, 0.14], [4.6, -12, 0.08]], 0.7, 0, 0.25); s.noise(0, 0.02, 'bp', 3200, 0.8, 0.3, [0.0004, 0.012]); s.modes(0.09, 640, [[1, 0, 0.12], [1.7, -5, 0.08]], 0.2); }, { vary: 0.8 }),
  coin: S(3, 0.8, -31, (s) => { for (const [t, g] of [[0, 1], [0.085, 0.55], [0.14, 0.3]]) s.modes(t, 2480 * s.rng.r(0.98, 1.02), [[1, 0, 0.4], [1.62, -4, 0.28], [2.87, -10, 0.12]], 0.4 * g, 0, 0.03); }),
  sparkle: S(3, 2.6, -29, (s) => { s.grains(0, 1.5, (t) => 22 * Math.exp(-t / 0.9), (t) => s.bell(t, s.rng.chance(0.7) ? 'celesta' : 'furin', NOTE[7 + s.rng.i(8)] + 12, 0.2 + 0.35 * s.rng.u() * Math.exp(-t / 1.2), s.rng.r(-0.9, 0.9), 1.2, 0.8)); s.noise(0, 1.4, 'hp', 7000, 0.7, 0.02, [0.1, 1]); }, { stereo: true, send: 0.45, vary: 0 }),
  // hanabi: a thin whistle climbs, silence, a soft chest-thump, and glitter that takes its time
  rocket: S(3, 4.6, -22.5, (s, k) => { const b = 1.15; s.tone(0, 0.95, (t) => 520 + 760 * smooth(t / 0.95), 0.1, [0.1, 0.45, 0.4], 0, [-20]).noise(0, 0.95, 'bp', (t) => 1200 + 1600 * t, 2, 0.12, [0.1, 0.5, 0.35]); thump(s, b, 62, 1.1, 0.45); s.noise(b, 0.7, 'lp', (t) => 200 + 1500 * Math.exp(-t / 0.05), 0.8, 0.9, [0.003, 0.5]); for (const p of [-0.7, 0, 0.7]) crackle(s, b + 0.12, 2.6, 130, (t) => 5200 - 900 * t, 0.9, 0.55, (t) => smooth(t / 0.25) * Math.exp(-t / 0.85), p); const c = [[74, 81, 86, 90], [71, 78, 83, 86], [69, 76, 81, 85]][k]; s.grains(b + 0.1, 1.9, (t) => 26 * Math.exp(-t / 0.8), (t) => s.bell(t, 'celesta', s.rng.pick(c) + 12 * s.rng.i(2), 0.22 + 0.2 * s.rng.u(), s.rng.r(-0.9, 0.9), 1.4, 0.7)); }, { stereo: true, send: 0.5, vary: 0, gap: 80 }),
  ornament: bell(-31, 1.6, (s, k) => { s.bell(0, 'furin', [98, 100, 103, 105][k] - 7, 0.6, 0, 1.2); snap(s, 0, 0.05, 4200); }, 4, 0.3),
  snore: S(2, 2.2, -33, (s) => { const e = (t: number): number => smooth(t / 0.8) * (1 - smooth((t - 0.95) / 0.25)); s.noise(0, 1.25, 'bp', 210, 2.2, 1, (t) => e(t) * (0.35 + 0.65 * Math.abs(Math.sin(TAU * 13 * t)))); s.noise(1.35, 0.7, 'bp', (t) => 900 - 500 * t, 1, 0.22, [0.15, 0.2, 0.3]); crackle(s, 0.2, 0.9, 90, 700, 1.4, 0.7, [0.4, 0.3, 0.2]); }, { send: 0.25 }),
  bark: S(3, 0.3, -30, (s, k) => { const f = [560, 610, 520][k]; s.tone(0, 0.14, (t) => f * (1 + 0.5 * Math.sin(Math.min(1, t / 0.1) * Math.PI)), 0.4, [0.006, 0.05, 0.07], 0, [-5, -8, -14, -18]).modes(0, 1320, [[1, 0, 0.12], [2.4, -7, 0.07]], 0.25, 0, 0.1); s.noise(0, 0.03, 'bp', 2600, 1, 0.3, [0.001, 0.02]); }),

  // ---- asked for by the acts ----
  purr: S(2, 2.6, -36, (s) => { const c = (t: number): number => (t < 1.25 ? smooth(t / 0.3) * (1 - smooth((t - 1) / 0.25)) : 0.75 * smooth((t - 1.3) / 0.3) * (1 - smooth((t - 2.25) / 0.3))), a = (t: number): number => c(t) * (0.25 + 0.75 * Math.max(0, Math.sin(TAU * (t < 1.27 ? 25 : 22) * t)) ** 1.5); s.noise(0, 2.6, 'lp', 260, 1.2, 1.2, a).tone(0, 2.6, 62, 0.3, a, 0, [-4, -9, -14]); }, { send: 0.08, vary: 0.1 }),
  // a swarm of pebble shadows races over the sand and locks into a sign: the last one is a struck stone, 2.5 s in
  pebbles: S(2, 5, -25, (s) => { s.grains(0, 2.5, (t) => 14 + 90 * smooth(t / 1.8), (t) => s.modes(t, s.rng.r(1500, 4300), [[1, 0, 0.035], [1.7, -5, 0.02]], 0.16 * s.rng.r(0.2, 1) * (0.4 + 0.6 * smooth(t / 1.6)), Math.max(-1, Math.min(1, -0.9 + 0.72 * t + s.rng.r(-0.35, 0.35))), 0.05)); crackle(s, 0, 2.5, 1500, 2600, 0.8, 0.6, (t) => 0.3 + 0.7 * smooth(t / 1.8)); s.bell(2.5, 'ishi', 74, 0.85, 0.2).bell(2.5, 'ishi', 81, 0.5, -0.2); thump(s, 2.5, 90, 0.4, 0.1); }, { stereo: true, send: 0.35, vary: 0 }),
  cork: S(3, 0.35, -28, (s) => { s.tone(0, 0.09, (t) => 280 + 5200 * t, 0.8, [0.002, 0.06]).noise(0, 0.05, 'bp', 1300, 1.2, 0.5, [0.001, 0.03]).noise(0.03, 0.2, 'hp', 3000, 0.7, 0.06, [0.02, 0.15]); thump(s, 0, 140, 0.4, 0.05); }, { vary: 0.8 }),
  // something very big puts its foot down, and earth falls off it
  giantstep: S(3, 2.2, -25, (s) => { thump(s, 0, 61, 1.2, 0.6); s.tone(0, 0.8, (t) => 92 + 40 * Math.exp(-t / 0.05), 0.4, [0.006, 0.5], 0, [-9]).noise(0, 0.5, 'lp', (t) => 160 + 900 * Math.exp(-t / 0.04), 0.8, 0.9, [0.003, 0.36]); crackle(s, 0.08, 1.6, 420, 1500, 0.7, 1.1, [0.05, 1.2]); s.grains(0.12, 1.4, (t) => 26 * Math.exp(-t / 0.5), (t) => s.modes(t, s.rng.r(240, 900), [[1, 0, 0.05], [1.6, -5, 0.03]], 0.14 * s.rng.u())); }, { send: 0.4, vary: 0.4, gap: 120 }),
  heart: S(3, 0.75, -31, (s) => { for (const [t, f, g] of [[0, 54, 1], [0.29, 62, 0.62]]) s.tone(t, 0.32, (u) => f * (1 + 0.45 * Math.exp(-u / 0.018)), 0.9 * g, [0.005, 0.2], 0, [-8, -18]).noise(t, 0.07, 'lp', 200, 0.8, 0.4 * g, [0.005, 0.05]); }, { send: 0.05, vary: 0, gap: 200 }),
  // knuckles on a wooden window frame, snow all around
  knock: S(3, 0.9, -31, (s) => { for (const [t, g] of [[0, 0.8], [0.19, 0.6], [0.39, 0.95]]) { s.modes(t, 286 * s.rng.r(0.98, 1.02), WOOD, g, 0, 1.1).noise(t, 0.025, 'lp', 900, 0.8, 0.3 * g, [0.0015, 0.016]); s.modes(t, 940, [[1, 0, 0.04]], 0.08 * g); } }, { send: 0.12, vary: 0.2 }),
  slap: S(2, 0.5, -26, (s) => { s.noise(0, 0.05, 'bp', 1500, 0.7, 1, [0.0012, 0.03]).noise(0, 0.09, 'lp', 520, 0.9, 0.8, [0.002, 0.06]); crackle(s, 0.02, 0.4, 900, 2700, 0.8, 0.5, [0.01, 0.3]); s.noise(0.09, 0.3, 'bp', (t) => 1500 + 700 * Math.sin(t * 90), 1, 0.12, [0.04, 0.2]); }),
  // one high note in all that white, for as long as it takes
  glass: bell(-30, 8, (s) => { s.bell(0, 'rin', 90, 0.7, 0).bell(0, 'furin', 102, 0.22, 0.1); }, 1, 0.6),
  row: S(4, 1.5, -30, (s) => { s.modes(0, 190 * s.rng.r(0.96, 1.04), WOOD, 0.35, 0, 1.2); s.noise(0.08, 0.9, 'bp', (t) => 420 + 900 * Math.sin(Math.min(1, t / 0.8) * Math.PI), 0.7, 0.5, (t) => Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 1.5); s.grains(0.55, 0.8, (t) => 24 * Math.exp(-t / 0.3), (t) => bubble(s, t, s.rng.r(500, 1300), 0.2 * s.rng.u(), 0.04, 0.4)); }, { send: 0.25 }),
  // three frogs, one sound each, for once in the right order
  ribbit: S(2, 1.7, -28, (s, k) => { [[330, 0], [262, 0.42], [392, 0.84]].forEach(([f, t], j) => { for (let i = 0; i < 7; i++) s.modes(t + i * 0.034, f * 1.5 * (1 + 0.02 * i + 0.01 * k), [[1, 0, 0.05], [2.1, -4, 0.035], [3.2, -10, 0.02]], 0.6 * Math.sin((Math.PI * (i + 1)) / 8), (j - 1) * 0.4, 0.5); s.tone(t + 0.02, 0.24, f * 1.5, 0.05, [0.03, 0.1, 0.08], (j - 1) * 0.4, [-8, -14]); }); }, { stereo: true, send: 0.25, vary: 0.2 }),
  tok: S(4, 0.4, -34, (s) => { for (const t of [0, 0.13]) s.modes(t, s.rng.r(560, 680), [[1, 0, 0.09], [1.9, -6, 0.05], [3.1, -12, 0.03]], t ? 0.5 : 0.7, 0, 0.9).noise(t, 0.02, 'bp', 2100, 0.9, 0.12, [0.001, 0.014]); }),
  // a chopstick nine metres long touches the far bank
  lacquer: S(2, 3, -23, (s) => { s.modes(0, 82, [[1, 0, 1.9], [2.02, -7, 1.1], [2.76, -9, 0.7], [4.1, -15, 0.35], [5.4, -19, 0.2]], 0.9, 0, 3.5); thump(s, 0, 55, 0.9, 0.4); s.noise(0, 0.08, 'lp', 520, 0.8, 0.4, [0.002, 0.05]); }, { send: 0.5, vary: 0 }),
  wring: S(2, 1.7, -28, (s) => { let p = 0; const r = s.rng; s.noise(0, 1.1, 'bp', (t) => 520 + 620 * smooth(t / 0.9) + 40 * Math.sin(t * 40), 14, 2.6, (t) => smooth(t / 0.2) * (1 - smooth((t - 0.85) / 0.2)), 0, () => { p += (95 + 60 * r.u()) / s.sr; if (p >= 1) { p -= 1; return 1; } return 0; }); s.noise(0.1, 1, 'lp', 700, 0.8, 0.25, [0.3, 0.3, 0.3]); water(s, 0.9, 0.7, 0.8, 1500); s.grains(0.6, 1, (t) => 30 * smooth(t), (t) => bubble(s, t, r.r(700, 1700), 0.25 * r.u(), 0.035, 0.4)); }, { send: 0.25 }),
  honk: S(3, 0.7, -29, (s, k) => { const f = [174, 196, 156][k]; for (const [t, d] of [[0, 0.2], [0.27, 0.3]]) { let p = 0; const src = (): number => { p += f / s.sr; if (p >= 1) { p -= 1; return 4; } return -0.05; }; s.noise(t, d, 'bp', 620, 3, 0.8, [0.02, d - 0.06, 0.04], 0, src).noise(t, d, 'bp', 1450, 4, 0.5, [0.02, d - 0.06, 0.04], 0, src); } }),
  breathe: S(2, 2.6, -30, (s) => { s.noise(0, 1.7, 'bp', (t) => 480 + 700 * smooth(t / 1.6), 1.6, 0.9, (t) => smooth(t / 0.9) * (1 - smooth((t - 1.45) / 0.22))).noise(0, 1.7, 'bp', 2400, 0.8, 0.12, (t) => smooth(t / 1.1) * (1 - smooth((t - 1.45) / 0.2))); s.tone(0.2, 1.5, (t) => 92 + 24 * t, 0.12, [0.7, 0.5, 0.3], 0, [-9]); }, { vary: 0.2 }),
  hiccup: S(4, 0.3, -31, (s, k) => { const f = [430, 520, 380, 470][k]; s.tone(0, 0.08, (t) => f * (1 + 11 * t), 0.5, [0.004, 0.03, 0.03], 0, [-7, -13]).noise(0, 0.06, 'bp', 1900, 1.2, 0.3, [0.003, 0.04]); bubble(s, 0.09, 620, 0.2, 0.05); }),
  crow: S(2, 1.7, -29, (s, k) => { const m = 1 + 0.05 * k, F: [number, number, number, number][] = [[0, 0.13, 520, 640], [0.17, 0.12, 640, 700], [0.33, 0.14, 700, 860], [0.52, 0.85, 900, 560]]; for (const [t, d, a, b] of F) { let p = 0; const f = (u: number): number => m * (a + (b - a) * smooth(u / d)); let n = 0; const src = (): number => { p += f(n++ / s.sr) / s.sr; if (p >= 1) { p -= 1; return 3; } return -0.05; }; s.noise(t, d, 'bp', (u) => 1250 + 500 * Math.sin((u / d) * Math.PI), 2.6, 0.8, [0.015, d * 0.6, d * 0.35], 0, src).noise(t, d, 'bp', 2700, 3, 0.35, [0.015, d * 0.6, d * 0.35], 0, src); } }, { send: 0.4 }),
  screw: S(3, 0.8, -33, (s) => { for (let i = 0; i < 4; i++) { const t = i * 0.17 + s.rng.r(0, 0.02); s.noise(t, 0.1, 'bp', (u) => 2300 + 1500 * i * 0.3 + 6000 * u, 6, 0.6, [0.02, 0.03, 0.04]); s.modes(t + 0.09, 1900 + 120 * i, [[1, 0, 0.03]], 0.15); } }, { send: 0.1 }),
  buzz: S(3, 0.8, -36, (s) => { const r = s.rng; let g = 1; s.noise(0, 0.75, 'bp', 1900, 0.8, 1, (t) => { if (r.u() < 0.02) g = r.chance(0.35) ? 0.1 : 1; return g * smooth(t / 0.01) * (1 - smooth((t - 0.6) / 0.14)); }, 0, ((): (() => number) => { let p = 0; return () => { p += 100 / s.sr; if (p >= 1) p -= 1; return p < 0.08 ? 1.5 : -0.12; }; })()); }, { send: 0.05 }),
  relay: S(3, 0.35, -28, (s) => { s.modes(0, 1050, [[1, 0, 0.035], [2.3, -4, 0.02]], 0.7, 0, 0.1); thump(s, 0.012, 120, 0.7, 0.06); s.modes(0.05, 640, WOOD, 0.25); s.tone(0.02, 0.3, 100, 0.06, [0.03, 0.2], 0, [-3, -8]); }, { send: 0.15 }),
  bump: S(3, 0.7, -27, (s) => { thump(s, 0, 60, 1.1, 0.22); s.noise(0, 0.12, 'lp', 500, 0.8, 0.5, [0.002, 0.09]); s.grains(0.03, 0.4, (t) => 40 * Math.exp(-t / 0.15), (t) => s.modes(t, s.rng.r(700, 2400), [[1, 0, 0.05], [1.6, -4, 0.03]], 0.14 * s.rng.u())); }, { send: 0.2 }),
  peel: S(3, 0.7, -33, (s) => { crackle(s, 0, 0.6, 1700, (t) => 1500 + 4300 * t, 1.4, 1, (t) => smooth(t / 0.05) * (0.6 + 0.4 * Math.sin(t * 70)) * (1 - smooth((t - 0.5) / 0.1))); snap(s, 0.58, 0.6, 3600); }),
  // a frozen pond sings when it cracks: high sounds travel faster in ice, so every crack is a falling chirp
  freeze: S(2, 3.4, -27, (s) => { s.tone(0, 2.4, (t) => 1900 * Math.exp(-t / 1.6) + 300, 0.16, (t) => smooth(t / 0.3) * Math.exp(-t / 1.2), -0.2, [-10, -19]).tone(0.05, 2.4, (t) => 2860 * Math.exp(-t / 1.5) + 420, 0.07, (t) => smooth(t / 0.4) * Math.exp(-t / 0.9), 0.3); for (const [t, g] of [[0.1, 0.3], [0.62, 0.2], [1.05, 0.26], [1.6, 0.12]]) s.tone(t, 0.45, (u) => 480 + 3600 * Math.exp(-u / 0.04), g, [0.001, 0.36], s.rng.r(-0.7, 0.7), [-14]); crackle(s, 0, 2.2, 260, 5200, 1, 0.6, (t) => smooth(t / 0.2) * Math.exp(-t / 0.9)); }, { stereo: true, send: 0.5, vary: 0.2 }),
  crack: S(3, 1.5, -26, (s) => { s.noise(0, 0.03, 'hp', 2500, 0.7, 0.9, [0.0004, 0.02]); s.modes(0, 720, [[1, 0, 0.08], [1.6, -4, 0.05], [2.9, -8, 0.03]], 0.5, 0, 0.1); for (const [t, g] of [[0.004, 0.5], [0.21, 0.24], [0.47, 0.14]]) s.tone(t, 0.5, (u) => 420 + 4600 * Math.exp(-u / 0.035), g, [0.001, 0.4], 0, [-14]); s.grains(0.05, 0.9, (t) => 22 * Math.exp(-t / 0.35), (t) => s.noise(t, 0.012, 'bp', s.rng.r(2500, 6000), 1.5, 0.35 * s.rng.u(), [0.0004, 0.008])); }, { send: 0.45 }),
  // a persimmon the size of a house is rolling. 2.5 s
  roll: S(2, 3, -25, (s) => { const f = (t: number): number => 3.4 + 2.4 * smooth(t / 1.6); let ph = 0; s.noise(0, 2.8, 'lp', 130, 0.9, 1.3, (t) => { ph += (TAU * f(t) * 16) / s.sr; return smooth(t / 0.4) * (1 - smooth((t - 2.2) / 0.5)) * (0.35 + 0.65 * Math.max(0, Math.sin(ph)) ** 2); }); for (let t = 0.1, i = 0; t < 2.35; t += 1 / f(t), i++) s.modes(t, 79 * s.rng.r(0.95, 1.06), [[1, 0, 0.26], [1.6, -5, 0.14], [2.4, -11, 0.08]], 0.55 * smooth((t + 0.3) / 0.7), 0, 4); }, { send: 0.3, vary: 0.3 }),
  pop: S(3, 0.4, -29, (s, k) => { s.tone(0, 0.12, (t) => (210 + 40 * k) * (1 + 14 * t), 0.7, [0.004, 0.05, 0.05], 0, [-12]).noise(0.06, 0.05, 'bp', 1100, 1, 0.3, [0.002, 0.03]); }, { vary: 1 }),
  snip: S(3, 0.35, -30, (s) => { s.noise(0, 0.09, 'bp', (t) => 3600 + 22000 * t, 3, 0.5, [0.02, 0.05]); s.modes(0.09, 2350 * s.rng.r(0.97, 1.03), [[1, 0, 0.09], [1.63, -4, 0.06], [2.7, -9, 0.03]], 0.55, 0, 0.05); snap(s, 0.09, 0.3, 2600); }),
  sweep: S(4, 0.9, -34, (s) => { const u = s.rng.r(0.55, 0.7); s.noise(0, u + 0.05, 'bp', (t) => 1700 + 2300 * Math.sin((Math.PI * t) / u), 0.7, 0.6, (t) => Math.sin(Math.PI * Math.min(1, t / u)) ** 1.6); crackle(s, 0, u, 1900, 2700, 0.8, 0.7, (t) => Math.sin(Math.PI * Math.min(1, t / u)) ** 1.4); }, { vary: 0.8 }),
  scrape: S(3, 1.2, -31, (s) => { let p = 0; const r = s.rng; s.noise(0, 0.85, 'bp', (t) => 620 + 180 * t, 1.4, 1.1, [0.1, 0.55, 0.2], 0, () => { p += (170 + 120 * r.u()) / s.sr; if (p >= 1) { p -= 1; return 1.2 * r.u(); } return 0.12 * (r.u() - 0.5); }); s.noise(0, 0.85, 'lp', 160, 0.9, 0.5, [0.1, 0.55, 0.2]); s.modes(0.88, 310, [[1, 0, 0.14], [1.6, -5, 0.09], [2.5, -9, 0.05]], 0.7, 0, 1); thump(s, 0.88, 74, 0.5, 0.1); }, { send: 0.25 }),
  dig: S(3, 0.7, -31, (s) => { s.noise(0, 0.22, 'bp', (t) => 900 - 1500 * t, 0.7, 0.7, [0.015, 0.15]); crackle(s, 0.02, 0.3, 1400, 1700, 0.7, 0.7, [0.02, 0.24]); thump(s, 0.01, 92, 0.4, 0.07); crackle(s, 0.32, 0.3, 600, 2300, 0.8, 0.6, [0.06, 0.2]); }),
  tray: S(2, 0.8, -31, (s) => { plank(s, 0, 300, 0.4, 0.8); s.grains(0, 0.35, (t) => 30 * Math.exp(-t / 0.12), (t) => s.modes(t, s.rng.pick([1720, 2050, 2440]) * s.rng.r(0.98, 1.02), [[1, 0, 0.16], [2.7, -8, 0.06]], 0.13 * s.rng.r(0.3, 1), 0, 0.08)); }),
  scorch: S(2, 1.8, -36, (s) => { s.noise(0, 1.7, 'bp', (t) => 4300 - 900 * t, 0.7, 0.4, (t) => smooth(t / 0.8) * (1 - smooth((t - 1.1) / 0.6))); crackle(s, 0.2, 1.4, 120, 3100, 1.1, 1.1, [0.5, 0.3, 0.6]); }, { send: 0.12, vary: 0.1 }),
  whistle: S(2, 1.2, -28, (s) => { for (const [f, p] of [[784, -0.1], [988, 0.1]]) s.tone(0, 1.1, (t) => f * (0.94 + 0.06 * smooth(t / 0.07)) * (1 + 0.006 * Math.sin(t * 34)), 0.25, [0.04, 0.75, 0.3], p, [-13, -20]); s.noise(0, 1.1, 'bp', 2400, 1, 0.12, [0.03, 0.75, 0.3]); }, { send: 0.4, vary: 0 }),
  letters: S(2, 1.7, -27, (s) => { for (let i = 0; i < 6; i++) { const t = i * 0.17 + s.rng.r(0, 0.09); plank(s, t, s.rng.r(210, 420), 0.5, 0.8); s.noise(t + 0.02, 0.16, 'lp', 420, 0.8, 0.5, [0.006, 0.11]); crackle(s, t + 0.02, 0.2, 2200, 2500, 0.7, 0.4, [0.01, 0.15]); } }, { send: 0.18 }),
  melt: S(2, 2.2, -31, (s) => { s.tone(0, 0.9, (t) => 1320 - 700 * smooth(t / 0.8), 0.12, [0.1, 0.8], 0, [-12]); s.grains(0.2, 1.8, (t) => 4 + 16 * t, (t) => bubble(s, t, s.rng.pick([587, 659, 784, 880, 988, 1175]), 0.3 * s.rng.r(0.3, 1), 0.05, 0.35, s.rng.r(-0.5, 0.5))); s.noise(0.5, 1.6, 'bp', 1300, 0.6, 0.06, [0.6, 0.4, 0.6]); }, { stereo: true, send: 0.4 }),
  chip: S(3, 1.1, -30, (s, k) => { s.modes(0, 1750, [[1, 0, 0.04], [1.7, -4, 0.025]], 0.6, 0, 0.1); s.noise(0, 0.02, 'hp', 3000, 0.7, 0.4, [0.0004, 0.012]); s.bell(0.02, 'kane', [88, 91, 86][k], 0.5, 0, 0.9); s.grains(0.12, 0.35, 16, (t) => s.modes(t, s.rng.r(1500, 3000), [[1, 0, 0.02]], 0.08 * s.rng.u())); }, { send: 0.3 }),
  // one plank of the bridge; { pitch } makes it a xylophone
  xylo: S(3, 0.7, -28, (s) => { plank(s, 0, 294, 0.35, 0.7); s.modes(0, 294, [[1, 0, 0.42], [3.93, -13, 0.1], [9.2, -22, 0.03]], 0.6, 0, 0.6); thump(s, 0, 98, 0.3, 0.07); }, { send: 0.22, vary: 0 }),
  // Nagi laughs in wood: seven clicks, faster and faster
  laugh: S(2, 1.1, -29, (s, k) => { let t = 0; for (let i = 0; i < 7; i++) { s.modes(t, (470 + 26 * k) * (1 + 0.05 * Math.sin(i * 2.2)) * (1 + 0.02 * i), WOOD, 0.75 - 0.05 * i, 0, 0.6); t += 0.17 * 0.84 ** i; } }, { send: 0.25, vary: 0.4 }),
  pen: S(4, 0.35, -36, (s) => { s.noise(0, 0.26, 'bp', (t) => 3400 + 2500 * t, 1.4, 0.7, (t) => smooth(t / 0.03) * (0.7 + 0.3 * Math.sin(t * 210)) * (1 - smooth((t - 0.2) / 0.05))); crackle(s, 0, 0.25, 900, 2600, 1, 0.4, [0.02, 0.18, 0.05]); }, { send: 0.05 }),
  gong: S(1, 7, -22.5, (s) => { s.modes(0, 73, [[1, 0, 6], [1.49, -4, 4.6], [2.03, -5, 4], [2.71, -9, 2.8], [3.4, -11, 2], [4.4, -14, 1.3], [5.8, -18, 0.8]], 0.7, 0, 4); s.noise(0, 0.12, 'lp', 300, 0.8, 0.3, [0.003, 0.08]); }, { send: 0.5, vary: 0 }),
  creak: S(3, 1.1, -31, (s, k) => { creak(s, 0, 0.95, [260, 320, 210][k], 0.8); }, { send: 0.2 }),
  tub: S(3, 0.9, -26.5, (s) => { s.modes(0, 128 * s.rng.r(0.96, 1.04), [[1, 0, 0.42], [1.83, -5, 0.24], [2.9, -10, 0.12]], 0.8, 0, 2); thump(s, 0, 70, 0.5, 0.12); s.noise(0.02, 0.3, 'bp', 900, 0.7, 0.14, [0.02, 0.22]); }, { send: 0.2, vary: 0.6 }),
  leaves: S(3, 1.6, -32, (s) => { for (const p of [-0.6, 0.6]) crackle(s, 0, 1.5, 520, (t) => 2700 + 1400 * Math.sin(t * 3), 0.8, 1, (t) => smooth(t / 0.4) * (1 - smooth((t - 0.6) / 0.9)) * (0.7 + 0.3 * Math.sin(t * 13 + p)), p); s.noise(0, 1.5, 'bp', (t) => 700 + 600 * Math.sin(t * 2), 0.8, 0.3, [0.5, 0.2, 0.8]); }, { stereo: true, send: 0.2 }),
  wings: S(2, 1.5, -33, (s) => { for (let k = 0; k < 7; k++) { const t0 = s.rng.r(0, 0.45), f = s.rng.r(9, 13), p = s.rng.r(-0.8, 0.8); s.noise(t0, 0.95, 'bp', s.rng.r(900, 1700), 0.9, 0.3, (t) => Math.max(0, Math.sin(TAU * f * t)) ** 2 * smooth(t / 0.08) * (1 - smooth((t - 0.45) / 0.5)), p); } }, { stereo: true, send: 0.3 }),

  // ---- jokes ----
  pof: S(3, 0.5, -30, (s) => { s.noise(0, 0.32, 'lp', (t) => 300 + 1300 * Math.exp(-t / 0.05), 0.8, 1, [0.008, 0.2]); s.noise(0.02, 0.3, 'bp', 2600, 0.6, 0.14, [0.03, 0.22]); }),
  boing: S(3, 1, -30, (s, k) => { const f = [220, 247, 196][k]; s.tone(0, 0.95, (t) => f * (1 + 0.28 * Math.exp(-t / 0.3) * Math.sin(TAU * 9.5 * t)), 0.4, [0.004, 0.75], 0, [-6, -10, -17, -22]); s.modes(0, f * 2.4, WOOD, 0.3, 0, 0.6); }),
  pon: S(3, 0.8, -28.5, (s, k) => { hit('tsuzumi', k, s, 0, 1); }, { send: 0.25 }),
  quack: S(3, 0.4, -31, (s, k) => { const f = [310, 340, 285][k]; for (const [t, d] of [[0, 0.11], [0.15, 0.13]]) s.noise(t, d + 0.03, 'bp', (u) => 1150 - 1800 * u, 3.2, 1.3, [0.01, d - 0.03, 0.03], 0, ((): (() => number) => { let p = 0; return () => { p += (f * (1 - 0.06 * p * 0)) / s.sr; if (p >= 1) { p -= 1; return 3; } return -0.1; }; })()); }),
  whoosh: S(3, 0.7, -30, (s) => { s.noise(0, 0.65, 'bp', (t) => 380 + 1500 * Math.sin((Math.PI * t) / 0.65), 0.9, 0.8, (t) => Math.sin((Math.PI * Math.min(t, 0.65)) / 0.65) ** 2); }, { vary: 1 }),
  // (last: the grain of a sound depends on its place in this list, and nobody wants the old ones to change)
  ...(Object.fromEntries(Object.entries(DETOUR_SOUNDS as Record<string, [number, number, number, (s: Studio, take: number) => void, More?]>).map(([k, [n, sec, lufs, make, o]]) => [k, S(n, sec, lufs, make, o)])) as Record<keyof typeof DETOUR_SOUNDS, Sound>),
  ...(Object.fromEntries(Object.entries(leafSounds({ crackle, rustle, snap })).map(([k, [n, sec, lufs, make, o]]) => [k, S(n, sec, lufs, make, o)])) as Record<keyof ReturnType<typeof leafSounds>, Sound>),
} satisfies Record<Key, Sound> as Record<string, Sound>;

// ---- things that go on ----
type Ch = Float32Array<ArrayBuffer>[];
const pair = (sr: number, a: number, b: number, lufs: number, f: (s: Studio, side: number) => void): Ch => [a, b].map((sec, i) => { const s = new Studio(sr, sec + 0.8, 4111 + i * 77 + Math.round(a * 10)); f(s, i); return s.loop(0.8).level(lufs, false).l; });
/** Two mono loops of different length, played left and right: together they repeat only after minutes. */
export const LOOP_SOUNDS: Record<Loop, (sr: number) => Ch> = {
  wind: (sr) => pair(sr, 7.1, 8.3, -33, (s) => { const r = s.rng, a = r.r(0, 6), b = r.r(0, 6), w = (t: number): number => 0.55 + 0.25 * Math.sin(t * 0.9 + a) + 0.2 * Math.sin(t * 1.7 + b); s.noise(0, 9.2, 'bp', (t) => 280 + 420 * w(t), 1.7, 0.7, w).noise(0, 9.2, 'lp', 170, 0.7, 0.5, w).noise(0, 9.2, 'bp', 3800, 0.6, 0.04, w); }),
  river: (sr) => pair(sr, 6.1, 7.3, -32, (s) => { s.noise(0, 8.2, 'bp', 620, 0.5, 0.35, () => 1).noise(0, 8.2, 'bp', (t) => 1500 + 250 * Math.sin(t * 2.3), 0.6, 0.2, (t) => 0.8 + 0.2 * Math.sin(t * 3.1)); s.grains(0, 8, 30, (t) => bubble(s, t, 380 * 4 ** s.rng.u(), 0.18 * s.rng.u() ** 1.5, s.rng.r(0.02, 0.07), 0.35)); }),
  rain: (sr) => pair(sr, 5.3, 6.7, -33, (s) => { s.noise(0, 7.6, 'bp', 4600, 0.5, 0.16, () => 1).noise(0, 7.6, 'lp', 500, 0.7, 0.07, () => 1); crackle(s, 0, 7.6, 260, 5200, 0.8, 0.5, () => 1); s.grains(0, 7.4, 11, (t) => bubble(s, t, s.rng.r(700, 2200), 0.2 * s.rng.u() ** 2, 0.03, 0.4)); }),
  fire: (sr) => pair(sr, 5.7, 6.9, -35, (s) => { s.noise(0, 7.8, 'lp', (t) => 240 + 70 * Math.sin(t * 5.3) + 50 * Math.sin(t * 11), 0.8, 0.7, (t) => 0.75 + 0.25 * Math.sin(t * 7.1)); crackle(s, 0, 7.8, 9, 1900, 1.4, 2.2, () => 1); crackle(s, 0, 7.8, 40, 3600, 1, 0.8, () => 1); }),
  // bell crickets: they ring rather than chirp
  insects: (sr) => pair(sr, 7.7, 9.1, -41, (s, side) => { let t = 0.2 + side * 0.6; while (t < 9) { const d = s.rng.r(0.7, 1.3), f = (side ? 4180 : 3920) * s.rng.r(0.995, 1.005), g = s.rng.r(0.5, 1); s.tone(t, d, f, 0.2 * g, (u) => Math.max(0, Math.sin((Math.PI * u) / d)) ** 0.7 * (0.5 + 0.5 * Math.sin(TAU * 31 * u)) ** 2, 0, [-26]); t += d + s.rng.r(0.25, 1.5); } }),
  // a square full of people, and not one word: hummed vowels that never line up
  crowd: (sr) => pair(sr, 7.9, 9.7, -37, (s) => { const V = [[420, 900], [560, 1150], [350, 1500], [480, 800], [620, 1300]]; for (let k = 0; k < 9; k++) { let t = s.rng.r(0, 1.5); const f0 = s.rng.pick([128, 147, 165, 196, 220, 247, 294]); while (t < 9.6) { const d = s.rng.r(0.1, 0.26), v = s.rng.pick(V), f = f0 * s.rng.r(0.93, 1.14), g = 0.3 * s.rng.r(0.4, 1); let p = 0; const src = (): number => { p += f / sr; if (p >= 1) { p -= 1; return 4; } return -0.03; }; s.noise(t, d, 'bp', v[0], 5, g, [0.03, d - 0.08, 0.05], 0, src); s.noise(t, d, 'bp', v[1], 7, g * 0.5, [0.03, d - 0.08, 0.05], 0, src); t += d * s.rng.r(0.85, 1.2) + (s.rng.chance(0.2) ? s.rng.r(0.3, 1.4) : 0); } } s.eq('lp', 1700, 0.7); }),
  cablecar: (sr) => pair(sr, 4.8, 6.4, -34, (s) => { s.tone(0, 7.3, (t) => 73.4 + 0.4 * Math.sin(t * 2), 0.22, () => 1, 0, [-3, -9, -13, -19]).noise(0, 7.3, 'lp', 190, 0.8, 0.5, () => 1); for (let t = 0.1; t < 7; t += 0.8) { s.modes(t, 310 * s.rng.r(0.98, 1.02), WOOD, 0.13, 0, 1).modes(t + 0.13, 268, WOOD, 0.08, 0, 1); } creak(s, 2.1, 0.7, 520, 0.12); }),
  snow: (sr) => pair(sr, 7.3, 8.9, -44, (s) => { s.noise(0, 9.8, 'bp', (t) => 5200 + 700 * Math.sin(t * 0.8), 0.5, 0.4, (t) => 0.8 + 0.2 * Math.sin(t * 1.3)); crackle(s, 0, 9.8, 60, 6500, 0.9, 0.35, () => 1); }),
  waterfall: (sr) => pair(sr, 5.9, 7.1, -29, (s) => { s.noise(0, 8, 'lp', 900, 0.5, 0.5, () => 1).noise(0, 8, 'bp', 2400, 0.4, 0.4, (t) => 0.9 + 0.1 * Math.sin(t * 5)); }),
  // summer: a wall of buzzing that breathes in and out
  cicadas: (sr) => pair(sr, 8.3, 9.9, -40, (s, side) => { for (const [f, w, a] of [[4600, 1.1, 1], [5300, 0.8, 0.6], [3900, 1.4, 0.4]]) s.noise(0, 10.8, 'bp', f * (side ? 1.02 : 1), 7, 0.6 * a, (t) => (0.35 + 0.65 * Math.sin(t * w + side * 1.7) ** 2) * (0.55 + 0.45 * Math.sin(TAU * 96 * t))); }),
  crickets: (sr) => pair(sr, 6.7, 8.1, -42, (s, side) => { for (const [f, per, d] of [[4400, 0.92, 0.42], [3650, 1.37, 0.7]]) for (let t = side * 0.37 + 0.1; t < 8.6; t += per * s.rng.r(0.95, 1.1)) s.tone(t, d, f * (side ? 1.015 : 1), 0.16, (u) => Math.max(0, Math.sin((Math.PI * u) / d)) ** 0.6 * (0.5 + 0.5 * Math.sin(TAU * 44 * u)) ** 3, 0, [-24]); }),
  // spring, and far away one bush warbler: a long breath, and then its name
  birds: (sr) => pair(sr, 11.3, 13.7, -41, (s, side) => { const w = (t: number, g: number): void => { s.tone(t, 0.95, 1480, 0.3 * g, (u) => smooth(u / 0.5) * (1 - smooth((u - 0.85) / 0.1)), 0, [-26]); s.tone(t + 1, 0.12, (u) => 2300 + 7000 * u, 0.3 * g, [0.012, 0.06, 0.04]); s.tone(t + 1.15, 0.1, (u) => 3400 - 9000 * u, 0.3 * g, [0.01, 0.05, 0.04]); s.tone(t + 1.28, 0.22, (u) => 1900 + 3600 * Math.sin(Math.min(1, u / 0.2) * Math.PI * 0.8), 0.32 * g, [0.012, 0.13, 0.07]); }; if (!side) w(2.2, 1); else w(8.6, 0.45); for (let t = 0.5 + side; t < 13; t += s.rng.r(1.3, 3.4)) { const f = s.rng.r(3300, 5200), n = 2 + s.rng.i(4); for (let i = 0; i < n; i++) s.tone(t + i * 0.12, 0.08, (u) => f * (1 + 0.16 * Math.sin(u * 60 + i)), 0.07 * s.rng.r(0.4, 1), [0.01, 0.03, 0.035]); } }),
  frogs: (sr) => pair(sr, 7.4, 9.2, -39, (s, side) => { for (let k = 0; k < 4; k++) { const f = [330, 410, 520, 610][k] * (side ? 1.05 : 1), per = s.rng.r(0.8, 1.7); for (let t = s.rng.r(0, 1); t < 9.6; t += per * s.rng.r(0.85, 1.4)) { const n = 3 + s.rng.i(4), g = 0.35 * s.rng.r(0.4, 1); for (let i = 0; i < n; i++) s.modes(t + i * 0.032, f * (1 + 0.025 * i), [[1, 0, 0.05], [2.1, -4, 0.03]], g * Math.sin((Math.PI * (i + 1)) / (n + 1)), 0, 0.6); } } }),
  generator: (sr) => pair(sr, 3.7, 4.9, -37, (s) => { s.tone(0, 5.8, (t) => 65.4 + 0.5 * Math.sin(t * 3), 0.28, () => 1, 0, [-3, -8, -13, -17, -22]).noise(0, 5.8, 'bp', 240, 1, 0.3, (t) => 0.7 + 0.3 * Math.sin(TAU * 12.25 * t)); }),
  neon: (sr) => pair(sr, 3.1, 4.3, -46, (s) => { s.tone(0, 5.2, 100, 0.2, (t) => 0.85 + 0.15 * Math.sin(t * 9), 0, [-6, -5, -12, -9, -16, -14]).noise(0, 5.2, 'bp', 3600, 1.4, 0.05, () => 1); }),
  // the room at the very end: a clock that nobody is looking at
  clock: (sr) => { const s = new Studio(sr, 4.4, 61); for (let i = 0; i < 4; i++) s.modes(i + 0.02, i & 1 ? 1480 : 1720, [[1, 0, 0.05], [1.8, -5, 0.03], [0.21, -8, 0.09]], 0.5, 0, 0.3).noise(i + 0.02, 0.012, 'bp', 3200, 1, 0.14, [0.0005, 0.008]); s.shape((t) => (t < 4 ? 1 : 0)); s.loop(0.4).level(-44, false); return [s.l]; },
  heart: (sr) => { const s = new Studio(sr, 60 / 72 + 0.12, 62); for (const [t, f, g] of [[0.01, 54, 1], [0.29, 62, 0.6]]) s.tone(t, 0.3, (u) => f * (1 + 0.45 * Math.exp(-u / 0.018)), 0.9 * g, [0.005, 0.2], 0, [-8, -18]).noise(t, 0.06, 'lp', 200, 0.8, 0.4 * g, [0.005, 0.045]); s.loop(0.12).level(-33, false); return [s.l]; },
};
/** Brush on washi: hairs over fibres. Played as a loop whose loudness and colour follow the hand. */
export function brushLoop(sr: number): Ch {
  const s = new Studio(sr, 2.3, 90210); s.noise(0, 2.3, 'bp', 1500, 0.35, 0.5, () => 1); crackle(s, 0, 2.3, 2600, 2300, 0.6, 1, () => 1); crackle(s, 0, 2.3, 300, 1100, 0.8, 1.2, () => 1); return [s.loop(0.3).level(-30, false).l];
}
export { Rng, Biquad };
