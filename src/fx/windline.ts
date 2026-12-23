/**
 * The wind, written with a nearly dry brush: a line that runs from one place to another, swells, curls once on its way and leaves two hairs behind.
 * One draw call for all winds of the game, none while there is none; everything moves on the graphics card. fx.wind(from, to) is the way in.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, live, U } from '../core/materials';
import { rgb, type Col, type V3 } from '../kit/geo';

const SEG = 96, WINDS = 8, HAIRS = 3;
const VERT = /* glsl */ `
precision highp float;
in vec2 position;                       // along 0..1, side -1..1
in vec4 wA; in vec4 wB; in vec4 wC; in vec4 wD; in vec4 wE;             // from, start · to, seconds · bend, width in metres · colour, strength · hair, seed, curl, where the curl sits
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec3 uEye, uFwd;
out vec2 vP; out float vA, vDep; flat out vec3 vC; flat out float vG;
vec3 path(float s) {
  vec3 m = (wA.xyz + wB.xyz) * .5 + wC.xyz, p = mix(mix(wA.xyz, m, s), mix(m, wB.xyz, s), s); float e = smoothstep(0., .22, s) * smoothstep(1., .78, s), h = wE.x;
  vec3 side = normalize(cross(uFwd, vec3(0., 1., 0.)) + vec3(1e-5)); float dir = dot(wB.xyz - wA.xyz, side) < 0. ? -1. : 1.;
  float L = max(distance(wA.xyz, wB.xyz), .1), many = clamp(floor(L / 7. + .5), 1., 3.), at = s * many, i = min(floor(at), many - 1.), f = at - i;      // a long way has two or three curls
  float r = wE.z * (h == 0. ? 1. : .72 + .16 * h) * (many < 1.5 ? 1. : .8 + .6 * fract(wE.y * 7. + i * .37)), win = clamp(2.6 * r / L, .05, .24) * many, c = clamp((f - wE.w - .12 * (fract(wE.y * 5. + i * .61) - .5)) / win, 0., 1.); c = c * c * (3. - 2. * c);
  p += (side * dir * sin(c * 6.2832) * .92 + vec3(0., 1. - cos(c * 6.2832), 0.)) * r * step(h, 1.5) * e;
  float sway = min(.07 + max(L - 4., 0.) * .012, .24), q = 7. + max(L - 4., 0.) * .5; p += vec3(0., sin(s * q + wE.y * 40.) * sway * e + (h - 1.) * step(.5, h) * .11 * e + sin(s * 13. + h * 2. + wE.y * 9.) * .025 * h * e, 0.);
  return p;
}
void main() {
  float d = wB.w, t = (uTime - wA.w - wE.x * .07 * d) / d; gl_Position = vec4(2., 2., 2., 1.); vP = vec2(0.); vA = vDep = 0.; vC = wD.rgb; vG = wE.y + wE.x * .31;
  if (t <= 0. || t >= 1.) return;
  float len = wE.x < .5 ? .52 : .34, k = mix(t, 1. - (1. - t) * (1. - t), .6), head = k * (1. + len), s = mix(max(0., head - len), min(1., head), position.x);
  vec3 p = path(s), q = path(min(1., s + .01)) - path(max(0., s - .01)), v = normalize(p - uEye), n = normalize(cross(q + vec3(1e-5), v));
  float w = wC.w * (wE.x < .5 ? 1. : .42) * pow(sin(3.1416 * clamp(position.x * .94 + .03, 0., 1.)), .8) * (.72 + .28 * sin(position.x * 9. + wE.y * 30.));
  p += n * position.y * w * .5; vec4 e = viewMatrix * vec4(p, 1.); vP = vec2(position.x, position.y); vA = wD.a * smoothstep(0., .08, t) * smoothstep(1., .72, t) * (wE.x < .5 ? 1. : .62); vDep = -e.z - .15;
  gl_Position = projectionMatrix * e;
}`;
const FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in float vA, vDep; flat in vec3 vC; flat in float vG; layout(location = 0) out vec4 o; uniform sampler2D uPaperT;` + FX_HIDE + /* glsl */ `
void main() {
  if (hiddenAt(vDep)) discard; vec4 b = texture(uPaperT, vec2(vP.x * .55 + vG, vP.y * .10 + vG * 7.)); float edge = smoothstep(1., .72, abs(vP.y)), dry = smoothstep(.34, .60, b.a + (1. - abs(vP.x * 2. - 1.)) * .22), a = vA * edge * mix(.55, 1., dry) * (.86 + .3 * (b.r - .5));
  if (a < .01) discard; o = vec4(vC * a, a);
}`;

export interface WindOpts { seconds?: number; /** How far the middle is lifted out of the straight line, metres. */ bend?: V3; /** Thickness in metres. Default 0.05. */ width?: number; delay?: number; color?: Col; alpha?: number; /** Leaves that travel with it. Default 2. */ leaves?: number; quiet?: boolean }

export class WindBrush {
  readonly mesh: Mesh;
  private readonly at: InstancedBufferAttribute[];
  private next = 0; private until = -1;
  constructor() {
    const g = new InstancedBufferGeometry(), p = new Float32Array((SEG + 1) * 4), idx: number[] = []; for (let i = 0; i <= SEG; i++) { p.set([i / SEG, -1, i / SEG, 1], i * 4); if (i < SEG) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    g.setAttribute('position', new BufferAttribute(p, 2)); g.setIndex(idx); this.at = ['wA', 'wB', 'wC', 'wD', 'wE'].map((x) => { const a = new InstancedBufferAttribute(new Float32Array(WINDS * HAIRS * 4), 4); g.setAttribute(x, a); return a; }); this.at[0].array.fill(-99); this.at[1].array.fill(0.001); g.instanceCount = WINDS * HAIRS; g.dispose = () => { /* lives as long as the game */ };
    this.mesh = new Mesh(g, live(fxMaterial(VERT, FRAG, { uTime: U.uTime, uEye: U.uEye, uFwd: U.uFwd, uPaperT: U.uPaperT, tB: U.tB, uUse: U.uUse, uOut: U.uOut }), ['wA', 'wB', 'wC', 'wD', 'wE'], 200)); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false; this.mesh.name = 'fx wind'; this.mesh.userData.fx = true;
  }
  /** Starts one; returns how it bends, so that leaves can ride on it. */
  add(from: V3, to: V3, o: WindOpts, seed: number, color: Col): V3 {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), d = o.seconds ?? 1.1, t = U.uTime.value + (o.delay ?? 0), up: V3 = o.bend ?? [0, 0.35 + L * 0.11, 0], c = rgb(o.color ?? color), w = this.next++ % WINDS, [A, B, C, D, E] = this.at;
    for (let h = 0; h < HAIRS; h++) { const i = w * HAIRS + h; A.setXYZW(i, from[0], from[1], from[2], t); B.setXYZW(i, to[0], to[1], to[2], d); C.setXYZW(i, up[0], up[1], up[2], o.width ?? 0.05); D.setXYZW(i, c[0], c[1], c[2], o.alpha ?? 0.85); E.setXYZW(i, h, seed, Math.min(0.5, L * 0.10), 0.36 + 0.14 * seed); }
    this.until = Math.max(this.until, t + d * (1 + 0.07 * HAIRS)); this.mesh.visible = true; return up;
  }
  update(): void { if (this.mesh.visible && U.uTime.value > this.until) this.mesh.visible = false; }
  clear(): void { this.at[0].array.fill(-99); this.until = -1; this.mesh.visible = false; }
}
