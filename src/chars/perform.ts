/**
 * Performer — an Actor that acts.
 *
 *   await fox.play('sneeze');            // once; resolves true when it is over, false when something else took its place
 *   fox.settle('sit');                   // what it does from now on when nothing else is asked of it
 *   fox.play('sniff', { speed: 1.3 });
 *   fox.acts                             // every name it knows (the gallery scene shows them all)
 *
 * How it works: every frame the joints of `g` (the goal pose) are set to zero, then the settled pose, the legs, the act and the eyes write
 * into them, in this order; later ones win. The visible joints chase the goals like small springs, so any act flows into any other one
 * without a single transition being written down. Ears and tails get looser springs: that is all the overlap they need.
 * An act is a function of time and must not create objects.
 */
import type { BufferGeometry } from 'three';
import { Actor } from '../core/actor';
import type { PuppetOptions } from '../core/materials';
import { Joint, Puppet, type Rig } from '../core/puppet';

export const TAU = Math.PI * 2;
/** 0 before a, 1 after b, soft in between. */
export const ramp = (t: number, a: number, b: number): number => { const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return x * x * (3 - 2 * x); };
/** Up between a and b, down again between c and d. */
export const hold = (t: number, a: number, b: number, c: number, d: number): number => ramp(t, a, b) * (1 - ramp(t, c, d));
/** One soft hill between a and b. */
export const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
export const wave = (t: number, hz: number, phase = 0): number => Math.sin((t * hz + phase) * TAU);
/** Cheap repeatable "random" number 0..1 for the n-th time something happens. */
export const dice = (n: number, salt = 0): number => { const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };

export interface Clip<P> {
  /** Seconds. 0 = a pose without an end. */
  d: number;
  /** Start again at the end. */
  loop?: boolean;
  /** The legs may walk while it plays (default: only when standing still). */
  walk?: boolean;
  /** How tightly the joints follow: 1 = soft, 2 = snappy. Default 1. */
  k?: number;
  /** The eyes keep following lookAt() (default true). */
  eyes?: boolean;
  f(p: P, t: number, u: number): void;
  /** At the start of every run. */
  begin?(p: P): void;
  /** Always called once when it ends or is replaced. */
  end?(p: P): void;
}
export type Clips<P, A extends string> = Record<A, Clip<P>>;

/** Seconds into the act and into the pose, how fast the act runs, how heavy it is. One class for all performers, for the same reason as Motion in core/actor.ts. */
class Playing { actT = 0.5; baseT = 0.5; speed = 0.5; weight = 0.5; /** A pose that is only acted for a while: so many seconds. 0 = it has no end. */ limit = 0.5; constructor() { this.actT = this.baseT = this.limit = 0; this.speed = this.weight = 1; } }

export abstract class Performer<J extends string, A extends string> extends Actor {
  readonly body: Puppet<J>;
  /** Goal pose. Acts write here. */
  readonly g: Record<J, Joint>;
  private readonly goals: readonly Joint[];
  /** Spring frequency and damping per joint. */
  private readonly freq: Float32Array;
  private readonly damping: Float32Array;
  private readonly vel: Float32Array;
  protected readonly names: readonly J[];
  /** What is being acted right now, or null. */
  act: A | null = null;
  /** What it does when nothing is asked of it. */
  base: A;
  private readonly at_ = new Playing(); private left = 1;
  private over: ((ok: boolean) => void) | null = null;
  /** Counts blinks and glances. */
  protected count = 0;
  /** Weight: below 1 everything it does takes longer, springs and all. A giant is not a big small one, it is a slow one. */
  get timeScale(): number { return this.at_.weight; } set timeScale(x: number) { this.at_.weight = x; }
  /** Snap to the goal pose on the next frame instead of gliding there (after a cut). */
  cutNow = true;

  constructor(name: string, rig: Rig<J>, geometry: BufferGeometry, base: A, o: PuppetOptions = {}) {
    super(name);
    this.body = new Puppet(rig, geometry, o);
    this.names = rig.names;
    this.goals = rig.names.map(() => new Joint());
    this.g = Object.fromEntries(rig.names.map((n, i) => [n, this.goals[i]])) as Record<J, Joint>;
    this.freq = new Float32Array(rig.names.length).fill(17); this.damping = new Float32Array(rig.names.length).fill(0.95); this.vel = new Float32Array(rig.names.length * 3);
    this.base = base;
    this.wear(this.body); this.greets = true;
  }
  protected abstract readonly clips: Clips<never, A>;
  get acts(): A[] { return Object.keys(this.clips) as A[]; }
  /** Softer or tighter springs: freq 6 = lazy tail, 17 = body, 30 = ear; damping below 1 swings on. */
  protected spring(freq: number, damping: number, ...joints: J[]): void { for (const j of joints) { const i = this.names.indexOf(j); this.freq[i] = freq; this.damping[i] = damping; } }

