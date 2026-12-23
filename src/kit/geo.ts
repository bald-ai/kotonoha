/**
 * Geo — the shared mesh builder. Everything solid in the game is made with this.
 *
 *   const g = new Geo(7);                                        // 7 = seed, same seed = same mesh
 *   g.paint({ color: '#6b4a36', kind: 'wood', word: W.tree });   // brush for everything that follows
 *   g.cyl(0.25, 0.12, 2.6, { sides: 8 }).bend(0.35).jitter(0.03).move(3, 0, -2);
 *   g.ico(1.1, 2, { color: '#c2452d', kind: 'foliage', sway: 0.7 }).noise(0.2, 1.4).move(3.6, 2.9, -2);
 *   const geometry = g.bake();                                   // one BufferGeometry, one draw call
 *
 * RULES OF THUMB
 *  - Units are metres. +Y is up. The player is about 1 unit tall.
 *  - box / cyl / cone / prism / lathe / extrude stand ON the ground: their base centre is the origin.
 *    sphere / ico / plate are centred on the origin.
 *  - Every primitive returns a Part. Shape it first (taper, bend, twist, jitter), then place it (rotY, move).
 *    `g.group(() => { ... })` returns one Part for everything made inside, so whole assemblies move together.
 *  - You never write normals: they are derived from the faces when baking. Faces that share vertices are smooth,
 *    faces that don't are hard. Force it with { flat: true } or part.flat() / part.smooth(creaseDegrees).
 *  - Each primitive gets its own object id, which is what draws an ink line around it. Parts made inside g.group() get a fainter
 *    line between each other and a full one around the group. g.group(fn, { oneId: true }) melts them into one outline
 *    (the clumps of one tree crown). `line: 'bold'` for heroes, 'thin' for scenery, 'use' for what the player can use.
 *
 * VERTEX FORMAT (the whole game uses it)
 *   position f32x3 · normal f32x3 · color u8x4 normalised (rgb = display-space colour, a = baked ambient shade)
 *   aux u8x4 as plain 0..255 floats: x = word/reveal channel (0..63) + 64 * line rank (0..3), y = wind sway, z = surface kind,
 *     w = object id: 4 * block + part. Same block = parts of one thing
 *   uv f32x2: along, across. ribbon/tube: metres along, 0..1 across/around. lathe/cyl/cone: 0..1 around, 0..1 up the profile.
 *     box/extrude/plate: metres. sheet: u, v. terrain: x, z
 *   bone u8x4 (only when a joint was painted, see core/puppet.ts): x = joint, y = second joint, z = weight of the second
 */
import { Box3, BufferAttribute, BufferGeometry, ShapeUtils, Sphere, Vector2, Vector3 } from 'three';
import type { Matrix4 } from 'three';

// The browser's own Math.hypot takes fifty times as long as a square root and makes garbage on every call; two hundred places in the game use it. (Everything
// loads this file first.)
Math.hypot = (x = 0, y = 0, z = 0, w = 0): number => Math.sqrt(x * x + y * y + z * z + w * w);

export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];
/** '#b5452c', 0xb5452c or [r, g, b] in 0..1. Always the colour you want to SEE (display space). */
export type Col = string | number | readonly [number, number, number];

/** Surface kinds. The world shader gives each its own treatment. */
export const KIND = {
  matte: 0, foliage: 1, water: 2, emissive: 3, paper: 4, cloth: 5, stone: 6, wood: 7,
  snow: 8, ground: 9, metal: 10, ink: 11, skin: 12, glass: 13, sky: 14, cloud: 15,
  /** cliffs and mountains with brush texture */ rock: 16, straw: 17, roof: 18, waterfall: 19, /** patterned cloth */ pattern: 20, gold: 21, /** the letter and the fox: writing shows through */ letter: 22,
} as const;
export type Kind = keyof typeof KIND;
export const LINE = { thin: 0, normal: 1, bold: 2, use: 3 } as const;
export type Line = keyof typeof LINE;

/** Reveal channel 0: the unnamed world. Scenes open it bit by bit. */
export const CH_WORLD = 0;
/** Reveal channel 63: always in full colour (the scarf, the letter's seal, lights). */
export const CH_ALWAYS = 63;

/** What gets written into the vertices. All optional; missing fields keep the current brush. */
export interface Brush {
  color?: Col;
  /** Baked ambient shade: 1 = open to the sky (default), 0 = deep crease. */
  shade?: number;
  /** Word / reveal channel 0..63, from ctx.ch('木'). 0 = the unnamed world. */
  word?: number;
  /** How much the wind moves it, 0..1. */
  sway?: number;
  kind?: Kind;
  /** Object id 1..255 for ink outlines; 0 = never outlined against neighbours; undefined = a fresh id per primitive. */
  id?: number | undefined;
  /** Weight of its ink line: 'thin' scenery, 'normal' (default), 'bold' heroes and landmarks, 'use' = doubles while the player can use it. */
  line?: Line;
  /** Joint this belongs to, for characters (rig.id.head). See core/puppet.ts. */
  joint?: number;
}

// ---------------------------------------------------------------- random numbers and noise

export interface Rng {
  /** 0..1 */
  (): number;
  range(a: number, b: number): number;
  /** whole number a..b inclusive */
  int(a: number, b: number): number;
  pick<T>(list: readonly T[]): T;
  chance(p: number): boolean;
  /** -1 or 1 */
  sign(): number;
  /** centred bell curve, roughly -1..1 */
  bell(): number;
  /** an independent stream, so adding things in one place doesn't reshuffle another */
  fork(salt: number): Rng;
}

/** Seeded random numbers. Never use Math.random() for anything visible. */
export function rng(seed: number): Rng {
  let s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995) | 0;
  const f = (() => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => a + Math.floor((b - a + 1) * f());
  f.pick = (l) => l[Math.floor(f() * l.length)];
  f.chance = (p) => f() < p;
  f.sign = () => (f() < 0.5 ? -1 : 1);
  f.bell = () => (f() + f() + f() + f()) / 2 - 1;
  f.fork = (salt) => rng(Math.imul(seed + 101, 7919) ^ Math.imul(salt + 1, 104729));
  return f;
}

/** Hash of three integers to 0..1. */
export function hash3(x: number, y: number, z: number, seed = 0): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x1b873593) ^ Math.imul(seed | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Smooth 3D value noise, -1..1. (Written out: hash3 at the eight corners, without a function object per call. Builds ask for it a hundred thousand times.) */
export function noise3(x: number, y: number, z: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const X0 = Math.imul(xi | 0, 0x27d4eb2d), X1 = Math.imul((xi + 1) | 0, 0x27d4eb2d), S = Math.imul(seed | 0, 0x9e3779b1);
  const a = Math.imul(yi | 0, 0x165667b1) ^ S, b = Math.imul((yi + 1) | 0, 0x165667b1) ^ S, c = Math.imul(zi | 0, 0x1b873593), d = Math.imul((zi + 1) | 0, 0x1b873593);
  const l00 = edge(X0 ^ a ^ c, X1 ^ a ^ c, u), l10 = edge(X0 ^ b ^ c, X1 ^ b ^ c, u), l01 = edge(X0 ^ a ^ d, X1 ^ a ^ d, u), l11 = edge(X0 ^ b ^ d, X1 ^ b ^ d, u);
  const l0 = l00 + (l10 - l00) * v, l1 = l01 + (l11 - l01) * v;
  return (l0 + (l1 - l0) * w) * 2 - 1;
}
/** The end of hash3 for two neighbours, and the way from one to the other. */
function edge(p: number, q: number, t: number): number {
  p = Math.imul(p ^ (p >>> 15), 0x85ebca6b); p = Math.imul(p ^ (p >>> 13), 0xc2b2ae35); q = Math.imul(q ^ (q >>> 15), 0x85ebca6b); q = Math.imul(q ^ (q >>> 13), 0xc2b2ae35);
  const a = ((p ^ (p >>> 16)) >>> 0) / 4294967296, b = ((q ^ (q >>> 16)) >>> 0) / 4294967296; return a + (b - a) * t;
}
/** Smooth 2D noise, -1..1. */
export const noise2 = (x: number, y: number, seed = 0): number => noise3(x, y, 0.5, seed);
/** Layered 2D noise, about -1..1. */
export function fbm2(x: number, y: number, octaves = 4, seed = 0): number {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < octaves; i++) { s += a * noise2(x * f, y * f, seed + i * 17); a *= 0.5; f *= 2.03; }
  return s;
}

// ---------------------------------------------------------------- small helpers

export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Length of (x, y) or (x, y, z). Math.hypot gives the same number, takes 50 times as long and makes garbage on every call. */
export const len2 = (x: number, y: number): number => Math.sqrt(x * x + y * y);
export const len3 = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);
export const smoothstep = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export const deg = (d: number): number => (d * Math.PI) / 180;

const colCache = new Map<string, readonly [number, number, number]>();
/** Any colour form to [r, g, b] in 0..1 (display space). */
export function rgb(c: Col): readonly [number, number, number] {
  if (typeof c === 'number') return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  if (typeof c !== 'string') return c;
  let v = colCache.get(c);
  if (!v) {
    let h = c.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    if (h.length !== 6 || Number.isNaN(n)) throw new Error(`Bad colour "${c}": use '#rrggbb'`);
    v = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    colCache.set(c, v);
  }
  return v;
}
/** Mix two colours. */
export function mix(a: Col, b: Col, t: number): [number, number, number] {
  const p = rgb(a), q = rgb(b);
  return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
}
const b255 = (x: number) => (x <= 0 ? 0 : x >= 1 ? 255 : Math.round(x * 255));

