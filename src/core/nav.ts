/**
 * Nav — where feet may go.
 *
 *   nav.area([[-5,-4],[5,-4],[5,4],[-5,4]], 0);          // a floor (outline in x,z; height, or (x, z) => height)
 *   nav.ramp([5,0,0], [9,1.5,0], 2);                      // slope, stairs or bridge: from, to, width
 *   nav.path([[0,0,4],[2,0.4,7],[2,1,10]], 1.4);          // winding path
 *   nav.block({ x: 1, z: 2, r: 0.6 });                    // a tree, a rock (or an outline)
 *   const gate = nav.block([[3,-1],[4,-1],[4,1],[3,1]]);  gate.on = false;   // opens the way
 *   const bridge = nav.ramp(a, b, 1.2);  bridge.on = false;                   // not there yet
 *   nav.link([0,0,0], [0,2,3], { kind: 'climb' });        // jump, ladder, ferry between two spots
 *
 * Draw the area where the FEET may be, about 0.3 m inside walls and edges. Pieces only have to touch or overlap, heights within
 * half a metre connect. Everything can be switched with `.on` at any time. Clicks always end up at the nearest reachable spot and
 * walking slides along edges, so a player can't get stuck; if the floor under someone disappears they are moved to the nearest one.
 */
import { len2, len3, type V2, type V3 } from '../kit/geo';

export type HeightFn = (x: number, z: number) => number;
export type LinkKind = 'hop' | 'climb' | 'ride';
export interface LinkOptions { kind?: LinkKind; seconds?: number; oneWay?: boolean; on?: boolean }

const STEP = 0.5;    // biggest step up or down between neighbouring spots
const BODY = 0.25;   // how close feet may come to a blocker
const CLEAR_MAX = 1.25;

/** Handle for a piece of floor, a blocker or a link: switch it with .on */
export class NavPiece {
  private _on: boolean;
  constructor(private nav: Nav, on: boolean) { this._on = on; }
  get on(): boolean { return this._on; }
  set on(v: boolean) { if (v !== this._on) { this._on = v; this.nav.touch(); } }
}
class Area extends NavPiece {
  x0 = Infinity; x1 = -Infinity; z0 = Infinity; z1 = -Infinity;
  constructor(nav: Nav, readonly poly: readonly V2[], readonly h: HeightFn, readonly plane: readonly [number, number, number] | null, on: boolean) {
    super(nav, on);
    for (const [x, z] of poly) { this.x0 = Math.min(this.x0, x); this.x1 = Math.max(this.x1, x); this.z0 = Math.min(this.z0, z); this.z1 = Math.max(this.z1, z); }
  }
  has(x: number, z: number): boolean { return x >= this.x0 && x <= this.x1 && z >= this.z0 && z <= this.z1 && inside(this.poly, x, z); }
}
class Block extends NavPiece {
  x0: number; x1: number; z0: number; z1: number;
  constructor(nav: Nav, readonly poly: readonly V2[] | null, readonly cx: number, readonly cz: number, readonly r: number, readonly y0: number, readonly y1: number, on: boolean) {
    super(nav, on);
    this.x0 = this.z0 = Infinity; this.x1 = this.z1 = -Infinity;
    if (poly) for (const [x, z] of poly) { this.x0 = Math.min(this.x0, x); this.x1 = Math.max(this.x1, x); this.z0 = Math.min(this.z0, z); this.z1 = Math.max(this.z1, z); }
    else { this.x0 = cx - r; this.x1 = cx + r; this.z0 = cz - r; this.z1 = cz + r; }
  }
}
export class NavLink extends NavPiece {
  /** Custom crossing: gets the walker and the direction; when it resolves the walker must be on the far side. */
  run: ((who: unknown, reverse: boolean) => Promise<void>) | null = null;
  na = -1; nb = -1;
  constructor(nav: Nav, readonly a: V3, readonly b: V3, readonly kind: LinkKind, readonly seconds: number, readonly oneWay: boolean, on: boolean) { super(nav, on); }
}

