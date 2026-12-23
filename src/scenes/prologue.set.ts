/**
 * The street of the prologue: a village under deep snow at the foot of Kotonoha Mountain, on the night the words blew away.
 * Only geometry and places here; what happens is in prologue.ts. The street is used again (IV-3 "the missing scene", the credits):
 *
 *   const s = await buildStreet(ctx);   s.lamp(3, 0) puts the fourth lantern out, s.window(0) the last window
 *
 * One sentence: a very small person under a mountain that fills the sky. Everything is placed by eye in the picture `SHOT` (see View).
 */
import type { Mesh } from 'three';
import { Geo, curve, fbm2, lerp, noise2, rng, smoothstep, type Part, type V2, type V3 } from '../kit/geo';
import type { Shot } from '../core/camera';
import { worldMaterial } from '../core/materials';
import { MOODS, type MoodSpec } from '../core/mood';
import { PIGMENT as P } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { Nature } from '../kit/nature';
import { glassMaterial, glassUniforms, mountainMaterial, skyMaterial, snowMaterial, snowyMaterial, type GlassUniforms } from './prologue.paint';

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

interface HouseSpec { x: number; z: number; yaw: number; w: number; d: number; wall: number; pitch: number }
/** She waits here, seen from behind. */
export const HER: V3 = [0, 0, 6.1];
export const LAST: HouseSpec = { x: -7.7, z: -2.4, yaw: 22, w: 5.1, d: 6.6, wall: 1.85, pitch: 48 };
export const SHOP: HouseSpec = { x: 9.0, z: -0.8, yaw: -10, w: 5.6, d: 5.0, wall: 2.15, pitch: 26 };
export const NEAR: HouseSpec = { x: -13.2, z: 6.2, yaw: 62, w: 6.0, d: 8, wall: 2.3, pitch: 50 };
const BACK: HouseSpec[] = [{ x: -14.6, z: -10, yaw: 30, w: 4.4, d: 5.6, wall: 1.5, pitch: 48 }, { x: 8.6, z: -12.5, yaw: -24, w: 4.0, d: 5.2, wall: 1.4, pitch: 48 }, { x: 16.6, z: -10, yaw: -28, w: 4.6, d: 6, wall: 1.5, pitch: 48 }];
export const BARREL: V3 = [-2.75, 0, 0.9];
export const MILESTONE: V3 = [3.35, 0, 1.2];
export const SNOWMAN: V3 = [5.7, 0, 3.3];
/** Middle of the last window, in the axes of its house. */
export const PANE = { x: 1.08, y: 0.94, w: 1.9, h: 1.14 };
export const DOOR = -1.42;

// ---------------------------------------------------------------- the close-ups, and the two lights of this street

/** The last evening in colour. */
export const NIGHT: Partial<MoodSpec> = { ...MOODS.snowNight, snow: 0, disc: 0, fogNear: 60, fogFar: 300, wind: 0.22, windYaw: 78, paper: '#fbf7ed' };
/** After the wind: paper and line. */
export const WHITE: Partial<MoodSpec> = { night: 0, ink: '#1b191d', light: '#fffaf0', shade: '#aab4da', snowfall: 0.12, wind: 0.5, windYaw: 165 };
/** What she holds is in a plane of its own: its middle, and how steeply she looks down at it. */
export const HOLD: V3 = [0, 0.56, HER[2] - 0.38], PITCH = 36;
/** Two mittens and an envelope, seen with her own eyes. The upper right and the lower fifth stay calm: that is where the title writes itself. */
export const COVER: Shot = { look: [0.062, 0.560, HOLD[2]], yaw: 0, pitch: PITCH, fov: 30, frame: [0.62, 0.349], parallax: 0.4 };
/** The same, a little nearer: the envelope alone. */
export const HANDS: Shot = { ...COVER, look: [0, 0.575, HOLD[2]], frame: [0.50, 0.281] };
/** The page picture: it fills 86 % of the height. */
export const PAGE: Shot = { ...COVER, look: [0, 0.560, HOLD[2]], frame: [0.446, 0.251] };

/** From a house's own axes (x across the gable, z towards its front) into the world. */
export function inHouse(h: HouseSpec, x: number, y: number, z: number): V3 { const c = Math.cos(h.yaw * D), s = Math.sin(h.yaw * D); return [h.x + x * c + z * s, y, h.z - x * s + z * c]; }

/** Something written, on something. It hangs there until the wind comes. */
export interface Sign { char: string; at: V3; /** turned by, radians */ yaw: number; size: number; /** how much the cloth moves there */ sway: number; color: V3 }

// ---------------------------------------------------------------- the lie of the land

