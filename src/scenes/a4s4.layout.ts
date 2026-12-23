/**
 * Where every sign of the Letter stands on its sheet. Pure data, no pictures: the page in the prologue, the page at the end, the fox that is made
 * of it and the reading bot all use this one table (docs/STORY.md §5, docs/acts/act4.md §4.6).
 *
 * Units: one full-size sign = 1. x runs from the RIGHT edge of the open sheet to the left (the way it is read), y from the top edge down.
 * The sheet has one knife pleat between line 7 and line 11 that swallows lines 8, 9 and 10. Nothing on the closed sheet shows that they are there.
 */
import { LETTER, type LetterToken } from '../lang/letter';
import { verticalForm } from '../lang/kana';
import { hash3 } from '../kit/geo';
import { DRINKS, fromHim, type Gift } from './a4s4.gift';

/** 1 kanji, 2 hiragana, 3 katakana: Stone, River, Lantern. The page is the three of them woven together. */
export type Hand = 1 | 2 | 3;
export type Giver = 'stone' | 'river' | 'lantern';
export interface Sign { readonly c: string; readonly x: number; readonly y: number; readonly size: number; /** radians */ readonly turn: number; /** ー stands upright here */ readonly bar: boolean; /** word 0..68, or -1 for the signature */ readonly word: number; readonly line: number; /** place in its line, for writing it */ readonly n: number; readonly hand: Hand; readonly seed: number }
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Word extends Box {
  readonly i: number; readonly line: number; readonly text: string; readonly kana: string; readonly romaji: string; readonly gloss: string; readonly id: string; readonly giver: Giver;
  readonly ruby?: ReadonlyArray<readonly [string, string]>; readonly signs: readonly number[];
  /** last word of its line */ readonly last: boolean;
}
export interface Line { readonly id: string; readonly i: number; readonly english: string; readonly first: number; readonly count: number; readonly fold: boolean; readonly signs: number }
export interface Layout {
  readonly w: number; readonly h: number;
  /** the pleat: from x = at, `wide` units of paper are folded away in two halves */ readonly at: number; readonly wide: number;
  /** the strip with his name is folded back along this line until the very end */ readonly flap: number;
  readonly signs: readonly Sign[]; readonly words: readonly Word[]; readonly lines: readonly Line[];
  readonly foot: Box & { readonly text: string; readonly romaji: string; readonly english: readonly string[]; readonly signs: readonly number[] };
  /** the halves of 大好き */ readonly dai: number; readonly suki: readonly number[];
}

const STEP = 1.05, COL = 1.94, TOP = 1.75, RIGHT = 2.35, PLEAT_AIR = 1.22;
export const handOf = (c: string): Hand => (/[\u3041-\u309f]/.test(c) ? 2 : /[\u30a0-\u30ff]/.test(c) ? 3 : 1);
const GIVER: Record<Hand, Giver> = { 1: 'stone', 2: 'river', 3: 'lantern' };
const small = (c: string) => '、。'.includes(c);

