/**
 * ACT II, RIVER. E minor with a bright sixth (dorian), 6/8, moonlight on moving water; at cadences an F natural slides under the E, the old "in" scale.
 * Tune: long-short, long-short, the ferryman's pole. It rises by overlapping steps and always comes back to E.
 * LETTER: second phrase (shō, "going on"), played by the moon in bells while its own mirror image, note for note upside down, lies in the water below.
 */
import type { Section, Theme } from '../orchestra.ts';

const chords = {
  Em: 'E2 B2 / E3 B3 D4 G4 B4 D5 E5 F#5 / G3 D4 B4', C: 'C3 G2 / E3 G3 B3 D4 E4 G4 B4 D5 / G3 B3 D4 E4', Am: 'A2 E3 / E3 A3 C4 E4 G4 A4 E5 B5 / G3 C4 E4',
  G: 'G2 D3 / D3 G3 B3 D4 A4 B4 D5 G5 / G3 B3 D4 A4', Fl: 'F2 C3 / F3 A3 C4 E4 A4 B4 E5 A5 / A3 C4 E4', Fp: 'F2 C3 / F3 A3 C4 A4 C5 F5 A5 C6 / F3 A3 C4', Cp: 'C3 G2 / E3 G3 D4 E4 G4 C5 D5 G5 / G3 D4 E4', DF: 'F#2 D3 / D3 A3 D4 F#4 A4 D5 E5 F#5 / A3 D4 F#4',
  D: 'D3 A2 / D3 A3 D4 E4 F#4 A4 D5 E5 / A3 D4 F#4', Bm: 'B2 F#3 / F#3 B3 D4 F#4 A4 B4 D5 F#5 / A3 D4 F#4', A: 'A2 E3 / E3 A3 C#4 E4 A4 B4 C#5 E5 / A3 C#4 E4 B4',
  EB: 'B2 E2 / E3 G3 B3 D4 G4 B4 D5 E5 / G3 B3 D4', Cl: 'C3 G2 / E3 G3 B3 E4 G4 B4 E5 F#5 / G3 B3 E4', E5: 'E2 B2 / E3 B3 E4 F#4 B4 E5 F#5 B5 / E4 F#4 B4', B: 'B2 F#3 / F#3 B3 D#4 F#4 A4 B4 D#5 F#5 / A3 D#4 F#4', E5l: 'E2 B2 / E3 G3 B3 E4 G4 A4 B4 E5 / G3 B3 E4',
};
const pats = {
  wave: ['0 2 4 5 4 2', '0 3 4 6 4 3', '0 2 3 5 6 4', '0 2 4 6 5 .'], flow: ['0 1 2 3 4 5 6 5 4 3 2 1', '0 2 1 3 2 4 6 4 5 3 4 2', '0 1 3 2 4 5 7 5 4 5 3 2'], ripple: ['0 . 3 . 5 .', '0 . 4 5 . 3'], drip: ['. . 5 . . 6', '. 4 . . 6 .', '. . 7 . 5 .'],
  b_row: ['0 . . 1 . .', '0 . . 1 . 0'], b_long: ['0 .'], b_two: ['0 1'], skip: ['0 . 2+3 . 1 . 2+4 .', '0 . 2+3 . 1 . 3 4'], b_walk: ['0 . 1 . 0 . 1 1'],
};
const drums = { taiko: 'x..,.. / x....,', frog: '......', drop: '..o... / ...... / ....o. / ......' };

