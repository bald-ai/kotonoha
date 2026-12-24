/**
 * Touch — the world is paper, and it feels the pointer: what one points at swells a little under it (a spring, so it arrives alive), what one presses
 * gives way and springs back. Six numbers for the shaders (felt() in look.ts); nothing is sent, and nothing is worked out, while nothing is pointed at.
 */
import { clamp } from '../kit/geo';
import type { CameraRig } from './camera';
import type { Interactable } from './interact';
import { U } from './materials';

/** Two places at once: the thing the pointer is on, and the one it has just left. */
class Bulge {
  // (born with fractions, see Joint in puppet.ts)
  k = 0.5; v = 0.5; r = 0.5; size = 0.5; want = 0.5; it: Interactable | null = null;
  constructor() { this.k = this.v = this.r = this.size = this.want = 0; }
}
const STIFF = 260, DAMP = 15;

export class Touch {
  private a = new Bulge();
  private b = new Bulge();
  private on = false;
  /** Everything flat again, at once (another place). */
  clear(): void { for (const x of [this.a, this.b]) { x.it = null; x.k = x.v = x.want = x.r = 0; } U.uTouch.value.fill(0); this.on = false; }
  private aim(i: Interactable, cam: CameraRig): void {
    if (this.a.it !== i) { if (this.b.it === i || this.a.it) { const t = this.a; this.a = this.b; this.b = t; this.b.want = 0; } if (this.a.it !== i) { this.a.it = i; this.a.k = this.a.v = 0; } }
    const x = this.a, r = i.def.r ?? 0.7, px = cam.pixelsPerMetre(i.pos.x, i.pos.y, i.pos.z); x.r = clamp(r * 1.5, 0.45, 2.6); x.size = clamp(5.5 / (x.r * 0.5 * px), 0.09, 0.19); x.want = 1; this.on = true;
  }
  /** The pointer is on this (null = on nothing). */
  hover(i: Interactable | null, cam: CameraRig): void { if (i) { if (this.a.it !== i || this.a.want !== 1) this.aim(i, cam); } else this.a.want = 0; }
  /** It is pressed. */
  press(i: Interactable, cam: CameraRig): void { this.aim(i, cam); this.a.v = -34; }
  /** Something jumps for joy: `at` swells once, and springs back. */
  pop(at: { readonly x: number; readonly y: number; readonly z: number }, r: number, cam: CameraRig): void {
    const x = this.b; x.it = { pos: at } as unknown as Interactable; x.k = 0; x.want = 0; x.v = 46; x.r = clamp(r, 0.6, 3); x.size = clamp(9 / (x.r * 0.5 * cam.pixelsPerMetre(at.x, at.y, at.z)), 0.10, 0.22); this.on = true;
  }
  update(dt: number): void {
    if (!this.on) return; const u = U.uTouch.value; let busy = false; dt = Math.min(dt, 1 / 30);
    for (let n = 0; n < 2; n++) {
      const x = n ? this.b : this.a, o = n * 4; if (!x.it) { u[o + 3] = 0; continue; }
      for (let s = 0; s < 2; s++) { const h = dt / 2; x.v += ((x.want - x.k) * STIFF - x.v * DAMP) * h; x.k += x.v * h; }
      if (!x.want && x.k < 0.01 && x.k > -0.01 && x.v < 0.1 && x.v > -0.1 && dt > 0) { x.it = null; u[o + 3] = 0; continue; }
      busy = true; const p = x.it.pos; u[o] = p.x; u[o + 1] = p.y; u[o + 2] = p.z; u[o + 3] = x.r; u[8 + n * 2] = x.k * x.size; u[9 + n * 2] = x.k * x.size * x.r * 0.16;
    }
    if (!this.a.it && this.b.it) { u[3] = 1e-4; } // (the shaders ask the first one whether there is anything at all)
    if (!busy) this.on = false;
  }
}
