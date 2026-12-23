/**
 * Things that move through the air by themselves: birds, fireflies, lanterns afloat. One draw call each, all motion on the GPU,
 * nothing to update. Falling things (snow, rain, petals, leaves, sparks) belong to the mood: mood.to({ snowfall: 1 }).
 *
 *   birds(ctx, { from: [-30, 14, -40], to: [30, 18, -46], count: 9, seconds: 40 });
 *   fireflies(ctx, { at: [0, 0.8, 2], size: [8, 1.6, 5], count: 40 });
 *   afloat(ctx, { path: river, count: 24, seconds: 90 });            // paper lanterns going down with the current
 */
import { Box3, BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Sphere, Vector3 } from 'three';
import { CH_ALWAYS, curve, rgb, rng, type Col, type V3 } from '../geo';
import { FX_HIDE } from '../../core/look';
import { fxMaterial, inkMaterial, U } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { REVEAL_GLSL, view } from './shared';

const cards = (n: number, make: (i: number, r: ReturnType<typeof rng>) => readonly number[], seed: number, wide = 0): InstancedBufferGeometry => {
  const g = new InstancedBufferGeometry(), r = rng(seed), a = new Float32Array(n * 4);
  if (wide) { const p: number[] = [], x: number[] = []; for (let i = 0; i <= wide; i++) for (const s of [-1, 1]) p.push((i / wide) * 2 - 1, s, 0); for (let i = 0; i < wide; i++) { const k = i * 2; x.push(k, k + 1, k + 3, k, k + 3, k + 2); } g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(x); }
  else { g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); }
  for (let i = 0; i < n; i++) a.set(make(i, r), i * 4);
  g.setAttribute('iA', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  g.boundingBox = new Box3(new Vector3(-1e3, -1e3, -1e3), new Vector3(1e3, 1e3, 1e3)); g.boundingSphere = new Sphere(new Vector3(), 1e4);
  return g;
};
const put = (m: Mesh): Mesh => { m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; return m; };

export interface BirdsOpts { from: V3; to: V3; count?: number; /** time for one crossing; then they come again */ seconds?: number; /** half wing span in metres */ size?: number; /** how far apart they fly */ spread?: number; seed?: number }
/** A loose wedge of birds, two brush strokes each, flapping and gliding. Ink in every state. */
export function birds(ctx: SceneCtx, o: BirdsOpts): Mesh {
  view(ctx);
  const n = o.count ?? 7, d = o.spread ?? 1.4, s = o.size ?? 0.6;
  const g = cards(n, (i, r) => { const k = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; return [-k * d + r.bell() * d * 0.3, sd * k * d * 0.42 + r.bell() * d * 0.22, r(), s * r.range(0.8, 1.15)]; }, o.seed ?? 3, 10);
  const m = inkMaterial(/* glsl */ `
precision highp float; in vec3 position; in vec4 iA; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime, uViewH; uniform vec4 uFrom, uTo; out vec2 vP; out float vH, vA;
void main() { float t = fract(uTime / uTo.w + uFrom.w), a = abs(position.x); vec3 dir = normalize(uTo.xyz - uFrom.xyz), c = mix(uFrom.xyz, uTo.xyz, t) + dir * iA.x + vec3(0., iA.y + .25 * sin(uTime * .7 + iA.z * 20.), 0.);
  float beat = sin(uTime * (6.5 + iA.z * 1.5) + iA.z * 30.), glide = smoothstep(.1, .5, sin(uTime * .8 + iA.z * 9.)), f = mix(beat * .55 + .12, .22, glide);
  vec4 v = viewMatrix * vec4(c, 1.); float k = uViewH * .5 * projectionMatrix[1][1] / -v.z, w = iA.w * .10 * (1. - a * .85) * (1. - .5 * smoothstep(.12, .0, a)), hw = max(w, .6 / k);
  v.xy += vec2(position.x * iA.w * (1. - .22 * abs(f)), iA.w * f * (pow(a, .8) * 1.1 - .55 * a * a) + position.y * (hw + 1. / k)); vP = vec2(position.x, position.y * (hw + 1. / k) * k); vH = hw * k; vA = min(1., w * k / .5 + .35) * smoothstep(0., .04, t) * smoothstep(1., .96, t); gl_Position = projectionMatrix * v; }`,
  /* glsl */ `precision highp float; in vec2 vP; in float vH, vA; layout(location = 0) out vec4 o; void main() { float a = clamp(vH + .5 - abs(vP.y), 0., 1.) * vA * .95; if (a < .02) discard; o = vec4(0., a, 0., 0.); }`,
  { uTime: U.uTime, uViewH: view.height, uFrom: { value: new Float32Array([...o.from, (o.seed ?? 3) * 0.37]) }, uTo: { value: new Float32Array([...o.to, o.seconds ?? 45]) } });
  ctx.own(m); return ctx.mesh(put(new Mesh(g, m)), 'ink');
}

