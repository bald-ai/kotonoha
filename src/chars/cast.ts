/** Everybody, by a short name: for the gallery, the pose tools and the tests. `w` = the reveal channel that gives them their colours. */
import type { Actor } from '../core/actor';
import { Beru } from './beru';
import { Crow, Duck, Hen, Heron, Sparrow } from './birds';
import { Cat } from './cat';
import { Courier } from './courier';
import { Beetle, Crab, Koi } from './critters';
import { Father, Mother } from './family';
import { Fox } from './fox';
import { Hands } from './hands';
import { Karel } from './karel';
import { LanternOne, LOOKS } from './lantern';
import { Frog, Gama, Kachi, Nagi } from './river';
import { Child, DayKeeper, Gardener, NightKeeper, SmallStone } from './stone';
import { Guard } from '../scenes/a1s3.guard';
import { Hill } from '../scenes/a1s3.hill';

/** Name → how to make one, height for the camera, most triangles allowed. */
export const CAST: Record<string, { make: (w: number) => Actor; h: number; tris: number }> = {
  courier: { make: () => new Courier(), h: 1.12, tris: 6600 },
  courier3: { make: () => new Courier().wearing('back'), h: 1.12, tris: 6600 },
  prologue: { make: () => new Courier({ dark: true }), h: 1.1, tris: 6600 },
  hands: { make: () => new Hands(), h: 0.36, tris: 10000 },
  handsDark: { make: () => new Hands({ dark: true }), h: 0.36, tris: 10000 },
  fox: { make: () => new Fox(), h: 0.80, tris: 1500 },
  koishi: { make: (word) => new SmallStone({ word }), h: 0.56, tris: 2600 },
  koishiGiant: { make: (word) => new SmallStone({ word, giant: true }), h: 0.56, tris: 6000 },
  day: { make: (word) => new DayKeeper({ word }), h: 1.42, tris: 2600 },
  night: { make: (word) => new NightKeeper({ word }), h: 2.0, tris: 2800 },
  guard: { make: (word) => new Guard({ word }), h: 3.3, tris: 9000 },
  hill: { make: (word) => new Hill({ word }), h: 3.6, tris: 8000 },
  child: { make: (word) => new Child({ word }), h: 1.02, tris: 2400 },
  mother: { make: (word) => new Mother({ word }), h: 1.80, tris: 3400 },
  father: { make: (word) => new Father({ word }), h: 1.86, tris: 3600 },
  gardener: { make: (word) => new Gardener({ word }), h: 1.15, tris: 2900 },
  hen: { make: (word) => new Hen({ word }), h: 0.56, tris: 1500 },
  hen2: { make: (word) => new Hen({ word, look: 'brown' }), h: 0.56, tris: 1500 },
  duck: { make: (word) => new Duck({ word }), h: 0.48, tris: 1500 },
  sparrow: { make: (word) => new Sparrow({ word }), h: 0.22, tris: 1500 },
  crow: { make: (word) => new Crow({ word }), h: 0.52, tris: 1500 },
  heron: { make: (word) => new Heron({ word }), h: 1.20, tris: 1500 },
  karel: { make: (word) => new Karel({ word }), h: 8.6, tris: 7000 },
  koi: { make: (word) => new Koi({ word }), h: 0.42, tris: 1200 },
  crab: { make: (word) => new Crab({ word }), h: 0.30, tris: 2200 },
  beetle: { make: (word) => new Beetle({ word }), h: 0.24, tris: 2200 },
  cat: { make: (word) => new Cat({ word }), h: 0.56, tris: 2600 },
  nagi: { make: (word) => new Nagi({ word }), h: 1.5, tris: 6800 },
  ka: { make: (word) => new Frog('か', { word }), h: 0.6, tris: 5200 },
  e: { make: (word) => new Frog('え', { word }), h: 0.75, tris: 5200 },
  ru: { make: (word) => new Frog('る', { word }), h: 1.0, tris: 5200 },
  chika: { make: (word) => new LanternOne({ ...LOOKS.chika, word }, 'chika'), h: 1.3, tris: 6000 },
  moka: { make: (word) => new LanternOne({ ...LOOKS.moka, word }, 'moka'), h: 2.2, tris: 6000 },
  beru: { make: (word) => new Beru({ word }), h: 1.55, tris: 9000 },
  kachi: { make: (word) => new Kachi({ word }), h: 1.55, tris: 5200 },
  gama: { make: (word) => new Gama({ word }), h: 0.8, tris: 5200 },
};
