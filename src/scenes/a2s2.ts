/**
 * II-2 · Ask the Water Nicely (the Echo Pools). Spec: docs/acts/act2.md §3.
 * Spell a word in hiragana and the thing rises out of the water, needed or not. Kanji are the cure for vagueness.
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { PoolWater } from '../game/pool/water';
import { buildPlace, CUP, land, POOL, RIM_L, RIM_R, rimX as rim, WATER } from './a2s2.place';
import type { V2 } from '../kit/geo';

export default defineScene({
  id: 'a2s2',
  title: 'Ask the Water Nicely',
  words: ['あめ', '雨', 'かみ', 'て', 'はし', '木', '橋', 'かさ', 'おりがみ', 'はな'],
  mood: { ...MOODS.moonNight, wind: 0.25, mist: 0.25, mistTop: -0.4, discX: 1.02, discY: 0.80, discR: 0.085, fogNear: 16, fogFar: 60 },
  shots: {
    main: { look: [-5, 1.6, 0], yaw: 7, pitch: 15, fov: 20, frame: [28, 15.75], follow: 0.85, limit: [-7, -1.5, 9, 1.5] },
    wide: { look: [1, 2.2, 0], yaw: 7, pitch: 15, fov: 20, frame: [44, 24.7] },
    cup: { look: [-11.4, 0.75, 4.3], yaw: 7, pitch: 23, fov: 20, frame: [6, 3.4] },
    moonpool: { look: [2, 1.5, -1], yaw: 7, pitch: 16, fov: 20, frame: [24, 13.5] },
    bridge: { look: [1.5, 1.2, -4], yaw: 7, pitch: 12, fov: 20, frame: [19, 10.7] },
  },
  spawns: { boat: { at: [-4.6, 0, 8.2], yaw: -140 }, theatre: { at: [18, 0, -1], yaw: -90 } },
  async build(ctx) {
    const W = { ame: ctx.ch('あめ'), rain: ctx.ch('雨'), kami: ctx.ch('かみ'), te: ctx.ch('て'), hashi: ctx.ch('はし'), ki: ctx.ch('木'), bridge: ctx.ch('橋'), kasa: ctx.ch('かさ'), ori: ctx.ch('おりがみ'), hana: ctx.ch('はな') };
    await buildPlace(ctx, W);
    new PoolWater(ctx, { at: [POOL.x, WATER, POOL.z], r: POOL.r * 1.02, word: W.te, moon: [0.12, -0.22, 0.17] });
    new PoolWater(ctx, { at: [CUP.x, CUP.y + 0.06, CUP.z], r: CUP.r, word: W.ame });
    // the lower water: runs out of the bowl towards the viewer
    const w = ctx.geo(9);
    w.sheet(8, 24, (u, v) => { const z = 23 - v * 18.4, a = rim(RIM_L, z) - 0.8, b = rim(RIM_R, z) + 0.8; return [a + (b - a) * u, WATER - 0.05, z]; }, { kind: 'water', color: '#27407a', word: W.te, line: 'thin' });
    ctx.add(w, { shadow: false });
    const inset = (rim: readonly V2[], d: number) => rim.filter(([, z]) => z > -7.5 && z < 12).map(([x, z]) => [x + d, z] as V2);
    ctx.nav.area([[-20, -7.5], ...inset(RIM_L, -0.45), [-20, 12]], land);
    ctx.nav.area([...inset(RIM_R, 0.45), [21, 12], [21, -7.5]], land);
  },
});
