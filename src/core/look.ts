/**
 * LOOK — every shader that decides how the game looks lives here, and only here.
 *   WORLD_VERT / WORLD_FRAG   surfaces: light bands, shadows, the reveal flood, wind, water, snow cover, fog
 *   POST_FRAG                 the print: ink outlines, sky, paper, bloom, grading, the ink wipe between scenes
 *   NOISE_FRAG                the tileable paper/ink texture, baked once at start-up on the GPU
 * Everything else in src/core is plumbing and does not care what these draw.
 *
 * G-buffer contract (what POST_FRAG can read):
 *   tCol  rgb = surface colour (display space, already lit), a = how much it glows
 *   tNrm  rg = octahedral world normal, b = object id / 255, a = ink: how strong its outline is
 *   tDepth  hardware depth
 */

/** Shared by the world shaders: uniforms that are the same for every object. */
const GLOBALS = /* glsl */ `
precision highp float;
precision highp int;
uniform float uTime;
uniform vec4 uWind;      // xz = direction, y = strength 0..1, w = gust clock
uniform vec3 uSun;       // direction towards the light
uniform vec3 uEye;       // camera position
uniform vec3 uFwd;       // camera forward
`;

export const WORLD_VERT = /* glsl */ `
in vec3 position; in vec3 normal; in vec4 color; in vec4 aux;
#ifdef INST
in mat4 instanceMatrix; in vec4 iaux;   // iaux: word channel (255 = keep), phase, brightness (128 = 1), id shift
#endif
#ifdef PUPPET
in vec4 bone; uniform highp sampler2D uJoints;
#endif
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uRev[64]; uniform vec4 uRevX[64];
uniform mat4 uShS; uniform mat4 uShD;
out vec4 vCol; out vec3 vN; out vec4 vWp; out vec4 vRev; out vec4 vRevX; out vec4 vAux; out vec3 vS; out vec3 vD;
//#HEAD
mat4x3 jointAt(float j, int row) {
#ifdef PUPPET
  int x = int(j + .5) * 3;
  vec4 a = texelFetch(uJoints, ivec2(x, row), 0), b = texelFetch(uJoints, ivec2(x + 1, row), 0), c = texelFetch(uJoints, ivec2(x + 2, row), 0);
  return transpose(mat3x4(a, b, c));
#else
  return mat4x3(1.);
#endif
}
void main() {
  vec4 col = color, ax = aux;
  vec3 p = position, n = normal;
  float phase = 0.;
#ifdef PUPPET
  int row = int(modelMatrix[3][0] + .5);
  mat4x3 J = jointAt(bone.x, row);
  if (bone.z > .5) { float w = bone.z / 255.; mat4x3 K = jointAt(bone.y, row); J = J * (1. - w) + K * w; }
  vec3 wp = J * vec4(p, 1.); n = mat3(J) * n;
#else
#ifdef INST
  p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;
  if (iaux.x < 254.5) ax.x = iaux.x;
  col.rgb *= iaux.z / 128.; phase = iaux.y * .0246;
  if (ax.w > .5) ax.w = mod(ax.w - 1. + iaux.w, 255.) + 1.;
#endif
  vec3 wp = (modelMatrix * vec4(p, 1.)).xyz; n = mat3(modelMatrix) * n;
#endif
  n = normalize(n);

  // Wind: a slow lean, a gust that travels across the scene, and leaf flutter.
  float sw = ax.y / 255.;
  if (sw > 0.) {
    float along = dot(wp.xz, uWind.xz);
    float gust = .5 + .5 * sin(uWind.w * 1.1 - along * .35 + sin(uWind.w * .37 + wp.x * .11) * 2.);
    float lean = uWind.y * (.35 + .65 * gust);
    float fl = sin(uTime * 5.3 + phase + dot(wp, vec3(2.1, 1.3, 1.7))) * .35 + sin(uTime * 2.1 + phase + dot(wp, vec3(.9, .4, 1.1))) * .65;
    wp.xz += uWind.xz * sw * (lean * .55 + fl * .10 * (.3 + uWind.y));
    wp.y += sw * fl * .05 * (.3 + uWind.y) - sw * lean * .10;
  }

  // Reveal: constants per word channel; the wave front lifts the ground a little as it passes.
  int ch = int(ax.x + .5);
  vRev = uRev[ch]; vRevX = uRevX[ch];
  if (vRevX.w > .002) {
    float q = (distance(wp, vRev.xyz) - vRev.w) / (.7 + vRev.w * .06);
    wp.y += vRevX.w * .22 * exp(-q * q) * smoothstep(0., .8, wp.y + .6);
  }
//#VERT
  vCol = col; vN = n; vAux = ax;
  vWp = vec4(wp, dot(wp - uEye, uFwd));
  vec4 so = vec4(wp + n * .035, 1.);
  vS = (uShS * so).xyz; vD = (uShD * so).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;

export const WORLD_FRAG = /* glsl */ `
precision highp sampler2DShadow;
in vec4 vCol; in vec3 vN; in vec4 vWp; in vec4 vRev; in vec4 vRevX; in vec4 vAux; in vec3 vS; in vec3 vD;
uniform sampler2D uNoise; uniform sampler2DShadow uShadowS; uniform sampler2DShadow uShadowD;
uniform vec3 uLight; uniform vec3 uShade; uniform vec3 uPaper; uniform vec3 uInk;
uniform vec4 uFog;       // rgb, a = strength at full distance
uniform vec4 uAir;       // fog near, fog far (metres behind the look plane), mist amount, mist top
uniform float uLook;     // distance from the camera to the look plane
uniform vec4 uLeaf;      // season tint for foliage, a = amount
uniform vec4 uSky;       // night, snow cover, glow, spare
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oNrm;
//#HEAD
vec2 oct(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 s = vec2(n.x >= 0. ? 1. : -1., n.z >= 0. ? 1. : -1.); return (n.y >= 0. ? n.xz : (1. - abs(n.zx)) * s) * .5 + .5; }
float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }

