# KOTONOHA 言ノ葉 — The Letter No One Could Read

*(kotoba, "word", is written 言葉: "say" + "leaf". Old poets called poems 言の葉, "leaves of words".)*

A browser puzzle-adventure in the spirit of Chants of Sennaar, built around the one thing Japanese has that no invented
language has: a writing system that is a picture book, a construction kit and a cipher at the same time.
It is a Christmas gift from a man to his girlfriend. It must look AMAZING, be fun first, run at a locked refresh rate on a
modest laptop, and leave her able to read a real letter in Japanese.

## 1. The story in one page  (v2, committed 06:46; supersedes v1)

You are a mountain courier with a red scarf, carrying one letter. The envelope is blank: no name, no address. Nobody on the mountain can read
the letter inside, so nobody can tell you who it is for. On a winter night at the foot of Kotonoha Mountain the wind takes it, up into the dark.
The same wind blows the words off the world: the colour drains out of the night in one great wave until everything is blank paper and ink outlines.
The only colour left is your scarf. The empty envelope is still in your hand. *Get the letter back.*

At the first bend of the path sits a small **origami fox**. In a world made of paper it does not look strange. It seems to know the way.
Everyone you meet calls it **"Tegami"**. You take that for its name.

The mountain has three peoples. They speak the same language aloud but each kept only ONE way of writing, and they no longer
understand each other's signs:

| People | Script | What their writing is | Nature of their puzzles |
|---|---|---|---|
| **Stone Folk** 石の民 (little roadside stones with moss for hair; no bib, no staff: they are not Jizō, STORY §2) | Kanji | pictures that mean things | look, recognise, **combine** |
| **River Folk** 川の民 (otters in straw raincoats, frogs) | Hiragana | flowing sounds, stones worn smooth by the river | listen (heard speech is shown in romaji), **decipher, spell, join** |
| **Lantern Folk** 灯の民 (paper-lantern heads, tinkerers, one robot) | Katakana | angular foreign sounds, chips struck off the stone | say it in your head until you **recognise the foreign word** (コーヒー = koohii = coffee!) |

The letter uses all three scripts at once, as real Japanese does. That is why no one could read it.
Bringing the three peoples back together IS learning to read Japanese.

**The twist (protect it).** Nothing before the Three Elders may show or say that the fox is the letter, or that *tegami* is a word.
Fair clues only: it is folded paper; faint ink shows through it against a lantern; it hates rain and wind and fire; it sleeps in your empty envelope and fits
exactly; it shies away whenever you touch its folds; everyone says てがみが いる. It NEVER unfolds before the end. The player learns 手 (hand) and 紙 (paper) as kanji and
て・が・み as kana, in different acts (see LANGUAGE.md §3 for the ladder of clues). At the summit they come together: 手紙 = てがみ = *letter*.
The fox IS the letter. It could not be read, so it took the courier up the mountain and taught her. Then it unfolds, once, and we glimpse the missing scene from the
prologue: the page landing in the snow, folding itself, sneezing.

**The name.** The envelope is blank because it was written in juice. In Act III, held over a lantern's warmth, brown letters rise out of the paper one by one
(*aburidashi*, a real old trick, played by children over a brazier): the addressee, in katakana she has just learned. Default アナタへ, "to you". When the giver has set a name, it is HER name.
The letter was for the player all along: it is for the one who can read it.

**The world gives colour back when it is named.** Work out what a word means and everything in the world it names floods with
colour from that point outward, wet ink spreading through paper: 木 and the forest bursts red and green, 水 and the river
starts to run, 火 and the lanterns light. White world → living woodblock print. This is the game's signature image and its reward loop.

## 2. Pillars (use them to settle arguments)

1. **Words make the world.** Every word learned visibly and physically changes the scene. No abstract "correct!" screens.
2. **Deduce, don't drill.** No flashcards, no quizzes, no score, no fail state, no timers. Meaning comes from context, like Sennaar.
3. **Kanji are pictures, machines and stories.** Use what is really true about the script. Never invent fake etymology; if a story is a mnemonic, not history, keep it playful and don't claim it as history.
4. **Every frame is a print you would hang on a wall.** If it looks like a tech demo, it is not done.
5. **It is a gift.** Warm, funny, tender. Never childish, never a classroom.
6. **Wrong answers are entertaining.** Spell the wrong thing and something silly happens. Nothing is ever lost.
7. **Performance is a feature.** See §6.

