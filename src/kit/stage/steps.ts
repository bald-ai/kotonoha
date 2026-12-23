/**
 * Ways up: stone stairs, block stairs, log steps. And ways along: trodden paths and stepping stones.
 *
 *   const s = steps(g, [[0, 5], [1.5, 3], [2, 0.5]], 0, 1.4, { width: 2.2 });      // foot to top along a line
 *   nav.path(s.nav, s.width);
 *
 * Every tread is made of one to three rough slabs, wide and shallow, the way old mountain stairs are. They are the lightest
 * thing on the ground on purpose: a stair is where the eye should walk before the feet do.
 */
import { Geo, clamp, hash3, lerp, mix, noise3, type Col, type Line, type Part, type V2, type V3 } from '../geo';
import { line as openLine, lengthOf, pointAt, sideways, type Pt } from './shape';
import { PAL, type Palette } from './palette';
import { paint } from './land';

export interface StepsOpts {
  /** Default 2. */
  width?: number;
  /** Height of one step. Default 0.18. */
  rise?: number;
  /** 'slabs' (default): several rough stones per tread. 'blocks': one cut stone per tread. 'logs': earth held by round wood. */
  kind?: 'slabs' | 'blocks' | 'logs';
  word?: number;
  pal?: Palette;
  color?: Col;
  /** Show solid sides down to the foot (free-standing stairs). false = shallow stones on a slope. Default true. */
  solid?: boolean;
  /** Weight of the ink line. Default 'thin'. */
  line?: Line;
  seed?: number;
}
export interface Way { part: Part; /** middle line for nav.path */ nav: V3[]; /** nav width */ width: number; foot: V3; top: V3 }

/** Stairs from (first point, y0) to (last point, y1). The last tread is flush with the upper ground. */
export function steps(g: Geo, pts: readonly Pt[], y0: number, y1: number, o: StepsOpts = {}): Way {
  const P = (o.pal ?? PAL.autumn), G = P.ground, W = o.width ?? 2, kind = o.kind ?? 'slabs', seed = o.seed ?? 5, path = openLine(pts, 0.25), L = lengthOf(path), H = y1 - y0, n = Math.max(1, Math.round(H / (o.rise ?? 0.18))), r = H / n, tread = L / n, solid = o.solid ?? true, word = o.word ?? 0;
  const nav: V3[] = [];
  const part = g.group(() => {
    for (let i = 0; i < n; i++) {
      const c = pointAt(path, (i + 0.5) / n), a = Math.atan2(c.dx, c.dz), top = y0 + (i + 1) * r, h = (k: number) => hash3(i, k, 3, seed), w = W * (0.95 + 0.1 * h(1)), d = tread + 0.09, deep = solid ? top - y0 + 0.2 : r + 0.22;
      const put = (q: Part) => q.rotY(a).move(c.x, 0, c.z);
      if (kind === 'logs') {
        put(g.box(w * 0.94, 0.3, d, { color: mix(G.path, G.earth, 0.25 + 0.3 * h(2)), kind: 'ground', word, bevel: 0.03 }).move(0, top - 0.31, 0.02));
        put(g.cyl(0.085, 0.08, w, { sides: 7, color: mix(P.built.wood2, P.built.wood, h(3)), kind: 'wood', word }).rotZ(Math.PI / 2).move(w / 2, top - 0.05, -d / 2 + 0.03));
        for (const s of [-1, 1]) put(g.cyl(0.045, 0.05, 0.42, { sides: 5, color: P.built.wood2, kind: 'wood', word }).move(s * w * 0.42, top - 0.34, -d / 2 - 0.07));
        continue;
      }
      const k = kind === 'blocks' ? 1 : h(4) > 0.62 ? 3 : 2, cuts = [-w / 2]; for (let j = 1; j < k; j++) cuts.push(lerp(-w / 2, w / 2, j / k + (h(5 + j) - 0.5) * 0.24)); cuts.push(w / 2);
      for (let j = 0; j < k; j++) {
        const q = (m: number) => hash3(i * 7 + j, m, 11, seed), x0 = cuts[j] + (j ? 0.016 : 0), x1 = cuts[j + 1] - (j < k - 1 ? 0.016 : 0), f = (q(1) - 0.5) * 0.07, z0 = -d / 2 + f, z1 = d / 2, ch = (m: number) => 0.05 + 0.08 * q(m), a1 = ch(2), a2 = ch(3), a3 = ch(4), a4 = ch(5);
        const o8: V2[] = [[x0 + a1, z0], [x1 - a2, z0 + (q(6) - 0.5) * 0.04], [x1, z0 + a2], [x1 + (j === k - 1 ? 0.07 * q(7) : 0), z1 - a3], [x1 - a3, z1], [x0 + a4, z1], [x0 - (j === 0 ? 0.07 * q(8) : 0), z1 - a4], [x0, z0 + a1]];
        const col = mix(mix(o.color ?? G.stone, G.stone2, q(9) * 0.7), G.moss, q(10) > 0.82 ? 0.35 : 0), dy = (q(12) - 0.5) * 0.022;
        put(g.extrude(o8, deep, { bevel: 0.028, color: col, kind: 'stone', word, noBase: true, crease: 30 }).move(0, top - deep + dy, 0).shade(lerp(1, 0.55, clamp(deep / 1.6, 0, 1)), 1));
      }
    }
  }, { line: o.line ?? 'thin' });
  const A = path[0], B = path[path.length - 1], c0 = pointAt(path, 0), c1 = pointAt(path, 1), out = 0.55;
  nav.push([A[0] - c0.dx * out, y0, A[1] - c0.dz * out], [A[0], y0, A[1]]);
  const mids = Math.max(1, Math.round(L / 1.2)); for (let i = 1; i < mids; i++) { const c = pointAt(path, i / mids); nav.push([c.x, y0 + (H * i) / mids, c.z]); }
  nav.push([B[0], y1, B[1]], [B[0] + c1.dx * out, y1, B[1] + c1.dz * out]);
  return { part, nav, width: Math.max(0.7, W - 0.6), foot: nav[0], top: nav[nav.length - 1] };
}

