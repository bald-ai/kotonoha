/**
 * What is heard on every beat of a written line. For speech bubbles, lights, sung notes: everything that shows sounds one by one.
 *
 *   heardBeats('かわへ', 'kawa e')          → [[か ka] [わ wa] [へ e]]
 *   heardBeats('言葉は 小さい 葉。')          → [[言葉 kotoba] [は wa]]  [[小 chii] [さ sa] [い i]]  [[葉。 ha]]
 *
 * One beat = one sign (きょ is one, っ and ー are one each). A run of kanji is one cell with its whole reading.
 * は and へ are written one way and heard another when they are particles. The line's own romaji decides; without it they count as
 * particles when they hang on a word we know (ねこは, かわへ).
 */
import { isKanji, isKata } from './kana';
import { KANJI } from './kanji';
import { beats, toRomaji } from './romaji';
import { WORDS } from './words';

export interface HeardBeat {
  /** the sign or signs, with the mark that follows them (ね。) */
  readonly text: string;
  /** what is heard: 'ka', 'kyo', 't' for っ in きって */
  readonly sound: string;
}

const MARK = /^[。、！？!?.,…「」『』・〜～]$/;
const SPACE = /[\s\u2009\u3000]+/;
const HEARD_AS: Readonly<Record<string, string>> = { は: 'wa', へ: 'e', ハ: 'wa', ヘ: 'e' };
const TAILS = 'はがをにのとへもでか';
/** Set phrases that end in the particle. */
const GREETING = new Set(['こんにちは', 'こんばんは', 'では', 'それでは', 'これは', 'それは']);

const READING: ReadonlyMap<string, string> = new Map(WORDS.filter((w) => w.kanji !== undefined && w.kanji !== '').map((w) => [w.kanji ?? '', w.kana]));
const SPELLED: ReadonlySet<string> = new Set(WORDS.filter((w) => w.pos !== 'particle').flatMap((w) => [w.kana, w.kanji ?? '']).filter((s) => s !== ''));

/** 言葉は → ことばは, 小さい → ちいさい. Unknown kanji fall back to their first reading. */
function readWord(word: string): string {
  for (let n = word.length; n > 0; n--) {
    const kana = READING.get(word.slice(0, n));
    if (kana !== undefined) return kana + (n < word.length ? readWord(word.slice(n)) : '');
  }
  const c = [...word][0] ?? '';
  const first = isKanji(c) ? (KANJI.find((k) => k.char === c)?.readings[0]?.kana ?? c) : c;
  return first + (word.length > c.length ? readWord(word.slice(c.length)) : '');
}

/** Cuts a written word into cells: a run of kanji with its reading, or one beat of kana. */
function cells(word: string): { text: string; kana: string }[] {
  if (![...word].some(isKanji)) return beats(word).map((b) => ({ text: b, kana: b }));
  const runs = word.match(/[\u3400-\u9fff々]+|[^\u3400-\u9fff々]+/g) ?? [word];
  const pattern = new RegExp(`^${runs.map((r) => (isKanji([...r][0] ?? '') ? '(.+?)' : r)).join('')}$`, 'u');
  const found = pattern.exec(readWord(word));
  let n = 0;
  return runs.flatMap((r) => (isKanji([...r][0] ?? '') ? [{ text: r, kana: found?.[++n] ?? readWord(r) }] : beats(r).map((b) => ({ text: b, kana: b }))));
}

/** The sound of every cell when は is ha and へ is he. っ takes the first letter of the next sound, ー the vowel before it. */
function plainSounds(list: readonly { kana: string }[]): string[] {
  const all = list.flatMap((c) => beats(c.kana));
  const sounds: string[] = [];
  let sofar = '';
  for (let i = 0; i < all.length; i++) {
    const quiet = all[i] === 'っ' || all[i] === 'ッ';
    const withNext = toRomaji(all.slice(0, i + 2).join(''));
    const upto = quiet ? withNext.slice(sofar.length, sofar.length + (i + 1 < all.length ? 1 : 0)) : toRomaji(all.slice(0, i + 1).join('')).slice(sofar.length);
    sounds.push(upto);
    sofar += upto;
  }
  let at = 0;
  return list.map((c) => {
    const n = beats(c.kana).length;
    at += n;
    return sounds.slice(at - n, at).join('');
  });
}