/** Peaks: x, z, height, half width, how far the slope runs towards us, seed. Together they stand like the sign for mountain. */
const PEAKS = [[9.2, -100, 28.2, 74, 92, 0.6], [-37, -84, 15.0, 30, 56, 2.7], [52, -88, 17.0, 33, 60, 4.1]] as const;
export const SUMMIT: V3 = [9.2, 28, -100];
export function mountain(x: number, z: number): number {
  let m = -8;
  for (const [px, pz, h, rx, rz, s] of PEAKS) {
    const dx = (x - px) / rx, dz = (z - pz) / (z > pz ? rz : rz * 0.4), a = Math.atan2(dz, dx), d = Math.hypot(dx, dz);
    if (d > 1.5) continue;
    // Ridges run down from the top and get deeper on the way.
    const w = a * 5.2 + s * 9 + 1.1 * noise2(a * 2.3 + s, d * 2.4, 5), rib = Math.abs(w - Math.round(w)) * 2;
    const t = d * (1 + 0.16 * (rib - 0.4) * smoothstep(0.04, 0.45, d) + 0.10 * noise2(x * 0.09 + s, z * 0.05, 8)), q = Math.max(0, 1 - t);
    m = Math.max(m, t < 1 ? h * (0.50 * q + 0.50 * q * q * q) : -7 * (t - 1));
  }
  return m + 0.35 * fbm2(x * 0.22, z * 0.14, 3, 9);
}
const near2 = (x: number, z: number, h: HouseSpec) => { if (Math.abs(x - h.x) + Math.abs(z - h.z) > 14) return 9; const c = Math.cos(h.yaw * D), s = Math.sin(h.yaw * D), dx = x - h.x, dz = z - h.z, u = Math.abs(dx * c - dz * s) - h.w / 2, v = Math.abs(dx * s + dz * c) - h.d / 2; return Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)); };
/** The trodden way: from under the lower edge of the picture past her to the mouth of the path. */
const WAY: V2[] = curve([[-0.9, 0, 23], [-0.4, 0, 15], [0.1, 0, 7], [0.5, 0, 1.5], [1.3, 0, -4.6]], 10).map((p) => [p[0], p[2]]);
const segDist = (l: readonly V2[], x: number, z: number) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], bx = l[i][0] - ax, bz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))); d = Math.min(d, Math.hypot(ax + bx * t - x, az + bz * t - z)); } return d; };
/** Ground under the feet. The same function is used for the snow, the walls and the boots. */
export function ground(x: number, z: number): number {
  let y = 0.10 * fbm2(x * 0.16 + 3, z * 0.16, 3, 4) + 0.05 * noise2(x * 0.7, z * 0.55, 3);
  // Snow is piled up along the walls, trodden down where people walk.
  let w = 9; for (const h of [LAST, SHOP, NEAR]) w = Math.min(w, near2(x, z, h));
  if (w < 6) y += 0.42 * Math.exp(-Math.max(0, w) * 1.5);
  if (x > -5 && x < 5 && z > -8) y -= 0.10 * Math.exp(-((segDist(WAY, x, z) / 1.05) ** 2));
  y += 0.35 * smoothstep(9, 15, Math.abs(x)) + 0.5 * smoothstep(12, 20, z) * smoothstep(1.6, 6, Math.abs(x + 0.6));
  const k = smoothstep(-6.5, -17, z);
  return k > 0 ? lerp(y, Math.max(y * 0.5 + 0.045 * (-6 - z), mountain(x, z)), k) : y;
}

/**
 * Fourteen lanterns, from the summit down to her. Places in the picture for the mountain, on the ground for the last two.
 * They climb in bends that grow narrower towards the top: whoever looks a little longer sees a Christmas tree of lights, with its star on the summit.
 */
const TRAIL: V2[] = [[0.5785, 0.088], [0.5650, 0.124], [0.5975, 0.161], [0.5450, 0.202], [0.6170, 0.247], [0.5260, 0.296], [0.6340, 0.349], [0.5080, 0.405], [0.6460, 0.460], [0.5180, 0.505], [0.5760, 0.548], [0.5480, 0.588]];
export const LAMPS = 14;
/** The one she stands under. */
export const LAST_LAMP: V3 = [1.42, 0, 4.9];
export function lampSpots(): V3[] { const v = new View(); return [...TRAIL.map(([x, y]) => v.hit(x, y + 0.012, ground, 30)), [1.35, ground(1.35, -4.4), -4.4], [LAST_LAMP[0], ground(LAST_LAMP[0], LAST_LAMP[2]), LAST_LAMP[2]]]; }

// ---------------------------------------------------------------- building

const WOOD = P.woodDeep, DARK = P.barkDeep, SNOW = P.gofun, PLASTER = '#e9dcc4', HOLE = '#1a1824';
const lip = (d: number, r: number) => (d >= r ? 1 : d <= 0 ? 0 : Math.sqrt(1 - (1 - d / r) ** 2));
/** Cloth and icicles hang from their upper edge: the lower end moves most. */
const hang = (p: Part, amount: number) => { const b = p.bounds(), L = b.max[1] - b.min[1] || 1; for (let v = p.v0; v < p.v1; v++) p.g.aux[v * 4 + 1] = Math.round(255 * amount * Math.pow((b.max[1] - p.g.pos[v * 3 + 1]) / L, 1.3)); return p; };

