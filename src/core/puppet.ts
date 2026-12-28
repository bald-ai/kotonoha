/**
 * Puppet — characters with joints, one draw call each. No skeleton files, no keyframes: you turn joints from code every frame.
 *
 *   const RIG = new Rig([ ['hips', null, [0, 0.42, 0]], ['chest', 'hips', [0, 0.62, 0]], ['head', 'chest', [0, 0.92, 0]], ['tail', 'hips', [0, 0.5, -0.15]] ]);
 *   const g = new Geo(3);                                   // model it standing at the origin, facing +Z, in its rest pose
 *   g.cyl(0.2, 0.14, 0.5, { joint: RIG.id.chest }).move(0, 0.4, 0);
 *   g.sphere(0.2, { joint: RIG.id.head }).move(0, 1.08, 0);
 *   g.cyl(0.05, 0.02, 0.6, { rings: 5 }).skin(RIG.id.hips, RIG.id.tail).rotX(-1.2).move(0, 0.5, -0.15);   // soft joint
 *   const fox = new Puppet(RIG, g.bake());
 *   fox.j.head.rx = 0.2 * Math.sin(t);                       // radians, relative to the rest pose
 *   fox.place(pos, yaw, scale);                              // once per frame, after posing
 *
 * Joints: rx, ry, rz turn (order: ry, then rx, then rz), x, y, z shift, sx, sy, sz stretch. Parents must be listed before children.
 * Use Actor for anything that walks; it owns a Puppet or plain meshes.
 */
import { BufferGeometry, Mesh, type RawShaderMaterial, type Vector3 } from 'three';
import type { V3 } from '../kit/geo';
import { JOINTS_MAX, puppetMaterials, type PuppetOptions } from './materials';

export type JointDef<N extends string = string> = readonly [name: N, parent: string | null, at: V3];

export class Rig<N extends string = string> {
  readonly names: readonly N[];
  /** Joint number by name, for the Geo brush. */
  readonly id: Record<N, number>;
  readonly parent: Int16Array;
  readonly rest: Float32Array;
  constructor(defs: readonly JointDef<N>[]) {
    if (defs.length > JOINTS_MAX) throw new Error(`A rig can have at most ${JOINTS_MAX} joints`);
    this.names = defs.map((d) => d[0]);
    this.id = Object.fromEntries(defs.map((d, i) => [d[0], i])) as Record<N, number>;
    this.parent = Int16Array.from(defs, (d, i) => {
      if (d[1] === null) return -1;
      const p = this.names.indexOf(d[1] as N);
      if (p < 0 || p >= i) throw new Error(`Rig: "${d[0]}" must come after its parent "${d[1]}"`);
      return p;
    });
    this.rest = new Float32Array(defs.flatMap((d) => [...d[2]]));
  }
}

/**
 * Every number is born with a fraction and gets its true value at once: browsers store a field that has only ever held whole numbers in another way,
 * and throw fast code away whenever one of them gets its first fraction. (That was a third of the garbage of the first ten seconds.)
 */
export class Joint {
  rx = 0.5; ry = 0.5; rz = 0.5;
  x = 0.5; y = 0.5; z = 0.5;
  sx = 0.5; sy = 0.5; sz = 0.5;
  constructor() { this.zero(); }
  /** Back to the rest pose. */
  zero(): void { this.rx = this.ry = this.rz = this.x = this.y = this.z = 0; this.sx = this.sy = this.sz = 1; }
}

const W = new Float32Array(JOINTS_MAX * 12); // joint to world, 3 rows of 4

/**
 * The mesh of somebody with joints. Outside the picture it is not drawn (src/core/lean.ts, apart): `balls` holds, for every joint, a ball around what hangs
 * on it (joint, x, y, z, radius, in the rest pose). That is true for `plain`, its first skin; whoever puts another one on is always drawn, for it may move points.
 */
