# HINTS: what the fox says, two lines for every puzzle

Owner: voice (stage 6). The player clicks the fox, or presses H. Nobody hears it unasked.
- **`hint1.<place>.<puzzle>`** the first answer: WHERE to look and WHAT it is about. It must help by itself: many ask only once.
- **`hint2.<place>.<puzzle>`** the second: HOW. It may name the sign. After that the fox offers to do it.
- A puzzle that asks for one thing after the other can have one line for each: `hint1.a1d.brook.black-line` = the puzzle, then the name of the thing the fox is looking at (`look().thing`). Tried first; without it the line of the puzzle; without that the patterns `hint.tag`, `hint.ring`, `hint.leaf`, `hint.stone`, `hint.start`.
- The ids: every run of characters that are not letters or digits becomes one `-`, none at the ends (`ring:guard` → `ring-guard`, `leaf:口` → `leaf`, `ha-shi with a sign` → `ha-shi-with-a-sign`).
- The words are those of the rules (`docs/acts/rules.md`): leaf, sign, put, ring, round stone, sound, light, lamp, click. At most two short sentences. The help comes first; a dry remark may follow, never instead of it.
- Nothing about who the fox is (docs/STORY.md §1.4). Before IV-4 the word "letter" does not appear.

## Act I

```strings
hint1.a1s1.leaf.leaf-on-the-flat-stone | A leaf lies on the flat stone. It has a sign on it.
hint2.a1s1.leaf.leaf-on-the-flat-stone | Click the leaf.
hint1.a1s1.leaf.leaf-at-the-end-of-the-bridge | The bridge stops in the middle of the air. At the end of it lies the next leaf.
hint2.a1s1.leaf.leaf-at-the-end-of-the-bridge | Click the leaf. You walk there by yourself.
hint1.a1s1.leaf.beetle | The next leaf is walking. Somebody very small is under it.
hint2.a1s1.leaf.beetle | Click the leaf. The beetle does not mind.
hint1.a1s1.leaf.back-of-your-coat | The last leaf is stuck to your back. Everybody has seen it except you.
hint2.a1s1.leaf.back-of-your-coat | Click the leaf on your back.
hint1.a1s1.look-A | Stand on the flat stone again. From there you see the sign over the mountain.
hint2.a1s1.look-A | Click the flat stone. Three peaks, three lines.
hint1.a1s1.set-mountain | The sign over the mountain has three peaks. So has the mountain. So has your leaf.
hint2.a1s1.set-mountain | Drag the leaf 山 to the golden place on the mountain, or just click there.
hint1.a1s1.look-B | Stand on the round stone on the bridge. From there the waterfall is a sign.
hint2.a1s1.look-B | Click the round stone. Two falls, and somebody small where the third one should be.
hint1.a1s1.set-river | The sign over the waterfall has three lines. So has your leaf.
hint2.a1s1.set-river | Put 川 on the waterfall.
hint1.a1s1.look-C | Stand on the round stone. From there the dead wood is a sign.
hint2.a1s1.look-C | Click the round stone and look at the four pieces of wood.
hint1.a1s1.line | Four pieces of dead wood. From one spot only they are a sign.
hint2.a1s1.line | Move the pointer slowly to the left and to the right until the pieces meet.
hint1.a1s1.set-tree | The dead wood stands there like the sign on your leaf.
hint2.a1s1.set-tree | Put 木 on the dead tree.
hint1.a1s1.set-me | One leaf is left. Everything here has its colour, only you are still white.
hint2.a1s1.set-me | Put 人 on yourself. It has two legs, like you.

hint1.a1s2.leaf.ring-of-stones-on-the-sand | A leaf lies on the sand, in the middle of the ring of stones.
hint2.a1s2.leaf.ring-of-stones-on-the-sand | Click the leaf. It is 日, the sun.
hint1.a1s2.ring-sky | There is a golden place in the sky. It is as large as a sun.
hint2.a1s2.ring-sky | 日 is the sun, 月 is the moon. Put the one you want into the sky.
hint1.a1s2.leaf.warm-place-under-the-little-roof | The cat has left its warm place under the little roof. Something is lying there.
hint2.a1s2.leaf.warm-place-under-the-little-roof | Click the leaf under the little roof.
hint1.a1s2.leaf.big-sign-on-the-sand | The shadows of the stones have written a sign on the sand. You can take it.
hint2.a1s2.leaf.big-sign-on-the-sand | Click the sign on the sand. It comes off like a page.
hint1.a1s2.set-step | Four things stand on the step: two sleepers, a cup and a bowl. Each of them wants its leaf.
hint2.a1s2.set-step | Water in the cup, fire in the bowl. And who gets up with the sun, and who with the moon?
hint1.a1s2.set-step.cup-on-the-step | Look into the cup on the step. What is in it?
hint2.a1s2.set-step.cup-on-the-step | Put 水 on the cup. It is water.
hint1.a1s2.set-step.bowl-on-the-step | Look at the bowl on the step. It is warm there.
hint2.a1s2.set-step.bowl-on-the-step | Put 火 on the bowl. It is a fire.
hint1.a1s2.set-step.round-one | Think of the round one: it gets up when the sun rises.
hint2.a1s2.set-step.round-one | Put 日 on it. You can use a leaf as often as you like.
hint1.a1s2.set-step.thin-one | Think of the thin one: it gets up when the moon rises.
hint2.a1s2.set-step.thin-one | Put 月 on it. You can use a leaf as often as you like.
hint1.a1s2.door | One of them pushes, and the door does not move. The other one is asleep.
hint2.a1s2.door | Change the sky. 日 wakes the round one, 月 the thin one.
hint1.a1s2.ring-both | Two golden places in the sky, and two who are never awake together.
hint2.a1s2.ring-both | Put 日 into the one and 月 into the other. Side by side they are 明, bright.

hint1.a1s3.ring-guard | The guard is falling asleep on his feet. In the ring of stones beside him is a golden place, and nothing else.
hint2.a1s3.ring-guard | Look at the bench: a person leaning on a tree. He has no tree.
hint1.a1s3.set-hill | The small hill smokes. Its word has two signs: what comes out of it, and what it is.
hint2.a1s3.set-hill | First fire, then mountain. The other way round, the grass burns.
hint1.a1s3.ring-hill | The volcano is awake and in a bad mood. Which leaf has made somebody sleep today?
hint2.a1s3.ring-hill | Put 休 on the golden place on its rope. It worked on the guard.
hint1.a1s3.ring-r1 | The way on is up there, too high to climb. The golden places want trees.
hint2.a1s3.ring-r1 | Put 木 into a ring of stones. Then into a second one, then into a third. The stones count along.
hint1.a1s3.ring-r2 | The way on is up there, too high to climb. The golden places want trees.
hint2.a1s3.ring-r2 | Put 木 into a ring of stones. Then into a second one, then into a third. The stones count along.
hint1.a1s3.ring-r3 | The way on is up there, too high to climb. The golden places want trees.
hint2.a1s3.ring-r3 | Put 木 into a ring of stones. Then into a second one, then into a third. The stones count along.
hint1.a1s3.ring-crown | One tree stands. Beside its sign there is a golden place: room for another one.
hint2.a1s3.ring-crown | Put 木 beside 木. And then once more.
hint1.a1s3.onward | The way goes over the treetops, to the two lanterns on the cliff.
hint2.a1s3.onward | Click the lanterns. The leaves hold. The fox has tried it.

hint1.a1s4.fist | A man is stuck in the mud. He holds something in his fist.
hint2.a1s4.fist | Click the man in the field. He opens his hand for you.
hint1.a1s4.leaf.leaf-in-his-hand | The man in the mud holds out a leaf to you. It is not his own.
hint2.a1s4.leaf.leaf-in-his-hand | Click the leaf. It is 女: a woman.
hint1.a1s4.leaf.leaf-between-her-teeth | The woman has no hand free, so she holds a leaf between her teeth.
hint2.a1s4.leaf.leaf-between-her-teeth | Click the leaf. It is 子: a child.
hint1.a1s4.look-father | Stand on the round stone in the mud. From there you see what he is looking at.
hint2.a1s4.look-father | He is looking up at the wall. Somebody stands there with her arms spread wide: 女.
hint1.a1s4.look-mother | Stand on the round stone at the wall. From there you see whom she is looking for.
hint2.a1s4.look-mother | Far down somebody small holds out both arms: 子.
hint1.a1s4.look-child | Stand on the round stone beside the child. It is looking up at the kite.
hint2.a1s4.look-child | From the kite the whole valley is one sign: a field above, a thick rope below.
hint1.a1s4.heavy | The plough stands beside the field. Click it, and see how far you get.
hint2.a1s4.heavy | Pull the plough. It will not move. That is what you have to find out.
hint1.a1s4.lift | You are not strong enough for the plough. But somebody here holds up a whole wall.
hint2.a1s4.lift | Click the orange stone in the wall. She shows you how it is done.
hint1.a1s4.leaf.leaf-beside-the-wall | She holds the wall with her hands now. The leaf she had lies beside it.
hint2.a1s4.leaf.leaf-beside-the-wall | Click the leaf. It is 力: strength.
hint1.a1s4.ring-scarf | You need strength. A leaf can be put on you, too.
hint2.a1s4.ring-scarf | Put 力 on yourself. It looks like an arm.
hint1.a1s4.plough | You are strong now. The plough is still waiting beside the field.
hint2.a1s4.plough | Click the plough. Then draw the two lines that the field lacks: 田.
hint1.a1s4.man | Look at the kite: his sign is two signs, one above the other.
hint2.a1s4.man | A field above, strength below. Put 力 on 田.
hint1.a1s4.set-family | Three people, three leaves. Each of them was holding the leaf of somebody else.
hint2.a1s4.set-family | Arms spread wide: 女. A big head and open arms: 子. Field and strength: 男.
hint1.a1s4.set-family.empty-place-at-the-wall | You hold a leaf for one of the three. Somebody holds a wall with both arms, and beside her hangs a golden place.
hint2.a1s4.set-family.empty-place-at-the-wall | Put 女 on the golden place at the wall.
hint1.a1s4.set-family.empty-place-at-the-child | You hold a leaf for one of the three. The smallest of them has a golden place beside it.
hint2.a1s4.set-family.empty-place-at-the-child | Put 子 on the golden place beside the child.
hint1.a1s4.set-family.empty-place-in-the-field | Your leaf has two parts: a field above, strength below. Who works in a field with all his strength?
hint2.a1s4.set-family.empty-place-in-the-field | Put 男 on the golden place beside the man.
hint1.a1s4.stone | He holds the wall now. One stone in it shakes and drips.
hint2.a1s4.stone | Click the loose stone beside the man. It is wet behind it.
hint1.a1s4.ring-gap | Mother and child cannot reach each other. Two of your leaves can.
hint2.a1s4.ring-gap | Put 女 and 子 side by side. The child has been saying that word all day.
hint1.a1s4.on | The road goes on up there, behind the wall, where the lamp is lit.
hint2.a1s4.on | Go up the stairs and past the man. He breathes in for you.

hint1.a1s5.leaf.shouting-stone | The stone on the left is shouting. There is a leaf in its mouth.
hint2.a1s5.leaf.shouting-stone | Click the leaf in its mouth. Then put it into the ring on the gate.
hint1.a1s5.leaf.stone-with-the-big-ears | The stone on the right has a leaf behind its ear.
hint2.a1s5.leaf.stone-with-the-big-ears | Click the leaf behind its ear. Then put it into the ring on the gate.
hint1.a1s5.leaf.tall-stones-with-five-ends | The big stone hand on the left is holding a leaf.
hint2.a1s5.leaf.tall-stones-with-five-ends | Click the leaf in the hand. Then put it into the ring on the gate.
hint1.a1s5.knock | The gate is asleep. What does one do at a closed gate?
hint2.a1s5.knock | Click the gate. Couriers knock.
hint1.a1s5.ask | There is a ring on the gate, where its mouth should be. And you have a mouth in your bag.
hint2.a1s5.ask | Put 口 into the ring on the gate. It means mouth.
hint1.a1s5.hear | It asks and asks, and cannot hear the answer. The ring on the gate needs the thing you hear with.
hint2.a1s5.hear | Put 耳, the ear, into the ring on the gate itself.
hint1.a1s5.who | It has asked: 人？ Now it can hear you. Your answer goes to the golden place under the gate.
hint2.a1s5.who | Who is standing there? A person. Put 人 on the golden place.
hint1.a1s5.light | It hears water behind it. Look at the thin line of light between its doors.
hint2.a1s5.light | Put 日 into the ring. A gate with light in it has a gap.
hint1.a1s5.peep | Its doors stand open by a finger. One can look through.
hint2.a1s5.peep | Click the gap, then move a little to the left and right. You will see three lines.
hint1.a1s5.hear2 | You have seen what is behind it. But at the moment it has no ears.
hint2.a1s5.hear2 | Put 耳 back into the ring. Then you can tell it.
hint1.a1s5.what | It asks: 水？ You have seen three lines behind it. Which leaf has three lines?
hint2.a1s5.what | Put 川 on the golden place under the gate. It is a river.
hint1.a1s5.open | A heavy bar holds the gate shut. The ring on the gate needs the thing you lift with.
hint2.a1s5.open | Put 手, the hand, into the ring on the gate.
hint1.a1s5.through | The gate has turned round. The way goes right through the middle.
hint2.a1s5.through | Walk through the gate. The fox has felt the rain and gets into your bag.

hint1.a1d.brook | The sign at the brook is one line, 一. The small stone holds another one.
hint2.a1d.brook | Take his line and put it under 一. Then look at the brook.
hint1.a1d.stairs | The stairs are one step short. So is their sign.
hint2.a1d.stairs | Take the line out of the first sign and put it under 二.
hint1.a1d.crow | The crow has something round and black in its beak. Change the sign under the big wheel.
hint2.a1d.crow | Put the line upright into 日. That is a field, 田, and crows like fields.
hint1.a1d.big | The sign at the big rocks is 大, big. It has room for your dot.
hint2.a1d.big | Put the dot at the shoulder, on the right: 犬. It is a dog then.
hint1.a1d.throw | The big sign on the hill lacks its middle line. You have a line, and a dog.
hint2.a1d.throw | Take the line and click the sign on the hill.
hint1.a1d.stay | It brings everything back, because it is a dog. What makes it a dog?
hint2.a1d.stay | Throw the line again. While the dog stands there, take the dot out of its sign.
hint1.a1d.ear | The hill has the same sign now as the rocks had. And you still have a dot.
hint2.a1d.ear | Click the small dark place at its shoulder. Then make some room.
hint1.a1d.brook.black-line | The small stone holds a thick black line on his knees. You may take it.
hint2.a1d.brook.black-line | Click the black line. It is yours for a while.
hint1.a1d.brook.long-hollow-under-the-line | The sign beside him is one line. Under it there is room for yours.
hint2.a1d.brook.long-hollow-under-the-line | Click the gap under 一. One line and one line is two. Then look at the brook.
hint1.a1d.brook.second-stone-in-the-brook | There are two stones in the brook now, as many as the sign says.
hint2.a1d.brook.second-stone-in-the-brook | Click the other side. The stones hold.
hint1.a1d.stairs.black-line | The stairs are one step short. You need the black line again.
hint2.a1d.stairs.black-line | Take the line out of the first sign. You are across, you do not need the stones any more.
hint1.a1d.stairs.long-hollow-under-the-two-lines | The sign at the stairs says two: 二. The stairs need three steps.
hint2.a1d.stairs.long-hollow-under-the-two-lines | Click the gap under 二. Two lines and one line is three.
hint1.a1d.stairs.third-step | There are three steps now. That is enough.
hint2.a1d.stairs.third-step | Click the top of the stairs.
hint1.a1d.crow.black-line | The crow has something round and black in its beak. With your line you can make it curious.
hint2.a1d.crow.black-line | Take the line with you: out of the last sign. The step goes, too.
hint1.a1d.crow.standing-hollow-in-the-sign-under-the-sun | Under the big wheel stands the sign 日. One line more, and it is something else.
hint2.a1d.crow.standing-hollow-in-the-sign-under-the-sun | Upright it makes a field, 田. Crows like fields.
hint1.a1d.crow.crow | The crow has seen the field. Give it a moment.
hint2.a1d.crow.crow | Wait. It has to put down what it holds before it can eat.
hint1.a1d.crow.round-black-thing | The crow has put its dot down. Nobody is looking.
hint2.a1d.crow.round-black-thing | Click the black dot.
hint1.a1d.big.round-black-thing | The big rocks want your dot. It is lying over there.
hint2.a1d.big.round-black-thing | Click the black dot and take it with you.
hint1.a1d.big.round-hollow-at-the-shoulder | The sign at the big rocks is 大, big. It has room for one dot.
hint2.a1d.big.round-hollow-at-the-shoulder | Put the dot at the shoulder, on the right: 犬. It is a dog then.
hint1.a1d.throw.black-line | The sign on the hill lacks its middle line. Fetch your line first.
hint2.a1d.throw.black-line | Take the line out of the sign under the wheel.
hint1.a1d.throw.word-on-the-hill | The big sign on the hill lacks its middle line. It is far, but you have a dog.
hint2.a1d.throw.word-on-the-hill | Click the sign on the hill. You throw, the dog runs.
hint1.a1d.throw.big-word | The dog stands there with the line. Wait and see what it does.
hint1.a1d.throw.dog | The dog is on its way. Wait for it.
hint1.a1d.stay.black-line | The dog has brought the line back. You will need it once more.
hint2.a1d.stay.black-line | Take the line. This time something about the dog has to change.
hint1.a1d.stay.word-on-the-hill | It brings everything back, because it is a dog. Throw the line again and watch its sign.
hint2.a1d.stay.word-on-the-hill | Click the sign on the hill. While the dog stands there, take the dot out of its sign.
hint1.a1d.stay.dot-in-his-sign | It stands over there with the line. What makes it a dog?
hint2.a1d.stay.dot-in-his-sign | Take the dot out of its sign now. 大 is only big, and stays where it is.
hint1.a1d.stay.dog | The dog is on its way. Wait for it.
hint1.a1d.ring-torch | The sign on the hill is ready. Only the torch in front of it is cold.
hint2.a1d.ring-torch | Put 火 on the torch.
hint1.a1d.ear.dark-place-at-the-shoulder | The hill has the same sign now as the rocks had. And you still have a dot.
hint2.a1d.ear.dark-place-at-the-shoulder | Click the small dark place at its shoulder. Then make some room.
hint1.a1d.ear.black-dot | The hill has the same sign now as the rocks had. You will need your dot.
hint2.a1d.ear.black-dot | Click the black dot and take it with you.
hint1.a1d.nose | It is awake, and as big as a village. It only wants to know who you are.
hint2.a1d.nose | Click its nose. Couriers bow to everybody.
hint1.a1d.way | The hill is asleep again. Its paw lies across the way.
hint2.a1d.way | Walk over the paw. Softly.
```

