/**
 * しりとり, "taking the end": the next word begins with the sign on which the last one ends. Whoever ends on ン has lost.
 * For the passengers of the night train (a3.nighttrain, docs/EXPANSION.md §4).
 *
 * In Japan every table has its own house rules: does コーヒー go on with イ or with ヒ? does ジャ go on with ヤ? may ド be answered with ト?
 * We never take sides, so nobody who knows the game can object:
 *   · only words that end on a full, plain sign: no ー, no ッ, no small sign at the end
 *   · the sign must be exactly the same; a card that is wrong only by its drops is not used as a wrong card (`near`)
 *   · no word twice
 *   · no proper names (ヴェネツィア, モーツァルト), nothing that is also slang (ヤク), and no postbox: nobody in the night train may think of a letter
 */
import { kana, plainOf } from './kana';
import { LOANWORDS, type Loanword } from './loanwords';

const SMALL_END = 'ァィゥェォッャュョヮー・';
export const headOf = (word: string): string => [...word][0] ?? '';
export const tailOf = (word: string): string => [...word].at(-1) ?? '';
/** Same row and column, with or without drops, or the same sound under two signs: people argue about these. */
export function near(a: string, b: string): boolean {
  if (a === b) return true;
  const pair = [a, b].sort().join('');
  return plainOf(a) === plainOf(b) || kana(a)?.romaji === kana(b)?.romaji || pair === 'ウヴ' || pair === 'バヴ' || pair === 'オヲ';
}

const NOT_HERE: ReadonlySet<string> = new Set(['ポスト', 'ヴェネツィア', 'モーツァルト', 'ンジャメナ', 'ヤク']);
/** Words that can be used without an argument. */
export const CHAIN: readonly Loanword[] = LOANWORDS.filter((w) => !NOT_HERE.has(w.kata) && !SMALL_END.includes(tailOf(w.kata)) && [...w.kata].length > 1);
export const loses = (word: string): boolean => tailOf(word) === 'ン';
/** Words that may follow, without those already said. */
export const followers = (word: string, said: readonly string[] = []): readonly Loanword[] => CHAIN.filter((w) => headOf(w.kata) === tailOf(word) && w.kata !== word && !said.includes(w.kata));
/** Can the game go on after this word without anybody losing? */
export const goesOn = (word: string, said: readonly string[] = []): boolean => followers(word, [...said, word]).some((w) => !loses(w.kata));

export interface Hand { fits: Loanword; others: readonly [Loanword, Loanword] }
/**
 * Three cards for her after `word`: one that fits, two that surely do not. `rnd` gives 0..1.
 * Now and then the only word that fits ends on ン: then she loses, and everybody is delighted. undefined = nobody knows another word.
 */
export function dealCards(word: string, said: readonly string[], rnd: () => number): Hand | undefined {
  const can = followers(word, said), safe = can.filter((w) => !loses(w.kata) && goesOn(w.kata, said)), from = safe.length ? safe : can;
  if (from.length === 0) return undefined;
  const pick = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))] as T;
  const fits = pick(from), end = tailOf(word), wrong = CHAIN.filter((w) => !near(headOf(w.kata), end) && !said.includes(w.kata) && w.kata !== word && !loses(w.kata));
  const a = pick(wrong), b = pick(wrong.filter((w) => w !== a && headOf(w.kata) !== headOf(a.kata)));
  return { fits, others: [a, b] };
}
/** Good words to begin with: something she knows, and at least two ways to go on. */
export const OPENERS: readonly Loanword[] = CHAIN.filter((w) => w.ease === 1 && !loses(w.kata) && followers(w.kata).filter((f) => !loses(f.kata)).length >= 2);
