# GOALS.md: what the STRIP says, from when to when

Since stage 6 (28 December) every open puzzle has one line that is **always on the screen**: the strip, upper left (src/ui, G1 in stage 6). It says what to do now. A real player had seen none of these lines, because they stood only on the pause page. The pause page and the fox's hints use the same line.

- **The words** are in `docs/STORY.md`, “What to do”. Rule: a verb and a thing, at most 44 letters, in the words of the rules (put, leaf, sign, ring, round stone, sound, lamp). It says WHAT to reach. It never gives the answer to a riddle, never makes a joke, and nobody understands it only afterwards.
- **One thing at a time.** A puzzle with two steps has two lines (`Puzzle.goal`, or `goal()` in the scene): “Knock at the gate.”, then “Put a leaf into the ring on the gate.” Several places for one line: the strip shows small leaves that fill.
- **When** is decided in one place, `src/game/goals.ts`: a row is a line, the puzzles during which it stands, and sometimes a fact from which on it is next. The stage looks 2.5 times a second which puzzle is open, the same one the fox helps with. So nothing has to be set, changed or cleared by hand, and a saved game finds its line by itself. I-2 to I-5 and IV-2 work it out in their own code (`goal()` in the scene), and a few puzzles have more than one line (`Puzzle.goal`: I-D the first line, II-4 the ribbon, III-2 hooks and parcels, IV-1 what is missing in the garden).
- **Between two puzzles** (something is being shown) the line stays, or the next one is there already. The first line of a place is there from its first moment. A place that has been left cannot say anything any more.
- **Check:** `node tools/dry.mjs a2s3 --goals` (also with `--reload`, `--all`, and `tools/bot.mjs`) prints the line and the open puzzle after every step. It reads the tables below: an open puzzle without a line, or with one that is not in its row, for more than a second and a half is a fault, and so is another line after F5. `test/game-strings.test.mjs` compares the words here with STORY.md.

The column “puzzle” has the ids of the code (`-` = nothing to solve).

## P · One Letter Left

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| prologue | - | goal.p.a | Ask at the window with the light. | from the cover until the world is white (flag `white`) |
| prologue | - | goal.p.b | Follow the letter up the mountain. | from the white until she walks up the mountain |

## I-1 · The Smallest Stone

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s1 | `look:A`, `set:mountain` | goal.1-1.a | Put the leaf on the mountain. | from the first moment until 山 hangs on the mountain |
| a1s1 | `look:B`, `look:C`, `set:valley` | goal.1-1.b | Put a leaf on each: river, tree, you. | as soon as the three leaves 川 木 人 can be found, until all three tags are right |
| a1s1 | - | goal.1-1.c | Cross the river to the red gate. | from the great flood (`whole`) until she leaves |

## I-2 · Two Who Never Met

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s2 | `ring:sky`, `set:step` | goal.1-2.a | Put the leaf into the round mirror. | from the first moment until it is day or night for the first time |
| a1s2 | `ring:sky`, `set:step` | goal.1-2.b | Wake the other stone, too. Find its leaf. | one of the two has been awake (`sun` or `moon`), the other one not yet |
| a1s2 | `set:step` | goal.1-2.c | Put a leaf on each: stones, cup, fire. | both have been awake, until the four tags are right |
| a1s2 | `door`, `ring:sky` | goal.1-2.d | The door needs two. Wake the other stone. | the tags are right (`named`), until the doors have been pushed from both sides |
| a1s2 | `ring:both` | goal.1-2.e | Wake both stones at the same time. | two mirrors (`apart`), until 日 and 月 stand side by side |
| a1s2 | - | goal.1-2.f | Go through the door. | both are awake (`met`), until she leaves |

## I-3 · The Guard Is Not Tired

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s3 | `ring:guard` | goal.1-3.a | Get past the stone guard. | from the first moment until he leans on his tree (`rest`) |
| a1s3 | `set:hill`, `ring:r1`, `ring:r2`, `ring:r3` | goal.1-3.b | Put two leaves on the smoking hill. | the guard sleeps, until 火山 hangs on the hill |
| a1s3 | `ring:hill`, `ring:r1`, `ring:r2`, `ring:r3` | goal.1-3.c | Make the volcano fall asleep. | the hill has its name, until 休 lies in its ring |
| a1s3 | `ring:r1`, `ring:r2`, `ring:r3`, then `ring:crown` | goal.1-3.d | Plant trees until you can climb up. | the hill sleeps, until the third tree stands |
| a1s3 | `onward` | goal.1-3.e | Walk over the treetops to the lanterns. | the forest is up (`mori`), until she leaves |

