/**
 * The Great Gate (scene 1-5). It IS the character 門, 16 metres high, and it is somebody: two windows for eyes, the middle bars are its eyelids,
 * a mouth opens where a mouth belongs, fans unfold as ears, and its two posts are legs.
 *
 *   const gate = new Gate({ word: ctx.ch('門') });
 *   ctx.scene.add(gate.body.mesh); ctx.castStill.add(gate.body.shadow);
 *   gate.feel('listen'); gate.lookAt(x, y, z); gate.blink(); await gate.turn(ctx, …);
 *   gate.update(dt)                                     // every frame, allocates nothing
 *
 * One puppet, one draw call, 24 joints. Local space: the middle of the threshold is the origin, the face looks along +Z.
 * Every timber is shaped like a stroke of the brush: pressed down, thinned, pressed again.
 */
import { Vector3 } from 'three';
import { INK, PIGMENT } from '../core/look-palette';
import { damp } from '../core/ease';
import { Puppet, Rig } from '../core/puppet';
import { Geo, TAU, clamp, hash3, lerp, mix, smoothstep, type Brush, type Col, type V2, type V3 } from '../kit/geo';

/** Measures of the gate, in metres. Everything else in the scene hangs on these. */
export const M = {
  /** Middle of the posts. */ post: 6.95, /** Post, width of the stroke. */ w: 1.42,
  /** Upper bar, eyelid at rest, lower bar of the windows (middles). */ top: 15.35, mid: 12.15, low: 8.95,
  /** Middle of a window, half its inner width. */ eye: 4.28, half: 1.95,
  /** Inner uprights of the windows. */ inner: 1.72,
  /** Where the doors turn. */ hinge: 6.2,
  /** Middle of the mouth, half width, upper and lower edge. */ mouth: 4.55, mouthW: 2.85, mouthTop: 6.55, mouthLow: 2.45,
  /** The ring, where a mouth would be. */ ring: 4.5, ringR: 1.25, front: 0.62,
  /** The bar across: height, half length. */ bar: 7.72, barHalf: 10.6,
  /** Name board: middle. */ board: 12.55, boardZ: 1.75,
  eave: 16.1, ridge: 20.6, roofHalf: 11.8,
} as const;

const RIG = new Rig([
  ['body', null, [0, 0, 0]],
  ['legL', 'body', [-M.post, M.low, 0]], ['legR', 'body', [M.post, M.low, 0]],
  ['toeL', 'legL', [-M.post + 0.3, 0.75, 0.2]], ['toeR', 'legR', [M.post - 0.3, 0.75, 0.2]],
  ['roof', 'body', [0, M.eave, 0]],
  ['doorL', 'body', [-M.hinge, 0, -0.1]], ['doorR', 'body', [M.hinge, 0, -0.1]],
  ['lidL', 'body', [-M.eye, M.mid, 0.7]], ['lidR', 'body', [M.eye, M.mid, 0.7]],
  ['irisL', 'body', [-M.eye, 11.0, 0.4]], ['irisR', 'body', [M.eye, 11.0, 0.4]],
  ['browL', 'body', [-M.eye, M.top, 0.4]], ['browR', 'body', [M.eye, M.top, 0.4]],
  ['cheekL', 'body', [-M.eye, M.low, 0.5]], ['cheekR', 'body', [M.eye, M.low, 0.5]],
  ['board', 'body', [0, M.top + 0.2, M.boardZ - 0.4]],
  ['mouth', 'body', [0, M.mouthTop, 0.3]], ['lip', 'mouth', [0, M.mouthLow, 0.3]],
  ['earL', 'body', [-7.5, 9.9, -0.3]], ['earL2', 'earL', [-7.5, 9.9, -0.3]], ['earR', 'body', [7.5, 9.9, -0.3]], ['earR2', 'earR', [7.5, 9.9, -0.3]],
  ['ring', 'body', [0, M.ring, 0.3]],
]);
type J = (typeof RIG.names)[number];

export const GATE = {
  /** Lacquer of the strokes. */ red: mix(PIGMENT.bengara, '#43120f', 0.48), redDark: '#5a1c15',
  door: '#dcbb8c', door2: '#cfa97a', iron: '#2b2a30', paper: '#fff1d0', iris: '#17131a', roof: '#5b8a80', roof2: '#4a766e', ridge: '#3c625c', shut: '#b98f62', bar: '#8d6a47', gold: PIGMENT.goldLeaf, board: '#ead2a2',
} as const;

/** A timber shaped like a stroke: from a to b, w wide. `head` and `tail` swell the ends, `waist` thins the middle, `cut` slants the ends like a brush that lands and lifts. */
function stroke(g: Geo, a: V2, b: V2, w: number, d: number, o: Brush & { head?: number; tail?: number; waist?: number; cut?: number; n?: number; bevel?: number } = {}) {
  const n = o.n ?? 12, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, l: V2[] = [], r: V2[] = [], cut = (o.cut ?? 0.35) * w * 0.5;
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = t * L, e0 = Math.exp(-((s / (w * 0.75)) ** 2)), e1 = Math.exp(-(((L - s) / (w * 0.75)) ** 2)), k = lerp(o.waist ?? 0.86, 1, Math.pow(Math.abs(2 * t - 1), 2)) + (o.head ?? 0.12) * e0 + (o.tail ?? 0.14) * e1, h = (w / 2) * k, sl = cut * (e0 - e1);
    l.push([a[0] + ux * (s - sl) + nx * h, a[1] + uy * (s - sl) + ny * h]); r.push([a[0] + ux * (s + sl) - nx * h, a[1] + uy * (s + sl) - ny * h]);
  }
  return g.plate([...r, ...l.reverse()], d, { bevel: o.bevel ?? 0.09, crease: 32, kind: 'wood', ...o });
}

