/**
 * THE LONG WAY ROUND: the music of the six detours (docs/EXPANSION.md). Each has the key and the players of its act, and one idea of its own that comes from its puzzle:
 *   quarry     (a1d, stone.ts)  a phrase of five notes, and the fourth is missing until the loose line lies in a sign
 *   bamboo     (a2d, river.ts)  a tune that hides: it calls and stops in the middle
 *   lostfound  (a3c)            a clockwork waltz; the cat plays whatever she has counted it as: brushes, one long note, plucked, glass
 *   nighttrain (a3d)            the tune is a shiritori: every bar begins with the note on which the last one ended. The engine hums the leading note all evening
 *   weather    (a2e)            drops on a roof, thunder in the bass; when the weather house is right again the same drops come down in A, the key of the next act
 *   teahouse   (a4d)            one tune with four tails: ます plays it, ました only its end, ません holds one note, ましょう is two voices
 */
import type { Section, Theme } from '../orchestra.ts';
import { lantern, market } from './lantern.ts';
import { theatre } from './river.ts';
import { summit } from './summit.ts';

// ---- lostfound: a clockwork waltz ----
const drawers: Record<string, Section> = {
  P1: { ch: 'Fm | Fm | Bm | AC | Bm | Es | Cs | Fm | Fm | Fm | Bm | AC | Bm | AC | Cs | Fm |', rit: 0.03, p: {
    solo: "mf F#4' A4' C#5' | F#5:2 E5' | D5' B4' D5' | C#5:2 - | B4' D5' F#5' | A5:2 F#5' | F5' G#5' B5' | A5:2 - | F#4' A4' C#5' | F#5:2 A5' | B5' F#5' D5' | E5:2 - | D5' F#5' B5' | A5:2 E5' | G#5' F5' C#5' | F#5:2 - |",
    cat: "mf -:3 | -:1 F#3' C#3' | -:3 | -:1 A2' C#3' | -:3 | -:1 D3' B2' | -:3 | -:1 F#2' C#3' | -:3 | -:1 F#3' C#3' | -:3 | -:1 A2' C#3' | -:3 | -:1 A2' E3' | -:3 | F#2' - F#2' |", mel: 'mp -:3 | (C#5:2 A4) | B4%:3 | (A4:2 E4) | (F#4:2 B4) | D5%:3 | (C#5:2 G#4) | A4%:2 - | -:3 | (C#5:2 F#4) | (B4:2 F#4) | (A4:2 C#5) | D5%:3 | (C#5:2 A4) | (G#4:2 F4) | F#4%:2 - |',
    flat: 'x.oxo. / x.oooo', long: 'mf F#3:3 | -:3 | D3:3 | -:3 | B2:3 | -:3 | C#3:3 | F#3:3 | -:3 | F#3:3 | -:3 | A2:3 | D3:3 | -:3 | C#3:3 | F#3:3 |', wings: "mp -:3 | -:1 A5':.5 C#6':.5 F#6' | -:3 | -:1 E5':.5 A5':.5 C#6' | -:3 | -:1 F#5':.5 A5':.5 D6' | -:3 | -:1 F#5':.5 A5':.5 C#6' | -:3 | -:1 F#5':.5 A5':.5 C#6' | -:3 | -:1 E5':.5 A5':.5 C#6' | -:3 | -:1 A5':.5 C#6':.5 E6' | -:3 | -:3 |",
    cup: 'mp C#6:3 | -:3 | B5:3 | -:3 | D6:3 | -:3 | G#5:3 | A5:3 | C#6:3 | -:3 | B5:3 | -:3 | D6:3 | C#6:3 | G#5:3 | F#5:3 |', pad: '@pad p', koto: '@waltz', bass: '@b_w', tick: 'x.,.,. / o.,.,.', suzu: 'o..... / ......', tin: "=p -:3 | -:3 | -:3 | E6:3 | -:3 | -:3 | -:3 | A5:3 | -:3 | -:3 | -:3 | E6:3 | -:3 | -:3 | -:3 | F#5:3 |" } },
  // the shelves go back for a long way, and it gets warmer there
  P2: { ch: 'D | D | AC | AC | Bm | Bm | Cs | Cs | D | D | AC | Fm | Bm | Es | Cs | Cs |', rit: 0.06, p: {
    solo: "mf F#5:2 A5' | D6:2 A5' | E5:2 A5' | C#6:2 A5' | D5:2 F#5' | B5:2 F#5' | F5:2 G#5' | C#6:2 - | D6:2 C#6' | A5:2 F#5' | C#6:2 B5' | A5:2 F#5' | B5' A5' F#5' | E5' F#5' A5' | G#5:2 F5' | C#5:2 - |",
    cat: "mf -:1 D3' A2' | -:3 | -:1 C#3' A2' | -:3 | -:1 B2' F#3' | -:3 | -:1 C#3' G#2' | -:3 | -:1 D3' A2' | -:3 | -:1 C#3' A2' | -:1 F#2' C#3' | -:1 B2' F#3' | -:1 E2' B2' | C#3' G#2' F3' | C#3:2 - |", mel: 'mp (A4:2 D5) | F#4%:3 | (A4:2 C#5) | E4%:3 | (F#4:2 B4) | D5%:3 | (G#4:2 B4) | F4%:2 - | (A4:2 D5) | (D5:2 A4) | (A4:2 E4) | (C#5:2 A4) | (D5:2 B4) | (A4:2 B4) | G#4%:3 | F4%:2 - |',
    flat: 'x.oxo. / x.oooo', long: 'mf D3:3 | D3:3 | C#3:3 | -:3 | B2:3 | B2:3 | C#3:3 | -:3 | D3:3 | -:3 | C#3:3 | F#3:3 | B2:3 | E3:3 | C#3:3 | -:3 |', wings: "mp -:3 | -:1 F#5':.5 A5':.5 D6' | -:3 | -:1 E5':.5 A5':.5 C#6' | -:3 | -:1 D5':.5 F#5':.5 B5' | -:3 | -:1 F5':.5 G#5':.5 C#6' | -:3 | -:1 F#5':.5 A5':.5 D6' | -:3 | -:1 A5':.5 C#6':.5 F#6' | -:3 | -:3 | -:3 | -:1 G#5':.5 B5':.5 C#6' |",
    cup: 'mp A5:3 | -:3 | C#6:3 | -:3 | B5:3 | -:3 | G#5:3 | -:3 | A5:3 | -:3 | E6:3 | C#6:3 | D6:3 | B5:3 | G#5:3 | -:3 |', pad: '@pad', koto: '@waltz', bass: '@b_w', tick: 'x.,.,. / o.,.,.', suzu: 'o..... / ..o...', brush: '..o.o.' } },
  // the stamp comes down: one, and one, and one
  P3: { ch: 'Fm | Cs | Fm | B7 | D | AC | Bm | Cs |', rit: 0.08, p: {
    solo: "mf C#6' - C#6' | B5' G#5' F5' | A5' - A5' | F#5:2 D#5' | F#5' A5' D6' | C#6:2 A5' | B5' - F#5' | G#5:2 - |", cat: "mf -:1 F#3' - | -:1 C#3' - | -:1 F#3' - | -:1 B2' - | -:1 D3' - | -:1 C#3' - | -:1 B2' - | C#3' C#3' C#3' |", mel: 'mp (A4:2 C#5) | (G#4:2 B4) | (F#4:2 A4) | B4%:3 | (A4:2 F#4) | (E4:2 A4) | (F#4:2 D5) | F4%:2 - |',
    flat: 'x.oxo. / x.oooo', long: 'mf F#3:3 | C#3:3 | F#3:3 | B2:3 | D3:3 | C#3:3 | B2:3 | C#3:3 |', wings: "mp -:1 A5':.5 C#6':.5 F#6' | -:3 | -:1 A5':.5 C#6':.5 F#6' | -:3 | -:1 A5':.5 D6':.5 F#6' | -:3 | -:1 F#5':.5 B5':.5 D6' | -:3 |", cup: 'mp C#6:3 | B5:3 | A5:3 | F#5:3 | A5:3 | C#6:3 | D6:3 | G#5:3 |', pad: '@pad p', koto: '@waltz', bass: '@b_w', tick: 'x.x.x. / o.o.o.', taiko: 'x..... / o.....' } },
  // the drawers at the very back: something lies there that nobody has ever asked for. The clock counts only every other time
  P4: { ch: 'Bm | Bm | Fm | Fm | D | D | AC | AC | Bm | Es | Fm | D | Bm | Dm | Cs | Cs |', tempo: 0.94, rit: 0.08, p: {
    solo: "mp F#5:2 D5 | B4:3 | A5:2 F#5 | C#5:3 | D5' F#5' A5' | D6:2 - | E5' A5' C#6' | E6:2 - | D6:2 B5 | B5:2 A5 | A5:2 F#5 | F#5:2 D5 | B4' D5' F#5' | A5:2 F5 | G#5:2 F5 | C#5:2 - |",
    cat: "mf -:3 | -:1 B2' F#3' | -:3 | -:1 F#3' C#3' | -:3 | -:1 D3' A2' | -:3 | -:1 C#3' A2' | -:3 | -:1 E3' B2' | -:3 | -:1 D3' A2' | -:3 | -:1 D3' F3' | -:3 | C#3' - C#3' |", mel: 'mp (D4:2 F#4) | B4%:3 | (C#5:2 A4) | F#4%:3 | (A4:2 D5) | F#4%:3 | (A4:2 E4) | C#5%:3 | (F#4:2 B4) | (A4:2 B4) | (C#5:2 A4) | A4%:3 | (B4:2 F#4) | (A4:2 F4) | (G#4:2 B4) | G#4%:2 - |',
    flat: 'x.oxo. / x.oooo', long: 'mf B2:3 | -:3 | F#3:3 | -:3 | D3:3 | -:3 | C#3:3 | -:3 | B2:3 | E3:3 | F#3:3 | D3:3 | B2:3 | D3:3 | C#3:3 | -:3 |', wings: "mp -:3 | -:1 F#5':.5 B5':.5 D6' | -:3 | -:1 F#5':.5 A5':.5 C#6' | -:3 | -:1 F#5':.5 A5':.5 D6' | -:3 | -:1 E5':.5 A5':.5 C#6' | -:3 | -:3 | -:3 | -:1 F#5':.5 A5':.5 D6' | -:3 | -:1 F5':.5 A5':.5 D6' | -:3 | -:1 G#5':.5 B5':.5 C#6' |",
    cup: 'mp D6:3 | -:3 | C#6:3 | -:3 | A5:3 | -:3 | E6:3 | -:3 | B5:3 | -:3 | A5:3 | F#5:3 | D6:3 | A5:3 | G#5:3 | -:3 |', pad: '@pad', koto: '@waltz p', bass: '@b_w', tick: 'x..,.. / o..,..', suzu: 'o..... / ......' } },
};
// before the stove burns: the drawers tick, and a note falls now and then
drawers.PC = { ch: 'Fm | Fm | Bm | AC | Bm | Es | Cs | Fm |', tempo: 0.9, p: { solo: "mp F#4 -:2 | -:2 C#5 | - D5 - | -:3 | -:2 F#5 | - E5 - | F5 -:2 | -:2 C#5 |", tick: 'X.o.o. / x.o.o.' } };
// the umbrellas have flown: the ticking and one note
drawers.PE = { ch: 'Fm | Fm | Fm | Fm | Fm | Fm | Fm | Fm |', tempo: 0.9, p: { solo: 'mp C#5:3 | -:3 | -:3 | -:3 | C#5:3 | -:3 | -:3 | -:3 |', tick: 'x.o.o. / o.o.o.' } };
export const lostfound: Theme = { ...market, act: 'lantern', gain: -1.6, bpm: 124, space: 'room', key: 'F# minor', form: 'P1 P2 P4 P1 P3 P2 P4 P3', mood: 'waltz', moods: { cold: 'PC', empty: 'PE' }, sec: { ...market.sec, ...drawers }, parts: { ...market.parts,
  solo: { in: 'celesta', lay: 0, vol: -1.5, pan: 0.05, send: -9 }, cat: { in: 'bass', lay: 2, vol: -2, pan: -0.25, send: -14 }, bass: { ...market.parts.bass, lay: 4 }, tick: { in: 'drum:block', lay: 1, vol: -17, pan: 0.4, send: -14 },
  flat: { in: 'drum:brush', lay: 1, vol: -5, pan: -0.2, send: -14, tag: 'flat' }, long: { in: 'bow', lay: 1, vol: -5, pan: -0.15, send: -9, swell: 0.3, bright: 0.6, tag: 'long' }, wings: { in: 'koto', lay: 1, vol: -4, pan: 0.25, send: -8, tag: 'wings' }, cup: { in: 'jar', lay: 1, vol: -3, pan: 0.2, send: -5, tag: 'cup' } } };

