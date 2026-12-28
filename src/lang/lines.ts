/**
 * What the characters say (docs/STORY.md §4), checked. Romaji is what is heard.
 * Every line of the first four "double" entries is correct Japanese in BOTH readings: the one she has now and the one she has at the end.
 * `double` is for the last pages of the notebook only. Never show it before the Elders.
 */
import type { SceneId } from './types';

export interface SpokenLine {
  id: string;
  who: string;
  scene: SceneId;
  text: string;
  romaji: string;
  meaning: string;
  double?: string;
  /** the reading, for lines with kanji in them */
  kana?: string;
}

type Row = readonly [id: string, who: string, scene: SceneId, text: string, romaji: string, meaning: string, double?: string];

/* prettier-ignore */
const ROWS: readonly Row[] = [
  // ── Act I. One sign at a time, no sound
  ['s.yama', 'small stone', 'a1.trailhead', '山', '', 'mountain'],
  ['s.kawa', 'small stone', 'a1.trailhead', '川', '', 'river'],
  ['s.ki', 'small stone', 'a1.trailhead', '木', '', 'tree'],
  ['s.hito', 'small stone', 'a1.trailhead', '人', '', 'person: you'],
  ['s.dai', 'small stone', 'a1.trailhead', '大', '', 'big'],
  ['k.hi', 'day keeper', 'a1.shrine', '日', '', 'sun, day'],
  ['k.mizu', 'day keeper', 'a1.shrine', '水', '', 'water'],
  ['k.tsuki', 'night keeper', 'a1.shrine', '月', '', 'moon'],
  ['k.ka', 'night keeper', 'a1.shrine', '火', '', 'fire'],
  ['k.hito', 'both keepers', 'a1.shrine', '人？', '', 'a person? Is somebody there?'],
  ['k.mei', 'both keepers', 'a1.shrine', '明', '', 'bright'],
  ['g.hito', 'guard', 'a1.grove', '人！', '', 'a person!'],
  ['g.ki', 'guard', 'a1.grove', '木', '', 'tree'],
  ['g.kyuu', 'guard', 'a1.grove', '休', '', 'rest'],
  ['f.ta', 'father', 'a1.terraces', '田', '', 'rice field'],
  ['f.chikara', 'father, mother', 'a1.terraces', '力', '', 'strength'],
  ['f.ko', 'mother', 'a1.terraces', '子？', '', 'the child?'],
  ['f.suki', 'child', 'a1.terraces', '好', '', 'like'],
  ['gate.ask', 'the gate', 'a1.gate', '人？', '', 'who is it?'],
  ['gate.know', 'the gate', 'a1.gate', '人。', '', 'a person.'],

  // ── Act II
  ['n.first', 'Nagi', 'a2.ferry', 'てがみが いる！ あなたの てがみ？', 'tegami ga iru! anata no tegami?', 'Tegami is here! Your Tegami?', 'A letter! Your letter?'],
  ['n.kawa', 'Nagi', 'a2.ferry', 'かわ', 'kawa', 'river'],
  ['n.kani', 'Nagi', 'a2.ferry', 'かに', 'kani', 'crab'],
  ['n.niwa', 'Nagi', 'a2.ferry', 'にわ', 'niwa', 'garden'],
  ['n.count', 'Nagi', 'a2.ferry', 'ひとつ、ふたつ、みっつ', 'hitotsu, futatsu, mittsu', 'one, two, three'],
  ['n.four', 'Nagi', 'a2.ferry', 'ひとつ、ふたつ、みっつ、よっつ', 'hitotsu, futatsu, mittsu, yottsu', 'one, two, three, four'],
  ['n.crab', 'Nagi', 'a2.ferry', 'かに！', 'kani!', 'A crab!'],
  ['n.kasa', 'Nagi', 'a2.ferry', 'かさ', 'kasa', 'umbrella'],
  ['n.kame', 'Nagi', 'a2.ferry', 'かめ', 'kame', 'turtle'],
  ['n.me', 'Nagi', 'a2.ferry', 'め', 'me', 'eye'],
  ['n.wani', 'Nagi', 'a2.ferry', 'わに', 'wani', 'crocodile'],
  ['n.tsuki', 'Nagi, for the frogs', 'a2.ferry', 'つき', 'tsuki', 'moon'],
  ['n.pecker', 'the woodpecker', 'a2.ferry', 'きつつき', 'kitsutsuki', 'woodpecker'],
  ['n.go', 'Nagi', 'a2.ferry', 'やまへ いきましょう。', 'yama e ikimashou.', "Let's go to the mountain."],
  ['n.hashi', 'Nagi', 'a2.ferry', 'はし？ ない！', 'hashi? nai!', 'A bridge? There is none!'],
  ['fr.ame', 'frogs', 'a2.pools', 'あめ？', 'ame?', 'rain? sweets?'],
  ['fr.samui', 'frogs', 'a2.pools', 'さむい…', 'samui…', 'so cold…'],
  ['note', 'old note on a post', 'a2.pools', 'はしを ください', 'hashi o kudasai', 'A hashi, please.', 'A bridge, please. Or: chopsticks, please.'],
  ['fr.ookii', 'frogs', 'a2.pools', 'おおきい！', 'ookii!', 'big!'],
  ['fr.chiisai', 'frogs', 'a2.pools', 'ちいさい！', 'chiisai!', 'small!'],
  ['fr.hand', 'frogs', 'a2.pools', 'て！', 'te!', 'The Hand!'],
  ['rim', 'on the rim ropes', 'a2.pools', 'はし', 'hashi', 'edge'],
  ['n.sign', "Nagi's sign", 'a2.pools', 'この はし わたるべからず', 'kono hashi wataru bekarazu', 'Do not cross this bridge.', 'Do not cross on this edge.'],
  ['kami', 'the thing in the pool', 'a2.pools', 'かみです。', 'kami desu.', 'Kami. That is: a god, hair, paper.'],
  ['ka.begin', 'Kachi', 'a2.theatre', 'はじめましょう！', 'hajimemashou!', "Let's begin!"],
  ['ka.cat', 'Kachi', 'a2.theatre', 'ねこが きました。', 'neko ga kimashita.', 'The cat came.'],
  ['ka.title', 'title board', 'a2.theatre', 'ねこと さかな', 'neko to sakana', 'The Cat and the Fish'],
  ['ka.fish', 'Kachi', 'a2.theatre', 'さかなが きました。', 'sakana ga kimashita.', 'The fish came.'],
  ['ka.moon', 'Kachi', 'a2.theatre', 'つきが きました。', 'tsuki ga kimashita.', 'The moon came.'],
  ['ka.eats', 'Kachi', 'a2.theatre', 'ねこが さかなを たべます。', 'neko ga sakana o tabemasu.', 'The cat eats the fish.'],
  ['ka.inside', 'Kachi', 'a2.theatre', 'ねこの なかに つきが ある。', 'neko no naka ni tsuki ga aru.', 'The moon is inside the cat.'],
  ['ka.home', 'Kachi and the frogs', 'a2.theatre', 'つきが そらに かえる。', 'tsuki ga sora ni kaeru.', 'The moon goes home to the sky.'],
  ['ka.kaku', 'Kachi', 'a2.theatre', 'かく', 'kaku', 'to draw, to write'],
  ['ka.miru', 'Kachi', 'a2.theatre', 'みます。', 'mimasu.', 'looks at'],
  ['ka.noru', 'Kachi', 'a2.theatre', 'のります。', 'norimasu.', 'rides on'],
  ['ka.neru', 'Kachi', 'a2.theatre', 'ねます。', 'nemasu.', 'sleeps'],
  ['fr.yasumi', 'the front row, half asleep, while 休 hangs on the beam', 'a2.theatre', 'やすみ…', 'yasumi…', 'closed today…'],
  ['fr.what', 'the audience', 'a2.theatre', 'なにを？', 'nani o?', 'What?'],
  ['fr.where', 'the audience', 'a2.theatre', 'どこに？', 'doko ni?', 'Where to?'],
  ['fr.who', 'the audience', 'a2.theatre', 'だれが？', 'dare ga?', 'Who?'],
  ['fr.flowers', 'the audience', 'a2.theatre', 'はな！', 'hana!', 'Flowers!'],
  ['fr.encore', 'the front row', 'a2.theatre', 'もう いっかい！', 'mou ikkai!', 'Once more!'],
  ['fr.together', 'the three frogs', 'a2.finale', 'いっしょに！', 'issho ni!', 'Together!'],
  ['fr.more', 'the three frogs', 'a2.finale', 'もっと！', 'motto!', 'More!'],
  ['fr.yatta', 'the three frogs', 'a2.finale', 'やった！', 'yatta!', 'We did it! Hooray!'],
  ['n.mada', 'Nagi', 'a2.finale', 'まだ。', 'mada.', 'Not yet.'],
  ['ka.love', 'Kachi', 'a2.theatre', 'ねこは さかなが すきです。だから、たべます。', 'neko wa sakana ga suki desu. dakara, tabemasu.', 'The cat loves the fish. So it eats it.'],
  ['ka.demo', 'Kachi', 'a2.theatre', 'でも…', 'demo…', 'but…'],
  ['ka.mata', 'Kachi', 'a2.theatre', 'また…', 'mata…', 'again…'],
  ['ka.together', 'Kachi', 'a2.theatre', 'ねこと さかなが いっしょに たべます。', 'neko to sakana ga issho ni tabemasu.', 'The cat and the fish eat together.'],
  ['ka.you', 'Kachi', 'a2.theatre', 'あなた', 'anata', 'you'],
  ['ka.owari', 'Kachi', 'a2.theatre', 'おわり？', 'owari?', 'the end?'],
  ['fr.fox', 'a frog in the front row', 'a2.theatre', 'きつね？', 'kitsune?', 'a fox?'],
  ['fr.no', 'the other frog', 'a2.theatre', 'いいえ。てがみです。', 'iie. tegami desu.', "No. That's Tegami.", "No. It's a letter."],
  ['ga.ribbon', 'Gama', 'a2.garden', 'にわにはにわにわとりがいる', 'niwaniwaniwaniwatorigairu', 'In the garden there are two chickens.'],
  ['ga.breath', 'Gama', 'a2.garden', 'にわには にわ にわとりが いる', 'niwa ni wa niwa niwatori ga iru', 'In the garden there are two chickens.'],
  ['ga.house', 'board on the henhouse', 'a2.garden', 'にわとりの いえ', 'niwatori no ie', "the chickens' house"],
  ['ga.shoes', "Gama's sign, as he meant it", 'a2.garden', 'ここで はきものを ぬいで ください', 'koko de hakimono o nuide kudasai', 'Please take off your shoes here.'],
  ['ga.kimono', "Gama's sign, as the guests read it", 'a2.garden', 'ここでは きものを ぬいで ください', 'koko de wa kimono o nuide kudasai', 'Here, please take off your kimono.'],
  ['ga.one', 'Gama', 'a2.garden', 'いちわ', 'ichiwa', 'one bird'],
  ['ga.two', 'Gama', 'a2.garden', 'にわ', 'niwa', 'two birds'],
  ['ga.haniwa', 'the clay man', 'a2.garden', 'はにわ', 'haniwa', 'a clay man from an old tomb'],
  ['ga.eggs', 'Gama', 'a2.garden', 'ひとつ、また ひとつ。', 'hitotsu, mata hitotsu.', 'One, and then another.'],
  ['ga.cock', 'the cock', 'a2.garden', 'こけこっこー！', 'kokekokkoo!', 'cock-a-doodle-doo'],
  ['fr.plums', 'the greengrocer', 'a2.garden', 'すもももももももものうち', 'sumomo mo momo mo momo no uchi', 'Plums and peaches are both kinds of peach.'],
  ['boats', 'people on the boats', 'a2.finale', 'たまや！ かぎや！', 'tamaya! kagiya!', 'names of two old firework makers. People still shout them'],
  ['ga.thanks', 'Gama', 'a2.garden', 'ありがとう。', 'arigatou.', 'Thank you.'],
  ['n.moon', 'Nagi', 'a2.finale', 'つきが きれいですね。', 'tsuki ga kirei desu ne.', "The moon is beautiful, isn't it.", 'In Japan this is also a shy way to say: I love you.'],
  ['ga.yes', 'Gama', 'a2.finale', 'そうですね。', 'sou desu ne.', 'Yes, it is.'],
  ['n.read', 'Nagi', 'a2.finale', 'てがみは よみましたか。', 'tegami wa yomimashita ka.', 'Has Tegami read it?', 'Have you read the letter?'],

  // ── Act III
  ['be.zero', 'Beru', 'a3.cablecar', 'ゼロ。', 'zero.', 'zero'],
  ['ch.huh', 'Chika', 'a3.cablecar', 'アレ？', 'are?', 'Huh?'],
  ['ch.no', 'Chika', 'a3.cablecar', 'ダメ！', 'dame!', 'No!'],
  ['ch.fox', 'Chika', 'a3.cablecar', 'テガミ？', 'tegami?', 'Tegami?', 'A letter?'],
  ['ch.whoareyou', 'Chika', 'a3.cablecar', 'アナタハ？', 'anata wa?', 'And you?'],
  ['be.one', 'Beru', 'a3.cablecar', 'ワン！', 'wan!', 'one!'],
  ['ch.self', 'Chika, pointing at herself', 'a3.cablecar', 'チカ、ヨシ！', 'chika, yoshi!', 'Chika, good!'],
  ['ch.round', 'Chika', 'a3.cablecar', 'ドア、ヨシ！ ライト、ヨシ！ ベル、ヨシ！', 'doa, yoshi! raito, yoshi! beru, yoshi!', 'Door, good! Light, good! Bell, good!'],
  ['ch.you', 'Chika', 'a3.cablecar', 'アナタ… ヨシ！', 'anata… yoshi!', 'You… good!'],
  ['ch.tegami', 'Chika', 'a3.cablecar', 'テガミ、ヨシ！', 'tegami, yoshi!', 'Tegami, good!', 'Letter, good!'],
  ['ch.stops', 'Chika, calling out the stops', 'a3.cablecar', 'カワ… ツキ… ヤマ…', 'kawa… tsuki… yama…', 'River… Moon… Mountain…'],
  ['be.yes', 'Beru', 'a3.cablecar', 'ハイ！', 'hai!', 'Yes!'],
  ['bill', 'framed bill', 'a3.cablecar', 'ハシ', 'hashi', 'chopsticks, or a bridge'],
  ['mo.coffee', 'Moka', 'a3.street', 'コーーー… ヒー。', 'koooo… hii.', 'cooof… fee.'],
  ['mo.cold', 'Moka', 'a3.street', 'サムイ？ コーヒー、ノム？', 'samui? koohii, nomu?', 'Cold? Want some coffee?'],
  ['kr.bad', 'Karel', 'a3.robot', 'ガタガタ', 'gatagata', 'rattle, rattle'],
  ['kr.good', 'Karel', 'a3.robot', 'ピカピカ', 'pikapika', 'shining, good as new'],
  ['kr.iam', 'Karel', 'a3.robot', 'ロボット デス。', 'robotto desu.', 'A robot.'], // (reviewer's wish: no ワタシ before the Letter; a Japanese robot would drop it anyway)
  ['kr.name', 'Karel', 'a3.robot', 'カレル！', 'kareru!', 'Karel!'],
  ['kr.you', 'Karel', 'a3.robot', 'アナタハ？', 'anata wa?', 'And you?'],
  ['ch.name', 'Chika', 'a3.market', 'ナマエ！', 'namae!', 'The name!'],
  ['l.here', 'lantern people', 'a3.market', 'ドウゾ！', 'douzo!', 'Here you are!'],
  ['l.toilet', 'lantern people', 'a3.market', 'トイレ！', 'toire!', 'The toilet!'],
  ['l.waa', 'lantern people', 'a3.market', 'ワッ！', 'wa!', 'Aah!'],
  ['no.dame', 'Noel', 'a3.market', 'ダメ…', 'dame…', 'no good…'],
  ['no.name', 'Noel', 'a3.market', 'ノエル！', 'noeru!', 'Noel!'],
  ['lc.suki', 'lamp child', 'a3.market', 'スキ', 'suki', 'I like you'],
  ['lc.kisu', 'the other lamp child, from behind the paper', 'a3.market', 'キス', 'kisu', 'kiss'],
  ['all.merry', 'everybody', 'a3.market', 'メリークリスマス！', 'merii kurisumasu!', 'Merry Christmas!'],
  ['ch.bye', 'Chika', 'a3.market', 'イッテラッシャイ！', 'itterasshai!', 'Go, and come back safe!'],

  // ── Act IV
  ['s.big', 'small stone', 'a4.steles', '大', '', 'big'],
  ['s.small', 'small stone, as tall as the trees', 'a4.steles', '小', '', 'small'],
  ['stone.hito', 'the stone that woke up', 'a4.seasons', '人。', '', 'a person.'],
  ['n.bridge', 'Nagi', 'a4.elders', 'おおきい はしですね。', 'ookii hashi desu ne.', 'What a big bridge.', 'What big chopsticks.'],
  ['n.nothere', 'Nagi', 'a4.elders', 'はし！ ない！', 'hashi! nai!', 'A bridge! There is none!'],
  ['n.say', 'Nagi', 'a4.elders', '言います…', 'iimasu…', 'will say it…'],
  ['be.say', 'Beru', 'a4.elders', 'イイマス…', 'iimasu…', 'will say it…'],
  ['s.say', 'small stone', 'a4.elders', '言…', '', 'say…'],
  ['n.leaf', 'Nagi, writing it down', 'a4.elders', '言葉は 小さい 葉。', 'kotoba wa chiisai ha.', 'Words are small leaves.'],
  ['ge.hana', 'gardener', 'a4.seasons', '花。', '', 'blossom.'],
  ['ge.kyuu', 'gardener', 'a4.seasons', '休。', '', 'rest.'],
  ['ge.ha', 'gardener', 'a4.seasons', '葉。', '', 'leaf.'],
  ['ge.yuki', 'gardener', 'a4.seasons', '雪。', '', 'snow.'],
  ['bear', 'the bear', 'a4.seasons', 'グーグー', 'guuguu', 'a snore, or an empty stomach'],
  ['be.paid', 'Beru', 'a4.elders', 'ゼロ。', 'zero.', 'zero: paid'],

  // ── The long ways round (docs/EXPANSION.md §4 and §5; read in docs/REVIEW-JA-3.md)
  // a2.bamboo, Nobody Came Looking. What one calls in the oldest game there is
  ['d2.come', 'somebody in the wood', 'a2.bamboo', 'もう いいよ…', 'mou ii yo…', 'You can come now…', 'It is all right now.'],
  ['d2.notyet', 'somebody in the wood', 'a2.bamboo', 'まあだだよ。', 'maada da yo.', 'Not yet.'],
  ['d2.ready', 'everybody in the wood', 'a2.bamboo', 'もう いいよ！', 'mou ii yo!', 'You can come now!'],
  ['d2.ask', 'whoever has to look', 'a2.bamboo', 'もう いいかい？', 'mou ii kai?', 'Can I come now?'],
  ['d2.soba', 'a frog', 'a2.bamboo', 'そば！', 'soba!', 'Noodles!'],
  ['d2.noegg', 'a frog', 'a2.bamboo', 'たまご ぬき！', 'tamago nuki!', 'Without egg!'],
  ['d2.noleek', 'a frog', 'a2.bamboo', 'ねぎ ぬき！', 'negi nuki!', 'Without leek!'],
  ['d2.cook', 'the crab', 'a2.bamboo', 'へい、おまち！', 'hei, omachi!', 'Here you are!'],
  ['d2.tanuki', 'the frogs', 'a2.bamboo', 'たぬき！', 'tanuki!', 'A tanuki! (Or: one bowl of tanuki.)'],
  ['d2.one', 'the crab, who has heard an order', 'a2.bamboo', 'へい、たぬき いっちょう！', 'hei, tanuki itchou!', 'One tanuki, coming up!'],
  ['d2.pon', 'the tanuki', 'a2.bamboo', 'ぽん！', 'pon!', 'pop'],
  ['d2.body', 'a frog, reading からた', 'a2.bamboo', 'からだ？', 'karada?', 'A body?'],
  ['d2.cards', 'another frog, reading からた', 'a2.bamboo', 'かるた？', 'karuta?', 'Playing cards?'],
  ['d2.win', 'the tanuki', 'a2.bamboo', 'まいった！', 'maitta!', 'You win!'],
  ['d2.found', 'the board', 'a2.bamboo', 'みつけた！', 'mitsuketa!', 'Found you!'],
  ['d2.us', 'twenty tanuki', 'a2.bamboo', 'みつかった！', 'mitsukatta!', 'We have been found!'],
  ['d2.drum', 'the tanuki, on their bellies', 'a2.bamboo', 'ぽんぽこ ぽん', 'ponpoko pon', "a tanuki's belly drum"],
  ['d2.count', 'eyes shut, one lamp after the other', 'a2.bamboo', 'ひとつ、ふたつ、みっつ、よっつ、いつつ、むっつ、ななつ、やっつ、ここのつ、とお', 'hitotsu, futatsu, mittsu, yottsu, itsutsu, muttsu, nanatsu, yattsu, kokonotsu, too', 'one to ten'],

  // a2.weather, Two Drops
  ['d5.goro', 'the thunder, far away', 'a2.weather', 'ごろごろ…', 'gorogoro…', 'thunder, rolling'],
  ['d5.purr', 'thunder, the size of a cat', 'a2.weather', 'ごろごろ', 'gorogoro', 'a cat, purring'],
  ['d5.scary', "the thunder's daughter", 'a2.weather', 'こわい…', 'kowai…', 'Scary…'],
  ['d5.sweet', "the thunder's daughter", 'a2.weather', 'かわいい！', 'kawaii!', 'So sweet!'],
  ['d5.cat', "the thunder's daughter", 'a2.weather', 'ねこ！', 'neko!', 'A cat!'],
  ['d5.navel', 'the frogs', 'a2.weather', 'おへそ！', 'oheso!', 'Your belly button!'],
  ['d5.father', 'her father, on tiptoe', 'a2.weather', 'ごろ… ごろ…', 'goro… goro…', 'thunder that tries not to wake anybody'],
  ['d5.wedding', 'what people say', 'a2.weather', 'きつねの よめいり', 'kitsune no yomeiri', "the fox's wedding: rain while the sun shines"],
  ['d5.fair', 'the washing', 'a2.weather', 'はれ！', 'hare!', 'Clear sky!'],

  // a3.office, One Cat, Flat. Beru counts; the whole table is COUNTERS in counting.ts
  ['d3c.mai', 'Beru', 'a3.office', 'イチマイ！', 'ichimai!', 'one, and flat'],
  ['d3c.hon', 'Beru', 'a3.office', 'イッポン！', 'ippon!', 'one, and long'],
  ['d3c.wa', 'Beru', 'a3.office', 'イチワ！', 'ichiwa!', 'one, with wings'],
  ['d3c.hai', 'Beru', 'a3.office', 'イッパイ！', 'ippai!', 'one cup of it. Also: full'],
  ['d3c.hiki', 'Beru', 'a3.office', 'イッピキ！', 'ippiki!', 'one, and small, and alive'],
  ['d3c.dai', 'Beru', 'a3.office', 'イチダイ！', 'ichidai!', 'one machine'],
  ['d3c.satsu', 'Beru', 'a3.office', 'イッサツ！', 'issatsu!', 'one book'],
  ['d3c.soku', 'Beru', 'a3.office', 'イッソク！', 'issoku!', 'one pair of shoes'],
  ['d3c.tou', 'Beru', 'a3.office', 'イットウ！', 'ittou!', 'one, and enormous'],
  ['d3c.fly', 'Beru, counting umbrellas', 'a3.office', 'イチワ、ニワ、サンワ…', 'ichiwa, niwa, sanwa…', 'one, two, three, with wings'],
  ['d3c.one', 'Beru', 'a3.office', 'ヒトリ。', 'hitori.', 'one person. Also: alone'],
  ['d3c.two', 'Beru', 'a3.office', 'フタリ！', 'futari!', 'two people. Also: the two of us'],

  // a3.nighttrain, Nothing Begins with N
  ['d3.go', 'Beru', 'a3.nighttrain', 'シュッパツ、シンコウ！', 'shuppatsu, shinkou!', 'Departure: the signal says go!'],
  ['d3.good', 'Beru', 'a3.nighttrain', 'ヨシ！', 'yoshi!', 'Good!'],
  ['d3.sorry', 'Beru, at every door', 'a3.nighttrain', 'スミマセン。', 'sumimasen.', 'Sorry.'],
  ['d3.hum', 'the small engine', 'a3.nighttrain', 'ンンン…', 'nnn…', 'its hum'],
  ['d3.hope', 'the small engine', 'a3.nighttrain', 'ンンン？', 'nnn?', 'its hum, when somebody is behind it'],
  ['d3.whistle', 'the small engine', 'a3.nighttrain', 'ポッポー！', 'poppoo!', 'toot, toot'],
  ['d3.taken', 'somebody in the hut', 'a3.nighttrain', 'ハイッテマス！', 'haittemasu!', 'Occupied!'],
  ['d3.snow', 'a family from far away', 'a3.nighttrain', 'ユキ！ ユキ！', 'yuki! yuki!', 'Snow! Snow!'],
  ['d3.think', 'a passenger, looking for a word', 'a3.nighttrain', 'エート…', 'eeto…', 'Let me see…'],
  ['d3.lost', 'everybody', 'a3.nighttrain', 'ン！', 'n!', 'It ends on N!'],
  ['d3.laugh', 'everybody', 'a3.nighttrain', 'アハハ！', 'ahaha!', 'laughing'],

  // a4.teahouse, Already Here. The flags of the till are made in till.ts
  ['d4.good', 'the river side of the table', 'a4.teahouse', 'おいしい！', 'oishii!', 'Delicious!'],
  ['d4.good.k', 'the lantern side of the table', 'a4.teahouse', 'オイシイ！', 'oishii!', 'Delicious!'],
  ['d4.good.s', 'the stone side of the table', 'a4.teahouse', '好', '', 'like'],
];

