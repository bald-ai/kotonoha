/**
 * III-2: things that are carried about. Three instanced meshes, one draw call each: the boards the signs are screwed on, the parcels, and small
 * printed pictures (stamps on parcels, trade marks on signs). Whoever moves one only touches its own matrix.
 */
import { Euler, InstancedBufferAttribute, Matrix4, Quaternion, Sphere, Vector3, type InstancedMesh, type RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { live, worldMaterial } from '../core/materials';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { circle, Geo, type V3 } from '../kit/geo';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { perStage } from '../kit/shine';
import { CUT_GLSL, type Sheet } from './a3s2.cuts';

const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), p = new Vector3(), v = new Vector3(), sv = new Vector3();
const AT: [number, number, number] = [0, 0, 0], TURN: [number, number, number, number] = [0, 0, 0, 1];
/** Many copies of one model, each with its own place. */
class Many {
  readonly mesh: InstancedMesh; n = 0;
  constructor(ctx: SceneCtx, g: Geo, readonly cap: number, material?: RawShaderMaterial, shadow = true) {
    this.mesh = ctx.instances(g, Array.from({ length: cap }, () => ({ at: [0, -60, 0] as V3 })), { shadow, live: true, ...(material ? { material: live(material, ['instanceMatrix']) } : {}) }); this.mesh.frustumCulled = false; this.mesh.boundingSphere = new Sphere(new Vector3(), 1e4);
    for (const c of ctx.castStill.children) if ((c as InstancedMesh).instanceMatrix === this.mesh.instanceMatrix) { c.frustumCulled = false; (c as InstancedMesh).boundingSphere = this.mesh.boundingSphere; }
  }
  add(): number { if (this.n >= this.cap) throw new Error('a3s2: too many things of one kind'); return this.n++; }
  put(i: number, x: number, y: number, z: number, yaw: number, lean: number, roll: number, sx: number, sy: number, sz: number): void { e.set(-lean, yaw, roll); q.setFromEuler(e); m4.compose(p.set(x, y, z), q, sv.set(Math.max(1e-4, sx), Math.max(1e-4, sy), Math.max(1e-4, sz))); m4.toArray(this.mesh.instanceMatrix.array, i * 16); }
  word(i: number, w: number): void { const a = this.mesh.geometry.getAttribute('iaux') as InstancedBufferAttribute; if (a.getX(i) !== w) { a.setX(i, w); a.needsUpdate = true; } }
}

/** One thing with a front, wherever it is. */
export class Thing {
  readonly pos = new Vector3(); yaw = 0; lean = 0; roll = 0; grow = 1;
  /** Written after every change of place. */ show: () => void = () => { /* set by the maker */ };
  at(x: number, y: number, z: number): this { this.pos.set(x, y, z); return this; }
  /** A point of its front plane in the world. */
  on(x: number, y: number, z: number, out: Vector3): Vector3 { e.set(-this.lean, this.yaw, this.roll); return out.set(x, y, z).multiplyScalar(this.grow).applyQuaternion(q.setFromEuler(e)).add(this.pos); }
}
export interface Parcel extends Thing { word: string; label: boolean; w: number; h: number; d: number }

