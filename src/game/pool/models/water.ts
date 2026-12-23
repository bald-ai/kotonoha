/** Things that swim, or should. */
import type { Col, V3 } from '../../../kit/geo';
import { mid, type Fold, type Hinge, type Station } from '../fold';
import type { Model } from '../thing';

// ───────────────────────────────────────── fish: a loft with a tail that has three joints, so it can really swim
export interface FishDef { len: number; tall: number; wide: number; back: Col; belly: Col; fin: Col; /** back fin: height, or a shark's */ dorsal?: number; tail?: number; patch?: (i: number, low: boolean) => Col; eye?: number; whisk?: Col; face?: Col; veil?: boolean; spikes?: boolean }
const fishJoints = (d: FishDef): Hinge[] => { const L = d.len, y = d.tall * 0.6; return [['body', null, [0, y, 0]], ['head', 'body', [0, y, L * 0.22], 'y', 170, 1], ['s1', 'body', [0, y, -L * 0.10], 'y', 175, 2], ['s2', 's1', [0, y, -L * 0.30], 'y', -175, 3], ['tail', 's2', [0, y, -L * 0.46], 'y', 170, 4], ['finL', 'body', [d.wide * 0.8, y * 0.8, L * 0.12], 'z', 120, 5], ['finR', 'body', [-d.wide * 0.8, y * 0.8, L * 0.12], 'z', -120, 5], ['dorsal', 'body', [0, y + d.tall * 0.4, 0], 'z', 100, 5]]; };
function fish(f: Fold, d: FishDef): void {
  const L = d.len, T = d.tall / 2, w = d.wide, y = d.tall * 0.6, c = d.patch ?? ((_i, low) => (low ? d.belly : d.back));
  const st = (z: number, k: number, q: number): Station => [z * L, y + T * k, w * q, y + T * 0.08, y - T * k * 0.92];
  f.loft('head', [st(0.5, 0.10, 0.12), st(0.36, 0.66, 0.68), st(0.22, 0.95, 0.98)], { cap1: false, col: (i, low) => (d.face && i === 0 ? d.face : c(0, low)) });
  f.loft('body', [st(0.22, 0.95, 0.98), st(0.05, 1.0, 1.0), st(-0.10, 0.84, 0.86)], { cap0: false, cap1: false, col: (i, low) => c(1 + i, low) });
  f.loft('s1', [st(-0.10, 0.84, 0.86), st(-0.30, 0.46, 0.48)], { cap0: false, cap1: false, col: (_i, low) => c(3, low) });
  f.loft('s2', [st(-0.30, 0.46, 0.48), st(-0.46, 0.20, 0.20)], { cap0: false, cap1: false, col: (_i, low) => c(4, low) });
  const k = d.tail ?? 1, z0 = -0.45 * L, z1 = -(0.62 + 0.14 * k) * L, h = T * (0.9 + 0.35 * k); f.paint(d.fin).on('tail');
  if (d.veil) { f.leaf([0, y, z0], [0.02, y + h * 0.8, z1 * 1.05], [0.05, y + h * 0.1, z1 * 1.25]).leaf([0, y, z0], [0.05, y + h * 0.1, z1 * 1.25], [0.02, y - h * 0.7, z1 * 1.12]).leaf([0, y, z0], [-0.09, y + h * 0.5, z1 * 1.1], [-0.10, y - h * 0.4, z1 * 1.18]); } else f.leaf([0, y, z0], [0.012, y + h, z1], [0, y + h * 0.28, z1 + 0.12 * L * k]).leaf([0, y, z0], [0, y + h * 0.28, z1 + 0.12 * L * k], [0, y - h * 0.24, z1 + 0.12 * L * k]).leaf([0, y, z0], [0, y - h * 0.24, z1 + 0.12 * L * k], [0.012, y - h * 0.9, z1]);
  const D = d.dorsal ?? 0.5; f.on('dorsal').leaf([0, y + T * 0.9, 0.16 * L], [0, y + T * (1 + D), 0.02 * L], [0, y + T * (0.94 + D * 0.15), -0.10 * L]).leaf([0, y + T * (1 + D), 0.02 * L], [0, y + T * (0.95 + D * 0.7), -0.10 * L], [0, y + T * (0.94 + D * 0.15), -0.10 * L]);
  for (const s of [1, -1]) f.on(s > 0 ? 'finL' : 'finR').leaf([s * w * 0.86, y - T * 0.05, 0.15 * L], [s * w * 2.0, y - T * 0.55, 0.02 * L], [s * w * 1.7, y - T * 0.50, -0.10 * L], [s * w * 0.8, y - T * 0.25, 0.02 * L]);
  f.on('head', [0, y, 0.3 * L]).eyes('head', [w * 0.62, y + T * 0.32, 0.37 * L], d.eye ?? d.tall * 0.075, [1, 0.18, 0.35]);
  if (d.whisk) for (const s of [1, -1]) f.on('head').paint(d.whisk).leaf([s * w * 0.25, y - T * 0.2, 0.44 * L], [s * w * 1.0, y - T * 0.75, 0.52 * L], [s * w * 0.9, y - T * 0.80, 0.48 * L]);
  if (d.spikes) for (let i = 0; i < 26; i++) { const a = i * 2.4, u = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - u * u), n: V3 = [Math.cos(a) * r, u, Math.sin(a) * r * 0.9], q: V3 = [n[0] * w * 0.92, y + n[1] * T * 0.92, n[2] * L * 0.32 + 0.02]; f.on('body', [0, y, 0]).paint(d.fin).leaf([q[0], q[1], q[2] + 0.018], [q[0], q[1], q[2] - 0.018], [q[0] + n[0] * 0.09, q[1] + n[1] * 0.09, q[2] + n[2] * 0.09]); }
}
const fishy = (id: string, h: number, d: FishDef, m: Partial<Model> = {}): Model => ({ id, h, joints: fishJoints(d), make: (f) => fish(f, d), gait: 'swim', pose: 1.25, speed: 0.9, ...m });

