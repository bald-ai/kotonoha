# REVIEW-JA-3.md: the Japanese of the long way round

Third reading, 24 Dec: the design from 19:17 to 19:40, the scenes of a1d, a2d and a3d as they were being written until 20:15. a2e, a3c and a4d have no scenes yet: read as designs only. **Contains the ending in one place (§6).** Read: `EXPANSION.md` whole, `src/lang` as far as the new places touch it, every Japanese string in the trees of a1d (4526f78), a2d (be09846) and a3d (753eb03), the signs of the forks. No pictures and no running game: that comes when the places stand. The first nineteen places are not touched (`REVIEW-JA-2.md`).

*Done* = corrected in EXPANSION.md and on record in `src/lang`. *Told* = the builder has it by mail. *Open* = somebody has to decide. *Taste* = right without it.

**Verdict.** The puns that carry the six places all work for a Japanese reader, most of them very well: three of them (た·ぬき, one stroke more, しりとり) are games every Japanese has played as a child. No kanji, counter or verb form was wrong. What had to be changed is small in number: one sentence pattern in the tea house that is not Japanese, one verb spelling that nobody can read for certain, one note that was spelled in two ways, one romaji that is an English toilet word, one wish that would be read as *fire*. New and useful for the builders: everything they can put together at run time now comes out of checked tables, with tests.

---

## 1. Do the puns work?

| Place | Pun | For a Japanese reader | |
|---|---|---|---|
| a2d | たぬき = た抜き, *without た* | The best-known secret writing of Japanese children: a tanuki drawn under the note. Read at once | works |
| a2d | かたさの たなか → かさの なか · たはしの うたえ → はしの うえ · いたし → いし | all three read at once. たなか looks like Mr Tanaka, うたえ is "sing!", いたし is half of a very polite phrase: free smiles | works |
| a2d | たけ − た = け, fur · ほたる − た = ほる, dig · た + から = たから · みつけ + た = みつけた | the best four of the place. The third turns the rule round, the fourth makes the た mean something: *it has happened* | works |
| a1d | 二→三 · 日→目, 田 · 大→天, 太, 犬 · 人→大 · 木→本 · 水→氷 | "One stroke more, what is it?" is a school riddle. All are right, stroke order too (in 田 the upright comes third, the dot of 氷 second). Others a Japanese would try: 十, 旦, 夫, 末, 未; no hollow is missing | works |
| a1d | 大 in fire on a hill becomes 犬 | everybody in Kyoto knows the idea. It will be the picture Japanese friends ask about | works |
| a3d | しりとり with ー and ン, small signs | in the train no joint needs a house rule. In the toy such words are left out (§3) | works |
| a3d | ストップ − ス = トップ · プリン + ス = プリンス, + ト = プリント | right. スップ is nothing, as it should be. プリント is also any sheet of paper handed out at school | works |
| a3d | ン comes last, so the engine has to push · ンジャメナ | ンジャメナ is the usual spelling and famous among people who play しりとり | works |
| a3c | 枚 本 羽 杯 匹 人 as tools | this is how a Japanese feels about them. いっぱい is also *full*, ひとり also *alone*, ふたり also *the two of us*: all three are used | works |
| a4d | ます ません ました ましょう | one tail, one behaviour of the world: clean, and true. のみました where one wants のみましょう: the best joke about grammar in the game | works, with changes 1 to 3 |
| a2e | 雨 as lid: 雲 雪 雫 雷 電 | true for the writing. 電 needs a loose hook | works |
| a2e | てんき → でんき | every child's first pair with two drops | works |
| a2e | ごろごろ: thunder, cat, (III-3) rolling | everyday Japanese for all three | works |
| a2e | こわい → かわいい | the classic mix-up of beginners | works |

---

## 2. What was changed, worst first

