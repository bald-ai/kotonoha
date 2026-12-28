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

const loose = new WeakSet<object>();
/**
 * The browser writes fast code on the assumption that a field which has only been set once never changes, and that a whole number stays one. The first time a
 * mood, a nod or a drop on her nose proves it wrong, the code for all of it is thrown away in the middle of play. So every kind of thing that lives
 * for long shows once, before it matters, that its plain values can change. (Once per class is enough: they share their shape.)
 */
export function loosen(...list: readonly object[]): void {
  for (const it of list) {
    const kind = Object.getPrototypeOf(it) as object, o = it as Record<string, unknown>; if (loose.has(kind)) continue; loose.add(kind);
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'number') { o[k] = v + 0.5; o[k] = v; } else if (typeof v === 'boolean') { o[k] = !v; o[k] = v; } else if (typeof v === 'string') { o[k] = v + ' '; o[k] = v; } }
  }
}

/**
 * Everything about an actor that is a number and changes while it moves. One class for all of them, and the hot code works on it and not on the actor:
 * browsers make code fast only where it always meets the same kind of object, and there are thirty kinds of actors. (As fields of the actor each of these
 * numbers became garbage every time it was read or written.) `actor.yaw` and the others are doors to it; code that runs for every kind of actor in every
 * frame uses `actor.mo` directly.
 */
export class Motion {
  // (born with a fraction, set to its true value at once: see Joint in puppet.ts)
  t = 0.5; yaw = 0.5; speed = 0.5; scale = 0.5; gait = 0.5; walked = 0.5; air = 0.5; lookYaw = 0.5; lookPitch = 0.5; eyeLevel = 0.5; stride = 0.5;
  /** Seconds that a glance still lasts. */
  glance = 0.5;
  /** Steered by keys or a stick: direction on the ground. */
  mx = 0.5; mz = 0.5;
  /** A hop: 1 at its start .. 0 over, and its height. */
  jump = 0.5; jumpH = 0.5;
  /** Seconds it has been held up on its path. */
  stuck = 0.5; walkSpeed = 0.5; stopNear = 0.5;
  /** How many times as fast as usual it goes while it is steered (App: whoever holds a key down for a while runs). */
  haste = 0.5;
  /** Turning on the spot: to this yaw. NaN = it isn't. */
  turn = NaN;
  lastStep = 0;
  constructor() {
    this.haste = 1; this.speed = 2.5; this.scale = 1; this.eyeLevel = 0.9; this.stride = 0.55;
    this.t = this.yaw = this.gait = this.walked = this.air = this.lookYaw = this.lookPitch = this.mx = this.mz = this.jump = this.jumpH = this.stuck = this.walkSpeed = this.stopNear = this.glance = 0;
  }
}

export class Actor {
  readonly pos = new Vector3();
  readonly mo = new Motion();
  get yaw(): number { return this.mo.yaw; } set yaw(x: number) { this.mo.yaw = x; }
  /** Metres per second. */
  get speed(): number { return this.mo.speed; } set speed(x: number) { this.mo.speed = x; }
  get scale(): number { return this.mo.scale; } set scale(x: number) { this.mo.scale = x; }
  /** 0 standing still .. 1 at full speed. Smooth: use it to blend the walk in and out. */
  get gait(): number { return this.mo.gait; } set gait(x: number) { this.mo.gait = x; }
  /** Metres walked so far. */
  get walked(): number { return this.mo.walked; } set walked(x: number) { this.mo.walked = x; }
  /** Up and down of a hop, added to the height. */
  get air(): number { return this.mo.air; } set air(x: number) { this.mo.air = x; }
  /** Where the head should turn, relative to the body, radians: driven by lookAt(). */
  get lookYaw(): number { return this.mo.lookYaw; } set lookYaw(x: number) { this.mo.lookYaw = x; }
  get lookPitch(): number { return this.mo.lookPitch; } set lookPitch(x: number) { this.mo.lookPitch = x; }
  /** Height of its eyes above its feet: small ones look up, tall ones look down. */
  get eyeLevel(): number { return this.mo.eyeLevel; } set eyeLevel(x: number) { this.mo.eyeLevel = x; }
  /** Seconds since this actor appeared, with a random start so a crowd doesn't move in step. */
  get t(): number { return this.mo.t; } set t(x: number) { this.mo.t = x; }
  /** Length of one step in metres. */
  get stride(): number { return this.mo.stride; } set stride(x: number) { this.mo.stride = x; }
  /** Plain meshes for props and simple actors; moves along. Puppets go through wear(). */
  readonly root = new Object3D();
  puppets: Puppet[] = [];
  nav: Nav | null = null;
  /** What the feet are on, for step sounds. */
  surface = 'ground';
  /** false: the scene draws the footprints of this one itself. */
  prints = true;
  private path = new Path();
  private at = 0;
  private free = false;
  private arrive: ((ok: boolean) => void) | null = null;
  private faceAfter: number | null = null;
  private turned: (() => void) | null = null;
  private crossing = false;
  private retried = false;
  private lookTo: { readonly pos: Vector3; readonly eyeLevel?: number } | null = null;
  private lookFix: Vector3 | null = null;
  private glanceTo: { readonly pos: Vector3; readonly eyeLevel?: number } | null = null;
  /** Answers when somebody bows to it (src/game/greet.ts). Things that only move like people don't. */
  greets = false;

