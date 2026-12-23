/**
 * The night above the page. It is a sheet of indigo paper, and what she reads is written on it in light: stars, a mountain in one stroke, words that hang
 * in the dark as leaves, one long brush stroke that turns them into a tree, a wood, a moon, blossom. (Gold ink on indigo paper is how the most
 * precious texts were once copied; nobody mentions it.)
 *
 * Everything is a number between 0 and 1. `n.go({ tree: 1 }, 3.2)` moves it there, `n.set({...})` jumps (coming back to a saved page).
 * No objects are made while it runs; a word that rises changes 32 bytes on the graphics card.
 */
import { AddEquation, BufferAttribute, CustomBlending, DoubleSide, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Vector3, Vector4, ZeroFactor, type BufferGeometry, type IUniform } from 'three';
import { ease, type Ease } from '../core/ease';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import { InkAtlas } from '../ink/atlas.ts';
import { INK_READ, INK_TILE, NOISE } from '../ink/glsl.ts';
import { rng, type V3 } from '../kit/geo';
import { handOf } from './a4s4.layout';
import { plantTree, treeGeometry, type Plan } from './a4s4.tree';

/** All of it at a glance. */
export interface NightState {
  /** stars come out */ stars: number;
  /** the mountain is drawn in one stroke */ hill: number;
  /** light runs down its side */ river: number;
  /** a small red dot climbs it */ dot: number;
  /** the brush goes up between the leaves */ tree: number;
  /** a second tree */ grove: number;
  /** trees of light to the horizon */ wood: number;
  /** the light runs down into two hands */ pour: number;
  /** the moon comes out behind the branches */ moon: number;
  /** a cloud of breath */ breath: number;
  /** two threads of steam */ steam: number;
  /** the leaves light up branch by branch */ feast: number;
  /** her name on the highest twig */ name: number;
  /** every word is a flower */ bloom: number;
  /** how bright the whole stage is */ light: number;
  /** how bright the brush stroke is */ wood_: number;
}
const ZERO_STATE: NightState = { stars: 0, hill: 0, river: 0, dot: 0, tree: 0, grove: 0, wood: 0, pour: 0, moon: 0, breath: 0, steam: 0, feast: 0, name: 0, bloom: 0, light: 1, wood_: 1 };
const KEYS = Object.keys(ZERO_STATE) as (keyof NightState)[];

const DEPTH = /* glsl */ `
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade; uniform mat4 projectionMatrix;
float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
bool behind() { return metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .10; }
`;
const HEAD = /* glsl */ `precision highp float; precision highp int; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; `;

