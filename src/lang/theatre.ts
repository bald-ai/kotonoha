/**
 * The Paper Theatre (kamishibai): the tiles, all in hiragana.
 * readSentence(theatreTiles(['neko', 'ga', 'sakana', 'o', 'taberu'])) → "The cat eats the fish."
 * Whatever is grammatical gets played, however silly. See sentence.ts for the rules.
 */
import { PARTICLES, readSentence, type AdjTile, type CopulaTile, type LikeTile, type NounTile, type SentenceResult, type Tile, type VerbTile } from './sentence';

const being = (id: string, kana: string, en: string, more: Partial<NounTile> = {}): NounTile => ({ kind: 'noun', id, kana, en, article: 'a', alive: true, ...more });
const thing = (id: string, kana: string, en: string, more: Partial<NounTile> = {}): NounTile => ({ kind: 'noun', id, kana, en, article: 'a', alive: false, ...more });

export const PUPPETS: readonly NounTile[] = [
  being('neko', 'ねこ', 'cat'),
  being('inu', 'いぬ', 'dog'),
  being('kitsune', 'きつね', 'fox'),
  being('kaeru', 'かえる', 'frog'),
  being('sakana', 'さかな', 'fish'),
  being('kuma', 'くま', 'bear'),
  being('tori', 'とり', 'bird'),
  being('obake', 'おばけ', 'ghost'),
  /** the puppet with the red scarf */
  being('anata', 'あなた', 'you', { article: '' }),
];

export const PROPS: readonly NounTile[] = [
  thing('ringo', 'りんご', 'apple'),
  thing('onigiri', 'おにぎり', 'rice ball'),
  thing('hana', 'はな', 'flower'),
  thing('kasa', 'かさ', 'umbrella'),
  thing('hako', 'はこ', 'box', { at: 'in' }),
  thing('fune', 'ふね', 'boat', { at: 'on' }),
  thing('ie', 'いえ', 'house', { at: 'in', height: 'tall' }),
  thing('tsuki', 'つき', 'moon', { article: 'the', at: 'on', height: 'high', sky: true }),
  thing('yama', 'やま', 'mountain', { at: 'on', height: 'high' }),
  thing('kawa', 'かわ', 'river', { at: 'in' }),
  thing('hon', 'ほん', 'book', { at: 'in' }),
];

/** はこの なかに, いえの うえに, はしの したに */
export const SPOTS: readonly NounTile[] = [
  thing('naka', 'なか', 'the inside', { article: 'the', spot: 'in' }),
  thing('ue', 'うえ', 'the top', { article: 'the', spot: 'on' }),
  thing('shita', 'した', 'the space under', { article: 'the', spot: 'under' }),
];

export const ACTIONS: readonly VerbTile[] = [
  { kind: 'verb', id: 'taberu', kana: 'たべる', en: ['eats', 'eat'], object: true },
  { kind: 'verb', id: 'miru', kana: 'みる', en: ['looks at', 'look at'], object: true, objectless: 'something' },
  { kind: 'verb', id: 'oikakeru', kana: 'おいかける', en: ['chases', 'chase'], object: true, objectless: 'somebody' },
  { kind: 'verb', id: 'ageru', kana: 'あげる', en: ['gives', 'give'], object: true, goal: 'to', objectless: 'something' },
  { kind: 'verb', id: 'noru', kana: 'のる', en: ['climbs', 'climb'], goal: 'on' },
  { kind: 'verb', id: 'kakureru', kana: 'かくれる', en: ['hides', 'hide'], goal: 'in', together: true },
  { kind: 'verb', id: 'hairu', kana: 'はいる', en: ['goes', 'go'], goal: 'into', together: true },
  { kind: 'verb', id: 'yomu', kana: 'よむ', en: ['reads', 'read'], object: true },
  { kind: 'verb', id: 'kaku', kana: 'かく', en: ['draws', 'draw'], object: true, enFor: { hon: ['writes', 'write'] } },
  { kind: 'verb', id: 'odoru', kana: 'おどる', en: ['dances', 'dance'], together: true },
  { kind: 'verb', id: 'neru', kana: 'ねる', en: ['sleeps', 'sleep'], together: true },
  { kind: 'verb', id: 'iru', kana: 'いる', en: ['is', 'are'], goal: 'be', together: true },
  { kind: 'verb', id: 'aru', kana: 'ある', en: ['is', 'are'], goal: 'be' },
];

export const SUKI: LikeTile = { kind: 'like', id: 'suki', kana: 'すき', kanji: '好き' };

export const THEATRE_ADJS: readonly AdjTile[] = [
  { kind: 'adj', id: 'chiisai', kana: 'ちいさい', kanji: '小さい', en: 'small' },
  { kind: 'adj', id: 'ookii', kana: 'おおきい', kanji: '大きい', en: 'big' },
];

/** The backdrop is set with kanji cards, not with the sentence. These are the ones the theatre owns. */
export const BACKDROPS = {
  朝: 'morning', 夜: 'night', 雪: 'snow', 雨: 'rain', 山: 'mountain', 川: 'river', 森: 'forest', 月: 'moon',
} as const;

const DESU: CopulaTile = { kind: 'copula', id: 'desu', kana: 'です' };

export const THEATRE_TILES: ReadonlyMap<string, Tile> = new Map<string, Tile>(
  [...PUPPETS, ...PROPS, ...SPOTS, ...ACTIONS, SUKI, ...THEATRE_ADJS, ...Object.values(PARTICLES), DESU].map((t) => [t.id, t]),
);

export function theatreTiles(ids: readonly string[]): Tile[] {
  return ids.map((id) => {
    const t = THEATRE_TILES.get(id);
    if (!t) throw new Error(`theatre: no tile "${id}"`);
    return t;
  });
}

export function play(ids: readonly string[]): SentenceResult {
  return readSentence(theatreTiles(ids));
}

/**
 * Two sentences the theatre should never forget to reward, whichever puppets the puzzle asks for.
 * The real fox watches the show from the edge of the stage.
 */
export const TENDER: ReadonlyArray<{ tiles: readonly string[]; japanese: string; english: string }> = [
  { tiles: ['kitsune', 'wa', 'anata', 'ga', 'suki'], japanese: 'きつねは あなたが すき', english: 'The fox likes you.' },
  { tiles: ['anata', 'wa', 'kitsune', 'ga', 'suki'], japanese: 'あなたは きつねが すき', english: 'You like the fox.' },
];
