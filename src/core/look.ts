/**
 * LOOK — "Living ink" (docs/ART-DECISION.md). Every shader that decides how the game looks lives here, and only here. Owner: art lead.
 *
 * The picture is two layers, like a painter's. The PIGMENT layer (tA, tB) holds the colour a thing has once it is named and how much ink
 * sits there; the INK layer (tE) holds contours and brush strokes. Un-named = paper x ink. Named = paper x pow(colour, density): the same
 * washes that were grey become deeper pigment. A flood only moves a front between two readings of the same data.
 *
 *   1 world      tA RGBA8:   rgb pigment (already lit at night), a = tone: how dark the washes are            mips 0..5
 *                tB RGBA16F: r = 24 / distance, g = object id (4 * thing + part), b = flood distance in paper pixels (> 0 = named),
 *                            a = floor(line weight * 16) + slope
 *   2 ink layer  tE RGBA8:   r contour weight / 2, g brush strokes, b = stroke is green (needles), a = flood distance, squeezed   mips 0..5
 *   3 wash       tW RGBA8, quarter size: rgb = colour that crept sideways, a = grey aura
 *   4 composite  washi, pigment, ink and the wet front
 *   then light halos and weather straight onto the print (they hide behind things by reading tB: hiddenAt()), and between scenes the brush that covers it all (WIPE).
 *
 * TEXTURE BUDGET (gate B8: 16 reads per pixel in the full-screen passes): contours 3, wash 8 at quarter size = 2 (+0.7 for mips), composite 10.
 *
 * Paper pixels: everything on the sheet is measured in pixels of a picture 900 high (uPx = real pixels per paper pixel). uPan says how far the
 * sheet has moved under the camera; it is part of paperAt(), so grain and washes stay with the world when the camera pans.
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

/** Wind for anything that sways; p = a point of the thing, s = its sway weight. */
const WIND = /* glsl */ `
vec3 windAt(vec3 p, float s, float phase) {
  float along = dot(p.xz, uWind.xz), gust = .5 + .5 * sin(uWind.w * 1.1 - along * .35 + sin(uWind.w * .37 + p.x * .11) * 2.);
  float lean = uWind.y * (.35 + .65 * gust);
  float fl = sin(uTime * 5.3 + phase + dot(p, vec3(2.1, 1.3, 1.7))) * .35 + sin(uTime * 2.1 + phase + dot(p, vec3(.9, .4, 1.1))) * .65;
  return vec3(uWind.x * s * (lean * .55 + fl * .10 * (.3 + uWind.y)), s * fl * .05 * (.3 + uWind.y) - s * lean * .10, uWind.z * s * (lean * .55 + fl * .10 * (.3 + uWind.y)));
}`;

/** Word channels: origin and radius in uRev, strength (negative = draining) and floor(lift * 100) + glow in uRevX. */
const REVEAL = /* glsl */ `
uniform vec4 uRev[64]; uniform vec4 uRevX[32];
vec2 revX(int ch) { vec4 r = uRevX[ch >> 1]; return (ch & 1) == 0 ? r.xy : r.zw; }
`;

/**
 * SOFT — for two seconds one thing in the world can act: squash, sag, lean, hop, swell, twist, split, open like a lid (word gags, src/fx/soft.ts drives it).
 * uSoft[0] foot xyz, radius (0 = nobody is acting) · [1] height, outer radius, outline block it is limited to (-1 = all), 1 = a character
 * [2] stretch right, up, towards the viewer, twist · [3] shift xyz, belly · [4] lean right, lean to the viewer, split, lid · [5] right xz, wave, its phase
 */
export const SOFT = /* glsl */ `
uniform vec4 uSoft[6];
/* Grass, twigs and hanging leaves make room for her and the fox and close again behind them. p = a point that sways, s = how much. */
uniform vec4 uHer[2];
vec3 room(vec3 p, float s) {
  vec3 o = vec3(0.);
  for (int i = 0; i < 2; i++) {
    vec3 d = p - uHer[i].xyz; float R = i == 0 ? .66 : .5, q = dot(d.xz, d.xz) / (R * R); if (uHer[i].w <= 0. || q >= 1. || d.y < -.35 || d.y > 1.35) continue;
    float f = (1. - q) * min(s * 1.6, 1.); o.xz += d.xz / (length(d.xz) + .06) * f * .30; o.y -= f * .15;
  }
  return o;
}
/* What the pointer is on swells a little, as if the sheet bulged under a finger, and gives way when it is pressed (src/core/touch.ts).
   uTouch[0], [1] middle and radius of the thing now and of the one before (0 = none) · [2] swell and lift of the first, of the second. */
uniform vec4 uTouch[3];
vec3 felt(vec3 p) {
  for (int i = 0; i < 2; i++) {
    vec4 t = uTouch[i]; if (t.w <= 0.) continue; vec3 d = p - t.xyz; float q = dot(d, d) / (t.w * t.w); if (q >= 1.) continue;
    vec2 s = i == 0 ? uTouch[2].xy : uTouch[2].zw; float f = (1. - q) * (1. - q); p += (d - uFwd * dot(d, uFwd)) * f * s.x; p.y += f * s.y;
  }
  return p;
}
vec3 soft(vec3 p) {
  vec4 a = uSoft[0], b = uSoft[1], s = uSoft[2], l = uSoft[4], w = uSoft[5]; vec3 d = p - a.xyz; float far = length(d.xz), h = d.y, u = clamp(h / b.x, 0., 1.6);
  float k = (1. - smoothstep(a.w, b.y, far)) * (1. - smoothstep(1.7, 2.4, h / b.x)); if (k <= 0.) return p;
  vec2 R = w.xy, N = vec2(-R.y, R.x); float r = dot(d.xz, R), n = dot(d.xz, N), belly = 1. + uSoft[3].w * exp(-9. * (u - .5) * (u - .5));
  if (l.w != 0. && u > .6) { float g = l.w * smoothstep(.6, .64, u), y = h - .6 * b.x, z = n + a.w * .8; h = .6 * b.x + y * cos(g) + z * sin(g); n = z * cos(g) - y * sin(g) - a.w * .8; }
  r += sign(r) * l.z * smoothstep(0., .03, abs(r));
  r *= s.x * belly; n *= s.z * belly; h *= s.y;
  float t = s.w * u, c = cos(t), i = sin(t); vec2 q = vec2(r * c - n * i, r * i + n * c);
  q += l.xy * b.x * u * u * .5 + vec2(w.z * sin(u * 7. - w.w) * u, 0.); h -= dot(l.xy, l.xy) * b.x * u * u * .17;
  return mix(p, a.xyz + uSoft[3].xyz + vec3(R.x * q.x + N.x * q.y, h, R.y * q.x + N.y * q.y), k);
}`;