// ───────────────────────────────────────── leaves of light
const LEAF_VERT = HEAD + /* glsl */ `
in vec2 position; in vec4 iA; in vec4 iB; in vec4 iC; in vec4 iD;    // iA: from, born · iB: to, size · iC: signs · iD: people 1..3, chance, brush time, how many signs
uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uN2; uniform vec4 uAir_; uniform vec4 uAlone;
out vec2 vQ; flat out vec4 vC; flat out vec4 vL; flat out vec4 vM; flat out vec3 vT;
void main() {
  float age = uTime - iA.w; gl_Position = vec4(2., 2., 2., 1.); if (age < 0. || iB.w <= 0.) return;
  float r = iD.y, k = clamp(age / (1.9 + r * .9), 0., 1.), e = 1. - pow(1. - k, 3.), arc = sin(k * 3.14159);
  vec3 p = mix(iA.xyz, iB.xyz, vec3(e, 1. - pow(1. - k, 2.2), smoothstep(.0, 1., k)));
  p += arc * vec3((r - .5) * 3.2 + sin(age * 2.6 + r * 40.) * .5, .8 + r, 1.6);
  float hung = smoothstep(.75, 1., k), sway = sin(uTime * (.55 + r * .5) + r * 60. + iB.x * .35) * (.05 + .10 * uAir_.x) + uAir_.y * .22;
  p.x += hung * sway * .55; p.y += hung * abs(sway) * -.10;
  float bloom = smoothstep(iD.z * .55 + r * .12, iD.z * .55 + r * .12 + .30, uN2.x), n = iD.w, L = (n < .5 ? 1.15 : n < 1.5 ? 1.02 : .62 + .50 * n) * iB.w, Wd = (n < 1.5 ? .74 : .70) * iB.w;
  float size = max(L, Wd), a = (1. - hung) * (sin(age * 3.1 + r * 9.) * 1.1 * (1. - k)) + hung * sway * 1.6 + (r - .5) * .50 * hung, grow = smoothstep(0., .16, k) * mix(.55, 1., smoothstep(.0, .8, k));
  float pop = 1. + .35 * exp(-pow((age - 1.9 - r * .9) * 3.2, 2.));
  vec2 q = position * (size * .5 + .62 * iB.w) * mix(1., 1.12, bloom); vQ = q;
  float ca = cos(a), sa = sin(a); vec2 o = vec2(q.x * ca - (q.y - size * .5) * sa, q.x * sa + (q.y - size * .5) * ca) + vec2(0., size * .5);
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += o * grow; gl_Position = projectionMatrix * v;
  // branch by branch: the feast runs along the brush
  float lit = smoothstep(iD.z * .8 + r * .06, iD.z * .8 + r * .06 + .10, uN1.w), tw = .86 + .14 * sin(uTime * (1.3 + r * 2.) + r * 50.);
  vC = iC; vL = vec4(L, Wd, n, iB.w); vM = vec4((.62 + .55 * lit + .8 * exp(-pow((age - 2.2) * 1.3, 2.)) + .6 * (1. - hung)) * tw * uN2.y * (1. - uAlone.x), bloom, r, lit);
  vT = iD.x < 1.5 ? vec3(1., .50, .36) : iD.x < 2.5 ? vec3(.46, .74, 1.) : vec3(1., .73, .28);
}`;
const LEAF_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + NOISE + INK_READ + INK_TILE + /* glsl */ `
in vec2 vQ; flat in vec4 vC; flat in vec4 vL; flat in vec4 vM; flat in vec3 vT; out vec4 o;
uniform sampler2D uPaperT;
void main() {
  if (behind()) discard;
  vec2 p = vQ; float L = vL.x, W = vL.y, S = vL.w, px = length(vec2(dFdx(p.x), dFdy(p.y))) * 1.1, on = vM.x;
  // a leaf: pointed below, a little rounder above, one side fuller than the other
  float u = clamp(p.y / L + .5, 0., 1.), hw = W * .5 * pow(max(sin(3.14159 * pow(u, .82)), 0.), .60) * (1. + .10 * sign(p.x) * (vM.z - .5)), d = max(abs(p.x) - hw, abs(p.y) - L * .5) * .86;
  float fl = vM.y; vec3 T = mix(vT, vec3(1., .90, .74), .30 + .45 * vM.w * 0.), C; float a = 0., glow;
  if (fl > 0.) {                                                                     // the same leaf, opening: five petals
    vec2 c = p; float R = .60 * S * (.75 + .45 * fl), th = atan(c.x, c.y) + vM.z * 6., q = length(c) / R, pt = .62 + .38 * pow(abs(cos(th * 2.5)), .55) - .10 * pow(max(cos(th * 5.), 0.), 12.);
    d = mix(d, (q - pt) * R * .8, smoothstep(0., .8, fl));
  }
  float in_ = smoothstep(px, -px, d);
  glow = exp(-max(d, 0.) / (.13 * S)) * .55 + exp(-max(d, 0.) / (.32 * S)) * .30; glow *= smoothstep(.62 * S, .30 * S, max(d, 0.));
  float vein = smoothstep(px * 1.4, 0., abs(p.x + .02 * sin(p.y * 9.))) * .22, f = texture(uPaperT, p * .35 + vM.z).g;
  C = mix(vec3(1., .955, .86), T, .34) * (.80 + .26 * smoothstep(W * .5, 0., abs(p.x)) + f * .16 - vein * (1. - fl));
  if (fl > 0.) { float r = length(p) / (.6 * S); vec3 F = mix(vec3(1., .80, .84), vec3(1., .985, .96), smoothstep(.12, .62, r)); F = mix(F, vec3(1., .82, .46), smoothstep(.20, .12, r)); C = mix(C, F * 1.06, smoothstep(.1, .8, fl)); T = mix(T, vec3(1., .86, .80), fl); }
  // the word it carries
  float n = vL.z; if (n > .5 && fl < .95) {
    float gs = (n < 1.5 ? .56 : .46) * S, st = gs * .98, i = floor((n * st * .5 - p.y) / st);
    if (i >= 0. && i < n) { float slot = i < .5 ? vC.x : i < 1.5 ? vC.y : i < 2.5 ? vC.z : vC.w; vec2 b = vec2(p.x / gs + .5, fract((n * st * .5 - p.y) / st) * (st / gs) + (1. - st / gs) * .5);
      vec4 g = texture(tInk, inkUv(b, slot), -.7); float bx = px / gs; Ink k = readInk(g, bx, 1., .5, .0); C = mix(C, vT * vec3(.30, .26, .24) * vec3(.9, .8, .85), k.cover * smoothstep(.02, .5, k.load) * .92 * (1. - fl)); }
  }
  a = in_ * .94; vec3 col = C * a * min(on, 1.25) + T * glow * (1. - in_) * on * .85 + T * in_ * max(on - 1., 0.) * .25;
  o = vec4(col, a * min(1., on * 1.4)) * uFade; if (o.a < .002 && dot(o.rgb, vec3(1.)) < .004) discard;
}`;

