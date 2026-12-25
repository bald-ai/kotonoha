/**
 * a3c: the night behind everything: a backdrop with stars and one big moon, and the dark valley far below with its forty windows.
 *
 * The moon stands where the picture needs it (moonAt): over the ledge, in the round window, and for the flight as large as it gets. Usually there is a rabbit in it.
 * Tonight there is only its pale place, like the hollow on a tag. It comes home with the umbrellas.
 */
import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Vector4 } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { U, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { Geo, noise2, rng, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';

const VERT = /* glsl */ `
precision highp float;
in vec3 position; out vec2 vUv; out vec3 vRay; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vUv = position.xy * .5 + .5; vRay = transpose(mat3(viewMatrix)) * vec3((position.xy + vec2(projectionMatrix[2][0], projectionMatrix[2][1])) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.); gl_Position = vec4(position.xy, .99999, 1.); }`;
const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec2 vUv; in vec3 vRay; uniform vec4 uPan; uniform float uAspect; uniform float uPx; uniform vec4 uMoon; uniform vec4 uMoon2;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 R = normalize(vRay), F = uEye + R * ((-95. - uEye.z) / R.z), M = uEye + R * ((uMoon.z - uEye.z) / R.z);
  vec2 s = vec2(vUv.x * uAspect, vUv.y) + uPan.xy * .12, B = F.xy; float one = fwidth(B.y) * uPx;
  vec4 nz = texture(uNoise, s * vec2(.45, .9) + .13), n2 = texture(uNoise, B * .021 + .4), n3 = texture(uNoise, B * .055 + .1);
  float h = clamp((B.y + 6.) / 44., 0., 1.); vec3 C = mix(vec3(.245, .275, .50), vec3(.060, .085, .225), smoothstep(0., .62, h + (nz.r - .5) * .10)); C = mix(C, vec3(.34, .30, .52), .50 * smoothstep(.30, .02, h + (nz.g - .5) * .12));
  C *= .90 + .20 * nz.g; float across = dot(B - vec2(-6., 26.), normalize(vec2(-.42, 1.))), way = exp(-across * across / 60.) * (.35 + 1.1 * n2.r); way *= 1. - .7 * smoothstep(.10, 0., abs(across + (n2.g - .5) * 8.) * .05) * smoothstep(.35, .7, n3.r); C += vec3(.15, .165, .235) * way * uMoon2.y;
  vec3 S = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float f = float(i), cell = i == 0 ? 1.45 : i == 1 ? 3.1 : 8.7; vec2 q = B / cell + f * 17.31, c = floor(q); vec3 k = vec3(h21(c), h21(c + 7.7), h21(c + 31.4)); vec2 d = (q - c - .5 - (k.yz - .5) * .72) * cell / one;
    float keep = step(k.x, i == 0 ? .10 + .5 * way : i == 1 ? .38 : .5), size = i == 0 ? .8 : i == 1 ? 1. + .9 * k.y : 1.9 + 1.5 * k.z, tw = .72 + .28 * sin(uTime * (.7 + 1.9 * k.y) + k.z * 40.);
    float a = smoothstep(size, size * .35, length(d)); if (i == 2) { vec2 e = abs(d); a = max(a, smoothstep(size * 4.4 * tw, 0., e.x + e.y * 7.) + smoothstep(size * 4.4 * tw, 0., e.y + e.x * 7.)); }
    S += a * keep * mix(1., tw, .8) * (i == 0 ? .6 : 1.) * mix(vec3(.86, .92, 1.), vec3(1., .88, .66), step(.72, k.z));
  }
  vec2 m = (M.xy - uMoon.xy) / uMoon.w; float r = length(m) + (nz.g - .5) * .012, px = fwidth(M.y) * uPx / uMoon.w, halo = exp(-max(r - 1., 0.) * 1.25), ring = exp(-pow((r - 2.1) / .16, 2.)) * .4;
  C += S * .85 * smoothstep(1.1, 1.8, r); C += (vec3(.42, .46, .58) * halo * (.50 + .6 * nz.r) + vec3(.12, .14, .19) * ring * (.4 + nz.g)) * smoothstep(.98, 1.02, r);
  if (r < 1.1) {
    vec2 w = m + (texture(uNoise, m * .35 + .7).rg - .5) * .10; float e = length((w - vec2(.16, -.14)) / vec2(.33, .27)); e = min(e, length((w - vec2(-.20, .17)) / vec2(.17, .16)));
    vec2 k = mat2(.94, .34, -.34, .94) * (w - vec2(-.10, .47)); e = min(e, length(k / vec2(.065, .20))); k = mat2(.99, -.12, .12, .99) * (w - vec2(-.31, .46)); e = min(e, length(k / vec2(.06, .19)));
    float e2 = min(length((w - vec2(-.50, -.32)) / vec2(.15, .19)), length((w - vec2(-.02, -.42)) / vec2(.44, .07)));  // the mortar and the ground stay
    vec3 mc = vec3(1., .982, .925) * (.95 + .10 * nz.r); mc = mix(mc, vec3(.80, .835, .885), smoothstep(1.12, .82, e2) * (.35 + .3 * nz.r)); mc = mix(mc, vec3(.985, .93, .80), .55 * smoothstep(.34, .0, abs(e - 1.)) * (1. - uMoon2.x)); mc = mix(mc, vec3(.78, .82, .88), smoothstep(1.12, .82, e) * (.6 + .5 * nz.r) * .7 * uMoon2.x);
    mc *= 1. - .16 * smoothstep(.72, 1., r) * smoothstep(-.4, .9, dot(m, vec2(.7, -.7))); C = mix(C, mc, 1. - smoothstep(1. - px, 1. + px, r));
  }
  float day = uMoon2.z; oA = vec4(carry(C, 0., day * 1200. - 100., 1.), 0.); oB = vec4(24. / 400., 0., day * 1200. - 100., 0.);
}`;

/** The hills are lowest under the round window and out on the left, behind the ledge. */
const LOW = (x: number): number => (x < 1 ? -3.2 * Math.min(1, (1 - x) / 5) : 0) - (x < -14 ? 5 * Math.min(1, (-14 - x) / 18) : 0);
/** Forty houses: x, y, z of the lit window. */
export const HOUSES: V3[] = [];
export class Sky {
  readonly u = { uMoon: { value: new Vector4(1.2, 0.8, -70, 3.1) }, /** x the rabbit is back, y the river of stars, z 0 paper .. 1 night */ uMoon2: { value: new Vector4(0, 0.6, 1, 0) } }; readonly win = { uWin: { value: new Float32Array(40) } }; readonly back: Mesh; valley!: Mesh;
  constructor(readonly ctx: SceneCtx) {
    const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setIndex([0, 1, 2]);
    this.back = ctx.mesh(new Mesh(tri, ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U, ...this.u }, vertexShader: VERT, fragmentShader: FRAG })))); this.back.frustumCulled = false; this.back.name = 'backdrop';
  }
  /** The roof of the rock with its ridges: only in the picture over the roof, or it would stand in every window. */ roof: Mesh | null = null;
  moonAt(where: 'out' | 'hall' | 'counter' | 'sky'): void { if (this.roof) this.roof.visible = where === 'sky'; this.valley.visible = where !== 'sky'; const m = this.u.uMoon.value; if (where === 'out') m.set(-55.5, -1.2, -70, 4.6); else if (where === 'hall') m.set(1.0, 0.95, -70, 3.0); else if (where === 'counter') m.set(4.0, 2.0, -70, 1.7); else m.set(5.2, 28.2, -70, 11.5); }
  set rabbit(k: number) { this.u.uMoon2.value.x = k; }
  /** The valley: ridges, a river, and forty houses that wait for something. */
  build(word: number): void {
    const g = new Geo(250), r = rng(31), hill = (z: number, top: number, amp: number, seed: number, color: string, x0 = -150, x1 = 90): void => { const n = 110, pts: V3[] = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; pts.push([x, top + LOW(x) + amp * noise2(x * 0.055, seed, seed) + amp * 0.35 * noise2(x * 0.17, seed + 3, seed), z]); } g.poly([[x0, -30, z], [x1, -30, z], ...pts.slice().reverse()], { color, kind: 'matte', word, line: 'normal' }); };
    hill(-88, 0.9, 1.6, 3, '#4a5a92'); hill(-80, -0.8, 1.1, 9, '#3c4a82'); hill(-70.5, -1.7, 0.7, 17, '#33407a'); hill(-62, -2.4, 0.5, 23, '#2c3870'); hill(-54, -2.8, 0.4, 29, '#26316a');
    const at = (x: number, z: number, y: number): void => { HOUSES.push([x, y + 0.30, z + 0.56]); const s = 0.62 + r() * 0.34, w = 1.25 * s, h = 0.75 * s; g.box(w, h, 0.9, { color: '#4a4468', word, line: 'thin' }).move(x, y, z); g.poly([[x - w * 0.65, y + h, z + 0.5], [x + w * 0.65, y + h, z + 0.5], [x, y + h + 0.62 * s, z + 0.5]], { color: '#4a4468', word, line: 'thin' }); for (const q of [-1, 1]) g.quad(...((q > 0 ? [[x, y + h + 0.70 * s, z + 0.62], [x, y + h + 0.70 * s, z - 0.5], [x + w * 0.74, y + h - 0.06, z - 0.5], [x + w * 0.74, y + h - 0.06, z + 0.62]] : [[x - w * 0.74, y + h - 0.06, z + 0.62], [x - w * 0.74, y + h - 0.06, z - 0.5], [x, y + h + 0.70 * s, z - 0.5], [x, y + h + 0.70 * s, z + 0.62]]) as [V3, V3, V3, V3]), { color: '#dfe6f4', kind: 'snow', word, double: true, line: 'thin' }); };
    HOUSES.length = 0; const rows: [number, number, number, number, number][] = [[-77, -1.2, 1.5, 20.5, 9], [-68, -2.05, 0.6, 19.0, 11], [-60, -2.7, 0.8, 17.4, 11], [-52, -3.05, 1.6, 15.9, 9]]; for (const [z, y, a, b, n] of rows) for (let i = 0; i < n; i++) at(a + ((b - a) * (i + 0.5 + (r() - 0.5) * 0.7)) / n, z + r() * 1.5, y + (r() - 0.5) * 0.45);
    const m = this.ctx.own(perStage(worldMaterial({ head: '//VAL', frag: 'if (uNight.x > .02) { C = shine(vCol.rgb * (.88 + .24 * nz.r), N, W); shadeOf = 0.; tone *= .3; fog = 0.; }' }), '//VAL', '', '')); this.valley = this.ctx.add(g, { material: m, shadow: false });
    // the windows: one quad each, bright as its number says
    const w = new Geo(251); w.paint({ kind: 'emissive', word: 63, line: 'thin', color: '#ffcf70' }); HOUSES.forEach(([x, y, z], i) => { const p = w.quad([x - 0.17, y - 0.19, z], [x + 0.17, y - 0.19, z], [x + 0.17, y + 0.19, z], [x - 0.17, y + 0.19, z]); for (let v = p.v0; v < p.v1; v++) { w.uvs[v * 2] = i; } const q = w.quad([x - 0.95, y - 0.95, z - 0.02], [x + 0.95, y - 0.95, z - 0.02], [x + 0.95, y + 0.95, z - 0.02], [x - 0.95, y + 0.95, z - 0.02]); for (let v = q.v0; v < q.v1; v++) w.uvs[v * 2] = i + 100; });
    const wm = this.ctx.own(perStage(worldMaterial({ head: '//WIN', uniforms: this.win, vert: 'vWin = uv.x; { int wi = int(mod(uv.x, 100.) + .5); float on = uWin[wi / 4][wi - (wi / 4) * 4]; vOn = on; if (uv.x > 99.5) wp.z -= 400. * step(on, 99.); }', frag: 'C = mix(vec3(.20, .20, .34), shine(vec3(1.25, .92, .46), N, W), vOn); lum *= min(vOn, 1.); shadeOf = 0.; tone = 0.; fog = 0.;' }), '//WIN', 'out float vWin; out float vOn; uniform vec4 uWin[10];', 'in float vWin; in float vOn;')); this.ctx.add(w, { material: wm, shadow: false });
  }
  lit(i: number, k: number): void { this.win.uWin.value[i % 40] = k; }
}
export { rng };
