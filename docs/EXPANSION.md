# EXPANSION: new places for a longer climb

Owner: level and puzzle designer, since 24 December, 18:25. **Spoilers for everything.** STORY.md owns the voice, LANGUAGE.md and `src/lang` own the Japanese, ART.md the look. This file owns: which places are new, where they fit, what one does there.
**The Japanese was read by the language lead on 24 December** (`REVIEW-JA-3.md`: every change with its reason; verdicts on the 27 questions in §8 here). It is corrected in this file, and it lies ready to use in `src/lang`: `lines.ts` (what everybody says), `bamboo.ts` (a2d), `shiritori.ts` (a3d), `counting.ts` (a3c), `till.ts` (a4d), kanji and words. New Japanese: `docs/design/<place>-ja.md` in your tree.
Coordinates: metres, x right, z towards the viewer, y up, she is 1 m tall. They are a start, not a law; only the lines **Must hold** are.

| § | |
|---|---|
| 1 | The frame: the long way round |
| 2 | The new places on one page |
| 3 | **a1d · One Line Short** (Act I), complete, with a brief |
| 4 | **a3d · Nothing Begins with N** (Act III), complete, with a brief |
| 5 | 5.1 **a2d · Nobody Came Looking** · 5.2 **a3c · One Cat, Flat** · 5.3 **a4d · Already Here** · 5.4 **a2e · Two Drops**: all complete, each with a brief and a toy that stays · 5.5 spare places in outline |
| 6 | Signs of the old places that come back |
| 7 | Order to build in |
| 8 | For a second pair of eyes: Japanese and facts |
| 9 | Just one more: the fourteen lights |

What the testers loved is the measure (act2.log, act3.log): a word that is a tool, a sign that becomes what it says, a joke that is the solution, "I READ it", colour coming back. What bored them: the same words to the same pictures again, no yes and no no, long walks, labels on top of things. **So every new place has: one thing to carry at most, everything in one picture, an answer to every click, and no task "hang the word on its picture".**

---

## 1. The frame: the long way round

### 1.1 The rule
Every new place is a **detour between two old places**: it begins where place A ends and leaves her where place B begins. Nobody walks back, nothing is behind a locked door, and whoever does not take it has missed no word she needs.

```
 A ──► the fork ──► B            the short way, as today
          └──► detour ──► B      the long way round
```

| Detour | After → before | Hour | Sign on the fork |
|---|---|---|---|
| **a1d** One Line Short | I-4 → I-5 | last light | 犬 |
| **a2d** Nobody Came Looking | II-3 → II-4 | night, moon | 竹 |
| **a2e** Two Drops | II-F → III-1 | storm, then lamps | 雨 |
| **a3c** One Cat, Flat | III-1 → III-2 | night, snow | 本 |
| **a3d** Nothing Begins with N | III-4 → IV-1 | deep night | 車 |
| **a4d** Already Here | after the end, from the window | after sunrise | 茶 |

### 1.2 The fork (one small scene for all of them, `fork.ts`)
When A calls `g.next()` and a detour lies there that this build has, she does not go to B at once but comes to a fork in the road: fifteen seconds, one picture, no puzzle.
- **What she sees.** The mountain path in the colours of the act, from slightly above. It splits at one old signpost with two arms (`signpost`, arch kit). On each arm stands **one sign: the sign of the place it leads to** (`sign` of the climb table: 門 one way, 犬 the other). So the choice is made by reading. The arm to B is the lower, wider, well-trodden road; the detour is narrow, climbs, and has one lit lamp.
- **What she does.** She clicks an arm, or walks. The fox sits on the post, looks down the narrow one, looks away. First time only: `fork.first`.
- **After the last place of an act** the fork wears the colours of the *old* act; the act card comes with B or with the detour's own place name, as always.
- **Never** a fork before IV-3 → IV-4, nor between III-3 → III-4 (Karel carries her there on his shoulder; nothing may come between "And you?" and "In the dark you have to say your name").

### 1.3 Old climbs and going back
- An old save knows nothing of forks. It lies on some place, finds it as it was, plays on, and meets the forks that are still ahead of her. Nothing to convert, nothing can lock.
- **The mountain page.** A new page in the notebook, and the same picture behind "Go on" on the cover: the whole mountain as one tall ink drawing with a small lamp for every place. Been there: lit. Heard of, not taken: a dark lamp with its sign beside it, and a slow blink. Ahead of her: not drawn (no titles of places to come, and never IV-4 by name). A click on a lamp: its name, its small print, **"Walk there"**. For climbs that began before today a detour counts as "heard of" as soon as she has finished the place before it. One line, once: `map.new`.
- **Going back does not cost anything.** `visit(id)` exists (`game.ts`). New: before it leaves, it remembers place and spot (`here.back`); `g.next()` at the end of a visited place, or "Back to where you were" on the mountain page, returns there. Places she has finished open in their finished state, in colour, with all toys working.
- A detour can always be left: the exit back to the fork stays open until its last picture, and the mountain page works from everywhere.

### 1.4 What it means in the code
*Built since 24 December, 19:10 (`src/game/climb.ts`, `game.ts`, `src/scenes/fork.ts`, `test/game-forks.test.mjs`, `test/fork.test.mjs`). Different from the plan: detours have a list of their own, `DETOURS`, so that everything that means “the road” still says `CLIMB`; every fork is a scene of its own, `<detour>-fork`, because light and shots belong to a scene; the road's arm says something she can read by then (山 before the gate, not 門). `tools/dry.mjs --all` = the road, `--all --detours` = everything. Which detours are in the gift: `tools/releases.json`, "detours".*
| Where | What |
|---|---|
| `src/game/climb.ts` | `PlaceDef` gets `after?: string` (= detour behind this place). `nextPlace()` skips places with `after`; `detourAfter(id, have)`; `nextPlace(detour)` = `nextPlace(its after)`. `climbOf()` keeps them **out**, `placesAll()` has them in (notebook, map, release) |
| `src/game/game.ts` | `next()`: back from a visit? → there. Else a detour after this place that she has not been to? → `fork`. Else as today. `here.back`, `here.fork = { from }`. `prepare()` ignores detours: **a detour may confirm a word earlier, it is never the only home of a word the road needs** |
| `src/lang/curriculum.ts` | new `SceneId`s at the end of the list with `extra`; `letterProof()` must pass with and without them |
| `tools/release.mjs`, `dry.mjs`, `bot.mjs` | list of places from `placesAll()`. `dry --all` walks the short way, `dry --all --long` takes every detour. Both must reach the window |
| Every old place after a detour | must play with the detour's words already known. Known cases: 目 in III-3, 大 in II-2, 田 天 本 (§3 and §4 say where) |

**The secret.** No detour has a post box, a letter, 手 beside 紙, or anybody who explains the fox. Everybody still calls it Tegami; nobody new says てがみ or テガミ at all. The voice says no "I".
**The Letter.** Its proof stands on the old places alone; detours only give its words one more outing (月 山 川 木 人 大 上 夜 来 ます ました ましょう …).

```strings
fork.first | Two ways. One is longer. It is not the wrong one.
map.title | The mountain
map.new | Some of these lamps were not here before.
map.go | Walk there
map.back | Back to where you were
```

---

## 2. The new places on one page

| | Place | In one sentence | The mechanic that is new | Only in Japanese, because |
|---|---|---|---|---|
| I | **One Line Short** | You carry one single brush stroke, and wherever you lay it down, the world becomes the next word. | One loose line and one loose dot, taken out of one sign and put into another | 二 三 · 日 目 田 · 大 犬 太 天 · 人 大: one stroke is a whole new word |
| III | **Nothing Begins with N** | Build a night train whose cars only hold on to each other when the last sign of one is the first sign of the next. | Dominoes made of words (しりとり, the game every child in Japan plays on long journeys) | no word ends the game but one with ン, because no word begins with it. Except one |
| II | **Nobody Came Looking** | A tanuki plays hide and seek and cannot write one sentence without his own name getting into it. | Taking a sign *out* of everything you read | たぬき is a *tanuki* and also "without *ta*": the best-known secret code of Japanese children |
| III | **One Cat, Flat** | In the lost property office a thing becomes whatever you count it as, and there is one cat. | Counters as tools: 一枚 makes flat, 一本 long, 一羽 gives wings, 一杯 fills a cup | Japanese cannot count without saying what shape a thing has |
| IV | **Already Here** | A tea house where every verb has a tail, and turning the tail turns the time. | One wheel for what, one wheel for ます · ません · ました · ましょう | the end of the verb says whether, when, and with whom |
| II/III | **Two Drops** | The weather house is two drops of rain away from being a power station. | A roof 雨 under which you cook weather, and then use it | 雨 is the hat of all weather; てんき with two drops is でんき |
| spare | **Twelve Is Not Twenty** | A hotel with a hundred floors and a lift with four buttons. | Numbers built from 一 二 三 十: order decides | 十二 / 二十 |
| spare | **The Left Side Is Wet** | Open a sluice, and whatever the water touches gets three drops on its left. | Water led through channels into signs | 立 stands, 泣 weeps; 羊 a sheep, 洋 the ocean |

Together with the main road (about three hours) the six come to about an hour and a half more.

---

## 3. a1d · ONE LINE SHORT (Act I, after the rice terraces, before the gate)

**The hook.** *It is only a line. Where you put it decides what the world is.*

**When she arrives.** Blank paper. An old quarry in three steps climbs from the lower left to a ledge on the right; behind the ledge a gorge full of mist, and behind that, filling the upper half of the picture, one long round hill. Everywhere stand slabs with huge signs, and on each of them one stroke is missing: a pale hollow in the shape of a line. On the slope of the hill somebody has laid out little piles of wood in two long rows. From here they are a sign: 人.
In the middle of all that white sits a small stone under a mop of moss with **a thick black line lying across his knees**: the only black thing in the picture. It is a brush stroke, one metre long, and it is solid.

**When it is in colour: the picture for the wall.** The last light. A band of apricot over a sky that is already blue, the first three stars. The hill is not a hill. It is a dog as large as a village, asleep with its nose on its paws, red maples for fur, one ear up; and on its flank, twenty metres high, burns the sign **犬** in small fires. Sparks go up between the stars. In the black corner of the picture, very small, seen from behind: a hat with a red scarf, a paper fox, a mop of moss with both arms in the air. Far down on the river one single lamp.

**Who lives here.** The small stone. This is his workshop; here he carves his very big words. As in I-1 one never sees him go anywhere: he is always already there. (That has to stay so: in IV-2 it is a joke that everybody can see him move at last.) His arms, his head and his stamp may move. Under the eaves of the shed hangs a rack for two very long, thin things. It is empty, and the wall behind it has two pale stripes. *(What hung there she finds out in II-2: the chopsticks. Nobody says anything about it here.)* A crow lives here, too. It collects round black things.
**What he wants.** Every autumn he writes his favourite word on the hill with fire, as big as he can, for somebody down at the river. This year he is one line short. He shows it with his whole body: points at the hill, stands like 人, looks at his arms, throws them wide: 大.

### 3.1 The mechanic: a stroke is a thing
- She has **one line** and later **one dot**. Never more. She carries the line over her head with both arms (like the shop signs in III-2, which everybody loved), the dot in her hand.
- A slab with a hollow takes it: one click on the hollow, and it lies in it, *tok*. The old sign and the line melt together (`fuse` look) and **the thing the sign belongs to is, at once, what the new sign says**. A click on the line takes it out again, and the thing is what it was.
- The hollows show themselves only while she holds something that fits (gold dust runs once round the edge). A hollow for a line is long, one for a dot is round. So there is never a list of answers, only places in the world.
- **Nothing is ever wrong.** Every place gives a real word, and every word does something. Some of them help.
- She can take the line out **from where she stands**, up to 12 m away. So she can always take it along, and never strand herself.

| Sign | + | Where | = | What the thing does |
|---|---|---|---|---|
| 一 | line | below | 二 | the brook has two stepping stones |
| 二 | line | below | 三 | the stairs have three steps |
| 三 | line | below | – | the slab shakes its head, the line slides off. `d1.four` |
| 日 | line | flat, inside | 目 | the sun disc opens an eye |
| 日 | line | upright | 田 | the disc is a field, seen from above, with rice |
| 大 | line | on top | 天 | the block floats up into the sky and hangs there |
| 大 | dot | between the legs | 太 | the block gets fat |
| 大 | dot | at the shoulder | 犬 | the block is a dog, five metres tall |
| 人 | line | across | 大 | she herself, for three seconds: big. Later the hill |
| 木 | line | at the foot | 本 | the pine is a book (secret) |

*What a Japanese would try (language lead):* "one stroke more, what is it?" is a riddle they know from school. All pairs above are right, and the hollows decide which of the possible ones exist here. Others they will think of: 一 + a standing line = 十, *ten* (ten stones, all the way down the brook: a present for whoever comes back); 日 + a line below = 旦, *daybreak*; 大 + a line lower down = 夫, *husband* (leave it out); 木 + a line on top = 末 or 未. It is always play: never say that 目 or 田 *comes from* 日.

### 3.2 The puzzles
**P1 · The brook (1 min).** *Clue:* a brook between her and everything else, one stepping stone in it, one line on the slab beside it, 一, and under the line a hollow. The small stone sits there with a line on his knees and holds it out to her. *Action:* take it, lay it under the 一. *Reward:* 二. *Tok*, a second stone comes up out of the water, colour runs down the brook. *Funny:* she clicks herself instead: the line lies across her shoulders, she is 人 with a line, and for three seconds she is as tall as the shed. Her hat gets caught in the pine. Then she is small again and looks round whether anybody saw it. (The small stone saw it. He stands there like 大 with his mouth open.) *Aha:* a line is one more.

**P2 · The stairs (1½ min).** *Clue:* stairs with **two** steps in front of a wall that needs three; the slab says 二, with a hollow. Her hands are empty: the line lies in the brook's sign, behind her. *Action:* take it out of there. The second stone sinks; she is already across. Lay it under 二. *Reward:* 三, the third step slides out of the wall, the wall gets its colour. Up. *Funny:* she takes the line along while she stands on the third step: the step goes back into the wall, she sits on the one below. Under 三 there is room for one more line: it slides off (`d1.four`). *Aha:* **I don't leave it. I take it with me.** (`d1.back`)

**P3 · The disc and the crow (3 min).** On the gable of the workshop hangs a round stone sun; its slab says 日 and has **two** hollows, one lying, one standing, crossing each other. On the head of a huge block on the ledge sits a crow with something small, round and black in its beak. *Clue:* the block's own slab says 大 and has two round hollows; the crow's thing is round. *Try one:* flat. 目: the disc opens an eye, looks at her, then stares at the crow, with one eyebrow. The crow stares back. (So: the crow.) *Try two:* upright. 田: green, then gold rice stands on the disc, and what comes to every field? The crow. It needs its beak for that, so it puts the dot down on the slab. *Action:* take the dot. *Reward:* the workshop in colour, `g.confirm` 目 and 田. *Funny:* with the eye open the crow poses. She reaches for the crow: it hops to the other end of the block, always one hop. *Aha:* the same line, lying down or standing up. **An eye watches the crow. A field feeds it.**

