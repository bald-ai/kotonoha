/**
 * III-3: everything that stands still. A field of snow where the town keeps its dead street lamps, scrap under snow, a drawing of the machine on a post, and far below, behind the wall, the town.
 */
import type { Mesh, Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { farTown, place, sled } from '../kit/arch';
import { circle, clamp, curve, fbm2, Geo, lerp, mix, noise2, rng, smoothstep, TAU, type Part, type V2, type V3 } from '../kit/geo';
import { Nature, Strokes } from '../kit/nature';
import type { Lights } from '../game/lamps';
import { IRON, SNOW, snowCap, snowSlab } from './a3s4.town';
import { C, P } from './a3s3.plan';
import { BRASS, IR, RUST2, TIMBER, TIMBER2, type Shed } from './a3s3.shed';

/** Groups of light (src/game/lamps.ts). */
export const GL = { ice: 0, yard: 1, roof: 2, lane1: 3, lane2: 4, lane3: 5, town: 6, tea: 7, pole: 8, shed: 9 } as const;
const RUST = '#8a4a30';

/** The snow: nearly level where people walk, a bank along the back, then nothing. */
export function land(x: number, z: number): number {
  const back = smoothstep(-7.6, -9.4, z) * 0.75 - smoothstep(-10.6, -15, z) * 9, side = smoothstep(-20, -23, x) * 0.9 + smoothstep(23, 27, x) * 0.5, near = smoothstep(9.0, 12.5, z) * 0.5;
  return noise2(x * 0.30, z * 0.30, 7) * 0.07 - 0.03 + back + side + near;
}
/** Where many feet have gone, 0..1: from the gate past the machine to the way out. */
const trod = (x: number, z: number): number => { const way = 4.9 + 1.0 * Math.sin(x * 0.21 + 0.8) - 5.4 * Math.exp(-(((x - 2.6) / 3.4) ** 2)); return clamp(Math.exp(-(((z - way) / 0.95) ** 2)) * 0.95 + 0.4 * Math.exp(-(((x - 2.6) / 2.4) ** 2 + ((z + 1.9) / 1.5) ** 2)) + (fbm2(x * 0.45, z * 0.45, 3, 9) - 0.4) * 0.4, 0, 1); };

/** The moon lies on the snow round him; towards the edges, and towards us, the yard sinks into the night. */
const deep = (x: number, z: number): number => clamp(0.80 + 0.22 * Math.exp(-(((x - 0.5) / 12) ** 2 + ((z + 0.4) / 4.6) ** 2)) - 0.24 * smoothstep(4.6, 9.6, z) - 0.10 * smoothstep(9, 21, Math.abs(x - 3)), 0.46, 1);

/** Snow the wind has left against something: a long back with a sharp lee side. */
export function drift(g: Geo, x: number, y: number, z: number, w: number, d: number, h: number): Part {
  const s = x * 1.7 + z; return g.sheet(14, 5, (u, v) => { const a = u * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.abs(a) ** 2.2), 0.62) * (0.72 + 0.5 * noise2(a * 2.3 + s, 4)), b = v * 2 - 1, k = Math.cos(b * Math.PI * 0.5); return [x + a * w * 0.5, y - 0.05 + h * e * Math.pow(k, 0.7) * (0.8 + 0.35 * noise2(a * 3 + s, 9)), z + d * 0.5 * -b * e * (b > 0 ? 0.75 : 1.15)]; }, { color: SNOW, kind: 'snow', line: 'thin', word: C.ground }).smooth(60);
}

// ───────────────────────────────────────────────────────────── street lamps

