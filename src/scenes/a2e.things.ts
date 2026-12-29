/**
 * a2e: what moves in and around the weather house.
 *
 *   Dolls     eight on a line: .turn(i) hangs one the right way round, .wind 0..1, .tug(i), .drop(FOX) (that one was no doll)
 *   Lid       雨 on an iron arm over the pot; .clap() when something is cooked
 *   Drum      father's drum: .heat 0..1, .snow 0..1, .roll()
 *   Tail      what grows out of the small thunder: a line of light with a plug at its end
 *   Roof      three boards: て ん き, .wet(0) puts two drops on the first one
 */
import { Vector3, type InstancedMesh, type Mesh } from 'three';
import { ease } from '../core/ease';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { InkGlyphs } from '../ink';
import { CH_ALWAYS, circle, type Brush, type Geo, TAU, type V2, type V3 } from '../kit/geo';
import { AT, DOLLS, FOX, HOUSE, knot, lean, RIGHT_WAY, UP } from './a2e.plan';
import type { Words } from './a2e.house';

const v = new Vector3();
const put = (m: InstancedMesh, i: number, x: number, y: number, z: number, a: number, s = 1, sy = s): void => { const o = i * 16, M = m.instanceMatrix.array as Float32Array, c = Math.cos(a), n = Math.sin(a); M[o] = c * s; M[o + 1] = n * s; M[o + 2] = 0; M[o + 4] = -n * sy; M[o + 5] = c * sy; M[o + 6] = 0; M[o + 8] = M[o + 9] = 0; M[o + 10] = s; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; };

