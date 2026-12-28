/**
 * ACT I, STONE. G major pentatonic seen from D (the "yo" mode): warm, autumn, walking pace.
 * Tune: a chant on one repeated note that steps down, twice, and then climbs. Stone speaks slowly and says things again.
 * LETTER: first phrase (ki, "beginning"). It has eight notes, and the act has eight stone people (the small stone, two keepers, the guard, father, mother, child,
 * the gate). Each of them who gets a word back brings one note, struck on a ringing stone; audio.folk(n) says how many have come. At the gate they are all there.
 */
import type { Section, Theme } from '../orchestra.ts';
import * as white from './white.ts';

const chords = {
  G: 'G2 D3 / D3 G3 A3 B3 D4 G4 A4 / B3 D4 A4', Em: 'E2 B2 / E3 B3 D4 E4 G4 A4 B4 / B3 D4 G4', C: 'C3 G2 / E3 G3 B3 D4 E4 G4 B4 / B3 D4 E4 G4',
  D: 'D3 A2 / D3 A3 D4 E4 F#4 A4 D5 / A3 D4 F#4', Ds: 'D3 A2 / D3 A3 D4 E4 G4 A4 D5 / A3 D4 G4', GB: 'B2 G2 / D3 G3 B3 D4 G4 A4 B4 / B3 D4 G4', Am: 'A2 E3 / E3 A3 C4 E4 G4 A4 C5 / C4 E4 G4',
  Bm: 'B2 F#3 / F#3 A3 B3 D4 F#4 A4 B4 / A3 D4 F#4', DF: 'F#2 D3 / D3 A3 D4 F#4 A4 D5 E5 / A3 D4 F#4', F: 'F2 C3 / F3 C4 E4 G4 A4 B4 C5 / A3 C4 E4',
  D5: 'D2 A2 / D3 A3 D4 E4 A4 D5 E5 / D3 A3 D4', CD: 'D2 A2 / D3 G3 C4 D4 E4 G4 C5 / C4 E4 G4', GD: 'D2 D3 / D3 G3 B3 D4 G4 B4 D5 / G3 B3 D4', ED: 'D2 A2 / D3 G3 B3 E4 G4 B4 D5 / G3 B3 E4',
  E: 'E2 B2 / E3 A3 B3 E4 A4 B4 E5 / E3 A3 B3', Fl: 'F2 C3 / F3 A3 C4 A4 B4 C5 E5 / F3 A3 C4', Al: 'A2 E3 / E3 A3 C4 E4 A4 B4 C5 / E3 A3 E4',
};
const pats = {
  walk: ['0 2 3 4 5 4 3 2', '0 3 2 4 5 3 4 2', '0 2 4 3 6 4 2 3', '0 2 3 5 4 . 2 .'], still: ['0 . 3 . 4 . 2 .', '0 . 2 . 5 . 3 .'], wide: ['0 2 4 6 . 4 . 2', '0 3 4 6 . 5 . 3'],
  leaf: ['0 . 2 3 . 4 3 .', '0 . 3 2 . 5 4 .', '0 2 . 3 4 . 2 .'], b_step: ['0 . 1 .', '0 . 1 0'], b_long: ['0 .'], b_sing: ['0 . . 1 0 . 1 .', '0 . . 0 1 . . .'], b_oct: ['0 1'],
};
const rin = 'p A5:4 | -:4 | -:4 | -:4 | D5:4 | -:4 | -:4 | -:4 |';

