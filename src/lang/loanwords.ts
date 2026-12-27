/**
 * The Lantern Folk's words: foreign words in katakana that an English-speaking adult can recognise by saying them aloud.
 * Together they cover every common katakana, ー, ッ, the small vowels, ャュョ and ヴ.
 *
 * ease: 1 = clicks at once · 2 = needs a moment, or the picture · 3 = needs the picture
 * from: only when the word did NOT come from English. All of these are real; they make good small talk for lantern people.
 */
export interface Loanword {
  id: string;
  kata: string;
  romaji: string;
  /** the English word she will recognise */
  english: string;
  /** what we could draw, or press */
  object: string;
  ease: 1 | 2 | 3;
  tags: readonly LoanTag[];
  from?: string;
  /** a true surprise: false friends, double meanings */
  twist?: string;
  /** in the pool that act3.md §2 asks the artists to draw: enough for every name we know */
  drawn?: true;
}

export type LoanTag = 'food' | 'drink' | 'home' | 'clothes' | 'music' | 'machine' | 'travel' | 'animal' | 'play' | 'place' | 'market' | 'letter' | 'panel' | 'myth';

/* prettier-ignore */
type Row = readonly [id: string, kata: string, romaji: string, english: string, object: string, ease: 1 | 2 | 3, tags: string, from?: string | undefined, twist?: string];

