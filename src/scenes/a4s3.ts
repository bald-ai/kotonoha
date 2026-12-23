/**
 * IV-3 · Three People Not Speaking. docs/acts/act4.md §3, docs/STORY.md §1.5.
 * The place: a4s3-place.ts · the sky: a4s3-sky.ts · the three: a4s3-cast.ts · what happens: a4s3-flow.ts
 */
import type { Shot } from '../core/camera';
import { params } from '../core/params';
import { defineScene } from '../core/scene';
import { Elders } from './a4s3-cast';
import { GATE, summitPlace } from './a4s3-place';

export const SHOTS = {
  /** Play: three people, a cold hearth, a spring, and the edge of the world. */
  main: { look: [1.3, 1.5, 0], yaw: 0, pitch: 14, fov: 30, frame: [17.8, 10], follow: 0.45, limit: [-3.5, -1.5, 5, 2.5], dead: [0.3, 0.3] },
  /** Arrival: very small, in front of the sun. */
  vista: { look: [0.2, 3.6, 0], yaw: -20, pitch: 2.2, fov: 28, frame: [30, 17], parallax: 0.6 },
  ring: { look: [0.2, 0.9, 0], yaw: 0, pitch: 20, fov: 26, frame: [9.6, 5.4] },
} satisfies Record<string, Shot>;

export default defineScene({
  id: 'a4s3', title: 'Three People Not Speaking',
  words: ['火', '女', '橋', '葉'],
  base: 'manual',
  shots: SHOTS,
  spawns: { south: { at: GATE, yaw: 100 } },
  next: ['a4s4'],
  async build(ctx) {
    const place = await summitPlace(ctx, ctx.ch('火'));
    const three = new Elders(ctx, { koishi: 41, nagi: 42, beru: 43 });
    const T = params.get('turn'); if (T !== null) three.turn = Number(T);
    const act = params.get('act'); if (act) three.all((e) => { void e.settle(act as never); });
    const h = params.get('hour'); if (h !== null) { place.sky.at(Number(h)); }
    ctx.nav.area([[-10.5, 6.5], [-6, 8], [2, 7.6], [3.4, 5.2], [4.1, 3.2], [5, 1.2], [6, -0.7], [6.9, -2.4], [6.2, -4.1], [2, -4.4], [-4, -4.2], [-8, -2.6], [-11, 0]], place.land);
  },
});
