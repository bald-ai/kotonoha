// The sheet you write on: a leaf made of washi. Baked once on the GPU into two textures, then cheap to draw.
//   tLeaf  rgb = paper with veins, fibres and relief, a = shape with a torn, fibrous edge
//   tBody  r = tooth of the paper (what the brush catches on), g = long fibres (ink creeps along them), b = veins, a = distance to the edge
// The texture square is LEAF_SPAN box units wide (box unit = edge of the character's square); the tip points up.
import { AddEquation, CustomBlending, DoubleSide, GLSL3, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, RawShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor } from 'three';
import type { IUniform } from 'three';
import type { InkGpu, InkTarget } from './gpu.ts';
import { NOISE } from './glsl.ts';

/** Edge of the baked square in box units. The leaf is about 1.75 long and 1.5 wide, plus a stem. */
export const LEAF_SPAN = 2.02;

export const LEAF_SHAPE = /* glsl */ `
// p: box units, origin in the middle of the writing square, y towards the tip. Returns the distance to the edge, + inside.
// A linden leaf: nearly round so that a character fits, a drawn-out tip, a heart-shaped base.
float leafRadius(float a) {                      // a: angle from the tip, 0..pi. No pow(): of a negative number it is undefined, and then the leaf is not there
  float b = (a - 2.62) / 0.36, c = (3.14159 - a) / 0.15; return 0.735 + 0.170 * exp(-a / 0.20) + 0.040 * exp(-a * a / 0.5) + 0.050 * exp(-b * b) - 0.155 * exp(-c * c);
}
float leafEdge(vec2 p) {
  p.x -= 0.05 * smoothstep(0.55, 0.95, p.y);                                 // the tip leans over a little
  float r = length(p), a = r < 1e-5 ? 0.0 : abs(atan(p.x, p.y)), R = leafRadius(a), dR = (leafRadius(a + 0.02) - leafRadius(max(0.0, a - 0.02))) / 0.04;
  return (R - r) / sqrt(1.0 + dR * dR / (R * R));
}
`;