/** Places a sign without making anything on the way: x, y, z, size, turned by a around the axis that looks at us. */
const F8 = new Float32Array(8); const lay = (ink: InkGlyphs, i: number, x: number, y: number, z: number, size: number, a: number): void => { F8[0] = x; F8[1] = y; F8[2] = z; F8[3] = size; F8[4] = F8[5] = 0; F8[6] = Math.sin(a / 2); F8[7] = Math.cos(a / 2); ink.put(i, F8); };
/** Length of the string, and from the middle of a doll to its ends. */
const STRING = 0.28, HEAD = 0.52, HEM = 0.50, SIZE = 1.14;
export class Dolls {
  readonly mesh: InstancedMesh; readonly strings: InstancedMesh; readonly fox: Mesh; wind = 1;
  /** 0 = heads down, 1 = as it should be. */ readonly up = new Float32Array(DOLLS); private readonly kick = new Float32Array(DOLLS); private readonly v = new Float32Array(DOLLS); private readonly sign: number[][] = []; readonly mid: Vector3[] = []; private t = 0; foxHere = true;
  constructor(readonly ctx: SceneCtx, readonly ink: InkGlyphs, word: number) {
    const g = ctx.geo(451), cloth: Brush = { kind: 'paper', word, color: '#fdfaf0', line: 'bold' };
    // a ball in a cloth, a string round the neck: the cloth falls in folds and ends in a wave
    g.group(() => { g.sheet(28, 7, (u, w) => { const a = u * TAU, f = Math.cos(a * 7), r = 0.085 + 0.30 * Math.pow(w, 0.72) + 0.035 * f * w, y = 0.14 - 0.62 * w - 0.028 * f * w * w; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.62]; }, { ...cloth, double: true }); g.sphere(0.225, { ...cloth, seg: 16 }).scale(1, 0.97, 0.92).move(0, 0.30, 0); }, { oneId: true });
    g.lathe([[0.085, 0.115], [0.108, 0.125], [0.108, 0.155], [0.085, 0.165]], { sides: 12, kind: 'cloth', word, color: '#c8553d', line: 'thin' }); g.tube([[0.03, 0.14, 0.10], [0.09, 0.02, 0.17], [0.07, -0.07, 0.20]], 0.013, { sides: 4, kind: 'cloth', word, color: '#c8553d', line: 'thin' }); g.tube([[-0.02, 0.14, 0.10], [-0.07, 0.04, 0.16], [-0.10, -0.03, 0.19]], 0.013, { sides: 4, kind: 'cloth', word, color: '#c8553d', line: 'thin' });
    const ink0: Brush = { kind: 'ink', word: CH_ALWAYS, color: '#1b191d', line: 'thin', id: 0 }; for (const e of [-1, 1]) g.sphere(1, { ...ink0, seg: 8 }).scale(0.021, 0.030, 0.012).move(e * 0.078, 0.325, 0.196); g.tube([[-0.05, 0.248, 0.190], [0, 0.226, 0.197], [0.05, 0.248, 0.190]], 0.0085, { ...ink0, sides: 5 }); for (const e of [-1, 1]) g.sphere(1, { kind: 'paper', word, color: '#f0a59a', line: 'thin', id: 0, seg: 7 }).scale(0.032, 0.020, 0.008).move(e * 0.130, 0.268, 0.176);
    this.mesh = ctx.instances(g, Array.from({ length: DOLLS }, (_, i) => ({ at: knot(i) })), { live: true }); this.mesh.frustumCulled = false;
    const s = ctx.geo(452); s.rod([0, 0, 0], [0, -1, 0], 0.012, { sides: 4, kind: 'cloth', word, color: '#8a7a68', line: 'thin' }); this.strings = ctx.instances(s, Array.from({ length: DOLLS }, (_, i) => ({ at: knot(i) })), { live: true, shadow: false }); this.strings.frustumCulled = false;
    // number five. White, still, and with ears. Everything folded as small as it goes, eyes shut very tightly
    const f = ctx.geo(453), W: Brush = { kind: 'letter', word: CH_ALWAYS, color: '#fffdf6', line: 'bold' }; f.group(() => {
      f.tube([[0, 0.50, 0], [0.05, 0.40, 0], [0.09, 0.28, 0.01], [0.04, 0.16, 0]], (t) => 0.025 + 0.055 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92), { ...W, sides: 6 }).flat().tint((_x, y) => (y > 0.42 ? '#4a4650' : undefined));
      f.lathe([[0, 0.24], [0.13, 0.17], [0.19, 0.02], [0.165, -0.12], [0.085, -0.20], [0, -0.22]], { ...W, sides: 7 }).flat().scale(1, 1, 0.82); for (const e of [-1, 1]) { f.tube([[e * 0.10, 0.02, 0.10], [e * 0.13, -0.10, 0.16], [e * 0.05, -0.16, 0.17]], (t) => 0.036 - 0.010 * t, { ...W, sides: 5 }).flat(); f.tube([[e * 0.09, 0.14, 0.09], [e * 0.10, 0.04, 0.16], [e * 0.045, 0.0, 0.17]], (t) => 0.034 - 0.008 * t, { ...W, sides: 5 }).flat(); }
      f.lathe([[0, -0.16], [0.12, -0.19], [0.165, -0.28], [0.12, -0.38], [0.05, -0.42], [0, -0.425]], { ...W, sides: 7 }).flat().scale(1, 1, 0.92); f.cone(0.065, 0.17, { ...W, sides: 5 }).flat().rotX(Math.PI / 2).move(0, -0.285, 0.10); f.sphere(0.018, { ...ink0, seg: 6 }).move(0, -0.285, 0.272);
      for (const e of [-1, 1]) f.poly([[e * 0.03, -0.37, 0.02], [e * 0.16, -0.33, 0.01], [e * 0.125, -0.56, 0.03]], { ...W, double: true }); });
    for (const e of [-1, 1]) f.tube([[e * 0.050, -0.262, 0.128], [e * 0.080, -0.248, 0.132], [e * 0.108, -0.266, 0.118]], 0.0085, { ...ink0, sides: 4 });
    this.fox = ctx.prop(f, { shadow: false });
    for (let i = 0; i < DOLLS; i++) { this.up[i] = i === RIGHT_WAY ? 1 : 0; this.mid.push(new Vector3(...knot(i))); this.sign.push(i === FOX ? [] : ['は', 'れ'].map((c) => ink.add(c, { position: [0, -20, 0], size: 0.27, style: 'ink' }))); this.kick[i] = 0.1 * Math.sin(i * 7); }
    ctx.onUpdate((dt) => this.update(dt));
  }
  tug(i: number, k = 1): void { this.v[i] += 3.4 * k * (i % 2 ? 1 : -1); }
  /** Half a turn, too far, back again. */
  async turn(i: number): Promise<void> { this.tug(i, 0.4); await this.ctx.tween(0.62, (k) => { this.up[i] = k; }, ease.back); this.up[i] = 1; }
  private update(dt: number): void {
    const t = (this.t += dt), w = this.wind;
    for (let i = 0; i < DOLLS; i++) {
      const push = w * (0.62 + 0.26 * Math.sin(t * 2.3 + i * 0.9) + 0.16 * Math.sin(t * 5.7 + i * 2.1)) + 0.045 * Math.sin(t * 0.9 + i * 1.3); this.v[i] += ((-push - this.kick[i]) * 26 - this.v[i] * 2.6) * dt; this.kick[i] += this.v[i] * dt; const a = -this.kick[i], k = this.up[i], K = KNOTS[i], x = K[0], y = K[1], z = K[2], end = (HEM + (HEAD - HEM) * k) * SIZE, L = STRING + end, sx = x - Math.sin(a) * L, sy = y - Math.cos(a) * L, turn = -a + Math.PI * (1 - k) + (w * 0.05 + 0.01) * Math.sin(t * 7 + i);
      const m = this.mid[i]; m.set(sx, sy, z + 0.02); put(this.strings, i, x, y, z, -a, 1, STRING); if (i === FOX) { put(this.mesh, i, 0, -60, 0, 0, 0.0001); if (this.fox.visible !== this.foxHere) this.fox.visible = this.foxHere; if (this.foxHere) { this.fox.position.set(x - Math.sin(a) * (STRING + 0.50), y - Math.cos(a) * (STRING + 0.50), z + 0.02); this.fox.rotation.set(0, 0, -a); m.set(this.fox.position.x, this.fox.position.y - 0.1, z); } continue; }
      put(this.mesh, i, sx, sy, z, turn, SIZE); const c = Math.cos(turn), n = Math.sin(turn); for (let r = 0; r < 2; r++) { const ly = (-0.10 - r * 0.245) * SIZE; lay(this.ink, this.sign[i][r], sx - ly * n, sy + ly * c, z + (0.235 + r * 0.045) * SIZE, 0.27 * SIZE, turn); }
    }
  }
}
const KNOTS = Array.from({ length: DOLLS }, (_, i) => knot(i));

