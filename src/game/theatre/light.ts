/**
 * Stage light. What stands on the stage is lit by the stage, not by the night: it keeps its own colours. The night light of the look is divided
 * out again and a warm white put in its place. All stage surfaces share these numbers, so the whole stage dims with one call.
 */
import { Vector3, Vector4 } from 'three';
import type { WorldMaterialOptions } from '../../core/materials';

export const STAGE = {
  /** Colour and strength of the stage light at night. */
  uStage: { value: new Vector3(0.86, 0.80, 0.70) },
  /** x = height of the floor, y = height of the opening, z = how much stronger it is at the foot, w = strength of the pool of light under the lamp. */
  uFoot: { value: new Vector4(1.72, 4.2, 0.35, 0) },
  /** The lamp over the one who does it: x, half width, _ , _ */
  uLamp: { value: new Vector4(0, 1.1, 0, 0) },
  /** Paper windows and paper moons on the stage, 0..1. */
  uDim: { value: 1 },
};
const HEAD = /* glsl */ `uniform vec3 uStage; uniform vec4 uFoot; uniform vec4 uLamp; uniform float uDim;`;
const FRAG = /* glsl */ `
#ifndef OWN_LIGHT
  if (kind == 3) { lum *= uDim; C *= mix(vec3(.18, .22, .38), vec3(1.), mix(1., uDim, uNight.x)); }
#endif
  { float nt = uNight.x, h = sat((W.y - uFoot.x) / uFoot.y), pool = exp(-pow((W.x - uLamp.x) / uLamp.y, 2.)) * uFoot.w;
    vec3 want = uStage * (1. + uFoot.z * (.55 - h) + pool * .55);
    want += vec3(.78, .54, .24) * pool * (1. - uDim) * exp(-pow((W.y - 2.5) / 1.9, 2.));                                                     // the one who has eaten the moon lights the stage alone
#ifdef SIGNS
    want = max(want, vec3(1., .90, .78) * SIGNS);                                  // writing she still needs: somebody has left a small lamp on
#endif
    vec3 got = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.) + lanterns(W, N);
    float own = kind == 4 || kind == 22 ? 1. + .5 * nt : kind == 5 ? 1. + .6 * nt : 1.;                    // what the look adds to paper and cloth at night
    C *= mix(vec3(1. + pool * .12), want / max(got, vec3(.02)), nt) / own; tone *= 1. - .62 * nt; }`;
/** All lamps of the house, 0..1; what stays is a little blue. */
export function dim(k: number): void { STAGE.uDim.value = k; STAGE.uStage.value.set(0.86 * k + 0.115 * (1 - k), 0.80 * k + 0.150 * (1 - k), 0.70 * k + 0.270 * (1 - k)); }
/** One warm pool on the floor: where, how wide, how strong. */
export function pool(x: number, wide: number, k: number): void { STAGE.uLamp.value.x = x; STAGE.uLamp.value.y = wide; STAGE.uFoot.value.w = k; }
/** For paper that stands on the stage. `frag` runs before the light, `surface` before the washes. */
export const stageLit = (o: WorldMaterialOptions = {}): WorldMaterialOptions => ({ ...o, head: HEAD + (o.head ?? ''), frag: (o.frag ?? '') + FRAG, uniforms: { ...o.uniforms, ...STAGE } });
