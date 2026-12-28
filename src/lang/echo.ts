/**
 * The Echo Pool dictionary: spell a word in hiragana and the thing rises out of the water.
 *
 * One spelling can have several results. They are all real homophones. Without help the pool gives `results` in this order,
 * one per attempt. A result with `kanji` comes at once when that kanji is laid beside the pool, and if `needsKanji` is set it
 * never comes any other way: that is the lesson of the scene, and the reason kanji exist.
 *
 * art: 1 = a puzzle needs it, draw it well · 2 = worth drawing, in this order of fun · 3 = the line of text is the whole joke
 */
export interface EchoResult {
  id: string;
  meaning: string;
  /** shown on screen when it appears. In the voice of docs/STORY.md §3: short, dry, no exclamation marks, never "I" */
  appears: string;
  art: 1 | 2 | 3;
  kanji?: string;
  needsKanji?: true;
}

export interface EchoWord {
  kana: string;
  romaji: string;
  results: readonly EchoResult[];
}

type R = readonly [id: string, meaning: string, appears: string, art: 1 | 2 | 3, kanji?: string, needsKanji?: 1];

/* prettier-ignore */
const TABLE: ReadonlyArray<readonly [kana: string, romaji: string, ...results: R[]]> = [
  // ── The four the scene is about
  ['はし', 'hashi',
    ['chopsticks', 'chopsticks', 'You asked for a bridge. You got chopsticks. This has happened before.', 1, '箸'],
    ['edge', 'edge', 'The edge of the pool moves a little closer to you.', 3, '端'],
    ['bridge', 'bridge', 'A red bridge, still dripping.', 1, '橋', 1]],
  ['かみ', 'kami',
    ['hair', 'hair', 'Hair. A lot of it. Nobody is attached to it.', 1, '髪'],
    ['god', 'a small god', 'A very small god. It wants to know who called.', 1, '神'],
    ['paper', 'paper', 'Paper. The fox pretends not to know it.', 1, '紙', 1]],
  ['はな', 'hana',
    ['nose', 'nose', 'A nose. It sniffs you.', 1, '鼻'],
    ['flower', 'flower', 'A flower opens on the water.', 1, '花', 1]],
  ['あめ', 'ame',
    ['candy', 'a sweet', 'A sweet on a stick. Not what you meant, but good.', 1, '飴'],
    ['rain', 'rain', 'A small cloud climbs out of the pool and starts to rain.', 1, '雨', 1]],

  // ── Asked for one thing, got another
  ['くも', 'kumo',
    ['spider', 'spider', 'A spider, the size of a hat. It is as surprised as you are.', 2, '蜘蛛'],
    ['cloud', 'cloud', 'A cloud. It is heavier than it looks.', 2, '雲', 1]],
  ['こい', 'koi',
    ['carp', 'carp', 'You asked for love. The pool gives you a carp.', 1, '鯉'],
    ['love', 'love', 'The water turns pink and refuses to discuss it.', 3, '恋']],
  ['たび', 'tabi',
    ['socks', 'split-toed socks', 'You asked for a journey. The pool gives you socks.', 2, '足袋'],
    ['journey', 'journey', 'A walking stick. The rest is up to you.', 3, '旅']],
  ['なし', 'nashi',
    ['nothing', 'nothing', 'Nothing.', 3, '無し'],
    ['pear', 'pear', 'A pear. The pool has been waiting years to make that joke.', 2, '梨']],
  ['かぜ', 'kaze',
    ['cold', 'a cold', 'You sneeze. You have caught a cold.', 3, '風邪'],
    ['wind', 'wind', 'The wind wakes up. It looks at your bag.', 3, '風']],
  ['しろ', 'shiro',
    ['castle', 'castle', 'A white castle, knee high.', 2, '城'],
    ['white', 'white', 'White. Everything is white already. The pool shrugs.', 3, '白']],
  ['かき', 'kaki',
    ['persimmon', 'persimmon', 'A ripe persimmon.', 1, '柿'],
    ['oyster', 'oyster', 'An oyster. It would like to be left alone.', 2, '牡蠣']],
  ['たこ', 'tako',
    ['octopus', 'octopus', 'An octopus. It shakes your hand. Then your other hand.', 1, '蛸'],
    ['kite', 'kite', 'A kite. It drags you two steps before you let go.', 2, '凧']],
  ['さけ', 'sake',
    ['salmon', 'salmon', 'A salmon, on its way up the mountain, like you.', 2, '鮭'],
    ['ricewine', 'rice wine', 'A cup of warm rice wine. The frog drinks it.', 3, '酒']],
  ['かえる', 'kaeru',
    ['frog', 'frog', 'A frog. It says it was here first.', 1, '蛙'],
    ['gohome', 'go home', 'For a moment you want to go home. It passes.', 3, '帰る']],
  ['つる', 'tsuru',
    ['crane', 'crane', 'A crane, folded from water.', 2, '鶴'],
    ['vine', 'vine', 'A vine. It climbs up your leg, politely.', 3, '蔓']],
  ['うそ', 'uso',
    ['bullfinch', 'bullfinch', 'A small round bird. It says that it is an eagle.', 2, '鷽'],
    ['lie', 'a lie', 'The pool says it has never seen water before.', 3, '嘘']],
  ['まつ', 'matsu',
    ['pine', 'pine tree', 'A little pine tree, leaning into a wind that is not there.', 2, '松'],
    ['wait', 'wait', 'The pool waits. So do you. Poets have been making this joke for a thousand years.', 3, '待つ']],
  ['そば', 'soba',
    ['noodles', 'soba noodles', 'A bowl of hot noodles.', 2, '蕎麦'],
    ['beside', 'beside', 'The pool moves a little closer and sits beside you.', 3, '側']],
  ['かわ', 'kawa',
    ['river', 'river', 'A small river, coiled up like a rope.', 1, '川'],
    ['peel', 'peel, skin', 'A banana peel. Somebody will step on it, and it will be you.', 3, '皮']],
  ['にわ', 'niwa',
    ['garden', 'garden', 'A garden the size of a tray, with a very small rake.', 1, '庭'],
    ['twobirds', 'two birds', 'Two birds. They look at you, then at each other.', 2, '二羽']],
  ['め', 'me',
    ['eye', 'eye', 'An eye. It was only pretending to be a pool.', 2, '目'],
    ['bud', 'bud', 'A green bud pushes through the snow.', 3, '芽']],
  ['は', 'ha',
    ['tooth', 'tooth', 'A tooth. It is not one of yours. You check.', 2, '歯'],
    ['leaf', 'leaf', 'A leaf, turning on the water.', 1, '葉']],
  ['ひ', 'hi',
    ['fire', 'fire', 'A small fire, burning on the water.', 1, '火'],
    ['sun', 'sun', 'A sun the size of a coin. The frogs put on hats.', 1, '日']],
  ['かさ', 'kasa',
    ['umbrella', 'umbrella', 'A paper umbrella. It opens itself.', 1, '傘'],
    ['strawhat', 'straw hat', 'A wide straw hat. It floats like a boat.', 3, '笠']],
  ['もも', 'momo',
    ['peach', 'peach', 'A giant peach. You knock. There is nobody inside this one.', 2, '桃'],
    ['thigh', 'thigh', 'The pool is polite and gives you another peach.', 3, '腿']],
  ['ふく', 'fuku',
    ['clothes', 'clothes', 'A wet shirt.', 1, '服'],
    ['luck', 'good luck', 'Good luck. You cannot see it, but the frogs nod.', 3, '福']],
  ['はら', 'hara',
    ['belly', 'belly', 'A belly. It rumbles.', 1, '腹'],
    ['field', 'open field', 'A wide green field, rolled up like a carpet.', 3, '原']],
  ['き', 'ki',
    ['tree', 'tree', 'A small tree, dripping.', 1, '木'],
    ['yellow', 'yellow', 'Yellow. Only for a second.', 3, '黄']],
  ['いま', 'ima',
    ['now', 'now', 'Now.', 3, '今'],
    ['livingroom', 'living room', 'A small living room, with cushions. The otter sits down at once.', 3, '居間']],
  ['すみ', 'sumi',
    ['ink', 'ink', 'The whole pool goes black. Ink. Your brush wakes up.', 2, '墨'],
    ['corner', 'corner', 'A corner. Round pools are always curious about corners.', 3, '隅']],

  // ── Raindrops ゛and bubbles ゜
  ['かぎ', 'kagi', ['key', 'key', 'An old iron key.', 1]],
  ['ふた', 'futa', ['lid', 'lid', 'A pot lid.', 1]],
  ['ぶた', 'buta', ['pig', 'pig', 'A pig. It sees the lid and is worried.', 1]],
  ['さる', 'saru', ['monkey', 'monkey', 'A monkey. It is bathing. You should have knocked.', 1]],
  ['ざる', 'zaru', ['sieve', 'bamboo sieve', 'A bamboo sieve. It cannot hold water. The pool thinks this is very funny.', 1]],
  ['まと', 'mato', ['target', 'target', 'A target for arrows. Nobody has ever hit it.', 2]],
  ['まど', 'mado', ['window', 'window', 'A window. Through it you can see the other side of the water.', 2]],
  ['きん', 'kin', ['gold', 'gold', 'A small piece of gold. The otter looks at it, then at you.', 2]],
  ['ぎん', 'gin', ['silver', 'silver', 'A silver bell with no sound in it.', 2]],
  ['ふぐ', 'fugu', ['pufferfish', 'pufferfish', 'A pufferfish. You scared it.', 2]],
  ['はね', 'hane', ['feather', 'feather, wing', 'One white feather.', 1]],
  ['ばね', 'bane', ['spring', 'metal spring', 'A spring. Boing.', 1]],
  ['てんき', 'tenki', ['weather', 'weather', 'Some weather. Nothing special.', 3]],
  ['でんき', 'denki', ['electricity', 'electricity, light', 'A light goes on under the water.', 2]],
  ['ばら', 'bara', ['rose', 'rose', 'A rose. Mind the thorns.', 1]],
  ['こま', 'koma', ['top', 'spinning top', 'A spinning top. It does not stop.', 2]],
  ['ごま', 'goma', ['sesame', 'sesame', 'Sesame seeds. Somewhere a door opens.', 3]],
  ['はん', 'han', ['half', 'half', 'Half of something.', 3]],
  ['ぱん', 'pan', ['bread', 'bread', 'A loaf of bread. The pool blushes: that one belongs to the Lantern Folk.', 2]],

  // ── From the ferry
  ['かに', 'kani', ['crab', 'crab', 'A crab. It leaves, sideways.', 1]],
  ['わに', 'wani', ['crocodile', 'crocodile', 'A crocodile. It bows.', 1]],
  ['いか', 'ika', ['squid', 'squid', 'A squid, in a hurry.', 1]],
  ['たい', 'tai', ['seabream', 'sea bream', 'A sea bream, as red as if it were going to a party.', 1]],
  ['かい', 'kai', ['shell', 'shell', 'A shell. Hold it to your ear and you hear the pool.', 1]],
  ['やま', 'yama', ['mountain', 'mountain', 'A mountain, up to your knees.', 1]],
  ['みず', 'mizu', ['water', 'water', 'Water comes out of the water. The pool is proud of itself.', 3]],
  ['つき', 'tsuki', ['moon', 'moon', 'The moon. It was in there all along.', 1]],
  ['ゆき', 'yuki', ['snow', 'snow', 'Snow falls upwards, out of the pool.', 1]],
  ['みみ', 'mimi', ['ear', 'ear', 'An ear. It is listening.', 2]],
  ['うみ', 'umi', ['sea', 'sea', 'The pool tries very hard to be the sea.', 3]],

  // ── One sign apart
  ['かめ', 'kame', ['turtle', 'turtle', 'A turtle. It has all day.', 1]],
  ['さめ', 'same', ['shark', 'shark', 'A fin. Then the rest of it.', 2]],
  ['こめ', 'kome', ['rice', 'rice', 'One grain of rice. Seven gods are said to live in it. It looks crowded.', 3]],
  ['つめ', 'tsume', ['claw', 'claw, nail', 'A claw. Best not to ask.', 3]],
  ['うめ', 'ume', ['plum', 'plum blossom', 'A plum branch, first to flower, even in snow.', 2]],
  ['ゆめ', 'yume', ['dream', 'dream', 'A dream. You had it a second ago.', 3]],
  ['まめ', 'mame', ['bean', 'bean', 'A bean.', 3]],
  ['ひめ', 'hime', ['princess', 'princess', 'A princess, as tall as your thumb, already giving orders.', 2]],
  ['だめ', 'dame', ['nogood', 'no good', 'No, says the pool.', 3]],
  ['いす', 'isu', ['chair', 'chair', 'A chair. The otter is in it before you are.', 2]],
  ['りす', 'risu', ['squirrel', 'squirrel', 'A squirrel, with wet cheeks.', 2]],
  ['ねこ', 'neko', ['cat', 'cat', 'A cat. Wet. Furious.', 1]],
  ['ねっこ', 'nekko', ['root', 'tree root', 'A tree root. If you listen, it still sounds a little like a cat.', 2]],
  ['きんぎょ', 'kingyo', ['goldfish', 'goldfish', 'A goldfish.', 2]],
  ['にんぎょ', 'ningyo', ['mermaid', 'mermaid', 'A mermaid. She has an appointment.', 2]],
  ['にんぎょう', 'ningyou', ['doll', 'doll', 'A doll, who looks a little like the mermaid.', 3]],
  ['にんじん', 'ninjin', ['carrot', 'carrot', 'A carrot.', 3]],
  ['にんじゃ', 'ninja', ['ninja', 'ninja', 'You see nothing. That is how you know.', 3]],
  ['ゆうき', 'yuuki', ['courage', 'courage', 'Snow, but you held your breath one beat longer. Courage. You feel taller.', 2]],
  ['いえ', 'ie', ['house', 'house', 'A house, with a light on.', 1]],
  ['いいえ', 'iie', ['no', 'no', 'No? says the pool. No what?', 3]],

  // ── Creatures
  ['いぬ', 'inu', ['dog', 'dog', 'A dog. It shakes itself. Now you are wet too.', 1]],
  ['とり', 'tori', ['bird', 'bird', 'A bird, dry as paper.', 1]],
  ['ひよこ', 'hiyoko', ['chick', 'chick', 'A chick. It thinks you are its mother.', 2]],
  ['さかな', 'sakana', ['fish', 'fish', 'A fish. That one was easy.', 1]],
  ['えび', 'ebi', ['shrimp', 'shrimp', 'A shrimp, bent with age, or with laughing.', 3]],
  ['うし', 'ushi', ['cow', 'cow', 'A cow. The pool is quite full now.', 2]],
  ['うま', 'uma', ['horse', 'horse', 'A horse, made mostly of waves.', 2]],
  ['くま', 'kuma', ['bear', 'bear', 'A bear. It has a fish and does not want to share.', 2]],
  ['しか', 'shika', ['deer', 'deer', 'A deer. It bows. You bow. It bows again.', 2]],
  ['へび', 'hebi', ['snake', 'snake', 'A snake, tied in a neat bow.', 2]],
  ['うさぎ', 'usagi', ['rabbit', 'rabbit', 'A rabbit. It has just come from the moon and is out of breath.', 2]],
  ['たぬき', 'tanuki', ['tanuki', 'raccoon dog', 'A teapot. No: a raccoon dog, pretending.', 2]],
  ['きつね', 'kitsune', ['fox', 'fox', 'A fox, a real one. Tegami hides behind you.', 1]],
  ['かわうそ', 'kawauso', ['otter', 'otter', 'The woman from the boat. She was only taking a nap.', 1]],
  ['ふくろう', 'fukurou', ['owl', 'owl', 'An owl. It turns its head the whole way round, to be sure.', 2]],
  ['むし', 'mushi', ['bug', 'bug', 'A beetle, very shiny, very important.', 3]],
  ['あり', 'ari', ['ant', 'ant', 'An ant. It carries the pool two steps to the left.', 3]],
  ['せみ', 'semi', ['cicada', 'cicada', 'A cicada. It has been waiting seven years to shout at you.', 3]],
  ['ぞう', 'zou', ['elephant', 'elephant', 'An elephant. The pool is now empty.', 2]],
  ['おに', 'oni', ['ogre', 'ogre', 'An ogre. It has lost its glasses.', 2]],
  ['おばけ', 'obake', ['ghost', 'ghost', 'A ghost. It screams, sees you, and hides.', 2]],

  ['きつつき', 'kitsutsuki', ['woodpecker', 'woodpecker', 'A woodpecker. It knocks before it comes in.', 2]],

  // ── Things
  ['はさみ', 'hasami', ['scissors', 'scissors', 'Snip.', 2]],
  ['いし', 'ishi', ['stone', 'stone', 'A stone. It floats. It does not know it should not.', 1]],
  ['ほし', 'hoshi', ['star', 'star', 'A star. It hisses a little in the water.', 1]],
  ['ほん', 'hon', ['book', 'book', 'A book. Every page is wet. Every page is blank.', 2]],
  ['はこ', 'hako', ['box', 'box', 'A box. Inside is a smaller pool.', 2]],
  ['くつ', 'kutsu', ['shoes', 'shoes', 'A pair of shoes, neatly side by side, pointing away from you.', 2]],
  ['ふね', 'fune', ['boat', 'boat', 'A little boat.', 1]],
  ['たから', 'takara', ['treasure', 'treasure', 'A treasure chest. It is empty, but it is a very good chest.', 2]],
  ['かばん', 'kaban', ['bag', 'bag', 'A bag like yours, but dry.', 3]],
  ['きって', 'kitte', ['stamp', 'postage stamp', 'A postage stamp. You are a courier. You have never been so happy.', 2]],
  ['きっぷ', 'kippu', ['ticket', 'ticket', 'A ticket for a cable car. Keep it.', 2]],
  ['てぶくろ', 'tebukuro', ['mittens', 'mittens', 'Two tiny mittens. Fox size.', 2]],
  ['とけい', 'tokei', ['clock', 'clock', 'A clock. It is always just now.', 3]],
  ['でんわ', 'denwa', ['telephone', 'telephone', 'A telephone. It rings. It is for the frog.', 2]],
  ['でんしゃ', 'densha', ['train', 'train', 'A train. It is exactly on time.', 2]],
  ['おかね', 'okane', ['money', 'money', 'A coin with a square hole in it. Good only here.', 3]],
  ['まくら', 'makura', ['pillow', 'pillow', 'A pillow. Do not. There is a letter to find.', 3]],
  ['こたつ', 'kotatsu', ['kotatsu', 'heated table', 'A low table with a blanket and a heater. If you sit down you will never leave.', 2]],
  ['おりがみ', 'origami', ['origami', 'origami', 'A paper cat and a paper fish.', 1]],

  // ── To eat
  ['たまご', 'tamago', ['egg', 'egg', 'An egg. Something inside is knocking.', 2]],
  ['おにぎり', 'onigiri', ['riceball', 'rice ball', 'A rice ball. It is gone before you can look at it. The fox licks its lips.', 1]],
  ['だんご', 'dango', ['dumplings', 'dumplings', 'Three dumplings on a stick: pink, white, green.', 2]],
  ['もち', 'mochi', ['mochi', 'rice cake', 'A rice cake. It is stuck to the pool.', 2]],
  ['くり', 'kuri', ['chestnut', 'chestnut', 'A chestnut, in its winter coat.', 2]],
  ['みかん', 'mikan', ['mandarin', 'small orange', 'A small orange. Children write secret messages with the juice.', 1]],
  ['いちご', 'ichigo', ['strawberry', 'strawberry', 'A strawberry, in winter. The pool is showing off.', 2]],
  ['きのこ', 'kinoko', ['mushroom', 'mushroom', 'A mushroom. The word says: child of the tree.', 2]],
  ['おちゃ', 'ocha', ['tea', 'tea', 'A cup of hot tea. You both sit for a while.', 2]],

  // ── Outside
  ['なみ', 'nami', ['wave', 'wave', 'One wave. It tidies up.', 3]],
  ['にじ', 'niji', ['rainbow', 'rainbow', 'A rainbow, by night. It is a little grey, and proud.', 3], ['twooclock', "two o'clock", 'Somewhere a clock strikes two.', 3]],
  ['はなみ', 'hanami', ['hanami', 'looking at blossom', 'Everybody sits down under a tree that is not there. Somebody has brought tea.', 3]],
  ['もり', 'mori', ['forest', 'forest', 'A forest of water. Small waves nest in it.', 2]],
  ['そら', 'sora', ['sky', 'sky', 'The sky, upside down.', 3]],
  ['いけ', 'ike', ['pond', 'pond', 'A pond, in the pond.', 3]],
  ['さくら', 'sakura', ['cherry', 'cherry blossom', 'Cherry blossom, months too early. Nobody complains.', 2]],
  ['たけ', 'take', ['bamboo', 'bamboo', 'Bamboo. It grows while you watch.', 2]],
  ['たけのこ', 'takenoko', ['bambooshoot', 'bamboo shoot', 'A bamboo shoot. The word says: child of the bamboo.', 3]],
  ['たに', 'tani', ['valley', 'valley', 'A valley. The pool is now very deep. Step back.', 3]],
  ['みち', 'michi', ['road', 'road', 'A road. It goes on under the water.', 3]],
  ['よる', 'yoru', ['night', 'night', 'It gets dark for a moment.', 3]],
  ['あさ', 'asa', ['morning', 'morning', 'For a moment it is morning.', 3]],
  ['かげ', 'kage', ['shadow', 'shadow', 'Your shadow. It waves first.', 3]],
  ['ふるいけ', 'furuike', ['oldpond', 'old pond', 'An old pond. A frog jumps in. The sound of water.', 2]],

  ['あか', 'aka', ['red', 'red', 'Red. It borrows a little from your scarf.', 3]],
  ['あお', 'ao', ['blue', 'blue', 'Blue. It was blue already. Now it is sure.', 3]],
  ['くろ', 'kuro', ['black', 'black', 'Black. Who put out the moon?', 3]],

  // ── You
  ['きみ', 'kimi', ['you', 'you', 'You.', 3], ['yolk', 'egg yolk', 'An egg yolk, very round, very yellow.', 3]],
  ['あい', 'ai', ['indigo', 'indigo', 'Indigo, all the way down.', 3], ['ai-love', 'love', 'Look at the moon in the water, quickly.', 3]],
  ['あし', 'ashi', ['leg', 'leg, foot', 'Two fingers go for a walk.', 3], ['reed', 'reed', 'A reed. It bends, and says nothing.', 3]],
  ['て', 'te', ['hand', 'hand', 'A hand comes up and waves.', 1]],
  ['くち', 'kuchi', ['mouth', 'mouth', 'A mouth. It tells you a secret, but it is all bubbles.', 2]],
  ['ひと', 'hito', ['person', 'person', 'A person looks up at you. It is you.', 3]],
  ['かお', 'kao', ['face', 'face', 'Your own face. That is just how water works.', 3]],
  ['こえ', 'koe', ['voice', 'voice', 'Yes? says the pool.', 3]],
  ['うた', 'uta', ['song', 'song', 'The pool hums. It is not bad.', 3]],
  ['おと', 'oto', ['sound', 'sound', 'Plop.', 3]],
  ['ちから', 'chikara', ['strength', 'strength', 'The pool shows you its muscles. They are waves.', 3]],
  ['おんな', 'onna', ['woman', 'woman', 'A lady of the court, writing something down.', 3]],
  ['おとこ', 'otoko', ['man', 'man', 'A man, looking for his plough.', 3]],
  ['すき', 'suki', ['like', 'to like', 'The water turns pink and pretends to look at the moon.', 3]],

  // ── Words you knew before you came
  ['すし', 'sushi', ['sushi', 'sushi', 'Sushi. The sea bream looks away.', 2]],
  ['さむらい', 'samurai', ['samurai', 'samurai', 'A samurai. He asks the way. He is very lost.', 2]],
  ['きもの', 'kimono', ['kimono', 'kimono', 'A kimono. The word only means "thing to wear".', 2]],
  ['からて', 'karate', ['karate', 'karate', 'An empty hand. That is what the word says.', 3]],
  ['すもう', 'sumou', ['sumo', 'sumo', 'Two frogs in belts, pushing. It is over in four seconds.', 2]],
  ['ふとん', 'futon', ['futon', 'futon', 'A futon. The otter is asleep on it.', 3]],
  ['とうふ', 'toufu', ['tofu', 'tofu', 'A block of tofu. It trembles.', 3]],
  ['みそ', 'miso', ['miso', 'miso', 'The pool is soup now. Give it a minute.', 3]],
  ['わさび', 'wasabi', ['wasabi', 'wasabi', 'Your eyes water. So do the pool\'s.', 3]],
  ['つなみ', 'tsunami', ['tsunami', 'tsunami', 'The pool shakes its head. Not that one.', 3]],
  ['まんが', 'manga', ['manga', 'manga', 'A comic. It opens from the other side.', 3]],
  ['えもじ', 'emoji', ['emoji', 'emoji', 'A small yellow face. The word says: picture, character.', 2]],
  ['ぼんさい', 'bonsai', ['bonsai', 'bonsai', 'A tree the size of your hand, and older than you.', 2]],
  ['はいく', 'haiku', ['haiku', 'haiku', 'A pool, a question. The word goes in. Seventeen small rings.', 3]],
  ['からおけ', 'karaoke', ['karaoke', 'karaoke', 'The frogs already know this one.', 3]],
  ['かわいい', 'kawaii', ['cute', 'cute', 'The pool blushes.', 3]],
  ['ばか', 'baka', ['idiot', 'idiot', 'The pool splashes you.', 3]],
  ['おはよう', 'ohayou', ['goodmorning', 'good morning', 'The pool yawns.', 3]],
  ['おやすみ', 'oyasumi', ['goodnight', 'good night', 'The pool puts its lights out. Then it peeks.', 3]],
  ['ありがとう', 'arigatou', ['thanks', 'thank you', 'You are welcome, says the pool.', 3]],
  ['さようなら', 'sayounara', ['goodbye', 'goodbye', 'The pool waves. You are still here. It is awkward.', 3]],
  ['はい', 'hai', ['yes', 'yes', 'Yes, says the pool. Yes what?', 3]],
];