const letters = (s: string): string => s.toLowerCase().replace(/[^a-z]/g, '');

/** Chooses ha/wa and he/e so that the line sounds like `want`. undefined when it can't. */
function fit(options: readonly (readonly string[])[], want: string): string[] | undefined {
  const go = (i: number, rest: string): string[] | undefined => {
    if (i === options.length) return rest === '' ? [] : undefined;
    for (const o of options[i] ?? []) {
      const l = letters(o);
      if (!rest.startsWith(l)) continue;
      const tail = go(i + 1, rest.slice(l.length));
      if (tail) return [o, ...tail];
    }
    return undefined;
  };
  return go(0, want);
}

/** Without romaji: は or へ at the end of a word we know is a particle. */
function likely(word: string, i: number, list: readonly { text: string }[], plain: string): string {
  const c = list[i]?.text ?? '';
  const other = HEARD_AS[c];
  if (other === undefined || i !== list.length - 1 || i === 0) return plain;
  if (GREETING.has(word)) return other;
  const stem = word.slice(0, -c.length);
  // ニワハ and にわは; アナタハ. In には, とは, では the word before is itself followed by a particle.
  const known = (s: string): boolean => SPELLED.has(s) || (s.length > 1 && TAILS.includes(s.slice(-1)) && SPELLED.has(s.slice(0, -1)));
  return known(stem) || [...stem].every((x) => isKata(x) || x === 'ー') ? other : plain;
}

export function heardBeats(text: string, romaji?: string): HeardBeat[][] {
  const rows: { cells: { text: string; kana: string }[]; plain: string[]; word: string }[] = [];
  const marks = new Map<string, string>();
  for (const chunk of text.replace(/([、。！？!?…])(?=[^、。！？!?…」』\s])/gu, '$1 ').split(SPACE)) {
    if (chunk === '') continue;
    const word = [...chunk].filter((c) => !MARK.test(c)).join('');
    if (word === '') {
      rows.push({ cells: [{ text: chunk, kana: '' }], plain: [''], word }); // only a mark: …
      continue;
    }
    const list = cells(word);
    // marks go with the cell before them, an opening bracket with the first cell
    let at = 0, cell = -1;
    for (const c of chunk) {
      if (MARK.test(c)) {
        const key = `${rows.length}:${Math.max(0, cell)}`;
        marks.set(key, (marks.get(key) ?? '') + c);
        continue;
      }
      if (at === 0) cell++;
      at += c.length;
      if (at >= (list[cell]?.text.length ?? 0)) at = 0;
    }
    rows.push({ cells: list, plain: plainSounds(list), word });
  }
  const want = romaji === undefined ? '' : letters(romaji);
  const options = rows.flatMap((r) => r.cells.map((c, i) => {
    const plain = r.plain[i] ?? '';
    const other = HEARD_AS[c.text];
    return other === undefined ? [plain] : [plain, other];
  }));
  const chosen = want === '' ? undefined : fit(options, want);
  let k = 0;
  return rows.map((r, y) => r.cells.map((c, i) => {
    const plain = r.plain[i] ?? '';
    const sound = chosen ? (chosen[k] ?? plain) : want === '' ? likely(r.word, i, r.cells, plain) : plain;
    k++;
    const mark = marks.get(`${y}:${i}`) ?? '';
    return { text: /^[「『]/.test(mark) ? mark[0] + c.text + mark.slice(1) : c.text + mark, sound };
  }));
}

/** The same as one string: 'neko ga sakana o taberu'. Good for labels and for reading aloud. */
export function heardLine(text: string, romaji?: string): string {
  return heardBeats(text, romaji).map((w) => w.map((b) => b.sound).join('')).join(' ');
}