| # | Place | Was | Is | Why | |
|---|---|---|---|---|---|
| 1 | a4d, toy | たぬきが … ましょう (every guest × every tail) | かえると うたいましょう。 · いっしょに のみましょう。 · みんなで のみましょう。 | ましょう is *let us*. "The frog let us sing" is not a sentence. と, *together with*, is known from II-3, and one little sign that changes by itself is a joke the wheel can play | Done, `flag()` |
| 2 | a4d | 開き + ます | 開け + ます (あけます) | 開きます is two words in one spelling, あきます and ひらきます. No Japanese can tell which without small signs, and *the frog opens* (あきます) would mean that the frog itself comes apart. 開けます has one reading, the one in her book. The kettle now pushes the shutters up: P1 changed by one sentence | Done |
| 3 | a4d, toy | おち *clink* | おとし *clink* | かえるが おちます: the frog falls. It is the spoon that falls: おとします | Done |
| 4 | a3d | whistle ポーッ！, on the screen *poo!* | ポッポー！, *poppoo!* | what children in Japan say for a steam engine. And *poo* next to a car with a toilet | Done, also in the scene |
| 5 | a2d, note 2 | two spellings: たはしの うたえ, はたしの うえた | たはしの うたえ | the second one gives うえ only if one takes the last た too, and はたし is a word (*what will come of it*) that leads astray | Done, told |
| 6 | a2e, dome | the washing wishes ひ | はれ | ひ alone is read as *fire* first, not a good wish for washing. はれ, *clear sky*, is what one wishes for | Done |
| 7 | a4d | かまが or やかんが | やかんが | かま is also a sickle, and too near to an ugly word. やかん is the kettle that whistles | Done |
| 8 | a2d, toy | names on wrong things, freely | only through `mayWear()` | かめ on a jar is right (甕), so is しろ (*white*) on nearly everything here, なし (*nothing*) on an empty box | Done, told |
| 9 | a2d, toy | ふた, たこ, たまご among the things | not in the list | they have a た of their own | Done |
| 10 | a3d, `loanwords.ts` | "Every child in Japan who has ever lost … knows this city" | "In Japan this city is famous for one thing …" | more than we know | Done, also in a3d's tree |
| 11 | a2e | こわい → かわいい "one letter's play apart" | one sound changed, one breath longer | ko-wa-i, ka-wa-i-i: two differences | Done |
| 12 | a2e | 電: story only a memory trick | history: rain, and under it an old drawing of a flash | the lower part is 申, lightning. The plug stays play, and says so | Done |
| 13 | a3c | rabbits "for hundreds of years; one explanation is the ears" | "for so long that nobody is sure why" | the reason is open, and 匹 is just as common today (JapanKnowledge, 数え方のナゾ 2) | Done |
| 14 | fork | goal.fork "Both signs can be read" | "Two ways, and a sign on each. One of them is easy." | 竹 車 茶 are new to her | Told |

## 3. What was added

| Place | What | Why |
|---|---|---|
| a2d | たぬき！ from the frogs, へい、たぬき いっちょう！ from the crab | たぬき is a bowl of noodles as well, the sister of きつね. A Japanese waits for this joke from the first flag on |
| a2d | からた: からだ？ かるた？ | now the frogs can really argue |
| a2d | ぽんぽこ ぽん | the word for the belly drum. Tanuki drumming in the moonlight are a children's song that everybody knows (its tune is not quoted) |
| a2d | counting ひとつ to とお stands for lamps | seconds would be いち、に、さん |
| a2d | `HIDEOUTS`: 48 things, 96 disguises, 40 with wrong drops, places to hide | read one by one: none rude, none true by accident. Some are jokes: ねたこ, *the child that has gone to sleep*, on the cat; とけたい, *it would like to melt*, on the clock; たなべ, つぼた, くりた are family names |
| a3c | `COUNTERS`, `LOST_THINGS`: 40 things with all their right answers | a butterfly is 一匹 and 一頭, like an elephant: true, and exactly the kind of joke this room lives on. No hats, balls, eggs, bags, teddy bears, mittens: counted in other ways |
| a3d | `shiritori.ts` | only words nobody can argue about; one card fits, two surely do not |
| a4d | `till.ts` | 16 front halves, 4 tails, 24 guests: every flag is a sentence, with reading and English. A test makes all of them |
| all | 53 lines, 42 words, 11 kanji with story, strokes, blind shapes | on record: `lines.ts` `words.ts` `kanji.ts` |