export interface FirefliesOpts { at: V3; size: V3; count?: number; color?: Col; word?: number; radius?: number; seed?: number }
/** Small lights that wander and blink, each at its own pace. Only seen at night. */
export function fireflies(ctx: SceneCtx, o: FirefliesOpts): Mesh {
  const [w, h, d] = o.size, c = rgb(o.color ?? '#d6f07a');
  const g = cards(o.count ?? 36, (_, r) => [o.at[0] + r.range(-0.5, 0.5) * w, o.at[1] + r.range(-0.5, 0.5) * h, o.at[2] + r.range(-0.5, 0.5) * d, r()], o.seed ?? 5);
  const m = fxMaterial(/* glsl */ `
precision highp float; precision highp int; in vec3 position; in vec4 iA; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec4 uNight, uGlow; uniform vec4 uWho; ${REVEAL_GLSL} out vec2 vP; out float vA, vDep;
void main() { float s = iA.w, t = uTime * (.25 + .2 * s); vec3 c = iA.xyz + vec3(sin(t * 1.3 + s * 40.) + .5 * sin(t * 2.9 + s * 11.), .45 * sin(t * 1.9 + s * 23.), cos(t * 1.1 + s * 31.)) * .8;
  float on = pow(max(0., sin(uTime * (.9 + .5 * s) + s * 60.)), 2.) * uNight.x * reveal(int(uWho.x + .5), c); vec4 v = viewMatrix * vec4(c, 1.); vDep = -v.z - .1; v.xy += position.xy * uWho.y * step(.01, on); vP = position.xy; vA = on; gl_Position = projectionMatrix * v; }`,
  `precision highp float;${FX_HIDE}` + /* glsl */ `in vec2 vP; in float vA, vDep; uniform vec4 uGlow; layout(location = 0) out vec4 o; void main() { float r = length(vP); if (r > 1. || hiddenAt(vDep)) discard; float a = pow(1. - r, 3.) * .55 + smoothstep(.16, .06, r); o = vec4(uGlow.rgb * a * vA, 0.); }`,
  { uTime: U.uTime, uNight: U.uNight, uRev: U.uRev, uRevX: U.uRevX, uGlow: { value: new Float32Array([...c, 1]) }, uWho: { value: new Float32Array([o.word ?? CH_ALWAYS, o.radius ?? 0.28, 0, 0]) }, ...ctx.app.pipe.fxUniforms });
  ctx.own(m); return ctx.mesh(put(new Mesh(g, m)), 'fx');
}

export interface AfloatOpts { /** the way they go, first to last; y = surface of the water (or of the air) */ path: readonly V3[]; count?: number; /** time from end to end */ seconds?: number; /** how far they stray to the sides, metres */ width?: number; /** half height of a lantern in metres */ size?: number; color?: Col; word?: number; /** rise in the air like sky lanterns: metres over the whole way */ rise?: number; seed?: number;
  /** Small boats instead, each with somebody in it and a lamp at the bow. Lanterns alone on black water are the farewell to the dead (灯籠流し): on water use boats. `size` is then a sixth of a boat. */ boats?: boolean }
