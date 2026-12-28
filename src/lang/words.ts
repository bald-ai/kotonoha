/**
 * The core vocabulary: every word the player is asked to know, plus true extras.
 * One word can have several faces. `kanjiAt` is where its picture is learned, `kanaAt` where its sound is.
 * 山 is a picture in Act I, and no riddle there asks how it sounds; やま is needed for the first time with the River Folk. (Both voices of every kanji stand on its card from the start: voices.ts.)
 */
import type { Act, Pos, SceneId, Tier } from './types';

export interface Word {
  id: string;
  /** spelled with kanji (and its hiragana tail), if the game ever shows it that way */
  kanji?: string;
  /** hiragana spelling, or katakana for foreign words. This is also the reading. */
  kana: string;
  romaji: string;
  meaning: string;
  /** what the pieces say, for real compounds: 花火 "flower fire" */
  literal?: string;
  pos: Pos;
  tier: Tier;
  kanjiAt?: SceneId;
  kanaAt?: SceneId;
  /** where it is met while only the spine is built, when its home is not on the spine. Same order: kanji, kana */
  spineKanjiAt?: SceneId;
  spineKanaAt?: SceneId;
  /** can it be drawn as one thing? */
  pic: boolean;
  note?: string;
  /** never shown, listed or glossed before the ending has revealed it */
  secret?: true;
}

/* prettier-ignore */
type Row = readonly [id: string, kanji: string, kana: string, romaji: string, meaning: string, pos: Pos, tier: Tier, kanjiAt: SceneId | '', kanaAt: SceneId | '', pic: 0 | 1, literal?: string, note?: string];