## I-4 · Somebody Has to Hold the Wall

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s4 | `fist`, `look:father`, `look:mother`, `look:child`, `heavy`, `lift`, `set:family` | goal.1-4.a | Get the man out of the mud. | from the first moment until she has been with him (`fist`) |
| a1s4 | `ring:scarf`, `set:family`, `lift` | goal.1-4.b | Find a leaf that makes you strong. | the plough did not move (`heavy`), until 力 is in her bag |
| a1s4 | `ring:scarf`, `set:family` | goal.1-4.wear | Put the strong leaf on yourself. | 力 is in her bag, until it is tied to her scarf |
| a1s4 | `look:father`, `look:mother`, `look:child`, `heavy`, `lift`, `plough`, `set:family` | goal.1-4.c | Pull the plough through the field. | `fist`, until the plough did not move; again when she is strong, until the field is ploughed |
| a1s4 | `man`, `set:family` | goal.1-4.man | Make a leaf for the man out of two others. | the field is ploughed, until 男 is in her bag |
| a1s4 | `set:family` | goal.1-4.d | Put the right leaf on all three. | she has 男, until the three tags are right and the water has come |
| a1s4 | `gap` | goal.1-4.e | Bring mother and child together. | the tub stops two metres short (`water`), until 女 and 子 are joined and the child has hugged everybody |
| a1s4 | `on` | goal.1-4.f | Climb the wall. The road goes on up there. | everybody is hugged (`hugs`), until she leaves |

## The forks (behind I-4, II-3, II-F, III-1, III-4, IV-2, as far as their detours are built)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| fork | - | goal.fork | Choose a way. Both go up the mountain. | the whole time (docs/EXPANSION.md §1.2) |

## I-d · One Line Short (a detour behind I-4)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1d | `brook` | goal.1-d.take | Take the black line from the small stone. | from the first moment until she has taken the line off his knees |
| a1d | `brook` | goal.1-d.a | Cross the brook. Put the line into the sign. | she has the line, until she has crossed the brook (`over`) |
| a1d | `stairs` | goal.1-d.b | Make the stairs one step longer. | `over`, until she is in the workshop (`up`) |
| a1d | `crow` | goal.1-d.c | Get the black dot from the crow. | `up`, until she has the dot (`got`) |
| a1d | `big` | goal.1-d.d | Put the dot on the sign at the big rocks. | `got`, until the dot is an ear and the block a dog (`dog`) |
| a1d | `throw` | goal.1-d.e | Finish the big sign on the hill. | `dog`, until it has brought the line back for the first time (`fetched`) |
| a1d | `stay` | goal.1-d.f | Stop the dog from fetching the line. | `fetched`, until it is a stone again over there and the line stays (`laid`) |
| a1d | `ring:torch` | goal.1-d.g | Light the torch. | `laid`, until the sign burns (`lit`) |
| a1d | `ear` | goal.1-d.h | Put the last dot on the burning sign. | `lit`, until the hill has got up (`hill`) |
| a1d | `way` | goal.1-d.i | Walk over the big paw. | `hill`, until she has walked over the paw |

## I-5 · The Gate Has a Question

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a1s5 | `knock` | goal.1-5.a | Knock at the gate. | from the first moment until she has knocked (`knocked`) |
| a1s5 | `leaf:口`, `ask` | goal.1-5.ring | Put a leaf into the ring on the gate. | `knocked`, until the first sign lies in it, whichever it is |
| a1s5 | `ask` | goal.1-5.b | Give the gate a mouth. | it is awake (`awake`), until 口 lies in its ring |
| a1s5 | `ask`, `hear`, `who` | goal.1-5.c | The gate cannot hear you. Give it ears. | it asks, until it has heard 人 |
| a1s5 | `who` | goal.1-5.g | Tell the gate who you are. | 耳 lies in its ring and it has not heard 人 yet |
| a1s5 | `light` | goal.1-5.d | See what is behind the gate. | it hears 水, until 日 or 月 lies in its ring |
| a1s5 | `peep` | goal.1-5.peep | Look through the crack. | 日 or 月 lies in it, until she has seen 川 (`seen`). Then 耳 again: goal.1-5.c |
| a1s5 | `what` | goal.1-5.what | Tell the gate what you saw. | `seen` and 耳 in the ring, until 川 is the answer |
| a1s5 | `open` | goal.1-5.e | Give the gate hands to lift the bar. | it knows (`told`), until it has turned round |
| a1s5 | `through` | goal.1-5.f | Go through the gate. | it has turned round, until she leaves |

