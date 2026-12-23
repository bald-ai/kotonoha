/**
 * Both kana tables, and everything about how the signs relate to each other.
 *
 * `from` is the kanji each sign grew out of. This is history, not a memory trick:
 * hiragana are whole kanji written so fast that they flowed, katakana are pieces broken off kanji.
 */

export type KanaScript = 'hira' | 'kata';
export type Row = 'a' | 'k' | 's' | 't' | 'n' | 'h' | 'm' | 'y' | 'r' | 'w' | 'nn' | 'long';
export type Col = 'a' | 'i' | 'u' | 'e' | 'o' | '-';
export type KanaMark = 'plain' | 'dakuten' | 'handakuten' | 'small';

export interface Kana {
  char: string;
  script: KanaScript;
  /** Hepburn, as heard. を is "o". */
  romaji: string;
  row: Row;
  col: Col;
  mark: KanaMark;
  /** the plain sign this one is built on (が → か, っ → つ). Itself for plain signs. */
  base: string;
  /** strokes, KanjiVG count */
  strokes: number;
  /** the kanji it grew out of */
  from: string;
  /** the same sound in the other script */
  twin: string;
}

type Seed = readonly [
  hira: string,
  kata: string,
  romaji: string,
  row: Row,
  col: Col,
  hiraStrokes: number,
  kataStrokes: number,
  hiraFrom: string,
  kataFrom: string,
];

/* prettier-ignore */
const PLAIN: readonly Seed[] = [
  ['あ', 'ア', 'a', 'a', 'a', 3, 2, '安', '阿'],
  ['い', 'イ', 'i', 'a', 'i', 2, 2, '以', '伊'],
  ['う', 'ウ', 'u', 'a', 'u', 2, 3, '宇', '宇'],
  ['え', 'エ', 'e', 'a', 'e', 2, 3, '衣', '江'],
  ['お', 'オ', 'o', 'a', 'o', 3, 3, '於', '於'],
  ['か', 'カ', 'ka', 'k', 'a', 3, 2, '加', '加'],
  ['き', 'キ', 'ki', 'k', 'i', 4, 3, '幾', '幾'],
  ['く', 'ク', 'ku', 'k', 'u', 1, 2, '久', '久'],
  ['け', 'ケ', 'ke', 'k', 'e', 3, 3, '計', '介'],
  ['こ', 'コ', 'ko', 'k', 'o', 2, 2, '己', '己'],
  ['さ', 'サ', 'sa', 's', 'a', 3, 3, '左', '散'],
  ['し', 'シ', 'shi', 's', 'i', 1, 3, '之', '之'],
  ['す', 'ス', 'su', 's', 'u', 2, 2, '寸', '須'],
  ['せ', 'セ', 'se', 's', 'e', 3, 2, '世', '世'],
  ['そ', 'ソ', 'so', 's', 'o', 1, 2, '曽', '曽'],
  ['た', 'タ', 'ta', 't', 'a', 4, 3, '太', '多'],
  ['ち', 'チ', 'chi', 't', 'i', 2, 3, '知', '千'],
  ['つ', 'ツ', 'tsu', 't', 'u', 1, 3, '川', '川'],
  ['て', 'テ', 'te', 't', 'e', 1, 3, '天', '天'],
  ['と', 'ト', 'to', 't', 'o', 2, 2, '止', '止'],
  ['な', 'ナ', 'na', 'n', 'a', 4, 2, '奈', '奈'],
  ['に', 'ニ', 'ni', 'n', 'i', 3, 2, '仁', '二'],
  ['ぬ', 'ヌ', 'nu', 'n', 'u', 2, 2, '奴', '奴'],
  ['ね', 'ネ', 'ne', 'n', 'e', 2, 4, '祢', '祢'],
  ['の', 'ノ', 'no', 'n', 'o', 1, 1, '乃', '乃'],
  ['は', 'ハ', 'ha', 'h', 'a', 3, 2, '波', '八'],
  ['ひ', 'ヒ', 'hi', 'h', 'i', 1, 2, '比', '比'],
  ['ふ', 'フ', 'fu', 'h', 'u', 4, 1, '不', '不'],
  ['へ', 'ヘ', 'he', 'h', 'e', 1, 1, '部', '部'],
  ['ほ', 'ホ', 'ho', 'h', 'o', 4, 4, '保', '保'],
  ['ま', 'マ', 'ma', 'm', 'a', 3, 2, '末', '末'],
  ['み', 'ミ', 'mi', 'm', 'i', 2, 3, '美', '三'],
  ['む', 'ム', 'mu', 'm', 'u', 3, 2, '武', '牟'],
  ['め', 'メ', 'me', 'm', 'e', 2, 2, '女', '女'],
  ['も', 'モ', 'mo', 'm', 'o', 3, 3, '毛', '毛'],
  ['や', 'ヤ', 'ya', 'y', 'a', 3, 2, '也', '也'],
  ['ゆ', 'ユ', 'yu', 'y', 'u', 2, 2, '由', '由'],
  ['よ', 'ヨ', 'yo', 'y', 'o', 2, 3, '与', '与'],
  ['ら', 'ラ', 'ra', 'r', 'a', 2, 2, '良', '良'],
  ['り', 'リ', 'ri', 'r', 'i', 2, 2, '利', '利'],
  ['る', 'ル', 'ru', 'r', 'u', 1, 2, '留', '流'],
  ['れ', 'レ', 're', 'r', 'e', 2, 1, '礼', '礼'],
  ['ろ', 'ロ', 'ro', 'r', 'o', 1, 3, '呂', '呂'],
  ['わ', 'ワ', 'wa', 'w', 'a', 2, 2, '和', '和'],
  ['を', 'ヲ', 'o', 'w', 'o', 3, 3, '遠', '乎'],
  ['ん', 'ン', 'n', 'nn', '-', 1, 2, '无', '尓'],
];

