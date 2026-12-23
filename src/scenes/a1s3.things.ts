/**
 * I-3, things that move: the stone that goes up with her, the staff he forgets to hold, what comes up when she plants the wrong word,
 * the small 休 休 休 over a sleeping head, moss and mushrooms under two trees that have found each other.
 */
import { InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, Vector2, Vector3, Vector4, type IUniform } from 'three';
import type { Courier } from '../chars';
import type { Placement, SceneCtx } from '../core/scene';
import { FX_HIDE } from '../core/look';
import { depthMaterial, fxMaterial, U, worldMaterial } from '../core/materials';
import { ease } from '../core/ease';
import { INK_READ, INK_TILE, NOISE } from '../ink/glsl';
import { ink } from '../ink/app';
import { CH_ALWAYS, circle, clamp, curve, Geo, rng, TAU, type V3 } from '../kit/geo';
import { lookingStone } from '../kit/arch';
import { Leaves, leafMaterial, Nature, PAL } from '../kit/nature';
import { pad } from '../kit/nature/trees';
import { AT, Y } from './a1s3.plan';
import { staffModel } from './a1s3.guard';

const over = (k: number, s = 1.9): number => { const t = clamp(k, 0, 1) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };

// ───────────────────────────────────────────────────────────── the stone that goes up

/** The looking stone at the top of the stairs. One day a tree stands up under it. Its trunk and its crown wait in the ground. */
export class Lift {
  private readonly parts: Mesh[];
  /** Height of the ground it lies on now. Her feet are 0.12 higher. */
  constructor(private readonly ctx: SceneCtx, word: number) {
    const g = ctx.geo(71), r = rng(12), bark = '#6a4338', heart = ['#bf4128', '#d9672f', '#c94b2b'];
    lookingStone(g, { r: 1.02, line: 'use', seed: 8 });
    const id = g.newId(), crown = g.newId();
    g.tube(curve([[0.1, -6.6, 0], [0.18, -4.2, 0.05], [-0.10, -2.2, 0], [0, -0.2, 0]], 12), (t) => 0.30 * (1.3 - 0.5 * t), { sides: 9, color: bark, kind: 'wood', word, id });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, c = Math.cos(a), s = Math.sin(a); g.tube([[0, -1.5, 0], [c * 0.62, -1.05, s * 0.62], [c * 1.28, -0.46, s * 1.28]], (t) => 0.13 * (1 - 0.55 * t), { sides: 5, color: bark, kind: 'wood', word, id }); }
    const l = new Leaves(), C = PAL.maple.autumn;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, c: V3 = [Math.cos(a) * 1.34, -0.50 - (i % 3) * 0.10, Math.sin(a) * 1.34], R = 0.62 + 0.12 * r();
      pad({ g } as Nature, c, R, 0.34, R * 0.94, { color: heart[i % 3], id: crown, lobes: 5, seed: i, sway: 0.06, low: 0.42, nu: 9 });
      for (let k = 0; k < 13; k++) { const b = r() * TAU, v = r.range(-0.3, 0.9), e = Math.sqrt(1 - v * v), x = Math.cos(b) * e, z = Math.sin(b) * e; l.add([c[0] + x * R, c[1] + v * 0.35, c[2] + z * R], r.range(0.11, 0.18), { shape: 'maple', color: C[Math.floor(clamp(v * 0.7 + r() * 0.3, 0, 0.99) * C.length)], rot: r() * TAU, thin: r() * 0.3, normal: [x, v + 0.4, z], sway: 0.1, word }); }
    }
    const crownPaint = ctx.own(leafMaterial());
    this.parts = [ctx.prop(g), ctx.prop(l.bake(), { material: crownPaint, shadow: false })];
    for (const p of this.parts) p.position.set(AT.lift[0], Y.terrace, AT.lift[2]);
    this.parts[1].visible = false;
  }
  /** Where it is now, for clicks. */
  get at() { return this.parts[0].position; }
  get y(): number { return this.parts[0].position.y; }
  set y(v: number) { for (const p of this.parts) p.position.y = v; this.parts[1].visible = v > Y.terrace + 0.3; this.ctx.app.shadows.dirty = true; }
}

// ───────────────────────────────────────────────────────────── the staff

