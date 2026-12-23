/**
 * Nagi, for as long as the character artist's own Nagi is not there: an otter in a haystack of a straw raincoat. Same skeleton, same calls
 * (src/chars/folk.ts), so she can be swapped by changing one import in a4s3-cast.ts.
 */
import { Geo, TAU, curve, rng, type V3 } from '../kit/geo';
import type { Rig } from '../core/puppet';
import { P, Skin, face, mitten, sleeve, SUMI } from '../chars/clay';
import { Folk, type Build, type FJ, type FolkOptions } from '../chars/folk';
import { CH_ALWAYS } from '../kit/geo';

const NAGI: Build = {
  h: 1.42, hips: [0, 0.10, 0], chest: [0, 0.46, 0], head: [0, 0.93, 0.03], eye: [0.066, 1.105, 0.17], mouth: [0, 1.020, 0.24], hat: [0, 1.185, 0], arm: [[0.180, 0.830, 0.075], 0.210, 0.215],
  leg: [[0.10, 0.12, 0.06], [0.10, 0.03, 0.10]], lap: [0, 0.56, 0.37], hang: 0.42, extra: [['hips', [0, 0.14, -0.26]]], walk: 'shuffle',
};

function model(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(71), j = rig.id, STRAW = P.straw, FUR = '#8a5f45', r = rng(5);
  // ── the haystack: three tiers of straw, ragged at every hem
  const tier = (y0: number, y1: number, r0: number, r1: number, a: number, b: number, k0: number, k1: number, shade: number) => {
    const n = 34, drop = Array.from({ length: n }, () => r());
    const p = g.sheet(n, 6, (u, v) => { const i = Math.round(u * n) % n, th = (i / n) * TAU, t = v, y = y1 + (y0 - y1) * t - (t > 0.99 ? 0.035 + 0.075 * drop[i] : 0), q = (r1 + (r0 - r1) * Math.pow(t, 0.82)) * (1 + (i % 2 ? 0.030 : -0.02) * t); return [Math.sin(th) * q, y, Math.cos(th) * q]; }, { closedU: true, double: true, color: STRAW, kind: 'straw', word: w, shade }), { pos, bon } = g; g.boned = true;
    for (let v = p.v0; v < p.v1; v++) { const y = pos[v * 3 + 1], k = Math.min(1, Math.max(0, (y - k0) / (k1 - k0))), o = v * 4; bon[o] = a; bon[o + 1] = b; bon[o + 2] = Math.round(255 * k * k * (3 - 2 * k)); }
    return p;
  };
  g.group(() => { tier(0.10, 0.62, 0.440, 0.265, j.hips, j.chest, 0.15, 0.6, 0.78); tier(0.36, 0.84, 0.375, 0.185, j.hips, j.chest, 0.2, 0.55, 0.9); tier(0.62, 0.985, 0.310, 0.085, j.chest, j.chest, 0, 1, 1); });
  for (let i = 0; i < 26; i++) { const th = r() * TAU, y = r.range(0.30, 0.90), q = 0.40 - (y - 0.2) * 0.33, x = Math.sin(th), z = Math.cos(th); g.tube([[x * q, y, z * q], [x * (q + 0.035), y - 0.05, z * (q + 0.035)], [x * (q + 0.045), y - 0.13, z * (q + 0.045)]], (t) => 0.0075 * (1 - t * 0.8), { sides: 3, color: i % 3 ? '#c99a4e' : '#f0d08a', kind: 'cloth', word: w, joint: y > 0.55 ? j.chest : j.hips, line: 'thin' }); }
  g.tube(Array.from({ length: 16 }, (_, i): V3 => { const a = (i / 16) * TAU; return [Math.sin(a) * 0.112, 0.955, Math.cos(a) * 0.112]; }), 0.017, { closed: true, sides: 5, color: P.indigo, kind: 'cloth', word: w, joint: j.chest });
  // ── the otter in it
  const id = g.newId();
  const head = g.lathe([[0, 0.915], [0.085, 0.925], [0.138, 0.975], [0.158, 1.045], [0.152, 1.115], [0.122, 1.178], [0.066, 1.215], [0, 1.222]], { sides: 18, color: FUR, kind: 'cloth', word: w, id, joint: j.head }).scale(1.04, 1, 1).move(0, 0, 0.035);
  g.group(() => { g.sphere(0.088, { seg: 12 }).scale(1.12, 0.74, 0.86).move(0, 1.028, 0.170); }, { color: '#ead9bd', kind: 'cloth', word: w, joint: j.head });
  g.sphere(0.030, { seg: 9, color: SUMI, kind: 'ink', word: CH_ALWAYS, joint: j.head }).scale(1.25, 0.85, 0.8).move(0, 1.066, 0.246);
  const s = new Skin(g, head); face(g, s, NAGI, j, { rx: 0.0165, ry: 0.0215, word: w, id });
  g.tube([[-0.030, 1.012, 0.243], [-0.013, 1.001, 0.250], [0, 1.010, 0.252], [0.013, 1.001, 0.250], [0.030, 1.012, 0.243]], 0.0042, { sides: 4, color: SUMI, kind: 'ink', word: CH_ALWAYS, joint: j.smile });
  g.sphere(1, { seg: 9, color: '#6b2f34', kind: 'ink', word: CH_ALWAYS, joint: j.oh }).scale(0.022, 0.024, 0.012).move(0, 1.000, 0.246);
  for (const k of [1, -1]) {
    g.sphere(0.034, { seg: 8, color: FUR, kind: 'cloth', word: w, joint: j.head }).scale(1, 0.95, 0.55).move(k * 0.142, 1.140, 0.045);
    for (const [dy, l] of [[0.018, 0.115], [0, 0.125], [-0.018, 0.105]] as const) g.rod([k * 0.050, 1.030 + dy * 0.5, 0.225], [k * (0.055 + l), 1.030 + dy * 2.2, 0.205], 0.0022, { sides: 3, color: SUMI, kind: 'ink', word: CH_ALWAYS, joint: j.head, line: 'thin' });
  }
  // ── arms in blue sleeves, paws
  for (const k of [1, -1] as const) { sleeve(g, NAGI, j, k, (t) => 0.052 + 0.016 * t, { color: P.indigo, kind: 'pattern', word: w, sides: 9 }); mitten(g, NAGI, j, k, 0.052, { color: FUR, kind: 'cloth', word: w }); }
  for (const k of [1, -1]) g.sphere(1, { seg: 9, color: FUR, kind: 'cloth', word: w, joint: k > 0 ? j.footL : j.footR }).scale(0.062, 0.042, 0.115).move(k * 0.10, 0.045, 0.135);
  // the tail lies behind her on the bench
  g.tube(curve([[0, 0.15, -0.20], [0.05, 0.10, -0.42], [0.18, 0.055, -0.60], [0.34, 0.05, -0.68]], 10), (t) => 0.068 * (1 - t * 0.75), { sides: 8, color: FUR, kind: 'cloth', word: w, joint: j.x1 });
  // ── the hat, wide enough for two
  g.group(() => { g.lathe([[0.345, 1.120], [0.340, 1.132], [0.235, 1.205], [0.115, 1.290], [0.030, 1.345], [0, 1.352]], { sides: 28, crease: 60 }); g.lathe([[0.342, 1.121], [0.22, 1.190], [0.10, 1.270], [0, 1.300]], { sides: 28, crease: 60, shade: 0.5 }).flip(); }, { color: '#dcb263', kind: 'straw', word: w, joint: j.hat, oneId: true }).rotX(-0.10).move(0, 0.005, 0.085);
  return g;
}
export class NagiStandIn extends Folk { constructor(o: FolkOptions = {}) { super('nagi', NAGI, (r) => model(r, o.word).bake()); this.scale = o.scale ?? 1; this.speed = 1.3; this.stride = 0.30; this.spring(12, 0.6, 'hat'); this.spring(5, 0.4, 'x1'); } }
