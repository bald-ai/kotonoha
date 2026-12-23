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
 *   then light halos and weather straight onto the print (they hide behind things by reading tB: hiddenAt()).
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

export const WORLD_VERT = GLOBALS + WIND + REVEAL + /* glsl */ `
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
  if (sw > 0. && ax.z != 2.) wp += windAt(wp, sw, phase);

  // Constants per word channel; the wave front lifts things a little as it passes.
  int ch = int(ax.x + .5);
  vec2 r2 = revX(ch); float lift = floor(r2.y) * .01;
  vRev = uRev[ch]; vRevX = vec4(r2.x, fract(r2.y), lift, 0.);
  if (lift > .005) { float q = (distance(wp, vRev.xyz) - vRev.w) / (.7 + vRev.w * .06); wp.y += lift * .16 * exp(-q * q) * smoothstep(0., .8, wp.y + .6); }
  // Line weight: 0 thin scenery, 1 normal, 2 bold, 3 = something to use, heavy while it can be used.
  float weight = rank < .5 ? .52 : rank < 1.5 ? .72 : .95;
  if (rank > 2.5) { float near = 0.; for (int i = 0; i < 16; i++) { float w = uUsable[i].w; if (w > 0.) near = max(near, fract(w) * 1.02 * step(distance(wp, uUsable[i].xyz), floor(w) * .01)); } vRevX.w = near; weight = mix(.72, 1.75, near); }
//#VERT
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
uniform vec4 uDay2;         // x = strength of cast shadows, y = night on the right half of the world only
uniform vec3 uAmb; uniform vec3 uKey;         // night light: from the sky, from the moon
uniform vec4 uLan[16];       // lanterns: xyz, strength
uniform vec4 uFog;           // mist colour (named world), a = strength at full distance
uniform vec4 uAir;           // fog near, fog far (metres behind the look plane), mist amount, mist top
uniform float uLook;         // distance from the camera to the look plane
uniform float uPpm;          // paper pixels per metre at the look plane
layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB;
float sat(float x) { return clamp(x, 0., 1.); }
// how far a thing has gone into the mist: 0 here, 1 untouched paper
float farAt(float dep) { return uFog.a * .62 * (1. - exp(-max(dep - uLook - uAir.x, 0.) / max(uAir.y - uAir.x, 1.) * 2.2)); }
float mistAt(vec3 W, float dep, float n) { float low = uAir.z * smoothstep(uAir.w, uAir.w - 2.6, W.y + (n - .5) * 3.); return 1. - (1. - farAt(dep)) * (1. - low); }
// darkness -> layered washes, each with the darker rim it leaves when it dries
float washes(float t) {
  float a = smoothstep(.45, .485, t), ra = a * (1. - smoothstep(.485, .585, t)), b = smoothstep(.70, .74, t), rb = b * (1. - smoothstep(.74, .85, t));
  return 1. - (1. - .185 * a) * (1. - .13 * ra) * (1. - .25 * b) * (1. - .13 * rb);
}
float floodAt(vec3 W, vec4 rev, float strength) { float f = clamp((rev.w - distance(W, rev.xyz)) * uPpm, -900., 900.); return strength < 0. ? -f : f; }
vec3 lanterns(vec3 W, vec3 N) {
  vec3 s = vec3(0.); int n = int(uNight.w + .5);
  for (int i = 0; i < n; i++) { vec3 L = uLan[i].xyz - W; float d2 = dot(L, L); s += uLan[i].w * max(0., .35 + .65 * dot(N, L) / sqrt(d2 + .01)) / (1. + d2 * .42 + d2 * d2 * .012); }
  return s * vec3(1.9, 1.02, .36);
}
void pigment(vec3 C, float tone, vec3 W, vec3 N, float dep, float fog, float id, float line, float flood, float strength, float lum) {
  float nt = mix(uNight.x, smoothstep(-.35, .35, W.x), uDay2.y);
  C = mix(vec3(1.), C, abs(strength));                                            // a faint tint while only some words are found
  if (nt > 0.) {
    vec3 lit = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.);
    C = mix(C, C * lit, nt) + C * lanterns(W, N) * nt;
    C = mix(C, vec3(1., .72, .36) * 1.06, lum * nt);
    C = mix(C, C / (1. + max(max(C.r, C.g), C.b) * .45) * 1.30, nt * (1. - min(lum, 1.)));
  }
  vec3 air = mix(mix(vec3(1.), uFog.rgb, .55), uAmb * 1.9 + vec3(.02), nt);
  float fc = 1. - (1. - fog) / (1. - .62 * farAt(dep));
  oA = vec4(mix(C, air, sat(fc)), tone * (1. - fog));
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
//#HEAD
float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec3 W = vWp.xyz, N = normalize(vN); float dep = vWp.w;
  if (dot(N, normalize(uEye - W)) < -.12) N = -N;
  int kind = int(vAux.z + .5);
  vec3 C = vCol.rgb; float ao = vCol.a, line = vAux.w, emit = 0.;
  vec2 uv = vUv;
  vec4 nz = texture(uNoise, W.xz * .052 + W.y * vec2(.031, .047)), nf = texture(uNoise, W.xy * .21 + W.z * vec2(.13, .17));
  float fog = mistAt(W, dep, nz.r), lum = 0., extra = 0.;
#define base C
#define wp W
//#SURFACE
#undef base
#undef wp
  float ink = .62 * pow(1. - luma(C), 1.7);                                        // dark things are painted dark before they have a colour
  vec3 so = (nf.rgb - .5) * vec3(.0022, .0022, 0.);
  float sh = texture(uShadowS, clamp(vS + so, 0., 1.));
  if (abs(vD.x - .5) < .5 && abs(vD.y - .5) < .5 && vD.z < 1.) sh = min(sh, texture(uShadowD, vD));
  sh = mix(1., sh, uDay2.x);
  float nl = max(dot(N, uSun), 0.);
  float t = 1. - (.62 * nl * sh + .38 * (.5 + .5 * N.y)); t += (nf.r - .5) * .20 + (nz.g - .5) * .12 + (1. - ao) * .34;

  if (kind == 9) {                                                                 // earth: pigment lies in puddles, bare paper between
    float g = smoothstep(.26, .60, nz.r * .75 + nf.g * .25);
    C = mix(mix(vec3(1.), C, .58), C, .25 + .75 * g); C = mix(C, C * vec3(.93, .98, .92), smoothstep(.55, .8, nz.g) * .6); t -= .06; ink *= .5;
  } else if (kind == 1) {                                                          // leaves in clumps
    C = mix(C, uLeaf.rgb * (.55 + .75 * luma(C)), uLeaf.a);
    float d = smoothstep(.10, .34, nf.b); C *= .90 + .22 * nf.a; extra = (1. - d) * .16; t += (nf.a - .5) * .20; ink *= .8 + .5 * nf.a;
  } else if (kind == 16) {                                                         // cliffs and mountains: hemp-fibre strokes running down the slope
    vec2 q = vec2(dot(W.xz, vec2(.83, -.55)), W.y); float k = dep - uLook > 14. ? .22 : 1.; q *= k; q.x += (nz.g - .5) * 1.6;
    float s1 = texture(uNoise, vec2(q.x * .55, q.y * .085)).g, s2 = texture(uPaperT, vec2(q.y * .05 + s1 * .1, q.x * .17)).a, side = smoothstep(.34, .80, t);
    float cun = smoothstep(.54, .62, s1 + (side - .5) * .22) * smoothstep(.36, .60, s2 + side * .18); extra = cun * (.10 + .26 * side);
  } else if (kind == 2) {                                                          // water: untouched paper with flowing lines
    bool still = vAux.y > .5;
    float v = still ? fract(W.z * .21) : uv.y, u = still ? W.x : uv.x;
    float w1 = texture(uNoise, vec2(u * .055 - uTime * .012, v * .22)).r, w2 = texture(uNoise, vec2(u * .10 - uTime * .02, floor(v * 9. + (w1 - .5) * 3.) * .137)).g;
    float q = v * 9. + (w1 - .5) * 3.2, l = abs(fract(q) - .5) * 2., sw = smoothstep(.44, .70, w2), pxl = fwidth(q);
    float strand = (1. - smoothstep(.05 + .13 * sw, .05 + .13 * sw + max(.07, pxl), l)) * smoothstep(.40, .56, w2) * sat(1.3 - pxl * 1.2);
    float edge = still ? .5 : min(v, 1. - v), bank = smoothstep(.16, .0, edge + (w1 - .5) * .10);
    extra = (strand * .40 + bank * .16) * (1. - uNight.x);
    C = mix(C * .86, C * 1.22, smoothstep(.35, .65, w1)); C = mix(C, C * .5 + vec3(.30, .42, .42), smoothstep(.22, .0, edge + (w1 - .5) * .2)); C = mix(C, vec3(.97, .96, .91), strand * .80);
    t = mix(.62, .30, sh); ink = .02 + .05 * w1;
  } else if (kind == 15) {                                                         // cloud bands: left as paper, gold leaf when named
    vec2 q = W.xy * vec2(1.55, 1.75) * 28. / dep, c = floor(q), f = fract(q); float r = fract(sin(dot(c, vec2(12.98, 78.2))) * 437.5), seam = 1. - smoothstep(.0, .07, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
    C = mix(vec3(.80, .58, .22), vec3(.99, .86, .50), .18 + .72 * r + .6 * (nf.r - .5)); C = mix(C, vec3(.66, .44, .18), seam * .55 * step(.25, r));
    C = mix(vec3(1.), C, smoothstep(.2, .55, .6 + (nz.r - .5) * .45)); t = .2; ink = 0.; fog *= .35; C = mix(C, vec3(1.7, 1.7, 1.65), uNight.x); line *= .8;
  } else if (kind == 3) { lum = (.92 + .3 * (nf.r - .5)) * ao; C = mix(vec3(.97, .90, .74), C, .5); t = .3; ink = .03; }     // lit paper
  else if (kind == 17) {                                                           // straw: coils and spokes
    float r = abs(fract(uv.y * 11.) - .5) * 2., s = abs(fract(uv.x * 46. + floor(uv.y * 11.) * .5) - .5) * 2.; extra = (smoothstep(.78, .95, r) * .18 + smoothstep(.80, .96, s) * .10) * smoothstep(8., 46., 900. / dep); C *= .95 + .12 * nf.g;
  } else if (kind == 5) { float k = sin(uv.x * 9. + uv.y * 3.) * .5 + .5; t += .10 * k - .06; ink *= .5; C *= 1. + .6 * uNight.x; }                        // cloth
  else if (kind == 6) { float s1 = texture(uNoise, W.xz * .23 + W.y * .2).g; extra = smoothstep(.55, .70, s1) * .07; C = mix(C, vec3(.52, .68, .53), .45 * smoothstep(.56, .74, nz.r * .5 + s1 * .5) * smoothstep(.3, .8, N.y)); ink *= .6; }
  else if (kind == 12) t = min(t, .43);                                            // skin
  else if (kind == 19) { float v = texture(uPaperT, vec2(W.y * .05 + uTime * .06, W.x * .9)).a; extra = smoothstep(.56, .75, v) * .22 * (1. - uNight.x); C = vec3(.985, .98, .96) * (1. + .9 * uNight.x); t = .2; ink = 0.; fog *= .7; }
  else if (kind == 20) {                                                           // checked cloth
    vec2 q = uv * vec2(17., 5.6); q.x += .5 * mod(floor(q.y), 2.); vec2 f = abs(fract(q) - .5); float e = .035, k = max(smoothstep(.055 + e, .055, f.x) * step(f.y, .17), smoothstep(.055 + e, .055, f.y) * step(f.x, .17)) * smoothstep(28., 60., 900. / dep); C = mix(C, vec3(.93, .92, .88), k * .85); ink *= 1. - .9 * k;
  } else if (kind == 18) { float r = abs(fract(uv.y * 9.) - .5) * 2., s = texture(uPaperT, vec2(uv.y * .3, uv.x * 1.7)).a; extra = smoothstep(.74, .94, r) * .25 + smoothstep(.5, .7, s) * .16; }    // roof courses
  else if (kind == 4 || kind == 22) { C *= 1. + .5 * uNight.x; ink *= .4; }                                                                               // paper
  else if (kind == 7) { float s = texture(uPaperT, vec2(uv.y * .35 + W.y * .1, uv.x * .8 + W.x * .2)).a; extra = smoothstep(.52, .72, s) * .20; }          // wood grain

  if (uNight.y > 0. && kind != 2 && kind != 3 && kind != 15) { float s = smoothstep(.52, .70, N.y + (nf.g - .5) * .5) * uNight.y * (kind == 22 ? 0. : kind == 5 ? .2 : 1.); C = mix(C, vec3(.98, .99, 1.), s); ink *= 1. - s; extra *= 1. - .8 * s; }
  if (emit > 0.) lum = max(lum, emit);
  float tone = 1. - (1. - ink * (.62 + .76 * nz.r)) * (1. - washes(t)) * (1. - extra);
  C *= 1. + (nf.g - .5) * .16; float sw2 = nf.g * .55 + nz.r * .45;
  line *= (.26 + .95 * smoothstep(.28, .74, sw2)) * mix(1., smoothstep(.18, .36, nf.r), .85) * mix(.72, 1.34, smoothstep(.30, .86, t));
  float use = vRevX.w; line = mix(line, 1.7, use); C = mix(C, vec3(.92, .70, .28), use * .18 * (.5 + .5 * sin(uTime * 2.6 - W.y * 3.)));
  float flood = floodAt(W, vRev, vRevX.x);
  C = mix(C, C * 1.15 + .06, vRevX.y * (.5 + .5 * sin(uTime * 3.2)));               // glow(): a hint
  if (vAux.x < 3.5) line = 0.;
//#FRAG
  pigment(C, tone, W, N, dep, fog, vAux.x, line, flood, vRevX.x, lum);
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
in vec2 vUv;
uniform vec4 uDisc;      // sun or moon: x, y (picture heights from the bottom left), radius, 1 = on
uniform vec3 uTop; uniform vec3 uLowC; uniform float uHorizon; uniform vec4 uPan; uniform float uAspect;
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y), a = p + uPan.xy * .12;                    // far away: moves slowly with the camera
  vec4 nz = texture(uNoise, a * vec2(.45, .9) + .13), n2 = texture(uNoise, a * vec2(.23, 1.3) + vec2(uTime * .002, .4)); float y = p.y;
  float tone = smoothstep(.74, 1.10, y + (nz.r - .5) * .20) * .13;
  vec3 C = mix(vec3(1., .965, .88), uLowC, smoothstep(.92, .52, y + (nz.g - .5) * .12)); C = mix(C, uTop, smoothstep(.80, 1.03, y + (nz.r - .5) * .20));
  vec2 q = p - uDisc.xy; float r = length(q) / uDisc.z, dn = (nz.g - .5) * .05, halo = exp(-max(r - 1., 0.) * 1.25) * uDisc.w; tone += halo * .13 * smoothstep(.96, 1.04, r + dn) * (.6 + .8 * nz.r);
  for (int i = 0; i < 2; i++) {
    float f = float(i), h = uHorizon + .105 - f * .060; vec2 ab = texture(uNoise, vec2(a.x * (.40 + f * .17) + f * .37, .21 + f * .31)).rg; h += (ab.x - .5) * (.26 - .05 * f) + (ab.y - .5) * .05; float d = h - y;
    float e = smoothstep(0., .0022, d), g = e * exp(-max(d, 0.) * (17. + f * 5.)); tone = mix(tone, 0., e * .85); tone += g * (.09 + .045 * f) * (.65 + .7 * nz.g);
    vec3 rc = mix(vec3(.46, .60, .78), vec3(.36, .60, .62), f * .5); C = mix(mix(C, mix(vec3(1.), uLowC, .45), e), rc, g * .62);
  }
  float disc = (1. - smoothstep(1. - .008 / uDisc.z * .5, 1. + .004 / uDisc.z * .5, r + dn)) * uDisc.w; tone *= 1. - disc;
  float nt = uNight.x;
  if (nt > 0.) { vec3 nc = mix(vec3(.075, .12, .27), vec3(.17, .25, .44), smoothstep(1., .4, y + (nz.r - .5) * .2)); nc += vec3(.30, .36, .46) * halo * .55 * (.6 + .8 * nz.g); C = mix(C, nc * mix(vec3(1.), C, .5), nt); C = mix(C, vec3(1.0, .985, .93) * (.93 + .12 * nz.r), disc * nt); }
  C = mix(C, mix(vec3(.90, .46, .20), vec3(.97, .76, .36), smoothstep(-.8, .7, q.y / uDisc.z + (nz.r - .5) * .8)), disc * (1. - nt));
  vec2 rx = revX(0); vec3 far = uEye + uFwd * (uLook + 26.);
  oA = vec4(mix(vec3(1.), C, abs(rx.x)), tone); oB = vec4(24. / 400., 0., floodAt(far, uRev[0], rx.x), 0.);
}`;

