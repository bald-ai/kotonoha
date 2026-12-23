/** Small holy buildings. The roof is the silhouette: big, heavy, and swept forward over whoever stands at the steps. */
import { Geo, mix, type Col, type Kind, type V2, type V3 } from '../geo';
import { PIGMENT } from '../../core/look-palette';
import { bar, built, lineOf, palOf, type Built, type PropOpts } from './common';
import { shimenawa } from './paper';

/** A thick roof running along X whose slope follows `profile` ([z, y] from the front eave over the ridge to the back eave). Ends lift a little. */
export function sweptRoof(g: Geo, profile: readonly V2[], halfX: number, thick: number, o: { color: Col; edge?: Col; word?: number; lift?: number; kind?: Kind }): void {
  const n = 10, m = profile.length, lift = o.lift ?? 0.1, up = (u: number) => lift * Math.abs(u) ** 3, X = (i: number) => (i / n) * 2 - 1, c = { kind: o.kind ?? ('roof' as const), word: o.word ?? 0 }, run = [0]; for (let k = 1; k < m; k++) run.push(run[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]) * 0.55);
  // The profile runs from front to back, so its left-hand normal points out of the roof.
  const P = (i: number, k: number, d: number): V3 => { const u = X(i), a = profile[Math.max(0, k - 1)], b = profile[Math.min(m - 1, k + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1; return [u * halfX * (1 + 0.03 * Math.abs(u)), profile[k][1] + up(u) - (dz / l) * d, profile[k][0] + (dy / l) * d]; };
  // Top skin, underside, and the thick edge all round.
  const skin = (d: number, flip: boolean, col: Col, sh: number) => { const s = g.begin({ ...c, color: col, shade: sh }), id: number[][] = []; for (let i = 0; i <= n; i++) id.push(profile.map((_, k) => g.v(...P(i, k, d), X(i) * halfX, run[k]))); for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const q: [number, number, number, number] = [id[i][k], id[i + 1][k], id[i + 1][k + 1], id[i][k + 1]]; if (flip) g.q(q[3], q[2], q[1], q[0]); else g.q(...q); } g.end(s).smooth(50); };
  skin(0, false, o.color, 1); skin(-thick, true, mix(o.color, PIGMENT.barkDeep, 0.5), 0.5);
  const e = g.begin({ ...c, color: o.edge ?? mix(o.color, PIGMENT.barkDeep, 0.25) }), rim = (a: V3, b: V3, a2: V3, b2: V3) => { const v = [g.v(...a2), g.v(...b2), g.v(...b), g.v(...a)]; g.q(v[0], v[1], v[2], v[3]); };
  for (let i = 0; i < n; i++) { rim(P(i, 0, 0), P(i + 1, 0, 0), P(i, 0, -thick), P(i + 1, 0, -thick)); rim(P(i + 1, m - 1, 0), P(i, m - 1, 0), P(i + 1, m - 1, -thick), P(i, m - 1, -thick)); }
  for (let k = 0; k < m - 1; k++) { rim(P(n, k, 0), P(n, k + 1, 0), P(n, k, -thick), P(n, k + 1, -thick)); rim(P(0, k + 1, 0), P(0, k, 0), P(0, k + 1, -thick), P(0, k, -thick)); }
  g.end(e);
}
export interface ShrineOpts extends PropOpts {
  /** Width of the house, without the roof. Default 1.6. */
  width?: number;
  /** 'dark' roof and posts, or 'red' lacquer. Default 'wood'. */
  style?: 'wood' | 'red';
  /** Lit from inside at night. Default true. */
  lit?: boolean;
  steps?: boolean;
  rope?: boolean;
}
/** Wayside shrine: stone base, wooden house, a roof that flows down over the steps. at.step = where offerings go, at.front, at.door. */
export function shrine(g: Geo, o: ShrineOpts = {}): Built {
  const W = o.width ?? 1.6, k = W / 1.6, P = palOf(o), B = P.built, G = P.ground, word = o.word ?? 0, w = { kind: 'wood' as const, word }, s = { kind: 'stone' as const, word }, post = o.style === 'red' ? B.red : B.wood2, D = 1.3 * k, y0 = 0.62 * k, hW = 1.12 * k, lit = o.lit !== false;
  const part = g.group(() => {
    g.box(W * 1.75, 0.3 * k, D * 1.9, { ...s, color: G.stone2, bevel: 0.03 }).move(0, -0.06, 0.12 * k); g.box(W * 1.4, 0.34 * k, D * 1.42, { ...s, color: G.stone, bevel: 0.03 }).move(0, 0.24 * k, 0);
    g.box(W * 1.22, 0.1 * k, D * 1.32, { ...w, color: B.wood, bevel: 0.015 }).move(0, y0 - 0.04, 0.04 * k);
    g.box(W * 0.94, hW, D * 0.82, { ...w, color: B.plaster }).move(0, y0 + 0.06 * k, -0.08 * k).shade(0.7, 0.95);
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.13 * k, hW + 0.1 * k, 0.13 * k, { ...w, color: post, bevel: 0.012 }).move(x * W * 0.47, y0 + 0.04 * k, -0.08 * k + z * D * 0.41);
    const zf = -0.08 * k + D * 0.41;
    for (const y of [0.08, 0.98]) g.box(W * 0.96, 0.1 * k, 0.1 * k, { ...w, color: post }).move(0, y0 + y * hW, zf);
    // Two lattice doors with light behind them.
    for (const x of [-1, 1]) { g.box(W * 0.32, hW * 0.74, 0.02, { ...(lit ? { kind: 'emissive' as const, color: B.glow } : { kind: 'paper' as const, color: B.paper }), word }).move(x * W * 0.17, y0 + hW * 0.18, zf + 0.012); for (let i = 0; i < 4; i++) g.box(0.026 * k, hW * 0.76, 0.03, { ...w, color: post }).move(x * W * 0.17 + ((i - 1.5) / 3) * W * 0.31, y0 + hW * 0.17, zf + 0.026); for (let i = 0; i < 3; i++) g.box(W * 0.34, 0.03 * k, 0.03, { ...w, color: post }).move(x * W * 0.17, y0 + hW * (0.17 + 0.36 * i), zf + 0.024); }
    // Front posts that carry the long eave.
    const zp = D * 0.98, yb = y0 + hW * 0.72; if (o.steps !== false) { for (const x of [-1, 1]) { g.box(0.12 * k, yb - 0.2 * k, 0.12 * k, { ...w, color: post, bevel: 0.012 }).move(x * W * 0.47, 0.22 * k, zp); bar(g, [[x * W * 0.47, yb - 0.02, zp], [x * W * 0.47, yb + 0.12 * k, (zp + zf) / 2], [x * W * 0.47, yb + 0.06 * k, zf]], 0.09 * k, 0.11 * k, { ...w, color: post }); } g.box(W * 1.12, 0.13 * k, 0.12 * k, { ...w, color: post, bevel: 0.012 }).move(0, yb - 0.08 * k, zp); for (let i = 0; i < 3; i++) g.box(W * 0.62, 0.13 * k, 0.24 * k, { ...w, color: mix(B.wood, B.grey, 0.4), bevel: 0.012 }).move(0, 0.22 * k + i * 0.13 * k, zf + (0.62 - i * 0.2) * k); }
    // Roof: long and flat in front, short and steep behind.
    const prof: V2[] = [[1.72, 0.94], [1.42, 1.03], [1.08, 1.17], [0.74, 1.39], [0.42, 1.68], [0.16, 1.98], [0, 2.12], [-0.16, 1.98], [-0.42, 1.68], [-0.7, 1.44], [-0.98, 1.27]].map(([z, y]) => [z * k * 0.93, y0 + (y - 0.02) * k * 0.98] as const);
    sweptRoof(g, prof, W * 0.86, 0.11 * k, { color: B.roof, edge: mix(B.roof2, B.wood, 0.25), word, lift: 0.1 * k });
    const ry = prof[6][1]; bar(g, Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * W * 0.9, ry + 0.09 * k + 0.1 * k * Math.abs(u) ** 3, 0] as const; }), 0.2 * k, 0.2 * k, { ...w, color: B.roof2 });
    for (const x of [-1, 1]) for (const q of [-1, 1]) g.box(0.075 * k, 0.78 * k, 0.075 * k, { ...w, color: post }).rotX(q * 0.62).move(x * W * 0.82, ry + 0.02 * k, -q * 0.06 * k);
    for (const x of [-0.45, 0, 0.45]) g.cyl(0.07 * k, 0.07 * k, 0.5 * k, { ...w, sides: 8, color: post }).rotX(Math.PI / 2).move(x * W, ry + 0.24 * k, -0.25 * k);
    if (o.rope !== false) shimenawa(g, [-W * 0.45, yb - 0.1 * k, zp + 0.09 * k], [W * 0.45, yb - 0.1 * k, zp + 0.09 * k], { ...o, paper: 2, r: 0.045 * k, sag: 0.1 * k, size: 0.3 * k });
  }, lineOf(o));
  const X = W * 0.88, Z0 = -D * 0.85, Z1 = D * 1.08;
  return built(part, { block: [[[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]]], lights: lit ? [{ at: [0, y0 + hW * 0.55, D * 0.4], r: 2.1 * k }] : [], at: { step: [0, 0.24 * k, D * 1.0], front: [0, 0, D * 1.08 + 0.9], door: [0, y0, D * 0.36] } });
}
