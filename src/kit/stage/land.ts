/**
 * Ground masses: a floor with an edge you can read from far away.
 *
 *   const hill = land(g, [[-9, 5], [1, 6], [6, 2, '!'], [2, -4], [-8, -5]], { y: 1.4, side: 'rock' });
 *   hill.height(x, z)   hill.walk (where feet may go)   hill.outline   hill.on(2, 1) -> [2, y, 1]
 *
 * One mass = one flat colour shape on top + one shaded shape for its side. That contrast is what makes a picture readable
 * at the size of a stamp, so prefer a few big masses at clearly different heights (0.6 m and more) to one bumpy terrain.
 */
import { Geo, clamp, fbm2, hash3, inPoly, len2, lerp, mix, noise3, smoothstep, type Col, type Part, type V2, type V3 } from '../geo';
import { ShapeUtils, Vector2 } from 'three';
import { area, cells, distTo, inset, normals, outline, type Pt } from './shape';
import { INK } from '../../core/look-palette';
import { PAL, type Palette } from './palette';

/** What an edge looks like. 'none' = nothing (the ground goes on under something else). */
export type Side = 'rock' | 'wall' | 'bank' | 'cut' | 'shore' | 'none';

export interface LandOpts {
  /** Height of the top. Default 0. */
  y?: number;
  /** How far the side reaches down, metres. Default 3. */
  drop?: number;
  /** Default 'rock'. A function gives different edges to different places. */
  side?: Side | ((x: number, z: number) => Side);
  /** Gentle unevenness of the top in metres. Default 0.05. */
  relief?: number;
  /** Your own height above y, e.g. a mound. Added to the relief. */
  bump?: (x: number, z: number) => number;
  /** [x, z] direction towards the viewer: edges that look away from it are left out. Stage sets it from its shot. */
  view?: V2;
  word?: number;
  pal?: Palette;
  /** Colour of the top, and of the patches in it. */
  color?: Col;
  color2?: Col;
  sideColor?: Col;
  /** Last word on the colour of the top. */
  tint?: (x: number, z: number, c: Col) => Col | void;
  /** Size of the cells the top is cut into. Default 1.1. Bigger = fewer triangles. */
  cell?: number;
  /** Edge detail: distance between outline points. Default 0.5. */
  step?: number;
  /** Feet stay this far from the edge. Default 0.35. */
  margin?: number;
  /** Places where the side stays plain because stairs or a bridge arrive there. Stage fills this in by itself. */
  notches?: Notch[];
  /** An ink line along the top edge. Default true, except for banks and shores. */
  line?: boolean;
  /** Side 'wall': joints are only washed in, without ink round every stone. For big walls that stand behind somebody: a mass, not a pattern. */
  calm?: boolean;
  seed?: number;
}
export interface Notch { x: number; z: number; r: number }
export interface Land {
  y: number;
  drop: number;
  outline: V2[];
  /** Where feet may be. */
  walk: V2[];
  height(x: number, z: number): number;
  contains(x: number, z: number): boolean;
  on(x: number, z: number): V3;
  /** Outline id of the top: paint with it and no ink line is drawn against the ground. */
  id: number;
  notches: Notch[];
  /** Makes the mesh. Stage calls it at the end; `land()` calls it at once. */
  draw(g: Geo): Part;
}

