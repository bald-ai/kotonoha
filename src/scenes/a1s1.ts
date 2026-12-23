/**
 * 1-1 The Smallest Stone. The trailhead: the landscape is writing, and the game teaches itself.
 * Spec: docs/acts/act1.md §2. Positions: a1s1.plan.ts.
 */
import { CH_ALWAYS, type V3 } from '../kit/geo';
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { cliff, falls, ground, mountain, river, terrain } from './a1s1.land';
import { AT, LOOK, timber, treeStroke, WALK } from './a1s1.plan';

export default defineScene({
  id: 'a1s1',
  title: 'The Smallest Stone',
  words: ['山', '川', '木', '人'],
  mood: { ...MOODS.autumnDay, sunYaw: 104, sunPitch: 27, fogNear: 60, fogFar: 420, wind: 0.45, leaves: 0 },
  shots: {
    main: { look: [0, 4.6, -6], yaw: 0, pitch: 8.7, fov: 31, frame: [41.9, 23.6], parallax: 0.6 },
    falls: { look: [3, 2.6, -12], yaw: 0, pitch: 4, fov: 24, frame: [15, 8.4] },
    lookA: LOOK.A, lookB: LOOK.B, lookC: LOOK.C,
  },
  spawns: { south: { at: [-18.5, 0, 10], yaw: 95 } },
  next: ['a1s2'],

  async build(ctx) {
    const W = { yama: ctx.ch('山'), kawa: ctx.ch('川'), ki: ctx.ch('木') };
    terrain(ctx); await ctx.breathe();
    river(ctx, W.kawa); cliff(ctx, W.yama); falls(ctx, W.kawa); await ctx.breathe();
    mountain(ctx, W.yama);
    const g = ctx.geo(9);
    g.paint({ kind: 'ink', color: '#1b191d', word: CH_ALWAYS });
    for (let n = 0; n < 4; n++) g.tube(timber(n), [0.125, 0.42, 0.32, 0.075][n], { sides: 8 });
    // bridge
    g.paint({ kind: 'wood', color: '#c4512d', word: 0 });
    for (let i = 0; i < 12; i++) { const t = i / 11, x = -1.6 + t * 4.2, y = t * 1.4; g.box(0.33, 0.07, 1.4).move(x, y - 0.07, 3); }
    // looking stones
    g.paint({ kind: 'stone', color: '#a9a497', word: 0 });
    for (const p of [AT.lookA, AT.lookB, AT.lookC, AT.secret]) g.cyl(0.5, 0.45, 0.12, { sides: 9 }).move(p[0], p[1], p[2]);
    // boulders for the small stone, milestones, signpost
    g.ico(1.05, 2).scale(1, 0.62, 0.9).move(AT.smallA[0], 0.5, AT.smallA[2]);
    for (const p of [AT.mile1, AT.mile2, AT.mile3]) g.box(0.42, 0.9, 0.3, { bevel: 0.05 }).move(p[0], p[1], p[2]);
    g.box(0.34, 1.9, 0.34, { bevel: 0.05 }).move(AT.signpost[0], 0, AT.signpost[2]);
    // the small stone, everywhere he will be
    g.paint({ color: '#8f8a80' });
    for (const p of [AT.smallA, AT.smallB, AT.smallC]) { g.sphere(0.21).scale(1, 1.1, 1).move(p[0], p[1] + 0.2, p[2]); g.sphere(0.2, { color: '#7da05a' }).scale(1, 0.6, 1).move(p[0], p[1] + 0.42, p[2]); }
    // tags
    g.paint({ kind: 'paper', color: '#fff8e8' });
    for (const p of [AT.tagA, AT.tagB, AT.tagC]) g.box(0.24, 0.32, 0.02).move(p[0], p[1] - 0.16, p[2]);
    ctx.add(g);
    void treeStroke;
    for (const w of WALK) {
      const y = w.y, xs = w.poly.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      ctx.nav.area(w.poly, y ? (x) => y[0] + (y[1] - y[0]) * (x - x0) / (x1 - x0) : ground, { on: !w.when });
    }
  },
});
export type { V3 };
