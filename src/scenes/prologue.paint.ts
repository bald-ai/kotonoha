/**
 * Surfaces of the prologue: the night sky, the black mountain with its lit path, and snow that glows a little by itself.
 * All of them follow the drain of channel 0 pixel by pixel, so the wave that takes the colour is one clean edge from the summit to her.
 */
import type { IUniform } from 'three';
import { worldMaterial } from '../core/materials';

/** What the scene turns by hand. */
export const PAINT = {
  /** Light behind the summit: x, y in metres, reach, strength. */ uGlow: { value: [9, 27, 46, 0.55] as [number, number, number, number] },
  /** 0..1: snow clouds in the sky. */ uCloud: { value: 0.6 },
} satisfies Record<string, IUniform>;

/** A wide screen behind the mountain. Not lit: it is what it is. Night above, a hand-wiped lighter band where the mountain stands, gold leaf for stars. */
export const skyMaterial = () => worldMaterial({
  uniforms: PAINT, head: 'uniform vec4 uGlow; uniform float uCloud;',
  frag: /* glsl */ `
  { vec2 p = vec2(W.x, W.y) * .0125; float y = W.y;
    vec4 a = texture(uNoise, p * vec2(.34, .9) + vec2(uTime * .0006, .13)), b = texture(uNoise, p * vec2(.95, 2.6) + vec2(-uTime * .0011, .41));
    float wipe = y + (a.r - .5) * 15. + (b.g - .5) * 5.;
    vec3 S = mix(vec3(.205, .305, .475), vec3(.085, .135, .285), smoothstep(-2., 24., wipe));
    S = mix(S, vec3(.036, .058, .155), smoothstep(16., 44., wipe));
    float g = length(vec2(W.x - uGlow.x, (W.y - uGlow.y) * 1.25)) / uGlow.z; S += vec3(.20, .245, .33) * uGlow.w * exp(-g * g * 2.2) * (.8 + .5 * a.g);
    float cl = smoothstep(.52, .70, a.g * .62 + b.r * .38) * uCloud; S = mix(S, S * 1.18 + vec3(.022, .030, .046), cl * .8);
    vec2 q = p * 58., c = floor(q); float h = fract(sin(dot(c, vec2(41.3, 289.1))) * 4375.5), h2 = fract(h * 57.3), sz = .035 + .085 * h2 * h2; vec2 f = abs(fract(q) - .5 - (vec2(h2, fract(h * 91.7)) - .5) * .6);
    S = mix(S, vec3(.93, .80, .52), .85 * step(max(f.x, f.y), sz) * step(.952, h) * smoothstep(10., 30., y) * (1. - cl) * (.72 + .28 * sin(uTime * (.6 + h2) + h * 40.)));
    float wash = smoothstep(18., 52., wipe) * .15 + .05 * smoothstep(.45, .75, a.g);
    oA = vec4(mix(vec3(1.), S, abs(vRevX.x)), wash * .8); oB = vec4(24. / dep, 0., floodAt(W, vRev, vRevX.x), 0.); return; }`,
});

/** uv.x = metres to the lantern path, uv.y = 0 foot .. 1 summit. Bare rock is nearly black; snow lies on the cap, in the gullies and on the path. */
export const mountainMaterial = () => worldMaterial({
  surface: /* glsl */ `
  { vec2 q = vec2(dot(W.xz, vec2(.90, -.30)), W.y); float up = uv.y;
    float s1 = texture(uNoise, vec2(q.x * .085 + (nz.g - .5) * .30, q.y * .022 + W.z * .004)).g, s2 = texture(uPaperT, vec2(q.y * .03 + s1 * .2, q.x * .10)).a, s3 = texture(uNoise, vec2(q.x * .30, q.y * .06)).r;
    float cap = smoothstep(.70, .80, up + (s1 - .5) * .52 + (s3 - .5) * .10), gully = smoothstep(.56, .66, s1 * .74 + s2 * .34 + (ao - .7) * .40) * smoothstep(.02, .16, up);
    float path = smoothstep(2.0, 1.1, uv.x + (nf.r - .5) * 1.4), bank = smoothstep(4.6, 1.8, uv.x + (s3 - .5) * 3.) * .35;
    float sn = max(max(cap, gully * .80), max(path, bank));
    C = mix(C, vec3(.965, .975, 1.), sn); extra = smoothstep(.52, .66, s2) * smoothstep(.40, .56, s1) * .34 * (1. - sn) + .10 * (1. - sn); ao = mix(ao, 1., sn * .8); line *= 1. - .7 * sn; }`,
});

/** Snow: its shade is thin blue, never grey, and it keeps a little light of its own. Tiny glints near lamps. */
export const snowMaterial = (inst = false) => worldMaterial({
  inst,
  surface: 'C = mix(C, vec3(.985, .985, 1.), .6);',
  frag: /* glsl */ `
  { tone *= .56; float gl = step(.965, nf.a) * step(.80, texture(uNoise, W.xz * 2.7 + W.y).a); C += gl * lanterns(W, N) * uNight.x * .5; }`,
});
