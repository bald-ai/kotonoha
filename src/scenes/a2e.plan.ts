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
  /** The whole place: the line of dolls against the storm, the house, the first poles. */
  main: { look: [0.7, 4.75, 0], yaw: 0, pitch: 6, fov: 24, frame: [23.2, 13.05], parallax: 0.5, tall: { look: [-1.2, 6.4, 0], frame: [16.5, 25] } },
  /** Pot, room, window, socket and roof sign in one: everything one has to compare. */
  house: { look: [0.75, 4.15, 0], yaw: 0, pitch: 6, fov: 24, frame: [15.3, 8.6], parallax: 0.45, tall: { look: [0.6, 5.2, 0], frame: [12.6, 19] } },
  yard: { look: [-4.4, 2.35, 1.5], yaw: 0, pitch: 8, fov: 24, frame: [9.4, 5.3], parallax: 0.4, tall: { look: [-3.8, 3.0, 1.5], frame: [6.6, 10] } },
  room: { look: [2.05, 4.55, -0.8], yaw: 0, pitch: 5, fov: 24, frame: [8.7, 4.9], parallax: 0.4, tall: { look: [2.6, 4.9, -0.8], frame: [6.2, 9.4] } },
  bed: { look: [3.55, 4.25, -0.8], yaw: 0, pitch: 5, fov: 24, frame: [5.2, 2.93], parallax: 0.3, tall: { look: [3.5, 4.4, -0.8], frame: [3.8, 5.6] } },
  roof: { look: [1.9, 6.9, 0.6], yaw: 0, pitch: 3, fov: 24, frame: [9.6, 5.4], parallax: 0.4, tall: { look: [1.9, 7.2, 0.6], frame: [6.6, 10] } },
  plug: { look: [6.0, 2.35, 1.0], yaw: 0, pitch: 7, fov: 24, frame: [8.2, 4.6], parallax: 0.4, tall: { look: [6.0, 2.9, 1.0], frame: [5.4, 8.2] } },
  /** The picture for the wall: the house below, and the light that runs up the mountain until it is a star. */
  line: { look: [7.4, 9.6, -6], yaw: 0, pitch: -5, fov: 28, frame: [31, 17.4], parallax: 0.5, tall: { look: [6.4, 11.4, -6], frame: [17, 26] } },
  dome: { look: [4.66, 3.655, 0.15], yaw: 0, pitch: 15, fov: 22, frame: [1.62, 0.911], parallax: 0.12, near: false, tall: { frame: [1.58, 2.4] } },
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
  her: [-10.1, 0, 4.1] as V3, back: [-10.55, 0, 2.6] as V3, backHer: [-10.1, 3.6] as V2,
  /** the line: from its post to the chimney */ post: [-10.75, 0, 0.7] as V3, lineA: [-10.7, 5.15, 0.7] as V3, lineB: [-2.75, 5.75, 0.35] as V3,
  stove: [-3.75, 0, 1.0] as V3, /** the iron pot, the hollow under the lid, the lid */ pot: [-3.75, 1.02, 1.15] as V3, hollow: [-3.75, 1.98, 1.42] as V3, lid: [-3.75, 2.72, 1.28] as V3, cook: [-2.55, 2.75] as V2,
  chimney: [-2.6, 0, -0.75] as V3, /** where weather comes out */ mouth: [-3.05, 9.75, -0.75] as V3,
  scroll: [-5.55, 0, 0.55] as V3, curl: [-6.35, 0.02, 3.35] as V3, broom: [-4.95, 0.02, 3.95] as V3, frog: [-7.9, 0, 2.9] as V3,
  /** where the cloud lies down for her */ lies: [-0.7, 0, 2.95] as V3, land: [0.25, UP, 1.05] as V3, ladder: [0.35, 0, 1.72] as V3, foot: [0.35, 0, 2.35] as V3, top: [0.35, UP, 1.05] as V3,
  drum: [0.0, UP, -1.75] as V3, drumHer: [0.75, UP, -0.45] as V3, window: [1.95, 4.95, HOUSE.back] as V3, picture: [3.72, 5.02, HOUSE.back + 0.05] as V3,
  bed: [3.72, UP, -1.75] as V3, lap: [3.70, UP + 0.82, -1.12] as V3, /** the floor in front of the bed */ bedHer: [2.55, UP, -0.35] as V3, hook: [1.85, UP + 0.03, 0.55] as V3,
  dome: [4.66, UP + 0.34, -0.1] as V3, domeHer: [3.75, UP, 0.45] as V3,
  /** three boards on the roof, x of each */ sign: [0.42, 1.92, 3.42] as const, signY: 7.12, signZ: 1.0, signSize: 1.12, roofFox: [-1.05, 6.72, 0.85] as V3,
  socket: [7.25, 1.32, 1.35] as V3, socketHer: [6.65, 2.45] as V2, plate: [7.25, 2.62, 1.32] as V3, poles: [7.25, 0, 1.15] as V3,
  exit: [10.3, 0.9, 1.6] as V3, exitHer: [9.9, 2.5] as V2,
} as const;

