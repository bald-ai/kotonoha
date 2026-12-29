/**
 * What is new since she last looked into the notebook, in the order in which it came: the word on a card, a picture that has flown in, new sounds, the name on the envelope. The notebook opens at the
 * newest of them ("a photograph flew in, I opened it, and it opened on the words"). Kept with the climb: she may close the game in between.
 *   '山' a word, as it stands on the card · '@pic:a1s1.bridge' a picture · '@hira' '@kata' sounds · '@envelope'
 */
import { store } from '../core/store';
import type { BookPlace, WordLabel } from '../game/ports';

interface News { cards?: string[]; /** what the notebook held when it was last compared: so many sounds of the river and of the lanterns, and what is written on the envelope */ had?: [number, number, string] }
interface Holds { kana(): { hira: ReadonlySet<string>; kata: ReadonlySet<string> }; envelope(): string }
const news = (): News => store.section<News>('notebook', () => ({}));
const push = (w: string): void => { const n = news(); n.cards = [...(n.cards ?? []).filter((x) => x !== w), w].slice(-14); store.touch(); };
export const carded = (l: Pick<WordLabel, 'kanji' | 'kana'>): void => { const w = l.kanji ?? l.kana; if (w) push(w); };
export const pictured = (id: string): void => push(`@pic:${id}`);
/** Has the book itself grown? (Sounds and the envelope come without a card.) An older climb that is compared for the first time has no news. */
export function compare(g: Holds): void {
  const n = news(), k = g.kana(), now: [number, number, string] = [k.hira.size, k.kata.size, g.envelope()], had = n.had; if (had && had[0] === now[0] && had[1] === now[1] && had[2] === now[2]) return;
  if (had) { if (now[0] > had[0]) push('@hira'); if (now[1] > had[1]) push('@kata'); if (now[2] && now[2] !== had[2]) push('@envelope'); } n.had = now; store.touch();
}
/** Newest first. */
export const cards = (): readonly string[] => (news().cards ?? []).slice().reverse();
export const looked = (): void => { const n = news(); if (n.cards?.length) { n.cards = []; store.touch(); } };

/**
 * The pages of these cards (newest first), as ids of the notebook: the very thing that stood on the card, or the word it is written in (大 on 大きい) or spelled like. A card without a page (は, です, a
 * lost umbrella on the scales) is passed over.
 */
export function pagesOf(told: readonly string[], book: readonly BookPlace[]): string[] {
  const all = book.flatMap((p) => p.words), out: string[] = [], tail = (k: string | undefined, c: string): boolean => !!k && k.startsWith(c) && /^[ぁ-んー]*$/.test(k.slice(c.length));
  for (const c of told) { if (c[0] === '@') continue; const w = all.find((x) => x.glyph === c && x.state === 'known') ?? all.find((x) => x.kanji === c) ?? all.find((x) => x.kana === c) ?? all.find((x) => tail(x.kanji, c)); if (w && !out.includes(w.id)) out.push(w.id); }
  return out;
}