export class Goods {
  private readonly planks: Many; private readonly boxes: Many; private readonly prints: Many; private readonly cells: InstancedBufferAttribute; private readonly text: InkGlyphs;
  constructor(readonly ctx: SceneCtx, readonly sheet: Sheet) {
    // a board: dark slate in a brass frame, one metre by one; it is stretched to the length of its word
    const b = new Geo(61); b.group(() => { b.box(1, 1, 0.09, { color: Q.goldLeaf, kind: 'metal', bevel: 0.02 }).move(0, -0.5, 0); b.box(0.955, 0.86, 0.03, { color: INK.slate, kind: 'matte' }).move(0, -0.43, 0.04); b.box(1.02, 0.13, 0.17, { color: '#f7f8f4', kind: 'snow', bevel: 0.035 }).move(0, 0.47, 0.0); }, { line: 'bold' });
    this.planks = new Many(ctx, b, 14);
    // a parcel: brown paper, crossed with string, a white label in front
    const a = new Geo(62); a.group(() => { a.box(1, 1, 1, { color: '#c99c6a', kind: 'paper', bevel: 0.03 }).move(0, -0.5, 0); const s = { color: Q.bengara, kind: 'cloth' as const, line: 'thin' as const }; a.box(0.035, 1.015, 1.015, s).move(-0.37, -0.5075, 0); a.box(1.015, 0.045, 1.015, s).move(0, 0.27, 0); for (const k of [-1, 1]) a.tube(circle(0.075, 8).map(([x, y]) => [-0.37 + k * 0.075 + x, 0.53 + y * 0.55, 0.1] as V3), 0.016, { closed: true, sides: 4, ...s }); a.box(0.80, 0.68, 0.02, { color: '#fbf7ee', kind: 'paper', line: 'thin' }).move(0.05, -0.43, 0.5); }, { line: 'bold' });
    this.boxes = new Many(ctx, a, 12, ctx.own(perStage(worldMaterial({ inst: true, head: '//LABEL', frag: 'if (vCol.b > .85) { C = mix(C, shine(vec3(.93, .90, .82), N, W), .85); tone *= .5; }' }), '//LABEL', '', '')));
    const d = new Geo(63), k = d.begin({ kind: 'paper', color: '#fbf7ee', line: 'thin' }); d.q(d.v(-0.5, -0.5, 0, 0, 1), d.v(0.5, -0.5, 0, 1, 1), d.v(0.5, 0.5, 0, 1, 0), d.v(-0.5, 0.5, 0, 0, 0)); d.end(k);
    const m = perStage(worldMaterial({ inst: true, head: '//PRINT', uniforms: { tCut: { value: sheet.tex } }, vert: 'vP = iPrint;', frag: 'if (vP.y > .5 && length(vUv - .5) > .5) discard; { float s = cutAt(vP.x, (vUv - .5) * (vP.y > .5 ? 1.42 : 1.02) + .5, dep * uMpp / vP.z); vec3 c = vP.y > .5 ? vec3(.62, .20, .13) : vec3(.13, .12, .16); C = mix(C, shine(vec3(.93, .90, .82), N, W), vP.y > .5 ? .55 : .85); C = mix(C, c, s * .94); tone = mix(tone * .5, .90, s); }' }), '//PRINT', 'in vec4 iPrint; out vec4 vP;', `in vec4 vP; uniform sampler2D tCut;${CUT_GLSL}`);
    this.prints = new Many(ctx, d, 26, ctx.own(m), false); this.cells = new InstancedBufferAttribute(new Float32Array(26 * 4), 4); this.prints.mesh.geometry.setAttribute('iPrint', this.cells);
    this.text = ink.signs(ctx, 18);
  }
  /** A sign board for n lamps of this size. `mark` = a trade mark at its left end. */
  board(n: number, size: number, word: number, mark?: string): Thing & { width: number } {
    const t = Object.assign(new Thing(), { width: 0 }), i = this.planks.add(), m = mark ? this.print(mark, true, word) : -1, lead = mark ? size * 0.92 : 0; t.width = n * size * 1.04 + lead + 0.2; this.planks.word(i, word);
    t.show = () => { this.planks.put(i, t.pos.x, t.pos.y, t.pos.z, t.yaw, t.lean, t.roll, t.width * t.grow, size * 1.24 * t.grow, t.grow); if (m >= 0) { t.on(-t.width / 2 + 0.1 + size * 0.44, 0, 0.09, v); this.place(m, v, t, size * 0.70); } }; return t;
  }
  /** A printed picture. disc = enamel, else paper. */
  private print(id: string, disc: boolean, word: number): number { const i = this.prints.add(); this.cells.setXYZW(i, this.sheet.cell(id), disc ? 1 : 0, 0.3, 0); this.cells.needsUpdate = true; this.prints.word(i, word); return i; }
  private place(i: number, at: Vector3, t: Thing, size: number): void { if (this.cells.getZ(i) !== size) { this.cells.setZ(i, size); this.cells.needsUpdate = true; } this.prints.put(i, at.x, at.y, at.z, t.yaw, t.lean, t.roll, size * t.grow, size * t.grow, 1); }
  /** A parcel with a stamp, and a word above it when it has a label. */
  parcel(word: string, stamp: string, label: boolean, o: { w: number; h: number; d: number }): Parcel {
    const t: Parcel = Object.assign(new Thing(), { word, label, ...o }), i = this.boxes.add(), s = this.print(stamp, false, 63), cs = label ? [...word] : [], S = Math.min(0.165, (o.w * 0.76) / Math.max(3, cs.length)), first = cs.map((c) => this.text.add(c, { position: [0, -50, 0], size: S, style: 'ink', wet: 0 })), size = label ? o.h * 0.38 : o.h * 0.64; this.boxes.word(i, 63);
    t.show = () => {
      const f = o.d / 2 + 0.018; t.on(0, o.h / 2, 0, v); this.boxes.put(i, v.x, v.y, v.z, t.yaw, t.lean, t.roll, o.w * t.grow, o.h * t.grow, o.d * t.grow); t.on(o.w * 0.05, label ? o.h * 0.285 : o.h * 0.41, f, v); this.place(s, v, t, size);
      if (!first.length) return; e.set(-t.lean, t.yaw, t.roll); q.setFromEuler(e); TURN[0] = q.x; TURN[1] = q.y; TURN[2] = q.z; TURN[3] = q.w; for (let k = 0; k < first.length; k++) { t.on(o.w * 0.05 + (k - (first.length - 1) / 2) * S * 1.02, o.h * 0.61, f + 0.004, v); AT[0] = v.x; AT[1] = v.y; AT[2] = v.z; this.text.place(first[k], AT, TURN, S * t.grow); this.text.setOpacity(first[k], t.grow > 0.05 ? 1 : 0); }
    }; return t;
  }
}
