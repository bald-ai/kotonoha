# Answers: what a thing says when it is not its turn

Owner: answers. Every click gets an answer (docs/playtests: three strangers understood the puzzles and lost their minutes to clicks that gave nothing back).
How it works: the comment at the top of `src/game/asleep.ts`. Which thing says what: `src/game/answers.ts`. Where the game is still silent: `node tools/silent.mjs a2d`.

**Rules for a line.** It says why, or it is funny, best of all both. Four to twelve words. It never says what to do, never names a meaning she has not found yet, never blames her.
A gesture is better than a line. Whoever clicks the same thing again hears something else, and then nothing but the thing itself.

```strings
not.box1 | It is shut. It looks pleased about it.   # the workshop
not.box2 | Still shut.
not.again1 | It is not broken. It is just not its turn.   # the third click on something that has nothing to say, anywhere
not.again2 | The fox has looked at it, too. It has no idea, either.
not.again3 | Once more. It is very consistent.
not.full1 | You have two hands. Both of them are busy.   # something she would need a hand for, with something large in her arms
not.full2 | One thing at a time.
not.full3 | You try it with your elbow. It is not the same.
not.p.window | Somebody is in there. They have lost their words, too.   # prologue, after the storm
not.p.door | A door. It has forgotten its name. It still knows how to be shut.
not.1-1.gate1 | The gate is open. What lies in front of it is not.   # I-1, the red gate, before there is a way across
not.1-1.gate2 | It has stood there for a thousand years. It is not going anywhere.
not.1-1.river | Cold, wet, and exactly where the path should be.   # I-1, the river, before it has its name
not.1-1.mile | It knows exactly one thing. It is not telling strangers.   # I-1, a milestone, before she has met the small stone
not.1-1.pine | An old pine. It lets the stones speak first.
not.1-2.door | Two doors, two rings. It is too heavy for one.   # I-2, the wall around the door, until it is open
not.1-2.basin | The basin is full. The sky has moved in.   # I-2, when the two have met
not.1-2.lamp | It is lit. It has no further wishes.
not.1-2.cup | Somebody left this for somebody. Not for you.
not.1-2.fire | It is warm, and it was meant for someone else. You may stand next to it.
not.1-3.cedar | It stands behind the guard. He is not tired, and he is not moving.   # I-3, while he keeps the way
not.1-3.hill | The small hill smokes. The guard says it always does that.
not.1-3.echo | Somebody has written something up there. From here it is only grey.
not.1-3.up | Up there it goes on. Down here it does not.
not.1-4.plough | It has done enough for one day. So have you.   # I-4, after the furrows
not.1-4.look | You know what one sees from here.   # a looking stone whose view is no riddle any more
not.1-5.bar | It holds the gate shut. Or the gate holds it up. Nobody remembers.   # I-5, before the gate is awake
not.2-1.crank1 | It turns the anchor. The boat has not asked for it yet.   # II-1, the lever, before the river has its name
not.2-1.crank2 | The anchor is up. It likes the view.
not.2-1.posts | Two posts in the water. She would rather you did not ask.   # the bridge that is not there
not.2-1.isle | An island. It is very quiet, even for an island.
not.2-1.logs | Four logs, side by side. They are in no hurry.   # they are crocodiles; she does not know yet
not.2-1.board1 | It says how it sounds. Somebody would have to say it first.   # a board with a word nobody has said yet
not.2-1.board2 | Round signs. They look as if they had been left out in the rain.
not.2-1.up | The river comes from up there. It cannot take you along yet.
not.2-1.down | Everything goes down there sooner or later. You are going up.
not.2-3.hook | An empty hook. It takes words, not fingers.   # II-3
not.2-3.frogs | Three empty hooks, and three frogs below them. Somebody has counted.   # in the dark, when the hooks glow and wait for the frogs
not.2-3.shape | This word has another shape. It would fall down at once.
not.2-3.stays | This one belongs to the play. It has a contract.
not.2-3.road | The road is on the right. The play is not over yet.
not.2-4.gap1 | A very long ribbon. Somebody must have a lot to say.   # II-4, the ribbon, while they are still at the sign
not.2-4.gap2 | There is air in it now. He would like to keep it.
not.2-4.hen | Somebody lives here. Nobody has called them by their name yet.   # the hen house and the nests
not.2-4.way | There is no way across yet. He is still saying it.
not.2-4.garden | First the sign. Then the gate. Then the garden.
not.2-f.tube | The tube is empty. It would only cough.   # II-F, the big firework, before there is a word in it
not.2-f.bucket | A bucket of water, next to the fireworks. Somebody has thought about this.
not.3-1.dull | All of this works. The one it rings for is asleep.   # III-1, the switches, while the conductor sleeps
not.3-1.smoke | There is a thin thread of smoke over her cap. Somebody should look into that.
not.3-2.switch | It has been pulled. It would like to stay that way.   # III-2, a big switch, when its street is lit
not.3-2.switch2 | This one is for the upper street. Up there nobody is awake yet.
not.3-2.parcel0 | These are for the upper street. The lower one comes first.
not.3-2.parcel | It has arrived. That is all a parcel ever wanted.
not.3-3.crank | A crank without a handle. It has seen better days.   # III-3
not.3-3.lift | There is a heap of snow in front of it. It will not climb over that.
not.3-3.foot | The foot is frozen to the ground. So is everything above it.
not.3-3.sock | That is not where a heart goes.   # she carries the heart to a socket for noises
not.3-3.tea1 | The tea was ready a hundred years ago.   # the kettle on the sledge
not.3-3.tea2 | It burns. He took it for a lamp. It does not mind.
not.3-3.drawers | Drawers, high up, in the dark. There is no ladder.   # seen from below
not.3-3.down | Not from up here. The lift goes down, too.
not.3-3.dark | It is too dark up here to see what is written on it.   # beside them, without the light
not.3-3.empty | The drawer is empty. It is very quiet in there now.
not.3-3.karel | He looks down at you. From up there it takes a moment.
not.3-4.dark1 | It is dark. Nobody sells anything in the dark.   # III-4, before the arch is lit
not.3-4.dark2 | You feel your way along it. It is cold, and it is closed.
not.3-4.fire | A fire in a basket. It is glad about everybody who stands next to it.
not.3-4.tree1 | The tallest tree in town. It is still dark.
not.3-4.tree2 | Every lamp on it says something. Nobody has ever read all of them.
not.3-4.table | They have what they wanted. They are busy now.
not.3-4.moka | Everybody has something hot. Moka wipes the counter for the second time.
not.3-4.socket | One lamp is missing here. The machine has been waiting for it all evening.
not.3-4.lamp | It is screwed in tightly. It says one sound, and it is happy with that.
not.3-4.slip | Somebody has hung up words to dry.
not.3-4.stall | It says what it sells. That was all it needed.
not.3-4.stones | The sign is whole. These are left over.
not.4-1.screen | The screen stays shut. The garden is not finished.   # IV-1, the way out on the ledge
not.4-1.board | The slate is empty. It is thinking.
not.4-1.vines | Bare strings. In another season they might be more than that.
not.4-1.bed | There is something in there already. It is thinking about the weather.
not.4-2.on | The path goes on from here, as soon as there is one.   # IV-2, the edge of the summit
not.4-2.far | That stone stands on the other side of the river. You do not.   # a stone on the bank she cannot get to now
not.4-3.back | Three backs. Nobody up here has noticed you yet.   # IV-3, before they turn round
not.4-3.rack1 | The stand holds up whatever you put into it. So far that is air.   # the stand for words, with empty hands
not.4-3.rack2 | Still air.
not.4-3.fit | It does not fit in there. You have turned it round twice.
not.4-3.rests | The stand has said its word. It is resting now.   # between the first word and the last ones
not.4-3.say | This one stays where it is. It has something to say.   # the stone 言, which cannot be taken
not.4-3.fixed | It has done its part. It stands well where it is.
not.4-3.cup1 | Four cups. Nobody says for whom.
not.4-3.cup2 | Empty. It was good tea.
not.4-3.kettle1 | The kettle is cold. It has been cold for years.
not.4-3.kettle2 | It takes its time. Everybody up here does.
not.4-3.tin1 | Somebody else's tin. One does not simply open it.
not.4-3.tin2 | The tin is open. What was in it is out.
not.4-3.mum1 | An old lady. She sits very still, and very politely.
not.4-3.mum2 | She has been carried enough for one evening.
not.4-3.icicle1 | It hangs there like something that has not been said yet.
not.4-3.icicle2 | It has given what it had.
not.4-3.hollow | A hollow in the snow. Something heavy stood here once.
not.4-3.spring | A hot spring. You have your coat on, and no towel.
not.4-3.sack | A sack. It rustles when nobody looks.
```
