/**
 * Edges cut and torn by hand, as CSS clip-paths that fit a box of ANY size: positions along an edge are percentages, the depth of
 * the cut is in rem. So one path serves every sheet, stays sharp at 4K, and costs nothing at run time.
 *
 * Two nested paths make the two looks of the interface:
 *   torn paper   = pale fibres (outer path) + the sheet itself (inner path)
 *   woodblock    = key-line ink (outer path) + colour field (inner path), so the line swells and thins like a carved one
 * paper.ts writes them into CSS variables; styles use clip-path: var(--torn-m) etc.
 */
export type Rand = () => number;
/** Small deterministic random numbers: same seed, same tear. */
export function rand(seed: number): Rand {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const n2 = (x: number): string => String(Math.round(x * 1000) / 1000);

/** One edge: n+1 depths in rem. `big` = slow waves, `fine` = small teeth. */
function edge(r: Rand, n: number, big: number, fine: number): number[] {
  const out: number[] = [], p = [r() * 9, r() * 9, r() * 9], q = [1.3 + r() * 1.4, 3.1 + r() * 2, 7.3 + r() * 3];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 6.283;
    const slow = 0.5 + 0.5 * (Math.sin(t * q[0] + p[0]) * 0.55 + Math.sin(t * q[1] + p[1]) * 0.3 + Math.sin(t * q[2] + p[2]) * 0.15);
    out.push(big * slow + fine * Math.pow(r(), 2.2));
  }
  return out;
}
type Sides = [number[], number[], number[], number[]];
function polygon(d: Sides, jx: (side: number, i: number) => number): string {
  const p: string[] = [], [t, r, b, l] = d;
  const at = (a: number[], i: number, s: number) => n2(Math.min(100, Math.max(0, (100 * (i + (i && i < a.length - 1 ? jx(s, i) : 0))) / (a.length - 1)))) + '%';
  for (let i = 0; i < t.length; i++) p.push(`${i === 0 ? n2(l[0]) + 'rem' : i === t.length - 1 ? `calc(100% - ${n2(r[0])}rem)` : at(t, i, 0)} ${n2(t[i])}rem`);
  for (let i = 1; i < r.length - 1; i++) p.push(`calc(100% - ${n2(r[i])}rem) ${at(r, i, 1)}`);
  for (let i = b.length - 1; i >= 0; i--) p.push(`${i === 0 ? n2(l[l.length - 1]) + 'rem' : i === b.length - 1 ? `calc(100% - ${n2(r[r.length - 1])}rem)` : at(b, i, 2)} calc(100% - ${n2(b[i])}rem)`);
  for (let i = l.length - 2; i > 0; i--) p.push(`${n2(l[i])}rem ${at(l, i, 3)}`);
  return `polygon(${p.join(',')})`;
}

export interface CutOptions {
  /** Teeth along the horizontal and vertical edges. */
  n: [number, number];
  /** Depth of the slow waves / of the small teeth, in rem. */
  big: number; fine: number;
  /** Distance between the outer and the inner path: least and most, in rem. */
  rim: [number, number];
  /** Which sides are torn (top, right, bottom, left); the others are cut straight. */
  sides?: [boolean, boolean, boolean, boolean];
}
/** The outer and the inner path of one hand-made edge. */
export function cut(seed: number, o: CutOptions): { outer: string; inner: string } {
  const r = rand(seed), S = o.sides ?? [true, true, true, true];
  const make = (i: number) => { const k = S[i] ? 1 : 0.12; return edge(r, i % 2 ? o.n[1] : o.n[0], o.big * k, o.fine * k); };
  const a: Sides = [make(0), make(1), make(2), make(3)];
  const jit = a.map((e) => e.map(() => (r() - 0.5) * 0.7));
  const b = a.map((e, s) => { let w = 0.5; return e.map((d) => { w += (r() - w) * 0.45; return d + (S[s] ? o.rim[0] + (o.rim[1] - o.rim[0]) * w * w * 1.6 : o.rim[0] * 0.5); }); }) as Sides;
  return { outer: polygon(a, (s, i) => jit[s][i]), inner: polygon(b, (s, i) => jit[s][i] + 0.12) };
}

