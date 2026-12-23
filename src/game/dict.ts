/** One door to every word the game knows, whatever list it lives in (core words, foreign words). No state. */
import { beats, isKanji, isKata, kana, kanji, LOANWORDS, toHira, WORDS } from '../lang';

export interface Entry {
  readonly id: string;
  /** Spelling with kanji, '' if it has none here. */
  readonly kanji: string;
  readonly kana: string;
  readonly romaji: string;
  readonly meaning: string;
  readonly literal?: string;
  readonly note?: string;
  readonly core: boolean;
  /** Little words (は, です …) are met and explained, but they don't grow a leaf on the tree. */
  readonly small: boolean;
}

/** Never listed and never explained before the end: Tegami is a name until the Elders (docs/LANGUAGE.md §3, GATE B19), 大好き is the one word nobody teaches. */
export const SECRET: ReadonlySet<string> = new Set(['tegami', 'daisuki']);

const BY_ID = new Map<string, Entry>(), BY_KANJI = new Map<string, Entry>(), BY_KANA = new Map<string, Entry[]>();
const SMALL = new Set(['particle', 'copula', 'det', 'interj']);
function put(e: Entry): void {
  if (BY_ID.has(e.id)) return;
  BY_ID.set(e.id, e);
  if (e.kanji && !BY_KANJI.has(e.kanji)) BY_KANJI.set(e.kanji, e);
  const l = BY_KANA.get(e.kana); if (l) l.push(e); else BY_KANA.set(e.kana, [e]);
}
for (const w of WORDS) put({ id: w.id, kanji: w.kanji ?? '', kana: w.kana, romaji: w.romaji, meaning: w.meaning, literal: w.literal, note: w.note, core: w.tier === 'core', small: SMALL.has(w.pos) });
// Foreign words get their own prefix: 'star' could be anything, 'k.star' is スター. A core word that is also a foreign word (コーヒー) is one word with two ids.
for (const w of LOANWORDS) { const same = BY_KANA.get(w.kata)?.[0]; if (same) BY_ID.set(`k.${w.id}`, same); else put({ id: `k.${w.id}`, kanji: '', kana: w.kata, romaji: w.romaji, meaning: w.english, note: w.twist ?? (w.from ? `From ${w.from}` : undefined), core: false, small: false }); }

export function entry(id: string): Entry {
  const e = BY_ID.get(id) ?? BY_ID.get(`k.${id}`);
  if (!e) throw new Error(`dict: no word "${id}"`);
  return e;
}
export const hasEntry = (id: string): boolean => BY_ID.has(id);

/**
 * The word that is written like this: 山, かわ, 好き, コーヒー. The first one when several are spelled the same.
 * A lone kanji also finds the word it begins: 休 → 休む, 好 → 好き.
 */
export function entryOf(text: string): Entry | undefined {
  const e = BY_KANJI.get(text) ?? BY_KANA.get(text)?.[0];
  if (e || !isKanji(text) || [...text].length !== 1) return e;
  return STEM.get(text);
}
const STEM = new Map<string, Entry>();
for (const e of BY_ID.values()) { const c = [...e.kanji]; if (c.length > 1 && isKanji(c[0]) && c.slice(1).every((x) => !isKanji(x)) && !STEM.has(c[0])) STEM.set(c[0], e); }

/** Everything that is spelled like this in kana. */
export const sameSpelling = (text: string): readonly Entry[] => BY_KANA.get(text) ?? [];

export type SignScript = 'kanji' | 'hira' | 'kata';
export function scriptOf(char: string): SignScript | null { return isKanji(char) ? 'kanji' : isKata(char) || char === 'ー' ? 'kata' : kana(char) ? 'hira' : null; }
/** Script of a whole text: kanji as soon as there is one. */
export function scriptOfText(text: string): SignScript { let s: SignScript = 'hira'; for (const c of text) { const k = scriptOf(c); if (k === 'kanji') return 'kanji'; if (k === 'kata') s = 'kata'; } return s; }
/** The signs in a text, once each, without spaces and punctuation. */
export function signsIn(text: string): string[] { const out: string[] = []; for (const c of text) if (scriptOf(c) && !out.includes(c)) out.push(c); return out; }

const TAILS = ['は', 'が', 'を', 'に', 'の', 'と', 'も', 'へ', 'で'];
const TAIL_ID: Readonly<Record<string, string>> = { は: 'p.wa', が: 'p.ga', を: 'p.o', に: 'p.ni', の: 'p.no', と: 'p.to', も: 'p.mo', へ: 'p.e' };
/** The words of a line that is written with spaces (docs/LANGUAGE.md §0.6). Particles stick to the word before them and are listed too. */
export function wordsIn(line: string): string[] {
  const out: string[] = [];
  for (const raw of line.split(/[\s　]+/)) {
    const t = raw.replace(/[。、！？…「」・!?.,]/g, '');
    if (!t) continue;
    const whole = entryOf(t);
    if (whole) { out.push(whole.id); continue; }
    const tail = t.slice(-1), stem = t.slice(0, -1);
    if (TAILS.includes(tail) && stem) { const e = entryOf(stem); if (e) out.push(e.id); if (TAIL_ID[tail] && hasEntry(TAIL_ID[tail])) out.push(TAIL_ID[tail]); }
  }
  return out;
}
export const meaningOfSign = (char: string): string => kanji(char)?.meanings[0] ?? '';
export const soundOfSign = (char: string): string => (char === 'ー' ? 'ー' : (kana(char)?.romaji ?? ''));
/** か → カ and back; '' when there is no twin. */
export const twinOf = (char: string): string => { const k = kana(char); return k && k.twin !== char ? k.twin : ''; };
export { beats, toHira };