/** A ground mass, drawn at once. */
export function land(g: Geo, pts: readonly Pt[], o: LandOpts = {}): Land { const l = landShape(pts, o, g.newId()); l.draw(g); return l; }
/** The plan of a ground mass: heights, outline and walkable part. Nothing is drawn until draw(g). */
export function landShape(pts: readonly Pt[], o: LandOpts = {}, id = 200): Land {
  const P = (o.pal ?? PAL.autumn).ground, seed = o.seed ?? Math.round(pts[0][0] * 7 + pts[0][1] * 13 + 40), y = o.y ?? 0, drop = o.drop ?? 3, rel = o.relief ?? 0.05, word = o.word ?? 0;
  const line = outline(pts, o.step ?? 0.5), nor = normals(line), n = line.length;
  const height = (x: number, z: number) => y + (rel ? fbm2(x * 0.21, z * 0.21, 2, seed) * rel : 0) + (o.bump ? o.bump(x, z) : 0);
  const sideAt = typeof o.side === 'function' ? o.side : () => (o.side as Side | undefined) ?? 'rock';
  const kinds = line.map((p, i): Side => (o.view && nor[i][0] * o.view[0] + nor[i][1] * o.view[1] < -0.45 ? 'none' : sideAt(p[0], p[1]))), soft = kinds.every((k) => k === 'bank' || k === 'shore' || k === 'none'), lined = o.line ?? !soft;

  const topId = id, notches = o.notches ?? [], draw = (g: Geo) => g.group(() => {
    // --- top
    const c1 = o.color ?? P.turf, c2 = o.color2 ?? P.turf2;
    const s = g.begin({ color: c1, kind: 'ground', line: 'thin', word, id: topId }), at = new Map<number, number>();
    const vert = (p: V2) => {
      const k = Math.round(p[0] * 256) * 65536 + Math.round(p[1] * 256); let v = at.get(k);
      if (v === undefined) {
        const x = p[0], z = p[1], e = distTo(line, x, z), h = height(x, z);
        v = g.v(x, h, z); at.set(k, v);
        // Two washes that never quite mix, a little worn along the edge.
        const w = smoothstep(-0.05, 0.4, fbm2(x * 0.13 + 7, z * 0.17, 3, seed + 5)), c = mix(mix(c1, c2, w), P.moss, 0.35 * (1 - smoothstep(0.1, 0.9, e)) * smoothstep(0, 0.3, noise3(x * 0.5, 1, z * 0.5, seed)));
        const t = o.tint?.(x, z, c); paint(g, v, t ?? c, lerp(0.86, 1, smoothstep(0, 0.6, e)));
      }
      return v;
    };
    for (const q of cells(line, o.cell ?? 1.1)) {
      const v = q.map(vert);
      if (q.length === 4) { const flip = (v[0] + v[1]) & 1; const up = area(q) < 0; const f = (a: number, b: number, c: number) => { if (up) g.t(a, b, c); else g.t(a, c, b); }; if (flip) { f(v[0], v[1], v[2]); f(v[0], v[2], v[3]); } else { f(v[0], v[1], v[3]); f(v[1], v[2], v[3]); } continue; }
      for (const [a, b, c] of ShapeUtils.triangulateShape(q.map((p) => new Vector2(p[0], p[1])), [])) { const k = area([q[a], q[b], q[c]]); if (Math.abs(k) > 1e-7) { if (k < 0) g.t(v[a], v[b], v[c]); else g.t(v[a], v[c], v[b]); } }
    }
    g.end(s);
    // --- sides, one run per kind
    let i0 = 0; while (i0 < n && kinds[i0] === kinds[(i0 + n - 1) % n]) i0++;
    if (i0 === n) i0 = 0;
    for (let k = 0; k < n;) {
      const a = (i0 + k) % n, kind = kinds[a]; let m = 1; while (k + m < n && kinds[(a + m) % n] === kind) m++;
      const whole = m === n, idx = Array.from({ length: m + 1 }, (_, i) => (a + i) % n);
      const run: Run = { p: idx.map((i) => line[i]), n: idx.map((i) => nor[i]), h: idx.map((i) => height(line[i][0], line[i][1])), closed: whole, bottom: y - drop, drop, seed: seed + a, word, P, color: o.sideColor, topId: lined ? undefined : topId, turf: c1, notches, calm: o.calm };
      if (kind === 'rock') rockFace(g, run); else if (kind === 'wall') wallFace(g, run); else if (kind === 'bank') slope(g, run, 0.95, P.turf2, mix(P.earth, P.rock, 0.45)); else if (kind === 'shore') slope(g, run, 3.2, P.sand, P.bed); else if (kind === 'cut') slope(g, run, 0.12, mix(P.earth, P.rock, 0.35), mix(P.earth, P.rock2, 0.6));
      k += m;
    }
  });
  return { y, drop, outline: line, walk: inset(line, o.margin ?? 0.35), height, contains: (x, z) => inPoly(line, x, z), on: (x, z) => [x, height(x, z), z], id: topId, notches, draw };
}
const b255 = (x: number) => Math.round(clamp(x, 0, 1) * 255);
/** Colour and shade of one vertex. */
export function paint(g: Geo, v: number, c: Col, shade = 1): void { const q = mix(c, c, 0), i = v * 4; g.col[i] = b255(q[0]); g.col[i + 1] = b255(q[1]); g.col[i + 2] = b255(q[2]); g.col[i + 3] = b255(shade); }

