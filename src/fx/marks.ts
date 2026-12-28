/**
 * Marks: flat brush marks on the finished print: splashes and drips of ink, impact lines, rings on water, sparkles, notes, swirls, footprints and
 * the red ground of a seal. One draw call for all of them, none when there are none. They hide behind things and share the grain of the sheet.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, live, U } from '../core/materials';
import { rgb, type Col } from '../kit/geo';

export const MARK = { blot: 0, streak: 1, ring: 2, drop: 3, glint: 4, note: 5, swirl: 6, seal: 7, boot: 8, paw: 9, arc: 10, dot: 11, smoke: 12, crack: 13, halo: 14 } as const;
export type MarkShape = keyof typeof MARK;

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 mA; in vec4 mB; in vec4 mC; in vec4 mD; in vec4 mE;   // A start, birth · B speed, life · C size, stretch, turn, pull down · D colour, strength · E shape, seed, how it lies (0 faces you, 1 on the ground, 2 along its flight), size at birth
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec3 uFwd;
out vec2 vP; flat out vec4 vI; out vec4 vC; out float vDep; flat out float vAge;
void main() {
  float t = uTime - mA.w, k = t / mB.w; gl_Position = vec4(2., 2., 2., 1.); vP = vec2(0.); vI = mE; vC = vec4(0.); vDep = 0.; vAge = 0.;
  if (t < 0. || k >= 1.) return;
  vec3 c = mA.xyz + mB.xyz * t; c.y -= .5 * mC.w * t * t;
  float s = mC.x * mix(mE.w, 1., 1. - exp(-t * (mB.w < .5 ? 16. : 9.))), a = mC.z; vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), T = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  if (mE.z > .5 && mE.z < 1.5) { R = vec3(1., 0., 0.); T = vec3(0., 0., -1.); }
  if (mE.z > 1.5) { vec3 v = mB.xyz - vec3(0., mC.w * t, 0.); a = atan(-dot(v, R), dot(v, T)); }
  vec2 q = position.xy * vec2(1., mC.y) * s; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vec3 p = c + R * q.x + T * q.y; vec4 v = viewMatrix * vec4(p, 1.);
  vP = position.xy; vC = vec4(mD.rgb, mD.a * smoothstep(1., mE.x > 7.5 && mE.x < 9.5 ? .6 : .55, k) * min(1., t * 40.)); vDep = -v.z - (mE.z > .5 && mE.z < 1.5 ? .02 : .25); vAge = k;
  gl_Position = projectionMatrix * v;
}`;
const FRAG = /* glsl */ `
precision highp float;
in vec2 vP; flat in vec4 vI; in vec4 vC; in float vDep; flat in float vAge; layout(location = 0) out vec4 o;
uniform sampler2D uNoise; uniform sampler2D uPaperT;` + FX_HIDE + /* glsl */ `
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
void main() {
  if (hiddenAt(vDep)) discard;
  int s = int(vI.x + .5); vec2 p = vP; float g = vI.y, r = length(p);
  if (s == 14) { float q = (r - .80) / mix(.17, .09, vAge), h = exp(-q * q) * vC.a * (1. - vAge); if (h < .006 || r > 1.) discard; o = vec4(vC.rgb * h, h * .55); return; }      // a ring of light: soft, nothing of a brush in it, and it brightens what lies under it
  float a = atan(p.x, p.y), px = max(fwidth(p.x), fwidth(p.y)) * .8 + .004, d = -1., dry = 0.;
  vec4 n = texture(uNoise, p * .21 + g * 3.7), b = texture(uPaperT, vec2(p.y * .13 + g, p.x * .5 + g * 5.));
  if (s == 0) {                                                                    // a blot: round, with short arms, and a few drops thrown out of it
    float w = .46 + .10 * sin(a * 5. + g * 31.) * sin(a * 3. - g * 17.) + .16 * pow(max(0., sin(a * 4. + g * 53.)), 7.) + (n.r - .5) * .16; d = w - r;
    for (int i = 0; i < 6; i++) { float f = float(i), h = fract(sin(f * 12.9 + g * 78.2) * 437.5), q = f * 1.05 + h * .9 + g * 6.; vec2 c = vec2(sin(q), cos(q)) * (.62 + .28 * h); d = max(d, .035 + .07 * fract(h * 7.) - length(p - c)); }
  } else if (s == 1) { float t = p.y * .5 + .5, w = .19 * smoothstep(0., .22, t) * pow(1. - t, .6) + .012 * smoothstep(1., .9, t); d = w - abs(p.x + .06 * sin(t * 4. + g * 9.)); dry = .35; }
  else if (s == 2) { float w = .055 + .045 * sin(a * 2. + g * 20.) + .03 * n.r; d = w * (1. - vAge * .7) - abs(r - .86 - (n.g - .5) * .08); dry = .5; }
  else if (s == 3) { float y = p.y; d = (y < 0. ? .42 * sqrt(max(0., 1. - pow(y / .62, 2.))) : .42 * pow(max(0., 1. - y), 1.6)) - abs(p.x); }
  else if (s == 4) { vec2 q = abs(p); d = max(.13 * pow(max(0., 1. - q.y), 2.2) - q.x, .13 * pow(max(0., 1. - q.x * 1.25), 2.2) - q.y); }
  else if (s == 5) { vec2 q = p - vec2(-.22, -.58); float h = .24 - length(vec2(q.x * .82 + q.y * .30, q.y * 1.25 - q.x * .30)), st = .05 - seg(p, vec2(-.02, -.55), vec2(.02, .72)); vec2 f = p - vec2(.02, .72); float fl = (.12 * (1. - f.x * 1.1)) - abs(f.y + .85 * f.x * (1. + .4 * f.x) - .02); fl = min(fl, min(f.x + .02, .62 - f.x)); d = max(h, max(st, fl)); }
  else if (s == 6) { float th = a + g * 6.28, q = r * 2.6 - th / 6.2832, l = abs(fract(q) - .5) * 2. / 2.6; d = min(.07 * (1.2 - r) + .02 - l * .5, min(.96 - r, r - .06)); d = min(.10 * (1.05 - r * .6) - l * .42, .94 - r); }
  else if (s == 7) { vec2 q = abs(p) - .74; float e = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .12; d = -e + (n.g - .5) * .07 + (b.r - .5) * .05; }
  else if (s == 8) { float t = .40 - length(vec2(p.x * 1.05, (p.y - .34) * .72)), h = .30 - length(vec2(p.x * 1.02, (p.y + .60) * .86)); d = max(t, h) + (n.r - .5) * .10; }
  else if (s == 9) { d = .30 - length(p - vec2(0., -.28)) * 1.02; for (int i = 0; i < 4; i++) { float f = float(i) - 1.5; d = max(d, .15 - length(p - vec2(f * .36, .30 - f * f * .11))); } }
  else if (s == 10) { float w = .12 * smoothstep(0., .5, 1.35 - abs(a)); d = w - abs(r - .72); if (abs(a) > 1.35) d = -1.; dry = .35; }
  else if (s == 11) { d = .78 - r + (n.r - .5) * .25; }
  else if (s == 12) { float q = p.y * .5 + .5; d = .13 * smoothstep(0., .2, q) * (1. - q * .75) - abs(p.x - .30 * sin(q * 7.5 - vAge * 6. + g * 6.) * q); dry = .3; }
  else { vec2 q = p; float w = .11 * pow(max(0., 1. - r), .7) + .012; float k = 3.; float e = a + (n.g - .5) * 1.6; float z = abs(fract(e / 6.2832 * 5. + g) - .5) * 2.; d = min(w - z * r * 1.1, .96 - r); }
  float cov = smoothstep(-px, px, d); if (cov <= .003) discard;
  float bristle = mix(1., smoothstep(.30, .62, b.a + (1. - abs(p.y)) * .25), dry), tooth = .82 + .36 * (b.r - .5) + .25 * (n.r - .5), pool = .80 + .20 * smoothstep(.12, .0, d);
  float al = vC.a * cov * bristle * min(1., tooth) * pool; if (al < .004) discard; o = vec4(vC.rgb * al, al);
}`;