## II-1 · Do Not Mention the Bridge

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s1 | `ki` | goal.2-1.a | Give the tree its name back. The woman in the boat knows it. | from the first moment until “ki” hangs under 木 |
| a2s1 | `kawa` | goal.2-1.b | Give the river its name back, too. No water, no boat. | “ki” hangs under 木, until “ka-wa” hangs under 川 |
| a2s1 | `crank` | goal.2-1.c | Get the boat moving. Something holds it. | the river runs, until the anchor is up (`up`) |
| a2s1 | `four` | goal.2-1.d | Four passengers, four places. Find out who wants to go where. | the passengers queue, until the four are home (`tour`) |
| a2s1 | `wani` | goal.2-1.e | Get past the four logs. They have eyes. | after the tour, until the crocodiles have bowed (`wani`) |
| a2s1 | `kame` | goal.2-1.f | One white island is in the way. Find out what it is called. | before the white island, until it has its name and is awake (`risen`) |
| a2s1 | `way` | goal.2-1.g | The turtle carries you now. Go up the river, to the mountain. | the boat stands on the turtle, until 川上 |

## II-2 · Ask the Water Nicely

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s2 | `two wishes` | goal.2-2.a | Two frogs, two wishes. Give both of them what they want. | from the first moment until it rains on the one frog (`rain1`) |
| a2s2 | `three presents` | goal.2-2.b | The man with the box has an empty drawer. Fill it. | until the drawer is full of paper (`kami`) |
| a2s2 | `wake it` | goal.2-2.c | The big pool is asleep. Wake it up. | until the big hand has come up (`hand`) |
| a2s2 | `ha-shi` | goal.2-2.d | Find a way across. The big pool is awake now. | until the chopsticks lie across (`sticks`) |
| a2s2 | `big rain` | goal.2-2.e | Get to the other side. Chopsticks are better than nothing. | until she has been on the other side (`crossed`) |
| a2s2 | `big rain` | goal.2-2.f | The frogs on the rocks are dry. Give them real rain. | from then until the great rain (`rain`) |
| a2s2 | `umbrella` | goal.2-2.g | It rains, and the fox is made of paper. Keep it dry. | while she is wet, until the hand has given her an umbrella (`kasa`) |
| a2s2 | `ring:bridge` | goal.2-2.h | One sign is broken in two. Half of it is over there. Put it together. | until 木 and 喬 are 橋 |
| a2s2 | `ha-shi with a sign` | goal.2-2.i | The others cannot walk on chopsticks. Get them a real bridge. | she has 橋, until the bridge stands (`bridge`) |
| a2s2 | `this ha-shi` | goal.2-2.j | The woman from the boat stands on the bridge. Get past her. | until she has walked down the middle (`passed`) |
| a2s2 | `this ha-shi`, - | goal.2-2.k | Go to the theatre. It is over there, where the light is. | from then until she leaves; also instead of j for whoever stood on that side already when the woman came |

## II-3 · The Cat Loves the Fish

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s3 | `wood` | goal.2-3.a | The theatre needs a forest. So far it has one tree. | from the first moment until 森 stands on the stage |
| a2s3 | `come` | goal.2-3.b | The stage is ready. Call the actors. | the forest stands (`forest`), until cat and fish have come |
| a2s3 | `swap` | goal.2-3.c | The cat always eats the fish. Give the story another ending. | the old ending has been played (`open3`), until the fish has eaten the cat, too |
| a2s3 | `night` | goal.2-3.d | The cat needs something else to eat. By day nobody comes. | `open4`, until 夜 hangs over the stage |
| a2s3 | `moon` | goal.2-3.e | It is night on the stage now. Call somebody. | it is night, until the moon has come |
| a2s3 | `eat` | goal.2-3.f | Give the cat something to eat that is not an actor. | the moon is on the rail, until it is eaten |
| a2s3 | `home` | goal.2-3.g | The moon is in the cat. Get it back into the sky. | the moon is in the cat (`open5`), until the frogs hang there as かえる |
| a2s3 | `and` | goal.2-3.h | Find an ending in which nobody gets eaten. | the last card (`open6`), until the two have dinner together |
| a2s3 | `paint` | goal.2-3.i | The last card is still white. Paint it. | `open7`, until the last card is painted |
| a2s3 | `road` | goal.2-3.j | The play is over. Follow the road of the moon. | the theatre is hers (`open8`), until she leaves |

