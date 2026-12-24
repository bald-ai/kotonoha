# The fourteen lights: a brief one can start from

Idea and meaning: `docs/EXPANSION.md` §9 (approved, `lamp.last` too). This page: where each light hides, checked against the real places; what the code needs; what the last picture does with them. One builder, all fourteen in one go.
Picture: [`fourteen-lights.jpg`](fourteen-lights.jpg): the magenta ring is the point of the table, projected through the engine's own camera onto real screenshots of today's climb (1280 x 720, `/home/claude/gift/shots1`; III-4 from `/home/claude/art-review`).

## 1. In three sentences
In the prologue fourteen lanterns go out, from the summit down to her. Their flames ran away and hid, one in each of the fourteen places I-1 to III-4. She finds one, it hops onto her hat, rises out of the picture, and its lantern on the mountain has its flame again: on the mountain page, and in the last window, where they light the way down for somebody.

## 2. What a light is
- **Looks:** a small flame, 0.20 to 0.28 m, pale gold (`#ffd98a`, whiter than every lamp of ours), two black dots for eyes that look at the pointer. Halo with `ctx.light`. At 1280 px the core is never under 12 px, its place takes clicks within 44 px or more.
- **How she knows it among other lights** (Acts II and III are full of lamps): it is *where no lamp belongs*, and it breathes: bright, dim, bright, then two seconds dim. Nothing else in the game has this rhythm.
- **Shy:** pointer within 120 px: it ducks (half size), and after 0.6 s it peeps. Touch: the first tap finds it at once.
- **Found:** the small act of the table (1 to 2 s) · it hops onto the crown of her hat, sits there for one second and warms it · then up and out of the picture with a trail of gold (`fx.trail`) · one note. If the mountain can be seen in this place (I-1, I-4, II-1, II-F, III-4), one point of light goes on up there and stays.
- **Note:** `cue('found')` is not used. A phrase of its own: the first line of the letter's melody has to be cut into fourteen notes; a found light plays all notes that are there so far, in their order, with gaps where one is missing.
- **Never** in the way: not `current` for the fox, no goal line, no hint, no count. `priority: -1`, so that every puzzle wins the click.
- The narrator speaks twice in the whole game: `lamp.first`, `lamp.last` (when the fourteenth burns).

## 3. The hiding places
`from` = from which fact on it is there; it stays until found, also when she comes back from the mountain page. Pixels at 1280 x 720 in the shot named. **Lamp** = index in `lampSpots()` (0 = summit, 13 = the one she stood under).

