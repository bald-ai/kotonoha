/**
 * IV-4 · A Letter. docs/acts/act4.md §4, docs/STORY.md §1.5, §1.6. Four stages (a4s4.state.ts says which one belongs to which moment):
 *   a4s4 (here)   the fire of IV-3: the word, the asking, the unfolding, the delivery, and at the very end the last word     a4s4.evening.ts
 *   a4s4-bend     the missing scene, and four small prints
 *   a4s4-letter   the reading
 *   a4s4-home     the window, credits, and from then on the title picture
 * There is no title until the word is found.
 */
import type { Shot } from '../core/camera';
import { defineScene, type SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { SHOTS } from './a4s3';
import { eldersEnd, joined } from './a4s3-set';
import { BOOK, HER, LastEvening, SPOT } from './a4s4.evening';
import { here, jump, last } from './a4s4.state';

const X = (HER[0] + SPOT[0]) / 2, Z = HER[2];
export const CAMS = {
  /** The last picture of IV-3 is the first one of this. */
  main: SHOTS.rack,
  /** Three people, a fox, and her. */
  all: { look: [-0.75, 0.95, 1.6], yaw: 2, pitch: 11, fov: 26, frame: [7.6, 4.28], parallax: 0.4 },
  /** Out in the snow, the fire between them. */
  hand: { look: [-0.60, 0.62, Z], yaw: 0, pitch: 7, fov: 24, frame: [3.9, 2.19], parallax: 0.25 },
  face: { look: [-1.10, 0.52, Z], yaw: 4, pitch: 7, fov: 22, frame: [2.30, 1.29], parallax: 0.2 },
  book: { look: [BOOK[0] + 0.05, 0.02, BOOK[1]], yaw: 3, pitch: 58, fov: 22, frame: [0.90, 0.506], parallax: 0.1 },
  into: { look: [BOOK[0] + 0.15, 0.03, BOOK[1] - 0.065], yaw: 3, pitch: 72, fov: 22, frame: [0.235, 0.132], parallax: 0 },
  ask: { look: [X + 0.02, 0.50, Z], yaw: 10, pitch: 9, fov: 22, frame: [2.55, 1.43], parallax: 0.2 },
  /** Close: the writing rises through the white. */
  ink: { look: [SPOT[0] - 0.05, 0.40, Z], yaw: 4, pitch: 7, fov: 20, frame: [1.62, 0.91], parallax: 0.15 },
  /** Wide enough for three people who bow. */
  bow: { look: [-0.72, 0.62, Z], yaw: 0, pitch: 8, fov: 24, frame: [3.9, 2.19], parallax: 0.2 },
  open: { look: [SPOT[0] - 0.26, 0.29, Z], yaw: 0, pitch: 18, fov: 22, frame: [2.45, 1.38], parallax: 0.15 },
  /** What it was all the time. */
  page: { look: [SPOT[0] + 0.02, 0.04, Z + 0.05], yaw: 0, pitch: 42, fov: 20, frame: [0.90, 0.506], parallax: 0.1 },
  doubt: { look: [SPOT[0] + 0.72, 0.0, Z - 0.05], yaw: -8, pitch: 33, fov: 22, frame: [2.9, 1.63], parallax: 0.1 },
  doubt2: { look: [SPOT[0] + 0.52, 0.0, Z - 0.03], yaw: -8, pitch: 33, fov: 22, frame: [2.55, 1.43], parallax: 0.1 },
  give: { look: [HER[0] + 0.45, 0.66, Z - 0.1], yaw: 0, pitch: 7, fov: 24, frame: [4.0, 2.25], parallax: 0.3 },
  /** A letter in the snow, and small behind it the fire. */
  still: { look: [SPOT[0] - 0.13, 0.20, Z - 0.25], yaw: 0, pitch: 11, fov: 27, frame: [2.44, 1.37], parallax: 0.2 },
  all2: { look: [-0.70, 0.85, 3.4], yaw: 0, pitch: 9, fov: 26, frame: [5.8, 3.26], parallax: 0.4 },
} satisfies Record<string, Shot>;

const live = new WeakMap<SceneCtx, LastEvening>();
export default defineScene({
  id: 'a4s4', base: 'manual', words: ['火', '女', '橋', '葉'], shots: CAMS,
  spawns: { word: { at: [-1.95, 0, 2.55], yaw: -140 }, still: { at: HER, yaw: 90 } },
  async build(ctx) { jump('a4s4'); ctx.whole = true; /* (the engine tore holes into the word in her hand and into the fox's head, because both stand before her) */ const f = await eldersEnd(ctx), e = new LastEvening(ctx); await e.build(f); live.set(ctx, e); const l = store.get('a4s4.show'); if (typeof l === 'string') e.show(l); },
  async start(ctx, spawn) { if (spawn === 'still') last.phase = 'still'; here(ctx, 'a4s4', 'word'); const e = live.get(ctx)!; if (last.phase !== 'word') joined(e.f); await ctx.opened; await e.run(); },
});
