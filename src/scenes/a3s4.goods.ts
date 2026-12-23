/**
 * III-4: everything one can carry on a tray, and the presents. Four instanced meshes (cups, food, gifts, odds and ends): every instance
 * shows one of the models of its mesh and folds the others away in the vertex shader. A thing that moves only touches its own matrix.
 */
import { InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { ease } from '../core/ease';
import { circle, curve, Geo, TAU, type V3 } from '../kit/geo';

export const KINDS = ['coffee', 'cocoa', 'soup', 'cake', 'toast', 'ice', 'tray', 'box', 'box2', 'box3', 'ball', 'whistle', 'wick', 'plank', 'stone', 'orange', 'scarflet', 'envelope'] as const;
export type Good = (typeof KINDS)[number];
const m4 = new Matrix4(), q = new Quaternion(), sv = new Vector3(), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), qx = new Quaternion();

const SETS: readonly (readonly Good[])[] = [['coffee', 'cocoa', 'soup'], ['cake', 'toast', 'ice', 'orange'], ['box', 'box2', 'box3', 'ball', 'whistle', 'wick', 'scarflet'], ['tray', 'plank', 'stone', 'envelope']];
const setOf = (k: Good): number => SETS.findIndex((s) => s.includes(k));
/** Every model stands on y = 0, about its natural size; cups are 0.34 high at scale 1 (large). */
function models(only: readonly Good[]): Geo {
  const g = new Geo(120), R = (r: number, y: number, n = 14): V3[] => circle(r, n).map((p) => [p[0], y, p[1]] as V3);
  const kind = (k: Good, fn: () => void): void => { if (!only.includes(k)) return; const p = g.group(fn, { line: 'normal' }), i = KINDS.indexOf(k); for (let v = p.v0; v < p.v1; v++) g.uvs[v * 2] = i; };
  kind('coffee', () => { g.lathe([[0.2, 0], [0.23, 0.012], [0.24, 0.03], [0.1, 0.02]], { sides: 12, color: '#f4eee2' }); g.lathe([[0.08, 0.02], [0.13, 0.05], [0.155, 0.16], [0.16, 0.32], [0.148, 0.32], [0.14, 0.27], [0, 0.27]], { sides: 13, color: '#f7f2e8' }); g.lathe([[0.143, 0.283], [0, 0.284]], { sides: 12, color: '#3a2016' }); g.tube(curve([[0.15, 0.25, 0], [0.24, 0.24, 0], [0.24, 0.13, 0], [0.145, 0.11, 0]], 8), 0.018, { sides: 6, color: '#f7f2e8' }); g.lathe([[0.158, 0.2], [0.162, 0.2], [0.162, 0.225], [0.159, 0.225]], { sides: 13, color: '#33538a' }); });
  kind('cocoa', () => { g.lathe([[0, 0], [0.15, 0], [0.158, 0.02], [0.158, 0.3], [0.146, 0.3], [0.14, 0.26], [0, 0.26]], { sides: 13, color: '#cf5a38' }); g.lathe([[0.143, 0.272], [0, 0.274]], { sides: 16, color: '#7a4326' }); for (const [x, z, s] of [[0.04, 0.03, 1], [-0.05, 0.0, 0.9], [0.0, -0.06, 0.8]] as const) g.box(0.07 * s, 0.05 * s, 0.07 * s, { color: '#fffaf0', bevel: 0.015 }).rotY(x * 20).move(x, 0.27, z); g.tube(curve([[0.15, 0.24, 0], [0.25, 0.23, 0], [0.25, 0.08, 0], [0.15, 0.07, 0]], 8), 0.024, { sides: 6, color: '#cf5a38' }); });
  kind('soup', () => { g.lathe([[0, 0], [0.09, 0], [0.09, 0.03], [0.17, 0.09], [0.225, 0.2], [0.232, 0.26], [0.218, 0.26], [0.2, 0.2], [0, 0.2]], { sides: 14, color: '#33538a' }); g.lathe([[0.206, 0.216], [0, 0.218]], { sides: 18, color: '#e8a84a' }); for (const [x, z] of [[0.08, 0.05], [-0.07, 0.08], [0.0, -0.09], [-0.1, -0.05]] as const) g.sphere(0.018, { seg: 6, color: '#4f9d5e' }).scale(1, 0.4, 1).move(x, 0.222, z); g.rod([0.12, 0.2, 0], [0.3, 0.36, -0.03], 0.013, { color: '#c9d2da', kind: 'metal' }); });
  kind('cake', () => { g.lathe([[0, 0], [0.2, 0], [0.21, 0.015], [0, 0.02]], { sides: 16, color: '#f4eee2' }); const w: V3[] = [[0, 0.02, 0.15], [-0.11, 0.02, -0.12], [0.11, 0.02, -0.12]]; for (const [y, h, c] of [[0.02, 0.055, '#f3d9a4'], [0.075, 0.02, '#f0f0ea'], [0.095, 0.05, '#f3d9a4'], [0.145, 0.028, '#fffaf0']] as const) g.extrude(w.map((p) => [p[0], p[2]] as const), h, { color: c }).move(0, y, 0); g.sphere(0.036, { seg: 9, color: '#d23b2f' }).scale(1, 1.15, 1).move(0, 0.205, -0.03); g.rod([-0.03, 0.17, 0.2], [-0.05, 0.02, 0.24], 0.008, { color: '#c9d2da', kind: 'metal' }); });
  kind('toast', () => { const o: [number, number][] = [[-0.1, -0.11], [0.1, -0.11], [0.1, 0.05], [0.13, 0.08], [0.11, 0.13], [0.04, 0.15], [-0.04, 0.15], [-0.11, 0.13], [-0.13, 0.08], [-0.1, 0.05]]; g.extrude(o, 0.035, { color: '#a8672f', bevel: 0.01 }).move(0, 0.05, 0); g.extrude(o.map((p) => [p[0] * 0.84, p[1] * 0.84] as const), 0.01, { color: '#eab765' }).move(0, 0.08, 0); g.box(0.07, 0.022, 0.06, { color: '#fbe38a', bevel: 0.006 }).rotY(0.3).move(0, 0.088, 0.01); g.lathe([[0.15, 0], [0.19, 0.012], [0.2, 0.03], [0.1, 0.015]], { sides: 16, color: '#dfe6ea' }).move(0, 0.02, 0); });
  kind('ice', () => { g.extrude([[-0.075, -0.13], [0.075, -0.13], [0.085, 0.08], [0.06, 0.13], [0, 0.15], [-0.06, 0.13], [-0.085, 0.08]], 0.07, { color: '#e98a94', bevel: 0.02 }).rotX(-Math.PI / 2).move(0, 0.2, 0.035); g.box(0.15, 0.085, 0.074, { color: '#fff6e6', bevel: 0.015 }).move(0, 0.07, 0); g.box(0.028, 0.13, 0.018, { color: '#d9b57a', kind: 'wood', bevel: 0.005 }).move(0, -0.03, 0); });
  kind('tray', () => { g.box(1.02, 0.03, 0.62, { color: '#6b4030', kind: 'wood', bevel: 0.012, line: 'bold' }); for (const s of [-1, 1]) { g.box(1.04, 0.06, 0.03, { color: '#8a5c3c', kind: 'wood', bevel: 0.008 }).move(0, 0.01, s * 0.31); g.box(0.03, 0.06, 0.62, { color: '#8a5c3c', kind: 'wood', bevel: 0.008 }).move(s * 0.51, 0.01, 0); } });
  const box = (k: Good, c: string, r: string, w: number, h: number, d: number): void => kind(k, () => { g.box(w, h, d, { color: c, kind: 'paper', bevel: 0.018, line: 'bold' }); g.box(w + 0.03, h * 0.24, d + 0.03, { color: c, kind: 'paper', bevel: 0.012 }).move(0, h * 0.8, 0); g.box(0.07, h * 1.06, d + 0.045, { color: r, kind: 'cloth' }).move(0, 0, 0); g.box(w + 0.045, h * 1.055, 0.07, { color: r, kind: 'cloth' }); for (const s of [-1, 1]) g.sphere(0.07, { seg: 9, color: r, kind: 'cloth' }).scale(1.25, 0.55, 0.62).rotZ(s * 0.5).move(s * 0.075, h * 1.1, 0); g.sphere(0.03, { seg: 7, color: r }).move(0, h * 1.09, 0); });
  box('box', '#3d5c8a', '#f0c35a', 0.42, 0.32, 0.38); box('box2', '#4f9d7e', '#f4e7cb', 0.36, 0.4, 0.36); box('box3', '#b5746a', '#fff6e6', 0.27, 0.22, 0.27);
  kind('ball', () => { g.sphere(0.14, { seg: 14, color: '#cf5a38', line: 'bold' }).move(0, 0.14, 0); g.lathe([[0.136, 0.11], [0.143, 0.11], [0.143, 0.17], [0.136, 0.17]], { sides: 16, color: '#f4e7cb' }); });
  kind('whistle', () => { g.group(() => { g.cyl(0.05, 0.05, 0.09, { sides: 14 }).rotZ(Math.PI / 2).move(0.045, 0.05, 0); g.box(0.06, 0.035, 0.12, { bevel: 0.008 }).move(0, 0.062, 0.08); }, { color: '#e3b653', kind: 'metal' }); });
  kind('wick', () => { g.lathe([[0, 0], [0.07, 0], [0.075, 0.03], [0.05, 0.05], [0, 0.05]], { sides: 14, color: '#d59a44', kind: 'metal' }); g.tube(curve([[0, 0.04, 0], [0.01, 0.1, 0], [-0.01, 0.17, 0.01], [0.012, 0.21, 0]], 8), 0.018, { sides: 6, color: '#fff6e6' }); });
  kind('plank', () => { g.box(1, 0.3, 0.05, { color: '#4a3530', kind: 'wood', bevel: 0.015, line: 'normal' }).move(0, -0.15, -0.05); });
  kind('stone', () => { g.box(0.42, 0.56, 0.12, { color: '#4a4d52', kind: 'stone', bevel: 0.035, line: 'use' }).jitter(0.006).move(0, -0.28, -0.07); });
  kind('orange', () => { g.sphere(0.085, { seg: 12, color: '#f08a2c' }).scale(1, 0.88, 1).move(0, 0.075, 0); g.sphere(0.012, { seg: 5, color: '#4f7a4e' }).move(0, 0.15, 0); });
  kind('scarflet', () => { // once round the neck, and two ends that hang down in front
    g.tube([...R(0.058, 0.0, 14)], 0.024, { closed: true, sides: 7, color: '#d3141a', kind: 'cloth' });
    for (const [x, len, a] of [[0.030, 0.135, -0.16], [-0.010, 0.100, 0.20]] as const) { g.box(0.046, len, 0.016, { color: '#d3141a', kind: 'cloth', bevel: 0.005 }).move(0, -len, 0).rotZ(a).rotX(-0.10).move(x, 0.004, 0.078); g.box(0.047, 0.022, 0.018, { color: '#f6efe2', kind: 'cloth', line: 'thin' }).move(0, -len + 0.016, 0).rotZ(a).rotX(-0.10).move(x, 0.004, 0.078); }
  });
  kind('envelope', () => { g.box(0.19, 0.268, 0.012, { color: '#f7efdc', kind: 'paper', line: 'bold' }).move(0, -0.134, 0); });
  return g;
}

