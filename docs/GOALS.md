# GOALS.md: what the ribbon says, from when to when

The first real player: “I legit dont get this game, what do I do?” The lines below existed and stood only on the pause page. Since then the ribbon at the upper left says them all the time ([UI.md](UI.md) §1b), and the pause page, too. So every open puzzle has one line.

- **The words** are in `docs/STORY.md`, “What to do”. Rule: a verb and a thing, at most 44 letters, in the words of the rules (put, leaf, sign, golden place, round stone, sound, lamp). It says WHAT to reach; from I-3 on never which leaf or where: that is the first hint of the fox. It never gives the answer to a riddle, never makes a joke, and nobody understands it only afterwards.
- **One thing at a time.** A puzzle with two steps has two lines (`Puzzle.goal`, or `goal()` in the scene): “Knock at the gate.”, then “Put a leaf into the ring on the gate.” Several places for one line: the strip shows small leaves that fill.
- **When** is decided in one place, `src/game/goals.ts`: a row is a line, the puzzles during which it stands, and sometimes a fact from which on it is next. The stage looks 2.5 times a second which puzzle is open, the same one the fox helps with. So nothing has to be set, changed or cleared by hand, and a saved game finds its line by itself. I-2 to I-5 and IV-2 work it out in their own code (`goal()` in the scene), and a few puzzles have more than one line (`Puzzle.goal`: I-D the first line, II-4 the ribbon, III-2 hooks and parcels, IV-1 what is missing in the garden).
- **Between two puzzles** (something is being shown) the line stays, or the next one is there already. The first line of a place is there from its first moment. A place that has been left cannot say anything any more.
- **Check:** `node tools/dry.mjs a2s3 --goals` (also with `--reload`, `--all`, and `tools/bot.mjs`) prints the line and the open puzzle after every step. It reads the tables below: an open puzzle without a line, or with one that is not in its row, for more than a second and a half is a fault, and so is another line after F5. `test/game-strings.test.mjs` compares the words here with STORY.md.

The column “puzzle” has the ids of the code (`-` = nothing to solve).

## P · One Letter Left

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| prologue | - | goal.p.page | Turn the letter. | while the page is out (`out`), until she has turned it (`turned`); before that no line: the title has said "Open" |
| prologue | - | goal.p.a | Ask at the window with the light. | from `read` (the street) until the light goes out |
| prologue | - | goal.p.up | Go up to the star. | from `dark` until she sets out and the star goes out (`wind`); then no line until the white |
| prologue | - | goal.p.b | Follow the letter up the mountain. | from the white until she walks up the mountain |

## I-1 · The Smallest Stone

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s1 | `leaf:山` | goal.1-1.a | Take the leaf. | the leaf 山 lies on the flat stone (flag `met`); before that no line |
| a1s1 | `look:A`, `set:mountain` | goal.1-1.b | Put the leaf on the mountain. | she has it, until the mountain is blue |
| a1s1 | `leaf:川` | goal.1-1.c | Take the leaf at the end of the bridge. | until she has 川 |
| a1s1 | `look:B`, `set:river` | goal.1-1.d | Put the leaf on the river. | until the river runs |
| a1s1 | `leaf:木` | goal.1-1.e | Take the next leaf. | until she has 木 |
| a1s1 | `line`, `look:C`, `set:tree` | goal.1-1.j | Walk until the wood becomes the sign. | from the leaf in her hand until the four pieces of wood are the sign; then the leaf goes in by itself, and the line is ticked |
| a1s1 | `leaf:人` | goal.1-1.g | One leaf is left. It is stuck to your back. | until she has 人 |
| a1s1 | `set:me` | goal.1-1.h | Whose word is this? Put it there. | until it is on herself |
| a1s1 | - | goal.1-1.i | Cross the river to the red gate. | from `whole` until she leaves |

## I-2 · Two Who Never Met

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s2 | `leaf:日`, `ring:sky` | goal.1-2.a | Put the leaf into the sky. | from the first moment until the sun is there (`sun`) |
| a1s2 | `leaf:月` | goal.1-2.b | There is another leaf. Take it. | the sun is there, the leaf 月 lies where the cat was |
| a1s2 | `ring:sky` | goal.1-2.b2 | Put it into the sky, too. | she has 月, until the moon is there (`moon`) |
| a1s2 | `leaf:水`, `leaf:火` | goal.1-2.c | Take the big sign off the sand. | the stones in the air have written a word that she has not taken yet |
| a1s2 | `ring:sky` | goal.1-2.c2 | Keep it. Now make it day again. | it is night, she has 水 and not yet 火 |
| a1s2 | `ring:sky` | goal.1-2.c3 | Keep it. Now make it night again. | it is day, she has 火 and not yet 水 (another order) |
| a1s2 | `set:step` | goal.1-2.d | Give the four things on the step their leaves. | she has all four leaves, until all four hang where they belong (`named`) |
| a1s2 | `door`, `ring:sky` | goal.1-2.e | The door needs two. Wake the other stone. | one of the two has pushed the door, until the other one has tried, too |
| a1s2 | `ring:both` | goal.1-2.f | Wake both stones at the same time. | both places in the sky are open (`apart`), until 日 and 月 are in them |
| a1s2 | - | goal.1-2.g | Go through the door. | both are awake (`met`), until she leaves |

