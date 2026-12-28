/**
 * IV-2, the numbers. "Local" metres are the plateau at normal size (docs/acts/act4.md §2.1, moved a little so that nothing stands in the mountain's way).
 * She never changes: she is always 1 m tall in the engine. When a stone says that she is small, the WORLD is ten times bigger; as a giant it is a tray
 * garden. Everything that belongs to the world is drawn through one matrix: world = P + S * (local - P).
 */
import type { Shot } from '../core/camera';
import { clamp, fbm2, lerp, noise2, smoothstep, type V2, type V3 } from '../kit/geo';

/** Every change of size turns around this point on the ground. */
export const PIVOT: V2 = [-9.5, 2.7];
export const S_TINY = 10, S_GIANT = 1 / 8;

/** The river runs from the back edge to the front. Its bed is 0.8 m wide; at 川は 大きい the west bank with everything on it slides away. */
export const BED = 0.8;
export const riverX = (z: number): number => -9.3 + (0.55 * Math.sin((z - 2.6) * 0.42) + 0.25 * Math.sin((z - 2.6) * 0.95)) * smoothstep(1.2, 4.5, Math.abs(z - 2.6));
export const WIDTH: Readonly<Record<string, number>> = { 大: 8, '': 0.62, 小: 0.14, 低: 0.5, 高: 0.62 };

export const STONES = {
  A: { at: [-10.62, 2.20], h: 0.90, w: 0.38, c: 0.125 },
  C1: { at: [-10.02, 2.95], h: 0.80, w: 0.33, c: 0.112 },
  C2: { at: [-8.58, 2.95], h: 0.80, w: 0.33, c: 0.112 },
  B: { at: [-7.80, 2.20], h: 0.95, w: 0.39, c: 0.125 },
  L: { at: [-2.0, -0.9], h: 2.65, w: 1.84, c: 0.38 },
  M: { at: [9.0, -1.9], h: 2.85, w: 1.12, c: 0.38 },
  W: { at: [12.3, 4.7], h: 2.65, w: 1.05, c: 0.36 },
  T: { at: [5.3, -4.35], h: 2.7, w: 1.86, c: 0.31 },
} as const satisfies Record<string, { at: V2; h: number; w: number; c: number }>;
export type StoneId = keyof typeof STONES;

/** She comes in on the left of the river's stone and walks round its foot to the water (AT_SEA): the first picture of the place is one stone with one pale word, the sea, and she. */
export const FOX: V2 = [-11.92, 2.46], FOX_EAST: V2 = [-7.02, 2.60], SPAWN: V2 = [-10.34, 3.20], AT_SEA: V2 = [-9.77, 3.01];
/** Places of the small stone. 0..3: closer every time nobody looks, 3 = beside A, in front of the recess. 4: at her knee on the other bank. 5, 6: where there is room when she stands on 3. */
export const KID: readonly V2[] = [[-11.36, 1.72], [-11.42, 2.0], [-11.40, 2.28], [-11.62, 2.56], [-8.05, 3.12], [-9.98, 3.62], [-11.5, 3.35], [-11.10, 2.52]];
export const KOISHI = KID[0];
/** Where the giant sits down: behind the corner, at the edge of the picture. */
export const SEAT: V2 = [-14.0, -2.6];
export const NEEDLE: V3 = [-6.3, 8.5, -7.6], FIR: V3 = [-4.5, 6.2, -4.4];
export const TARN = { at: [17.0, 3.7] as V2, rx: 4.3, rz: 2.5 };

/** The hill that is also the mountain. h, rx, rz for every word; `high` has its own shape (mount.ts). */
export const HILL: V2 = [4.6, -3.6];
export const MOUNT: Readonly<Record<string, { h: number; rx: number; rz: number }>> = { 低: { h: 1.6, rx: 5.0, rz: 3.3 }, '': { h: 3.15, rx: 8.2, rz: 5.0 }, 小: { h: 1.0, rx: 0.42, rz: 0.16 } /* (inside the rice ball: props.ts) */, 大: { h: 4.6, rx: 7.4, rz: 4.8 }, 高: { h: 40, rx: 12, rz: 6.2 } };
export const PEAK = 40;
/** The shoulder just under the summit where she stands between M and the last stone. */
export const LEDGE = { y: PEAK - 1, x0: 3.0, x1: 9.0, z0: -3.3, z1: 0.3 };
/** M rides up with the hill and stands here on the shoulder. */
export const M_TOP: V2 = [7.75, -1.9];
export const MOON_R = 1.75;
/** The last stone stands this high above the shoulder, on a rock of its own. */
export const T_UP = 1.15;

/** Edge of the plateau (local x, z), clockwise from the back left. */
export const EDGE: readonly V2[] = [[-34, -11], [-22, -12.6], [-9.7, -12.8], [-2, -13.6], [6, -12.4], [13, -13.2], [19.6, -10.6], [23.8, -5.4], [24.6, 0.6], [23.6, 13.8], [10, 17.6], [-1, 17.2], [-9.7, 17.4], [-20, 17.4], [-34, 16]];

export const ground = (x: number, z: number): number => {
  const flat = Math.max(1 - smoothstep(1.0, 3.2, Math.hypot((x + 9.4) * 0.55, z - 2.6)), 1 - smoothstep(1.0, 1.35, Math.hypot((x - 4.6) / 7, (z + 3.6) / 5))); // the stone corner and the foot of the hill are level
  const r = 0.16 * fbm2(x * 0.17 + 3, z * 0.17, 3, 5) * (1 - flat), back = 0.35 * smoothstep(-7, -12.5, z) * (0.6 + 0.4 * noise2(x * 0.2, 4));
  return r * smoothstep(0.3, 1.6, Math.abs(x - riverX(z))) + back;
};

