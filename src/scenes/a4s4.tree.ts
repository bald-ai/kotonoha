/**
 * The Tree of Words, as a plan: one long brush stroke that goes up and branches, and the places where leaves hang.
 * Pure data and one mesh; the light is in a4s4.night.ts, the window (a4s4-home) uses the same tree, small, on top of the mountain.
 *
 * It stands like the sign 木: a trunk, two arms, two long sweeps. Nobody says so. The leaves are placed FIRST, by chance, and every one of them then
 * gets a twig from the nearest branch: that is why they look like no order at all until the brush goes up between them.
 */
import { BufferAttribute, BufferGeometry, InstancedBufferGeometry } from 'three';
import { curve, lerp, rng, scatter, smoothstep, type V2, type V3 } from '../kit/geo';

export interface Slot { readonly x: number; readonly y: number; readonly z: number; /** when the brush gets here, 0..1 */ readonly t: number; /** 0..1, for everything that should differ */ readonly r: number }
export interface Plan { readonly slots: readonly Slot[]; /** the highest twig: her name hangs there */ readonly top: V3; readonly strokes: readonly Stroke[] }
interface Stroke { p: V3[]; w0: number; w1: number; t0: number; t1: number; dry: number }

/** The crown, as [x, y] outline: a wide roof with two hanging wings, so that it frames a page held under it. */
const CROWN: V2[] = [[-13.2, 3.6], [-12.6, 0.4], [-10.8, -1.9], [-8.6, -1.4], [-7.6, 0.9], [-5.6, 2.5], [-2.8, 3.3], [2.9, 3.4], [5.8, 2.5], [7.8, 0.8], [8.9, -1.5], [11.0, -2.0], [12.8, 0.3], [13.3, 3.7], [12.2, 6.9], [9.4, 9.2], [5.6, 11.0], [1.6, 12.1], [-2.4, 11.9], [-6.2, 10.7], [-9.8, 8.9], [-12.3, 6.6]];

/** The main limbs in the order the brush takes them: points, width at both ends. */
const LIMBS: { p: V3[]; w: V2; from: number }[] = [
  { p: [[0.9, -7.2, 0.3], [0.35, -5.2, 0.2], [0.05, -2.6, 0], [0.45, 0.2, 0], [0.30, 3.0, -0.1], [-0.35, 5.7, -0.2], [0.05, 8.3, -0.1], [-0.25, 10.9, 0]], w: [2.15, 0.20], from: -1 },
  { p: [[0.36, 2.5, 0], [-1.9, 4.2, 0.4], [-4.9, 5.0, 0.8], [-8.3, 5.1, 0.9], [-11.8, 4.1, 0.6]], w: [1.05, 0.13], from: 0 },
  { p: [[0.32, 2.9, 0], [2.7, 4.6, -0.4], [5.7, 5.4, -0.7], [9.0, 5.2, -0.8], [12.0, 4.0, -0.5]], w: [1.00, 0.13], from: 0 },
  { p: [[0.42, 0.7, 0], [-2.0, 1.9, 0.5], [-5.2, 2.2, 1.1], [-8.0, 1.0, 1.4], [-10.6, -1.1, 1.4]], w: [0.86, 0.10], from: 0 },
  { p: [[0.42, 1.1, 0], [2.9, 2.2, -0.4], [6.0, 2.4, -1.0], [8.7, 1.1, -1.3], [10.9, -1.2, -1.3]], w: [0.84, 0.10], from: 0 },
  { p: [[-0.33, 5.5, -0.2], [-2.3, 7.4, 0.5], [-4.6, 8.8, 0.8], [-6.9, 9.8, 0.8]], w: [0.62, 0.10], from: 0 },
  { p: [[-0.10, 6.6, -0.2], [1.9, 8.2, -0.5], [4.0, 9.5, -0.7], [6.3, 10.2, -0.8]], w: [0.58, 0.10], from: 0 },
  { p: [[-4.4, 4.9, 0.7], [-6.5, 6.6, 1.0], [-9.1, 7.7, 1.2]], w: [0.40, 0.08], from: 1 },
  { p: [[5.2, 5.3, -0.6], [7.2, 6.9, -0.9], [9.6, 8.0, -1.1]], w: [0.40, 0.08], from: 2 },
];
/** What holds it in the snow. */
const ROOTS: { p: V3[]; w: V2 }[] = [
  { p: [[0.55, -5.5, 0.32], [-0.35, -6.6, 0.4], [-1.7, -7.05, 0.5], [-3.5, -7.2, 0.7]], w: [0.95, 0.07] },
  { p: [[0.75, -5.6, 0.32], [1.75, -6.65, 0.4], [3.0, -7.05, 0.5], [4.9, -7.2, 0.7]], w: [0.90, 0.07] },
  { p: [[0.70, -6.1, 0.34], [0.10, -7.0, 0.6], [-0.9, -7.45, 0.9]], w: [0.70, 0.06] },
];