/** A pillow of snow on a gabled roof: thick, round at the edges, hanging a little over the eaves. Axes of the house, before turning. */
function roofSnow(g: Geo, w: number, d: number, eave: number, top: number, T: number, seed: number, nu = 28, nv = 18) {
  const L = Math.hypot(w / 2, top - eave), nx = (top - eave) / L, ny = w / 2 / L;
  return g.sheet(nu, nv, (u, v) => {
    const s = u * 2 - 1, a = Math.pow(Math.abs(s), 0.86), sg = Math.sign(s) || 1, vv = 0.5 - 0.5 * Math.cos(Math.PI * v) * (0.55 + 0.45 * Math.abs(Math.cos(Math.PI * v))), e = (1 - a) * L, f = Math.min(vv, 1 - vv) * d;
    const k = lip(e, 0.5) * lip(f, 0.26), t = T * k * (1 + 0.26 * noise2(vv * d * 0.7 + seed, s * 2.2, 3) + 0.22 * (1 - a)), r = smoothstep(0.0, 0.12, a);
    const over = 0.18 * Math.sin(Math.min(1, e / 0.5) * Math.PI) * (1 + 0.6 * noise2(vv * d * 1.3 + seed, 7, 5)), out = 0.12 * Math.sin(Math.min(1, f / 0.26) * Math.PI) * Math.sign(vv - 0.5);
    return [sg * ((a * w) / 2 + nx * r * t + over * 0.55), lerp(top, eave, a) + lerp(1, ny, r) * t - over * 0.75 - Math.abs(out) * 0.4, (vv - 0.5) * d + out];
  }, { kind: 'snow', color: SNOW });
}
export interface Ends { g: Geo; sn: Geo }
interface HouseOpts { seed?: number; snow?: number; plain?: boolean; plaster?: boolean; front?: (F: number) => void; frontSnow?: (F: number) => void }
/** A steep house of the snow country. Front = the gable towards +Z. (The window at the end of the game looks out on the same village.) */
export function house({ g, sn }: Ends, h: HouseSpec, o: HouseOpts = {}): void {
  const { w, d, wall } = h, tan = Math.tan(h.pitch * D), ov = 0.62, of = 0.62, th = 0.24, rise = (w / 2) * tan, ridge = wall + rise, yE = wall - ov * tan, k = th / Math.cos(h.pitch * D), X = w / 2 + ov, F = d / 2, r = rng((o.seed ?? 1) * 17);
  const place = (p: Part) => p.rotY(h.yaw * D).move(h.x, 0, h.z);
  place(g.group(() => {
    const face = o.plaster ? PLASTER : WOOD;
    g.box(w - 0.12, wall + 0.05, d - 0.12, { color: o.plaster ? PLASTER : DARK, kind: 'wood', shade: 0.75, line: 'thin' });
    g.plate([[-w / 2 + 0.05, wall], [w / 2 - 0.05, wall], [0, ridge - 0.05]], d - 0.2, { color: o.plaster ? PLASTER : DARK, kind: 'wood', shade: 0.7, line: 'thin' });
    if (!o.plain) {
      if (!o.plaster) { const B = Math.round(w / 0.42); for (let i = 0; i < B; i++) { const x0 = -w / 2 + (i / B) * w, x1 = x0 + w / B - 0.025, top = (x: number) => wall + 0.16 + Math.max(0, rise - Math.abs(x) * tan - 0.35), a = Math.min(Math.abs(x0), Math.abs(x1)); if (rise - a * tan < 0.45) continue; g.plate([[x0, wall + 0.14], [x1, wall + 0.14], [x1, top(x1)], [(x0 + x1) / 2, Math.max(top(x0), top(x1), top((x0 + x1) / 2))], [x0, top(x0)]], 0.06, { color: face, kind: 'wood', shade: 0.72, line: 'thin' }).vary(0.14).move(0, 0, F - 0.03); } }
      const post = (x: number, y0: number, y1: number, b = 0.15) => g.box(b, y1 - y0, 0.15, { color: WOOD, kind: 'wood', shade: 0.85, bevel: 0.012 }).move(x, y0, F);
      for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) post(x, 0, wall + 0.12, 0.18);
      g.box(w + 0.2, 0.18, 0.2, { color: WOOD, kind: 'wood', shade: 0.85, bevel: 0.015 }).move(0, wall - 0.03, F + 0.01);
      if (rise > 2) {
        const y1 = wall + rise * 0.50, half = (ridge - y1) / tan - 0.12;
        g.box(half * 2, 0.13, 0.17, { color: WOOD, kind: 'wood', shade: 0.85, bevel: 0.012 }).move(0, y1, F); post(0, y1 + 0.1, ridge - 0.12, 0.13);
        for (const x of [-half * 0.86, half * 0.86]) post(x, wall + 0.12, y1 + 0.02, 0.12);
        g.box(0.78, 0.56, 0.07, { color: HOLE, shade: 0.4 }).move(0, wall + rise * 0.17, F + 0.01); for (const x of [-0.26, -0.09, 0.09, 0.26]) g.box(0.05, 0.56, 0.05, { color: WOOD, kind: 'wood', line: 'thin' }).move(x, wall + rise * 0.17, F + 0.06);
        g.box(0.92, 0.07, 0.1, { color: WOOD, kind: 'wood', line: 'thin' }).move(0, wall + rise * 0.17 + 0.56, F + 0.04); g.box(0.92, 0.07, 0.1, { color: WOOD, kind: 'wood', line: 'thin' }).move(0, wall + rise * 0.17 - 0.06, F + 0.04);
      }
      o.front?.(F);
    }
    g.plate([[-X, yE], [0, ridge], [X, yE], [X, yE + k], [0, ridge + k], [-X, yE + k]], d + of * 2, { color: '#7d6548', kind: 'straw', shade: 0.6 });
    if (!o.plain) for (const s of [-1, 1]) g.beam([s * X * 0.985, yE + 0.02, F + of + 0.02], [0, ridge + 0.03, F + of + 0.02], 0.1, 0.13, { color: DARK, kind: 'wood', shade: 0.8, line: 'thin' });
  }));
  place(sn.group(() => {
    roofSnow(sn, X * 2 + 0.06, d + of * 2 + 0.06, yE + k * 0.86, ridge + k * 0.9, o.snow ?? 0.62, o.seed ?? 1, o.plain ? 16 : 28, o.plain ? 10 : 18);
    if (!o.plain) for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const l = r.range(0.10, 0.42) * (r.chance(0.25) ? 1.4 : 1); sn.cone(0.032, l, { sides: 5, line: 'thin' }).rotX(Math.PI).move(s * (X + 0.04), yE + 0.1, (i / 14 - 0.5) * (d + of * 1.6) + r.bell() * 0.12); }
    o.frontSnow?.(F);
  }, { kind: 'snow', color: SNOW }));
}
/** A cushion of snow on something flat: posts, sills, lids. */
const cap = (g: Geo, w: number, h: number, d: number, seg = 12) => g.sphere(0.5, { seg, kind: 'snow', color: SNOW }).warp((p) => { if (p[1] < 0) p[1] = 0; }).scale(w, h * 2, d);

