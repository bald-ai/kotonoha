/** Four legs and a mind of their own. One pattern for all of them: a ridge, a wedge of a head, four strips. */
import type { Col, V3 } from '../../../kit/geo';
import type { Fold, Hinge, Station } from '../fold';
import type { Model } from '../thing';

export interface Beast {
  /** Hip height, body length, half width. */ hip: number; len: number; wide: number;
  /** Where the head sits, how big, how long the snout, how wide the cheeks. */ head: V3; big: number; snout: number; cheek?: number; /** snout points down */ droop?: number;
  coat: Col; belly?: Col; face?: Col; legs?: Col; socks?: Col; nose?: Col;
  ears: 'tri' | 'long' | 'round' | 'flop' | 'big' | 'leaf'; ear?: Col; earIn?: Col;
  tail: 'up' | 'curl' | 'brush' | 'stub' | 'whip' | 'fan'; tailC?: Col; tip?: Col;
  /** Thickness of the back and the rump, 1 = normal. */ fat?: number; arch?: number; leg?: number;
  /** Colour per piece of the body. */ patch?: (i: number, low: boolean) => Col;
  extra?: (f: Fold, at: BeastAt) => void;
}
export interface BeastAt { head: V3; s: number; top: V3; temple: V3; brow: V3; cheek: V3; nose: V3; back: V3; body: (z: number) => { top: number; side: number } }

