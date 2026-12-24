/**
 * III-D: the night. The deepest and clearest one of the climb: no moon, but the winter stars, Orion among them, each star where it belongs. Until the
 * searchlight cuts the white open there is only paper; then the night runs out of its beam like ink. The front is laid out on a wall just behind the
 * station, so that it goes over snow, mountains and sky as one stain. What lies far away wears `far`; it takes its colour from the same front.
 */
import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Vector4 } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { U, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { perStage } from '../kit/shine';

/** Where the front is laid out. */ const WALL = '-13.';
const VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv; out vec3 vRay; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vUv = position.xy * .5 + .5; vRay = transpose(mat3(viewMatrix)) * vec3((position.xy + vec2(projectionMatrix[2][0], projectionMatrix[2][1])) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.); gl_Position = vec4(position.xy, .99999, 1.); }`;
/** Orion as he stands in the south on Christmas Eve, a little before midnight: degrees from the middle of his belt, size, how red. */
const STARS: readonly (readonly [x: number, y: number, size: number, red: number])[] = [
  [-4.8, 8.6, 1.25, 1], [2.7, 7.5, 1.0, 0], [-1.2, -0.75, 0.95, 0], [0, 0, 1.0, 0], [1.05, 0.9, 0.9, 0], [-2.9, -8.5, 0.9, 0], [5.4, -7.0, 1.35, 0], [0.2, 11.0, 0.55, 0], [0.15, -3.3, 0.45, 0.4], [0.25, -4.3, 0.6, 0.5], [0.2, -5.2, 0.4, 0],
  [-16.5, -15.5, 1.9, 0], /* Sirius */ [14.4, 17.6, 1.1, 0.8], /* Aldebaran */ [-29, 5.5, 1.1, 0], /* Procyon */
];
const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec2 vUv; in vec3 vRay; uniform vec4 uPan; uniform float uAspect; uniform float uPx; uniform vec4 uOri; uniform vec4 uDawn; uniform vec4 uRev[64]; uniform vec4 uRevX[32];
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float glint(vec2 d, float size) { float r = length(d); vec2 e = abs(d); return max(smoothstep(size, size * .35, r), max(smoothstep(size * 4.6, 0., e.x + e.y * 7.), smoothstep(size * 4.6, 0., e.y + e.x * 7.))); }
void main() {
  vec3 R = normalize(vRay), B3 = uEye + R * ((-140. - uEye.z) / R.z), F = uEye + R * ((${WALL} - uEye.z) / R.z);
  vec2 s = vec2(vUv.x * uAspect, vUv.y) + uPan.xy * .12, B = B3.xy; float one = fwidth(B.y) * uPx, y = vUv.y;
  vec4 nz = texture(uNoise, s * vec2(.45, .9) + .13), n2 = texture(uNoise, B * .016 + .4), n3 = texture(uNoise, B * .043 + .1);
  float up = smoothstep(uDawn.x, uDawn.x + uDawn.y, B.y + (nz.r - .5) * 5.);
  vec3 C = mix(vec3(.235, .355, .520), vec3(.085, .135, .300), smoothstep(0., .55, up)); C = mix(C, vec3(.040, .066, .170), smoothstep(.35, 1., up)); float glow = exp(-pow((B.x - uDawn.w) / 60., 2.)); C = mix(C, vec3(.46, .33, .50), uDawn.z * smoothstep(.50, .0, up) * (.35 + .65 * glow)); C = mix(C, vec3(.90, .56, .46), uDawn.z * smoothstep(.20, 0., up) * glow * .85); C = mix(C, vec3(1., .82, .58), uDawn.z * smoothstep(.07, 0., up) * glow * .8);
  C *= .92 + .18 * nz.g;
  // the river of stars, steep, left of Orion
  vec2 O = (B - uOri.xy) / uOri.z, u = normalize(vec2(-.42, 1.)); float across = dot(O - vec2(-14.5, 0.), vec2(u.y, -u.x)), way = exp(-across * across / 60.) * (.35 + 1.1 * n2.r), rift = smoothstep(.10, 0., abs(across + 1.5 + (n2.g - .5) * 9.) * .05) * smoothstep(.35, .7, n3.r); way *= 1. - .7 * rift;
  float clear = smoothstep(.02, .30, up) * uOri.w; C += (vec3(.25, .30, .46) * way + vec3(.15, .10, .16) * way * way * n3.g) * .62 * clear;
  vec3 S = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float f = float(i), cell = i == 0 ? 1.9 : i == 1 ? 4.1 : 11.5; vec2 q = B / cell + f * 17.31, c = floor(q); vec3 h = vec3(h21(c), h21(c + 7.7), h21(c + 31.4)); vec2 d = (q - c - .5 - (h.yz - .5) * .72) * cell / one;
    float keep = step(h.x, i == 0 ? .12 + .55 * way : i == 1 ? .42 : .46), size = i == 0 ? .8 : i == 1 ? 1. + .9 * h.y : 1.7 + 1.3 * h.z, tw = .72 + .28 * sin(uTime * (.7 + 1.9 * h.y) + h.z * 40.), a = smoothstep(size, size * .35, length(d)); if (i == 2) a = max(a, .8 * glint(d, size * tw));
    S += a * keep * mix(1., tw, .8) * (i == 0 ? .62 : .95) * mix(vec3(.86, .92, 1.), vec3(1., .88, .66), step(.72, h.z));
  }
  const vec4 K[${STARS.length}] = vec4[${STARS.length}](${STARS.map((v) => `vec4(${v.map((q) => q.toFixed(2)).join(',')})`).join(', ')});
  for (int i = 0; i < ${STARS.length}; i++) { vec2 d = (O - K[i].xy) * uOri.z / one; float tw = .82 + .18 * sin(uTime * (1.1 + float(i) * .37) + float(i) * 9.), g = glint(d, 3.1 * K[i].z * tw); vec3 c = mix(vec3(.88, .94, 1.), vec3(1., .72, .48), K[i].w); S += c * g * 1.35; C += c * vec3(.16, .17, .20) * exp(-length(d) * .055 / K[i].z) * uOri.w; }
  float fall = fract(uTime / 23. + .3) * 23.; if (fall < 1.) { float id = floor(uTime / 23. + .3); vec2 dir = normalize(vec2(1., -.42 - .3 * h21(vec2(id, 5.)))), from = uOri.xy + vec2(mix(-34., 18., h21(vec2(id, 3.1))), mix(6., 22., h21(vec2(id, 7.7)))) * uOri.z, q = B - from - dir * fall * 34.; float al = -dot(q, dir), ac = abs(dot(q, vec2(-dir.y, dir.x))) / one; S += vec3(1., .97, .88) * step(0., al) * smoothstep(12. * min(fall * 2.5, 1.), 0., al) * smoothstep(1.7, .4, ac) * sin(fall * 3.1416) * 1.5; }
  C += S * clear;
  vec2 rx = uRevX[0].xy; float fl = floodAt(F, uRev[0], rx.x); oA = vec4(carry(C, 0., fl, rx.x), 0.); oB = vec4(24. / 400., 0., fl, 0.);
}`;

