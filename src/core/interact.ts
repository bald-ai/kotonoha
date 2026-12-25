/**
 * Interactables — things the player can click, tap, or walk up to and press E.
 *
 *   ctx.interact({
 *     id: 'bell', at: [2, 1.4, 0], r: 0.6, stand: [2, 0.9], label: 'Bell',
 *     use: async () => { await ctx.tween(0.6, (k) => { bell.rotation.z = Math.sin(k * 12) * 0.3 * (1 - k); }); store.set('bell.rung'); },
 *   });
 *
 * The click is answered in the same frame (event 'use:start'), then the player walks to `stand`, turns to `at`, and use() runs.
 * While use() is running the world doesn't take clicks. Targets are never smaller than a fingertip, whatever `r` says.
 */
import { Vector3 } from 'three';
import { len2, type V2, type V3 } from '../kit/geo';
import type { StrId } from '../game/strings';
import type { CameraRig } from './camera';

/** Why something that is asleep does nothing now: a line of the narrator (several take turns), with what she and the fox do about it. */
export interface Why {
  say?: StrId | readonly StrId[];
  /** What it sounds like: a small breath, somewhere hollow, two pats on cloth (her hands are full), two notes that go down (not yet), a dry tap (the usual). */
  why?: 'asleep' | 'dark' | 'full' | 'later' | 'no';
  /** An act of her body instead of the usual look, once she stands before it. */
  her?: string;
  /** An act of the fox. */
  fox?: string;
  /** She stays where she is. */
  stay?: boolean;
}
/** null = the usual: she goes there and looks, the fox looks, a soft sound. true = it has answered by itself (a gesture of its own). false = it is not there: the click means what lies behind it. */
export type Not = StrId | readonly StrId[] | Why | boolean | null | undefined;

export interface InteractDef {
  id: string;
  /** Middle of the thing: a point, or something that moves (actor, or an object with a position). */
  at: V3 | { readonly pos: Vector3 } | { readonly position: Vector3 };
  /** Raises the click point above a moving thing's feet. Default 0.6 for actors. */
  lift?: number;
  /** Size of the clickable ball in metres. Default 0.7. */
  r?: number;
  /** Where to stand. Default: as close as the floor allows. */
  stand?: V2 | V3;
  /** How close is close enough when there is no `stand`. Default r + 0.5. */
  near?: number;
  /** She holds out a leaf to it (its id). Return true when it has answered in its own way: then the leaf stays in her hand. */
  given?: (item: string) => boolean | void;
  /** Works from anywhere, without walking there. */
  remote?: boolean;
  /** Only for a mouse or a finger: the use key never means it, and standing next to it shows no card. */
  pointer?: boolean;
  /** Close-ups, and writing that can only be read: no ring of ink where it is used, no gold line (the picture has room for 16 of those). */
  quiet?: boolean;
  /** Shown by the UI on hover. */
  label?: string;
  /** What it is made of, for the sound when she touches it ('wood', 'stone', 'water' …); false = silent. Without it the name says it (src/game/touch.ts). */
  touch?: 'paper' | 'wood' | 'stone' | 'metal' | 'glass' | 'water' | 'cloth' | 'leaf' | 'snow' | false;
  /** The small tag with what she knows of the writing hangs below the thing, not above it: what stands above is what one wants to compare it with. */
  under?: boolean;
  /** The Japanese sign on it, if any: the hover card shows what the player already knows (or guessed) about it. */
  sign?: string;
  /** How that is said is the riddle: the card keeps it to itself until she has found it out. */
  mum?: boolean;
  /** Only there while this is true. */
  when?: () => boolean;
  /** She clicks it while `when` says no (src/game/asleep.ts). Left out: the usual answer, if there is something to be seen. Asked at a click, never per frame. */
  not?: Not | (() => Not);
  /** Wins over others that overlap on screen. Default 0. */
  priority?: number;
  use: () => void | Promise<void>;
}

export class Interactable {
  enabled = true;
  /** 0..1, how strongly it is marked as usable right now (fades in and out). */
  seen = -0;
  readonly pos = new Vector3();
  constructor(readonly def: InteractDef) { this.track(); }
  get id(): string { return this.def.id; }
  /** Can it be used? Asks `when()` now. */
  get active(): boolean { return this.enabled && (!this.def.when || this.def.when()); }
  /** The same, as it was a few frames ago at most. */
  on = false;
  track(): void {
    const a = this.def.at;
    if ('pos' in a) { this.pos.copy(a.pos); this.pos.y += this.def.lift ?? 0.6; } else if ('position' in a) { this.pos.copy(a.position); this.pos.y += this.def.lift ?? 0; } else this.pos.set(a[0], a[1] + (this.def.lift ?? 0), a[2]);
  }
}