## II-d · Nobody Came Looking (a detour behind the theatre)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2d | `bowls` | goal.2-d.a | Three bowls, three frogs. The boards say what must not be in them. | from the first moment until egg and leek are back where they came from |
| a2d | `ring:wood` | goal.2-d.b | He has run into the bamboo. It does not let you in yet. | the pot has run into the wood (`served`), until 竹 is in the ring |
| a2d | `count` | goal.2-d.j | Somebody wants to be looked for. There is a stem with a worn place. | the wood is open (`bow`), until she has counted |
| a2d | `note1` | goal.2-d.c | He has left a note. One of its signs should not be there. | `counted`, until the first note says かさの なか |
| a2d | `umbrella` | goal.2-d.k | He says where he is. Go and look. | the note is read (`n1`), until the umbrella is open |
| a2d | `names` | goal.2-d.d | One of these things has a name that is not quite right. | `umbrella`, until the stone that is none has been found |
| a2d | `stems` | goal.2-d.e | He is one of the stems. He has made one mistake. | `stone`, until he is no stem any more |
| a2d | `dig` | goal.2-d.f | He owes you a treasure. Read what stands in front of the fireflies. | `stem`, until ほたる says ほる |
| a2d | `lid` | goal.2-d.g | The chest is empty. It says so. Do something about that. | the chest is there (`dug`), until it says たから |
| a2d | `board` | goal.2-d.h | One word on the old board is not finished. | `treasure`, until the last plate hangs on the old board |
| a2d | `round` | goal.2-d.i | Play again, or show them a leaf. The path goes on by the lamp. | all of them are found (`found`): the game that never ends |
| a2d | `hide` | goal.2-d.l | They are counting. This time you hide. Any stump will do. | all twenty sit on the hill again, until she stands on a stump |

## II-E · Two Drops

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2e | `dolls` | goal.2-e.a | The wind does not let you in. Look at who hangs in it, and how. | from the first moment until all eight hang right (`calm`) |
| a2e | `ring:pot`, `ride` | goal.2-e.b | The door is up there. The pot makes weather. Which one can carry you? | `calm`, until she stands in the room (`up`) |
| a2e | `ring:pot`, `drum` | goal.2-e.c | The drum is much too hot. Cool it down. | `up`, until there is snow on the drum (`cool`) |
| a2e | `ring:pot` | goal.2-e.d | She is afraid of thunder. She likes cats. Look at the two words. | `cool`, until 雷 lies in the lap of the girl (`cat`) |
| a2e | `hook`, `tail`, `plug` | goal.2-e.e | Her cat has no tail. The mountain has no light. | `cat`, until the tail sits in the socket (`plug`) |
| a2e | `sign` | goal.2-e.f | Everything is plugged in. But what does it say on the roof? | `plug`, until it says でんき (`on`) |
| a2e | `valley0`, `way`, `valley`, `enough` | goal.2-e.g | Her valley stands on the low table. You may. | from the light on (`on`) |

## II-4 · Where to Breathe

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2s4 | `gate` | goal.2-4.a | Get them back into their clothes. They did what the sign said. | from the first moment until the knot in the sign is in the right gap (`gate`) |
| a2s4 | `ribbon` | goal.2-4.b | Show the gardener where to breathe. | until the ribbon is cut in all the right places; again when a cut is undone |
| a2s4 | `ribbon` | goal.2-4.c | He can breathe now. But one word means two things. Show him which. | the cuts are right, until 二 and 羽 lie on it |
| a2s4 | - | goal.2-4.d | There is nothing to do now. Listen to him. | he has sung (`sung`), until the stones float |
| a2s4 | `way` | goal.2-4.e | The water is back. Cross it on the stones. | `afloat`, until she leaves |

