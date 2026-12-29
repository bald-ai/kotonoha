/**
 * ACT III, LANTERN. A major without its fourth and seventh, snow outside, warm windows, a little swing. A music box leads, plucked strings go oom-pah,
 * shrine bells pass for sleigh bells. The harmony may blush: secondary dominants and a minor fourth chord, the colours of winter songs. No carol is quoted.
 * LETTER: third phrase (ten, "the turn"), falling like snow above the tune.
 */
import type { Section, Theme } from '../orchestra.ts';
import * as white from './white.ts';

const chords = {
  A: 'A2 E3 / E3 A3 C#4 E4 F#4 A4 B4 C#5 / C#4 E4 F#4 B4', Fm: 'F#2 C#3 / F#3 A3 C#4 E4 F#4 A4 C#5 E5 / A3 C#4 E4', Bm: 'B2 F#3 / F#3 A3 B3 D4 F#4 A4 B4 D5 / A3 D4 F#4',
  Es: 'E2 B2 / E3 A3 B3 D4 F#4 A4 B4 E5 / A3 D4 F#4', E: 'E2 B2 / E3 G#3 B3 D4 F#4 G#4 B4 E5 / G#3 D4 F#4', D: 'D3 A2 / D3 A3 D4 E4 F#4 A4 D5 E5 / A3 D4 F#4', DM: 'D3 A2 / D3 A3 C#4 E4 F#4 A4 C#5 E5 / A3 C#4 F#4', Ax: 'A2 E3 / E3 A3 B3 E4 A4 B4 E5 A5 / A3 B3 E4',
  Dm: 'D3 A2 / D3 A3 B3 D4 F4 A4 B4 D5 / B3 D4 F4', AC: 'C#3 A2 / E3 A3 C#4 E4 A4 B4 C#5 E5 / A3 C#4 E4', Cs: 'C#3 G#2 / F3 G#3 B3 C#4 F4 G#4 B4 C#5 / G#3 B3 F4',
  B7: 'B2 F#3 / F#3 A3 B3 D#4 F#4 A4 B4 D#5 / A3 D#4 F#4', Dd: 'D#3 A2 / F#3 A3 C4 D#4 F#4 A4 C5 D#5 / A3 C4 F#4', EG: 'G#2 E3 / E3 B3 D4 E4 G#4 B4 D5 E5 / B3 D4 E4',
  A5: 'A2 E3 / E3 A3 E4 A4 B4 E5 A5 B5 / A3 E4 B4', FG: 'F#2 C#3 / F#3 A3 C#4 E4 A4 C#5 E5 A5 / A3 E4', EE: 'E2 B2 / E3 G#3 B3 E4 G#4 B4 E5 G#5 / G#3 B3 E4',
};
const pats = {
  pah: [". . 2+3+4' . . . 2+3+4' .", ". . 2+3+4' . . . 2+3' 4'", ". . 1+3+4' . . . 2+3+5' .", ". 4' 2+3' . . 5' 2+4' ."], b_oom: ['0 . 1 .', '0 . 1 .', '0 . 1 1'], b_long: ['0 .'],
  gear: ["0' 3' 2' 3' 1' 3' 2' 3'", "0' 3' 1' 4' 2' 4' 1' 3'", "0' 4' 2' 3' 1' 4' 2' 3'"], b_gear: ["0' 0' 1' 0'"], bot: ["0' . . 2+4' . 0' . 3'", "0' . 3' . . 2+4' . ."], b_bot: ["0' . . 0' . 1' . ."],
  waltz: [". 2+4 . 3+5 . 3", ". 2+4 . 3+5 . .", ". 2+3 . 4+5 . 4"], lace: ['0 2 4 5 4 2', '0 3 4 6 4 3', '0 2 5 6 5 3'], b_w: ['0 . .'],
};
const kit = { suzu: 'o...x...o...x... / o...x...o...x.o.', block: 'x...o..x..o.x... / x...o..x..o.x.o.', brush: 'o.,.o.,.o.,.o.,.', taiko: 'x.......o....... / x.......o.o.....' };

