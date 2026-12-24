# The ten weakest puzzles, and one change for each

Read for this, on 24 December 2026: all 123 rows of the puzzle ledger (`dry.mjs`, run of 18:12), `docs/GOALS.md`, the play files, the act documents, and the notes of the testers of Acts I to III. **I found no notes of a player for Act IV, so points 6 and 10 stand on my reading alone.** I have not built or played any of these changes.

"Weak" here means one of three things: the same as before · nothing to think · only carrying. None of the ten is broken. Most of them have a lovely ending; what is missing is the moment before it, in which she wonders.

**What they have in common.** The place shows the answer before it has asked the question (the logs already have eyes; the one hook takes the one light). Or it asks the same question again. Or "yes" comes a minute after the good idea. So every change below does one of three things: a second possibility, a new question to the same words, or an answer at once.

| Order | Puzzle | Now | One change | Size | Whose |
|---|---|---|---|---|---|
| 1 | III-4 `gifts` | door to door with a box | whoever she walks up to says his name | S | a3s4 |
| 2 | III-2 `upper` | the ritual of the lower street again | every door answers at once: he does what his sign says, with what she brought | S | a3s4 |
| 3 | III-4 `stalls` | the same four words, the same four pictures, third time | the signs hang already, each with one letter missing | M | a3s4 |
| 4 | II-1 `wani` | one click on the only thing there | two heaps of four logs, two boards: one is wood | M | finish1 |
| 5 | II-3 `moon` | 来 once more | the stand asks: *who?* | S to M | finish1 |
| 6 | IV-3 `tea` | one click on the kettle | she pours for the three, and cannot pour for herself | S | a4s2 |
| 7 | II-1 `ki` `kawa` | one light, one hook, twice | both lights and both boards at once | S | finish1 |
| 8 | I-3 `r1 r2 r3` | the same leaf into three rings | one ring; the second and third 木 go to the word over the tree | S | finish1 |
| 9 | III-1 `car2` | the same panel, press and watch | Chika's mouth is full: now *she* says the words | M | a3s4 |
| 10 | IV-2 `p7` | down, put it back, up again | done from the summit, with the whole country as the board | S to M | a4s2 |

S = a few lines and one reaction, M = one new prop or a rebuilt step. If there is time for three: 1, 2 and 6.

---

## 1 · III-4 `gifts`: they never say who they are

**Now.** Four boxes, each with a name on it. She carries the box from person to person; each reads *her* label aloud and shakes his head. The tester needed four minutes for the first two boxes (26:41 to 30:41), with six wrong people and several hints of the fox: "This is not thinking any more, it's going from door to door", and: "What's missing: ONE moment where these people say who they are." (That they also turn and point at the right one is in the code, but nobody noticed.)

**Change.** When she comes near somebody with a box in her arms, that person turns his badge to her and says his name, large, for at least 1.5 s: **チカ。 · モカ。 · タロ** on the collar, and ワン！ Now two words stand side by side in the picture, the one on the box and the one on the person, and she reads. Those without a name (the couple, the children, the seller) shake their heads and point, as today, but the camera shows where they point.

**Why it is good then.** It is what the title of the place promises: *Say It in the Dark*. And it prepares the ending: after everybody has told her his name, Chika asks アナタハ？, and she is the only one who has not said hers.

**Wrong tries stay:** Taro runs off with every box. **Must stay:** Noel says nothing, he has his back to everybody. **Touch:** `a3s4.gifts.ts` (`to:*`, `wrong()`), the names only for `chika taro moka`; the fox does not sit on the dog while a hint points at him.

## 2 · III-2 `upper`: four good ideas and no answer

**Now.** Four signs she can read, four parcels with pictures, four walks, then the big switch. Exactly the ritual of the street below. "Again no reaction, I suppose the big switch is the test at the end."

**Change.** No waiting for the switch: the keeper takes the parcel in at once and does what **his sign** says with what **she brought**. The sign says ブーツ and she brought bananas: he puts the bananas on his feet, walks three steps, and pushes them out again. Right: his window lights up and he does it properly. The switch at the end only gives light to the whole hill.

**Why it is good then.** Every pair of word and thing is a small joke that one can only understand by reading the sign, so wrong tries teach the word. Guessing works, too, but it is slower than reading, and nobody minds.

**Touch:** `a3s2.upper.ts`: the scene exists, inside `judge()` for a dropped parcel (`shop.it = box.id; s.obey(i)`); call it from `at(i)`, 2.5 s instead of 4.2. **Must stay:** the wave of light down the hill, the toy of swapped signs afterwards.

## 3 · III-4 `stalls`: the third time