/** Leans on the tree, slides, clacks, lies. Seen from the mossy stone it is the line at the foot of 木: 本. */
export class Staff {
  readonly mesh: Mesh;
  private readonly ctx: SceneCtx;
  /** Where its foot stands, and which way it falls: across the foot of the tree as seen from the mossy stone. */
  private static readonly view = Math.atan2(AT.secret[0] - AT.ringG[0], AT.secret[2] - AT.ringG[2]);
  static readonly along = Staff.view;
  static readonly foot: V3 = [AT.ringG[0] + Math.sin(Staff.view) * 0.92 + Math.cos(Staff.view) * 1.62, 0.03, AT.ringG[2] + Math.cos(Staff.view) * 0.92 - Math.sin(Staff.view) * 1.62];
  constructor(ctx: SceneCtx) { this.ctx = ctx; const g = ctx.geo(9); staffModel(g).paint({ word: CH_ALWAYS }); this.mesh = ctx.prop(g); this.mesh.visible = false; }
  /** tilt: 0 = upright, PI / 2 = on the ground. */
  private pose(tilt: number, y = 0): void { const m = this.mesh, F = Staff.foot; m.visible = true; m.rotation.set(0, Staff.along, tilt); m.position.set(F[0], F[1] + y, F[2]); this.ctx.app.shadows.dirty = true; }
  lean(): void { this.pose(0.44); }
  lie(): void { this.pose(Math.PI / 2 - 0.055, 0.17); }
  /** It thinks about it. Then it goes. `clack` at every bounce. */
  async slide(clack: (hard: number) => void): Promise<void> {
    const c = this.ctx, end = Math.PI / 2 - 0.055;
    await c.tween(0.9, (k) => this.pose(0.44 + 0.10 * k * k + 0.012 * Math.sin(k * 40) * (1 - k)), ease.linear);
    await c.tween(0.42, (k) => this.pose(0.54 + (end - 0.54) * k * k * k, 0.17 * k), ease.linear); clack(1);
    await c.tween(0.26, (k) => this.pose(end - 0.10 * Math.sin(k * Math.PI), 0.17), ease.linear); clack(0.45);
    await c.tween(0.16, (k) => this.pose(end - 0.03 * Math.sin(k * Math.PI), 0.17), ease.linear); clack(0.2); this.lie();
  }
}

// ───────────────────────────────────────────────────────────── the wrong words, planted

