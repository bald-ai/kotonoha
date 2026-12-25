/**
 * a1d, everything that is only there to be looked at: cut stones that nobody has fetched, a sledge, a ladder, the wall where he practises (one word, again and again,
 * each time bigger), trees and grass, the first stars, and far down a river with one lamp on it.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { sled } from '../kit/arch';
import { Geo, clamp, mix, noise3, rng, type V2, type V3 } from '../kit/geo';
import { birds, Nature, Water } from '../kit/nature';
import type { Stage } from '../kit/stage';
import type { Words } from './a1d.land';
import { AT, SHOTS, Y } from './a1d.plan';

/** A block as it comes out of the wall: straight cuts, the marks of the wedges along one edge. */
export function cut(g: Geo, at: V3, w: number, h: number, d: number, yaw: number, word: number, o: { color?: string; marks?: boolean; tilt?: number } = {}): void {
  const c = o.color ?? '#dcc9a2';
  g.group(() => {
    g.box(w, h, d, { bevel: 0.05, kind: 'stone', color: c, word, line: 'normal' }).cuts(Math.max(2, Math.round(w * 2)), 'x').noise(0.03, 1.4, at[0] + at[2]).tint((x, y) => mix(c, '#b7a27c', clamp(0.55 - y / h + 0.4 * noise3(x * 2, y * 2, at[0]), 0, 1)));
    if (o.marks !== false) for (let i = 0; i < Math.floor(w / 0.24); i++) g.box(0.07, 0.15, 0.02, { color: '#7d6c55', kind: 'stone', word, line: 'thin', id: 0 }).move(-w / 2 + 0.16 + i * 0.24, h - 0.17, d / 2 + 0.005);
  }).rotZ(o.tilt ?? 0).rotY(yaw).move(at[0], at[1], at[2]);
}

