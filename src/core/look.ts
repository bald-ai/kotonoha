/**
 * LOOK — every shader that decides how the game looks lives here, and only here.
 *   WORLD_VERT / WORLD_FRAG   surfaces: light bands, shadows, the reveal flood, wind, water, snow cover, fog
 *   PRINT_FRAG                the print: ink outlines, sky, paper, grading, the ink wipe between scenes
 *   HALO_* / DRIFT_*          painted light around lanterns; snow, rain, petals, leaves, sparks
 *   NOISE_FRAG                the tileable paper/ink texture, baked once at start-up on the GPU
 * Everything else in src/core is plumbing and does not care what these draw.
 *
 * TEXTURE BUDGET (gate B8: 16 reads per pixel, everything together): world 4, print 12. Don't add one without removing one.
 *
 * G-buffer contract (what PRINT_FRAG can read):
 *   tCol  rgb = surface colour (display space, already lit), a = ink: how strong the outline is here (1 on empty sky,
 *         less where see-through things lie on top)
 *   tNrm  rg = octahedral world normal, b = object id / 255, a = fract(distance / 8 m); all zero = sky
 */

/** Uniforms that are the same for every object. */
export const GLOBALS = /* glsl */ `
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
in vec4 bone; uniform vec4 uJ[JOINTS * 3];
mat4x3 joint(float j) { int i = int(j + .5) * 3; return transpose(mat3x4(uJ[i], uJ[i + 1], uJ[i + 2])); }
#endif
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uRev[64]; uniform vec4 uRevX[32];
uniform mat4 uShS; uniform mat4 uShD;
out vec4 vCol; out vec3 vN; out vec4 vWp; out vec4 vRev; out vec3 vRevX; out vec4 vAux; out vec3 vS; out vec3 vD;
//#HEAD
void main() {
  vec4 col = color, ax = aux;
  vec3 p = position, n = normal;
  float phase = 0.;
#ifdef PUPPET
  mat4x3 J = joint(bone.x);
  if (bone.z > .5) { float w = bone.z / 255.; J = J * (1. - w) + joint(bone.y) * w; }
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

  // Reveal: constants per word channel; the wave front lifts things a little as it passes.
  int ch = int(ax.x + .5);
  vec4 rx = uRevX[ch >> 1];
  vec2 r2 = (ch & 1) == 0 ? rx.xy : rx.zw;
  float lift = floor(r2.y) * .01;
  vRev = uRev[ch]; vRevX = vec3(r2.x, fract(r2.y), lift);
  if (lift > .005) {
    float q = (distance(wp, vRev.xyz) - vRev.w) / (.7 + vRev.w * .06);
    wp.y += lift * .22 * exp(-q * q) * smoothstep(0., .8, wp.y + .6);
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
in vec4 vCol; in vec3 vN; in vec4 vWp; in vec4 vRev; in vec3 vRevX; in vec4 vAux; in vec3 vS; in vec3 vD;
uniform sampler2D uNoise; uniform sampler2DShadow uShadowS; uniform sampler2DShadow uShadowD;
uniform vec3 uLight; uniform vec3 uShade; uniform vec3 uPaper; uniform vec3 uInk;
uniform vec4 uFog;       // rgb, a = strength at full distance
uniform vec4 uAir;       // fog near, fog far (metres behind the look plane), mist amount, mist top
uniform float uLook;     // distance from the camera to the look plane
uniform vec4 uLeaf;      // season tint for foliage, a = amount
uniform vec4 uSky;       // night, snow cover, halo strength, spare
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oNrm;
//#HEAD
vec2 oct(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 s = vec2(n.x >= 0. ? 1. : -1., n.z >= 0. ? 1. : -1.); return (n.y >= 0. ? n.xz : (1. - abs(n.zx)) * s) * .5 + .5; }
float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }

void main() {
  vec3 wp = vWp.xyz, N = normalize(vN), an = abs(N);
  int kind = int(vAux.z + .5);
  float emit = 0., inkAmt = 1.;
  vec2 uv = an.y > .62 ? wp.xz : (an.x > an.z ? wp.zy : wp.xy);
  bool water = kind == 2;
  vec4 nA = texture(uNoise, uv * .13);          // r fibre grain, g blotches, b clouds, a brush streaks
  vec4 nB = texture(uNoise, water ? wp.xz * vec2(.035, .16) + vec2(uTime * .012, uTime * .03) : uv * .031 + .37);
  vec3 base = vCol.rgb;
  float ao = vCol.a;

  // --- surface kinds
  if (kind == 1) { base = mix(base, uLeaf.rgb * (.55 + .75 * luma(base)), uLeaf.a); inkAmt = .8; }
  float snow = water || kind == 3 || kind == 12 ? 0. : uSky.y * smoothstep(.45, .7, N.y + (nA.g - .5) * .5);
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
  if (water) { full = mix(full * .94, full * 1.05 + .16, smoothstep(.60, .63, nB.a + (nA.b - .5) * .3)); inkAmt = .7; }
  if (kind == 3) emit = max(emit, mix(.25, 1., uSky.x) * ao);
  full = mix(full, base * 1.06, min(emit, 1.));

  // --- the unnamed world: paper, a grey wash, hatching in the shade
  float hatch = smoothstep(.36, .5, abs(fract((uv.x + uv.y) * 2.6 + (nA.g - .5) * .5) - .5) + (nA.r - .5) * .22);
  float wash = 1. - (1. - lit) * (.13 + .05 * nB.g) - deep * .12;
  vec3 blank = uPaper * wash * (1. + (nA.a - .5) * .05);
  blank = mix(blank, mix(uPaper, uInk, .42), (1. - lit) * (1. - snow) * hatch * .30);

  // --- the flood
  float soft = .9 + max(vRev.w, 0.) * .07;
  float dist = distance(wp, vRev.xyz) + ((nA.g - .5) * 1.3 + (nB.b - .5) * 1.6) * soft;
  float k = smoothstep(0., 1., (vRev.w - dist) / soft);
  if (vRevX.x < 0.) k = 1. - k;
  float wet = k * (1. - k) * 4.;
  k *= abs(vRevX.x);
  vec3 c = mix(blank, full, k);
  c = mix(c, c * mix(uPaper, base, .8) * .82, wet * .6);     // pigment gathers at the wet front
  c += vRevX.y * (.10 + .10 * sin(uTime * 3.2)) * (uPaper - c * .5);

  // --- air
  float far = smoothstep(uAir.x, uAir.y, vWp.w - uLook) * uFog.a;
  float mist = uAir.z * smoothstep(uAir.w, uAir.w - 2.5, wp.y + (nB.g - .5) * 1.6);
  c = mix(c, mix(uPaper, uFog.rgb, k), clamp(far + mist * .85, 0., 1.));
  inkAmt *= (1. - .85 * far) * (1. - .6 * mist);
//#FRAG
  oCol = vec4(c, inkAmt);
  oNrm = vec4(oct(N), vAux.w / 255., fract(vWp.w * .125));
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

export const PRINT_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D tCol; uniform sampler2D tNrm; uniform sampler2D uNoise;
uniform vec2 uUse;       // which part of the targets is in use (dynamic resolution)
uniform vec4 uPx;        // xy = 1 / target size, z = aspect, w = line radius in target texels
uniform vec3 uSkyLow; uniform vec3 uSkyHigh; uniform vec3 uPaper; uniform vec3 uInk;
uniform vec4 uSky;       // night, snow, halo strength, spare
uniform vec4 uWipe;      // x = how far the ink has closed 0..1, y = angle, z = 0 paper .. 1 ink, w = seed
uniform float uTime; uniform float uSkyOpen;
layout(location = 0) out vec4 o;

vec3 unoct(vec2 e) { e = e * 2. - 1.; vec3 n = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x >= 0. ? 1. : -1., n.z >= 0. ? 1. : -1.); return normalize(n); }
float wrap(float x) { return abs(fract(x + .5) - .5); }

void main() {
  vec2 q = vec2(vUv.x * uPx.z, vUv.y);                   // screen space, square units, 1 = picture height
  vec4 grain = texture(uNoise, q * 1.9);
  vec4 soft = texture(uNoise, q * .55 + .21);
  vec2 top = uUse - uPx.xy * .6, uv = vUv * uUse;
  vec4 c = texture(tCol, min(uv, top));

  // The key block is printed a hair out of register and its line swells and thins like a brush.
  vec2 wv = min(uv + (soft.rg - .5) * uPx.xy * 1.6, top);
  float r = uPx.w * (.62 + .85 * soft.g);
  vec4 g = texture(tNrm, wv);
  vec3 n = unoct(g.rg);
  float eId = 0., eN = 0., eZ = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 s = (i == 0 ? vec2(1., 0.) : i == 1 ? vec2(.7071, .7071) : i == 2 ? vec2(0., 1.) : vec2(-.7071, .7071)) * r * uPx.xy;
    vec4 a = texture(tNrm, clamp(wv + s, vec2(0.), top)), b = texture(tNrm, clamp(wv - s, vec2(0.), top));
    eId += step(.002, abs(a.b - g.b)) + step(.002, abs(b.b - g.b));
    eN += smoothstep(.12, .5, 1. - dot(unoct(a.rg), n)) + smoothstep(.12, .5, 1. - dot(unoct(b.rg), n));
    eZ += smoothstep(.022, .06, wrap(a.a + b.a - 2. * g.a));
  }
  bool sky = g.r + g.g + g.b < .004;
  float line = smoothstep(.06, .42, eId * .125);
  if (!sky) line = max(line, max(smoothstep(.12, .6, eZ * .25), smoothstep(.2, .7, eN * .125) * .55));
  line *= c.a * (.80 + .35 * smoothstep(.25, .6, grain.r));

  // Sky: a hand-wiped gradient with bands of cloud left in the paper. What floats in front of it is already in tCol.
  vec3 col = c.rgb;
  if (sky) {
    float h = vUv.y + (soft.b - .5) * .06;
    vec3 s = mix(uSkyLow, uSkyHigh, smoothstep(.42, 1.02, h));
    float cl = texture(uNoise, vec2(q.x * .16 + uTime * .0012, vUv.y * .9)).b + (soft.g - .5) * .12;
    s = mix(s, mix(s, uPaper, .35), smoothstep(.60, .615, cl) * smoothstep(.45, .7, vUv.y) * (1. - uSky.x * .7));
    col += c.a * mix(uPaper * (1. - .05 * smoothstep(.2, 1., vUv.y)), s, uSkyOpen);
  }

  // Ink line: nearly black, but it drinks a little of the colour it sits in.
  col = mix(col, mix(uInk, col * uInk * 2.2, .35), clamp(line, 0., 1.) * .92);

  // Paper: fibres, a slightly uneven surface, a soft burn towards the edges.
  col *= (.965 + .07 * grain.r) * (.985 + .03 * soft.b);
  vec2 v = vUv - .5; col *= 1. - dot(v, v) * .22;

  // The wipe between scenes: a wet, ragged brush front.
  if (uWipe.x > 0.) {
    vec2 w = vec2(cos(uWipe.y), sin(uWipe.y));
    float reach = .5 * (abs(w.x) * uPx.z + abs(w.y));
    float s = dot(vec2((vUv.x - .5) * uPx.z, vUv.y - .5), w) / reach * .5 + .5;
    float e = uWipe.x * 1.5 - .25 - s + (soft.b - .5) * .35 + (grain.a - .5) * .10;
    float m = smoothstep(0., .035, e), rim = smoothstep(-.06, .0, e) * (1. - smoothstep(.0, .09, e));
    vec3 cover = mix(uPaper * (.965 + .07 * grain.r), uInk * (.85 + .5 * grain.a), uWipe.z);
    col = mix(col * (1. - .35 * rim * (1. - m)), cover * (1. - .25 * rim * (1. - uWipe.z)), m);
  }
  o = vec4(col, 1.);
}`;

