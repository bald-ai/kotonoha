/**
 * III-4, the Christmas market: where everything stands. All other files of the scene (a3s4.*.ts) read their places from here.
 *
 * One picture: a horseshoe of small lit stalls around one huge dark fir. Low square in front (tables, guests), a terrace with six little
 * stalls behind it, then the balustrade, the roofs of the town, the mountain. She comes in from the left, through an arch that looks
 * straight at the tree.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Reveal channels. 1..8 are the words of the scene (ctx.ch), the rest are groups that light together. */
export const WORDS = ['光', 'クリスマス', 'トマト', '三', '読', 'スタート', 'ノエル', '名'] as const;
export const C = {
  ground: 0, chika: 1, arch: 2, stalls: 3, moka: 4, words: 5, tree: 6, noel: 7, town: 9,
  tabA: 10, tabB: 11, tabC: 12, tabD: 13, box: 14, ride: 15, post: 16, seller: 17, kids: 18, hut: 19, taro: 20, gifts: 21, stairs: 22, close: 23, switch: 24, stand: 25, giant: 26,
  /** The little stalls one by one, and the light in front of each: stall0 + i, litStall0 + i. (3 is only the word トマト and its letters.) */ stall0: 30, litStall0: 56,
  // lamps without a surface of their own: light that can be switched off (ctx.light with this channel)
  litArch: 40, litStalls: 41, litMoka: 42, litWords: 43, litA: 44, litB: 45, litC: 46, litD: 47, litTree: 48, litChika: 49, litNoel: 50, litHut: 51, litBox: 52, litFire: 53, litStairs: 54, litHer: 55,
} as const;
const SIX = [0, 1, 2, 3, 4, 5] as const;
export const STALL_WORDS = SIX.map((i) => C.stall0 + i), STALL_LIGHTS = SIX.map((i) => C.litStall0 + i);

/** The arch stands across the line from her first step to the tree. r = to the right along the arch, d = towards the viewer. */
export const ARCH: V3 = [-15.4, 0, 6.9];
const AX = 15.4, AZ = 11.6, L = Math.hypot(AX, AZ), RX = AZ / L, RZ = AX / L, DX = -AX / L, DZ = AZ / L;
export const ARCH_YAW = Math.atan2(DX, DZ);
export const byArch = (r: number, d: number, y = 0): V3 => [ARCH[0] + r * RX + d * DX, y, ARCH[2] + r * RZ + d * DZ];

export const P = {
  tree: [0, 0, -4.7] as V3, treeH: 9.6, treeR: 3.15, ring: 2.15,
  switch: [0, 0, 0.35] as V3,
  plate: [-2.15, 0, -2.75] as V3,
  moka: [-10.5, 0, -1.5] as V3, mokaYaw: 0.5,
  words: [9.4, 0, -1.9] as V3, wordsYaw: -0.52,
  fire: [6.1, 0, -0.1] as V3,
  noel: [1.75, 0, -2.35] as V3,
  hut: [11.7, 0, 2.7] as V3, hutYaw: -0.36,
  terrace: 0.75, terraceZ: -6.7,
  stalls: [[-4.95, -8.5], [4.95, -8.5], [-7.2, -8.45], [7.2, -8.45], [-9.45, -8.3], [9.45, -8.3]] as V2[],
  boards: [-1.35, 0, 2.3] as V3,
  A: [-6.0, 0, 1.7] as V3, B: [-3.2, 0, 5.6] as V3, C: [3.7, 0, 5.4] as V3, D: [8.4, 0, 5.0] as V3,
  stairs: [15.2, 0.75, -9] as V3,
  chika: byArch(2.95, 1.9), box: byArch(4.75, 0.7), post: byArch(-3.85, 0.85), ride: byArch(-6.0, 2.7), lamps: [byArch(-1.3, 2.5), byArch(0.0, 3.1), byArch(1.25, 2.4)],
  /** Where Chika works once the arch is open. */
  chika2: [-3.2, 0, -0.85] as V3,
  gifts: [[-2.7, -1.45], [-1.95, -0.95], [-1.2, -1.35], [2.75, -1.55]] as V2[],
};