  /** Do this once (loops: until something else is asked for). */
  play(name: A, o: { speed?: number; times?: number; /** For poses, which have no end of their own: so many seconds, and it is over. */ seconds?: number } = {}): Promise<boolean> {
    this.leave(false);
    this.act = name; this.at_.actT = 0; this.at_.speed = o.speed ?? 1; this.at_.limit = o.seconds ?? 0; this.left = o.times ?? 1;
    (this.clips[name] as Clip<this>).begin?.(this as this);
    return new Promise((r) => { this.over = r; });
  }
  /** From now on, do this whenever nothing else is asked for. */
  settle(name: A): this { if (this.base !== name) { this.base = name; this.at_.baseT = 0; } return this; }
  /** Stop acting; back to what it was settled in. */
  relax(): void { this.leave(false); }
  private leave(ok: boolean): void {
    const a = this.act, f = this.over; this.act = null; this.over = null;
    if (a) (this.clips[a] as Clip<this>).end?.(this as this);
    if (f) f(ok);
  }
  /** Seconds into the current act. */
  get actTime(): number { return this.at_.actT; }

  /** Legs. Write into g; w = 0 standing .. 1 moving at full speed. */
  protected abstract legs(w: number): void;
  /** Head, eyes, blinking: last word on every frame. */
  protected abstract face(dt: number): void;
  /** Anything after the joints are final (cloth, props). */
  protected after(_dt: number): void { /* nothing */ }

  protected override animate(dt: number): void {
    const q = this.at_, goals = this.goals, n = goals.length, still = this.gait <= 0.01; if (q.weight !== 1) dt *= q.weight;
    for (let i = 0; i < n; i++) goals[i].zero();
    const b = this.clips[this.base] as Clip<this>, a = this.act ? (this.clips[this.act] as Clip<this>) : null, bd = b.d;
    q.baseT += dt;
    if (bd > 0) { if (b.loop) q.baseT %= bd * 1024; const bt = b.loop ? q.baseT % bd : Math.min(q.baseT, bd); b.f(this as this, bt, bt / bd); } else b.f(this as this, q.baseT, 1);
    let k = b.k ?? 1;
    if (!still && (!a || a.walk)) this.legs(this.gait);
    this.eyesOn = !a || a.eyes !== false;
    if (a) {
      const ad = a.d; q.actT += dt * q.speed;
      let t = q.actT, done = false;
      if (ad > 0 && t >= ad) { if (a.loop || --this.left > 0) { q.actT = t = t % ad; a.begin?.(this as this); } else { t = ad; done = true; } } else if (ad === 0 && q.limit > 0 && t >= q.limit) done = true;
      a.f(this as this, t, ad > 0 ? t / ad : 1);
      k = a.k ?? 1;
      if (done) this.leave(true);
    }
    this.face(dt);
    if (this.cutNow) { this.cutNow = false; jump(goals, this.body.list, this.vel); } else if (dt > 0) follow(goals, this.body.list, this.freq, this.damping, this.vel, dt, k);
    this.after(dt);
  }
  protected eyesOn = true;

  override place(...a: Parameters<Actor['place']>): this { this.cutNow = true; return super.place(...a); }
  override dispose(): void { this.leave(false); super.dispose(); }
}

// Damped springs from the visible pose to the goals. Outside the class on purpose: here everybody looks the same to the browser. As methods they were made slow
// again by every new kind of character.
function jump(goals: readonly Joint[], cur: readonly Joint[], vel: Float32Array): void {
  for (let i = 0; i < goals.length; i++) { const c = cur[i], g = goals[i]; c.rx = g.rx; c.ry = g.ry; c.rz = g.rz; c.x = g.x; c.y = g.y; c.z = g.z; c.sx = g.sx; c.sy = g.sy; c.sz = g.sz; }
  vel.fill(0);
}
function follow(goals: readonly Joint[], cur: readonly Joint[], freq: Float32Array, damping: Float32Array, vel: Float32Array, dt: number, k: number): void {
  const n = goals.length, steps = Math.min(4, Math.ceil(dt / 0.012)), h = dt / steps;
  for (let i = 0; i < n; i++) {
    const c = cur[i], g = goals[i], w = freq[i] * k, w2 = w * w, z = 2 * damping[i] * w, o = i * 3;
    let vx = vel[o], vy = vel[o + 1], vz = vel[o + 2];
    for (let s = 0; s < steps; s++) {
      vx = (vx + (g.rx - c.rx) * w2 * h) / (1 + z * h); c.rx += vx * h;
      vy = (vy + (g.ry - c.ry) * w2 * h) / (1 + z * h); c.ry += vy * h;
      vz = (vz + (g.rz - c.rz) * w2 * h) / (1 + z * h); c.rz += vz * h;
    }
    vel[o] = vx; vel[o + 1] = vy; vel[o + 2] = vz;
    const e = 1 - Math.exp(-w * 0.8 * dt);
    c.x += (g.x - c.x) * e; c.y += (g.y - c.y) * e; c.z += (g.z - c.z) * e;
    c.sx += (g.sx - c.sx) * e; c.sy += (g.sy - c.sy) * e; c.sz += (g.sz - c.sz) * e;
  }
}
