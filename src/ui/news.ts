/** Which cards she has been shown since she last looked into the notebook. It opens at the newest one: "where is what I have just learned?" (book.ts). Kept with the climb: she may close the game in between. */
import { store } from '../core/store';
import type { BookPlace, WordLabel } from '../game/ports';

interface News { /** what is written on the card, oldest first */ cards?: string[] }
const news = (): News => store.section<News>('notebook', () => ({}));
export const carded = (l: Pick<WordLabel, 'kanji' | 'kana'>): void => { const w = l.kanji ?? l.kana; if (!w) return; const n = news(); n.cards = [...(n.cards ?? []).filter((x) => x !== w), w].slice(-12); store.touch(); };
/** Newest first. */
export const cards = (): readonly string[] => (news().cards ?? []).slice().reverse();
export const looked = (): void => { const n = news(); if (n.cards?.length) { n.cards = []; store.touch(); } };

/**
 * The pages of these cards (newest first), as ids of the notebook: the very thing that stood on the card, or the word it is written in (大 on 大きい) or spelled like. A card without a page (は, です, a
 * lost umbrella on the scales) is passed over.
 */
export function pagesOf(told: readonly string[], book: readonly BookPlace[]): string[] {
  const all = book.flatMap((p) => p.words), out: string[] = [], tail = (k: string | undefined, c: string): boolean => !!k && k.startsWith(c) && /^[ぁ-んー]*$/.test(k.slice(c.length));
  for (const c of told) { const w = all.find((x) => x.glyph === c && x.state === 'known') ?? all.find((x) => x.kanji === c) ?? all.find((x) => x.kana === c) ?? all.find((x) => tail(x.kanji, c)); if (w && !out.includes(w.id)) out.push(w.id); }
  return out;
}