export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [0, 4.6, -0.5], yaw: 0, pitch: 16.5, fov: 20, frame: [26.7, 15], follow: 0.55, limit: [-2.6, -1.2, 2.6, 1.4], tall: { frame: [17, 24], look: [0, 4.8, -0.5], follow: 0.9, limit: [-7, -2, 7, 3] } },
  walk: { look: [0, 3.55, -0.2], yaw: 0, pitch: 17, fov: 20, frame: [23.2, 13.05], follow: 1, limit: [-4.6, -1.6, 4.6, 2.6], dead: [0.3, 0.28], tall: { frame: [13, 19], limit: [-8, -2, 8, 4] } },
  feast: { look: [0.4, 2.0, 0.5], yaw: 0, pitch: 14, fov: 20, frame: [15.2, 8.55], follow: 1, limit: [-7.6, -2.4, 7.6, 3.4], dead: [0.3, 0.26], tall: { frame: [9.5, 14], limit: [-9, -2, 9, 4] } },
  arch: { look: byArch(-0.55, 0.6, 2.75), yaw: (ARCH_YAW * 180) / Math.PI, pitch: 8, fov: 20, frame: [16.6, 9.35], follow: 0.25, limit: [-19, 3, -12, 10], tall: { frame: [11, 16] } },
  board: { look: byArch(3.6, 0.9, 1.75), yaw: (ARCH_YAW * 180) / Math.PI, pitch: 5, fov: 20, frame: [7.6, 4.3] },
  night: { look: byArch(1.2, -5, 5.2), yaw: (ARCH_YAW * 180) / Math.PI, pitch: 5, fov: 24, frame: [31, 17.4] },
  stall: { look: [-8.75, 2.12, -0.9], yaw: 26, pitch: 5.5, frame: [10.8, 6.08], fov: 20 },
  words: { look: [8.9, 1.95, -1.3], yaw: -30, pitch: 5, frame: [9.6, 5.4], fov: 34 },
  /** The fire, the child with the blank paper to its left, the word stall to its right. */
  fire: { look: [7.5, 1.98, -0.9], yaw: -14, pitch: 6, frame: [9.7, 5.46], fov: 34, follow: 0, near: false },
  left: { look: [-5.6, 2.35, -5.3], yaw: 24, pitch: 14, frame: [16.8, 9.45], fov: 20, follow: 0.2, limit: [-6.6, -5.8, -4.6, -4.8] },
  right: { look: [5.6, 2.35, -5.3], yaw: -24, pitch: 14, frame: [16.8, 9.45], fov: 20, follow: 0.2, limit: [4.6, -5.8, 6.6, -4.8] },
  /** All the little stalls beside each other, close enough to read. */
  row: { look: [0, 3.0, -7.4], yaw: 0, pitch: 9, frame: [19.2, 10.8], fov: 20, follow: 0, tall: { frame: [19.2, 28] } },
  /** All of the tree, from the red button (and her) to the star. */
  tree: { look: [0, 4.75, -3.0], yaw: 0, pitch: 5, frame: [27.2, 15.3], fov: 20 },
  treetop: { look: [0, 8.75, -4.6], yaw: 0, pitch: 1.5, frame: [9.4, 5.3], fov: 20, follow: 0 },
  garland1: { look: [0, 6.5, -3.4], yaw: 0, pitch: 3, frame: [10.2, 5.75], fov: 20, follow: 0 },
  garland2: { look: [0, 3.75, -3.0], yaw: 0, pitch: 6, frame: [12, 6.75], fov: 20, follow: 0 },
  foot: { look: [0.35, 1.35, -1.4], yaw: 0, pitch: 7, frame: [9.2, 5.18], fov: 36, follow: 0 },
  crane: { look: [0, 6.4, -6], yaw: 0, pitch: 10.5, frame: [38, 21.4], fov: 24, follow: 0, tall: { frame: [25, 44], look: [0, 17, -6] } },
  sky: { look: [0, 8.7, -6], yaw: 0, pitch: 7, frame: [40.5, 22.8], fov: 24, follow: 0, tall: { frame: [25, 44], look: [0, 17.5, -6] } },
  stairs: { look: [9.3, 3.7, -6.2], yaw: 5, pitch: 8, frame: [24.5, 13.8], fov: 22, follow: 0 },
  switch: { look: [0, 1.4, 0.3], yaw: 0, pitch: 7, frame: [6.2, 3.5], fov: 20 },
};

/** Where feet may go. */
export const SQUARE: V2[] = [[-12.6, 5.0], [-10.2, 7.6], [-4, 8.6], [4, 8.6], [10, 7.9], [12.9, 5.6], [13.2, 3.2], [13.6, -4.4], [12.4, -6.1], [-12.4, -6.1], [-13, -3], [-12.9, 2.6]];
export const YARD: V2[] = [byArch(-8.6, 1.4), byArch(-7.8, 7.5), byArch(3.5, 8), byArch(7, 5), byArch(7, 1.6), byArch(1.9, 1.2), byArch(-1.9, 1.2)].map((p) => [p[0], p[2]] as V2);
