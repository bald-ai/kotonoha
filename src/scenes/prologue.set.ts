/**
 * The street of the prologue: a village under deep snow at the foot of Kotonoha Mountain, on the night the words blew away.
 * Only geometry and places here; what happens is in prologue.ts. The street is used again (IV-3 "the missing scene", the credits):
 *
 *   const s = await buildStreet(ctx);   s.lamp(3, 0) puts the fourth lantern out, s.window(0) the last window
 *
 * One sentence: a very small person under a mountain that fills the sky. Everything is placed by eye in the picture `SHOT` (see View).
 */
import type { Mesh, RawShaderMaterial } from 'three';
import { Geo, clamp, curve, fbm2, hash3, lerp, noise2, rng, scatter, smoothstep, type Col, type V2, type V3 } from '../kit/geo';
import type { Shot } from '../core/camera';
import { worldMaterial } from '../core/materials';
import { PIGMENT as P } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';

const D = Math.PI / 180;

/** THE picture. She stands small at the lower edge, the mountain fills the sky behind the roofs. */
export const SHOT: Shot = { look: [0, 2.95, -4], yaw: 0, pitch: 3.4, fov: 30, frame: [27.1, 15.2] };

/** Composing by eye: from a spot in the picture (0..1 from the top left) to the line of sight through it, and back. */
export class View {
  readonly eye: V3; private readonly f: V3; private readonly u: V3; private readonly th: number;
  constructor(s: Shot = SHOT, readonly aspect = 16 / 9) {
    const p = (s.pitch ?? 0) * D, [w, h] = s.frame ?? [16, 9]; this.th = Math.tan(((s.fov ?? 20) * D) / 2);
    const d = Math.max(h / 2 / this.th, w / 2 / (this.th * aspect));
    this.f = [0, -Math.sin(p), -Math.cos(p)]; this.u = [0, Math.cos(p), -Math.sin(p)];
    this.eye = [s.look[0], s.look[1] + Math.sin(p) * d, s.look[2] + Math.cos(p) * d];
  }
  ray(sx: number, sy: number): V3 { const a = (sx * 2 - 1) * this.th * this.aspect, b = (1 - sy * 2) * this.th; return [a, this.f[1] + this.u[1] * b, this.f[2] + this.u[2] * b]; }
  /** The first spot on the ground (given as height(x, z)) that is seen there. */
  hit(sx: number, sy: number, h: (x: number, z: number) => number, from = 12, to = 150): V3 {
    const r = this.ray(sx, sy), e = this.eye; let a = from;
    for (let t = from; t < to; t += 0.6) { if (e[1] + r[1] * t < h(e[0] + r[0] * t, e[2] + r[2] * t)) break; a = t; }
    let b = a + 0.6; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (e[1] + r[1] * m < h(e[0] + r[0] * m, e[2] + r[2] * m)) b = m; else a = m; }
    return [e[0] + r[0] * b, e[1] + r[1] * b, e[2] + r[2] * b];
  }
  project(p: V3): [number, number] { const x = p[0] - this.eye[0], y = p[1] - this.eye[1], z = p[2] - this.eye[2], d = y * this.f[1] + z * this.f[2]; return [x / (d * this.th * this.aspect) / 2 + 0.5, 0.5 - (y * this.u[1] + z * this.u[2]) / (d * this.th) / 2]; }
}

// ---------------------------------------------------------------- where things stand

/** She waits here, seen from behind. */
export const HER: V3 = [0, 0, 7];
export const LAST: HouseSpec = { x: -7.7, z: -2.4, yaw: 22, w: 5.1, d: 6.6, wall: 1.8, pitch: 48 };
export const SHOP: HouseSpec = { x: 9.0, z: -0.8, yaw: -10, w: 5.6, d: 5.0, wall: 2.15, pitch: 26 };
const BACK: HouseSpec[] = [
  { x: -14.6, z: -10, yaw: 30, w: 4.4, d: 5.6, wall: 1.5, pitch: 48 }, { x: 8.6, z: -12.5, yaw: -24, w: 4.0, d: 5.2, wall: 1.4, pitch: 48 }, { x: 16.6, z: -10, yaw: -28, w: 4.6, d: 6, wall: 1.5, pitch: 48 },
];
export const NEAR: HouseSpec = { x: -13.2, z: 6.2, yaw: 62, w: 6.0, d: 8, wall: 2.3, pitch: 50 };
export const BARREL: V3 = [-2.75, 0, 0.9];
export const MILESTONE: V3 = [3.35, 0, 1.2];