export const ECHO: readonly EchoWord[] = TABLE.map(([kana, romaji, ...rs]) => ({
  kana,
  romaji,
  results: rs.map(([id, meaning, appears, art, kanji, needsKanji]): EchoResult => {
    const r: EchoResult = { id, meaning, appears, art };
    if (kanji !== undefined) r.kanji = kanji;
    if (needsKanji) r.needsKanji = true;
    return r;
  }),
}));

const BY_KANA: ReadonlyMap<string, EchoWord> = new Map(ECHO.map((e) => [e.kana, e]));

export function echoWord(kana: string): EchoWord | undefined {
  return BY_KANA.get(kana);
}

/**
 * What rises? `kanji` is the stone laid beside the pool, if any. `times` is how often this word was already spelled.
 * A stone that does not fit the word is ignored, and says so: `stoneIgnored`.
 */
export function echo(kana: string, kanji?: string, times = 0): { result: EchoResult; stoneIgnored: boolean } | undefined {
  const e = BY_KANA.get(kana);
  if (!e) return undefined;
  if (kanji !== undefined) {
    const exact = e.results.find((r) => r.kanji === kanji);
    if (exact) return { result: exact, stoneIgnored: false };
  }
  const free = e.results.filter((r) => !r.needsKanji);
  const pick = free[times % free.length] ?? e.results[0];
  return pick ? { result: pick, stoneIgnored: kanji !== undefined } : undefined;
}