True small things for the notebook, if a builder has room: つきみ, a bowl with a raw egg, *looking at the moon* (a2d) · たぬき as たね·ぬき, *without the filling*: one story about the name of the dish (a2d) · おちません is also *you will not fail*, and pupils in Japan visit rocks that hang and do not fall (a4d) · *cha* and *tea* are one old word on two roads (a4d) · the kettle that is a tanuki is an old tale, ぶんぶく ちゃがま (a2d, a4d).

---

## 4. Checked and right

Readings and sound changes: いちまい いっぽん いちわ いっぱい いっぴき ひとり ふたり いちだい いっさつ いっそく いっとう, two and three of each; さんわ (さんば is also said) · long vowels とうろう ふくろう シンコウ (ウ, not ー: a Japanese word) · small っ みつかった まいった いっちょう · まあだだよ with two あ · とお with お.
Tone: crab へい、おまち！ (a cook) · まいった！ (*you win*, good-natured) · スミマセン。 (Beru: short, stiff, sorry) · シュッパツ、シンコウ！ (called when the starting signal shows *go*: exactly what the picture shows) · もう いいよ in both meanings, if it is said softly.
Customs: ねぎ ぬき and たまご ぬき when ordering · きつね without a fox · てるてるぼうず upside down for rain · おへそ and the thunder · きつねの よめいり · mushrooms and thunder · no fourth floor in many hotels · Usui Pass · flag 氷 at a summer tea house.
Signs on the forks: 山 犬 · にわ 竹 · ゆき 雨 · 人 本 · 庭 車 · 上 茶.
Stories of the new kanji, as printed: history 竹 車 電 傘 冊 杯 頭 · tradition 枚 匹 · playful 台 茶 (太 is written by the builder of a1d and read).

## 5. Open, and taste

| | Where | What | For |
|---|---|---|---|
| Open | a1d, a2d, a3d | a last look at the pictures (upright signs, furigana, what stands in the frame) when the places are finished; new Japanese in `docs/design/<place>-ja.md` | language lead |
| Open | a2e | the hook of 電 as a loose thing needs a drawing of its own (`TAIL`, one line in the scene) | whoever builds a2e |
| Taste | a1d | 大 burning on a hill: in Kyoto that night in August sends the dead home. Ours is *his* fire, in autumn, and turns into a dog. Nobody will mind; but no line may joke about the real one | lead |
| Taste | a2d | in the toy, animals like ねこ and いぬ make no page in her book: they are in the pool's list, not in `words.ts`. Adding them would also show them in the book of II-2 and II-3 | lead |
| Taste | a1d, fork | the sign 犬 on the signpost gives away what the big thing in the quarry is going to be. 一, *one line*, would keep the secret and is the title | design, fork |
| Taste | a3c, fork | 本 on a signpost looks like a bookshop. 傘 would show what one finds there; but she cannot read it | design |
| Taste | a1d | a present for whoever comes back: 一 with the line standing through it = 十, ten stones down the brook | a1d |

**Second look, 20:15.** What the builders wrote by themselves is right, and two of it are jokes a Japanese would make: in a2d い taken out of いし leaves し, *shh*, and everything falls silent; め taken out of かめ leaves か, *a mosquito*, and it buzzes. The ten lamps are counted with the first sounds ひふみよいむなやこと, as old people do. In a3d Beru's crossed-out attempts ンア ンキ ンム ンロ are no words, and none is rude. 太, the seven loanwords, the whistle and the list are in, as asked.
Answered on the side (`docs/design/ten-weakest.md`): き beside floating logs is right · 来月 (らいげつ, *next month*) needs 月 on the right of 来; on the left it says *moon, come* · nobody pours for himself: true, with tea a kindness.

