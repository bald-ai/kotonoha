# REVIEW-JA.md: the Japanese, read by somebody who did not write it

Japanese editor, 23 Dec, 08:15 to 08:50. **Contains the ending.** Read: LEDGER.md (all 1,120 strings), `src/lang` line by line, STORY, the four act designs, the on-screen Japanese in every scene that is being built.
*Done* = changed by me in this commit. *Mailed* = somebody else's file, they know. *Taste* = your decision, the game is right without it.

**Verdict.** The Japanese is good, and that is rare. No misspelling, no wrong reading, no wrong particle, no wrong counter in 1,120 strings. The sentences with two readings really have two. A Japanese reader smiles at the Letter, once at the coffee and once at the signature. What I found is almost all in the English *about* Japanese: stories told with more certainty than the scholars have, and a few small claims that a Japanese guest at the table would have corrected.

---

## 1. Findings, worst first

| # | Where | What was wrong | Exact replacement | |
|---|---|---|---|---|
| 1 | `a4s4.gift.ts` | **Her name can be cut in the middle on the last page.** The giver's page takes 12 signs and III-4 shows all of them; IV-4 keeps 8. Květoslava クヴィエトスラヴァ loses its last sign, Anna Karolína アンナ・カロリーナ becomes アンナ・カロリー | never cut: use the whole string, let the column shrink (`.slice(0, 8)` goes) | Mailed |
| 2 | 名, the sign of III-4 | "In the dark you cannot see each other, so you say your name" stood there as settled history. It is the explanation of the oldest dictionary (about the year 100). Shirakawa, whose dictionaries many Japanese own, rejects it: meat and a prayer vessel, a naming feast | `tradition`: *Evening and a mouth. The old books say: in the dark nobody can see you, so you say your name.* | Done |
| 3 | stone child, I-5 (stand-in), VISION | **A red bib on a small stone figure means, in Japan, a child that died** (Jizō). STORY §2 already forbids it; a stand-in model and VISION still had it | no bib, no hat; moss only | VISION done, a1s5 mailed |
| 4 | pool, `ECHO_NOTHING` | "It is a good-looking word. It just is not one." The pool knows 185 words. Whoever spells くすり (medicine) or ともだち (friend) would be told that real Japanese is not Japanese | *Your word floats for a while. It is a good-looking word. The pool has never heard it.* | Done |
| 5 | sentence engine, すき without a subject | いぬが すき gave "**I** like the dog", すき "I like it". Everywhere else an unnamed doer is "somebody"; and STORY rule 4 saves the first "I" of the game for the Letter | *Somebody likes the dog.* · *Somebody likes somebody.* · あなたが すき = *Somebody likes you.* (that one is a present) | Done |
| 6 | 閑, one of the settings of the gate | "No visitors today: peace and quiet" as history. The sign meant a barrier; "quiet" was borrowed from 間/閒, which sounded alike | `playful`: *Think of a beam across the gate: no visitors today. Peace and quiet.* + note *At first it only meant the beam. "Quiet" came later, from another word that sounded the same.* | Done |
| 7 | 名, note · タロ in the cast | "Taro, the most ordinary name in Japan". Not true today, and タロ is not 太郎 either: written like this it is a dog | *It also looks exactly like タ on top of ロ: Taro, a good name for a dog.* | Done |
| 8 | 夕 | "A thin moon, just risen: evening." A thin moon in the evening is about to *set*. A moon that rises in the evening is full | *The moon has just come out: evening.* + note *At first 月 and 夕 were one and the same drawing.* | Done |
| 9 | 風 | "when the wind turns, the insects wake". The old book says something else: 風動蟲生, insects are *born* | *There is an insect inside. The old books say: when the wind stirs, insects are born.* + note *Older still: wind was written with a phoenix, because the two words sounded alike.* | Done |
| 10 | 仙 | "never grew old". The old book: 老而不死, he *is* old, he does not die, and he moves into the mountains | *The old books say: somebody who grew old, moved into the mountains, and did not die.* | Done |
| 11 | 前 | foot in a boat, told as history. Others see a foot in a shoe | `tradition`: *The old books say: a foot in a boat. You move forward without taking a step.* | Done |
| 12 | 嵐 | "Mountain and wind: a storm" as history. In China the sign is mountain mist; "storm" is mostly its Japanese life. But the joke itself is 1,100 years old: 吹くからに秋の草木のしをるればむべ山風を嵐といふらむ (Kokinshū 249) | `tradition`: *Mountain and wind: a storm. A poet made this very joke more than a thousand years ago.* + note on the poem and the mist | Done |
| 13 | theatre, のる | "climb". のる is to get on and be carried; to climb is のぼる. Kachi's own line said "rides on" | *rides* (engine and act2.md) | Done |
| 14 | the Letter, が | tapping が in 月がきれい said "(the one who does it)". The moon does nothing | *(what is beautiful)* · 林が *(what changes)* · 森が *(what is there)* · あなたが *(who is dear)* | Done |
| 15 | ワタシハ ロボット。 (III-3) | ワタシ is "I", it is taught nowhere, and it comes before the Letter. A Japanese robot that gives its name would drop it anyway | **ロボット デス。** `robotto desu.` | Mailed (story, design3) |
| 16 | notebook | for a word with one kanji (花 雪 夜 今 読む …) the note was dropped, and in the *playful* ones the truth stands in the note | the kanji's note comes along (`lexicon.ts`, one line) | Done |
| 17 | ツリー | "Only ever a Christmas tree." Tokyo Skytree | *On its own it is always the Christmas one. All other trees are き.* | Done |
| 18 | ハート | "The one in your chest is こころ." That one is しんぞう; こころ is the one you feel with | *The shape on a card. The one you feel with is こころ.* | Done |
| 19 | 閉 | "on the buttons of every lift in Japan". Many have arrows or kana | *on lift buttons all over Japan* | Done |
| 20 | 四 | read よ(つ), and よん marked as a Chinese reading. The ferry counts よっつ; よん is Japanese (the Chinese one is シ) | よっ(つ), よん, both `kun` | Done |
| 21 | 秋, note | said the same as the story, with an "also" | *Why a cricket? Autumn is when it sings.* | Done |
| 22 | 榎, note | "stand on the milestones": they stood on the mounds beside them (一里塚) | *on the milestone mounds of the old highways* | Done |
| 23 | Bashō, いろは | "The most famous poem in Japan" · "uses every sign exactly once": ん is missing | *The best-known haiku there is* · note: ん *was not a sign of its own yet* | Done |
| 24 | `partStrokes('氷')` | gave the dot as the last stroke. It is the second: 亅 丶 フ ノ ㇏ | `undefined`, like 東. The ink engine has the right strokes from KanjiVG | Done |
| 25 | "I" in glosses before the Letter | ただいま "I am home", かみです "I am a kami", スキ "I like you", 言います "I will say it" | *Home again.* · *Kami. That is: …* · *to like* · *will say it…* | Done |
| 26 | VISION | "a real old winter trick" | *a real old trick, played by children over a brazier* | Done |

