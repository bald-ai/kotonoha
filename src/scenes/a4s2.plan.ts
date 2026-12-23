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
  A: { at: [-10.72, 2.3], h: 0.68, w: 0.34, c: 0.1 },
  C1: { at: [-10.02, 2.95], h: 0.60, w: 0.27, c: 0.088 },
  C2: { at: [-8.56, 2.95], h: 0.60, w: 0.27, c: 0.088 },
  B: { at: [-7.86, 2.3], h: 0.74, w: 0.33, c: 0.1 },
  L: { at: [0.5, 1.2], h: 2.66, w: 1.02, c: 0.23 },
  M: { at: [7.85, -1.9], h: 2.15, w: 1.0, c: 0.3 },
  W: { at: [7.0, 5.0], h: 2.1, w: 1.0, c: 0.3 },
  T: { at: [5.2, -4.35], h: 2.75, w: 1.16, c: 0.23 },
} as const satisfies Record<string, { at: V2; h: number; w: number; c: number }>;
export type StoneId = keyof typeof STONES;

export const FOX: V2 = [-11.95, 2.7], FOX_EAST: V2 = [-6.98, 2.95], SPAWN: V2 = [-11.2, 3.42];
/** Places of the small stone. 0..3: closer every time nobody looks, 3 = beside A, in front of the recess. 4: at her knee on the other bank. 5, 6: where there is room when she stands on 3. */
export const KID: readonly V2[] = [[-11.2, 1.72], [-11.32, 2.0], [-11.34, 2.26], [-11.2, 2.52], [-8.05, 3.12], [-9.98, 3.62], [-11.5, 3.35]];
export const KOISHI = KID[0];
/** Where the giant sits down: behind the corner, at the edge of the picture. */
export const SEAT: V2 = [-14.0, -2.6];
export const NEEDLE: V3 = [-6.3, 8.5, -7.6], FIR: V3 = [-3.5, 6.2, -2.0], BELL: V2 = [-3.4, 5.0];
export const TARN = { at: [12.2, 4.0] as V2, rx: 4.3, rz: 2.5 };

/** The hill that is also the mountain. h, rx, rz for every word; `high` has its own shape (mount.ts). */
export const HILL: V2 = [5.2, -3.6];
export const MOUNT: Readonly<Record<string, { h: number; rx: number; rz: number }>> = { 低: { h: 1.3, rx: 5.2, rz: 3.7 }, '': { h: 3.3, rx: 6.0, rz: 4.5 }, 小: { h: 0.24, rx: 0.42, rz: 0.36 }, 大: { h: 4.3, rx: 6.8, rz: 4.8 }, 高: { h: 32, rx: 12, rz: 6.2 } };
export const PEAK = 32;
/** The shoulder just under the summit where she stands between M and the last stone. */
export const LEDGE = { y: PEAK - 1, x0: 3.4, x1: 9.5, z0: -3.3, z1: 0.3 };
export const MOON_R = 1.75;

/** Edge of the plateau (local x, z), clockwise from the back left. */
export const EDGE: readonly V2[] = [[-34, -11], [-22, -12.6], [-9.7, -12.8], [-2, -13.6], [6, -12.4], [13, -13.2], [18.6, -9.8], [20.4, -3], [19.4, 3.6], [17.4, 10.6], [8, 13], [-1, 12.4], [-9.7, 13.2], [-20, 12.6], [-34, 11]];

export const ground = (x: number, z: number): number => {
  const flat = Math.max(1 - smoothstep(1.0, 3.2, Math.hypot((x + 9.4) * 0.55, z - 2.6)), 1 - smoothstep(1.0, 1.35, Math.hypot((x - 5.2) / 7, (z + 3.6) / 5))); // the stone corner and the foot of the hill are level
  const r = 0.16 * fbm2(x * 0.17 + 3, z * 0.17, 3, 5) * (1 - flat), back = 0.35 * smoothstep(-7, -12.5, z) * (0.6 + 0.4 * noise2(x * 0.2, 4));
  return r * smoothstep(0.3, 1.6, Math.abs(x - riverX(z))) + back;
};

// ───────────────────────────────────────── shots, in world metres at the size they belong to
export const FOV = 24;
export const SHOTS = {
  plateau: { look: [1.6, 2.7, -1.2], yaw: 0, pitch: 16, fov: FOV, frame: [30, 16.9], follow: 0.35, dead: [0.36, 0.5], limit: [-2.2, -2, 4.4, 1.2], tall: { frame: [17, 24], follow: 0.95, limit: [-9, -2, 9, 1.2] } },
  tiny: { look: [-20.5, 3.2, 3.4], yaw: 0, pitch: 11, fov: FOV, frame: [29, 16.3], follow: 0.9, dead: [0.16, 0.4], limit: [-22, 1.5, 6, 5], tall: { frame: [15, 21] } },
  giant: { look: [-7.8, 0.75, 2.4], yaw: 0, pitch: 24, fov: FOV, frame: [13.5, 7.6], follow: 0 },
  top: { look: [5.4, PEAK + 0.9, -2.4], yaw: 0, pitch: 7, fov: FOV, frame: [15.6, 8.8], follow: 0, tall: { frame: [10.5, 15] } },
  far: { look: [5.6, 15.4, -8], yaw: 0, pitch: 6, fov: FOV, frame: [70, 39.4], follow: 0 },
  dawn: { look: [5.6, PEAK + 3.4, -2.4], yaw: 0, pitch: 4, fov: FOV, frame: [30, 16.9], follow: 0 },
} satisfies Record<string, Shot>;

/** Local → world for a size. */
export const wx = (x: number, s: number): number => PIVOT[0] + s * (x - PIVOT[0]);
export const wz = (z: number, s: number): number => PIVOT[1] + s * (z - PIVOT[1]);
export { clamp, lerp, smoothstep };
