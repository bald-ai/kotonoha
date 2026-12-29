# LANGUAGE.md: what the game teaches, and what is true

Owner: language lead. On anything Japanese this file and `src/lang` win over every other document.
**v3.3, 08:45 on 23 Dec: read against the sources by a second pair of eyes, see `REVIEW-JA.md`; read once more in the evening, in the code and in the pictures: `REVIEW-JA-2.md`. v3.4, 24 Dec, 19:45: the six places of the long way round (`EXPANSION.md`) are read, `REVIEW-JA-3.md`; their words are in §13** (v1 06:35, v2 06:43, v3 07:21, v3.2 07:43). In step with VISION v2.1 and STORY v1.4. New since v3: the four act designs are reviewed (§12), 来 has its scene (the card that calls the puppets, II-3), every kanji story has now been looked up (§10). Contains the ending.

Data: `src/lang` (map in §10). Every string on record with reading and meaning: `docs/LEDGER.md`.
**Need a word, sign or sentence that is not there?** Write it in your act doc under "Japanese needed". `node tools/lang-list.mjs --check` finds every Japanese string in the project that nobody has checked.

---

## 0. House rules for every Japanese character on screen

1. **Everything Japanese comes from `src/lang`.** No ad-hoc strings, no invented marks, nothing mirrored.
2. **Kanji are HER tool in the other two lands.** River and Lantern Folk cannot read the old stones, she can.
3. **Each people writes only its own script.** Stone: kanji. River: hiragana. Lantern: katakana. All three together stand only on things made before the quarrel (milestones, sail, order board, steles), on the Letter, and on the Summit.
4. **Stone Folk never speak in kanji sentences.** A row of kanji reads as broken Chinese. One sign at a time (火 水 木). Two side by side only if they are a real word (火山).
5. **Every kanji shows both its voices the moment she learns it** (the giver's wish, 28 December; until then Act I had no sounds): on the large card, small under the meaning, and on its page in the notebook. "Alone **yama** · やま", "with others **san** · サン". The Japanese word (kun) in hiragana, the sound that came from China (on) in katakana, a word of several signs has its one reading, and a sign with one voice says only that, without a label ("alone, compared to what?"). **For the eye only:** nothing in Act I needs a sound, no puzzle anywhere asks for the second voice, and THE sound of a sign is still the first reading in `kanji.ts`, the one the River Folk teach. The Stone Folk themselves never speak, and tooltips and leaves show a sound only once she has met it in Act II. The rules for the entries are in §2a.
6. **A thin space between words** in signs, speech and sentences (ねこが さかなを たべる). The particle sticks to the word before it. No extra space after 、 or 。 **The Letter itself has no spaces**: kanji show where words begin, that is their job.
7. **Particles are written は を へ and heard "wa", "o", "e".** Romaji shows what is heard.
8. **Romaji**: Hepburn, long vowels spelled as in the kana (koohii, ookii, yuuki). ん before a vowel or y is n'. っ doubles the next consonant (kitte), っち is tchi. In beats: ko-o-hi-i, ki-t-te (`toBeatRomaji`).
9. **Truth labels.** Every kanji story carries one. `history`: what scholars broadly agree on. `tradition`: the classic old explanation, not certain. `playful`: a memory trick, and it says so in its own words ("Think of …", "Looks like …"). Print `story.text` as it is; do not shorten a playful one into a claim.
10. **We make no claims about pitch or accent.** Two words are "spelled the same", never "sound exactly the same".
11. **Japanese letter shapes** (`lang="ja"`, Japanese font). Chinese variants of 直 雪 化 令 葉 look wrong.
12. **Ornament is writing too.** If a band of kana is needed as decoration, use the Iroha poem (`say('iroha')`), a thousand years old, every sign exactly once. Never random signs.
13. Shop, street and character names are real names or real words (`CAST`).

---

## 1. True things to build on

| # | True thing | Use |
|---|---|---|
| 1 | **Hiragana are whole kanji written so fast that they flowed. Katakana are pieces broken off kanji.** 女 → め, メ · 加 → か, カ · 己 → こ, コ · 天 → て, テ · 毛 → も, モ · 利 → り, リ · 世 → せ, セ (`ONE_STONE`; only pairs without scholarly doubt) | River letters are stones **worn smooth by the river**, Lantern letters are **chips struck off the stone**. The three peoples were one. The Three Elders |
| 2 | **Two raindrops change a sound**, a bubble changes it differently. か→が, は→ば→ぱ | かき persimmon → かぎ **key**, ふた lid → ぶた pig, さる monkey → ざる sieve, まと target → まど window, きん gold → ぎん silver, てんき weather → でんき electricity |
| 3 | **When two words join, the second often catches raindrops.** はな+ひ = はな**び** · おり+かみ = おり**が**み · て+かみ = て**が**み | the fair clue to the twist (§3) |
| 4 | **Real words that are spelled the same.** こい love / carp · たび journey / socks · なし nothing / pear · しろ white / castle · かぜ wind / a cold · まつ wait / pine · うそ lie / bullfinch | Echo Pools. The pool is not wrong, you were vague |
| 5 | **"Do not cross this *hashi*."** このはしわたるべからず: the best-known tale of the boy monk Ikkyū. *Hashi* is also "edge", so he walks across the middle | a sign in kana, solved with her feet (`say('konohashi')`) |
| 6 | **Things ある, living beings いる.** いしが いる: the stone is looking at you | wakes a statue; and everyone says てがみが いる |
| 7 | **Characters invented in Japan:** 峠 mountain + up + down = pass · 凩 wind around a tree = the first winter wind · 凪 wind + stop = calm · 凧 wind + cloth = kite · 畑 fire + field · 閊 a mountain in a gate = stuck · 椛 tree + flower = red leaves | 峠 is the courier's own character. 凩 opens the story, 凪 closes it, and it is Nagi's name |
| 8 | **The gate has nine real settings:** 閂 bolted · 閉 shut · 開 two hands lift the bar · 問 ask · 聞 hear · 間 between · 閃 a flash · 閑 quiet · 閊 stuck | put anything in 門 |
| 9 | **Sun and tree.** 杲 sun above the tree: bright day · 杳 sun below it: dark. 東 east, "sun in the tree", is `tradition`: 1,900 years old and probably wrong | the hour changes as you drag the sun |
| 10 | **What a person carries on their head:** 光 light = fire · 見 see = an eye · 兄 big brother = a mouth, giving orders | the Lantern Folk ARE 光 |
| 11 | **名 name = evening + mouth.** The oldest dictionary (about the year 100): in the dark you cannot see each other, so you say your name. `tradition`: most reference works repeat it, but the one many people in Japan own (Shirakawa) sees meat and a prayer vessel at a naming feast. So: "the old books say". It also looks exactly like タ over ロ, Taro | the envelope |
| 12 | **Kanji are what cuts Japanese into words.** There are no spaces | the chicken ribbon |
| 13 | **雪月花, snow, moon, flowers:** the moments when you most miss someone, from a poem Bai Juyi sent a friend twelve hundred years ago (雪月花時最憶君) | the picture behind the Letter. Nobody explains it |
| 14 | **言の葉.** The preface to the *Kokinshū* (about 905): poetry has the human heart as its seed and grows into countless leaves of words | the Tree of Words |
| 15 | **Hiragana used to be called 女手, "women's hand".** Both signs are from Act I | a line for the river |
| 16 | **月がきれいですね** is known in Japan as a shy "I love you". (The anecdote behind it is doubtful, so we don't tell it.) | Nagi and Gama, line 7 |
| 17 | **あぶり出し:** writing in mandarin juice that appears with warmth. Real: known in Japan since about the Edo period, for play and for fortune slips, and a children's game over the brazier. The Post Office still suggests it for cards. No season word that we could find, so "old" is true and "winter custom" stays unsaid | the envelope |
| 18 | **指差喚呼:** Japanese train crews really point and call ("〜、ヨシ！") | Chika |

---

## 2. Wrong Japanese that keeps coming back

- **水は高い = "water is expensive".** 高い is tall/high for mountains, trees, bridges, clouds, the moon. For water, flowers, paper, people it can only mean expensive (`twist: 'price-tag'`). For the water level use 川は 大きい → 小さい.
- **好 alone is not a word.** The word is 好き. 好 alone is a picture (Act I), never a sentence.
- **すき takes が, not を.** ねこは さかなが すき.
- **問 and 聞 are not pictures of a mouth or an ear at a gate.** 門 lends its sound. Playful wording only.
- **つ/ツ from 川, ト from 止** and a few more are disputed (`ORIGIN_UNCERTAIN`). No stories on them.
- **人 is not two people leaning on each other.** One person, from the side.
- **きました, のみましょう:** in kana, "あなたはきました" can be misread as "you threw up", so the Letter writes 来ました. のみましょう is fine in kana.
- **思う, 想う** are not needed any more. 思 = head + heart stays as an extra.

---

## 2a. The two voices (`src/lang/voices.ts`)

One row for each of the 121 kanji, read by two people (28 December). Tests: `test/lang-voices.test.mjs`.
- **What a Japanese child learns first and a beginner needs**, nothing rare. A sign that in practice has one voice has one: 川 (*sen* lives in 河川), 耳, 傘, the signs made in Japan, the trees.
- **"Alone" is only said where it is true.** 本 門 天 茶 台 金 stand alone with the sound from China ("alone and with others"). 電 仙 晶 閑 旦 and the counters 枚 冊 杯 匹 never stand alone. A bare 一 二 三 十 is counted *ichi, ni, san, juu*; *hitotsu, futatsu, mittsu, too* are "for things". 四 is *yon*, *yottsu*, *shi*. 金 is *kin*, gold; *kane* is money. 夕 is heard in 夕方.
- **Every sound from China has an everyday word that says exactly it.** When it changes there, the note says how ("here *san* softens to *zan*"). Irregular words (明日, 大人, 一人) are never an example; where the game shows them, their note says that no sign says its own sound there.
- **An example never gives a riddle away.** A word of the game stands on a page only when she has found it (火山 is the answer of a riddle in I-3: until then 山 shows Mount Fuji and 火 Tuesday; then both pages are complete), and another sign of the game only when she knows that one. So nearly every row ends in a plain everyday word that may always stand there; the page shows the first two that are allowed (`mayShow`, `wordsNow` in `src/ui/voices.ts`).
- "Alone the Japanese word, with others the sound from China" is a rule of thumb. The notebook says so once, at the foot of the first page of words, and says there, too, that numbers often do it the other way round. ("In company", the first wording, was read as "in a firm": two players, 29 December.)
- **Same sound, different sign:** 日 火 灯 are all *hi*, 橋 箸 are both *hashi*, and those are all pairs among the 121 (`soundsLike`; a test names them). Under the voices of such a sign stands one line about the others that she knows already, for whoever thinks she has mixed something up.
- **Numbers** stand side by side in their order on the page of their place, and each of them says that one counts with the sound from China. 四 says why it does not: *yon*, because *shi* sounds like an unlucky word (死).
- 手紙 and 大好き are neither an example nor explained here, not even by accident: 手 has 歌手, 紙 has 和紙, 大 has 大学, 好 has 好物.

---

## 3. The twist, language side

`手紙 = てがみ = letter`. The fair ladder: 手 (I-5) · raindrops (II-2) · かみ = 紙 paper, after hair and a god (II-2) · おりがみ, a word she already knew, so -gami is paper (II-2) · はな+ひ = はなび (II-F, the full rehearsal) · て = 手 (II-2) · IV-3: two drops off て**が**み leave て・かみ.

The double sentences, all correct in **both** readings (`LINES`, field `double`):

| Japanese | She thinks | It is | Why it works |
|---|---|---|---|
| てがみが いる！ | Tegami is here! | A letter! (alive, or: a letter is needed) | いる: be there, for the living; 要る: be needed |
| あなたの てがみ？ | Your Tegami? | Your letter? | |
| いいえ。てがみです。 | No. That's Tegami. | No. It's a letter. | |
| てがみは よみましたか。 | Has Tegami read it? | Have you read the letter? | は marks the topic, which may be the reader or the thing read |
| おおきい はしですね。 | What a big bridge. | What big chopsticks. | |

**Until the word is found** (STORY §1.5, beat 7): "Tegami" is a name; `joinKanji(['手','紙'])`, `fuse` and the pool stay silent about it; it is not a page of the book; 大好き is not listed anywhere, ever. Tests guard all of this.

---

## 4. Curriculum by place (v3)

`core` = a puzzle or the Letter needs it, `extra` = a true bonus. **L** = in the Letter. Bold kanji = the lock that only she can open. "Spine" = where a Letter word lives until its own place is built.

### Act I, Stone: the riddles are about meaning only (both voices stand on the card and in the notebook, rule 5)
| Place | Core | Extra | Joining |
|---|---|---|---|
| I-1 Trailhead | 山 川 木 人 大 L · 一 二 三 on milestones (一 L) · 書 on the handle of her brush L | 石 岩 | 山 + 石 |
| I-2 Sun and Moon | 日 月 L 火 水 明 | 杲 杳 東 炎 晶 明日 | 日 + 月 |
| I-3 Grove | 林 森 L 休 · *echo:* 木が林に、林が森になる。 | 本 仙 火山 **休火山** 休日 森林 | 木 + 木 (+ 木), 人 + 木 |
| I-4 Terraces | 田 力 男 女 子 好 L (spine: I-5, the child hugs the gate) | 畑 犬 水田 男子 女子 | 田 + 力, 女 + 子, 火 + 田 |
| I-5 Great Gate | 門 口 耳 手 L 問 聞 間 開 | 閂 閉 閃 閑 閊 人間 水門 火口 人口 | anything in 門 |

Never offer 女女女 or 男女男: real characters with ugly meanings. `fuse()` refuses them politely.

### Act II, River: the sounds are needed now, kanji become her private key
| Place | Sounds and words | Kanji lock | Joining |
|---|---|---|---|
| II-1 Ferry | き かわ つき にわ かに かさ わに かめ め · あなた の が は へ ひとつ L · いきましょう · *echo:* 山は高い。川は大きい。 | old stones 木/き 川/かわ 月/つき give the first sounds · **上 下** on the crank, 川上 upstream, 川下 downstream | 鳥 + 山 = 島 |
| II-2 Echo Pools | free spelling, ゛ and ゜ · この おおきい ちいさい さむい です L · おりがみ | **雨 紙 橋 花**; 手 finds its sound て | 木 + 喬 = 橋, 雨 + 云 = 雲, 雨 + 下 = 雫 |
| II-3 Paper Theatre | を に と, verbs, すき · だから でも また よむ かく よる なか ある いる L · もり はやし ひと ひ L | **来** calls the next puppet on L · **朝 夜 雪** on the beam set the scene · 好 in the frame | |
| II-4 Two Chickens | は is "ha" inside a word and "wa" alone · はきもの / きもの · にわ とり にわとり が いる · ふたつ みっつ | **庭** 二 **羽 鳥** on the ribbon | 二 + 羽, 庭 + 鳥, 口 + 鳥 = 鳴 |
| II-F Fireworks | はなび · the whole table of signs · きれい ね よみましたか L (spine: end of II-3) | 花火, the other way round 火花 sparks | side by side |

### Act III, Lantern: the same sounds with corners
| Place | Words | Kanji lock | Joining |
|---|---|---|---|
| III-1 Cable car | スタート ストップ ドア ライト ベル | 火 on 人 = **光**; under the stickers 開 / 閉 | 火 + 人 |
| III-2 Shop street | カメラ ピアノ コーヒー ホテル L | イ is the 亻 of 休: take the lamp out and 木 is left (`LAMP_IN_KANJI`, history) | |
| III-3 Robot | ロボット, sound words | sockets 口 手 **目 心** | 目 + 人 = 見, 口 + 人 = 兄 |
| III-4 Market | メリークリスマス L *echo* · her name (`marketSet`) · コーヒー のむ (spine) | sizes **大 中 小** L · 一つ 二つ 三つ · **売 言 読** L **夕 名** | 言 + 売 = 読, 夕 + 口 = 名, 日 + 生 = 星 |

### Act IV, Summit: almost nothing new, everything together
| Place | New | Joining |
|---|---|---|
| IV-1 Four Seasons | 春 夏 秋 **冬 今** L 氷 · なる L · *echo:* 言葉は小さい葉。一つ、また一つ。 | 木 + 春 夏 秋 冬 = 椿 榎 楸 柊, 水 + one mark = 氷, 禾 + 火 = 秋, 木 + 花 = 椛 |
| IV-2 Steles | 高 L 低 (spine: first stele in IV-1) | 山 + 上 + 下 = 峠, 風 + 木 / 止 / 巾, 山 + 風 = 嵐, 日 over a line = 旦 |
| IV-3 Elders | 葉 言葉 手紙 言います L | 言 + 葉, 手 + 紙 |
| IV-4 Tree | 大好き: nobody teaches it. 大 + 好き | |

**The interface learns with her** (STORY and UI may use it): once a kanji is confirmed, its button carries it. 休 pause · 開 閉 the book · 書 brush · 見, later 読 look, read · 上 下 pages · 大 中 小 text size · 明 brightness.

---

## 5. Joining signs (`FUSIONS`, `fuse()`, `joinKanji()`)

`fuse(parts, layout?)` melts pieces into one character. `joinKanji(chars)` finds real words made of whole characters side by side (火山, 休火山, 明日, 花火). `fusionsUsing(parts)` says what could still become of what she holds. `partStrokes(char)` tells the ink engine which strokes belong to which part.

| Truth | Characters |
|---|---|
| history | 明 林 森 休 男 好 間 (used to be 月 in the gate: accept both) 開 閉 閂 閃 閊 本 炎 畑 岩 雲 雫 鳴 光 見 兄 秋 冬 氷 椛 天 旦 凩 凪 凧 峠 庭 春 夏 朝 葉 思 書 低 杲 杳 晶 紙 箸 |
| tradition | 東 · 風 · 橋 · 名 · 前 · 嵐 · 仙 · 島 · 椿 榎 楸 柊 |
| playful | 問 聞 閑 花 雷 雪 星 灯 犬 金 売 言 読 夜 今 |

Checked against KanjiVG (parts, stroke counts) and against palaeographic notes for the ones people get wrong (光 兄 名 開 閉 間 閑 冬 夏 雪 思 朝 今 前). Two surprises: 夏 began as a person with the sun over their head, not as a dancer; 雪's "broom" was there for its sound.

---

## 6. Cipher sets for the River

- **The perfect triangle** か わ に: かわ river, にわ garden, かに crab. Each sign occurs in exactly two words. And にわ backwards is わに, crocodile.
- **The fishmonger** た こ い か: たこ いか たい かい こい. Five sea creatures from four signs.
- **The め family:** あめ かめ さめ こめ つめ うめ ゆめ まめ ひめ だめ.
- **One sign apart:** つき moon ⇄ ゆき snow · いす chair ⇄ りす squirrel · きんぎょ goldfish ⇄ にんぎょ mermaid ⇄ にんぎょう doll · にんじん carrot ⇄ にんじゃ ninja · ねこ cat ⇄ ねっこ root · ゆき snow ⇄ ゆうき courage.
- **Words inside words:** かわうそ otter holds うそ, a lie. きのこ mushroom, "child of the tree". たけのこ, "child of the bamboo". にわとり, "garden bird".
- `echoSpellable(tiles)` tells which of the 172 pool words a set of tiles can spell; `echoAlmost(word)` finds near misses.
- **Words she knew before she came** work too: sushi, ninja, samurai, kimono, emoji, origami …

---

## 7. Grammar (`readSentence`, `play`, `carve`)

She discovers each by changing one tile. The engine answers every row of tiles with either who does what (`scene`) plus an English line, or one kind hint and the tile that is stuck. 40 tests, 30,000 generated rows.

1. **が does it, を gets it done to it.** Swap the particles, swap the fates. **Swap the order and nothing changes.**
2. **に** is where it is aimed: いぬに のる, ねこに あげる, はこの なかに いる.
3. **は** "as for": takes over the job of が or を. さかなは ねこが たべる. **も** the same, plus "too".
4. **の** ties two words: ねこの かさ. **と** "and" between two words, "together with" before the action.
5. **X は Y です. X は** *adjective*. **Y の 上/下/中 に X が ある/いる. X が Y に なる.**
6. Anything may be left out: たべる。 is a whole sentence. Silly is not wrong: りんごが ねこを たべる.

`twist` marks sentences the scene should play with: `comes-alive` (thing + いる) · `goes-stiff` (being + ある: a stuffed one) · `price-tag` · `self` · `odd` (correct, but nobody says it: let the stone grind and do nothing).
Ready-made stele pairs that stay natural when one word changes: `STELE_PAIRS`. The last stele of the game: `LAST_STELE` (手紙が ある → いる).
Two sentences never to forget: きつねは あなたが すき · あなたは きつねが すき (`TENDER`).

---

## 8. The Letter (`src/lang/letter.ts`; meaning and staging: STORY §5)

> {name}へ / アナタへ
> 冬の夜に、この手紙を書く。
> 山は高い。川は大きい。
> でも、あなたは来ました。
> 言葉は小さい葉。一つ、また一つ。
> 木が林に、林が森になる。
> 今、あなたの中に森がある。
> 月がきれいですね。
> ⟪この手紙を読む人は、あなたです。
> だから、言います。
> あなたが大好きです。⟫
> さむいですね。コーヒーをのみましょう。
> メリークリスマス。
> {name}より / あなたが好きな人より

- What is true of the world is plain (山は高い), what is said *to* her is です・ます. Deliberate, and natural.
- No "I" anywhere. Japanese does not need one.
- **アナタへ:** second opinion on my own verdict: あなた is normally hiragana; katakana gives it a hand-stamped, voice-like tone, as in songs and comics. Fine for lantern people and a mysterious envelope.
- **Name + へ without さん** is how you write to someone you love. Up to eight kana: `envelope(name)` returns the signs with beats and vertical forms.
- **あなたが好きな人より** is truly ambiguous: "from someone you love" (what most readers see first) and "from someone who loves you".
- `letterProof(places)` lists where each of the 69 words was met. It passes for the spine and for the full game. If a scene drops a Letter word, the test fails: move the word, don't lose it.

---

## 9. Writing from top to bottom

The Letter, the envelope and old stones are vertical, columns from right to left. `verticalForm(char)` says what to do:
- `bar`: ー turns into an upright stroke (also 〜 … 「」).
- `small`: ッ ャ ュ ョ ィ … sit in the **upper right** of their cell, not at the lower left.
- `corner`: 、 and 。 sit in the upper right corner.
- Furigana stands to the **right** of the kanji.
- One vertical sign with ー should hang in the market before she reads her name.
Horizontal: shop signs, the control panel, the theatre, the pool.

---

## 10. Map of `src/lang`

| File | What |
|---|---|
| `kana.ts` | both tables: romaji, row, column, marks, strokes, origin, twin; `withRaindrops` `withBubble` `plainOf` `toHira` `toKata` `verticalForm`; twin shapes, look-alikes, kana that look like kanji |
| `kanji.ts` | 121 kanji: meanings, readings (the first one is THE sound), parts, layout, truth, story, note; `fuse` `partStrokes` `fusionsUsing` |
| `voices.ts` | what every kanji says alone and with others, with everyday words: `voicesOf`; `soundsLike` `COUNT_SIGNS` (§2a) |
| `romaji.ts` | `toRomaji` `toBeatRomaji` `beats` `particleRomaji` |
| `words.ts` | core vocabulary with the homes of picture and sound; `joinKanji`; `SPINE` |
| `echo.ts` | 185 pool words; `echo(kana, stone, times)`, `echoAlmost` (words one sign away), `echoSpellable` (what a set of tiles can spell) |
| `loanwords.ts` | 181 foreign words with origin and surprises; `drawn` = the pool the artists draw |
| `names.ts` | about 1,950 names in eight languages and a few others, rules for the rest, override; `toKatakana` `nameReadings` `coverWords` |
| `market.ts` | `marketSet(name, build)`, words hidden in signs (`hiddenIn`, `SIGN_WORDS`), `LAMP_IN_KANJI`, order slips |
| `sentence.ts` `theatre.ts` `steles.ts` | the sentence engine and its two sets of tiles |
| `ribbon.ts` | the garden ribbon: `cutRibbon` `ribbonSolved`, chickens, plums, the gate sign |
| `letter.ts` | the Letter, envelope, signature, the last stele |
| `lines.ts` `phrases.ts` | who says what; ready phrases; sound words; the cast |
| `curriculum.ts` | places in order, `newIn(place)`, `letterProof(places)` |
| `blind.ts` | blindfold shuffle |
| `bamboo.ts` `shiritori.ts` `counting.ts` `till.ts` | the long ways round, §13 |

Tools: `node tools/lang-list.mjs` writes `docs/LEDGER.md`; `node tools/lang-list.mjs --check [files]` lists Japanese that is not on record. After adding a sign run `node tools/strokes.mjs`, or the brush has no strokes for it and a test fails.

**How sure are the `history` labels?** All of them have been looked up, one by one (23 Dec, sources in `REVIEW-JA.md` §4).
- *Main source:* the character database of the Chinese University of Hong Kong (漢語多功能字庫), which weighs the scholars against each other; then Shuowen, Shirakawa's 字通, Dong Chinese, Wiktionary. For the signs made in Japan 畑閊椛峠凩凪凧: Japanese dictionaries.
- *Changed by that check:* 名 and 前 are `tradition` now (the old explanation is not the only one), 閑 is `playful` ("quiet" is a borrowed meaning), 嵐 is `tradition` (the joke of a poem from about 905; in China the sign means mist).
- `tradition` = the classic explanation, where a reference says otherwise or calls a part only its sound, or where it is not settled: 石東仙島橋椿榎楸柊風名前嵐.
- The notebook prints `story.text` without its label. So the wording has to carry it: `history` is said plainly, `tradition` says "The old books say" or "An old story", `playful` says "Think of" or "Looks like".

---

## 11. Blindfold mode

`#blind=1`. One fixed table for ink, canvas and DOM (`blindGlyph`, used by `core/blind.ts`). It keeps what a real player can see: か and が stay one sign with and without drops, small signs follow big ones. Kanji made of parts: renderers that can should draw `blindParts(char)`, the blind shapes of the parts in the same layout, so that a blind 林 is still twice whatever 木 is.
**Pass `exact`** (no shuffle) where the shape itself is the clue: I-1 (landscape = 山 川 木), the poses of the small stone, the groove 休, the gate 門, 光 見 兄 as figures, イ in 休, the twin shapes か/カ. Judge those separately with "which of six pictures does this sign draw?".

---

## 12. Review of the act designs

Filled as they land. **Rule:** if this list and an act doc disagree, this list wins.

**Act I (`act1.md`, read 07:22): the Japanese is right.** Notes:
- 山火 is a real but bookish word for a wildfire (everyday: 山火事). Fine as the joke with the reversed tags; the label says "wildfire". The remark "the last sign says what the thing is" is true in general.
- 山水 also exists: "mountain water" = a landscape painting. A free joke on the volcano's tag: the whole scene poses for a second.
- The week stones 月 火 水 木 金 土 日 are right (`WEEK`); 24 December 2026 is 木, tree day.
- 天の川 is written with its の: show it only in the notebook, not as a Stone Folk sign.
- ようこそ on the dark house works if it is an inn. A family house would not say it.

**Act IV (`act4.md`, read 07:34): the Japanese is right, and the sentences do what they say.** Answers to its questions:
- 椿 榎 楸 柊 are in the data (`tradition`: in Japan these signs were given to the camellia, the hackberry, the catalpa and the holly). Red berries make 柊 the Christmas holly; the Japanese holly has white flowers in December and dark berries. For Christmas, red is right.
- **The spring-and-hammer toy: not 川 → つ / ツ.** Scholars disagree (川 or 州). `ONE_STONE` (女 加 己 天 毛 利 世: both tools work) and `ONE_CHIP` (三 八 千 二: only the hammer, the spring gives back a clean stone). Second stone in the sack: **天**, for テント and てぶくろ. Corrected in act4.md.
- 女 is also read め (乙女, 女神): true, so the "me" joke holds for the stone as well.
- 山の 上に 日が ある reads naturally as "the sun is above the mountain". お日さま would be a children's book. Keep 日.
- 葉言 is not a word and nothing rude hides in it. グーグー is normal for a snore and for an empty stomach. 中に たねが ある without の is natural.
- 春も 冬も ある: も … も is "both … and". The engine reads any number of them now (`GARDEN_SENTENCES`).
- 水は 大きい, 人は 低い and similar are grammatical but odd (`twist: 'odd'`). As toys with a visual joke they are fine; never as a solution or a ready-made inscription.
- こと + は = ことば is a second true rehearsal of the raindrop rule.

**Act II (`act2.md`, read 07:31): the Japanese is right, and three of its puzzles are ones every Japanese reader will smile at** (このはしわたるべからず, ここではきものをぬいでください, にわにはにわにわとりがいる). Answers to its questions:
- ねこの なかに つきが ある: natural for a moon inside a cat. つきが そらに かえる。: natural in a picture book.
- 火花 (ひばな, sparks) for 火 and 花 the wrong way round: real word, and it catches its raindrops too (はな → ばな).
- すももも ももも もものうち cuts as すもも・も・もも・も・もも・の・うち (`PLUMS`).
- All lines are in `lines.ts`, all new pool words in `echo.ts`, both ribbons in `ribbon.ts` (`cutRibbon`, `ribbonSolved`, `GATE_SIGN`).
- きみ is "you" and also "egg yolk", あし is "leg" and also "reed", にじ is "rainbow" and also "two o'clock": added as second results, free jokes.
- 林 森 人 日 on the beam: please make them certain, not optional (K1 with 木 beside an empty hook → 林 is perfect). The Letter needs their sounds: はやし, もり, ひと.
- Hearing は as "ha" inside はきもの and "wa" alone is the cleanest lesson on は anyone could wish for.

**Act III (`act3.md`, read 07:18): the Japanese is right.** Notes:
- Order board: 「スープ 大 一つと トースト 三つ」 is good slip style. Counting beyond nine is not needed, `orderSlip()` stops there on purpose.
- ロボット デス。 in katakana is exactly how robots talk in Japanese comics. (It was ワタシハ ロボット。; no ワタシ before the Letter.)
- イ out of 休 leaves 木: true (`LAMP_IN_KANJI`), and 仙 leaves 山.
- ホテル → ホタル needs テ swapped for タ, both exist on the panel.

---

## 13. The long ways round

Design: `EXPANSION.md`. Reasons and verdicts: `REVIEW-JA-3.md`. Nothing here is needed by the road or by the Letter; all of it is `extra`. What people say there is in `lines.ts` (`d2.*` `d3.*` `d3c.*` `d4.*` `d5.*`).

| Place | Its one idea | Ready in | Kanji with their first home there |
|---|---|---|---|
| a1d the quarry | one stroke more | `fuse()` is not used: a stroke is not a part | 太 (and 二 三 目 田 天 大 犬 本 氷 earlier than on the road) |
| a2d the bamboo | たぬき = without た | `bamboo.ts`: `HIDEOUTS` (48 things and their disguises), `mayWear()`, `TANUKI_NOTES`, `withoutTa()`, `COUNT_TO_TEN` | 竹 |
| a2e the weather house | 雨 is the hat of all weather; two drops make てんき でんき | `FUSIONS` 雲 雪 雫 雷, and 雷 + `TAIL` = 電 | 電 |
| a3c lost property | a thing is what you count it as | `counting.ts`: `COUNTERS`, `counted(sign, n)`, `LOST_THINGS`, `countsRight()` | 枚 杯 匹 傘 台 冊 頭 |
| a3d the night train | the last sign is the first sign | `shiritori.ts`: `CHAIN`, `dealCards()`, `near()` | 車 |
| a4d the tea house | the tail of the verb is the time | `till.ts`: `flag(stem, tail, who)` | 茶 |

**Rules that came out of the reading**
1. **A wrong label must be wrong in every sense.** かめ is also a jar, かさ also the top of a mushroom, しろ also "white", なし also "nothing". Whoever makes a puzzle out of wrong names asks `mayWear()`.
2. **In a note under the tanuki's face every た goes.** So no た may stand in it that has to stay (した, うた, また). And nothing that stands in the wood with its right name has a た, except where the た is the puzzle (たけ, ほたる, たから).
3. **しりとり without house rules:** no word that ends on ー, ッ or a small sign, the same sign exactly, no "nearly" among the wrong cards.
4. **Counters change their sound** (いっぽん にほん さんぼん). Never build one from pieces; take it from `COUNTERS`. 三羽 is さんわ here.
5. **ましょう is "let us".** Somebody else cannot do it with が. かえるが うたいます, but かえると うたいましょう. `flag()` does it.
6. **開けます (あけます), never 開きます:** that is two words in one spelling.
7. **"One stroke more" is play.** 目 and 田 do not come from 日.
8. In katakana, long vowels of Japanese words are spelled with ウ (シンコウ, ドウゾ), those of foreign words with ー (スープ).
9. No romaji on the screen that is an English word of the wrong kind: ポーッ would read *poo*. The engine says ポッポー (*poppoo*).
