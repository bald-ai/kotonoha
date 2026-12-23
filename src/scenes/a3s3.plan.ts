/**
 * III-3, It Used to Know Everybody (the robot): where everything stands. All other files of the scene (a3s3.*.ts) read their places from here.
 *
 * One picture: a big gentle machine asleep in the snow between dead street lamps, and over it, three letters of frost as tall as a house: the
 * sound of silence. She comes in from the left; what she needs lies on the left, what she wants is in the black shed on the right.
 *
 * Differences from docs/acts/act3/layout.json, and why: robot and shed stand closer together, so that the long arm really reaches the heap and the
 * crank. The letters hang in the plane of the robot, not behind it, because in the end they come down and lie on its shoulders.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** What she gets back, in the order of the story. The music of the place counts these, and the first one is the heart: before it there is none. */
export const WORDS = ['心', '見', 'ロボット', 'カレル'] as const;
/** Reveal channels. 1..4 are the words (ctx.ch), the rest are groups that take their colour together. */
export const C = {
  ground: 0, robot: 1, plate: 2, stencil: 3, badge: 4,
  taro: 8, barrel: 9, wheel: 10, ice: 11, plan: 12, shed: 13, chika: 14, yard: 15, town: 16, heap: 17, fir: 18, lift: 19,
  // light without a surface of its own (ctx.light)
  litEye: 40, litShed: 41, litHeart: 42, litIce: 43, litPole: 44, litYard: 45, litRoof: 46, litLane1: 47, litLane2: 48, litLane3: 49, litChika: 50, litTea: 51, litTown: 52,
} as const;

export const P = {
  robot: [2.6, 0, -5.2] as V3, robotYaw: 0.10,
  /** Where she stands when she gives it something. */
  step: [2.55, 0, -1.75] as V3,
  plan: [-2.4, 0, -6.0] as V3, planYaw: 0.18,
  taro: [-7.6, 0, 1.8] as V3, barrel: [-13.4, 0, -3.2] as V3, wheel: [-5.9, 0, -6.7] as V3, ice: [-9.6, 0, -3.6] as V3,
  heap: [12.1, 0, -0.9] as V3, heapR: [3.9, 2.0] as V2,
  /** The ball that the hand makes of it, when it is finished. */
  ball: [7.2, 0, 0.6] as V3,
  crank: [8.56, 1.85, -3.15] as V3,
  shed: { x0: 8.9, x1: 17.3, z0: -7.9, z1: -2.6, h: 6.4 },
  lift: [14.4, 0, -5.4] as V3, liftTop: 3.55,
  /** The three drawers on the back wall: x, and how high. */
  drawers: { note: 11.35, coat: 13.45, heart: 15.55, y: 4.95, z: -7.55 },
  shiin: { x: [-4.4, 2.5, 9.2] as V3, y: 10.1, z: -5.6, size: 5.2 },
  sled: [-4.4, 0, 3.6] as V3, fir: [13.6, 0, 6.2] as V3,
  exit: [25.5, 0, 5.4] as V3,
  /** Street lamps along the way out: x, z. */
  lane: [[19.4, 2.4], [23.0, 2.7], [26.6, 3.0]] as V2[],
};