interface HouseSpec { x: number; z: number; yaw: number; w: number; d: number; wall: number; pitch: number }

/** From a house's own axes (x across the gable, z towards its front) into the world. */
export function inHouse(h: HouseSpec, x: number, y: number, z: number): V3 { const c = Math.cos(h.yaw * D), s = Math.sin(h.yaw * D); return [h.x + x * c + z * s, y, h.z - x * s + z * c]; }

// ---------------------------------------------------------------- the lie of the land

/** Peaks: x, z, height, half width, how far the slope runs towards us, seed. Together they stand like the sign for mountain. */
const PEAKS = [[9.2, -100, 28.2, 78, 92, 0.6], [-37, -84, 15.0, 30, 56, 2.7], [52, -88, 17.0, 33, 60, 4.1]] as const;
export function mountain(x: number, z: number): number {
  let m = -8;
  for (const [px, pz, h, rx, rz, s] of PEAKS) {
    const dx = (x - px) / rx, dz = (z - pz) / (z > pz ? rz : rz * 0.4), a = Math.atan2(dz, dx), d = Math.hypot(dx, dz);
    if (d > 1.5) continue;
    // Ridges run down from the top and get deeper on the way.
    const w = a * 5.2 + s * 9 + 1.1 * noise2(a * 2.3 + s, d * 2.4, 5), rib = Math.abs(w - Math.round(w)) * 2;
    const t = d * (1 + 0.16 * (rib - 0.4) * smoothstep(0.04, 0.45, d) + 0.10 * noise2(x * 0.09 + s, z * 0.05, 8)), q = Math.max(0, 1 - t);
    m = Math.max(m, t < 1 ? h * (0.52 * q + 0.48 * q * q * q) : -7 * (t - 1));
  }
  return m + 0.35 * fbm2(x * 0.22, z * 0.14, 3, 9);
}
const near2 = (x: number, z: number, h: HouseSpec) => { const c = Math.cos(h.yaw * D), s = Math.sin(h.yaw * D), dx = x - h.x, dz = z - h.z, u = Math.abs(dx * c - dz * s) - h.w / 2, v = Math.abs(dx * s + dz * c) - h.d / 2; return Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)); };
/** The trodden way: from under the lower edge of the picture past her to the mouth of the path. */
const WAY: V2[] = curve([[-0.9, 0, 23], [-0.4, 0, 15], [0.1, 0, 7], [0.5, 0, 1.5], [1.3, 0, -4.6]], 24).map((p) => [p[0], p[2]]);
const wayDist = (x: number, z: number) => { let d = 1e9; for (const p of WAY) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return d; };
/** Ground under the feet. The same function is used for the snow, the walls and the boots. */
export function ground(x: number, z: number): number {
  let y = 0.10 * fbm2(x * 0.16 + 3, z * 0.16, 3, 4) + 0.05 * noise2(x * 0.7, z * 0.55, 3);
  // Snow is piled up along the walls, trodden down where people walk.
  let w = 9; for (const h of [LAST, SHOP, NEAR]) w = Math.min(w, near2(x, z, h));
  y += 0.42 * Math.exp(-Math.max(0, w) * 1.5) - 0.10 * Math.exp(-((wayDist(x, z) / 1.05) ** 2));
  y += 0.35 * smoothstep(9, 15, Math.abs(x)) + 0.5 * smoothstep(12, 20, z) * smoothstep(1.6, 6, Math.abs(x + 0.6));
  const k = smoothstep(-6.5, -17, z);
  return k > 0 ? lerp(y, Math.max(y * 0.5 + 0.045 * (-6 - z), mountain(x, z)), k) : y;
}

/** Fourteen lanterns, from the summit down to her. Places in the picture for the mountain, on the ground for the last two. */
const TRAIL: V2[] = [[0.5785, 0.088], [0.5600, 0.122], [0.6010, 0.157], [0.5460, 0.196], [0.6170, 0.238], [0.5330, 0.284], [0.6270, 0.334], [0.5250, 0.388], [0.6120, 0.440], [0.5330, 0.492], [0.5880, 0.541], [0.5420, 0.584]];
export const LAMPS = 14;
export function lampSpots(): V3[] { const v = new View(); return [...TRAIL.map(([x, y]) => v.hit(x, y + 0.012, ground, 30)), [1.35, ground(1.35, -4.4), -4.4], [1.95, ground(1.95, 5.1), 5.1]]; }

