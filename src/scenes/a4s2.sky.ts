/**
 * IV-2, the sky, painted on the sheet behind everything: a night of stars over a sea of cloud, three countries asleep below, and one morning that is wiped
 * upwards in three pulls. Coordinates are those of the picture: p.x 0..1.78 from the left, p.y 0..1 from the bottom.
 * And the two lights as things: the moon, a ball you can put on a hill, and the sun, a disc far away.
 */
import { BufferAttribute, BufferGeometry, GLSL3, Mesh, NoBlending, RawShaderMaterial, Sphere, Vector3, Vector4, type IUniform } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { CameraRig } from '../core/camera';
import { lampMaterial, L } from './a4s2.light';

export const SKY = {
  /** x: morning 0..3 (one for each pull), y: 0 = plateau, 1 = summit (the clouds lie deeper), z: how dark it is because the moon hides, w: height of the horizon */
  uHour: { value: new Vector4(0, 0, 0, 0.6) },
  /** the sun on the sheet: x, y, radius, on */
  uSunP: { value: new Vector4(0.9, 0.3, 0.06, 0) },
  /** the three countries wake up: forest, river, lanterns; w: the whole sky is one red disc */
  uTri: { value: new Vector4(0, 0, 0, 0) },
} satisfies Record<string, IUniform>;