**Now.** She has seen these four words in the cable car, brought them to four doors in III-2, and here she hangs them over four pictures. "I didn't have to think, it was 1 minute of walking to and fro. A bit bored here for the first time tonight."

**Change.** The signs hang over their stalls from the beginning, but the wind has taken **one lamp out of each**: ▢ナナ, ト▢ト, ▢キー, ブー▢. The loose lamps lie in the heap where the boards lie today. She clicks a lamp, then a hole; the lamp flies there, she does not walk.

**Why it is good then.** The first two times she had to *recognise* the words. Now she has to *know* them: the picture says what it is, and she says which sign is missing. It is also the middle step of a staircase the place already has: the arch (one hole, three lamps), the stalls (four holes, four lamps), the star (one hole, and the lamp is nowhere to be seen).

**Wrong tries:** the sign is read out as it stands, マナナ！, the keeper looks into his crate for a manana, shrugs, and the lamp hops out. (The arch does this already.)

**Rules for the lamp that is missing** (the words depend on her name): never ト, because the last joke needs it to be rare; never ー, ッ or a small sign; four different ones; one that stands only once in its word. A test should go through all sets the names can give. **Touch:** `a3s4.stalls.ts` (boards at `spot(i)` from the start), `Lamp.fly`, the wrong-lamp part of `a3s4.gate.ts`.

## 4 · II-1 `wani`: "nothing to think about; I just clicked the only thing there"

**Now.** Four logs open their eyes, swim into the way, and one click makes everybody bow. The surprise is given away before she does anything.

**Change.** Two ways upstream, and in each lie **four logs with nothing to tell them apart**. One board says **き**, the other **わに**. Nagi wants to go on and looks at her. She has known き since the first minute: that is wood, and wood does not move out of the way for anybody. So the other one is … not wood. She clicks it, and only then the eyes open.

**Why it is good then.** She reads a word she has never seen and knows something about it *because she can read the other one*. And the fright is hers.

**Wrong try:** at き Nagi pushes with the pole, *tok, tok*. The woodpecker lands and joins in. Nothing moves. **Touch:** `a2s1.cast.ts` `Crocs` (a second group that never wakes; `awake` stays 0 until the bow), `a2s1.flow.ts` `logs()` and `bow()`. **Must stay:** the bow, the teal flood. **To check:** one board more must not get in the way of `four`; language lead: is き right on a board beside four logs?

## 5 · II-3 `moon`: "come" again

**Now.** She has clicked the card 来 for the cat and for the fish. At night she clicks it a third time, and the moon comes. The nice idea (who is only about at night?) happened one step earlier.

**Change.** At night 来 alone is not enough. The bell rings, everybody looks left, looks right, and beside the card an empty nail begins to glow. **Who** is to come? She hangs **月** there.

**Why it is good then.** It is her idea and not the stand's. The tester did it without being asked (hung up the moon, and was refused; since then the card turns over by itself, `onStand`).

**Wrong tries:** 日: far behind the mountain somebody snores. Anything else: the free show already has twelve visitors who look in, say who they are and go (`visitor()`). And a real Japanese one: 月 on the wrong side of 来 makes **来月**, *next month*. The moon looks over the mountain, nods, and goes away again. **To check by the language lead:** 来月 (らいげつ), and that two cards beside each other are read as a poster and not as a sentence. **Must stay:** 月 instead of 来 on the first nail still works.

## 6 · IV-3 `tea`: the thinnest click in the best scene

**Now.** The kettle sings, one click, four cups are full. Five seconds.

**Change.** Four empty cups. She fills them one by one: three clicks, and each of the three takes his cup without looking at the others. Then the fourth, her own. She lifts the kettle, and all three cough. **Nobody pours for himself.** She puts it down again and waits. One hand, then a second, then a third reaches for the same handle at the same moment, and they pull back, and then they do it together.

**Why it is good then.** The place is about three people who do not speak. This is the first thing they do together, one step *before* they find the word for it, and it happens because she left something undone. In her cup floats the leaf, as today.

**Easy:** if she clicks her own cup first, they cough as well, so the order explains itself. Nothing can go wrong. **Touch:** `a4s3-flow.ts` `tea()`: the cups become four clicks, the second half stays. The small stone pushes his cup, nobody sees him do it. **To check by the language lead:** pouring for others is good manners everywhere in Japan, strictest with sake; with tea it is a kindness, no law. The narrator should say nothing about it.

## 7 · II-1 `ki` and `kawa`: "It solved itself though"

**Now.** One light, one hook: it hangs itself at one click. Then the same with two lights.

**Change.** Nagi says both words before anything is hung: she points at the tree, き, and at the river, かわ. Both lights float in front of her, and both old stones stand there, 木 with one hook, 川 with two.

