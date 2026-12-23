/**
 * The Steles: sentences carved in stone, in all three scripts at once. Change a word and the world obeys.
 *
 * Tile sets, ready-made sentence pairs that are natural Japanese, and what goes amusingly wrong.
 * 高い is the trap: a mountain or a tree is high, but water that is 高い is EXPENSIVE (twist 'price-tag').
 */
import { PARTICLES, readSentence, sentenceText, type AdjTile, type CopulaTile, type LikeTile, type NounTile, type SentenceResult, type Tile, type VerbTile } from './sentence';

const being = (id: string, kanji: string, kana: string, en: string, more: Partial<NounTile> = {}): NounTile => ({ kind: 'noun', id, kana, ...(kanji ? { kanji } : {}), en, article: 'a', alive: true, ...more });
const thing = (id: string, kanji: string, kana: string, en: string, more: Partial<NounTile> = {}): NounTile => ({ kind: 'noun', id, kana, ...(kanji ? { kanji } : {}), en, article: 'a', alive: false, ...more });

export const STELE_NOUNS: readonly NounTile[] = [
  thing('yama', '山', 'やま', 'mountain', { at: 'on', height: 'high' }),
  thing('kawa', '川', 'かわ', 'river', { at: 'in' }),
  thing('ki', '木', 'き', 'tree', { at: 'in', height: 'tall' }),
  thing('mori', '森', 'もり', 'forest', { at: 'in' }),
  thing('ishi', '石', 'いし', 'stone', { at: 'on' }),
  thing('hashi', '橋', 'はし', 'bridge', { at: 'on', height: 'high' }),
  thing('mon', '門', 'もん', 'gate', { at: 'at', height: 'tall' }),
  thing('shima', '島', 'しま', 'island', { at: 'on' }),
  thing('tsuki', '月', 'つき', 'moon', { article: 'the', at: 'on', height: 'high', sky: true }),
  thing('hi', '日', 'ひ', 'sun', { article: 'the', at: 'on', height: 'high', sky: true }),
  thing('kumo', '雲', 'くも', 'cloud', { at: 'on', height: 'high', sky: true }),
  thing('mizu', '水', 'みず', 'water', { article: 'some', at: 'in', sizeless: true }),
  thing('koori', '氷', 'こおり', 'ice', { article: 'some', at: 'on', sizeless: true }),
  thing('yuki', '雪', 'ゆき', 'snow', { article: 'some', at: 'in', sizeless: true }),
  thing('ame', '雨', 'あめ', 'rain', { article: 'some', at: 'in', sizeless: true }),
  thing('tane', '', 'たね', 'seed', { at: 'in' }),
  thing('hana', '花', 'はな', 'flower', { at: 'on' }),
  thing('kami', '紙', 'かみ', 'paper', { article: 'some', at: 'on', sizeless: true }),
  thing('tegami', '手紙', 'てがみ', 'letter', { at: 'in' }),
  being('hito', '人', 'ひと', 'person'),
  being('tori', '鳥', 'とり', 'bird'),
  being('kitsune', '', 'きつね', 'fox'),
  being('anata', '', 'あなた', 'you', { article: '' }),
  thing('ima', '今', 'いま', 'now', { article: '', time: true }),
  thing('haru', '春', 'はる', 'spring', { article: '', time: true }),
  thing('natsu', '夏', 'なつ', 'summer', { article: '', time: true }),
  thing('aki', '秋', 'あき', 'autumn', { article: '', time: true }),
  thing('fuyu', '冬', 'ふゆ', 'winter', { article: '', time: true }),
  thing('asa', '朝', 'あさ', 'morning', { article: '', time: true }),
  thing('yoru', '夜', 'よる', 'night', { article: '', time: true }),
  thing('ue', '上', 'うえ', 'the top', { article: 'the', spot: 'on' }),
  thing('shita', '下', 'した', 'the space under', { article: 'the', spot: 'under' }),
  thing('naka', '中', 'なか', 'the inside', { article: 'the', spot: 'in' }),
];

export const STELE_ADJS: readonly AdjTile[] = [
  { kind: 'adj', id: 'ookii', kana: 'おおきい', kanji: '大きい', en: 'big' },
  { kind: 'adj', id: 'chiisai', kana: 'ちいさい', kanji: '小さい', en: 'small' },
  { kind: 'adj', id: 'takai', kana: 'たかい', kanji: '高い', en: 'high' },
  { kind: 'adj', id: 'hikui', kana: 'ひくい', kanji: '低い', en: 'low' },
  { kind: 'adj', id: 'akarui', kana: 'あかるい', kanji: '明るい', en: 'bright' },
];

