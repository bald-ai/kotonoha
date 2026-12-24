/**
 * The night above the page. It is a sheet of indigo paper, and what she reads is written on it in light: stars, a mountain in one stroke, words that hang
 * in the dark as leaves, one long brush stroke that turns them into a tree, a wood, a moon, blossom. (Gold ink on indigo paper is how the most
 * precious texts were once copied; nobody mentions it.)
 *
 * Everything is a number between 0 and 1. `n.go({ tree: 1 }, 3.2)` moves it there, `n.set({...})` jumps (coming back to a saved page).
 * No objects are made while it runs; a word that rises changes 32 bytes on the graphics card.
 */
import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Vector3, Vector4, ZeroFactor, type IUniform } from 'three';
import { ease, type Ease } from '../core/ease';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import { InkAtlas, type InkGlyphs } from '../ink/atlas.ts';
import { INK_READ, INK_TILE, NOISE } from '../ink/glsl.ts';
import { fbm2, rng, type V3 } from '../kit/geo';
import { verticalForm } from '../lang/kana';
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
  /** and then the whole forest, from here to the horizon */ spring: number;
  /** how bright the whole stage is */ light: number;
  /** how bright the brush stroke is */ wood_: number;
}
const ZERO_STATE: NightState = { stars: 0, hill: 0, river: 0, dot: 0, tree: 0, grove: 0, wood: 0, pour: 0, moon: 0, breath: 0, steam: 0, feast: 0, name: 0, bloom: 0, spring: 0, light: 1, wood_: 1 };
const KEYS = Object.keys(ZERO_STATE) as (keyof NightState)[];

const DEPTH = /* glsl */ `
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade; uniform mat4 projectionMatrix;
float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
bool behind() { return metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .10; }
`;
const HEAD = /* glsl */ `precision highp float; precision highp int; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; `;

/**
 * A crown is not a cloud of single flowers, it is a dozen cushions, each lit from above and from the moon on the right, dark underneath: -1 (deep in the shade) .. 1 (in the light).
 * The shader of the leaves does the same sum (CLUMP), so that both know the same cushions.
 */
const CUSHIONS: readonly (readonly [number, number, number])[] = [[-11.2, 1.2, 2.9], [-8.9, 5.9, 3.1], [-5.4, 8.7, 2.9], [-6.1, 3.4, 2.8], [-2.0, 10.2, 2.8], [-1.6, 6.0, 3.0], [2.6, 9.2, 2.9], [2.9, 5.0, 2.8], [6.4, 7.4, 3.0], [7.2, 3.2, 2.8], [10.4, 5.0, 3.0], [11.0, 0.6, 2.9]];
export function clumpLight(x: number, y: number): number { let best = 9, l = 0; for (const [cx, cy, R] of CUSHIONS) { const dx = (x - cx) / R, dy = (y - cy) / (R * 0.82), d = dx * dx + dy * dy; if (d < best) { best = d; l = 0.42 * dx + 0.88 * dy; } } return Math.max(-1, Math.min(1, l * 1.15)); }
const CLUMP = `float clump(vec2 p) { float best = 9., l = 0.; vec3 c[${CUSHIONS.length}] = vec3[](${CUSHIONS.map((c) => `vec3(${c.map((v) => v.toFixed(2)).join(', ')})`).join(', ')}); for (int i = 0; i < ${CUSHIONS.length}; i++) { vec2 d = (p - c[i].xy) / vec2(c[i].z, c[i].z * .82); float q = dot(d, d); if (q < best) { best = q; l = .42 * d.x + .88 * d.y; } } return clamp(l * 1.15, -1., 1.); }\n`;

// ───────────────────────────────────────── leaves of light
const LEAF_VERT = HEAD + CLUMP + /* glsl */ `
in vec2 position; in vec4 iA; in vec4 iB; in vec4 iC; in vec4 iD;    // iA: from, born · iB: to, size · iC: signs · iD: people 1..3, chance, brush time, how many signs
uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uN2; uniform vec4 uAir_; uniform vec4 uAlone; uniform vec4 uTree;
out vec2 vQ; flat out float vCore; flat out float vSun; flat out vec4 vC; flat out vec4 vL; flat out vec4 vM; flat out vec3 vT;
void main() {
  float age = uTime - iA.w; gl_Position = vec4(2., 2., 2., 1.); if (age < 0. || iB.w <= 0.) return;
  float r = iD.y, k = clamp(age / (1.9 + r * .9), 0., 1.), e = 1. - pow(1. - k, 3.), arc = sin(k * 3.14159);
  vec3 p = mix(iA.xyz, iB.xyz, vec3(e, 1. - pow(1. - k, 2.2), smoothstep(.0, 1., k)));
  p += arc * vec3((r - .5) * 3.2 + sin(age * 2.6 + r * 40.) * .5, .8 + r, 1.6);
  { vec3 q = (iB.xyz - uTree.xyz) / uTree.w; vCore = exp(-pow(q.x / 7.5, 2.) - pow((q.y - 3.4) / 4.6, 2.)); vSun = clump(q.xy); }      // how near to the heart of the crown: there the light sits
  float hung = smoothstep(.75, 1., k), sway = sin(uTime * (.55 + r * .5) + r * 60. + iB.x * .35) * (.05 + .10 * uAir_.x) + uAir_.y * .22;
  p.x += hung * sway * .55; p.y += hung * abs(sway) * -.10;
  float bloom = smoothstep(iD.z * .55 + r * .12, iD.z * .55 + r * .12 + .30, uN2.x), n = iD.w, L = (n < .5 ? 1.15 : n < 1.5 ? 1.02 : n < 2.5 ? 1.46 : .62 + .385 * n) * iB.w, Wd = (n < 1.5 ? .76 : n < 2.5 ? .70 : .62) * iB.w;
  float size = max(L, Wd), a = (1. - hung) * (sin(age * 3.1 + r * 9.) * 1.1 * (1. - k)) + hung * sway * 1.6 + (r - .5) * .50 * hung, grow = smoothstep(0., .16, k) * mix(.55, 1., smoothstep(.0, .8, k));
  float pop = 1. + .35 * exp(-pow((age - 1.9 - r * .9) * 3.2, 2.));
  vec2 q = position * (size * .5 + .62 * iB.w) * mix(1., 1.12, bloom); vQ = q;
  float ca = cos(a), sa = sin(a); vec2 o = vec2(q.x * ca - (q.y - size * .5) * sa, q.x * sa + (q.y - size * .5) * ca) + vec2(0., size * .5);
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += o * grow; gl_Position = projectionMatrix * v;
  // branch by branch: the feast runs along the brush
  float lit = smoothstep(iD.z * .8 + r * .06, iD.z * .8 + r * .06 + .10, uN1.w), tw = .94 + .06 * sin(uTime * (1.1 + r * 1.6) + r * 50.);
  vC = iC; vL = vec4(L, Wd, n, iB.w); vM = vec4((.95 + .20 * lit + .45 * exp(-pow((age - 2.2) * 1.3, 2.)) + .45 * (1. - hung)) * tw * uN2.y * (1. - uAlone.x), bloom, r, lit);
  vT = iD.x < 1.5 ? vec3(1., .54, .38) : iD.x < 2.5 ? vec3(.50, .80, 1.) : vec3(1., .76, .28);
}`;
const LEAF_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + NOISE + INK_READ + INK_TILE + /* glsl */ `
in vec2 vQ; flat in float vCore; flat in float vSun; flat in vec4 vC; flat in vec4 vL; flat in vec4 vM; flat in vec3 vT; out vec4 o;
uniform sampler2D uPaperT; uniform vec4 uN2_;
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
  glow = exp(-max(d, 0.) / (.09 * S)) * .24 + exp(-max(d, 0.) / (.30 * S)) * (.13 + .05 * vM.w); glow *= smoothstep(.50 * S, .24 * S, max(d, 0.));
  T = mix(T, vec3(1., .74, .32), vM.w * .55 * (1. - fl)); float vein = smoothstep(px * 1.4, 0., abs(p.x + .02 * sin(p.y * 9.))) * .22, f = texture(uPaperT, p * .35 + vM.z).g;
  C = 1.06 * mix(vec3(1., .955, .85), T, .13 + .37 * smoothstep(.10, .52, abs(p.x) / W + .10 * abs(p.y) / L)) * (.90 + .16 * smoothstep(W * .5, 0., abs(p.x)) + f * .12 - vein * .7 * (1. - fl));
  C *= mix(vec3(1.), vec3(1.02, .90, .64), vM.w * .85 * (1. - fl));
  if (fl > 0.) { float r = length(p) / (.6 * S); vec3 F = mix(vec3(.98, .56, .66), vec3(1., .90, .91), smoothstep(.10, .66, r)); F *= mix(vec3(1.), vec3(.66, .50, .76), smoothstep(.25, -.75, vSun + (vM.z - .5) * .5) * .85); F = mix(F, vec3(1., .965, .90) * mix(1., .94, r), clamp(smoothstep(.0, .9, vSun + (vM.z - .5) * .4) * .80 + vCore * .22, 0., .92)); F = mix(F, vec3(1., .74, .36), smoothstep(.20, .12, r)); C = mix(C, F, smoothstep(.1, .8, fl)); T = mix(T, vec3(.80, .46, .54), fl); glow *= 1. - .45 * fl; }
  // the word it carries
  float n = vL.z; if (n > .5 && fl < .95) {
    float gs = (n < 1.5 ? .58 : n < 2.5 ? .46 : .385) * S, st = gs * .98, i = floor((n * st * .5 - p.y) / st);
    if (i >= 0. && i < n) { float v = i < 2. ? vC.x : i < 4. ? vC.y : i < 6. ? vC.z : vC.w, m = mod(i, 2.) < .5 ? mod(v, 1024.) : floor(v / 1024.), form = floor(m / 256.), slot = m - form * 256.;
      vec2 b = vec2(p.x / gs + .5, fract((n * st * .5 - p.y) / st) * (st / gs) + (1. - st / gs) * .5); b = form < .5 ? b : form < 1.5 ? vec2(b.y, 1. - b.x) : b + vec2(-.13, .10);      // written downwards: the long mark stands up, small signs move to the upper right
      vec4 g = texture(tInk, inkUv(b, slot), -.7); float bx = px / gs; Ink k = readInk(g, bx, 1., .5, .0); C = mix(C, mix(vec3(.16, .10, .13), vT * vec3(.34, .22, .20), .55), k.cover * smoothstep(.02, .5, k.load) * .92 * (1. - fl)); }
  }
  on = mix(on, uN2_.y * .98, fl * .9); a = in_ * .94; vec3 col = C * a * min(on, 1.25) + T * glow * (1. - in_) * on * .85 + T * in_ * max(on - 1., 0.) * .25;
  o = vec4(col, a * min(1., on * 1.4)) * uFade; if (o.a < .002 && dot(o.rgb, vec3(1.)) < .004) discard;
}`;

