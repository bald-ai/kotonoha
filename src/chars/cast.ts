/** Everybody, by a short name: for the gallery, the pose tools and the tests. `w` = the reveal channel that gives them their colours. */
import type { Actor } from '../core/actor';
import { Cat } from './cat';
import { Courier } from './courier';
import { Fox } from './fox';
import { Child, DayKeeper, NightKeeper, SmallStone } from './stone';

/** Name → how to make one, height for the camera, most triangles allowed. */
export const CAST: Record<string, { make: (w: number) => Actor; h: number; tris: number }> = {
  courier: { make: () => new Courier(), h: 1.12, tris: 6600 },
  courier3: { make: () => new Courier().wearing('back'), h: 1.12, tris: 6600 },
  prologue: { make: () => new Courier({ dark: true }), h: 1.1, tris: 6600 },
  fox: { make: () => new Fox(), h: 0.62, tris: 1500 },
  koishi: { make: (word) => new SmallStone({ word }), h: 0.56, tris: 2600 },
  day: { make: (word) => new DayKeeper({ word }), h: 1.42, tris: 2600 },
  night: { make: (word) => new NightKeeper({ word }), h: 2.0, tris: 2800 },
  child: { make: (word) => new Child({ word }), h: 1.02, tris: 2400 },
  cat: { make: (word) => new Cat({ word }), h: 0.56, tris: 2600 },
};