export function stones(g: Geo, st: Stage, w: Words): void {
  const s = w.stone, up = (x: number, z: number): V3 => [x, st.height(x, z), z];
  // the yard: three groups, one big, one middle, one small
  cut(g, up(8.4, 1.0), 2.5, 1.15, 1.3, 0.14, s); cut(g, [8.1, 1.15, 0.95], 1.5, 0.72, 1.05, -0.10, s); cut(g, up(10.7, 1.9), 1.15, 0.8, 0.95, -0.35, s); cut(g, up(6.5, 2.3), 0.72, 0.5, 0.6, 0.6, s, { marks: false });
  cut(g, up(16.4, -1.2), 1.7, 1.5, 1.2, 0.3, s); cut(g, up(13.2, 0.9), 0.8, 0.5, 0.7, -0.5, s, { marks: false }); cut(g, up(3.2, 5.6), 0.62, 0.36, 0.5, 0.3, s, { marks: false });
  // chips where he works
  const r = rng(23); for (let i = 0; i < 34; i++) { const q = r.pick([[8.2, 2.6], [1.2, 0.4], [-1.4, 3.0], [11.6, 3.4]] as const), x = q[0] + r.bell() * 1.5, z = q[1] + r.bell() * 0.9, k = r.range(0.05, 0.15); g.box(k * 1.6, k * 0.6, k, { bevel: 0.01, kind: 'stone', color: r.pick(['#eadcbc', '#d8c6a0', '#c4b18c']), word: s, line: 'thin' }).rotY(r.range(0, 6)).move(x, st.height(x, z), z); }
  // a stone on a sledge, a rope, two rollers: nobody has come to fetch it
  st.put(sled, { word: s, length: 2.4 }, up(4.4, 3.1), -0.22); cut(g, [4.4, st.height(4.4, 3.1) + 0.42, 3.1], 1.35, 0.66, 0.8, -0.22, s, { marks: false });
  // a sawn face, big and calm: here he practises
  g.box(13.2, 2.62, 0.5, { bevel: 0.06, kind: 'stone', color: '#e6d8b8', word: w.dog, line: 'normal' }).cuts(8, 'x').noise(0.025, 0.9).move(9.75, 0.1, -3.22);
  // a ladder up to the ledge
  const a: V3 = [14.6, 0, -2.3], b: V3 = [14.8, 3.35, -3.5]; for (const d of [-0.32, 0.32]) g.beam([a[0] + d, a[1], a[2]], [b[0] + d, b[1], b[2]], 0.08, 0.08, { color: '#8a6040', kind: 'wood', word: w.dog, line: 'normal' }); for (let i = 1; i < 9; i++) { const k = i / 9, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k, x = a[0] + (b[0] - a[0]) * k; g.rod([x - 0.32, y, z], [x + 0.32, y, z], 0.03, { color: '#a07850', kind: 'wood', word: w.dog, line: 'thin', sides: 5 }); }
  // on the ledge: blocks along the back, so that the edge is not a table
  cut(g, [15.9, Y.ledge, -10.4], 2.2, 1.3, 1.4, -0.2, w.dog); cut(g, [16.6, Y.ledge, -7.6], 1.3, 0.8, 1.1, 0.35, w.dog); cut(g, [17.0, Y.ledge + 1.3, -10.5], 1.0, 0.6, 0.9, 0.1, w.dog, { marks: false }); cut(g, [-3.1, Y.ledge, -10.1], 0.9, 0.55, 0.7, 0.3, w.dog, { marks: false });
  // hammer and chisels on the bench, one very big mallet against the shed
  const [bx, by, bz] = AT.koishi[1]; g.rod([bx + 0.75, by + 0.44, bz - 0.2], [bx + 1.1, by + 0.44, bz - 0.05], 0.022, { color: '#8a6040', kind: 'wood', word: w.gold }); g.box(0.10, 0.10, 0.22, { color: '#5f5a58', kind: 'metal', word: w.gold, bevel: 0.015 }).move(bx + 1.12, by + 0.40, bz - 0.04);
  g.rod([-5.45, Y.shop, -4.65], [-5.55, Y.shop + 1.75, -4.95], 0.05, { color: '#8a6040', kind: 'wood', word: w.gold }); g.cyl(0.26, 0.26, 0.8, { sides: 12, color: '#9a7048', kind: 'wood', word: w.gold, bevel: 0.03 }).rotZ(Math.PI / 2).move(-5.05, Y.shop + 1.85, -4.98);
}
/** On the front of the ledge: one word, again and again, each bigger than the last. The last one does not fit on the rock any more. */
export const PRACTICE: readonly { at: V3; size: number }[] = [[3.75, 0.70, 0.40], [4.45, 0.82, 0.56], [5.4, 0.98, 0.80], [6.7, 1.18, 1.16], [8.55, 1.36, 1.7], [11.6, 1.40, 2.5]].map(([x, y, size]) => ({ at: [x, y, -2.93] as V3, size }));