// ---------------------------------------------------------------- building

const WOOD = P.woodDeep, DARK = P.barkDeep, SNOW = '#f6f7fb';
const lip = (d: number, r: number) => (d >= r ? 1 : d <= 0 ? 0 : Math.sqrt(1 - (1 - d / r) ** 2));

/** A pillow of snow on a gabled roof: thick, round at the edges, hanging a little over the eaves. Axes of the house, before turning. */
function roofSnow(g: Geo, w: number, d: number, eave: number, top: number, T: number, seed: number, nu = 26, nv = 16) {
  const L = Math.hypot(w / 2, top - eave), nx = (top - eave) / L, ny = w / 2 / L;
  return g.sheet(nu, nv, (u, v) => {
    const s = u * 2 - 1, a = Math.pow(Math.abs(s), 0.86), sg = Math.sign(s) || 1, z = (v - 0.5) * d, e = (1 - a) * L, f = Math.min(v, 1 - v) * d;
    const k = lip(e, 0.5) * lip(f, 0.34), t = T * k * (1 + 0.30 * noise2(z * 0.7 + seed, s * 2.2, 3) + 0.22 * (1 - a)), r = smoothstep(0.0, 0.12, a);
    const over = 0.16 * Math.sin(Math.min(1, e / 0.5) * Math.PI) * (1 + 0.6 * noise2(z * 1.3 + seed, 7, 5));
    return [sg * (a * w / 2 + nx * r * t + over * 0.55), lerp(top, eave, a) + lerp(1, ny, r) * t - over * 0.75, z];
  }, { kind: 'snow', color: SNOW });
}
/** A steep house of the snow country. Front = the gable towards +Z. `front` adds what is on the front wall, in the axes of the house. */
function house(g: Geo, h: HouseSpec, o: { seed?: number; snow?: number; plain?: boolean; front?: () => void } = {}) {
  const { w, d, wall } = h, tan = Math.tan(h.pitch * D), ov = 0.62, of = 0.62, th = 0.30, rise = (w / 2) * tan, ridge = wall + rise, yE = wall - ov * tan, k = th / Math.cos(h.pitch * D), X = w / 2 + ov;
  return g.group(() => {
    g.box(w - 0.12, wall + 0.05, d - 0.12, { color: DARK, kind: 'wood', shade: 0.55 });
    g.plate([[-w / 2 + 0.05, wall], [w / 2 - 0.05, wall], [0, ridge - 0.05]], d - 0.2, { color: DARK, kind: 'wood', shade: 0.6 });
    if (!o.plain) {
      // boards of the gable, posts and beams of the front
      const F = d / 2 - 0.03;
      const B = Math.round(w / 0.42); for (let i = 0; i < B; i++) { const x0 = -w / 2 + (i / B) * w, x1 = x0 + w / B - 0.025, top = (x: number) => wall + 0.16 + Math.max(0, rise - Math.abs(x) * tan - 0.35); const a = Math.min(Math.abs(x0), Math.abs(x1)); if (rise - a * tan < 0.45) continue; g.plate([[x0, wall + 0.14], [x1, wall + 0.14], [x1, top(x1)], [(x0 + x1) / 2, Math.max(top(x0), top(x1), top((x0 + x1) / 2))], [x0, top(x0)]], 0.06, { color: WOOD, kind: 'wood', shade: 0.72 }).vary(0.14).move(0, 0, F); }
      for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) g.box(0.17, wall + 0.12, 0.17, { color: WOOD, kind: 'wood', shade: 0.8, bevel: 0.015 }).move(x, 0, F + 0.02);
      g.box(w + 0.18, 0.17, 0.19, { color: WOOD, kind: 'wood', shade: 0.8, bevel: 0.015 }).move(0, wall - 0.02, F + 0.03);
      if (rise > 2) { g.box(w * 0.46, 0.12, 0.16, { color: WOOD, kind: 'wood', shade: 0.75 }).move(0, wall + rise * 0.47, F + 0.03); g.box(0.62, 0.5, 0.08, { color: '#1c1a26', shade: 0.4 }).move(0, wall + rise * 0.16, F + 0.05); for (const x of [-0.2, 0, 0.2]) g.box(0.045, 0.5, 0.05, { color: WOOD, kind: 'wood' }).move(x, wall + rise * 0.16, F + 0.11); }
      o.front?.();
    }
    // thatch and snow
    g.plate([[-X, yE], [0, ridge], [X, yE], [X, yE + k], [0, ridge + k], [-X, yE + k]], d + of * 2, { color: '#5d4a3c', kind: 'wood', shade: 0.62 });
    roofSnow(g, X * 2 + 0.06, d + of * 2 + 0.12, yE + k * 0.86, ridge + k * 0.9, (o.snow ?? 0.62), o.seed ?? 1, o.plain ? 14 : 26, o.plain ? 8 : 16);
  }).rotY(h.yaw * D).move(h.x, 0, h.z);
}
/** A cushion of snow on something flat: posts, sills, lids. */
const cap = (g: Geo, w: number, h: number, d: number) => g.sphere(0.5, { seg: 10, kind: 'snow', color: SNOW }).warp((p) => { if (p[1] < 0) p[1] = 0; }).scale(w, h * 2, d);
const roundCap = (g: Geo, r: number, h: number) => cap(g, r * 2, h, r * 2);

