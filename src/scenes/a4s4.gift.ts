/**
 * What he has written into the gift (src/ui/gift.ts), in the form the last chapter needs. All of it is optional; the ending is whole without any of it.
 */
import { gift as giver } from '../ui/gift';
import { envelope, signature, type Envelope } from '../lang/letter';
import type { Names } from '../lang/replies';

export interface Gift {
  /** Her name as he types it, and the katakana he has checked. */ name?: string; kana?: string;
  /** His name, and how it is written at the foot of the page. */ from?: string; fromKana?: string;
  /** Colours of her hair and her coat. */ hair?: string; coat?: string;
  /** A few words for the back of the page, any language. */ note?: string;
  /** Or drawn by hand: x, y, pressure, x, y, pressure … in 0..1 of the width. */ drawing?: readonly (readonly number[])[];
  /** What they drink in line 11. */ drink?: Drink;
}
export type Drink = 'koohii' | 'kokoa' | 'wain' | 'biiru' | 'ocha';
export const DRINKS: Record<Drink, { text: string; kana: string; romaji: string; gloss: string; english: string }> = {
  koohii: { text: 'コーヒー', kana: 'コーヒー', romaji: 'koohii', gloss: 'coffee', english: "It's cold, isn't it. Let's have some coffee." },
  kokoa: { text: 'ココア', kana: 'ココア', romaji: 'kokoa', gloss: 'cocoa', english: "It's cold, isn't it. Let's have some cocoa." },
  wain: { text: 'ワイン', kana: 'ワイン', romaji: 'wain', gloss: 'wine', english: "It's cold, isn't it. Let's have some wine." },
  biiru: { text: 'ビール', kana: 'ビール', romaji: 'biiru', gloss: 'beer', english: "It's cold, isn't it. Let's have a beer." },
  ocha: { text: 'おちゃ', kana: 'おちゃ', romaji: 'ocha', gloss: 'tea', english: "It's cold, isn't it. Let's have some tea." },
};

const DRINK: Record<string, Drink> = { コーヒー: 'koohii', ココア: 'kokoa', ワイン: 'wain', ビール: 'biiru', おちゃ: 'ocha' };
let given: Gift | null = null;
export function gift(): Gift {
  if (given) return given;
  const g = giver(), some = (s: string): string | undefined => s.normalize('NFC').trim() || undefined;
  return (given = { name: some(g.name), kana: some(g.kana), from: some(g.from), fromKana: some(g.fromKana), hair: g.hair, coat: g.coat, note: some(g.note), drawing: g.drawing.length ? g.drawing : undefined, drink: DRINK[g.drink] });
}
/** The line on the envelope: テレザへ, or アナタへ. */
export const toHer = (g: Gift = gift()): Envelope => envelope(g.name ?? (g.kana ? g.kana : undefined), { override: g.kana });
/** Who the two of them are, for the answer to her letter: only what the giver has written down himself. */
export function names(g: Gift = gift()): Names {
  const you = toHer(g).name, him = g.from || g.fromKana ? fromHim(g) : null;
  return { you: { kana: you, name: g.name ?? (g.kana ? g.kana : 'You') }, ...(him ? { from: { kana: him.text.replace(/より$/, ''), name: g.from ?? him.english[0].replace(/^From /, '') } } : {}) };
}
/** The foot of the page, and its English (two of them when it is unsigned: both are true). */
export function fromHim(g: Gift = gift()): { text: string; romaji: string; english: readonly string[] } {
  const s = signature(g.from ?? (g.fromKana ? g.fromKana : undefined), { override: g.fromKana });
  return s;
}
