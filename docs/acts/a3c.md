# a3c · One Cat, Flat (a detour in Act III, behind the cable car)

Design: `docs/EXPANSION.md` §5.2. This file has the lines and what was built differently. Code: `src/scenes/a3c*.ts`, places in `a3c.plan.ts`, the counting in `a3c.count.ts` (tested), Japanese in `src/lang/counting.ts` and `lines.ts` (`d3c.*`).

```strings
scene.3-c | One Cat, Flat
d3c.arrive | Everything anybody ever forgot is in here. It has to be counted once a year.
d3c.stamps | He can say them. You can read them. That will have to do.
d3c.flat | The cat does not see what is so special about this.
d3c.long | The front half is here. The back half has not been told yet.
d3c.wings | It sits up there now. It does not come when it is called.
d3c.cup | One cup of cat. It is full.
d3c.small | A small animal. It was one before.
d3c.person | It has no time. Somebody is waiting for it somewhere.
d3c.inside | It has been open since you knocked. The cat says so, anyway.
d3c.page | A hundred years of umbrellas, boots and trumpets. He is on page one.
d3c.me | You have a tag, too. He did not even look up.
d3c.mouse | The cat looks at you differently now.
d3c.page2 | He turns the page. That has never happened before.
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
d3c.newstamp | Somebody has lost a stamp, too.
d3c.window | Far down in the valley a window lights up.
d3c.also | That is right, too. He would like that to stop.
d3c.done | Nobody is missing anything tonight. It is very bright down there.
d3c.moonrabbit | So that is where it belongs.
goal.3-c.a | The key is inside. So is everything else. Get in.
goal.3-c.b | The stove has lost its handle. The way to it begins on the other side.
goal.3-c.c | The handle is in the pipe. Something has to go through and bring it out.
goal.3-c.d | There is a cupboard under the roof. Find somebody who can get up there.
goal.3-c.e | Only staff may open it. Find some.
goal.3-c.f | Hundreds of umbrellas. Count them so that they can go home.
goal.3-c.g | Everything has been counted. Almost everybody, too.
goal.3-c.h | The chute has something for you. Or go on: the door is open.
pic.d3cmoon.a | One, one, one, one, one.
```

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
