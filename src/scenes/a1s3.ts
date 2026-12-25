/**
 * I-3, "The Guard Is Not Tired": the grove. Words become building blocks: 人 beside 木 is 休, one tree becomes a wood.
 * Spec: docs/acts/act1.md §4. Numbers: a1s3.plan.ts · the place: a1s3.place.ts · who and what is in it: a1s3.world.ts · what happens: a1s3.play.ts
 */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { flame } from './a1s3.flame';
import { AT, SHOTS } from './a1s3.plan';
import { Grove, LIGHT } from './a1s3.world';
import { Play } from './a1s3.play';

let play: Play | null = null;

export default defineScene({
  id: 'a1s3', title: 'The Guard Is Not Tired',
  // One colour channel each: his tree, the hill, the calm round it, tree one, tree two, tree three, what grows between them, everything.
  words: ['休', '火山', '休火山', '一', '二', '三', '林', '森'],
  base: 'manual',
  mood: { ...MOODS.goldenHour, sunYaw: LIGHT.sunYaw, sunPitch: LIGHT.sunPitch, cast: 0.9, shade: '#aaa2d0', leaves: 0, wind: 0.3, windYaw: -75, fogNear: 6, fogFar: 36, mist: 0.9, mistTop: -1.2, disc: 0, horizon: 0.2 },
  shots: SHOTS,
  spawns: { tunnel: { at: [...AT.spawn], yaw: 60 }, cliff: { at: [AT.exit[0], AT.exit[1], AT.exit[2] + 1.4], yaw: 0 } },
  next: ['a1s4', 'a1s5'],
  async build(ctx) { const v = await new Grove(ctx).build(); await ctx.breathe(); play = new Play(ctx, v); await ctx.breathe(); await play.build(); flame(ctx, v); const p = play; ctx.on('scene:backdrop', () => { p.dress(); ctx.cam.cut('main'); }); ctx.expose('__s', { v, play }); /* for the bot's pictures */ ctx.own({ dispose() { if (play === p) play = null; } }); },
  start() { play?.start(); },
});