## II-F · Loud, Then Quiet

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a2f | `tube` | goal.2-f.a | Find out what the big tube is for. | from the first moment until 花 and 火 are in the tube |
| a2f | `sounds` | goal.2-f.b | The tube has its picture. Now it wants to hear the word. | `pictures`, until はなび is spelled and the two drops have fallen |
| a2f | - | goal.2-f.c | There is nothing to do now. Look up. | `sounds`, while it is loud, and again from `own` until the evening is over |
| a2f | `own` | goal.2-f.d | Write something on the sky. | `shown`, while there is powder left |

## III-1 · One Passenger

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s1 | `ring:chika` | goal.3-1.a | The girl with the cap is a lamp. Light her. | from the first moment until 火 burns in her |
| a3s1 | `car` | goal.3-1.b | Get the cable car going. The girl points at what it needs. | she has the badge (`badge`), until the car starts |
| a3s1 | `car` | goal.3-1.c | Get off at the next station. Until then, look out of the window. | `go`, until she stands on the station (`out`) |
| a3s1 | `soup` | goal.3-1.d | Get the man out of the ice. He wants something hot. | until he has his soup (`soup`) |
| a3s1 | - | goal.3-1.e | The next cable car is waiting. Get in. | the stamp is in the book (`round2`), until she is in the second car |
| a3s1 | `car2` | goal.3-1.f | Get the second car going, too. The girl has her mouth full. | in the second car, until it starts |
| a3s1 | - | goal.3-1.g | There is nothing to do now. Look out of the window. | `go2`, until she arrives |

## III-c · One Cat, Flat (the long way round behind III-1)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3c | `door`, `enter` | goal.3-c.a | The key is inside. So is everything else. Get in. | from the first moment until she stands in the hall |
| a3c | `over` | goal.3-c.b | The stove has lost its handle. The way to it begins on the other side. | until she has walked over the cat (`over`) |
| a3c | `pour` | goal.3-c.c | The handle is in the pipe. Something has to go through and bring it out. | until the stove burns (`handle`) |
| a3c | `up` | goal.3-c.d | There is a cupboard under the roof. Find somebody who can get up there. | until the rabbit has carried her up (`up`) |
| a3c | `staff` | goal.3-c.e | Only staff may open it. Find some. | until the shutter is open (`staff`) |
| a3c | `fly` | goal.3-c.f | Hundreds of umbrellas. Count them so that they can go home. | until the umbrellas are gone (`flown`) |
| a3c | `one`, `two`, `cat` | goal.3-c.g | Everything has been counted. Almost everybody, too. | `flown`, until the cat has been counted (`end`) |
| a3c | - | goal.3-c.h | The chute has something for you. Or go on: the door is open. | `end`, for ever: the toy |

## III-2 · Strong Coffee

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s2 | `lower` | goal.3-2.a | Four shops have lost their signs. Give them back. | from the first moment until all four hooks have a sign |
| a3s2 | `lower` | goal.3-2.b | Every shop has a sign now. Get the light on. | all four are taken, right or not, until the big switch has turned the light on (`lower`) |
| a3s2 | `upper` | goal.3-2.c | The other parcels belong to the shops up the stairs. Take them there. | from there, through the coffee, until every shop has a parcel |
| a3s2 | `upper` | goal.3-2.d | Every parcel has found a shop. Get the light on up here, too. | every shop has one, until the light is on (`upper`) |
| a3s2 | `gate` | goal.3-2.e | Get the big gate open. Its sign has a hole. | `upper`, until ラ is in the sign of the gate |
| a3s2 | `hut` | goal.3-2.f | The man at the gate needs the toilet. Help him. | until イ is in トイレ (`relief`). If she does this first, the line of the gate stays |
| a3s2 | `out` | goal.3-2.g | The gate is open. Go through. | `out`, until she leaves |

## III-3 · It Used to Know Everybody

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s3 | `bark` | goal.3-3.a | The robot is asleep. Wake it up. | from the first moment until it barks (`bark`) |
| a3s3 | `heap` | goal.3-3.b | Get the robot’s heart out of the shed. The snow is in the way. | until the snow is rolled away (`heap`) |
| a3s3 | `handle` | goal.3-3.c | The dog has dug something up. Go and get it. | until she has the handle |
| a3s3 | `peg` | goal.3-3.d | Find out where the handle belongs. | until it is on the wall of the shed |
| a3s3 | `light` | goal.3-3.e | Get some light into the shed. It is dark in there. | until キラキラ is in the eye |
| a3s3 | `turn` | goal.3-3.f | The heart is high up under the roof. Get the lift going. | until グルグル is in the hand |
| a3s3 | `drawer` | goal.3-3.g | The heart is in one of the three drawers. Find it. | until she holds the heart (`box`) |
| a3s3 | `hollow` | goal.3-3.h | Give the robot its heart back. | until the heart is in the chest (`hollow`) |
| a3s3 | `beat` | goal.3-3.i | One beat is not enough. The robot needs a second one. | until there are two beats (`beats`) |
| a3s3 | `ring:brow` | goal.3-3.j | The robot works again, but it cannot see. Help it. | it lights everything but the lamps, until 目 is on its forehead (`see`) |
| a3s3 | `badge` | goal.3-3.k | Find out what the robot is called. | until the snow is off its badge (`name`) |
| a3s3 | `shoulder` | goal.3-3.l | He wants to carry you. Climb up. | until she sits on his shoulder |

