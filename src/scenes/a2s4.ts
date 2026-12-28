/** II-4 "Where to Breathe": a gardener who never learned where to breathe, a ribbon of kana without spaces, and two chickens. */
import { defineScene, type SceneCtx } from '../core/scene';
import { flame } from './a2s4.flame';
import { AT, SHOTS } from './a2s4.plan';
import { NIGHT, Play, WORDS } from './a2s4.play';

const plays = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a2s4', title: 'Where to Breathe',
  words: [...WORDS], base: 'manual', mood: { ...NIGHT, sunYaw: -100, sunPitch: 16 }, shots: SHOTS,
  spawns: { street: { at: [AT.her[0], AT.her[1], AT.her[2]], yaw: 180 }, garden: { at: [-2.3, 0.55, 5.9], yaw: 150 } },
  next: ['a2f'],
  async build(ctx) { const p = new Play(ctx); plays.set(ctx, p); await p.build(); flame(ctx, p.hens[1], () => p.state); ctx.expose('__a2s4', p); },
  early: true,
  async start(ctx) { await plays.get(ctx)!.start(); },
});
