/**
 * 1-1 The Smallest Stone: where everything is. Numbers from docs/acts/act1/layout.json; the reasons are in docs/acts/act1.md §2.
 * Three pictures hold this place together and work only from their own spot:
 *   look A  the far mountain is 山 · look B  three falls are 川 · look C  four dead timbers are 木
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';
import data from '../../docs/acts/act1/layout.json';

const O = data.scenes.a1s1.objects;
const v = (a: number[]): V3 => [a[0], a[1], a[2]];
export const AT = {
  spawn: v(O.spawn), mile1: [-17.6, 0, 7.6] as V3, mile2: [-10.2, 0, 2.3] as V3, mile3: v(O['mile.3']), signpost: [-17.9, 0, 4.7] as V3,
  lookA: v(O['look.A']), lookB: v(O['look.B']), lookC: v(O['look.C']), secret: v(O.secret),
  smallA: v(O['small.A']), smallB: v(O['small.B']), smallC: v(O['small.C']),
  tree: v(O.tree), heron: v(O.heron), exit: [16.6, 2, -4.4] as V3, bridge: v(O.bridge),
} as const;

const L = data.looks;
/** A look point close by on the same line of sight, so that fog and depth are the same as in the other shots. */
const eyeShot = (s: { eye: number[]; look: number[]; fov: number }, dist?: number): Shot => {
  const e = s.eye, d = [s.look[0] - e[0], s.look[1] - e[1], s.look[2] - e[2]], l = Math.hypot(d[0], d[1], d[2]), k = dist ? dist / l : 1;
  return { eye: v(e), look: [e[0] + d[0] * k, e[1] + d[1] * k, e[2] + d[2] * k], fov: s.fov, parallax: 0 };
};
export const LOOK = { A: eyeShot(L['a1s1.A'], 40), B: eyeShot(L['a1s1.B']), C: eyeShot(L['a1s1.C'], 19) } as const;

/**
 * The three places that wait for a word are ON the things themselves, as large as the things (28 December: a tag on a pole at the edge of the picture said nothing to a real player).
 * `peak`: a point of the far mountain; its leaf hangs on the line of sight to it, `PEAK_AT` metres before whatever eye looks, so that it lies on the mountain in every picture.
 * `falls`: over the dry gully in the middle, where the third stroke is missing. `trunk`: on the dead mast, below the fork of the strokes: on its front in the big picture, on its side for eye C.
 * Each point is the stem, the leaf hangs down from it.
 */
export const HOLE = { peak: [-11.4, 16.2, -194] as V3, falls: [3.02, 3.62, -10.9] as V3, trunk: [11.5, 4.35, -2.9] as V3, trunkC: [10.85, 4.35, -3.46] as V3 } as const;
export const PEAK_AT = 40, HOLE_SIZE = { peak: 2.5, falls: 2.3, trunk: 2.3, her: 0.36 } as const;

