/**
 * I-2, "Two Who Never Met": the shrine of sun and moon. A written word becomes a switch.
 * Numbers: a1s2.data.ts · what stands here: a1s2.place.ts
 */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { AT, BACK, LIGHT, TERRACE, WALK } from './a1s2.data';
import { buildPlace } from './a1s2.place';
import { Sky } from './a1s2.sky';

const CALM = { ...MOODS.day, disc: 0, leaves: 0, wind: 0.2, fogNear: 30, fogFar: 160 };
export const SKIES = {
  none: { ...CALM, sunYaw: 0, sunPitch: 62, cast: 0 },
  day: { ...CALM, sunYaw: LIGHT.sun, sunPitch: LIGHT.pitch, cast: 1 },
  night: { ...CALM, night: 1, glow: 1, ink: '#090d18', ambient: '#34486e', key: '#7d92bb', fog: '#8fa6cf', sunYaw: LIGHT.moon, sunPitch: LIGHT.pitch, cast: 1 },
  both: { ...CALM, sunYaw: 0, sunPitch: 58, cast: 0, split: 1, glow: 1, ambient: '#34486e', key: '#7d92bb' },
};

export default defineScene({
  id: 'a1s2', title: 'Two Who Never Met',
  words: ['日', '月', '火', '水', '明'],
  base: 'manual',
  mood: SKIES.none,
  shots: {
    main: { look: [0, 3.85, -4], yaw: 0, pitch: 10, fov: 28, frame: [37, 20.8], parallax: 0.6 },
    crane: { look: [0, 0, 3.4], yaw: 0, pitch: 46, fov: 28, frame: [29.4, 16.5] },
    mirror: { look: [0, 8.4, BACK], yaw: 0, pitch: 2, fov: 24, frame: [17, 9.6] },
    step: { look: [0, 2.9, BACK + 1.6], yaw: 34, pitch: 9, fov: 24, frame: [21, 11.8] },
  },
  spawns: { south: { at: AT.spawn, yaw: 70 }, gate: { at: [0, TERRACE, BACK + 1.6], yaw: 0 } },
  next: ['a1s3'],

  async build(ctx) {
    const sky = new Sky(ctx, this.shots.main);
    (globalThis as Record<string, unknown>).__sky = sky; (globalThis as Record<string, unknown>).__skies = SKIES;
    await buildPlace(ctx);
    ctx.nav.area(WALK.yard, 0);
    ctx.nav.ramp([0, 0, BACK + 5.9], [0, TERRACE, BACK + 3.7], 4.8);
    ctx.nav.area(WALK.terrace, TERRACE);
    for (const k of ['day', 'night'] as const) ctx.nav.block({ x: AT[k][0], z: AT[k][2], r: 0.8 });
    ctx.nav.block({ x: AT.cup[0], z: AT.cup[2], r: 0.4 }); ctx.nav.block({ x: AT.fire[0], z: AT.fire[2], r: 0.45 });
    ctx.nav.block({ x: AT.cat[0], z: AT.cat[2], r: 1 }); ctx.nav.block({ x: AT.rock[0], z: AT.rock[2], r: 1.2 }); ctx.nav.block({ x: AT.look[0], z: AT.look[2], r: 0.5 });
  },
});