/** plain hira, marked hira, marked kata, romaji, hira strokes, kata strokes */
type MarkSeed = readonly [string, string, string, string, number, number];

/* prettier-ignore */
const DAKUTEN: readonly MarkSeed[] = [
  ['か', 'が', 'ガ', 'ga', 5, 4], ['き', 'ぎ', 'ギ', 'gi', 6, 5], ['く', 'ぐ', 'グ', 'gu', 3, 4], ['け', 'げ', 'ゲ', 'ge', 5, 5], ['こ', 'ご', 'ゴ', 'go', 4, 4],
  ['さ', 'ざ', 'ザ', 'za', 5, 5], ['し', 'じ', 'ジ', 'ji', 3, 5], ['す', 'ず', 'ズ', 'zu', 4, 4], ['せ', 'ぜ', 'ゼ', 'ze', 5, 4], ['そ', 'ぞ', 'ゾ', 'zo', 3, 4],
  ['た', 'だ', 'ダ', 'da', 6, 5], ['ち', 'ぢ', 'ヂ', 'ji', 4, 5], ['つ', 'づ', 'ヅ', 'zu', 3, 5], ['て', 'で', 'デ', 'de', 3, 5], ['と', 'ど', 'ド', 'do', 4, 4],
  ['は', 'ば', 'バ', 'ba', 5, 4], ['ひ', 'び', 'ビ', 'bi', 3, 4], ['ふ', 'ぶ', 'ブ', 'bu', 6, 3], ['へ', 'べ', 'ベ', 'be', 3, 3], ['ほ', 'ぼ', 'ボ', 'bo', 6, 6],
];

/* prettier-ignore */
const HANDAKUTEN: readonly MarkSeed[] = [
  ['は', 'ぱ', 'パ', 'pa', 4, 3], ['ひ', 'ぴ', 'ピ', 'pi', 2, 3], ['ふ', 'ぷ', 'プ', 'pu', 5, 2], ['へ', 'ぺ', 'ペ', 'pe', 2, 2], ['ほ', 'ぽ', 'ポ', 'po', 5, 5],
];