export class Lid {
  readonly mesh: Mesh; readonly n: number; private k = 0; private vel = 0; private t = 0;
  constructor(ctx: SceneCtx, readonly ink: InkGlyphs, W: Words) {
    const g = ctx.geo(454), wood: Brush = { kind: 'wood', word: W.cloud, color: '#7a4f3f' }; // a round wooden lid that hangs upright, dark, so that the gold on it can be read
    g.group(() => { g.cyl(0.66, 0.66, 0.09, { sides: 26, ...wood, color: '#2c2f35', bevel: 0.02 }).rotX(Math.PI / 2).move(0, 0, -0.045); g.tube(circle(0.66, 28).map(([x, y]): V3 => [x, y, 0]), 0.055, { ...wood, closed: true, sides: 7, color: '#8f5c44' }); g.box(0.24, 0.12, 0.10, { ...wood, bevel: 0.02 }).move(0, 0.64, 0); g.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.09, 0.74 + Math.sin(a) * 0.10, 0]; }), 0.022, { sides: 5, kind: 'metal', word: W.cloud, color: '#3a3a4a' }); }, { line: 'bold' });
    this.mesh = ctx.prop(g, { shadow: 'live' }); this.mesh.position.set(...AT.lid); this.n = ink.add('雨', { position: [...AT.lid], size: 0.94, style: 'paint', color: [0.94, 0.74, 0.34] }); ctx.onUpdate((dt) => { const t = (this.t += dt); this.vel += (-this.k * 60 - this.vel * 3.2) * dt; this.k += this.vel * dt; const a = this.k + 0.012 * Math.sin(t * 1.3), x = AT.lid[0], y = AT.lid[1], z = AT.lid[2], cx = x + Math.sin(a) * 0.8, cy = y + 0.8 - Math.cos(a) * 0.8; this.mesh.position.set(cx, cy, z); this.mesh.rotation.z = a; lay(this.ink, this.n, cx, cy - 0.01, z + 0.03, 0.94, a); });
  }
  clap(k = 1): void { this.vel += 1.5 * k; }
  /** What is written on it now: 雨, or what 雨 becomes with the leaf she is touching. */ sign = '雨';
  wear(c: string): void { if (c === this.sign) return; this.sign = c; this.ink.setChar(this.n, c); if (c !== '雨') this.clap(0.22); }
}

