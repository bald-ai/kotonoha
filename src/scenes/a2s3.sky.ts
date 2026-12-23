/**
 * What hangs over the river: paper clouds that open, stars, and the real moon. The moon is the same cut-out as the one on the stage, eight times
 * as big, and it does what the one on the stage does: it is bitten, it blushes, it opens an eye.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { CAST } from '../game/theatre/cast';
import { Cut, type CutDef } from '../game/theatre/cut';
import { bitten, Bites } from '../game/theatre/moon';
import { Wardrobe } from '../game/theatre/extras';
import type { Show } from '../game/theatre/show';
import { cloudShape, curls } from '../game/theatre/scenery';
import { rng } from '../kit/geo';
import type { Glows } from './a2s3.crowd';
import { AT } from './a2s3.plan';

const z = (m: number): number => Math.round(m / 0.014);
/** x, y, size, depth, and where it goes when the sky opens. */
const CLOUDS: readonly (readonly [number, number, number, number, number, number])[] = [[-30, 19.0, 10.5, -58, -5, 0.4], [-9, 23.5, 8.5, -61, -10, 1.5], [11, 18.8, 9.0, -59, -23, 3.2], [26, 13.2, 9.5, -56, 26, 0.5], [42, 21.5, 9.0, -60, 9, 0.5], [2, 14.0, 6.0, -62, -26, 0.2], [31, 20.5, 7.5, -62, 20, 3.0]];
const DEF: CutDef = {
  id: 'clouds', w: 90, h: 30, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {},
  pieces: CLOUDS.map(([x, y, s, d], i) => ({ id: `c${i}`, at: [x, y] as const, z: z(d), p: cloudShape(x, y, s), c: ['#b4c2d6', '#a3b4cc', '#c0ccdd'][i % 3], part: (i % 4) as 0 | 1 | 2 | 3, deco: curls(x, y, s, '#7f93b2') })),
};
/** Big things far away: one broad wash over all of it instead of the grain of a sheet at arm's length. */
const FAR_WASH = 'nf = textureLod(uNoise, W.xy * .026 + .31, 0.); nz = textureLod(uNoise, W.xy * .011 + .7, 0.);';
const STAR_V = /* glsl */ `
precision highp float; in vec3 position; in vec4 iP; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec4 uStar; out vec2 vP; out float vA, vDep;
void main() { vec4 v = viewMatrix * vec4(iP.xyz, 1.); vDep = -v.z - .5; float s = fract(iP.w * 7.13), tw = .62 + .38 * sin(uTime * (.9 + 2. * s) + iP.w * 50.), d = distance(iP.xy, uStar.yz); vA = uStar.x * tw * smoothstep(9., 15., d + 9. * (1. - uStar.w)); v.xy += position.xy * (.16 + .34 * s * s); vP = position.xy; gl_Position = projectionMatrix * v * step(.01, vA); }`;
const STAR_F = `precision highp float;` + FX_HIDE + /* glsl */ `in vec2 vP; in float vA, vDep; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() { if (hiddenAt(vDep)) discard; vec2 a = abs(vP); float k = smoothstep(1., .0, a.x + a.y) * .35 + smoothstep(.30, .05, a.x * a.y * 14. + max(a.x, a.y) * .32); k *= smoothstep(1., .7, max(a.x, a.y)) * vA * uNight.x; o = vec4(vec3(1., .95, .80) * k, 0.); }`;
const BEAM_V = /* glsl */ `
precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uRay; out vec2 vP; out float vDep;
void main() { vec3 a = vec3(-11.5, 21., -6.), b = vec3(.3, -.55, 5.7), c = mix(b, a, position.y); c.x += position.x * mix(2.9, .9, position.y); vP = position.xy; vec4 v = viewMatrix * vec4(c, 1.); vDep = -v.z; gl_Position = projectionMatrix * v * step(.004, uRay.x); }`;
const BEAM_F = `precision highp float;` + FX_HIDE + /* glsl */ `in vec2 vP; in float vDep; uniform vec4 uRay; uniform float uTime; layout(location = 0) out vec4 o;
void main() { if (hiddenAt(vDep)) discard; float e = smoothstep(1., .55, abs(vP.x)), dust = .82 + .18 * sin(vP.x * 9. + uTime * .5) * sin(vP.y * 23. - uTime * .3), a = uRay.x * e * dust * mix(.62, .22, vP.y) * smoothstep(0., .03, vP.y + .02); o = vec4(vec3(1., .90, .55) * a, a * .55); }`;