const VERT = GLOBALS + /* glsl */ `in vec3 position; out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, .99999, 1.); }`;
const FRAG = GLOBALS + `uniform vec4 uRev[64]; uniform vec4 uRevX[32];` + PIGMENT + /* glsl */ `
in vec2 vUv; uniform vec4 uHour; uniform vec4 uSunP; uniform vec4 uTri; uniform vec4 uPan; uniform float uAspect; uniform vec4 uMoon;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 nz, n2, pp;
float crest(float x, float y0, float f, float s) { float n = texture(uNoise, vec2(x * .31 + s, s * .71)).r - .5, a = abs(sin(x * f + n * 5. + s * 9.)), b = abs(sin(x * f * 2.3 + n * 7. + s * 4.)); return y0 + a * .015 + b * .006 + n * .085; }
void put(inout vec4 S, vec3 c, float t, float k) { S = mix(S, vec4(c, t), k); }
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y), a = p + uPan.xy * .10; float hz = uHour.w, day = clamp(uHour.x, 0., 1.), px = 1. / 900.;
  nz = texture(uNoise, a * vec2(.45, .9) + .13); n2 = texture(uNoise, a * vec2(.23, 1.3) + vec2(uTime * .0016, .4)); pp = texture(uPaperT, a * vec2(.55, 1.6));
  float Y = (p.y - hz) / (1. - hz), n = nz.r - .5; vec4 S;
  // night: indigo, hand-wiped, paler where the moonlight lies on the clouds
  vec3 night = mix(vec3(.38, .50, .74), vec3(.17, .25, .50), smoothstep(-.05, .42, Y + n * .22)); night = mix(night, vec3(.055, .085, .235), smoothstep(.30, 1.05, Y + n * .30)); night *= 1. - .42 * uHour.z;
  float river = exp(-pow((a.x * .55 + a.y * .9 - 1.42 + (n2.r - .5) * .25) / .13, 2.)); night += vec3(.10, .11, .15) * river * smoothstep(.15, .7, Y) * (.5 + nz.g) * (1. + uHour.z);
  // stars, two sizes, drawn as dots of the bare sheet
  for (int i = 0; i < 2; i++) { float k = i == 0 ? 58. : 27.; vec2 q = a * k, c = floor(q), f = fract(q) - .5; float r = h1(c + float(i) * 17.), r2 = h1(c + 31.), r3 = h1(c + 57.); vec2 o = (vec2(r2, r3) - .5) * .7; float d = length(f - o), sz = (i == 0 ? .055 : .042) * (.6 + r2); night += step(i == 0 ? .84 - .16 * river : .90, r) * smoothstep(.04, .30, Y) * smoothstep(sz * 1.6, sz * .5, d) * vec3(1., .98, .86) * (.55 + .30 * sin(uTime * (.8 + r2 * 2.) + r * 60.)) * (1. + .7 * uHour.z); }
  // morning in three pulls: salmon, gold, pale blue. Each pull has a torn upper edge like a wiped block.
  vec3 C = night; float edge = (pp.a - .5) * .16 + n * .10;
  for (int i = 0; i < 3; i++) { float k = clamp(uHour.x - float(i), 0., 1.), top = mix(-.25, i == 0 ? .50 : i == 1 ? .86 : 1.5, k * k * (3. - 2. * k)), w = smoothstep(top + .05, top - .16, Y + edge); vec3 c = i == 0 ? mix(vec3(1., .80, .62), vec3(.93, .50, .44), smoothstep(-.05, .40, Y + n * .2)) : i == 1 ? mix(vec3(1., .86, .56), vec3(.97, .66, .46), smoothstep(.0, .62, Y + n * .2)) : mix(mix(vec3(1., .90, .66), vec3(.98, .78, .62), smoothstep(.0, .30, Y)), vec3(.56, .73, .89), smoothstep(.24, .95, Y + n * .25)); C = mix(C, c, w * step(.001, k)); }
  S = vec4(C, smoothstep(.75, 1.2, Y + n * .4) * .10);
  // one enormous disc
  if (uTri.w > 0.) { float d = length(p - vec2(uAspect * .5, .47)) + (nz.g - .5) * .012, R = .44 * uTri.w; put(S, mix(vec3(.93, .30, .14), vec3(.80, .16, .09), smoothstep(.35, -.4, p.y - .47)), .04, smoothstep(R + .003, R - .003, d)); }
  // the sun
  if (uSunP.w > 0.) { vec2 s = p - uSunP.xy; float w = (nz.g - .5) * .03, d = length(s) / uSunP.z; S.rgb = mix(S.rgb, vec3(1., .82, .50), .75 * uSunP.w * exp(-max(d - 1., 0.) * .95)); float o = smoothstep(1.006, .990, d + w) * step(.001, uSunP.w); S.rgb = mix(S.rgb, mix(vec3(.90, .27, .12), vec3(.98, .52, .20), smoothstep(-.9, .7, s.y / uSunP.z + (nz.r - .5) * .8)), o); S.a = mix(S.a, .02, o); }
  float dk = 1. - day;
  // far peaks standing in the cloud
  for (int i = 0; i < 5; i++) {
    float f = float(i); vec2 t = i == 0 ? vec2(.16, .150) : i == 1 ? vec2(1.62, .175) : i == 2 ? vec2(.52, .075) : i == 3 ? vec2(1.20, .085) : vec2(.86, .055); t.y = hz + t.y * mix(1., .70, uHour.y); float w = i < 2 ? .42 : .30, s = f * 3.7 + 1., m = texture(uNoise, vec2(a.x * 1.1 + s, s * .37)).r - .5, dx = p.x - t.x, down = abs(dx) / w, h = t.y - (pow(down, .86) * .30 + down * down * .10) - abs(m) * .03 * smoothstep(0., .35, down), in_ = smoothstep(0., .0024, h - p.y); if (in_ <= 0.) continue;
    float rib = smoothstep(-.004, .004, dx + (texture(uNoise, vec2(p.y * 1.5 + s, .3 + s)).r - .5) * .09 + (t.y - p.y) * .12), cap = smoothstep(.012, -.004, (t.y - p.y) - .055 * (.6 + 1.3 * nz.g)), fade = smoothstep(hz - .03, hz + .05, p.y);
    vec3 c = mix(mix(vec3(.30, .41, .66), vec3(.62, .55, .72), day), mix(vec3(.15, .22, .44), vec3(.40, .40, .64), day), rib); c = mix(c, mix(mix(vec3(.62, .72, .90), vec3(1., .86, .80), day), mix(vec3(.30, .40, .64), vec3(.70, .66, .82), day), rib), cap); c = mix(mix(vec3(.30, .41, .65), vec3(.98, .80, .72), day), c, .30 + .70 * fade) * (1. - .30 * uHour.z * dk);
    put(S, c, (.05 + .18 * rib) * fade, in_); S.a += smoothstep(.0045, .001, abs(h - p.y - .0012)) * .42 * fade;
  }
  // the sea of cloud: scalloped crests, each row paler and nearer
  for (int i = 0; i < 6; i++) {
    float f = float(i), step_ = mix(.034, .052, uHour.y), y0 = hz - .012 - f * step_ * (1. + f * .13), h = crest(a.x * (1. - f * .05) + uTime * .0013 * (1. + f), y0, 17. - f * 2.1, f * 2.7 + .4), d = h - p.y, in_ = smoothstep(0., .0024, d); if (in_ <= 0.) continue;
    float lit = exp(-max(d, 0.) * 26.), g = clamp(d * 9. + (nz.g - .5) * .5, 0., 1.);
    vec3 top = mix(vec3(.66, .76, .93), vec3(1., .90, .80), day), low = mix(vec3(.22, .31, .56), vec3(.93, .69, .70), day); if (day > 0.) { float w = exp(-abs(p.x - uSunP.x) * 1.7); top = mix(top, vec3(1., .86, .56), w * day * .8); low = mix(low, vec3(.98, .66, .44), w * day * .6); }
    vec3 c = mix(low, top, lit * (.45 + .55 * nz.r) + .10 * (1. - g)) * (1. - .34 * uHour.z * dk);
    put(S, c, .02 + .05 * g, in_); S.a += smoothstep(.0042, .0008, abs(d - .001)) * (.32 + .20 * n2.g);
  }
  vec4 rv = uRev[0]; float st = uRevX[0].x; vec3 far = uEye + uFwd * (uLook + 22.);
  vec3 col = mix(vec3(1.), S.rgb, abs(st));
  if (uNight.x > 0.) col += max(vec3(0.), vec3(0.));
  oA = vec4(col, S.a * mix(1., .55, day)); oB = vec4(24. / 380., 0., floodAt(far, rv, st), 0.);
}`;

