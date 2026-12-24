# The rest of the mail: a brief

**In one line.** She is a courier. After the end there is a sack with twelve envelopes that nobody could deliver for a hundred years, because nobody could read the addresses. She can. (Idea 8 of `bigger.md`. Nothing here is built. The reactions I count on I know from code and pictures, not from playing.)

**How it goes.** After the credits the fox drags the sack under the window. In the notebook, page *Mail*, twelve envelopes lie on a table: an address in ink, a stamp with a small picture. She picks one and puts it into her bag. The mountain page opens: *where does that belong?* She walks there, and the envelope lies in her hand like a leaf: a click on somebody gives it to him. Wrong: he reads the address aloud, says in his own way that he is not that one, and gives it back. Right: he opens it, the letter is one line, she can read it, and **something happens that could not happen before**. No order, no clock; the sack gets flatter.

## The twelve: every address asks for something else
| # | On the envelope | Where, and what one has to understand | In it, and what happens |
|---|---|---|---|
| 1 | かわの うえの ひとへ | II-1. *Who is on the river?* Nagi. (The easy one, lies on top.) Wrong: the tortoise, she is no person | ふねが すきです。 *I like the boat.* Nagi pulls the hat over her eyes. Then one more round through the lagoon, for nothing, by first daylight, which the lagoon has never had |
| 2 | 木と 人へ | I-3. *Put it together:* 木 and 人 are 休: the guard, leaning on his tree. Wrong: any tree, a leaf falls | お休みです。 *You have the day off.* He gets up, stretches, walks once round his tree, sits down in the same place, in the same way. This is his day off |
| 3 | カメへ | *The writing tells it:* the big one in II-1 is かめ, river writing. カメ is the small one with the lens, III-2 | おおきい かめより。 *From the big one.* It comes along on her arm to the river and climbs up on the big head. Flash. The picture hangs in the notebook |
| 4 | はしの ひとへ | II-2. *One sound, three people:* Kachi on the bridge, the Hand with its chopsticks, and え, who always sits on the very edge | あめ。 One word, and both readings come true at once: it rains, and sweets rain with it. か and え are content for the first time |
| 5 | 月の 人へ | I-2. *The night keeper is there only when it is night:* 月 into the sky first | 火を ありがとう。 From the day keeper, for whom she has lit a fire every morning without knowing him. Then 日 beside the moon: now he can say it himself |
| 6 | 大きい 石へ | IV-2. *There is no big stone here.* 石は 小さい. She has to make the sentence true before anybody can take the letter | もう 大きいね。 *You are big already.* From his mother. The giant holds a letter like a snowflake. Then he shrinks, by himself, and does not mind |
| 7 | 門の 中の 人へ | I-5. *Somebody in the gate:* 人 into 門 is 閃, a flash, and for that second there is somebody | はい。人です。 *Yes. I am a person.* Somebody answered the gate's question by letter, a hundred years ago, because it had no ears. The gate says 人。 and does not ask again until tomorrow |
| 8 | 庭の 人へ | *Two gardens, two gardeners:* Gama in II-4, the stone in IV-1. The stamp shows a persimmon in the snow | 春に 来ます。 From the bear. She hangs 春 on his tree: he comes over the ice with a sprig in his mouth, and two of them who never talk look at a tree |
| 9 | かえるへ | II-1, the moon rock. *They are the word:* it goes only to か, え, る in this order, and they never stand like that. She changes two and two | かえる？ From their mother. *Frog?* and also *are you coming home?* かえる！ they shout, which is both. In the reeds a very small window goes on |
| 10 | ロボットへ | III-4, Karel. *That is what he is, not who he is:* he shakes his head and points at his chest. Six loose lamps lie in the snow: she spells カレル on the envelope | ナマエハ カレル。 From the one who built him, on the evening before. So that is where he has it from. He reads it to every lamp in the town |
| 11 | にわとりへ | II-4. *Where is the cut?* Two hens pull at it. With Gama's knot it is にわ and とり: two halves, one each | ひとつ、 on one half, また ひとつ。 on the other. They lay them side by side. After this evening they sleep on one perch |
| 12 | (nothing at all) | III-4, the brazier. It smells of oranges. *She knows what to do* | **{his name}へ.** The last one is for him, and it is empty. The answer page opens (`a4s4.answer.ts`): she writes, it folds itself, and trots along the sill to whoever sits beside her |

## What exists
`visit()` and the mountain page, all places in their finished state with their toys (day and night in I-2, 閃 in the gate, seasons, stones that obey), speakers with everybody's voice, `sheets`, the ribbon, the turtle's `flash`, the warming of paper in III-4, the answer page, `snaps`.
## What is new
- **`src/game/mail.ts`** (pure, tested): rows `{ id, address, stamp, place, to, wrong }`, which one she carries, which are delivered. Section `mail` in the save. Nothing before `here.done`.
- **One hook in the stage:** `mailAt(ctx)` at the end of `build()` when she carries an envelope that can be tried here: everybody who can be clicked takes it; the place's file `src/scenes/mail/<id>.ts` plays the end. Scenes themselves stay as they are. *Check first, place by place:* who is still there when it is finished. Whoever has gone is brought back by the mail.
- Page *Mail*, the envelope in her hand, the sack.

## First playable step
Number 1 from the sack to the lagoon, then 2 and 5: join, and make the place ready. If these three feel good, the rest is one file each, three to four a day for one builder. 6, 9 and 12 are the ones people will tell others about; 3 and 8 cost most (somebody walks into another place).

## For the language lead
All addresses and lines above. Especially: へ after 人／ひと · お休みです (is "you have the day off" the first reading?) · 閃 as 人 in 門 (already in I-5) · ナマエハ カレル。 in katakana only, as a machine would print it · もう 大きいね from a mother to a son · 木と 人へ as an address, odd but clear?
Lines for the story keeper: `mail.sack` *There is more mail. Nobody could read the addresses.* · `mail.wrong` none: the people say it · `mail.last` *One is left. There is nothing on it.*

## Done when
Twelve can be delivered in any order, also after closing the page with one in the bag · every wrong person has an answer of his own, at least three for each envelope · the fox helps in three steps as everywhere · before the end nobody can find a trace of it · one hour of play for somebody who has just finished, measured with a player and not guessed.
