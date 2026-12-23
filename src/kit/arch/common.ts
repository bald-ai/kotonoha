/**
 * What every building and prop hands back, and how to put it somewhere.
 *
 *   const t = torii(g, { height: 4.6, word: W.gate });      // drawn at the origin, facing +Z
 *   place(t, [6, 1.1, -4], -0.4);                           // moves mesh, blockers, lamps, faces and named points together
 *   for (const b of t.block) nav.block(b);
 *
 * With a Stage this is one line: st.put(torii, { height: 4.6 }, [6, -4], -0.4).
 */
import { Geo, type Brush, type Col, type Line, type Part, type V2, type V3 } from '../geo';
import { PAL, type Palette } from '../stage/palette';

/** A flat place for writing: middle, unit normal, unit up, size in metres. */
export interface Face { at: V3; normal: V3; up: V3; w: number; h: number }
export type Footprint = readonly V2[] | { x: number; z: number; r: number };
export interface Built {
  part: Part;
  /** What feet cannot pass. */
  block: Footprint[];
  /** Floors it brings along (bridge decks, stages): middle line and width. */
  walk: { nav: V3[]; width: number }[];
  /** Lamp centres and how far they shine. Pass to ctx.light. */
  lights: { at: V3; r: number; color?: Col }[];
  faces: Record<string, Face>;
  /** Named places: where to stand, where something hangs or sits. */
  at: Record<string, V3>;
}
export interface PropOpts { /** reveal channel, from ctx.ch('門') */ word?: number; pal?: Palette; seed?: number; /** Weight of its ink line. 'bold' for the one landmark of a picture, 'use' for what the player can use now, 'thin' for scenery. Default 'normal'. */ line?: Line }
/** What the outer group of a prop is painted with: the line weight, inherited by every piece that does not set its own. */
export const lineOf = (o: PropOpts): Brush => ({ line: o.line ?? 'normal' });

export const built = (part: Part, o: Partial<Omit<Built, 'part'>> = {}): Built => ({ part, block: [], walk: [], lights: [], faces: {}, at: {}, ...o });
export const palOf = (o: PropOpts): Palette => o.pal ?? PAL.autumn;

const turn = (p: V3, c: number, s: number): V3 => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
/** Moves a built thing to its place: turned by yaw (radians, like Part.rotY), scaled, then moved. */
export function place<T extends Built>(b: T, at: V3, yaw = 0, scale = 1): T {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (p: V3): V3 => { const q = turn([p[0] * scale, p[1] * scale, p[2] * scale], c, s); return [q[0] + at[0], q[1] + at[1], q[2] + at[2]]; };
  if (scale !== 1) b.part.scale(scale);
  b.part.rotY(yaw).move(at[0], at[1], at[2]);
  b.block = b.block.map((f) => { if ('r' in f) { const q = P([f.x, 0, f.z]); return { x: q[0], z: q[2], r: f.r * scale }; } return f.map(([x, z]) => { const q = P([x, 0, z]); return [q[0], q[2]] as const; }); });
  b.walk = b.walk.map((w) => ({ nav: w.nav.map(P), width: w.width * scale }));
  b.lights = b.lights.map((l) => ({ ...l, at: P(l.at), r: l.r * scale }));
  for (const k in b.faces) { const f = b.faces[k]; b.faces[k] = { at: P(f.at), normal: turn(f.normal, c, s), up: turn(f.up, c, s), w: f.w * scale, h: f.h * scale }; }
  for (const k in b.at) b.at[k] = P(b.at[k]);
  return b;
}
/** Rotation (x, y, z, w) for InkGlyphs so that the writing lies on a face. */
export function faceQuat(f: Face): readonly [number, number, number, number] {
  const n = f.normal, u = f.up, x: V3 = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], t = x[0] + u[1] + n[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(u[2] - n[1]) / s, (n[0] - x[2]) / s, (x[1] - u[0]) / s, s / 4]; }
  if (x[0] > u[1] && x[0] > n[2]) { const s = Math.sqrt(1 + x[0] - u[1] - n[2]) * 2; return [s / 4, (u[0] + x[1]) / s, (n[0] + x[2]) / s, (u[2] - n[1]) / s]; }
  if (u[1] > n[2]) { const s = Math.sqrt(1 + u[1] - x[0] - n[2]) * 2; return [(u[0] + x[1]) / s, s / 4, (n[1] + u[2]) / s, (n[0] - x[2]) / s]; }
  const s = Math.sqrt(1 + n[2] - x[0] - u[1]) * 2; return [(n[0] + x[2]) / s, (n[1] + u[2]) / s, s / 4, (x[1] - u[0]) / s];
}
/** Swept bar with a square section along points: curved beams, eaves, rails. up keeps it level. */
export function bar(g: Geo, pts: readonly V3[], w: number | ((t: number) => number), h: number | ((t: number) => number), o: Brush = {}): Part {
  const W = typeof w === 'number' ? () => w : w, H = typeof h === 'number' ? () => h : h, n = pts.length, s = g.begin(o), rows: V3[][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1e-6, L = Math.hypot(dx, dy, dz) || 1, sx = -dz / l, sz = dx / l, ux = (-dx * dy) / (l * L), uy = l / L, uz = (-dz * dy) / (l * L), t = i / (n - 1), hw = W(t) / 2, hh = H(t) / 2, p = pts[i];
    rows.push([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([k, m]) => [p[0] + sx * hw * k + ux * hh * m, p[1] + uy * hh * m, p[2] + sz * hw * k + uz * hh * m] as const));
  }
  for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; let pa = g.v(...rows[0][e]), pb = g.v(...rows[0][f]); for (let i = 1; i < n; i++) { const a = g.v(...rows[i][e]), b = g.v(...rows[i][f]); g.q(pa, a, b, pb); pa = a; pb = b; } }
  for (const i of [0, n - 1]) { const v = rows[i].map((p) => g.v(...p)); if (i) g.q(v[3], v[2], v[1], v[0]); else g.q(v[0], v[1], v[2], v[3]); }
  return g.end(s);
}
