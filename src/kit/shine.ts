/** Paper that glows from inside: lamps, lantern heads, warm slips. Shared by src/game/lamps.ts and src/chars/lantern.ts. */
import type { RawShaderMaterial } from 'three';

/** GLSL: the colour a surface must have so that it shines as `w` at night, whatever light falls on it. */
export const SHINE = /* glsl */ `
vec3 shine(vec3 w, vec3 N, vec3 W) {
  if (uNight.x < .02) return w;
  float m = max(w.r, max(w.g, w.b)); vec3 l = uAmb * (1. + .55 * max(N.z, 0.)) + uKey * max(dot(N, uSun), 0.) + lanterns(W, N);
  return mix(w, w / (1.30 - .45 * min(m, 1.9)) / max(l, vec3(.03)), uNight.x);
}`;
/** The hooks of worldMaterial() go into both stages; this fills in what each of them needs, and shine(). Never search the engine's own GLSL: the build minifies it. */
export const perStage = (m: RawShaderMaterial, tag: string, v: string, f: string): RawShaderMaterial => { m.vertexShader = m.vertexShader.replace(tag, () => v); m.fragmentShader = m.fragmentShader.replace(tag, () => f + SHINE); return m; };
