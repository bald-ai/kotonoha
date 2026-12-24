/**
 * The fork behind II-F: the last rockets are gone, the storm is there. ゆき goes up to the pylons of the cable car, where the rain turns white. 雨 goes to a
 * crooked house on a rock with a light on, and in its chimney somebody cooks weather.
 */
import { audio } from '../audio/index.ts';
import { MOODS } from '../core/mood';
import { cableLine, house, pylon } from '../kit/arch';
import { fork } from './fork';

export default fork({
  id: 'a2e-fork', signs: { road: 'ゆき', detour: '雨' }, pal: 'ferry', season: 'autumn',
  mood: { ...MOODS.rainNight, skyLow: '#5c7796', skyHigh: '#1b2747', fog: '#5d7893', light: '#8ea9c4', shade: '#33475f', rain: 0.65, wind: 0.8, fogNear: 12, fogFar: 66, mist: 0.75, mistTop: 0.8, horizon: 0.42, sunYaw: 150, sunPitch: 40, cast: 0.4 },
  fox: ['shiver', 'shake'], loops: { rain: 0.6, wind: 0.5 }, line: 'fork.a2e',
  dress({ ctx, st, n }) {
    n.ridge([22, -4, -50], { w: 60, h: 12, seed: 4 }); n.ridge([-24, -4, -46], { w: 56, h: 8, seed: 7 }); n.cloud([-13, 13.4, -44], { w: 25, bars: 3, color: '#55658a' }); n.cloud([10, 11.2, -40], { w: 18, bars: 2, color: '#6b7ea0' });
    st.put(house, { floors: 2, width: 3.0, depth: 3.0, roof: 'gable', cover: 'bark', front: 'home', wall: 'wood', seed: 4 }, [-6.9, -7.3], 0.32, { block: false, scale: 0.86 });
    st.put(house, { floors: 1, width: 2.0, depth: 2.2, roof: 'gable', cover: 'straw', front: 'closed', wall: 'wood', seed: 6 }, [-9.6, -6.0], 0.6, { block: false, scale: 0.8 });
    const a = st.put(pylon, { height: 8.5 }, [8.6, -1.6, -13], -0.4, { block: false }), b = st.put(pylon, { height: 7 }, [17, 4.5, -36], -0.4, { block: false }), g = st.geo('far-line'); cableLine(g, a.at.b, b.at.b, { sag: 1.1 }); { // one small cabin on its way up, with a light in it
      const p = [12.2, 8.6, -23] as const; g.group(() => { g.box(1.5, 1.1, 1.1, { color: '#a5452f', kind: 'wood' }); g.box(1.1, 0.5, 1.14, { color: '#ffdf9a', kind: 'emissive' }).move(0, 0.42, 0); g.box(1.7, 0.16, 1.3, { color: '#3a3548', kind: 'wood' }).move(0, 1.1, 0); g.beam([0, 1.2, 0], [0, 2.0, 0], 0.08, 0.08, { color: '#2a2838', kind: 'metal' }); }).move(p[0], p[1] - 2.0, p[2]); ctx.light([p[0], p[1] - 1.4, p[2] + 0.8], { r: 1.6 }); } cableLine(g, a.at.a, [23, 7.5, 6], { sag: 1.6 });
    n.pine([-4.0, -7.4], { h: 5.4, lean: 0.35, seed: 5 }); n.pine([-11.4, -2.2], { h: 6.2, lean: 0.3, seed: 8 }); n.rock([3.4, -1.9], { r: 0.8, seed: 3 }); n.rock([-5.0, 2.3], { r: 0.55, seed: 11 });
    for (const [x, z] of [[-9.0, 3.0], [-8.2, 3.6], [6.2, -1.6], [5.2, 5.4]] as const) n.pampas([x, z], { h: 1.4 }); n.meadow([[-9, 6], [-1.2, 5], [-2.4, 3.2], [-8, 2.6]], 70, { h: 0.42 }); void ctx;
  },
  async hint(ctx) { // far lightning behind the house: one slow breath of light, never a flash
    await ctx.wait(1.2); const low = '#5c7796', fog = '#5d7893';
    while (!ctx.gone) { void ctx.mood.to({ skyLow: '#b9cbe0', fog: '#8fa8c2' }, 0.5); await ctx.wait(0.6); void ctx.mood.to({ skyLow: low, fog }, 1.8); await ctx.wait(1.6); audio.sfx('drum', { gain: 0.3, pan: -0.5, pitch: -14 }); await ctx.wait(11); }
  },
});