export class Heaven {
  readonly moon: Cut;
  readonly bites = new Bites();
  readonly clouds: Cut;
  /** Whatever the moon on the stage has eaten shows on this one, too. */
  readonly wear: Wardrobe;
  /** 0 = overcast .. 1 = open. */
  open = 0;
  /** 0 = behind the hills .. 1 = in its place. */
  up = 1;
  /** How bright the moon is, 0..1. */
  light = 0;
  /** Extra size while it comes home. */
  size = 1;
  /** Where it flies on its own (the moment); null = its place. */
  at: { x: number; y: number; z: number } | null = null;
  private readonly star = new Vector4(0, AT.moon[0], AT.moon[1], 1);
  private readonly ray = new Vector4(0, 0, 0, 0);
  private readonly halo: number; private readonly halo2: number;
  private stars_ = 0; private t = 0;
  constructor(ctx: SceneCtx, readonly o: { night: number; moon: number; glows: Glows }) {
    const face = { ...bitten(this.bites), surface: `${FAR_WASH} emit = .62 * uNight.x;` };
    this.moon = new Cut(CAST.tsuki, { word: o.moon, material: face, block: 55 }); ctx.scene.add(this.moon.puppet.mesh); this.moon.eye = 0; this.moon.blinks = true; this.moon.show();
    this.moon.pose = (c) => { const t = c.j.thread; t.sx = t.sy = t.sz = 0; };
    this.wear = new Wardrobe({ word: o.moon }); for (const p of this.wear.sheets) ctx.scene.add(p.mesh);
    this.clouds = new Cut(DEF, { word: 0, line: 'normal', block: 54, material: { surface: FAR_WASH } }); ctx.scene.add(this.clouds.puppet.mesh); this.clouds.stiff = 1; this.clouds.show(); this.clouds.snap(); const cj = CLOUDS.map((_, i) => this.clouds.j[`c${i}`]); this.clouds.pose = () => { const e = this.open * this.open * (3 - 2 * this.open); for (let i = 0; i < CLOUDS.length; i++) { const q = CLOUDS[i], j = cj[i]; j.x = q[4] * e + 0.7 * Math.sin(this.t * 0.05 + i * 1.7); j.y = q[5] * e; } };
    const g = new InstancedBufferGeometry(), r = rng(31), n = 110, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([r.range(-52, 62), 8 + 30 * Math.pow(r(), 0.8), -79, r()], i * 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const stars = new Mesh(g, ctx.own(fxMaterial(STAR_V, STAR_F, { uTime: U.uTime, uStar: { value: this.star }, uNight: U.uNight, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); stars.frustumCulled = false; ctx.mesh(stars, 'fx');
    const b = new InstancedBufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); b.instanceCount = 1;
    const beam = new Mesh(b, ctx.own(fxMaterial(BEAM_V, BEAM_F, { uTime: U.uTime, uRay: { value: this.ray }, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); beam.frustumCulled = false; ctx.mesh(beam, 'fx');
    this.halo = o.glows.add(); this.halo2 = o.glows.add();
    ctx.onUpdate((dt) => { stars.visible = this.star.x > 0.01; beam.visible = this.ray.x > 0.01; this.update(dt); }); this.update(0);
  }
  /** Stars, 0..1. */
  set stars(k: number) { this.stars_ = k; }
  /** One ray of sun through the clouds, onto the front row. */
  set sunbeam(k: number) { this.ray.x = k; } get sunbeam(): number { return this.ray.x; }
  private mx = 0; private my = 0; private ms = 1;
  /** The moon outside does what the one on the stage does: rises when it rises, looks where it looks, blushes, sleeps. null = by itself again. */
  mirror(s: Show | null, dt: number): void {
    const a = s?.cuts.get('tsuki'), m = this.moon, f = 1 - Math.exp(-dt * 7), on = !!a?.visible; const tx = on ? Math.max(-6, Math.min(5, a!.x * 0.9)) : 0, ty = on ? Math.max(-3, Math.min(6, (a!.y + a!.lift - (a!.def.hover ?? 0)) * 3)) : 0, ts = on ? Math.max(0.6, Math.min(1.2, a!.sizeNow)) : 1;
    this.mx += (tx - this.mx) * f; this.my += (ty - this.my) * f; this.ms += (ts - this.ms) * f; if (!on) return;
    m.eye = a!.eye; m.jaw = a!.jaw; m.joy = a!.joy; m.scared = a!.scared; m.asleep = a!.asleep; m.dir = a!.dir; m.spin = a!.spin * 0.6;
  }
  private lit = -1; private was = new Vector4();
  update(dt: number): void {
    this.t += dt; this.star.x += (this.stars_ - this.star.x) * (1 - Math.exp(-dt * 1.5)); this.star.w = this.light;
    const m = this.moon, p = this.at, e = this.up * this.up * (3 - 2 * this.up), x = p ? p.x : AT.moon[0] - 5 * (1 - e) + this.mx, y = p ? p.y : AT.moon[1] - (1 - e) * 21 + this.my, zz = p ? p.z : AT.moon[2];
    m.size = MOON_SIZE * this.size * (p ? 1 : this.ms); m.x = x; m.y = y - 0.68 * m.size; m.z = zz; m.carried = true; m.update(dt); this.clouds.update(dt); this.bites.of = m; this.bites.update(dt); this.wear.update(dt);
    if (this.lit !== this.light || this.was.x !== x || this.was.y !== y || this.was.w !== m.size) { this.lit = this.light; this.was.set(x, y, zz, m.size); const R = m.size * 0.66; this.o.glows.set(this.halo, x, y, zz - 0.5, R * 3.4, 0.42 * this.light, 0.95, 0.88, 0.68); this.o.glows.set(this.halo2, x, y, zz + 0.5, R * 1.7, 0.30 * this.light, 1, 0.93, 0.75); }
  }
}
export const MOON_SIZE = 9.4;
