/**
 * The last island. It has been listening the whole time.
 *
 * One puppet: a shell of six-sided plates over a dome of gold (so that the gold shows as a net between them once the colour comes), a garden on
 * its back, a boulder that is a head, and an eye as big as a door. It faces +Z like everybody; the side towards the viewer is its left (+X).
 *
 *   t.lid = 1          the eye opens (0 = a boulder with a crack in it)
 *   t.rise = 1         comes out of the water, two metres, with everything that stands on it
 *   t.neck = 1         lifts its head
 *   t.swim = 1         paddles
 *   t.saddle(out)      where the ferry sits, in the world
 */
import { Euler, Quaternion, Vector3 } from 'three';
import { Actor } from '../core/actor';
import { damp } from '../core/ease';
import { PIGMENT, INK } from '../core/look-palette';
import { Puppet, Rig, type Joint } from '../core/puppet';
import { Geo, clamp, curve, lerp, mix, noise2, noise3, rng, smoothstep, TAU, type Part, type V2, type V3 } from '../kit/geo';
import { board } from './a2s1.land';

const P = PIGMENT;
export const SHELL = { rx: 4.35, rz: 5.35, h: 3.05 } as const;
/** Height of the shell over the water at a point of its own floor plan. */
export const dome = (x: number, z: number): number => { const e = Math.min(1, (x / SHELL.rx) ** 2 + (z / SHELL.rz) ** 2); return SHELL.h * Math.pow(1 - e, 0.62) - 0.25; };

const EYE: V3 = [0.80, 0.98, 6.70], ER = 0.60;
const RIG = new Rig([
  ['body', null, [0, 0, 0]], ['neckA', 'body', [0, -0.35, 4.5]], ['neckB', 'neckA', [0, 0.0, 5.55]], ['head', 'neckB', [0, 0.30, 6.25]], ['jaw', 'head', [0, 0.28, 6.6]],
  ['lidT', 'head', EYE], ['lidB', 'head', EYE], ['lidT2', 'head', [-EYE[0], EYE[1], EYE[2]]], ['lidB2', 'head', [-EYE[0], EYE[1], EYE[2]]], ['pupil', 'head', EYE],
  ['fl', 'body', [3.5, -0.75, 3.2]], ['fr', 'body', [-3.5, -0.75, 3.2]], ['bl', 'body', [3.2, -0.75, -3.6]], ['br', 'body', [-3.2, -0.75, -3.6]], ['tail', 'body', [0, -0.4, -5.2]],
  ['pine', 'body', [-0.9, 2.5, -1.7]], ['stone', 'body', [1.5, 2.2, 2.0]], ['birdA', 'pine', [-2.35, 4.9, -1.5]], ['birdB', 'pine', [-1.95, 4.95, -1.45]], ['drip', 'body', [0, 0, 0]],
]);
type J = (typeof RIG.names)[number];
const J = RIG.id;

/** Middle of the plates that carry a sign (local x, z), nearest to the viewer first. */
export const SIGN_PLATES: V2[] = [];

/** Soft joint along z. */
function skinBy(p: Part, f: (z: number) => readonly [number, number, number]): void { const { pos, bon } = p.g; p.g.boned = true; for (let i = p.v0; i < p.v1; i++) { const [a, b, w] = f(pos[i * 3 + 2]); bon[i * 4] = a; bon[i * 4 + 1] = b; bon[i * 4 + 2] = Math.round(w * 255); } }