export function plantTree(count = 180, seed = 7): Plan {
  const r = rng(seed), strokes: Stroke[] = [], pts: { x: number; y: number; z: number; t: number }[] = [];
  let end = 0;
  const times: number[] = [];                                         // metres along the brush at the start of every limb
  const add = (p: V3[], w0: number, w1: number, m0: number, dry: number): number => {
    let m = m0; const q: number[] = [m0];
    for (let i = 1; i < p.length; i++) { m += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); q.push(m); }
    strokes.push({ p, w0, w1, t0: m0, t1: m, dry }); p.forEach((a, i) => pts.push({ x: a[0], y: a[1], z: a[2], t: q[i] })); end = Math.max(end, m);
    return m;
  };
  const nearest = (x: number, y: number, bias = 0) => { let b = 0, d = 1e9; for (let i = 0; i < pts.length; i++) { const p = pts[i], u = p.x - x, v = (p.y - y) * 0.9; let e = Math.sqrt(u * u + v * v); if (bias && y > p.y) e += (y - p.y) * bias; if (e < d) { d = e; b = i; } } return { p: pts[b], d }; };
  LIMBS.forEach((l, i) => { const m0 = i === 0 ? 0 : nearest(l.p[0][0], l.p[0][1]).p.t; times.push(m0); add(curve(l.p.map((q, k): V3 => (k === 0 || k === l.p.length - 1 ? q : [q[0] + (r() - 0.5) * 0.5, q[1] + (r() - 0.5) * 0.7, q[2]])), i === 0 ? 34 : 22), l.w[0], l.w[1], m0, i === 0 ? 0.12 : 0.24); });
  ROOTS.forEach((l) => add(curve(l.p, 12), l.w[0], l.w[1], 0, 0.3)); pts.length -= ROOTS.length * curve(ROOTS[0].p, 12).length;      // no twig grows from a root
  // Where leaves hang: chance only.
  const spots = scatter(CROWN, count, 0.90, r).map(([x, y]) => ({ x, y: y, z: lerp(-1.8, 1.8, r()), r: r() }));
  // Nearest first, and every new twig is a branch for the next one: so they grow like wood.
  const slots: (Slot & { m: number })[] = [], todo = spots.map((s) => ({ s, d: nearest(s.x, s.y).d }));
  while (todo.length) {
    let best = 0; for (let i = 1; i < todo.length; i++) if (todo[i].d < todo[best].d) best = i;
    const { s } = todo[best], ty = s.y + 0.52, { p: a, d } = nearest(s.x, ty, 0.35), mx = (a.x + s.x) / 2 + (ty - a.y) * 0.16 * (r() - 0.2), my = Math.max(a.y, ty) * 0.35 + ((a.y + ty) / 2) * 0.65 + d * 0.07;
    const c: V3[] = curve([[a.x, a.y, a.z], [mx, my, (a.z + s.z) / 2], [s.x, ty, s.z]], Math.max(4, Math.min(10, Math.round(d * 3))));
    const m = add(c, 0.05 + 0.045 * Math.min(3, d), 0.035, a.t, 0.42);
    slots.push({ x: s.x, y: s.y, z: s.z, r: s.r, t: 0, m });
    todo[best] = todo[todo.length - 1]; todo.pop();
    for (const q of todo) for (const e of c) { const u = e[0] - q.s.x, v = (e[1] - q.s.y - 0.5) * 0.9, k = u * u + v * v; if (k < q.d * q.d) q.d = Math.sqrt(k); }
  }
  for (const s of strokes) { s.t0 /= end; s.t1 /= end; }
  return { slots: slots.map((s) => ({ x: s.x, y: s.y, z: s.z, r: s.r, t: s.m / end })), top: [-0.25, 10.75, 0], strokes };
}

/**
 * All strokes as one mesh of ribbons. position: middle line · aSide: normal of the line in the picture · aT: when the brush is here · aUv: metres along, -1..1 across, width, dryness.
 * `every` leaves out thin twigs for trees that stand far away.
 */
export function treeGeometry(p: Plan, thin = 0): BufferGeometry {
  const pos: number[] = [], side: number[] = [], t: number[] = [], uv: number[] = [], idx: number[] = [];
  p.strokes.forEach((s, n) => {
    if (s.w0 < thin) return;
    const m = s.p.length, v0 = pos.length / 3; let run = n * 3.7;
    for (let i = 0; i < m; i++) {
      const a = s.p[Math.max(0, i - 1)], b = s.p[Math.min(m - 1, i + 1)], c = s.p[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = i / (m - 1);
      if (i) run += Math.hypot(c[0] - s.p[i - 1][0], c[1] - s.p[i - 1][1]);
      // The brush lands heavy, travels light and presses a little in the bends.
      const w = lerp(s.w0, s.w1, Math.pow(k, 0.72)) * (1 + 0.16 * Math.sin(run * 1.9) * (1 - k)) * (n === 0 ? 1 + 0.55 * smoothstep(0.16, 0, k) : 1);
      for (const q of [-1, 1]) { pos.push(c[0], c[1], c[2]); side.push((-dy / l) * q * w * 0.5, (dx / l) * q * w * 0.5); t.push(lerp(s.t0, s.t1, k)); uv.push(run, q, w, s.dry); }
    }
    for (let i = 0; i + 1 < m; i++) { const a = v0 + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  });
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aSide', new BufferAttribute(new Float32Array(side), 2)); g.setAttribute('aT', new BufferAttribute(new Float32Array(t), 1)); g.setAttribute('aUv', new BufferAttribute(new Float32Array(uv), 4));
  g.setIndex(idx.length > 65535 ? new BufferAttribute(new Uint32Array(idx), 1) : new BufferAttribute(new Uint16Array(idx), 1));
  return g;
}