| # | Place | Where it hides | World position, attach to | Shot, pixel | From | What happens | Lamp |
|---|---|---|---|---|---|---|---|
| 1 | I-1 | under the moss of the small stone, on the left side of his head; the moss glows like a lampshade | the small stone's head + (0, 0.05, 0.1); he sits on milestone 三: about [13.4, 1.86, 4.5] | `play`, 904, 488, right beside her when she stands with him | `whole`, and he is on the milestone | He notices her look, lifts his moss with one arm like a hat, looks up at it, lets it out. He had kept it warm | 13 |
| 2 | I-2 | on the dark blue roof, right half: a star that stands *in front of* the roof | [2.96, 7.05, -8.85], fixed | `main`, 733, 235; free dark field between mirror and eave | night is there (`moon` once), not while the sky is `day` only | It has been pretending. Caught, it slides down the roof, *tik tik tik* over the gold tile ends, and drops into her hat | 12 |
| 3 | I-3 | in the crater, on the breath of the sleeping hill: up with the smoke ring, down again | `hill.crater(v)` + (0, 0.1 to 0.9, 0), in time with his breath | `top` (she is on the cliff): about 157, 314. In `hill` only a glow on the rim | `mori` (the hill sleeps, the forest stands) | The hill sneezes in his sleep; a smoke ring comes, and the light sits in it like in a swing | 11 |
| 4 | I-4 | one persimmon on the tree beside the bath house shines from inside | [14.2, 4.15, 1.4], left side of the crown | `walk` with her at the bath house: 1008, 210 | `ploughed` | The persimmon falls (there is a falling one: `a1s4.life.ts` `drop()`), rolls to her boots, opens, and it steps out. *(Not the father's boot: the child hugs that one at the end, and in `glide` she herself stands in front of it.)* | 10 |
| 5 | I-5 | in one of the straw sandals that travellers have hung up at the right, second pair from the left | [19.45, 2.95, -4.7] | `near`, 1235, 488. Free; the hand covers only the first pair | `asked` (evening colours), also by night after the turn | The sandal walks two steps on its string. Somebody had come on foot | 9 |
| 6 | II-1 | under the pier, between the second and third post, a hand above the black water | [-7.6, 0.26, 9.3] | `main`, 266, 544. Keep away from x -6.9: there lies a yellow streak of the moon | the river runs (`kawa` named) | It rows out on a leaf. Everybody looks at the moon; nobody looks under the pier | 8 |
| 7 | II-2 | deep in the big pool, left of the moon's reflection, too deep to reach | surface point [-1.6, -1.7, 0.4], drawn as a glow under water | `moonpool`, 454, 354; also from the far bank | the big pool is awake (`hand`) | A click makes it sink. **It wants to be asked:** spell ひ (either pool). The small fire that rises has eyes. ひ gives "fire" first today (`echo.ts`), so only this first time is ours | 7 |
| 8 | II-3 | in the first frame on the beam over the stage, the one that stays black: the best seat in the house | [-2.24, 6.55, 0.45] | `free`, 381, 215 · `main`, 503, 258. Black in white, colour and dark | `open2` | It applauds first (two sparks), then it comes. If she hangs a card into that frame, it moves up to the ridge of the roof, offended | 6 |
| 9 | II-4 | one egg in the second nest glows from inside | the egg in front of the brown hen: [7.75, 0.88, -1.95] | `nests`, 849, 487 · from the water `out`, 316, 440 | the hens have laid (`sung`) | The hen sits down on it. She looks at her, stands up again, and it is out of its shell with half of it on its head | 5 |
| 10 | II-F | in the fire bucket on the raft ("in case it goes wrong"), on the ladle: the last place where one would look for a flame | [-0.8, 0.84, -3.65] | `tube`, 865, 474 | from the first moment; she can still walk to the raft after the show | It holds on to the ladle with both arms, dry. *Tsss* at the tip of its foot | 4 |
| 11 | III-1 | one block of frozen soup in the heap beside Beru's hut is lit from inside | a block of the bottom row at the front: [12.78, 6.14, -1.2] | `east`, 463, 553. Before the thaw Chika and Beru stand in front of it, so: | `round2` (he is thawed) | Beru taps the block with his wheel hammer, *ting*, listens, *ting*: it falls into two halves. Somebody had ordered soup once and stayed | 3 |
| 12 | III-2 | in the lens on the back of the turtle カメ | joint `lens` of `kame`, about [-16.7, 0.6, 1.65] in front of the camera shop | `lower`, about 313, 479 (projected only, no picture of it exists: please look) | `kame` | She already poses for a photo when clicked (`photo()`): this time the flash does not go out | 2 |
| 13 | III-3 | behind the white dial of the clock without hands, left in the yard, beside the barrel | centre of the dial (`a3s3.yard.ts`: `at(-15.6, -6.6)` + (-0.75, 1.35, 0.75)), a little in front of it | `walk` at the barrel: about 338, 369. The dial is 80 px wide and free | from the first moment | The dial becomes a small moon, the clock strikes one, a door opens in the 12: a cuckoo made of light. When Karel can see: he lifts his cap to it | 1 |
| 14 | III-4 | under the hat of the snowman at the table on the right. That is why he drips | hat of `cast.snowman`, about [8.35, 1.55, 4.25] | `walk`, 1150, 560 · in white it stands free, left of the toilet hut | from the first moment, best after his ice | He lifts his hat, very relieved. The hat had been much too warm | 0 |

**Must hold.** The marks at the lower left (book and bag: x < 175, y > 600) cover none of them. Nothing walks in front for longer than a moment. Each is seen in a picture she is in anyway, without a camera move.
**Order.** The way goes up: I-1 is the lowest lamp, III-4 the star on the summit.
**The long ways round** hide one more each, beside the path (their designs name the spot: a1d under the lid of the hill's eye, a2d the smallest tanuki, a2e in the girl's pocket, a3c in a drawer, a3d on the wall of the tunnel). They do not count to the fourteen; on the mountain page they are a second lamp beside the lamp of that place, in the window a spark in the wood.

## 4. Old climbs
Whoever has passed a place finds its light when she goes back from the mountain page. The flames are there in every climb, also after the end. A light that hides where a puzzle has not been solved yet simply is not there yet.

## 5. On the mountain page
A place she has been to has a white paper lantern. With its flame: gold, and it breathes. That is the whole information. From `see` in III-3 on a very small Karel stands beside the lowest white one and lifts his pole.

## 6. The last picture
**What is there today stays:** every lamp on the way burns, small and steady, as in `a4s4.far.ts`. (STORY: "the mountain with every lamp lit". Nobody who found nothing may see a darker ending.) A lamp that has its flame back is a third bigger, golden, breathes, and has a halo.
**The one who comes.** After `end.2` ("The other one is mine.") and the breath behind it, with the first line of the credits: at the summit one more light. It moves. It goes down the path, from lamp to lamp (straight pieces between `far.lamps[i]` and `[i + 1]`, a small swing as of a lantern in a hand).
- Between two lamps with their flame: 3 s, a steady walk. To or from one without: 6 s, and in front of it a stop of 2 s, as if somebody held up his own light and looked for the way.
- The credits light the lamps upwards one after another; he comes down. They meet half way.
- He arrives in any case: down at the last house, lamp 13. **Lamp 13 is not in the window yet** (`lampSpots().slice(0, 13)`): it is the one she stood under in the first minute, so it belongs outside this very window, at the lower right. It must be added; it is the light of I-1.
- Then, only if the credits are over: steps in the snow, coming nearer, three seconds. A soft `knock`. The fox lifts one ear without opening its eyes. The second cup steams. **Nothing else, no line, no door.** From then on the picture is the quiet screen of today.
- With all fourteen he does not stop once, and in the music of the credits somebody whistles the letter's melody along.
- `Less movement`: no swing; a click makes him walk on faster, never skip.
*(The knock is new. Whoever keeps the story has to say yes; without it the light simply stays at the last house.)*

## 7. Code
| Where | What |
|---|---|
| `src/game/stage.ts` | `g.flame({ at: Where, when: () => boolean, near?: Shot names, act: (q) => Promise<void> })`: one interactable, one fx quad (flame, eyes) in the magic's draw call, one `ctx.light` with a channel of its own. Flag `flame.<scene>` (store, not `g.mark`, so that "walk up again" clears them with the climb) |
| `src/game/flames.ts` | list of the 14 with lamp index; `lit(): boolean[]`; the phrase; the hat hop. Pure part tested: every place I-1 to III-4 has exactly one, lamp numbers 0 to 13 once each |
| the 14 places | one call each, in the file that owns the thing (`a1s1.flow`, `a1s2.sky`, `a1s3.fx`, `a1s4.life`, `a1s5-dress`, `a2s1.stuff`, `a2s2.play`, `a2s3.story`, `a2s4.play`, `a2f.things`, `a3s1.moon`, `a3s2.gate`, `a3s3.yard`, `a3s4.hub`): 5 to 25 lines |
| `src/ui/mountain.ts` | white or gold lantern, small Karel |
| `a4s4.far.ts`, `a4s4-home.ts` | lamp 13; size and breath of lamps with a flame; `Walker` (one more light on the path) |
| lines | `lamp.first`, `lamp.last` into `docs/acts/fork.md` |

Costs: one light and one quad per place; nothing per frame while it is outside the picture.
**Clicks that already exist on the same thing** (hill, hens, turtle, small stone, snowman's place): the first click after the light is there belongs to the light, then the old answer comes back.

## 8. Done when
- `node tools/photo.mjs <place> --cam <shot>` for all fourteen: a stranger who is told "one light too many" finds it in ten seconds; at 240 px it is still a point.
- A step `flame <place>` for the bot, and `test/play/flames.txt`: walks all fourteen with `visit`.
- `dry --all` without a single flame and `dry --all --flames` with all of them: both reach the window, and the walker arrives in both.
- `--reload` after finding: it does not come back.
- Nobody of the players in the blindfold test calls it a task.
