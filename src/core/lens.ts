/**
 * LENS: how the camera behaves while somebody plays. The same grammar in every place, and no scene has to call anything:
 *
 *   she arrives            the whole picture of the shot, until she does something
 *   she walks to a thing   the camera goes in with her: she and the thing, she about a fifth of the picture
 *   she uses it, it answers, somebody speaks, a thing acts out a word     closer, on both of them
 *   colour floods out      back to the whole picture, as fast as the wave
 *   she plays with words   (a leaf thrown at anything at all, a wrong leaf that becomes a joke) in once at most, and then never nearer: only back, as far as it takes to have her,
 *                          the thing and what will stand on its head in the picture, all of them together, throw after throw. Out again when she stops playing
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
 *   ctx.app.lens.joke(x, y, z, 2.4, 0.8, 3)  // for three seconds something is played there: its foot, how high it reaches with everything on it, half its width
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
const WORK = 5.4, SPEAK = 5.0, ACT = 4.8, WALK = 8.4, REST = 9.6, PLAY = 6.6;
/** So many jokes are kept in the picture together. */
const JOKES = 8;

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
  arrive(): void { this.room = this.checkT = 0; this.q.fill(0); this.since = this.quiet = this.open = this.hold = this.linger = 0; this.touched = this.had = this.far = this.playing = false; this.still = 0; }
  /** Look there for so long (and at her, when she is not far away). size: how big the thing is, metres. */
  look(at: V3 | Vector3, seconds: number, size = 0.8): void { if ('x' in at) this.at.copy(at); else this.at.set(at[0], at[1], at[2]); this.size = size; this.hold = Math.max(seconds, 0.1); }
  /** Everything, for so long. */
  wide(seconds: number): void { this.open = Math.max(this.open, seconds); this.hold = 0; this.now.fill(0); }

  // ── she plays with words: a row of throws is ONE picture
  private readonly jokes = new Float64Array(JOKES * 5); private n = 0; private next = 0; private show = 0; private rim = 0; private stage: Shot | null = null;
  private playing = false; private fresh = false;
  /** How far the eye has gone in for this row, to the right and up. */
  private readonly now = new Float64Array(3);
  /** Something is about to be played for so many seconds, with its foot here, so high with everything that will stand on it, and half as wide as this. */
  joke(x: number, y: number, z: number, high: number, side: number, seconds: number): void {
    const j = this.jokes; let k = -1; if (!this.playing) { this.n = this.next = 0; this.playing = this.fresh = true; this.stage = null; this.rim = 0; }
    for (let i = 0; i < this.n; i++) if (Math.hypot(j[i * 5] - x, j[i * 5 + 1] - y, j[i * 5 + 2] - z) < 0.6) { k = i; high = Math.max(high, j[i * 5 + 3]); side = Math.max(side, j[i * 5 + 4]); }
    if (k < 0) { k = this.next; this.next = (k + 1) % JOKES; this.n = Math.max(this.n, k + 1); }
    k *= 5; j[k] = x; j[k + 1] = y; j[k + 2] = z; j[k + 3] = high; j[k + 4] = side; this.last5 = k; this.show = Math.max(this.show, seconds); this.quiet = 0; if (this.since > 1) this.touched = true;
    if (this.sees && this.may(this.sees)) { this.play(this.sees); this.clear(0, this.sees); } // now, so that pixels() can say how big a joke will be seen
  }
  /** What update() was told last. */
  private sees: LensSees | null = null;
  /** Is this a picture that may be leaned into at all, now? */
  private may(s: LensSees): boolean { const c = s.cam, shot = c.shot; return this.on && this.touched && !shot.eye && shot.near !== false && named(c, shot) && !s.flood && this.open <= 0; }
  /** CSS pixels that one metre has at a point when the camera has arrived where this row of throws wants it. */
  pixels(x: number, y: number, z: number): number { const s = this.sees, c = s?.cam; return !s || !c || !this.playing || !this.may(s) ? (c ? c.pixelsThen(x, y, z) : 45) : c.pixelsAt(this.goes(c), x, y, z); }
  /** How far in it will really go: grass may stand in the way (clear). */
  private goes(c: CameraRig): number { const a = c.ask, e = c.base(this.e), F = c.fwd; return a[3] > 0 ? Math.max(0, (a[0] - e.x) * F.x + (a[1] - e.y) * F.y + (a[2] - e.z) * F.z - a[3] / 2 / c.half) : 0; }
  private last5 = 0;
  /** The picture of the row: exactly as it is while everything fits in, otherwise as far back as it takes (camera.ts, lean: a cone from the eye of the whole picture). */
  private play(s: LensSees): void {
    const c = s.cam, a = c.ask, e = c.base(this.e), F = c.fwd, R = c.right, U = c.up, H = c.half, W = H * c.wide * 0.92, top = H * 0.9, low = H * (1 - 2 * Math.max(0.05, Math.min(this.foot, 0.4))), now = this.now, j = this.jokes, p = s.her.pos;
    let t = Infinity, b = Infinity, l = Infinity, r = Infinity, near = Infinity, at = c.deep;
    for (let i = -5; i < this.n * 5; i += 5) { // she is one of them
      const x = (i < 0 ? p.x : j[i]) - e.x, y = (i < 0 ? p.y : j[i + 1]) - e.y, z = (i < 0 ? p.z : j[i + 2]) - e.z, h = i < 0 ? 1.25 : j[i + 3], w = i < 0 ? 0.45 : j[i + 4], d = x * F.x + y * F.y + z * F.z, d1 = d + h * F.y, u = x * U.x + y * U.y + z * U.z, q = x * R.x + y * R.y + z * R.z;
      t = Math.min(t, top * d1 - u - h * U.y); b = Math.min(b, low * d + u); r = Math.min(r, W * d1 - q - w); l = Math.min(l, W * d1 + q - w); near = Math.min(near, d1); if (i === this.last5) at = d;
    }
    const fit = Math.max(0, Math.min((t + b) / (top + low), (l + r) / (2 * W), near - 2.2, c.deep * 0.86));
    if (this.fresh) { // in once, and only when it is worth it. After that never nearer
      this.fresh = false; const g = c.goal; for (let i = 0; i < 3; i++) now[i] = g[i]; const want = Math.min(fit, at - PLAY / 2 / H); if ((at - now[0]) > 1.5 * (at - want) && want > 0) { now[0] = want; now[1] = (l - r) / 2; now[2] = (top * want - t + b - low * want) / 2; }
    }
    now[0] = Math.min(now[0], fit); if (now[0] < c.deep * 0.06) { now[0] = now[1] = now[2] = 0; a[3] = 0; } else {
      const g = now[0], sx = g * H * c.wide, sy = g * H; now[1] = mid(mid(now[1], W * g - r, l - W * g), -sx, sx); now[2] = mid(mid(now[2], top * g - t, b - low * g), -sy, sy);
      const D = Math.max(at, g + 2.3); a[0] = e.x + F.x * D + R.x * now[1] + U.x * now[2]; a[1] = e.y + F.y * D + R.y * now[1] + U.y * now[2]; a[2] = e.z + F.z * D + R.z * now[1] + U.z * now[2]; a[3] = 2 * H * (D - g);
    }
    a[4] = 1.45; a[5] = 0; // (pointing anywhere does not pull at this picture)
  }

  /**
   * Seconds that she is still aiming with a leaf (game.ts says so in every frame): nothing moves away under her hand, and nothing turns with the pointer. ("The picture slides near its border, and the leaf lands
   * beside the place.") Only when she holds it at the very rim for a moment, over nothing that would take it, and there is more to see than this, everything is shown, because she wants to go farther.
   */
  still = 0; private inner = false;
  /** The button or the finger is down and pulls a leaf: whatever else goes on, the picture waits until she lets go. */
  grip = false;
  /** Something under the pointer would take the leaf. */
  takes = false;
  update(dt: number, s: LensSees): void {
    this.sees = s; const c = s.cam, far = Math.max(Math.abs(c.px), Math.abs(c.py)); this.still -= dt; c.grip = this.grip && !s.scripted; c.level = c.grip || this.still > 0;
    c.steady = c.grip || (this.still > 0 && !s.her.walking && !s.using && !s.scripted && !this.playing && !(s.act[3] > 0));
    if (c.steady) { this.inner ||= far < 0.8; this.rim = far > 0.94 && !this.takes && (c.nearness > 0.02 || this.open > 0) ? this.rim + dt : 0; c.ask[5] = 0; if (this.rim > (this.inner ? 0.8 : 1.5)) { c.ask[3] = 0; c.steady = false; this.open = 1.5; } this.since += dt; return; } this.inner = false;
    this.aim(dt, s); this.clear(dt, s);
  }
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
    if (this.playing) { // until she does something else, or nothing for a while
      this.show -= dt; if (this.show > 0) this.quiet = 0; this.stage ??= shot; if (s.flood) this.now.fill(0);
      // Whoever points at the rim for a moment wants what is farther out: then everything, for the rest of the row.
      this.rim = this.show <= 0 && s.free && !s.finger && Math.max(Math.abs(c.px), Math.abs(c.py)) > 0.84 ? this.rim + dt : 0; if (this.rim > 0.5) this.now.fill(0);
      if (this.stage !== shot || (this.show <= 0 && (s.using || s.her.walking || s.scripted || this.hold > 0 || this.quiet > (s.finger ? 2.5 : 5)))) this.playing = false;
    }
    if (!this.may(s)) { a[4] = s.flood ? 1.25 : 0.8; return; }
    if (this.playing) { this.play(s); return; }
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
const mid = (v: number, lo: number, hi: number): number => (lo > hi ? (lo + hi) / 2 : v < lo ? lo : v > hi ? hi : v);
const known = new WeakMap<Record<string, Shot>, Set<Shot>>();
function named(c: CameraRig, s: Shot): boolean { let k = known.get(c.shots); if (!k) known.set(c.shots, (k = new Set(Object.values(c.shots)))); return k.has(s); }