// ───────────────────────────────────────── crab
const crab: Model = {
  id: 'crab', h: 0.34, gait: 'scuttle', pose: 0, speed: 0.9,
  joints: [['body', null, [0, 0.26, 0]], ['eyeL', 'body', [0.10, 0.40, 0.12], 'x', 120, 4], ['eyeR', 'body', [-0.10, 0.40, 0.12], 'x', 120, 4], ['armL', 'body', [0.34, 0.28, 0.12], 'z', -150, 3], ['armR', 'body', [-0.34, 0.28, 0.12], 'z', 150, 3], ['clawL', 'armL', [0.52, 0.42, 0.20], 'z', 140, 5], ['clawR', 'armR', [-0.52, 0.42, 0.20], 'z', -140, 5],
    ['l1', 'body', [0.30, 0.22, 0.02], 'z', -130, 1], ['l2', 'body', [0.30, 0.22, -0.08], 'z', -130, 2], ['l3', 'body', [0.26, 0.22, -0.18], 'z', -130, 2], ['r1', 'body', [-0.30, 0.22, 0.02], 'z', 130, 1], ['r2', 'body', [-0.30, 0.22, -0.08], 'z', 130, 2], ['r3', 'body', [-0.26, 0.22, -0.18], 'z', 130, 2]],
  make(f) {
    const R = '#d8482c', L = '#f0a070', t: V3 = [0, 0.42, -0.02], c: V3[] = [[0.10, 0.38, 0.14], [0.28, 0.35, 0.10], [0.40, 0.27, -0.02], [0.27, 0.30, -0.20], [0.08, 0.34, -0.24]], lo = c.map((p): V3 => [p[0] * 0.86, 0.17, p[2] * 0.9]);
    f.paint(R).on('body', [0, 0.25, 0]).f([0.10, 0.38, 0.14], t, [-0.10, 0.38, 0.14]); for (let i = 0; i < 4; i++) f.ff(t, c[i], c[i + 1]); f.f(t, c[4], [-0.08, 0.34, -0.24]);
    f.paint(L).f(c[0], lo[0], [-lo[0][0], 0.17, lo[0][2]], [-0.10, 0.38, 0.14]); for (let i = 0; i < 4; i++) f.ff(c[i], c[i + 1], lo[i + 1], lo[i]); f.ff([0, 0.15, 0], lo[0], lo[1]).ff([0, 0.15, 0], lo[1], lo[2]);
    for (const s of [1, -1]) {
      const S = (x: number, y: number, z: number): V3 => [s * x, y, z], n = s > 0 ? 'L' : 'R', q = s > 0 ? 'l' : 'r';
      f.paint(R).limb('eye' + n, S(0.10, 0.37, 0.12), S(0.11, 0.50, 0.14), 0.02, 0.022); f.eye('eye' + n, S(0.11, 0.53, 0.15), 0.045, [s * 0.1, 0.1, 1]);
      f.limb('arm' + n, S(0.32, 0.27, 0.10), S(0.52, 0.40, 0.18), 0.05, 0.045).on('claw' + n, S(0.60, 0.58, 0.2)).f(S(0.50, 0.38, 0.19), S(0.72, 0.52, 0.22), S(0.66, 0.80, 0.24)).f(S(0.50, 0.38, 0.19), S(0.66, 0.80, 0.24), S(0.58, 0.58, 0.29)).f(S(0.50, 0.38, 0.19), S(0.58, 0.58, 0.29), S(0.44, 0.76, 0.24)).f(S(0.50, 0.38, 0.19), S(0.44, 0.76, 0.24), S(0.42, 0.50, 0.20)).paint('#a83420').f(S(0.50, 0.38, 0.19), S(0.72, 0.52, 0.22), S(0.66, 0.80, 0.24), S(0.58, 0.58, 0.14), S(0.44, 0.76, 0.24), S(0.42, 0.50, 0.20)).paint(R);
      for (const [i, z] of [[1, 0.03], [2, -0.08], [3, -0.19]] as const) { const k = 0.26 + 0.03 * i; f.limb(q + i, S(0.30, 0.22, z), S(k + 0.22, 0.27, z * 1.5), 0.032, 0.028).limb(q + i, S(k + 0.22, 0.27, z * 1.5), S(k + 0.30, 0, z * 1.9), 0.028, 0.006, { same: true }); }
    }
    f.paint('#8f2c1c').on('body').leaf([-0.05, 0.285, 0.152], [0.05, 0.285, 0.152], [0, 0.262, 0.154]);
  },
};

