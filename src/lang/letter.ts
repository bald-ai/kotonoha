/**
 * THE LETTER (docs/STORY.md §5). Nothing in this file may reach the screen before the ending, except the parts marked `echo`,
 * which stand somewhere in the world without a word about where they come from.
 *
 * Every token names the word that unlocks it (WORDS id). Tests prove that she has met every word, picture and sound,
 * in the places that are in the build, before she has to read it. One exception, on purpose: 大好き. She has met 大 and 好き.
 *
 * On the Japanese: what is true of the world stays in the plain form (山は高い), what is said *to* her turns to です・ます.
 * That shift is what makes it feel close. There is no word for "I" anywhere in it.
 * 来ました is written with its kanji because あなたはきました in kana can be misread as "you threw up".
 * のみましょう and さむい stay in kana: natural, and soft.
 */
import { beats, toRomaji } from './romaji';
import { verticalForm, type VerticalForm } from './kana';
import { kanaOverride, nameReadings, type NameLang } from './names';
import type { Act, SceneId } from './types';

export interface LetterToken {
  /** exactly as written */
  text: string;
  /** hiragana reading of the whole token (は へ を as particles are written so and heard wa, e, o) */
  kana: string;
  /** as heard */
  romaji: string;
  /** what it says here, for a tap */
  gloss: string;
  /** WORDS id. Punctuation has none */
  word?: string;
  /** furigana: which part of `text` carries which small kana */
  ruby?: ReadonlyArray<readonly [base: string, small: string]>;
  /** sticks to the token before it: no space in between */
  glued?: true;
}

export interface LetterLine {
  id: string;
  tokens: readonly LetterToken[];
  english: string;
  /** hidden inside the fold across the middle of the page until she opens it herself */
  fold?: true;
  /** this line may stand in the world of that act, source never named */
  echo?: { act: Act; scene: SceneId; where: string };
}

type T = readonly [text: string, kana: string, gloss: string, word: string, ruby?: ReadonlyArray<readonly [string, string]>];

/** 'の' after a noun and every other particle is glued to the word before it. */
const GLUED = new Set(['p.ga', 'p.o', 'p.ni', 'p.wa', 'p.no', 'p.to', 'p.mo', 'p.e', 'p.yori', 'p.ne', 'desu']);

function line(id: string, english: string, parts: ReadonlyArray<T | '、' | '。'>, more: Pick<LetterLine, 'echo' | 'fold'> = {}): LetterLine {
  const tokens = parts.map((q): LetterToken => {
    if (typeof q === 'string') return { text: q, kana: q, romaji: '', gloss: '', glued: true };
    const [text, kana, gloss, word, ruby] = q;
    const particle = word.startsWith('p.');
    const heard = particle ? { は: 'wa', へ: 'e', を: 'o' }[kana] ?? toRomaji(kana) : toRomaji(kana);
    const t: LetterToken = { text, kana, romaji: heard, gloss, word };
    if (ruby) t.ruby = ruby;
    if (GLUED.has(word)) t.glued = true;
    return t;
  });
  return { id, tokens, english, ...more };
}

const NO: T = ['の', 'の', 'of', 'p.no'];
/** が points at the word before it. What it points out is different in every line, so the tap says what it is here. */
const ga = (here: string): T => ['が', 'が', `(${here})`, 'p.ga'];
const NI_INTO: T = ['に', 'に', 'into', 'p.ni'];
const WA: T = ['は', 'は', 'as for', 'p.wa'];
const O: T = ['を', 'を', '(what it is done to)', 'p.o'];
const DESU: T = ['です', 'です', 'is', 'desu'];
const NE: T = ['ね', 'ね', "isn't it: you see it too", 'p.ne'];
const KONO: T = ['この', 'この', 'this', 'kono'];
const TEGAMI: T = ['手紙', 'てがみ', 'letter', 'tegami', [['手', 'て'], ['紙', 'がみ']]];
const ANATA: T = ['あなた', 'あなた', 'you', 'anata'];
const HITOTSU: T = ['一つ', 'ひとつ', 'one', 'hitotsu', [['一', 'ひと']]];
const HAYASHI: T = ['林', 'はやし', 'grove', 'hayashi', [['林', 'はやし']]];
const MORI: T = ['森', 'もり', 'forest', 'mori', [['森', 'もり']]];

