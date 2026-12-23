/** Surfaces that only exist here: raked sand that takes writing in shadow, the bronze of the sky-mirror, flames, water that runs, light from a door. */
import { Vector4, type IUniform, type RawShaderMaterial } from 'three';
import { fxMaterial, U, worldMaterial } from '../core/materials';
import { FX_HIDE } from '../core/look';
import { AT, SAND } from './a1s2.data';

const f = (x: number) => x.toFixed(3);

/** x = how blue the shadows are, y = which sign glints (peel me): 1 = the right one, 2 = the left one, z = seconds, w = footprints seen */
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
  float dark = 1. - sh, up = max(rake, 0.), dn = max(-rake, 0.), nt_ = max(uNight.x, uDay2.y * smoothstep(-.35, .35, W.x));
  tone = .015 + up * .11 * (1. - .5 * dark) + dark * mix(.40, .55, nt_) + (nz.g - .5) * .03; line *= .8;
  C = mix(vCol.rgb * (1. - dn * .03), vCol.rgb * vec3(.95, .88, .72), up * .5);
  C = mix(C, vec3(.50, .49, .86), dark * .72 * uSand.x * (1. - nt_)); C = mix(C, vec3(1.25, 1.32, 1.42), (1. - dark) * nt_ * .8);`,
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
    C = mix(br, li, glow_ * (.62 + .38 * inner)); extra = max(extra, clamp(lines, 0., 1.) * .42); C = mix(C, vec3(1., .97, .82), uDisc_.z * exp(-abs(q.x) * 34.)); glow_ = max(glow_, uDisc_.z * exp(-abs(q.x) * 30.));
    float gl = .5 + .5 * sin(uTime * 2.4 - q.y * 6. + q.x * 3.); C = mix(C, vec3(1., .88, .50), uDisc_.w * (smoothstep(.10, .0, abs(r - .40)) * .5 + .12 * inner) * gl); kind = 0; }`,
  frag: /* glsl */ `
  { float n_ = max(uNight.x, uDay2.y * smoothstep(-.35, .35, W.x)); vec3 l_ = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.); C = mix(C, C / max(l_, vec3(.05)), n_ * glow_); tone *= 1. - .85 * glow_; tone += (1. - glow_) * .06; }`,
}); };

/** Flames that lick instead of leaning in the wind. */
export const flameMaterial = (): RawShaderMaterial => worldMaterial({
  vert: 'float h_ = max(position.y, 0.); wp.x += sin(uTime * 7.1 - h_ * 4.2 + position.x * 9.) * .11 * h_; wp.z += sin(uTime * 5.3 - h_ * 3.1) * .05 * h_; wp.y += sin(uTime * 9.7 + position.x * 13.) * .06 * h_;',
});

/** Water that arrives: 0..1 along its bed. */
export const runU = { ring: { value: 0 }, spill: { value: 0 } };
export const waterMaterial = (which: 'ring' | 'spill'): RawShaderMaterial => worldMaterial({
  uniforms: { uRun: runU[which] }, head: 'uniform float uRun;',
  // the ring fills both ways from the back, where the rill comes in
  frag: which === 'ring' ? /* glsl */ `{ float a = atan(W.x + 1.1, ${f(SAND.z)} - W.z) / 3.14159; if (abs(a) + (nz.g - .5) * .05 > uRun * 1.04) discard; }` : 'if (uv.x > uRun * 9.2 + (nz.g - .5) * .3) discard;',
});

/** The fan of light that falls out of the open door. */
export const rayU = { value: 0 };
export const rayMaterial = (fx: Record<string, IUniform>): RawShaderMaterial => fxMaterial(/* glsl */ `
precision highp float; in vec3 position; in vec2 uv; out vec2 vU; out float vDep; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vec4 v = viewMatrix * vec4(position, 1.); vU = uv; vDep = -v.z - .5; gl_Position = projectionMatrix * v; }`, 'precision highp float;' + FX_HIDE + /* glsl */ `
in vec2 vU; in float vDep; uniform float uRay; uniform float uTime; layout(location = 0) out vec4 o;
void main() { if (uRay < .01 || hiddenAt(vDep)) discard; float x = abs(vU.x * 2. - 1.), a = (1. - smoothstep(.55, 1., x)) * pow(1. - vU.y, 1.4) * (.82 + .18 * sin(vU.x * 40. + sin(uTime * .7) * 2.)); o = vec4(vec3(1., .90, .62) * a * uRay * .55, 0.); }`, { ...fx, uRay: rayU, uTime: U.uTime });
