/**
 * THE WHITE WORLD. What is played while no word has come back: wind, one held breath of paper, and somebody who tries a few notes and waits.
 * A place stays white for many minutes, until its first word is found, so there is enough of it: three to four minutes for every act, in an order that is
 * drawn by lot (the `?` in front of the form, see orchestra.ts), and on a second visit to a section some notes stay away and others come as harmonics.
 * Players (lay 0, until 0): `void` the lonely one · `void2` answers · `far` a flute behind the hill · `vrin` a bowl · `vpad` the breath: only roots and fifths, no
 * third, because nothing here knows yet whether it is glad.
 */
import type { PartDef, Section } from '../orchestra.ts';

type White = { chords: Record<string, string>; sec: Record<string, Section>; parts: Record<string, PartDef> };
const only = (d: Omit<PartDef, 'lay' | 'until'>): PartDef => ({ ...d, lay: 0, until: 0 });
const pad = '@pad';

/** Act I: a koto on the mountain. D and A, and now and then somebody further up. */
export const stone: White = {
  chords: { Dv: 'D3 / D3 A3 D4 / D3 A3', Gv: 'G2 / G3 D4 G4 / G3 D4', Ev: 'E3 / E3 B3 E4 / E3 B3', Av: 'A2 / A3 E4 A4 / E3 A3' },
  parts: { void: only({ in: 'koto', vol: 0, pan: -0.1, send: -5 }), far: only({ in: 'shaku', vol: -6, pan: 0.35, send: -1 }), vrin: only({ in: 'rin', vol: -10, pan: 0.3, send: -4 }), vpad: only({ in: 'paper', vol: -8, send: -7, swell: 3.2 }) },
  sec: {
    V1: { tempo: 0.85, ch: 'Dv | Dv | Gv | Gv | Ev | Ev | Ev | Dv | Dv |', p: { vpad: pad, void: 'mp A4:2 -:2 | -:4 | B4 A4%:3 | -:4 | G4 E4%:3 | -:4 | -:4 | D4%:4 | -:4 |' } },
    V2: { tempo: 0.85, ch: 'Gv | Gv | Dv | Dv | Dv | Ev | Ev | Dv | Dv |', p: { vpad: pad, void: 'mp -:4 | D4 G4 A4%:2 | -:4 | -:2 B4:.5 A4:1.5 | -:4 | E4%:4 | -:4 | p [D3 A3]:4 | -:4 |' } },
    V3: { tempo: 0.85, ch: 'Dv | Gv | Gv | Ev | Ev | Ev | Av | Dv | Dv |', p: { vpad: pad, far: 'mp (A4:3 B4) | D5%:4 | -:4 | (B4:2 A4:2) | G4%:4 | -:4 | (E4:3 G4) | A4%:4 | -:4 |', void: 'mp -:4 | -:4 | -:1 D4 A4:2 | -:4 | -:4 | -:1 E4 B4:2 | -:4 | -:4 | -:1 D4 A3:2 |' } },
    V4: { tempo: 0.85, ch: 'Gv | Gv | Av | Av | Gv | Gv | Ev | Dv | Gv | Gv |', p: { vpad: pad, void: 'mp D4 E4 G4:2 | -:4 | A4:1.5 G4:.5 E4:2 | -:4 | G4 A4 B4:2 | -:2 D5*:2 | B4:1.5 A4:.5 G4:2 | -:4 | p [G3 D4]:4 | -:4 |', vrin: 'p -:4 | D5:4 | -:4 | -:4 | -:4 | -:4 | -:4 | A5:4 | -:4 | -:4 |' } },
    V5: { tempo: 0.85, ch: 'Dv | Gv | Gv | Ev | Ev | Ev | Dv | Dv |', p: { vpad: pad, void: 'mp A4*:2 D5*:2 | -:4 | -:4 | B4*:2 E5*:2 | -:4 | -:2 G4:2 | A4%:4 | -:4 |', far: 'mp -:4 | (D4:2 E4) - | G4%:3 - | -:4 | (E4:2 D4) - | B3%:3 - | -:4 | -:4 |' } },
    V6: { tempo: 0.85, ch: 'Dv | Dv | Dv | Dv | Ev | Ev | Gv | Gv | Dv | Dv |', p: { vpad: pad, void: 'mp D3 A3 D4:2 | -:2 E4 G4 | A4%:4 | -:4 | E3 B3 E4:2 | -:2 D4 E4 | G4%:4 | -:4 | D3 A3 E4:2 | -:4 |', vrin: 'p -:4 | -:4 | -:4 | B4:4 | -:4 | -:4 | -:4 | D5:4 | -:4 | -:4 |' } },
  },
};