const KNOTS = 16;
/** A flat boat from the side, bow to the right: hull, somebody in a straw hat, a lamp on a pole, its road on the water. Water line at y = -1. */
const BOAT = /* glsl */ `
#define IN(d) smoothstep(e, -e, d)
vec4 boat(vec2 p) {
  float e = max(fwidth(p.y), .02) * .8, s = p.x / 3.3, q = abs(s), top = -.60 + .46 * s * s + .24 * s * s * s, keel = -1.05 + .60 * q * q * q * q, d = max(max(p.y - top, keel - p.y), max(q - 1., -1.02 - p.y));
  vec2 l = p - vec2(2.72, 1.02), h = p - vec2(-.80, .0); float warm = exp(-length(l) * .42) * uNight.x;
  vec3 c = vec3(0.); float a = 0., k;
  k = IN(length(h * vec2(1.05, .72)) - .50) * IN(-.7 - p.y); c = mix(c, mix(vec3(.15, .17, .32), vec3(.80, .42, .26), warm), k); a = max(a, k);           // whoever it is
  k = IN(length(p - vec2(-.72, .66)) - .27); c = mix(c, mix(vec3(.42, .40, .46), vec3(1., .80, .58), warm), k); a = max(a, k);
  k = IN(max(abs(p.x + .74) - (1.20 - p.y) * 1.30, max(.78 - p.y, p.y - 1.16))); c = mix(c, mix(vec3(.30, .28, .34), vec3(.95, .74, .42), warm), k); a = max(a, k);
  k = IN(abs(p.x - 2.40 - .10 * p.y) - .06) * IN(max(-.5 - p.y, p.y - 1.62)); c = mix(c, vec3(.10, .08, .12), k); a = max(a, k);                          // pole
  k = IN(d); c = mix(c, mix(vec3(.17, .13, .20), vec3(.55, .32, .20), warm * smoothstep(-1., -.3, p.y)) * mix(.45, 1., smoothstep(.02, .14, -d)), k); a = max(a, k);
  k = IN(max(abs(l.x) - .36 + .10 * l.y * l.y, abs(l.y) - .46)); vec3 paper = mix(vec3(1., .92, .72), uGlow.rgb, .30 + .30 * smoothstep(-.5, .5, l.y)); paper *= 1. - .55 * smoothstep(.36, .44, abs(l.y)); c = mix(c, paper, k); a = max(a, k);
  float r = length(l) / 2.2, halo = max(0., 1. - r); halo = halo * halo * halo * .62 * uNight.x;
  float road = smoothstep(.62, .0, abs(l.x + .16 * sin(p.y * 7.))) * smoothstep(-4.4, -1.1, p.y) * step(p.y, -1.02) * (.38 + .36 * sin(p.y * 11.)) * uNight.x;
  float under = smoothstep(-2.0, -1.05, p.y) * step(p.y, -1.02) * smoothstep(1., .82, abs(s + .03 * sin(p.y * 13.))) * .42; c = mix(c, vec3(.03, .04, .11), under * (1. - a)); a = max(a, under);
  return vec4(c * a + uGlow.rgb * (halo * (1. - .6 * a) + max(road, 0.)), a);
}`;
/** Paper lanterns carried along a path, bobbing, with their light and its reflection. For rivers at night, or for the sky. */
export function afloat(ctx: SceneCtx, o: AfloatOpts): Mesh {
  const C = curve(o.path, KNOTS - 1), pts = new Float32Array(KNOTS * 4), c = rgb(o.color ?? '#ffb866');
  C.forEach((p, i) => pts.set([p[0], p[1], p[2], 0], i * 4));
  const g = cards(o.count ?? 18, (i, r) => [(i + r()) / (o.count ?? 18), r.bell() * (o.width ?? 1.2), r(), r.range(0.8, 1.2)], o.seed ?? 8);
  const m = fxMaterial(/* glsl */ `
precision highp float; precision highp int; in vec3 position; in vec4 iA; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec4 uNight, uWho, uGo, uPath[${KNOTS}]; ${REVEAL_GLSL} out vec2 vP; out float vA, vDep, vS;
void main() { float t = fract(iA.x + uTime / uGo.x), f = t * ${KNOTS - 1}.; int i = int(min(floor(f), ${KNOTS - 2}.)); vec3 a = uPath[i].xyz, b = uPath[i + 1].xyz, c = mix(a, b, f - float(i)), e = normalize(b - a);
  c += vec3(-e.z, 0., e.x) * (iA.y + .25 * sin(uTime * .3 + iA.z * 30.)); c.y += uGo.y * (.9 + .10 * sin(uTime * 1.3 + iA.z * 40.)) + uGo.z * t * (.6 + .8 * iA.z);
  vA = smoothstep(0., .05, t) * smoothstep(1., .94, t) * reveal(int(uWho.x + .5), c) * (.90 + .10 * sin(uTime * 6. + iA.z * 50.)); vS = uGo.y * iA.w; vec4 v = viewMatrix * vec4(c, 1.); vDep = -v.z - .35; vP = position.xy * 5.; v.xy += position.xy * 5. * vS;
  if (uGo.w > .5) { float q = .035 * sin(uTime * .8 + iA.z * 30.); vP += q * vec2(-vP.y, vP.x); vP.x *= sign((viewMatrix * vec4(e, 0.)).x + 1e-4); } gl_Position = projectionMatrix * v; }`,
  `precision highp float;${FX_HIDE}` + /* glsl */ `in vec2 vP; in float vA, vDep, vS; uniform vec4 uGlow, uNight, uGo; layout(location = 0) out vec4 o;
${BOAT}
void main() { if (hiddenAt(vDep)) discard; vec2 p = vP; if (uGo.w > .5) { o = boat(p) * vA; if (o.a + o.r < .006) discard; return; } float body = step(abs(p.x), .72 - .06 * p.y) * step(abs(p.y), 1.), rib = smoothstep(.10, .04, abs(abs(p.x) - .66 + .06 * p.y)) + smoothstep(.10, .04, abs(abs(p.y) - .94)) + smoothstep(.06, .02, abs(p.y - .05)) * .5;
  vec3 paper = mix(vec3(1.0, .90, .68), uGlow.rgb, .35 + .4 * smoothstep(-1., 1.2, p.y)) * mix(.95, 1.15, uNight.x); paper = mix(paper, vec3(.22, .12, .08), clamp(rib, 0., 1.) * .8);
  float r = length(p * vec2(1., .9)) / 5., halo = max(0., 1. - r); halo = halo * halo * halo * .55 * uNight.x; float refl = (1. - step(.01, uGo.z)) * smoothstep(.55, .0, abs(p.x + .12 * sin(p.y * 7.))) * smoothstep(-4.6, -1.1, p.y) * step(p.y, -1.02) * (.35 + .35 * sin(p.y * 11.)) * uNight.x;
  float a = body * vA; o = vec4((paper * body + uGlow.rgb * (halo + max(refl, 0.)) * (1. - body)) * vA, a); if (a < .01 && halo + refl < .004) discard; }`,
  { uTime: U.uTime, uNight: U.uNight, uRev: U.uRev, uRevX: U.uRevX, uGlow: { value: new Float32Array([...c, 1]) }, uWho: { value: new Float32Array([o.word ?? CH_ALWAYS, 0, 0, 0]) }, uGo: { value: new Float32Array([o.seconds ?? 90, o.size ?? 0.16, o.rise ?? 0, o.boats ? 1 : 0]) }, uPath: { value: pts }, ...ctx.app.pipe.fxUniforms });
  ctx.own(m); return ctx.mesh(put(new Mesh(g, m)), 'fx');
}
