/**
 * What lies behind the weather house: a storm that covers everything, a black mountain behind it, and a road with a hundred lamps up to a star.
 *
 *   sky.hole(i)   0..1  a hole in the clouds above doll i: night, and one star in it. In a white world these are the first spots of colour
 *   sky.calm      0..1  the storm has gone; what is left of it stands far away on the left, and somebody works in it
 *   sky.breath(k)       far lightning: one slow breath of light in the clouds, never a flash
 *   sky.run       0..1  how far the light has got on the road up there
 */
import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NoBlending, RawShaderMaterial, Vector3, Vector4 } from 'three';
import { FX_HIDE, GLOBALS, PIGMENT } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { V2, V3 } from '../kit/geo';
import { DOLLS, EYE, FAR, HOLES, POLES, ground, ROAD, SHOTS, STAR } from './a2e.plan';

const R = 150, N = ROAD.length;
/** Where a point of the picture `main` lies behind everything: around, up. */
function behind(x: number, y: number): V2 {
  const s = SHOTS.main, p = (s.pitch * Math.PI) / 180, d = s.frame[1] / 2 / Math.tan((s.fov * Math.PI) / 360), cx = s.look[0], cy = s.look[1] + d * Math.sin(p), cz = s.look[2] + d * Math.cos(p);
  const dx = x - cx, dy = y - cy, dz = -cz; let t = 1; for (let k = 0; k < 24; k++) { const X = cx + dx * t - EYE[0], Z = cz + dz * t - EYE[2]; t += (R - Math.sqrt(X * X + Z * Z)) / Math.sqrt(dx * dx + dz * dz); }
  const X = cx + dx * t - EYE[0], Y = cy + dy * t - EYE[1], Z = cz + dz * t - EYE[2], l = Math.sqrt(X * X + Z * Z); return [Math.atan2(X, -Z), Y / l];
}
/** The same spot as a place in the world, a little in front of the painted sky. */
export function far(p: V2, r = FAR): V3 { return [EYE[0] + Math.sin(p[0]) * r, EYE[1] + p[1] * r, EYE[2] - Math.cos(p[0]) * r]; }

