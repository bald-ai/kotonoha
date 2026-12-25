/** II-1, "Do Not Mention the Bridge": the ferry. The first sounds of the language, and an island that turns out to be listening. */
import { defineScene, type SceneCtx } from '../core/scene';
import { flame } from './a2s1.flame';
import { Flow, NIGHT } from './a2s1.flow';
import { DECK, SHOTS } from './a2s1.plan';

const flows = new WeakMap<SceneCtx, Flow>();

export default defineScene({
  id: 'a2s1', title: 'Do Not Mention the Bridge',
  words: ['き', 'かわ', 'つき', 'にわ', 'かに', 'かさ', 'わに', 'かめ'],
  base: 'manual',
  mood: NIGHT,
  shots: SHOTS,
  spawns: { pier: { at: [-12.6, DECK, 8.9], yaw: 80 }, bank: { at: [-17, DECK, 7], yaw: 60 } },
  next: ['a2s2'],
  async build(ctx) { const f = new Flow(ctx); flows.set(ctx, f); await f.build(); flame(ctx); ctx.expose('__a2', f); },
  early: true,
  async start(ctx) { await flows.get(ctx)!.start(); },
});