/** Pass 2, 3 reads: contours from depth and ids. One texel wide, weighted by the nearer surface. Alpha carries the flood distance along. */
export const EDGE_FRAG = /* glsl */ `
precision highp float; uniform sampler2D tB; uniform vec4 uRes; out vec4 o;
float e(vec4 c, vec4 n) {
  float d = abs(c.y - n.y), a = max(c.x, n.x), w = floor(c.x >= n.x * .9995 ? c.w : n.w) / 31.; float j = (a - min(c.x, n.x)) / a, s = min(fract(c.w), fract(n.w)) / 12.;
  float k = d < .5 ? smoothstep(.0035, .011, j - 1.9 * s) : (abs(floor(c.y * .25) - floor(n.y * .25)) > .5 ? 1. : .40); return k * w;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), m = ivec2(uRes.zw) - 1; vec4 c = texelFetch(tB, p, 0), r = texelFetch(tB, min(p + ivec2(1, 0), m), 0), u = texelFetch(tB, min(p + ivec2(0, 1), m), 0);
  o = vec4(max(e(c, r), e(c, u)), 0., 0., .5 + .5 * c.z / (abs(c.z) + 80.));
}`;

/** Pass 3, quarter size, 8 reads of small mips: colour that has crept sideways, and the grey aura a wet dark mass breathes into the sheet. */
export const WASH_FRAG = /* glsl */ `
precision highp float; uniform sampler2D tA; uniform sampler2D tE; uniform vec4 uRes; uniform vec2 uUse; uniform float uPx; in vec2 vUv; out vec4 o;
void main() {
  vec2 T = uPx / uRes.xy, d = T * vec2(9., 4.), g = T * vec2(-4., 9.), uv = vUv * uUse, top = uUse - 6. / uRes.xy;
  vec3 c = (textureLod(tA, min(uv + d, top), 3.).rgb + textureLod(tA, min(uv - d, top), 3.).rgb + textureLod(tA, min(uv + g, top), 3.).rgb + textureLod(tA, min(uv - g, top), 3.).rgb) * .25;
  vec2 e = .5 * (textureLod(tE, min(uv + d * .4, top), 2.6).rg + textureLod(tE, min(uv - d * .4, top), 2.6).rg), k = .5 * (textureLod(tE, min(uv + g * 3., top), 5.).rg + textureLod(tE, min(uv - g * 3., top), 5.).rg);
  e.r *= 2.; k.r *= 2.;
  o = vec4(c, .55 * max(e.r, e.g) + .75 * max(k.r, k.g));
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
uniform vec4 uWipe;      // x = how far the ink has closed 0..1, y = angle, z = 0 paper .. 1 ink, w = seed
in vec2 vUv; out vec4 o;
float sat(float x) { return clamp(x, 0., 1.); }
void main() {
  vec2 S0 = vec2(vUv.x * uAspect, vUv.y) * 900., P = S0 + uPan.xy * 900.;         // on the screen; on the sheet, which moves with the camera
  vec4 pap = texture(uSheet, P / 1024.), nz = texture(uNoise, P / 1250. + .31); float gr = pap.r - .5;
  vec2 top = uUse - .6 / uRes.xy, T = 1. / uRes.xy;
  vec2 br = nz.rg - .5; float an = uTime * .4 + nz.b * 4.; br = vec2(br.x * cos(an) - br.y * sin(an), br.x * sin(an) + br.y * cos(an));
  vec2 q = vUv * uUse + br * 3.2 * uPx * T, h = T * vec2(.62, .30);
  vec4 A = .5 * (texture(tA, min(q + h, top)) + texture(tA, min(q - h, top))), S = texture(tW, vUv * uUse);
  // contour: blur, then threshold, so weight becomes width, corners pool and weak lines break
  vec4 e0 = texture(tE, min(q, top)); vec2 a = T * uPx * vec2(1.3, .45), b = T * uPx * vec2(-.45, 1.3);
  float s = 2. * (e0.r * .28 + (texture(tE, min(q + a, top)).r + texture(tE, min(q - a, top)).r + texture(tE, min(q + b, top)).r + texture(tE, min(q - b, top)).r) * .18);
  float ln = smoothstep(.055, .20, s + gr * .06) * (.80 + .28 * nz.g), st = e0.g * (1. - .25 * gr), ink = 1. - (1. - ln) * (1. - st);
  // ---- the wet front, in pixels of paper, positive = inside. Water leads, pigment follows, droplets are thrown ahead.
  float P0 = 999., water = 1., pig = 1., rimW = 0., rimP = 0., wet = 0., near = 0., band = 0.;
  if (uAllNamed < .5) {
    float ft = clamp(e0.a * 2. - 1., -.985, .985), f = 80. * ft / (1. - abs(ft)); float lob = (nz.r - .5) * 230. + (pap.g - .5) * 160., reach = smoothstep(-(40. + 250. * pap.a), -6., f + (nz.r - .5) * 130.), drop = (pap.b - .5) * 64. - (1. - reach) * 44.;
    float W0 = max(f + lob * .88 + 52. * (.55 + nz.g), drop + 4.); P0 = max(f + lob, drop);
    water = smoothstep(-1., 2., W0); pig = smoothstep(-2., 7., P0); rimW = exp(-W0 * W0 * .12); rimP = pig * exp(-max(P0 - 3., 0.) / 12.); wet = water * exp(-max(P0, 0.) / 190.); band = pig * exp(-max(P0, 0.) / 52.); near = exp(-max(-P0, 0.) / 22.);
  }
  // un-named: a finished ink drawing
  vec2 vg = vUv - vec2(.53, .42); float vig = smoothstep(.16, .62, dot(vg, vg) * 1.5), cl = (nz.g - .5) * .8; vec3 paper = uPaper * (1. + gr * .05);
  float tone = A.a * (1. + gr * .60 + cl) + S.a * (.21 + .12 * cl) + vig * .07 * (1. + cl); vec3 U = paper * mix(vec3(1.), uInk * 1.35, sat(tone));
  // named: the same washes, now mineral pigment on the same sheet
  float settle = smoothstep(6., 170., P0); vec3 C = mix(mix(S.rgb, A.rgb, .30), A.rgb, settle), tint = pow(max(S.rgb, vec3(.02)), vec3(1.25)) * vec3(.60, .76, .80); C = mix(C, tint, max(.85 * rimP, .55 * band));
  float blot = smoothstep(.07, .0, abs(nz.g - .5 + gr * .10)) * wet;
  float dens = .86 + A.a * .95 + gr * .46 + cl * .45 + S.a * .34 + vig * .22 + rimP * 1.35 + band * .75 + wet * .40 + blot * .45;
  vec3 N = paper * pow(max(C, vec3(.004)), vec3(max(dens, .2))) * mix(vec3(1.), vec3(.60, .58, .70), sat(A.a * .62 + rimP * .10));
  vec3 halo = U * mix(vec3(1.), pow(tint, vec3(.16 + .42 * near)), water) * (1. - rimW * .16 * water), col = mix(halo, N, pig);
  vec3 ic = mix(uInk, mix(vec3(.10, .24, .22), vec3(.05, .09, .15), uNight.x), pig * sat(e0.b * 1.3) * (1. - ln)); col = mix(col, ic, sat(ink * (1. - .12 * wet))); col *= 1. - .16 * S.a * wet;
  col += smoothstep(.56, .74, nz.g + gr * .4) * wet * pig * (1. - settle) * .07;
  if (uNight.x > 0.) col += max(S.rgb - .50, 0.) * vec3(1., .60, .26) * .9 * uNight.x * pig;
  // the sheet itself: paint and line stop short of the edge. This edge belongs to the screen, it does not move.
  if (uMargin > 0.) {
    vec2 ed = min(S0, vec2(uAspect, 1.) * 900. - S0); float e = min(ed.x, ed.y) - uMargin + (pap.g - .5) * uMargin * 1.5 + (nz.r - .5) * uMargin * .8;
    vec3 sheet = mix(uPaper, vec3(.50, .55, .66), uNight.x * .55) * (1. + gr * .06); col = mix(sheet, col * (1. - .22 * exp(-max(e, 0.) / 5.)), smoothstep(-.8, 1.4, e));
  }
  // The wipe between scenes: a wet, ragged brush front.
  if (uWipe.x > 0.) {
    vec2 w = vec2(cos(uWipe.y), sin(uWipe.y)); float full = .5 * (abs(w.x) * uAspect + abs(w.y));
    float g = dot(vec2((vUv.x - .5) * uAspect, vUv.y - .5), w) / full * .5 + .5, e = uWipe.x * 1.6 - .3 - g + (nz.r - .5) * .34 + (pap.g - .5) * .20;
    float m = smoothstep(0., .03, e), rim = smoothstep(-.06, .0, e) * (1. - smoothstep(.0, .09, e));
    vec3 cover = mix(uPaper * (1. + gr * .06), uInk * (.9 + .5 * pap.g), uWipe.z); col = mix(col * (1. - .30 * rim * (1. - m)), cover * (1. - .25 * rim * (1. - uWipe.z)), m);
  }
  o = vec4(col, 1.);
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
bool hiddenAt(float dep) { return 24. / dep < texture(tB, gl_FragCoord.xy / uOut * uUse).x * .996; }
`;