export const beastJoints = (b: Beast): Hinge[] => {
  const L = b.len / 2, h = b.hip, [, hy, hz] = b.head, s = b.big;
  return [
    ['body', null, [0, h, 0]], ['head', 'body', [0, (hy - s * 0.25 + h) / 2 + 0.12, L * 0.8], 'x', 165, 5], ['jaw', 'head', [0, hy - s * 0.18, hz + s * 0.1]],
    ['earL', 'head', [s * 0.30, hy + s * 0.36, hz], 'z', 150, 6], ['earR', 'head', [-s * 0.30, hy + s * 0.36, hz], 'z', -150, 6],
    ['t1', 'body', [0, h * 1.15, -L * 0.95], 'x', -170, 3], ['t2', 't1', [0, h * 1.15 + 0.2, -L * 1.25], 'x', 150, 4],
    ['fl', 'body', [b.wide * 0.62, h * 0.95, L * 0.66], 'x', -120, 1], ['fr', 'body', [-b.wide * 0.62, h * 0.95, L * 0.66], 'x', -120, 1],
    ['bl', 'body', [b.wide * 0.66, h * 0.98, -L * 0.66], 'x', 120, 2], ['br', 'body', [-b.wide * 0.66, h * 0.98, -L * 0.66], 'x', 120, 2],
  ];
};
export function beast(f: Fold, b: Beast): void {
  const L = b.len / 2, h = b.hip, w = b.wide, k = b.fat ?? 1, a = b.arch ?? 0, belly = b.belly ?? b.coat, lw = b.leg ?? 0.055;
  const S: Station[] = [
    [L * 1.02, h * 1.12 + 0.10 * k, w * 0.45, h * 1.0, h * 0.80], [L * 0.62, h * 1.10 + 0.20 * k, w, h * 1.02, h * 0.66], [0, h * 1.06 + 0.20 * k + a, w * 1.04, h * 1.0, h * 0.70],
    [-L * 0.60, h * 1.10 + 0.21 * k, w * 1.10, h * 1.04, h * 0.72], [-L * 1.02, h * 1.06 + 0.08 * k, w * 0.40, h * 0.98, h * 0.84],
  ];
  f.paint(b.coat).loft('body', S, { col: b.patch ?? ((_i, low) => (low ? belly : b.coat)) });
  // ── head
  const [hx, hy, hz] = b.head, s = b.big, at = (x: number, y: number, z: number): V3 => [hx + x * s, hy + y * s, hz + z * s], ck = b.cheek ?? 0.46, d = b.droop ?? 0;
  const top = at(0, 0.50, 0), brow = at(0, 0.30, 0.34), nose = at(0, -0.02 - d, b.snout), chin = at(0, -0.26 - d * 0.7, b.snout * 0.72), cheek = at(ck, -0.10, 0.02), temple = at(0.36, 0.34, -0.02), back = at(0, 0.08, -0.42), throat = at(0, -0.34, -0.06), side = at(0.15, -0.12 - d * 0.6, b.snout * 0.80);
  const F = b.face ?? b.coat;
  f.on('head', at(0, 0, 0)).paint(b.coat).ff(top, temple, brow).ff(top, back, temple).ff(temple, back, cheek).paint(F).ff(brow, temple, cheek).ff(brow, cheek, side).ff(brow, side, nose).paint(b.belly ?? F).ff(cheek, back, throat).ff(side, cheek, throat, chin).ff(nose, side, chin);
  f.eyeOn('head', brow, temple, cheek, 0.30, 0.36, s * 0.062);
  f.on('head', at(0, -0.1, b.snout * 0.8)).paint(b.nose ?? '#2a2226').ff(at(0, 0.03 - d, b.snout + 0.03), at(0.075, 0.01 - d, b.snout - 0.05), at(0, -0.08 - d, b.snout + 0.005)).f(at(0, 0.03 - d, b.snout + 0.03), at(0.075, 0.01 - d, b.snout - 0.05), at(-0.075, 0.01 - d, b.snout - 0.05));
  // the short neck between ridge and head
  f.on('body', [0, h, L * 0.5]).paint(b.coat).ff([0, S[1][1], L * 0.62], [0, hy + s * 0.05, hz - s * 0.36], [w * 0.7, h * 1.05, L * 0.8]).paint(belly).ff([0, hy + s * 0.05, hz - s * 0.36], [0, hy - s * 0.32, hz - s * 0.04], [w * 0.7, h * 1.05, L * 0.8]).ff([0, hy - s * 0.32, hz - s * 0.04], [0, h * 0.82, L * 1.0], [w * 0.7, h * 1.05, L * 0.8]);
  // ── ears
  const E = b.ear ?? b.coat, I = b.earIn ?? '#f0c9b8', e1 = at(0.07, 0.48, 0.03), e2 = at(0.40, 0.30, 0), e3 = at(0.22, 0.36, -0.16);
  const tip = b.ears === 'tri' ? at(0.36, 0.92, -0.02) : b.ears === 'long' ? at(0.26, 1.42, -0.10) : b.ears === 'round' ? at(0.42, 0.64, -0.04) : b.ears === 'flop' ? at(0.70, -0.02, 0.06) : b.ears === 'big' ? at(1.15, 0.10, -0.30) : at(0.86, 0.52, -0.06);
  for (const q of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * q, p[1], p[2]], J = q > 0 ? 'earL' : 'earR'; f.on(J, m(at(0.22, 0.30, -0.10))).paint(E);
    if (b.ears === 'round') { const u = at(0.10, 0.70, -0.02), v = at(0.48, 0.46, -0.02); f.leaf(m(e1), m(u), m(tip), m(v), m(e2)); f.paint(I).leaf(m(at(0.15, 0.52, 0.04)), m(at(0.17, 0.63, 0.03)), m(at(0.35, 0.57, 0.02)), m(at(0.36, 0.42, 0.04))); } else if (b.ears === 'big') { const u = at(0.55, 0.62, -0.10), v = at(1.05, 0.50, -0.22), z = at(0.72, -0.46, -0.10); f.leaf(m(e1), m(u), m(v), m(tip), m(z), m(e2)); } else {
      f.f(m(e1), m(e3), m(tip)).f(m(e3), m(e2), m(tip)).f(m(e1), m(e2), m(tip));
      const c = [0, 1, 2].map((i) => (e1[i] + e2[i] + tip[i]) / 3) as unknown as V3, z = b.ears === 'flop' ? 0.02 : 0.012, inr = (p: V3): V3 => [c[0] + (p[0] - c[0]) * 0.62, c[1] + (p[1] - c[1]) * 0.68, c[2] + (p[2] - c[2]) * 0.68 + z * s * 2];
      f.paint(I).f(m(inr(e1)), m(inr(e2)), m(inr(tip)));
    }
  }
  // ── legs
  const col = b.legs ?? b.coat, sock = b.socks ?? col;
  for (const [j, x, z, back2] of [['fl', 1, 1, false], ['fr', -1, 1, false], ['bl', 1, -1, true], ['br', -1, -1, true]] as const) {
    const X = x * w * 0.66, Z = z * L * 0.70, kn: V3 = [X, h * 0.42, Z + (back2 ? -0.045 : 0.01)], ft: V3 = [X, 0.02, Z + (back2 ? 0.0 : 0.02)];
    if (back2) f.on(j, [X * 0.6, h * 0.8, Z]).paint(col).f([X * 1.25, h * 1.06, Z + 0.02], [X * 1.30, h * 0.70, Z + 0.13], [X * 1.1, h * 0.36, Z - 0.03]).f([X * 1.25, h * 1.06, Z + 0.02], [X * 1.1, h * 0.36, Z - 0.03], [X * 1.05, h * 0.88, Z - 0.13]);
    f.paint(col).limb(j, [X, h * 0.92, Z], kn, lw * (back2 ? 1.25 : 1.1), lw * 0.82); f.paint(sock).limb(j, kn, ft, lw * 0.82, lw * 0.62, { same: true });
    f.about([X, 0.03, Z + 0.02]).ff([0, 0, 0], [0, 0, 0], [0, 0, 0]);   // keeps the facet count odd, so neighbours differ
    f.f([X - lw, 0, ft[2] - lw * 0.8], [X + lw, 0, ft[2] - lw * 0.8], [X, 0, ft[2] + lw * 2.0]).f([X - lw, 0, ft[2] - lw * 0.8], [X, 0, ft[2] + lw * 2.0], [X, lw * 1.3, ft[2]]).f([X + lw, 0, ft[2] - lw * 0.8], [X, 0, ft[2] + lw * 2.0], [X, lw * 1.3, ft[2]]);
  }
  // ── tail
  const r: V3 = [0, h * 1.12, -L * 0.98], T = b.tailC ?? b.coat, t = b.tail; f.paint(T);
  const seg = (j: string, p: V3, q: V3, wa: number, wb: number, c: Col) => f.paint(c).limb(j, p, q, wa, wb);
  if (t === 'up') { const m: V3 = [0, h + 0.36, -L * 1.22]; seg('t1', r, m, 0.045, 0.045, T); seg('t2', m, [0, h + 0.66, -L * 1.08], 0.045, 0.018, b.tip ?? T); }
  else if (t === 'whip') { const m: V3 = [0, h * 0.8, -L * 1.22]; seg('t1', r, m, 0.03, 0.025, T); seg('t2', m, [0, h * 0.35, -L * 1.3], 0.025, 0.05, b.tip ?? T); }
  else if (t === 'curl') { const m: V3 = [0, h + 0.34, -L * 1.14], n: V3 = [0, h + 0.50, -L * 0.72]; seg('t1', r, m, 0.07, 0.085, T); seg('t2', m, n, 0.085, 0.03, b.tip ?? T); }
  else if (t === 'brush' || t === 'fan') { const m: V3 = [0, h + (t === 'fan' ? 0.42 : 0.12), -L * (t === 'fan' ? 1.35 : 1.55)], n: V3 = [0, h + (t === 'fan' ? 0.78 : 0.30), -L * (t === 'fan' ? 1.02 : 2.05)]; seg('t1', r, m, 0.05, 0.13, T); f.paint(T); const q = [m[0], (m[1] + n[1]) / 2, (m[2] + n[2]) / 2] as V3; f.limb('t2', m, q, 0.13, 0.10); f.paint(b.tip ?? T).limb('t2', q, n, 0.10, 0, { same: true }); }
  else seg('t1', r, [0, h * 1.2, -L * 1.22], 0.06, 0.05, b.tip ?? T);
  b.extra?.(f, { head: b.head, s, top, temple, brow, cheek, nose, back, body: (z) => ({ top: h * 1.08 + 0.2 * k, side: w * (1 - Math.abs(z / L) * 0.2) }) });
}
const model = (id: string, h: number, b: Beast, m: Partial<Model> = {}): Model => ({ id, h, joints: beastJoints(b), make: (f) => beast(f, b), gait: 'walk', pose: 0.95, speed: 1.1, ...m });