/** 月 and 日 grow like flowers: a stem, and at its end the moon. 山 is a molehill with ambitions. */
export class Sprouts {
  private readonly stem: Mesh; private readonly moon: Mesh; private readonly sun: Mesh; private readonly hill: Mesh; private readonly tree: Mesh;
  constructor(private readonly ctx: SceneCtx) {
    const s = ctx.geo(3); s.tube(curve([[0, -0.05, 0], [0.10, 0.6, 0.02], [-0.07, 1.4, 0], [0, 2.2, 0]], 14), (t) => 0.035 * (1.25 - 0.6 * t), { sides: 6, color: '#4d8a5c', kind: 'foliage', word: CH_ALWAYS }); for (const [y, d] of [[0.62, 1], [1.12, -1]] as const) s.plate([[0, 0], [0.16 * d, 0.10], [0.36 * d, 0.13], [0.20 * d, 0.02]], 0.015, { color: '#5d9c66', kind: 'foliage', word: CH_ALWAYS }).move(0.05, y, 0);
    const disc = (col: string, hot: string, rays: number) => { const g = ctx.geo(4); g.extrude(circle(0.56, 30), 0.05, { color: col, kind: 'emissive', word: CH_ALWAYS, bevel: 0.015 }).rotX(Math.PI / 2); for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU; g.plate([[-0.07, 0.66], [0.07, 0.66], [0.02, 0.86], [-0.02, 0.86]], 0.03, { color: hot, kind: 'emissive', word: CH_ALWAYS }).rotZ(a); } return g; };
    const m = disc('#f7e7ad', '#f7e7ad', 0); m.extrude(circle(0.10, 12), 0.02, { color: '#ead48c', kind: 'emissive', word: CH_ALWAYS }).rotX(Math.PI / 2).move(-0.18, 0.15, 0.035); m.extrude(circle(0.065, 12), 0.02, { color: '#ead48c', kind: 'emissive', word: CH_ALWAYS }).rotX(Math.PI / 2).move(0.16, -0.20, 0.035);
    const h = ctx.geo(6); h.lathe([[1.05, 0], [0.98, 0.32], [0.86, 0.74], [0.78, 0.98], [0, 1.02]], { sides: 11, crease: 30, color: '#8d8676', kind: 'rock', word: CH_ALWAYS }).noise(0.05, 2.1, 4);
    this.stem = ctx.prop(s); this.moon = ctx.prop(m, { shadow: false }); this.sun = ctx.prop(disc('#e0532f', '#ef8b3c', 11), { shadow: false }); this.hill = ctx.prop(h);
    // the pine that every painted mountain has: crooked, on the left, a little too big
    const t = ctx.geo(7), id = t.newId(); t.tube(curve([[0, -0.1, 0], [-0.10, 0.22, 0.02], [0.05, 0.45, 0], [-0.16, 0.70, 0.02], [-0.30, 0.86, 0.04]], 12), (k) => 0.045 * (1.25 - 0.8 * k), { sides: 6, color: '#5b3b30', kind: 'wood', word: CH_ALWAYS }); t.tube([[0.03, 0.42, 0], [0.20, 0.50, 0.03], [0.38, 0.50, 0.05]], (k) => 0.024 * (1.2 - 0.6 * k), { sides: 5, color: '#5b3b30', kind: 'wood', word: CH_ALWAYS });
    for (const [x, y, r] of [[-0.32, 0.90, 0.30], [0.38, 0.54, 0.22], [-0.24, 0.50, 0.18]] as const) pad({ g: t } as Nature, [x, y, 0.04], r, 0.11, r * 0.8, { color: '#2f7461', id, lobes: 5, seed: r * 9, sway: 0.05, low: 0.4, nu: 9 }); t.all().paint({ word: CH_ALWAYS });
    this.tree = ctx.prop(t); this.hide();
  }
  private hide(): void { for (const m of [this.stem, this.moon, this.sun, this.hill, this.tree]) m.visible = false; }
  /** On the left slope of the small hill, for as long as it poses. */
  async pine(seconds: number): Promise<void> {
    const c = this.ctx, t = this.tree, put = (k: number) => { t.visible = k > 0.01; t.position.set(AT.hill[0] - 1.36, Y.terrace + 1.42, AT.hill[2] + 0.62); t.scale.setScalar(Math.max(0.001, 1.05 * k)); c.app.shadows.dirty = true; };
    await c.tween(0.4, (k) => put(over(k)), ease.linear); await c.wait(seconds); await c.tween(0.3, (k) => put(1 - k), ease.in); t.visible = false;
  }
  /** Up, open, a while, and back into the ground. `open` runs when it shines. */
  async flower(what: 'moon' | 'sun', at: V3, seconds: number, open: () => void): Promise<void> {
    const c = this.ctx, d = what === 'moon' ? this.moon : this.sun, s = this.stem, y = at[1];
    const put = (up: number, big: number, sway: number) => { s.visible = up > 0.01; d.visible = big > 0.01; s.position.set(at[0], y, at[2]); s.scale.set(1, Math.max(0.001, up), 1); s.rotation.z = sway; d.position.set(at[0] - Math.sin(sway) * 2.2 * up, y + Math.cos(sway) * 2.2 * up + 0.42 * big, at[2] + 0.02); d.scale.setScalar(Math.max(0.001, big)); d.rotation.z = sway + (what === 'sun' ? c.time * 0.5 : 0); c.app.shadows.dirty = true; };
    await c.tween(0.55, (k) => put(over(k), 0, 0.14 * Math.sin(k * 9) * (1 - k)), ease.linear);
    open();
    await c.tween(0.5, (k) => put(1, over(k, 2.6), 0.06 * Math.sin(k * 12) * (1 - k)), ease.linear);
    await c.tween(seconds, (k) => put(1, 1, 0.035 * Math.sin(k * seconds * 1.7)), ease.linear);
    await c.tween(0.4, (k) => put(1 - k, 1 - k, 0), ease.in); this.hide();
  }
  /** A mountain under his feet. `lift` gets its height every frame. */
  async mound(at: V3, seconds: number, lift: (y: number) => void): Promise<void> {
    const c = this.ctx, h = this.hill, put = (k: number) => { h.visible = k > 0.01; h.position.set(at[0], at[1] - 0.04, at[2]); h.scale.set(0.75 + 0.25 * Math.min(1, k), Math.max(0.001, k), 0.75 + 0.25 * Math.min(1, k)); lift(1.02 * k); c.app.shadows.dirty = true; };
    await c.tween(0.5, (k) => put(over(k)), ease.linear); await c.wait(seconds); await c.tween(0.55, (k) => put(1 - k), ease.inOut); this.hide(); lift(0);
  }
}

