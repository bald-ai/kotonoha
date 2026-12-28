/**
 * Things people say, and things written on signs. Ready to use, natural, and safe for the character who says them.
 * Speech of the River Folk is shown as romaji in the world and as hiragana when she can read it.
 * Lantern Folk talk in the English that Japan has made its own: ハロー, サンキュー, ナイス. All of these are really used.
 */
export type Speaker = 'river' | 'lantern' | 'anyone' | 'sign';

export interface Phrase {
  id: string;
  /** as written. Kanji only on `sign` entries that were made together, long ago */
  text: string;
  /** as heard */
  romaji: string;
  meaning: string;
  who: Speaker;
  note?: string;
}

type Row = readonly [id: string, text: string, romaji: string, meaning: string, note?: string];

const RIVER: readonly Row[] = [
  ['ooi', 'おーい！', 'ooi!', 'Hey, over here!'],
  ['kotchi', 'こっち！', 'kotchi!', 'This way!'],
  ['atchi', 'あっち！', 'atchi!', 'Over there!'],
  ['douzo', 'どうぞ。', 'douzo.', 'Here you are. / After you.'],
  ['arigatou', 'ありがとう。', 'arigatou.', 'Thank you.'],
  ['douitashimashite', 'どういたしまして。', 'douitashimashite.', 'You are welcome.'],
  ['konbanwa', 'こんばんは。', 'konbanwa.', 'Good evening.', 'The last sign is は, heard "wa".'],
  ['ohayou', 'おはよう。', 'ohayou.', 'Good morning.'],
  ['oyasumi', 'おやすみ。', 'oyasumi.', 'Good night.'],
  ['matane', 'またね！', 'mata ne!', 'See you! ("Again!")'],
  ['itterasshai', 'いってらっしゃい！', 'itterasshai!', 'Off you go, and come back safe!', 'Said to everyone who leaves the house. Going implies coming back.'],
  ['okaeri', 'おかえり。', 'okaeri.', 'Welcome back.'],
  ['tadaima', 'ただいま。', 'tadaima.', 'Home again. (Said at the door.)'],
  ['dare', 'だれ？', 'dare?', 'Who?'],
  ['nani', 'なに？', 'nani?', 'What?'],
  ['doko', 'どこ？', 'doko?', 'Where?'],
  ['kore', 'これ？', 'kore?', 'This one?'],
  ['korewanani', 'これは なに？', 'kore wa nani?', 'What is this?'],
  ['are', 'あれ？', 'are?', 'Huh?'],
  ['waa', 'わあ！', 'waa!', 'Wow!'],
  ['dame', 'だめ！', 'dame!', 'No! Not like that!'],
  ['iiyo', 'いいよ。', 'ii yo.', 'All right.'],
  ['yatta', 'やった！', 'yatta!', 'Hooray!'],
  ['sugoi', 'すごい！', 'sugoi!', 'Amazing!'],
  ['kirei', 'きれい！', 'kirei!', 'How beautiful!'],
  ['oishii', 'おいしい！', 'oishii!', 'Delicious!'],
  ['samui', 'さむい…', 'samui…', 'So cold…'],
  ['nemui', 'ねむい…', 'nemui…', 'So sleepy…'],
  ['matte', 'まって！', 'matte!', 'Wait!'],
  ['mouikkai', 'もう いっかい！', 'mou ikkai!', 'One more time!'],
  ['ganbatte', 'がんばって！', 'ganbatte!', 'You can do it!'],
  ['gomenne', 'ごめんね。', 'gomen ne.', 'Sorry.'],
  ['yoisho', 'よいしょ。', 'yoisho.', 'Heave-ho. (Said when lifting anything, including yourself.)'],
  ['yukida', 'ゆきだ！', 'yuki da!', 'Snow!'],
  ['ameda', 'あめだ！', 'ame da!', 'Rain! (Or sweets.)'],
  ['tegamigairu', 'てがみが いる！', 'tegami ga iru!', 'Tegami is here!', 'SPOILER for translators of the code only: also "a letter is needed". Never explain it.'],
  ['hajimarihajimari', 'はじまり はじまり！', 'hajimari hajimari!', 'The show begins!', 'What the kamishibai man calls out before the first picture.'],
  ['oshimai', 'おしまい。', 'oshimai.', 'The end.', 'What the kamishibai man says after the last picture.'],
  ['nakayoshi', 'なかよし。', 'nakayoshi.', 'Good friends.'],
];