// ───────────────────────────────────────── brush strokes of gold ink
const BRUSH_VERT = HEAD + /* glsl */ `
in vec3 position; in vec2 aSide; in float aT; in vec4 aUv; in vec4 iP; in vec4 iQ;   // iP: place, size · iQ: mirrored, when it starts, how bright, which growth (0 own, 1 grove, 2 wood)
uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uAir_; uniform float uWide; out vec4 vU; out float vT; flat out vec4 vI; out float vGo;
void main() {
  float g = iQ.w < .5 ? uN1.x : iQ.w < 1.5 ? uN1.y : uN1.z, go = clamp((g - iQ.y) / max(1. - iQ.y, .01), 0., 1.) * 1.06;
  vec3 p = position; vec2 s = aSide; if (iQ.x < 0.) { p.x = -p.x; s.x = -s.x; }
  float thin = smoothstep(.5, .06, aUv.z); p.x += thin * sin(uTime * .7 + p.x * .35 + p.y * .2) * .05 * (.4 + uAir_.x);
  float swell = (1. + .22 * exp(-pow((aT - go) * 26., 2.))) * uWide; p.xy += s * swell;
  vU = aUv; vT = aT; vI = iQ; vGo = go; gl_Position = go <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p * iP.w + iP.xyz, 1.);
}`;
const BRUSH_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec4 vU; in float vT; flat in vec4 vI; in float vGo; out vec4 o; uniform sampler2D uPaperT; uniform sampler2D uNoise; uniform vec4 uN2; uniform vec4 uN1; uniform float uWide;
void main() {
  float d = vGo - vT; if (d < 0. || behind()) discard;
  float w = vU.z, across = vU.y * uWide, along = vU.x, far = step(.5, vI.w);
  vec4 h = texture(uPaperT, vec2(along * .045, across * min(w, 1.6) * .16 + vI.y * 3.)), n = texture(uNoise, vec2(along * .11, across * .10 + vI.y));
  float dry = vU.w * (.55 + .75 * n.r) + smoothstep(.70, 1., abs(across)) * .30, hair = smoothstep(dry - .20, dry + .16, h.a * .72 + n.g * .30);
  float edge = 1. - smoothstep(.74, 1., abs(across) + (n.g - .5) * .34), pool = exp(-pow((abs(across) - .80) * 7., 2.)) * .5;
  float a = edge * mix(1., hair, smoothstep(.10, .30, w)) * (.94 - far * .10);
  vec3 gold = mix(vec3(.74, .50, .21), vec3(1., .87, .56), clamp(h.a * .75 + n.r * .35 + pool * .5 - .10, 0., 1.));
  float leaf = smoothstep(.70, .90, texture(uPaperT, vec2(along * .31, across * w * .4 + .3)).r) * (.55 + .45 * sin(uTime * 1.7 + along * 9.)); gold += vec3(1., .86, .58) * leaf * .38;
  gold = mix(gold, vec3(.93, .90, .86), uN2.x * .55); float wet = exp(-d * 34.) + .35 * exp(-d * 7.); vec3 c = gold * (.82 + .18 * uN1.w) + vec3(1., .88, .62) * wet * .9;
  float k = vI.z * uN2.y * uN2.z, hl = exp(-max(abs(across) - .85, 0.) * 2.6) * smoothstep(uWide, uWide * .7, abs(across)) * (1. - a) * .20 * smoothstep(.04, .30, w) * (1. - far); a *= smoothstep(.0, .02, vT + far);
  o = (vec4(c * k, k * mix(.96, .80, far)) * a + vec4(vec3(1., .76, .38) * hl * k, 0.)) * uFade; if (o.a < .003 && o.r < .004) discard;
}`;

// ───────────────────────────────────────── small lights: stars, far leaves, blossom between the leaves
const DUST_VERT = HEAD + /* glsl */ `
in vec2 position; in vec4 iA; in vec4 iB;       // iA: place, size · iB: kind (0 star, 1 far leaf, 2 blossom, 3 falling light), when, chance, tint
uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uN2; uniform vec4 uAir_; uniform vec4 uHands; out vec2 vP; flat out vec4 vK; flat out vec3 vC;
void main() {
  gl_Position = vec4(2., 2., 2., 1.); float r = iB.z, k = 0., s = iA.w, far_ = 0.; vec3 p = iA.xyz, c = vec3(1.); float tw = .5 + .5 * sin(uTime * (.8 + 2.2 * r) + r * 90.);
  if (iB.x < .5) { k = smoothstep(iB.y * .7, iB.y * .7 + .3, uN0.x) * (.35 + .65 * tw * tw); c = mix(vec3(.80, .88, 1.), vec3(1., .90, .68), iB.w); }
  else if (iB.x < 1.5) { k = smoothstep(iB.y, iB.y + .08, uN1.z) * (.55 + .45 * tw); s *= 1. + .8 * exp(-pow((uN1.z - iB.y - .06) * 22., 2.)); c = iB.w < .34 ? vec3(1., .56, .40) : iB.w < .67 ? vec3(.56, .80, 1.) : vec3(1., .80, .40); c = mix(c, vec3(1., .90, .80), uN2.x * .8); k *= 1. + .5 * uN2.x * (1. - uAir_.z);
    float w = iB.y * .72 + r * .10, sp = smoothstep(w, w + .16, uAir_.z); if (sp > 0.) { far_ = sp; s *= 1. + sp * 1.55 + .9 * exp(-pow((uAir_.z - w - .12) * 11., 2.)); c = mix(c, mix(mix(vec3(1., .95, .92), vec3(1., .72, .82), iB.w), vec3(.56, .50, .80), iB.y * iB.y * .55), sp); k = mix(k, .97 - .30 * iB.y, sp); } }
  else if (iB.x < 2.5) { float b = iB.y * .55 + r * .14; k = smoothstep(b, b + .22, uN2.x) * (.92 + .08 * tw); s *= smoothstep(b, b + .30, uN2.x) * (1. + .25 * sin(clamp((uN2.x - b) / .3, 0., 1.) * 3.14)); float t = iB.w; c = t < .5 ? mix(vec3(1.05, .985, .88), vec3(1., .80, .86), t * 2.) : mix(vec3(1., .80, .86), vec3(.60, .42, .66), t * 2. - 1.); c *= .95 + .10 * fract(r * 7.); p.x += sin(uTime * .6 + r * 40.) * .05; }
  else { float t = uN0.w * 1.5 - r * .5; if (t <= 0. || t >= 1.) return; float e = t * t * (3. - 2. * t); vec3 q = mix(uHands.xyz, uHands.xyz * vec3(-1., 1., 1.), step(.5, fract(r * 57.))); p = mix(p, q, vec3(e, t * t * .6 + e * .4, e)); p.x += sin(t * 9. + r * 30.) * .4 * (1. - t); k = smoothstep(0., .1, t) * smoothstep(1., .86, t) * 1.3; c = vec3(1., .86, .56); }
  if (k <= .004) return;
  vP = position; vec2 fl = position; if (iB.x > 1.5 && iB.x < 2.5) { float an = r * 57., sq = .42 + .58 * sqrt(fract(r * 23.)), ca = cos(an), sa = sin(an); fl = mat2(ca, sa, -sa, ca) * (position * vec2(1., sq)); }
  vK = vec4(iB.x + far_ * .45, k * uN2.y * (iB.x > .5 && iB.x < 2.5 ? mix(1., 1. - uAir_.w, 1.) : 1.), r, iB.w); vC = c; vec4 v = viewMatrix * vec4(p, 1.); v.xy += fl * s; gl_Position = projectionMatrix * v;
}`;
const DUST_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vP; flat in vec4 vK; flat in vec3 vC; out vec4 o;
void main() {
  float r = length(vP); if (r > 1. || behind()) discard; float k = vK.y; vec3 c = vC;
  if (vK.x > 1.5 && vK.x < 2.5) {
    float th = atan(vP.x, vP.y) + vK.z * 7., pt = .60 + .32 * pow(abs(cos(th * 2.5)), .6), d = r - pt, a = smoothstep(.07, -.05, d); vec3 q = mix(c * vec3(1., .86, .88), c, smoothstep(.1, .55, r)); q = mix(q, vec3(1., .80, .42), smoothstep(.20, .10, r));
    float g = exp(-max(d, 0.) * 7.) * .10 * (1. - r); o = vec4(q * a * .97 + c * g * (1. - a), a * .95) * k * uFade; return;
  }
  if (vK.x > 1.01) {                                                                  // a tuft of blossom far away: a soft cloud with a scalloped edge, lighter above
    float sp = (vK.x - 1.) / .45, th = atan(vP.x, vP.y) + vK.z * 40., e = .70 + .20 * abs(sin(th * 2.5)) + .07 * sin(th * 7. + vK.z * 90.), a = smoothstep(e, e - .22, r) * sp, g = (pow(1. - r, 2.6) * .55 + smoothstep(.34, .10, r)) * (1. - sp);
    vec3 q = c * (.86 + .20 * smoothstep(-.7, .8, vP.y)) + vec3(.10, .06, .02) * smoothstep(.5, .0, r); o = vec4(q * a + c * g, a * .94 + g * .25) * k * uFade; return; }
  float g = pow(1. - r, 2.6) * .55 + smoothstep(.34, .10, r); if (vK.x < .5) { vec2 q = abs(vP); g = smoothstep(.30, .05, r) + .5 * smoothstep(.10, .0, min(q.x, q.y)) * (1. - r) * (1. - r) * step(.55, vK.z); }
  o = vec4(c * g * k, g * k * .25) * uFade;
}`;

