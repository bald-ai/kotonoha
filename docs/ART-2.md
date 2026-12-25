# ART 2: a picture for the wall in every place

Owner: art director. Begun 2026-12-24 18:30. His words: "visuals!!!". ART-REVIEW.md asks whether anything is wrong; this page asks what would make somebody stop and look. The bar: every place has at least one picture somebody would hang on a wall.
Order: effect for the whole game per hour of work. Shared things first, each with a sheet of all 19 places before and after (`tools/places.mjs`).
Budget stays: 80 draw calls, 300,000 triangles, 3 full-screen passes with 16 reads. "Cost" is what a change adds.

## The camera grammar

Asked for by the judge of 24 December ("she is tiny in a wide picture for many steps") and the lead. The pictures that made testers laugh or cry are the closest ones, so the whole game now follows one rule and no scene has to call anything. `src/core/lens.ts` is the director, `src/core/camera.ts` holds the camera, `src/core/thicket.ts` knows what could stand in the way.

| Moment | Picture |
|---|---|
| She arrives | the whole picture, until she does something |
| She walks | the camera goes with her, half way in |
| She uses a thing, somebody speaks | she and the thing; she is about a fifth of the picture |
| A right answer, a joke, a thing that acts out its word | closer, a gentle move |
| Colour floods out | back to the whole picture, as fast as the wave |
| Nobody does anything for five seconds | everything again: thinking needs it |
| A hint | the whole picture first, then the finger |

- It moves only inside the picture the scene has composed: whatever comes into view lies in the authored shot.
- Pointing at a side opens the picture to that side, from her to the rim. She is never lost, and nothing is out of reach.
- It does not go so near that grass, a trunk or a roof hides her.
- The interface tells it how much of the lower edge it covers (`lens.foot`: sentence strip, spelling board, fan): she and her thing stay above that.
- Left alone: shots with a fixed eye, cutscenes, looking stones, shots with `near: false` (stages, faces of giants), the setting "less movement".
- Scenes can ask: `ctx.app.lens.look(at, seconds)` = something happens there; `ctx.app.lens.wide(seconds)` = show everything.

## The list

