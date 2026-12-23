/** Things that fly, or believe they do. */
import type { Col, V3 } from '../../../kit/geo';
import type { Fold, Hinge } from '../fold';
import type { Model } from '../thing';

export interface BirdDef { back: Col; belly: Col; wing: Col; wing2?: Col; beak: Col; /** beak length */ bill?: number; /** round as a dumpling 0..1 */ round?: number; tail?: number; tailC?: Col; cap?: Col; cheek?: Col; leg?: Col; legs?: number; eye?: number; crest?: Col }
const joints = (d: BirdDef): Hinge[] => { const l = d.legs ?? 0.12; return [['body', null, [0, l + 0.18, 0]], ['head', 'body', [0, l + 0.36, 0.14], 'x', 150, 4], ['wingL', 'body', [0.10, l + 0.30, 0.08], 'z', -170, 2], ['wingR', 'body', [-0.10, l + 0.30, 0.08], 'z', 170, 2], ['tipL', 'wingL', [0.36, l + 0.36, 0], 'z', 160, 5], ['tipR', 'wingR', [-0.36, l + 0.36, 0], 'z', -160, 5], ['tail', 'body', [0, l + 0.20, -0.22], 'x', -160, 3], ['bl', 'body', [0.06, l + 0.06, 0], 'x', 140, 1], ['br', 'body', [-0.06, l + 0.06, 0], 'x', 140, 1]]; };
function bird(f: Fold, d: BirdDef): void {
  const y = d.legs ?? 0.12, r = d.round ?? 0.4, w = 0.11 + 0.07 * r, H = 0.03 + 0.06 * r;
  f.loft('body', [[0.22, y + 0.34, 0.05, y + 0.28, y + 0.18], [0.10, y + 0.38 + H, w, y + 0.24, y + 0.04 - H * 0.3], [-0.10, y + 0.33 + H * 0.8, w * 0.95, y + 0.22, y + 0.02 - H * 0.2], [-0.26, y + 0.24, 0.03, y + 0.20, y + 0.15]], { cap0: false, col: (_i, low) => (low ? d.belly : d.back) });
  const h: V3 = [0, y + 0.44 + H, 0.17], s = 0.13 + 0.03 * r, p = (a: number, b: number, c: number): V3 => [h[0] + a * s, h[1] + b * s, h[2] + c * s], b = d.bill ?? 0.9;
  const top = p(0, 0.95, -0.1), fr = p(0, 0.35, 0.85), ck = p(0.75, -0.05, 0.15), ch = p(0, -0.70, 0.45), bk = p(0, 0.25, -0.95), tm = p(0.52, 0.62, -0.05), nk = p(0, -0.9, -0.3);
  f.on('head', h).paint(d.cap ?? d.back).ff(top, tm, fr).ff(top, bk, tm).paint(d.back).ff(tm, bk, ck).paint(d.cheek ?? d.back).ff(fr, tm, ck).paint(d.belly).ff(fr, ck, ch).ff(ck, nk, ch).paint(d.back).ff(ck, bk, nk);
  f.eyeOn('head', fr, tm, ck, 0.42, 0.26, s * (d.eye ?? 0.17));
  const B0 = p(0, 0.38, 0.80), B1 = p(0.26, 0.10, 0.74), B2 = p(0, -0.16, 0.76), Bt = p(0, 0.02, 0.85 + b * 0.75); f.on('head', p(0, 0.1, 0.7)).paint(d.beak).ff(B0, B1, Bt).ff(B1, B2, Bt);
  if (d.crest) f.on('head', p(0, 0.6, -0.6)).paint(d.crest).leaf(p(0, 0.95, 0.1), p(0, 1.45, -0.7), p(0, 0.70, -0.55)).leaf(p(0, 0.75, -0.4), p(0, 1.05, -1.25), p(0, 0.35, -0.85));
  for (const q of [1, -1]) {
    const m = (a: number, bb: number, c: number): V3 => [q * a, y + bb, c], J = q > 0 ? 'wingL' : 'wingR', T = q > 0 ? 'tipL' : 'tipR';
    f.on(J).paint(d.wing).leaf(m(w * 0.7, 0.32, 0.14), m(0.36, 0.37, 0.10), m(0.36, 0.34, -0.14)).leaf(m(w * 0.7, 0.32, 0.14), m(0.36, 0.34, -0.14), m(w * 0.8, 0.27, -0.14));
    f.on(T).paint(d.wing2 ?? d.wing).leaf(m(0.36, 0.37, 0.10), m(0.68, 0.36, -0.06), m(0.36, 0.34, -0.14));
    const L = q > 0 ? 'bl' : 'br'; f.paint(d.leg ?? d.beak).limb(L, m(0.06, 0.06, 0), m(0.065, -y + 0.02, 0.01), 0.014, 0.012).f([q * 0.03, 0.004, 0.07], [q * 0.10, 0.004, 0.07], [q * 0.065, 0.01, -0.03]);
  }
  const t = d.tail ?? 1; f.on('tail').paint(d.tailC ?? d.wing).leaves([0, y + 0.23, -0.22], [0.02, y + 0.26, -0.24 - 0.26 * t], [0.10, y + 0.20, -0.22 - 0.24 * t]).leaves([0, y + 0.23, -0.22], [0.10, y + 0.20, -0.22 - 0.24 * t], [0.05, y + 0.18, -0.20]);
}
const model = (id: string, h: number, d: BirdDef, m: Partial<Model> = {}): Model => ({ id, h, joints: joints(d), make: (f) => bird(f, d), gait: 'waddle', pose: 0.7, speed: 0.9, ...m });

