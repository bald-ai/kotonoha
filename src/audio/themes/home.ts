/**
 * TITLE, PROLOGUE, LETTER, CREDITS: the frame of the story.
 *
 * THE LETTER THEME, 3/4, D major, four phrases like the four parts of a Japanese letter (ki-shō-ten-ketsu: begin, go on, turn, tie the knot):
 *
 *   ki      D | A . B | F# . E | B . D | E .        (Act I, bowls)        te-ga-mi: low, HIGH, HIGH = D A B
 *   shō     D | A . B | D' . B | A F# E | F# .      (Act II, moon and mirror)
 *   ten     F#| F#' . E' | D' . C# | B . A | F# .   (Act III, snow)       then  G . F# | E .
 *   ketsu   D | A . B | F# . E | D                  (Act IV, bells, without the last note)
 *
 * It is always heard at its own pitch, D A B F# E. In every act the harmony around it is another, so the same notes mean something else, like two words that
 * are spelled the same. Act keys: B minor, G, E minor, A, D over A. Read as chords of D major that is vi IV ii V I6/4: the whole game is one long cadence,
 * and it closes on the first bar of the letter. The tune uses only D E F# A B; the two notes missing from D major, C# and G, are kept for its turn.
 */
import type { Section, Theme } from '../orchestra.ts';
import { three } from './summit.ts';

