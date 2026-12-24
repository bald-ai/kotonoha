# The printer's proof: the little game in the notebook

**In one line.** Black lines, red signs, no colours yet: she reads what each field wants and prints her own woodblock prints.

**True.** In Edo the carver cut the black outlines first. The printer pulled a few sheets of these (校合摺, *kyōgōzuri*) and the artist wrote on them in red ink which colour belongs where (色さし, *irosashi*). [JAANUS: irosashi](https://projects.mcah.columbia.edu/jaanus/node/3760), [kyōgōzuri](https://projects.mcah.columbia.edu/jaanus/record/kyogozuri). It is also what this game is about: a world of ink lines that gets its colour back when somebody can read it.

**Where.** In the notebook, under *Pictures*: what she prints herself hangs before the small pictures of the way. The fox brings the first sheet after I-3 (it has carried it in its mouth), later sheets lie there when she has the words for them. She opens one: the printer's table. Nobody has to. The climb never needs it.

## How it is played
1. **Read a field.** Every field has a red sign. **Take a block**: they lie below, small pieces of cherry wood, each with a carved picture (never a word): river, fire, tree, sun, moon, person, flower, bird … **Press it on the field.** Wet ink runs from there to the edges, with the pattern of the block: the river prints waves, the fire flames, the tree leaves.
2. **Some signs are two blocks on top of each other.** 林 is the tree twice, 森 three times, 明 sun and moon, 休 a person and a tree, はなび flower and fire. Printers do that: it is called overprinting. So she takes signs apart again, with her hands, and never by being asked.
3. **Every colour is allowed.** A river printed with fire is a river of fire, the narrator says one dry line, and it stays. The red sign stays, too, a little fainter: the artist would have liked it otherwise. A wet cloth takes a field back to paper.
4. **When every field is as it is written, the picture comes alive** for ten seconds: the river runs, snow falls, the cat turns its head. She presses her seal. A print with other colours can be sealed as well: it is hers. Both hang in the notebook and move when she points at them.
5. **Pull it again.** The same lines, other signs: 川 the first time, かわ the second, a line in the margin the third (大きい 木は 秋。 月は 川の 中に ある。). There reading says *which* of two trees, and *where* the moon goes.

**No** points, clock, percent, stars, "correct". Nothing in it is needed for the climb, nothing is lost. The unknown is never asked: a sheet only has words she knows.

## The sheets (first six)
| | Picture | Reads | Overprints | Alive |
|---|---|---|---|---|
| 1 Morning in the valley (I-3) | three peaks, a river to the front, a maple, a small red scarf on the road | 山 川 木 日 人 | 林 | sun rises, water runs, scarf flies |
| 2 The guard's afternoon (I-3) | he sleeps at his tree, behind him the little volcano | 休 森 火 山 | 休, 森, 火山 | smoke rings, leaves |
| 3 The ferry (II-1) | night, the boat, the big moon, an umbrella | かわ つき かさ やま 夜 | | moon in the water, the pole |
| 4 Rain on the bridge (II-2) | red arch, rain in long lines, people under umbrellas | 雨 橋 かさ はな 川 | はなび in the distance | rain, umbrellas nod |
| 5 The lamp street (III-2) | snow, dark houses, windows | コーヒー ピアノ ホテル 雪 夜 | 明 | windows light one by one |
| 6 Four seasons (IV-1) | one tree on a four-panel screen, two sizes | 春 夏 秋 冬, line in the margin | 炎? no: 氷 = 水 + one stroke | each panel its weather |

## Around it (the same idea in the world)
- **Words along the way.** One table, `src/game/wayside.ts`: signposts, lanterns, notes and shop curtains with signs she knows already, in later places. Whoever clicks one she can read sees the word do what it says (`game.gag`). Scenes stay untouched; owners can move or refuse them by mail.
- **The tree in the notebook grows**, not only by new words: a leaf is a bud when she knows the word, open when it has come back in another place, in full colour after the third. The data is there (`lexicon`, `u`). So reading along the way is something one can see.

## Build
`src/ui/print/`: `engine.ts` (fields, key lines, patterns, wet edge, all on one canvas), `sheets.ts` (the pictures as paths), `table.ts` (the screen), `rules.ts` (what a field wants, tested without a page). Saved: which blocks lie on which field, nothing else. Drawn only while something moves. Lines of text in STORY.md (`prt.*`). Test page: `tools/uishot.mjs print`.

## As built (24 Dec, evening)
Eight sheets: morning (after I-3), guard (after I-5), ferry (II-1), rain (II-3, where 花 is confirmed), fireworks (II-F), lamps (III-2), seasons (IV-1), and **window**, which can only be pulled after the end: 夜 山, 人 on each of the two cups, and 手紙 (a hand and a sheet of paper, on the sleeping fox). A sheet lies there as soon as she knows every sign on it, each by itself (`needs` in the sheet, `ready()` in prints.ts). 雪 is met in II-3 and never confirmed anywhere, so no sheet asks for it: snow gets its white with everything else. Changes to the plan above: the title slip in the picture fills with every sign that has its colour (the only "progress", and it is part of the print); a sign loses the part that lies there already (森, 林, 木, nothing); 秋 is a tree and a fire.

- See a sheet without a browser: `node tools/printview.mjs ferry --all --alive 1 --t 5 --out /tmp/a.png` (`--on 川=火,木=木`, `+` between blocks with long names). In the real page: `tools/slot.sh node tools/uishot.mjs print --hash "sheet=ferry&on=all"`.
- A new sheet: a file of its own, pieces from back to front (`motifs.ts` has mountains, pines, boats, frogs …), a line `prt.t.<id>` and `prt.d.<id>` in STORY.md, an entry in `sheets.ts`. `test/prints.test.mjs` checks the rest.

**A second pull (why one comes back).** The black lines stay, the artist's writing changes: 川 is かわ the next time, 林 is はやし, 木 is き and later キ. `also` in a field lists the other ways of writing, `written()` takes the next one she can read by now (known, or met before and written in sounds she has). By the end of Act II the whole first sheet can be read aloud. A print that hangs says so with one line, and has a button. ひ is not among them: it is the sun and the fire, and both blocks lie on the table.
