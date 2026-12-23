/**
 * Tools for the Lantern act: which goods stand on the market so that her name can be read, words that appear when lamps go out,
 * and order slips.
 */
import { ECHO } from './echo';
import { plainOf, toKata, withBubble, withRaindrops } from './kana';
import { katakanaIn, LOANWORDS, type Loanword } from './loanwords';

/** Signs she can read before the market, by build. From docs/acts/act3.md: the control panel, the station names, the first street. */
export const KNOWN_BEFORE_MARKET = {
  spine: ['スタート', 'ストップ', 'ドア', 'ライト', 'ベル', 'カワ', 'ツキ', 'ヤマ', 'チカ'],
  full: ['スタート', 'ストップ', 'ドア', 'ライト', 'ベル', 'カワ', 'ツキ', 'ヤマ', 'チカ', 'カメラ', 'ピアノ', 'コーヒー', 'ホテル'],
} as const;

/**
 * Everything with letters on it that is in the picture during the last scene of the act, whatever her name is.
 * The hut's トイレ hangs there too, but it is left out on purpose: nobody's name is spelled by the toilet.
 */
export const MARKET_FIXED = {
  spine: ['クリスマス', 'メリークリスマス', 'スタート', 'コーヒー', 'ココア', 'ケーキ', 'スープ', 'トースト', 'アイス', 'モカ', 'チカ', 'タロ', 'ノエル', 'テガミ'],
  full: ['クリスマス', 'メリークリスマス', 'スタート', 'コーヒー', 'ココア', 'ケーキ', 'スープ', 'トースト', 'アイス', 'モカ', 'チカ', 'タロ', 'ノエル', 'テガミ', 'カメラ', 'ピアノ', 'ホテル', 'スライド', 'ロボット', 'カレル'],
} as const;

/** Goods that fill up the stalls, in this order. */
export const MARKET_FILLERS = ['トマト', 'ブーツ', 'スキー', 'ギター', 'カップ'] as const;

/** Words that are hard to put on a stall. Only taken when nothing else carries the sign. */
const NOT_FOR_SALE = new Set([
  'duet', 'waltz', 'polka', 'opera', 'musical', 'mozart', 'circus', 'sauna', 'resort', 'gallery', 'venice', 'fence', 'gate', 'start', 'stop', 'light', 'brake', 'speed',
  'elevator', 'bus', 'taxi', 'toilet', 'shower', 'barbecue', 'party', 'picnic', 'news', 'hotel', 'cafe', 'computer', 'tattoo', 'golf', 'ufo', 'helicopter', 'engine', 'motor', 'yacht', 'canoe',
]);

export interface MarketSet {
  /** 4 to 6 goods: first the ones her name needs, then fillers */
  words: readonly Loanword[];
  /** how many of them are there because of her name */
  cover: number;
  /** signs of the name that occur nowhere (ゥ in ヴェンドゥラ): Chika paints these lamps herself */
  missing: readonly string[];
  /** exactly one way to give the signs to the goods. False only for a few very long names: then let one stall be labelled already */
  unique: boolean;
}

/** A sign she knows counts with raindrops and bubbles on and off: カ gives ガ, ブ gives フ and プ. */
function withRelatives(signs: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const s of signs) {
    const plain = plainOf(s);
    for (const c of [s, plain, withRaindrops(plain), withBubble(plain)]) out.add(c);
  }
  return out;
}

const signsOf = (words: readonly string[]): Set<string> => new Set(words.flatMap((w) => [...w]));

/** Can this half-lit sign be that word? Only the lamps she can read count. */
function fits(sign: string, wordKata: string, known: ReadonlySet<string>): boolean {
  const a = [...sign];
  const b = [...wordKata];
  return a.length === b.length && a.every((c, i) => !known.has(c) || c === b[i]);
}

/** In how many ways can the signs be given to the goods? Stops counting at 2. */
export function solutions(words: readonly string[], known: ReadonlySet<string>): number {
  let count = 0;
  const used = words.map(() => false);
  const go = (i: number): void => {
    if (count > 1) return;
    if (i === words.length) {
      count++;
      return;
    }
    words.forEach((w, j) => {
      if (used[j] || !fits(words[i] ?? '', w, known)) return;
      used[j] = true;
      go(i + 1);
      used[j] = false;
    });
  };
  go(0);
  return count;
}

