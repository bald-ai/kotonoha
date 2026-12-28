/**
 * III-1, One Passenger (the cable car): where everything stands. All other files of the scene (a3s1.*.ts) read their places from here.
 *
 * One picture: a small lit cabin on a thread, between two ledges, over a white sea of clouds; ahead a rock with one amber box on it, under a
 * huge moon; far up a black town. Everything climbs from the lower left to the upper right.
 *
 * Differences from docs/acts/act3/layout.json, and why: the lower station lies 10.4 m further left and 3.3 m further back, so that the car runs
 * exactly across the picture and the ride is long enough to be one (20 m). The car has a hinged door at BOTH ends: platforms are left of it below and
 * right of it above, and a door that swings out towards us can be seen from the front, open or shut.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Words of the scene in the order in which she gets them back: seven, and the theme of the place has seven layers. */
export const WORDS = ['光', 'ベル', 'ドア', 'ライト', 'スタート', 'ストップ', 'スープ'] as const;
/** Reveal channels. 1..7 are the words (ctx.ch), the rest are groups that take their colour together. */
export const C = {
  ground: 0, chika: 1, bell: 2, door: 3, car: 4, gear: 5, stop: 6, soup: 7,
  desk: 8, sign1: 9, sign2: 10, machine: 11, car2: 12, ice: 13, beruHut: 14,
  // light without a surface of its own (ctx.light)
  litChika: 40, litCar: 41, litMachine: 42, litHut: 43, litCar2: 44, litPost: 45, litFire: 46,
} as const;

/** The cabin. Its own frame: middle of the floor's underside, front (the open side) towards +Z, the way up to the right. */
export const CAR = {
  L: 4.4, D: 2.4, floor: 0.12, back: -1.2, hang: 4.75,
  /** Board with the controls: x of each cell, height of the row of letters and of the row of things to press. */
  board: { x0: -1.98, x1: 1.5, y0: 1.32, y1: 2.0, z: -1.05, ledge: 1.28, letters: 1.835, knobs: 1.535 },
  window: { y0: 2.08, y1: 2.68 }, ads: 2.86, /** the little advertisements hang between these two; the boss with the worn mark is right of them */ adsX: [-2.08, 1.26] as V2, boss: 1.86, bench: [1.42, 0.12, -0.78] as V3,
} as const;
export const DOCK = { low: [-19.2, 0.2, 1.2] as V3, high: [1.1, 6.2, 1.2] as V3 };
/** Car 2 waits on the far side of the station and leaves to the right and into the depth. */
export const DOCK2 = { at: [17.2, 6.2, -1.2] as V3, end: [46, 17.5, -44] as V3 };

export const P = {
  // ── lower station
  deck: { x0: -31, x1: -21.55, z0: -2.6, z1: 4.6, y: 0 },
  sign1: [-28.6, 0, -1.35] as V3, clock: [-22.5, 0, -1.75] as V3, wheel1: [-24.7, 0, 1.2] as V3,
  // ── Moon Station
  top: 6, sign2: [6.55, 6, -3.7] as V3, wheel2: [4.75, 0, 1.2] as V3, machine: [10.05, 6, -3.7] as V3, lever: [8.72, 6, -3.35] as V3, heap: [13.3, 6, -1.75] as V3, beru: [12.0, 6, -0.75] as V3, hut: [13.15, 6, -4.2] as V3,
  firs: [[3.9, 6, -3.4], [11.6, 6, -4.9]] as V3[],
  // ── far away
  moon: [8.6, 4.6, -45] as V3, moonR: 6.4, sea: -14, town: [40, 11, -72] as V3, mount: [60, -14, -86] as V3,
};
/** The board of controls, left to right. */
export type Knob = 'door' | 'light' | 'bell' | 'start' | 'stop';
export const LABEL: Record<Knob, string> = { door: 'ドア', light: 'ライト', bell: 'ベル', start: 'スタート', stop: 'ストップ' };
export const ORDER1: readonly Knob[] = ['door', 'light', 'bell', 'start', 'stop'];
export const ORDER2: readonly Knob[] = ['stop', 'door', 'start', 'light', 'bell'];