/* prettier-ignore */
const ROWS: readonly Row[] = [
  // ── drinks and food
  ['coffee', 'コーヒー', 'koohii', 'coffee', 'a steaming cup', 1, 'drink market', 'Dutch koffie. It came by ship, about three hundred years ago.'],
  ['cocoa', 'ココア', 'kokoa', 'cocoa', 'a mug with a marshmallow', 1, 'drink market'],
  ['juice', 'ジュース', 'juusu', 'juice', 'a glass with a straw', 1, 'drink'],
  ['milk', 'ミルク', 'miruku', 'milk', 'a milk bottle', 1, 'drink'],
  ['wine', 'ワイン', 'wain', 'wine', 'a wine bottle', 1, 'drink market'],
  ['beer', 'ビール', 'biiru', 'beer', 'a foaming mug', 2, 'drink', 'Dutch bier'],
  ['pilsner', 'ピルスナー', 'pirusunaa', 'pilsner', 'a tall glass of beer', 2, 'drink', 'Plzeň, the Czech town'],
  ['vodka', 'ウォッカ', 'wokka', 'vodka', 'a frosted bottle', 2, 'drink', 'Russian'],
  ['champagne', 'シャンパン', 'shanpan', 'champagne', 'a bottle, popping', 1, 'drink market', 'French'],
  ['bread', 'パン', 'pan', 'bread', 'a loaf of bread', 3, 'food market', 'Portuguese pão. The first loaf arrived about 480 years ago.'],
  ['cake', 'ケーキ', 'keeki', 'cake', 'a strawberry cake', 1, 'food market', undefined, 'In Japan, Christmas Eve means strawberry cake.'],
  ['cookie', 'クッキー', 'kukkii', 'cookie', 'a star-shaped cookie', 1, 'food market'],
  ['chocolate', 'チョコレート', 'chokoreeto', 'chocolate', 'a chocolate bar', 1, 'food market'],
  ['candy', 'キャンディー', 'kyandii', 'candy', 'a striped candy cane', 1, 'food market'],
  ['caramel', 'キャラメル', 'kyarameru', 'caramel', 'a wrapped caramel', 1, 'food'],
  ['icecream', 'アイスクリーム', 'aisukuriimu', 'ice cream', 'an ice cream cone', 1, 'food'],
  ['doughnut', 'ドーナツ', 'doonatsu', 'doughnut', 'a doughnut', 1, 'food'],
  ['waffle', 'ワッフル', 'waffuru', 'waffle', 'a waffle', 1, 'food market'],
  ['muffin', 'マフィン', 'mafin', 'muffin', 'a muffin', 1, 'food'],
  ['creampuff', 'シュークリーム', 'shuukuriimu', 'cream puff', 'a cream puff', 3, 'food', 'French chou à la crème', 'It sounds like shoe cream. Do not put it on your shoes.'],
  ['stollen', 'シュトーレン', 'shutooren', 'stollen', 'a sugar-dusted stollen', 2, 'food market', 'German'],
  ['jelly', 'ゼリー', 'zerii', 'jelly', 'a wobbling jelly', 1, 'food'],
  ['mousse', 'ムース', 'muusu', 'mousse', 'a cup of chocolate mousse', 2, 'food', 'French', 'It is also a moose. Order carefully.'],
  ['dessert', 'デザート', 'dezaato', 'dessert', 'a dessert trolley', 1, 'food'],
  ['jam', 'ジャム', 'jamu', 'jam', 'a jam jar', 1, 'food'],
  ['butter', 'バター', 'bataa', 'butter', 'a piece of butter', 1, 'food'],
  ['cheese', 'チーズ', 'chiizu', 'cheese', 'a wedge of cheese', 1, 'food'],
  ['pudding', 'プリン', 'purin', 'pudding', 'a caramel custard, trembling', 2, 'food', undefined, 'Never a cake: always the small yellow one that trembles, with caramel on top.'],
  ['ham', 'ハム', 'hamu', 'ham', 'a ham', 1, 'food'],
  ['sausage', 'ソーセージ', 'sooseeji', 'sausage', 'a sausage on a fork', 1, 'food market'],
  ['hotdog', 'ホットドッグ', 'hottodoggu', 'hot dog', 'a hot dog', 1, 'food market'],
  ['hamburger', 'ハンバーガー', 'hanbaagaa', 'hamburger', 'a hamburger', 1, 'food'],
  ['pizza', 'ピザ', 'piza', 'pizza', 'a slice of pizza', 1, 'food'],
  ['pasta', 'パスタ', 'pasuta', 'pasta', 'a plate of pasta', 1, 'food'],
  ['noodles', 'ヌードル', 'nuudoru', 'noodles', 'a cup of instant noodles', 1, 'food'],
  ['ramen', 'ラーメン', 'raamen', 'ramen', 'a bowl of ramen', 1, 'food', 'Chinese'],
  ['gyoza', 'ギョーザ', 'gyooza', 'gyoza', 'a plate of dumplings', 1, 'food', 'Chinese'],
  ['kimchi', 'キムチ', 'kimuchi', 'kimchi', 'a jar of kimchi', 1, 'food', 'Korean'],
  ['curry', 'カレー', 'karee', 'curry', 'a plate of curry rice', 1, 'food'],
  ['soup', 'スープ', 'suupu', 'soup', 'a pot of soup', 1, 'food market'],
  ['salad', 'サラダ', 'sarada', 'salad', 'a bowl of salad', 1, 'food'],
  ['sandwich', 'サンドイッチ', 'sandoitchi', 'sandwich', 'a sandwich', 1, 'food'],
  ['toast', 'トースト', 'toosuto', 'toast', 'a piece of toast', 1, 'food market'],
  ['ice', 'アイス', 'aisu', 'ice cream', 'an ice cream', 1, 'food market', undefined, 'Never ice cubes. Those are called こおり.'],
  ['omelette', 'オムレツ', 'omuretsu', 'omelette', 'an omelette', 1, 'food'],
  ['yoghurt', 'ヨーグルト', 'yooguruto', 'yoghurt', 'a pot of yoghurt', 1, 'food', 'German'],
  ['tomato', 'トマト', 'tomato', 'tomato', 'a tomato', 1, 'food'],
  ['lemon', 'レモン', 'remon', 'lemon', 'a lemon', 1, 'food'],
  ['melon', 'メロン', 'meron', 'melon', 'a melon', 1, 'food'],
  ['banana', 'バナナ', 'banana', 'banana', 'a banana', 1, 'food'],
  ['orange', 'オレンジ', 'orenji', 'orange', 'an orange', 1, 'food market'],
  ['kiwi', 'キウイ', 'kiui', 'kiwi', 'a kiwi fruit', 1, 'food'],
  ['barbecue', 'バーベキュー', 'baabekyuu', 'barbecue', 'a barbecue', 1, 'food'],

  // ── home and table
  ['door', 'ドア', 'doa', 'door', 'a door', 1, 'home panel'],
  ['bell', 'ベル', 'beru', 'bell', 'a brass bell', 1, 'home panel market'],
  ['chime', 'チャイム', 'chaimu', 'chime', 'a door chime', 2, 'home panel'],
  ['lamp', 'ランプ', 'ranpu', 'lamp', 'an oil lamp', 1, 'home market', 'Dutch'],
  ['candle', 'キャンドル', 'kyandoru', 'candle', 'a candle', 1, 'home market'],
  ['match', 'マッチ', 'matchi', 'match', 'a box of matches', 1, 'home market'],
  ['table', 'テーブル', 'teeburu', 'table', 'a table', 1, 'home'],
  ['sofa', 'ソファ', 'sofa', 'sofa', 'a sofa', 1, 'home'],
  ['bed', 'ベッド', 'beddo', 'bed', 'a bed', 1, 'home'],
  ['cushion', 'クッション', 'kusshon', 'cushion', 'a cushion', 1, 'home'],
  ['towel', 'タオル', 'taoru', 'towel', 'a towel', 1, 'home'],
  ['shower', 'シャワー', 'shawaa', 'shower', 'a shower', 1, 'home'],
  ['shampoo', 'シャンプー', 'shanpuu', 'shampoo', 'a shampoo bottle', 1, 'home', 'Hindi, by way of English'],
  ['toilet', 'トイレ', 'toire', 'toilet', 'a toilet sign', 2, 'home', undefined, 'The most useful word in this game.'],
  ['knife', 'ナイフ', 'naifu', 'knife', 'a table knife', 1, 'home'],
  ['fork', 'フォーク', 'fooku', 'fork', 'a fork', 1, 'home'],
  ['spoon', 'スプーン', 'supuun', 'spoon', 'a spoon', 1, 'home'],
  ['cup', 'カップ', 'kappu', 'cup', 'a cup', 1, 'home market'],
  ['glass', 'グラス', 'gurasu', 'glass', 'a wine glass', 1, 'home'],
  ['teapot', 'ティーポット', 'tiipotto', 'teapot', 'a teapot', 1, 'home'],
  ['iron', 'アイロン', 'airon', 'iron', 'a clothes iron', 2, 'home'],

  // ── to wear
  ['scarf', 'マフラー', 'mafuraa', 'muffler, scarf', 'a red scarf', 3, 'clothes market', undefined, 'It is the word for your scarf.'],
  ['sweater', 'セーター', 'seetaa', 'sweater', 'a knitted sweater', 1, 'clothes market'],
  ['coat', 'コート', 'kooto', 'coat', 'a winter coat', 1, 'clothes'],
  ['shirt', 'シャツ', 'shatsu', 'shirt', 'a shirt', 1, 'clothes'],
  ['skirt', 'スカート', 'sukaato', 'skirt', 'a skirt', 1, 'clothes'],
  ['boots', 'ブーツ', 'buutsu', 'boots', 'a pair of boots', 1, 'clothes'],
  ['necktie', 'ネクタイ', 'nekutai', 'necktie', 'a necktie', 1, 'clothes'],
  ['button', 'ボタン', 'botan', 'button', 'a big button', 1, 'clothes panel', 'Portuguese botão'],
  ['pocket', 'ポケット', 'poketto', 'pocket', 'a pocket', 1, 'clothes'],
  ['handkerchief', 'ハンカチ', 'hankachi', 'handkerchief', 'a handkerchief', 2, 'clothes'],
  ['ribbon', 'リボン', 'ribon', 'ribbon', 'a ribbon', 1, 'clothes market'],
  ['wool', 'ウール', 'uuru', 'wool', 'a ball of wool', 1, 'clothes market'],
  ['apron', 'エプロン', 'epuron', 'apron', 'an apron', 1, 'clothes'],
  ['tattoo', 'タトゥー', 'tatuu', 'tattoo', 'an arm with an anchor', 1, 'clothes', 'Polynesian'],
  ['earring', 'イヤリング', 'iyaringu', 'earring', 'a pair of earrings', 1, 'clothes'],
  ['rucksack', 'リュックサック', 'ryukkusakku', 'rucksack', 'a rucksack', 1, 'clothes travel', 'German'],
  ['helmet', 'ヘルメット', 'herumetto', 'helmet', 'a helmet', 1, 'clothes'],

  // ── music
  ['piano', 'ピアノ', 'piano', 'piano', 'a piano', 1, 'music', 'Italian'],
  ['guitar', 'ギター', 'gitaa', 'guitar', 'a guitar', 1, 'music'],
  ['violin', 'ヴァイオリン', 'vaiorin', 'violin', 'a violin', 1, 'music'],
  ['viola', 'ヴィオラ', 'viora', 'viola', 'a viola', 1, 'music', 'Italian'],
  ['cello', 'チェロ', 'chero', 'cello', 'a cello', 1, 'music', 'Italian'],
  ['trumpet', 'トランペット', 'toranpetto', 'trumpet', 'a trumpet', 1, 'music'],
  ['musicbox', 'オルゴール', 'orugooru', 'music box', 'a music box', 3, 'music market', 'Dutch orgel, "organ"'],
  ['waltz', 'ワルツ', 'warutsu', 'waltz', 'two dancers', 1, 'music', 'German'],
  ['polka', 'ポルカ', 'poruka', 'polka', 'two dancers, faster', 1, 'music', 'Czech. The dance was born in Bohemia.'],
  ['opera', 'オペラ', 'opera', 'opera', 'a singer with a horned hat', 1, 'music', 'Italian'],
  ['mozart', 'モーツァルト', 'mootsaruto', 'Mozart', 'a white wig', 1, 'music', 'German'],
  ['duet', 'デュエット', 'dyuetto', 'duet', 'two singers, one song sheet', 1, 'music'],

  // ── machines and the control panel
  ['start', 'スタート', 'sutaato', 'start', 'a green button', 1, 'panel'],
  ['stop', 'ストップ', 'sutoppu', 'stop', 'a red button', 1, 'panel'],
  ['light', 'ライト', 'raito', 'light', 'a light switch', 1, 'panel'],
  ['brake', 'ブレーキ', 'bureeki', 'brake', 'a brake handle', 1, 'panel'],
  ['speed', 'スピード', 'supiido', 'speed', 'a dial', 1, 'panel'],
  ['heater', 'ヒーター', 'hiitaa', 'heater', 'a small heater', 1, 'panel home'],
  ['buzzer', 'ブザー', 'buzaa', 'buzzer', 'a buzzer', 1, 'panel'],
  ['lever', 'レバー', 'rebaa', 'lever', 'a lever', 1, 'panel', undefined, 'It is also liver, the kind you eat. Pull the right one.'],
  ['switch', 'スイッチ', 'suitchi', 'switch', 'a big switch', 1, 'panel machine'],
  ['engine', 'エンジン', 'enjin', 'engine', 'an engine', 1, 'machine'],
  ['motor', 'モーター', 'mootaa', 'motor', 'a motor', 1, 'machine'],
  ['battery', 'バッテリー', 'batterii', 'battery', 'a battery', 1, 'machine'],
  ['fuse', 'ヒューズ', 'hyuuzu', 'fuse', 'a glass fuse', 2, 'machine'],
  ['antenna', 'アンテナ', 'antena', 'antenna', 'an antenna', 1, 'machine'],
  ['robot', 'ロボット', 'robotto', 'robot', 'the robot', 1, 'machine', 'Czech. Karel Čapek\'s play R.U.R., 1920. His brother Josef found the word.'],
  ['computer', 'コンピューター', 'konpyuutaa', 'computer', 'a computer', 1, 'machine'],
  ['radio', 'ラジオ', 'rajio', 'radio', 'a wooden radio', 1, 'machine home'],
  ['television', 'テレビ', 'terebi', 'television', 'an old television', 2, 'machine home', undefined, 'Long words get a haircut in Japan. テレビジョン lost its tail.'],
  ['camera', 'カメラ', 'kamera', 'camera', 'a camera', 1, 'machine'],
  ['slide', 'スライド', 'suraido', 'slide', 'a slide projector', 1, 'machine'],
  ['film', 'フィルム', 'firumu', 'film', 'a roll of film', 1, 'machine'],
  ['record', 'レコード', 'rekoodo', 'record', 'a record on a record player', 1, 'music'],
  ['train', 'トレイン', 'torein', 'train', 'a small engine', 1, 'travel', undefined, 'Mostly in names of trains. The everyday word is でんしゃ.'],
  ['tyre', 'タイヤ', 'taiya', 'tyre', 'a tyre', 1, 'machine'],

  // ── on the way
  ['bus', 'バス', 'basu', 'bus', 'a bus', 1, 'travel', undefined, 'Also a bath. Wait at the right one.'],
  ['taxi', 'タクシー', 'takushii', 'taxi', 'a taxi', 1, 'travel'],
  ['rocket', 'ロケット', 'roketto', 'rocket', 'a rocket', 1, 'travel'],
  ['helicopter', 'ヘリコプター', 'herikoputaa', 'helicopter', 'a helicopter', 1, 'travel'],
  ['elevator', 'エレベーター', 'erebeetaa', 'elevator', 'a lift', 1, 'travel panel'],
  ['yacht', 'ヨット', 'yotto', 'yacht', 'a sailing boat', 1, 'travel', 'Dutch, by way of English'],
  ['canoe', 'カヌー', 'kanuu', 'canoe', 'a canoe', 1, 'travel'],
  ['ticket', 'チケット', 'chiketto', 'ticket', 'a ticket', 1, 'travel market'],
  ['hotel', 'ホテル', 'hoteru', 'hotel', 'a hotel sign', 1, 'place'],
  ['cafe', 'カフェ', 'kafe', 'café', 'a café table', 1, 'place', 'French'],
  ['gallery', 'ギャラリー', 'gyararii', 'gallery', 'a picture gallery', 1, 'place'],
  ['sauna', 'サウナ', 'sauna', 'sauna', 'a sauna hut', 1, 'place', 'Finnish'],
  ['circus', 'サーカス', 'saakasu', 'circus', 'a circus tent', 1, 'place'],
  ['venice', 'ヴェネツィア', 'venetsia', 'Venice (Venezia)', 'a gondola', 2, 'place', 'Italian'],
  ['gate', 'ゲート', 'geeto', 'gate', 'a turnstile', 1, 'place travel'],
  ['resort', 'リゾート', 'rizooto', 'resort', 'a ski resort sign', 1, 'place'],
  ['tent', 'テント', 'tento', 'tent', 'a tent', 1, 'place travel'],
  ['ndjamena', 'ンジャメナ', 'njamena', "N'Djamena, the capital of Chad", 'a small yellow railcar', 3, 'place', undefined, 'In Japan this city is famous for one thing: in the game of last signs it is the way out after ン.'],
  ['fence', 'フェンス', 'fensu', 'fence', 'a fence', 1, 'place'],

  // ── play
  ['ball', 'ボール', 'booru', 'ball', 'a ball', 1, 'play'],
  ['tennis', 'テニス', 'tenisu', 'tennis', 'a tennis racket', 1, 'play'],
  ['ski', 'スキー', 'sukii', 'ski', 'a pair of skis', 1, 'play market', 'Norwegian'],
  ['golf', 'ゴルフ', 'gorufu', 'golf', 'a golf club', 1, 'play'],
  ['chess', 'チェス', 'chesu', 'chess', 'a chess knight', 1, 'play'],
  ['game', 'ゲーム', 'geemu', 'game', 'a game console', 1, 'play'],
  ['joker', 'ジョーカー', 'jookaa', 'joker', 'a joker card', 1, 'play'],
  ['yoyo', 'ヨーヨー', 'yooyoo', 'yo-yo', 'a yo-yo', 1, 'play market', 'Ilocano, from the Philippines'],
  ['picnic', 'ピクニック', 'pikunikku', 'picnic', 'a picnic basket', 1, 'play'],
  ['prince', 'プリンス', 'purinsu', 'prince', 'somebody with a crown', 1, 'play'],
  ['print', 'プリント', 'purinto', 'print', 'a picture in a frame', 1, 'letter', undefined, 'At school it is any sheet of paper that is handed out.'],
  ['top', 'トップ', 'toppu', 'top', 'an arm that points straight up', 1, 'place', undefined, 'Also the one in front: first place.'],
  ['rain', 'レイン', 'rein', 'rain', 'a cloud over one hat', 1, 'travel', undefined, 'Only in front of other words: レインコート, a raincoat. The rain itself is あめ.'],
  ['party', 'パーティー', 'paatii', 'party', 'a party hat', 1, 'play market'],
  ['musical', 'ミュージカル', 'myuujikaru', 'musical', 'a stage with a moon', 1, 'play'],

  // ── paper and post
  ['pen', 'ペン', 'pen', 'pen', 'a fountain pen', 1, 'letter'],
  ['ink', 'インク', 'inku', 'ink', 'an ink bottle', 1, 'letter'],
  ['heart', 'ハート', 'haato', 'heart', 'a paper heart', 1, 'letter market', undefined, 'The shape on a card. The one you feel with is こころ.'],
  ['notebook', 'ノート', 'nooto', 'notebook', 'a notebook', 2, 'letter', undefined, 'It is the whole notebook, not the note.'],
  ['postbox', 'ポスト', 'posuto', 'postbox', 'a red postbox', 2, 'letter market', undefined, 'It is the red box, never what you put into it.'],
  ['calendar', 'カレンダー', 'karendaa', 'calendar', 'a wall calendar', 1, 'letter market'],
  ['news', 'ニュース', 'nyuusu', 'news', 'a newspaper', 1, 'letter'],
  ['menu', 'メニュー', 'menyuu', 'menu', 'a menu board', 1, 'letter place'],
  ['album', 'アルバム', 'arubamu', 'album', 'a photo album', 1, 'letter'],

  // ── creatures
  ['panda', 'パンダ', 'panda', 'panda', 'a panda', 1, 'animal'],
  ['penguin', 'ペンギン', 'pengin', 'penguin', 'a penguin', 1, 'animal market'],
  ['lion', 'ライオン', 'raion', 'lion', 'a lion', 1, 'animal'],
  ['gorilla', 'ゴリラ', 'gorira', 'gorilla', 'a gorilla', 1, 'animal'],
  ['koala', 'コアラ', 'koara', 'koala', 'a koala', 1, 'animal', 'Dharug, from Australia'],
  ['kangaroo', 'カンガルー', 'kangaruu', 'kangaroo', 'a kangaroo', 1, 'animal', 'Guugu Yimithirr, from Australia'],
  ['yak', 'ヤク', 'yaku', 'yak', 'a yak', 1, 'animal', 'Tibetan'],
  ['zebra', 'ゼブラ', 'zebura', 'zebra', 'a zebra', 2, 'animal'],
  ['unicorn', 'ユニコーン', 'yunikoon', 'unicorn', 'a unicorn', 1, 'myth'],
  ['dragon', 'ドラゴン', 'doragon', 'dragon', 'a dragon', 1, 'myth'],
  ['ufo', 'ユーフォー', 'yuufoo', 'UFO', 'a flying saucer', 2, 'myth', undefined, 'Three letters, read out as one word: you-foe.'],
  ['zombie', 'ゾンビ', 'zonbi', 'zombie', 'a polite zombie', 1, 'myth'],
  ['monster', 'モンスター', 'monsutaa', 'monster', 'a small monster', 1, 'myth'],

  // ── Christmas
  ['christmas', 'クリスマス', 'kurisumasu', 'Christmas', 'the market gate', 1, 'market'],
  ['tree', 'ツリー', 'tsurii', '(Christmas) tree', 'the tree', 1, 'market', undefined, 'On its own it is always the Christmas one. All other trees are き.'],
  ['santa', 'サンタ', 'santa', 'Santa', 'a man in red', 1, 'market'],
  ['star', 'スター', 'sutaa', 'star', 'a gold star', 1, 'market'],
  ['present', 'プレゼント', 'purezento', 'present', 'a wrapped box', 1, 'market'],
  ['wreath', 'リース', 'riisu', 'wreath', 'a wreath', 2, 'market'],
];