// ───────────────────────────────────────── shots, in world metres at the size they belong to
export const FOV = 24;
export const SHOTS = {
  // the whole plateau: only for a look round
  plateau: { look: [0.6, 2.8, -1.4], yaw: 0, pitch: 13, fov: FOV, frame: [31, 17.4], follow: 0, tall: { frame: [17, 24], follow: 0.95, dead: [0.2, 0.5], limit: [-9, -2, 9, 1.2] } },
  // the stone corner at normal size: knee-high stones, and somebody who reaches to her knee
  corner: { look: [-10.0, 0.52, 1.3], yaw: 0, pitch: 13, fov: FOV, frame: [12.2, 6.87], follow: 0.6, dead: [0.2, 0.5], limit: [-11.2, 0, -9.7, 1.8], tall: { frame: [9, 12.6] } },
  // his minute: he is as tall as the trees
  minute: { look: [-5.4, 3.2, -1.6], yaw: 0, pitch: 12, fov: FOV, frame: [31.2, 17.55], follow: 0, tall: { frame: [16, 22] } },
  // a moon on a molehill, between two stones that say so
  hill: { look: [3.6, 1.05, -1.5], yaw: 0, pitch: 14, fov: FOV, frame: [22, 12.4], follow: 0.5, dead: [0.3, 0.5], limit: [0.6, -2.4, 6.4, 0], tall: { frame: [12, 17], follow: 0.95, limit: [-3, -2.4, 9, 0] } },
  // the same, when the hill is fat and happy and the moon lies higher
  hillbig: { look: [3.6, 1.75, -1.5], yaw: 0, pitch: 14, fov: FOV, frame: [24.8, 13.95], follow: 0.4, dead: [0.3, 0.5], limit: [1.4, -2.4, 5.6, 0], tall: { frame: [13, 18.4], follow: 0.95, limit: [-3, -2.4, 9, 0] } },
  // a moon on top of a fir
  hillfir: { look: [1.6, 2.75, -1.5], yaw: 0, pitch: 13, fov: FOV, frame: [28.4, 16], follow: 0.4, dead: [0.3, 0.5], limit: [0.2, -2.4, 3.4, 0], tall: { frame: [14, 19.6], follow: 0.95, limit: [-4, -2.4, 9, 0] } },
  // the mountain as small as a rice ball, and the whole moon on top of it
  hillrice: { look: [6.0, 0.78, -2.6], yaw: 0, pitch: 11, fov: FOV, frame: [14.6, 8.22], follow: 0.3, dead: [0.3, 0.5], limit: [5.2, -2.6, 6.6, -2.6], tall: { frame: [9, 12.6], follow: 0.9 } },
  // the lake is nearly empty: one looks down into it
  bowl: { look: [16.6, -1.0, 3.9], yaw: 0, pitch: 25, fov: FOV, frame: [15.4, 8.66], follow: 0, tall: { look: [15.3, -1.0, 3.9], frame: [11.6, 16.2] } },
  tarn: { look: [17.3, 0.45, 2.4], yaw: 0, pitch: 16, fov: FOV, frame: [18, 10.1], follow: 0, tall: { look: [15.3, 0.45, 2.4], frame: [12.4, 17.4] } /* (upright she stands beside the stone, on the left) */ },
  // one stone, one word that can be taken out, and what it says: the whole rule of the place in one picture
  first: { look: [-12.0, 1.75, 2], yaw: 0, pitch: 9, fov: FOV, frame: [27, 15.19], near: false, follow: 0.9, dead: [0.38, 0.5], limit: [-21.8, 2, -12.0, 2], tall: { look: [-13.6, 3.4, 2], frame: [15, 21] } },
  // (the writing at the lower edge needs room under her feet, and the stones their heads: near: false = the lens does not come closer by itself)
  tiny: { look: [-21.2, 1.75, 2], yaw: 0, pitch: 9, fov: FOV, frame: [27.4, 15.41], near: false, follow: 0.9, dead: [0.2, 0.4], limit: [-21.8, 1, 8.8, 3], tall: { frame: [22, 30.8], dead: [0.1, 0.4] } },
  giant: { look: [-7.8, 0.75, 2.4], yaw: 0, pitch: 24, fov: FOV, frame: [13.5, 7.6], follow: 0 },
  top: { look: [5.6, PEAK + 0.15, -2.4], yaw: 0, pitch: 7, fov: FOV, frame: [16, 9], follow: 0, tall: { frame: [10.5, 15] } },
  // the moon has come along and sits on the last stone
  topmoon: { look: [5.6, PEAK + 0.95, -2.4], yaw: 0, pitch: 6, fov: FOV, frame: [21.6, 12.15], follow: 0, tall: { frame: [12, 17] } },
  far: { look: [5.8, 23.0, -8], yaw: 0, pitch: 5, fov: FOV, frame: [100, 56.2], follow: 0 },
  dawn: { look: [5.6, PEAK + 3.4, -2.4], yaw: 0, pitch: 4, fov: FOV, frame: [30, 16.9], follow: 0 },
} satisfies Record<string, Shot>;

/** Local → world for a size. */
export const wx = (x: number, s: number): number => PIVOT[0] + s * (x - PIVOT[0]);
export const wz = (z: number, s: number): number => PIVOT[1] + s * (z - PIVOT[1]);
export { clamp, lerp, smoothstep };
