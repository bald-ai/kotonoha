/**
 * The fork behind III-1: night, snow, the first street lamps. 人 goes down to where the people are. 本 goes up to a tall dark house with one window, and on the
 * post hangs an umbrella that somebody forgot.
 */
import { MOODS } from '../core/mood';
import { farTown, house, poleLantern, umbrella } from '../kit/arch';
import { fork } from './fork';

export default fork({
  id: 'a3c-fork', signs: { road: '人', detour: '本' }, pal: 'cableCar', season: 'winter',
  mood: { ...MOODS.snowNight, skyLow: '#54588f', skyHigh: '#121a40', fog: '#666a9f', light: '#9aa8dc', shade: '#383f78', glow: 1.15, snow: 1, snowfall: 0.7, wind: 0.25, sunYaw: 158, sunPitch: 32, disc: 1, discX: 0.52, discY: 0.87, discR: 0.07, melt: 1, fogNear: 13, fogFar: 80, mist: 0.75, mistTop: 0.5, horizon: 0.4 },
  fox: ['tilt', 'peep'], loops: { snow: 0.6, wind: 0.25 }, line: 'fork.a3c',
  dress({ st, n }) {
    st.put(farTown, { n: 34, width: 38, rows: 5, rise: 1.9, snow: true, lit: 0.95 }, [15, -7.5, -30], 0, { into: 'far-town', block: false }); n.ridge([-20, -4, -50], { w: 60, h: 12, seed: 6 }); n.ridge([26, -4, -56], { w: 60, h: 15, seed: 9 });
    st.put(house, { floors: 2, width: 3.6, depth: 3.4, roof: 'gable', cover: 'tile', front: 'closed', wall: 'wood', snow: 0.3, seed: 3 }, [-6.6, -7.4], 0.25, { block: false, scale: 1.1 });
    st.put(poleLantern, { style: 'twin', height: 3.1 }, [5.4, -0.9]); st.put(poleLantern, { style: 'twin', height: 3.1 }, [10.6, -1.9]);
    // forgotten: one leans at the post, one stands in the snow, one is up in the fir
    const g = st.geo('built'); for (const [x, y, z, k, c, rz, rx] of [[0.62, 0.92, -0.05, 0, '#b8452f', 0.32, 0.1], [2.9, 0.62, 0.0, 0.75, '#3f6f95', -0.55, 0.5], [-9.3, 5.0, -2.4, 1, '#d9a13f', 0.9, 0.3]] as const) umbrella(g, { open: k, color: c, pal: st.pal }).part.rotX(rx).rotZ(rz).move(x, y, z);
    n.fir([-9.6, -3.0], { h: 4.9, seed: 2 }); n.fir([-3.2, -6.6], { h: 3.4, seed: 6 }); n.fir([-10.6, 3.2], { h: 3.4, seed: 9 }); n.rock([3.8, -2.0], { r: 0.65, seed: 3 }); n.rock([-5.0, 2.3], { r: 0.55, seed: 11 });
  },
});