  constructor(readonly name: string) { this.root.name = name; this.t = (name.length * 1.7 + name.charCodeAt(0) * 0.13) % 10; }

  /** Adds a puppet that follows this actor. */
  wear(p: Puppet): this { this.puppets.push(p); p.mesh.worn = true; return this; }
  set visible(on: boolean) { this.root.visible = on; for (const p of this.puppets) p.visible = on; }
  get visible(): boolean { return this.root.visible; }

  /** Put it somewhere at once. */
  place(at: Spot, yaw = this.yaw): this {
    this.stop();
    spotOf(at, this.pos.y, this.pos); this.yaw = yaw; this.unturn();
    if (this.nav && !this.nav.empty) { const h = this.nav.height(this.pos.x, this.pos.z, this.pos.y, 1.2); if (!Number.isNaN(h)) this.pos.y = h; }
    this.sync();
    return this;
  }
  /** Is it going somewhere? */
  get walking(): boolean { return this.arrive !== null; }
  /** Seconds until arrival, roughly. */
  get remaining(): number { return this.walking ? this.path.length() / Math.max(0.1, this.mo.walkSpeed) : 0; }

  /** Where it is going. false = nowhere. */
  bound(out: Vector3): boolean { const p = this.path, i = (p.n - 1) * 3; if (!this.arrive || i < 3) return false; out.set(p.pts[i], p.pts[i + 1], p.pts[i + 2]); return true; }
  /** Walk there, around things. Resolves true on arrival, false when something else interrupts. */
  walkTo(to: Spot, o: WalkOptions = {}): Promise<boolean> {
    if (this.crossing) return Promise.resolve(false);
    this.stop();
    const goal = spotOf(to, this.pos.y, v), p = this.path;
    this.free = !!o.free || !this.nav || this.nav.empty;
    if (!this.free && Array.isArray(to) && to.length === 2) { const h = this.nav!.level(goal.x, goal.z, goal.y); if (!Number.isNaN(h)) goal.y = h; } // [x, z] means the floor that is there, also when it is one storey up
    if (this.free) { p.n = 0; p.add(this.pos.x, this.pos.y, this.pos.z); p.add(goal.x, goal.y, goal.z); } else if (!this.nav!.find(this.pos, goal, p)) return Promise.resolve(false);
    const m = this.mo; this.at = 1; m.walkSpeed = o.speed ?? this.speed; m.stopNear = o.near ?? 0; m.stuck = 0; this.retried = false; this.unturn();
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
    this.mo.turn = typeof to === 'number' ? to : this.yawTo(to);
    return new Promise((r) => { this.turned = r; });
  }
  /** It goes somewhere else before it has turned: whoever waits for the turn goes on. (He used to wait for ever, and a cutscene with him.) */
  private unturn(): void { this.mo.turn = NaN; const f = this.turned; this.turned = null; f?.(); }
  /** Follow someone or something with the eyes; null = look ahead again. */
  lookAt(s: Spot | null): void {
    this.lookTo = null; this.lookFix = null;
    if (s) { if ('pos' in s) this.lookTo = s; else this.lookFix = spotOf(s, this.pos.y + 1, new Vector3()); }
  }
  /** Looks at somebody for a moment, and then again at whatever it was looking at: nobody has to put lookAt() back. Over the shoulder, if need be. */
  regard(s: { readonly pos: Vector3; readonly eyeLevel?: number }, seconds = 2): void { this.glanceTo = s; this.mo.glance = seconds; }
  /** Has anybody told it what to look at? */
  get watching(): boolean { return this.lookTo !== null || this.lookFix !== null; }
  /** Direct control (keys, stick): direction on the ground with length 0..1. Overrides a walk in progress. */
  steer(x: number, z: number): void { const m = this.mo; m.mx = x; m.mz = z; if ((x || z) && this.arrive) this.stop(); }