## 6. The secret

No new place says てがみ, テガミ, 手 or 紙. 一人 and 二人 stand near the last picture of the game (two cups) and give nothing away. 来ました, のみましょう and 言います are three words of the Letter; the tea house uses the first two in the Letter's own sense, which is right. 大 and 好 never stand side by side (a4d: 好 alone, on a stamp).

## 7. Sources

Counters: JapanKnowledge, 数え方のナゾ (rabbits 2, butterflies 10) · the names of the noodles: hugkum.sho.jp/468601 · house rules of しりとり: dic.pixiv.net · the rock that does not fall: Tsuriishi Shrine, mlit.go.jp/tagengo-db/en/R1-02089 · the fires of Kyoto: ja.kyoto.travel (okuribi) · strokes: KanjiVG. The rest is what an educated reader knows.

---

## 8. Signature for the stage of 24 December (everything new or changed since 6353998)

Read on 24 December from 21:26 on. **Signed by: the language lead (jareview3). An AI that reads Japanese well, not a native speaker**; so is the second reader. If a Japanese friend can look at the game before it is given, that is worth more than both of us.
Compared: `git diff 6353998..main` (src, STORY, docs/acts, docs/design), and what lies ready in the trees feel, finish1, a3s4-next, a4s2, a3d, a1d, a2d, a3c, a4d, lights, fork.
*ok* = right as it was · *corrected* = by me · *told* = the owner has the correction by mail · *mine* = I wrote it, so I do not sign it: `REVIEW-JA-3-second.md` does.

### What had to be corrected
| # | Place | Was | Is | Why | State |
|---|---|---|---|---|---|
| 1 | III-4, stalls (a3s4-next) | for some names the mixed-up signs read シャブ, パンツ, トマラ, マラィン, デブート, カスー, フン, バカナ, ハメ, and Karel reads them aloud | such mixtures are never dealt, and he does not read them | coarse words or insults. Tried on all 1,566 names in the table: Sarah, Lisa, Simona, Adam and others had one, now none has | corrected by the owner (db4f91c): the patch is in, and Karel reads only what is decent |
| 2 | prints, title slip | コ ー ヒ ー from top to bottom with the bars lying | the bars stand | upright writing. She learns the sign from this slip | corrected (`print/engine.ts`), looked at |
| 3 | mountain page, {name}の山 | ャ ュ ョ ッ in the middle of their cell | in the upper right | upright writing | corrected (`mountain/page.ts`), read in the code, not looked at |
| 4 | II-F, the boats call for a sign (finish1) | 羽: わ！ | はね！ | わ only counts birds; a wing is はね. And nobody can call for 晶 杲 杳 仙 閑: they have a sound, but are no words | corrected by the owner (e21d6d7) |
| 5 | a3d, Beru's list | … ホテル ボタン … | … ボタン ホテル … | dictionary order; found by the second reader, overlooked by me | corrected by the owner (32df4dd) |

### Forks, mountain page, cover, words along the way
| String | Read | Means | Place | |
|---|---|---|---|---|
| 山 · 一 | yama · ichi | mountain · one, a line | fork I | ok |
| にわ · 竹 | niwa · take | garden · bamboo | fork II | ok |
| ゆき · 雨 | yuki · ame | snow · rain | fork II/III | ok |
| 人 · 本 | hito · hon | people · book | fork III | ok |
| 庭 · 車 | niwa · kuruma | garden · cart | fork III/IV | ok |
| 上 · 茶 | ue · cha | up · tea | fork IV | ok |
| 言ノ葉 · ことのは | kotonoha | leaves of words | title of the scroll, two columns from right to left | ok |
| テレザの山 (her name) | tereza no yama | Tereza's mountain | scroll, after the end | corrected, 3 |
| 一 二 三 | ichi ni san | 1 2 3 | steps on the page "I have climbed before" | ok |
| 水 | mizu | water | bucket beside the fireworks, as in Japan | ok |
| 間 | aida | gap | post between platform and car | ok |
| 男 · 女 | otoko · onna | men · women | toilet hut III-2, blue and pink, as in Japan | ok. Taste: lantern people write katakana; these are old signs |
| 耳 | mimi | ear | parcel for the robot | ok |

