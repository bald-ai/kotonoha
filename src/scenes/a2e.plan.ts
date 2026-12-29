/**
 * a2e "Two Drops": where everything is. Metres, x to the right, z towards the viewer, y up. Spec: docs/EXPANSION.md §5.4.
 *
 *        the storm, eight holes in it, and behind it the mountain with a hundred lamps            z -150
 *   post ~~~o~~o~~o~~o~~o~~o~~o~~o~~~ chimney ┌──── roof ── て ん き ────┐        poles, up and up
 *        the line with the dolls             ||  │ drum   window  bed     │     /
 *   she comes in            yard        stove|| ─┴─ ladder ───────────────┴─  post with the socket
 *   ======== the rock, y 0, and a river far below it ==============================
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** One colour each: the yard and the night · the stove and the cloud · the room · the girl and the cat · the light. */
export const WORDS = ['はれ', '雲', '雪', '雷', 'でんき'] as const;

export const SHOTS = {
  /** The whole place: the line of dolls against the storm, the house, the first poles. (Never nearer: a doll and its hole in the clouds are one picture, and she stands below them.) */
  main: { look: [-1.95, 4.5, 0], yaw: 0, pitch: 3.2, fov: 24, frame: [20.8, 11.7], parallax: 0.5, near: false, tall: { look: [-3.1, 7.8, 0], frame: [16.8, 26] } },
  /** The same with the road on the right: for whatever walks through the whole yard, and as soon as she may go on. */
  wide: { look: [-0.35, 4.05, 0], yaw: 0, pitch: 3.2, fov: 24, frame: [23.6, 13.28], parallax: 0.5, near: false, tall: { look: [-3.1, 7.8, 0], frame: [16.8, 26] } },
  /** Pot, room, window, socket and roof sign in one: everything one has to compare. */
  house: { look: [0.4, 3.35, 0], yaw: 0, pitch: 4.5, fov: 24, frame: [16.6, 9.34], parallax: 0.45, near: false, tall: { look: [0.95, 6.4, 0], frame: [17.4, 26.4] } },
  /** The pot, large: the lid that says 雨, the empty place under it, the scroll, the leaf. */
  yard: { look: [-3.95, 2.15, 1.5], yaw: 0, pitch: 7, fov: 24, frame: [10.4, 5.85], parallax: 0.4, near: false, tall: { look: [-3.8, 3.0, 1.5], frame: [6.8, 10.4] } },
  /** What the roof says and what the post says, and nothing else has to be compared. (The first sign on the roof stands clear of the ribbon.) */
  sign: { look: [1.9, 3.86, 0.4], yaw: 0, pitch: 4, fov: 24, frame: [16.2, 9.11], parallax: 0.4, near: false, tall: { look: [3.9, 5.0, 0.4], frame: [9.8, 15] } },
  room: { look: [2.05, 4.55, -0.8], yaw: 0, pitch: 5, fov: 24, frame: [8.7, 4.9], parallax: 0.4, tall: { look: [2.6, 4.9, -0.8], frame: [6.2, 9.4] } },
  bed: { look: [3.6, 4.38, -0.8], yaw: 0, pitch: 5, fov: 24, frame: [5.4, 3.04], parallax: 0.3, tall: { look: [3.5, 4.4, -0.8], frame: [3.8, 5.6] } },
  roof: { look: [1.9, 6.9, 0.6], yaw: 0, pitch: 3, fov: 24, frame: [9.6, 5.4], parallax: 0.4, tall: { look: [1.9, 7.2, 0.6], frame: [6.6, 10] } },
  plug: { look: [6.0, 2.35, 1.0], yaw: 0, pitch: 7, fov: 24, frame: [8.2, 4.6], parallax: 0.4, tall: { look: [6.0, 2.9, 1.0], frame: [5.4, 8.2] } },
  /** The picture for the wall: the house below, and the light that runs up the mountain until it is a star. */
  line: { look: [6.0, 5.6, -6], yaw: 0, pitch: -6.5, fov: 31, frame: [33.4, 18.8], parallax: 0.5, tall: { look: [6.4, 11.4, -6], frame: [17, 26] } },
  dome: { look: [1.95, 3.635, -0.42], yaw: 0, pitch: 17, fov: 22, frame: [1.45, 0.8156], parallax: 0.12, near: false, tall: { frame: [1.58, 2.4] } },
} satisfies Record<string, Shot> & { main: Shot };
export type ShotName = keyof typeof SHOTS;

