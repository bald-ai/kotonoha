/**
 * CameraRig — a long lens looking at hand-composed pictures.
 *
 * A Shot says what must be in the picture (`frame`: metres around `look`), not where the camera stands. The rig backs off until
 * that fits, so a composition survives any window shape.
 *
 *   shots: { main: { look: [0, 1.5, 0], yaw: 25, pitch: 24, frame: [18, 10], follow: 0.6 } }
 *   await ctx.cam.play('gate', 2.5);            // glide to another shot
 *   ctx.cam.cut('main');                        // jump
 *   ctx.cam.play({ frame: [7, 4] }, 1.5);       // same shot, closer
 *
 * Or it says exactly where the eye is (looking stones: the landscape spells a sign from that one spot only):
 *
 *   lookC: { eye: [-7.5, 1.45, -3.5], look: [2.5, 3.85, -3.5], fov: 34 }
 */
import { PerspectiveCamera, Vector3 } from 'three';
import { len3, clamp, type V3 } from '../kit/geo';
import { damp, ease, type Ease } from './ease';

export interface Shot {
  /** The point in the middle of the picture. */
  look: V3;
  /** Metres that must be visible at that point: [width, height]. Not used when there is an `eye`. */
  frame?: readonly [number, number];
  /** The camera stands exactly here and looks at `look`. `fov` is the lens of a 16:9 window; narrower windows get a wider lens, never another place. No follow, no zoom, and no parallax unless you ask for it. */
  eye?: V3;
  /** With `eye`: metres the eye slides sideways with the pointer, without turning (peeping through a crack). */
  slide?: number;
  /** Where the camera stands, degrees around the point: 0 = in front (+Z), 90 = on the right (+X). Default 25. */
  yaw?: number;
  /** Degrees above the horizon. Default 24. */
  pitch?: number;
  /** Vertical lens angle in degrees. Small = flat, print-like. Default 20. */
  fov?: number;
  /** 0 = fixed picture (default), 1 = keeps the player inside the dead zone. */
  follow?: number;
  /** Half size of the zone the player can roam before the camera moves, as a share of the frame. Default [0.35, 0.3]. */
  dead?: readonly [number, number];
  /** The look point never leaves this box when following: [x0, z0, x1, z1]. */
  limit?: readonly [number, number, number, number];
  /** Lean of the horizon in degrees. */
  roll?: number;
  /** How much the picture answers to the pointer, 0..1. Default 1. */
  parallax?: number;
  /** false = the lens (lens.ts) never leans into this picture: it only works as a whole. */
  near?: false;
  /** What is changed on tall screens (phones held upright). */
  tall?: Partial<Omit<Shot, 'tall'>>;
}

// state vector: look xyz, yaw, pitch, fov, frame w, frame h, follow, roll, parallax, dead x, dead y, fixed (1 = the eye may not move), slide
const N = 15;
const D = Math.PI / 180;
/** How much the pointer pulls the near picture to that side: nothing in the middle, all of it at the rim. */
const edge = (v: number): number => { const k = clamp((Math.abs(v) - 0.42) / 0.46, 0, 1); return k * k * (3 - 2 * k); };

