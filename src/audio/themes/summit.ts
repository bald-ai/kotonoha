/**
 * ACT IV, SUMMIT. The notes of D major over a bass that never leaves A: the last step before home, held for a whole act. Wide leaps, thin air, echoes.
 * LETTER: fourth phrase (ketsu, "tying the knot"), in bells. It always stops one note before the end. The end belongs to the letter itself.
 */
import type { Section, Theme } from '../orchestra.ts';
import * as white from './white.ts';

const chords = {
  D: 'A2 D3 / A3 D4 E4 F#4 A4 D5 E5 F#5 A5 / A3 D4 F#4', G: 'A2 D3 / A3 B3 D4 G4 A4 B4 D5 G5 B5 / B3 D4 G4', Em: 'A2 E3 / A3 B3 D4 E4 G4 B4 D5 E5 G5 / B3 D4 E4 G4', Bm: 'A2 F#3 / A3 B3 D4 F#4 A4 B4 D5 F#5 B5 / B3 D4 F#4',
  Fm: 'A2 E3 / A3 C#4 E4 F#4 A4 C#5 E5 F#5 A5 / A3 C#4 E4', A: 'A2 E3 / A3 B3 E4 A4 B4 E5 F#5 A5 B5 / A3 E4 B4', C: 'A2 E3 / A3 C4 E4 G4 C5 E5 G5 B5 E6 / C4 E4 G4', A7: 'A2 E3 / A3 C#4 E4 G4 A4 C#5 E5 G5 A5 / A3 C#4 E4 G4',
  Dm: 'A2 D3 / A3 D4 E4 F4 A4 D5 E5 F5 A5 / A3 D4 F4', Bb: 'A2 F3 / A3 Bb3 D4 F4 A4 Bb4 D5 F5 A5 / Bb3 D4 F4', Gm: 'A2 G3 / A3 Bb3 D4 G4 A4 Bb4 D5 G5 A5 / Bb3 D4 G4',
  DF: 'F#2 D3 / D3 A3 D4 F#4 A4 D5 E5 F#5 / A3 D4 F#4', EA: 'A2 E3 / A3 B3 D4 G4 B4 D5 E5 G5 / B3 D4 G4', Ea: 'A2 E3 / A3 B3 D4 E4 F#4 A4 B4 E5 F#5 / A3 B3 D4 E4', Au: 'A2 E3 / A3 B3 E4 A4 B4 D5 E5 A5 B5 / A3 E4 B4',
  So: 'A2 D3 / A3 D4 F#4 A4 D5 F#5 A5 D6 / A3 D4 A4', Sa: 'A2 E3 / A3 C#4 E4 A4 C#5 E5 A5 C#6 / A3 C#4 E4', Wa: 'A2 E3 / A3 D4 E4 A4 D5 E5 A5 D6 / A3 E4', Wb: 'Bb2 F3 / F3 Bb3 D4 F4 Bb4 D5 F5 Bb5 / Bb3 D4 F4', Wg: 'G2 D3 / D3 G3 Bb3 D4 F4 Bb4 D5 F5 / G3 Bb3 D4',
};
const pats = {
  sweep: ['0 1 2 3 4 5 6 7 8 . . . . . . .', '. . 0 1 2 3 4 5 6 7 . . . . . .', '0 2 4 6 8 . . . . . 7 5 3 . . .'], still: ['0 . 3 . 5 . 4 .', '0 . 2 . 4 . 6 .'], flow: ['0 2 3 5 6 5 3 2', '0 3 2 4 6 4 3 5', '0 2 4 3 5 7 5 3'], lace: ['0 2 4 6 5 3', '0 3 5 7 5 4', '0 2 5 6 4 3'],
  walk: ['0 2 3 4 5 4 3 2', '0 3 2 4 5 3 4 2', '0 2 3 5 6 4 3 2'], b_long: ['0 .'], b_step: ['0 . 1 .'], b_w: ['0 . .'], bon: ["0 . 3' 2' . 3' 1' .", "0 . 3' 2' . 4' 2' 1'"],
};
const sec: Record<string, Section> = {
  // a call across the valley, and the valley
  U1: { ch: 'D | G | D | A | Bm | Ea | G | A |', p: {
    solo: 'mf A4 E5%:3 | D5:1.5 E5:.5 B4:2 | A4%:4 | -:4 | B4 F#5%:3 | E5:1.5 F#5:.5 D5:2 | B4:2 E5:2 | A4%:4 |', mel: 'mf (A4 E5%:3) | (D5:1.5 E5:.5 B4:2) | A4%:3 - | -:4 | (B4 F#5%:3) | (E5:1.5 F#5:.5 D5:2) | (B4:2 E5:2) | A4%:3 - |',
    echo: 'mp -:4 | -:4 | A5 E6:3 | D6:1.5 E6:.5 B5:2 | -:4 | -:4 | B5 F#6:3 | E6:1.5 F#6:.5 D6:2 |', pad: '@pad', sho: '@pad p', koto: '@sweep', bass: '@b_long', bell: 'p A3:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 |' } },
  U2: { ch: 'G | D | Bm | Fm | Em | D | G | A |', p: {
    solo: 'mf D5 A5%:3 | F#5:1.5 A5:.5 E5:2 | D5%:4 | -:4 | E5 B5%:3 | A5:1.5 B5:.5 F#5:2 | E5:2 D5 E5 | A4%:4 |', mel: 'mf (D5 A5%:3) | (F#5:1.5 A5:.5 E5:2) | D5%:3 - | -:4 | (E5 B5%:3) | (A5:1.5 B5:.5 F#5:2) | (E5:2 D5 E5) | A4%:3 - |',
    echo: 'mp -:4 | -:4 | D5 A5:3 | F#5:1.5 A5:.5 E5:2 | -:4 | -:4 | E5 B5:3 | A5:1.5 B5:.5 F#5:2 |', pad: '@pad', sho: '@pad p', koto: '@sweep', bass: '@b_long', far: ',............... / ................' } },
  // four of the five notes that would bring you home
  UL: { ch: 'D | Bm | Em | Em | D | Bm | Ea | A |', tempo: 0.95, p: {
    solo: 'mp -:4 | -:4 | E5:3 D5 | B4%:4 | -:4 | -:4 | E5:2 F#5 E5 | A4%:4 |', letter: 'mf D5 A5:2 B5 | F#5:2 E5:2 | -:4 | -:4 | D5 A5:2 B5 | F#5:2 E5:2 | -:4 | -:4 |', mel: 'mp -:4 | -:4 | (E5:3 D5) | B4%:3 - | -:4 | -:4 | (E5:2 F#5 E5) | A4%:3 - |',
    pad: '@pad', sho: '@pad p', koto: '@still', bass: '@b_long', bell: 'mp D3:4 | -:4 | -:4 | -:4 | D3:4 | -:4 | -:4 | -:4 |', far: ',...............' } },
  UK: { ch: 'A | D | G | Em | C | G | Ea | A |', tempo: 0.92, rit: 0.12, p: {
    solo: 'mf A4* E5*:3 | {D4..A5}:2 F#5:2 | [D4 G4 B4]:2 A4 G4 | E4%:4 | [C4 E4 G4] E5:3 | D5:1.5 B4:.5 A4 G4 | {E6..B4}:2 A4 B4 | E4*:4 |', hi: 'mf A4* E5*:3 | {D4..A5}:2 F#5:2 | [D4 G4 B4]:2 A4 G4 | E4%:4 | [C4 E4 G4] E5:3 | D5:1.5 B4:.5 A4 G4 | {E6..B4}:2 A4 B4 | E4*:4 |', pad: '@pad p', sho: '@pad pp', bass: '@b_long p', chime: 'p -:4 | -:4 | -:4 | D7:.5 A6:1.5 B6:2 | -:4 | -:4 | -:4 | E7 B6:3 |' } },
  ...white.summit.sec,
};
const parts: Theme['parts'] = {
  ...white.summit.parts,
  pad: { in: 'warm', lay: 1, vol: -7, send: -6, swell: 2.6 }, sho: { in: 'sho', lay: 2, vol: -11, send: -4, swell: 3, bright: 0.35, tr: 12 }, solo: { in: 'koto', lay: 0, until: 3, vol: -3, send: -4 },
  koto: { in: 'finger', lay: 3, vol: -5, pan: -0.2, send: -5 }, mel: { in: 'shaku', lay: 4, vol: -3, pan: 0.05, send: -4, late: 15 }, bass: { in: 'bass', lay: 5, vol: -5, send: -12 },
  bell: { in: 'bonsho', lay: 5, vol: -6, send: -5 }, far: { in: 'drum:taiko', lay: 5, vol: -8, send: -4, hot: 5 }, echo: { in: 'celesta', lay: 6, vol: -8, pan: 0.45, send: -2 }, hi: { in: 'koto', lay: 6, vol: -4, pan: 0.2, send: -4 }, chime: { in: 'furin', lay: 6, vol: -12, pan: -0.4, send: -4 },
  letter: { in: 'rin', lay: 7, vol: -9, pan: -0.15, send: -3 }, bow: { in: 'bow', lay: 7, vol: -13, send: -5, swell: 2.6, bright: 0.3 },
  cel: { in: 'celesta', lay: 3, vol: -6, pan: 0.25, send: -7 }, box: { in: 'box', lay: 0, vol: -5, pan: 0.2, send: -7 }, bue: { in: 'bue', lay: 4, vol: -4, pan: 0.2, send: -8 }, shime: { in: 'drum:shime', lay: 5, vol: -15, pan: -0.3, send: -10, hot: 3 }, moku: { in: 'drum:mokugyo', lay: 5, vol: -11, pan: 0.3, send: -10 }, suzu: { in: 'drum:suzu', lay: 5, vol: -15, pan: 0.35, send: -8 },
  stone: { in: 'koto', lay: 1, vol: -3, pan: -0.35, send: -9 }, stoneB: { in: 'drum:mokugyo', lay: 2, vol: -11, pan: -0.4, send: -10 }, water: { in: 'shaku', lay: 3, vol: -4, pan: 0, send: -6, late: 12 }, waterD: { in: 'drum:drop', lay: 4, vol: -11, pan: 0.1, send: -6 }, lamp: { in: 'box', lay: 5, vol: -4.5, pan: 0.35, send: -8 }, lampS: { in: 'drum:suzu', lay: 6, vol: -15, pan: 0.45, send: -8 }, shami: { in: 'shami', lay: 6, vol: -7, pan: 0.2, send: -12 },
};
const wind = { low: 0.5, howl: 0.55, air: 0.06, tune: [69, 76] as [number, number], speed: 0.8, void: 0.38, full: 0.18 };
export const summit: Theme = { bpm: 58, beats: 4, key: 'D major pentatonic over A', scale: 'D E F# A B', space: 'summit', gain: 0, chords: { ...chords, ...white.summit.chords }, pats, sec, wind, parts, form: 'U1 U2 UL UK U1 UL', void: '? VU VW VS VT VV' };

