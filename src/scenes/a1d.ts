/**
 * a1d, "One Line Short": a detour between the rice terraces and the great gate. She carries one brush stroke that is a thing, and wherever she lays it, the thing there
 * becomes what its sign says now. Design: docs/EXPANSION.md §3 · numbers: a1d.plan.ts · line and dot: a1d.lines.ts · the quarry: a1d.land.ts · the stone dog:
 * a1d.dog.ts · the hill that is a dog, and its fires: a1d.hill.ts · what happens: a1d.play.ts
 */
import { defineScene } from '../core/scene';
import { AT, DAY, SHOTS } from './a1d.plan';
import { Play } from './a1d.play';

let play: Play | null = null;

export default defineScene({
  id: 'a1d', title: 'One Line Short',
  words: ['二', '三', '目', '田', '犬', '大', '本', '太', '天', '氷', '十'],
  base: 'manual',
  mood: DAY,
  shots: SHOTS,
  spawns: { path: { at: [...AT.spawn], yaw: 110 } },
  next: ['a1s5'],
  async build(ctx) { const p = (play = new Play(ctx)); await p.build(); ctx.expose('__s', p); ctx.own({ dispose() { if (play === p) play = null; } }); },
  start() { play?.start(); },
});