/** Painted light: soft discs around lanterns and windows. Instanced quads, no texture. */
export const HALO_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iPos; in vec4 iCol;   // iPos: xyz, radius; iCol: rgb, word channel / 255
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRev[64]; uniform vec4 uRevX[32]; uniform float uTime; uniform vec4 uNight;
out vec2 vP; out vec3 vC; out float vDep;
void main() {
  int ch = int(iCol.a * 255. + .5);
  vec4 rv = uRev[ch], rx = uRevX[ch >> 1]; float st = (ch & 1) == 0 ? rx.x : rx.z;
  float k = smoothstep(0., 2., rv.w - distance(iPos.xyz, rv.xyz)); if (st < 0.) k = 1. - k;
  k *= uNight.x * uNight.z * (.93 + .07 * sin(uTime * 7. + iPos.x * 5.) * sin(uTime * 3.1 + iPos.z * 3.));
  vP = position.xy; vC = iCol.rgb * k;
  vec4 p = viewMatrix * vec4(iPos.xyz, 1.); vDep = -p.z - min(iPos.w * .5, 1.2);
  p.xy += position.xy * iPos.w * step(.004, k);
  gl_Position = projectionMatrix * p;
}`;
export const HALO_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in vec3 vC; in float vDep; layout(location = 0) out vec4 o;
void main() { float r = length(vP), a = max(0., 1. - r); if (a <= 0. || hiddenAt(vDep)) discard; a = a * a * (.30 + .9 * a * a * a); o = vec4(vC * a, 0.); }`;

