/** Everybody who lives in the game. See docs/CHARS.md. */
export { CH, dress, gain, has, PARTS, type Part } from './channels';
export { Performer, type Clip } from './perform';
export { Scarf, type ScarfMood } from './scarf';
export { Courier, DEFAULT_LOOK, type CourierAct, type CourierLook, type Headwear } from './courier';
export { Fox, type FoxAct } from './fox';
export { Crow, Duck, Hen, Heron, Sparrow, type BirdAct } from './birds';
export { Cat, type CatAct } from './cat';
export { Karel, type KarelAct, type Socket, type Sound } from './karel';
export { FoxSheet, PAGE_RATIO, unfolded } from './sheet';
export { Folk, folkRig, type Build, type FJ, type FolkAct, type FolkOptions } from './folk';
export { Frog, Gama, Kachi, Nagi, POLE, type FrogAct, type FrogSign, type GamaAct, type KachiAct, type NagiAct } from './river';
export { Beetle, Crab, Koi, type BeetleAct, type CrabAct, type KoiAct } from './critters';
export { LanternOne, LOOKS, type FolkId, type LanternAct, type LanternLook } from './lantern';
export { Father, Mother, type FatherAct, type MotherAct } from './family';
export { Child, DayKeeper, Gardener, NightKeeper, SmallStone, type ChildAct, type KeeperAct, type SmallStoneAct } from './stone';

import { Vector3, type Object3D } from 'three';
import type { App } from '../core/app';
import { loosen } from '../core/actor';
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
  loosen(d, d.scarf, f, v); d.scarf.practise(); d.stride = f.stride = v.stride = 1e6; let n = 0; // (no step, no sound)
  // An act, a walk, a while of doing nothing (four times as fast: a glance and a blink take seconds to come), a walk; and everything she can wear and look at. A branch
  // that is met for the first time in play costs the browser its fast code for all of it.
  const hats = ['hat', 'back', 'hood'] as const, bases = ['stand', 'read', 'show', 'point', 'sit', 'carry', 'warm', 'holdOut'] as const, spot = { pos: new Vector3(2, 1, 3) };
  return { update: (dt) => {
    const k = Math.floor(n / 90), part = k % 4;
    if (n % 90 === 0) {
      const go = part % 2, a = k >> 2; d.place([0, 0, 0]); f.place([1, 0, 0]); v.place([2, 0, 0]); d.steer(0, go); f.steer(0, go); v.steer(0, go); d.settle(part === 2 ? bases[a % bases.length] : 'stand'); if (!part) { void d.play(acts[a % acts.length]); void f.play(tricks[a % tricks.length]); void v.play(words[a % words.length]); }
      d.scarf.mood = moods[k % moods.length]; d.wearing(hats[a % 3]); d.badge = a % 2 > 0; d.nose = a % 4 === 1 ? 0.7 : 0; for (const who of [d, f, v]) who.lookAt(part > 1 && a % 2 ? spot : null);
    }
    const t = part === 2 ? dt * 4 : dt; d.update(t); if (n % 3 === 0) f.update(t * 3); else if (n % 3 === 1) v.update(t * 3); n++;
  } };
}

/** Puts the courier into the game and keeps her (and the fox's) colours in step with the story on every scene change. */
export function installChars(app: App): C {
  const her = new C();
  app.setPlayer(her);
  app.understudies.push(double(her));
  let left: Object3D[] = []; // what the last scene hung on her
  bus.on('scene:leave', () => { her.chosen = false; left = [...her.hold.children, ...her.hand.children]; });
  const dressed = (): void => {
    for (const o of left) if (o.parent === her.hold || o.parent === her.hand) o.removeFromParent(); left = [];
    if (!her.chosen) { her.wearing(has('dress') ? 'back' : 'hat'); her.chosen = false; }
    if (has('dress')) her.badge = true;
    const r = app.ctx?.reveal; if (!r) return;
    const st = app.params.state;
    if (!st) dressUp(r); else for (const p of ['skin', 'cheeks', 'dress', 'fox'] as const) r.set(CH[p], st === 'colour' && p !== 'fox' ? 1 : 0);
  };
  bus.on('scene:enter', dressed); bus.on('scene:backdrop', dressed); // (on the cover, too: she looks as she did when the game was closed)
  return her;
}