const sec: Record<string, Section> = {
  L1: { ch: 'A | Fm | Bm | Es:2 E:2 | DM | AC | Bm:2 E:2 | A |', p: {
    solo: 'mf C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | C#5:.5 B4:.5 C#5 -:2 | D5 F#5:.5 B5:.5 - A5:.5 F#5:.5 | E5:.5 D5:.5 E5 -:2 | C#6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | A5:.5 F#5:.5 E5 F#5:.5 E5:.5 C#5 | B4 C#5:.5 D5:.5 D#5:.5 E5:.5 F#5 | A5:2 -:2 |',
    box: 'mf C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | C#5:.5 B4:.5 C#5 -:2 | D5 F#5:.5 B5:.5 - A5:.5 F#5:.5 | E5:.5 D5:.5 E5 -:2 | C#6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | A5:.5 F#5:.5 E5 F#5:.5 E5:.5 C#5 | B4 C#5:.5 D5:.5 D#5:.5 E5:.5 F#5 | A5:2 -:2 |',
    bue: "mp -:4 | -:2 (E5:.5 F#5:.5) E5' | -:4 | -:2 (F#5:.5 G#5:.5) B5' | -:4 | -:4 | -:4 | -:1.5 (E5:.5 F#5:.5 A5:.5) C#6' |", pad: '@pad', koto: '@pah', bass: '@b_oom', ...kit } },
  L2: { ch: 'DM | Cs | Fm | B7 | Bm | Dm | AC | Es |', p: {
    solo: 'mp F#5:1.5 E5:.5 F#5 A5 | G#5:2 F5:2 | F#5:1.5 E5:.5 C#5 E5 | D#5:2 F#5:2 | D5:1.5 E5:.5 F#5 B5 | A5:2 F5:2 | E5:1.5 C#5:.5 E5 A5 | B5:3 - |',
    mel: 'mf (F#5:1.5 E5:.5 F#5 A5) | (G#5%:2 F5:2) | (F#5:1.5 E5:.5 C#5 E5) | (D#5%:2 F#5:2) | (D5:1.5 E5:.5 F#5 B5) | (A5%:2 F5:2) | (E5:1.5 C#5:.5 E5 A5) | B5%:3 - |',
    box: 'p -:2 A5:.5 F#5:.5 E5 | -:2 B5:.5 G#5:.5 F5 | -:2 A5:.5 F#5:.5 C#5 | -:2 A5:.5 F#5:.5 D#5 | -:2 D6:.5 B5:.5 F#5 | -:2 D6:.5 B5:.5 A5 | -:2 C#6:.5 A5:.5 E5 | E5:.5 F#5:.5 G#5:.5 B5:.5 C#6:.5 D6:.5 E6 |', pad: '@pad', koto: '@pah', bass: '@b_oom', ...kit } },
  // snow falls through the tune: four notes, three notes… a line of the letter
  LX: { ch: 'DM | Ax | Bm | Fm | D | Ax | Bm:2 E:2 | A |', p: {
    solo: 'mp A4:2 C#5:2 | E5:3 C#5 | D5:2 E5:2 | C#5:3 - | A4:2 C#5 D5 | E5:3 F#5 | D5:2 B4:2 | A4:3 - |', letter: 'mf F#6:3 E6 | D6:3 C#6 | B5:3 A5 | F#5:4 | F#6:3 E6 | D6:3 C#6 | B5:3 B5 | C#6:4 |',
    mel: 'mp (A4:2 C#5:2) | (E5%:3 C#5) | (D5:2 E5:2) | C#5%:3 - | (A4:2 C#5 D5) | (E5%:3 F#5) | (D5:2 B4:2) | A4%:3 - |', box: "p -:1.5 C#5':.5 E5' - | -:1.5 E5':.5 A5' - | -:1.5 F#5':.5 B5' - | -:1.5 C#5':.5 A5' - | -:1.5 C#5':.5 E5' - | -:1.5 E5':.5 A5' - | -:1.5 F#5':.5 G#5' - | -:4 |",
    pad: '@pad', koto: '@pah', bass: '@b_oom', ...kit } },
  // somebody winds the box again
  LK: { ch: 'A | EG | Fm | AC | D | AC | Bm | Es |', tempo: 0.9, rit: 0.12, p: {
    solo: 'mp E5 A5 C#6 B5 | E5 G#5 B5:2 | C#5 F#5 A5 G#5 | C#5 E5 A5:2 | F#5 A5 D6 C#6 | E5 A5 C#6:2 | D5 F#5 B5 A5 | A5 F#5 E5:2 |', box: 'mf E5 A5 C#6 B5 | E5 G#5 B5:2 | C#5 F#5 A5 G#5 | C#5 E5 A5:2 | F#5 A5 D6 C#6 | E5 A5 C#6:2 | D5 F#5 B5 A5 | A5 F#5 E5:2 |',
    mel: 'p -:4 | -:4 | (A4:2 C#5:2) | (E5%:3 D5) | (C#5:3 A4) | (C#5:2 E5:2) | (F#5:2 E5 D5) | B4%:3 - |', pad: '@pad', bass: '@b_long', suzu: '................ / ........o.......' } },
  ...white.lantern.sec,
};
const parts: Theme['parts'] = {
  ...white.lantern.parts,
  pad: { in: 'warm', lay: 1, vol: -8, send: -9, swell: 1.1 }, solo: { in: 'box', lay: 0, until: 2, vol: -4, pan: 0.05, send: -8 },
  bass: { in: 'bass', lay: 2, vol: -3, pan: -0.05, send: -18 }, box: { in: 'box', lay: 3, vol: -4, pan: 0.08, send: -9 }, koto: { in: 'finger', lay: 4, vol: -6, pan: -0.32, send: -13 },
  suzu: { in: 'drum:suzu', lay: 5, vol: -12, pan: 0.42, send: -9, hot: 4 }, block: { in: 'drum:block', lay: 5, vol: -13, pan: -0.4, send: -13, hot: 3 }, brush: { in: 'drum:brush', lay: 5, vol: -11, pan: 0.2, send: -16, hot: 3 }, taiko: { in: 'drum:taikoSoft', lay: 5, vol: -8, send: -16, hot: 3 },
  mel: { in: 'shaku', lay: 6, vol: -4.5, pan: -0.12, send: -8, late: 12 }, bue: { in: 'bue', lay: 6, vol: -5, pan: 0.3, send: -8 },
  letter: { in: 'celesta', lay: 7, vol: -9, pan: -0.25, send: -5 }, bow: { in: 'bow', lay: 7, vol: -14, send: -9, swell: 1.4, bright: 0.35 },
  shami: { in: 'shami', lay: 3, vol: -6, pan: -0.25, send: -14 }, wood: { in: 'wood', lay: 1, vol: -5, pan: 0.2, send: -12 }, tin: { in: 'kane', lay: 5, vol: -11, pan: 0.4, send: -10, damp: 0.35 }, kane: { in: 'drum:rim', lay: 5, vol: -12, pan: 0.35, send: -12 },
};
const wind = { low: 0.3, howl: 0.36, air: 0.05, tune: [64, 69] as [number, number], speed: 0.9, void: 0.34, full: 0.1 };
export const lantern: Theme = { bpm: 96, beats: 4, swing: 0.26, key: 'A major pentatonic', scale: 'A B C# E F#', space: 'snow', gain: 0, chords: { ...chords, ...white.lantern.chords }, pats, sec, wind, parts, form: 'L1 L2 L1 LX LK L1 L2 LX', void: '? VL VM VN VO VP' };