/** Points on a circle/ellipse in the XZ plane, for extrude() and paths. */
export function circle(r: number, n = 16, rz = r): V2[] {
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * r, Math.sin(a) * rz] as const; });
}
/** A rectangle outline w × d centred on the origin, optionally with rounded corners. */
export function rect(w: number, d: number, round = 0, steps = 4): V2[] {
  const x = w / 2, z = d / 2;
  if (round <= 0) return [[-x, -z], [x, -z], [x, z], [-x, z]];
  const o: V2[] = [];
  const cs: [number, number, number][] = [[x - round, -z + round, -Math.PI / 2], [x - round, z - round, 0], [-x + round, z - round, Math.PI / 2], [-x + round, -z + round, Math.PI]];
  for (const [cx, cz, a0] of cs) for (let i = 0; i <= steps; i++) { const a = a0 + (i / steps) * (Math.PI / 2); o.push([cx + Math.cos(a) * round, cz + Math.sin(a) * round]); }
  return o;
}
const spline = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Smooth curve through points (Catmull-Rom). Returns n+1 points (n points when closed). */
export function curve(pts: readonly V3[], n = 16, closed = false): V3[] {
  const m = pts.length, out: V3[] = [];
  const at = (i: number) => (closed ? pts[((i % m) + m) % m] : pts[clamp(i, 0, m - 1)]);
  const spans = closed ? m : m - 1, count = closed ? n : n + 1;
  for (let k = 0; k < count; k++) {
    const u = (k / n) * spans, i = Math.min(Math.floor(u), spans - 1), t = u - i;
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    out.push([spline(a[0], b[0], c[0], d[0], t), spline(a[1], b[1], c[1], d[1], t), spline(a[2], b[2], c[2], d[2], t)]);
  }
  return out;
}
/** Evenly scattered points (dart throwing) inside a polygon; use it for grass, stones, trees. Deterministic. */
export function scatter(poly: readonly V2[], count: number, minDist: number, r: Rng, reject?: (x: number, z: number) => boolean): V2[] {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const cell = Math.max(minDist, 1e-3), W = Math.max(1, Math.ceil((x1 - x0) / cell)), grid = new Map<number, V2[]>(), out: V2[] = [], d2 = minDist * minDist;
  for (let tries = 0; tries < count * 24 && out.length < count; tries++) {
    const x = r.range(x0, x1), z = r.range(z0, z1);
    if (!inPoly(poly, x, z) || (reject && reject(x, z))) continue;
    const gx = Math.floor((x - x0) / cell), gz = Math.floor((z - z0) / cell);
    let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) {
      const l = grid.get((gz + b) * (W + 3) + gx + a);
      if (l) for (const p of l) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < d2) { ok = false; break; }
    }
    if (!ok) continue;
    const p: V2 = [x, z], k = gz * (W + 3) + gx, l = grid.get(k);
    if (l) l.push(p); else grid.set(k, [p]);
    out.push(p);
  }
  return out;
}
/** Is the point inside the polygon? */
export function inPoly(poly: readonly V2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

// ---------------------------------------------------------------- options

export interface BoxOpts extends Brush { /** chamfer width */ bevel?: number; smooth?: boolean }
export interface CylOpts extends Brush { sides?: number; flat?: boolean; /** close the ends (default true) */ caps?: boolean; bevel?: number; /** extra loops along the height, for bending */ rings?: number }
export interface LatheOpts extends Brush { sides?: number; flat?: boolean; /** profile corners sharper than this stay hard, degrees (default 40) */ crease?: number }
export interface ExtrudeOpts extends Brush { bevel?: number; holes?: readonly (readonly V2[])[]; /** outline corners softer than this are shaded smooth, degrees (default 40) */ crease?: number; /** leave out the bottom face */ noBase?: boolean }
export interface TubeOpts extends Brush { sides?: number; flat?: boolean; caps?: boolean; closed?: boolean }
export interface RibbonOpts extends Brush { /** which way the flat side faces (default up) */ up?: V3; /** give it a back side too (default true) */ double?: boolean; closed?: boolean }
export interface FaceOpts extends Brush { /** visible from both sides */ double?: boolean }
export interface TerrainOpts extends Brush { /** side walls go down to this height */ skirt?: number; flat?: boolean; /** return false to leave a cell out */ keep?: (x: number, z: number) => boolean; /** colour per point */ tint?: (x: number, z: number, y: number) => Col }
export interface BakeOpts { /** skip bounding volumes */ noBounds?: boolean }
export type Axis = 'x' | 'y' | 'z';
const AX = { x: 0, y: 1, z: 2 } as const;

// ---------------------------------------------------------------- Part

/** A run of vertices you just made. Methods change it in place and return it, so they chain. */
export class Part {
  constructor(readonly g: Geo, public v0: number, public v1: number, public i0: number, public i1: number) {}

  // --- placing

  move(x: number, y: number, z: number): this {
    const p = this.g.pos;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z; }
    return this;
  }
  /** Same as move, for points you already have as [x, y, z]. */
  at(p: V3): this { return this.move(p[0], p[1], p[2]); }
  rotX(a: number): this { return this.rot2(1, 2, a); }
  /** Turn around the vertical axis. Positive = counter-clockwise seen from above. */
  rotY(a: number): this { return this.rot2(2, 0, a); }
  rotZ(a: number): this { return this.rot2(0, 1, a); }
  private rot2(u: number, v: number, a: number): this {
    const p = this.g.pos, c = Math.cos(a), s = Math.sin(a);
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) { const x = p[i + u], y = p[i + v]; p[i + u] = x * c - y * s; p[i + v] = x * s + y * c; }
    return this;
  }
  /** Scale about the origin (so scale before you move). */
  scale(x: number, y = x, z = x): this {
    const p = this.g.pos;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) { p[i] *= x; p[i + 1] *= y; p[i + 2] *= z; }
    if (x * y * z < 0) this.flip();
    return this;
  }
  /** Mirror across the plane through the origin perpendicular to the axis. */
  mirror(axis: Axis): this { return this.scale(axis === 'x' ? -1 : 1, axis === 'y' ? -1 : 1, axis === 'z' ? -1 : 1); }
  matrix(m: Matrix4): this {
    const p = this.g.pos, e = m.elements;
    for (let i = this.v0 * 3, n = this.v1 * 3; i < n; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    if (m.determinant() < 0) this.flip();
    return this;
  }
  /** Point the part's +Y axis from a towards b, with its origin at a. `roll` spins it around that axis. */
  along(a: V3, b: V3, roll = 0): this {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const l = len3(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    if (roll) this.rotY(roll);
    // Basis: Y -> d, and X kept as level as possible.
    let xx: number, xy: number, xz: number;
    if (Math.abs(dy) > 0.9995) { xx = 1; xy = 0; xz = 0; } else { const h = len2(dx, dz); xx = dz / h; xy = 0; xz = -dx / h; }
    const zx = xy * dz - xz * dy, zy = xz * dx - xx * dz, zz = xx * dy - xy * dx;
    const p = this.g.pos;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      p[i] = a[0] + xx * x + dx * y + zx * z; p[i + 1] = a[1] + xy * x + dy * y + zy * z; p[i + 2] = a[2] + xz * x + dz * y + zz * z;
    }
    return this;
  }
  /** Put the centre of the part's bounds at the origin (on the chosen axes). */
  center(axes = 'xyz'): this {
    const b = this.bounds();
    return this.move(axes.includes('x') ? -(b.min[0] + b.max[0]) / 2 : 0, axes.includes('y') ? -(b.min[1] + b.max[1]) / 2 : 0, axes.includes('z') ? -(b.min[2] + b.max[2]) / 2 : 0);
  }

  // --- shaping (do this before placing)

  /** Scale the cross-section along the height: 1 at the bottom to `top` at the top, or any curve t => scale. */
  taper(top: number | ((t: number) => number), axis: Axis = 'y'): this {
    const f = typeof top === 'number' ? (t: number) => 1 + (top - 1) * t : top;
    return this.along01(axis, (p, i, a, b, t) => { const s = f(t); p[i + a] *= s; p[i + b] *= s; });
  }
  /** Curl the part over: the bottom stays put, the top ends up leaning `angle` radians towards `dir` (0 = +X, PI/2 = +Z). Needs rings or cuts(). */
  bend(angle: number, dir = 0): this {
    if (Math.abs(angle) < 1e-5) return this;
    const b = this.bounds(), y0 = b.min[1], L = b.max[1] - y0;
    if (L < 1e-6) return this;
    const R = L / angle, c = Math.cos(dir), s = Math.sin(dir), p = this.g.pos;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) {
      const x = p[i], z = p[i + 2], u = x * c + z * s, w = -x * s + z * c, a = ((p[i + 1] - y0) / L) * angle;
      const nu = R * (1 - Math.cos(a)) + u * Math.cos(a);
      p[i + 1] = y0 + R * Math.sin(a) - u * Math.sin(a);
      p[i] = nu * c - w * s; p[i + 2] = nu * s + w * c;
    }
    return this;
  }
  /** Twist around the vertical axis by `angle` radians from bottom to top. */
  twist(angle: number): this {
    return this.along01('y', (p, i, a, b, t) => { const c = Math.cos(angle * t), s = Math.sin(angle * t), x = p[i + a], y = p[i + b]; p[i + a] = x * c - y * s; p[i + b] = x * s + y * c; });
  }
  private along01(axis: Axis, f: (p: Float32Array, i: number, a: number, b: number, t: number) => void): this {
    const b = this.bounds(), k = AX[axis], a = (k + 1) % 3, c = (k + 2) % 3, lo = b.min[k], L = b.max[k] - lo || 1, p = this.g.pos;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) f(p, i, a, c, (p[i + k] - lo) / L);
    return this;
  }
  /** Hand-made wobble: every corner moves randomly by up to `amount`. Corners that touch stay together, so no cracks. */
  jitter(amount: number, salt = 0): this {
    const p = this.g.pos, s = this.g.seed + salt * 31, q = 512;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) {
      const x = Math.round(p[i] * q), y = Math.round(p[i + 1] * q), z = Math.round(p[i + 2] * q);
      p[i] += (hash3(x, y, z, s) * 2 - 1) * amount; p[i + 1] += (hash3(x, y, z, s + 1) * 2 - 1) * amount; p[i + 2] += (hash3(x, y, z, s + 2) * 2 - 1) * amount;
    }
    return this;
  }
  /** Smooth lumpy deformation (rocks, tree crowns, clouds). freq = lumps per metre. */
  noise(amount: number, freq = 1, salt = 0): this {
    const p = this.g.pos, s = this.g.seed + salt * 31 + 7;
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) {
      const x = p[i] * freq, y = p[i + 1] * freq, z = p[i + 2] * freq;
      p[i] += noise3(x, y, z, s) * amount; p[i + 1] += noise3(x, y, z, s + 1) * amount; p[i + 2] += noise3(x, y, z, s + 2) * amount;
    }
    return this;
  }
  /** Move every vertex yourself: change p in place. */
  warp(fn: (p: [number, number, number]) => void): this {
    const p = this.g.pos, q: [number, number, number] = [0, 0, 0];
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) { q[0] = p[i]; q[1] = p[i + 1]; q[2] = p[i + 2]; fn(q); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; }
    return this;
  }

  // --- painting

  /** Repaint the whole part. */
  paint(b: Brush): this {
    const { col, aux } = this.g, c = b.color === undefined ? null : rgb(b.color);
    for (let i = this.v0 * 4, e = this.v1 * 4; i < e; i += 4) {
      if (c) { col[i] = b255(c[0]); col[i + 1] = b255(c[1]); col[i + 2] = b255(c[2]); }
      if (b.shade !== undefined) col[i + 3] = b255(b.shade);
      if (b.word !== undefined) aux[i] = (aux[i] & 192) | b.word;
      if (b.line !== undefined) aux[i] = (aux[i] & 63) | (LINE[b.line] << 6);
      if (b.sway !== undefined) aux[i + 1] = b255(b.sway);
      if (b.kind !== undefined) aux[i + 2] = KIND[b.kind];
      if (b.id !== undefined) aux[i + 3] = b.id;
      if (b.joint !== undefined) { const j = this.g.bon; j[i] = j[i + 1] = b.joint; j[i + 2] = 0; this.g.boned = true; }
    }
    return this;
  }
  /** Characters: blend from joint a (low end) to joint b (high end) along an axis, for elbows, necks, skirts, tails. */
  skin(a: number, b: number, axis: Axis = 'y', at0 = 0, at1 = 1): this {
    const j = this.g.bon; this.g.boned = true;
    return this.each01(axis, (v, t) => { const i = v * 4; j[i] = a; j[i + 1] = b; j[i + 2] = b255(smoothstep(at0, at1, t)); });
  }
  /** Colour ramp from the low end to the high end of an axis. `at0`/`at1` squeeze the ramp into part of the length. */
  gradient(low: Col, high: Col, axis: Axis = 'y', at0 = 0, at1 = 1): this {
    const a = rgb(low), b = rgb(high), { col } = this.g;
    return this.each01(axis, (v, t) => { const k = smoothstep(at0, at1, t), i = v * 4; for (let j = 0; j < 3; j++) col[i + j] = b255(lerp(a[j], b[j], k)); });
  }
  /** Baked ambient shade ramp, e.g. shade(0.4, 1) = darker at the foot. */
  shade(low: number, high: number, axis: Axis = 'y'): this {
    const { col } = this.g;
    return this.each01(axis, (v, t) => { col[v * 4 + 3] = b255(lerp(low, high, t)); });
  }
  /** Wind sway ramp: 0 at the foot, `top` at the tip. */
  swayUp(top = 1, power = 1.5): this {
    const { aux } = this.g;
    return this.each01('y', (v, t) => { aux[v * 4 + 1] = b255(top * Math.pow(t, power)); });
  }
  /** Shift the brightness of the whole part a little (random but deterministic), so repeats don't look stamped. */
  vary(amount = 0.08): this {
    const k = 1 + (hash3(this.v0, this.v1, 5, this.g.seed) * 2 - 1) * amount, { col } = this.g;
    for (let i = this.v0 * 4, e = this.v1 * 4; i < e; i += 4) for (let j = 0; j < 3; j++) col[i + j] = Math.min(255, Math.round(col[i + j] * k));
    return this;
  }
  /** Colour by position. Return nothing to keep the colour. */
  tint(fn: (x: number, y: number, z: number) => Col | void): this {
    const { pos, col } = this.g;
    for (let v = this.v0; v < this.v1; v++) {
      const c = fn(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      if (c !== undefined) { const q = rgb(c); col[v * 4] = b255(q[0]); col[v * 4 + 1] = b255(q[1]); col[v * 4 + 2] = b255(q[2]); }
    }
    return this;
  }
  private each01(axis: Axis, f: (v: number, t: number) => void): this {
    const b = this.bounds(), k = AX[axis], lo = b.min[k], L = b.max[k] - lo || 1, p = this.g.pos;
    for (let v = this.v0; v < this.v1; v++) f(v, (p[v * 3 + k] - lo) / L);
    return this;
  }

  // --- topology (only on the part you made last)

  /** Hard facets everywhere. */
  flat(): this {
    this.mustBeLast('flat');
    const g = this.g, i0 = this.i0, n = this.i1 - i0, base = this.v0, m = this.v1 - base;
    g.reserve(Math.max(0, n - m), 0);
    const src = g.idx.slice(i0, this.i1), { pos, uvs, grp, idx } = g, p = pos.slice(base * 3, this.v1 * 3), t = uvs.slice(base * 2, this.v1 * 2);
    // Four bytes of paint are moved as one number.
    const col = words(g.col), aux = words(g.aux), bon = words(g.bon), c = col.slice(base, this.v1), a = aux.slice(base, this.v1), j = bon.slice(base, this.v1);
    for (let i = 0; i < n; i++) {
      const s = src[i] - base, d = base + i, q = s * 3, r = d * 3;
      pos[r] = p[q]; pos[r + 1] = p[q + 1]; pos[r + 2] = p[q + 2]; uvs[d * 2] = t[s * 2]; uvs[d * 2 + 1] = t[s * 2 + 1];
      col[d] = c[s]; aux[d] = a[s]; bon[d] = j[s]; grp[d] = d; idx[i0 + i] = d;
    }
    g.nv = this.v1 = base + n;
    return this;
  }
  /** Smooth shading across every edge flatter than `crease` degrees; sharper edges stay hard. Works on any mesh. */
  smooth(crease = 40): this {
    this.flat();
    const g = this.g, base = this.v0, n = this.v1 - base, p = g.pos, tris = n / 3;
    const w = weld(p, base, n), cosC = Math.cos(deg(crease));
    const fn = new Float32Array(tris * 3);
    for (let t = 0; t < tris; t++) {
      const a = (base + t * 3) * 3, ux = p[a + 3] - p[a], uy = p[a + 4] - p[a + 1], uz = p[a + 5] - p[a + 2], vx = p[a + 6] - p[a], vy = p[a + 7] - p[a + 1], vz = p[a + 8] - p[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = len3(x, y, z) || 1;
      fn[t * 3] = x / l; fn[t * 3 + 1] = y / l; fn[t * 3 + 2] = z / l;
    }
    // Corners are joined when their faces share an edge that is flatter than the crease angle.
    const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
    const find = (i: number) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    // Table of edges: which corner had this edge first?
    const size = 1 << Math.ceil(Math.log2(Math.max(16, n * 2))), first = new Int32Array(size).fill(-1);
    for (let t = 0; t < tris; t++) for (let e = 0; e < 3; e++) {
      const c0 = t * 3 + e, c1 = t * 3 + ((e + 1) % 3), a = w[c0], b = w[c1], lo = a < b ? a : b, hi = a < b ? b : a;
      let h = scram(lo, hi) & (size - 1), o = first[h];
      while (o >= 0) { const f = w[o], k = w[o - (o % 3) + (((o % 3) + 1) % 3)]; if ((f < k ? f : k) === lo && (f < k ? k : f) === hi) break; h = (h + 1) & (size - 1); o = first[h]; }
      if (o < 0) { first[h] = c0; continue; }
      const u = (o / 3) | 0;
      if (fn[t * 3] * fn[u * 3] + fn[t * 3 + 1] * fn[u * 3 + 1] + fn[t * 3 + 2] * fn[u * 3 + 2] < cosC) continue;
      const o1 = u * 3 + (((o % 3) + 1) % 3);
      const same = w[o] === a;
      par[find(same ? o : o1)] = find(c0); par[find(same ? o1 : o)] = find(c1);
    }
    for (let i = 0; i < n; i++) g.grp[base + i] = base + find(i);
    this.compact();
    return this;
  }
  /** Merge vertices that are identical in position, paint and smoothing group. */
  private compact(): void {
    const g = this.g, base = this.v0, n = this.v1 - base, to = new Int32Array(n), { pos, uvs, grp, idx } = g, col = words(g.col), aux = words(g.aux), bon = words(g.bon);
    const size = 1 << Math.ceil(Math.log2(Math.max(16, n * 2))), table = new Int32Array(size).fill(-1), lead = new Int32Array(n).fill(-1);
    const U = new Int32Array(n), V = new Int32Array(n), G = new Int32Array(n); // of the kept ones: rounded uv, old group
    let k = 0;
    for (let i = 0; i < n; i++) {
      const v = base + i, group = grp[v] - base, c = col[v], a = aux[v], b = bon[v], u = Math.round(uvs[v * 2] * 512), w = Math.round(uvs[v * 2 + 1] * 512);
      let h = scram(scram(group, c), scram(a ^ b, u * 31 + w)) & (size - 1), t = table[h];
      while (t >= 0 && !(G[t] === group && col[base + t] === c && aux[base + t] === a && bon[base + t] === b && U[t] === u && V[t] === w)) { h = (h + 1) & (size - 1); t = table[h]; }
      if (t < 0) {
        t = k++; table[h] = t; U[t] = u; V[t] = w; G[t] = group;
        const d = base + t;
        if (d !== v) { pos[d * 3] = pos[v * 3]; pos[d * 3 + 1] = pos[v * 3 + 1]; pos[d * 3 + 2] = pos[v * 3 + 2]; uvs[d * 2] = uvs[v * 2]; uvs[d * 2 + 1] = uvs[v * 2 + 1]; col[d] = c; aux[d] = a; bon[d] = b; }
        if (lead[group] < 0) lead[group] = d;
        grp[d] = lead[group];
      }
      to[i] = base + t;
    }
    for (let i = this.i0; i < this.i1; i++) idx[i] = to[idx[i] - base];
    g.nv = this.v1 = base + k;
  }
  /** Slice the part into n equal slabs along an axis, so that it can bend or twist smoothly. Shape is unchanged. */
  cuts(n: number, axis: Axis = 'y'): this {
    this.mustBeLast('cuts');
    const g = this.g, k = AX[axis], b = this.bounds(), lo = b.min[k], L = b.max[k] - lo;
    if (L < 1e-6) return this;
    for (let s = 1; s < n; s++) {
      const h = lo + (L * s) / n, src = g.idx.slice(this.i0, this.i1), made = new Map<number, number>();
      g.ni = this.i0;
      const side = (v: number) => { const d = g.pos[v * 3 + k] - h; return Math.abs(d) < 1e-5 ? 0 : d; };
      const mid = (a: number, b2: number) => {
        const key = Math.min(a, b2) * 4194304 + Math.max(a, b2);
        let m = made.get(key);
        if (m === undefined) {
          const t = (h - g.pos[a * 3 + k]) / (g.pos[b2 * 3 + k] - g.pos[a * 3 + k]);
          g.reserve(1, 0); m = g.nv++;
          for (let j = 0; j < 3; j++) g.pos[m * 3 + j] = lerp(g.pos[a * 3 + j], g.pos[b2 * 3 + j], t);
          for (let j = 0; j < 2; j++) g.uvs[m * 2 + j] = lerp(g.uvs[a * 2 + j], g.uvs[b2 * 2 + j], t);
          for (let j = 0; j < 4; j++) { g.col[m * 4 + j] = Math.round(lerp(g.col[a * 4 + j], g.col[b2 * 4 + j], t)); g.aux[m * 4 + j] = j === 1 ? Math.round(lerp(g.aux[a * 4 + j], g.aux[b2 * 4 + j], t)) : g.aux[a * 4 + j]; g.bon[m * 4 + j] = j === 2 ? Math.round(lerp(g.bon[a * 4 + j], g.bon[b2 * 4 + j], t)) : g.bon[a * 4 + j]; }
          g.grp[m] = m; made.set(key, m);
        }
        return m;
      };
      for (let i = 0; i < src.length; i += 3) {
        const v = [src[i], src[i + 1], src[i + 2]], d = v.map(side), up = d.filter((x) => x > 0).length, dn = d.filter((x) => x < 0).length;
        if (!up || !dn) { g.t(v[0], v[1], v[2]); continue; }
        const zero = d.findIndex((x) => x === 0);
        if (zero >= 0) { const a = v[zero], b1 = v[(zero + 1) % 3], c = v[(zero + 2) % 3], m = mid(b1, c); g.t(a, b1, m); g.t(a, m, c); continue; }
        const lone = d.findIndex((x) => (up === 1 ? x > 0 : x < 0)), a = v[lone], b1 = v[(lone + 1) % 3], c = v[(lone + 2) % 3], m1 = mid(a, b1), m2 = mid(a, c);
        g.t(a, m1, m2); g.q(m1, b1, c, m2);
      }
      this.i1 = g.ni; this.v1 = g.nv;
    }
    return this;
  }
  private mustBeLast(what: string): void {
    if (this.v1 !== this.g.nv || this.i1 !== this.g.ni) throw new Error(`Geo: call .${what}() right after making the part, before adding anything else`);
  }

  // --- the rest

  /** Turn the part inside out. */
  flip(): this {
    const x = this.g.idx;
    for (let i = this.i0; i < this.i1; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; }
    return this;
  }
  /** Duplicate this part; returns the new one. `g.rod(..).copy().mirror('x')` makes the matching pair. */
  copy(): Part {
    const g = this.g, n = this.v1 - this.v0, m = this.i1 - this.i0, v = g.nv, i0 = g.ni;
    g.reserve(n, m);
    g.pos.copyWithin(v * 3, this.v0 * 3, this.v1 * 3); g.col.copyWithin(v * 4, this.v0 * 4, this.v1 * 4); g.aux.copyWithin(v * 4, this.v0 * 4, this.v1 * 4); g.bon.copyWithin(v * 4, this.v0 * 4, this.v1 * 4); g.uvs.copyWithin(v * 2, this.v0 * 2, this.v1 * 2);
    for (let i = 0; i < n; i++) g.grp[v + i] = g.grp[this.v0 + i] - this.v0 + v;
    for (let i = 0; i < m; i++) g.idx[i0 + i] = g.idx[this.i0 + i] - this.v0 + v;
    g.nv += n; g.ni += m;
    return new Part(g, v, g.nv, i0, g.ni);
  }
  /** Current extents. */
  bounds(): { min: [number, number, number]; max: [number, number, number] } {
    const p = this.g.pos, min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    for (let i = this.v0 * 3, e = this.v1 * 3; i < e; i += 3) for (let j = 0; j < 3; j++) { const x = p[i + j]; if (x < min[j]) min[j] = x; if (x > max[j]) max[j] = x; }
    return { min, max };
  }
}

/** Four bytes as one number, sharing the memory. */
const words = (b: Uint8Array): Uint32Array => new Uint32Array(b.buffer, b.byteOffset, b.byteLength >> 2);
/** Scramble two whole numbers into one, for tables. */
const scram = (a: number, b: number): number => { let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca77); h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae3d); return h ^ (h >>> 13); };
const ENDS = [-1, 1] as const;
/** Scratch of box(): four corners (xyz), then half width, height, half depth, bevel. */
const BOX = new Float64Array(16), CORNERS = new Int32Array(4);
/** Corner i of the face: which of the 8 corners of the box, and on which of its 3 faces (0 = x, 1 = y, 2 = z). */
function corner(i: number, sx: number, sy: number, sz: number, f: number): void {
  const p = BOX, x = p[12], h = p[13], z = p[14], b = p[15], o = i * 3;
  p[o] = sx * (f === 0 ? x : x - b); p[o + 1] = h / 2 + sy * (f === 1 ? h / 2 : h / 2 - b); p[o + 2] = sz * (f === 2 ? z : z - b);
}
const rounds = new Map<number, Float64Array>();
/** Sine and cosine at the corners of a regular polygon, the first one again at the end. Every round thing asks for them. */
function round(n: number): Float64Array {
  let t = rounds.get(n); if (!t) { t = new Float64Array(Math.floor(n + 1) * 2 + 2); for (let i = 0; i <= n; i++) { const a = ((i % n) / n) * TAU; t[i * 2] = Math.sin(a); t[i * 2 + 1] = Math.cos(a); } rounds.set(n, t); }
  return t;
}

