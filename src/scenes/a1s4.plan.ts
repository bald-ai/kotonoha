/**
 * I-4, numbers: where everything stands and what the camera shows. Spec: docs/acts/act1.md §5.
 * Metres, +x right, +z towards the viewer.
 *
 * THE VALLEY IS A SIGN. Seen from the kite, field and rope are the strokes of 男: one square of SIDE metres lies on the ground, and both are drawn from
 * the same stroke data (KanjiVG). The field is 田 without its two inner strokes, the father sits where they will cross, the rope is 力.
 * Must hold: see act1.md. The two long views (father to mother, mother to child) stay free, the lower terrace stays right of the field.
 */
import type { Shot } from '../core/camera';
import { curve, lerp, type V2, type V3 } from '../kit/geo';

/** Edge of the square of 男 on the ground, and its corner (left, far). */
export const SIDE = 24;
export const CORNER: V2 = [-11.52, -11.04];
export const ground = (u: number, v: number): V2 => [CORNER[0] + u * SIDE, CORNER[1] + v * SIDE];
/** Middle of that square, for writing the sign over the valley. */
export const MIDDLE: V2 = ground(0.5, 0.5);

/** Middle lines of the seven strokes of 男 in its square, 0..1, y down: 1 2 3 4 5 are the field, 6 7 the rope. */
const RAW: readonly (readonly V2[])[] = [
  [[0.262, 0.143], [0.263, 0.163], [0.265, 0.188], [0.268, 0.219], [0.273, 0.256], [0.279, 0.297], [0.283, 0.335], [0.287, 0.366], [0.289, 0.392], [0.291, 0.411], [0.294, 0.429]],
  [[0.266, 0.146], [0.281, 0.144], [0.330, 0.139], [0.403, 0.131], [0.494, 0.121], [0.585, 0.113], [0.675, 0.105], [0.738, 0.104], [0.759, 0.115], [0.767, 0.138], [0.756, 0.204], [0.737, 0.288], [0.723, 0.348], [0.712, 0.385], [0.709, 0.397]],
  [[0.502, 0.126], [0.503, 0.145], [0.505, 0.169], [0.505, 0.186], [0.505, 0.207], [0.505, 0.233], [0.505, 0.263], [0.506, 0.292], [0.506, 0.317], [0.506, 0.338], [0.506, 0.357], [0.507, 0.386]],
  [[0.279, 0.283], [0.292, 0.282], [0.316, 0.279], [0.342, 0.276], [0.376, 0.272], [0.419, 0.268], [0.466, 0.263], [0.515, 0.259], [0.563, 0.255], [0.610, 0.251], [0.651, 0.248], [0.682, 0.246], [0.708, 0.244], [0.742, 0.242]],
  [[0.294, 0.411], [0.309, 0.410], [0.330, 0.407], [0.354, 0.405], [0.384, 0.402], [0.421, 0.398], [0.464, 0.394], [0.509, 0.390], [0.553, 0.386], [0.594, 0.383], [0.628, 0.381], [0.655, 0.379], [0.678, 0.378], [0.710, 0.376]],
  [[0.196, 0.546], [0.256, 0.558], [0.379, 0.547], [0.516, 0.529], [0.654, 0.510], [0.752, 0.501], [0.776, 0.524], [0.762, 0.605], [0.718, 0.722], [0.664, 0.824], [0.612, 0.877], [0.578, 0.886], [0.551, 0.868]],
  [[0.489, 0.433], [0.490, 0.453], [0.484, 0.475], [0.470, 0.512], [0.448, 0.558], [0.419, 0.607], [0.385, 0.655], [0.347, 0.700], [0.305, 0.741], [0.262, 0.777], [0.224, 0.805], [0.193, 0.824], [0.167, 0.839]],
];
/** A stroke of the valley (1 to 7) as a line on the ground, n + 1 points. */
export const stroke = (i: number, n = 40): V2[] => curve(RAW[i - 1].map(([u, v]): V3 => { const p = ground(u, v); return [p[0], 0, p[1]]; }), n).map((p) => [p[0], p[2]] as const);

/** Heights. */
export const Y = {
  /** mud of the big field */ mud: 0.05, /** the old banks round it */ bank: 0.38, /** the two new ones */ ridge: 0.34, /** the water, when it has come */ water: 0.27,
  /** one terrace below her: the washtub */ low: 2.5, /** the ledge she stands on */ ledge: 4.7, /** top of the dam */ dam: 6.9, /** the water behind it */ pond: 6.62,
} as const;

