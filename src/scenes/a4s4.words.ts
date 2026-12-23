/** Every word she has found on the mountain, for the leaves of the tree. Falls back to the words of the climb when somebody opens the last chapter directly. */
import { game } from '../game';
import { WORDS } from '../lang/words';

export interface HerWord { readonly text: string; readonly meaning: string }
export function herWords(max = 140): HerWord[] {
  const out: HerWord[] = [], seen = new Set<string>(), add = (text: string, meaning: string): void => { if (text && !seen.has(text) && [...text].length <= 6) { seen.add(text); out.push({ text, meaning }); } };
  try { for (const place of game.book()) for (const w of place.words) if (w.state === 'known') add(w.kanji ?? w.kana ?? w.glyph, w.meaning ?? ''); } catch { /* no notebook in this build */ }
  if (out.length < 24) for (const w of WORDS) if (w.tier === 'core' && !w.secret && w.id !== 'tegami') add(w.kanji ?? w.kana, w.meaning);
  return out.slice(0, max);
}
/** The words she can lay under her brush when she writes back: all of hers, and the two that the letter itself has given her. */
export function forAnswer(list: readonly HerWord[]): HerWord[] { const out = [...list]; for (const id of ['tegami', 'daisuki']) { const w = WORDS.find((q) => q.id === id), text = w ? (w.kanji ?? w.kana) : ''; if (w && !out.some((q) => q.text === text)) out.unshift({ text, meaning: w.meaning }); } return out; }
