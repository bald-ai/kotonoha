/**
 * IV-3 · Three People Not Speaking. docs/acts/act4.md §3, docs/STORY.md §1.5.
 * The place: a4s3-place.ts · the sky: a4s3-sky.ts · the three: a4s3-cast.ts · their things: a4s3-things.ts, -pieces.ts, -set.ts · what happens: a4s3-flow.ts
 */
import type { Shot } from '../core/camera';
import { params } from '../core/params';
import { defineScene, type SceneCtx } from '../core/scene';
import { Evening } from './a4s3-flow';
import { GATE } from './a4s3-place';
import { endState, fireside } from './a4s3-set';
import { twig } from './a4s3-things';

export const SHOTS = {
  /** Play: three people, a cold hearth, a spring, and the edge of the world. */
  main: { look: [1.1, 1.0, 0], yaw: 0, pitch: 13, fov: 28, frame: [14.6, 8.2], follow: 0.5, limit: [-4.0, -1.5, 5.2, 2.0], dead: [0.3, 0.3], tall: { look: [0.6, 2.2, 0], frame: [10.2, 14.7], follow: 0.8 } },
  /** Behind the title: the camp a little higher, or whoever stands in front of the fire stands under 'Go on'. */
  title: { look: [0.9, 0.0, 0], yaw: 0, pitch: 13, fov: 28, frame: [15.4, 8.66], near: false, follow: 0.5, limit: [-4.0, -1.5, 5.2, 2.0], dead: [0.3, 0.3], tall: { look: [0.6, 2.2, 0], frame: [10.2, 14.7], follow: 0.8 } },
  /** Arrival: very small, in front of the sun. */
  vista: { look: [0.35, 1.75, 0], yaw: -20, pitch: 2.6, fov: 28, frame: [19.5, 10.97], parallax: 0.6, tall: { look: [0.6, 4.0, 0], frame: [11.5, 16.6] } },
  /** Round the hearth: everything she needs for a word is in this picture. */
  ring: { look: [-0.35, 1.0, 0.2], yaw: 0, pitch: 16, fov: 27, frame: [10.4, 5.85], parallax: 0.5, tall: { look: [-0.65, 2.0, 0.2], frame: [9.0, 13.0] } },
  /** The three, close enough for a look over the shoulder. */
  gag: { look: [-0.40, 1.02, 0.35], yaw: 0, pitch: 13, fov: 26, frame: [8.3, 4.67], parallax: 0.5, tall: { look: [-0.5, 1.7, 0.35], frame: [7.4, 10.7] } },
  three: { look: [0.42, 1.06, 0.1], yaw: 0, pitch: 11, fov: 26, frame: [6.5, 3.66], parallax: 0.5, tall: { look: [0.2, 1.5, 0.1], frame: [5.9, 8.5] } },
  /** Tea: the three, the fire, and her in front of it. */
  tea: { look: [0.42, 1.0, 0.15], yaw: 0, pitch: 13, fov: 26, frame: [5.0, 2.81], parallax: 0.4, tall: { look: [0.42, 1.6, 0.15], frame: [5.0, 7.2] } },
  /** His corner of the bench. */
  table: { look: [-0.15, 0.62, 1.9], yaw: 0, pitch: 16, fov: 26, frame: [2.6, 1.46], parallax: 0.3 },
  beru: { look: [-1.30, 1.52, -1.3], yaw: -6, pitch: 5, fov: 26, frame: [3.5, 1.97], parallax: 0.4 },
  /** The stand, the fire behind it. IV-4 opens on this one. */
  rack: { look: [-2.35, 0.98, 1.2], yaw: -14, pitch: 9, fov: 26, frame: [5.4, 3.04], parallax: 0.4 },
  plank: { look: [4.4, 0.6, 2.9], yaw: 8, pitch: 25, fov: 27, frame: [8.0, 4.5], parallax: 0.5, tall: { look: [4.5, 1.1, 2.9], frame: [6.4, 9.2] } },
  spring: { look: [7.5, 1.15, -3.3], yaw: 12, pitch: 14, fov: 27, frame: [8.0, 4.5], parallax: 0.5, tall: { look: [6.5, 2.0, -3.3], frame: [7.2, 10.4] } },
  bath: { look: [7.45, 0.62, -3.35], yaw: 6, pitch: 13, fov: 26, frame: [3.7, 2.08], parallax: 0.4 },
  cup: { look: [2.14, 0.90, 2.46], yaw: -62, pitch: 8, fov: 26, frame: [3.5, 1.97], parallax: 0.4 },
  /** Beru taps; the stand is out of the way on the right. */
  /** Past the stand: she, the lamp post, and the man who minds the time. */
  signal: { look: [-2.05, 1.18, -1.25], yaw: 25, pitch: 11, fov: 27, frame: [8.0, 4.5], parallax: 0.5, tall: { look: [-2.05, 1.8, -1.25], frame: [6.2, 8.9] } },
  hammer: { look: [-2.0, 0.92, -1.45], yaw: -58, pitch: 10, fov: 26, frame: [5.0, 2.8], parallax: 0.4 },
  /** Two faces, close. */
  nagi: { look: [1.75, 1.0, -0.2], yaw: 42, pitch: 8, fov: 26, frame: [4.4, 2.48], parallax: 0.4 },
  koishi: { look: [-0.62, 0.86, 1.8], yaw: 30, pitch: 7, fov: 26, frame: [3.3, 1.86], parallax: 0.4 },
  almost: { look: [1.45, 0.92, -1.2], yaw: -9, pitch: 9, fov: 26, frame: [3.9, 2.2], parallax: 0.4 },
  /** One white thing with one blank tag. */
  tag: { look: [-1.2, 0.42, 3.1], yaw: 14, pitch: 13, fov: 26, frame: [3.4, 1.91], parallax: 0.4 },
} satisfies Record<string, Shot>;

const evenings = new WeakMap<SceneCtx, Evening>();

export default defineScene({
  id: 'a4s3', title: 'Three People Not Speaking',
  words: ['火', '女', '橋', '葉'],
  base: 'manual',
  shots: SHOTS,
  spawns: { south: { at: GATE, yaw: 100 } },
  next: ['a4s4'],
  async build(ctx) {
    const f = await fireside(ctx), ev = new Evening(ctx, f);
    { const g = ctx.geo(55); twig(g); const t = ctx.prop(g, { shadow: false }); t.rotation.y = -20 * (Math.PI / 180); t.visible = false; ev.twig = t; }
    evenings.set(ctx, ev); ev.restore();
    // looking at things while building: #scene=a4s3&look&hour=2&turn=90&act=cold, or &end
    if (params.get('look') === null && params.get('end') === null) return;
    evenings.delete(ctx); if (params.get('end') !== null) endState(f);
    const T = params.get('turn'), act = params.get('act'), h = params.get('hour'), m = params.get('melt'); if (T !== null) f.three.turn = Number(T); if (m !== null) f.place.melt.value = Number(m);
    if (act) f.three.all((e) => { void e.settle(act as never); }); if (h !== null) f.place.sky.at(Number(h));
  },
  early: true,
  async start(ctx, spawn) { await evenings.get(ctx)?.start(spawn); },
});
