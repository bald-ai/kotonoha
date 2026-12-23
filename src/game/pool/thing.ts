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

const out: [number, number, number] = [0, 0, 0];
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
  /** 0 = packet .. 1 = open. */
  unfolded = 1;
  /** World scale of the model at size 1 (the Cup). */
  readonly unit: number;
  constructor(readonly model: Model) {
    super(model.id);
    const b = buildModel(model);
    this.body = new Puppet(b.fold.rig, b.geometry);
    this.fx = paperFx(model.print);
    (this.body.mesh as Mesh).material = paperMaterial((this.body.mesh.material as RawShaderMaterial).uniforms.uJ.value as Float32Array, this.fx);
    this.creases = b.fold.creases; this.unit = b.size; this.scale = b.size; this.gaitKind = model.gait ?? 'hop'; this.speed = model.speed ?? 1.4;
    this.wear(this.body);
  }
  has(joint: string): boolean { return joint in this.body.j; }
  protected override animate(_dt: number): void {
    const l = this.body.list;
    for (let i = 0; i < l.length; i++) l[i].zero();
    if (this.unfolded < 1) this.creasesAt(this.unfolded);
  }
  private creasesAt(k: number): void {
    const l = this.body.list, c = this.creases; let n = 0; for (const x of c) if (x) n = Math.max(n, x.order + 1);
    for (let i = 0; i < l.length; i++) {
      const x = c[i]; if (!x) continue;
      const t0 = (x.order / Math.max(1, n)) * 0.55, u = Math.max(0, Math.min(1, (k - t0) / 0.45)), e = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
      euler(x.axis, x.angle * (1 - e), l[i]);
    }
    void out;
  }
}