export type LampKind = 'box' | 'crook' | 'twin' | 'globe';
/** A street lamp of the old kind, dead for years. x, z = foot; lean in radians. Returns where its flame is. */
export function streetLamp(g: Geo, L: Lights, x: number, z: number, h: number, kind: LampKind, o: { group: number; t?: number; word: number; lean?: V2; yaw?: number; snow?: number; line?: 'normal' | 'bold' | 'thin'; ladder?: boolean }): V3[] {
  const y = land(x, z), [lx, lz] = o.lean ?? [0, 0], yaw = o.yaw ?? 0, out: V3[] = [], w = o.word, line = o.line ?? 'normal';
  const put = (q: V3): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw), X = q[0] * c + q[2] * s, Z = -q[0] * s + q[2] * c; return [x + X + lx * q[1], y + q[1] * (1 - (lx * lx + lz * lz) * 0.5), z + Z + lz * q[1]]; }, warp = (p: [number, number, number]): void => { const q = put([p[0], p[1], p[2]]); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; };
  const head = (hx: number, hy: number, k: number, hang: boolean): void => { // a glass box, wider above, under a hat with a knob
    const H = 0.62 * k, a = 0.17 * k, b = 0.27 * k, box = (yy: number, r: number): V3[] => [[-r, yy, r], [r, yy, r], [r, yy, -r], [-r, yy, -r]].map((p) => put([hx + p[0], hy + p[1], p[2]])), lo = box(0, a), hi = box(H, b), gl = L.paper; gl.paint({ kind: 'paper', line: 'normal', word: w });
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; L.mark(gl.quad(lo[i], lo[j], hi[j], hi[i], { color: '#ffce7a', kind: 'paper', word: w }), o.group, o.t ?? 0); g.rod(lo[i], hi[i], 0.022 * k, { ...IR, word: w, line: 'thin' }); }
    g.group(() => { g.cyl(a * 1.55, a * 1.7, 0.05 * k, { sides: 4, flat: true }).rotY(Math.PI / 4).move(0, -0.05 * k, 0); g.cyl(b * 1.75, b * 0.55, 0.20 * k, { sides: 4, flat: true }).rotY(Math.PI / 4).move(0, H, 0); g.cyl(0.05 * k, 0.03 * k, 0.12 * k, { sides: 6 }).move(0, H + 0.19 * k, 0); g.sphere(0.055 * k, { seg: 7 }).move(0, H + 0.34 * k, 0); if (hang) g.rod([0, H + 0.3 * k, 0], [0, H + 0.62 * k, 0], 0.018, { sides: 5 }); }, { ...IR, word: w, line }).move(hx, hy, 0).warp(warp);
    if (o.snow !== 0) snowCap(g, b * 1.35, 0.26 * k * (o.snow ?? 1)).move(hx, hy + H + 0.13 * k, 0).warp(warp).paint({ word: C.ground });
    const f = put([hx, hy + H * 0.45, 0]); out.push(f); L.glow(f, 2.2 * k, '#ffb455', o.group, o.t ?? 0); L.glow(f, 0.8 * k, '#ffd98c', o.group, o.t ?? 0);
  };
  g.group(() => { // foot, shaft with rings
    g.lathe([[0.24, 0], [0.25, 0.10], [0.15, 0.20], [0.17, 0.30], [0.11, 0.46], [0.085, 0.6], [0.075, 0.95], [0.10, 1.0], [0.07, 1.06], [0.055, h * 0.8], [0.075, h * 0.82], [0.05, h * 0.85], [0.045, h]], { sides: 9, crease: 35 });
    if (o.ladder !== false && kind !== 'crook') g.rod([-0.26, h * 0.80, 0], [0.26, h * 0.80, 0], 0.022, { sides: 5 });
  }, { ...IR, word: w, line }).warp(warp);
  if (kind === 'box') head(0, h, 1, false);
  else if (kind === 'crook') { g.tube(curve([[0, h - 0.1, 0], [0.02, h + 0.5, 0], [0.32, h + 0.85, 0], [0.70, h + 0.72, 0], [0.80, h + 0.42, 0]], 14), (t) => 0.045 - 0.018 * t, { sides: 6, ...IR, word: w, line }).warp(warp); head(0.80, h - 0.22, 0.86, true); } else if (kind === 'twin') { g.tube(curve([[-0.78, h + 0.02, 0], [-0.5, h - 0.22, 0], [0, h - 0.05, 0], [0.5, h - 0.22, 0], [0.78, h + 0.02, 0]], 16), 0.035, { sides: 6, ...IR, word: w, line }).warp(warp); head(-0.78, h + 0.04, 0.8, false); head(0.78, h + 0.04, 0.8, false); } else {
    const gl = L.paper, s = gl.sphere(0.30, { seg: 14, color: '#ffd48a', kind: 'paper', word: w }).move(0, h + 0.30, 0).warp(warp); L.mark(s, o.group, o.t ?? 0); g.group(() => { g.cyl(0.12, 0.16, 0.08, { sides: 9 }).move(0, h - 0.04, 0); g.tube(circle(0.305, 14).map((p) => [p[0], h + 0.30, p[1]] as V3), 0.018, { closed: true, sides: 4 }); g.cone(0.13, 0.16, { sides: 8 }).move(0, h + 0.57, 0); }, { ...IR, word: w, line }).warp(warp); snowCap(g, 0.24, 0.17).move(0, h + 0.53, 0).warp(warp).paint({ word: C.ground }); const f = put([0, h + 0.3, 0]); out.push(f); L.glow(f, 2.2, '#ffb455', o.group, o.t ?? 0); L.glow(f, 0.8, '#ffd98c', o.group, o.t ?? 0);
  }
  snowCap(g, 0.26, 0.12).scale(1.2, 1, 1.2).move(x, y, z).paint({ word: C.ground });
  return out;
}

