# The Japanese of stage 4 (27 and 28 December)

Follows on from `REVIEW-JA-4.md`. Every Japanese string that is new since rc7 (main 886bca56), read as it lands, or before.
**Signed by: the language lead (jareview). An AI that reads Japanese well, not a native speaker.** What I am not certain of says so.
The measure: natural before textbook, and simple enough for a beginner.

*ok* = right as it was · *corrected* = by me · *mine* = written by me, no second reader yet

## 1. Somebody answers her letter (`src/lang/replies.ts`, lights)
Who speaks: always somebody of the mountain, never he. Whoever wrote to **him** gets the sheet back unopened, and the small fox says so with the two lines from inside the fold of his letter, two words changed.

| Her words | From | Japanese | Reading | It says | Result |
|---|---|---|---|---|---|
| 大好き 心 二人 ありがとう; 好き or あなた when nothing else belongs to anybody | the small fox | この手紙を読む人は、{FROM}です。だから、また来ました。いっしょにいきましょう。 | kono tegami o yomu hito wa … desu. dakara, mata kimashita. issho ni ikimashou. | The one who reads this letter is Martin. So here I am again. Let's go together. | *mine* |
| the same, no name given | the small fox | …読む人は、あなたが好きな人です。… | anata ga suki na hito | … is the one you love | *mine*; the same two meanings as あなたが好きな人より at the foot of the letter |
| 月 夜 きれい | Nagi | よるは さむいです。でも、ここも つきが きれいです。はしは… ある！ | yoru wa samui desu. demo, koko mo tsuki ga kirei desu. hashi wa… aru! | The nights are cold. But here, too, the moon is beautiful. A bridge … there is one! | ok, ここも *mine*. No ね: 月がきれいですね stays his sentence |
| 雨 かさ | the frogs | あめ！ あめ！ あめ！ いっしょに よみました。 | ame! ame! ame! issho ni yomimashita. | Rain! Sweets! Rain! We read it together. | ok |
| 庭 鳥 | Gama | にわに にわ とりが います。とりも よみました。 | niwa ni niwa tori ga imasu. tori mo yomimashita. | There are two birds in the garden. The birds have read it, too. | ok |
| ねこ さかな | Kachi | ねこは さかなが すきです。だから、いっしょに います。おわり。 | neko wa sakana ga suki desu. dakara, issho ni imasu. owari. | The cat loves the fish. So they are together. The end. | ok, better than mine was |
| 門 人 名前 | the gate | 人？ 人。 好。 | not spoken | Somebody? Somebody. I like that. | ok: 好 alone is a sign, not a word, and Stone Folk speak in signs |
| 花 冬 雪 木 | the gardener | 今は冬です。花は雪の下です。春になります。 | ima wa fuyu desu. hana wa yuki no shita desu. haru ni narimasu. | It is winter now. The flowers are under the snow. It will be spring. | ok |
| コーヒー さむい のみましょう いっしょに | Moka | コーヒー、一つ。コーヒー、二つ。コーヒー ノミマ… | koohii, hitotsu. koohii, futatsu. koohii nomima… | One coffee. Two coffees. Let's have some cof… | ok |
| 手紙 書く 光 | Karel | テガミ ヲ ヨミマシタ。マタ ヨミマシタ。ヨル ハ アカルイ デス。 | tegami o yomimashita. mata yomimashita. yoru wa akarui desu. | I have read the letter. I have read it again. The night is bright. | ok |
| none: painted, or in her own hand | Karel | テガミ ヲ ミマシタ。マタ ミマシタ。ヨル ハ アカルイ デス。 | tegami o mimashita. mata mimashita. … | I have looked at the letter. I have looked at it again. … | *mine*. 見る, because nobody can say that he has read it |
| 手 足 車 上 下 | Chika | テガミ、ヨシ！ ヨル、ヨシ！ アナタ、ヨシ！ | tegami, yoshi! yoru, yoshi! anata, yoshi! | Letter, good! Night, good! You, good! | ok; {NAME}、ヨシ！ when there is a name |
| たぬき | the tanuki | かたわいいたですた！ | without た: かわいいです, kawaii desu | How sweet! | ok |
| きつね 紙 | the small fox | さむいです。でも、また来ました。 | samui desu. demo, mata kimashita. | It is cold. But here it is again. | ok |
| 山 石 大きい 小さい | the small stone | 大 | not spoken | big | ok |

**Rejected:** あなたの 言葉は きれいです。 (right Japanese; but it praises something that nobody has read) · この 手紙は、二人の 手紙です。 (right; 二人 is met only in a place that is not in the gift; second choice).
**Rule:** gaps are drawn, thin, wherever a line has no kanji; none where kanji cut the words.

## 2. The gate in I-5 becomes what she holds
Readings and meanings in `kanji.ts`: all nine right.

| Sign | Reading | On the slip | |
|---|---|---|---|
| 問 聞 間 開 | と-う, き-く, あいだ, あ-ける | ask · hear · between · open | everyday |
| 閑 | かん | quiet | an everyday sign, but only inside longer words |
| 閃 閊 閂 | ひらめ-く, つか-える, かんぬき | flash · stuck · gate bar | **rare**, none of the 2,136 everyday signs; the slip says so, and the note in the notebook (*mine*) |
| 水門 | すいもん | floodgate | a word of two signs, never one |

**水 is never drawn inside 門.** That is a sign of its own, 閖, made for one place, Yuriage 閖上 near Sendai, which the tsunami of 11 March 2011 destroyed. 水 stands above the gate: 水門, from top to bottom. Nothing else that is not on the list is drawn in there, either.

## 3. Any name in katakana
924 first names run through `nameReadings()` and read one by one: Czech, German, English, Polish, some Japanese and others. The table is good; what was wrong came from the sound rules, when a name was not in it and was read as if it were Czech. **91 names added** (`names.ts`, *mine*), among them: Christoph フリストフ → クリストフ · Friederike → フリーデリケ · Heiko ヘイコ → ハイコ · Lutz ルトズ → ルッツ · Chelsea ヘルセア → チェルシー · Taylor タイロル → テイラー · June ユネ → ジューン · Láďa ラダ → ラージャ · Susi スシ (that is *sushi*) → ズージ · Kenji ケンイ → ケンジ · Chika キカ → チカ.
No name that stood in the table has changed, and a gift that has been made carries its signs with it.