// The cable car: a bass that climbs a whole octave, one step a bar, and then finds itself at the bottom again
export const cablecar: Theme = { ...lantern, gain: -0.7, bpm: 116, swing: 0, human: 0.6, form: 'C1 C4 C2 C3 C1 C5 C6 C2', sec: { ...sec,
  C1: { ch: 'A | Bm | AC | D | E | Fm | EG | A5 |', rit: 0.02, p: {
    solo: 'mf C#5 E5:.5 E5:.5 E5 C#5 | D5 F#5:.5 F#5:.5 F#5 D5 | E5 A5:.5 A5:.5 A5 E5 | F#5 A5 B5:2 | G#5 B5:.5 B5:.5 B5 G#5 | A5 C#6:.5 C#6:.5 C#6 A5 | B5 E6:.5 D6:.5 C#6 B5 | A5:3 - |', box: 'mf C#5 E5:.5 E5:.5 E5 C#5 | D5 F#5:.5 F#5:.5 F#5 D5 | E5 A5:.5 A5:.5 A5 E5 | F#5 A5 B5:2 | G#5 B5:.5 B5:.5 B5 G#5 | A5 C#6:.5 C#6:.5 C#6 A5 | B5 E6:.5 D6:.5 C#6 B5 | A5:3 - |',
    shami: "@gear", mel: 'mp (E4:3 F#4) | (B4:3 A4) | (C#5:3 E5) | D5%:3 - | (B4:3 C#5) | (E5:3 C#5) | (E5:2 G#5:2) | A5%:3 - |', pad: '@pad', bass: '@b_gear', block: 'o.,.o.,.o.,.o.,.', brush: '..x...x...x...x.', taiko: 'x.......o.......', tin: '=p -:4 | -:4 | -:4 | E6:4 | -:4 | -:4 | -:4 | A5:4 |' } },
  C2: { ch: 'Fm | Es | D | Ax | Bm | B7 | Es | E |', rit: 0.02, p: {
    solo: 'mp C#6:2 A5:2 | B5:2 F#5:2 | A5:2 F#5:2 | E5:3 - | D5:2 F#5:2 | F#5:2 A5:2 | B5:2 A5 F#5 | G#5:3 - |', box: 'mf C#6:2 A5:2 | B5:2 F#5:2 | A5:2 F#5:2 | E5:3 - | D5:2 F#5:2 | F#5:2 A5:2 | B5:2 A5 F#5 | G#5:3 - |',
    mel: 'mp (A4:2 C#5 E5) | (D5:3 B4) | (C#5:2 A4 F#4) | (A4:3 C#5) | (B4 D5 F#5 A5) | (F#5:3 D#5) | (E5:3 F#5) | E5%:3 - |', shami: '@gear', pad: '@pad', bass: '@b_gear', block: 'o.,.o.,.o.,.o.,.', brush: '..x...x...x...x.', taiko: 'x.......o.o.....', letter: 'mp -:4 | -:4 | F#6:2 E6:2 | D6:2 C#6:2 | B5:2 A5:2 | F#5:4 | -:4 | -:4 |' } },
  C3: { ch: 'D | D | AC | AC | D | D | Dm | E |', p: {
    solo: 'mp F#5:4 | A5:3 C#6 | E5:4 | A5:3 B5 | F#5:4 | A5:2 D6 C#6 | B5:2 A5 F5 | E5:4 |', box: 'mp F#5:4 | A5:3 C#6 | E5:4 | A5:3 B5 | F#5:4 | A5:2 D6 C#6 | B5:2 A5 F5 | E5:4 |', mel: 'mp (D5:3 E5) | F#5%:3 - | (C#5:3 B4) | A4%:3 - | (D5:3 E5) | (F#5:2 A5:2) | (F5%:3 D5) | B4%:3 - |', koto: '@pah', pad: '@pad', bass: '@b_long', suzu: '....o.......o...' } },
  // the other car comes down while this one goes up
  C4: { ch: 'A5 | EG | FG | E | D | AC | Bm | Es:2 E:2 |', rit: 0.02, p: {
    solo: 'mf E5:1.5 A5:.5 C#6:2 | B5:1.5 G#5:.5 E5:2 | A5:1.5 C#6:.5 E6:2 | D6:1.5 B5:.5 G#5:2 | F#5:1.5 A5:.5 D6:2 | C#6:1.5 A5:.5 E5:2 | D5:1.5 F#5:.5 B5:2 | A5:2 G#5:2 |', box: 'mf E5:1.5 A5:.5 C#6:2 | B5:1.5 G#5:.5 E5:2 | A5:1.5 C#6:.5 E6:2 | D6:1.5 B5:.5 G#5:2 | F#5:1.5 A5:.5 D6:2 | C#6:1.5 A5:.5 E5:2 | D5:1.5 F#5:.5 B5:2 | A5:2 G#5:2 |',
    mel: 'mp (C#5:2 E5:2) | (B4:3 D5) | C#5%:3 - | (B4:2 G#4:2) | (A4:3 D5) | E5%:3 - | (D5:2 B4:2) | B4%:3 - |', shami: '@gear', pad: '@pad', bass: '@b_gear', block: 'o.,.o.,.o.,.o.,.', brush: '..x...x...x...x.', taiko: 'x.......o.......', tin: '=p A5:4 | -:4 | -:4 | B5:4 | -:4 | -:4 | -:4 | -:4 |' } },
  // over the trees: the gears are far away, and the whole valley is there
  C5: { ch: 'DM | FG | Bm | Es | DM | Dd | EG | A5 |', rit: 0.06, p: {
    solo: 'mp F#5:2 C#6:2 | A5:2 E5:2 | D5:2 B5:2 | A5:3 F#5 | F#5:2 A5:2 | A5:2 C6:2 | B5:2 D6:2 | C#6:3 - |', box: 'mp F#5:2 C#6:2 | A5:2 E5:2 | D5:2 B5:2 | A5:3 F#5 | F#5:2 A5:2 | A5:2 C6:2 | B5:2 D6:2 | C#6:3 - |',
    mel: 'mp (A4:3 C#5) | (E5%:3 C#5) | (F#4:2 B4:2) | D5%:3 - | (C#5:2 F#5:2) | (F#5:2 D#5:2) | (E5:2 B4:2) | A4%:3 - |', letter: 'p -:4 | -:4 | -:4 | -:2 E6:2 | -:4 | -:4 | -:2 G#6:2 | E6:2 A6:2 |', koto: '@lace', pad: '@pad', bass: '@b_long', suzu: '....o.......o...' } },
  // and the gears alone
  C6: { ch: 'A | A5 | D | DM | A | FG | Es | E |', rit: 0.02, p: {
    solo: "mf E6' C#6' A5' E5' | F#5' A5' B5' A5' | D6' A5' F#5' A5' | C#6' A5' F#5' E5' | E6' C#6' A5' E5' | F#5' A5' C#6' E6' | D6' B5' A5' F#5' | G#5' B5' E6':2 |", box: "mf E6' C#6' A5' E5' | F#5' A5' B5' A5' | D6' A5' F#5' A5' | C#6' A5' F#5' E5' | E6' C#6' A5' E5' | F#5' A5' C#6' E6' | D6' B5' A5' F#5' | G#5' B5' E6':2 |",
    mel: 'p -:4 | (A4:3 E5) | D5%:4 | (C#5:3 F#4) | A4%:4 | -:4 | (D5:2 B4:2) | B4%:3 - |', shami: '@gear', pad: '@pad p', bass: '@b_gear', block: 'o.,.o.,.o.,.o.,.', tin: '=p -:4 | E6:4 | -:4 | -:4 | -:4 | -:4 | -:4 | B5:4 |' } } } };