export const LETTER: readonly LetterLine[] = [
  line('l1', 'This letter was written on a winter night.', [
    ['冬', 'ふゆ', 'winter', 'fuyu', [['冬', 'ふゆ']]], NO, ['夜', 'よる', 'night', 'yoru', [['夜', 'よる']]], ['に', 'に', 'on', 'p.ni'], '、',
    KONO, TEGAMI, O, ['書く', 'かく', 'write', 'kaku', [['書', 'か']]], '。',
  ]),
  line('l2', 'The mountain is high. The river is wide.', [
    ['山', 'やま', 'mountain', 'yama', [['山', 'やま']]], WA, ['高い', 'たかい', 'high', 'takai', [['高', 'たか']]], '。',
    ['川', 'かわ', 'river', 'kawa', [['川', 'かわ']]], WA, ['大きい', 'おおきい', 'big, wide', 'ookii', [['大', 'おお']]], '。',
  ], { echo: { act: 2, scene: 'a2.ferry', where: "painted on Nagi's old sail" } }),
  line('l3', 'But you came.', [['でも', 'でも', 'but', 'demo'], '、', ANATA, WA, ['来ました', 'きました', 'came', 'kimashita', [['来', 'き']]], '。']),
  line('l4', 'Words are small leaves. One, and then another.', [
    ['言葉', 'ことば', 'words', 'kotoba', [['言', 'こと'], ['葉', 'ば']]], WA, ['小さい', 'ちいさい', 'small', 'chiisai', [['小', 'ちい']]], ['葉', 'は', 'leaf', 'ha.leaf', [['葉', 'は']]], '。',
    HITOTSU, '、', ['また', 'また', 'and again', 'mata'], HITOTSU, '。',
  ], { echo: { act: 4, scene: 'a4.seasons', where: 'on the stone at the garden gate' } }),
  line('l5', 'A tree becomes a grove. A grove becomes a forest.', [
    ['木', 'き', 'tree', 'ki', [['木', 'き']]], ga('what changes'), HAYASHI, NI_INTO, '、', HAYASHI, ga('what changes'), MORI, NI_INTO, ['なる', 'なる', 'become', 'naru'], '。',
  ], { echo: { act: 1, scene: 'a1.grove', where: 'on the old milestone in the Grove. She can half read it at once: 木 … 林, 林 … 森' } }),
  line('l6', 'Now there is a forest inside you.', [
    ['今', 'いま', 'now', 'ima', [['今', 'いま']]], '、', ANATA, NO, ['中', 'なか', 'inside', 'naka', [['中', 'なか']]], ['に', 'に', 'in', 'p.ni'], MORI, ga('what is there'), ['ある', 'ある', 'there is', 'aru'], '。',
  ]),
  line('l7', "The moon is beautiful, isn't it.", [['月', 'つき', 'moon', 'tsuki', [['月', 'つき']]], ga('what is beautiful'), ['きれい', 'きれい', 'beautiful', 'kirei'], DESU, NE, '。']),
  line('l8', 'The one who reads this letter is you.', [
    KONO, TEGAMI, O, ['読む', 'よむ', 'read', 'yomu', [['読', 'よ']]], ['人', 'ひと', 'person', 'hito', [['人', 'ひと']]], WA, '、', ANATA, DESU, '。',
  ], { fold: true }),
  line('l9', 'So I will say it.', [['だから', 'だから', 'so', 'dakara'], '、', ['言います', 'いいます', '(I) will say', 'iimasu', [['言', 'い']]], '。'], { fold: true }),
  line('l10', 'I love you.', [ANATA, ga('who is dear'), ['大好き', 'だいすき', 'big, dear', 'daisuki', [['大', 'だい'], ['好', 'す']]], DESU, '。'], { fold: true }),
  line('l11', "It's cold, isn't it. Let's have some coffee.", [
    ['さむい', 'さむい', 'cold', 'samui'], DESU, NE, '。', ['コーヒー', 'コーヒー', 'coffee', 'koohii'], O, ['のみましょう', 'のみましょう', "let's drink", 'nomimashou'], '。',
  ]),
  line('l12', 'Merry Christmas.', [['メリー', 'メリー', 'merry', 'merii'], ['クリスマス', 'クリスマス', 'Christmas', 'kurisumasu'], '。'],
    { echo: { act: 3, scene: 'a3.market', where: 'on the banner over the market square' } }),
];