void main() {
  vec3 wp = vWp.xyz, N = normalize(vN), an = abs(N);
  int kind = int(vAux.z + .5);
  float alpha = 1., emit = 0., inkAmt = 1.;
  vec2 uv = an.y > .62 ? wp.xz : (an.x > an.z ? wp.zy : wp.xy);
  vec4 nA = texture(uNoise, uv * .13);          // r fibre grain, g blotches, b clouds, a brush streaks
  vec4 nB = texture(uNoise, uv * .031 + .37);
  vec3 base = vCol.rgb;
  float ao = vCol.a;

  // --- surface kinds
  if (kind == 1) { base = mix(base, uLeaf.rgb * (.55 + .75 * luma(base)), uLeaf.a); inkAmt = .8; }
  float snow = kind == 2 || kind == 3 || kind == 12 ? 0. : uSky.y * smoothstep(.45, .7, N.y + (nA.g - .5) * .5);
  base = mix(base, vec3(.95, .96, .985), snow);

  // --- light in flat bands with a hand-cut edge
  float wob = (nA.g - .5) * .16 + (nB.b - .5) * .1;
  vec3 so = vec3((nA.g - .5) * .0016, (nB.g - .5) * .0016, 0.);
  float sh = texture(uShadowS, clamp(vS + so, 0., 1.));
  if (abs(vD.x - .5) < .5 && abs(vD.y - .5) < .5 && vD.z < 1.) sh = min(sh, texture(uShadowD, vD));
  float nl = dot(N, uSun);
  float lit = smoothstep(-.015, .015, nl - .06 + wob * .5) * sh;
  float hi = smoothstep(-.03, .03, nl - .72 + wob);
  float deep = 1. - smoothstep(.45, .6, ao + wob * .8);

//#SURFACE
  // --- the named world: flat pigment, tinted shade, streaks of the printer's brush
  vec3 full = base * mix(uShade, uLight, lit);
  full *= 1. + hi * lit * .07;
  full = mix(full, full * uShade, deep * .75);
  full *= 1. + (nA.a - .5) * .10 + (nB.g - .5) * .10;
  if (kind == 2) {
    float w = texture(uNoise, wp.xz * vec2(.035, .16) + vec2(uTime * .012, uTime * .03)).a + (nB.b - .5) * .3;
    full = mix(full * .94, full * 1.05 + .16, smoothstep(.60, .63, w));
    inkAmt = .7;
  }
  if (kind == 3) { emit = mix(.25, 1., uSky.x) * vCol.a; full = mix(full, base * 1.06, .55 + .45 * uSky.x); }

  // --- the unnamed world: paper, a grey wash, hatching in the shade
  float hatch = smoothstep(.36, .5, abs(fract((uv.x + uv.y) * 2.6 + (nA.g - .5) * .5) - .5) + (nA.r - .5) * .22);
  float wash = 1. - (1. - lit) * (.13 + .05 * nB.g) - deep * .12;
  vec3 blank = uPaper * wash * (1. + (nA.a - .5) * .05);
  blank = mix(blank, mix(uPaper, uInk, .42), (1. - lit) * (1. - snow) * hatch * .30);

  // --- the flood
  float soft = max(abs(vRevX.x), .05);
  float dist = distance(wp, vRev.xyz) + (nA.g - .5) * soft * 1.3 + (nB.b - .5) * soft * 1.6;
  float k = smoothstep(0., 1., (vRev.w - dist) / soft);
  if (vRevX.x < 0.) k = 1. - k;
  float wet = k * (1. - k) * 4.;
  k *= vRevX.y;
  vec3 c = mix(blank, full, k);
  c = mix(c, c * mix(uPaper, base, .8) * .82, wet * .6);     // pigment gathers at the wet front
  emit *= k; emit += wet * .10;
  c += vRevX.z * (.10 + .10 * sin(uTime * 3.2)) * (uPaper - c * .5);

  // --- air
  float far = smoothstep(uAir.x, uAir.y, vWp.w - uLook) * uFog.a;
  float mist = uAir.z * smoothstep(uAir.w, uAir.w - 2.5, wp.y + (nB.g - .5) * 1.6);
  vec3 air = mix(uPaper, uFog.rgb, vRevX.y > .99 && vRev.w > 1e3 ? 1. : k);
  c = mix(c, air, clamp(far + mist * .85, 0., 1.));
  inkAmt *= 1. - .85 * far; inkAmt *= 1. - .6 * mist;
//#FRAG
  oCol = vec4(c, emit);
  oNrm = vec4(oct(N), vAux.w / 255., inkAmt);
}`;

/** Depth only, for the shadow maps. */
export const DEPTH_FRAG = /* glsl */ `
precision mediump float;
layout(location = 0) out vec4 oCol;
void main() { oCol = vec4(1.); }`;

/** Fullscreen triangle. */
export const FULL_VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

export const POST_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tCol; uniform sampler2D tNrm; uniform highp sampler2D tDepth; uniform sampler2D tBloom; uniform sampler2D uNoise;
uniform vec2 uUse;       // which part of the targets is in use (dynamic resolution)
uniform vec4 uPx;        // xy = 1 / target size, zw = canvas size in pixels
uniform vec3 uCam;       // near, far, line radius in target texels
uniform vec3 uSkyLow; uniform vec3 uSkyHigh; uniform vec3 uPaper; uniform vec3 uInk;
uniform vec4 uSky;       // night, snow, glow, spare
uniform vec4 uWipe;      // x = how far the ink has closed 0..1, y = angle, z = 0 paper .. 1 ink, w = seed
uniform float uTime; uniform float uSkyOpen;
layout(location = 0) out vec4 o;

vec3 unoct(vec2 e) { e = e * 2. - 1.; vec3 n = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x >= 0. ? 1. : -1., n.z >= 0. ? 1. : -1.); return normalize(n); }
float metres(float d) { return uCam.x * uCam.y / (uCam.y - d * (uCam.y - uCam.x)); }

void main() {
  float asp = uPx.z / uPx.w;
  vec2 q = vec2(vUv.x * asp, vUv.y);                     // screen space, square units, 1 = picture height
  vec4 grain = texture(uNoise, q * 1.9);
  vec4 soft = texture(uNoise, q * .55 + .21);
  vec2 top = uUse - uPx.xy * .6;
  vec2 uv = vUv * uUse;

  vec4 c = texture(tCol, min(uv, top));
  // The key block is printed a hair out of register and its line swells and thins like a brush.
  vec2 wv = min(uv + (soft.rg - .5) * uPx.xy * 1.6, top);
  float r = uCam.z * (.62 + .85 * soft.g);
  vec4 g0 = texture(tNrm, wv);
  float d0 = texture(tDepth, wv).r;
  vec3 n0 = unoct(g0.rg);
  float z0 = metres(d0), k = z0 * z0 * (uCam.y - uCam.x) / (uCam.x * uCam.y);
  float eId = 0., eN = 0., eZ = 0., ink = g0.a, zn = z0;
  vec2 dir[4]; dir[0] = vec2(1., 0.); dir[1] = vec2(.7071, .7071); dir[2] = vec2(0., 1.); dir[3] = vec2(-.7071, .7071);
  for (int i = 0; i < 4; i++) {
    vec2 s = dir[i] * r * uPx.xy, a = clamp(wv + s, vec2(0.), top), b = clamp(wv - s, vec2(0.), top);
    vec4 ga = texture(tNrm, a), gb = texture(tNrm, b);
    float da = texture(tDepth, a).r, db = texture(tDepth, b).r;
    eId += step(.002, abs(ga.b - g0.b)) + step(.002, abs(gb.b - g0.b));
    eN += smoothstep(.12, .5, 1. - dot(unoct(ga.rg), n0)) + smoothstep(.12, .5, 1. - dot(unoct(gb.rg), n0));
    eZ += smoothstep(.10, .45, abs(da + db - 2. * d0) * k);
    ink = max(ink, max(ga.a, gb.a)); zn = min(zn, metres(min(da, db)));
  }
  float line = max(smoothstep(.06, .42, eId * .125), smoothstep(.12, .6, eZ * .25));
  line = max(line, smoothstep(.2, .7, eN * .125) * .55);
  line *= ink * (.80 + .35 * smoothstep(.25, .6, grain.r));

  // Sky: a hand-wiped gradient with bands of cloud left in the paper.
  vec3 paperSky = uPaper * (1. - .05 * smoothstep(.2, 1., vUv.y));
  float h = vUv.y + (soft.b - .5) * .06;
  vec3 sky = mix(uSkyLow, uSkyHigh, smoothstep(.42, 1.02, h));
  float cl = texture(uNoise, vec2(q.x * .16 + uTime * .0012, vUv.y * .9)).b + (soft.g - .5) * .12;
  sky = mix(sky, mix(sky, uPaper, .35), smoothstep(.60, .615, cl) * smoothstep(.45, .7, vUv.y) * (1. - uSky.x * .7));
  sky = mix(paperSky, sky, uSkyOpen);
  float isSky = step(.99999, texture(tDepth, min(uv, top)).r);
  vec3 col = mix(c.rgb, sky, isSky);

  // Ink line: nearly black, but it drinks a little of the colour it sits in.
  vec3 lineCol = mix(uInk, col * uInk * 2.2, .35);
  col = mix(col, lineCol, clamp(line, 0., 1.) * .92);

  col += texture(tBloom, vUv).rgb * uSky.z;

  // Paper: fibres, a slightly uneven surface, a soft burn towards the edges.
  col *= .965 + .07 * grain.r;
  col *= .985 + .03 * soft.b;
  vec2 v = vUv - .5; col *= 1. - dot(v, v) * .22;

  // The wipe between scenes: a wet, ragged brush front.
  if (uWipe.x > 0.) {
    vec2 w = vec2(cos(uWipe.y), sin(uWipe.y));
    float reach = .5 * (abs(w.x) * asp + abs(w.y));
    float s = dot(vec2((vUv.x - .5) * asp, vUv.y - .5), w) / reach * .5 + .5;
    vec4 b1 = texture(uNoise, q * vec2(.9, .35) + uWipe.w), b2 = texture(uNoise, q * 2.7 + uWipe.w * 1.7);
    float e = uWipe.x * 1.5 - .25 - s + (b1.b - .5) * .35 + (b2.a - .5) * .10;
    float m = smoothstep(0., .035, e), rim = smoothstep(-.06, .0, e) * (1. - smoothstep(.0, .09, e));
    vec3 cover = mix(uPaper * (.965 + .07 * grain.r), uInk * (.85 + .5 * grain.a), uWipe.z);
    col = mix(col, col * (1. - .35 * rim), 1. - m);
    col = mix(col, cover * (1. - .25 * rim * (1. - uWipe.z)), m);
  }
  o = vec4(col, 1.);
}`;

