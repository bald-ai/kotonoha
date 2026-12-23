/**
 * Thing — something that came out of the water. A folded sheet with joints; it unfolds, shakes itself, walks off and has its own mind.
 *
 *   const cat = new Thing(MODELS.cat);  ctx.actor(cat, [x, y, z]);
 *   cat.pack();                       // a wet white packet
 *   await cat.open();                 // unfolds part by part, then the colour creeps in
 */
import { Mesh, type BufferGeometry, type RawShaderMaterial } from 'three';
import { Actor } from '../../core/actor';
import { Joint, Puppet } from '../../core/puppet';
import type { V3 } from '../../kit/geo';
import { Fold, type Crease, type Hinge } from './fold';
import { LONG, move, type Act, type Pose } from './moves';
import { paperFx, paperMaterial, type PaperFx, type PrintOpts } from './paper';

/** How it gets about. */
export type Gait = 'walk' | 'hop' | 'waddle' | 'scuttle' | 'swim' | 'fly' | 'roll' | 'crawl' | 'still' | 'legs';
export interface Model {
  readonly id: string;
  /** Height in the Cup's world, metres. Moon Pool: six times that. */
  readonly h: number;
  readonly joints: readonly Hinge[];
  make(f: Fold): void;
  readonly print?: PrintOpts;
  readonly gait?: Gait;
  readonly speed?: number;
  /** Which way it likes to be seen: radians, 0 = from the front. Animals look best from the side. */
  readonly pose?: number;
}

interface Built { geometry: BufferGeometry; fold: Fold; size: number; h: number; tall: number }
const built = new WeakMap<Model, Built>();
/** Folds the model once; every copy shares the mesh. */
export function buildModel(m: Model): Built {
  let b = built.get(m);
  if (!b) {
    const f = new Fold(m.id.length * 31 + m.id.charCodeAt(0), m.joints); m.make(f);
    const geometry = f.bake(), bb = geometry.boundingBox!;
    b = { geometry, fold: f, size: m.h / (bb.max.y - Math.min(0, bb.min.y)), h: m.h, tall: bb.max.y };
    built.set(m, b);
  }
  return b;
}

/** Turn about any axis, as the three angles a joint understands (Y, then X, then Z). */
export function euler(axis: V3, a: number, j: Joint): void {
  const [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c, m12 = t * y * z - s * x;
  j.rx = Math.asin(Math.max(-1, Math.min(1, -m12))); j.ry = Math.atan2(t * x * z + s * y, t * z * z + c); j.rz = Math.atan2(t * x * y + s * z, t * y * y + c);
}

export class Thing extends Actor {
  readonly body: Puppet;
  readonly fx: PaperFx;
  readonly creases: readonly (Crease | null)[];
  readonly gaitKind: Gait;
  /** Its joints by name; what it does not have is undefined. */
  readonly J: Readonly<Record<string, Joint | undefined>>;
  /** 0 = packet .. 1 = open. */
  unfolded = 1;
  /** World scale of the model at size 1 (the Cup). */
  readonly unit: number;
  /** Height of the drawing in its own units. */
  readonly tall: number;
  /** Height in the Cup's world. */
  readonly h: number;
  /** How it stands, sits, floats. */
  pose: Pose = 'stand';
  act: Act | null = null; actT = 0;
  /** 0 .. 1: tail, mostly. */
  happy = 0;
  /** 0 dry .. 1 soaked: heavy and tired, and it is time to go home. */
  wet = 0;
  mouth = 0;
  readonly squash = { x: 0, v: 0 };
  roll = 0; rolled = 0;
  /** Height of the ground under it, if it stands on any. */
  ground: ((x: number, z: number) => number) | null = null;
  /** Height of the water it floats in. */
  water: number | null = null;
  /** How deep it lies in it, as part of its height. */
  draught = 0.35;
  /** Sits on something that moves: sets its place every frame, after everybody else has moved. */
  follow: ((t: Thing) => void) | null = null;
  /** Hidden parts that wake up: the eye and the tongue of a very old umbrella. */
  wake = 0;
  private done: (() => void) | null = null;
  constructor(readonly model: Model, readonly size = 1) {
    super(model.id);
    const b = buildModel(model);
    this.body = new Puppet(b.fold.rig, b.geometry);
    this.fx = paperFx(model.print);
    (this.body.mesh as Mesh).material = paperMaterial((this.body.mesh.material as RawShaderMaterial).uniforms.uJ.value as Float32Array, this.fx);
    this.J = this.body.j as unknown as Record<string, Joint | undefined>;
    this.creases = b.fold.creases; this.unit = b.size; this.tall = b.tall; this.h = b.h; this.scale = b.size * size; this.gaitKind = model.gait ?? 'hop'; this.speed = (model.speed ?? 1.4) * Math.sqrt(size); this.stride = this.h * size; this.eyeLevel = this.h * size * 0.7; this.surface = 'paper';
    this.wear(this.body);
  }
  has(joint: string): boolean { return joint in this.body.j; }
  /** A small act, once. A new one takes over at once. */
  do(act: Act): Promise<void> { this.done?.(); this.act = act; this.actT = 0; return new Promise((r) => { this.done = r; }); }
  /** The paper gives a little: -0.3 squeezes, +0.3 stretches. */
  poke(k: number): void { this.squash.v += k * 22; }
  protected override animate(dt: number): void {
    const l = this.body.list;
    for (let i = 0; i < l.length; i++) l[i].zero();
    if (this.act) { this.actT += dt; if (this.actT >= LONG[this.act]) { this.act = null; const f = this.done; this.done = null; f?.(); } }
    move(this, dt);
    const e = this.J.eye, q = this.J.tongue; if (e) { e.sx = e.sy = e.sz = Math.max(0.001, this.wake); if (q) q.sx = q.sy = q.sz = Math.max(0.001, this.wake); }
    if (this.follow) this.follow(this); else if (this.water !== null) this.pos.y = this.water - this.draught * this.h * this.size; else if (this.ground) this.pos.y = this.ground(this.pos.x, this.pos.z);
    this.fx.uFx.value.y += (this.wet - this.fx.uFx.value.y) * Math.min(1, dt * 3);
    if (this.unfolded < 1) this.creasesAt(this.unfolded);
  }
  private creasesAt(k: number): void {
    const l = this.body.list, c = this.creases; let n = 0; for (let i = 0; i < c.length; i++) { const x = c[i]; if (x) n = Math.max(n, x.order + 1); }
    for (let i = 0; i < l.length; i++) {
      const x = c[i]; if (!x) continue;
      const t0 = (x.order / Math.max(1, n)) * 0.55, u = Math.max(0, Math.min(1, (k - t0) / 0.45)), e = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
      if (e !== 1) euler(x.axis, x.angle * (1 - e), l[i]);
    }
  }
}
