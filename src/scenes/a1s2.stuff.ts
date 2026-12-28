/** Surfaces that only exist here: raked sand that takes writing in shadow, the bronze of the sky-mirror, flames, water that runs, light from a door. */
import { Vector4, type InstancedMesh, type IUniform, type Mesh, type RawShaderMaterial } from 'three';
import { fxMaterial, U, worldMaterial } from '../core/materials';
import { FX_HIDE } from '../core/look';
import type { SceneCtx } from '../core/scene';
import { circle, fbm2, type V2 } from '../kit/geo';
import { AT, SAND, rim } from './a1s2.data';

const f = (x: number) => x.toFixed(3);

/** x = how blue the shadows are, y = the gold thread between day and night, z = under water, w = something in the middle calls: rings run out from it through the raked sand */
export const sandU = { uSand: { value: new Vector4(1, 0, 0, 0) } };
export const sandMaterial = (): RawShaderMaterial => worldMaterial({
  uniforms: sandU,
  head: 'uniform vec4 uSand; float rake;',
  surface: /* glsl */ `
  { vec2 sq = W.xz - vec2(${f(SAND.x)}, ${f(SAND.z)}); float sr = length(sq * vec2(1., 1.10)), wb = (nz.r - .5) * .22;
    float ring = smoothstep(3.05, 2.95, sr), row = mix(W.z + sin(W.x * .5) * .09 + wb, sr + wb * .3, ring) * 2.9, gr = abs(fract(row) - .5) * 2.;
    rake = smoothstep(.34, .06, gr) - smoothstep(.66, .94, gr); kind = 0; }`,
  frag: /* glsl */ `
  // a fresh, sharp shadow: this is where the pebbles write
  { float s = texture(uShadowS, clamp(vS + (nf.rgb - .5) * vec3(.00028, .00028, 0.), 0., 1.)); if (abs(vD.x - .5) < .5 && abs(vD.y - .5) < .5 && vD.z < 1.) s = min(s, texture(uShadowD, vD)); sh = mix(1., s, uDay2.x); }
  float dark = 1. - sh, up = max(rake, 0.), dn = max(-rake, 0.), hx = halfOf(W), nt_ = max(uNight.x, uDay2.y * smoothstep(-.35, .35, hx));
  { float u_ = fract(uTime * .17), q_ = (length((W.xz - vec2(${f(SAND.x)}, ${f(SAND.z)})) * vec2(1., 1.10)) - u_ * 9.5) / (.35 + .5 * u_); up += uSand.w * (1. - u_) * exp(-q_ * q_) * (.35 + 1.5 * up); }
  tone = .015 + up * .21 * (1. - .5 * dark) + dark * mix(.40, .46, nt_) + (nz.g - .5) * .03; line *= .8;
  C = mix(vCol.rgb * (1. - dn * .03), vCol.rgb * vec3(.95, .88, .72), up * .5);
  C = mix(C, vec3(.50, .49, .86), dark * .72 * uSand.x * (1. - nt_));
  // moonlight turns the sand to silver, its shadows to indigo
  C = mix(C, mix(vec3(1.36, 1.24, 1.10) * (1. - up * .10), vec3(1.10, 1.12, 1.24), dark), nt_ * .92);
  C = mix(C, vec3(.92, .80, 1.02) * (1. - up * .08), uSand.z);
  // where day and night meet: a thread of gold
  { float g_ = uDay2.y * uSand.y; C = mix(C, vec3(1.02, .78, .34) * (.86 + .4 * nf.g), g_ * smoothstep(.085, .05, abs(hx + (nz.r - .5) * .06))); lum = max(lum, g_ * .8 * smoothstep(.085, .05, abs(hx + (nz.r - .5) * .06))); }`,
});

