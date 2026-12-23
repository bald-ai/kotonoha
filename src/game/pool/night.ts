/**
 * Surfaces that keep their own colour at night. The moon lays the same blue over everything; water that shines, wet paper and lacquer must not
 * drown in it. The colour is mixed in after the light, so whatever the night does to the rest, here one sees what was written.
 *
 *   head:    OWN_HEAD + …
 *   surface: … + 'ownC = C;'      the colour as it should be seen
 *   frag:    … + ownEnd('.8')     the last thing in the hook: how much of it the night leaves alone, 0..1, any GLSL expression
 */
export const OWN_HEAD = 'vec3 ownC = vec3(1.);\n';
export const ownEnd = (k: string): string => `{ float k_ = clamp(${k}, 0., 1.) * uNight.x; pigment(C, tone, W, N, dep, fog, vAux.x, line, flood, vRevX.x, lum); if (use > .5) oB.y = -oB.y; if (k_ > 0.) oA.rgb = mix(oA.rgb, mix(carry(ownC, tone, flood, vRevX.x), oA.rgb, clamp(fog, 0., 1.)), k_); return; }`;