export function layoutLetter(g: Gift = {}): Layout {
  const signs: Sign[] = [], words: Word[] = [], lines: Line[] = [];
  let col = RIGHT, deep = 0;
  const drink = DRINKS[g.drink ?? 'koohii'];
  /** One column of paper: the words that stand in it, from its top. Punctuation belongs to the word before it. */
  const column = (tokens: readonly { t: LetterToken; w: number }[], line: number, n0: number, indent: number): number => {
    let y = TOP + indent, n = n0;
    const lean = (hash3(line, tokens.length, 7) - 0.5) * 0.016;                        // no column is quite plumb
    for (const { t, w } of tokens) for (const c of t.text) {
      const k = signs.length, r = (s: number) => hash3(k, s, 91) - 0.5, hand = handOf(c), v = verticalForm(c), dot = small(c), little = v === 'small', size = dot ? 0.94 : little ? 0.70 : hand === 1 ? 1.06 : hand === 2 ? 0.90 : 0.92;
      const step = dot ? 0.62 : little ? 0.80 : hand === 1 ? STEP + 0.03 : STEP - 0.05;
      signs.push({ c, x: col + lean * (y - TOP) + r(1) * 0.07 - (dot ? 0.60 : little ? 0.10 : 0), y: y + 0.5 + r(2) * 0.05 - (dot ? 0.62 : little ? 0.12 : 0), size: size * (1 + r(3) * 0.07), turn: r(4) * 0.045, bar: v === 'bar', word: w, line, n: n++, hand: '、。ー'.includes(c) ? (signs[k - 1]?.hand ?? hand) : hand, seed: 1 + Math.floor(hash3(k, 5, 92) * 900) });
      y += step;
    }
    deep = Math.max(deep, y);
    return n;
  };
  LETTER.forEach((l, li) => {
    const first = words.length, parts: { t: LetterToken; w: number }[] = [];
    for (const q of l.tokens) {
      if (!q.word) { parts.push({ t: q, w: words.length - 1 }); continue; }
      const t: LetterToken = q.word === 'koohii' ? { ...q, text: drink.text, kana: drink.kana, romaji: drink.romaji, gloss: drink.gloss } : q;
      parts.push({ t, w: words.length });
      words.push({ i: words.length, line: li, text: t.text, kana: t.kana, romaji: t.romaji, gloss: t.gloss, id: t.word ?? '', giver: GIVER[handOf(t.text[0])], ruby: t.ruby, signs: [], last: false, x0: 0, y0: 0, x1: 0, y1: 0 });
    }
    (words[words.length - 1] as { last: boolean }).last = true;
    if (l.id === 'l8') col += PLEAT_AIR - COL / 2;                                      // from here the paper is folded away
    if (l.id === 'l11') col += PLEAT_AIR - COL / 2;
    // Two sentences in a line get a column each; the second one starts a little lower, as in a poem. 「あなたです」 stands alone, too.
    const cut = l.id === 'l4' || l.id === 'l11' ? parts.findIndex((p) => p.t.text === '。') + 1 : l.id === 'l8' ? parts.findIndex((p) => p.t.text === '、') + 1 : 0;
    let n = 0;
    if (cut) { n = column(parts.slice(0, cut), li, 0, 0); col += COL; n = column(parts.slice(cut), li, n, l.id === 'l8' ? 2.1 : 1.05); } else n = column(parts, li, 0, l.id === 'l12' ? 1.05 : 0);
    col += COL;
    lines.push({ id: l.id, i: li, english: l.id === 'l11' ? drink.english : l.english, first, count: words.length - first, fold: !!l.fold, signs: n });
  });
  const at = columnBefore(signs, lines, 'l7') + PLEAT_AIR, wide = 4 * COL;
  // The foot: his name, low on the last column, where a thumb can hide it.
  const s = fromHim(g), h = Math.max(deep, TOP + 13 * STEP) + 1.75, chars = [...s.text], fs = chars.length > 9 ? 0.84 : 0.94, fstep = fs * STEP, x = col + 1.05;
  let y = h - 1.95 - chars.length * fstep;
  const f0 = signs.length, fy0 = y;
  chars.forEach((c, i) => {
    const k = signs.length, r = (q: number) => hash3(k, q, 93) - 0.5, v = verticalForm(c), little = v === 'small', hand = handOf(c);
    signs.push({ c, x: x + r(1) * 0.05 - (little ? 0.1 : 0), y: y + fstep / 2 - (little ? 0.1 : 0), size: fs * (little ? 0.74 : hand === 1 ? 1.06 : 0.92), turn: r(4) * 0.04, bar: v === 'bar', word: -1, line: 12, n: i, hand, seed: 1 + Math.floor(hash3(k, 5, 92) * 900) });
    y += little ? fstep * 0.8 : fstep;
  });
  signs.forEach((q, i) => {
    if (q.word < 0) return;
    const w = words[q.word] as Word & { signs: number[]; x0: number; y0: number; x1: number; y1: number }, r = q.size * 0.56;
    if (!w.signs.length) { w.x0 = q.x - 0.62; w.x1 = q.x + 0.62; w.y0 = q.y - r; w.y1 = q.y + r; }
    w.signs.push(i);
    if (!small(q.c)) { w.y0 = Math.min(w.y0, q.y - r); w.y1 = Math.max(w.y1, q.y + r); w.x0 = Math.min(w.x0, q.x - 0.62); w.x1 = Math.max(w.x1, q.x + 0.62); }
  });
  const big = words.find((w) => w.id === 'daisuki')!;
  return {
    w: x + 1.75, h, at, wide, flap: x - 1.42, signs, words, lines,
    foot: { text: s.text, romaji: s.romaji, english: s.english, signs: chars.map((_, i) => f0 + i), x0: x - 0.7, x1: x + 0.7, y0: fy0, y1: y },
    dai: big.signs[0], suki: big.signs.slice(1),
  };
}
/** x of the last column of a line. */
function columnBefore(signs: readonly Sign[], lines: readonly Line[], id: string): number { const l = lines.find((q) => q.id === id)!, s = signs.filter((q) => q.line === l.i && !small(q.c)); return s.reduce((a, q) => a + q.x, 0) / s.length; }

/**
 * From the open sheet to where things are now: x of a point when the pleat is open by `open` (0 = closed, 1 = flat).
 * The first half of the hidden paper swings out like a door; everything left of it moves with it. Returned: x and how far behind the sheet (z).
 */
export function pleat(l: Layout, x: number, open: number): { x: number; z: number } {
  const a = Math.PI * (1 - open), half = l.wide / 2, b = Math.min(Math.max(x - l.at, 0), half), c = Math.max(x - l.at - half, 0);
  return { x: Math.min(x, l.at) + b * Math.cos(a) + c, z: -b * Math.sin(a) };
}
/** Width of the sheet as it is seen now. */
export const widthNow = (l: Layout, open: number): number => pleat(l, l.w, open).x;