/** The roof: a wide hat with a swinging brim. u -1..1 along the ridge, v 0 ridge .. 1 eave, side 1 front, -1 back. */
const roofAt = (u: number, v: number, side: number, drop = 0): V3 => {
  const a = Math.abs(u), k = Math.pow(v, 1.6);
  return [u * lerp(8.9, M.roofHalf, k), M.eave + (M.ridge - M.eave) * Math.pow(1 - v, 1.55) + 1.35 * Math.pow(a, 3.4) * (0.25 + 0.75 * v * v) - drop, side * (4.7 * v + 0.25 * a * a * v)];
};

export interface GateWords { /** 門 */ word: number; /** Channel of the mouth (問) and of the ears (聞): they come in ink and fill with colour when she makes them. */ mouth?: number; ears?: number }
/** Built in slices: the ink between two scenes keeps moving while it grows. */
function* model(W: GateWords): Generator<void, Geo> {
  const g = new Geo(51), id = RIG.id, C = GATE;
  g.paint({ word: W.word, kind: 'wood', color: C.red, line: 'bold', joint: id.body });
  const mirror = (f: (s: -1 | 1) => void): void => { f(-1); f(1); };

  // ---- the eight strokes of 門
  mirror((s) => {
    const leg = s < 0 ? id.legL : id.legR, toe = s < 0 ? id.toeL : id.toeR, x = s * M.post;
    // 1 and 6: the posts. Upper half belongs to the head, lower half is a leg.
    stroke(g, [x, 16.2], [x, -0.75], M.w, 1.7, { head: 0.1, tail: 0.2, waist: 0.84, n: 22, joint: leg }).skin(leg, id.body, 'y', 0.5, 0.62);
    // The hook at the foot, a toe that curls inwards.
    g.group(() => {
      g.plate([[x + s * 0.62, -0.2], [x + s * 0.78, 0.9], [x + s * 0.2, 1.75], [x - s * 0.66, 1.55], [x - s * 1.55, 1.28], [x - s * 2.62, 1.52], [x - s * 1.7, 0.42], [x - s * 0.7, -0.3]].map(([a, b]) => [a, b] as V2), 1.5, { bevel: 0.1, crease: 40 });
    }, { joint: toe, color: C.red });
    // Iron shoe: keeps the foot dark where it meets the ground.
    g.box(1.62, 0.34, 1.86, { bevel: 0.05, color: C.iron, kind: 'metal', joint: leg, line: 'normal' }).move(x, 2.05, 0);
    // 2 and 5: inner upright of the window.
    stroke(g, [s * M.inner, 15.95], [s * M.inner, 8.25], 1.1, 1.15, { head: 0.1, tail: 0.18, n: 12 }).move(0, 0, 0.42);
    // lower bar
    stroke(g, [s * (M.inner - 0.2), M.low - 0.05], [s * (M.post + 0.1), M.low + 0.05], 0.98, 1.1, { head: 0.08, tail: 0.06, waist: 0.88 }).move(0, 0, 0.42);
    // upper bar: it is also the eyebrow
    stroke(g, [s * (M.inner - 0.55), M.top - 0.04], [s * (M.post + 0.62), M.top + 0.06], 1.12, 1.25, { head: 0.16, tail: 0.14, waist: 0.86, joint: s < 0 ? id.browL : id.browR }).move(0, 0, 0.48);
    // middle bar with the blind above it: the eyelid
    const lid = s < 0 ? id.lidL : id.lidR, ex = s * M.eye;
    stroke(g, [ex - 2.3, M.mid - 0.04], [ex + 2.3, M.mid + 0.05], 0.84, 0.62, { head: 0.05, tail: 0.05, waist: 0.9, joint: lid }).move(0, 0, 0.72);
    g.group(() => { g.box(4.8, 5.4, 0.06, { color: mix(C.shut, C.redDark, 0.3), joint: lid, line: 'thin' }).move(ex, M.mid + 0.1, 0.45); for (let i = 0; i < 14; i++) g.box(4.75, 0.36, 0.1, { color: mix(C.shut, C.redDark, 0.08 * (i % 2)), joint: lid, line: 'thin' }).move(ex, M.mid + 0.3 + i * 0.37, 0.56); });
    // lower blind: shut while the gate sleeps, pushed up a little when it smiles. Folds from below.
    const ch = s < 0 ? id.cheekL : id.cheekR;
    g.group(() => { for (let i = 0; i < 8; i++) g.box(4.1, 0.37, 0.1, { color: mix(C.shut, C.redDark, 0.08 * ((i + 1) % 2)), joint: ch, line: 'thin' }).move(ex, M.low + 0.42 + i * 0.36, 0.5); });
    // the eye: lit paper, and one big ink spot that looks at you
    g.box(4.3, 7.0, 0.06, { color: C.paper, kind: 'emissive', line: 'thin', shade: 1 }).move(ex, M.low - 0.1, 0.24);
    const ir = s < 0 ? id.irisL : id.irisR;
    g.group(() => {
      const disc = (r: number, z: number, color: Col, x = 0, y = 0, n = 26): void => { g.plate(Array.from({ length: n }, (_, i) => [ex + x + Math.cos((i / n) * TAU) * r, 11.0 + y + Math.sin((i / n) * TAU) * r] as V2), 0.03, { color, joint: ir, kind: 'matte', line: 'normal' }).move(0, 0, z); };
      disc(1.5, 0.31, '#8a5a33'); disc(1.36, 0.325, '#4d2f20'); disc(0.94, 0.345, C.iris); disc(0.42, 0.385, '#fff6df', -0.5, 0.52, 16); disc(0.17, 0.385, '#fff6df', 0.46, -0.4, 10);
    }, { oneId: false });
    // from behind the windows are lit paper, and what moves in front of them throws a shadow on it: it looks, it blinks
    g.plate(Array.from({ length: 22 }, (_, i) => [ex + Math.cos((i / 22) * TAU) * 1.5, 11.0 + Math.sin((i / 22) * TAU) * 1.5] as V2), 0.02, { color: '#dc9a4c', joint: ir, kind: 'paper', line: 'thin' }).move(0, 0, 0.185);
    g.box(4.4, 5.3, 0.02, { color: '#e3aa5e', joint: lid, kind: 'paper', line: 'thin' }).move(ex, M.mid + 0.1, 0.15);
  });

  yield;
  // ---- lintel and frieze: hides the raised eyelids
  g.box(17.6, 1.35, 1.0, { bevel: 0.08, color: C.redDark, line: 'normal' }).move(0, 15.75, 0.5);
  g.box(16.9, 0.9, 1.5, { bevel: 0.08, color: C.red, line: 'normal' }).move(0, 15.7, -0.5);
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.95; g.group(() => { g.box(0.62, 0.42, 1.7, { bevel: 0.05, color: C.red, line: 'thin' }).move(x, 16.5, 0.9); g.box(1.05, 0.26, 0.5, { bevel: 0.05, color: C.red, line: 'thin' }).move(x, 16.75, 1.5); }); }
  // a panel behind the board, between the windows
  g.box(2.5, 7.2, 0.24, { color: C.door2, line: 'thin' }).move(0, 8.6, 0.0).paint({ color: C.door2 });

  // ---- doors: two leaves of pale planks. A calm sheet to write on.
  mirror((s) => {
    const door = s < 0 ? id.doorL : id.doorR;
    g.group(() => {
      for (let i = 0; i < 6; i++) { const w = M.hinge / 6, x = s * (w * (i + 0.5)); g.box(w - 0.03, 15.1, 0.3, { color: mix(C.door, C.door2, 0.25 + 0.5 * hash3(i, s, 4)), joint: door, line: 'thin' }).move(x, 0.18, -0.12); }
      for (const y of [1.0, 7.4]) g.box(M.hinge - 0.12, 0.42, 0.16, { bevel: 0.04, color: C.iron, kind: 'metal', joint: door, line: 'thin' }).move(s * (M.hinge / 2 + 0.03), y, 0.12);
      for (const y of [1.21, 7.61]) for (let i = 0; i < 5; i++) g.sphere(0.17, { seg: 7, color: '#5d5a5f', kind: 'metal', joint: door, line: 'thin' }).scale(1, 1, 0.6).move(s * (0.75 + i * 1.2), y, 0.3);
      // on the back: a cross brace
      for (const y of [2.2, 6.4, 11.4]) g.box(M.hinge - 0.3, 0.5, 0.2, { bevel: 0.05, color: C.door2, joint: door, line: 'thin' }).move(s * (M.hinge / 2), y, -0.36);
      g.beam([s * 0.6, 2.6, -0.36], [s * (M.hinge - 0.4), 6.5, -0.36], 0.44, 0.18, { bevel: 0.04, color: C.door2, joint: door, line: 'thin' });
      g.beam([s * 0.6, 6.8, -0.36], [s * (M.hinge - 0.4), 11.5, -0.36], 0.44, 0.18, { bevel: 0.04, color: C.door2, joint: door, line: 'thin' });
    });
  });

  yield;
  // ---- palms on the post: everybody who came this way has touched it once, big and small
  g.group(() => {
    for (const [x, y, k, rot, c] of [[-0.26, 0.86, 0.62, 0.25, '#f3dfb6'], [0.25, 1.1, 0.85, -0.2, '#e9c27a'], [-0.2, 1.5, 0.95, 0.1, '#f7ead0'], [0.22, 2.72, 1.0, -0.12, '#f3dfb6'], [-0.27, 2.95, 0.8, 0.3, '#e9c27a']] as const) g.group(() => {
      const s = 0.4 * k, blob = (px: number, py: number, w: number, h: number, a: number): void => { g.plate(Array.from({ length: 9 }, (_, i) => { const t = (i / 9) * TAU; return [Math.cos(t) * w, Math.sin(t) * h] as V2; }), 0.012, { color: c, kind: 'matte', line: 'thin' }).rotZ(a).move(px, py, 0); };
      blob(0, 0, s * 0.42, s * 0.46, 0); for (const [i, l] of [0.36, 0.44, 0.4, 0.3].entries()) { const a = (i - 1.4) * -0.2; blob(Math.sin(-a) * s * 0.62 + (i - 1.5) * s * 0.17, Math.cos(a) * s * 0.62, s * 0.115, s * l * 0.86, a); } blob(-s * 0.44, s * 0.04, s * 0.12, s * 0.32, 0.95);
    }).rotZ(rot).move(M.post + x, y, 0.87);
    g.box(1.02, 1.04, 0.05, { kind: 'stone', color: INK.slate, line: 'thin', bevel: 0.015 }).move(M.post + 0.02, 3.33, 0.845); // what is written beside them needs a dark ground: in the white state the red post is only a middle grey
  }, { joint: id.legR });

  // ---- on its back, where it has never looked. A drawing somebody small has stuck there long ago: the gate, asleep, tongue out
  g.group(() => {
    const x = 3.15, y = 4.0, z = -0.66, ink = (pts: V2[], r = 0.05, color: Col = '#2b2730'): void => { g.tube(pts.map(([a, b], i) => [x + a + 0.02 * Math.sin(i * 5), y + b + 0.02 * Math.cos(i * 7), z - 0.035] as V3), r, { sides: 4, color, kind: 'ink', line: 'thin' }); };
    g.plate([[-1.15, -1.42], [1.12, -1.36], [1.18, 0.1], [1.1, 1.4], [-1.18, 1.44], [-1.1, 0.2]], 0.03, { color: '#fbf5e4', kind: 'paper', line: 'normal' }).move(x, y, z);
    ink([[-0.95, 0.62], [-0.6, 0.95], [0, 1.08], [0.62, 0.93], [0.96, 0.6]], 0.07); ink([[-0.95, 0.62], [-0.3, 0.68], [0.35, 0.66], [0.96, 0.6]]); // the hat
    ink([[-0.66, 0.62], [-0.68, -0.1], [-0.62, -0.95]], 0.065); ink([[0.66, 0.6], [0.7, -0.2], [0.63, -0.98]], 0.065); // legs
    ink([[-0.48, 0.2], [-0.33, 0.07], [-0.14, 0.19]]); ink([[0.14, 0.19], [0.32, 0.06], [0.48, 0.2]]); // two shut eyes
    ink([[-0.34, -0.3], [0, -0.4], [0.34, -0.29]]);
    g.plate([[-0.14, 0.12], [0.16, 0.12], [0.15, -0.2], [0.02, -0.33], [-0.12, -0.2]], 0.02, { color: '#c8452f', kind: 'matte', line: 'thin' }).move(x + 0.05, y - 0.5, z - 0.03);
    for (const [a, b] of [[-1.0, 1.28], [0.95, 1.26]] as const) g.plate([[-0.16, -0.09], [0.16, -0.06], [0.15, 0.09], [-0.15, 0.07]], 0.02, { color: '#d8b46a', kind: 'paper', line: 'thin' }).rotZ(a * 0.6).move(x + a, y + b, z - 0.03);
  }, { joint: id.doorR }).scale(1.22).move(-3.15 * 0.22, -4.0 * 0.22, 0.66 * 0.22);
  // and two straw sandals as long as a boat, as gates have them that are proud of their feet
  mirror((s) => {
    const x = s * (M.post + 0.02), y = 5.6, z = -1.02;
    g.group(() => {
      const sole = (k: number): V2[] => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU; return [Math.sin(a) * (0.92 + 0.16 * Math.cos(a)) * k, Math.cos(a) * 2.1 * k] as V2; });
      g.plate(sole(1), 0.3, { bevel: 0.09, color: '#d9b56b', kind: 'straw', line: 'bold' }); g.plate(sole(0.84), 0.06, { color: '#c49a50', kind: 'straw', line: 'thin' }).move(0, 0, -0.17);
      for (let i = -3; i <= 3; i++) g.rod([-0.66, i * 0.46, -0.21], [0.66, i * 0.46 + 0.05, -0.21], 0.05, { sides: 4, color: '#a87f3e', kind: 'straw', line: 'thin' });
      for (const q of [-1, 1]) g.tube([[0, 1.25, -0.24], [q * 0.34, 0.7, -0.5], [q * 0.72, -0.1, -0.3], [q * 0.8, -0.7, -0.12]], 0.11, { sides: 6, color: '#b8402c', kind: 'cloth', line: 'normal' });
      g.tube([[-0.3, 2.0, -0.05], [0, 3.0, 0.1], [0.3, 2.0, -0.05]], 0.07, { sides: 5, color: '#e0cfa2', kind: 'straw', line: 'thin' });
    }).rotZ(s * 0.05).move(x, y, z);
  });

  // ---- name boards, one on each side. The writing is laid on them by the scene.
  g.group(() => {
    for (const f of [1, -1]) {
      const z = f > 0 ? M.boardZ : -M.boardZ + 0.2, j = f > 0 ? id.board : id.body, t = f * 0.07;
      g.group(() => {
        g.box(2.7, 3.5, 0.2, { bevel: 0.07, color: C.iron, line: 'normal', joint: j }).move(0, -1.75, 0);
        g.box(2.24, 3.04, 0.1, { bevel: 0.03, color: C.board, line: 'thin', joint: j }).move(0, -1.52, f * 0.12);
        for (const s of [-1, 1]) for (const q of [-1, 1]) g.box(0.34, 0.34, 0.08, { bevel: 0.05, color: C.gold, kind: 'gold', line: 'thin', joint: j }).move(s * 1.2, q * 1.6 - 0.17, f * 0.14);
      }).rotX(t).move(0, M.board, z);
    }
  });

  // ---- the ring: gold, with a hollow shaped like a leaf
  g.group(() => {
    const R = M.ringR, arc = (r: number, n: number): V2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r] as V2), leaf: V2[] = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU, q = R * 0.8 * (1 + 0.1 * Math.exp(-(((a - Math.PI) / 0.4) ** 2))); return [Math.sin(a) * q * (0.62 + 0.16 * Math.cos(a)), Math.cos(a) * q] as V2; });
    g.plate(arc(R * 1.3, 30), 0.16, { holes: [arc(R * 0.92, 30)], bevel: 0.05, color: '#f2bd42', kind: 'gold', line: 'use' }).move(0, 0, 0.12);
    g.plate(arc(R * 0.98, 30), 0.1, { color: '#6b3a2a', line: 'thin' }).move(0, 0, 0.02);
    g.plate(leaf, 0.04, { color: '#2a1512', line: 'normal' }).move(0, 0, 0.09);
  }, { joint: id.ring }).move(0, M.ring, 0.32);

  yield;
  // ---- the mouth: 口, four beams around the dark. Folded away until somebody puts it in.
  g.group(() => {
    const W = M.mouthW, y0 = M.mouthLow, y1 = M.mouthTop, soft = (p: { skin(a: number, b: number, axis?: 'y', at0?: number, at1?: number): unknown }): void => { p.skin(id.lip, id.mouth, 'y', 0.12, 0.88); };
    soft(g.sheet(1, 6, (u, v) => [lerp(-W, W, u), lerp(y0, y1, v), 0.4], { color: '#241013', kind: 'matte', line: 'thin' }));
    // a warm light deep inside, and a tongue
    soft(g.sheet(1, 4, (u, v) => [lerp(-W * 0.62, W * 0.62, u), lerp(y0 + 0.5, y1 - 1.15, v), 0.44], { color: '#5c1f1c', kind: 'matte', line: 'thin' }));
    g.plate(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * W * 0.62, y0 + 0.25 + Math.sin(a) * 1.25] as V2; }), 0.12, { color: '#b4493a', kind: 'matte', bevel: 0.04, joint: id.lip }).move(0, 0, 0.55);
    soft(stroke(g, [-W - 0.12, y1 + 0.42], [-W + 0.06, y0 - 0.3], 0.82, 0.62, { head: 0.14, tail: 0.1, waist: 0.88, n: 10 }).move(0, 0, 0.72));
    soft(stroke(g, [W + 0.1, y1 + 0.3], [W - 0.06, y0 - 0.25], 0.86, 0.62, { head: 0.18, tail: 0.1, waist: 0.88, n: 10 }).move(0, 0, 0.72));
    stroke(g, [-W - 0.25, y1 + 0.02], [W + 0.3, y1 + 0.12], 0.8, 0.66, { head: 0.1, tail: 0.16, waist: 0.88, joint: id.mouth }).move(0, 0, 0.78);
    stroke(g, [-W - 0.05, y0 - 0.04], [W + 0.08, y0 + 0.04], 0.82, 0.7, { head: 0.08, tail: 0.12, waist: 0.88, joint: id.lip }).move(0, 0, 0.8);
  }, { joint: id.mouth, word: W.mouth ?? W.word });

  // ---- ears: two paper fans that fold out from behind the posts
  mirror((s) => {
    const a = s < 0 ? id.earL : id.earR, b = s < 0 ? id.earL2 : id.earR2, px = s * 7.5, py = 9.9;
    for (const [joint, from] of [[a, 0], [b, 1]] as const) g.group(() => {
      for (let i = 0; i < 4; i++) {
        const a0 = 0.2 + i * 0.17, a1 = a0 + 0.17, r0 = 1.5, r1 = 5.7 - 0.5 * Math.abs(i + from * 4 - 3) * 0.35, z = -0.35 - from * 0.12 + (i % 2) * 0.05, P = (r: number, q: number, dz: number): V3 => [px + s * Math.sin(q) * r, py + Math.cos(q) * r, z + dz];
        g.quad(P(r0, a0, 0), P(r1, a0, 0), P(r1, a1, 0.1), P(r0, a1, 0.1), { double: true, color: mix('#fff4dd', '#f0d6ae', (i % 2) * 0.6), kind: 'paper', line: 'normal' });
        g.rod([px, py, z - 0.02], P(r1 + 0.12, a0, -0.02), 0.075, { sides: 5, color: C.redDark, line: 'normal' });
      }
      const q = 0.2 + 4 * 0.17; g.rod([px, py, -0.4 - from * 0.12], [px + s * Math.sin(q) * 5.8, py + Math.cos(q) * 5.8, -0.4 - from * 0.12], 0.11, { sides: 6, color: C.red, line: 'normal' });
    }, { joint, word: W.ears ?? W.word });
    g.sphere(0.42, { seg: 9, color: C.gold, kind: 'gold', joint: a, line: 'normal' }).scale(1, 1, 0.7).move(px, py, -0.2);
  });

  yield;
  // ---- the roof
  g.group(() => {
    g.paint({ joint: id.roof, color: C.roof, kind: 'roof', line: 'bold' });
    for (const f of [1, -1]) {
      const n = 30; const s = g.sheet(n, 9, (u, v) => { const p = roofAt(f > 0 ? u * 2 - 1 : 1 - u * 2, 1 - v, f); return p; }, { color: C.roof, kind: 'roof', shade: 1 }); void s;
      // tile rolls: thin raised lines from ridge to eave
      for (let i = 0; i <= 26; i++) { const u = (i / 26) * 2 - 1; g.tube(Array.from({ length: 7 }, (_, k) => { const p = roofAt(u * 0.985, k / 6, f, -0.05); return p; }), 0.13, { sides: 4, color: C.roof2, kind: 'roof', line: 'thin', caps: false }); }
      // brim: a thick edge, dark underneath
      g.sheet(n, 1, (u, v) => { const p = roofAt(f > 0 ? u * 2 - 1 : 1 - u * 2, 1, f, lerp(0.62, -0.1, v)); return [p[0], p[1], p[2] + f * 0.06]; }, { color: C.ridge, kind: 'roof', line: 'bold' });
      g.sheet(n, 3, (u, v) => { const p = roofAt(f > 0 ? u * 2 - 1 : 1 - u * 2, lerp(1, 0.12, v), f, lerp(0.62, 0.8, v)); return p; }, { color: '#5b2a22', kind: 'wood', shade: 0.45, line: 'thin' }).flip();
      for (let i = 0; i < 25; i++) { const u = ((i + 0.5) / 25) * 2 - 1, p = roofAt(u * 0.96, 0.97, f, 0.86), q = roofAt(u * 0.96, 0.45, f, 1.0); g.beam(q, p, 0.3, 0.3, { color: C.red, kind: 'wood', line: 'thin' }); g.box(0.32, 0.32, 0.06, { color: '#f3dcae', kind: 'paper', line: 'thin' }).move(p[0], p[1] - 0.16, p[2] + f * 0.03); }
    }
    // a hundred winters: a small pine has taken root up there, and nobody has told the gate. Moss under it
    g.group(() => {
      const bark = '#5d4232', X = -5.4, Y = M.ridge + 0.95, k = 0.72, at = (x: number, y: number, z: number): V3 => [X + x * k, Y + y * k, z];
      g.tube([at(0, -0.9, 0.1), at(-0.25, 0.5, 0.2), at(0.35, 1.5, 0.1), at(-0.2, 2.5, 0), at(-0.75, 3.3, 0.1)], (t) => 0.17 * (1 - 0.6 * t), { sides: 6, color: bark, kind: 'wood', line: 'normal' });
      g.tube([at(0.3, 1.45, 0.1), at(1.1, 1.75, 0.2), at(1.75, 1.7, 0.2)], (t) => 0.09 * (1 - 0.5 * t), { sides: 5, color: bark, kind: 'wood', line: 'thin' });
      for (const [x, y, r, h] of [[-0.75, 3.45, 1.05, 0.36], [0.4, 2.75, 0.85, 0.36], [1.8, 1.95, 1.0, 0.38], [-1.2, 1.8, 0.95, 0.36]] as const) g.sphere(r * k, { seg: 12, color: '#2f5a4a', kind: 'foliage', line: 'normal' }).warp((p) => { const a = Math.atan2(p[2], p[0]), q = 1 + 0.16 * Math.sin(a * 5 + x * 7); p[0] *= q; p[2] *= q; if (p[1] < 0) p[1] *= 0.35; }).scale(1.3, h, 0.9).at(at(x, y, 0.15));
      g.sphere(0.8, { seg: 10, color: '#6f8f58', kind: 'ground', line: 'thin' }).scale(1.7, 0.32, 0.9).move(X + 0.1, Y - 0.4, 0.25);
    }, { joint: id.roof });
    // ridge with curled ends
    const ridge: V3[] = Array.from({ length: 17 }, (_, i) => { const u = (i / 16) * 2 - 1; return [u * 9.4, M.ridge + 0.25 + 1.5 * Math.pow(Math.abs(u), 3.2), 0]; });
    for (const [w, h, dy, c] of [[0.95, 0.9, 0, C.ridge], [1.15, 0.24, 0.5, C.roof2]] as const) g.sheet(16, 4, (u, v) => { const k = Math.min(15.999, u * 16), i = Math.floor(k), t = k - i, a = ridge[i], b = ridge[i + 1], q = [[1, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]][Math.round(v * 4)]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + dy + (q[1] * h) / 2, (q[0] * w) / 2]; }, { color: c, kind: 'roof', line: 'normal', flat: true });
    for (const s of [-1, 1]) { g.plate([[0, -0.6], [0.5, -0.5], [0.75, 0.4], [0.5, 1.3], [0.95, 2.05], [0.1, 1.75], [-0.35, 0.9]].map(([x, y]) => [s * x, y] as V2), 0.8, { color: C.ridge, kind: 'roof', bevel: 0.08, line: 'bold' }).move(s * 9.1, M.ridge + 1.35, 0); }
    // gables
    for (const s of [-1, 1]) {
      const x = s * 8.5, pts: V3[] = [[x, M.eave + 0.2, 3.7], [x, M.eave + 1.6, 1.9], [x, M.ridge - 0.2, 0], [x, M.eave + 1.6, -1.9], [x, M.eave + 0.2, -3.7]];
      g.poly(s > 0 ? pts : pts.slice().reverse(), { color: C.door, kind: 'wood', double: true, line: 'normal' });
      for (const y of [M.eave + 0.7, M.eave + 1.9]) g.box(0.3, 0.36, 5.6 - (y - M.eave) * 1.6, { color: C.red, bevel: 0.04, line: 'thin' }).move(x + s * 0.08, y, 0);
      g.box(0.34, 3.6, 0.42, { color: C.red, bevel: 0.04, line: 'thin' }).move(x + s * 0.08, M.eave + 0.3, 0);
      for (const f of [1, -1]) g.tube([0, 0.25, 0.5, 0.75, 1].map((v) => { const p = roofAt(s, v, f, 0.45); return [p[0] - s * 0.25, p[1], p[2]] as V3; }), 0.3, { sides: 5, color: C.redDark, kind: 'wood', line: 'normal' });
    }
  }, { joint: id.roof });
  void smoothstep;
  yield;
  return g;
}
const whole = (W: GateWords): Geo => { const m = model(W); for (;;) { const r = m.next(); if (r.done) return r.value; } };

