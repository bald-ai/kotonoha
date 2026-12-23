# REVIEW-EN.md: the English, read by somebody who did not write it

English editor, 23 Dec, from 18:45. **Contains the ending.** Read: TEAM, VISION, STORY, UI, the four act designs, the playtests; then every English string that is really in the game: `src/game/strings.data.ts` (380 lines), `src/scenes`, `src/ui`, `src/game`, `src/lang`.
Every change below is done, unless it says *Open*. Lines of the narrator were changed in the documents (` ```strings ` blocks), names of things in the scene files, the dictionary in `src/lang`. No Japanese was touched, no id was renamed, nothing was deleted.

**Verdict.** The voice holds. Dry, short, warm; the best lines were left alone. What was weak lay beside the voice: names of things in the hints (written by many hands, for people who know what a *notch*, a *slat*, a *vine* and *reeds* are), hints that said something the picture did not show, a few buttons that did not say what they do, and five places where the secret looked out.

---

## 1. Slips of the secret

| # | Where | What was wrong | Now |
|---|---|---|---|
| 1 | Settings, page "The letter" (`set.furi.touch`, `set.english.tap`) | "When **I** touch a word", "When **I** ask". The first "I" of the game must be the last line of the Letter. This page can be opened in IV-4 before she has read it | "When you touch a word", "When you ask" |
| 2 | Bag, 手 pushed onto 紙 before IV-3 | the answer came from the pot for all failures: "These two have nothing to say to each other." Untrue, and she remembers it. The right line (`fox.between`) had been written, and no code used it | "The fox sits down between the two. It is comfortable there." (`game.ts`, `join()`) |
| 3 | IV-3, the last word | the hints said that the fox helps: "The fox does it for you". It must not help with its own name (STORY §2) | lines of their own: the woman from the boat points, the fox hides behind her legs (`s43.drops1`, `.drops2`, `.half1`, `.half2`, `.paper1`, `.paper2`, `.help3`). For the last half: *The woman from the boat needs some paper. The fox makes itself small.* |
| 4 | Settings, after a climb was pasted in (`save.ok`) | "**There you are.**" is the key line of III-4 (`name.3`). Whoever moves to another computer hears it from a settings page | "Welcome back. The snow kept your place." |
| 5 | Settings (`set.furi`), note of へ | "kanji", "kana": two of the forbidden words of the classroom | "The small signs beside the big ones"; "The River Folk and the Lantern Folk write it the same way." |

Looked at and clean: `act3.close` ("You have lost your own letter": the one from the envelope, not the fox), the notes of てがみ and だいすき (never shown, the lexicon keeps them back), the captions of the notebook before and after, "letter" in `after.*` and on the cover (only after the ending), every label and hint name.

## 2. Hints: true, and in words she knows

The hint lines are built from a sentence and a name: "The fox is looking at the **{thing}**." So the name must work after "the", and it must be a word she can find in the picture. Rules now in STORY, "Hint lines".

**The sentences**

| id | Old | New | Why |
|---|---|---|---|
| hint.do1 | The fox pushes a leaf towards you and looks the other way. | The fox does it for you and looks the other way. | in most puzzles no leaf is pushed, the thing is simply done |
| hint.look2 | …The other one denies it. | …The other ear knows nothing. | *deny* is no word for a tired evening |
| hint.nose, hint.eyes *(new)* | | A paper nose points at the {thing}. It is only the wind. · The fox looks from the {a} to the {b} and back. For exercise. | in II-1, II-2, II-4 and II-F the fox rides in her bag: "The fox sits down next to…" and "The fox walks from…" described something that did not happen |
| hint.sit4, .sit5, .sit6, .eyes2, .nose2 *(new)* | the second step had one sentence for almost every puzzle: "…and back. For exercise." | …It thinks they should meet. · First the {a}, then the {b}. The fox is not saying anything. · …It likes the view. · …It has to point somewhere. They take turns with the old ones | the same joke five times in one evening is none; and "they should meet" says a little more to somebody who is really stuck |
| hint.orange, .snore, .wake, .warm, .noel | step 1 and step 2 were the same line, step 3 a general one | The envelope still smells of oranges. · Something in your bag is snoring. · You look into the bag. Somebody has to get out first. · Paper talks when it is warm. Not hot. Warm. · The smallest lamp holds its flame a little higher. | III-4, the envelope: the most beautiful moment of the act had the weakest help |
| s34.box, s34.label *(new)* | "The fox is looking at the somebody." | The fox sits very straight. It knows who this one is for. · The fox has read the label twice. It has no questions. | the present for the fox: it cannot look at itself |
| s42.you *(new)* | …to the courier and back | The fox looks from the stone to you and back. For exercise. | she is "you", never "the courier" |
| s43.plank *(new)* | "from the his stone to the hers" | The fox walks from his stone to hers and back. For exercise. | grammar |
| nud.light, nud.knot *(new)* | | Take the light to the board. One light for every sound. · Touch a gap, and the knot moves there. Then they read again. | two places where a new thing has to be done and nothing said so (II-1 first board, II-4 gate) |
| nud.rain | Two drops of rain, and the sound gets heavier. | Touch a sound again. Two drops of rain make it heavier. | says what to do |
| nud.play | The puppets do what is written. They never argue. | Move the words, then pull the cord. The puppets never argue. | says what to do |

**The names**

| Place | Old | New |
|---|---|---|
| I-1 | stake · reeds · dead twig · flat stone at the end of the stepping stones | wooden stick · tall grass · dry branch · flat stone at the end of the stone path |
| I-3 | "from the smoke to the smoke" · empty planting ring | left tag on the rope, right tag on the rope (clues: smoke, shape of the hill) · empty ring of stones |
| I-4 | the one pair of arms, the the other · post with the notches · blank slip · crumpled leaf · on the ledge | woman, child · post with the marks · blank tag · leaf in his hand · at the wall |
| I-5 | stone with its eyes shut, stone with a hand to its head · blank slip · gatepost · A long trunk | stone with the big ears · blank tag · post of the gate · A long wooden bar |
| II-1 | stone with a lever · boulder · board on the bank · toad | stone with a handle · big rock · board beside the water · fat frog |
| II-2 | round stone, rain stone · whirl on the small bowl · rock on the far bank · middle plank · mended sign | old round stone · spiral on the small bowl · rock on the other side · middle of the bridge · sign on the rock |
| II-3 | little round tags, round tags · new plate on the ledge | small round signs · new word on the shelf |
| II-4 | Find out why everybody is in towels. | Find out why they are all wearing towels. |
| II-1, III-4, I-4 *(shorter)* | ferry that does not move · small dark lamp under the lowest branch · ring at the end of your scarf | boat that does not move · small dark lamp under the tree · end of your scarf |
| III-1 | conductor, dark conductor, dark head · stone lever · chattering teeth · button that begins like them | girl with the cap · stone switch on the machine · teeth that say “su su su” · button that begins with “su” |
| III-2 | old plate | old sign |
| III-3 | square peg · first, third socket, socket in the middle · hollow in the chest · its forehead, its chest | square thing · first, third, middle hole in the robot’s chest · hole where a heart would be · the robot’s forehead, the robot’s chest |
| III-4 | way in · mouth of the old man · last socket · empty half of the mark on your badge | entrance · old man’s mouth · empty place for a lamp · empty half of your badge |
| IV-1 | dry vine · picture in the notebook: "What time of year is it? Yes." | dry plant on the rock · "What time of year is it? All of them." (the old one works only for native speakers) |
| IV-2 | stone at the left · other bank · word on the needle · glow | stone on the left · other side of the water · word on the high rock · light |
| IV-3 | the what they are muttering · wet slat · pale stain · empty hollow · long plank | three open mouths · wet piece of wood · pale mark · empty hole beside the water · long board |

One name for one thing, everywhere: **tag** (never slip), **sign** (never plate), **leaf**, **bag**, **notebook**, **stamp**, **label** (only on jars and presents).

## 3. The narrator

| id | Old | New | Why |
|---|---|---|---|
| pro.10 | The wind went up the mountain. So do you. | The wind goes up the mountain. So do you. | the story is in the present; *went … do* does not fit together |
| act1.close1 | It is made of paper. It had not thought about rain. | The fox is made of paper. It had not thought about rain. | first line after a cut: who is "it"? |
| s11.arrive | …a long time for company. | …a long time for visitors. | *company* is a firm in every schoolbook |
| s11.bow | It pays to be polite. | It is better to be polite. | idiom |
| s2f.ask | The fox studies the sky. | The fox finds the sky interesting. | *study* reads as school; the new one is drier |
| s33.arrive | It knew them all. | It knew them all by name. | makes the next line ("Then it forgot their names.") land |
| s43.know | None of them mentioned it. | None of them ever mentioned the others. | *it* pointed at nothing |
| s43.stones | They have been writing with the same stones all along. | All this time they were writing with the same stones. | *all along* is an idiom; the rest is easier |
| fox.meet | It looks as if you were late. | It looks at you as if you were late. | the old one was not English |
| fox.box | It likes that box. | It likes these boxes. | there is more than one |
| fox.light | It walks around every lamp. | It keeps away from every lamp. | *walks around* also means circling it, the opposite |
| s15.goal.face | Four words sit in the wrong places. Give them back. | …Put them back. | nobody took them |
| fin.trace | Touch one, and it lies under your brush. | Touch one, and paint over it. | says what to do |
| re.love | Big, and to like. | “Big” and “like”. | reads as a list of words, not as a sentence with a hole |
| re.moon | Now think of the ferrywoman. | Now think of the woman in the boat. | the word *ferrywoman* never came before |
| from.nagi, .kachi, .moka, .night, .grove (slips on the words of the Letter: who gave it to her) | from Nagi · from Kachi · from Moka · from the night keeper · from the Grove | from the woman in the boat · from the puppet theatre · from the man with the coffee · from the stone that sleeps all day · from the guard who is not tired | **the names Nagi, Kachi, Gama and Moka are never said or written in the game before the credits.** In the middle of the Letter she would have asked herself who that is |
| re.scarf | It can tangle. | It can get knots. | easier, and a red thread with knots is a picture |
| emp.kana.river, .lantern | Empty boxes. … More empty boxes. These ones have corners. | An empty shell. The River Folk know what goes on it. · A dark house. Every sound lights a window. | the pages are a turtle shell and a house now, not boxes |
| nud.hint *(unused)* | Stuck? Sit down. The fox gets bored and starts to help. | Stuck? Ask the fox. It helps, by accident. | nobody can sit down in the game |

## 4. Buttons, settings, the notebook

| id | Old | New |
|---|---|---|
| spell.go | Let it go | Ask the water *(it is the button that sends the word off; "let it go" also means "forget it")* |
| set.picture, .auto, .light, .full | Picture: As this computer likes it · Light · Fine · Everything | Picture quality: The computer decides · Fast · Fine · Finest |
| set.full | Whole screen | Full screen |
| set.again.no | Hold on to them | Keep them |
| book.prev | Page before | Previous page |
| fan.none | The wind was thorough. | The wind did a good job. |
| cred.tech, cred.rest | Letters: … · Pictures, music and snow made in code, for this | Fonts: … · The pictures, the music and the snow are made of code |

Quotes are set as a printer sets them (“ ” ’) in all lines, and `words()` in `src/ui/dom.ts` now does it for the dictionary too (*It’s cold, isn’t it.*).

Long hints lay on a sheet twice as wide as their text, with the fox on top of the first line. The sheet is now as wide as its lines and the fox stands beside them (`snug()` in `src/ui/tell.ts`); a hint may be a little wider than a line of the narrator, so most of them fit into two lines.

## 5. The ending and the giver's page

- **The Letter**: the translation is right and was left alone. The drink of the giver was built by hand ("some beer"): now "Let’s have a beer." as in the last picture.
- **What he sees first** had no word about what this page is for. New under the title (`gp.intro`): *Fill in what you like, then press “Make the gift”. You get one file: the whole game, with her name in it. That file is the present.*
- **What to try first** (`give.1`, was "Fill in the giver's page…", which is what he is doing already): *Try it first, on the computer she will use. Ten minutes are enough. Then make a fresh one for her.*
- **The drinks** were offered in Japanese only (コーヒー ココア おちゃ ワイン ビール). He cannot read that. Now: coffee, cocoa, tea, wine, beer.
- `give.7` told him to tell her to **sit down**. That does not exist. Now: *If she is stuck, tell her to click on the fox. It helps.*
- `give.10` "stop not speaking, put the kettle on" → *When three old friends start to talk again, go to the kitchen. You have fifteen minutes.*
- `gp.done` names the file and where it is; `gp.web` tells him how to come back; `gp.kata` says what to do with the guesses ("Take the one that sounds right."); `gp.read`: "It gives the ending away" → *It tells you how the story ends.*

## 6. The dictionary (`src/lang`)

Hard words replaced, the jokes kept: *hilarious* → very funny · *a nugget of gold* → a small piece of gold · *buckwheat noodles, hot* → hot noodles · *two inches tall* → as tall as your thumb · *red and festive* → as red as if it were going to a party · *the wind gets up* → wakes up · *It does not ring a bell* → Then it asks another frog. No. · *That may come in handy* → Keep it. · *has manners* → is polite · *You startled it* → You scared it · *An archery target* → A target for arrows. Nobody has ever hit it. · *fibres* → tiny threads · *leaping* flames → dancing · *broad daylight* → a bright day · *bolted* → locked · *wedged shut* → with a piece of wood to hold it · *tiny specks* → tiny dots · *A heart, drawn from life* → as it really looks · *a person who is all eye* → who is mostly an eye · *prickly* → with sharp leaves · *daybreak* → early morning · *blaze* → big fire · *Volcanologists* → The people who measure volcanoes · *the sprig above them* → the small sign · *an awning* → a roof of cloth · *transforms itself* → changes · *glimpsed in a gateway* → in a gateway · *Lamp, good!* → Light, good! (as everywhere else). The answer of the theatre "In Japanese the action always comes last." → "The action always comes last." (nobody in the game says *Japanese* before the last act).
`Candy: Not what the rice needs` → *Not what you meant*: there is no rice in II-2.

## 7. Rhythm

Counted in the code: most places have two to four lines and long pauses, I-1 has the most (eight lines and four small instructions). Nothing had to be cut. Two instructions came while a line of the narrator was still being read and wait for it now: *Hang it on something* (I-1, 2.5 → 7 s after the small stone has woken up; it is the first puzzle of the game, and three texts came within six seconds) and *Show him where to breathe* (II-4, 2 → 5 s). The titles and the first lines are pairs ("The Cat Loves the Fish" / "The cat loves the fish. It always ends the same way."): the title sets it up, the line pays it off. Left alone.

## 8. For the lead to decide

1. **"A postcard from this computer"** (Settings, `post.*`) is a test tool about speed. It is also in *her* copy. I would hide it when the page carries a gift (`isPersonal()`).
2. **Nothing tells her that she may ask.** A click on the fox or the key H gives help, and only the small label "Ask the fox" says so when the pointer is on it. `nud.hint` is ready ("Stuck? Ask the fox. It helps, by accident."). I would show it once, after the first hint that came by itself, when no other instruction is on the screen.
3. "It's cold, isn't it." and "The moon is beautiful, isn't it." have a full stop instead of a question mark. I kept it: he is not asking.
4. **Lines that no code uses**: `act4.open`, `fox.brush`, `fox.hand1–3`, `fox.tag`, `nud.back`, `nud.wind`, `nud.say`, `nud.book`, `nud.hint`, `hint.sit2`, `rest.1`, `rest.2`, `sys.back`, `sys.idle`, `sys.more`. Two of them are too good to lose: "You are back. The fox pretends it did not wait." (`sys.back`, when the window comes back after a while) and "A good place to stop. The snow keeps your footprints." (`rest.1`, end of an act).
5. **The way in to the giver's page** (type *giver* on the first picture, or keep a finger on the red seal for four seconds) stands nowhere in the game, on purpose. He has to be told together with the file. One sentence is enough: *Open the file, type the word giver, and follow the page.*

## 9. How it was checked

All changed places were played to the end without a browser when they landed (`tools/land.sh`), with type check, build and the tests for texts, fonts and rules. Seventeen of them were also played by the fox alone (`tools/dry.mjs <place> --help-only --read`): its help leads to the end everywhere, and I read every hint in the order in which she would see it. Photographed in a real browser: settings, settings of the letter, the giver's page behind its door, the empty sound pages; nothing is cut off and nothing runs over. The way of the giver was walked in a real browser with the landed build (`tools/giftcheck.mjs`): form, file, her copy, all in order. `tools/uicheck.mjs` at four window sizes: nothing cut off, nothing too small on a computer. The longest hints were looked at on their sheets and in III-3; not in every place.
