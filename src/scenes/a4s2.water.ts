/**
 * IV-2, the river that can be a thread, a brook, a crack or a sea, and the tarn that can be a pond, a puddle or a dome of jelly. One mesh, one draw call;
 * every shape is a few numbers. Lines are drawn in the size of the picture, not of the world: a sea gets waves, a brook gets strands.
 */
import { Vector4, type IUniform } from 'three';
import { fbm2, TAU, type V3 } from '../kit/geo';
import { GROUP, LGeo, lampMaterial } from './a4s2.light';
import { BED, riverX, TARN } from './a4s2.plan';

export const W = {
  /** width of the water, how far the west bank has drifted away, height of the bed, how far it has run (metres) */
  uRiver: { value: new Vector4(8, 7.4, -0.24, 0) },
  /** tarn: height of the surface, size of the surface, dome, 1 = there is any */
  uTarn: { value: new Vector4(-0.16, 1, 0, 1) },
  /** rings on the tarn: x, z (local), start, strength */
  uRing: { value: new Vector4(0, 0, -99, 0) },
} satisfies Record<string, IUniform>;

const ZS = Array.from({ length: 77 }, (_, i) => -12.9 + (i / 76) * 30.1), NU = 18;
export function waterGeometry(g: LGeo, ch: { river: number; water: number; stone: number }): void {
  g.on(GROUP.east, () => {
    // the bed: pebbles and sand (uv.x across 0..1, uv.y = 0 marks it), then the surface (uv.y = 1)
    for (const top of [0, 1]) {
      const s = g.begin(top ? { color: '#3f74b8', kind: 'water', word: ch.river, line: 'normal', id: g.newId() } : { color: '#a8a79c', kind: 'stone', word: ch.stone, line: 'thin', id: g.newId() }), rows: number[][] = [];
      for (const z of ZS) { const row: number[] = []; for (let i = 0; i <= NU; i++) row.push(g.v(riverX(z), top, z, i / NU, top)); rows.push(row); }
      for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < NU; i++) g.q(rows[k + 1][i], rows[k + 1][i + 1], rows[k][i + 1], rows[k][i]);
      g.end(s);
    }
    // the tarn (uv.y = 2, uv.x = 0 middle .. 1 rim)
    const s = g.begin({ color: '#3f74b8', kind: 'water', word: ch.water, line: 'normal', id: g.newId() }), rows: number[][] = [], m = 44, R = 12;
    for (let k = 0; k <= R; k++) { const t = k / R, row: number[] = []; for (let j = 0; j < m; j++) { const a = (j / m) * TAU, w = 1 + 0.07 * fbm2(Math.cos(a) * 2, Math.sin(a) * 2, 3, 4); row.push(g.v(TARN.at[0] + Math.cos(a) * TARN.rx * w * t, 0, TARN.at[1] + Math.sin(a) * TARN.rz * w * t, t, 2)); } rows.push(row); }
    for (let k = 0; k < R; k++) for (let j = 0; j < m; j++) { const q = (j + 1) % m; g.q(rows[k][j], rows[k][q], rows[k + 1][q], rows[k + 1][j]); }
    g.end(s);
  });
}
const C: V3 = [TARN.at[0], 0, TARN.at[1]];
export const waterMaterial = () => lampMaterial({
  uniforms: W, head: 'uniform vec4 uRiver; uniform vec4 uTarn; uniform vec4 uRing;', vhead: 'out vec3 vLoc;', fhead: 'in vec3 vLoc;',
  vert: /* glsl */ `
  { float sea = smoothstep(1.4, 6., uRiver.x), S = uBeamW, h = ${(BED / 2).toFixed(3)}; vec3 p = position; int what = int(uv.y + .5);
    if (what < 2) {
      float d = uRiver.y, bedX = mix(-h - d - .02, h + .02, uv.x), w = min(uRiver.x, ${BED.toFixed(3)}), surf = mix((uv.x - .5) * w * (1. + .10 * sin(p.z * 3.1 + uv.x * 2.)), bedX, step(1.0, uRiver.x)), z = p.z; float x0 = p.x;
      p.x = x0 + (what == 0 ? bedX : surf); float dry = smoothstep(-.12, -.03, uRiver.z); p.y = what == 0 ? uRiver.z - mix(.08, .012, dry) * sin(uv.x * 3.14159) : uRiver.z + mix(.08, -.004, dry);
      if (what == 1) { float t = uTime * .9, a = p.x * S, b = z * S, k = sea * smoothstep(.0, .12, uv.x) * smoothstep(1., .86, uv.x); float w1 = sin(b * .55 - t + .9 * sin(a * .21)), w2 = sin(b * .9 + a * .33 - t * 1.4); p.y += k * (.030 * w1 + .014 * w2) * min(S, 4.) * .4; n = normalize(vec3(-.06 * k * cos(b * .9 + a * .33 - t * 1.4), 1., -.16 * k * cos(b * .55 - t))); } else n = vec3(0., 1., 0.);
      p.z = z;
    } else { float r = uv.x, sc = uTarn.y; p = mix(vec3(${C[0].toFixed(3)}, 0., ${C[2].toFixed(3)}), p, sc); float dome = uTarn.z * sqrt(max(0., 1. - r * r)); p.y = uTarn.x + dome * (1. + .02 * sin(uTime * 3.1 + p.x)); vec2 o = position.xz - vec2(${C[0].toFixed(3)}, ${C[2].toFixed(3)}); n = normalize(vec3(o.x * uTarn.z * .11, 1., o.y * uTarn.z * .28)); if (uTarn.w < .5) p.y = -40.; }
    vLoc = vec3(p.x - position.x, uv.x, uv.y); wp = (modelMatrix * vec4(p, 1.)).xyz; }`.replace('uBeamW', 'length(modelMatrix[0].xyz)'),
  surface: 'int what = int(vUv.y + .5); if (what > 0) kind = 99;',
  frag: /* glsl */ `
  if (what > 0) {
    float S = uBeam.w, k = smoothstep(-6., 40., flood), sea = what == 1 ? smoothstep(1.4, 6., uRiver.x) : 0., ln = 0., foam = 0., deep = 0.; float u = vUv.x;
    if (what == 1) {
      float w = uRiver.x, lat = (u - .5) * w * S, al = W.z - uRiver.w, edge = min(u, 1. - u) * w * S;
      { float gap = max(.16, w * S / 5.), q = lat / gap + (nz.g - .5) * 1.6, i = floor(q), f = abs(fract(q) - .5), h = fract(sin(i * 37.7) * 91.7), ph = al * .8 * (.8 + .5 * h) + h * 17., br = smoothstep(-.2, 1., sin(ph)) * (.6 + .4 * sin(al * .31 + i * 2.)), wd = .17 * br, aa = fwidth(q) * .8; ln = smoothstep(wd + aa, wd - aa, f) * step(.02, br) * smoothstep(1.4, .5, fwidth(q)) * (1. - sea); }
      if (sea > 0.) { // rolling waves as a carver cuts them: long crests, claws of foam, thin lines following behind
        float c1 = 0.; for (int j = 0; j < 2; j++) { float fj = float(j), sp = j == 0 ? 3.4 : 1.5; vec2 q = vec2(W.x * (.20 + .13 * fj), (W.z + uTime * (.55 - .2 * fj)) / sp); float row = floor(q.y), hh = fract(sin(row * 41.3 + fj * 7.) * 437.5); q.x += hh * 7. + .5 * sin(uTime * .22 + row); float arc = abs(sin(q.x * 3.14159)), y = fract(q.y) - .30 - arc * .34 - (nf.g - .5) * .10, px = fwidth(q.y) * 1.1, on = smoothstep(.30, .42, texture(uNoise, vec2(q.x * .11 + row * .37, .2 + fj * .3)).r); float l = smoothstep(px + .035, .0, abs(y)) * on; float claw = on * smoothstep(.0, .05, y) * smoothstep(.17 + .10 * sin(q.x * 40.), .0, y) * smoothstep(.35, .9, arc); float after = on * smoothstep(px + .016, .0, abs(y + .16)) * .5 + on * smoothstep(px + .012, .0, abs(y + .27)) * .35; ln = max(ln, sea * max(l, after) * (1. - .35 * fj)); c1 = max(c1, claw * (1. - fj * .6)); }
        foam = c1 * sea; }
      foam = max(foam, smoothstep(.20, .05, edge + (nf.g - .5) * .16) * .9); deep = smoothstep(0., mix(.4, 9., sea), edge);
    } else {
      vec2 o = (W.xz - (vec2(${C[0].toFixed(3)}, ${C[2].toFixed(3)}) * S + vec2(0.))); float e = 1. - u; vec2 gq = vec2(W.x * .55 + W.z * .2, W.z * 2.2 + (nz.g - .5) * 2.2); float gl = abs(fract(gq.y) - .5), gh = fract(sin(floor(gq.y) * 71.3) * 437.5), gb = smoothstep(.35, 1., sin(gq.x * (1.2 + gh) + gh * 40. - uTime * .22 * k)) * .13; ln = smoothstep(gb + fwidth(gq.y), gb, gl) * step(.01, gb) * .6 * smoothstep(.0, .10, e);
      float age = uTime - uRing.z; if (age < 7.) { float r = length((W.xz - uRing.xy)) / S, a = uRing.w * exp(-age * .4); for (int j = 0; j < 3; j++) { float R = age * .75 - float(j) * .34; if (R > .02) ln = max(ln, a * smoothstep(.045, .015, abs(r - R))); } }
      foam = smoothstep(.06, .02, abs(e - .07 - .012 * sin(uTime * .9 + nz.r * 9.))) * smoothstep(.40, .55, nz.g + .12) * (1. - step(.01, uTarn.z)); deep = smoothstep(0., .6, e); foam = max(foam, uTarn.z * smoothstep(.86, .97, u) * .5);
    }
    vec3 V = normalize(uEye - W), Lr = normalize(uMoon.xyz - W), Nn = normalize(N + vec3((nf.r - .5) * .12, 0., (nz.g - .5) * .30)), Hv = normalize(V + Lr); float gt = smoothstep(.93, .985, dot(Nn, Hv)) * (1. - uBeam.y), glint = gt * smoothstep(.42, .60, nf.g * .6 + nz.r * .4) * lampK * 1.6;
    vec3 body = mix(vCol.rgb * 1.22, vCol.rgb * vec3(.52, .62, .82), deep), paperC = mix(vec3(.985, .975, .93), vec3(1.5, 1.6, 1.7), uNight.x);
    C = body * (.90 + .20 * nz.r); C = mix(C, paperC, max(foam, ln * .85) * .9); C += vec3(1., .93, .72) * glint * 5. * (1. - lampS);
    tone = max(ln * .55, foam * .10) * (1. - k * .9) + (1. - max(ln, foam)) * (.03 + .10 * deep * nz.r + .10 * lampS); line = vAux.w * .8;
  } else { // the dry bed lies level with the snow, so nothing draws its right edge: one broken stroke of ink
    float e = ((1. - vUv.x) * (${(BED + 0.04).toFixed(3)} + uRiver.y) - .02) * uBeam.w, px = max(fwidth(e), 1e-5), a = step(-1., e / px) * smoothstep(2.8, 1.5, e / px) * smoothstep(.36, .46, texture(uNoise, vec2(W.z / uBeam.w * .21, .37)).g) * smoothstep(-.12, -.03, uRiver.z);
    C = mix(C, vec3(.07, .07, .09), a * .9); tone = mix(tone, 1., a * .9);
  }`,
});