export interface TrailOpts { width?: number | ((t: number) => number); color?: Col; edge?: Col; word?: number; pal?: Palette; seed?: number; /** how ragged the sides are. Default 0.16 */ rough?: number; /** outline id of the ground it lies on (land.id): then no ink line separates them */ id?: number }
/** A worn strip that lies on the ground. height = the ground's own height(x, z). No outline: it is a wash, not a thing. */
export function trail(g: Geo, pts: readonly Pt[], height: (x: number, z: number) => number, o: TrailOpts = {}): Part {
  const G = (o.pal ?? PAL.autumn).ground, path = openLine(pts, 0.3), s = sideways(path), W = typeof o.width === 'function' ? o.width : () => (o.width as number | undefined) ?? 1.3, seed = o.seed ?? 9, rough = o.rough ?? 0.16, c1 = o.color ?? G.path, c2 = o.edge ?? mix(c1, G.turf, 0.55), n = path.length;
  const b = g.begin({ kind: 'ground', line: 'thin', color: c1, word: o.word ?? 0, id: o.id ?? 0 }), rows: number[][] = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = path[i], t = i / (n - 1), w = W(t) / 2, ends = Math.min(1, 0.3 + Math.min(i, n - 1 - i) * 0.24);
    rows.push([-1, -0.62, 0, 0.62, 1].map((k) => { const e = k * w * ends * (1 + (Math.abs(k) === 1 ? noise3(i * 0.22, k * 3, 0, seed) * rough * 2 : 0)), px = x + s[i][0] * e, pz = z + s[i][1] * e, v = g.v(px, height(px, pz) + (Math.abs(k) === 1 ? 0.004 : 0.018), pz); paint(g, v, Math.abs(k) === 1 ? c2 : mix(c1, c2, 0.25 * Math.max(0, noise3(x, k, z, seed)))); return v; }));
  }
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 4; k++) g.q(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
  return g.end(b);
}
export interface StonesOpts { /** size of a stone, metres. Default 0.55 */ size?: number; /** middle to middle. Default 0.72 */ gap?: number; word?: number; pal?: Palette; color?: Col; seed?: number; /** how far they stand out. Default 0.05 */ proud?: number }
/** Flat stones set in the ground (or in shallow water), one for each foot. */
export function steppingStones(g: Geo, pts: readonly Pt[], height: number | ((x: number, z: number) => number), o: StonesOpts = {}): Way {
  const G = (o.pal ?? PAL.autumn).ground, path = openLine(pts, 0.2), L = lengthOf(path), gap = o.gap ?? 0.72, n = Math.max(2, Math.round(L / gap) + 1), seed = o.seed ?? 3, size = o.size ?? 0.55, proud = o.proud ?? 0.05, H = typeof height === 'number' ? () => height : height, nav: V3[] = [];
  const part = g.group(() => {
    for (let i = 0; i < n; i++) {
      const c = pointAt(path, i / (n - 1)), h = (k: number) => hash3(i, k, 21, seed), side = (i & 1 ? 1 : -1) * 0.1 * size + (h(1) - 0.5) * 0.1, x = c.x - c.dz * side, z = c.z + c.dx * side, y = H(x, z), R = size * (0.42 + 0.14 * h(2)), m = 7 + Math.floor(h(3) * 3), a0 = h(4) * 6.28, sq = 0.72 + 0.25 * h(5);
      const ring: V2[] = Array.from({ length: m }, (_, k) => { const a = (k / m) * Math.PI * 2, rr = R * (0.86 + 0.28 * hash3(i, k, 31, seed)); return [Math.cos(a) * rr, Math.sin(a) * rr * sq] as const; });
      g.extrude(ring, 0.14 + proud, { bevel: 0.03, color: mix(o.color ?? G.stone, G.stone2, h(6)), kind: 'stone', word: o.word ?? 0, noBase: true, crease: 50 }).rotY(a0).move(x, y - 0.14, z);
      nav.push([x, y + proud, z]);
    }
  }, { line: 'thin' });
  return { part, nav, width: Math.max(0.6, size), foot: nav[0], top: nav[nav.length - 1] };
}