export async function green(ctx: SceneCtx, st: Stage, w: Words): Promise<void> {
  const g = (x: number, z: number): number => st.height(x, z), n = new Nature(ctx, { word: w.stone, season: 'autumn', ground: g }), r = rng(3);
  n.pine([AT.tree[0], AT.tree[2]], { h: 6.4, lean: 0.24, seed: 4, word: w.book });
  // on the rock at the left: a wood that looks over the edge
  n.maple([-8.6, -6.4], { h: 4.2, seed: 5, lean: 0.24, word: w.stone, carpet: 24 }); n.pine([-11.6, -8.6], { h: 4.6, lean: -0.2, seed: 9 }); n.maple([-15.4, -5.2], { h: 3.6, seed: 8, tint: 'gold', carpet: 16 }); await ctx.breathe();
  // on the ledge at the right, and one in front that frames the picture
  n.maple([17.2, -5.4], { h: 4.4, seed: 12, lean: -0.18, word: w.dog, carpet: 26 }); n.pampas([14.2, -11.4], { h: 1.6, word: w.dog }); n.pampas([15.0, -11.7], { h: 1.3, seed: 4, word: w.dog }); n.pampas([-3.0, -11.9], { h: 1.2, seed: 6, word: w.dog }); await ctx.breathe();
  for (const [x, z, h, s] of [[-9.3, 6.3, 1.2, 1], [-9.0, 4.0, 0.9, 2], [-6.2, 5.9, 1.3, 3], [-5.9, 0.4, 0.9, 5], [-9.0, -0.6, 1.1, 7]] as const) n.reeds([x, z], { h, seed: s, count: 11, w: 0.8, word: w.water });
  n.pampas([2.2, 7.0], { h: 1.7, seed: 11 }); n.pampas([15.6, 5.2], { h: 2.0, seed: 13 }); n.pampas([16.6, 4.4], { h: 1.6, seed: 14 }); n.rock([14.6, 5.9], { r: 0.95, form: 'crag', seed: 3 }); n.rock([-14.2, 6.6], { r: 0.8, seed: 5 }); n.rock([1.4, 6.9], { r: 0.42, seed: 7 }); await ctx.breathe();
  for (let i = 0; i < 60; i++) { const x = r.range(-14, 17), z = r.range(-0.6, 7.6); if (Math.abs(x + 7.5) < 1.8 || (x > -1.5 && x < 1 && z < 2.2)) continue; n.tuft([x, g(x, z), z], { h: r.range(0.18, 0.42), blades: r.int(4, 7), seed: i }); }
  // cut faces show the marks of the drill: long straight lines, close together
  for (let i = 0; i < 40; i++) { const x = 3.4 + i * 0.32 + r.range(-0.04, 0.04), y0 = r.range(2.15, 2.4), y1 = 2.70; if (r.chance(0.35)) continue; n.ink.line([[x, y1, -2.94], [x + 0.02, (y0 + y1) / 2, -2.94], [x, y0, -2.94]], 0.028, { dark: 0.34, dry: 0.6, color: '#8b7a62', tint: 0.8, word: w.dog }); }
  for (let i = 0; i < 26; i++) { const x = -17 + i * 0.32, y1 = r.range(2.6, 4.1), y0 = r.range(0.4, 1.8); if (r.chance(0.3)) continue; n.ink.line([[x, y1, -0.75], [x, (y0 + y1) / 2, -0.7], [x + 0.03, y0, -0.62]], 0.03, { dark: 0.30, dry: 0.6, color: '#8b7a62', tint: 0.8, word: w.stone }); }
  n.done(); await ctx.breathe();
  // geese on their way home, very high
  birds(ctx, { from: [-90, 24, -78], to: [95, 33, -92], count: 9, seconds: 58, size: 1.5, spread: 3.2 } as never);
}

// ───────────────────────────────────────── far away

const STAR_V = /* glsl */ `
precision highp float; in vec3 position; in vec4 iP; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye, uFwd; uniform float uTime; uniform vec2 uOut; uniform vec4 uStars; out vec2 vP; out float vA; out float vDep;
void main() { vec3 c = iP.xyz; vec4 v = viewMatrix * vec4(c, 1.); float px = 2. * -v.z / (projectionMatrix[1][1] * uOut.y), s = abs(iP.w), big = step(iP.w, 0.); v.xy += position.xy * px * mix(1.6, 2.9, s) * (1. + big * 1.1) * uOut.y / 720.; vP = position.xy; vDep = dot(c - uEye, uFwd);
  vA = smoothstep(s * .75, s * .75 + .22, uStars.x) * (.72 + .28 * sin(uTime * (1.3 + s * 2.) + s * 60.)); gl_Position = projectionMatrix * v; }`;