function build(word: number): Geo {
  const g = new Geo(41), r = rng(17);
  g.paint({ word, joint: J.body });
  // ---- under everything: a dome of gold
  g.sheet(30, 9, (u, v) => { const a = u * TAU, e = 1.0 - v * 1.0, x = Math.cos(a) * SHELL.rx * e, z = -Math.sin(a) * SHELL.rz * e; return [x, dome(x, z) + 0.01, z]; }, { closedU: true, color: P.goldLeaf, kind: 'gold', line: 'thin' });
  // ---- six-sided plates, each a little pillow
  const D = 1.92; let n = 0;
  for (let i = -3; i <= 3; i++) for (let j = -4; j <= 4; j++) {
    const cx = D * 0.866 * i, cz = D * (j + (i & 1 ? 0.5 : 0)); if ((cx / SHELL.rx) ** 2 + (cz / SHELL.rz) ** 2 > 0.80) continue;
    const R = D * 0.577 * 0.905, top = (x: number, z: number, k: number): V3 => { const e = Math.hypot(x / SHELL.rx, z / SHELL.rz), q = e > 0.985 ? 0.985 / e : 1; return [x * q, dome(x * q, z * q) + k, z * q]; };
    const ring = (k: number, s: number) => Array.from({ length: 6 }, (_, c) => { const a = (c / 6) * TAU; return top(cx + Math.cos(a) * R * s, cz + Math.sin(a) * R * s, k); });
    const outer = ring(-0.02, 1.0), mid = ring(0.13, 0.95), inn = ring(0.20, 0.55), c0 = top(cx, cz, 0.22), hue = r();
    const col = mix(mix('#84a868', '#a6c47e', hue), '#b0a76c', 0.35 * r()), s = g.begin({ color: col, kind: 'stone', line: 'thin' });
    const O = outer.map((p) => g.v(...p)), M1 = mid.map((p) => g.v(...p)), M2 = mid.map((p) => g.v(...p)), I = inn.map((p) => g.v(...p)), C = g.v(...c0);
    for (let c = 0; c < 6; c++) { const d = (c + 1) % 6; g.q(O[d], O[c], M1[c], M1[d]); g.q(M2[d], M2[c], I[c], I[d]); g.t(I[d], I[c], C); }
    g.end(s).tint((x, y, z) => (Math.hypot(x - cx, z - cz) < R * 0.6 ? mix(col, P.moss, 0.55) : undefined)).shade(0.62, 1);
    if (cx > 1 && cz > -3.5 && cz < 4) SIGN_PLATES.push([cx, cz]); n++;
  }
  // ---- the rim: broad plates that go down under the water
  const m = 24; for (let i = 0; i < m; i++) {
    const a0 = (i / m) * TAU + 0.018, a1 = ((i + 1) / m) * TAU - 0.018, q = (a: number, e: number, y: number): V3 => [Math.cos(a) * SHELL.rx * e, y, -Math.sin(a) * SHELL.rz * e];
    const s = g.begin({ color: mix('#6f9468', '#93a86c', r()), kind: 'stone', line: 'thin' }), A = [q(a0, 0.90, dome(SHELL.rx * 0.9, 0) + 0.12), q(a1, 0.90, dome(SHELL.rx * 0.9, 0) + 0.12), q(a1, 1.10, 0.10), q(a0, 1.10, 0.10), q(a1, 1.20, -0.75), q(a0, 1.20, -0.75)].map((p) => g.v(...p));
    g.q(A[0], A[3], A[2], A[1]); g.q(A[3], A[5], A[4], A[2]); g.end(s).shade(0.5, 1);
  }
  g.sheet(24, 2, (u, v) => { const a = u * TAU, e = 1.20 - v * 0.55; return [Math.cos(a) * SHELL.rx * e, -0.75 - v * 0.55, Math.sin(a) * SHELL.rz * e]; }, { closedU: true, color: '#c9b98a', kind: 'skin', line: 'thin' });
  void n;

  // ---- what grows on its back. The rocks sit where plates meet, so it looks like any other island
  const rock = (x: number, z: number, q: number, sd: number, col: string) => g.ico(1, 2, { color: col, kind: 'stone', line: 'normal' }).noise(0.32, 1.4, sd).smooth(26).scale(q * 1.15, q * 0.8, q).tint((_x, y) => (y > q * 0.42 ? P.moss : undefined)).shade(0.5, 1).move(x, dome(x, z) + q * 0.12, z);
  for (const [x, z, q, sd] of [[-2.6, 0.7, 0.72, 1], [-1.9, 2.5, 0.52, 2], [2.4, -1.4, 0.60, 3], [0.4, -3.7, 0.78, 4], [3.3, 1.5, 0.42, 5], [-3.2, -1.9, 0.62, 6], [2.0, 3.55, 0.40, 7]] as const) rock(x, z, q, sd, '#8d938a');
  const bush = (x: number, z: number, q: number, sd: number) => g.group(() => { for (let i = 0; i < 4; i++) g.ico(q * r.range(0.6, 0.95), 1, { color: r.pick(['#5f8f55', '#74a262', '#8cb56e']) }).smooth(80).noise(0.2 * q, 2.4, sd + i).scale(1, 0.78, 1).move(r.range(-0.5, 0.5) * q, r.range(0.05, 0.35) * q, r.range(-0.4, 0.4) * q); }, { kind: 'foliage', oneId: true, line: 'thin' }).shade(0.4, 1).move(x, dome(x, z) + 0.1, z);
  bush(2.3, -2.6, 0.50, 11); bush(-2.1, -0.7, 0.75, 12); bush(-2.9, -3.0, 0.45, 13); bush(-1.9, 3.5, 0.5, 14); // none where the ferry will sit
  // grass: a few stiff blades, enough for a silhouette
  for (let i = 0; i < 46; i++) { const a = r() * TAU, e = Math.sqrt(r()) * 0.82, x = Math.cos(a) * SHELL.rx * e, z = Math.sin(a) * SHELL.rz * e, h = r.range(0.22, 0.5), y = dome(x, z) + 0.12, l = r.range(-0.2, 0.25); g.tri([x - 0.03, y, z], [x + 0.03, y, z], [x + l, y + h, z + 0.05], { double: true, color: r.pick(['#86a65c', '#a3b56a', '#6f9550']), kind: 'foliage', sway: 0.35, line: 'thin' }); }

  // ---- the crooked pine
  g.group(() => {
    const T = curve([[-0.9, 2.45, -1.7], [-0.72, 3.15, -1.66], [-1.25, 3.85, -1.6], [-1.05, 4.45, -1.62], [-1.75, 5.05, -1.55]], 14); g.tube(T, (t) => lerp(0.22, 0.07, t) * (1 + 0.5 * Math.pow(1 - Math.min(1, t * 5), 2)), { sides: 7, color: P.bark, kind: 'wood' });
    const bough = (from: V3, to: V3) => g.tube(curve([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.16, (from[2] + to[2]) / 2], to], 6), (t) => lerp(0.085, 0.035, t), { sides: 5, color: P.bark, kind: 'wood', line: 'thin' });
    const pads: [V3, number][] = [[[-1.95, 5.22, -1.5], 0.95], [[0.35, 4.15, -1.35], 0.82], [[-2.45, 4.10, -1.45], 0.90], [[-0.55, 4.78, -1.75], 0.66], [[-3.0, 3.35, -1.2], 0.55]];
    bough([-1.05, 4.0, -1.62], [0.1, 4.0, -1.4]); bough([-1.2, 3.8, -1.6], [-2.4, 3.98, -1.5]); bough([-1.0, 3.4, -1.62], [-2.9, 3.25, -1.25]);
    g.group(() => { for (const [c, q] of pads) for (let i = 0; i < 3; i++) { const dx = (i - 1) * q * 0.62, k = q * (i === 1 ? 0.78 : 0.58); g.sheet(12, 4, (u, v) => { const a = u * TAU, w = Math.sin(v * Math.PI * 0.5), e = 1 + 0.16 * Math.sin(a * 5 + c[0] * 3 + i); return [c[0] + dx + Math.cos(a) * k * e * (1 - v * v * 0.96), c[1] + w * k * 0.36 - 0.05, c[2] - Math.sin(a) * k * 0.7 * e * (1 - v * v * 0.96)]; }, { closedU: true, color: r.pick(['#2f6f58', '#3c8064', '#4f9070']) }).shade(0.35, 1);
      // tufts of needles along the edge
      for (let q2 = 0; q2 < 9; q2++) { const a = (q2 / 9) * Math.PI * 1.1 - 0.15, x = c[0] + dx + Math.cos(a) * k * 0.94, z = c[2] + Math.abs(Math.sin(a)) * k * 0.62, y = c[1] - 0.02; g.tri([x - 0.05, y, z], [x + 0.05, y, z], [x + Math.cos(a) * 0.20, y + 0.17, z + 0.06], { double: true, color: '#2a5f4c', sway: 0.2 }); } } }, { kind: 'foliage', oneId: true, line: 'thin', sway: 0.12 });
  }, { joint: J.pine });
  // two birds asleep on the lowest bough
  for (const [j, x, y, z] of [[J.birdA, -2.35, 4.9, -1.5], [J.birdB, -1.95, 4.95, -1.45]] as const) g.group(() => { g.ico(0.15, 2, { color: '#5f6f86', kind: 'matte' }).scale(1, 0.95, 1.25).move(0, 0.13, 0); g.ico(0.10, 1, { color: '#4d5d74' }).move(0, 0.27, 0.09); g.cone(0.028, 0.09, { sides: 4, color: P.amber }).rotX(1.5).move(0, 0.26, 0.17); for (const s of [-1, 1]) g.tri([s * 0.10, 0.20, 0.04], [s * 0.36, 0.17, -0.10], [s * 0.10, 0.09, -0.14], { double: true, color: '#76869d' }); }, { joint: j }).rotY(0.7).move(x, y + 0.42, z + 0.45);

  // ---- the old stone 島, leaning
  g.group(() => g.plate([[-0.42, -0.4], [0.44, -0.4], [0.46, 0.75], [0.32, 1.20], [0.02, 1.34], [-0.32, 1.20], [-0.45, 0.80]], 0.36, { color: P.stoneDeep, kind: 'stone', bevel: 0.07 }).cuts(4).noise(0.05, 1.2, 3).shade(0.5, 1), { joint: J.stone }).rotY(1.05).rotZ(0.16).move(1.5, 2.15, 2.0);

  // ---- its board. It stands on the shell and goes wherever the shell goes
  g.group(() => board(g, [0, 0, 0], 2, BOARD.size, { word, foot: -1.6 }), { joint: J.body }).rotY(BOARD.yaw).at(BOARD.at);

  // ---- neck and head
  const skin = '#a3b27c', belly = '#e2d6a8';
  skinBy(g.sheet(14, 12, (u, v) => { const a = u * TAU, z = lerp(3.9, 6.35, v), q = lerp(1.25, 0.88, smoothstep(0, 1, v)) * (1 + 0.05 * Math.sin(v * 22)); return [Math.cos(a) * q * 1.05, lerp(-0.55, 0.28, v) + Math.sin(a) * q * 0.82, z]; }, { closedU: true, color: skin, kind: 'stone', line: 'normal' }).flip().tint((_x, y, z) => (y < -0.45 + (z - 3.9) * 0.2 ? belly : undefined)), (z) => { const t = clamp((z - 4.1) / 2.2, 0, 1); return t < 0.5 ? [J.body, J.neckA, smoothstep(0, 0.34, t)] : [J.neckA, J.neckB, smoothstep(0.42, 0.86, t)]; });
  g.group(() => {
    // a boulder: cut by a few flat planes, moss on top, a crack where the eye is
    const cuts: [V3, number][] = [[[0, 1, 0.1], 0.80], [[0.9, 0.35, 0.25], 0.93], [[-0.9, 0.35, 0.25], 0.93], [[0.35, 0.2, 0.92], 0.95], [[-0.35, 0.2, 0.92], 0.95], [[0, -1, 0], 0.62]];
    g.ico(1, 3, { color: skin, kind: 'stone', line: 'bold' }).warp((p) => { const k = 1 + 0.07 * noise3(p[0] * 1.8, p[1] * 1.8, p[2] * 1.8, 5); p[0] *= k; p[1] *= k; p[2] *= k; for (const [c, d] of cuts) { const l = Math.hypot(c[0], c[1], c[2]), e = (p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / l - d; if (e > 0) { p[0] -= (c[0] / l) * e * 0.8; p[1] -= (c[1] / l) * e * 0.8; p[2] -= (c[2] / l) * e * 0.8; } } const f = Math.max(0, p[2]); p[0] *= 1 - 0.26 * f * f; p[1] *= 1 - 0.12 * f; }).smooth(34).scale(1.24, 1.12, 1.52).move(0, 0.78, 6.62).tint((x, y, z) => (y > 1.52 + 0.16 * noise2(x * 2, z * 2) ? P.moss : y < 0.36 ? belly : undefined)).shade(0.55, 1);
    // moss hair
    for (let i = 0; i < 26; i++) { const a = r.range(-1, 1), b = r.range(-0.7, 0.75), x = a * 0.7, z = 6.45 + b * 0.8, y = 1.60 - a * a * 0.12 - b * b * 0.10, h = r.range(0.16, 0.36); g.tri([x - 0.035, y, z], [x + 0.035, y, z], [x + r.range(-0.12, 0.16), y + h, z + 0.05], { double: true, color: r.pick(['#7fa860', '#94b56c']), kind: 'foliage', sway: 0.25, line: 'thin' }); }
    // nostrils, and a mouth that was a crack
    for (const s of [-1, 1]) g.ico(0.05, 1, { color: INK.sumi }).move(s * 0.16, 0.98, 8.0);
    g.tube(curve([[-1.02, 0.42, 7.0], [-0.62, 0.36, 7.72], [0, 0.40, 8.02], [0.62, 0.36, 7.72], [1.02, 0.42, 7.0]], 14), 0.026, { sides: 4, color: '#4a5238', line: 'thin' });
  }, { joint: J.head });
  // ---- the eye
  for (const s of [1, -1]) {
    const E: V3 = [s * EYE[0], EYE[1], EYE[2]], j = J.head;
    g.sphere(ER, { seg: s > 0 ? 20 : 10, color: '#f4e6c0', kind: 'matte', joint: j, line: 'normal' }).at(E);
    // iris: rings painted into a disc that lies on the ball
    g.group(() => { const k = 26; for (const [r0, r1, c, z] of [[0, 0.20, '#17130f', 0.012], [0.20, 0.27, '#b4601a', 0.010], [0.27, 0.37, '#e8962a', 0.009], [0.37, 0.455, '#f7c04a', 0.008], [0.455, 0.49, '#5a3010', 0.006]] as const) { const st = g.begin({ color: c, kind: r0 === 0 || r0 > 0.45 ? 'skin' : 'emissive', line: 'thin' }), ring = (q: number) => Array.from({ length: k }, (_, i) => { const a = (i / k) * TAU, y = Math.sin(a) * q, w = Math.cos(a) * q * (q < 0.21 ? 0.55 : 1), d = Math.sqrt(Math.max(0, ER * ER - y * y - w * w)) + z; return g.v(s * d, y, w); }); const A = ring(r1); if (r0 === 0) { const c0 = g.v(s * (ER + z), 0, 0); for (let i = 0; i < k; i++) { const n2 = (i + 1) % k; if (s > 0) g.t(c0, A[n2], A[i]); else g.t(c0, A[i], A[n2]); } } else { const B = ring(r0); for (let i = 0; i < k; i++) { const n2 = (i + 1) % k; if (s > 0) g.q(B[i], B[n2], A[n2], A[i]); else g.q(A[i], A[n2], B[n2], B[i]); } } g.end(st); }
      for (const [y, w, q] of [[0.20, 0.17, 0.095], [-0.17, -0.20, 0.045]] as const) g.sphere(q, { seg: 8, color: '#ffffff', kind: 'emissive' }).scale(0.4, 1, 1).move(s * (Math.sqrt(ER * ER - y * y - w * w) + 0.015), y, w); }, { joint: s > 0 ? J.pupil : j, oneId: true }).at(E);
    // lids: two shells of stone that meet in a crack
    for (const t of [1, -1]) g.sheet(16, 6, (u, v) => { const a = (u - 0.5) * Math.PI * 1.10, b = t * v * Math.PI * 0.5, q = ER + 0.045 + 0.02 * v; return [E[0] + s * Math.cos(a) * Math.cos(b) * q, E[1] + Math.sin(b) * q, E[2] + Math.sin(a) * Math.cos(b) * q]; }, { double: true, color: mix(skin, '#6f7c52', 0.35), kind: 'stone', joint: s > 0 ? (t > 0 ? J.lidT : J.lidB) : t > 0 ? J.lidT2 : J.lidB2, line: 'normal' });
  }
  // ---- flippers and a tail nobody has ever seen
  const flip = (j: number, x: number, z: number, L: number, back: number) => { const sg = Math.sign(x); g.sheet(6, 9, (u, v) => { const w = Math.sin(Math.min(1, v * 1.15 + 0.16) * Math.PI) * L * 0.27 + 0.10, a = (u - 0.5) * 2; return [x + sg * v * L, -0.75 - v * 0.25 + (1 - a * a) * 0.16 * (1 - v * 0.6), z + a * w - back * v * v * L * 0.5]; }, { double: true, color: skin, kind: 'stone', joint: j }).tint((q, _y, zz) => (Math.sin(q * 5) * Math.sin(zz * 5) > 0.2 ? mix(skin, '#6f7c52', 0.5) : undefined)); };
  flip(J.fl, 3.5, 3.2, 3.7, 1.1); flip(J.fr, -3.5, 3.2, 3.7, 1.1); flip(J.bl, 3.2, -3.6, 2.2, 0.8); flip(J.br, -3.2, -3.6, 2.2, 0.8);
  g.tube([[0, -0.4, -5.0], [0.15, -0.5, -6.0], [0.35, -0.55, -6.8]], (t) => 0.34 * (1 - t * 0.85), { sides: 7, color: skin, kind: 'stone', joint: J.tail });
  // ---- water running off the rim while it rises
  g.group(() => { const k = 30; for (let i = 0; i < k; i++) { const a = (i / k) * TAU + r.range(-0.06, 0.06), x = Math.cos(a) * SHELL.rx * 1.12, z = Math.sin(a) * SHELL.rz * 1.12, w = r.range(0.10, 0.34); g.sheet(1, 5, (u, v) => [x + Math.cos(a) * v * 0.5 - Math.sin(a) * (u - 0.5) * w * (1 - v * 0.3), 0.05 - v * 2.5, z + Math.sin(a) * v * 0.5 + Math.cos(a) * (u - 0.5) * w * (1 - v * 0.3)], { double: true, color: '#e6f1f6', kind: 'waterfall', line: 'thin' }); } }, { joint: J.drip });
  return g;
}