const sec: Record<string, Section> = {
  // the walk: tune with its answer
  A: { ch: 'G | Em | C | Ds | GB | C | Am:2 Ds:2 | G |', p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mp A4 - B4 A4 | G4 E4%:3 | G4 - A4 G4 | E4 D4%:3 | D4 G4 A4 B4 | D5:2 B4 A4 | G4 A4:.5 G4:.5 E4:2 | D4%:3 - |',
    mel: 'mf (A4:1.5 A4:.5 B4 A4) | (G4 E4:2.5) -:.5 | (G4:1.5 G4:.5 A4 G4) | (E4 D4:2.5) -:.5 | (D4 G4 A4 B4) | D5%:2 (B4 A4) | (G4 A4:.5 G4:.5 E4:2) | D4%:3 - |',
    hi: 'mp -:4 | -:1.5 G4:.5 B4 D5 | -:4 | -:1.5 D5&:.5 B4:.5 A4:.5 G4 | -:4 | -:4 | -:2 B4:.5 A4:.5 G4 | - {G4..G5}:1.5 -:1.5 |',
    pad: '@pad', koto: '@walk', bass: '@b_step', moku: 'x...,...o...,... / x...,...o..,,...', taiko: 'x.......,....... / x.......o.....,.', rin } },
  // the same thought, higher up the path
  A2: { ch: 'G | Bm | Em | C | Am | C | Em:2 Ds:2 | G |', rit: 0.08, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mp D5 - E5 D5 | B4 A4%:3 | B4 - D5 B4 | A4 G4%:3 | E4 G4 A4 B4 | D5 E5:2 D5 | B4 A4:.5 B4:.5 G4 E4 | G4%:3 - |',
    mel: 'mf (D5:1.5 D5:.5 E5 D5) | (B4 A4:2.5) -:.5 | (B4:1.5 B4:.5 D5 B4) | (A4 G4:2.5) -:.5 | (E4 G4 A4 B4) | (D5 E5%:2 D5) | (B4 A4:.5 B4:.5 G4 E4) | G4%:3 - |',
    hi: 'mp -:4 | -:1.5 D5:.5 F#5 A5 | -:4 | -:1.5 E5&:.5 D5:.5 B4:.5 G4 | -:4 | -:3 G5 | -:4 | - {D4..D5}:1 {E5..G5}:.5 -:1.5 |',
    pad: '@pad', koto: '@walk', bass: '@b_step', moku: 'x...,...o...,... / x...,.,.o...,...', taiko: 'x.......,....... / x.....o.....,...', rin: 'p B5:4 | -:4 | -:4 | -:4 | E5:4 | -:4 | -:4 | -:4 |' } },
  // bowls ring the first line of a letter that nobody can read yet
  B: { ch: 'G | Bm | C | Ds | Em | Bm | C | Ds:2 D:2 |', tempo: 0.96, p: {
    solo: 'mp D4 A4:2 B4 | -:2 D5 B4 | A4:3 B4 | A4 G4 A4:2 | -:4 | -:2 B4 D5 | E5:2 D5 B4 | A4%:3 - |',
    letter: 'mf D5 A5:2 B5 | F#5:3 E5 | B4:2 D5:2 | E5:4 | D5 A5:2 B5 | F#5:3 E5 | B4:2 D5:2 | E5:4 |',
    mel: 'mp -:4 | -:2 (D5 B4) | (A4:3 B4) | (A4 G4 A4:2) | -:4 | -:2 (B4 D5) | (E5:2 D5 B4) | A4%:3 - |',
    hi: 'p -:4 | -:4 | -:4 | -:3 {D5..A5}:1 | [G3 D4 B4]:2 A4 G4 | F#4 A4 -:2 | -:4 | -:4 |',
    pad: '@pad', koto: '@wide', bass: '@b_long', taiko: ',....... / ,.....,.', moku: '................ / ........,...,...' } },
  // the koto alone with the mountain
  K: { ch: 'G | Em | C | D | GB | G | Em | Ds |', tempo: 0.93, rit: 0.12, p: {
    solo: 'mf [G3 D4] [G3 D4]:.5 [G3 D4]:.5 A4 G4 | E4%:2 D4:.5 E4:.5 G4 | {A4..A5} B5:.5 A5:.5 G5 E5 | D5^:3 - | B4:.75 A4:.25 G4 E4 D4 | G4:.5 A4:.5 B4 D5:2 | [E3 B3 E4] D4:.5 E4:.5 G4:2 | [D3 A3 D4]:4 |',
    hi: 'mf [G3 D4] [G3 D4]:.5 [G3 D4]:.5 A4 G4 | E4%:2 D4:.5 E4:.5 G4 | {A4..A5} B5:.5 A5:.5 G5 E5 | D5^:3 - | B4:.75 A4:.25 G4 E4 D4 | G4:.5 A4:.5 B4 D5:2 | [E3 B3 E4] D4:.5 E4:.5 G4:2 | [D3 A3 D4]:4 |',
    pad: '@pad p', bass: '@b_long p', rin: 'p -:4 | -:4 | -:4 | A5:4 | -:4 | -:4 | -:4 | D5:4 |' } },
  // a cloud over the sun: one flat note, and the leaves know
  C: { ch: 'Em | F | C | Bm | Em | F | Am | Ds |', p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mp B4:3 A4 | A4 G4 A4:2 | E4 G4 B4:2 | A4%:4 | B4:3 A4 | D5:2 B4 A4 | G4 A4:.5 G4:.5 E4:2 | D4 E4 G4 A4 |',
    mel: 'mp (B4:3 A4) | (A4 G4 A4%:2) | (E4 G4 B4:2) | A4%:3 - | (B4:3 A4) | (D5%:2 B4 A4) | (G4 A4:.5 G4:.5 E4:2) | (D4 E4 G4 A4) |',
    hi: 'p -:2 E5:.5 D5:.5 B4 | -:4 | -:4 | -:1 F#5:.5 D5:.5 B4:2 | -:4 | -:2 E5:.5 D5:.5 C5 | -:4 | {D5..D4}:2 -:2 |',
    pad: '@pad', koto: '@still', bass: '@b_step', moku: 'x.......,.......', taiko: ',....... / x.......', rin: 'p E5:4 | -:4 | -:4 | -:4 | -:4 | A5:4 | -:4 | -:4 |' } },

  ...white.stone.sec,

  // Sun and Moon: the day climbs in a flute, the night falls in a koto. Two halves of one tune, written to fit over each other
  S: { ch: 'G | G | C | C | Em | C | Ds | D |', p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |', day: 'mf (D5 G5 A5 B5) | D6%:3 B5 | (A5 B5 G5:2) | E5%:3 - | (G5 A5 B5 D6) | (E6:3 D6) | (B5:2 A5 G5) | A5%:3 - |',
    pad: '@pad', koto: '@wide', bass: '@b_long', taiko: ',.......', rin: 'p D5:4 | -:4 | G5:4 | -:4 | -:4 | -:4 | A5:4 | -:4 |', suzu: '................ / ........o.......' } },
  M: { ch: 'Al | Fl | E | E | Fl | Fl | Al | E |', tempo: 0.94, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |', night: 'mf B4:2 C5 B4 | A4%:3 F4 | E4%:4 | -:2 {E4..B4}:1 - | A4:2 B4 A4 | F4:3 E4 | C4:2 B3 C4 | E4%:4 |',
    pad: '@pad', koto: '@still p', bass: '@b_long', taiko: ',.......', rin: 'p E5:4 | -:4 | -:4 | B4:4 | -:4 | -:4 | -:4 | E5:4 |' } },
  // each of them has a second verse, too
  S2: { ch: 'Em | Em | C | G | Am | C | Ds | G |', p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |', day: 'mf (B5:2 D6 E6) | D6%:3 - | (E6 D6 B5:2) | (A5:2 B5 A5) | (E5 G5 A5 B5) | (A5:2 G5:2) | (D5 E5 G5 A5) | G5%:3 - |',
    pad: '@pad', koto: '@wide', bass: '@b_long', taiko: ',.......', rin: 'p B5:4 | -:4 | -:4 | D5:4 | -:4 | -:4 | -:4 | G5:4 |', suzu: '................ / ........o.......' } },
  M2: { ch: 'Al | Fl | Al | E | Fl | Al | Fl | E |', tempo: 0.94, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |', night: 'mf E5:2 C5 B4 | C5%:3 A4 | A4 B4 E5:2 | B4%:4 | C5:2 B4 A4 | E4%:3 - | F4:2 E4 C4 | E4%:4 |',
    pad: '@pad', koto: '@still p', bass: '@b_long', taiko: ',.......', rin: 'p A5:4 | -:4 | -:4 | E5:4 | -:4 | -:4 | -:4 | B4:4 |' } },
  SM: { ch: 'G | Em | C | D | Em | C | Am:2 Ds:2 | G |', tempo: 1.04, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |', day: 'mf (D5 G5 A5 B5) | D6%:3 B5 | (A5 B5 G5:2) | F#5%:3 - | (G5 A5 B5 D6) | (E6:3 D6) | (B5:2 A5 G5) | D6%:3 - |',
    night: 'mf -:4 | B4:2 D5 B4 | A4:3 G4 | E4:2 F#4:2 | -:4 | G4:2 A4 B4 | E4:3 D4 | [G3 D4 G4]%:4 |', hi: 'p -:4 | -:4 | -:4 | -:2 D5:.5 F#5:.5 A5:.5 -:.5 | -:4 | -:4 | -:4 | {G4..G6}:2 -:2 |',
    pad: '@pad', koto: '@walk', bass: '@b_step', taiko: 'x.....,.o.......', moku: 'x...,...o...,...', rin: 'mp D5:4 | -:4 | -:4 | A5:4 | -:4 | -:4 | -:4 | G5:4 |', suzu: 'o...............' } },

  // The Grove: a round. One tree, two trees, a wood: the same tune enters again and again two bars later
  R: { ch: 'G | Em:2 C:2 | Em | C:2 Ds:2 | C | GB:2 Am:2 | Em | Ds |', p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mf G4:2 A4 B4 | D5:3 B4 | D5 B4 A4 G4 | E4 G4 A4:2 | -:.5 B4:.5 D5:.5 E5:.5 D5 B4 | -:.5 G4:.5 A4:.5 B4:.5 A4 - | E5:1.5 D5:.5 B4 A4 | G4%:3 - |',
    tree1: 'mf G4:2 A4 B4 | D5:3 B4 | D5 B4 A4 G4 | E4 G4 A4:2 | -:.5 B4:.5 D5:.5 E5:.5 D5 B4 | -:.5 G4:.5 A4:.5 B4:.5 A4 - | E5:1.5 D5:.5 B4 A4 | G4%:3 - |',
    mel: 'mp (E5:1.5 D5:.5 B4 A4) | G4%:3 - | (G4:2 A4 B4) | (D5%:3 B4) | (D5 B4 A4 G4) | (E4 G4 A4:2) | -:.5 (B4:.5 D5:.5 E5:.5 D5 B4) | -:.5 (G4:.5 A4:.5 B4:.5 A4) - |',
    tree3: 'mp -:.5 B5:.5 D6:.5 E6:.5 D6 B5 | -:.5 G5:.5 A5:.5 B5:.5 A5 - | E6:1.5 D6:.5 B5 A5 | G5:3 - | G5:2 A5 B5 | D6:3 B5 | D6 B5 A5 G5 | E5 G5 A5:2 |',
    pad: '@pad', koto: '@leaf', bass: '@b_step', moku: 'x...,...o...,...', taiko: ',....... / ........' } },
  // The terraces: a planting song. Father low, mother high, the child in between, always too early
  T: { ch: 'G | Am | Em | Ds | G | Em | C:2 Ds:2 | G |', tempo: 1.18, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mf D5:.5 D5:.5 B4 D5 - | A4:.5 B4:.5 A4 G4 - | E4:.5 G4:.5 A4 B4:.5 A4:.5 G4:.5 E4:.5 | D4:2 -:2 | D5 E5 D5:.5 B4:.5 A4 | B4 D5 A4:2 | G4:.5 A4:.5 B4 A4:.5 G4:.5 E4 | G4:2 -:2 |',
    mel: "mf (D5:.5 D5:.5 B4) D5' - | (A4:.5 B4:.5 A4) G4' - | (E4:.5 G4:.5 A4) (B4:.5 A4:.5 G4:.5 E4:.5) | D4:2 -:2 | (D5 E5) (D5:.5 B4:.5 A4) | (B4 D5) A4%:2 | (G4:.5 A4:.5 B4) (A4:.5 G4:.5 E4) | G4%:2 -:2 |",
    hi: "mp -:3 G5':.5 A5':.5 | -:3 E5':.5 D5':.5 | -:4 | -:1.5 A5':.5 B5':.5 A5':.5 G5' | -:3 B5':.5 D6':.5 | -:4 | -:4 | -:1.5 D5':.5 E5':.5 G5':.5 D6' |",
    low: 'mf -:4 | -:4 | -:4 | -:2 A3:.5 G3:.5 E3 | -:4 | -:4 | -:4 | -:2 B3:.5 A3:.5 G3 |',
    pad: '@pad p', koto: '@leaf', bass: '@b_sing', moku: 'x..,o...x.,.o...', shime: '....o.....o.o... / ....o.....o.o.,,', taiko: 'x.....o.x....... / x.....o.x...o...' } },
  T2: { ch: 'C | G | Am | Em | C | GB | Am:2 Ds:2 | G |', tempo: 1.18, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mf E5:.5 D5:.5 B4 A4 - | D5:.5 B4:.5 A4 G4 - | A4 B4:.5 A4:.5 G4:.5 A4:.5 E4 | G4:3 - | E5 D5:.5 E5:.5 G5 E5 | D5 B4 D5:2 | E5:.5 D5:.5 B4 A4:.5 B4:.5 A4 | G4:2 -:2 |',
    mel: "mf (E5:.5 D5:.5 B4) A4' - | (D5:.5 B4:.5 A4) G4' - | (A4 B4:.5 A4:.5) (G4:.5 A4:.5 E4) | G4%:3 - | (E5 D5:.5 E5:.5) (G5 E5) | (D5 B4) D5%:2 | (E5:.5 D5:.5 B4) (A4:.5 B4:.5 A4) | G4%:2 -:2 |",
    low: 'mf -:2.5 E3:.5 G3:.5 A3:.5 | -:2.5 D3:.5 E3:.5 G3:.5 | -:4 | -:1.5 E3:.5 G3 B3 | -:4 | -:4 | -:4 | -:2 D3:.5 E3:.5 G3 |', hi: "mp -:4 | -:4 | -:4 | -:4 | -:4 | -:3 A5':.5 B5':.5 | -:4 | -:1.5 G5':.5 A5':.5 B5':.5 G5' |",
    pad: '@pad p', koto: '@leaf', bass: '@b_sing', moku: 'x..,o...x.,.o...', shime: '....o.....o.o... / ....o.....o.o.,,', taiko: 'x.....o.x....... / x.....o.x...o...' } },
  // The quarry (a1d, One Line Short): a phrase of five notes, and the fourth is missing. It is there (`line`) as long as the loose line lies in a sign: audio.mood('line'), else mood('gap')
  Q: { ch: 'G | Em | C | Ds | GB | C | Am:2 Ds:2 | G |', tempo: 0.96, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mp D4 G4 A4 - | G4%:3 - | E4 G4 A4 - | A4%:3 - | D4 G4 A4 - | E5:2 D5 B4 | A4 G4 E4 - | G4%:3 - |',
    mel: 'mf (D4 G4 A4) - | G4%:3 - | (E4 G4 A4) - | A4%:3 - | (D4 G4 A4) - | (E5:2 D5 B4) | (A4 G4 E4) - | G4%:3 - |',
    line: 'mf -:3 B4 | -:4 | -:3 B4 | -:4 | -:3 D5 | -:4 | -:3 D4 | -:4 |',
    hi: 'mp -:4 | -:1.5 E4:.5 G4 B4 | -:4 | -:1.5 E4:.5 G4 A4 | -:4 | -:4 | -:4 | - {G4..G5}:1.5 -:1.5 |',
    pad: '@pad', koto: '@still', bass: '@b_step', moku: 'x...,...o...,... / x...,.......,...', taiko: 'x.......,....... / x.........o.....', rin } },
  Q2: { ch: 'Em | Bm | C | Em | Am | GB | C:2 Ds:2 | G |', tempo: 0.96, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |',
    solo: 'mp B4 D5 E5 - | D5%:3 - | A4 B4 D5 - | B4%:3 - | E4 G4 A4 - | D5:2 B4 G4 | A4 B4 A4 - | G4%:3 - |',
    mel: 'mf (B4 D5 E5) - | D5%:3 - | (A4 B4 D5) - | B4%:3 - | (E4 G4 A4) - | (D5:2 B4 G4) | (A4 B4 A4) - | G4%:3 - |',
    line: 'mf -:3 G5 | -:4 | -:3 E5 | -:4 | -:3 B4 | -:4 | -:3 E4 | -:4 |',
    hi: 'mp -:4 | -:1.5 F#4:.5 A4 B4 | -:4 | -:4 | -:4 | -:4 | -:4 | - {D4..D5}:1.5 -:1.5 |',
    pad: '@pad', koto: '@walk', bass: '@b_step', moku: 'x...,...o...,... / x...,.,.o...,...', taiko: 'x.......,....... / x.....o.....,...', rin: 'p B5:4 | -:4 | -:4 | -:4 | E5:4 | -:4 | -:4 | -:4 |' } },
  // The Great Gate, the hymn: it opens like a door, a fifth wide, and goes through
  W1: { ch: 'D5 | G | C | D5 | GB | C | Am:2 Ds:2 | D5 |', tempo: 0.94, rit: 0.1, p: {
    letter: 'mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4 |', solo: 'mf D4:1.5 A4:.5 A4:2 | B4:1.5 A4:.5 G4:2 | E4 G4 A4 B4 | A4:4 | B4:1.5 D5:.5 D5:2 | E5:1.5 D5:.5 B4:2 | A4 G4 E4 G4 | D4:3 - |', mel: 'mf (D4:1.5 A4:.5 A4:2) | (B4:1.5 A4:.5 G4:2) | (E4 G4 A4 B4) | A4%:3 - | (B4:1.5 D5:.5 D5:2) | (E5:1.5 D5:.5 B4:2) | (A4 G4 E4 G4) | D4%:3 - |',
    hi: 'mp [D3 A3 D4 A4]:4 | -:4 | -:4 | -:2 {D5..A4}:2 | -:4 | -:4 | -:4 | [D3 A3 D4 A4]:4 |', pad: '@pad mf', koto: '@wide', bass: '@b_long', big: 'X.......o....... / x.......o...o...', taiko: ',.....o......... / ,.....o...o.....', bell: 'mp D3:4 | -:4 | -:4 | -:4 | D3:4 | -:4 | -:4 | -:4 |' } },
  // two notes, a fifth apart, and everything that can stand between them
  W: { ch: 'D5 | D5 | CD | D5 | D5 | ED | CD | GD |', tempo: 0.84, rit: 0.1, p: {
    letter: 'mf D5:2 A5:2 | B5:2 F#5:2 | E5:2 B4:2 | D5:2 E5:2 | D5:2 A5:2 | B5:2 F#5:2 | E5:2 B4:2 | D5:2 E5:2 |',
    solo: 'mf [D3 A3 D4]:4 | -:1 A4 G4:.5 A4:.5 E4 | G4%:4 | -:2 [D3 A3]:2 | [D3 A3 D4]:3 D5 | B4:2 A4 B4 | G4 E4 D4:2 | -:4 |',
    mel: 'mf -:4 | D4!:2 (E4:.5 G4:.5 A4) | A4%:3 - | -:4 | A4!:2 (B4:.5 D5:.5 E5) | E5%:2 (D5 B4) | (G4 A4:3) | -:4 |', hi: 'mf [D3 A3 D4 A4]:4 | -:4 | -:2 {D5..G4}:2 | [D3 A3 D4 E4]:4 | -:4 | -:4 | -:2 {A5..D4}:2 | [D3 G3 B3 D4 G4]:4 |',
    pad: '@pad mf', bass: '@b_oct', big: 'X.......o....... / X.......o...o...', clap: '................ / ................ / ................ / ............o.o.', bell: 'mp D3:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:4 |' } },
};