**P4 · Something big (2 min).** The block on the ledge is four metres of unfinished something. *Clue:* 大 on its slab, a long hollow on top, a round one at the right shoulder, a round one between the legs. The fox sits down exactly in the one at the shoulder: *it makes quite a good dot*. (The block's upper corner twitches like an ear.) *Action:* the dot at the shoulder. *Reward:* 犬. The block stretches, corners become ears, it shakes a hundred years of moss off itself, sits down, *boom*, and looks at her. `d1.dog`. Warm brown runs over ledge and shed. *Funny:* the dot below: 太, the block blows up like a rice cake until the slab leans over (`d1.fat`). The line on top: 天, the block floats up, a small cloud forms round it, the small stone sits in its shadow and looks up (`d1.sky`); take the line out, *boom*, and he sits two metres further left, exactly as before. *Aha:* one dot, and big is a dog.

**P5 · Fetch (3 min).** Now she stands on the ledge with a line in her hands in front of a dog that is five metres tall. It has seen the line. It cannot think of anything else any more. *Clue:* 人 on the hill has a long hollow across the shoulders; between here and there is the gorge. The small stone shows it: 大. *Action one:* click the hill: she throws. The dog leaps over the gorge, catches it (in its mouth the line is as long as a tree), stands in the middle of the hill, **and for six seconds the hill says 大**. The small stone throws up both arms: 大! 大! Then the dog brings it back and lays it at her feet (`d1.fetch`). *Clue two:* it was right as long as he stood still. *Action two:* throw again, and while he stands there with it, **take the dot out of his sign**. *Reward:* the dog is a stone again, and a stone stays (`d1.stay`). The line lies where it belongs, and below it sits the stone like somebody who enjoys the view. *No hurry:* he stands there six seconds, takes four more to turn round, and he does it as often as she likes; if she takes the dot at any other moment he becomes a stone wherever he is, dot in, and he goes on. *Funny:* throwing with no dog awake: the line falls into the mist; the crow brings it back and drops it on her hat. *Aha:* a dog brings things back. A stone does not. **I can choose what he is.**

**P6 · One spark (1 min).** *Clue:* the small stone holds up a cold torch in a ring. *Action:* the leaf 火, which she has had since I-2. *Reward:* **big moment one.** The sun is gone, the sky turns blue from the edge. A spark drifts over the gorge. Then the fire runs along the strokes **in the order in which one writes them**: across; down to the left; down to the right. Three strokes, three deep bells. 大, twenty metres high. All around it the hill comes out of the dark in red and gold. The small stone does not stamp now. He keeps quite still and looks down to the river (`d1.big`). There a lamp has stopped (`d1.lamp`). Five seconds of nothing but fire. Then the lamp goes on. *Funny:* 水 on the torch drips, 月 makes a pale torch by which a moth sits down, 木 is a torch with leaves.

**P7 · The hill (2 min).** The way on is on the other side of the gorge, and there is no bridge. She has one dot in her hand. *Clue:* at the right shoulder of the burning 大, high on the hill, a small round place has stayed dark. (Whoever looks long enough also sees: the ridge of the hill has always had two bumps like folded ears.) *Action:* the dot. *Reward:* **big moment two:** a small fire catches: 犬. For two seconds nothing. Then the hill breathes in.
Ears go up out of the forest. Stones roll. Somewhere far left a tail with thirty maples on it falls over and wags: red leaves over the whole picture. The hill lifts its head, yawns (the picture shakes, the fox blows away like a leaf and holds on to the scarf), sniffs at the ledge with a nose as big as the workshop. She bows. The small stone, who only ever wanted somebody to see it, stands before two huge friendly eyes and shows it one more time, quite small: 大. The hill wags. `d1.came`
Then it turns round three times, lies down, puts its nose on its paws, and one paw comes to rest right across the gorge. That is the bridge. (The stone that was a dog lies between its paws now, like a ball.) It sleeps before she is across. *Aha:* **the rule was true all the time. I only had to dare.**

**The last look back** is the picture for the wall. In I-5 the gate stands before her in the last evening light.

**The secret (½ min).** Left of the entrance a pine with a slab 木 and a hollow at its foot: 本. The trunk opens like a book: his sketches, one sign per page, each bigger than the last. On the last page two very long lines. The page is worn from looking at it. `d1.book`

### 3.3 What it teaches, and where it comes back
| Sign | Here | Later |
|---|---|---|
| 二 三 一 | become steps, by hand | II-1 counting, III-4 orders |
| 目 (new here, was new in III-3) | opens an eye | III-3: the third socket. She will say "I know that one": there it is a tool, so nothing is lost |
| 田 | a second time after I-4 | a2e: 雷 |
| **大** | *big*: herself, and the hill. The road tells the word only in II-2; there it gets its **sound**, and she learns *what* was big | II-2, III-4, IV-2, 大好き |
| 犬 | was only a secret in I-4 | IV-3 (one of the stones), credits |
| 太 天 本 | bonus | 天 IV-2, 本 a3c |
| 人 火 日 木 | old friends in new work | |

### 3.4 Lines
```strings
scene.1-d | One Line Short
d1.arrive | He carves very big words. Today he is one line short.
d1.line | It is only a line. It has not decided yet what it wants to be.
d1.back | You take the line with you. The step goes, too. That seems fair.
d1.four | Four used to be four lines. Then somebody got tired.
d1.fox | The fox sits down on the sign. It makes quite a good dot.
d1.fat | It is not bigger now. It is rounder.
d1.sky | It was very heavy. Now it has forgotten that.
d1.dog | Couriers know about dogs. They are usually smaller.
d1.fetch | It brings it back. It is a very good dog. That is the problem.
d1.stay | A dog brings things back. A stone does not.
d1.big | He writes it every autumn, as big as he can. Nobody down there can read it.
d1.lamp | On the river a small lamp stands still for a while. Then it goes on.
d1.came | He only wanted somebody to look.
d1.book | It is full of very big things. The last page has been read most.
goal.1-d.a | Get across the brook. The sign knows how many stones there are.
goal.1-d.b | The stairs are one step short. So is their sign.
goal.1-d.c | The crow has something round and black. Get it.
goal.1-d.d | Find out what the big thing up here wants to be.
goal.1-d.e | The word on the hill needs one more line. Get it over there.
goal.1-d.f | It keeps coming back. Make it stay.
goal.1-d.g | The torch is cold. Light it.
goal.1-d.h | The path goes on over there. You still have a dot.
pic.d1hill.a | It was a hill all day.
```

### 3.5 Music and sound
Key and instruments of the Stone act (struck stone, koto, low drum). **The tune is one note short:** a phrase of five notes with a rest where the fourth should be. Every time the line lies in a sign, that one note is there, as long as it lies there; take it out, and it is missing again. At the fire the whole phrase sounds for the first time, three deep bells for three strokes. The sleeping hill is one very low breath every six seconds, in time with the tune.
New sounds: a line laid in stone (`lacquer` + `tok`), a stone dog's step (`giantstep`, higher), a stone bark (one struck slab, deep), pyres catching one after another (`light`, rising), the hill's yawn (`deep` family). Everything else exists.

### 3.6 The fox
Sits on the loose line at once (it always sits on what one is trying to read). P4: sits in the right hollow. In front of the dog it plays dead, flat; the dog sniffs at it and sneezes. It keeps far away from the torch. When the hill yawns it holds on to her scarf with its teeth. Asked for help it carries nothing: it walks to the hollow and lies down in it, in the shape of the stroke that is missing.

### 3.7 Risks
| Risk | Answer |
|---|---|
| 大 is confirmed before II-2 | intended (§3.3). Builder checks II-2, III-2, III-4, IV-2 with 大 known; the word card in II-2 still brings *ookii* |
| 目 known before III-3 | same. The fox's step 2 there draws the eye anyway |
| She throws the line and does not understand what happened | the camera goes with the dog, stands still for the six seconds, `大` glints along the line in his mouth, and the small stone poses beside the lens |
| The dog is a lot of work | he only needs: sit, look, wag, crouch and leap, stand with the line, trot (seen from far), lie. Leaps are one arc, no gait on the slope closer than 30 m |
| A hill that becomes a dog looks like a 3D trick | it is a silhouette first: head, ears, paw and tail are parts that lay folded into the ridge from the first picture on. No morph: joints. Test the outline in both states with `tools/sketch.mjs` before any detail |
| 太 as a joke about bodies | it is a stone, and it is proud of it |

---

### BRIEF a1d (start here)
**File:** `src/scenes/a1d.ts` + `a1d.plan/land/lines/dog/hill/play.ts`, play file `test/play/a1d.txt`, lines from §3.4 into `docs/acts/detours.md` (only `docs/acts/*.md` is read by `tools/strings.mjs`). Place `a1.quarry`, climb row `P('a1d', 'a1.quarry', '1-d', 1, 'quarry', '犬', false)` with `after: 'a1s4'`. Until the fork exists: `#scene=a1d`.

**Ground.** Three levels, one diagonal from lower left to right:
```
 L0 yard     y 0     x -18..-1   z  3..12    side 'bank'     brook across it at x -10.5, 1.8 wide, no way round
 L1 workshop y 1.4   x  -8..6    z -3..3.5   side 'wall'     stairs from L0 at (-4.5, 3.6): two steps of 0.47, the third slides out
 L2 ledge    y 2.8   x   2..15   z -9..-2.5  side 'rock'     open ramp from L1 at (4, -2.5)
 gorge       z -9..-17, mist, the river as a thread far right        hill from z -18 back: 46 wide, 22 high, middle at (3, -38)
```
| What | Where | What with |
|---|---|---|
| slab 一, brook | (-12.6, 0, 6.4), hollow below | `signStone` slab, `slabBridge` stones |
| small stone | brook (-12.0, 0, 8) → bench (-7.6, 1.4, 0.6) → ledge (5.4, 2.8, -7.8). Moves only when he is out of the picture | `SmallStone`: 大 人 poses, `proud`, `almost` |
| slab 二 | (-6.4, 0, 4.6) | |
| workshop, empty rack | shed at (-6.5, 1.4, -1.6), rack 4.6 m under the eaves, two pale stripes | `outhouse`/`henhouse` parts, `rack` |
| disc and slab 日 | disc r 0.9 at (-3.2, 4.0, -0.6), the sign on it | `mirrorDisc`; eye lid = two half discs; rice = instanced blades |
| block → dog | (10.5, 2.8, -5.6), 4.2 m; slab 大 at (7.4, 2.8, -3.6), 1.7 high | new `StoneDog` (Rig, about 14 joints). As a block the same parts folded together |
| crow | on the block's head, later on the disc | `Crow` |
| torch | (6.8, 2.8, -8.2), a ring with `wants: ['火']` | `fire` basket, `g.ring` |
| hill sign | plane on the slope, 大 about 24 wide and 20 high, middle (4, 10, -28); 19 + 29 + 27 pyres (as many as the real one has) | instanced pyres, one uniform "how far has it run" per stroke; paths from `glyph('大')` |
| hill dog | ridge = back; head right, tail left, near paw at the gorge | new, 8 joints: head, jaw, ear, ear, paw, tail, chest (breath), lid |
| pine 木 | (-16, 0, 4), slab in front | secret |
| exit | over the paw from (13.2, 2.8, -9) to (18.5, 3.4, -17) | `nav.area` switched on |

**Shots.** `main` look [-1, 5.5, -8] yaw 6 pitch 13 fov 30 frame [34, 19] · `brook` frame 13 wide · `disc` pitch 9, disc and crow in one picture · `ledge` look [7, 5, -6] yaw 12 pitch 9 frame [18, 10] · `hill` from behind the small stone, low, eye (2.5, 4.4, -1.5) to (4, 9.5, -28), fov 34: used from P5 to the end · `nose` 1.5 s close.
**Must hold.** The two rows on the hill are strokes 2 and 3 of 大; without the first they read as 人, in the first picture, in white. Crow, disc and block are in one picture. From `ledge` the hollow on the hill is visible above the dog's head. The two bumps of the ears are in the outline from the start. In the last picture she, the fox and the small stone are dark against the fire.

**The line and the dot** (`a1d.lines.ts`, the heart of it; the others may borrow it later): a list of slabs `{ id, base: '日', hollows: [{ id: 'flat', takes: 'line', makes: '目', at, yaw, len }] }`; `where.line` and `where.dot` are saved with `g.mark('line', id)`. One function `changed(slab, sign, live)` per thing, which can be interrupted and jumps to its end when `live` is false. Clicks: hollow (when she holds something that fits), the line itself (take it, from up to 12 m), herself (人 + line). Hollows and lines are at least 44 px. The new sign is the real glyph from `src/ink`; line and hollow lie where its stroke lies (`glyph()` gives the path), the rest melts over in 0.5 s. All pairs come from `fuse()`; add 目 太 (and 二 三 田 大 天 as `line` pairs) to a table of their own, `STROKE_STEPS`, not to `FUSIONS`: they are not joinings.
**Flags in order:** `brook` `up` `dot` `dog` `laid` `lit` `hill`. Reload after every step must show the same picture (`dry --reload`).
**Colour:** water with 二 · stone and moss with 三 · gold with 田 · brown with 犬 · then the light: `mood.set` from evening to blue hour during P6, maples and sky with 大 · everything with the hill.
**Words:** confirm 目 田 犬 大 by what they do (`g.confirm`), 太 天 本 quietly.
**Done when:** a player who only tries things reaches the end; no order of taking and laying strands her (`--wild 600`); only the fox reaches the end; 80 draw calls; the hill seen at 240 px is a dog.
**Ask:** character artist for `StoneDog`, music for theme `quarry`, language lead for §8.

---

## 4. a3d · NOTHING BEGINS WITH N (Act III, after the market, before the garden of seasons)

**The hook.** *A train is a sentence of words that hold hands. One of them never found anybody.*

**When she arrives.** Night above the town. A small mountain station in deep snow, all white, all unlit: sidings like the fingers of a hand, and on every finger one car under a white hood of snow. On each car's side hang dark round lamps with angular signs. At the head of the main track stands a small, fat, very clean engine, steam up, completely alone. On the platform Beru, with a watch as big as his head, walks up and down. To the left the track leaves the picture on a bridge with high arches, up into the dark.

**When it is in colour: the picture for the wall.** A stone viaduct of seven arches, snow blue, crosses the whole picture from right to left. On it the train: nine small cars, each with warm windows of its own colour, and along their sides one single string of glowing letters, **ライトイレコードアイスープリンスタートレイン**. In front a lamp that cuts a golden wedge into the night, at the end the little red engine, pushing with all its might, its steam in three flat bands of cloud. Under the arches, very small and very far down: a market with a tree like a golden pin, a robot with a burning pole who waves, a river full of lights, a red bridge. Above it the winter stars. Out of the door of one car flies a red scarf, longer than the car.

**Who lives here.** *Beru* (III-1), who has to be up on the mountain tonight and does not say why. *The engine:* round, eager, lamp eyes, two wheels too few. Its name plate says トレイン. It leaves on time every night, and every night it arrives alone, because nothing has ever held on to it. Its hum is ンンン…. *The passengers:* people she knows from the town, asleep in their cars: the man from the toilet, the big round head with his spoon, the snowman, the couple.
**What they want.** The passengers want to go up and see the sunrise. Beru wants a train that leaves on time. The engine wants somebody behind it.

### 4.1 The mechanic: the last sign is the first sign
- The train stands on the main track; **its open end is always in the middle of the picture.** A click on a car: Beru waves the flag, the car rolls down from its siding and bumps against the end.
- **The same sign on both sides** of the joint: the two lamps slide into each other and become **one**, big, golden, *clink*. From there light runs through the whole car, its people wake up, its colour comes, and its instrument joins the music. That is the yes, and it cannot be overlooked.
- **Not the same:** the two buffers say *boing*, sparks, a small scene, and the car rolls home. That is the no, and it is funny.
- A click on the last car of the train uncouples it again. Nothing else to learn, nothing to carry, nowhere to walk.
- **The strip** at the lower edge shows the train as one word, letters 64 px, the shared signs golden. A click on a car plays its beats and shows its sounds; it shows the meaning only once she has coupled it.
- She knows nearly all of the words (III-1, III-2). She has never had to look at their *ends*.

| Car | Reads | What it is | Begins, ends | Met |
|---|---|---|---|---|
| **ライト** | raito | a flat car with a searchlight as big as a barrel | ラ … ト | III-1 |
| **トイレ** | toire | the hut with the heart in the door, on wheels. Occupied | ト … レ | III-2 |
| **レコード** | rekoodo | a record player with a horn like a flower | レ … ド | new, "I READ it" |
| **ドア** | doa | a door. Just a door, on a flat car. Everybody goes through it politely | ド … ア | III-1 |
| **アイス** | aisu | an ice lolly on wheels, a snowman as passenger | ア … ス | III-1 |
| **スープ** | suupu | a kettle with a chimney | ス … プ | III-1 |
| **プリン ○** | purin | a pudding, two metres, trembling. Its sign has a fourth socket, empty | プ … ン | new, with picture |
| **スタート** | sutaato | a car with nothing but a big green lever | ス … ト | III-1, the first word she drove with |
| **トレイン** | torein | the engine | ト … **ン** | new |

There is exactly one way to make a train of all nine (counted by a program, `ライト トイレ レコード ドア アイス スープ プリンス スタート トレイン`). It cannot be missed for long: every joint has one or two candidates, never more.
**The one rule Beru has: nobody is left behind.** Two shorter trains would hold hands as well (ライト-トレイン, and … アイス-スタート-トレイン without soup and pudding). Then he walks along the platform to whoever is still standing there, and looks at her; the people in those cars press their noses to the glass. She uncouples and goes on.

### 4.2 The puzzles
**P1 · The first joint (1½ min).** On the main track, at the front, stands ライト. Two sidings are swept: トイレ and ドア. *Clue:* the last lamp of ライト, ト, blinks; the first lamp of each car blinks back when she points at it. *Action:* トイレ. *Reward:* ト and ト become one lamp. The searchlight goes on and cuts the night open, the heart in the door glows, somebody inside knocks back and calls ハイッテマス！, *occupied* (`d3.taken`). *Funny:* ドア against ト: nearly (at real tables many people let the two meet, so: a friendly *boing*). ト and ド look at each other, then two drops fall off the ド and it is not the same after all; the door opens, a lamp person in a nightcap looks out, "wrong house", shuts it. *Aha:* **the same sign. They hold hands.** `d3.same`

**P2 · The middle (2½ min).** With every joint one more siding is swept: レコード, アイス, スープ. She builds on: ライ**ト**イ**レ**コー**ドア**イ**ス**ー**プ** (fat: the shared signs). *Clue:* read the end, look for the beginning. *Reward:* every car is an instrument: heart door a bass drum, record a tune with a crackle, door a wooden knock, lolly a triangle, kettle a tuba. The music of the night train is being put together while she reads. *Funny:* soup against ice (プ and ア): a wave of soup over the buffer, frozen before it lands; it stands there as a sculpture for the rest of the evening. レコード hits something: the needle jumps, the last bar again, and again. ス against ス is *right*: ice and soup get on, and nobody is more surprised than they are. *Aha:* the end of one word is the start of the next, and the whole thing is one word.

**P3 · The engine (3 min, the heart).** Now it may go to the front, thinks everybody. Beru waves; the engine backs up to the searchlight: ン … ラ. Nothing. It pulls away, proudly, whistles, goes out over the bridge, and is alone. It comes back, slowly. `d3.alone` *Clue:* she can try every car behind it, one after another (they come running, it hopes each time, *ンンン?*, and rolls back). On the wall of the engine shed hangs Beru's list, one word for every sign, ア アイス, エ エンジン, コ コーヒー, チ チケット, ベ ベル, ホ ホテル, ボ ボタン, ワ ワイン, and in the last row **ン**, and behind it a hundred years of crossed-out attempts. `d3.n` Beside it the lever of the engine's track, with two old stone marks nobody here can read: **上 | 下**. It stands at 上. *Action:* 下. The turntable turns, the engine rolls round behind everything and arrives **at the lower end of the train**. There its first sign counts, not its last. *Reward:* it understands before anybody else does; both lamp eyes get very big. `d3.last` *Aha:* **nothing begins with ン, so ン comes last. It was never supposed to pull. It has to push.**
(True: at Usui Pass, for a hundred years the steepest climb of the Japanese railways, the helper engines stood at the lower end and pushed.)

**P4 · Pudding (3 min).** The engine needs a ト. The train ends in プ. Two cars are left, on the front fingers. *Clue:* プ fits プリン, but its end is ン, and one ン is quite enough; behind it, though, is **an empty socket**. And at the exit a signal glows red: **ストップ**, with an arm that points sideways, and two of its lamps are loose, ス and ト. *Action:* unscrew ス, screw it into the pudding. *Reward, twice:* the pudding is a **プリンス**: a crown pops out, it sits up very straight (`d3.prince`). And the signal without ス says **トップ**: *top*: its arm goes up, right to the top, and is green. `d3.top` One lamp, two miracles. *Funny:* ト instead: プリント, *a print*: the pudding is flat, a picture of a pudding, in a frame (the signal now says スップ. Beru looks it up. It is not in the book). Then the engine would even fit, and off they go, five metres: nobody says *start*, and somebody is left behind: the lever car stands on its siding and coughs. ト back, ス in. *Aha:* I made a prince out of a pudding, and *stop* into *top*.

**P5 · Start (1 min).** *Clue:* プリン**ス**, and there is one more car, and she knows its first sign and its last: **スタート**. *Action:* couple it; the engine comes by itself, eyes shut, very slowly: ト and ト. *Clink.* *Reward:* it does not hum any more. The whole string of letters lights up from front to back, one after another, each on its own note: **ライトイレコードアイスープリンスタートレイン**, twenty-two signs, one word, and she can read all of it. Beru looks at his watch, at the train, at his watch. シュッパツ、シンコウ！ The green lever is hers.

**The ride (75 s, big moment).** The engine pushes. Snow falls off nine roofs. The viaduct. The camera floats beside the train and she may look around (drag). Under the arches goes by, small and lit, **everything she has done**: the market with its tree; Karel with his pole, who writes a small ring of light into the air when he sees the train; far down the red bridge and the turtle; the gate with its two yellow eyes, awake; the terraces; and, if she has been there, a hill that sleeps with 犬 on its side. `d3.view` A tunnel: only the searchlight, and in the round of light on the wall the shadow of the fox, for once as big as it feels. Then above the clouds, stars from edge to edge, no sound but the wheels. Beru goes from car to car, bows at every door and says スミマセン. `d3.late`

**P6 · The one from far away (2 min).** The top. No town here, a buffer, a lamp, snow. Passengers get off and walk to the edge to wait for the sun. The cars are quiet. The engine stands at the end of its own train, where it belongs, and there is still nobody behind it. *Clue:* on the side track, under a heap of snow, something is **yellow**. She brushes the snow off its side. A lamp with ン. *Action:* brush, read, push. **ンジャメナ**. *Reward:* **ン and ン.** *Clink.* The engine does not whistle. It just lights up, very slowly, from the inside, right through to the rivets. The yellow railcar has a sun painted on it, and in it sits a family of lamps in thin summer clothes who have never seen snow. ユキ！ ユキ！ `d3.far` *Funny:* before she has read it, she may push it against any other car: it bows politely and rolls back. *Aha:* **there is one.** (True: N'Djamena is the capital of Chad. In Japan it is famous for one thing: in しりとり it is the way out after ン.)

**The last picture:** the engine between its long train and one small yellow car, holding hands on both sides. She walks up the white path. The title of Act IV comes up out of the snow.

**A toy that stays:** after the ride one can sit down with the passengers in the soup car and play しりとり with them: somebody says a word, she chooses one of three cards that fit or do not, and it goes on until somebody ends on ン; then they all shout ン！ and laugh アハハ！ and it is his turn to stoke. While somebody thinks: エート…. No score.
*Words and rule* (`src/lang/shiritori.ts`): only words nobody can argue about. In Japan every table has house rules: does コーヒー go on with イ or with ヒ, ニンジャ with ジャ or ヤ, may ト be answered with ド? We take no sides, we leave such words out: no word that ends on ー, ッ or a small sign; the sign must be exactly the same; a card that is wrong only by its drops never lies among the wrong ones; no word twice. `dealCards()` gives three cards, exactly one fits. Only katakana words: the passengers are Lantern Folk.

### 4.3 What it teaches, and where it comes back
All signs of the train are old ones except ジャ in the very last word. New words: レコード, プリン, プリンス, トップ, トレイン, ンジャメナ. **Skill:** reading a word to its *end*, telling ト from ド, and that long words are short words that hold hands. Old kanji with work to do: 上 下 (II-1). 車 is new: on the shed door and on the fork, "a cart seen from above: two wheels and an axle"; confirmed when the turntable has turned.
Comes back: 車 in a2e (電車) if she goes back; トップ and スタート nowhere, and that is fine.

### 4.4 Lines
```strings
scene.3-d | Nothing Begins with N
d3.arrive | The night train is ready. It only has to be put in the right order.
d3.same | The same sign on both sides. Now they do not want to let go.
d3.alone | It leaves on time every night. Nobody has ever come along.
d3.n | He has looked for a hundred years. No word begins like this.
d3.last | It was never the wrong engine. It stood at the wrong end.
d3.prince | It always knew it was more than a pudding.
d3.print | It is a picture of a pudding now. It is a good likeness.
d3.top | It does not say stop any more.
d3.late | Four minutes late. He apologises to every single car.
d3.view | All of those lights are on. You were there.
d3.far | There is one. It has come a very long way.
d3.game | Children in Japan play this on long journeys. The next word begins where the last one ends. Whoever ends on ン has lost.
goal.3-d.a | The first car has a light. Find out who can hold on to it.
goal.3-d.b | Make the train longer. Look at the end of each word.
goal.3-d.c | Nobody can hold on to the engine. Find out why.
goal.3-d.d | The engine has to be last. It needs a sign to hold on to.
goal.3-d.e | The pudding has room for one more lamp. Two are loose.
goal.3-d.f | One car is left, and one engine. Say it.
goal.3-d.g | The engine still looks behind itself. Look there, too.
goal.3-d.h | One word begins with ン after all. The post says where to go now.
pic.train.a | One very long word.
```
Speech (language lead: `lines.ts`): Beru `シュッパツ、シンコウ！` (*shuppatsu, shinkou*, what Japanese train crews really call when the signal is clear) · `スミマセン。` · `ヨシ！` · `ゼロ。` when the engine comes back alone. Engine `ンンン…` · `ンンン？` · whistle `ポッポー！` (what every child in Japan says for a steam engine; `ポーッ` would read *poo* in our letters). Passenger of the hut `コンコン` (knocks back; also what a fox says), then `ハイッテマス！`. Family `ユキ！ ユキ！`. At the game `エート…` · `ン！` · `アハハ！`.

### 4.5 Music and sound
Theme `nighttrain`, key of the Lantern act. **The music is the train:** wheels as rhythm (*da-dan, da-dan*, on the beat of the picture), and every car brings one layer: searchlight a held organ note, heart door bass drum, record the tune with a crackle, door a wood block, lolly triangle, kettle tuba, prince a very small fanfare, lever a hi-hat. `audio.layers(n, 9)` does that already. The engine is a drone on the leading note: all evening it hangs in the air and wants to resolve. It resolves for the first time when it couples as the last one, and completely, with the whole band, when somebody holds on behind it.
New sounds: buffer (*boing* + iron), coupling (*clink*, on the next note of the tune), steam puffs in time, whistle, wheels over joints. The rest exists (`bump`, `screw`, `clank`, `bell`, `whirr`, `lever`).

### 4.6 The fox
Goes in a wide curve round the engine's chimney. Sits down on the buffer of every car that is about to be bumped into. After the third *boing* it is a little thinner. It chooses the door car, sits in the doorway, looks out and lets its ears fly. As help it runs along the train to the end, sits under the last lamp and draws that one sign in the snow with its tail.

### 4.7 Risks
| Risk | Answer |
|---|---|
| Too many cars for one picture | the open end stays at x 2, the train grows to the left out of the picture; the strip shows all of it. In the ride the whole train is in the picture, once, and that is the reward |
| Lamp letters too small | lamps 0.52 m, frame 21 m wide: 32 px at 1280, 48 at 1920, plus the strip |
| She takes the exact order for a test | no list, no numbers. Any two that fit may be coupled, in any order; only what is at the open end counts |
| ト solution of P4 half works | it is meant to: the joke needs it. The way back is one click on the lamp |
| Long ー, small ッ | no joint of the train uses them, and no word of the toy ends on one |
| The ride costs too much | far world = one mesh of boxes and lights (`farTown`, tiny copies without outline), one matrix for the train, clouds as in III-1 |
| ン and N'Djamena could sound like a joke about a country | it is a treat for the engine, and the people in it are the only ones who are properly amazed by the snow. No costumes, no accent |

---

### BRIEF a3d (start here)
**File:** `src/scenes/a3d.ts` + `a3d.plan/yard/cars/couple/ride/top/play.ts`, play file, lines from §4.4 into `docs/acts/detours.md`. Place `a3.nighttrain`, climb row `P('a3d', 'a3.nighttrain', '3-d', 3, 'nighttrain', '車', false)` with `after: 'a3s4'`. She is in full colour, hat on her back (`wearing('back')`).

**Three sets in one scene**, one after another behind an ink wipe (as III-1 does with cabin and Moon Station): **yard** at the origin, **ride** (its own backdrop, the train stands still, the world moves), **top** at x -200.

**Yard.**
```
 main track    z 5, y -0.8 (in a cutting)   from x -30 (out over the bridge, 2 % uphill to the left) to x 16 (shed)
 sidings       seven fingers from the throat (13, 3), in two rows on the bank: front y 0.4, z -2: プリン x -7, スタート x -3, トイレ x 1 · back y 1.4, z -6.5: ドア x -8, レコード x -4, アイス x 0, スープ x 4.
               A car stands with its long side to us; snow lies on it until its turn comes (first トイレ ドア, then レコード アイス スープ, then プリン スタート)
 platform      z 6.4..9, x -8..12, y -0.75, low, so that nobody on it covers a lamp: she and Beru. She never has to leave it
               (with these heights and pitch 16 the train hides nothing of the front row, and the front row nothing of the back row: calculated)
 shed          (15, 0), turntable r 2.6 at (15, 5); door sign 車; Beru's list on its wall, lever 上|下 at (11.5, -0.75, 7)
 signal        (-7, 0, 2.6), 4 m, arm at 3.4, lamps ストップ upright on its post
 open end      of the train always at x 2. When a car is coupled the whole train moves one car to the left
```
| What | How |
|---|---|
| Car | 3.1 m long, 1.7 high, two axles, `ctx.prop`, one Geo each, about 2,000 triangles, own reveal channel. Side facing us: 3 to 4 `LampLetters` (0.52 m, `src/game/lamps.ts`, `letters.ride(matrix)`), windows as light groups |
| Joint | first and last lamp sit right at the ends, so that at the bump they touch. Same sign: B's lamp slides over A's, one lamp of 0.62 m in gold. `game/fuse` for the eyes, one instance less for the count |
| Rolling | `u` along a polyline (siding, throat, main track), accelerates and coasts, bump at the end, spring 0.3 s. After the first two joints twice as fast. A click while something rolls is remembered, never lost |
| Engine | 2.8 m, own small Rig: eyes (two lamps), smile (the smoke box door), rods, breath. States: proud, hopeful, sad, shut eyes, happy |
| Beru | `beru.ts`; new act `flag`. His hammer: taps every wheel once while she thinks |
| Passengers | bodies of III-4 (`lantern.ts`), `sleep` and `wake`, one window each |
| Strip | `game.ui` strip of the steles (ports.ts:233) with round tiles; golden for shared signs |
| Signal, pudding sockets | `LampLetters`: take one out, it is in her hand, sockets blink; as `ラ` in III-2 (`a3s2.gate.ts`) |
| Wrong pairs | one table `WRONG[end+begin or car]`, 8 scenes of about 1.5 s (§4.2), everything else *boing* |

**Shots.** `yard` look [1, 1.4, 0] yaw 0 pitch 16 fov 24 frame [21, 11.8] (the last lamp of the open end and all seven sidings in one picture) · `joint` closer, frame 9, 1 s at every success of the first two · `shed` lever, list, engine · `signal` pudding and signal together · `depart` frame 12, pan along the whole word while it lights up: here she reads it · `ride` eye beside and a little below, the whole train and the arches, frame 44 (in this set the lamps are 0.9 m, or the word is only a row of dots; nobody will notice); then from the door car; then tunnel; then stars · `top` look [-200, 2, 0] frame [18, 10], ends on engine between two neighbours.
**Must hold.** In `yard` one can read the open end and every first sign without moving. Signal and pudding are in one picture in P4. In the ride the train is once completely in the picture, with all 22 signs. The engine's ン is never covered.

**State:** `g.mark('train', 'ライト,トイレ,…')`, `s` (signal | pudding | hand), `t` the same, `low`, `gone`, `top`, `far`. `restore()` builds the train from the list at once.
**Rule in one function:** `fits(train, car) = last(train) === first(car)`; `last` and `first` skip nothing (no word here has ー, ッ or a small sign at its ends). A test walks all orders: exactly one uses all nine; from every state one can go back.
**Light:** `lanternNight`, snow. Before a car is coupled it is white with dark lamps; colour car by car. The searchlight is the brightest thing on the left, the engine's red the only red besides the scarf (leaning to orange).
**Done when:** `--reload` after every step shows the same train; `--help-only` arrives; `--wild 600` clean; the ride drops no frame (one draw call for the far world, cars as they are); at 240 px the last ride picture shows: bridge, string of light, red dot at the end.
**Ask:** character artist (engine, flag), music (`nighttrain`, layers), language lead (new loanwords: レコード プリン プリンス プリント トップ トレイン ンジャメナ; lines of §4.4; 車), UI (strip with round tiles).

---

## 5. The other places

> **For all four briefs below:** the rows of all detours are already in `climb.ts` (`DETOURS`), `types.ts` and `curriculum.ts` (made by whoever builds the fork). Yours are: kanji, goals, strings, the name of the music. At the end call `g.next()`; the way back to the signpost is `g.turnBack()`, open until the last picture. `#scene=a2d` starts with everything known up to there; `dry.mjs --all --detours` walks everything.

### 5.1 a2d · NOBODY CAME LOOKING (Act II, after the theatre, before the two chickens) · 竹 · **complete**

**The hook.** *Somebody has been playing hide and seek for a hundred years, and he cannot write one word without his own name getting into it.*

*Since 28 December 2026 the beginning is another one (`docs/acts/a2d.md`, `a2d.first.ts`, `a2d.twin.ts`): a shut umbrella and a note of three plates, か た さ. The one that is too many falls out, the umbrella opens, he sits under it and runs into the wood with it. So the first click is the rule of the whole place, and the noodle stall is only scenery with a joke. The three bowls, the first note in the wood and the round for the thing with a tail are gone; after the stone there are two of her.*

**When she arrives.** Bamboo as high as a cathedral: a white picture made of nothing but upright lines, close together, no way in. In front of it a small lit world without light: a noodle cart with a dark lantern, a stone with one sign, three frogs who are hungry. From somewhere behind the lines, very small, very old: もう いいよ…

**When it is in colour: the picture for the wall.** A clearing in the bamboo. Stems of jade and blue go up out of the picture on every side, moonlight falls between them in long bars. The biggest moon of the game stands on the ground like a house. In front of it, on a round hill, sits a row of twenty round shadows and drums on its bellies; the whole wood sways in time. Between them, small, a hat with a red scarf and a string of wooden plates round the neck, and a paper fox that dances although it would rather not.

**Who lives here.** たぬき, the tanuki. Round, a leaf on his head: with it he turns into anything, and says *pon*. In stories he and the fox compete at this; the paper fox does not know that, but it feels it. The crab from the ferry has a noodle cart here and cuts leeks with both claws. か え る are his customers.
**What he wants.** To be found. He would never say so.

#### The mechanic: take a sign out
Everything written here hangs as **small wooden plates on nails, one sign each**. A click takes a plate off, and the word closes up. That is all.
- たぬき is *tanuki*. And it is た · **ぬき**, *without ta*. Japanese children write secret messages exactly like this: a tanuki is drawn under the note, and every た in it has to go. Here he does not do it on purpose. He simply cannot write without it.
- A た comes off with *pon* and stays with her: she pegs it to her scarf like washing. Any other plate comes off, too: for two seconds the word says what is left (nothing, or a joke), then the plate hops back on its nail.
- **Nobody wants the た.** They clatter when she walks. The number of them is the longest joke of the evening, and at the end they are the key.

#### The puzzles
**P1 · Noodles (2 min).** *Clue:* the cart, three steaming bowls, on each a small flag: `そば` (an egg and a green heap of leek on it) · `たまご ぬき` (the same, no egg) · `ねぎ ぬき` (the same, no leek). Each frog shouts what is on one of the flags. *Action:* click a bowl, click a frog. *Reward:* the lantern goes on, steam in colour, へい、おまち！ The three flags stay in the picture for the whole evening. *Funny:* a frog who did not want leek picks it out, piece by piece, looking at her; the frog without an egg looks into the bowl, under the bowl, at the crab. *Aha:* **ぬき: it is not in it.**
A fourth bowl is for her, and its flag says `きつね`. The fox reads it, goes stiff as a board and falls over. (There is no fox in it. It is fried tofu, and the dish really is called that.) `d2.kitsune`
*For the notebook, true:* a bowl with a raw egg on it is called つきみ, *looking at the moon*; that is how this evening ends. And the flag that is missing is たぬき. It is a bowl of noodles, too, the sister of きつね, with crumbs of tempura batter. One story says that its name was once たね·ぬき, *without the filling*: ぬき again.

**P2 · The wood lets her in (1 min).** The cooking pot of the cart goes *pon* and is a tanuki. (A Japanese thinks of ぶんぶく ちゃがま, the kettle in the old tale that was one.) The frogs shout `たぬき！`; the crab hears an order: `へい、たぬき いっちょう！` *One tanuki, coming up!* He takes the fox's bowl and runs into the bamboo; the stems close behind him. *Clue:* the stone in front of it: 竹, two sprigs with hanging leaves; its leaf lies in the grass; between two stems hangs a ring. *Action:* 竹 into the ring. *Reward:* the big flood: jade runs up the stems, the wood bows to both sides, a path. On the first stem inside is a carved place for a face, worn smooth by a hundred years of foreheads: here one closes one's eyes and counts. She does it by herself (`think`). Out of the dark: まあだだよ。 … まあだだよ。 … **もう いいよ。**

**P3 · The first note (2 min).** *Clue:* on a stem a note of plates: `かたさの たなか`, under it a drawing of his face, and under the drawing, written like the flags on the cart: `た ぬき`. (`たなか` looks like a name. The frogs look round for a Mr Tanaka.) *Action:* take the た out. *Reward:* `かさの なか`, *in the umbrella*. In the clearing stands a closed paper umbrella, three metres tall. She opens it: a hundred colours, and somebody has just left, his bowl is still warm. A second note is glued inside. *Funny:* she looks into the umbrella before she has read the note: a frog sits in there, eating. *Aha:* **the face is the key.**

**P4 · One name too many (2½ min).** The second note says `たはしの うたえ`: はしの うえ, *on the bridge*. On and around the little bridge stands a whole garden of things, each with its name on plates, as in a botanical garden: `いし` · `いし` · `かめ` · `つぼ` · `とうろう` · `いたし`. *Clue:* a stone is いし. *Action:* poke the one that spells itself wrong. *Reward:* a striped tail comes out of the stone. *Pon!* He laughs so hard that he rolls. *Funny:* a real stone is offended and turns its back; the tortoise (か**め**) pulls everything in; the jar says her own word back to her from inside. He turns into *her*, hat, scarf and all; only the scarf has stripes at the end. For ten seconds two of her walk side by side, and the fox sits between them and smells at both.

**P5 · The careful one (2 min).** Now he is careful. He has taken his own sign out. *Clue:* a hundred stems, and somebody has hung the plates `たけ` on every one of them, except that on one it says `け`. *Action:* **け means fur.** She pulls at it. *Reward:* it is warm. *Pon.* *Funny:* others she pulls at: a load of snow, no: a load of moonlit leaves; `たけのこ`, a bamboo child, who squeaks; `ふくろう`, an owl who really is an owl and turns its head once round to look at her. *Aha:* **he took his name out, and that gave him away.**

**P6 · The treasure (3 min).** Out of breath he sits down and points. He has lost, so he owes her the treasure. *Clue:* fireflies dance over one place in the moss, on the plate before it stands `ほたる`. *Action one:* the た out: **ほる**, *dig*. The fox digs (it denies it). Up comes a chest with iron corners. On its lid: `から`. *Clue two:* she opens it, and it is **から**: *empty*. An echo. He looks at his feet. It has been empty all the time; he had hoped it was not. Nobody says anything. Her scarf clatters. *Action two:* she has a whole string of the sign nobody wanted, and in front of から there is one empty nail. **た · から**: *treasure*. Open it again: light comes out before the lid is up. *Funny:* た behind it: `からた`; the frogs argue about what that is: `からだ？` (a body) `かるた？` (playing cards). It is one small step away from both. た on the crab's cart: `たそば`; he is flattered. *Aha:* **what was in the way all evening is what was missing.**

**P7 · Found (3 min, big moment).** In the chest lies the board the game was played with, older than the chest. Plates on nails: `み つ け ○`. One nail is empty. *Action:* the last た. **みつけた！** *Found you!*
One second of nothing. Then, behind her: *pon.* The stone who was offended is a tanuki. *Pon.* The jar. The lantern on the bridge, the bridge post, the owl (no: the owl is an owl). *Pon, pon, pon,* a third of the bamboo, the moon in the puddle. Twenty of them roll out, stiff from sitting, straw in their fur, blinking. みつかった！ They all had called it, a hundred years ago: もう いいよ. *You can come now.* They had hidden very well. Nobody had come to look. `d2.hundred`
He who could not write without his name is the smallest of them. He has been leaving notes all this time so that somebody would find **them**.
Then somebody hits his belly, *pon*, and somebody answers, `ぽんぽこ ぽん`, and the moon comes up behind the hill, and it is the picture for the wall. (Tanuki who drum on their bellies on a moonlit night: every Japanese knows them from a children's song. We do not quote its tune.)

**Second reading.** もう いいよ is what one calls when one is well hidden. It is also what one says, softly, when something is forgiven: *it is all right now.* (Short and loud it means *oh, forget it*: so the voices in the wood always call it long and gently.) Nobody explains it here. After the end the notebook has a note on it (`re.ready`).

#### The toy that stays: one more round
After the drumming he pulls her by the sleeve to the stem with the worn place. **もう いいかい？** She closes her eyes, and one lamp after the other goes on along the path. She counts them: ひとつ, ふたつ, みっつ, よっつ, いつつ, むっつ, ななつ, やっつ, ここのつ, とお. (Right because she counts *lamps*. Seconds would be いち、に、さん.) Then from all sides: もう いいよ！
Twelve things stand in the clearing, never the same twelve: stones, jars, umbrellas, a kettle, a crocodile, a second moon. Some of them are not what they say.

| Round | How they give themselves away | |
|---|---|---|
| 1, 2 | one た too many somewhere in the name: `つたぼ` | 2 of 12 |
| 3, 4 | the name is right, and it stands on the wrong thing: a stone that says `かさ`. Only names that are wrong in every sense, `mayWear()`: a big jar is かめ, too, a mushroom has a かさ | 3 of 12 |
| 5, 6 | two drops too many, or missing: `かぎ` on a persimmon (かき), `さる` on a sieve (ざる) | 3 |
| 7, 8 | only the frogs know: a note, `かめの した`, `つぼの なか`… | 4 |
| from 9 | all mixed; and the shadow in the moonlight has a tail, whatever else is right | 5 |

- A real thing that is poked does its small joke (every one of the 48 things has one; most of them exist in the pool of II-2 and in the gags). It costs nothing, and there is no clock.
- **Every tanuki she finds sits down on the hill and joins the music with his own belly**, in the order in which she finds them: twelve voices, each with one short pattern, all fit. So every evening ends in another piece, and it is hers. She may drum along.
- When all are found: みつけた！, moon, music, and he is already pulling at her sleeve. She can go whenever she likes; they wave. When she comes back another evening they are all hidden again, and the clearing is perfectly quiet, and somewhere somebody giggles.
- It never gets harder than reading short words she knows. It is the only place in the game where she reads fifty words in ten minutes and does not notice.
- **The 48 things and their disguises are in `src/lang/bamboo.ts`**, each one read: none rude, none true by accident, none with a た of its own (so ふた, たこ, たまご may not stand here). Some disguises are jokes for people who know more: ねたこ, *the child that has gone to sleep*, on the cat; たなべ, つぼた, くりた are family names, and the frogs look round for a Mr Tanabe.
- The list of things grows with what she knows: after Act III they also dare to hide behind katakana (`カタメラ`), after a3c behind numbers.

#### What it teaches, and where it comes back
ぬき · たけ, け · ほる · から, たから · みつけた · もう いいかい, まあだだよ, もう いいよ · numbers in the toy up to とお · 竹 (picture of two sprigs, true). **た at the end = it has happened**: first seed for a4d and for 来ました in the Letter. From the old places: かさ はし いし かめ つぼ うえ なか の きつね, ふくろう with ふ and ろ, ほ in ほたる, ぬ け よ ん.
した stands in no note (it has a た of its own); in the toy only from round 7, where た is no longer the trick.

#### Lines
```strings
scene.2-d | Nobody Came Looking
d2.arrive | Somebody in there says that you can come now. He has said it for a while.
d2.kitsune | There is no fox in it. It is only called that. The fox would like to see for itself.
d2.note | He writes like this. He cannot help it.
d2.tanaka | Nobody here is called Tanaka.
d2.ta | You have a lot of these now. Nobody wants them.
d2.ke | He left his name out this time. That was very clever of him.
d2.kara | It says what is in it. He had hoped it was wrong.
d2.takara | So that is where it was missing.
d2.hundred | They hid very well. Nobody came to look.
d2.again | They are hiding again. They have become very bad at it.
re.ready | It also means: it is all right now.
goal.2-d.a | Three frogs, three bowls. The small flags say what is in them.
goal.2-d.b | He has run into the bamboo. It does not let you in yet.
goal.2-d.c | He has left a note. One of its signs should not be there.
goal.2-d.d | One of these things has a name that is not quite right.
goal.2-d.e | He is one of a hundred stems. He has made one mistake.
goal.2-d.f | He owes you a treasure. Read what stands in front of the fireflies.
goal.2-d.g | The chest is empty. It says so. Do something about that.
goal.2-d.h | One word on the old board is not finished.
goal.2-d.i | Twenty friends, and a moon. Close your eyes if you want to go on.
pic.d2moon.a | Found.
```
Speech (language lead): frogs `たまご ぬき！` `ねぎ ぬき！` `そば！` `たぬき！` · crab `へい、おまち！` `へい、たぬき いっちょう！` · from the wood `もう いいよ。` `まあだだよ。` `もう いいかい？` · he `ぽん！` `まいった！` (*you win*) · on the hill `ぽんぽこ ぽん` · all `みつかった！` · all at once `みつけた！` (she thinks it, the board says it).

#### Music and sound
Bamboo as xylophone (struck and blown), one shakuhachi breath per bar, night insects. **When he hides, the tune hides:** it stops in the middle and goes on where it was when she has found him. Every *pon* is one belly drum, tuned; from the first one on they are the notes of the drumming at the end. The た on her scarf click when she walks (`xylo`, very soft, one more click for each). In P6, while the chest is empty, no sound at all.

#### The fox
Is jealous from the first *pon* on. Tries to turn into something, too: holds a leaf on its head, shuts its eyes, pushes. It is still a fox. In the toy one tanuki regularly turns into a paper fox and sits down beside it; the real one is the one that is offended. For help it lies down under the plate that is one too many and looks up at it.

#### Risks
| Risk | Answer |
|---|---|
| It becomes a reading test | every word stands on or beside its thing; from P3 to P6 the wrong sign is always the same one |
| She takes signs out at random and gets there anyway | fine. The reaction of the plate that hops back is quick and funny |
| Hundred stems, one label that differs | only twelve near stems carry plates that can be read; the camera holds them in one picture, the odd one is in the middle third |
| Twenty tanuki cost too much | near ones: one rig, used by three at most. On the hill they are shadows: one instanced mesh, one bend in the shader, on the beat |
| Tanuki in Japan are often drawn in a rude way | ours has a belly and a leaf and nothing else |

#### BRIEF a2d (start here)
**File:** `src/scenes/a2d.ts` + `a2d.plan/wood/plates/things/tanuki/play/rounds.ts`; play file; lines into `docs/acts/detours.md`. Place `a2.bamboo` (after `a2s3`). River act: she rides with cheeks, fox walks (dry evening, `fox: 'follow'`).
```
 front      z 5..11, x -12..10, y 0      cart (-7, 0, 6) · frogs (-4.6 / -3.4 / -2.3, 0, 7.6) · stone 竹 (2.6, 0, 5.2) with its leaf · ring (4.6, 1.6, 3.8)
 wall       z 3.6: 60 stems, folds apart at x 3..6 when 竹 is in the ring (vertex shader: bow)
 clearing   z -12..2.5, x -9..13, y 0.2      counting stem (6.6, 0.2, 1.4) · note 1 at (4.0, 1.6, -0.6) · umbrella (-3.5, 0.2, -4) 3 m tall
 bridge     over a runnel at (3.5, 0.2, -5), things with plates on both sides, x -1..9 · moss with fireflies (-6.5, 0.2, -0.5), chest comes up there
 twelve near stems with plates   x -8..12 at z -8.5
 hill       (2, 0.2, -13), r 7, h 2; moon behind it: centre (2, 7, -60), as wide as a third of the picture
```
| What | How |
|---|---|
| Plates | `a2d.plates.ts`: `new Plates(ctx, { text, at, size })`, instanced cards 0.34 m with `ink.signs`; `take(i)`, `home(i)`, `put('た', i)`; gaps close with a spring. `ribbon.ts` shows how signs sit on moving cloth. Click area 44 px or more. All notes and names in one instance |
| た on the scarf | up to 9 plates that follow points of the scarf (`scarf.ts`); saved as a number |
| *Pon* | puff + swap + 0.25 s squash. A disguise is the thing itself + a tail mesh behind it |
| Tanuki | new rig, about 12 joints: sit, run, laugh (rolls), sad, dig, drum, leaf on head; mask face. As *her*: the courier's body with a striped scarf end (`dress`), only seen at 8 m |
| Wood | `nature.bamboo` instanced; near ones 24 sides, far ones cards; bow and sway in the shader, one uniform for the beat |
| Things | 48 rows `{ word, mesh, joke }`: meshes from the pool of II-2 (`src/game/pool`), arch kit, `props*.ts` of fx; at most 12 stand at once |
| Rounds | `a2d.rounds.ts`, pure, tested: `round(n, seed, known)` returns 12 things, who is false and why. Test: a disguised name is never a real word of the dictionary by accident (`echo.ts`), and never rude (list from the language lead) |

**Shots.** `front` frame 20 wide, pitch 12 · `wood` through the gap, low, stems go out of the picture · `glade` look [2, 2.2, -4] pitch 15 frame [21, 11.8]: the play picture, all names readable (plate 0.34 m = 20 px at 1280: names of things use 0.45) · `umbrella`, `chest` close · `moon` look [2, 4, -13] pitch 3 frame [26, 14.6]: the last picture and the toy's reward.
**Must hold.** The three flags with ぬき can be seen again from the first note (from the gap one looks back at the lit cart). In P4 all six names are in one picture. In `moon` the twenty are black against the moon.
**Flags:** `served` `bow` `umbrella` `stone` `stem` `chest` `treasure` `found`; toy: `round` (number), `seed`, `sat` (who drums). **Colour:** lantern and cart with P1, 竹 floods everything, moon and hill with みつけた.
**Done when:** every order works (she may take the note before the noodles); all plates come home; `--wild 600`; toy 20 rounds in a unit test; the last picture at 240 px is a moon with a row of dots that drum.
**Ask:** character artist (tanuki, shadow), music (`bamboo`, 12 belly patterns of one bar that fit in any combination), language lead (the 48 names and their disguises: done, `bamboo.ts`).

### 5.2 a3c · ONE CAT, FLAT (Act III, after the cable car, before the street) · 本 · **complete**

**The hook.** *Japanese cannot count without saying what shape a thing has. In this room the thing believes it.*

**When she arrives.** Behind Moon Station a door in the rock, a bench, snow. On the bench a cat with a luggage tag round its neck. Then inside: one room as high as a church, cut open towards us like a doll's house. Drawers and shelves from the floor to the roof, two galleries, a stove as big as a carriage and quite cold, a pipe that goes everywhere, far up a skylight full of snow. A hundred years of lost things, all white, every one with a small blank tag. It looks like a drawing of the inside of a head.

**When it is in colour: the picture for the wall.** Winter night, a moon that takes a third of the sky. Across it fly, like cranes, **hundreds of lost umbrellas**, open, red, blue, striped, one with frogs on it, each with a tag on its handle, home to whoever forgot them. Far below on the dark rock a tiny lit skylight stands open, and two people lean out and wave: one with a red scarf that flies towards the umbrellas, one with a watch as big as his head.

**Who lives here.** *Beru*, on the first free evening of his life. Lost things have to be counted once a year. He counts aloud very well: イチマイ, イッポン, イチワ. But it only counts when it is stamped, and the five stamps are of stone and older than the quarrel: **枚 本 羽 杯 匹**. No lantern can read them. For a hundred years he has used them as paperweights. *The cat* from the shrine (I-2). Somebody once wanted to count it and gave up; its tag says 一 and then nothing.

#### The mechanic: count it, and it is that
- Every tag says **一** and has a round hollow under it. She clicks the tag, the stamps rise in a fan (the ring fan), she chooses one. *Tok.* **The thing is at once what it was counted as.** Beru, who knows how to say it, says it at the same moment (`counted()` in `src/lang/counting.ts`: the sound changes, i**pp**on, i**pp**iki, i**ss**atsu, are real). A click on the stamp takes it out, and the thing is itself again.
- She knows 羽 (the feathers of II-4) and 人, perhaps 本 (the tree with a line at its foot, a secret in I-3 and a1d), and is not sure what they do here. The other two she finds out by looking at a cat.

| Stamp | Said | Counts | What it makes of a cat |
|---|---|---|---|
| 枚 | ichimai | flat things: plates, blankets, paper | a rug with ears. It ripples when it walks |
| 本 | ippon | long thin things: umbrellas, skis, bottles | a cat, five metres, front half here, back half there |
| 羽 | ichiwa | birds. And rabbits, really | small wings. It sits on the lamp and does not come when it is called |
| 杯 | ippai | cups and bowls full of something | a cup, full to the brim with cat. (*Ippai* also means: full!) |
| 匹 | ippiki | small animals | a cat |
| 人 | hitori | people | it stands on two legs, puts on a cap, and has no time |

- **Everything fits everywhere.** There are thirty things in the room with a tag, and Beru, and herself. That makes about 180 answers out of six rules, and she will try them.

#### The puzzles
**P1 · The door (2 min).** *Clue:* locked. The key hangs inside, one can see it through the window; a gap under the door, two fingers high; Beru shrugs in both directions and hands her the five stamps, because she is looking at them as if they said something. The cat yawns; its tag turns in the wind. *Action:* 枚. *Reward:* イチマイ！ The cat goes flat, stays exactly as bored, and strolls under the door. *Click.* The door opens, the cat sits behind it with its tail round its feet. *Funny:* 本: the cat's head is at the door and its behind on the bench; it looks round for the rest. 杯: a cup of cat on the bench, steaming a little. 羽: on the roof. *Aha:* **I count it, and it is that.**

**P2 · The gap (2 min).** Inside it is dark and cold. The handle of the stove is missing; it can be heard rattling in the pipe. The pipe has its mouth on the right gallery; the ladder goes to the left one; between them five metres of air. *Clue:* the cat sits on the edge of the left gallery and looks across: over there somebody lost a toy mouse. On the shelf beside it, properly counted by some clerk long ago: umbrella 一本, ski 一本, bottle 一本. *Action:* 本. *Reward:* イッポン！ A cat, one, long. She walks over it. It is warm and purrs so strongly that she has to hold out her arms. *Funny:* she counts the ladder: 枚, and it is a picture of a ladder.

**P3 · The pipe (2 min).** The handle lies somewhere behind two bends. *Clue:* a cup on the shelf, 一杯; everybody who has a cat knows the rest. *Action:* 杯. *Reward:* イッパイ！ She takes the cup, and pours. A long, calm sound. Through a window in the pipe one sees it go by. Below it runs out of the pipe and is a cat again (it takes the stamp off itself, by shaking), with the handle in its mouth. The stove roars, all the lamps wake up: the room gets its colour, shelf by shelf up to the roof. *Funny:* 枚 in the pipe: the cat comes out folded, like a towel.

**P4 · The rabbit (2½ min).** One tag remains high up under the roof: a cupboard as wide as the room, and no way to it. *Clue:* on a perch on the right gallery sit four stuffed birds, 一羽, 一羽, 一羽, 一羽, and between them, very upright, a live **rabbit** with a blank tag. The clerk had not been sure. *Action:* 羽. *Reward:* イチワ！ and Beru nods: of course. (True: rabbits are counted like birds, for so long that nobody is sure why. One explanation is the ears, another a monk who wanted to eat one. Today 一匹 is just as common.) Two ears spread, and beat, and up she goes, holding on to its feet. *Funny:* 匹: it stays where it is, a small animal, and is a little disappointed. 人: it has a waistcoat and is late.

**P5 · Staff only (1½ min).** On the cupboard: **スタッフ オンリー**. She reads it and laughs. Beru would be staff, but he does not go up ladders, and least of all rabbits. *Clue:* the cat is up here already (cats are), looking down. *Action:* her leaf 人. *Reward:* ヒトリ！ The cat stands up, puts on a cap from the rack, looks for its glasses, reads the sign to the end, checks her from hat to boots, and unlocks. *Funny:* herself as 匹: she fits into the palm of a hand, and the cat's eyes get round. Quickly.

**P6 · The umbrellas (2½ min, big moment).** The cupboard is full of umbrellas, from wall to wall, a hundred years of them, all wet from their last rain. On one big tag: 傘, a sign that is a picture, and the hollow. *Clue:* six stamps, and by now she knows what they do. *Tries:* 本: イッポン、イッポン、イッポン… quite right, the ledger is satisfied, and nothing happens: they lie there, correctly counted, for another hundred years. 枚: a thousand flat ones, a carpet that slides out and carries her down two floors. 杯: every one is full of its rain. *Action:* **羽**. *Reward:* イチワ. One opens. Then the next. A sound like a wood in the wind. The skylight flies up, snow falls in, and they go: out of the cupboard, twice round the stove, over Beru, who counts as fast as he can, イチワ ニワ サンワ, and then takes off his cap and stops counting. Outside: the picture for the wall. Under the hollow every tag says 名 and a name. They have always known where they belong. Nobody had let them go. `d3c.home`

**P7 · One (1½ min, quiet).** The shelves are empty. The stove ticks. Beru stands in the middle of his big room. Tonight everything here has been counted. Then she sees that he has a tag, too, on the back of his coat, where he cannot see it. 一, and nothing. *Action:* 人. ヒトリ. He turns round. It is right. **一人 means one person. It also means: alone.** It is the same word, ひとり. `d3c.one` The flame in his head gets a little lower. *And then:* the hollow is right, but one could change the 一. She has the leaf since I-1. **二**. She stands next to him. フタリ！ (*two people*, and also *the two of us*.) `d3c.two` He looks at her, at the tag, clears his throat, and gets the soup.
The cat has watched all this from the ledger. Its own tag still hangs there. 匹: イッピキ. A cat is a cat. Nobody had lost it. It had come by itself. It lies down on the fox.

#### The toy that stays: the chute
Beside the stove a flap opens: *thump*. Something slides out: a trumpet. Tag: 一○. Lost things keep coming, all over the mountain people forget things all the time. **What is it, and how do you count it?**
- Any stamp works, at once, by its rule. That alone is good for an evening: a trumpet, flat; a snowman, with wings; an elephant in a cup.
- **The right one** (trumpet: 本) and it remembers where it belongs: it hops onto a small umbrella and sails out through the skylight, and far below in the dark valley **one window lights up**. That is the only counting there is. The valley stays as she has lit it.
- *Thump.* The next one is there before the window has finished lighting. Forty things (`LOST_THINGS` in `src/lang/counting.ts`, each with all its right answers), in an order that is never the same.
- **Every few things a new stamp comes down the chute**, wrapped in paper, and what it does has to be found out on something: 台 *machines* (whatever gets it has wheels and a hum: ichidai) · 冊 *books* (opens in the middle and has pages: issatsu) · 足 *a pair of shoes* (there are two of it, left and right: issoku) · 頭 *big animals* (it is as large as an elephant: ittou). No hats, balls, eggs, bags or teddy bears: they are counted with other words. No mittens either: 足 is only for feet. With each new stamp all the old things are new again.
- Some things have a second right answer and say so: a rabbit is 一羽 and 一匹; a squid is 一杯 and 一匹; a tuna is 一匹 as long as it swims, and 一本 at the market; **a butterfly is 一匹, and 一頭, like an elephant** (true: that is how the people who study them count). So 頭 makes a butterfly as big as an elephant, and it is right. Beru has opinions about that.

#### What it teaches, and where it comes back
枚 杯 匹 (new), 本 and 羽 with a second life, 人 as a counter; sounds from Beru. 名 stands on every tag as a sign she cannot read yet: she will in III-4, and then she knows what it was. 傘 a picture. III-4: 一つ 二つ 三つ and 大 中 小 on the order board are easy after this. スタッフ オンリー: pure reading joy. From the old places: 一 二 人 本 羽.

#### Lines
```strings
scene.3-c | One Cat, Flat
d3c.arrive | Everything anybody ever forgot is in here. It has to be counted once a year. He is on page one.
d3c.stamps | He can say it. He cannot read it. You can read it. You cannot say it.
d3c.flat | The cat does not see what is so special about this.
d3c.pour | Cats are a liquid. Everybody who has one knows that.
d3c.rabbit | Rabbits are counted like birds here. The rabbit has always thought so.
d3c.right | That is correct. It does not help them.
d3c.home | They knew the way all the time. Somebody only had to let them go.
d3c.one | One person. Alone. It is the same word.
d3c.two | Now it is a different word.
d3c.cat | Nobody had lost it. It came by itself.
d3c.next | People forget things all the time. It is a good thing somebody is here.
goal.3-c.a | The key is inside. So is everything else. Get in.
goal.3-c.b | The stove has lost its handle. It is in the pipe. The pipe begins on the other side.
goal.3-c.c | Something has to go through the pipe and bring the handle out.
goal.3-c.d | There is a cupboard under the roof. Find somebody who can get up there.
goal.3-c.e | Only staff may open it. Find some.
goal.3-c.f | A thousand umbrellas. Count them so that they can go home.
goal.3-c.g | Everything has been counted. Almost everybody, too.
goal.3-c.h | The chute has something for you.
pic.d3cmoon.a | One, one, one, one, one.
```
Speech (language lead): Beru `イチマイ！` `イッポン！` `イチワ！` `イッパイ！` `イッピキ！` `ヒトリ。` `フタリ！` `ニワ` `サンワ` · with the late stamps `イチダイ！` `イッサツ！` `イッソク！` `イットウ！` · the cat says nothing in any shape.

#### Music and sound
A clockwork waltz in the key of the act: ticking drawers, a celesta, a bassoon for the cat. Every shape has its own instrument, and it is played by the cat as long as it has that shape: brushes on a snare (flat), a very long trombone note that ends where the cat ends (long), pizzicato (wings), a glass harp (cup). The umbrellas: first one pair of `wings`, then all strings. P7: only the ticking and one note.
New sounds: poured cat (a purr through a pipe), an umbrella that opens (`flutter` + `pof`), the chute.

#### The fox
Does not want to be counted; it turns its tag to the wall (`fox.tag`). When the cat is flat, it lies down on it, once, and for the first time in the game somebody else is the one who is sat on. When the umbrellas fly it runs after them to the skylight and looks after them for a long time.

#### Risks
| Risk | Answer |
|---|---|
| A cat in a cup or flat is unkind | it goes there by itself, is comfortable, and bored. Never a sound of pain, never a face that is not a cat's |
| Six stamps are guessed in two tries | they are meant to be. The joy is in seeing all six; the clue shelf is for those who want to know before |
| Many shapes, many meshes | five shapes of the cat are models (below). For all other things the rule is a transformation: 枚 = height × .06 and a ripple; 本 = length × 5; 羽 = two wing cards; 杯 = one cup, the thing sunk in it to the neck; 人 = legs, a cap |
| A thousand umbrellas | one instanced mesh (open umbrella, 60 triangles), 400 of them, paths in the shader; closed ones in the cupboard are one flat picture |
| P7 is lost after so much noise | six seconds without any hint, the camera goes slowly to his back |
| 名 is learned in III-4 | here it only stands there, no card is opened for it (`drawn`, no clue) |

#### BRIEF a3c (start here)
**File:** `src/scenes/a3c.ts` + `a3c.plan/hall/cat/count/umbrellas/chute/play.ts`; play file; lines into `docs/acts/detours.md`. Place `a3.office` (after `a3s1`). She is still paper with cheeks; night, inside.
```
 outside    x -40..-28: a door in the rock (-33, 0, -1), window beside it, bench with cat (-36, 0, 0.6), moon behind. One picture, frame 13 wide
 the hall   cut open towards us: x -10..10, z -5..2.5, floor y 0, roof y 12
            left gallery   y 3.8   x -10..-2.6      ladder from the floor at x -8
            right gallery  y 3.8   x  2.6..10       mouth of the pipe (3.6, 4.6, -1.5); perch with birds and rabbit (6.5, 5.0, -1.8)
            stove          (0, 0, -2.6), 3 m tall; the pipe runs: right gallery → behind the stove (window in it at (1.8, 2.2)) → out at (-2.2, 0.5, -0.8)
            cupboard       under the roof, y 7.6..10, x -5..5, its narrow ledge at y 7.6
            skylight       (0, 12), 3 wide · desk with ledger (-5.5, 0, 0.8) · chute flap (5.2, 0.9, -1.6)
            shelves        everywhere else: one drawn mass, 30 things in front of it can be counted
```
| What | How |
|---|---|
| Tags | `g.ring` with `only: ['枚','本','羽','杯','匹','人']`, `keep: true`, `drawn: false`, one for each thing; ring fan as usual. `二` allowed only on Beru's (its leaf is not in the bag of every climb: it lies on his desk, as the calendar's 二) |
| `count(thing, stamp, live)` | `a3c.count.ts`, pure table: rule × thing → shape, plus exceptions. Unit test: every pair has an answer, every thing has at least one right one |
| Cat | `Cat` for the real one and 羽 (two wing parts); flat: own ribbon mesh, 24 rows, walks by a wave; long: `Cat` front + tube on a curve + `Cat` back, tube carries `nav.area`; cup: cup + head + tail tip; 人: `Cat` head on a small `Folk` body with cap |
| Walk on the cat | `nav.path` of 5.2 m that is on only while 本 is in |
| Rabbit | `critters.ts` way of building; ears are the wings; she hangs on it (`her.air`) along a curve |
| Beru | from `beru.ts`; acts `tally` `proudly` `feed`; new: cap off, `turned` |
| Chute | `a3c.chute.ts`: list of 40 `{ mesh, right: ['本'], joke? }`; next one on *home* or after a click on the flap; valley with 40 windows as one mesh, seen through the big window at the back left |

**Shots.** `out` · `hall` look [0, 5.6, -1] pitch 2 frame [21.5, 12.1]: the whole room, she is 53 px at 1280, tags at least 44 px click area · `left`, `gap`, `pipe`, `roof`: the same room at frame 11, camera slides · `moon`: from outside above, look at the skylight far below, umbrellas pass the lens, then the moon · `one`: Beru's back, frame 5.
**Must hold.** Gap, both galleries, cat and clue shelf are in one picture in P2. In P6 she sees the cupboard, the skylight and Beru at once. No tag lies on a face.
**Flags:** `in` `over` `handle` (stove) `up` `staff` `flown` `one` `two` `cat`; every ring keeps its stamp; toy: `chute` (seed, index, windows lit, stamps found).
**Colour:** outside with the first stamp; the hall with the stove; umbrellas bring their own; afterwards the room is warm brown and empty and beautiful.
**Done when:** any stamp on anything never strands her (long cat taken away while she is on it: she sits down on the right side); `--wild 600`; `dry --reload`; umbrellas at 60 pictures a second on the budget machine; the moon picture at 240 px.
**Ask:** character artist (four shapes, rabbit), music (`lostfound`), language lead (readings, スタッフ オンリー, the list of 40 things with their counters), fonts 杯 匹.

### 5.3 a4d · ALREADY HERE (since 28 December: the morning after the last evening, opened from the last cover; no fork) · 茶 · **complete**

**The hook.** *A verb has a tail. Turn the tail, and it has already happened.*

**When she arrives.** Above the clouds, just after sunrise, a mountain pass on white paper. A tea house of one room with its shutters down, a big folded parasol, a long table, benches, cups upside down for fifteen. Nobody. Everything has stopped in the middle of what it was doing: a load of stones and snow hangs on the edge of a cliff, a kettle stands on a cold fire, a bird is about to land. On the counter a thing of brass like an old till, with two wheels and a crank.

**When it is in colour: the picture for the wall.** The same table, full. Steam stands from fifteen cups in the first sun like fifteen small mountains, and behind them, gold and rose, the real ones. Everybody from the way up sits there as if they had been there all along: a guard who has been woken, three frogs on one cushion, a conductor of the night, a stone dog under the table, a tanuki with a leaf on his head, a family from very far away in borrowed coats, a cat with a cap; a small red engine looks in over the edge. One place in the middle is free, with a red cushion.

**Who lives here.** The kettle. It is a hundred years old, and at that age things get legs (an old belief, and true here). It has everything ready for guests and is always at the wrong time: too early, too late. It trots, it whistles, it wants somebody to say "delicious".
**What it wants.** That they come.

#### The mechanic: two wheels
Left wheel: a picture and the front half of a verb. Right wheel: its tail. Crank, *ching*, and a flag comes up with the whole word; **the world does it.**

| Tail | What the world does | How she finds out |
|---|---|---|
| **ます** | it happens, now, in its own time | one sees it go on |
| **ました** | **it has happened.** One never sees how. It simply is so, and has been for a while | she blinks, and the bird has built a nest |
| **ません** | it does not happen. It stops where it is and stays there | stones in the air |
| **ましょう** | *let's*: not one, but two, together | nothing at all happens when nobody else is there |

- One tail does the same to every verb. There is no table, no rule, no exception, and she never sees the words "past" or "polite". (All tails are the friendly, polite form: the one the Letter uses when it talks *to* her.)
- The tails come one after another: at first the right wheel has only ます and ました; the others are rusted in and spring free when they are needed.
- Each tail has a tiny picture cut into the brass: a figure that walks · a figure that sits, with its footprints behind it · a figure with crossed arms · **two** figures.
- **ました always works, on everything.** That is its joke for five puzzles, and the point of the seventh.
- The till never breaks anything. Every state can be cranked into every other.
- The front halves carry her old kanji wherever there is one: 開け *open* (ake), 来 *come* (ki), 休み *rest*, 見 *look*, 聞き *listen*; in kana: おち *fall*, わき *boil*, はこび *carry*, のみ *drink*. Small reading signs stand over every kanji.
- **開け, not 開き.** 開きます is two different words that are written the same, あきます and ひらきます; without small signs no Japanese can tell which. 開けます (akemasu) has one reading, the one in her book since the gate, all four tails work, and in the toy a frog can do it as well. (Alone on the wheel, 開け is also ひらけ, *open!*, as in Open Sesame. A Japanese will smile.)
- Every flag comes out of `flag(stem, tail, who)` in `src/lang/till.ts`. No flag is put together by hand.

#### The puzzles
**P1 · Open (1½ min).** *Clue:* shutters down, on the wheel a picture of the shutters and 開け; she knows the sign from the gate. *Action one:* ます. The kettle puts its shoulder under them and opens. By the width of a hand. They are very old and in no hurry; its lid rattles; after ten seconds it has to rest, and they fall shut. *Action two:* ました. *Reward:* they are open. There was no noise. There is a swallow's nest on the top one with three young, and dust on the hooks. Colour, as if it had always been there. `d4.open` *Funny:* back to ます: they close, so that somebody can open them. *Aha:* **ました does not wait.**

**P2 · Do not fall (2½ min).** No water in the kettle; the spring is on the other side of a gap in the path, over nothing but clouds. Above it a slope of stones and snow that has let go. *Clue:* the wheel: おち, with an arrow downwards. *Tries:* ます: they fall, slowly turning, past the path, into the clouds, *pof*, *pof*, and new ones follow. ました: they have fallen. The slope is bald. Nothing to be done with that. *The third tail* creaks loose: **ません**. *Action:* turn it while they fall. *Reward:* **they stop in the air.** Boulders, a small fir, a flock of snow, one astonished hare, all hanging over the clouds in a long flat curve: a staircase. She walks over it, and every stone sinks a hand's breadth and remembers. `d4.fall` *Funny:* the hare in the air tries to walk. *Aha:* **not falling is something one can stand on.** (For the notebook, true: おちません is also what a pupil wants to hear before an exam, *you will not fail*. Pupils in Japan travel to rocks that hang over a cliff and do not fall.)

**P3 · The kettle (1½ min).** Water in. *Clue:* わき, with bubbles. *Try:* ます: it takes its time. She looks at it. As long as she looks, nothing. She looks away: *blub*. She looks: nothing. (It is like that everywhere.) *Action:* ました. *Reward:* the kettle screams with joy, steam up to the roof, fire red, and the room gets its warm colours. *Funny:* ません: it freezes over and gives her a look.

**P4 · Out (½ min).** The long table has to go out into the sun. *Clue:* はこび, with a table on the picture. ます: she pulls; it moves by a finger. She knows better by now. ました. It stands outside, the parasol is open, red, and the cups are where they belong. A lap of honour: **the first puzzle she solves before it has been explained.** Beside the door hangs the flag 氷, forgotten since summer.

**P5 · Two (1½ min, quiet).** Table, sun, tea. *Clue:* のみ. ます: she drinks. It is good; she closes her eyes. The kettle waits for her to say something (`d4.cup`). Then the last tail springs loose by itself, **ましょう**, and on it are two small figures. *Action:* she tries it. A second cup slides over to the other side of the table and stands there, steaming, in front of an empty cushion. Nothing else happens. The kettle looks at the cushion. `d4.two` Fourteen cups are still upside down. *(No joke here. The word is right. Somebody is missing.)*

**P6 · Come (3 min, big moment).** *Clue:* the last picture on the left wheel: the way up, zigzag, with a lamp at each bend. **来**. *Action one:* ます. Far below, on the first bend, somebody. No bigger than a grain of rice. They come! Round one bend. Round the next. It is such a long way that the shadows begin to turn. `d4.far` *Try:* ません: down there he stops, stands, and turns round. Oh no. (The kettle puts its hands over its lid.) `d4.not` Quickly back. *Action two:* she lays her hand on the crank. **ました.** *Ching.*
Nothing on the path. No one. She looks for a long time over the edge. Then behind her, a cup clinks on a saucer.
They are here. All of them. They have been here for a while; somebody is already telling a story, somebody has taken his boots off, the frogs have eaten the sugar. The camera does not turn before she does. `d4.here`

**P7 · Together (2 min).** They have walked all night. One after another their heads sink on the table. *Clue:* 休み, the oldest friend among her signs. ます: now even the dog snores. *Action:* 休み**ました**: *they have rested.* All eyes open at once, bright as the morning. And now the tea. *Try:* のみ**ました**, because ました has always worked: fifteen empty cups, everybody wipes his mouth, it is over, and nobody knows how it was. `d4.gone` (Crank back: the cups are full again.) *Action:* **のみましょう**, the word that did nothing an hour ago. *Reward:* fifteen cups go up. The sun comes over the last cloud, exactly behind the steam. The kettle has forgotten to breathe. Then, all in their own scripts: おいしい！ オイシイ！, and one of the stone people stamps 好. *Aha:* **it was not the wrong word, somebody was missing. And: some things one does not want to have done already.**
The free place with the red cushion is hers.

**Why it stands here.** 来ました, のみましょう and 言います are three lines of the Letter: *But you came. Let's have some coffee. So I will say it.* After this breakfast nobody has to explain them.

#### The toy that stays: the longest breakfast in the world
When she sits down, the till gets a **third wheel: who**. かえるが, たぬきが, ねこが, やかんが, あなたが, みんなで … (everybody who is at the table, each in their own script). And the left wheel gets more verbs, all of them with a sound: のみ *slurp* · たべ *crunch* · わらい *ha* · うたい *la* · おどり *tap-tap* · 聞き *hm?* · 見 *ting* (a looking glass) · たたき *knock* · 休み *snore* · 開け *pop* · おとし *clink* (drops a spoon: おち would be the frog itself) · 言い (says his own word).
- **What she sets, that person does from now on, in time, once in every bar, until she sets something else.** `かえるが うたいます。` The table becomes an orchestra, and she reads her score as sentences.
- ます = on the beat · ました = he has done it already: a soft echo, half a bar later · ません = he sits with crossed arms, and in the music is a hole exactly there (the best rhythms are made of those) · ましょう = this one time everybody joins in, then each goes on with his own.
- **With ましょう the third wheel turns が into と by itself:** `かえると うたいましょう。` *Let's sing with the frog.* ましょう is *let us*, so nobody outside *us* can do it with が; と is *together with*, which she has from II-3. For あなた it says いっしょに, for everybody みんなで. One little sign that moves by itself, and two figures on the brass.
- 15 guests × 12 verbs × 4 tails: a small music machine in which every sentence is right Japanese, and in which one goes on turning because the frogs could still come in a little later.
- The table plays on when she leaves. When she comes back, it is still at it, with exactly the piece she left, and somebody new has sat down: whoever she has met since (the detours; Noel; the owl).
- A click on the red parasol: everybody falls silent, a clean table.
Below the picture the strip shows the last sentence; hover: what it means.

#### What it teaches, and where it comes back
The four tails, for good. 来ます 来ました のみましょう 休みました 開けます おちません. と with ましょう. は and が she has. From the old places: 開 聞 見 休 来, 氷, おいしい. ち in おちません, ゆ in ゆのみ (on the shelf), せ in ません.

#### Lines
```strings
scene.4-d | Already Here
d4.arrive | Everything is ready for guests. It has been for some time.
d4.open | It has always been open. You were just not here yet.
d4.fall | It says that they do not fall. So they don’t.
d4.boil | It does not boil while somebody is looking. It is like that everywhere.
d4.two | Some words only work when there are two of you.
d4.gone | It is over. It was probably very nice.
d4.cup | It is good tea. The kettle would like to hear that from more people.
d4.far | Somebody is coming. It is a very long way up.
d4.not | He turns round. Nobody meant it like that.
d4.here | You did not see them come.
d4.rest | They have walked all night.
d4.score | They will go on like this until somebody stops them. Nobody wants to.
goal.4-d.a | The tea house is shut. Turn the wheels and see what happens.
goal.4-d.b | The spring is on the other side. There are plenty of stones, all falling.
goal.4-d.c | The kettle needs an hour. You do not have to wait that long.
goal.4-d.d | The table has to go out into the sun. It is much too heavy.
goal.4-d.e | The tea is ready. There is one tail you have not tried yet.
goal.4-d.f | There are fifteen cups. Somebody should come.
goal.4-d.g | They are all here, and they are all asleep. After that: tea, for everybody.
goal.4-d.h | You can stay as long as you like. The way home goes behind the house.
pic.d4table.a | They had been there for a while.
```
Speech (language lead): `おいしい！` `オイシイ！` · guest words of their own when 言います is set (each has one in STORY §4) · flag texts are the words themselves.

#### Music and sound
One tune, four tails: ます plays it, ました plays only its last bar, ません holds one note, ましょう plays it in two voices. In P6, after the *ching*: nothing at all for four seconds, not even wind; then the cup. For the toy: tempo 88, one bar = 4 beats of a table; every guest has one timbre from his act (stone, river, lantern), every verb one pattern: 12 patterns of which any fit together. `cue('solved')` never sounds here.

#### The fox
Walks beside her. It likes the staircase in the air best and stays on one stone until she calls. At the table it has a cup, too, at a safe distance, and only looks into it (tea is wet and hot). With 来ません it runs down the path a little way, as if to fetch somebody. Help: it sits down on the crank with its whole weight, by accident.

#### Risks
| Risk | Answer |
|---|---|
| Steals the reunion of IV-3 | none of the three elders is here, nobody mentions them. It is breakfast, not reconciliation; IV-3 is evening and about three people |
| Fifteen figures | standing models exist for all; they sit still but for one bend per beat (one uniform); at most 5 with full rigs near the camera, the others the same rigs at a quarter of the update rate |
| She does not turn round in P6 | after 6 s the kettle whistles behind her |
| Four tails at once are grammar | they come one by one, and each arrives in the moment in which it is the only thing that helps |
| わきましょう, おちましょう, 来ましょう | correct and silly: two kettles? The kettle holds hands with its reflection. おちましょう: the hare takes the fir by a branch |
| Who came if she took no detour | always there: the guard, か え る, Kachi, Chika, Moka, the stone child, two keepers (day and night, side by side), the turtle's head over the clouds. The detours add the rest |

#### BRIEF a4d (start here)
**File:** `src/scenes/a4d.ts` + `a4d.plan/pass/till/verbs/guests/band/play.ts`; play file; lines into `docs/acts/detours.md`. Place `a4.teahouse` (after `a4s2`). She is in full colour, hat on her back; low sun from behind right, sea of clouds.
```
 pass       y 0, x -13..9, z -4..5; edge at z -4.5 (clouds behind, sun at the right third)
 tea house  (-7, 0, -1.5), 6 x 4, open to us and to the right; counter with the till (-4.6, 1.0, 0.6); fire and kettle (-8, 0, -0.5); flag 氷 at the door post
 table      inside at (-7.4, 0, 0.8), later outside: 7 m long, from (-1.5, 0, 0.5) to (5.5, 0, 0.5), 15 places round it, red cushion in the middle of our side
 gap        x 9..19, path goes on at x 19, y 0.8; spring at (21, 0.8, -1); slope above it, stones at y 7..11 fall through y 0.2 (18 of them, one curve when they stop)
 the way up behind the edge at the left: a painted zigzag with 14 lamps, far below, somebody of 6 pixels on it
 exit       behind the house, x -13, z 3
```
| What | How |
|---|---|
| Till | `a4d.till.ts`: wheels as drums with `ink.signs`; click left or right half of a drum = turn, crank = go; also works by dragging. Big: 0.9 m, click areas 60 px. The word comes up as a flag and on the steles' strip (ports.ts:233) |
| Rule | `do(stem, tail, who?)` in one pure table: `state[stem] = now / done / held / both`; each verb has four functions of time and can be interrupted; `live=false` jumps |
| 来 | the whole table is built hidden (`visible=false`) with the scene; appears in one frame while the camera looks at the path. No walking in at all |
| Falling stones | instanced; fall is a loop; ません blends every stone to its place in the curve (0.8 s), `nav.path` on |
| Guests | `a4d.guests.ts`: list with `when: () => been('a3d')`, seat, body (`cast.ts`, `lantern.ts`, `a1s3.guard`), sound, own word. 15 seats, detour guests first |
| Band | `a4d.band.ts`: 15 rows, each `{verb, tail}`; scheduler on the audio clock (`needs` one new function: `audio.beat(cb)`), pictures follow the sound, not the other way round. Saved with `g.mark('band', …)` |

**Shots.** `main` look [-1.5, 2.4, -0.5] pitch 12 frame [24, 13.5] · `till` the drums big, the thing they mean behind them in the same picture (for every verb one shot, ≤ 1.2 s away) · `gap` frame 20, low, clouds under the stones · `path` over the edge down to the lamps · `table` look [2, 1.4, 0] pitch 6 frame [15, 8.4], sun behind the steam: the last picture and the toy.
**Must hold.** Whatever the till says happens in the same picture. In `path` nobody can see the table; in the first frame after it one sees all of it. In `table` every guest has a silhouette of his own against the light.
**Flags:** `open` `over` `boiled` `out` `sip` `here` `rested` `cheers`; `band`. **Colour:** by verbs: house 開, stones and slope おち, hearth わき, table and parasol はこび, everybody 来.
**Done when:** any order of cranking is harmless (`--wild 600`); the staircase can be turned to ます while she is on it: she sits down on the next ledge, wet, unhurt; the toy runs 10 minutes without drift and without garbage; the last picture at 240 px is a row of steam in front of the sun.
**Ask:** music (12 patterns, 15 timbres, the beat), character artist (kettle; sitting poses of guard, Kachi, Moka), language lead (all flags: done, `till.ts`; the kettle is やかん: かま is also a sickle, and too near to an ugly word).

**Built (24 December), and what is different.** Files `src/scenes/a4d.*.ts`, lines `docs/acts/a4d.md`.
- The till stands in the front of nearly every picture, as big as a piano, and the eye only turns its head: what the wheels say happens behind it in the same picture. The way up is not below the edge but on a crag to the right, so it is there from the first moment.
- **ません holds what is happening.** Nothing was happening? Then it does not happen, and that is all. So the stones have to fall first (`a4d.rules.ts`, one table, `test/a4d.test.mjs` cranks 5000 states and finds the way to the end from each).
- Every combination does something, also the ones that solve nothing: わきません freezes the kettle, and tea is then a cup of 氷; おちましょう makes the stones dance in pairs; 休みましょう puts her, the kettle and the fox to sleep for five seconds; 来ましょう moves everybody one seat on.
- When they are here, so are their tracks in the snow, every foot its own kind; the cat came over the roof.
- **The toy has a direction now: wishes** (`a4d.wish.ts`). Over somebody hangs a piece of paper with two small pictures, *what* and *how*; the till can write it as a sentence, 石が たたきます。 Seven of them, ます first, then ました and ません, last of all Karel, who can see everybody: みんなで うたいましょう。 Every wish that comes true stays in the music, so at the end the whole table plays. Nobody has to; the way on is open from the toast. Over whoever makes a sound flies a brush mark for it. The wheel says only how a verb sounds; its meaning and its small picture come once she has seen somebody do it. So the wishes are riddles by elimination: 開け のみ 休み she knows from the house, 見 聞き 言い from their signs, うたい the frogs begin with, and たたき おどり わらい たべ おとし are found by trying, which is the fun of it.
- From tea for one on (P5) the place lives in one near picture (`wall`): first she alone at a table for fifteen, then the same picture full. The till stands small before the table there. 来ました: eight seconds of empty path, then the picture goes slowly from face to face.

### 5.4 a2e · TWO DROPS (after the fireworks, before the cable car) · 雨 · **complete**

**The hook.** *The weather house is two drops of rain away from being a power station.*

*Built since 25 December, 03:00 (`src/scenes/a2e.*`, rules of the valley `a2e.valley.ts` with `test/a2e.test.mjs`, lines in `docs/acts/detours.md`). Different from the plan, and why:*
- *Since 28 December 2026: in the storm only the dolls are clear, everything else that is written stands back. The pot has an empty outline from the beginning, and only the line of the scroll that is wanted is lit. The broom ヨ lies up in the room, beside the drum it is for. A click on the post fetches the plug.*
- *The dolls hang on a line across the yard, against the storm, each with its own hole in the clouds above it: blue night in a white picture, doll by doll. On every skirt stands はれ. She gets one step further with each.*
- *Stove and chimney stand against the house; the chimney goes past the girl's room, so the drum gets hot. One picture (`house`) holds pot, room, window, socket and roof sign.*
- *Every answer can be read somewhere: 雲 雪 雫 on a scroll beside the stove, 雷 on father's drum, 電 with でんき under it on the post, てんき on the roof. The last puzzle is to compare two words.*
- *The cat stays with the girl; its tail gets longer until it reaches the socket. Father's trousers are made of the same stuff as her skirt.*
- *A bench under the house with three things and their names on boards (`a2e.two.ts`): two drops on the first sign, and ふた is ぶた, はね is ばね, さる is ざる; once more, and they roll off. The last riddle (てんき, でんき) as a joke, before it is needed. Nothing needs it.*
- *Every other sign under 雨 rains on her as itself. The two ごろごろ stand in one picture (`room`), with 雷 on the drum and with her.*
- *The valley stands on a low table and has a drawer with ten jars, one sign each (only those she has), instead of a pot. After the light `line` is the home picture: house below, star on the top.*

**When she arrives.** The storm after the fireworks. On a rock above the river, half way to the snow, a crooked house with one huge chimney, all paper and ink. Rain as long strokes across everything. Under the eaves a row of white cloth dolls swings in the wind, upside down. Behind the house, up the black mountain, goes a line of poles with lamps, and not one of them burns.

**When it is in colour: the picture for the wall.** Night, washed clean. The house leans on its rock like somebody listening. Out of its chimney rises a single thundercloud, not larger than a sofa, violet and gold, asleep; its tail hangs down over the roof, and at the end of the tail begins a string of lights. A hundred lamps go up into the mountain, bend after bend, until the last one is a star. In the window sits a girl with a drum on her knees and does not hold her ears any more.

**Who lives here.** *The thunder's daughter*, ごろ, six years old in thunder years, hair like a cloud, two very small horns of paper, a drum. Her father is out, working. She is afraid of thunder. It is embarrassing. (Whenever it rumbles, everybody covers their belly button with both hands: Japanese children are told that the thunder comes and steals it. She has never understood what for.)
**What she wants.** That it stops. And, quite secretly, a cat.

#### The mechanic: cook under a roof
- In the yard stands a stove with a pot, and the lid of the pot is **雨**, with four drops. A hollow under the lid takes one thing. *Whatever one puts under 雨 becomes weather*, comes out of the chimney, and is so big or so small as the pot: the size of a dog.
- **Weather is an animal here.** It comes when she points somewhere, sits there and does what it does. One at a time; a new one lets the old one rain away.
- 雨 is the hat of all weather. That is true of the writing, and one can cook with it.

| Under 雨 | Is | Weather | What one can use it for |
|---|---|---|---|
| 云, a curl of iron | (the old sign for cloud) | **雲** | a cloud to stand on. It carries one person, not gladly |
| ヨ, a broom without a handle | think of a broom | **雪** | snows exactly one square metre. Puts out, cools, covers |
| 下 (her leaf, II-1) | down | **雫** | one drop, as large as a cow. Wobbles. Fills whatever it falls into |
| 田 (her leaf, I-4) | a rice field | **雷** | thunder, the size of a cat |
| 田 with a tail | | **電** | the tail has a plug. (True, too: under the rain is an old drawing of a flash. It meant lightning, long before there were lamps) |

(True: 雲 has the old cloud in it, 雫 is rain on its way down, 電 has a flash in it. 雪 with a broom and 雷 over a field are memory tricks and say so.) What else a Japanese would put under 雨: 霜 frost, 霧 mist, 露 dew, and 零, the solemn way to write *zero*. No need for them; Beru would like the last one.

#### The puzzles
**P1 · The dolls (2 min).** The wind is so strong that she cannot get into the yard; she slides back on her own boots. *Clue:* eight white dolls hang from the eaves, seven heads down; above the one that hangs the right way there is a small round hole in the clouds with a star in it. (Real: てるてるぼうず are hung up for good weather, and heads down for rain.) *Action:* turn them, one after another. *Reward:* with each one a hole more, a gust less, a string of the harp less; with the last one the storm lies down. Night blue floods in from the holes. *Funny:* the last one will not be turned. It has ears. It is the fox, hanging there upside down between the others by its tail, very white, very still, and hoping that nobody has noticed. *Aha:* the world does what hangs on the string.

**P2 · The cloud (2 min).** The stairs to the door have been blown away; the door is three metres up. *Clue:* the stove, lid 雨, two things beside it, a curl and a broom; over the stove hangs a faded picture of the lid with a small person sitting on top. *Action:* 云 under 雨. *Reward:* 雲. *Pof*, out of the chimney comes a small grey cloud, trots after her like a sheep, and lies down. She steps on, it sags, and rises, complaining. *Funny:* the broom: 雪: it snows, on her, only on her, wherever she goes, until the next weather is cooked. 下: 雫: the drop comes down on the frog who came to look, and he sits in it like in a glass, and likes it.

**P3 · The drum (2 min).** Inside, under a blanket on a bed (子 is on the bedpost): a shape that trembles. In the stove of the room something glows red and rumbles: her father's big drum lies too near to the fire and is getting hot. *Clue:* hot; the broom is still beside the pot down there; the window is open. *Action:* cook 雪, point at the drum. *Reward:* *tsss*. One square metre of winter on one drum. The rumbling stops, the room gets colour, a nose comes out from under the blanket. *Funny:* 雫 on it: the whole room is a bathtub for ten seconds, bed, drum and girl float once round, then it runs out of the door. *She has seen something now:* that weather can be small.

**P4 · ごろごろ (3 min, the heart).** From far away a real rumble: father is working. All hands on bellies, the fox looks for a belly button and finds none. The girl is back under the blanket. *Clue:* on the wall her own drawing: a cat, and under it, in big careful signs, **ごろごろ**. And out of the window, in the clouds, the same signs, ring by ring, where the thunder rolls: **ごろごろ**. *It is the same word.* So: thunder, but as small as a cat. *Action:* she has the lid, and she has 田 since the terraces: **雷**. *Reward:* out of the chimney, down the wall, in at the window climbs a black cloud the size of a cat. Two yellow sparks for eyes. It turns three times, lies down in the lap of the girl who does not dare to breathe, and does what thunder does: ごろごろ. Quite softly. **In Japanese thunder rolls, and a cat purrs, with the same word.** `d5.goro` She lays one hand on it. Her hair stands up on all sides. She laughs. *Aha:* **I made the thunder small enough to hold.**

**P5 · The tail (1½ min).** The cloud is asleep, and out of it hangs nothing. *Clue:* the lamps on the mountain hang on a wire; the wire ends beside the house in a socket with a switch, 光; on the floor lies a crooked piece like a hook with a plug on it, and the girl's cat drawing has a tail, and her cat has none. *Action:* the hook onto 雷 (drag it on, or cook it: 田 with the hook under the lid). *Reward:* **電**. The tail grows out under the cloud, uncurls, and has a plug. She carries it to the socket, the cloud follows, asleep, like a balloon. In. *Click.* … Nothing. One lamp coughs.

**P6 · Two drops (2 min, big moment).** *Clue:* everybody looks up at the big sign on the roof: **てんき**, *weather*. This is a weather house. It has always made weather. The first sign swings on its nail. The fox sits beside it in the gutter, and it is wet through (it hates that), and its ears are dripping. *Action:* she has known since II-2 what two drops do. She touches て. (Or she waits: the fox shakes itself, by accident.) *Reward:* **でんき**: *electricity*. One second. Then the house takes a deep breath, all windows go bright, the cloud purrs in its sleep, and the light goes into the wire: lamp, lamp, lamp, round the first bend, faster, over the trees, a hundred of them, up into the snow, until the last one is a star. Colour runs along with it. Far above a bell rings, just once: somebody up there has noticed.
Father comes home. One sees only two enormous feet of cloud in front of the window and hears him stop. Then the feet go away again, on tiptoe. ごろ… ごろ… very quietly. `d5.father`

**The secret: the fox's wedding (½ min).** 日 beside 雨: sun and rain at once. In Japan that is called **きつねの よめいり**, *the fox's wedding*. Down on the river bank, very small, passes a procession of lanterns with ears. Tegami looks at the ceiling. In the first round it can only be found with the leaf 日 in the lid; in the toy sooner or later by itself.

#### The toy that stays: the valley under glass
On her window sill stands her most precious thing: a glass dome with a valley in it, a finger high: a field, a pond, a house, a hill, a tree, a road, a washing line. The pot stands beside it now, small as a tea cup. **Whatever weather she cooks happens in there, and it stays.**
- The hollow takes what she has: 雨, 雪, 雲, 雷, 雫, and 日, 月, 風 (from IV-2 on), 花; the lid can be left off. **Two at a time**, one under the lid, one beside it, make a third thing.
- Every weather works on every thing, and order counts: rain on the field, then sun: rice. Then snow: the rice sleeps. Sun on snow: the pond rises, the house floats; moon on the full pond: two moons, and a frog who cannot decide. Thunder on the tree: a mushroom as big as the house (true: people in Japan say that thunder makes mushrooms grow). Snow, moon and blossom together: everybody in the valley comes out and looks up, and nobody says anything.
- **The people in there want something.** They are as big as grains of rice, and they hold up signs one can only read through the lens: `あめ` (the frog), `はれ` (the washing: *clear sky*, what one really wishes for; `ひ` alone would be read as fire), `ゆき` (three children with a sledge), `つき` (two on a bench), `かぜ` (a kite). One gives it to them, they throw their hats up, and somewhere else somebody is now getting wet and holds up a sign.
- It cannot be won. It is a valley. One looks in, does one little thing, and then of course one more, because the washing.
- When she comes back later it is another season in there, and they have built something: a bridge, a second house, a very small tea house. It grows with how far she is on the big mountain.

#### What it teaches, and where it comes back
雨 as the hat of weather, 雲 雪 雫 雷 電 · てんき, でんき · ごろごろ twice (III-3 has it a third time: *to roll*; "wait, I know that one") · はれ. From the old places: 雨 雲 雫 雷 雪 田 下 子 光, the two drops. It explains why above the trees "somebody switched on the night" at the end of Act II: it was her.

#### Lines
```strings
scene.2-e | Two Drops
d5.arrive | This is where the weather is made. Somebody has hung it upside down.
d5.fox | One of these is not a doll. It hopes that you have not noticed.
d5.snow | It snows. On you.
d5.navel | Hold on to your belly button. That is what people do here.
d5.goro | Thunder does it, and a cat does it. It is the same word.
d5.house | It is still a weather house. It says so on the roof.
d5.father | He has seen it. He goes to work on tiptoe.
d5.wedding | Sun and rain at the same time. People here say: a fox is getting married.
d5.dome | They all want something. They are not in a hurry.
goal.2-e.a | The wind does not let you in. Look at who hangs in it, and how.
goal.2-e.b | The door is up there. The pot makes weather. Which one can carry you?
goal.2-e.c | The drum is much too hot. Cool it down.
goal.2-e.d | She is afraid of thunder. She likes cats. Look at the two words.
goal.2-e.e | Her cat has no tail. The mountain has no light.
goal.2-e.f | Everything is plugged in. But what does it say on the roof?
goal.2-e.g | Her valley stands on the window sill. You may.
pic.d5cloud.a | It purrs.
```
Speech (language lead): thunder `ごろごろ…` · girl `こわい…` (*scary*) → `かわいい！` (*sweet*: ko-wa-i, ka-wa-i-i, one sound changed and one breath longer; everybody who learns Japanese mixes them up once) → `ねこ！` · frogs `おへそ！` · father `ごろ… ごろ…` · signs in the valley as above.

#### Music and sound
Storm as an orchestra tuning: eight strings, one for each doll; when all hang right they are in tune. The purr is the lowest note of the thunder three octaves up. When the lamps run: one note for each, a scale up the mountain that ends on the first note of Act III. The valley under glass has a music box that plays what is in it.

#### The fox
Rain: it hates this place. Hangs among the dolls; rides under the cloud, then on it; has no belly button. **Two drops off its ear** make でんき (as in II-2, `acc.2`; here nobody calls it an accident twice).

#### Risks
| Risk | Answer |
|---|---|
| Two rain places in one act (II-2) | there it is asked for, here it is cooked; other light (storm, violet, gold), other house |
| "Lamps on" before the dark town of Act III | the line to the station burns; the town above and the conductor are still out. In III-1 the poles outside may glow from now on (`been('a2e')`), one uniform |
| Many weathers = many effects | each is one small prop with one behaviour. Big storm = the existing rain mood with one number |
| かわいい and こわい look alike | that is the joke |
| 雷 and mushrooms, belly buttons, fox's wedding | folk sayings; check §8 |

#### BRIEF a2e (start here)
**File:** `src/scenes/a2e.ts` + `a2e.plan/house/pot/weather/girl/dome/play.ts`; play file; lines into `docs/acts/detours.md`. Place `a2.weather` (after `a2f`). The act card of Act III comes after it.
```
 rock       y 0, x -12..8, z -3..7, round edge, river far below left        she comes in at (-11, 0, 5)
 yard       x -9..0: stove and pot (-4.5, 0, 2.6), lid 雨 with hollow at 1.5; picture on a post beside it; curl and broom at (-6, 0, 3.4) (-3, 0, 3.8)
 house      (3, 0, -1), 7 x 5, 9 m high with chimney, leans 6 degrees to the left; cut open towards us: one room, floor y 3.2, door at its left side (-0.6, 3.2, 0.6), window at the back; bed (4.8, 3.2, -1.4), drum (1.6, 3.2, -2)
 eaves      dolls from (-0.4, 2.9, 2.0) to (6.6, 2.9, 2.0), 0.55 m each
 roof       sign てんき at (3, 7.2, 1.6), signs 1.1 m; gutter with the fox left of it
 socket     (7.4, 1.1, 1.5), switch 光; poles from (9, 0, -3) up the mountain into the depth, 100 lamps
 dome       on the sill (2.6, 4.2, 1.1) (front right of the room), 0.8 m; close view
```
| What | How |
|---|---|
| Pot | `g.ring` with `fixed: ['雨']`, `layout: 'tb'`, `drawn: false`, `makes: { 雲, 雪, 雫, 雷, 電 }`; `fuse()` has all but 電 (add; `playful`); 云 and ヨ are parts: give them as things (`g.take`) that count as signs |
| Weather | `a2e.weather.ts`: `Beast` with shape (instanced puffs, 12 to 30), eyes only for 雷, `goto(at)`, `sit()`, `work(target)`; one at a time |
| Dolls | eight, one bend each in the wind; turning = 0.5 s swing. The fox as number five from the left |
| Wind | one number 0..1 that drives rain, `mood.wind`, a push on her nav speed, sound |
| Girl | `Child` as base, hair of puffs, act `blanket`, `pet`, `laugh`, hair up |
| Lamps | one instanced mesh with `t` along the line; one uniform "how far" (`lamps.ts` does it: `L.fade(…, 'climb')`) |
| Dome | `a2e.dome.ts`: pure model first: 8 things × 9 weathers → state, wishes; unit test: no state without a way out, always 2 to 3 wishes open. Picture: one small mesh with a few states each, seen through `closeUp`; state saved as a string |

**Shots.** `main` look [0, 4.2, 0] pitch 9 frame [22, 12.4]: dolls, pot, roof sign, room and the first poles · `yard` · `room` look [3, 4.6, -1] frame [10, 5.6] · `roof` sign and fox · `line` low from the socket up the mountain, 60 % sky: the wall picture · `dome` close.
**Must hold.** All eight dolls, hanging, in the first picture. In `room` the drawing ごろごろ and the window with the thunder's ごろごろ are both visible. Sign and lamp line in one picture in P6.
**Flags:** `calm` `up` `cool` `cat` `tail` `on`; `dome`. **Done when:** order free where it can be (pot works from the start, once the wind is down); `--wild 600`; valley 30 minutes of random play without a dead end; the line picture at 240 px.
**Ask:** character artist (girl), music (`weather`), language lead (`こわい` → `かわいい`, 電, wishes, folk sayings).

### 5.5 Two spare places
**Twelve Is Not Twenty** (Act III, inside the ホテル) · 十. A hotel like a doll's house cut open, a hundred floors into the snowy sky, every room a small lit scene. The lift has four buttons: 一 二 三 十. 二 then 十 is the twentieth floor, 十 then 二 the twelfth, and each time the door opens on somebody else's evening. She delivers room service. There is no button for four, and no fourth floor (4 sounds like death; many Japanese buildings really skip it). The last guest lives on 二十四, today's date, and the four has to be found: in the counting stamp of a small mouse. On floor 24 stands a tree.
**The Left Side Is Wet** (Act I to II) · 水. An old water garden with signs of stone and three sluices. Water touches a sign: three drops on its left. 立, a statue that stands: 泣, it weeps, and that is good for it. 羊, a sheep: 洋, the ocean, with a sheep on it. 古 月, an old moon: 湖, a lake with the old moon in it. 先, first: 洗, washed. Routing water is the puzzle, and what one gets is the joke.


## 6. Signs of the old places that come back

From the ledger of the whole climb (`dry.mjs --all --ledger`, today 18:12, 184 signs): 27 kanji and 18 kana are met in one place and never again. With the new places and the mountain page:

| Never came back until now | Now |
|---|---|
| 田 (I-4) | a1d (the sun disc becomes a field), a2e (雷) |
| 力 (I-4) | a3d: the badge on the engine that was made for pushing |
| 子 男 (I-4) | a2e: the thunder's child · spare place hotel: the bath |
| 明 門 光 心 名 春 | the **mountain page** and the forks: every place is marked with its sign, and she finds her way by reading them: 山 明 森 田 門 川 水 紙 庭 花 光 夜 心 名 春 石 言 |
| 耳 聞 問 間 (I-5) | a4d: 聞きます. 問 and 間 stay where they are (their gate is on the mountain page) |
| 雨 (II-2) | a2e: the hat of all weather. **And II-2 itself needs a second clue before it is confirmed (the ledger says so)** |
| 光 (III-1) | a2e: on the switch |
| 見 (III-3) | a4d: 見ます. 閉 (III-1) stays on its button |
| 目 (III-3) | a1d comes *before* it: an eye opens in the quarry, and in III-3 she knows it |
| 心 売 名 (III-3, III-4) | 名 on every tag of a3c; 売 at the hotel; 心 on the map |
| 春 夏 秋 氷 (IV-1) | a4d: four tins of tea, and the flag 氷 |
| 椿 榎 楸 柊 箸 | stay a bonus. 箸 has its joke in IV-3 |
| 本 犬 天 島 羽 鳥 (met as a secret or once) | 犬 本 天 in a1d, 本 羽 in a3c |
| ふ ろ そ ぬ け ほ よ ん | a2d: ふくろう, そば, たぬき, たけ, ほたる, もう いいよ · ん: a2e でんき |
| ち せ ゆ | a4d: おちません, ゆのみ (the tea cup) |
| ヤ チ ベ ホ ボ ゴ エ | a3d: on Beru's list of words, エンジン チケット ベル ホテル ボタン; ゴ and ヤ under *ガ* and *ヤマ* there |

---

## 7. Order to build in

| | What | Why now | Who, what is shared |
|---|---|---|---|
| **1** | **a1d One Line Short** | its big picture is the best of all; a mechanic that needs no reading at all, so it cannot fail for language | scene builder + character artist (stone dog, hill) |
| **1** | **a3d Nothing Begins with N** | strong heart, few unknowns, mostly parts of Act III | scene builder + character artist (engine) + music |
| **1** | **the fork and the mountain page** (§1) | nothing new reaches her without them | systems + interface. Small, but touches `climb.ts` and `game.ts`: one person only |
| 2 | a2d Nobody Came Looking | warmest end, a toy that lasts, cheap cast (shadows) | complete, §5.1 |
| 3 | a3c One Cat, Flat | funniest; needs the cat in five shapes | complete, §5.2 |
| 4 | a4d Already Here | brings everybody back, so it comes after the others | complete, §5.3 |
| 5 | a2e Two Drops | the most effects | complete, §5.4 |
| – | spares | when all of these stand | |

The first three can be built at the same time; they share only four files: `climb.ts`, `curriculum.ts`, `docs/acts/detours.md` (new), the list of glyphs. Each detour ships alone: a build without it has one fork less.
**Glyphs:** fonts lack 杯 匹 泣 洗 (`tools/fonts.py`); after adding a sign to `src/lang` run `tools/strokes.mjs`.
**Every detour is finished when:** `dry --reload`, `--help-only`, `--wild 600`, `--no-keys` pass; `dry --all` and `dry --all --long` reach the window; ART-REVIEW rubric 4 or better in every line; one player who knows no Japanese has been through it without help.

---

## 8. For a second pair of eyes

The designer's list, with the answer of the language lead (24 December; more in `REVIEW-JA-3.md`). ✓ = right as it was.

| # | What | The designer | The language lead |
|---|---|---|---|
| 1 | 二 三 田 目 大 天 太 犬 本 as "one stroke more" | correct as shapes and stroke counts. It is play, not history: never say 目 *comes from* 日 | ✓ All ten. Always as play |
| 2 | 太 = "fat" | everyday word 太い, thick, fat; the bare sign as a label is fine for Stone Folk | ✓ First of all *thick* (太い: a rope, a line, a leg), then *fat*. The notebook says both |
| 3 | Fire on the hill in the order 一 丿 乀, 19 + 29 + 27 fires | order of writing is right. Numbers are those of the great 大 above Kyoto (75 fires, lines of 80, 160 and 120 m: tabi-mag.jp/ky0388). In Kyoto it burns in August; we only say "every autumn" about *our* small stone. No claim about Kyoto unless in the notebook | ✓ And the joke is older than ours: in Kyoto everybody knows the idea of turning that 大 into 犬. That night in August sends the dead home, so in the game it stays *his* fire, and we make no joke about the real one |
| 4 | しりとり pairs: ラ/ト ト/レ レ/ド ド/ア ア/ス ス/プ プ/ス ス/ト ト/ン | no pair needs a house rule (no ー, no small sign, no "drops do not count"). In real life many people let ト and ド meet: so the joke in P1 says "nearly" | ✓ "Nearly" is exactly right. The toy: see §4.2 |
| 5 | プリン → プリンス / プリント · ストップ → トップ / スップ | real words, except スップ (nothing). トップ for a signal arm that goes up is our joke | ✓ プリント is also every sheet of paper handed out at school. トップ also means *in front*, *first*: fine for a green signal |
| 6 | トレイン | real, mostly in names (ブルートレイン). The everyday word is 電車 | ✓ It says *train* on an engine that has none yet: a joke by itself |
| 7 | シュッパツ、シンコウ！ | 出発進行, really called when the starting signal is clear. Spelling in katakana with ウ or ー? | With ウ: シンコウ, as in ドウゾ. ー is only for foreign words. And it says what the picture shows: *the starting signal is at go* |
| 8 | "No word begins with ン" | what everybody says; dictionaries have a few dialect and foreign ones. ンジャメナ is the usual spelling of N'Djamena. The voice only says "There is one" | ✓ "There is one" is perfect. For the notebook: famous in Japan as the way out after ン. Not "every child knows it" |
| 9 | Engines at the lower end | Usui Pass, EF63: always coupled on the lower side, pushing uphill (asahi-net.or.jp/~PI5K-UN/usui/usui1.htm) | ✓ |
| 10 | たぬき notes: かたさの たなか · たはしの うたえ · いたし | た must never be taken from した or うた by mistake; no other た in them. The code is common in riddles for children | Notes: かたさの たなか and **たはしの うたえ** (はたしの うえた was a slip here). ✓ いたし. Rule for the toy: nothing has a た of its own, `bamboo.ts` |
| 11 | ねぎ ぬき, たまご ぬき · きつね as the name of a noodle dish | natural when ordering; そば or うどん by region, so the bowl only says きつね | ✓ |
| 12 | もう いいよ, second reading "it is all right now" | true in that intonation and context. Please confirm that nobody finds it forced | ✓ Not forced, when it is said softly. Said short it means *forget it*, so the voices call it long |
| 13 | みつけた！ | what the seeker calls. Right | ✓ She: みつけた！ They: みつかった！ (*we have been found*) |
| 14 | 一枚 一本 一羽 一杯 一匹 一人; rabbits 一羽 | right; rabbits also 一匹 today. A cat as 一杯 is nonsense, on purpose | ✓ A squid is really 一杯, a butterfly really 一頭 |
| 15 | 来 開き 見 聞き 休み のみ わき おち + ます ません ました ましょう | all correct. わきましょう and おちましょう are grammatical and silly: they need a joke, not a solution | ✓ but 開け instead of 開き (27), and in the toy と with ましょう, おとし instead of おち (§5.3) |
| 16 | てんき / でんき, 雷 = 雨 + 田 | drops are true; 雷 as "over the rice field" is a memory trick | ✓ 電 is better than you thought: the flash under the rain is history, only the plug is play |
| 17 | 四階 left out in hotels | true for many hospitals and hotels, "many" is enough | ✓ "Many" |
| 18 | a2e: ごろごろ for thunder and for a purring cat (and, in III-3, for rolling) | everyday Japanese for all three. Please confirm the look in hiragana on the river side | ✓ All three. Hiragana on the river side is natural |
| 19 | a2e: てるてるぼうず heads down for rain | known custom (allabout.co.jp/gm/gc/488136, also called ふれふれ坊主) | ✓ |
| 20 | a2e: きつねの よめいり for rain in sunshine; also for a row of fox lights at night | allabout.co.jp/gm/gc/487390. Both meanings are in our picture | ✓ |
| 21 | a2e: the thunder takes belly buttons; thunder makes mushrooms grow | old sayings; the second has even been tried out in Japan with artificial lightning (National Geographic, April 2010). We say "people say" | ✓ "People say" |
| 22 | a2e: こわい / かわいい | one hears かわいい, *sweet*, where she said こわい, *scary*. No claim that the words are related | ✓ The most famous mix-up of all beginners, so she will be glad to have met it here |
| 23 | a3c: rabbits 一羽 | the reason is not settled (hugkum.sho.jp/238831/2: standing on two legs, or ears like wings), so "one explanation is the ears". 三羽 is サンワ or サンバ: choose one | サンワ. Both are said; サンワ keeps the pattern she can hear |
| 24 | a3c: 一人 = one person, also "alone" | ひとり is written 一人 and, for "alone", also 独り. True enough for "it is the same word"? | ✓ 一人 is the everyday spelling of both. ふたり is also *the two of us*, so P7 works twice |
| 25 | a3c: スタッフ オンリー | seen on doors in Japan, usually together with STAFF ONLY | ✓ |
| 26 | a2d: counting ひとつ to とお; `へい、おまち！` `まいった！` | the last two are a cook's call and "you win": tone right for a crab and a tanuki? | ✓ Both. ひとつ to とお is right for counting lamps, not seconds |
| 27 | a4d: 開きます is read あきます here (it opens), not ひらきます | choose, and keep it | Neither: **開けます, あけます** (§5.3) |

---

## 9. Just one more: the fourteen lights

1. In the first minute of the game **fourteen lanterns** on the mountain path go out, one after another, from the summit down to her. The wind blew the flames off, as it did the words. Between the village and the summit lie exactly fourteen places (I-1 to III-4). Nobody has noticed yet; now it means something.
2. The flames have not died. **They ran away and hid**, one in every place, somewhere warm: a small gold light with two dots for eyes that giggles when the pointer comes near. In a white world there is hardly any other gold.
3. It is never in the way and never asked for: no counter, no "1 of 14", no line on the pause page. One sees a glow that should not be there, and touches it. It hops onto her hat, and then up, up, to its lantern.
4. **Each hiding place is a joke of that place** (checked against the real pictures, all of them in [`design/fourteen-lights.md`](design/fourteen-lights.md)): I-1 under the moss of the small stone, who kept it warm · I-2 one star that stands *in front of* the roof · I-3 on the breath of the volcano, up and down · I-4 a persimmon that shines · I-5 in a traveller's sandal
5. II-1 under the pier · II-2 deep in the pool, and it comes to whoever asks for ひ · II-3 in the empty frame over the stage, the best seat in the house · II-4 one egg glows, and the hen does not want to know · II-F in the fire bucket
6. III-1 in one of Beru's frozen soups · III-2 in the turtle's lens: she poses, it flashes · III-3 behind the dial of a clock without hands · III-4 under the hat of the snowman, who has been dripping all evening. The detours hide one each, too: lamps *beside* the path.
7. **At once:** a tiny scene, one note, and far behind, in the picture of that place where the mountain stands, one point of light goes on and stays on. The notes of the fourteen are the first line of the letter's melody; every new one is played with all that are already there.
8. **On the mountain page** a lantern is white paper until its flame is back. That is all it shows. From III-3 on a very small Karel stands beside the lowest white one and lifts his pole: go and look there again. (`visit` brings her there and back.)
9. The first time: `lamp.first`. After that no words at all, until the fourteenth burns: `lamp.last`, once.
10. **What they mean.** The last picture: the window, two cups, the mountain far away with her lamps. *One of these is yours. The other one is mine.* And then, high up on the path, one more light, a moving one: **somebody is coming down.** From lamp to lamp. Where the flames are back he walks quickly. Elsewhere he goes slowly, waits, feels his way. He arrives in any case. With all fourteen he never has to stop, and whistles the melody.
11. So she did not collect anything. She lit the way home for somebody. The voice, which is his, says about it only: `lamp.last`. (That is a wink at the last line of the game, no more. The keeper of the story decides whether it may stand there.)
12. Nobody can miss anything: with no lamp at all the picture is complete and true as it is today, only the way is longer. Whoever then sees two white lanterns and goes up again to light them has understood the game.
13. For replays: when all burn, the fourteen have a new game of their own: on the mountain page they change places now and then, and one is missing again. It is in the bath of the tortoise.
14. Code: `g.flame({ at, glow, when, act })` in the stage (one interact, one light, flag `flame.<place>`), channel per lamp exists (`a4s4-home.ts`, `LAMP_CH`), walker = one point along the same path. One builder can do all fourteen in one go; each is 10 to 25 lines.
15. `flame` never blocks, is never needed by a puzzle, and the bot looks for it with `flame <place>` in a play file of its own.

```strings
lamp.first | One of the lights from the path. It had only been hiding.
lamp.last | It is not dark on the way any more. That helps.
```
