/**
 * III-1: the night. Until ライト there is nothing far away, only paper. Then a beam of light runs into the white, and from its two edges navy
 * bleeds outwards over sky, clouds and rock alike, like ink into wet paper. The beam itself stays paper the longest.
 *
 * The front is drawn in the plane of the picture (paper pixels, 900 high), so that it runs over things near and far as one stain. Everything
 * solid that belongs to the night wears `night.mat` instead of the shared material: on channel 0 it takes its colour from this front; what
 * lies far away is not even drawn before the front has reached it.
 */
import { BufferAttribute, BufferGeometry, Mesh, RawShaderMaterial, GLSL3, Vector3, Vector4 } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { fxMaterial, U, worldMaterial } from '../core/materials';
import { FX_HIDE } from '../core/look';
import type { SceneCtx } from '../core/scene';
import type { V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { P } from './a3s1.plan';

const N = {
  /** lamp on the paper: x, y in paper pixels from the lower left; direction of the beam */ uNt: { value: new Vector4(0, 0, 1, 0) },
  /** x how far the beam has run, y how fast the night runs away from it, z 1 = the beam has filled up, w 0 paper, 1 on its way, 2 night */ uNt2: { value: new Vector4(0, 0.7, 0, 0) },
  /** the hole in the clouds: x, z, how wide it is open 0..1, drift of the clouds in metres */ uGap: { value: new Vector4(-8, -26, 0, 0) },
  /** x the Milky Way 0..1, y the fox made of stars 0..1, z, w where it stands on the backdrop */ uSky: { value: new Vector4(0.3, 0, -10, 2) },
  uMoon: { value: new Vector4(P.moon[0], P.moon[1], P.moon[2], P.moonR) }, /** how high the rabbit is in the air */ uHop: { value: 0 },
};
const FRONT = /* glsl */ `
uniform vec4 uNt; uniform vec4 uNt2;
float nightAt(vec2 px) {
  if (uNt2.w < .5) return -900.; if (uNt2.w > 1.5) return 900.;
  vec2 q = px - uNt.xy; float r = length(q), a = dot(q, uNt.zw), b = abs(q.y * uNt.z - q.x * uNt.w), w = 8. + (a > 0. ? a * .11 : a);
  return min(uNt2.y * (uNt2.x - r) - max(b - max(w, 0.), 0.), (b - w + uNt2.z * (w + 90.)) * 8.);
}`;

/** The backdrop: gradient, stars, the river of stars, the moon with its rabbit. Drawn last, where nothing else is. */
const BACK_VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv; out vec3 vRay; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vUv = position.xy * .5 + .5; vRay = transpose(mat3(viewMatrix)) * vec3((position.xy + vec2(projectionMatrix[2][0], projectionMatrix[2][1])) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.); gl_Position = vec4(position.xy, .99999, 1.); }`; // a hair before the engine's own sky
const BACK_FRAG = GLOBALS + PIGMENT + FRONT + /* glsl */ `
in vec2 vUv; in vec3 vRay; uniform vec4 uPan; uniform float uAspect; uniform float uPx; uniform vec4 uMoon; uniform vec4 uSky; uniform float uHop;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float seg(vec2 p, vec2 a, vec2 b, float k) { vec2 d = b - a, q = p - a; float t = clamp(dot(q, d) / dot(d, d), 0., 1.); return t > k ? 9. : length(q - d * t); }
void main() {
  vec3 R = normalize(vRay), F = uEye + R * ((-95. - uEye.z) / R.z), M = uEye + R * ((uMoon.z - uEye.z) / R.z);
  vec2 s = vec2(vUv.x * uAspect, vUv.y) + uPan.xy * .12, B = F.xy; float one = fwidth(B.y) * uPx, y = vUv.y;       // one = a paper pixel in metres of the backdrop
  vec4 nz = texture(uNoise, s * vec2(.45, .9) + .13), n2 = texture(uNoise, B * .021 + .4), n3 = texture(uNoise, B * .055 + .1);
  vec3 C = airOver(vUv).rgb;
  C = mix(C, vec3(.38, .33, .55), .55 * smoothstep(.70, .40, y + (nz.r - .5) * .16) * (.75 + .5 * nz.g));          // violet where the sky meets the clouds
  C *= .93 + .16 * nz.g;
  float clear = smoothstep(.42, .62, y);
  // the river of stars rises from the left to the right, like everything here
  vec2 u = normalize(vec2(1., .36)); float across = dot(B - vec2(-20., 8.5), vec2(-u.y, u.x)), way = exp(-across * across / 26.) * (.35 + 1.1 * n2.r), rift = smoothstep(.10, .0, abs(across + 1.2 + (n2.g - .5) * 7.) * .06) * smoothstep(.35, .7, n3.r);
  way *= 1. - .75 * rift; C += (vec3(.30, .33, .47) * way + vec3(.16, .10, .16) * way * way * n3.g) * (.16 + .95 * uSky.x) * mix(.6, 1., clear);
  // stars: dust, and bright ones cut with a knife
  vec3 S = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float f = float(i), cell = i == 0 ? 1.45 : i == 1 ? 3.1 : 8.7; vec2 q = B / cell + f * 17.31, c = floor(q); vec3 h = vec3(h21(c), h21(c + 7.7), h21(c + 31.4)); vec2 d = (q - c - .5 - (h.yz - .5) * .72) * cell / one;    // in paper pixels
    float keep = step(h.x, i == 0 ? .10 + .62 * way * uSky.x : i == 1 ? .40 : .52), size = i == 0 ? .8 : i == 1 ? 1. + .9 * h.y : 1.9 + 1.5 * h.z, tw = .72 + .28 * sin(uTime * (.7 + 1.9 * h.y) + h.z * 40.);
    float a = smoothstep(size, size * .35, length(d)); if (i == 2) { vec2 e = abs(d); a = max(a, smoothstep(size * 4.4 * tw, 0., e.x + e.y * 7.) + smoothstep(size * 4.4 * tw, 0., e.y + e.x * 7.)); }
    S += a * keep * mix(1., tw, .8) * (i == 0 ? .65 : 1.) * mix(vec3(.86, .92, 1.), vec3(1., .88, .66), step(.72, h.z));
  }
  // now and then one falls
  float fall = fract(uTime / 19. + .35) * 19.;
  if (fall < 1.) {
    float id = floor(uTime / 19. + .35); vec2 dir = normalize(vec2(-1., -.38 - .3 * h21(vec2(id, 5.)))), from = vec2(mix(-50., 45., h21(vec2(id, 3.1))), mix(17., 34., h21(vec2(id, 7.7)))), q = B - from - dir * fall * 30.; float al = -dot(q, dir), ac = abs(dot(q, vec2(-dir.y, dir.x))) / one;
    S += vec3(1., .97, .88) * step(0., al) * smoothstep(11. * min(fall * 2.5, 1.), 0., al) * smoothstep(1.7, .4, ac) * sin(fall * 3.1416) * 1.5;
  }
  C += S * clear * (.72 + .5 * uSky.x);
  // six of them are a fox. Only when it is really dark
  if (uSky.y > 0.) {
    vec2 q = (B - uSky.zw) / 1.4; one /= 1.4; float g = uSky.y * 7., l = 9.; vec2 V[6] = vec2[6](vec2(-5.2, .3), vec2(-3.3, 3.0), vec2(1.5, 1.3), vec2(6.2, 4.0), vec2(2.5, -2.6), vec2(-2.5, -2.4));
    l = min(l, seg(q, V[0], V[1], g)); l = min(l, seg(q, V[1], V[2], g - 1.)); l = min(l, seg(q, V[2], V[3], g - 2.)); l = min(l, seg(q, V[3], V[4], g - 3.)); l = min(l, seg(q, V[4], V[5], g - 4.)); l = min(l, seg(q, V[5], V[0], g - 5.));
    float a = smoothstep(1.7, .5, l / one) * .75; for (int i = 0; i < 6; i++) { vec2 d = abs(q - V[i]) / one; float r = length(d), on = smoothstep(float(i) - .4, float(i) + .4, g); a = max(a, on * max(smoothstep(4.2, 2., r), smoothstep(15., 0., d.x + d.y * 6.) + smoothstep(15., 0., d.y + d.x * 6.))); C += vec3(.35, .27, .12) * on * exp(-r * .07); }
    C = mix(C, vec3(1., .90, .62), min(a, 1.));
  }
  // the moon: paper left bare, a rabbit in it, light that has crept into the sheet around it
  vec2 m = (M.xy - uMoon.xy) / uMoon.w; float r = length(m) + (nz.g - .5) * .012, px = fwidth(M.y) * uPx / uMoon.w, halo = exp(-max(r - 1., 0.) * 1.15), ring = exp(-pow((r - 2.35) / .16, 2.)) * .5;
  C += (vec3(.42, .46, .58) * halo * (.55 + .6 * nz.r) + vec3(.12, .14, .19) * ring * (.4 + nz.g)) * smoothstep(.98, 1.02, r);
  if (r < 1.1) {
    vec2 w = m + (texture(uNoise, m * .35 + .7).rg - .5) * .10, w0 = w; w.y -= uHop * .11; float e = length((w - vec2(.16, -.14)) / vec2(.33, .27)); e = min(e, length((w - vec2(-.20, .17)) / vec2(.17, .16)));
    vec2 k = mat2(.94, .34, -.34, .94) * (w - vec2(-.10, .47)); e = min(e, length(k / vec2(.065, .20))); k = mat2(.99, -.12, .12, .99) * (w - vec2(-.31, .46)); e = min(e, length(k / vec2(.06, .19))); e = min(e, length((w0 - vec2(-.50, -.32)) / vec2(.15, .19))); e = min(e, length((w0 - vec2(-.02, -.42)) / vec2(.44, .07)));
    float mare = smoothstep(1.12, .82, e) * (.6 + .5 * nz.r); vec3 mc = mix(vec3(1., .982, .925), vec3(.80, .835, .885), mare * .62) * (.95 + .10 * nz.r); mc *= 1. - .16 * smoothstep(.72, 1., r) * smoothstep(-.4, .9, dot(m, vec2(.7, -.7)));
    C = mix(C, mc, 1. - smoothstep(1. - px, 1. + px, r));
  }
  float fl = nightAt(gl_FragCoord.xy / uPx);
  oA = vec4(carry(C, 0., fl, 1.), 0.); oB = vec4(24. / 400., 0., fl, 0.);
}`;

/** What the night does to everything solid that wears `mat`. kind 14 (sky) = the floor of mist under the clouds, with a hole; kind 15 = the clouds. */
const HEAD = '//#NIGHT'; // (a comment like /*NIGHT*/ is taken out of the finished file: the marker was gone there, and so was the sea of clouds)
const VERT = /* glsl */ `vGnd = ch == 0 ? 1. : 0.;
if (ax.z == 15.) { // clouds drift; those over the valley part like the two halves of a stage curtain
  wp.x += uGap.w * (.6 + .4 * sin(wp.z)); vec2 g = wp.xz - uGap.xy; float side = col.a > .5 ? 1. : -1., near = exp(-pow(g.y / 26., 2.)); wp.x += side * uGap.z * near * (17. - 6. * smoothstep(0., 24., abs(g.x))); wp.y += sin(uTime * .23 + wp.z * .7 + ax.w) * .12 - uGap.z * near * .8;
}`;
/** The colour a thing should have in this night; lamps may then warm it as they like. (shine() takes the lamps away again; next to one that leaves the snow blue.) Set shadeOf = 0. */
const LAY = /* glsl */ `
vec3 lay(vec3 w, vec3 N) { if (uNight.x < .02) return w; float m = max(w.r, max(w.g, w.b)); return mix(w, w / (1.30 - .45 * min(m, 1.9)) / max(uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.), vec3(.03)), uNight.x); }`;
const FRAG = /* glsl */ `
float nAt = nightAt(gl_FragCoord.xy / uPx), dry = smoothstep(-11., -17.6, W.x), seen = max(smoothstep(.34, .60, dry * 1.25 - (1. - dry) * .55 * abs(nf.g - .45) * 4. ) * smoothstep(-9., -2.5, W.y) * smoothstep(-13., -9., W.z), smoothstep(-6., 50., nAt)); // the ropes run dry in the white like a brush
if (kind == 14 || kind == 15) seen = smoothstep(-6., 50., nAt); tone *= seen; line *= seen; if (vGnd > .5) flood = nAt;
if (kind == 15) {
  float up = vUv.y, leaf = mix(.5, fract(sin(dot(floor(W.xy * vec2(1.3, 1.5) * 26. / dep), vec2(12.98, 78.2))) * 437.5), smoothstep(30., 52., dep)), /* laid on in leaves, like the clouds of old screens; close by they would look like a fault */ mx = uMoonX + (W.z + 45.) * -.13, road = exp(-pow((W.x - mx) / (6. - W.z * .085), 2.)), high = smoothstep(.74, .80, up + (nf.g - .5) * .16 + (nz.r - .5) * .10);        // three washes with an edge where each has dried: paper cut and laid, not balls of cotton wool
  C = mix(vec3(.150, .172, .325), vec3(.265, .305, .50), smoothstep(.34, .42, up + (nz.r - .5) * .34 + (nf.g - .5) * .10)); C = mix(C, vec3(.60, .655, .83), high * (.62 + .38 * nz.g)); C *= (.94 + .12 * leaf) * mix(vec3(.80, .83, .92), vec3(1.), .35 + .65 * road);
  C += vec3(.40, .355, .27) * road * (.10 + .90 * high) * (.8 + .4 * leaf); float ech = abs(fract(up * 7.) - .5) * 2.; C *= 1. - .16 * smoothstep(.80, .97, ech) * smoothstep(.40, .62, up) * smoothstep(.97, .85, up);
  C = lay(C, N); shadeOf = 0.; tone = (.03 + .10 * smoothstep(.42, .30, up)) * seen; fog = farAt(dep) * .8; line *= .95;
}
if (kind == 13 && vGnd < .5) { // ice: light inside, pale edges, a few cracks. Before it has a name it is almost bare paper
  float fr = pow(1. - abs(dot(N, uFwd)), 1.4), cr = abs(texture(uNoise, W.xy * .62 + W.z * .41).g - .5), wh = smoothstep(.018, .0, cr); C = mix(vec3(.46, .74, .80), vec3(.93, .985, 1.), sat(fr * 1.2 + wh * .8 + (nz.r - .5) * .5));
  C = mix(lay(C * .60, N), shine(C * vec3(.70, .82, .92), N, W), .70); tone = .07 + .16 * smoothstep(.55, .15, fr) * nz.g + .34 * wh; shadeOf = 0.;
}
if (W.y < -21. && kind != 3 && kind != 15 && kind != 14) { // the valley: its own colours, whatever the snow and the moon say
  if (kind == 2) { float run = texture(uNoise, vec2(vUv.x * .055 - uTime * .012, vUv.y * .5)).g, gl = texture(uNoise, W.xz * vec2(.035, .30) + vec2(uTime * .006, 0.)).r * (.55 + .9 * texture(uNoise, W.xz * vec2(.021, .043) + .37).g); C = mix(vec3(.045, .065, .17), vec3(.12, .17, .36), smoothstep(.35, .7, run)) + vec3(.85, .86, .80) * smoothstep(.64, .74, gl) * exp(-pow((W.x + 3.) / 8., 2.)) * .55; } // ink, with the moon on it
  else C = vCol.rgb * (.82 + .36 * nz.r) * (.78 + .22 * N.y);
  C = lay(C, N); shadeOf = 0.; tone = (.04 + .16 * nz.g) * seen; line *= .6;
}
if (kind != 14 && kind != 15 && W.y > -21. && W.y < 2.) { float foot = uSea + 7.5 * smoothstep(-20., -8., W.z), low = 1. - smoothstep(foot, foot + 11., W.y + (nz.r - .5) * 3.); C = mix(C, lay(vec3(.29, .33, .54), N), low * .72); line *= 1. - .5 * low; } // whatever rises out of the clouds stands in their breath
if (kind == 14) {
  vec2 g = (W.xz - uGap.xy) * vec2(1., .55); float hole = uGap.z * 13.5 + (nz.r - .5) * 6. + (nf.g - .5) * 4., d = length(g) - hole; if (d < 0. && uGap.z > .02) discard;
  C = lay(mix(vec3(.17, .195, .36), vec3(.13, .15, .30), nz.r) * (1. + .5 * smoothstep(1.6, .0, d) * step(.02, uGap.z)), N); shadeOf = 0.; tone = .05 * seen; line = 0.;
}`;

export class Night {
  readonly n = N;
  /** For everything solid that stands still and belongs to the night; `inst` for ctx.instances(). */
  readonly mat: RawShaderMaterial; readonly inst: RawShaderMaterial;
  private readonly back: Mesh; private readonly beam: Mesh; private readonly ray = { a: { value: new Vector4(0, 0, 0, 0) }, d: { value: new Vector4(1, 0, 0, 26) } };
  constructor(readonly ctx: SceneCtx) {
    N.uNt2.value.set(0, 0.7, 0, 0); N.uGap.value.set(-8, -26, 0, 0); N.uSky.value.set(0.3, 0, -10, 2);
    const mk = (inst: boolean): RawShaderMaterial => ctx.own(perStage(worldMaterial({ inst, head: HEAD, vert: VERT, frag: FRAG, uniforms: { ...N, uMoonX: { value: P.moon[0] }, uSea: { value: P.sea } } }), '//#NIGHT', 'out float vGnd; uniform vec4 uGap;', 'in float vGnd; uniform vec4 uGap; uniform float uMoonX; uniform float uSea;' + LAY + FRONT));
    this.mat = mk(false); this.inst = mk(true);
    const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setIndex([0, 1, 2]);
    this.back = ctx.mesh(new Mesh(tri, ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U, ...N }, vertexShader: BACK_VERT, fragmentShader: BACK_FRAG })))); this.back.frustumCulled = false; this.back.name = 'backdrop';
    // the beam that stays: a soft wedge of light with the snow that falls through it
    const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.beam = ctx.mesh(new Mesh(q, ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRayA; uniform vec4 uRayD; uniform vec3 uEye; out vec2 vP; out float vDep;
void main() { vec3 p = uRayA.xyz + uRayD.xyz * (position.x * uRayD.w), s = normalize(cross(uRayD.xyz, uEye - uRayA.xyz)); p += s * position.y * (.16 + position.x * uRayD.w * .125); vP = position.xy; vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z - .5; gl_Position = projectionMatrix * e; if (uRayA.w < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
      `precision highp float;${FX_HIDE}` + /* glsl */ `in vec2 vP; in float vDep; uniform vec4 uRayA; uniform vec4 uRayD; uniform float uTime; layout(location = 0) out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  if (hiddenAt(vDep)) discard; float l = vP.x * uRayD.w, e = abs(vP.y), a = smoothstep(1., .55, e) * exp(-l * .115) * smoothstep(1., .75, vP.x) * (.80 + .20 * smoothstep(.9, 0., e)), w = .16 + l * .125; if (a < .003) discard;
  vec2 q = vec2(l, vP.y * w) * 3.4 + vec2(uTime * -.35, uTime * 1.7), c = floor(q), f = fract(q) - .5; float h = h2(c); vec2 k = f - (vec2(h2(c + 3.1), h2(c + 9.7)) - .5) * .6; float s = smoothstep(.17, .05, length(k)) * step(.70, h);
  vec3 C = vec3(1., .90, .66) * a * .50 + vec3(1.) * s * a * .85; C *= uRayA.w; o = vec4(C, a * uRayA.w * .20); }`, { uRayA: this.ray.a, uRayD: this.ray.d, uEye: U.uEye, uTime: U.uTime, ...ctx.app.pipe.fxUniforms }))), 'fx');
    this.beam.frustumCulled = false; this.beam.name = 'beam';
  }
  /** 0 = nothing but paper, 1 = night, without a transition. */
  set(on: boolean): void { N.uNt2.value.set(0, 0.7, on ? 1 : 0, on ? 2 : 0); }
  /** While it spreads: how far the beam has run (paper pixels), how far it has filled up again (0..1). Call when the camera stands still. */
  spread(run: number, fill: number): void { const v = N.uNt2.value; v.x = run; v.z = fill; v.w = 1; }
  /** Where the lamp is and where it shines. */
  aim(from: Vector3, dir: V3): void {
    const c = this.ctx.cam.cam, a = this.pt(from.x, from.y, from.z, c), b = this.pt(from.x + dir[0] * 4, from.y + dir[1] * 4, from.z + dir[2] * 4, c), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; N.uNt.value.set(a[0], a[1], dx / l, dy / l);
  }
  private pt(x: number, y: number, z: number, c: { matrixWorldInverse: { elements: ArrayLike<number> }; projectionMatrix: { elements: ArrayLike<number> } }): [number, number] {
    const m = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14], as = p[5] / p[0];
    return [((p[0] * X + p[8] * Z) / -Z * 0.5 + 0.5) * 900 * as, ((p[5] * Y + p[9] * Z) / -Z * 0.5 + 0.5) * 900];
  }
  /** The headlamp's light in the air. power 0 = off. */
  shine(from: Vector3, dir: V3, power: number, length = 26): void { this.ray.a.value.set(from.x, from.y, from.z, power); this.ray.d.value.set(dir[0], dir[1], dir[2], length); }
  /** The rabbit in the moon jumps, 0..1. */
  hop(k: number): void { N.uHop.value = k; }
  /** 0..1: the clouds over the valley part. */
  gap(k: number): void { N.uGap.value.z = k; }
  drift(m: number): void { N.uGap.value.w = m; }
  /** Dark enough for the river of stars (0..1), and the fox in it (0..1) at a place of the backdrop. */
  stars(way: number, fox: number, x?: number, y?: number): void { const v = N.uSky.value; v.x = way; v.y = fox; if (x !== undefined) v.z = x; if (y !== undefined) v.w = y; }
}
