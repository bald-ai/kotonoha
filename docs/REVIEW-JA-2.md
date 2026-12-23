# REVIEW-JA-2.md: the second and last reading of the Japanese

Second Japanese editor, 23 Dec, 18:47 to 20:00. **Contains the ending.** The first review (`REVIEW-JA.md`) read the documents and `src/lang`. This one read **what is in the game**: every Japanese string in the code (7,019 places, 441 different signs), and more than 200 pictures from play-throughs of all nineteen places. State of the code: main at 00a9397 (19:28). What changed after my first reading was read again, also the lines that others had not landed yet at 19:50 (only one is new: かわ？ ない！ in IV-2, right and funny).

*Done* = changed by me, on main. *Open* = somebody has to decide. *Taste* = the game is right without it.

**Verdict.** The sentences are right. No wrong particle, reading, counter, politeness level or romaji was found in anything anybody says or in any sign that the player reads, and the letter is natural and warm in every line. The two serious mistakes could only be seen in pictures, not in the code: the word of the whole game was spelled wrong on the big board of the last scene, and an old stone lady wore what in Japan is put on memorials for dead children. Both are gone. The weak spot was the machine that turns names into katakana: right for Czech, often wrong for English, German and Vietnamese names.

---

## 1. Findings, worst first

| # | Place | Now (before) | Should be | Why | |
|---|---|---|---|---|---|
| 1 | IV-4, the stand by the fire. `a4s3-set.ts` `tagFull()`, `a4s4.evening.ts` `touched()` | テガミ / **て かみ** / 手紙, from the discovery of the word to the very last picture, right under the banner てがみが いる！ | テガミ / **てがみ** / 手紙 | In IV-3 she takes the two drops off が herself: a good puzzle. But nobody put them back, so for the rest of the game the board shows a spelling mistake in the most important word. Now, when 手 and 紙 slide together, the slats close too and the drops are back. That is exactly the rule she has learned (はな + ひ = はなび): *when two words join, the second catches raindrops*. The puzzle and the last picture of IV-3 are untouched | Done `6f71547` (`joined()`), looked at |
| 2 | IV-3 and IV-4, the small stone's mother 女. `a4s3-things.ts` `mother()` | a stone figure with a **red** shawl with white dots, knotted under the chin | indigo with white dots | Red cloth round the neck of a grey stone figure is Jizō, who stands at graves of children. Every Japanese would see that first, in the happiest scene. STORY §2 forbids it already; the first review had found the same on the stone child of I-5. All other stone figures were checked: none wears red | Done `ef7d91e`, looked at |
| 3 | First guess for names. `src/lang/names.ts` | Chad ハト (= pigeon), Sean セアン, Keith ケイス, Cathy セイシー, Jordan ヨルダン, Heinz ヘインズ, Werner ワーナー, Ludwig ルドウィグ, Nguyễn ングイン, Thúy スーイー, Ewelina ユーエリナ, Vláďa ヴラダ, Eliáš エリアス … | チャド, ショーン, キース, キャシー, ジョーダン, ハインツ, ヴェルナー, ルートヴィヒ, グエン, トゥイ, エヴェリナ, ヴラージャ, エリアーシュ … | Her name stands on the envelope, on her badge, over the mountain and in the letter. 743 names added (table: 1,117 → 1,860), as they are customarily written in Japan. đ, ø, æ are found without their marks. Names that begin with ca, co, cl, cr, cu are taken as English, not Czech | Done `197b016` and the landing of this file |
| 4 | Her reply. `a4s4.answer.ts` `lay()` | words to trace stood in upright columns, but ー lay down and っ ょ sat at the lower left | ー stands, small signs at the upper right | Upright writing. She paints over these signs, so she would have learned it wrong with her hand | Done `7e30354`, looked at in a browser |
| 5 | `src/ui/learn.ts`, signs in place of English verbs | *buy*: 売 | (nothing) | 売 is *sell*; *buy* is 買. No button of the game says "buy", so nobody has seen it | Done `7e30354` |
| 6 | The giver's page, how a name sounds. `giver.ts` `spoken()` | ッ was always "t": アレックス *a · re · t · ku · su* | *a · re · k · ku · su* | ッ is the first letter of the sound that follows. ・ between two names is a dash now | Done `7e30354` |
| 7 | `docs/acts/act3.md`, `LANGUAGE.md`, `LEDGER.md` | ワタシハ ロボット。 | ロボット デス。 | the game says it right since 16:12, the documents did not | Done |
| 8 | The pencil font (Klee) in his form, where he types her name in Latin letters | has all Czech, Slovak, Polish, German, French letters; lacks đ ơ ư and the Vietnamese letters with a dot, a hook or two marks (ạ ả ầ ế ị ộ …) | for a Vietnamese name only: set the whole name in one font that has them | the browser takes the missing letters from another font, in the middle of the name. Has nothing to do with the Japanese | Open: ui, low |
| 9 | Name typed in Cyrillic, Greek, Chinese … | no guess, the envelope says アナタへ until he types katakana | fine; perhaps one line in the form: "Write it in Latin letters, or in Japanese ones" | he could think it is broken | Taste: ui |
| 10 | Paper lanterns that float on the river at night: II-4 (after the hens), II-F | some 40 white lights drift past | fine, or fewer | A Japanese thinks of 灯籠流し, the evening in August when the dead are sent home over the water. It is beautiful, fireworks belong to the same evening, and nobody will mind. But it is a farewell. Already said in the first review | Taste: lead, a2f, a2s4 |
| 11 | The letter, line 1 | 冬の夜に、この手紙を**書く**。 / *This letter **was written** on a winter night.* | as it is, or *This letter is being written on a winter night.* | The Japanese stands in the present, the English in the past (REVIEW-EN §8.3 has it the other way round). The passive is wanted: the first "I" is kept for *So I will say it.* Both are good; the second is closer and warmer | Taste: lead |
| 12 | Jirka → イルカ (and Míra → ミーラ) | | another spelling if he likes, he can type it | イルカ is what a Japanese hears and writes, and it is also the word for *dolphin*: "From Dolphin". Every Jirka in Japan knows that joke. ミーラ sounds nearly like ミイラ, *mummy* | Taste: whoever gives the game, if that is his name |
| 13 | 葉 on the tea caddy, IV-3 | | | In a shop it would say 茶. As a clue that 葉 is a leaf it is good | Taste, leave it |
| 14 | 中 on the order slips, III-4 | | | the notebook teaches なか (*inside*); as a size it is read ちゅう. Nobody reads it aloud in the game | Taste, leave it |

