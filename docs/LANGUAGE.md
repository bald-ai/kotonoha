# LANGUAGE.md: what the game teaches, and what is true

Owner: language lead. Data lives in `src/lang/` (import from there, never retype Japanese in a scene file).
If you need a word, a sentence or a sign that is not in `src/lang`, ask for it or add it to your act doc under "Japanese needed"; the language lead turns it into data.

**v2, 06:50.** Changed since v1 (06:35), after the goal keeper's challenge: kanji now work in *every* scene (§4). About a dozen summit kanji moved to the River and Lantern acts, each scene there has a lock that only a kanji opens, and joining characters is used in all four acts. New: 光 見 兄 橋 島 氷 (§1, §5), "the interface learns with her" (§4), folded lines in the Letter (§8). Ids are stable.

---

## 0. House rules for every Japanese character on screen

1. **Everything Japanese comes from `src/lang`.** No ad-hoc strings, no machine translation, no lorem.
2. **Kanji are HER tool in the other two lands.** She carries the Stone leaves. River and Lantern Folk cannot read them; she can. Old stones, frames, sockets and plates from before the quarrel are still marked in kanji all over the River and Lantern lands, sometimes under a newer sticker.
3. **Each people writes only its own script.** Stone Folk: kanji only. River Folk: hiragana only (their speech is shown in romaji). Lantern Folk: katakana only (speech in romaji too). Mixed script appears only on the Letter, in the Leafbook, on things made *together* in the old days (milestones, the Steles), and on the Summit.
4. **Stone Folk never speak in kanji sentences.** A row of kanji reads as broken Chinese to a native speaker. They say ONE word at a time (火！ 水？ 木 … 木 … 木), or point at things. Two words side by side only if they are a real compound (火山).
5. **Never show a reading for a kanji in Act I.** Stone Folk have no sounds. The leaf keeps an empty "sound" slot, which Act II fills (山 → やま). This is what ties the acts together.
6. **Words are separated by a thin space** in all sentences (ねこが さかなを たべる), the way Japanese picture books do it. The particle sticks to the word before it.
7. **Particles are written は を へ and heard "wa", "o", "e".** Romaji shows what is *heard*: `neko wa sakana o taberu`.
8. **Romaji** is Hepburn, long vowels spelled out as in the kana: ko-o-hi-i, ga-k-ko-u, o-o-ki-i. ん before a vowel or y is n'. っ doubles the next consonant (kitte), っち is tchi.
9. **Truth labels.** Every kanji story carries one: `history` (what scholars agree on), `tradition` (the classic explanation, old and widely told, not certain) or `playful` (a memory trick we are using). A `playful` story must be worded as one ("think of…", "looks like…"). Never "comes from".
10. We make no claims about pitch or accent anywhere. If two words are "the same sound", say **"spelled the same"**.
11. Glyph shapes must be Japanese ones (`lang="ja"`, a Japanese font). Chinese variants of 直 雪 化 令 葉 look wrong.

---

## 1. The best true things about Japanese. Build on these.

These are all real, and each is a mechanic waiting to happen. The more of them the game uses, the less it needs to explain.