/**
 * The goods on the Christmas market for this name (katakana, without へ).
 * Every sign of the name stands on something in the picture; the set has exactly one solution for somebody who can read only
 * what the act has taught so far; words that click at once come first, words with イ and ラ last (the street needs those two lamps).
 */
export function marketSet(name: string, build: 'spine' | 'full' = 'full', pool: readonly Loanword[] = LOANWORDS.filter((w) => w.drawn)): MarketSet {
  const known = withRelatives(signsOf(KNOWN_BEFORE_MARKET[build]));
  const fillers = MARKET_FILLERS.map((k) => pool.find((w) => w.kata === k)).filter((w): w is Loanword => w !== undefined);
  const standing = signsOf([...MARKET_FIXED[build], ...fillers.slice(0, 2).map((w) => w.kata)]);
  const need = katakanaIn(toKata(name)).filter((c) => !standing.has(c));
  const taken = new Set<string>([...MARKET_FIXED[build], ...fillers.slice(0, 2).map((w) => w.kata)]);
  const goods = pool.filter((w) => !taken.has(w.kata) && need.some((c) => w.kata.includes(c)));
  const missing = need.filter((c) => !goods.some((w) => w.kata.includes(c)));
  const cost = (w: Loanword): number => 1 + 0.15 * (w.ease - 1) + (/[イラ]/.test(w.kata) ? 0.3 : 0) + 0.01 * w.kata.length - (w.tags.includes('market') ? 0.05 : 0) + (NOT_FOR_SALE.has(w.id) ? 0.4 : 0);

  let best: { cost: number; words: Loanword[]; cover: number } | undefined;
  const complete = (cover: readonly Loanword[]): Loanword[] => {
    const words = [...cover];
    for (const f of fillers) if (words.length < Math.max(4, cover.length + 2) && !words.includes(f)) words.push(f);
    return words;
  };
  const search = (left: readonly string[], chosen: readonly Loanword[], sum: number, strict: boolean): void => {
    if (best && sum >= best.cost) return;
    const next = left[0];
    if (next === undefined) {
      const words = complete(chosen);
      if (!strict || solutions(words.map((w) => w.kata), known) === 1) best = { cost: sum, words, cover: chosen.length };
      return;
    }
    if (chosen.length >= (strict ? 4 : 6)) return;
    for (const w of goods) {
      if (!w.kata.includes(next) || chosen.includes(w)) continue;
      search(left.filter((c) => !w.kata.includes(c)), [...chosen, w], sum + cost(w), strict);
    }
  };
  const wanted = need.filter((c) => !missing.includes(c));
  search(wanted, [], 0, true);
  const unique = best !== undefined;
  if (!unique) search(wanted, [], 0, false);
  const found = best as { words: Loanword[]; cover: number } | undefined;
  return found ? { words: found.words.slice(0, Math.max(6, found.cover)), cover: found.cover, missing, unique } : { words: complete([]), cover: 0, missing, unique: false };
}

// ───────────────────────── Lamps out

export interface HiddenWord {
  /** what is still lit */
  kata: string;
  romaji: string;
  meaning: string;
  /** which lamps of the sign stay on, 0-based */
  lit: readonly number[];
  /** the lit lamps stand side by side: easier to see */
  together: boolean;
}

