/**
 * Blindfold mode, for playtests by agents who can already read Japanese (docs/GATE.md §5).
 *
 * Every sign is DRAWN as another sign of the same script. Sounds, meanings, clues and rules stay as they are, so the only way
 * to solve anything is to use what the game shows. The shuffle is fixed, so notes from two playtests can be compared.
 *
 * Structure that a real player can see is kept:
 * - signs that take raindrops ゛ stay among themselves, so か and が are still "the same sign, with and without drops"
 * - small signs follow their big ones (や → よ, so ゃ → ょ)
 * - a kanji built from parts is drawn from the blind shapes of its parts, in the same seats (src/ink/blindfold.ts), so 林 still shows
 *   twice whatever 木 shows
 *
 * Where the shape itself is the clue (the mountain that IS 山), pass exact = true: those puzzles are judged separately.
 */
import { kana, plainOf, withBubble, withRaindrops } from './kana';
import { kanji } from './kanji';
import type { Layout } from './types';

/** Each string is a ring: every sign is drawn as the next one. */
const RINGS_HIRA: readonly string[] = [
  'あおいえう', // vowels, big and small
  'かたしけとさ', // take raindrops
  'きてこせちすそく',
  'はほふひへ', // take raindrops and bubbles
  'やよゆ',
  'つわ', // both have a small form
  'なむりまね',
  'にられめぬもの',
  'みをんろる',
];
const RINGS_KATA: readonly string[] = [
  'アエウオイ',
  'カセトシキスサ',
  'クテコチケタソ',
  'ハヘホヒフ',
  'ヤユヨ',
  'ツワ',
  'ナルメネラヌ',
  'ニモリムマノ',
  'ミレロンヲ',
];

const NEXT: ReadonlyMap<string, string> = (() => {
  const m = new Map<string, string>();
  for (const ring of [...RINGS_HIRA, ...RINGS_KATA]) {
    const r = [...ring];
    r.forEach((c, i) => m.set(c, r[(i + 1) % r.length] ?? c));
  }
  return m;
})();

const SMALL_OF: ReadonlyMap<string, string> = new Map(
  [...'あぁいぃうぅえぇおぉつっやゃゆゅよょわゎアァイィウゥエェオォツッヤャユュヨョワヮ'].reduce<Array<[string, string]>>((acc, c, i, a) => {
    if (i % 2 === 0) acc.push([c, a[i + 1] ?? c]);
    return acc;
  }, []),
);

function blindKana(c: string): string {
  const k = kana(c);
  if (!k || c === 'ー') return c;
  if (k.mark === 'plain') return NEXT.get(c) ?? c;
  if (k.mark === 'small') {
    const big = NEXT.get(k.script === 'hira' ? k.base : k.base);
    return (big !== undefined && SMALL_OF.get(big)) || c;
  }
  const to = NEXT.get(plainOf(c)) ?? c;
  const marked = k.mark === 'dakuten' ? withRaindrops(to) : withBubble(to);
  return marked === to ? c : marked; // づ and ヴ have no partner: they stay
}

/**
 * Pictures swap with pictures. No ring member is a part of another member of the same ring,
 * and simple shapes stay with simple shapes, so that a blind 林 is still "two of something small".
 */
const RINGS_KANJI: readonly string[] = [
  '山女木口川人田', // small pictures, all of them parts of other kanji
  '日手月心火子水',
  '石耳門足金', // bigger pictures
  '一三二十四',
  '上下土',
  '大小中',
  '雨鳥羽',
  '力夕才',
  '目今天',
  '夏高前風',
  '夜売東来',
  '竹車冊匹台傘', // the long ways round
];

const KANJI_NEXT: ReadonlyMap<string, string> = (() => {
  const m = new Map<string, string>();
  for (const ring of RINGS_KANJI) {
    const r = [...ring];
    r.forEach((c, i) => m.set(c, r[(i + 1) % r.length] ?? c));
  }
  return m;
})();

/** Composite kanji that share a layout trade places when they have to be ONE printable character. */
const COMPOSITE_RINGS: readonly string[] = [
  '明休林好峠椿榎楸柊', '男岩嵐森', '問間聞開', '閂閉閃閑閊', '炎杲杳旦', '仙畑紙橋', '花雪雲雷雫葉箸', '春朝秋冬', '光見兄名星', '読低灯鳴椛', '言思書', '島庭', '晶品', '本犬氷太', '凩凪凧', '電茶', '枚頭杯',
];
const COMPOSITE_NEXT: ReadonlyMap<string, string> = (() => {
  const m = new Map<string, string>();
  for (const ring of COMPOSITE_RINGS) {
    const r = [...ring];
    r.forEach((c, i) => m.set(c, r[(i + 1) % r.length] ?? c));
  }
  return m;
})();

/** The other picture for a small picture (木 -> 口); null for everything that is no single picture. */
export const blindPicture = (ch: string): string | null => KANJI_NEXT.get(ch) ?? null;

/** The character to draw instead of `ch`. Always one printable character of the same script. */
export function blindGlyph(ch: string, exact = false): string {
  if (exact) return ch;
  return kana(ch) ? blindKana(ch) : KANJI_NEXT.get(ch) ?? COMPOSITE_NEXT.get(ch) ?? ch;
}

/**
 * For renderers that can draw a character from pieces (the ink engine can): the blind shapes of its parts, in its own layout.
 * undefined for kana and for pictures: use blindGlyph. This is the better choice for kanji, because the parts stay visible.
 */
export function blindParts(ch: string): { layout: Layout; shapes: readonly string[] } | undefined {
  const k = kanji(ch);
  if (!k || k.parts.length < 2) return undefined;
  return { layout: k.layout, shapes: k.parts.map((q) => blindGlyph(q.part)) };
}

/** A whole string, sign by sign. Punctuation, romaji and spaces stay. */
export function blindText(text: string, exact = false): string {
  if (exact) return text;
  let out = '';
  for (const c of text) out += blindGlyph(c);
  return out;
}