export const WORLD_VERT = GLOBALS + WIND + REVEAL + SOFT + /* glsl */ `
in vec3 position; in vec3 normal; in vec4 color; in vec4 aux; in vec2 uv;
#ifdef INST
in mat4 instanceMatrix; in vec4 iaux;   // iaux: word channel (255 = keep), phase, brightness (128 = 1), id shift
#endif
#ifdef PUPPET
in vec4 bone; uniform vec4 uJ[JOINTS * 3];
mat4x3 joint(float j) { int i = int(j + .5) * 3; return transpose(mat3x4(uJ[i], uJ[i + 1], uJ[i + 2])); }
#endif
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform mat4 uShS; uniform mat4 uShD;
uniform vec4 uUsable[16];   // things that can be used right now: xyz, floor(radius * 100) + strength
out vec4 vCol; out vec3 vN; out vec4 vWp; out vec4 vRev; out vec4 vRevX; out vec4 vAux; out vec3 vS; out vec3 vD; out vec2 vUv;
//#HEAD
void main() {
  vec4 col = color, ax = aux;
  vec3 p = position, n = normal;
  float phase = 0., rank = floor(ax.x / 64.); ax.x = mod(ax.x, 64.);
#ifdef PUPPET
  mat4x3 J = joint(bone.x);
  if (bone.z > .5) { float w = bone.z / 255.; J = J * (1. - w) + joint(bone.y) * w; }
  vec3 wp = J * vec4(p, 1.); n = mat3(J) * n;
#else
#ifdef INST
  p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;
  if (iaux.x < 254.5) ax.x = iaux.x;
  col.rgb *= iaux.z / 128.; phase = iaux.y * .0246;
  if (ax.w > 3.5) ax.w = mod(ax.w - 4. + iaux.w * 4., 252.) + 4.;
#endif
  vec3 wp = (modelMatrix * vec4(p, 1.)).xyz; n = mat3(modelMatrix) * n;
#endif
  n = normalize(n);
  float sw = ax.y / 255.;
  if (sw > 0. && ax.z != 2.) wp += windAt(wp, sw, phase) + room(wp, sw);

  // Constants per word channel; the wave front lifts things a little as it passes.
  int ch = int(ax.x + .5);
  vec2 r2 = revX(ch); float lift = floor(r2.y) * .01;
  vRev = uRev[ch]; vRevX = vec4(r2.x, fract(r2.y), lift, 0.);
  if (lift > .005) { float q = (distance(wp, vRev.xyz) - vRev.w) / (.7 + vRev.w * .06); wp.y += lift * .16 * exp(-q * q) * smoothstep(0., .8, wp.y + .6); }
  // Line weight: 0 thin scenery, 1 normal, 2 bold, 3 = something to use, heavy while it can be used.
  float weight = rank < .5 ? .52 : rank < 1.5 ? .72 : .95;
  if (rank > 2.5) { float near = 0.; for (int i = 0; i < 16; i++) { float w = uUsable[i].w; if (w > 0.) near = max(near, fract(w) * 1.02 * step(distance(wp, uUsable[i].xyz), floor(w) * .01)); } vRevX.w = near; weight = mix(.72, 1.75, near); }
//#VERT
#ifndef OWN_SOFT
#ifdef PUPPET
  if (uSoft[0].w > 0. && uSoft[1].w > .5) wp = soft(wp);
#else
  if (uSoft[0].w + uTouch[0].w > 0. && ax.z != 2. && ax.z != 8. && ax.z != 9. && ax.z != 14. && ax.z != 15. && ax.z != 19.) {
    if (uSoft[0].w > 0. && uSoft[1].w < .5 && (uSoft[1].z < 0. || ax.z == 1. || floor(ax.w * .25) == uSoft[1].z)) wp = soft(wp);
    if (uTouch[0].w > 0.) wp = felt(wp);
  }
#endif
#endif
  vCol = col; vN = n; vAux = vec4(ax.w, sw, ax.z, weight); vUv = uv;
  vWp = vec4(wp, dot(wp - uEye, uFwd));
  vec4 so = vec4(wp + n * .06, 1.);
  vS = (uShS * so).xyz; vD = (uShD * so).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;

/** Light, washes, mist, flood: shared by everything that writes the pigment layer (solid world, leaf cards, sky). */
export const PIGMENT = /* glsl */ `
uniform sampler2D uNoise;    // r soft noise, g marbled noise, b cell distance, a cell id
uniform sampler2D uPaperT;   // r grain, g fibres, b mottling, a bristle streaks along x
uniform vec4 uNight;         // x = night 0..1, y = snow cover, z = halo strength, w = lantern count
uniform vec4 uDay2;          // x = strength of cast shadows, y = moonlight on the right half of the world only, z = how far that border swings on the ground, w = around which z
uniform vec3 uAmb; uniform vec3 uKey;         // colour of the shade, colour of the light
uniform vec4 uLan[16];       // lanterns: xyz, strength
uniform vec4 uFog;           // mist colour (named world), a = strength at full distance
uniform vec4 uAir;           // fog near, fog far (metres behind the look plane), mist amount, mist top
uniform float uLook;         // distance from the camera to the look plane
uniform float uPpm;          // paper pixels per metre at the look plane
uniform float uMpp;          // metres per target pixel, one metre away
uniform vec4 uHer[2];        // the two white figures (she and the fox): their feet, floor(height in cm) + how much
layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB;
float sat(float x) { return clamp(x, 0., 1.); }
// How a painter leaves a heron white on white paper: a breath of grey washed around the figure, not into it, and a puddle of shade under its feet.
float around(vec3 W, float dep) {
  float a = 0.; vec3 e = W - uEye; float up = 1. / sqrt(max(1. - uFwd.y * uFwd.y, .04));
  for (int i = 0; i < 2; i++) {
    vec4 h = uHer[i]; if (h.w <= 0.) continue;
    float s = floor(h.w) * .01, k = fract(h.w); vec3 c = h.xyz + vec3(0., .50 * s, 0.) - uEye, g = W - h.xyz; float hd = dot(c, uFwd); vec3 q = e * (hd / max(dep, .1)) - c;      // where this spot lies beside her, on the paper
    float y = q.y * up, x2 = max(dot(q, q) - y * y, 0.); if (x2 + y * y > 2.2 * s * s) continue;
    float r = length(vec2(sqrt(x2) / (.36 * s), y / (.60 * s))), nb = textureLod(uNoise, vec2(q.x - q.z + h.x - h.z, y * 1.3 + h.z * .3) * .42 / s, 0.).r + (textureLod(uNoise, vec2(q.x - q.z + h.x - h.z, y) * 1.7 / s, 0.).g - .5) * .35;
    float w = (1.62 - r + (nb - .5) * 1.5) * smoothstep(-1.1, -.25, (dep - hd) / s), foot = exp(-dot(g.xz, g.xz) / (.075 * s * s)) * smoothstep(.30, .05, abs(g.y) / s);
    a = max(a, k * (1. - (1. - .085 * smoothstep(0., .55, w)) * (1. - .10 * smoothstep(.40, .52, w)) * (1. - .27 * foot)));      // two thin washes, the second with an edge where it dried
  }
  return a;
}
// the border between day and night: an S on the ground, straight on everything that stands
float halfOf(vec3 W) { return W.x + uDay2.z * sin((W.z - uDay2.w) * .52) * step(abs(W.z - uDay2.w), 6.05) * smoothstep(.9, .2, W.y); }
// how far a thing has gone into the mist: 0 here, 1 untouched paper
float farAt(float dep) { return uFog.a * .62 * (1. - exp(-max(dep - uLook - uAir.x, 0.) / max(uAir.y - uAir.x, 1.) * 2.2)); }
// mist lies in the valleys: it starts behind the place where people walk and climbs with distance, so the feet of far things dissolve
float mistAt(vec3 W, float dep, float n) { float d = dep - uLook, top = uAir.w + max(d - uAir.x, 0.) * .05, low = uAir.z * smoothstep(top + 1.3, top - 2.2, W.y + (n - .5) * 3.4) * smoothstep(uAir.x * .30, uAir.x * 1.35, d); return 1. - (1. - farAt(dep)) * (1. - low); }
uniform vec3 uTop; uniform vec3 uLowC; uniform float uHorizon; uniform vec4 uRes; uniform vec4 uAirSky;   // the sky behind it all; uRes.zw = the picture in pixels; uAirSky: x = mood.melt, yz = how far the sky has moved
// The sky behind this pixel, brush marks and all (rgb, a = ink). Far mist takes it on, so the feet of mountains melt away instead of ending in a cut.
vec4 airOver(vec2 uv) {
  float nt = uNight.x, y = uv.y; vec2 n = textureLod(uNoise, (vec2(uv.x * uRes.z / uRes.w, y) + uAirSky.yz) * vec2(.45, .9) + .13, 0.).rg - .5; float top = y + n.x * .20;
  vec3 c = mix(mix(mix(mix(vec3(1.), uLowC, .30), mix(uLowC, uTop, .45), nt), uLowC, smoothstep(.92, .52, y + n.y * .12)), uTop, smoothstep(.78, 1.03, top));
  return vec4(mix(c, mix(mix(vec3(1.), uLowC, .45), mix(uLowC, uTop, .25), nt), smoothstep(uHorizon + .09, uHorizon + .01, y)), smoothstep(.74, 1.10, top) * .13);
}
float shadeOf = -1.;         // how deep in the shade, 0..1. Set it before pigment(); left alone it follows the normal
// darkness -> layered washes, each with the darker rim it leaves when it dries
float washes(float t) {
  float a = smoothstep(.45, .485, t), ra = a * (1. - smoothstep(.485, .585, t)), b = smoothstep(.70, .74, t), rb = b * (1. - smoothstep(.74, .85, t));
  return 1. - (1. - .185 * a) * (1. - .13 * ra) * (1. - .25 * b) * (1. - .13 * rb);
}
float floodAt(vec3 W, vec4 rev, float strength) { float f = clamp((rev.w - distance(W, rev.xyz)) * uPpm, -900., 900.); return strength < 0. ? -f : f; }
// Un-named pigment is the grey of the thing's own ink. So a faint tint keeps the drawing, and no colour leaks out of what has no colour yet.
vec3 carry(vec3 C, float tone, float flood, float strength) {
  float own = abs(strength) * smoothstep(-300., -170., flood); if (own > .999) return C;
  return mix(pow(mix(vec3(1.), vec3(.143, .132, .155), min(tone, 1.)), vec3(1. / (.86 + tone * .95))), C, own);
}
vec3 lanterns(vec3 W, vec3 N) {
  vec3 s = vec3(0.); int n = int(uNight.w + .5);
  for (int i = 0; i < n; i++) { vec3 L = uLan[i].xyz - W; float d2 = dot(L, L); s += uLan[i].w * max(0., .35 + .65 * dot(N, L) / sqrt(d2 + .01)) / (1. + d2 * .42 + d2 * d2 * .012); }
  return s * vec3(1.9, 1.02, .36);
}
void pigment(vec3 C, float tone, vec3 W, vec3 N, float dep, float fog, float id, float line, float flood, float strength, float lum) {
#ifndef PUPPET
  tone = 1. - (1. - tone) * (1. - around(W, dep));
#endif
  float nt = mix(uNight.x, smoothstep(-.35, .35, halfOf(W)), uDay2.y);
  float sd = shadeOf < 0. ? smoothstep(.45, .02, dot(N, uSun)) : shadeOf;
  vec3 kl = mix(mix(uKey, vec3(.34, .45, .64), nt * uDay2.y), mix(uAmb, vec3(.13, .20, .31), nt * uDay2.y), sd), lit = C * kl * (1. + .55 * nt * max(-dot(N, uFwd), 0.));
  if (nt > 0.) {
    float ye = sat((min(C.r, C.g) - C.b) * 1.4) * .5 * nt, g = dot(C, vec3(.3, .59, .11)); lit = mix(lit, g * vec3(1.12, 1., .94) * kl, ye);      // yellow under a blue moon goes grey, not green
    lit += C * lanterns(W, N) * nt;
    lit = mix(lit, vec3(1., .72, .36) * 1.06, lum * nt);
    lit = mix(lit, lit / (1. + max(max(lit.r, lit.g), lit.b) * .88) * 1.56, nt * (1. - min(lum, 1.)));      // however many lamps: amber, never white
  }
  C = lit;
  vec3 air = mix(vec3(1.), uFog.rgb, mix(.80, 1., nt)); float over = smoothstep(uAir.x * 1.2, uAir.x * 1.2 + 26., dep - uLook) * uAirSky.x, wet = 0.;
  if (over > 0.) { vec4 sk = airOver(gl_FragCoord.xy / uRes.zw); air = mix(air, sk.rgb, over); wet = sk.a * over; }
  float fc = 1. - (1. - fog) / (1. - .62 * farAt(dep));
  tone = mix(tone, wet, fog); oA = vec4(carry(mix(C, air, sat(fc)), tone, flood, strength), tone);
  float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz;
  line *= (1. - fog) * (1. - .5 * sat((dep - uLook) / 45.));
  oB = vec4(iz, id, flood, floor(sat(line * .5) * 31. + .5) + min(sl * 12., .96));
}
`;

export const WORLD_FRAG = GLOBALS + PIGMENT + /* glsl */ `
precision highp sampler2DShadow;
in vec4 vCol; in vec3 vN; in vec4 vWp; in vec4 vRev; in vec4 vRevX; in vec4 vAux; in vec3 vS; in vec3 vD; in vec2 vUv;
uniform sampler2DShadow uShadowS; uniform sampler2DShadow uShadowD;
uniform vec4 uLeaf;      // season tint for foliage, a = amount
uniform vec4 uWave;      // the flood that is travelling right now: origin, radius (below -1000 = none)
uniform float uPx;       // real pixels per paper pixel
//#HEAD
float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
// Inside a branch always read with lodN / lodP, never with plain texture(): Direct3D would pull such reads out of the branch and make
// every pixel pay for every material. s = repeats of the texture per metre.
float lodN(float s, float dep) { return log2(max(s * 512. * dep * uMpp, 1.)); }
float lodP(float s, float dep) { return log2(max(s * 1024. * dep * uMpp, 1.)); }
// Axe-cut strokes, the painter's way to say "split rock": the side of the brush lands at an angle, broad and wet, and tears towards its end.
// p = strokes across and up, aa = one pixel in strokes, hair = bristles, few = share of strokes left out. (Smooth warped fibres read as wood. Never here.)
float axeH(float a) { return fract(sin(a) * 437.5453); }
float axe(vec2 p, float seed, float aa, float hair, float few) {
  float i = floor(p.x), y = p.y + axeH(i * 91.7 + seed) * 7.3, j = floor(y), g = axeH(i * 37.1 + j * 71.9 + seed * 3.1), g2 = fract(g * 57.), g3 = fract(g * 113.), x = p.x - i - .5, v = 1. - (y - j) + x * .9 * (g2 - .2);
  x += (g - .5) * .30; float L = .42 + .50 * g2, d = clamp(v / L, 0., 1.), w = (.20 + .26 * g3) * (1. - .35 * d);
  return (1. - smoothstep(w - aa, w + aa, abs(x))) * smoothstep(.04, .07 + aa, v) * (1. - smoothstep(.92, 1., v / L)) * smoothstep(-.18 + .80 * d, .10 + .80 * d, hair) * step(few, g) * (.55 + .45 * g2) * (1. - .35 * d);
}
void main() {
  vec3 W = vWp.xyz, N = normalize(vN); float dep = vWp.w;
  if (dot(N, normalize(uEye - W)) < -.12) N = -N;
  int kind = int(vAux.z + .5);
  vec3 C = vCol.rgb; float ao = vCol.a, line = vAux.w, emit = 0.;
  vec2 uv = vUv;
  vec4 nz = texture(uNoise, W.xz * .070 + W.y * vec2(.043, .064)), nf = texture(uNoise, W.xy * .29 + W.z * vec2(.18, .235));
  float fog = mistAt(W, dep, nz.r), lum = 0., extra = 0.;
#define base C
#define wp W
//#SURFACE
#undef base
#undef wp
  float dk = luma(C), deepK = smoothstep(.30, .15, dk), ink = .76 * smoothstep(.56, .06, dk) + .25 * deepK;                                 // dark things are painted dark before they have a colour; the rest stays paper
  vec3 so = (nf.rgb - .5) * vec3(.0022, .0022, 0.);
  float sh = texture(uShadowS, clamp(vS + so, 0., 1.));
  if (abs(vD.x - .5) < .5 && abs(vD.y - .5) < .5 && vD.z < 1.) sh = min(sh, textureLod(uShadowD, vD, 0.));
  sh = mix(1., sh, uDay2.x);
  float nl = min(max(dot(N, uSun), 0.) * mix(1., .62 / max(uSun.y, .25), .75), 1.); if (kind == 1) sh = mix(.35, 1., sh);   // a low sun still lights the ground
  float t = 1. - (.62 * nl * sh + .38 * (.5 + .5 * N.y)); t += (nf.r - .5) * .20 + (nz.g - .5) * .12 + (1. - ao) * .34;

  if (kind == 9) {                                                                 // earth: pigment lies in puddles, bare paper between
    float g = smoothstep(.26, .60, nz.r * .75 + nf.g * .25);
    float pool = sat((1. - ao) * 1.5 + (nz.g - .5) * .9); C = mix(mix(vec3(1.), C, .60), C, max(.20 + .80 * g, smoothstep(0., .6, pool)));
    C = mix(C, C * vec3(1.05, .95, .80), smoothstep(.42, .70, nf.g * .5 + nz.r * .5) * .5); extra = .11 * smoothstep(.5, 1., pool); t -= .06 + (1. - ao) * .26; ink *= .5;
  } else if (kind == 1) {                                                          // leaves in clumps
    C = mix(C, uLeaf.rgb * (.55 + .75 * luma(C)), uLeaf.a * smoothstep(-.05, .08, C.r - C.g));      // evergreens stay green
    vec4 lf = textureLod(uNoise, vec2(dot(W.xz, vec2(-uFwd.z, uFwd.x)), W.y) * 1.05 + nf.rg * .05, lodN(1.05, dep)); float near = smoothstep(9., 26., 900. / dep);
    float rim = smoothstep(.34, .60, lf.b) * near, own = (lf.a - .5) * near; C *= 1. + own * .34; C = mix(C, C * C * 1.05, rim * .55); extra = rim * .17 + .05 * near * lf.a; t += own * .24 + (nf.r - .5) * .16; ink = ink * 1.35 * (1. + own * .9) + .16 * (1. - ao);
  } else if (kind == 16) {                                                         // cliffs near by: axe-cut strokes and cracks. Far mountains: hemp-fibre strokes running down the slope
    // across = along the wall, in one of two fixed directions of the world (whichever lies flatter on it), so nothing slides when the camera turns; down = with the slope
    bool afar = dep - uLook > 34.; float k = afar ? .30 : 1.; bool al = abs(N.x * .39 - N.z * .92) > abs(N.x * .92 + N.z * .39); vec2 wa = vec2(W.x * .92 + W.z * .39, W.z * .92 - W.x * .39); wa = al ? wa : wa.yx; vec2 q = vec2(wa.x, W.y + wa.y * .5 * abs(N.y)) * k; q.x += q.y * .22;
    float side = smoothstep(.36, .80, t);
    if (!afar) {
      float mpp = dep * uMpp, hair = textureLod(uPaperT, vec2(W.y * .10, q.x * .27), lodP(.12, dep)).a, clus = .5 + (nz.g * .6 + nz.r * .4 - .5) * .62, brink = max(1. - abs(side - .45) * 2., 0.), one = uPx / mpp; q.x += W.y * .12;
      float where = smoothstep(.42, .58, clus * .80 + brink * .30 + side * .12), all = 0.;
      for (int i = 0; i < 3; i++) {                                                // the same three brushes at any distance: each size comes and goes with its width on the paper
        float w = i == 0 ? .40 : i == 1 ? .95 : 2.2, on = smoothstep(13., 30., w * one) * (1. - smoothstep(95., 170., w * one));
        if (on > .02) all = max(all, on * axe(vec2(q.x / w + w * 9., W.y / (w * 2.)), 1.3 + w * 3., mpp * 1.2 / w, hair, i == 0 ? .45 : .30) * (.24 + .24 * side) * (i == 0 ? smoothstep(.48, .70, clus + .25 * brink) * 1.2 : 1.));
      }
      extra = all * where;
      float c = (wa.x * .62 + W.y * .10 + (nz.g - .5) * .95 + (nf.g - .5) * .08) / 2.1, ci = floor(c), cv = W.y / 5.6 + axeH(ci * 53.1 + 2.) * 9., cg = axeH(ci * 17.3 + floor(cv) * 29.7), v = fract(cv);
      extra = max(extra, .55 * (1. - smoothstep(.012, .030 + mpp * 1.3, abs(c - ci - .5 + (cg - .5) * .6) * 2.1)) * step(.55, cg) * smoothstep(.02, .10, v) * (1. - smoothstep(.40, .80, v)) * smoothstep(.22, .48, hair));
      C = mix(C, C * vec3(1.14, 1.08, .94), smoothstep(.40, .80, nz.r) * .55 * (1. - side));
    } else {
    float s1 = textureLod(uPaperT, vec2(q.y * .125 + nz.g * .16, q.x * .150 + (nz.r - .5) * .05), lodP(.13 * k, dep)).a, s2 = textureLod(uPaperT, vec2(q.y * .034 + .37, q.x * .046 + (nz.g - .5) * .04), lodP(.04 * k, dep)).a;
    float where = smoothstep(.40, .62, nz.g * .55 + nz.r * .45 + (side - .5) * .40); extra = smoothstep(.55, .70, s1) * where * (.10 + .30 * side) + smoothstep(.58, .74, s2) * (.05 + .20 * side);
    C = mix(C, C * vec3(1.18, 1.10, .92), smoothstep(.45, .75, nf.g) * .5 * (1. - side)); t += (s2 - .5) * .14;
    }
  } else if (kind == 2) {                                                          // water: untouched paper with flowing lines
    bool still = vAux.y > .5;
    float v = still ? fract(W.z * .21) : uv.y, u = still ? W.x : uv.x;
    float w1 = textureLod(uNoise, vec2(u * .040 - uTime * .010, v * .16), 0.).r, w2 = textureLod(uNoise, vec2(u * .058 - uTime * .015, floor(v * 9. + (w1 - .5) * 3.) * .137), 0.).g;
    float q = v * 9. + (w1 - .5) * 3.0, l = abs(fract(q) - .5) * 2., sw = smoothstep(.44, .70, w2), pxl = fwidth(q);
    float strand = (1. - smoothstep(.05 + .13 * sw, .05 + .13 * sw + max(.07, pxl), l)) * smoothstep(.40, .56, w2) * sat(1.3 - pxl * 1.2);
    float edge = still ? .5 : min(v, 1. - v), bank = smoothstep(.16, .0, edge + (w1 - .5) * .10);
    extra = (strand * .40 + bank * .16) * (1. - uNight.x);
    C = mix(C * .86, C * 1.22, smoothstep(.35, .65, w1)); C = mix(C, C * .5 + vec3(.30, .42, .42), smoothstep(.22, .0, edge + (w1 - .5) * .2)); C = mix(C, vec3(.97, .96, .91), strand * .80);
    t = mix(.62, .30, sh); ink = .02 + .05 * w1;
  } else if (kind == 15) {                                                         // cloud bands: left as paper, gold leaf when named
    vec2 q = W.xy * vec2(1.55, 1.75) * 28. / dep, c = floor(q), f = fract(q); float r = fract(sin(dot(c, vec2(12.98, 78.2))) * 437.5), seam = 1. - smoothstep(.0, .07, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
    C = mix(vec3(.80, .58, .22), vec3(.99, .86, .50), .18 + .72 * r + .6 * (nf.r - .5)); C = mix(C, vec3(.66, .44, .18), seam * .55 * step(.25, r));
    C = mix(vec3(1.), C, smoothstep(.2, .55, .6 + (nz.r - .5) * .45)); t = .2; ink = 0.; fog *= .35; C = mix(C, mix(vec3(.60, .63, .68) * (.78 + .36 * r), vec3(.40, .43, .50), seam * .6), uNight.x); line *= 1.15;
  } else if (kind == 3) { lum = (.92 + .3 * (nf.r - .5)) * ao; C = mix(vec3(.97, .90, .74), C, .5); t = .3; ink = .03; }     // lit paper
  else if (kind == 17) {                                                           // straw: coils and spokes
    float r = abs(fract(uv.y * 11.) - .5) * 2., s = abs(fract(uv.x * 46. + floor(uv.y * 11.) * .5) - .5) * 2.; extra = (smoothstep(.78, .95, r) * .18 + smoothstep(.80, .96, s) * .10) * smoothstep(8., 46., 900. / dep); C *= .95 + .12 * nf.g;
  } else if (kind == 5) { float k = sin(uv.x * 9. + uv.y * 3.) * .5 + .5; t += .10 * k - .06; ink *= .5; C *= 1. + .6 * uNight.x; }                        // cloth
  else if (kind == 6) { float s1 = textureLod(uNoise, W.xy * .21 + W.z * vec2(.13, .17) + .37, lodN(.22, dep)).g; extra = smoothstep(.55, .70, s1) * .07; C = mix(C, vec3(.52, .68, .53), .45 * smoothstep(.56, .74, nz.r * .5 + s1 * .5) * smoothstep(.3, .8, N.y)); ink *= mix(.6, 1.05, deepK); }
  else if (kind == 21) { float g = smoothstep(.2, .9, nl * sh + (nf.g - .5) * .6); C *= .90 + .26 * g; ink *= .25; t = min(t, .62); lum = max(lum, .55); }                 // leaf: bells, signs, the one accent
  else if (kind == 10) { C *= .80 + .45 * smoothstep(.3, .9, nl * sh + (nf.r - .5) * .4); }
  else if (kind == 13) { C = mix(C, vec3(1.), .30 + .30 * step(.5, fract((W.x + W.y) * .8 + nz.r * .3))); ink *= .3; }
  else if (kind == 12) t = min(t, .43);                                            // skin
  else if (kind == 19) { float v = textureLod(uPaperT, vec2(W.y * .05 + uTime * .06, W.x * .9), lodP(.6, dep)).a; extra = smoothstep(.56, .75, v) * .22 * (1. - uNight.x); C = vec3(.985, .98, .96) * (1. + .9 * uNight.x); t = .2; ink = 0.; fog *= .7; }
  else if (kind == 20) {                                                           // checked cloth
    vec2 q = uv * vec2(17., 5.6); q.x += .5 * mod(floor(q.y), 2.); vec2 f = abs(fract(q) - .5); float e = .035, k = max(smoothstep(.055 + e, .055, f.x) * step(f.y, .17), smoothstep(.055 + e, .055, f.y) * step(f.x, .17)) * smoothstep(28., 60., 900. / dep); C = mix(C, vec3(.93, .92, .88), k * .85); ink *= 1. - .9 * k;
  } else if (kind == 18) { float r = abs(fract(uv.y * 9.) - .5) * 2., s = textureLod(uPaperT, vec2(uv.y * .3, uv.x * 1.7), lodP(.25, dep)).a; extra = smoothstep(.74, .94, r) * .25 + smoothstep(.5, .7, s) * .16; }    // roof courses
  else if (kind == 4 || kind == 22) { C *= mix(vec3(1.), vec3(1.85, 1.52, 1.22), uNight.x); ink *= .4; t = min(t, kind == 4 ? mix(.66, .80, step(0., floodAt(W, vRev, vRevX.x))) : .80); }                                                                               // paper
  else if (kind == 7) { float s = textureLod(uPaperT, vec2(uv.y * .35 + W.y * .1, uv.x * .8 + W.x * .2), lodP(.6, dep)).a; extra = smoothstep(.52, .72, s) * .20; }          // wood grain

#ifndef PUPPET                                                                       // people shake the snow off
  if (uNight.y > 0. && kind != 2 && kind != 3 && kind != 15) { float s = smoothstep(.52, .70, N.y + (nf.g - .5) * .5) * uNight.y * (kind == 22 ? 0. : kind == 5 ? .2 : 1.); C = mix(C, vec3(.98, .99, 1.), s); ink *= 1. - s; extra *= 1. - .8 * s; }
#endif
  if (emit > 0.) lum = max(lum, emit);
  float wash = washes(t) * (kind == 1 ? .82 : kind == 4 || kind == 22 ? .85 : 1.); shadeOf = sat(wash * 1.9) * (kind == 21 || kind == 22 ? .25 : 1.);
  float tone = 1. - (1. - ink * mix(.62 + .76 * nz.r, .88 + .24 * nz.r, deepK)) * (1. - wash) * (1. - extra);
  if (uWave.w > -1e3) {                                                            // a flood runs over everything, whatever it is called: a wet ring on the paper
    float wv = (uWave.w - distance(W, uWave.xyz)) * uPpm + (nz.r - .5) * 260. + (nf.g - .5) * 90.;
    tone = 1. - (1. - tone) * (1. - .22 * smoothstep(-10., 0., wv) * exp(-max(wv, 0.) / 24.) - .09 * smoothstep(-4., 0., wv) * exp(-max(wv, 0.) / 230.));
  }
  C *= 1. + (nf.g - .5) * .16; float nigh = smoothstep(.075, .022, dep * uMpp), sw2 = mix(nz.g, nf.g, nigh) * .55 + nz.r * .45;      // far away the small noise would chop a line into dashes: use the large one there
#ifdef PUPPET                                                                        // people: the brush presses more or less, but it never leaves the paper
  line *= (.74 + .42 * smoothstep(.28, .74, sw2)) * mix(.88, 1.30, smoothstep(.30, .86, t));
#else
  line *= (.26 + .95 * smoothstep(.28, .74, sw2)) * mix(1., mix(smoothstep(.12, .34, nz.r), smoothstep(.18, .36, nf.r), nigh), .85) * mix(.72, 1.34, smoothstep(.30, .86, t));
#endif
  float use = vRevX.w; line = mix(line, 1.8, use);
  float flood = floodAt(W, vRev, vRevX.x);
  C = mix(C, C * 1.15 + .06, vRevX.y * (.5 + .5 * sin(uTime * 3.2)));               // glow(): a hint
  if (vAux.x < 3.5) line = 0.;
//#FRAG
  pigment(C, tone, W, N, dep, fog, vAux.x, line, flood, vRevX.x, lum);
  if (use > .5) oB.y = -oB.y;                                                      // the ink layer clears bare paper around it
}`;

/** Depth only, for the shadow maps. */
export const DEPTH_FRAG = /* glsl */ `
precision mediump float;
layout(location = 0) out vec4 oCol;
void main() { oCol = vec4(1.); }`;

/** Fullscreen triangle. SKY_VERT puts it at the far end, so only what nothing covers is painted. */
export const FULL_VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
export const SKY_VERT = /* glsl */ `
in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`;

/** Sky: hand-wiped gradient, two far ridges that dissolve downwards, sun or moon left as bare paper. */
export const SKY_FRAG = GLOBALS + REVEAL + PIGMENT + /* glsl */ `
in vec2 vUv; uniform vec4 uPan; uniform float uAspect;
uniform vec4 uDisc;      // sun or moon: x, y (picture heights from the bottom left), radius, 1 = on
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y), a = p + uPan.xy * .12;                    // far away: moves slowly with the camera
  vec4 nz = texture(uNoise, a * vec2(.45, .9) + .13), n2 = texture(uNoise, a * vec2(.23, 1.3) + vec2(uTime * .002, .4)); float y = p.y;
  float tone = smoothstep(.74, 1.10, y + (nz.r - .5) * .20) * .13;
  float nt = uNight.x; vec3 C = mix(mix(mix(vec3(1.), uLowC, .30), mix(uLowC, uTop, .45), nt), uLowC, smoothstep(.92, .52, y + (nz.g - .5) * .12)); C = mix(C, uTop, smoothstep(.78, 1.03, y + (nz.r - .5) * .20));
  vec2 q = p - uDisc.xy; float r = length(q) / uDisc.z, dn = (nz.g - .5) * .05, on = min(uDisc.w, 1.), moon = max(nt, clamp(uDisc.w - 1., 0., 1.)), halo = exp(-max(r - 1., 0.) * 1.25) * on; tone += halo * .13 * smoothstep(.96, 1.04, r + dn) * (.6 + .8 * nz.r);
  for (int i = 0; i < 2; i++) {
    float f = float(i), h = uHorizon + .105 - f * .060; vec2 ab = texture(uNoise, vec2(a.x * (.40 + f * .17) + f * .37, .21 + f * .31)).rg; h += (ab.x - .5) * (.26 - .05 * f) + (ab.y - .5) * .05; float d = h - y;
    float e = smoothstep(0., .0022, d), g = e * exp(-max(d, 0.) * (17. + f * 5.)); tone = mix(tone, 0., e * .85); tone += g * (.09 + .045 * f) * (.65 + .7 * nz.g);
    vec3 rc = mix(uTop, mix(uLowC, uFog.rgb, .5), .26 + .16 * f); C = mix(mix(C, mix(mix(vec3(1.), uLowC, .45), mix(uLowC, uTop, .25), nt), e), rc, g * .70);
  }
  float disc = (1. - smoothstep(1. - .008 / uDisc.z * .5, 1. + .004 / uDisc.z * .5, r + dn)) * on; tone *= 1. - disc;
  if (moon > 0.) { C += vec3(.30, .36, .46) * halo * .55 * (.6 + .8 * nz.g) * nt; C = mix(C, vec3(1., .985, .93) * (.93 + .12 * nz.r), disc * moon); }
  C = mix(C, mix(vec3(.90, .46, .20), vec3(.97, .76, .36), smoothstep(-.8, .7, q.y / uDisc.z + (nz.r - .5) * .8)), disc * (1. - moon));
  vec2 rx = revX(0); float fl = floodAt(uEye + uFwd * (uLook + 26.), uRev[0], rx.x);
  oA = vec4(carry(C, tone, fl, rx.x), tone); oB = vec4(24. / 400., 0., fl, 0.);
}`;

/** Pass 2, 3 reads: contours from depth and ids. One texel wide, weighted by the nearer surface. Alpha carries the flood distance along. */
export const EDGE_FRAG = /* glsl */ `
precision highp float; uniform sampler2D tB; uniform vec4 uRes; out vec4 o;
float e(vec4 c, vec4 n) {
  float d = abs(abs(c.y) - abs(n.y)), a = max(c.x, n.x), w = floor(c.x >= n.x * .9995 ? c.w : n.w) / 31.; float j = (a - min(c.x, n.x)) / a, s = min(fract(c.w), fract(n.w)) / 12.;
  float k = d < .5 ? smoothstep(.0035, .011, j - 1.9 * s) : (abs(floor(abs(c.y) * .25) - floor(abs(n.y) * .25)) > .5 ? 1. : .40); return k * w;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), m = ivec2(uRes.zw) - 1; vec4 c = texelFetch(tB, p, 0), r = texelFetch(tB, min(p + ivec2(1, 0), m), 0), u = texelFetch(tB, min(p + ivec2(0, 1), m), 0);
  o = vec4(max(e(c, r), e(c, u)), 0., c.y < 0. ? 1. : 0., .5 + .5 * c.z / (abs(c.z) + 80.));
}`;

/** Pass 3, quarter size, 8 reads of small mips: colour that has crept sideways, and the grey aura a wet dark mass breathes into the sheet. */
export const WASH_FRAG = /* glsl */ `
precision highp float; uniform sampler2D tA; uniform sampler2D tE; uniform vec4 uRes; uniform vec2 uUse; uniform float uPx; in vec2 vUv; out vec4 o;
void main() {
  vec2 T = uPx / uRes.xy, d = T * vec2(9., 4.), g = T * vec2(-4., 9.), uv = vUv * uUse, top = uUse - 6. / uRes.xy;
  vec3 c = (textureLod(tA, min(uv + d, top), 3.).rgb + textureLod(tA, min(uv - d, top), 3.).rgb + textureLod(tA, min(uv + g, top), 3.).rgb + textureLod(tA, min(uv - g, top), 3.).rgb) * .25;
  vec3 e = .5 * (textureLod(tE, min(uv + d * .4, top), 2.6).rgb + textureLod(tE, min(uv - d * .4, top), 2.6).rgb), k = .5 * (textureLod(tE, min(uv + g * 3., top), 5.).rgb + textureLod(tE, min(uv - g * 3., top), 5.).rgb);
  e.r *= 2.; k.r *= 2.;
  o = vec4(c, .5 + .5 * min(.55 * max(e.r, e.g) + .75 * max(k.r, k.g), 1.) - .5 * smoothstep(.02, .42, max(e.b, k.b * 1.3)));
}`;

/** Pass 4, 10 reads: washi, pigment, ink, and the wet front. */
export const COMPOSITE_FRAG = /* glsl */ `
precision highp float; precision highp int;
uniform sampler2D tA; uniform sampler2D tE; uniform sampler2D tW; uniform sampler2D uSheet; uniform sampler2D uNoise;
uniform vec4 uRes;       // xy = target size, zw = used part, all in target pixels
uniform vec2 uUse; uniform vec2 uOut;   // uOut = size of what we draw into
uniform float uPx;       // target pixels per paper pixel
uniform float uAspect; uniform vec4 uPan; uniform vec4 uNight; uniform float uTime;
uniform vec3 uPaper; uniform vec3 uInk; uniform float uMargin; uniform float uAllNamed;
in vec2 vUv; out vec4 o;
float sat(float x) { return clamp(x, 0., 1.); }
void main() {
  vec2 S0 = vec2(vUv.x * uAspect, vUv.y) * 900., P = S0 + uPan.xy * 900.;         // on the screen; on the sheet, which moves with the camera
  vec4 pap = texture(uSheet, P / 1024.), nz = texture(uNoise, P / 1250. + .31); float gr = pap.r - .5;
  vec2 top = uUse - .6 / uRes.xy, T = 1. / uRes.xy;
  vec2 br = nz.rg - .5; float an = uTime * .4 + nz.b * 4.; br = vec2(br.x * cos(an) - br.y * sin(an), br.x * sin(an) + br.y * cos(an));
  vec2 q = vUv * uUse + br * 3.2 * uPx * T, h = T * vec2(.62, .30);
  vec4 A = .5 * (texture(tA, min(q + h, top)) + texture(tA, min(q - h, top))), S = texture(tW, vUv * uUse); float breath = max(S.a * 2. - 1., 0.);
  // contour: blur, then threshold, so weight becomes width, corners pool and weak lines break
  vec4 e0 = texture(tE, min(q, top)); vec2 a = T * uPx * vec2(1.3, .45), b = T * uPx * vec2(-.45, 1.3);
  vec4 e1 = texture(tE, min(q + a, top)), e2 = texture(tE, min(q - a, top)), e3 = texture(tE, min(q + b, top)), e4 = texture(tE, min(q - b, top)); float s = 2. * (e0.r * .28 + (e1.r + e2.r + e3.r + e4.r) * .18);
  vec4 fd = abs(vec4(e1.a, e2.a, e3.a, e4.a) - e0.a); float jump = smoothstep(.05, .16, max(max(fd.x, fd.y), max(fd.z, fd.w)));      // the outline between a named and an un-named thing is not a wet front
  float ln = smoothstep(.055, .20, s + gr * .06) * (.80 + .28 * nz.g), st = e0.g * (1. - .25 * gr), ink = 1. - (1. - ln) * (1. - st), halo = sat((.5 - S.a) * 2.6) * (1. - step(.5, e0.b));
  // ---- the wet front, in pixels of paper, positive = inside. Water leads, pigment follows, droplets are thrown ahead.
  float P0 = 999., water = 1., pig = 1., rimW = 0., rimP = 0., wet = 0., near = 0., band = 0.;
  if (uAllNamed < .5) {
    float ft = clamp(e0.a * 2. - 1., -.985, .985), f = 80. * ft / (1. - abs(ft)); float lob = (nz.r - .5) * 230. + (pap.g - .5) * 160., reach = smoothstep(-(40. + 250. * pap.a), -6., f + (nz.r - .5) * 130.), drop = (pap.b - .5) * 64. - (1. - reach) * 44.;
    float W0 = max(f + lob * .88 + 52. * (.55 + nz.g), drop + 4.); P0 = max(f + lob, drop);
    water = smoothstep(-1., 2., W0); pig = smoothstep(-2., 7., P0); rimW = exp(-W0 * W0 * .12); rimP = pig * exp(-max(P0 - 3., 0.) / 12.); wet = water * exp(-max(P0, 0.) / 190.); band = pig * exp(-max(P0, 0.) / 52.); near = exp(-max(-P0, 0.) / 22.);
    water = max(water, jump); pig = max(pig, jump); rimW *= 1. - jump; rimP *= 1. - jump; wet *= 1. - jump; band *= 1. - jump;
  }
  // un-named: a finished ink drawing
  vec2 vg = vUv - vec2(.53, .42); float vig = smoothstep(.16, .62, dot(vg, vg) * 1.5), cl = (nz.g - .5) * .8; vec3 paper = uPaper * (1. + gr * .05);
  float tone = (A.a * (1. + (gr * .60 + cl) * (1. - .65 * A.a)) + breath * (.21 + .12 * cl) + vig * .07 * (1. + cl)) * (1. - .85 * halo); vec3 U = paper * mix(vec3(1.), uInk * 1.35, sat(tone));
  // named: the same washes, now mineral pigment on the same sheet
  float settle = smoothstep(6., 170., P0); vec3 C = mix(mix(S.rgb, A.rgb, .30), A.rgb, settle), tint = pow(max(S.rgb, vec3(.02)), vec3(1.75)) * mix(vec3(1.), vec3(.62, .76, .84), smoothstep(.50, .95, min(S.r, min(S.g, S.b)))); C = mix(C, tint, max(.85 * rimP, .55 * band));
  float blot = smoothstep(.07, .0, abs(nz.g - .5 + gr * .10)) * wet;
  float dens = .86 + A.a * .95 + gr * .46 + cl * .45 + breath * .34 + vig * .22 + rimP * 1.35 + band * .75 + wet * .40 + blot * .45;
  vec3 N = paper * pow(max(C, vec3(.004)), vec3(max(dens, .2))) * mix(vec3(1.), vec3(.66, .64, .74), sat(A.a * .34 + rimP * .10));
  N = mix(N, paper * mix(vec3(1.), vec3(.42, .52, .78), uNight.x * .8), halo * .60);                                   // bare paper around what can be used
  vec3 damp_ = U * mix(vec3(1.), pow(tint, vec3(.16 + .42 * near)), water) * (1. - rimW * .16 * water), col = mix(damp_, N, pig);
  if (halo > .02) {                                                               // and flakes of cut gold leaf scattered in it, denser near the thing
    vec2 c = P / 11. + (nz.rg - .5) * 2., i = floor(c); vec3 h = fract(sin(vec3(dot(i, vec2(12.98, 78.23)), dot(i, vec2(39.34, 11.13)), dot(i, vec2(73.15, 52.23)))) * 43758.5); vec2 f = c - i - .5 - (h.xy - .5) * .5; f = vec2(f.x * cos(h.z * 6.) - f.y * sin(h.z * 6.), f.x * sin(h.z * 6.) + f.y * cos(h.z * 6.));
    float sz = .06 + .20 * h.z * h.z, fl = smoothstep(.05, -.03, max(abs(f.x), abs(f.y) * (1. + h.x)) - sz) * step(1. - .85 * halo, h.y);
    col = mix(col, mix(vec3(.80, .56, .18), vec3(1., .86, .48), .5 + .5 * sin(uTime * (.8 + h.x) + h.y * 40.)) , fl * smoothstep(.05, .35, halo) * .95);
  }
  vec3 deep = min(pow(max(A.rgb, vec3(.01)), vec3(1.7)) * .42, vec3(.34)), ic = mix(uInk, deep, pig * (.16 + .54 * st * (1. - ln)));      // ink drinks some of the colour it sits in
  col = mix(col, ic, sat(ink * (1. - .12 * wet))); col *= 1. - .16 * breath * wet;
  col += smoothstep(.56, .74, nz.g + gr * .4) * wet * pig * (1. - settle) * .07;
  if (uNight.x > 0.) col += vec3(.80, .40, .13) * max(S.r - S.b - .18, 0.) * .60 * uNight.x * pig;            // warm light creeps through the wet sheet
  // the sheet itself: paint and line stop short of the edge. This edge belongs to the screen, it does not move.
  if (uMargin > 0.) {
    vec2 ed = min(S0, vec2(uAspect, 1.) * 900. - S0); float e = min(ed.x, ed.y) - uMargin + (pap.g - .5) * uMargin * 1.5 + (nz.r - .5) * uMargin * .8;
    vec3 sheet = mix(uPaper, vec3(.50, .55, .66), uNight.x * .55 * pig) * (1. + gr * .06); col = mix(sheet, col * (1. - .22 * exp(-max(e, 0.) / 5.)), smoothstep(-.8, 1.4, e));
  }
  o = vec4(col, 1.);
}`;

/**
 * Between scenes a broad wet brush washes the sheet in three strokes, each from the other side: with water (paper) by day, with ink by night.
 * Drawn last, over halos, weather and lettering, and only while it moves. 1 read. Premultiplied: rgb = cover, a = how much of the picture is gone.
 */
export const WIPE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uSheet; uniform float uAspect; uniform vec3 uPaper; uniform vec3 uInk;
uniform vec4 uWipe;      // x = how far the ink has closed 0..1, y = angle, z = 0 paper .. 1 ink, w = seed
uniform vec4 uSoak;      // xy = where she is in the picture, z = 1: the white runs together towards her, and the next place soaks out of the paper from where she stands. 0 = the three strokes
in vec2 vUv; out vec4 o;
float sat(float x) { return clamp(x, 0., 1.); }
float hairs(float x) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(fract(sin(i * 12.71) * 4375.85), fract(sin((i + 1.) * 12.71) * 4375.85), f); }      // bristles of a flat brush
void main() {
  vec4 pap = texture(uSheet, vec2(vUv.x * uAspect, vUv.y) * 900. / 1024. + uWipe.w); float gr = pap.r - .5, lob = pap.g - .5;
  float a = sin(uWipe.y * 3.) * .18, cs = cos(a), sn = sin(a), dir = cos(uWipe.y) < 0. ? -1. : 1., m = 0., rim = 0., hair = 0.; vec2 c = (vUv - .5) * vec2(uAspect, 1.), r = vec2(c.x * cs + c.y * sn, c.y * cs - c.x * sn);
  if (uSoak.z > .5) {
    vec2 q = (vUv - uSoak.xy) * vec2(uAspect, 1.), u = q / (length(q) + 1e-4); float far = length(max(uSoak.xy, 1. - uSoak.xy) * vec2(uAspect, 1.)), sd = uWipe.w * 90., R = (1. - uWipe.x) * (far + .30);
    float run = hairs(u.x * 4. + sd) * .42 + hairs(u.y * 4. + sd * 2.) * .42 + hairs(u.x * 15. + u.y * 9. + sd * 3.) * .26 + hairs(u.y * 37. - u.x * 23. + sd * 5.) * .10 + lob * .9 + gr * .10;     // along the fibres it runs further
    float e = length(q) - R + (run - .6) * (.04 + .24 * min(R, .9)) * min(R * 5., 1.); m = smoothstep(0., .004, e); hair = .5 + gr;
    rim = m * (exp(-max(e, 0.) / .007) * 3.4 + exp(-max(e, 0.) / .045) * .9);     // what the water has carried along dries at the edge
  } else for (int i = 0; i < 3; i++) {
    float d = i == 1 ? -dir : dir, y = r.y - (1. - float(i)) * .44, t = sat((uWipe.x - float(i) * .23) / .54), sd = uWipe.w * 90. + float(i) * 17., H = uAspect * .5 + .36;
    float h = hairs(y * 46. + sd) * .55 + hairs(y * 150. + sd * 3.) * .45, f = mix(-H, H, t * t * (3. - 2. * t)) - r.x * d + (h - .5) * .20 + lob * .10, e = min(f, (.30 - (i == 0 ? max(-y, 0.) : i == 2 ? max(y, 0.) : abs(y)) + lob * .06) * 1.6);      // the outer strokes run off the sheet
    float k = smoothstep(0., .005, e) * (1. - .92 * smoothstep(.56, .74, h) * exp(-max(f, 0.) / .10) * step(t, .995)); m = 1. - (1. - m) * (1. - k); rim = rim * (1. - .75 * k) + smoothstep(-.010, .0, e) * exp(-max(e, 0.) / .012); hair = mix(hair, h, k);
  }
  if (uWipe.x > .999) m = 1.;
  o = vec4(mix(uPaper * (1. + gr * .06 - .05 * hair) * (1. - .16 * min(rim, 4.5)), uInk * (.80 + .55 * hair + .3 * gr), uWipe.z) * m, 1. - (1. - m) * (1. - .30 * sat(rim) * (1. - m)));
}`;