## I-3 · The Guard Is Not Tired

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s3 | `ring:guard` | goal.1-3.a | Get past the stone guard. | from the first moment until he leans on his tree (`rest`) |
| a1s3 | `set:hill`, `ring:r1`, `ring:r2`, `ring:r3` | goal.1-3.b | Give the smoking hill its two leaves. | the guard sleeps, until 火山 hangs on the hill |
| a1s3 | `ring:hill`, `ring:r1`, `ring:r2`, `ring:r3` | goal.1-3.c | Make the volcano fall asleep. | the hill has its name, until 休 lies in its ring |
| a1s3 | `ring:r1`, `ring:r2`, `ring:r3`, then `ring:crown` | goal.1-3.d | Get up to the two lanterns on the cliff. | the hill sleeps, until the third tree stands |
| a1s3 | `onward` | goal.1-3.e | Walk over the treetops to the lanterns. | the forest is up (`mori`), until she is on the cliff |
| a1s3 | `onward` | goal.1-3.f | Go on between the two lanterns. | she is on the cliff, until she leaves |

## I-4 · Somebody Has to Hold the Wall

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s4 | `fist`, `look:father`, `look:mother`, `look:child`, `heavy`, `lift`, `set:family` | goal.1-4.a | See what the man in the mud is holding. | from the first moment until she has been with him (`fist`) |
| a1s4 | `set:family`, `look:father`, `look:mother`, `look:child`, `heavy`, `lift`, `ring:scarf`, `plough`, `man` | goal.1-4.put | Put the leaf where it belongs. | she carries the leaf of one of the three and its place is open (before the man has his) |
| a1s4 | `ring:scarf`, `set:family`, `lift` | goal.1-4.b | Find out who is strong here. | the plough did not move (`heavy`), until 力 is in her bag |
| a1s4 | `ring:scarf`, `set:family` | goal.1-4.wear | Make yourself strong. | 力 is in her bag, until it is tied to her scarf |
| a1s4 | `look:father`, `look:mother`, `look:child`, `heavy`, `lift`, `plough`, `set:family` | goal.1-4.c | Pull the plough through the field. | `fist`, until the plough did not move; again when she is strong, until the field is ploughed |
| a1s4 | `man`, `set:family` | goal.1-4.man | Make a leaf for the man out of two others. | the field is ploughed, until 男 is in her bag |
| a1s4 | `set:family` | goal.1-4.d | Give the three people their leaves. | she has 男, until the three places are right |
| a1s4 | `stone` | goal.1-4.stone | Pull the loose stone out of the wall. | he holds the wall (`family`), until the water has come |
| a1s4 | `ring:gap` | goal.1-4.e | Bring mother and child together. | the tub stops two metres short (`water`), until 女 and 子 are joined and the child has hugged everybody |
| a1s4 | `on` | goal.1-4.f | Go up to the lamp. The road goes on there. | everybody is hugged (`hugs`), until she leaves |

## The forks (behind I-4, II-3, II-F, III-1, III-4, IV-2, as far as their detours are built)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| fork | - | goal.fork | Choose a way. Both go up the mountain. | the whole time (docs/EXPANSION.md §1.2) |

## I-d · One Line Short (a detour behind I-4)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1d | `brook` | goal.1-d.take | Take the black line from the small stone. | from the first moment until she has taken the line off his knees |
| a1d | `brook` | goal.1-d.a | Get across the brook. Use the line. | she has the line, until she has crossed the brook (`over`) |
| a1d | `brook` | goal.1-d.over | Cross the brook on the two stones. | the line lies in the first sign and the two stones are there, until she is over |
| a1d | `stairs` | goal.1-d.b | Make the stairs one step longer. | `over`, until she is in the workshop (`up`) |
| a1d | `stairs` | goal.1-d.up | Three steps. Go up the stairs. | the line lies under 二, until she is up |
| a1d | `crow` | goal.1-d.c | Get the dot from the crow. Crows like fields. | `up`, until she has the dot (`got`) |
| a1d | `big` | goal.1-d.d | Find a place for the black dot. | `got`, until the dot is an ear and the block a dog (`dog`) |
| a1d | `throw` | goal.1-d.e | Finish the big sign on the hill. | `dog`, until it has brought the line back for the first time (`fetched`) |
| a1d | `stay` | goal.1-d.f | Stop the dog from fetching the line. | `fetched`, until it is a stone again over there and the line stays (`laid`) |
| a1d | `ring:torch` | goal.1-d.g | Light the torch. | `laid`, until the sign burns (`lit`) |
| a1d | `ear` | goal.1-d.h | Put the last dot on the burning sign. | `lit`, until the hill has got up (`hill`) |
| a1d | `nose` | goal.1-d.nose | Say hello. Click the big nose. | the hill has got up, until she has clicked its nose |
| a1d | `way` | goal.1-d.i | Walk over the big paw. | `hill`, until she has walked over the paw |