export class CameraRig {
  readonly cam = new PerspectiveCamera(20, 16 / 9, 1, 300);
  /** Who the camera keeps in the picture. */
  target: { readonly pos: Vector3 } | null = null;
  /** The shot we are in or heading for. */
  shot: Shot = { look: [0, 1, 0], frame: [16, 9] };
  shots: Record<string, Shot> = {};
  /** Distance from the camera to the look point. */
  dist = 30;
  /** Raised whenever the picture has moved, however little. */
  version = 0;
  readonly right = new Vector3(1, 0, 0);
  readonly up = new Vector3(0, 1, 0);
  readonly fwd = new Vector3(0, 0, -1);
  /** How far the picture has slid over the world since the last cut, in picture heights (x right, y up). Paper and washes follow it. */
  panX = -0;
  panY = -0;
  private lastLook = new Vector3();
  /** Pointer position -1..1, set by the engine: right and DOWN are positive. */
  px = -0;
  py = -0;
  /** She is aiming with a leaf: the picture stands still, and does not turn with the pointer (lens.ts sets it). */
  steady = false;
  /** … and as long as this is true it does not turn with the pointer, even while it opens. */
  level = false;
  /** She pulls a leaf: a glide that has begun waits until she lets go (four seconds at most). */
  grip = false; private gripped = -0;
  // --- the lens: nearer, inside the picture of the shot (lens.ts asks for it)
  /** What the lens wants to see: a point xyz, how many metres high the picture should be there (0 = the whole picture), how fast; and whether it slides towards the pointer (0..1). */
  readonly ask = new Float64Array(6);
  /** Metres high the whole picture is, and its width divided by its height. */
  whole = 9.5;
  get wide(): number { return this.aspect; }
  /** How far the eye has gone in, to the right and up, and how fast it goes. */
  private readonly in_ = new Float64Array(6);
  private readonly to_ = new Float64Array(3);
  /** How near the lens is: 0 = the whole picture, towards 1 = right in it. */
  get nearness(): number { return this.in_[0] / Math.max(1e-3, this.distWide); }
  private distWide = 30.5;
  private wideWas = -0;
  /**
   * The eye of the whole picture moves by a vector (forwards, right, up). As long as this vector points into the picture itself, everything that is seen lies
   * inside it; and all vectors that do form a cone, so on the way from one to the next nothing outside comes into view either.
   */
  private lean(dt: number, half: number, free: number): void {
    const a = this.ask, t = this.to_, n = this.in_, R = this.right, U = this.up, F = this.fwd, L = this.look, D0 = this.distWide, was = this.wideWas; t[0] = t[1] = t[2] = 0; this.wideWas = D0;
    if (D0 !== was && was > 0) { const k = D0 / was; for (let i = 0; i < 6; i++) n[i] *= k; } // on the way to a closer shot the same number of metres would carry the eye past everything: it is a share of the way that counts
    if (a[3] > 0 && free > 0.999) {
      const x = a[0] - L.x, y = a[1] - L.y, z = a[2] - L.z, d = D0 + x * F.x + y * F.y + z * F.z, ex = edge(this.px) * a[5], ey = edge(this.py) * a[5], W = d * half * this.aspect, H = d * half;
      let r = x * R.x + y * R.y + z * R.z, u = x * U.x + y * U.y + z * U.z, w = (a[3] / 2) * this.aspect, h = a[3] / 2;
      // Pointing at a side opens the picture to that side: from her to the rim of the whole one. Neither she nor what is over there can be lost.
      if (ex > 0) { const q = Math.sign(this.px), far = W * q, back = r - q * w * 0.55, c = (far + back) / 2; r += (c - r) * ex; w += (Math.max(w, Math.abs(far - back) / 2) - w) * ex; }
      if (ey > 0) { const q = -Math.sign(this.py), far = H * q, back = u - q * h * 0.55, c = (far + back) / 2; u += (c - u) * ey; h += (Math.max(h, Math.abs(far - back) / 2) - h) * ey; }
      const go = Math.min(d - Math.max(h, w / this.aspect) / half, d - 2.2, D0 * 0.86) * (this.py > 0 ? 1 - ey : 1); // what lies in the foreground is behind the eye by now: pointing down there takes it back
      if (go > D0 * 0.06) { const sx = go * half * this.aspect, sy = go * half; t[0] = go; t[1] = clamp(r, -sx, sx); t[2] = clamp(u, -sy, sy); }
    }
    if (this.steady) { for (let i = 0; i < 3; i++) { t[i] = n[i]; n[i + 3] = 0; } return; } // (not even to the end of a move that has begun)
    const w = 3.1 * (a[4] || 1); let calm = true;
    if (this.jump) { this.jump = false; for (let i = 0; i < 3; i++) { n[i] = t[i]; n[i + 3] = 0; } } else if (dt > 0) for (let i = 0; i < 3; i++) { // a spring without bounce: it starts and stops softly
      const e = t[i] - n[i]; if (Math.abs(e) < 1e-3 && Math.abs(n[i + 3]) < 1e-3) { n[i] = t[i]; n[i + 3] = 0; continue; } calm = false; const q = i && a[5] > 0 && edge(i === 1 ? this.px : this.py) > 0 ? w * 1.7 : w; n[i + 3] = (n[i + 3] + q * q * e * dt) / (1 + q * dt) ** 2; n[i] += n[i + 3] * dt;
    }
    if (n[0] > D0 * 0.86) { n[0] = D0 * 0.86; if (n[3] > 0) n[3] = 0; }
    n[1] = clamp(n[1], -n[0] * half * this.aspect, n[0] * half * this.aspect); n[2] = clamp(n[2], -n[0] * half, n[0] * half); // sideways is quicker than forwards: never out of the cone
    if (!calm) this.still = false;
  }
  /** The eye of the whole picture, and half of what it sees at one metre. How far the lens will have gone in from there: forwards, right, up. */
  base(out: Vector3): Vector3 { const n = this.in_; return out.copy(this.cam.position).addScaledVector(this.fwd, -n[0]).addScaledVector(this.right, -n[1]).addScaledVector(this.up, -n[2]); }
  get half(): number { return Math.tan((this.cam.fov * D) / 2); }
  get deep(): number { return this.distWide; }
  get goal(): ArrayLike<number> { return this.to_; }
  /** pixelsPerMetre() as it will be when the lens has arrived. */
  pixelsThen(x: number, y: number, z: number): number { return this.pixelsAt(this.to_[0], x, y, z); }
  /** … and as it would be so many metres in. */
  pixelsAt(go: number, x: number, y: number, z: number): number { const k = this.pixelsPerMetre(x, y, z); return 1 / Math.max(1e-6, 1 / k + ((this.in_[0] - go) * 2 * this.half) / this.h); }
  /** Where the eye would be if it looked at that point from as near as `tall` metres: the same arithmetic as lean(), without the pointer. */
  eyeFor(x: number, y: number, z: number, tall: number, out: Vector3): Vector3 {
    const R = this.right, U = this.up, F = this.fwd, half = this.half; this.base(out);
    const dx = x - out.x, dy = y - out.y, dz = z - out.z, d = dx * F.x + dy * F.y + dz * F.z, go = Math.min(d - tall / 2 / half, d - 2.2, this.distWide * 0.86); if (!(tall > 0) || go <= this.distWide * 0.06) return out;
    const sx = go * half * this.aspect, sy = go * half; return out.addScaledVector(F, go).addScaledVector(R, clamp(dx * R.x + dy * R.y + dz * R.z, -sx, sx)).addScaledVector(U, clamp(dx * U.x + dy * U.y + dz * U.z, -sy, sy));
  }
  private jump = false;
  /** Extra closeness, 1 = as authored. The player's pinch/wheel. */
  zoom = 1;
  private zoomNow = 0.5; // (1 in the constructor. Numbers that will get fractions are born with one: see Motion in actor.ts)
  private s = new Float64Array(N);
  private a = new Float64Array(N);
  private b = new Float64Array(N);
  private t = -0;
  private d = -0;
  private e: Ease = ease.soft;
  private done: (() => void) | null = null;
  private ox = -0; private oy = -0; private oz = -0;
  private lx = -0; private ly = -0;
  private quake = -0; private quakeT = -0;
  private aspect = 16 / 9;
  private sx = -0;
  private dt = -0;
  private w = 1; private h = 1;
  private readonly look = new Vector3();
  private clock = -0;