/** Where the two inner strokes cross: here he sits. */
export const CROSS: V2 = [0.6, -4.82];
/** The round pond. A place on its rim: angle in degrees, 90 = towards the viewer, 180 = left. */
export const POND = { at: [14.6, -13.7] as V2, r: 4.7 } as const;
export const rim = (deg: number, r: number): V2 => { const a = (deg * Math.PI) / 180; return [POND.at[0] + Math.cos(a) * r, POND.at[1] + Math.sin(a) * r]; };
/** She faces him: that is where the round wall looks at the middle of the field. */
export const HER = { deg: 147.6, yaw: Math.atan2(CROSS[0] - POND.at[0], CROSS[1] - POND.at[1]) } as const;
const her = rim(HER.deg, POND.r + 0.44), at3 = (p: V2, y: number): V3 => [p[0], y, p[1]];

export const AT = {
  spawn: [-12.5, 0, 6.9], post: [-14.2, 0, 5.2], /* (further in front half of it stood behind the bag) */
  child: [-10.2, 0, 3.0], lookChild: [-10.9, 0.02, 5.6], bucket: [-10.78, 0, 3.42],
  plough: [-6.9, 0, -3.0], father: [CROSS[0], Y.mud, CROSS[1]], lookFather: [2.45, Y.mud + 0.06, -3.75],
  mother: at3(her, Y.ledge), lookMother: at3(rim(124, POND.r + 0.56), Y.ledge + 0.03), tub: [9.35, Y.low, -7.6],
  scarecrow: [-11.6, 0, -4.4], secret: [-11.7, 0.02, 0.4], bath: [12.4, 0, 4.1],
  exit: [4.3, Y.ledge + 0.04, -19.85],
  /** The lamp where the road goes on. */
  lamp: [7.7, Y.ledge, -18.6],
  /** Where she puts herself to watch the water come: on the front bank, right. The fox beside her. */
  watch: [1.95, Y.bank, -1.80], foxWatch: [3.05, Y.bank, -1.86],
  /** On the ploughed bank, left of the crossing: here the child holds out its arms. The tub stops short of it, and then comes the rest of the way. */
  arms: [-0.55, Y.ridge, -4.62], gap: [-3.0, Y.water - 0.13, -5.72], there: [-1.42, Y.water - 0.13, -5.60],
  /** Where the round stone from the wall comes down: at the foot of the stairs, where everybody passes who wants to go on. */
  cork: [9.15, 0.12, -1.25],
  /** Where she jumps from, one terrace above the tub. */
  jump: at3(rim(130.7, POND.r + 0.78), Y.ledge),
  /** Until then she waits here: the loose stone behind her must be seen. */
  wait: at3(rim(116, POND.r + 0.86), Y.ledge),
} as const satisfies Record<string, V3>;
/** Where the child looks while it hugs its bucket. (In a hug it turns its head to its left, so this way one sees its face.) */
export const HOME = -0.85;
/** The way out: a trodden bank that leaves the ledge behind the pond and goes off between the terraces. */
export const WAYOUT: readonly V2[] = [[10.0, -15.6], [8.6, -17.0], [6.6, -18.4], [4.3, -19.85], [1.7, -21.8], [-1.4, -24.4], [-4.4, -28.2]];
/** Over the way out: here the kite hangs when everything is done, and here the fox sits and waits. */
export const OUT = { kite: [5.6, 9.6, -20.4] as V3, fox: [7.3, 4.75, -17.7] as V3 } as const;
/** He wades out of his field and up to her: ten minutes, for him. */
export const CLIMB: readonly V3[] = [[3.4, Y.ridge, -5.0], [6.3, Y.bank, -5.2], [7.6, 0, -3.6], [10.4, 0, -0.7], [10.9, Y.low, -5.6], [12.9, Y.low, -5.3], [13.3, Y.ledge, -8.8], at3(rim(118, POND.r + 0.60), Y.ledge), at3(rim(131, POND.r + 0.52), Y.ledge)];

