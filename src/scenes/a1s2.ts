/**
 * I-2, "Two Who Never Met": the shrine of sun and moon. A written word becomes a switch.
 * Numbers: a1s2.data.ts · what stands here: a1s2.place.ts
 */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { AT, LIGHT, TERRACE, WALK } from './a1s2.data';
import { buildPlace } from './a1s2.place';
import { Sky } from './a1s2.sky';

const CALM = { ...MOODS.day, disc: 0, leaves: 0, wind: 0.2, fogNear: 30, fogFar: 160 };
export const SKIES = {
  none: { ...CALM, sunYaw: 0, sunPitch: 70 },
  day: { ...CALM, sunYaw: LIGHT.sun, sunPitch: LIGHT.pitch },
  night: { ...CALM, ...MOODS.moonNight, disc: 0, sunYaw: LIGHT.moon, sunPitch: LIGHT.pitch },
};

export default defineScene({
  id: 'a1s2', title: 'Two Who Never Met',
  words: ['日', '月', '火', '水', '明'],
  base: 'manual',
  mood: SKIES.none,
  shots: {
    main: { look: [0, 4.4, -5], yaw: 0, pitch: 11.3, fov: 31, frame: [43.2, 24.3] },
    crane: { look: [0, 0, 4], yaw: 0, pitch: 46, fov: 30, frame: [31.6, 17.8] },
    mirror: { look: [0, 8.6, -12.6], yaw: 0, pitch: 2, frame: [16, 9] },
    step: { look: [0, 3, -11], yaw: 34, pitch: 9, frame: [22, 12.4] },
  },
  spawns: { south: { at: [-15.5, 0, 9.5], yaw: 70 }, gate: { at: [0, TERRACE, -11.5], yaw: 0 } },
  next: ['a1s3'],

  async build(ctx) {
    const sky = new Sky(ctx, this.shots.main);
    (globalThis as Record<string, unknown>).__sky = sky;
    await buildPlace(ctx);
    ctx.nav.area(WALK.yard, 0);
    ctx.nav.ramp([0, 0, -7.2], [0, TERRACE, -9.3], 4.4);
    ctx.nav.area(WALK.terrace, TERRACE);
    for (const k of ['day', 'night'] as const) ctx.nav.block({ x: AT[k][0], z: AT[k][2], r: 0.8 });
    ctx.nav.block({ x: AT.cup[0], z: AT.cup[2], r: 0.4 }); ctx.nav.block({ x: AT.fire[0], z: AT.fire[2], r: 0.45 });
    ctx.nav.block({ x: AT.cat[0], z: AT.cat[2], r: 1 }); ctx.nav.block({ x: AT.rock[0], z: AT.rock[2], r: 1.2 }); ctx.nav.block({ x: AT.look[0], z: AT.look[2], r: 0.5 });
  },
});