## I-5 · The Gate Has a Question

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s5 | `knock` | goal.1-5.a | Knock at the gate. | from the first moment until she has knocked (`knocked`) |
| a1s5 | `leaf:口`, `ask` | goal.1-5.ring | Put a leaf into the ring on the gate. | `knocked`, until the first sign lies in it, whichever it is |
| a1s5 | `ask` | goal.1-5.b | Give the gate a mouth. | it is awake (`awake`), until 口 lies in its ring |
| a1s5 | `ask`, `hear`, `who` | goal.1-5.c | Make the gate hear you. | it asks, until it has heard 人 |
| a1s5 | `who` | goal.1-5.g | Tell the gate who you are. | 耳 lies in its ring and it has not heard 人 yet |
| a1s5 | `light` | goal.1-5.d | See what is behind the gate. | it hears 水, until 日 or 月 lies in its ring |
| a1s5 | `peep` | goal.1-5.peep | Look through the crack. | 日 or 月 lies in it, until she has seen 川 (`seen`). Then 耳 again: goal.1-5.c |
| a1s5 | `what` | goal.1-5.what | Tell the gate what you saw. | `seen` and 耳 in the ring, until 川 is the answer |
| a1s5 | `open` | goal.1-5.e | Make the gate lift its heavy bar. | it knows (`told`), until it has turned round |
| a1s5 | `through` | goal.1-5.f | Go through the gate. | it has turned round, until she leaves |

## II-1 · Do Not Mention the Bridge

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s1 | `ki` | goal.2-1.a | Take the light “ki” to its board. | from the first moment until “ki” hangs under 木 |
| a2s1 | `kawa` | goal.2-1.b | Take the lights “ka wa” to their board. | “ki” hangs under 木, until “ka-wa” hangs under 川 |
| a2s1 | `crank` | goal.2-1.c | Turn the crank to pull up the anchor. | the river runs, until the anchor is up (`up`) |
| a2s1 | `four` | goal.2-1.d | Take each passenger’s word to its board. | the anchor is up (`up`), until the four are home (`tour`); four small leaves behind the line, one for each who is home |
| a2s1 | `wani` | goal.2-1.e | Click the new board. You can read it now. | the four are home, until the crocodiles have bowed (`wani`) |
| a2s1 | `kame` | goal.2-1.f | Take “ka me” to the board on the island. | before the white island, until it has its name and is awake (`risen`) |
| a2s1 | `way` | goal.2-1.g | Go up the river, towards the mountain. | the boat stands on the turtle, until 川上 |

## II-2 · Ask the Water Nicely

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s2 | `two wishes` | goal.2-2.a | The frog calls “a-me”. Ask the pool for it. | from the first moment until the first sweet has come (`ame`) |
| a2s2 | `two wishes` | goal.2-2.rain | One frog wants rain. Ask the pool for it. | `ame`, until it rains on the one frog (`rain1`) |
| a2s2 | `three presents` | goal.2-2.b | Get paper for the empty drawer. | until the drawer is full of paper (`kami`) |
| a2s2 | `wake it` | goal.2-2.c | Wake the big pool. Ask it for a hand. | until the big hand has come up (`hand`) |
| a2s2 | `ha-shi` | goal.2-2.d | Ask the big pool for a bridge. | until the chopsticks lie across (`sticks`) |
| a2s2 | `big rain` | goal.2-2.e | Cross the pool on the chopsticks. | until she has been on the other side (`crossed`) |
| a2s2 | `big rain` | goal.2-2.f | Make it rain for the dry frogs. | from then until the great rain (`rain`) |
| a2s2 | `umbrella` | goal.2-2.g | Ask the pool for an umbrella. | while she is wet, until the hand has given her an umbrella (`kasa`) |
| a2s2 | `leaf:喬` | goal.2-2.half | Take the leaf from the far rock. | she has an umbrella (`kasa`), until she has 喬 |
| a2s2 | `ring:bridge` | goal.2-2.h | Put the two halves of the sign together. | until 木 and 喬 are 橋 |
| a2s2 | `ha-shi with a sign`, `this ha-shi` | goal.2-2.i | Ask the big pool for a real bridge. | she has 橋, until the bridge stands and the woman comes with her board (`sign`) |
| a2s2 | `this ha-shi` | goal.2-2.j | Get past the woman on the bridge. | the woman is there (`sign`), until she has walked down the middle (`passed`) |
| a2s2 | `this ha-shi`, - | goal.2-2.k | Go on to the theatre, on the right. | from then until she leaves; also instead of j for whoever stood on that side already when the woman came |