export class Drum {
  readonly mesh: Mesh; readonly cap: Mesh; heat = 1; snow = 0; private k = 0; private vel = 0; readonly face: V3 = [lean(AT.drum[0], UP + 1.0), UP + 1.02, AT.drum[2] + 0.46]; private t = 0; readonly n: number; private readonly u = { value: 1 }; private readonly e = { value: 0 };
  /** It glows, 0..1: as long as it is hot its own colours can be seen, before the room has any. */ set ember(k: number) { this.e.value = k; }
  constructor(ctx: SceneCtx, readonly ink: InkGlyphs, W: Words) {
    const g = ctx.geo(455), red: Brush = { kind: 'wood', word: W.snow, color: '#a8432f' }, dark: Brush = { kind: 'wood', word: W.snow, color: '#4c3432' }, r = 0.80, head = (z: number, e: number): void => { g.cyl(r * 0.90, r * 0.90, 0.02, { sides: 26, kind: 'paper', word: W.snow, color: '#f4e6c6' }).rotX((e * Math.PI) / 2).move(0, 0, z); };
    g.group(() => { g.lathe([[r * 0.92, -0.40], [r * 1.04, -0.24], [r * 1.09, 0], [r * 1.04, 0.24], [r * 0.92, 0.40]], { sides: 26, ...red }).rotX(Math.PI / 2); head(0.40, 1); g.tube(circle(r * 0.92, 28).map(([x, y]): V3 => [x, y, 0.40]), 0.045, { ...dark, closed: true, sides: 6 }); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; g.sphere(0.028, { seg: 6, kind: 'gold', word: W.snow, color: '#e3b653', line: 'thin' }).move(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0, 0.345); } }, { line: 'bold' });
    this.mesh = ctx.prop(g, { shadow: false, material: ctx.own(worldMaterial({ head: 'uniform float uHot, uEmb;', uniforms: { uHot: this.u, uEmb: this.e }, frag: '{ float h = uHot * (.55 + .45 * sin(uTime * 3.1 + W.x * 5. + W.y * 4.)) ; C = mix(C, vec3(1., .42, .16) * 1.25, h * .62); tone = mix(tone, .62, h * .55); if (uEmb > .01) flood = max(flood, -200. + 1100. * uEmb); }' })) }); this.mesh.position.set(lean(AT.drum[0], UP + 1), UP + 1.02, AT.drum[2]);
    const s = ctx.geo(456); s.group(() => { for (const e of [-1, 1]) { s.beam([e * 0.66, 0, 0.34], [e * 0.52, 0.62, 0.30], 0.11, 0.11, dark); s.beam([e * 0.66, 0, -0.34], [e * 0.52, 0.62, -0.30], 0.11, 0.11, dark); s.beam([e * 0.60, 0.22, -0.32], [e * 0.60, 0.22, 0.32], 0.08, 0.08, dark); } s.beam([-0.62, 0.14, 0.30], [0.62, 0.14, 0.30], 0.09, 0.09, dark); for (const e of [-0.12, 0.12]) s.cyl(0.035, 0.05, 0.62, { sides: 7, kind: 'wood', word: W.snow, color: '#d9b07a' }).rotZ(e * 3 + 0.3).move(0.95 + e, 0.02, 0.3); }); s.all().move(lean(AT.drum[0], UP), UP, AT.drum[2]); ctx.add(s, { shadow: false });
    const c = ctx.geo(457); c.group(() => { for (const [x, y, q] of [[0, 0.86, 0.24], [0.26, 0.80, 0.21], [-0.27, 0.80, 0.22], [0.48, 0.67, 0.16], [-0.49, 0.66, 0.17], [0.12, 0.92, 0.16]] as const) c.sphere(q, { seg: 10 }).scale(1.15, 0.72, 1.6).move(x, y, 0.02); for (const [x, l] of [[-0.40, 0.20], [-0.12, 0.13], [0.20, 0.24], [0.42, 0.16]] as const) c.cone(0.045, l, { sides: 6 }).rotX(Math.PI).move(x, 0.72 - Math.abs(x) * 0.35, 0.42); }, { kind: 'snow', word: W.snow, color: '#f7fbff', oneId: true }); this.cap = ctx.prop(c, { shadow: false }); this.cap.position.copy(this.mesh.position); this.cap.visible = false;
    this.n = ink.add('雷', { position: [...this.face], size: 0.98, style: 'ink' }); ctx.onUpdate((dt) => this.update(dt));
  }
  /** Metres above its place: it can swim. */ swim = 0;
  /** It rumbles by itself. */ roll(k = 1): void { this.vel += 2.4 * k; }
  private update(dt: number): void { this.vel += (-this.k * 900 - this.vel * 6) * dt; this.k += this.vel * dt; this.u.value = this.heat; const s = 1 + Math.max(-0.05, Math.min(0.05, this.k)); this.mesh.scale.set(s, s, 1); const up = this.swim, a = up * 0.10 * Math.sin(this.t += dt * 2.2); this.mesh.position.y = UP + 1.02 + up; this.mesh.rotation.z = a; lay(this.ink, this.n, this.face[0], this.face[1] + up, this.face[2], 0.98 * s, a); const on = this.snow > 0.01; if (this.cap.visible !== on) this.cap.visible = on; this.cap.scale.set(0.5 + 0.5 * this.snow, this.snow, 0.5 + 0.5 * this.snow); this.cap.position.y = this.mesh.position.y + 0.62 * (1 - this.snow); }
}

