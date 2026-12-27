/**
 * The bamboo. A white wall of upright lines; when 竹 is in the ring it opens like the curtain of a theatre, each stem knocking against the next.
 *
 *   wood.part   0 = closed .. 1 = open              wood.beat   a drum has been hit: the whole wood gives way for a moment
 *   wood.stem(i) of the thirteen near ones: .shake(k) · .fur 0..1 · .here 0..1 (0 = pon, gone)
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type InstancedMesh } from 'three';
import { FX_HIDE } from '../core/look';
import { depthMaterial, fxMaterial, U, worldMaterial, type WorldMaterialOptions } from '../core/materials';
import type { Placement, SceneCtx } from '../core/scene';
import { Geo, rng, smoothstep, type V2, type V3 } from '../kit/geo';
import { CURTAIN_Z, GAP_X, HILL, land, STEMS } from './a2d.plan';

const JADE = ['#86c08c', '#6fb0ab', '#a9c47c'] as const, NODE = ['#477f60', '#3d7a80', '#6d8a44'] as const, POWDER = ['#e2f0cf', '#d3ecec', '#eef2c6'] as const, BLADE = ['#86bd7c', '#6fb091', '#a8c670', '#4f9680'] as const;

/** One stem of 14 m: rings with a dark line and a breath of white powder under it; branches in twos, blades in threes and fives. */
export function culm(g: Geo, o: { seed: number; h?: number; r?: number; joints?: number; sides?: number; look: number; leaves: number; low?: number; word: number; line?: 'thin' | 'normal' | 'bold' }): void {
  const R = rng(o.seed), H = o.h ?? 14, r0 = o.r ?? 0.085, J = o.joints ?? 16, S = o.sides ?? 7, id = g.newId(), base = JADE[o.look], node = NODE[o.look], pow = POWDER[o.look], arc = R.range(0.10, 0.22) * R.sign();
  const y = (i: number): number => H * Math.pow(i / J, 0.94), mid = (h: number): V2 => { const t = h / H; return [arc * H * 0.12 * t * t * t, arc * H * 0.05 * t * t]; }, rad = (h: number): number => r0 * (1 - 0.72 * Math.pow(h / H, 1.4));
  const s = g.begin({ kind: 'matte', color: base, word: o.word, id, line: o.line ?? 'normal' }); const rings: number[] = [];
  const ring = (h: number, k: number, col: string): void => { g.paint({ color: col }); void s; const [mx, mz] = mid(h), rr = rad(h) * k, v0 = g.nv; g.begin({ kind: 'matte', color: col, word: o.word, id, line: o.line ?? 'normal', sway: 0.10 * (h / H) ** 2 }); for (let i = 0; i < S; i++) { const a = (i / S) * 6.2832; g.v(mx + Math.sin(a) * rr, h, mz + Math.cos(a) * rr); } rings.push(v0); };
  for (let i = 0; i <= J; i++) { const h = y(i); if (i) { ring(h - 0.13, 0.97, base); ring(h - 0.025, 1.04, pow); ring(h, 1.17, node); } if (i < J) ring(h + 0.035, i ? 0.96 : 1.15, i ? node : base); }
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < S; i++) { const a = rings[k - 1] + i, b = rings[k - 1] + ((i + 1) % S), c = rings[k] + i, d = rings[k] + ((i + 1) % S); g.q(a, b, d, c); }
  g.end(s);
  // branches: they only begin where a person cannot reach
  for (let i = 0; i < o.leaves; i++) {
    const h = y(Math.round(J * 0.28) + (i % Math.max(1, J - Math.round(J * 0.28)))) + 0.02, H0 = o.low ?? 4.2; if (h < H0) continue; const e = i % 2 ? 1 : -1, a = R.range(-0.7, 0.7) + (e > 0 ? 0 : Math.PI), l = R.range(0.9, 1.9) * (1 - 0.35 * h / H), [mx, mz] = mid(h), c = Math.cos(a), q = Math.sin(a) * 0.7, up = R.range(0.25, 0.7), col = BLADE[R.int(0, 3)], lid = g.newId();
    const at = (t: number): V3 => [mx + c * l * t, h + l * up * t - 0.42 * l * t * t, mz + q * l * t], sw = 0.35;
    g.tube([at(0), at(0.45), at(1)], 0.012, { sides: 3, kind: 'matte', color: node, word: o.word, id, line: 'thin', sway: 0.15, caps: false });
    for (let b = 0; b < 6; b++) { const t = 0.30 + 0.70 * (b / 5), p = at(t), L = R.range(0.34, 0.60), th = R.range(-0.75, 0.75) + c * 0.55, w = L * 0.105, dx = Math.sin(th), dy = -Math.cos(th), dz = R.range(-0.25, 0.35), n: V3 = [-dy * w, dx * w, 0.02];
      const m: V3 = [p[0] + dx * L * 0.42, p[1] + dy * L * 0.42, p[2] + dz * L * 0.42], z: V3 = [p[0] + dx * L, p[1] + dy * L, p[2] + dz * L];
      g.quad(p, [m[0] + n[0], m[1] + n[1], m[2] + n[2]], z, [m[0] - n[0], m[1] - n[1], m[2] - n[2]], { double: true, kind: 'matte', color: col, word: o.word, id: lid, line: 'thin', sway: sw }); }
  }
}