/** A wooden street lantern on a post: paper box, little roof, a hat of snow. */
export function lampGeo(): Geo {
  const g = new Geo(31);
  g.group(() => {
    g.box(0.34, 0.12, 0.34, { color: DARK, kind: 'stone', bevel: 0.02 });
    g.box(0.13, 1.0, 0.13, { color: WOOD, kind: 'wood', bevel: 0.012 }).move(0, 0.1, 0);
    g.box(0.46, 0.06, 0.46, { color: WOOD, kind: 'wood', bevel: 0.012 }).move(0, 1.08, 0);
    g.box(0.34, 0.42, 0.34, { color: '#ffd98c', kind: 'emissive' }).move(0, 1.14, 0);
    for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) g.box(0.045, 0.44, 0.045, { color: DARK, kind: 'wood' }).move(x, 1.13, z);
    for (const s of [0, 1, 2, 3]) g.box(0.34, 0.03, 0.03, { color: DARK, kind: 'wood' }).move(0, 1.34, 0.176).rotY(s * Math.PI / 2);
    g.prism(4, 0.42, 0.17, { top: 0.12, color: DARK, kind: 'wood' }).move(0, 1.56, 0);
    g.prism(4, 0.40, 0.13, { top: 0.16, color: SNOW, kind: 'snow', bevel: 0.06 }).move(0, 1.62, 0); cap(g, 0.36, 0.12, 0.36).move(0, 1.72, 0);
  });
  return g;
}

export interface Street {
  /** x, y, z of the light of every lantern, summit first. */
  readonly lights: readonly V3[];
  /** 0..1.. each: how bright a lantern burns. */
  lamp(i: number, power: number): void;
  /** How bright the last window is. */
  window(power: number): void;
  readonly windowAt: V3;
  readonly glass: RawShaderMaterial;
  readonly pane: Mesh;
}

/** Reveal channels of the lights, so that their halos can be switched one by one. */
export const LIGHT_CH = 20;

