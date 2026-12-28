/**
 * Somebody answers the letter she writes at the very end (docs/acts/post.md, docs/design/tomorrow.md). One sheet, a few true sentences, only words she has met
 * on the mountain, everybody in the writing of his people. Words of hers that stand in the answer are written in another ink; when none of them does, her word
 * stands on top, large.
 *
 * Who answers depends on what she laid under her brush: the first of her words that means something to somebody. Whoever wrote that she loves somebody gets her
 * sheet back, and only the small fox has written on it: nobody up there opened that one, it was for him. Nobody ever says it in his place, and nothing is promised in his name.
 * Read and signed by the language lead: 25 December 08:17, 27 December 23:34 to 23:38.
 *
 * A sentence is written with a space between its words, so that each of them can be touched. `|` begins a new column. `にわ=二羽`: drawn as にわ, means 二羽.
 * `gaps`: a thin space is drawn between the words (LANGUAGE.md 0.6), wherever no kanji cut them apart.
 */
import { toRomaji } from './romaji';
import { WORDS } from './words';

export type From = 'nagi' | 'frogs' | 'gama' | 'kachi' | 'gate' | 'gardener' | 'moka' | 'karel' | 'chika' | 'tanuki' | 'fox' | 'two' | 'stone';
export interface Tok { /** as it is written; '|' = a new column */ readonly text: string; /** the word it is, for the dictionary */ readonly is: string; /** she has laid this word herself */ readonly hers: boolean; /** a name: how it sounds, and whose it is */ readonly who?: Gloss }
export interface Gloss { readonly kana: string; readonly romaji: string; readonly meaning: string }
export interface Line { readonly words: readonly Tok[]; readonly english: string }
export interface Reply { readonly from: From; /** her word, for the top of the sheet; '' = one of hers is in the lines, or she only painted */ readonly word: string; readonly lines: readonly Line[]; /** in the seal, in his own script */ readonly name: string; readonly gaps: boolean }

