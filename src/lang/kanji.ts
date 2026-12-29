/**
 * Every kanji in the game: what it means, how it is read here, what it is made of, and how true its story is.
 *
 * `story.text` is written for the screen: short, plain English, and worded according to `story.truth`.
 * A `playful` story always says so in its own words. Do not shorten it into a claim.
 */
import type { Act, Layout, SceneId, Tier, Truth } from './types';

export interface KanjiPart {
  /** the part as the player knows it, or a component from COMPONENTS */
  part: string;
  /** the shape it takes inside this character, when it changes (人 → 亻) */
  as?: string;
}

export interface KanjiReading {
  /** hiragana. The part written by the kanji itself, without its tail */
  kana: string;
  /** okurigana: the hiragana tail that must follow. 好 + き */
  tail?: string;
  kind: 'kun' | 'on';
}

export interface Kanji {
  char: string;
  act: Act;
  scene: SceneId;
  tier: Tier;
  /** the first one is the label in the Leafbook */
  meanings: readonly string[];
  /** The first is THE sound of the sign, the one the River Folk teach: every puzzle takes readings[0] and nothing else. The others are for the eye: how both voices are shown (alone, with others) is in voices.ts */
  readings: readonly KanjiReading[];
  strokes: number;
  layout: Layout;
  parts: readonly KanjiPart[];
  story: { truth: Truth; text: string };
  /** more truth for the curious, shown on the back of the leaf */
  note?: string;
  /** a character invented in Japan, not in China */
  madeInJapan?: true;
}

const p = (part: string, as?: string): KanjiPart => (as === undefined ? { part } : { part, as });
const kun = (kana: string, tail?: string): KanjiReading => (tail === undefined ? { kana, kind: 'kun' } : { kana, tail, kind: 'kun' });
const on = (kana: string): KanjiReading => ({ kana, kind: 'on' });