/** The bow, the curtain, the beat. c = foot of the stem. */
const SWING = /* glsl */ `
uniform vec4 uWood;     // how far the curtain is open, beat, gust, time of the beat
vec3 swing(vec3 p, vec3 c, float seed) {
  float h = max(p.y, 0.), s = c.x < ${GAP_X.toFixed(2)} ? -1. : 1.;
  if (c.z > 1.6) {
    float d = abs(c.x - ${GAP_X.toFixed(2)}), k = clamp(uWood.x * 2.1 - d * .085, 0., 1.); k = k * k * (3. - 2. * k);
    float goal = s < 0. ? -6.9 - 3.6 * seed : 10.4 + 4.2 * seed, go = goal - c.x; if (go * s < 0.) go = 0.;
    float m = sin(k * 3.1416); p.x += go * k + s * (m * (.35 + .030 * h * h) + k * .0065 * h * h); p.z += k * (seed - .35) * 1.5;
  }
  p.x += (uWood.y * .0048 * sin(c.x * .55 + uWood.w) + uWood.z * .006) * h * h * .55; return p;
}`;
const NEAR = /* glsl */ `
{ vec3 c = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float seed = fract(sin(c.x * 12.9898 + c.z * 4.1) * 437.5453); wp = swing(wp, c, seed); }`;
/** uStem: shake, fur, here, asleep and breathing. */
const PLATED = (n: number): string => /* glsl */ `
{ vec3 c = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; int i = int(iaux.w / 5. + .5); vec4 S = uStem[i]; float h = max(wp.y, 0.), seed = fract(sin(c.x * 12.9898 + c.z * 4.1) * 437.5453);
  vec2 r = wp.xz - c.xz; float fat = 1. + S.w * .055 * sin(uTime * .95 + seed * 6.3) * exp(-(h - 1.) * (h - 1.) * .6) + S.y * (.75 + .55 * sin(h * 23. + r.x * 60.)) * step(length(r), .3) * smoothstep(7., 5., h);
  wp.xz = c.xz + r * fat; wp.x += S.x * h * h * .010 * sin(uTime * 26.) + S.x * .05 * sin(h * 1.7 + uTime * 19.); wp = swing(wp, c, seed);
  if (S.z < .999) { wp.y = c.y + (wp.y - c.y) * S.z * S.z; wp.xz = c.xz + (wp.xz - c.xz) * (1. + 2.2 * S.z * (1. - S.z)); if (S.z < .02) wp = vec3(0., -60., 0.); } }`;

/** Before the wood has its word: mist lies between the stems and wanders. They come down out of the crowns and are hardly a line where they reach the ground: still a fence, but the stall stands in front of bare paper. */
const MIST = /* glsl */ `
{ float open_ = vRev.w - distance(W, vRev.xyz) > 0. ? abs(vRevX.x) : 0., blank = 1. - smoothstep(.25, .9, open_);
  if (blank > 0.) { float m = textureLod(uNoise, vec2(W.x * .028 + uTime * .005, W.y * .045 - uTime * .0012), 0.).r; fog = max(fog, blank * .84 * smoothstep(5.0, 1.5, W.y + (m - .5) * 5.)); } }`;