### The eight prints (red signs, title slips; other ways of writing at the second pull)
| Sheet | Strings, read | |
|---|---|---|
| morning | 日 hi sun · 山 やま ヤマ yama · 川 かわ カワ kawa · 林 はやし hayashi grove · 木 き キ ki tree · 人 ひと hito person | ok |
| guard | 日 hi · 森 もり mori forest · 火山 kazan volcano · 休 (as 人 + 木) rest · 人 ひと hito | ok |
| ferry | つき 月 ツキ tsuki moon · 山 やま ヤマ · かわ 川 カワ · かめ kame turtle · き 木 キ · かさ kasa umbrella | ok, looked at |
| rain | 雨 あめ ame · 橋 はし hashi bridge · 川 かわ カワ · かさ · 花 hana flower · 人 ひと | ok |
| fireworks | はなび 花火 hanabi · 夜 よる yoru night · かわ 川 カワ · ねこ neko cat | ok, looked at |
| lamps | 夜 よる · コーヒー koohii · ピアノ piano · ホテル hoteru · 明 (as 日 + 月) bright | corrected, 2 |
| seasons | 春 はる haru · 夏 なつ natsu · 秋 あき aki · 冬 ふゆ fuyu · 川 かわ | ok |
| window (only after the end) | 夜 よる · 山 · 人 人, two people · 手紙 てがみ テガミ tegami letter | ok, looked at |

### What people say and what words do
| String | Read | Means | Place | |
|---|---|---|---|---|
| signs on things (`obey.ts`), 60 signs | not spoken | the thing does what the sign says | everywhere (feel) | ok: each does something a Japanese would expect. Taste: 川 thrown at the night sky is 天の川, the Milky Way, as in I-2; here it rains |
| き · かわ | ki · kawa | tree · river | II-1, Nagi | ok |
| わに | wani | crocodile | II-1, board | ok |
| いか いす ねこ はさみ おにぎり | ika isu neko hasami onigiri | squid, chair, cat, scissors, rice ball | II-2, wishes | ok |
| ありがとう！ · かみです。 · かみ… | arigatou! · kami desu. · kami… | Thank you! · I am a kami (god, hair, paper) · Kami… | II-2 | ok |
| だれが？ | dare ga? | Who? (is to come) | II-3, audience | ok |
| もう いっかい！ | mou ikkai! | Once more! | II-3 | ok |
| 月 in the place of 来 | tsuki | the moon, please | II-3 | ok |
| とりがい | torigai | cockle, "bird shell" | II-4 | ok |
| ひばな · はなび | hibana · hanabi | sparks · fireworks | II-F | ok |
| もっと！ · やった！ · まだ。 · あ。 | motto! · yatta! · mada. · a. | More! · Hooray! · Not yet. · Oh. | II-F | ok |
| what the sky and the boats call: 明 あかるい, 火山 かざん, 花 はな, 月 つき and all other signs of Acts I and II | first reading in `kanji.ts` | | II-F | ok but 羽, see 4 |
| 林 森 休 beside the tree | not spoken | grove, forest, rest | I-3 | ok |
| チカ！ モカ！ カレル タロ？ ワン！ ノエル… ノエル？ ノエル！ | chika moka kareru taro wan noeru | their names; the dog says "wan", which is also *one* | III-4 | ok |
| アナタ！ · ナマエ！ | anata! · namae! | You! · The name! | III-4 | ok |
| チカ、ヨシ！！ · タロ、ヨシ！ · ノエル、ヨシ！ · テガミ、ヨシ！ | … yoshi! | …, good! | III-4 | ok |
| コーヒー！ ケーキ！ ココア！ スープ！ · コーヒー、ノム？ | koohii! keeki! kokoa! suupu! · koohii, nomu? | what is in their cups · Want some coffee? | III-4 | ok |
| サムイ… スキ… キス？ ピカピカ！ ガタガタ… ドウゾ！ | samui… suki… kisu? pikapika! gatagata… douzo! | cold… I like… kiss? shining! rattle… here you are! | III-4 | ok |
| ヒトツ！ マタ ヒトツ！ · 一つ · また 一つ | hitotsu! mata hitotsu! | one! and another! | III-4 | ok |
| ハイッテマス！ メリークリスマス！ イッテラッシャイ！ アレ？ ダメ… | haittemasu! … itterasshai! are? dame… | Occupied! Merry Christmas! Go, and come back! Huh? No good… | III-2, III-4 | ok |
| the stall signs with one letter of another one (836 different ones for all names) | no sense intended | with the patch: nothing coarse, and no foreign word she knows. A few short ones are words by chance (ハシ, タン, ザル): harmless | III-4 | corrected, 1 |
| コーヒー and ホテル change places | koohii · hoteru | coffee · hotel | III-2 | ok |
| たかい！ · ひくい？ · かわ？ | takai! · hikui? · kawa? | High! (and: expensive!) · Low? · A river? | IV-2 | ok |
| 大きい · 葉 with は above it | ookii · ha | big · leaf | IV-2, IV-3 | ok |