/** Only used when the screen has more pixels than we paint: stretches the finished print to the screen's own resolution. */
export const PRESENT_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D tSrc; uniform vec2 uUse;
layout(location = 0) out vec4 o;
void main() { o = vec4(texture(tSrc, vUv * uUse).rgb, 1.); }`;

/**
 * For fragment shaders of see-through things in ctx.fx: they are drawn on the finished print, where there is no depth buffer.
 * Give the material uniforms tB, uUse, uOut from app.pipe.fxUniforms and discard when hiddenAt(distance along the view) is true.
 */
export const FX_HIDE = /* glsl */ `
uniform sampler2D tB; uniform vec2 uUse; uniform vec2 uOut;
bool hiddenAt(float dep) { return 24. / dep < textureLod(tB, gl_FragCoord.xy / uOut * uUse, 0.).x * .996; }
`;

/** A drop of ink where the player clicked: rings run outwards on the ground, or around a thing. Goes into the pigment layer (paintMaterial). */
export const DROP_VERT = /* glsl */ `
precision highp float;
in vec3 position; in float slot; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uDrop[4];     // xyz, age 0..1 (>= 1: none)
uniform vec4 uDropK[4];    // radius, 1 = facing the viewer instead of lying on the ground, seed
out vec2 vP; out float vT; out float vSeed;
void main() {
  vec4 d = uDrop[int(slot + .5)], k = uDropK[int(slot + .5)]; vP = position.xy; vT = d.w; vSeed = k.z;
  vec4 v = viewMatrix * vec4(d.xyz + (k.y > .5 ? vec3(0.) : vec3(position.x, 0., -position.y) * k.x), 1.); if (k.y > .5) v.xy += position.xy * k.x;
  gl_Position = d.w >= 1. ? vec4(2., 2., 2., 1.) : projectionMatrix * vec4(v.xyz * (k.y > .5 ? .97 : .994), 1.);
}`;
export const DROP_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in float vT; in float vSeed; uniform vec3 uInk; layout(location = 0) out vec4 o;
void main() {
  float a = atan(vP.y, vP.x), r = length(vP) * (1. + .035 * sin(a * 3. + vSeed) + .02 * sin(a * 7. - vSeed * 2.)), t = 1. - (1. - vT) * (1. - vT) * (1. - vT), fade = 1. - vT * vT;
  float R1 = .16 + .76 * t, R2 = .10 + .44 * t, w = .055 * (1. - vT) + .012, k = smoothstep(w, w * .25, abs(r - R1)) * .85 + smoothstep(w * .8, w * .2, abs(r - R2)) * .55 + smoothstep(.13, .06, r) * smoothstep(.45, .0, vT);
  k *= fade * (.75 + .25 * sin(a * 2. + vSeed * 5.)); if (k < .02) discard; k = min(k, .92);
  o = vec4(uInk * k, k);
}`;