const LANTERN: readonly Row[] = [
  ['haroo', 'ハロー！', 'haroo!', 'Hello!'],
  ['sankyuu', 'サンキュー！', 'sankyuu!', 'Thank you!'],
  ['ookee', 'オーケー！', 'ookee!', 'OK!'],
  ['baibai', 'バイバイ！', 'baibai!', 'Bye-bye!'],
  ['iesu', 'イエス！', 'iesu!', 'Yes!'],
  ['noo', 'ノー！', 'noo!', 'No!'],
  ['naisu', 'ナイス！', 'naisu!', 'Nice!'],
  ['goo', 'ゴー！', 'goo!', 'Go!'],
  ['rakkii', 'ラッキー！', 'rakkii!', 'Lucky!'],
  ['happii', 'ハッピー！', 'happii!', 'Happy!'],
  ['faito', 'ファイト！', 'faito!', 'Fight! (It means: you can do it.)', 'Nobody has to hit anybody.'],
  ['merikuri', 'メリークリスマス！', 'merii kurisumasu!', 'Merry Christmas!'],
  ['teeburu', 'テーブル フォー ツー？', 'teeburu foo tsuu?', 'Table for two?'],
  ['sutaffuonrii', 'スタッフ オンリー', 'sutaffu onrii', 'Staff only.', 'On doors in Japan, just like this.'],
];

const SIGNS: readonly Row[] = [
  ['konohashi', 'この はし わたるべからず', 'kono hashi wataru bekarazu', 'Do not cross this bridge. Or: do not cross on the EDGE.', 'The sign from the best-known tale of the boy monk Ikkyū, as everyone in Japan quotes it. He walked across the middle. Old, stiff Japanese, right for an old sign.'],
  ['hashiwataruna', 'この はし わたるな', 'kono hashi wataru na', 'Do not cross this bridge. (Or edge.)', 'The same in everyday Japanese. Use this one if the frog wrote it himself.'],
  ['youkoso', 'ようこそ', 'youkoso', 'Welcome.', 'On an inn, a station, a town gate. A family house would not say it.'],
  ['st.kawa', '川 かわ カワ', 'kawa', 'River Station', 'Station signs from the time before the quarrel: one name, three hands.'],
  ['st.tsuki', '月 つき ツキ', 'tsuki', 'Moon Station'],
  ['st.yama', '山 やま ヤマ', 'yama', 'Mountain Station'],
  ['furuike', 'ふるいけや かわず とびこむ みずの おと', 'furuike ya kawazu tobikomu mizu no oto', 'An old pond. A frog jumps in. The sound of water.', 'Matsuo Bashō, 1686. The best-known haiku there is. A stone beside the pools may carry it.'],
  ['iroha', 'いろはにほへと ちりぬるを わかよたれそ つねならむ うゐのおくやま けふこえて あさきゆめみし ゑひもせす', 'iro wa nioedo chirinuru o waga yo tare zo tsune naramu ui no okuyama kyou koete asaki yume miji ei mo sezu', 'A thousand-year-old poem that uses every sign exactly once.', 'If a band of kana is needed as ornament, use this, never random signs. Old spelling: は and へ are heard differently, and ゐ ゑ are no longer used. ん is missing: it was not a sign of its own yet.'],
];

const make = (rows: readonly Row[], who: Speaker): Phrase[] =>
  rows.map(([id, text, romaji, meaning, note]) => (note === undefined ? { id, text, romaji, meaning, who } : { id, text, romaji, meaning, who, note }));