/** Eight on the line, from her to the house. One hangs the right way round from the beginning; one has ears. */
export const DOLLS = 8, RIGHT_WAY = 1, FOX = 4;
const T = (i: number): number => 0.115 + 0.112 * i;
/** The knot of doll i on the line (the line sags). */
export function knot(i: number): V3 { const t = T(i), a = AT.lineA, b = AT.lineB; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.05 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; }
/** The line itself. */
export const LINE_AT = (t: number): V3 => { const a = AT.lineA, b = AT.lineB; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.05 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; };
/** Where in the picture its hole is: x and y at z = 0. */
export const HOLES: readonly V2[] = Array.from({ length: DOLLS }, (_, i): V2 => [knot(i)[0] + [0.1, 0, -0.1, 0.12, 0, -0.12, 0.06, -0.1][i], [6.9, 6.35, 7.6, 6.7, 7.85, 6.85, 8.0, 7.15][i]]);

/** The far line of lamps on the mountain, seen from EYE: around, up. A road goes to and fro and gets shorter with every bend; the last lamp is a star. */
export const EYE: V3 = [1.6, 3.4, 13];
export const FAR = 142;
export const ROAD: readonly V2[] = [[0.165, -0.010], [0.300, 0.034], [0.196, 0.076], [0.322, 0.118], [0.232, 0.152], [0.330, 0.186], [0.262, 0.212], [0.322, 0.236], [0.286, 0.256], [0.306, 0.280]];
export const STAR: V2 = [0.300, 0.352];
/** Poles that are really there: from the socket up the slope behind the house. x, z of each. */
export const POLES: readonly V2[] = [[8.6, -1.6], [10.4, -5.0], [12.9, -9.4], [16.2, -14.8], [20.4, -21.5], [24.2, -30.5]];

/** Where feet may go. */
export const WALK = {
  yard: [[-11.3, 2.0], [-6.2, 2.0], [-5.6, 2.35], [-1.9, 2.35], [-1.6, 2.0], [6.2, 2.0], [6.5, 2.0], [6.5, 5.3], [-11.3, 5.3]] as V2[],
  /** open when there is light up there */ road: [[6.2, 1.95], [10.6, 1.5], [10.6, 5.0], [6.2, 5.0]] as V2[],
  room: [[-1.35, -1.0], [-0.75, -1.0], [0.9, -2.7], [2.55, -2.7], [2.55, -0.75], [5.25, -0.75], [5.25, 1.2], [-1.35, 1.2]] as V2[],
} as const;
/** With so much wind she gets this far. n = how many dolls hang right. */
export const LIMIT = (n: number): number => -9.4 + 0.72 * n;

/** Height of the ground: a flat rock, a slope up to the right behind the house. */
export function ground(x: number, z: number): number {
  const s = Math.max(0, x - 6.6) * 0.16 + Math.max(0, -z - 0.5) * 0.26, k = Math.max(0, Math.min(1, (x - 5.2) / 4)) * Math.max(0, Math.min(1, (1.2 - z) / 4));
  return s * k + 0.03 * Math.sin(x * 0.8 + z * 0.5) * Math.sin(z * 0.9 - x * 0.2);
}
