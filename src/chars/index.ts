/** Everybody who lives in the game. See docs/CHARS.md. */
export { CH, dress, gain, has, PARTS, type Part } from './channels';
export { Performer, type Clip } from './perform';
export { Scarf, type ScarfMood } from './scarf';
export { Courier, DEFAULT_LOOK, type CourierAct, type CourierLook, type Headwear } from './courier';
export { Fox, type FoxAct } from './fox';
export { Crow, Duck, Hen, Heron, Sparrow, type BirdAct } from './birds';
export { Cat, type CatAct } from './cat';
export { ENVELOPE, Hands, type HandsAct, type Nudge } from './hands';
export { Karel, type KarelAct, type Socket, type Sound } from './karel';
export { FoxSheet, PAGE_RATIO } from './sheet';
export { Folk, folkRig, type Build, type FJ, type FolkAct, type FolkOptions } from './folk';
export { Frog, Gama, Kachi, Nagi, POLE, type FrogAct, type FrogSign, type GamaAct, type KachiAct, type NagiAct } from './river';
export { Beetle, Crab, Koi, type BeetleAct, type CrabAct, type KoiAct } from './critters';
export { LanternOne, LOOKS, type FolkId, type LanternAct, type LanternLook } from './lantern';
export { Father, Mother, type FatherAct, type MotherAct } from './family';
export { Child, DayKeeper, Gardener, NightKeeper, SmallStone, type ChildAct, type KeeperAct, type SmallStoneAct } from './stone';

import type { Object3D } from 'three';
import type { App } from '../core/app';
import { bus } from '../core/events';
import { CH, dress as dressUp, has } from './channels';
import { Courier as C } from './courier';

/** Nobody ever sees her double: the engine lets it rehearse (stand, walk, stand) while nothing else is going on, so that the browser has made her code fast before she needs it. */
function double(her: C): { update(dt: number): void } {
  const d = new C({ like: her }); d.stride = 1e6; let n = 0; // (no step, no sound)
  return { update: (dt) => { if (n++ % 90 === 0) { d.place([0, 0, 0]); d.steer(0, n % 180 < 90 ? 0 : 1); } d.update(dt); } };
}

/** Puts the courier into the game and keeps her (and the fox's) colours in step with the story on every scene change. */
export function installChars(app: App): C {
  const her = new C();
  app.setPlayer(her);
  app.understudies.push(double(her));
  let left: Object3D[] = []; // what the last scene hung on her
  bus.on('scene:leave', () => { her.chosen = false; left = [...her.hold.children, ...her.hand.children]; });
  bus.on('scene:enter', () => {
    for (const o of left) if (o.parent === her.hold || o.parent === her.hand) o.removeFromParent(); left = [];
    if (!her.chosen) { her.wearing(has('dress') ? 'back' : 'hat'); her.chosen = false; }
    if (has('dress')) her.badge = true;
    const r = app.ctx?.reveal; if (!r) return;
    const st = app.params.state;
    if (!st) dressUp(r); else for (const p of ['skin', 'cheeks', 'dress', 'fox'] as const) r.set(CH[p], st === 'colour' && p !== 'fox' ? 1 : 0);
  });
  return her;
}