  constructor() { this.zoomNow = 1; this.cam.matrixAutoUpdate = false; this.write(this.s, this.shot); }

  /** Rehearsal, on a double: moves between shots of every kind, somebody who walks, a pointer, a bump. The first real move of the camera then runs on fast code. */
  static practise(): void {
    const n = CameraRig.runs++, r = (CameraRig.stage ??= Object.assign(new CameraRig(), { target: { pos: new Vector3() }, shots: {
      a: { look: [0, 1, 0], frame: [14, 8], follow: 1, limit: [-4, -4, 4, 4] }, b: { look: [2.5, 1.2, -1.5], frame: [9.5, 5.5], yaw: -31, pitch: 12.5, fov: 27.5, roll: 2.5, follow: 0.7 }, c: { look: [0.5, 1.5, 0.5], eye: [3.5, 2.5, 6.5], fov: 33.5, slide: 0.4, parallax: 0.3 },
    } satisfies Record<string, Shot> })), at = r.target!.pos;
    if (n % 45 === 0) { const k = n / 45, to = 'abc'[k % 3]; if (k % 4 === 3) r.cut(to); else void r.play(to, 0.5); if (k % 5 === 2) r.shake(0.2, 0.3); r.zoom = k % 6 > 3 ? 1.15 : 1; r.sway = k % 7 === 5 ? 0.3 : 0; }
    at.x = Math.sin(n * 0.031) * 7; at.z = Math.cos(n * 0.043) * 6; at.y = 0.3 + 0.2 * Math.sin(n * 0.01); r.px = Math.sin(n * 0.013); r.py = Math.cos(n * 0.017); r.update(1 / 60);
  }
  private static stage: CameraRig | null = null;
  private static runs = 0;

