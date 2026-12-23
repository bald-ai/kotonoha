/**
 * Actor — anyone who stands, turns and walks: the courier, the fox, every villager.
 *
 *   class Fox extends Actor {
 *     body = new Puppet(FOX_RIG, foxGeometry());
 *     constructor() { super('fox'); this.speed = 3; this.wear(this.body); }
 *     protected override animate(dt: number) {                        // every frame, after moving
 *       const s = this.walked * 5;                                    // metres walked drive the step cycle: feet never slide
 *       this.body.j.legL.rx = Math.sin(s) * 0.7 * this.gait;          // gait: 0 standing .. 1 walking
 *       this.body.j.head.ry = this.lookYaw;                           // follows lookAt()
 *     }
 *   }
 *   const fox = ctx.actor(new Fox(), [2, 0, 1], 0.5);
 *   await fox.walkTo([6, 0, 3]);  await fox.turnTo(ctx.player);
 *
 * Facing: yaw 0 looks at the viewer (+Z), PI/2 to the right (+X). Models are built facing +Z.
 */
import { Object3D, Vector3 } from 'three';
import { len2, len3, type V2, type V3 } from '../kit/geo';
import { angleDiff, damp, dampAngle, ease } from './ease';
import { bus } from './events';
import { Path, type Nav, type NavLink } from './nav';
import { Puppet } from './puppet';

/** A place: [x, z], [x, y, z], anything with a position, or an x/y/z object. */
export type Spot = V2 | V3 | { readonly pos: Vector3 } | { readonly x: number; readonly y: number; readonly z: number };
export function spotOf(s: Spot, y: number, out: Vector3): Vector3 {
  if ('pos' in s) return out.copy(s.pos);
  if ('x' in s) return out.set(s.x, s.y, s.z);
  return s.length === 2 ? out.set(s[0], y, s[1]) : out.set(s[0], s[1], s[2]);
}

export interface WalkOptions {
  /** Metres per second, only for this walk. */
  speed?: number;
  /** Stop this many metres before the goal. */
  near?: number;
  /** Turn to this after arriving. */
  face?: Spot | number;
  /** Ignore the floor plan and walk in a straight line (cutscenes, floating things). */
  free?: boolean;
}

const v = new Vector3();

export class Actor {
  readonly pos = new Vector3();
  yaw = 0;
  /** Metres per second. */
  speed = 2.5;
  scale = 1;
  /** 0 standing still .. 1 at full speed. Smooth: use it to blend the walk in and out. */
  gait = 0;
  /** Metres walked so far. */
  walked = 0;
  /** Up and down of a hop, added to the height. */
  air = 0;
  /** Where the head should turn, relative to the body, radians: driven by lookAt(). */
  lookYaw = 0;
  lookPitch = 0;
  /** Height of its eyes above its feet: small ones look up, tall ones look down. */
  eyeLevel = 0.9;
  /** Seconds since this actor appeared, with a random start so a crowd doesn't move in step. */
  t = 0;
  /** Plain meshes for props and simple actors; moves along. Puppets go through wear(). */
  readonly root = new Object3D();
  puppets: Puppet[] = [];
  nav: Nav | null = null;
  /** What the feet are on, for step sounds. */
  surface = 'ground';
  /** false: the scene draws the footprints of this one itself. */
  prints = true;
  /** Length of one step in metres. */
  stride = 0.55;
  private path = new Path();
  private at = 0;
  private walkSpeed = 0;
  private stopNear = 0;
  private free = false;
  private arrive: ((ok: boolean) => void) | null = null;
  private faceAfter: number | null = null;
  private turnGoal: number | null = null;
  private turned: (() => void) | null = null;
  private crossing = false;
  private stuck = 0;
  private retried = false;
  private lookTo: { readonly pos: Vector3; readonly eyeLevel?: number } | null = null;
  private lookFix: Vector3 | null = null;
  private mx = 0;
  private mz = 0;
  private lastStep = 0;