Judgement calls among the names, where Japanese writers differ: Xavier ゼイヴィア (also ザビエル), Esme エズミー, Niamh ニーヴ, Vera ヴェラ, Natalie ナタリー, Walter first ウォルター then ヴァルター, Hugo first フゴ (Czech) then ヒューゴ, Vincent first ヴィンツェント (Czech), Diệu ジウ, Ngân ンガン (the usual ガン is also the word for *cancer*). Of a name in two languages both spellings are offered.

---

## 2. The letter, once more

Read as the letter of a man to his girlfriend, in the code (`letter.ts`, `a4s4.layout.ts`) and on the page (`a4s4-letter`, `ui/letter.ts`).

| Line | Judgement |
|---|---|
| 冬の夜に、この手紙を書く。 | Plain form, like the first line of a diary or a story. Good. See finding 11 for the English |
| 山は高い。川は大きい。 / でも、あなたは来ました。 | Plain for the world, polite as soon as he speaks to her. That change is what makes it sound like a real letter. 来てくれました would be a little warmer, but くれました is taught nowhere: 来ました is right |
| 言葉は小さい葉。 / 一つ、また一つ。 | ends without です, as in a poem. 葉 with 言葉: the joke of the title |
| 木が林に、林が森になる。 | the first なる is left out, very Japanese |
| 今、あなたの中に森がある。 | clear and beautiful |
| 月がきれいですね。 | every Japanese knows what this means between two people |
| この手紙を読む人は、 / あなたです。 / だから、言います。 / あなたが大好きです。 | 大好きです, not 愛しています: the way people really say it |
| さむいですね。 / コーヒーをのみましょう。 | the best line. After the big word he offers something warm. ココア, おちゃ, ワイン, ビール all fit into the sentence |
| メリークリスマス。 | with ー upright and 。 as everywhere |
| アナタへ · あなたが好きな人より · マルティンより | あなたが好きな人 can be *the person you love* and *the person who loves you*; both are given in English |

