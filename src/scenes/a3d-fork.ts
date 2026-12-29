/**
 * The fork behind III-4: deep snow above the market, whose lamps are still lit down there. 庭 goes on through the garden gate. 車 goes up into the dark, where
 * a bridge with high arches crosses the sky, and a small white cloud goes up now and then.
 */
import { audio } from '../audio/index.ts';
import { MOODS } from '../core/mood';
import { fx } from '../fx';
import { farTown, gardenGate } from '../kit/arch';
import { fork } from './fork';

/** Where the little engine stands, far away on its bridge. */
const ENGINE = [-12.6, 7.55, -50] as const;
export default fork({
  id: 'a3d-fork', signs: { road: '庭', detour: '車' }, pal: 'market', season: 'winter',
  mood: { ...MOODS.snowNight, skyLow: '#4d5590', skyHigh: '#0f1639', fog: '#5a669f', light: '#93a9dd', shade: '#33427c', glow: 1.1, snow: 1, snowfall: 0.55, wind: 0.2, sunYaw: -132, sunPitch: 36, disc: 0, melt: 1, fogNear: 16, fogFar: 95, mist: 0.7, mistTop: 0.5, horizon: 0.42 },
  fox: ['listen', 'tilt'], loops: { snow: 0.6, wind: 0.2 }, line: 'fork.a3d',
  dress({ ctx, st, n, r }) {
    // below: the town she comes from. Above: a viaduct, and on it one small red thing that breathes
    st.put(farTown, { n: 22, width: 34, rows: 3, rise: 1.3, snow: true, lit: 0.9 }, [14, -10, -38], 0, { into: 'far-town', block: false });
    n.ridge([25, -4, -56], { w: 40, h: 15, seed: 5 }); n.yama([34, -6, -90], { w: 56, h: 30, seed: 2 });
    const g = st.geo('far-bridge'), Y = 8.6, Z = ENGINE[2]; // seven arches, uphill to the left
    for (let i = 0; i < 10; i++) { const x = -34 + i * 5.2, y = Y - 0.09 * (x + 34); g.box(1.0, 22, 1.4, { color: '#6d6a86', kind: 'stone', line: 'thin' }).move(x, y - 22.4, Z); g.sheet(12, 1, (u, v) => { const a = u * Math.PI, X = x + 2.6 - Math.cos(a) * 2.1, h = y - 0.5 - (1 - v) * (1.9 - Math.sin(a) * 1.75); return [X, h, Z + 0.7]; }, { color: '#6d6a86', kind: 'stone', line: 'thin', double: true }); }
    g.beam([-40, Y + 0.54, Z], [16, Y - 4.5, Z], 0.9, 1.9, { color: '#7d7a98', kind: 'stone', line: 'thin' });
    g.group(() => { g.box(2.1, 0.9, 1.0, { color: '#b5452c', kind: 'wood' }).move(0, 0.55, 0); g.box(0.9, 1.5, 1.1, { color: '#8f3324', kind: 'wood' }).move(0.75, 0.55, 0); g.cyl(0.2, 0.26, 0.8, { sides: 10, color: '#2c2a3a', kind: 'metal' }).move(-0.65, 1.4, 0); for (const x of [-0.6, 0.1, 0.8]) g.cyl(0.34, 0.34, 0.2, { sides: 12, color: '#2c2a3a', kind: 'metal' }).rotX(Math.PI / 2).move(x, 0.34, 0.6); g.sphere(0.24, { seg: 10, color: '#ffe2a0', kind: 'emissive' }).move(-1.2, 1.0, 0.1); }).rotZ(-0.09).move(ENGINE[0], ENGINE[1] - 0.75, Z + 0.2);
    ctx.light([ENGINE[0] - 1.6, ENGINE[1] + 0.2, Z + 1], { r: 3.2, color: '#ffdf9a' });
    ctx.light([15, -5.4, -31], { r: 20, color: '#ff9e52' }); ctx.light([3.5, -6.2, -34], { r: 14, color: '#ffb469' }); // (the market shines up from below: warm air behind the edge of the snow)
    // the garden gate on the road, and firs that have not been shaken yet
    const gate = st.put(gardenGate, { width: 2.3, height: 2.75, cover: 'bark', snow: 0.3 }, [6.6, -1.4], -0.55, { block: false }); void gate;
    n.fir([-8.4, -4.4], { h: 5.6, seed: 2 }); n.fir([-10.6, -2.6], { h: 4.2, seed: 5 }); n.fir([-3.0, -7.0], { h: 3.6, seed: 6 }); n.fir([10.8, -1.2], { h: 4.6, seed: 8 }); n.fir([-10.4, 3.4], { h: 3.2, seed: 9 });
    n.rock([3.4, -1.9], { r: 0.7, seed: 3 }); n.rock([-5.0, 2.3], { r: 0.55, seed: 11 }); for (const [x, z] of [[-8.6, 3.4], [4.6, 5.6], [5.4, 5.1]] as const) n.pampas([x, z], { h: 1.1 }); void r;
  },
  async hint(ctx) {
    for (let k = 0; !ctx.gone; k++) { // it calls, and waits
      if (k % 3 === 0) audio.sfx('whistle', { gain: 0.16, pan: -0.5, pitch: 3 });
      for (let i = 0; i < 3; i++) { fx.mark('smoke', ENGINE[0] - 0.7, ENGINE[1] + 1.4, ENGINE[2] + 0.6, 0.25, 1.1, 0, { size: 2.4, life: 3.4, color: '#dfe4f6', alpha: 0.8 }); await ctx.wait(0.5); }
      await ctx.wait(4.5);
    }
  },
});
