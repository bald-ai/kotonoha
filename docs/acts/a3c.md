# a3c · One Cat, Flat (a detour in Act III, behind the cable car)

Design: `docs/EXPANSION.md` §5.2. This file has the lines and what was built differently. Code: `src/scenes/a3c*.ts`, places in `a3c.plan.ts`, the counting in `a3c.count.ts` (tested), Japanese in `src/lang/counting.ts` and `lines.ts` (`d3c.*`).

```strings
scene.3-c | One Cat, Flat
d3c.arrive | Everything anybody ever forgot is in here. It has to be counted once a year.
d3c.stamps | He can say it. You can read it. That will have to do.
d3c.flat | The cat does not see what is so special about this.
d3c.long | The front half is here. The back half has not been told yet.
d3c.wings | It sits up there now. It does not come when it is called.
d3c.cup | One cup of cat. It is full.
d3c.small | A small animal. It was one before.
d3c.person | It has no time. Somebody is waiting for it somewhere.
d3c.inside | It was never locked, the cat says. It only looked like it.
d3c.page | A hundred years of umbrellas, boots and trumpets. He is on page one.
d3c.me | You have a tag, too. He did not even look up.
d3c.mouse | The cat looks at you differently now.
d3c.page2 | He turns the page. That has never happened before.
d3c.nofit | None of the six fits. He looks in his pockets. There used to be more of them.
d3c.allpages | Page two is full. He shows it to everybody. Everybody is you.
d3c.bridge | It is warm, and it purrs. You hold out your arms.
d3c.pour | Cats are a liquid. Everybody who has one knows that.
d3c.towel | It comes out folded, like a towel. No handle.
d3c.stuck | Its face is in the window. The rest of it is still upstairs.
d3c.warm | The stove remembers how. Then the lamps do.
d3c.rabbit | Rabbits are counted like birds here. The rabbit has always thought so.
d3c.ears | Longer ears. It hears everything now, and likes none of it.
d3c.late | It has a waistcoat, and it is late.
d3c.staff | It reads the sign to the end. Then it looks at your boots.
d3c.right | That is correct. It does not help them.
d3c.carpet | Flat umbrellas. They make quite a good carpet.
d3c.rain | Every one of them is still full of its last rain.
d3c.hop | There are old stories about umbrellas like that. They hop on one leg.
d3c.home | They knew the way all the time. Somebody only had to let them go.
d3c.empty | Now it is a very big room.
d3c.one | One person. Alone. It is the same word.
d3c.twofirst | Two. He looks round for the other one.
d3c.two | Now it is a different word.
d3c.soup | There is soup. There has been soup the whole time.
d3c.cat | Nobody had lost it. It came by itself.
d3c.next | People forget things all the time. It is a good thing somebody is here.
d3c.p.window | The key hangs inside, on its hook. It can see you, too.
d3c.p.piano | It did not go through the door. It practises outside.
d3c.p.lamp | A lamp for whoever comes last. Tonight that is you.
d3c.p.horse | It is looking at the moon. It has time.
d3c.p.locked | He has tried pulling, pushing and waiting. Waiting went best.
d3c.p.after | After you. He has waited all evening, he can wait one more minute.
d3c.p.cold | The stove is cold. Its handle has gone, and something rattles in the pipe.
d3c.p.warm | It looks at you. It is in a much better mood.
d3c.p.mouth | Too narrow for an arm. Something rattles, a long way down.
d3c.p.tiny | You would fit. But it is dark, it has two bends, and there is only one of you.
d3c.p.mouse | A clockwork mouse. The cat has come all this way for it.
d3c.p.slit | You get one hand through. Everything in there is folded, and wet.
d3c.under | It slides under, and comes back wet. It does not say what is in there.
d3c.smallrabbit | That is right, too. The rabbit had hoped for more.
d3c.p.out | Dark in there. Something rattles, two bends further up.
d3c.p.outwarm | It still smells a little of cat.
d3c.p.shutter | Staff only. It is written there in the voice of a door.
d3c.p.hooks | Hundreds of hooks. For the first time they have an evening off.
d3c.p.rope | A rope ladder, rolled up. Somebody has to let it down from up there.
d3c.p.exit | The way on. There is still something to count in here.
d3c.p.moon0 | A large moon. Tonight nobody is in it.
d3c.p.moon1 | A large moon. Now somebody is in it.
d3c.p.keys | Twenty-three keys. Somewhere there are twenty-three doors.
d3c.p.boat | Nobody has ever asked for the boat.
d3c.p.bike | Somebody walked home.
d3c.p.page1 | Page one. The handwriting is excellent.
d3c.p.page2 | Page two. The handwriting is a little excited.
d3c.p.calendar | Today is the second, it says. It has said so for some time.
d3c.p.valley | Forty houses, far down. In every one somebody is missing something.
d3c.p.flap | Nothing yet. People are still busy forgetting.
d3c.p.beru0 | He could count to a hundred thousand. He cannot feel his fingers.
d3c.p.beru1 | He counts in his sleep, too. Nobody has ever complained.
d3c.p.rabbit | It nods. It is not going to talk about it.
d3c.p.shelf | Dust, with round places in it where things used to stand.
d3c.dr.buttons | Buttons. Every coat on this mountain is missing one.
d3c.dr.spring | A whole spring. Somebody pressed it and forgot it.
d3c.dr.autumn | One autumn, nearly complete.
d3c.dr.tune | A tune. Its end is in another drawer.
d3c.dr.dust | Dust. It is labelled correctly.
d3c.dr.idea | Somebody’s good idea. It still glitters.
d3c.dr.bird | Feathers. No bird. The clerk has written a question mark.
d3c.dr.breath | A breath that somebody held. It is out now.
d3c.mine1 | One has not flown. The rain has washed the name off its tag.
d3c.mine2 | It knew the way, too. It was not far.
d3c.mine3 | It is light enough for this room. So are you.
d3c.sill | The best seat in the house. Nobody had even missed it.
d3c.boat | Somebody has asked for the boat.
d3c.n.gap | Five metres of nothing. Even the cat only looks at it.
d3c.n.flap | One thing at a time. The next one is already pushing.
d3c.newstamp | Somebody has lost a stamp, too.
d3c.window | Far down in the valley a window lights up.
d3c.also | That is right, too. He would like that to stop.
d3c.done | Nobody is missing anything tonight. It is very bright down there.
d3c.out | He counts everybody who goes out. The fox has never been so proud.
d3c.moonrabbit | So that is where it belongs.
goal.3-c.door | Get the cat under the door.
goal.3-c.enter | The door is open. Go in.
goal.3-c.climb | Climb up to the cat.
goal.3-c.over | Make the cat as long as the gap.
goal.3-c.walk | Walk over the cat.
goal.3-c.pour | Get the cat through the pipe.
goal.3-c.up | Make the rabbit carry you up.
goal.3-c.staff | Only staff may open it. Make the cat staff.
goal.3-c.fly | Let the umbrellas fly home.
goal.3-c.aloft | Hold on to the rabbit. Go with them.
goal.3-c.one | Count the man, too.
goal.3-c.two | He is not alone. Change his number.
goal.3-c.cat | Count the cat once more, as what it is.
goal.3-c.toy | Count what comes, or go on through the door.
pic.d3cmoon.a | One, one, one, one, one.
```

