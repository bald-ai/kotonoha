/**
 * I-2, "Two Who Never Met": the shrine of sun and moon. A written word becomes a switch.
 *   a1s2.data.ts numbers · a1s2.place.ts what stands here · a1s2.stuff.ts its surfaces · a1s2.sky.ts the painted sky · a1s2.flow.ts what happens
 */
import { defineScene, type SceneCtx } from '../core/scene';
import { MOODS } from '../core/mood';
import { stage } from '../game';
import { AT, BACK, ENTRY, SAND, TERRACE, WALK } from './a1s2.data';
import { flame } from './a1s2.flame';
import { AIR, PORCH, Shrine } from './a1s2.flow';
import { cast } from './a1s2.pair';
import { buildPlace } from './a1s2.place';
import { Sky } from './a1s2.sky';
import { Koi, Prints } from './a1s2.stuff';
import { U } from '../core/materials';

const CALM = { ...MOODS.day, ...AIR.day, disc: 0, mist: 0.35, melt: 0, leaves: 0, wind: 0.22, fogNear: 34, fogFar: 190, glow: 1, sunYaw: 0, sunPitch: 58, cast: 0 };
const made = new WeakMap<SceneCtx, Shrine>();

export default defineScene({
  id: 'a1s2', title: 'Two Who Never Met',
  words: ['日', '月', '火', '水', '明'],
  base: 'manual',
  mood: CALM,
  shots: {
    main: { look: [0, 3.85, -4], yaw: 0, pitch: 10, fov: 28, frame: [37, 20.8], parallax: 0.6 },
    porch: { look: [0, 4.5, BACK + 1], yaw: 0, pitch: 8, fov: 26, frame: [27, 15.2], follow: 1, dead: [0.5, 9], limit: [-4, BACK + 1, 4, BACK + 1], parallax: 0.5 },
    // the cat, in its house and on the warm rock
    hut: { look: [-12.55, 1.28, -2.7], yaw: 12, pitch: 15, fov: 24, frame: [6.9, 3.88], parallax: 0.4 },
    rock: { look: [12.9, 1.1, 2.6], yaw: -12, pitch: 13, fov: 24, frame: [7.2, 4.05], parallax: 0.4 },
    crane: { look: [0, 0, 3.4], yaw: 0, pitch: 46, fov: 28, frame: [29.4, 16.5], parallax: 0.5 },
    mirror: { look: [0, 8.4, BACK], yaw: 0, pitch: 2, fov: 24, frame: [17, 9.6] },
    // both look past the stones in the air: one from the left at him, one from the right at her
    dawn: { look: [-1.2, 2.7, BACK + 1.8], yaw: -36, pitch: 9, fov: 24, frame: [19.6, 11] },
    step: { look: [1.2, 2.7, BACK + 1.8], yaw: 36, pitch: 9, fov: 24, frame: [19.6, 11] },
    // the one who is awake comes out from behind the curtain of stones, to the present and to whoever sleeps beside it
    fire: { look: [4.1, 2.62, BACK + 2.4], yaw: 4, pitch: 6, fov: 24, frame: [13.2, 7.4], parallax: 0.3 },
    cup: { look: [-4.1, 2.62, BACK + 2.4], yaw: -4, pitch: 6, fov: 24, frame: [13.2, 7.4], parallax: 0.3 },
    door: { look: [0, 2.9, BACK + 0.6], yaw: 0, pitch: 8, fov: 24, frame: [18.9, 10.6] },
    meet: { look: [0, 2.5, BACK + 2.6], yaw: -8, pitch: 7, fov: 22, frame: [11.5, 6.5] },
  },
  spawns: { south: { at: AT.spawn, yaw: 80 }, gate: { at: [0, TERRACE, BACK + 2.4], yaw: 0 } },
  next: ['a1s3'],

  async build(ctx) {
    const g = stage(ctx, { warm: '日月火水明人川山木', sheets: 24 }), sky = new Sky(ctx, this.shots.main);
    await ctx.breathe();
    const place = await buildPlace(ctx);
    await ctx.breathe();
    // where feet may go
    ctx.nav.area(WALK.yard, 0); const come = ctx.nav.path(ENTRY, 1.3); ctx.zone([[-9.4, 11], [13, 11], [13, -4], [-9.4, -4]], { enter: () => { come.on = false; } });
    ctx.nav.ramp([0, 0, BACK + 5.9], [0, TERRACE, BACK + 3.7], 4.8);
    ctx.nav.area(WALK.terrace, TERRACE);
    ctx.nav.area([[-3.6, BACK + 0.75], [3.6, BACK + 0.75], [3.6, BACK + 0.35], [-3.6, BACK + 0.35]], TERRACE + 0.3);
    const way = ctx.nav.area(WALK.passage, TERRACE + 0.3, { on: false });
    for (const k of ['day', 'night'] as const) ctx.nav.block({ x: AT[k][0], z: AT[k][2], r: 0.95 });
    for (const k of ['cup', 'fire'] as const) ctx.nav.block({ x: AT[k][0], z: AT[k][2], r: 0.55 });
    ctx.nav.block({ x: AT.cat[0], z: AT.cat[2], r: 1.1 }); ctx.nav.block({ x: AT.rock[0], z: AT.rock[2], r: 1.5 }); ctx.nav.block({ x: AT.pine[0], z: AT.pine[2], r: 0.6 });
    for (const e of [-1, 1]) ctx.nav.block([[e * 2.65, BACK + 4.1], [e * 3.3, BACK + 4.1], [e * 3.3, BACK + 6.4], [e * 2.65, BACK + 6.4]]);
    g.signs.stampRoom(8, '#d9d1c0');
    ctx.zone([[-10.6, PORCH], [10.6, PORCH], [10.6, -30], [-10.6, -30]], { enter: () => { if (!ctx.app.input.locked && !g.looking) void s.home(); }, leave: () => { if (!ctx.app.input.locked && !g.looking) void s.home(); } });
    U.uDay2.value.z = 1.9; U.uDay2.value.w = SAND.z; ctx.own({ dispose() { U.uDay2.value.z = 0; } });
    await ctx.breathe();
    const s = await new Shrine(ctx, sky, place, await cast(ctx)).furnish(); s.way = way; made.set(ctx, s);
    // on the raked sand prints stay: ours instead of the usual ones
    new Prints(ctx); const feet = [ctx.player, g.fox.body, s.cat]; for (const f of feet) f.prints = false; ctx.on('scene:leave', () => { for (const f of feet) f.prints = true; });
    ctx.on('scene:backdrop', () => s.arrange(true));                       // behind the cover the place is as she left it
    await ctx.breathe();
    const koi = new Koi(ctx); s.fish = (on) => koi.show(on);
    for (const id of ['ring:sky', 'ring:both/0', 'ring:both/1']) (ctx.items.get(id)!.def as { r?: number }).r = 1.55;       // the whole disc is the button
    flame(ctx, () => s.real);
    ctx.expose('__shrine', s);       // for film scripts
  },

  async start(ctx) {
    const g = stage(ctx), s = made.get(ctx)!, first = !g.is('sun') && !g.has('日');
    s.arrange();
    // she comes in from the left, along the stones and not over the sand: every time, because where she starts is outside the picture
    const her = ctx.player; if (Math.hypot(her.pos.x - AT.spawn[0], her.pos.z - AT.spawn[2]) < 0.5) void her.walkTo([-8.9, 0, 7.8]);
    if (first) {
      g.fox.show([-11.6, 0, 5.6], 1.5);
      await ctx.opened;
      // it trots straight across the perfectly raked sand, and then it sees what it has done
      void (async () => { await g.fox.sit([1.15, 0, 5.2], { speed: 3.2, look: AT.leaf as never }); if (g.has('日') || ctx.gone) return; await g.fox.do('sniff'); if (ctx.gone) return; g.fox.look([-6, 0, 5.4]); await ctx.wait(1.6); if (!g.has('日')) { g.fox.settle('innocent'); await ctx.wait(3); g.fox.settle('sit'); } })();
      await ctx.until(() => g.has('日'));
      g.fox.follow();
    }
  },
});
