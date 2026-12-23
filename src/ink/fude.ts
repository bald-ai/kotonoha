// The brush in the player's hand, and the flecks of gold leaf that celebrate a finished character.
// Both are drawn from a few uniforms: no geometry is uploaded while they move.
import {
  AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  RawShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor,
} from 'three';
import type { IUniform } from 'three';
import { NOISE } from './glsl.ts';
import { hash } from './shape.ts';

const overlay = {
  glslVersion: GLSL3, side: DoubleSide, transparent: true, depthTest: false, depthWrite: false,
  blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
} as const;

const FUDE_VERT = /* glsl */ `
precision highp float;
in vec2 at;                 // x: along, 0 tip .. 1 end; y: -1 / 1 across
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uTip;          // where it touches (x, y), how far it is lifted 0..1, how hard it presses 0..1
uniform vec4 uLean;         // direction of the handle on screen times its length, drag of the tip
uniform vec4 uLook;         // opacity, shadow 0/1, how much ink is in it
out vec2 vAt; out float vW;
const float HAIR = 0.150;
vec2 axis(float v) {
  vec2 tip = uTip.xy + uLean.zw, root = uTip.xy + uLean.xy * HAIR, belly = uTip.xy + uLean.xy * 0.035 - uLean.zw * 0.25;
  if (v < HAIR) { float t = v / HAIR, s = 1.0 - t; return s * s * tip + 2.0 * s * t * belly + t * t * root; }
  return uTip.xy + uLean.xy * v;
}
void main() {
  float v = at.x;
  vec2 p = axis(v), d = normalize(axis(min(1.0, v + 0.004)) - axis(max(0.0, v - 0.004)));
  float hair = v / HAIR;
  float w = hair < 1.0 ? mix(0.0405 * (1.0 + 0.20 * uTip.w), 0.0265, smoothstep(0.45, 1.0, hair)) * pow(clamp(hair * 1.75, 0.0, 1.0), 0.72)
                       : v < 0.205 ? 0.0262 : mix(0.0218, 0.0185, (v - 0.205) / 0.795);
  if (v > 0.985) w *= sqrt(max(0.0, 1.0 - pow((v - 0.985) / 0.015, 2.0)));
  vec2 n = vec2(-d.y, d.x);
  float soft = 0.0;
  if (uLook.y > 0.5) {                                                   // its shadow runs away from the paper with height
    float high = v * 0.34 + uTip.z * 0.16;
    p += vec2(0.42, -0.62) * high; soft = 0.006 + high * 0.10;
  } else p += vec2(0.0, uTip.z * 0.10);
  vW = w + soft + 0.004; vAt = vec2(v, at.y * vW / max(w, 1e-4));
  if (uLook.y > 0.5) vAt.y = at.y;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p + n * at.y * vW, 0.0, 1.0);
}`;

const FUDE_FRAG = /* glsl */ `
precision highp float;
in vec2 vAt; in float vW;
uniform vec4 uLook;
out vec4 o;
${NOISE}
void main() {
  float v = vAt.x, s = vAt.y;
  if (uLook.y > 0.5) { float m = 1.0 - s * s; o = vec4(vec3(0.05, 0.06, 0.10), 1.0) * m * m * uLook.x * 0.34 * (1.0 - smoothstep(0.25, 1.0, v)); return; }
  float aa = fwidth(s) * 0.8, body = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(s));
  float shade = smoothstep(0.05, 0.75, s), light = smoothstep(-0.25, -0.55, s) * smoothstep(-0.95, -0.7, s);
  vec3 c;
  if (v < 0.150) {                                                       // hair: soaked black at the tip, brown-grey at the root
    float strand = vnoise(vec2(s * 9.0, v * 26.0)) * 0.6 + vnoise(vec2(s * 21.0 + 9.0, v * 40.0)) * 0.4;
    float ink = 1.0 - smoothstep(0.05 + 0.07 * uLook.z, 0.115 + 0.04 * uLook.z, v + (strand - 0.5) * 0.03);
    c = mix(vec3(0.62, 0.50, 0.38) * (0.80 + 0.35 * strand), vec3(0.075, 0.08, 0.10) * (0.8 + 0.5 * strand), ink);
    c = mix(c, c * 0.62, shade); c += light * ink * 0.20 * (0.5 + strand);
  } else if (v < 0.205) {                                                // lacquered collar with a gold line
    c = vec3(0.12, 0.10, 0.11); c = mix(c, vec3(0.88, 0.68, 0.32), smoothstep(0.004, 0.002, abs(v - 0.196)) + smoothstep(0.003, 0.0015, abs(v - 0.158)));
    c = mix(c, c * 0.6, shade); c += light * 0.16;
  } else {                                                               // bamboo
    float grain = vnoise(vec2(s * 7.0, v * 5.0)) * 0.5 + vnoise(vec2(s * 17.0, v * 9.0)) * 0.5;
    c = mix(vec3(0.83, 0.68, 0.44), vec3(0.72, 0.55, 0.32), grain * 0.7);
    float node = min(abs(v - 0.47), min(abs(v - 0.70), abs(v - 0.90)));
    c = mix(c, vec3(0.42, 0.30, 0.17), smoothstep(0.0042, 0.0016, node)); c += smoothstep(0.010, 0.004, abs(node - 0.007)) * 0.05;
    c = mix(c, c * vec3(0.66, 0.62, 0.62), shade); c += light * 0.13;
  }
  c = mix(c, vec3(0.10, 0.085, 0.09), smoothstep(0.80 - aa, 0.86, abs(s)) * 0.9);     // the ink line around everything in this world
  float a = body * uLook.x * smoothstep(0.0, 0.004, v);
  o = vec4(c * a, a);
}`;

