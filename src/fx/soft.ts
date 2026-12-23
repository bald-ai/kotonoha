/**
 * Soft: makes one real thing in the world act for a moment. No copy, no swap: the stone, the tree or the person itself is squashed, bent, lifted
 * and blown up in the vertex shader (SOFT in core/look.ts), whatever mesh it belongs to. Only one thing acts at a time.
 */
import type { App } from '../core/app';
import { U } from '../core/materials';

export class Soft {
  /** Stretch: across the picture, up, towards the viewer. */
  sr = 1; su = 1; sn = 1;
  /** Shift in metres: right, up, towards the viewer. */
  x = 0; y = 0; z = 0;
  /** Lean of the top, radians: to the right, towards the viewer. */
  lean = 0; bow = 0;
  twist = 0;
  /** Blown-up belly (or thin waist, negative). */
  belly = 0;
  /** Halves pulled apart, metres each. */
  split = 0;
  /** The top folds back like a lid, radians. */
  lid = 0;
  /** Ripples like a sheet in the wind: metres, and where the ripple is. */
  wave = 0; phase = 0;
  on = false; private beat = 0;
  // where
  fx = 0; fy = 0; fz = 0; r = 1; outer = 1.4; h = 1; block = -1; people = false; rx = 1; rz = 0;

  /** Back to how it really is (still switched on). */
  rest(): void { this.sr = this.su = this.sn = 1; this.x = this.y = this.z = this.lean = this.bow = this.twist = this.belly = this.split = this.lid = this.wave = this.phase = 0; }
  /** Squash and stretch that keeps the volume: k > 0 flatter, k < 0 taller. */
  squash(k: number): void { this.su *= 1 - k; this.sr *= 1 + k * 0.55; this.sn *= 1 + k * 0.4; }
  write(app: App): void {
    const a = U.uSoft.value;
    if (!this.on) { if (a[3] !== 0) { a[3] = 0; app.shadows.dirty = true; } return; }
    a[0] = this.fx; a[1] = this.fy; a[2] = this.fz; a[3] = this.r; a[4] = this.h; a[5] = this.outer; a[6] = this.block; a[7] = this.people ? 1 : 0;
    a[8] = this.sr; a[9] = this.su; a[10] = this.sn; a[11] = this.twist;
    a[12] = this.rx * this.x - this.rz * this.z; a[13] = this.y; a[14] = this.rz * this.x + this.rx * this.z; a[15] = this.belly;
    a[16] = this.lean; a[17] = this.bow; a[18] = this.split; a[19] = this.lid; a[20] = this.rx; a[21] = this.rz; a[22] = this.wave; a[23] = this.phase;
    if (!this.people && this.beat++ % 2 === 0) app.shadows.dirty = true; // its shadow acts, too, at half the speed
  }
  off(app: App): void { this.on = false; this.write(app); }
}
