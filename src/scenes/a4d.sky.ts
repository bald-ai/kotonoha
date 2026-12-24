/**
 * IV-D: first light over a sea of clouds. The backdrop is a sheet in angles (az, el), so everything on it stands where it stands when the camera turns its
 * head: a sky wiped in five colours, a comb of high ice clouds round the sun, a range of real mountains. In front of it seven banks of cloud, cut out like
 * scenery in a paper theatre, each at its true distance: what falls, falls behind them, and the crag with the way up stands between the second and the third.
 *
 *   const sky = new Sky(ctx);  sky.hour(0.4)      0 = before the sun, 1 = it stands over the last cloud
 *   sky.wet(0..1)                                 0 = ink on paper; the colour runs out from the place given in from(az, el)
 */
import { BufferAttribute, BufferGeometry, GLSL3, Mesh, NoBlending, RawShaderMaterial, Vector3, Vector4, type IUniform } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { rgb } from '../kit/geo';

/** One picture height at the lens of the main shot, in radians: the unit of everything on the sheet. */
export const UNIT = 0.56;
export const SUN_AZ = 4.2 * (Math.PI / 180);
/** Distance of each bank from the eye, and how high it lies. */
const BANKS: readonly (readonly [d: number, y: number, s: number])[] = [[29.5, -2.2, 2.7], [38, -2.0, 3.6], [54, -1.7, 5.0], [82, -1.6, 7.4], [122, -1.5, 10.5], [176, -1.3, 14], [250, -0.9, 18]];
const EYE_Z = 18.6;

const VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv; out vec3 vRay; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vUv = position.xy * .5 + .5; vRay = transpose(mat3(viewMatrix)) * vec3((position.xy + vec2(projectionMatrix[2][0], projectionMatrix[2][1])) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.); gl_Position = vec4(position.xy, .99999, 1.); }`;
const COMMON = GLOBALS + PIGMENT + /* glsl */ `
uniform vec4 uSunA;      // sun: x, y on the sheet, radius, strength
uniform vec4 uDay;       // hour, drift, stars, -
uniform vec4 uFront;     // the wet front: x, y, radius, tint
uniform vec3 uS0; uniform vec3 uS1; uniform vec3 uS2; uniform vec3 uS3; uniform vec3 uS4;
uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uM0; uniform vec3 uM1; uniform vec3 uGold;
float h11(float n) { return fract(sin(n * 91.345) * 47453.5453); }
vec2 sheet(vec3 R) { return vec2(atan(R.x, -R.z), atan(R.y, length(R.xz))) / ${UNIT}; }
float frontAt(vec2 q) { return clamp((uFront.z - length((q - uFront.xy) * vec2(1., 1.25)) + (textureLod(uNoise, q * .9, 0.).r - .5) * .10) * 900., -900., 900.); }
`;
const PEAKS: readonly (readonly [x: number, h: number, w: number])[] = [
  [-1.18, 0.200, 0.36], [-0.86, 0.135, 0.24], [-0.60, 0.165, 0.27], [-0.31, 0.105, 0.20], [-0.05, 0.215, 0.33], [0.115, 0.120, 0.17], [0.40, 0.088, 0.17], [0.60, 0.150, 0.26], [0.84, 0.112, 0.20], [1.10, 0.190, 0.34],
];
const FRAG = COMMON + /* glsl */ `
in vec2 vUv; in vec3 vRay;
void main() {
  vec2 q = sheet(normalize(vRay)), s = q - uSunA.xy; float R = uSunA.z, warm = exp(-abs(s.x) * 1.25), d = length(s * vec2(1., 1.02)) / R;
  vec4 nz = texture(uNoise, q * vec2(.42, .85) + .13), ng = texture(uNoise, q * vec2(1.7, 2.6) + .57), pp = texture(uPaperT, q * vec2(.55, 1.9) + .2);
  float n = nz.r - .5, m = nz.g - .5, tone = 0., line = 0., y = q.y;
  // the sky: five pigments, wiped sideways while they were wet
  float w = y + n * .13 + (pp.a - .5) * .030;
  vec3 C = mix(uS0, uS1, smoothstep(-.01, .10 + .06 * warm, w)); C = mix(C, uS2, smoothstep(.07, .27 + .07 * warm, w)); C = mix(C, uS3, smoothstep(.21, .47 + .05 * warm, w)); C = mix(C, uS4, smoothstep(.42, .74, w));
  C = mix(C, C * vec3(1.03, .985, .95), warm * .8); tone = smoothstep(.40, .80, w + m * .1) * .16;
  // last stars
  if (uDay.z > 0.) { vec2 g = q * 23., c = floor(g), f = fract(g) - .5; float r = fract(sin(dot(c, vec2(12.98, 78.23))) * 43758.5), r2 = fract(r * 57.31), r3 = fract(r * 917.7); vec2 e = abs(f - (vec2(r2, r3) - .5) * .7); C += step(.80, r) * smoothstep(.05, .015, max(e.x, e.y) + min(e.x, e.y) * .6) * smoothstep(.36, .62, y) * uDay.z * (.7 + .3 * sin(uTime * (1. + r2 * 2.) + r * 60.)) * vec3(1., .96, .86); }
  // ice clouds, very high: a dry brush pulled away from the sun
  { float a = atan(s.y + .30, s.x * .80), l = length(s * vec2(.8, 1.) + vec2(0., .30)); vec4 b = texture(uPaperT, vec2(l * .30 + .1, a * .62 + n * .05)), b2 = texture(uNoise, vec2(l * .55, a * .80 + 3.1));
    float k = smoothstep(.44, .72, b2.r + (b2.g - .5) * .35) * smoothstep(.40, .70, b.a * .72 + ng.r * .30) * smoothstep(.19, .36, y) * smoothstep(.95, .55, y); C = mix(C, mix(uGold, vec3(1., .985, .96), .35 + .4 * smoothstep(.3, .7, y)), k * (.42 + .34 * warm)); tone *= 1. - k * .8; line += k * .05; }
  // the sun: hardly any colour of its own, everything around it has it
  if (uSunA.w > 0.) {
    float e = m * .03, halo = exp(-max(d - 1., 0.) * .62) * uSunA.w, ring = exp(-max(d - 1., 0.) * 2.6) * uSunA.w; C = mix(C, uGold, halo * .72); C = mix(C, vec3(1., .96, .82), ring * .80); tone *= 1. - halo;
    float o = smoothstep(1.012, .988, d + e) * uSunA.w; C = mix(C, mix(vec3(1., .985, .93), vec3(1., .90, .66), smoothstep(.1, -1., s.y / R + n)), o); line = mix(line, 0., o) + .42 * smoothstep(.022, .006, abs(d + e - 1.)) * uSunA.w;
  }
  // the real mountains. The sun stands behind them on the right: whatever looks at it is rose and gold, the rest is blue snow
  for (int k = 0; k < 2; k++) {
    float fk = float(k), x = q.x * (k == 0 ? 1.32 : 1.) + (k == 0 ? .37 : 0.), top = -1., px = 0., pw = 1.; vec4 j1 = texture(uNoise, vec2(x * 1.9, .31 + fk * .4)), j2 = texture(uNoise, vec2(x * 6.3, .77 + fk * .2));
    const vec3 P[${PEAKS.length}] = vec3[${PEAKS.length}](${PEAKS.map((p) => `vec3(${p.map((v) => v.toFixed(3)).join(',')})`).join(', ')});
    for (int i = 0; i < ${PEAKS.length}; i++) { float t = 1. - abs(x - P[i].x) / P[i].z; if (t <= 0.) continue; float h = P[i].y * (k == 0 ? .52 : 1.) * pow(t, 1.42) * (1. + .10 * sin(t * 19. + float(i) * 2.)); if (h > top) { top = h; px = P[i].x; pw = P[i].z; } }
    top += (j1.r - .5) * .030 + (j2.r - .5) * .014 - .006; float dd = top - y; if (dd <= 0.) { line += 0.; continue; }
    float e = smoothstep(0., .0018, dd), run = (x - px) / pw, wig = (texture(uNoise, vec2(y * 2.6 + px, .1)).r - .5) * .30 + (texture(uNoise, vec2(y * 9. + px, .6)).r - .5) * .10;
    vec2 sl = vec2(x * 3.2 + (run > wig ? -dd : dd) * 4.6, dd * 2.2 + px); vec4 st = texture(uNoise, sl), sb = texture(uPaperT, sl.yx * vec2(.34, .55));      // strokes that run down with the slope
    float face = smoothstep(-.05, .05, run - wig + (st.r - .5) * .55 + (st.g - .5) * .25), lit = face * (.75 + .25 * smoothstep(.35, .6, sb.a)); lit = mix(lit, smoothstep(.42, .62, st.r), .22);
    vec3 K = mix(uM1, uM0, lit); float rock = smoothstep(.60, .70, st.g * .6 + st.b * .3 + dd * 1.6) * smoothstep(.02, .07, dd); K = mix(K, uM1 * vec3(.62, .64, .78), rock * (.55 - .25 * lit) * (k == 1 ? 1. : .4));
    float mist = smoothstep(.13, .0, y + n * .05) * .92; K = mix(K, mix(uC0, uS0, .5), mist); K = mix(K, mix(uS0, uS1, .5), k == 0 ? .48 : .05); K = mix(K, uGold, .35 * warm * smoothstep(.05, .0, dd) * uSunA.w);
    C = mix(C, K, e); float T = ((1. - lit) * .20 + rock * .20 + .03) * (1. - mist) * (k == 0 ? .5 : 1.); tone = mix(tone, T, e); line *= 1. - e; line += e * smoothstep(.0044, .0014, dd) * smoothstep(.26, .50, ng.r + .12) * (k == 0 ? .34 : .74) + e * smoothstep(.030, .006, abs(run - wig + (st.r - .5) * .5)) * .20 * (1. - mist) * (k == 0 ? .3 : 1.) * smoothstep(.45, .6, sb.a);
  }
  // under the horizon there is always one more bank
  { float k = smoothstep(.004, -.012, y + n * .008); C = mix(C, mix(uC0, uS0, .5), k); tone *= 1. - k; line *= 1. - k; }
  C *= 1. + (pp.b - .5) * .10; tone = 1. - (1. - tone) * (1. - .80 * clamp(line, 0., 1.)); C *= mix(vec3(1.), vec3(.40, .42, .58), clamp(line, 0., 1.) * .60);
  oA = vec4(mix(vec3(1.), C, uFront.w * smoothstep(-250., 60., frontAt(q))), tone); oB = vec4(24. / 400., 0., frontAt(q), 0.);
}`;

const CVERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 bank; out vec3 vW; flat out vec4 vB; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vW = position; vB = bank; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const CFRAG = COMMON + /* glsl */ `
in vec3 vW; flat in vec4 vB;     // bank: number, height, size of a cloud, distance
uniform vec4 uPuff[4];           // something has fallen in: x, z, age (seconds), size
float crowns(float x, float s) {
  float c = floor(x), h = 0.;
  for (int i = -1; i <= 1; i++) { float k = c + float(i), a = h11(k + s), b = h11(k + s + 37.), r = .52 + .26 * a, d = x - k - .5 - (b - .5) * .46; h = max(h, sqrt(max(r * r - d * d, 0.)) * (.60 + .55 * b)); }
  return h;
}
void main() {
  float f = vB.x, s = vB.z, dx = uDay.y * (2.2 - f * .2), x = vW.x + dx * s, u = x / s + f * 5.31; vec2 q = sheet(vW - uEye);
  float t = textureLod(uNoise, vec2(x * .021 / (s * .20) + f * .213, .31 + f * .13), 0.).r, big = smoothstep(.34, .68, t);
  float hi = crowns(u, f * 17.), lo = crowns(u * 2.7 + 3., f * 17. + 5.), sm = crowns(u * 6.3 + 1.7, f * 11. + 2.);
  float top = vB.y + s * (.10 + 1.05 * big) * (hi * .72 + lo * .30 + sm * .07) * .62, puff = 0.;
  if (f < 1.5) for (int i = 0; i < 4; i++) { vec4 p = uPuff[i]; if (p.w <= 0.) continue; float a = p.z, e = (vW.x - p.x) / (p.w * (.7 + a * .9)); float g = p.w * 1.3 * smoothstep(0., .16, a) * exp(-a * 1.5); puff = max(puff, g * sqrt(max(1. - e * e, 0.)) * (.8 + .4 * crowns(vW.x * 1.6 + float(i) * 3., 7.))); }
  top += puff; float d = (top - vW.y) / s, dd = top - vW.y; if (dd < -.004 * vB.w * .06) discard;
  vec4 nz = texture(uNoise, vec2(x, vW.y * 1.7) / s * .16 + f * .31), ng = texture(uNoise, vec2(x, vW.y * 1.5) / s * .62 + f * .17); float n = nz.r - .5, m = nz.g - .5, warm = exp(-abs(q.x - uSunA.x) * 1.5) * uSunA.w, near = smoothstep(5.5, 0., f);
  float side = (lo - .55) * .45 + (hi - .6) * .35, deep = d * 1.35;
  // lit from behind: a burning rim, a cream back, a blue belly, and the belly melts into the next bank
  vec3 K = mix(uC0, uC1, smoothstep(.05, .50, deep + n * .42 - side * .4)); K = mix(K, uC2, smoothstep(.40, 1.15, deep + n * .55 - side * .3) * (.70 + .25 * near)); K = mix(K, mix(uC0, uS0, .45), smoothstep(1.0, 2.1, deep + m * .5) * (.86 - .20 * near));
  K = mix(K, uGold, warm * exp(-deep * 7.) * .95 + .20 * exp(-deep * 11.)); K = mix(K, vec3(1., .975, .90), warm * exp(-deep * 22.) * .7); K = mix(K, mix(uS0, uC0, .5), (1. - near) * .52);
  float in2 = dd - s * (.10 + .20 * (1. - lo) * big), w1 = fwidth(vW.y) , T = (smoothstep(.08, .62, deep + n * .4 - side * .3) * .13 + smoothstep(.45, 1.0, deep + n * .5) * .13) * smoothstep(2.3, 1.1, deep) * (.35 + .65 * near);
  float br = smoothstep(.22, .50, ng.g + .13), ln = smoothstep(w1 * (1.1 + 1.3 * near + 1.6 * ng.r), w1 * .3, abs(dd - w1 * .4)) * br, arc = smoothstep(w1 * (1.0 + .8 * near), w1 * .2, abs(in2)) * smoothstep(.50, .62, ng.r + .05 * near) * big * near;
  float line = ln * (.42 + .42 * near) + arc * .42, tone = 1. - (1. - T) * (1. - .80 * line); K *= 1. + (texture(uPaperT, vec2(x, vW.y) / s * .9).b - .5) * .08; K *= mix(vec3(1.), vec3(.42, .44, .60), line * .55);
  float fl = frontAt(q); oA = vec4(mix(vec3(1.), K, uFront.w * smoothstep(-250., 60., fl)), tone); oB = vec4(24. / vB.w, 0., fl, 0.);
}`;

/** Pigments before the sun (0) and when it stands over the last cloud (1). s: the sky from the clouds upwards, c: crown, body and belly of a cloud, m: snow in the light and in the shade. */
const HOURS = [
  { s: ['#ffdcae', '#f6b48e', '#d99aa8', '#8f92c4', '#4f74b4'], c: ['#f7dcd2', '#c9b3cf', '#8794c4'], m: ['#f2b9a2', '#7f8fc2'], g: '#ffc98a' },
  { s: ['#fff0c9', '#ffd59c', '#f6b9a4', '#a9b9de', '#6a9fd8'], c: ['#fffaf0', '#f3d9cf', '#a7b4dc'], m: ['#ffe2bf', '#92a8d8'], g: '#ffd98a' },
] as const;

export class Sky {
  readonly back: Mesh; readonly sea: Mesh; now = 0;
  private readonly u: Record<string, IUniform>; /** x, -, age, size of the last four things that fell in. */ private readonly puffs = new Float32Array(16); private next = 0;
  constructor(readonly ctx: SceneCtx) {
    const v4 = (...a: [number, number, number, number]) => ({ value: new Vector4(...a) }), v3 = () => ({ value: new Vector3() });
    this.u = { ...U, uSunA: v4(SUN_AZ / UNIT, 0, 0.066, 1), uDay: v4(0, 0, 1, 0), uFront: v4(0.6, 0, 9, 1), uPuff: { value: this.puffs }, uGold: v3() }; for (let i = 0; i < 5; i++) this.u[`uS${i}`] = v3(); for (let i = 0; i < 3; i++) this.u[`uC${i}`] = v3(); for (let i = 0; i < 2; i++) this.u[`uM${i}`] = v3();
    const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setIndex([0, 1, 2]);
    this.back = ctx.mesh(new Mesh(tri, ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, blending: NoBlending, side: 2 })))); this.back.frustumCulled = false; this.back.renderOrder = 99; this.back.name = 'backdrop';
    const pos: number[] = [], bank: number[] = [], idx: number[] = []; BANKS.forEach(([d, y, s], i) => { const z = EYE_Z - d, w = d * 1.25, lo = y - d * 0.20 - 3, hi = y + s * 1.25 + (i < 2 ? 2.6 : 0), v = pos.length / 3; for (const [a, b] of [[-w, lo], [w, lo], [w, hi], [-w, hi]]) { pos.push(a, b, z); bank.push(i, y, s, d); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('bank', new BufferAttribute(new Float32Array(bank), 4)); g.setIndex(idx);
    this.sea = ctx.mesh(new Mesh(g, ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, vertexShader: CVERT, fragmentShader: CFRAG, blending: NoBlending, side: 2 })))); this.sea.frustumCulled = false; this.sea.renderOrder = 98; this.sea.name = 'clouds'; this.hour(0);
  }
  /** Something has fallen into the clouds. */
  puff(x: number, size: number): void { const o = (this.next = (this.next + 1) & 3) * 4, p = this.puffs; p[o] = x; p[o + 2] = 0.001; p[o + 3] = size; }
  /** 0 = before the sun, 1 = over the last cloud. */
  hour(k: number): void {
    this.now = k; const a = HOURS[0], b = HOURS[1], u = this.u, col = (n: string, x: string, y: string): void => { const p = rgb(x), q = rgb(y); (u[n].value as Vector3).set(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); };
    for (let i = 0; i < 5; i++) col(`uS${i}`, a.s[i], b.s[i]); for (let i = 0; i < 3; i++) col(`uC${i}`, a.c[i], b.c[i]); for (let i = 0; i < 2; i++) col(`uM${i}`, a.m[i], b.m[i]); col('uGold', a.g, b.g);
    const s = u.uSunA.value as Vector4; s.y = -0.075 + 0.185 * k; s.w = Math.min(1, 0.25 + k * 1.5); (u.uDay.value as Vector4).x = k; (u.uDay.value as Vector4).z = Math.max(0, 0.8 - k * 2.2);
  }
  /** Where the sun stands, radians above the horizon. */ get sun(): number { return (this.u.uSunA.value as Vector4).y * UNIT; }
  from(az: number, el: number): void { const f = this.u.uFront.value as Vector4; f.x = az / UNIT; f.y = el / UNIT; }
  wet(k: number): void { const f = this.u.uFront.value as Vector4; f.z = k >= 1 ? 9 : k <= 0 ? -3 : k * 2.9 - 0.1; f.w = 1; }
  update(dt: number): void { (this.u.uDay.value as Vector4).y += dt * 0.0035; const p = this.puffs; for (let o = 0; o < 16; o += 4) if (p[o + 3] > 0) { p[o + 2] += dt; if (p[o + 2] > 4) p[o + 3] = 0; } }
}
