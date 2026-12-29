/**
 * The two voices of a kanji: what it says ALONE (mostly kun'yomi, the Japanese word: 山 yama) and what it says WITH OTHERS (mostly on'yomi, the sound that came from China: 富士山 Fuji-san; `company` in the code),
 * each with an everyday word in which it says exactly that. For the eye only: the large card and the notebook. NO PUZZLE READS THIS FILE. THE sound of a sign is and stays readings[0] in kanji.ts.
 *
 * Which readings: the ones of the joyo table that a Japanese child learns first and a beginner needs. A sign that in practice has one has one here: 川 (sen lives in 河川 and hardly anywhere
 * else), 耳, 傘, the signs made in Japan, the trees. Every row has been read by a second person (28 December). Nothing here may say or explain 手紙 or 大好き (docs/LANGUAGE.md §3; test/lang-voices.test.mjs).
 */
import { KANJI, kanji } from './kanji';
import { toHira } from './kana';
import { toRomaji } from './romaji';

export interface VoiceWord {
  /** '' = no example, only the remark in `meaning` */
  readonly word: string;
  readonly kana: string;
  /** Cut where the signs are cut. The part that belongs to this sign stands in brackets: Fuji-[san] */
  readonly romaji: string;
  readonly meaning: string;
  /** What happens to the sound here, or a small surprise: 'here *san* softens to *zan*'. Sounds stand between stars. */
  readonly note?: string;
}
export interface Voice {
  /** company = with other signs. both = alone and with others (茶). things = a number with its tail: 一つ, one thing. money = 金, which alone is gold, kin. */
  readonly where: 'alone' | 'company' | 'both' | 'things' | 'money';
  readonly kind: 'kun' | 'on';
  /** As dictionaries print it: hiragana for the Japanese word, katakana for the sound that came from China. Without its tail. */
  readonly kana: string;
  /** okurigana: 休 + む */
  readonly tail: string;
  /** with its tail */
  readonly romaji: string;
  readonly words: readonly VoiceWord[];
}

/**
 * The best word first. The notebook shows the first two that give nothing away: a word of the game (火山 is the answer of a riddle in I-3) only when she knows it, and no other sign of the
 * game before she knows that one (木曜日 shows 日). So nearly every row ends in a plain everyday word without a sign of the game, which may always stand there: src/ui/voices.ts, mayShow().
 */
type W = readonly [word: string, kana: string, romaji: string, meaning: string, note?: string];
/** Hiragana = kun, katakana = on, a point before the tail (やす.む). The same twice = alone and with others. '' = it has none that a beginner meets. */
type Row = readonly [char: string, alone: string, company: string, words?: readonly W[], alone_means?: string, second?: readonly [where: Voice['where'], reading: string, words: readonly W[]]];

