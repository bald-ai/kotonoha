/**
 * The fork behind II-3: moonlight, the river, paper lanterns that somebody has sent off. にわ goes along the water to a garden wall. 竹 goes in between a
 * thousand upright lines, where something giggles.
 */
import { audio } from '../audio/index.ts';
import { MOODS } from '../core/mood';
import { afloat, fireflies } from '../kit/nature';
import { tiledWall } from '../kit/arch';
import { fork, hill } from './fork';

export default fork({
  id: 'a2d-fork', signs: { road: 'にわ', detour: '竹' }, pal: 'theatre', season: 'summer',
  mood: { ...MOODS.moonNight, skyLow: '#5d83a8', skyHigh: '#152750', fog: '#6b92ad', light: '#a9c6dc', shade: '#2f4d78', disc: 1, discX: 0.375, discY: 0.80, discR: 0.10, sunYaw: 160, sunPitch: 30, cast: 0.9, wind: 0.35, melt: 1, fogNear: 16, fogFar: 140, mist: 0.6, mistTop: 0.3, horizon: 0.4 },
  fox: ['listen', 'peep'], loops: { frogs: 0.25, insects: 0.3, river: 0.3 }, line: 'fork.a2d',
  dress({ ctx, st, n }) {
    for (const [x, z, h, m] of [[-5.0, -5.6, 7.6, 9], [-8.2, -3.6, 8.2, 10], [-10.8, -0.6, 7.4, 8], [-2.6, -7.0, 6.2, 7], [-9.4, -7.4, 8.6, 9]] as const) n.bamboo([x, z], { h, stems: m, spread: h * 0.36, seed: Math.round(-x * 3) });
    hill(st, [[-40, 6], [-26, 6.5], [-12, 4.6], [-2, 2.4], [6, 1.9], [14, 3.2], [24, 5.6], [36, 5.0], [50, 3]], -60, '#5a7f92'); n.cloud([21, 6.6, -46], { w: 18, bars: 2 });
    st.geo('far-water').box(80, 0.02, 40, { color: '#6f9fb8', kind: 'water' }).move(14, -3.6, -27); // the river behind the bank, with the moon in it
    st.put(tiledWall, { length: 7.5, height: 1.5, style: 'plaster' }, [9.6, -2.2], -0.42, { block: false });
    n.willow([5.2, -2.6], { h: 5.4, lean: 0.25, seed: 3 }); n.rock([3.0, -2.6], { r: 0.6, seed: 3 }); n.rock([-5.0, 2.4], { r: 0.5, seed: 11 });
    n.reeds([2.0, -3.6], { h: 1.3, count: 14, w: 1.2 }); n.meadow([[-9, 6], [-1.2, 5], [-2.4, 3.2], [-8, 2.6]], 70, { h: 0.4 }); n.meadow([[2.8, 7], [9, 6.5], [9, 3], [4, 3.4]], 60, { h: 0.36 });
    afloat(ctx, { path: [[26, -3.4, -34], [12, -3.4, -24], [0, -3.4, -26], [-18, -3.4, -36]], count: 11, seconds: 90 }); fireflies(ctx, { at: [-5, 2.8, -1.6], size: [7, 2.2, 4], count: 16 });
  },
  async hint(ctx) { await ctx.wait(1.5); while (!ctx.gone) { audio.sfx('laugh', { who: 'child', gain: 0.18, pan: -0.6, pitch: 5 }); await ctx.wait(9 + 5 * Math.abs(Math.sin(ctx.time))); } },
});