  private resolve(x: string | Partial<Shot>): Shot {
    if (typeof x === 'string') { const s = this.shots[x]; if (!s) throw new Error(`No shot called "${x}" (have: ${Object.keys(this.shots).join(', ')})`); return s; }
    return { ...this.shot, ...x };
  }
  private write(o: Float64Array, shot: Shot): void {
    const s = this.aspect < 0.85 && shot.tall ? { ...shot, ...shot.tall } : shot;
    o[0] = s.look[0]; o[1] = s.look[1]; o[2] = s.look[2]; o[3] = (s.yaw ?? 25) * D; o[4] = (s.pitch ?? 24) * D; o[5] = s.fov ?? 20; o[6] = s.frame?.[0] ?? 16; o[7] = s.frame?.[1] ?? 9; o[8] = s.follow ?? 0; o[9] = (s.roll ?? 0) * D; o[10] = s.parallax ?? 1;
    o[11] = s.dead?.[0] ?? 0.35; o[12] = s.dead?.[1] ?? 0.3; o[13] = 0; o[14] = 0;
    if (s.eye) {
      const dx = s.eye[0] - s.look[0], dy = s.eye[1] - s.look[1], dz = s.eye[2] - s.look[2], dist = len3(dx, dy, dz) || 1, half = Math.tan((o[5] * D) / 2) * Math.max(1, 16 / 9 / this.aspect);
      o[3] = Math.atan2(dx, dz); o[4] = Math.asin(dy / dist); o[5] = (Math.atan(half) * 2) / D; o[6] = 0; o[7] = 2 * dist * half; o[8] = 0; o[10] = s.parallax ?? 0; o[13] = 1; o[14] = s.slide ?? 0;
    }
  }
  /** Jump to a shot. */
  cut(shot: string | Partial<Shot>): void {
    this.shot = this.resolve(shot); this.d = 0; this.write(this.s, this.shot); this.finish(); this.still = false; this.ask[3] = 0; this.jump = true;
    this.follow(1, true);
    this.apply();
    this.lastLook.copy(this.look); this.panX = this.panY = 0;
  }
  /** Glide to a shot; resolves on arrival. A new move or cut also resolves it. */
  play(shot: string | Partial<Shot>, seconds = 2, e: Ease = ease.soft): Promise<void> {
    this.shot = this.resolve(shot); this.finish();
    // From the picture as it is now, following included, in one line to the picture as it will be with her in it. (Following used to fade in and out at its own pace and swung the camera past its goal.)
    const s = this.s, w = this.share; s[0] += this.ox * w; s[1] += this.oy * w; s[2] += this.oz * w;
    this.a.set(s); this.write(this.b, this.shot);
    // Turn the short way round.
    while (this.b[3] - this.a[3] > Math.PI) this.b[3] -= Math.PI * 2;
    while (this.b[3] - this.a[3] < -Math.PI) this.b[3] += Math.PI * 2;
    this.t = this.k = 0; this.d = Math.max(seconds, 1e-3); this.e = e; this.still = false;
    this.ox = this.oy = this.oz = 0; this.follow(1, true);
    return new Promise((r) => { this.done = r; });
  }
  /** How far the move is, 0..1, eased. */
  private k = -0;
  /** How much of the following counts in the picture: all of it at rest, as much as the move has done on the way, nothing with a fixed eye. */
  private get share(): number { return (1 - this.s[13]) * (this.d > 0 ? this.k : 1); }
  /** Is a move in progress? */
  get moving(): boolean { return this.d > 0; }
  private finish(): void { const f = this.done; this.done = null; if (f) f(); }
  /** A bump: 0.2 = a door slams, 1 = an earthquake. */
  shake(amount: number, seconds = 0.5): void { this.still = false; this.quake = Math.max(this.quake, amount); this.quakeT = seconds; }