/* prettier-ignore */
const ROWS: readonly Row[] = [
  // ── Act I
  ['山', 'やま', 'サン', [['富士山', 'ふじさん', 'Fuji-[san]', 'Mount Fuji'], ['火山', 'かざん', 'ka-[zan]', 'volcano', 'here *san* softens to *zan*']]],
  ['川', 'かわ', ''],
  ['木', 'き', 'モク', [['木曜日', 'もくようび', '[moku]-you-bi', 'Thursday, “tree day”'], ['材木', 'ざいもく', 'zai-[moku]', 'timber']]],
  ['人', 'ひと', 'ジン', [['日本人', 'にほんじん', 'Nihon-[jin]', 'a Japanese person'], ['三人', 'さんにん', 'san-[nin]', 'three people', 'where people are counted it is *nin*'], ['人生', 'じんせい', '[jin]-sei', 'a life, from beginning to end']]],
  ['一', 'イチ', 'ひと.つ', [['一月', 'いちがつ', '[ichi]-gatsu', 'January, “month one”'], ['一番', 'いちばん', '[ichi]-ban', 'number one, the best']], 'one'],
  ['二', 'ニ', 'ふた.つ', [['二月', 'にがつ', '[ni]-gatsu', 'February, “month two”'], ['二番', 'にばん', '[ni]-ban', 'number two']], 'two'],
  ['三', 'サン', 'みっ.つ', [['三月', 'さんがつ', '[san]-gatsu', 'March, “month three”'], ['三番', 'さんばん', '[san]-ban', 'number three']], 'three'],
  ['十', 'ジュウ', 'とお', [['十月', 'じゅうがつ', '[juu]-gatsu', 'October, “month ten”'], ['十分', 'じゅうぶん', '[juu]-bun', 'enough']], 'ten'],
  ['四', 'よん', 'シ', [['四月', 'しがつ', '[shi]-gatsu', 'April, “month four”'], ['四季', 'しき', '[shi]-ki', 'the four seasons']], 'four', ['things', 'よっ.つ', [['四つ', 'よっつ', '[yottsu]', 'four things']]]],
  ['大', 'おお.きい', 'ダイ', [['大学', 'だいがく', '[dai]-gaku', 'university, “big learning”']]],
  ['書', 'か.く', 'ショ', [['書道', 'しょどう', '[sho]-dou', 'calligraphy, “the way of writing”']]],
  ['石', 'いし', 'セキ', [['宝石', 'ほうせき', 'hou-[seki]', 'jewel, “treasure stone”']]],
  ['岩', 'いわ', 'ガン', [['岩石', 'がんせき', '[gan]-seki', 'rock']]],
  ['日', 'ひ', 'ニチ', [['日曜日', 'にちようび', '[nichi]-you-bi', 'Sunday', '*nichi* in front, and at the end *hi*, softened to *bi*']], 'sun, day'],
  ['月', 'つき', 'ゲツ', [['月曜日', 'げつようび', '[getsu]-you-bi', 'Monday, “moon day”'], ['一月', 'いちがつ', 'ichi-[gatsu]', 'January', 'in the names of the months it is *gatsu*']]],
  ['火', 'ひ', 'カ', [['火山', 'かざん', '[ka]-zan', 'volcano, “fire mountain”'], ['火曜日', 'かようび', '[ka]-you-bi', 'Tuesday']]],
  ['水', 'みず', 'スイ', [['水曜日', 'すいようび', '[sui]-you-bi', 'Wednesday, “water day”']]],
  ['明', 'あか.るい', 'メイ', [['説明', 'せつめい', 'setsu-[mei]', 'explanation']]],
  ['炎', 'ほのお', 'エン', [['炎上', 'えんじょう', '[en]-jou', 'going up in flames'], ['火炎', 'かえん', 'ka-[en]', 'flames']], 'flame'],
  ['晶', '', 'ショウ', [['水晶', 'すいしょう', 'sui-[shou]', 'rock crystal']]],
  ['杲', '', 'コウ', [['', '', '', 'only in names and old books']]],
  ['杳', '', 'ヨウ', [['', '', '', 'only in names and old books']]],
  ['東', 'ひがし', 'トウ', [['東京', 'とうきょう', '[Tou]-kyou', 'Tokyo, “the capital in the east”']]],
  ['林', 'はやし', 'リン', [['森林', 'しんりん', 'shin-[rin]', 'woodland'], ['山林', 'さんりん', 'san-[rin]', 'woods in the mountains']]],
  ['森', 'もり', 'シン', [['森林', 'しんりん', '[shin]-rin', 'woodland'], ['森林浴', 'しんりんよく', '[shin]-rin-yoku', '“a forest bath”: a slow walk among trees']]],
  ['休', 'やす.む', 'キュウ', [['休日', 'きゅうじつ', '[kyuu]-jitsu', 'day off'], ['連休', 'れんきゅう', 'ren-[kyuu]', 'several days off in a row']]],
  ['本', 'ホン', 'ホン', [['日本', 'にほん', 'Ni-[hon]', 'Japan, “where the sun begins”'], ['絵本', 'えほん', 'e-[hon]', 'picture book']], 'book'],
  ['仙', '', 'セン', [['仙人', 'せんにん', '[sen]-nin', 'mountain sage']]],
  ['田', 'た', 'デン', [['水田', 'すいでん', 'sui-[den]', 'flooded rice field'], ['田園', 'でんえん', '[den]-en', 'the countryside']]],
  ['力', 'ちから', 'リョク', [['電力', 'でんりょく', 'den-[ryoku]', 'electric power'], ['体力', 'たいりょく', 'tai-[ryoku]', 'strength of the body']]],
  ['男', 'おとこ', 'ダン', [['男子', 'だんし', '[dan]-shi', 'boy'], ['男性', 'だんせい', '[dan]-sei', 'a man, politely']]],
  ['女', 'おんな', 'ジョ', [['女子', 'じょし', '[jo]-shi', 'girl'], ['女性', 'じょせい', '[jo]-sei', 'a woman, politely']]],
  ['子', 'こ', 'シ', [['男子', 'だんし', 'dan-[shi]', 'boy'], ['女子', 'じょし', 'jo-[shi]', 'girl'], ['帽子', 'ぼうし', 'bou-[shi]', 'hat']]],
  ['好', 'す.き', 'コウ', [['好物', 'こうぶつ', '[kou]-butsu', 'favourite dish']]],
  ['畑', 'はたけ', ''],
  ['犬', 'いぬ', 'ケン', [['番犬', 'ばんけん', 'ban-[ken]', 'watchdog']]],
  ['太', 'ふと.い', 'タイ', [['太陽', 'たいよう', '[tai]-you', 'the sun']]],
  ['門', 'モン', 'モン', [['水門', 'すいもん', 'sui-[mon]', 'floodgate'], ['正門', 'せいもん', 'sei-[mon]', 'the main gate']]],
  ['口', 'くち', 'コウ', [['人口', 'じんこう', 'jin-[kou]', 'population, “person mouths”'], ['火口', 'かこう', 'ka-[kou]', 'crater'], ['口語', 'こうご', '[kou]-go', 'spoken language']], 'mouth'],
  ['耳', 'みみ', ''],
  ['手', 'て', 'シュ', [['歌手', 'かしゅ', 'ka-[shu]', 'singer']]],
  ['問', 'と.う', 'モン', [['問題', 'もんだい', '[mon]-dai', 'question, problem']]],
  ['聞', 'き.く', 'ブン', [['新聞', 'しんぶん', 'shin-[bun]', 'newspaper, “newly heard”']]],
  ['間', 'あいだ', 'カン', [['時間', 'じかん', 'ji-[kan]', 'time, hour']]],
  ['開', 'あ.ける', 'カイ', [['満開', 'まんかい', 'man-[kai]', 'in full bloom'], ['開店', 'かいてん', '[kai]-ten', 'a shop opens']]],
  ['閂', 'かんぬき', ''],
  ['閉', 'し.める', 'ヘイ', [['閉店', 'へいてん', '[hei]-ten', 'a shop closes']]],
  ['閃', 'ひらめ.く', ''],
  ['閑', '', 'カン', [['閑静', 'かんせい', '[kan]-sei', 'quiet, said of a street']]],
  ['閊', 'つか.える', ''],
  ['土', 'つち', 'ド', [['土曜日', 'どようび', '[do]-you-bi', 'Saturday, “earth day”']]],
  ['金', 'キン', 'キン', [['金曜日', 'きんようび', '[kin]-you-bi', 'Friday, “gold day”']], 'gold', ['money', 'かね', [['お金', 'おかね', 'o-[kane]', 'money']]]],

  // ── Act II
  ['上', 'うえ', 'ジョウ', [['屋上', 'おくじょう', 'oku-[jou]', 'rooftop']]],
  ['下', 'した', 'カ', [['地下鉄', 'ちかてつ', 'chi-[ka]-tetsu', 'underground, subway']]],
  ['島', 'しま', 'トウ', [['半島', 'はんとう', 'han-[tou]', 'peninsula, “half an island”']]],
  ['橋', 'はし', 'キョウ', [['歩道橋', 'ほどうきょう', 'ho-dou-[kyou]', 'footbridge']]],
  ['紙', 'かみ', 'シ', [['和紙', 'わし', 'wa-[shi]', 'Japanese paper']]],
  ['花', 'はな', 'カ', [['花瓶', 'かびん', '[ka]-bin', 'vase']]],
  ['雨', 'あめ', 'ウ', [['雨天', 'うてん', '[u]-ten', 'rainy weather'], ['雨量', 'うりょう', '[u]-ryou', 'how much it has rained']]],
  ['雲', 'くも', 'ウン', [['雲海', 'うんかい', '[un]-kai', 'a sea of clouds, seen from above']]],
  ['雫', 'しずく', ''],
  ['雷', 'かみなり', 'ライ', [['雷雨', 'らいう', '[rai]-u', 'thunderstorm']]],
  ['朝', 'あさ', 'チョウ', [['朝食', 'ちょうしょく', '[chou]-shoku', 'breakfast']]],
  ['夜', 'よる', 'ヤ', [['今夜', 'こんや', 'kon-[ya]', 'tonight'], ['夜景', 'やけい', '[ya]-kei', 'the lights of a town at night']]],
  ['雪', 'ゆき', 'セツ', [['新雪', 'しんせつ', 'shin-[setsu]', 'fresh snow']]],
  ['来', 'く.る', 'ライ', [['来年', 'らいねん', '[rai]-nen', 'next year, “the year to come”']]],
  ['庭', 'にわ', 'テイ', [['庭園', 'ていえん', '[tei]-en', 'a large garden, to walk in']]],
  ['羽', 'はね', 'わ', [['二羽', 'にわ', 'ni-[wa]', 'two birds', 'behind a number']], 'feather'],
  ['鳥', 'とり', 'チョウ', [['白鳥', 'はくちょう', 'haku-[chou]', 'swan, “white bird”']]],
  ['鳴', 'な.く', 'メイ', [['悲鳴', 'ひめい', 'hi-[mei]', 'a scream']]],
  ['竹', 'たけ', 'チク', [['竹林', 'ちくりん', '[chiku]-rin', 'bamboo grove']]],
  ['電', '', 'デン', [['電車', 'でんしゃ', '[den]-sha', 'train, “electric car”'], ['電話', 'でんわ', '[den]-wa', 'telephone']]],

  // ── Act III
  ['光', 'ひかり', 'コウ', [['日光', 'にっこう', 'nik-[kou]', 'sunlight']]],
  ['灯', 'ひ', 'トウ', [['灯台', 'とうだい', '[tou]-dai', 'lighthouse'], ['街灯', 'がいとう', 'gai-[tou]', 'street lamp']]],
  ['中', 'なか', 'チュウ', [['中国', 'ちゅうごく', '[Chuu]-goku', 'China, “the land in the middle”']], 'inside, middle'],
  ['小', 'ちい.さい', 'ショウ', [['小学校', 'しょうがっこう', '[shou]-gak-kou', 'primary school']]],
  ['目', 'め', 'モク', [['目的', 'もくてき', '[moku]-teki', 'goal, aim']]],
  ['足', 'あし', 'ソク', [['遠足', 'えんそく', 'en-[soku]', 'a school outing, “far on foot”']]],
  ['心', 'こころ', 'シン', [['中心', 'ちゅうしん', 'chuu-[shin]', 'centre']]],
  ['見', 'み.る', 'ケン', [['発見', 'はっけん', 'hak-[ken]', 'discovery']]],
  ['兄', 'あに', 'キョウ', [['兄弟', 'きょうだい', '[kyou]-dai', 'brothers and sisters']], '(my) big brother'],
  ['売', 'う.る', 'バイ', [['売店', 'ばいてん', '[bai]-ten', 'kiosk, stall']], 'sell'],
  ['言', 'い.う', 'ゲン', [['言語', 'げんご', '[gen]-go', 'language']]],
  ['読', 'よ.む', 'ドク', [['読書', 'どくしょ', '[doku]-sho', 'reading (books)']]],
  ['夕', '', 'ゆう', [['夕方', 'ゆうがた', '[yuu]-gata', 'evening']]],
  ['名', 'な', 'メイ', [['有名', 'ゆうめい', 'yuu-[mei]', 'famous, “having a name”']]],
  ['前', 'まえ', 'ゼン', [['午前', 'ごぜん', 'go-[zen]', 'morning, before noon']]],
  ['星', 'ほし', 'セイ', [['火星', 'かせい', 'ka-[sei]', 'Mars, “the fire star”']]],
  ['枚', '', 'マイ', [['一枚', 'いちまい', 'ichi-[mai]', 'one flat thing', 'behind a number'], ['二枚', 'にまい', 'ni-[mai]', 'two flat things']]],
  ['杯', '', 'ハイ', [['二杯', 'にはい', 'ni-[hai]', 'two cups', 'behind a number'], ['乾杯', 'かんぱい', 'kan-[pai]', 'Cheers!', 'here *hai* hardens to *pai*']]],
  ['匹', '', 'ひき', [['二匹', 'にひき', 'ni-[hiki]', 'two small animals', 'behind a number']]],
  ['傘', 'かさ', ''],
  ['台', 'ダイ', 'ダイ', [['灯台', 'とうだい', 'tou-[dai]', 'lighthouse'], ['台所', 'だいどころ', '[dai]-dokoro', 'kitchen']], 'a stand'],
  ['冊', '', 'サツ', [['二冊', 'にさつ', 'ni-[satsu]', 'two books', 'behind a number']]],
  ['頭', 'あたま', 'トウ', [['先頭', 'せんとう', 'sen-[tou]', 'the very front']], 'head'],
  ['車', 'くるま', 'シャ', [['電車', 'でんしゃ', 'den-[sha]', 'train, “electric car”'], ['自転車', 'じてんしゃ', 'ji-ten-[sha]', 'bicycle']], 'car'],

  // ── Act IV
  ['春', 'はる', 'シュン', [['春夏秋冬', 'しゅんかしゅうとう', '[shun]-ka-shuu-tou', 'the four seasons'], ['青春', 'せいしゅん', 'sei-[shun]', 'youth, “blue spring”']]],
  ['夏', 'なつ', 'カ', [['春夏秋冬', 'しゅんかしゅうとう', 'shun-[ka]-shuu-tou', 'the four seasons'], ['初夏', 'しょか', 'sho-[ka]', 'early summer']]],
  ['秋', 'あき', 'シュウ', [['春夏秋冬', 'しゅんかしゅうとう', 'shun-ka-[shuu]-tou', 'the four seasons'], ['晩秋', 'ばんしゅう', 'ban-[shuu]', 'late autumn']]],
  ['冬', 'ふゆ', 'トウ', [['春夏秋冬', 'しゅんかしゅうとう', 'shun-ka-shuu-[tou]', 'the four seasons'], ['冬眠', 'とうみん', '[tou]-min', 'winter sleep']]],
  ['今', 'いま', 'コン', [['今月', 'こんげつ', '[kon]-getsu', 'this month']]],
  ['氷', 'こおり', 'ヒョウ', [['氷山', 'ひょうざん', '[hyou]-zan', 'iceberg, “ice mountain”']]],
  ['椛', 'もみじ', ''],
  ['椿', 'つばき', ''],
  ['榎', 'えのき', ''],
  ['楸', 'ひさぎ', ''],
  ['柊', 'ひいらぎ', ''],
  ['高', 'たか.い', 'コウ', [['最高', 'さいこう', 'sai-[kou]', 'the highest; wonderful!']]],
  ['低', 'ひく.い', 'テイ', [['最低', 'さいてい', 'sai-[tei]', 'the lowest; awful!']]],
  ['天', 'テン', 'テン', [['天気', 'てんき', '[ten]-ki', 'weather']]],
  ['峠', 'とうげ', ''],
  ['旦', '', 'タン', [['元旦', 'がんたん', 'gan-[tan]', 'New Year’s morning']]],
  ['風', 'かぜ', 'フウ', [['台風', 'たいふう', 'tai-[fuu]', 'typhoon'], ['風船', 'ふうせん', '[fuu]-sen', 'balloon']]],
  ['嵐', 'あらし', ''],
  ['凩', 'こがらし', ''],
  ['凪', 'なぎ', ''],
  ['凧', 'たこ', ''],
  ['箸', 'はし', ''],
  ['葉', 'は', 'ヨウ', [['紅葉', 'こうよう', 'kou-[you]', 'leaves turning red']]],
  ['思', 'おも.う', 'シ', [['不思議', 'ふしぎ', 'fu-[shi]-gi', 'a wonder, a mystery']]],
  ['茶', 'チャ', 'チャ', [['お茶', 'おちゃ', 'o-[cha]', 'the same, as everybody says it'], ['抹茶', 'まっちゃ', 'mat-[cha]', 'powdered green tea']]],
];

