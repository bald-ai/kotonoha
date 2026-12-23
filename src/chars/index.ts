/** Everybody who lives in the game. See docs/CHARS.md. */
export { CH, dress, gain, has, PARTS, type Part } from './channels';
export { Performer, type Clip } from './perform';
export { Scarf, type ScarfMood } from './scarf';
export { Courier, DEFAULT_LOOK, type CourierAct, type CourierLook, type Headwear } from './courier';
export { Fox, type FoxAct } from './fox';
export { Crow, Duck, Hen, Heron, Sparrow, type BirdAct } from './birds';
export { Cat, type CatAct } from './cat';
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
import { Fox as F } from './fox';
import { SmallStone as S } from './stone';

/**
 * Nobody ever sees her double: the engine lets it rehearse while nothing else is going on, so that the browser has made her code fast before
 * she needs it. It walks, stands, goes through every mood of the scarf and the acts of an ordinary day; a second fox does the same beside it, and
 * a small stone stands for all villagers.
 */
function double(her: C): { update(dt: number): void } {
  const d = new C({ like: her }), f = new F(), v = new S(), moods = ['free', 'up', 'sad', 'dance', 'shy', 'flag'] as const, acts = ['bow', 'reach', 'hang', 'delight', 'surprise', 'give', 'look', 'nod'] as const, tricks = ['sniff', 'tilt', 'look', 'joy', 'point', 'sneeze', 'sit', 'yawn'] as const, words = ['nod', '大', 'look', 'wave', '小', 'joy'] as const;
  d.scarf.practise(); d.stride = f.stride = v.stride = 1e6; let n = 0; // (no step, no sound)
  return { update: (dt) => {
    if (n % 90 === 0) { const k = n / 90, go = k % 2; d.place([0, 0, 0]); f.place([1, 0, 0]); v.place([2, 0, 0]); d.steer(0, go); f.steer(0, go); v.steer(0, go); if (!go) { void d.play(acts[(k / 2) % acts.length]); void f.play(tricks[(k / 2) % tricks.length]); void v.play(words[(k / 2) % words.length]); } d.scarf.mood = moods[k % moods.length]; }
    d.update(dt); if (n % 3 === 0) f.update(dt * 3); else if (n % 3 === 1) v.update(dt * 3); n++;
  } };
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