type Raw = readonly [text: string, english: string];
interface Entry { readonly from: From; readonly name: string; readonly on: string; readonly lines: readonly Raw[] }
/** `on`: the words he answers to, as they stand on her leaves. */
const TABLE: readonly Entry[] = [
  { from: 'nagi', name: 'なぎ', on: '月 夜 川 橋 はし 島 川上 川下 そら 空 天の川 きれい', lines: [['よる は | さむい です 。', 'The nights are cold.'], ['でも 、 ここ も | つき が | きれい です 。', 'But here, too, the moon is beautiful.'], ['はし は … | ある ！', 'A bridge … there is one!']] },
  { from: 'frogs', name: 'かえる', on: '雨 あめ かさ 傘 かえる 水 かみなり てんき はれ てるてるぼうず 雲 雫 雷 電 風', lines: [['あめ ！', 'Rain!'], ['あめ=飴 ！', 'Sweets!'], ['あめ ！', 'Rain!'], ['いっしょに | よみました 。', 'We read it together.']] },
  { from: 'gama', name: 'がま', on: '庭 にわ 鳥 とり にわとり 一羽 二羽 たまご きつつき ふくろう', lines: [['にわ に | にわ=二羽 とり が | います 。', 'There are two birds in the garden.'], ['とり も | よみました 。', 'The birds have read it, too.']] },
  { from: 'kachi', name: 'かち', on: 'ねこ 魚 さかな かめ かに わに たべる おわり はじめましょう だから', lines: [['ねこ は | さかな が | すき です 。', 'The cat loves the fish.'], ['だから 、 | いっしょに います 。', 'So they are together.'], ['おわり 。', 'The end.']] },
  { from: 'gate', name: '門', on: '門 口 耳 人間 名前 明日 一人 問 聞 間 開 閉 女 男 子', lines: [['人 ？', 'Somebody?'], ['人 。', 'Somebody.'], ['好 。', 'I like that.']] },
  { from: 'gardener', name: '春夏秋冬', on: '花 冬 春 夏 秋 雪 木 林 森 葉 氷 竹 たね 花火', lines: [['花 は 雪 の 下 です 。', 'The flowers are under the snow.'], ['あなた の 言葉 は | たね です 。', 'Your words are seeds.'], ['春 に 、 花 に | なります 。', 'In spring they will be flowers.']] },
  { from: 'moka', name: 'モカ', on: 'コーヒー 茶 のみましょう やかん ゆのみ 休む 休み 休日 一杯 おいしい さむい 一つ 二つ 三つ', lines: [['コーヒー 、 一つ 。', 'One coffee.'], ['コーヒー 、 二つ 。', 'Two coffees.'], ['コーヒー ノミマ …', "Let's have some cof…"]] },
  { from: 'karel', name: 'カレル', on: '手紙 書く 読む 読みました よみました 言葉 言います 光 明るい 火 日 朝 目 見る でんき クリスマス とうろう ほたる', lines: [['テガミ ヲ | ヨミマシタ 。', 'I have read the letter.'], ['マタ | ヨミマシタ 。', 'I have read it again.'], ['ヨル ハ | アカルイ デス 。', 'The night is bright.']] },
  { from: 'chika', name: 'チカ', on: '手 足 車 上 下 中 高い 低い 一台', lines: [['テガミ 、 ヨシ ！', 'Letter, good!'], ['ヨル 、 ヨシ ！', 'Night, good!'], ['{NAME} 、 ヨシ ！', '{name}, good!']] },
  { from: 'tanuki', name: 'たぬき', on: 'たぬき ぬき たけのこ みつけた たから から そば つぼ', lines: [['かたわいい | たですた ！', 'How sweet!'], ['おたりがたみを | くだたさい ！', 'Origami, please!']] },
  { from: 'fox', name: 'きつね', on: 'きつね 紙 おりがみ かわいい また', lines: [['きつね は | 紙 です 。', 'The fox is only paper.'], ['でも 、 | さむい です 。', 'But it is cold.'], ['コーヒー を | ください 。', 'A coffee, please.']] },
  { from: 'stone', name: '小石', on: '大きい 小さい 大 小 石 岩 山 火山 峠', lines: [['大', 'big']] },
];
/** The small fox. It ran all the way up, and nobody there opened the sheet. The first two sentences are the two from inside the fold of his letter, a little changed: she knows them before she has read to the end. */
const TWO: Entry = { from: 'two', name: 'きつね', on: '', lines: [['この 手紙 を | 読む 人=ひと は 、 | {FROM} です 。', 'The one who reads this letter is {from}.'], ['だから 、 | また 来ました 。', 'So here I am again.'], ['いっしょに | いきましょう 。', "Let's go together."]] };
/** The second letter to him, and every other one after that. It says his own line, the eleventh: that is all it carries. */
const TWO2: Entry = { from: 'two', name: 'きつね', on: '', lines: [['また 、 | {FROM} へ 。', 'To {from}. Again.'], ['さむい です ね 。', "It is cold, isn't it."], ['コーヒー を | のみましょう 。', "Let's have some coffee."]] };
/** She only painted, or wrote in a language of her own: we do not know what it says and do not pretend to. It can be looked at. */
const SEEN: Entry = { from: 'karel', name: 'カレル', on: '', lines: [['テガミ ヲ | ミマシタ 。', 'I have looked at the letter.'], ['マタ ミマシタ 。', 'I have looked at it again.'], ['ヨル ハ | アカルイ デス 。', 'The night is bright.']] };
/** For him, whatever else she wrote. */
const HEART = ['大好き', 'だいすき', '好', '心', '二人', 'ありがとう'];
/** In half of all letters: they count only when nothing else she laid belongs to somebody. Then the first of these decides. */
const WEAK: readonly (readonly [string, From])[] = [['好き', 'two'], ['すき', 'two'], ['あなた', 'two'], ['いきましょう', 'two'], ['いっしょに', 'moka'], ['来ました', 'chika'], ['人', 'gate']];
/** Small words that nobody answers and that need no other ink. */
const SMALL = ['が', 'を', 'に', 'は', 'の', 'と', 'も', 'へ', 'より', 'です', 'ね', 'この', 'でも', 'ください', 'いいえ', 'ない', 'いる', 'ある', 'なる', '今'];
/** Kanji cut the words apart: no gaps, like the Letter. */
const DENSE: readonly From[] = ['two', 'gardener', 'gate', 'stone'];

