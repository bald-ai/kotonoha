/**
 * LENS: how the camera behaves while somebody plays. The same grammar in every place, and no scene has to call anything:
 *
 *   she arrives            the whole picture of the shot, until she does something
 *   she walks to a thing   the camera goes in with her: she and the thing, she about a fifth of the picture
 *   she uses it, it answers, somebody speaks, a thing acts out a word     closer, on both of them
 *   colour floods out      back to the whole picture, as fast as the wave
 *   nobody does anything   half way out after a moment, all the way out after a while: thinking needs everything
 *
 * It works INSIDE the shot the scene has chosen (camera.ts, `ask`): same eye line, same lens, only nearer, and never past the edge of that picture. It slides
 * towards where the player points, so that whatever is in the shot can always be reached. Left alone are: shots with a fixed eye, shots that are close already, shots
 * that say `near: false`, pictures that are not in the scene's own list (looking stones, the fox's finger), and cutscenes: there the scene is the director.
 *
 * It never goes so near that grass, a trunk or a roof comes between: thicket.ts knows what stands where, and the camera stays as far away as it must.
 *
 *   ctx.app.lens.look([4, 1, 0], 2)          // something happens there for two seconds: go and see it
 *   ctx.app.lens.wide(5)                     // show everything for a while
 */
import { Vector3 } from 'three';
import type { V3 } from '../kit/geo';
import type { CameraRig, Shot } from './camera';
import type { Interactable } from './interact';
import type { Thicket } from './thicket';

/** What the lens has to know about the moment (App fills it in). */
export interface LensSees {
  readonly cam: CameraRig; readonly her: { readonly pos: Vector3; readonly walking: boolean }; readonly using: Interactable | null;
  /** The scene is the director now. */ readonly scripted: boolean;
  /** Leaves or a page lie over the lower part of the picture. */ readonly covered: boolean;
  /** Her hands are free: she may point somewhere. */ readonly free: boolean;
  /** She plays with a finger: nothing points while it is up, so the picture opens sooner. */ readonly finger?: boolean;
  /** Colour is on its way over the place. */ readonly flood: boolean;
  /** What stands still in this place and could hide her. */ readonly thicket: Thicket | null;
  /** Something is acting out a word: its foot, and how big it is; 0 = nobody. */ readonly act: ArrayLike<number>;
}
/** How much farther away it tries to stand when something is in the way; the last one is the whole picture. */
const STEPS = [1, 1.3, 1.7, 2.2, 3, 0];
/** Metres that fit into the height of the picture. She is 1.04 m tall. */
const WORK = 5.4, SPEAK = 5.0, ACT = 4.8, WALK = 8.4, REST = 9.6;

export class Lens {
  /** false = always the whole picture (setting "less movement"). */
  on = true;
  /** Share of the height that lies under the interface at the lower edge: the sentence strip, the spelling board, the fan. She and her thing stay above it. (Set by the interface.) */
  foot = 0;
  private since = 0; private touched = false; private open = 0; private linger = 0; private quiet = 0; private far = false;
  private readonly at = new Vector3(); private size = 0; private hold = 0;
  private readonly last = new Vector3(); private lastR = 0; private had = false;
  /** Something is being shown: nothing else should ask to be looked at. */
  get busy(): boolean { return this.hold > 0 || this.open > 0; }
  private readonly f = new Vector3(); private readonly e = new Vector3(); private readonly q = new Float64Array(5); private room = 0; private checkT = 0;
  /** A new place: the whole picture first. */
  arrive(): void { this.room = this.checkT = 0; this.q.fill(0); this.since = this.quiet = this.open = this.hold = this.linger = 0; this.touched = this.had = this.far = false; }
  /** Look there for so long (and at her, when she is not far away). size: how big the thing is, metres. */
  look(at: V3 | Vector3, seconds: number, size = 0.8): void { if ('x' in at) this.at.copy(at); else this.at.set(at[0], at[1], at[2]); this.size = size; this.hold = Math.max(seconds, 0.1); }
  /** Everything, for so long. */
  wide(seconds: number): void { this.open = Math.max(this.open, seconds); this.hold = 0; }

