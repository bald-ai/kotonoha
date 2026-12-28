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
  taro: 8, barrel: 9, wheel: 10, ice: 11, plan: 12, shed: 13, chika: 14, yard: 15, town: 16, heap: 17, fir: 18, lift: 19, scrap: 20,
  // light without a surface of its own (ctx.light)
  litEye: 40, litShed: 41, litHeart: 42, litIce: 43, litPole: 44, litYard: 45, litRoof: 46, litLane1: 47, litLane2: 48, litLane3: 49, litChika: 50, litTea: 51, litTown: 52, litPool: 53, litMouth: 54,
} as const;

export const P = {
  /** Its place, and how much bigger it is than the model (8 m): in this picture nobody is bigger than he is. */
  robot: [1.9, 0, -5.2] as V3, robotYaw: 0.10, robotS: 1.14,
  /** Where she stands when she gives it something. */
  step: [1.85, 0, -1.4] as V3,
  plan: [-2.4, 0, -6.0] as V3, planYaw: 0.18,
  taro: [-7.6, 0, 1.8] as V3, barrel: [-13.4, 0, -3.2] as V3, wheel: [-5.9, 0, -6.7] as V3, ice: [-9.6, 0, -3.6] as V3,
  heap: [12.1, 0, -0.9] as V3, heapR: [3.9, 2.0] as V2,
  /** The ball that the hand makes of it, when it is finished. */
  ball: [7.2, 0, 0.6] as V3,
  crank: [8.56, 1.85, -3.15] as V3,
  shed: { x0: 8.9, x1: 17.3, z0: -7.9, z1: -2.6, h: 6.4 },
  /** Its posts stand in the gaps between the drawers: nothing may cross a label. */
  lift: [13.45, 0, -5.4] as V3, liftTop: 3.55,
  /** The three drawers on the back wall: x, and how high. */
  drawers: { note: 11.35, coat: 13.45, heart: 15.55, y: 4.95, z: -7.55 },
  shiin: { x: [-5.1, 1.9, 8.8] as V3, y: 10.75, z: -5.6, size: 5.6 },
  sled: [-3.2, 0, 4.5] as V3, fir: [13.6, 0, 6.2] as V3,
  exit: [25.5, 0, 5.4] as V3,
  /** Street lamps along the way out: x, z. */
  lane: [[19.4, 2.4], [23.0, 2.7], [26.6, 3.0]] as V2[],
};