Difficulty: beginner → slightly advanced, gentle, generous hints. When easy-and-delightful competes with rigorous-and-hard, choose delightful.
Audience: an adult who knows no Japanese and may not play many games. UI language: English (clear, simple; she is probably not a native speaker).
No voice audio and no listening exercises: speech is *shown* (romaji in the River and Lantern acts). Music and sound effects are ours, synthesised in code.

## 3. Core verbs

- **Walk & look** — click/tap to walk, WASD/arrows too. Fixed cinematic long-lens camera over hand-composed dioramas.
- **Hang a word** — things in the world carry blank paper tags. You find leaves with glyphs on them. Hang a leaf on the thing you think it names. When every tag in the area has a leaf, the wind tests the set **as a whole**: all right, and one after another they flood with colour on a rising phrase of music; not all right, and the leaves only shiver, nothing is given away. From the third miss on, as help, the first wrong leaf drops. (Sennaar's "validate the whole page", but in the world.) Every word is met in at least two different situations before its set is judged. Thinking must beat guessing.
- **Write** — brush a character, guided stroke by stroke, on a leaf-shaped sheet of washi (never on the fox). Lenient, quick, gorgeous ink, always skippable. It is *asked for* only where writing is the act that changes the world (at most 15 times in the whole game); elsewhere it is offered.
- **Combine** (taught by Stone, used in ALL four acts) — bring characters together and they fuse: 木+木=林, 日+月=明, 人+木=休. The world obeys the new character. Only real combinations exist. Kanji are the player's own tool in the other peoples' lands: every River and Lantern scene has at least one lock that only a kanji opens.
- **Spell** (River) — put kana together at an Echo Pool and the thing rises out of the water. Any word from the dictionary works, needed or not.
- **Say it** (Lantern) — read the angular signs aloud in your head until the foreign word clicks.
- **Compose** (Summit) — change words in a sentence carved on a stele and reality changes to match: 川は 大きい → 川は 小さい, and the river shrinks to a brook. (水は高い means "water is expensive": a joke, not a puzzle.)
- **Leafbook** — the journal. Every word you hold, your own guesses (as in Sennaar), the kana charts filling up, the blank envelope, and a bare inked tree that gains a leaf for every word. The tree is the progress bar. The Letter's text is NOT in the book: it was seen for a few seconds in the prologue and is read only at the end. Any sign already confirmed shows its meaning or sound on hover/tap: memory is never tested.

## 4. Acts and scenes (starting point for the designers: improve it, keep the bones)

**Prologue — The Wind.** Night, first snow, lanterns, in full colour: the best picture in the game. The letter in your hands: a whole page of Japanese you cannot read. Wind. The letter is gone, and the colour of the world goes with it. White.

**Act I — Stone (Kanji).** Autumn mountain once the colour returns: vermilion, moss, gold.
1. *Trailhead* 山 川 木 — silhouettes in the landscape ARE the glyphs. First flood of colour within two minutes of play.
2. *Shrine of Sun and Moon* 日 月 火 水 明 — write 日 on the sky-mirror and it is day; 月, night. Together 明.
3. *The Grove* 木→林→森, 人+木=休 — grow a wood to climb it; a guard blocks the way until you make him rest.
4. *Rice terraces* 田 力 男 女 子 好 — who is who in a stone family; 好 "to like" (needed for the letter).
5. *The Great Gate* 門 + 口=問 / 耳=聞 / 日=間 — the gate is physically the character 門. What you put inside it decides what it does. Also 手.

**Act II — River (Hiragana).** Moonlit indigo, teal, willow, floating lanterns, rain.
1. *The Ferry* — heard "ka-wa" + written かわ. A cipher cracked by overlap. Each kana is one beat, one lantern.
2. *Echo Pools* — free spelling. Homophones: ask for あめ (rain) and get candy; ask for はし (bridge) and get a pair of giant chopsticks… which you cross. This is WHY kanji exist.
3. *The Paper Theatre* (kamishibai) — build sentences with particles は が を に の; puppets act out exactly what you wrote. ねこ が さかな を たべる, or the other way round.
4. *Two Chickens in the Garden* — にわにはにわにわとりがいる: cut a ribbon of kana into words.

**Act III — Lantern (Katakana).** Navy night, amber and magenta light on snow.
1. *Cable car* — a control panel entirely in katakana. Press things. スタート ストップ ドア ライト
2. *Shop street* — ピアノ カメラ パン ケーキ コーヒー ホテル: known thing + foreign word → crack the script the other way round.
3. *The Robot* ロボット — onomatopoeia and spare parts (the word robot itself comes from a Czech play, 1920; a small true aside).
4. *Christmas market* クリスマス — fill the orders, light the tree. Then warm the envelope over a lantern and read who the letter is for.

**Act IV — Summit (all three).** Snow, dawn.
1. *Garden of Four Seasons* 春夏秋冬 — turn the season and the whole diorama changes: ice to walk on, petals, leaves.
2. *The Steles* — sentences that rewrite reality (see LANGUAGE.md §7: 〜は 大きい/小さい, 山は 高い/低い, Yの 上/下/中に Xが ある/いる, 〜に なる). The best puzzles in the game live here.
3. *The Three Elders* — link the same word across three scripts; the peoples speak again. 手紙 / てがみ.
4. *The Tree of Words* 言の葉 — the fox unfolds. Read the letter. Every word learned is a leaf of light on the tree. Snow. Credits. For you.

## 5. Look

Handmade 3D dioramas rendered as **Japanese woodblock prints that are being inked while you watch**: flat colour fields, two or three tone
bands, bokashi gradients (the hand-wiped fades in ukiyo-e skies), crisp ink key-lines with a little brush life, washi grain, stylised cloud bands, strong
silhouettes, tiny figures in big compositions, bold restricted palettes per act. In the un-named state: white paper, ink line, soft grey wash.
Not low-poly-tech-demo, not anime, not generic "Zen" stock. Original designs only: no copies of specific artworks, games or characters.
All geometry, textures, music and sound are generated by our code. Third-party assets allowed: OFL fonts (subset), KanjiVG stroke data (CC BY-SA 3.0, credit it), three.js.

## 6. Performance contract (hard)

- One self-contained HTML file, no network. Target ≤ 4 MB, hard cap 8 MB. Works from file:// and inside a sandboxed iframe (localStorage may throw).
- **Pixel budget** (this is what really costs on a laptop): at most 3 full-screen passes and 16 texture reads per pixel in all of them together; internal resolution starts at about 2.1 M pixels (1080p) and rises only when measured frame time leaves room; lettering always at the screen's own sharpness. No shader compiles, uploads or read-backs in steady state or during a colour flood. Longest main-thread block after start 50 ms.
- Budget per frame at 1080p on an integrated GPU: ≤ 80 draw calls, ≤ 300k triangles, ≤ 2 ms of JavaScript, **zero allocations per frame in steady state** (no GC hitches).
- Static world merged into a few batches; repeats instanced; wind/snow/leaves animated in the vertex shader; no CPU particle loops.
- Dynamic resolution holds the display's refresh rate (60/120/144). Capped DPR. Idle/hidden tab costs nothing.
- Scene build ≤ 400 ms on a laptop, spread over frames behind an ink transition. Shaders warmed before a scene shows. No first-use hitches.
- Input latency: every click acknowledged in the same frame.

## 7. Quality bar for language

Everything Japanese on screen is correct, natural and age-appropriate, standard modern readings, correct stroke order. Romaji: Hepburn, long vowels written so the kana are recoverable (koohii, not kōhī).
Only teach what the letter and the puzzles need. Roughly 60–70 kanji/kanji words, most hiragana, most katakana, a handful of patterns (XはYです, がいる, を, に, の, と, adjectives).

## 8. Build order

**The spine first**, ending included, each place finished (art, puzzle, language, sound, saving) before it counts. Twelve places, because every word of the letter must be taught on the spine:
Prologue, I-1, I-2, I-3, I-5, II-1, II-2, II-3, III-4, IV-1, IV-3, IV-4. The letter words whose home scene is not on the spine get a temporary home there (list in GATE-LOG entry 2).
Then the other six between them: I-4, II-4, III-1, III-2, III-3, IV-2. From the moment the spine stands there is always a complete game that only grows.
This is an order, not a cut: all 18 places ship.

**Echoes of the letter.** In the prologue she holds the unreadable page for about ten seconds. After that it is gone. Each act's world carries ONE line of the letter somewhere (carved on an old milestone, painted on a sail, on a banner), open to read, its source never named. At the end she meets sentences she has already read without knowing whose they were.

Where a document written before v2 disagrees with this file, this file wins. **On anything Japanese, docs/LANGUAGE.md and src/lang win over every other document, this one included.**
