/**
 * 1-5 · The Gate Has a Question. Spec: docs/acts/act1.md §6.
 *   a1s5-gate.ts    the gate itself, a character        a1s5-folk.ts    hands, door stones, stand-ins
 *   a1s5-land.ts    meadow, road, rock                  a1s5-valley.ts  what is behind it, and the view through the crack
 *   a1s5-things.ts  bar, speech stones, dust, light     a1s5-flow.ts    the puzzle
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { buildLand } from './a1s5-land';
import { Gate, M } from './a1s5-gate';
import { DoorStone, Hand, catModel, childModel } from './a1s5-folk';
import { barModel, hooks, Slabs, Dust, Blade, hornModel } from './a1s5-things';
import { EYE, Peep, SLIDE, Valley } from './a1s5-valley';

export const DUSK = { ...MOODS.goldenHour, sunYaw: -34, sunPitch: 24, disc: 1 };

export default defineScene({
  id: 'a1s5', title: 'The Gate Has a Question',
  words: ['門', '口', '耳', '手', '問', '聞', '間', '開', '好'],
  base: 'manual',
  mood: DUSK,
  shots: {
    main: { look: [0, 8.4, -8], yaw: 0, pitch: 2, fov: 36, frame: [58, 33.4] },
    face: { look: [0, 7.6, -8], yaw: 0, pitch: -1, fov: 34, frame: [38, 21.4] },
    left: { look: [-8.5, 4.6, -3], yaw: 6, pitch: 5, fov: 34, frame: [30, 17] },
    right: { look: [8.5, 4.6, -3], yaw: -6, pitch: 5, fov: 34, frame: [30, 17] },
    valley: { look: [0, 7.4, -30], yaw: 0, pitch: 5, fov: 34, frame: [62, 35] },
    road: { eye: [0, 1.6, 10.4], look: [0, 7.6, -8], fov: 52, parallax: 0 },
    gap: { eye: EYE, look: [0, EYE[1] + 0.06, -7.4], fov: 40, parallax: 0, slide: SLIDE },
  },
  spawns: { road: { at: [0, 0, 11], yaw: 180 } },
  async build(ctx) {
    const W = { gate: ctx.ch('門'), mouth: ctx.ch('口'), ear: ctx.ch('耳'), hand: ctx.ch('手') };
    await buildLand(ctx, (g) => { hooks(g); });
    const gate = new Gate({ word: W.gate });
    ctx.scene.add(gate.body.mesh); ctx.castStill.add(gate.body.shadow); ctx.own(gate);
    await ctx.breathe();
    const bar = ctx.prop(barModel(W.gate)); bar.position.set(0, M.bar, -8 + 1.72);
    const hands = [new Hand(W.hand, -1), new Hand(W.hand, 1)]; hands[0].pos.set(-13.6, 0, 5); hands[1].pos.set(13.6, 0, 5); hands[0].yaw = 0.22; hands[1].yaw = -0.22;
    for (const h of hands) { ctx.scene.add(h.body.mesh); ctx.castStill.add(h.body.shadow); ctx.own(h); }
    await ctx.breathe();
    const stones = [new DoorStone(W.mouth, 'mouth'), new DoorStone(W.ear, 'ear')]; stones[0].pos.set(-10.4, 0, 0.5); stones[1].pos.set(10.4, 0, 0.5); stones[0].yaw = 0.16; stones[1].yaw = -0.16;
    for (const s of stones) { ctx.scene.add(s.body.mesh); ctx.castStill.add(s.body.shadow); ctx.own(s); }
    const child = ctx.prop(childModel()); child.position.set(-8.35, 0, -6.9);
    const cat = ctx.prop(catModel(0)); cat.position.set(4.6, 0, -1.6); cat.scale.setScalar(1.25);
    await ctx.breathe();
    ctx.add(hornModel(W.mouth, 'mouth', [-5, 0, 7.6])); ctx.add(hornModel(W.ear, 'ear', [5, 0, 7.6]));
    const slabs = new Slabs(ctx, [{ at: [-3.3, 0, 1.6], size: 2.3 }, { at: [3.3, 0, 3.2], size: 2.3 }, { at: [-3.4, 0, 5.4], size: 2.3 }, { at: [3.3, 0, -1.2], size: 2.1 }, { at: [-10.3, 0.02, -4.2], size: 1.3 }], 0);
    const valley = new Valley(ctx, 40), peep = new Peep(ctx), dust = new Dust(ctx), blade = new Blade(ctx, -8 + 0.35, 9);
    ctx.reveal.set(40, 1);
    ctx.bounds.min.set(-34, -1.5, -17); ctx.bounds.max.set(34, 24, 16);
    ctx.onUpdate((dt) => {
      gate.update(dt); for (const h of hands) h.update(dt); for (const s of stones) s.update(dt); valley.update(dt); blade.update(dt); slabs.light(ctx.mood.num('night'));
      if (gate.moved) { gate.moved = false; ctx.app.shadows.dirty = true; }
    });
    Object.assign(globalThis as unknown as Record<string, unknown>, { S5: { gate, hands, stones, slabs, valley, peep, dust, blade, bar } });
    ctx.nav.area([[-19, 14.8], [19, 14.8], [19, -6.4], [-19, -6.4]], 0);
  },
});