/** Index of the first vertex at (nearly) the same position, for each of n vertices starting at v0. */
function weld(p: Float32Array, v0: number, n: number, eps = 1e-4): Int32Array {
  const size = 1 << Math.ceil(Math.log2(Math.max(16, n * 2))), mask = size - 1, table = new Int32Array(size).fill(-1), rep = new Int32Array(n), q = 1 / eps, grid = new Int32Array(n * 3);
  for (let i = 0, o = v0 * 3; i < n * 3; i++, o++) grid[i] = Math.round(p[o] * q);
  for (let i = 0; i < n; i++) {
    const o = i * 3, x = grid[o], y = grid[o + 1], z = grid[o + 2];
    let h = scram(scram(x, y), z) & mask;
    for (;;) {
      const j = table[h], k = j * 3;
      if (j < 0) { table[h] = i; rep[i] = i; break; }
      if (grid[k] === x && grid[k + 1] === y && grid[k + 2] === z) { rep[i] = j; break; }
      h = (h + 1) & mask;
    }
  }
  return rep;
}

// ---------------------------------------------------------------- Geo

export class Geo {
  // Raw growing buffers. Kit code may write into them through v()/t(); everyone else uses the primitives.
  pos = new Float32Array(3 * 1024);
  col = new Uint8Array(4 * 1024);
  aux = new Uint8Array(4 * 1024);
  bon = new Uint8Array(4 * 1024);
  uvs = new Float32Array(2 * 1024);
  /** A joint was painted somewhere: bake() adds the bone attribute. */
  boned = false;
  /** Smoothing group: vertices with the same group share one normal. */
  grp = new Uint32Array(1024);
  idx = new Uint32Array(3 * 2048);
  nv = 0;
  ni = 0;
  readonly rnd: Rng;
  private brush: Brush = { color: '#c9bfa8', shade: 1, word: CH_WORLD, sway: 0, kind: 'matte', id: undefined, line: 'normal' };
  private block: number;
  /** Inside a group: the block its parts share, and how many parts it has so far. */
  private shared: { block: number; n: number } | null = null;
  private c0 = 0; private c1 = 0; private c2 = 0; private c3 = 255;
  private a0 = 0; private a1 = 0; private a2 = 0; private a3 = 0; private j0 = 0;