const [lx, ly, lz] = DOCK.low, [hx, hy, hz] = DOCK.high;
export const RIDE = { dx: hx - lx, dy: hy - ly, dz: hz - lz, seconds: 20 };
/** As close as the car allows: its letters are what one has to read. */
const INSIDE = { yaw: 0, pitch: 7, fov: 20, frame: [6.9, 3.88], parallax: 0.7, tall: { frame: [4.7, 6.9] } } as const;

export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [lx - 2.2, 2.5, lz - 1.2], yaw: -10, pitch: 15, fov: 20, frame: [22, 12.4], follow: 0.3, limit: [lx - 4, lz - 1.6, lx - 1.4, lz - 0.8], tall: { frame: [13, 19], follow: 0.8, limit: [lx - 8, lz - 2, lx, lz] } },
  sign: { look: [P.sign1[0] + 0.3, 1.75, P.sign1[2]], yaw: -4, pitch: 9, fov: 20, frame: [6.6, 3.7] },
  cabin: { look: [lx, ly + 1.58, lz], ...INSIDE },
  /** the same picture on the way: it goes along (a3s1.ride.ts: anchor, lead) */
  cabinGo: { look: [lx, ly + 1.58, lz], ...INSIDE, follow: 1, dead: [0, 0] },
  chika: { look: [lx + 1.0, ly + 1.02, lz], yaw: -5, pitch: 3, fov: 20, frame: [3.7, 2.08], parallax: 0.5, tall: { frame: [2.6, 3.8] } },
  round: { look: [lx + 0.10, ly + 1.12, lz + 0.2], yaw: -4, pitch: 5, fov: 20, frame: [5.3, 2.98], parallax: 0.6, tall: { frame: [3.7, 5.5] } },
  pin: { look: [lx + 0.42, ly + 0.92, lz + 0.3], yaw: -7, pitch: 4, fov: 20, frame: [3.0, 1.69], parallax: 0.5, tall: { frame: [2.4, 3.5] } },
  paw: { look: [lx - 0.86, ly + 1.20, lz], yaw: -3, pitch: 5, fov: 20, frame: [3.9, 2.19], parallax: 0.5, tall: { frame: [2.9, 4.3] } },
  night: { look: [-2.4, 5.2, -3], yaw: -6, pitch: 10, fov: 20, frame: [50, 28.1], tall: { frame: [44, 60], look: [-5, 5, -3] } },
  ride: { look: [lx, ly + 1.75, lz], yaw: -10, pitch: 12, fov: 20, frame: [20, 11.25], follow: 1, dead: [0, 0], tall: { frame: [11, 16] } },
  /** the same, a little higher: the whole moon is in it */
  rideMoon: { look: [lx + 0.8, ly + 3.1, lz], yaw: -10, pitch: 12, fov: 20, frame: [20, 11.25], follow: 1, dead: [0, 0], tall: { frame: [11, 16] } },
  river: { look: [-8.2, -4.9, -8], yaw: -8, pitch: 25, fov: 24, frame: [31.4, 17.7], tall: { look: [-10.6, -6.6, -10], frame: [19.5, 33] } },
  moon: { look: [9.6, 8.25, -1.4], yaw: 5, pitch: 11, fov: 20, frame: [18, 10.1], follow: 0.35, limit: [7.9, -2.2, 11.2, -0.8], tall: { frame: [11, 16], follow: 0.9, limit: [4, -3, 15, 0] } },
  /** where she reads alone: lever, machine, Beru, hut */
  stage: { look: [11.0, 7.32, -1.6], yaw: 2, pitch: 8, fov: 20, frame: [7.1, 4.0], follow: 0.22, limit: [10.6, -1.9, 11.5, -1.2], tall: { frame: [4.6, 6.8], follow: 0.9, limit: [9.2, -2, 12.6, -1] } },
  /** the second car and the man with the hammer */
  east: { look: [14.3, 7.8, -1.2], yaw: -4, pitch: 8, fov: 20, frame: [10.9, 6.13], tall: { frame: [6.2, 9.2] } },
  machine: { look: [9.8, 7.3, -3.3], yaw: 0, pitch: 5, fov: 20, frame: [6.0, 3.375], tall: { frame: [4.2, 6.2] } },
  beru: { look: [11.75, 6.98, -0.6], yaw: 3, pitch: 7, fov: 20, frame: [5.5, 3.1], tall: { frame: [3.6, 5.3] } },
  page: { look: [11.46, 6.10, 0.26], yaw: 4, pitch: 47, fov: 20, frame: [2.25, 1.27], parallax: 0.4, tall: { frame: [1.75, 2.6] } },
  tally: { look: [11.72, 6.98, -0.6], yaw: 3, pitch: 5, fov: 20, frame: [3.5, 1.97], tall: { frame: [2.7, 4.0] } },
  cabin2: { look: [DOCK2.at[0], DOCK2.at[1] + 1.58, DOCK2.at[2]], ...INSIDE },
  /** two faces at the front window, on the way up */
  faces: { look: [DOCK2.at[0], DOCK2.at[1] + 1.43, DOCK2.at[2] + 0.0], yaw: 74, pitch: 3, fov: 20, frame: [2.06, 1.16], follow: 1, dead: [0, 0], parallax: 0.4, tall: { frame: [2.0, 2.9] } },
  yama: { look: [25.5, 7, -30], yaw: -10, pitch: 4, fov: 20, frame: [82, 46.1], tall: { look: [40.6, 16.2, 4], frame: [45, 75] } },
  up: { look: [23, 11.6, -14], yaw: -10, pitch: 5, fov: 20, frame: [46, 25.9], tall: { frame: [34, 50] } },
};
export const spawns = { start: { at: [-29.4, 0, 2.3] as V3, yaw: 90 }, moon: { at: [4.6, 6, 1.2] as V3, yaw: 60 } };