  /** The picture breathes in once: a little closer, and back. 1 = a word is right. Below 0 = a step back. */
  breathe(k = 1): void { this.still = false; this.breathV = k > 0 ? Math.min(Math.max(this.breathV, 0.2), this.breathV + k * 0.16) : this.breathV + k * 0.16; }
  private breath = -0; private breathV = -0;

  resize(w: number, h: number): void { this.still = false; this.w = w; this.h = h; const tall = this.aspect < 0.85; this.aspect = w / h; if (this.moving) this.write(this.b, this.shot); else if (tall !== this.aspect < 0.85 || this.shot.eye) this.write(this.s, this.shot); }

  private follow(dt: number, snap: boolean): void {
    const s = this.d > 0 ? this.b : this.s, f = s[8], p = this.target?.pos; // on the way: for the shot she will be in
    let x = 0, y = 0, z = 0;
    if (f > 0 && p) {
      const cy = Math.cos(s[3]), sy = Math.sin(s[3]); // camera sits at (sin yaw, cos yaw)
      const dx = p.x - s[0] - this.ox, dz = p.z - s[2] - this.oz, r = dx * cy - dz * sy, b = dx * sy + dz * cy; // right, towards the viewer
      const lim = Math.max(1, (this.aspect * s[7]) / s[6]), hw = (s[6] / 2) * lim * s[11], hd = ((s[7] / 2) / Math.max(0.25, Math.sin(s[4]))) * s[12];
      const er = r > hw ? r - hw : r < -hw ? r + hw : 0, eb = b > hd ? b - hd : b < -hd ? b + hd : 0;
      x = this.ox + (er * cy + eb * sy) * f; z = this.oz + (-er * sy + eb * cy) * f;
      const L = (this.aspect < 0.85 && this.shot.tall?.limit) || this.shot.limit;
      if (L) { x = clamp(s[0] + x, L[0], L[2]) - s[0]; z = clamp(s[2] + z, L[1], L[3]) - s[2]; }
      y = (p.y - this.floorY) * 0.8 * f;
    } else { x = y = z = 0; }
    const l = snap ? 1e3 : 3.2;
    this.ox = this.ease1(this.ox, x, l, dt, 1e-4); this.oy = this.ease1(this.oy, y, l * 0.7, dt, 1e-4); this.oz = this.ease1(this.oz, z, l, dt, 1e-4);
  }
  // --- a camera at rest costs nothing
  /** Nothing is on its way any more. */
  private still = false;
  /** Where the things were that the camera answers to: target, floor, pointer, zoom. */
  private seen = new Float64Array(13);
  /** damp() that arrives: the last bit, which nobody can see, is skipped. */
  private ease1(a: number, b: number, lambda: number, dt: number, near: number): number { if (Math.abs(b - a) < near) return b; this.still = false; return damp(a, b, lambda, dt); }
  private same(i: number, v: number): boolean { if (this.seen[i] === v) return true; this.seen[i] = v; return false; }
  /** Engine: work the next frame out even if nothing has changed. */
  wake(): void { this.still = false; }
  /** Everything has settled and nothing the camera answers to has moved: the picture stays exactly as it is. */
  private resting(): boolean {
    const p = this.target?.pos; let same = true;
    if (p) { same = this.same(0, p.x) && same; same = this.same(1, p.y) && same; same = this.same(2, p.z) && same; }
    same = this.same(3, this.floorY) && same; same = this.same(4, this.px) && same; same = this.same(5, this.py) && same; same = this.same(6, this.zoom) && same; same = this.same(7, this.sway) && same;
    const a = this.ask; same = this.same(8, a[0]) && same; same = this.same(9, a[1]) && same; same = this.same(10, a[2]) && same; same = this.same(11, a[3]) && same; same = this.same(12, a[5]) && same;
    return same && this.still && this.quakeT <= 0;
  }
  /** With `slide`: added to the pointer, for scenes that move the head by themselves (somebody who plays without one). */
  sway = -0;
  /** Height the shot was composed for; the picture rises and sinks with the player relative to it. */
  floorY = -0;