const sec: Record<string, Section> = {
  F1: { ch: 'Em | C | Am | Em | G | C | Fl | Em |', p: {
    solo: 'mp B4:4 A4 B4 | D5:3 B4%:3 | A4:4 G4 A4 | E4%:5 - | G4:2 A4 B4:2 D5 | E5:4 D5:2 | B4:3 A4:2 G4 | E4%:5 - |',
    mel: 'mf (B4:4 A4 B4) | (D5:3 B4:3) | (A4:4 G4 A4) | E4%:5 - | (G4:2 A4) (B4:2 D5) | (E5:4 D5:2) | (B4:3 A4:2 G4) | E4%:5 - |',
    hi: 'mp -:6 | -:6 | -:6 | - B4 E5 F#5 B5:2 | -:6 | -:6 | -:6 | - {E5..B5}:2 -:3 |', pad: '@pad', koto: '@wave', bass: '@b_row', taiko: drums.taiko, drop: drums.drop, wat: 'p B5:6 | -:6 | -:6 | -:6 | D6:6 | -:6 | -:6 | -:6 |' } },
  F2: { ch: 'C | Em | G | A | Em | Bm | G | Em |', rit: 0.07, p: {
    solo: 'mp E5:4 D5 E5 | G5:3 E5%:3 | D5:4 B4 D5 | A4%:5 - | B4:2 D5 E5:2 G5 | F#5:4 E5:2 | D5:3 B4:2 A4 | B4%:5 - |',
    mel: 'mf (E5:4 D5 E5) | (G5:3 E5:3) | (D5:4 B4 D5) | A4%:5 - | (B4:2 D5) (E5:2 G5) | (F#5%:4 E5:2) | (D5:3 B4:2 A4) | B4%:5 - |',
    hi: 'mp -:6 | -:6 | -:6 | - E5 A5 B5 E6:2 | -:6 | -:6 | -:6 | -:3 F#5 D5 B4 |', pad: '@pad', koto: '@wave', bass: '@b_row', taiko: 'x..,.. / x..o.,', drop: '...... / ..o... / ...... / ....o.', wat: 'p E5:6 | -:6 | -:6 | A5:6 | -:6 | -:6 | -:6 | -:6 |' } },
  // the moon and its reflection: the same line, upside down
  X: { ch: 'Em | G | Cl | Em | C | G | Cl | Em |', tempo: 0.94, p: {
    solo: 'mp D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6 | D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6 |',
    letter: 'mf D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6 | D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6 |',
    mel: 'mp (B4 E4:3 D4:2) | (B3:4 D4:2) | (E4:2 G4:2 A4:2) | G4%:5 - | (B4 E4:3 D4:2) | (B3:4 D4:2) | (E4:2 G4:2 A4:2) | G4%:5 - |',
    pad: '@pad', koto: '@ripple', bass: '@b_long', drop: '..o... / ...... / ...... / ....o.', wat: 'p B5:6 | -:6 | -:6 | -:6 | B5:6 | -:6 | -:6 | -:6 |' } },
  // the current alone
  I: { ch: 'Am | Em | Fl | Em | Am | Bm | C | G |', p: {
    solo: 'mf - A4 C5 E5 B5:2 | G5:3 F#5 D5 B4 | - A4 B4 E5 C5:2 | B4%:6 | - A4 C5 E5 A5:2 | F#5:3 D5 B4 A4 | G4 B4 D5 E5:3 | {A5..D4}:3 -:3 |', hi: 'mf - A4 C5 E5 B5:2 | G5:3 F#5 D5 B4 | - A4 B4 E5 C5:2 | B4%:6 | - A4 C5 E5 A5:2 | F#5:3 D5 B4 A4 | G4 B4 D5 E5:3 | {A5..D4}:3 -:3 |',
    pad: '@pad', koto: '@flow p', bass: '@b_long', drop: '....o. / ......' } },
  // a cloud over the moon
  D: { ch: 'Fl | Em | Fl | Em | Am | Fp | B | Em |', p: {
    solo: 'mp A4:3 B4 C5:2 | B4:5 - | E5:3 C5 B4:2 | B4%:5 - | C5:3 B4 A4:2 | A4:3 E4 F4:2 | F#4:3 A4 B4:2 | E4%:5 - |', mel: 'mp (A4:3 B4 C5:2) | B4%:5 - | (E5:3 C5 B4:2) | B4%:5 - | (C5:3 B4 A4:2) | (A4:3 E4 F4:2) | (F#4:3 A4 B4:2) | E4%:5 - |',
    pad: '@pad', koto: '@ripple', bass: '@b_row', taiko: ',..... / ,..,..', wat: 'p E5:6 | -:6 | A5:6 | -:6 | -:6 | -:6 | -:6 | -:6 |' } },

  V1: { tempo: 0.86, p: { void: 'mp (B4%:6) | -:6 | (D5:2 B4 A4%:3) | -:6 | -:6 | (G4:2 A4 E4%:3) | -:6 | -:6 |' } },
  V2: { tempo: 0.86, p: { void: 'p -:6 | (E4:2 B4%:4) | -:6 | (A4:2 G4 E4%:3) | -:6 | -:6 | (F4:2 E4%:4) | -:6 |' } },
};
const parts: Theme['parts'] = {
  void: { in: 'shaku', lay: 0, until: 0, vol: -5, pan: -0.1, send: -3 },
  koto: { in: 'finger', lay: 1, vol: -5, pan: -0.25, send: -8 }, wat: { in: 'jar', lay: 1, vol: -8, pan: 0.35, send: -5 },
  solo: { in: 'koto', lay: 0, until: 3, vol: -4, pan: 0.05, send: -7 },
  pad: { in: 'paper', lay: 2, vol: -8, send: -8, swell: 1.7 }, bass: { in: 'bass', lay: 3, vol: -4, send: -15 },
  mel: { in: 'shaku', lay: 4, vol: -3, pan: 0.1, send: -5, late: 14 }, drop: { in: 'drum:drop', lay: 5, vol: -9, pan: -0.4, send: -5 }, taiko: { in: 'drum:taikoSoft', lay: 5, vol: -7, send: -12, hot: 4 }, frog: { in: 'drum:frog', lay: 5, vol: -14, pan: 0.45, send: -10 },
  hi: { in: 'koto', lay: 6, vol: -4, pan: 0.3, send: -7 }, letter: { in: 'jar', lay: 7, vol: -7, pan: -0.2, send: -5 },
  echo: { in: 'jar', lay: 3, vol: -8, pan: -0.45, send: -3 }, call: { in: 'koto', lay: 4, vol: -5, pan: 0.2, send: -5 }, moon: { in: 'sho', lay: 5, vol: -10, send: -7, swell: 2.4, bright: 0.35 },
  shami: { in: 'shami', lay: 4, vol: -4, pan: -0.1, send: -13 }, bue: { in: 'bue', lay: 6, vol: -6, pan: 0.3, send: -7 }, pon: { in: 'drum:tsuzumi', lay: 5, vol: -8, pan: 0.35, send: -9 }, block: { in: 'drum:mokuHi', lay: 5, vol: -11, pan: -0.35, send: -12, hot: 3 }, clap: { in: 'drum:hyoshigi', lay: 2, vol: -13, pan: 0.15, send: -7 }, shime: { in: 'drum:shime', lay: 5, vol: -14, pan: -0.3, send: -12, hot: 3 },
};
const wind = { low: 0.32, howl: 0.42, air: 0.07, tune: [64, 71] as [number, number], speed: 0.8, void: 0.42, full: 0.13 };
export const river: Theme = { bpm: 138, beats: 6, key: 'E dorian', scale: 'E G A B D', space: 'water', gain: 0, chords, pats, sec, wind, parts, form: 'F1 F2 X I F1 D F2 X', void: 'V1 V2' };