/** Act II: a flute over dark water, and a string that is touched when it has gone past. */
export const river: White = {
  chords: { Ev: 'E3 / E3 B3 E4 / E3 B3', Gv: 'G2 / G3 D4 G4 / G3 D4', Av: 'A2 / A3 E4 A4 / A3 E4', Dv: 'D3 / D3 A3 D4 / D3 A3', Fv: 'F3 / F3 C4 F4 / F3 C4', Cv: 'C3 / C4 G4 C5 / G3 C4', Bv: 'B2 / B3 F#4 B4 / F#3 B3' },
  parts: { void: only({ in: 'shaku', vol: -3, pan: -0.1, send: -3 }), void2: only({ in: 'finger', vol: -2, pan: 0.2, send: -4 }), vrin: only({ in: 'jar', vol: -8, pan: 0.4, send: -3 }), vsh: only({ in: 'shami', vol: -5, pan: -0.25, send: -7 }), vpad: only({ in: 'paper', vol: -8, send: -7, swell: 2.8 }) },
  sec: {
    V1: { tempo: 0.86, ch: 'Ev | Ev | Gv | Gv | Dv | Ev | Ev | Ev |', p: { vpad: pad, void: 'mp (B4%:6) | -:6 | (D5:2 B4 A4%:3) | -:6 | -:6 | (G4:2 A4 E4%:3) | -:6 | -:6 |', void2: 'p -:6 | -:3 E4:3 | -:6 | -:2 A3 D4:3 | -:6 | -:6 | -:3 E3 B3:2 | -:6 |' } },
    V2: { tempo: 0.86, ch: 'Ev | Ev | Av | Av | Av | Fv | Fv | Ev |', p: { vpad: pad, void: 'mp -:6 | (E4:2 B4%:4) | -:6 | (A4:2 G4 E4%:3) | -:6 | -:6 | (F4:2 E4%:4) | -:6 |', void2: 'p E3 B3 E4:4 | -:6 | -:6 | -:6 | A3 E4 A4:4 | -:6 | -:6 | -:2 B3 E4:3 |' } },
    V3: { tempo: 0.86, ch: 'Ev | Ev | Gv | Gv | Av | Av | Dv | Ev | Ev |', p: { vpad: pad, void2: 'mp E4 G4 B4%:4 | -:6 | D5:2 B4%:4 | -:6 | A4 G4 E4%:4 | -:6 | -:3 B3 D4:2 | E4%:6 | -:6 |', vrin: 'p -:6 | -:4 B5:2 | -:6 | -:2 F#5:4 | -:6 | -:6 | A5:6 | -:6 | -:6 |', void: 'p -:6 | -:6 | -:6 | -:6 | -:6 | (B4%:6) | -:6 | -:6 | -:6 |' } },
    V4: { tempo: 0.86, ch: 'Ev | Ev | Ev | Cv | Cv | Gv | Gv | Av | Av | Ev | Ev |', p: { vpad: pad, void: 'mp (E5:4 D5:2) | B4%:6 | -:6 | -:6 | (A4:4 B4:2) | G4%:6 | -:6 | -:6 | (E4:3 G4 F#4:2) | E4%:6 | -:6 |', void2: 'p -:6 | -:6 | -:2 E4*:4 | -:6 | -:6 | -:6 | -:2 D4*:4 | -:6 | -:6 | -:6 | -:2 B3:4 |' } },
    V5: { tempo: 0.86, ch: 'Ev | Ev | Dv | Dv | Cv | Cv | Bv | Ev |', p: { vpad: pad, void2: 'mp E3 B3 E4 F#4 B4:2 | -:6 | D3 A3 D4 E4 A4:2 | -:6 | C4 G4 B4%:4 | -:6 | B3 F#4 A4%:4 | -:6 |', void: 'p -:6 | (B4:4 A4:2) | -:6 | (A4:4 G4:2) | -:6 | (G4:4 F#4:2) | -:6 | E4%:6 |' } },
  },
};
/** Before the show: somebody behind the curtain tunes a shamisen. Four beats. */
export const theatre: Record<string, Section> = {
  VT: { tempo: 0.8, ch: 'Ev | Ev | Ev | Gv | Gv | Gv | Fv | Ev |', p: { vpad: pad, void: 'mp (B4%:4) | -:4 | -:4 | (D5 B4 A4:2) | -:4 | -:4 | (F4 E4:3) | -:4 |', void2: 'p -:4 | -:2 E3 B3 | E4%:4 | -:4 | -:4 | -:2 G3 D4 | -:4 | -:1 B3 E4:2 |' } },
  VT2: { tempo: 0.8, ch: 'Ev | Ev | Ev | Ev | Bv | Bv | Av | Ev | Ev |', p: { vpad: pad, vsh: 'p B3:2 B3:2 | E4:3 - | -:4 | B3 E4 F#4:.5 E4:.5 D4 | B3:3 - | -:4 | A3:1.5 B3:.5 D4:2 | E4:4 | -:4 |', void: 'p -:4 | -:4 | (E5:2 D5:2) | -:4 | -:4 | (B4:2 A4:2) | -:4 | -:4 | -:4 |' } },
  VT3: { tempo: 0.8, ch: 'Ev | Ev | Gv | Gv | Av | Av | Fv | Bv | Ev |', p: { vpad: pad, void2: 'mp E4:.5 G4:.5 B4%:3 | -:4 | D5:.5 B4:.5 A4%:3 | -:4 | G4:.5 A4:.5 E4%:3 | -:4 | F4:.5 E4:.5 C4:3 | B3:4 | -:4 |', vsh: 'pp -:4 | -:4 | -:4 | -:2 G3 G3 | -:4 | -:4 | -:4 | -:4 | -:2 E3 B3 |' } },
  VT4: { tempo: 0.8, ch: 'Av | Av | Ev | Ev | Cv | Dv | Ev | Ev |', p: { vpad: pad, void: 'mp (E5 D5 A4:2) | -:4 | (B4:2 G4 E4) | -:4 | -:4 | (A4:3 B4) | E4%:4 | -:4 |', void2: 'p -:4 | -:1 A3 E4:2 | -:4 | -:1 B3 G4:2 | C4 G4:3 | -:4 | -:4 | -:2 E4*:2 |' } },
};
/** Thirteen beats. The sentence is there from the start, but only once in a while, and nobody knows yet that it is one. */
const RIFF = "D5' G4' D5' G4' D5' G4' D5' G4' G4' D5' A4' B4' G4' |";
export const garden: White = {
  chords: { Gw: 'G2 / G3 D4 G4 / G3 D4', Ew: 'E3 / E3 B3 E4 / E3 B3', Cw: 'C3 / C4 G4 C5 / G3 C4', Dw: 'D3 / D3 A3 D4 / D3 A3' },
  parts: { void: only({ in: 'finger', vol: -2, send: -7 }), far: only({ in: 'shaku', vol: -4, pan: 0.25, send: -3 }), vrin: only({ in: 'jar', vol: -9, pan: -0.35, send: -3 }), vpad: only({ in: 'paper', vol: -8, send: -7, swell: 2.8 }) },
  sec: {
    VG: { ch: 'Gw | Gw | Ew | Cw | Gw | Gw |', p: { vpad: pad, void: `p ${RIFF} -:13 | -:13 | -:13 | D5' G4' D5' G4' -:9 | -:13 |`, far: 'p -:13 | -:2 (B4:5 A4:4) -:2 | G4%:9 -:4 | -:13 | -:13 | -:2 (D5:4 B4:5) -:2 |' } },
    VG2: { ch: 'Gw | Gw | Ew | Ew | Dw | Gw |', p: { vpad: pad, void: `mp G4 B4 D5%:5 -:6 | -:13 | A4 B4 E5%:5 -:6 | -:13 | p ${RIFF} -:13 |`, far: 'p -:13 | -:3 (E5:4 D5:4) -:2 | -:13 | -:3 (B4:4 A4:4) -:2 | -:13 | -:3 G4%:8 -:2 |' } },
    VG3: { ch: 'Gw | Gw | Cw | Cw | Gw | Gw | Ew | Gw |', p: { vpad: pad, void: "mp D4 G4 B4%:4 -:7 | -:13 | C4 G4 D5%:4 -:7 | -:13 | B3 G4 D5%:4 -:7 | -:13 | p -:8 D5' G4' D5' G4' - | -:13 |", far: 'p -:13 | (B4:6 D5:3) -:4 | -:13 | (A4:6 G4:3) -:4 | -:13 | D4%:9 -:4 | -:13 | -:13 |', vrin: 'p -:13 | -:13 | -:13 | -:13 | -:13 | -:13 | -:13 | D5:13 |' } },
    VG4: { ch: 'Ew | Ew | Cw | Dw | Gw | Gw |', p: { vpad: pad, far: 'mp (E5:5 D5:4) -:4 | B4%:9 -:4 | -:13 | (A4:5 B4:4) -:4 | G4%:9 -:4 | -:13 |', vrin: 'p -:13 | -:6 B4:7 | -:13 | -:13 | -:6 D5:7 | -:13 |', void: "p -:13 | -:13 | C4 G4 E5%:4 -:7 | -:13 | -:13 | G4' D5' A4' B4' G4' -:8 |" } },
  },
};