export class Skin extends Mesh {
  constructor(geometry: BufferGeometry, material: RawShaderMaterial, readonly joints: Float32Array, readonly balls: Float32Array, public plain: RawShaderMaterial | null) { super(geometry, material); }
  /** Whose skin it is, and who wears it: a thing with joints has nobody (sight.ts). */
  puppet: Puppet | null = null; worn = false;
}
const BALLS = new WeakMap<BufferGeometry, Float32Array>();
/** (A point between two joints lies on the line between where both of them would put it: it is inside whatever holds both balls.) */
function balls(g: BufferGeometry): Float32Array {
  let out = BALLS.get(g); if (out) return out;
  const P = g.getAttribute('position').array, B = g.getAttribute('bone').array, box = new Float64Array(JOINTS_MAX * 7).fill(Infinity), n = B.length / 4, rows: number[] = [];
  const each = (fn: (o: number, x: number, y: number, z: number) => void): void => { for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; fn(Math.round(B[i * 4]) * 7, x, y, z); if (B[i * 4 + 2] > 0) fn(Math.round(B[i * 4 + 1]) * 7, x, y, z); } };
  each((o, x, y, z) => { box[o] = Math.min(box[o], x); box[o + 1] = Math.min(box[o + 1], y); box[o + 2] = Math.min(box[o + 2], z); box[o + 3] = Math.min(box[o + 3], -x); box[o + 4] = Math.min(box[o + 4], -y); box[o + 5] = Math.min(box[o + 5], -z); box[o + 6] = 0; });
  each((o, x, y, z) => { const a = x - (box[o] - box[o + 3]) / 2, b = y - (box[o + 1] - box[o + 4]) / 2, c = z - (box[o + 2] - box[o + 5]) / 2; box[o + 6] = Math.max(box[o + 6], a * a + b * b + c * c); });
  for (let o = 0; o < box.length; o += 7) if (box[o] < Infinity) rows.push(o / 7, (box[o] - box[o + 3]) / 2, (box[o + 1] - box[o + 4]) / 2, (box[o + 2] - box[o + 5]) / 2, Math.sqrt(box[o + 6]));
  BALLS.set(g, (out = Float32Array.from(rows))); return out;
}

export class Puppet<N extends string = string> {
  /** Joints by name. */
  readonly j: Record<N, Joint>;
  readonly list: readonly Joint[];
  readonly mesh: Skin;
  /** Drawn into the characters' shadow map. */
  readonly shadow: Skin;
  protected data = new Float32Array(JOINTS_MAX * 12);
  /** Rest pose to world, 12 numbers per joint, as they are right now. Only to look at. */
  get joints(): Float32Array { return this.data; }

  /** `surface`: GLSL as in worldMaterial(), for characters with a special skin. */
  constructor(readonly rig: Rig<N>, geometry: BufferGeometry, o: PuppetOptions = {}) {
    this.list = rig.names.map(() => new Joint());
    this.j = Object.fromEntries(rig.names.map((n, i) => [n, this.list[i]])) as Record<N, Joint>;
    if (!geometry.getAttribute('bone')) throw new Error('Puppet: no part of the geometry has a joint (paint with { joint: rig.id.head })');
    const [mat, depth] = puppetMaterials(this.data, o);
    const b = balls(geometry); this.mesh = new Skin(geometry, mat, this.data, b, o.vert ? null : mat); this.shadow = new Skin(geometry, depth, this.data, b, depth);
    for (const m of [this.mesh, this.shadow]) { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; }
    this.mesh.puppet = this;
    this.place(ZERO, 0, 1);
  }
  get visible(): boolean { return this.mesh.visible; }
  set visible(v: boolean) { this.mesh.visible = this.shadow.visible = v; }