## II-3 · The Cat Loves the Fish

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s3 | `wood` | goal.2-3.a | Make a forest on the stage. | from the first moment until 森 stands on the stage. Two small leaves |
| a2s3 | `come` | goal.2-3.b | Call the actors onto the stage. | the forest stands (`forest`) and the right door is open, until cat and fish have come |
| a2s3 | `cord` | goal.2-3.k | Pull the cord to start the play. | the words hang there (`open3`), until the old ending has been played once (`old`) |
| a2s3 | `swap` | goal.2-3.c | Let the fish eat the cat this time. | `old`, until が and を have changed places and the fish has eaten the cat |
| a2s3 | `night` | goal.2-3.d | Make it night on the stage. | `open4`, until 夜 hangs over the stage |
| a2s3 | `moon` | goal.2-3.e | Call the moon onto the stage. | it is night (`night`), until 月 is in the frame and the moon has come |
| a2s3 | `eat` | goal.2-3.f | Let one of them eat the moon. | the moon is on the rail (`moon`), until it is eaten |
| a2s3 | `home` | goal.2-3.g | Get the moon back into the sky. | everybody has gone home (`open5`), until the three frogs hang there as かえる. Three small leaves |
| a2s3 | `love` | goal.2-3.l | Finish the sentence on the left door. | the left door is open (`open6`), until 好 is in its frame |
| a2s3 | `paint` | goal.2-3.m | Write the sign for “and”: “to”. | `love`, until と is written: it is a round word now (`to`) |
| a2s3 | `and` | goal.2-3.h | Find an ending where nobody is eaten. | `to`, until the two have dinner together |
| a2s3 | `road` | goal.2-3.j | Follow the moon’s road over the water. | the theatre is hers (`open8`), until she leaves |

## II-d · Nobody Came Looking (a detour behind the theatre)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2d | `kasa` | goal.2-d.a | Open the umbrella: one sign is too many. | from the first moment until か た さ says かさ (`n1`) |
| a2d | `ring:wood` | goal.2-d.b | Follow him. Put the leaf into the wood. | he has run into the wood (`met`), until 竹 is in the ring |
| a2d | `note2` | goal.2-d.c | Take the extra signs out of his note. | the wood is open (`bow`), until his note says はしの うえ |
| a2d | `names` | goal.2-d.d | He is on the bridge. Click the wrong name. | `n2`, until the stone that is none has been found |
| a2d | `twin` | goal.2-d.m | One of you is not you. Click it. | while there are two of her (not saved) |
| a2d | `stems` | goal.2-d.e | He is a bamboo now. Click the wrong name. | `stone`, until he is no stem any more |
| a2d | `dig` | goal.2-d.f | Take one sign out, and the fox digs. | `stem`, until ほたる says ほる |
| a2d | `lid` | goal.2-d.g | Make the empty chest a treasure. | the chest is there (`dug`), until it says たから |
| a2d | `board` | goal.2-d.h | Put your last sign on the old board. | `treasure`, until the last plate hangs on the old board |
| a2d | `party` | goal.2-d.n | Drum with them. Click a belly. | all of them are found (`found`), while they climb the hill, drum and write |
| a2d | `more`, `way` | goal.2-d.i | Play again at the old stem, or go on. | afterwards (`wrote`) |
| a2d | `round` | goal.2-d.o | Click every wrong name. | a round of the game that never ends |
| a2d | `hide` | goal.2-d.l | Hide. Click a stump. | all twenty sit on the hill again, until she stands on a stump |

## II-E · Two Drops

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2e | `dolls` | goal.2-e.a | Turn the dolls the right way up. | from the first moment until all eight hang right (`calm`) |
| a2e | `ring:pot` | goal.2-e.b | Make weather that can carry you up. | `calm`, until the cloud lies beside her |
| a2e | `ride` | goal.2-e.h | Click the cloud and ride up. | as long as 雲 is there and she is below, until she stands in the room (`up`) |
| a2e | `ring:pot`, `drum` | goal.2-e.c | Cool down the hot drum. | `up`, until there is snow on the drum (`cool`) |
| a2e | `ring:pot` | goal.2-e.d | Cook a thunder as small as a cat. | `cool`, until 雷 lies in the lap of the girl (`cat`) |
| a2e | `hook`, `tail` | goal.2-e.e | Give the small thunder its tail. | `cat`, until 雷 has its tail (`tail`) |
| a2e | `plug` | goal.2-e.i | Plug the tail into the post. | `tail`, until it sits in the socket (`plug`) |
| a2e | `sign` | goal.2-e.f | Make the roof say what the post says. | `plug`, until it says でんき (`on`) |
| a2e | `valley0`, `way`, `valley`, `enough` | goal.2-e.g | Look into the glass dome in the room, or go on. | from the light on (`on`) |

## II-4 · Where to Breathe

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s4 | `gate` | goal.2-4.a | It should say shoes. Move the knot. | from the first moment until the knot in the sign is in the right gap (`dressed`) |
| a2s4 | `enter` | goal.2-4.f | The gate is open. Go in. | `dressed`, until she goes in (`gate`) |
| a2s4 | `ribbon` | goal.2-4.b | Give his sentence four gaps to breathe. | `gate`, until all four knots hold. Four small leaves, one for every knot that is right |
| a2s4 | `two` | goal.2-4.c | Show him which “niwa” means two birds. | the four hold, until 二 and 羽 lie on it. Two small leaves |
| a2s4 | `way` | goal.2-4.e | Cross the water on his sentence. | he has sung (`sung`), until she leaves |