const VERT = GLOBALS + /* glsl */ `
in vec3 position; out vec3 vD; out float vDep; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uFrom;
void main() { vD = position - uFrom; vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec3 vD; in float vDep;
uniform vec4 uHole[${DOLLS}];   // around, up, how far open, seed
uniform vec4 uSkyA;     // calm, light in the clouds, where it is (around, up)
uniform vec4 uSkyB;     // run of the lamps, colour of the mountain, wind on the clouds, the last star
uniform vec4 uRoad[${N}];  // around, up, share of the way
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float fbm(vec2 p) { return textureLod(uNoise, p, 0.).r * .55 + textureLod(uNoise, p * 2.3 + .31, 0.).g * .30 + textureLod(uNoise, p * 5.1 + .77, 0.).r * .15; }
float stars(vec2 p, float cell, float keep, float size) { vec2 q = p / cell, c = floor(q); vec2 h = vec2(h21(c), h21(c + 7.7)); vec2 d = (q - c - .5 - (vec2(h.y, h21(c + 3.1)) - .5) * .7) * cell; float r = length(d), tw = .7 + .3 * sin(uTime * (.8 + 2. * h.y) + h.x * 60.); return step(h.x, keep) * smoothstep(size, size * .3, r) * tw; }
// how high the mountain is at this place: a long back, a broad shoulder, and the summit far up on the right
float ridge(float x) { float n = texture(uNoise, vec2(x * 1.7, .37)).r - .5, m = texture(uNoise, vec2(x * 6.1, .81)).g - .5;
  float d = x - .302, side = d < 0. ? -d * 1.12 + d * d * 1.7 : d * 1.62 - d * d * .9, peak = .332 - side - .010 * sin(x * 95.) * smoothstep(.01, .06, abs(d));
  float top = .150 * exp(-pow((x - .135) / .105, 2.)) + .050 * exp(-pow((x - .02) / .20, 2.)) + .060 * exp(-pow((x + .34) / .16, 2.)) + .030 * exp(-pow((x + .14) / .10, 2.)); return max(top, peak) + (n * .034 + m * .014) * smoothstep(.0, .05, abs(d)); }
void main() {
  float l = length(vD.xz); vec2 p = vec2(atan(vD.x, -vD.z), vD.y / l); float px = fwidth(p.y) + 1e-5;
  vec4 nz = texture(uNoise, p * vec2(1.1, 1.6) + .13), nf = texture(uNoise, p * vec2(7.1, 9.6) + .5), pp = texture(uPaperT, p * vec2(1.9, 5.));
  float calm = uSkyA.x, run = uSkyB.x;
  // ── the night
  float y = p.y + (nz.r - .5) * .08;
  vec3 C = mix(vec3(.225, .270, .520), vec3(.085, .125, .330), smoothstep(-.02, .20, y)); C = mix(C, vec3(.030, .045, .165), smoothstep(.12, .48, y));
  C += vec3(.30, .13, .22) * smoothstep(.13, -.04, y) * .55 * calm;                                   // a last breath of violet over the valley
  float band = exp(-pow((p.x + .10 - (p.y - .12) * 1.15) / .085, 2.)) * (.45 + .9 * nz.g); C += (vec3(.13, .15, .27) * band + vec3(.10, .05, .12) * band * band) * smoothstep(.0, .14, y) * .75;
  float S = stars(p, .0125, .26 + .4 * band, 1.7 * px) * .75 + stars(p + 3.7, .031, .34, 2.3 * px) + stars(p + 9.1, .083, .42, 3.4 * px) * 1.3; vec3 Sc = mix(vec3(.80, .88, 1.), vec3(1., .90, .70), step(.6, nf.r));
  C += Sc * S * smoothstep(.0, .10, y);
  // ── the storm: three rows of clouds with dry edges, blown to the left
  vec2 w = vec2(uSkyB.z, 0.); vec2 q = p * vec2(1.35, 2.6);
  float a = fbm(q * vec2(.62, .8) + w * .6), b = fbm(q * vec2(1.25, 1.5) + w + 4.3), c = fbm(q * vec2(2.4, 2.6) + w * 1.6 + 1.7), body = a * .5 + b * .33 + c * .17;
  float roll = abs(fract(body * 6.5 + p.y * 1.3) - .5) * 2., edge = smoothstep(.80, .98, roll);
  vec3 K = mix(vec3(.235, .275, .400), vec3(.455, .500, .640), smoothstep(.36, .62, body)); K = mix(K, vec3(.120, .140, .245), smoothstep(.50, .36, b) * .7); K *= mix(1., .80, smoothstep(.10, .45, p.y)); K = mix(K, vec3(.70, .74, .86), edge * smoothstep(.40, .60, body) * .28);
  float ktone = .10 + .34 * smoothstep(.55, .38, body) + .16 * smoothstep(.52, .40, b) + edge * .10;
  float flash = uSkyA.y * exp(-dot((p - uSkyA.zw) * vec2(1., 1.6), (p - uSkyA.zw) * vec2(1., 1.6)) * 42.); K += vec3(.55, .50, .62) * flash * (.45 + .8 * body);
  // holes: round, with a torn edge that shines where the light comes in
  float open = -1.; vec3 glint = vec3(0.); float rim = 0.;
  for (int i = 0; i < ${DOLLS}; i++) { vec4 h = uHole[i]; if (h.z < .001) continue; vec2 d = (p - h.xy) * vec2(1., 1.06); float r = length(d) + (nf.g - .5) * .010 + (nz.b - .5) * .012, o = h.z * .0205 * (1. + .25 * h.w) - r; open = max(open, o); rim = max(rim, smoothstep(.0100, .0, abs(o + .002)) * min(1., h.z * 2.));
    vec2 e = abs(p - h.xy - vec2(.004, .006) * (h.w * 4. - 2.)); float st = max(smoothstep(4.6 * px, 1.2 * px, length(e)), max(smoothstep(22. * px, 0., e.x + e.y * 7.), smoothstep(22. * px, 0., e.y + e.x * 7.))); glint += vec3(1., .95, .80) * (st * 1.35 + exp(-length(p - h.xy - vec2(.004, .006) * (h.w * 4. - 2.)) * 130.) * .28) * smoothstep(.45, .9, h.z) * (.85 + .15 * sin(uTime * 2. + h.w * 40.)); }
  // when all of them are open the sky tears from there, and only his own cloud stays: a tower far away on the left, where he works
  vec2 tq = p - vec2(-.268, .085); float tower = .150 - length(tq * vec2(.92, 1.0 + .7 * step(tq.y, 0.))) + (body - .5) * .24 + (b - .5) * .10; float left = smoothstep(-.02, .03, tower) * smoothstep(-.10, .00, p.y + .06);
  float torn = calm * 1.9 - .45 - body * .9 - abs(p.x + .16) * .55; float hole = max(open, calm > .002 ? torn * .06 : -1.);
  float cover = 1. - smoothstep(-.004, .006, hole); float mine = calm * left * (1. - cover);
  vec3 T = mix(vec3(.130, .120, .275), vec3(.430, .400, .610), smoothstep(.40, .66, body + tq.y * .9)); T += vec3(.95, .74, .46) * flash * 1.1 + vec3(.35, .22, .40) * flash; T = mix(T, vec3(.80, .74, .86), edge * .22 * smoothstep(.0, .12, tq.y + .05));
  vec3 sky = mix(C + glint * .9, T, mine); float tone = mine * (.10 + .26 * smoothstep(.55, .42, body)) + S * 0.;
  sky = mix(sky, K, cover); tone = mix(tone, ktone, cover); sky = mix(sky, vec3(.86, .88, .95), rim * (1. - calm) * .75); tone *= 1. - rim * .8;
  // thin scarves of cloud that stay behind
  float veil = smoothstep(.56, .70, fbm(p * vec2(1.1, 5.2) + w * .4 + 8.)) * smoothstep(.0, .10, p.y) * smoothstep(.42, .20, p.y) * calm * (1. - cover); sky = mix(sky, vec3(.330, .345, .560), veil * .30);
  // ── the mountain: black, with snow above, and its feet in the mist
  float H = ridge(p.x), up = p.y - H, on = smoothstep(px, -px, up); float mcov = on * mix(smoothstep(.30, .02, p.y) * .55, 1., calm);
  float fold = texture(uNoise, vec2(p.x * 3.1 + p.y * 1.4, p.y * 1.2 + .2)).g, gully = texture(uNoise, vec2(p.x * 11. - p.y * 5., p.y * 3.2)).r, snowy = smoothstep(.150, .245, p.y + (fold - .5) * .10 + (gully - .5) * .05);
  vec3 M = mix(vec3(.050, .062, .160), vec3(.090, .105, .245), smoothstep(.42, .60, fold)); M = mix(M, vec3(.255, .300, .520), snowy * smoothstep(.40, .56, gully) * .95); M = mix(M, vec3(.480, .540, .780), snowy * smoothstep(.55, .70, gully) * smoothstep(.0, -.05, up) * .7);
  float trees = texture(uNoise, vec2(p.x * 34., p.y * 13.)).g, wood = smoothstep(.17, .06, p.y + (fold - .5) * .12); M = mix(M, vec3(.022, .032, .092), wood * smoothstep(.42, .60, trees) * .85);
  float mist = smoothstep(.055, -.045, p.y + (nz.g - .5) * .05); M = mix(M, vec3(.300, .325, .560), mist * .82); M += vec3(.52, .62, .90) * smoothstep(-3.2 * px, 0., up) * .30 * smoothstep(.06, .2, p.y);
  float mtone = .52 - .34 * snowy * smoothstep(.40, .56, gully) - .10 * smoothstep(.42, .60, fold); mtone = mix(mtone, .05, mist * .9) + smoothstep(-2.4 * px, 0., up) * .3;
  // the road, and what its lamps do to the snow beside it
  float best = 9., share = 0.; if (p.x > .20 && p.x < .38 && p.y > .05) for (int i = 1; i < ${N}; i++) { vec4 A = uRoad[i - 1], B = uRoad[i]; vec2 d = B.xy - A.xy, e = p - A.xy; float t = clamp(dot(e, d) / dot(d, d), 0., 1.), r = length((e - d * t) * vec2(1., 1.35)); if (r < best) { best = r; share = mix(A.z, B.z, t); } }
  float thin = mix(.0050, .0016, share), lit = smoothstep(.0, .012, run - share) * step(.0005, run); M = mix(M, vec3(.200, .225, .420), smoothstep(thin, thin * .5, best) * .75 * (1. - mist * .5) * calm); mtone *= 1. - smoothstep(thin, thin * .5, best) * .6 * calm;
  M += vec3(1., .58, .24) * lit * (exp(-best / (.0050 - .0026 * share)) * .20 + exp(-best / .022) * .10) * (.6 + .8 * gully);
  sky = mix(sky, M, mcov); tone = mix(tone, mtone, mcov);
  { vec2 e = abs(p - vec2(${STAR[0].toFixed(3)}, ${STAR[1].toFixed(3)})); float k = uSkyB.w, st = max(smoothstep(6. * px, 1.5 * px, length(e)), max(smoothstep(34. * px * k, 0., e.x + e.y * 9.), smoothstep(34. * px * k, 0., e.y + e.x * 9.))); sky += vec3(1., .90, .66) * k * (st + exp(-length(e) * 42.) * .38); }
  sky *= 1. + (pp.b - .5) * .10;
  // colour: inside the holes from the beginning, later everywhere
  float n2 = (nz.g - .5) * .5 + (nf.r - .5) * .25, all = calm <= 0. ? -900. : calm >= 1. ? 900. : (calm * 1.75 - .30 - abs(p.x + .16) * .9 - p.y * .4 - n2 * .5) * 460.;
  float flood = max(all, open * 9000. + 14.);
  oA = vec4(sky, tone * (1. - .25 * calm)); oB = vec4(24. / vDep, 0., clamp(flood, -900., 900.), 0.);
}`;