const BAKE = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform float uWhat, uSpan;
out vec4 o;
${NOISE}
${LEAF_SHAPE}
// One layer of thin curved fibres: every cell drops two of them, neighbours are looked at so they may cross cells.
float fibres(vec2 p, float cells, float len, float thin, float seed) {
  vec2 q = p * cells; ivec2 c = ivec2(floor(q)); float best = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) for (int k = 0; k < 2; k++) {
    ivec2 n = c + ivec2(i, j); int s = k * 57 + int(seed);
    vec2 at = vec2(n) + vec2(h21(n + s), h21(n + s + 311));
    float an = h21(n + s + 97) * 6.2832, bend = (h21(n + s + 173) - 0.5) * 2.2, l = len * (0.45 + 0.55 * h21(n + s + 41));
    vec2 d = q - at, t = vec2(cos(an), sin(an));
    float x = dot(d, t), y = dot(d, vec2(-t.y, t.x)) - bend * x * x * 0.55;
    float f = smoothstep(thin, 0.0, abs(y)) * smoothstep(l, l * 0.7, abs(x)) * (0.35 + 0.65 * h21(n + s + 7));
    best = max(best, f);
  }
  return best;
}
float line(float d, float w) { return smoothstep(w, 0.0, abs(d)); }
void main() {
  vec2 p = (vUv - 0.5) * uSpan;
  float long1 = fibres(p + 3.0, 3.4, 0.95, 0.011, 1.0), long2 = fibres(p + 9.0, 6.5, 0.9, 0.016, 11.0), fine = fibres(p + 5.0, 15.0, 0.85, 0.045, 23.0), dust = fibres(p, 34.0, 0.7, 0.09, 37.0);
  float cloud = vnoise(p * 3.1 + 4.0) * 0.5 + vnoise(p * 7.3) * 0.3 + vnoise(p * 17.0) * 0.2;
  float tooth = vnoise(p * 150.0) * 0.4 + vnoise(p * 310.0 + 7.0) * 0.35 + 0.25 * fine + 0.25 * dust;

  // Veins: one down the middle, pairs arching away from it, a net between them.
  float raw = leafEdge(p), along = (p.y + 0.62) / 1.55, rib = 0.018 * sin(p.y * 2.7 + 0.5) + 0.05 * smoothstep(0.55, 0.95, p.y), x = p.x - rib, ax = abs(x);
  float wob = (vnoise(p * 4.0) - 0.5) * 0.045, v = p.y - 0.36 * ax - 0.62 * ax * ax + wob + (x > 0.0 ? 0.07 : 0.0);   // equal along each side vein
  const float GAP = 0.262;
  float cell = v / GAP, k = floor(cell + 0.5), dv = (cell - k) * GAP * 0.80, out1 = smoothstep(0.0, 0.10, raw);
  float mid = line(x, mix(0.0165, 0.0035, clamp(along, 0.0, 1.0))) * smoothstep(-0.02, 0.02, along + 0.02) * smoothstep(-0.01, 0.03, raw);
  float side = line(dv, mix(0.0100, 0.0036, smoothstep(0.0, 0.7, ax))) * out1 * step(k * GAP, 0.60);
  float base = line(p.y + 0.60 + 0.10 * ax - 0.75 * ax * ax + wob * 0.6, mix(0.0085, 0.003, smoothstep(0.0, 0.6, ax))) * out1;      // the lowest pair fans out at the stem
  side = max(side * smoothstep(-0.62, -0.50, v + 0.36 * ax), base);
  float hop = ax * 10.5 + h21(ivec2(int(k) + 40, x > 0.0 ? 3 : 9)) * 5.0 + (vnoise(p * 19.0) - 0.5) * 1.5 + v * 2.2;
  float net = line(fract(hop) - 0.5, 0.040) * (0.4 + 0.6 * vnoise(p * 26.0)) * out1;
  float veins = clamp(mid + side * 0.85 + net * 0.24, 0.0, 1.0);

  // The torn edge: wavy, small teeth, a few fibres reaching out.
  float tear = (vnoise(p * 7.0 + 2.0) - 0.5) * 0.030 + (vnoise(p * 24.0) - 0.5) * 0.016 + (vnoise(p * 90.0) - 0.5) * 0.007;
  float d = raw + tear;
  float sx = p.x - rib + 0.16 * (p.y + 0.60) * (p.y + 0.60) * 4.0;
  float stem = smoothstep(0.0135, 0.0085, abs(sx) * (1.0 + 0.6 * smoothstep(-0.70, -0.60, p.y))) * smoothstep(-0.945, -0.935, p.y) * smoothstep(-0.52, -0.60, p.y);
  float hairs = max(long2, fine * 0.8) * smoothstep(-0.030, -0.002, d) * smoothstep(0.35, 0.75, vnoise(p * 6.0 + 30.0)) * 0.75;
  float mask = max(max(smoothstep(-0.0030, 0.0042, d), hairs * step(d, 0.004)), stem);

  if (uWhat > 0.5) { o = vec4(clamp(tooth, 0.0, 1.0), max(long1, max(long2 * 0.8, fine * 0.55)), veins, clamp(d / 0.5 + 0.1, 0.0, 1.0)); return; }

  vec3 c = vec3(0.992, 0.973, 0.925);
  c *= 0.965 + 0.05 * cloud;                                             // uneven pulp
  c = mix(c, vec3(1.0, 0.99, 0.95), long1 * 0.50 + long2 * 0.22);        // long bright kozo fibres
  c = mix(c, vec3(0.80, 0.73, 0.60), fine * 0.10 * h21(ivec2(p * 60.0)) + dust * 0.05);
  c *= 1.0 - 0.016 * (sin((p.y * 0.94 + p.x * 0.34) * 420.0) * 0.5 + 0.5) * vnoise(p * vec2(9.0, 40.0));   // laid lines of the bamboo screen
  c *= 0.985 + 0.03 * (tooth - 0.5);
  // Veins lie in the sheet like a watermark: a thin shadow line with a lit flank.
  float lit = clamp(mid * step(0.0, -x) + side * step(0.0, dv), 0.0, 1.0);
  c = mix(c, c * vec3(0.80, 0.80, 0.70), veins * 0.42);
  c += lit * 0.018;
  // Towards the rim the sheet gets thinner, then the torn fibres catch the light.
  c *= 1.0 - 0.055 * smoothstep(0.16, 0.0, d);
  c = mix(c, vec3(1.0, 0.985, 0.94), smoothstep(0.014, 0.0, d) * 0.7);
  c = mix(c, vec3(0.66, 0.58, 0.44) * (1.0 + 0.25 * smoothstep(0.0, 0.01, sx)), stem * 0.85);
  o = vec4(c, mask);
}`;

export interface LeafTextures { leaf: InkTarget; body: InkTarget; bake(): void; /** bake() in two halves */ readonly steps: readonly (() => void)[]; dispose(): void }

/** Bakes the leaf. `size` pixels square: about the leaf's height on screen. later: only makes room and starts to compile; call bake() before it is shown. */
export function bakeLeaf(gpu: InkGpu, size = 1024, later = false): LeafTextures {
  const leaf = gpu.target(size, size, { mips: true }), body = gpu.target(Math.min(1024, size), Math.min(1024, size), { mips: true });
  const mat = new RawShaderMaterial({
    name: 'ink leaf bake', glslVersion: GLSL3, blending: NoBlending, depthTest: false, depthWrite: false, uniforms: { uWhat: { value: 0 }, uSpan: { value: LEAF_SPAN } }, fragmentShader: BAKE,
    vertexShader: 'precision highp float; in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const one = (t: InkTarget, i: number) => { mat.uniforms.uWhat.value = i; gpu.into(t, null, false, quad, mat); gpu.mips(t); }, steps = [() => one(leaf, 0), () => one(body, 1)], bake = () => { for (const f of steps) f(); };
  if (later) gpu.lean.compileMaterial(mat); else bake();
  return { leaf, body, bake, steps, dispose() { gpu.free(leaf); gpu.free(body); quad.geometry.dispose(); mat.dispose(); } };
}

// ---------------------------------------------------------------------------------------------- the sheet in motion

const SHEET_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uBend;      // cup across, curl along, ripple, ripple phase
uniform vec2 uTurn;      // cos, sin of the leaf's lean: the character stays upright
out vec2 vUv; out vec2 vBox; out vec3 vN;
void main() {
  vUv = uv;
  vec2 p = position.xy;
  float ax = abs(p.x), fold = 0.05;
  float z = uBend.x * p.x * p.x + fold * ax + uBend.y * p.y * p.y + uBend.z * sin(p.y * 4.2 + p.x * 1.7 + uBend.w);
  vec2 g = vec2(2.0 * uBend.x * p.x + fold * smoothstep(-0.02, 0.02, p.x) * 2.0 - fold, 2.0 * uBend.y * p.y)
         + uBend.z * cos(p.y * 4.2 + p.x * 1.7 + uBend.w) * vec2(1.7, 4.2);
  mat2 T = mat2(uTurn.x, -uTurn.y, uTurn.y, uTurn.x);            // clockwise
  vec2 q = T * p, sq = 1.0 / sqrt(1.0 + g * g * 0.5);             // bending pulls the rim in
  vec2 r = T * (p * sq);
  vBox = vec2(q.x + 0.5, 0.5 - q.y);
  mat4 mv = viewMatrix * modelMatrix;
  vN = mat3(mv) * normalize(vec3(-(T * g), 1.0));
  gl_Position = projectionMatrix * (mv * vec4(r, z, 1.0));
}`;

