/**
 * Surfaces of the prologue: the night sky, the black mountain with its lit path, and snow that glows a little by itself.
 * All of them follow the drain of channel 0 pixel by pixel, so the wave that takes the colour is one clean edge from the summit to her.
 */
import { Vector4, type IUniform } from 'three';
import { worldMaterial } from '../core/materials';

/** What the scene turns by hand. */
export const PAINT = {
  /** Light behind the summit: x, y in metres, reach, strength. */ uGlow: { value: [9, 27, 46, 0.55] as [number, number, number, number] },
  /** 0..1: snow clouds in the sky. */ uCloud: { value: 0.6 },
} satisfies Record<string, IUniform>;

/** A wide screen behind the mountain, measured in the plane of the summit so that the wave opens around it like a ring. Not lit: it is what it is. Night above, a hand-wiped lighter band where the mountain stands, gold leaf for stars. */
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
    oA = vec4(mix(vec3(1.), S, abs(vRevX.x)), wash * .8); vec3 far = uEye + (W - uEye) * ((-100. - uEye.z) / min(W.z - uEye.z, -1.)); oB = vec4(24. / dep, 0., floodAt(far, vRev, vRevX.x) * 28. / 124., 0.); return; }`,   // the edge of the wave as wide out there as it is here
});

/** The engine measures the edge of a wave in pixels of the place where she stands; far away the same pixels are more metres. */
const FAR_EDGE = 'flood *= clamp(28. / dep, .15, 1.);';

/** uv.x = metres to the lantern path, uv.y = 0 foot .. 1 summit. Bare rock is nearly black; snow lies on the cap, in the gullies and on the path. */
export const mountainMaterial = () => worldMaterial({
  surface: /* glsl */ `
  { vec2 q = vec2(dot(W.xz, vec2(.90, -.30)), W.y); float up = uv.y;
    float s1 = texture(uNoise, vec2(q.x * .085 + (nz.g - .5) * .30, q.y * .022 + W.z * .004)).g, s2 = texture(uPaperT, vec2(q.y * .03 + s1 * .2, q.x * .10)).a, s3 = texture(uNoise, vec2(q.x * .30, q.y * .06)).r;
    float cap = smoothstep(.70, .80, up + (s1 - .5) * .52 + (s3 - .5) * .10), gully = smoothstep(.56, .66, s1 * .74 + s2 * .34 + (ao - .7) * .40) * smoothstep(.02, .16, up);
    float path = smoothstep(2.0, 1.1, uv.x + (nf.r - .5) * 1.4), bank = smoothstep(4.6, 1.8, uv.x + (s3 - .5) * 3.) * .35;
    float sn = max(max(cap, gully * .80), max(path, bank));
    C = mix(C, vec3(.965, .975, 1.), sn); extra = smoothstep(.52, .66, s2) * smoothstep(.40, .56, s1) * .34 * (1. - sn) + .10 * (1. - sn); ao = mix(ao, 1., sn * .8); line *= 1. - .7 * sn; }`,
  frag: FAR_EDGE,
});

/** Snow: its shade is thin blue, never grey, and it keeps a little light of its own. Tiny glints near lamps. */
export const snowMaterial = (inst = false) => worldMaterial({
  inst,
  surface: 'C = mix(C, vec3(.985, .985, 1.), .6);',
  frag: /* glsl */ `
  { tone *= mix(.22, .56, sat(flood * .1 + .5)); float gl = step(.965, nf.a) * step(.80, texture(uNoise, W.xz * 2.7 + W.y).a); C += gl * lanterns(W, N) * uNight.x * .5; }`,
});

/** Wool and cloth close to the lens: soft light from above, no hard shadow of something she cannot see. */
export const NO_SHADOW = 'shadeOf = clamp(.62 - .5 * dot(N, normalize(vec3(.35, .70, .62))), .12, .9);';

/** Trees under snow: it lies on everything that looks up a little, the dark green shows underneath. */
export const snowyMaterial = (inst = false) => worldMaterial({
  inst,
  surface: '{ float s = smoothstep(.30, .52, N.y + (nf.g - .5) * .75 + (nz.r - .5) * .35); C = mix(C, vec3(.94, .96, 1.), s * .92); }',
  frag: FAR_EDGE,
});

/**
 * The paper of the last window, and whoever is behind it: a shadow that comes near, leans over, shakes its head, waves a hand.
 *   uFig  head x, y in metres from the lower left corner of the pane · which way it looks, -1 left .. 1 right · how near, 0 nobody .. 1 at the paper
 *   uFig2 tilt of the head in radians · hand x, y · hand there 0..1
 */
export interface GlassUniforms { uGlow: IUniform<number>; uFig: IUniform<Vector4>; uFig2: IUniform<Vector4> }
export const glassUniforms = (): GlassUniforms => ({ uGlow: { value: 1 }, uFig: { value: new Vector4(0.4, 0.62, 1, 0) }, uFig2: { value: new Vector4() } });
export const glassMaterial = (u: GlassUniforms) => worldMaterial({
  uniforms: u as unknown as Record<string, IUniform>,
  head: /* glsl */ `uniform float uGlow; uniform vec4 uFig, uFig2;
  float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }`,
  surface: /* glsl */ `
  float gone_ = 1. - uGlow, dark_ = 0.;
  if (uFig.w > .01) {
    float near = uFig.w, blur = mix(.20, .020, near), size = mix(1.55, 1., near), tn = uFig.z; vec2 p = (uv - uFig.xy) / size;
    float c = cos(uFig2.x), s = sin(uFig2.x); vec2 q = vec2(p.x * c + p.y * s, p.y * c - p.x * s);
    float d = length(q * vec2(1.05, .94)) - .158;
    d = smin(d, length(q - vec2(-tn * .075, .165)) - .056, .030);                              // a small knot of hair
    d = smin(d, length((q - vec2(tn * .158, -.012)) * vec2(1., 1.2)) - .026, .040);            // nose
    d = smin(d, length(q - vec2(tn * .098, -.112)) - .050, .050);                              // chin
    vec2 b = p - vec2(-tn * .030, 0.); float lean = uFig2.x * .16;                             // neck, sloping shoulders, the wide sleeves of a padded jacket
    d = smin(d, length(max(abs(b - vec2(-lean * .4, -.205)) - vec2(.008, .050), 0.)) - .052, .045);
    float sh = length((b - vec2(-lean, -.440)) * vec2(1., 1.55)) - .205, to = length(max(abs(vec2((b.x + lean) * (1. + .22 * (b.y + .70)), b.y + .70)) - vec2(.125, .22), 0.)) - .085;
    d = smin(d, smin(sh, to, .070), .055);
    if (uFig2.w > .01) { vec2 h = (uv - uFig2.yz) / size; d = min(d, mix(1., min(length(h * vec2(1.7, 1.)) - .070, length(max(abs(h - vec2(0., -.17)) - vec2(.012, .11), 0.)) - .030), step(.02, uFig2.w)) + (1. - uFig2.w) * .3); }
    dark_ = smoothstep(blur, -blur, d) * smoothstep(0., .35, near) * mix(.62, .90, near);
  }
  ao *= uGlow; C = mix(C, C * vec3(.50, .56, .72), gone_);`,
  frag: 'C = mix(C, vec3(.040, .018, .020), dark_ * uGlow); lum *= 1. - dark_; tone = mix(tone, .72, dark_ * uGlow); { vec2 e = min(uv, vec2(1.9, 1.14) - uv); lum *= mix(.80, 1., smoothstep(0., .45, min(e.x, e.y))); }',
});

/**
 * Behind her hands: snow at night, out of focus, with the warm edge of her lantern in one corner. `uVeil` 1 = there, 0 = gone; in between it is lifted
 * off the paper while the crane goes up, and the real snow shows through. uv in metres from the middle.
 */
export const veilMaterial = (u: { uVeil: IUniform<number>; uWarm: IUniform<number> }) => worldMaterial({
  uniforms: u, head: 'uniform float uVeil, uWarm;',
  frag: /* glsl */ `
  { vec2 P = uv; vec4 a = texture(uNoise, P * .50 + .23), b = texture(uNoise, P * 1.55 + a.rg * .10), c = texture(uNoise, P * 5.2 + b.gr * .05);
    if (uVeil < .995) { float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (grain * .70 + (a.b * .55 + b.g * .45) * .60 - .15 > uVeil * 1.30 - .10) discard; }   // it is lifted grain by grain, like a wash with a dry brush
    float n = a.r * .58 + b.r * .42, d = length((P - vec2(.46, -.235)) * vec2(1., 1.2)), e = length((P - vec2(.06, .01)) * vec2(.86, 1.3));
    vec3 S = mix(vec3(.052, .080, .200), vec3(.120, .182, .385), smoothstep(.30, .70, n + P.y * .22 - P.x * .10));
    S = mix(S, vec3(.175, .250, .480), smoothstep(.56, .72, b.g * .6 + c.r * .4) * .32);                              // soft lumps of snow
    S *= 1. - .42 * smoothstep(.16, .46, e);
    float dn = length((P - vec2(.475, -.300)) * vec2(1., 1.22)), near_ = exp(-dn * dn * 24.) * (.84 + .32 * a.g), wide_ = exp(-d * d * 5.) * (.80 + .40 * n); S = mix(S, S * vec3(1.05, .72, .62), min(wide_ * uWarm, 1.) * .55);       // gold near the lamp, plum where it meets the night
    S += (vec3(.98, .52, .130) * near_ + vec3(.22, .088, .030) * wide_) * uWarm;
    vec2 q = P * 74., k = floor(q); float h = fract(sin(dot(k, vec2(41.3, 289.1))) * 4375.5), h2 = fract(h * 57.3); vec2 f = abs(fract(q) - .5 - (vec2(h2, fract(h * 91.7)) - .5) * .7);
    S += vec3(.62, .70, .90) * step(max(f.x, f.y), .035 + .05 * h2) * step(.965, h) * (.35 + .65 * max(0., sin(uTime * (.8 + h2 * 1.4) + h * 40.)));      // crystals
    S = mix(vec3(.46, .47, .64), S, smoothstep(.10, 1., uVeil));
    oA = vec4(S, .05 + .10 * smoothstep(.40, .75, b.a)); oB = vec4(24. / dep, 0., 900., 0.); return; }`,
});

/** The envelope: the same white as the page, lit by the same lantern. Her scarf and her mittens go without cast shadows close by. */
export const envelopeMaterial = () => worldMaterial({
  double: true,
  frag: /* glsl */ `
  { vec4 f = texture(uPaperT, W.xy * 3.1 + W.z), g = texture(uNoise, W.xy * 2.3 + .2); bool white = C.b > .6; float up = .80 + .22 * max(dot(N, normalize(vec3(.25, .75, .60))), 0.);
    float lamp = smoothstep(-.04, .36, W.x - uEye.x); bool red = C.r > .55 && C.g < .40;
    vec3 L = vec3(.93, .97, 1.08) * up + vec3(.18, .085, -.05) * smoothstep(-.12, .24, W.x) + vec3(.42, .20, .0) * lamp * (white ? .55 : 1.);
    float rim = white ? 0. : lamp * smoothstep(.05, .85, dot(N, normalize(vec3(.86, -.30, .30))));
    vec3 P = white ? vec3(.985, .955, .895) * (1. + (f.r - .5) * .07 + (g.r - .5) * .06) : C * (red ? .92 : .66) * (1. + (f.r - .5) * .16);
    pigment(P, .04 + (1. - ao) * .25, W, N, dep, 0., vAux.x, line, flood, vRevX.x, 0.); oA.rgb = P * L * (.86 + .14 * ao) + vec3(.95, .46, .11) * rim * (red ? .4 : 1.); return; }`,
});
