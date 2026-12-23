/**
 * IV-1, "Four Kinds of Weather": the garden of four seasons.
 * Numbers a4s1.data.ts · seasons (shaders, fronts) a4s1.season.ts · ground and pond a4s1.land.ts · plants a4s1.plants.ts · things a4s1.things.ts · sky a4s1.sky.ts
 */
import { defineScene } from '../core/scene';
import { MOODS, type MoodSpec } from '../core/mood';
import { params } from '../core/params';
import { rng } from '../kit/geo';
import { Nature } from '../kit/nature';
import { AT, LEDGE, land } from './a4s1.data';
import { buildLand } from './a4s1.land';
import { floating, meadow, pines, plum, scenery, seasonTree, type Kit } from './a4s1.plants';
import { Beds, Cards, NONE, SeaMats, Seasons, SGeo, SStrokes, type States } from './a4s1.season';
import { buildSky } from './a4s1.sky';
import { bed, fittings, mist, paintings, panelAt, panelFrame } from './a4s1.things';

const CALM: MoodSpec = { ...MOODS.day, disc: 0, fogNear: 60, fogFar: 240, mist: 0, leaves: 0 };
/** Light of the hour each season stands for. */
export const HOURS: readonly Partial<MoodSpec>[] = [
  { sunYaw: -42, sunPitch: 42, wind: 0.32 }, { sunYaw: -20, sunPitch: 60, wind: 0.22 }, { sunYaw: -66, sunPitch: 27, wind: 0.5 }, { sunYaw: -52, sunPitch: 35, wind: 0.2 }, { sunYaw: -48, sunPitch: 38, wind: 0.25 },
];

export default defineScene({
  id: 'a4s1', title: 'Four Kinds of Weather',
  words: ['春', '夏', '秋', '冬'],
  base: 'manual',
  mood: { ...CALM, ...HOURS[4] },
  shots: {
    main: { look: [-0.2, 3.3, -0.4], yaw: 0, pitch: 17, fov: 22, frame: [28.4, 16], follow: 0 },
  },
  spawns: { south: { at: AT.spawn, yaw: 180 } },

  async build(ctx) {
    const sea = new Seasons(ctx), mats = new SeaMats(sea, ctx), beds = new Beds(ctx, mats);
    const kit = (seed: number): Kit => { const g = new SGeo(seed), s = new SStrokes(), n = new Nature(ctx, { seed, ground: land }); n.g = g; (n as unknown as { ink: SStrokes }).ink = s; return { g, s, n, c: new Cards() }; };
    const put = (k: Kit) => { if (k.g.nv) beds.solid(k.g); beds.cards(k.c); beds.strokes(k.s); if (k.n.needle.n) k.n.needle.mesh(ctx); };
    buildSky(ctx, sea, this.shots.main);
    await ctx.breathe();
    const a = kit(1);
    await buildLand(ctx, beds, mats, a.g, a.s, a.n); put(a); await ctx.breathe();
    const b = kit(2); for (const [i, q] of (['S', 'E', 'W', 'N'] as const).entries()) { const p = AT[q]; seasonTree(b, [p[0], q === 'N' ? LEDGE : land(p[0], p[2]), p[2]], q, i + 1); await ctx.breathe(); }
    put(b); await ctx.breathe();
    const c = kit(3); scenery(c); await ctx.breathe(); plum(c); pines(c); put(c); await ctx.breathe();
    const d = kit(4); meadow(d); await ctx.breathe(); floating(d); put(d); await ctx.breathe();
    const e = kit(5); fittings(e); await ctx.breathe(); paintings(e); mist(e.g); bed(e, rng(9)); put(e); await ctx.breathe();
    for (let i = 0; i < 4; i++) { const f = new SGeo(6); panelFrame(f); const m = ctx.prop(f.bake(), { material: mats.solid.material, depth: mats.solid.depth }), p = panelAt(i); m.position.set(p.at[0], p.at[1], p.at[2]); m.rotation.y = p.yaw; }

    // pictures: #sea=冬秋春夏 = seasons of S, E, W, N (- = none), &bed, &ice
    const want = params.get('sea');
    if (want) {
      const v = [...want].map((x) => '春夏秋冬'.indexOf(x)).map((i) => (i < 0 ? NONE : i)), set: States = { S: v[0], E: v[1], W: v[2], N: v[3], sky: Number(params.get('sky') ?? v[0]) };
      const diff = (p: number, q: number) => (p !== q ? 0 : NONE), all = new Set(v).size === 4 ? 1 : 0;
      Object.assign(set, { mistSE: diff(v[0], v[1]) || all, mistSW: diff(v[0], v[2]) || all, mistSN: diff(v[0], v[3]) || all, mistEN: diff(v[1], v[3]) || all, mistWN: diff(v[2], v[3]) || all });
      for (const [i, q] of (['crownS', 'crownE', 'crownW', 'crownN'] as const).entries()) if (!params.has('bare')) set[q] = v[i];
      for (let i = 0; i < 4; i++) set[('panel' + i) as 'panel0'] = v.includes(i) ? 0 : NONE;
      set.bed = params.has('bed') ? v[1] : NONE; set.ice = params.has('ice') ? 1 : NONE;
      sea.jump(set); ctx.mood.set({ ...CALM, ...HOURS[v[0]] });
    }
    (globalThis as Record<string, unknown>).__sea = sea;
    ctx.nav.area([[-6, 6.4], [2, 6.2], [5.3, 4], [5.4, -3.4], [13, -3.4], [13, 11], [-6.5, 11]], land);
  },
});
