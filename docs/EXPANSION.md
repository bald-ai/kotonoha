# EXPANSION: new places for a longer climb

Owner: level and puzzle designer, since 24 December, 18:25. **Spoilers for everything.** STORY.md owns the voice, LANGUAGE.md and `src/lang` own the Japanese, ART.md the look. This file owns: which places are new, where they fit, what one does there.
Coordinates: metres, x right, z towards the viewer, y up, she is 1 m tall. They are a start, not a law; only the lines **Must hold** are.

| § | |
|---|---|
| 1 | The frame: the long way round |
| 2 | The new places on one page |
| 3 | **a1d · One Line Short** (Act I), complete, with a brief |
| 4 | **a3d · Nothing Begins with N** (Act III), complete, with a brief |
| 5 | The others: idea, mechanic, puzzles in one line each. Complete versions follow in the order of §7 |
| 6 | Signs of the old places that come back |
| 7 | Order to build in |
| 8 | For a second pair of eyes: Japanese and facts |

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
| **a2d** Without TA | II-3 → II-4 | night, moon | 竹 |
| **a2e** Two Drops | II-F → III-1 | storm, then lamps | 雨 |
| **a3c** One Cat, Flat | III-1 → III-2 | night, snow | 本 |
| **a3d** Nothing Begins with N | III-4 → IV-1 | deep night | 車 |
| **a4d** Already Here | IV-2 → IV-3 | after sunrise | 茶 |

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
| II | **Without TA** | A tanuki plays hide and seek and cannot write one sentence without his own name getting into it. | Taking a sign *out* of everything you read | たぬき is a *tanuki* and also "without *ta*": the best-known secret code of Japanese children |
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
pic.d1hill | It was a hill all day.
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
**P1 · The first joint (1½ min).** On the main track, at the front, stands ライト. Two sidings are swept: トイレ and ドア. *Clue:* the last lamp of ライト, ト, blinks; the first lamp of each car blinks back when she points at it. *Action:* トイレ. *Reward:* ト and ト become one lamp. The searchlight goes on and cuts the night open, the heart in the door glows, somebody inside says "occupied" (a knock back). *Funny:* ドア against ト: nearly. ト and ド look at each other, then two drops fall off the ド and it is not the same after all; the door opens, a lamp person in a nightcap looks out, "wrong house", shuts it. *Aha:* **the same sign. They hold hands.** `d3.same`

**P2 · The middle (2½ min).** With every joint one more siding is swept: レコード, アイス, スープ. She builds on: ライ**ト**イ**レ**コー**ドア**イ**ス**ー**プ** (fat: the shared signs). *Clue:* read the end, look for the beginning. *Reward:* every car is an instrument: heart door a bass drum, record a tune with a crackle, door a wooden knock, lolly a triangle, kettle a tuba. The music of the night train is being put together while she reads. *Funny:* soup against ice (プ and ア): a wave of soup over the buffer, frozen before it lands; it stands there as a sculpture for the rest of the evening. レコード hits something: the needle jumps, the last bar again, and again. ス against ス is *right*: ice and soup get on, and nobody is more surprised than they are. *Aha:* the end of one word is the start of the next, and the whole thing is one word.

**P3 · The engine (3 min, the heart).** Now it may go to the front, thinks everybody. Beru waves; the engine backs up to the searchlight: ン … ラ. Nothing. It pulls away, proudly, whistles, goes out over the bridge, and is alone. It comes back, slowly. `d3.alone` *Clue:* she can try every car behind it, one after another (they come running, it hopes each time, *ンンン?*, and rolls back). On the wall of the engine shed hangs Beru's list, one word for every sign, ア アイス, エ エンジン, コ コーヒー, チ チケット, ベ ベル, ホ ホテル, ボ ボタン, ワ ワイン, and in the last row **ン**, and behind it a hundred years of crossed-out attempts. `d3.n` Beside it the lever of the engine's track, with two old stone marks nobody here can read: **上 | 下**. It stands at 上. *Action:* 下. The turntable turns, the engine rolls round behind everything and arrives **at the lower end of the train**. There its first sign counts, not its last. *Reward:* it understands before anybody else does; both lamp eyes get very big. `d3.last` *Aha:* **nothing begins with ン, so ン comes last. It was never supposed to pull. It has to push.**
(True: at Usui Pass, for a hundred years the steepest climb of the Japanese railways, the helper engines stood at the lower end and pushed.)

