/**
 * Counting in the lost property office (a3.office, docs/EXPANSION.md §5.2). Japanese cannot count a thing without saying what shape it has.
 * Checked in docs/REVIEW-JA-3.md §4. Beru says the number, she sees the sign.
 */
import { toKata } from './kana';
import { toRomaji } from './romaji';

export interface Counter {
  sign: string;
  /** one, two, three … as they are really said. The sound changes are the rule, not the exception */
  says: readonly string[];
  /** what it counts, for the notebook */
  counts: string;
}

/* prettier-ignore */
export const COUNTERS: readonly Counter[] = [
  { sign: '枚', says: ['いちまい', 'にまい', 'さんまい'], counts: 'flat things: paper, plates, shirts, blankets' },
  { sign: '本', says: ['いっぽん', 'にほん', 'さんぼん'], counts: 'long, thin things: umbrellas, bottles, pencils, trumpets' },
  // twice as many as the others: at the end he counts umbrellas until he stops counting
  { sign: '羽', says: ['いちわ', 'にわ', 'さんわ', 'よんわ', 'ごわ', 'ろくわ', 'ななわ', 'はちわ', 'きゅうわ', 'じゅうわ'], counts: 'birds, and rabbits' },
  { sign: '杯', says: ['いっぱい', 'にはい', 'さんばい'], counts: 'cups and bowls of something. And squid, and crabs' },
  { sign: '匹', says: ['いっぴき', 'にひき', 'さんびき'], counts: 'small animals: cats, frogs, fish' },
  { sign: '人', says: ['ひとり', 'ふたり', 'さんにん'], counts: 'people' },
  { sign: '台', says: ['いちだい', 'にだい', 'さんだい'], counts: 'machines, and things on legs: pianos, sledges, beds' },
  { sign: '冊', says: ['いっさつ', 'にさつ', 'さんさつ'], counts: 'books and notebooks' },
  { sign: '足', says: ['いっそく', 'にそく', 'さんぞく'], counts: 'pairs of shoes and socks' },
  { sign: '頭', says: ['いっとう', 'にとう', 'さんとう'], counts: 'big animals. And butterflies' },
];
const BY_SIGN: ReadonlyMap<string, Counter> = new Map(COUNTERS.map((c) => [c.sign, c]));

/** How Beru calls it: counted('本', 1) → { kata: 'イッポン', romaji: 'ippon' }. */
export function counted(sign: string, n = 1): { kata: string; romaji: string } | undefined {
  const s = BY_SIGN.get(sign)?.says[n - 1];
  return s === undefined ? undefined : { kata: toKata(s), romaji: toRomaji(s) };
}

export interface LostThing {
  id: string;
  /** how the Lantern Folk write it */
  kata: string;
  romaji: string;
  meaning: string;
  /** every right answer. The first one is the one Beru would give */
  right: readonly string[];
  note?: string;
}
type Row = readonly [id: string, kata: string, romaji: string, meaning: string, right: string, note?: string];

/* prettier-ignore */
const THINGS: readonly Row[] = [
  ['trumpet', 'トランペット', 'toranpetto', 'a trumpet', '本'],
  ['ski', 'スキー', 'sukii', 'one ski', '本'],
  ['pencil', 'エンピツ', 'enpitsu', 'a pencil', '本'],
  ['bottle', 'ビン', 'bin', 'a bottle', '本'],
  ['candle', 'ロウソク', 'rousoku', 'a candle', '本'],
  ['carrot', 'ニンジン', 'ninjin', 'a carrot', '本'],
  ['scarf', 'マフラー', 'mafuraa', 'a scarf', '本 枚', 'Long, or flat? Both. Beru has written a letter about it.'],
  ['necktie', 'ネクタイ', 'nekutai', 'a necktie', '本'],
  ['flute', 'フエ', 'fue', 'a flute', '本'],
  ['stick', 'ツエ', 'tsue', 'a walking stick', '本'],
  ['flower', 'ハナ', 'hana', 'a flower', '本'],
  ['tuna', 'マグロ', 'maguro', 'a tuna', '本 匹', 'As long as it swims it is 匹. On the market it is 本.'],
  ['ticket', 'キップ', 'kippu', 'a ticket', '枚'],
  ['handkerchief', 'ハンカチ', 'hankachi', 'a handkerchief', '枚'],
  ['plate', 'サラ', 'sara', 'a plate', '枚'],
  ['shirt', 'シャツ', 'shatsu', 'a shirt', '枚'],
  ['record', 'レコード', 'rekoodo', 'a record', '枚'],
  ['photo', 'シャシン', 'shashin', 'a photograph', '枚'],
  ['blanket', 'モウフ', 'moufu', 'a blanket', '枚'],
  ['coffee', 'コーヒー', 'koohii', 'a cup of coffee', '杯'],
  ['soup', 'スープ', 'suupu', 'a bowl of soup', '杯'],
  ['squid', 'イカ', 'ika', 'a squid', '杯 匹', 'Counted in cups, because once it is dried it looks like one. That is one explanation.'],
  ['crab', 'カニ', 'kani', 'a crab', '杯 匹'],
  ['frog', 'カエル', 'kaeru', 'a frog', '匹'],
  ['goldfish', 'キンギョ', 'kingyo', 'a goldfish', '匹'],
  ['turtle', 'カメ', 'kame', 'a turtle', '匹'],
  ['butterfly', 'チョウ', 'chou', 'a butterfly', '匹 頭', 'People who study them count them like elephants. Really.'],
  ['rabbit', 'ウサギ', 'usagi', 'a rabbit', '羽 匹'],
  ['owl', 'フクロウ', 'fukurou', 'an owl', '羽'],
  ['penguin', 'ペンギン', 'pengin', 'a penguin', '羽', 'It cannot fly. It is counted as if it could.'],
  ['crane', 'オリヅル', 'orizuru', 'a paper crane', '羽'],
  ['elephant', 'ゾウ', 'zou', 'an elephant', '頭'],
  ['horse', 'ウマ', 'uma', 'a horse', '頭'],
  ['boots', 'ブーツ', 'buutsu', 'a pair of boots', '足'],
  ['socks', 'クツシタ', 'kutsushita', 'a pair of socks', '足'],
  ['book', 'ホン', 'hon', 'a book', '冊'],
  ['notebook', 'ノート', 'nooto', 'a notebook', '冊'],
  ['piano', 'ピアノ', 'piano', 'a piano', '台'],
  ['camera', 'カメラ', 'kamera', 'a camera', '台'],
  ['sledge', 'ソリ', 'sori', 'a sledge', '台'],
];
/**
 * What comes down the chute. Never in it: hats, balls, eggs, bags, teddy bears (counted with other words, which are not in this game) and
 * mittens (they look like a case for 足, and are not: 足 is only for feet).
 */
export const LOST_THINGS: readonly LostThing[] = THINGS.map(([id, kata, romaji, meaning, right, note]) => (note === undefined ? { id, kata, romaji, meaning, right: right.split(' ') } : { id, kata, romaji, meaning, right: right.split(' '), note }));
/** Is this how one counts it? */
export const countsRight = (thing: LostThing, sign: string): boolean => thing.right.includes(sign);