### Long ways round, if they are in tonight's build
| String | Read | Means | Place | |
|---|---|---|---|---|
| ライト トイレ レコード ドア アイス スープ プリン プリンス プリント スタート トレイン ンジャメナ | raito toire rekoodo doa aisu suupu purin purinsu purinto sutaato torein njamena | light, toilet, record, door, ice lolly, soup, pudding, prince, print, start, train, N'Djamena | a3d, the train | ok (read a second time) |
| ストップ → トップ · スップ | sutoppu → toppu | stop → top · nothing | a3d, signal | ok |
| 力 · 上 下 · 車 (new, over the shed) | chikara · ue shita · kuruma | strength · up, down · cart | a3d | ok |
| Beru's list アイス エンジン コーヒー チケット ベル ホテル ボタン ワイン ン; crossed out ンア ンキ ンム ンロ | aisu enjin koohii chiketto beru hoteru botan wain n | one word for every sign | a3d | corrected, 5 |
| シリトリ？ (new) | shiritori? | Shall we play? | a3d, Beru | ok, short and natural |
| ヨシ！ ゼロ。 アレ？ スミマセン。 コンコン | yoshi! zero. are? sumimasen. konkon | Good! None. Huh? Sorry. Knock, knock | a3d | ok |
| シュッパツ、シンコウ！ ポッポー！ ンンン… ンンン？ ユキ！ ユキ！ ハイッテマス！ エート… ン！ アハハ！ | shuppatsu, shinkou! poppoo! nnn yuki! haittemasu! eeto… n! ahaha! | the signal says go · toot · its hum · Snow! · Occupied! · Let me see · N! · laughing | a3d | some the designer's, some *mine*: second reader |
| the cards of the word game | see `shiritori.ts` | | a3d | *mine*: second reader |
| 一 二 三 十 · 日 目 田 · 大 天 太 犬 · 人 大 · 木 本 · 水 氷 | not spoken | one, two, three, ten · sun, eye, field · big, sky, fat, dog · … | a1d | ok; 十 (new): right, ten stones |
| たまご ぬき · そば · ねぎ ぬき · きつね | tamago nuki · soba · negi nuki · kitsune | no egg · noodles · no leek · fox (noodles with fried tofu) | a2d, stall | ok |
| かたさの たなか → かさの なか · たはしの うたえ → はしの うえ | kasa no naka · hashi no ue | in the umbrella · on the bridge | a2d, notes | ok |
| いし かめ つぼ とうろう いたし · たけ け たけのこ ふくろう · ほたる → ほる · から → たから · みつけた | ishi kame tsubo tourou · take ke takenoko fukurou · hotaru → horu · kara → takara · mitsuketa | stone, tortoise, jar, lantern · bamboo, fur, bamboo shoot, owl · firefly → dig · empty → treasure · found you | a2d | ok |
| what is called in the wood and at the stall; the things of the toy | `d2.*`, `bamboo.ts` | | a2d | partly *mine*: second reader |
| 傘 · スタッフ オンリー · 一枚 一本 一羽 一杯 一匹 一人 二人 | kasa · sutaffu onrii · ichimai ippon ichiwa ippai ippiki hitori futari | umbrella · staff only · one flat, long, winged, cupful, small animal, person; two people | a3c (not tonight) | ok as used there; the tables are *mine* |
| 茶 氷 春 夏 秋 冬 ゆのみ | cha koori haru natsu aki fuyu yunomi | tea, ice, four tins of tea, tea cup | a4d (not tonight) | ok; the flags of the till are *mine* |