/** A stretch of edge, left to right as seen from outside. */
export interface Run { p: V2[]; n: V2[]; h: number[]; closed: boolean; bottom: number; drop: number; seed: number; word: number; P: Palette['ground']; color?: Col | undefined; /** set = melts into this object, no line at the edge */ topId?: number | undefined; turf: Col; notches?: readonly Notch[]; /** see LandOpts.calm */ calm?: boolean | undefined }

/** Chiselled rock: leaning blocks with cracks between them, ledges with moss, darker towards the foot. Every block has its own ink line. */
export function rockFace(g: Geo, r: Run): Part {
  const m = r.p.length, end = r.closed ? m - 1 : m, D = r.drop, hi0 = r.color ?? r.P.rock, h = (a: number, b: number, c: number) => hash3(a, b, c, r.seed);
  const block: number[] = [], start: number[] = []; for (let i = 0, k = 0; i < end; k++) { const w = 2 + Math.floor(h(k, 1, 1) * 3.4); start.push(i); for (let j = 0; j < w && i < end; j++, i++) block.push(k); }
  const level = clamp(Math.round(D / 1.25), 1, 4), reach = Math.min(1, D / 1.6), calm = (x: number, z: number) => { let q = 1; for (const c of r.notches ?? []) q = Math.min(q, smoothstep(c.r * 0.8, c.r + 0.9, len2(x - c.x, z - c.z))); return q; };
  return g.group(() => {
    const spot = (i: number, k: number) => { // offsets of one column of block k: [down, out, colour, shade][]
      const j = i % m, [x, z] = r.p[j], quiet = calm(x, z), edge = (r.closed ? 1 : Math.min(1, i / 1.5, (end - 1 - i) / 1.5)) * quiet, tone = 0.84 + 0.3 * h(k, 21, 0), hi = mix(hi0, r.P.rock2, 0.55 * h(k, 22, 0)), lo = mix(hi, r.P.rock2, 0.8);
      const push = (0.04 + 0.85 * h(k, 2, 0) ** 1.4) * reach, skew = (h(k, 3, 0) - 0.5) * 0.6 * reach, u = i - start[k], brk = 0.06 + 0.4 * h(k, 4, 0) * reach, out: [number, number, Col, number][] = [];
      const V = (down: number, o: number, c: Col, sh: number) => out.push([Math.max(0, down), Math.max(0.01, o) * edge, c, sh * tone]);
      V(0, 0, mix(hi, r.turf, 0.5), 1); V(brk + u * skew * 0.12, push * 0.8 + u * 0.05, mix(hi, r.turf, 0.1), 0.92);
      let o = push + 0.04 + u * skew * 0.4;
      for (let q = 1; q <= level; q++) {
        const at = Math.min(D - 0.1 - (level - q) * 0.08, D * ((q - 0.3) / level) * (0.74 + 0.52 * h(k, q, 7)) + 0.14 + u * skew * 0.4), t = at / D, ledge = Math.max(0, h(k, q, 9) - 0.2) * 0.95 * reach;
        V(at, o, mix(hi, lo, t * 0.8), lerp(0.98, 0.66, t)); V(at + 0.04 + ledge * 0.12, o + ledge, mix(mix(hi, lo, t), r.P.moss, ledge > 0.1 ? 0.4 : 0.05), lerp(1.05, 0.85, t));
        o += ledge + 0.06 + 0.12 * h(k, q, 11);
      }
      V(D, o + 0.1, lo, 0.4);
      return out;
    };
    const put = (i: number, col: [number, number, Col, number][], shade = 1) => { const j = i % m, [x, z] = r.p[j], [nx, nz] = r.n[j]; return col.map(([down, o, c, sh]) => { const v = g.v(x + nx * o, r.h[j] - down, z + nz * o); paint(g, v, c, sh * shade); return v; }); };
    const join = (a: number[], b: number[], f: number) => { for (let k = 0; k + 1 < a.length; k++) if ((f + k) & 1) { g.t(a[k + 1], b[k + 1], b[k]); g.t(a[k + 1], b[k], a[k]); } else { g.t(a[k + 1], b[k + 1], a[k]); g.t(b[k + 1], b[k], a[k]); } };
    const count = start.length;
    for (let k = 0; k < count; k++) {
      const i0 = start[k], i1 = k + 1 < count ? start[k + 1] : r.closed ? m - 1 : end - 1; if (i1 <= i0) continue;
      let s = g.begin({ kind: 'rock', word: r.word, color: hi0 }), prev: number[] | null = null;
      for (let i = i0; i <= i1; i++) { const c = put(i, spot(i, k)); if (prev) join(prev, c, i); prev = c; }
      g.end(s).smooth(18);
      // The crack: this block's last column to the next block's first one.
      const next = k + 1 < count ? k + 1 : r.closed ? 0 : -1; if (next < 0) continue;
      s = g.begin({ kind: 'rock', word: r.word, color: hi0 }); join(put(i1, spot(i1, k), 0.55), put(i1, spot(next === 0 ? 0 : i1, next), 0.55), 0); g.end(s).smooth(18);
    }
  });
}

