/**
 * Cast: the little things a joke needs (a hat, two legs, a bucket). All props of one joke are ONE mesh with up to 24 joints, drawn by the same
 * shader as everybody else in the world, so they get the same line, the same washes and the same paper. A joint is just a matrix; what is not
 * placed in a frame is not there.
 *
 * Space: x to the right of the picture, y up, z towards the viewer; the origin is the foot of the thing; models are built around their own pivot.
 */
import { Group, Mesh, type BufferGeometry, type RawShaderMaterial } from 'three';
import { JOINTS_MAX, puppetMaterials, U, worldMaterial } from '../core/materials';
import { CH_ALWAYS, Geo, type Brush, type Part } from '../kit/geo';

/** Draws one prop around its pivot, 1 unit = the size of the joke. */
export type Prop = (g: Geo) => Part | void;
export interface PropUse { p: Prop; /** does not move with the soft body (a bucket in the air) */ free?: boolean; /** always in front of the thing (a face, a moustache) */ front?: boolean }

const VERT = /* glsl */ `
  { float q = floor(bone.w + .5); if (mod(q, 2.) < .5 && uStill < .5 && uSoft[0].w > 0.) wp = soft(wp); if (q > 1.5) { vec3 e = wp - uEye; wp = uEye + e * (1. - uPull / max(length(e), 1.)); } }`;

/** Belongs to the whole game: a scene that ends must not take it along. (Out here: written inside bakeProps() it would keep the builder with all its arrays in memory, twice the size of the shape itself.) */
const stays = (): void => {};

/** One geometry for a list of props; prop i hangs on joint i. */
export function bakeProps(list: readonly (Prop | PropUse)[], seed = 1): BufferGeometry {
  if (list.length > JOINTS_MAX) throw new Error(`a joke can have at most ${JOINTS_MAX} props`);
  const g = new Geo(seed); g.paint({ word: CH_ALWAYS, line: 'bold' }); g.boned = true;
  list.forEach((u, i) => {
    const use: PropUse = typeof u === 'function' ? { p: u } : u, v0 = g.nv;
    g.group(() => { use.p(g); }, { joint: i } as Brush);
    const f = (use.free ? 1 : 0) + (use.front ? 2 : 0); for (let v = v0; v < g.nv; v++) { g.bon[v * 4] = g.bon[v * 4 + 1] = i; g.bon[v * 4 + 2] = 0; g.bon[v * 4 + 3] = f; }
  });
  const geo = g.bake({ noBounds: true });
  geo.dispose = stays;
  return geo;
}

const M = 12; // rows of 4
export class Cast {
  readonly data = new Float32Array(JOINTS_MAX * M);
  readonly group = new Group();
  readonly shadows = new Group();
  readonly mat: RawShaderMaterial;
  readonly depth: RawShaderMaterial;
  /** Metres by which front props are pulled towards the eye. */
  readonly pull = { value: 0 };
  /** 1 = nothing here moves with the soft body for the moment (two eyes that stay when the rest is gone). */
  readonly still = { value: 0 };
  private readonly stack = Array.from({ length: 6 }, () => new Float32Array(M));
  private top = 0;
  private qx = 1; private qy = 1; private qz = 1;

  constructor(readonly name: string) {
    this.mat = worldMaterial({ defines: { PUPPET: 1, JOINTS: JOINTS_MAX, OWN_SOFT: 1 }, head: 'uniform float uPull; uniform float uStill;', vert: VERT, uniforms: { uJ: { value: this.data }, uPull: this.pull, uStill: this.still } });
    this.mat.name = `fx ${name}`; this.depth = puppetMaterials(this.data)[1];
    for (const g of [this.group, this.shadows]) { g.visible = false; g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false; }
  }
  /** A mesh for one joke; hidden until it plays. */
  mesh(geo: BufferGeometry, shadow = true): Mesh {
    const m = new Mesh(geo, this.mat); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.visible = false; m.userData.fx = true; this.group.add(m);
    if (shadow) { const s = new Mesh(geo, this.depth); s.frustumCulled = false; s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; s.visible = false; this.shadows.add(s); m.userData.shadow = s; }
    return m;
  }
  /** Start of a frame: nobody is on stage. (rx, rz) = the picture's right on the ground. */
  begin(x: number, y: number, z: number, rx: number, rz: number): void {
    this.data.fill(0); this.top = 0; const m = this.stack[0];
    m[0] = rx; m[1] = 0; m[2] = -rz; m[3] = x; m[4] = 0; m[5] = 1; m[6] = 0; m[7] = y; m[8] = rz; m[9] = 0; m[10] = rx; m[11] = z;
  }
  private mul(o: Float32Array, k: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx: number, ry: number, rz: number): void {
    const p = this.stack[this.top], cx = Math.cos(rx), nx = Math.sin(rx), cy = Math.cos(ry), ny = Math.sin(ry), cz = Math.cos(rz), nz = Math.sin(rz);
    // Ry * Rx * Rz * S, like a Puppet
    const a = (cy * cz + ny * nx * nz) * sx, b = (-cy * nz + ny * nx * cz) * sy, c = ny * cx * sz, d = cx * nz * sx, e = cx * cz * sy, f = -nx * sz, g = (-ny * cz + cy * nx * nz) * sx, h = (ny * nz + cy * nx * cz) * sy, i = cy * cx * sz;
    for (let r = 0; r < 12; r += 4) { const p0 = p[r], p1 = p[r + 1], p2 = p[r + 2]; o[k + r] = p0 * a + p1 * d + p2 * g; o[k + r + 1] = p0 * b + p1 * e + p2 * h; o[k + r + 2] = p0 * c + p1 * f + p2 * i; o[k + r + 3] = p0 * x + p1 * y + p2 * z + p[r + 3]; }
  }
  /** What follows is placed inside this frame, until pop(). */
  push(x: number, y: number, z: number, s = 1, rz = 0, ry = 0, rx = 0): void { const o = this.stack[this.top + 1]; this.mul(o, 0, x, y, z, s * this.qx, s * this.qy, s * this.qz, rx, ry, rz); this.qx = this.qy = this.qz = 1; this.top++; }
  pop(): void { this.top--; }
  /** Stretch for the next put() or push() only. */
  size(x: number, y = 1, z = 1): this { this.qx = x; this.qy = y; this.qz = z; return this; }
  /** Prop i stands here in this frame. s <= 0 leaves it out. */
  put(i: number, x: number, y: number, z: number, s = 1, rz = 0, ry = 0, rx = 0): void {
    if (s > 1e-4) this.mul(this.data, i * M, x, y, z, s * this.qx, s * this.qy, s * this.qz, rx, ry, rz); this.qx = this.qy = this.qz = 1;
  }
  /** Where a point of prop i is, in the world, before the soft body moves it. */
  point(i: number, x: number, y: number, z: number, out: { x: number; y: number; z: number }): void { const m = this.data, o = i * M; out.x = m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3]; out.y = m[o + 4] * x + m[o + 5] * y + m[o + 6] * z + m[o + 7]; out.z = m[o + 8] * x + m[o + 9] * y + m[o + 10] * z + m[o + 11]; }
}
void U;