/** The room as a bathtub: a front with waves on it, and the surface behind. y = 0 is the surface. */
export function tub(ctx: SceneCtx, word: number): Mesh {
  const g = ctx.geo(463), l = HOUSE.l + 0.10 - 0.16, r = HOUSE.r - 0.10 - 0.16, W = r - l, wave = (u: number, k: number): number => 0.045 * Math.sin(u * 17 + k * 2.1) + 0.022 * Math.sin(u * 41 + k);
  g.sheet(30, 5, (u, v) => [l + u * W, wave(u, v * 3) * (1 - v * 0.4), 1.50 - v * 4.55], { kind: 'matte', word, color: '#6fb2dc', double: true, line: 'normal' }).tint((x, y) => (y > 0.03 ? '#b9e0f0' : Math.sin(x * 5) > 0.7 ? '#86c2e4' : undefined));
  g.sheet(30, 4, (u, v) => [l + u * W, wave(u, 0) - v * 0.98, 1.51 + 0.03 * Math.sin(u * 9 + v * 4)], { kind: 'matte', word, color: '#4a90c8', double: true, line: 'normal' }).tint((x, y) => (Math.sin(x * 6 + Math.sin(y * 9)) > 0.86 ? '#7fbfe4' : undefined));
  for (let i = 0; i < 9; i++) g.sphere(0.05 + 0.02 * (i % 3), { seg: 8, kind: 'paper', word: CH_ALWAYS, color: '#ffffff', line: 'thin' }).move(l + 0.5 + i * 0.78, 0.03, 1.46 + 0.05 * (i % 2)); // (soap: nobody knows where it came from)
  const m = ctx.prop(g, { shadow: false }); m.visible = false; return m;
}

/** Rolled up under the edge of the floor, then all the way down. */
export function ladder(ctx: SceneCtx, W: Words): Mesh { const g = ctx.geo(458), L = UP - 0.05; g.group(() => { for (const e of [-1, 1]) g.tube(Array.from({ length: 9 }, (_, i): V3 => [e * 0.27 + 0.02 * Math.sin(i * 2), -(i / 8) * L, 0.02 * Math.sin(i * 1.7)]), 0.026, { sides: 5, kind: 'cloth', word: W.cloud, color: '#c9a878' }); for (let i = 1; i < 9; i++) g.cyl(0.036, 0.036, 0.62, { sides: 7, kind: 'wood', word: W.cloud, color: '#a87850' }).rotZ(Math.PI / 2).move(0.31, -(i / 8.6) * L, 0.02); }); const m = ctx.prop(g, { shadow: false }); m.position.set(AT.ladder[0], UP - 0.02, HOUSE.front + 0.10); return m; }