## Act II

```strings
hint1.a2d.kasa | The umbrella is shut. Its word has one sign too many: か た さ.
hint2.a2d.kasa | Click た. It falls out, and かさ is left. That is an umbrella.
hint1.a2d.leaf.leaf-in-the-grass | He has lost something on the way into the bamboo. It lies in the grass.
hint2.a2d.leaf.leaf-in-the-grass | Click the leaf. It is 竹: bamboo.
hint1.a2d.ring-wood | He has run into the bamboo. Between the stems there is a golden place, and it wants the word for them.
hint2.a2d.ring-wood | Put 竹 on the golden place. It means bamboo.
hint1.a2d.note2 | His name is ta-nuki: without た. He writes like that, too, only the other way round.
hint2.a2d.note2 | Click た in his note, both times. Then it says はしの うえ: on the bridge.
hint1.a2d.names | Three things stand on the bridge, each with its word. One word has a sign too many.
hint2.a2d.names | いし is a stone. いたし is not. Click it.
hint1.a2d.twin | There are two of you now. Only one of them has a tail.
hint2.a2d.twin | Click the one with the tail. That is not you.
hint1.a2d.stems | The stems say たけ, bamboo. One of them says something shorter.
hint2.a2d.stems | He has left his た out again: け. Click that stem.
hint1.a2d.dig | The board says ほたる, fireflies. Without た it is something one can do.
hint2.a2d.dig | Click た. Then it says ほる, dig, and the fox knows what to do.
hint1.a2d.lid | The chest says から, empty. You have a lot of た on your scarf by now.
hint2.a2d.lid | Put た in front of から. Then it says たから, a treasure.
hint1.a2d.board | The old board says みつけ, and one hook is empty. You still have one sign.
hint2.a2d.board | Put た on the empty hook. みつけた means: found.
hint1.a2d.party | All of them have a belly like a drum.
hint2.a2d.party | Click a belly.
hint1.a2d.more | They would like to play again. They always would.
hint2.a2d.more | Count at the old stem, or take the path by the lamp.
hint1.a2d.way | They would like to play again. They always would. But the path goes on.
hint2.a2d.way | Take the path on the right. The old stem will still be here.
hint1.a2d.round | They are hiding again. Every wrong word is one of them.
hint2.a2d.round | Click a word that has one た too many, or one too few.
hint1.a2d.hide | They are counting. This time it is you who hides.
hint2.a2d.hide | Click any stump, and stand very still.

hint1.a2e.dolls | The weather dolls stand on their heads, and so does the weather. One of them hangs the right way.
hint2.a2e.dolls | Click every doll that is upside down. はれ means clear sky.
hint1.a2e.dolls.white-one-with-the-ears | This one has ears, and it is holding its breath.
hint2.a2e.dolls.white-one-with-the-ears | Click it. It is not a doll.
hint1.a2e.ring-pot | The pot stands in the rain, 雨. Whatever sign you put into it comes out as weather.
hint2.a2e.ring-pot | Look at the scroll beside it. It shows which sign makes which weather.
hint1.a2e.ring-pot.pot-for-a-cloud | The pot stands in the rain, 雨. The first picture on the scroll shows what comes out of it.
hint2.a2e.ring-pot.pot-for-a-cloud | Put 云 into the pot. 雨 and 云 together are 雲: a cloud.
hint1.a2e.ring-pot.pot-for-snow | The drum is much too hot. The second picture on the scroll is something cold.
hint2.a2e.ring-pot.pot-for-snow | Put ヨ into the pot. 雨 and ヨ together are 雪: snow.
hint1.a2e.ring-pot.pot-for-thunder | The girl would like a thunder of her own, a small one. Its sign is on the big drum.
hint2.a2e.ring-pot.pot-for-thunder | Put 田 into the pot, the sign of the rice field. 雨 and 田 together are 雷: thunder.
hint1.a2e.leaf | Something lies on the ground that looks like the lower half of a sign on the scroll.
hint2.a2e.leaf | Click it, and it is a leaf.
hint1.a2e.leaf.curl-of-iron-beside-the-way | A curl of iron lies beside the way. It looks like the lower half of the first sign on the scroll.
hint2.a2e.leaf.curl-of-iron-beside-the-way | Click it, and it is a leaf: 云.
hint1.a2e.leaf.broom-without-a-handle | In the room lies a broom without a handle. The second sign on the scroll has one like it at the bottom.
hint2.a2e.leaf.broom-without-a-handle | Click it, and it is a leaf: ヨ.
hint1.a2e.ride | The cloud has lain down beside you. It would carry somebody.
hint2.a2e.ride | Click the cloud.
hint1.a2e.drum | The drum is so hot that it rumbles. Something cold on it would help.
hint2.a2e.drum | Snow first: ヨ into the pot. Then click the drum.
hint1.a2e.hook | The small thunder is still missing its tail. On the floor lies a hook that looks like one.
hint2.a2e.hook | Click the hook, and you have it.
hint1.a2e.tail | Look at the cat in her drawing. That one has a tail.
hint2.a2e.tail | Put the hook on the small thunder. 雷 with a tail is 電: electricity.
hint1.a2e.plug | The tail ends in a plug. The post has two small holes.
hint2.a2e.plug | Click the post. The tail is long enough. It is getting longer by itself.
hint1.a2e.sign | The post says でんき, light. The roof says てんき, weather. Two small drops, that is all the difference.
hint2.a2e.sign | Click the first sign on the roof. て with two drops is で.
hint1.a2e.valley0 | Under the glass on the low table lies a whole valley. It is still asleep.
hint2.a2e.valley0 | Click the glass.
hint1.a2e.valley | Very small people hold up very small flags. Each flag shows what they are missing.
hint2.a2e.valley | Compare the flag with the ten jars. Click the jar with that sign.
hint1.a2e.enough | They have all they need for now. They would like to try it out.
hint2.a2e.enough | Click beside the glass, and you are back in the room.
hint1.a2e.way | All the lamps are on, and the road goes up between them.
hint2.a2e.way | Click the road.

hint1.a2f.drops | The paper flower hangs its head. ひ is too light for it. There is a bucket of water.
hint2.a2f.drops | Click the bucket. Two drops make ひ heavier: び.
hint1.a2f.fuse | The big tube has its word. Now it only needs a flame.
hint2.a2f.fuse | Click the fuse of the big tube. The others have stepped back already.
hint1.a2f.spark | The smoke is gone. One spark has stayed up there.
hint2.a2f.spark | Click the last spark in the sky.
hint1.a2f.lights | On the mountain the lamps are coming on, one after the other.
hint2.a2f.lights | Click the lamps on the mountain. That is the way on.

hint1.a2s1.ki | Somebody up in the tree has said “ki”. The word hangs in the air as a light.
hint2.a2s1.ki | Click the light, then the board with the one sign. One sound, one sign.
hint1.a2s1.ki.board-under-the-tree-stone | You hold “ki”. One sound, one sign: under the board at the tree a golden light is waiting for it.
hint2.a2s1.ki.board-under-the-tree-stone | Click the golden light under the board.
hint1.a2s1.kawa | “ka wa” are two sounds, so there are two lights. Which board has two signs?
hint2.a2s1.kawa | Click the lights, then the board beside the old stone 川, the river.
hint1.a2s1.kawa.board-at-the-river-stone | You hold “ka wa”: two sounds. They want a board with two signs.
hint2.a2s1.kawa.board-at-the-river-stone | Click the board beside the old stone 川, the river.
hint1.a2s1.crank | The boat does not move. Its rope goes to the stone with the crank.
hint2.a2s1.crank | Click the crank. The anchor comes up, and something else with it.
hint1.a2s1.four | One passenger calls out where he lives. His lights belong to the board with that word.
hint2.a2s1.four | Compare the sounds with the signs you know. A wrong board does no harm: the lights come back.
hint1.a2s1.four.wet-frog-with-the-cupboard | He says “ka sa”, an umbrella, and he looks as if he needed one. Which board begins with か?
hint2.a2s1.four.wet-frog-with-the-cupboard | か is the first sign of かわ, the river. Click his lights, then the board かさ.
hint1.a2s1.four.lights-ka-sa-in-your-hand | You hold “ka sa”, an umbrella. か is the first sign of かわ, the river. Which board begins with it?
hint2.a2s1.four.lights-ka-sa-in-your-hand | Click the board かさ. A wrong board does no harm.
hint1.a2s1.four.crab-with-nobody | It says “ka ni”, a crab. Two boards begin with か. Around one of them sit seven crabs.
hint2.a2s1.four.crab-with-nobody | Click its lights, then the board of the seven crabs: かに.
hint1.a2s1.four.lights-ka-ni-in-your-hand | You hold “ka ni”, a crab. Two boards begin with か. Around one of them sit seven crabs.
hint2.a2s1.four.lights-ka-ni-in-your-hand | Click the board of the seven crabs: かに.
hint1.a2s1.four.fat-frog-with-the-watering-can | He says “ni wa”. You know both signs by now: に from the crab and わ from the river.
hint2.a2s1.four.fat-frog-with-the-watering-can | Click his lights, then the board にわ. That is his garden, with the red gate.
hint1.a2s1.four.lights-ni-wa-in-your-hand | You hold “ni wa”. You know both signs: に from the crab and わ from the river.
hint2.a2s1.four.lights-ni-wa-in-your-hand | Click the board にわ. That is his garden, with the red gate.
hint1.a2s1.four.three-frogs | They say “tsu ki” and look up to where a moon should be. You know き, from the tree.
hint2.a2s1.four.three-frogs | Click their lights, then the board つき. It ends with き.
hint1.a2s1.four.lights-tsu-ki-in-your-hand | You hold “tsu ki”. You know き, from the tree. Which board ends with it?
hint2.a2s1.four.lights-tsu-ki-in-your-hand | Click the board つき. The three of them are looking there already.
hint1.a2s1.wani | The new board has two signs, わ and に. You can read both of them.
hint2.a2s1.wani | Click the board, and you read it out loud. Then look at the logs.
hint1.a2s1.kame | “ka me” floats over the white island. The board on it has two signs, and you know the first.
hint2.a2s1.kame | Click the lights, then the board かめ. The island has waited for that word for a long time.
hint1.a2s1.kame.board-on-the-island | You hold “ka me”. The board on the white island has two signs, and you know the first.
hint2.a2s1.kame.board-on-the-island | Click the board かめ. The island has waited for that word for a long time.
hint1.a2s1.way | Two old stones stand in the water. One shows the way up the river, one the way down.
hint2.a2s1.way | You want to go up, to the mountain. Click 川上.

hint1.a2s2.two-wishes | A frog sits at the small pool and calls “a-me”. The pool gives you the thing that you spell.
hint2.a2s2.two-wishes | Click the small pool, then あ, then め.
hint1.a2s2.two-wishes.flat-frog-with-a-leaf | This one calls “a-me”, too, and he wants no sweet. He has brought a leaf that says what he means.
hint2.a2s2.two-wishes.flat-frog-with-a-leaf | Spell あめ once more and add the leaf 雨: rain.
hint1.a2s2.three-presents | The man shows you his empty drawer and says “ka-mi”. There is a leaf for it beside the pool.
hint2.a2s2.three-presents | Spell かみ and add the leaf 紙, paper. Without the leaf you get other things. Funny ones.
hint1.a2s2.three-presents.drawer-that-is-still-empty | His drawer is still empty. But now you have the leaf that says which “ka-mi” he means.
hint2.a2s2.three-presents.drawer-that-is-still-empty | Spell かみ in the small pool and add your leaf 紙: paper.
hint1.a2s2.wake-it | The big pool has the same spiral on its edge as the small one. It takes words, too.
hint2.a2s2.wake-it | Spell て in the big pool. The stone beside it says it, too: 手.
hint1.a2s2.ha-shi | There is no way across. On the post hangs an old note: はしを ください.
hint2.a2s2.ha-shi | Spell はし in the big pool.
hint1.a2s2.big-rain | The frogs on the other side are dry. What the small pool can do, the big one can do, too.
hint2.a2s2.big-rain | Go across. Spell あめ in the big pool and add the leaf 雨.
hint1.a2s2.leaf.rock-on-the-other-side | A leaf lies on the rock on the other side. It is half a sign.
hint2.a2s2.leaf.rock-on-the-other-side | Walk over the chopsticks and click it.
hint1.a2s2.umbrella | It rains, and your bag is full of paper. The theatre man stands under something useful.
hint2.a2s2.umbrella | Spell かさ in the big pool. You have seen that word on the river.
hint1.a2s2.ring-bridge | The sign on the rock is only half a sign: 木, a tree. You have the other half in your bag.
hint2.a2s2.ring-bridge | Put 喬 beside 木 on the rock. Together they are 橋, a bridge.
hint1.a2s2.ha-shi-with-a-sign | はし gave you chopsticks. Now you have a leaf that says which はし you mean.
hint2.a2s2.ha-shi-with-a-sign | Spell はし in the big pool and add the leaf 橋.
hint1.a2s2.this-ha-shi | Wherever you walk, she stands there first. The board says: not on this はし.
hint2.a2s2.this-ha-shi | はし also means edge. So do not walk along the edge. Walk down the middle.

hint1.a2s3.wood | Two trees on the stage are only dotted lines. Over the stage there is a golden place.
hint2.a2s3.wood | Put 木 on the golden place, and then once more. One tree, a grove, a forest.
hint1.a2s3.come | The stage is empty. The golden place in the right door is for whoever has to come.
hint2.a2s3.come | Put 来 on the golden place in the right door. It means: come.
hint1.a2s3.cord | A sentence lies under the stage. Nobody has given the sign to begin.
hint2.a2s3.cord | Pull the cord beside the stage. Then they play what stands there.
hint1.a2s3.swap | Look at the two small round signs. が stands behind the one who eats.
hint2.a2s3.swap | Click が. The two signs change places, and then the fish is hungry.
hint1.a2s3.night | By day nobody else comes. The golden place over the stage makes the time of day.
hint2.a2s3.night | Put 夜 on the golden place over the stage. Then it is night on the stage.
hint1.a2s3.moon | It is night. The golden place in the right door asks: who?
hint2.a2s3.moon | Put 月 on the golden place in the right door.
hint1.a2s3.eat | A new word lies under the stage: つき, the moon. Nobody has tried yet how it tastes.
hint2.a2s3.eat | Click つき, then the word in front of を. Whatever stands there is eaten.
hint1.a2s3.home | Everybody has just said it: to go home. Spell it with the three frogs, each has one sign.
hint2.a2s3.home | Click the frogs in this order: か, え, る. It means: to go home.
hint1.a2s3.love | On the left door a sentence has a hole in it. The cat and the fish look at each other.
hint2.a2s3.love | Put 好 on the golden place on the left door. It means: to like.
hint1.a2s3.and | The title over the stage says ねこと さかな. と stands between the two.
hint2.a2s3.and | Click と, then を. They change places, and the two of them eat together.
hint1.a2s3.paint | One small word is missing. The title over the stage has it: ねこと さかな.
hint2.a2s3.paint | Click the drawer かく. It means to write, and there is a brush in it.
hint1.a2s3.road | The play is over. To the right of the theatre the moon has left a road on the water.
hint2.a2s3.road | Walk to the right, past the theatre, and click the road.

hint1.a2s4.gate | The sign says what the guests have to take off. With the knot in the wrong gap it says clothes.
hint2.a2s4.gate | はきもの are shoes, きもの are clothes. The knot belongs in front of は.
hint1.a2s4.enter | They have their shoes in their hands, and the gate is open.
hint2.a2s4.enter | Click the gate. In you go.
hint1.a2s4.ribbon | He says everything in one breath. Give him a gap wherever a new word begins.
hint2.a2s4.ribbon | It begins with にわ, the garden, and it ends with いる. The chicken in between is にわとり.
hint1.a2s4.two | The second “niwa” is not the garden, it means two birds. Two leaves from the stones belong on it.
hint2.a2s4.two | Click the two nests and the tall stone. Put 二 on the に and 羽 on the わ of the ribbon.
hint1.a2s4.two.first-sign-of-the-second-niwa | You have 二, two. The ribbon says “niwa” twice: once it means his garden, and once it means two birds.
hint2.a2s4.two.first-sign-of-the-second-niwa | Put 二 on the に of the second “niwa”.
hint1.a2s4.two.second-sign-of-the-second-niwa | You have 羽. It counts birds, and the second “niwa” means two of them.
hint2.a2s4.two.second-sign-of-the-second-niwa | Put 羽 on the わ of the second “niwa”.
hint1.a2s4.way | The water is back, and flat stones float on it.
hint2.a2s4.way | Click the stones. They carry you across.

hint1.a2f.tube | The big tube has two golden places. What burns in the sky tonight is a flower of fire.
hint2.a2f.tube | 花 on the left, 火 on the right. The other way round you get sparks.
hint1.a2f.sounds | Under the two signs there are three round holes. They want the same word again, in sounds.
hint2.a2f.sounds | Click は, な, ひ, in this order. Then ひ needs two drops of water.
hint1.a2f.own | There is powder left. Whatever leaf you put on the sky burns up there.
hint2.a2f.own | Click any of your leaves. Two that belong together make a word up there.
```

