/**
 * Somebody answers the letter she writes at the very end (docs/design/tomorrow.md). One sheet, a few true sentences, only words she has met on the mountain,
 * everybody in the writing of his people; and on top, large, one word of her own.
 *
 * Who answers depends on what she laid under her brush: the first of her words that means something to somebody. Whoever wrote that she likes somebody gets no
 * answer from the mountain, only the sheet back: that letter was for him.
 *
 * A sentence is written with a space between its words, so that each of them can be touched. The spaces are not drawn.
 */
import { WORDS } from './words';

export type From = 'nagi' | 'frogs' | 'gama' | 'kachi' | 'gate' | 'gardener' | 'moka' | 'karel' | 'chika' | 'tanuki' | 'fox' | 'two' | 'stone';
export interface Line { /** words, in their order */ readonly words: readonly string[]; readonly english: string }
export interface Reply { readonly from: From; /** her word, as she laid it; '' = she only painted */ readonly word: string; readonly lines: readonly Line[]; /** the name under it, in his own script */ readonly name: string }

const L = (text: string, english: string): Line => ({ words: text.split(' '), english });
interface Entry { readonly from: From; readonly name: string; readonly on: string; readonly lines: readonly Line[] }
/** `on`: the words he answers to, as they stand on her leaves. */
const TABLE: readonly Entry[] = [
  { from: 'nagi', name: 'なぎ', on: '月 夜 川 橋 はし 島 川上 川下 そら 空 天の川', lines: [L('よる は さむい です 。', 'The nights are cold.'), L('でも 、 つき が きれい です 。', 'But the moon is beautiful.'), L('はし は … ある ！', 'A bridge … there is one!')] },
  { from: 'frogs', name: 'かえる', on: '雨 あめ かさ 傘 かえる 水 かみなり てんき はれ てるてるぼうず', lines: [L('あめ ！', 'Rain!'), L('あめ ！', 'Sweets!'), L('あめ ！', 'Rain!'), L('みんなで よみました 。', 'We have all read it.')] },
  { from: 'gama', name: 'がま', on: '庭 にわ 鳥 とり にわとり 一羽 二羽 たまご きつつき ふくろう', lines: [L('にわ に にわ とり が います 。', 'There are two birds in the garden.'), L('とり も よみました 。', 'The birds have read it, too.')] },
  { from: 'kachi', name: 'かち', on: 'ねこ 魚 さかな かめ かに わに たべる おわり はじめましょう だから', lines: [L('ねこ は さかな が すき です 。', 'The cat likes the fish.'), L('だから 、 いっしょに います 。', 'So they are together.'), L('おわり 。', 'The end.')] },
  { from: 'gate', name: '門', on: '門 人 口 耳 人間 名前 あなた 明日 一人', lines: [L('人 ？', 'Somebody?'), L('人 。', 'Somebody.'), L('好 。', 'I like that.')] },
  { from: 'gardener', name: '春夏秋冬', on: '花 冬 春 夏 秋 雪 木 林 森 葉 氷 竹 たね 花火', lines: [L('今 は 冬 です 。', 'It is winter now.'), L('花 は 雪 の 下 です 。', 'The flowers are under the snow.'), L('春 に なります 。', 'It will be spring.')] },
  { from: 'moka', name: 'モカ', on: 'コーヒー 茶 のみましょう やかん ゆのみ 休む 休み 休日 一杯 おいしい', lines: [L('コーヒー 、 一つ 。', 'One coffee.'), L('コーヒー 、 二つ 。', 'Two coffees.'), L('コーヒー ノミマ …', "Let's dri…")] },
  { from: 'karel', name: 'カレル', on: '手紙 書く 読む 読みました よみました 言葉 言います 光 明るい 火 日 朝 目 見る でんき メリー クリスマス とうろう ほたる', lines: [L('テガミ ヲ ヨミマシタ 。', 'I have read the letter.'), L('マタ ヨミマシタ 。', 'I have read it again.'), L('ヨル ハ アカルイ デス 。', 'The night is bright.')] },
  { from: 'chika', name: 'チカ', on: '手 足 車 上 下 中 高い 低い 一台 いきましょう いっしょに 来ました さむい', lines: [L('テガミ 、 ヨシ ！', 'Letter, good!'), L('ヨル 、 ヨシ ！', 'Night, good!'), L('アナタ 、 ヨシ ！', 'You, good!')] },
  { from: 'tanuki', name: 'たぬき', on: 'たぬき ぬき たけのこ みつけた たから から そば つぼ', lines: [L('かたわいいたですた ！', 'How sweet! (Take out the た.)')] },
  { from: 'fox', name: '小さい きつね', on: 'きつね 紙 おりがみ 小さい かわいい また かえる', lines: [L('さむい です 。', 'It is cold.'), L('でも 、 また 来ました 。', 'But here it is again.')] },
];
const HEART = ['好き', '大好き', 'すき', 'だいすき', '心', '二人'];
/** Small words that nobody answers. */
const SMALL = ['が', 'を', 'に', 'は', 'の', 'と', 'も', 'へ', 'より', 'です', 'ね', 'この', 'でも', 'ください', 'いいえ', 'ない', 'いる', 'ある', 'なる', 'また', '今'];

export function replyTo(said: readonly string[]): Reply {
  const heart = said.find((w) => HEART.includes(w));
  if (heart) return { from: 'two', word: heart, name: '山', lines: [L('この 手紙 は 、', 'This letter'), L('二人 の 手紙 です 。', 'belongs to the two of you.')] };
  for (const w of said) for (const e of TABLE) if (e.on.split(' ').includes(w)) return { from: e.from, word: w, name: e.name, lines: e.lines };
  return { from: 'stone', word: said.find((w) => !SMALL.includes(w)) ?? '', name: '小石', lines: [L('大', 'big')] };
}

const HIRA = (t: string): string => [...t].map((c) => { const k = c.codePointAt(0)!; return k >= 0x30a1 && k <= 0x30f6 ? String.fromCodePoint(k - 0x60) : c; }).join('');
/** What the dictionary does not have in this form. */
const MORE: Readonly<Record<string, readonly [kana: string, romaji: string, meaning: string]>> = {
  います: ['います', 'imasu', 'is there (living things)'], なります: ['なります', 'narimasu', 'becomes'], みんなで: ['みんなで', 'minna de', 'all together'], よし: ['よし', 'yoshi', 'good, all right'], のみま: ['のみま', 'nomima', "let's dri…"],
  好: ['', '', 'like'], 大: ['', '', 'big'], かたわいいたですた: ['かわいいです', 'kawaii desu', 'is sweet, and too much た'], よる: ['よる', 'yoru', 'night'], よみました: ['よみました', 'yomimashita', 'have read'], 来ました: ['きました', 'kimashita', 'came'],
};
/** One touched word: how it sounds and what it means. null: a dot, a comma. */
export function gloss(text: string): { kana: string; romaji: string; meaning: string } | null {
  if (/^[、。！？…]+$/.test(text)) return null; const h = HIRA(text), m = MORE[text] ?? MORE[h]; if (m) return { kana: m[0], romaji: m[1], meaning: m[2] };
  const w = WORDS.find((q) => q.kanji === text) ?? WORDS.find((q) => q.kana === text || HIRA(q.kana) === h); return w ? { kana: w.kana, romaji: w.romaji, meaning: w.meaning } : null;
}
export const REPLIES: readonly Reply[] = [...TABLE.map((e) => ({ from: e.from, word: e.on.split(' ')[0], name: e.name, lines: e.lines })), replyTo(['大好き']), replyTo(['山']), replyTo([])];