/** Floor of the room, and where the ceiling is. */
export const UP = 3.2, CEIL = 5.95;
/** The house: left and right wall, back wall, front edge of the floor. */
export const HOUSE = { l: -1.75, r: 5.65, back: -3.2, front: 1.55 } as const;
/** Everything built leans a little to the left, as if it listened: x moves by this much for each metre of height. */
export const LEAN = -0.045;
export const lean = (x: number, y: number): number => x + LEAN * Math.max(0, y);

export const AT = {
  her: [-9.8, 0, 4.1] as V3, back: [-10.75, 0, 2.7] as V3, backHer: [-10.3, 3.6] as V2,
  /** the line: from its post to the chimney */ post: [-11.45, 0, 0.7] as V3, lineA: [-11.4, 5.55, 0.7] as V3, lineB: [-2.75, 6.35, 0.35] as V3,
  stove: [-3.75, 0, 1.0] as V3, /** the iron pot, the empty place under the lid, the lid */ pot: [-3.75, 1.02, 1.15] as V3, hollow: [-3.75, 1.80, 1.46] as V3, lid: [-3.75, 2.72, 1.28] as V3, cook: [-2.55, 2.75] as V2,
  chimney: [-2.6, 0, -0.75] as V3, /** where weather comes out */ mouth: [-3.05, 9.75, -0.75] as V3,
  scroll: [-5.75, 0, 0.45] as V3, curl: [-5.6, 0.02, 2.6] as V3, /** up in the room: one needs it only there */ broom: [-0.72, UP + 0.02, 0.50] as V3, frog: [-7.35, 0, 2.55] as V3,
  /** where the cloud lies down for her */ lies: [-0.7, 0, 2.95] as V3, land: [0.25, UP, 1.05] as V3, ladder: [0.35, 0, 1.72] as V3, foot: [0.35, 0, 2.35] as V3, top: [0.35, UP, 1.05] as V3,
  drum: [0.0, UP, -1.75] as V3, drumHer: [0.75, UP, -0.45] as V3, window: [1.95, 4.75, HOUSE.back] as V3, picture: [3.42, 4.92, HOUSE.back + 0.05] as V3,
  bed: [3.72, UP, -1.75] as V3, lap: [4.18, UP + 0.555, -0.90] as V3, /** where she sits, and how high */ sit: [4.24, UP + 0.60, -1.40] as V3, /** the floor in front of the bed */ bedHer: [3.25, UP, -0.15] as V3, hook: [3.55, UP + 0.03, 0.72] as V3, lamp: [4.95, 5.40, -0.95] as V3, /** paper lamp on the chest beside the bed: it burns as soon as the room is quiet */ candle: [2.28, UP + 0.58, -2.66] as V3,
  dome: [1.95, UP + 0.34, -0.62] as V3, domeHer: [1.05, UP, 0.15] as V3,
  /** three boards on the roof, x of each */ sign: [0.42, 1.92, 3.42] as const, signY: 7.12, signZ: 1.0, signSize: 1.12, roofFox: [-1.05, 6.72, 0.85] as V3,
  socket: [7.25, 1.32, 1.35] as V3, socketHer: [6.65, 2.45] as V2, plate: [7.25, 2.62, 1.32] as V3, poles: [7.25, 0, 1.15] as V3,
  exit: [8.15, 0.75, 2.2] as V3, exitHer: [7.9, 2.9] as V2, /** the same, further on, for the wide picture */ road: [10.2, 1.2, 1.0] as V3,
} as const;