/** What it feels. Every number is a goal; springs do the rest. */
export interface Pose {
  /** Eyelid: 0 shut, 0.5 half (the sign 門), 1 wide awake. */ lid: number;
  /** Lower blind: 1 shut, 0 folded away, 0.25 a smile. */ cheek: number;
  /** Eyebrows: -1 cross, 0, 1 astonished. */ brow: number;
  /** Eyelids hang at the outer corners: 1 gentle, tired; below 0 stern. */ droop: number;
  /** Mouth there at all, and how far it is open. */ mouth: number; open: number;
  /** Fans: 0 folded, 1 out. */ ears: number;
  /** Doors: 0 shut, 1 a hand wide. */ gap: number;
  /** Doors: 1 = wide open. */ swing: number;
  /** Hat: lifts and tips. */ hat: number; tip: number;
  /** Stands a little taller or lower. */ rise: number;
  /** Leans to the viewer's right. */ lean: number;
  /** Ring: 1 there, 0 gone. */ ring: number;
}
const REST: Pose = { lid: 0.5, cheek: 0, brow: 0, droop: 0.5, mouth: 0, open: 0, ears: 0, gap: 0, swing: 0, hat: 0, tip: 0, rise: 0, lean: 0, ring: 1 };
export const FEEL = {
  asleep: { ...REST, lid: 0.5, cheek: 1, droop: 0 },
  sleepy: { ...REST, lid: 0.4, droop: 1, brow: 0.2 },
  awake: { ...REST, lid: 0.6, brow: 0.2 },
  curious: { ...REST, lid: 0.82, brow: 0.7, hat: 0.15 },
  wide: { ...REST, lid: 1, brow: 1, hat: 0.5, droop: 0.2 },
  ask: { ...REST, lid: 0.66, brow: 0.5, mouth: 1, open: 0.25, ring: 0 },
  listen: { ...REST, lid: 0.5, brow: 0.35, ears: 1, ring: 0, droop: 0.8 },
  happy: { ...REST, lid: 0.62, cheek: 0.34, brow: 0.55, hat: 0.2, droop: 0.9 },
  cross: { ...REST, lid: 0.45, brow: -1, droop: -0.9 },
  hush: { ...REST, lid: 0.02, brow: 0.2, droop: 0.8 },
} satisfies Record<string, Pose>;
export type Feeling = keyof typeof FEEL;
const KEYS = Object.keys(REST) as (keyof Pose)[];
/** Is any part still on its way? Written out by name: reading numbers with n[key] makes a small object each time, sixty times a second. */
const stirred = (n: Pose, g: Pose): boolean => n.lid !== g.lid || n.cheek !== g.cheek || n.brow !== g.brow || n.droop !== g.droop || n.mouth !== g.mouth || n.open !== g.open || n.ears !== g.ears || n.gap !== g.gap || n.swing !== g.swing || n.hat !== g.hat || n.tip !== g.tip || n.rise !== g.rise || n.lean !== g.lean || n.ring !== g.ring;
/** How quickly each part follows. */
const SPEED: Record<keyof Pose, number> = { lid: 9, cheek: 7, brow: 8, droop: 6, mouth: 9, open: 16, ears: 6, gap: 3, swing: 1.6, hat: 7, tip: 6, rise: 6, lean: 5, ring: 8 };