/** Its board, in its own coordinates. */
export const BOARD = { at: [2.55, 3.30, -3.35] as V3, yaw: 1.10, size: 1.0 } as const;

/** One flipper. */
function paddle(q: Joint, sg: number, p: number, a: number, sw: number): void { q.rz = sg * (0.10 + Math.sin(p) * 0.34 * a) * sw - sg * 0.16 * (1 - sw); q.ry = sg * Math.cos(p) * 0.36 * a * sw; q.rx = Math.cos(p) * 0.16 * sw; }
/** One of the two birds: 0 asleep .. 1 gone. */
function flutter(q: Joint, i: number, b: number, t: number): void {
  const k = clamp(b * 1.25 - i * 0.2, 0, 1), up = smoothstep(0, 1, k); q.x = -9 * up * k - 0.4 * Math.sin(k * 9); q.y = 0.5 * Math.min(1, k * 8) + 4.4 * up + Math.abs(Math.sin(t * 19 + i)) * 0.16 * Math.min(1, k * 12) * (1 - k * 0.5); q.z = -3 * k; q.sx = 1 + 0.9 * Math.abs(Math.sin(t * 19 + i * 2)) * Math.min(1, k * 9); q.ry = -0.6 * Math.min(1, k * 4);
  if (k >= 1) q.sy = q.sx = q.sz = 0.001; else q.sy = q.sz = 1;
}
const A3: [number, number, number] = [0, 0, 0];

