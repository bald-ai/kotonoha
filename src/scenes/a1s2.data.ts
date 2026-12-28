/**
 * I-2, the shrine of sun and moon: numbers. Metres, +x right, +z towards the viewer, y up.
 * From docs/acts/act1/layout.json, with the shrine 3 m closer to the sand (bigger figures in the picture) and the pebbles solved again for it.
 */
import type { V2, V3 } from '../kit/geo';

/** Both lights stand behind the shrine: the sun on the left, the moon on the right. At this very angle the pebbles write. */
export const LIGHT = { pitch: 32, sun: -134, moon: 134 } as const;

/**
 * Floating pebbles [x, y, z, radius]. Under the sun their shadows are 火, under the moon 水. Real geometry, one light, no trick.
 * Every pebble lies on a stroke of both signs at once: its two shadows are 1.15 m per metre of height to the right and to the left of it.
 */
/* prettier-ignore */
export const PEBBLES: readonly (readonly [number, number, number, number])[] = [
  [-0.38, 1.939, 1.048, 0.356], [-0.642, 2.352, 1.068, 0.39], [-1.797, 3.51, 0.015, 0.399], [-2.101, 3.911, -0.064, 0.38], [-1.476, 3.486, 0.781, 0.341], [-0.853, 3.031, 1.687, 0.337], [1.181, 4.796, -2.84, 0.356], [2.164, 3.915, -1.434, 0.386], [1.084, 4.71, -1.912, 0.399], [1.661, 4.041, -0.877, 0.393], [0.88, 4.533, -0.915, 0.368], [0.861, 4.347, -0.397, 0.311], [0.855, 4.13, 0.198, 0.337], [-0.154, 3.768, -3.004, 0.333], [-0.028, 3.761, -2.595, 0.333], [-0.019, 3.757, -2.163, 0.385], [1.078, 2.798, -0.648, 0.359], [-0.027, 3.746, -1.297, 0.385], [0.805, 3.005, -0.095, 0.385], [-0.051, 3.724, -0.42, 0.385], [0.234, 3.442, 0.252, 0.359], [-1.422, 4.839, -0.897, 0.385], [-0.778, 4.225, 0.292, 0.385], [0.31, 3.214, 1.883, 0.385], [0.397, 3.057, 2.441, 0.385], [-1.208, 4.353, 1.335, 0.382], [0.554, 2.703, 3.581, 0.385], [-1.597, 4.43, 1.996, 0.351], [-0.525, 3.331, 3.787, 0.385], [-2.097, 4.502, 2.591, 0.31], [-0.766, 3.124, 4.582, 0.354], [-0.909, 3.002, 5.029, 0.336], [-1.064, 2.87, 5.489, 0.316], [-1.467, 2.94, 5.726, 0.277], [-1.465, 2.649, 6.303, 0.277], [-0.067, 3.712, 0.624, 0.359], [0.401, 3.518, 1.3, 0.385], [-0.56, 4.566, 0.425, 0.385], [-0.533, 4.756, 0.576, 0.385], [1.171, 3.49, 2.385, 0.385], [-0.506, 5.161, 0.836, 0.366], [-0.643, 5.497, 0.968, 0.335], [2, 3.419, 3.465, 0.366], [2.49, 3.215, 4.112, 0.32], [1.044, 4.696, 2.794, 0.376], [1.175, 4.813, 3.057, 0.353], [0.938, 5.258, 2.837, 0.291], [1.464, 5.067, 3.302, 0.306], [1.481, 5.379, 3.195, 0.272], [0.324, 4.941, -1.279, 0.356], [-0.18, 3.617, 1.458, 0.385], [0.437, 4.158, 1.71, 0.385], [-0.379, 3.452, 2.929, 0.385], [0.74, 4.427, 2.267, 0.385], [-2.475, 4.283, -0.327, 0.34], [-0.614, 4.2, -0.82, 0.385], [-0.871, 2.825, 1.116, 0.319], [0.576, 2.46, 4.309, 0.385], [-1.02, 4.516, -0.836, 0.385], [0.291, 4.029, 1.43, 0.385], [0.819, 2.097, 5.162, 0.341],
];

/**
 * Where the same stones lie before the first light [x, z]: a ring around the leaf (a circle with a dot in it is the oldest way to write the sun),
 * a path up to the steps, and one to the place where she comes in. The first word lifts them; when they have said everything they lie down again.
 */