// The robot: ro-bo-(t)-to is said in four beats and the third one is silent, so everything here goes two notes, a hole, one note. In the white state there is no
// sound at all. Then a heart starts, do-ki do-ki, and it is the drum of the piece; the machine plays exactly on the beat, the people do not, and it learns to sing
const HEART = 'x.o.x.o.x.o.x.o.';
export const robot: Theme = { ...lantern, gain: 2.5, bpm: 76, swing: 0, human: 0.12, space: 'room', form: 'R1 R2 R1 R3 R2', void: 'VR', wind: { ...wind, void: 0, full: 0.08 }, sec: { ...sec,
  R1: { ch: 'A | A | D | D | Bm | E | A | A |', rit: 0, p: { heart: HEART,
    wood: "mf C#5' E5' - A5' | -:4 | D5' F#5' - A5' | -:4 | B4' D5' - F#5' | E5' G#5' - B5' | A5' E5' - C#5' | A4' -:3 |", box: "mp -:4 | C#6':.5 C#6':.5 - E6' - | -:4 | D6':.5 D6':.5 - F#6' - | -:3 B5' | -:3 E6' | -:3 A5' | - C#6':.5 E6':.5 A6' - |",
    shami: '@bot', bass: '@b_bot', pad: '@pad p', block: 'x.......x...x... / ..x...x...x.x...', tin: "=mp - E6' - - | - - E6' - | - F#6' - - | - - F#6' - | - D6' - - | - B5' - - | - E6' - - | A5' -:3 |", brush: '..o...o...o...o.', kane: 'x...x.......x...' } },
  R2: { ch: 'Fm | D | Ax | Bm | Fm | D | Bm:2 E:2 | A |', rit: 0.03, p: { heart: HEART,
    wood: "mp A4' C#5' - F#5' | A4' D5' - F#5' | A4' B4' - E5' | F#4' B4' - D5' | A4' C#5' - F#5' | A4' D5' - F#5' | B4' D5' G#4' B4' | A4' -:3 |", mel: 'mf (C#5:2 E5:2) | F#5%:3 E5 | (B4:2 C#5 E5) | F#5%:3 - | (C#5:2 E5:2) | (F#5:2 A5:2) | (F#5 E5 D5 B4) | A4%:3 - |',
    box: "mp -:3 C#6' | -:3 D6' | -:3 E6' | -:3 B5' | -:3 C#6' | -:3 A5' | -:4 | - C#6':.5 E6':.5 A6' - |", shami: '@bot', bass: '@b_bot', pad: '@pad', block: 'x.......x...x... / ..x...x...x.x...', brush: '..o...o...o...o.', kane: 'x...x.......x...', letter: 'mp F#6:2 E6:2 | -:4 | D6:2 C#6:2 | B5:2 A5:2 | F#5:4 | -:4 | -:4 | -:4 |' } },
  R3: { ch: 'A5 | FG | A5 | FG | D | B7 | Es | E |', rit: 0.03, p: { heart: HEART, wood: "p E5' A5' - B5' | -:4 | E5' A5' - C#6' | -:4 | F#5' A5' - D6' | D#5' F#5' - A5' | E5':.5 F#5':.5 A5' B5' - | E5' G#5' - B5' |", box: "p -:4 | E6' A6' - B6' | -:4 | E6' A6' - C#7' | -:4 | -:4 | -:2 - B5' | - B5':.5 D6':.5 E6' - |",
    mel: 'mp -:4 | -:4 | -:4 | -:4 | (A4:2 D5:2) | (C#5:2 B4:2) | (B4:2 D5:2) | B4%:3 - |', tin: "=p - B5' - E6' | -:4 | - B5' - E6' | -:4 | -:4 | -:4 | -:4 | -:4 |", pad: '@pad p', bass: '@b_long p', brush: '..o.......o.....' } },
  VR: { bars: 2, p: {} } },
  parts: { ...parts, heart: { in: 'drum:heart', lay: 1, vol: -2, send: -18 }, wood: { ...parts.wood, lay: 2 }, box: { ...parts.box, lay: 3 }, pad: { ...parts.pad, lay: 2 } } };