/** Painted light: soft discs around lanterns and windows. Instanced quads, no texture. */
export const HALO_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iPos; in vec4 iCol;   // iPos: xyz, radius (or, for a lamp that moves, its number in uLive and -1); iCol: rgb, word channel / 255
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRev[64]; uniform vec4 uRevX[32]; uniform float uTime; uniform vec4 uNight; uniform vec4 uLive[24];
out vec2 vP; out vec4 vC; out float vDep;
void main() {
  vec4 at = iPos.w < 0. ? uLive[int(iPos.x + .5)] : iPos;
  int ch = int(iCol.a * 255. + .5);
  vec4 rv = uRev[ch], rx = uRevX[ch >> 1]; float st = (ch & 1) == 0 ? rx.x : rx.z;
  float k = smoothstep(0., 2., rv.w - distance(at.xyz, rv.xyz)); if (st < 0.) k = 1. - k;
  k *= uNight.x * uNight.z * (.93 + .07 * sin(uTime * 7. + at.x * 5.) * sin(uTime * 3.1 + at.z * 3.));
  vP = position.xy; vC = vec4(iCol.rgb * k, min(k, 1.));   // a lamp that is only half lit covers only half: otherwise it leaves a grey patch at dusk
  vec4 p = viewMatrix * vec4(at.xyz, 1.); vDep = -p.z - min(at.w * .5, 1.2);
  p.xy += position.xy * at.w * step(.004, k);
  gl_Position = projectionMatrix * p;
}`;
export const HALO_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in vec4 vC; in float vDep; layout(location = 0) out vec4 o;
void main() { // what stands a little in front of the lamp comes out of the glow softly: a hard cut would draw a patch on every round body
  float r = length(vP), a = max(0., 1. - r); if (a <= 0.) discard; a *= smoothstep(-.8, 0., 24. / max(textureLod(tB, gl_FragCoord.xy / uOut * uUse, 0.).x, 1e-4) - vDep); if (a < .004) discard;
  a = a * a * (.30 + .9 * a * a * a); o = vec4(vC.rgb * a, a * .55 * vC.a); }`;