## II-F · Loud, Then Quiet

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2f | `tube` | goal.2-f.a | Write “fire flower” on the big tube. | from the first moment until 花 and 火 are in the tube. Two small leaves. (Fire first, as in English, are sparks) |
| a2f | `sounds` | goal.2-f.b | Spell the word with the floating lights. | `pictures`, until は な ひ sit in the round holes. Three small leaves |
| a2f | `drops` | goal.2-f.e | Make “hi” a little heavier: “bi”. | the paper flower hangs its head (`wilted`), until the two drops have fallen |
| a2f | `fuse` | goal.2-f.f | Light the big tube. | `sounds`, until she has lit it |
| a2f | `own` | goal.2-f.d | Write your own words on the sky. | the first great flower (`fired`), and as long as she likes |
| a2f | `spark` | goal.2-f.g | One spark is still up there. Catch it. | the two have said their sentences (`quiet`), until she has it, or it lands on a nose |
| a2f | `lights` | goal.2-f.h | Follow the lights up the mountain. | the lamps are on (`lamps`), until she leaves |

## III-1 · One Passenger

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s1 | `sign` | goal.3-1.sign | Click a word on the board. | from the first moment until she has clicked one, or goes into the car |
| a3s1 | `ring:chika` | goal.3-1.lamp | Wake the girl with the cap. | until 火 burns in her (`lit`) |
| a3s1 | `car` | goal.3-1.car | Read the word that glows, then click it. | she has the badge (`badge`), until the car starts: ドア, ベル, ライト, スタート, four small leaves |
| a3s1 | `calls` | goal.3-1.look | She calls three things. Click them outside. | `go`, until カワ, ツキ and ヤマ are found (`yama`) |
| a3s1 | `car` | goal.3-1.car | Read the word that glows, then click it. | at the upper station, from the moment ストップ glows: ストップ, ドア, two small leaves, until she stands outside (`out`) |
| a3s1 | `soup` | goal.3-1.soup | Give the frozen man what he asks for. | until he has his soup (`soup`) |
| a3s1 | `soup` | goal.3-1.hot | The soup is frozen. Make the machine hot. | something frozen has come out (`cold`), as long as the lever stands on 水 |
| a3s1 | - | goal.3-1.next | Get into the next cable car. | `round2`, until she is in the second car |
| a3s1 | `car2` | goal.3-1.again | Get this one going, too. You can read it. | in the second car, until it starts, three small leaves |

## III-c · One Cat, Flat (the long way round behind III-1)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3c | `door` | goal.3-c.door | Get the cat under the door. | from the first moment until the door is open (`in`) |
| a3c | `enter` | goal.3-c.enter | The door is open. Go in. | until she stands in the hall |
| a3c | `climb` | goal.3-c.climb | Climb up to the cat. | on the floor of the hall, until she is on the gallery |
| a3c | `over` | goal.3-c.over | Make the cat as long as the gap. | until the cat is 本 |
| a3c | `walk` | goal.3-c.walk | Walk over the cat. | until she is on the other side (`over`) |
| a3c | `pour` | goal.3-c.pour | Get the cat through the pipe. | until the stove burns (`handle`) |
| a3c | `up` | goal.3-c.up | Make the rabbit carry you up. | until the rabbit has carried her up (`up`) |
| a3c | `staff` | goal.3-c.staff | Only staff may open it. Make the cat staff. | until the shutter is open (`staff`) |
| a3c | `fly` | goal.3-c.fly | Let the umbrellas fly home. | until the umbrellas open |
| a3c | `aloft` | goal.3-c.aloft | Hold on to the rabbit. Go with them. | while they fly out through the roof, until she is out there, too (`flown`) |
| a3c | `one` | goal.3-c.one | Count the man, too. | until he is 一人 (`one`) |
| a3c | `two` | goal.3-c.two | He is not alone. Change his number. | until they are 二人 (`two`) |
| a3c | `cat` | goal.3-c.cat | Count the cat once more, as what it is. | until the cat is 匹 (`end`) |
| a3c | - | goal.3-c.toy | Count what comes, or go on through the door. | `end`, for ever: the toy |

## III-2 · Strong Coffee

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s2 | `lower` | goal.3-2.shops | Put each sign over its shop. | from the first moment until all four are right (`lower`), four small leaves |
| a3s2 | `upper` | goal.3-2.parcels | Take each parcel to its shop. | from the cup of coffee (`cup`) until everybody upstairs has his thing (`upper`), one small leaf for each |
| a3s2 | `hut` | goal.3-2.hut | The little house has lost a lamp. Find it. | until イ is in トイレ (`relief`) |
| a3s2 | `hut` | goal.3-2.hut2 | Put the lamp into the sign of the little house. | instead of it while she holds イ |
| a3s2 | `gate` | goal.3-2.gate | The gate has lost a lamp, too. Find it. | until ラ is in スライド (`la`) |
| a3s2 | `gate` | goal.3-2.gate2 | Put the lamp into the sign over the gate. | instead of it while she holds ラ |
| a3s2 | `out` | goal.3-2.out | Go through the gate. | `out`, until she leaves |