export class Sky {
  /** x, y of his belt on the backdrop (z = -140), metres per degree, how many stars there are (0..1). */ readonly orion = new Vector4(-12, -1, 0.42, 1);
  /** height where the sky begins, how far up it darkens, first light of the day 0..1 */ readonly dawn = new Vector4(-14, 30, 0, 0);
  /** Solids beyond the station: ridges, valley, the other viaduct. */ readonly far: RawShaderMaterial; readonly farInst: RawShaderMaterial;
  constructor(ctx: SceneCtx) {
    const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setIndex([0, 1, 2]);
    const back = ctx.mesh(new Mesh(tri, ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U, uOri: { value: this.orion }, uDawn: { value: this.dawn } }, vertexShader: VERT, fragmentShader: FRAG })))); back.frustumCulled = false; back.name = 'backdrop';
    const mk = (inst: boolean): RawShaderMaterial => ctx.own(perStage(worldMaterial({ inst, head: '//#FAR', uniforms: { uDawn: { value: this.dawn } }, frag: `if (kind == 15 && C.r < .2) { // the sea of clouds: dark water, starlight on the backs, later the first of the sun
  float cr = vUv.y + (nz.r - .5) * .16 + (nf.g - .5) * .08, a1 = smoothstep(.20, .62, cr), a2 = smoothstep(.70, .86, cr), a3 = smoothstep(.90, .955, cr), warm = uDawn.z * exp(-pow((W.x - uDawn.w) / 60., 2.)) * smoothstep(-4., -50., W.z); vec3 lo = mix(vec3(.100, .135, .300), vec3(.300, .235, .430), uDawn.z * .9), mi = mix(vec3(.170, .225, .430), vec3(.470, .350, .550), uDawn.z * .9), hi = mix(vec3(.330, .420, .670), mix(vec3(.560, .450, .660), vec3(.960, .620, .520), warm), uDawn.z), top = mix(vec3(.620, .720, .930), mix(vec3(.80, .66, .78), vec3(1., .840, .640), warm), uDawn.z);
  C = mix(lo, mi, a1); C = mix(C, hi, a2 * (.55 + .45 * nz.g)); C = mix(C, top, a3 * .85); C /= max(uAmb * 1.1 + uKey * .5, vec3(.05)); shadeOf = .0; tone = 0.; fog = farAt(dep) * .5; line *= .42; }
  else if (kind == 15) { // clouds by starlight: three washes, each with an edge where it has dried
  float up = vUv.y, high = smoothstep(.72, .80, up + (nf.g - .5) * .16 + (nz.r - .5) * .10), ech = abs(fract(up * 7.) - .5) * 2.; C = mix(vec3(.115, .145, .300), vec3(.215, .265, .470), smoothstep(.34, .42, up + (nz.r - .5) * .34 + (nf.g - .5) * .10)); C = mix(C, vec3(.470, .550, .770), high * (.62 + .38 * nz.g)); C *= 1. - .14 * smoothstep(.80, .97, ech) * smoothstep(.40, .62, up) * smoothstep(.97, .85, up); C = mix(C, C * vec3(.80, .74, .92) + vec3(.16, .07, .05) * up, uDawn.z) * mix(1., .78, uDawn.z); C /= max(uAmb * 1.1 + uKey * .5, vec3(.05)); shadeOf = .0; tone = .04 + .08 * smoothstep(.42, .30, up); fog = farAt(dep) * .7; line *= .9; }
  { vec3 Rf = W - uEye; vec3 Ff = uEye + Rf * ((${WALL} - uEye.z) / Rf.z); if (W.z < ${WALL}) flood = floodAt(Ff, vRev, vRevX.x); fog *= .52; }` }), '//#FAR', '', 'uniform vec4 uDawn;')); this.far = mk(false); this.farInst = mk(true);
  }
  /** Orion for the yard, for the ride, for the clouds, for the top. */
  at(x: number, y: number, size: number, dawn = 0, foot = -14, tall = 30, sun = 0): void { this.orion.set(x, y, size, 1); this.dawn.set(foot, tall, dawn, sun); }
}
