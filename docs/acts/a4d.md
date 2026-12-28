# IV-D · Already Here (the tea house): the lines

**The morning after:** it opens from the cover of the window when the climb is over ("Breakfast is ready"), and it ends at the window again. Not on the road: IV-3 needs three people who have not spoken for years, and here everybody drinks tea together. Design: `docs/EXPANSION.md` §5.3; places and shots: `src/scenes/a4d.plan.ts`; rules: `src/scenes/a4d.rules.ts`. **Spoilers.**
Every word on the wheels and on the flags is made by `src/lang/till.ts` (checked by the language lead). This file has the English only.

**As built since 28 December.** Every deed has its line in the strip (goal.4-d.a to n), and the rule of the two wheels is shown once (`g.show('tail')`). When she sets out for the spring the kettle trots ahead over the stones in the air; her hands are free as soon as it is full, and both walk back while the picture is still over there. At the table there are five wishes instead of seven, and the left wheel carries only what is needed so far (singing, the words from the riddles, what somebody has wished for, what she has tried); after the last wish all twelve verbs are on it.

```strings
scene.4-d | Already Here
d4.arrive | The morning after. Everything is ready for guests. It has been for some time.
d4.shut | It is opening. At this speed you will be old.
d4.open | It has always been open. You were just not here yet.
d4.bald | They have fallen. That was that.
d4.loose | Something rattles in the right wheel. One more has come loose.
d4.loose2 | The last one has come loose, too. There are two of them on it.
d4.rain | They are falling. Nobody has said until when.
d4.again | It has to be shut first, so that somebody can open it.
d4.slip | She fell for the length of one word. The clouds gave her back.
d4.fall | It says that they do not fall. So they don’t.
d4.boil | It does not boil while somebody is looking. It is like that everywhere.
d4.pot | It does not have to boil alone. Now each of them waits for the other to begin.
d4.k.pot | It is quite young. It whistles a little too high.
d4.hot | It has been ready for an hour. Nobody had asked.
d4.inside | It is in there, behind the shutters. One can only hear it.
d4.out | You did not even get tired.
d4.cup | It is good tea. The kettle would like to hear that from more people.
d4.closed | It says no. The shutters agree.
d4.both | With two of you it is a perfectly normal shutter.
d4.pair | Even stones like to do it together.
d4.cold | It would say something, but it has frozen.
d4.pull | It has moved. You will have to believe that.
d4.stay | The table stays where it is. It had no other plans.
d4.ends | One of you at each end. It is suddenly a very light table.
d4.doze | They rest. From here one cannot see the difference.
d4.no | You do not drink. The kettle takes it personally.
d4.wave | He waves back. That does not make him faster.
d4.awake | They are not resting. One can see that.
d4.nap | For five seconds nobody is awake on this mountain.
d4.round | They have come closer. By one seat.
d4.ice | It is ice. The flag has been saying so since summer.
d4.two | Some words only work when there are two of you.
d4.far | Somebody is coming. It is a very long way up.
d4.not | He turns round. Nobody meant it like that.
d4.here | You did not see them come.
d4.rest | They have walked all night.
d4.asleep | They lift their cups in their sleep. It is not the same.
d4.gone | It is over. It was probably very nice.
d4.score | They will go on like this until somebody stops them. Nobody wants to.
d4.on | The way home goes behind the house. The breakfast goes on as well.
d4.tins | One tin for every season. Whoever drinks slowly needs a year for them.
d4.bird | It is about to land. It has been about to land for some time.
d4.hare | It has noticed that there is nothing under it. It tries not to think about that.
d4.k.shut | Nobody opens. The till looks as if it knew something about it.
d4.k.hearth | Cold. The kettle says that this is not its fault.
d4.k.kettle | It bows. Something inside goes clonk.
d4.k.rabbit | Somebody has had a lot of time.
d4.k.cups | They stand on their heads, so that no dust falls in. No tea, either.
d4.k.seat | One place is free. It has been free for quite some time.
d4.k.sleep | He says that he is not asleep. He says it in his sleep.
d4.k.guest | Nobody drinks before everybody drinks.
d4.k.hare | It has been round four times. It is beginning to look at the view.
d4.k.pile | They are up there and do nothing. For stones that is a full day.
d4.k.fall | They all go past. Nobody can walk on something that is just falling.
d4.k.gap | The spring is on the other side. The path has a hole in it, and in the hole there are clouds.
d4.k.far | It is too far to call. There must be a shorter word for it.
d4.k.way | A lamp at every bend. Somebody lights them every evening, in case.
d4.k.echo | The mountain says the same thing, only later.
d4.k.drawer | The drawer is stuck. It has not sold anything for a hundred years.
d4.k.on | The way home goes behind the house. But the kettle looks like somebody who has put out fifteen cups.
d4.k.on2 | You cannot go now. They have only just come.
d4.wish | Somebody at the table has a wish. It is only two pictures long.
d4.w.kachi | The plate was full a moment ago.
d4.w.chika | One can hear very clearly what Chika is not saying.
d4.wishes | That was the whole table. They are starting again from the beginning.
goal.4-d.a | Turn the crank.   # 開けます: by the width of a hand
goal.4-d.b | Turn the right wheel, then the crank.   # 開けました
goal.4-d.c | Make the stones fall.   # おちます
goal.4-d.d | Stop the stones in the air.   # おちません, while they fall
goal.4-d.e | Walk over the stones to the spring.
goal.4-d.f | Make the kettle boil.   # わきました: it does not while she looks
goal.4-d.g | Get the table out into the sun.
goal.4-d.h | Drink some tea.
goal.4-d.i | Drink the next cup together.   # のみましょう
goal.4-d.j | Make the guests come.   # 来ました: nobody arrives while somebody watches
goal.4-d.k | They sleep. Make it that they have slept.   # 休みました
goal.4-d.l | Drink the tea together, all of you.
goal.4-d.m | Read the card and make its wish come true.
goal.4-d.n | Stay as long as you like, or go home.
pic.d4table.a | They had been there for a while.
pic.d4song.a | Nobody remembers who started it.
```

## The way through

| | What she cranks | What she sees | Line |
|---|---|---|---|
| 1 | 開けます, then 開けました | by the width of a hand; then it has always been open, with a nest | `d4.shut` `d4.open` |
| 2 | おちます, then おちません | they fall; they hang, and one can walk on them. Water | `d4.fall` |
| 3 | わきます, then わきました | not while she looks; steam up to the roof | `d4.boil` |
| 4 | はこびました | the table is in the sun | `d4.out` |
| 5 | のみます, then のみましょう | tea for one; a second cup, and nobody | `d4.cup` `d4.two` |
| 6 | 来ます, then 来ました | somebody very far away; nobody; a cup clinks | `d4.far` `d4.here` |
| 7 | 休みました, のみましょう (not のみました) | everybody wakes; fifteen cups | `d4.rest` `d4.gone` |
| 8 | sentences with が | the table is an instrument, and five of them have a wish | `d4.wish` `d4.wishes` |

Wishes, in this order: 石が たたきます · 子が おどります · かちが たべました · チカは 言いません · みんなで うたいましょう. The left wheel carries only the words from the riddles, the ones that have been wished for and the ones she has tried; after the last wish all twelve. All of them come out of `flag()` in `src/lang/till.ts`.