  /** A little jump on the spot: joy, surprise. */
  hop(height = 0.35): void { this.mo.jump = 1; this.mo.jumpH = height; }

  update(dt: number): void {
    const m = this.mo; let want = 0; m.t += dt;
    if (this.arrive && !this.crossing) want = this.followPath(dt);
    else if ((m.mx !== 0 || m.mz !== 0) && !this.crossing) want = this.steered(dt);
    else if (!Number.isNaN(m.turn) && turned(m, dt)) { const f = this.turned; this.turned = null; if (f) f(); }
    if (m.glance > 0 && (m.glance -= dt) <= 0) this.glanceTo = null;
    const step = pace(m, want, dt), l = this.glanceTo ?? this.lookTo; eyes(m, this.pos, l ? l.pos : this.lookFix, l ? l.eyeLevel ?? 0.9 : 0, dt);
    if (step) { stepEvent.who = this.name; stepEvent.surface = this.surface; stepEvent.x = this.pos.x; stepEvent.z = this.pos.z; bus.emit('step', stepEvent); }
    this.animate(dt);
    this.sync();
  }
  /** Override: move the joints. */
  protected animate(_dt: number): void { /* nothing by default */ }

  private steered(dt: number): number {
    const m = this.mo, k = Math.min(1, len2(m.mx, m.mz)), dir = Math.atan2(m.mx, m.mz);
    m.yaw = dampAngle(m.yaw, dir, 13, dt); m.turn = NaN;
    const d = m.speed * m.haste * k * dt * (0.35 + 0.65 * Math.min(1, m.gait + 0.3)), dx = (m.mx / Math.max(k, 1e-6)) * d, dz = (m.mz / Math.max(k, 1e-6)) * d;
    const went = this.nav && !this.nav.empty ? this.nav.move(this.pos, dx, dz) : (this.pos.x += dx, this.pos.z += dz, d);
    m.walked += went;
    return went > d * 0.15 ? k : 0;
  }

