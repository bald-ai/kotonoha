/**
 * I-4, "Somebody Has to Hold the Wall": the rice terraces. A family is stuck in three places at once, and each of them holds somebody else's word.
 * Spec: docs/acts/act1.md §5. Numbers: a1s4.plan.ts · the valley: a1s4.land.ts · who and what is in it: a1s4.world.ts · what they do all day: a1s4.cast.ts ·
 * the great brush: a1s4.plough.ts · the water: a1s4.water.ts · what happens: a1s4.play.ts
 */
import { defineScene } from '../core/scene';
import { flame } from './a1s4.flame';
import { AT, SHOTS } from './a1s4.plan';
import { Play } from './a1s4.play';
import { MORNING, Terraces } from './a1s4.world';

let play: Play | null = null;

export default defineScene({
  id: 'a1s4', title: 'Somebody Has to Hold the Wall',
  words: ['力', '田', '男', '女', '子', '好'],
  mood: MORNING,
  shots: SHOTS,
  spawns: { path: { at: [...AT.spawn], yaw: 120 } },
  next: ['a1s5'],
  async build(ctx) { const v = await new Terraces(ctx).build(); await ctx.breathe(); const p = (play = new Play(ctx, v)); await p.build(); flame(ctx); ctx.expose('__s', { v, play }); /* for the bot's pictures */ ctx.own({ dispose() { if (play === p) play = null; } }); },
  early: true,
  start() { play?.start(); },
});