/** Fitted dry stone, no two alike: joints wander, big stones span two courses, small ones fill in. */
export function wallFace(g: Geo, r: Run, o: { /** a full ink line round every stone. Default false: joints are drawn as thin creases */ joints?: boolean } = {}): Part {
  const S = [0]; for (let i = 1; i < r.p.length; i++) S.push(S[i - 1] + len2(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]));
  const L = S[S.length - 1], D = r.drop, base = r.color ?? r.P.stone, batter = 0.18, h = (a: number, b: number, c: number) => hash3(a, b, c, r.seed);
  const at = (u: number, down: number, out: number): V3 => { let i = 0; const q = clamp(u, 0, L); while (i < S.length - 2 && S[i + 1] < q) i++; const f = S[i + 1] > S[i] ? (q - S[i]) / (S[i + 1] - S[i]) : 0, a = r.p[i], b = r.p[i + 1], na = r.n[i], nb = r.n[i + 1], w = out + (down / D) * batter * Math.min(D, 2.5); return [lerp(a[0], b[0], f) + lerp(na[0], nb[0], f) * w, lerp(r.h[i], r.h[i + 1], f) - down, lerp(a[1], b[1], f) + lerp(na[1], nb[1], f) * w]; };
  return g.group(() => {
    const one = o.joints ? undefined : g.newId(), core = g.begin(r.calm ? { kind: 'stone', word: r.word, color: mix(r.P.rock2, INK.sumi, 0.30), shade: 0.45, id: one } : { kind: 'stone', word: r.word, color: mix(r.P.rock2, INK.sumi, 0.4), shade: 0.3 }), K = Math.max(1, Math.ceil(L / 0.7));
    let pa = g.v(...at(0, 0.02, -0.02)), pb = g.v(...at(0, D, -0.02));
    for (let k = 1; k <= K; k++) { const u = (k / K) * L, a = g.v(...at(u, 0.02, -0.02)), b = g.v(...at(u, D, -0.02)); g.t(pb, b, a); g.t(pb, a, pa); pa = a; pb = b; }
    g.end(core);
    const capH = 0.17, n = Math.max(1, Math.round((D - capH) / 0.46)), rowH = (D - capH) / n;
    // Height of joint number j at u: the lines between the courses wander.
    const joint = (j: number, u: number) => (j <= 0 ? capH : j >= n ? D : capH + j * rowH + noise3(u * 0.55, j * 3.7, 0.5, r.seed) * rowH * 0.42);
    const stone = (corners: [number, number][], out: number, c: Col, sh: number, cap: boolean) => {
      const cx = corners.reduce((q, p) => q + p[0], 0) / corners.length, cy = corners.reduce((q, p) => q + p[1], 0) / corners.length, m = corners.length;
      const ring = (k: number, w: number) => corners.map(([a, b]) => { const dx = cx - a, dy = cy - b, l = len2(dx, dy) || 1, q = Math.min(k, l * 0.4) / l; return g.v(...at(a + dx * q, cap && b < 0.02 ? 0 : b + dy * q, w)); });
      const s = g.begin({ kind: 'stone', word: r.word, color: c, shade: sh, id: one }), back = ring(0.014, -0.02), face = ring(0.05, out);
      for (let e = 0; e < m; e++) { const f = (e + 1) % m; g.q(back[e], back[f], face[f], face[e]); }
      for (let e = 1; e + 1 < m; e++) g.t(face[0], face[e], face[e + 1]);
      g.end(s).smooth(30);
    };
    const tone = (a: number, b: number, down: number): Col => mix(mix(mix(base, r.P.stone2, h(a, b, 13) * (r.calm ? 0.55 : 1)), r.P.moss, r.calm ? (h(a, b, 17) > 0.88 ? 0.24 : 0) : h(a, b, 17) > 0.8 ? 0.45 : 0), r.P.rock2, (0.35 * down) / D);   // calm: one mass of stone, not a quilt
    // Cap stones: long and flat.
    for (let u = -h(0, 1, 3) * 0.5, k = 0; u < L - 0.02; k++) { const w = 0.7 + h(0, k, 5) * 0.6, a = Math.max(0, u), b = Math.min(L, u + w); u += w; if (b - a > 0.1) stone([[a, capH], [b, capH], [b, 0], [a, 0]], 0.13 + 0.04 * h(0, k, 7), mix(tone(0, k, 0), r.P.moss, 0.2), 1, true); }
    const cell = 0.72, cols = Math.max(1, Math.round(L / cell)), U = (i: number, j: number) => (i <= 0 ? 0 : i >= cols ? L : ((i + (j % 2) * 0.5 - 0.25 + (h(i, j, 21) - 0.5) * 0.5) / cols) * L);
    for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) {
      const lean = (k: number) => (k <= 0 || k >= cols ? 0 : (h(k, j, 25) - 0.5) * 0.16), a0 = U(i, j), b0 = U(i + 1, j), a1 = a0 + lean(i), b1 = b0 + lean(i + 1), q = h(i, j, 27), cut = q > 0.78 && rowH > 0.3 ? 0.42 + 0.2 * h(i, j, 28) : 0;
      const part = (t0: number, t1: number, k: number) => {
        const y = (u: number, t: number) => lerp(joint(j, u), joint(j + 1, u), t), xa = (t: number) => lerp(a0, a1, t), xb = (t: number) => lerp(b0, b1, t), w = b0 - a0, c = (m: number) => h(i, j * 3 + k, m), dy = (t1 - t0) * rowH;
        const p: [number, number][] = [[xa(t1), y(xa(t1), t1) - dy * 0.12 * c(41)], [xa(t1) + w * 0.12 * c(42), y(xa(t1), t1)], [xb(t1) - w * 0.16 * c(43), y(xb(t1), t1)], [xb(t1), y(xb(t1), t1) - dy * 0.14 * c(44)], [xb(t0), y(xb(t0), t0) + dy * 0.2 * c(45)], [xb(t0) - w * 0.18 * c(46), y(xb(t0), t0)], [xa(t0) + w * 0.2 * c(47), y(xa(t0), t0)], [xa(t0), y(xa(t0), t0) + dy * 0.18 * c(48)]];
        stone(p, 0.04 + c(7) * 0.075, tone(i + 40 * j, j + k * 7, joint(j, a0)), lerp(1, 0.62, joint(j, a0) / D), false);
      };
      if (cut) { part(0, cut, 1); part(cut, 1, 2); } else part(0, 1, 0);
    }
  });
}