**P4 · Pudding (3 min).** The engine needs a ト. The train ends in プ. Two cars are left, on the front fingers. *Clue:* プ fits プリン, but its end is ン, and one ン is quite enough; behind it, though, is **an empty socket**. And at the exit a signal glows red: **ストップ**, with an arm that points sideways, and two of its lamps are loose, ス and ト. *Action:* unscrew ス, screw it into the pudding. *Reward, twice:* the pudding is a **プリンス**: a crown pops out, it sits up very straight (`d3.prince`). And the signal without ス says **トップ**: *top*: its arm goes up, right to the top, and is green. `d3.top` One lamp, two miracles. *Funny:* ト instead: プリント, *a print*: the pudding is flat, a picture of a pudding, in a frame (the signal now says スップ. Beru looks it up. It is not in the book). Then the engine would even fit, and off they go, five metres: nobody says *start*, and somebody is left behind: the lever car stands on its siding and coughs. ト back, ス in. *Aha:* I made a prince out of a pudding, and *stop* into *top*.

**P5 · Start (1 min).** *Clue:* プリン**ス**, and there is one more car, and she knows its first sign and its last: **スタート**. *Action:* couple it; the engine comes by itself, eyes shut, very slowly: ト and ト. *Clink.* *Reward:* it does not hum any more. The whole string of letters lights up from front to back, one after another, each on its own note: **ライトイレコードアイスープリンスタートレイン**, twenty-two signs, one word, and she can read all of it. Beru looks at his watch, at the train, at his watch. シュッパツ、シンコウ！ The green lever is hers.

**The ride (75 s, big moment).** The engine pushes. Snow falls off nine roofs. The viaduct. The camera floats beside the train and she may look around (drag). Under the arches goes by, small and lit, **everything she has done**: the market with its tree; Karel with his pole, who writes a small ring of light into the air when he sees the train; far down the red bridge and the turtle; the gate with its two yellow eyes, awake; the terraces; and, if she has been there, a hill that sleeps with 犬 on its side. `d3.view` A tunnel: only the searchlight, and in the round of light on the wall the shadow of the fox, for once as big as it feels. Then above the clouds, stars from edge to edge, no sound but the wheels. Beru goes from car to car, bows at every door and says スミマセン. `d3.late`