## III-4 · Say It in the Dark

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3s4 | `ring:chika`, `box`, `arch` | goal.3-4.a | Get into the market. The sign over it has a hole. | from the first moment until the sign over the entrance is whole (`arch`). `ring:chika` and `box` exist only without III-1 |
| a3s4 | `stalls` | goal.3-4.b | The stalls have lost their signs. Give them back. | until every stall has its sign (`stalls`) |
| a3s4 | `stalls` | goal.3-4.k | One lamp in every sign belongs to another stall. Let them change places. | instead of b for whoever comes from the lamp street, until every sign is right (`stalls`) |
| a3s4 | `orders` | goal.3-4.c | Nobody got what they ordered. Bring them the right things. | until all tables are served (`orders`) |
| a3s4 | `words` | goal.3-4.d | The old man’s papers are blank. Find out what he is selling. | until the writing has come up over the fire (`words`) |
| a3s4 | `star` | goal.3-4.e | Light the big tree. One lamp is missing. | three strings are lit, until ト is in スター (`to`) |
| a3s4 | `star` | goal.3-4.f | All the lamps are there. Light the big tree. | from then until the tree is lit (`tree`) |
| a3s4 | `gifts` | goal.3-4.g | Bring everybody their present. The labels say who gets what. | until everybody has a present |
| a3s4 | `ring:badge` | goal.3-4.h | Everybody here has a name. Fill the empty half of your badge. | `ask`, until 夕 and 口 are 名 (`mark`) |
| a3s4 | `envelope` | goal.3-4.i | Find out who your envelope is for. | until the name is on the envelope (`name`) |
| a3s4 | - | goal.3-4.j | Go up the stairs. The lamps show the way. | from then until she takes the stairs |

## III-D · Nothing Begins with N (the long way round behind III-4)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a3d | `first` | goal.3-d.a | The first car has a light. Find out who can hold on to it. | from the first moment until the second car hangs on and it is night (`night`) |
| a3d | `middle` | goal.3-d.b | Make the train longer. Look at the end of each word. | until the soup hangs on and the engine has left alone (`alone`) |
| a3d | `lever` | goal.3-d.c | Nobody can hold on to the engine. Find out why. | until the lever says 下 (`low`) |
| a3d | `plug` | goal.3-d.d | The engine has to be last. It needs a sign to hold on to. | until a wrong pair has met down there (`seen`) |
| a3d | `plug` | goal.3-d.e | The pudding has room for one more lamp. Two are loose. | until プリン is プリンス (`prince`) |
| a3d | `start`, `go` | goal.3-d.f | One car is left, and one engine. Say it. | until the train is at the top (`top`) |
| a3d | `far` | goal.3-d.g | The engine still looks behind itself. Look there, too. | from the top until the yellow car hangs on (`far`) |
| a3d | `out` | goal.3-d.h | One word begins with ン after all. The post says where to go now. | from then until she takes the white path or goes down again (`out`) |