// Echo Pools: somebody says three notes, and the water says them back an octave lower, a moment too late
export const pools: Theme = { ...river, bpm: 116, form: 'E1 E2 E1 X E3 E2', sec: { ...sec,
  E1: { ch: 'E5 | E5 | D | D | Cp | Cp | Bm | Bm |', p: {
    solo: 'mf E5:2 B5 F#5:3 | -:6 | D5:2 A5 E5:3 | -:6 | C5:2 G5 D5:3 | -:6 | B4:2 F#5 D5:3 | -:6 |', call: 'mf E5*:2 B5* F#5*:3 | -:6 | D5*:2 A5* E5*:3 | -:6 | C5*:2 G5* D5*:3 | -:6 | B4*:2 F#5* D5*:3 | -:6 |',
    echo: 'mf -:4 E5:2 | B5 F#5:5 | -:4 D5:2 | A5 E5:5 | -:4 C5:2 | G5 D5:5 | -:4 B4:2 | F#5 D5:5 |', mel: 'mp -:6 | -:3 (B4 A4 B4) | A4%:5 - | -:3 (F#4 E4 F#4) | E4%:5 - | -:3 (G4 A4 B4) | (D5:3 B4:3) | A4%:5 - |',
    pad: '@pad', koto: '@drip p', bass: '@b_long', moon: 'p [E5 F#5 B5]:6 | -:6 | [D5 E5 A5]:6 | -:6 | [D5 E5 G5]:6 | -:6 | [D5 F#5 A5]:6 | -:6 |', drop: '..o... / ....,. / ...... / .o....', wat: 'p B5:6 | -:6 | A5:6 | -:6 | G5:6 | -:6 | F#5:6 | -:6 |' } },
  E2: { ch: 'Am | Am | G | G | Fl | Fl | E5 | E5 |', p: {
    solo: 'mf A4:2 E5 B5:3 | -:6 | G4:2 D5 A5:3 | -:6 | A4:2 E5 C5:3 | -:6 | B4:2 F#5 E5:3 | -:6 |', call: 'mf A4*:2 E5* B5*:3 | -:6 | G4*:2 D5* A5*:3 | -:6 | A4*:2 E5* C5*:3 | -:6 | B4*:2 F#5* E5*:3 | -:6 |',
    echo: 'mf -:4 A5:2 | E5 B5:5 | -:4 G5:2 | D5 A5:5 | -:4 A5:2 | E5 C5:5 | -:4 B5:2 | F#5 E5:5 |', mel: 'mp -:6 | -:3 (E4 G4 A4) | B4%:5 - | -:3 (B4 A4 G4) | (A4:4 C5:2) | A4%:5 - | (F#4:3 E4:3) | E4%:5 - |',
    pad: '@pad', koto: '@drip p', bass: '@b_long', moon: 'p [E5 G5 B5]:6 | -:6 | [D5 A5 B5]:6 | -:6 | [E5 A5]:6 | -:6 | [E5 F#5 B5]:6 | -:6 |', drop: '....o. / ...... / ..,... / ......', wat: 'p E5:6 | -:6 | D5:6 | -:6 | C5:6 | -:6 | B4:6 | -:6 |' } },
  E3: { ch: 'C | C | G | G | Am | Am | B | E5l |', p: {
    solo: 'mf G5:2 E5 B5:3 | -:6 | D5:2 B4 A5:3 | -:6 | E5:2 C5 G5:3 | -:6 | F#5:2 D#5 B4:3 | E5%:6 |', call: 'mf G5*:2 E5* B5*:3 | -:6 | D5*:2 B4* A5*:3 | -:6 | E5*:2 C5* G5*:3 | -:6 | F#5*:2 D#5* B4*:3 | E5*:6 |', echo: 'mf -:4 G5:2 | E5 B5:5 | -:4 D5:2 | B4 A5:5 | -:4 E5:2 | C5 G5:5 | -:4 F#5:2 | D#5 E5:5 |',
    mel: 'mp (E4:4 G4:2) | (B4%:5) - | (A4:4 B4:2) | D5%:5 - | (C5:4 B4:2) | (A4:3 G4:3) | (F#4:4 A4:2) | G4%:5 - |', pad: '@pad', koto: '@ripple p', bass: '@b_long', moon: 'p [D5 G5 B5]:6 | -:6 | [D5 A5 B5]:6 | -:6 | [E5 G5 A5]:6 | -:6 | [D#5 F#5 A5]:6 | [E5 G5 B5]:6 |', drop: '...... / ..o...' } } } };