/** A walked route: points plus, for each point, the link that leads to it (0 = just walk, else ±(index + 1)). */
export class Path {
  pts = new Float32Array(3 * 256);
  via = new Int16Array(256);
  n = 0;
  add(x: number, y: number, z: number, via = 0): void {
    if (this.n * 3 + 3 > this.pts.length) { const p = new Float32Array(this.pts.length * 2); p.set(this.pts); this.pts = p; const v = new Int16Array(this.via.length * 2); v.set(this.via); this.via = v; }
    const i = this.n++ * 3; this.pts[i] = x; this.pts[i + 1] = y; this.pts[i + 2] = z; this.via[this.n - 1] = via;
  }
  length(): number { let s = 0; for (let i = 1; i < this.n; i++) s += len3(this.pts[i * 3] - this.pts[i * 3 - 3], this.pts[i * 3 + 1] - this.pts[i * 3 - 2], this.pts[i * 3 + 2] - this.pts[i * 3 - 1]); return s; }
}

type P3 = { x: number; y: number; z: number };

export class Nav {
  private areas: Area[] = [];
  private blocks: Block[] = [];
  readonly links: NavLink[] = [];
  // grid
  private ox = 0; private oz = 0; private W = 0; private H = 0;
  private head = new Int32Array(0);
  private next = new Int32Array(0);
  private cell_ = new Int32Array(0);
  private ny = new Float32Array(0);
  private na = new Int32Array(0);
  private ok = new Uint8Array(0);
  private clr = new Float32Array(0);
  private comp = new Int32Array(0);
  private linkAt = new Int32Array(0);
  private N = 0;
  private built = false;
  private dirty = true;
  // search memory, reused
  private g = new Float32Array(0); private f = new Float32Array(0); private from = new Int32Array(0); private via = new Int16Array(0);
  private seen = new Uint32Array(0); private shut = new Uint32Array(0); private heap = new Int32Array(0); private hn = 0; private q = 0;
  private chain = new Int32Array(1024);

  constructor(readonly cell = 0.25) {}

  // ---------------------------------------------------------------- authoring

