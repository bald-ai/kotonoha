/**
 * 1-5 · The Gate Has a Question. Spec: docs/acts/act1.md §6.
 *   a1s5-plan.ts    where things stand, hours of the day    a1s5-flow.ts    the puzzle, from arriving to walking through
 *   a1s5-gate.ts    the gate itself, a character            a1s5-folk.ts    hands and door stones
 *   a1s5-land.ts    meadow, road, rock                      a1s5-valley.ts  what is behind it, and the view through the crack
 *   a1s5-things.ts  bar, speech stones, dust, light
 */
import { Cat, Child, DayKeeper, NightKeeper, SmallStone } from '../chars';
import { defineScene } from '../core/scene';
import type { V2, V3 } from '../kit/geo';
import { place, signpost } from '../kit/arch';
import { dress } from './a1s5-dress';
import { buildLand } from './a1s5-land';
import { Gate } from './a1s5-gate';
import { DoorStone, Hand } from './a1s5-folk';
import { Flow } from './a1s5-flow';
import { AFTER, DUSK, HOME, SLABS } from './a1s5-plan';
import { barModel, Blade, Dust, Flock, hooks, Slabs, toyGate } from './a1s5-things';
import { EYE, Peep, SLIDE, Valley } from './a1s5-valley';

let flow: Flow | null = null;