const v = new Vector3();

export class Gate {
  readonly body: Puppet<J>;
  /** Where it stands. */
  readonly pos = new Vector3(0, 0, -8);
  yaw = 0;
  readonly now: Pose = { ...FEEL.asleep };
  readonly goal: Pose = { ...FEEL.asleep };
  mood: Feeling = 'asleep';
  /** Its foot is on the ground while the other one is in the air: roll around one post, in radians. >0 = viewer's right side up (seen from the front). */
  roll = 0;
  /** Squash when it lands. */
  squash = 0;
  /** Bends forward from its feet, radians: it leans closer to hear. */
  bow = 0;
  /** What it looks at: a point in the world. null = straight ahead. */
  private readonly target = new Vector3();
  private looking = false;
  private ix = 0; private iy = 0;
  private blinkT = 3; private blinkK = 0;
  private t = 0;
  /** Toes: which post has the hook of 門. It changes legs while turning, so that the sign is never the wrong way round. */
  toe = 1;
  private toeK = 1;
  private jolt = 0; private joltV = 0;
  /** Something changed that throws a shadow. */
  moved = true;
  /** One eye opens in its sleep: 0 .. 1. */
  wink = 0; private winkK = 0;
  /** Mouth and ring fold away while a golden sign stands in the middle: 0 .. 1. */
  fold = 0; private foldK = 0;
  /** Ears turn towards sounds: -1 .. 1. */
  earTurn = 0;
  private readonly seen = new Float32Array(11);
  private readonly look = new Float32Array(11);