/** Moonlight between the stems: bars that slant down through the air, and where each of them ends a pale pool lies on the moss. x, z of the pool, width, how far it leans. */
const BEAMS: readonly (readonly [x: number, z: number, w: number, lean: number, k: number])[] = [[-1.7, -2.6, 1.5, 3.3, 1], [3.6, -5.4, 2.1, 3.0, 0.9], [7.6, -2.0, 1.2, 3.4, 0.8], [-6.0, -6.4, 1.8, 2.8, 0.8], [0.9, -7.6, 1.0, 2.9, 0.7], [9.6, -6.6, 1.3, 3.0, 0.7], [4.4, 0.6, 1.1, 3.6, 0.75], [-3.4, 1.2, 1.0, 3.5, 0.6]];
const BEAM_V = /* glsl */ `
precision highp float; in vec3 position; in vec4 iP; in vec2 iQ; uniform mat4 viewMatrix, projectionMatrix; out vec2 vP; out float vDep; out vec2 vK;
void main() { vec3 w; float flat_ = position.z; vP = position.xy; vK = vec2(iQ.y, flat_);
  if (flat_ > .5) w = vec3(iP.x + position.x * iP.z * 1.75, .14, iP.y - position.y * iP.z * 1.05); else { float h = (position.y * .5 + .5) * 11.; w = vec3(iP.x + position.x * iP.z * (.62 + .035 * h) + iQ.x * h * .11, .05 + h, iP.y - h * .16); }
  vec4 v = viewMatrix * vec4(w, 1.); vDep = -v.z - .05; gl_Position = projectionMatrix * v; }`;
const BEAM_F = `precision highp float;` + FX_HIDE + /* glsl */ `in vec2 vP; in float vDep; in vec2 vK; uniform float uTime; uniform float uOn; uniform sampler2D uNoise; layout(location = 0) out vec4 o;
void main() { if (uOn < .004 || hiddenAt(vDep)) discard; float a;
  if (vK.y > .5) { float n = texture(uNoise, vP * .16 + vK.x * 3.).r, r = length(vP) + (n - .5) * .42; a = smoothstep(1., .25, r); a *= a * .20; }
  else { float y = vP.y * .5 + .5, n = texture(uNoise, vec2(vP.x * .20 + uTime * .006 + vK.x * 7., vP.y * .035)).r, e = 1. - abs(vP.x); a = smoothstep(0., .55, e) * (.35 + 1.1 * smoothstep(.32, .68, n)) * smoothstep(.0, .10, y) * smoothstep(1., .45, y) * .125; }
  o = vec4(vec3(.70, .93, .90) * a * vK.x * uOn, 0.); }`;

export class Wood {
  /** How much moonlight falls through the crowns. */ readonly beams = { value: 0 };
  readonly u = { value: new Float32Array([0, 0, 0, 0]) }; readonly stems = { value: new Float32Array(STEMS.length * 4) }; readonly near: InstancedMesh[] = []; plated!: InstancedMesh;
  private readonly kick = new Float32Array(STEMS.length);
  constructor(readonly ctx: SceneCtx, readonly word: number) { for (let i = 0; i < STEMS.length; i++) { this.stems.value[i * 4 + 2] = 1; this.stems.value[i * 4 + 3] = 1; } }
  get part(): number { return this.u.value[0]; } set part(k: number) { this.u.value[0] = k; this.ctx.app.shadows.dirty = true; }
  /** The gust that runs through it. */ get gust(): number { return this.u.value[2]; } set gust(k: number) { this.u.value[2] = k; }
  beat(k = 1): void { this.u.value[1] = Math.min(2.2, this.u.value[1] + k); this.u.value[3] += 1.9; }
  shake(i: number, k = 1): void { this.kick[i] = Math.max(this.kick[i], k); }
  fur(i: number, k: number): void { this.stems.value[i * 4 + 1] = k; }
  here(i: number, k: number): void { this.stems.value[i * 4 + 2] = k; this.ctx.app.shadows.dirty = true; }