// ───────────────────────────────────────────────────────────── scrap

/** A cog wheel, standing on its rim at the origin, facing +Z. */
export function cog(g: Geo, R: number, teeth: number, d: number, color: string, w: number): Part {
  const o: V2[] = []; for (let i = 0; i < teeth; i++) { const a = (i / teeth) * TAU, b = TAU / teeth; for (const [f, r] of [[0.06, R * 0.86], [0.18, R], [0.44, R], [0.56, R * 0.86]] as const) o.push([Math.cos(a + f * b) * r, R + Math.sin(a + f * b) * r]); }
  const hole = (cx: number, cy: number, r: number, n = 10): V2[] => circle(r, n).map((p) => [cx + p[0], cy + p[1]] as V2);
  return g.group(() => { g.plate(o, d, { bevel: 0.02, holes: [hole(0, R, R * 0.16), ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * TAU + 0.3; return hole(Math.cos(a) * R * 0.52, R + Math.sin(a) * R * 0.52, R * 0.19, 9); })] }); g.cyl(R * 0.24, R * 0.24, d * 1.7, { sides: 12 }).rotX(Math.PI / 2).move(0, R, -d * 0.85); }, { color, kind: 'metal', word: w });
}
function scrap(g: Geo): void {
  const w = C.scrap, r = rng(23), at = (x: number, z: number): V3 => [x, land(x, z), z];
  const pipe = (a: V3, b: V3, R: number, c: string): void => { g.cyl(R, R, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), { sides: 10, color: c, kind: 'metal', word: w }).along(a, b); const q = g.cyl(R * 1.22, R * 1.22, 0.10, { sides: 10, color: c, kind: 'metal', word: w, bevel: 0.015 }).along(b, a); void q; g.cyl(R * 0.78, R * 0.78, 0.02, { sides: 10, color: INK.sumi, kind: 'ink', word: w, line: 'thin' }).along([b[0] + (b[0] - a[0]) * 0.012, b[1] + (b[1] - a[1]) * 0.012, b[2] + (b[2] - a[2]) * 0.012], b); };
  // behind the machine: what it leans on. A big wheel, pipes, an old stove
  { const [x, y, z] = at(5.2, -6.5); cog(g, 1.45, 14, 0.24, RUST2, w).rotZ(0.2).rotX(-0.22).rotY(-0.35).move(x + 0.2, y - 0.5, z); cog(g, 0.72, 10, 0.18, '#7f6a3c', w).rotX(-0.5).rotY(0.5).move(x - 1.25, y - 0.1, z + 0.55); pipe([x + 1.6, y - 0.2, z - 0.4], [x + 2.5, y + 1.55, z + 0.1], 0.17, '#4e5b66'); drift(g, x + 0.1, y, z + 0.55, 4.2, 1.6, 0.55); snowCap(g, 0.8, 0.22).scale(1.5, 1, 0.5).rotZ(-0.12).move(x + 0.05, y + 2.25, z - 0.12).paint({ word: C.ground }); }
  { const [x, y, z] = at(-0.75, -7.1); g.group(() => { g.lathe([[0.62, 0], [0.70, 0.08], [0.72, 0.9], [0.62, 1.12], [0.28, 1.22], [0.26, 1.5]], { sides: 14, crease: 40 }); g.box(0.52, 0.42, 0.06, { color: INK.sumi, bevel: 0.03 }).move(0, 0.34, 0.68); for (const e of [-1, 1]) g.sphere(0.07, { seg: 6 }).move(e * 0.33, 0.58, 0.70); }, { color: '#4a4d58', kind: 'metal', word: w }).rotZ(0.16).rotY(0.4).move(x, y - 0.15, z); snowCap(g, 0.62, 0.3).rotZ(0.16).move(x - 0.17, y + 0.92, z); g.cyl(0.13, 0.13, 1.3, { sides: 9, color: '#4a4d58', kind: 'metal', word: w }).rotZ(-0.9).move(x + 0.7, y + 0.15, z + 0.7); }
  // on the left, behind the barrel: the tall heap
  { const [x, y, z] = at(-15.6, -6.6); drift(g, x, y, z + 0.3, 6.6, 3.4, 1.15); cog(g, 1.05, 12, 0.2, RUST, w).rotZ(0.5).rotX(-0.3).rotY(0.45).move(x + 1.0, y + 0.35, z + 0.25); pipe([x - 1.2, y + 0.2, z - 0.3], [x - 2.0, y + 2.5, z + 0.2], 0.19, '#4e5b66'); pipe([x + 0.0, y + 0.6, z - 0.2], [x + 0.5, y + 2.9, z - 0.7], 0.12, RUST2);
    g.group(() => { g.cyl(0.62, 0.62, 0.20, { sides: 24, color: IRON, kind: 'metal', bevel: 0.03 }).rotX(Math.PI / 2).move(0, 0, -0.1); g.cyl(0.52, 0.52, 0.02, { sides: 24, color: Q.gofun, kind: 'paper' }).rotX(Math.PI / 2).move(0, 0, 0.1); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, l = i % 3 ? 0.05 : 0.10; g.box(0.024, l, 0.012, { color: INK.sumi, line: 'thin' }).move(0, 0.46 - l, 0).rotZ(-a).move(0, 0, 0.125); } }, { word: w }).rotZ(0.3).rotX(-0.35).rotY(0.25).move(x - 0.75, y + 1.35, z + 0.75); // a clock without hands
    snowCap(g, 0.5, 0.2).move(x + 0.95, y + 2.32, z - 0.15); }
  // springs, lamp heads and a bucket along the wall
  for (const [x, z, a] of [[-10.6, -7.6, 0.4], [7.6, -6.9, -0.5]] as const) { const [X, Y, Z] = at(x, z); g.tube(Array.from({ length: 46 }, (_, i) => { const t = i / 45, b = t * TAU * 5; return [X + Math.cos(b) * 0.24 + Math.sin(a) * t * 1.1, Y + t * 1.15 + 0.05, Z + Math.sin(b) * 0.24] as V3; }), 0.035, { sides: 5, ...BRASS, word: w }); snowCap(g, 0.27, 0.12).move(X + Math.sin(a) * 1.1, Y + 1.17, Z); }
  for (const [x, z, s, yaw] of [[-3.7, -7.6, 1.0, 0.5], [-4.3, -7.35, 0.8, -0.3], [18.4, -4.4, 1.05, 0.3]] as const) { const [X, Y, Z] = at(x, z); g.group(() => { g.cyl(0.19, 0.29, 0.5, { sides: 4, flat: true, color: '#7f93a8', kind: 'glass' }).rotY(Math.PI / 4); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; g.rod([Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3], 0.02, { ...IR }); } g.cyl(0.40, 0.12, 0.2, { sides: 4, flat: true, ...IR }).rotY(Math.PI / 4).move(0, 0.5, 0); g.sphere(0.06, { seg: 6, ...IR }).move(0, 0.74, 0); }, { word: w }).rotZ(yaw * 0.6).rotY(yaw).scale(s).move(X, Y - 0.05, Z); snowCap(g, 0.3 * s, 0.14).move(X - yaw * 0.28 * s, Y + 0.6 * s, Z); }
  for (let i = 0; i < 9; i++) { const x = r.range(-18, 8), z = r.range(-8.9, -7.9); drift(g, x, land(x, z), z, r.range(1.6, 3.4), r.range(0.7, 1.3), r.range(0.2, 0.5)); }
}