const chords = {
  D: 'D2 A2 / D3 A3 D4 E4 F#4 A4 D5 E5 / A3 D4 F#4', Bm: 'B2 F#3 / F#3 B3 D4 F#4 A4 B4 D5 F#5 / A3 D4 F#4', G: 'G2 D3 / D3 G3 B3 D4 F#4 A4 B4 D5 / B3 D4 F#4', As: 'A2 E3 / E3 A3 B3 D4 E4 A4 B4 D5 / A3 D4 E4', A7: 'A2 E3 / E3 G3 C#4 E4 G4 A4 C#5 E5 / G3 C#4 E4', A9: 'A2 E3 / E3 G3 B3 E4 G4 A4 B4 E5 / G3 B3 E4',
  DF: 'F#2 D3 / D3 A3 D4 F#4 A4 D5 E5 F#5 / A3 D4 F#4', G9: 'G2 D3 / D3 B3 D4 F#4 A4 B4 D5 F#5 / B3 D4 F#4 A4', Em: 'E2 B2 / E3 B3 D4 F#4 G4 B4 D5 F#5 / G3 B3 D4 F#4', Fm: 'F#2 C#3 / F#3 A3 C#4 E4 F#4 A4 C#5 E5 / A3 C#4 E4', Gm: 'G2 D3 / D3 Bb3 D4 E4 G4 Bb4 D5 E5 / Bb3 D4 E4', D9: 'D2 A2 / D3 A3 E4 F#4 A4 D5 E5 F#5 / A3 D4 E4 F#4',
  B9: 'B2 F#3 / F#3 B3 D4 F#4 A4 B4 D5 F#5 / B3 D4 F#4', Gt: 'G2 D3 / D3 G3 B3 D4 G4 B4 D5 G5 / B3 D4 G4', Et: 'E2 B2 / E3 G3 B3 D4 E4 B4 D5 E5 / G3 B3 D4', E9: 'E2 B2 / E3 G3 B3 D4 F#4 B4 D5 F#5 / G3 B3 D4 F#4', F7: 'F#2 C#3 / F#3 A#3 C#4 E4 F#4 A#4 C#5 E5 / A#3 C#4 E4', Fs: 'F#2 C#3 / F#3 B3 C#4 E4 F#4 B4 C#5 E5 / B3 C#4 E4', A6: 'A2 E3 / E3 A3 C#4 E4 F#4 B4 C#5 E5 / A3 C#4 E4 F#4',
  A: 'A2 E3 / E3 A3 C#4 E4 A4 B4 C#5 E5 / A3 C#4 E4', C9: 'C3 G2 / E3 G3 B3 D4 E4 G4 B4 D5 / B3 D4 E4 G4',
  Da: 'A2 D3 / A3 D4 E4 F#4 A4 D5 E5 F#5 / A3 D4 F#4', Ga: 'A2 D3 / A3 B3 D4 G4 A4 B4 D5 G5 / B3 D4 G4', Ba: 'A2 F#3 / A3 B3 D4 F#4 A4 B4 D5 F#5 / B3 D4 F#4', Ea: 'A2 E3 / A3 B3 D4 E4 G4 B4 D5 E5 / B3 D4 E4 G4',
};
const pats = { lace: ['0 2 4 5 4 2', '0 3 4 6 4 3', '0 2 3 5 6 4', '0 2 4 6 5 3'], drop: ['0 . 3 . 4 .', '0 . 2 . 5 .', '. . 3 . 5 .'], b_w: ['0 . .'], b_long: ['0 .'], walk: ['0 2 3 4 5 4 3 2', '0 3 2 4 5 3 4 2', '0 2 3 5 6 4 3 2'], b_step: ['0 . 1 .', '0 . 1 0'], bon: ["0 . 3' 2' . 3' 1' .", "0 . 3' 2' . 4' 2' 1'"] };
const parts: Theme['parts'] = {
  void: { in: 'box', lay: 0, until: 0, vol: -6, send: -5 },
  box: { in: 'box', lay: 1, vol: -4.5, pan: 0.05, send: -7 }, pad: { in: 'warm', lay: 1, vol: -8, send: -8, swell: 1.8 }, air: { in: 'paper', lay: 2, vol: -13, send: -8, swell: 2 },
  koto: { in: 'finger', lay: 2, vol: -5, pan: -0.25, send: -8 }, bass: { in: 'bass', lay: 3, vol: -4, send: -14 }, rin: { in: 'rin', lay: 1, vol: -10, pan: 0.3, send: -5 },
  mel: { in: 'shaku', lay: 4, vol: -3, pan: 0.08, send: -6, late: 14 }, hi: { in: 'koto', lay: 5, vol: -5, pan: 0.28, send: -7 }, moon: { in: 'jar', lay: 5, vol: -8, pan: 0.3, send: -5 }, ishi: { in: 'ishi', lay: 5, vol: -8, pan: 0.25, send: -5 }, suzu: { in: 'drum:suzu', lay: 5, vol: -17, pan: 0.4, send: -7 }, cel: { in: 'celesta', lay: 5, vol: -9, pan: -0.3, send: -5 },
  guest: { in: 'lips', lay: 1, vol: -6, pan: 0.35, send: -3, late: 20, tag: 'guest' },
  soloA: { in: 'koto', lay: 1, vol: -7, pan: -0.05, send: -8, soft: 0.5 },
  bow: { in: 'bow', lay: 6, vol: -10, send: -7, swell: 1.7, bright: 0.4 }, sing: { in: 'bow', lay: 6, vol: -10, send: -6, swell: 0.35, bright: 0.55 }, taiko: { in: 'drum:taiko', lay: 6, vol: -9, send: -8 }, chime: { in: 'furin', lay: 5, vol: -13, pan: 0.4, send: -5 },
  stone: { in: 'koto', lay: 1, vol: -4, pan: -0.35, send: -9 }, stoneB: { in: 'drum:mokugyo', lay: 3, vol: -12, pan: -0.4, send: -10 }, water: { in: 'shaku', lay: 2, vol: -4, send: -6 }, waterD: { in: 'drum:drop', lay: 3, vol: -12, pan: 0.1, send: -6 }, lamp: { in: 'box', lay: 3, vol: -5, pan: 0.35, send: -8 }, shami: { in: 'shami', lay: 4, vol: -7, pan: 0.2, send: -12 }, brush: { in: 'drum:brush', lay: 4, vol: -15, pan: -0.2, send: -14 }, soft: { in: 'drum:taikoSoft', lay: 4, vol: -8, send: -14 },
};
const wind = { low: 0.34, howl: 0.42, air: 0.05, tune: [66, 71] as [number, number], speed: 0.8, void: 0.5, full: 0.18 };