  async build(): Promise<void> {
    const { ctx, word } = this, R = rng(7), own = (vert: string, more: WorldMaterialOptions = {}): [WorldMaterialOptions] => [{ inst: true, uniforms: { uWood: this.u as never, ...more.uniforms }, head: SWING + (more.head ?? ''), vert, ...(more.surface ? { surface: more.surface } : {}) }];
    // ── two kinds of stems for everything that stands about: the curtain, the sides, the far wood behind the hill
    const lists: Placement[][] = [[], [], []], put = (x: number, z: number, k: number, o: Partial<Placement> = {}): void => { lists[k].push({ at: [x, land(x, z) - 0.05, z], yaw: R.range(0, 6.28), scale: R.range(0.86, 1.18), ...o }); };
    for (let i = 0; i < 74; i++) { const x = -14.6 + (i / 73) * 33 + R.range(-0.16, 0.16), row = i % 3; put(x, CURTAIN_Z - row * 0.62 + R.range(-0.2, 0.2), i % 5 === 0 ? 1 : i % 2, { bright: [1.06, 0.95, 0.86][row] }); }
    // the sides of the clearing: dark and close
    for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1, t = R(), z = 1.0 - t * 15, x = e < 0 ? -9.0 - t * 3.0 - R.range(0, 3.2) : 12.6 + t * 2.6 + R.range(0, 3.2); if (e > 0 && z > -1.5) continue; put(x, z, i % 3 ? 0 : 1, { bright: R.range(0.70, 0.95) }); }
    // behind the hill, left and right of the moon
    for (let i = 0; i < 46; i++) { const e = i % 2 ? 1 : -1, x = HILL.x + e * (6.2 + Math.pow(R(), 0.8) * 19), z = -19.5 - R.range(0, 9); put(x, z, 2, { scale: R.range(0.9, 1.25), bright: R.range(0.75, 1.05) }); }
    // and a few that dare to stand in front of it
    for (const [x, z, k] of [[-3.3, -20.4, 0.9], [-2.2, -22.5, 0.75], [6.9, -21.2, 0.85], [8.3, -19.6, 1.05]] as const) put(x, z, 2, { scale: k, bright: 0.8 });
    for (const [k, l] of lists.entries()) {
      const g = ctx.geo(310 + k); culm(g, k < 2 ? { seed: 11 + k * 5, look: k, leaves: 10, word, r: 0.092, joints: 12, sides: 6, low: 4.6 } : { seed: 31, look: 1, leaves: 8, word, joints: 10, sides: 5, r: 0.105, line: 'thin', low: 5.5 }); await ctx.breathe();
      const [o] = own(NEAR, { surface: MIST }), m = ctx.instances(g, l, { material: ctx.own(worldMaterial(o)), ...(k < 2 ? { depth: ctx.own(depthMaterial(o)) } : { shadow: false }) }); m.frustumCulled = false; m.name = `bamboo ${k}`; this.near.push(m); await ctx.breathe();
    }
    // ── the thirteen with plates. Their bark can stand on end
    { const g = ctx.geo(315); culm(g, { seed: 23, look: 0, leaves: 10, word, r: 0.105, joints: 14, sides: 8, low: 4.4, line: 'bold' });
      const [o] = own(PLATED(STEMS.length), { head: `uniform vec4 uStem[${STEMS.length}];`, uniforms: { uStem: this.stems as never }, surface: MIST });
      this.plated = ctx.instances(g, STEMS.map(([x, z], i) => ({ at: [x, land(x, z) - 0.05, z] as V3, yaw: i * 1.7, scale: 1 + 0.10 * Math.sin(i * 2.3), bright: 1 + 0.08 * Math.sin(i * 1.3) })), { material: ctx.own(worldMaterial(o)), depth: ctx.own(depthMaterial(o)) }); this.plated.frustumCulled = false; this.plated.name = 'stems'; }
    { const g = new InstancedBufferGeometry(), q = [-1, -1, 1, -1, 1, 1, -1, 1], v: number[] = []; for (const f of [0, 1]) for (let i = 0; i < 4; i++) v.push(q[i * 2], q[i * 2 + 1], f); g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
      g.setAttribute('iP', new InstancedBufferAttribute(new Float32Array(BEAMS.flatMap(([x, z, w]) => [x, z, w, 0])), 4)); g.setAttribute('iQ', new InstancedBufferAttribute(new Float32Array(BEAMS.flatMap(([, , , l, k]) => [l, k])), 2)); g.instanceCount = BEAMS.length;
      const m = new Mesh(g, ctx.own(fxMaterial(BEAM_V, BEAM_F, { uTime: U.uTime, uNoise: U.uNoise, uOn: this.beams, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; m.name = 'moonbeams'; ctx.mesh(m, 'fx'); }
    ctx.onUpdate((dt) => { const u = this.u.value; u[1] *= Math.exp(-dt * 5.2); const s = this.stems.value; for (let i = 0; i < this.kick.length; i++) { this.kick[i] = this.kick[i] < 0.004 ? 0 : this.kick[i] * Math.exp(-dt * 3.6); s[i * 4] = this.kick[i]; } });
  }
}
void smoothstep;