const STAR_F = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vA; in float vDep; layout(location = 0) out vec4 o; void main() { if (hiddenAt(vDep)) discard; vec2 q = abs(vP); float r = length(vP), a = max(smoothstep(.55, .1, r), .55 * smoothstep(1., .0, q.x + q.y * 6.) + .55 * smoothstep(1., .0, q.y + q.x * 6.)); if (a * vA < .01) discard; o = vec4(vec3(1., .95, .82) * a * vA, a * vA * .6); }`;
/** The first three stars, and then more. `k` 0..1: how many have come out. */
export class Stars {
  readonly v = new Vector4(0, 0, 0, 0); readonly mesh: Mesh;
  constructor(ctx: SceneCtx) {
    const r = rng(77), n = 90, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const first = i < 3, x = first ? [-46, 22, 52][i] : r.range(-120, 120), y = first ? [44, 52, 40][i] : 20 + 60 * r() ** 1.2, s = first ? -0.02 - i * 0.03 : 0.18 + 0.8 * r(); a.set([x, y, -150, s], i * 4); }
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = (this.mesh = new Mesh(g, ctx.own(fxMaterial(STAR_V, STAR_F, { uEye: U.uEye, uFwd: U.uFwd, uTime: U.uTime, uStars: { value: this.v }, ...ctx.app.pipe.fxUniforms })))); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.visible = false; ctx.fx.add(m); ctx.own({ dispose: () => g.dispose() });
  }
  set k(x: number) { this.v.x = x; this.mesh.visible = x > 0.01; } get k(): number { return this.v.x; }
}

// ───────────────────────────────────────── somebody down there has a line, too

const LAMP_V = /* glsl */ `
precision highp float; in vec3 position; in vec4 iP; in vec4 iQ; in float iS;   // where it hangs, when it is lit · where it goes, when it sets out (below 0: it stays) · seed
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye, uFwd; uniform float uTime; uniform vec4 uLamps; out vec2 vP; out float vA; out float vDep;
void main() {
  float lit = smoothstep(iP.w, iP.w + .03, uLamps.x), k = iQ.w < 0. ? 0. : smoothstep(iQ.w, iQ.w + .55, uLamps.y); if (lit < .01) { gl_Position = vec4(2., 2., 2., 1.); vA = 0.; vDep = 1.; vP = vec2(0.); return; }
  vec3 c = mix(iP.xyz, iQ.xyz, k); c.y += abs(sin(k * 40. + iS * 9.)) * .28 * k * (1. - k) * 4.; vec3 right = normalize(vec3(-uFwd.z, 0., uFwd.x)); float f = .90 + .10 * sin(uTime * (3.1 + iS * 4.) + iS * 60.);
  vec3 q = c + (right * position.x + cross(right, uFwd) * position.y) * 2.5 * (.7 + .3 * lit) * f; vP = position.xy; vA = lit * f; vDep = dot(q - uEye, uFwd) - 5.; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
const LAMP_F = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vA; in float vDep; layout(location = 0) out vec4 o; void main() { if (hiddenAt(vDep)) discard; float r = length(vP); if (r > 1.) discard; float g = (1. - r) * (1. - r), c = smoothstep(.30, .16, r); o = vec4((vec3(1., .46, .14) * g * .80 + vec3(1., .88, .60) * c) * vA, c * vA * .8); }`;
/** From up there: where the sign of lamps lies in the picture of the river (0..1, y down), and how big it is. */
const DOWN = { eye: SHOTS.river.eye, look: SHOTS.river.look, tan: Math.tan((SHOTS.river.fov * Math.PI) / 360), x: 0.24, y: 0.745, w: 0.135, h: 0.36 } as const;

/** Far below, on the left: a river with one lamp. It is only drawn while one looks down there. */
export class Below {
  private readonly meshes: { visible: boolean }[] = []; readonly boat: Mesh; private readonly lamp; at = 0;
  constructor(ctx: SceneCtx, w: Words) {
    const g = new Geo(61), R: V2[] = [[-210, -230], [-160, -190], [-150, -160], [-112, -138], [-108, -112], [-76, -96], [-78, -74], [-50, -62], [-56, -42], [-42, -26]], y = -34;
    const land = (x: number, z: number): number => { let d = 99; for (let i = 1; i < R.length; i++) d = Math.min(d, seg(R[i - 1], R[i], x - 120, z - 130)); return y + Math.min(1, Math.max(0, (d - 7) / 16)) * (4 + 5 * noise3(x * 0.03, 0, z * 0.03)); };
    // from up there through a point of the picture down to the ground, and back
    const E = DOWN.eye, f0 = [DOWN.look[0] - E[0], DOWN.look[1] - E[1], DOWN.look[2] - E[2]], fl = Math.hypot(...f0), F = f0.map((a) => a / fl), rl = Math.hypot(F[0], F[2]), A = [-F[2] / rl, 0, F[0] / rl], B = [A[1] * F[2] - A[2] * F[1], A[2] * F[0] - A[0] * F[2], A[0] * F[1] - A[1] * F[0]];
    const down = (u: number, v: number): V3 => { const a = (u - 0.5) * 2 * DOWN.tan * (16 / 9), b = (0.5 - v) * 2 * DOWN.tan, D = [0, 1, 2].map((i) => F[i] + A[i] * a + B[i] * b); let t = 20; while (t < 240 && E[1] + D[1] * t > land(E[0] + D[0] * t + 120, E[2] + D[2] * t + 130) + 1.1) t += 0.5; return [E[0] + D[0] * t, E[1] + D[1] * t, E[2] + D[2] * t]; };
    const field = (x: number, z: number): boolean => { const q = [x - E[0], y + 3 - E[1], z - E[2]], d = q[0] * F[0] + q[1] * F[1] + q[2] * F[2], u = 0.5 + (q[0] * A[0] + q[2] * A[2]) / d / DOWN.tan / (32 / 9), v = 0.5 - (q[0] * B[0] + q[1] * B[1] + q[2] * B[2]) / d / DOWN.tan / 2; return Math.abs(u - DOWN.x) < DOWN.w * 0.5 + 0.045 && Math.abs(v - DOWN.y) < DOWN.h * 0.5 + 0.09; };
    this.lamps = new Lamps(ctx, down, r0(R));
    g.terrain(260, 260, 34, 34, land, { kind: 'ground', color: '#5d6b50', word: w.hill }).move(-120, 0, -130);
    const r = rng(9); for (let i = 0; i < 700; i++) { const c = i % 14, gx = -215 + ((i - c) / 14) * 3.6, gz = -225 + (((i - c) / 14) * 61) % 195, x = gx + r.bell() * 9, z = gz + r.bell() * 6; let d = 99; for (let k = 1; k < R.length; k++) d = Math.min(d, seg(R[k - 1], R[k], x, z)); if (d < 10) continue; const h = r.range(2.0, 5.2); if (field(x, z)) continue; g.cone(h * 0.30, h, { sides: 5, kind: 'foliage', color: r.pick(['#3f6b52', '#8a4a2e', '#4d7a5a']), word: w.hill, line: 'thin' }).move(x, y + 1.5, z); }
    const m = ctx.add(g, { shadow: false }); this.meshes.push(m); const wa = new Water(ctx, { word: w.hill }); wa.river(R.map((p) => [p[0], y + 0.8, p[1]] as const), 7.5); const before = new Set(ctx.scene.children); wa.done(); for (const c of ctx.scene.children) if (!before.has(c)) this.meshes.push(c);
    const b = new Geo(62); b.box(0.9, 0.5, 3.4, { bevel: 0.15, color: '#4a3428', kind: 'wood', word: w.hill }).taper(0.8); b.rod([0, 0.4, -1.1], [0, 2.0, -1.1], 0.05, { color: '#4a3428', kind: 'wood', word: w.hill }); b.sphere(0.34, { color: '#ffd98c', kind: 'emissive', word: w.hill, seg: 8 }).move(0, 1.7, -0.8); this.boat = ctx.prop(b, { shadow: false }); this.meshes.push(this.boat);
    this.lamp = ctx.light([-60, y + 2.6, -58], { r: 5.5, color: '#ffb455' }); this.path = R; this.y = y + 0.85; this.show(false); this.go(0.35);
  }
  private readonly path: V2[]; private readonly y: number;
  readonly lamps: Lamps;
  show(on: boolean): void { for (const m of this.meshes) m.visible = on; this.lamp.power = on ? 1 : 0; this.lamps.mesh.visible = on && this.lamps.v.x > 0; }
  /** Along the river, 0..1. */
  go(k: number): void { this.at = k; const p = this.path, f = clamp(k, 0, 0.999) * (p.length - 1), i = Math.floor(f), t = f - i, a = p[i], b = p[i + 1], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; this.boat.position.set(x, this.y, z); this.boat.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); this.lamp.move(x, this.y + 1.8, z); }
}
function seg(a: V2, b: V2, x: number, z: number): number { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
/** Every other bend of the river: people live there. */
const r0 = (R: readonly V2[]): V2[] => R.filter((_, i) => i > 1 && i < 8);

/**
 * Lamps down in the valley. First a few windows along the river, then a field full of people with lanterns: 日. One line comes from the boat, the one in the middle makes
 * room for it: 目. `v.x` 0..1: how many are lit · `v.y` 0..1: how far the last line has come.
 */
export class Lamps {
  readonly v = new Vector4(0, 0, 0, 0); readonly mesh: Mesh;
  constructor(ctx: SceneCtx, down: (u: number, v: number) => V3, homes: V2[]) {
    const r = rng(41), P: number[] = [], Q: number[] = [], S: number[] = [], put = (a: V3, lit: number, b: V3 = a, go = -1): void => { P.push(...a, lit); Q.push(...b, go); S.push(r()); };
    for (const [i, h] of homes.entries()) for (let k = 0; k < 3; k++) put([h[0] + (i & 1 ? 1 : -1) * r.range(11, 17), -30.5 + r.range(-0.6, 0.8), h[1] + r.range(-7, 7)], 0.02 + 0.24 * r());
    const { x, y, w, h } = DOWN, at = (a: number, b: number): V3 => down(x + (a - 0.5) * w + r.range(-0.0012, 0.0012), y + (b - 0.5) * h + r.range(-0.002, 0.002)), row = (n: number, from: V2, to: V2, t0: number, t1: number, mv?: { to: number; go: number }): void => { for (let i = 0; i < n; i++) { const k = i / (n - 1), a = from[0] + (to[0] - from[0]) * k, b = from[1] + (to[1] - from[1]) * k; put(at(a, b), t0 + (t1 - t0) * k, mv ? at(a, mv.to) : undefined, mv ? mv.go : -1); } };
    // in the order in which one writes it
    row(11, [0, 0], [0, 1], 0.30, 0.46); row(6, [0.17, 0], [1, 0], 0.48, 0.56); row(10, [1, 0.1], [1, 1], 0.57, 0.70); row(5, [0.17, 0.5], [0.83, 0.5], 0.73, 0.80, { to: 0.335, go: 0.12 }); row(5, [0.17, 1], [0.83, 1], 0.83, 0.90);
    // the one from the boat: they get off one after another
    for (let i = 0; i < 5; i++) { const b = down(0.525 + 0.004 * i, 0.775 + 0.004 * (i & 1)); put([b[0], b[1] + 0.4, b[2]], 0.94 + 0.008 * i, at(0.17 + 0.165 * i, 0.665), 0.02 + 0.085 * i); }
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('iQ', new InstancedBufferAttribute(new Float32Array(Q), 4)); g.setAttribute('iS', new InstancedBufferAttribute(new Float32Array(S), 1)); g.instanceCount = S.length;
    const m = (this.mesh = new Mesh(g, ctx.own(fxMaterial(LAMP_V, LAMP_F, { uEye: U.uEye, uFwd: U.uFwd, uTime: U.uTime, uLamps: { value: this.v }, ...ctx.app.pipe.fxUniforms })))); m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.visible = false; m.name = 'lamps'; ctx.fx.add(m); ctx.own({ dispose: () => g.dispose() });
  }
  lit(k: number): void { this.v.x = k; this.mesh.visible = k > 0; }
}
