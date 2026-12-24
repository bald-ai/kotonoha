/**
 * The fork behind IV-2, above the clouds, just after sunrise. 上 goes on to the summit, where a thread of smoke stands. 茶 goes to a house with an open wall
 * and a red parasol, and somebody there has put water on.
 */
import { MOODS } from '../core/mood';
import { fx } from '../fx';
import { bench, house, stele, umbrella } from '../kit/arch';
import { fork } from './fork';

export default fork({
  id: 'a4d-fork', signs: { road: '上', detour: '茶' }, pal: 'steles', season: 'winter',
  mood: { ...MOODS.dawn, skyLow: '#ffc9a2', skyHigh: '#8fa3e0', fog: '#ffe2cf', light: '#fff0dc', shade: '#a9a3d8', snow: 0.75, snowfall: 0.06, wind: 0.35, sunYaw: 170, sunPitch: 18, cast: 0.9, disc: 1, discX: 0.36, discY: 0.62, discR: 0.075, fogNear: 18, fogFar: 90, mist: 0.75, mistTop: 0.2, horizon: 0.44 },
  fox: ['sniff', 'proud'], loops: { wind: 0.3, birds: 0.2 }, line: 'fork.a4d',
  dress({ ctx, st, n }) {
    n.yama([20, -6, -80], { w: 50, h: 21, seed: 5 }); n.ridge([-28, -8, -60], { w: 50, h: 11, trees: 0, seed: 8, color: '#8f93c4' });
    for (const [x, y, z, w, b] of [[-14, -0.6, -40, 30, 3], [10, -1.6, -34, 32, 3], [24, 1.8, -52, 26, 2], [-2, 2.2, -58, 22, 2], [18, -3.0, -26, 24, 2]] as const) n.cloud([x, y, z], { w, bars: b, color: '#fff6ea' });
    st.put(house, { floors: 1, width: 3.6, depth: 3.0, roof: 'eaves', cover: 'straw', front: 'shop', wall: 'wood', snow: 0.12, seed: 2 }, [-6.3, -7.0], 0.3, { block: false });
    const g = st.geo('built'); umbrella(g, { r: 1.25, color: '#c5472e', handle: 2.6, pal: st.pal }).part.rotZ(0.08).move(-9.0, 1.5 + 2.65, -3.2); st.put(bench, { style: 'wood', width: 1.7 }, [-8.7, -2.5], 0.2, { block: false });
    st.put(stele, {}, [7.6, -1.9], -0.3, { block: false }); st.put(stele, {}, [10.6, -1.4], -0.3, { block: false, scale: 0.8 });
    n.pine([-3.0, -7.2], { h: 4.8, lean: 0.3, arm: 0.6, seed: 4 }); n.rock([3.6, -2.0], { r: 0.7, seed: 3 }); n.rock([-5.0, 2.3], { r: 0.55, seed: 11 }); n.rock([-9.2, 2.9], { r: 0.8, seed: 5 }); void ctx;
  },
  async hint(ctx) { while (!ctx.gone) { fx.smoke([-7.0, 4.7, -5.9], { n: 2, size: 0.7 }); await ctx.wait(1.6); } },
});