/** The bench under the house: x of its three things, its height, the middle of the boards with their names. */
export const BENCH = { x: [1.55, 2.95, 4.35], z: 1.75, top: 0.74, sign: 0.36 } as const;
/** Two lanterns under the floor of the room, x of each. */
export const UNDER = [1.75, 4.45] as const;
/** Eight on the line, from her to the house. One hangs the right way round from the beginning; one has ears. */
export const DOLLS = 8, RIGHT_WAY = 1, FOX = 4;
const T = (i: number): number => 0.100 + 0.113 * i;
/** The knot of doll i on the line (the line sags). */
export function knot(i: number): V3 { const t = T(i), a = AT.lineA, b = AT.lineB; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.05 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; }
/** The line itself. */
export const LINE_AT = (t: number): V3 => { const a = AT.lineA, b = AT.lineB; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.05 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; };
/** Where in the picture its hole is: x and y at z = 0. */
export const HOLES: readonly V2[] = Array.from({ length: DOLLS }, (_, i): V2 => [knot(i)[0] + [0.1, 0, -0.1, 0.12, 0, -0.12, 0.06, -0.1][i], [8.2, 7.5, 9.1, 7.7, 9.4, 7.9, 9.6, 8.4][i]]);

/** The far line of lamps on the mountain, seen from EYE: around, up. A road goes to and fro and gets shorter with every bend; the last lamp is a star. */
export const EYE: V3 = [1.6, 3.4, 13];
export const FAR = 142;
const BENDS: readonly V2[] = [[0.322, 0.082], [0.214, 0.099], [0.352, 0.131], [0.262, 0.149], [0.318, 0.171], [0.246, 0.194], [0.335, 0.222], [0.286, 0.238], [0.318, 0.258], [0.283, 0.281], [0.307, 0.298], [0.302, 0.318]];
/** The same with round bends: two points where there was one. */
export const ROAD: readonly V2[] = BENDS.flatMap((p, i): V2[] => { const a = BENDS[i - 1], b = BENDS[i + 1]; if (!a || !b) return [p]; const k = 0.16; return [[p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k], [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k]]; });
export const STAR: V2 = [0.3035, 0.349];
/** Poles that are really there: from the socket up the slope behind the house. x, z of each. */
export const POLES: readonly V2[] = [[8.7, -2.2], [10.4, -7.0], [12.2, -13.5], [14.9, -22.5], [18.6, -35.0], [23.4, -52.0]];

/** Where feet may go. */
export const WALK = {
  yard: [[-11.3, 2.0], [-6.2, 2.0], [-5.6, 2.35], [-1.9, 2.35], [-1.6, 2.0], [6.2, 2.0], [8.4, 1.95], [8.4, 5.3], [-11.3, 5.3]] as V2[],
  /** open when there is light up there */ road: [[8.2, 1.95], [10.6, 1.5], [10.6, 5.0], [8.2, 5.0]] as V2[],
  room: [[-1.35, -0.9], [-0.75, -0.9], [0.9, -1.4], [1.2, -1.4], [2.55, -1.4], [2.55, -0.75], [5.25, -0.75], [5.25, 1.2], [-1.35, 1.2]] as V2[],
} as const;
/** With so much wind she gets this far. n = how many dolls hang right. */
export const LIMIT = (n: number): number => -9.4 + 0.72 * n;

/** Height of the ground: a flat rock, a slope up to the right behind the house. */
export function ground(x: number, z: number): number {
  const k = Math.max(0, Math.min(1, (x - 5.2) / 4)) * Math.max(0, Math.min(1, (1.2 - z) / 4)), s = Math.max(0, -z - 0.5) * 0.105 + Math.max(0, x - 7) * 0.03;
  return s * k + 0.03 * Math.sin(x * 0.8 + z * 0.5) * Math.sin(z * 0.9 - x * 0.2);
}