**Why it is good then.** It is still very easy (count the hooks, or look where the pole pointed), but it is a decision, and it is the whole idea of the act in one look: sounds go under the sign that means the thing.

**Wrong tries:** き on two hooks: it swings on one, the other squeaks. かわ on one hook: they push each other, わ falls into the water, *plop*, and Nagi fishes it out. **Touch:** `a2s1.flow.ts`: `this.ki` and `this.kawa` become one set of two (`judge: 'now'`), states 1 and 2 together; both boards are in the shot `pier` already. **Must stay:** the flood comes with かわ, so if she hangs that first, the willow gets its colour in the same wave.

## 8 · I-3 `r1 r2 r3`: three times the same hole

**Now.** Three rings of stones, three times 木, one or two seconds each. The rings give the answer away: there are three of them.

**Change.** After the first tree the other two rings are only moss. The tree has its word over its crown, 木, and beside it there is room. The leaf 木 goes **there**: 木 beside 木, the second tree jumps out of the moss, and the word is 林. And once more, on top: 森, and the whole forest.

**Why it is good then.** She builds the character with her own hand and the forest does the same, at the same moment. Each time gives more than the last: one tree, two trees, two hundred and forty. It is also what she learned one place earlier (日 beside 月 is 明), so she can find it.

**Wrong tries:** 人 beside the tree is 休, the word of this place: the fox lies down there and sleeps. 火: match, ash, as today. **Touch:** `a1s3.play.ts` `ringTree()`: `when` closes the other rings after the first tree, the ring of the first tree moves up to its crown and stays; `plant(i, 1)` already takes the next free spot. 林 and 森 from the bag keep working. **Must stay:** the three trees stand as in 森.

## 9 · III-1 `car2`: the same panel once more

**Now.** Shut, light, start, as five minutes ago. The words stand in another order and Chika says only their ends ("Nice little twist"), but the hand does the same thing at the same places.

**Change.** Turn it round. In the first car Chika said the word and she pressed the thing. Now Chika has toast in her mouth: *mm! mm!* She points, and the thing blinks. The words hang apart from their things in a row under the ceiling, and **she clicks the word**. Its letters light up as they did for Chika's voice, and the thing obeys.

**Why it is good then.** She is the conductor now, and she says the words. In the first car the tester clicked on the words, too, and nothing happened; here it is right.

**Wrong tries:** every word obeys, whatever Chika meant: ベル rings and the fox jumps, ストップ makes the car nod. Right: Chika swallows, salutes, ヨシ！ **Touch:** `a3s1.board.ts` (`read()` for `car2` gets a `use`, the door needs its word again), `a3s1.moon.ts`. If there is no time, this is the one to leave out: people like it as it is.

## 10 · IV-2 `p7`: the last word of the mountain is an errand

**Now.** Sunrise, the whole country at her feet, and the river is dry. She rides down, takes one word out, puts the other in, rides up. She knows the answer; what is left is the way, 59 s in the ledger.

**Change.** She does not go down. From the summit the dry river itself takes the word: she clicks the boat on the sand, the strip of the river stone opens up here, and 大きい sails down out of her hand, smaller and smaller, three seconds, until it arrives. Then the water comes.

**Why it is good then.** For the length of the place the words were as big as she was. Now she writes on a whole country, and she sees all of it answer. The other words answer as well (高い, 低い), so the best view of the game is a toy for a moment.

**Touch:** `a4s2.model.ts` `reach()`: at the top, when the sun is up, `C` as well; the test that walks through all states says at once whether anything is stuck. `face('C')` is the boat then (`nagiAt`). The way down stays open for whoever wants it. **Not sure:** how large the boat is on a small screen; its click area should be the whole dry river.

---

## Looked at and left alone

- **Short, but they are breath and not puzzles:** I-4 `fist`, `lift`, `on` · II-4 `way` · III-3 `handle`, `peg`, `shoulder` · IV-1 `islet` · IV-3 `drops` (two drops fall off が: it is meant to be one touch).
- **People were stuck there, and it has been repaired since the test:** II-2 `umbrella` and `this ha-shi`, II-3 `wood`, III-3 `bark`. They need a new player, not a new idea.
- **IV-1 `vines`** is long for one leaf (59 s in the ledger, a tunnel and a climb), but it is the fourth season and ends in the picture of the whole year. If a player finds the way there long, shorten the way.
- **Do not touch, they are the best we have:** III-3 `turn`, `light`, `heap`, `beat` · III-2 `gate`, `hut` · III-4 `orders`, `star`, `envelope` · II-4 `ribbon` · II-F both · I-1 the three looks.