  constructor(o: GateWords, made: Geo = whole(o)) { this.body = new Puppet(RIG, made.bake()); this.settle(); }
  /** The same, with pauses for the picture. */
  static async make(ctx: { breathe(): Promise<void> }, o: GateWords): Promise<Gate> { const m = model(o); for (;;) { const r = m.next(); await ctx.breathe(); if (r.done) return new Gate(o, r.value); } }

  feel(m: Feeling, o: Partial<Pose> = {}): void { this.mood = m; Object.assign(this.goal, FEEL[m], o); }
  /** Jump to the goal without moving there (after a reload). */
  settle(): void { Object.assign(this.now, this.goal); this.toeK = this.toe; this.update(0); }
  lookAt(x: number, y: number, z: number): void { this.target.set(x, y, z); this.looking = true; }
  lookAhead(): void { this.looking = false; }
  blink(): void { if (this.blinkK <= 0) this.blinkK = 1; }
  /** A knock: the hat hops, everything rattles. */
  shock(k = 1): void { this.joltV += 5 * k; }
  /** Point of the gate in the world. */
  point(joint: J, at: V3, out: Vector3): Vector3 { return this.body.point(joint, at, out); }

  update(dt: number): void {
    const n = this.now, g = this.goal, j = this.body.j;
    this.t += dt;
    if (dt > 0 && stirred(n, g)) for (let i = 0; i < KEYS.length; i++) { const k = KEYS[i]; if (n[k] !== g[k]) { n[k] = damp(n[k], g[k], SPEED[k], dt); if (Math.abs(n[k] - g[k]) < 0.0005) n[k] = g[k]; } }
    // the knock: a damped spring
    if (dt > 0) { this.joltV += (-this.jolt * 160 - this.joltV * 11) * dt; this.jolt += this.joltV * dt; if (Math.abs(this.jolt) < 1e-4 && Math.abs(this.joltV) < 1e-3) this.jolt = this.joltV = 0; }
    this.squash = damp(this.squash, 0, 9, dt);
    // blinking: only when the eyes are open
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blinkT = 2.6 + 4.5 * hash3(Math.floor(this.t * 7), 1, 2); if (g.lid > 0.1 && g.cheek < 0.6) this.blinkK = 1; }
    if (this.blinkK > 0) this.blinkK = Math.max(0, this.blinkK - dt / 0.26);
    const bl = Math.sin(this.blinkK * Math.PI), awake = 1 - n.cheek, breath = Math.sin(this.t * 1.15) * 0.5 + 0.5;