// ───────────────────────────────────────── crocodile
const crocodile: Model = {
  id: 'crocodile', h: 0.36, gait: 'swim', pose: 1.15, speed: 0.7, print: { kind: 'scales', scale: 9, color: '#3c6d43', amount: 0.55, side: true },
  joints: [['body', null, [0, 0.2, 0]], ['head', 'body', [0, 0.24, 0.40], 'x', 160, 3], ['jaw', 'head', [0, 0.20, 0.46], 'x', 25, 6], ['s1', 'body', [0, 0.2, -0.40], 'y', 170, 1], ['s2', 's1', [0, 0.18, -0.75], 'y', -170, 2], ['fl', 'body', [0.17, 0.16, 0.26], 'z', -110, 4], ['fr', 'body', [-0.17, 0.16, 0.26], 'z', 110, 4], ['bl', 'body', [0.17, 0.16, -0.28], 'z', -110, 5], ['br', 'body', [-0.17, 0.16, -0.28], 'z', 110, 5]],
  make(f) {
    const G = '#5f9a57', B = '#e8dba2', col = (_i: number, low: boolean): Col => (low ? B : G);
    f.loft('body', [[0.42, 0.34, 0.14, 0.22, 0.10], [0.16, 0.37, 0.22, 0.21, 0.06], [-0.16, 0.38, 0.22, 0.21, 0.06], [-0.42, 0.33, 0.15, 0.20, 0.09]], { cap0: false, cap1: false, col });
    f.loft('s1', [[-0.42, 0.33, 0.15, 0.20, 0.09], [-0.76, 0.26, 0.08, 0.17, 0.10]], { cap0: false, cap1: false, col }); f.loft('s2', [[-0.76, 0.26, 0.08, 0.17, 0.10], [-1.15, 0.20, 0.004, 0.18, 0.16]], { cap0: false, col });
    f.loft('head', [[0.40, 0.36, 0.14, 0.25, 0.20], [0.56, 0.36, 0.15, 0.24, 0.20], [0.78, 0.28, 0.09, 0.22, 0.20], [1.05, 0.27, 0.075, 0.21, 0.20]], { cap0: false, col }); f.paint(G).on('head', [0, 0.2, 0.55]); for (const s of [1, -1]) f.f([s * 0.04, 0.34, 0.60], [s * 0.12, 0.33, 0.58], [s * 0.08, 0.43, 0.54]).f([s * 0.04, 0.34, 0.60], [s * 0.08, 0.43, 0.54], [s * 0.05, 0.35, 0.46]).f([s * 0.12, 0.33, 0.58], [s * 0.08, 0.43, 0.54], [s * 0.12, 0.33, 0.47]);
    f.eyes('head', [0.115, 0.375, 0.565], 0.028, [1, 0.25, 0.35]);
    f.loft('jaw', [[0.46, 0.195, 0.13, 0.17, 0.12], [0.76, 0.19, 0.085, 0.17, 0.13], [1.02, 0.19, 0.06, 0.18, 0.15]], { col: (_i, low) => (low ? B : '#d98a7a') });
    f.paint('#fffaf0'); for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const z = 0.62 + i * 0.075, x = s * (0.125 - i * 0.012); f.on('head').leaf([x, 0.215, z - 0.024], [x, 0.215, z + 0.024], [x * 0.98, 0.155, z]); }
    f.paint('#4a8048'); for (let i = 0; i < 9; i++) { const z = 0.34 - i * 0.12, y = i < 6 ? 0.36 : 0.36 - (i - 5) * 0.035; f.on(i < 6 ? 'body' : i < 8 ? 's1' : 's2').leaf([0, y, z + 0.05], [0, y + 0.085, z - 0.01], [0, y - 0.01, z - 0.06]); }
    for (const [j, x, z] of [['fl', 1, 0.26], ['fr', -1, 0.26], ['bl', 1, -0.28], ['br', -1, -0.28]] as const) f.paint(G).limb(j, [x * 0.17, 0.18, z], [x * 0.30, 0.12, z + 0.05], 0.05, 0.04).limb(j, [x * 0.30, 0.12, z + 0.05], [x * 0.30, 0, z + 0.10], 0.04, 0.05, { same: true });
  },
};

