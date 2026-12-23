/**
 * Net — how a folded animal opens into one flat sheet, and closes again. Pure numbers, no pictures.
 *
 * The body is a heap of flat facets. Neighbours share an edge; that edge is a hinge. A tree of hinges grows from one facet (the one the sheet
 * lies on) through the whole body, and every facet turns round its hinge until it lies in one plane with its neighbour: nothing stretches,
 * nothing tears, exactly like paper. Where the parts of the body only touch (an ear on the head) they get a hinge at the point of touch.
 * What is left of the page between the facets is bound to the nearest facet and grows out of it while it opens.
 *
 *   const net = new Net(facets, { w: 2.05, h: 1 }, side);     side -1: the writing ends up INSIDE (root under the belly), +1: OUTSIDE (root on the back)
 *   net.pose(open, out);                                      open 0 folded · 1 tail · 2 nose · 3 ear · 4 other ear · 5 flat
 */
import { rng } from '../kit/geo';

export interface Facets {
  /** 9 numbers per facet: its corners, counter-clockwise seen from outside. */
  readonly pos: Float32Array;
  /** Body part of every facet. */
  readonly part: Uint8Array;
}
/** For every part: which part it hangs on, and in which act of the opening it lets go of itself (0 tail .. 4 body). */
export interface PartPlan { readonly parent: number; readonly stage: number }

type M = Float32Array; // 12 numbers: 3 rows of 4
const mulInto = (o: M, i: number, a: M, ia: number, b: M, ib: number): void => {
  for (let r = 0; r < 3; r++) { const p = ia + r * 4, q = i + r * 4, x = a[p], y = a[p + 1], z = a[p + 2], w = a[p + 3]; o[q] = x * b[ib] + y * b[ib + 4] + z * b[ib + 8]; o[q + 1] = x * b[ib + 1] + y * b[ib + 5] + z * b[ib + 9]; o[q + 2] = x * b[ib + 2] + y * b[ib + 6] + z * b[ib + 10]; o[q + 3] = x * b[ib + 3] + y * b[ib + 7] + z * b[ib + 11] + w; }
};
/** Turn by `a` round the axis (d) through o, then shift. */
const hingeInto = (m: M, i: number, o: ArrayLike<number>, io: number, d: ArrayLike<number>, id: number, a: number, sx: number, sy: number, sz: number): void => {
  const x = d[id], y = d[id + 1], z = d[id + 2], c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  m[i] = t * x * x + c; m[i + 1] = t * x * y - s * z; m[i + 2] = t * x * z + s * y; m[i + 4] = t * x * y + s * z; m[i + 5] = t * y * y + c; m[i + 6] = t * y * z - s * x; m[i + 8] = t * x * z - s * y; m[i + 9] = t * y * z + s * x; m[i + 10] = t * z * z + c;
  for (let r = 0; r < 3; r++) { const q = i + r * 4; m[q + 3] = o[io + r] - (m[q] * o[io] + m[q + 1] * o[io + 1] + m[q + 2] * o[io + 2]) + (r === 0 ? sx : r === 1 ? sy : sz); }
};
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ease = (t: number, a: number, b: number) => { const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return x * x * (3 - 2 * x); };
/** Paper lets go with a snap and swings a little too far. */
const snap = (t: number, a: number, b: number) => { const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); const s = 1.1, y = x - 1; return x <= 0 ? 0 : 1 + (s + 1) * y * y * y + s * y * y; };

export class Net {
  readonly n: number;
  /** Vertices: 3 per facet, then the grid of the page. */
  readonly nv: number;
  /** Place on the sheet of every vertex, 0..1 from the left and from the top, as you read it. */
  readonly uv: Float32Array;
  /** Triangles of the page between the facets. */
  readonly idx: Uint16Array;
  /** Width of the flat sheet in metres when nothing is scaled. */
  readonly width: number; readonly height: number;
  private readonly parent: Int16Array; private readonly order: Int16Array;
  private readonly o: Float32Array; private readonly d: Float32Array; private readonly ang: Float32Array; private readonly shift: Float32Array;
  private readonly t0: Float32Array; private readonly t1: Float32Array;
  private readonly m: M; private readonly h: M = new Float32Array(12);
  private readonly bind: Int16Array; private readonly from: Float32Array; private readonly to: Float32Array; private readonly late: Float32Array;
  private readonly root: number;
  /** Root facet: axis and angle that lay it down, where its middle is folded and flat. */
  private readonly axis: number[]; private readonly turn: number; private readonly mid0: number[]; private readonly mid1: number[]; private readonly yaw: number;
  private readonly gridN: readonly [number, number];