  update(dt: number): void {
    const s = this.s; this.clock += dt; this.dt = dt;
    if (this.resting()) return;
    this.gripped = this.grip ? this.gripped + dt : 0;
    if (this.d > 0) {
      if (!this.grip || this.gripped > 4) this.t += dt;
      const k = (this.k = this.e(Math.min(1, this.t / this.d)));
      for (let i = 0; i < N; i++) s[i] = this.a[i] + (this.b[i] - this.a[i]) * k;
      if (this.t >= this.d) { this.d = 0; this.finish(); }
    }
    this.still = this.d <= 0;
    this.follow(dt, false);
    if (!this.level) { this.lx = this.ease1(this.lx, this.px * s[10], 2.4, dt, 5e-4); this.ly = this.ease1(this.ly, this.py * s[10], 2.4, dt, 5e-4); }
    this.zoomNow = this.ease1(this.zoomNow, this.zoom, 8, dt, 1e-4);
    if (this.breath !== 0 || this.breathV !== 0) { this.still = false; this.breathV -= (this.breath * 26 + this.breathV * 6) * dt; this.breath += this.breathV * dt; if (Math.abs(this.breath) < 2e-4 && Math.abs(this.breathV) < 2e-3) this.breath = this.breathV = 0; }
    if (this.quakeT > 0) { this.still = false; this.quakeT -= dt; if (this.quakeT <= 0) this.quake = 0; }
    this.apply();
    const h = Math.max(1e-3, 2 * Math.tan((s[5] * D) / 2) * this.dist), l = this.lastLook, k = this.look, dx = k.x - l.x, dy = k.y - l.y, dz = k.z - l.z;
    this.panX += (dx * this.right.x + dy * this.right.y + dz * this.right.z) / h; this.panY += (dx * this.up.x + dy * this.up.y + dz * this.up.z) / h;
    l.copy(k);
  }
  /** Metres of world that fit into the height of the picture. */
  get tall(): number { return 2 * Math.tan((this.s[5] * D) / 2) * this.dist; }
  private apply(): void {
    this.version++;
    const s = this.s, cam = this.cam, free = 1 - s[13], par = Math.min(1, s[10] + free); // a fixed eye is exact on arrival: nothing left over from following, zooming or the pointer
    const yaw = s[3] + this.lx * 0.022 * par, pitch = s[4] - this.ly * 0.014 * par;
    const half = Math.tan((s[5] * D) / 2), z = (1 + (this.zoomNow - 1) * free) * (1 + this.breath * free);
    this.dist = Math.max(s[7] / 2 / half, s[6] / 2 / (half * this.aspect)) / z;
    const w = this.share; this.look.set(s[0] + this.ox * w, s[1] + this.oy * w, s[2] + this.oz * w);
    if (s[14]) { const k = clamp(this.px + this.sway, -1, 1); this.sx = this.ease1(this.sx, k * s[14], 5, this.dt, 1e-4); this.look.x += Math.cos(yaw) * this.sx; this.look.z -= Math.sin(yaw) * this.sx; } else this.sx = 0;
    if (this.quake > 0) { const q = this.quake * Math.min(1, this.quakeT * 3) * this.dist * 0.004, t = this.clock * 34; this.look.x += Math.sin(t) * q; this.look.y += Math.sin(t * 1.31 + 1) * q; }
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.fwd.set(-Math.sin(yaw) * cp, -sp, -Math.cos(yaw) * cp);
    this.right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    this.up.crossVectors(this.right, this.fwd);
    this.distWide = this.dist; this.whole = 2 * half * this.dist; this.lean(this.dt, half, free); const n = this.in_;
    cam.position.copy(this.look).addScaledVector(this.fwd, n[0] - this.dist).addScaledVector(this.right, n[1]).addScaledVector(this.up, n[2]);
    if (n[0] > 0) { this.dist = Math.max(this.dist - n[0], this.dist * 0.14); this.look.copy(cam.position).addScaledVector(this.fwd, this.dist); }
    if (s[9]) { const c = Math.cos(s[9]), q = Math.sin(s[9]), rx = this.right.x, ry = this.right.y, rz = this.right.z; this.right.multiplyScalar(c).addScaledVector(this.up, q); this.up.multiplyScalar(c); this.up.x -= rx * q; this.up.y -= ry * q; this.up.z -= rz * q; }
    const e = cam.matrix.elements, r = this.right, u = this.up, f = this.fwd, p = cam.position;
    e[0] = r.x; e[1] = r.y; e[2] = r.z; e[4] = u.x; e[5] = u.y; e[6] = u.z; e[8] = -f.x; e[9] = -f.y; e[10] = -f.z; e[12] = p.x; e[13] = p.y; e[14] = p.z;
    cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const near = Math.max(Math.min(0.5, this.dist * 0.2), this.dist - 45), far = this.dist + 260;
    if (cam.fov !== s[5] || cam.aspect !== this.aspect || Math.abs(cam.near - near) > 0.01 || Math.abs(cam.far - far) > 0.01) { cam.fov = s[5]; cam.aspect = this.aspect; cam.near = near; cam.far = far; cam.updateProjectionMatrix(); }
  }