/** Bright parts of the picture, a quarter of the size. */
export const BLOOM_PICK_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D tSrc; uniform vec2 uUse; uniform vec2 uStep;
layout(location = 0) out vec4 o;
void main() {
  vec2 uv = vUv * uUse, top = uUse - uStep; vec3 s = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; vec4 c = texture(tSrc, clamp(uv + d * uStep, vec2(0.), top)); s += c.rgb * c.a; }
  o = vec4(s * .25, 1.);
}`;
/** Dual-filter blur: down... */
export const BLOOM_DOWN_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D tSrc; uniform vec2 uStep;
layout(location = 0) out vec4 o;
void main() {
  vec3 s = texture(tSrc, vUv).rgb * 4.;
  s += texture(tSrc, vUv + uStep).rgb + texture(tSrc, vUv - uStep).rgb + texture(tSrc, vUv + vec2(uStep.x, -uStep.y)).rgb + texture(tSrc, vUv + vec2(-uStep.x, uStep.y)).rgb;
  o = vec4(s / 8., 1.);
}`;
/** ...and up again, adding the sharper level back in. */
export const BLOOM_UP_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D tSrc; uniform vec2 uStep; uniform float uGain;
layout(location = 0) out vec4 o;
void main() {
  vec3 s = texture(tSrc, vUv + vec2(-uStep.x * 2., 0.)).rgb + texture(tSrc, vUv + vec2(uStep.x * 2., 0.)).rgb + texture(tSrc, vUv + vec2(0., uStep.y * 2.)).rgb + texture(tSrc, vUv + vec2(0., -uStep.y * 2.)).rgb;
  s += (texture(tSrc, vUv + uStep).rgb + texture(tSrc, vUv - uStep).rgb + texture(tSrc, vUv + vec2(uStep.x, -uStep.y)).rgb + texture(tSrc, vUv + vec2(-uStep.x, uStep.y)).rgb) * 2.;
  o = vec4(s / 12. * uGain, 1.);
}`;

/** r = washi fibre grain, g = blotches, b = clouds, a = brush streaks. Tiles in both directions. All channels average about .5 */
export const NOISE_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 o;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p, vec2 per) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 a = mod(i, per), b = mod(i + 1., per); return mix(mix(h(a), h(vec2(b.x, a.y)), f.x), mix(h(vec2(a.x, b.y)), h(b), f.x), f.y); }
float fbm(vec2 u, vec2 per, int oct) { float s = 0., a = .5, t = 0.; for (int i = 0; i < oct; i++) { s += a * vn(u * per, per); t += a; per *= 2.; a *= .55; u += .137; } return s / t; }
void main() {
  vec2 u = vUv;
  float fibre = 0.;
  for (int i = 0; i < 3; i++) { float s = float(i); vec2 w = u + (vec2(fbm(u + s * .31, vec2(5.), 3), fbm(u + s * .17 + .5, vec2(5.), 3)) - .5) * .12; vec2 per = i == 1 ? vec2(170., 14.) : i == 2 ? vec2(14., 170.) : vec2(96., 30.); fibre += pow(1. - abs(vn(w * per, per) * 2. - 1.), 9.); }
  float grain = clamp(.36 + fibre * .16 + (vn(u * 256., vec2(256.)) - .5) * .30 + (vn(u * 128., vec2(128.)) - .5) * .2, 0., 1.);
  float blot = smoothstep(.22, .78, fbm(u, vec2(12.), 5));
  float cloud = smoothstep(.25, .75, fbm(u + .3, vec2(4., 6.), 5));
  float streak = smoothstep(.2, .8, fbm(u + .7, vec2(5., 72.), 3));
  o = vec4(grain, blot, cloud, streak);
}`;

export { GLOBALS };