export const STELE_VERBS: readonly VerbTile[] = [
  { kind: 'verb', id: 'aru', kana: 'ある', en: ['is', 'are'], goal: 'be' },
  { kind: 'verb', id: 'iru', kana: 'いる', en: ['is', 'are'], goal: 'be', together: true },
  { kind: 'verb', id: 'naru', kana: 'なる', en: ['becomes', 'become'], goal: 'become' },
];

const SUKI: LikeTile = { kind: 'like', id: 'suki', kana: 'すき', kanji: '好き' };
const DESU: CopulaTile = { kind: 'copula', id: 'desu', kana: 'です' };

export const STELE_TILES: ReadonlyMap<string, Tile> = new Map<string, Tile>(
  [...STELE_NOUNS, ...STELE_ADJS, ...STELE_VERBS, SUKI, DESU, ...Object.values(PARTICLES)].map((t) => [t.id, t]),
);

export function steleTiles(ids: readonly string[]): Tile[] {
  return ids.map((id) => {
    const t = STELE_TILES.get(id);
    if (!t) throw new Error(`steles: no tile "${id}"`);
    return t;
  });
}

export function carve(ids: readonly string[]): SentenceResult {
  return readSentence(steleTiles(ids));
}

/** Text on the stone, with kanji. */
export function steleText(ids: readonly string[]): string {
  return sentenceText(steleTiles(ids), true);
}

/**
 * Before → after. Both sides are natural Japanese, one tile changes, and the change is something the world can show.
 * Pick from these for puzzles. `spoiler`: only at the Elders or later.
 */
/** Sentences the garden (IV-1) writes or carries by itself. All natural. */
export const GARDEN_SENTENCES: ReadonlyArray<readonly string[]> = [
  ['haru', 'mo', 'fuyu', 'mo', 'aru'],
  ['haru', 'mo', 'natsu', 'mo', 'aki', 'mo', 'fuyu', 'mo', 'aru'],
  ['naka', 'ni', 'tane', 'ga', 'aru'],
  ['mizu', 'ga', 'koori', 'ni', 'naru'],
  ['koori', 'ga', 'mizu', 'ni', 'naru'],
  ['tane', 'ga', 'ki', 'ni', 'naru'],
  ['ki', 'wa', 'takai'],
];

export const STELE_PAIRS: ReadonlyArray<{ id: string; from: readonly string[]; to: readonly string[]; world: string; spoiler?: true }> = [
  { id: 'river', from: ['kawa', 'wa', 'ookii'], to: ['kawa', 'wa', 'chiisai'], world: 'the river shrinks to a brook you can step over' },
  { id: 'peak', from: ['yama', 'wa', 'takai'], to: ['yama', 'wa', 'hikui'], world: 'the peak sinks until you can walk across it' },
  { id: 'bridge', from: ['hashi', 'wa', 'hikui'], to: ['hashi', 'wa', 'takai'], world: 'the bridge rises out of the water' },
  { id: 'moon', from: ['tsuki', 'wa', 'takai'], to: ['tsuki', 'wa', 'hikui'], world: 'the moon comes down like a lift: step on' },
  { id: 'cloud', from: ['kumo', 'wa', 'takai'], to: ['kumo', 'wa', 'hikui'], world: 'the clouds sink and become a floor' },
  { id: 'season', from: ['ima', 'wa', 'fuyu', 'desu'], to: ['ima', 'wa', 'haru', 'desu'], world: 'spring, from the stele outwards' },
  { id: 'dawn', from: ['ima', 'wa', 'yoru', 'desu'], to: ['ima', 'wa', 'asa', 'desu'], world: 'the sun comes up. The last morning' },
  { id: 'statue', from: ['ishi', 'ga', 'aru'], to: ['ishi', 'ga', 'iru'], world: 'the stone opens its eyes' },
  { id: 'where', from: ['tsuki', 'wa', 'yama', 'no', 'ue', 'ni', 'aru'], to: ['tsuki', 'wa', 'mizu', 'no', 'naka', 'ni', 'aru'], world: 'the moon drops into the lake and lights it from below' },
  { id: 'icebridge', from: ['mizu', 'ga', 'aru'], to: ['koori', 'ga', 'aru'], world: 'the water freezes' },
  { id: 'winterspring', from: ['fuyu', 'ga', 'haru', 'ni', 'naru'], to: ['haru', 'ga', 'fuyu', 'ni', 'naru'], world: 'the year turns the other way round' },
  { id: 'become', from: ['ishi', 'ga', 'yama', 'ni', 'naru'], to: ['ishi', 'ga', 'hana', 'ni', 'naru'], world: 'the boulder in your way becomes a flower' },
  { id: 'letter', from: ['kitsune', 'wa', 'kitsune', 'desu'], to: ['kitsune', 'wa', 'tegami', 'desu'], world: 'the fox unfolds', spoiler: true },
];
