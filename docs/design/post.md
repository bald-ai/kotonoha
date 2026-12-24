# The post of the next days: a brief

**In one line.** He writes up to three more notes now, and each one lies in her window on the day he chose; on the days between, somebody from the mountain writes. (Idea 5 of `bigger.md`. Nothing here is built.)

**What she sees.** She opens the game on the 26th. In the window on the cover a light is on, and on the sill sits the paper fox with something white in its mouth. She clicks it. It gives it to her, sits down and looks somewhere else. It is his handwriting. When she has read it, it goes into the notebook, page *Post*. Nothing blinks, nothing counts, nobody asks why she was away.

## What exists
`src/ui/gift.ts` (`Gift`, `cleanGift`), the giver's page `giver.ts` with note, drawing pad and "Make the gift", `copy.ts` (writes the gift into the file), `front.ts` (behind the cover after the end: the window `a4s4-home`, before it: the place where she stopped), the fox and the sill, notebook pages, `Strokes` drawn by `drawNote()`, prints of every place (`snaps`).

## What is new
1. **`gift.post`**: up to 3 × `{ day: '2026-12-31', text, drawing }`, cleaned like `note`. On the giver's page under the note, closed at first: **26 December · 31 December · a day you choose**, each with the field and the pad that the note has.
2. **`src/game/post.ts`, pure and tested:** `due(today, post, seen, done)` returns at most **one** thing: first his notes whose day has come (never later than the next time she opens it), then one card of the mountain per calendar day, in their order. A clock that is turned back does nothing. Test address: `#today=2026-12-31`.
3. **The window** when the climb is done. **Before the end** his note must reach her as well, but no fox may bring a letter then (secret): a small folded sheet leans against the title on the cover, with his name on it. No cards before the end. The giver's page says: *She may still be climbing on that day. Please don't write how it ends.*
4. **Page *Post* in the notebook:** all that has come, his first. Cards: in front the print of the place, on the back one or two lines of ink, English on a click.
5. **Her copy may be older than all this: solved on main since 24608f3** (`docs/UI.md` §4b, `src/ui/old.ts`). A newer copy finds her climb and asks; measured in Chrome and WebKit; Firefox only when the new file takes the place and the name of the old one; else the small file `kotonoha-climb.txt`. For the post this means two things: what has been read (`post.seen`) belongs to the climb and travels with it, the notes themselves belong to the copy; and the giver's page has to say, beside the three notes, that a copy she has already does not learn of them by itself: he must give her the new file.

## First playable step
`#climb=done&today=2026-12-26` with one note in the address: light on, fox with a sheet, click, note, notebook. Half an evening. Then the giver's page. Then the cards.

## For the language lead: twelve cards, one a day, only words she knows, everybody in the writing of his people
| From | Japanese | It should say |
|---|---|---|
| Nagi | よるは さむいです。つきが きれいです。はしは… ない！ | The nights are cold. The moon is beautiful. A bridge … there is none! |
| Chika | ドア、ヨシ！ ライト、ヨシ！ アナタ、ヨシ！ | Door, good. Light, good. You, good. |
| the three frogs | あめ！ あめ！ あめ！ | Rain! Sweets! Rain! (they still do not agree) |
| Moka | コーヒー ノミマ | (he fell asleep; a ring from a cup) |
| the gate | 人？ | Somebody? |
| Gama | にわに にわ とりが います。 | There are two birds in the garden. |
| Kachi | ねこと さかなが おちゃを のみます。 | The cat and the fish drink tea. (The new ending.) |
| Beru | ゼロ。ワン。ツー！ | None. One. Two! (passengers, this evening) |
| the gardener | 今は 冬です。春が 来ます。 | It is winter now. Spring is coming. |
| the small stone | 大 | (as large as the card) |
| Karel | チカ。モカ。タロ。{her name}。 | (the lamps he lights in the evening; there is one more now) |
| the tanuki, on 1 January, whatever the order | たあけまたして おめたでとう！ and his face under it | without た: あけまして おめでとう, *Happy New Year* |

UI lines for the story keeper: `gp.post` *Letters for later. She finds one in the window on that day.* · `gp.post.climb` (see 3) · `post.page` *Post*. **The word てがみ stands nowhere before the end.**

## Done when
Three notes with drawings survive the way from his page into her file and onto her sill on the right day (`giftcheck.mjs` with `#today`) · nothing comes twice, nothing is lost when she stays away for a week · an unfinished climb shows the sheet and no fox · a copy without `post` looks exactly as today · a climb taken over from an older copy (`tools/oldclimb.mjs`) gets the notes of the new one, and none of them twice.