| # | True thing | What it gives us |
|---|---|---|
| 1 | **Hiragana are whole kanji written so fast they flowed. Katakana are pieces broken off kanji.** 女 → め and メ. 加 → か and カ. 己 → こ and コ. *Kata* in katakana means "piece, fragment". | The whole mountain. River Folk's letters are stones **worn smooth by the river**; Lantern Folk's are **chips struck off the stone**. The three peoples were one people. Put stone 女 in the water: め. Strike it: メ. This is The Three Elders scene. |
| 2 | **Two raindrops change a sound.** ゛makes か into が, き into ぎ, ふ into ぶ. ゜(a bubble) makes は into ぱ. | Rain in Act II. かき persimmon + ゛ = かぎ **key**. ふた lid + ゛ = ぶた **pig**. きん gold → ぎん silver. さる monkey → ざる basket. まと target → まど window. |
| 3 | **When two words join, the second often catches raindrops.** はな + ひ → はな**び** fireworks (花火, "flower fire"). おり + かみ → おり**が**み, *origami*. て + かみ → て**が**み. | **This is the fair clue to the twist.** See §3. |
| 4 | **Real words that are spelled the same.** ask for こい *love* and get a こい *carp*. たび *journey* / *split-toe socks*. なし *pear* / *nothing*. しろ *white* / *castle*. かぜ *wind* / *a cold*. | Echo Pools. The pool is not wrong, you were vague. That is why kanji exist. |
| 5 | **"Do not cross this *hashi*."** The most famous riddle in Japan: the boy monk Ikkyū meets a bridge with the sign このはし わたるべからず. *Hashi* is "bridge" and also "edge", so he walks across the middle. | A sign written in kana by people without kanji. The player solves it with their feet. |
| 6 | **ある and いる.** Things ある, living things いる. いしが ある: there is a stone. いしが **いる**: there is a stone, and it is looking at you. | One changed word on a stele wakes a statue. And everyone says てがみ**が いる**, "Tegami is here", as you would of an animal. A letter should be ある. |
| 7 | **Kanji invented in Japan.** 峠 = 山 + 上 + 下, mountain, up, down: **a mountain pass**. 凩 = wind around a tree: **the winter wind that strips the leaves**. 凪 = wind + stop: **calm**. 凧 = wind + cloth: **kite**. 畑 = fire + rice field: **a field burned off for vegetables**. 閊 = a mountain in a gate: **stuck**. | 峠 is our courier's own character. 凩 takes the words away in the prologue, 凪 can end the story. "Made in Japan" is a page of the Leafbook. |
| 8 | **The Great Gate has more settings than the vision knew** (§5): 門 with a bar 一 across it is 閂 *bolted*; two hands lifting the bar is 開 *open*; a person glimpsed in it is 閃 *a flash*; a tree across it is 閑 *peace and quiet*; a mountain in it is 閊 *stuck*. | Put anything in the gate and get a real character. |
| 9 | **Sun and tree.** 杲 sun above the tree: bright day. 杳 sun below the tree: dusk, dark. 東 (sun *in* the tree) means east. | Drag the sun up and down behind a tree and the hour changes. (東 is `tradition`: 1,900 years old and probably wrong; it began as a picture of a tied bag.) |
| 10 | **雪月花, "snow, moon, flowers"**, is a phrase for the moments when you most miss someone. It comes from a poem Bai Juyi sent a friend twelve hundred years ago: *at the time of snow, moon and flowers I think of you most.* | The heart of the Letter (§8). |
| 11 | **"The seed is the human heart, and it grows into countless leaves of words."** The first line of the preface to the *Kokinshū*, Ki no Tsurayuki, about 905. This is where 言の葉 "leaves of words" became poetry. | The Tree of Words grows from the seed 心. So 心 (heart) is the last character she needs. |
| 12 | **名 "name" = 夕 evening + 口 mouth.** The oldest book on where characters come from (about the year 100) explains it: in the dark you cannot see each other, so you say your name. It also looks exactly like タ over ロ, *Taro*, the most ordinary name in Japan. | The dark, the envelope, the missing name (Act III → IV). A lantern dog called タロ. |
| 13 | **字 "character" = a child under a roof.** The same book says the simple signs had children: the combined signs. | Combining is not our invention. It is what the word "character" means. |
| 14 | **What a person carries on their head.** 光 light = 火 fire on top of a person. 見 see = 目 an eye on top of a person. 兄 big brother = 口 a mouth on top of a person (the one who does the talking). All three are real, old, and made of parts she knows. | **The Lantern Folk are the character 光.** People with fire for heads. Put 火 on a dark lantern man and he lights up. Give the robot 目 and it sees. This is the head-swap puzzle of Act III. |
| 15 | **島 island = a bird 鳥 on a mountain 山.** In the sea, that is an island. | A bird lands on a peak in the flooded river: there is something to moor at. |
| 16 | **橋 bridge = wood 木 + 喬 "tall and bent".** | The cure for getting chopsticks. |
| 17 | **Kanji are what cuts Japanese into words.** There are no spaces in Japanese. にわにはにわにわとりがいる is a wall; 庭には二羽… is a sentence. | The real reason nobody ever dropped kanji. In the Two Chickens garden she lays stones on the ribbon, and it falls into words by itself. |
| 18 | **氷 ice = 水 water + one small mark.** The mark is a crystal of ice. | Four Seasons: one stroke and the pond carries you. |
| 19 | **Hiragana used to be called 女手, "women's hand".** Both characters are from Act I. | A line for the river elder. |