| # | What | Why it lifts the game | Where | Cost | State |
|---|---|---|---|---|---|
| 1 | **The camera grammar** above | In a picture of 720 lines she was about 50 high and is about 140 now: her face, her hands and every reaction are seen | all places | 0 | built |
| 2 | **The flood is a small wonder.** Crumbs of the very colour that arrives lift off the things and turn in the wind, gold dust along the wet front, colours come wet and deep and settle | The heart of the game, seen about 150 times | all floods | 1 draw call, only while a flood runs | built |
| 3 | **Lines that know the light.** The outline that faces sun or moon is thin and broken, golden in the evening, silver at night; the one in the shade is full | A painter leaves the lit edge open: that makes a drawing glow | all places | 0 reads | built |
| 4 | **White pictures with three depths:** far things in one pale wash, the middle in line, the near in full black | In white, I-4, IV-1 and II-3 were nets of lines of one strength | all places in white | 0 | built |
| 5 | **Snow with mica** (雲母摺り). Tiny sparks that come and go as the picture moves | Acts III and IV are snow, and it was one flat blue | 9 places | arithmetic | built |
| 6 | **A sky that lives.** Torn clouds that drift, silver where the moon is; stars that are cut, not dotted | A plain blue wall stood behind Acts II and III | 8 places | 2 reads in the sky | built |
| 7 | **Pigment, not colour.** Broad flat-brush strokes in large planes, warm where light falls, cool in the shade | Flat areas are the last thing that looks like a computer | all places | 1 read | built |
| 8 | **Light through mist:** soft slanting bands, anchored in the world | Depth and weather in every wide picture | 12 places | 2 reads where there is mist | built |
| 9 | **Wet ground.** After rain and beside the water the sky lies in the hollows; on stone, planks and roofs the moon runs towards us and every lantern has its own broken streak | Night pictures get a second light, and the ground stops being empty | I-5, II-1, II-2, II-3 | arithmetic and 1 read, only where it is wet | built |
| 10 | **Something near.** A dark branch, reeds, a snowy twig, large, at the edge, moving a little against the rest (Hiroshige's plum branch) | Depth for the price of one shape | III-3, II-4 | 1 draw call each | built where it helps. Tried in the prologue and in III-2 and taken back: their edges are full already. III-4 has no draw call to spare, IV-2 lives from being empty |
| 11 | **Light that falls out of windows:** panes of gold on the snow | Warmth is the feeling of Act III | III-2, III-3, III-4, prologue | 0 to 1 draw call | built: III-4 has a pool of light for every stall and a lantern for every table, III-3 Chika's lamp and the shed in the beam |
| 12 | **I-5, the last picture:** the moon framed by the gate and running over wet stones | The act ended on dark grey doors | I-5 | 0 | built |
| 13 | **Faces near the camera:** round hat brims, soft light on paper cheeks, breath on the pane | The lens brings faces near now | puppets | small | built: hat brims, hair, scarf, lantern heads (24 sides). The rounder coat waits on branch art-coat for room in I-3 |
| 14 | **II-1's board and I-4's wide picture:** fewer things of one size, one large quiet shape | The two weakest wide pictures | II-1, I-4 | less than now | done by the camera: II-1 goes to its board (7ba7975e); I-4 in white was looked at again on 25 December and is calm since number 4 |
| 15 | **Something always passes by:** one leaf, a pair of geese, a cat on a wall, snow sliding off a roof, every 20 to 40 s | A picture that waits for her looks alive | all places | 0 to 1 draw call | geese and falling stars built; birds, fireflies and the like come with stage 3 (feel) |

## Log

**24 December, evening. Look and lens.** Built and landed together (b9aa89b, 7ba7975e), against the plan of one landing each. Looked at: a small picture (640x360) after every step of every place, with the new look and the camera that goes in (`/home/claude/art-review/lens/<place>.jpg`). These sheets were made one after the other between 19:40 and 22:50, while the camera was still being changed, so most of them show a slightly older state than the one on main; only II-1, the first steps of I-4 and IV-4 were looked at again afterwards. At 1280x720 only I-5's last picture, II-1, II-3, the Letter and the ending.

| Place | What the camera and the look give it | The picture for the wall |
|---|---|---|
| I-2 | she and the keepers fill the picture while she hangs the leaves; the whole gate again when day and night meet | 024 |
| I-4 | the walk across the field with the camera beside her; the family from near | 031 |
| I-5 | wide when the gate answers, near when she works; the last picture is framed by the gate, the moon runs over wet stones | 040, `best/I-5-last.png` |
| II-1 | the boards from near, the river whole; wet planks | 035 |
| II-2 | the camera goes down to the pool with her (geese before the moon were made to come for the picture; in play they are a matter of luck) | 052 |
| II-3 | the stage always whole (`near: false`), she from near beside her lantern | 047, `best/II-3-moon.png` |
| II-4 | the last word brings us to the two birds | 024 |
| III-1 | the cabin, the machine, the window with three faces | 038 |
| III-2 | the counter with her and the sleepy lantern | 014 |
| III-3 | every machine from near; the robot whole when it lights up | 031 |
| III-4 | the stalls from near, the market whole at every light (seen before its signs were mixed, 22:51) | 060 |
| IV-1 | she at the bed of spring under the red camellia | 013 |
| IV-2 | the stones from near on the summit | 033 |

**Faults that only films show, and what cured them**
- Between a wide and a close shot the near camera flew past everything for half a second (I-4, blank terraces): the nearness is now a share of the way, not metres. Unit test.
- The pointer at the edge drew the camera away from her: now it opens the picture to that side, from her to the rim.
- A second click on the same spot hit something else, because the camera had begun to go in: within 0.8 s it still means the same thing. Unit test.
- On touch screens nothing points while the finger is up: the picture opens after 2.5 seconds instead of five.
- Lanterns and moon on wet ground were amber blobs at first: the moon is silver now, only lanterns are amber.

**What the before and after sheets showed** (`/home/claude/art-review/pairs/pair-0.jpg` to `pair-6.jpg`: the 18 places with a play file, camera switched off; the Letter and the ending have no "before" and were only looked at, `tools/places.mjs --hash whole`). They were due before the landing and were made after it.
- II-2 in the rain: the moon ran over the meadow like a white river. Repaired (41fe14a5): light streaks lie on stone, planks and roofs only, never on grass or earth.
- III-3: inside the dark shed the joints of the wall had silver lines, although no moon gets in there. Cured on 25 December: a lit outline fades where everything around it is black.
- II-2 at step 52 has 82 draw calls (limit 80). Open; perf's branch skips people outside the picture.
- IV-1 in white: since 0e8ad7f1 the slate of the big board is drawn as faintly as the rest, 2.9:1 (before 5.0:1). Open, mailed to a4s2.
- The haze that I gave the first hour of IV-1 changes no measured contrast; it may as well go.

**Still open:** the cost of the new shaders is not measured on a real graphics card (perf estimates 5 to 10 % more per picture; my own measurement on a busy machine was too noisy to say anything). A rounder coat for the courier waits on branch art-coat: with it I-3 comes to 298,000 of 300,000 triangles.

**25 December, early morning. Colour earlier in Act III.** The judge: III-3 stayed grey-blue until step 28 of 35, III-4 for half of its length. Now every solved step wakes something, at once and to stay, and what is still to be done stays grey in the middle of it (robot, tree).

| Place | Step | What wakes |
|---|---|---|
| III-3 | Taro is heard | the drawing of the robot, blue and red |
| III-3 | the second pair of sounds | Chika, with her lamp; its light goes with her |
| III-3 | the bark in its socket | the wheels and the scrap, rust |
| III-3 | the heap | the snowman, his hat and nose |
| III-3 | the light | the shed in the beam |
| III-3 | the heart | red light around her as she carries it out of the black shed |
| III-4 | each sign that is right again | its stall, with a pool of light in front of it |
| III-4 | Moka is met | his kitchen, and a lantern on every table he can serve |

- The letters of シーン are sawn from ice, no two blocks alike. Before, they hung in the sky like torn paper (design, 03:37).
- Clouds by night are a band of mist with a flake of silver here and there. Before, a pattern of tiles stood behind the willow at fork II.

**The cover in her colours.** `SceneDef.early`: a place whose start() only dresses it until `await ctx.opened` is dressed behind the title already, in the colours she has given it and in the clothes she wears; story, words and silence wait for "Go on". The title keeps its music, also over a silent place.

**II-2.** The spelling board and the near camera together cut her off at the basin (step 14). The three pictures of the pools no longer come nearer. In the rain on the far bank the pool has two pictures of its own, with her under the stone table and the whole moon.