// ───────────────────────────────────────── turtle
const turtle: Model = {
  id: 'turtle', h: 0.34, gait: 'legs', pose: 0.9, speed: 0.28,
  joints: [['body', null, [0, 0.18, 0]], ['head', 'body', [0, 0.20, 0.32], 'x', 165, 5], ['fl', 'body', [0.24, 0.14, 0.20], 'z', -140, 2], ['fr', 'body', [-0.24, 0.14, 0.20], 'z', 140, 2], ['bl', 'body', [0.24, 0.14, -0.22], 'z', -140, 3], ['br', 'body', [-0.24, 0.14, -0.22], 'z', 140, 3], ['tail', 'body', [0, 0.14, -0.36], 'x', -150, 4]],
  make(f) {
    const hex = (r: number, y: number, k = 1): V3[] => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a) * r * 0.86, y, Math.cos(a) * r * k]; }), a = hex(0.17, 0.44, 1.05), b = hex(0.40, 0.24, 1.0), S = ['#4f7f58', '#7aa565', '#5d8f5e'];
    f.on('body', [0, 0.2, 0]).paint('#8fb872').f(...a); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, m = mid(b[i], b[j]), M: V3 = [m[0] * 1.06, 0.25, m[2] * 1.06]; f.paint(S[i % 3]).f(a[i], a[j], M).paint(S[(i + 1) % 3]).f(a[i], M, b[i]).f(a[j], b[j], M); f.paint('#e3cf97').f(b[i], M, [M[0] * 0.8, 0.10, M[2] * 0.8], [b[i][0] * 0.8, 0.10, b[i][2] * 0.8]).f(M, b[j], [b[j][0] * 0.8, 0.10, b[j][2] * 0.8], [M[0] * 0.8, 0.10, M[2] * 0.8]); }
    const K = '#a8bf78'; f.paint(K).loft('head', [[0.30, 0.24, 0.05, 0.18, 0.13], [0.46, 0.33, 0.085, 0.25, 0.19], [0.60, 0.34, 0.08, 0.27, 0.20], [0.70, 0.27, 0.02, 0.25, 0.22]]); f.eyes('head', [0.07, 0.30, 0.60], 0.022, [1, 0.3, 0.6]);
    for (const [j, x, z] of [['fl', 1, 0.22], ['fr', -1, 0.22], ['bl', 1, -0.24], ['br', -1, -0.24]] as const) f.paint(K).limb(j, [x * 0.22, 0.16, z], [x * 0.38, 0.0, z * 1.5], 0.065, 0.055, { flat: 0.7 });
    f.limb('tail', [0, 0.14, -0.34], [0, 0.06, -0.50], 0.035, 0);
  },
};