---

## 2. What I changed in the vision, and why

1. **水は高い does not mean "the water is high". It means "water is expensive".** 高い is both *tall* and *expensive*, and for water only the second is natural. Keep it as a **joke** (a price tag drops on the lake) and use other sentences for the puzzle: 川は 大きい → 川は 小さい (the river shrinks to a brook), 山は 高い → 山は 低い, 橋は 低い → 高い. All natural.
2. **"A mouth at the gate asks, an ear at the gate listens" is a memory trick, not history.** In 問 and 聞 the gate is there for its sound (*mon*, *bun*); only the mouth and the ear carry meaning. We keep the picture, worded playfully. 間, 開, 閉, 閃, 閑 really are pictures of things done to a gate.
3. **間 is better than the vision thought.** It used to be written with the **moon** in the gate (閒): the gate is shut, moonlight comes through the crack, so there is a gap. Later the moon was swapped for the sun. So accept *both* 日 and 月.
4. **力 is probably a plough, not a flexed arm.** Then 男 is field + plough, which is nicer than "strength in the field". Label `history`, tell both.
5. **明**: sun + moon is a real ancient form. (Another ancient form was *window* + moon.) Fine as `history`.
6. **"To like" is 好き, not 好.** 好 on its own is only the picture; the word needs its hiragana tail き. Act I teaches 好 = like/fond/good, Act II or the Summit adds き. Never show 好 alone as if it were a sentence.
7. **紙 does not belong in Act I.** It is 10 strokes and its right half is only a sound. It belongs at the Echo Pools: you ask for かみ *paper* and get かみ *hair*, then かみ *a small god*. The stone sign 紙 settles it. It also sets up the twist.
8. **手 has a job at the Great Gate**: 開 "open" is two hands lifting the bar. (In 開 the hands have worn down to 廾; that is `history`.)
9. **アナタへ** is acceptable. あなた is normally hiragana; katakana gives it a hand-stamped, voice-like tone, as in songs and comics. へ is the one sign that is *the same* in both kana, and as a particle it is said "e". Good small discovery.
10. **木 "to climb"**: nobody says you climb a 森. The Grove is fine as long as the English says "grow a wood".
11. **Seasons**: 今は 冬です → 今は 春です ("it is winter now" → "it is spring now") is the natural stele sentence. 今 *now* joins the list, and at dawn 今は 夜です → 今は 朝です.
12. The tongue twister is exactly にわには にわ にわとりが いる (庭には二羽鶏がいる): in the garden, two, chickens, are. にわとり really is にわ + とり, "garden bird", so the player can work out chicken by themselves.

---

## 3. The twist, language side (SPOILER: do not hint in UI text)

`手紙 = てがみ = letter`. For it to be fair, the player must have met, in this order:

1. 手 *hand* as a picture (Act I, the Gate).
2. Raindrops ゛ turn か into が (Act II, rain).
3. かみ = 紙 *paper* (Act II, Echo Pools), with hair and god as the wrong answers.
4. おりがみ: river children fold paper and say *o-ri-ga-mi*. She already knows this word. So *-gami* is paper. **Our fox is folded paper.**
5. 花 + 火 = はなび, not はなひ (Act II finale: fireworks on the river, a real summer tradition). Two words join, raindrops fall on the second. **This is a full rehearsal of the twist with a harmless word.**
6. て = 手 (Act II).
7. At the Elders: take the two raindrops off て**が**み and you have て・かみ. 手・紙.

Everybody says てがみが いる！ with いる, the word for living things. A Japanese reader will also hear "a letter is needed" (要る is spelled いる too). Both are true. Keep it.

*Tsukumogami* is かみ *god, spirit* with raindrops as well. The fox is かみ twice over: paper and spirit. The pool gave you hair, a god and paper; it was not joking.

