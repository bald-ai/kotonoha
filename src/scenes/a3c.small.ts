/**
 * a3c: small things. Four stuffed birds on a perch, a toy mouse on the other side of the gap, the window in the pipe and what goes by behind it, the roof under the moon.
 */
import type { Mesh, RawShaderMaterial } from 'three';
import { Performer, wave, type Clips } from '../chars/perform';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { worldMaterial } from '../core/materials';
import { Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import type { Lights } from '../game/lamps';
import { circle, curve, Geo, noise2, type Brush, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { face } from './a3c.cat';
import { LG, OAK, OAK_D, OAK_L, PIPE } from './a3c.hall';
import { C, P } from './a3c.plan';

/** Where the birds sit; the rabbit has the place in the middle. */
export const BIRDS: { x: number; tag: V3 }[] = [-1.88, -0.95, 0.95, 1.88].map((d) => ({ x: P.perch[0] - 0.45 + d, tag: [P.perch[0] - 0.45 + d, P.perch[1] - 0.30, P.perch[2] + 0.32] as V3 }));
/** The part of the pipe that is a window: from and to, of 64. */
const W0 = 21, W1 = 27;

export interface Small { mouse: Mesh; flow: Mesh; glass: GlassCat; stream: { value: Float32Array }; /** two of them */ bowls: Mesh[] }
export function small(ctx: SceneCtx): Small {
  const g = ctx.geo(260), [px, py, pz] = P.perch; g.paint({ word: C.birds });
  // the perch: a long rod on two brackets, and on it four birds that have not moved for a hundred years
  g.rod([px - 2.8, py, pz], [px + 1.85, py, pz], 0.045, { color: OAK_L, kind: 'wood', sides: 7 }); for (const x of [px - 2.55, px + 1.6]) g.beam([x, py - 0.05, pz], [x, py - 0.35, -4.6], 0.06, 0.08, { color: OAK_D, kind: 'wood' });
  const bird = (x: number, c: string, belly: string, s: number, k: number): void => { g.group(() => { g.sphere(0.17, { seg: 13, color: c, kind: 'cloth' }).scale(0.9, 1.2, 1).move(0, 0.24, 0).tint((_x, y, z) => (z > 0.05 && y < 0.30 ? belly : undefined)); g.sphere(0.115, { seg: 12, color: c, kind: 'cloth' }).move(0, 0.46, 0.05); g.cone(0.032, 0.11, { sides: 6, color: Q.ginkgo }).rotX(Math.PI / 2).move(0, 0.45, 0.15); for (const q of [-1, 1]) { g.sphere(0.022, { seg: 7, color: INK.sumi, kind: 'ink' }).move(q * 0.06, 0.49, 0.135); g.sphere(0.12, { seg: 9, color: c, kind: 'cloth' }).scale(0.35, 1.05, 0.8).move(q * 0.15, 0.25, -0.02); g.rod([q * 0.05, 0.05, 0.03], [q * 0.05, -0.01, 0.05], 0.012, { color: Q.ochre, sides: 4 }); } if (k === 1) for (const q of [-0.03, 0, 0.03]) g.cone(0.018, 0.10, { sides: 4, color: Q.vermilion }).rotZ(q * 9).move(q, 0.55, 0.03); if (k === 2) g.plate([[-0.03, 0], [0.03, 0], [0.06, 0.32], [-0.06, 0.32]] as V2[], 0.02, { color: c }).rotX(-0.7).move(0, 0.12, -0.13); if (k === 3) g.cyl(0.05, 0.065, 0.05, { sides: 9, color: INK.sumi }).move(0, 0.565, 0.04); }).scale(s).rotY(x * 0.35 - 2.3).move(x, py + 0.03, pz); };
  bird(BIRDS[0].x, Q.azurite, Q.azuritePale, 1.0, 0); bird(BIRDS[1].x, Q.barkDeep, Q.clay, 0.82, 1); bird(BIRDS[2].x, Q.malachite, '#e8e2b8', 0.9, 2); bird(BIRDS[3].x, '#4b4552', Q.stone, 1.12, 3);
  // the window in the pipe: the back half of a tube, dark inside, and a brass frame
  const path = curve(PIPE, 64), n = W1 - W0; g.sheet(n, 10, (u, v) => { const i = W0 + u * n, a = path[Math.floor(i)], b = path[Math.min(64, Math.floor(i) + 1)], t = i - Math.floor(i), p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, q = v * Math.PI; return [p[0] - (dy / l) * Math.cos(q) * 0.215, p[1] + (dx / l) * Math.cos(q) * 0.215, p[2] - Math.sin(q) * 0.215]; }, { color: '#2b2230', kind: 'metal', word: C.pipe, double: true, line: 'thin' });
  for (const s of [-1, 1]) g.tube(path.slice(W0, W1 + 1).map((p, i, l) => { const b = l[Math.min(l.length - 1, i + 1)], a = l[Math.max(0, i - 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1; return [p[0] - (dy / q) * s * 0.225, p[1] + (dx / q) * s * 0.225, p[2] + 0.01] as V3; }), 0.03, { sides: 6, color: Q.goldLeaf, kind: 'metal', word: C.pipe });
  ctx.add(g, { shadow: false });
  // fur that runs by: a tube with the patches of the cat on it, open from uS.x to uS.y of its length
  const f = ctx.geo(261); f.paint({ word: 63, kind: 'cloth', color: '#f6ecd8', line: 'bold' }); f.tube(path.slice(W0 - 1, W1 + 2), 0.165, { sides: 14, caps: false }); const stream = { value: new Float32Array([0, 0, 0, 0]) }, m = ctx.own(perStage(worldMaterial({ head: '//FUR', uniforms: { uS: stream }, vert: 'vFu = uv; wp += n * .012 * sin(uv.x * 26. - uS.z * 30.);', surface: '{ float q = vFu.x + .2 - uS.z * 2.6; if (vFu.x > uS.x || vFu.x < uS.y) discard; float a = texture(uNoise, vec2(q * .21, vFu.y * .5 + .1)).g; C = mix(C, vec3(.85, .54, .26), step(.56, a)); C = mix(C, vec3(.30, .24, .23), step(.60, texture(uNoise, vec2(q * .17 + .5, vFu.y * .5 + .6)).g)); }' }), '//FUR', 'uniform vec4 uS; out vec2 vFu;', 'uniform vec4 uS; in vec2 vFu;') as RawShaderMaterial);
  const flow = ctx.prop(f, { material: m, shadow: false }); flow.visible = false; const glass = ctx.actor(new GlassCat(63), [P.glass[0], P.glass[1], P.glass[2]]); glass.nav = null; glass.prints = false; glass.visible = false;
  const mo = ctx.geo(262); mo.paint({ word: C.mid }); mo.sphere(0.075, { seg: 10, color: '#8d95a8', kind: 'cloth' }).scale(1.5, 0.95, 1).move(0, 0.07, 0); for (const s of [-1, 1]) { mo.sphere(0.035, { seg: 8, color: Q.plum }).scale(1, 1, 0.35).move(0.06, 0.145, s * 0.045); mo.sphere(0.012, { seg: 6, color: INK.sumi, kind: 'ink' }).move(0.105, 0.09, s * 0.03); mo.cyl(0.03, 0.03, 0.02, { sides: 9, color: Q.goldLeaf, kind: 'metal' }).rotX(Math.PI / 2).move(-0.02, 0.028, s * 0.075); } mo.tube(curve([[-0.1, 0.07, 0], [-0.2, 0.05, 0.03], [-0.27, 0.10, 0.0]], 6), 0.008, { sides: 4, color: Q.plum }); mo.tube(circle(0.04, 9).map(([x, y]) => [-0.02 + x, 0.17 + y, 0] as V3), 0.009, { closed: true, sides: 4, color: Q.goldLeaf, kind: 'metal' }); const mouse = ctx.prop(mo, { shadow: false }); mouse.position.set(3.25, P.gapR[1], -1.35); mouse.rotation.y = 2.6;
  const bo = ctx.geo(263); bo.paint({ word: 63 }); bo.lathe([[0, -0.03], [0.055, -0.03], [0.058, -0.015], [0.105, 0.015], [0.128, 0.065], [0.116, 0.066], [0.10, 0.03]], { sides: 18, color: '#3a2430', kind: 'metal', crease: 50, line: 'normal' }); bo.lathe([[0.112, 0.048], [0, 0.048]], { sides: 16, color: '#e6a94a', kind: 'matte', line: 'thin' }); bo.tube(circle(0.124, 18).map(([x, z]) => [x, 0.062, z] as V3), 0.006, { closed: true, sides: 4, color: Q.goldLeaf, kind: 'metal', line: 'thin' }); for (const [x, z] of [[0.03, 0.04], [-0.05, 0.01], [0.02, -0.05]]) bo.sphere(0.016, { seg: 5, color: Q.moss, line: 'thin' }).move(x, 0.05, z);
  const bowl = bo.bake(), bowls = [0, 1].map(() => { const m = ctx.prop(bowl, { shadow: false }); m.visible = false; return m; });
  return { mouse, flow, glass, stream, bowls };
}

const RIG = new Rig([['head', null, [0, 0.308, 0.205]], ['jaw', 'head', [0, 0.262, 0.235]], ['eyeL', 'head', [0.046, 0.318, 0.285]], ['eyeR', 'head', [-0.046, 0.318, 0.285]], ['earL', 'head', [0.064, 0.375, 0.195]], ['earR', 'head', [-0.064, 0.375, 0.195]]]);
type J = (typeof RIG.names)[number];
/** A face behind glass. It looks at you as it goes by, upside down, and is not impressed. */
export class GlassCat extends Performer<J, 'by'> {
  turn = 0;
  constructor(word: number) { const g = new Geo(66).paint({ line: 'bold' }); face(g, RIG.id, word); for (let v = 0; v < g.nv; v++) { g.pos[v * 3 + 1] -= 0.308; g.pos[v * 3 + 2] -= 0.205; } super('cat', new Rig(RIG.names.map((n, i) => [n, i ? 'head' : null, [RIG.rest[i * 3], RIG.rest[i * 3 + 1] - 0.308, RIG.rest[i * 3 + 2] - 0.205]] as [J, string | null, V3])) as never, g.bake(), 'by', {}); this.scale = 1.35; }
  protected readonly clips: Clips<never, 'by'> = { by: { d: 0, f: (p: GlassCat, t) => { const g = p.g; g.head.rz = p.turn; g.head.sx = 1.06; g.head.sy = 0.96 + 0.03 * wave(t, 1.3); g.head.sz = 0.8; g.eyeL.sy = g.eyeR.sy = 0.62; g.earL.rz = 0.25; g.earR.rz = -0.25; } } };
  protected legs(): void { /* there are none in here */ }
  protected face(): void { /* it looks straight at you */ }
}
/** Along the pipe: 0 = where the window begins, 1 = where it ends. */
export function inGlass(k: number, out: { set(x: number, y: number, z: number): unknown }): void { const path = GLASSWAY, i = Math.max(0, Math.min(path.length - 1.001, k * (path.length - 1))), a = Math.floor(i), t = i - a; out.set(path[a][0] + (path[a + 1][0] - path[a][0]) * t, path[a][1] + (path[a + 1][1] - path[a][1]) * t, path[a][2] + (path[a + 1][2] - path[a][2]) * t + 0.02); }
const GLASSWAY = curve(PIPE, 64).slice(W0, W1 + 1);

/** The roof of the rock from outside, with one small lit skylight, and ridge behind ridge. For the moon picture only. */
export async function roof(ctx: SceneCtx, L: Lights): Promise<Mesh> {
  const g = ctx.geo(270), [hx, hy, hz] = P.hatch, S: Brush = { color: '#2f3450', kind: 'rock', word: C.top, line: 'bold' }, snow: Brush = { color: '#dfe7f4', kind: 'snow', word: C.top, line: 'normal' };
  const crest = (x: number): number => 11.2 + 3.35 * Math.exp(-(((x - hx) / 5.2) ** 2)) - 0.06 * Math.max(0, x) + 0.35 * noise2(x * 0.31, 4) + 0.12 * noise2(x * 1.1, 9), pts: V3[] = []; for (let i = 0; i <= 70; i++) { const x = -26 + (52 * i) / 70; pts.push([x, crest(x), hz - 0.4]); }
  g.poly([[-26, 4, hz - 0.4], [26, 4, hz - 0.4], ...pts.slice().reverse()], S); g.tube(pts.map(([x, y, z]) => [x, y - 0.05, z + 0.12] as V3), (t) => 0.34 + 0.10 * Math.sin(t * 31), { sides: 8, ...snow }); g.sheet(60, 3, (u, v) => { const x = -26 + 52 * u, y = crest(x); return [x, y + 0.16 - v * v * (1.1 + 0.5 * noise2(x * 0.5, 2)), hz + 0.15 + v * 0.5]; }, snow);
  // the skylight: a low box of beams with its two leaves thrown open
  for (const s of [-1, 1]) { g.box(0.14, 0.55, 1.3, { color: OAK_D, kind: 'wood', word: C.top, line: 'bold' }).move(hx + s * 0.95, hy - 0.35, hz + 0.45); g.group(() => { g.box(1.0, 0.07, 1.25, { color: OAK, kind: 'wood' }); g.box(0.82, 0.075, 0.5, { color: '#ffd68a', kind: 'emissive', line: 'thin' }).move(0, 0.002, -0.28); g.box(0.82, 0.075, 0.5, { color: '#ffd68a', kind: 'emissive', line: 'thin' }).move(0, 0.002, 0.28); }, { word: C.top }).rotZ(s * 1.05).move(hx + s * 1.28, hy + 0.55, hz + 0.45); } g.box(2.0, 0.5, 0.12, { color: OAK_D, kind: 'wood', word: C.top, line: 'bold' }).move(hx, hy - 0.36, hz + 1.1);
  L.mark(L.paper.quad([hx - 0.9, hy + 0.10, hz + 0.95], [hx + 0.9, hy + 0.10, hz + 0.95], [hx + 0.9, hy + 0.16, hz - 0.1], [hx - 0.9, hy + 0.16, hz - 0.1], { color: '#ffd07a', word: 63 }), LG.top); L.glow([hx, hy + 0.8, hz + 0.9], 4.4, '#ffb455', LG.top); L.glow([hx, hy + 0.5, hz + 1.0], 1.5, '#ffe3a8', LG.top);
  // far ridges, each paler than the one before
  const ridge = (z: number, y: number, amp: number, seed: number, color: string): void => { const q: V3[] = []; for (let i = 0; i <= 60; i++) { const x = -60 + 2 * i; q.push([x, y + amp * noise2(x * 0.045, seed, seed) + amp * 0.35 * noise2(x * 0.15, seed + 2, seed), z]); } g.poly([[-60, -5, z], [60, -5, z], ...q.reverse()], { color, kind: 'matte', word: C.valley, line: 'normal' }); }; ridge(-84, 9.2, 3.6, 41, '#4e5f9a'); ridge(-76, 6.4, 2.6, 43, '#40508c'); ridge(-66, 3.4, 1.8, 47, '#33417a');
  const m = ctx.prop(g, { shadow: false }); m.visible = false; await ctx.breathe(); return m;
}