/** A tail that is a line of light: a curve with three bends in it like a flash, and a plug. */
export class Tail {
  readonly mesh: Mesh; readonly plug: Mesh; private readonly p = new Float32Array(16); private readonly u = { value: new Float32Array([0, 0, 0, 0]) }; private t = 0; readonly end = new Vector3();
  constructor(ctx: SceneCtx, word: number) {
    const g = ctx.geo(459), N = 56, S = 6, s = g.begin({ kind: 'cloud', word, color: '#7a66b4', line: 'normal' }); for (let i = 0; i <= N; i++) for (let k = 0; k < S; k++) { const a = (k / S) * TAU; g.v(Math.cos(a), i / N, Math.sin(a)); } for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + ((k + 1) % S); g.q(a, a + S, b + S, b); } g.end(s);
    const o = { head: 'uniform vec4 uP[4]; uniform vec4 uTl; vec3 bz(float t) { float s = 1. - t; return uP[0].xyz * s * s * s + 3. * uP[1].xyz * s * s * t + 3. * uP[2].xyz * s * t * t + uP[3].xyz * t * t * t; }', uniforms: { uP: { value: this.p }, uTl: this.u as never }, vert: `{ float t = position.y * uTl.x, L = uTl.y; vec3 c = bz(t), d = normalize(bz(min(1., t + .01)) - bz(t - .01) + vec3(0., 1e-4, 0.)), a = normalize(cross(d, vec3(0., 0., 1.))), b = cross(a, d); float z = t * uTl.z, saw = abs(fract(z) - .5) * 4. - 1.; c += a * saw * .13 * smoothstep(0., .10, t) * smoothstep(1., .88, t) + a * .02 * sin(uTime * 3. + t * 9.); float r = (.050 - .018 * t) * step(.002, uTl.x) * (1. + uTl.w * .25 * sin(uTime * 14. - t * 40.)); wp = c + a * position.x * r + b * position.z * r; n = normalize(a * position.x + b * position.z); }`,
      frag: '{ float run = .5 + .5 * sin(uTime * 9. - W.x * 6. + W.y * 7.); C = mix(C, vec3(1., .82, .36) * 1.5, uTl.w * (.45 + .45 * run)); tone *= 1. - uTl.w * .7; }' };
    this.mesh = ctx.add(g, { material: ctx.own(worldMaterial(o)), depth: ctx.own(depthMaterial(o)), shadow: false }); this.mesh.frustumCulled = false; this.mesh.visible = false;
    const q = ctx.geo(460); q.group(() => { q.cyl(0.085, 0.11, 0.17, { sides: 12, kind: 'matte', word: CH_ALWAYS, color: '#f0c04a', bevel: 0.02, line: 'bold' }).rotX(Math.PI / 2).move(0, 0, -0.10); for (const e of [-1, 1]) q.box(0.026, 0.026, 0.13, { kind: 'metal', word: CH_ALWAYS, color: '#6b6f80', bevel: 0.006, line: 'normal' }).move(e * 0.045, -0.013, 0.12); }); this.plug = ctx.prop(q, { shadow: false }); this.plug.visible = false; ctx.onUpdate((dt) => { this.t += dt; });
  }
  /** From the cat to where the plug is. `grown` 0..1, `live` 0..1 = light runs in it. */
  lay(a: V3, b: V3, grown: number, live: number, up = 0.5, out = 1.4): void { const p = this.p, dx = b[0] - a[0], len = Math.sqrt(dx * dx + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2); p[0] = a[0]; p[1] = a[1]; p[2] = a[2]; p[4] = a[0] + Math.max(0.35, dx * 0.45); p[5] = a[1] + up; p[6] = a[2] + out; p[8] = b[0] - Math.min(0.9, len * 0.22); p[9] = b[1] - 0.35 - 0.16 * len * 0.5; p[10] = b[2] + 0.5; p[12] = b[0]; p[13] = b[1]; p[14] = b[2]; const u = this.u.value; u[0] = grown; u[1] = len; u[2] = Math.max(3, Math.round(len * 1.1)); u[3] = live; const on = grown > 0.001; if (this.mesh.visible !== on) this.mesh.visible = on;
    const t = grown, s = 1 - t, i0 = s * s * s, i1 = 3 * s * s * t, i2 = 3 * s * t * t, i3 = t * t * t; this.end.set(p[0] * i0 + p[4] * i1 + p[8] * i2 + p[12] * i3, p[1] * i0 + p[5] * i1 + p[9] * i2 + p[13] * i3, p[2] * i0 + p[6] * i1 + p[10] * i2 + p[14] * i3); }
}