export class Fude {
  readonly mesh: Mesh<BufferGeometry, RawShaderMaterial>;
  readonly shadow: Mesh<BufferGeometry, RawShaderMaterial>;
  readonly tip = { value: new Vector4(0, 0, 1, 0) };
  readonly lean = { value: new Vector4(0.62, 0.92, 0, 0) };
  readonly look = { value: new Vector4(0, 0, 1, 0) };
  private readonly shade = { value: new Vector4(0, 1, 1, 0) };
  constructor() {
    const n = 44, at = new Float32Array((n + 1) * 4), idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const v = i <= 22 ? (i / 22) * 0.150 : i <= 26 ? 0.150 + ((i - 22) / 4) * 0.055 : i < 37 ? 0.205 + ((i - 26) / 11) * 0.78 : 0.985 + ((i - 37) / 7) * 0.015;
      at.set([v, -1, v, 1], i * 4);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('at', new BufferAttribute(at, 2)); g.setIndex(idx);
    const make = (look: IUniform) => new Mesh(g, new RawShaderMaterial({ ...overlay, vertexShader: FUDE_VERT, fragmentShader: FUDE_FRAG, uniforms: { uTip: this.tip, uLean: this.lean, uLook: look } }));
    this.mesh = make(this.look); this.shadow = make(this.shade);
    this.mesh.frustumCulled = this.shadow.frustumCulled = false;
  }
  set opacity(v: number) { this.look.value.x = this.shade.value.x = v; this.mesh.visible = this.shadow.visible = v > 0.003; }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.shadow.material.dispose(); }
}

// ---------------------------------------------------------------------------------------------- gold leaf

const MOTE_VERT = /* glsl */ `
precision highp float;
in vec2 corner; in vec4 seed;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uBurst;       // from (x, y), seconds since, strength
uniform vec2 uWay;         // drift
out vec2 vC; flat out vec3 vK;
void main() {
  float t = uBurst.z - seed.w * 0.16, life = 0.75 + seed.z * 0.75, u = t / life;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (t <= 0.0 || u >= 1.0 || uBurst.w <= 0.0) return;
  float a = seed.x * 6.2832, out1 = (0.16 + 0.62 * seed.y) * (1.0 - exp(-t * 3.6));
  vec2 p = uBurst.xy + vec2(cos(a), sin(a) * 0.85) * out1 + vec2(sin(t * 5.0 + seed.x * 40.0) * 0.030, -0.16 * t * t + 0.10 * t) + uWay * t;
  float spin = t * (4.0 + 9.0 * seed.z) + seed.x * 20.0, flip = cos(spin), roll = seed.y * 6.2832 + t * 2.0;
  float size = mix(0.0045, 0.023, seed.z * seed.z * seed.z) * uBurst.w * smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.6, u);
  vec2 q = corner * vec2(max(0.18, abs(flip)), 1.0) * size;
  vC = corner; vK = vec3(flip, seed.xz);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p + mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * q, 0.0, 1.0);
}`;
const MOTE_FRAG = /* glsl */ `
precision highp float;
in vec2 vC; flat in vec3 vK;
uniform vec3 uGold;
out vec4 o;
void main() {
  // a torn scrap of leaf: a few straight cuts at random angles
  float r = 0.0, an = vK.y * 40.0;
  for (int i = 0; i < 5; i++) { r = max(r, dot(vC, vec2(cos(an), sin(an))) / (0.42 + 0.42 * fract(sin(an * 7.1) * 43.7))); an += 0.9 + 0.75 * fract(vK.z * 17.0 + float(i) * 0.37); }
  float a = 1.0 - smoothstep(0.90, 1.0, r);
  if (a <= 0.0) discard;
  vec3 c = uGold * mix(0.72, 1.18, smoothstep(-0.2, 0.9, vK.x)) + pow(max(0.0, vK.x), 14.0) * 0.45;
  o = vec4(c * a, a);
}`;

/** One reusable burst of gold scraps. */
export class Gold {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  readonly burst = { value: new Vector4(0, 0, 99, 0) };
  readonly way = { value: new Vector2() };
  readonly tint = { value: new Vector3(0.93, 0.74, 0.36) };
  constructor(count = 72) {
    const g = new InstancedBufferGeometry(), seed = new Float32Array(count * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = hash(i, 91);
    g.setAttribute('corner', new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
    this.mesh = new Mesh(g, new RawShaderMaterial({ ...overlay, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms: { uBurst: this.burst, uWay: this.way, uGold: this.tint } }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  start(x: number, y: number, strength = 1): void { this.burst.value.set(x, y, 0, strength); this.mesh.visible = true; }
  /** Returns true while something is still in the air. */
  update(dt: number): boolean {
    if (!this.mesh.visible) return false;
    this.burst.value.z += dt;
    if (this.burst.value.z > 1.7) this.mesh.visible = false;
    return this.mesh.visible;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
