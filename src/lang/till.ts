/**
 * The brass till of the tea house (a4.teahouse, docs/EXPANSION.md §5.3): a front half, a tail, and in the toy somebody who does it.
 * Every flag that can come up is made here, so that every one is right Japanese. Checked in docs/REVIEW-JA-3.md §5.
 *
 *   flag('nomi', 'ましょう')            → のみましょう          "let's drink"
 *   flag('utai', 'ます', 'frog')        → かえるが うたいます。    "The frog sings."
 *   flag('utai', 'ましょう', 'frog')    → かえると うたいましょう。 "Let's sing with the frog."
 *
 *   flag('ii', 'ません', 'chika')     → チカは 言いません。     "Chika does not say it."
 *
 * Not doing something is said with は: チカは 言いません。 With が it would answer the question who of them it is that says nothing.
 * ましょう means "let us". Nobody outside "us" can do it with が, so the person moves to と, together with. That is not a trick of ours.
 */
import { toRomaji } from './romaji';

export type Tail = 'ます' | 'ません' | 'ました' | 'ましょう';
/** In the order in which they come loose in the scene. */
export const TILL_TAILS: readonly Tail[] = ['ます', 'ました', 'ません', 'ましょう'];

export interface Stem {
  id: string;
  /** as it stands on the wheel */
  text: string;
  kana: string;
  /** drink · drinks · drunk */
  en: readonly [base: string, does: string, done: string];
  /** used in the puzzles, in the toy, or both. In the toy only what a guest can do */
  use: 'puzzle' | 'toy' | 'both';
}
const s = (id: string, text: string, kana: string, base: string, does: string, done: string, use: Stem['use']): Stem => ({ id, text, kana, en: [base, does, done], use });

/* prettier-ignore */
export const STEMS: readonly Stem[] = [
  // 開け, not 開き: 開きます is two words, あきます and ひらきます, and nobody can see which. 開けます has one reading, the one in her book, and anybody can do it.
  // Alone on the wheel 開け is also ひらけ, "open!", as in Open Sesame. A Japanese will smile.
  s('ake', '開け', 'あけ', 'open it', 'opens it', 'opened it', 'both'),
  s('ochi', 'おち', 'おち', 'fall', 'falls', 'fallen', 'puzzle'),
  s('waki', 'わき', 'わき', 'boil', 'boils', 'boiled', 'puzzle'),
  s('hakobi', 'はこび', 'はこび', 'carry it', 'carries it', 'carried it', 'puzzle'),
  s('nomi', 'のみ', 'のみ', 'drink', 'drinks', 'drunk it', 'both'),
  s('ki', '来', 'き', 'come', 'comes', 'come', 'puzzle'),
  s('yasumi', '休み', 'やすみ', 'rest', 'rests', 'rested', 'both'),
  s('tabe', 'たべ', 'たべ', 'eat', 'eats', 'eaten it', 'toy'),
  s('warai', 'わらい', 'わらい', 'laugh', 'laughs', 'laughed', 'toy'),
  s('utai', 'うたい', 'うたい', 'sing', 'sings', 'sung', 'toy'),
  s('odori', 'おどり', 'おどり', 'dance', 'dances', 'danced', 'toy'),
  s('kiki', '聞き', 'きき', 'listen', 'listens', 'listened', 'toy'),
  s('mi', '見', 'み', 'look', 'looks', 'looked', 'toy'),
  s('tataki', 'たたき', 'たたき', 'drum on the table', 'drums on the table', 'drummed on the table', 'toy'),
  // おとし, not おち: a guest does not fall. A guest drops a spoon
  s('otoshi', 'おとし', 'おとし', 'drop something', 'drops something', 'dropped something', 'toy'),
  s('ii', '言い', 'いい', 'say it', 'says it', 'said it', 'toy'),
];
const STEM: ReadonlyMap<string, Stem> = new Map(STEMS.map((x) => [x.id, x]));