  constructor(readonly name: string) { this.root.name = name; this.t = (name.length * 1.7 + name.charCodeAt(0) * 0.13) % 10; }

  /** Adds a puppet that follows this actor. */
  wear(p: Puppet): this { this.puppets.push(p); return this; }
  set visible(on: boolean) { this.root.visible = on; for (const p of this.puppets) p.visible = on; }
  get visible(): boolean { return this.root.visible; }

  /** Put it somewhere at once. */
  place(at: Spot, yaw = this.yaw): this {
    this.stop();
    spotOf(at, this.pos.y, this.pos); this.yaw = yaw; this.turnGoal = null;
    if (this.nav && !this.nav.empty) { const h = this.nav.height(this.pos.x, this.pos.z, this.pos.y, 1.2); if (!Number.isNaN(h)) this.pos.y = h; }
    this.sync();
    return this;
  }
  /** Is it going somewhere? */
  get walking(): boolean { return this.arrive !== null; }
  /** Seconds until arrival, roughly. */
  get remaining(): number { return this.walking ? this.path.length() / Math.max(0.1, this.walkSpeed) : 0; }

  /** Walk there, around things. Resolves true on arrival, false when something else interrupts. */
  walkTo(to: Spot, o: WalkOptions = {}): Promise<boolean> {
    if (this.crossing) return Promise.resolve(false);
    this.stop();
    const goal = spotOf(to, this.pos.y, v), p = this.path;
    this.free = !!o.free || !this.nav || this.nav.empty;
    if (!this.free && Array.isArray(to) && to.length === 2) { const h = this.nav!.level(goal.x, goal.z, goal.y); if (!Number.isNaN(h)) goal.y = h; } // [x, z] means the floor that is there, also when it is one storey up
    if (this.free) { p.n = 0; p.add(this.pos.x, this.pos.y, this.pos.z); p.add(goal.x, goal.y, goal.z); } else if (!this.nav!.find(this.pos, goal, p)) return Promise.resolve(false);
    this.at = 1; this.walkSpeed = o.speed ?? this.speed; this.stopNear = o.near ?? 0; this.stuck = 0; this.retried = false; this.turnGoal = null;
    this.faceAfter = o.face === undefined ? null : typeof o.face === 'number' ? o.face : this.yawTo(o.face);
    return new Promise((r) => { this.arrive = r; });
  }
  /** Stop where it is. */
  stop(): void { const f = this.arrive; this.arrive = null; if (f) f(false); }
  private finish(): void { const f = this.arrive; this.arrive = null; if (this.faceAfter !== null) void this.turnTo(this.faceAfter); if (f) f(true); }