// ── lamps: small discs that burn, each with soft light around it. One draw call for all hundred of them
const LAMP_V = /* glsl */ `
precision highp float; in vec3 position; in vec4 iP; in vec2 iT; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uSkyB; uniform float uTime; uniform float uCough; out vec2 vP; out vec2 vK; out float vDep;
void main() { float t = iT.x, past = uSkyB.x - t, on = smoothstep(0., .004, past) * step(.0005, uSkyB.x), pop = on * exp(-max(past, 0.) * 46.) * step(uSkyB.x, .9995); on = max(on * (.90 + .10 * sin(uTime * (1.7 + iT.y * 3.) + iT.y * 50.)), uCough * step(t, .006));
  vP = position.xy; vK = vec2(on, pop); vec4 v = viewMatrix * vec4(iP.xyz, 1.); vDep = -v.z - .3; v.xy += position.xy * iP.w * (1. + 1.1 * pop) * step(.003, on); gl_Position = projectionMatrix * v; }`;
const LAMP_F = `precision highp float;` + FX_HIDE + `in vec2 vP; in vec2 vK; in float vDep; layout(location = 0) out vec4 o;` + /* glsl */ `
void main() { float r = length(vP), a = max(0., 1. - r); if (a <= 0. || hiddenAt(vDep)) discard; float core = smoothstep(.150, .085, r), g = a * a * (.30 + .70 * a); vec3 c = mix(vec3(1., .58, .20) * g * .62, vec3(1., .93, .72) * 1.05, core); float k = vK.x + vK.y * .8; o = vec4(c * min(k, 1.5), clamp(core + g * .30, 0., 1.) * min(k, 1.)); }`;

