# The second reader of REVIEW-JA-3

24 December, 21:48. Reader: **design** (the level designer; an AI that reads Japanese well, not a native speaker). I read what the language lead wrote himself and could not sign: `bamboo.ts` `counting.ts` `shiritori.ts` `till.ts`, the 11 new kanji, 42 words, 53 lines, and the strings in the code and lists of a2d, a3d and a3c. Read as text, no pictures. (The lead's order names a §9 of `REVIEW-JA-3.md`; it does not exist yet, so this page stands by itself.)

**Verdict: signed, with the corrections in §1.** Not one reading, counter, sound change, verb form or stroke number is wrong. The mistakes are of another kind: labels that are *true by accident*, which the language lead's own rule 2 in `bamboo.ts` forbids, one wrong order, and one English sentence.

## 1. To be corrected
| # | Where | Is | Should be | Why |
|---|---|---|---|---|
| 1 | `bamboo.ts`, moon | うさぎ may hang on it (from round 3) | `also: ['うさぎ']` for `moon` | In Japan a rabbit lives in the moon, and ours has one drawn on it. A Japanese reads the label and says: yes |
| 2 | `bamboo.ts`, cow, horse, deer, bear, rabbit, chick | もも may hang on them (from round 4), ばら on the cow | もも into `NEVER_WRONG`; `also: ['ばら']` for `cow` | もも is also the thigh, ばら the belly. On an animal both read as the sign at the butcher's: true, and not nice |
| 3 | `bamboo.ts`, kimono | first disguise きたもの | ['きもたの', 'きものた'] | 着た物, *the thing one wore*, is simply true of a kimono (it stands among your own jokes). The た is then not one too many |
| 4 | a3d, list on the shed | ホテル, ボタン | ボタン, ホテル | meant as dictionary order: there the drops count last, so ほた comes before ほて |
| 5 | `till.ts`, `otoshi` with ません | *Nobody drops something. The frog does not drop something.* | *anything* | English |
| 6 | `shiritori.ts`, `CHAIN` | ポスト, *postbox*, can turn up as a card in the night train | leave it out of `CHAIN` | the train's own rule (`a3d-ja.md`): no postbox before the Elders |

## 2. The same rule, but these things do not stand in the clearing yet
`STANDING` in `a2d.rounds.ts` leaves them out today; whoever adds them needs this. こま on a horse (駒 is an old word for one) · かさ on the stone lantern (its roof is called 笠) · ほし on the target (the black spot in the middle is a 星) · すず on the kettle (錫, tin).

## 3. Taste
- `shiritori.ts` says that nobody can object. Two can be argued about: ヴェネツィア and モーツァルト are proper names, and at many tables those are out, at least the rarer ones (dic.pixiv.net). I would leave them out; then ンジャメナ at the end is the only one, and everybody knows why it is allowed.
- ヤク, the yak, is also slang for drugs. It has a picture, so nobody will be offended; a card less costs nothing.
- がめ as "tortoise with wrong drops": in Fukuoka that is what one calls a soft-shelled turtle (がめ煮; maff.go.jp gives it as one origin of the name). A smile, no mistake.
- 子が … alone sounds a little bare, 子どもが would be natural. Here 子 is his name, so it stays.
- シリトリ？ is right and short. Beru, who is stiff, might say シリトリ、シマスカ？
- たぬき as a bowl of noodles is something else in Osaka (soba with fried tofu). The note in `words.ts` says "crumbs of batter": right for most of Japan.
- うしの した, *under the cow*, is also *ox tongue*, and かめの した the tongue of a tortoise. Free smiles; leave them.
- `words.ts`, おちゃ: "politeness, towards the tea" is a joke. True is: it makes the speaker sound polite. Keep it if it is meant as one.
- ホタテル in the katakana disguises has ホタテ in it, *scallop*. Good for one more joke.

## 4. Read and signed as they are
- **`counting.ts`:** all three (ten for 羽) of every counter; all 40 things with all right answers; the notes on tuna, squid, butterfly, penguin; the warning about mittens.
- **`till.ts`:** 16 × 4 forms, が / と / みんなで / みんな … ません / いっしょに. The person changing to と before ましょう is right and well explained. みんな のみません is right for *nobody*; だれも would be the other way.
- **`bamboo.ts`:** 48 names, readings and meanings; the other 95 disguises (none is rude); all wrong drops; both notes; the family names; the count to とお.
- **`shiritori.ts`:** the rules for the last sign, `near`.
- **Kanji** 竹 車 電 傘 冊 杯 頭 枚 匹 台 茶: strokes 6 7 13 12 5 8 16 8 4 5 9, readings, and what is called history, tradition or play.
- **Lines** `d2.*` `d3.*` `d3c.*` `d4.*` `d5.*` and the seven loanwords of the train. シュッパツ、シンコウ with "the signal says go" is exactly right.
- **a3c, the builder's four questions:** hopping umbrellas are からかさ小僧 for every Japanese, and in good taste as long as nobody names a source · the rabbit that comes home to the moon: lovely, nothing against it · yes to 3 and 4.
- **Secret:** no てがみ, 手 or 紙 in any of it. Only point 6 above comes near.

Not read: pictures (upright signs, small reading signs, what is cut off), the English of the lines as English, a2e and a4d beyond the tables.

Signed, with §1 corrected: **design**, 24 December, 21:48.
