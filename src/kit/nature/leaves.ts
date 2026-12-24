/**
 * Leaves — thousands of small flat things that face the viewer: maple leaves, blossoms, willow slips, dabs of paint. One draw call.
 *
 *   const l = new Leaves();
 *   l.add([x, y, z], 0.12, { shape: 'maple', color: '#cf4c28', normal: [0, 1, 0], word: W.tree });
 *   l.mesh(ctx);
 *
 * They are real surfaces: lit, shadowed, revealed, snowed on and fogged by the world shader like everything else (their shapes are cut
 * out by formula, so they cost no extra texture read). They receive shadows but don't cast them: let the crown underneath do that.
 * `new Leaves('ink')` draws into the see-through layer instead and is meant for bursts of pine needles.
 */
import { Box3, BufferAttribute, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, type IUniform } from 'three';
import { clamp, rgb, TAU, type Col, type V3 } from '../geo';
import { SOFT, WORLD_FRAG, WORLD_VERT } from '../../core/look';
import { paintMaterial, U } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { KIND } from '../geo';
import { AIR_GLSL, REVEAL_GLSL, view } from './shared';

/** Cut-out shapes. */
export const SHAPE = { dab: 0, maple: 1, slip: 2, blade: 3, blossom: 4, ginkgo: 5, oval: 6, plum: 7, needles: 8, /** feathery head of pampas grass */ plume: 9, /** one hill of rice: five blades from a point */ hill: 10, /** the same, bowed under ripe ears */ ears: 11 } as const;
export type Shape = keyof typeof SHAPE;

export interface LeafOpts {
  shape?: Shape;
  color?: Col;
  /** 1 = open, 0 = deep in the crown (darker, and darker grey before it is named). */
  shade?: number;
  /** Turn in the picture plane, radians. */
  rot?: number;
  /** Squash along its own width, 0..1: how much it is seen from the side. */
  thin?: number;
  /** Which way it catches the light. */
  normal?: V3;
  sway?: number;
  word?: number;
  /** Outline id: give all leaves of a crown the crown's id and no lines are drawn between them. */
  id?: number;
  /** Not there until its word is named: then it opens as the flood passes, with a little pop. A bare tree bursts into leaf by itself. */
  grow?: boolean;
}
const N = 16; // bytes of small attributes per leaf

export class Leaves {
  n = 0;
  private pos = new Float32Array(1024);
  private a = new Uint8Array(256 * N);
  constructor(readonly layer: 'solid' | 'ink' = 'solid') {}
  get tris(): number { return this.n * (this.layer === 'ink' ? 3 : 2); }