  /** A floor. y is a height or a function of (x, z). */
  area(poly: readonly V2[], y: number | HeightFn = 0, o: { on?: boolean } = {}): NavPiece {
    const a = typeof y === 'number' ? new Area(this, poly, () => y, [0, 0, y], o.on ?? true) : new Area(this, poly, y, null, o.on ?? true);
    this.areas.push(a); this.built = false; this.dirty = true;
    return a;
  }
  /** A straight sloped strip: ramp, stairs, bridge. */
  ramp(a: V3, b: V3, width: number, o: { on?: boolean } = {}): NavPiece {
    const dx = b[0] - a[0], dz = b[2] - a[2], L = len2(dx, dz) || 1e-6, ux = dx / L, uz = dz / L, w = width / 2, e = 0.12; // overlap a little at both ends
    const px = -uz * w, pz = ux * w, ax = a[0] - ux * e, az = a[2] - uz * e, bx = b[0] + ux * e, bz = b[2] + uz * e;
    const s = (b[1] - a[1]) / L, pa = s * ux, pb = s * uz, pc = a[1] - pa * a[0] - pb * a[2], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]);
    const h: HeightFn = (x, z) => { const y = pa * x + pb * z + pc; return y < lo ? lo : y > hi ? hi : y; };
    const area = new Area(this, [[ax + px, az + pz], [ax - px, az - pz], [bx - px, bz - pz], [bx + px, bz + pz]], h, [pa, pb, pc], o.on ?? true);
    this.areas.push(area); this.built = false; this.dirty = true;
    return area;
  }
  /** A winding path along points, with round joints. One switch for the whole path. */
  path(pts: readonly V3[], width: number, o: { on?: boolean } = {}): NavPiece {
    const parts: NavPiece[] = [], ramps: Area[] = [];
    for (let i = 0; i + 1 < pts.length; i++) { const r = this.ramp(pts[i], pts[i + 1], width, o) as Area; ramps.push(r); parts.push(r); }
    for (let i = 1; i + 1 < pts.length; i++) {
      // The joint is as steep as what it joins: a flat disc on a slope would be a balcony, and whoever comes down walks out on it and is stuck.
      const p = pts[i], q = pts[i - 1], n = pts[i + 1], r = width / 2, l0 = len2(p[0] - q[0], p[2] - q[2]) || 1, l1 = len2(n[0] - p[0], n[2] - p[2]) || 1, tx = (p[0] - q[0]) / l0 + (n[0] - p[0]) / l1, tz = (p[2] - q[2]) / l0 + (n[2] - p[2]) / l1, before = ramps[i - 1], after = ramps[i];
      const h: HeightFn = q[1] === p[1] && n[1] === p[1] ? () => p[1] : (x, z) => ((x - p[0]) * tx + (z - p[2]) * tz < 0 ? before.h(x, z) : after.h(x, z));
      parts.push(this.area(Array.from({ length: 10 }, (_, k) => [p[0] + Math.cos((k / 10) * Math.PI * 2) * r, p[2] + Math.sin((k / 10) * Math.PI * 2) * r] as const), q[1] === p[1] && n[1] === p[1] ? p[1] : h, o));
    }
    const group = new NavPiece(this, o.on ?? true);
    Object.defineProperty(group, 'on', { get: () => parts[0].on, set: (v: boolean) => { for (const p of parts) p.on = v; } });
    return group;
  }
  /** Something in the way: a circle or an outline. y = [from, to] if it only stands on one storey. */
  block(shape: readonly V2[] | { x: number; z: number; r: number }, o: { on?: boolean; y?: readonly [number, number] } = {}): NavPiece {
    const y = o.y ?? [-1e9, 1e9], c = 'r' in shape ? shape : null;
    const b = new Block(this, c ? null : (shape as readonly V2[]), c?.x ?? 0, c?.z ?? 0, c?.r ?? 0, y[0], y[1], o.on ?? true);
    this.blocks.push(b); this.dirty = true;
    return b;
  }
  /** A way across that isn't walking. Both ends must lie on a floor. */
  link(a: V3, b: V3, o: LinkOptions = {}): NavLink {
    const l = new NavLink(this, a, b, o.kind ?? 'hop', o.seconds ?? Math.max(0.35, len3(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.22), o.oneWay ?? false, o.on ?? true);
    this.links.push(l); this.dirty = true;
    return l;
  }
  /** Something was switched: work it out again before the next question. */
  touch(): void { this.dirty = true; this.version++; }
  /** Goes up whenever the walkable world changed. */
  version = 0;
  get empty(): boolean { return this.areas.length === 0; }

  // ---------------------------------------------------------------- grid

  /** Rasterise. Called by the engine after build(); you never need to. */
  build(): void {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const a of this.areas) { x0 = Math.min(x0, a.x0); x1 = Math.max(x1, a.x1); z0 = Math.min(z0, a.z0); z1 = Math.max(z1, a.z1); }
    this.built = true; this.dirty = true;
    if (!this.areas.length) { this.N = 0; return; }
    const c = this.cell; this.ox = x0 - c; this.oz = z0 - c; this.W = Math.ceil((x1 - x0) / c) + 3; this.H = Math.ceil((z1 - z0) / c) + 3;
    this.head = new Int32Array(this.W * this.H).fill(-1);
    const next: number[] = [], cell: number[] = [], ny: number[] = [], na: number[] = [];
    this.areas.forEach((a, ai) => {
      const i0 = Math.floor((a.x0 - this.ox) / c), i1 = Math.ceil((a.x1 - this.ox) / c), j0 = Math.floor((a.z0 - this.oz) / c), j1 = Math.ceil((a.z1 - this.oz) / c);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = this.ox + (i + 0.5) * c, z = this.oz + (j + 0.5) * c;
        if (!a.has(x, z)) continue;
        const k = j * this.W + i; next.push(this.head[k]); cell.push(k); ny.push(a.h(x, z)); na.push(ai); this.head[k] = ny.length - 1;
      }
    });
    const N = (this.N = ny.length);
    this.next = Int32Array.from(next); this.cell_ = Int32Array.from(cell); this.ny = Float32Array.from(ny); this.na = Int32Array.from(na);
    this.ok = new Uint8Array(N); this.clr = new Float32Array(N); this.comp = new Int32Array(N); this.linkAt = new Int32Array(N);
    this.g = new Float32Array(N); this.f = new Float32Array(N); this.from = new Int32Array(N); this.via = new Int16Array(N); this.seen = new Uint32Array(N); this.shut = new Uint32Array(N); this.heap = new Int32Array(N + 1);
  }
  private X(n: number): number { return this.ox + ((this.cell_[n] % this.W) + 0.5) * this.cell; }
  private Z(n: number): number { return this.oz + (Math.floor(this.cell_[n] / this.W) + 0.5) * this.cell; }

  private ready(): boolean {
    if (!this.built) this.build();
    if (this.dirty) this.refresh();
    return this.N > 0;
  }
  private refresh(): void {
    this.dirty = false;
    const { N, ok, na, ny, clr, comp, W, cell_, head, next, cell: c } = this;
    for (let n = 0; n < N; n++) ok[n] = this.areas[na[n]].on ? 1 : 0;
    const R = BODY + 0.03;
    for (const b of this.blocks) {
      if (!b.on) continue;
      const i0 = Math.max(0, Math.floor((b.x0 - R - this.ox) / c)), i1 = Math.min(W - 1, Math.ceil((b.x1 + R - this.ox) / c)), j0 = Math.max(0, Math.floor((b.z0 - R - this.oz) / c)), j1 = Math.min(this.H - 1, Math.ceil((b.z1 + R - this.oz) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        let n = head[j * W + i];
        if (n < 0 || blockDist(b, this.ox + (i + 0.5) * c, this.oz + (j + 0.5) * c) >= R) continue;
        for (; n >= 0; n = next[n]) if (ny[n] >= b.y0 && ny[n] <= b.y1) ok[n] = 0;
      }
    }
    // Distance to the nearest edge, by flooding inwards.
    const fifo = this.heap; let h = 0, t = 0;
    for (let n = 0; n < N; n++) {
      clr[n] = CLEAR_MAX;
      if (!ok[n]) { clr[n] = 0; continue; }
      const k = cell_[n];
      if (this.at(k - 1, ny[n]) < 0 || this.at(k + 1, ny[n]) < 0 || this.at(k - W, ny[n]) < 0 || this.at(k + W, ny[n]) < 0) { clr[n] = c * 0.5; fifo[t++] = n; }
    }
    while (h < t) {
      const n = fifo[h++], k = cell_[n], d = clr[n] + c;
      if (d >= CLEAR_MAX) continue;
      for (let s = 0; s < 4; s++) for (let m = head[k + (s === 0 ? 1 : s === 1 ? -1 : s === 2 ? W : -W)]; m >= 0; m = next[m]) if (ok[m] && clr[m] > d && Math.abs(ny[m] - ny[n]) <= STEP) { clr[m] = d; if (t < fifo.length) fifo[t++] = m; }
    }
    // Which spots belong together?
    this.linkAt.fill(-1);
    this.links.forEach((l) => { l.na = l.on ? this.near(l.a[0], l.a[1], l.a[2], -1) : -1; l.nb = l.on ? this.near(l.b[0], l.b[1], l.b[2], -1) : -1; });
    comp.fill(0); let id = 0;
    for (let s = 0; s < N; s++) {
      if (!ok[s] || comp[s]) continue;
      id++; h = 0; t = 0; fifo[t++] = s; comp[s] = id;
      while (h < t) {
        const n = fifo[h++], k = cell_[n];
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx || dz) for (let m = head[k + dz * W + dx]; m >= 0; m = next[m]) if (ok[m] && !comp[m] && Math.abs(ny[m] - ny[n]) <= STEP) { comp[m] = id; fifo[t++] = m; }
        for (let i = 0; i < this.links.length; i++) { const l = this.links[i]; if (l.na < 0 || l.nb < 0) continue; if (l.na === n && !comp[l.nb]) { comp[l.nb] = id; fifo[t++] = l.nb; } if (l.nb === n && !l.oneWay && !comp[l.na]) { comp[l.na] = id; fifo[t++] = l.na; } }
      }
    }
    this.links.forEach((l, i) => { if (l.na >= 0 && l.nb >= 0) { this.linkAt[l.na] = i; this.linkAt[l.nb] = i; } });
  }
  /** Usable spot in a cell at about height y (the highest one within a step), or -1. */
  private at(k: number, y: number): number {
    let best = -1;
    for (let n = this.head[k]; n >= 0; n = this.next[n]) if (this.ok[n] && Math.abs(this.ny[n] - y) <= STEP && (best < 0 || this.ny[n] > this.ny[best])) best = n;
    return best;
  }
  private cellOf(x: number, z: number): number {
    const i = Math.floor((x - this.ox) / this.cell), j = Math.floor((z - this.oz) / this.cell);
    return i < 1 || j < 1 || i >= this.W - 1 || j >= this.H - 1 ? -1 : j * this.W + i;
  }
  /** Nearest usable spot to a point; comp > 0 restricts it to spots connected with each other. */
  private near(x: number, y: number, z: number, comp: number): number {
    const { W, H, head, next, ok, ny, cell: c } = this;
    const ci = Math.floor((x - this.ox) / c), cj = Math.floor((z - this.oz) / c);
    let best = -1, bd = Infinity;
    const maxR = Math.max(W, H, Math.abs(ci) + W, Math.abs(cj) + H);
    for (let r = 0; r <= maxR; r++) {
      if (best >= 0 && (r - 1) * c > Math.sqrt(bd)) break;
      const j0 = cj - r, j1 = cj + r, i0 = ci - r, i1 = ci + r;
      if (r > 0 && j0 < 0 && i0 < 0 && j1 >= H && i1 >= W) break;
      for (let j = Math.max(0, j0); j <= Math.min(H - 1, j1); j++) {
        const edge = j === j0 || j === j1;
        for (let i = edge ? Math.max(0, i0) : i0; i <= Math.min(W - 1, i1); i += edge || r === 0 ? 1 : 2 * r) {
          if (i < 0) continue;
          for (let n = head[j * W + i]; n >= 0; n = next[n]) {
            if (!ok[n] || (comp > 0 && this.comp[n] !== comp)) continue;
            const dx = this.ox + (i + 0.5) * c - x, dz = this.oz + (j + 0.5) * c - z, dy = (ny[n] - y) * 2, d = dx * dx + dz * dz + dy * dy;
            if (d < bd) { bd = d; best = n; }
          }
        }
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- questions

  /** Height of the floor under (x, z) near height y; NaN if there is none. */
  height(x: number, z: number, y = 0, reach = STEP + 0.1): number {
    let best = NaN;
    for (let i = 0; i < this.areas.length; i++) { const a = this.areas[i]; if (a.on && a.has(x, z)) { const h = a.h(x, z); if (Math.abs(h - y) <= reach && !(h < best)) best = h; } }
    return best;
  }
  /** The floor at (x, z), whichever storey is nearest to height y; NaN if there is none. */
  level(x: number, z: number, y: number): number {
    let best = NaN;
    for (let i = 0; i < this.areas.length; i++) { const a = this.areas[i]; if (a.on && a.has(x, z)) { const h = a.h(x, z); if (!(Math.abs(h - y) >= Math.abs(best - y))) best = h; } }
    return best;
  }
  /** Can feet be exactly here? */
  free(x: number, z: number, y: number): boolean {
    if (Number.isNaN(this.height(x, z, y))) return false;
    for (let i = 0; i < this.blocks.length; i++) { const b = this.blocks[i]; if (b.on && y >= b.y0 && y <= b.y1 && blockDist(b, x, z) < BODY - 0.02) return false; }
    return true;
  }
  /** Some usable spot with at least `room` metres (up to 1.2) of floor around it. u = 0..1 says which one. */
  some(u: number, room: number, out: P3): boolean {
    if (!this.ready()) return false;
    for (let k = 0, n = Math.floor(u * this.N) % this.N; k < 90; k++, n = (n + 7) % this.N) if (this.ok[n] && this.clr[n] >= room) { out.x = this.X(n); out.y = this.ny[n]; out.z = this.Z(n); return true; }
    return false;
  }
  /** Moves p to the closest usable spot, reachable from `from` if given. False when there is no floor at all. */
  snap(p: P3, from?: P3): boolean {
    if (!this.ready()) return false;
    const comp = from ? this.compAt(from) : -1;
    const h = this.height(p.x, p.z, p.y);
    if (!Number.isNaN(h) && this.free(p.x, p.z, h)) { const n = this.near(p.x, h, p.z, comp); if (n >= 0 && Math.abs(this.X(n) - p.x) <= this.cell * 1.5 && Math.abs(this.Z(n) - p.z) <= this.cell * 1.5) { p.y = h; return true; } }
    const n = this.near(p.x, p.y, p.z, comp);
    if (n < 0) return false;
    p.x = this.X(n); p.z = this.Z(n); p.y = this.ny[n];
    return true;
  }
  private compAt(p: P3): number { const n = this.near(p.x, p.y, p.z, -1); return n < 0 ? -1 : this.comp[n]; }
  /** Is b connected with a? */
  connected(a: P3, b: P3): boolean {
    if (!this.ready()) return false;
    const n = this.near(b.x, b.y, b.z, -1);
    return n >= 0 && this.comp[n] === this.compAt(a) && len2(this.X(n) - b.x, this.Z(n) - b.z) < 0.8;
  }

  /** Where does a ray from the camera touch the floor? Always answers with a reachable spot, even for clicks on walls or sky. */
  pick(o: P3, d: P3, from: P3, out: P3): boolean {
    if (!this.ready()) return false;
    let bt = Infinity;
    for (const a of this.areas) {
      if (!a.on || Math.abs(d.y) < 1e-4) continue;
      let t: number;
      if (a.plane) { const [A, B, C] = a.plane, den = d.y - A * d.x - B * d.z; if (Math.abs(den) < 1e-5) continue; t = (A * o.x + B * o.z + C - o.y) / den; } else {
        t = (a.h((a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2) - o.y) / d.y;
        for (let i = 0; i < 8; i++) t += ((a.h(o.x + d.x * t, o.z + d.z * t) - o.y) / d.y - t) * 0.8;
        if (Math.abs(a.h(o.x + d.x * t, o.z + d.z * t) - (o.y + d.y * t)) > 0.15) continue;
      }
      if (t > 0 && t < bt && a.has(o.x + d.x * t, o.z + d.z * t)) bt = t;
    }
    if (bt < Infinity) { out.x = o.x + d.x * bt; out.y = o.y + d.y * bt; out.z = o.z + d.z * bt; return this.snap(out, from); }
    // Not on any floor (a wall, the far bank, a mountain, the sky): the reachable spot that lies nearest to the pointer in the PICTURE. Nearest to the line
    // of sight in metres would be the spot next to the lens for everything above the horizon, and she would walk towards us, away from what was clicked.
    // Up and down counts half: whoever points at a mountain means "that way", not "as high up in the picture as you can get".
    const comp = this.compAt(from), rl = len2(d.x, d.z) || 1, rx = -d.z / rl, rz = d.x / rl; let best = -1, bd = Infinity;
    for (let n = 0; n < this.N; n++) {
      if (!this.ok[n] || this.comp[n] !== comp) continue;
      const x = this.X(n) - o.x, y = this.ny[n] - o.y, z = this.Z(n) - o.z, t = x * d.x + y * d.y + z * d.z, l = x * x + y * y + z * z, a = x * rx + z * rz;
      const e = t < 0.1 ? 1e6 + l : (a * a + Math.max(0, l - t * t - a * a) * 0.25) / (t * t); // (behind the lens: only if there is nothing else)
      if (e < bd) { bd = e; best = n; }
    }
    if (best < 0) return false;
    out.x = this.X(best); out.y = this.ny[best]; out.z = this.Z(best);
    return true;
  }

  /** Shortest comfortable way from a to b (or to the reachable spot nearest to b). */
  find(a: P3, b: P3, out: Path): boolean {
    out.n = 0;
    if (!this.ready()) return false;
    const s = this.near(a.x, a.y, a.z, -1);
    if (s < 0) return false;
    const e = this.near(b.x, b.y, b.z, this.comp[s]);
    if (e < 0) return false;
    const hb = this.height(b.x, b.z, this.ny[e]), exact = !Number.isNaN(hb) && this.free(b.x, b.z, hb) && len2(this.X(e) - b.x, this.Z(e) - b.z) <= this.cell * 1.5;
    const ex = exact ? b.x : this.X(e), ez = exact ? b.z : this.Z(e), ey = exact ? hb : this.ny[e];
    out.add(a.x, a.y, a.z);
    if (s !== e && !this.clearLine(a.x, a.y, a.z, ex, ey, ez)) {
      if (!this.astar(s, e)) return false;
      // Walk back from the goal.
      let n = 0; for (let k = e; k !== s; k = this.from[k]) { if (n + 1 >= this.chain.length) { const c = new Int32Array(this.chain.length * 2); c.set(this.chain); this.chain = c; } this.chain[n++] = k; }
      this.chain[n] = s;
      // Pull the string tight: from each corner go as far as the way is clear.
      let i = n, px = a.x, py = a.y, pz = a.z;
      while (i > 0) {
        const v = this.via[this.chain[i - 1]];
        if (v) {
          const l = this.links[Math.abs(v) - 1], p = v > 0 ? l.a : l.b, q = v > 0 ? l.b : l.a;
          out.add(p[0], p[1], p[2]); out.add(q[0], q[1], q[2], v);
          i--; px = q[0]; py = q[1]; pz = q[2];
          continue;
        }
        let j = i - 1;
        while (j > 0 && !this.via[this.chain[j - 1]] && this.clearLine(px, py, pz, this.X(this.chain[j - 1]), this.ny[this.chain[j - 1]], this.Z(this.chain[j - 1]))) j--;
        const c = this.chain[j];
        if (j > 0) { px = this.X(c); py = this.ny[c]; pz = this.Z(c); out.add(px, py, pz); }
        i = j;
      }
    }
    out.add(ex, ey, ez);
    return true;
  }
  /** Straight line on the floor without coming too close to an edge, ending on the right storey? */
  private clearLine(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const dx = bx - ax, dz = bz - az, L = len2(dx, dz), n = Math.ceil(L / (this.cell * 0.5));
    if (n > 400) return false;
    let y = ay;
    const ka = this.cellOf(ax, az), kb = this.cellOf(bx, bz), na = ka < 0 ? -1 : this.at(ka, ay);
    let need = 0.3;
    if (na >= 0) need = Math.min(need, this.clr[na]);
    if (kb >= 0) for (let m = this.head[kb]; m >= 0; m = this.next[m]) if (this.ok[m]) need = Math.min(need, this.clr[m]);
    for (let i = 1; i <= n; i++) {
      const t = i / n, k = this.cellOf(ax + dx * t, az + dz * t);
      if (k < 0) return false;
      const m = this.at(k, y);
      if (m < 0 || this.clr[m] < need - 1e-3) return false;
      y = this.ny[m];
    }
    return Math.abs(y - by) <= STEP;
  }
  private astar(s: number, e: number): boolean {
    const { W, head, next, ok, ny, clr, cell_, g, f, from, via, seen, shut, cell: c } = this;
    const q = ++this.q, ex = this.X(e), ez = this.Z(e), ey = ny[e];
    const H = (n: number) => { const dx = Math.abs(this.X(n) - ex), dz = Math.abs(this.Z(n) - ez), dy = Math.abs(ny[n] - ey); return (Math.max(dx, dz) + 0.4142 * Math.min(dx, dz) + dy * 0.3) * (this.links.length ? 0.6 : 1); };
    this.hn = 0; g[s] = 0; f[s] = H(s); from[s] = s; via[s] = 0; seen[s] = q; this.push(s);
    while (this.hn > 0) {
      const n = this.pop();
      if (n === e) return true;
      if (shut[n] === q) continue;
      shut[n] = q;
      const k = cell_[n], y = ny[n];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        if (dx && dz && (this.at(k + dx, y) < 0 || this.at(k + dz * W, y) < 0)) continue; // no cutting corners
        for (let m = head[k + dz * W + dx]; m >= 0; m = next[m]) {
          if (!ok[m] || shut[m] === q) continue;
          const dy = Math.abs(ny[m] - y);
          if (dy > STEP) continue;
          const w = g[n] + (dx && dz ? 1.4142 : 1) * c * (1 + 1.4 * Math.max(0, 1 - clr[m] / 0.6)) + dy * 0.3;
          if (seen[m] === q && w >= g[m]) continue;
          seen[m] = q; g[m] = w; f[m] = w + H(m); from[m] = n; via[m] = 0; this.push(m);
        }
      }
      if (this.linkAt[n] >= 0) for (let i = 0; i < this.links.length; i++) {
        const l = this.links[i]; if (l.na < 0 || l.nb < 0) continue;
        const m = l.na === n ? l.nb : l.nb === n && !l.oneWay ? l.na : -1;
        if (m < 0 || shut[m] === q) continue;
        const w = g[n] + 0.5 + len3(l.a[0] - l.b[0], l.a[1] - l.b[1], l.a[2] - l.b[2]) * 0.8;
        if (seen[m] === q && w >= g[m]) continue;
        seen[m] = q; g[m] = w; f[m] = w + H(m); from[m] = n; via[m] = l.na === n ? i + 1 : -(i + 1); this.push(m);
      }
    }
    return false;
  }
  private push(n: number): void {
    if (this.hn + 1 >= this.heap.length) { const h = new Int32Array(this.heap.length * 2); h.set(this.heap); this.heap = h; }
    const { heap, f } = this; let i = this.hn++;
    while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[n]) break; heap[i] = heap[p]; i = p; }
    heap[i] = n;
  }
  private pop(): number {
    const { heap, f } = this, top = heap[0], n = heap[--this.hn]; let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= this.hn) break; if (c + 1 < this.hn && f[heap[c + 1]] < f[heap[c]]) c++; if (f[heap[c]] >= f[n]) break; heap[i] = heap[c]; i = c; }
    heap[i] = n;
    return top;
  }

  // ---------------------------------------------------------------- walking

  /** Moves p by (dx, dz), sliding along edges and around blockers. Returns how far it really went. */
  move(p: P3, dx: number, dz: number): number {
    const want = len2(dx, dz);
    if (want < 1e-7 || !this.ready()) return 0;
    let x = p.x + dx, z = p.z + dz;
    for (let it = 0; it < 4; it++) {
      let touched = false;
      if (Number.isNaN(this.height(x, z, p.y))) {
        // Off the floor: go to the closest point of the floor instead. That is what makes it slide.
        let bx = 0, bz = 0, bd = Infinity;
        for (const a of this.areas) {
          if (!a.on || x < a.x0 - 0.6 || x > a.x1 + 0.6 || z < a.z0 - 0.6 || z > a.z1 + 0.6) continue;
          closest(a.poly, x, z);
          const d = (C.x - x) ** 2 + (C.z - z) ** 2;
          if (d < bd) { // a hair inside, so the point counts as on the floor
            const gx = (a.x0 + a.x1) / 2 - C.x, gz = (a.z0 + a.z1) / 2 - C.z, l = len2(gx, gz) || 1; let qx = C.x + (gx / l) * 2e-3, qz = C.z + (gz / l) * 2e-3;
            if (!a.has(qx, qz)) { const vx = C.x - x, vz = C.z - z, k = len2(vx, vz); if (k > 1e-7) { qx = C.x + (vx / k) * 2e-3; qz = C.z + (vz / k) * 2e-3; } } // (a floor that bends round something has its middle outside: on the inner edge of the ledge in I-4 she stood still and thought she had arrived)
            const h = a.h(qx, qz);
            if (Math.abs(h - p.y) <= STEP + 0.1) { bd = d; bx = qx; bz = qz; }
          }
        }
        if (bd > (want * 1.5 + 0.03) ** 2) return 0;
        x = bx; z = bz; touched = true;
      }
      for (const b of this.blocks) {
        if (!b.on || p.y < b.y0 || p.y > b.y1 || x < b.x0 - BODY || x > b.x1 + BODY || z < b.z0 - BODY || z > b.z1 + BODY) continue;
        const d = blockDist(b, x, z);
        if (d >= BODY - 1e-4) continue;
        // Push out along the way to the nearest side.
        if (b.poly) { closest(b.poly, x, z); let ux = x - C.x, uz = z - C.z; const l = len2(ux, uz); if (l < 1e-6) continue; const s = d < 0 ? -1 : 1; ux = (ux / l) * s; uz = (uz / l) * s; x = C.x + ux * BODY; z = C.z + uz * BODY; }
        else { let ux = x - b.cx, uz = z - b.cz; const l = len2(ux, uz) || 1; ux /= l; uz /= l; x = b.cx + ux * (b.r + BODY); z = b.cz + uz * (b.r + BODY); }
        touched = true;
      }
      if (!touched) break;
    }
    const h = this.height(x, z, p.y);
    if (Number.isNaN(h) || !this.free(x, z, h)) return 0;
    const went = len2(x - p.x, z - p.z);
    if (went > want * 1.6 + 0.02) return 0;
    p.x = x; p.z = z; p.y = h;
    return went;
  }
  /** For debugging: outlines and links. */
  dump(): { areas: { poly: readonly V2[]; on: boolean }[]; blocks: number; links: number; spots: number } {
    this.ready();
    return { areas: this.areas.map((a) => ({ poly: a.poly, on: a.on })), blocks: this.blocks.length, links: this.links.length, spots: this.N };
  }
}

function inside(p: readonly V2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
}
const C = { x: 0, z: 0 };
/** Closest point on an outline, written into C. */
function closest(p: readonly V2[], x: number, z: number): void {
  let bd = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][0], az = p[j][1], ex = p[i][0] - ax, ez = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), cx = ax + ex * t, cz = az + ez * t, d = (cx - x) ** 2 + (cz - z) ** 2;
    if (d < bd) { bd = d; C.x = cx; C.z = cz; }
  }
}
/** Distance to a blocker, negative inside. */
function blockDist(b: Block, x: number, z: number): number {
  if (!b.poly) return len2(x - b.cx, z - b.cz) - b.r;
  closest(b.poly, x, z);
  const d = len2(C.x - x, C.z - z);
  return inside(b.poly, x, z) ? -d : d;
}
