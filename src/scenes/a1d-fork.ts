/**
 * The fork behind I-4, in the last light over the terraces. 山 goes round the corner to the gate; 犬 goes up under the red maple. The long round hill behind it
 * has two small bumps, like folded ears. Nobody says anything about it. The fox reads the upper sign with its nose and prefers to stand behind her.
 */
import { MOODS } from '../core/mood';
import { fork, hill } from './fork';

export default fork({
  id: 'a1d-fork', signs: { road: '山', detour: '犬' }, pal: 'terraces', season: 'autumn',
  mood: { ...MOODS.goldenHour, skyLow: '#ffc069', skyHigh: '#a5789a', fog: '#ffd9ae', sunYaw: 168, sunPitch: 20, cast: 0.9, wind: 0.5, leaves: 0.5, discX: 0.42, discY: 0.80, discR: 0.06, fogNear: 14, fogFar: 70, mist: 0.8, mistTop: 0.5, horizon: 0.5 },
  fox: ['wary', 'offended'], loops: { crickets: 0.4, wind: 0.25 }, line: 'fork.a1d',
  dress({ n, st }) {
    // far: the mountain she is climbing, right behind its sign, and the hill that has been a hill all day
    n.yama([21, -4, -84], { w: 46, h: 21, seed: 3 }); n.ridge([26, -4, -50], { w: 62, h: 4.6, seed: 4 });
    hill(st, [[-46, 3.5], [-34, 5.6], [-24, 6.9], [-14, 7.2], [-6, 6.5], [-0.5, 5.6], [1.7, 5.75], [2.7, 6.9], [4.0, 6.5], [4.9, 5.65], [6.8, 5.5], [7.6, 6.5], [8.8, 6.0], [9.7, 4.9], [13, 3.7], [18, 2.0], [26, 0.2], [36, -2]], -46, '#b8663f');
    n.cloud([17, 5.5, -60], { w: 24, bars: 3 }); n.cloud([1, 1.2, -40], { w: 13, bars: 2 }); n.geese([4, 13, -50], { count: 7, spread: 7 });
    // the way up: one great maple leans over the stairs
    n.maple([-7.4, -4.2], { h: 6.6, lean: 0.24, tint: 'red', wide: 1.25, seed: 4 }); n.maple([-10.6, -1.4], { h: 4.4, tint: 'gold', seed: 9 }); n.pine([-3.4, -7.6], { h: 5.2, lean: -0.2, seed: 3 });
    for (const [x, z, h] of [[-9.6, 2.6, 0.9], [-8.7, 3.1, 0.7], [6.0, -1.7, 1.0], [6.9, -1.9, 0.8], [5.2, -2.1, 0.75]] as const) n.pampas([x, z], { h: h * 1.5 });
    n.rock([3.6, -1.9], { r: 0.75, seed: 3 }); n.rock([4.6, -2.0], { r: 0.42, seed: 6 }); n.rock([-5.2, 2.2], { r: 0.5, seed: 11 });
    n.meadow([[-9, 6], [-1.2, 5], [-2.4, 3.2], [-8, 2.6]], 60, { h: 0.34 }); n.meadow([[2.8, 7], [9, 6.5], [9, 3], [4, 3.4]], 70, { h: 0.34 });
  },
});