// ───────────────────────────────────────────────────────────── 休 休 休

const VH = /* glsl */ `precision highp float; precision highp int;
in vec3 position; in vec4 iA; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec4 uAt; uniform vec2 uOn, uDrift; out vec2 vB; out vec2 vI; out float vDep;`;
/** Where others write z z z. Everything happens in the shader: no upload, nothing to update. */
export class Snores {
  private readonly u: Record<string, IUniform>;
  readonly mesh: Mesh;
  constructor(ctx: SceneCtx, n = 3) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([i / n, (i * 0.61) % 1, 0, 0], i * 4); g.setAttribute('iA', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.u = { uAt: { value: new Vector4() }, uOn: { value: { x: 0, y: ink.atlas.slot('休'), isVector2: true } }, uDrift: { value: new Vector2(1, 1.9) } };
    const m = fxMaterial(VH + /* glsl */ `
void main() { float u = fract(uTime / 6.9 + iA.x), s = uAt.w * mix(.20, .62, sqrt(u)) * smoothstep(0., .09, u); vec4 v = viewMatrix * vec4(uAt.xyz + vec3(uDrift.x * (.18 + u * .9) + .16 * sin(u * 9. + iA.y * 6.), u * uDrift.y, 0.), 1.);
  float an = .22 * sin(u * 7. + iA.y * 5.); v.xy += mat2(cos(an), sin(an), -sin(an), cos(an)) * position.xy * s; vDep = -v.z; vB = vec2(position.x, -position.y) * .5 + .5; vI = vec2(smoothstep(0., .10, u) * smoothstep(1., .66, u) * uOn.x, u); gl_Position = uOn.x < .01 ? vec4(2.) : projectionMatrix * v; }`, /* glsl */ `precision highp float; precision highp int; layout(location = 0) out vec4 o; in vec2 vB; in vec2 vI; in float vDep; uniform vec2 uOn;` + FX_HIDE + NOISE + INK_READ + INK_TILE + /* glsl */ `
void main() { vec4 g = texture(tInk, inkUv(vB, uOn.y)); Ink k = readInk(g, fwidth(vB.x), 1., vnoise(gl_FragCoord.xy * .35), .01); float a = k.cover * (.62 + .38 * k.load) * vI.x;
  float rim = smoothstep(.10, .34, g.b) * .82 * vI.x, all = a + rim * (1. - a); if (all < .01 || hiddenAt(vDep)) discard; o = vec4(vec3(.10, .095, .12) * a + vec3(.985, .965, .92) * rim * (1. - a), all); }`, { uTime: U.uTime, tB: U.tB, uUse: U.uUse, uOut: U.uOut, ...ink.atlas.uniforms, ...this.u });
    this.mesh = new Mesh(g, ctx.own(m)); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false; ctx.fx.add(this.mesh); ctx.own(g);
  }
  /** Over whose head, how big. on = false: he is awake. drift: which way they float, metres to the side and up. A thin rim of paper keeps them readable in front of dark wood. */
  over(at: V3, size = 1, on = true, drift: readonly [number, number] = [1, 1.9]): void { (this.u.uAt.value as Vector4).set(at[0], at[1], at[2], size); (this.u.uDrift.value as Vector2).set(drift[0], drift[1]); this.u.uOn.value.x = on ? 1 : 0; this.mesh.visible = on; }
}

// ───────────────────────────────────────────────────────────── under the two trees