/* prettier-ignore */
const SMALL: readonly MarkSeed[] = [
  ['や', 'ゃ', 'ャ', 'ya', 3, 2], ['ゆ', 'ゅ', 'ュ', 'yu', 2, 2], ['よ', 'ょ', 'ョ', 'yo', 2, 3], ['つ', 'っ', 'ッ', '', 1, 3],
  ['あ', 'ぁ', 'ァ', 'a', 3, 2], ['い', 'ぃ', 'ィ', 'i', 2, 2], ['う', 'ぅ', 'ゥ', 'u', 2, 3], ['え', 'ぇ', 'ェ', 'e', 2, 3], ['お', 'ぉ', 'ォ', 'o', 3, 3],
];

function build(): Kana[] {
  const out: Kana[] = [];
  const plain = new Map<string, Seed>();
  for (const s of PLAIN) {
    const [h, k, romaji, row, col, hs, ks, hf, kf] = s;
    plain.set(h, s);
    out.push({ char: h, script: 'hira', romaji, row, col, mark: 'plain', base: h, strokes: hs, from: hf, twin: k });
    out.push({ char: k, script: 'kata', romaji, row, col, mark: 'plain', base: k, strokes: ks, from: kf, twin: h });
  }
  const add = (seeds: readonly MarkSeed[], mark: KanaMark): void => {
    for (const [base, h, k, romaji, hs, ks] of seeds) {
      const p = plain.get(base);
      if (!p) throw new Error(`kana: no base ${base}`);
      out.push({ char: h, script: 'hira', romaji, row: p[3], col: p[4], mark, base: p[0], strokes: hs, from: p[7], twin: k });
      out.push({ char: k, script: 'kata', romaji, row: p[3], col: p[4], mark, base: p[1], strokes: ks, from: p[8], twin: h });
    }
  };
  add(DAKUTEN, 'dakuten');
  add(HANDAKUTEN, 'handakuten');
  add(SMALL, 'small');
  // Katakana-only signs
  out.push({ char: 'ヴ', script: 'kata', romaji: 'vu', row: 'a', col: 'u', mark: 'dakuten', base: 'ウ', strokes: 5, from: '宇', twin: 'ゔ' });
  out.push({ char: 'ー', script: 'kata', romaji: '', row: 'long', col: '-', mark: 'plain', base: 'ー', strokes: 1, from: '', twin: 'ー' });
  return out;
}

export const KANA: readonly Kana[] = build();

const BY_CHAR: ReadonlyMap<string, Kana> = new Map(KANA.map((k) => [k.char, k]));

export function kana(char: string): Kana | undefined {
  return BY_CHAR.get(char);
}

export const HIRAGANA: readonly Kana[] = KANA.filter((k) => k.script === 'hira');
export const KATAKANA: readonly Kana[] = KANA.filter((k) => k.script === 'kata');

/**
 * Signs whose origin scholars still argue about. The table gives the usual schoolbook answer; the game must not build a story on it.
 * (つ ツ: 川 or 州. ト: 止 or 外. ユ: 由 or 弓. ワ: 和 or a ring. ン: 尓 or just a mark. ケ: 介 or 个. ニ: 二 or 仁. マ: 末 or 万.)
 */
export const ORIGIN_UNCERTAIN: readonly string[] = ['つ', 'ツ', 'ト', 'ユ', 'ワ', 'ン', 'ケ', 'ニ', 'マ', 'サ'];