  private static readonly probe = new Float64Array(N);
  /** Would all these points be in the picture of that shot, `edge` away from its rim (a share of the picture)? Following does not count; shots with a fixed eye never do. */
  holds(shot: Shot, points: readonly Vector3[], edge = 0.05): boolean {
    if (shot.eye) return false; const o = CameraRig.probe; this.write(o, shot);
    const half = Math.tan((o[5] * D) / 2), dist = Math.max(o[7] / 2 / half, o[6] / 2 / (half * this.aspect)), cy = Math.cos(o[3]), sy = Math.sin(o[3]), cp = Math.cos(o[4]), sp = Math.sin(o[4]), k = 1 - 2 * edge;
    for (const p of points) {
      const x = p.x - o[0], y = p.y - o[1], z = p.z - o[2], h = half * (dist - x * sy * cp - y * sp - z * cy * cp); // (depth, seen from the eye)
      if (h < 0.05 || Math.abs(x * cy - z * sy) > h * this.aspect * k || Math.abs(y * cp - x * sy * sp - z * cy * sp) > h * k) return false;
    }
    return true;
  }
  /** World point to CSS pixels. Returns false when it is behind the camera. */
  project(x: number, y: number, z: number, out: { x: number; y: number }): boolean {
    const p = this.cam.position, dx = x - p.x, dy = y - p.y, dz = z - p.z, f = this.fwd, r = this.right, u = this.up;
    const depth = dx * f.x + dy * f.y + dz * f.z;
    if (depth < 0.1) return false;
    const half = Math.tan((this.cam.fov * D) / 2) * depth;
    out.x = ((dx * r.x + dy * r.y + dz * r.z) / (half * this.aspect) * 0.5 + 0.5) * this.w;
    out.y = (0.5 - ((dx * u.x + dy * u.y + dz * u.z) / half) * 0.5) * this.h;
    return true;
  }
  /** How many CSS pixels one metre covers at a point. */
  pixelsPerMetre(x: number, y: number, z: number): number {
    const p = this.cam.position, f = this.fwd, depth = (x - p.x) * f.x + (y - p.y) * f.y + (z - p.z) * f.z;
    return this.h / (2 * Math.tan((this.cam.fov * D) / 2) * Math.max(0.1, depth));
  }
  /** Line of sight through a CSS pixel. */
  ray(x: number, y: number, origin: Vector3, dir: Vector3): void {
    const half = Math.tan((this.cam.fov * D) / 2), nx = (x / this.w) * 2 - 1, ny = 1 - (y / this.h) * 2;
    origin.copy(this.cam.position);
    dir.copy(this.fwd).addScaledVector(this.right, nx * half * this.aspect).addScaledVector(this.up, ny * half).normalize();
  }
}