/** One disc of the mirror. x = light in it 0..1, y = which light (1 sun, 2 moon, 3 fire, 4 water, 5 stars), z = a line of light down the middle, w = the ring glints */
export const discU: [{ value: Vector4 }, { value: Vector4 }] = [{ value: new Vector4() }, { value: new Vector4() }];
export const discX: [{ value: number }, { value: number }] = [{ value: 0 }, { value: 0 }];
export const discMaterial = (side: number): RawShaderMaterial => { const i = side < 0 ? 0 : 1; return worldMaterial({
  uniforms: { uDisc_: discU[i] as IUniform, uDiscX: discX[i] },
  head: 'uniform vec4 uDisc_; uniform float uDiscX; float glow_;',
  surface: /* glsl */ `
  { vec2 q = (W.xy - vec2(uDiscX, ${f(AT.mirror[1])})) / 1.7; float r = length(q), a = atan(q.x, q.y) / 6.28318;
    float pat = smoothstep(.40, .66, nz.r * .55 + nf.g * .5), fine = texture(uPaperT, vec2(q.x * .5 + q.y * .13, q.y * .9)).a;
    vec3 br = mix(vec3(.74, .55, .27), vec3(.46, .60, .50), pat * .62); br = mix(br, vec3(.98, .82, .46), smoothstep(.55, .80, fine) * .28);
    float tooth = abs(fract(a * 28.) - .5) * 2., band = smoothstep(.70, .705, r) * smoothstep(.885, .88, r), ray = smoothstep(.02, -.02, tooth - (r - .70) / .18);
    float lines = smoothstep(.012, .004, abs(r - .70)) + smoothstep(.012, .004, abs(r - .888)) + smoothstep(.010, .003, abs(r - .655)) * .8 + band * smoothstep(.10, .02, abs(tooth - (r - .70) / .18)) * .8;
    float knob = 0.; for (int k = 0; k < 8; k++) { float b = (float(k) + .5) * .785398; knob = max(knob, smoothstep(.034, .026, length(q - vec2(sin(b), cos(b)) * .585))); }
    br = mix(br, br * .74, band * (1. - ray)); br = mix(br, vec3(.95, .76, .38), knob * .8);
    vec3 li = uDisc_.y < 1.5 ? mix(vec3(1., .66, .22), vec3(1., .93, .66), smoothstep(-.7, .7, q.y + (nz.g - .5) * .5)) : uDisc_.y < 2.5 ? mix(vec3(.60, .74, .96), vec3(.96, .98, 1.), smoothstep(-.7, .7, q.y + (nz.g - .5) * .5)) : uDisc_.y < 3.5 ? vec3(1., .42, .16) : uDisc_.y < 4.5 ? vec3(.30, .72, .78) : vec3(.66, .74, 1.);
    float inner = smoothstep(.70, .62, r); glow_ = uDisc_.x * (.42 + .58 * inner);
    C = mix(br, li, glow_ * (.62 + .38 * inner)); extra = max(extra, clamp(lines, 0., 1.) * .42); C = mix(C, vec3(1., .98, .88), uDisc_.z * min(1., exp(-abs(q.x) * 26.) * 1.6 + exp(-abs(q.x) * 6.) * .35)); glow_ = max(glow_, uDisc_.z * min(1., exp(-abs(q.x) * 22.) * 1.6));
    float gl = .5 + .5 * sin(uTime * 2.4 - q.y * 6. + q.x * 3.); C = mix(C, vec3(1., .88, .50), uDisc_.w * (smoothstep(.10, .0, abs(r - .40)) * .5 + .12 * inner) * gl); kind = 0; }`,
  frag: /* glsl */ `
  { float n_ = max(uNight.x, uDay2.y * smoothstep(-.35, .35, W.x)); vec3 l_ = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.); C = mix(C, C / max(l_, vec3(.05)), n_ * glow_); tone *= 1. - .85 * glow_; tone += (1. - glow_) * .06; }`,
}); };