// Four Seasons: each season is one voice of the same eight bars. The garden plays those that hang on its trees (mood 'winter+spring'), the one she stands in loudest
// (mood's second argument). When all four are there it turns out that they were always one piece
export const seasons: Theme = { ...summit, gain: -4.5, bpm: 84, form: 'Y1 Y2 Y1 Y3 Y2 Y3', void: '? VS VU VT VW VV', sec: { ...sec,
  Y1: { ch: 'D | Ea | D | A | Bm | Bm | Ea | D |', rit: 0.03, p: { pad: '@pad', sho: '@pad p',
    spring: 'mf F#5:1.5 E5:.5 D5 B4 | A4%:3 B4 | D5:1.5 E5:.5 F#5 A5 | E5%:3 - | F#5:1.5 E5:.5 D5 E5 | B4:2 A4 F#4 | A4 B4 D5 F#5 | D5%:3 - |', springK: '@flow p',
    summer: "mf -:4 | - (A5:.5 B5:.5 D6 B5) | A5%:3 - | - (B5:.5 A5:.5 F#5 A5) | -:4 | - (D6:.5 B5:.5 A5 B5) | F#5%:3 - | - (A5:.5 B5:.5) D6' - |", summerD: '..o.o.x...o.o.x. / ..o.o.x...o.oox.',
    autumn: 'mf D3:1.5 A3:.5 F#3 A3 | B3:2 A3 F#3 | D3:1.5 A3:.5 D4 A3 | B3:2 A3 E3 | B2:1.5 F#3:.5 B3 A3 | F#3:2 D3 F#3 | E3:1.5 B3:.5 A3 F#3 | D3%:3 - |', autumnD: 'x...,...o...,...',
    winter: 'mf A6:2 F#6:2 | E6:4 | D6:2 F#6:2 | E6:4 | F#6:2 D6:2 | B5:4 | E6:2 B5:2 | A5:4 |', winterS: 'mp D3:4 | E3:4 | F#3:4 | E3:4 | D3:4 | D3:4 | E3:4 | D3:4 |', winterD: 'o............... / ................' } },
  Y2: { ch: 'D | Bm | D | Ea | Bm | Ea | A | D |', rit: 0.05, p: { pad: '@pad', sho: '@pad p',
    spring: 'mf A5:2 F#5 E5 | F#5:1.5 A5:.5 B5:2 | A5 F#5 E5 D5 | B4%:3 - | D5:1.5 E5:.5 F#5 D5 | E5:2 D5 B4 | A4 B4 D5 E5 | A4%:3 - |', springK: '@flow p',
    summer: "mf (D6:.5 B5:.5 A5:3) | -:4 | - (F#5:.5 A5:.5 B5 D6) | A5%:3 - | -:4 | (B5:.5 A5:.5 B5 D6:2) | -:4 | - (E6:.5 D6:.5 B5 A5) |", summerD: '..o.o.x...o.o.x. / ..o.o.x...o.oox.',
    autumn: 'mf D3:1.5 A3:.5 B3 A3 | B2:1.5 F#3:.5 A3 F#3 | D3:1.5 F#3:.5 A3 B3 | E3:2 B3 A3 | B2:1.5 D3:.5 F#3 A3 | E3:2 F#3 A3 | A2:1.5 E3:.5 A3 B3 | D3%:3 - |', autumnD: 'x...,...o...,...',
    winter: 'mf F#6:4 | D6:2 B5:2 | A5:2 D6:2 | E6:4 | F#6:2 A6:2 | B5:4 | E6:2 D6:2 | A5:4 |', winterS: 'mp D3:4 | D3:4 | D3:4 | E3:4 | D3:4 | E3:4 | E3:4 | D3:4 |', winterD: 'o............... / ................' } },
  // the same garden from the other side of the wall
  Y3: { ch: 'G | D | Em | Bm | G | D | Ea | A |', tempo: 0.96, rit: 0.06, p: { pad: '@pad', sho: '@pad p',
    spring: 'mf B4:1.5 D5:.5 G5 A5 | F#5%:3 - | E5:1.5 G5:.5 A5 B5 | F#5%:3 - | B5:1.5 A5:.5 G5 D5 | F#5:2 E5 D5 | B4 D5 E5 B4 | E5%:3 - |', springK: '@flow p',
    summer: 'mf -:4 | - (A5:.5 B5:.5 D6 A5) | B5%:3 - | - (D6:.5 B5:.5 F#5 A5) | -:4 | - (D6:.5 E6:.5 D6 A5) | B5%:3 - | - (B5:.5 D6:.5 E6:2) |', summerD: '..o...x...o...x. / ..o...x...o.oox.',
    autumn: 'mf D3:1.5 G3:.5 B3 G3 | D3:1.5 A3:.5 F#3 D3 | E3:1.5 B3:.5 G3 B3 | F#3:2 D3 B2 | G3:1.5 D3:.5 B3 G3 | F#3:2 A3 D3 | E3:1.5 A3:.5 B3 D4 | E3%:3 - |', autumnD: 'x.....o.....x... / x.....o...x.x...',
    winter: 'mf B6:2 G6:2 | F#6:4 | G6:2 E6:2 | D6:4 | G6:2 B6:2 | A6:4 | E6:2 B5:2 | E6:4 |', winterS: 'mp D3:4 | D3:4 | E3:4 | D3:4 | D3:4 | D3:4 | E3:4 | E3:4 |', winterD: 'o............... / ................' } } },
  parts: { ...parts, pad: { ...parts.pad, lay: 1, vol: -9 }, spring: { in: 'koto', lay: 1, vol: -3, pan: 0.3, send: -7, tag: 'spring' }, springK: { in: 'finger', lay: 3, vol: -8, pan: 0.4, send: -8, tag: 'spring' }, summer: { in: 'bue', lay: 1, vol: -5, pan: 0.05, send: -7, tag: 'summer' }, summerD: { in: 'drum:shime', lay: 3, vol: -15, pan: -0.1, send: -12, tag: 'summer' },
    autumn: { in: 'bass', lay: 1, vol: 0, pan: -0.35, send: -10, tag: 'autumn' }, autumnD: { in: 'drum:mokugyo', lay: 3, vol: -11, pan: -0.45, send: -11, tag: 'autumn' }, winter: { in: 'box', lay: 1, vol: -6, pan: -0.05, send: -4, tag: 'winter' }, winterS: { in: 'bow', lay: 1, vol: -9, send: -7, swell: 1.2, bright: 0.2, tag: 'winter' }, winterD: { in: 'drum:suzuLong', lay: 3, vol: -16, pan: 0.15, send: -6, tag: 'winter' } } };