/** Short words that are not in the pool dictionary but turn up when lamps go out. All real, everyday words. */
/* prettier-ignore */
const MORE: ReadonlyArray<readonly [string, string, string]> = [
  ['スター', 'sutaa', 'star'], ['カレー', 'karee', 'curry'], ['チョコ', 'choko', 'choc'], ['アイス', 'aisu', 'ice cream'], ['アイ', 'ai', 'love'],
  ['スキ', 'suki', 'I like you'], ['キス', 'kisu', 'kiss'], ['カレ', 'kare', 'he, boyfriend'], ['パン', 'pan', 'bread'], ['ペン', 'pen', 'pen'], ['ビル', 'biru', 'building'],
  ['チズ', 'chizu', 'map'], ['トラ', 'tora', 'tiger'], ['ペット', 'petto', 'pet'], ['ニク', 'niku', 'meat'], ['ハチ', 'hachi', 'bee'], ['カー', 'kaa', 'car'], ['カート', 'kaato', 'cart'],
  ['ゴール', 'gooru', 'goal'], ['オール', 'ooru', 'oar'], ['ポット', 'potto', 'pot'], ['コーン', 'koon', 'corn'], ['リング', 'ringu', 'ring'], ['イヤ', 'iya', 'no!'],
  ['ハンガー', 'hangaa', 'hanger'], ['バー', 'baa', 'bar'], ['サイ', 'sai', 'rhinoceros'], ['イチ', 'ichi', 'one'], ['ドッグ', 'doggu', 'dog'], ['ホット', 'hotto', 'hot'],
  ['ティー', 'tii', 'tea'], ['トイ', 'toi', 'toy'], ['クリーム', 'kuriimu', 'cream'], ['ナナ', 'nana', 'seven'], ['ミル', 'miru', 'look'], ['オン', 'on', 'on'], ['タイ', 'tai', 'sea bream'],
  ['ヘリ', 'heri', 'helicopter'], ['アナ', 'ana', 'hole'], ['カン', 'kan', 'tin can'], ['ツリ', 'tsuri', 'fishing'], ['ドラ', 'dora', 'gong'], ['クシ', 'kushi', 'comb'], ['ロバ', 'roba', 'donkey'],
  ['レタス', 'retasu', 'lettuce'], ['マスク', 'masuku', 'mask'], ['コマ', 'koma', 'spinning top'], ['タキ', 'taki', 'waterfall'], ['ソリ', 'sori', 'sledge'], ['タオル', 'taoru', 'towel'], ['カラ', 'kara', 'empty'], ['アノ', 'ano', 'um…'],
];

/**
 * Which words appear when some lamps of a sign go out? カメラ → カメ turtle, ホットドッグ → ドッグ, パンダ → パン.
 * The order of the lamps never changes. Best ones first: side by side, then longer.
 */
export function hiddenIn(sign: string): HiddenWord[] {
  const lamps = [...sign];
  const words = new Map<string, readonly [string, string]>();
  for (const [k, r, m] of MORE) words.set(k, [r, m]);
  for (const e of ECHO) {
    const k = toKata(e.kana);
    if ([...k].length >= 2 && !words.has(k)) words.set(k, [e.romaji, e.results.map((r) => r.meaning).slice(0, 2).join(', ')]);
  }
  const out: HiddenWord[] = [];
  for (const [kata, [romaji, meaning]] of words) {
    if (kata === sign) continue;
    const signs = [...kata];
    // side by side if possible, otherwise the first way that keeps the order
    const at = lamps.findIndex((_, i) => signs.every((c, j) => lamps[i + j] === c));
    if (at >= 0) {
      out.push({ kata, romaji, meaning, lit: signs.map((_, j) => at + j), together: true });
      continue;
    }
    const lit: number[] = [];
    let i = 0;
    for (const c of signs) {
      while (i < lamps.length && lamps[i] !== c) i++;
      if (i >= lamps.length) break;
      lit.push(i++);
    }
    if (lit.length === signs.length) out.push({ kata, romaji, meaning, lit, together: false });
  }
  return out.sort((a, b) => Number(b.together) - Number(a.together) || b.lit.length - a.lit.length);
}

