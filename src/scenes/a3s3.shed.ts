/**
 * III-3: the black shed. A doll's house with its front open and no light in it at all, until somebody's eye shines in through the hole in the side.
 * A lift that a very strong arm turns from outside, a gallery under the roof, three drawers. Writing is only there where there is light.
 */
import { Vector3, Vector4, type Mesh, type RawShaderMaterial } from 'three';
import { PIGMENT as Q } from '../core/look-palette';
import { worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { Lights } from '../game/lamps';
import { circle, Geo, mix, rng, TAU, type Part, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { IRON, snowCap, snowSlab } from './a3s4.town';
import { C, P } from './a3s3.plan';

export const TIMBER = '#6b4f3e', TIMBER2 = '#4a372f', BOARD = '#6f5a4c', RUST2 = '#6b3a2b', BRASS = { color: Q.goldLeaf, kind: 'metal' as const }, IR = { color: IRON, kind: 'metal' as const }, ROPE = '#a08a62';
const S = P.shed, W = S.x1 - S.x0, D = S.z1 - S.z0, cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2, H = S.h, zb = S.z0 + 0.12;
/** Where its ropes run over their wheels, above the drawers. */
const LIFT_TOP = 5.95;
/** The gallery under the roof: where she walks when she is up. */
export const GALLERY = { y: P.liftTop, z0: S.z0 + 0.35, z1: P.lift[2] - 0.72, x0: S.x0 + 0.5, x1: S.x1 - 0.5 };

/**
 * What stands inside is drawn in black until light falls on it. The light is a cone from the eye of the machine; where it hits, the drawing comes out of the
 * dark. uBeam: where the eye is, w = how strong; uAim: where it looks, w = how much light there is in here altogether (after the last night: 1).
 * uEmber: the heart in its drawer. With every beat it throws its red on everything that stands around it.
 */
const DARK = /* glsl */ `
{ float inside = step(${(S.x0 + 0.05).toFixed(2)}, W.x) * step(W.x, ${(S.x1 - 0.05).toFixed(2)}) * step(${(S.z0 - 0.02).toFixed(2)}, W.z) * step(W.z, ${(S.z1 - 0.12).toFixed(2)}) * step(W.y, ${(H + 0.15).toFixed(2)});
  if (inside > .5 && kind != 3) {
    vec3 d = W - uBeam.xyz; float l = dot(d, uAim.xyz), r = length(d - uAim.xyz * l), cone = smoothstep(.36 * l + .5, .16 * l, r + (nz.r - .5) * .9) * uBeam.w, face = .45 + .55 * max(dot(N, normalize(uBeam.xyz - W)), 0.);
    float lit = max(cone * face, uAim.w), rim = .05 + .10 * smoothstep(${(S.z0 + 2.6).toFixed(2)}, ${S.z1.toFixed(2)}, W.z); vec3 own = vCol.rgb; float ink0 = .76 * smoothstep(.56, .06, dot(own, vec3(.3, .59, .11)));
    C = mix(vec3(.055, .07, .15) + own * .10, shine(own * vec3(1.12, .96, .70) * (.62 + .5 * face), N, W), lit); lum = 0.;
    float drawn = 1. - (1. - ink0 * .8) * (1. - extra) * (1. - .30 * (1. - face)); tone = mix(.93 + .07 * nz.g - rim, drawn, lit); shadeOf *= .3;
    if (uEmber.w > .003) { vec3 e = uEmber.xyz - W; float q = min(1., exp(-dot(e, e) * .075) * (.26 + .74 * max(dot(N, normalize(e)), 0.)) * (.7 + .6 * nz.r) * uEmber.w) * (1. - lit * .85); C = mix(C, own * vec3(4.2, 1.05, .60) + vec3(.52, .05, .02), q); tone = mix(tone, drawn * .85, q); flood = max(flood, clamp((4.6 * sqrt(uEmber.w) - length(e) + (nz.g - .5) * .9) * uPpm, -900., 900.)); } // (a small flood that comes and goes with every beat: red, before the shed has any colour of its own)
  } }`;

export class Shed {
  readonly u = { uBeam: { value: new Vector4(0, 5, 0, 0) }, uAim: { value: new Vector4(1, 0, 0, 0) }, uEmber: { value: new Vector4(P.drawers.heart - 0.15, P.drawers.y + 0.1, P.drawers.z + 1.0, 0) } };
  readonly mat: RawShaderMaterial;
  lift!: Mesh; rope!: Mesh; weight!: Mesh; drum!: Mesh; readonly drawers = {} as Record<'note' | 'coat' | 'heart', Mesh>;
  constructor(readonly ctx: SceneCtx) { this.mat = ctx.own(perStage(worldMaterial({ head: '//DARK', frag: DARK, uniforms: this.u }), '//DARK', '', 'uniform vec4 uBeam; uniform vec4 uAim; uniform vec4 uEmber;')); }
  /** The eye shines from here in this direction. */
  beam(from: Vector3, dir: Vector3, k: number): void { this.u.uBeam.value.set(from.x, from.y, from.z, k); const a = this.u.uAim.value; a.set(dir.x, dir.y, dir.z, a.w); }
  /** One beat of the heart in its drawer. */
  ember(k: number): void { this.u.uEmber.value.w = k; }
  /** Is there any light in here at all? */ get lit(): boolean { return this.u.uBeam.value.w > 0.01 || this.u.uAim.value.w > 0.01; }
  /** How bright a point in here is, for the writing. */
  light(x: number, y: number, z: number): number { const b = this.u.uBeam.value, a = this.u.uAim.value, dx = x - b.x, dy = y - b.y, dz = z - b.z, l = dx * a.x + dy * a.y + dz * a.z, r = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - l * l)), k = Math.max(0, Math.min(1, (0.36 * l + 0.5 - r) / (0.20 * l + 0.5))); return Math.max(a.w, k * b.w); }

  async build(L: Lights): Promise<{ lamp: V3 }> {
    const { ctx } = this, g = ctx.geo(9), r = rng(31), T = { color: TIMBER, kind: 'wood' as const, bevel: 0.03, line: 'normal' as const }; g.paint({ word: C.shed, kind: 'wood' });
    g.box(W, 0.14, D, { color: '#5a463a', bevel: 0.02 }).move(cx, -0.09, cz); for (let i = 1; i < 12; i++) g.box(0.02, 0.012, D - 0.1, { color: TIMBER2, line: 'thin' }).move(S.x0 + (i * W) / 12, 0.05, cz);
    // walls: boards of different ages. The left one has lost its upper half
    const boards = (x0: number, z0: number, x1: number, z1: number, n: number, h: (i: number) => number): void => { const dx = (x1 - x0) / n, dz = (z1 - z0) / n, l = Math.hypot(dx, dz), a = Math.atan2(-dz, dx); for (let i = 0; i < n; i++) { const hh = h(i); if (hh > 0.05) g.box(l * 0.965, hh, 0.07, { color: mix('#6d5647', '#4d3d38', r()), line: 'thin' }).rotY(a).move(x0 + dx * (i + 0.5), 0, z0 + dz * (i + 0.5)); } };
    boards(S.x0, S.z0, S.x1, S.z0, 22, () => H + 0.5 + (r() - 0.5) * 0.06); boards(S.x1 - 0.06, S.z0, S.x1 - 0.06, S.z1, 15, () => H); boards(S.x0 + 0.06, S.z0, S.x0 + 0.06, S.z1, 14, (i) => (i < 1 || i === 13 ? H : 2.3 + 0.5 * Math.sin(i * 2.1) - (i === 7 ? 0.8 : 0) + (r() - 0.5) * 0.3));
    for (const x of [S.x0, S.x1]) { g.box(0.36, H + 0.1, 0.36, { ...T, line: 'bold' }).move(x, -0.1, S.z1 - 0.05); g.box(0.24, H, 0.24, T).move(x + (x < cx ? 0.14 : -0.14), 0, S.z0 + 0.15); } g.box(0.24, H, 0.24, T).move(S.x1 - 0.14, 0, cz);
    g.box(W + 0.7, 0.36, 0.36, { ...T, line: 'bold' }).move(cx, H - 0.1, S.z1 - 0.05); for (const z of [S.z0 + 0.15, cz]) g.box(W, 0.24, 0.24, T).move(cx, H - 0.1, z); g.box(0.2, 0.2, D, T).move(S.x0 + 0.1, H - 0.1, cz);
    for (const s of [-1, 1]) { const x = s < 0 ? S.x0 : S.x1; g.beam([x - s * 0.05, H - 1.35, S.z1 - 0.05], [x - s * 1.25, H - 0.05, S.z1 - 0.05], 0.2, 0.2, T); }
    // half a front: boards up to the hip on the right, so that there is only one way in
    boards(14.8, S.z1 - 0.1, S.x1 - 0.1, S.z1 - 0.1, 6, (i) => 1.15 + 0.12 * Math.sin(i * 1.9)); g.box(S.x1 - 14.7, 0.14, 0.12, T).move((S.x1 + 14.7) / 2, 0.86, S.z1 - 0.02); g.box(0.2, 1.5, 0.2, T).move(14.75, 0, S.z1 - 0.08);
    await ctx.breathe();
    // the gable, a round hole in it, and a roof that is mostly snow
    const peak = H + 1.95; g.plate([[-W / 2 - 0.05, H + 0.2], [W / 2 + 0.05, H + 0.2], [0, peak + 0.05]], 0.08, { color: BOARD, holes: [circle(0.36, 14).map((p) => [p[0], H + 0.95 + p[1]] as V2)] }).move(cx, 0, S.z1 - 0.22);
    for (let i = 1; i < 14; i++) { const x = -W / 2 + (i * W) / 14, h = (1 - Math.abs(x) / (W / 2)) * (peak - H - 0.25); if (h > 0.12 && Math.abs(x) > 0.45) g.box(0.02, h, 0.03, { color: TIMBER2, line: 'thin' }).move(cx + x, H + 0.22, S.z1 - 0.165); }
    const slope = Math.atan2(peak - H - 0.1, W / 2 + 0.2), len = (W / 2 + 0.75) / Math.cos(slope);
    for (const s of [-1, 1]) { g.box(len, 0.12, D + 1.3, { color: TIMBER2, bevel: 0.02 }).move(len / 2, 0, 0).rotZ(-slope).rotY(s < 0 ? Math.PI : 0).move(cx, peak - 0.02, cz + 0.25); snowSlab(g, len + 0.1, D + 1.5, 0.48, { seed: 21 + s, sag: 0.24, round: 0.35 }).move(len / 2, 0.08, 0).rotZ(-slope).rotY(s < 0 ? Math.PI : 0).move(cx, peak, cz + 0.28).paint({ word: C.ground }); }
    // a glass house for one lamp on the ridge. Only somebody very tall can reach it
    const lx = cx - 0.2, ly = peak + 0.25, lz = S.z1 - 0.35, gl = L.paper;
    g.group(() => { g.box(1.5, 0.5, 1.5, { color: TIMBER, kind: 'wood', bevel: 0.03 }).move(0, -0.25, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.10, 1.25, 0.10, { ...IR }).move(a * 0.54, 0.25, b * 0.54); g.box(1.28, 0.08, 1.28, { ...IR }).move(0, 1.46, 0); g.cyl(1.12, 0.10, 0.62, { sides: 4, flat: true, color: RUST2, kind: 'metal' }).rotY(Math.PI / 4).move(0, 1.52, 0); g.rod([0, 2.1, 0], [0, 2.85, 0], 0.028, { ...IR }); g.plate([[0, 0], [0.62, 0.10], [0.62, 0.24], [0, 0.16]], 0.03, { ...BRASS }).move(0.02, 2.55, 0); g.sphere(0.08, { seg: 7, ...BRASS }).move(0, 2.9, 0); for (const y of [0.55, 1.05]) for (const [x, z, a] of [[0, 0.55, 0], [0.55, 0, Math.PI / 2], [-0.55, 0, Math.PI / 2]] as const) g.box(1.05, 0.035, 0.035, { ...IR, line: 'thin' }).rotY(a).move(x, y, z); }, { word: C.shed, line: 'bold' }).move(lx, ly, lz);
    gl.paint({ kind: 'paper', line: 'normal', word: C.litRoof }); for (const [x, z, a] of [[0, 0.5, 0], [0.5, 0, Math.PI / 2], [-0.5, 0, -Math.PI / 2]] as const) L.mark(gl.quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1.2, 0], [-0.5, 1.2, 0], { color: '#ffcb72', kind: 'paper', word: C.litRoof }).rotY(a).move(lx + x, ly + 0.26, lz + z), ROOF); const lamp: V3 = [lx, ly + 0.85, lz]; L.glow(lamp, 6.4, '#ffb455', ROOF); L.glow(lamp, 2.4, '#ffe0a0', ROOF); snowCap(g, 0.95, 0.40).move(lx, ly + 1.72, lz).paint({ word: C.ground });
    await ctx.breathe();
    // the gallery, its posts and rail; shelves and what people keep in sheds
    const G = GALLERY; g.box(G.x1 - G.x0 + 0.7, 0.10, G.z1 - G.z0 + 0.35, { color: TIMBER, bevel: 0.015 }).move(cx, G.y - 0.11, (G.z0 + G.z1) / 2 - 0.08); for (const x of [G.x0 - 0.05, 11.1, 15.8, G.x1 + 0.05]) g.box(0.16, G.y, 0.16, T).move(x, 0, G.z1 - 0.02);
    for (const [a, b] of [[G.x0 - 0.05, P.lift[0] - 1.05], [P.lift[0] + 1.05, G.x1 + 0.05]] as const) { g.box(b - a, 0.07, 0.07, T).move((a + b) / 2, G.y + 0.62, G.z1 + 0.02); for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.3))) g.box(0.07, 0.65, 0.07, T).move(x, G.y, G.z1 + 0.02); }
    g.box(7.6, 0.10, 0.62, { color: TIMBER, bevel: 0.015 }).move(cx + 0.35, P.drawers.y - 0.56, zb + 0.30);
    for (const [x, h] of [[9.75, 1.0], [10.3, 1.25], [10.85, 0.85], [11.6, 1.15], [12.2, 0.9]] as const) { g.rod([x, 2.72, zb + 0.06], [x, 2.72 - h, zb + 0.08], 0.03, { color: '#9a7a58', kind: 'wood' }); g.box(0.28, 0.13, 0.07, { ...IR }).move(x, 2.72 - h - 0.06, zb + 0.09); } g.box(3.3, 0.08, 0.08, T).move(10.95, 2.8, zb + 0.06);
    for (const [x, z, R] of [[9.75, -6.9, 0.42], [10.5, -7.2, 0.3]] as const) for (let i = 0; i < 4; i++) g.tube(circle(R - i * 0.01, 12).map((p) => [x + p[0], 0.12 + i * 0.13, z + p[1]] as V3), 0.065, { closed: true, sides: 6, color: ROPE, kind: 'cloth' });
    g.box(1.3, 0.8, 0.8, { color: '#7d684f', bevel: 0.02 }).move(11.8, 0.05, -7.1); for (const s of [-1, 1]) g.box(0.09, 0.84, 0.84, { color: TIMBER2 }).move(11.8 + s * 0.4, 0.04, -7.1); g.box(0.8, 0.6, 0.7, { color: '#8a745a', bevel: 0.02 }).rotY(0.2).move(12.1, 0.85, -7.15); g.lathe([[0.32, 0], [0.4, 0.3], [0.4, 0.6], [0.32, 0.9], [0, 0.9]], { sides: 14, color: '#6d5540' }).move(16.5, 0.05, -6.9);
    // the way of the lift: two rails, a beam with a wheel, the rope over a second wheel out through the wall to the drum
    const [fx, , fz] = P.lift, top = LIFT_TOP; for (const s of [-1, 1]) g.box(0.12, top, 0.12, { color: TIMBER2, line: 'normal' }).move(fx + s * 1.05, 0, fz - 0.1); g.box(2.36, 0.18, 0.2, T).move(fx, top - 0.02, fz - 0.1);
    for (const s of [-1, 1]) g.cyl(0.17, 0.17, 0.09, { sides: 14, ...BRASS, bevel: 0.02 }).rotX(Math.PI / 2).move(fx + s * 0.80, top - 0.04, fz + 0.03); g.rod([S.x0 - 0.18, top - 0.02, P.crank[2]], [fx - 0.86, top + 0.12, fz + 0.06], 0.018, { color: ROPE, line: 'thin' }); g.rod([fx - 0.80, top + 0.13, fz + 0.06], [fx + 0.80, top + 0.13, fz + 0.06], 0.018, { color: ROPE, line: 'thin' }); g.cyl(0.18, 0.18, 0.10, { sides: 12, ...BRASS, bevel: 0.02 }).rotX(Math.PI / 2).move(S.x0 - 0.02, top - 0.18, P.crank[2]); g.rod([S.x0 - 0.18, top - 0.10, P.crank[2] + 0.05], [S.x0 - 0.18, P.crank[1] + 0.1, P.crank[2] + 0.05], 0.018, { color: ROPE, line: 'thin' });
    g.paint({ word: C.ground }); ctx.add(g, { material: this.mat });
    return { lamp };
  }
  /** What moves: the platform, its rope, the drum outside, the drawers. */
  props(): void {
    const { ctx } = this, mk = (seed: number, f: (g: Geo) => void): Mesh => { const g = ctx.geo(seed); g.paint({ word: C.shed, kind: 'wood' }); f(g); return ctx.prop(g, { material: this.mat, shadow: false }); }, [fx, , fz] = P.lift;
    this.lift = mk(41, (g) => { g.group(() => { for (let i = 0; i < 6; i++) g.box(0.29, 0.09, 1.25, { color: mix('#8a6a50', '#6b4f3e', (i * 0.37) % 1), bevel: 0.012, line: 'use' }).move(-0.76 + i * 0.305, 0, 0); for (const z of [-0.5, 0.5]) g.box(1.86, 0.10, 0.12, { color: TIMBER2 }).move(0, -0.08, z); for (const s of [-1, 1]) { g.box(0.06, 0.62, 0.06, { ...IR }).move(s * 0.90, 0.0, 0); g.tube(circle(0.06, 9).map((p) => [s * 0.90 + p[0], 0.68 + p[1], 0] as V3), 0.014, { closed: true, sides: 4, ...IR, line: 'thin' }); } }); }); this.lift.position.set(fx, 0.09, fz);
    this.rope = mk(42, (g) => { for (const s of [-1, 1]) g.rod([s * 0.90, 0, 0], [s * 0.90, 1, 0], 0.02, { color: ROPE, line: 'thin' }); }); this.rope.position.set(fx, 0.82, fz); this.setLift(0);
    this.drum = mk(43, (g) => { g.group(() => { g.cyl(0.36, 0.36, 0.09, { sides: 16, color: TIMBER2, bevel: 0.02 }).rotX(Math.PI / 2); g.cyl(0.21, 0.21, 0.16, { sides: 14, color: ROPE, kind: 'cloth' }).rotX(Math.PI / 2).move(0, 0, -0.14); g.box(0.12, 0.12, 0.22, { ...BRASS, line: 'use' }).move(0, -0.06, 0.12); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; g.box(0.06, 0.26, 0.03, { color: TIMBER }).move(0, 0.07, 0.05).rotZ(a); } }); }); this.drum.position.set(...P.crank);
    for (const [k, n] of [['note', 3], ['coat', 3], ['heart', 3]] as const) { const m = mk(44, (g) => { g.group(() => { g.box(1.72, 0.92, 0.62, { color: '#7a5d48', bevel: 0.02 }); g.box(1.62, 0.82, 0.05, { color: '#8d6c52', bevel: 0.015, line: 'use' }).move(0, 0.05, 0.32); g.box(0.36 * n + 0.20, 0.50, 0.02, { color: '#f4ecda', kind: 'stone', bevel: 0.008, line: 'normal' }).move(0, 0.28, 0.352); for (const e of [-1, 1]) g.sphere(0.022, { seg: 6, ...BRASS, line: 'thin' }).move(e * (0.18 * n + 0.04), 0.53, 0.372); g.sphere(0.055, { seg: 8, ...BRASS }).move(0, 0.16, 0.39); }); }); m.position.set(P.drawers[k], P.drawers.y - 0.46, zb + 0.32); this.drawers[k] = m; }
  }
  setLift(k: number): void { const y = 0.09 + P.liftTop * k; this.lift.position.y = y; this.rope.position.y = y + 0.73; this.rope.scale.y = Math.max(0.05, LIFT_TOP - 0.05 - y - 0.73); }
}
/** The group of the roof lamp (see GL in a3s3.yard.ts; kept here to avoid a circle). */
export const ROOF = 2;
export type { Part };
