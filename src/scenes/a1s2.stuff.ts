/** Surfaces that only exist here: raked sand that takes writing in shadow, and the bronze of the sky-mirror. */
import { Vector4 } from 'three';
import { worldMaterial } from '../core/materials';
import { SAND } from './a1s2.data';

/** Rings around the middle, straight rows outside, a fresh crisp shadow on top. */
export const sandU = { /** cast shadows 0..1, how blue they are, unused, unused */ uSand: { value: new Vector4(1, 1, 0, 0) } };
export const sandMaterial = () => worldMaterial({
  uniforms: sandU,
  head: 'uniform vec4 uSand; float rake;',
  surface: /* glsl */ `
  vec2 sq = W.xz - vec2(${SAND.x.toFixed(2)}, ${SAND.z.toFixed(2)}); float sr = length(sq * vec2(1., 1.12)), sw_ = (nz.r - .5) * .16;
  float ring = smoothstep(3.1, 2.9, sr); float row = mix(W.z + sin(W.x * .55) * .10 + sw_, sr + sw_ * .4, ring) * 3.1;
  float gr_ = abs(fract(row) - .5) * 2.; rake = smoothstep(.30, .0, gr_) - smoothstep(.70, 1., gr_) * .6; kind = 0;
  C *= 1. + (nf.g - .5) * .05;`,
  frag: /* glsl */ `
  // raked furrows: one side catches the light, the other keeps a thread of shade
  float dark = 1. - sh; tone = .02 + max(rake, 0.) * .10 + dark * .46 * uSand.x; C = mix(C, C * vec3(1.03, 1.0, .95), .5);
  C = mix(C, vec3(.46, .45, .80), dark * .62 * uSand.x * uSand.y * (1. - uNight.x)); line *= .8;`,
});

/** x = how much it glows, y = which light it holds (0 dull bronze, 1 sun, 2 moon, 3 fire, 4 water, 5 stars), z = line of light down the middle, w = ring glint */
export const mirrorU = { left: { value: new Vector4(0, 0, 0, 0) }, right: { value: new Vector4(0, 0, 0, 0) } };
export const mirrorMaterial = (side: number) => worldMaterial({
  uniforms: { uMir: side < 0 ? mirrorU.left : mirrorU.right },
  head: 'uniform vec4 uMir;',
  surface: /* glsl */ `
  vec2 mq = uv; float a_ = mq.x * 6.2832, rr = mq.y;
  float patina = smoothstep(.42, .62, nf.g * .6 + nz.r * .5); C = mix(vec3(.72, .52, .24), vec3(.36, .52, .44), patina * .55);
  C = mix(C, vec3(.96, .76, .36), smoothstep(.55, .75, nf.r) * .25);`,
  frag: '',
});