/** The loose end of a stroke: on top it is shadow, underneath it is paper, bright in every light. It wants to be seen. */
export const cornerMaterial = (): RawShaderMaterial => worldMaterial({ double: true, frag: /* glsl */ `
  { float nt_ = max(uNight.x, uDay2.y), roll_ = smoothstep(.25, 1., uv.y); if (gl_FrontFacing) { shadeOf = .06 + .34 * roll_ * roll_; tone = .03 + .12 * roll_; C = vCol.rgb * mix(vec3(1.), vec3(1.9, 1.62, 1.30), nt_); } else { shadeOf = .15; tone = .30; C = mix(vec3(.50, .49, .86), vec3(1.10, 1.12, 1.24) * .62, nt_); } }` });

/** The light behind the door: the same by day and by night, whitest in the middle. */
export const lightMaterial = (): RawShaderMaterial => worldMaterial({ frag: /* glsl */ `
  { float n_ = max(uNight.x, uDay2.y * smoothstep(-.35, .35, W.x)), r_ = length((W.xy - vec2(0., 3.4)) * vec2(.52, .34)); vec3 l_ = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.);
    C = mix(vec3(1., .985, .92), vec3(1., .87, .56), smoothstep(.15, 1.05, r_ + (nz.r - .5) * .3)); vec3 k_ = mix(vec3(1.), mix(l_, vec3(.34, .45, .64), uDay2.y), n_); C = C / max(k_, vec3(.05)); lum = 0.; shadeOf = 0.; tone = .02; line = 0.; }` });

/** Flames that lick instead of leaning in the wind: a heart of gold, vermilion tips, the same by day and by night. */
export const flameMaterial = (): RawShaderMaterial => worldMaterial({
  vert: 'float h_ = max(position.y, 0.); wp.x += sin(uTime * 7.1 - h_ * 4.2 + position.x * 9.) * .11 * h_; wp.z += sin(uTime * 5.3 - h_ * 3.1) * .05 * h_; wp.y += sin(uTime * 9.7 + position.x * 13.) * .06 * h_;',
  frag: /* glsl */ `
  { float nt_ = mix(uNight.x, smoothstep(-.35, .35, halfOf(W)), uDay2.y), hot = uv.y * 1.08 - (vCol.g - .48) * .95 + (1. - abs(dot(N, uFwd))) * .26 + (nf.g - .5) * .34 + sin(uTime * 7. - uv.y * 5. + vCol.g * 20.) * .05;
    vec3 T = mix(vec3(1., .87, .42), vec3(1., .62, .15), smoothstep(.02, .34, hot)); T = mix(T, vec3(.94, .33, .08), smoothstep(.32, .66, hot)); T = mix(T, vec3(.80, .14, .06), smoothstep(.66, 1.05, hot));
    // whatever light falls on it is taken out again: it shines by itself
    vec3 k_ = mix(uKey, vec3(.34, .45, .64), nt_ * uDay2.y) * (1. + .55 * nt_ * max(-dot(N, uFwd), 0.)) + lanterns(W, N) * nt_;
    C = T * mix(1., 1.45, nt_) / max(k_, vec3(.05)); lum = 0.; shadeOf = 0.; tone = .02 + .16 * smoothstep(.3, 1., hot); }`,
});

/** Water that jumps out of the cup: beads run up in the middle and down on both sides, and it is as white as water is in an ink drawing. */
export const springMaterial = (): RawShaderMaterial => worldMaterial({
  vert: 'wp += n * sin(uv.x * 19. - uTime * 9.) * .02; wp.x += sin(uTime * 5.3 + position.y * 5.) * .014 * max(position.y, 0.); wp.y += sin(uTime * 6.7 + abs(position.x) * 6.) * .04 * max(position.y, 0.);',
  frag: '{ float s_ = .5 + .5 * sin(uv.x * 19. - uTime * 9. + 1.9); C = C * (1.16 - .26 * s_) + .05; shadeOf = 0.; tone = .015 + .15 * s_ * s_; }',
});

/**
 * One leaf after the other lets go of the golden tree, swings down, lies there for a while and is gone. Everything happens in here:
 * nothing to compute, nothing to send. x, y, z of `box` = where they start, w = how wide the crown is.
 */