// Paper Theatre: the story-teller claps his sticks and the puppets hop on
export const theatre: Theme = { ...river, bpm: 108, beats: 4, swing: 0.12, space: 'room', form: 'O K1 K2 K1 K3 K2', void: 'VT', pats: { ...pats, wave: pats.skip }, sec: {
  O: { ch: 'E5 | E5 | E5 | E5 |', p: { clap: 'X.......x....... / x.....x.....x... / x...x...x..x..x. / x.x.xxxxxxxxX...', shami: 'mf -:4 | -:4 | -:4 | -:2 B3:.5 D4:.5 E4 |', solo: 'mf -:4 | -:4 | -:4 | -:2 B3:.5 D4:.5 E4 |', pon: '................ / ................ / ................ / ............x...' } },
  K1: { ch: 'E5l | E5l | G | G | C | Am | Fp | E5l |', p: {
    solo: "mf E4 G4 A4 B4:.5 A4:.5 | G4 E4 - E4:.5 G4:.5 | A4 B4 D5 B4:.5 A4:.5 | B4:2 -:2 | E5 D5:.5 B4:.5 A4 G4 | A4 B4:.5 A4:.5 G4 E4 | F4 E4 F4 A4 | E4:2 -:2 |", shami: "mf E4 G4 A4 B4:.5 A4:.5 | G4 E4 - E4:.5 G4:.5 | A4 B4 D5 B4:.5 A4:.5 | B4:2 -:2 | E5 D5:.5 B4:.5 A4 G4 | A4 B4:.5 A4:.5 G4 E4 | F4 E4 F4 A4 | E4:2 -:2 |",
    bue: "mp -:4 | -:2.5 B5':.5 B5':.5 -:.5 | -:4 | -:.5 (D6:.5 E6:.5 D6:.5 B5) - | -:4 | -:4 | -:4 | -:.5 (E6:.5 D6:.5 B5:.5) E5' - |", pad: '@pad p', koto: '@wave', bass: '@b_walk', pon: '................ / ........x...o... / ................ / ........x..xo... / ................ / ................ / ................ / ........x...x...', block: 'x...o...x...o.o. / x...o...x.o.o...', frog: '................ / ................ / ................ / ............x...', shime: '....,.......,.,.' } },
  K2: { ch: 'Am | Em | Am | Em | Cp | G | B | E5l |', p: {
    solo: "mf C5 B4:.5 A4:.5 C5 E5 | D5 B4 - B4:.5 D5:.5 | C5 B4:.5 A4:.5 G4 A4 | B4:2 -:2 | G4 A4:.5 B4:.5 C5 E5 | D5 B4 G4 D4 | F#4 A4 B4 D#5 | E5:2 -:2 |", shami: "mf C5 B4:.5 A4:.5 C5 E5 | D5 B4 - B4:.5 D5:.5 | C5 B4:.5 A4:.5 G4 A4 | B4:2 -:2 | G4 A4:.5 B4:.5 C5 E5 | D5 B4 G4 D4 | F#4 A4 B4 D#5 | E5:2 -:2 |",
    bue: "mp (E5:2 A5 G5) | F#5%:3 - | (E5:2 D5 E5) | (E5%:2 F#5 G5) | (E5:2 G5 A5) | (B5:2 A5 G5) | (F#5:2 A5 B5) | E5' - E6' - |", pad: '@pad p', koto: '@wave', bass: '@b_walk', pon: '................ / ........x...o... / ................ / ........x..xo... / ................ / ................ / ................ / ....x...x...X...', block: 'x...o...x...o.o. / x...o...x.o.o...', shime: '....,...o...,.,.' } },
  K3: { ch: 'E5l | Fl | E5l | Fl | Am | C | B | B |', tempo: 0.9, rit: 0.14, p: {
    solo: "mp E3 -:.5 F3:.5 E3 - | -:4 | E3 -:.5 F3:.5 A3 - | -:4 | A3:.5 B3:.5 C4 E4 - | G3:.5 B3:.5 C4 E4 - | F#4 -:.5 D#4:.5 B3 - | -:2 B3:.5 D#4:.5 F#4 |", shami: "mp E3 -:.5 F3:.5 E3 - | -:4 | E3 -:.5 F3:.5 A3 - | -:4 | A3:.5 B3:.5 C4 E4 - | G3:.5 B3:.5 C4 E4 - | F#4 -:.5 D#4:.5 B3 - | -:2 B3:.5 D#4:.5 F#4 |",
    bue: 'p -:4 | -:4 | -:4 | -:4 | -:3 (E5:.5 F5:.5) | E5%:3 - | -:4 | -:4 |', pad: '@pad p', bass: '@b_long', pon: '................ / ....o..,........ / ................ / ....o..o........ / ............o... / ............o... / ............o... / ................', block: 'o.,.o.,.o.,.o.,.' } },
  VT: { tempo: 0.8, p: { void: 'p (B4%:4) | -:4 | -:4 | (D5 B4 A4:2) | -:4 | -:4 | (F4 E4:3) | -:4 |' } } } };

