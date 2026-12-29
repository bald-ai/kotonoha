/**
 * Both voices of a kanji, for the eye: under the meaning on the large card, in the moment in which she learns it, and on its page in the notebook. (28 December, his wish: "both readings".)
 * What it says stands in src/lang/voices.ts. No puzzle asks for it. A word of several signs (火山) has one reading, its own.
 */
import { COUNT_SIGNS, isKanji, isKata, kanji as signOf, soundsLike, toHira, toRomaji, voicesOf, WORDS, type Voice, type VoiceWord, type Word } from '../lang';
import { str } from '../game/strings';
import { curly, el, ja, words } from './dom';

interface Said { readonly where: Voice['where'] | ''; readonly romaji: string; readonly kana: string; readonly tail: string }
/** The one kanji a word is written with: 山, 休む. '' when there are none or several. */
const oneSign = (text: string): string => { const l = [...text].filter(isKanji); return l.length === 1 ? l[0] : ''; };
/** How a written word is read, when it is no secret: 火山, 天の川. (手紙 and 大好き stay silent: docs/LANGUAGE.md §3.) */
export const readingOf = (text: string): Word | undefined => WORDS.find((w) => w.kanji === text && !w.secret);
/** (門 is モン here and もん in the pools: the same sound.) */
const alike = (v: Voice, kana: string): boolean => toHira(v.kana) + v.tail === kana;

/** What stands under the meaning. `kana` is what is being taught just now: when it is none of the two voices (来ました, a name in katakana), it stands there, too, or alone. */
export function sayings(kanji: string | undefined, kana: string | undefined): readonly Said[] {
  if (!kanji) return kana ? [{ where: '', romaji: toRomaji(kana), kana: '', tail: '' }] : [];
  const word = kana ?? readingOf(kanji)?.kana, own: Said = { where: '', romaji: toRomaji(word ?? ''), kana: word ?? '', tail: '' }, voices = voicesOf(oneSign(kanji));
  if (!voices.length || (kana && isKata([...kana][0]))) return word ? [own] : [];
  const both = voices.map((v): Said => ({ where: v.where, romaji: v.romaji, kana: v.kana, tail: v.tail }));
  if (word && !voices.some((v) => alike(v, word))) return [own, ...both];
  // One voice, and it can stand alone: then there is nothing it could be compared with ("alone, compared to what?", Tereza, 29 December, at 川)
  return both.length === 1 && both[0].where !== 'company' ? [{ ...both[0], where: '' }] : both;
}
const sound = (romaji: string): HTMLElement => { const e = el('span', 'vo it', romaji); e.dataset.sound = ''; return e; };
const written = (kana: string, tail: string): HTMLElement => { const e = ja(kana, 'vo-kana'); if (tail) e.append(ja(tail, 'vo-tail')); return e; };

/** For the card: "alone  yama · やま", "with others  san · サン". One voice: only "kawa · かわ". */
export function cardSays(kanji: string | undefined, kana: string | undefined): HTMLElement | null {
  const list = sayings(kanji, kana); if (!list.length) return null;
  const box = el('span', `label-says${list.some((s) => s.where) ? '' : ' one'}`);
  for (const s of list) box.append(...(box.classList.contains('one') ? [] : [el('span', 'vo-where', s.where ? str(s.where === 'both' ? 'card.alone' : `card.${s.where}`) : '')]), el('span', 'vo-both', sound(s.romaji), s.kana ? el('i', 'vo-dot', '·') : null, s.kana ? written(s.kana, s.tail) : null));
  return box;
}