  constructor(readonly f: Facets, plan: readonly PartPlan[], ratio: number, side: 1 | -1, o: { grid?: number; head: number; tail: number; root: number }) {
    const { pos, part } = f, n = this.n = part.length, P = (i: number, k: number) => [pos[i * 9 + k * 3], pos[i * 9 + k * 3 + 1], pos[i * 9 + k * 3 + 2]];
    const nor: number[][] = [], mid: number[][] = [], area: number[] = [];
    for (let i = 0; i < n; i++) { const a = P(i, 0), b = P(i, 1), c = P(i, 2), q = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); area.push(Math.hypot(q[0], q[1], q[2]) / 2); nor.push(norm(q)); mid.push([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]); }
    // ── who shares an edge with whom (inside one part)
    const key = (p: number[]) => `${Math.round(p[0] * 5000)},${Math.round(p[1] * 5000)},${Math.round(p[2] * 5000)}`, edges = new Map<string, number[]>(), near: [number, number, number][][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { const a = key(P(i, e)), b = key(P(i, (e + 1) % 3)), k = `${part[i]}|${a < b ? `${a}|${b}` : `${b}|${a}`}`, l = edges.get(k); if (l) l.push(i * 3 + e); else edges.set(k, [i * 3 + e]); }
    for (const l of edges.values()) for (const x of l) for (const y of l) if (x !== y) near[(x / 3) | 0].push([(y / 3) | 0, x % 3, y % 3]);
    this.parent = new Int16Array(n).fill(-1); this.o = new Float32Array(n * 3); this.d = new Float32Array(n * 3); this.ang = new Float32Array(n); this.shift = new Float32Array(n * 3); this.t0 = new Float32Array(n); this.t1 = new Float32Array(n);
    const depth = new Float32Array(n), done = new Uint8Array(n), order: number[] = [], parts = plan.map((_, p) => { const l: number[] = []; for (let i = 0; i < n; i++) if (part[i] === p) l.push(i); return l; });
    const alignTo = (c: number, p: number) => { let ax = cross(nor[c], nor[p]); const s = Math.hypot(ax[0], ax[1], ax[2]), k = dot(nor[c], nor[p]); if (s < 1e-6) { ax = k > 0 ? [1, 0, 0] : norm(cross(nor[c], [0.3, 1, 0.2])); return { ax, a: k > 0 ? 0 : Math.PI }; } return { ax: [ax[0] / s, ax[1] / s, ax[2] / s], a: Math.atan2(s, k) }; };
    const link = (c: number, p: number, at: number[] | null, ax0: number[] | null) => {
      this.parent[c] = p; let ax: number[], a: number, q: number[];
      if (at && ax0) { ax = ax0; q = at; a = Math.atan2(dot(cross(nor[c], nor[p]), ax), dot(nor[c], nor[p])); } else { const r = alignTo(c, p); ax = r.ax; a = r.a; q = at ?? mid[c]; }
      this.o.set(q, c * 3); this.d.set(ax, c * 3); this.ang[c] = a;
      if (!ax0) { const w = [q[0] - mid[p][0], q[1] - mid[p][1], q[2] - mid[p][2]], off = -dot(w, nor[p]); this.shift.set([nor[p][0] * off, nor[p][1] * off, nor[p][2] * off], c * 3); }
    };
    // writing inside: the body opens along its back and falls forward, so the way to the head runs over the belly; writing outside: the other way round
    const wrong = (i: number) => part[i] === o.root && (side < 0 ? nor[i][2] < -0.10 || nor[i][1] > 0.55 : nor[i][2] > 0.25 || nor[i][1] < -0.45);
    /** Grow the hinges of one part from its first facet, shortest way over the surface first. */
    const grow = (list: number[], first: number) => {
      const D = new Map<number, number>([[first, 0]]), from = new Map<number, [number, number]>(), open = new Set<number>([first]);
      while (open.size) {
        let b = -1; for (const i of open) if (b < 0 || D.get(i)! < D.get(b)!) b = i;
        open.delete(b); done[b] = 1; order.push(b); const w = from.get(b); if (w) { const a = P(b, w[1]), c = P(b, (w[1] + 1) % 3); link(b, w[0], a, norm([c[0] - a[0], c[1] - a[1], c[2] - a[2]])); depth[b] = D.get(b)!; }
        for (const [q, eb, eq] of near[b]) { if (done[q]) continue; const a = P(b, eb), c = P(b, (eb + 1) % 3), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], L = D.get(b)! + (Math.hypot(m[0] - mid[b][0], m[1] - mid[b][1], m[2] - mid[b][2]) + Math.hypot(m[0] - mid[q][0], m[1] - mid[q][1], m[2] - mid[q][2])) * (wrong(q) || wrong(b) ? 6 : 1); if (L < (D.get(q) ?? 1e9)) { D.set(q, L); from.set(q, [b, eq]); open.add(q); } }
      }
      // loose bits of the same part (a cheek, the ruff) hang on whatever of it is nearest
      for (;;) { const left = list.filter((i) => !done[i]); if (!left.length) break; let best = 1e9, c = -1, p = -1; for (const i of left) for (const q of list) if (done[q]) { const e = Math.hypot(mid[i][0] - mid[q][0], mid[i][1] - mid[q][1], mid[i][2] - mid[q][2]) + (dot(nor[i], nor[q]) < 0 ? 0.03 : 0); if (e < best) { best = e; c = i; p = q; } } link(c, p, null, null); depth[c] = depth[p] + best; growFrom(c, list); }
    };
    const growFrom = (c: number, list: number[]) => { const base = depth[c], q = [c]; done[c] = 1; order.push(c); while (q.length) { const b = q.shift()!; for (const [r, eb, eq] of near[b]) { void eb; if (done[r]) continue; const a = P(r, eq), e = P(r, (eq + 1) % 3); done[r] = 1; order.push(r); link(r, b, a, norm([e[0] - a[0], e[1] - a[1], e[2] - a[2]])); depth[r] = Math.max(base, depth[b]) + 0.02; q.push(r); } } void list; };
    const firstOf = (list: number[], against: number[] | null): [number, number] => {
      let best = -1e9, r = list[0], q = -1;
      for (const i of list) {
        let s = nor[i][1] * side * 0.10 + Math.min(area[i], 0.002) * 12, w = -1;
        if (against) { let dm = 1e9; for (const k of against) { const e = Math.hypot(mid[i][0] - mid[k][0], mid[i][1] - mid[k][1], mid[i][2] - mid[k][2]) + (dot(nor[i], nor[k]) < -0.2 ? 0.05 : 0) + (wrong(k) ? 0.12 : 0); if (e < dm) { dm = e; w = k; } } s -= dm; } else s += mid[i][1] * side * 0.25 - Math.abs(mid[i][0]) * 1.2;
        if (s > best) { best = s; r = i; q = w; }
      }
      return [r, q];
    };
    const seen = plan.map(() => false), visit = (p: number) => { if (seen[p]) return; seen[p] = true; const up = plan[p].parent; if (up >= 0) visit(up); if (!parts[p].length) return; const [r, q] = firstOf(parts[p], up >= 0 ? parts[up] : null); if (q >= 0) { link(r, q, null, null); depth[r] = depth[q] + 0.02; } grow(parts[p], r); };
    this.root = -1; const main = o.root; visit(main); this.root = order[0]; plan.forEach((_, p) => visit(p));
    this.order = Int16Array.from(order);
    // ── when each hinge lets go: the outermost of a part first, its own act; the hinge that holds the whole part waits for the last one
    const far = plan.map((_, p) => Math.max(1e-4, ...parts[p].map((i) => depth[i] - Math.min(...parts[p].map((k) => depth[k]))))), least = plan.map((_, p) => Math.min(...parts[p].map((k) => depth[k]), 1e9)), R = rng(9);
    for (let i = 0; i < n; i++) { const p = part[i], own = this.parent[i] >= 0 && part[this.parent[i]] === p, s = own ? plan[p].stage : 4, u = (depth[i] - least[p]) / far[p]; if (own && s < 4) { this.t0[i] = s + 0.02 + 0.34 * (1 - u) + 0.05 * R(); this.t1[i] = this.t0[i] + 0.56; } else { this.t0[i] = 4 + 0.02 + (own ? 0.16 * (1 - u) : 0.06) + 0.04 * R(); this.t1[i] = this.t0[i] + (own ? 0.48 : 0.58); } }
    // ── lay it flat once to find the size of the sheet
    this.m = new Float32Array(n * 12); const m = this.m, nr = nor[this.root], up = [0, side, 0];
    { const s = cross(nr, up), l = Math.hypot(s[0], s[1], s[2]); this.axis = l < 1e-6 ? [1, 0, 0] : [s[0] / l, s[1] / l, s[2] / l]; this.turn = Math.atan2(l, dot(nr, up)); }
    this.mid0 = mid[this.root]; this.mid1 = [0, 0, 0]; this.yaw = 0;
    this.chain(9, true);
    const flat = new Float32Array(n * 6), g = this.h; hingeInto(g, 0, [0, 0, 0], 0, this.axis, 0, this.turn, 0, 0, 0);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 9 + k * 3, r = i * 12, x = m[r] * pos[a] + m[r + 1] * pos[a + 1] + m[r + 2] * pos[a + 2] + m[r + 3], y = m[r + 4] * pos[a] + m[r + 5] * pos[a + 1] + m[r + 6] * pos[a + 2] + m[r + 7], z = m[r + 8] * pos[a] + m[r + 9] * pos[a + 1] + m[r + 10] * pos[a + 2] + m[r + 11]; flat[i * 6 + k * 2] = g[0] * x + g[1] * y + g[2] * z; flat[i * 6 + k * 2 + 1] = g[8] * x + g[9] * y + g[10] * z; }
    // turn it so that the head lies on the right, the tail on the left, and the sheet is as small as it can be
    let bestW = 1e9, yaw = 0, cx = 0, cz = 0;
    const centre = (p: number) => { let x = 0, z = 0; for (const i of parts[p]) for (let k = 0; k < 3; k++) { x += flat[i * 6 + k * 2]; z += flat[i * 6 + k * 2 + 1]; } return [x / (parts[p].length * 3), z / (parts[p].length * 3)]; }, hd = centre(o.head), tl = centre(o.tail);
    for (let s = 0; s < 360; s++) { const a = (s / 360) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); if ((hd[0] - tl[0]) * c + (hd[1] - tl[1]) * q < 0.25 * Math.hypot(hd[0] - tl[0], hd[1] - tl[1])) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < flat.length; i += 2) { const x = flat[i] * c + flat[i + 1] * q, z = -flat[i] * q + flat[i + 1] * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const W = Math.max(x1 - x0, (z1 - z0) * ratio) * 1.03; if (W < bestW) { bestW = W; yaw = a; cx = (x0 + x1) / 2; cz = (z0 + z1) / 2; } }
    this.width = bestW; this.height = bestW / ratio; this.yaw = yaw;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), place = (x: number, z: number): [number, number] => [x * cy + z * sy - cx, -x * sy + z * cy - cz];
    { const r = this.root, k = [0, 1, 2].map((q) => place(flat[r * 6 + q * 2], flat[r * 6 + q * 2 + 1])); this.mid1 = [(k[0][0] + k[1][0] + k[2][0]) / 3, 0, (k[0][1] + k[1][1] + k[2][1]) / 3]; }
    // ── the page between the facets
    const nx = o.grid ?? 52, ny = Math.round(nx / ratio), G = (nx + 1) * (ny + 1); this.gridN = [nx, ny]; this.nv = n * 3 + G; this.uv = new Float32Array(this.nv * 2); this.bind = new Int16Array(G); this.from = new Float32Array(G * 3); this.to = new Float32Array(G * 3); this.late = new Float32Array(G);
    const F = new Float32Array(n * 6); for (let i = 0; i < n * 3; i++) { const p = place(flat[i * 2], flat[i * 2 + 1]); F[i * 2] = p[0]; F[i * 2 + 1] = p[1]; this.uv[i * 2] = p[0] / this.width + 0.5; this.uv[i * 2 + 1] = p[1] / this.height + 0.5; }
    this.chain(9, false); // all matrices of the flat state, with the root laid down
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const v = j * (nx + 1) + i, x = (i / nx - 0.5) * this.width, z = (j / ny - 0.5) * this.height; let best = 1e9, b = 0, bx = 0, bz = 0;
      for (let t = 0; t < n; t++) { const c = nearest(F, t * 6, x, z), e = (c[0] - x) ** 2 + (c[1] - z) ** 2; if (e < best) { best = e; b = t; bx = c[0]; bz = c[1]; if (e === 0) break; } }
      this.bind[v] = b; this.late[v] = Math.sqrt(best); back(m, b * 12, bx, 0, bz, this.from, v * 3); back(m, b * 12, x, 0, z, this.to, v * 3); const u = (n * 3 + v) * 2; this.uv[u] = i / nx; this.uv[u + 1] = j / ny;
    }
    // cells that lie wholly under one facet are only needed at the very end, to close the pinholes where facets meet
    const idx: number[] = [], under: number[] = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; (this.late[a] + this.late[b] + this.late[c] + this.late[d] === 0 && this.bind[a] === this.bind[d] ? under : idx).push(a, c, d, a, d, b); }
    this.loose = idx.length; this.idx = Uint16Array.from([...idx, ...under].map((i) => i + n * 3)); void area;
    // when each facet has touched the ground: from then on the page grows out of it
    this.land = new Float32Array(n).fill(4.8); const S = 48, was = new Uint8Array(n);
    for (let q = S; q >= 0; q--) { const at = 4 + q / S; this.chain(at, false); for (let i = 0; i < n; i++) { if (was[i]) continue; const r = i * 12, c = mid[i], y = m[r + 4] * c[0] + m[r + 5] * c[1] + m[r + 6] * c[2] + m[r + 7], up = (m[r + 4] * nor[i][0] + m[r + 5] * nor[i][1] + m[r + 6] * nor[i][2]) * side; if (up < 0.97 || Math.abs(y) > 0.035) { was[i] = 1; this.land[i] = Math.min(4.80, at); } } }
  }
  private readonly land: Float32Array; private readonly loose: number;
  /** Does this facet lie on the ground, as part of the page? */
  landed(facet: number, open: number): boolean { return open >= this.land[facet] + 0.01; }
  /** Matrices of all facets for an opening; `bare` leaves the root where it is folded. */
  private chain(open: number, bare: boolean): void {
    const { m, h, order, parent, ang, t0, t1, shift } = this, r = this.root * 12, k = bare ? 0 : ease(open, 4.0, 4.62), a = this.turn * k, y = this.yaw * k;
    hingeInto(h, 0, this.mid0, 0, this.axis, 0, a, 0, 0, 0);
    if (y !== 0 || !bare) { const c = Math.cos(y), s = Math.sin(y), q = this.mid0, w = this.mid1; for (let col = 0; col < 4; col++) { const X = h[col] - (col === 3 ? q[0] : 0), Z = h[8 + col] - (col === 3 ? q[2] : 0); m[r + col] = X * c + Z * s; m[r + 4 + col] = h[4 + col]; m[r + 8 + col] = -X * s + Z * c; } m[r + 3] += q[0] + (w[0] - q[0]) * k; m[r + 7] += (w[1] - q[1]) * k; m[r + 11] += q[2] + (w[2] - q[2]) * k; } else m.set(h, r);
    for (let i = 1; i < order.length; i++) { const f = order[i], u = t0[f] < 4 ? snap(open, t0[f], t1[f]) : ease(open, t0[f], t1[f]); hingeInto(h, 0, this.o, f * 3, this.d, f * 3, ang[f] * u, shift[f * 3] * u, shift[f * 3 + 1] * u, shift[f * 3 + 2] * u); mulInto(m, f * 12, m, parent[f] * 12, h, 0); }
  }
  /** Where every vertex is. `out` 3 numbers per vertex (nv), y never below `floor`. */
  pose(open: number, out: Float32Array, floor = 0.0012): void {
    this.chain(open, false);
    const { m, n } = this, p = this.f.pos; let q = 0;
    for (let i = 0; i < n; i++) { const r = i * 12, lift = floor + ((i * 7) % 11) * 0.00006; for (let k = 0; k < 3; k++, q += 3) { const x = p[q], y = p[q + 1], z = p[q + 2]; out[q] = m[r] * x + m[r + 1] * y + m[r + 2] * z + m[r + 3]; out[q + 1] = Math.max(lift, m[r + 4] * x + m[r + 5] * y + m[r + 6] * z + m[r + 7]); out[q + 2] = m[r + 8] * x + m[r + 9] * y + m[r + 10] * z + m[r + 11]; } }
    const { bind, from, to, late } = this;
    for (let v = 0; v < bind.length; v++, q += 3) { const r = bind[v] * 12, o = v * 3, t = this.land[bind[v]], s = ease(open, t, Math.min(5, t + 0.12 + late[v] * 0.5)), x = from[o] + (to[o] - from[o]) * s, y = from[o + 1] + (to[o + 1] - from[o + 1]) * s, z = from[o + 2] + (to[o + 2] - from[o + 2]) * s; out[q] = m[r] * x + m[r + 1] * y + m[r + 2] * z + m[r + 3]; out[q + 1] = Math.max(floor * 0.5, m[r + 4] * x + m[r + 5] * y + m[r + 6] * z + m[r + 7]); out[q + 2] = m[r + 8] * x + m[r + 9] * y + m[r + 10] * z + m[r + 11]; }
  }
  /** Which triangles of the page may be seen now: skins between facets that are still far apart stay hidden. Writes into `idx`, returns how many numbers. */
  between(open: number, pos: Float32Array, idx: Uint16Array, at: number): number {
    if (open <= 4.2) return 0;
    const { idx: src, uv, width, height, bind, land } = this, F = this.n * 3; let k = at; const free = open >= 4.985;
    // How long an edge may be at most, squared, three for each triangle. It never changes, and asking thousands of times per picture cost more than the whole fold.
    const far = (this.far ??= Float64Array.from({ length: this.loose }, (_, i) => { const p = src[i], q = src[i % 3 === 2 ? i - 2 : i + 1], w = 0.004 + 1.6 * Math.hypot((uv[p * 2] - uv[q * 2]) * width, (uv[p * 2 + 1] - uv[q * 2 + 1]) * height); return w * w; }));
    for (let i = 0, end = free ? src.length : this.loose; i < end; i += 3) {
      const a = src[i], b = src[i + 1], c = src[i + 2];
      if (!free && (open < land[bind[a - F]] || open < land[bind[b - F]] || open < land[bind[c - F]] || apart(pos, a * 3, b * 3) > far[i] || apart(pos, b * 3, c * 3) > far[i + 1] || apart(pos, c * 3, a * 3) > far[i + 2])) continue;
      idx[k++] = a; idx[k++] = b; idx[k++] = c;
    }
    return k - at;
  }
  private far: Float64Array | null = null;
  /** Matrix of one facet right now (for an eye that sits on it). */
  facet(i: number, p: readonly number[], out: number[]): number[] { const r = i * 12, m = this.m; for (let k = 0; k < 3; k++) out[k] = m[r + k * 4] * p[0] + m[r + k * 4 + 1] * p[1] + m[r + k * 4 + 2] * p[2] + m[r + k * 4 + 3]; return out; }
  get grid(): readonly [number, number] { return this.gridN; }
}
/** Distance of two points, squared. */
function apart(p: Float32Array, a: number, b: number): number { const x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]; return x * x + y * y + z * z; }
/** The point of a flat triangle that is nearest to (x, z). */
function nearest(F: Float32Array, o: number, x: number, z: number): [number, number] {
  const ax = F[o], az = F[o + 1], bx = F[o + 2], bz = F[o + 3], cx = F[o + 4], cz = F[o + 5], s = (px: number, pz: number, qx: number, qz: number) => (qx - px) * (z - pz) - (qz - pz) * (x - px), a = s(ax, az, bx, bz), b = s(bx, bz, cx, cz), c = s(cx, cz, ax, az);
  if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return [x, z];
  let best = 1e9, X = ax, Z = az; const seg = (px: number, pz: number, qx: number, qz: number) => { const dx = qx - px, dz = qz - pz, l = dx * dx + dz * dz || 1e-12, t = Math.max(0, Math.min(1, ((x - px) * dx + (z - pz) * dz) / l)), u = px + dx * t, v = pz + dz * t, e = (u - x) ** 2 + (v - z) ** 2; if (e < best) { best = e; X = u; Z = v; } };
  seg(ax, az, bx, bz); seg(bx, bz, cx, cz); seg(cx, cz, ax, az); return [X, Z];
}
/** Undo a rigid matrix: from the flat sheet back into the folded body. */
function back(m: M, r: number, x: number, y: number, z: number, out: Float32Array, o: number): void { const X = x - m[r + 3], Y = y - m[r + 7], Z = z - m[r + 11]; for (let k = 0; k < 3; k++) out[o + k] = m[r + k] * X + m[r + 4 + k] * Y + m[r + 8 + k] * Z; }