export interface Guest { id: string; text: string; kana: string; en: string }
const g = (id: string, text: string, kana: string, en: string): Guest => ({ id, text, kana, en });
/** Everybody who can sit at the table, each in their own hand. */
/* prettier-ignore */
export const GUESTS: readonly Guest[] = [
  g('you', 'あなた', 'あなた', 'you'), g('all', 'みんな', 'みんな', 'everybody'), g('kettle', 'やかん', 'やかん', 'the kettle'),
  g('guard', '石', 'いし', 'the stone'), g('child', '子', 'こ', 'the child'), g('day', '日', 'ひ', 'the day keeper'), g('night', '月', 'つき', 'the night keeper'), g('dog', '犬', 'いぬ', 'the dog'),
  g('frog', 'かえる', 'かえる', 'the frog'), g('kachi', 'かち', 'かち', 'Kachi'), g('gama', 'がま', 'がま', 'Gama'), g('tanuki', 'たぬき', 'たぬき', 'the tanuki'), g('crab', 'かに', 'かに', 'the crab'), g('owl', 'ふくろう', 'ふくろう', 'the owl'), g('goro', 'ごろ', 'ごろ', 'Goro'),
  g('cat', 'ねこ', 'ねこ', 'the cat'), g('turtle', 'かめ', 'かめ', 'the turtle'), g('chika', 'チカ', 'チカ', 'Chika'), g('moka', 'モカ', 'モカ', 'Moka'), g('karel', 'カレル', 'カレル', 'Karel'), g('noel', 'ノエル', 'ノエル', 'Noel'), g('taro', 'タロ', 'タロ', 'Taro'), g('engine', 'トレイン', 'トレイン', 'the little engine'), g('lamp', 'ランプ', 'ランプ', 'the lamp from far away'),
];
const GUEST: ReadonlyMap<string, Guest> = new Map(GUESTS.map((x) => [x.id, x]));

export interface Flag { text: string; kana: string; romaji: string; english: string }
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

/** What the flag says. Throws on an unknown id, so that a typo never reaches the screen. */
export function flag(stem: string, tail: Tail, who?: string): Flag {
  const v = STEM.get(stem), p = who === undefined ? undefined : GUEST.get(who);
  if (!v || (who !== undefined && !p)) throw new Error(`till: no "${v ? who : stem}"`);
  // somebody drops something, nobody drops anything
  const [base, does, done] = tail === 'ません' ? (v.en.map((x) => x.replace('something', 'anything')) as unknown as Stem['en']) : v.en, verb = v.text + tail, kana = v.kana + tail;
  if (!p) return { text: verb, kana, romaji: toRomaji(kana), english: { ます: does, ません: `does not ${base}`, ました: `has ${done}`, ましょう: `let's ${base}` }[tail] };
  const lets = tail === 'ましょう', you = p.id === 'you', all = p.id === 'all';
  // with people: が · with ません: は, as everybody says it · for "let us": と, and for the two who are already "us": together · everybody: みんなで, but みんな before ません
  const head: [string, string, string] = all ? (tail === 'ません' ? [p.text, p.kana, 'minna'] : [`${p.text}で`, `${p.kana}で`, 'minna de'])
    : lets && you ? ['いっしょに', 'いっしょに', 'issho ni']
      : tail === 'ません' ? [`${p.text}は`, `${p.kana}は`, `${toRomaji(p.kana)} wa`] : lets ? [`${p.text}と`, `${p.kana}と`, `${toRomaji(p.kana)} to`] : [`${p.text}が`, `${p.kana}が`, `${toRomaji(p.kana)} ga`];
  const english = lets ? (all ? `Let's all ${base}.` : you ? `Let's ${base} together.` : `Let's ${base} with ${p.en}.`)
    : all && tail === 'ません' ? `Nobody ${does}.`
      : tail === 'ます' ? `${cap(p.en)} ${you ? base : does}.` : tail === 'ました' ? `${cap(p.en)} ${you ? 'have' : 'has'} ${done}.` : `${cap(p.en)} ${you ? 'do' : 'does'} not ${base}.`;
  return { text: `${head[0]} ${verb}。`, kana: `${head[1]} ${kana}。`, romaji: `${head[2]} ${toRomaji(kana)}.`, english };
}