// ───────────────────────────────────────── brush strokes of gold ink
const BRUSH_VERT = HEAD + /* glsl */ `
in vec3 position; in vec2 aSide; in float aT; in vec4 aUv; in vec4 iP; in vec4 iQ;   // iP: place, size · iQ: mirrored, when it starts, how bright, which growth (0 own, 1 grove, 2 wood)
uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uAir_; out vec4 vU; out float vT; flat out vec4 vI; out float vGo;
void main() {
  float g = iQ.w < .5 ? uN1.x : iQ.w < 1.5 ? uN1.y : uN1.z, go = clamp((g - iQ.y) / max(1. - iQ.y, .01), 0., 1.) * 1.06;
  vec3 p = position; vec2 s = aSide; if (iQ.x < 0.) { p.x = -p.x; s.x = -s.x; }
  float thin = smoothstep(.5, .06, aUv.z); p.x += thin * sin(uTime * .7 + p.x * .35 + p.y * .2) * .05 * (.4 + uAir_.x);
  float swell = 1. + .22 * exp(-pow((aT - go) * 26., 2.)); p.xy += s * swell;
  vU = aUv; vT = aT; vI = iQ; vGo = go; gl_Position = go <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p * iP.w + iP.xyz, 1.);
}`;
const BRUSH_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec4 vU; in float vT; flat in vec4 vI; in float vGo; out vec4 o; uniform sampler2D uPaperT; uniform sampler2D uNoise; uniform vec4 uN2; uniform vec4 uN1;
void main() {
  float d = vGo - vT; if (d < 0. || behind()) discard;
  float w = vU.z, across = vU.y, along = vU.x, far = step(.5, vI.w);
  vec4 h = texture(uPaperT, vec2(along * .045, across * min(w, 1.6) * .16 + vI.y * 3.)), n = texture(uNoise, vec2(along * .11, across * .10 + vI.y));
  float dry = vU.w * (.55 + .75 * n.r) + smoothstep(.70, 1., abs(across)) * .30, hair = smoothstep(dry - .20, dry + .16, h.a * .72 + n.g * .30);
  float edge = 1. - smoothstep(.74, 1., abs(across) + (n.g - .5) * .34), pool = exp(-pow((abs(across) - .80) * 7., 2.)) * .5;
  float a = edge * mix(1., hair, smoothstep(.10, .30, w)) * (.94 - far * .10);
  vec3 gold = mix(vec3(.60, .39, .155), vec3(1., .83, .50), clamp(h.a * .75 + n.r * .35 + pool * .5 - .10, 0., 1.));
  float leaf = smoothstep(.70, .90, texture(uPaperT, vec2(along * .31, across * w * .4 + .3)).r) * (.55 + .45 * sin(uTime * 1.7 + along * 9.)); gold += vec3(1., .86, .58) * leaf * .38;
  gold = mix(gold, vec3(.93, .90, .86), uN2.x * .55); float wet = exp(-d * 34.) + .35 * exp(-d * 7.); vec3 c = gold * (.82 + .18 * uN1.w) + vec3(1., .88, .62) * wet * .9;
  float k = vI.z * uN2.y * uN2.z; o = vec4(c * k, k * mix(.96, .80, far)) * a * uFade; if (o.a < .003) discard;
}`;

// ───────────────────────────────────────── small lights: stars, far leaves, blossom between the leaves
const DUST_VERT = HEAD + /* glsl */ `
in vec2 position; in vec4 iA; in vec4 iB;       // iA: place, size · iB: kind (0 star, 1 far leaf, 2 blossom, 3 falling light), when, chance, tint
uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uN2; uniform vec4 uAir_; uniform vec4 uHands; out vec2 vP; flat out vec4 vK; flat out vec3 vC;
void main() {
  gl_Position = vec4(2., 2., 2., 1.); float r = iB.z, k = 0., s = iA.w; vec3 p = iA.xyz, c = vec3(1.); float tw = .5 + .5 * sin(uTime * (.8 + 2.2 * r) + r * 90.);
  if (iB.x < .5) { k = smoothstep(iB.y * .7, iB.y * .7 + .3, uN0.x) * (.35 + .65 * tw * tw); c = mix(vec3(.80, .88, 1.), vec3(1., .90, .68), iB.w); }
  else if (iB.x < 1.5) { k = smoothstep(iB.y, iB.y + .08, uN1.z) * (.55 + .45 * tw); s *= 1. + .8 * exp(-pow((uN1.z - iB.y - .06) * 22., 2.)); c = iB.w < .34 ? vec3(1., .56, .40) : iB.w < .67 ? vec3(.56, .80, 1.) : vec3(1., .80, .40); c = mix(c, vec3(1., .90, .80), uN2.x * .8); k *= 1. + .5 * uN2.x; }
  else if (iB.x < 2.5) { float b = iB.y * .55 + r * .14; k = smoothstep(b, b + .22, uN2.x) * (.88 + .12 * tw); s *= smoothstep(b, b + .30, uN2.x) * (1. + .25 * sin(clamp((uN2.x - b) / .3, 0., 1.) * 3.14)); c = mix(vec3(1., .985, .97), vec3(1., .84, .86), iB.w * .7); p.x += sin(uTime * .6 + r * 40.) * .05; }
  else { float t = uN0.w * 1.5 - r * .5; if (t <= 0. || t >= 1.) return; float e = t * t * (3. - 2. * t); vec3 q = mix(uHands.xyz, uHands.xyz * vec3(-1., 1., 1.), step(.5, fract(r * 57.))); p = mix(p, q, vec3(e, t * t * .6 + e * .4, e)); p.x += sin(t * 9. + r * 30.) * .4 * (1. - t); k = smoothstep(0., .1, t) * smoothstep(1., .86, t) * 1.3; c = vec3(1., .86, .56); }
  if (k <= .004) return;
  vP = position; vK = vec4(iB.x, k * uN2.y * (iB.x > .5 && iB.x < 2.5 ? mix(1., 1. - uAir_.w, 1.) : 1.), r, iB.w); vC = c; vec4 v = viewMatrix * vec4(p, 1.); v.xy += position * s; gl_Position = projectionMatrix * v;
}`;
const DUST_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vP; flat in vec4 vK; flat in vec3 vC; out vec4 o;
void main() {
  float r = length(vP); if (r > 1. || behind()) discard; float k = vK.y; vec3 c = vC;
  if (vK.x > 1.5 && vK.x < 2.5) {
    float th = atan(vP.x, vP.y) + vK.z * 7., pt = .60 + .32 * pow(abs(cos(th * 2.5)), .6), d = r - pt, a = smoothstep(.07, -.05, d); vec3 q = mix(c * vec3(1., .86, .88), c, smoothstep(.1, .55, r)); q = mix(q, vec3(1., .80, .42), smoothstep(.20, .10, r));
    float g = exp(-max(d, 0.) * 7.) * .30 * (1. - r); o = vec4(q * a * .97 + c * g * (1. - a), a * .92) * k * uFade; return;
  }
  float g = pow(1. - r, 2.6) * .55 + smoothstep(.34, .10, r); if (vK.x < .5) { vec2 q = abs(vP); g = smoothstep(.30, .05, r) + .5 * smoothstep(.10, .0, min(q.x, q.y)) * (1. - r) * (1. - r) * step(.55, vK.z); }
  o = vec4(c * g * k, g * k * .25) * uFade;
}`;