// ---- nighttrain: every bar takes the last note of the bar before by the hand ----
const wheels = { wheel: 'x.o.....x.o.....', rail: 'o.,.....o.,.....', steam: '........x.......' };
const cars: Record<string, Section> = {
  N1: { ch: 'A | Fm | Bm | Es | AC | D | Bm | E |', p: {
    solo: 'mf A4 C#5:.5 C#5:.5 E5:2 | E5 F#5:.5 E5:.5 C#5:2 | C#5 B4:.5 C#5:.5 F#5:2 | F#5 E5:.5 F#5:.5 B5:2 | B5 A5:.5 B5:.5 E5:2 | E5 F#5:.5 A5:.5 C#6:2 | C#6 B5:.5 A5:.5 F#5:2 | F#5 E5:.5 F#5:.5 G#5:2 |', box: 'mf A4 C#5:.5 C#5:.5 E5:2 | E5 F#5:.5 E5:.5 C#5:2 | C#5 B4:.5 C#5:.5 F#5:2 | F#5 E5:.5 F#5:.5 B5:2 | B5 A5:.5 B5:.5 E5:2 | E5 F#5:.5 A5:.5 C#6:2 | C#6 B5:.5 A5:.5 F#5:2 | F#5 E5:.5 F#5:.5 G#5:2 |',
    mel: 'mp (C#5:3 B4) | A4%:3 - | (B4:3 D5) | A4%:3 - | (E4:2 A4:2) | (F#4:2 A4:2) | (D5:2 B4:2) | B4%:3 - |', hum: 'p G#3:4 | -:4 | -:4 | -:4 | G#3:4 | -:4 | -:4 | G#3:4 |', tuba: "mf A2:.75 -:1.25 E3:.75 -:1.25 | F#2:.75 -:1.25 C#3:.75 -:1.25 | B2:.75 -:1.25 F#3:.75 -:1.25 | E2:.75 -:1.25 B2:.75 -:1.25 | C#3:.75 -:1.25 A2:.75 -:1.25 | D3:.75 -:1.25 A2:.75 -:1.25 | B2:.75 -:1.25 F#3:.75 -:1.25 | E2:.75 -:1.25 E3:.75 -:1.25 |",
    bue: "p -:4 | -:4 | -:4 | -:3 (E6:.5 F#6:.5) | -:4 | -:4 | -:4 | -:2 (B5:.25 B5:.25 D6:.5) E6' |", tin: '=p -:1 E6:1 -:1 E6:1 | -:1 C#6:1 -:1 C#6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 | -:1 E6:1 -:1 E6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 |',
    pad: '@pad', koto: '@pah', bass: '@b_oom', heart: 'x.......x.......', block: '....o.......o...', hat: '..o...o...o...o.', ...wheels } },
  N2: { ch: 'D | Dm | AC | Fm | Bm | B7 | Es | E |', p: {
    solo: 'mf A5:1.5 F#5:.5 D5:2 | D5:1.5 F5:.5 A5:2 | A5:1.5 E5:.5 C#5:2 | C#5:1.5 E5:.5 F#5:2 | F#5:1.5 D5:.5 B4:2 | B4:1.5 D#5:.5 F#5:2 | F#5:1.5 A5:.5 B5:2 | B5 G#5 E5 G#5 |', box: 'mf A5:1.5 F#5:.5 D5:2 | D5:1.5 F5:.5 A5:2 | A5:1.5 E5:.5 C#5:2 | C#5:1.5 E5:.5 F#5:2 | F#5:1.5 D5:.5 B4:2 | B4:1.5 D#5:.5 F#5:2 | F#5:1.5 A5:.5 B5:2 | B5 G#5 E5 G#5 |',
    mel: 'mp (F#4:2 A4:2) | (B4:2 A4:2) | (E4:2 A4:2) | (A4:3 C#5) | (D5:3 B4) | (A4:2 B4:2) | (A4:2 D5:2) | B4%:3 - |', hum: 'p -:4 | -:4 | G#3:4 | -:4 | -:4 | -:4 | -:4 | G#3:4 |', tuba: 'mf D3:.75 -:1.25 A2:.75 -:1.25 | D3:.75 -:1.25 F3:.75 -:1.25 | C#3:.75 -:1.25 A2:.75 -:1.25 | F#2:.75 -:1.25 C#3:.75 -:1.25 | B2:.75 -:1.25 F#3:.75 -:1.25 | B2:.75 -:1.25 D#3:.75 -:1.25 | E2:.75 -:1.25 B2:.75 -:1.25 | E3:.75 -:.25 D3:.75 -:.25 C#3:.75 -:.25 B2:.75 -:.25 |',
    bue: "p -:4 | -:4 | -:4 | -:2 (F#5:.25 F#5:.25 A5:.5) C#6' | -:4 | -:4 | -:4 | -:4 |", tin: '=p -:1 F#6:1 -:1 F#6:1 | -:1 F6:1 -:1 F6:1 | -:1 E6:1 -:1 E6:1 | -:1 C#6:1 -:1 C#6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 | -:1 E6:1 -:1 E6:1 |', pad: '@pad', koto: '@pah', bass: '@b_oom', heart: 'x.......x....... / x.......x.x.....', block: '....o.......o...', hat: '..o...o...o...o.', ...wheels } },
  // the car with the record: somebody has put on the slow side
  N3: { ch: 'A | Cs | Fm | AC | D | Dm | AC:2 Fm:2 | Bm:2 Es:2 |', tempo: 0.92, rit: 0.06, p: {
    solo: 'mp C#5:2 E5 A5 | G#5:3 F5 | F#5:2 C#5 A4 | E5:3 - | F#5:2 A5 D6 | A5:2 F5 D5 | E5 C#5 A4 C#5 | D5 B4 E5:2 |', box: 'mp C#5:2 E5 A5 | G#5:3 F5 | F#5:2 C#5 A4 | E5:3 - | F#5:2 A5 D6 | A5:2 F5 D5 | E5 C#5 A4 C#5 | D5 B4 E5:2 |', mel: 'p -:4 | (B4:2 G#4:2) | A4%:3 - | (C#5:2 A4:2) | (A4:3 F#4) | (F4:2 A4:2) | -:4 | (F#4:2 A4:2) |',
    hum: 'p G#3:4 | -:4 | -:4 | G#3:4 | -:4 | -:4 | -:4 | -:4 |', pad: '@pad', koto: '@lace', bass: '@b_long', heart: 'x............... / ........x.......', hat: '....,.......,...', wheel: wheels.wheel, rail: wheels.rail, steam: wheels.steam } },
  // the viaduct
  N4: { ch: 'D | Es | AC | Fm | D | E | A | A |', p: {
    solo: 'f F#5:1.5 F#5:.5 A5 D6 | D6:1.5 B5:.5 A5 F#5 | E5:1.5 E5:.5 A5 C#6 | C#6:3 A5 | A5:1.5 A5:.5 F#5 D6 | E6:1.5 D6:.5 B5 G#5 | A5:4 | - E5 F#5 G#5 |', box: 'f F#5:1.5 F#5:.5 A5 D6 | D6:1.5 B5:.5 A5 F#5 | E5:1.5 E5:.5 A5 C#6 | C#6:3 A5 | A5:1.5 A5:.5 F#5 D6 | E6:1.5 D6:.5 B5 G#5 | A5:4 | - E5 F#5 G#5 |',
    mel: 'mf (D5:2 A4:2) | (A4:2 D5:2) | (C#5:2 E5:2) | A4%:3 - | (D5:2 F#5:2) | (E5:2 B4:2) | C#5%:3 - | -:4 |', bow: '@pad', tuba: 'mf D3:.75 -:1.25 A2:.75 -:1.25 | E2:.75 -:1.25 B2:.75 -:1.25 | C#3:.75 -:1.25 A2:.75 -:1.25 | F#2:.75 -:1.25 C#3:.75 -:1.25 | D3:.75 -:1.25 A2:.75 -:1.25 | E2:.75 -:1.25 E3:.75 -:1.25 | A2:.75 -:1.25 E3:.75 -:1.25 | A2:.75 -:3.25 |',
    bue: "mp -:4 | -:4 | -:4 | -:2 (A5:.25 A5:.25 C#6:.5) E6' | -:4 | -:4 | -:2 (A5:.25 A5:.25 C#6:.5) E6' | -:4 |", tin: '=p -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 | -:1 E6:1 -:1 E6:1 | -:1 C#6:1 -:1 C#6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 | -:1 E6:1 -:1 E6:1 | -:4 |', pad: '@pad', koto: '@pah', bass: '@b_gear', heart: 'x.......x.x.....', block: '....o.......o...', hat: '..o...o...o...o.', ...wheels } },
  // the mail car: letters, and somebody who sorts them while it runs
  N5: { ch: 'Fm | D | AC | Bm | Dm | AC | Es | E |', p: {
    solo: 'mf E5 C#5:.5 E5:.5 F#5:2 | F#5 A5:.5 F#5:.5 D5:2 | D5 C#5:.5 D5:.5 E5:2 | E5 D5:.5 E5:.5 B5:2 | B5 A5:.5 F5:.5 D5:2 | D5 E5:.5 C#5:.5 A5:2 | A5 F#5:.5 A5:.5 B5:2 | B5 E5:.5 F#5:.5 G#5:2 |', box: 'mf E5 C#5:.5 E5:.5 F#5:2 | F#5 A5:.5 F#5:.5 D5:2 | D5 C#5:.5 D5:.5 E5:2 | E5 D5:.5 E5:.5 B5:2 | B5 A5:.5 F5:.5 D5:2 | D5 E5:.5 C#5:.5 A5:2 | A5 F#5:.5 A5:.5 B5:2 | B5 E5:.5 F#5:.5 G#5:2 |', mel: 'mp (A4:3 C#5) | (A4:2 F#4:2) | (E4:2 A4:2) | (D5:2 F#4:2) | (F4:2 A4:2) | (E4:2 C#5:2) | (B4:2 D5:2) | B4%:3 - |', hum: 'p -:4 | -:4 | G#3:4 | -:4 | -:4 | -:4 | -:4 | G#3:4 |',
    tuba: 'mf F#2:.75 -:1.25 C#3:.75 -:1.25 | D3:.75 -:1.25 A2:.75 -:1.25 | C#3:.75 -:1.25 A2:.75 -:1.25 | B2:.75 -:1.25 F#3:.75 -:1.25 | D3:.75 -:1.25 F3:.75 -:1.25 | C#3:.75 -:1.25 A2:.75 -:1.25 | E2:.75 -:1.25 B2:.75 -:1.25 | E2:.75 -:1.25 E3:.75 -:1.25 |', bue: "p -:4 | -:4 | -:4 | -:2 (F#5:.25 F#5:.25 A5:.5) B5' | -:4 | -:4 | -:4 | -:4 |", tin: '=p -:1 C#6:1 -:1 C#6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 F6:1 -:1 F6:1 | -:1 E6:1 -:1 E6:1 | -:1 F#6:1 -:1 F#6:1 | -:1 E6:1 -:1 E6:1 |',
    pad: '@pad', koto: '@pah', bass: '@b_oom', heart: 'x.......x.......', block: '....o.......o...', hat: '..o...o...o...o.', ...wheels } },
};
// It has no last car any more: the tune is its own second and third voice, one car behind the other, and its last note leads into its first. For as long as somebody looks
{ const t = cars.N1.p.solo.replace(/^mf /, '').split('|').slice(0, 8).map((x) => x.trim()), round = (by: number, oct: number, how: string): string => `${how} ` + t.map((_, i) => t[(i + 8 - by) % 8].replace(/([A-G]#?)(\d)/g, (_x, n: string, o: string) => n + (+o + oct))).join(' | ') + ' |';
  cars.NR = { ch: 'A5 | FG | A5 | FG | A5 | D | D | E |', tempo: 0.96, p: { solo: round(0, 0, 'mf'), box: round(0, 0, 'mf'), ring: round(1, 1, 'mp'), ring2: round(2, -1, 'mp'), pad: '@pad', bow: '@pad p', bass: '@b_long', suzu: 'o.......o.......', heart: 'x...............', hat: '..o.......o.....' } }; }
export const nighttrain: Theme = { ...lantern, act: 'lantern', gain: -2.4, bpm: 120, swing: 0, human: 0.7, key: 'A major, with its leading note', form: 'N1 N2 N4 N3 N5 N1 N4 N2 N5', mood: 'wait', moods: { ring: 'NR' }, sec: { ...lantern.sec, ...cars }, parts: { ...lantern.parts,
  hum: { in: 'sho', lay: 1, vol: -13, pan: -0.3, send: -7, swell: 1.6, bright: 0.3, tag: 'wait' }, steam: { in: 'drum:brush', lay: 1, vol: -14, pan: 0.35, send: -8, tag: 'wait' }, wheel: { in: 'drum:taikoSoft', lay: 0, vol: -11, send: -15, tag: 'ride' }, rail: { in: 'drum:rim', lay: 0, vol: -18, pan: 0.25, send: -12, tag: 'ride' },
  ring: { in: 'celesta', lay: 1, vol: -6, pan: 0.45, send: -4 }, ring2: { in: 'finger', lay: 1, vol: -4, pan: -0.45, send: -7 }, heart: { in: 'drum:taikoSoft', lay: 2, vol: -9, send: -16 }, tuba: { in: 'bow', lay: 5, vol: -8, pan: -0.3, send: -12, swell: 0.05, bright: 0.4 }, tin: { in: 'kane', lay: 5, vol: -15, pan: 0.4, send: -10, damp: 0.35 }, bue: { ...lantern.parts.bue, vol: -8 }, hat: { in: 'drum:brush', lay: 7, vol: -13, pan: 0.2, send: -16 }, bow: { ...lantern.parts.bow, vol: -13 } } };

// ---- weather: drops on a roof ----
const roof: Record<string, Section> = {
  D1: { ch: 'Em | Fl | Em | Fl | Am | Em | Fl | B |', p: {
    solo: "mf E5:.5 B4:.5 E5:.5 B4:.5 G5:2 | F5:.5 C5:.5 F5:.5 C5:.5 A5:2 | G5:.5 E5:.5 G5:.5 E5:.5 B5:2 | A5 F5 E5 C5 | C5:.5 A4:.5 C5:.5 A4:.5 E5:2 | B4:.5 G4:.5 B4:.5 G4:.5 E5:2 | F5 E5 C5 A4 | B4:3 - |", mel: 'mp (B4:3 G4) | (A4:3 C5) | B4%:3 - | (C5:2 A4:2) | (A4:3 E4) | (G4:3 B4) | (A4:2 C5:2) | (B4:2 D#5:2) |',
    storm: 'X............... / ..........,,ooox / X.......o....... / ................', drone: 'mp E3:4 | F3:4 | E3:4 | F3:4 | E3:4 | E3:4 | F3:4 | D#3:4 |', hi: "mp -:4 | -:3 A5':.5 F5':.5 | -:4 | -:4 | -:3 E5':.5 A5':.5 | -:3 G5':.5 B5':.5 | -:4 | -:2 F#5':.5 A5':.5 B5' |", pad: '@pad', koto: '@wave', bass: '@b_row4', drop: '..o...o...o..... / ....o.....o..o..', shime: '..,...,...,...,.' } },
  // the hat is off the house, and it rains into the parlour
  D3: { ch: 'E5 | E5 | Fl | Fl | Am | Em | B | B |', tempo: 0.94, p: {
    solo: 'mp -:2 E5:.5 B4:.5 E5 | -:4 | -:2 F5:.5 C5:.5 A5 | -:4 | -:2 E5:.5 C5:.5 A4 | -:2 E5:.5 B4:.5 G4 | F#4:.5 A4:.5 B4:2 - | -:4 |', mel: 'mp B4%:3 - | (E4:2 F#4:2) | A4%:3 - | (C5:2 B4:2) | (A4:3 E4) | (G4:3 E4) | F#4%:4 | -:4 |', drone: 'mp E3:4 | E3:4 | F3:4 | F3:4 | E3:4 | E3:4 | D#3:4 | B2:4 |', storm: '........,.,.o.ox / X............... / ................ / ......,...o.....', pad: '@pad', koto: '@wave p', bass: '@b_long', drop: '..o.......o..... / ....o........o..' } },
  // the wind goes round the house: the flute has the tune, and the drops answer
  D4: { ch: 'Am | Em | Am | Em | C | G | Fl | B |', p: {
    solo: "mp -:1 E5:.5 A4:.5 E5:.5 A4:.5 - | -:1 E5:.5 B4:.5 E5:.5 B4:.5 - | -:1 E5:.5 C5:.5 A4:.5 C5:.5 - | -:1 B4:.5 G4:.5 E4:2 | -:1 G4:.5 E5:.5 G4:.5 E5:.5 - | -:1 G4:.5 D5:.5 G4:.5 D5:.5 - | -:1 A4:.5 F5:.5 A4:.5 F5:.5 - | B4:.5 D#5:.5 F#5:2 - |", mel: 'mf (E5:3 C5) | (B4:3 G4) | (A4:2 C5:2) | B4%:3 - | (C5:3 E5) | (D5:3 B4) | (A4:2 C5:2) | (B4:2 A4 F#4) |',
    storm: 'X............... / ......,,..o..... / x........o...... / ..........,ooox.', drone: 'mp A3:4 | B3:4 | A3:4 | B3:4 | G3:4 | G3:4 | F3:4 | D#3:4 |', hi: "mp -:4 | -:4 | -:4 | -:2 B5':.5 G5':.5 E5' | -:4 | -:4 | -:4 | -:2 F#5':.5 A5':.5 B5' |", pad: '@pad', koto: '@wave p', bass: '@b_row4', drop: '..o.....o....... / ....o.......o..o', shime: '..,...,...,...,.' } },
  // the same drops, and the sun behind them
  D2: { ch: 'A | D | G | D | Em | G | A | A |', rit: 0.05, p: {
    solo: 'mf E5:.5 C#5:.5 E5:.5 C#5:.5 A5:2 | F#5:.5 D5:.5 F#5:.5 D5:.5 A5:2 | G5:.5 D5:.5 G5:.5 D5:.5 B5:2 | A5 F#5 E5 D5 | E5:.5 B4:.5 E5:.5 B4:.5 G5:2 | D5:.5 B4:.5 D5:.5 B4:.5 G5:2 | E5 C#5 B4 C#5 | A4:3 - |', mel: 'mf (C#5:3 A4) | (A4:3 D5) | (B4:3 D5) | F#4%:3 - | (B4:3 G4) | (B4:3 D5) | (C#5:2 E4:2) | E4%:3 - |',
    hi: "mp -:4 | -:3 A5':.5 D6':.5 | -:4 | -:3 F#5':.5 A5':.5 | -:4 | -:3 G5':.5 B5':.5 | -:4 | {A4..E6}:2 -:2 |", bue: "mp -:4 | -:4 | -:4 | -:2 (A5:.5 D6:.5) E6' | -:4 | -:4 | -:4 | -:1 (C#6:.5 E6:.5) A5' - |", pad: '@pad', koto: '@wave', bass: '@b_walk', drop: '..o............. / ....o...........', shime: '..o...o...o...o.', taiko: 'x.......,....... / x.......,...,...' } },
  // the whole valley dries: long notes first, and the drops fall off the eaves behind them
  D5: { ch: 'D | D | A | A | G | D | Em | A |', p: {
    solo: 'mf F#5:1.5 A5:.5 D6:2 | A5:.5 F#5:.5 A5:.5 F#5:.5 D5:2 | E5:1.5 A5:.5 C#6:2 | A5:.5 E5:.5 A5:.5 E5:.5 C#5:2 | B5:1.5 G5:.5 D5:2 | A5:1.5 F#5:.5 D5:2 | G5:.5 E5:.5 G5:.5 E5:.5 B4:2 | C#5 B4 A4:2 |', mel: 'mf (A4:2 F#4:2) | D5%:3 - | (C#5:2 E5:2) | A4%:3 - | (B4:3 G4) | (A4:3 F#4) | (G4:2 B4:2) | A4%:3 - |',
    hi: "mp -:4 | -:4 | -:4 | -:3 E5':.5 A5':.5 | -:4 | -:4 | -:3 G5':.5 B5':.5 | -:4 |", bue: "mp -:4 | -:4 | -:4 | -:2 (A5:.5 C#6:.5) E6' | -:4 | -:4 | -:4 | -:1 (E6:.5 C#6:.5) A5' - |", pad: '@pad', koto: '@wave', bass: '@b_walk', drop: '....o........... / ........o.......', shime: '..o...o...o...o.', taiko: 'x.......,....... / x.......,...,...' } },
  // … and for once there is nothing to do
  D6: { ch: 'A | A | D | D | Em | G | A | A |', tempo: 0.92, rit: 0.05, p: {
    solo: 'mp -:2 C#5:.5 E5:.5 A5 | -:4 | -:2 D5:.5 F#5:.5 A5 | -:4 | -:2 E5:.5 G5:.5 B5 | -:2 D5:.5 G5:.5 B5 | A5:.5 E5:.5 A5:.5 E5:.5 C#5:2 | -:4 |', mel: 'mp (E5:3 C#5) | A4%:3 - | (F#4:2 A4:2) | D5%:3 - | (B4:2 G4:2) | (B4:3 D5) | C#5%:3 - | -:2 (E4 A4) |', hi: "mp -:4 | -:2 A5':.5 E5':.5 C#5' | -:4 | -:2 A5':.5 F#5':.5 D5' | -:4 | -:4 | -:4 | -:4 |", pad: '@pad', koto: '@wave p', bass: '@b_long', drop: '..o............. / ..........o.....', shime: '....,.......,...' } },
};
export const weather: Theme = { ...theatre, act: 'river', gain: -3.7, bpm: 96, swing: 0.1, space: 'valley', key: 'E minor under a cloud, then A', form: 'D1 D4 D3 D2 D5', mood: 'storm', moods: { storm: 'D1 D4 D3', clear: 'D2 D5 D6' }, pats: { ...theatre.pats, b_row4: ['0 . . 1', '0 . 1 .'] }, sec: { ...theatre.sec, ...roof }, parts: { ...theatre.parts,
  solo: { in: 'koto', lay: 0, vol: -2, pan: 0.05, send: -7 }, storm: { in: 'drum:taiko', lay: 1, vol: -7, pan: -0.15, send: -4 }, drone: { in: 'bow', lay: 1, vol: -14, pan: 0.2, send: -6, swell: 1.4, bright: 0.25 }, drop: { ...theatre.parts.drop, lay: 1 } } };

// ---- teahouse: one tune, four tails ----
const kettle: Section['p'] = { pad: '@pad', koto: '@still', bass: '@b_oom4', moku: 'o.......o....... / o.......o...,...', shime: '....,.......,...' };
const TEA = 'D | Bm | Em | A | D | Bm | G:2 A:2 | D |', tea = 'mf A4 D5:.5 E5:.5 F#5:2 | E5 D5:.5 B4:.5 D5:2 | B4 E5:.5 F#5:.5 G5:2 | F#5 E5:.5 D5:.5 E5:2 | A4 D5:.5 E5:.5 F#5:2 | A5 F#5:.5 E5:.5 D5:2 | B4 D5 E5 C#5 | D5:3 - |';
const breakfast: Record<string, Section> = {
  T1: { ch: TEA, p: { solo: tea, mel: 'mp (F#4:3 A4) | (B4:2 F#4:2) | (G4:2 B4:2) | C#5%:3 - | (F#4:3 A4) | (F#4:2 B4:2) | (G4:2 E4:2) | F#4%:3 - |', hi: "mp -:4 | -:4 | -:4 | -:2 E5':.5 A5':.5 C#6' | -:4 | -:4 | -:4 | -:2 F#5':.5 A5':.5 D6' |", ...kettle } },
  T2: { ch: 'G | D | Em | Bm | G | D | Em:2 A:2 | D |', rit: 0.04, p: { solo: 'mf B5:1.5 A5:.5 F#5:2 | A5:1.5 F#5:.5 D5:2 | G5:1.5 F#5:.5 E5:2 | D5:3 - | B5:1.5 A5:.5 F#5:2 | A5:1.5 B5:.5 D6:2 | B5 G5 E5 C#5 | D5:3 - |', mel: 'mp (D5:3 B4) | (A4:3 F#4) | (B4:3 G4) | F#4%:3 - | (D5:3 B4) | (F#4:2 A4:2) | (G4:2 E4:2) | F#4%:3 - |', cel: 'p -:4 | -:4 | -:4 | -:2 F#5:.5 B5:.5 D6 | -:4 | -:4 | -:4 | -:2 A5:.5 D6:.5 F#6 |', ...kettle } },
  // the third cup, and nobody has looked at the clock
  T3: { ch: 'Em | A | D | Bm | Em | A | D | D |', p: { solo: 'mf G5:.5 F#5:.5 E5 B4:2 | C#5:.5 E5:.5 A5 E5:2 | F#5:.5 E5:.5 D5 A4:2 | B4:.5 D5:.5 F#5 D5:2 | G5:.5 F#5:.5 E5 G5:2 | A5:.5 G5:.5 E5 C#5:2 | D5:1.5 E5:.5 F#5 A4 | D5:3 - |', mel: 'mp (G4:3 B4) | (C#5:2 A4:2) | (A4:3 F#4) | F#4%:3 - | (B4:3 G4) | (E4:2 A4:2) | (F#4:2 A4:2) | F#4%:3 - |', cel: 'p -:4 | -:4 | -:4 | -:2 B5:.5 D6:.5 F#6 | -:4 | -:4 | -:4 | -:2 D6:.5 A5:.5 F#5 |', ...kettle } },
  // ました: it has been. Only the end is left of it, twice, the second time from far away
  TA: { ch: TEA, p: { solo: 'mf -:4 | -:4 | -:4 | F#5 E5:.5 D5:.5 E5:2 | -:4 | -:4 | B4 D5 E5 C#5 | D5:3 - |', echo: 'mp F#5 E5:.5 D5:.5 E5:2 | -:4 | -:4 | -:4 | F#5 E5:.5 D5:.5 E5:2 | -:4 | -:4 | -:4 |', mel: 'p -:4 | (B4:2 F#4:2) | -:4 | C#5%:3 - | -:4 | (F#4:2 B4:2) | -:4 | F#4%:3 - |', pad: '@pad p', bass: '@b_long', moku: 'o............... / ................' } },
  // ません: no. One note, and everybody waits whether it will move
  TN: { ch: TEA, p: { solo: 'mp A4:4 | -:4 | -:4 | -:4 | A4:4 | -:4 | -:4 | -:4 |', mel: 'mf A4%:4 | A4%:3 - | -:4 | -:4 | A4%:4 | A4%:3 - | -:4 | -:4 |', pad: '@pad p', bass: '@b_long', moku: '................ / ........o...o...' } },
  // ましょう: let us. Two voices
  TS: { ch: TEA, rit: 0.04, p: { solo: tea, two: 'mf F#4 A4:.5 B4:.5 D5:2 | B4 B4:.5 F#4:.5 B4:2 | G4 B4:.5 D5:.5 E5:2 | D5 C#5:.5 B4:.5 C#5:2 | F#4 A4:.5 B4:.5 D5:2 | F#5 D5:.5 B4:.5 B4:2 | G4 B4 C#5 A4 | A4:3 - |', bue: 'mf (A4 D5:.5 E5:.5) F#5:2 | (E5 D5:.5 B4:.5) D5:2 | (B4 E5:.5 F#5:.5) G5:2 | (F#5 E5:.5 D5:.5) E5:2 | (A4 D5:.5 E5:.5) F#5:2 | (A5 F#5:.5 E5:.5) D5:2 | (B4 D5 E5 C#5) | D5%:3 - |', mel: 'mf (F#4 A4:.5 B4:.5) D5:2 | (B4 B4:.5 F#4:.5) B4:2 | (G4 B4:.5 D5:.5) E5:2 | (D5 C#5:.5 B4:.5) C#5:2 | (F#4 A4:.5 B4:.5) D5:2 | (F#5 D5:.5 B4:.5) B4:2 | (G4 B4 C#5 A4) | A4%:3 - |', suzu: 'o.......o.......', ...kettle, taiko: 'x.......x....... / x.......x...x...' } },
};
export const teahouse: Theme = { ...summit, act: 'summit', gain: -2.5, bpm: 88, space: 'room', key: 'D major pentatonic', form: 'T1 T2 T3', mood: 'now', moods: { now: 'T1 T2 T3', done: 'TA', held: 'TN', both: 'TS T2 T3' }, pats: { ...summit.pats, b_oom4: ['0 . 1 .', '0 . 1 .', '0 . 1 0'] }, sec: { ...summit.sec, ...breakfast }, parts: { ...summit.parts,
  solo: { in: 'finger', lay: 0, vol: -1, pan: 0.05, send: -8 }, two: { in: 'koto', lay: 1, vol: -4, pan: -0.3, send: -8 }, bue: { in: 'bue', lay: 3, vol: -6, pan: 0.25, send: -8 }, bass: { ...summit.parts.bass, lay: 2 }, echo: { ...summit.parts.echo, lay: 1 }, taiko: { in: 'drum:taikoSoft', lay: 5, vol: -8, send: -14 } } };