/** Act III: a music box that somebody has not wound up properly, and lights far away. */
export const lantern: White = {
  chords: { Aw: 'A2 / A3 E4 A4 / A3 E4', Fw: 'F#2 / F#3 C#4 F#4 / F#3 C#4', Dw: 'D3 / D3 A3 D4 / D3 A3', Ew: 'E3 / E3 B3 E4 / E3 B3', Bw: 'B2 / B3 F#4 B4 / F#3 B3' },
  parts: { void: only({ in: 'box', vol: -3, pan: 0.05, send: -5 }), void2: only({ in: 'finger', vol: -2, pan: -0.25, send: -7 }), far: only({ in: 'shaku', vol: -6, pan: 0.3, send: -3 }), vpad: only({ in: 'warm', vol: -9, send: -7, swell: 2.6 }) },
  sec: {
    VL: { tempo: 0.8, rit: 0.25, ch: 'Aw | Dw | Dw | Dw | Bw | Bw | Ew | Ew | Aw |', p: { vpad: pad, void: 'mp C#5 E5:.5 A5:1.5 - | F#5:2 -:2 | -:4 | -:4 | D5 F#5:.5 B5:1.5 - | -:4 | E5:1.5 C#5:.5 B4:2 | -:4 | -:4 |' } },
    VM: { tempo: 0.72, rit: 0.3, ch: 'Aw | Aw | Fw | Fw | Fw | Dw | Dw | Aw |', p: { vpad: pad, void: 'mp C#6:.75 B5:.75 A5:2.5 | -:4 | -:4 | F#5:1.25 E5:.75 C#5:2 | -:4 | -:4 | A5%:4 | -:4 |', void2: 'p -:4 | -:2 A3 E4 | -:4 | -:4 | -:2 F#3 C#4 | -:4 | -:4 | -:2 A3:2 |' } },
    VN: { tempo: 0.78, rit: 0.2, ch: 'Aw | Aw | Fw | Fw | Dw | Dw | Ew | Ew |', p: { vpad: pad, void2: 'mp A3 E4 A4:2 | -:4 | F#3 C#4 E4:2 | -:4 | D4 A4 C#5:2 | -:4 | E3 B3 F#4:2 | -:2 E4:2 |', void: 'p -:4 | -:2 C#6 E6 | -:4 | -:2 A5 C#6 | -:4 | -:2 F#5 A5 | -:4 | -:4 |' } },
    VO: { tempo: 0.8, rit: 0.2, ch: 'Aw | Ew | Ew | Ew | Fw | Fw | Fw | Dw | Dw | Aw | Aw |', p: { vpad: pad, far: 'mp (E5:3 C#5) | B4%:4 | -:4 | -:4 | (A4:3 B4) | C#5%:4 | -:4 | -:4 | (F#4:2 E4:2) | A4%:4 | -:4 |', void: 'p -:4 | -:4 | -:2 E6 B5 | -:4 | -:4 | -:4 | -:2 C#6 A5 | -:4 | -:4 | -:4 | A5 C#6 E6:2 |' } },
    VP: { tempo: 0.76, rit: 0.25, ch: 'Aw | Aw | Fw | Fw | Dw | Ew | Ew | Aw |', p: { vpad: pad, void: 'mp A5:1.5 C#6:.5 B5:2 | -:4 | F#5:1.5 A5:.5 E5:2 | -:4 | D5:1.5 F#5:.5 C#6:2 | B5:4 | -:4 | -:4 |', void2: 'p A3:4 | -:2 E4:2 | F#3:4 | -:2 C#4:2 | D4:4 | E3:4 | -:2 B3:2 | -:4 |' } },
  },
};
/** The market square, before anybody comes. Three beats. */
export const market: Record<string, Section> = {
  VX: { tempo: 0.75, rit: 0.2, ch: 'Aw | Ew | Ew | Ew | Fw | Fw | Fw | Fw | Dw | Aw | Aw | Aw |', p: { vpad: pad, void: 'mp E5:2 C#5 | B4:3 | -:3 | -:3 | A4:2 C#5 | E5:3 | -:3 | -:3 | F#5:2 D5 | E5:3 | -:3 | -:3 |' } },
  VX2: { tempo: 0.75, rit: 0.2, ch: 'Aw | Aw | Aw | Aw | Ew | Ew | Ew | Ew | Dw | Aw | Aw | Aw |', p: { vpad: pad, far: 'mp (A4:2 B4) | C#5%:3 | -:3 | -:3 | (E5:2 C#5) | B4%:3 | -:3 | -:3 | (F#4:2 A4) | E4%:3 | -:3 | -:3 |', void: 'p -:3 | -:3 | - E6 C#6 | -:3 | -:3 | -:3 | - B5 G#5 | -:3 | -:3 | -:3 | - A5 C#6 | E6:3 |' } },
  VX3: { tempo: 0.75, rit: 0.2, ch: 'Aw | Aw | Aw | Aw | Fw | Fw | Fw | Fw | Dw | Ew | Ew | Aw |', p: { vpad: pad, void2: 'mp A3 E4 A4 | C#5:3 | -:3 | -:3 | F#3 C#4 E4 | A4:3 | -:3 | -:3 | D4 A4 F#5 | E5:3 | -:3 | -:3 |', void: 'p -:3 | -:3 | A5:2 E5 | -:3 | -:3 | -:3 | E5:2 C#5 | -:3 | -:3 | -:3 | B5:2 A5 | -:3 |' } },
  VX4: { tempo: 0.72, rit: 0.25, ch: 'Aw | Aw | Aw | Aw | Bw | Bw | Dw | Dw | Aw | Aw | Ew | Ew |', p: { vpad: pad, void: 'mp C#6:2 B5 | A5:3 | -:3 | -:3 | B5:2 A5 | F#5:3 | -:3 | -:3 | A5:2 E5 | C#5:3 | -:3 | -:3 |', void2: 'p A3:3 | -:3 | E4:3 | -:3 | B3:3 | -:3 | D4:3 | -:3 | A3:3 | -:3 | E3:3 | -:3 |' } },
};