  add(p: V3, size: number, o: LeafOpts = {}): this {
    const i = this.n++;
    if (this.n * 4 > this.pos.length) { const b = new Float32Array(this.pos.length * 2); b.set(this.pos); this.pos = b; const c = new Uint8Array(this.a.length * 2); c.set(this.a); this.a = c; }
    const q = i * 4, k = i * N, c = rgb(o.color ?? '#8a9a5a'), n = o.normal ?? [0, 0.6, 0.8], nl = Math.hypot(n[0], n[1], n[2]) || 1, a = this.a;
    this.pos[q] = p[0]; this.pos[q + 1] = p[1]; this.pos[q + 2] = p[2]; this.pos[q + 3] = size;
    a[k] = c[0] * 255; a[k + 1] = c[1] * 255; a[k + 2] = c[2] * 255; a[k + 3] = clamp(o.shade ?? 1, 0, 1) * 255;
    a[k + 4] = o.word ?? 0; /* line rank 0: thin */ a[k + 5] = clamp(o.sway ?? 0.3, 0, 1) * 255; a[k + 6] = KIND.foliage; a[k + 7] = o.id ?? 0;
    a[k + 8] = (n[0] / nl) * 127 + 128; a[k + 9] = (n[1] / nl) * 127 + 128; a[k + 10] = (n[2] / nl) * 127 + 128; a[k + 11] = SHAPE[o.shape ?? 'dab'];
    a[k + 12] = ((((o.rot ?? 0) / TAU) % 1) + 1) % 1 * 255; a[k + 13] = clamp(1 - (o.thin ?? 0), 0.12, 1) * 255; a[k + 14] = (i * 97) & 255; a[k + 15] = o.grow ? 255 : 0;
    return this;
  }
  /** Forget the leaves from `from` on whose place satisfies the test. */
  drop(from: number, test: (x: number, z: number) => boolean): void {
    let k = from; for (let i = from; i < this.n; i++) { if (test(this.pos[i * 4], this.pos[i * 4 + 2])) continue; if (k !== i) { this.pos.copyWithin(k * 4, i * 4, i * 4 + 4); this.a.copyWithin(k * N, i * N, i * N + N); } k++; }
    this.n = k;
  }
  /** Turn, scale and move everything from leaf `from` on (used by Nature.stand). */
  place(from: number, at: V3, yaw: number, s: number): void {
    const c = Math.cos(yaw), n = Math.sin(yaw), p = this.pos, a = this.a;
    for (let i = from; i < this.n; i++) {
      const q = i * 4, k = i * N, x = p[q] * s, z = p[q + 2] * s, u = a[k + 8] - 128, w = a[k + 10] - 128;
      p[q] = x * c + z * n + at[0]; p[q + 1] = p[q + 1] * s + at[1]; p[q + 2] = z * c - x * n + at[2]; p[q + 3] *= s;
      a[k + 8] = u * c + w * n + 128; a[k + 10] = w * c - u * n + 128;
    }
  }
  bake(): InstancedBufferGeometry {
    const g = new InstancedBufferGeometry(), n = this.n, ink = this.layer === 'ink';
    // Needle bursts are half discs: a five-cornered card saves a third of the empty pixels.
    g.setAttribute('position', new BufferAttribute(new Float32Array(ink ? [-0.98, -0.12, 0, 0.98, -0.12, 0, 0.86, 0.62, 0, 0, 1, 0, -0.86, 0.62, 0] : [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex(ink ? [0, 1, 2, 0, 2, 4, 2, 3, 4] : [0, 1, 2, 0, 2, 3]);
    const part = (o: number) => { const r = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = this.a[i * N + o + j]; return r; };
    g.setAttribute('iPos', new InstancedBufferAttribute(this.pos.slice(0, n * 4), 4));
    g.setAttribute('color', new InstancedBufferAttribute(part(0), 4, true)); g.setAttribute('aux', new InstancedBufferAttribute(part(4), 4)); g.setAttribute('iNor', new InstancedBufferAttribute(part(8), 4)); g.setAttribute('iRot', new InstancedBufferAttribute(part(12), 4, true));
    g.instanceCount = n;
    const b = new Box3(), v = new Vector3(); for (let i = 0; i < n; i++) b.expandByPoint(v.set(this.pos[i * 4], this.pos[i * 4 + 1], this.pos[i * 4 + 2]));
    g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new Sphere());
    return g;
  }
  mesh(ctx: SceneCtx): Mesh | null {
    if (!this.n) return null;
    view(ctx);
    const g = this.bake();
    if (this.layer === 'solid') return ctx.add(g, { material: leafMaterial(), shadow: false });
    const m = new Mesh(g, needleMaterial());
    m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
    ctx.paint.add(m);
    return m;
  }
}

/** float leafShape(vec2 p, int shape, float seed): > 0 inside. p = -1..1, +y towards the tip. */
const SHAPES = /* glsl */ `
float leafShape(vec2 p, int s, float seed) {
  float r = length(p), a = atan(p.x, p.y);
  if (s == 0) return .80 + .13 * sin(a * 3. + seed * 40.) + .07 * sin(a * 5. - seed * 23.) - r;
  if (s == 1) { p.y += .10; r = length(p); a = atan(p.x, p.y); float k = a / .88, i = floor(k + .5), d = abs(k - i) * 2.; float L = i == 0. ? 1. : abs(i) < 1.5 ? .92 : abs(i) < 2.5 ? .66 : .34; float R = mix(.24, L, pow(max(1. - d * 1.02, 0.), 1.35)); return max(R - r, .05 - max(abs(p.x), max(p.y, -p.y - .95))); }
  if (s == 2) return .20 * (1. - p.y * p.y) - abs(p.x + .05 * sin(p.y * 2.));
  if (s == 3) { float t = p.y * .5 + .5; return .21 * pow(max(1. - t, 0.), .8) * smoothstep(0., .16, t) - abs(p.x); }
  if (s == 4) { float c = abs(cos(a * 2.5)); return mix(.42, .94, pow(c, .55)) - .20 * smoothstep(.965, 1., c) - r; }
  if (s == 5) { p.y += .7; r = length(p); a = abs(atan(p.x, p.y)); return min(1.45 - .10 * sin(a * 9.) - .34 * smoothstep(.16, .0, a) - r, (1.02 - a) * r); }
  if (s == 6) return .52 * sqrt(max(1. - p.y * p.y, 0.)) * (1. - .22 * p.y) - abs(p.x);
  if (s == 7) { float c = abs(cos(a * 2.5)); return mix(.50, .90, pow(c, .42)) - r; }
  if (s >= 10) { float t = p.y * .5 + .5, best = -1.; for (int i = -2; i <= 2; i++) { float f = float(i), h = .92 - .10 * abs(f) + .10 * sin(seed * 40. + f * 3.), u = t / h, x = (f * .19 + .05 * sin(seed * 30. + f)) * pow(max(u, 0.), 1.5) * 2., w = .085 * (1. - u) + .018; if (s == 11) { x += .34 * pow(max(u, 0.), 3.); w += .085 * smoothstep(.55, .72, u) * smoothstep(1.02, .9, u); } best = max(best, u > 1. ? -1. : w - abs(p.x - x)); } return best; }
  if (s == 9) { float t = p.y * .5 + .5, w = .40 * pow(max(sin(3.1416 * pow(t, .72)), 0.), .7); return w * (.58 + .42 * abs(sin(t * 31. + abs(p.x) * 11. + seed * 9.))) - abs(p.x + .10 * sin(t * 4. + seed * 6.)); }
  return .9 - r;
}`;

const VERT_HEAD = /* glsl */ `
in vec4 iPos, iNor, iRot;
out vec2 vLf; flat out vec2 vLs;
vec3 leafSway(vec3 p, float sw) { float along = dot(p.xz, uWind.xz), gust = .5 + .5 * sin(uWind.w * 1.1 - along * .35 + sin(uWind.w * .37 + p.x * .11) * 2.), lean = uWind.y * (.35 + .65 * gust), fl = sin(uTime * 5.3 + dot(p, vec3(2.1, 1.3, 1.7))) * .35 + sin(uTime * 2.1 + dot(p, vec3(.9, .4, 1.1))) * .65; return vec3(uWind.x, 0., uWind.z) * sw * (lean * .55 + fl * .10 * (.3 + uWind.y)) + vec3(0., sw * fl * .05 * (.3 + uWind.y) - sw * lean * .10, 0.); }`;
/** Replaces what the world shader worked out for a plain vertex: centre of the leaf, wind, then a card in the picture plane. */
const VERT_BODY = /* glsl */ `
  { mat4 M = modelMatrix; float open = 1. - M[0][3], gr = 1.; M[0][3] = 0.; vec3 at = (M * vec4(iPos.xyz, 1.)).xyz, c = at + leafSway(at, sw) + room(at, sw);
    if (iRot.w > .5) { gr = clamp((vRev.w - distance(at, vRev.xyz) - iRot.z * 1.3) / 1.5, 0., 1.); if (vRevX.x < 0.) gr = 1. - gr; gr -= 1.; gr = 1. + gr * gr * (2.7 * gr + 1.7); }
    float ra = iRot.x * 6.2832 + sw * (.25 + uWind.y) * .55 * sin(uTime * 2.3 + iPos.x * 3. + iPos.y * 2.), cs = cos(ra), sn = sin(ra);
    //#LEAF
    vec2 q = position.xy * vec2(iRot.y, 1.) * iPos.w * gr * open * length(M[1].xyz); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
    vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), T = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    wp = c + R * q.x + T * q.y; n = normalize(iNor.xyz - 128.); vLf = position.xy; vLs = vec2(iNor.w, iRot.z); }`;
const FRAG_HEAD = /* glsl */ `in vec2 vLf; flat in vec2 vLs;\n${SHAPES}`;
const FRAG_BODY = /* glsl */ `
  { int s = int(vLs.x + .5); if (leafShape(vLf, s, vLs.y) < 0.) discard;
    base *= .92 + .16 * fract(vLs.y * 7.3);
    if (s == 4 || s == 7) base = mix(base, vec3(.80, .30, .32), smoothstep(.34, .10, length(vLf)) * .55); }`;

let solid: RawShaderMaterial | null = null, ink: RawShaderMaterial | null = null;
/**
 * World surface, cut to a leaf. Built on the look's own shader, so it follows every change made there.
 * With `o` you get one of your own: `leaf` is GLSL that may change c (centre of the leaf, world) and gr (size, 1 = as authored); iPos, iNor and iRot.z (random 0..1) are there.
 * `surface` may change the colour C. `head` declares your uniforms, for both stages.
 */
export interface LeafHooks { head?: string; leaf: string; surface?: string; uniforms: Record<string, IUniform> }
export function leafMaterial(o?: LeafHooks): RawShaderMaterial {
  if (!o) return (solid ??= make());
  return make(o);
}
function make(o?: LeafHooks): RawShaderMaterial {
  return (new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...U, ...o?.uniforms }, side: DoubleSide,
    vertexShader: WORLD_VERT.replace('//#HEAD', () => (o?.head ?? '') + VERT_HEAD).replace('//#VERT', () => VERT_BODY.replace('//#LEAF', () => o?.leaf ?? '')),
    fragmentShader: WORLD_FRAG.replace('//#HEAD', () => (o?.head ?? '') + FRAG_HEAD).replace('//#SURFACE', () => FRAG_BODY + (o?.surface ?? '')).replace('//#FRAG', 'line *= .10; dep *= .996;'),
  }));
}