---

## 2. The Letter, line by line

**The text stays as it is.** Nothing in it is wrong, nothing is stiff enough to wince at, and it is tender without sugar, because the only big word stands between two remarks about the weather.

| Line | Verdict |
|---|---|
| **{name}へ** | Right in every case. The bare name is how you write to somebody you love; さん would push her away. Works after ー, ィ, ン, エ and with ・. へ is the same sign in both scripts, so nothing jars |
| **アナタへ** | Good, as a *stylised* line. The neutral spelling is あなたへ. In katakana it sounds like a voice, a stamp, an advertisement that means you. That is exactly how the lantern people have been calling her all evening, and her real name would stand in katakana too. Keep |
| 1 冬の夜に、この手紙を書く。 | Good opening: plain form, like the first line of a diary. *English:* the Japanese is in the present, the translation in the past. Closer, and still without "I": *A winter night. This letter is being written.* (taste) |
| 2 山は高い。川は大きい。 | Good. Fairy-tale plain |
| 3 でも、あなたは来ました。 | Correct, and it has the quiet of a legend. It is also the one line where a Japanese lover would have chosen another ending: **来てくれました**, "you came, *for me*". 来ました reports, 来てくれました thanks. It needs a word the game does not teach (くれました). If a place for it turns up, this is the best thing you can still do for the Letter. If not: a foreigner's plain 来ました is charming in its own way |
| 4 言葉は小さい葉。一つ、また一つ。 | Good. 小さな葉 would be a shade more lyrical, 小さい is what she knows. Real leaves are counted 一枚, but words are counted 一つ, and these leaves are words |
| 5 木が林に、林が森になる。 | The best line. Leaving out the first なる is elegant and quite normal |
| 6 今、あなたの中に森がある。 | Good. Stay in the plain form here, it is still the poem speaking |
| 7 月がきれいですね。 | The turn to です, felt at once. Everybody in Japan hears the second meaning |
| 8 この手紙を読む人は、あなたです。 | Correct, a little solemn, which suits the first line behind the fold. More fluent: この手紙を読むのは、あなたです。 (needs のは; taste, keep) |
| 9 だから、言います。 | Perfect |
| 10 あなたが大好きです。 | Perfect. あなたのことが… would be everyday speech; this is how it is written and sung |
| 11 さむいですね。コーヒーをのみましょう。 | Perfect, and funny in Japanese too. さむい and のみましょう in kana are right: soft, and no stiffness. All five drinks work |
| 12 メリークリスマス。 | 。 instead of ！ is the right volume |
| **{name}より** | The proper partner of へ |
| **あなたが好きな人より** | Clear, and truly double. Most readers see "from the one you love" first, grin at the cheek of it, and then see "from the one who loves you". Unambiguous versions, should he want one: あなたのことが好きな人より (the second), 大好きな人より is *not* one |