const p = { x: 0, y: 0 };

export class Interactables {
  readonly list: Interactable[] = [];
  add(def: InteractDef): Interactable {
    if (this.list.some((i) => i.id === def.id)) throw new Error(`Interactable "${def.id}" exists already in this scene`);
    const i = new Interactable(def); this.list.push(i); return i; // `when` is asked for the first time in the next update(): the scene may still be building what it looks at
  }
  remove(i: Interactable): void { const k = this.list.indexOf(i); if (k >= 0) this.list.splice(k, 1); }
  get(id: string): Interactable | undefined { for (const i of this.list) if (i.id === id) return i; return undefined; }
  /** Where all of them are; and whether it can be used, for every fourth one (some `when` have to think, and a line that comes up three frames later is not late). */
  update(): void { const l = this.list, t = (this.turn = (this.turn + 1) & 3); this.frame++; for (let k = 0; k < l.length; k++) { const i = l[k]; i.track(); if ((k & 3) === t) i.on = i.active; } }
  private turn = 0; private frame = 0; private asked = -1;
  /** Somebody points at something: now all of them are asked. */
  private ask(): void { if (this.asked === this.frame) return; this.asked = this.frame; for (let k = 0; k < this.list.length; k++) { const i = this.list[k]; i.on = i.active; } }

  /** Radius of the click target on screen, in CSS pixels. */
  static screenRadius(i: Interactable, cam: CameraRig, touch: boolean): number { return Math.max(touch ? 34 : 24, (i.def.r ?? 0.7) * cam.pixelsPerMetre(i.pos.x, i.pos.y, i.pos.z)); }

  /** What is under the pointer? */
  pick(x: number, y: number, cam: CameraRig, touch: boolean): Interactable | null {
    let best: Interactable | null = null, bs = 1; this.ask();
    for (const i of this.list) {
      if (!i.on || !cam.project(i.pos.x, i.pos.y, i.pos.z, p)) continue;
      const d = len2(p.x - x, p.y - y) / Interactables.screenRadius(i, cam, touch);
      if (d > 1) continue;
      const s = d - (i.def.priority ?? 0) * 2;
      if (!best || s < bs) { best = i; bs = s; }
    }
    return best;
  }
  /** Those under the pointer that are asleep, the nearest first. Only for clicks: it makes a list. */
  sleeping(x: number, y: number, cam: CameraRig, touch: boolean): Interactable[] {
    const l: Interactable[] = [], at: number[] = []; this.ask();
    for (const i of this.list) {
      if (i.on || i.def.not === false || !cam.project(i.pos.x, i.pos.y, i.pos.z, p)) continue;
      const s = len2(p.x - x, p.y - y) / Interactables.screenRadius(i, cam, touch); if (s > 1) continue;
      const v = s - (i.def.priority ?? 0) * 2; let k = 0; while (k < l.length && at[k] <= v) k++; l.splice(k, 0, i); at.splice(k, 0, v);
    }
    return l;
  }
  /** The one a keyboard player means: close by, preferably in front. */
  nearest(at: Vector3, yaw: number, reach = 2.4): Interactable | null {
    let best: Interactable | null = null, bs = Infinity; this.ask();
    for (const i of this.list) {
      if (!i.on || i.def.pointer) continue;
      const dx = i.pos.x - at.x, dz = i.pos.z - at.z, d = len2(dx, dz), limit = i.def.remote ? reach * 2 : reach + (i.def.r ?? 0.7) * 0.5;
      // A ring on a cliff that is used from the stone below: whoever stands where one stands for it means it, however far away it is.
      const f = i.def.stand, here = f ? len2(f[0] - at.x, (f.length === 3 ? f[2] : f[1]) - at.z) : Infinity;
      if (d > limit && here > 0.9) continue;
      const front = d < 0.3 ? 1 : (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d, s = Math.min(d, here + 0.6) - front * 0.8 - (i.def.priority ?? 0);
      if (s < bs) { bs = s; best = i; }
    }
    return best;
  }
}