Columns from right to left, 、。 upper right, ー upright, ょ small and to the right, furigana over the right signs (書(か)く, 読(よ)む, 大(だい)好(す)き, 手(て)紙(がみ)). 91 pairs of furigana checked by a script, none wrong. **Nothing to change.**

---

## 3. What was checked, and how

| Question | Result |
|---|---|
| Stroke data (`assets/strokes`, 474 signs) | number of strokes equal to the tables for every kanji and every kana. For 114 kanji (all of the game, and 五 to 十) and 99 kana I looked at numbered sheets: number, order and direction are right, also in the ones people argue about: 上 upright first, 耳 the right side last, 女 く ノ 一, 九 ノ first, 火 the two dots first, ヒ level stroke first and from left to right, ヲ two bars, then the sweep, も the hook first, せ the right side second. Signs she writes with her own hand: 山 木 日 月 雨 好 め と, and any leaf she copies in the theatre; the notebook writes every sign for her |
| Shapes | Japanese in both sources (KanjiVG strokes in the world, Klee One in the interface), the forms a teacher writes by hand: 門 糸 紙 言 葉 雨 花 来 冬 羽 with Japanese strokes, no Chinese forms. 令 食 空 青 are in the stroke data and right, but no place uses them; 辶 does not occur |
| Font of the interface | has all 441 signs that occur in the code and the whole of both kana tables, so also any name he types |
| Signs of the world without stroke data | none that is ever drawn |
| Evidence of the kanji puzzles | 明 休 林 森 男 好 間 問 聞 開 閉 見 名 読 売 言葉 橋 柊 椿 榎 楸 氷 光 花火 火花 火山 山火 休火山: all true. In the data every story is marked as history, as tradition or as a picture for the memory only, and the notebook adds the truth where the picture is only play. 名 is told as an old explanation, not as a fact |
| Romaji | every line of `lines.ts`, `phrases.ts` and every line a scene says by itself agrees with its kana. は へ を as particles are wa, e, o. A long vowel is written twice (koohii), the same everywhere |
| Sounds with several meanings | はし bridge, chopsticks, edge · はな flower, nose · くも cloud, spider · あめ rain, candy · かみ paper, hair, god · にわ garden, two birds · いる be there, need: all complete, all jokes work |
| Tongue twisters | にわにはにわにわとりがいる (one solution, 庭には 二羽 庭鳥が いる, 庭鳥 is the true origin of にわとり) · ここではきものをぬいでください (clothes, shoes, and the frog's third way) · すもももももももものうち (twelve signs) · このはしわたるべからず (Ikkyū) |
| Counters, dates, slips | 一つ 二つ 三つ, 二羽, コーヒー 中 二つと ケーキ 一つ · ココア 小 三つ · スープ 大 一つと トースト 三つ · アイス 一つ. The stamp of today's date is right for every day of the year |
| Upright writing | letter, envelope, badge, steles, signs, cover, tree of words, his page, her reply |
| Punctuation and spaces | 、。「」！？… full width everywhere, no half-width kana, no full-width Latin letters. Spaces between words in everything a beginner reads, none on the page of the letter, none in upright columns |
| Politeness | River Folk です/ます, Lantern Folk short katakana words, Stone Folk pictures only, robot デス, theatre as in a picture book, letter as above |
| Kimono | left side over right in the pool, the garden and the stones' clothes (in the code; in the pictures the figures are too small to see it) |
| Names | about 920 tried before and after. 122 Vietnamese ones against the customary spelling: 117 first guesses right, the other five defensible |
| The stage of II-3 | 97 sentences made by the machine at random, read one by one: Japanese, romaji and English agree, also the jokes with いる and ある (つきが いる: *…and it is alive*; さかなが ある: *…a stuffed one*) |
| Tests | `test/lang.test.mjs`, `test/lang-text.test.mjs`: 45 of 45. IV-3 and IV-4 played from start to end without a browser after my changes: 48 and 43 steps, no error |

## 4. What was read

**Whole files:** all of `src/lang` (kanji, words, letter, lines, phrases, ribbon, heard, kana, romaji, echo, loanwords, market, steles, theatre, sentence, names, curriculum, blind) and `src/game/strings.data.ts` (every English line of the game, for the Japanese in it and for what it claims about Japan). **Every string with Japanese in it:** `src/game` (lamps, signs, stones, pool, theatre), `src/ui`, `src/fx`, `src/chars`, `src/kit`, `src/ink`, `src/audio`.

**Every Japanese string in `src/scenes`:** prologue · a1s1 a1s2 a1s3 a1s4 a1s5 · a2s1 a2s2 a2s3 a2s4 a2f · a3s1 a3s2 a3s3 a3s4 · a4s1 a4s2 a4s3 a4s4 a4s4-bend a4s4-letter a4s4-home, with the free lines that are not in `lines.ts` (II-2: あめ！ かみ… ありがとう。 おりがみ はし… かさ！ かみです。 · III-1 with a full mouth: …オア！ …アイト！ …ウタート！ …オシ！ · III-4: ハイッテマス！ ワッ！ メリー… クリスマス！ · II-1: る！ か！ え！) and the strings that are put together at run time (order slips, station signs, date, steles, answers of the pool, sentences of the theatre, the envelope, the signature).

**Pictures** (taken today by the bots of the others, 9 to 45 for each place; small signs far back in a picture I know only from the code): prologue, I-1 to I-5, II-1 to II-4, II-F, III-1 to III-4, IV-1 to IV-4. Taken by me: the garden stone of IV-1, the last picture of the game twice, her reply, the notebook (words, both tables of sounds), the letter on his page. Also the cover, the settings, his page, and nine names on envelope, badge and sky.

**Not read:** the development scenes (`_kit_*`, `_voices`, `_ink`, `_fx`, `_example`) and `src/ui/demo`: they are not in the game.

## 5. What I am not sure of

- Two labels at the fire of IV-3 have lost their first sign: ［　］ント and ［　］ぶくろ. Putting テ and 手 back is an extra, and whoever does not do it still has the two torn words at the edge of the last scene. As a joke (both missing signs are heard *te*) it is right; the world would look more healed if they were whole after the word is out. For a4s3 and a4s4 to decide.
- Pitch accent is not taught and not claimed anywhere, and the notes of the kana are a melody, not an accent. はし (bridge) and はし (chopsticks) sound the same in the game. In Tokyo they differ. That is a simplification, not a mistake.
- Whether 山 with its three peaks, 門 with its two doors and so on "are" pictures is as certain as such things get. For 好 and 名 the scholars disagree (first review, §4), and the game says so only in the notebook. For a beginner that is the right place.
- The rare trees 椿 榎 楸 柊 of IV-1: the split into season and tree is a Japanese joke of long standing and right for all four. 楸 is a tree most Japanese could not name.
- I did not hear anything. Whether the voices sound like their folk is somebody else's judgement.
