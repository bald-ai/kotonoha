/**
 * III-3: the machine itself, as the scene sees it: what is written on it, where its sockets are, what its eye throws light on. It knows nothing about the story.
 * Everything written sits on a joint and goes along with it.
 */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Quaternion, Vector3, Vector4 } from 'three';
import { BROW, Karel, MARKS, SOCKETS, STENCIL, type Socket } from '../chars/karel';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { V3 } from '../kit/geo';
import type { Shed } from './a3s3.shed';

type Joint = 'chest' | 'head' | 'armB' | 'footR';
type Batch = 'row' | 'chest' | 'head' | 'armB' | 'footR';
interface Mark { g: InkGlyphs; i: number }
const m4 = new Matrix4(), q = new Quaternion(), a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3(), O3: V3 = [0, 0, 0], X3: V3 = [1, 0, 0], Y3: V3 = [0, 1, 0], Z3: V3 = [0, 0, 1];
export const GOLD: V3 = [0.96, 0.79, 0.42], CREAM: V3 = [0.95, 0.90, 0.78];

export class Machine {
  /** What is written on things that stand still (or nearly). */ readonly marks: InkGlyphs;
  /** Everything on one part of the body is one mesh, and only its matrix changes: nothing is sent to the card. `row` = 手 目 口, which can breathe. */
  private readonly on: Record<Batch, InkGlyphs>;
  private readonly list: Mark[] = [];
  /** Index of the glyphs that change: forehead (below and above), 名 and the letters of its name, the stencil, the worn heart mark. */
  readonly id = { legs: 0, eye: 0, na: 0, name: [] as number[], stencil: [] as number[], heart: 0, foot: 0 };
  /** Live places, for things that follow them: the upper half of the forehead, the four sockets, mouth, eye, middle of the badge. */
  readonly at = { brow: new Vector3(), browUp: new Vector3(), 手: new Vector3(), 目: new Vector3(), 口: new Vector3(), 心: new Vector3(), mouth: new Vector3(), eye: new Vector3(), badge: new Vector3(), hand: new Vector3(), foot: new Vector3() };
  /** How it is turned: a sign laid on its chest has this rotation. */ readonly chest = new Quaternion();
  private readonly beam: Mesh; private readonly ray = { a: { value: new Vector4() }, d: { value: new Vector4(1, 0, 0, 16) } };
  private readonly dir = new Vector3(1, 0, 0);
  /** She holds something that fits: the three gold marks breathe, 0..1. */ breath = 0;
  constructor(readonly ctx: SceneCtx, readonly k: Karel, readonly shed: Shed) {
    this.marks = ink.signs(ctx, 12); const batch = (k: number): InkGlyphs => { const g = ink.signs(ctx, k); g.mesh.frustumCulled = false; return g; }; this.on = { row: batch(3), chest: batch(5), head: batch(2), armB: batch(4), footR: batch(1) };
    const add = (batch: Batch, char: string, at: V3, yaw: number, tilt: number, size: number, color: V3, opacity = 1, way: 'front' | 'side' | 'sole' = 'front'): number => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), out = way === 'front' ? 0.052 : 0, N: V3 = way === 'side' ? [-1, 0, 0] : way === 'sole' ? [0, -1, 0] : [sy * ct, st, cy * ct];
      const X: V3 = way === 'side' ? [0, -1, 0] : way === 'sole' ? [1, 0, 0] : [cy, 0, -sy], Y: V3 = way === 'side' ? [0, 0, 1] : way === 'sole' ? [0, 0, 1] : [-sy * st, ct, -cy * st];
      q.setFromRotationMatrix(m4.makeBasis(a.set(...X), b.set(...Y), n.crossVectors(a, b))); const g = this.on[batch], i = g.add(char, { position: [at[0] + N[0] * out, at[1] + N[1] * out, at[2] + N[2] * out], rotation: [q.x, q.y, q.z, q.w], size, style: 'paint', color, wet: 0, opacity });
      if (batch === 'row' && char === '目') { this.flat.copy(q); this.mid.set(...at); } this.list.push({ g, i }); return this.list.length - 1;
    };
    for (const s of ['手', '目', '口'] as const) { const m = MARKS[s]; add('row', s, m.at, m.yaw, m.tilt, 0.40, GOLD); }
    { const m = MARKS.心; this.id.heart = add('chest', '心', m.at, m.yaw, m.tilt, 0.33, GOLD, 0.26); }
    { const m = MARKS.名, cy = Math.cos(m.yaw), sy = Math.sin(m.yaw), at = (x: number, y: number): V3 => [m.at[0] + x * cy, m.at[1] + y, m.at[2] - x * sy]; this.id.na = add('chest', '名', at(-0.155, 0.0), m.yaw, m.tilt, 0.17, [0.20, 0.14, 0.10], 0); this.id.name = [...'カレル'].map((ch, i) => add('chest', ch, at(-0.015 + i * 0.105, -0.005), m.yaw, m.tilt, 0.115, [0.20, 0.14, 0.10], 0)); }
    this.id.stencil = [...'ロボット'].map((ch, i) => add('armB', ch, [STENCIL.x, STENCIL.y0 - i * STENCIL.step, STENCIL.z], 0, 0, 0.36, CREAM, 0, 'side'));
    this.id.legs = add('head', '儿', [BROW[0], BROW[1] - 0.11, BROW[2]], 0, 0.10, 0.27, GOLD, 0); this.id.eye = add('head', '見', [BROW[0], BROW[1], BROW[2]], 0, 0.10, 0.44, GOLD, 0);
    this.id.foot = add('footR', '足', [-0.58, -0.055, 0.22], 0, 0, 0.42, GOLD, 0, 'sole');
    // the light of its eye: a soft wedge with the snow that falls through it
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.beam = ctx.mesh(new Mesh(g, ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRayA; uniform vec4 uRayD; uniform vec3 uEye; out vec2 vP; out float vDep;
void main() { vec3 p = uRayA.xyz + uRayD.xyz * (position.x * uRayD.w), s = normalize(cross(uRayD.xyz, uEye - uRayA.xyz)); p += s * position.y * (.34 + position.x * uRayD.w * .20); vP = position.xy; vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z - .8; gl_Position = projectionMatrix * e; if (uRayA.w < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
      `precision highp float;${FX_HIDE}` + /* glsl */ `in vec2 vP; in float vDep; uniform vec4 uRayA; uniform vec4 uRayD; uniform float uTime; layout(location = 0) out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  if (hiddenAt(vDep)) discard; float l = vP.x * uRayD.w, e = abs(vP.y), a = smoothstep(1., .45, e) * exp(-l * .085) * smoothstep(1., .72, vP.x) * (.78 + .22 * smoothstep(.9, 0., e)), w = .34 + l * .20; if (a < .003) discard;
  vec2 q = vec2(l, vP.y * w) * 2.6 + vec2(uTime * -.10, uTime * .9), c = floor(q), f = fract(q) - .5; float h = h2(c); vec2 k = f - (vec2(h2(c + 3.1), h2(c + 9.7)) - .5) * .6; float s = smoothstep(.15, .04, length(k)) * step(.72, h);
  vec3 C = vec3(1., .88, .60) * a * .52 + vec3(1.) * s * a * .8; C *= uRayA.w; o = vec4(C, a * uRayA.w * .16); }`, { uRayA: this.ray.a, uRayD: this.ray.d, uEye: U.uEye, uTime: U.uTime, ...ctx.app.pipe.fxUniforms }))), 'fx');
    this.beam.frustumCulled = false;
  }
  /** Where a point of the standing model is now. */
  point(joint: 'chest' | 'head' | 'armB' | 'hand' | 'jaw' | 'footR' | 'footL' | 'legL' | 'hips' | 'armA' | 'armS', at: V3, out: Vector3): Vector3 { return this.k.body.point(joint, at, out); }
  show(i: number, k: number): void { const m = this.list[i]; m.g.setOpacity(m.i, k); }
  char(i: number, c: string): void { const m = this.list[i]; m.g.setChar(m.i, c); }
  private readonly flat = new Quaternion(); private readonly mid = new Vector3();
  /** A batch of writing goes where its joint goes. s = a little bigger around the middle of the row. */
  private follow(joint: Joint, g: InkGlyphs, s = 1): void {
    const o = this.point(joint, O3, a), x = this.point(joint, X3, b).sub(o), y = this.point(joint, Y3, c).sub(o), z = this.point(joint, Z3, n).sub(o), M = this.mid, k = 1 - s, w = g.mesh.matrixWorld;
    w.set(x.x * s, y.x * s, z.x * s, o.x + k * (x.x * M.x + y.x * M.y + z.x * M.z), x.y * s, y.y * s, z.y * s, o.y + k * (x.y * M.x + y.y * M.y + z.y * M.z), x.z * s, y.z * s, z.z * s, o.z + k * (x.z * M.x + y.z * M.y + z.z * M.z), 0, 0, 0, 1); g.mesh.matrix.copy(w);
  }
  /** Every frame, after it has moved. */
  update(): void {
    const { k, at, on } = this; this.follow('chest', on.chest); this.chest.setFromRotationMatrix(m4.extractRotation(on.chest.mesh.matrixWorld)).multiply(this.flat); this.follow('head', on.head); this.follow('armB', on.armB); this.follow('footR', on.footR);
    this.follow('chest', on.row, 1 + this.breath * (0.09 + 0.07 * Math.sin(this.ctx.time * 3.6)));
    for (let i = 0; i < 4; i++) this.point('chest', SOCKETS[FOUR[i]].at, at[FOUR[i]]);
    this.point('head', BROW, at.brow); this.point('head', UP, at.browUp); this.point('jaw', MOUTH, at.mouth); k.eyeAt(at.eye); this.point('chest', MARKS.名.at, at.badge); this.point('hand', HAND, at.hand); this.point('footR', SOLE, at.foot);
    // where it looks
    this.point('head', LOOK, this.dir).sub(at.eye).normalize(); const p = Math.max(0, (k.beam - 0.45) / 0.55); this.shed.beam(at.eye, this.dir, p); this.ray.a.value.set(at.eye.x, at.eye.y, at.eye.z, p); this.ray.d.value.set(this.dir.x, this.dir.y, this.dir.z, 15);
  }
}
const FOUR = ['手', '目', '口', '心'] as const;
const UP: V3 = [0, BROW[1] + 0.13, BROW[2] + 0.02], MOUTH: V3 = [0, 6.0, 1.35], HAND: V3 = [1.42, -1.1, 0.05], LOOK: V3 = [0, 6.92, 1.95], SOLE: V3 = [-0.58, -0.08, 0.22];
export type { Socket };
