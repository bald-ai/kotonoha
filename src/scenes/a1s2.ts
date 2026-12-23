/**
 * I-2, "Two Who Never Met": the shrine of sun and moon. A written word becomes a switch.
 *   a1s2.data.ts numbers · a1s2.place.ts what stands here · a1s2.stuff.ts its surfaces · a1s2.sky.ts the painted sky · a1s2.flow.ts what happens
 */
import { defineScene, type SceneCtx } from '../core/scene';
import { MOODS } from '../core/mood';
import { stage } from '../game';
import { PIGMENT } from '../core/look-palette';
import { AT, BACK, LIGHT, TERRACE, WALK } from './a1s2.data';
import { COLOURS, Shrine } from './a1s2.flow';
import { buildPlace } from './a1s2.place';
import { Sky } from './a1s2.sky';

const CALM = { ...MOODS.day, ...COLOURS, disc: 0, leaves: 0, wind: 0.22, fogNear: 34, fogFar: 190, glow: 1, sunYaw: 0, sunPitch: 58, cast: 0 };
const made = new WeakMap<SceneCtx, Shrine>();

export default defineScene({
  id: 'a1s2', title: 'Two Who Never Met',
  words: ['日', '月', '火', '水', '明'],
  base: 'manual',
  mood: CALM,
  shots: {
    main: { look: [0, 3.85, -4], yaw: 0, pitch: 10, fov: 28, frame: [37, 20.8], parallax: 0.6 },
    crane: { look: [0, 0, 3.4], yaw: 0, pitch: 46, fov: 28, frame: [29.4, 16.5], parallax: 0.5 },
    mirror: { look: [0, 8.4, BACK], yaw: 0, pitch: 2, fov: 24, frame: [17, 9.6] },
    step: { look: [0, 2.7, BACK + 1.8], yaw: 34, pitch: 9, fov: 24, frame: [21, 11.8] },
    meet: { look: [0, 2.5, BACK + 2.6], yaw: -8, pitch: 7, fov: 22, frame: [11.5, 6.5] },
  },
  spawns: { south: { at: AT.spawn, yaw: 80 }, gate: { at: [0, TERRACE, BACK + 2.4], yaw: 0 } },
  next: ['a1s3'],

  async build(ctx) {
    const g = stage(ctx, { warm: '日月火水明人川山木', sheets: 24 }), sky = new Sky(ctx, this.shots.main);
    const place = await buildPlace(ctx);
    // where feet may go
    ctx.nav.area(WALK.yard, 0);
    ctx.nav.ramp([0, 0, BACK + 5.9], [0, TERRACE, BACK + 3.7], 4.8);
    ctx.nav.area(WALK.terrace, TERRACE);
    ctx.nav.area([[-3.6, BACK + 0.75], [3.6, BACK + 0.75], [3.6, BACK + 0.35], [-3.6, BACK + 0.35]], TERRACE + 0.3);
    const way = ctx.nav.area(WALK.passage, TERRACE + 0.3, { on: false });
    for (const k of ['day', 'night'] as const) ctx.nav.block({ x: AT[k][0], z: AT[k][2], r: 0.95 });
    for (const k of ['cup', 'fire'] as const) ctx.nav.block({ x: AT[k][0], z: AT[k][2], r: 0.55 });
    ctx.nav.block({ x: AT.cat[0], z: AT.cat[2], r: 1.1 }); ctx.nav.block({ x: AT.rock[0], z: AT.rock[2], r: 1.5 }); ctx.nav.block({ x: AT.pine[0], z: AT.pine[2], r: 0.6 });
    for (const e of [-1, 1]) ctx.nav.block([[e * 2.65, BACK + 4.1], [e * 3.3, BACK + 4.1], [e * 3.3, BACK + 6.4], [e * 2.65, BACK + 6.4]]);
    g.signs.stampRoom(10, PIGMENT.stoneDeep);
    const s = new Shrine(ctx, sky, place); s.way = way; made.set(ctx, s);
    (globalThis as Record<string, unknown>).__shrine = s;
  },

  async start(ctx) {
    const g = stage(ctx), s = made.get(ctx)!, first = !g.is('sun') && !g.has('日');
    s.arrange();
    if (first) {
      g.fox.show([-9.5, 0, 6.6], 1.6);
      await ctx.opened;
      // it trots straight across the perfectly raked sand
      void g.fox.sit([0.9, 0, 4.7], { speed: 3.2 }).then(() => g.fox.do('sniff'));
      await ctx.until(() => g.has('日'));
      g.fox.follow();
    }
  },
});