## Act III

```strings
hint1.a3s1.sign | The words on the big board are written in round signs, the ones from the river. You can read them.
hint2.a3s1.sign | Click any word on it. The round signs get corners: かわ becomes カワ. It is still ka-wa, the river.
hint1.a3s1.calls | She calls out what she sees. Look out of the window and click the same thing.
hint2.a3s1.calls | カワ is the river under the clouds, ツキ is the moon, ヤマ is the mountain.
hint1.a3s1.ring-chika | The girl with the cap is a lamp, and she is out. There is still a thread of smoke over her cap.
hint2.a3s1.ring-chika | Put 火 on her. Then she can see you, and she can point.
hint1.a3s1.car | One word on the board in the car glows. Read it out loud. You have known it for a long time.
hint2.a3s1.car | do-a is a door, be-ru is a bell, rai-to is a light. Click the word that glows.
hint1.a3s1.soup | The man in the ice says ス… ス… スー… One button on the machine begins like that.
hint2.a3s1.soup | スープ is soup. If it comes out frozen, turn the lever to 火 first. Then take it to him.
hint1.a3s1.soup.switch-that-stands-on-water | The soup has come out frozen. The switch on the machine stands on 水, water.
hint2.a3s1.soup.switch-that-stands-on-water | Turn the switch to 火, fire. Then press スープ once more.
hint1.a3s1.soup.man-in-the-ice | You hold hot soup. The man in the ice still says ス… ス… スー…
hint2.a3s1.soup.man-in-the-ice | Click the man in the ice, and he has his soup.
hint1.a3s1.car2 | The girl has her mouth full, and nothing glows this time. You know the words.
hint2.a3s1.car2 | First the door, then the light, then スタート.

hint1.a3s2.lower | Four signs lie in the snow. The pictures in the windows show what each shop sells.
hint1.a3s2.lower.sign-in-your-hands | Say out loud what stands on the sign in your hands. One of the four windows sells exactly that.
s32.window | Read {word} out loud: {sound}. The {window} is the one.   # step 2 of `lower`, for the sign in her hands, else for the next one in the snow
hint1.a3s2.upper | Each parcel has a picture on it. The shops up here have signs that you can read.
hint1.a3s2.upper.parcel-in-your-hands | Say out loud what is in the parcel in your hands. One of the signs up here says the same.
s32.parcel0 | Read a sign out loud, slowly. You know the word. Then find its picture on a parcel.   # step 2 of `upper`, with empty hands
s32.parcel | {word} is {sound}. Look for the sign that begins with {first}.   # … with a parcel in her hands
hint1.a3s2.gate | The sign over the gate has a hole. At the foot of the stairs one lamp in カメラ flickers.
hint2.a3s2.gate | That lamp is ラ, and it is loose. Take it out and bring it up here.
hint1.a3s2.gate.hole-in-the-big-sign | You have the lamp ラ. The sign over the gate has a hole, right behind the ス.
hint2.a3s2.gate.hole-in-the-big-sign | Go up to the gate and click the hole. Then it says スライド.
hint1.a3s2.hut | The man at the gate hops from one foot to the other. The sign of the little house has lost a lamp.
hint2.a3s2.hut | It should say トイレ. The lamp イ sits in the old sign beside it. Click it, then click the hole.
hint1.a3s2.hut.hole-in-the-small-sign | You have the lamp イ. The sign of the little house says ト and レ, with a hole between them.
hint2.a3s2.hut.hole-in-the-small-sign | Click the hole. Then it says トイレ, and the man is very fast.
hint1.a3s2.out | The big gate stands open. Nobody checks your ticket.
hint2.a3s2.out | Click the gate.

hint1.a3s3.bark | The dog barks twice: “wan, wan”. In this yard one can carry a sound away.
hint2.a3s3.bark | Click the dog. Its bark falls into your arms.
hint1.a3s3.bark.hole-for-a-mouth | You carry the bark of the dog. Each hole in the robot’s chest has a sign: which one do you bark with?
hint2.a3s3.bark.hole-for-a-mouth | Click the hole 口 in the robot’s chest.
hint1.a3s3.heap | Snow blocks the shed. At the other end of the yard a barrel can roll. Rolling has a sound.
hint2.a3s3.heap | Roll the barrel twice and take the sound. It goes into the hole 手, the hand.
hint1.a3s3.heap.hole-for-a-hand | You carry the rolling sound. Beside the heap of snow lies an arm of the robot, and it does nothing.
hint2.a3s3.heap.hole-for-a-hand | Click the hole 手, the hand, in the robot’s chest.
hint1.a3s3.handle | The dog has dug something out of the snow, and it is proud of it.
hint2.a3s3.handle | Click the thing in front of the dog.
hint1.a3s3.peg | The handle has a square hole. On the wall of the shed something square is sticking out.
hint2.a3s3.peg | Click the square peg on the shed.
hint1.a3s3.light | The shed is black inside. The lamp in the ice sparkles, and sparkling has a sound here.
hint2.a3s3.light | Click the ice twice and take the word. It goes into the hole 目, the eye.
hint1.a3s3.light.hole-for-an-eye | You carry the sparkling sound. Something in the robot could shine with it, right into the shed.
hint2.a3s3.light.hole-for-an-eye | Click the hole 目, the eye, in the robot’s chest.
hint1.a3s3.turn | The lift has a handle now, and nobody to turn it. The wind wheel knows how turning sounds.
hint2.a3s3.turn | Turn the wheel twice and take the sound. It goes into the hole 手, the hand.
hint1.a3s3.turn.hole-for-a-hand | You carry the turning sound. The handle of the lift waits for somebody who can turn it.
hint2.a3s3.turn.hole-for-a-hand | Click the hole 手, the hand, in the robot’s chest.
hint1.a3s3.drawer | Three drawers, high up in the shed. Read them out loud. One of them has a pulse.
hint2.a3s3.drawer | Ride up with the lift. ノート is a notebook, コート a coat, ハート a heart.
hint1.a3s3.drawer.last-drawer | You are up there: three drawers. Read them out loud. One of them has a pulse.
hint2.a3s3.drawer.last-drawer | ノート is a notebook, コート a coat, ハート a heart. Click ハート.
hint1.a3s3.hollow | The robot has a hole in its chest. It has the shape of what you are carrying.
hint2.a3s3.hollow | Click the hole in its chest.
hint1.a3s3.beat | The heart beats once and stops. There is another one very near, and it is not quiet at all.
hint2.a3s3.beat | Click yourself: that is your heart. Then click the heart of the robot.
hint1.a3s3.beat.heart-of-the-robot | You carry your own heartbeat. The robot has one beat already, and it waits for a second.
hint2.a3s3.beat.heart-of-the-robot | Click the heart in the robot’s chest.
hint1.a3s3.ring-brow | The robot walks into things. Over its eye there is a golden place.
hint2.a3s3.ring-brow | Put 目, the eye, on its forehead.
hint1.a3s3.blind | The robot works again. It lights a teapot, a snowman and the tail of the dog. It cannot see a thing.
hint2.a3s3.blind | Click the robot. It hears you and comes.
hint1.a3s3.lane | You sit on his shoulder, and three lamps along the lane are still dark.
hint2.a3s3.lane | Click the dark lamp in front of you. He lights every lamp that you show him.
hint1.a3s3.badge | There is snow on the robot's chest. A corner of something is looking out.
hint2.a3s3.badge | Click the snow. Then you can read who it is.
hint1.a3s3.shoulder | He has put his hand down in the snow, right in front of you.
hint2.a3s3.shoulder | Click his hand and climb up. He is careful.

hint1.a3s4.arch | One lamp is missing in the sign over the gate. Three are lying in the snow.
hint2.a3s4.arch | Say it out loud: ku-ri-su-ma-su. The lamp is マ.
hint1.a3s4.stalls | Look at the signs of the four stalls and at the pictures below them. Read them out loud.
hint2.a3s4.stalls | A word that sounds wrong has a wrong lamp. Its right one hangs in another sign.
hint1.a3s4.orders | The long board says what each table wants: the thing, how large, and how many.
hint2.a3s4.orders | 大 is large, 中 is medium, 小 is small. Count the lines: 二つ is two, 三つ is three.
hint1.a3s4.words | The old man's sign is only half a sign: 売. His breath in the cold looks like the other half.
hint2.a3s4.words | Put 言 beside 売: 読, to read. Then hold a blank paper over the fire.
hint1.a3s4.words.fire-in-the-basket | You have blank papers that smell of oranges, and here is a fire. Some ink only shows when it is warm.
hint2.a3s4.words.fire-in-the-basket | Click the fire. Then move the paper slowly over it until the words are there.
hint1.a3s4.star | The word on the red box is not finished. Say it out loud, and you hear what is missing.
hint2.a3s4.star | スタート. The lamp ト is in the sign of the toilet. Nobody needs it tonight.
hint1.a3s4.star.fat-red-button | The red box at the tree has one large button. It is waiting for somebody who can read.
hint2.a3s4.star.fat-red-button | Click the red button.
hint1.a3s4.star.empty-place-for-a-lamp | You have the lamp. The word on the red box still ends in a hole.
hint2.a3s4.star.empty-place-for-a-lamp | Click the hole at the end of the word. With ト it says スタート.
hint1.a3s4.gifts | Every present has a name on it. The name is the word before へ. へ means: for.
hint2.a3s4.gifts | タロ is the dog, チカ the girl with the cap, ノエル the smallest lamp. The last one has paper ears.
hint1.a3s4.ring-badge | Look at the badge of the girl, then at yours. Yours has only the upper half of the sign.
hint2.a3s4.ring-badge | Put 口 under 夕. Together they are 名, a name.

hint1.a3c.door | The house is locked, and the key hangs inside. Under the door there is a gap, as thin as paper.
hint2.a3c.door | Put 枚 on the cat. It counts flat things, so the cat becomes flat.
hint1.a3c.enter | The cat has opened from inside. It was never locked, it says.
hint2.a3c.enter | Click the door and go in.
hint1.a3c.climb | The cat is up there already and waits. A ladder leads up to it.
hint2.a3c.climb | Click the ladder.
hint1.a3c.over | The way over there ends in the air. The cat is long, but not long enough.
hint2.a3c.over | Put 本 on the cat. It counts long things.
hint1.a3c.walk | The cat is a bridge now. It is warm, and it holds.
hint2.a3c.walk | Click the cat and walk over it.
hint1.a3c.pour | Something rattles in the pipe of the stove. Whoever fetches it has to be liquid.
hint2.a3c.pour | Put 杯 on the cat. It counts cups. Cats are a liquid anyway.
hint1.a3c.up | The shutter is up there, under the roof. The rabbit could take you, if it could fly.
hint2.a3c.up | Put 羽 on the rabbit. It counts birds. And rabbits, for old reasons.
hint1.a3c.staff | The shutter says: staff only. The cat would help. It only has to count as a person.
hint2.a3c.staff | Put 人 on the cat.
hint1.a3c.fly | Hundreds of umbrellas have waited here for years. Count them as something that can fly.
hint2.a3c.fly | Put 羽 on the umbrellas.
hint1.a3c.aloft | All the umbrellas are leaving through the roof, and the rabbit goes with them. It has carried you once before.
hint2.a3c.aloft | Click the rabbit and hold on.
hint1.a3c.one | Everything has been counted. Only the man who counts has never counted himself.
hint2.a3c.one | Put 人 on the man.
hint1.a3c.two | One person, it says now. But somebody is standing right beside him.
hint2.a3c.two | Put 二, two, on the man.
hint1.a3c.leaf.calendar-on-the-post | The calendar on the post shows a number, and you can take it.
hint2.a3c.leaf.calendar-on-the-post | Click 二: two.
hint1.a3c.cat | One is still missing on his list. It has been flat, long, liquid and staff today.
hint2.a3c.cat | Put 匹 on the cat. It counts small animals. That is what it is.
hint1.a3c.mine | One umbrella is left on the counter. It is a long thing, and nobody has counted it.
hint2.a3c.mine | Click 本 on the board. It counts long things, and then the umbrella is yours.
hint1.a3c.on | The door on the right is open. The road goes on behind it.
hint2.a3c.on | Click the door.

hint1.a3d.first | The first car says ライト. The next one has to begin with its last lamp.
hint2.a3d.first | Find the car that begins with ト: トイレ. It has a heart on the door.
hint1.a3d.middle | Look at the last lamp of the train. The next car begins with the same one.
hint2.a3d.middle | トイレ ends with レ, so レコード is next. Then ド, then ア, then ス.
hint1.a3d.lever | The engine ends with ン, and no word begins with ン. It cannot be in front.
hint2.a3d.lever | Pull the lever. Then the engine waits at the end of the train.
hint1.a3d.plug | The pudding says プリン, and nothing begins with ン. It has room for one more lamp.
hint2.a3d.plug | Take ス out of the signal ストップ and put it behind the pudding: プリンス, a prince.
hint1.a3d.plug.place-for-one-more-lamp | You have the lamp ス. The pudding says プリン, and behind it there is room for one more lamp.
hint2.a3d.plug.place-for-one-more-lamp | Click the empty lamp behind the pudding. Then it is プリンス, a prince.
hint1.a3d.start | Two cars are left. The pudding is a prince now, and one car goes between him and the engine.
hint2.a3d.start | Click プリンス, then スタート. It begins with ス and ends with ト.
hint1.a3d.go | The train is complete. The green lever on the last car waits for somebody who can read.
hint2.a3d.go | Click the green lever.
hint1.a3d.far | The engine still looks behind itself. Something is there, under the snow.
hint2.a3d.far | Click the heap of snow. The engine is warm, it can help.
hint1.a3d.out | The signpost shows two ways: 上 is up, 下 is down.
hint2.a3d.out | Take the white path, 上. The mountain goes on there.
```