// Two Chickens in the Garden: 13 beats, because the sentence has 13. niwa-niwa / niwa / niwatori-ga / iru = 4+2+5+2, and the drums cut it exactly there
export const garden: Theme = { ...river, bpm: 212, beats: 13, form: 'N1 N2 N1 N3', void: 'VG', wind: { ...wind, void: 0.35 }, sec: {
  N1: { ch: 'Em | C | G | A |', p: {
    solo: "mf G4 B4 G4 B4 A4 D5 G4 B4 D5 E5 D5 B4 A4 | G4 B4 G4 B4 A4 D5 E5 D5 B4 A4 G4 A4 B4 | D5 B4 D5 B4 A4 G4 D5 E5 G5 E5 D5 B4 D5 | E5 C#5 E5 C#5 B4 A4 E5 C#5 B4 A4 C#5 B4:2 |", shami: "mf G4 B4 G4 B4 A4 D5 G4 B4 D5 E5 D5 B4 A4 | G4 B4 G4 B4 A4 D5 E5 D5 B4 A4 G4 A4 B4 | D5 B4 D5 B4 A4 G4 D5 E5 G5 E5 D5 B4 D5 | E5 C#5 E5 C#5 B4 A4 E5 C#5 B4 A4 C#5 B4:2 |",
    mel: 'mp B4%:4 (A4:2) (B4:3 D5:2) B4:2 | (G4:4 A4:2) (B4:5) - E4 | D5%:4 B4:2 (A4:3 B4:2) G4:2 | (A4:4 C#5:2) E5%:5 -:2 |', pad: '@pad p', koto: '@peck', bass: '@b_cut', block: 'x.o.x.x..o.x.', pon: '......x...... / ......x....o.', cluck: '........xx... / ............. / ........xx.o. / .........xxx.', shime: ',.,.o.,.,.,o.' } },
  N2: { ch: 'Am | Em | Fp | Em |', p: {
    solo: "mf A4 C5 A4 C5 B4 E5 A4 C5 E5 G5 E5 C5 B4 | G4 B4 G4 B4 A4 D5 B4 D5 G5 F#5 D5 B4 A4 | A4 C5 A4 C5 B4 E5 C5 B4 A4 E4 F4 A4 B4 | E5 B4 E5 B4 A4 G4 A4 B4 D5 B4 A4 E4:2 |", shami: "mf A4 C5 A4 C5 B4 E5 A4 C5 E5 G5 E5 C5 B4 | G4 B4 G4 B4 A4 D5 B4 D5 G5 F#5 D5 B4 A4 | A4 C5 A4 C5 B4 E5 C5 B4 A4 E4 F4 A4 B4 | E5 B4 E5 B4 A4 G4 A4 B4 D5 B4 A4 E4:2 |",
    mel: 'mp (E5:4 D5:2) (C5:5) B4:2 | (B4:4 A4:2) (G4:3 A4:2) B4:2 | (C5:4 B4:2) (A4:5) F4:2 | E4%:11 -:2 |', pad: '@pad p', koto: '@peck', bass: '@b_cut', block: 'x.o.x.x..o.x.', pon: '......x...... / ......x....o.', cluck: '........xx.o. / ............. / ........xx... / ...xx....xxx.', shime: ',.,.o.,.,.,o.' } },
  N3: { ch: 'C | G | Am | B |', p: {
    solo: "mp E5:4 D5:2 B4:5 A4:2 | G4:4 A4:2 B4:5 D5:2 | C5:4 B4:2 A4:5 E4:2 | F#4:4 A4:2 B4:7 |", shami: "mf G3' -:3 G3' - G3' -:4 E3' - | G3' -:3 G3' - B3' -:4 D3' - | A3' -:3 A3' - C4' -:4 A3' - | B3' -:3 B3' - D#4' -:2 F#4' A4' B4' - |", mel: 'mf (E5:4 D5:2) (B4%:5 A4:2) | (G4:4 A4:2) (B4%:5 D5:2) | (C5:4 B4:2) (A4:5 E4:2) | (F#4:4 A4:2) B4%:5 -:2 |',
    pad: '@pad', koto: '@peck p', bass: '@b_cut', block: 'x...x.x....x.', cluck: '............. / ........xx.o. / ............. / .........xxx.', pon: '......o......' } },
  VG: { p: { void: 'p (B4%:7) -:6 | -:13 | (D5:2 B4:2 A4%:4) -:5 | -:13 | (G4:2 A4:2 E4%:6) -:3 | -:13 |' } } },
  pats: { ...pats, peck: ['0 . 2 . 3 . 1 . 4 . 2 5 .', '0 . 3 . 2 . 1 . 3 . 5 4 .'], b_cut: ['0 . . . 1 . 0 . . . . 1 .'] },
  parts: { ...parts, cluck: { in: 'drum:mokuHi', lay: 4, vol: -9, pan: 0.4, send: -12, tr: 4 } } };
