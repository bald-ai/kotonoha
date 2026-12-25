/** a2e "Two Drops": a detour of Act II. The weather house is two drops of rain away from being a power station. */
import { defineScene, type SceneCtx } from '../core/scene';
import { AT, SHOTS, WORDS } from './a2e.plan';
import { Play, STORM } from './a2e.play';

const plays = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a2e', title: 'Two Drops',
  words: [...WORDS], base: 'manual', mood: { ...STORM }, shots: SHOTS,
  spawns: { road: { at: [AT.her[0], AT.her[1], AT.her[2]], yaw: 90 } },
  next: ['a3s1'],
  async build(ctx) { const p = new Play(ctx); plays.set(ctx, p); await p.build(); ctx.expose('__a2e', p); },
  async start(ctx) { await plays.get(ctx)!.start(); },
});