const SHEET_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; in vec2 vBox; in vec3 vN;
uniform sampler2D tLeaf, tBody, tInk, tGuide;
uniform vec4 uInkMap;      // ink buffer: scale, offset in uv; seconds per unit of its clock; now (seconds)
uniform vec4 uGuide;       // window of the stroke to write (start, end), place of the moving hint, strength
uniform vec4 uFlood;       // where the colour starts (box), radius, strength
uniform vec3 uTint;        // the colour of the word
uniform vec4 uMood;        // opacity, shadow 0/1, gloss 0/1, brightness
out vec4 o;
#define INK_RANGE 0.05
void main() {
  if (uMood.y > 0.5) {                                                  // the soft shadow is the same leaf, blurred by its own mip levels
    float m = textureLod(tLeaf, vUv, 4.6).a * 0.5 + textureLod(tLeaf, vUv, 6.0).a * 0.5;
    o = vec4(vec3(0.05, 0.06, 0.10), 1.0) * m * m * uMood.x; return;
  }
  vec4 leaf = texture(tLeaf, vUv, -0.4), body = texture(tBody, vUv);
  if (leaf.a < 0.004) discard;
  vec3 N = normalize(vN);
  bool back = !gl_FrontFacing; if (back) N = -N;
  float light = dot(N, vec3(-0.424, 0.566, 0.707)) / 0.707;
  vec3 paper = leaf.rgb;

  // The word's colour runs outwards from the ink, first along the veins, and leaves a dark wet edge.
  vec2 d0 = vBox - uFlood.xy; float dist = length(d0);
  float reach = uFlood.z - dist + body.b * 0.13 + (body.g - 0.3) * 0.05 + (body.r - 0.5) * 0.05;
  float inside = smoothstep(0.0, 0.05, reach) * uFlood.w;
  float rimward = smoothstep(0.62, 0.05, (body.a - 0.1) * 0.5 * 2.0 + 0.0);
  float dye = inside * mix(0.42, 0.95, smoothstep(0.10, 0.62, length(vBox - 0.5))) * (0.90 + 0.10 * rimward);
  dye *= 0.90 + 0.22 * (body.r - 0.5) + 0.10 * body.g;
  vec3 pigment = uTint * (1.0 + 0.10 * (body.r - 0.5));
  vec3 dyed = paper * mix(vec3(1.0), pigment, dye);
  dyed = mix(dyed, paper * mix(vec3(1.0), uTint, 0.35 * inside), body.b * 0.55 * inside);          // veins resist
  float wetRim = exp(-reach * reach * 320.0) * uFlood.w * step(0.001, uFlood.z);
  paper = dyed * (1.0 - wetRim * 0.22 * (1.0 - uTint));
  float torn = smoothstep(0.13, 0.105, body.a);
  paper = mix(paper, leaf.rgb, torn * 0.8);                             // the torn rim stays white

  // The faint guide: what is still to come in pale grey, the stroke to write now in the teacher's vermilion.
  if (uGuide.w > 0.0) {
    vec4 q = texture(tGuide, vec2(vBox.x, 1.0 - vBox.y) * uInkMap.x + uInkMap.y);
    float when = 1.0 - q.g, on = smoothstep(-0.0025, 0.0025, (q.b * 2.0 - 1.0) * INK_RANGE) * uGuide.w * step(uGuide.x - 0.002, when);
    float now = step(when, uGuide.y + 0.002), front = when - uGuide.z;
    float hint = now * exp(-front * front / max(1e-5, pow((uGuide.y - uGuide.x) * 0.16, 2.0)));
    float rim = smoothstep(0.55, 0.50, q.b);
    paper = mix(paper, paper * vec3(0.80, 0.785, 0.77), on * (1.0 - now) * (0.55 + 0.35 * rim));
    paper = mix(paper, paper * vec3(0.98, 0.62, 0.52), on * now * (0.55 + 0.45 * rim));
    paper = mix(paper, vec3(0.86, 0.33, 0.23), on * hint * 0.75);
  }

  // Ink. It creeps along the fibres while it soaks in, is glossy while wet, and dries matt with a slightly darker rim.
  vec2 iuv = vec2(vBox.x, 1.0 - vBox.y) * uInkMap.x + uInkMap.y;
  vec4 g = texture(tInk, iuv, -0.3);
  vec2 rim = min(iuv, 1.0 - iuv); float kept = smoothstep(0.0, 0.05, min(rim.x, rim.y));   // a wild line may leave the ink buffer: it runs dry there
  float px = max(length(dFdx(vBox)), length(dFdy(vBox)));
  float since = uInkMap.w - g.g * uInkMap.z, age = since < -0.02 ? 99.0 : max(0.0, since), pooled = g.a, soaked = 1.0 - exp(-age * 2.6);
  float patchy = smoothstep(-0.35, 0.55, sin(vBox.x * 21.0 + 2.0 * sin(vBox.y * 13.0)) * sin(vBox.y * 17.0 + 2.0 * sin(vBox.x * 11.0)));   // frayed here, clean there
  float sd = (g.b * 2.0 - 1.0) * INK_RANGE - 0.0022 + soaked * (0.0022 + 0.0032 * pooled) + ((body.g - 0.22) * 0.0105 * (0.35 + pooled) + (body.r - 0.5) * 0.0042) * (0.3 + 0.7 * soaked) * mix(0.18, 1.15, patchy) - (1.0 - kept) * 0.06;
  float soft = max(px * 0.62, 0.0008), cover = back ? 0.0 : smoothstep(-soft, soft, sd);           // never mirrored: the underside stays blank
  float load = g.r * (1.0 + 0.12 * pooled) + 0.10 * smoothstep(0.011, 0.0, sd) * smoothstep(0.35, 0.7, g.r) * soaked;
  float feather = smoothstep(-0.013, 0.0, sd) * (1.0 - cover) * (0.25 + 0.75 * body.g) * (0.35 + pooled) * 0.42 * soaked * step(0.02, g.b) * (back ? 0.0 : 1.0);
  float wet = exp(-age * 0.85) * (0.45 + 0.55 * pooled) * cover * uMood.z;
  vec3 c = paper * exp(-(cover * load + feather * 0.55) * vec3(2.72, 2.58, 2.38) * (1.0 + 0.36 * wet));
  if (wet > 0.02 && !back) {
    vec2 e = vec2(4.0 / float(textureSize(tInk, 0).x), 0.0);
    vec2 slope = vec2(textureLod(tInk, iuv + e.xy, 0.0).b - textureLod(tInk, iuv - e.xy, 0.0).b, textureLod(tInk, iuv + e.yx, 0.0).b - textureLod(tInk, iuv - e.yx, 0.0).b) / (2.0 * e.x) * uInkMap.x;
    float dome = smoothstep(0.042, 0.0, sd);                            // the drop bulges towards its edge
    vec3 n = normalize(vec3(-slope.x * dome * 0.115 + (body.r - 0.5) * 0.10, -slope.y * dome * 0.115 + (body.g - 0.3) * 0.05, 1.0));
    vec3 h = normalize(vec3(-0.50, 0.62, 1.0));
    float shine = pow(max(0.0, dot(n, h)), 26.0);
    c += vec3(0.80, 0.86, 0.95) * wet * (shine * 0.80 + 0.045) * smoothstep(0.0, 0.004, sd) * smoothstep(0.2, 0.6, g.r);
  }

  c *= clamp(0.62 + 0.38 * light, 0.42, 1.12) * uMood.w;
  if (back) c = mix(c, vec3(dot(c, vec3(0.33))), 0.25) * vec3(0.90, 0.88, 0.86);
  float a = leaf.a * uMood.x;
  o = vec4(c * a, a);
}`;

/** The leaf as a bendable sheet. All motion is a handful of uniforms. */
export class LeafSheet {
  readonly mesh: Mesh<PlaneGeometry, RawShaderMaterial>;
  readonly shadow: Mesh<PlaneGeometry, RawShaderMaterial>;
  readonly u: ReturnType<typeof sheetUniforms>;
  readonly shadowMood = { value: new Vector4(0.3, 1, 0, 1) };
  constructor(tex: LeafTextures) {
    const geo = new PlaneGeometry(LEAF_SPAN, LEAF_SPAN, 18, 18);
    this.u = sheetUniforms(tex);
    const make = (uniforms: Record<string, IUniform>) => new RawShaderMaterial({
      name: 'ink leaf', glslVersion: GLSL3, vertexShader: SHEET_VERT, fragmentShader: SHEET_FRAG, uniforms, side: DoubleSide, transparent: true, depthTest: false, depthWrite: false,
      blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    });
    this.mesh = new Mesh(geo, make(this.u as unknown as Record<string, IUniform>));
    this.shadow = new Mesh(geo, make({ ...(this.u as unknown as Record<string, IUniform>), uMood: this.shadowMood }));
    this.mesh.frustumCulled = this.shadow.frustumCulled = false;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.shadow.material.dispose(); }
}

function sheetUniforms(tex: LeafTextures) {
  const LEAN = Math.PI - 0.30; // tip down, stem up, as every leaf hangs in the world and lies in her hand; the sign stays upright
  return {
    tLeaf: { get value() { return tex.leaf.tex; } }, tBody: { get value() { return tex.body.tex; } }, tInk: { value: null as WebGLTexture | null }, tGuide: { value: null as WebGLTexture | null },
    uBend: { value: new Vector4(0.06, -0.02, 0, 0) }, uTurn: { value: new Vector2(Math.cos(LEAN), Math.sin(LEAN)) }, uInkMap: { value: new Vector4(1, 0, 64, 0) },
    uGuide: { value: new Vector4(0, 0, -1, 0) }, uFlood: { value: new Vector4(0.5, 0.5, 0, 0) }, uTint: { value: new Vector3(0.8, 0.3, 0.2) }, uMood: { value: new Vector4(1, 0, 1, 1) },
  };
}