// The Steles: what goes up in the bells goes down in the bass, note for note, around E
export const steles: Theme = { ...summit, gain: -2, bpm: 60, form: 'Q1 Q2 U1 Q1 UK Q2 UL', sec: { ...sec,
  Q1: { ch: 'A | D | Bm | D | Ea | D | Bm | D |', p: {
    solo: 'mf A5:2 B5:2 | D6:4 | B5:2 A5:2 | F#5:4 | E5:2 F#5:2 | A5:4 | B5 A5 F#5 E5 | F#5:4 |', cel: 'mf A5:2 B5:2 | D6:4 | B5:2 A5:2 | F#5:4 | E5:2 F#5:2 | A5:4 | B5 A5 F#5 E5 | F#5:4 |', low: 'mf B3:2 A3:2 | F#3:4 | A3:2 B3:2 | D4:4 | E4:2 D4:2 | B3:4 | A3 B3 D4 E4 | D4:4 |',
    mel: 'p -:4 | -:2 (A4 B4) | D5%:3 - | -:2 (B4 A4) | G4%:3 - | -:2 (D5 E5) | (D5:2 B4:2) | A4%:3 - |', pad: '@pad', sho: '@pad p', koto: '@still p', bell: 'p -:4 | -:4 | -:4 | -:4 | A3:4 | -:4 | -:4 | -:4 |' } },
  Q2: { ch: 'Bm | D | Ea | A | D | Bm | Ea | A |', p: {
    solo: 'mf F#5 A5 B5:2 | D6:2 B5:2 | A5 B5 E5:2 | A5:4 | F#5 E5 D5:2 | F#5:2 A5:2 | B5 A5 F#5 A5 | E5:4 |', cel: 'mf F#5 A5 B5:2 | D6:2 B5:2 | A5 B5 E5:2 | A5:4 | F#5 E5 D5:2 | F#5:2 A5:2 | B5 A5 F#5 A5 | E5:4 |', low: 'mf D4 B3 A3:2 | F#3:2 A3:2 | B3 A3 E4:2 | B3:4 | D4 E4 F#4:2 | D4:2 B3:2 | A3 B3 D4 B3 | E4:4 |',
    mel: 'p -:2 (D5 F#5) | B4%:3 - | -:2 (G4 A4) | B4%:3 - | -:2 (A4 D5) | B4%:3 - | -:2 (D5 B4) | A4%:3 - |', pad: '@pad', sho: '@pad p', koto: '@still p', far: ',...............' } } },
  parts: { ...parts, low: { in: 'bass', lay: 2, vol: -1, pan: -0.2, send: -8 }, cel: { ...parts.cel, lay: 3 } } };