/** The 5-column chart the Leafbook fills in. Holes are ''. */
export const CHART_ROWS: ReadonlyArray<{ row: Row; hira: readonly string[]; kata: readonly string[] }> = [
  { row: 'a', hira: ['あ', 'い', 'う', 'え', 'お'], kata: ['ア', 'イ', 'ウ', 'エ', 'オ'] },
  { row: 'k', hira: ['か', 'き', 'く', 'け', 'こ'], kata: ['カ', 'キ', 'ク', 'ケ', 'コ'] },
  { row: 's', hira: ['さ', 'し', 'す', 'せ', 'そ'], kata: ['サ', 'シ', 'ス', 'セ', 'ソ'] },
  { row: 't', hira: ['た', 'ち', 'つ', 'て', 'と'], kata: ['タ', 'チ', 'ツ', 'テ', 'ト'] },
  { row: 'n', hira: ['な', 'に', 'ぬ', 'ね', 'の'], kata: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'] },
  { row: 'h', hira: ['は', 'ひ', 'ふ', 'へ', 'ほ'], kata: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'] },
  { row: 'm', hira: ['ま', 'み', 'む', 'め', 'も'], kata: ['マ', 'ミ', 'ム', 'メ', 'モ'] },
  { row: 'y', hira: ['や', '', 'ゆ', '', 'よ'], kata: ['ヤ', '', 'ユ', '', 'ヨ'] },
  { row: 'r', hira: ['ら', 'り', 'る', 'れ', 'ろ'], kata: ['ラ', 'リ', 'ル', 'レ', 'ロ'] },
  { row: 'w', hira: ['わ', '', '', '', 'を'], kata: ['ワ', '', '', '', 'ヲ'] },
  { row: 'nn', hira: ['ん', '', '', '', ''], kata: ['ン', '', '', '', ''] },
];

/**
 * How much the katakana looks like its hiragana twin.
 * same  = you can read it already · close = you will guess it · kin = a piece is recognisable
 * Pairs not listed here look unrelated.
 */
export const TWIN_SHAPES: ReadonlyArray<{ hira: string; kata: string; likeness: 'same' | 'close' | 'kin' }> = [
  { hira: 'へ', kata: 'ヘ', likeness: 'same' },
  { hira: 'り', kata: 'リ', likeness: 'same' },
  { hira: 'か', kata: 'カ', likeness: 'close' },
  { hira: 'き', kata: 'キ', likeness: 'close' },
  { hira: 'う', kata: 'ウ', likeness: 'close' },
  { hira: 'こ', kata: 'コ', likeness: 'close' },
  { hira: 'せ', kata: 'セ', likeness: 'close' },
  { hira: 'に', kata: 'ニ', likeness: 'close' },
  { hira: 'も', kata: 'モ', likeness: 'close' },
  { hira: 'や', kata: 'ヤ', likeness: 'close' },
  { hira: 'め', kata: 'メ', likeness: 'kin' },
  { hira: 'ぬ', kata: 'ヌ', likeness: 'kin' },
  { hira: 'ら', kata: 'ラ', likeness: 'kin' },
  { hira: 'れ', kata: 'レ', likeness: 'kin' },
  { hira: 'と', kata: 'ト', likeness: 'kin' },
  { hira: 'て', kata: 'テ', likeness: 'kin' },
  { hira: 'の', kata: 'ノ', likeness: 'kin' },
  { hira: 'ひ', kata: 'ヒ', likeness: 'kin' },
  { hira: 'ほ', kata: 'ホ', likeness: 'kin' },
  { hira: 'つ', kata: 'ツ', likeness: 'kin' },
];

/** Groups a learner mixes up. Never make two members of a group the wrong answers of the same early puzzle. */
export const LOOK_ALIKES: ReadonlyArray<{ script: KanaScript; group: readonly string[]; tell: string }> = [
  { script: 'hira', group: ['さ', 'き', 'ち'], tell: 'き has two bars, さ has one, ち bulges the other way.' },
  { script: 'hira', group: ['ね', 'れ', 'わ'], tell: 'ね ends in a loop, れ kicks out, わ curls in.' },
  { script: 'hira', group: ['ぬ', 'め'], tell: 'ぬ has a loop at the end, め does not.' },
  { script: 'hira', group: ['る', 'ろ'], tell: 'る has a loop at the end, ろ stays open.' },
  { script: 'hira', group: ['は', 'ほ', 'ま', 'け'], tell: 'ほ has a lid, は does not. ま has no left wall. け has no loop.' },
  { script: 'hira', group: ['い', 'り'], tell: 'い is wide and short, り is narrow and long.' },
  { script: 'hira', group: ['た', 'に', 'こ'], tell: 'こ is two strokes. に adds a wall, た adds a cross.' },
  { script: 'hira', group: ['う', 'つ', 'ら', 'ろ'], tell: 'つ has nothing on top, う has a small roof.' },
  { script: 'hira', group: ['あ', 'お'], tell: 'お has a loose dot at the top right.' },
  { script: 'hira', group: ['く', 'へ', 'し'], tell: 'く points left, へ points up, し hooks to the right.' },
  { script: 'kata', group: ['シ', 'ツ'], tell: 'シ: the dots stack up and the sweep rises. ツ: the dots stand in a row and the sweep falls.' },
  { script: 'kata', group: ['ソ', 'ン', 'リ', 'ノ'], tell: 'ソ falls, ン rises. The same trick as ツ and シ.' },
  { script: 'kata', group: ['ク', 'ケ', 'タ', 'ワ', 'フ'], tell: 'タ has an extra dash inside. ワ has a short left wall. フ is one stroke.' },
  { script: 'kata', group: ['コ', 'ユ', 'ヨ', 'ロ', 'エ'], tell: 'ユ sticks out at the foot. ヨ has a middle bar. ロ is closed.' },
  { script: 'kata', group: ['ア', 'マ', 'ム'], tell: 'マ is short and points down, ア has a long leg, ム sits flat.' },
  { script: 'kata', group: ['ス', 'ヌ', 'フ'], tell: 'ス has a leg on the side, ヌ is crossed.' },
  { script: 'kata', group: ['チ', 'テ', 'ナ'], tell: 'テ has two flat bars. チ has a slanted hat and a stem through it.' },
  { script: 'kata', group: ['ナ', 'メ'], tell: 'ナ is upright, メ leans.' },
  { script: 'kata', group: ['ル', 'レ'], tell: 'ル has a second leg.' },
  { script: 'kata', group: ['ウ', 'ワ', 'ラ', 'ヲ'], tell: 'ウ wears a small post on top.' },
  { script: 'kata', group: ['オ', 'ホ', 'ネ'], tell: 'ホ has two free legs, オ has one.' },
  { script: 'kata', group: ['ニ', 'ミ', 'ハ'], tell: 'ニ is two level bars, ミ is three slanted ones.' },
];

/**
 * Katakana that look like kanji. In print some are nearly identical.
 * `related` is true when the likeness is not an accident: the kana was cut from that very kanji.
 */
export const KANA_KANJI_TWINS: ReadonlyArray<{ kana: string; kanji: string; meaning: string; related: boolean }> = [
  { kana: 'カ', kanji: '力', meaning: 'strength', related: true }, // カ is the left half of 加, which is 力 + 口
  { kana: 'ロ', kanji: '口', meaning: 'mouth', related: true }, // ロ is one of the two 口 of 呂
  { kana: 'ニ', kanji: '二', meaning: 'two', related: true }, // or from 仁, whose right half is 二: the same two lines either way
  { kana: 'ハ', kanji: '八', meaning: 'eight', related: true },
  { kana: 'ミ', kanji: '三', meaning: 'three', related: true },
  { kana: 'チ', kanji: '千', meaning: 'thousand', related: true },
  { kana: 'タ', kanji: '夕', meaning: 'evening', related: true }, // タ is the top half of 多, which is 夕 twice
  { kana: 'エ', kanji: '工', meaning: 'craft', related: true }, // エ is the right half of 江, which is 氵 + 工
  { kana: 'ト', kanji: '卜', meaning: 'omen', related: false },
  { kana: 'オ', kanji: '才', meaning: 'talent', related: false },
  { kana: 'ー', kanji: '一', meaning: 'one', related: false },
];

/** One kanji, three scripts. The Three Elders scene: worn smooth by the river, chipped off by the lanterns. All history. */
export const ONE_STONE: ReadonlyArray<{ kanji: string; hira: string; kata: string; piece: string }> = [
  { kanji: '女', hira: 'め', kata: 'メ', piece: 'the two crossing strokes' },
  { kanji: '加', hira: 'か', kata: 'カ', piece: 'the left half' },
  { kanji: '己', hira: 'こ', kata: 'コ', piece: 'the top' },
  { kanji: '天', hira: 'て', kata: 'テ', piece: 'the first three strokes' },
  { kanji: '毛', hira: 'も', kata: 'モ', piece: 'the lower part' },
  { kanji: '利', hira: 'り', kata: 'リ', piece: 'the right half' },
  { kanji: '世', hira: 'せ', kata: 'セ', piece: 'the main strokes' },
];

/** Katakana cut from very simple kanji, whose hiragana twin grew from another one. For the spring-and-hammer toy: the hammer works, the spring does not. */
export const ONE_CHIP: ReadonlyArray<{ kanji: string; kata: string }> = [
  { kanji: '三', kata: 'ミ' },
  { kanji: '八', kata: 'ハ' },
  { kanji: '千', kata: 'チ' },
  { kanji: '二', kata: 'ニ' },
];

/** ゛ on or off. か ⇄ が. Returns the same sign when it cannot take raindrops. */
export function withRaindrops(char: string): string {
  return MARKED.get(`${plainOf(char)}:dakuten`) ?? char;
}

/** ゜ は ⇄ ぱ. Returns the same sign when it cannot take a bubble. */
export function withBubble(char: string): string {
  return MARKED.get(`${plainOf(char)}:handakuten`) ?? char;
}

/** Strips ゛ and ゜: が → か, ぱ → は. Small signs stay small. */
export function plainOf(char: string): string {
  const k = BY_CHAR.get(char);
  if (!k || k.mark === 'small') return char;
  return k.base;
}

const MARKED: ReadonlyMap<string, string> = new Map(
  KANA.filter((k) => k.mark === 'dakuten' || k.mark === 'handakuten').map((k) => [`${k.base}:${k.mark}`, k.char]),
);

/** Same sounds, other script. Anything that is not kana is left alone. ー has no hiragana form and stays. */
export function toHira(text: string): string {
  let out = '';
  for (const c of text) out += BY_CHAR.get(c)?.script === 'kata' ? BY_CHAR.get(c)?.twin ?? c : c;
  return out;
}

export function toKata(text: string): string {
  let out = '';
  for (const c of text) out += BY_CHAR.get(c)?.script === 'hira' ? BY_CHAR.get(c)?.twin ?? c : c;
  return out;
}

export function isHira(c: string): boolean {
  return BY_CHAR.get(c)?.script === 'hira';
}
export function isKata(c: string): boolean {
  return BY_CHAR.get(c)?.script === 'kata';
}
/** CJK ideographs (the block all our kanji live in), plus 々 */
export function isKanji(c: string): boolean {
  const n = c.codePointAt(0) ?? 0;
  return (n >= 0x4e00 && n <= 0x9fff) || (n >= 0x3400 && n <= 0x4dbf) || c === '々';
}

/**
 * Writing from top to bottom (milestones, the envelope, the Letter).
 * bar   = turn by 90°: ー becomes an upright stroke. Same for 〜 … and brackets
 * small = small signs sit in the upper right of their cell, not the lower left: ッ ャ ュ ョ ァ …
 * corner = 、 and 。 sit in the upper right corner
 */
export type VerticalForm = 'plain' | 'bar' | 'small' | 'corner';
export function verticalForm(c: string): VerticalForm {
  if ('ー〜…「」（）'.includes(c)) return 'bar';
  if ('、。'.includes(c)) return 'corner';
  return BY_CHAR.get(c)?.mark === 'small' ? 'small' : 'plain';
}