### Asked in the notes of the designers (nothing of it is built)
- `mail.md`: all addresses are clear, へ after 人 is right, 木と 人へ is odd and clear, ナマエハ カレル。 is just what a machine would print, お休みです。 is *day off* at once. **One change:** a mother says 大きく なったね。 (*ookiku natta ne*, "how you have grown"), not もう 大きいね。
- `karuta.md`: はじめ！ はい！ おてつき！ もう いちど · おねがいします before and ありがとうございました after the bow · かち まけ 勝: all right. The real game is described rightly: the words are read out, the pictures lie on the floor.
- `post.md`: all twelve cards are right. たあけまたして おめたでとう！ without た is あけまして おめでとう！ A Japanese will laugh out loud.
- `bigger.md`: かわは さむいです。はしは ありません。 right.
- a3c: umbrellas that hop on one leg are からかさ小僧 for every Japanese, true and in good taste · the rabbit that goes home to the moon: lovely · 羽 and 匹 both right · only 人 for Beru.

### Looked at in pictures (from the builders' runs of tonight, 21:00 to 22:00)
a2d from the stall to the first round of the toy: every plate, both notes, the lantern そば from top to bottom, the rabbit's ears in the moon · a3d: train, wire with the whole word, signal ストップ and トップ, lever 上 下, plate 車, the yellow car · the mountain page: all place signs, 言ノ葉 from top to bottom, the seal ことのは in two columns from the right · four prints. All right side up, in the right script, nothing cut off.

### The last look (25 December, 00:50, main at 65475287)
Main was compared with everything I had read, at 22:44, 23:32, 23:43, 00:31 and 00:50. Nothing in Japanese that is shown or spoken is on it unsigned. New since the tables above, all read:
- `src/fx/matter.ts`, what a word does to water, snow, wood, stone: signs as keys only, nothing shown, nothing spoken.
- a2d counts the first ten lights by the old way of counting, ひ ふ み よ い む な や こ と: right (only the notes of the signs sound).
- `pic.train.a` "One very long word." and `pic.d2moon.a` "Found.": both true to しりとり and みつけた.
- おりがみ (origami): the word is as it was, its explanation is now "A paper cat and a paper fish.": ok.
- The five corrections are all on main.

The fourteen lights are **not** on main. Their branch, read at 00:32, brings no new Japanese: it only waits for かわ and ひ.

### What I did not check
Pictures of the forks, III-4, II-1 to II-F and IV-2 in tonight's state, and small signs (ャ ッ) of a name on the mountain page: read in the code only. English lines only where they say something about Japanese.