export const stone: Theme = {
  bpm: 66, beats: 4, key: 'G major pentatonic / D yo', scale: 'D E G A B', space: 'valley', gain: 0, chords: { ...chords, ...white.stone.chords }, pats, sec,
  wind: { low: 0.42, howl: 0.5, air: 0.05, tune: [62, 69], speed: 1, void: 0.36, full: 0.16 },
  parts: {
    ...white.stone.parts,
    pad: { in: 'paper', lay: 1, vol: -9, send: -9, swell: 1.8 },
    solo: { in: 'koto', lay: 0, until: 3, vol: -3, pan: -0.1, send: -7 },
    koto: { in: 'finger', lay: 2, vol: -4, pan: -0.28, send: -10 },
    bass: { in: 'bass', lay: 3, vol: -2, pan: 0.05, send: -16 },
    mel: { in: 'shaku', lay: 4, vol: -2.5, pan: 0.12, send: -7, late: 14 },
    rin: { in: 'rin', lay: 1, vol: -11, pan: 0.3, send: -6 },
    moku: { in: 'drum:mokugyo', lay: 5, vol: -8, pan: 0.25, send: -12, hot: 3 }, taiko: { in: 'drum:taikoSoft', lay: 5, vol: -5, send: -14, hot: 4 },
    shime: { in: 'drum:shime', lay: 5, vol: -13, pan: -0.3, send: -12, hot: 3 }, big: { in: 'drum:taiko', lay: 5, vol: -7, send: -10, hot: 3 }, clap: { in: 'drum:hyoshigi', lay: 5, vol: -12, pan: 0.4, send: -6 }, suzu: { in: 'drum:suzuLong', lay: 5, vol: -14, pan: -0.35, send: -8 },
    hi: { in: 'koto', lay: 6, vol: -4.5, pan: 0.3, send: -8 }, low: { in: 'bass', lay: 6, vol: -4, pan: -0.25, send: -12 },
    letter: { in: 'ishi', lay: 1, vol: -11, pan: -0.15, send: -6, folk: true },
    line: { in: 'ishi', lay: 1, vol: -4.5, pan: 0.05, send: -5, tag: 'line' },
    day: { in: 'bue', lay: 1, vol: -5, pan: 0.2, send: -6 }, night: { in: 'koto', lay: 1, vol: -1.6, pan: -0.2, send: -7 }, tree1: { in: 'koto', lay: 4, vol: -3, pan: -0.2, send: -8 }, tree3: { in: 'koto', lay: 6, vol: -6, pan: 0.35, send: -7, soft: 0.3 },
    bell: { in: 'bonsho', lay: 6, vol: -5, send: -8 },
  },
  form: 'A A2 B K A C B A2', void: '? V1 V2 V3 V4 V5 V6',
};
