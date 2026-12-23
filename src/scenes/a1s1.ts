/**
 * 1-1 The Smallest Stone. The trailhead: the landscape is writing, and the game teaches itself.
 * Spec: docs/acts/act1.md §2. Positions: a1s1.plan.ts.
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { Nature } from '../kit/nature';
import { cliff, distance, falls, ground, plants, river, terrain } from './a1s1.land';
import { AT, LOOK, WALK } from './a1s1.plan';
import { props } from './a1s1.props';
import { root, tree } from './a1s1.tree';

export default defineScene({
  id: 'a1s1',
  title: 'The Smallest Stone',
  words: ['山', '川', '木', '人'],
  mood: { ...MOODS.autumnDay, sunYaw: 104, sunPitch: 27, fogNear: 60, fogFar: 420, wind: 0.45, leaves: 0 },
  shots: {
    west: { look: [-12.2, 3.0, 8], yaw: 0, pitch: 6.1, fov: 31, frame: [13.8, 7.76], parallax: 0.6 },
    main: { look: [0, 4.6, -6], yaw: 0, pitch: 8.7, fov: 31, frame: [41.9, 23.6], parallax: 0.6 },
    falls: { look: [3, 2.6, -12], yaw: 0, pitch: 4, fov: 24, frame: [15, 8.4] },
    lookA: LOOK.A, lookB: LOOK.B, lookC: LOOK.C,
  },
  spawns: { south: { at: [-18.5, 0, 10], yaw: 95 } },
  next: ['a1s2'],

  async build(ctx) {
    const W = { yama: ctx.ch('山'), kawa: ctx.ch('川'), ki: ctx.ch('木') };
    terrain(ctx); await ctx.breathe();
    river(ctx, W.kawa); falls(ctx, [W.kawa, W.kawa, W.kawa]); await ctx.breathe();
    const n = new Nature(ctx, { seed: 5, ground });
    cliff(n, W.yama); distance(n, W.yama); await ctx.breathe();
    plants(n, W); await ctx.breathe();
    const made = n.done(); console.info('nature', made.tris);
    tree(ctx, W.ki); root(ctx, W.ki); await ctx.breathe();
    props(ctx, W); await ctx.breathe();
    // stand-ins until the real ones land: the small stone where he will be, tags
    const g = ctx.geo(9);
    g.paint({ kind: 'stone', color: '#a9a497', word: 0 });
    g.paint({ color: '#8f8a80' });
    for (const p of [AT.smallA, AT.smallB, AT.smallC]) { g.sphere(0.21).scale(1, 1.1, 1).move(p[0], p[1] + 0.2, p[2]); g.sphere(0.2, { color: '#7da05a' }).scale(1, 0.6, 1).move(p[0], p[1] + 0.42, p[2]); }
    g.paint({ kind: 'paper', color: '#fff8e8' });
    for (const p of [AT.tagA, AT.tagB, AT.tagC]) g.box(0.24, 0.32, 0.02).move(p[0], p[1] - 0.16, p[2]);
    ctx.add(g);
    for (const w of WALK) {
      const y = w.y, xs = w.poly.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      ctx.nav.area(w.poly, y ? (x) => y[0] + (y[1] - y[0]) * (x - x0) / (x1 - x0) : ground, { on: !w.when });
    }
  },
});