const INK_VERT = /* glsl */ `
precision highp float; precision highp int;
in vec3 position; in vec4 iPos, color, aux, iNor, iRot;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uTime, uLook; uniform vec4 uWind, uAir, uFog, uNight; uniform vec3 uEye, uFwd, uInk;
${REVEAL_GLSL}
${AIR_GLSL}
${SOFT}
out vec2 vP; out vec4 vC; flat out vec2 vS;
void main() {
  float sw = aux.y / 255.; mat4 M = modelMatrix; float open = 1. - M[0][3]; M[0][3] = 0.; vec3 c = (M * vec4(iPos.xyz, 1.)).xyz; c += sway(c, sw) + room(c, sw); if (uSoft[0].w > 0. && uSoft[1].w < .5) c = soft(c); if (uTouch[0].w > 0.) c = felt(c); float d = dot(c - uEye, uFwd);
  float ra = iRot.x * 6.2832 + sw * .4 * sin(uTime * 2.1 + iPos.x * 3. + iPos.y * 2.), cs = cos(ra), sn = sin(ra);
  vec4 v = viewMatrix * vec4(c, 1.); vec2 q = position.xy * vec2(iRot.y, 1.) * iPos.w * open * length(M[1].xyz); v.xy += vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
  float white = uNight.y * smoothstep(.3, .9, (iNor.y - 128.) / 127.) * .8;
  vP = position.xy; vS = vec2(iRot.z, iNor.w); vC = vec4(mix(mix(uInk, color.rgb, 0.72), vec3(.93, .95, .98), white), color.a * (1. - air(c, d)));
  gl_Position = projectionMatrix * vec4(v.xyz * .994, 1.);
}`;
const INK_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in vec4 vC; flat in vec2 vS; layout(location = 0) out vec4 o;
void main() {
  // A burst of needles: every needle is one slice of the half disc, longest in the middle.
  float r = length(vP), a = atan(vP.x, vP.y + .10), n = vS.y > 8.5 ? 5. : 11., k = a * n / 3.0 + .5, i = floor(k), f = abs(k - i - .5) * 3.0 / n;
  float h = fract(sin(i * 12.9 + vS.x * 78.2) * 437.5), L = (.68 + .32 * h) * (1. - .16 * a * a);
  float w = mix(.034, .010, r / L), dst = f * r, px = fwidth(dst) + .004, al = smoothstep(w + px, w - px * .3, dst) * smoothstep(L, L - .10, r) * smoothstep(1.62, 1.5, abs(a));
  al *= vC.a * (.70 + .5 * h); if (al < .02) discard;
  o = vec4(vC.rgb * al, al);
}`;
export const needleMaterial = (): RawShaderMaterial => (ink ??= paintMaterial(INK_VERT, INK_FRAG, { uTime: U.uTime, uLook: U.uLook, uWind: U.uWind, uAir: U.uAir, uFog: U.uFog, uNight: U.uNight, uEye: U.uEye, uFwd: U.uFwd, uInk: U.uInk, uRev: U.uRev, uRevX: U.uRevX, uSoft: U.uSoft, uHer: U.uHer, uTouch: U.uTouch }));