  update(dt: number, s: LensSees): void { this.aim(dt, s); this.clear(dt, s); }
  /** As near as asked, unless something would hide her (or what she uses): then as near as that allows. */
  private clear(dt: number, s: LensSees): void {
    const a = s.cam.ask, t = s.thicket, q = this.q; if (!(a[3] > 0) || !t?.ready) { this.room = 0; return; } this.checkT -= dt;
    if (this.checkT <= 0 || Math.abs(a[0] - q[0]) + Math.abs(a[1] - q[1]) + Math.abs(a[2] - q[2]) > 0.5 || Math.abs(a[3] - q[3]) > 0.4) {
      this.checkT = 0.3; q[0] = a[0]; q[1] = a[1]; q[2] = a[2]; q[3] = a[3]; let best = 0, least = 9; const from = this.room > 0 ? Math.max(0, this.room - 1) : 0;
      for (let i = from; i < STEPS.length; i++) { const tall = i === STEPS.length - 1 ? 0 : a[3] * STEPS[i]; if (tall > s.cam.whole) continue; const n = this.hidden(s, t, tall); if (n < least) { least = n; best = i; } if (n < 1) break; }
      this.room = best;
    }
    if (this.room > 0) a[3] = this.room === STEPS.length - 1 ? 0 : a[3] * STEPS[this.room];
  }
  /** How much of her the thicket would cover, in quarters; the thing she uses counts half. */
  private hidden(s: LensSees, t: Thicket, tall: number): number {
    const a = s.cam.ask, e = s.cam.eyeFor(a[0], a[1], a[2], tall, this.e), p = s.her.pos, r = s.cam.right; let n = 0;
    if (t.blocks(e.x, e.y, e.z, p.x, p.y + 0.92, p.z, 0.6)) n++; if (t.blocks(e.x, e.y, e.z, p.x, p.y + 0.35, p.z, 0.8)) n++;
    if (t.blocks(e.x, e.y, e.z, p.x + r.x * 0.17, p.y + 0.62, p.z + r.z * 0.17, 0.6)) n++; if (t.blocks(e.x, e.y, e.z, p.x - r.x * 0.17, p.y + 0.62, p.z - r.z * 0.17, 0.6)) n++;
    if (n < 2) n = 0; if (this.had && t.blocks(e.x, e.y, e.z, this.last.x, this.last.y, this.last.z, this.lastR + 0.4)) n += 0.9; return n;
  }
  private aim(dt: number, s: LensSees): void {
    const c = s.cam, a = c.ask, p = s.her.pos, shot = c.shot; this.since += dt; this.open -= dt; this.hold -= dt; this.linger -= dt;
    if (s.using || s.her.walking || s.act[3] > 0) { this.quiet = 0; if (this.since > 1 && !s.scripted) this.touched = true; } else this.quiet += dt;
    if (s.using) { this.far = !!s.using.def.remote; this.last.copy(s.using.pos); this.lastR = s.using.def.r ?? 0.7; this.had = true; this.linger = this.far ? 2.2 : 1.5; }
    a[3] = 0; a[4] = 1; a[5] = s.free && !s.using ? 1 : 0;
    if (!this.on || !this.touched || shot.eye || shot.near === false || !named(c, shot) || s.flood || this.open > 0) { a[4] = s.flood ? 1.25 : 0.8; return; }
    if (s.act[3] > 0 && s.act[4] > 0) { this.f.set(s.act[0], s.act[1] + s.act[4] * 0.5, s.act[2]); this.both(c, p, this.f, Math.max(s.act[4] * 0.6, s.act[3]), ACT, s.covered); a[4] = 1.3; return; }
    if (s.scripted) { a[4] = 0.9; return; }
    if (this.hold > 0) { this.there(c, p, this.at, this.size, s.covered); return; }
    if (s.using || (this.linger > 0 && this.had)) { if (this.far) this.there(c, p, this.last, this.lastR, s.covered); else this.both(c, p, this.last, this.lastR, WORK, s.covered); return; }
    this.had = false; if (s.her.walking) this.far = false; if (this.far) { a[4] = 0.7; return; } // she works from where she stands, on things all over the picture: the next one may be anywhere
    if (this.quiet > (s.finger ? 2.5 : 5)) { a[4] = 0.42; return; }
    this.on1(c, p, s.her.walking ? WALK : Math.max(REST, c.whole * 0.62), s.covered); a[4] = s.her.walking ? 0.8 : 0.6;
  }
  /** What is left of the picture above the interface, and how far down the camera looks so that this part shows what matters (share of the height). */
  private get free(): number { return 1 - Math.min(this.foot, 0.4); }
  private down(open: number, covered: boolean, closed: number): number { return Math.min(covered ? closed : open, this.foot > 0.05 ? -this.foot * 0.5 : open); }
  /** Her alone, a little below the middle. */
  private on1(c: CameraRig, p: Vector3, tall: number, covered: boolean): void { const a = c.ask; a[0] = p.x; a[1] = p.y + 0.55 + tall * this.down(0.12, covered, -0.05) * c.up.y; a[2] = p.z; a[3] = tall; }
  /** A place where something happens, or a thing that she uses from afar: she and it when both fit into half of the picture, otherwise the thing. */
  private there(c: CameraRig, p: Vector3, q: Vector3, r: number, covered: boolean): void {
    const a = c.ask; this.both(c, p, q, r, SPEAK, covered); if (a[3] < c.whole * 0.55) return; const T = Math.max(6.4, r * 3.4 / this.free); a[0] = q.x; a[1] = q.y + T * this.down(0, covered, -0.08); a[2] = q.z; a[3] = T;
  }
  /** Her and a thing. */
  private both(c: CameraRig, p: Vector3, q: Vector3, r: number, tall: number, covered: boolean): void {
    const a = c.ask, dx = q.x - p.x, dy = q.y - (p.y + 0.55), dz = q.z - p.z, x = Math.abs(dx * c.right.x + dy * c.right.y + dz * c.right.z), y = Math.abs(dx * c.up.x + dy * c.up.y + dz * c.up.z);
    const T = Math.max(tall, (r * 2.7) / this.free, (x + r + 0.9) / (c.wide * 0.80), (y + r + 1.0) / (0.80 * this.free)), k = r > 2 ? 0.5 + Math.min(0.3, (r - 2) * 0.1) : 0.5;
    a[0] = p.x + dx * k; a[1] = p.y + 0.55 + dy * k + T * this.down(0.05, covered, -0.08) * c.up.y; a[2] = p.z + dz * k; a[3] = T;
  }
}
const known = new WeakMap<Record<string, Shot>, Set<Shot>>();
function named(c: CameraRig, s: Shot): boolean { let k = known.get(c.shots); if (!k) known.set(c.shots, (k = new Set(Object.values(c.shots)))); return k.has(s); }