## Since 28 December (stage 6)

- **One stamp first.** Beru has only 枚 in his pocket: with it she learns what a stamp does (the ghost shows it once). The other five lie on his desk in the hall.
- One line for every step (`goal.3-c.*`): door, enter, climb, over, walk, pour, up, staff, fly, aloft, one, two, cat, toy.
- Films are half as long and give her hands back when the thing has happened: the lamps climb shelf by shelf while she already walks, the cat sits down on the fox while she is at the counter.
- **The flight has a deed in the middle.** The umbrellas open and fly round the hall; the rabbit comes down to her, and everybody waits: the swarm hangs in the air, beats, and leaves a clearing round her like a wreath (`Umbrellas.room`). She holds on to the rabbit (`aloft`), and all of them go up through the roof with her, the picture too.
- **One empty tag.** Until the stove burns only the seven things and four birds that a clerk has counted long ago have a tag (they are the clues, in colour), and the cat has an empty one. Everything else has none yet and only rocks when it is clicked (`late`, `stir`); with the light the other tags come out, and whoever likes counts the whole house.
- **Where it goes** can be seen: of the twenty tags only the one it is about breathes while she has a stamp in her hand (`wanted` in `a3c.tags.ts`), and over a hollow the print stands there beforehand, pale.
- **Small lines** are only said when the narrator has nothing else to say (`quip`): one step later they would be about something that has gone.

## Built differently from the design

| What | Why |
|---|---|
| The tags are a class of their own (`a3c.tags.ts`), not `g.ring` | what stays is the print, not the leaf; the thing itself is a click target for its tag |
| Twenty things per draw call, every shape in the vertex shader (`a3c.shapes.ts`) | any stamp on any thing, ten shapes, no mesh for any of the four hundred pairs. `test/_a3c-cast.ts` draws each pair on a pose sheet: `node tools/pose.mjs "horse-hon:one;piano-satsu:one" --cast test/_a3c-cast.ts` |
| 足 makes two of it, each in one yellow boot | a pair has to be two |
| 本 pulls what is lying in the middle, and lets grow what is standing | a horse gets long, a penguin gets tall. Pulled sideways a penguin is a smear |
| She has a tag, too | everybody asks what happens |
| 枚 on the umbrellas carries her down two floors, once; the rabbit fetches her | |
| 二 before 人 on Beru: he looks round for the other one, and it is one again | the scene 一人, then 二人 must not be missed |
| Two bowls of soup after 二人 | he "gets the soup" |
| At six things counted on the shelves he turns to page two, at twenty it is full | counting for fun has an answer |
| The stove's dials look at whoever is there | |
| The flight over the roof: three curves, wedges of eight, large in front, small across the moon (`LEGS` in `a3c.umbrellas.ts`) | one swarm was a cloud of flies |
| The reward: one umbrella has not flown (`a3c.mine.ts`) | it is the first thing down the chute; the rain has washed the name off its tag; counted as 本 it is hers, and it carries her into the round window, the boat, up to the hooks and down. Her own name is not on it: that belongs to III-4 |
| Every click has an answer (`a3c.poke.ts`) | stove, pipe, keys, boat, bicycle, ledger, calendar, piano, horse; and each of the 132 drawers can be pulled out, with one of eight things in it |
| No live birds (`ctx.quiet`) | four that do not move are the clue for the rabbit |