const [rx, , rz] = P.robot, S = P.robotS;
export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [2.7, 5.7, -3.2], yaw: 6, pitch: 5.5, fov: 20, frame: [29.6, 16.65], tall: { frame: [15.5, 24], look: [2.2, 5.4, -3.2] } },
  /** The first look: he is asleep before the moon, and far to the left somebody small comes in with somebody who carries the only light. */
  first: { look: [-0.7, 5.75, -3.2], yaw: 6, pitch: 5.5, fov: 20, frame: [29.6, 16.65], tall: { frame: [17.5, 27], look: [-4.2, 5.4, -3.2] } },
  walk: { look: [1, 2.55, -1.2], yaw: 6, pitch: 12, fov: 20, frame: [17.4, 9.8], follow: 1, limit: [-11.4, -3.8, 12.2, 1.4], tall: { frame: [10, 15], limit: [-14, -4, 16, 3] } },
  /** The tin dog, and two words side by side in the snow: they must be easy to read here, because here the rule is learned. */
  dog: { look: [-5.5, 1.75, 1.0], yaw: 4, pitch: 10, fov: 20, frame: [11.6, 6.55], tall: { frame: [7.6, 11.4] } },
  /** She has a word in her arms, and there is the hole it belongs into: both in one picture. */
  bring: { look: [-1.3, 3.55, -1.6], yaw: 5, pitch: 8, fov: 20, frame: [20.6, 11.6], tall: { frame: [11, 16.5], look: [-1.4, 3.6, -1.6] } },
  /** Close to a thing that makes a sound: what jumps out of it is meant to be read. */
  roll: { look: [P.barrel[0] + 0.6, 1.95, P.barrel[2] + 0.6], yaw: 5, pitch: 10, fov: 20, frame: [11.4, 6.4], tall: { frame: [7.4, 11] } },
  spin: { look: [-7.3, 2.25, -4.4], yaw: 5, pitch: 9, fov: 20, frame: [11.8, 6.65], tall: { frame: [7.8, 11.7] } },
  /** The whole machine, sockets and face. */
  robot: { look: [rx + 0.85, 3.42, rz + 1.7], yaw: 3, pitch: 6.5, fov: 20, frame: [16, 9], tall: { frame: [8.4, 12.5], look: [rx + 0.4, 3.8, rz + 1.7] } },
  board: { look: [rx, 2.35 * S, rz + 1.6 * S], yaw: 0, pitch: 6, fov: 20, frame: [7.6, 4.28], tall: { frame: [5.2, 7.8] } },
  arm: { look: [6.9, 3.2, -2.6], yaw: 4, pitch: 9, fov: 20, frame: [18.2, 10.25], tall: { frame: [10, 15] } },
  /** What it is all for: the arm, the heap, and something red in the black shed behind it. */
  want: { look: [10.4, 3.5, -3.4], yaw: 0, pitch: 7, fov: 20, frame: [17.6, 9.9], tall: { frame: [10.4, 15.6] } },
  /** Its eye and the black shed in one picture. */
  both: { look: [8.3, 4.1, -4.2], yaw: 2, pitch: 6, fov: 20, frame: [22, 12.4], tall: { frame: [14.5, 21.8] } },
  /** The silence has come down and lies on its shoulders. */
  hush: { look: [rx, 3.85, -3.8], yaw: 4, pitch: 6, fov: 20, frame: [20, 11.3], tall: { frame: [11.4, 17] } },
  /** Two hearts in one picture: his, and a small person in front of it. */
  own: { look: [rx + 0.15, 2.5, rz + 2.4], yaw: 4, pitch: 6, fov: 20, frame: [13.6, 7.68], tall: { frame: [7.6, 11.4], look: [rx + 0.15, 3.1, rz + 2.4] } },
  shed: { look: [12.9, 3.15, -5.0], yaw: -4, pitch: 8, fov: 20, frame: [14.6, 8.2], tall: { frame: [9.4, 14] } },
  high: { look: [13.45, 4.35, -6.8], yaw: -3, pitch: 5, fov: 20, frame: [9.4, 5.3], tall: { frame: [6.4, 9.6] } },
  /** The open notebook. */
  book: { look: [P.drawers.note + 1.3, P.liftTop + 1.3, P.shed.z1 - 0.5], yaw: -3, pitch: 5, fov: 20, frame: [5.4, 3.04], tall: { frame: [3.9, 5.8] } },
  heart: { look: [rx + 0.1, 3.35 * S, rz + 1.6], yaw: 4, pitch: 5, fov: 20, frame: [12.2, 6.86], tall: { frame: [7.8, 11.7] } },
  /** Eight metres of him, on his feet. */
  stand: { look: [rx + 0.2, 3.95, rz + 2.4], yaw: 5, pitch: 5, fov: 20, frame: [21.8, 12.26], tall: { frame: [12.5, 18.7] } },
  /** He does his job: at the teapot; at the snowman. */
  job: { look: [-1.4, 4.4, 0.4], yaw: 4, pitch: 7, fov: 20, frame: [20.2, 11.4], tall: { frame: [12.4, 18.6] } },
  job2: { look: [4.6, 4.4, -1.0], yaw: 3, pitch: 7, fov: 20, frame: [20.2, 11.4], tall: { frame: [12.4, 18.6] } },
  /** A pole with a flame on it, a small person, and somebody even smaller in front of her boots. */
  fox: { look: [rx - 1.4, 1.9, rz + 5.0], yaw: 16, pitch: 9, fov: 20, frame: [10.2, 5.75], tall: { frame: [6.6, 10] } },
  /** A hand as big as she is, on her hat. */
  pat: { look: [rx - 0.55, 1.95, rz + 5.7], yaw: 14, pitch: 8, fov: 20, frame: [8.4, 4.73], tall: { frame: [5.6, 8.4] } },
  /** Bent over her: the stone on its forehead. */
  brow: { look: [rx + 0.2, 3.2, rz + 2.7], yaw: 8, pitch: 6, fov: 20, frame: [16.6, 9.35], tall: { frame: [9, 13.5] } },
  seen: { look: [rx + 0.1, 4.75 * S, rz + 1.8], yaw: 8, pitch: 2, fov: 20, frame: [8.6, 4.84], tall: { frame: [6.8, 10.2] } },
  badge: { look: [rx - 0.55 * S, 2.95 * S, rz + 1.35], yaw: -6, pitch: 3, fov: 20, frame: [5.0, 2.8], tall: { frame: [3.6, 5.4] } },
  offer: { look: [rx + 0.5, 3.6, rz + 3.0], yaw: 5, pitch: 7, fov: 20, frame: [16.4, 9.2], tall: { frame: [10.2, 15.3] } },
  /** On his shoulder. */
  go: { look: [6, 4.55, 0.5], yaw: 4, pitch: 6, fov: 20, frame: [20.8, 11.7], follow: 1, dead: [0.12, 0.4], limit: [2, -1, 25, 3], tall: { frame: [12.4, 18.6] } },
  face: { look: [rx + 0.2, 5.0 * S, rz + 1.35], yaw: 7, pitch: 2, fov: 20, frame: [8.4, 4.75], tall: { frame: [5.7, 8.5] } },
};
export const spawns = { gate: { at: [-10.4, 0, 4.6] as V3, yaw: 100 }, robot: { at: [2.4, 0, 0.6] as V3, yaw: 180 } };

/** Where feet may go. */
export const YARD: V2[] = [[-19.6, 6.6], [-19.4, 1.4], [-17.4, -4.8], [-12, -6.6], [3, -7.0], [8.3, -6.2], [8.3, -2.2], [18.4, -2.2], [19.4, 0.5], [27.5, 3.6], [27.5, 7.0], [19, 7.6], [-19.0, 7.6]];
export const SHED: V2[] = [[9.3, -2.0], [17.0, -2.0], [17.0, -7.2], [9.3, -7.2]];