/** 'Fuji-[san]': the part that is this sign is darker than the rest. */
function cut(romaji: string): HTMLElement { const e = el('span', 'vo it'); e.dataset.sound = ''; for (const [i, t] of romaji.split(/[[\]]/).entries()) if (t) e.append(i % 2 ? el('b', '', t) : t); return e; }
function example(w: VoiceWord): HTMLElement {
  if (!w.word) return el('span', 'vo-ex', curly(w.meaning));
  const e = el('span', 'vo-ex', ja(w.word), '\u00a0', cut(w.romaji), `: ${curly(w.meaning)}`);
  if (w.note) { e.append(' ('); for (const [i, t] of w.note.split('*').entries()) if (t) e.append(i % 2 ? sound(t) : t); e.append(')'); }
  return e;
}
/** Does its page say how it is read already? Then the word needs no line of its own (来ました still does). */
export const saysItself = (kanji: string, romaji: string | undefined): boolean => { const l = voicesOf(oneSign(kanji)); return l.length > 0 && (!romaji || l.some((v) => v.romaji === romaji)); };
/**
 * May this word stand on the page of `sign`? Not when it is a word of the game that she has not found yet: 火山 is the answer of a riddle in I-3, and the page of 山 is there from I-1 on.
 * And not when it shows another sign of the game that she does not know: 木曜日, "tree day", would tell her in I-1 what 日 is.
 */
export function mayShow(sign: string, w: VoiceWord, knows: (text: string) => boolean): boolean {
  const others = [...w.word].filter((c) => c !== sign && isKanji(c)); if (!others.length) return true;
  return others.every((c) => !signOf(c) || knows(c)) && (!WORDS.some((x) => x.kanji === w.word) || knows(w.word));
}
/** The words of a voice that she sees now: the sign itself, and at most two others. The page grows with her. */
export const wordsNow = (sign: string, v: Voice, knows: (text: string) => boolean): readonly VoiceWord[] => { const may = v.words.filter((w) => mayShow(sign, w, knows)), itself = may.filter((w) => w.word === sign + v.tail); return [...itself, ...may.filter((w) => !itself.includes(w)).slice(0, 2)]; };

/** A line under the voices. Sounds stand between stars. */
const remark = (text: string): HTMLElement => { const p = el('p', 'nb-same'); for (const [i, t] of text.split('*').entries()) if (t) p.append(i % 2 ? sound(t) : words(t)); return p; };
/** "日, the sun, says hi, too": for whoever thinks she has mixed something up. Only signs that she knows, at most two. */
export function sameSound(sign: string, knows: (text: string) => boolean): string {
  const [a, b] = soundsLike(sign).filter((c) => knows(c)), own = voicesOf(sign)[0], what = (c: string): string => signOf(c)?.meanings[0] ?? '';
  return !a ? '' : str(b ? 'book.same2' : 'book.same', { sign: a, what: what(a), sign2: b ?? '', what2: b ? what(b) : '', sound: own.romaji });
}
/** For the notebook: "Alone: yama (kun'yomi, the Japanese word)" and what it says with others, each with a word or two. null = a word of several signs, or of none. */
export function pageSays(kanji: string, knows: (text: string) => boolean): HTMLElement | null {
  const sign = oneSign(kanji), list = voicesOf(sign); if (!list.length) return null;
  const box = el('div', 'nb-voices');
  for (const v of list) {
    box.append(el('p', 'nb-voice', el('span', 'vo-lead', ...(list.length === 1 && v.where === 'alone' ? [] : [str(`book.${v.where}`), ' ']), sound(v.romaji)), ' ', written(v.kana, v.tail), ' ', el('span', 'vo-kind', `(${curly(str(v.kind === 'on' ? 'book.on' : 'book.kun'))})`)));
    const now = wordsNow(sign, v, knows); if (now.length) { const p = el('p', 'nb-says'); now.forEach((w, i) => { if (i) p.append(' · '); p.append(example(w)); }); box.append(p); }
  }
  const same = sameSound(sign, knows); if (same) box.append(remark(same));
  if (COUNT_SIGNS.includes(sign)) box.append(remark(str(sign === '四' ? 'book.count4' : 'book.count')));
  return box;
}