const [rx, , rz] = P.robot;
export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [2.4, 5.3, -3.2], yaw: 6, pitch: 10, fov: 20, frame: [30.5, 17.2], tall: { frame: [15, 23], look: [2.6, 4.8, -3.2] } },
  walk: { look: [1, 3.0, -1.6], yaw: 6, pitch: 14, fov: 20, frame: [21.3, 12], follow: 1, limit: [-9.4, -3.8, 10.4, 0.6], tall: { frame: [11.5, 17], limit: [-13, -4, 15, 3] } },
  /** The whole machine, sockets and face. */
  robot: { look: [rx + 0.75, 3.05, rz + 1.6], yaw: 3, pitch: 8, fov: 20, frame: [12.6, 7.1], tall: { frame: [7.4, 11], look: [rx + 0.4, 3.4, rz + 1.6] } },
  board: { look: [rx, 2.35, rz + 1.6], yaw: 0, pitch: 6, fov: 20, frame: [6.8, 3.83], tall: { frame: [4.6, 6.9] } },
  arm: { look: [6.9, 2.7, -2.6], yaw: 4, pitch: 10, fov: 20, frame: [16.4, 9.25], tall: { frame: [10, 15] } },
  /** Its eye and the black shed in one picture. */
  both: { look: [8.6, 3.7, -4.2], yaw: 2, pitch: 7, fov: 20, frame: [21.5, 12.1], tall: { frame: [14, 21] } },
  /** The silence has come down and lies on its shoulders. */
  hush: { look: [2.5, 3.95, -3.8], yaw: 4, pitch: 7, fov: 20, frame: [17.6, 9.9], tall: { frame: [10.5, 16] } },
  shed: { look: [12.9, 3.15, -5.0], yaw: -4, pitch: 8, fov: 20, frame: [14.6, 8.2], tall: { frame: [9.4, 14] } },
  high: { look: [13.45, 4.35, -6.8], yaw: -3, pitch: 5, fov: 20, frame: [9.4, 5.3], tall: { frame: [6.4, 9.6] } },
  /** The open notebook. */
  book: { look: [P.drawers.note + 1.3, P.liftTop + 1.3, P.shed.z1 - 0.5], yaw: -3, pitch: 5, fov: 20, frame: [5.4, 3.04], tall: { frame: [3.9, 5.8] } },
  heart: { look: [rx + 0.1, 3.35, rz + 1.4], yaw: 4, pitch: 6, fov: 20, frame: [11, 6.2], tall: { frame: [7, 10.5] } },
  /** Eight metres of him, on his feet. */
  stand: { look: [rx + 0.2, 4.35, rz + 2.4], yaw: 5, pitch: 7, fov: 20, frame: [18.6, 10.45], tall: { frame: [11, 16.5] } },
  /** He does his job: at the teapot; at the snowman. */
  job: { look: [-0.9, 3.9, 0.4], yaw: 4, pitch: 8, fov: 20, frame: [18.2, 10.2], tall: { frame: [11, 16.5] } },
  job2: { look: [5.0, 3.9, -1.0], yaw: 3, pitch: 8, fov: 20, frame: [18.2, 10.2], tall: { frame: [11, 16.5] } },
  /** A pole with a flame on it, a small person, and somebody even smaller in front of her boots. */
  fox: { look: [rx - 1.4, 1.9, rz + 5.0], yaw: 16, pitch: 9, fov: 20, frame: [10.2, 5.75], tall: { frame: [6.6, 10] } },
  /** Bent over her: the stone on its forehead. */
  brow: { look: [rx + 0.2, 3.25, rz + 2.6], yaw: 8, pitch: 7, fov: 20, frame: [13.0, 7.3], tall: { frame: [8, 12] } },
  seen: { look: [rx + 0.1, 4.75, rz + 1.6], yaw: 8, pitch: 3, fov: 20, frame: [7.6, 4.3], tall: { frame: [6, 9] } },
  badge: { look: [rx - 0.55, 2.95, rz + 1.2], yaw: -6, pitch: 3, fov: 20, frame: [4.4, 2.48], tall: { frame: [3.2, 4.8] } },
  offer: { look: [rx + 0.4, 3.5, rz + 2.8], yaw: 5, pitch: 8, fov: 20, frame: [14.6, 8.2], tall: { frame: [9, 13.5] } },
  /** On his shoulder. */
  go: { look: [6, 4.3, 0.5], yaw: 4, pitch: 7, fov: 20, frame: [18.6, 10.45], follow: 1, dead: [0.12, 0.4], limit: [2, -1, 25, 3], tall: { frame: [11, 16.5] } },
  face: { look: [rx + 0.2, 5.0, rz + 1.2], yaw: 7, pitch: 3, fov: 20, frame: [7.4, 4.2], tall: { frame: [5, 7.5] } },
};
export const spawns = { gate: { at: [-18.4, 0, 5.2] as V3, yaw: 100 }, robot: { at: [2.4, 0, 0.6] as V3, yaw: 180 } };

/** Where feet may go. */
export const YARD: V2[] = [[-19.6, 6.6], [-19.4, 1.4], [-17.4, -4.8], [-12, -6.6], [3, -7.0], [8.3, -6.2], [8.3, -2.2], [18.4, -2.2], [19.4, 0.5], [27.5, 3.6], [27.5, 7.0], [19, 7.6], [-19.0, 7.6]];
export const SHED: V2[] = [[9.3, -2.0], [17.0, -2.0], [17.0, -7.2], [9.3, -7.2]];
