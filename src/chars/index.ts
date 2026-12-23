/** Everybody who lives in the game. See docs/CHARS.md. */
export { CH, dress, gain, has, PARTS, type Part } from './channels';
export { Performer, type Clip } from './perform';
export { Scarf, type ScarfMood } from './scarf';
export { Courier, DEFAULT_LOOK, type CourierAct, type CourierLook, type Headwear } from './courier';
export { Fox, type FoxAct } from './fox';
export { Cat, type CatAct } from './cat';
export { ENVELOPE, Hands, type HandsAct, type Nudge } from './hands';
export { FoxSheet, PAGE_RATIO } from './sheet';
export { Folk, folkRig, type Build, type FJ, type FolkAct, type FolkOptions } from './folk';
export { Frog, Gama, Kachi, Nagi, POLE, type FrogAct, type FrogSign, type GamaAct, type KachiAct, type NagiAct } from './river';
export { Child, DayKeeper, Gardener, NightKeeper, SmallStone, type ChildAct, type KeeperAct, type SmallStoneAct } from './stone';

import type { App } from '../core/app';
import { bus } from '../core/events';
import { CH, dress as dressUp } from './channels';
import { Courier as C } from './courier';

/** Puts the courier into the game and keeps her (and the fox's) colours in step with the story on every scene change. */
export function installChars(app: App): C {
  const her = new C();
  app.setPlayer(her);
  bus.on('scene:enter', () => {
    const r = app.ctx?.reveal; if (!r) return;
    const st = app.params.state;
    if (!st) dressUp(r); else for (const p of ['skin', 'cheeks', 'dress', 'fox'] as const) r.set(CH[p], st === 'colour' && p !== 'fox' ? 1 : 0);
  });
  return her;
}