**Register.** Poem in the plain form (1, 2, 4, 5, 6), everything said to her face in です・ます (3, 7 to 11). School teachers forbid the mixture, poets live from it. Here it does something: the voice comes closer line by line.
**Page.** Vertical, right to left, 、。 upper right, small signs upper right, ー upright, line 8 broken after 、 with あなたです。 alone and lower, his name low on the last column: all as it should be (`a4s4.layout.ts`).
**来ました in kanji** is right for the reason given (あなたはきました can be heard as "you threw up").

---

## 3. All other strings

- **Double lines** (てがみが いる · あなたの てがみ？ · いいえ。てがみです。 · てがみは よみましたか。 · はしを ください · おおきい はしですね。): every one is natural in both readings.
- **Speakers.** Stone, river and lantern keep their scripts. チカ、ヨシ！, ダメ…, サムイ？ コーヒー、ノム？, はし？ ない！ sound like people. The three puzzles every Japanese child knows (はしわたるべからず, ここではきものを, にわにはにわ) are quoted correctly.
- **Romaji** follows its own rules everywhere (n', tchi, oo, wa/e/o).
- **Counters:** 二羽, 一つ, 二つ on the order slips, eggs with ひとつ: right.
- **Rude or unlucky:** nothing in the tiles, the pool, the lamp words or the names table. Two harmless echoes: クリストス？ on the arch (Chika's wrong lamp) is how Japanese spells *Christos*, which is almost too apt; カレル sounds like 枯れる, "to wither", which suits him.

**Suggestions, all taste**
1. **Laying chopsticks across a bowl like a bridge has a name, 渡し箸, and is bad manners.** So the whole はし joke has a third floor. A line for II-2 when she crosses: *At table it is rude to lay them across like a bridge. Nobody said anything about rivers.*
2. **小石 is also 恋し**, the old word for longing for somebody. Nobody needs to say it. It could be the name of his tune.
3. ねこが あなたを かく: in kana かく is also "to scratch". The cat may do both.
4. `gp.name`: *Her name* → *Her name, the way you call her*. On an envelope the surname is cold, and it makes twelve signs. (Adopted by the interface.)
5. `re.moon`: *Many people in Japan hear a shy "I love you" in this.* A little more exact than "is also a shy way to say".
6. **Lanterns drifting down a river at night are 灯籠流し, the farewell to the dead.** `afloat()` in the nature kit does exactly that. On boats, on strings, in hands: fine. A silent crowd of them on black water next to a love story: better not.
7. **Kimonos close left over right** as seen by the wearer (in the picture the collar forms a small y). The other way round is how the dead are dressed. For the kimono in the pool, the rack in II-4 and the samurai.

---

## 4. Every kanji story, checked

Main source: the [character database of the Chinese University of Hong Kong](https://humanum.arts.cuhk.edu.hk/Lexis/lexi-mf/search.php?word=%E5%90%8D) (add any sign after `word=`), which weighs the scholars against each other. Others are named. The notebook does not print the label, so the wording carries it.

**Confirmed as `history`:** 山 川 木 人 一 二 三 大 書 岩 日 月 火 水 明 炎 晶 杲 杳 林 森 休 本 田 力 男 女 子 好 畑 門 口 耳 手 間 開 閂 閉 閃 閊 土 上 下 紙 雨 雲 雫 朝 来 庭 羽 鳥 鳴 光 中 小 目 足 心 見 兄 夕 春 夏 秋 冬 氷 椛 高 低 天 峠 旦 凩 凪 凧 箸 葉 思 四.

| Sign | What the sources add |
|---|---|
| 四 | four counting rods first; the later shape is a borrowed sign, probably one for "breath" |
| 明 | sun beside moon is either daybreak or two lights at once; the form with the window is moonlight in a room |
| 休 | person and tree, resting in the shade. No serious rival |
| 力 | a digging tool. The muscle of the older books is called a mistake |
| 好 | three readings exist (a beautiful woman, mother and child, man and woman). Mother and child is preferred: in the oldest forms the 子 is small. Keep |
| 間 | light through the crack of a gate; the older form 閒 has the moon |
| 閃 | somebody peeping out of a gateway |
| 閉 | wood that holds the gate shut |
| 朝 | sun in the grass, the last of the moon still up. (Later the sign meant the tide) |
| 来 | a stalk of wheat, borrowed and never given back |
| 兄 | an open mouth, because the eldest gave the orders. That is really what the reference says |
| 夏 | a person under the sun. The dancer theory is mentioned and doubted |
| 秋 | a cricket, because you hear it in autumn; grain came later |
| 冬 | the two knotted ends of a cord: the end. Two other ideas are weaker |
| 雫 | listed as made in Japan ([Wiktionary](https://en.wiktionary.com/wiki/%E9%9B%AB)); it also turns up in China, so the game does not claim it |
| 岩 | mountain and stone, a short form from the Han period for 巖 ([Wiktionary](https://en.wiktionary.org/wiki/%E5%B2%A9)) |
| 畑 閊 椛 凩 凪 凧 峠 | made in Japan: [畑](https://serai.jp/hobby/1243160) · [閊](https://precious.jp/articles/-/42118) · [椛](https://en.wiktionary.com/wiki/%E6%A4%9B) · [凩](https://en.wiktionary.com/wiki/%E5%87%A9) · [凪](https://en.wiktionary.com/wiki/%E5%87%AA) · [凧](https://kotobank.jp/word/%e5%87%a7) · [峠](https://en.wikipedia.org/wiki/Kokuji) |

**Changed**

| Sign | Now | Why, and where it says so |
|---|---|---|
| 名 | tradition | Shuowen: 冥不相見,故以口自名. Repeated by most, but [字通](https://kotobank.jp/word/%E5%90%8D-586865) rejects it |
| 前 | tradition | Shuowen: 不行而進. The Hong Kong database prefers a shoe, [Wiktionary](https://en.wiktionary.org/wiki/%E5%89%8D) gives both |
| 閑 | playful | Shuowen: a barrier. "Quiet" by way of 間: [字通](https://kotobank.jp/word/%E9%96%91-469027) |
| 嵐 | tradition | 説文新附: 葻 lends the sound. Meaning in China and in Japan: [kotobank](https://kotobank.jp/word/%E5%B5%90-27744). The poem: [Serai](https://serai.jp/hobby/1246574) |
| 風, 仙 | wording | Shuowen 風動蟲生 · Shiming 老而不死曰仙,仙,遷也,遷入山也 ([zdic](https://www.zdic.net/hant/%E4%BB%99)) |

**`tradition` is right for** 石 (the reference sees a stone chime), 東 (a sack; "sun in the tree" is called incorrect there), 島 (鳥 only lends its sound), 橋 (喬 is just "high"), 椿 榎 楸 柊 (榎 for the shade in summer, and the mounds: [Weblio](https://www.weblio.jp/content/%E6%A6%8E)).
**`playful` is right for** 問 聞 花 雷 雪 星 灯 犬 金 売 言 読 夜 今. Their notes tell the truth.

---

## 5. Claims about Japan

| Claim | Checked | In the game |
|---|---|---|
| あぶり出し, writing in mandarin juice | Real. Known since about the Edo period for play and fortune slips; children did it over a brazier ([Weblio](https://www.weblio.jp/content/%E7%82%99%E3%82%8A%E5%87%BA%E3%81%97)); the [Post Office](https://www.pfc.post.japanpost.jp/web/doc/2013_12_01.pdf) suggests it for cards. I found no season word and no source for a *winter* custom | right: no line says winter |
| 月がきれいですね | The story that Sōseki translated "I love you" like this has no source and looks like a legend of the 1970s with older cousins ([Bungei Shunjū](https://bunshun.jp/bungeishunju/articles/h8108)). That people *know* the line as a shy confession is true | right: only the use is mentioned, never Sōseki |
| Ikkyū's bridge | A tale told since the Edo period about the boy Ikkyū, not biography ([nippon.com](https://www.nippon.com/ja/japan-topics/b07211/)) | right: "tale" |
| 雪月花 | Bai Juyi to a friend, 雪月花時最憶君; loved in Japan since the Pillow Book ([JAANUS](https://projects.mcah.columbia.edu/jaanus/record/setsugekka)) | right, unexplained |
| Kokinshū preface, 言の葉 | 人の心を種として、万の言の葉とぞなれりける, 905 | right |
| robot | Karel Čapek, *R.U.R.*, 1920; the word was his brother Josef's idea | right, both named |
| たまや かぎや · 指差喚呼 · 女手 · seven gods in a grain of rice · fox and コンコン · the red thread ("they say") | common knowledge in Japan, worded as such | right |
| writing on leaves | No line claims that people wrote on leaves; 言の葉 is only the picture. (It would even be true: the 多羅葉 tree, "the postcard tree") | nothing to do |
| Taro | the sled dogs Taro and Jiro, left in Antarctica in 1958, found alive in January 1959 ([Wikipedia](https://en.wikipedia.org/wiki/Taro_and_Jiro)) | now behind the dog's name |
| red bibs | [Jizō and lost children](https://www.wasshoimagazine.org/blog/curiosities-of-the-japanese-culture/jizo) | see finding 3 |
| drifting lanterns | [a prayer for the dead](https://matcha-jp.com/jp/2484) | see suggestion 6 |
| 渡し箸 | [on the list of bad chopstick manners](https://www.nippon.com/ja/guide-to-japan/gu020010/) | see suggestion 1 |

---

## 6. Stroke order and shapes

I drew 168 signs from the game's own stroke data (75 kanji, 93 kana) with numbered strokes and compared them with the school order.
**All right.** That includes the ones people get wrong: 上 upright first · 田 upright before level · 耳 right side last · 書 long upright last · 氷 dot second · 来 · 母 dots before the bar · 庭 廷 before its sweep · や small dot second · も hook first · せ right side second · ヲ two bars, then the sweep · ネ · ホ · シ and ン rising, ツ and ソ falling.
**Shapes are Japanese,** not Chinese: 雪 middle bar does not stick out · 冬 two dots the same way · 今 with a level stroke · 花 葉 three strokes on top · 言 · 箸 with its dot (the official form since 2010, 15 strokes).

---

## 7. What I am not sure of

- 耳: right side last is KanjiVG's order and the one I know from school books. I could not open the Ministry's handbook of 1958 to point at the page.
- Whether anybody ever called aburidashi a *winter* pastime in print. Mandarins and braziers say yes, the sources say nothing. Leave it unsaid.
- The rules for names outside the table are guesses: an initial ("Kateřina M.") becomes ム, *Ching* becomes キング. The giver's page shows the result and lets him correct it. That is enough, if he reads it.
- The notebook page with the kanji's note under the story (finding 16): the longest pair is 140 characters, shorter than what 東 already has, but I have not seen a picture of it. Interface has been asked to look once.
- Signs in scenes that are not built yet. `node tools/lang-list.mjs --check` finds new Japanese; somebody has to look at it.