// ---- title: a snow night ----
const night: Record<string, Section> = {
  T0: { ch: 'B9 | Gt | E9 | Fm | G | A6 | G | Bm |', p: { box: 'mp D5 A5 B5 | G5:2 F#5 | D5:2 C#5 | F#5:3 | D5 A5 B5 | C#6:2 B5 | F#5:2 E5 | D5:3 |', pad: '@pad', rin: 'p B5:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | F#5:3 |' } },
  T1: { ch: 'B9 | Gt | E9 | Fm | G | A6 | G:2 A:1 | D9 |', p: { box: 'mf D5 A5 B5 | G5:2 F#5 | D5:2 C#5 | F#5:3 | D5 A5 B5 | C#6:2 B5 | F#5:2 E5 | D5:3 |', pad: '@pad', air: '@pad', koto: '@drop', bass: '@b_w', cel: 'p -:3 | -:3 | -:3 | -:1.5 F#5:.5 A5:.5 C#6:.5 | -:3 | -:3 | -:3 | -:1.5 F#5:.5 A5:.5 E6:.5 |', rin: 'p B5:3 | -:3 | -:3 | -:3 | D6:3 | -:3 | -:3 | -:3 |', suzu: 'o..... / ......' } },
  T2: { ch: 'G9 | As | DF | Bm | Et | As | Bm:2 Fs:1 | F7 |', p: { mel: 'mf (B4:2 C#5) | (D5:2 E5) | (F#5:2 D5) | B4%:3 | (G4:2 B4) | (E5:2 D5) | (D5:1.5 C#5:.5 B4) | C#5%:3 |', box: 'p -:3 | -:3 | -:3 | -:1.5 F#5:.5 B5:.5 D6:.5 | -:3 | -:3 | -:3 | -:1.5 E5:.5 F#5:.5 C#6:.5 |', pad: '@pad', air: '@pad', koto: '@lace', bass: '@b_w', suzu: 'o..o.. / ...o..', chime: 'p -:3 | -:3 | -:3 | -:3 | D7:3 | -:3 | -:3 | -:3 |' } },
  T3: { ch: 'G9 | As | DF | Bm | G9 | A6 | G:2 Gm:1 | D9 |', rit: 0.12, p: { mel: 'mf (B4:2 C#5) | (D5:2 E5) | (F#5:2 A5) | F#5%:3 | (B5:2 A5) | (F#5:2 E5) | (D5:2 E5) | D5%:3 |', box: 'mp D5 A5 B5 | C#6:2 E6 | D6 A5 F#5 | D5 F#5 B5 | D5 A5 B5 | C#6:2 B5 | B5:2 Bb5 | A5:3 |', pad: '@pad', air: '@pad', bow: '@pad p', koto: '@lace', bass: '@b_w', suzu: 'o..o.. / ...o..', cel: 'p -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | A5:.5 D6:.5 E6:.5 F#6:.5 A6 |' } },
  // only snow
  TS: { ch: 'D9 | D9 | Bm | Bm |', p: { pad: '@pad p', rin: 'p -:3 | -:3 | B5:3 | -:3 |', koto: 'p -:3 | -:3 | - D5 A5 | B5%:3 |', box: 'p -:3 | -:3 | -:3 | -:3 |' } },
  // white world: the first three notes, asked again and again
  VP: { tempo: 0.86, p: { void: 'mp D5 A5 B5:1 | -:3 | -:3 | -:3 | D5 A5 -:1 | -:3 | -:3 | -:3 | B5:2 F#5 | -:3 | -:3 | -:3 |' } }, VQ: { tempo: 0.86, p: { void: 'p D5:1.5 A5:1.5 | -:3 | -:3 | G5:2 F#5 | -:3 | -:3 | C#5:3 | -:3 | -:3 | -:3 |' } },
  P0: { ch: 'B9 | B9 | G | G | Et | Et | Fs | F7 |', p: { box: 'mp D5 A5 B5 | -:3 | D5 A5 B5 | F#5:3 | D5 A5 B5 | G5:2 F#5 | -:3 | C#5:3 |', pad: '@pad', air: '@pad', koto: 'mp -:3 | -:1 F#4 B4 | -:3 | -:1 D5 B4 | -:3 | -:1 B4 G4 | E5:2 C#5 | A#4%:3 |', bass: '@b_long', rin: 'p B5:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 |' } },
  P1: { ch: 'B9 | G | A6 | D9 | G | A6 | Fs | Bm |', p: { box: 'mp -:3 | D5 A5 B5 | C#6:2 A5 | F#5:3 | D5 A5 B5 | C#6:2 E6 | D6 C#6 B5 | B5:3 |', mel: 'mp (F#4:2 B4) | D5%:3 | (E5:2 C#5) | A4%:3 | (B4:2 D5) | (E5:2 F#5) | (B4:2 C#5) | D5%:3 |', pad: '@pad', air: '@pad', koto: '@drop', bass: '@b_w', suzu: 'o..... / ......' } },
};
// The title on the cover: the letter's tune, its first two lines, and nobody says how it goes on
night.TL = { ch: 'B9 | B9 | Fm | G9 | E9 | As | Gt | DF | Fs | F7 |', rit: 0.1, p: { box: 'mf -:2 D5 | A5:2 B5 | F#5:2 E5 | B4:2 D5 | E5:2 D5 | A5:2 B5 | D6:2 B5 | A5 F#5 E5 | F#5:3 | -:3 |', pad: '@pad', air: '@pad', koto: '@drop', bass: '@b_w', rin: 'p -:3 | -:3 | F#5:3 | -:3 | -:3 | -:3 | -:3 | -:3 | C#6:3 | -:3 |', cel: 'p -:3 | -:3 | -:3 | -:3 | -:1.5 E6:.5 B5:.5 G5:.5 | -:3 | -:3 | -:3 | -:3 | C#6 F#6 A6 |', suzu: 'o..... / ......' } };
export const title: Theme = { bpm: 66, beats: 3, key: 'B minor / D major', scale: 'B C# D F# G', space: 'snow', gain: -2, chords, pats, parts, wind, sec: night, form: 'TL T1 T2 TL T3 TS', void: 'VP VQ' };
export const prologue: Theme = { steady: true, ...title, bpm: 60, form: 'P0 P1 P0 T2' };