/* prettier-ignore */
const ROWS: readonly Row[] = [
  // ── Pictures from Act I, sounds from Act II
  ['yama', '山', 'やま', 'yama', 'mountain', 'noun', 'core', 'a1.trailhead', 'a2.ferry', 1],
  ['kawa', '川', 'かわ', 'kawa', 'river', 'noun', 'core', 'a1.trailhead', 'a2.ferry', 1],
  ['ki', '木', 'き', 'ki', 'tree', 'noun', 'core', 'a1.trailhead', 'a2.ferry', 1],
  ['hito', '人', 'ひと', 'hito', 'person', 'noun', 'core', 'a1.trailhead', 'a2.theatre', 1],
  ['ishi', '石', 'いし', 'ishi', 'stone', 'noun', 'extra', 'a1.trailhead', 'a2.pools', 1],
  ['hitotsu', '一つ', 'ひとつ', 'hitotsu', 'one, one thing', 'num', 'core', 'a1.trailhead', 'a2.ferry', 0],
  ['futatsu', '二つ', 'ふたつ', 'futatsu', 'two, two things', 'num', 'core', 'a1.trailhead', 'a2.ferry', 0],
  ['mittsu', '三つ', 'みっつ', 'mittsu', 'three, three things', 'num', 'core', 'a1.trailhead', 'a2.ferry', 0],
  ['hi.sun', '日', 'ひ', 'hi', 'sun, day', 'noun', 'core', 'a1.shrine', 'a2.theatre', 1],
  ['tsuki', '月', 'つき', 'tsuki', 'moon', 'noun', 'core', 'a1.shrine', 'a2.ferry', 1],
  ['hi.fire', '火', 'ひ', 'hi', 'fire', 'noun', 'core', 'a1.shrine', 'a2.theatre', 1],
  ['mizu', '水', 'みず', 'mizu', 'water', 'noun', 'core', 'a1.shrine', 'a2.pools', 1],
  ['akarui', '明るい', 'あかるい', 'akarui', 'bright', 'adj', 'extra', 'a1.shrine', 'a4.steles', 0],
  ['hayashi', '林', 'はやし', 'hayashi', 'grove', 'noun', 'core', 'a1.grove', 'a2.theatre', 1],
  ['mori', '森', 'もり', 'mori', 'forest', 'noun', 'core', 'a1.grove', 'a2.theatre', 1],
  ['yasumu', '休む', 'やすむ', 'yasumu', 'rest', 'verb', 'extra', 'a1.grove', 'a2.theatre', 0],
  ['ta', '田', 'た', 'ta', 'rice field', 'noun', 'extra', 'a1.terraces', 'a2.pools', 1],
  ['chikara', '力', 'ちから', 'chikara', 'strength', 'noun', 'extra', 'a1.terraces', 'a2.pools', 0],
  ['otoko', '男', 'おとこ', 'otoko', 'man', 'noun', 'extra', 'a1.terraces', 'a2.pools', 1],
  ['onna', '女', 'おんな', 'onna', 'woman', 'noun', 'extra', 'a1.terraces', 'a2.pools', 1],
  ['ko', '子', 'こ', 'ko', 'child', 'noun', 'extra', 'a1.terraces', 'a2.pools', 1],
  ['suki', '好き', 'すき', 'suki', 'to like', 'na', 'core', 'a1.terraces', 'a2.theatre', 0],
  ['mon', '門', 'もん', 'mon', 'gate', 'noun', 'extra', 'a1.gate', 'a2.pools', 1],
  ['kuchi', '口', 'くち', 'kuchi', 'mouth', 'noun', 'extra', 'a1.gate', 'a2.pools', 1],
  ['mimi', '耳', 'みみ', 'mimi', 'ear', 'noun', 'extra', 'a1.gate', 'a2.pools', 1],
  ['te', '手', 'て', 'te', 'hand', 'noun', 'core', 'a1.gate', 'a2.pools', 1],

  // ── Real words made of Act I kanji. Side by side, not fused.
  ['kazan', '火山', 'かざん', 'kazan', 'volcano', 'noun', 'extra', 'a1.grove', '', 1, 'fire mountain'],
  ['sanka', '山火', 'さんか', 'sanka', 'wildfire', 'noun', 'extra', 'a1.grove', '', 1, 'mountain fire', 'The last sign says what a thing is: 火山 is a mountain, 山火 is a fire. The everyday word is 山火事.'],
  ['sansui', '山水', 'さんすい', 'sansui', 'landscape', 'noun', 'extra', 'a1.shrine', '', 1, 'mountain water', 'The old word for ink paintings of mountains and rivers. You are standing in one.'],
  ['kyuukazan', '休火山', 'きゅうかざん', 'kyuukazan', 'sleeping volcano', 'noun', 'extra', 'a1.grove', '', 1, 'resting fire mountain', 'An older word, still loved. The people who measure volcanoes never promise that one is asleep.'],
  ['ashita', '明日', 'あした', 'ashita', 'tomorrow', 'noun', 'extra', 'a1.shrine', '', 0, 'bright day', 'Neither sign says its own sound here. Together they simply say ashita.'],
  ['amanogawa', '天の川', 'あまのがわ', 'amanogawa', 'the Milky Way', 'noun', 'extra', 'a1.shrine', '', 1, 'river of heaven', '天 says ama here, its old Japanese word, and kawa softens to gawa.'],
  ['kyuujitsu', '休日', 'きゅうじつ', 'kyuujitsu', 'day off', 'noun', 'extra', 'a1.grove', '', 0, 'rest day'],
  ['shinrin', '森林', 'しんりん', 'shinrin', 'woodland', 'noun', 'extra', 'a1.grove', '', 1, 'forest grove'],
  ['suiden', '水田', 'すいでん', 'suiden', 'flooded rice field', 'noun', 'extra', 'a1.terraces', '', 1, 'water field'],
  ['danshi', '男子', 'だんし', 'danshi', 'boy', 'noun', 'extra', 'a1.terraces', '', 1, 'man child'],
  ['joshi', '女子', 'じょし', 'joshi', 'girl', 'noun', 'extra', 'a1.terraces', '', 1, 'woman child'],
  ['ningen', '人間', 'にんげん', 'ningen', 'human being', 'noun', 'extra', 'a1.gate', '', 1, 'person between', 'A human being is what happens between people. The word came from Buddhism, where it meant the world people live in.'],
  ['suimon', '水門', 'すいもん', 'suimon', 'floodgate', 'noun', 'extra', 'a1.gate', '', 1, 'water gate'],
  ['kakou', '火口', 'かこう', 'kakou', 'crater', 'noun', 'extra', 'a1.gate', '', 1, 'fire mouth'],
  ['jinkou', '人口', 'じんこう', 'jinkou', 'population', 'noun', 'extra', 'a1.gate', '', 0, 'person mouths', 'Counted in mouths, because every one of them has to be fed.'],
  ['nihon', '日本', 'にほん', 'nihon', 'Japan', 'noun', 'extra', 'a4.elders', 'a4.elders', 0, 'where the sun begins'],
  ['otona', '大人', 'おとな', 'otona', 'grown-up', 'noun', 'extra', 'a4.steles', 'a4.steles', 1, 'big person', 'Neither sign says its own sound here. Together they simply say otona.'],
  ['onnade', '女手', 'おんなで', 'onnade', 'an old name for the River script', 'noun', 'extra', 'a4.elders', 'a4.elders', 0, "women's hand", 'A thousand years ago the women at court wrote in it, and wrote the best books in Japan.'],

  // ── Act II, River
  ['niwa', '庭', 'にわ', 'niwa', 'garden', 'noun', 'core', 'a2.garden', 'a2.ferry', 1],
  ['kani', '', 'かに', 'kani', 'crab', 'noun', 'core', '', 'a2.ferry', 1],
  ['wani', '', 'わに', 'wani', 'crocodile', 'noun', 'core', '', 'a2.ferry', 1],
  ['kasa', '', 'かさ', 'kasa', 'umbrella', 'noun', 'core', '', 'a2.ferry', 1],
  ['kame', '', 'かめ', 'kame', 'turtle', 'noun', 'core', '', 'a2.ferry', 1],
  ['kitsutsuki', '', 'きつつき', 'kitsutsuki', 'woodpecker', 'noun', 'extra', '', 'a2.ferry', 1],
  ['neko', '', 'ねこ', 'neko', 'cat', 'noun', 'core', '', 'a2.theatre', 1],
  ['sakana', '', 'さかな', 'sakana', 'fish', 'noun', 'core', '', 'a2.theatre', 1],
  ['taberu', '', 'たべる', 'taberu', 'eat', 'verb', 'core', '', 'a2.theatre', 0],
  ['kaeru.home', '', 'かえる', 'kaeru', 'go home', 'verb', 'core', '', 'a2.theatre', 0, '', 'Spelled like the frog.'],
  ['sora', '', 'そら', 'sora', 'sky', 'noun', 'core', '', 'a2.theatre', 1],
  ['hibana', '火花', 'ひばな', 'hibana', 'sparks', 'noun', 'extra', 'a2.finale', 'a2.finale', 1, 'fire flower'],
  ['haniwa', '', 'はにわ', 'haniwa', 'clay figure from an old tomb', 'noun', 'extra', '', 'a2.garden', 1],
  ['kimono', '', 'きもの', 'kimono', 'kimono', 'noun', 'core', '', 'a2.garden', 1, 'thing to wear'],
  ['hakimono', '', 'はきもの', 'hakimono', 'shoes', 'noun', 'core', '', 'a2.garden', 1, 'thing to put your feet in'],
  ['ichiwa', '一羽', 'いちわ', 'ichiwa', 'one (bird)', 'num', 'extra', 'a2.garden', 'a2.garden', 0, 'one wing'],
  ['yottsu', '四つ', 'よっつ', 'yottsu', 'four, four things', 'num', 'extra', 'a1.trailhead', 'a2.ferry', 0],
  ['kitsune', '', 'きつね', 'kitsune', 'fox', 'noun', 'core', '', 'a2.theatre', 1],
  ['hana.flower', '花', 'はな', 'hana', 'flower', 'noun', 'core', 'a2.pools', 'a2.pools', 1],
  ['ame.rain', '雨', 'あめ', 'ame', 'rain', 'noun', 'core', 'a2.pools', 'a2.pools', 1],
  ['kami.paper', '紙', 'かみ', 'kami', 'paper', 'noun', 'core', 'a2.pools', 'a2.pools', 1],
  ['origami', '', 'おりがみ', 'origami', 'origami, folded paper', 'noun', 'core', '', 'a2.pools', 1, 'fold paper'],
  ['hashi.bridge', '橋', 'はし', 'hashi', 'bridge', 'noun', 'core', 'a2.pools', 'a2.pools', 1],
  ['kono', '', 'この', 'kono', 'this', 'det', 'core', '', 'a2.pools', 0],
  ['tori', '鳥', 'とり', 'tori', 'bird', 'noun', 'core', 'a2.garden', 'a2.garden', 1],
  ['niwa.two', '二羽', 'にわ', 'niwa', 'two (birds)', 'num', 'core', 'a2.garden', 'a2.garden', 0, 'two wings'],
  ['kawakami', '川上', 'かわかみ', 'kawakami', 'upstream', 'noun', 'extra', 'a2.ferry', '', 0, 'river up'],
  ['kawashimo', '川下', 'かわしも', 'kawashimo', 'downstream', 'noun', 'extra', 'a2.ferry', '', 0, 'river down'],
  ['shima', '島', 'しま', 'shima', 'island', 'noun', 'extra', 'a2.ferry', 'a2.pools', 1],
  ['niwatori', '', 'にわとり', 'niwatori', 'chicken', 'noun', 'core', '', 'a2.garden', 1, 'garden bird'],
  ['hanabi', '花火', 'はなび', 'hanabi', 'fireworks', 'noun', 'core', 'a2.finale', 'a2.finale', 1, 'flower fire'],
  ['anata', '', 'あなた', 'anata', 'you', 'pron', 'core', '', 'a2.ferry', 0],
  ['yomu', '読む', 'よむ', 'yomu', 'read', 'verb', 'core', 'a3.market', 'a2.theatre', 0],
  ['kaku', '書く', 'かく', 'kaku', 'write, draw', 'verb', 'core', 'a1.trailhead', 'a2.theatre', 0],
  ['omou', '思う', 'おもう', 'omou', 'think of', 'verb', 'extra', 'a4.tree', 'a4.tree', 0],
  ['iru', '', 'いる', 'iru', 'be there (living things)', 'verb', 'core', '', 'a2.ferry', 0],
  ['aru', '', 'ある', 'aru', 'be there (things)', 'verb', 'core', '', 'a2.theatre', 0],
  ['naru', '', 'なる', 'naru', 'become', 'verb', 'core', '', 'a4.seasons', 0],
  ['mata', '', 'また', 'mata', 'again', 'adv', 'core', '', 'a2.theatre', 0, '', 'またね is how friends say goodbye: again.'],
  ['demo', '', 'でも', 'demo', 'but', 'adv', 'core', '', 'a2.theatre', 0],
  ['dakara', '', 'だから', 'dakara', 'so, that is why', 'adv', 'core', '', 'a2.theatre', 0],
  ['kimashita', '来ました', 'きました', 'kimashita', 'came', 'verb', 'core', 'a2.theatre', 'a2.theatre', 0],
  ['issho', '', 'いっしょに', 'issho ni', 'together', 'adv', 'core', '', 'a2.theatre', 0],
  ['ikimashou', '', 'いきましょう', 'ikimashou', "let's go", 'verb', 'core', '', 'a2.ferry', 0],
  ['hajimemashou', '', 'はじめましょう', 'hajimemashou', "let's begin", 'verb', 'core', '', 'a2.theatre', 0],
  ['yasumi', '休み', 'やすみ', 'yasumi', 'a break, a day off', 'noun', 'extra', 'a2.theatre', 'a2.theatre', 0, '', '休 on a shop door means: closed today.'],
  ['owari', '', 'おわり', 'owari', 'the end', 'noun', 'core', '', 'a2.theatre', 0],
  ['nai', '', 'ない', 'nai', 'there is none', 'adj', 'core', '', 'a2.ferry', 0],
  ['kudasai', '', 'ください', 'kudasai', 'please', 'verb', 'core', '', 'a2.pools', 0],
  ['iie', '', 'いいえ', 'iie', 'no', 'interj', 'core', '', 'a2.theatre', 0],
  ['samui', '', 'さむい', 'samui', 'cold', 'adj', 'core', '', 'a2.pools', 0],
  ['kirei', '', 'きれい', 'kirei', 'beautiful', 'na', 'core', '', 'a2.finale', 0],
  ['p.ne', '', 'ね', 'ne', 'you see it too', 'particle', 'core', '', 'a2.finale', 0, '', 'The smallest word in the language for "we".'],
  ['yomimashita', '', 'よみました', 'yomimashita', 'have read', 'verb', 'core', '', 'a2.finale', 0],

  // ── Act III
  ['hikari', '光', 'ひかり', 'hikari', 'light', 'noun', 'core', 'a3.cablecar', '', 1],
  ['me', '目', 'め', 'me', 'eye', 'noun', 'core', 'a3.robot', 'a2.pools', 1],
  ['ashi', '足', 'あし', 'ashi', 'foot, leg', 'noun', 'extra', 'a3.robot', '', 1],
  ['miru', '見る', 'みる', 'miru', 'see, look at', 'verb', 'core', 'a3.robot', 'a2.theatre', 0],
  ['namae', '名前', 'なまえ', 'namae', 'name', 'noun', 'core', 'a3.market', 'a3.market', 0],
  ['koohii', '', 'コーヒー', 'koohii', 'coffee', 'noun', 'core', '', 'a3.street', 1],
  ['nomimashou', '', 'のみましょう', 'nomimashou', "let's drink", 'verb', 'core', '', 'a3.street', 0, '', 'ノム, drink, comes from the man with the coffee. ましょう, let\'s, from the boat and the theatre.'],
  ['nara', '', 'ナラ', 'nara', 'oak', 'noun', 'extra', '', 'a3.nighttrain', 1, '', 'It sounds exactly like Nara, the old town where the deer bow to visitors.'],
  ['merii', '', 'メリー', 'merii', 'merry', 'interj', 'core', '', 'a3.market', 0],
  ['kurisumasu', '', 'クリスマス', 'kurisumasu', 'Christmas', 'noun', 'core', '', 'a3.market', 1],

  // ── Act IV, Summit
  ['haru', '春', 'はる', 'haru', 'spring', 'noun', 'core', 'a4.seasons', 'a4.seasons', 1],
  ['natsu', '夏', 'なつ', 'natsu', 'summer', 'noun', 'core', 'a4.seasons', 'a4.seasons', 1],
  ['aki', '秋', 'あき', 'aki', 'autumn', 'noun', 'core', 'a4.seasons', 'a4.seasons', 1],
  ['fuyu', '冬', 'ふゆ', 'fuyu', 'winter', 'noun', 'core', 'a4.seasons', 'a4.seasons', 1],
  ['yuki', '雪', 'ゆき', 'yuki', 'snow', 'noun', 'core', 'a2.theatre', 'a2.pools', 1],
  ['ima', '今', 'いま', 'ima', 'now', 'noun', 'core', 'a4.seasons', 'a4.seasons', 0],
  ['ookii', '大きい', 'おおきい', 'ookii', 'big', 'adj', 'core', 'a1.trailhead', 'a2.pools', 0],
  ['chiisai', '小さい', 'ちいさい', 'chiisai', 'small', 'adj', 'core', 'a3.street', 'a2.pools', 0],
  ['takai', '高い', 'たかい', 'takai', 'high, tall; expensive', 'adj', 'core', 'a4.steles', 'a2.ferry', 0],
  ['hikui', '低い', 'ひくい', 'hikui', 'low', 'adj', 'core', 'a4.steles', 'a4.steles', 0],
  ['ue', '上', 'うえ', 'ue', 'on, above', 'noun', 'core', 'a2.ferry', 'a2.theatre', 0],
  ['shita', '下', 'した', 'shita', 'under, below', 'noun', 'core', 'a2.ferry', 'a2.theatre', 0],
  ['naka', '中', 'なか', 'naka', 'in, inside', 'noun', 'core', 'a3.street', 'a2.theatre', 0],
  ['yoru', '夜', 'よる', 'yoru', 'night', 'noun', 'core', 'a2.theatre', 'a2.theatre', 1],
  ['asa', '朝', 'あさ', 'asa', 'morning', 'noun', 'core', 'a2.theatre', 'a2.theatre', 1],
  ['iimasu', '言います', 'いいます', 'iimasu', 'will say', 'verb', 'core', 'a4.elders', 'a4.elders', 0],
  ['kotoba', '言葉', 'ことば', 'kotoba', 'word, words', 'noun', 'core', 'a4.elders', 'a4.elders', 0, 'say leaf'],
  ['ha.leaf', '葉', 'は', 'ha', 'leaf', 'noun', 'core', 'a4.elders', 'a4.elders', 1],
  ['tegami', '手紙', 'てがみ', 'tegami', 'letter', 'noun', 'core', 'a4.elders', 'a4.elders', 1, 'hand paper', 'SPOILER. Until the Elders this is only ever a name: Tegami.'],
  ['daisuki', '大好き', 'だいすき', 'daisuki', 'to love', 'na', 'core', 'a4.tree', 'a4.tree', 0, 'big like', 'SPOILER. Never taught and never listed: she puts it together from 大 and 好き on the last page.'],
  ['kokoro', '心', 'こころ', 'kokoro', 'heart', 'noun', 'core', 'a3.robot', 'a4.tree', 1],
  ['tane', '', 'たね', 'tane', 'seed', 'noun', 'core', '', 'a4.seasons', 1],
  ['koori', '氷', 'こおり', 'koori', 'ice', 'noun', 'core', 'a4.seasons', 'a4.seasons', 1],
  ['touge', '峠', 'とうげ', 'touge', 'mountain pass', 'noun', 'extra', 'a4.steles', 'a4.steles', 1],

  // ── The long ways round (docs/EXPANSION.md). Always extra: neither the road nor the Letter counts on them
  ['tanuki', '', 'たぬき', 'tanuki', 'tanuki, raccoon dog', 'noun', 'extra', '', 'a2.bamboo', 1, '', 'Also た and ぬき: without た. Children in Japan write secret notes that way.'],
  ['nuki', '', 'ぬき', 'nuki', 'without', 'noun', 'extra', '', 'a2.bamboo', 0, 'taken out'],
  ['soba', '', 'そば', 'soba', 'buckwheat noodles', 'noun', 'extra', '', 'a2.bamboo', 1, '', 'きつね, with fried tofu, and たぬき, with crumbs of batter, are two of its names.'],
  ['tamago', '', 'たまご', 'tamago', 'egg', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['negi', '', 'ねぎ', 'negi', 'spring onion, leek', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['take.bamboo', '竹', 'たけ', 'take', 'bamboo', 'noun', 'extra', 'a2.bamboo', 'a2.bamboo', 1],
  ['takenoko', '', 'たけのこ', 'takenoko', 'bamboo shoot', 'noun', 'extra', '', 'a2.bamboo', 1, 'child of the bamboo'],
  ['ke', '', 'け', 'ke', 'fur, hair', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['tsubo', '', 'つぼ', 'tsubo', 'jar', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['tourou', '', 'とうろう', 'tourou', 'stone lantern', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['fukurou', '', 'ふくろう', 'fukurou', 'owl', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['hotaru', '', 'ほたる', 'hotaru', 'firefly', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['horu', '', 'ほる', 'horu', 'dig', 'verb', 'extra', '', 'a2.bamboo', 0],
  ['kara', '', 'から', 'kara', 'empty', 'noun', 'extra', '', 'a2.bamboo', 0],
  ['takara', '', 'たから', 'takara', 'treasure', 'noun', 'extra', '', 'a2.bamboo', 1],
  ['mitsuketa', '', 'みつけた', 'mitsuketa', 'found you, found it', 'verb', 'extra', '', 'a2.bamboo', 0, '', 'A た at the end: it has happened.'],
  ['tenki', '', 'てんき', 'tenki', 'weather', 'noun', 'extra', '', 'a2.weather', 0],
  ['denki', '', 'でんき', 'denki', 'electricity, light', 'noun', 'extra', '', 'a2.weather', 0],
  ['hare', '', 'はれ', 'hare', 'clear sky', 'noun', 'extra', '', 'a2.weather', 1],
  ['futa', '', 'ふた', 'futa', 'lid', 'noun', 'extra', '', 'a2.weather', 1],
  ['buta', '', 'ぶた', 'buta', 'pig', 'noun', 'extra', '', 'a2.weather', 1],
  ['hane', '', 'はね', 'hane', 'feather', 'noun', 'extra', '', 'a2.weather', 1],
  ['bane', '', 'ばね', 'bane', 'metal spring', 'noun', 'extra', '', 'a2.weather', 1],
  ['saru', '', 'さる', 'saru', 'monkey', 'noun', 'extra', '', 'a2.weather', 1],
  ['zaru', '', 'ざる', 'zaru', 'bamboo sieve', 'noun', 'extra', '', 'a2.weather', 1],
  ['kaminari', '', 'かみなり', 'kaminari', 'thunder', 'noun', 'extra', '', 'a2.weather', 1],
  ['gorogoro', '', 'ごろごろ', 'gorogoro', 'thunder; a cat purring; rolling about', 'adv', 'extra', '', 'a2.weather', 0],
  ['kowai', '', 'こわい', 'kowai', 'scary', 'adj', 'extra', '', 'a2.weather', 0],
  ['kawaii', '', 'かわいい', 'kawaii', 'sweet, cute', 'adj', 'extra', '', 'a2.weather', 0, '', 'Not to be mixed up with こわい. It happens to everybody, once.'],
  ['oheso', '', 'おへそ', 'oheso', 'belly button', 'noun', 'extra', '', 'a2.weather', 1],
  ['teruterubouzu', '', 'てるてるぼうず', 'teruterubouzu', 'a doll that asks for good weather', 'noun', 'extra', '', 'a2.weather', 1, 'shine-shine monk'],
  ['kasa.sign', '傘', 'かさ', 'kasa', 'umbrella', 'noun', 'extra', 'a3.office', 'a2.ferry', 1],
  ['hitori', '一人', 'ひとり', 'hitori', 'one person; alone', 'num', 'extra', 'a3.office', 'a3.office', 0, 'one person', 'One and two people have words of their own: hitori, futari. From three on it is a number and nin: san-nin, yo-nin.'],
  ['futari', '二人', 'ふたり', 'futari', 'two people; the two together', 'num', 'extra', 'a3.office', 'a3.office', 0, 'two people', 'One and two people have words of their own: hitori, futari. From three on it is a number and nin: san-nin, yo-nin.'],
  ['ichimai', '一枚', 'いちまい', 'ichimai', 'one (something flat)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['ippon', '一本', 'いっぽん', 'ippon', 'one (something long)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['ippai', '一杯', 'いっぱい', 'ippai', 'one cup; full', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['ippiki', '一匹', 'いっぴき', 'ippiki', 'one (small animal)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['ichidai', '一台', 'いちだい', 'ichidai', 'one (machine)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['issatsu', '一冊', 'いっさつ', 'issatsu', 'one (book)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['issoku', '一足', 'いっそく', 'issoku', 'one pair (of shoes)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['ittou', '一頭', 'いっとう', 'ittou', 'one (big animal)', 'num', 'extra', 'a3.office', 'a3.office', 0],
  ['kuruma', '車', 'くるま', 'kuruma', 'cart; today mostly a car', 'noun', 'extra', 'a3.nighttrain', '', 1],
  ['cha', '茶', 'ちゃ', 'cha', 'tea', 'noun', 'extra', 'a4.teahouse', 'a4.teahouse', 1, '', 'In a house one says おちゃ. The お is only politeness, towards the tea.'],
  ['yakan', '', 'やかん', 'yakan', 'kettle', 'noun', 'extra', '', 'a4.teahouse', 1],
  ['yunomi', '', 'ゆのみ', 'yunomi', 'tea cup', 'noun', 'extra', '', 'a4.teahouse', 1, 'for drinking hot water'],
  ['oishii', '', 'おいしい', 'oishii', 'delicious', 'adj', 'extra', '', 'a4.teahouse', 0],
  ['minnade', '', 'みんなで', 'minna de', 'all together', 'adv', 'extra', '', 'a4.teahouse', 0],

  // ── Particles and the little verb
  ['p.ga', '', 'が', 'ga', 'marks who does it', 'particle', 'core', '', 'a2.ferry', 0],
  ['p.o', '', 'を', 'o', 'marks what it is done to', 'particle', 'core', '', 'a2.theatre', 0],
  ['p.ni', '', 'に', 'ni', 'to, in, at', 'particle', 'core', '', 'a2.theatre', 0],
  ['p.wa', '', 'は', 'wa', 'as for', 'particle', 'core', '', 'a2.ferry', 0, '', 'Written は, heard "wa".'],
  ['p.no', '', 'の', 'no', "of, 's", 'particle', 'core', '', 'a2.ferry', 0],
  ['p.to', '', 'と', 'to', 'and, with', 'particle', 'core', '', 'a2.theatre', 0],
  ['p.mo', '', 'も', 'mo', 'too, also', 'particle', 'core', '', 'a2.theatre', 0],
  ['p.e', '', 'へ', 'e', 'to, toward', 'particle', 'core', '', 'a2.ferry', 0, '', 'Written へ, heard "e". The River Folk and the Lantern Folk write it the same way.'],
  ['p.yori', '', 'より', 'yori', 'from', 'particle', 'core', '', 'a3.market', 0, '', 'On gift tags and at the end of letters: サンタより, from Santa.'],
  ['desu', '', 'です', 'desu', 'is', 'copula', 'core', '', 'a2.pools', 0],
];

/** The twelve places that are finished first. Every word of the Letter must be met inside them. */
export const SPINE: readonly SceneId[] = [
  'prologue', 'a1.trailhead', 'a1.shrine', 'a1.grove', 'a1.gate', 'a2.ferry', 'a2.pools', 'a2.theatre', 'a3.market', 'a4.seasons', 'a4.elders', 'a4.tree',
];

/** Letter words whose home is off the spine, and the place that takes them in until the home is built. */
const SPINE_HOMES: Readonly<Record<string, { kanji?: SceneId; kana?: SceneId }>> = {
  suki: { kanji: 'a1.gate' }, // the stone child sits at the Gate and hugs it
  onna: { kanji: 'a1.gate' },
  ko: { kanji: 'a1.gate' },
  chiisai: { kanji: 'a3.market' }, // cup sizes 大 中 小 at Moka's stall
  naka: { kanji: 'a3.market' },
  takai: { kanji: 'a4.seasons' }, // the first stele stands in the garden
  kirei: { kana: 'a2.theatre' }, // the moon scene closes the theatre until the fireworks are built
  'p.ne': { kana: 'a2.theatre' },
  yomimashita: { kana: 'a2.theatre' },
  koohii: { kana: 'a3.market' }, // Moka's stall stands on the market
  nomimashou: { kana: 'a3.market' },
  kokoro: { kanji: 'a4.tree' },
};

export const WORDS: readonly Word[] = ROWS.map((r) => {
  const [id, kanji, kana, romaji, meaning, pos, tier, kanjiAt, kanaAt, pic, literal, note] = r;
  const w: Word = { id, kana, romaji, meaning, pos, tier, pic: pic === 1 };
  if (kanji !== '') w.kanji = kanji;
  if (kanjiAt !== '') w.kanjiAt = kanjiAt;
  if (kanaAt !== '') w.kanaAt = kanaAt;
  if (literal !== undefined && literal !== '') w.literal = literal;
  if (note !== undefined) w.note = note;
  if (id === 'tegami' || id === 'daisuki') w.secret = true;
  const sp = SPINE_HOMES[id];
  if (sp?.kanji) w.spineKanjiAt = sp.kanji;
  if (sp?.kana) w.spineKanaAt = sp.kana;
  return w;
});

const BY_ID: ReadonlyMap<string, Word> = new Map(WORDS.map((w) => [w.id, w]));

/**
 * The week. Each day belongs to something in the sky or on the ground; calendars print only the one sign.
 * It is the same old idea as in Sunday, Monday, Saturday: sun, moon and the planets.
 */
export const WEEK: ReadonlyArray<{ kanji: string; word: string; kana: string; romaji: string; english: string; day: 0 | 1 | 2 | 3 | 4 | 5 | 6; is: string }> = [
  { kanji: '日', word: '日曜日', kana: 'にちようび', romaji: 'nichiyoubi', english: 'Sunday', day: 0, is: 'sun day' },
  { kanji: '月', word: '月曜日', kana: 'げつようび', romaji: 'getsuyoubi', english: 'Monday', day: 1, is: 'moon day' },
  { kanji: '火', word: '火曜日', kana: 'かようび', romaji: 'kayoubi', english: 'Tuesday', day: 2, is: 'fire day' },
  { kanji: '水', word: '水曜日', kana: 'すいようび', romaji: 'suiyoubi', english: 'Wednesday', day: 3, is: 'water day' },
  { kanji: '木', word: '木曜日', kana: 'もくようび', romaji: 'mokuyoubi', english: 'Thursday', day: 4, is: 'tree day' },
  { kanji: '金', word: '金曜日', kana: 'きんようび', romaji: "kin'youbi", english: 'Friday', day: 5, is: 'gold day' },
  { kanji: '土', word: '土曜日', kana: 'どようび', romaji: 'doyoubi', english: 'Saturday', day: 6, is: 'earth day' },
];

/** Throws on an unknown id, so that a typo never reaches the screen. */
export function word(id: string): Word {
  const w = BY_ID.get(id);
  if (!w) throw new Error(`lang: no word "${id}"`);
  return w;
}

export function hasWord(id: string): boolean {
  return BY_ID.has(id);
}

export function sceneAct(scene: SceneId): Act {
  if (scene === 'prologue') return 0;
  return Number(scene[1]) as Act;
}

/** Real words made of kanji standing side by side: ['火', '山'] → 火山. */
const JOINED: ReadonlyMap<string, Word> = new Map(
  WORDS.filter((w) => w.kanji !== undefined && [...w.kanji].length > 1 && !/[ぁ-ん]/.test(w.kanji)).map((w) => [w.kanji ?? '', w]),
);

/**
 * 手 and 紙 side by side stay silent until the Elders: pass `revealed` = true only after the word has been found.
 */
export function joinKanji(chars: readonly string[], revealed = false): Word | undefined {
  const w = JOINED.get(chars.join(''));
  return w?.secret && !revealed ? undefined : w;
}