  yawTo(s: Spot): number { const p = spotOf(s, 0, new Vector3()); return Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  /** Turn on the spot. Resolves when it faces there. */
  turnTo(to: Spot | number): Promise<void> {
    this.turned?.();
    this.turnGoal = typeof to === 'number' ? to : this.yawTo(to);
    return new Promise((r) => { this.turned = r; });
  }
  /** Follow someone or something with the eyes; null = look ahead again. */
  lookAt(s: Spot | null): void {
    this.lookTo = null; this.lookFix = null;
    if (s) { if ('pos' in s) this.lookTo = s; else this.lookFix = spotOf(s, this.pos.y + 1, new Vector3()); }
  }
  /** Direct control (keys, stick): direction on the ground with length 0..1. Overrides a walk in progress. */
  steer(x: number, z: number): void { this.mx = x; this.mz = z; if ((x || z) && this.arrive) this.stop(); }

  /** A little jump on the spot: joy, surprise. */
  hop(height = 0.35): void { this.jump = 1; this.jumpH = height; }
  private jump = 0;
  private jumpH = 0;

  update(dt: number): void {
    this.t += dt;
    let want = 0;
    if (this.arrive && !this.crossing) want = this.followPath(dt);
    else if ((this.mx || this.mz) && !this.crossing) want = this.steered(dt);
    else if (this.turnGoal !== null) {
      this.yaw = dampAngle(this.yaw, this.turnGoal, 10, dt);
      if (Math.abs(angleDiff(this.yaw, this.turnGoal)) < 0.03) { this.yaw = this.turnGoal; this.turnGoal = null; const f = this.turned; this.turned = null; if (f) f(); }
    }
    this.gait = damp(this.gait, want, want > this.gait ? 14 : 9, dt);
    if (this.gait < 0.001) this.gait = 0;
    if (this.jump > 0) { this.jump = Math.max(0, this.jump - dt / 0.38); this.air = Math.sin(this.jump * Math.PI) * this.jumpH; }
    this.eyes(dt);
    if (Math.floor(this.walked / this.stride) !== this.lastStep) {
      this.lastStep = Math.floor(this.walked / this.stride);
      if (this.gait > 0.4) { stepEvent.who = this.name; stepEvent.surface = this.surface; stepEvent.x = this.pos.x; stepEvent.z = this.pos.z; bus.emit('step', stepEvent); }
    }
    this.animate(dt);
    this.sync();
  }
  /** Override: move the joints. */
  protected animate(_dt: number): void { /* nothing by default */ }

  private eyes(dt: number): void {
    let y = 0, p = 0;
    const t = this.lookTo ? this.lookTo.pos : this.lookFix;
    if (t) {
      const dx = t.x - this.pos.x, dz = t.z - this.pos.z, d = len2(dx, dz);
      y = angleDiff(this.yaw, Math.atan2(dx, dz));
      if (Math.abs(y) > 2.2) y = 0; else y = Math.max(-1.1, Math.min(1.1, y));
      p = Math.max(-0.5, Math.min(0.5, -Math.atan2(t.y + (this.lookTo ? this.lookTo.eyeLevel ?? 0.9 : 0) - (this.pos.y + this.eyeLevel), Math.max(d, 0.3))));
    }
    this.lookYaw = damp(this.lookYaw, y, 6, dt); this.lookPitch = damp(this.lookPitch, p, 6, dt);
  }

  private steered(dt: number): number {
    const k = Math.min(1, len2(this.mx, this.mz)), dir = Math.atan2(this.mx, this.mz);
    this.yaw = dampAngle(this.yaw, dir, 13, dt); this.turnGoal = null;
    const d = this.speed * k * dt * (0.35 + 0.65 * Math.min(1, this.gait + 0.3)), dx = (this.mx / Math.max(k, 1e-6)) * d, dz = (this.mz / Math.max(k, 1e-6)) * d;
    const went = this.nav && !this.nav.empty ? this.nav.move(this.pos, dx, dz) : (this.pos.x += dx, this.pos.z += dz, d);
    this.walked += went;
    return went > d * 0.15 ? k : 0;
  }

  private followPath(dt: number): number {
    if (!this.nav) this.free = true; // somebody has lifted it off the floor in the middle of its walk: it goes on in the air
    const p = this.path, P = p.pts;
    let left = this.walkSpeed * dt * (0.35 + 0.65 * Math.min(1, this.gait + 0.25));
    const start = left;
    while (this.at < p.n && left > 1e-6) {
      const i = this.at * 3, last = this.at === p.n - 1, via = p.via[this.at];
      if (via) { this.cross(this.nav!.links[Math.abs(via) - 1], via < 0); return 0; }
      const dx = P[i] - this.pos.x, dz = P[i + 2] - this.pos.z, dy = this.free ? P[i + 1] - this.pos.y : 0, d = len3(dx, dz, dy);
      if (last && d <= this.stopNear) { this.finish(); return 0; }
      // Round the corners: aim for the next stretch a little early.
      if (!last && !p.via[this.at + 1] && d < 0.22) { this.at++; continue; }
      if (d < 1e-3 || (last && d <= left)) {
        if (this.free) { this.pos.x = P[i]; this.pos.y = P[i + 1]; this.pos.z = P[i + 2]; } else if (d > 1e-4) this.nav!.move(this.pos, dx, dz);
        this.walked += d; left -= d; this.at++;
        if (last) { this.finish(); return 1; }
        continue;
      }
      const step = Math.min(left, d);
      this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 12, dt);
      let went = step;
      if (this.free) { this.pos.x += (dx / d) * step; this.pos.y += (dy / d) * step; this.pos.z += (dz / d) * step; } else went = this.nav!.move(this.pos, (dx / d) * step, (dz / d) * step);
      this.walked += went; left -= step;
      if (went < step * 0.2) {
        // Something changed under way: think again once, then settle for here.
        this.stuck += dt;
        if (this.stuck > 0.35) {
          const g = (p.n - 1) * 3; v.set(P[g], P[g + 1], P[g + 2]);
          if (this.retried || !this.nav!.find(this.pos, v, p)) { this.finish(); return 0; }
          this.retried = true; this.stuck = 0; this.at = 1;
          return 0;
        }
      } else this.stuck = 0;
      break;
    }
    if (this.at >= p.n && this.arrive) { this.finish(); return 0; }
    // Slow down on the last half metre.
    const e = (p.n - 1) * 3, rest = len2(P[e] - this.pos.x, P[e + 2] - this.pos.z);
    return start > 0 ? Math.min(1, 0.45 + rest * 1.4) * Math.min(1, this.walkSpeed / this.speed) : 0;
  }