// ───────────────────────────────────────── one sheet for the big shapes: mountain, river, red dot, moon, breath, steam
const SHEET_VERT = HEAD + /* glsl */ `in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const HILL_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uPaperT; uniform sampler2D uNoise; uniform vec4 uN0; uniform vec4 uN2; uniform vec4 uMoon; uniform float uDot; uniform vec2 uHill;
// three peaks, as in the sign; x -1..1
float peak(float x, float c, float h, float w) { float d = abs(x - c) / w; return h * pow(max(0., 1. - d), 1.35) * (1. + .0 * d); }
float ridge(float x) { float n = texture(uNoise, vec2(x * .31 + .2, .37)).r - .5, m = texture(uNoise, vec2(x * 1.1 + .7, .11)).g - .5; return .07 + max(max(peak(x, .02, .80, .62), peak(x, -.52, .47, .44)), peak(x, .57, .44, .42)) + n * .055 + m * .028; }
void main() {
  if (behind()) discard; vec2 p = vec2(vUv.x * 2. - 1., vUv.y); vec3 c = vec3(0.); float a = 0.;
  float r = ridge(p.x), rl = ridge(p.x - .012), d = r - p.y, sl = abs(r - rl) / .012, th = .020 / sqrt(1. + sl * sl * .35), go = uN0.y * 1.12 - .06, t = p.x * .5 + .5, on = smoothstep(go, go - .03, t);
  vec4 h = texture(uPaperT, vec2(p.x * 1.4, p.y * 2.2 + p.x)), n = texture(uNoise, p * vec2(.9, 1.3));
  float w = th * (.65 + .8 * n.r) * (1. + 1.2 * exp(-pow((t - go) * 30., 2.))), line = smoothstep(w, w * .45, abs(d + w * .3)) * smoothstep(.12, .52, h.a + .25), body = smoothstep(0., .004, d);
  // the slope: wiped downwards, fibre strokes on the shaded side
  float side = smoothstep(-.02, .05, (rl - r) * 9.), cun = smoothstep(.52, .70, texture(uNoise, vec2(p.x * 3.1 + d * .9, d * .55)).g) * exp(-d * 3.6), wash = exp(-d * 3.1);
  c += vec3(.36, .47, .72) * body * (wash * (.30 + .30 * side) + cun * .22) * on; a += body * wash * .62 * on; c += vec3(.86, .92, 1.) * line * on; a += line * on * .7;
  float snow = body * smoothstep(.12 + .05 * n.r, .0, d) * smoothstep(.36, .52, r); c += vec3(.62, .70, .88) * snow * .5 * on;
  // the river: from the high saddle down to the snow, light on the move
  { float y = p.y, top = .50, k = clamp((top - y) / (top - .02), 0., 1.), cx = .115 + .20 * k + .045 * sin(k * 8.) * k, wr = .006 + .030 * k * k, q = (p.x - cx) / wr, go2 = uN0.z * 1.1, in_ = step(y, top) * smoothstep(go2, go2 - .05, k);
    float f = texture(uNoise, vec2(q * .06 + .3, y * 1.6 + uTime * .11)).g, s = smoothstep(1., .55, abs(q) + (f - .5) * .5); c += (vec3(.55, .78, 1.) * (.55 + .8 * smoothstep(.42, .75, f)) + vec3(.6) * exp(-pow((k - go2) * 16., 2.))) * s * in_; a = max(a, s * in_ * .6); c += vec3(.20, .34, .55) * exp(-q * q * .10) * in_ * .30; }
  // a small red dot goes up, and there is somebody under it
  if (uDot > 0.) { float k = uDot, zz = sin(k * 15.) * .075 * (1. - k), x = mix(-.34, .018, k) + zz, y = mix(.10, ridge(.018) + .012, pow(k, .92)); y = min(y, ridge(x) + .012); vec2 e = (p - vec2(x, y)) * vec2(uHill.x, uHill.y); float q = length(e), tail = smoothstep(.10, .03, abs(e.y - .06 - .05 * sin(e.x * 7. - uTime * 3.))) * smoothstep(.62, .0, e.x) * step(0., e.x);
    c = mix(c, vec3(1., .16, .10), smoothstep(.15, .10, q)); a = max(a, smoothstep(.15, .10, q)); c = mix(c, vec3(.95, .14, .10), tail * .9); a = max(a, tail); c += vec3(1., .28, .14) * exp(-q * 3.2) * .42; }
  float k = uN2.y * uN2.w; o = vec4(c * k, min(a, 1.) * .9 * k) * uFade; if (dot(o, vec4(1.)) < .004) discard;
}`;
const MOON_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uNoise; uniform sampler2D uPaperT; uniform vec4 uMoon; uniform vec4 uN2;
void main() {
  if (behind()) discard; vec2 p = (vUv * 2. - 1.) * 4.; vec4 n = texture(uNoise, p * .16 + .4); float r = length(p) + (n.g - .5) * .03, k = uMoon.x;
  float disc = smoothstep(1.012, .985, r), sea = smoothstep(.52, .70, n.r * .6 + texture(uNoise, p * .31).g * .4) * .13, halo = exp(-max(r - 1., 0.) * 1.5) * .42 + exp(-pow((r - 1.9) * 3.4, 2.)) * .07; halo *= smoothstep(4., 2.2, r);
  vec3 c = vec3(1., .975, .90) * (1. - sea) * disc + vec3(.62, .72, .95) * halo * (1. - disc) * (.75 + .5 * n.r); o = vec4(c * k, disc * k) * uFade; if (dot(o, vec4(1.)) < .003) discard;
}`;
const MIST_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uNoise; uniform vec4 uMist; uniform vec4 uN2;     // breath, steam, …
void main() {
  vec2 p = vUv; float a = 0.; vec3 c = vec3(.88, .92, 1.);
  if (uMist.x > 0. && uMist.x < 1.) { float k = uMist.x; vec2 q = (p - vec2(.50, .02 + .42 * (1. - pow(1. - k, 2.)))) / (vec2(.10, .10) + vec2(.26, .20) * k); float n = texture(uNoise, q * .30 + vec2(.0, -k * .25)).r + texture(uNoise, q * .75 + vec2(.3, -k * .5)).g * .5; a += smoothstep(1.05, .1, length(q) + (n - .75) * 1.1) * smoothstep(0., .12, k) * pow(1. - k, 1.4) * .62; }
  if (uMist.y > 0.) for (int i = 0; i < 2; i++) {                                     // two threads. Two.
    float s = float(i), x0 = i == 0 ? .115 : .885, y = p.y, k = uMist.y, t = uTime * .16 + s * 3.7, sw = (texture(uNoise, vec2(y * .32 - t, .2 + s * .4)).r - .5) * .16 * y + sin(y * 6.5 - uTime * .9 + s * 2.) * .010, w = .006 + .030 * y * y;
    float q = abs(p.x - x0 - sw) / w, n = texture(uNoise, vec2((p.x - x0) * 2.2 + s, y * .9 - t * 1.6)).g; a += exp(-q * q * .9) * smoothstep(.0, .05, y) * smoothstep(.86 * k + .02, .25 * k, y) * (.35 + .75 * smoothstep(.35, .7, n)) * .62 * k; a += exp(-pow((q - 1.7) * 1.6, 2.)) * smoothstep(.10, .3, y) * smoothstep(.80 * k, .3 * k, y) * .16 * n * k; c = vec3(1., .96, .90);
  }
  if (a < .004) discard; a = min(a, .9); o = vec4(c * a, a * .55) * uFade;
}`;