**Rule for all UI and dialogue until the Elders:** write **Tegami** with a capital, as a name. Never gloss it, never list it in the Leafbook as a word, never put 手 and 紙 next to each other.

The last stele can be the twist itself: きつねは ＿＿です, and the player sets 手紙 into the gap. *The fox is a letter.*

---

## 4. Curriculum by act (v2)

`core` = needed by a puzzle or the Letter. `extra` = a true bonus she can discover, never required.
**L** used in the Letter · **T** needed for the twist · everything else serves a puzzle.

### Act I, Stone. Meaning only, no sounds.

| Scene | Core kanji | Extra | Joining |
|---|---|---|---|
| 1 Trailhead | 山 mountain, 川 river L, 木 tree L, 人 person L (the tag that fits *you*) | 一 二 三 on milestones (一 is L), 石 stone, 岩 rock | 山 over 石 = 岩 |
| 2 Sun and Moon | 日 sun/day L, 月 moon L, 火 fire T, 水 water, 明 bright | 杲 杳 東 (sun and tree), 炎 blaze, 晶 sparkle, 明日 tomorrow | 日 + 月 = 明 |
| 3 Grove | 林 grove L, 森 forest L, 休 rest | 本 root (later "book"), 火山 volcano → **休火山 sleeping volcano**, 休日, 仙 mountain sage | 木 + 木, 人 + 木 |
| 4 Terraces | 田 rice field, 力 strength (a plough), 男 man, 女 woman, 子 child, 好 fond of L | 畑 vegetable field, 犬 dog (大 with one ear up), 男子 女子 水田 | 田 + 力, 女 + 子, 火 + 田 |
| 5 Great Gate | 門 gate, 口 mouth, 耳 ear, 手 hand L T, 問 ask, 聞 hear, 間 between, 開 open | 閂 bolted, 閉 closed, 閃 flash, 閑 quiet, 閊 stuck, 人間 human being, 火口 crater, 水門 floodgate | anything in 門 |

**By the end of Act I she can already read a line of the Letter with her eyes: 木 … 林, 林 … 森.** Light it up in the Leafbook. That is the hook for the kana.

**Never offer 女+女+女 or 男+女+男**: they are real characters with ugly meanings. `fuse()` refuses them politely.

### Act II, River. Sounds arrive. Kanji become her private key.

| Scene | Hiragana | **Kanji lock** (new kanji in bold) | Joining |
|---|---|---|---|
| 1 Ferry | か わ に → かわ にわ かに わに. た こ い か → たこ いか たい かい こい. や ま み ず き つ ゆ | Old mooring stones carry kanji *and* kana: 山/やま 川/かわ 水/みず 木/き 月/つき. The kanji she knows cracks the kana she does not. Ferry lever: **上** / **下**, up and down: 川上 is *upstream*, 川下 *downstream*, real words | 鳥 on 山 = **島** island (extra) |
| 2 Echo Pools | free spelling (`src/lang/echo.ts`), raindrops ゛, bubbles ゜ | はし gives chopsticks until she lays **橋** beside it. かみ hair, god, **紙** paper T. はな nose, **花** flower L. あめ candy, **雨** rain | 木 + 喬 = 橋, 雨 + 云 = 雲 (くも also gives a spider), 雨 + 下 = 雫 |
| 3 Paper Theatre | particles が を に は の と, verbs | The backdrop slots take kanji cards: **朝** / **夜** L, **雪** L, 森, 川, 山. They set the hour, the weather and the place of the play | |
| 4 Two Chickens | にわ とり にわとり が いる, ひとつ ふたつ みっつ | Lay stones on the ribbon to cut it into words: **庭** garden, 二 + **羽** wings (the counter for birds), 庭 + **鳥** bird. にわとり really is "garden bird" | 口 + 鳥 = 鳴 crow, sing (extra): コケコッコー |
| Finale | はなび | 花 + 火 = **花火** fireworks T | side by side |

### Act III, Lantern. The same sounds, angular. Foreign words.