export const KANJI: readonly Kanji[] = [
  // ───────────────────────── Act I · Trailhead
  {
    char: '山', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['mountain'], readings: [kun('やま'), on('さん')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Three peaks, the tallest in the middle.' },
  },
  {
    char: '川', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['river'], readings: [kun('かわ')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Water running between two banks.' },
  },
  {
    char: '木', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['tree', 'wood'], readings: [kun('き'), on('もく')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A trunk, with branches above and roots below.' },
  },
  {
    char: '人', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['person'], readings: [kun('ひと'), on('じん')], strokes: 2,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A person, seen from the side.' },
    note: 'People like to say it is two people leaning on each other. A kind idea, but it was always one person, standing.',
  },
  {
    char: '一', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['one'], readings: [kun('ひと', 'つ'), on('いち')], strokes: 1,
    layout: 'single', parts: [], story: { truth: 'history', text: 'One line. One.' },
  },
  {
    char: '二', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['two'], readings: [kun('ふた', 'つ'), on('に')], strokes: 2,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Two lines. Two.' },
  },
  {
    char: '三', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['three'], readings: [kun('みっ', 'つ'), on('さん')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Three lines. Three. You can count in Japanese.' },
    note: 'It stops there, sadly. Four is 四.',
  },
  {
    char: '十', act: 1, scene: 'a1.quarry', tier: 'extra', meanings: ['ten'], readings: [kun('とお'), on('じゅう')], strokes: 2,
    layout: 'single', parts: [], story: { truth: 'history', text: 'It was one upright line once. Then it got a knot in the middle, and the knot grew into the line across.' },
    note: 'Ten lines would have been a lot of work.',
  },
  {
    char: '四', act: 1, scene: 'a1.trailhead', tier: 'extra', meanings: ['four'], readings: [kun('よっ', 'つ'), kun('よん'), on('し')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'history', text: 'It was four lines once. Later it borrowed another sign.' },
  },
  {
    char: '大', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['big'], readings: [kun('おお', 'きい'), on('だい')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A person with arms and legs spread wide: this big.' },
  },
  {
    char: '書', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['write'], readings: [kun('か', 'く'), on('しょ')], strokes: 10,
    layout: 'tb', parts: [p('聿'), p('曰')], story: { truth: 'history', text: 'The top is a hand holding a brush: write.' },
    note: 'It is on the handle of your own brush.',
  },
  {
    char: '石', act: 1, scene: 'a1.trailhead', tier: 'extra', meanings: ['stone'], readings: [kun('いし'), on('せき')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'tradition', text: 'The old books say: a stone lying at the foot of a cliff.' },
  },
  {
    char: '岩', act: 1, scene: 'a1.trailhead', tier: 'extra', meanings: ['rock', 'boulder'], readings: [kun('いわ'), on('がん')], strokes: 8,
    layout: 'tb', parts: [p('山'), p('石')], story: { truth: 'history', text: 'Mountain and stone: a rock you walk around.' },
  },

  // ───────────────────────── Act I · Shrine of Sun and Moon
  {
    char: '日', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['sun', 'day'], readings: [kun('ひ'), on('に'), on('にち')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'The sun with a dot in it. It was round once. Writing made it square.' },
  },
  {
    char: '月', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['moon', 'month'], readings: [kun('つき'), on('げつ')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A crescent moon.' },
  },
  {
    char: '火', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['fire'], readings: [kun('ひ'), on('か')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Flames, dancing.' },
  },
  {
    char: '水', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['water'], readings: [kun('みず'), on('すい')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A stream, with drops flying off on both sides.' },
  },
  {
    char: '明', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['bright', 'light'], readings: [kun('あか', 'るい'), on('めい')], strokes: 8,
    layout: 'lr', parts: [p('日'), p('月')], story: { truth: 'history', text: 'The sun and the moon, together: bright.' },
    note: 'Another old way to write it was a window and the moon: moonlight coming into a room.',
  },
  {
    char: '炎', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['big fire', 'flame'], readings: [kun('ほのお'), on('えん')], strokes: 8,
    layout: 'tb', parts: [p('火'), p('火')], story: { truth: 'history', text: 'Fire on fire: a big one.' },
  },
  {
    char: '晶', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['sparkle', 'crystal'], readings: [on('しょう')], strokes: 12,
    layout: 'tri', parts: [p('日'), p('日'), p('日')], story: { truth: 'history', text: 'Three bright lights. It began as three stars.' },
    note: '水晶, "water sparkle", is rock crystal.',
  },
  {
    char: '杲', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['bright day'], readings: [on('こう')], strokes: 8,
    layout: 'tb', parts: [p('日'), p('木')], story: { truth: 'history', text: 'The sun has climbed above the tree: a bright day.' },
    note: 'A rare character. Most people in Japan have never written it.',
  },
  {
    char: '杳', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['dark', 'dusk'], readings: [on('よう')], strokes: 8,
    layout: 'tb', parts: [p('木'), p('日')], story: { truth: 'history', text: 'The sun has sunk below the tree: dark.' },
    note: 'A rare character. Most people in Japan have never written it.',
  },
  {
    char: '東', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['east'], readings: [kun('ひがし'), on('とう')], strokes: 8,
    layout: 'in', parts: [p('木'), p('日')], story: { truth: 'tradition', text: 'An old story: the sun coming up behind a tree. East.' },
    note: 'The story is 1,900 years old. Scholars now think it began as a drawing of a tied-up sack.',
  },

  // ───────────────────────── Act I · The Grove
  {
    char: '林', act: 1, scene: 'a1.grove', tier: 'core', meanings: ['grove', 'small wood'], readings: [kun('はやし'), on('りん')], strokes: 8,
    layout: 'lr', parts: [p('木'), p('木')], story: { truth: 'history', text: 'Two trees: a grove.' },
  },
  {
    char: '森', act: 1, scene: 'a1.grove', tier: 'core', meanings: ['forest'], readings: [kun('もり'), on('しん')], strokes: 12,
    layout: 'tri', parts: [p('木'), p('木'), p('木')], story: { truth: 'history', text: 'Three trees: a forest. Three of a thing often means a lot of it.' },
  },
  {
    char: '休', act: 1, scene: 'a1.grove', tier: 'core', meanings: ['rest'], readings: [kun('やす', 'む'), on('きゅう')], strokes: 6,
    layout: 'lr', parts: [p('人', '亻'), p('木')], story: { truth: 'history', text: 'A person leaning against a tree: rest.' },
  },
  {
    char: '本', act: 1, scene: 'a1.grove', tier: 'extra', meanings: ['root, origin', 'book', 'used to count long things'], readings: [on('ほん')], strokes: 5,
    layout: 'mark', parts: [p('木'), p('一')], story: { truth: 'history', text: 'A mark at the foot of a tree: the root, where things begin.' },
    note: 'Today it also means "book". And 日本, "where the sun begins", is Japan.',
  },
  {
    char: '仙', act: 1, scene: 'a1.grove', tier: 'extra', meanings: ['mountain sage'], readings: [on('せん')], strokes: 5,
    layout: 'lr', parts: [p('人', '亻'), p('山')], story: { truth: 'tradition', text: 'The old books say: somebody who grew old, moved into the mountains, and did not die.' },
  },

  // ───────────────────────── Act I · Rice terraces
  {
    char: '田', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['rice field'], readings: [kun('た'), on('でん')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Rice fields from above, with paths between them.' },
  },
  {
    char: '力', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['strength', 'power'], readings: [kun('ちから'), on('りょく')], strokes: 2,
    layout: 'single', parts: [], story: { truth: 'history', text: 'An old plough. Ploughing takes strength.' },
    note: 'Older books see a bent arm with a muscle. Choose the one you like; most scholars now say plough.',
  },
  {
    char: '男', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['man'], readings: [kun('おとこ'), on('だん')], strokes: 7,
    layout: 'tb', parts: [p('田'), p('力')], story: { truth: 'history', text: 'A rice field, and the strength to work it: man.' },
  },
  {
    char: '女', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['woman'], readings: [kun('おんな'), kun('め'), on('じょ')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A woman, sitting on her heels.' },
  },
  {
    char: '子', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['child'], readings: [kun('こ'), on('し')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A small child: big head, arms waving.' },
  },
  {
    char: '好', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['like', 'be fond of'], readings: [kun('す', 'き'), on('こう')], strokes: 6,
    layout: 'lr', parts: [p('女'), p('子')], story: { truth: 'history', text: 'A woman and her child: to be fond of, to like.' },
  },
  {
    char: '畑', act: 1, scene: 'a1.terraces', tier: 'extra', meanings: ['vegetable field'], readings: [kun('はたけ')], strokes: 9, madeInJapan: true,
    layout: 'lr', parts: [p('火'), p('田')], story: { truth: 'history', text: 'Fire and a rice field: a dry field, made with fire.' },
  },
  {
    char: '犬', act: 1, scene: 'a1.terraces', tier: 'extra', meanings: ['dog'], readings: [kun('いぬ'), on('けん')], strokes: 4,
    layout: 'mark', parts: [p('大'), p('丶')], story: { truth: 'playful', text: 'Looks like something big, 大, with one ear up. Really it was a drawing of a whole dog.' },
  },
  {
    char: '太', act: 1, scene: 'a1.quarry', tier: 'extra', meanings: ['thick', 'fat'], readings: [kun('ふと', 'い'), on('たい')], strokes: 4,
    layout: 'mark', parts: [p('大'), p('丶')], story: { truth: 'playful', text: 'Think of something big, 大, that has just had dinner.' },
    note: 'Long ago it was simply 大. The dot came later: bigger than big. 太い is said of ropes, lines and legs.',
  },

  // ───────────────────────── Act I · The Great Gate
  {
    char: '門', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['gate'], readings: [on('もん')], strokes: 8,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A gate with two doors.' },
  },
  {
    char: '口', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['mouth', 'opening'], readings: [kun('くち'), on('こう')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'An open mouth.' },
  },
  {
    char: '耳', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['ear'], readings: [kun('みみ')], strokes: 6,
    layout: 'single', parts: [], story: { truth: 'history', text: 'An ear.' },
  },
  {
    char: '手', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['hand'], readings: [kun('て'), on('しゅ')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A hand with its fingers spread.' },
  },
  {
    char: '問', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['ask'], readings: [kun('と', 'う'), on('もん')], strokes: 11,
    layout: 'in', parts: [p('門'), p('口')], story: { truth: 'playful', text: 'Think of a mouth at the gate: who is there? Ask.' },
    note: 'In truth the mouth carries the meaning and the gate, mon, only lends its sound.',
  },
  {
    char: '聞', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['hear', 'listen'], readings: [kun('き', 'く'), on('ぶん')], strokes: 14,
    layout: 'in', parts: [p('門'), p('耳')], story: { truth: 'playful', text: 'Think of an ear at the gate: listen.' },
    note: 'In truth the ear carries the meaning and the gate only lends its sound.',
  },
  {
    char: '間', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['between', 'gap'], readings: [kun('あいだ'), on('げん'), on('かん')], strokes: 12,
    layout: 'in', parts: [p('門'), p('日')], story: { truth: 'history', text: 'The gate is shut, yet light comes through the crack: a gap, between.' },
    note: 'It used to be moonlight. The old form has 月 in the gate, not 日.',
  },
  {
    char: '開', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['open'], readings: [kun('あ', 'ける'), on('かい')], strokes: 12,
    layout: 'in', parts: [p('門'), p('一'), p('手', '廾')], story: { truth: 'history', text: 'Two hands lift the bar off the gate: open.' },
    note: 'The bar is the line on top. The two legs under it were once two hands.',
  },
  {
    char: '閂', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['bar of a gate'], readings: [kun('かんぬき')], strokes: 9,
    layout: 'in', parts: [p('門'), p('一')], story: { truth: 'history', text: 'A bar across the gate: locked.' },
    note: 'A rare sign. Old stories have it, and hardly anybody else.',
  },
  {
    char: '閉', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['close', 'shut'], readings: [kun('し', 'める'), on('へい')], strokes: 11,
    layout: 'in', parts: [p('門'), p('才')], story: { truth: 'history', text: 'The gate, with a piece of wood to hold it: closed.' },
    note: 'You will find 開 and 閉 on lift buttons all over Japan, and press the other one, like everybody.',
  },
  {
    char: '閃', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['flash'], readings: [kun('ひらめ', 'く')], strokes: 10,
    layout: 'in', parts: [p('門'), p('人')], story: { truth: 'history', text: 'Somebody in a gateway. There, and gone: a flash.' },
    note: 'A rare sign with a lively word: a sudden idea does the same.',
  },
  {
    char: '閑', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['quiet', 'leisure'], readings: [on('かん')], strokes: 12,
    layout: 'in', parts: [p('門'), p('木')], story: { truth: 'playful', text: 'Think of a beam across the gate: no visitors today. Peace and quiet.' },
    note: 'At first it only meant the beam. "Quiet" came later, from another word that sounded the same. Today it lives inside longer words.',
  },
  {
    char: '閊', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['stuck'], readings: [kun('つか', 'える')], strokes: 11, madeInJapan: true,
    layout: 'in', parts: [p('門'), p('山')], story: { truth: 'history', text: 'A mountain in a gateway: stuck.' },
    note: 'A rare sign, made in Japan. Mostly one writes the word by its sound alone.',
  },

  {
    char: '土', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['earth, soil'], readings: [kun('つち'), on('ど')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A lump of earth, sitting on the ground.' },
  },
  {
    char: '金', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['gold, metal', 'money'], readings: [on('きん'), kun('かね')], strokes: 8,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a roof, and two small pieces of gold hidden in the earth below it.' },
    note: 'The two dots may really have been bits of metal.',
  },

  // ───────────────────────── Act II · The Ferry
  {
    char: '上', act: 2, scene: 'a2.ferry', tier: 'core', meanings: ['up, above', 'on top'], readings: [kun('うえ'), kun('かみ'), on('じょう')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A mark above the line: up.' },
  },
  {
    char: '下', act: 2, scene: 'a2.ferry', tier: 'core', meanings: ['down, below', 'under'], readings: [kun('した'), kun('しも'), on('か')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A mark below the line: down.' },
  },
  {
    char: '島', act: 2, scene: 'a2.ferry', tier: 'extra', meanings: ['island'], readings: [kun('しま'), on('とう')], strokes: 10,
    layout: 'tb', parts: [p('鳥', 'bird-top'), p('山')], story: { truth: 'tradition', text: 'An old story: a bird, resting on a mountain far out in the water. An island.' },
    note: 'The bird has its feet tucked in.',
  },

  // ───────────────────────── Act II · Echo Pools
  {
    char: '橋', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['bridge'], readings: [kun('はし'), on('きょう')], strokes: 16,
    layout: 'lr', parts: [p('木'), p('喬')], story: { truth: 'tradition', text: 'Wood, next to an old sign for tall and bent: an arched bridge.' },
    note: 'The right side lends its sound as well.',
  },
  {
    char: '紙', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['paper'], readings: [kun('かみ'), on('し')], strokes: 10,
    layout: 'lr', parts: [p('糸'), p('氏')], story: { truth: 'history', text: 'Thread on the left, because paper is made of tiny threads.' },
    note: 'The right side is there for its sound.',
  },
  {
    char: '花', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['flower', 'blossom'], readings: [kun('はな'), on('か')], strokes: 7,
    layout: 'tb', parts: [p('艹'), p('化')], story: { truth: 'playful', text: 'Think of a plant that changes: a flower.' },
    note: 'The top is "plant". The bottom does mean "change", but it is there for its sound.',
  },
  {
    char: '雨', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['rain'], readings: [kun('あめ'), on('う')], strokes: 8,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Drops falling from the sky.' },
  },
  {
    char: '雲', act: 2, scene: 'a2.pools', tier: 'extra', meanings: ['cloud'], readings: [kun('くも'), on('うん')], strokes: 12,
    layout: 'tb', parts: [p('雨'), p('云')], story: { truth: 'history', text: 'Rain, and under it a curl of cloud.' },
  },
  {
    char: '雫', act: 2, scene: 'a2.pools', tier: 'extra', meanings: ['drop, droplet'], readings: [kun('しずく')], strokes: 11,
    layout: 'tb', parts: [p('雨'), p('下')], story: { truth: 'history', text: 'Rain, on its way down: a drop.' },
  },
  {
    char: '雷', act: 2, scene: 'a2.pools', tier: 'extra', meanings: ['thunder'], readings: [kun('かみなり'), on('らい')], strokes: 13,
    layout: 'tb', parts: [p('雨'), p('田')], story: { truth: 'playful', text: 'Think of rain and lightning over the rice fields.' },
    note: 'The lower part was not a field at first. It was a picture of thunder rolling, round and round.',
  },

  // ───────────────────────── Act II · The Paper Theatre (backdrop cards)
  {
    char: '朝', act: 2, scene: 'a2.theatre', tier: 'core', meanings: ['morning'], readings: [kun('あさ'), on('ちょう')], strokes: 12,
    layout: 'lr', parts: [p('𠦝'), p('月')], story: { truth: 'history', text: 'The sun rises through the grass while the moon is still in the sky.' },
  },
  {
    char: '夜', act: 2, scene: 'a2.theatre', tier: 'core', meanings: ['night'], readings: [kun('よる'), on('や')], strokes: 8,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a person under a roof, with the evening moon beside them.' },
    note: 'The moon, 夕, really is in there.',
  },
  {
    char: '雪', act: 2, scene: 'a2.theatre', tier: 'core', meanings: ['snow'], readings: [kun('ゆき'), on('せつ')], strokes: 11,
    layout: 'tb', parts: [p('雨'), p('ヨ')], story: { truth: 'playful', text: 'Think of rain that you can sweep up with a broom.' },
    note: 'The lower part may well be what is left of a broom. But it was there for its sound.',
  },

  {
    char: '来', act: 2, scene: 'a2.theatre', tier: 'core', meanings: ['come'], readings: [kun('き', 'ました'), kun('く', 'る'), on('らい')], strokes: 7,
    layout: 'single', parts: [], story: { truth: 'history', text: 'It began as a drawing of wheat. The word "come" sounded the same, so it borrowed the sign.' },
  },

  // ───────────────────────── Act II · Two Chickens in the Garden
  {
    char: '庭', act: 2, scene: 'a2.garden', tier: 'core', meanings: ['garden'], readings: [kun('にわ'), on('てい')], strokes: 10,
    layout: 'in', parts: [p('广'), p('廷')], story: { truth: 'history', text: 'The edge of a roof, and an open yard beside the house: a garden.' },
  },
  {
    char: '羽', act: 2, scene: 'a2.garden', tier: 'core', meanings: ['feather, wing', 'used to count birds'], readings: [kun('わ'), kun('はね')], strokes: 6,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Two feathers, side by side.' },
    note: 'Birds are counted in wings. 二羽 is two birds. So, for some reason, are rabbits.',
  },
  {
    char: '鳥', act: 2, scene: 'a2.garden', tier: 'core', meanings: ['bird'], readings: [kun('とり'), on('ちょう')], strokes: 11,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A bird: head, eye, feathers, and feet below.' },
  },
  {
    char: '鳴', act: 2, scene: 'a2.garden', tier: 'extra', meanings: ['sing, crow, cry'], readings: [kun('な', 'く'), on('めい')], strokes: 14,
    layout: 'lr', parts: [p('口'), p('鳥')], story: { truth: 'history', text: 'A mouth and a bird: it sings.' },
  },

  // ───────────────────────── Act III · Cable car
  {
    char: '光', act: 3, scene: 'a3.cablecar', tier: 'core', meanings: ['light'], readings: [kun('ひかり'), on('こう')], strokes: 6,
    layout: 'tb', parts: [p('火', 'fire-top'), p('人', '儿')], story: { truth: 'history', text: 'A person with fire above their head: light.' },
  },
  {
    char: '灯', act: 3, scene: 'a3.cablecar', tier: 'extra', meanings: ['lamp'], readings: [kun('ひ'), on('とう')], strokes: 6,
    layout: 'lr', parts: [p('火'), p('丁')], story: { truth: 'playful', text: 'Think of a flame beside a lamp post.' },
    note: 'The post is there for its sound.',
  },

  // ───────────────────────── Act III · Shop street (cup sizes)
  {
    char: '中', act: 3, scene: 'a3.street', tier: 'core', meanings: ['middle', 'inside'], readings: [kun('なか'), on('ちゅう')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A pole straight through the middle.' },
  },
  {
    char: '小', act: 3, scene: 'a3.street', tier: 'core', meanings: ['small'], readings: [kun('ちい', 'さい'), on('しょう')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Three tiny dots: small.' },
  },

  // ───────────────────────── Act III · The Robot (its sockets)
  {
    char: '目', act: 3, scene: 'a3.robot', tier: 'core', meanings: ['eye'], readings: [kun('め'), on('もく')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'history', text: 'An eye, standing on its end.' },
  },
  {
    char: '足', act: 3, scene: 'a3.robot', tier: 'extra', meanings: ['foot, leg', 'used to count pairs of shoes'], readings: [kun('あし'), on('そく')], strokes: 7,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A leg on top, and a foot below.' },
  },
  {
    char: '心', act: 3, scene: 'a3.robot', tier: 'core', meanings: ['heart'], readings: [kun('こころ'), on('しん')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A heart, as it really looks.' },
  },
  {
    char: '見', act: 3, scene: 'a3.robot', tier: 'core', meanings: ['see, look'], readings: [kun('み', 'る'), on('けん')], strokes: 7,
    layout: 'tb', parts: [p('目'), p('人', '儿')], story: { truth: 'history', text: 'A person who is mostly an eye: to see.' },
  },
  {
    char: '兄', act: 3, scene: 'a3.robot', tier: 'extra', meanings: ['big brother'], readings: [kun('あに'), on('きょう')], strokes: 5,
    layout: 'tb', parts: [p('口'), p('人', '儿')], story: { truth: 'history', text: 'A person with a big mouth, telling everybody what to do: the big brother.' },
  },

  // ───────────────────────── Act III · Christmas market and the envelope
  {
    char: '売', act: 3, scene: 'a3.market', tier: 'core', meanings: ['sell, for sale'], readings: [kun('う', 'る'), on('ばい')], strokes: 7,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a market stall: a sign on top, a roof of cloth, two legs.' },
    note: 'In its older shape, 賣, it said: goods going out.',
  },
  {
    char: '言', act: 3, scene: 'a3.market', tier: 'core', meanings: ['say', 'word'], readings: [kun('こと'), kun('い', 'う'), on('げん')], strokes: 7,
    layout: 'tb', parts: [p('亖'), p('口')], story: { truth: 'playful', text: 'Think of a mouth, with words rising out of it.' },
    note: 'The mouth is really a mouth. What the lines above it were, nobody quite agrees.',
  },
  {
    char: '読', act: 3, scene: 'a3.market', tier: 'core', meanings: ['read'], readings: [kun('よ', 'む'), on('どく')], strokes: 14,
    layout: 'lr', parts: [p('言'), p('売')], story: { truth: 'playful', text: 'Think of words on a market stall: you pick them up, and read.' },
    note: 'The right side is really there for its sound.',
  },
  {
    char: '夕', act: 3, scene: 'a3.market', tier: 'core', meanings: ['evening'], readings: [kun('ゆう')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'The moon has just come out: evening.' },
    note: 'At first 月 and 夕 were one and the same drawing.',
  },
  {
    char: '名', act: 3, scene: 'a3.market', tier: 'core', meanings: ['name'], readings: [kun('な'), on('めい')], strokes: 6,
    layout: 'tb', parts: [p('夕'), p('口')], story: { truth: 'tradition', text: 'Evening and a mouth. The old books say: in the dark nobody can see you, so you say your name.' },
    note: 'It also looks exactly like タ on top of ロ: Taro, a good name for a dog.',
  },
  {
    char: '前', act: 3, scene: 'a3.market', tier: 'extra', meanings: ['front, before'], readings: [kun('まえ'), on('ぜん')], strokes: 9,
    layout: 'single', parts: [], story: { truth: 'tradition', text: 'The old books say: a foot in a boat. You move forward without taking a step.' },
    note: 'In 名前, "name".',
  },
  {
    char: '星', act: 3, scene: 'a3.market', tier: 'extra', meanings: ['star'], readings: [kun('ほし'), on('せい')], strokes: 9,
    layout: 'tb', parts: [p('日'), p('生')], story: { truth: 'playful', text: 'Think of a tiny sun, just born.' },
    note: 'The top was once three stars. The lower half, "be born", is there for its sound.',
  },

  // ───────────────────────── Act IV · Garden of Four Seasons
  {
    char: '春', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['spring'], readings: [kun('はる'), on('しゅん')], strokes: 9,
    layout: 'tb', parts: [p('𡗗'), p('日')], story: { truth: 'history', text: 'Plants pushing up, and the sun: spring.' },
  },
  {
    char: '夏', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['summer'], readings: [kun('なつ'), on('か')], strokes: 10,
    layout: 'single', parts: [], story: { truth: 'history', text: 'It began as a person with the sun above their head: summer.' },
    note: 'The sun has worn off since. The legs are still walking at the bottom.',
  },
  {
    char: '秋', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['autumn'], readings: [kun('あき'), on('しゅう')], strokes: 9,
    layout: 'lr', parts: [p('禾'), p('火')], story: { truth: 'history', text: 'The oldest drawings show an insect, perhaps a cricket. Now it is grain and fire: autumn.' },
    note: 'Why a cricket? Autumn is when it sings.',
  },
  {
    char: '冬', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['winter'], readings: [kun('ふゆ'), on('とう')], strokes: 5,
    layout: 'tb', parts: [p('夂'), p('冫')], story: { truth: 'history', text: 'The end of a rope, and two drops of ice: the year runs out.' },
  },
  {
    char: '今', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['now'], readings: [kun('いま'), on('こん')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a small roof you have just stepped under: now.' },
    note: 'It began as a drawing of a closed mouth, and was borrowed for its sound.',
  },
  {
    char: '氷', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['ice'], readings: [kun('こおり'), on('ひょう')], strokes: 5,
    layout: 'mark', parts: [p('水'), p('丶')], story: { truth: 'history', text: 'Water, with one small crystal on it: ice.' },
  },
  {
    char: '椛', act: 4, scene: 'a4.seasons', tier: 'extra', meanings: ['red autumn leaves'], readings: [kun('もみじ')], strokes: 11, madeInJapan: true,
    layout: 'lr', parts: [p('木'), p('花')], story: { truth: 'history', text: 'A tree that flowers in autumn: its leaves turn red.' },
  },

  // the four season trees of act4.md: tree + spring, summer, autumn, winter
  {
    char: '椿', act: 4, scene: 'a4.seasons', tier: 'extra', meanings: ['camellia'], readings: [kun('つばき')], strokes: 13,
    layout: 'lr', parts: [p('木'), p('春')], story: { truth: 'tradition', text: 'Tree and spring: the camellia, in flower before the snow has gone.' },
    note: 'In China the same sign names a different tree. This use is Japanese.',
  },
  {
    char: '榎', act: 4, scene: 'a4.seasons', tier: 'extra', meanings: ['hackberry'], readings: [kun('えのき')], strokes: 14,
    layout: 'lr', parts: [p('木'), p('夏')], story: { truth: 'tradition', text: 'Tree and summer: the hackberry, wide enough to give a whole road its shade.' },
    note: 'They used to stand beside the milestones of the old roads.',
  },
  {
    char: '楸', act: 4, scene: 'a4.seasons', tier: 'extra', meanings: ['catalpa'], readings: [kun('ひさぎ')], strokes: 13,
    layout: 'lr', parts: [p('木'), p('秋')], story: { truth: 'tradition', text: 'Tree and autumn: the catalpa, with the biggest leaves to sweep up.' },
    note: 'Most people in Japan would have to look this one up.',
  },
  {
    char: '柊', act: 4, scene: 'a4.seasons', tier: 'extra', meanings: ['holly'], readings: [kun('ひいらぎ')], strokes: 9,
    layout: 'lr', parts: [p('木'), p('冬')], story: { truth: 'tradition', text: 'Tree and winter: the holly, green in the snow, with sharp leaves.' },
  },

  // ───────────────────────── Act IV · The Steles
  {
    char: '高', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['high, tall', 'expensive'], readings: [kun('たか', 'い'), on('こう')], strokes: 10,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A tall building, roof and all: high. In a shop it means expensive.' },
  },
  {
    char: '低', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['low'], readings: [kun('ひく', 'い'), on('てい')], strokes: 7,
    layout: 'lr', parts: [p('人', '亻'), p('氐')], story: { truth: 'history', text: 'A person, and a line drawn at the very bottom: low.' },
  },
  {
    char: '天', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['heaven', 'sky'], readings: [on('てん')], strokes: 4,
    layout: 'tb', parts: [p('一'), p('大')], story: { truth: 'history', text: 'A person, arms wide, with a line at the top of the head. What is above that: heaven.' },
  },
  {
    char: '峠', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['mountain pass'], readings: [kun('とうげ')], strokes: 9, madeInJapan: true,
    layout: 'lr', parts: [p('山'), p('上'), p('下')], story: { truth: 'history', text: 'On the mountain, the place where up becomes down: the pass.' },
  },
  {
    char: '旦', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['early morning', 'daybreak'], readings: [on('たん')], strokes: 5,
    layout: 'tb', parts: [p('日'), p('一')], story: { truth: 'history', text: 'The sun just over the horizon: early morning.' },
    note: 'You meet it once a year: 元旦 is the morning of New Year\'s Day.',
  },
  {
    char: '風', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['wind'], readings: [kun('かぜ'), on('ふう')], strokes: 9,
    layout: 'single', parts: [], story: { truth: 'tradition', text: 'There is an insect inside. The old books say: when the wind stirs, insects are born.' },
    note: 'Older still: wind was written with a phoenix, because the two words sounded alike.',
  },
  {
    char: '嵐', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['storm'], readings: [kun('あらし')], strokes: 12,
    layout: 'tb', parts: [p('山'), p('風')], story: { truth: 'tradition', text: 'Mountain and wind: a storm. A poet made this very joke more than a thousand years ago.' },
    note: 'His poem is in a court collection from about 905. In China the same sign means mist on a mountain.',
  },
  {
    char: '凩', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['the first winter wind'], readings: [kun('こがらし')], strokes: 6, madeInJapan: true,
    layout: 'in', parts: [p('風', '几'), p('木')], story: { truth: 'history', text: 'Wind around a tree: the first cold wind, the one that takes the leaves.' },
  },
  {
    char: '凪', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['calm'], readings: [kun('なぎ')], strokes: 6, madeInJapan: true,
    layout: 'in', parts: [p('風', '几'), p('止')], story: { truth: 'history', text: 'The wind stops: calm.' },
  },
  {
    char: '凧', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['kite'], readings: [kun('たこ')], strokes: 5, madeInJapan: true,
    layout: 'in', parts: [p('風', '几'), p('巾')], story: { truth: 'history', text: 'A piece of cloth in the wind: a kite.' },
  },

  // ───────────────────────── Act IV · The Elders and the Tree of Words
  {
    char: '箸', act: 4, scene: 'a4.elders', tier: 'extra', meanings: ['chopsticks'], readings: [kun('はし')], strokes: 15,
    layout: 'tb', parts: [p('⺮'), p('者')], story: { truth: 'history', text: 'Bamboo on top, because that is what they are made of.' },
    note: 'The lower half is there for its sound.',
  },
  {
    char: '葉', act: 4, scene: 'a4.elders', tier: 'core', meanings: ['leaf'], readings: [kun('は'), on('よう')], strokes: 12,
    layout: 'tb', parts: [p('艹'), p('世'), p('木')], story: { truth: 'history', text: 'Leaves on top of a tree. The small sign above them says: a plant.' },
  },
  {
    char: '思', act: 4, scene: 'a4.tree', tier: 'extra', meanings: ['think of', 'feel'], readings: [kun('おも', 'う'), on('し')], strokes: 9,
    layout: 'tb', parts: [p('田'), p('心')], story: { truth: 'history', text: 'A head and a heart: to think of someone.' },
    note: 'The top looks like a rice field. It began as a drawing of the top of a head.',
  },

  // ───────────────────────── The long ways round (docs/EXPANSION.md). Read and checked in docs/REVIEW-JA-3.md
  {
    char: '竹', act: 2, scene: 'a2.bamboo', tier: 'extra', meanings: ['bamboo'], readings: [kun('たけ'), on('ちく')], strokes: 6,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Two sprigs of bamboo, with their leaves hanging down.' },
    note: 'You will find it on top of many things that are made of it: chopsticks, baskets, flutes.',
  },
  {
    char: '電', act: 2, scene: 'a2.weather', tier: 'extra', meanings: ['electricity', 'lightning'], readings: [on('でん')], strokes: 13,
    layout: 'tb', parts: [p('雨'), p('申', 'bolt')], story: { truth: 'history', text: 'Rain, and under it an old drawing of a flash. It meant lightning, long before there were lamps.' },
    note: 'It looks like 雷, thunder, with a tail. You can think of a plug.',
  },
  {
    char: '枚', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['used to count flat things'], readings: [on('まい')], strokes: 8,
    layout: 'lr', parts: [p('木'), p('攵')], story: { truth: 'tradition', text: 'The old books say: a branch, just right for a stick. How it came to count flat things, nobody wrote down.' },
    note: 'Paper, plates, shirts, tickets, blankets.',
  },
  {
    char: '杯', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['cup', 'used to count cupfuls'], readings: [on('はい')], strokes: 8,
    layout: 'lr', parts: [p('木'), p('不')], story: { truth: 'history', text: 'Wood on the left, because cups were made of it. It counts what is in them.' },
    note: 'The right side is there for its sound. Said as いっぱい it also means: full.',
  },
  {
    char: '匹', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['used to count small animals'], readings: [kun('ひき')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'tradition', text: 'The old books say: a length of cloth. Then it counted horses. Now it counts cats, frogs and fish.' },
    note: 'Horses have moved up since. They are counted with 頭 today.',
  },
  {
    char: '傘', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['umbrella'], readings: [kun('かさ')], strokes: 12,
    layout: 'single', parts: [], story: { truth: 'history', text: 'An open umbrella: the roof, the ribs, the handle.' },
  },
  {
    char: '台', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['stand', 'used to count machines'], readings: [on('だい')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of something that stands on a box and hums. It counts machines.' },
    note: 'Really it is a short way to write an old sign for a high terrace. Pianos and beds count as machines, too.',
  },
  {
    char: '冊', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['used to count books'], readings: [on('さつ')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Strips of bamboo, tied together with a string. That is what a book was, before there was paper.' },
  },
  {
    char: '頭', act: 3, scene: 'a3.office', tier: 'extra', meanings: ['head', 'used to count big animals'], readings: [on('とう'), kun('あたま')], strokes: 16,
    layout: 'lr', parts: [p('豆'), p('頁')], story: { truth: 'history', text: 'The right half began as a drawing of a person who is mostly head.' },
    note: 'The left half is there for its sound. Big animals are counted by the head, as in fifty head of cattle. So are butterflies.',
  },
  {
    char: '車', act: 3, scene: 'a3.nighttrain', tier: 'extra', meanings: ['cart, wheel', 'car'], readings: [kun('くるま'), on('しゃ')], strokes: 7,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A cart, seen from above: the box in the middle, a wheel on either side, and the axle through all of it.' },
  },
  {
    char: '茶', act: 4, scene: 'a4.teahouse', tier: 'extra', meanings: ['tea'], readings: [on('ちゃ')], strokes: 9,
    layout: 'tb', parts: [p('艹'), p('人'), p('木')], story: { truth: 'playful', text: 'Think of a person between the leaves and the tree, picking.' },
    note: 'Cha and tea are the same old word. One went round the world by land, the other by ship.',
  },
];

/**
 * Parts that are not characters the player learns, or shapes that known characters take inside others.
 * Do not print these as text: several (𡗗 𠦝 亖 氐, fire-top, bird-top) exist in few fonts or in none.
 * Draw them with the strokes of the character they belong to: see partStrokes().
 */
export const COMPONENTS: ReadonlyArray<{ char: string; strokes: number; label: string; is?: string }> = [
  { char: '亻', strokes: 2, label: 'person, at the side', is: '人' },
  { char: '儿', strokes: 2, label: 'person, underneath', is: '人' },
  { char: 'fire-top', strokes: 4, label: 'fire, on top', is: '火' },
  { char: 'bird-top', strokes: 7, label: 'bird, feet tucked in', is: '鳥' },
  { char: '喬', strokes: 12, label: 'tall and bent' },
  { char: '⺮', strokes: 6, label: 'bamboo, on top' },
  { char: '者', strokes: 9, label: 'somebody' },
  { char: '广', strokes: 3, label: 'edge of a roof' },
  { char: '廷', strokes: 7, label: 'open court' },
  { char: '丁', strokes: 2, label: 'post' },
  { char: '生', strokes: 5, label: 'be born' },
  { char: '艹', strokes: 3, label: 'plant' },
  { char: '化', strokes: 4, label: 'change' },
  { char: '糸', strokes: 6, label: 'thread' },
  { char: '氏', strokes: 4, label: 'clan' },
  { char: '禾', strokes: 5, label: 'grain' },
  { char: '夂', strokes: 3, label: 'end of a thread' },
  { char: '冫', strokes: 2, label: 'ice' },
  { char: 'ヨ', strokes: 3, label: 'broom' },
  { char: '云', strokes: 4, label: 'curl of cloud' },
  { char: '𡗗', strokes: 5, label: 'sprouting plants' },
  { char: '氐', strokes: 5, label: 'bottom' },
  { char: '𠦝', strokes: 8, label: 'sun in the grass' },
  { char: '亖', strokes: 4, label: 'rising lines' },
  { char: '世', strokes: 5, label: 'leaves' },
  { char: '売', strokes: 7, label: 'sell' },
  { char: '聿', strokes: 6, label: 'hand with a brush' },
  { char: '曰', strokes: 4, label: 'speak' },
  { char: '廾', strokes: 3, label: 'two hands', is: '手' },
  { char: '才', strokes: 3, label: 'wedge' },
  { char: '丶', strokes: 1, label: 'dot' },
  { char: '几', strokes: 2, label: 'wind, blowing around', is: '風' },
  { char: '止', strokes: 4, label: 'stop' },
  { char: '巾', strokes: 3, label: 'cloth' },
  { char: 'bolt', strokes: 5, label: 'a flash of lightning', is: '申' },
  { char: '攵', strokes: 4, label: 'hand with a stick' },
  { char: '不', strokes: 4, label: 'not' },
  { char: '豆', strokes: 7, label: 'a pot on a foot; beans' },
  { char: '頁', strokes: 9, label: 'head' },
];

const BY_CHAR: ReadonlyMap<string, Kanji> = new Map(KANJI.map((k) => [k.char, k]));

export function kanji(char: string): Kanji | undefined {
  return BY_CHAR.get(char);
}

// ───────────────────────── Fusions

export interface Fusion {
  result: string;
  /** the pieces the player holds */
  parts: readonly string[];
  layout: Layout;
  /** a different set of pieces that also gives this result, with the reason why */
  alt?: string;
}

/** Characters whose parts are never handed out as separate pieces: their pieces are shapes, not things. */
const NOT_FUSABLE = new Set(['春', '朝', '低', '書', '葉', '言', '庭', '箸', '電', '枚', '杯', '頭', '茶']);

/**
 * The hook at the foot of 電 as a loose thing (a2.weather). A private sign: before it is shown the scene draws it once with
 * addDrawing(TAIL, [the last stroke of glyph('電')]).
 */
export const TAIL = '\ue7d0';

export const FUSIONS: readonly Fusion[] = [
  ...KANJI.filter((k) => k.parts.length > 0 && !NOT_FUSABLE.has(k.char)).map(
    (k): Fusion => ({ result: k.char, parts: k.parts.map((q) => q.part), layout: k.layout }),
  ),
  { result: '森', parts: ['林', '木'], layout: 'tri', alt: 'One more tree.' },
  { result: '間', parts: ['門', '月'], layout: 'in', alt: 'The way it was written long ago: moonlight through the crack.' },
  { result: '開', parts: ['閂', '手'], layout: 'in', alt: 'Hands under the bar.' },
  // the weather house (a2.weather): the cat of thunder gets a tail. A picture for remembering, not where the sign comes from
  { result: '電', parts: ['雷', TAIL], layout: 'mark', alt: 'Thunder with a tail.' },
];

/** Real characters with ugly meanings. fuse() treats them as "no such character" and nobody ever finds out. */
const REFUSED: ReadonlyArray<readonly string[]> = [
  ['女', '女', '女'],
  ['女', '女'],
  ['男', '男', '女'],
  ['男', '女', '女'],
];

const keyOf = (parts: readonly string[]): string => [...parts].sort().join('');
const REFUSED_KEYS = new Set(REFUSED.map(keyOf));

const BY_PARTS: ReadonlyMap<string, readonly Fusion[]> = (() => {
  const m = new Map<string, Fusion[]>();
  for (const f of FUSIONS) {
    const k = keyOf(f.parts);
    const list = m.get(k);
    if (list) list.push(f);
    else m.set(k, [f]);
  }
  return m;
})();

/**
 * What do these pieces make? Order does not matter unless two characters share the same pieces
 * (sun over tree 杲, tree over sun 杳, sun in the tree 東): then the arrangement decides:
 * pass the pieces in reading order (top first, frame first) and the layout.
 */
export function fuse(parts: readonly string[], layout?: Layout): Fusion | undefined {
  const key = keyOf(parts);
  if (REFUSED_KEYS.has(key)) return undefined;
  const found = BY_PARTS.get(key);
  if (!found) return undefined;
  if (found.length === 1) return found[0];
  const same = found.filter((f) => (layout === undefined || f.layout === layout) && f.parts.every((q, i) => q === parts[i]));
  if (same.length > 0) return same[0];
  return layout === undefined ? found[0] : found.find((f) => f.layout === layout);
}

/**
 * Which strokes belong to which part, 0-based and end-exclusive, in writing order.
 * Lets the ink engine fly the parts together. undefined where the strokes interleave (東; 氷, whose dot is the second stroke) and for plain pictures.
 */
export function partStrokes(char: string): ReadonlyArray<{ part: string; shape: string; from: number; to: number }> | undefined {
  const k = BY_CHAR.get(char);
  if (!k || k.parts.length === 0 || char === '東' || char === '氷') return undefined;
  let at = 0;
  return k.parts.map((q) => {
    const shape = q.as ?? q.part;
    const n = COMPONENTS.find((c) => c.char === shape)?.strokes ?? BY_CHAR.get(shape)?.strokes ?? 0;
    const from = at;
    at += n;
    return { part: q.part, shape, from, to: at };
  });
}

/** Every piece that could still lead somewhere, given what is already on the anvil. For gentle hints. */
export function fusionsUsing(parts: readonly string[]): readonly Fusion[] {
  return FUSIONS.filter((f) => {
    const left = [...f.parts];
    for (const q of parts) {
      const i = left.indexOf(q);
      if (i < 0) return false;
      left.splice(i, 1);
    }
    return true;
  });
}