/** Act IV: a flute alone with the sky, and the last lands on nothing: the bass stays on A. */
export const summit: White = {
  chords: { Aw: 'A2 / A3 E4 A4 / A3 E4', Dw: 'A2 / A3 D4 A4 / A3 D4', Bw: 'A2 / B3 F#4 B4 / B3 F#4', Ew: 'A2 / B3 E4 B4 / B3 E4' },
  parts: { void: only({ in: 'shaku', vol: -2.5, pan: 0.05, send: -1 }), void2: only({ in: 'koto', vol: -3, pan: -0.25, send: -3 }), vrin: only({ in: 'rin', vol: -10, pan: 0.3, send: -3 }), vpad: only({ in: 'paper', vol: -8, send: -5, swell: 3.4 }) },
  sec: {
    VU: { tempo: 0.85, ch: 'Aw | Aw | Aw | Ew | Ew | Dw | Ew | Aw | Aw |', p: { vpad: pad, void: 'mp (A4 E5%:3) | -:4 | -:4 | (D5:1.5 E5:.5 B4%:2) | -:4 | -:4 | (E4:2 A4%:2) | -:4 | -:4 |' } },
    VW: { tempo: 0.85, ch: 'Bw | Bw | Bw | Ew | Dw | Dw | Dw | Aw |', p: { vpad: pad, void: 'mp (B4 F#5%:3) | -:4 | -:4 | (E5:2 D5 B4) | A4%:4 | -:4 | -:4 | -:4 |', void2: 'p -:4 | -:4 | -:1 F#4 B4*:2 | -:4 | -:4 | -:4 | -:1 D4 A4*:2 | -:4 |' } },
    VS: { tempo: 0.85, ch: 'Aw | Aw | Dw | Dw | Dw | Ew | Ew | Dw | Aw |', p: { vpad: pad, void2: 'mp A3 E4 A4*:2 | -:4 | D4 F#4 B4*:2 | -:4 | -:4 | E4 B4 E5*:2 | -:4 | D4 A4:3 | -:4 |', vrin: 'p -:4 | E5:4 | -:4 | -:4 | A5:4 | -:4 | -:4 | -:4 | D5:4 |' } },
    VT: { tempo: 0.85, ch: 'Dw | Bw | Bw | Bw | Aw | Dw | Dw | Dw | Ew | Aw |', p: { vpad: pad, void: 'mp (F#4:2 A4:2) | B4%:4 | -:4 | -:4 | (A4 B4 E5:2) | D5%:4 | -:4 | -:4 | (B4:2 A4:2) | E4%:4 |', void2: 'p -:4 | -:4 | -:1 F#4 B4 D5 | -:4 | -:4 | -:4 | -:1 A4 D5 E5 | -:4 | -:4 | -:2 A3 E4 |' } },
    VV: { tempo: 0.85, ch: 'Dw | Dw | Aw | Aw | Bw | Dw | Ew | Ew | Aw |', p: { vpad: pad, vrin: 'p D5:4 | -:4 | -:4 | A5:4 | -:4 | -:4 | E5:4 | -:4 | -:4 |', void: 'mp -:4 | (D4:3 E4) | A4%:4 | -:4 | (B4:3 A4) | F#4%:4 | -:4 | (E4:3 D4) | E4%:4 |' } },
  },
};
/** Under the tree. Three beats, and the three notes. */
export const tree: Record<string, Section> = {
  VZ: { ch: 'Dw | Dw | Dw | Dw | Dw | Bw | Bw | Ew | Ew | Aw |', p: { vpad: pad, void: 'mp (D4 A4 B4) | -:3 | -:3 | -:3 | (D4 A4 B4) | F#4%:3 | -:3 | -:3 | -:3 | -:3 |' } },
  VZ2: { ch: 'Dw | Dw | Dw | Ew | Ew | Ew | Bw | Bw | Aw | Aw |', p: { vpad: pad, void2: 'p D4 A4 B4 | -:3 | -:3 | E4 B4 D5 | -:3 | -:3 | F#4:2 A4 | -:3 | E4:3 | -:3 |', vrin: 'p -:3 | -:3 | A5:3 | -:3 | -:3 | -:3 | -:3 | D5:3 | -:3 | -:3 |' } },
  VZ3: { ch: 'Aw | Dw | Dw | Dw | Bw | Ew | Ew | Ew | Dw | Aw | Aw | Aw |', p: { vpad: pad, void: 'mp (A4:2 B4) | D5%:3 | -:3 | -:3 | (F#5:2 E5) | B4%:3 | -:3 | -:3 | (D5 B4 A4) | E4%:3 | -:3 | -:3 |', void2: 'p -:3 | -:3 | - D4 A4 | -:3 | -:3 | -:3 | - E4 B4 | -:3 | -:3 | -:3 | - A3 E4 | -:3 |' } },
};