// ───────────────────────────────────────── the crane: long neck, long legs, black sleeves, red cap
const crane: Model = {
  id: 'crane', h: 1.05, gait: 'waddle', pose: 0.95, speed: 0.8,
  joints: [['body', null, [0, 0.74, 0]], ['neck', 'body', [0, 0.84, 0.24], 'x', 150, 3], ['head', 'neck', [0, 1.26, 0.36], 'x', 150, 5], ['wingL', 'body', [0.10, 0.84, 0.10], 'z', -165, 2], ['wingR', 'body', [-0.10, 0.84, 0.10], 'z', 165, 2], ['tipL', 'wingL', [0.40, 0.94, 0.02], 'z', 160, 4], ['tipR', 'wingR', [-0.40, 0.94, 0.02], 'z', -160, 4], ['tail', 'body', [0, 0.74, -0.30], 'x', -150, 3], ['bl', 'body', [0.06, 0.62, -0.02], 'x', 150, 1], ['br', 'body', [-0.06, 0.62, -0.02], 'x', 150, 1]],
  make(f) {
    const W = '#fbf7ee', K = '#2f2c36', S = '#e9e4d8';
    f.paint(W).loft('body', [[0.28, 0.90, 0.05, 0.84, 0.78], [0.08, 0.92, 0.13, 0.80, 0.64], [-0.14, 0.88, 0.12, 0.77, 0.64], [-0.34, 0.78, 0.03, 0.74, 0.70]], { cap0: false, col: (_i, low) => (low ? S : W) });
    f.paint(K).limb('neck', [0, 0.84, 0.24], [0, 1.04, 0.40], 0.055, 0.042).limb('neck', [0, 1.04, 0.40], [0, 1.27, 0.37], 0.042, 0.036, { same: true });
    f.on('head', [0, 1.30, 0.40]).paint('#cf3a2c').ff([0, 1.38, 0.38], [0.045, 1.35, 0.36], [0, 1.335, 0.46]).paint(W).ff([0.045, 1.35, 0.36], [0.05, 1.28, 0.39], [0, 1.335, 0.46]).ff([0, 1.38, 0.38], [0, 1.31, 0.30], [0.045, 1.35, 0.36]).ff([0.045, 1.35, 0.36], [0, 1.31, 0.30], [0.05, 1.28, 0.39]).ff([0, 1.335, 0.46], [0.05, 1.28, 0.39], [0, 1.25, 0.42]).paint('#5b6a58').ff([0, 1.335, 0.455], [0.022, 1.30, 0.45], [0, 1.285, 0.74]).ff([0.022, 1.30, 0.45], [0, 1.27, 0.45], [0, 1.285, 0.74]);
    f.eyes('head', [0.042, 1.322, 0.415], 0.015, [1, 0.2, 0.5]);
    for (const q of [1, -1]) { const m = (a: number, b: number, c: number): V3 => [q * a, b, c], J = q > 0 ? 'wingL' : 'wingR', T = q > 0 ? 'tipL' : 'tipR'; f.on(J).paint(W).leaf(m(0.09, 0.86, 0.18), m(0.40, 0.97, 0.12), m(0.40, 0.92, -0.10)).leaf(m(0.09, 0.86, 0.18), m(0.40, 0.92, -0.10), m(0.10, 0.80, -0.20)).paint(K).leaf(m(0.40, 0.92, -0.10), m(0.36, 0.84, -0.30), m(0.10, 0.80, -0.20)); f.on(T).paint(W).leaf(m(0.40, 0.97, 0.12), m(0.80, 0.98, 0.0), m(0.40, 0.92, -0.10)).paint(K).leaf(m(0.80, 0.98, 0.0), m(0.70, 0.90, -0.20), m(0.40, 0.92, -0.10)); f.paint('#4a4640').limb(q > 0 ? 'bl' : 'br', m(0.06, 0.66, -0.02), m(0.065, 0.02, 0.0), 0.018, 0.012).f([q * 0.02, 0.004, 0.09], [q * 0.11, 0.004, 0.09], [q * 0.065, 0.012, -0.04]); }
    f.on('tail').paint(K).leaves([0, 0.80, -0.26], [0.02, 0.72, -0.56], [0.12, 0.66, -0.44]).leaves([0, 0.80, -0.26], [0.12, 0.66, -0.44], [0.07, 0.72, -0.26]);
  },
};
// ───────────────────────────────────────── the owl: a jar with eyes
const owl: Model = {
  id: 'owl', h: 0.58, gait: 'waddle', pose: 0.1, speed: 0.6, print: { kind: 'waves', scale: 7, color: '#e6cfa2', amount: 0.55 },
  joints: [['body', null, [0, 0.3, 0]], ['head', 'body', [0, 0.52, 0], 'x', 140, 4], ['wingL', 'body', [0.22, 0.48, 0], 'z', 150, 2], ['wingR', 'body', [-0.22, 0.48, 0], 'z', -150, 2], ['earL', 'head', [0.14, 0.80, 0], 'z', 130, 5], ['earR', 'head', [-0.14, 0.80, 0], 'z', -130, 5], ['bl', 'body', [0.08, 0.1, 0.06], 'x', 120, 1], ['br', 'body', [-0.08, 0.1, 0.06], 'x', 120, 1]],
  make(f) {
    const B = '#8a6a4a', L = '#e9d3a8', ring = (r: number, y: number, k = 0.86): V3[] => Array.from({ length: 6 }, (_, i) => { const a = ((i + 0.5) / 6) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r * k]; }), A = ring(0.14, 0.06), C = ring(0.24, 0.26), D = ring(0.22, 0.52), E = ring(0.24, 0.62), G = ring(0.19, 0.82);
    f.on('body', [0, 0.3, 0]); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, front = i === 5; f.paint(front ? L : B).f(A[i], A[j], C[j], C[i]).f(C[i], C[j], D[j]).f(C[i], D[j], D[i]); }
    f.on('head', [0, 0.68, 0]); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; f.paint(i === 5 ? L : B).f(D[i], D[j], E[j], E[i]).f(E[i], E[j], G[j], G[i]).paint(B).f(G[i], G[j], [0, 0.86, -0.02]); }
    for (const s of [1, -1]) { const R = 0.105, c: V3 = [s * 0.105, 0.70, 0.215]; f.paint('#fbf3dc').on('head', [0, 0.7, 0]); const o: V3[] = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2] - 0.02 * Math.cos(a) * s]; }); f.f(...o); f.eye('head', [c[0], c[1], c[2] + 0.012], 0.058, [s * 0.1, 0, 1], { ry: 0.058 }); f.paint(B).on(s > 0 ? 'earL' : 'earR').leaf([s * 0.07, 0.82, 0.10], [s * 0.21, 0.80, 0.05], [s * 0.20, 0.96, 0.02]); const m = (a: number, b: number, cc: number): V3 => [s * a, b, cc]; f.on(s > 0 ? 'wingL' : 'wingR').paint('#6d5238').leaf(m(0.20, 0.52, 0.08), m(0.30, 0.40, 0.02), m(0.26, 0.14, -0.06)).leaf(m(0.20, 0.52, 0.08), m(0.26, 0.14, -0.06), m(0.22, 0.40, -0.12)); f.paint('#d99a3a').limb(s > 0 ? 'bl' : 'br', [s * 0.08, 0.08, 0.08], [s * 0.08, 0.0, 0.14], 0.03, 0.045); }
    f.on('head', [0, 0.66, 0.15]).paint('#d99a3a').ff([0, 0.70, 0.235], [0.035, 0.655, 0.225], [0, 0.60, 0.275]).f([0.035, 0.655, 0.225], [-0.035, 0.655, 0.225], [0, 0.60, 0.275]);
  },
};
export const BIRDS = {
  bird: model('bird', 0.52, { back: '#3f8fa0', belly: '#fbf0d8', wing: '#2f7487', wing2: '#7fc0c4', beak: '#e8a23a', tail: 1.2, cheek: '#fbf0d8', crest: '#2f7487' }),
  bird2: model('bird2', 0.52, { back: '#d9853a', belly: '#fbf0d8', wing: '#b9622a', wing2: '#f0b060', beak: '#5a4a3a', tail: 1.2, cheek: '#fbf0d8', crest: '#b9622a' }),
  chick: model('chick', 0.38, { back: '#f6cf4a', belly: '#fbe48a', wing: '#eebb34', beak: '#e07a2a', round: 1.2, bill: 0.5, tail: 0.25, legs: 0.09, eye: 0.20 }),
  bullfinch: model('bullfinch', 0.42, { back: '#6f7f8c', belly: '#e8756a', wing: '#3c4450', beak: '#3a3438', cap: '#2f2c34', cheek: '#e8756a', round: 1.0, bill: 0.45, tail: 0.7, legs: 0.09 }),
  woodpecker: model('woodpecker', 0.50, { back: '#4f7f5a', belly: '#eef0d8', wing: '#3a6246', wing2: '#8fb27a', beak: '#4a4038', cap: '#cf3a2c', cheek: '#eef0d8', bill: 1.7, tail: 0.8, crest: '#cf3a2c' }),
  crane, owl,
} satisfies Record<string, Model>;
