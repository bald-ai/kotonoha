// Draws brush samples (shape.ts) into an "ink buffer" on the GPU: one instanced draw call per character.
// Every pair of neighbouring samples becomes one quad; the fragment shader works out where it sits inside the stroke
// (along, across, how dry) and lays down bristle marks. MAX blending makes the quads melt into one stroke without seams.
import {
  Camera, Color, CustomBlending, GLSL3, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute,
  BufferAttribute, DoubleSide, DynamicDrawUsage, MaxEquation, Mesh, OneFactor, RawShaderMaterial, Vector2, Vector4,
} from 'three';
import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import { NOISE } from './glsl.ts';
import { FOOT_ANGLE, FOOT_RATIO, SAMPLES, STRIDE } from './shape.ts';
import type { InkShape } from './shape.ts';

// Paper -> brush space. In brush space the slanted footprint is a circle, so distances and joints are simple there.
const FOOT = /* glsl */ `
const float CA = ${Math.cos(FOOT_ANGLE).toFixed(6)}, SA = ${Math.sin(FOOT_ANGLE).toFixed(6)}, K = ${(1 / FOOT_RATIO).toFixed(6)};
const mat2 M = mat2(CA, -SA * K, SA, CA * K);
const mat2 MI = mat2(CA, SA, -SA / K, CA / K);
`;