// ───────────────────────────────────────── one sheet for the big shapes: mountain, river, red dot, moon, breath, steam
const SHEET_VERT = HEAD + /* glsl */ `in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const HILL_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uPaperT; uniform sampler2D uNoise; uniform vec4 uN0; uniform vec4 uN2; uniform vec4 uMoon; uniform float uDot; uniform vec2 uHill;
// three peaks, as in the sign; x -1..1
float peak(float x, float c, float h, float w) { float d = abs(x - c) / w; return h * pow(max(0., 1. - d), 1.28); }
float ridge(float x) { float n = texture(uNoise, vec2(x * .59 + .2, .37)).r - .5, m = texture(uNoise, vec2(x * 2.5 + .7, .11)).g - .5; return .05 + max(max(peak(x, .02, .80, .56), peak(x, -.60, .54, .42)), peak(x, .63, .50, .40)) + n * .056 + m * .030; }
void main() {
  if (behind()) discard; vec2 p = vec2(vUv.x * 2. - 1., vUv.y); vec3 c = vec3(0.); float a = 0.;
  float r = ridge(p.x), sl = abs(ridge(p.x + .008) - ridge(p.x - .008)) / .016, d = r - p.y, th = .017 * sqrt(1. + sl * sl * .030), go = uN0.y * 1.12 - .06, t = p.x * .5 + .5, on = smoothstep(go, go - .03, t);
  vec4 h = texture(uPaperT, vec2(p.x * 2.3, p.y * 1.6 + p.x)), n = texture(uNoise, p * vec2(1.7, 1.3) + .3);
  float w = th * (.45 + .95 * n.r) * (1. + 1.2 * exp(-pow((t - go) * 30., 2.))), line = smoothstep(w, w * .40, abs(d + w * .2)) * smoothstep(.16, .60, h.a + .22), body = smoothstep(0., .006, d);
  // which side of its peak: the line between light and shade wanders down from the top like a ridge
  float cx = p.x < -.31 ? -.60 : p.x < .35 ? .02 : .63, wob = (texture(uNoise, vec2(p.y * .8 + cx, .7)).r - .5) * .20 * smoothstep(0., .4, d) + d * .07, side = smoothstep(-.030, .035, p.x - cx - wob);
  float rib = texture(uPaperT, vec2(d * .33 + n.r * .12, (p.x - cx) * 1.9 / (.30 + d * 1.1) * .21 + cx)).a, cun = smoothstep(.52, .78, rib) * exp(-d * 2.6) * body, wash = exp(-d * 2.9), foot = smoothstep(.0, .30, p.y + (n.g - .5) * .16) * smoothstep(1., .90, abs(p.x) + (n.r - .5) * .10);
  c += vec3(.30, .42, .70) * body * (wash * (.26 + .30 * side) + cun * (.16 + .16 * side)) * on; a += body * (wash * .50 + .16) * on; c += vec3(.86, .92, 1.) * line * on; a += line * on * .7;
  float snow = body * smoothstep(.15 + .16 * (rib - .5), .02, d) * smoothstep(.36, .56, r); c += vec3(.70, .78, .95) * snow * (.62 - .30 * side) * on; c *= foot; a *= foot;
  // the river begins high between two peaks and falls down to the snow; from there on it runs over the ground
  { float y = p.y, top = .36, k = clamp((top - y) / (top - .02), 0., 1.), cx = .335 + .17 * k + .020 * sin(k * 9.) * k, wr = .0035 + .010 * k * k, q = (p.x - cx) / wr, go2 = uN0.z * 3.2, in_ = step(y, top) * smoothstep(go2, go2 - .05, k);
    float f = texture(uNoise, vec2(q * .06 + .3, y * 1.6 + uTime * .11)).g, s = smoothstep(1., .55, abs(q) + (f - .5) * .5); c += (vec3(.55, .78, 1.) * (.55 + .8 * smoothstep(.42, .75, f)) + vec3(.6) * exp(-pow((k - go2) * 16., 2.))) * s * in_; a = max(a, s * in_ * .6); c += vec3(.20, .34, .55) * exp(-q * q * .10) * in_ * .30; }
  // a small red dot goes up, and there is somebody under it
  if (uDot > 0.) { float k = uDot, x = mix(-.80, .018, k), y = ridge(x) + .020; vec2 e = (p - vec2(x, y)) * vec2(uHill.x * .5, uHill.y) * .62; float q = length(e), tail = smoothstep(.10, .03, abs(e.y - .06 - .05 * sin(e.x * 7. - uTime * 3.))) * smoothstep(.62, .0, e.x) * step(0., e.x);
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
  if (a < .004) discard; a = min(a, .9); o = vec4(c * a, a * .55) * uFade;
}`;