/** Weather: a box of falling things that travels with the camera. All motion happens here. */
export const DRIFT_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 seed;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec3 uCentre; uniform vec3 uBox;
uniform vec4 uFall;      // speed down, sideways wander, size, spin
uniform vec4 uShape;     // stretch, flatness of flutter, rise (sparks), share of the instances to show
uniform vec3 uTintA; uniform vec3 uTintB; uniform vec2 uDrift; uniform vec4 uNight;   // uDrift = how far the wind has carried it so far, x and z
out vec3 vC; out vec2 vP; out float vF; out float vDep;
void main() {
  float t = uTime, on = step(seed.w, uShape.w);
  vec3 p = seed.xyz * uBox + vec3(uDrift.x, -uFall.x * (.7 + .6 * seed.x) * t, uDrift.y);
  p.xz += uFall.y * vec2(sin(t * (.6 + seed.y) + seed.z * 40.), cos(t * (.5 + seed.z) + seed.x * 40.));
  p = mod(p - uCentre + uBox * .5, uBox) - uBox * .5;                      // endless box around the picture
  float edge = 1. - smoothstep(.42, .5, max(abs(p.x) / uBox.x, max(abs(p.y) / uBox.y, abs(p.z) / uBox.z)));
  p += uCentre;
  float a = t * uFall.w * (.6 + seed.y) + seed.x * 6.28, b = t * uFall.w * .7 * (.5 + seed.z) + seed.y * 6.28;
  vec2 q = position.xy * vec2(1., uShape.x); q.y *= mix(1., abs(sin(b)) * .85 + .15, uShape.y);
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z;
  float big = seed.w / max(uShape.w, .01);
  e.xy += q * uFall.z * (.45 + 1.1 * big * big * big) * on * edge;
  vP = position.xy; vC = mix(uTintA, uTintB, fract(seed.x * 7.3)) * (.85 + .15 * sin(b)); vF = on * edge * (.45 + .5 * big);
  gl_Position = projectionMatrix * e;
}`;
export const DRIFT_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec3 vC; in vec2 vP; in float vF; in float vDep; uniform float uRound; uniform float uAdd; layout(location = 0) out vec4 o;
void main() {
  float d = uRound > .5 ? length(vP) * (1. + .07 * sin(atan(vP.y, vP.x) * 3. + vF * 30.)) : max(abs(vP.x) + .35 * vP.y * vP.y, abs(vP.y));
  if (d > 1. || vF < .02 || hiddenAt(vDep)) discard;
  float a = (uAdd > .5 ? (1. - d) * (1. - d) : uRound > .5 ? smoothstep(1., .35, d) : smoothstep(1., .85, d)) * min(vF * 1.3, 1.);
  o = vec4(vC * a, uAdd > .5 ? 0. : a);
}`;
