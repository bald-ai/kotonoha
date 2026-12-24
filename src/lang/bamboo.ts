/**
 * The bamboo wood (a2.bamboo): what can stand in the clearing, and how a tanuki who is hiding there gives himself away.
 * Design: docs/EXPANSION.md §5.1. Every string was read one by one (docs/REVIEW-JA-3.md §3): none is rude, none is true by accident.
 *
 * Two rules that keep the game fair for somebody who reads Japanese:
 *   1. No thing has a た in its real name. So a た is always one too many.
 *   2. A wrong label must be wrong in EVERY sense. かめ is a tortoise and a big jar, かさ an umbrella and the top of a mushroom:
 *      `also` lists what would be true as well. Ask `mayWear(label, thing)`.
 */
export interface Hideout {
  id: string;
  kana: string;
  romaji: string;
  meaning: string;
  /** His name with one た too many. The first one is the plainest. Some are words or family names by themselves: see TA_JOKES */
  ta: readonly [string, string];
  /** Two drops too many, or missing. Absent where no sign can take or lose them, or where the result would not be nice */
  drops?: string;
  /** Other names in this list that are true for this thing, too */
  also?: readonly string[];
  /** Where a frog can say he is: X の なか, X の うえ, X の した */
  spots: readonly Spot[];
}
export type Spot = 'なか' | 'うえ' | 'した';

const IN: readonly Spot[] = ['なか'], ON: readonly Spot[] = ['うえ'], INON: readonly Spot[] = ['なか', 'うえ'], UNDER: readonly Spot[] = ['した', 'うえ'];
type Row = readonly [id: string, kana: string, romaji: string, meaning: string, ta: readonly [string, string], drops: string, spots: readonly Spot[], also?: readonly string[]];

/* prettier-ignore */
const ROWS: readonly Row[] = [
  ['stone', 'いし', 'ishi', 'stone', ['いたし', 'いした'], 'いじ', ON],
  ['turtle', 'かめ', 'kame', 'tortoise', ['かため', 'たかめ'], 'がめ', UNDER],
  ['umbrella', 'かさ', 'kasa', 'umbrella', ['かたさ', 'たかさ'], 'がさ', ['なか', 'した']],
  ['jar', 'つぼ', 'tsubo', 'jar', ['つたぼ', 'つぼた'], 'つほ', INON, ['かめ']],
  ['lantern', 'とうろう', 'tourou', 'stone lantern', ['とうたろう', 'とうろうた'], 'どうろう', UNDER, ['いし']],
  ['box', 'はこ', 'hako', 'box', ['はたこ', 'たはこ'], 'ばこ', INON],
  ['chair', 'いす', 'isu', 'chair', ['いたす', 'たいす'], 'いず', UNDER],
  ['boat', 'ふね', 'fune', 'boat', ['ふたね', 'ふねた'], 'ぶね', INON],
  ['house', 'いえ', 'ie', 'house', ['いたえ', 'いえた'], '', INON],
  ['castle', 'しろ', 'shiro', 'castle', ['たしろ', 'しろた'], 'じろ', INON, ['いえ']],
  ['key', 'かぎ', 'kagi', 'key', ['たかぎ', 'かたぎ'], 'かき', []],
  ['sieve', 'ざる', 'zaru', 'bamboo sieve', ['ざたる', 'ざるた'], 'さる', UNDER],
  ['shoes', 'くつ', 'kutsu', 'shoes', ['くたつ', 'くつた'], 'ぐつ', IN],
  ['book', 'ほん', 'hon', 'book', ['ほたん', 'ほんた'], 'ぼん', INON],
  ['clock', 'とけい', 'tokei', 'clock', ['とけたい', 'とたけい'], 'どけい', []],
  ['kettle', 'やかん', 'yakan', 'kettle', ['やたかん', 'やかたん'], 'やがん', IN],
  ['pot', 'なべ', 'nabe', 'cooking pot', ['たなべ', 'なたべ'], 'なへ', IN],
  ['bell', 'すず', 'suzu', 'small bell', ['すたず', 'すずた'], 'すす', IN],
  ['top', 'こま', 'koma', 'spinning top', ['こたま', 'たこま'], 'ごま', []],
  ['spring', 'ばね', 'bane', 'metal spring', ['ばたね', 'ばねた'], 'はね', []],
  ['window', 'まど', 'mado', 'window', ['たまど', 'まどた'], 'まと', []],
  ['target', 'まと', 'mato', 'target', ['まとた', 'たまと'], 'まど', []],
  ['kimono', 'きもの', 'kimono', 'kimono', ['きもたの', 'きものた'], 'ぎもの', IN],
  ['tea', 'おちゃ', 'ocha', 'cup of tea', ['おたちゃ', 'おちゃた'], '', []],
  ['riceball', 'おにぎり', 'onigiri', 'rice ball', ['おにたぎり', 'おにぎりた'], 'おにきり', []],
  ['mochi', 'もち', 'mochi', 'rice cake', ['もたち', 'たもち'], '', []],
  ['persimmon', 'かき', 'kaki', 'persimmon', ['かたき', 'かきた'], 'かぎ', []],
  ['chestnut', 'くり', 'kuri', 'chestnut', ['くりた', 'くたり'], 'ぐり', []],
  ['peach', 'もも', 'momo', 'peach', ['もたも', 'ももた'], '', []],
  ['pear', 'なし', 'nashi', 'pear', ['なたし', 'たなし'], 'なじ', []],
  ['mandarin', 'みかん', 'mikan', 'mandarin', ['みたかん', 'みかたん'], 'みがん', []],
  ['strawberry', 'いちご', 'ichigo', 'strawberry', ['いたちご', 'いちごた'], 'いちこ', []],
  ['mushroom', 'きのこ', 'kinoko', 'mushroom', ['きのたこ', 'きたのこ'], 'ぎのこ', UNDER, ['かさ']],
  ['rose', 'ばら', 'bara', 'rose', ['ばたら', 'ばらた'], 'はら', []],
  ['moon', 'つき', 'tsuki', 'moon', ['つたき', 'つきた'], 'つぎ', [], ['うさぎ']],
  ['star', 'ほし', 'hoshi', 'star', ['ほたし', 'ほした'], 'ぼし', []],
  ['cloud', 'くも', 'kumo', 'cloud', ['くたも', 'たくも'], 'ぐも', ON],
  ['cat', 'ねこ', 'neko', 'cat', ['ねたこ', 'ねこた'], 'ねご', []],
  ['dog', 'いぬ', 'inu', 'dog', ['いたぬ', 'いぬた'], '', []],
  ['monkey', 'さる', 'saru', 'monkey', ['さたる', 'さるた'], 'ざる', []],
  ['horse', 'うま', 'uma', 'horse', ['うたま', 'たうま'], '', UNDER],
  ['cow', 'うし', 'ushi', 'cow', ['うたし', 'たうし'], '', UNDER, ['ばら']],
  ['bear', 'くま', 'kuma', 'bear', ['くたま', 'くまた'], 'ぐま', UNDER],
  ['deer', 'しか', 'shika', 'deer', ['したか', 'たしか'], 'しが', UNDER],
  ['rabbit', 'うさぎ', 'usagi', 'rabbit', ['うたさぎ', 'うさたぎ'], 'うさき', []],
  ['crocodile', 'わに', 'wani', 'crocodile', ['わたに', 'たわに'], '', ON],
  ['snake', 'へび', 'hebi', 'snake', ['へたび', 'へびた'], 'へひ', []],
  ['chick', 'ひよこ', 'hiyoko', 'chick', ['ひたよこ', 'ひよたこ'], 'びよこ', []],
];