## IV-1 · Four Kinds of Weather

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4s1 | `plate` | goal.4-1.a | There is a broom, and nobody to hold it. Wake somebody up. | from the first moment until ある is いる |
| a4s1 | `dress` | goal.4-1.b | The garden has no season. Give it one. | until a season hangs anywhere |
| a4s1 | `ice`, `breakfast` | goal.4-1.c | Get across the pond. There is no bridge. | until the pond is frozen; again when it has thawed before she has 春 |
| a4s1 | `islet` | goal.4-1.d | Something pink is out there on the small island. Get it. | until she has 春 |
| a4s1 | `sow` | goal.4-1.e | Plant the seed from the box. It does not like every season. | until the seed is in the ground |
| a4s1 | `grow` | goal.4-1.f | Make the small tree grow until it has fruit. | until the tree bears fruit in autumn |
| a4s1 | `breakfast` | goal.4-1.g | A bear sleeps in front of the tunnel. Bring him breakfast. | until the bear has eaten |
| a4s1 | `vines` | goal.4-1.h | Get up to the white screen. You need something to climb on. | until summer hangs on the rock |
| a4s1 | `vines` | goal.4-1.i | One picture on the screen is still white. Its season is missing. | summer is there, but a panel is still white |
| a4s1 | `vines` | goal.4-1.j | All four seasons are there. Go through the screen. | all four are there, until she leaves |

## IV-2 · Careful What You Write

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4s2 | `p1` | goal.4-2.a | Get to the other side of the sea. | from the first moment until the sea is a brook and she is across |
| a4s2 | `p2` | goal.4-2.b | Everything here is much too big. Do something about it. | until 小さい is off her stone |
| a4s2 | `p3` | goal.4-2.c | The small stone has a wish. Find out what it is. | until he has been big, and small again |
| a4s2 | `p4` | goal.4-2.d | The moon is sitting on a molehill. Find out why. | until she has been at the stone in the hill |
| a4s2 | `p5` | goal.4-2.e | It is a very small mountain. Make it grow. | until the mountain is high and the moon is not in the way |
| a4s2 | `p5` | goal.4-2.f | The moon sits on the last stone. Put it somewhere else. | on top, while the moon sits on the last stone |
| a4s2 | `p6` | goal.4-2.g | Up here it is still night. Make it morning. | the last stone can be read, until the sun is up |
| a4s2 | `p7` | goal.4-2.h | The morning has everything except a river. Bring it back. | until the river is big again |
| a4s2 | - | goal.4-2.i | The path goes on over the clouds. | from then until she leaves |

## IV-D · Already Here (detour)

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4d | `open` | goal.4-d.a | The tea house is shut. Turn the wheels and see what happens. | from the first moment until the shutters are up (`open`) |
| a4d | `over` | goal.4-d.b | The spring is on the other side. There are plenty of stones, all falling. | until the kettle has water (`over`) |
| a4d | `boil` | goal.4-d.c | The kettle needs an hour. You do not have to wait that long. | until it has boiled (`boiled`) |
| a4d | `table` | goal.4-d.d | The table has to go out into the sun. It is much too heavy. | until it stands outside (`out`) |
| a4d | `two` | goal.4-d.e | The tea is ready. There is one tail you have not tried yet. | until the second cup stands there (`two`) |
| a4d | `come` | goal.4-d.f | There are fifteen cups. Somebody should come. | until they are here (`here`) |
| a4d | `tea` | goal.4-d.g | They are all here, and they are all asleep. After that: tea, for everybody. | until fifteen cups are in the air (`cheers`) |
| a4d | `wish` | goal.4-d.i | Everybody here has a wish, and the till can write it. | while a wish hangs over somebody (eleven of them, nobody has to) |
| a4d | - | goal.4-d.h | You can stay as long as you like. The way home goes behind the house. | from then until she leaves |

## IV-3 · Three People Not Speaking

| place | puzzle | id | line | from when to when |
|---|---|---|---|---|
| a4s3 | `fire` | goal.4-3.a | They are all cold. Get the fire going. | from the first moment until 火 ひ ヒ stand at the bowl (`fire`) |
| a4s3 | `labels` | goal.4-3.b | Two presents, and each label has lost a sign. Find both signs. | until both tins are open (`kin`) |
| a4s3 | `plank` | goal.4-3.c | Lay the long board across the water. It has to stay there. | until the board lies on both stones (`bridge`) |
| a4s3 | `tea` | goal.4-3.d | Nobody wants to speak first. Make some tea. | until the tea is poured (`tea`) |
| a4s3 | `words` | goal.4-3.e | They all want to say something. Find the word for it. | until 言葉 stands there (`words`) |
| a4s3 | `drops` | goal.4-3.f | Almost. The word does not sound right yet. | until the two drops have fallen (`kotoba`) |
| a4s3 | `tag` | goal.4-3.g | One tag is left. Find out how to write the fox’s name. | until 手 and 紙 stand side by side |

## IV-4 · A Letter

None. Everything there happens by itself or is only a gesture, and the title of the place is a secret until it appears.
