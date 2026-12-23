/**
 * GALLERY of the stage kit: one composed place, to see whether the kit makes pictures. #scene=kitstage
 * Every prop on its own plinth: #scene=kitprops (_kit_stage_props.ts). Contact sheet: node tools/shot.mjs --script src/scenes/_kit_stage.json
 */
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import type { Shot } from '../core/camera';
import * as A from '../kit/arch';
import { Stage, sheet, stream } from '../kit/stage';

const main: Shot = { look: [0, 2.2, 0], yaw: 0, pitch: 11, fov: 22, frame: [21, 11.8], follow: 0.4, limit: [-3, -2, 3, 2] };

const shots: Record<string, Shot> & { main: Shot } = { main, far: { ...main, frame: [34, 19], look: [0, 3, -4] }, gate: { ...main, look: [5.2, 3.4, -4], frame: [10, 5.6], pitch: 7 } };

function trailhead(ctx: SceneCtx): void {
  const W = { m: ctx.ch('山'), r: ctx.ch('川'), t: ctx.ch('木'), g: ctx.ch('門') }, st = new Stage(ctx, { shot: main }), P = st.pal;
  const water = -0.9, L = st.lens;
  // The near ground, left bank and the high ground of the gate. The brook runs between them.
  const near = st.land([[-14, 13], [4, 13], [14, 12], [14, 5.5], [6.5, 4.6], [1.5, 3.2], [-3, 3.6], [-7, 2.4], [-14, 2.6]], { y: 0, side: 'bank', drop: 1.6 });
  const high = st.land([[14, 5], [9.6, 4], [6, 2.2], [3.4, -0.6], [3.6, -5], [7, -7.4], [14, -7]], { y: 1.7, side: (x) => (x < 7.5 ? 'rock' : 'wall'), drop: 3.2 });
  st.land([[-14, 0.6], [-9.4, 0.2], [-5.6, -1], [-3.6, -4], [-5, -8], [-14, -9]], { y: 0.35, side: 'rock', drop: 2.4 });
  st.land([[-15, -4], [-10.5, -4.4], [-6.6, -6.4], [-6, -10], [-15, -13]], { y: 1.35, side: 'wall', drop: 1.3, color: P.ground.turf2 });
  st.land([[-16, -7.4], [-11.5, -8], [-8.2, -10], [-9, -14], [-16, -15]], { y: 2.4, side: 'wall', drop: 1.4 });
  sheet(st.geo('water'), stream([[-1.2, -20], [-0.6, -9], [-0.2, -3], [-3, 0.6], [-9, 1.6], [-16, 1.4]], { width: 7, level: water }), { word: W.r });
  // Low hills close the valley.
  st.land([[-9, -15], [0, -17], [9, -15.5], [20, -17], [20, -26], [-9, -26]], { y: -0.1, side: 'bank', drop: 1.2, walk: false, into: 'far-ground', color: P.ground.turf2 });
  // The way: from the lens up to the gate.
  st.trail([[-3, 12], [-0.6, 8.6], [1.4, 5.8]], { width: 1.7 });
  st.steps([[1.2, 6.2], [2.6, 3.8], [4.2, 1.6], [5, 0]], near, high, { width: 2.5 });
  st.put(A.torii, { height: 4.9, style: 'dark', word: W.g }, [5.9, -1.9], -0.28);
  st.put(A.stoneLantern, { word: W.g }, [8.7, 0.4], -0.3); st.put(A.stoneLantern, { word: W.g, height: 1.7 }, [3.4, 6.4], 0.2);
  // Three stones on the left: what they name stands behind them.
  const stones = [['point', -7.0, 5.6, 2.3, W.m], ['slab', -4.9, 6.2, 1.9, W.r], ['tall', -3.1, 6.8, 1.7, W.t]] as const;
  for (const [shape, x, z, height, word] of stones) st.put(A.signStone, { shape, height, word, seed: Math.round(-x * 3) }, [x, z], 0.16);
  st.bridge(A.archBridge, { width: 1.5, style: 'dark', word: W.r }, [-6.5, -2.4], [5.4, -3], { y: 0.75 });
  st.put(A.shrine, { word: W.t }, [-9.4, -7.2], 0.5); st.put(A.milestone, {}, [-1, 9.6], 0.2);
  // Stand-in peaks until the nature kit brings the real ones.
  const far = st.geo('far'); for (const [sx, r, h] of [[0.27, 9, 15], [0.41, 13, 25], [0.55, 9.5, 17]] as const) { const p = L.at(sx, 0.56, 78); far.cone(r, h, { sides: 7, rings: 4, color: '#5a7fa8', kind: 'stone', word: W.m }).noise(1.1, 0.22, sx * 10).gradient('#cfdccf', '#4d74a6', 'y', 0.05, 0.6).smooth(26).move(p[0], p[1] - 3, p[2]); }
  st.done();
}

export default defineScene({
  id: 'kitstage', title: 'Stage kit', words: ['山', '川', '木', '門'],
  mood: { ...MOODS.goldenHour, sunYaw: 164, sunPitch: 34, leaves: 0.2 },
  shots,
  spawns: { start: { at: [5.7, 1.7, -0.9], yaw: 200 } },
  build(ctx) { trailhead(ctx); },
});
