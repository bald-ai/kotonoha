/** 1-5 · The Gate Has a Question. Spec: docs/acts/act1.md §6. The gate itself: a1s5-gate.ts. */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { buildLand } from './a1s5-land';
import { Gate } from './a1s5-gate';

export default defineScene({
  id: 'a1s5', title: 'The Gate Has a Question',
  words: ['門', '口', '耳', '手', '問', '聞', '間', '開', '好'],
  base: 'manual',
  mood: { ...MOODS.goldenHour, sunYaw: -34, sunPitch: 24 },
  shots: {
    main: { look: [0, 8.4, -8], yaw: 0, pitch: 2, fov: 36, frame: [58, 33.4] },
    near: { look: [0, 8.2, -8], yaw: 0, pitch: -3, fov: 40, frame: [48, 27] },
    face: { look: [0, 8, -8], yaw: 0, pitch: -4, fov: 32, frame: [24, 13.5] },
    valley: { look: [0, 7, -30], yaw: 0, pitch: 6, fov: 32, frame: [60, 34] },
    road: { eye: [0, 1.6, 10.4], look: [0, 7.6, -8], fov: 52, parallax: 0 },
    gap: { eye: [0, 1.7, -5.6], look: [0, 2.0, -7.4], fov: 40, parallax: 0, slide: 0.42 },
  },
  spawns: { road: { at: [0, 0, 11], yaw: 180 } },
  async build(ctx) {
    await buildLand(ctx);
    const gate = new Gate({ word: ctx.ch('門') });
    ctx.scene.add(gate.body.mesh); ctx.castStill.add(gate.body.shadow);
    ctx.own(gate);
    ctx.onUpdate((dt) => { gate.update(dt); if (gate.moved) { gate.moved = false; ctx.app.shadows.dirty = true; } });
    (globalThis as unknown as { gate: Gate }).gate = gate;
    ctx.nav.area([[-19, 14.8], [19, 14.8], [19, -6.4], [-19, -6.4]], 0);
  },
});