const VERT = /* glsl */ `
precision highp float;
uniform vec4 uBox;            // box -> clip: xy scale, zw offset
in vec2 corner;               // x: 0 start of the piece, 1 end; y: -1 / 1 side
in vec2 p0; in float i0;      // sample before
in vec4 a0; in vec4 a1;       // this sample:  x y r u | dry pool t id
in vec4 b0; in vec4 b1;       // next sample
in vec2 p3; in float i3;      // sample after that
out vec2 vP;                  // everything the fragment shader needs is in brush space
flat out vec4 vA; flat out vec4 vAe; flat out vec4 vB; flat out vec4 vBe; flat out vec2 vBreak;
${FOOT}
const float MARGIN = 0.05 * K;
vec2 perp(vec2 v) { return vec2(-v.y, v.x); }
// The radius is a profile: exactly as wide as asked at every point of the line, so that tips stay sharp. Smooth joints share
// a seam; where the line breaks sharply (the head of a stroke) both pieces get a round end instead, which fills the corner.
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (floor(a1.w) != floor(b1.w) || a1.w < 0.0 || b1.w < 0.0) return;
  vec2 a = M * a0.xy, b = M * b0.xy, d = b - a; float len = length(d);
  d = len > 1e-6 ? d / len : vec2(1.0, 0.0);
  bool end = corner.x > 0.5;
  vec2 here = end ? b : a, other = M * (end ? p3 : p0);
  float io = end ? i3 : i0;
  bool open = io < 0.0 || floor(io) != floor(a1.w);
  vec2 e = end ? other - here : here - other; float el = length(e);
  float r = max(a0.z, b0.z) + MARGIN;
  vec2 side = perp(d), p;
  float turn = el > 1e-6 ? dot(e / el, d) : -1.0;
  if (open || turn < 0.87) p = here + (end ? d : -d) * r + side * corner.y * r;       // round end: leave room for it
  else {
    vec2 m = normalize(side + perp(e / el));
    p = here + m * (corner.y * r / max(0.4, dot(m, side))) + (end ? d : -d) * 0.0012;   // a hair of overlap: no cracks
  }
  vBreak = vec2(i0 >= 0.0 && floor(i0) == floor(a1.w), i3 >= 0.0 && floor(i3) == floor(a1.w));   // does the stroke go on before / after this piece?
  vP = p; vA = vec4(a, a0.zw); vAe = a1; vB = vec4(b, b0.zw); vBe = b1;
  gl_Position = vec4((MI * p) * uBox.xy + uBox.zw, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform float uSeed, uDetail;
uniform vec2 uWhen;            // time channel = x + y * seconds
in vec2 vP;
flat in vec4 vA; flat in vec4 vAe; flat in vec4 vB; flat in vec4 vBe; flat in vec2 vBreak;
out vec4 o;
#define INK_RANGE 0.05
${FOOT}
${NOISE}
void main() {
  vec2 ba = vB.xy - vA.xy, pa = vP - vA.xy, paper = MI * vP;
  float raw = dot(pa, ba) / max(dot(ba, ba), 1e-9), h = clamp(raw, 0.0, 1.0);
  vec2 q = pa - ba * h; float d = length(q);
  vec2 n = d > 1e-6 ? q / d : vec2(0.0, 1.0);
  float r = mix(vA.z, vB.z, h), sd = (r - d) / length(n * M);
  if (sd < -INK_RANGE) discard;
  float side = ba.x * q.y - ba.y * q.x >= 0.0 ? 1.0 : -1.0;
  float u = mix(vA.w, vB.w, h);
  vec4 e = mix(vAe, vBe, h);
  float over = (raw < 0.0 ? -raw * vBreak.x : max(0.0, raw - 1.0) * vBreak.y) * length(ba) / r;      // round end inside a stroke: lay it in softly
  float dry = e.x, pool = e.y * (1.0 - smoothstep(0.1, 0.9, over)), id = floor(vAe.w), R = fract(vAe.w) / 8.0;
  float s = id * 17.31 + uSeed * 5.17, c = side * d / R, along = u / R;

  // Hairs of the brush: long tracks along the stroke, narrow across it.
  float clump = vnoise(vec2(along * 0.13 + s, c * 3.1 + s * 3.7));
  float hair = vnoise(vec2(along * 0.24 + s * 1.9, c * 9.0 + s));
  float fine = vnoise(vec2(along * 0.7 + s * 2.3, c * 23.0 + s * 0.7));
  float tooth = vnoise(paper * uDetail) * 0.6 + vnoise(paper * uDetail * 2.3 + 9.0) * 0.4;   // paper catching the ink
  float track = clump * 0.42 + hair * 0.36 + fine * 0.22;

  // Edges: a slow wobble per side, a finer one where the brush runs dry.
  float lively = smoothstep(0.35, 0.8, vnoise(vec2(along * 0.8 + s * 3.0, side * 5.0 + 2.0)));      // rough in places, clean in others
  float rough = (vnoise(vec2(along * 0.45 + s, side * 7.0 + s)) - 0.5) * 0.07 + (hair - 0.5) * (0.02 + 0.2 * dry) + (tooth - 0.5) * (0.010 + 0.05 * lively + 0.15 * dry);
  sd += rough * min(r, R) + pool * 0.05 * R;

  float edge = clamp(d / r, 0.0, 1.0), calm = 1.0 - 0.75 * pool;
  float need = dry * 1.05 - 0.17 + 0.1 * dry * smoothstep(0.6, 1.0, edge);
  float got = track + (tooth - 0.5) * (0.12 + 0.5 * dry);
  float cover = smoothstep(-0.07, 0.09, got - need);
  float tone = 0.78 + (0.34 * (track - 0.5) + 0.12 * (tooth - 0.5)) * calm + 0.16 * pool - 0.22 * dry;
  tone *= 1.0 - 0.18 * smoothstep(0.1, 0.9, over);
  float inside = smoothstep(-0.004, 0.004, sd);
  float t = uWhen.x + uWhen.y * (e.z + (edge * edge * 0.35 + (hair - 0.5) * 0.5) * R * 0.6);    // the tip leads, the sides follow

  o = vec4(cover * tone, sd > -0.008 ? clamp(t, 0.0, 1.0) : 0.0, 0.5 + sd / (2.0 * INK_RANGE), inside * pool);
}`;

export interface Rect { x: number; y: number; w: number; h: number }
export interface PaintOptions {
  /** First sample and number of samples, to draw only part of a character. */
  from?: number; count?: number;
  /** Empty border around the unit box, in box units. */
  pad?: number;
  /** Keep what is there and paint on top. */
  add?: boolean;
  /** For live writing: store seconds / clock and let the latest touch win, instead of 1 - progress where the first touch wins. */
  clock?: number;
  /** Fineness of the paper tooth, cycles per box. By default it follows the resolution. */
  detail?: number;
}
const NOTHING: PaintOptions = {}, OLD_CLEAR = new Color();

/** Owns the stroke shader and one upload buffer. One per WebGLRenderer. */
export class InkPainter {
  readonly renderer: WebGLRenderer;
  readonly capacity: number;
  private readonly array: Float32Array;
  private readonly buffer: InstancedInterleavedBuffer;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly material: RawShaderMaterial;
  private readonly mesh: Mesh;
  private readonly camera = new Camera();
  private readonly range = { start: 0, count: 0 };