// ───────────────────────────────────────────────────────────── the plan

/** A drawing of the machine on a post: thin lines run from its parts to old stone marks. Where the chest is, the paper has been torn off. */
export const PLAN = { w: 2.15, h: 2.75, y: 2.42 };
export const onPlan = (x: number, y: number, out = 0.075): V3 => { const c = Math.cos(P.planYaw), s = Math.sin(P.planYaw); return [P.plan[0] + x * c + out * s, PLAN.y + y, P.plan[2] - x * s + out * c]; };
function plan(g: Geo, ink: Strokes): void {
  const w = C.plan, { w: W, h: H, y: Y } = PLAN; g.group(() => {
    for (const s of [-1, 1]) g.box(0.15, Y + H / 2 + 0.25, 0.15, { color: TIMBER, kind: 'wood', bevel: 0.02 }).move(s * (W / 2 + 0.02), -0.1, -0.05); g.box(W + 0.5, 0.13, 0.16, { color: TIMBER2, kind: 'wood', bevel: 0.015 }).move(0, Y + H / 2 + 0.02, 0); g.box(W + 0.12, H, 0.05, { color: '#7d6350', kind: 'wood' }).move(0, Y - H / 2, -0.015);
    // the sheet: old paper, one corner curled, a hole in the middle
    const e = (x: number, y: number): V2 => [x * W * 0.47, y * H * 0.475], hole: V2[] = [[-0.20, -0.02], [-0.12, 0.10], [0.02, 0.07], [0.10, 0.12], [0.22, 0.03], [0.17, -0.10], [0.21, -0.17], [0.04, -0.15], [-0.08, -0.21], [-0.17, -0.13]].map((p) => [p[0] * W * 0.95 + 0.02, p[1] * H * 0.62 + 0.02] as V2);
    g.plate([e(-1, -0.98), e(-0.3, -1), e(0.35, -0.985), e(0.80, -1), e(1, -0.80), e(0.985, 0.2), e(1, 1), e(0.1, 0.985), e(-1, 1), e(-0.985, 0)], 0.012, { color: '#e6fbbc', kind: 'paper', holes: [hole], line: 'normal' }).move(0, Y, 0.028); for (const [x, y] of [[-0.93, 0.94], [0.93, 0.94], [-0.93, -0.92]] as const) g.sphere(0.035, { seg: 6, ...BRASS }).move(x * W * 0.47, Y + y * H * 0.475, 0.045);
    for (const s of [-1, 1]) g.box(W * 0.62, 0.06, 0.62, { color: TIMBER2, kind: 'wood', bevel: 0.012 }).rotZ(-s * 0.34).move(s * W * 0.28, Y + H / 2 + 0.36, 0.05);
  }, { word: w }).rotY(P.planYaw).move(P.plan[0], land(P.plan[0], P.plan[2]), P.plan[2]);
  for (const s of [-1, 1]) snowSlab(g, W * 0.68, 0.74, 0.20, { seed: 60 + s, sag: 0.12 }).rotZ(-s * 0.34).move(s * W * 0.29, Y + H / 2 + 0.42, 0.05).rotY(P.planYaw).move(P.plan[0], 0, P.plan[2]);
  // the machine, drawn with a thin brush. Same shape, same places
  const line = (pts: readonly V2[], t = 0.022, red = false): void => { ink.line(curve(pts.map((p) => onPlan(p[0], p[1])), Math.max(8, pts.length * 4)), t, { dark: 0.9, dry: 0.08, taper0: 0.05, taper1: 0.12, word: w, color: red ? '#b5452a' : '#2a2630', tint: red ? 1 : 0.35 }); }, ring = (x: number, y: number, R: number, t = 0.022): void => line([...Array.from({ length: 13 }, (_, i): V2 => { const a = (i / 12) * TAU; return [x + Math.sin(a) * R, y + Math.cos(a) * R]; })], t);
  const X = 0.02; line([[X - 0.24, 0.42], [X - 0.25, 0.86], [X - 0.12, 0.97], [X + 0.14, 0.97], [X + 0.27, 0.86], [X + 0.26, 0.42]], 0.028); ring(X + 0.01, 0.74, 0.115, 0.028); ring(X + 0.02, 0.74, 0.04); line([[X - 0.17, 0.52], [X + 0.18, 0.52]]); line([[X - 0.17, 0.44], [X + 0.18, 0.44]]); line([[X - 0.17, 0.52], [X - 0.17, 0.44]]); line([[X + 0.18, 0.52], [X + 0.18, 0.44]]); line([[X + 0.02, 0.98], [X + 0.02, 1.08], [X + 0.14, 1.08], [X + 0.14, 0.98]]);
  line([[X - 0.22, 0.40], [X - 0.36, 0.28], [X - 0.40, -0.05], [X - 0.34, -0.42], [X - 0.2, -0.5]], 0.028); line([[X + 0.24, 0.40], [X + 0.37, 0.28], [X + 0.41, -0.05], [X + 0.35, -0.42], [X + 0.2, -0.5]], 0.028); line([[X - 0.2, -0.5], [X + 0.2, -0.5]]);
  line([[X + 0.38, 0.22], [X + 0.52, 0.02], [X + 0.56, -0.38], [X + 0.72, -0.72]], 0.032); line([[X + 0.66, -0.70], [X + 0.62, -0.86]]); line([[X + 0.72, -0.72], [X + 0.75, -0.88]]); line([[X + 0.76, -0.68], [X + 0.86, -0.80]]); line([[X - 0.38, 0.22], [X - 0.48, 0.05], [X - 0.46, -0.12]], 0.032);
  for (const s of [-1, 1]) { line([[X + s * 0.16, -0.5], [X + s * 0.17, -0.95]], 0.028); line([[X + s * 0.06, -0.96], [X + s * 0.32, -0.96], [X + s * 0.31, -0.86], [X + s * 0.17, -0.82]], 0.022); }
  // red lines from a part to its mark
  line([[X + 0.13, 0.76], [0.42, 0.84], [0.60, 0.92]], 0.018, true); line([[X - 0.18, 0.48], [-0.42, 0.56], [-0.60, 0.64]], 0.018, true); line([[X + 0.76, -0.70], [0.82, -0.40], [0.79, -0.22]], 0.018, true); line([[X - 0.24, -0.92], [-0.48, -0.86], [-0.62, -0.74]], 0.018, true); line([[X - 0.10, 0.06], [-0.46, 0.10], [-0.66, 0.04]], 0.018, true);
}
/** The marks on the plan: sign, x, y on the sheet, size. The one of the chest is too worn to read. */
export const PLAN_MARKS = [['目', 0.76, 1.00, 0.34], ['口', -0.76, 0.74, 0.34], ['手', 0.78, -0.02, 0.34], ['足', -0.78, -0.60, 0.34], ['心', -0.80, -0.02, 0.30]] as const;