const isOn = (kana: string): boolean => /^[ァ-ヶ]/.test(kana);
const sample = ([word, kana, romaji, meaning, note]: W): VoiceWord => (note === undefined ? { word, kana, romaji, meaning } : { word, kana, romaji, meaning, note });

const BY_SIGN: ReadonlyMap<string, readonly Voice[]> = new Map(ROWS.map(([char, alone, company, words = [], means, second]) => {
  const out: Voice[] = [], more = words.map(sample);
  const make = (raw: string, where: Voice['where'], list: readonly VoiceWord[]): Voice => {
    const [kana, tail = ''] = raw.split('.'), whole = kana + tail, romaji = toRomaji(whole);
    return { where, kind: isOn(kana) ? 'on' : 'kun', kana, tail, romaji, words: list };
  };
  /** The sign by itself, with its tail: 休む yasumu, rest */
  const itself = (raw: string): VoiceWord => { const [kana, tail = ''] = raw.split('.'), k = kanji(char); return { word: char + tail, kana: kana + tail, romaji: `[${toRomaji(kana + tail)}]`, meaning: means ?? k?.meanings[0] ?? '' }; };
  const number = isOn(alone) && company !== '' && !isOn(company);
  if (number) { out.push(make(alone, 'alone', [itself(alone), ...more]), make(company, 'things', [{ ...itself(company), meaning: `${means ?? ''} ${means === 'one' ? 'thing' : 'things'}` }])); return [char, out] as const; }
  const both = alone !== '' && alone === company;
  if (alone !== '') out.push(make(alone, both ? 'both' : 'alone', both ? [itself(alone), ...more] : [itself(alone)]));
  if (second) out.push(make(second[1], second[0], second[2].map(sample)));
  if (company !== '' && !both) out.push(make(company, 'company', more));
  return [char, out] as const;
}));