export function buildSky(ctx: SceneCtx): Mesh {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2]), 1)); g.boundingSphere = new Sphere(new Vector3(0, 0, -1e5), 1);
  const m = ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...SKY, uMoon: L.uMoon }, blending: NoBlending, depthTest: true, depthWrite: true }));
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; ctx.mesh(mesh, 'world');
  return mesh;
}
/** Where the horizon lies on the sheet for this camera: not where geometry puts it (it would be above the picture) but where a printmaker would. */
export const horizonOf = (cam: CameraRig): number => { const f = cam.fwd, pitch = Math.asin(Math.max(-1, Math.min(1, -f.y))), t = Math.tan((cam.cam.fov * Math.PI) / 360); return 0.5 + 0.17 * (Math.tan(pitch) / t / 2) + 0.02; };

// ───────────────────────────────────────── the moon as a thing

/** A ball of radius 1 with the hare in it, always the colour of its own light. */
export function moonMesh(ctx: SceneCtx): Mesh {
  const g = ctx.geo(77); g.sphere(1, { seg: 34, color: '#fff4d6', kind: 'emissive', word: 0, line: 'normal' });
  const geo = g.bake(), n = geo.getAttribute('position').count; geo.setAttribute('aT', new BufferAttribute(new Float32Array(n * 4), 4));
  const mat = lampMaterial({
    uniforms: { uMoonK: MOONK }, fhead: /* glsl */ `uniform vec4 uMoonK;
float sm(float a, float b) { float h = clamp(.5 + .5 * (b - a) / .22, 0., 1.); return mix(b, a, h) - .22 * h * (1. - h); }
float blob(vec2 p, vec2 c, vec2 r, float a) { p -= c; p = vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)) / r; return length(p) - 1.; }`,
    frag: /* glsl */ `
    { vec3 V = normalize(uEye - W), R = normalize(cross(vec3(0., 1., 0.), V)), T = cross(V, R); vec2 q = vec2(dot(N, R), dot(N, T)); float w = (nf.g - .5) * .16 + (nz.r - .5) * .10;
      float d = 1. , e; // the hare with its mallet, as everybody here sees it
      e = blob(q, vec2(.36, .30), vec2(.17, .15), .3); d = sm(blob(q, vec2(.16, -.02), vec2(.25, .30), .35), e); d = sm(d, blob(q, vec2(.24, .58), vec2(.055, .22), .22)); d = sm(d, blob(q, vec2(.46, .56), vec2(.055, .22), -.28)); d = sm(d, blob(q, vec2(.02, -.34), vec2(.22, .13), .1)); d = min(d, blob(q, vec2(-.38, -.20), vec2(.17, .20), 0.)); d = min(d, blob(q, vec2(-.30, .22), vec2(.045, .26), -.75));
      float hare = smoothstep(.06, -.20, d + w), rim = smoothstep(.62, 1., length(q)); vec3 c = mix(vec3(1., .985, .915), vec3(.90, .845, .70), hare * .62); c = mix(c, vec3(.97, .90, .74), rim * .45) * (.96 + .08 * nf.r);
      c = mix(c, vec3(.55, .62, .78), uMoonK.y); c = mix(c, vec3(.93, .95, .98), uBeam.y * .8);
      float iz = 24. / dep; oA = vec4(c, .03 + .16 * hare * (1. - uMoonK.y)); oB = vec4(iz, vAux.x, flood, floor(sat(.62 * .5) * 31. + .5) + .3); return; }`,
  });
  const m = ctx.prop(geo, { shadow: false, material: ctx.own(mat) }); m.frustumCulled = false;
  return m;
}
/** y: how far it has gone behind a cloud */
export const MOONK = { value: new Vector4(0, 0, 0, 0) };