export const HIDEOUTS: readonly Hideout[] = ROWS.map(([id, kana, romaji, meaning, ta, drops, spots, also]) => {
  const h: Hideout = { id, kana, romaji, meaning, ta, spots };
  if (drops !== '') h.drops = drops;
  if (also) h.also = also;
  return h;
});

/**
 * Names that must never hang on a wrong thing, because they can be true of it all the same:
 * しろ is also "white", and half of this world is. なし is also "nothing", which fits every jar. もも is also a thigh: on an animal it reads like the
 * sign at the butcher's (as ばら, belly, does on a cow; and in Japan a rabbit, うさぎ, lives in the moon: see `also`).
 */
export const NEVER_WRONG: readonly string[] = ['しろ', 'なし', 'もも'];

/** May this label hang on this thing as a mistake (rounds 3 and 4: a stone that says かさ)? */
export function mayWear(label: string, thing: Hideout): boolean {
  return label !== thing.kana && !NEVER_WRONG.includes(label) && !(thing.also ?? []).includes(label);
}

/** What a disguise says when one reads it as if it were right. For whoever knows more Japanese than the tanuki would like. */
export const TA_JOKES: Readonly<Record<string, string>> = {
  かたさ: 'hardness', たかさ: 'height', とけたい: 'it would like to melt', きのたこ: 'an octopus of the trees', ねたこ: 'the child that has gone to sleep',
  したか: 'did you do it?', たしか: 'if memory serves', かたき: 'a sworn enemy', かたぎ: 'an honest citizen',
  つきた: 'it has run out', ほした: 'hung out to dry',
  // family names: the frogs look round for a Mr …
  つぼた: 'Mr Tsubota', たなべ: 'Mr Tanabe', たかぎ: 'Mr Takagi', くりた: 'Mr Kurita', ももた: 'Mr Momota', たしろ: 'Mr Tashiro', しろた: 'Mr Shirota', くまた: 'Mr Kumata',
};

/** After Act III they also dare to hide behind katakana. None of these words has a タ of its own. */
export const KATA_HIDEOUTS: ReadonlyArray<{ kata: string; ta: string }> = [
  { kata: 'カメラ', ta: 'カタメラ' }, { kata: 'ドア', ta: 'ドタア' }, { kata: 'ベル', ta: 'ベタル' }, { kata: 'トイレ', ta: 'トイタレ' }, { kata: 'ランプ', ta: 'ランタプ' },
  { kata: 'スープ', ta: 'スタープ' }, { kata: 'ホテル', ta: 'ホタテル' }, { kata: 'ラジオ', ta: 'ラジタオ' }, { kata: 'ロボット', ta: 'ロボタット' }, { kata: 'ピアノ', ta: 'ピタアノ' },
];

/** The two notes and the three names of the story, cut into plates. `keep` = what is left when every た is gone. */
export const TANUKI_NOTES = [
  { id: 'umbrella', plates: 'かたさの たなか', keep: 'かさの なか', romaji: 'kasa no naka', meaning: 'in the umbrella' },
  { id: 'bridge', plates: 'たはしの うたえ', keep: 'はしの うえ', romaji: 'hashi no ue', meaning: 'on the bridge' },
  { id: 'stone', plates: 'いたし', keep: 'いし', romaji: 'ishi', meaning: 'stone' },
  { id: 'bamboo', plates: 'たけ', keep: 'け', romaji: 'ke', meaning: 'fur' },
  { id: 'fireflies', plates: 'ほたる', keep: 'ほる', romaji: 'horu', meaning: 'dig' },
] as const;
/** Without た, as the game is called: たぬき. */
export const withoutTa = (s: string): string => s.replace(/[たタ]/g, '');
/** Closed eyes, one lamp after the other: right because lamps are counted this way (seconds would be いち、に、さん). */
export const COUNT_TO_TEN = ['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ', 'とお'] as const;
