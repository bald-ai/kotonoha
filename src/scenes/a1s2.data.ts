/**
 * I-2, the shrine of sun and moon: numbers. Metres, +x right, +z towards the viewer, y up.
 * From docs/acts/act1/layout.json, with the shrine 3 m closer to the sand (bigger figures in the picture) and the pebbles solved again for it.
 */
import type { V2, V3 } from '../kit/geo';

/** Both lights stand behind the shrine: the sun on the left, the moon on the right. At this very angle the pebbles write. */
export const LIGHT = { pitch: 34, sun: -134, moon: 134 } as const;

/**
 * Floating pebbles [x, y, z, radius]. Under the sun their shadows are 火, under the moon 水. Real geometry, one light, no trick.
 * Every pebble lies on a stroke of both signs at once: its two shadows are 1.07 m per metre of height to the right and to the left of it.
 */
/* prettier-ignore */
export const PEBBLES: readonly (readonly [number, number, number, number])[] = [
  [-0.38, 2.186, 0.951, 0.356], [-0.463, 2.464, 1.008, 0.39], [-0.94, 3.079, 0.924, 0.334], [-0.871, 3.162, 1.118, 0.354], [-1.476, 3.856, 0.684, 0.341], [-0.853, 3.366, 1.59, 0.337], [1.181, 5.271, -2.936, 0.356], [2.164, 4.32, -1.53, 0.386], [1.084, 5.178, -2.008, 0.399], [0.432, 5.608, -2.007, 0.393], [1.374, 4.523, -0.723, 0.368], [0.25, 5.358, -1.194, 0.337], [0.855, 4.552, 0.102, 0.337], [-0.154, 4.161, -3.101, 0.333], [-0.028, 4.154, -2.691, 0.333], [-0.019, 4.149, -2.26, 0.385], [1.078, 3.114, -0.745, 0.359], [-0.027, 4.137, -1.393, 0.385], [0.805, 3.338, -0.192, 0.385], [-0.051, 4.113, -0.516, 0.385], [0.234, 3.809, 0.155, 0.359], [-1.629, 5.511, -1.197, 0.359], [-0.778, 4.654, 0.195, 0.385], [0.31, 3.563, 1.787, 0.385], [-1.046, 4.747, 0.897, 0.385], [0.478, 3.211, 2.91, 0.385], [-1.276, 4.728, 1.506, 0.382], [0.623, 2.794, 4.067, 0.385], [-0.525, 3.689, 3.69, 0.385], [-2.097, 4.954, 2.494, 0.31], [-0.766, 3.466, 4.485, 0.354], [-0.91, 3.335, 4.993, 0.332], [-1.064, 3.192, 5.393, 0.316], [-1.467, 3.267, 5.629, 0.277], [-1.465, 2.953, 6.206, 0.277], [-0.067, 4.101, 0.527, 0.359], [0.401, 3.891, 1.204, 0.385], [-0.56, 5.022, 0.328, 0.385], [0.91, 3.875, 1.926, 0.385], [-0.63, 5.549, 0.684, 0.366], [1.439, 3.841, 2.65, 0.385], [-0.506, 5.899, 0.843, 0.351], [2, 3.784, 3.369, 0.366], [2.49, 3.564, 4.015, 0.32], [1.043, 5.164, 2.861, 0.367], [1.177, 5.288, 2.736, 0.364], [0.938, 5.77, 2.741, 0.291], [1.464, 5.563, 3.205, 0.306], [1.633, 5.757, 3.235, 0.282], [0.837, 4.947, -0.902, 0.356], [-0.18, 3.999, 1.361, 0.385], [0.437, 4.583, 1.613, 0.385], [-0.379, 3.82, 2.833, 0.385], [0.74, 4.873, 2.17, 0.385], [-2.268, 4.523, -0.221, 0.366], [-0.809, 4.81, -1.069, 0.385], [-1.919, 4.126, -0.079, 0.384], [-1.782, 4.959, 2.073, 0.335], [-1.212, 5.149, -1.03, 0.385], [0.291, 4.443, 1.334, 0.385], [0.819, 2.357, 5.065, 0.341],
];

export const TERRACE = 1.2;
/** Front of the wall and of the door. */
export const BACK = -10;
export const AT = {
  spawn: [-15.6, 0, 9.4], leaf: [0, 0, 5], mirror: [0, 9.55, BACK + 0.35], door: [0, TERRACE, BACK], steps: [0, TERRACE, BACK + 3.4],
  day: [-6.3, TERRACE, BACK + 2], night: [6.3, TERRACE, BACK + 2], cup: [-3.5, TERRACE, BACK + 2.9], fire: [3.5, TERRACE, BACK + 2.9],
  cat: [-13, 0.62, 1], rock: [14, 0.5, 1.6], look: [-9, 0, -1], pine: [-16.4, 0, -8.4],
} satisfies Record<string, V3>;

/** The raked sand: an ellipse. */
export const SAND = { x: 0, z: 4.9, rx: 11.4, rz: 6 } as const;
/** 0 in the middle of the sand, 1 on its rim, more outside. */
export const rim = (x: number, z: number): number => Math.hypot((x - SAND.x) / SAND.rx, (z - SAND.z) / SAND.rz);

export const WALK: Record<'yard' | 'terrace' | 'passage', readonly V2[]> = {
  yard: [[-19, 12.6], [19, 12.6], [19, BACK + 6], [-19, BACK + 6]],
  terrace: [[-9.4, BACK + 3.5], [9.4, BACK + 3.5], [9.4, BACK + 0.6], [-9.4, BACK + 0.6]],
  passage: [[-1.4, BACK + 0.7], [1.4, BACK + 0.7], [1.4, BACK - 4], [-1.4, BACK - 4]],
};