  /** Jump, climb or ride a link. */
  private cross(l: NavLink, back: boolean): void {
    this.crossing = true;
    const to = back ? l.a : l.b, from = this.pos.clone();
    this.yaw = Math.atan2(to[0] - from.x, to[2] - from.z);
    const done = () => { this.crossing = false; this.pos.set(to[0], to[1], to[2]); this.air = 0; this.at++; if (this.at >= this.path.n && this.arrive) this.finish(); };
    if (l.run) { void l.run(this, back).then(done); return; }
    this.glide = { from, to, t: 0, d: l.seconds, up: l.kind === 'hop' ? 0.35 + len2(to[0] - from.x, to[2] - from.z) * 0.16 : 0, climb: l.kind === 'climb', done };
  }
  private glide: { from: Vector3; to: V3; t: number; d: number; up: number; climb: boolean; done: () => void } | null = null;
  /** Called by the engine before update(). */
  preUpdate(dt: number): void {
    const g = this.glide; if (!g) return;
    g.t += dt; const u = Math.min(1, g.t / g.d);
    if (g.climb) { const a = Math.min(1, u * 1.35), b = Math.max(0, (u - 0.6) / 0.4); this.pos.set(g.from.x + (g.to[0] - g.from.x) * b, g.from.y + (g.to[1] - g.from.y) * a, g.from.z + (g.to[2] - g.from.z) * b); this.walked += dt * 1.2; this.gait = 0.6; }
    else { const k = ease.linear(u); this.pos.set(g.from.x + (g.to[0] - g.from.x) * k, g.from.y + (g.to[1] - g.from.y) * k, g.from.z + (g.to[2] - g.from.z) * k); this.air = Math.sin(u * Math.PI) * g.up; }
    if (u >= 1) { this.glide = null; g.done(); }
  }

  /** The floor changed under it: go to the nearest place that still exists. */
  rescue(): void { if (this.nav && !this.nav.empty && !this.crossing && !this.free && Number.isNaN(this.nav.height(this.pos.x, this.pos.z, this.pos.y))) this.nav.snap(this.pos); }

  private sync(): void {
    const r = this.root;
    r.position.set(this.pos.x, this.pos.y + this.air, this.pos.z); r.rotation.y = this.yaw; r.scale.setScalar(this.scale);
    for (const p of this.puppets) p.place(r.position, this.yaw, this.scale);
  }
  dispose(): void { this.stop(); for (const p of this.puppets) p.dispose(); this.root.removeFromParent(); }
}
const stepEvent = { who: '', surface: '', x: 0, z: 0 };