export const fallingMaterial = (x: number, y: number, z: number, wide: number): RawShaderMaterial => worldMaterial({
  inst: true, double: true,
  vert: /* glsl */ `
  { float i_ = float(gl_InstanceID), q_ = uTime * (.052 + .010 * fract(i_ * .37)) + i_ * .391, k_ = floor(q_), t_ = fract(q_), a_ = fract(sin(k_ * 12.99 + i_ * 7.13) * 437.7), b_ = fract(sin(k_ * 4.17 + i_ * 3.31) * 173.3);
    float f_ = clamp(t_ / .74, 0., 1.), down = f_ * (1.12 - .12 * f_), w_ = f_ * (17. + 5. * b_) + a_ * 6.3, sway = sin(w_) * (1. - f_ * f_), y0 = ${f(y)} + b_ * 3.4;
    vec3 at_ = vec3(${f(x)} + ${f(wide)} * a_ + sway * .62 - f_ * 1.3, mix(y0, .07, down) + abs(cos(w_)) * .10 * (1. - f_), ${f(z)} + .9 * b_ + cos(w_ * .7) * .25);
    float r_ = sway * 1.05, l_ = 1. - smoothstep(.93, 1., f_), y_ = a_ * 6.3 + f_ * 2.2; vec3 q3 = position * (smoothstep(0., .03, t_) * smoothstep(1., .95, t_));
    // it hangs from its own swing, and at last it lies down
    vec3 X = vec3(cos(r_), sin(r_), 0.), Y = mix(vec3(0., .12, 1.), vec3(-sin(r_), cos(r_), .55), l_), Z = normalize(cross(X, Y)); X = vec3(X.x * cos(y_) - X.z * sin(y_), X.y, X.x * sin(y_) + X.z * cos(y_)) * .5 + X * .5; Y = normalize(Y);
    wp = at_ + X * q3.x + Y * q3.y + Z * q3.z; n = Z * (Z.y < 0. ? -1. : 1.); }`,
});

/** Water that arrives: 0..1 along its bed. */
export const runU = { ring: { value: 0 }, spill: { value: 0 } };
export const waterMaterial = (which: 'ring' | 'spill'): RawShaderMaterial => worldMaterial({
  uniforms: { uRun: runU[which] }, head: 'uniform float uRun;',
  // the ring fills both ways from the back, where the rill comes in
  frag: which === 'ring' ? /* glsl */ `{ float a = atan(W.x + 1.1, ${f(SAND.z)} - W.z) / 3.14159; if (abs(a) + (nz.g - .5) * .05 > uRun * 1.04) discard; }` : 'if (uv.x > uRun * 9.2 + (nz.g - .5) * .3) discard;',
});

/**
 * The light that falls out of the open door. It reads the depth of the picture and lands on what is really there: the tops of steps and stones catch it,
 * their fronts stay in the shade, everybody gets a bright edge, and whoever stands in it throws a long shadow towards us.
 */