  constructor(readonly seed = 1) {
    this.rnd = rng(seed);
    this.block = 1 + Math.floor(hash3(seed, 11, 3) * 62);
  }

  /** Number of triangles so far. */
  get tris(): number { return this.ni / 3; }

  /** Set the brush for everything that follows (merged into the current one). */
  paint(b: Brush): this { this.brush = { ...this.brush, ...b }; return this; }

  /** A new outline id, if you want to share one between several calls (4..255; id + 1..3 are other parts of the same thing). */
  newId(): number { this.block = this.block >= 63 ? 1 : this.block + 1; return this.block * 4; }
  private autoId(): number { const s = this.shared; return s ? s.block * 4 + (s.n++ & 3) : this.newId(); }

  /**
   * Everything drawn inside fn becomes one Part. The brush you pass applies inside only.
   * Its pieces belong together: a full line around the group, fainter ones between the pieces, or none with oneId: true.
   */
  group(fn: () => void, b?: Brush & { oneId?: boolean }): Part {
    const keep = this.brush, was = this.shared, v = this.nv, i = this.ni;
    this.shared = { block: this.newId() >> 2, n: 0 };
    if (b) { const { oneId, ...rest } = b; this.brush = { ...keep, ...rest }; if (oneId) this.brush.id = this.shared.block * 4; }
    fn();
    this.brush = keep; this.shared = was;
    return new Part(this, v, this.nv, i, this.ni);
  }

