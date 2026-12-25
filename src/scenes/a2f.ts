/** II-F "Loud, Then Quiet": the loudest minute of the act, so that the next one can be quiet. */
import { defineScene, type SceneCtx } from '../core/scene';
import { flame } from './a2f.flame';
import { DECK, SHOTS } from './a2f.plan';
import { NIGHT, Play, WORDS } from './a2f.play';

const plays = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a2f', title: 'Loud, Then Quiet',
  words: [...WORDS], base: 'manual', mood: { ...NIGHT }, shots: SHOTS,
  spawns: { pier: { at: [-5.5, DECK, -0.6], yaw: 200 } },
  next: ['a3s1'],
  async build(ctx) { const p = new Play(ctx); plays.set(ctx, p); await p.build(); flame(ctx); ctx.expose('__a2f', p); },
  early: true,
  async start(ctx) { await plays.get(ctx)!.start(); },
});