export class Item {
  readonly pos = new Vector3(); yaw = 0; lean = 0; size = 1; grow = 1; kind: Good = 'coffee'; word = 63; bright = 1; squash = 1;
  constructor(private readonly own: Goods, readonly set: number, readonly index: number) {}
  at(x: number, y: number, z: number): this { this.pos.set(x, y, z); return this; }
  touch(): this { this.own.write(this); return this; }
  hide(): this { this.grow = 0; return this.touch(); }
  show(): this { this.grow = 1; return this.touch(); }
  get visible(): boolean { return this.grow > 0; }
  async hop(to: V3, seconds = 0.5, up = 0.5, o: { size?: number; yaw?: number; lean?: number } = {}): Promise<void> {
    const a = this.pos.clone(), b = new Vector3(...to), s0 = this.size, s1 = o.size ?? s0, y0 = this.yaw, y1 = o.yaw ?? y0, l0 = this.lean, l1 = o.lean ?? l0;
    await this.own.ctx.tween(seconds, (k) => { this.pos.lerpVectors(a, b, k); this.pos.y += Math.sin(k * Math.PI) * up; this.size = s0 + (s1 - s0) * k; this.yaw = y0 + (y1 - y0) * k; this.lean = l0 + (l1 - l0) * k; this.squash = k > 0.85 ? 1 - Math.sin(((k - 0.85) / 0.15) * Math.PI) * 0.12 : 1; this.touch(); }, ease.inOut);
    this.squash = 1; this.touch();
  }
}
interface Part4 { mesh: InstancedMesh; iaux: InstancedBufferAttribute; which: InstancedBufferAttribute; list: Item[]; spare: Item[]; cap: number }
export class Goods {
  private readonly parts: Part4[];
  constructor(readonly ctx: SceneCtx, caps: readonly number[] = [40, 26, 12, 14]) {
    const o = { inst: true, vert: 'if (abs(uv.x - iWhich) > .4) { wp = vec3(0., -90., 0.); }', head: '//GOODS' }, tag = 'in float iWhich;';
    const m = worldMaterial(o); m.vertexShader = m.vertexShader.replace('//GOODS', () => tag); m.fragmentShader = m.fragmentShader.replace('//GOODS', ''); ctx.own(m);
    this.parts = SETS.map((only, n) => {
      const cap = caps[n], mesh = ctx.instances(models(only), Array.from({ length: cap }, () => ({ at: [0, -80, 0] as V3 })), { material: m, shadow: false });
      mesh.frustumCulled = false; mesh.boundingSphere = new Sphere(new Vector3(), 1e4); mesh.count = 0; mesh.visible = false;
      const which = new InstancedBufferAttribute(new Float32Array(cap), 1); mesh.geometry.setAttribute('iWhich', which);
      return { mesh, which, iaux: mesh.geometry.getAttribute('iaux') as InstancedBufferAttribute, list: [], spare: [], cap };
    });
  }
  add(kind: Good, at: V3, o: { size?: number; yaw?: number; lean?: number; word?: number; hidden?: boolean } = {}): Item {
    const n = setOf(kind), p = this.parts[n]; let i = p.spare.pop();
    if (!i) { if (p.list.length >= p.cap) throw new Error(`Goods: more than ${p.cap} things like ${kind}`); i = new Item(this, n, p.list.length); p.list.push(i); p.mesh.count = p.list.length; p.mesh.visible = true; }
    i.kind = kind; i.pos.set(...at); i.size = o.size ?? 1; i.yaw = o.yaw ?? 0; i.lean = o.lean ?? 0; i.word = o.word ?? 63; i.grow = o.hidden ? 0 : 1; i.squash = 1; return i.touch();
  }
  free(i: Item): void { i.hide(); const p = this.parts[i.set]; if (!p.spare.includes(i)) p.spare.push(i); }
  write(i: Item): void {
    const p = this.parts[i.set], k = i.index, s = Math.max(1e-4, i.size * i.grow); q.setFromAxisAngle(Y, i.yaw); if (i.lean) q.multiply(qx.setFromAxisAngle(X, -i.lean));
    m4.compose(i.pos, q, sv.set(s, s * i.squash, s)); m4.toArray(p.mesh.instanceMatrix.array, k * 16); p.mesh.instanceMatrix.needsUpdate = true;
    p.which.setX(k, KINDS.indexOf(i.kind)); p.which.needsUpdate = true;
    if (p.iaux.getX(k) !== i.word) { p.iaux.setX(k, i.word); p.iaux.needsUpdate = true; }
  }
}
void TAU;