/* prettier-ignore */
export const REST: readonly V2[] = [
  [-3.08, 3.72], [-3.43, 5.29], [-9.76, 7.32], [-11.1, 7.79], [-8.25, 7.24], [-6.82, 7.49], [1.21, -3.8], [0.79, -2.77], [0.43, -3.62], [1.11, -0.48], [-0.12, -1.41], [0.46, -0.02], [0.52, 1.11], [-1.12, -4.02], [-0.25, -4.04], [-0.67, -3.36], [0.64, -1.12], [0.01, -2.94], [1.05, 0.51], [-0.08, -0.61], [-0.17, 0.48], [-0.81, -2.57], [-2.08, 2.49], [-3.45, 6.91], [-2.66, 6.81], [-8.93, 7.78], [-2.07, 7.38], [-10.32, 7.97], [-4.62, 7.52], [-14.5, 8.43], [-6.13, 8.01], [-7.61, 7.84], [-11.74, 8.45], [-13.51, 8.81], [-15.14, 9.14], [-0.49, 2.03], [1.33, 2.03], [-0.43, 1.23], [-1.33, 2.02], [3.1, 3.72], [-2.75, 2.97], [-3.37, 4.48], [3.14, 6.11], [2.71, 6.85], [3.36, 4.47], [1.31, 7.83], [0.41, 8], [2.1, 7.36], [3.39, 5.3], [0.17, -2.16], [-3.13, 6.11], [2.08, 2.38], [-5.53, 7.29], [2.69, 3.03], [-12.67, 8], [-0.79, -0.98], [-4.22, 6.68], [-1.38, 7.78], [-0.87, -1.78], [0.44, 1.9], [-0.44, 7.98],
];

export const TERRACE = 1.2;
/** Front of the wall and of the door. */
export const BACK = -10;
export const AT = {
  spawn: [-15.6, 0, 9.4], leaf: [0, 0, 5], mirror: [0, 9.85, BACK + 0.35], door: [0, TERRACE, BACK], steps: [0, TERRACE, BACK + 3.4],
  day: [-6.3, TERRACE, BACK + 2], night: [6.3, TERRACE, BACK + 2], cup: [-3.5, TERRACE, BACK + 2.9], fire: [3.5, TERRACE, BACK + 2.9],
  cat: [-13.2, 0.62, -3.3], rock: [13.6, 0.5, 2.4], basin: [-11.2, 0, -6.8], lamp: [11.25, 0, -6.9], look: [-13.4, 0, 4.4], pine: [-17.4, 0, -8.6],
} satisfies Record<string, V3>;

/** Middle of the two signs on the sand, and how big they are. */
export const SHADOW = { fire: [4.4, 0, 5.2], water: [-4.4, 0, 5.2], w: 6.6, d: 8.6 } as const;
/** How far each disc of the mirror slides out when it opens. */
export const APART = 1.95;
/** The four bamboos on the step: where each one stands, and the tip that bends over its thing, so that nobody has to ask which leaf belongs to what [x of the foot, x of the tip, z, y of the tip]: day keeper, night keeper, cup, bowl. */
export const STAKES: readonly (readonly [number, number, number, number])[] = [[-8.05, -6.3, BACK + 2.75, 4.95], [7.95, 6.35, BACK + 2.75, 5.75], [-4.72, -3.5, BACK + 2.95, 5.05], [4.72, 3.5, BACK + 2.95, 5.05]];
/** The cup is as easy to see as the fire bowl on the other side: so much larger than a cup would be. */
export const CUP_SIZE = 1.25;
/** The raked sand: an ellipse. */
export const SAND = { x: 0, z: 4.9, rx: 11.4, rz: 6 } as const;
/** 0 in the middle of the sand, 1 on its rim, more outside. */
export const rim = (x: number, z: number): number => Math.sqrt(((x - SAND.x) / SAND.rx) ** 2 + ((z - SAND.z) / SAND.rz) ** 2);

/** Where she comes in, along the stones. Open only until she is there: further out she would stand outside the picture, or under the two buttons at its lower left. */
export const ENTRY: readonly V3[] = [[-15.6, 0, 9.4], [-12.8, 0, 8.4], [-9.6, 0, 7.6]];
/** The yard is what the wide picture shows, with a nook in front of the basin and of the great lantern. */
export const WALK: Record<'yard' | 'terrace' | 'passage', readonly V2[]> = {
  yard: [[-8.4, 10.3], [11.7, 10.3], [12.6, 7.4], [13.9, 4], [15.4, 0], [16.8, BACK + 6], [13.2, BACK + 6], [13.2, BACK + 4.4], [10.9, BACK + 4.4], [10.9, BACK + 6], [-10.8, BACK + 6], [-10.8, BACK + 4.4], [-13.4, BACK + 4.4], [-13.4, BACK + 6], [-16.6, BACK + 6], [-15.2, 0], [-14.3, 3.2], [-14.1, 5.2], [-10, 5.7], [-9.3, 8]],
  terrace: [[-9.4, BACK + 3.5], [9.4, BACK + 3.5], [9.4, BACK + 0.6], [-9.4, BACK + 0.6]],
  passage: [[-1.4, BACK + 0.7], [1.4, BACK + 0.7], [1.4, BACK - 4], [-1.4, BACK - 4]],
};
