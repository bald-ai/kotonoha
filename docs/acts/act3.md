# ACT III: THE LANTERN FOLK (katakana)

Owner: designer of Act III. Written against VISION v2.1, GATE (B4, B5, B6, B11, B19), LANGUAGE v2 and the engine on main (scene ids `a3s1`…`a3s4`, shots, nav, `ctx.interact`, reveal channels).
If something here is not clear enough to build without asking, that is a bug in this file: tell me.

Contents: 0 The act in one page · 1 Rules the whole act uses · 2 Any name · 3 III-1 Cable car · 4 III-2 Lamp Street · 5 III-3 The Robot · 6 III-4 The Market · 7 III-4 without III-1 to III-3 (spine build) · 8 Ledgers · 9 Difficulty curve · 10 Systems, props, people, what to cut first · 11 Japanese needed · 12 Sound · 13 Facts · 14 Risks

---

## 0. The act in one page

**Act I was looking. Act II was listening. Act III is switching things on.** In the lantern town every written sign is a row of lamps, and *what the sign says is what the thing becomes*.

**The reversal.** On the river she heard a word and searched for its sign. Here she sees the thing, she has known the word all her life, and the sign says it with an accent: ko-o-hi-i … *coffee!* The click belongs to her. The game never says "it is English". She finds that out when a door closes and a small person shouts "doa!".

**The through-line: somebody who has a name for everything, except for you.** Chika, a small lantern girl, is the conductor of the cable car. She does what Japanese train crews really do: she points at each thing with a white glove, calls its name, and adds "yoshi!" (good!). In the first minute of the act she points at the player: "anata… yoshi." (you… good), because there is no name to call. In the last minute she points at the player and calls her name.

| Scene | What is wrong | What the player does | What it gives the next scene |
|---|---|---|---|
| **III-1 Cable car** | The conductor has gone out, the line is dead, the world is white | Lights her (火 on 人 = 光), learns the panel by pressing, thaws the stationmaster | Night, and a way up to the town |
| **III-2 Lamp Street** | The wind took the signs. Parcels cannot be delivered, one shop never opens | Hangs the signs, steals letters, takes the person out of 休 | A giant fir for the Christmas market. Nobody can lift it |
| **III-3 The Robot** | The old lamplighter has been silent for years | Gives it sounds, a heartbeat, an eye, its name | Karel carries the tree to the square |
| **III-4 The Market** | Everybody gets the wrong order, the tree is dark | Feeds, repairs, lights, delivers | The blank envelope speaks: her own name |

**Four pictures people will remember**
1. A headlamp cuts into a white nothing, and *the night* pours out of the beam.
2. A steep street of paper windows lighting one after another, and a turtle looking out of the camera shop.
3. Letters three metres high that spell the sound of silence, cracking and falling as snow while a red heartbeat starts in a robot's chest.
4. A paper-white girl over the smallest lamp in town, brown letters blooming on an envelope, and her colour coming.

**Kanji are the player's own tool.** The town was built before the quarrel. Its oldest parts still carry stone marks that no lantern can read. She can. 12 of the act's 22 puzzles turn on a kanji (§8), and every scene joins or splits one: 光 (III-1), 休 → 木 (III-2), 見 (III-3), 読 and 名 (III-4).

**Length** 8½ + 10½ + 11 + 14 = about 44 minutes. The end of every scene is a good place to stop for the evening.

**State handed to Act IV:** the envelope carries her name + へ and is *empty*. She is in full colour. The fox is the last white thing in the world, sitting on the summit stairs, looking innocent.

---

## 1. Rules the whole act uses

### 1.1 Lamp letters (`LampSign`)
- A sign is a frame with one **socket per beat** (`beats()` in `romaji.ts`; ティ is one socket). In a socket sits a **lamp**: one katakana, glass in a brass ring, or nothing (a dark hollow).
- Lamp states: `paper` (unnamed: ink outline) · `dark` (named, no current) · `lit` · `loose` (lit, flickers every 2 to 4 s, wobbles) · `out` (in her hand).
- **Take a lamp out:** click a letter of a *lit* sign. It unscrews (0.3 s) and hops into her hand; the hand tray shows it like a leaf. Dark signs are frozen: the letter only creaks.
- **Put a lamp in:** click an empty socket with a lamp in hand.
- After every change the sign is read again. If the lit letters spell a word in `SIGN_WORDS` (§11), the thing it belongs to **becomes that word** (1.2 s, a paper-cut turning over). If not, the letters buzz, go dim, and the owner's shadow scratches its head. Lamps she no longer needs fly home when she leaves the scene. Nothing can be lost.
- The player learns this once, from one lamp that flickers by itself (III-2, or III-4 in the spine).