  constructor(renderer: WebGLRenderer, maxSamples = 72 * 34) {
    this.renderer = renderer;
    this.capacity = maxSamples;
    this.array = new Float32Array((maxSamples + 3) * STRIDE);
    const buf = this.buffer = new InstancedInterleavedBuffer(this.array, STRIDE, 1);
    buf.setUsage(DynamicDrawUsage);
    const g = this.geometry;
    g.setAttribute('corner', new BufferAttribute(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    const at = (name: string, size: number, offset: number) => g.setAttribute(name, new InterleavedBufferAttribute(buf, size, offset));
    at('p0', 2, 0); at('i0', 1, 7);
    at('a0', 4, 8); at('a1', 4, 12);
    at('b0', 4, 16); at('b1', 4, 20);
    at('p3', 2, 24); at('i3', 1, 31);
    g.instanceCount = 0;
    this.material = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide, depthTest: false, depthWrite: false,
      uniforms: { uBox: { value: new Vector4() }, uSeed: { value: 0 }, uWhen: { value: new Vector2() }, uDetail: { value: 190 } },
      blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor,
    });
    this.mesh = new Mesh(g, this.material);
    this.mesh.frustumCulled = false;
  }

  /**
   * Paints a character (or the first `count` samples of it) into `rect` (pixels) of `target`. The unit box fills the rect,
   * minus `pad` box units on each side. The rect is cleared first unless `add` is set.
   */
  paint(shape: InkShape, target: WebGLRenderTarget, rect: Rect, options: PaintOptions = NOTHING): void {
    const a = this.array, total = shape.strokes * SAMPLES, from = options.from ?? 0, n = Math.min(options.count ?? total - from, this.capacity);
    a[7] = -1; // sentinel before
    for (let i = 0, d = shape.data, o = from * STRIDE, e = n * STRIDE; i < e; i++) a[STRIDE + i] = d[o + i]; // a view would be garbage every frame
    a[(n + 1) * STRIDE + 7] = -1; a[(n + 2) * STRIDE + 7] = -1; // sentinels after
    this.range.count = (n + 3) * STRIDE;
    this.buffer.updateRanges.length = 0;
    this.buffer.updateRanges.push(this.range);
    this.buffer.needsUpdate = true;
    this.geometry.instanceCount = Math.max(0, n - 1);
    const u = this.material.uniforms, k = 2 / (1 + 2 * (options.pad ?? 0));
    (u.uBox.value as Vector4).set(k, -k, -k / 2, k / 2);
    u.uSeed.value = shape.seed;
    if (options.clock) (u.uWhen.value as Vector2).set(0, 1 / options.clock); else (u.uWhen.value as Vector2).set(1, -1 / shape.duration);
    u.uDetail.value = options.detail ?? Math.min(300, (rect.w * k) / 2 / 2.4);
    this.into(target, rect, !options.add, true);
  }

  /** Empties a target (or a rect of it). */
  clear(target: WebGLRenderTarget, rect: Rect = { x: 0, y: 0, w: target.width, h: target.height }): void { this.into(target, rect, true, false); }

  private into(target: WebGLRenderTarget, rect: Rect, wipe: boolean, draw: boolean): void {
    const r = this.renderer, old = r.getRenderTarget(), auto = r.autoClear;
    target.viewport.set(rect.x, rect.y, rect.w, rect.h);
    target.scissor.set(rect.x, rect.y, rect.w, rect.h);
    target.scissorTest = true;
    r.autoClear = false;
    r.setRenderTarget(target);
    if (wipe) { r.getClearColor(OLD_CLEAR); const alpha = r.getClearAlpha(); r.setClearColor(0, 0); r.clearColor(); r.setClearColor(OLD_CLEAR, alpha); }
    if (draw) r.render(this.mesh, this.camera);
    r.autoClear = auto;
    r.setRenderTarget(old);
  }

  /** Compiles the shader now instead of on first use. */
  warm(): void { this.renderer.compile(this.mesh, this.camera); }

  dispose(): void { this.geometry.dispose(); this.material.dispose(); }
}