/** Only used when the screen has more pixels than we draw: stretches the finished print to the screen's own resolution. */
export const PRESENT_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D tSrc; uniform vec2 uFit;
layout(location = 0) out vec4 o;
void main() { o = vec4(texture(tSrc, vUv * uFit).rgb, 1.); }`;

/** Painted light: soft discs around lanterns and windows. Instanced quads, no texture. */
export const HALO_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iPos; in vec4 iCol;   // iPos: xyz, radius; iCol: rgb, word channel / 255
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRev[64]; uniform vec4 uRevX[32]; uniform float uTime; uniform vec4 uSky;
out vec2 vP; out vec3 vC;
void main() {
  int ch = int(iCol.a * 255. + .5);
  vec4 rv = uRev[ch], rx = uRevX[ch >> 1]; float st = (ch & 1) == 0 ? rx.x : rx.z;
  float k = smoothstep(0., 2., rv.w - distance(iPos.xyz, rv.xyz)); if (st < 0.) k = 1. - k;
  k *= mix(.35, 1., uSky.x) * uSky.z * (.93 + .07 * sin(uTime * 7. + iPos.x * 5.) * sin(uTime * 3.1 + iPos.z * 3.));
  vP = position.xy; vC = iCol.rgb * k;
  vec4 p = viewMatrix * vec4(iPos.xyz, 1.);
  p.xy += position.xy * iPos.w * step(.004, k); p.z += min(iPos.w * .5, 1.2);
  gl_Position = projectionMatrix * p;
}`;
export const HALO_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in vec3 vC; layout(location = 0) out vec4 o;
void main() { float d = length(vP); if (d > 1.) discard; float g = (1. - d); g = g * g * .55 + smoothstep(.42, .36, d) * .10; o = vec4(vC * g, 0.); }`;

/** Weather: a box of falling things that travels with the camera. All motion happens here. */
export const DRIFT_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 seed;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec4 uWind; uniform vec3 uCentre; uniform vec3 uBox;
uniform vec4 uFall;      // speed down, sideways wander, size, spin
uniform vec4 uShape;     // stretch, flatness of flutter, rise (sparks), share of the instances to show
uniform vec3 uTintA; uniform vec3 uTintB; uniform float uGust;
out vec3 vC; out vec2 vP; out float vF;
void main() {
  float t = uTime, on = step(seed.w, uShape.w);
  vec3 v = vec3(uWind.x * uGust, -uFall.x * (.7 + .6 * seed.x), uWind.z * uGust);
  vec3 p = seed.xyz * uBox + v * t;
  p.xz += uFall.y * vec2(sin(t * (.6 + seed.y) + seed.z * 40.), cos(t * (.5 + seed.z) + seed.x * 40.));
  p = mod(p - uCentre + uBox * .5, uBox) - uBox * .5;                      // endless box around the picture
  float edge = 1. - smoothstep(.42, .5, max(abs(p.x) / uBox.x, max(abs(p.y) / uBox.y, abs(p.z) / uBox.z)));
  p += uCentre;
  float a = t * uFall.w * (.6 + seed.y) + seed.x * 6.28, b = t * uFall.w * .7 * (.5 + seed.z) + seed.y * 6.28;
  vec2 q = position.xy * vec2(1., uShape.x); q.y *= mix(1., abs(sin(b)) * .85 + .15, uShape.y);
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  vec4 e = viewMatrix * vec4(p, 1.);
  e.xy += q * uFall.z * (.6 + .8 * seed.w / max(uShape.w, .01)) * on * edge;
  vP = position.xy; vC = mix(uTintA, uTintB, fract(seed.x * 7.3)) * (.85 + .15 * sin(b)); vF = on * edge;
  gl_Position = projectionMatrix * e;
}`;
export const DRIFT_FRAG = /* glsl */ `
precision highp float;
in vec3 vC; in vec2 vP; in float vF; uniform float uRound; uniform float uAdd; layout(location = 0) out vec4 o;
void main() {
  float d = uRound > .5 ? length(vP) : max(abs(vP.x) + .35 * vP.y * vP.y, abs(vP.y));
  if (d > 1. || vF < .02) discard;
  float a = uAdd > .5 ? (1. - d) * (1. - d) : smoothstep(1., .8, d);
  o = vec4(vC * a, uAdd > .5 ? 0. : a);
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