/** The biggest fir of the mountain, tied up for the market. Nobody can lift it. Its origin is a point of the trunk that a very big hand would take; the tip looks to +X. */
const FIR = { L: 8.2, mid: 0.30, y: 0.98 };
function fir(g: Geo, ink: Strokes): void {
  const r = rng(44), { L, mid } = FIR, w = C.fir, X = (t: number): number => (t - mid) * L;
  g.rod([X(-0.09), 0, 0], [X(0.92), 0.12, 0], 0.17, { r1: 0.04, sides: 9, color: '#5a3a2c', kind: 'wood', word: w }); g.cyl(0.175, 0.175, 0.03, { sides: 12, color: '#c99a63', kind: 'wood', word: w }).rotZ(Math.PI / 2).move(X(-0.09), 0, 0);
  // boughs pressed to the trunk, from the butt to the tip, each ring over the one before
  for (let i = 0; i < 10; i++) { const t = 0.02 + i * 0.096, R = 0.96 * Math.pow(1 - t, 0.72) + 0.09, m = Math.max(6, 12 - i), id = g.newId(); for (let j = 0; j < m; j++) { const a = ((j + (i % 2) * 0.5 + r() * 0.25) / m) * TAU, l = 1.45 - t * 0.55, wd = ((TAU * R) / m) * 1.3, ca = Math.cos(a), sa = Math.sin(a);
    g.sheet(4, 5, (u, v) => { const s = u * 2 - 1, q = R * (0.30 + 0.70 * Math.sin(Math.min(1, v * 1.15) * 1.57)) * (1 - 0.10 * s * s), wide = wd * 0.5 * Math.sin(Math.min(1, v + 0.10) * 2.5); return [X(t) - 0.15 + v * l - Math.abs(s) * 0.20 * v, ca * q - sa * s * wide, sa * q + ca * s * wide]; }, { double: true, id: id + (j & 3), color: '#1f5145', kind: 'foliage', word: w }).gradient('#143830', '#2f7560', 'x', 0, 1);
    if (ca > 0.45 && (j + i) % 2) g.ico(0.5, 1, { color: SNOW, kind: 'snow', line: 'thin', word: C.ground }).noise(0.12, 3, i * 3 + j).scale(0.95, 0.24, 0.46).move(X(t) + 0.55, ca * R * 0.98, sa * R * 0.8);
    if (sa > -0.2 && ca > -0.5) for (const o of [-0.25, 0.22]) ink.line([0.35, 0.7, 1.02].map((v): V3 => { const q = R * (0.30 + 0.70 * Math.sin(Math.min(1, v * 1.15) * 1.57)) + 0.03, b = a + o * (wd / R) * (0.6 + 0.4 * v); return [X(t) - 0.15 + v * l, Math.cos(b) * q, Math.sin(b) * q]; }), 0.045, { dark: 0.62, dry: 0.65, word: w }); } }
  for (const t of [0.14, 0.40, 0.66]) g.tube(circle(0.90 * Math.pow(1 - t, 0.72) + 0.13, 16).map((p) => [X(t) + 0.30 + 0.02 * p[0], p[0], p[1]] as V3), 0.04, { closed: true, sides: 5, color: '#c9a86a', kind: 'cloth', word: w });
  g.plate([[0, 0], [0.42, 0.05], [0.42, -0.20], [0, -0.16]], 0.02, { color: '#b5452a', kind: 'cloth', word: w }).move(X(0.93), 0.05, 0.05); // a red rag at the tip, as on every long load
}