## III-3 · It Used to Know Everybody

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s3 | `bark` | goal.3-3.a | Wake the robot. Make the dog bark. | from the first moment until the bark is in her arms |
| a3s3 | `bark` | goal.3-3.mouth | Give the robot the bark of the dog. | instead of a while she holds ワンワン, until it barks (`bark`) |
| a3s3 | `heap` | goal.3-3.b | Get the snow away from the shed. | until ゴロゴロ is in her arms |
| a3s3 | `heap` | goal.3-3.hand | Give the robot the rolling sound. | instead of b while she holds it, until the snow is rolled away (`heap`) |
| a3s3 | `handle` | goal.3-3.c | Take what the dog has dug up. | until she has the handle |
| a3s3 | `peg` | goal.3-3.d | Put the handle on the shed. | until it is on the wall of the shed |
| a3s3 | `light` | goal.3-3.e | Get some light into the dark shed. | until キラキラ is in her arms |
| a3s3 | `light` | goal.3-3.eye | Give the robot the sparkling sound. | instead of e while she holds it, until it is in the eye |
| a3s3 | `turn` | goal.3-3.f | Get the lift going. | until グルグル is in her arms |
| a3s3 | `turn` | goal.3-3.crank | Give the robot the turning sound. | instead of f while she holds it, until it is in the hand |
| a3s3 | `drawer` | goal.3-3.lift | Ride up with the lift. | until she stands under the roof |
| a3s3 | `drawer` | goal.3-3.g | Find the heart in one of the drawers. | up there, until she holds the heart (`box`) |
| a3s3 | `hollow` | goal.3-3.h | Put the heart into the robot’s chest. | until the heart is in the chest (`hollow`) |
| a3s3 | `beat` | goal.3-3.i | One beat is too few. Find it a second one. | until her own beat is in her arms |
| a3s3 | `beat` | goal.3-3.mine | Give the robot your heartbeat. | instead of i while she holds it, until there are two beats (`beats`) |
| a3s3 | `blind` | goal.3-3.call | The robot cannot see. Click it to stop it. | it lights everything but the lamps, until it has come to her (`mended`) |
| a3s3 | `ring:brow` | goal.3-3.j | Help the robot see again. | until 目 is on its forehead (`see`) |
| a3s3 | `badge` | goal.3-3.k | Wipe the snow off the plate on its chest. | until the snow is off its badge (`name`) |
| a3s3 | `shoulder` | goal.3-3.l | Climb onto his hand. | until she sits on his shoulder |
| a3s3 | `lane` | goal.3-3.lane | Click the lamps along the lane. | on his shoulder (`ride`), three small leaves, until they leave |

## III-4 · Say It in the Dark

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s4 | `ring:chika`, `box`, `arch` | goal.3-4.a | The big sign has a hole. Put a lamp in. | from the first moment until the sign over the entrance is whole (`arch`). `ring:chika` and `box` exist only without III-1 |
| a3s4 | `stalls` | goal.3-4.b | Take each sign to its stall. | until every stall has its sign (`stalls`) |
| a3s4 | `stalls` | goal.3-4.k | Every sign has one wrong lamp. Swap them. | instead of b for whoever comes from the lamp street, until every sign is right (`stalls`) |
| a3s4 | `orders` | goal.3-4.c | Read the board. Bring each table its order. | until all tables are served (`orders`) |
| a3s4 | `words` | goal.3-4.d | Half of the big sign is missing. Put it in. | until his sign is 読 (`read`) |
| a3s4 | `words` | goal.3-4.fire | Hold the blank paper over the fire. | `read`, until the writing has come up (`words`) |
| a3s4 | `star` | goal.3-4.press | Press the red button at the tree. | three strings are lit, until the star shines (`star`) |
| a3s4 | `star` | goal.3-4.e | One lamp is missing. Take it from a sign. | the star shines, until ト is in スター (`to`) |
| a3s4 | `star` | goal.3-4.put | Put the lamp into the empty place. | instead of e while she has a lamp in her hands |
| a3s4 | `star` | goal.3-4.f | Now press the red button again. | `to`, until it is dark and everybody has said his name (`names`) |
| a3s4 | `star` | goal.3-4.again | Press again. One, and one more. | in the dark, until the tree is lit (`tree`): every press one more ring |
| a3s4 | `gifts` | goal.3-4.g | Take each present to the name on it. | until everybody has a present |
| a3s4 | `ring:badge` | goal.3-4.h | Your badge has a gap. Put a leaf into it. | `ask`, until 夕 and 口 are 名 (`mark`) |
| a3s4 | `envelope` | goal.3-4.bag | Open your bag. | `mark`, until the envelope is in her hands (`bag`) |
| a3s4 | `envelope` | goal.3-4.warm | Warm the envelope, but do not burn it. | until the name is on the envelope (`name`) |
| a3s4 | - | goal.3-4.fly | Let your name fly. | the letters hang over her head (`fly`), until the last one is on its way (`flown`) |
| a3s4 | - | goal.3-4.j | Go up the stairs. | from then until she takes the stairs |