| Scene | Katakana | **Kanji lock** | Joining |
|---|---|---|---|
| 1 Cable car | スタート ストップ ドア ライト ベル ブレーキ, ー and ッ early | The lantern people are out. 火 on top of 人 = **光** light. Under the peeling door stickers: 開 / **閉** | 火 + 人 |
| 2 Shop street | パン カメラ ピアノ ケーキ コーヒー ホテル … (`src/lang/loanwords.ts`) | Cup sizes, as in every real Japanese café: **大** **中** **小** (中 小 are L) | |
| 3 Robot | ロボット, sound words ピカピカ グルグル ゴロゴロ ドキドキ | Its sockets are marked in kanji: **目** 耳 口 手 **足**, and the last one, in the chest, **心** heart (L in spirit, see the Tree) | 目 + 人 = **見** see, 口 + 人 = 兄 big brother |
| 4 Christmas market | クリスマス メリークリスマス ツリー サンタ …, then the envelope | Every stall says **売** "for sale". 言 words + 売 = **読** read L. 夕 evening + 口 = **名** name | 言 + 売, 夕 + 口, 日 + 生 = 星 star |

The words the player meets here are **chosen from the pool by `coverWords(name)`** so that every katakana in the addressee's name has been cracked before the envelope is read.
**言** say L arrives here too (a mouth with words rising from it): it is one half of 読 now and one half of 言葉 later.

### Act IV, Summit. All three together. Little that is new: this act *flies*.

| Scene | New | Uses | Joining |
|---|---|---|---|
| 1 Four Seasons | **春 夏 秋 冬** L, **今** now L | 雪 花 月 水 | 水 + one mark = **氷** ice, 禾 + 火 = 秋, 木 + 花 = 椛 (extra) |
| 2 Steles | **高**い **低**い, ある / いる, なる "become" L | 大きい 小さい 上 下 中 朝 夜 | 山 + 上 + 下 = 峠 the pass, 風 + 木 / 止 / 巾 = 凩 凪 凧, 日 over a line = 旦 (all extra) |
| 3 Elders | **葉** leaf L | 女 → め → メ | 言 + 葉 = **言葉** L, 手 + 紙 = **手紙** L T |
| 4 Tree of Words | **思**う think of L, **書**く write L (see below) | 心 is the seed | 田 + 心 = 思 |

**Furigana is a story beat, not a crutch.** When the peoples make peace, River writes its small letters above Stone's: 読(よ)む. That is how Japanese children's books really do it, and it makes every kanji in the Letter readable.

### The interface learns with her

A cheap, lovely idea for the UI: as soon as a kanji is confirmed, the interface starts using it (English stays in the tooltip). She will have seen 書 forty times before the Letter needs it.

| Button | Turns into | From |
|---|---|---|
| Pause menu | 休 rest | Act I |
| Open / close the Leafbook | 開 / 閉 | Act I |
| Brush / write | 書 write | Act I on, as the seal of the brush |
| Read, look closer | 見, later 読 | Act III |
| Page up / down | 上 / 下 | Act II |
| Text or window size | 大 / 中 / 小 | Act III |
| Quality "light" setting, screen brightness | 明 bright | Act I |

---

## 5. Fusions (Stone "Combine"), with truth labels

Data: `src/lang/kanji.ts` (`KANJI`, `FUSIONS`). Layout: `lr` left-right, `tb` top-bottom, `tri` one over two, `in` inside a frame.

