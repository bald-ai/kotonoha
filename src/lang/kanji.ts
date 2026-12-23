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
  /** only the readings this game uses. The first is the one the River Folk teach */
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
    char: '山', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['mountain'], readings: [kun('やま')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Three peaks, the tallest in the middle.' },
  },
  {
    char: '川', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['river'], readings: [kun('かわ')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Water running between two banks.' },
  },
  {
    char: '木', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['tree', 'wood'], readings: [kun('き')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A trunk, with branches above and roots below.' },
  },
  {
    char: '人', act: 1, scene: 'a1.trailhead', tier: 'core', meanings: ['person'], readings: [kun('ひと')], strokes: 2,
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
    char: '石', act: 1, scene: 'a1.trailhead', tier: 'extra', meanings: ['stone'], readings: [kun('いし')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A stone lying at the foot of a cliff.' },
  },
  {
    char: '岩', act: 1, scene: 'a1.trailhead', tier: 'extra', meanings: ['rock', 'boulder'], readings: [kun('いわ')], strokes: 8,
    layout: 'tb', parts: [p('山'), p('石')], story: { truth: 'history', text: 'Mountain and stone: a great rock.' },
  },

  // ───────────────────────── Act I · Shrine of Sun and Moon
  {
    char: '日', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['sun', 'day'], readings: [kun('ひ'), on('に')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'The sun with a dot in it. It was round once. Writing made it square.' },
  },
  {
    char: '月', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['moon', 'month'], readings: [kun('つき')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A crescent moon.' },
  },
  {
    char: '火', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['fire'], readings: [kun('ひ')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Flames, leaping.' },
  },
  {
    char: '水', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['water'], readings: [kun('みず'), on('すい')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A stream, with drops flying off on both sides.' },
  },
  {
    char: '明', act: 1, scene: 'a1.shrine', tier: 'core', meanings: ['bright', 'light'], readings: [kun('あか', 'るい')], strokes: 8,
    layout: 'lr', parts: [p('日'), p('月')], story: { truth: 'history', text: 'The sun and the moon, together: bright.' },
    note: 'Another ancient way to write it was a window and the moon: moonlight coming into a room.',
  },
  {
    char: '炎', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['blaze', 'flame'], readings: [kun('ほのお')], strokes: 8,
    layout: 'tb', parts: [p('火'), p('火')], story: { truth: 'history', text: 'Fire on fire: a blaze.' },
  },
  {
    char: '晶', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['sparkle', 'crystal'], readings: [on('しょう')], strokes: 12,
    layout: 'tri', parts: [p('日'), p('日'), p('日')], story: { truth: 'history', text: 'Three bright lights. It began as three stars.' },
    note: '水晶, "water sparkle", is rock crystal.',
  },
  {
    char: '杲', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['bright day'], readings: [on('こう')], strokes: 8,
    layout: 'tb', parts: [p('日'), p('木')], story: { truth: 'history', text: 'The sun has climbed above the tree: broad daylight.' },
    note: 'A rare character. Most people in Japan have never written it.',
  },
  {
    char: '杳', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['dusk', 'dark'], readings: [on('よう')], strokes: 8,
    layout: 'tb', parts: [p('木'), p('日')], story: { truth: 'history', text: 'The sun has sunk below the tree: dark.' },
    note: 'A rare character. Most people in Japan have never written it.',
  },
  {
    char: '東', act: 1, scene: 'a1.shrine', tier: 'extra', meanings: ['east'], readings: [kun('ひがし')], strokes: 8,
    layout: 'in', parts: [p('木'), p('日')], story: { truth: 'tradition', text: 'An old story: the sun coming up behind a tree. East.' },
    note: 'The story is 1,900 years old. Scholars now think it began as a drawing of a tied-up sack.',
  },

  // ───────────────────────── Act I · The Grove
  {
    char: '林', act: 1, scene: 'a1.grove', tier: 'core', meanings: ['grove', 'small wood'], readings: [kun('はやし')], strokes: 8,
    layout: 'lr', parts: [p('木'), p('木')], story: { truth: 'history', text: 'Two trees: a grove.' },
  },
  {
    char: '森', act: 1, scene: 'a1.grove', tier: 'core', meanings: ['forest'], readings: [kun('もり')], strokes: 12,
    layout: 'tri', parts: [p('木'), p('木'), p('木')], story: { truth: 'history', text: 'Three trees: a forest. Three of a thing often means a lot of it.' },
  },
  {
    char: '休', act: 1, scene: 'a1.grove', tier: 'core', meanings: ['rest'], readings: [kun('やす', 'む'), on('きゅう')], strokes: 6,
    layout: 'lr', parts: [p('人', '亻'), p('木')], story: { truth: 'history', text: 'A person leaning against a tree: rest.' },
  },
  {
    char: '本', act: 1, scene: 'a1.grove', tier: 'extra', meanings: ['root, origin', 'book'], readings: [on('ほん')], strokes: 5,
    layout: 'mark', parts: [p('木'), p('一')], story: { truth: 'history', text: 'A mark at the foot of a tree: the root, where things begin.' },
    note: 'Today it also means "book". And 日本, "where the sun begins", is Japan.',
  },
  {
    char: '仙', act: 1, scene: 'a1.grove', tier: 'extra', meanings: ['mountain sage'], readings: [on('せん')], strokes: 5,
    layout: 'lr', parts: [p('人', '亻'), p('山')], story: { truth: 'history', text: 'A person of the mountain: a sage who never grows old.' },
  },

  // ───────────────────────── Act I · Rice terraces
  {
    char: '田', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['rice field'], readings: [kun('た'), on('でん')], strokes: 5,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Rice fields from above, with paths between them.' },
  },
  {
    char: '力', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['strength', 'power'], readings: [kun('ちから')], strokes: 2,
    layout: 'single', parts: [], story: { truth: 'history', text: 'An old plough. Ploughing takes strength.' },
    note: 'Older books see a bent arm with a muscle. Take your pick; most scholars now say plough.',
  },
  {
    char: '男', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['man'], readings: [kun('おとこ'), on('だん')], strokes: 7,
    layout: 'tb', parts: [p('田'), p('力')], story: { truth: 'history', text: 'A rice field and a plough: man.' },
  },
  {
    char: '女', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['woman'], readings: [kun('おんな'), on('じょ')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A woman kneeling, her hands folded.' },
  },
  {
    char: '子', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['child'], readings: [kun('こ'), on('し')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A baby: big head, arms out, legs wrapped up.' },
  },
  {
    char: '好', act: 1, scene: 'a1.terraces', tier: 'core', meanings: ['like', 'be fond of'], readings: [kun('す', 'き')], strokes: 6,
    layout: 'lr', parts: [p('女'), p('子')], story: { truth: 'history', text: 'A woman and her child: to be fond of, to like.' },
  },
  {
    char: '畑', act: 1, scene: 'a1.terraces', tier: 'extra', meanings: ['vegetable field'], readings: [kun('はたけ')], strokes: 9, madeInJapan: true,
    layout: 'lr', parts: [p('火'), p('田')], story: { truth: 'history', text: 'Fire and a rice field: a dry field, cleared by burning.' },
  },
  {
    char: '犬', act: 1, scene: 'a1.terraces', tier: 'extra', meanings: ['dog'], readings: [kun('いぬ')], strokes: 4,
    layout: 'mark', parts: [p('大'), p('丶')], story: { truth: 'playful', text: 'Looks like something big, 大, with one ear up. Really it was a drawing of a whole dog.' },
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
    char: '手', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['hand'], readings: [kun('て')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A hand with its fingers spread.' },
  },
  {
    char: '問', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['ask'], readings: [kun('と', 'う')], strokes: 11,
    layout: 'in', parts: [p('門'), p('口')], story: { truth: 'playful', text: 'Think of a mouth at the gate: who is there? Ask.' },
    note: 'In truth the mouth carries the meaning and the gate, mon, only lends its sound.',
  },
  {
    char: '聞', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['hear', 'listen'], readings: [kun('き', 'く')], strokes: 14,
    layout: 'in', parts: [p('門'), p('耳')], story: { truth: 'playful', text: 'Think of an ear at the gate: listen.' },
    note: 'In truth the ear carries the meaning and the gate only lends its sound.',
  },
  {
    char: '間', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['between', 'gap'], readings: [kun('あいだ'), on('げん')], strokes: 12,
    layout: 'in', parts: [p('門'), p('日')], story: { truth: 'history', text: 'The gate is shut, yet light comes through the crack: a gap, between.' },
    note: 'It used to be moonlight. The old form has 月 in the gate, not 日.',
  },
  {
    char: '開', act: 1, scene: 'a1.gate', tier: 'core', meanings: ['open'], readings: [kun('あ', 'ける')], strokes: 12,
    layout: 'in', parts: [p('門'), p('一'), p('手', '廾')], story: { truth: 'history', text: 'Two hands lift the bar off the gate: open.' },
    note: 'The bar is the line on top. The two legs under it were once two hands.',
  },
  {
    char: '閂', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['bolt, bar of a gate'], readings: [kun('かんぬき')], strokes: 9,
    layout: 'in', parts: [p('門'), p('一')], story: { truth: 'history', text: 'A bar across the gate: bolted.' },
  },
  {
    char: '閉', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['close', 'shut'], readings: [kun('し', 'める')], strokes: 11,
    layout: 'in', parts: [p('門'), p('才')], story: { truth: 'history', text: 'The gate, wedged shut: closed.' },
    note: 'You will find 開 and 閉 on the buttons of every lift in Japan, and press the wrong one, like everybody.',
  },
  {
    char: '閃', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['flash'], readings: [kun('ひらめ', 'く')], strokes: 10,
    layout: 'in', parts: [p('門'), p('人')], story: { truth: 'history', text: 'Somebody glimpsed in a gateway. There, and gone: a flash.' },
  },
  {
    char: '閑', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['quiet', 'leisure'], readings: [on('かん')], strokes: 12,
    layout: 'in', parts: [p('門'), p('木')], story: { truth: 'history', text: 'A beam across the gate. No visitors today: peace and quiet.' },
  },
  {
    char: '閊', act: 1, scene: 'a1.gate', tier: 'extra', meanings: ['stuck'], readings: [kun('つか', 'える')], strokes: 11, madeInJapan: true,
    layout: 'in', parts: [p('門'), p('山')], story: { truth: 'history', text: 'A mountain in a gateway: stuck.' },
  },

  // ───────────────────────── Act II · Echo Pools
  {
    char: '紙', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['paper'], readings: [kun('かみ')], strokes: 10,
    layout: 'lr', parts: [p('糸'), p('氏')], story: { truth: 'history', text: 'Thread on the left, because paper is made of fibres.' },
    note: 'The right side is there for its sound.',
  },
  {
    char: '花', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['flower', 'blossom'], readings: [kun('はな')], strokes: 7,
    layout: 'tb', parts: [p('艹'), p('化')], story: { truth: 'playful', text: 'Think of a plant that transforms itself: a flower.' },
    note: 'The top is "plant". The bottom does mean "change", but it is there for its sound.',
  },
  {
    char: '雨', act: 2, scene: 'a2.pools', tier: 'core', meanings: ['rain'], readings: [kun('あめ')], strokes: 8,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Drops falling from the sky.' },
  },
  {
    char: '雲', act: 2, scene: 'a2.pools', tier: 'extra', meanings: ['cloud'], readings: [kun('くも')], strokes: 12,
    layout: 'tb', parts: [p('雨'), p('云')], story: { truth: 'history', text: 'Rain, and under it a curl of cloud.' },
  },
  {
    char: '雫', act: 2, scene: 'a2.pools', tier: 'extra', meanings: ['drop, droplet'], readings: [kun('しずく')], strokes: 11,
    layout: 'tb', parts: [p('雨'), p('下')], story: { truth: 'history', text: 'Rain, on its way down: a drop.' },
  },
  {
    char: '雷', act: 2, scene: 'a2.pools', tier: 'extra', meanings: ['thunder'], readings: [kun('かみなり')], strokes: 13,
    layout: 'tb', parts: [p('雨'), p('田')], story: { truth: 'playful', text: 'Think of rain and lightning over the rice fields.' },
    note: 'The lower part was not a field at first. It was a picture of thunder rolling, round and round.',
  },

  // ───────────────────────── Act III · the envelope
  {
    char: '名', act: 3, scene: 'a3.market', tier: 'core', meanings: ['name'], readings: [kun('な')], strokes: 6,
    layout: 'tb', parts: [p('夕'), p('口')], story: { truth: 'tradition', text: 'Evening and a mouth. In the dark you cannot see each other, so you say your name.' },
    note: 'It also looks exactly like タ and ロ: Taro, the most ordinary name in Japan.',
  },
  {
    char: '前', act: 3, scene: 'a3.market', tier: 'extra', meanings: ['front, before'], readings: [kun('まえ')], strokes: 9,
    layout: 'single', parts: [], story: { truth: 'history', text: 'It began as a foot in a boat: you move forward without taking a step.' },
    note: 'In 名前, "name".',
  },
  {
    char: '夕', act: 3, scene: 'a3.market', tier: 'extra', meanings: ['evening'], readings: [kun('ゆう')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A thin moon, just risen: evening.' },
  },

  // ───────────────────────── Act IV · Garden of Four Seasons
  {
    char: '春', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['spring'], readings: [kun('はる')], strokes: 9,
    layout: 'tb', parts: [p('𡗗'), p('日')], story: { truth: 'history', text: 'Plants pushing up, and the sun.' },
  },
  {
    char: '夏', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['summer'], readings: [kun('なつ')], strokes: 10,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a big hat on top and dancing feet below: a summer festival.' },
    note: 'It began as a drawing of a person. Nobody is sure what the person was doing.',
  },
  {
    char: '秋', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['autumn'], readings: [kun('あき')], strokes: 9,
    layout: 'lr', parts: [p('禾'), p('火')], story: { truth: 'history', text: 'Grain and fire: the harvest is in and the stubble burns.' },
    note: 'The oldest form also had an insect in it, chirping.',
  },
  {
    char: '冬', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['winter'], readings: [kun('ふゆ')], strokes: 5,
    layout: 'tb', parts: [p('夂'), p('冫')], story: { truth: 'history', text: 'The end of a thread, and two drops of ice: the year runs out.' },
  },
  {
    char: '雪', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['snow'], readings: [kun('ゆき')], strokes: 11,
    layout: 'tb', parts: [p('雨'), p('ヨ')], story: { truth: 'tradition', text: 'Rain you can sweep. The lower part is what is left of a broom.' },
  },
  {
    char: '椛', act: 4, scene: 'a4.seasons', tier: 'extra', meanings: ['red autumn leaves'], readings: [kun('もみじ')], strokes: 11, madeInJapan: true,
    layout: 'lr', parts: [p('木'), p('花')], story: { truth: 'history', text: 'A tree that flowers in autumn: its leaves turn red.' },
  },
  {
    char: '今', act: 4, scene: 'a4.seasons', tier: 'core', meanings: ['now'], readings: [kun('いま')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a small roof you have just stepped under: now.' },
  },

  // ───────────────────────── Act IV · The Steles
  {
    char: '大', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['big'], readings: [kun('おお', 'きい')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A person with arms and legs spread wide: this big!' },
  },
  {
    char: '小', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['small'], readings: [kun('ちい', 'さい')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'Three tiny grains: small.' },
  },
  {
    char: '高', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['high, tall', 'expensive'], readings: [kun('たか', 'い')], strokes: 10,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A tower over a gate: high. For things in a shop it means expensive.' },
  },
  {
    char: '低', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['low'], readings: [kun('ひく', 'い')], strokes: 7,
    layout: 'lr', parts: [p('人', '亻'), p('氐')], story: { truth: 'history', text: 'A person, and a line drawn at the very bottom: low.' },
  },
  {
    char: '上', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['above', 'top, up'], readings: [kun('うえ')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A mark above the line.' },
  },
  {
    char: '下', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['below', 'bottom, down'], readings: [kun('した')], strokes: 3,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A mark below the line.' },
  },
  {
    char: '中', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['inside', 'middle'], readings: [kun('なか')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A pole straight through the middle.' },
  },
  {
    char: '夜', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['night'], readings: [kun('よる')], strokes: 8,
    layout: 'single', parts: [], story: { truth: 'playful', text: 'Think of a person under a roof, with the evening moon beside them.' },
    note: 'The moon, 夕, really is in there.',
  },
  {
    char: '朝', act: 4, scene: 'a4.steles', tier: 'core', meanings: ['morning'], readings: [kun('あさ')], strokes: 12,
    layout: 'lr', parts: [p('𠦝'), p('月')], story: { truth: 'history', text: 'The sun rises through the grass while the moon is still in the sky.' },
  },
  {
    char: '天', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['heaven', 'sky'], readings: [on('てん')], strokes: 4,
    layout: 'tb', parts: [p('一'), p('大')], story: { truth: 'history', text: 'What is above a person, arms wide: heaven.' },
  },
  {
    char: '峠', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['mountain pass'], readings: [kun('とうげ')], strokes: 9, madeInJapan: true,
    layout: 'lr', parts: [p('山'), p('上'), p('下')], story: { truth: 'history', text: 'On the mountain, the place where up becomes down: the pass.' },
  },
  {
    char: '旦', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['daybreak'], readings: [on('たん')], strokes: 5,
    layout: 'tb', parts: [p('日'), p('一')], story: { truth: 'history', text: 'The sun just over the horizon: daybreak.' },
    note: 'You meet it once a year: 元旦 is the morning of New Year\'s Day.',
  },
  {
    char: '風', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['wind'], readings: [kun('かぜ')], strokes: 9,
    layout: 'single', parts: [], story: { truth: 'tradition', text: 'There is an insect inside. The old books say: when the wind turns, the insects wake.' },
  },
  {
    char: '嵐', act: 4, scene: 'a4.steles', tier: 'extra', meanings: ['storm'], readings: [kun('あらし')], strokes: 12,
    layout: 'tb', parts: [p('山'), p('風')], story: { truth: 'history', text: 'Mountain and wind: a storm.' },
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
    char: '言', act: 4, scene: 'a4.elders', tier: 'core', meanings: ['say', 'word'], readings: [kun('こと'), kun('い', 'う')], strokes: 7,
    layout: 'tb', parts: [p('亖'), p('口')], story: { truth: 'playful', text: 'Think of a mouth, with words rising out of it.' },
    note: 'The mouth is really a mouth. What the lines above it were, nobody quite agrees.',
  },
  {
    char: '葉', act: 4, scene: 'a4.elders', tier: 'core', meanings: ['leaf'], readings: [kun('は')], strokes: 12,
    layout: 'tb', parts: [p('艹'), p('世'), p('木')], story: { truth: 'history', text: 'Leaves on top of a tree. The sprig above them says: a plant.' },
  },
  {
    char: '心', act: 4, scene: 'a4.tree', tier: 'core', meanings: ['heart', 'mind'], readings: [kun('こころ')], strokes: 4,
    layout: 'single', parts: [], story: { truth: 'history', text: 'A heart.' },
  },
  {
    char: '読', act: 4, scene: 'a4.tree', tier: 'core', meanings: ['read'], readings: [kun('よ', 'む')], strokes: 14,
    layout: 'lr', parts: [p('言'), p('売')], story: { truth: 'playful', text: 'Think of words on a market stall: you pick them up, and read.' },
    note: 'The right side means "sell", but it is only there for its sound.',
  },
  {
    char: '書', act: 4, scene: 'a4.tree', tier: 'core', meanings: ['write'], readings: [kun('か', 'く')], strokes: 10,
    layout: 'tb', parts: [p('聿'), p('曰')], story: { truth: 'history', text: 'The top is a hand holding a brush: write.' },
  },
  {
    char: '思', act: 4, scene: 'a4.tree', tier: 'core', meanings: ['think of', 'feel'], readings: [kun('おも', 'う')], strokes: 9,
    layout: 'tb', parts: [p('田'), p('心')], story: { truth: 'history', text: 'A head and a heart: to think of someone.' },
    note: 'The top looks like a rice field. It began as a drawing of the top of a head.',
  },
];

/** Parts that are not characters the player learns, or shapes that known characters take inside others. */
export const COMPONENTS: ReadonlyArray<{ char: string; strokes: number; label: string; is?: string }> = [
  { char: '亻', strokes: 2, label: 'person, at the side', is: '人' },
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

/** Characters whose parts the player never holds as separate pieces. */
const NOT_FUSABLE = new Set(['夏', '今', '言', '春', '冬', '朝', '低', '書', '葉', '読', '紙', '花', '秋', '雲', '雪', '閉', '犬']);

export const FUSIONS: readonly Fusion[] = [
  ...KANJI.filter((k) => k.parts.length > 0 && !NOT_FUSABLE.has(k.char)).map(
    (k): Fusion => ({ result: k.char, parts: k.parts.map((q) => q.part), layout: k.layout }),
  ),
  { result: '森', parts: ['林', '木'], layout: 'tri', alt: 'One more tree.' },
  { result: '間', parts: ['門', '月'], layout: 'in', alt: 'The way it was written long ago: moonlight through the crack.' },
  { result: '開', parts: ['閂', '手'], layout: 'in', alt: 'Hands under the bar.' },
  // Pieces that only exist as finds of their own, for whoever hands them out
  { result: '花', parts: ['艹', '化'], layout: 'tb' },
  { result: '紙', parts: ['糸', '氏'], layout: 'lr' },
  { result: '秋', parts: ['禾', '火'], layout: 'lr' },
  { result: '雪', parts: ['雨', 'ヨ'], layout: 'tb' },
  { result: '雲', parts: ['雨', '云'], layout: 'tb' },
  { result: '読', parts: ['言', '売'], layout: 'lr' },
  { result: '閉', parts: ['門', '才'], layout: 'in' },
  { result: '犬', parts: ['大', '丶'], layout: 'mark' },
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