export default defineScene({
  id: 'a1s5', title: 'The Gate Has a Question',
  words: ['門', '口', '耳', '手', '問', '聞', '間', '開', '好'],
  base: 'manual',
  mood: DUSK,
  shots: {
    main: { look: [0, 9.7, -8], yaw: 0, pitch: 3, fov: 27, frame: [56.6, 31.8] },
    // she and the gate talk: its face fills the picture
    near: { look: [0, 7.0, -8], yaw: 0, pitch: 2.5, fov: 28, frame: [44.6, 25.1], parallax: 0.7, near: false },
    // she answers: the fan lies on the lower edge, and the question stands above it
    answer: { look: [0, 4.5, -8], yaw: 0, pitch: 2.5, fov: 28, frame: [45.6, 25.7], parallax: 0.7, near: false },
    // it has turned: through the open doors one sees the river
    open: { look: [0, 6.9, -6], yaw: 0, pitch: 3, fov: 28, frame: [42, 23.6], parallax: 0.7, near: false },
    arrive: { eye: [2.6, 1.15, 18.2], look: [0.2, 8.6, -8], fov: 50, parallax: 0.3 },
    face: { look: [0, 7.6, -8], yaw: 0, pitch: -1, fov: 34, frame: [38, 21.4] },
    left: { look: [-4.2, 8.0, -7], yaw: 3, pitch: 3, fov: 27, frame: [46.5, 26.2] },
    right: { look: [4.2, 8.0, -7], yaw: -3, pitch: 3, fov: 27, frame: [46.5, 26.2] },
    back: { look: [0.4, 6.4, -2.9], yaw: 0, pitch: 1, fov: 34, frame: [31, 17.5] },
    valley: { look: [0, 7.4, -30], yaw: 0, pitch: 5, fov: 34, frame: [62, 35] },
    // the last picture of the act: a person in a gate, and the moon in it. 間
    last: { eye: [0, 1.15, 13.6], look: [0, 4.05, -8], fov: 36, parallax: 0.3 },
    // from the valley, looking back: the face of the gate when it sees the river
    eyes: { look: [0, 11.7, -3], yaw: 180, pitch: -4, fov: 30, frame: [18.6, 10.5], parallax: 0.4 },
    road: { eye: [0, 1.6, 10.4], look: [0, 7.6, -8], fov: 52, parallax: 0 },
    gap: { eye: EYE, look: [0, EYE[1] + 0.06, -7.4], fov: 40, parallax: 0, slide: SLIDE },
  },
  spawns: { road: { at: [0, 0, 11], yaw: 180 } },
  async build(ctx) {
    const W = { gate: ctx.ch('門'), mouth: ctx.ch('口'), ear: ctx.ch('耳'), hand: ctx.ch('手') };
    let sign: V3 = [0, 0, 0], toy: V3 = [0, 0, 0];
    const ledges = await buildLand(ctx, (g) => {
      hooks(g);
      const a = place(signpost(g, { arms: [{ to: 'up', y: 0.72 }], height: 0.95, size: 0.95, word: W.gate }), HOME.signpost).faces.arm0.at;
      sign = [a[0], a[1], a[2] + 0.02];
    });
    const tg = ctx.geo(64); toy = toyGate(tg, HOME.toy, -0.12, W.gate); const small = ctx.add(tg);
    await dress(ctx, ledges);
    await ctx.breathe();
    const gate = await Gate.make(ctx, { word: W.gate, mouth: ctx.ch('問'), ears: ctx.ch('聞') });
    ctx.scene.add(gate.body.mesh); ctx.castStill.add(gate.body.shadow); ctx.own(gate);
    await ctx.breathe();
    const bar = ctx.prop(barModel(W.gate)); bar.position.set(...HOME.bar);
    const hands = Hand.pair(W.hand); await ctx.breathe(); hands[0].pos.set(...HOME.handL); hands[1].pos.set(...HOME.handR); hands[0].yaw = 0.22; hands[1].yaw = -0.22;
    for (const h of hands) { ctx.scene.add(h.body.mesh); ctx.castStill.add(h.body.shadow); ctx.own(h); }
    await ctx.breathe();
    const mouthStone = new DoorStone(W.mouth, 'mouth'); await ctx.breathe(); const stones = [mouthStone, new DoorStone(W.ear, 'ear')] as const; stones[0].pos.set(...HOME.mouthStone); stones[1].pos.set(...HOME.earStone); stones[0].yaw = 0.16; stones[1].yaw = -0.16;
    for (const s of stones) { ctx.scene.add(s.body.mesh); ctx.castStill.add(s.body.shadow); ctx.own(s); }
    await ctx.breathe();
    const child = ctx.actor(new Child(), [-8.35, 0, -6.9]); await ctx.breathe(); const cat = ctx.actor(new Cat(), HOME.cat, 0.4); await ctx.breathe();
    const crowd: (SmallStone | DayKeeper | NightKeeper)[] = []; for (const [i, make] of [() => new SmallStone(), () => new DayKeeper(), () => new NightKeeper()].entries()) { const a = ctx.actor(make(), [-7 + i * 7, 0, 14.4], Math.PI); a.visible = false; a.update = () => undefined; crowd.push(a); await ctx.breathe(); }
    const slabs = new Slabs(ctx, SLABS, 0);
    await ctx.breathe();
    const valley = new Valley(ctx, 40); await ctx.breathe(); const peep = new Peep(ctx); await ctx.breathe(); const dust = new Dust(ctx), blade = new Blade(ctx, -8 + 0.35, 9), flock = new Flock(ctx, [-2, 22, -8], [30, 41, -46]);
    ctx.reveal.set(40, 1);
    await ctx.breathe();

    const parts = { gate, hands, stones, slabs, valley, peep, dust, blade, flock, bar, child, cat, crowd, signpost: sign, toy, small };
    const f = (flow = new Flow(ctx, parts)); f.build();
    ctx.onUpdate((dt) => {
      f.update(dt);
      gate.update(dt); hands[0].update(dt); hands[1].update(dt); stones[0].update(dt); stones[1].update(dt); valley.update(dt); blade.update(dt);
      if (gate.moved) { gate.moved = false; ctx.app.shadows.dirty = true; }
    });

    // ---- the floor plan: the meadow in front of the gate, and the road behind it once it has turned
    const box = (x0: number, z0: number, x1: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], nav = ctx.nav;
    nav.area([[-19, 14.8], [19, 14.8], [19, -6.2], [-19, -6.2]], 0);
    f.way = nav.area(box(-5.3, -18, 5.3, -6), 0, { on: false });
    const at = (x: number, z: number, r: number, on = true) => nav.block({ x, z, r }, { on });
    at(HOME.signpost[0], HOME.signpost[2], 0.4); at(HOME.toy[0], HOME.toy[2], 1.05); at(HOME.cat[0], HOME.cat[2], 0.35);
    f.before = [at(HOME.handL[0], HOME.handL[2], 1.5), at(HOME.handR[0], HOME.handR[2], 1.5), at(HOME.mouthStone[0], HOME.mouthStone[2], 1.7), at(HOME.earStone[0], HOME.earStone[2], 1.7), nav.block(box(-9.2, -7, -5.3, -5.9)), nav.block(box(5.3, -7, 9.2, -5.9))];
    f.later = [at(AFTER.handL[0], AFTER.handL[2], 1.5, false), at(AFTER.handR[0], AFTER.handR[2], 1.5, false), at(AFTER.mouthStone[0], AFTER.mouthStone[2], 1.7, false), at(AFTER.earStone[0], AFTER.earStone[2], 1.7, false), nav.block(box(-9.4, -4.3, -5.2, -1.3), { on: false }), nav.block(box(5.2, -4.3, 9.4, -1.3), { on: false }), nav.block(box(-8.8, -1.5, -5.6, 3.2), { on: false }), nav.block(box(5.6, -1.5, 8.8, 3.2), { on: false })];
    // nobody walks where she could not be seen: behind the stones and the hands, behind a slab that has tipped up
    for (const s of [-1, 1]) f.before.push(nav.block(s < 0 ? box(-15.0, -6.2, -8.9, 0.3) : box(8.9, -6.2, 15.0, 0.3)), nav.block(s < 0 ? box(-14.9, 0.3, -12.3, 4.7) : box(12.3, 0.3, 14.9, 4.7)));
    for (const p of SLABS.slice(0, 4)) at(p.at[0], p.at[2] - 1.0, 1.0);
    f.walking = nav.block(box(-19, -6.2, 19, 6.4), { on: false }); // while the gate goes for a walk she watches from the front
    ctx.zone(box(-6, -18, 6, -9.4), { enter: () => { void f.through(); } });
    // closer pictures while she looks for words at the sides
    for (const [x0, x1, shot] of [[-20, -6.6, 'left'], [6.6, 20, 'right']] as const) ctx.zone(box(x0, -7, x1, 9), { enter: () => { if (f.closeUp) void ctx.cam.play(shot, 1.6); }, leave: () => { if (f.closeUp) void ctx.cam.play('main', 1.6); } });
    // the shadow map covers the place in front of the gate, not the whole valley
    ctx.bounds.min.set(-34, -1.5, -17); ctx.bounds.max.set(34, 24, 16);
    ctx.expose('S5', { ...parts, flow: f }); ctx.own({ dispose() { if (flow === f) flow = null; } });
  },
  early: true,
  start: () => flow?.start(),
});