// The Christmas market: a waltz on a bass that comes down the stairs, bells in the snow, and at the turn the letter's third line, almost in the open
export const market: Theme = { ...lantern, gain: -1, bpm: 112, beats: 3, swing: 0, form: 'X1 X2 X4 X7 X5 X1 X3 X8 X2 X6', void: '? VX VX2 VX3 VX4', sec: {
  X1: { ch: 'A | EG | Fm | AC | D | AC | Bm | E | A | EG | Fm | Cs | D | Dm | AC | E |', rit: 0.08, p: {
    solo: 'mf E5:2 C#5 | B4:2 E5 | A4:2 C#5 | E5:3 | F#5:2 D5 | E5:2 C#5 | D5 C#5 B4 | G#4:2 B4 | E5:2 C#5 | B4:2 E5 | C#5:2 A5 | G#5:3 | F#5:2 A5 | F5:2 A5 | E5:2 C#5 | B4:3 |', box: 'mf E5:2 C#5 | B4:2 E5 | A4:2 C#5 | E5:3 | F#5:2 D5 | E5:2 C#5 | D5 C#5 B4 | G#4:2 B4 | E5:2 C#5 | B4:2 E5 | C#5:2 A5 | G#5:3 | F#5:2 A5 | F5:2 A5 | E5:2 C#5 | B4:3 |',
    mel: 'mp -:3 | -:3 | -:3 | (E4 A4 C#5) | (D5:2 A4) | (C#5:2 A4) | (F#4:2 A4) | G#4%:2 - | -:3 | (B4:2 G#4) | (A4:2 C#5) | F5%:3 | (A5:2 F#5) | (A5:2 F5) | (E5:2 A4) | G#4%:2 - |', pad: '@pad', bow: '@pad p', koto: '@waltz', bass: '@b_w', suzu: 'x.o.o. / x.o.o,', brush: '..o.o.', taiko: 'x..... / o.....' } },
  X2: { ch: 'DM | Ax | Bm | Fm | Bm | E | A | A | DM | Ax | Bm | Fm | Bm | Dm | A | Es |', rit: 0.1, p: {
    solo: 'mf F#5:2 E5 | D5:2 C#5 | B4:2 A4 | F#4:3 | B4 C#5 D5 | E5:2 G#5 | A5:3 | -:3 | F#5:2 E5 | D5:2 C#5 | B4:2 A4 | C#5:3 | D5 E5 F#5 | F5:2 D5 | E5:3 | -:3 |', letter: 'mf F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | -:3 | -:3 | -:3 | -:3 | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | -:3 | -:3 | -:3 | E6 A6 B6 |',
    box: 'mf F#5:2 E5 | D5:2 C#5 | B4:2 A4 | F#4:3 | B4 C#5 D5 | E5:2 G#5 | A5:3 | -:3 | F#5:2 E5 | D5:2 C#5 | B4:2 A4 | C#5:3 | D5 E5 F#5 | F5:2 D5 | E5:3 | -:3 |', mel: 'mp (A4:2 C#5) | (E5%:2 A4) | (F#4:2 D5) | C#5%:3 | (F#4:2 B4) | (B4:2 D5) | (C#5:2 B4) | A4%:2 - | (A4:2 F#4) | (E5:2 A4) | (D5:2 F#4) | A4%:3 | (F#4:2 B4) | (A4:2 B4) | C#5%:3 | B4%:2 - |',
    pad: '@pad', bow: '@pad', koto: '@lace', bass: '@b_w', suzu: 'x.o.o. / x.oooo', brush: '..o.o.', taiko: 'x..... / x...o.' } },
  X3: { ch: 'Fm | Cs | Fm | B7 | D | A | Bm | Es:1 E:2 |', p: { solo: 'mp A5:2 F#5 | G#5:2 F5 | F#5:2 C#5 | D#5:3 | F#5:2 A5 | C#6:2 A5 | B5:2 F#5 | A5 G#5:2 |', box: 'mp A5:2 F#5 | G#5:2 F5 | F#5:2 C#5 | D#5:3 | F#5:2 A5 | C#6:2 A5 | B5:2 F#5 | A5 G#5:2 |', mel: 'mp (C#5:2 A4) | (B4:2 G#4) | (A4:2 C#5) | (B4:2 A4) | (A4:2 C#5) | (E5:2 C#5) | (D5:2 B4) | (A4 G#4%:2) |',
    pad: '@pad', koto: '@waltz', bass: '@b_w', suzu: 'o..... / ..o...', taiko: 'o.....' } },
  // the chestnut stall: short, long, short, long, a step that people dance in thick boots
  X4: { ch: 'D | D | AC | AC | Bm | E | A | A | D | Dm | AC | Fm | Bm | Es | E | A |', rit: 0.08, p: {
    solo: 'mf F#5 A5:2 | D6 A5:2 | E5 A5:2 | C#6 B5 A5 | D5 F#5:2 | B5 A5 G#5 | A5:2 E5 | C#5:3 | F#5 A5:2 | F5 A5:2 | E5 C#6:2 | B5 A5 F#5 | D5 F#5:2 | E5 F#5 A5 | G#5 B5:2 | A5:2 - |', box: 'mf F#5 A5:2 | D6 A5:2 | E5 A5:2 | C#6 B5 A5 | D5 F#5:2 | B5 A5 G#5 | A5:2 E5 | C#5:3 | F#5 A5:2 | F5 A5:2 | E5 C#6:2 | B5 A5 F#5 | D5 F#5:2 | E5 F#5 A5 | G#5 B5:2 | A5:2 - |',
    mel: 'mp -:3 | -:3 | -:3 | (E4 A4 C#5) | D5%:3 | (B4:2 D5) | C#5%:3 | -:3 | (A4:2 F#4) | (A4:2 B4) | (A4:2 C#5) | C#5%:3 | (B4:2 D5) | (D5:2 B4) | (B4:2 D5) | C#5%:2 - |', bue: "p -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:1 (A5:.5 B5:.5) C#6' | -:1 (E6:.5 C#6:.5) A5' | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:1 (E6:.5 F#6:.5) A6' |",
    pad: '@pad', bow: '@pad p', koto: '@waltz', bass: '@b_w', suzu: 'x.o.o. / x.o.o,', brush: '..o.o.', taiko: 'x..... / o.....' } },
  // snow falls behind the stalls, where the lamps do not reach
  X5: { ch: 'Fm | Fm | D | D | Bm | Bm | Cs | Cs | Fm | AC | D | Dm | AC | B7 | Es | E |', rit: 0.1, p: {
    solo: 'mp C#5:2 F#5 | A5:2 G#5 | F#5:3 | A5 F#5 D5 | B4:2 D5 | F#5:2 E5 | F5:3 | C#5:2 - | C#5:2 F#5 | A5:2 B5 | A5:2 F#5 | F5:2 D5 | E5:2 A5 | D#5:2 F#5 | E5 F#5 A5 | G#5:3 |', box: 'mp C#5:2 F#5 | A5:2 G#5 | F#5:3 | A5 F#5 D5 | B4:2 D5 | F#5:2 E5 | F5:3 | C#5:2 - | C#5:2 F#5 | A5:2 B5 | A5:2 F#5 | F5:2 D5 | E5:2 A5 | D#5:2 F#5 | E5 F#5 A5 | G#5:3 |',
    mel: 'p -:3 | -:3 | (A4:2 D5) | F#4%:3 | (F#4:2 B4) | D5%:3 | (C#5:2 B4) | G#4%:2 - | (A4:2 C#5) | (C#5:2 E5) | (D5:2 A4) | (A4:2 B4) | (C#5:2 E5) | (B4:2 A4) | (B4:2 D5) | B4%:3 |', letter: 'p -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | G#5 B5 C#6 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | E6 B5 G#5 |',
    pad: '@pad', bow: '@pad', koto: '@lace', bass: '@b_w', suzu: 'o..... / ..o...' } },
  // two old people dance, and nobody else has noticed yet
  X7: { ch: 'A | A | D | Dm | AC | Fm | B7 | E | A | EG | Fm | DM | Bm | Es | E | A |', rit: 0.08, p: {
    solo: 'mf A4 C#5 E5 | A5:2 E5 | F#5 A5 D6 | B5:2 A5 | E5 A5 C#6 | A5:2 F#5 | D#5 F#5 B5 | G#5:2 E5 | A4 C#5 E5 | B5:2 G#5 | A5 F#5 C#5 | F#5:2 C#5 | D5 F#5 B5 | A5:2 F#5 | G#5 E5 B4 | A4:2 - |', box: 'mf A4 C#5 E5 | A5:2 E5 | F#5 A5 D6 | B5:2 A5 | E5 A5 C#6 | A5:2 F#5 | D#5 F#5 B5 | G#5:2 E5 | A4 C#5 E5 | B5:2 G#5 | A5 F#5 C#5 | F#5:2 C#5 | D5 F#5 B5 | A5:2 F#5 | G#5 E5 B4 | A4:2 - |',
    mel: 'mp -:3 | (C#5:2 A4) | (A4:2 F#4) | F4%:3 | (C#5:2 E5) | C#5%:3 | (A4:2 B4) | G#4%:2 - | -:3 | (D5:2 B4) | (C#5:2 A4) | A4%:3 | (B4:2 D5) | (D5:2 B4) | (B4:2 G#4) | A4%:2 - |', pad: '@pad', bow: '@pad p', koto: '@waltz', bass: '@b_w', suzu: 'x.o.o. / x.o.o,', brush: '..o.o.', taiko: 'x..... / o.....' } },
  // the lamps go on, one after the other, far down the street
  X8: { ch: 'D | AC | Bm | A | D | AC | Es | E | Fm | Cs | D | A | Bm | E | A | A |', tempo: 0.94, rit: 0.1, p: {
    solo: 'mp F#5:3 | E5 F#5 A5 | D5:3 | C#5 E5 A5 | F#5:3 | A5 B5 C#6 | B5:2 A5 | G#5:3 | A5:3 | G#5 F5 C#5 | F#5:3 | E5 C#5 A4 | D5 F#5 B5 | G#5:2 B5 | A5:3 | -:3 |', box: 'mp F#5:3 | E5 F#5 A5 | D5:3 | C#5 E5 A5 | F#5:3 | A5 B5 C#6 | B5:2 A5 | G#5:3 | A5:3 | G#5 F5 C#5 | F#5:3 | E5 C#5 A4 | D5 F#5 B5 | G#5:2 B5 | A5:3 | -:3 |',
    mel: 'p (A4:2 D5) | C#5%:3 | (F#4:2 B4) | E4%:3 | (A4:2 F#4) | E5%:3 | (D5:2 B4) | B4%:3 | (C#5:2 F#4) | B4%:3 | (A4:2 D5) | C#5%:3 | (B4:2 F#4) | (B4:2 D5) | C#5%:3 | E4%:2 - |', pad: '@pad', bow: '@pad', koto: '@lace', bass: '@b_w', suzu: 'o..... / ..o...' } },
  // the box on its own; somebody has stopped to listen
  X6: { ch: 'A5 | FG | D | DM | AC | B7 | Es | E | A | Dm | A | A |', tempo: 0.84, rit: 0.16, p: {
    solo: 'mf E5 A5 B5 | C#6:2 A5 | F#5 A5 B5 | A5:3 | E5 A5 B5 | A5:2 F#5 | E5 F#5 A5 | B5:3 | C#6 B5 A5 | A5:2 F5 | E5:2 C#5 | A4:3 |', box: 'mf E5 A5 B5 | C#6:2 A5 | F#5 A5 B5 | A5:3 | E5 A5 B5 | A5:2 F#5 | E5 F#5 A5 | B5:3 | C#6 B5 A5 | A5:2 F5 | E5:2 C#5 | A4:3 |',
    mel: 'p -:3 | -:3 | (A4:2 D5) | C#5%:3 | -:3 | (D#5:2 B4) | (B4:2 D5) | (D5:2 G#4) | (A4:2 E5) | (D5:2 B4) | (C#5:2 A4) | E4%:3 |', pad: '@pad', bow: '@pad p', bass: '@b_w p', suzu: '...... / ....o.' } },
  ...white.market } };
