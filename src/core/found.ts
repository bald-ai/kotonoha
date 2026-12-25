/**
 * FOUND: whoever opens the game finds her in the picture. In every place, and no scene has to do anything for it.
 *
 * A place is opened where she stood when the game was closed: in a corner, behind a wall, on a summit nobody thought of. The scene shows the picture that belongs to
 * its story, and she is not in it; the first click brings her (the judge, 25 December: "a climb freed from a trap opens without her"). So for the first seconds
 * somebody looks: is she in the picture? If not, the camera takes the view of this place that has her in it, or turns to her. While the ink is still closed nobody sees
 * that; later it glides. As soon as she walks, or the scene moves the camera itself, this is over; and when she comes back into the picture that the scene had wanted, it is
 * given back.
 *
 * Only for places that are opened again (App.adopt gets the spot of the checkpoint). Whoever arrives comes in through the door, and the scene shows that.
 */
import { Vector3 } from 'three';
import type { CameraRig, Shot } from './camera';

export interface FoundSees { readonly cam: CameraRig; readonly her: { readonly pos: Vector3; readonly walking: boolean; readonly visible: boolean; readonly eyeLevel: number; readonly scale: number }; /** How often she has pressed something so far, and whether a key for walking is down. */ readonly presses: number; readonly keys: boolean; /** The scene is the director, or she looks through a stone. */ readonly scripted: boolean; /** Nothing is locked: she can play. */ readonly free: boolean; /** A close view with nothing around it. */ readonly only: boolean; readonly width: number; readonly height: number }
const feet = new Vector3(), head = new Vector3(), pts = [feet, head], p = { x: 0, y: 0 };

export class Found {
  /** So many seconds of play are still watched. */
  private left = 0; private t = 0; private out = 0;
  private mine: Shot | null = null; private home: Shot | null = null; private readonly from = new Vector3();
  /** For tools: how often it had to help. */
  helped = 0;
  private pressed = 0;
  arrive(again: boolean, presses = 0): void { this.pressed = presses; this.left = again ? 3 : 0; this.t = this.out = 0; this.mine = this.home = null; }
  update(dt: number, s: FoundSees): void {
    if (dt <= 0 || (this.left <= 0 && !this.home)) return; const { cam, her } = s; feet.copy(her.pos); head.copy(her.pos).y += her.eyeLevel * her.scale * 1.15;
    if (this.home) { // ours for now
      if (cam.shot !== this.mine) this.home = null; else if (!cam.moving && !s.scripted && (this.home.follow ? this.from.distanceTo(feet) > 3 : cam.holds(this.home, pts, 0.06))) { const h = this.home; this.home = null; this.left = 0; void cam.play(Object.keys(cam.shots).find((k) => cam.shots[k] === h) ?? h, 1.4); return; }
    }
    if (this.left <= 0) return;
    this.t += dt; if (!s.free) this.pressed = s.presses; /* (behind the title no time passes, and pressing 'go on' is not playing) */ else if (s.presses !== this.pressed || s.keys) { this.left = 0; return; } /* she has begun to play */ else if (!her.walking) this.left -= dt; // (the scene may send her to her place first)
    if (her.walking || s.scripted || s.only || !her.visible || feet.y < -50 || cam.moving || Found.sees(s)) { this.out = 0; return; }
    const early = this.t < 0.5; this.out += dt; if (!early && this.out < 0.4) return; // (the scene may be about to do it itself)
    const was = cam.shot, tall = (x: Shot): number => x.frame?.[1] ?? 9, now = tall(was), far = (k: string): number => Math.abs(Math.log(tall(cam.shots[k]) / now)), l = Object.keys(cam.shots).filter((k) => { const x = cam.shots[k]; return x !== was && !x.eye && tall(x) >= 6 && cam.holds(x, pts, 0.08); }).sort((a, b) => far(a) - far(b));
    const base = was.eye ? cam.shots.main : was, to: string | Partial<Shot> = l[0] ?? ({ ...base, eye: undefined, look: [feet.x, feet.y + 1.2, feet.z], follow: 0, limit: undefined } as unknown as Partial<Shot>);
    this.from.copy(feet); this.home ??= was; this.out = 0; if (++this.helped % 4 === 0) this.left = 0; /* the scene insists */ if (early) cam.cut(to); else void cam.play(to, 1.1); this.mine = cam.shot;
  }
  /** Is she in the picture, and not only the tip of her hat? */
  private static sees(s: FoundSees): boolean {
    for (const q of pts) if (!s.cam.project(q.x, q.y, q.z, p) || p.x < s.width * 0.02 || p.x > s.width * 0.98 || p.y < s.height * 0.02 || p.y > s.height * 0.97) return false; return true;
  }
}
