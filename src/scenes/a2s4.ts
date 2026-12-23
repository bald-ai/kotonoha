/** II-4 "Where to Breathe": a gardener who never learned where to breathe, a ribbon of kana without spaces, and two chickens. */
import { defineScene, type SceneCtx } from '../core/scene';
import { AT, SHOTS } from './a2s4.plan';
import { NIGHT, Play, WORDS } from './a2s4.play';

const plays = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a2s4', title: 'Where to Breathe',
  words: [...WORDS], base: 'manual', mood: { ...NIGHT, sunYaw: -54, sunPitch: 33 }, shots: SHOTS,
  spawns: { street: { at: [AT.her[0], AT.her[1], AT.her[2]], yaw: 180 }, garden: { at: [-2.3, 0.55, 5.9], yaw: 150 } },
  next: ['a2f'],
  async build(ctx) { const p = new Play(ctx); plays.set(ctx, p); await p.build(); (globalThis as Record<string, unknown>).__a2s4 = p; },
  async start(ctx) { await plays.get(ctx)!.start(); },
});