  // --- low level: vertices and faces

  reserve(v: number, i: number): void {
    if ((this.nv + v) * 3 > this.pos.length) {
      const n = Math.max(this.nv + v, (this.pos.length / 3) * 2);
      const p = new Float32Array(n * 3); p.set(this.pos); this.pos = p;
      const c = new Uint8Array(n * 4); c.set(this.col); this.col = c;
      const a = new Uint8Array(n * 4); a.set(this.aux); this.aux = a;
      const j = new Uint8Array(n * 4); j.set(this.bon); this.bon = j;
      const t = new Float32Array(n * 2); t.set(this.uvs); this.uvs = t;
      const g = new Uint32Array(n); g.set(this.grp); this.grp = g;
    }
    if (this.ni + i > this.idx.length) { const x = new Uint32Array(Math.max(this.ni + i, this.idx.length * 2)); x.set(this.idx); this.idx = x; }
  }
  /** Start a custom primitive: load the brush. Follow with v()/t()/q() and finish with end(). */
  begin(o?: Brush): { v: number; i: number } {
    const b = o ? { ...this.brush, ...stripUndef(o) } : this.brush, c = rgb(b.color!);
    this.c0 = b255(c[0]); this.c1 = b255(c[1]); this.c2 = b255(c[2]); this.c3 = b255(b.shade!);
    if (b.word! < 0 || b.word! > 63) throw new Error(`Geo: word channel ${b.word} is not 0..63`);
    this.a0 = b.word! + (LINE[b.line!] << 6); this.a1 = b255(b.sway!); this.a2 = KIND[b.kind!]; this.a3 = b.id === undefined ? this.autoId() : b.id;
    this.j0 = b.joint ?? 0; if (b.joint !== undefined) this.boned = true;
    return { v: this.nv, i: this.ni };
  }
  end(s: { v: number; i: number }): Part { return new Part(this, s.v, this.nv, s.i, this.ni); }
  /** Add a vertex with the current brush; returns its index. Reuse the index to shade smoothly, add it again for a hard edge. */
  v(x: number, y: number, z: number, u = 0, w = 0): number {
    if ((this.nv + 1) * 3 > this.pos.length) this.reserve(1, 0);
    const i = this.nv++, p = i * 3, c = i * 4;
    this.uvs[i * 2] = u; this.uvs[i * 2 + 1] = w;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
    this.col[c] = this.c0; this.col[c + 1] = this.c1; this.col[c + 2] = this.c2; this.col[c + 3] = this.c3;
    this.aux[c] = this.a0; this.aux[c + 1] = this.a1; this.aux[c + 2] = this.a2; this.aux[c + 3] = this.a3;
    this.bon[c] = this.bon[c + 1] = this.j0; this.bon[c + 2] = 0;
    this.grp[i] = i;
    return i;
  }
  /** Triangle, counter-clockwise seen from the visible side. */
  t(a: number, b: number, c: number): void {
    if (this.ni + 3 > this.idx.length) this.reserve(0, 3);
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }
  /** Quad a-b-c-d, counter-clockwise seen from the visible side. */
  q(a: number, b: number, c: number, d: number): void { this.t(a, b, c); this.t(a, c, d); }

  // --- flat faces

  tri(a: V3, b: V3, c: V3, o?: FaceOpts): Part { return this.poly([a, b, c], o); }
  /** Four corners, counter-clockwise seen from the visible side. */
  quad(a: V3, b: V3, c: V3, d: V3, o?: FaceOpts): Part { return this.poly([a, b, c, d], o); }
  /** Any flat (convex or not) outline in space, counter-clockwise seen from the visible side. */
  poly(pts: readonly V3[], o?: FaceOpts): Part {
    const s = this.begin(o), n = pts.length;
    // Project onto the dominant plane to triangulate.
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    const flat: V2[] = pts.map((p) => (az >= ax && az >= ay ? [p[0] * Math.sign(nz), p[1]] : ax >= ay ? [p[1] * Math.sign(nx), p[2]] : [p[2] * Math.sign(ny), p[0]]));
    const tris = triangulate(flat);
    for (let side = 0; side < (o?.double ? 2 : 1); side++) {
      const v = this.nv;
      pts.forEach((p, i) => this.v(p[0], p[1], p[2], flat[i][0], flat[i][1]));
      for (const [a, b, c] of tris) if (side) this.t(v + a, v + c, v + b); else this.t(v + a, v + b, v + c);
    }
    return this.end(s);
  }

  // --- solids

