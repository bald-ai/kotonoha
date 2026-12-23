/**
 * IV-2, "Careful What You Write": the stones that are believed (docs/acts/act4.md §2).
 * Numbers a4s2.plan.ts · rules a4s2.model.ts · light a4s2.light.ts · land a4s2.land.ts · the hill that is a mountain a4s2.mount.ts · water a4s2.water.ts
 * sky and moon a4s2.sky.ts · stones a4s2.stones.ts · what the sentences do a4s2.world.ts
 */
import { Vector3 } from 'three';
import { defineScene } from '../core/scene';
import { MOODS, type MoodSpec } from '../core/mood';
import { params } from '../core/params';
import { stage } from '../game';
import { buildCorner, buildLand, buildScenery } from './a4s2.land';
import { caster, GROUP, Lamp, lampMaterial, LGeo } from './a4s2.light';
import { apply, start, type State } from './a4s2.model';
import { buildSummit, mountainGeometry, mountainMaterial } from './a4s2.mount';
import { FIR, NEEDLE, SHOTS, SPAWN, STONES, wx, wz } from './a4s2.plan';
import { buildSky, horizonOf, moonHalo, moonMesh, SKY } from './a4s2.sky';
import { StoneSet } from './a4s2.stones';
import { waterGeometry, waterMaterial } from './a4s2.water';
import { World } from './a4s2.world';

export const NIGHT: MoodSpec = { ...MOODS.moonNight, disc: 0, snow: 0.85, light: '#5f7db4', shade: '#1f2d55', fog: '#53699c', fogNear: 26, fogFar: 120, mist: 0, snowfall: 0.12, wind: 0.25, windYaw: 70, glow: 0.9, sunYaw: 40, sunPitch: 24 };

export default defineScene({
  id: 'a4s2', title: 'Careful What You Write',
  words: ['石', '川', '人', '山', '水', '木', '月'],
  base: 'manual',
  mood: NIGHT,
  shots: SHOTS,
  spawns: { south: { at: [wx(SPAWN[0], 10), 0, wz(SPAWN[1], 10)], yaw: 120 } },
  next: ['a4s3'],

  async build(ctx) {
    const g = stage(ctx, { fox: 'later', card: 'later', signs: 8 }), lamp = new Lamp(), own = { stone: ctx.ch('石'), river: ctx.ch('川'), water: ctx.ch('水'), tree: ctx.ch('木'), ground: 0, green: ctx.ch('石') };
    let s: State = start(); void g;
    const solid = ctx.own(lampMaterial()), stones = new StoneSet(ctx, lamp, s);
    buildSky(ctx);
    const a = new LGeo(3); buildLand(a, own); await ctx.breathe();
    lamp.ride(ctx.add(a.bakeL(), { shadow: false, material: solid })); await ctx.breathe();
    const b = new LGeo(5), n = buildScenery(ctx, b, own); await ctx.breathe(); buildSummit(b, n, own); await ctx.breathe(); stones.model(b, { stone: own.stone });
    lamp.ride(ctx.add(b.bakeL(), { shadow: false, material: solid })); await ctx.breathe();
    const c = new LGeo(8); buildCorner(c, n, own); const corner = lamp.ride(ctx.add(c.bakeL(), { shadow: false, material: solid })); await ctx.breathe();
    const strokes = n.ink.mesh(ctx); if (strokes) lamp.ride(strokes);
    lamp.ride(ctx.add(mountainGeometry(ctx.ch('山')), { shadow: false, material: ctx.own(mountainMaterial()) })); await ctx.breathe();
    const w = new LGeo(9); waterGeometry(w, own); lamp.ride(ctx.add(w.bakeL(), { shadow: false, material: ctx.own(waterMaterial()) }));
    const moon = moonMesh(ctx); moonHalo(ctx);
    // what throws a shadow
    const st = (id: keyof typeof STONES, group: number) => lamp.add(caster(STONES[id].at, STONES[id].w * 0.54, STONES[id].h, { group, top: 0.55, pow: 5 }));
    lamp.add(caster([NEEDLE[0] + 0.15, NEEDLE[2]], 1.0, NEEDLE[1], { top: 0.12, pow: 1.1 })); lamp.add(caster([FIR[0], FIR[2]], 1.7, FIR[1], { top: 0.04, pow: 1, y: 0.5 }));
    st('A', GROUP.west); st('C1', GROUP.west); st('C2', GROUP.east); st('B', GROUP.east); st('L', GROUP.east); st('W', GROUP.east);
    const casts = { M: st('M', GROUP.M), T: st('T', GROUP.T), koishi: lamp.add(caster([-11.2, 1.72], 0.17, 0.42, { group: GROUP.west, top: 0.5, pow: 3 })), her: lamp.add(caster([0, 0], 0.2, 1, { k: 0 })) };
    const world = new World(ctx, lamp, moon, casts);

    for (const op of (params.get('ops') ?? '').split(',').filter(Boolean)) { const nx = apply(s, op); if (!nx) throw new Error(`a4s2: cannot do ${op}`); s = nx; }
    world.apply(s, false); stones.show(s, false);
    (globalThis as Record<string, unknown>).__steles = { world, stones, get s() { return s; }, jump(ops: string[]) { s = start(); for (const op of ops) { const nx = apply(s, op); if (!nx) throw new Error(`cannot do ${op}`); s = nx; } world.apply(s, false); stones.show(s, false); stones.moved(); } };
    const sun = new Vector3();
    ctx.onUpdate((dt) => {
      world.update(dt); stones.ride(); if (world.busy) stones.moved(); corner.visible = world.s > 2.2;
      SKY.uHour.value.w = horizonOf(ctx.cam);
      const p = ctx.player.pos; sun.copy(world.moonPos).sub(p); const yaw = (Math.atan2(sun.x, sun.z) * 180) / Math.PI, pitch = Math.max(14, Math.min(60, (Math.atan2(sun.y - 0.5, Math.hypot(sun.x, sun.z)) * 180) / Math.PI));
      if (Math.abs(ctx.mood.num('sunYaw') - yaw) > 1.5 || Math.abs(ctx.mood.num('sunPitch') - pitch) > 1.5) ctx.mood.set({ sunYaw: yaw, sunPitch: pitch });
    });
    ctx.nav.area([[-40, -20], [40, -20], [40, 25], [-40, 25]], 0);
  },
});