| Result | Parts | Layout | Truth | One-line story (true wording) |
|---|---|---|---|---|
| 明 bright | 日 月 | lr | history | The sun and the moon side by side. |
| 林 grove | 木 木 | lr | history | Two trees. |
| 森 forest | 木 木 木 | tri | history | Three trees. |
| 休 rest | 人 木 | lr | history | A person leaning against a tree. |
| 男 man | 田 力 | tb | history | A rice field and a plough. |
| 好 like | 女 子 | lr | history | A woman and a child. |
| 問 ask | 門 口 | in | playful | A mouth at the gate. (The gate is there for its sound.) |
| 聞 hear | 門 耳 | in | playful | An ear at the gate. (Same.) |
| 間 between | 門 日 | in | history | Light through the crack of a closed gate. It used to be moonlight. |
| 開 open | 門 + 一 + two hands | in | history | Two hands lift the bar off the gate. |
| 閉 closed | 門 才 | in | history | The gate with its bar wedged in place. |
| 閂 bolt | 門 一 | in | history | A bar across a gate. |
| 閃 flash | 門 人 | in | history | Someone glimpsed in a gateway. |
| 閑 quiet | 門 木 | in | history | A beam across the gate: nobody comes, nothing to do. |
| 閊 stuck | 門 山 | in | history (made in Japan) | A mountain does not fit through a gate. |
| 本 origin, book | 木 + mark | tb | history | A mark at the foot of the tree: the root. |
| 炎 blaze | 火 火 | tb | history | Fire on fire. |
| 畑 field | 火 田 | lr | history (made in Japan) | A field cleared by burning. |
| 岩 rock | 山 石 | tb | history | Mountain stone. |
| 仙 sage | 人 山 | lr | history | A person who lives on the mountain and does not die. |
| 峠 mountain pass | 山 上 下 | lr | history (made in Japan) | On the mountain, where up becomes down. |
| 雫 drop | 雨 下 | tb | history | Rain, going down. |
| 雷 thunder | 雨 田 | tb | playful | Rain over the rice field. (The 田 was once a row of rolling drums.) |
| 雪 snow | 雨 ヨ | tb | tradition | Rain you can sweep: ヨ is what is left of a broom. |
| 名 name | 夕 口 | tb | tradition | In the evening dark you say your name. |
| 旦 daybreak | 日 一 | tb | history | The sun over the horizon. |
| 嵐 storm | 山 風 | tb | history | Mountain wind. |
| 凩 winter wind | 風 木 | in | history (made in Japan) | Wind around a tree. |
| 凪 calm | 風 止 | in | history (made in Japan) | The wind stops. |
| 凧 kite | 風 cloth | in | history (made in Japan) | Cloth in the wind. |
| 光 light | 火 人 | tb | history | A person with fire above their head: light. |
| 見 see | 目 人 | tb | history | A person who is all eye: see. |
| 兄 big brother | 口 人 | tb | tradition | A person who is all mouth: the big brother, who does the talking. |
| 橋 bridge | 木 喬 | lr | history | Wood, tall and bent: an arched bridge. |
| 島 island | 鳥 山 | tb | history | A bird resting on a mountain in the sea. |
| 鳴 crow, sing | 口 鳥 | lr | history | A bird's mouth: it sings. |
| 氷 ice | 水 + mark | mark | history | Water, and a crystal of ice. |
| 星 star | 日 生 | tb | playful | Think of a small sun being born. (It was once three stars; 生 is there for its sound.) |
| 思 think of | 田 心 | tb | history | A head and a heart. (The top looks like a field, but it began as the top of a head.) |
| 秋 autumn | 禾 火 | lr | history | Grain and fire: the harvest is in, the stubble burns. |
| 春 spring | sprouts 日 | tb | history | Sun under pushing shoots. |
| 冬 winter | end + ice | tb | history | The end of the thread, and two drops of ice. |
| 葉 leaf | 艹 世 木 | tb | history | Leaves on top of a tree, with "plant" added later. |
| 紙 paper | 糸 氏 | lr | history | Thread, plus a sound. Paper is made of fibres. |
| 花 flower | 艹 化 | tb | playful | A plant that transforms. (化 is there for its sound.) |
| 読 read | 言 売 | lr | playful | Words for sale. (The right side is only a sound.) |
| 言 say | lines 口 | tb | playful | A mouth with words rising from it. |

---

## 6. Closed cipher sets for the River (v1)

Few signs, many words, each solvable by overlap. All nouns are drawable.