## III-D · Nothing Begins with N (the long way round behind III-4)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3d | `first` | goal.3-d.a | Find the car that begins with ト. | from the first moment until the second car hangs on and it is night (`night`) |
| a3d | `middle` | goal.3-d.b | Add the next car. Look at the last lamp. | until the soup hangs on and the engine has left alone (`alone`) |
| a3d | `lever` | goal.3-d.c | The engine cannot be in front. Move it. | until the lever says 下 (`low`) |
| a3d | `plug` | goal.3-d.d | Find a car that fits before the engine. | until a wrong pair has met down there (`seen`) |
| a3d | `plug` | goal.3-d.e | Find a loose lamp for the pudding car. | until プリン is プリンス (`prince`) |
| a3d | `plug` | goal.3-d.e2 | Put the lamp behind the pudding. | instead of d or e while she holds ス |
| a3d | `start` | goal.3-d.b | Add the next car. Look at the last lamp. | the pudding fits now (`prince`): instead of f until it hangs on |
| a3d | `start` | goal.3-d.f | Add the last car. | until everybody is coupled (`all`) |
| a3d | `go` | goal.3-d.go | Pull the green lever. The train is ready. | until it goes (`riding`) |
| a3d | - | goal.3-d.ride | Click the cars. Each one can do something. | on the way up (`riding`), until the train is at the top (`top`) |
| a3d | `far` | goal.3-d.g | Something is under the snow. Brush it off. | from the top until the yellow car hangs on (`far`) |
| a3d | `out` | goal.3-d.h | Follow the white path. | from then until she takes the white path or goes down again (`out`) |

## IV-1 · Four Kinds of Weather

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4s1 | `plate` | goal.4-1.a | Wake the stone beside the broom. | from the first moment until ある is いる |
| a4s1 | `dress` | goal.4-1.b | Give the garden a season. | until a season hangs anywhere |
| a4s1 | `ice` | goal.4-1.c | Get across the pond. | until the crystal has made 氷 of 水 |
| a4s1 | `islet` | goal.4-1.d | Take the leaf from the island. | until she has 春 |
| a4s1 | `sow` | goal.4-1.e | Make the ground warm enough for the seed. | while it is not spring where the box stands |
| a4s1 | `sow` | goal.4-1.f | Plant the seed from the box. | until the seed is in the ground |
| a4s1 | `grow` | goal.4-1.g | Take the leaf from the new plant. | until she has 夏 |
| a4s1 | `grow` | goal.4-1.h | Make the small tree grow. | until it is summer there |
| a4s1 | `grow` | goal.4-1.i | Take the red leaf from the top of the tree. | until she has 秋 |
| a4s1 | `grow` | goal.4-1.j | Make the tall tree bear fruit. | until the tree bears fruit |
| a4s1 | `breakfast` | goal.4-1.k | Make the pond freeze again. | whenever there is no ice and she needs it |
| a4s1 | `breakfast` | goal.4-1.l | Roll the big fruit over the ice to the bear. | until the fruit lies before the bear |
| a4s1 | `breakfast` | goal.4-1.m | Wake the bear. Breakfast is ready. | until the bear has eaten |
| a4s1 | `vines` | goal.4-1.n | Go through his cave to the last tree. | until she stands on the ledge |
| a4s1 | `vines` | goal.4-1.o | Find a way up to the white screen. | until summer hangs on the rock |
| a4s1 | `vines` | goal.4-1.p | Give the white picture its season. | summer is there, but a panel is still white |
| a4s1 | `vines` | goal.4-1.q | Climb up to the screen and go through it. | all four are there, until she leaves |

## IV-2 · Careful What You Write

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4s2 | `p1` | goal.4-2.a | Take the word out of the stone. | from the first moment until 大きい is out of the river’s stone |
| a4s2 | `p1` | goal.4-2.b | Find a smaller word for the river. | until she has 小さい |
| a4s2 | `p1` | goal.4-2.c | Put the small word into the river’s stone. | until the river is small |
| a4s2 | `p1` | goal.4-2.d | Step over the river. | until she is across |
| a4s2 | `p2` | goal.4-2.e | Become as tall as you really are. | until 小さい is off her stone |
| a4s2 | `p3` | goal.4-2.f | The small stone wants to be big. Help him. | until he is big |
| a4s2 | `p3` | goal.4-2.g | Make the giant small again. | until he is small again |
| a4s2 | `p4`, `p5` | goal.4-2.h | Make the mountain high. | until the mountain is high |
| a4s2 | `p5`, `p4` | goal.4-2.i | Get the moon off the mountain. | while the moon sits on the last stone, and until its own stone says something else |
| a4s2 | `p5` | goal.4-2.m | Too dark to read. Give the moon a place. | on top, and no moon in the sky |
| a4s2 | `p6` | goal.4-2.j | Make the sun rise. | the last stone can be read, until the sun is up |
| a4s2 | `p7` | goal.4-2.k | Make the river in the valley big again. | until the river is big again |
| a4s2 | - | goal.4-2.l | Go on over the clouds. | from the moment its stones come up out of the clouds until she leaves |