/** What this sign says, alone and with others: one or two voices, in that order (四 has three). Nothing for a sign that is not in the game. */
export function voicesOf(char: string): readonly Voice[] { return BY_SIGN.get(char) ?? []; }
/** The word it says when it stands alone: ひ for 日. '' = it never does (電). */
const aloneOf = (char: string): string => { const v = voicesOf(char).find((x) => x.where === 'alone' || x.where === 'both'); return v ? toHira(v.kana) + v.tail : ''; };
/** Other signs that say the same word alone: 日 火 灯 are all hi, 橋 箸 are both hashi. Those are all there are; a test names them, so that a new pair is looked at before anybody reads it. */
export function soundsLike(char: string): readonly string[] { const own = aloneOf(char); return own ? KANJI.filter((k) => k.char !== char && aloneOf(k.char) === own).map((k) => k.char) : []; }
/** The signs one counts with, in their order. */
export const COUNT_SIGNS: readonly string[] = ['一', '二', '三', '四', '十'];
/** Every word that explains a voice, for the ledger and the fonts. */
export const VOICE_WORDS: readonly (VoiceWord & { readonly sign: string })[] = KANJI.flatMap((k) => voicesOf(k.char).flatMap((v) => v.words.filter((w) => w.word !== '' && w.word !== k.char + v.tail).map((w) => ({ ...w, sign: k.char }))));