/** What she puts together herself on the last page. Shown apart, then sliding together, before the English comes. */
export const BIG_LIKE = { whole: '大好き', parts: ['大', '好き'], from: ['ookii', 'suki'] } as const;

/** After the Letter: the last stele. The loose word is ある. She changes it, and the paper sneezes. */
export const LAST_STELE = { before: ['tegami', 'ga', 'aru'], after: ['tegami', 'ga', 'iru'] } as const;

/**
 * A line as plain text. On the page itself there are no spaces: kanji show where words begin, that is their job.
 * `spaced` = true puts the thin space between words that the rest of the game uses.
 */
export function lineText(l: LetterLine, spaced = false): string {
  let out = '';
  l.tokens.forEach((t, i) => {
    // メリークリスマス is written as one word; 、 and 。 bring their own space
    const gap = i > 0 && !t.glued && spaced && l.id !== 'l12' && !/[、。]$/.test(out);
    out += (gap ? ' ' : '') + t.text;
  });
  return out;
}

export function lineRomaji(l: LetterLine): string {
  return l.tokens.map((t) => t.romaji).filter((r) => r !== '').join(' ');
}

// ───────────────────────── The envelope

export interface EnvelopeGlyph {
  char: string;
  /** the beat this sign belongs to: small signs and ー rise together with the sign before them, if you like */
  beat: number;
  /** what to do with it when the line is written from top to bottom */
  vertical: VerticalForm;
  /** true for へ, "to" */
  to: boolean;
}

export interface Envelope {
  /** テレザへ */
  text: string;
  /** without へ */
  name: string;
  romaji: string;
  english: string;
  glyphs: readonly EnvelopeGlyph[];
}

export const DEFAULT_ADDRESSEE = 'アナタ';

/**
 * The line that rises out of the paper over the lantern: name + へ, "to …". Always the bare name, no さん: that is how you write
 * to someone you love. With no name: アナタへ, "to you".
 */
export function envelope(name?: string, opts: { lang?: NameLang; override?: string } = {}): Envelope {
  const given = name !== undefined && name.trim() !== '' ? nameReadings(name, opts)[0]?.kana : kanaOverride(opts.override);
  const kana = given ?? DEFAULT_ADDRESSEE;
  const glyphs: EnvelopeGlyph[] = [];
  let beat = 0;
  for (const b of beats(kana)) {
    for (const c of b) glyphs.push({ char: c, beat, vertical: verticalForm(c), to: false });
    beat++;
  }
  glyphs.push({ char: 'へ', beat, vertical: 'plain', to: true });
  return {
    text: `${kana}へ`,
    name: kana,
    romaji: `${toRomaji(kana)} e`,
    english: given === undefined ? 'To you' : `To ${name?.trim() || toRomaji(kana)}`,
    glyphs,
  };
}

/**
 * The foot of the page: name + より, "from …".
 * Unsigned: あなたが好きな人より. This says two things at once, and both are good Japanese: "from someone you love" (what most readers
 * see first) and "from someone who loves you". Show the English in both ways, one after the other.
 */
export function signature(name?: string, opts: { lang?: NameLang; override?: string } = {}): { text: string; romaji: string; english: readonly string[] } {
  const kana = name !== undefined && name.trim() !== '' ? nameReadings(name, opts)[0]?.kana : kanaOverride(opts.override);
  if (kana === undefined) {
    return { text: 'あなたが好きな人より', romaji: 'anata ga suki na hito yori', english: ['From someone who loves you', 'From someone you love'] };
  }
  return { text: `${kana}より`, romaji: `${toRomaji(kana)} yori`, english: [`From ${name?.trim() || toRomaji(kana)}`] };
}