export const PHRASES: readonly Phrase[] = [...make(RIVER, 'river'), ...make(LANTERN, 'lantern'), ...make(SIGNS, 'sign')];

const BY_ID: ReadonlyMap<string, Phrase> = new Map(PHRASES.map((p) => [p.id, p]));

export function say(id: string): Phrase {
  const p = BY_ID.get(id);
  if (!p) throw new Error(`lang: no phrase "${id}"`);
  return p;
}

/**
 * Sound words. Japanese has thousands, and katakana is where they live. `twice` words can also be cut in half for a single
 * beat of the same thing: ドキドキ a beating heart, ドキッ one jump of it.
 */
export interface SoundWord {
  kata: string;
  romaji: string;
  /** what you hear, see or feel */
  meaning: string;
  /** the single, sudden version, when there is one */
  once?: string;
  note?: string;
}

export const SOUNDS: readonly SoundWord[] = [
  { kata: 'ピカピカ', romaji: 'pikapika', meaning: 'shining, sparkling clean', once: 'ピカッ' },
  { kata: 'キラキラ', romaji: 'kirakira', meaning: 'glittering, like stars', once: 'キラッ' },
  { kata: 'グルグル', romaji: 'guruguru', meaning: 'turning round and round', once: 'グルッ' },
  { kata: 'ゴロゴロ', romaji: 'gorogoro', meaning: 'something heavy rolling', once: 'ゴロッ', note: 'Also thunder, a purring cat, and lying about all Sunday.' },
  { kata: 'ドキドキ', romaji: 'dokidoki', meaning: 'a heart beating fast', once: 'ドキッ', note: 'From fear or from love. The word does not say which.' },
  { kata: 'ガタガタ', romaji: 'gatagata', meaning: 'rattling, shaking', once: 'ガタッ' },
  { kata: 'ギシギシ', romaji: 'gishigishi', meaning: 'creaking' },
  { kata: 'パチパチ', romaji: 'pachipachi', meaning: 'crackling fire, or clapping hands', once: 'パチッ' },
  { kata: 'コンコン', romaji: 'konkon', meaning: 'knock, knock', once: 'コン', note: 'Also exactly what a fox says in Japanese. And a small cough.' },
  { kata: 'ワンワン', romaji: 'wanwan', meaning: 'woof', once: 'ワンッ' },
  { kata: 'ニャー', romaji: 'nyaa', meaning: 'meow' },
  { kata: 'ケロケロ', romaji: 'kerokero', meaning: 'ribbit', once: 'ケロ' },
  { kata: 'コケコッコー', romaji: 'kokekokkoo', meaning: 'cock-a-doodle-doo' },
  { kata: 'ザーザー', romaji: 'zaazaa', meaning: 'pouring rain' },
  { kata: 'フワフワ', romaji: 'fuwafuwa', meaning: 'soft and light, like snow or a cloud', once: 'フワッ' },
  { kata: 'ピンポン', romaji: 'pinpon', meaning: 'a doorbell. Also: yes, that is it' },
  { kata: 'ブッブー', romaji: 'bubbuu', meaning: 'a buzzer. Also: no' },
  { kata: 'ポン', romaji: 'pon', meaning: 'pop' },
  { kata: 'シンシン', romaji: 'shinshin', meaning: 'snow falling, deep and quiet', note: 'You hear it best when there is nothing to hear.' },
  { kata: 'ドカン', romaji: 'dokan', meaning: 'boom' },
  { kata: 'グーグー', romaji: 'guuguu', meaning: 'snoring', once: 'グー', note: 'An empty stomach says the same.' },
  { kata: 'チョキン', romaji: 'chokin', meaning: 'snip' },
  { kata: 'ポッポー', romaji: 'poppoo', meaning: 'a steam engine, whistling', note: 'Small children call the whole train that.' },
  { kata: 'ポンポコ', romaji: 'ponpoko', meaning: 'a tanuki, drumming on his belly on a moonlit night' },
  { kata: 'シーン', romaji: 'shiin', meaning: 'the sound of complete silence', note: 'Japanese has a sound for that.' },
];