/** Water level of the river. */
export const WATER = -0.55;
/** Shores: x at a given z, back to front. */
const LEFT: readonly V2[] = [[-14, -4.9], [-11, -4.5], [-8, -3.9], [-4, -3.1], [0, -2.4], [2, -1.95], [4, -1.35], [8, -1.35], [13, -0.8], [18, -0.3], [26, 0.4]];
const RIGHT: readonly V2[] = [[-14, 10.4], [-11, 9.9], [-6, 9.3], [-2, 8.8], [2, 8.15], [6, 8.2], [10, 8.0], [14, 7.4], [20, 6.8], [26, 6.4]];
const at = (t: readonly V2[], z: number): number => { if (z <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (z <= t[i][0]) { const a = t[i - 1], b = t[i], k = (z - a[0]) / (b[0] - a[0]), s = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * s; } return t[t.length - 1][1]; };
export const shoreL = (z: number): number => at(LEFT, z);
export const shoreR = (z: number): number => at(RIGHT, z);

/** Mountain: the three summits and its foot, 200 m away. */
export const PEAKS = { left: v(data.a1s1_mountain_peaks.left), centre: v(data.a1s1_mountain_peaks.centre), right: v(data.a1s1_mountain_peaks.right), base: data.a1s1_mountain_peaks.baseY } as const;
/** Falls: centre lines [x, y] on the cliff at z. */
export const FALLS = { z: data.a1s1_falls.z, left: data.a1s1_falls.left as unknown as V2[], middle: data.a1s1_falls.middle as unknown as V2[], right: data.a1s1_falls.right as unknown as V2[] } as const;

// ------------------------------------------------------------------ 木 out of four pieces
/** Centre lines of the strokes of 木 in a unit box, y down (KanjiVG through src/ink). Kept here because geometry must not change in the blindfold build. */
const KI: readonly (readonly V2[])[] = [
  [[0.179, 0.366], [0.233, 0.372], [0.357, 0.361], [0.48, 0.349], [0.609, 0.338], [0.732, 0.332], [0.799, 0.336]],
  [[0.475, 0.096], [0.492, 0.129], [0.493, 0.257], [0.493, 0.447], [0.493, 0.656], [0.492, 0.828], [0.491, 0.904]],
  [[0.466, 0.362], [0.453, 0.399], [0.389, 0.498], [0.31, 0.594], [0.225, 0.677], [0.145, 0.736]],
  [[0.5, 0.358], [0.552, 0.419], [0.631, 0.507], [0.718, 0.599], [0.791, 0.675], [0.86, 0.727]],
];
const TALL = 8.4, FOOT = 0.6, KX = 11.5, KZ = -3.5, UNIT = TALL / (0.904 - 0.096);
export const EYE_C = v(data.a1s1_timbers.eye);
/** Distance of each piece from the eye. 19 = where the real tree stands. */
export const DEPTH = data.a1s1_timbers.d;
/** Half thickness of the strokes of the full-size tree. */
export const BOLD = [0.42, 0.42, 0.42, 0.42] as const;
/** Full-size tree: stroke n as points in the plane x = 11.5. */
export const treeStroke = (n: number): V3[] => KI[n].map(([a, b]) => [KX, FOOT + (0.904 - b) * UNIT, KZ + (a - 0.492) * UNIT]);
/** The same stroke pulled towards the eye until it is `d` metres away: from look C nothing changes. */
export const pull = (p: V3, d: number): V3 => { const k = d / 19; return [EYE_C[0] + (p[0] - EYE_C[0]) * k, EYE_C[1] + (p[1] - EYE_C[1]) * k, EYE_C[2] + (p[2] - EYE_C[2]) * k]; };
export const timber = (n: number): V3[] => treeStroke(n).map((p) => pull(p, DEPTH[n]));

// ------------------------------------------------------------------ 石, the secret
/** Three stones on the rise behind the old pine. Seen from the mossy looking stone they are 石; from everywhere else, end-on, they are rubble. */
const DIR: V2 = [-0.995, -0.1], FAR = 6.6, SIZE = 2.7;
export const SECRET = { at: [-17, 0, -7.5] as V3, size: SIZE, far: FAR, yaw: Math.atan2(-DIR[0], -DIR[1]) } as const;
/** A point of the sign's own box (x right, y down, 0..1), `deep` metres behind its plane. y = height of the ground there. */
export const secretAt = (x: number, y: number, floor: number, deep = 0): V3 => { const k = (FAR + deep) / FAR, u = (x - 0.46) * SIZE * k, d = FAR + deep; return [SECRET.at[0] + DIR[0] * d - DIR[1] * u, floor + (0.90 - y) * SIZE * k, SECRET.at[2] + DIR[1] * d + DIR[0] * u]; };

// ------------------------------------------------------------------ floors
export interface Walk { poly: V2[]; y?: number[]; when?: string }
export const WALK = data.walk.a1s1 as unknown as Walk[];