- **The perfect triangle:** か わ に. かわ river, にわ garden, かに crab. Each sign occurs in exactly two words, so three heard words crack all three signs. Then the bonus: にわ backwards is **わに, crocodile**.
- **The fishmonger:** た こ い か. たこ octopus, いか squid, たい sea bream, かい shellfish, こい carp. Five sea creatures from four signs.
- **The め family** (change one sign, change the thing): あめ rain, かめ turtle, さめ shark, こめ rice, つめ claw, うめ plum, ゆめ dream, まめ bean, ひめ princess, だめ no good!
- **One sign apart:** つき moon ⇄ ゆき snow. いす chair ⇄ りす squirrel. きんぎょ goldfish ⇄ にんぎょ mermaid. ねこ cat → ねっこ tree root (small っ). ゆき snow → ゆうき **courage** (hold the breath one beat longer).
- **Hidden words:** かわうそ otter contains うそ *a lie*. たけのこ bamboo shoot is たけ + の + こ, "bamboo's child". きのこ mushroom is き + の + こ, "tree's child". たまご egg. ひまわり. こいのぼり.
- **Rain pairs:** かき→かぎ, ふた→ぶた, さる→ざる, まと→まど, きん→ぎん, ふく clothes→ふぐ pufferfish, はね feather→ばね spring, てんき weather→でんき **electricity**, はら→ばら rose.

---

## 7. Grammar the game uses

Patterns only, no terms. The player should discover each by changing one tile.

1. **が does it, を gets it done to it.** ねこが さかなを たべる. Swap the particles, swap the fates. **Swap the order and nothing changes**: さかなを ねこが たべる is the same picture. That is the aha of the Theatre.
2. **に** is the target: いぬに のる ride on the dog, ねこに あげる give to the cat, みずに いる.
3. **は** sets the topic. "As for X". It replaces が or を.
4. **の** joins things: ねこの かさ the cat's umbrella.
5. **X は Y です** X is Y. **X は** *adjective*. **Y の 上/中/下に X が ある/いる**. **X が Y に なる** X becomes Y.

Validity rules and English glosses: `src/lang/theatre.ts`, `src/lang/steles.ts` (landing next).

---

## 8. The Letter (language lead's draft for the story writer, v2)

All words are taught. Plain statements are in the plain form; the lines spoken *to* the reader turn to です. That shift is what makes it feel close.

| Line | Japanese | English | On show before the end? |
|---|---|---|---|
| 0 | **アナタへ** (or her name + へ) | *To you* | **folded**: the envelope |
| 1 | 冬の 夜に、この 手紙を 書く。 | *On a winter night I write this letter.* | **folded** (手紙) |
| 2 | 雪の 日も、月の 夜も、花の 春も、 | *On days of snow, on moonlit nights, in the spring of flowers,* | open |
| 3 | あなたを 思う。 | *I think of you.* | open |
| 4 | 言葉は 小さい 葉。 | *Words are small leaves.* | open |
| 5 | 一つ、また 一つ。 | *One, and then another.* | open |
| 6 | 木が 林に、林が 森に なる。 | *A tree becomes a grove, a grove becomes a forest.* | open, readable by eye after Act I |
| 7 | 今、あなたの 中に 森が ある。 | *Now there is a forest inside you.* | open |
| 8 | この 手紙を 読む 人は、あなたです。 | *The one who reads this letter is you.* | **folded** (手紙) |
| 9 | 春も、夏も、秋も、冬も、 | *In spring, in summer, in autumn, in winter,* | open |
| 10 | 好きです。 | *I love you.* | **folded** |
| 11 | メリークリスマス | *Merry Christmas* | open from Act III |
| 12 | 〇〇より | *from …* (optional, giver's name) | **folded** |

"Nobody can read it, so nobody can tell who it is for." The letter's own answer is line 8: **it is for the one who can read it.**

Folded lines stay under a fold or a torn corner in the Prologue and the Leafbook (goal keeper, risk 1). The open lines are the progress bar, and none of them gives anything away: no 手紙, no 好き, no name.
In the Prologue the page may be shown whole for a second or two: it is unreadable then, and a first-time player will not remember it. If the keeper prefers it folded there too, nothing is lost.

---

## 9. Phrase bank for signs and chatter

In `src/lang/phrases.ts` (landing next). Until then use only these, all safe for otters, frogs and lanterns: おーい！ hey, over here! · こっち！ this way! · どうぞ here you are · ありがとう thank you · あれ？ huh? · わあ！ wow! · だめ！ no! · やった！ hooray! · おやすみ good night · いらっしゃい welcome (shops) · ようこそ welcome (a place).