/** What a sign of the town turns into when a lamp goes out, moves or is swapped. The jokes of docs/acts/act3.md, checked. */
export const SIGN_WORDS: ReadonlyArray<{ from: string; to: string; romaji: string; meaning: string; how: 'out' | 'swap' | 'move' }> = [
  { from: 'カメラ', to: 'カメ', romaji: 'kame', meaning: 'turtle', how: 'out' },
  { from: 'トマト', to: 'マト', romaji: 'mato', meaning: 'target', how: 'out' },
  { from: 'トイレ', to: 'トイ', romaji: 'toi', meaning: 'toy', how: 'out' },
  { from: 'トイレ', to: 'トマレ', romaji: 'tomare', meaning: 'stop', how: 'swap' }, // it is painted on every stop line in Japan: 止まれ
  { from: 'トラレ', to: 'トラ', romaji: 'tora', meaning: 'tiger', how: 'out' },
  { from: 'カメラ', to: 'カラ', romaji: 'kara', meaning: 'empty', how: 'out' },
  { from: 'ピアノ', to: 'アノ', romaji: 'ano', meaning: 'um…', how: 'out' }, // あの…, what you say before you dare to ask something
  { from: 'スタート', to: 'スター', romaji: 'sutaa', meaning: 'star', how: 'out' },
  { from: 'スキー', to: 'スキ', romaji: 'suki', meaning: 'I like you', how: 'out' },
  { from: 'スキ', to: 'キス', romaji: 'kisu', meaning: 'kiss', how: 'move' },
  { from: 'ホテル', to: 'ホタル', romaji: 'hotaru', meaning: 'firefly', how: 'swap' },
  { from: 'パンダ', to: 'パン', romaji: 'pan', meaning: 'bread', how: 'out' },
  { from: 'アイス', to: 'イス', romaji: 'isu', meaning: 'chair', how: 'out' },
  { from: 'クリスマス', to: 'クリ', romaji: 'kuri', meaning: 'chestnut', how: 'out' },
  { from: 'クリスマス', to: 'リス', romaji: 'risu', meaning: 'squirrel', how: 'out' },
  { from: 'クリスマス', to: 'クマ', romaji: 'kuma', meaning: 'bear', how: 'out' },
  { from: 'トランペット', to: 'トラ', romaji: 'tora', meaning: 'tiger', how: 'out' },
  { from: 'ホットドッグ', to: 'ドッグ', romaji: 'doggu', meaning: 'dog', how: 'out' },
  { from: 'カレンダー', to: 'カレー', romaji: 'karee', meaning: 'curry', how: 'out' },
  { from: 'ペンギン', to: 'ペン', romaji: 'pen', meaning: 'pen', how: 'out' },
  { from: 'アイロン', to: 'アイ', romaji: 'ai', meaning: 'love', how: 'out' },
];

/**
 * Lamps that are part of an old stone sign. All history: イ was cut from the left side of 伊, which is the same standing person 亻
 * as in 休; タ is half of 多 (two 夕), ロ is one of the two mouths of 呂, カ is the plough half of 加.
 */
export const LAMP_IN_KANJI: ReadonlyArray<{ kanji: string; lamp: string; is: string; leaves: string }> = [
  { kanji: '休', lamp: 'イ', is: '亻', leaves: '木' },
  { kanji: '仙', lamp: 'イ', is: '亻', leaves: '山' },
  { kanji: '名', lamp: 'タ', is: '夕', leaves: '口' },
  { kanji: '名', lamp: 'ロ', is: '口', leaves: '夕' },
  { kanji: '男', lamp: 'カ', is: '力', leaves: '田' },
];

// ───────────────────────── Order slips

const COUNT = ['一つ', '二つ', '三つ', '四つ', '五つ', '六つ', '七つ', '八つ', '九つ'] as const;
const COUNT_KANA = ['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ'] as const;
const SIZES = { 大: 'large', 中: 'medium', 小: 'small' } as const;

export interface OrderItem {
  /** a loanword, or any katakana word */
  kata: string;
  english: string;
  size?: keyof typeof SIZES;
  count: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
}

/** コーヒー 中 二つと ケーキ 一つ: "two medium coffees and one cake". A real slip, all three scripts on it. */
export function orderSlip(items: readonly OrderItem[]): { text: string; kana: string; english: string } {
  const one = (i: OrderItem, last: boolean, n: readonly string[]): string => `${i.kata}${i.size ? ` ${i.size}` : ''} ${n[i.count - 1] ?? ''}${last ? '' : 'と'}`;
  const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const plural = (s: string, n: number): string => (n === 1 ? s : /(s|sh|ch|x|z)$/.test(s) ? `${s}es` : `${s}s`);
  const en = items.map((i) => `${words[i.count - 1]} ${i.size ? `${SIZES[i.size]} ` : ''}${plural(i.english, i.count)}`);
  return {
    text: items.map((i, k) => one(i, k === items.length - 1, COUNT)).join(' '),
    kana: items.map((i, k) => one(i, k === items.length - 1, COUNT_KANA)).join(' '),
    english: en.length < 2 ? (en[0] ?? '') : `${en.slice(0, -1).join(', ')} and ${en[en.length - 1]}`,
  };
}