/** Terraces of the hillside from the left round the back, front edge first. y = height of the floor behind that edge. The first five close the valley, the others climb the left shoulder and lose themselves in the haze. */
export const STEPS: readonly { y: number; line: readonly V2[] }[] = [
  { y: 0.72, line: [[-31, 15], [-23, 8.8], [-18.4, 2.8], [-16.4, -3.2], [-12.6, -7.9], [-6.2, -10.2], [0.8, -10.6], [8.4, -10.9]] },
  { y: 1.50, line: [[-33, 11], [-25.6, 5.4], [-21.0, -0.4], [-18.4, -6.4], [-13.8, -10.8], [-6.4, -12.9], [1.4, -13.0], [9.4, -13.2]] },
  { y: 2.30, line: [[-35, 7.4], [-28.6, 1.8], [-23.4, -4.0], [-20.2, -10.2], [-14.8, -14.6], [-6.0, -15.6], [2.2, -16.2], [9.6, -16.0]] },
  { y: 3.15, line: [[-37, 3.8], [-31.0, -1.4], [-26.2, -7.2], [-22.0, -13.6], [-15.2, -18.4], [-5.4, -19.6], [3.0, -19.4], [11.0, -19.8]] },
  { y: 4.05, line: [[-39, 0.2], [-34.0, -4.4], [-28.8, -10.4], [-23.6, -17.2], [-15.0, -23.4], [-4.6, -24.4], [4.4, -24.0], [14.0, -24.6]] },
  { y: 5.05, line: [[-41, -3.0], [-36.4, -7.2], [-31.2, -13.2], [-25.0, -21.0], [-17.4, -27.6], [-11.0, -33.0], [-7.4, -41.0], [-6.0, -52.0]] },
  { y: 6.15, line: [[-44, -6.4], [-39.0, -10.2], [-33.4, -16.8], [-27.0, -25.0], [-20.6, -32.0], [-15.4, -38.6], [-12.4, -46.0], [-11.0, -56.0]] },
  { y: 7.35, line: [[-47, -9.6], [-41.6, -13.6], [-35.6, -20.6], [-29.4, -29.4], [-24.0, -37.0], [-20.0, -44.0], [-17.4, -51.0], [-16.0, -60.0]] },
];

/** Straw that stands about on the terraces in ones, twos and threes: x, height of the floor, z, size. */
export const STACKS: readonly (readonly [number, number, number, number])[] = [[3.3, 1.5, -14.3, 1.05], [4.6, 1.5, -14.7, 0.86], [-13.9, 1.5, -12.2, 1.0], [-0.6, 2.3, -17.3, 0.98], [0.7, 2.3, -17.9, 0.84], [-1.5, 2.3, -18.0, 0.78], [-9.4, 2.3, -16.6, 0.95], [6.0, 3.15, -21.4, 1.0], [-6.4, 3.15, -21.4, 0.92], [-7.6, 3.15, -21.0, 0.78], [-17.0, 3.15, -17.6, 0.9], [1.2, 4.05, -26.0, 0.95], [-11.8, 4.05, -25.2, 0.9], [-12.9, 4.05, -24.9, 0.76]];

/** The sign as it lies over the valley when one looks down from the kite: h metres above the ground, and yet exactly on the strokes below. */
const EYE: V3 = [-0.3, 39, 0.5], STROKES = 0.35;
export const over = (h: number): { at: V3; size: number } => { const s = (EYE[1] - h) / (EYE[1] - STROKES); return { at: [EYE[0] + (MIDDLE[0] - EYE[0]) * s, h, EYE[2] + (MIDDLE[1] - EYE[2]) * s], size: SIDE * s }; };