  private followPath(dt: number): number {
    if (!this.nav) this.free = true; // somebody has lifted it off the floor in the middle of its walk: it goes on in the air
    const m = this.mo, p = this.path, P = p.pts;
    let left = m.walkSpeed * dt * (0.35 + 0.65 * Math.min(1, m.gait + 0.25));
    const start = left;
    while (this.at < p.n && left > 1e-6) {
      const i = this.at * 3, last = this.at === p.n - 1, via = p.via[this.at];
      if (via && this.nav) { this.cross(this.nav.links[Math.abs(via) - 1], via < 0); return 0; } // without a floor there is no ladder either: she goes on in the air
      const dx = P[i] - this.pos.x, dz = P[i + 2] - this.pos.z, dy = this.free ? P[i + 1] - this.pos.y : 0, d = len3(dx, dz, dy);
      if (last && d <= m.stopNear) { this.finish(); return 0; }
      // Round the corners: aim for the next stretch a little early.
      if (!last && !p.via[this.at + 1] && d < 0.22) { this.at++; continue; }
      if (d < 1e-3 || (last && d <= left)) {
        if (this.free) { this.pos.x = P[i]; this.pos.y = P[i + 1]; this.pos.z = P[i + 2]; } else if (d > 1e-4) this.nav!.move(this.pos, dx, dz);
        m.walked += d; left -= d; this.at++;
        if (last) { this.finish(); return 1; }
        continue;
      }
      const step = Math.min(left, d);
      m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 12, dt);
      let went = step;
      if (this.free) { this.pos.x += (dx / d) * step; this.pos.y += (dy / d) * step; this.pos.z += (dz / d) * step; } else went = this.nav!.move(this.pos, (dx / d) * step, (dz / d) * step);
      m.walked += went; left -= step;
      if (went < step * 0.2) {
        // Something changed under way: think again once, then settle for here.
        m.stuck += dt;
        if (m.stuck > 0.35) {
          const g = (p.n - 1) * 3; v.set(P[g], P[g + 1], P[g + 2]);
          if (this.retried || !this.nav!.find(this.pos, v, p)) { this.finish(); return 0; }
          this.retried = true; m.stuck = 0; this.at = 1;
          return 0;
        }
      } else m.stuck = 0;
      break;
    }
    if (this.at >= p.n && this.arrive) { this.finish(); return 0; }
    // Slow down on the last half metre.
    const e = (p.n - 1) * 3, rest = len2(P[e] - this.pos.x, P[e + 2] - this.pos.z);
    return start > 0 ? Math.min(1, 0.45 + rest * 1.4) * Math.min(1, m.walkSpeed / m.speed) : 0;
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
    const l = this.puppets; stand(this.root, this.pos, this.mo);
    for (let i = 0; i < l.length; i++) if (l[i] !== this.placed) l[i].stand(this.root.position, this.mo);
    this.placed = null;
  }
  /** This one has been put into its place already in this frame, by animate(). */
  protected placed: Puppet | null = null;
  dispose(): void { this.stop(); for (const p of this.puppets) p.dispose(); this.root.removeFromParent(); }
}
const stepEvent = { who: '', surface: '', x: 0, z: 0 };

// The arithmetic of every frame, on Motion only (see there).
/** Turns on the spot. True when it faces there. */
function turned(m: Motion, dt: number): boolean {
  m.yaw = dampAngle(m.yaw, m.turn, 10, dt); if (Math.abs(angleDiff(m.yaw, m.turn)) >= 0.03) return false;
  m.yaw = m.turn; m.turn = NaN; return true;
}
/** How fast it goes, and a hop. True when a foot has touched the ground. */
function pace(m: Motion, want: number, dt: number): boolean {
  m.gait = damp(m.gait, want, want > m.gait ? 14 : 9, dt); if (m.gait < 0.001) m.gait = 0;
  if (m.jump > 0) { m.jump = Math.max(0, m.jump - dt / 0.38); m.air = Math.sin(m.jump * Math.PI) * m.jumpH; }
  const n = Math.floor(m.walked / m.stride); if (n === m.lastStep) return false;
  m.lastStep = n; return m.gait > 0.4;
}
/** Where it looks: `at` is somebody or something, `up` = how high above that point. */
function eyes(m: Motion, pos: Vector3, at: Vector3 | null, up: number, dt: number): void {
  let y = 0, p = 0;
  if (at) {
    const dx = at.x - pos.x, dz = at.z - pos.z, d = len2(dx, dz);
    y = angleDiff(m.yaw, Math.atan2(dx, dz));
    if (Math.abs(y) > 2.2 && m.glance <= 0) y = 0; else y = Math.max(-1.1, Math.min(1.1, y));
    p = Math.max(-0.5, Math.min(0.5, -Math.atan2(at.y + up - (pos.y + m.eyeLevel), Math.max(d, 0.3))));
  }
  m.lookYaw = damp(m.lookYaw, y, 6, dt); m.lookPitch = damp(m.lookPitch, p, 6, dt);
}
function stand(r: Object3D, pos: Vector3, m: Motion): void {
  r.position.set(pos.x, pos.y + m.air, pos.z); if (r.rotation.y !== m.yaw) r.rotation.y = m.yaw; r.scale.setScalar(m.scale);
}