/** 林: moss runs from tree to tree and mushrooms pop out of it. One number: how far it has run, in metres from the middle. */
export class Moss {
  private readonly u = { uMoss: { value: new Vector4(0, -4.4, 0, 0) } };
  private readonly parts: Mesh[] = [];
  get r(): number { return this.u.uMoss.value.z; }
  set r(v: number) { this.u.uMoss.value.z = v; const on = v > 0.01; for (const p of this.parts) if (p.visible !== on) p.visible = on; if (this.cast.visible !== on) this.cast.visible = on; this.ctx.app.shadows.dirty = true; }
  private readonly cast: Mesh;
  constructor(private readonly ctx: SceneCtx, word: number, height: (x: number, z: number) => number) {
    const vert = /* glsl */ `{ vec3 f = instanceMatrix[3].xyz; float k = clamp((uMoss.z - distance(f.xz, uMoss.xy)) / 1.6, 0., 1.), t = k - 1., s = k <= 0. ? 0. : 1. + 2.9 * t * t * t + 1.9 * t * t; wp = f + (wp - f) * s; }`;
    const o = { inst: true, uniforms: this.u, head: 'uniform vec4 uMoss;', vert }, mat = ctx.own(worldMaterial(o)), dep = ctx.own(depthMaterial(o)), r = rng(31);
    const cushion = new Geo(5); cushion.ico(0.5, 1, { color: '#5d8f58', kind: 'ground', word, line: 'thin' }).noise(0.07, 3.2, 2).smooth(80).scale(1, 0.52, 0.86); cushion.ico(0.27, 1, { color: '#7aa85f', kind: 'ground', word, line: 'thin' }).noise(0.05, 4, 5).smooth(80).scale(1, 0.6, 0.9).move(0.36, 0.02, 0.24);
    const shroom = new Geo(6), cap = shroom.newId(); shroom.lathe([[0.075, 0], [0.06, 0.10], [0.055, 0.24]], { sides: 6, color: '#efe2c4', kind: 'paper', word, line: 'thin' }); shroom.lathe([[0.02, 0.20], [0.23, 0.22], [0.21, 0.29], [0, 0.385]], { sides: 9, color: '#c8432c', kind: 'matte', word, id: cap }); for (const [x, y, z, q] of [[0.09, 0.335, 0.10, 0.034], [-0.10, 0.325, 0.09, 0.030], [0.0, 0.372, 0.03, 0.026], [-0.03, 0.30, 0.18, 0.024]] as const) shroom.sphere(q * 1.15, { seg: 4, color: '#fbf3df', kind: 'paper', word, line: 'thin' }).scale(1, 0.6, 1).move(x, y, z);
    const spots: V3[] = []; for (let i = 0; i < 90 && spots.length < 44; i++) { const x = r.range(-7.8, 7.8), z = -4.5 + r.bell() * 2.6 - 0.02 * x * x; if (Math.hypot(x, z + 6.6) < 3.5 || Math.hypot(x, z + 2.1) < 1.35 || [AT.r1, AT.r2].some((p) => Math.hypot(x - p[0], z - p[2]) < 1.15) || z > -1.2) continue; spots.push([x, height(x, z), z]); }
    const a: Placement[] = [], b: Placement[] = [];
    for (const [i, p] of spots.entries()) { a.push({ at: p, yaw: r() * TAU, scale: r.range(0.6, 1.35), bright: r.range(0.9, 1.15) }); if (i % 2 === 0) for (let k = 0, m = 1 + Math.floor(r() * 3); k < m; k++) { const t = r() * TAU, d = r.range(0.25, 0.55), q = r.range(0.5, 1.15); b.push({ at: [p[0] + Math.cos(t) * d, p[1] + 0.02, p[2] + Math.sin(t) * d], yaw: r() * TAU, scale: q, tilt: [r.bell() * 0.15, r.bell() * 0.15] }); } }
    this.parts.push(ctx.instances(cushion, a, { material: mat, depth: dep })); this.cast = ctx.castStill.children[ctx.castStill.children.length - 1] as Mesh;
    this.parts.push(ctx.instances(shroom, b, { material: mat, shadow: false })); this.r = 0;
  }
}

// ───────────────────────────────────────────────────────────── soot