export interface MarkStyle {
  color?: Col; /** 0..1 */ alpha?: number; size?: number; stretch?: number; turn?: number; life?: number; pull?: number;
  /** 'eye' faces the viewer, 'ground' lies flat, 'flight' points where it flies. */
  lie?: 'eye' | 'ground' | 'flight';
  /** Size at birth as a share. */ from?: number;
}

export class Marks {
  readonly mesh: Mesh;
  private readonly at: InstancedBufferAttribute[];
  private next = 0; private keep = 0; private high = 0; private until = -1;
  /** The first `keep` places are a ring of their own (footprints), so that a splash never wipes them out. */
  constructor(readonly n: number, readonly kept: number) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = ['mA', 'mB', 'mC', 'mD', 'mE'].map((x) => { const a = new InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(x, a); return a; }); this.at[0].array.fill(-99); this.at[1].array.fill(0.001);
    g.instanceCount = 0; g.dispose = () => { /* lives as long as the game */ };
    this.mesh = new Mesh(g, live(fxMaterial(VERT, FRAG, { uTime: U.uTime, uFwd: U.uFwd, uNoise: U.uNoise, uPaperT: U.uPaperT, tB: U.tB, uUse: U.uUse, uOut: U.uOut }), ['mA', 'mB', 'mC', 'mD', 'mE'], 200)); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false; this.mesh.name = 'fx marks'; this.mesh.userData.fx = true; this.next = kept;
  }
  add(shape: MarkShape, x: number, y: number, z: number, vx: number, vy: number, vz: number, o: MarkStyle, seed: number, delay = 0, keep = false): void {
    let i: number; if (keep) { i = this.keep; this.keep = (i + 1) % this.kept; } else { i = this.next; this.next = i + 1 >= this.n ? this.kept : i + 1; }
    const t = U.uTime.value + delay, L = o.life ?? 0.8, [A, B, C, D, E] = this.at, c = rgb(o.color ?? '#1b191d');
    A.setXYZW(i, x, y, z, t); B.setXYZW(i, vx, vy, vz, L); C.setXYZW(i, o.size ?? 0.2, o.stretch ?? 1, o.turn ?? 0, o.pull ?? 0); D.setXYZW(i, c[0], c[1], c[2], o.alpha ?? 0.9); E.setXYZW(i, MARK[shape], seed, o.lie === 'ground' ? 1 : o.lie === 'flight' ? 2 : 0, o.from ?? 0.3);
    this.high = Math.max(this.high, i + 1); (this.mesh.geometry as InstancedBufferGeometry).instanceCount = this.high; this.until = Math.max(this.until, t + L); this.mesh.visible = true;
  }
  update(): void { if (this.mesh.visible && U.uTime.value > this.until) { this.mesh.visible = false; this.high = this.keep = 0; this.next = this.kept; } }
  clear(): void { this.at[0].array.fill(-99); this.until = -1; this.mesh.visible = false; this.high = this.keep = 0; this.next = this.kept; }
}