export async function buildStreet(ctx: SceneCtx): Promise<Street> {
  // 1. Snow under everything, near and far.
  const g = ctx.geo(3), G = P.gofun;
  g.sheet(84, 64, (u, v) => { const z = lerp(24, -10, Math.pow(v, 0.9)), x = (u - 0.5) * lerp(30, 62, v); return [x, ground(x, z), z]; }, { kind: 'snow', color: G });
  ctx.add(g);
  await ctx.breathe();
  const m = ctx.geo(4);
  m.sheet(120, 84, (u, v) => { const z = lerp(-9.5, -122, Math.pow(v, 0.92)), x = lerp(-30, -84, v) * (1 - u) + lerp(34, 96, v) * u; return [x, ground(x, z), z]; }, { kind: 'stone', color: P.azuriteDeep })
    .tint((x, y, z) => { const [px, pz, h] = PEAKS[0], a = Math.atan2(z - pz, x - px), low = h * (0.70 + 0.10 * noise2(a * 9, 2) + 0.05 * noise2(a * 23, 5)), n = noise2(x * 0.16, z * 0.12, 6); if (y > low - n * 1.5) return SNOW; if (z > -24) return SNOW; return y < 5 + n * 2 ? '#3a5f86' : '#2c4a80'; });
  ctx.add(m, { shadow: false });
  await ctx.breathe();

  // 2. Houses.
  const front = { x0: -0.95, x1: 0.92, y0: 0.86, y1: 1.98, z: LAST.d / 2 + 0.06 };
  const a = ctx.geo(5);
  house(a, LAST, { seed: 2, front: () => {
    const F = LAST.d / 2;
    // the window: frame, sill with snow, a small roof over it
    const cx = 1.05, w = 1.85, y = 0.92, h = 1.12;
    a.box(w + 0.22, h + 0.22, 0.1, { color: DARK, kind: 'wood' }).move(cx, y - 0.11, F);
    for (const i of [1, 2, 3]) a.box(0.05, h, 0.05, { color: DARK, kind: 'wood' }).move(cx - w / 2 + (i * w) / 4, y, F + 0.09);
    for (const i of [1, 2]) a.box(w, 0.04, 0.05, { color: DARK, kind: 'wood' }).move(cx, y + (i * h) / 3, F + 0.09);
    a.box(w + 0.5, 0.09, 0.34, { color: WOOD, kind: 'wood', bevel: 0.012 }).move(cx, y - 0.2, F + 0.14);
    a.box(w + 0.7, 0.07, 0.52, { color: WOOD, kind: 'wood' }).rotX(0.22).move(cx, y + h + 0.22, F + 0.24); cap(a, w + 0.74, 0.17, 0.56).rotX(0.2).move(cx, y + h + 0.29, F + 0.25);
    // the door, dark
    a.box(1.34, 1.78, 0.08, { color: '#191724', shade: 0.35 }).move(-1.45, 0, F); for (const x of [-0.72, 0.72]) a.box(0.11, 1.86, 0.16, { color: WOOD, kind: 'wood' }).move(-1.45 + x, 0, F + 0.03);
    a.box(1.62, 0.12, 0.18, { color: WOOD, kind: 'wood' }).move(-1.45, 1.80, F + 0.03);
  } });
  house(a, SHOP, { seed: 5, snow: 0.46, front: () => {
    const F = SHOP.d / 2;
    for (let i = 0; i < 9; i++) a.box(0.40, 1.62, 0.06, { color: WOOD, kind: 'wood', shade: 0.75 }).vary(0.14).move(-1.72 + i * 0.43, 0.18, F + 0.02); // shutters
    a.box(4.1, 0.13, 0.2, { color: DARK, kind: 'wood' }).move(0, 1.80, F + 0.05); a.box(4.1, 0.16, 0.3, { color: DARK, kind: 'wood' }).move(0, 0.04, F + 0.1);
  } });
  ctx.add(a);
  await ctx.breathe();
  const b = ctx.geo(6);
  house(b, NEAR, { seed: 9, snow: 0.6 });
  for (const [i, h] of BACK.entries()) { const y = ground(h.x, h.z) - 0.3; const p = house(b, { ...h, x: 0, z: 0 }, { seed: 11 + i, plain: true, snow: 0.6 }); p.move(h.x, y, h.z); }
  ctx.add(b);
  await ctx.breathe();

  // 3. Small things: barrel, milestone, fence.
  const c = ctx.geo(7), r = rng(12);
  c.group(() => {
    c.lathe([[0.36, 0], [0.42, 0.28], [0.43, 0.5], [0.38, 0.86], [0, 0.86]], { sides: 16, color: WOOD, kind: 'wood' });
    for (const y of [0.16, 0.68]) c.lathe([[0.425, y], [0.455, y + 0.02], [0.455, y + 0.07], [0.42, y + 0.09]], { sides: 16, color: '#cbb27a' });
    roundCap(c, 0.42, 0.24).move(0, 0.85, 0);
  }).move(BARREL[0], ground(BARREL[0], BARREL[2]) - 0.05, BARREL[2]);
  c.group(() => { c.plate([[-0.30, 0], [0.30, 0], [0.29, 0.86], [0.22, 1.06], [0, 1.14], [-0.21, 1.05], [-0.29, 0.86]], 0.26, { color: P.slate, kind: 'stone', bevel: 0.05 }).jitter(0.012); cap(c, 0.62, 0.17, 0.36).move(0, 1.05, 0); }).rotY(-0.18).move(MILESTONE[0], ground(MILESTONE[0], MILESTONE[2]) - 0.08, MILESTONE[2]);
  for (let i = 0; i < 9; i++) { const x = 5.2 + i * 0.86, z = 5.0 - i * 0.05 + r.bell() * 0.06, y = ground(x, z); c.box(0.11, 0.86, 0.11, { color: DARK, kind: 'wood', bevel: 0.01 }).rotZ(r.bell() * 0.06).move(x, y - 0.1, z); roundCap(c, 0.12, 0.13).move(x, y + 0.75, z); if (i < 8) c.beam([x, y + 0.42, z], [x + 0.86, ground(x + 0.86, z) + 0.42 + r.bell() * 0.03, z - 0.05], 0.05, 0.09, { color: DARK, kind: 'wood' }); }
  ctx.add(c);

  // 4. A dark wood between the roofs and the mountain.
  const t = ctx.geo(8);
  for (let i = 0; i < 4; i++) t.cone(0.95 - i * 0.2, 1.25, { sides: 7, rings: 2, color: P.pine, kind: 'foliage' }).noise(0.10, 2, i).move(0, 0.4 + i * 0.72, 0);
  for (let i = 0; i < 4; i++) t.cone(0.62 - i * 0.14, 0.5, { sides: 7, color: SNOW, kind: 'snow' }).move(0.03, 1.22 + i * 0.72, 0.03);
  const spots = lampSpots(), wood = scatter([[-60, -11], [64, -11], [72, -58], [-70, -58]], 420, 1.6, r, (x, z) => { for (const p of spots) if (Math.abs(p[2] - z) < 14 && Math.abs(p[0] - x) < 2.6 + (p[2] - z > 0 ? 1.4 : 0)) return true; return Math.abs(x - 1.5) < 3.4 && z > -26 || BACK.some((h) => near2(x, z, h) < 1.2) || hash3(Math.round(x), Math.round(z), 3) < smoothstep(-20, -62, z) * 0.7; });
  ctx.instances(t, wood.map(([x, z]) => ({ at: [x, ground(x, z) - 0.25, z] as const, yaw: r.range(0, 6), scale: r.range(0.55, 1.0) * lerp(1, 1.25, smoothstep(-15, -55, z)), bright: r.range(0.8, 1.05) })), { shadow: false });

  // 5. The lanterns. One instanced mesh; each burns by its own number.
  const lit = { value: new Float32Array(16).fill(1) };
  const lampMat = worldMaterial({ inst: true, uniforms: { uLit: lit }, head: 'uniform float uLit[16];', vert: 'if (abs(ax.z - 3.) < .5) col.a = uLit[gl_InstanceID];' });
  const scaleOf = (i: number) => (i >= 12 ? 1 : lerp(1.15, 1.0, i / 11));
  ctx.instances(lampGeo(), spots.map((p, i) => ({ at: [p[0], p[1] - 0.05, p[2]] as const, yaw: i === 13 ? -0.3 : 0.2 * Math.sin(i * 2.3), scale: scaleOf(i) })), { material: lampMat });
  const lights: V3[] = spots.map((p, i) => [p[0], p[1] + 1.32 * scaleOf(i), p[2]]);
  lights.forEach((p, i) => ctx.light(p, { r: i === 13 ? 3.0 : i === 12 ? 2.6 : lerp(5.2, 3.0, i / 11), color: '#ffb455', word: LIGHT_CH + i }));

  // 6. The last lit window. A pane of its own, because a shadow will move behind it.
  const glow = { value: 1 }, paneMat = worldMaterial({ uniforms: { uGlow: glow }, head: 'uniform float uGlow;', surface: 'ao *= uGlow;' });
  const pg = ctx.geo(9); pg.box(1.85, 1.12, 0.02, { color: '#ffd98c', kind: 'emissive' }).rotY(LAST.yaw * D);
  const pane = ctx.prop(pg, { material: paneMat, shadow: false }); pane.position.set(...inHouse(LAST, 1.05, 0.92, LAST.d / 2 + 0.075));
  const windowAt = inHouse(LAST, 1.05, 1.48, LAST.d / 2 + 0.1), spill = inHouse(LAST, 1.05, 0.7, LAST.d / 2 + 1.7);
  ctx.light(windowAt, { r: 2.8, color: '#ffb050', word: LIGHT_CH + 14 }); ctx.light(spill, { r: 2.6, color: '#ff9e45', word: LIGHT_CH + 14 });
  void front; void clamp; void ({} as Col);
  for (let i = 0; i < 15; i++) ctx.reveal.set(LIGHT_CH + i, 1);

  return {
    lights, windowAt, glass: paneMat, pane,
    lamp(i, p) { lit.value[i] = p; ctx.reveal.set(LIGHT_CH + i, p > 0.02 ? Math.min(1, p) : 0); },
    window(p) { glow.value = p; ctx.reveal.set(LIGHT_CH + 14, p > 0.02 ? Math.min(1, p) : 0); },
  };
}