const v = new Vector3(), qa = new Quaternion(), Y = new Vector3(0, 1, 0);

export class Turtle extends Actor {
  readonly body: Puppet<J>;
  /** Goals 0..1; what is seen follows softly. */
  lid = 0; rise = 0; neck = 0; swim = 0; look = 0;
  /** How far the head turns towards somebody, radians. */
  turn = 0; tilt = 0;
  private l = 0; private r = 0; private n = 0; private s = 0; private tu = 0; private ti = 0; private rv = 0;
  /** 1 while water runs off it. */
  drip = 0;
  /** 0..1: the old stone slides off, the birds complain. */
  stone = 0; birds = 0;
  blink = 0;
  constructor(word: number) { super('turtle'); this.body = new Puppet(RIG, build(word).bake(), { frag: 'line *= mix(line < .56 ? .34 : .85, 1., smoothstep(-40., 20., flood));' }); this.wear(this.body); } // before it has its name it is one quiet white mass, not a net of lines
  /** Jump to a state. */
  set(o: { lid?: number; rise?: number; neck?: number; swim?: number; stone?: number; birds?: number }): void { Object.assign(this, o); this.l = this.lid; this.r = this.rise; this.n = this.neck; this.s = this.swim; this.rv = 0; }
  get up(): number { return this.r; }
  /** Height the shell has risen, metres. */
  get height(): number { return this.r * 1.95; }
  protected override animate(dt: number): void {
    const j = this.body.j, t = this.t;
    this.l = damp(this.l, this.lid, 7, dt); this.n = damp(this.n, this.neck, 1.5, dt); this.s = damp(this.s, this.swim, 1.6, dt); this.tu = damp(this.tu, this.turn, 1.8, dt); this.ti = damp(this.ti, this.tilt, 2.2, dt);
    // it comes up like something very heavy: slowly, a little too far, and settles
    this.rv += ((this.rise - this.r) * 3.4 - this.rv * 2.5) * dt; this.r += this.rv * dt;
    const br = Math.sin(t * 0.72) * 0.05 * this.n, sw = this.s, n = this.n;
    j.body.y = this.r * 1.95 + br + Math.sin(t * 1.05) * 0.06 * sw; j.body.rx = Math.sin(t * 1.05 + 0.8) * 0.014 * sw - this.rv * 0.05; j.body.rz = Math.sin(t * 0.61) * 0.012 * (0.3 + sw);
    j.neckA.rx = -0.52 * n + Math.sin(t * 0.72) * 0.02 * n; j.neckB.rx = -0.46 * n; j.neckA.ry = this.tu * 0.35; j.neckB.ry = this.tu * 0.35; j.head.ry = this.tu * 0.30; j.head.rx = 0.84 * n + Math.sin(t * 0.72 - 0.6) * 0.03 * n; j.head.rz = this.ti; j.head.z = 0.1 * n;
    const bl = Math.max(this.blink, 0), o = Math.max(0, this.l * (1 - bl)); j.lidT.rz = 1.18 * o; j.lidB.rz = -0.86 * o; j.lidT2.rz = -1.18 * o; j.lidB2.rz = 0.86 * o;
    if (this.l > 0.9) { this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 4 + ((t * 7) % 3); this.blink = this.blinkT < 0.34 ? Math.sin((this.blinkT / 0.34) * Math.PI) : 0; }
    const p = t * 1.05; paddle(j.fl, 1, p, 1, sw); paddle(j.fr, -1, p, 1, sw); paddle(j.bl, 1, p + 2.2, 0.6, sw); paddle(j.br, -1, p + 2.2, 0.6, sw);
    j.tail.ry = Math.sin(t * 1.4) * 0.25 * n; j.pine.rz = Math.sin(t * 3.1) * 0.05 * Math.min(1, Math.abs(this.rv) * 2) ; j.pine.rx = Math.cos(t * 2.3) * 0.03 * Math.min(1, Math.abs(this.rv) * 2);
    const st = this.stone; j.stone.rx = 0.9 * smoothstep(0, 0.35, st); j.stone.z = 3.2 * smoothstep(0.15, 0.8, st) ** 1.5; j.stone.x = 2.2 * smoothstep(0.15, 0.8, st) ** 1.5; j.stone.y = -5.2 * smoothstep(0.3, 1, st) ** 2;
    flutter(j.birdA, 0, this.birds, t); flutter(j.birdB, 1, this.birds, t);
    this.drip = damp(this.drip, 0, 0.5, dt); j.drip.sy = 0.02 + Math.min(1, this.drip) * (0.55 + 0.45 * this.r); j.drip.sx = j.drip.sz = this.drip > 0.02 ? 1 : 0.6; j.drip.y = this.drip > 0.02 ? 0 : -3;
  }
  /** It never walks: only its joints move. */
  override update(dt: number): void { this.t += dt; this.animate(dt); const r = this.root; r.position.set(this.pos.x, this.pos.y, this.pos.z); r.rotation.y = this.yaw; this.body.place(r.position, this.yaw, 1); }
  private blinkT = 3;
  /** A point of its own coordinates (standing on the body) in the world. */
  spot(p: V3, out: Vector3): Vector3 { return this.body.point('body', p, out); }
  /** A point on the face of the old stone 島: x to the right, y up from its middle. */
  isle(x: number, y: number, out: Vector3): Vector3 { const c = Math.cos(1.05), s = Math.sin(1.05), z = 0.205, X = x * c + z * s, Z = -x * s + z * c, Y = 0.62 + y, a = Math.cos(0.16), b = Math.sin(0.16); A3[0] = X * a - Y * b + 1.5; A3[1] = X * b + Y * a + 2.15; A3[2] = Z + 2.0; return this.body.point('stone', A3, out); }
  eye(out: Vector3): Vector3 { return this.body.point('head', EYE_AT, out); }
  /** Turn of the shell in the world, for writing on it. */
  shellQuat(out: Quaternion): Quaternion { const b = this.body.j.body; e.set(b.rx, this.yaw, b.rz); return out.setFromEuler(e); }
  /** Where the ferry sits. */
  saddle(out: Vector3): Vector3 { return this.spot(SADDLE, out); }
}
const e = new Euler(0, 0, 0, 'YXZ'), SADDLE: V3 = [0.42, 2.86, 0.75], EYE_AT: V3 = [EYE[0] + ER, EYE[1], EYE[2]];
void v; void qa; void Y;
