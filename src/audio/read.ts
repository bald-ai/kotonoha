/**
 * Reading the letter plays it. 69 words, 69 notes, one for each word she touches, at her own speed (docs/acts/act4.md §4.6).
 *
 * It is the LETTER THEME with a few lines of the tune's own daughters in between. The words and the notes agree in ways that nobody has to notice:
 *   line 1  the first phrase (8 words, 8 notes)                      line 5  "a tree becomes a grove…": the second phrase; 林 林 falls on the same note, が が too
 *   line 2  山 … 高い climbs to the top, 川 … 大きい opens downwards     あなた is always the same A, です ね always the same sigh F# E
 *   line 7  "the moon is beautiful": the last phrase, without its last note. That is how shy he is
 *   fold    lines 8 to 10: the turn, the third phrase, the only place with a C# and a G. Closed, the letter is a tune with a pleat in it
 *   line 10 大好き is the last note. Everything since the title screen has been waiting for it
 */
import type { Work } from './cues.ts';

export type Giver = 'stone' | 'river' | 'lantern';
const CHORD: Record<string, [bass: string, pad: string]> = {
  D: ['D3', 'A3 D4 F#4'], Bm: ['B2', 'A3 D4 F#4'], G: ['G2', 'B3 D4 F#4'], As: ['A2', 'A3 D4 E4'], DF: ['F#2', 'A3 D4 F#4'], Em: ['E2', 'G3 B3 D4'], A9: ['A2', 'G3 B3 E4'], Fm: ['F#2', 'A3 C#4 E4'], Gm: ['G2', 'Bb3 D4 E4'], D9: ['D2', 'A3 D4 E4 F#4'],
};
/** note, and the chord that comes in with it */
const LINES: Record<string, string> = {
  l1: 'D5=D A5 B5 F#5=Bm E5 B4=G D5 E5=As',
  l2: 'F#5=DF A5 D6=G B5=Em F#5 B4',
  l3: 'E5=As A5 F#5 D5=Bm',
  l4: 'B4=G D5 E5=As F#5 A5=D F#5 A5',
  l5: 'D5=DF A5 B5=G D6 B5 A5=Em F#5=D E5=As F#5=Bm',
  l6: 'D5=G A5=DF B5 F#5=Bm E5 B4=G D5 E5=As',
  l7: 'D5=D A5 B5=Bm F#5=G E5=As',
  l8: 'F#5 F#6=G E6 D6=A9 C#6 B5=Fm A5 F#5=Bm',
  l9: 'G5=Em E5=As',
  l10: 'A5=DF B5 D5=D9 D4',
  l11: 'B5=Bm F#5=G E5=As D6=G B5=DF A5',
  l12: 'E5=As F#5=D',
};
/** Whose word it is: pictures come from the stones, soft signs from the river, angular ones from the lanterns. Same order as the words of src/lang/letter.ts. */
const WHO = 'srsrrsrs srssrs rrrs srsssrs srsrsrsrr srrsrsrr srrrr rsrssrrr rs rrsr rrrlrr ll'.replace(/ /g, '');
export const READ: readonly { line: string; note: string; chord?: string; who: Giver }[] = Object.entries(LINES).flatMap(([line, t]) => t.split(' ').map((x) => [line, ...x.split('=')])).map(([line, note, chord], i) => ({ line, note, chord, who: ({ s: 'stone', r: 'river', l: 'lantern' } as const)[WHO[i] as 's'] }));
/** Beyond the 69: the halves of 大好き while they are apart, and the signature. */
export const EXTRA: Record<string, { note: string; chord?: string }> = { dai: { note: 'F#5', chord: 'G' }, suki: { note: 'E5', chord: 'Gm' }, from: { note: 'A5', chord: 'D9' }, over: { note: 'G4' } };
/** 'over': she holds the page upside down (prologue). The first five notes of the letter, just as they stand on a sheet that is turned by half: from the back, and what was high is low. It does not help, either. */
const OVER = 'mf F#4:.27 E4:.27 B3:.27 C#4:.35 -:.5 G4:2.34 |';

const down = (n: string, k = 1): string => n.replace(/(-?\d)$/, (d) => String(+d - k));
/** One word: a music box with a soft string under it, the voice of whoever gave her the word, and the chord if it changes here. */
export function* readSound<T>(step: number | string, who: Giver, go: (sec: number, p: Record<string, string>) => Work<T>): Work<T> {
  if (step === 'over') return yield* go(3.4, { box: OVER, soft: OVER.replace('mf', 'p') });
  const q = typeof step === 'number' ? READ[Math.max(0, Math.min(READ.length - 1, step))] : EXTRA[step], { note, chord } = q, last = typeof step === 'number' && READ[step]?.line === 'l10' && note === 'D5';
  const p: Record<string, string> = { box: `mf ${note}:4 |`, soft: `mp ${down(note)}:4 |` };
  if (who === 'stone') p.rin = `p ${note}:4 |`; else if (who === 'river') p.jar = `mp ${note}:4 |`; else p.cel = `mp ${note}:4 |`;
  if (chord) { const [b, c] = CHORD[chord]; p.low = `mp ${b}:4 |`; p.pad = `mp [${c}]:3 -:1 |`; }
  if (last) { p.bow = 'mp [A3 D4 E4 F#4]:4 | -:4 |'; p.koto = 'mp -:.05 [D4 F#4 A4 D5]:3.95 |'; p.rin = 'mp D6:4 |'; }
  return yield* go(last ? 7.5 : chord ? 4.6 : 3, p);
}