// ───────────────────────────────────────── something warm for two: drawn in gold, and what rises from it winds together
const CUP_VERT = HEAD + /* glsl */ `in vec2 position; uniform vec4 uCup; out vec2 vP; void main() { vP = vec2(position.x * 3.2, position.y * 4.3 + 3.6); gl_Position = projectionMatrix * viewMatrix * vec4(uCup.xy + vP * uCup.z, 3.2, 1.); }`;
const CUP_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vP; out vec4 o; uniform sampler2D uNoise; uniform sampler2D uPaperT; uniform vec4 uMist; uniform float uKind;     // uKind 0 mug, 1 tea bowl, 2 glass of wine, 3 beer
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  if (behind()) discard; float k = uMist.y, a = 0., A = 0.; vec3 c = vec3(0.); vec4 h = texture(uPaperT, vP * .35), n = texture(uNoise, vP * .23);
  vec2 w = (n.rg - .5) * .05; float drawn = smoothstep(0., .45, k), up = smoothstep(.30, 1., k), full = smoothstep(.40, .75, k);     // first the line, all the way round, then what is in it, then the steam
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1. : 1.; vec2 p = vP + w - vec2(s * .84, i == 0 ? .0 : .05); float x = p.x * s, d, rim, top, handle = 9.;
    if (uKind < .5)      { p.x *= 1. + .10 * (.42 - p.y); d = box(p - vec2(0., .42), vec2(.46, .42), .15); top = .80; rim = .44; handle = abs(length((vec2(x, p.y) - vec2(.52, .44)) * vec2(1., .92)) - .215); if (x < .47) handle = 9.; }
    else if (uKind < 1.5) { p.x *= 1. + .16 * (.35 - p.y); d = box(p - vec2(0., .40), vec2(.43, .40), .20); top = .76; rim = .40; }
    else if (uKind < 2.5) { vec2 e = (p - vec2(0., 1.06)) / vec2(.36, .50); d = max((length(e) - 1.) * .36, p.y - 1.30); d = min(d, box(p - vec2(0., .32), vec2(.022, .30), .01)); d = min(d, box(p - vec2(0., .03), vec2(.27, .025), .02)); top = 1.29; rim = .315; }
    else                 { d = box(p - vec2(0., .58), vec2(.42, .58), .08); top = 1.12; rim = .40; handle = abs(box(vec2(x, p.y) - vec2(.52, .60), vec2(.20, .30), .14)); if (x < .43) handle = 9.; }
    float el = (length((p - vec2(0., top)) / vec2(rim, .085)) - 1.) * .085, go = step(atan(p.x, .5 - p.y) / 6.2832 + .5, drawn * 1.02);
    float wd = .034 * (.75 + .7 * n.b), ln = max(smoothstep(wd, wd * .45, abs(d)), smoothstep(wd, wd * .45, abs(el))); ln = max(ln, smoothstep(wd * 1.1, wd * .5, handle)); if (uKind < 1.5 || uKind > 2.5) ln *= 1. - smoothstep(0., -.012, el) * .9;
    float in_ = smoothstep(.01, -.01, min(d, el)); vec3 body = mix(vec3(.10, .125, .30), vec3(.20, .19, .36), smoothstep(-.4, .5, x) * .6 + (h.a - .5) * .3), drink = uKind < .5 ? vec3(.34, .19, .12) : uKind < 1.5 ? vec3(.42, .52, .24) : uKind < 2.5 ? vec3(.62, .10, .16) : vec3(1., .96, .86);
    if (uKind > 2.5) body = mix(vec3(.95, .62, .18), vec3(1., .96, .88), smoothstep(.90, .97, p.y + (n.r - .5) * .12)); if (uKind > 1.5 && uKind < 2.5) body = p.y > .95 && p.y < 1.29 ? body : p.y > .56 ? vec3(.55, .08, .14) : body;
    body = mix(body, drink, smoothstep(.0, -.02, el + .012)); vec3 q = mix(body, vec3(1., .80, .44) * (.80 + .40 * h.a), ln * smoothstep(.12, .40, h.a + .18)); float on = max(in_ * .94 * full, ln * go); c = mix(c, q, on); A = max(A, on); a = max(a, on);
  }
  // two threads. They find each other
  float y = vP.y - (uKind < 1.5 ? .86 : 1.30); if (y > 0. && uKind < 1.5) for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1. : 1., t = uTime * .55, join = smoothstep(.1, 2.2, y), amp = .10 + .30 * smoothstep(.6, 3.6, y), q0 = s * .84 * (1. - join) + s * amp * join * cos(y * 1.75 - t) + (texture(uNoise, vec2(y * .10 - t * .10, .3)).r - .5) * .55 * y * .35, w0 = .030 + .070 * y, q = (vP.x - q0) / w0;
    float fil = texture(uNoise, vec2(vP.x * .7 + s, vP.y * .30 - t * .42)).g, st = exp(-q * q * 1.1) * (.30 + .95 * smoothstep(.36, .70, fil)) + exp(-pow((abs(q) - 1.5) * 1.7, 2.)) * .30 * fil; st *= smoothstep(0., .30, y) * smoothstep(5.9 * up + .05, 1.6 * up, y) * smoothstep(0., .10, up) * .60 / (1. + .20 * y); c += vec3(1., .95, .88) * st * (1. - a * .8); A += st * .35; }
  if (uKind > 1.5) { vec2 g = vP * vec2(5., 3.) - vec2(0., uTime * 1.1); vec2 id = floor(g); float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5); vec2 e = fract(g) - .5 - (r - .5) * .5; float up2 = smoothstep(1.2, 1.6, vP.y) * smoothstep(4.6, 1.6, vP.y) * smoothstep(1.5, .5, abs(abs(vP.x) - .84) * 2.); c += vec3(1., .88, .58) * smoothstep(.12, .03, length(e * vec2(1., 1.7))) * step(.72, r) * up2 * up; }
  if (A < .004) discard; o = vec4(c, min(A, .95)) * uFade; if (dot(o, vec4(1.)) < .004) discard;
}`;

// ───────────────────────────────────────── snow with a clock of its own: it can stand still
const SNOW_VERT = HEAD + /* glsl */ `
in vec2 position; in vec4 iS; uniform vec4 uSnow; uniform vec3 uBoxA; uniform vec3 uBoxB; uniform vec4 uTintS; out vec2 vP; out float vA; flat out vec3 vR;    // uSnow: clock, wind, amount, size · uTintS.w: how many of them are petals
void main() {
  vec3 z = uBoxB - uBoxA; float t = uSnow.x, big = iS.w; vec3 p = iS.xyz * z + vec3(t * uSnow.y, -t * (.55 + .5 * fract(iS.w * 9.)), 0.); p.xz += .5 * vec2(sin(t * (.5 + iS.y) + iS.z * 40.), cos(t * (.4 + iS.z) + iS.x * 40.));
  p = mod(p, z); vec3 q = p / z; float edge = smoothstep(0., .06, q.x) * smoothstep(1., .94, q.x) * smoothstep(0., .08, q.y) * smoothstep(1., .94, q.y); p += uBoxA;
  float pet = step(fract(iS.w * 17.3), uTintS.w), an = t * (.8 + 1.6 * iS.x) + iS.y * 40.; vR = vec3(cos(an), sin(an), pet * (.62 + .38 * sin(t * (1.3 + iS.z) + iS.x * 30.)));
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += position * uSnow.w * mix(.45 + 1.2 * big * big * big, 1.5 + .9 * big, pet) * edge; vP = position; vA = step(fract(iS.w * 31.), uSnow.z) * edge * (.45 + .5 * big); gl_Position = projectionMatrix * v;
}`;
const SNOW_FRAG = HEAD.replace('uniform mat4 projectionMatrix;', '') + DEPTH + /* glsl */ `
in vec2 vP; in float vA; flat in vec3 vR; out vec4 o; uniform vec4 uTintS;
void main() { float r = length(vP), pet = step(.01, vR.z); if (r > 1. || vA < .01 || behind()) discard; float a = smoothstep(1., .35, r) * vA; vec3 c = uTintS.rgb;
  if (pet > .5) { vec2 q = vec2(vP.x * vR.x + vP.y * vR.y, vP.y * vR.x - vP.x * vR.y); q.x /= .35 + .55 * vR.z; float e = length(q * vec2(1.25 + .5 * q.y, 1.05)) + .30 * smoothstep(.16, .0, abs(q.x)) * smoothstep(.5, 1., q.y); a = smoothstep(1., .84, e) * min(1., vA * 1.8); c = mix(vec3(1., .74, .81), vec3(1., .93, .94), smoothstep(-.7, .8, q.y)); }
  o = vec4(c * a, a) * uFade; }`;

// ───────────────────────────────────────── the snow it all stands on: painted, not lit; the trees lay their light on it
const GROUND_VERT = GLOBALS + /* glsl */ `
in vec3 position; in vec2 uv; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out vec3 vW; out float vDep; out vec2 vG;
void main() { vW = position; vG = uv; vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const GROUND_FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec3 vW; in float vDep; in vec2 vG; uniform vec4 uPool[10]; uniform vec4 uN0; uniform vec4 uN1; uniform vec4 uN2; uniform vec4 uMoon;
void main() {
  // soft drifts: long in depth, so that they are round in the picture and never look like waves
  vec4 n = texture(uNoise, vW.xz * vec2(.015, .0062) + .17), m = texture(uNoise, vW.xz * vec2(.043, .019) + n.rg * .09), g = texture(uPaperT, vW.xz * vec2(.13, .06));
  float far = smoothstep(-10., -84., vW.z + (n.r - .5) * 18.), fold = vG.x, lit = fold * .95 + (n.r - .5) * .62 + (m.g - .5) * .24, up = smoothstep(.34, .74, lit);
  vec3 C = mix(vec3(.165, .225, .455), vec3(.415, .505, .780), up * .80 + far * .22); C *= .96 + (m.b - .5) * .06 + (g.b - .5) * .05;
  C -= vec3(.050, .044, .030) * smoothstep(.045, 0., abs(up - .42)) * (1. - far * .6);   // the edge a wash leaves when it dries
  vec3 L = vec3(0.); for (int i = 0; i < 10; i++) { vec4 p = uPool[i]; if (p.w <= 0.) continue; vec2 d = (vW.xz - p.xy) * vec2(1., .75); float q = dot(d, d) / (p.z * p.z); L += p.w / (1. + q * 2.2 + q * q * 1.6); }
  vec3 warm = mix(vec3(1., .66, .30), vec3(1., .90, .84), uN2.x); C += warm * L * (.30 + .16 * (m.r - .5) + .14 * (fold - .5)) * (.75 + .5 * m.g);
  C += vec3(.42, .50, .66) * uMoon.x * exp(-pow((vW.x - 13. - vW.z * -.09) / (5. + far * 9.), 2.)) * (.10 + .30 * smoothstep(.45, .75, m.r));
  if (uN0.z > 0.) {                                                                  // it winds towards her and passes on the right of the page
    float t = clamp((-vW.z - 9.) / 61., 0., 1.), w = .60 + 1.05 * (1. - t), cx = 11.6 + 17.6 * t + 2.1 * sin(t * 10.5 + .4) * (.40 + t * .7), q = (vW.x - cx + (m.r - .5) * .9) / w, here = smoothstep(1. - uN0.z * 1.12, 1.06 - uN0.z * 1.12, t);
    float f = texture(uNoise, vec2(q * .10 + .3, vW.z * .030 - uTime * .050)).g, fine = texture(uNoise, vec2(q * .35, vW.z * .11 - uTime * .13)).r, body = smoothstep(1.02, .72, abs(q) + (f - .5) * .45);
    C = mix(C, vec3(.105, .190, .420), body * here * .92); C += (vec3(.52, .76, 1.) * (.16 + .95 * smoothstep(.47, .72, f) * smoothstep(.30, .66, fine)) + vec3(1., .92, .72) * uMoon.x * .55 * smoothstep(.60, .74, fine) + vec3(.75, .85, 1.) * exp(-pow((1. - t - uN0.z * 1.06) * 13., 2.))) * body * here;
    C += vec3(.42, .56, .86) * smoothstep(.22, 0., abs(abs(q) - 1.02)) * here * .26; }
  C += step(.965, g.r) * smoothstep(.5, .9, m.b) * (.25 + .75 * dot(L, vec3(.33))) * .8;
  if (uN2.x > 0.) {                                                                  // a carpet of petals under every tree, thick near the trunk, and the water carries some of them
    float thick = clamp(dot(L, vec3(.42)), 0., 1.2) * uN2.x; for (int i = 0; i < 2; i++) { vec2 q = vW.xz * (i == 0 ? vec2(1.15, .62) : vec2(1.9, 1.05)) + float(i) * 7.3, c = floor(q); vec3 h = fract(sin(vec3(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)))) * 43758.5); vec2 e = fract(q) - .5 - (h.xy - .5) * .55; float an = h.z * 6.28, ca = cos(an), sa = sin(an); e = vec2(e.x * ca - e.y * sa, e.x * sa + e.y * ca); float pt = smoothstep(.24, .15, length(e * vec2(1., 1.9))) * step(1. - .95 * thick * smoothstep(.30, .66, m.r * .6 + n.g * .4), fract(h.z * 17.3)) * smoothstep(70., 30., -vW.z); C = mix(C, mix(vec3(.98, .72, .82), vec3(1., .93, .93), h.x) * (.55 + .5 * thick), pt * .85); }
  }
  C = mix(C * vec3(.20, .27, .46), C, uN2.y); float dep = vDep; oA = vec4(C, .04 + .10 * (1. - fold)); float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz; oB = vec4(iz, 40., 900., floor(.30 * .5 * 31. + .5) + min(sl * 12., .96));
}`;
/** Height of the snow under the trees. */
export const snowAt = (x: number, z: number): number => { const k = Math.min(1, Math.max(0, (-z - 12) / 66)); return -8.9 + 4.6 * k * k * (3 - 2 * k) * 0.9 + 3.4 * k * k * fbm2(x * 0.020 + 11, z * 0.012, 3, 12) + 1.45 * fbm2(x * 0.045 + 3, z * 0.05, 3, 5) * (0.5 + k) + 0.22 * fbm2(x * 0.21, z * 0.3, 2, 9); };
function groundGeometry(): BufferGeometry {
  const nu = 72, nv = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [], e = 0.6;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv, z = -2 - 104 * Math.pow(v, 1.5), x = (i / nu - 0.5) * (52 + 1.75 * -z), y = snowAt(x, z), dx = (snowAt(x + e, z) - snowAt(x - e, z)) / (2 * e), dz = (snowAt(x, z + e) - snowAt(x, z - e)) / (2 * e);
    pos.push(x, y, z); uv.push(Math.min(1, Math.max(0, 0.5 - dx * 1.5 - dz * 1.1)), v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(new BufferAttribute(new Uint16Array(idx), 1)); return g;
}

const quad = (): InstancedBufferGeometry => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

/** Uniforms that let light hide behind the painted world. */
export function hideUniforms(ctx: SceneCtx): Record<string, IUniform> {
  const pipe = ctx.app.pipe, app = ctx.app;
  return { tDepth: { get value() { return pipe.depth; }, set value(_) { /* not ours */ } }, uUse: { value: pipe.use }, uScreen: { value: pipe.screen }, uFade: { get value() { return 1 - Math.min(1, app.cover * 1.6); }, set value(_) { /* not ours */ } } };
}
/** Light is painted on the sheet, too: it ends where the torn edge of the paper begins. */
const inside = (frag: string): string => { const i = frag.lastIndexOf('}'); return /uScreen/.test(frag) && /out vec4 o;/.test(frag) ? `${frag.slice(0, i)} vec2 ed_ = min(gl_FragCoord.xy, uScreen - gl_FragCoord.xy); o *= smoothstep(.009, .016, min(ed_.x, ed_.y) / uScreen.y);\n}` : frag; };
export const lightMaterial = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>): RawShaderMaterial => new RawShaderMaterial({
  glslVersion: GLSL3, vertexShader, fragmentShader: inside(fragmentShader), uniforms, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide,
  blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
});

/** Falling snow that listens: speed 1 falls, 0 hangs in the air. */
export class Snow {
  readonly mesh: Mesh; private readonly u = new Vector4(40, 0.35, 1, 0.075); speed = 1; private now = 1; private readonly tint = new Vector4(0.93, 0.96, 1, 0);
  constructor(ctx: SceneCtx, o: { from: V3; to: V3; n?: number; size?: number; amount?: number; layer?: 'letters' | 'fx' }) {
    const g = quad(), n = o.n ?? 420, d = new Float32Array(n * 4), r = rng(91); for (let i = 0; i < d.length; i++) d[i] = r();
    g.setAttribute('iS', new InstancedBufferAttribute(d, 4)); g.instanceCount = n; this.u.w = o.size ?? 0.075; this.u.z = o.amount ?? 1;
    this.mesh = new Mesh(g, lightMaterial(SNOW_VERT, SNOW_FRAG, { uSnow: { value: this.u }, uBoxA: { value: new Vector3(...o.from) }, uBoxB: { value: new Vector3(...o.to) }, uTintS: { value: this.tint }, uTime: U.uTime, ...hideUniforms(ctx) }));
    stage(ctx, this.mesh);
    ctx.onUpdate((dt) => { this.now += (this.speed - this.now) * (1 - Math.exp(-dt * 7)); if (this.now < 0.004 && this.speed === 0) this.now = 0; this.u.x += dt * this.now; });
  }
  set amount(v: number) { this.u.z = v; }
  /** 0..1 of the flakes are petals. */
  set petals(v: number) { this.tint.w = v; }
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

const NAME_VERT = /* glsl */ `precision highp float; uniform mat4 viewMatrix, projectionMatrix; in vec2 position; uniform vec4 uAtN; uniform vec4 uSizeN; out vec2 vP; void main() { vP = position * (uSizeN.xy + 1.5 * uSizeN.z); vec4 v = viewMatrix * vec4(uAtN.xyz, 1.); v.xy += vP; gl_Position = uAtN.w < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`;
const NAME_FRAG = /* glsl */ `precision highp float; in vec2 vP; out vec4 o; uniform vec4 uAtN; uniform vec4 uSizeN; uniform vec4 uN2; uniform float uTime, uFade; uniform sampler2D uPaperT; uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform mat4 projectionMatrix;
float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
void main() { if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .05) discard;
  float S = uSizeN.z, L = uSizeN.y, u = clamp(.5 - vP.y / (2. * L), 0., 1.), hw = uSizeN.x * pow(max(sin(3.14159 * pow(u, .92)), 0.), .42), d = max(abs(vP.x) - hw, abs(vP.y) - L) * .9, px = fwidth(vP.x) * 1.2, in_ = smoothstep(px, -px, d), q = max(d, 0.) / S, beat = 1. + .05 * sin(uTime * 1.7);
  float glow = (exp(-q * 3.6) * .55 + exp(-q * 1.25) * .30) * (1. - .55 * uN2.x) * smoothstep(1.28, .40, q); vec3 C = mix(vec3(1., .965, .86), vec3(1., .80, .46), smoothstep(.25, 1., abs(vP.x) / max(hw, .01)) * .75) * (.93 + .12 * texture(uPaperT, vP * .22).g); float a = in_ * .96;
  o = vec4(C * a + vec3(1., .74, .38) * glow * (1. - in_) * beat, a) * uAtN.w * uFade; }`;
/** The leaf on the very top: her name, larger than all the others. */
class NameLeaf {
  private readonly at = new Vector4(0, 0, 0, 0); private readonly signs: InkGlyphs; private readonly n: number; private readonly size: number; private shown = -1; private readonly mesh: Mesh;
  constructor(ctx: SceneCtx, chars: readonly string[], top: V3, n2: Vector4, size = 0.92) {
    const n = (this.n = chars.length), s = (this.size = Math.min(size, 5.2 / n)), g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const h = n * s * 0.5 + s * 0.62, y = top[1] - 0.35 - 0.35 * h;
    this.at.set(top[0], y, top[2] + 0.5, 0); this.mesh = stage(ctx, new Mesh(g, lightMaterial(NAME_VERT, NAME_FRAG, { ...hideUniforms(ctx), uTime: U.uTime, uPaperT: U.uPaperT, uAtN: { value: this.at }, uN2: { value: n2 }, uSizeN: { value: new Vector4(s * 0.80, h, s, 0) } })));
    this.signs = ink.signs(ctx, 14, { big: false }); chars.forEach((c, i) => { const bar = verticalForm(c) === 'bar'; this.signs.add(c, { position: [top[0], y + ((n - 1) / 2 - i) * s * 1.0, top[2] + 0.56], size: s * 0.98, color: [0.30, 0.13, 0.07], opacity: 0, ...(bar ? { rotation: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as [number, number, number, number] } : {}) }); });
    void ctx.opened.then(() => { this.mesh.parent?.add(this.signs.mesh); });      // the signs lie on the leaf, not under it
  }
  show(k: number): void { if (Math.abs(k - this.shown) < 0.002) return; this.shown = k; this.at.w = k; this.mesh.visible = k > 0.003; for (let i = 0; i < this.n; i++) this.signs.setOpacity(i, Math.min(1, k * 1.2)); }
}

export interface Risen { text: string; from: V3 }

export class Night {
  readonly plan: Plan;
  readonly atlas: InkAtlas;
  /** Trees and leaves are planned around this place. */
  at: V3 = [0, -1.7, -14]; readonly capacity: number;
  readonly state: NightState = { ...ZERO_STATE };
  private readonly from: NightState = { ...ZERO_STATE }; private readonly to: NightState = { ...ZERO_STATE };
  private readonly t = new Float32Array(KEYS.length).fill(-1); private readonly d = new Float32Array(KEYS.length); private readonly delay = new Float32Array(KEYS.length); private readonly e: Ease[] = KEYS.map(() => ease.soft);
  private readonly n0 = new Vector4(0, 0, 0, 0); private readonly n1 = new Vector4(0, 0, 0, 0); private readonly n2 = new Vector4(0, 1, 1, 1); private readonly air = new Vector4(0.3, 0, 0, 0); private readonly alone = new Vector4(0, 0, 0, 0);
  private readonly moonV = new Vector4(0, 0, 0, 0); private readonly mist = new Vector4(0, 0, 0, 0); private readonly dotU = { value: 0 }; readonly hands = new Vector4(5, -4, 0.5, 0);
  readonly leaves: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private readonly iA: InstancedBufferAttribute; private readonly iB: InstancedBufferAttribute; private readonly iC: InstancedBufferAttribute; private readonly iD: InstancedBufferAttribute;
  /** Slots in the order in which words take them: the ones above and beside the page first. */
  private readonly order: number[]; private used = 0;
  readonly moonMesh: Mesh; private readonly pools = new Float32Array(40); private lamps: Tree[] = [];
  private readonly tick: () => void;

  /** `only`: just the tree with its leaves, small, somewhere far away (the window). */
  readonly size: number;
  constructor(readonly ctx: SceneCtx, o: { capacity?: number; at?: V3; size?: number; only?: boolean } = {}) {
    const capacity = this.capacity = o.capacity ?? 184, zoom = this.size = o.size ?? 1; if (o.at) this.at = o.at;
    const plan = this.plan = plantTree(180), at = this.at, common = { ...hideUniforms(ctx), uTime: U.uTime, uNoise: U.uNoise, uPaperT: U.uPaperT, uN0: { value: this.n0 }, uN1: { value: this.n1 }, uN2: { value: this.n2 }, uAir_: { value: this.air }, uMoon: { value: this.moonV }, uHands: { value: this.hands }, uAlone: { value: this.alone }, uTree: { value: new Vector4(at[0], at[1], at[2], zoom) } };
    this.atlas = new InkAtlas(ink.painter, { size: 2048, tile: 128, thirst: 0.08, weight: 1.12 }); ctx.own(this.atlas);
    const again = () => { this.atlas.repaint(); this.atlas.flush(); }; ink.app.canvas.addEventListener('webglcontextrestored', again); ctx.own({ dispose() { ink.app.canvas.removeEventListener('webglcontextrestored', again); } });
    const r = rng(23);
    if (!o.only) { const ground = new Mesh(groundGeometry(), new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, uniforms: { ...U, ...common, uPool: { value: this.pools } }, side: DoubleSide, blending: NoBlending }));
    ground.frustumCulled = false; ground.matrixAutoUpdate = ground.matrixWorldAutoUpdate = false; ctx.scene.add(ground); ctx.own(ground.material as RawShaderMaterial); }

    // far to near: stars, moon, mountain, wood, grove, tree, leaves, mist
    const dust = quad(), A: number[] = [], B: number[] = [], sm = (k: number, a: V3, s: number, when: number, tint: number) => { A.push(a[0], a[1], a[2], s); B.push(k, when, r(), tint); };
    for (let i = 0; i < 230; i++) { const x = (r() - 0.5) * 124, y = 4 + Math.pow(r(), 0.8) * 46; sm(0, [x, y, -86], 0.30 + 0.75 * r() ** 5, r(), r() < 0.4 ? 1 : 0); }
    const wood = this.wood(r); wood[0].s = zoom; this.lamps = wood.slice(0, 10); let groveEnd = 0; for (const w of [...wood.slice(1)].sort((a, b) => a.kind - b.kind || a.z - b.z)) { const far = w.kind === 2; const list = plan.slots; if (far && !groveEnd) groveEnd = A.length / 4; for (let i = far ? w.start : 0; i < list.length; i += far ? 3 : 1) { const s = list[i]; sm(1, [w.x + s.x * w.mirror * w.s, w.y + s.y * w.s, w.z + s.z * w.s], (far ? 0.42 : 0.50) * Math.sqrt(w.s) * (0.8 + 0.5 * r()), Math.min(0.9, w.when + s.t * (1 - w.when) * 0.9), r()); } }
    const starsEnd = 230, farEnd = A.length / 4;
    for (let i = 0; i < 150; i++) { const s = plan.slots[Math.floor(r() * plan.slots.length)]; sm(3, [at[0] + s.x, at[1] + s.y, at[2] + s.z], 0.16 + 0.12 * r(), 0, r()); }
    dust.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(A), 4)); dust.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(B), 4)); dust.instanceCount = A.length / 4;
    const part = (a: number, b: number): Mesh => { const g = quad(); g.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(A.slice(a * 4, b * 4)), 4)); g.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(B.slice(a * 4, b * 4)), 4)); g.instanceCount = b - a; return new Mesh(g, dustM); };
    const dustM = (this.dustM = lightMaterial(DUST_VERT, DUST_FRAG, common));
    const all = !o.only, put = (m: Mesh, keep = all): Mesh => { if (keep) return stage(ctx, m); m.visible = false; m.geometry.dispose(); return m; };
    const stars = put(part(0, starsEnd));
    this.moonMesh = put(new Mesh(plane(52, 52, [20.5, 15.5, -84], 1), lightMaterial(SHEET_VERT, MOON_FRAG, common)));
    const hill = put(new Mesh(plane(92, 19.5, [0, 4.6, -70], 1), lightMaterial(SHEET_VERT, HILL_FRAG, { ...common, uDot: this.dotU, uHill: { value: [92, 19.5] } })));
    const mk = (list: Tree[], geo: BufferGeometry): Mesh => {
      const g = geo as InstancedBufferGeometry, p = new Float32Array(list.length * 4), q = new Float32Array(list.length * 4);
      list.forEach((w, i) => { p.set([w.x, w.y, w.z, w.s], i * 4); q.set([w.mirror, w.when, w.bright, w.kind], i * 4); });
      g.setAttribute('iP', new InstancedBufferAttribute(p, 4)); g.setAttribute('iQ', new InstancedBufferAttribute(q, 4)); g.instanceCount = list.length;
      return new Mesh(g, brush);
    };
    const brush = lightMaterial(BRUSH_VERT, BRUSH_FRAG, { ...common, uWide: { value: 1.7 } });
    const woods = put(mk(wood.filter((w) => w.kind === 2).sort((a, b) => a.z - b.z), treeGeometry(plan, 0.09))), far = put(part(groveEnd, farEnd));
    const second = put(mk(wood.filter((w) => w.kind === 1), treeGeometry(plan))), near2 = put(part(starsEnd, groveEnd)), first = stage(ctx, mk(wood.filter((w) => w.kind === 0), treeGeometry(plan)));
    // the leaves
    const g = quad(), attr = (n: number) => { const a = new InstancedBufferAttribute(new Float32Array(capacity * n), n); a.setUsage(DynamicDrawUsage); return a; };
    this.iA = attr(4); this.iB = attr(4); this.iC = attr(4); this.iD = attr(4); for (let i = 0; i < capacity; i++) this.iA.setW(i, 1e9);
    g.setAttribute('iA', this.iA); g.setAttribute('iB', this.iB); g.setAttribute('iC', this.iC); g.setAttribute('iD', this.iD); g.instanceCount = capacity;
    this.leaves = new Mesh(g, lightMaterial(LEAF_VERT, LEAF_FRAG, { ...common, uN2_: { value: this.n2 }, ...this.atlas.uniforms }));
    stage(ctx, this.leaves);
    const pour = put(part(farEnd, A.length / 4));
    const mist = put(new Mesh(plane(26, 14, [0, 1.2, 3.2], 1), lightMaterial(SHEET_VERT, MIST_FRAG, { ...common, uMist: { value: this.mist } })));
    this.cups = put(new Mesh(quad(), lightMaterial(CUP_VERT, CUP_FRAG, { ...common, uMist: { value: this.mist }, uCup: { value: this.cup }, uKind: this.kind })));
    dust.dispose();
    this.order = this.seats();
    // What is dark costs nothing.
    this.tick = () => { const s = this.state; if (o.only) { first.visible = s.tree > 0; return; } stars.visible = s.stars > 0; this.moonMesh.visible = s.moon > 0; hill.visible = s.hill > 0; woods.visible = far.visible = s.wood > 0 || s.grove > 0; second.visible = near2.visible = s.grove > 0; first.visible = s.tree > 0; if (this.flowers) this.flowers.visible = s.bloom > 0; pour.visible = s.pour > 0 && s.pour < 1; mist.visible = s.breath > 0 && s.breath < 1; this.cups.visible = s.steam > 0; };
    ctx.onUpdate((dt) => this.update(dt));
    this.push();
  }

  /** The tree itself, one beside it, and the wood to the horizon. */
  private wood(r: () => number): Tree[] {
    const [x, y, z] = this.at, out: Tree[] = [{ x, y, z, s: 1, mirror: 1, when: 0, bright: 1, kind: 0, start: 0 }];
    const put = (tx: number, tz: number, s: number, mirror: number, when: number, bright: number, kind: number) => out.push({ x: tx, y: snowAt(tx, tz) + 6.9 * s, z: tz, s, mirror, when, bright, kind, start: Math.floor(r() * 3) });
    put(-17.5, -24, 0.86, -1, 0, 0.88, 1);
    const rows: [number, number, number, number][] = [[-34, 5, 0.80, 0.66], [-50, 8, 0.74, 0.46], [-72, 13, 0.70, 0.30]];
    rows.forEach(([tz, n, s, b], j) => { for (let i = 0; i < n; i++) { const span = (Math.abs(tz) + 26) * 1.02, tx = ((i + 0.5) / n - 0.5) * span + (r() - 0.5) * 6 + (j === 0 ? 4 : 0); if (j === 0 && Math.abs(tx + 17) < 8) continue; put(tx, tz + (r() - 0.5) * 7, s * (0.80 + 0.36 * r()), r() < 0.5 ? -1 : 1, 0.04 + j * 0.22 + r() * 0.14, b, 2); } });
    return out;
  }
  /** Which place a word takes: first the ones that can be seen over and beside the page, then the rest; neighbours never follow each other. */
  private seats(): number[] {
    const s = this.plan.slots, seen = (i: number) => { const y = s[i].y + this.at[1], x = Math.abs(s[i].x); return (y > 3.0 && y < 7.4 && x < 12.6) || (x > 7.9 && x < 13 && y > -3.6 && y <= 3.0); }, r = rng(5);
    const a = s.map((_, i) => i).filter((i) => seen(i) && s[i].y < 10), b = s.map((_, i) => i).filter((i) => !a.includes(i)), mix = (l: number[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    mix(a); mix(b);
    for (let i = 1; i < a.length; i++) { let best = i, far = -1; for (let j = i; j < Math.min(a.length, i + 7); j++) { const d = Math.abs(s[a[j]].x - s[a[i - 1]].x); if (d > far) { far = d; best = j; } } [a[i], a[best]] = [a[best], a[i]]; }
    return [...a, ...b];
  }

  private readonly cup = new Vector4(8.2, -3.95, 1, 0); private readonly kind = { value: 0 }; private readonly cups: Mesh;
  /** Two cups: which ones, and where there is room for them (world, at z 3.2), how big. */
  drink(kind: 'mug' | 'bowl' | 'wine' | 'beer'): this { this.kind.value = ['mug', 'bowl', 'wine', 'beer'].indexOf(kind); return this; }
  table(x: number, y: number, size: number): void { this.cup.set(x, y, size, 0); }
  private moonAt: readonly [number, number] = [20.5, 15.5];
  /** The moon hangs somewhere else (an upright window). */
  moonTo(x: number, y: number): void { const [a, b] = this.moonAt; if (a === x && b === y) return; this.moonAt = [x, y]; const p = this.moonMesh.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) + x - a, p.getY(i) + y - b); (p as BufferAttribute).needsUpdate = true; }
  private flowers: Mesh | null = null;
  /** The blossom of the tree itself (state `bloom`): a block of its own while the scene is being built. Call it before called(): her name hangs in front of it. */
  blossom(): this {
    const { ctx, plan, at } = this, zoom = this.size, r = rng(37), A: number[] = [], B: number[] = [], sm = (k: number, a: V3, s: number, when: number, tint: number) => { A.push(a[0], a[1], a[2], s); B.push(k, when, r(), tint); };
    // blossom, from the back to the front: behind in the shade and large, in front small and light; near the heart of the crown nearly white
    const tufts: { p: V3; s: number; t: number; c: number }[] = [];
    for (const s of plan.slots) for (let k = 0; k < 6; k++) {
      const a = r() * 6.28, q = 0.25 + 0.95 * Math.sqrt(r()), x = s.x + Math.cos(a) * q, y = s.y + 0.35 + Math.sin(a) * q * 0.85, z = s.z + (r() - 0.5) * 1.6, back = Math.min(1, Math.max(0, 0.5 - z / 4.4));
      const heart = Math.exp(-((x / 7.5) ** 2) - ((y - 3.4) / 4.6) ** 2), sun = clumpLight(x, y); tufts.push({ p: [at[0] + x * zoom, at[1] + y * zoom, at[2] + z * zoom], s: (0.14 + 0.22 * r() * r() + 0.17 * back) * zoom, t: s.t, c: Math.min(1, Math.max(0, 0.40 + 0.40 * back * back + 0.16 * (r() - 0.5) - 0.20 * heart - 0.46 * sun)) });
    }
    tufts.sort((a, b) => a.p[2] - b.p[2]); for (const f of tufts) sm(2, f.p, f.s, f.t, f.c);
    const g = quad(); g.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
    this.flowers = stage(ctx, new Mesh(g, this.dustM)); this.flowers.visible = this.state.bloom > 0; return this;
  }
  private dustM!: RawShaderMaterial;
  private label: NameLeaf | null = null;
  /** Her name, for the leaf on the very top (state `name`). Call it while the scene is being built. */
  called(chars: readonly string[]): this { this.label = new NameLeaf(this.ctx, chars, this.top, this.n2); return this; }

  // ---- words
  /** Paint the signs of these words ahead of time. */
  async warm(texts: Iterable<string>, breathe: () => Promise<void>): Promise<void> { for (const _ of this.atlas.warm([...texts].join(''), 6)) await breathe(); this.atlas.flush(); }
  /** One more leaf goes up. `t` = game time of its birth, or a time long ago to have it hang there already. */
  rise(text: string, from: V3, t: number, size = 1): number {
    if (this.used >= Math.min(this.capacity, this.order.length)) return -1;
    const i = this.used++, k = this.order[i], s = this.plan.slots[k], chars = [...text].filter((c) => !'、。 '.includes(c)).slice(0, 8), at = this.at, sign = (j: number): number => (chars[j] ? this.atlas.slot(chars[j]) + 256 * FORM[verticalForm(chars[j])] : 0);
    this.iA.setXYZW(i, from[0], from[1], from[2], t); this.iB.setXYZW(i, at[0] + s.x * this.size, at[1] + s.y * this.size, at[2] + s.z * this.size, size * this.size * (0.92 + 0.16 * s.r));
    this.iC.setXYZW(i, sign(0) + 1024 * sign(1), sign(2) + 1024 * sign(3), sign(4) + 1024 * sign(5), sign(6) + 1024 * sign(7));
    this.iD.setXYZW(i, chars[0] ? handOf(chars[0]) : 3, s.r, s.t, chars.length);
    this.atlas.flush(); this.one(this.iA, i); this.one(this.iB, i); this.one(this.iC, i); this.one(this.iD, i);
    return i;
  }
  private one(a: InstancedBufferAttribute, i: number): void { a.addUpdateRange(i * 4, 4); a.needsUpdate = true; }
  get count(): number { return this.used; }
  /** Where leaf number i hangs, in the world, and how big its signs are. */
  leafAt(i: number, out: { x: number; y: number; z: number }): number { out.x = this.iB.getX(i); out.y = this.iB.getY(i); out.z = this.iB.getZ(i); return this.iB.getW(i); }
  /** Take all leaves down again. */
  clear(): void { for (let i = 0; i < this.used; i++) this.iA.setW(i, 1e9); this.iA.clearUpdateRanges(); this.iA.needsUpdate = true; this.used = 0; }
  /** Only the highest leaf is lit; all others wait in the dark. */
  set lonely(k: number) { this.alone.x = k; this.air.w = k; this.push(); }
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
    const s = this.state; this.n0.set(s.stars, s.hill, s.river, s.pour); this.n1.set(s.tree, s.grove, Math.max(s.wood, s.grove * 0.02), s.feast); this.n2.set(s.bloom, s.light, s.wood_, 1 - 0.62 * s.tree);
    this.lamps.forEach((w, i) => { const k = w.kind === 0 ? 0.55 * s.tree + 0.16 * Math.min(1, this.used / 60) : w.kind === 1 ? 0.5 * s.grove : 0.42 * Math.max(0, Math.min(1, (s.wood - w.when) / 0.3)); this.pools.set([w.x, w.z + 1.5, 9 * w.s, k * w.bright * (1 + 0.5 * s.feast + 1.3 * s.bloom) * s.light], i * 4); });
    this.air.z = s.spring; this.moonV.set(s.moon, 0, 0, 0); this.mist.set(s.breath, s.steam, 0, 0); this.dotU.value = s.dot; this.label?.show(s.name * Math.max(s.light, this.alone.x)); this.tick();
  }
}
const FORM = { plain: 0, bar: 1, small: 2, corner: 2 } as const;
interface Tree { x: number; y: number; z: number; s: number; mirror: number; when: number; bright: number; kind: number; start: number }
function plane(w: number, h: number, c: V3, _n: number): BufferGeometry {
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([c[0] - w / 2, c[1] - h / 2, c[2], c[0] + w / 2, c[1] - h / 2, c[2], c[0] + w / 2, c[1] + h / 2, c[2], c[0] - w / 2, c[1] + h / 2, c[2]]), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 1; return g;
}