// ───────────────────────────────────────── octopus, with a headband, because he is about to work
const octopus: Model = {
  id: 'octopus', h: 0.62, gait: 'legs', pose: 0, speed: 0.7, print: { kind: 'dots', scale: 9, color: '#f0967c', amount: 0.35 },
  joints: [['body', null, [0, 0.42, 0]], ['head', 'body', [0, 0.50, 0], 'x', 100, 5], ...Array.from({ length: 8 }, (_, i): Hinge => { const a = ((i + 0.5) / 8) * Math.PI * 2; return ['a' + i, 'body', [Math.sin(a) * 0.16, 0.36, Math.cos(a) * 0.16], [Math.cos(a), 0, -Math.sin(a)], 120, 1 + (i % 4)]; }), ...Array.from({ length: 8 }, (_, i): Hinge => { const a = ((i + 0.5) / 8) * Math.PI * 2; return ['b' + i, 'a' + i, [Math.sin(a) * 0.42, 0.10, Math.cos(a) * 0.42], [Math.cos(a), 0, -Math.sin(a)], -150, 2 + (i % 4)]; })],
  make(f) {
    const R = '#d9553a', ring = (r: number, y: number, z = 0, t = 0): V3[] => Array.from({ length: 8 }, (_, i) => { const a = ((i + t) / 8) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.92 + z]; });
    const A = ring(0.17, 0.38), B = ring(0.21, 0.52), C = ring(0.30, 0.74, -0.02), D = ring(0.22, 0.98, -0.05), T: V3 = [0, 1.08, -0.07];
    f.on('head', [0, 0.7, 0]).paint(R); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; f.paint(R).f(A[i], A[j], B[j], B[i]).f(C[i], C[j], D[j]).f(C[i], D[j], D[i]).f(D[i], D[j], T); f.paint('#fbf6ea').f(B[i], B[j], mid(B[j], C[j], 0.42), mid(B[i], C[i], 0.42)); f.paint(R).f(mid(B[i], C[i], 0.42), mid(B[j], C[j], 0.42), C[j], C[i]); }
    f.paint('#fbf6ea').on('head').leaf([0.22, 0.60, 0.08], [0.40, 0.70, 0.02], [0.36, 0.60, 0.04]).leaf([0.22, 0.59, 0.08], [0.38, 0.52, 0.02], [0.30, 0.50, 0.04]);
    f.eyes('head', [0.085, 0.485, 0.205], 0.035, [0.25, 0.1, 1]); f.paint('#a83822').on('head', [0, 0.4, 0]).f([0.035, 0.43, 0.185], [0.02, 0.46, 0.20], [-0.02, 0.46, 0.20], [-0.035, 0.43, 0.185], [-0.02, 0.40, 0.185], [0.02, 0.40, 0.185]).limb('head', [0, 0.43, 0.17], [0, 0.41, 0.27], 0.04, 0.05, { same: true });
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2, d = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; f.paint(R).limb('a' + i, d(0.12, 0.40), d(0.42, 0.09), 0.07, 0.05).limb('b' + i, d(0.42, 0.09), d(0.62, 0.03), 0.05, 0.034).limb('b' + i, d(0.62, 0.03), d(0.72, 0.13), 0.034, 0.0, { same: true }); }
  },
};
const squid: Model = {
  id: 'squid', h: 0.70, gait: 'swim', pose: 0.2, speed: 1.2, print: { kind: 'dots', scale: 12, color: '#f3b9a8', amount: 0.5 },
  joints: [['body', null, [0, 0.4, 0]], ['head', 'body', [0, 0.42, 0], 'x', 60, 3], ...Array.from({ length: 6 }, (_, i): Hinge => { const a = ((i + 0.5) / 6) * Math.PI * 2; return ['a' + i, 'body', [Math.sin(a) * 0.08, 0.36, Math.cos(a) * 0.08], [Math.cos(a), 0, -Math.sin(a)], 150, 1 + (i % 3)]; })],
  make(f) {
    const W = '#fbeee4', S: V3[] = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a), 0, Math.cos(a)]; }), at = (i: number, r: number, y: number): V3 => [S[i % 6][0] * r, y, S[i % 6][2] * r * 0.8];
    f.on('head', [0, 0.7, 0]).paint(W); for (let i = 0; i < 6; i++) f.f(at(i, 0.13, 0.50), at(i + 1, 0.13, 0.50), at(i + 1, 0.16, 0.80), at(i, 0.16, 0.80)).f(at(i, 0.16, 0.80), at(i + 1, 0.16, 0.80), [0, 1.22, 0]).f(at(i, 0.09, 0.36), at(i + 1, 0.09, 0.36), at(i + 1, 0.13, 0.50), at(i, 0.13, 0.50));
    f.paint('#f0c6b6').leaves([0.02, 1.20, 0], [0.30, 0.98, 0], [0.10, 0.88, 0]); f.eyes('head', [0.075, 0.42, 0.075], 0.035, [0.6, 0, 1]);
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI * 2, d = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; f.paint(i % 2 ? W : '#f0c6b6').limb('a' + i, d(0.05, 0.38), d(0.12, 0.16), 0.035, 0.028).limb('a' + i, d(0.12, 0.16), d(0.17, 0), 0.028, 0.004, { same: true }); }
  },
};
const frogs: Model = {
  id: 'frog', h: 0.36, gait: 'hop', pose: 0.55, speed: 1.2,
  joints: [['body', null, [0, 0.16, 0]], ['head', 'body', [0, 0.26, 0.12], 'x', 150, 3], ['jaw', 'head', [0, 0.24, 0.10], 'x', 30, 5], ['fl', 'body', [0.17, 0.18, 0.12], 'x', -120, 1], ['fr', 'body', [-0.17, 0.18, 0.12], 'x', -120, 1], ['bl', 'body', [0.18, 0.12, -0.16], 'x', 130, 2], ['br', 'body', [-0.18, 0.12, -0.16], 'x', 130, 2]],
  make(f) {
    const G = '#6aa84f', B = '#eef0c4'; f.loft('body', [[0.16, 0.34, 0.16, 0.24, 0.10], [-0.06, 0.36, 0.20, 0.20, 0.06], [-0.30, 0.18, 0.10, 0.12, 0.06]], { cap0: false, col: (_i, low) => (low ? B : G) });
    const t: V3 = [0, 0.42, 0.12], n: V3 = [0, 0.33, 0.40], c: V3 = [0.20, 0.30, 0.14], e: V3 = [0.11, 0.42, 0.18], m: V3 = [0.13, 0.31, 0.33], bk: V3 = [0, 0.34, -0.02], u: V3 = [0, 0.29, 0.10];
    f.on('head', [0, 0.32, 0.14]).paint(G).ff(t, e, n).ff(e, m, n).ff(e, c, m).ff(t, bk, e).ff(bk, c, e).paint('#7a2f2a').ff(n, m, u).ff(m, c, u);
    f.on('jaw', [0, 0.25, 0.14]).paint(B).ff([0, 0.30, 0.38], [0.12, 0.29, 0.32], [0, 0.18, 0.24]).ff([0.12, 0.29, 0.32], [0.19, 0.28, 0.14], [0, 0.18, 0.24]).ff([0.19, 0.28, 0.14], [0.10, 0.18, 0.06], [0, 0.18, 0.24]).paint('#d9776a').f([0, 0.30, 0.38], [0.12, 0.29, 0.32], [0.19, 0.28, 0.14], [-0.19, 0.28, 0.14], [-0.12, 0.29, 0.32]);
    for (const s of [1, -1]) { f.on('head', [s * 0.11, 0.38, 0.16]).paint(G).f([s * 0.05, 0.42, 0.20], [s * 0.17, 0.40, 0.20], [s * 0.11, 0.52, 0.17]).f([s * 0.17, 0.40, 0.20], [s * 0.13, 0.38, 0.08], [s * 0.11, 0.52, 0.17]).f([s * 0.05, 0.42, 0.20], [s * 0.13, 0.38, 0.08], [s * 0.11, 0.52, 0.17]); f.eye('head', [s * 0.112, 0.455, 0.195], 0.032, [s * 0.35, 0.2, 1]); }
    for (const [j, s, k] of [['fl', 1, 0], ['fr', -1, 0], ['bl', 1, 1], ['br', -1, 1]] as const) if (k) f.paint(G).limb(j, [s * 0.14, 0.16, -0.16], [s * 0.33, 0.20, 0.02], 0.06, 0.05).limb(j, [s * 0.33, 0.20, 0.02], [s * 0.30, 0.03, -0.20], 0.05, 0.035, { same: true }).f([s * 0.26, 0, -0.22], [s * 0.38, 0, -0.18], [s * 0.36, 0, 0.02], [s * 0.26, 0.0, 0.0]); else f.paint(G).limb(j, [s * 0.16, 0.20, 0.10], [s * 0.21, 0.02, 0.18], 0.04, 0.03).f([s * 0.16, 0, 0.16], [s * 0.26, 0, 0.16], [s * 0.27, 0, 0.27], [s * 0.15, 0.0, 0.27]);
  },
};