## IV-D · Already Here (detour)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4d | `open` | goal.4-d.a | Turn the crank. | from the first moment until the crank has gone round once |
| a4d | `open` | goal.4-d.b | Turn the right wheel, then the crank. | until the shutters are up (`open`) |
| a4d | `over` | goal.4-d.c | Make the stones fall. | until the stones fall |
| a4d | `over` | goal.4-d.d | Stop the stones in the air. | until they hang (`hung`) |
| a4d | `over` | goal.4-d.e | Walk over the stones to the spring. | until the kettle has water (`over`) |
| a4d | `boil` | goal.4-d.f | Make the kettle boil. | until it has boiled (`boiled`) |
| a4d | `table` | goal.4-d.g | Get the table out into the sun. | until it stands outside (`out`) |
| a4d | `two` | goal.4-d.h | Drink some tea. | until she has had her first cup (`sip`) |
| a4d | `two` | goal.4-d.i | Drink the next cup together. | until the second cup stands there (`two`) |
| a4d | `come` | goal.4-d.j | Make the guests come. | until they are here (`here`) |
| a4d | `tea` | goal.4-d.k | They sleep. Make it that they have slept. | until they are awake (`rested`) |
| a4d | `tea` | goal.4-d.l | Drink the tea together, all of you. | until fifteen cups are in the air (`cheers`) |
| a4d | `wish` | goal.4-d.m | Read the card and make its wish come true. | while a wish hangs over somebody (five of them, nobody has to) |
| a4d | - | goal.4-d.n | Stay as long as you like, or go home. | from then until she leaves |

## IV-3 · Three People Not Speaking

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4s3 | `hello` | goal.4-3.a | Say hello to the three people. | from the first moment until they have turned away again (`met`) |
| a4s3 | `fire` | goal.4-3.b | Light the fire. One word, three ways. | until 火 ひ ヒ stand on the stand (`fire`): three small leaves |
| a4s3 | `labels` | goal.4-3.c | Carry the old lady to the warm water. | until め has come off the old lady (`me`). From here on two small leaves: the two boxes |
| a4s3 | `labels` | goal.4-3.d | Carry her to the man with the hammer. | until メ has come off her, too (`me2`) |
| a4s3 | `labels` | goal.4-3.bath | One more box. Carry her to the warm water. | instead of c when the big box is open already (`merry`) |
| a4s3 | `labels` | goal.4-3.tap | One more box. Carry her to the hammer. | instead of d when the small box is open already (`ame`) |
| a4s3 | `labels` | goal.4-3.e | Each box has lost a sign. Put them back. | both signs have come off her, until both tins are open (`kin`) |
| a4s3 | `plank` | goal.4-3.f | Put a stone under each end of the board. | until both stones lie in their hollows: two small leaves |
| a4s3 | `plank` | goal.4-3.g | Lay the board across the water. | until the board lies on both (`bridge`) |
| a4s3 | `tea` | goal.4-3.h | The kettle sings. Make tea. | until the cups are there (`cups`) |
| a4s3 | `tea` | goal.4-3.i | Pour tea for the others. | until the tea is poured (`tea`): three small leaves |
| a4s3 | `words` | goal.4-3.j | There is a leaf in your cup. Find its place. | until 言葉 stands there (`words`) |
| a4s3 | `drops` | goal.4-3.k | One sign is still missing its two drops. | until the two drops have fallen (`kotoba`) |
| a4s3 | `tag` | goal.4-3.l | Find out how to write the fox’s name. | until が is か (`drops`) |
| a4s3 | `tag` | goal.4-3.m | Find the two stones for this word. | until 手 and 紙 stand side by side: two small leaves |

## IV-4 · A Letter

Alena played it by hand: KNOWING WHAT TO DO 4 of 10. So there is one line wherever her hand is wanted, and none where something happens by itself.

| scene | moment | id | line | until |
|---|---|---|---|---|
| a4s4 | `hand` | goal.4-4.a | Hold out your hand. The fox is shy. | until its forehead lies in her hand |
| a4s4 | `ask` | goal.4-4.b | Put the word on the fox. | until it hangs there |
| a4s4 | `deliver1` | goal.4-4.c | Deliver the letter. | until she has touched it |
| a4s4-letter | `read` | goal.4-4.d | Click a line. It reads itself to you. | until two lines are read; again after nine idle seconds |
| a4s4-letter | `fold` | goal.4-4.e | There is still the fold. Open it. | until it is open |
| a4s4-letter | `back` | goal.p.page | Turn the letter. | only after seven idle seconds: the line of the prologue once more |
| a4s4 | `still` | goal.4-4.f | One word is not true any more. Turn it. | after four seconds, until ある is いる |