/** A wooden street lantern on a post: paper box, little roof, a hat of snow. */
export function lampGeo(): Geo {
  const g = new Geo(31);
  g.group(() => {
    g.box(0.34, 0.12, 0.34, { color: DARK, kind: 'stone', bevel: 0.02 });
    g.box(0.12, 1.0, 0.12, { color: WOOD, kind: 'wood', bevel: 0.012 }).move(0, 0.1, 0);
    g.box(0.46, 0.06, 0.46, { color: WOOD, kind: 'wood', bevel: 0.012 }).move(0, 1.08, 0);
    g.box(0.33, 0.42, 0.33, { color: '#ffd98c', kind: 'emissive', line: 'thin' }).move(0, 1.14, 0);
    for (const x of [-0.175, 0.175]) for (const z of [-0.175, 0.175]) g.box(0.045, 0.44, 0.045, { color: DARK, kind: 'wood', line: 'thin' }).move(x, 1.13, z);
    for (const s of [0, 1, 2, 3]) g.box(0.34, 0.03, 0.03, { color: DARK, kind: 'wood', line: 'thin' }).move(0, 1.34, 0.172).rotY((s * Math.PI) / 2);
    g.prism(4, 0.42, 0.16, { top: 0.12, color: DARK, kind: 'wood' }).move(0, 1.56, 0);
    cap(g, 0.66, 0.17, 0.66, 10).move(0, 1.63, 0);
  });
  return g;
}

export interface Street {
  /** x, y, z of the light of every lantern, summit first. */
  readonly lights: readonly V3[];
  /** 0..1.. each: how bright a lantern burns. */
  lamp(i: number, power: number): void;
  /** The light over the summit lantern: 1 = as it stands there, 1.5 = the moment it is lit. */
  star(power: number): void;
  readonly starAt: V3;
  /** How bright the last window is; `halo` = the haze around it, thinner when somebody is to be seen behind the paper. */
  window(power: number, halo?: number): void;
  readonly windowAt: V3;
  /** The paper of the window and the shadow behind it. */
  readonly glass: GlassUniforms;
  readonly signs: readonly Sign[];
  /** The snowman's hat. */
  readonly hat: Mesh;
}

/** Reveal channels of the lights, so that their halos can be switched one by one: 14 lanterns, window, star, light on the snow under the window. */
export const LIGHT_CH = 20;

/** Points of a sheet, a few rows at a time: the ink over the screen must not stumble while the ground is being measured. */
async function points(ctx: SceneCtx, nu: number, nv: number, at: (u: number, v: number) => V3): Promise<(u: number, v: number) => V3> {
  const t: V3[] = [], w = nu + 1; for (let j = 0; j <= nv; j++) { for (let i = 0; i <= nu; i++) t.push(at(i / nu, j / nv)); if (j % 3 === 2) await ctx.breathe(); }
  return (u, v) => t[Math.round(v * nv) * w + Math.round(u * nu)];
}