export const SWIMMERS = {
  carp: fishy('carp', 0.40, { len: 0.95, tall: 0.30, wide: 0.12, back: '#fbf3e6', belly: '#fffaf0', fin: '#f3c9b0', dorsal: 0.55, tail: 1.2, whisk: '#e0a070', patch: (i, low) => (low ? '#fffaf0' : ['#e2552f', '#fbf3e6', '#e2552f', '#fbf3e6', '#2f2a2e'][i]) }, { print: { kind: 'scales', scale: 13, color: '#c98a62', amount: 0.30, side: true } }),
  fish: fishy('fish', 0.40, { len: 0.72, tall: 0.30, wide: 0.09, back: '#3f78a8', belly: '#dfeef2', fin: '#2c5680', dorsal: 0.6 }, { print: { kind: 'scales', scale: 12, color: '#7fb0d0', amount: 0.45, side: true } }),
  goldfish: fishy('goldfish', 0.40, { len: 0.60, tall: 0.34, wide: 0.15, back: '#ee7a2a', belly: '#fbc46a', fin: '#f6a04a', dorsal: 0.75, tail: 1.5, veil: true, eye: 0.034 }, { print: { kind: 'scales', scale: 13, color: '#fbc46a', amount: 0.4, side: true } }),
  seabream: fishy('seabream', 0.46, { len: 0.80, tall: 0.42, wide: 0.11, back: '#d8504a', belly: '#f8c8b8', fin: '#c23a3a', dorsal: 0.55, face: '#e8746a', eye: 0.034 }, { print: { kind: 'dots', scale: 13, color: '#8fd0e0', amount: 0.55, side: true } }),
  salmon: fishy('salmon', 0.36, { len: 1.0, tall: 0.26, wide: 0.10, back: '#5f7f90', belly: '#f2b49a', fin: '#d98a78', dorsal: 0.4, face: '#8fa6b0' }, { print: { kind: 'dots', scale: 16, color: '#3b5562', amount: 0.5, side: true } }),
  shark: fishy('shark', 0.55, { len: 1.35, tall: 0.36, wide: 0.17, back: '#6f8494', belly: '#eef2f0', fin: '#5a6f80', dorsal: 1.25, tail: 1.1, eye: 0.022 }),
  pufferfish: fishy('pufferfish', 0.44, { len: 0.52, tall: 0.42, wide: 0.22, back: '#c9a24a', belly: '#fdf6e2', fin: '#e8c66a', dorsal: 0.2, tail: 0.5, spikes: true, eye: 0.04 }),
  crab, crocodile, turtle, octopus, squid, frog: frogs,
} satisfies Record<string, Model>;