    // body
    const R = this.roll, px = R > 0 ? -M.post : M.post, b = j.body, sq = 1 - this.squash * 0.05 + n.rise * 0.03;
    b.rz = R + n.lean; b.rx = this.bow; b.x = px * (1 - Math.cos(R)); b.y = -px * Math.sin(R); b.sy = sq; b.sx = 1 + this.squash * 0.02;
    // eyes follow what it looks at
    let tx = 0, ty = 0;
    if (this.looking) {
      const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, lx = dx * c + dz * s, lz = -dx * s + dz * c, d = Math.max(3, lz);
      tx = clamp((lx / Math.hypot(lx, d)) * 1.5, -1, 1); ty = clamp(((this.target.y - 11) / Math.hypot(lx, d, 6)) * 0.9, -1, 0.9);
    }
    const e = dt > 0 ? 1 - Math.exp(-7 * dt) : 1; this.ix += (tx - this.ix) * e; this.iy += (ty - this.iy) * e;
    const lidY = (n.lid - 0.5) * 2 * 2.55 * (1 - bl) - bl * 2.3 + Math.sin(this.t * 0.7) * 0.03 * awake, look = this.iy;
    j.lidL.y = j.lidR.y = lidY + Math.min(0, look) * 0.35 * awake;
    this.winkK = dt > 0 ? damp(this.winkK, this.wink, 8, dt) : this.wink; this.foldK = dt > 0 ? damp(this.foldK, this.fold, 9, dt) : this.fold; const wk = this.winkK < 0.002 ? 0 : this.winkK, fk = 1 - this.foldK;
    if (wk) j.lidR.y += 1.5 * wk;
    j.irisL.x = j.irisR.x = this.ix * 0.62; j.irisL.y = j.irisR.y = look * 0.75 + (n.lid - 0.5) * 0.9 - 0.15; j.irisL.sx = j.irisR.sx = j.irisL.sy = j.irisR.sy = 1 - 0.06 * n.brow;
    const br = n.brow; j.browL.y = j.browR.y = Math.max(0, br) * 0.32 + this.jolt * 0.2; j.browL.rz = br * 0.075; j.browR.rz = -br * 0.075; j.lidL.rz = n.droop * 0.075; j.lidR.rz = -n.droop * 0.075; // inner ends up = kind, inner ends down = cross
    j.cheekL.sy = clamp(n.cheek * 1.12, 0.05, 1.12); j.cheekR.sy = clamp(n.cheek * (1 - wk) * 1.12, 0.05, 1.12);
    // hat, board, ears
    j.roof.y = n.hat * 0.7 + breath * 0.05 + Math.max(0, this.jolt) * 1.1; j.roof.rz = n.tip * 0.05 + this.jolt * 0.035; j.roof.rx = this.jolt * 0.02;
    j.board.rx = this.jolt * 0.22; j.board.rz = this.jolt * 0.1;
    const ear = n.ears, open = smoothstep(0, 1, ear), tw = Math.sin(this.t * 2.3) * 0.02 * ear;
    for (let s = -1; s <= 1; s += 2) { const a = s < 0 ? j.earL : j.earR, c = s < 0 ? j.earL2 : j.earR2, k = Math.max(0.001, Math.min(1, ear * 6)); a.sx = a.sy = a.sz = k; a.rz = s * (1 - open) * 0.62 + s * tw; c.rz = -s * open * 0.68; a.ry = -s * 0.25 * open + this.earTurn * 0.3; }
    // mouth: folded to a line while it is not there
    const mk = smoothstep(0, 1, n.mouth) * fk; j.mouth.sx = Math.max(0.001, mk); j.mouth.sy = Math.max(0.001, mk); j.mouth.sz = mk > 0.01 ? 1 : 0.001; j.lip.y = (1 - n.open) * (M.mouthTop - M.mouthLow - 0.95) * 0.86;
    const rk = smoothstep(0, 1, n.ring) * fk; j.ring.sx = j.ring.sy = Math.max(0.001, rk); j.ring.sz = rk > 0.01 ? 1 : 0.001; j.ring.rz = (1 - rk) * 1.6;
    // doors
    const sw = n.swing * 1.95; j.doorL.x = -n.gap * 0.1; j.doorR.x = n.gap * 0.1; j.doorL.ry = sw; j.doorR.ry = -sw; j.doorL.rz = this.jolt * 0.01; j.doorR.rz = -this.jolt * 0.01;
    // toes change legs
    this.toeK = damp(this.toeK, this.toe, 9, dt); const tr = clamp(this.toeK, 0, 1), tl = 1 - tr;
    j.toeR.sx = j.toeR.sy = Math.max(0.05, tr); j.toeL.sx = j.toeL.sy = Math.max(0.05, tl);
    this.body.place(this.pos, this.yaw, 1);
    this.watch();
  }
  /** The still shadow map is only redrawn when the outline of the gate has really changed. */
  private watch(): void {
    const s = this.seen, q = this.look, n = this.now; let d = 0;
    q[0] = this.pos.x; q[1] = this.pos.y; q[2] = this.pos.z; q[3] = this.yaw * 8; q[4] = this.roll * 8; q[5] = n.ears; q[6] = n.gap * 0.3; q[7] = n.swing * 4; q[8] = n.hat * 0.4; q[9] = n.ring * (1 - this.foldK) * 0.3; q[10] = this.bow * 5 + n.lean * 4; // (it bent down, and stood in the shadow of its own bow afterwards)
    for (let i = 0; i < 11; i++) d = Math.max(d, Math.abs(s[i] - q[i]));
    if (d < 0.02) return;
    s.set(q);
    this.moved = true;
  }
  /** Where the leaf goes, where the writing lies. */
  spot(at: V3, out: Vector3): Vector3 { return this.body.point('body', at, out); }
  get tris(): number { return (this.body.mesh.geometry.index?.count ?? 0) / 3; }
  dispose(): void { this.body.dispose(); }
}
export const gateScratch = v;