export async function buildStreet(ctx: SceneCtx): Promise<Street> {
  const snowMat = ctx.own(snowMaterial()), spots = lampSpots(), signs: Sign[] = [], sky = ctx.geo(1);
  await ctx.breathe();
  // 0. The sky, a screen far behind everything.
  sky.sheet(16, 1, (u, v) => { const a = (u - 0.5) * 2.4; return [Math.sin(a) * 190, -40 + v * 190, 20 - Math.cos(a) * 190]; }, { kind: 'sky', id: 0 });
  ctx.add(sky, { material: ctx.own(skyMaterial()), shadow: false }).frustumCulled = false;

  await ctx.breathe();
  // 1. Snow under everything, near and far.
  const g = ctx.geo(3), id = 40;
  const flat = await points(ctx, 76, 58, (u, v) => { const z = lerp(24, -10.4, Math.pow(v, 0.9)), x = (u - 0.5) * lerp(30, 62, v); return [x, ground(x, z), z]; });
  g.sheet(76, 58, flat, { kind: 'snow', color: SNOW, id: 0, line: 'thin' }); await ctx.breathe();      // id 0: the snow has no lines of its own. One drift that hid another drew a scratch beside the milestone
  ctx.add(g, { material: snowMat });
  await ctx.breathe();
  // The mountain. More columns where the path is; uv carries the distance to it and the height.
  const m = ctx.geo(4), path: V2[] = [...spots.slice(0, 13).map((p) => [p[0], p[2]] as const), [1.3, -4]], NU = 118, NV = 84;
  const rock = await points(ctx, NU, NV, (u, v) => { const z = lerp(-9.6, -122, Math.pow(v, 0.94)), s = u * 2 - 1, e = 0.36 * s + 0.64 * s * s * s, c = lerp(3, 8, v), x = c + e * lerp(33, 88, v); return [x, ground(x, z), z]; });
  m.sheet(NU, NV, rock, { kind: 'matte', color: '#31508a', id, line: 'thin' }); await ctx.breathe();
  for (let v = 0; v < m.nv; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; m.uvs[v * 2] = z < -4 ? Math.min(12, segDist(path, x, z)) : 0; m.uvs[v * 2 + 1] = Math.max(smoothstep(0.5, 28, y), 0); if (z > -17) m.uvs[v * 2] = Math.min(m.uvs[v * 2], Math.max(0, (-10.4 - z) * 0.5)); if (v % 2500 === 2499) await ctx.breathe(); }
  ctx.add(m, { material: ctx.own(mountainMaterial()), shadow: false });
  await ctx.breathe();

  // 2. Houses. Wood and plaster in one mesh, snow in another.
  const a: Ends = { g: ctx.geo(5), sn: ctx.geo(15) }, box = (w: number, h: number, d: number, color: string, o = {}) => a.g.box(w, h, d, { color, kind: 'wood', ...o });
  house(a, LAST, { seed: 2, plaster: true, front: (F) => {
    const { x, y, w, h } = PANE;
    box(w + 0.24, h + 0.24, 0.1, DARK).move(x, y - 0.12, F); // frame, bars, sill, a little roof
    for (const i of [1, 2, 3]) box(0.045, h, 0.05, DARK, { line: 'thin' }).move(x - w / 2 + (i * w) / 4, y, F + 0.09);
    for (const i of [1, 2]) box(w, 0.04, 0.05, DARK, { line: 'thin' }).move(x, y + (i * h) / 3, F + 0.09);
    box(w + 0.5, 0.09, 0.36, WOOD, { bevel: 0.012 }).move(x, y - 0.21, F + 0.15);
    box(w + 0.7, 0.07, 0.55, WOOD).rotX(0.2).move(x, y + h + 0.24, F + 0.26); for (const s of [-1, 1]) a.g.beam([x + s * (w / 2 + 0.2), y + h * 0.72, F + 0.05], [x + s * (w / 2 + 0.2), y + h + 0.2, F + 0.42], 0.06, 0.06, { color: WOOD, kind: 'wood', line: 'thin' });
    // the door: two sliding leaves of planks, shut against the snow, and a curtain
    box(1.52, 1.76, 0.05, HOLE, { shade: 0.35 }).move(DOOR, 0, F - 0.01);
    for (const l of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(0.172, 1.66, 0.05, WOOD, { shade: 0.86, line: 'thin' }).vary(0.12).move(DOOR + l * (0.115 + i * 0.176), 0.04, F + 0.03 + (l < 0 ? 0 : 0.03));
      for (const y of [0.30, 0.86]) box(0.72, 0.055, 0.03, DARK, { line: 'thin' }).move(DOOR + l * 0.38, y, F + 0.065 + (l < 0 ? 0 : 0.03));
    }
    box(1.52, 0.07, 0.16, DARK).move(DOOR, 0, F + 0.05); for (const s of [-0.81, 0.81]) box(0.12, 1.86, 0.17, WOOD).move(DOOR + s, 0, F + 0.03);
    box(1.9, 0.13, 0.19, WOOD, { bevel: 0.012 }).move(DOOR, 1.76, F + 0.03); a.g.rod([DOOR - 0.86, 1.70, F + 0.17], [DOOR + 0.86, 1.70, F + 0.17], 0.022, { color: DARK, kind: 'wood', line: 'thin' });
    ['よ', 'う', 'こ', 'そ'].forEach((char, i) => {
      const cx = DOOR + (i - 1.5) * 0.385;
      hang(a.g.sheet(3, 7, (u, v) => [cx + (u - 0.5) * 0.372, 1.70 - 0.68 * (1 - v), F + 0.18 + 0.012 * Math.sin(u * 5 + i)], { color: '#2c4a86', kind: 'cloth', double: true, line: 'normal' }), 0.42);
      signs.push({ char, at: inHouse(LAST, cx, 1.36, F + 0.215), yaw: LAST.yaw * D, size: 0.33, sway: 0.42 * Math.pow(0.5, 1.3), color: [0.90, 0.91, 0.93] });
    });
    // on the sill: a bowl of mandarins and a curl of peel. This is where the oranges come from.
    a.g.lathe([[0.05, 0], [0.09, 0.02], [0.15, 0.09], [0.135, 0.09], [0.05, 0.03]], { sides: 12, color: P.azurite, line: 'thin' }).move(x - 0.52, y - 0.12, F + 0.2);
    for (const [dx, dy, dz] of [[-0.055, 0.12, 0], [0.055, 0.12, 0.01], [0, 0.13, 0.06], [0.0, 0.19, 0.01]] as const) a.g.sphere(0.052, { seg: 8, color: P.persimmon, line: 'thin' }).scale(1, 0.86, 1).move(x - 0.52 + dx, y - 0.12 + dy, F + 0.2 + dz);
    a.g.ribbon(curve([[0.12, 0.012, 0.05], [0.16, 0.05, 0], [0.24, 0.02, 0.03], [0.30, 0.045, -0.01]], 8), 0.05, { color: P.persimmon, line: 'thin' }).move(x - 0.52, y - 0.115, F + 0.2);
  }, frontSnow: (F) => {
    const { x, y, w, h } = PANE, sn = a.sn;
    cap(sn, w + 0.74, 0.19, 0.6).rotX(0.18).move(x, y + h + 0.29, F + 0.27); cap(sn, 0.9, 0.08, 0.3).move(x + 0.55, y - 0.13, F + 0.17); cap(sn, 1.96, 0.12, 0.26).move(DOOR, 1.89, F + 0.06);
    const r = rng(5); for (let i = 0; i < 9; i++) sn.cone(0.024, r.range(0.08, 0.24), { sides: 5, line: 'thin' }).rotX(Math.PI).move(x - w / 2 - 0.2 + (i / 8) * (w + 0.4), y + h + 0.20, F + 0.52);
  } });
  await ctx.breathe();
  house(a, SHOP, { seed: 5, snow: 0.5, front: (F) => {
    for (let i = 0; i < 9; i++) box(0.40, 1.5, 0.06, WOOD, { shade: 0.8, line: 'thin' }).vary(0.14).move(-1.72 + i * 0.43, 0.18, F + 0.02); // shutters
    box(4.1, 0.13, 0.2, DARK).move(0, 1.68, F + 0.05); box(4.1, 0.16, 0.3, DARK).move(0, 0.04, F + 0.1);
    box(2.9, 0.80, 0.10, '#3a2c2a', { bevel: 0.02, line: 'normal' }).move(0, 1.93, F + 0.22); box(3.06, 0.09, 0.2, WOOD).move(0, 2.72, F + 0.2);
    ['コ', 'ー', 'ヒ', 'ー'].forEach((char, i) => signs.push({ char, at: inHouse(SHOP, (i - 1.5) * 0.66, 2.33, F + 0.30), yaw: SHOP.yaw * D, size: 0.62, sway: 0, color: [0.93, 0.90, 0.82] }));
  }, frontSnow: (F) => { cap(a.sn, 3.2, 0.17, 0.34).move(0, 2.80, F + 0.2); } });
  await ctx.breathe(); ctx.add(a.g); await ctx.breathe(); ctx.add(a.sn, { material: snowMat });
  await ctx.breathe();
  const b: Ends = { g: ctx.geo(6), sn: ctx.geo(16) };
  house(b, NEAR, { seed: 9, snow: 0.66 });
  for (const [i, h] of BACK.entries()) { const y = ground(h.x, h.z) - 0.3, v0 = b.g.nv, s0 = b.sn.nv; house(b, h, { seed: 11 + i, plain: true, snow: 0.6 }); for (let v = v0; v < b.g.nv; v++) b.g.pos[v * 3 + 1] += y; for (let v = s0; v < b.sn.nv; v++) b.sn.pos[v * 3 + 1] += y; }
  await ctx.breathe(); ctx.add(b.g); ctx.add(b.sn, { material: snowMat });
  await ctx.breathe();

  // 3. Small things: barrel, milestone, fence, somebody's snowman.
  let snowHat!: Mesh;
  const c = ctx.geo(7), cs = ctx.geo(17), r = rng(12), gy = (p: V3) => ground(p[0], p[2]);
  c.group(() => {
    c.lathe([[0.36, 0], [0.42, 0.28], [0.43, 0.5], [0.38, 0.86], [0, 0.86]], { sides: 16, color: DARK, kind: 'wood' });
    for (const y of [0.12, 0.72]) c.lathe([[0.415, y], [0.452, y + 0.02], [0.452, y + 0.07], [0.41, y + 0.09]], { sides: 16, color: P.straw, line: 'thin' });
  }).move(BARREL[0], gy(BARREL) - 0.05, BARREL[2]);
  cap(cs, 0.86, 0.24, 0.86).move(BARREL[0], gy(BARREL) + 0.80, BARREL[2]);
  signs.push({ char: '水', at: [BARREL[0] + 0.02, gy(BARREL) + 0.40, BARREL[2] + 0.455], yaw: 0, size: 0.44, sway: 0, color: [0.90, 0.92, 0.95] });
  c.plate([[-0.34, 0], [0.34, 0], [0.33, 0.96], [0.25, 1.17], [0, 1.26], [-0.24, 1.16], [-0.33, 0.96]], 0.28, { color: '#4a4d52', kind: 'stone', bevel: 0.05, line: 'normal' }).jitter(0.012).rotY(-0.18).move(MILESTONE[0], gy(MILESTONE) - 0.08, MILESTONE[2]);
  cap(cs, 0.70, 0.19, 0.40).rotY(-0.18).move(MILESTONE[0], gy(MILESTONE) + 1.09, MILESTONE[2]);
  signs.push({ char: '山', at: [MILESTONE[0] - 0.03, gy(MILESTONE) + 0.62, MILESTONE[2] + 0.165], yaw: -0.18, size: 0.50, sway: 0, color: [0.93, 0.80, 0.50] });
  for (let i = 0; i < 9; i++) { const x = 6.6 + i * 0.86, z = 5.0 - i * 0.05 + r.bell() * 0.06, y = ground(x, z); c.box(0.10, 0.84, 0.10, { color: DARK, kind: 'wood', bevel: 0.01, line: 'thin' }).rotZ(r.bell() * 0.06).move(x, y - 0.1, z); cap(cs, 0.22, 0.13, 0.22, 8).move(x, y + 0.73, z); if (i < 8) c.beam([x, y + 0.42, z], [x + 0.86, ground(x + 0.86, z) + 0.42 + r.bell() * 0.03, z - 0.05], 0.04, 0.08, { color: DARK, kind: 'wood', line: 'thin' }); }
  { const [x, , z] = SNOWMAN, y = gy(SNOWMAN) - 0.06, on = (X: number, Y: number, Z: number): V3 => [x + X, y + Y, z + Z];
    cs.group(() => { cs.ico(0.36, 3).noise(0.03, 3).scale(1, 0.88, 1).at(on(0, 0.32, 0)); cs.ico(0.25, 3).noise(0.02, 4).at(on(0.02, 0.78, 0.01)); }, { kind: 'snow', color: SNOW });
    c.group(() => { for (const s of [-0.09, 0.09]) c.sphere(0.024, { seg: 6, color: '#1c1a1e' }).at(on(0.0 + s - 0.05, 0.83, 0.235)); c.sphere(0.035, { seg: 8, color: P.persimmon }).at(on(-0.055, 0.77, 0.265)); for (let i = 0; i < 4; i++) c.sphere(0.014, { seg: 5, color: '#1c1a1e' }).at(on(-0.115 + i * 0.042, 0.705 - Math.sin((i / 3) * Math.PI) * 0.018, 0.232)); }, { line: 'thin' });
    { const hg = ctx.geo(19); hg.lathe([[0.15, 0], [0.18, 0.20], [0.165, 0.20], [0.15, 0.03], [0, 0.03]], { sides: 12, color: '#c9a46c', kind: 'wood', word: 0 }).tint((_x, y) => (Math.abs(y - 0.07) < 0.03 ? '#a8402c' : undefined)).rotZ(Math.PI); snowHat = ctx.prop(hg); snowHat.position.set(...on(0.09, 1.19, 0)); snowHat.rotation.z = 0.28; }      // his hat answers when somebody bows to him: a bucket of light wood, or nobody sees it before the dark wall
    for (const s of [-1, 1]) c.tube(curve([on(s * 0.3, 0.46, 0.05), on(s * 0.48, 0.58, 0.1), on(s * 0.62, 0.72 - (s > 0 ? 0.1 : 0), 0.08)], 5), 0.013, { sides: 4, color: DARK, kind: 'wood', line: 'thin' }); }
  ctx.add(c); ctx.add(cs, { material: snowMat });
  await ctx.breathe();

  // 4. Trees: cedars like a dark wall behind the roofs, a wood of firs on the slopes.
  const whites = ctx.own(snowyMaterial(true));
  const one = (o: { h: number; seed: number }) => { const t = new Nature(ctx, { season: 'winter' }); t.cedar([0, 0, 0], o); return t.g; };
  const near = (list: readonly (readonly [number, number, number])[]) => list.map(([x, z, h], i) => ({ at: [x, ground(x, z) - 0.2, z] as const, yaw: i * 2.1 + x, scale: [h / 9, h / 9 * (1 + 0.05 * Math.sin(i * 3)), h / 9] as const, bright: 0.9 + 0.12 * Math.sin(i * 5 + x) }));
  ctx.instances(one({ h: 9, seed: 99 }), near([[-4.0, -12.5, 7.4], [-8.2, -16, 8.6], [-18, -14, 9.2], [9.4, -18.5, 9.4], [14.6, -17, 8.4]]), { material: whites });
  ctx.instances(one({ h: 9, seed: 14 }), near([[-5.8, -14.5, 9.4], [-10.8, -15, 9.0], [-14.4, -17, 8.0], [12.2, -18, 8.0], [19, -16.5, 9.9]]), { material: whites });
  await ctx.breathe();
  const t = new Nature(ctx, { season: 'winter', seed: 8 }); t.fir([0, 0, 0], { h: 5, far: true, seed: 3 });
  const wood: { at: V3; yaw: number; scale: readonly [number, number, number]; bright: number }[] = [];
  for (let i = 0; i < 2600 && wood.length < 270; i++) {
    if (i % 200 === 199) await ctx.breathe();
    const z = r.range(-19, -76), x = r.range(-1, 1) * lerp(34, 74, (-z - 19) / 57) + 4;
    if (fbm2(x * 0.055 + 9, z * 0.045, 3, 2) < 0.02) continue;
    const d = segDist(path, x, z), y = d < 6.5 - z * 0.05 ? 99 : ground(x, z); if (y > 15 || fbm2(x * 0.055 + 9, z * 0.045, 3, 2) < 0.02 + 0.26 * smoothstep(6, 15, y)) continue;
    const k = r.range(0.7, 1.15); wood.push({ at: [x, y - 0.3, z], yaw: r.range(0, 6), scale: [k * 0.8, k * r.range(1.0, 1.35), k * 0.8], bright: r.range(0.8, 1.05) });
  }
  ctx.instances(t.g, wood, { shadow: false, material: whites });
  await ctx.breathe();

  // 5. The lanterns. One instanced mesh; each burns by its own number.
  const lit = { value: new Float32Array(16).fill(1) };
  const lampMat = ctx.own(worldMaterial({ inst: true, uniforms: { uLit: lit }, head: 'uniform float uLit[16];', vert: 'if (abs(ax.z - 3.) < .5) col.a = uLit[gl_InstanceID];' }));
  const scaleOf = (i: number) => (i >= 12 ? 1 : lerp(1.05, 0.95, i / 11));
  ctx.instances(lampGeo(), spots.map((p, i) => ({ at: [p[0], p[1] - 0.05, p[2]] as const, yaw: i === 13 ? -0.3 : 0.2 * Math.sin(i * 2.3), scale: scaleOf(i) })), { material: lampMat });
  const lights: V3[] = spots.map((p, i) => [p[0], p[1] + 1.32 * scaleOf(i), p[2]]);
  lights.forEach((p, i) => ctx.light(p, { r: i === 13 ? 1.8 : i === 12 ? 2.4 : lerp(4.6, 2.6, i / 11), color: '#ffb455', word: LIGHT_CH + i }));

  // 6. The last lit window. A pane of its own, because somebody lives behind it.
  const glass = glassUniforms(), paneMat = ctx.own(glassMaterial(glass));
  const pg = ctx.geo(9); pg.box(PANE.w, PANE.h, 0.02, { color: '#ffd98c', kind: 'emissive', line: 'thin' }).rotY(LAST.yaw * D);
  ctx.prop(pg, { material: paneMat, shadow: false }).position.set(...inHouse(LAST, PANE.x, PANE.y, LAST.d / 2 + 0.07));
  const windowAt = inHouse(LAST, PANE.x, PANE.y + 0.55, LAST.d / 2 + 0.1), spill = inHouse(LAST, PANE.x, 0.6, LAST.d / 2 + 1.7);
  ctx.light(windowAt, { r: 1.9, color: '#ffab48', word: LIGHT_CH + 14 }); ctx.light(spill, { r: 1.9, color: '#ff9640', word: LIGHT_CH + 16 });
  const starAt: V3 = [lights[0][0], lights[0][1] + 0.6, lights[0][2] + 0.5]; ctx.light(starAt, { r: 6.6, color: '#ffd184', word: LIGHT_CH + 15 });
  // A light is as bright as the radius of its own channel says (metres / 2, measured from itself): that dims halo and glow on the snow together.
  const dim = (i: number, p: V3, k: number) => { const c = LIGHT_CH + i, a = ctx.reveal.a, o = c * 4; if (k <= 0.01) { ctx.reveal.set(c, 0); return; } ctx.reveal.set(c, 1); if (k >= 0.99) return; a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = 2 * k; };
  for (let i = 0; i < 17; i++) ctx.reveal.set(LIGHT_CH + i, 1);
  dim(15, starAt, 0.62);

  return {
    lights, windowAt, starAt, glass, signs, hat: snowHat,
    lamp(i, p) { lit.value[i] = p; dim(i, lights[i], p); },
    star(p) { dim(15, starAt, p * 0.62); },
    window(p, halo = p) { glass.uGlow.value = p; dim(14, windowAt, halo); dim(16, spill, p); },
  };
}