export const rayU = { value: 0 };
/** Who stands in the light, four at most: x, z, half his width, 1 = there. */
export const rayWho = { value: new Float32Array(16) };
export const rayMaterial = (fx: Record<string, IUniform>): RawShaderMaterial => fxMaterial(/* glsl */ `
precision highp float; in vec3 position; out vec3 vW; flat out vec3 vEye; flat out vec3 vFwd; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { mat3 r = mat3(viewMatrix); vEye = -transpose(r) * viewMatrix[3].xyz; vFwd = -vec3(r[0].z, r[1].z, r[2].z); vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, 'precision highp float;' + FX_HIDE + /* glsl */ `
in vec3 vW; flat in vec3 vEye; flat in vec3 vFwd; uniform float uRay; uniform vec4 uRayWho[4]; uniform float uTime; layout(location = 0) out vec4 o;
void main() {
  if (uRay < .01) discard;
  vec2 size = vec2(textureSize(tB, 0)), uv = gl_FragCoord.xy / uOut * uUse, k = uOut / (uUse * size); vec3 dy = dFdy(vW) * k.y * 1.5;
  // the surface under this pixel, and the ones just above and below it: lying flat or standing up?
  float d0 = 24. / max(textureLod(tB, uv, 0.).x, 1e-3), d1 = 24. / max(textureLod(tB, uv + vec2(0., 1.5) / size, 0.).x, 1e-3), d2 = 24. / max(textureLod(tB, uv - vec2(0., 1.5) / size, 0.).x, 1e-3);
  vec3 r0 = vW - vEye, r1 = r0 + dy, r2 = r0 - dy, P = vEye + r0 * (d0 / dot(r0, vFwd)), A = vEye + r1 * (d1 / dot(r1, vFwd)), B = vEye + r2 * (d2 / dot(r2, vFwd));
  float lies = smoothstep(.8, 2.4, (B.z - A.z) / (abs(A.y - B.y) + .9 * length(dy) * d0 / dot(r0, vFwd))), z = P.z + 10.2, wide = (1.75 + .30 * z) * (.25 + .75 * uRay), t = clamp(z / 13., 0., 1.), a = 0.;
  if (z > 0.) {
    a = smoothstep(1., mix(.94, .55, t), abs(P.x) / wide) * pow(1. - t, .95) * mix(.12, 1., lies) * smoothstep(5.6, 4.4, P.y - z * .1) * (.90 + .10 * sin(P.x * 3.1 / wide * 6. + sin(uTime * .6) * 1.5));
    for (int i = 0; i < 4; i++) { vec4 q = uRayWho[i]; float s = P.z - q.y; if (q.w < .5 || s < .12) continue; float x = P.x * (q.y + 13.) / (P.z + 13.), e = .05 + .045 * s; a *= 1. - .88 * smoothstep(q.z + e, q.z - e, abs(x - q.x)) * exp(-s * .085); }
  }
  // and a glow in the air in front of the door
  vec3 Q = vEye + r0 * ((-10.3 - vEye.z) / r0.z); float g = length(vec2(max(abs(Q.x) - 1.5, 0.) * .55, max(abs(Q.y - 3.5) - 1.9, 0.) * .5)); a = max(a, 0.) * .85 + .20 * exp(-g * g * 1.6 - g * .9) * step(-10.4, P.z);
  o = vec4(vec3(1., .88, .56) * a * uRay, 0.);
}`, { ...fx, uRay: rayU, uRayWho: rayWho, uTime: U.uTime });

/** Whoever walks over the raked sand leaves prints. They stay while she is here; the oldest go first. */
export class Prints {
  private readonly m: InstancedMesh;
  private n = 0;
  private readonly last = new Map<string, { x: number; z: number; side: number }>();
  constructor(ctx: SceneCtx, private readonly max = 260) {
    const g = ctx.geo(19); g.extrude(circle(1, 9), 0.004, { color: '#8d6b45', kind: 'matte', line: 'thin', id: 0, noBase: true, shade: 0.45 });
    this.m = ctx.instances(g, Array.from({ length: max }, () => ({ at: [0, -9, 0] as const, scale: 0.001 })), { shadow: false }); this.m.frustumCulled = false;
    ctx.on('step', (e) => { this.add(e.who, e.x, e.z); });
  }
  add(who: string, x: number, z: number): void {
    const l = this.last.get(who); if (!l) { this.last.set(who, { x, z, side: 1 }); return; }
    const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < 0.05) return;
    l.x = x; l.z = z; l.side = -l.side; if (d > 1.5 || rim(x, z) > 0.985) return;
    const her = who === 'courier' || who === 'player', w = her ? 0.075 : 0.052, h = her ? 0.13 : 0.06, off = (her ? 0.1 : 0.075) * l.side, c = dz / d, s = dx / d, a = this.m.instanceMatrix.array as Float32Array, o = this.n * 16;
    a[o] = c * w; a[o + 1] = 0; a[o + 2] = -s * w; a[o + 4] = 0; a[o + 5] = 1; a[o + 6] = 0; a[o + 8] = s * h; a[o + 9] = 0; a[o + 10] = c * h; a[o + 12] = x + c * off; a[o + 13] = 0.071; a[o + 14] = z - s * off;
    this.n = (this.n + 1) % this.max; this.m.instanceMatrix.addUpdateRange(o, 16); this.m.instanceMatrix.needsUpdate = true;      // only this one print goes to the graphics card
  }
}

/** 水 in the mirror: the sky is the sea seen from below, and somebody lives in it. Three koi, each longer than the gate is wide. */
export class Koi {
  private readonly fish: Mesh[] = [];
  private t = -1;
  constructor(ctx: SceneCtx) {
    const COAT = [['#f8f1e2', '#e4552a', '#26242c'], ['#f8f1e2', '#ee8a34', '#e4552a'], ['#f3c14e', '#f8f1e2', '#e4552a']] as const;
    COAT.forEach(([a, b, c], i) => {
      const g = ctx.geo(60 + i), id = g.newId(), coat = (x: number, y: number) => { const n = fbm2(x * 0.62 + i * 9, y * 0.9 + 3, 2, 5); return n > 0.03 ? b : n < -0.19 ? c : a; };
      const fin = (pts: V2[], z: number) => g.extrude(pts.map(([x, y]) => [x, -y] as const), 0.05, { color: a, kind: 'cloth', word: 63, line: 'normal', id }).rotX(Math.PI / 2).move(0, 0, z).tint((x, y) => (coat(x, y) === c ? b : coat(x, y)));
      fin([[1.5, 0], [2.5, 0.75], [3.5, 1.15], [3.0, 0.5], [2.75, 0], [3.0, -0.5], [3.5, -1.15], [2.5, -0.75]], -0.05);
      for (const e of [-1, 1]) fin([[-1.0, 0.45 * e], [-0.55, 0.5 * e], [0.35, 1.45 * e], [-0.35, 1.5 * e], [-0.9, 1.05 * e]], -0.12);
      g.lathe([[0, -2.35], [0.26, -2.22], [0.48, -1.85], [0.64, -1.2], [0.66, -0.5], [0.56, 0.35], [0.36, 1.2], [0.19, 1.75], [0.12, 2.0], [0, 2.05]], { sides: 14, color: a, kind: 'cloth', word: 63, line: 'bold', id }).rotZ(-Math.PI / 2).scale(1, 1, 0.55).tint((x, y) => coat(x, y));
      for (const e of [-1, 1]) g.sphere(0.075, { seg: 7, color: '#17161b', kind: 'stone', word: 63, line: 'thin' }).move(-1.95, 0.27 * e, 0.2);
      const m = ctx.prop(g, { material: worldMaterial({ vert: 'float s_ = position.x + 2.3; wp.y += sin(uTime * 3.1 - s_ * .85) * .075 * s_; wp.z += sin(uTime * 1.3 + s_) * .05;', frag: 'C = vCol.rgb * vec3(1.45, 1.06, 1.06); shadeOf = .2; tone = .06 + .10 * smoothstep(.3, -.5, N.y);' }), shadow: false }); m.visible = false; this.fish.push(m);
    });
    ctx.onUpdate((dt) => { if (this.t < 0) return; this.t += dt; let any = false; this.fish.forEach((m, i) => { const k = (this.t - i * 0.9) / 7.4, s = i === 1 ? -1 : 1; m.visible = k > 0 && k < 1; if (!m.visible) return; any = true; const x = s * (27 - 54 * k), y = [12.2, 9.4, 14.4][i] + Math.sin(k * 5 + i * 2) * 1.3; m.position.set(x, y, [-13.5, -12.6, -15][i]); m.rotation.z = (s < 0 ? Math.PI : 0) - s * Math.cos(k * 5 + i * 2) * 0.12; }); if (!any && this.t > 10) this.t = -1; });
  }
  show(on: boolean): void { if (on) this.t = 0; else { this.t = -1; for (const m of this.fish) m.visible = false; } }
}