/** docs/acts/act3.md §2: 35 words and the fillers. Together they serve every name in names.ts but two. */
const DRAWN = new Set(
  ('ジュース マフィン シュトーレン ゼリー デザート チーズ ハム ピザ サラダ ヨーグルト バナナ ベル ソファ タオル フォーク セーター シャツ ボタン ウール ヘルメット ギター ワルツ ポルカ ' +
    'アンテナ カヌー ホテル ヴェネツィア ゲート ジョーカー ペン パンダ ヤク ユニコーン ドラゴン ゾンビ トマト ブーツ スキー カップ').split(' '),
);

export const LOANWORDS: readonly Loanword[] = ROWS.map(([id, kata, romaji, english, object, ease, tags, from, twist]) => {
  const w: Loanword = { id, kata, romaji, english, object, ease, tags: tags.split(' ') as LoanTag[] };
  if (from !== undefined) w.from = from;
  if (twist !== undefined) w.twist = twist;
  if (DRAWN.has(kata)) w.drawn = true;
  return w;
});

const BY_ID: ReadonlyMap<string, Loanword> = new Map(LOANWORDS.map((w) => [w.id, w]));

export function loanword(id: string): Loanword {
  const w = BY_ID.get(id);
  if (!w) throw new Error(`lang: no loanword "${id}"`);
  return w;
}

export function loanwordsTagged(tag: LoanTag): readonly Loanword[] {
  return LOANWORDS.filter((w) => w.tags.includes(tag));
}

/** Every katakana sign in a text, once each, in order. The long mark counts as a sign. */
export function katakanaIn(text: string): string[] {
  const out: string[] = [];
  for (const c of text) if (c >= 'ァ' && c <= 'ヺ' ? !out.includes(c) : c === 'ー' && !out.includes(c)) out.push(c);
  return out;
}