// The Three Elders: the tunes of the three acts, moved into one key, fit over each other. They always did
const Q = 'D | Bm | G | A | D | Bm | Ea | D |';
export const three = {
  stone: 'mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4 |',
  water: 'mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 - |',
  lamp: 'mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 G5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 G5:.5 G#5:.5 A5:.5 B5 | D6:2 -:2 |',
};
const APART = '? EA EA2 EA3 EA4', NEARER = '? EB EB2 EB3 EB4';
export const elders: Theme = { ...summit, gain: -2.5, bpm: 70, form: 'E3 E4 E2 E1 E3', stages: [[1, APART], [3, NEARER], [6, 'E3 E4 E2 E1 E3']], moods: { apart: APART, nearer: NEARER, together: 'E3 E4 E2 E1 E3' }, sec: { ...sec,
  // three people who are not speaking: each plays their own tune, in their own time, and pretends not to hear the others
  EA: { ch: 'A | A | A | A | A | A | A | A |', p: { stone: three.stone, water: three.water, lamp: three.lamp.replace(/G#?/g, 'A'), pad: '@pad p' }, own: { water: [2.5, 1.09], lamp: [5.25, 0.92] } },
  // (one of them has had enough for a while, and the other two do not even notice)
  EA2: { ch: 'A | A | A | A | A | A | A | A |', p: { stone: three.stone, water: three.water, pad: '@pad p' }, own: { water: [6.5, 0.94] } },
  EA3: { ch: 'A | A | A | A | A | A | A | A |', p: { stone: three.stone, lamp: three.lamp.replace(/G#?/g, 'A'), pad: '@pad p' }, own: { stone: [2, 1.05], lamp: [3.25, 0.96] } },
  EA4: { ch: 'A | A | A | A | A | A | A | A |', p: { water: three.water, lamp: three.lamp.replace(/G#?/g, 'A'), stone: 'p -:4 | -:4 | -:2 A3 A3 | -:4 | -:4 | -:4 | E4:1.5 E4:.5 -:2 | -:4 |', pad: '@pad p' }, own: { water: [0.5, 1.07], lamp: [9, 0.93] } },
  EB: { ch: Q, p: { stone: three.stone, water: three.water, lamp: three.lamp, pad: '@pad', sho: '@pad p', stoneB: 'x.......o.......' }, own: { water: [1, 1], lamp: [2, 1] } },
  // two of them fit already, and the third comes in where it should not
  EB2: { ch: Q, p: { stone: three.stone, water: three.water, pad: '@pad', sho: '@pad p', stoneB: 'x.......o.......', lamp: "p -:4 | -:4 | -:4 | -:1 A5':.5 G5':.5 A5' - | -:4 | -:4 | -:4 | -:1 F#5' A5' - |" } },
  EB3: { ch: Q, p: { water: three.water, lamp: three.lamp, pad: '@pad', sho: '@pad p', stone: "p -:4 | -:4 | -:4 | -:2.5 A3' A3':.5 | -:4 | -:4 | -:4 | -:2.5 A3' E4':.5 |" }, own: { lamp: [1, 1] } },
  EB4: { ch: Q, p: { stone: three.stone, lamp: three.lamp, pad: '@pad', sho: '@pad p', stoneB: 'x...,...o...,...', water: 'p -:4 | -:4 | (E5:2 D5 E5) | B4%:3 - | -:4 | -:4 | (F#5:2 E5 D5) | B4%:3 - |' }, own: { water: [1.5, 1] } },
  E1: { ch: Q, p: { stone: three.stone, stoneB: 'x...,...o...,...', pad: '@pad', sho: '@pad p', bass: '@b_long', water: 'p -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:2 (E5 F#5) |', solo: 'p -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 |' } },
  E2: { ch: Q, p: { water: three.water, waterD: '....o... / ........ / ......o. / ........', koto: '@walk p', pad: '@pad', sho: '@pad p', bass: '@b_step', stone: "p -:4 | -:4 | -:4 | -:2 A3' A3' | -:4 | -:4 | -:4 | -:2 A3' E4' |", lamp: "p -:4 | -:4 | -:4 | -:2 A5':.5 G5':.5 A5' | -:4 | -:4 | -:4 | -:2 F#5' A5' |" } },
  E3: { ch: Q, tempo: 1.03, rit: 0.08, p: { stone: three.stone, water: three.water, lamp: three.lamp, stoneB: 'x...,...o...,...', waterD: '....o... / ........ / ......o. / ........', lampS: 'o...x...o...x...', shami: '@bon', koto: '@walk p', pad: '@pad', sho: '@pad p', bow: '@pad p', bass: '@b_step', letter: 'mp D4:4 | A4:4 | B4:4 | F#4:4 | E4:4 | -:4 | -:4 | -:4 |' } },
  // one speaks, the other two listen; and then all three have something to say at once, and it is the same thing
  E4: { ch: 'Em | D | G | Bm | Em | D | Ea | A |', tempo: 0.96, rit: 0.08, p: { stone: 'mf E4:1.5 E4:.5 G4 E4 | D4 A3:3 | -:4 | -:3 B3 | -:4 | -:4 | D4 E4:.5 D4:.5 B3:2 | A3:4 |', water: 'mp -:4 | -:4 | (B4:2 D5 E5) | F#5%:3 - | -:4 | -:4 | (F#5:2 E5 D5) | E5%:3 - |', lamp: "mp -:4 | -:3 A5':.5 F#5':.5 | -:4 | -:4 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 F#5:.5 A5 -:2 | B4 D5:.5 E5:.5 F#5:.5 A5:.5 B5 | A5:2 -:2 |",
    stoneB: 'x...,...o...,...', koto: '@walk p', pad: '@pad', sho: '@pad p', bow: '@pad p', bass: '@b_step', waterD: '....o... / ........' } } },
  parts: { ...parts, water: { ...parts.water, lay: 1 }, lamp: { ...parts.lamp, lay: 1 }, pad: { ...parts.pad, lay: 1, vol: -9 }, koto: { ...parts.koto, lay: 5 } } };

// The Tree of Words: three notes, te-ga-mi, called from every side
export const tree: Theme = { ...summit, gain: -2.2, bpm: 63, beats: 3, form: 'Z1 Z2', void: '? VZ VZ2 VZ3', sec: {
  Z1: { ch: 'D | D | G | G | Bm | Bm | Em | Em | D | D | G | G | Em | Em | A | A |', rit: 0.06, p: {
    box: 'mp D5 A5 B5 | -:3 | D5 A5 B5 | -:3 | D5 A5 B5 | -:3 | D5 A5 B5 | -:3 | D5 A5 B5 | -:3 | -:3 | -:3 | D5 A5 B5 | -:3 | -:3 | -:3 |', mel: 'mp -:3 | (D4 A4 B4) | -:3 | (D4 A4 B4) | F#4%:3 | (D4 A4 B4) | E4%:3 | (D4 A4 B4) | A4%:3 | (F#4 E4 D4) | (B3 D4 E4) | (G4 A4 B4) | (D5:2 B4) | (A4 G4 E4) | (F#4:2 E4) | E4%:2 - |',
    cel: 'p -:3 | -:3 | -:3 | -:1.5 D6:.5 A6:.5 B6:.5 | -:3 | -:3 | -:3 | -:1.5 D6:.5 A6:.5 B6:.5 | -:3 | -:3 | -:3 | -:1.5 D6:.5 A6:.5 B6:.5 | -:3 | -:3 | D6 A6 B6 | -:3 |', pad: '@pad', sho: '@pad p', bow: '@pad p', koto: '@lace', bass: '@b_w', bell: 'p A3:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | A3:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 |' } },
  Z2: { ch: 'D | D | Bm | Bm | Ea | Ea | Em | Em | C | C | Bm | Bm | Ea | Ea | A | A |', rit: 0.1, p: {
    box: 'mp D5 A5 B5 | F#5:3 | D5 A5 B5 | F#5:3 | D5 A5 B5 | F#5:2 E5 | -:3 | -:3 | D5 G5 B5 | E5:3 | D5 A5 B5 | F#5:3 | D5 A5 B5 | F#5:2 E5 | -:3 | -:3 |', mel: 'mp (F#5:2 E5) | D5%:2 - | (B4 D5 F#5) | E5%:2 - | (A4 D5 E5) | F#5%:2 - | (G5:2 E5) | (E5:2 D5) | (E5:2 G5) | (D5:2 C5) | (D5:2 F#5) | B4%:2 - | (E5:2 D5) | (B4:2 G4) | A4%:3 | -:3 |',
    pad: '@pad', sho: '@pad', bow: '@pad', koto: '@lace', bass: '@b_w', far: ',..... / ......', cel: 'p -:3 | -:1.5 D6:.5 A6:.5 B6:.5 | -:3 | -:3 | -:3 | -:3 | -:3 | -:1.5 E6:.5 B6:.5 D7:.5 | -:3 | -:3 | -:3 | -:1.5 D6:.5 A6:.5 B6:.5 | -:3 | -:3 | E6 A6 B6 | -:3 |' } },
  ...white.tree },
  parts: { ...parts, box: { ...parts.box, lay: 1, vol: -4 }, cel: { ...parts.cel, lay: 6 }, bow: { ...parts.bow, lay: 5 }, mel: { ...parts.mel, lay: 3 }, koto: { ...parts.koto, lay: 2 }, bass: { ...parts.bass, lay: 4 } } };