/** When the same thing rises from the same pool again. In turn. (はし keeps its own line: it says already that this has happened before.) */
export const ECHO_AGAIN: readonly string[] = [
  'The same word, the same thing. The pool is very strict about that.',
  'Again. The pool can do this all night.',
  'One more. Somebody is starting a collection.',
  'It was a good word the first time, too.',
];

/** When nothing in the dictionary matches. No word is ever called wrong: the pool is just being itself. */
export const ECHO_NOTHING: readonly string[] = [
  'The pool thinks about it. Nothing comes up.',
  'Bubbles.',
  'A small wave, like a shrug.',
  'The otter puts its head out, reads your word, and goes back down.',
  'Something moves far below, and decides against it.',
  'The frog repeats your word slowly. Then it asks another frog. No.',
  'Your word floats for a while. It is a good-looking word. The pool has never heard it.',
  'The pool asks you to say it again. You do. It still does not know.',
];

/** Did she miss by one sign? Returns the dictionary words that differ in exactly one place. For a kind hint: "almost, something moved". */
export function echoAlmost(kana: string): readonly EchoWord[] {
  const a = [...kana];
  return ECHO.filter((e) => {
    const b = [...e.kana];
    if (a.length === b.length) return a.filter((c, i) => c !== b[i]).length === 1;
    const [s, l] = a.length < b.length ? [a, b] : [b, a];
    if (l.length - s.length !== 1) return false;
    let i = 0;
    while (i < s.length && s[i] === l[i]) i++;
    return s.slice(i).join('') === l.slice(i + 1).join('');
  });
}

/** Which words can be spelled with these signs? With `reuse` every sign may be used as often as you like. For choosing a scene's tiles. */
export function echoSpellable(signs: readonly string[], reuse = false): readonly EchoWord[] {
  return ECHO.filter((e) => {
    const have = [...signs];
    for (const c of e.kana) {
      const i = have.indexOf(c);
      if (i < 0) return false;
      if (!reuse) have.splice(i, 1);
    }
    return true;
  });
}
