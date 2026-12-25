/** a2d "Nobody Came Looking": a detour of Act II. Somebody has been playing hide and seek for a hundred years, and he cannot write one word without his own name getting into it. */
import { defineScene, type SceneCtx } from '../core/scene';
import { AT, SHOTS } from './a2d.plan';
import { DUSK, Play, WORDS } from './a2d.play';

const plays = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a2d', title: 'Nobody Came Looking',
  words: [...WORDS], base: 'manual', mood: { ...DUSK }, shots: SHOTS,
  spawns: { road: { at: [AT.her[0], AT.her[1], AT.her[2]], yaw: 200 } },
  next: ['a2s4'],
  async build(ctx) { const p = new Play(ctx); plays.set(ctx, p); await p.build(); ctx.expose('__a2d', p); },
  early: true,
  async start(ctx) { await plays.get(ctx)!.start(); },
});