/** On the Summit the peoples write together. How their mixed lines are read. */
const READ: Readonly<Record<string, string>> = { 'n.say': 'いいます…', 'n.leaf': 'ことばは ちいさい は。' };

export const LINES: readonly SpokenLine[] = ROWS.map(([id, who, scene, text, romaji, meaning, double]) => {
  const l: SpokenLine = { id, who, scene, text, romaji, meaning };
  if (double !== undefined) l.double = double;
  const kana = READ[id];
  if (kana !== undefined) l.kana = kana;
  return l;
});

const BY_ID: ReadonlyMap<string, SpokenLine> = new Map(LINES.map((l) => [l.id, l]));

export function spoken(id: string): SpokenLine {
  const l = BY_ID.get(id);
  if (!l) throw new Error(`lang: no line "${id}"`);
  return l;
}

/** テレザへ, チカへ: a tag on a present. */
export function giftTag(kana: string): string {
  return `${kana}へ`;
}
/** Chika, at the end of the act: テレザ、ヨシ！ */
export function yoshi(kana: string): string {
  return `${kana}、ヨシ！`;
}

/** The people, with their names in their own script, and what the name says. All are real names or real words. */
export const CAST: ReadonlyArray<{ id: string; name: string; romaji: string; says: string }> = [
  { id: 'koishi', name: '小石', romaji: 'koishi', says: 'small stone' },
  { id: 'nagi', name: 'なぎ', romaji: 'nagi', says: 'calm water, no wind (凪)' },
  { id: 'kachi', name: 'かち', romaji: 'kachi', says: 'the sound of his two wooden sticks: kachi, kachi' },
  { id: 'gama', name: 'がま', romaji: 'gama', says: 'toad' },
  { id: 'chika', name: 'チカ', romaji: 'chika', says: "a girl's name. チカチカ is also a light that flickers" },
  { id: 'beru', name: 'ベル', romaji: 'beru', says: 'bell' },
  { id: 'moka', name: 'モカ', romaji: 'moka', says: 'mocha' },
  { id: 'karel', name: 'カレル', romaji: 'kareru', says: 'Karel, as in Karel Čapek' },
  { id: 'noel', name: 'ノエル', romaji: 'noeru', says: 'Noël: Christmas' },
  { id: 'taro', name: 'タロ', romaji: 'taro', says: 'an old favourite for a dog, since Taro and Jiro lived through a whole winter in Antarctica on their own' },
];

/** The title: "leaves of words". The ノ is katakana, an old-fashioned, elegant way to write の between two kanji. */
export const TITLE = { text: '言ノ葉', kana: 'ことのは', romaji: 'kotonoha', meaning: 'leaves of words' } as const;
