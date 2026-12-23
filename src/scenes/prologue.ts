/** PROLOGUE · One Letter Left. docs/acts/act1.md §1, docs/STORY.md §1.6 and §3. The street is in prologue.set.ts. */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { HER, SHOT, buildStreet, ground } from './prologue.set';

export default defineScene({
  id: 'prologue', title: 'One Letter Left', base: 'manual',
  mood: { ...MOODS.snowNight, snow: 0, disc: 0, fogNear: 60, fogFar: 300, wind: 0.22 },
  shots: { main: SHOT },
  spawns: { street: { at: HER, yaw: 180 } },
  next: ['a1s1'],
  async build(ctx) {
    ctx.reveal.set(0, 1);
    await buildStreet(ctx);
    ctx.nav.area([[-9.4, 9.4], [10, 9.4], [10, 5.6], [5, 3.4], [2.6, -4.4], [0.4, -4.4], [-1.6, 2.2], [-4.3, 2.6], [-8.6, 5.2]], ground);
  },
  start() { /* the flow comes next */ },
});