  /** Box w × h × d standing on the ground. bevel = chamfer width (0.02..0.06 looks hand-made). */
  box(w: number, h: number, d: number, o?: BoxOpts): Part {
    const s = this.begin(o), x = w / 2, z = d / 2, b = Math.min(o?.bevel ?? 0, x * 0.98, z * 0.98, h * 0.49);
    if (b <= 0) {
      const f = (p: V3[]) => { const v = this.nv, a = dist(p[0], p[1]), b2 = dist(p[1], p[2]); p.forEach((q, i) => this.v(q[0], q[1], q[2], i === 1 || i === 2 ? a : 0, i > 1 ? b2 : 0)); this.q(v, v + 1, v + 2, v + 3); };
      f([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]]); f([[x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]]);
      f([[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]]); f([[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]]);
      f([[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]]); f([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]]);
      return this.end(s);
    }
    // 24 corners: for each of 8 box corners one vertex on each of its 3 faces. (Four corners at a time in one list of numbers: a box is made a thousand times.)
    const B = BOX; B[12] = x; B[13] = h; B[14] = z; B[15] = b; const shared = o?.smooth ? new Map<string, number>() : null;
    for (const e of ENDS) {
      corner(0, e, -1, -1, 0); corner(1, e, 1, -1, 0); corner(2, e, 1, 1, 0); corner(3, e, -1, 1, 0); this.side(4, shared);
      corner(0, -1, e, -1, 1); corner(1, 1, e, -1, 1); corner(2, 1, e, 1, 1); corner(3, -1, e, 1, 1); this.side(4, shared);
      corner(0, -1, -1, e, 2); corner(1, 1, -1, e, 2); corner(2, 1, 1, e, 2); corner(3, -1, 1, e, 2); this.side(4, shared);
      for (const f of ENDS) {
        corner(0, e, f, -1, 0); corner(1, e, f, 1, 0); corner(2, e, f, 1, 1); corner(3, e, f, -1, 1); this.side(4, shared);
        corner(0, e, -1, f, 0); corner(1, e, 1, f, 0); corner(2, e, 1, f, 2); corner(3, e, -1, f, 2); this.side(4, shared);
        corner(0, -1, e, f, 1); corner(1, 1, e, f, 1); corner(2, 1, e, f, 2); corner(3, -1, e, f, 2); this.side(4, shared);
        for (const k of ENDS) { corner(0, e, f, k, 0); corner(1, e, f, k, 1); corner(2, e, f, k, 2); this.side(3, shared); }
      }
    }
    return this.end(s);
  }
  /** One face of a box, n corners in BOX. Oriented outward: compare the face normal with the direction from the box centre. */
  private side(n: number, shared: Map<string, number> | null): void {
    const p = BOX, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    let mx = 0, my = -p[13] / 2, mz = 0; for (let i = 0; i < n; i++) { mx += p[i * 3] / n; my += p[i * 3 + 1] / n; mz += p[i * 3 + 2] / n; }
    const back = nx * mx + ny * my + nz * mz < 0, ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), kind = ay >= ax && ay >= az ? 0 : ax >= az ? 1 : 2, v = CORNERS;
    for (let i = 0; i < n; i++) {
      const k = (back ? n - 1 - i : i) * 3, qx = p[k], qy = p[k + 1], qz = p[k + 2], u = kind === 1 ? qz : qx, w = kind === 0 ? qz : qy;
      if (!shared) { v[i] = this.v(qx, qy, qz, u, w); continue; }
      const key = `${qx.toFixed(5)},${qy.toFixed(5)},${qz.toFixed(5)}`; let q = shared.get(key); if (q === undefined) shared.set(key, (q = this.v(qx, qy, qz, u, w))); v[i] = q;
    }
    if (n === 3) this.t(v[0], v[1], v[2]); else this.q(v[0], v[1], v[2], v[3]);
  }
  /** Round post: radius r0 at the bottom, r1 at the top, height h. */
  cyl(r0: number, r1: number, h: number, o: CylOpts = {}): Part {
    const b = Math.min(o.bevel ?? 0, h * 0.49, Math.max(r0, r1) * 0.9), caps = o.caps !== false, rings = o.rings ?? 1, pr: V2[] = [];
    const y0 = b, y1 = h - b, R = (y: number) => lerp(r0, r1, y / h);
    if (caps && r0 > 0) pr.push([0, 0]);
    if (b > 0 && r0 > b) pr.push([r0 - b, 0]);
    for (let i = 0; i <= rings; i++) { const y = lerp(r0 > b ? y0 : 0, r1 > b ? y1 : h, i / rings); pr.push([R(y), y]); }
    if (b > 0 && r1 > b) pr.push([r1 - b, h]);
    if (caps && r1 > 0) pr.push([0, h]);
    return this.lathe(pr, { sides: 10, crease: 30, ...o });
  }
  /** Cone with its point up. */
  cone(r: number, h: number, o: CylOpts = {}): Part { return this.cyl(r, 0, h, o); }
  /** Post with `sides` flat faces. A face, not a corner, points towards +Z. */
  prism(sides: number, r: number, h: number, o: CylOpts & { top?: number } = {}): Part {
    return this.cyl(r, o.top ?? r, h, { flat: true, ...o, sides }).rotY(sides % 2 ? 0 : Math.PI / sides);
  }
  /** Spin a profile [radius, height][] (bottom to top) around the vertical axis: bowls, bells, vases, lanterns, roofs. */
  lathe(profile: readonly V2[], o: LatheOpts = {}): Part {
    const s = this.begin(o), n = Math.max(3, o.sides ?? 16), cosC = Math.cos(deg(o.crease ?? 40)), m = profile.length;
    const T = round(n), len = [0]; for (let k = 1; k < m; k++) len.push(len[k - 1] + len2(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
    const V = (k: number) => len[k] / (len[m - 1] || 1);
    // One more vertex than sides, so uv can run 0..1; the last shares its normal with the first and no seam shows.
    const ring = (r: number, y: number, k: number) => { const v = this.nv; const w = V(k); for (let i = 0; i <= n; i++) this.v(T[i * 2] * r, y, T[i * 2 + 1] * r, i / n, w); this.grp[v + n] = v; return v; };
    let prev = -1, prevPole = false;
    for (let k = 0; k + 1 < m; k++) {
      const [ra, ya] = profile[k], [rb, yb] = profile[k + 1], dr = rb - ra, dy = yb - ya, L = len2(dr, dy);
      if (L < 1e-9) continue;
      const pa = ra < 1e-6, pb = rb < 1e-6, steep = Math.abs(dy) / L > 0.45; // steep cone tips need one vertex per side
      if (pa && pb) continue;
      let hard = true;
      if (k > 0) { const [r0, y0] = profile[k - 1], l = len2(ra - r0, ya - y0) || 1; hard = ((ra - r0) * dr + (ya - y0) * dy) / (l * L) < cosC; }
      if (o.flat) {
        for (let i = 0; i < n; i++) {
          const j = i + 1, P = (r: number, y: number, a: number, e: number) => this.v(T[a * 2] * r, y, T[a * 2 + 1] * r, a / n, V(e));
          if (pa) this.t(P(0, ya, i, k), P(rb, yb, j, k + 1), P(rb, yb, i, k + 1)); else if (pb) this.t(P(ra, ya, i, k), P(ra, ya, j, k), P(0, yb, i, k + 1)); else this.q(P(ra, ya, i, k), P(ra, ya, j, k), P(rb, yb, j, k + 1), P(rb, yb, i, k + 1));
        }
        continue;
      }
      let a = prev, aPole = prevPole;
      if (a < 0 || hard) { aPole = pa && !steep; a = pa && !steep ? this.v(0, ya, 0, 0.5, V(k)) : ring(ra, ya, k); }
      const bPole = pb && !steep, b = bPole ? this.v(0, yb, 0, 0.5, V(k + 1)) : ring(rb, yb, k + 1);
      for (let i = 0; i < n; i++) {
        const j = i + 1;
        if (pa) this.t(aPole ? a : a + i, b + j, b + i); else if (pb) this.t(a + i, a + j, bPole ? b : b + i); else this.q(a + i, a + j, b + j, b + i);
      }
      prev = b; prevPole = bPole;
    }
    return this.end(s);
  }
  /** Ball centred on the origin. seg = segments around. */
  sphere(r: number, o: Brush & { seg?: number; flat?: boolean } = {}): Part {
    const seg = o.seg ?? 12, k = Math.max(3, Math.round(seg / 2)), pr: V2[] = [];
    for (let i = 0; i <= k; i++) { const a = (i / k) * Math.PI; pr.push([i === 0 || i === k ? 0 : Math.sin(a) * r, -Math.cos(a) * r]); }
    return this.lathe(pr, { ...o, sides: seg, crease: 180 });
  }
  /** Ball made of even triangles (detail 0..5): better than sphere() for rocks, crowns and anything you deform. */
  ico(r: number, detail = 1, o: Brush & { flat?: boolean } = {}): Part {
    const s = this.begin(o), m = icosphere(detail), v = this.nv;
    this.reserve(m.p.length / 3, m.i.length);
    for (let i = 0; i < m.p.length; i += 3) this.v(m.p[i] * r, m.p[i + 1] * r, m.p[i + 2] * r);
    for (let i = 0; i < m.i.length; i += 3) this.t(v + m.i[i], v + m.i[i + 1], v + m.i[i + 2]);
    const part = this.end(s);
    return o.flat ? part.flat() : part;
  }
  /** Floor-plan outline [x, z][] pulled up to height h. */
  extrude(outline: readonly V2[], h: number, o: ExtrudeOpts = {}): Part {
    const s = this.begin(o), b = Math.min(o.bevel ?? 0, h * 0.49), cosC = Math.cos(deg(o.crease ?? 40));
    // Outer outline counter-clockwise seen from above is clockwise in (x, z); normalise it.
    const orient = (p: readonly V2[], want: number) => (Math.sign(area2(p)) === want ? [...p] : [...p].reverse());
    const outer = orient(dedupe(outline), -1), holes = (o.holes ?? []).map((q) => orient(dedupe(q), 1)), rings = [outer, ...holes];
    const wall = (p: readonly V2[], q: readonly V2[], ya: number, yb: number) => {
      const n = p.length, L: number[] = [], R: number[] = [], La: number[] = [], Ra: number[] = []; let run = 0;
      for (let i = 0; i < n; i++) {
        const a = p[(i + n - 1) % n], c = p[i], d = p[(i + 1) % n], ux = c[0] - a[0], uz = c[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1];
        const hard = (ux * vx + uz * vz) / ((len2(ux, uz) || 1) * (len2(vx, vz) || 1)) < cosC;
        run += len2(ux, uz);
        L[i] = this.v(c[0], ya, c[1], run, ya); La[i] = this.v(q[i][0], yb, q[i][1], run, yb);
        // the first corner is also where the outline closes: it needs its own start value
        if (hard || i === 0) { const u0 = i === 0 ? len2(ux, uz) : run; R[i] = this.v(c[0], ya, c[1], u0, ya); Ra[i] = this.v(q[i][0], yb, q[i][1], u0, yb); if (!hard) { this.grp[R[i]] = L[i]; this.grp[Ra[i]] = La[i]; } } else { R[i] = L[i]; Ra[i] = La[i]; }
      }
      this.uvs[L[0] * 2] = this.uvs[La[0] * 2] = run + this.uvs[R[0] * 2];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.q(R[i], L[j], La[j], Ra[i]); }
    };
    const inset = rings.map((r) => (b > 0 ? offset(r, b) : r));
    rings.forEach((r, i) => { if (b > 0) { wall(inset[i], r, 0, b); wall(r, r, b, h - b); wall(r, inset[i], h - b, h); } else wall(r, r, 0, h); });
    const all = inset.flat(), tris = triangulateHoles(inset[0], inset.slice(1));
    for (const top of o.noBase ? [true] : [true, false]) {
      const v = this.nv, y = top ? h : 0;
      for (const p of all) this.v(p[0], y, p[1], p[0], p[1]);
      for (const [a, c, d] of tris) if (top) this.t(v + a, v + c, v + d); else this.t(v + a, v + d, v + c);
    }
    return this.end(s);
  }
  /** Upright silhouette [x, y][] with thickness d, centred on z = 0: signs, gables, waves, clouds, cut-outs. */
  plate(outline: readonly V2[], d: number, o: ExtrudeOpts = {}): Part {
    const fl = (q: readonly V2[]) => q.map((p) => [p[0], -p[1]] as const);
    return this.extrude(fl(outline), d, { ...o, ...(o.holes ? { holes: o.holes.map(fl) } : {}) }).rotX(Math.PI / 2).move(0, 0, -d / 2);
  }
  /** Pipe along points. r may be a number or (t 0..1) => radius. Use curve() for smooth paths. */
  tube(path: readonly V3[], r: number | ((t: number) => number), o: TubeOpts = {}): Part {
    const s = this.begin(o), n = Math.max(3, o.sides ?? 6), m = path.length, closed = !!o.closed, R = typeof r === 'number' ? () => r : r;
    const F = frames(path, closed), T = round(n), rings: number[] = []; let run = 0;
    for (let k = 0; k < m; k++) {
      const rad = R(m > 1 ? k / (closed ? m : m - 1) : 0), f = F[k], p = path[k], v0 = this.nv;
      if (k) run += dist(p, path[k - 1]);
      rings.push(v0);
      for (let i = 0; i <= n; i++) { const x = T[i * 2 + 1] * rad, y = T[i * 2] * rad; this.v(p[0] + f.n[0] * x + f.b[0] * y, p[1] + f.n[1] * x + f.b[1] * y, p[2] + f.n[2] * x + f.b[2] * y, run, i / n); }
      this.grp[v0 + n] = v0;
    }
    for (let k = 0; k + 1 < m + (closed ? 1 : 0); k++) { const a = rings[k], b = rings[(k + 1) % m]; for (let i = 0; i < n; i++) this.q(a + i, a + i + 1, b + i + 1, b + i); }
    if (!closed && o.caps !== false) for (const e of [0, m - 1]) {
      const src = rings[e], v = this.nv;
      for (let i = 0; i < n; i++) this.v(this.pos[(src + i) * 3], this.pos[(src + i) * 3 + 1], this.pos[(src + i) * 3 + 2]);
      for (let i = 1; i + 1 < n; i++) if (e) this.t(v, v + i, v + i + 1); else this.t(v, v + i + 1, v + i);
    }
    const part = this.end(s);
    return o.flat ? part.flat() : part;
  }
  /** Flat strip along points: paths, cloth bands, brush strokes, ropes seen from far. w may be (t 0..1) => width. */
  ribbon(path: readonly V3[], w: number | ((t: number) => number), o: RibbonOpts = {}): Part {
    const s = this.begin(o), m = path.length, up = o.up ?? [0, 1, 0], W = typeof w === 'number' ? () => w : w, closed = !!o.closed;
    for (let side = 0; side < (o.double === false ? 1 : 2); side++) {
      const v = this.nv; let run = 0;
      for (let k = 0; k < m; k++) {
        if (k) run += dist(path[k], path[k - 1]);
        const a = path[closed ? (k + m - 1) % m : Math.max(0, k - 1)], b = path[closed ? (k + 1) % m : Math.min(m - 1, k + 1)], p = path[k];
        const r = norm(cross(sub(b, a), up)), h = W(m > 1 ? k / (m - 1) : 0) / 2;
        this.v(p[0] - r[0] * h, p[1] - r[1] * h, p[2] - r[2] * h, run, 0); this.v(p[0] + r[0] * h, p[1] + r[1] * h, p[2] + r[2] * h, run, 1);
      }
      for (let k = 0; k + 1 < m + (closed ? 1 : 0); k++) { const a = v + k * 2, b = v + ((k + 1) % m) * 2; if (side) this.q(a, b, b + 1, a + 1); else this.q(a, a + 1, b + 1, b); }
    }
    return this.end(s);
  }
  /** Any surface: fn(u, v) => [x, y, z] for u, v in 0..1. Visible side: where u × v (right-hand rule) points. */
  sheet(nu: number, nv: number, fn: (u: number, v: number) => V3, o: FaceOpts & { flat?: boolean; closedU?: boolean } = {}): Part {
    const s = this.begin(o), cu = o.closedU ? nu : nu + 1;
    for (let side = 0; side < (o.double ? 2 : 1); side++) {
      const b = this.nv;
      for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) { const p = fn(i / nu, j / nv); this.v(p[0], p[1], p[2], i / nu, j / nv); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = b + j * cu + i, c = b + j * cu + ((i + 1) % cu), d = c + cu, e = a + cu;
        if (side) this.q(a, e, d, c); else this.q(a, c, d, e);
      }
    }
    const part = this.end(s);
    return o.flat ? part.flat() : part;
  }
  /** Ground: w × d metres centred on the origin, nx × nz cells, height from h(x, z). */
  terrain(w: number, d: number, nx: number, nz: number, h: (x: number, z: number) => number, o: TerrainOpts = {}): Part {
    const s = this.begin(o), X = (i: number) => (i / nx - 0.5) * w, Z = (j: number) => (j / nz - 0.5) * d, id = new Int32Array((nx + 1) * (nz + 1)).fill(-1), K = nx + 1;
    const keep = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && (!o.keep || o.keep((X(i) + X(i + 1)) / 2, (Z(j) + Z(j + 1)) / 2));
    const vert = (i: number, j: number) => {
      let v = id[j * K + i];
      if (v < 0) { const x = X(i), z = Z(j), y = h(x, z); v = id[j * K + i] = this.v(x, y, z, x, z); if (o.tint) { const c = rgb(o.tint(x, z, y)); this.col[v * 4] = b255(c[0]); this.col[v * 4 + 1] = b255(c[1]); this.col[v * 4 + 2] = b255(c[2]); } }
      return v;
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (!keep(i, j)) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), e = vert(i, j + 1);
      if ((i + j) & 1) { this.t(a, e, c); this.t(a, c, b); } else { this.t(a, e, b); this.t(b, e, c); } // alternating diagonals hide the grid
    }
    if (o.skirt !== undefined) {
      const y0 = o.skirt, wall = (i0: number, j0: number, i1: number, j1: number) => {
        const a = vert(i0, j0) * 3, b = vert(i1, j1) * 3, P = this.pos, v = this.nv, ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2];
        const L = len2(bx - ax, bz - az);
        this.v(ax, y0, az, 0, y0); this.v(bx, y0, bz, L, y0); this.v(bx, by, bz, L, by); this.v(ax, ay, az, 0, ay); this.q(v, v + 1, v + 2, v + 3);
      };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (!keep(i, j)) continue;
        if (!keep(i, j + 1)) wall(i, j + 1, i + 1, j + 1);
        if (!keep(i, j - 1)) wall(i + 1, j, i, j);
        if (!keep(i + 1, j)) wall(i + 1, j + 1, i + 1, j);
        if (!keep(i - 1, j)) wall(i, j, i, j + 1);
      }
    }
    const part = this.end(s);
    return o.flat ? part.flat() : part;
  }

  // --- between two points

  /** Round stick from a to b. */
  rod(a: V3, b: V3, r: number, o: CylOpts & { r1?: number } = {}): Part { return this.cyl(r, o.r1 ?? r, dist(a, b), { sides: 6, ...o }).along(a, b); }
  /** Squared timber from a to b, w wide (level) and h thick. */
  beam(a: V3, b: V3, w: number, h = w, o?: BoxOpts): Part { return this.box(w, dist(a, b), h, o).along(a, b); }

  // --- bringing meshes in

  /** Raw triangles: xyz triples, optional indices. */
  soup(xyz: ArrayLike<number>, index?: ArrayLike<number>, o?: Brush): Part {
    const s = this.begin(o), v = this.nv, n = xyz.length / 3;
    this.reserve(n, index ? index.length : n);
    for (let i = 0; i < n; i++) this.v(xyz[i * 3], xyz[i * 3 + 1], xyz[i * 3 + 2]);
    if (index) for (let i = 0; i < index.length; i += 3) this.t(v + index[i], v + index[i + 1], v + index[i + 2]); else for (let i = 0; i < n; i += 3) this.t(v + i, v + i + 1, v + i + 2);
    return this.end(s);
  }
  /** Copy another Geo in, paint and all. Build a pine once, stamp it many times: g.merge(pine).rotY(1).move(4, 0, 2). */
  merge(o: Geo): Part {
    const v = this.nv, i0 = this.ni;
    this.reserve(o.nv, o.ni);
    this.pos.set(o.pos.subarray(0, o.nv * 3), v * 3); this.col.set(o.col.subarray(0, o.nv * 4), v * 4); this.aux.set(o.aux.subarray(0, o.nv * 4), v * 4); this.bon.set(o.bon.subarray(0, o.nv * 4), v * 4); this.uvs.set(o.uvs.subarray(0, o.nv * 2), v * 2); this.boned ||= o.boned;
    for (let i = 0; i < o.nv; i++) this.grp[v + i] = o.grp[i] + v;
    for (let i = 0; i < o.ni; i++) this.idx[i0 + i] = o.idx[i] + v;
    this.nv += o.nv; this.ni += o.ni;
    return new Part(this, v, this.nv, i0, this.ni);
  }
  /** Everything so far as one Part. */
  all(): Part { return new Part(this, 0, this.nv, 0, this.ni); }

  // --- out

  /** Normals from the faces (corner-angle weighted), as xyz triples. */
  normals(): Float32Array {
    const { pos: p, idx, grp, nv, ni } = this, acc = new Float32Array(nv * 3);
    for (let i = 0; i < ni; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2], A = a * 3, B = b * 3, C = c * 3;
      const abx = p[B] - p[A], aby = p[B + 1] - p[A + 1], abz = p[B + 2] - p[A + 2], acx = p[C] - p[A], acy = p[C + 1] - p[A + 1], acz = p[C + 2] - p[A + 2], bcx = p[C] - p[B], bcy = p[C + 1] - p[B + 1], bcz = p[C + 2] - p[B + 2];
      let nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-14) continue;
      nx /= l; ny /= l; nz /= l;
      const lab = Math.sqrt(abx * abx + aby * aby + abz * abz), lac = Math.sqrt(acx * acx + acy * acy + acz * acz), lbc = Math.sqrt(bcx * bcx + bcy * bcy + bcz * bcz);
      const wa = Math.acos(clamp((abx * acx + aby * acy + abz * acz) / (lab * lac), -1, 1)), wb = Math.acos(clamp(-(abx * bcx + aby * bcy + abz * bcz) / (lab * lbc), -1, 1)), wc = Math.PI - wa - wb;
      const ga = grp[a] * 3, gb = grp[b] * 3, gc = grp[c] * 3;
      acc[ga] += nx * wa; acc[ga + 1] += ny * wa; acc[ga + 2] += nz * wa;
      acc[gb] += nx * wb; acc[gb + 1] += ny * wb; acc[gb + 2] += nz * wb;
      acc[gc] += nx * wc; acc[gc + 1] += ny * wc; acc[gc + 2] += nz * wc;
    }
    const out = new Float32Array(nv * 3);
    for (let v = 0; v < nv; v++) {
      const g = grp[v] * 3, x = acc[g], y = acc[g + 1], z = acc[g + 2], l = Math.sqrt(x * x + y * y + z * z), o = v * 3;
      if (l > 1e-12) { out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l; } else out[o + 1] = 1;
    }
    return out;
  }
  /** Everything as one BufferGeometry. The Geo can be thrown away afterwards. */
  bake(o: BakeOpts = {}): BufferGeometry {
    const g = new BufferGeometry(), n = this.nv;
    g.setAttribute('position', new BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new BufferAttribute(this.normals(), 3));
    g.setAttribute('color', new BufferAttribute(this.col.slice(0, n * 4), 4, true));
    g.setAttribute('aux', new BufferAttribute(this.aux.slice(0, n * 4), 4, false));
    g.setAttribute('uv', new BufferAttribute(this.uvs.slice(0, n * 2), 2));
    if (this.boned) g.setAttribute('bone', new BufferAttribute(this.bon.slice(0, n * 4), 4, false));
    g.setIndex(new BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
    if (!o.noBounds) { // the same as three's own two functions, without an object per vertex: a tenth of the time
      const p = this.pos, e = n * 3; let x0 = Infinity, y0 = x0, z0 = x0, x1 = -x0, y1 = x1, z1 = x1, r = 0;
      for (let i = 0; i < e; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const X = (x0 + x1) * 0.5, Y = (y0 + y1) * 0.5, Z = (z0 + z1) * 0.5;
      for (let i = 0; i < e; i += 3) { const x = p[i] - X, y = p[i + 1] - Y, z = p[i + 2] - Z; r = Math.max(r, x * x + y * y + z * z); }
      if (n && Number.isFinite(r)) { g.boundingBox = new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1)); g.boundingSphere = new Sphere(new Vector3(X, Y, Z), Math.sqrt(r)); } else { g.computeBoundingBox(); g.computeBoundingSphere(); } // three knows what to say about NaN
    }
    return g;
  }
}