// ───────────────────────────────────────── snow with a clock of its own: it can stand still
const SNOW_VERT = HEAD + /* glsl */ `
in vec2 position; in vec4 iS; uniform vec4 uSnow; uniform vec3 uBoxA; uniform vec3 uBoxB; out vec2 vP; out float vA;    // uSnow: clock, wind, amount, size
void main() {
  vec3 z = uBoxB - uBoxA; float t = uSnow.x, big = iS.w; vec3 p = iS.xyz * z + vec3(t * uSnow.y, -t * (.55 + .5 * fract(iS.w * 9.)), 0.); p.xz += .5 * vec2(sin(t * (.5 + iS.y) + iS.z * 40.), cos(t * (.4 + iS.z) + iS.x * 40.));
  p = mod(p, z); vec3 q = p / z; float edge = smoothstep(0., .06, q.x) * smoothstep(1., .94, q.x) * smoothstep(0., .08, q.y) * smoothstep(1., .94, q.y); p += uBoxA;
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += position * uSnow.w * (.45 + 1.2 * big * big * big) * edge; vP = position; vA = step(fract(iS.w * 31.), uSnow.z) * edge * (.45 + .5 * big); gl_Position = projectionMatrix * v;
}`;
const SNOW_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vP; in float vA; out vec4 o; uniform vec4 uTintS;
void main() { float r = length(vP); if (r > 1. || vA < .01 || behind()) discard; float a = smoothstep(1., .35, r) * vA; o = vec4(uTintS.rgb * a, a) * uFade; }`;

const quad = (): InstancedBufferGeometry => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

/** Uniforms that let light hide behind the painted world. */
export function hideUniforms(ctx: SceneCtx): Record<string, IUniform> {
  const pipe = ctx.app.pipe, app = ctx.app;
  return { tDepth: { get value() { return pipe.depth; }, set value(_) { /* not ours */ } }, uUse: { value: pipe.use }, uScreen: { value: pipe.screen }, uFade: { get value() { return 1 - Math.min(1, app.cover * 1.6); }, set value(_) { /* not ours */ } } };
}
export const lightMaterial = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>): RawShaderMaterial => new RawShaderMaterial({
  glslVersion: GLSL3, vertexShader, fragmentShader, uniforms, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide,
  blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
});

/** Falling snow that listens: speed 1 falls, 0 hangs in the air. */
export class Snow {
  readonly mesh: Mesh; private readonly u = new Vector4(40, 0.35, 1, 0.075); speed = 1; private now = 1;
  constructor(ctx: SceneCtx, o: { from: V3; to: V3; n?: number; size?: number; amount?: number; layer?: 'letters' | 'fx' }) {
    const g = quad(), n = o.n ?? 420, d = new Float32Array(n * 4), r = rng(91); for (let i = 0; i < d.length; i++) d[i] = r();
    g.setAttribute('iS', new InstancedBufferAttribute(d, 4)); g.instanceCount = n; this.u.w = o.size ?? 0.075; this.u.z = o.amount ?? 1;
    this.mesh = new Mesh(g, lightMaterial(SNOW_VERT, SNOW_FRAG, { uSnow: { value: this.u }, uBoxA: { value: new Vector3(...o.from) }, uBoxB: { value: new Vector3(...o.to) }, uTintS: { value: new Vector4(0.93, 0.96, 1, 0) }, uTime: U.uTime, ...hideUniforms(ctx) }));
    stage(ctx, this.mesh);
    ctx.onUpdate((dt) => { this.now += (this.speed - this.now) * (1 - Math.exp(-dt * 7)); if (this.now < 0.004 && this.speed === 0) this.now = 0; this.u.x += dt * this.now; });
  }
  set amount(v: number) { this.u.z = v; }
  /** Stops within the next frame. */
  freeze(): void { this.speed = 0; }
}
/** Puts a see-through mesh on the lettering layer (screen sharpness, in the order of the calls) once the scene is on. */
export function stage(ctx: SceneCtx, m: Mesh): Mesh {
  m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false;
  void ctx.opened.then(() => { if (!ctx.gone) ctx.app.pipe.letters.add(m); });
  ctx.own({ dispose() { m.removeFromParent(); m.geometry.dispose(); (m.material as RawShaderMaterial).dispose(); } });
  return m;
}

export interface Risen { text: string; from: V3 }

export class Night {
  readonly plan: Plan;
  readonly atlas: InkAtlas;
  /** Trees and leaves are planned around this place. */
  readonly at: V3 = [0, -0.6, -14];
  readonly state: NightState = { ...ZERO_STATE };
  private readonly from: NightState = { ...ZERO_STATE }; private readonly to: NightState = { ...ZERO_STATE };
  private readonly t = new Float32Array(KEYS.length).fill(-1); private readonly d = new Float32Array(KEYS.length); private readonly delay = new Float32Array(KEYS.length); private readonly e: Ease[] = KEYS.map(() => ease.soft);
  private readonly n0 = new Vector4(); private readonly n1 = new Vector4(); private readonly n2 = new Vector4(0, 1, 1, 1); private readonly air = new Vector4(0.3, 0, 0, 0); private readonly alone = new Vector4();
  private readonly moonV = new Vector4(); private readonly mist = new Vector4(); private readonly dotU = { value: 0 }; readonly hands = new Vector4(5, -4, 0.5, 0);
  readonly leaves: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private readonly iA: InstancedBufferAttribute; private readonly iB: InstancedBufferAttribute; private readonly iC: InstancedBufferAttribute; private readonly iD: InstancedBufferAttribute;
  /** Slots in the order in which words take them: the ones above and beside the page first. */
  private readonly order: number[]; private used = 0;
  readonly moonMesh: Mesh;
  private readonly tick: () => void;

  constructor(readonly ctx: SceneCtx, readonly capacity = 184) {
    const plan = this.plan = plantTree(180), at = this.at, common = { ...hideUniforms(ctx), uTime: U.uTime, uNoise: U.uNoise, uPaperT: U.uPaperT, uN0: { value: this.n0 }, uN1: { value: this.n1 }, uN2: { value: this.n2 }, uAir_: { value: this.air }, uMoon: { value: this.moonV }, uHands: { value: this.hands }, uAlone: { value: this.alone } };
    this.atlas = new InkAtlas(ink.painter, { size: 2048, tile: 128, thirst: 0.08, weight: 1.12 }); ctx.own(this.atlas);
    const again = () => { this.atlas.repaint(); this.atlas.flush(); }; ink.app.canvas.addEventListener('webglcontextrestored', again); ctx.own({ dispose() { ink.app.canvas.removeEventListener('webglcontextrestored', again); } });
    const r = rng(23);

    // far to near: stars, moon, mountain, wood, grove, tree, leaves, mist
    const dust = quad(), A: number[] = [], B: number[] = [], sm = (k: number, a: V3, s: number, when: number, tint: number) => { A.push(a[0], a[1], a[2], s); B.push(k, when, r(), tint); };
    for (let i = 0; i < 230; i++) { const x = (r() - 0.5) * 124, y = 4 + Math.pow(r(), 0.8) * 46; sm(0, [x, y, -86], 0.30 + 0.75 * r() ** 5, r(), r() < 0.4 ? 1 : 0); }
    const wood = this.wood(r); for (const w of wood.slice(1)) { const far = w.kind === 2; const list = plan.slots; for (let i = w.start; i < list.length; i += far ? 3 : 2) { const s = list[i]; sm(1, [w.x + s.x * w.mirror * w.s, w.y + s.y * w.s, w.z + s.z * w.s], (far ? 0.42 : 0.50) * Math.sqrt(w.s) * (0.8 + 0.5 * r()), Math.min(0.9, w.when + s.t * (1 - w.when) * 0.9), r()); } }
    const starsEnd = 230, farEnd = A.length / 4;
    for (const s of plan.slots) for (let k = 0; k < 3; k++) { const a = r() * 6.28, q = 0.35 + 0.65 * r(); sm(2, [at[0] + s.x + Math.cos(a) * q, at[1] + s.y + 0.35 + Math.sin(a) * q * 0.8, at[2] + s.z + 0.1], 0.20 + 0.26 * r(), s.t, r()); }
    const bloomEnd = A.length / 4;
    for (let i = 0; i < 150; i++) { const s = plan.slots[Math.floor(r() * plan.slots.length)]; sm(3, [at[0] + s.x, at[1] + s.y, at[2] + s.z], 0.16 + 0.12 * r(), 0, r()); }
    dust.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(A), 4)); dust.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(B), 4)); dust.instanceCount = A.length / 4;
    const part = (a: number, b: number): Mesh => { const g = quad(); g.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(A.slice(a * 4, b * 4)), 4)); g.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(B.slice(a * 4, b * 4)), 4)); g.instanceCount = b - a; return new Mesh(g, dustM); };
    const dustM = lightMaterial(DUST_VERT, DUST_FRAG, common);
    const stars = stage(ctx, part(0, starsEnd));
    this.moonMesh = stage(ctx, new Mesh(plane(9.6, 9.6, [6.4, 15.6, -80], 1), lightMaterial(SHEET_VERT, MOON_FRAG, common)));
    const hill = stage(ctx, new Mesh(plane(43, 23, [0, 6.6, -70], 1), lightMaterial(SHEET_VERT, HILL_FRAG, { ...common, uDot: this.dotU, uHill: { value: [43, 23] } })));
    const mk = (list: Tree[], geo: BufferGeometry): Mesh => {
      const g = geo as InstancedBufferGeometry, p = new Float32Array(list.length * 4), q = new Float32Array(list.length * 4);
      list.forEach((w, i) => { p.set([w.x, w.y, w.z, w.s], i * 4); q.set([w.mirror, w.when, w.bright, w.kind], i * 4); });
      g.setAttribute('iP', new InstancedBufferAttribute(p, 4)); g.setAttribute('iQ', new InstancedBufferAttribute(q, 4)); g.instanceCount = list.length;
      return new Mesh(g, brush);
    };
    const brush = lightMaterial(BRUSH_VERT, BRUSH_FRAG, common);
    const woods = stage(ctx, mk(wood.filter((w) => w.kind === 2).sort((a, b) => a.z - b.z), treeGeometry(plan, 0.09))), far = stage(ctx, part(starsEnd, farEnd));
    const second = stage(ctx, mk(wood.filter((w) => w.kind === 1), treeGeometry(plan))), first = stage(ctx, mk(wood.filter((w) => w.kind === 0), treeGeometry(plan)));
    // the leaves
    const g = quad(), attr = (n: number) => { const a = new InstancedBufferAttribute(new Float32Array(capacity * n), n); a.setUsage(DynamicDrawUsage); return a; };
    this.iA = attr(4); this.iB = attr(4); this.iC = attr(4); this.iD = attr(4); for (let i = 0; i < capacity; i++) this.iA.setW(i, 1e9);
    g.setAttribute('iA', this.iA); g.setAttribute('iB', this.iB); g.setAttribute('iC', this.iC); g.setAttribute('iD', this.iD); g.instanceCount = capacity;
    this.leaves = new Mesh(g, lightMaterial(LEAF_VERT, LEAF_FRAG, { ...common, ...this.atlas.uniforms }));
    stage(ctx, this.leaves);
    const flowers = stage(ctx, part(farEnd, bloomEnd)), pour = stage(ctx, part(bloomEnd, A.length / 4));
    const mist = stage(ctx, new Mesh(plane(26, 14, [0, 1.2, 3.2], 1), lightMaterial(SHEET_VERT, MIST_FRAG, { ...common, uMist: { value: this.mist } })));
    dust.dispose();
    this.order = this.seats();
    // What is dark costs nothing.
    this.tick = () => { const s = this.state; stars.visible = s.stars > 0; this.moonMesh.visible = s.moon > 0; hill.visible = s.hill > 0; woods.visible = far.visible = s.wood > 0 || s.grove > 0; second.visible = s.grove > 0; first.visible = s.tree > 0; flowers.visible = s.bloom > 0; pour.visible = s.pour > 0 && s.pour < 1; mist.visible = (s.breath > 0 && s.breath < 1) || s.steam > 0; };
    ctx.onUpdate((dt) => this.update(dt));
    this.push();
  }

  /** The tree itself, one beside it, and the wood to the horizon. */
  private wood(r: () => number): Tree[] {
    const [x, y, z] = this.at, base = y - 7.2, out: Tree[] = [{ x, y, z, s: 1, mirror: 1, when: 0, bright: 1, kind: 0, start: 0 }];
    const put = (tx: number, tz: number, s: number, mirror: number, when: number, bright: number, kind: number) => out.push({ x: tx, y: base + 7.2 * s + 0.3, z: tz, s, mirror, when, bright, kind, start: Math.floor(r() * 3) });
    put(-15.5, -22, 0.98, -1, 0, 0.86, 1);
    const rows: [number, number, number, number][] = [[-30, 5, 1.0, 0.70], [-44, 7, 1.0, 0.52], [-60, 10, 1.0, 0.38]];
    rows.forEach(([tz, n, s, b], j) => { for (let i = 0; i < n; i++) { const span = (Math.abs(tz) + 24) * 1.05, tx = ((i + 0.5) / n - 0.5) * span + (r() - 0.5) * 5 + (j === 0 ? 5 : 0); if (j === 0 && Math.abs(tx + 15) < 9) continue; put(tx, tz + (r() - 0.5) * 5, s * (0.82 + 0.3 * r()), r() < 0.5 ? -1 : 1, 0.04 + j * 0.20 + r() * 0.12, b, 2); } });
    return out;
  }
  /** Which place a word takes: first the ones that can be seen over and beside the page, then the rest; neighbours never follow each other. */
  private seats(): number[] {
    const s = this.plan.slots, seen = (i: number) => { const y = s[i].y + this.at[1], x = Math.abs(s[i].x); return (y > 3.4 && y < 7.1 && x < 12.6) || (x > 7.9 && x < 12.8 && y > -2.4 && y <= 3.4); }, r = rng(5);
    const a = s.map((_, i) => i).filter((i) => seen(i) && s[i].y < 10), b = s.map((_, i) => i).filter((i) => !a.includes(i)), mix = (l: number[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    mix(a); mix(b);
    for (let i = 1; i < a.length; i++) { let best = i, far = -1; for (let j = i; j < Math.min(a.length, i + 7); j++) { const d = Math.abs(s[a[j]].x - s[a[i - 1]].x); if (d > far) { far = d; best = j; } } [a[i], a[best]] = [a[best], a[i]]; }
    return [...a, ...b];
  }

  // ---- words
  /** Paint the signs of these words ahead of time. */
  async warm(texts: Iterable<string>, breathe: () => Promise<void>): Promise<void> { for (const _ of this.atlas.warm([...texts].join(''), 6)) await breathe(); this.atlas.flush(); }
  /** One more leaf goes up. `t` = game time of its birth, or a time long ago to have it hang there already. */
  rise(text: string, from: V3, t: number, size = 1): number {
    if (this.used >= Math.min(this.capacity, this.order.length)) return -1;
    const i = this.used++, k = this.order[i], s = this.plan.slots[k], chars = [...text].filter((c) => !'、。 '.includes(c)).slice(0, 4), at = this.at;
    this.iA.setXYZW(i, from[0], from[1], from[2], t); this.iB.setXYZW(i, at[0] + s.x, at[1] + s.y, at[2] + s.z, size * (0.92 + 0.16 * s.r));
    this.iC.setXYZW(i, chars[0] ? this.atlas.slot(chars[0]) : 0, chars[1] ? this.atlas.slot(chars[1]) : 0, chars[2] ? this.atlas.slot(chars[2]) : 0, chars[3] ? this.atlas.slot(chars[3]) : 0);
    this.iD.setXYZW(i, chars[0] ? handOf(chars[0]) : 3, s.r, s.t, chars.length);
    this.atlas.flush(); this.one(this.iA, i); this.one(this.iB, i); this.one(this.iC, i); this.one(this.iD, i);
    return i;
  }
  private one(a: InstancedBufferAttribute, i: number): void { a.addUpdateRange(i * 4, 4); a.needsUpdate = true; }
  get count(): number { return this.used; }
  /** Take all leaves down again. */
  clear(): void { for (let i = 0; i < this.used; i++) this.iA.setW(i, 1e9); this.iA.clearUpdateRanges(); this.iA.needsUpdate = true; this.used = 0; }
  /** Only the highest leaf is lit; all others wait in the dark. */
  set lonely(k: number) { this.alone.x = k; this.air.w = k; }
  set wind(k: number) { this.air.x = k; }
  set gust(k: number) { this.air.y = k; }
  /** Where her name hangs, in the world. */
  get top(): V3 { const t = this.plan.top, a = this.at; return [a[0] + t[0], a[1] + t[1], a[2] + t[2] + 0.4]; }

  // ---- time
  set(s: Partial<NightState>): void { for (const k in s) { const i = KEYS.indexOf(k as keyof NightState); this.t[i] = -1; this.state[KEYS[i]] = s[k as keyof NightState]!; } this.push(); }
  /** Everything as it was in the beginning. */
  reset(): void { this.set(ZERO_STATE); this.clear(); this.lonely = 0; }
  go(s: Partial<NightState>, seconds: number, o: { delay?: number; ease?: Ease } = {}): void {
    for (const k in s) { const i = KEYS.indexOf(k as keyof NightState), key = KEYS[i]; this.from[key] = this.state[key]; this.to[key] = s[key]!; this.t[i] = 0; this.d[i] = Math.max(0.001, seconds); this.delay[i] = o.delay ?? 0; this.e[i] = o.ease ?? ease.soft; }
  }
  /** Whatever is still moving arrives now. */
  finish(): void { for (let i = 0; i < KEYS.length; i++) if (this.t[i] >= 0) { this.t[i] = -1; this.state[KEYS[i]] = this.to[KEYS[i]]; } this.push(); }
  get moving(): boolean { for (let i = 0; i < KEYS.length; i++) if (this.t[i] >= 0) return true; return false; }
  private update(dt: number): void {
    let any = false;
    for (let i = 0; i < KEYS.length; i++) {
      if (this.t[i] < 0) continue; any = true; this.t[i] += dt;
      const q = Math.min(1, Math.max(0, (this.t[i] - this.delay[i]) / this.d[i])), k = KEYS[i];
      this.state[k] = this.from[k] + (this.to[k] - this.from[k]) * this.e[i](q); if (q >= 1) { this.t[i] = -1; this.state[k] = this.to[k]; }
    }
    if (any) this.push();
  }
  private push(): void {
    const s = this.state; this.n0.set(s.stars, s.hill, s.river, s.pour); this.n1.set(s.tree, s.grove, Math.max(s.wood, s.grove * 0.02), s.feast); this.n2.set(s.bloom, s.light, s.wood_, 1 - 0.55 * s.tree);
    this.moonV.set(s.moon, 0, 0, 0); this.mist.set(s.breath, s.steam, 0, 0); this.dotU.value = s.dot; this.tick();
  }
}
interface Tree { x: number; y: number; z: number; s: number; mirror: number; when: number; bright: number; kind: number; start: number }
function plane(w: number, h: number, c: V3, _n: number): BufferGeometry {
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([c[0] - w / 2, c[1] - h / 2, c[2], c[0] + w / 2, c[1] - h / 2, c[2], c[0] + w / 2, c[1] + h / 2, c[2], c[0] - w / 2, c[1] + h / 2, c[2]]), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 1; return g;
}