**P6 · The one from far away (2 min).** The top. No town here, a buffer, a lamp, snow. Passengers get off and walk to the edge to wait for the sun. The cars are quiet. The engine stands at the end of its own train, where it belongs, and there is still nobody behind it. *Clue:* on the side track, under a heap of snow, something is **yellow**. She brushes the snow off its side. A lamp with ン. *Action:* brush, read, push. **ンジャメナ**. *Reward:* **ン and ン.** *Clink.* The engine does not whistle. It just lights up, very slowly, from the inside, right through to the rivets. The yellow railcar has a sun painted on it, and in it sits a family of lamps in thin summer clothes who have never seen snow. ユキ！ ユキ！ `d3.far` *Funny:* before she has read it, she may push it against any other car: it bows politely and rolls back. *Aha:* **there is one.** (True: N'Djamena is the capital of Chad, and every child in Japan who has ever lost at しりとり knows it.)

**The last picture:** the engine between its long train and one small yellow car, holding hands on both sides. She walks up the white path. The title of Act IV comes up out of the snow.

**A toy that stays:** after the ride one can sit down with the passengers in the soup car and play しりとり with them: somebody says a word, she chooses one of three cards that fit or do not, and it goes on until somebody ends on ン; then they all shout and laugh and it is his turn to stoke. Words from `loanwords.ts` (`drawn`) and `echo.ts`. No score.

### 4.3 What it teaches, and where it comes back
All signs of the train are old ones except ジャ in the very last word. New words: レコード, プリン, プリンス, トップ, トレイン, ンジャメナ. **Skill:** reading a word to its *end*, telling ト from ド, and that long words are short words that hold hands. Old kanji with work to do: 上 下 (II-1). 車 is new: on the shed door and on the fork, "a cart seen from above: two wheels and an axle"; confirmed when the turntable has turned.
Comes back: 車 in a2e (電車) if she goes back; トップ and スタート nowhere, and that is fine.

### 4.4 Lines
```strings
scene.3-d | Nothing Begins with N
d3.arrive | The night train has been ready for a hundred years. It only has to be put in the right order.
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
goal.3-d.d | The engine has to be the last one. It needs a sign to hold on to.
goal.3-d.e | The pudding has room for one more lamp. Two are loose.
goal.3-d.f | One car is left, and one engine. Say it.
goal.3-d.g | The engine still looks behind itself. Look there, too.
pic.d3train | One very long word.
```
Speech (language lead: `lines.ts`): Beru `シュッパツ、シンコウ！` (*shuppatsu, shinkou*, what Japanese train crews really call when the signal is clear) · `スミマセン。` · `ヨシ！` · `ゼロ。` when the engine comes back alone. Engine `ンンン…` · `ンンン？` · whistle `ポーッ！`. Passenger of the hut `コンコン` (knocks back). Family `ユキ！`.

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
| Long ー, small ッ | no joint uses them |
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

## 5. The others

### 5.1 a2d · NOBODY CAME LOOKING (Act II, after the theatre, before the two chickens) · 竹
**The hook.** *Somebody has been playing hide and seek for a hundred years, and he cannot write one word without his own name getting into it.*

**When she arrives.** Bamboo, as high as a cathedral: a white picture made of nothing but upright lines. A path, a small bridge, a big closed paper umbrella, some stones, a noodle cart with a dark lantern. From somewhere in the lines, very small: もう いいよ…
**In colour, the picture for the wall.** A clearing in the bamboo, stems of jade and blue, moonlight in long bars. The biggest moon of the game stands on the ground like a house. In front of it, on a round hill, twenty round shadows sit in a row and drum on their bellies; the whole wood sways in time; between them a hat with a red scarf, and a paper fox that dances although it would rather not.
**Who lives here.** たぬき, the tanuki, round, a leaf on his head: with it he can turn into anything. He says *pon* when he does. The crab from the ferry has a noodle cart here and cuts leeks with both claws. The three frogs are customers.
**What he wants.** To be found.

**The mechanic: take a sign out.** Everything written here hangs as small wooden plates on nails, one sign each. A click takes a plate off, and the word closes up. たぬき is *tanuki*, and it is also た **ぬき**: *without ta*. That is how Japanese children really write secret messages: a picture of a tanuki under the note, and every た in it is one too many. The plates she takes off stay with her: たたたたた. Nobody wants them. Until the end.

| # | Puzzle | Clue → action → reward | Funny | Aha |
|---|---|---|---|---|
| 1 | **Noodles** (2 min) | Three bowls, small flags: `そば` with egg and leek on it · `たまご ぬき` without the egg · `ねぎ ぬき` without the leek. The frogs shout what they want. She serves. → the lantern goes on, steam, colour | The fourth bowl is called `きつね`. The fox reads it and turns to ink with horror. (There is no fox in it. It is fried tofu.) A frog gets leek he did not want: he picks it out, piece by piece, looking at her | **ぬき = not in it** |
| 2 | **The first note** (2½) | The pot of the cart goes *pon* and is the tanuki; he takes the fox's bowl and is gone. Behind the stems: `まあだだよ。` … `もう いいよ。` On a stem a note with his face drawn on it: `かたさの たなか`. (It looks like a name, Mr Tanaka. Nobody here is called Tanaka.) She takes the た out: かさの なか, *in the umbrella* → she opens it: a hundred colours, and the next note falls out | with all た in, the frogs read it aloud and look at each other. She takes out another sign: the word limps for two seconds, then the plate hops back on its nail | **the picture is the key: ta-nuki, without ta** |
| 3 | **The second, and the stone** (2½) | `はたしの うえた`: はしの うえ, *on the bridge*. There a plate rack like in a garden: every thing has its name on it: `いし` `いし` `いたし` … A stone cannot be *ita-shi* → she pokes it: a tail comes out | poke a real stone: it is offended, and somewhere he giggles. He turns into her, scarf and all; only the scarf ends in a striped tail | **he cannot write a word without it** |
| 4 | **The bamboo** (2) | Now he is careful. A hundred stems, each with its plate `たけ`. One says `け`. *Ke* means **fur** → she pulls at it. *Pon* | she plucks at others: snow; a frog who was asleep; `ふくろう`, an owl that really is an owl and turns its head once round to look at her | **he took his own name out, and that gave him away** |
| 5 | **The treasure** (3) | Out of breath he points at a place where fireflies dance: `ほたる`. Take the た out: `ほる`, *dig*. The fox digs (it denies it). A chest: `から`. She opens it. It **is** から: *empty*. He looks at his feet. It has been empty for a hundred years. And she has a bag full of た → た in front of it: **たから**, *treasure*. Open again: light | she knocks on it: it sounds empty, in the word's own two beats. た behind it: `からた`, nothing (the frogs argue whether that is a card game) | **the thing that was in the way all evening is what was missing** |
| 6 | **Found** (2, big moment) | In the chest lies the board of the game, very old: `みつけ○`. One nail, one た → **みつけた！** *Found you!* | | |

Then *pon*. The stones are tanuki. The well, the lantern, the bridge post, half of the bamboo, the moon in the puddle: *pon, pon, pon*, twenty of them roll out, stiff, laughing, straw in their fur. They all had said it, a hundred years ago: もう いいよ, *you can come now.* Nobody had come to look. `d2.hundred` And then the drumming in front of the moon. She may drum along: every belly has its own note (a toy that stays).
**Second reading** (nobody explains it, `re.` note after the end): もう いいよ is what one calls when one is well hidden. It is also what one says when something is forgiven: *it is all right now.*
**Teaches:** ぬき, たけ/け, ほる, から/たから, みつけた; 竹 (the stone at the edge, "two sprigs of bamboo"); た at the end = *it has happened* (first seed for a4d and for 来ました in the Letter). **Comes back:** かさ はし いし うえ なか の, きつね, all in one evening. した is avoided on purpose: it has a た of its own.
**Music:** hide and seek: the tune stops when he stops. At the end taiko on bellies, bamboo as xylophone. **Fox:** jealous. One small tanuki has turned into a paper fox and sits beside it, with a leaf on its head. **Code:** `ribbon.ts` and the knots of II-4 (signs on a string), `Frog`, `crab`, `umbrella` of II-1, III-2's loose lamp. The Echo Pool already knows both words, and it knew more than it said: たぬき “A teapot. No: a raccoon dog, pretending.” · たから “A treasure chest. It is empty, but it is a very good chest.” New: tanuki (two poses and *pon*, as shadows cheap), bamboo wood (instanced, `trees.ts`). **Risk:** nothing here has to be guessed by vocabulary alone: every word stands on or beside its thing.

### 5.2 a3c · ONE CAT, FLAT (Act III, after the cable car, before the street) · 本
**The hook.** *Japanese cannot count without saying what shape a thing has. Here the thing believes it.*

**When she arrives.** The lost property office of the cable car: one room as high as a church, a chest of drawers from floor to roof, two galleries, a ladder that is too short, a skylight full of snow, a cold stove. A hundred years of umbrellas, gloves, skis, one rabbit. On the ledger, in the middle of the page that matters, sleeps the cat from the shrine (I-2).
**In colour, the picture for the wall.** Winter night, a moon that takes up a third of the sky, and across it fly, like cranes, **hundreds of lost umbrellas**, red, blue, striped, each with a small tag on its handle, home to whoever forgot them. Below a tiny lit skylight with two people leaning out: one with a scarf, one with a watch as big as his head, waving.
**Who.** Beru. Once a year everything must be counted, and he has not got past page one for a hundred years: the five stamps for counting are of stone, and no lantern can read them: **枚 本 羽 杯 匹**.
**The mechanic: count it, and it is that.** Every tag says 一 and has a round hollow. A stamp in it: 一枚, *one, flat*; 一本, *one, long*; 一羽, *one, with wings*; 一杯, *one cupful*; 一匹, *one small animal*. The thing becomes it at once, and is itself again when the stamp comes out. The meaning is found on the shelves, where in the old days somebody counted properly: plates, blankets, maps: 枚. Umbrellas, skis, bottles: 本.

| # | Puzzle | |
|---|---|---|
| 1 | **The door** | locked from inside, a gap under it, a cat with a tag. 一枚: the cat is flat, like a rug with ears. It strolls under the door. *Click.* It opens and is very pleased with itself |
| 2 | **The gallery** | a gap between two galleries, 5 m. 一本: a cat, one, **long**. She walks across it. It purrs, so one has to hold on |
| 3 | **The pipe** | the key of the stove has fallen into a pipe with two bends. 一杯: a cat in a cup, up to the brim, with a face. She pours. (Everybody who has a cat knew it.) It comes out below, with the key in its mouth. The stove roars, the room gets its colour |
| 4 | **The top drawer** | too high. 一羽: the cat has wings and does not come back. The rabbit's drawer says 一**羽**, and that is no mistake: rabbits really are counted like birds. So count the rabbit: two ears flap, and up she goes |
| 5 | **The form** | the last page needs a signature of 一人, *one person*, who works here. Beru has to count, he cannot sign. Her leaf 人 on the cat: it stands up, puts on a cap, reads the form to the end, signs with its paw, and asks for its lunch break. It keeps the cap |
| 6 | **All of it** (big moment) | the last line of the ledger: 傘, a thousand umbrellas nobody ever fetched. "To be counted." She has five stamps. 枚 = a thousand flat ones, a carpet. 本 = right, and nothing happens: they lie there, correctly. **羽**: they open. All of them. The skylight flies up. They know the way: under the count every tag says 名, and a name |
| end | | one hollow is left. The cat. 一匹: a cat is a cat. Nobody had lost it. It had come by itself. It sits down on the fox |

**Funny:** every stamp fits everything: Beru 一本 (long, he can see dust on the cupboard for the first time), a glove 一人 (it waves), the fox lets nobody count it (`fox.tag`), herself 一枚 (she flutters off the ladder, unhurt). **Comes back:** 本 (I-3), 羽 (II-4, where 二羽 already was *two, birds*), 人, 一 二 三. **Teaches:** 枚 杯 匹, and why 本 羽 人 stand behind numbers; III-4's orders feel easy after it. **Music:** a clockwork waltz, one instrument per stamp. **Code:** `Cat` (flat, long, wings = scale and two extra parts), `Beru`, `vending`, looking views; umbrellas as one instanced mesh along curves. **Risk:** the cat in a cup must be a joke and not a cruelty: it climbs in by itself, it is comfortable.

### 5.3 a4d · ALREADY HERE (Act IV, after the steles, before the three elders) · 茶
**The hook.** *A verb has a tail. Turn the tail, and it has already happened.*

**When she arrives.** Above the clouds, just after sunrise, a mountain pass with a tea house of one room, open on three sides, a red parasol, benches. A long table, cups for fifteen, nobody. Everything stands still in the middle of what it was doing: a kettle about to boil, a snow slab about to fall, a door about to open.
**In colour, the picture for the wall.** The same table, full. Steam from fifteen cups stands in the first sun like small mountains, and everybody from the long ways round sits there as if they had been there all along: the stone dog under the table, a tanuki with a leaf on his head, the family from far away in borrowed coats, the cat with a cap, the engine looking in at the window. One place is free, with a red cushion. In front the sea of clouds, gold.
**Who.** The kettle. It is a hundred years old, and things that old have legs. It makes tea for whoever comes, and is always at the wrong time.
**The mechanic: two wheels.** On the counter stands a brass thing like a till: the left wheel shows a picture and the stem of a verb, with her old kanji wherever there is one: `来` *come*, `開き` *open*, `見` *look*, `聞き` *listen*, `休み` *rest*, `のみ` *drink*, `わき` *boil*, `おち` *fall*; the right wheel is the tail: **ます · ません · ました · ましょう**. The world does what stands there: it does it · it does *not* · it *has done* it, already · **let's**, both of us. No table of endings anywhere: one tail, four pictures, for every verb the same.

| # | Puzzle | |
|---|---|---|
| 1 | 開きます | the shutters open. 開きました: they have always been open; there is a bird's nest in them. She learns: ました does not show how. It is simply so |
| 2 | おちます | snow slab onto the path. おちません: it hangs in the air, one can walk over it. *Not falling* is a bridge |
| 3 | わきました | the kettle needs an hour. No, it does not |
| 4 | のみます | she drinks, alone. のみました: an empty cup, warm. のみ**ましょう**: a second cup slides over by itself, and there is nobody to hold it. The kettle looks at the door |
| 5 | 来ます / 来ません | somebody comes round the bend, and never arrives, because the way is long. きません: he turns round, hurt. Ohh. Quickly |
| 6 | **来ました** (big moment) | she turns the tail, and does not look. Behind her fifteen cups clink. They are here. They have been here for a while. And then once more のみ**ましょう** |

**Why it stands here:** 来ました, 言います and のみましょう are three lines of the Letter: *But you came. So I will say it. Let's have some coffee.* After this evening she knows what the tails do and nobody has told her why. (The three elders are not here, and nobody mentions them.) Guests are those she has met on detours, else the guard, the gardener, Moka, the crab.
**On the shelf** four tins, 春 夏 秋 冬: what floats in the cup is a petal, a firefly, a red leaf, a flake; everybody gets the tea that suits him. Beside the door, forgotten since summer, the flag 氷 that every tea house in Japan hangs out for shaved ice. The stone guard is 休みます in person. **Code:** steles strip, `theatre.ts` (verbs exist), everybody in `cast.ts`. **Risk:** 15 figures: cheap standing bodies, one draw per kind; must not steal the reunion of IV-3: nobody of the three is seen, and it is breakfast, not reconciliation.

### 5.4 a2e · TWO DROPS (between Act II and Act III) · 雨
**The hook.** *The weather house is two drops of rain away from being a power station.*
**The picture for the wall.** A crooked house on a rock in the storm, on its roof a row of white cloth dolls (てるてるぼうず, real, for good weather; hung upside down they ask for rain). Out of its chimney comes weather: a small thundercloud on a string, a lightning bolt like a crack in lapis lazuli, and from it a single wire with a hundred lamps runs up into the black mountain.
**Who.** The thunder's little daughter (子 stands on her bed), who is afraid of thunder. When it rumbles everybody holds their hands over their navel (a real old belief: the thunder steals it).
**The mechanic: cook under a roof.** 雨 is the hat of all weather. In the kitchen stands a pot with 雨 as its lid; what she puts under it comes out of the chimney: 云 → 雲 a cloud one can stand on · ヨ, a small broom → 雪 · 田 → 雷 thunder (that is why it always stands over rice fields) · 下 → 雫 one single drop, enormous · 田 with a tail → **電**. Weather is a tool: snow puts out, cloud carries, drop fills, thunder wakes.
**The puzzles:** 1 turn the dolls the right way up · 2 a cloud to the roof · 3 snow on the hot stove · 4 the daughter and her own thunder: 雷 as small as a cat, so that she can hold it · 5 the sign of the house, てんき, *weather*, and the fox who shakes two drops off its ear: **でんき**, *electricity* · 6 雷 lets its tail down and is 電: the plug. She plugs in the mountain; the switch says 光. Above the trees somebody switches on the night, and this time she knows who.
**Comes back:** 雨 雲 雫 雷 雪 田 下, the drops. **Facts:** 電 is playful ("thunder with its tail let down"); the two drops are true.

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
| 閉 見 (III-1, III-3) | a4d: verbs with tails |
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
| 2 | a2d Nobody Came Looking | warmest end, cheapest cast (shadows) | complete version from me first |
| 3 | a3c One Cat, Flat | funniest; needs the cat in five shapes | |
| 4 | a4d Already Here | brings everybody back, so it comes after the others | |
| 5 | a2e Two Drops | the most effects | |
| – | spares | when all of these stand | |

The first three can be built at the same time; they share only four files: `climb.ts`, `curriculum.ts`, `docs/acts/detours.md` (new), the list of glyphs. Each detour ships alone: a build without it has one fork less.
**Glyphs:** fonts lack 杯 匹 泣 洗 (`tools/fonts.py`); after adding a sign to `src/lang` run `tools/strokes.mjs`.
**Every detour is finished when:** `dry --reload`, `--help-only`, `--wild 600`, `--no-keys` pass; `dry --all` and `dry --all --long` reach the window; ART-REVIEW rubric 4 or better in every line; one player who knows no Japanese has been through it without help.

---

## 8. For a second pair of eyes

Everything Japanese here is mine and unchecked by the language lead. Please look at these first:

| # | What | My opinion |
|---|---|---|
| 1 | 二 三 田 目 大 天 太 犬 本 as "one stroke more" | correct as shapes and stroke counts. It is play, not history: never say 目 *comes from* 日 |
| 2 | 太 = "fat" | everyday word 太い, thick, fat; the bare sign as a label is fine for Stone Folk |
| 3 | Fire on the hill in the order 一 丿 乀, 19 + 29 + 27 fires | order of writing is right. Numbers are those of the great 大 above Kyoto (75 fires, lines of 80, 160 and 120 m: tabi-mag.jp/ky0388). In Kyoto it burns in August; we only say "every autumn" about *our* small stone. No claim about Kyoto unless in the notebook |
| 4 | しりとり pairs: ラ/ト ト/レ レ/ド ド/ア ア/ス ス/プ プ/ス ス/ト ト/ン | no pair needs a house rule (no ー, no small sign, no "drops do not count"). In real life many people let ト and ド meet: so the joke in P1 says "nearly" |
| 5 | プリン → プリンス / プリント · ストップ → トップ / スップ | real words, except スップ (nothing). トップ for a signal arm that goes up is our joke |
| 6 | トレイン | real, mostly in names (ブルートレイン). The everyday word is 電車 |
| 7 | シュッパツ、シンコウ！ | 出発進行, really called when the starting signal is clear. Spelling in katakana with ウ or ー? |
| 8 | "No word begins with ン" | what everybody says; dictionaries have a few dialect and foreign ones. ンジャメナ is the usual spelling of N'Djamena. The voice only says "There is one" |
| 9 | Engines at the lower end | Usui Pass, EF63: always coupled on the lower side, pushing uphill (asahi-net.or.jp/~PI5K-UN/usui/usui1.htm) |
| 10 | たぬき notes: かたさの たなか · はたしの うえた · いたし | た must never be taken from した or うた by mistake; no other た in them. The code is common in riddles for children |
| 11 | ねぎ ぬき, たまご ぬき · きつね as the name of a noodle dish | natural when ordering; そば or うどん by region, so the bowl only says きつね |
| 12 | もう いいよ, second reading "it is all right now" | true in that intonation and context. Please confirm that nobody finds it forced |
| 13 | みつけた！ | what the seeker calls. Right |
| 14 | 一枚 一本 一羽 一杯 一匹 一人; rabbits 一羽 | right; rabbits also 一匹 today. A cat as 一杯 is nonsense, on purpose |
| 15 | 来 開き 見 聞き 休み のみ わき おち + ます ません ました ましょう | all correct. わきましょう and おちましょう are grammatical and silly: they need a joke, not a solution |
| 16 | てんき / でんき, 雷 = 雨 + 田 | drops are true; 雷 as "over the rice field" is a memory trick |
| 17 | 四階 left out in hotels | true for many hospitals and hotels, "many" is enough |