// ---- the tune between the acts: one line more every time, and always in the voice of those who are waiting there ----
const KI = '-:2 D4 | A4:2 B4 | F#4:2 E4 | B3:2 D4', GO = 'E4:2 D4', SHO = 'A4:2 B4 | D5:2 B4 | A4 F#4 E4', ON = 'F#4:2 F#4', TEN = 'F#5:2 E5 | D5:2 C#5 | B4:2 A4 | F#4:2 D4 | G4:2 F#4', KETSU = 'A4:2 B4 | F#4:2 E4', NO = '-:3';
const high = (t: string): string => t.replace(/([A-G]#?)(\d)/g, (_, n: string, o: string) => n + (+o + 1)), slur = (t: string): string => t.split(' | ').map((x) => (/^[A-G]\S* .*[A-G]/.test(x) ? `(${x})` : x)).join(' | '), bars = (...x: string[]): string => `${x.join(' | ')} |`, no = (n: number): string => Array(n).fill(NO).join(' | ');
const between: Record<string, Section> = {
  // Act I: a koto and a stone that rings. The first line
  O1: { ch: 'Gt | G9 | DF | Em | C9 | C9 | Gt | Gt |', rit: 0.12, p: { hi: `mf ${bars(KI, 'E4:3', no(3))}`, ishi: `mp ${bars(high(KI), 'E5:3', no(3))}`, pad: '@pad', koto: '@lace p', bass: '@b_w', taiko: 'x..... / ......', rin: `mp ${bars(no(5), 'B5:3', NO, 'D6:3')}`, mel: `p ${bars(no(5), '(B4:2 D5)', 'B4%:3', NO)}` } },
  // Act II: a flute over the water, and the moon in it. Two lines
  O2: { ch: 'Em | E9 | Bm | Gt | C9 | C9 | Gt | Bm | E9 | E9 | E9 |', rit: 0.12, p: { mel: `mf ${bars(slur(KI), slur(GO), slur(SHO), 'F#4%:3', no(2))}`, moon: `mp ${bars(high(KI), high(GO), high(SHO), 'F#5:3', NO, 'B5:3')}`, pad: '@pad', koto: '@lace', bass: '@b_w', taiko: 'o..... / ......', rin: `p ${bars(no(9), 'F#5:3', NO)}` } },
  // Act III: a music box under the snow. Three lines
  O3: { ch: 'D9 | D | Bm | G | As | DF | G9 | Et:2 A7:1 | Fm | G9 | A9 | Fm | Bm | Et | A | A | A |', rit: 0.12, p: { box: `mf ${bars(high(KI), high(GO), high(SHO), high(ON), high(TEN), 'E5:3', no(2))}`, cel: `p ${bars(no(8), '-:2 F#5', high(TEN.split(' | ').slice(0, 3).join(' | ')), 'F#5:3', no(2), 'C#6 E6 A6', NO)}`, mel: `p ${bars(no(8), '(A4:2 C#5)', 'D5%:3', '(E5:2 C#5)', 'A4%:3', '(F#4:2 B4)', '(B4:2 D5)', 'C#5%:3', no(2))}`, pad: '@pad', bow: '@pad p', koto: '@lace', bass: '@b_w', suzu: 'o..o.. / ...o..' } },
  // Act IV: everybody, high up, and the wind waits for the last note, which does not come
  O4: { ch: 'Da | Da | Ba | Ga | Ea | Da | Ga | Ea | Ba | Ga | As | Fm | Ba | Ea | As | Da | Ga | As | As | As |', rit: 0.16, p: { mel: `mf ${bars(slur(KI), slur(GO), slur(SHO), ON, slur(TEN), slur(GO), slur(KETSU), no(3))}`, sing: `mp ${bars(no(8), '-:2 F#5', high(TEN), high(GO), high(KETSU), no(3))}`, box: `p ${bars(high(KI), high(GO), high(SHO), 'F#5:3', no(11))}`, pad: '@pad', bow: '@pad', koto: '@lace', bass: '@b_w', taiko: 'o..... / ...... / ...... / ......', rin: `p ${bars(no(2), 'F#5:3', no(3), 'D6:3', no(5), 'B5:3', no(5), 'A5:3', NO)}` } },
};
const card = (form: string, space: Theme['space'], bpm: number, front: Theme['front']): Theme => ({ steady: true, bpm, beats: 3, key: 'the tune of the letter', scale: 'D E F# A B', space, gain: -0.5, chords, pats, parts, wind: { ...wind, tune: [62, 69], void: 0.2, full: 0.1 }, sec: between, form, front });
export const act1 = card('O1', 'valley', 84, [3]), act2 = card('O2', 'water', 84, [3, 'moon']), act3 = card('O3', 'snow', 92, [3, 'box']), act4 = card('O4', 'summit', 80, [3, 'box']);

// ---- the letter ----
const BOX = 'mp -:2 D5 | A5:2 B5 | F#5:2 E5 | B4:2 D5 | E5:2 D5 | A5:2 B5 | D6:2 B5 | A5 F#5 E5 | F#5:3 | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:2 D5 | G5:2 F#5 | E5:2 D5 | A5:2 B5 | F#5:2 E5 | D5:3 | -:3 |';
const SONG = 'D9 | D | Bm | G | As | DF | G9 | Et:2 A7:1 | D | G9 | A9 | Fm | Bm | Et | As | DF | G:2 Gm:1 | D | D9 |';
const word: Record<string, Section> = {
  // alone, the way you read something for the first time
  LA: { ch: SONG, tempo: 0.94, rit: 0.14, p: { box: BOX, pad: '@pad p', koto: 'p -:3 | -:3 | -:3 | -:3 | -:3 | - F#4 A4 | - B4 D5 | - B4 -:1 | - A4 D5 | - B4 D5 | - G4 C#5 | - A4 E5 | - B4 F#5 | - G4 D5 | - B4 E5 | - F#4 A4 | - B4 -:1 | - F#4 A4 | {D4..D6}:3 |', rin: 'p D6:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | D5:3 | -:3 |' } },
  // and then everybody
  LB: { ch: 'D | D | Bm | G | As | DF | G9 | Et:2 A7:1 | Bm | G9 | A9 | Fm | Bm | Et | As | DF | G:2 Gm:1 | D | D9 |', rit: 0.1, p: {
    mel: 'mf -:2 (D4 | A4:2 B4) | (F#4:2 E4) | (B3:2 D4) | (E4:2 D4) | (A4:2 B4) | (D5:2 B4) | (A4 F#4 E4) | F#4%:2 (F#4 | F#5%:2 E5) | (D5:2 C#5) | (B4:2 A4) | (F#4:2 D5) | (G5:2 F#5) | (E5:2 A4) | A5%:2 B5 | (F#5%:2 E5) | D5%:3 | -:3 |',
    sing: 'mp -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:2 F#5 | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | G5:2 F#5 | E5:2 A5 | A5:2 B5 | F#5:2 E5 | D5:3 | -:3 |', box: 'p -:3 | -:1.5 F#5:.5 A5:.5 D6:.5 | -:3 | -:1.5 F#5:.5 B5:.5 D6:.5 | -:3 | -:1.5 A5:.5 D6:.5 F#6:.5 | -:3 | -:3 | -:1.5 A5:.5 B5:.5 D6:.5 | -:3 | -:3 | -:3 | -:1.5 F#5:.5 B5:.5 D6:.5 | -:3 | -:3 | -:3 | -:3 | A5 D6 E6 | F#6:3 |',
    pad: '@pad', bow: '@pad', air: '@pad p', koto: '@lace', bass: '@b_w', taiko: 'o..... / ...... / ...... / ......', chime: 'p -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | D7:3 | -:3 | -:3 | -:3 | -:3 | -:3 | A6:3 | -:3 | -:3 | D7:3 |' } },
  // te-ga-mi, te-ga-mi, te-ga-mi — and at last the note that was always missing
  LC: { ch: 'G | DF | Et | As | G9 | Gm | D | D9 | G9 | Gm | D9 | D9 |', tempo: 0.9, rit: 0.2, p: { box: 'mp D5 A5 B5 | F#5:3 | D5 A5 B5 | E5:3 | D5 A5 B5 | D6:3 | -:3 | -:3 | D5 A5 B5 | D6:3 | A5 D6 F#6 | -:3 |', mel: 'p -:3 | (F#4:2 A4) | -:3 | (B4:2 A4) | -:3 | (Bb4:2 A4) | F#4%:3 | -:3 | -:3 | (D5:2 E5) | D5%:3 | -:3 |', pad: '@pad', bow: '@pad p', koto: '@drop p', bass: '@b_w', rin: 'p -:3 | -:3 | -:3 | -:3 | -:3 | -:3 | D6:3 | -:3 | -:3 | -:3 | D6:3 | -:3 |' } },
};
export const letter: Theme = { steady: true, bpm: 64, beats: 3, key: 'D major', scale: 'D E F# A B', space: 'hall', gain: -1.5, chords, pats, parts, wind: { ...wind, tune: [62, 69], void: 0.3, full: 0.1 }, sec: word, form: 'LT LC LB LA LC', void: 'LV', mood: 'alone', };
// It is alive. Nobody waits for the beginning now: everybody comes in on the turn, over the whole world and through the window, and the last note falls when the fox lies down
{ const from = 8, b = word.LB, cut = (t: string): string => (/^[@xoX.]/.test(t) ? t : /^\S+/.exec(t)![0] + ' ' + t.split('|').slice(from, -1).join('|').trim() + ' |');
  word.LT = { ch: b.ch!.split('|').slice(from, -1).join('|').trim() + ' |', rit: 0.1, p: { ...Object.fromEntries(Object.entries(b.p).map(([k, t]) => [k, cut(t).replace(/^\w+(?= )/, (d) => ({ sing: 'mf', box: 'mp' })[k] ?? d)])), taiko: 'X...o. / o..... / ....o. / o..... / ....oo / o..... / ....o. / o...oo / o..... / x..... / ......', suzu: 'o..o.. / ...o..' } }; }
// Somebody comes down the mountain while the names run, and whistles it along: far away, and nearer with every section. Only when all fourteen lights burn: audio.mood('guest')
{ const up = (t: string, how: string): string => how + ' ' + t.replace(/^(pp|p|mp|mf|f) /, '').replace(/([A-G][#b]?)(\d)/g, (_, n: string, o: string) => n + (+o + 2)); // (two octaves over the flute: where people whistle)
  word.LC.p.guest = 'pp -:3 | -:3 | (D6 A6 B6) | E6:3 | (D6 A6 B6) | D7%:3 | -:3 | -:3 | (D6 A6 B6) | D7%:3 | -:3 | -:3 |'; word.LB.p.guest = up(word.LB.p.mel, 'mp'); word.LA.p.guest = 'mp ' + BOX.replace(/^mp /, '').replace(/([A-G][#b]?)(\d)/g, (_, n: string, o: string) => n + (+o + 1)); }
word.LV = { p: { void: 'p D5 A5 B5 | -:3 | -:3 | -:3 |' } };

// ---- credits: one player, the letter once more ----
word.CS = { ch: SONG, tempo: 0.92, rit: 0.16, p: { hi: 'mf -:2 D4 | A4:2 B4 | F#4:2 E4 | B3:2 D4 | E4%:2 D4 | A4:2 B4 | D5:2 B4 | A4 F#4 E4 | F#4%:2 F#4 | F#5:2 E5 | D5:2 C#5 | B4:2 A4 | F#4:2 D4 | G4%:2 F#4 | E4:2 D4 | A4:2 B4 | F#4:2 E4 | D4%:3 | {D4..D6}:3 |', soloA: '@drop p', bass: '@b_w p' } };
word.CR = { ch: 'D9 | D9 | G9 | G9 | D9 | D9 | As | D9 |', tempo: 0.8, rit: 0.1, p: { hi: 'p -:3 | - D5 A5 | B5%:3 | -:3 | - A4 D5 | F#5%:3 | E5:2 B4 | D5*:3 |', soloA: 'p D3 A3 -:1 | -:3 | G3 B3 -:1 | -:3 | D3 A3 -:1 | -:3 | A3 E4 -:1 | -:3 |', bass: '@b_w pp' } };
export const credits: Theme = { ...letter, gain: 1.5, bpm: 62, space: 'room', form: 'CS CR', void: undefined, wind: { ...wind, tune: [62, 69], void: 0.12, full: 0.06 }, parts: { ...parts, hi: { ...parts.hi, lay: 1, vol: -2, pan: 0.05, send: -8 }, bass: { ...parts.bass, lay: 1, vol: -6 } } };
/** The room behind the window: a few notes, then a long while nothing. */
word.HA = { ch: 'D9 | D9 | D9 | D9 | G9 | G9 | G9 | G9 | Em | Em | As | As | D9 | D9 | D9 | D9 |', tempo: 0.82, rit: 0.02, p: { hi: 'p D5 A5 B5 | F#5%:3 | -:3 | -:3 | -:3 | B4:2 D5 | E5%:3 | -:3 | -:3 | -:3 | A4:2 B4 | D5%:3 | -:3 | -:3 | -:3 | -:3 |', pad: '@pad pp', box: 'pp -:3 | -:3 | -:3 | -:1.5 A6:.5 F#6:.5 D6:.5 | -:3 | -:3 | -:3 | -:3 | -:1.5 B6:.5 F#6:.5 D6:.5 | -:3 | -:3 | -:3 | -:1.5 D6:.5 F#6:.5 A6:.5 | -:3 | -:3 | -:3 |' } };
export const home: Theme = { ...credits, gain: 3, form: 'HA CR HA CS', parts: { ...credits.parts, hi: { ...parts.hi, lay: 1, vol: -4, send: -7 } } };

// ---- everyone walks home together ----
const QD = 'D | Bm | Gt | A9 | DF | G9 | Et:2 As:2 | D |';
export const band: Theme = { ...letter, bpm: 80, beats: 4, space: 'valley', form: 'CA CB CQ CC CB CQ', void: undefined, sec: {
  CA: { ch: 'D | Bm | G | As | DF | G9 | Et:2 A7:2 | D |', p: { mel: 'mf (D5 A5:2 B5) | (F#5:3 E5) | (B4:2 D5:2) | E5%:3 D5 | (A5:2 B5:2) | (D6:2 B5:2) | (A5 F#5 E5:2) | F#5%:3 - |', koto: '@walk', pad: '@pad', bass: '@b_step', stoneB: 'x...,...o...,...', soft: 'x.......o.......', brush: '..o...o...o...o.', box: 'p -:4 | -:4 | -:4 | -:1.5 E5:.5 A5:.5 B5:.5 E6 | -:4 | -:4 | -:4 | -:1.5 F#5:.5 A5:.5 D6:.5 F#6 |' } },
  CB: { ch: 'G9 | A9 | Fm | Bm | Et | A7 | DF:2 G:1 Gm:1 | D |', rit: 0.07, p: { mel: 'mf (F#5:3 E5) | (D5:2 C#5:2) | (B4:2 A4:2) | F#4%:3 - | (G4:2 B4 D5) | (E5:2 A4:2) | (A4 B4 F#4 E4) | D4%:3 - |', cel: 'mp F#6:3 E6 | D6:2 C#6:2 | B5:2 A5:2 | F#5:4 | G5:2 B5 D6 | E6:2 A5:2 | A5 B5 F#5 E5 | D5:4 |', koto: '@walk', pad: '@pad', bow: '@pad p', bass: '@b_step', shami: '@bon', stoneB: 'x...,...o...,...', soft: 'x.......o...o...', suzu: 'o...x...o...x...', brush: '..o...o...o...o.' } },
  CQ: { ch: QD, p: { stone: three.stone, water: three.water, lamp: three.lamp, shami: '@bon', koto: '@walk p', pad: '@pad', bow: '@pad p', bass: '@b_step', stoneB: 'x...,...o...,...', soft: 'x.......o...o...', waterD: '....o... / ........ / ......o. / ........', suzu: 'o...x...o...x...', brush: '..o...o...o...o.' } },
  CC: { ch: 'G9 | DF | Et | Bm | G9 | Gm | D | D9 |', tempo: 0.94, rit: 0.12, p: { box: 'mp D5 A5 B5:2 | D6 A5 F#5:2 | G5 B5 E6:2 | D6:2 B5:2 | D5 A5 B5:2 | D6:3 E6 | D6:4 | -:4 |', mel: 'mp (B4:2 D5:2) | (F#5:3 E5) | (D5:2 B4:2) | F#4%:3 - | (B4:2 A4:2) | (Bb4:2 G4:2) | F#4%:3 - | -:4 |', koto: '@walk p', pad: '@pad', bow: '@pad p', bass: '@b_long' } },
} };