export interface Names { /** hers in katakana, as on the envelope, and as he types it */ readonly you?: { kana: string; name: string }; /** his, as at the foot of the letter. Without it: the one she loves */ readonly from?: { kana: string; name: string } }
/** `more`: Moka has woken up. `before`: who has answered her earlier letters; whoever had his turn lets somebody else go first. */
export function replyTo(said: readonly string[], n: Names = {}, o: { more?: boolean; before?: readonly string[] } = {}): Reply {
  const more = !!o.more, before = o.before ?? [], two = before.filter((w) => w === 'two').length % 2 ? TWO2 : TWO, mine = said.filter((w) => !SMALL.includes(w)), weak = WEAK.find(([w]) => mine.includes(w));
  const who = mine.map((w) => TABLE.find((q) => q.on.split(' ').includes(w))).filter((q): q is Entry => !!q), e = mine.some((w) => HEART.includes(w)) ? two : who.find((q) => !before.includes(q.from)) ?? who[0] ?? (weak ? (weak[1] === 'two' ? two : TABLE.find((q) => q.from === weak[1])!) : SEEN);
  const you = n.you ?? { kana: 'アナタ', name: 'You' }, him = n.from, known = said.map((w) => gloss(w));
  const hers = (is: string): boolean => { if (SMALL.includes(HIRA(is))) return false; if (said.includes(is)) return true; const g = gloss(is); return !!g && !!g.kana && known.some((q) => q && q.kana === g.kana && q.meaning === g.meaning); };
  const lines = [...e.lines, ...(more && e.from === 'moka' ? [['… ショウ 。', '… fee.'] as const] : [])].map(([t, english]): Line => ({ english: english.replace('{name}', you.name).replace('{from}', him ? him.name : 'the one you love'), words: t.replace('{FROM}', him ? him.kana : 'あなた が | 好きな 人').split(' ').map((w): Tok => { const [text, is] = w.replace('{NAME}', you.kana).split('='); const whose = him && text === him.kana ? him : text === n.you?.kana ? you : null; return { text, is: is ?? text, hers: !whose && hers(is ?? text), ...(whose ? { who: { kana: whose.kana, romaji: toRomaji(whose.kana), meaning: whose.name } } : {}) }; }) }));
  const inside = lines.some((l) => l.words.some((w) => w.hers)); return { from: e.from, name: e.name, lines, gaps: !DENSE.includes(e.from), word: inside || e.from === 'two' || e === SEEN ? '' : mine.find((w) => e.on.split(' ').includes(w) || weak?.[0] === w) ?? '' };
}

const HIRA = (t: string): string => [...t].map((c) => { const k = c.codePointAt(0)!; return k >= 0x30a1 && k <= 0x30f6 ? String.fromCodePoint(k - 0x60) : c; }).join('');
/** What the dictionary does not have in this form, or would mistake for another word. */
const MORE: Readonly<Record<string, readonly [kana: string, romaji: string, meaning: string]>> = {
  は: ['は', 'wa', 'as for. Written ha, said wa'], へ: ['へ', 'e', 'to. Written he, said e'], を: ['を', 'o', 'what it is done to'], 飴: ['あめ', 'ame', 'sweets, a boiled sweet'], 二羽: ['にわ', 'niwa', 'two birds'],
  います: ['います', 'imasu', 'is there (living things)'], なります: ['なります', 'narimasu', 'becomes'], よし: ['よし', 'yoshi', 'good, all right'], のみま: ['のみま', 'nomima', "let's dri…"], しょう: ['しょう', 'shou', '…nk'],
  好: ['', '', 'like'], 大: ['', '', 'big'], 人: ['', '', 'somebody'], かたわいい: ['かわいい', 'kawaii', 'sweet. And too many た'], たですた: ['です', 'desu', 'is. And too many た'], おたりがたみを: ['おりがみを', 'origami o', 'folded paper. And too many た'], くだたさい: ['ください', 'kudasai', 'please. And too many た'], よる: ['よる', 'yoru', 'night'], よみました: ['よみました', 'yomimashita', 'have read'], 読みました: ['よみました', 'yomimashita', 'have read'], 来ました: ['きました', 'kimashita', 'came'],
  好きな: ['すきな', 'suki na', 'liked, loved'], みました: ['みました', 'mimashita', 'have looked at, saw'], ここ: ['ここ', 'koko', 'here'], 小石: ['こいし', 'koishi', 'small stone'], あかるい: ['あかるい', 'akarui', 'bright'],
};
/** One touched word: how it sounds and what it means. null: a dot, a comma, or a name (the sheet knows those). */
export function gloss(text: string): Gloss | null {
  if (/^[、。！？…|]+$/.test(text)) return null; const h = HIRA(text), m = MORE[text] ?? MORE[h]; if (m) return { kana: m[0], romaji: m[1], meaning: m[2] };
  const w = WORDS.find((q) => q.kanji === text) ?? WORDS.find((q) => q.kana === text || HIRA(q.kana) === h); return w ? { kana: w.kana, romaji: w.romaji, meaning: w.meaning } : null;
}
/** Every answer there is, for whoever reads them all. */
export const REPLIES: readonly Reply[] = [...TABLE.map((e) => replyTo([e.on.split(' ')[0]])), replyTo(['大好き']), replyTo(['大好き'], { from: { kana: 'マルティン', name: 'Martin' } }), replyTo(['大好き'], {}, { before: ['two'] }), replyTo([])];