// ───────────────────────────────────────────────────────────── all of it

export interface Yard { /** where the fir lies, and what it is made of */ fir: { position: Vector3 }; firs: { tree: Mesh; ink: Mesh | null }; roof: V3; /** flames of the lamps along the way out */ lane: V3[]; /** and of the others in the yard, left to right */ lamps: V3[] }
export async function yard(ctx: SceneCtx, L: Lights, shed: Shed): Promise<Yard> {
  const out: Partial<Yard> = {}, ink = new Strokes();
  { const g = ctx.geo(3); g.paint({ kind: 'snow', word: C.ground, line: 'thin' }); g.terrain(82, 54, 112, 68, (x, z) => land(x + 10, z + 9), { tint: (x, z) => { const k = trod(x + 10, z + 9), d = deep(x + 10, z + 9); return [lerp(0.975, 0.80, k) * d ** 1.35, lerp(0.975, 0.85, k) * d ** 1.12, lerp(0.975, 0.92, k) * d ** 0.86]; }, keep: (_x, z) => z + 9 > -14.5 }).move(10, 0, 9); ctx.add(g); } // (far towards the viewer: a phone held upright sees a lot of ground)
  await ctx.breathe();
  { const g = ctx.geo(5); g.paint({ word: C.yard });
    // a wall of field stones with snow on it closes the back; at two places it has fallen down
    const r = rng(8); for (let x = -21; x < 8.4;) { const w = r.range(0.55, 1.15), gap = x > -7.4 && x < -5.8, h = gap ? 0.35 : r.range(0.75, 1.0), z = -8.75 + 0.25 * Math.sin(x * 0.4); g.box(w * 0.98, h, 0.5, { color: r.pick(['#5d6470', '#6a6f78', '#525966']), kind: 'stone', bevel: 0.05, line: 'thin' }).jitter(0.03).move(x + w / 2, land(x, z) - 0.15, z); x += w; }
    for (let i = 0; i < 6; i++) { const x = -19 + i * 4.75, w = 4.6; snowSlab(g, w, 0.72, 0.20, { seed: 70 + i, sag: 0.13, round: 0.1 }).rotZ(noise2(i, 3) * 0.04).move(x, land(x, -8.8) + 0.72, -8.75 + 0.25 * Math.sin(x * 0.4)).paint({ word: C.ground }); }
    await ctx.breathe(); scrap(g); await ctx.breathe();
    out.lamps = [
      ...streetLamp(g, L, -17.6, -3.4, 3.5, 'box', { group: GL.yard, t: 0.02, word: C.yard, lean: [0.03, 0], yaw: 0.3 }), ...streetLamp(g, L, -11.4, -7.5, 4.6, 'crook', { group: GL.yard, t: 0.18, word: C.yard, lean: [-0.06, 0] }),
      ...streetLamp(g, L, -8.0, -7.9, 3.4, 'globe', { group: GL.yard, t: 0.34, word: C.yard, lean: [0.05, 0.02] }), ...streetLamp(g, L, -4.5, -8.1, 4.5, 'twin', { group: GL.yard, t: 0.46, word: C.yard, lean: [-0.02, 0], yaw: 0.15 }),
      ...streetLamp(g, L, 7.4, -7.9, 4.9, 'crook', { group: GL.yard, t: 0.80, word: C.yard, lean: [0.05, 0], yaw: Math.PI }),
    ];
    streetLamp(g, L, -16.6, 8.7, 5.6, 'crook', { group: GL.yard, t: 0.06, word: C.yard, lean: [0.10, 0.03], line: 'bold' });
    // one has fallen on its nose
    { const [x, z] = [-16.2, 3.6] as const, y = land(x, z); g.group(() => { g.rod([0, 0.14, 0], [2.5, 0.10, 0.35], 0.055, { ...IR, sides: 8 }); g.lathe([[0.24, 0], [0.25, 0.10], [0.15, 0.20], [0.11, 0.46]], { sides: 9, ...IR }).rotZ(-Math.PI / 2 - 0.05).move(-0.45, 0.16, -0.05); }, { word: C.yard }).move(x, y, z); void y; }
    await ctx.breathe();
    const lane: V3[] = []; P.lane.forEach(([x, z], i) => { lane.push(...streetLamp(g, L, x, z, 4.3 - i * 0.05, i === 1 ? 'globe' : 'box', { group: GL.lane1 + i, word: C.litLane1 + i, yaw: 0.2 })); }); out.lane = lane;
    // the gate she comes through
    for (const z of [2.0, 7.6]) { g.box(0.62, 2.3, 0.62, { color: '#6a6f78', kind: 'stone', bevel: 0.06 }).jitter(0.02).move(-20.4, land(-20.4, z) - 0.1, z); snowSlab(g, 0.86, 0.86, 0.3, { seed: z * 3, sag: 0.1 }).move(-20.4, land(-20.4, z) + 2.15, z).paint({ word: C.ground }); }
    ctx.add(g); }
  await ctx.breathe();
  { const g = ctx.geo(9); g.paint({ word: C.plan }); plan(g, ink); place(sled(g, { length: 2.1, word: C.chika }), [P.sled[0], land(P.sled[0], P.sled[2]), P.sled[2]], 0.15); ctx.add(g); }
  await ctx.breathe();
  L.glow([P.drawers.heart, P.drawers.y, P.drawers.z + 0.55], 1.5, '#ff2e22', GL.shed); L.glow([P.drawers.heart, P.drawers.y, P.drawers.z + 0.55], 0.45, '#ff7a5a', GL.shed); out.roof = (await shed.build(L)).lamp; await ctx.breathe(); shed.props(); await ctx.breathe();
  { const g = ctx.geo(44), k = new Strokes(), [x, , z] = P.fir; g.paint({ word: C.fir }); fir(g, k); const tree = ctx.prop(g), line = k.mesh(ctx); tree.position.set(x - 3.6 + FIR.mid * FIR.L, land(x, z) + FIR.y, z); tree.updateMatrix(); if (line) { line.matrix.copy(tree.matrix); line.matrixWorld.copy(tree.matrix); } out.fir = tree; out.firs = { tree, ink: line };
    const s = ctx.geo(45); for (const t of [0.16, 0.66]) place(sled(s, { length: 1.9, word: C.fir }), [x - 3.6 + t * FIR.L, land(x, z), z], 0.05); ctx.add(s); }
  await ctx.breathe();
  // firs that frame the picture, the town far below
  { const n = new Nature(ctx, { season: 'winter', seed: 6, word: C.yard }); for (const [x, z, h, s] of [[-21.6, -5.6, 7.2, 1], [-23.4, -1.8, 5.6, 2], [20.6, -5.4, 6.6, 3], [23.4, -2.2, 5.2, 5], [18.9, -8.6, 5.0, 7], [28.6, -3.6, 6.4, 9], [31.8, -1.4, 5.0, 4], [35.4, -4.6, 7.4, 6], [38.6, -0.4, 5.4, 2]] as const) n.fir([x, land(x, z) - 0.15, z], { h, seed: s, snow: 0.9 }); n.done(); }
  await ctx.breathe();
  { const g = ctx.geo(12); for (const [x, n, w, seed, tower] of [[-19.5, 14, 25, 11, true], [17.5, 7, 13, 4, false]] as const) farTown(g, { n, width: w, rows: 3, rise: 1.5, gap: 5, lit: 0, snow: true, word: C.town, seed, tower }).part.move(x, -11.4, -34); ctx.add(g, { shadow: false }); // open behind the machine: nothing but sky at its shoulders
    const r = rng(3); for (let i = 0; i < 30; i++) { const x = (i < 21 ? -31 + i * 1.15 : 12 + (i - 21) * 1.35) + r.range(-0.4, 0.4), k = r.int(0, 2); L.bulb([x, -9.9 + k * 1.5 + r.range(0, 1.0), -33.6 - k * 4.6], GL.town, { t: r(), size: 0.13, color: r.pick(['#ffcf7a', '#ffb455', '#ffd98c']), word: C.town, glow: 0.8 }); } }
  ink.mesh(ctx); return out as Yard;
}