  /** Turn the pose into matrices. Call once per frame after moving joints. */
  place(at: { readonly x: number; readonly y: number; readonly z: number }, yaw: number, scale: number): void { WHERE[0] = at.x; WHERE[1] = at.y; WHERE[2] = at.z; WHERE[3] = yaw; WHERE[4] = scale; matrices(this.rig.parent, this.rig.rest, this.list, this.data); }
  /** The same for an actor, straight from its numbers: a fraction that is handed over as an argument is garbage. */
  stand(at: { readonly x: number; readonly y: number; readonly z: number }, m: { readonly yaw: number; readonly scale: number }): void { WHERE[0] = at.x; WHERE[1] = at.y; WHERE[2] = at.z; WHERE[3] = m.yaw; WHERE[4] = m.scale; matrices(this.rig.parent, this.rig.rest, this.list, this.data); }
  /** Where a point given in the rest pose is now, in the world. Good for things held in a hand. */
  point(joint: N, at: V3, out: Vector3): Vector3 {
    const m = this.data, t = this.rig.id[joint] * 12, x = at[0], y = at[1], z = at[2];
    return out.set(m[t] * x + m[t + 1] * y + m[t + 2] * z + m[t + 3], m[t + 4] * x + m[t + 5] * y + m[t + 6] * z + m[t + 7], m[t + 8] * x + m[t + 9] * y + m[t + 10] * z + m[t + 11]);
  }
  /** Another skin for the same body (makes a shader: only while a scene is being built). */
  reskin(o: PuppetOptions): void { const old = this.mesh.material as RawShaderMaterial, [mat, depth] = puppetMaterials(this.data, o); depth.dispose(); this.mesh.material = mat; this.mesh.plain = o.vert ? null : mat; old.dispose(); }
  /** Geometry may be shared between puppets: pass false to keep it. */
  dispose(geometry = true): void {
    if (geometry) this.mesh.geometry.dispose();
    (this.mesh.material as RawShaderMaterial).dispose(); (this.shadow.material as RawShaderMaterial).dispose();
    this.mesh.removeFromParent(); this.shadow.removeFromParent();
  }
}
/** Where the puppet stands that is being worked out: x, y, z, yaw, scale. */
const WHERE = new Float64Array(5);
function matrices(parent: Int16Array, rest: Float32Array, list: readonly Joint[], data: Float32Array): void {
  const n = list.length, X = WHERE[0], Y = WHERE[1], Z = WHERE[2], yaw = WHERE[3], scale = WHERE[4];
  const cw = Math.cos(yaw) * scale, sw = Math.sin(yaw) * scale;
  for (let i = 0; i < n; i++) {
    const q = list[i], p = parent[i], r = i * 3, o = i * 12;
    const cx = Math.cos(q.rx), sx = Math.sin(q.rx), cy = Math.cos(q.ry), sy = Math.sin(q.ry), cz = Math.cos(q.rz), sz = Math.sin(q.rz);
    // Ry * Rx * Rz * S
    const a = (cy * cz + sy * sx * sz) * q.sx, b = (-cy * sz + sy * sx * cz) * q.sy, c = sy * cx * q.sz;
    const d = cx * sz * q.sx, e = cx * cz * q.sy, f = -sx * q.sz;
    const g = (-sy * cz + cy * sx * sz) * q.sx, h = (sy * sz + cy * sx * cz) * q.sy, k = cy * cx * q.sz;
    let tx = rest[r] + q.x, ty = rest[r + 1] + q.y, tz = rest[r + 2] + q.z;
    if (p >= 0) {
      tx -= rest[p * 3]; ty -= rest[p * 3 + 1]; tz -= rest[p * 3 + 2];
      const P = p * 12;
      for (let row = 0; row < 3; row++) {
        const m0 = W[P + row * 4], m1 = W[P + row * 4 + 1], m2 = W[P + row * 4 + 2], m3 = W[P + row * 4 + 3], w = o + row * 4;
        W[w] = m0 * a + m1 * d + m2 * g; W[w + 1] = m0 * b + m1 * e + m2 * h; W[w + 2] = m0 * c + m1 * f + m2 * k; W[w + 3] = m0 * tx + m1 * ty + m2 * tz + m3;
      }
    } else {
      W[o] = cw * a + sw * g; W[o + 1] = cw * b + sw * h; W[o + 2] = cw * c + sw * k; W[o + 3] = cw * tx + sw * tz + X;
      W[o + 4] = scale * d; W[o + 5] = scale * e; W[o + 6] = scale * f; W[o + 7] = scale * ty + Y;
      W[o + 8] = -sw * a + cw * g; W[o + 9] = -sw * b + cw * h; W[o + 10] = -sw * c + cw * k; W[o + 11] = -sw * tx + cw * tz + Z;
    }
  }
  for (let i = 0; i < n; i++) {
    const o = i * 12, r = i * 3, x = rest[r], y = rest[r + 1], z = rest[r + 2];
    for (let row = 0; row < 3; row++) {
      const w = o + row * 4;
      data[w] = W[w]; data[w + 1] = W[w + 1]; data[w + 2] = W[w + 2]; data[w + 3] = W[w + 3] - W[w] * x - W[w + 1] * y - W[w + 2] * z;
    }
  }
}
const ZERO = { x: 0, y: 0, z: 0 };