const HALO_V = /* glsl */ `precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uMoon; uniform vec4 uHaloK; out vec2 vP; out float vD;
void main() { vP = position.xy; vec4 v = viewMatrix * vec4(uMoon.xyz, 1.); vD = -v.z + uMoon.w * .2; v.xy += position.xy * uMoon.w * uHaloK.y; gl_Position = projectionMatrix * v; }`;
const HALO_F = /* glsl */ `precision highp float; in vec2 vP; in float vD; uniform vec4 uHaloK; uniform sampler2D tB; uniform vec2 uUse; uniform vec2 uOut; uniform sampler2D uNoise; uniform float uTime; layout(location = 0) out vec4 o;
void main() { float r = length(vP) * uHaloK.y; if (r > uHaloK.y) discard; float n = texture(uNoise, vP * .21 + .3).r - .5, d = max(r - 1., 0.), a = exp(-d * 1.15) * .42 + exp(-d * 3.6) * .34 + .05 * smoothstep(.10, .0, abs(d - 1.55 + n * .4)); a *= smoothstep(uHaloK.y, uHaloK.y * .55, r) * (r < 1. ? .16 : 1.);
  float near = step(texture(tB, gl_FragCoord.xy / uOut * uUse).x * .996, 24. / vD); a *= mix(.42, 1., near); o = vec4(vec3(1., .93, .74) * a * uHaloK.x, 0.); }`;
export const HALO = { value: new Vector4(1, 6, 0, 0) };
/** Its light in the air: soft, wide, a faint ring as before snow. Things in front of it only dim it. */
export function moonHalo(ctx: SceneCtx): Mesh {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
  const m = new Mesh(g, ctx.own(fxMaterial(HALO_V, HALO_F, { uMoon: L.uMoon, uHaloK: HALO, uNoise: U.uNoise, uTime: U.uTime, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; m.renderOrder = -1;
  return ctx.mesh(m, 'fx');
}
