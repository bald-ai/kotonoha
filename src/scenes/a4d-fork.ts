/**
 * The fork behind IV-2, above the clouds, just after sunrise. 上 goes on to the summit, where a thread of smoke stands. 茶 goes to a house with an open wall
 * and a red parasol, and somebody there has put water on.
 */
import { MOODS } from '../core/mood';
import { fx } from '../fx';
import { bench, house, milestone, umbrella } from '../kit/arch';
import { fork, hill } from './fork';

export default fork({
  id: 'a4d-fork', signs: { road: '上', detour: '茶' }, pal: 'steles', season: 'winter',
  mood: { ...MOODS.dawn, skyLow: '#ffc9a2', skyHigh: '#8fa3e0', fog: '#ffe2cf', light: '#fff0dc', shade: '#a9a3d8', snow: 0.75, snowfall: 0.06, wind: 0.35, sunYaw: 170, sunPitch: 18, cast: 0.9, disc: 1, discX: 0.36, discY: 0.62, discR: 0.075, fogNear: 18, fogFar: 90, mist: 0.75, mistTop: 0.2, horizon: 0.44 },
  fox: ['sniff', 'proud'], loops: { wind: 0.3, birds: 0.2 }, line: 'fork.a4d',
  dress({ ctx, st, n }) {
    n.yama([20, -6, -80], { w: 50, h: 21, seed: 5 }); n.ridge([-28, -8, -60], { w: 50, h: 11, trees: 0, seed: 8, color: '#8f93c4' });
    n.cloud([15, 0.4, -46], { w: 30, bars: 2 }); n.cloud([-9, 2.6, -60], { w: 26, bars: 2 }); // three countries lie under a sea of cloud
    for (const [y, z, c, s] of [[-1.6, -58, '#f3d3cf', 3], [-3.4, -44, '#fbe6d8', 5], [-5.0, -32, '#fff3e6', 8]] as const) hill(st, Array.from({ length: 15 }, (_, i) => [-52 + i * 7.6, y + 1.1 * Math.sin(i * 1.9 + s) + 0.8 * Math.sin(i * 0.8 + s * 2)] as const), z, c, { y: -14, kind: 'matte', seed: s });
    st.put(house, { floors: 1, width: 3.6, depth: 3.0, roof: 'eaves', cover: 'straw', front: 'shop', wall: 'wood', snow: 0.12, seed: 2 }, [-8.0, -7.6], 0.26, { block: false });
    const g = st.geo('built'); umbrella(g, { r: 1.25, color: '#c5472e', handle: 2.6, pal: st.pal }).part.rotZ(0.07).move(-4.5, 1.5 + 2.55, -4.4); st.put(bench, { style: 'wood', width: 1.6 }, [-4.4, -4.0], 0.12, { block: false });
    st.put(milestone, { old: true, height: 2.3 }, [6.7, -1.6], -0.2, { block: false }); st.put(milestone, { old: true, height: 1.8 }, [9.4, -1.9], -0.3, { block: false });
    n.pine([-2.5, -7.4], { h: 4.3, lean: 0.25, seed: 4 }); n.rock([3.6, -2.0], { r: 0.7, seed: 3 }); n.rock([-5.0, 2.3], { r: 0.55, seed: 11 }); n.rock([-9.2, 2.9], { r: 0.8, seed: 5 }); void ctx;
  },
  async hint(ctx) { while (!ctx.gone) { fx.smoke([-7.4, 5.5, -6.4], { n: 2, size: 0.8 }); await ctx.wait(1.6); } },
});