const bump = (x: number): number => Math.exp(-x * x);
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The linden leaf of the writing moment (LEAF_SHAPE in src/ink/leaf.ts), so that the leaf in her hand is the leaf she wrote on. */
const leafRadius = (a: number): number => 0.735 + 0.17 * Math.exp(-a / 0.2) + 0.04 * Math.exp((-a * a) / 0.5) + 0.05 * bump((a - 2.62) / 0.36) - 0.155 * bump((3.14159 - a) / 0.15);

export interface LeafShape { rim: string; blade: string; rib: string; veins: string; stem: string }
/** Paths for the box LEAF_BOX. 100 units = the square the character sits in, its middle is 0, 0. */
export const LEAF_BOX = '-86 -101 172 196';
export function leafShape(seed: number): LeafShape {
  const r = rand(seed * 77 + 5), N = 132, rim: string[] = [], blade: string[] = [];
  let slow = 0, w = 0.5;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * 2 * Math.PI - Math.PI, a = Math.abs(t), tear = 1 - 0.8 * bump(a / 0.12);
    slow += (r() - 0.5 - slow * 0.25) * 0.5; w += (r() - w) * 0.5;
    const R = leafRadius(a) * 100 + (slow * 1.6 + (Math.pow(r(), 3) * 2.4 - 0.5)) * tear, q = R - 0.9 - 2.3 * w * w;
    const put = (d: number, out: string[]) => { const y = Math.cos(t) * d; out.push(`${out.length ? 'L' : 'M'}${n2(Math.sin(t) * d + 5 * smooth(55, 95, y))} ${n2(-y)}`); };
    put(R, rim); put(q, blade);
  }
  const rib = (y: number) => 1.8 * Math.sin(y * 0.027 + 0.5) + 5 * smooth(55, 95, y), veins: string[] = [];
  for (let k = -2; k < 4; k++) for (const d of [-1, 1]) {
    const c = (k * 26.2) / 1 + (d > 0 ? -7 : 0), p: string[] = [];
    for (let i = 0; i <= 8; i++) { const x = i * 8.6, y = c + 0.36 * x + 0.0062 * x * x + (r() - 0.5) * 0.8, X = rib(y) + d * x; if (Math.hypot(X, y) > leafRadius(Math.abs(Math.atan2(X, y))) * 100 - 7) break; p.push(`${p.length ? 'L' : 'M'}${n2(X)} ${n2(-y)}`); }
    if (p.length > 2) veins.push(p.join(''));
  }
  return {
    rim: rim.join('') + 'Z', blade: blade.join('') + 'Z', veins: veins.join(''),
    rib: `M${n2(rib(88))} -88C${n2(rib(50))} -50 ${n2(rib(0))} -8 ${n2(rib(-55))} 58`, stem: `M${n2(rib(-55))} 57C1 70 -2 82 -11 93`,
  };
}

/** The slightly broken outline of a seal stone, as an SVG path in a 100 x 100 box. */
export function sealPath(seed: number, round = 9, rough = 1): string {
  const r = rand(seed), p: string[] = [], N = 15, R = round;
  const run: [number, number, number, number, number, number][] = [[R, 0, 100 - R, 0, 0, 1], [100, R, 100, 100 - R, -1, 0], [100 - R, 100, R, 100, 0, -1], [0, 100 - R, 0, R, 1, 0]];
  for (const [ax, ay, bx, by, nx, ny] of run) for (let i = 0; i <= N; i++) {
    const t = i / N, bite = (r() < 0.12 ? 1.6 + r() * 2.2 : r() * 0.9) * rough;
    p.push(`${p.length ? 'L' : 'M'}${n2(ax + (bx - ax) * t + nx * bite)} ${n2(ay + (by - ay) * t + ny * bite)}`);
  }
  return p.join('') + 'Z';
}