const calico: Beast = {
  hip: 0.40, len: 0.78, wide: 0.15, head: [0, 0.76, 0.52], big: 0.42, snout: 0.44, cheek: 0.50, coat: '#f7efdf', belly: '#fbf6ea', socks: '#fbf6ea', ears: 'tri', ear: '#d9772f', earIn: '#f2b8a8', nose: '#d9807a', tail: 'up', tailC: '#2f2a2e', tip: '#2f2a2e', arch: 0.05, leg: 0.05,
  patch: (i, low) => (low ? '#fbf6ea' : ['#f7efdf', '#d9772f', '#2f2a2e', '#d9772f'][i]),
  extra: (f, a) => { // whiskers, and one black patch round the left eye side of the crown
    f.on('head', [a.head[0], a.head[1], a.head[2] - 0.2]).paint('#2f2a2e').f(a.top, a.temple, [a.brow[0] + 0.02, a.brow[1] + 0.03, a.brow[2] - 0.03]);
    for (const y of [0.015, -0.03]) for (const x of [1, -1]) f.on('head').paint('#5a5054').leaf([x * 0.06, a.nose[1] - 0.02 + y * 0.6, a.nose[2] - 0.05], [x * 0.30, a.nose[1] + 0.02 + y * 2, a.nose[2] - 0.10], [x * 0.30, a.nose[1] + 0.012 + y * 2, a.nose[2] - 0.10]);
  },
};
// ───────────────────────────────────────── the monkey, straight from its bath, towel on its head
const monkey: Model = {
  id: 'monkey', h: 0.66, gait: 'walk', pose: 0.45, speed: 1.2,
  joints: [['body', null, [0, 0.30, 0]], ['head', 'body', [0, 0.66, 0.04], 'x', 160, 4], ['armL', 'body', [0.17, 0.60, 0.02], 'z', -150, 2], ['armR', 'body', [-0.17, 0.60, 0.02], 'z', 150, 2], ['bl', 'body', [0.10, 0.26, 0], 'x', 130, 1], ['br', 'body', [-0.10, 0.26, 0], 'x', 130, 1], ['t1', 'body', [0, 0.28, -0.14], 'x', -150, 3], ['t2', 't1', [0, 0.40, -0.36], 'x', 150, 5], ['towel', 'head', [0, 1.02, 0.02], 'x', 150, 6]],
  make(f) {
    const B = '#a9794f', L = '#e6c79a', R = '#d9685a';
    f.paint(B).loft('body', [[0.12, 0.62, 0.10, 0.50, 0.34], [0.02, 0.70, 0.18, 0.46, 0.24], [-0.14, 0.62, 0.14, 0.42, 0.24], [-0.20, 0.48, 0.05, 0.40, 0.32]], { col: (_i, low) => (low ? L : B) });
    const c: V3 = [0, 0.86, 0.06], p = (x: number, y: number, z: number): V3 => [x, c[1] + y, c[2] + z], top = p(0, 0.19, -0.02), sd = p(0.18, 0.02, -0.02), br = p(0.10, 0.09, 0.15), ck = p(0.13, -0.09, 0.12), nz = p(0, -0.03, 0.20), ch = p(0, -0.16, 0.12), bk = p(0, 0.02, -0.18), un = p(0, -0.17, -0.04), bf = p(0, 0.11, 0.165);
    f.on('head', c).paint(B).ff(top, sd, br).ff(top, br, bf).ff(top, bk, sd).ff(sd, bk, un).ff(sd, un, ck).paint(R).ff(bf, br, nz).ff(br, ck, nz).ff(nz, ck, ch).paint(L).ff(br, sd, ck).ff(ck, un, ch);
    f.eyeOn('head', bf, br, nz, 0.42, 0.42, 0.026); f.paint('#8a3a34').on('head', p(0, 0, -0.3)).leaf(p(-0.045, -0.095, 0.165), p(0.045, -0.095, 0.165), p(0, -0.118, 0.16));
    for (const s of [1, -1]) { f.on('head', p(s * 0.15, 0, -0.1)).paint(R).f(p(s * 0.17, 0.05, -0.01), p(s * 0.27, 0.07, -0.03), p(s * 0.26, -0.03, -0.03), p(s * 0.17, -0.04, -0.01)); const A = s > 0 ? 'armL' : 'armR', G = s > 0 ? 'bl' : 'br'; f.paint(B).limb(A, [s * 0.16, 0.61, 0.02], [s * 0.29, 0.42, 0.06], 0.055, 0.045).limb(A, [s * 0.29, 0.42, 0.06], [s * 0.27, 0.23, 0.15], 0.045, 0.038, { same: true }).paint(R).limb(A, [s * 0.27, 0.24, 0.145], [s * 0.265, 0.17, 0.18], 0.04, 0.03, { same: true }); f.paint(B).limb(G, [s * 0.10, 0.29, 0], [s * 0.15, 0.15, 0.07], 0.07, 0.055).limb(G, [s * 0.15, 0.15, 0.07], [s * 0.13, 0.03, 0.0], 0.055, 0.04, { same: true }).paint(R).f([s * 0.08, 0, -0.05], [s * 0.18, 0, -0.05], [s * 0.19, 0, 0.12], [s * 0.08, 0, 0.12]).f([s * 0.08, 0, -0.05], [s * 0.18, 0, -0.05], [s * 0.13, 0.05, 0]).f([s * 0.08, 0, 0.12], [s * 0.19, 0, 0.12], [s * 0.13, 0.05, 0]); }
    f.paint(B).limb('t1', [0, 0.30, -0.15], [0, 0.40, -0.36], 0.03, 0.03).limb('t2', [0, 0.40, -0.36], [0, 0.66, -0.40], 0.03, 0.02);
    f.on('towel', p(0, 0, 0)).paint('#fbf6ea').f(p(-0.13, 0.17, 0.12), p(0.13, 0.17, 0.12), p(0.13, 0.17, -0.12), p(-0.13, 0.17, -0.12)).f(p(-0.13, 0.215, 0.12), p(0.13, 0.215, 0.12), p(0.13, 0.215, -0.12), p(-0.13, 0.215, -0.12)).f(p(-0.13, 0.17, 0.12), p(0.13, 0.17, 0.12), p(0.13, 0.215, 0.12), p(-0.13, 0.215, 0.12)).paint('#2f6aa0').f(p(-0.132, 0.183, 0.123), p(0.132, 0.183, 0.123), p(0.132, 0.198, 0.123), p(-0.132, 0.198, 0.123)).paint('#eee6d2').ff(p(0.13, 0.17, 0.12), p(0.13, 0.17, -0.12), p(0.13, 0.215, -0.12), p(0.13, 0.215, 0.12));
  },
};
export const BEASTS = {
  monkey,
  cat: model('cat', 0.62, calico),
  dog: model('dog', 0.60, { hip: 0.42, len: 0.80, wide: 0.17, head: [0, 0.82, 0.50], big: 0.44, snout: 0.60, cheek: 0.52, coat: '#d08a44', belly: '#fbf1dc', face: '#fbf1dc', socks: '#fbf1dc', ears: 'tri', earIn: '#f4d6b8', tail: 'curl', tip: '#fbf1dc', leg: 0.058, extra: (f, a) => { f.on('head', a.head).paint('#d08a44').ff([0, a.brow[1] + 0.005, a.brow[2] + 0.008], [0.055, a.nose[1] + 0.03, a.nose[2] - 0.09], [0, a.nose[1] + 0.02, a.nose[2] - 0.02]); f.on('body', [0, 0.4, 0.2]).paint('#c23b2c').ff([0, 0.60, 0.40], [0.15, 0.55, 0.40], [0.13, 0.49, 0.44], [0, 0.45, 0.50]); } }),
  fox: model('fox', 0.62, { hip: 0.42, len: 0.80, wide: 0.13, head: [0, 0.80, 0.54], big: 0.42, snout: 0.78, cheek: 0.50, coat: '#dd7a2c', belly: '#fdf3e2', face: '#e98f3f', legs: '#4a3530', ears: 'tri', ear: '#4a3530', earIn: '#fbe5cf', tail: 'brush', tip: '#fffaf0', leg: 0.045, arch: 0.02 }),
  tanuki: model('tanuki', 0.56, { hip: 0.34, len: 0.72, wide: 0.23, head: [0, 0.74, 0.46], big: 0.48, snout: 0.56, cheek: 0.60, coat: '#8f7358', belly: '#e9d6b4', face: '#4b3b34', legs: '#4b3b34', ears: 'round', ear: '#6a5342', earIn: '#d9c19a', tail: 'brush', tip: '#4b3b34', fat: 1.5, leg: 0.06, extra: (f, a) => { f.on('head', [0, a.head[1], a.head[2] - 0.1]).paint('#6faa6a').leaf([0, a.top[1] + 0.005, a.top[2] + 0.06], [0.09, a.top[1] + 0.05, a.top[2]], [0, a.top[1] + 0.07, a.top[2] - 0.12], [-0.09, a.top[1] + 0.05, a.top[2]]); } }),
  rabbit: model('rabbit', 0.60, { hip: 0.26, len: 0.52, wide: 0.16, head: [0, 0.56, 0.34], big: 0.40, snout: 0.42, cheek: 0.48, coat: '#f6f0ea', belly: '#fffdf8', ears: 'long', earIn: '#f0a9ae', nose: '#e08a94', tail: 'stub', tip: '#ffffff', fat: 1.25, leg: 0.05, arch: 0.05 }, { gait: 'hop' }),
  deer: model('deer', 0.95, { hip: 0.62, len: 0.80, wide: 0.15, head: [0, 1.24, 0.60], big: 0.36, snout: 0.80, cheek: 0.42, droop: 0.10, coat: '#b9743c', belly: '#f7e8cf', face: '#c98a52', socks: '#7a4a2c', ears: 'leaf', earIn: '#f4d9c0', tail: 'stub', tip: '#ffffff', leg: 0.042, extra: (f, a) => { for (const x of [1, -1]) { f.on(x > 0 ? 'earL' : 'earR').paint('#e8d3a6'); const p = (u: number, v: number, w: number): V3 => [x * u, a.top[1] + v, a.top[2] + w]; f.limb(x > 0 ? 'earL' : 'earR', p(0.05, -0.02, 0), p(0.16, 0.26, -0.06), 0.022, 0.016, { same: true }).limb(x > 0 ? 'earL' : 'earR', p(0.16, 0.26, -0.06), p(0.13, 0.50, 0.02), 0.016, 0.004, { same: true }).limb(x > 0 ? 'earL' : 'earR', p(0.14, 0.20, -0.05), p(0.27, 0.36, 0.06), 0.014, 0.003, { same: true }).limb(x > 0 ? 'earL' : 'earR', p(0.09, 0.08, -0.02), p(0.10, 0.20, 0.12), 0.013, 0.003, { same: true }); } } }, { print: { kind: 'dots', scale: 7, color: '#fff3dc', amount: 0.85, side: true } }),
  pig: model('pig', 0.52, { hip: 0.30, len: 0.80, wide: 0.24, head: [0, 0.56, 0.52], big: 0.44, snout: 0.60, cheek: 0.54, coat: '#efa5a2', belly: '#f8c9c0', ears: 'flop', earIn: '#e08a8c', nose: '#e08a8c', tail: 'stub', tip: '#e08a8c', fat: 1.9, leg: 0.062, extra: (f, a) => { const z = a.nose[2] + 0.02, y = a.nose[1]; f.on('head', [0, y, z - 0.2]).paint('#e28e8e').f([0.10, y + 0.02, z], [0.05, y + 0.07, z], [-0.05, y + 0.07, z], [-0.10, y + 0.02, z], [-0.06, y - 0.06, z], [0.06, y - 0.06, z]); for (const x of [1, -1]) f.paint('#8f4a50').f([x * 0.02, y + 0.03, z + 0.008], [x * 0.055, y + 0.03, z + 0.008], [x * 0.045, y - 0.025, z + 0.008], [x * 0.025, y - 0.025, z + 0.008]); } }),
  bear: model('bear', 0.78, { hip: 0.38, len: 0.90, wide: 0.27, head: [0, 0.86, 0.54], big: 0.46, snout: 0.60, cheek: 0.56, coat: '#4a3a36', belly: '#5d4a42', face: '#5d4a42', ears: 'round', ear: '#4a3a36', earIn: '#a97f62', tail: 'stub', fat: 2.0, leg: 0.085, extra: (f) => { f.on('body', [0, 0.4, 0.2]).paint('#f6ead2').ff([0, 0.50, 0.50], [0.14, 0.60, 0.44], [0.10, 0.52, 0.47], [0, 0.43, 0.51]); } }),
  cow: model('cow', 0.80, { hip: 0.46, len: 1.0, wide: 0.24, head: [0, 0.94, 0.66], big: 0.44, snout: 0.66, cheek: 0.46, droop: 0.12, coat: '#f8f3e8', belly: '#fffaf0', face: '#2f2a2e', nose: '#e8a8a0', ears: 'leaf', ear: '#2f2a2e', tail: 'whip', tip: '#2f2a2e', fat: 1.7, leg: 0.07, patch: (i, low) => (low ? '#f8f3e8' : ['#2f2a2e', '#f8f3e8', '#2f2a2e', '#f8f3e8'][i]), extra: (f, a) => { for (const x of [1, -1]) f.paint('#e6d3a8').limb(x > 0 ? 'earL' : 'earR', [x * 0.10, a.top[1] - 0.02, a.top[2]], [x * 0.20, a.top[1] + 0.13, a.top[2] + 0.03], 0.03, 0.004, { same: true }); } }),
  horse: model('horse', 0.95, { hip: 0.60, len: 0.95, wide: 0.17, head: [0, 1.22, 0.72], big: 0.40, snout: 0.92, cheek: 0.36, droop: 0.22, coat: '#5f8fb0', belly: '#a9cddc', face: '#5f8fb0', socks: '#eaf4f4', ears: 'tri', tail: 'brush', tailC: '#eaf4f4', tip: '#ffffff', leg: 0.05, extra: (f, a) => { for (let i = 0; i < 5; i++) { const t = i / 4, y = a.top[1] - t * 0.42, z = a.top[2] - 0.05 - t * 0.30; f.on(i < 2 ? 'head' : 'body').paint(i % 2 ? '#ffffff' : '#dcecee').leaf([0, y + 0.05, z + 0.03], [0, y + 0.10, z - 0.12], [0, y - 0.05, z - 0.16], [0, y - 0.08, z - 0.02]); } } }, { print: { kind: 'waves', scale: 5, color: '#cfe4ea', amount: 0.7, side: true } }),
  squirrel: model('squirrel', 0.50, { hip: 0.24, len: 0.50, wide: 0.14, head: [0, 0.54, 0.34], big: 0.38, snout: 0.46, cheek: 0.58, coat: '#b8683a', belly: '#fbeed6', face: '#c67a48', ears: 'tri', tail: 'fan', tip: '#e6b07a', fat: 1.2, leg: 0.042 }),
  elephant: model('elephant', 1.15, { hip: 0.62, len: 1.05, wide: 0.34, head: [0, 1.16, 0.70], big: 0.58, snout: 0.50, cheek: 0.50, droop: 0.2, coat: '#9fb0ba', belly: '#c0ccd0', nose: '#9fb0ba', ears: 'big', ear: '#b4c3ca', tail: 'whip', fat: 2.0, leg: 0.11, extra: (f, a) => { const [x, y, z] = a.nose; f.paint('#a9b9c2').limb('jaw', [x, y + 0.04, z - 0.04], [x, y - 0.34, z + 0.12], 0.10, 0.075).limb('jaw', [x, y - 0.34, z + 0.12], [x, y - 0.62, z + 0.20], 0.075, 0.055, { same: true }).limb('jaw', [x, y - 0.62, z + 0.20], [x, y - 0.66, z + 0.38], 0.055, 0.045, { same: true }); for (const s of [1, -1]) f.paint('#fdf6e6').limb('head', [s * 0.14, y - 0.06, z - 0.02], [s * 0.18, y - 0.30, z + 0.22], 0.035, 0.004, { same: true }); } }),
} satisfies Record<string, Model>;