## Act IV

```strings
hint1.a4s1.plate | A broom lies there, and the stone beside it does nothing. One word on its plate is loose.
hint2.a4s1.plate | Click the loose word. ある, something is here, turns into いる: somebody is here.
hint1.a4s1.dress | The board on the tree says 木 and stops. Its other half waits for a season.
hint2.a4s1.dress | Put 冬 beside 木. It means winter, and the whole garden will believe it.
hint1.a4s1.ice | The pond is almost ice. Its sign still says 水, water, and something cold has landed on it.
hint2.a4s1.ice | Click the snow crystal. One stroke more, and 水 is 氷: ice.
hint1.a4s1.islet | One pink flower in all that snow, on the small island. There is a leaf in it.
hint2.a4s1.islet | Walk over the ice and take it. It is 春: spring.
hint1.a4s1.sow | The box beside the round bed has a seed in it. No seed goes into frozen ground.
hint2.a4s1.sow | Put 春, spring, on the tree beside the box. Then click the bed.
hint1.a4s1.sow.box-with-a-seed-in-it | It is spring in the round bed, and the ground is soft. In the box beside it lies a seed.
hint2.a4s1.sow.box-with-a-seed-in-it | Click the box, then the round bed.
hint1.a4s1.sow.soft-ground | You hold the seed. It is spring in the round bed, and the ground is soft.
hint2.a4s1.sow.soft-ground | Click the round bed.
hint1.a4s1.sow.hard-ground | You hold the seed, but the round bed is frozen. The tree beside the box decides what season it is there.
hint2.a4s1.sow.hard-ground | Put 春, spring, on the tree beside the box. Then click the bed.
hint1.a4s1.grow | The small tree only grows when the season changes. The tree beside the box says which one it is.
hint2.a4s1.grow | First 夏, summer, then 秋, autumn. Each of them grows on the small tree itself.
hint1.a4s1.grow.third-leaf | The sprout has three leaves. The third one is a sign.
hint2.a4s1.grow.third-leaf | Take it. It is 夏: summer.
hint1.a4s1.grow.second-tree | The small tree waits for its next season. The tree beside the box decides which one that is.
hint2.a4s1.grow.second-tree | After spring comes 夏, after summer comes 秋. Put the next one on the tree beside the box.
hint1.a4s1.grow.fourth-leaf | The tree is green all over, except for one red leaf at the very top.
hint2.a4s1.grow.fourth-leaf | Take the red leaf. It is 秋: autumn.
hint1.a4s1.breakfast | A hungry bear sleeps in front of the tunnel. The fruit is as big as he is.
hint2.a4s1.breakfast | The pond has to be ice. Then push the fruit, and wake him with 春.
hint1.a4s1.breakfast.pond | The fruit has to get across to the bear, and the pond is water again.
hint2.a4s1.breakfast.pond | Put 冬, winter, back on the tree in front. Then the pond is ice.
hint1.a4s1.breakfast.round-orange-thing | A hungry bear sleeps in front of the tunnel. The big orange fruit would be enough for him.
hint2.a4s1.breakfast.round-orange-thing | Click the fruit. It rolls down the hill and over the ice, and it does not stop for anybody.
hint1.a4s1.breakfast.shut-eye | Breakfast lies in front of his nose, and he sleeps on. Bears do that all winter.
hint2.a4s1.breakfast.shut-eye | Put 春, spring, on the tree beside him.
hint1.a4s1.vines | A dry plant hangs down from the white screen. Summer has made a ladder out of one like that already.
hint2.a4s1.vines | Put 夏, summer, on the last tree, behind the tunnel.
hint1.a4s1.vines.dry-plant-on-the-rock | A dry plant hangs down from the white screen. You know what summer does to a plant like that.
hint2.a4s1.vines.dry-plant-on-the-rock | Put 夏, summer, on the last tree, behind the tunnel.
hint1.a4s1.vines.white-panel | One of the four pictures is still white. Four trees, four seasons.
hint2.a4s1.vines.white-panel | One season for every tree: 冬 in front, 秋 at the box, 春 at the bear, 夏 behind the tunnel.
hint1.a4s1.vines.folding-screen | All four pictures are painted, and the flowers on the rock are steps now.
hint2.a4s1.vines.folding-screen | Click the screen. Up the flowers, and through.

hint1.a4s2.p1 | The water is as wide as a sea, because the stone beside it says so: 川は 大きい.
hint2.a4s2.p1 | Click 大きい, big, and it comes out. The other stone has a better word: 小さい, small.
hint1.a4s2.p1.other-side-of-the-water | The river is small enough now. You can step over it.
hint2.a4s2.p1.other-side-of-the-water | Click the other side.
hint1.a4s2.p2 | This stone is about a person, 人, and you are the only one here.
hint2.a4s2.p2 | Click 小さい, small. Without that word you are as tall as you really are.
hint1.a4s2.p3 | The small stone looks at the stone that is about it, and opens both arms. It has one wish.
hint2.a4s2.p3 | Put 大きい into its stone. When it has had enough, take the word out again.
hint1.a4s2.p4 | One stone says how high the hill is. Another one says where the moon is.
hint2.a4s2.p4 | Read both: the mountain is low, 低い, and the moon lies on it, 上.
hint1.a4s2.p5 | You want to go up, and the mountain is low. The stone on the hill says so: 山は 低い.
hint2.a4s2.p5 | Take 低い out, put 高い, high, in. If the moon is in the way then, its stone wants another word.
hint1.a4s2.p6 | The highest stone says where the sun is: 下, under the mountain.
hint2.a4s2.p6 | Take 下 out and put 上, above, in. Then it is morning.
hint1.a4s2.p7 | The valley is dry. It was you who made the river small, at the very beginning.
hint2.a4s2.p7 | The stone by the river says 小さい. Put 大きい back.

hint1.a4s3.hello | Three people sit around a cold fire, back to back. They have not noticed you.
hint2.a4s3.hello | Walk up to them. You know all three.
hint1.a4s3.fire | All three shout the same word, each of them in his own signs. The stand has room for three.
hint2.a4s3.fire | Put 火 from the stone, ひ from the wood and ヒ from the lamp on the stand.
hint1.a4s3.labels | Each box has lost one sign. The old lady, 女, can make both of them, if somebody carries her.
hint2.a4s3.labels | In the warm water 女 becomes round: め. Under the hammer it becomes sharp: メ.
hint1.a4s3.labels.warm-water | The old lady, 女, is on your back, and she leans to one side. That is where the warm water is.
hint2.a4s3.labels.warm-water | Click the warm water. In there 女 becomes round: め.
hint1.a4s3.labels.man-with-the-hammer | The old lady is still on your back. Now she looks at the man with the hammer.
hint2.a4s3.labels.man-with-the-hammer | Click him. Under his hammer 女 becomes sharp: メ.
hint1.a4s3.labels.wet-piece-of-wood-in-the-snow | め lies in the snow, still wet. One of the boxes needs it.
hint2.a4s3.labels.wet-piece-of-wood-in-the-snow | Put め on the box of the woman from the boat: あめ, sweets.
hint1.a4s3.labels.gap-on-the-small-box | You hold め. The woman from the boat has a box of sweets, and its name has a gap.
hint2.a4s3.labels.gap-on-the-small-box | Put め on her box: あめ, sweets.
hint1.a4s3.labels.small-lamp-in-the-snow | メ lies in the snow and glows. The other box needs it.
hint2.a4s3.labels.small-lamp-in-the-snow | Put メ on the box of the man with the watch: メリークリスマス.
hint1.a4s3.labels.gap-on-the-big-box | You hold メ. The man with the watch has a box, and its name begins with a gap.
hint2.a4s3.labels.gap-on-the-big-box | Put メ on his box: メリークリスマス.
hint1.a4s3.plank | The long board says はし. It would reach across, but its ends lie on nothing.
hint2.a4s3.plank | Put his stone 箸 under one end and hers, 橋, under the other. Both are はし.
hint1.a4s3.plank.golden-places-in-the-snow | You hold one of the two stones. The long board needs one under each end.
hint2.a4s3.plank.golden-places-in-the-snow | Click one of the golden places beside the water.
hint1.a4s3.plank.empty-hole-beside-the-water | One end has its stone. The other hole beside the water is still empty.
hint2.a4s3.plank.empty-hole-beside-the-water | Put the second stone into the empty hole. Then click the board.
hint1.a4s3.plank.board-with-a-stone-for-each-end | Both stones are in their places. The long board has something to lie on now.
hint2.a4s3.plank.board-with-a-stone-for-each-end | Click the long board.
hint1.a4s3.tea | The kettle is singing, and nobody wants to be the first to speak.
hint2.a4s3.tea | Click the kettle.
hint1.a4s3.tea.empty-cup | Their cups are still empty. Nobody pours tea for himself up here.
hint2.a4s3.tea.empty-cup | Click the cups of the other three. Yours comes by itself.
hint1.a4s3.words | The stone 言 has stopped talking. In your cup there is a leaf.
hint2.a4s3.words | Put the leaf 葉 beside 言. Together they are 言葉: words.
hint1.a4s3.words.empty-place-beside-the-stone | You hold the leaf from your cup. Beside the stone 言 there is an empty place.
hint2.a4s3.words.empty-place-beside-the-stone | Put 葉 beside 言. Together they are 言葉: words.
hint1.a4s3.drops | The word sounds wrong at the end: ことは. Look up at the icicle.
hint2.a4s3.drops | Click the icicle. Two drops, and は is ば: ことば.

hint1.a4d.open | The shutters open by the width of a hand. The till says 開けます: they open. It does not say that they have.
hint2.a4d.open | Turn the right wheel to ました, then turn the crank. ました means that it is done.
hint1.a4d.over | The spring is on the other side of the gap. The stones up there could be a bridge, if they stayed.
hint2.a4d.over | Let them fall: おちます. Then turn the right wheel to ません, not, and they stay in the air.
hint1.a4d.over.stones-up-there | The spring is on the other side of the gap. There is a new word on the left wheel: おちます, they fall.
hint2.a4d.over.stones-up-there | Turn the crank and let them fall. It is not the end of it.
hint1.a4d.over.falling-stones | They all fall past you. Stones that do not fall would be a bridge.
hint2.a4d.over.falling-stones | Turn the right wheel to ません. おちません: they do not fall.
hint1.a4d.over.spring-on-the-other-side | The stones hang in the air, and they stay there. It is written on the till.
hint2.a4d.over.spring-on-the-other-side | Click the spring. You walk over the stones and bring the water back.
hint1.a4d.boil | わきます: it is about to boil. It has been about to boil for quite some time.
hint2.a4d.boil | Nobody has to wait. Turn the right wheel to ました: it has boiled.
hint1.a4d.table | はこびます: you carry the table. By the width of a finger.
hint2.a4d.table | Turn the right wheel to ました. はこびました: it has been carried.
hint1.a4d.two | You are drinking tea alone. The right wheel has one ending more now.
hint2.a4d.two | Turn it to ましょう: let us. のみましょう is for two.
hint1.a4d.come | There are fifteen cups. 来ます: somebody is coming, and it is a very long way up.
hint2.a4d.come | Turn the right wheel to ました. 来ました: they have come. Then look behind you.
hint1.a4d.tea | They are all here, and they are all asleep. They have walked all night.
hint2.a4d.tea | First 休みました: they have rested. Then のみましょう: let us drink. ました would be over at once.
hint1.a4d.wish | Somebody holds up a card with two small pictures: who, and what he would like to do.
hint2.a4d.wish | Click the card. Then turn the left wheel to what he would like to do, and turn the crank.
```
