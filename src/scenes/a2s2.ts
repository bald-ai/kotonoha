/**
 * II-2 · Ask the Water Nicely (the Echo Pools). Spec: docs/acts/act2.md §3.
 * Spell a word in hiragana and the thing rises out of the water, needed or not. Kanji are the cure for vagueness.
 */
import { defineScene, type SceneCtx } from '../core/scene';
import { PoolWater } from '../game/pool/water';
import { stage } from '../game';
import { dress } from './a2s2.dress';
import { flame } from './a2s2.flame';
import { NIGHT, Play } from './a2s2.play';
import { buildPlace, CUP, POOL, WATER } from './a2s2.place';

export default defineScene({
  id: 'a2s2',
  title: 'Ask the Water Nicely',
  words: ['あめ', '雨', 'かみ', 'て', 'はし', '木', '橋', 'かさ', 'おりがみ', 'はな'],
  base: 'manual',
  mood: NIGHT,
  shots: {
    main: { look: [-5, 1.6, 0], yaw: 7, pitch: 15, fov: 20, frame: [26.6, 14.96], follow: 0.85, limit: [-7, -1.5, 10.2, 1.5] },
    /** The small bowl and everybody who wants something of it: while the wishes are small, there is nothing else. */
    near: { look: [-11.8, 0.9, 3.45], yaw: 7, pitch: 18, fov: 20, frame: [10.9, 6.13], follow: 0.35, limit: [-12.6, 2.6, -9.2, 4.6] },
    wide: { look: [1, 2.2, 0], yaw: 7, pitch: 15, fov: 20, frame: [44, 24.7] },
    cup: { look: [-11.6, -0.30, 4.0], yaw: 7, pitch: 23, fov: 20, frame: [7.4, 4.16], near: false }, // her spelling board covers the lower third: the bowl stands above it, she beside it; nearer, one of the two would be cut off
    cupup: { look: [-11.55, 0.86, 3.8], yaw: 7, pitch: 21, fov: 20, frame: [6.1, 3.43], near: false },
    moonpool: { look: [1.8, -2.1, -1], yaw: 7, pitch: 16, fov: 20, frame: [25, 14], near: false },
    hand: { look: [1.8, 1.9, -1], yaw: 7, pitch: 13, fov: 20, frame: [26, 14.6] },
    poolfar: { look: [6.2, -1.9, -1], yaw: 7, pitch: 16, fov: 20, frame: [32.4, 18.2], near: false }, // in the rain she calls from under the stone table on the far bank: the two pictures of the pool with her in them
    handfar: { look: [6.2, 1.7, -1], yaw: 7, pitch: 13, fov: 20, frame: [32.4, 18.2] },
    lanes: { look: [-2.5, 0.55, -2.9], yaw: 7, pitch: 31, fov: 20, frame: [14.6, 8.2] },
    lanes2: { look: [5.6, 0.55, -2.9], yaw: 7, pitch: 31, fov: 20, frame: [14.6, 8.2] },
    board: { look: [-6.7, 1.15, -1.0], yaw: 7, pitch: 17, fov: 20, frame: [8.6, 4.84] },
    file: { look: [3.5, 1.45, -3.2], yaw: 7, pitch: 14, fov: 20, frame: [21.4, 12.04] }, // from board to board, and she on the far bank who watches them
    bridge: { look: [2.7, 1.1, -3.4], yaw: 7, pitch: 12, fov: 20, frame: [21.6, 12.15] },
  },
  spawns: { boat: { at: [-4.6, 0, 8.2], yaw: -140 }, theatre: { at: [18, 0, -1], yaw: -90 } },
  async build(ctx) {
    const W = { ame: ctx.ch('あめ'), rain: ctx.ch('雨'), kami: ctx.ch('かみ'), te: ctx.ch('て'), hashi: ctx.ch('はし'), ki: ctx.ch('木'), bridge: ctx.ch('橋'), kasa: ctx.ch('かさ'), ori: ctx.ch('おりがみ'), hana: ctx.ch('はな') };
    const g = stage(ctx, { fox: 'bag', warm: '雨紙花木喬橋手大あめてかみはしをくださいおり' });
    await ctx.breathe(); await buildPlace(ctx, W); const d = await dress(ctx, g, W); await ctx.breathe();
    const moon = new PoolWater(ctx, { at: [POOL.x, WATER, POOL.z], r: POOL.r * 1.02, word: W.te, moon: [0.40, -0.24, 0.17] }), cup = new PoolWater(ctx, { at: [CUP.x, CUP.y + 0.06, CUP.z], r: CUP.r, word: W.ame });
    await ctx.breathe(); const p = await new Play(ctx, g, W, d, { cup, moon }).build(); plays.set(ctx, p); flame(ctx, [p.cup, p.moon]);
  },
  early: true,
  start(ctx) { plays.get(ctx)!.start(); },
});
const plays = new WeakMap<SceneCtx, Play>();