const lens = { fov: 26, yaw: -4 } as const;
const trio = { look: [-0.6, 3.1, -4.0], pitch: 16, frame: [31.0, 17.5], parallax: 0.7, tall: { look: [0.4, 5.2, -3.4], pitch: 20, frame: [28, 44] } } as const;
export const SHOTS = {
  /** The whole valley. It opens here; the big moments are seen from here. */
  main: { ...lens, look: [-1.1, 3.6, -3.4], pitch: 15, frame: [36.6, 20.6], parallax: 0.7, tall: { look: [-0.4, 5.6, -3.4], pitch: 20.5, frame: [32.5, 50] } },
  /** Man, woman and child with their empty places, and room to the edge: as long as she carries a leaf for one of them it never goes closer by itself (it did, and the child with its place was outside). */
  three: { ...lens, ...trio, near: false },
  /** The same picture while she has none: it may go in with her when she walks to something. */
  trio: { ...lens, ...trio },
  /** Where it begins: she at the left edge, and the man in the mud in the middle, large enough to see that he is stuck. */
  first: { ...lens, look: [-4.6, 1.9, -1.6], pitch: 16, frame: [20.6, 11.6], parallax: 0.7, tall: { look: [-5.4, 3.2, -1.6], frame: [16.5, 27] } },
  /** The last stone in the wall, the two beside it, and she below them on the bank. */
  stone: { ...lens, yaw: -13, look: [6.5, 2.45, -6.0], pitch: 13, frame: [17.2, 9.7], parallax: 0.6, tall: { look: [7.0, 4.2, -6.2], frame: [13.2, 22] } },
  /** From the flat stones: father to mother, mother to child, and down through the kite. */
  her: { eye: [CROSS[0] + 0.9, 1.45, CROSS[1] + 0.35], look: [her[0], Y.ledge + 0.72, her[1]], fov: 13, parallax: 0 },
  kid: { eye: [her[0] + 0.25, Y.ledge + 1.32, her[1] + 0.62], look: [AT.child[0], 0.52, AT.child[2]], fov: 4.8, parallax: 0 },
  kite: { eye: EYE, look: [EYE[0], 0, EYE[2]], fov: 30, parallax: 0 },
  /** Walking about below. */
  walk: { ...lens, look: [0, 1.6, -0.6], pitch: 17, frame: [20.6, 11.6], follow: 0.85, dead: [0.20, 0.25], limit: [-8.0, -6.0, 8.6, 4.0], tall: { look: [0, 2.6, -0.6], frame: [12.6, 21], limit: [-12.5, -6.0, 13.0, 5.0] } },
  /** Up at the wall: she, the ledge, the tub below it, and far down the field. */
  wall: { ...lens, yaw: -14, look: [8.9, 3.3, -8.4], pitch: 19, frame: [19.4, 10.9], tall: { look: [9.6, 4.4, -8.4], frame: [13.4, 22] } },
  /** Round the pond and away. */
  exit: { ...lens, yaw: -14, look: [8.2, 5.6, -15.6], pitch: 16, frame: [17.5, 9.8], tall: { frame: [13, 21] } },
  /** From the top of the stairs when everybody is hugged: past him, behind the wall, and off under the kite. */
  leave: { ...lens, yaw: -22, look: [8.6, 6.2, -14.6], pitch: 15, frame: [23, 12.9], tall: { frame: [14, 23] } },
  /** Everybody is hugged: the stairs, the wall, and the lamp up there where the road goes on, all in one standing picture (a player would have closed the game here: he was up, and no road was ever in the picture). */
  away: { ...lens, yaw: -16, look: [6.6, 3.3, -9.4], pitch: 22, frame: [31, 17.5], parallax: 0.6, near: false, tall: { look: [6.4, 5.4, -11.5], frame: [19, 31] } },
  /** Close enough to see what she has between her teeth. */
  mum: { ...lens, yaw: -17, look: [11.0, 5.35, -10.5], pitch: 13, frame: [11.6, 6.5], tall: { look: [10.6, 5.6, -10.5], frame: [7.4, 12.2] } },
  /** At the edge of the field, close enough to see a face. */
  field: { ...lens, look: [0.4, 1.0, -4.7], pitch: 21, frame: [15.6, 8.8], tall: { look: [0.8, 1.8, -4.7], frame: [12.8, 21] } },
  dad: { ...lens, look: [0.35, 0.95, -4.3], pitch: 19, frame: [9.8, 5.5], parallax: 0.5, tall: { frame: [6.8, 11] } },
  child: { ...lens, look: [-9.6, 1.25, 2.6], pitch: 13, frame: [11.4, 6.4], tall: { frame: [7.2, 12] } },
  /** Close to what is written there: the notches, the two doors. */
  post: { ...lens, look: [AT.post[0] + 0.2, 1.12, AT.post[2]], pitch: 8, frame: [5.3, 3.0], parallax: 0.4, tall: { frame: [3.4, 5.6] } },
  bath: { ...lens, look: [AT.bath[0], 1.25, AT.bath[2]], pitch: 10, frame: [8.2, 4.6], parallax: 0.4, tall: { frame: [5.4, 9] } },
  /** Four pieces of evening sky, a tub, a child. */
  glide: { ...lens, look: [-0.75, 0.55, -4.45], pitch: 24, frame: [13.2, 7.4], parallax: 0.6, tall: { look: [-0.9, 1.6, -4.45], frame: [8.8, 14.6] } },
  /** The first look from the child's stone: up at the kite. Then it goes up the string. */
  up: { eye: [-11.2, 1.05, 6.3], look: [-6.6, 9.6, -9.4], fov: 17, parallax: 0 },
} as const satisfies Record<string, Shot>;

/** A sign held up against something far away: it hangs half way between the eye and the thing, and looks as big as the thing. */
const held = (eye: V3, at: V3, size: number, t = 0.5): { at: V3; size: number } => ({ at: [lerp(eye[0], at[0], t), lerp(eye[1], at[1], t), lerp(eye[2], at[2], t)], size: size * t });
/** 女 over her, its bar along her arms. 子 over the child, its bar along the child's. */
export const FIT = { her: held(SHOTS.her.eye, [her[0], Y.ledge + 0.70, her[1]], 2.25), kid: held(SHOTS.kid.eye, [AT.child[0], 0.25, AT.child[2]], 1.36) } as const;
export { lerp };