/** A soft slope: grass bank, beach or a plain cut. run = metres outwards per metre down. */
export function slope(g: Geo, r: Run, run: number, top: Col, foot: Col): Part {
  const m = r.closed ? r.p.length - 1 : r.p.length, D = r.drop, rows = run > 0.5 ? [0, 0.06, 0.22, 0.5, 0.8, 1] : [0, 0.08, 0.4, 1], hi = r.color ?? top;
  return g.group(() => {
    const s = g.begin({ kind: 'ground', line: 'thin', word: r.word, color: top, id: r.topId }), grid: number[][] = [];
    for (let i = 0; i < m; i++) {
      const [x, z] = r.p[i], [nx, nz] = r.n[i];
      grid.push(rows.map((t) => {
        const lump = 1 + 0.35 * noise3(x * 0.45, t * 2, z * 0.45, r.seed), out = run * D * (run > 0.5 ? Math.pow(t, 0.8) : t) * lump, v = g.v(x + nx * out, r.h[i] - D * (run > 1.5 ? Math.pow(t, 1.25) : Math.pow(t, 1.1)), z + nz * out);
        paint(g, v, t === 0 ? mix(r.turf, hi, 0.4) : mix(hi, foot, smoothstep(0.25, 0.95, t + 0.2 * noise3(x * 0.8, 4, z * 0.8, r.seed))), t === 0 ? 0.86 : lerp(0.95, 0.55, t));
        return v;
      }));
    }
    if (r.closed) grid.push(grid[0]);
    for (let i = 0; i + 1 < grid.length; i++) { const a = grid[i], b = grid[i + 1]; for (let k = 0; k + 1 < rows.length; k++) if ((i + k) & 1) { g.t(a[k + 1], b[k + 1], b[k]); g.t(a[k + 1], b[k], a[k]); } else { g.t(a[k + 1], b[k + 1], a[k]); g.t(b[k + 1], b[k], a[k]); } }
    g.end(s);
  });
}