/** The hook she finds on the floor: the tail, still as a thing of iron, with its plug. Lies in the leaf's stead until she has it. */
export function hookThing(ctx: SceneCtx): Mesh { const g = ctx.geo(461); g.group(() => { g.tube([[-0.30, 0.04, 0.02], [-0.32, 0.05, 0.16], [-0.18, 0.05, 0.24], [0.02, 0.05, 0.22], [0.16, 0.05, 0.16], [0.18, 0.06, 0.02], [0.10, 0.06, -0.08]], 0.028, { sides: 6, kind: 'metal', color: '#8a79c0' }); g.cyl(0.05, 0.065, 0.10, { sides: 10, kind: 'matte', color: '#f0c04a', bevel: 0.012 }).rotZ(-Math.PI / 2).move(-0.30, 0.05, -0.02).rotY(0); for (const e of [-0.028, 0.028]) g.box(0.09, 0.016, 0.016, { kind: 'metal', color: '#6b6f80' }).move(-0.36, 0.045, -0.02 + e); }, { word: CH_ALWAYS, line: 'bold' }); const m = ctx.prop(g, { shadow: false }); m.position.set(...AT.hook); return m; }

export class Roof {
  readonly boards: Mesh[] = []; readonly n: number[] = []; private readonly k = new Float32Array(3); private readonly v = new Float32Array(3); private t = 0; lit = 0; readonly text = ['て', 'ん', 'き'];
  constructor(ctx: SceneCtx, readonly ink: InkGlyphs, W: Words) {
    const g = ctx.geo(462), s = AT.signSize; g.group(() => { const o: V2[] = [[-0.52, -0.56], [0.54, -0.53], [0.52, 0.55], [-0.54, 0.53]]; g.plate(o.map(([x, y]): V2 => [x * s, y * s]), 0.10, { kind: 'wood', word: W.yard, color: '#2c2f35', bevel: 0.02, line: 'bold' }); for (let i = 0; i < 4; i++) { const a = o[i], b = o[(i + 1) % 4]; g.beam([a[0] * s, a[1] * s, 0.05], [b[0] * s, b[1] * s, 0.05], 0.07, 0.07, { kind: 'wood', word: W.yard, color: '#a87246' }); } g.sphere(0.035, { seg: 7, kind: 'gold', word: W.yard, color: '#e3b653' }).move(0, 0.50 * s, 0.09); });
    const geo = g.bake(); for (let i = 0; i < 3; i++) { const m = ctx.prop(geo, { shadow: false }); this.boards.push(m); this.n.push(ink.add(this.text[i], { position: [AT.sign[i], AT.signY, AT.signZ + 0.08], size: s * 0.88, style: 'paint', color: [0.96, 0.80, 0.42] })); } ctx.onUpdate((dt) => this.update(dt));
  }
  knock(i: number, k = 1): void { this.v[i] += 1.7 * k; }
  set(i: number, c: string): void { this.text[i] = c; this.ink.setChar(this.n[i], c); }
  /** Wind on the boards. */ wind = 1;
  private update(dt: number): void { const t = (this.t += dt), s = AT.signSize; for (let i = 0; i < 3; i++) { this.v[i] += (-this.k[i] * 46 - this.v[i] * 2.4 + this.wind * 1.6 * Math.sin(t * 3.1 + i * 2)) * dt; this.k[i] += this.v[i] * dt; const a = this.k[i] + 0.03 * Math.cos(i * 2.6), x = lean(AT.sign[i], 0), py = AT.signY + 0.5 * s, cx = x + Math.sin(a) * 0.5 * s, cy = py - Math.cos(a) * 0.5 * s, m = this.boards[i]; m.position.set(cx, cy, AT.signZ); m.rotation.z = a; lay(this.ink, this.n[i], cx, cy, AT.signZ + 0.085, s * 0.86, a); } }
  at(i: number, out: Vector3 = v): Vector3 { return out.copy(this.boards[i].position); }
}