/** Weather: a box of falling things that travels with the camera. All motion happens here. */
export const DRIFT_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 seed;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec3 uCentre; uniform vec3 uBox;
uniform vec4 uFall;      // speed down, sideways wander, size, spin
uniform vec4 uShape;     // stretch, flatness of flutter, rise (sparks), share of the instances to show
uniform vec3 uTintA; uniform vec3 uTintB; uniform vec2 uDrift; uniform vec4 uNight; uniform vec4 uWind;   // uDrift = how far the wind has carried it so far, x and z
uniform vec4 uRev[64]; uniform vec4 uRevX[32]; uniform float uRound;   // 0 = rain, 1 = flakes and petals, 2 = maple leaves
out vec3 vC; out vec2 vP; out float vF; out float vDep;
void main() {
  float t = uTime, on = step(seed.w, uShape.w);
  vec3 p = seed.xyz * uBox + vec3(uDrift.x, -uFall.x * (.7 + .6 * seed.x) * t, uDrift.y);
  p.xz += uFall.y * vec2(sin(t * (.6 + seed.y) + seed.z * 40.), cos(t * (.5 + seed.z) + seed.x * 40.));
  p = mod(p - uCentre + uBox * .5, uBox) - uBox * .5;                      // endless box around the picture
  float edge = 1. - smoothstep(.42, .5, max(abs(p.x) / uBox.x, max(abs(p.y) / uBox.y, abs(p.z) / uBox.z)));
  p += uCentre;
  float a = uFall.w > 0. ? t * uFall.w * (.6 + seed.y) + seed.x * 6.28 : (viewMatrix * vec4(uWind.x, 0., uWind.z, 0.)).x * (.10 + uWind.y * .42), b = t * uFall.w * .7 * (.5 + seed.z) + seed.y * 6.28;
  vec2 q = position.xy * vec2(1., uShape.x); q.y *= mix(1., abs(sin(b)) * .85 + .15, uShape.y);
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z; edge *= smoothstep(.30, .62, vDep / max(1., -(viewMatrix * vec4(uCentre, 1.)).z));      // nothing as large as a coin right before the lens
  float big = seed.w / max(uShape.w, .01);
  e.xy += q * uFall.z * (.45 + 1.1 * big * big * big) * on * edge;
  vC = mix(uTintA, uTintB, fract(seed.x * 7.3)) * (.85 + .15 * sin(b)); if (uRound < .5) vC = mix(vec3(.40, .47, .55), vC, uNight.x);       // rain: dark lines on light paper, light ones at night
  float nm = smoothstep(0., 2., uRev[0].w - distance(p, uRev[0].xyz)), st = uRevX[0].x; if (st < 0.) nm = 1. - nm;
  vC = mix(vec3(dot(vC, vec3(.3, .59, .11)) * .55 + .10), vC, nm * abs(st));                                                            // no colour falls through a world that has none
  vP = position.xy; vF = on * edge * (.45 + .5 * big);
  gl_Position = projectionMatrix * e;
}`;
export const DRIFT_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec3 vC; in vec2 vP; in float vF; in float vDep; uniform float uRound; uniform float uAdd; layout(location = 0) out vec4 o;
void main() {
  float r = length(vP), d = r * (1. + .07 * sin(atan(vP.y, vP.x) * 3. + vF * 30.)), a = smoothstep(1., .35, d);
  if (uAdd > .5) a = (1. - d) * (1. - d);
  else if (uRound < .5) { d = max(abs(vP.x), abs(vP.y)); a = (1. - vP.x * vP.x) * smoothstep(1., .2, abs(vP.y)) * .95; }
  else if (uRound > 1.5) {                                                        // seven lobes and a stem
    vec2 p = vec2(vP.x, vP.y + .10); r = length(p); float k = atan(p.x, p.y) / .88, i = floor(k + .5), L = abs(i) < .5 ? 1. : abs(i) < 1.5 ? .92 : abs(i) < 2.5 ? .66 : .34;
    d = r - max(mix(.24, L, pow(max(1. - abs(k - i) * 2.04, 0.), 1.35)), p.y < 0. ? .05 / max(abs(p.x) / r, .05) : 0.); a = smoothstep(.05, -.03, d); d = a > .01 ? 0. : 2.;
  }
  if (d > 1. || vF < .02 || hiddenAt(vDep)) discard;
  a *= min(vF * 1.3, 1.);
  o = vec4(vC * a, uAdd > .5 ? 0. : a);
}`;