### 1.2 Hooks and hollows (same grammar as Act I's tags and rings)
- A **hook** (a shop's sign hook, a door for a parcel) asks *"what is this?"*. Hooks belong to a set. The set is judged **as a whole, silently**; from the third miss on, the first wrong one drops, as help.
- A **hollow** (a lamp socket, a stone frame, a socket on the robot) asks *"what belongs here?"*. A hollow acts at once and shows what it did. That is not judging, that is a machine working.

### 1.3 Say it (`SayIt`)
Hover (or tap) any katakana: the letters light one by one, 0.16 s per beat, each with its own soft note. Under each letter stands what she knows:
confirmed sound → ink romaji · her own guess → pencil romaji · unknown → a small empty ring. ー repeats the vowel before it. ッ shows a dot: a held breath.
At the end the pieces slide together into one word (`koo○○`) and stay while she looks. **No English, ever.** Tapping an empty ring lets her pencil in a guess (the Leafbook's kana picker).
- A letter becomes **confirmed** when somebody calls the word while its letters light, or when a set that contains it has been judged right.
- Raindrops and bubbles are known from Act II: if カ is confirmed, ガ shows "ga"; プ gives フ and ブ.
- Each kana always has the same note (column = note, row = register), so every word is a small tune. Her name gets one too (§12).

### 1.4 Pointing and calling (`Chika.call(thing, word)`)
She stops, straightens, points with a white glove **at the thing, never at the sign**, says the word (romaji bubble, letters of the matching sign light in the same rhythm), then "yoshi!" when it is in order. If it is not in order: head tilted, "are?" (huh?). 1.1 s per call.
This one behaviour is tutor, checker and comedy of the act. When she cannot call a thing, because its sign is gone, she points, opens her mouth, and nothing comes. That hurts her.

### 1.5 Who writes and speaks how
Lantern Folk write katakana only and speak in romaji. They cannot read kanji **or** hiragana. Karel the robot speaks in katakana (as robots do in Japanese comics). Mixed writing appears only on things made together before the quarrel: the station signs, the order board and the counting plate of the market.

### 1.6 The white night: colour script of the act
- Unnamed: white paper, ink lines, soft grey wash. In the first minutes even the sky is white.
- `ライト` gives the night back. From then on the sky and the snow stay coloured (channel 0 open), but every house is still blank paper **under a navy sky**: a white town in a dark world. That contrast is the look of the act.
- Named: night navy, snow in blue-violet shadow, and two lights: **amber** (home, food, people) and **magenta** (signs, machines, mischief). One accent per scene: III-1 moon-silver, III-2 teal, III-3 heart-red, III-4 fir-green.
- The player herself stays white paper with the red scarf, her face and hands warm since Act I, until the end of III-4.

### 1.7 Help
The fox, same ladder everywhere. The clock counts only time without progress; clicking the fox (or H) takes the next step at once.
**Look** (45 s): it goes and looks at the thing that matters. **Think** (80 s): it connects two things. **Show** (120 s): it does the step, or all but the last click.

### 1.8 Keeping the secret (GATE B19). Everything in this act that touches the fox, the envelope or "Tegami"
| Where | What is shown | What is never said |
|---|---|---|
| III-1, A1 | Chika's round: "tegami… yoshi!", pointing at the fox | that it is a word |
| III-1, A3 | For 0.8 s the fox sits in front of the headlamp: faint ink lines show through its paper. It looks down at itself and hides behind the scarf | any comment |
| III-1, ride | It curls up to sleep in the empty envelope on the bench. It fits exactly | any comment |
| III-4, word stall | It will not go near the brazier | why |
| III-4, スキ slip | Writing shows through paper against a flame, harmlessly, on somebody else's paper | the connection |
| III-4, presents | A tag テガミへ. A present for a pet with a name | a translation. Not in the Leafbook as a word |
| III-4, envelope | The envelope was blank and smelled of oranges since the Prologue | in English, nothing links fox and letter |

---

## 2. Any name

The giver sets the name; `toKatakana()` turns it into katakana; default **アナタ** (*you*, a word she knows from II-3). Everything below is computed when the save is created and never changes.

- `name` (e.g. テレザ), `N = beats(name).length`, 2 to 8. A ・ between two names is drawn as a small dot and has no socket.
- **`marketSet(name)`: 4 to 6 shop words**, the same list in III-1 (little advertisements in the cabin), III-2 (upper street) and III-4 (stalls). Rules:
  1. Every katakana of the name stands on at least one sign that hangs in III-4. Fixed signs there: クリスマス メリークリスマス スタート トイレ コーヒー ココア ケーキ スープ トースト アイス モカ チカ タロ ノエル テガミ (and in the full build カメラ ピアノ ホテル スライド ロボット カレル). Letters that are missing are covered by loanwords from the pool.
  2. Fill up with トマト, ブーツ, スキー, ギター, カップ until there are at least 4 words, at least 2 of them fillers. トマト is always in: III-4 needs its ト. The fillers contain only letters from the cabin panel, so **she can read at least two signs of every set completely**, and the rest falls into place.
  3. Prefer words without イ and ラ (III-2 hides those two lamps).
  4. The set must have **exactly one solution** when only confirmed letters are visible. If not, take the next candidate.
- **Tested** on all 800 names of `src/lang/names.ts`: every name but two gets such a set (4 words for about 5 names in 6, never more than 6), always with one solution. The two (Zbigniew, Grzegorz) need a seventh sign; for them, and for any letter no word contains, **Chika paints the missing lamp herself** and hangs it on the tree fence in III-4 as a sign of one letter.
- A guessing robot needs 8.4 tries on average for a set of 4, 12.8 for 5, 18 for 6 (judged as a whole, help from the third miss). A person who reads needs 1 or 2.
- **Pictures needed.** Every pool word needs a paper-cut silhouette (parcel stamp, lit window, Leafbook). A pool of **35 words** already serves the same 798 names, so draw these and not all 170:
  ジュース マフィン シュトーレン ゼリー デザート チーズ ハム ピザ サラダ ヨーグルト バナナ ベル ソファ タオル フォーク セーター シャツ ボタン ウール ヘルメット ギター ワルツ ポルカ アンテナ カヌー ホテル ヴェネツィア ゲート ジョーカー ペン パンダ ヤク ユニコーン ドラゴン ゾンビ. Plus the fillers. **When we know her name, only 1 to 3 of them matter: polish those.**
- Each word carries one **trade mark** from its tag: fork (food, drink), note (music), hanger (clothes), wheel (travel, machine), paw (animal, myth), ball (play), house (home, place), pen (letter). It stands small on the advertisement and on the shop sign: a second clue beside the letters.

| Name | Set |
|---|---|
| アナタ | バナナ トマト ブーツ スキー |
| テレザ | ピザ トマト ブーツ スキー |
| カテジナ | ジュース バナナ トマト ブーツ |
| ヴェロニカ | ヴェネツィア ユニコーン トマト ブーツ |

**Her badge.** In the first minutes Chika pins a badge on her: a round stone mark on top and **N empty lamp sockets** below. The mark has lost its lower half: only 夕 is left. Everybody else's badge shows the whole mark 名 and then a name. The sockets stay empty for the whole act.

---

## 3. III-1 CABLE CAR · `a3s1` · スタート

**Fantasy.** You press a button you cannot read, at the edge of a white nothing, and it switches on the night.
**The image.** The beam, the white, and a navy sky with a thousand stars pouring out of the beam.
**Time** 8½ minutes. Part A (cabin) 4½, Part B (Moon Station) 3½, last ride ½.

### 3.1 Layout
Two ledges over a gorge, joined by a cable. The camera stands in front (south). 2 characters = 1 m across, 1 line = 1.25 m deep.
```
 x   -20                -10                  0                  10                 20
     |                                           (( full moon, far behind ))          ~
     |                                                                        to town~~
 -10 |                                                                              ~~
     |                                                                            ~~
  -5 |                                                   ...................     ~
     |                                                   ....[MACHINE]......    ~~
     |                                                   ............(heap).   ~~
     |                                                  [SIGN].............. <CAR 2>
  +0 |                                                   ........Beru.......
     | ..................                        ~~~~~~~~..land.............
     | ...[SIGN].........              ~~~~~~~~~~~       ...................
     | ..................    ~~~~~~~~~~~
  +5 | ..in>.............<CAR 1>
     | ..................
 +10 |                      sea of clouds, 20 m below
```
| Id | Where (x, y, z) | What |
|---|---|---|
| lower station | floor x −19.5…−11, z 1…8, y 0 | wooden deck, snow, one lamp post |
| `sign1` | −16.5, 0, 2 | enamel station sign 3.2 × 2.4 m, three rows (below) |
| `car1` | −8.8, 0.2, 4.5, hung from the cable | 4.4 × 2.6 × 3 m. **Near wall cut away**, we look in as into a doll's house. Door on the left end, front window on the right end |
| `console` | back wall of the car, x −10.2…−7.2, y 1.0…1.9 | faces the camera. Letters 0.22 m high |
| `ads` | above the back windows, y 2.4 | 4 to 6 small enamel plates: `marketSet(name)` + trade mark |
| `poster` | left end of the car | half torn: a fir tree with lights, under it クリス… |
| `bench` | right of the console | the empty envelope lies here during the ride |
| cable 1 | (−8.8, 0.2, 4.5) → (4.6, 6.2, 1.2) | 24 s ride |
| Moon Station | top of a rock pillar, floor x 5.5…14.5, z −5…2.5, **y 6** | three small snowy firs, buffer at the left edge |
| `sign2` | 6.6, 6, −1.6 | the same sign, the marker on the middle name |
| `machine` | 9.4, 6, −3.8 | vending machine, brass, wood and paper, 1.9 × 1 × 2.4 m, faces us. Three blank windows, three big buttons, tray, on its left side a stone lever |
| `heap` | 12.8, 6, −2.2 | about 20 frozen soup bowls, a spoon stuck in each |
| `beru` | 10.6, 6, −0.4 | the stationmaster, in ice up to the chest, saluting |
| `bill` | on the hut wall behind him | framed, unpaid: ハシ |
| `car2`, cable 2 | 17, 6.2, −1.5 → (26, 17, −16) | same car model, console in another order |
| moon | 8, 17, −45, radius 7 | behind the pillar |

**Shots:** `main` look [−11, 2.4, 3] frame [22, 12.4] yaw −10 pitch 16 · `cabin` look [−8.6, 1.5, 4.2] frame [6.6, 3.7] yaw 0 pitch 7 · `night` look [3, 5, −3] frame [46, 26] yaw −6 pitch 10 · `ride` follows the car, frame [20, 11.2] yaw −10 pitch 12 · `moon` look [10, 8.4, −1.4] frame [17, 9.6] pitch 12 · `machine` look [9.2, 7.2, −3.4] frame [5.4, 3] pitch 4 · `up` look [19, 12, −6] frame [40, 22] yaw 14 pitch 4.
**Nav:** two areas (the ledges) and the car floor; ramps between them are switched on while the car is docked with an open door.

**The station sign: the act's Rosetta stone.** Three rows, made by three peoples together, all three names known from Acts I and II in the first two rows:
```
   川          月          山
  かわ        つき        やま          (red dot = you are here)
  カワ        ツキ        ヤマ
```
Hovering lights the three rows of a column together: "ka-wa". It confirms カ ワ ツ キ ヤ マ without a word. She walks past it, the fox sits on top of it until she comes near. If she ignores it nothing breaks: `sign2` is there again, and every later puzzle also works without it.

### 3.2 Colour script
Before: white, ink outlines, scarf. **光:** Chika and 1.5 m around her, amber on white. **ライト:** the night floods from the headlamp, 60 m in 3.6 s: navy, violet at the horizon, silver cloud sea. After that the car (red lacquer, brass) and the ledges have colour. Moon Station: silver and blue, one amber box. **スープ + 火:** Beru and his hut in amber, the ice bursts blue-green.

### 3.3 Letters and words
| | |
|---|---|
| Assumed | 火 人 水 日 月 山 川 木 口, 開 (I-5), かわ つき やま, raindrops and bubbles, あなた (II-3) |
| Given by voice and light | ド ア ラ イ ト ベ ル ス タ ー ッ プ (panel) · カ ワ ツ キ ヤ マ (sign) · チ (Chika's badge) |
| Worked out alone | スープ, トースト, アイス (all letters known by then) · 光 · 閉 (the other one of two) |
| Read for fun | the advertisements. After the panel she can read トマト ブーツ スキー completely, during the ride, like every learner on a real Japanese train |

**Proof for Part B.** スープ = ス (スタート) ー (スタート) プ (ストップ). トースト = ト ー ス ト. アイス = ア (ドア) イ (ライト) ス. Beru's chattering teeth say "su… su… suu…": only one of the three begins with ス. The heap is made of soup bowls. 火 and 水 are from I-2.

### 3.4 Part A: the cabin
One rule drives it: `need = doorOpen ? 'doa' : !lamp ? 'raito' : !moving ? 'sutaato' : atEnd ? 'sutoppu' : none`. Every 7 s Chika points at the *thing* she needs (the open door, the white outside, the way ahead, the buffer) and calls it.

| Control (left to right) | What it always does |
|---|---|
| paper sticker **ドア** over two stone buttons | first click: it peels off. Under it **開** and **閉**. Chika: "are?" (She always pressed the middle: both at once, so nothing ever happened) |
| **開** | docked: door opens. Already open: it bangs, and a load of snow falls in on the fox. Moving: "dame!" (no!) |
| **閉** | door closes, thunk |
| **ライト** | her head is the headlamp. Door still open: a 0.4 s flash into your face, she hides behind her gloves, "raito?!" |
| rope **ベル** | ding, always, as often as you like. "beru!". From III-1 B on, an old voice far away answers "hai!" |
| **スタート** | door open: the car jerks 20 cm, she stamps her foot, "doa!". No lamp: "raito!". Otherwise it goes |
| **ストップ** | moving: it stops and swings. Standing: brake hiss, she nods politely |

Pressing any control lights its letters one by one and she calls the word: the letters are confirmed on the first press.

| State | Trigger → what happens | Next |
|---|---|---|
| **A0 dark** | Chika stands at the front window, grey, no flame, snow on her cap. Console dead: a press gives a dull knock. **Leaf 火 on Chika** → 光 (3.5) | A1 |
| | another leaf on Chika: 木 → 休, she leans on a little pine that pops up and snores louder · 山 → 仙, a long white beard, she floats 10 cm up and meditates for 3 s · 口 → 兄, a moustache, she tells you off in her sleep · 水 → splash, the paper droops, dries again · others slide off her cap. All of these are real characters with 人 | A0 |
| **A1 round** | 10 s, skippable. She jumps to attention. Points: "doa…", "raito…", at the fox: "tegami… yoshi!", at you: "anata…". Looks for your badge. None. Takes a blank one out of her bag, pins it to your scarf, steps back: "anata… yoshi." | A2 |
| **A2 door** | needs 閉 → "doa, yoshi!" | A3 |
| **A3 light** | needs ライト → **the wow** (3.5) → "raito, yoshi!" | A4 |
| **A4 go** | needs スタート → "sutaato, yoshi!" | A5 |
| **A5 ride** | 24 s, all controls work. Free play: advertisements, bell, stopping in mid-air, lamp off (secret). The fox sleeps in the envelope | A6 |
| **A6 bump** | the car nudges the buffer: boing … boing … Needs ストップ → "sutoppu, yoshi!". No hurry, it boings until she does | A7 |
| **A7 out** | needs 開 → "doa, yoshi!" (spine build: go to `a3s4`) | B0 |

### 3.5 The two big moments
**光 (0:45).** The leaf 火 sinks into the dark paper head. The wick catches. For 1.2 s the picture *is* the character: her flame the fire on top, her body with its legs apart the person below, and behind her on the white, huge and soft, the strokes settle into 光. First amber of the act.
**The night (2:30), the wow.** She holds on to her cap and leans forward; click, half a second of nothing; her head flares and the beam goes out into the white. Where it passes, the white turns out to be *falling snow*, and from the edges of the beam navy floods outward like ink in wet paper. Stars prick on behind it. Below, a sea of clouds. Far up, the black outline of a town without a single light. In the middle distance one tiny lit box on a rock: where we are going.
For 0.8 s the fox sits in front of the lamp and faint lines of ink show through it. It looks down at itself, hops off and hides behind the scarf.
**Sound.** The white has only one sound, a dry hiss of snow. At the click: a relay, a rising hum. When the night opens the hiss opens with it into width: wind, one bell far away, and the act's theme for the first time, on celesta.

### 3.6 Part B: Moon Station
**The joke that is also the lock.** This machine was built before the quarrel. Its stone lever says 火 | 水, hot | cold. It stands on 水. No lantern can read stone, so for a hundred years everything has come out frozen, and Beru, who never leaves his post, orders soup again and again.

| State | Trigger → what happens | Next |
|---|---|---|
| **B0 ice** | "su… su… suu…". Chika runs to him and rubs the ice, so she calls nothing: **from here on the player reads alone**. The machine glows, its windows are blank | |
| lever | click: 水 ⇄ 火, the machine's belly turns blue or red, frost grows or melts on the glass | |
| **トースト** | 火: golden toast hops up. 水: a slab like a roof tile, clonk | |
| **スープ** | 火: a steaming bowl. 水: a frozen cube with a spoon in it | |
| **アイス** | 火: a sad puddle with a stick. 水: an ice lolly | |
| | first time a button is pressed its blank window fills with a painted picture of the thing. The item is in her hands; press again to swap it | |
| **hot soup → Beru** | he drinks; the ice sings, cracks, bursts; his flame goes up like a chimney fire; he salutes: "suupu… yoshi!" On his badge: ベル. He chalks one line on an empty slate: 一. The first passenger | B1 |
| **B1 car 2** | the door of car 2 opens. Chika has taken a toast, **her mouth is full**: her calls lose their first sound, "…oa!", "…aito!", "…utaato!". Console order here: ストップ, 開/閉, スタート, ライト. Same `need` rule | B2 |
| **B2 up** | 16 s ride through the top of the clouds, stars all around. The town ahead, black. Chika presses her face to the glass and stops chewing | `a3s2` |

What else she may try:
| Given to | Result |
|---|---|
| Beru + frozen soup | clink against his teeth. He puts it on the heap, with a routine that breaks your heart |
| Beru + toast | he nibbles, one corner of the ice melts, his flame grows for 2 s, then "su… su…" again. *Warm helps. Not enough* |
| Beru + frozen toast | he knocks on it. It answers like a door |
| Beru + lolly | his flame turns blue, a new icicle on his nose |
| Chika + toast / lolly | bliss / brain-freeze, her flame blinks |
| Chika + hot soup | she blows on it and carries it to him herself: solved |
| the fox + anything | it backs away from steam and drips |

### 3.7 In her head
"White. Is it broken? A little person with a lamp for a head, off. My leaves … fire! … *oh.* She's awake. She's pointing at the door. 'Doa.' **Door!** It's just *door!* These people speak English with a … wait, which button. I'll press this. 'Raito?!' That was *light*. So this one … it's paper, it peels, there are my old stone signs under it! This one is 'open', I know it. It *is* open. Then the other one. … **oh wow.** … 'Sutaato' … start."
At the machine: "Nobody tells me anything now. To-o-su-to. Toosuto … **TOAST!** Su-u-pu. Soup! It's frozen. Why is everything … fire and water. On the side. *They can't read it.*"
Likely wrong turns: she presses all buttons before lighting Chika (dull knocks, snow slides off the cap: *look at her*); she opens the door instead of closing it (snow on the fox); she gives frozen soup first (almost everybody will; it is the set-up for the lever).

### 3.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| A0 | the fox sits in front of Chika and looks up at her dark head | it puts a paw on your leaf fan, 火 glows once | 火 floats up; click |
| A2 to A6 | Chika's pointing is the hint | the needed button breathes in the rhythm of her call | Chika takes your finger to it |
| B0 | the fox looks at the machine's lever, then at the frost | it breathes on the lever: 火 glows | the lever flips by itself; ス on the button and Beru's "su…" blink together |

### 3.9 New mechanic and its twist
**Press and watch.** Taught by a person who needs one thing at a time and points at it. **Twist:** first the voice disappears (Beru's machine), and a second label turns up that the owners cannot read; then the voice comes back with its mouth full.

### 3.10 Secrets
- Lamp off in mid-ride: the Milky Way comes out and six stars join up into a fox. The real one looks at it for a long time.
- Ring ベル at Beru: it is also his name. He answers "hai!" every single time.
- Toast five times: a tower. A round snow-bird moves in on top.
- The framed bill ハシ: she was the one who used the chopsticks (II-2). Beru looks at her. She looks at the moon.

**Accept when:** 光 within the first minute without help in 3 of 4 blind tests · the panel cannot be got stuck in any order of presses · the night flood runs without a dropped frame · Part A can be entered alone and exit to `a3s4` (spine).

---

## 4. III-2 LAMP STREET · `a3s2` · the sign decides

**Fantasy.** You hang a word over a dark door and the shop behind it wakes up.
**The image.** Paper windows lighting one after another up a steep snowy street, shadows moving behind them; a turtle in the camera shop.
**Time** 10½ minutes: lower street 3½, upper street 2½, the gate 4, plus secrets.

### 4.1 Layout
The street climbs from left to right in two terraces. All shop fronts face us.
```
 x   -20                -10                  0                  10                 20
  -5 |                                                (the fir comes up here)
     |                                                                          out^
     |                                      [G1]  [G2]  [G3] [ 休  ] [G4]
  +0 |..[F1]....[F2]...[F3]...[F4]...      .................................[=GATE=]
     |.............................../ / / B2...............................
     |.B1............................/ / / /..............................K.
     |.............................../ / / /..........................cup...   [HUT]
  +5 |.......(drift: 4 signs)........      ....(G5)...(G6)..................
     |....SLED.......................      .................................
     |..in^..........................
```
| Id | Where | What |
|---|---|---|
| lower terrace | floor x −20…−5, z 0.5…7, y 0 | upper terrace x −1.5…14.5, z −0.5…6, **y 2**; stairs between |
| `F1`…`F4` | x −17.8, −14.2, −10.6, −7; z −0.5; each 3.4 m wide | big paper window 2.4 × 1.8 m with the *thing* as an ink drawing: **camera on a tripod · grand piano · steaming cup · bed under a moon**. Empty sign hook above, y 3.1 |
| `drift` | −12.4, 0, 5 | four sign boards stuck in the snow like cards in a hand, all readable from `lower`: ホテル コーヒー カメラ ピアノ |
| `sled` | −17.2, 0, 6.2 | Chika's sled. Four labelled parcels, and 4 to 6 small ones without a label but with a picture stamp |
| `B1`, `B2` | −19.2, 0, 2.4 and −0.8, 2, 1.4 | big knife switches on poles |
| `G1`…`G6` | see map, y 2; G5 and G6 are carts, used only for sets of 5 and 6 | signs of `marketSet(name)` hang here already, unlit, with trade mark. Windows empty: blank paper |
| `rest` | 9.4, 2, −1.6, 3.6 m wide | the shop that never opens. Shutter down, on it an old plate: right half **木** carved in stone, left half **イ**, a brass lantern letter hung on a nail (somebody once mended the broken plate). It swings and squeaks. Together: 休 |
| `gate` | 17, 2, −0.5 | tall sliding gate on rails, frozen sign ス▢イド |
| `keeper` | 14, 2, 2.2 | the gatekeeper, legs crossed, hopping. Beside him an empty cup, knee high, marked **大** |
| `hut` | 17.4, 2, 3.6 | a wooden hut with a heart-shaped hole in the door and a dark sign ト▢レ |
| looking stone | −3.6, 0.3, 6 | as in Act I: stand on it, see the whole street |

**Shots:** `main` look [−1, 3.2, 0.5] frame [41, 23] yaw −12 pitch 20 · `lower` look [−12.4, 1.9, 1.4] frame [18, 10.1] yaw −6 pitch 14 · `upper` look [5.6, 4, 0.6] frame [18.5, 10.4] yaw −6 pitch 14 · `gate` look [13.4, 4, 0.6] frame [16, 9] yaw −6 pitch 12.

### 4.2 Colour script
Navy sky, white paper houses. Each named shop floods amber from its window outward and throws a warm patch on the snow; its sign burns magenta. Upper street the same with teal shadows. `木`: the fir, green-black with a red ribbon of light where it broke the roof. Last picture: a river of light running downhill.

### 4.3 Letters and words
| | |
|---|---|
| Assumed | 19 signs from III-1, 休 人 木 from I-3 |
| New, given when judged | メ ピ ノ コ ヒ ホ テ (lower street) · whatever `marketSet` brings (upper street) · レ (heard: "toire") |
| Kanji | 休 taken apart. 大 seen on the giant cup and on Moka's shelf (大 中 小, three cups in his window), used in III-4 |

**Evidence, lower street.** Two situations for each word: the loose sign, and a parcel on the sled with the same word as its label and a stamp of something that *goes with* the shop, never the thing itself.
| Sign | She can already read | Parcel stamp | Only one window fits |
|---|---|---|---|
| カメラ | ka ○ ra | film reel | camera |
| ピアノ | p○ a ○ (the bubble says p) | musical notes | piano |
| コーヒー | ○ – ○ – : two long sounds | coffee bean | coffee |
| ホテル | ○ ○ ru | pillow | hotel |

**Evidence, upper street.** Direction reversed: the signs hang, the windows are blank, the *pictures* are on the parcels. At least two signs can be read completely (トマト, ブーツ …), the others by known letters + trade mark + elimination. One solution guaranteed (§2). Second situation: the same words were advertisements in the cabin.
**Evidence, gate.** ス ラ イ ド and ト イ レ are all known from the panel except レ, and the gatekeeper says "toire!" every few seconds: to-▢-re.

### 4.4 Flow
| State | Trigger → what happens | Next |
|---|---|---|
| **T0 arrival** | Chika hauls the sled out, takes the first parcel, reads "piano", looks up at the street. No signs. She points at a shop, opens her mouth: nothing. Sits down on the parcel | T1 |
| **T1 lower street** | hang 4 signs on 4 hooks (hang, swap, take down freely). When all hang, `B1` can be thrown. Chika walks the row, pointing | |
| all right | per shop, 1.3 s: "kamera, yoshi!", letters light, window floods, the thing moves, the shopkeeper's shadow wakes and stretches; on to the next, a rising phrase. Four keepers run out and grab their parcels. Moka (コーヒー) falls asleep inside every ー: "koo … zzz … hii" | T2 |
| not all right | lights flicker once, all goes dark, Chika tilts her head: "are?". Nothing is given away | T1 |
| 3rd miss on | she stops at the first wrong shop: "dame". Current on: the keeper *obeys his sign* (4.5) for 3 s, then the sign drops into the snow. Right ones before it stay | T1 |
| **T2 upper street** | the sled is pulled up. Put 4 to 6 picture parcels in front of the doors, throw `B2`. Same judging. When right, each window shows the thing from its parcel | T3 |
| from T2 on | the **ラ** of カメラ is `loose`. Every 3 s it goes out, and for that instant the camera in the window has a shell and four legs. Chika hits the sign with a wrench. It keeps flickering | |
| **T3 the gate** | needs two things, in any order: **gate sign complete** and **keeper relieved** | |
| take ラ | sign reads カメ: "kame?!" The tripod folds into legs; a turtle walks out, sits down in the snow and looks at you. Slow blink | |
| ラ into ス▢イド | "su-ra-i-do", the ice on the rails cracks | |
| ラ into ト▢レ | トラレ. The hut growls like a tiger (トラ). The keeper hops backwards | |
| click `keeper` | "toire! toire!", points at the hut, points at the dark socket | |
| take **イ** from the plate at `rest` | the person has left the tree. 休 is now only **木**. The stone glows. Silence. The shutter bulges … **the wow** (4.6) | |
| イ into ト▢レ | トイレ. The bolt clicks. He is inside before the letters have finished. Through the heart-shaped hole the light grows from sour yellow to deep contented gold. "haaa…". He comes out, bows, new man | |
| both done | he leans on the gate: it slides, "suraido… yoshi!" | T4 |
| **T4 out** | Chika pulls at the fir. Pushes. Hangs on it. Looks through the open gate at something huge under the snow in the yard beyond. Quietly: "robotto…" | `a3s3` |

Lamps can only be taken from *lit* signs; the gate and the hut are dark and frozen, so their letters stay put. The イ on the plate is not a lamp in a socket, it hangs on a nail.

### 4.5 The keepers obey their signs (wrong answers as theatre)
Behind each window works a shadow puppet with one **thing** (from the shop) and one **verb** (from the sign). Right: verb and thing belong together. Otherwise he does with his thing what the sign says:
| Sign (verb) | camera | piano | cup | bed |
|---|---|---|---|---|
| カメラ look through it, flash | takes your picture | looks through the piano lid | looks into the cup, blinks | photographs his pillow |
| ピアノ play it | plays scales on the tripod | plays | plays the saucer, one finger | plays the mattress, soft pedal |
| コーヒー drink it | tips the camera, a film runs into his mouth | lifts the grand piano and drinks | drinks | dips a corner of the blanket |
| ホテル sleep in it | hangs over the tripod like a coat | closes the lid over himself | climbs into the cup, pulls up the saucer | sleeps |
For pool words the verb comes from the tag: food and drink *eat, drink* · clothes *wear* · music *play* · travel, machine *ride, crank* · animal, myth *stroke, run away* · play *throw* · home, place *sleep in* · letter *write on*. So every combination exists without extra work: about 8 verb loops × any silhouette.
She sees this theatre (a) as help from the third miss, (b) **for free afterwards**: once a street is lit, signs can be swapped as often as she likes.

### 4.6 The wow
The person leaves the tree. A creak, snow slides off the shutter, one beat of nothing. Then the shop's roof opens like a box and a **giant fir** stands up through it, nine metres in one second, throwing the snow of a hundred winters into the lamplight. It comes down slowly, glittering, over the whole street. High in the branches sits an old lantern in a nightcap, blinking. Chika, very small: "tsurii…" (ツリー). Then, not small at all: "TSURII!"
**Sound.** Everything stops for the beat of nothing; a deep wooden groan; the crash is *soft* (snow); then a harp-like run downwards, one bell per falling lump.

### 4.7 In her head
"Four signs in the snow, four shops with drawings. Ka-something-ra. There's a camera in the window. Kamera! They're the shops. … This one has two of the long ones. Koo-something-ii … *coffee?* The parcel with that word has a bean on it. **Coffee!**" Upper street: "Now the pictures are on the boxes. To-ma-to. TOMATO. I can just *read* that."
At the gate: "He needs the toilet. To-something-re. Toi-re. It needs an i. … That lamp keeps turning the camera into a turtle. Ha! Ka-me. So I can take letters. I need ラ there and イ there. Who has an イ? … This closed shop. That's 'rest', from the forest, the person leaning on the tree. The person is … **the person is an イ.**"
Wrong turns: ラ into the hut (tiger); she looks for イ on every lit sign (there is none, by design); she tries to open the shutter (snoring from inside, the イ squeaks); she takes letters everywhere for fun (allowed, that is the point).

### 4.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| T1, T2 | the fox sits between a sign and the parcel (or advert) with the same word | it carries a sign to the right window and sits there, sign in mouth | from the third miss the first wrong one drops |
| gate, ラ | it stares at the flickering lamp | it paws at the empty socket of the gate, then at the lamp | it jumps, ラ falls into the snow |
| hut, イ | it sits under the closed shop's plate | イ on the gate's sign and the left half of the plate glow in the same rhythm | it bats the イ off the nail |

### 4.9 New mechanic and its twist
**Letters are lamps, and the sign decides.** Taught by a lamp that flickers and shows for a blink what would happen. **Twist:** letters also hide inside kanji, because that is where they were broken off (イ is the left side of 伊, "person"). One letter moved, two problems solved, and a Christmas tree.

### 4.10 Secrets
- **キス / スキ.** With ス and キ from スキー on the two-lamp sign over the bench where two shy lanterns sit at opposite ends: スキ (*I like you*) and they look at each other; swap the lamps: キス (*kiss*), and two flames become one. They sit together at the market later.
- ホテル with タ instead of テ: ホタル, fireflies, in the middle of winter. (A タ is on every ギター or タクシー sign, when the set has one.)
- トマト minus ト: マト, the tomatoes become a target. パンダ minus ダ: パン, the panda becomes a loaf.
- The turtle never goes home. It walks. It arrives in III-4 at the best moment, with the photographer on its back.

**Accept when:** a set can be judged only when complete · swapping any two signs after the solution always gives an animated answer · the イ can never be got from anywhere else for the 798 tested names, or if so the fir still appears when the plate is opened · every window readable at 1280 × 720.

---

## 5. III-3 THE ROBOT · `a3s3` · ロボット

**Fantasy.** You teach a giant silent machine to make noises, until one of them is a heartbeat.
**The image.** シーン, the sound of silence, three metres high in the frozen air over the robot, shattering into snow as red ドキドキ starts in its chest.
**Time** 11 minutes.

### 5.1 Layout
The yard behind the gate. Night, no wind, no light. The robot sits against its tower, four metres of snow and rust.
```
 x   -20                -10                  0                  10                 20
     |                S H I I N  (3 letters, 3 m tall, hanging in the air)
 -10 |                                                          |================|
     |                                                          | NOTE COAT HEART|
     |  ..........................WHEEL.........................|                |
  -5 |  ........................................................|       <lift>   |
     |  ......................................( ROBOT ).......c.|                |
     |  .........BARREL.......................................{ snow heap }
     |  ...................ICE LAMP......................hand...
  +0 |  .......................................[BOARD]..........
     |  ....................TARO......plan......................
  +5 |  .in>....................................................                out>
```
| Id | Where | What |
|---|---|---|
| `robot` | 2, 0, −3.5, turned slightly right | sitting height 4 m (standing 6.5). One big round lens, hinged jaw, two arms, an iron lamplighter's pole on its back. ロボット stencilled on the arm |
| `board` | on its chest, reached from a snow step at 2, 0.6, 0.4 | three round sockets in a row, under three stone plates: **手 目 口**. Below, a heart-shaped hollow with a worn plate: **心** |
| `plan` | −2.8, 0, 2.2 | a drawing of the robot on a post, thin lines from the parts to the marks 手 目 口; torn off where the chest is |
| `taro` | −8, 0, 3 | tin dog with a wind-up key, collar タロ |
| sources | `barrel` −13, 0, −3 on a little ramp · `wheel` −4.8, 0, −6.4, a wind wheel on a pole · `icelamp` −7.6, 0, −1, a lamp frozen into an icicle | |
| `heap` | 11, 0, −2, radius 2.5 | snow blocking the shed. The robot's right hand rests beside it at 6.6, 0, −1.4 |
| `crank` | 7.9, 1.2, −3.4, shed wall, in reach of the same hand | an empty square peg: the handle is missing |
| shed | x 9…17.6, z −9.6…−3.6, 7 m high, front open like a doll's house | black inside. `lift` 14.6, 0…4.6, −5.4. High up on the back wall three drawers: ノート 11.4, コート 13.3, ハート 15.2 at y 5.8 |
| `shiin` | x −6…8, y 9.5, z −9 | シ ー ン, grey, carved from frost, snow lying on them |

**Shots:** `main` look [1, 4, −2.5] frame [37, 21] yaw 8 pitch 13 · `board` look [2, 1.9, −1.2] frame [6.4, 3.6] pitch 5 · `shed` look [12.8, 3.2, −6] frame [15.5, 8.7] pitch 8 · `heart` look [2, 2.4, −1] frame [9, 5] yaw 4 pitch 6 · `face` look [2.4, 3.8, 0] frame [7, 3.9] yaw 10 pitch 4.

### 5.2 Colour script
Navy, black, white paper, grey frost. Sound-shapes are the first colours: ワン orange, ゴロ earth brown, グル teal, キラ pale gold. The lens throws the first beam. ドキドキ: heart-red pulses out of the chest, one ring per beat, and every ring leaves colour: rust, brass, old blue paint. Last: amber window light from the town, far below.

### 5.3 Letters, sounds, kanji
| | |
|---|---|
| Assumed | 口 手 (I-5), 人 火, all letters so far |
| Given (a sound is *heard* when it pops: romaji) | ワン, ゴロ (ゴ ロ), グル (グ), キラ, ドキ |
| Worked out | **目** (on the plan and on the board; it is what is left) · ロボット, カレル (all letters known) · ノート, コート → **ハ**ート · **心** (the hollow where the heart fits) · **見** |

**A true thing about Japanese that is the whole mechanic:** a sound word said once, with a little stop at the end, happens *once*: ドキッ. Said twice it goes on and on: ドキドキ. The small ッ is the hook that waits for a partner.

### 5.4 Sound-shapes
- Click a source: it moves once and its sound jumps out as solid wooden letters with a small ッ at the end: ワンッ. It flies into her hand (the first one lands in the snow, thunk, and she picks it up).
- She has two hands. **Two of the same snap together**: the two ッ hook into each other and vanish, ワンワン. Like 木 and 木 in Act I. Two different ones bounce off each other: boing.
- Click a socket on the board: the sound goes in; what was there flies home. **A single one happens once** and comes back out. **A double one stays and goes on** until it is replaced. All three sockets can run at the same time.
- With every sound シーン is pushed a little higher. When it ends, it sinks back.

| | 口 mouth | 手 hand | 目 eye |
|---|---|---|---|
| **ワンワン** (taro) | barks. **Needed**: Taro is beside himself, barks along, digs, brings you the crank handle | makes a shadow dog on the shed wall; the shadow barks | puppy eye: huge, wet, irresistible |
| **ゴロゴロ** (barrel) | thunder. A small cloud comes out of its mouth and is embarrassed | rolls a snowball. **Needed**: rolls the whole heap away, bigger and bigger | the lens rolls about like a marble (*goro goro* is what Japanese eyes do when something is in them) |
| **グルグル** (wheel) | chews round and round like a mixer | the arm turns and turns. **Needed** with the handle on the peg: the lift goes up | the lens spins, it gets dizzy and topples over, sits up again |
| **キラキラ** (icelamp) | a dazzling smile, *ting* | sparkling jazz hands | shines like a headlamp. **Needed**: light in the shed |

Twelve answers, four of them useful, eight of them funny, none wrong. All of these are normal uses of the words except the mixer and the jazz hands, which are just nice.

### 5.5 Flow
| State | Trigger → what happens | Next |
|---|---|---|
| **R0 silence** | all sound drops out, even footsteps. シーン hangs over the yard. Chika walks on tiptoe | R1 |
| **R1 first sound** | click `taro`: he barks twice, two ワンッ fall into the snow side by side and tremble towards each other | |
| one ワンッ into any socket | that part does it once. Silence sinks back | |
| ワンワン into 口 | the robot barks. Snow falls off it like off a wet dog: arm and ロボット come free. Taro digs up the **handle** and lays it at your feet | R2 |
| **R2 free play** | all sources, all sockets. Obstacles below, solvable as soon as reachable | |
| 手 = ゴロゴロ for 2.5 s | the heap is rolled into a ball as tall as the robot's knee and pushed aside (in III-4 it wears a hat) → way into the shed | |
| 目 = キラキラ | while it runs, the shed is lit: a lift, a rope, three drawers high up | |
| handle in hand, click `crank` | it sits on the peg | |
| 手 = グルグル + handle | the rope runs. When she stands on the lift it rises to the drawers; step off or click the ground: down again | |
| drawer ノート | a notebook. Three drawings: three small figures (a stone, an otter, a lantern) build a big one together · it lights the street lamps, everybody waves · **two hearts side by side, a machine's and a person's, each saying ドキッ** | |
| drawer コート | a lamplighter's coat in the robot's size falls on you and the fox: a coat walks about | |
| drawer ハート | the heart: red paper and brass, dark, big as a pumpkin. She carries it in both arms | R3 |
| **R3 the hollow** | heart into 心 → the robot jerks: **ドキッ**. The lens flickers. And nothing. シーン sinks down until it lies on the robot's shoulders. Every sound in the game is off | |
| any click on the chest | ドキッ, once more, and silence | |
| another sound beside it | one ドキッ, one bark. Silence. (A robot with half a dog's heart) | |
| **in the silence** | from the player's own chest, every 4 s, a tiny **ドキッ**, red as her scarf, rises and fades | |
| click it (or herself) | it lies in her hand, warm | |
| ドキッ to the chest | the hooks catch: **ドキドキ**: the wow (5.6) | R4 |
| **R4 the eye** | it stands up, brushes itself off, bends down, feels its way through the air with one finger until it finds your head, and pats it. The lens is dark: it cannot see. On its forehead a stone plate that was empty lights up: two legs, 儿, *somebody is in there now*, and a hollow above | |
| 目 on the plate | **見**, *see*. The lens opens, narrows, widens. The first thing it sees is you | R5 |
| 火 on the plate | 光. The head blazes like a lighthouse. Beautiful. It still walks into the tower | |
| 口 on the plate | 兄, *big brother*. It straightens your scarf and wags a finger | |
| **R5 the name** | it points at itself: 「ワタシハ ロボット。」 It looks at the badge on its chest: snow. Click: 名, and カレル. 「カ… レ… ル…」 The lens goes wide. 「カレル！」 From now on *he*. He points at you: 「アナタハ？」 You have a badge with empty sockets. He waits a little. Then he puts his lamplighter's pole over his shoulder | R6 |
| **R6 out** | Chika shows him the fir. One hand is enough. You ride on his other shoulder through the lit street | `a3s4` |

### 5.6 The wow
The silence is complete: no wind, no music, no steps, for as long as she needs. Then two beats that are not alone. With each beat a ring of red runs out from the chest through the snow and leaves colour behind. First ring: a crack in シ. Second: snow falls from ー. Fourth: ン breaks. Then the three letters burst and come down as slow, glittering snow, and **behind them every sound in the world comes back at once**: wind, the town, Taro, and the act's theme, in time with the heart.
Nobody says it. *It takes two to make* ドキドキ. (In Japanese that is also exactly the word for being in love.)

### 5.7 In her head
"It's so quiet. What are those giant letters? … The dog. Wan! I have a *bark*. Where does it go … hand, eye, mouth. I know mouth. It barked! Only once. Two of them stick together … now it won't stop. Oh no. I love it."
"The heap: something has to shovel. Hand. What do I put in the hand … rolling? *Yes.*"
"Koo-to, coat. Noo-to, notebook. Haa-to … **heart.**" "It beat once. Then nothing. It needs another one, like the bark. But there's only one heart up there. … What's that. That's coming from *me*."
Wrong turns: グルグル in the hand first (the arm sprays snow over her); キラキラ in the mouth (toothpaste smile); she looks for a second heart in the shed (the notebook lies open at the two hearts); she tries barks and wheels beside the heart.

### 5.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| R1 | the fox sits by Taro | it looks from Taro's mouth to 口 on the board | the two ワンッ roll together |
| R2 | it looks at the obstacle that is reachable now | on the plan, the line to the right part glows, and the source trembles | the source drops its pair at the step |
| R3 | it puts its ear to your chest | Chika lays one glove on the robot's chest and one on yours, looks to and fro | your ドキッ hops into your hand |
| R4 | it looks up at the plate | 目 in your leaf fan blinks | 目 floats up |

### 5.9 New mechanic and its twist
**Catch a sound, double it, give it to a part of the body.** Taught by a dog that barks twice. Every lock needs two clues together: *which sound* and *which kanji*. **Twist:** the last sound is inside the player.

### 5.10 Secrets
- All three sockets at once: a robot that barks, shines and whirls. Chika dances. A leaf for the tree.
- Stand still for 20 seconds: falling snow makes a sound too, シンシン, tiny white letters among the flakes.
- Leafbook, ロボット: "From a Czech play, 1920. Karel Čapek wrote it, his brother Josef found the word."

**Accept when:** all 12 cells animate, alone and layered · the shed can be solved in any order the geometry allows · R3 has *zero* audio until the second beat · without sound the scene is just as clear.

---

## 6. III-4 THE MARKET · `a3s4` · クリスマス  (on the spine)

**Fantasy.** On Christmas Eve, in the snow, everybody gets what they asked for, except you. And then there is one letter left.
**The image.** The smallest lamp in town held up under a blank envelope, brown letters coming out of the paper one by one; and colour, at last, running into the girl who holds it.
**Time** 14 minutes: arch 1 · three strings of light 7 · the tree 2 · presents 1½ · the envelope 2½. (Spine build: §7.)

### 6.1 Layout
The square above the street. A big dark fir, stalls all around, behind the balustrade the town falls away into the valley.
```
 x   -20                -10                  0                  10                 20
     |          (the town below, mountains, sky)
     |------------------------------------------------------------------summit stairs^
     |   ..........................[M2]..............[M3]...........................
 -10 |   ..................[M1]..............................[M4]...................
     |   .....................................................................[HUT].
  -5 |   .[ MOKA + shelf ]..........................................................
     |   .................................* TREE *...............[ WORD STALL ].....
     |   .................[orders].................Noel.............................
     |   .....................................................fire..................
  +0 |   .........................plate.............................................
     |   .[M6]............................[SWITCH]............girl boy..............
     |   ................(A) couple..............Taro.........................[M5]..
  +5 |   ...........................................................................
     |   ..........................................(C) big man......................
     |   ....[== ARCH ==].........(B) three kids....................................
     |   ........................................................(D) snowman........
 +10 |   ...........................................................................
     |            in^
```
| Id | Where | What |
|---|---|---|
| square | floor, circle of radius 17 cut at z −12 and 11.5, y 0 | trodden snow; raised ring 0.3 m around the tree |
| `arch` | posts −16.2 and −10.8, z 7.5; sign at y 5 | lamp sign クリス▢ス, letters 0.95 m; two roll-up paper screens close the way in |
| `tree` | 0, 0, −4; 13 m high, radius 4.2 at the bottom | up to 400 paper bulbs in a spiral, the banner **メリークリスマス** wound around it as a garland of 8 lamps (メ リ ー ク リ ス マ ス), star on top |
| `switch` | 0, 0, 0.8 | box with one fat button, above it lamp sockets ス タ ー ▢ |
| `plate` | −4.8, 0, −0.6 | old wooden plate at the tree's fence: **一つ、また 一つ** |
| `moka` | −14.2, 0, −4.6, 7 m wide | Moka's stall. Shelf in three rows (coffee, cocoa, soup) and three columns, headed by stone marks **大 中 小**: nine cups. On the counter cake, toast, an ice box. Banner: サムイ？ コーヒー、ノム？ |
| `orders` | −8.2, 0, −2.6 | the old order board, four rows (6.4) |
| tables | A −7.8, 3.2 · B −2.4, 7.2 · C 5.2, 6.2 · D 11.8, 8.6 | A couple of grown-ups, B three children, C one enormous man on a tiny stool, D the snowman, away from the fire |
| `words` | 12.9, 0, −3.8, 4 m | the word-seller. Over the counter a stone frame, right half **売**, left half empty. Strings of blank paper slips. A crate of mandarins. `fire`, a brazier, at 9, 0, −1.4 |
| `M1`…`M6` | see map | stalls of `marketSet(name)`: thing as a lit paper cut-out, lamp sign above, on each counter a small stone **売** |
| `noel` | 3.6, 0, −2 | the smallest lamp, 45 cm, sits under the lowest branch with its back to us and tries to light. Fff. Nothing |
| `hut` | 17, 0, −7.4 | the hut from III-2, lamp sign トイレ, the ト is `loose`. Occupied |
| strings | Moka → tree, words → tree, stalls → tree | 14 paper bulbs each, dark |
| balustrade | z −12.6 | behind it the roofs of Lamp Street, mountains, sky |
| `stairs` | 16.4, 0…3, −12.6 | up to the summit, behind a curtain of snow |
| looking stone | 0, 0, 10.6 | the postcard view |

**Shots:** `main` look [0, 3.4, −1] frame [42, 23.6] pitch 21 · `arch` look [−13.5, 3, 7.5] frame [13, 7.3] yaw 8 pitch 12 · `stall` look [−12, 1.8, −4] frame [10.4, 5.9] pitch 8 · `words` look [11.6, 2.2, −3] frame [11, 6.2] pitch 8 · `tree` look [0, 6.2, −4] frame [26, 14.6] pitch 6 · `foot` look [1.4, 1.2, −1] frame [9, 5] pitch 10 · `crane` look [0, 8, −8] frame [60, 34] pitch 3 · `warm` look [2.4, 1.35, 1] frame [2.6, 1.46] pitch 2 · `sky` look [0, 13, −12] frame [52, 29] pitch −4 · `stairs` look [14, 2, −9] frame [14, 7.9] yaw 14 pitch 10.

### 6.2 Colour script
Navy sky, white paper market, grey guests. Arch: magenta on snow, the ground gets its blue. Each string that lights carries amber to the trunk. Each table gets its own warm circle. Word stall: orange and brown. Tree: fir-green from the bottom up, then gold, then everything: roofs, valley, mountains. **The player last:** hair, coat and boots in the colours the giver chose.

### 6.3 Letters and words
| | |
|---|---|
| Assumed in the full build | everything from III-1 to III-3 |
| New | リ (heard: "kuri…") · ケ ミ エ · **大 中 小** as sizes · **一つ 二つ 三つ** in real mixed writing · また · **売 言 読 名** · メリークリスマス, which she reads without help |
| Read for the first time as *Japanese* | the order board: the first line in the game written by three peoples together, exactly like real Japanese |

### 6.4 Flow
| State | Trigger → what happens | Next |
|---|---|---|
| **M0 enter** | Karel plants the tree, whump (spine: it stands there). The stalls' string lights at once, because she named those shops in the street: Chika counts, "hitotsu." On the plate the first 一つ lights | M1 |
| **M1 arch** | クリス▢ス. Chika runs up, points: "kuri… kurisu…" and stops at the hole: she cannot call what is not there. In the snow lie three lamps: **ト ラ マ**. Each reads aloud when set in: "kurisu**to**su?" "kurisu**ra**su?" the wrong lamp pops out and rolls away; "kurisu**ma**su… YOSHI!". Letters flare, screens roll up, first flood | M2 |
| **M2 hub** | two strings are still dark: Moka's and the word stall's. Any order. Each one that lights: Chika "mata hitotsu!" (and one more), また 一つ glows on the plate. Both done → M3 | |

**String 1: who ordered what (Moka).** Moka can read コーヒー and ケーキ. He cannot read the stone numbers and sizes, nor the river's little words. So all evening he has guessed: in front of the enormous man stands a thimble of coffee, the three children sit around a bowl they could bathe in, the couple has three cocoas, the snowman stares at hot soup and drips. Four rows on the board, katakana in enamel, kanji carved, hiragana brushed, three hands:
```
   コーヒー 中 二つと ケーキ 一つ          2 medium coffees and 1 cake
   ココア 小 三つ                          3 small cocoas
   スープ 大 一つと トースト 三つ          1 large soup and 3 toasts
   アイス 一つ                             1 ice cream      (optional)
```
Nothing says who ordered which. That is the deduction:
| Table | What she sees | Row |
|---|---|---|
| A couple | two people, two saucers, one plate with two forks | 1 |
| B children | three of them, tiny stools | 2 |
| C enormous man | one person, a spoon like a shovel, stomach growling | 3. *Three toasts are not for the three children: one LARGE soup* |
| D snowman | fans himself, slides away from the fire | 4 |

- **Tray:** click things on the shelf, they land on her tray (up to 6), Moka calls each one ("koohii!", nodding off in the ー). Click a thing on the tray: it goes back. Click a table: serve.
- Click Moka: he reads a row aloud and leaves holes, "koohii, hm, hm… keeki, hm". (Help for the spine build.)
- **Right:** the table eats, flames grow, a warm circle floods, the row on the board turns over. 大 中 小 一つ 二つ 三つ と are confirmed the first time a row with them is served.
- **Not right:** they react, then the tray is back in her hands as it was. The first rule that fits:

| Mistake | Reaction |
|---|---|
| coffee to the children | six eyes open wide, three children run round the table at triple speed, then push it back |
| cocoa to the couple | cream moustaches, giggles, pushed back |
| anything small for the enormous man | he balances it on a fingertip, looks at it through a spoon |
| cake or toast to the wrong table | longing eyes, a glance at the row, a sigh, pushed back |
| anything hot to the snowman | his nose slips; he slides backwards out of the picture and returns when it is gone |
| right things, wrong size | a child climbs into the big cup and looks out; the enormous man wears the small one as a hat |
| right things, wrong number | they hold up fingers, **sideways**: one, two, three fingers that look exactly like 一 二 三 |

A reaction shows how a guest feels, never which word was misread. (This is a consequence, not a judged set: the number of possible trays is far beyond guessing.)
**Tables A, B and C done → Moka's string lights.** The snowman is extra: he keeps the lolly for a hat.

**String 2: words for sale.** Every stall has a little stone 売 on the counter: *for sale*. The old word-seller has a frame ▢売 and a tray of four stone half-signs: **木 水 火 言**. He writes on his slips with a brush dipped into half a mandarin; the writing shines for a second and is gone; he hangs up the blank slip and sighs. All the while he talks without a break, and in the cold his breath stands over his mouth in short lines: exactly the picture 言, a mouth with words rising from it.
| Left half | What happens |
|---|---|
| 木 / 水 / 火 | not a character. But the stall obeys 売: he offers a stick / a glass of water / a match, very close to his slips, panic. *So 売 is "for sale"* |
| **言** | *words for sale*: the halves click, **読**, read. The brazier under the strings flares up. From the bottom edge upwards, brown letters bloom on forty blank slips at once: ベル スター ケーキ スキー ココア …, words she knows. People come running |
Then two small lamps, a girl and a boy. He passes her a blank slip and looks away. She holds it over *her own little flame*. **スキ** (*I like you*). She turns pink. She turns the slip round to show him; the flame shines through it, and from his side the two signs stand the other way about: **キス** (*kiss*). He goes magenta and falls over backwards into the snow.
The seller gives the player a blank slip: "douzo!". Click slip, click brazier: a small rehearsal of the envelope (6.6): **ラッキー**. *Lucky!* → the string lights.
The fox watches all of this from very far away.

| State | Trigger → what happens | Next |
|---|---|---|
| **M3 star** | All strings run to the trunk, the box hums: ス タ ー glow, the last socket is dark. Chika points at the button. **Press:** "su-ta-a": only the star on top lights. Tiny, perfect, far up on a black tree. Everybody says "oh". Then, politely, nothing. Press again: off, on | |
| | She needs the word she pressed first of all: スタ▢ト was *start*. A **ト** can come from anywhere: トイレ (flickers): イレ, dark in there, "waa!" · トマト, first letter: マト, the tomatoes are a target, an arrow hits the middle · トマト, last letter: トマ, the keeper scratches his head · Karel's ロボット: he looks at his arm, puzzled | |
| **M4 the lighting** | ト into the socket: "sutaato!" Press → 6.5 | M5 |
| **M5 presents** | sleigh bells, a shadow crosses the moon, thump: boxes in the snow under the tree, each with a tag. She is the courier. Click a box, click a person | |
| | チカへ → a brass whistle · タロへ → a ball; he sits up and begs, and タ stands over ロ on his collar like the mark on everybody's badge · カレルへ → four metres of red scarf · テガミへ → a tiny red scarf, just like hers | |
| | wrong person: they read the tag aloud ("chika e"), shake their head, point. Taro takes any box, runs two rounds with it, brings it back | |
| | **ノエルへ.** Nobody knows a Noel. Chika asks around: "noeru?" Shrugs. Under the lowest branch the smallest lamp sits with its back to everybody. Click: it turns round. On its string a snowed-up tag. Click: **ノエル**. Give it the box: a new wick. Chika stands to attention for somebody half her size: "noeru… yoshi!" *Fff.* It burns. Very, very small | M6 |
| **M6 and you?** | Under the tree the snow is empty. Everybody has something. It gets quiet. Chika points at you: "anata wa…?" | |
| the mark | your badge comes close: 夕 with a hollow below it. Everybody else's badge is 名 (she has seen it on Chika, Beru, Taro, Karel, Noel). **口 into the hollow → 名**, name. *In the evening dark you say your name.* The lamps of the square sink low, and every *name* in it glows gold: チカ モカ タロ カレル ノエル. And something in your bag | |
| | other leaves in the hollow: refused, the badge shakes its head | |
| the bag | click: the empty envelope. Blank. The glow fades. "namae!" (*name!*), whispers Chika. The fox looks very hard at the moon | M7 |
| **M7 warm it** | the envelope is in her hand like a leaf; click something warm. **It smells of oranges**: the Leafbook has said so since the Prologue | |
| | brazier, stall lamps, Moka's stove, Chika's head, the tree: too hot. A brown edge curls, "dame!", she pulls your hand away. *Warm is right. This is too much* | |
| | a person: they turn it over, both sides, shake their head. The word-seller sniffs, looks at his mandarins, looks at you, grins | |
| | **Noel:** the smallest flame in town is the only one gentle enough. Chika lifts it up in both hands → 6.6 | M8 |
| **M8** | the name → 6.6 | M9 |
| **M9 the stairs** | The curtain of snow comes down from the summit stairs. The fox already sits on the third step, the last white thing in the world. Chika makes her departure round, very upright: your scarf, "mafuraa, yoshi!"; the fox, "tegami, yoshi!"; you. Her flame trembles. "**{name}**… yoshi!" The last words anybody says. Then the voice (STORY.md): *You have lost your own letter.* | `a4s1` |

### 6.5 The wow: the lighting (45 s, control comes back after 30)
| Second | Picture | Sound |
|---|---|---|
| 0 | she presses; four lamps, four beats: su-ta-a-to | click, relay |
| 1 | **everything goes out.** Strings, stalls, arch, every head down to an ember. Stars. Snow. The one star on top, a red heart in Karel's chest | the hum dies. Only snow |
| 3 | one bulb at the foot. On the plate: 一つ | one note |
| 4 | another: また 一つ | the next note |
| 5 to 9 | and another, and another, faster, running up in a spiral; behind them the fir turns green | a scale that forgets to stop |
| 9 to 19 | the garland, one lamp per beat, climbing: メ リ ー ク リ ス マ ス. Every letter known. She reads it as it comes | each kana its own note: a melody she has never heard and knows |
| 19.5 | the star flares; one breath of nothing | silence |
| 20 | a ring of colour runs out from the tree over the square, the roofs, down the valley to the cable car, up the mountain | the whole orchestra, bells, a choir without words |
| 21 to 32 | camera `crane`. All heads at full flame, all at once, in small bubbles: "merii kurisumasu!" The turtle arrives, with the photographer on its back. Flash | |
| 32 to 45 | settles into the calm, glowing market | the theme, soft |
メリークリスマス is a line of the letter (this act's echo of it).

### 6.6 The peak: the name (about 2 minutes, at her own speed)
Shot `warm`. Below, Noel's small flame in Chika's two gloves, Chika's eyes shut. Above, the player's hands and the blank envelope, wide, half the height of the picture. Behind them, dark and still, the market with its signs. Snow. All voices have stopped. One low held note. **No text, no hint, no music.**
1. **She moves the warmth herself.** Pointer (or finger) = where the flame is under the paper: a soft amber glow through the washi. It works only near the *next* letter, first to last, so that the name comes in order. Holding still anywhere on the paper is enough: the glow drifts there by itself.
2. After about 1.6 s of warmth the letter is there: brown, a little uneven, from the inside of the paper outward, as scorch does. It locks with one soft note, its own. Beside it, small, its sound: *te*.
3. In the same moment, in the dark behind, **the lamp that taught her this letter** lights up on its sign, only that one letter: ホ**テ**ル, ピ**ザ**. So nothing depends on memory.
4. Next letter. By the second or third she will know. We do nothing at all to help her know.
5. After the last letter へ, "to" (from the presents). The pieces slide together: *tereza e*. The held note ends.
6. She lowers the envelope. Chika opens her eyes and reads, because she can: "te-re-za…". On the badge the empty sockets light, one, two, three.
7. **Colour runs out of the badge over the player**: coat, hair, boots, 2.4 s. She looks at her own hands. (The voice, STORY.md: *There you are.*)
8. Everybody says it. Small bubbles all over the square with her name in them; Karel, in katakana: 「テレザ！」. Up on their signs the letters of the name come loose and rise as paper lanterns, over the stalls, over the tree, and gather in the sky in the right order. Shot `sky`. Her melody, with everything.
9. The picture holds: a snowy mountain town on Christmas Eve, a tree full of light, and over it her name. It stays until she clicks. (It goes into the Leafbook as a photograph.)

Default アナタ: exactly the same. The letter says *to you*, and "anata… yoshi", a stopgap in the first minute, turns out to have been right all along.

### 6.7 In her head
Orders: "Everyone has the wrong thing. He can't read the numbers! I can. Three. Small. For the three kids. … Three toasts … also the kids? No, 'big'. The big one."
Star: "Su-ta-a. Star. Only the star. It's pretty. It's … not enough. There's one lamp missing. Sutaa… **sutaato!** START! I need a *to*. … I am going to steal it from the toilet."
Envelope: "It's mine to deliver and there is nothing on it. … Blank. Like those slips. *It smells of oranges.* **Oh!**" … "Te. … Re. … … Za."
Wrong turns: she serves by number only (toasts to the children); she puts 火 into the word frame (panic, funny, and it tells her what 売 does); she looks for a second スタート button; she tries the big flames (brown edge, "dame!").

### 6.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| arch | fox by the three lamps | the torn poster from the cabin blows past: a fir, クリス… | マ rolls to your feet |
| orders | fox under the row that fits the table you served last | one child holds up three fingers sideways; 三 on the board glows | Moka's shelf glows at the right cups |
| words | fox (from afar) looks at the seller's mouth | his breath stands still in the air as 言 for 2 s | the stone 言 slides to the frame |
| star | fox looks at the dark socket | the first thing ever pressed: a small picture of the panel, ス タ ー ト, in the fox's breath | the ト of トイレ falls off |
| Noel | Chika says "noeru?" near the tree | the tag and the string under the branch swing in the same rhythm | Noel turns round by itself |
| the mark | Chika taps her own badge | 口 blinks in your leaf fan | 口 floats up |
| envelope | the slips at the word stall rustle and glow | the ラッキー slip comes out of your pocket and lies beside the envelope: the same paper | Noel looks up at you and holds its flame a little higher |
In M6 to M8 the fox is no help. It hides. Chika and Noel do it.

### 6.9 New mechanic and its twist
**Hold paper over a warmth and see what it has been hiding.** Taught by the word stall with other people's papers. **Twist:** the paper you have carried since the first minute of the game.

### 6.10 Secrets
- After the lighting the arch is a toy: inside クリスマス hide **クリ** (chestnuts: a roaster starts to smoke), **リス** (a squirrel) and **クマ** (a bear in a red hat). Switch lamps off to find them.
- The snowman's order; ホット drinks make him smaller, lollies bigger.
- Santa (サンタ): click the moon when the shadow crosses it.
- A cat tries to sit on the fox. All evening.

**Accept when:** works for アナタ, a 2-beat name (エマ), an 8-beat one, one with ティ, ヴェ, ッ, ー and one with ・ · every letter of the name finds its lamp · the reveal needs no sound, no text, no reading of English · mouse, touch and keyboard can all warm the paper · with "less motion" the lanterns fade in instead of flying.

---

## 7. III-4 without III-1 to III-3: the spine build

III-4 comes right after II-3 on the spine, so she arrives without a single katakana. Three small additions make it complete, and two of them are pieces of later scenes built early, not throw-away work.

1. **It opens in the cabin.** Build Part A of III-1 (§3.4: one small set, Chika, the panel) together with III-4. States A0 to A7 as written, with the exit to `a3s4` instead of the Moon Station. 4½ minutes: 光, 閉, the night, 19 letters by voice and light, "anata… yoshi", the blank badge, the advertisements. It is the act's opening wow, and III-4 needs exactly what it teaches: スタート as the first word pressed, ト ス マ ラ, three rows of the station sign.
   *If even that cannot be built in time:* the same state machine on a fuse box beside the arch, Chika dark next to it. ドア = the arch's paper screens (開/閉 under the sticker), ライト = her head and the night, ベル = the market bell, スタート / ストップ = a little merry-go-round.
2. **The stalls get their own set.** In the full build the signs of `marketSet(name)` are already known from Lamp Street. In the spine build M2 has a third string: 4 to 6 signs lie in the snow at 5.6, 0, 1.2; hang them on the stalls M1 to M6; Chika's walk judges the set as a whole (same component as III-2). Evidence with the cabin's 19 letters only: at least two signs read completely, one solution, second sighting in the cabin's advertisements. The three strings count 一つ, また 一つ, また 一つ.
3. **People introduce themselves here.** Moka, Taro (Chika calls him, collar タロ), Noel, the word-seller. No Karel: Chika puts the star's light on with a long pole, his present and his lines are left out. The couple, the turtle and the hut do not need their history to be funny.

What changes when III-1, III-2 and III-3 land: three flags. `cabinDone` → no cabin before the market. `streetDone` → the stalls hang and are lit on arrival, the turtle appears. `robotDone` → Karel carries the tree in. A save from the spine build stays valid; the new places lie *behind* her and are offered as an optional walk back down (Beru's bell rings).

**Letter words that live here on the spine:** 小, 中 (cup sizes) · 一つ, また (counting lights) · 読む (the word stall) · 名, なまえ · メリークリスマス · よし is not in the letter.
**Evidence check, spine, letter by letter.** Arch: ス ト ラ マ known, ク リ heard. Orders: スープ トースト アイス readable; コーヒー ココア ケーキ by Moka's voice, the long marks and the cups in front of him. Words: no kana needed; ラッキー readable. Star: スタート first word of the act. Garland: ク リ ス マ from the arch, メ is the only new one, "○rii kurisumasu". Presents: チカ known, タロ called, ノエル matched by its tag, テガミ heard all game (○ga○). Name: every letter hangs in the square.

---

## 8. Ledgers

### 8.1 Puzzles
"Kanji" = would not exist without kanji (GATE B6).
| # | Scene | Puzzle | Clues put together | Kanji | The funny wrong answer |
|---|---|---|---|---|---|
| 1 | III-1 | wake the conductor | lamp without fire + 火 + a person | **yes** 光 | 木: she snores louder |
| 2 | | close the door | "doa!" + 開 is already open | **yes** 閉 | snow on the fox |
| 3 | | drive the car | voice + pointing + buttons | | the jerking car |
| 4 | | hot soup | スープ + 火 on the lever | **yes** 火 水 | frozen soup, heap + 1 |
| 5 | III-2 | lower street, set of 4 | letters + parcels + windows | | the pianist drinks his piano |
| 6 | | upper street, set of 4 to 6 | letters + trade mark + pictures | | same |
| 7 | | open the gate | ス▢イド + a loose ラ | | the turtle |
| 8 | | the closed shop and the hut | "toire" + イ inside 休 | **yes** 休 木 | the hut growls |
| 9 | III-3 | make it bark | sound + 口 | **yes** | puppy eye |
| 10 | | clear the heap | rolling + 手 | **yes** | arm sprays snow at you |
| 11 | | light the shed | sparkle + 目 | **yes** 目 | toothpaste smile |
| 12 | | raise the lift | turning + 手 + handle | **yes** | dizzy lens |
| 13 | | find the heart | コート, ノート, so ハート | | the walking coat |
| 14 | | start the heart | doubling + whose beat? + 心 | | a heart that barks |
| 15 | | let it see | 目 over 儿 | **yes** 見 | big brother 兄 |
| 16 | III-4 | the arch | クリス▢ス + snow, fir, lights | | "kurisurasu?" |
| 17 | | who ordered what | words + 大 中 小 + 一 二 三 + people | **yes** | children on coffee |
| 18 | | words for sale | 売 on every stall + breath like 言 | **yes** 読 | he sells matches |
| 19 | | star → start | スター + the first word ever pressed | | dark in the toilet |
| 20 | | present for nobody | tag ノエルへ + a lamp nobody looked at | | Taro runs off with it |
| 21 | | the mark | all badges + 夕 + 口 | **yes** 名 | the badge shakes its head |
| 22 | | the envelope | blank slips + oranges + the smallest flame | | burnt edge, "dame!" |

12 of 22.

### 8.2 Signs she must solve
| Sign | First seen | Second situation, before it is confirmed | Confirmed by | Comes back |
|---|---|---|---|---|
| ドア ライト スタート ストップ ベル | console, 5 labels | Chika points at the thing and calls | pressing | car 2; スタート is the key of III-4; ベル is Beru |
| スープ トースト アイス | machine | Beru's "su…", the heap; first letters from the panel | the thing comes out | order board III-4 |
| カメラ ピアノ コーヒー ホテル | parcels on the sled | loose signs, windows | set | カメ; コーヒー on the board; lamps of the name |
| `marketSet` (4 to 6) | cabin advertisements | signs in the street (spine: on the square) | set | stalls, ト from トマト, lamps of the name |
| スライド トイレ | their dark signs | rails / the hopping keeper's voice | the thing works | トイレ in III-4 |
| ロボット カレル | Chika's "robotto…" / his badge | stencil / he reads it himself | R5 | presents |
| ハート (ノート コート) | drawers | the hollow on the board | opening | heart 心 in Act IV |
| クリスマス | torn poster in the cabin | arch, Chika's "kurisu…" | arch | garland, last line of the letter |
| ノエル | present's tag | the lamp's own tag | delivery | warms the envelope |
| 光 | plate over the cabin window (worn) | the dark lantern person | joining | 見 兄 |
| 閉 | under the sticker | next to 開 from I-5 | the door | Leafbook button |
| 目 | the plan | the board | キラキラ | 見 |
| 心 | the board | the torn plan, two hearts in the notebook | the heart fits | seed of the Tree, IV-4 |
| 大 中 小 | the giant cup, Moka's window (III-2) | shelf and order board | serving | the Steles, 小さい and 中 in the letter |
| 売 | every stall | the frame, "for sale" gags | 読 | 読 |
| 言 | the seller's breath | the stone | 読 | 言葉 |
| 名 | badges of Chika, Beru, Taro, Karel, Noel | the broken mark on her own | joining | her name |
Exceptions (one situation only): 見 and 読 are results of a joining, not questions.
New signs per set: never more than 6. Unknown signs open at the same time: at most 8 (III-2, lower street).
**Shape clues** (judge separately in the blindfold build): イ in 休, 光, 名 = 夕 + 口, 言 as breath, sideways fingers as 一 二 三.

---

## 9. Difficulty curve
1 = you cannot miss it · 5 = you put it down, make tea, and come back smiling.
```
 5
 4                          ■8                   ■14      ■17
 3            ■4       ■5  ■7          ■10 ■12 ■13        ■18 ■19  ■20    ■22
 2    ■1 ■2            ■6         ■9   ■11       ■15  ■16            ■21
 1       ■3
      III-1            III-2           III-3            III-4            the name: 0
```
Each scene goes up to one real thought and then pays out for a minute or more. The hardest thought of the act is 休 (8). The last thing in the act has no difficulty at all.

---

## 10. Systems, props, people

Size: S under 2 hours, M half a day, L a day of an agent. **Spine** = needed for §7.

| System | Spine | Size | Notes |
|---|---|---|---|
| `LampSign` + `SayIt` | yes | M | one instanced batch for all letters of a scene (≤ 160): glyph, brightness, colour per instance. Same letters fly as leaves and rise as lanterns. Ink-atlas glyphs |
| `marketSet(name)` | yes | S | language lead; rules in §2 |
| hook set with Chika as judge (`SignSet`) | yes | M | the shared hang-a-word component of Act I with another judge |
| paper windows and shadow puppets | windows yes, puppets no | M | one atlas of about 45 silhouettes; puppet = 5 quads, 8 verb loops |
| `Chika.call` | yes | S | point, bubble, light the letters |
| leaf on a person / plate (光 休 仙 兄 見) | yes | S | uses `fuse()`; 6 reactions |
| console | yes | S | one `need` function |
| tray and orders | yes | M | 12 things, 4 rows, 7 reactions |
| warm paper | yes | M | small heat map (64 × 32 is enough) driving a scorch threshold with the glyph's mask. Used twice |
| tree lighting | yes | M | 400 instanced bulbs, one uniform runs up the spiral; no per-bulb JavaScript |
| name in the sky | yes | S | the lamps of the name, a spline each, one uniform |
| player's own flood | yes | S | the courier's reveal channel, giver's colours |
| hand tray (leaves, lamps, sounds, parcels) | yes | shared | Act I system; items are 2D cards with a glyph or a picture |
| vending machine | no | S | 3 buttons × lever |
| sound-shapes and robot board | no | M | tokens in two hands, three looping channels |

| Props | Spine | Reuse |
|---|---|---|
| cable car, console, station sign | yes | car used twice |
| Moka's stall, word stall, 6 small stalls (one model, six roofs), tables | yes | small stalls = shop fronts of III-2 without the house |
| fir with bulbs, garland, star | yes | same fir in III-2 |
| arch, switch box, plate, brazier, hut, presents, summit stairs | yes | hut in III-2 |
| street houses: one kit, 9 fronts, thick snow roofs | no | the town below the square is the same kit, far away |
| vending machine, ice, heap | no | |
| robot's yard, shed, lift, drawers | no | |

| People | Spine | Build |
|---|---|---|
| **Chika**: round paper-lantern head, conductor's cap, white gloves, short coat | yes | one lantern rig for everybody: head shape, size, hat and colour change |
| **Noel** (45 cm), **Moka** (coffee-pot head, always about to fall asleep), word-seller (long scroll beard), couple, enormous man (balloon), 3 children, girl and boy | yes | same rig. Keepers behind counters are half figures baked into the stall, swaying in the shader: no draw call each |
| snowman | yes | one mesh |
| **Taro**, tin dog | yes | small quadruped rig, shared with the fox if possible |
| **Beru**, gatekeeper, man in a nightcap | no | lantern rig |
| **Karel** | no | own rig: head, jaw, lens, two arms, torso, legs. Every cell of the table in 5.4 is one short loop on one or two joints |
| turtle, photographer | no | the turtle is in the river's word list (かめ) |
Draw calls in III-4: at most 14 separate figures on the square (28 with shadows); everybody else is baked. Stay under 80.

**What to cut first, scene by scene, without hurting the design**
III-1: car 2's console → automatic ride; Chika's leaf reactions except 木 and 水. III-2: shadow-puppet theatre after solving; G5/G6 as carts; secrets. III-3: the three drawers → one; R4 (見) into the Leafbook. III-4: the snowman; the hiding animals; Santa; the photograph; the girl and the boy *last of all*.
**Never cut:** Chika's "anata… yoshi", the blank badge, the word stall's demonstration, Noel, the warming by hand, the colour in the player.

---

## 11. Japanese needed (for the language lead)

1. `marketSet(name)` as in §2 (reference: greedy cover over the 35-word pool, then the uniqueness test), and the pool flag `drawn: true` for the 35 + fillers.
2. `SIGN_WORDS`, what a sign turns into when lamps change: カメラ→カメ · トマト→マト · トイレ→トイ · スタート→スター · スキー→スキ · スキ⇄キス · ホテル→ホタル · パンダ→パン · アイス→イス · クリスマス→クリ, リス, クマ · トラ (growl).
3. Sound words, single and double: ワンッ ワンワン · ゴロッ ゴロゴロ · グルッ グルグル · キラッ キラキラ · ドキッ ドキドキ · シーン · シンシン.
4. Order board, four rows as in 6.4 (thin spaces, particle on the word before it). Please check スープ 大 一つと as board style.
5. Station sign 川 かわ カワ · 月 つき ツキ · 山 やま ヤマ.
6. Plate 一つ、また 一つ. Banner メリークリスマス. Moka: サムイ？ コーヒー、ノム？
7. Karel: 「ワタシハ ロボット。」「カレル！」「アナタハ？」「{name}！」
8. Tags {name}へ for チカ タロ カレル テガミ ノエル; heard "chika e".
9. Speech, romaji: yoshi! · are? · dame! · douzo! · arigatou! · hai! · anata wa? · namae! · hitotsu · mata hitotsu · toire! · tsurii! · mafuraa.
10. `LAMP_IN_KANJI`: イ in 休 (truth: イ is the left side of 伊, the same 亻 as in 休; history).
11. If a name has a letter that no pool word contains (ゥ), say so in the result, so that Chika can paint it.

## 12. Sound (for the composer)
- **One note per kana**, everywhere in the act: column = note of a five-note scale, row = register. Pressing, hovering, lighting and warming all use it. Then the garland メリークリスマス is a melody, and **so is her name**, played three times: note by note at the envelope, by a music box when the badge lights, by everybody under the sky. (Composers really did carve tunes out of names; Josquin did it for a duke.) アナタ must not be three times the same note: that is what the rows are for.
- Scenes: `cablecar` (white hiss → wide night), `street` (a lazy waltz; each named shop adds its instrument), `robot` (**nothing at all** until ドキドキ, then the heart is the drum), `market` (warm, small, then huge, then one held note).
- Loops: neon hum, snow hush, brazier, generator. Effects: lamp screw / unscrew / buzz, relay, car bump, peel, ice crack, tray, paper scorch, whistle, wooden letters falling into snow.
- Everything is clear without sound. R3 and the envelope are *silent on purpose*.

## 13. Facts used, checked
- Pointing and calling is real; crews point with white gloves and call the state of a thing ("ATS good, radio good"); in tests it cuts errors to one sixth (nippon.com). It appears in crew manuals from the 1910s, the same years as our town's look and the word *robot*.
- Letters written in mandarin juice that appear with warmth (*aburidashi*): Japan Post itself suggests such cards. At home with an iron. We hold ours over a lamp because it is a fairy tale; the game shows that a big flame burns the paper.
- ドキッ once, ドキドキ again and again: standard description of doubled sound words. シーン for silence: real, also in everyday speech (しーんと).
- イ is the left half of 伊; ト, ロ and タ as pieces: `src/lang/kana.ts`. 光, 見, 兄, 名, 読, 売: truth labels in `src/lang/kanji.ts`; 読 is *playful*.
- ロボット: Czech, *R.U.R.* by Karel Čapek, 1920; the word was his brother Josef's.
- パンダ−ダ, カメラ−ラ and スキ/キス are old Japanese jokes; children tell them.

## 14. Risks
1. **III-4 carries too much.** It is the emotional peak, the market, two joinings and the cabin on top. If it feels long in the first playtest, cut the arch to a cutscene and the couple's cake, not the envelope.
2. The name scene lives or dies by two seconds of drawing: brown ink coming out of paper. Prototype *that* first, with テレザ and アナタ, before anything else of the act.
3. イ inside 休 is the hardest idea. If blind players do not get it by the second hint, let the イ hang visibly crooked in the same brass as the lamps from the start.
4. Karel's twelve loops are cheap one by one and expensive together. Start with the four that solve something.