// ---------------------------------------------------------------- internals

function stripUndef(o: Brush): Brush {
  const r: Brush = {};
  if (o.color !== undefined) r.color = o.color;
  if (o.shade !== undefined) r.shade = o.shade;
  if (o.word !== undefined) r.word = o.word;
  if (o.sway !== undefined) r.sway = o.sway;
  if (o.kind !== undefined) r.kind = o.kind;
  if (o.id !== undefined) r.id = o.id;
  if (o.joint !== undefined) r.joint = o.joint;
  if (o.line !== undefined) r.line = o.line;
  return r;
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = len3(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [1, 0, 0]; };
export const dist = (a: V3, b: V3): number => len3(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const area2 = (p: readonly V2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
const dedupe = (p: readonly V2[]) => p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length]; return len2(a[0] - q[0], a[1] - q[1]) > 1e-6; });

/** Triangles for a simple outline that is counter-clockwise in its own 2D space. */
function triangulate(p: readonly V2[]): [number, number, number][] {
  if (p.length === 3) return [[0, 1, 2]];
  const ccw = area2(p) >= 0;
  return (ShapeUtils.triangulateShape(p.map((q) => new Vector2(q[0], q[1])), []) as [number, number, number][]).map((t) => {
    const s = area2([p[t[0]], p[t[1]], p[t[2]]]);
    return s >= 0 === ccw ? t : [t[0], t[2], t[1]];
  });
}
/** Triangles facing +Y for an (x, z) outline with holes. */
function triangulateHoles(outer: readonly V2[], holes: readonly (readonly V2[])[]): [number, number, number][] {
  const v = (q: readonly V2[]) => q.map((p) => new Vector2(p[0], p[1])), all = [outer, ...holes].flat();
  return (ShapeUtils.triangulateShape(v(outer), holes.map(v)) as [number, number, number][]).map((t) => (area2([all[t[0]], all[t[1]], all[t[2]]]) < 0 ? t : [t[0], t[2], t[1]]));
}
/** Move an outline inwards by b (mitred). Works for the orientation used in extrude(). */
function offset(p: readonly V2[], b: number): V2[] {
  const n = p.length;
  return p.map((c, i) => {
    const a = p[(i + n - 1) % n], d = p[(i + 1) % n];
    let ux = c[0] - a[0], uz = c[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1];
    const lu = len2(ux, uz) || 1, lv = len2(vx, vz) || 1; ux /= lu; uz /= lu; vx /= lv; vz /= lv;
    // Inward normals of the two edges (outline runs clockwise in x,z).
    const nx = uz + vz, nz = -ux - vx, k = 1 + (ux * vx + uz * vz), s = b / Math.max(k, 0.25);
    return [c[0] + nx * s, c[1] + nz * s];
  });
}
interface Frame { t: V3; n: V3; b: V3 }
/** Twist-free frames along a path (parallel transport). */
export function frames(path: readonly V3[], closed = false): Frame[] {
  const m = path.length, out: Frame[] = [];
  const tan = (k: number) => norm(sub(path[closed ? (k + 1) % m : Math.min(m - 1, k + 1)], path[closed ? (k + m - 1) % m : Math.max(0, k - 1)]));
  let t = tan(0), n = norm(cross(Math.abs(t[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], t));
  for (let k = 0; k < m; k++) {
    const u = tan(k), ax = cross(t, u), s = len3(ax[0], ax[1], ax[2]), c = t[0] * u[0] + t[1] * u[1] + t[2] * u[2];
    if (s > 1e-8) {
      const a: V3 = [ax[0] / s, ax[1] / s, ax[2] / s], d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2], x = cross(a, n);
      n = [n[0] * c + x[0] * s + a[0] * d * (1 - c), n[1] * c + x[1] * s + a[1] * d * (1 - c), n[2] * c + x[2] * s + a[2] * d * (1 - c)];
    }
    t = u;
    out.push({ t: u, n, b: cross(u, n) });
  }
  if (closed && m > 2) {
    // Spread the leftover twist so the ends meet.
    const a = out[m - 1], b = out[0], ax = cross(a.t, b.t), s = len3(ax[0], ax[1], ax[2]), c = a.t[0] * b.t[0] + a.t[1] * b.t[1] + a.t[2] * b.t[2];
    let e = a.n;
    if (s > 1e-8) { const k: V3 = [ax[0] / s, ax[1] / s, ax[2] / s], d = k[0] * e[0] + k[1] * e[1] + k[2] * e[2], x = cross(k, e); e = [e[0] * c + x[0] * s + k[0] * d * (1 - c), e[1] * c + x[1] * s + k[1] * d * (1 - c), e[2] * c + x[2] * s + k[2] * d * (1 - c)]; }
    const off = Math.atan2(b.b[0] * e[0] + b.b[1] * e[1] + b.b[2] * e[2], b.n[0] * e[0] + b.n[1] * e[1] + b.n[2] * e[2]);
    out.forEach((f, k) => { const r = (-off * k) / m, cr = Math.cos(r), sr = Math.sin(r), n0 = f.n, b0 = f.b; f.n = [n0[0] * cr + b0[0] * sr, n0[1] * cr + b0[1] * sr, n0[2] * cr + b0[2] * sr]; f.b = [b0[0] * cr - n0[0] * sr, b0[1] * cr - n0[1] * sr, b0[2] * cr - n0[2] * sr]; });
  }
  return out;
}

const icoCache: { p: Float32Array; i: Uint32Array }[] = [];
function icosphere(detail: number): { p: Float32Array; i: Uint32Array } {
  detail = clamp(Math.floor(detail), 0, 5);
  if (icoCache[detail]) return icoCache[detail];
  const f = (1 + Math.sqrt(5)) / 2;
  let p: V3[] = ([[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]] as V3[]).map(norm);
  let t = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < detail; d++) {
    const mids = new Map<number, number>(), q: number[] = [];
    const mid = (a: number, b: number) => { const k = Math.min(a, b) * 65536 + Math.max(a, b); let m = mids.get(k); if (m === undefined) { m = p.length; p.push(norm([p[a][0] + p[b][0], p[a][1] + p[b][1], p[a][2] + p[b][2]])); mids.set(k, m); } return m; };
    for (let i = 0; i < t.length; i += 3) { const a = t[i], b = t[i + 1], c = t[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); q.push(a, x, z, b, y, x, c, z, y, x, y, z); }
    t = q;
  }
  return (icoCache[detail] = { p: new Float32Array(p.flat()), i: new Uint32Array(t) });
}