export class Sky {
  readonly mesh: Mesh; readonly lamps: Mesh; readonly holes = new Float32Array(DOLLS * 4); private readonly A = new Vector4(0, 0, -0.27, 0.10); private readonly B = new Vector4(0, 1, 0, 0); readonly cough = { value: 0 };
  /** Height of every lamp on the scale, 0..1 along the way: for the notes. */ readonly n: number; private drift = 0; private glow = 0; private wind = 1;
  constructor(readonly ctx: SceneCtx) {
    const g = ctx.geo(410); g.sheet(28, 1, (a, b) => { const q = (a - 0.5) * 2.7; return [EYE[0] + Math.sin(q) * R, -46 + b * 190, EYE[2] - Math.cos(q) * R]; }, { kind: 'sky', id: 0 });
    HOLES.forEach(([x, y], i) => { const p = behind(x, y); this.holes[i * 4] = p[0]; this.holes[i * 4 + 1] = p[1]; this.holes[i * 4 + 3] = ((i * 37) % 11) / 11; });
    // the way, measured: near poles first, then the road over there
    const pts: V3[] = [], size: number[] = []; for (const [x, z] of POLES) { pts.push([x - 0.32, ground(x, z) + 3.05, z + 0.1]); size.push(1.45); }
    const len = ROAD.map(() => 0); for (let i = 1; i < N; i++) len[i] = len[i - 1] + Math.sqrt((ROAD[i][0] - ROAD[i - 1][0]) ** 2 + (ROAD[i][1] - ROAD[i - 1][1]) ** 2); const all = len[N - 1], count = 58;
    for (let k = 0; k < count; k++) { const s = 1 - Math.pow(1 - (k + 0.4) / count, 1.18), d = s * all; let i = 1; while (i < N - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1]), q: V2 = [ROAD[i - 1][0] + (ROAD[i][0] - ROAD[i - 1][0]) * t, ROAD[i - 1][1] + (ROAD[i][1] - ROAD[i - 1][1]) * t + 0.0024]; pts.push(far(q)); size.push(2.35 - 1.0 * s); }
    this.n = pts.length; const share = (k: number): number => (k + 0.5) / pts.length, road = new Float32Array(N * 4); for (let i = 0; i < N; i++) { road[i * 4] = ROAD[i][0]; road[i * 4 + 1] = ROAD[i][1]; const s = len[i] / all; road[i * 4 + 2] = (POLES.length + (1 - Math.pow(1 - s, 1 / 1.18)) * count) / pts.length; }
    const uniforms = { ...U, uFrom: { value: new Vector3(...EYE) }, uHole: { value: this.holes }, uSkyA: { value: this.A }, uSkyB: { value: this.B }, uRoad: { value: road } };
    this.mesh = ctx.add(g, { shadow: false, material: ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms, blending: NoBlending, side: 2 })) }); this.mesh.renderOrder = 99;
    const q = new InstancedBufferGeometry(), P = new Float32Array(pts.length * 4), T = new Float32Array(pts.length * 2); pts.forEach((p, i) => { P.set([p[0], p[1], p[2], size[i]], i * 4); T.set([share(i), ((i * 61) % 97) / 97], i * 2); });
    q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('iP', new InstancedBufferAttribute(P, 4)); q.setAttribute('iT', new InstancedBufferAttribute(T, 2)); q.instanceCount = pts.length;
    this.lamps = new Mesh(q, ctx.own(fxMaterial(LAMP_V, LAMP_F, { uSkyB: { value: this.B }, uCough: this.cough, uTime: U.uTime, ...ctx.app.pipe.fxUniforms }))); this.lamps.frustumCulled = false; ctx.mesh(this.lamps, 'fx');
    ctx.onUpdate((dt) => { this.drift += dt * (0.004 + 0.030 * this.wind); this.B.z = this.drift; this.glow *= Math.exp(-dt * 1.25); this.A.y += (this.glow - this.A.y) * Math.min(1, dt * 5); });
  }
  hole(i: number, k: number): void { this.holes[i * 4 + 2] = k; }
  get calm(): number { return this.A.x; } set calm(k: number) { this.A.x = k; }
  /** 0 = still, 1 = storm: how fast the clouds go. */ set blow(k: number) { this.wind = k; }
  get run(): number { return this.B.x; } set run(k: number) { this.B.x = k; }
  get star(): number { return this.B.w; } set star(k: number) { this.B.w = k; }
  /** One slow breath of light in the clouds. x, y: around, up. */
  breath(k = 1, x = -0.27, y = 0.10): void { this.glow = Math.max(this.glow, k); this.A.z = x; this.A.w = y; }
}