/** What a very small volcano leaves on a face. It wears off. */
export class Soot {
  private readonly mesh: Mesh; private left = 0;
  private readonly p = new Vector3();
  constructor(private readonly ctx: SceneCtx) {
    const g = ctx.geo(8), dab = (x: number, y: number, r: number, k = 1) => g.poly(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 11) * TAU, q = r * (1 + 0.22 * Math.sin(i * 2.7 + x * 50)); return [x + Math.cos(a) * q * k, y + Math.sin(a) * q, Math.sqrt(Math.max(0, 0.0206 - (x * x + y * y) * 0.62)) + 0.004]; }), { color: '#2b272c', kind: 'ink', word: CH_ALWAYS, line: 'thin' });
    dab(0.055, -0.036, 0.024, 1.3); dab(-0.062, 0.004, 0.019, 1.2); dab(-0.030, -0.072, 0.016, 1.5); dab(0.018, 0.052, 0.018, 1.7); dab(0.078, 0.020, 0.013);
    this.mesh = ctx.prop(g, { shadow: false }); this.mesh.visible = false;
    ctx.onUpdate((dt) => { if (this.left <= 0) return; this.left -= dt; const her = ctx.player as Courier, k = clamp(this.left / 1.4, 0, 1); if (this.left <= 0) { this.mesh.visible = false; return; } her.body.point('head', [0, 0.770, 0], this.p); this.mesh.visible = true; this.mesh.position.copy(this.p); this.mesh.rotation.set(her.lookPitch * 0.6, her.yaw + her.lookYaw * 0.6, 0); this.mesh.scale.set(k, k, 1); });
  }
  on(seconds: number): void { this.left = seconds; }
}

// ───────────────────────────────────────────────────────────── one mouse

const BIG = 2.1;
/** What comes out when a very small hill tries to be a great mountain. */
export class Mouse {
  private readonly body: Mesh;
  constructor(private readonly ctx: SceneCtx) {
    const g = ctx.geo(10), c = '#cfc6b8', w = { word: CH_ALWAYS }, id = g.newId();
    g.sphere(1, { seg: 12, color: c, kind: 'matte', id, ...w }).scale(0.13, 0.12, 0.19).move(0, 0.12, -0.02); g.sphere(1, { seg: 10, color: c, kind: 'matte', id, ...w }).scale(0.085, 0.08, 0.12).move(0, 0.16, 0.17); g.sphere(0.018, { seg: 6, color: '#e58f86', kind: 'matte', ...w, line: 'thin' }).move(0, 0.155, 0.292);
    for (const s of [-1, 1]) { g.extrude(circle(0.062, 12), 0.018, { color: '#e9b7a8', kind: 'matte', ...w }).rotX(Math.PI / 2 - 0.2).move(s * 0.075, 0.25, 0.12); g.sphere(0.014, { seg: 6, color: '#241f26', kind: 'ink', ...w, line: 'thin' }).move(s * 0.055, 0.185, 0.245); }
    g.tube(curve([[0, 0.09, -0.18], [0.05, 0.07, -0.30], [-0.03, 0.13, -0.42], [0.04, 0.22, -0.50]], 10), (t) => 0.014 * (1.2 - 0.7 * t), { sides: 5, color: '#e0a596', kind: 'matte', ...w, line: 'thin' });
    this.body = ctx.prop(g, { shadow: false }); this.body.visible = false;
  }
  /** Up out of the crater, a look to the left, a look to the right, and down the slope. */
  async appear(at: Vector3, pop: () => void): Promise<void> {
    const c = this.ctx, m = this.body, x = at.x, y = at.y - 0.12, z = at.z; m.visible = true; m.scale.setScalar(BIG); pop();
    await c.tween(0.35, (k) => { const u = over(k, 2.4); m.position.set(x, y - 0.5 * (1 - u), z + 0.55); m.rotation.set(0, 0, 0); }, ease.linear); await c.wait(0.5);
    await c.tween(0.9, (k) => { m.rotation.y = k < 0.5 ? 0.8 * Math.min(1, k * 8) : 0.8 - 1.6 * Math.min(1, (k - 0.5) * 8); }, ease.linear); await c.wait(0.3);
    await c.tween(1.15, (k) => { const s = Math.floor(k * 14) / 14; m.rotation.y = 0.75; m.rotation.x = 0.55; m.position.set(x + 2.4 * k, y - 2.72 * k ** 0.72 + 0.09 * Math.abs(Math.sin(k * 26)), z + 0.55 + 2.2 * k); m.rotation.z = 0.12 * Math.sin(s * 60); }, ease.linear);
    await c.tween(0.5, (k) => { m.rotation.set(0, 1.3, 0); m.position.x = x + 2.4 + 2.2 * k; m.position.y = y - 2.72 + 0.06 * Math.abs(Math.sin(k * 16)); m.scale.setScalar(BIG * (1 - k * k)); }, ease.linear); m.visible = false;
  }
}