/** Where feet may go. */
export const PLATFORM: V2[] = [[P.deck.x0 + 0.35, P.deck.z0 + 0.35], [P.deck.x1 + 0.12, P.deck.z0 + 0.35], [P.deck.x1 + 0.12, P.deck.z1 - 0.35], [P.deck.x0 + 0.35, P.deck.z1 - 0.35]];
export const STATION: V2[] = [[3.45, 2.1], [3.45, -3.9], [5, -4.6], [13.6, -4.6], [14.75, -3.2], [14.75, 1.6], [13.2, 2.35], [5.2, 2.45]];
/** The floor of the cabin, in its own frame. */
export const FLOOR = { x0: -1.85, x1: 1.72, z0: -0.62, z1: 0.86 };
export const floorAt = (d: V3, _own = true): V2[] => [[d[0] + FLOOR.x0, d[2] + FLOOR.z0], [d[0] + FLOOR.x1, d[2] + FLOOR.z0], [d[0] + FLOOR.x1, d[2] + FLOOR.z1], [d[0] + FLOOR.x0, d[2] + FLOOR.z1]];
/** Middle of every cell on the board of controls, for a given order: as wide as its letters. */
export const PITCH = 0.2;
export function cells(order: readonly Knob[]): Record<Knob, number> {
  const w = (k: Knob): number => [...LABEL[k]].length * PITCH, gap = (CAR.board.x1 - CAR.board.x0 - order.reduce((s, k) => s + w(k), 0)) / (order.length - 1), out = {} as Record<Knob, number>;
  let x: number = CAR.board.x0; for (const k of order) { out[k] = x + w(k) / 2; x += w(k) + gap; }
  return out;
}
