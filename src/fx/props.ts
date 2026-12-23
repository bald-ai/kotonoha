/**
 * The prop box. Each prop is drawn around its own pivot, about one unit big, looking at the viewer. Few triangles, strong silhouettes: they are seen
 * for two seconds, at the size of a hand. Colours come from the game's pigments (core/look-palette.ts).
 */
import { PIGMENT as C } from '../core/look-palette';
import { curve, deg, TAU, type Col, type Geo, type V2, type V3 } from '../kit/geo';
import type { Prop } from './cast';
import { disc, stroke } from './face';

const INK = '#1d181e', PAPER = '#fbf7ee', SKIN = '#f3cfa9';
const arc = (r: number, a0: number, a1: number, n: number, x = 0, y = 0, ry = r): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * ry]; });
/** Upright cut-out, thin, with soft edges. */
const cut = (g: Geo, pts: readonly V2[], color: Col, d = 0.08, kind: 'matte' | 'paper' | 'wood' | 'cloth' | 'emissive' | 'metal' | 'stone' | 'straw' | 'ink' | 'skin' | 'gold' = 'matte') => g.plate(pts, d, { color, kind, bevel: Math.min(0.02, d * 0.3) });
/** Leaf outline: stalk at the origin, tip up. */
const leafPts = (w: number, h: number, n = 7): V2[] => { const l: V2[] = [], r: V2[] = []; for (let i = 0; i <= n; i++) { const t = i / n, q = Math.sin(Math.PI * Math.pow(t, 0.75)) * w * 0.5; l.push([-q, t * h]); r.push([q, t * h]); } return [...l, ...r.reverse()].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4); };

// ───────────────────────────────────────────── land
/** One of three peaks, with its snow. */
export const peak = (seed: number, snow = 0.62): Prop => (g) => {
  // a ridge drawn as a cut-out with a folded front: lit side, shaded side, and snow that runs down in teeth
  const L: V2[] = [[-0.62, 0], [-0.44, 0.20], [-0.33, 0.30], [-0.22, 0.55], [-0.12, 0.72], [0, 1]], R: V2[] = [[0, 1], [0.10, 0.80], [0.17, 0.66], [0.30, 0.42], [0.40, 0.26], [0.62, 0]], n = L.length, k = (i: number) => 0.03 * Math.sin(i * 7.3 + seed * 2.1);
  const id = g.newId(), side = (S: V2[], d: number, col: Col, sh: number) => { const s = g.begin({ color: col, kind: 'rock', shade: sh, id }); for (let i = 0; i + 1 < n; i++) { const a = S[i], b = S[i + 1], fz = (y: number) => 0.34 * (1 - y) + 0.02, v = g.v(a[0] + k(i) * (i % 5 ? 1 : 0), a[1], 0), w = g.v(b[0] + k(i + 1) * ((i + 1) % 5 ? 1 : 0), b[1], 0), p = g.v(0.05 * Math.sin(a[1] * 9 + seed), a[1], fz(a[1])), q = g.v(0.05 * Math.sin(b[1] * 9 + seed) * (b[1] < 0.99 ? 1 : 0), b[1], fz(b[1])); if (d < 0) { g.q(v, p, q, w); } else { g.q(p, v, w, q); } } return g.end(s); };
  side(L, -1, C.azuritePale, 1).tint((_x, y) => (y > snow + 0.08 * Math.sin(_x * 40 + seed) ? '#fbfaf5' : y < 0.3 ? '#7f9fc4' : '#5f86b8')); side(R.slice().reverse(), 1, C.azurite, 0.8).tint((x, y) => (y > snow - 0.04 + 0.10 * Math.sin(x * 34 + seed) ? '#e7ebee' : y < 0.3 ? '#476a9f' : C.azurite));
};
/** A cloud ball: several of them make a ring. */
export const cloudlet: Prop = (g) => { g.group(() => { for (const [x, y, r] of [[-0.22, 0, 0.17], [0, 0.07, 0.23], [0.24, 0, 0.16], [0.05, -0.05, 0.17]] as const) g.ico(r, 2).scale(1, 0.85, 0.8).move(x, y, 0); }, { color: PAPER, kind: 'paper', oneId: true }); };
export const cloud: Prop = (g) => { g.group(() => { for (const [x, y, r] of [[-0.42, -0.02, 0.19], [-0.18, 0.12, 0.26], [0.12, 0.15, 0.28], [0.40, 0.0, 0.21], [0.0, -0.06, 0.22], [-0.22, -0.08, 0.18], [0.22, -0.08, 0.19]] as const) g.ico(r, 2).scale(1, 0.86, 0.8).move(x, y, 0); }, { color: PAPER, kind: 'paper', oneId: true }); };
export const darkCloud: Prop = (g) => { g.group(() => { for (const [x, y, r] of [[-0.42, -0.02, 0.19], [-0.18, 0.12, 0.26], [0.12, 0.15, 0.28], [0.40, 0.0, 0.21], [0.0, -0.06, 0.22], [-0.22, -0.08, 0.18], [0.22, -0.08, 0.19]] as const) g.ico(r, 2).scale(1, 0.86, 0.8).move(x, y, 0); }, { color: '#77808e', kind: 'matte', oneId: true }); };
/** A jet of water: rises from the pivot and curls over to the right (dir 1), the left (-1) or straight up (0). */
export const jet = (dir: number): Prop => (g) => {
  const water: Col = '#9fd0e4', foam: Col = '#e3f1f5';
  if (!dir) { g.group(() => { g.tube(curve([[0, 0, 0], [0.012, 0.5, 0], [-0.012, 0.9, 0.02], [0, 1.0, 0.02]], 9), (t) => 0.07 + 0.045 * t, { sides: 7 }); for (const [x, y] of [[-0.13, 0.95], [0.14, 0.93], [0, 1.03]] as const) g.tube(curve([[x * 0.2, y - 0.04, 0.03], [x, y + 0.03, 0.04], [x * 1.75, y - 0.09, 0.05], [x * 2.0, y - 0.24, 0.05]], 6), (t) => 0.06 * (1 - 0.55 * t), { sides: 6 }); }, { color: water, kind: 'matte', oneId: true }).tint((_x, y) => (y > 0.88 ? foam : undefined)); return; }
  g.group(() => { g.tube(curve([[0, 0, 0], [dir * 0.05, 0.42, 0], [dir * 0.20, 0.76, 0.02], [dir * 0.40, 0.84, 0.04], [dir * 0.58, 0.64, 0.06], [dir * 0.68, 0.34, 0.07]], 14), (t) => 0.078 * (1 - 0.6 * Math.max(0, t - 0.55)), { sides: 7 }); }, { color: water, kind: 'matte', oneId: true }).tint((x) => (Math.abs(x) > 0.52 ? foam : undefined));
  for (const [x, y, r] of [[0.70, 0.22, 0.044], [0.76, 0.34, 0.030], [0.66, 0.10, 0.028]] as const) g.ico(r, 1, { color: foam, kind: 'matte' }).scale(0.85, 1.25, 0.85).move(dir * x, y, 0.07);
};

// ───────────────────────────────────────────── plants
export const stem: Prop = (g) => { g.tube(curve([[0, -0.04, 0], [0.03, 0.22, 0], [-0.02, 0.45, 0], [0.02, 0.66, 0]], 8), (t) => 0.038 - 0.014 * t, { sides: 6, color: C.malachite, kind: 'matte' }); };
export const leaf = (w = 0.26, h = 0.42, color: Col = C.moss): Prop => (g) => { g.group(() => { cut(g, leafPts(w, h), color, 0.02); g.tube([[0, -0.02, 0.014], [0, h * 0.85, 0.014]], (t) => 0.010 * (1 - t * 0.7), { sides: 3, color: C.pine, kind: 'ink' }); }); };
/** The tree that looks like its sign: trunk, one bough, two roots, a red crown. */
export const tree: Prop = (g) => {
  g.group(() => { g.cyl(0.055, 0.035, 0.62, { sides: 6 }); g.rod([-0.2, 0.40, 0], [0.2, 0.44, 0], 0.026, { sides: 5 }); g.rod([0, 0.12, 0], [-0.13, 0, 0.02], 0.028, { sides: 5 }); g.rod([0, 0.12, 0], [0.13, 0, 0.02], 0.028, { sides: 5 }); }, { color: C.bark, kind: 'wood', oneId: true });
  g.group(() => { for (const [x, y, r] of [[0, 0.80, 0.22], [-0.22, 0.62, 0.17], [0.22, 0.64, 0.18]] as const) g.ico(r, 2).noise(0.05, 5, x * 9).move(x, y, 0); }, { color: C.maple, kind: 'matte', oneId: true }).gradient(C.mapleDeep, C.persimmon, 'y', 0.2, 0.95);
};
export const pine: Prop = (g) => { g.tube(curve([[0, 0, 0], [0.05, 0.25, 0], [-0.04, 0.5, 0], [0.03, 0.78, 0]], 8), (t) => 0.05 - 0.025 * t, { sides: 6, color: C.bark, kind: 'wood' }); g.group(() => { for (const [x, y, w] of [[-0.18, 0.42, 0.22], [0.2, 0.56, 0.22], [0.0, 0.82, 0.26]] as const) g.ico(1, 2).scale(w, 0.085, w * 0.8).move(x, y, 0.02); }, { color: C.pine, kind: 'matte' }); };
/** The bed of a rice field, square as a haircut, pivot under it. */
export const paddy: Prop = (g) => { g.box(1, 0.13, 0.86, { color: C.earth, kind: 'straw', bevel: 0.025 }); for (const x of [-0.235, 0.235]) for (const z of [-0.2, 0.2]) g.box(0.42, 0.02, 0.35, { color: '#a7cfe0', kind: 'matte' }).move(x, 0.125, z); };
export const rice: Prop = (g) => { for (const x of [-0.36, -0.12, 0.12, 0.36]) for (const z of [-0.26, 0.0, 0.26]) for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.36 + x * 0.3, h = 0.27 + 0.05 * Math.sin(x * 31 + z * 17 + k * 7); g.tri([x - 0.024, 0.13, z], [x + 0.024, 0.13, z], [x + Math.sin(a) * h, 0.13 + Math.cos(a) * h, z + 0.02 * k], { double: true, color: k % 2 ? C.moss : C.malachite, kind: 'matte' }); } };
export const blossom = (color: Col = C.plum, petals = 5, heart: Col = C.ginkgo): Prop => (g) => { const id = g.newId(); for (let i = 0; i < petals; i++) { const a = (i / petals) * TAU; g.ico(1, 1, { color, kind: 'skin', id: id + (i & 1) }).scale(0.2, 0.17, 0.05).move(0.24, 0, 0).rotZ(a); } disc(g, 0.115, 0.115, heart, 0.05, 'skin'); };

// ───────────────────────────────────────────── sky
export const sun: Prop = (g) => { disc(g, 0.30, 0.30, C.vermilion, 0, 'gold', 22); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.group(() => cut(g, [[-0.038, 0.37], [0.038, 0.37], [0.012, 0.56], [-0.012, 0.56]], C.amber, 0.04, 'gold')).rotZ(a); } };
export const halfSun: Prop = (g) => { cut(g, [...arc(0.42, 0, Math.PI, 16)], C.vermilion, 0.06, 'skin'); for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * Math.PI - Math.PI / 2; g.group(() => cut(g, [[-0.045, 0.50], [0.045, 0.50], [0.014, 0.74], [-0.014, 0.74]], C.amber, 0.04, 'skin')).rotZ(a); } };
/** Crescent on its back, horns up; pivot where it touches the head. */
export const crescent: Prop = (g) => { const out = arc(0.5, Math.PI * 1.06, Math.PI * 1.94, 16, 0, 0.5), inn = arc(0.46, Math.PI * 1.9, Math.PI * 1.10, 14, 0, 0.66); cut(g, [...out, ...inn], C.ginkgo, 0.13, 'gold'); };
export const star = (color: Col = C.goldLeaf, r = 0.4, n = 5, inner = 0.44): Prop => (g) => { const p: V2[] = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + (i / (n * 2)) * TAU, q = i % 2 ? r * inner : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); } cut(g, p, color, 0.09, n === 5 ? 'gold' : 'skin'); };
/** The flash of a photographer, as a jagged star. */
export const burst: Prop = (g) => { const p: V2[] = [], n = 13; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? 0.52 : 0.86 + 0.16 * Math.sin(i * 2.7); p.push([Math.cos(a) * q, Math.sin(a) * q]); } cut(g, p, '#fffbe6', 0.02, 'emissive'); };
export const bolt: Prop = (g) => { cut(g, [[0.10, 0.96], [-0.17, 0.46], [-0.01, 0.48], [-0.14, 0], [0.21, 0.56], [0.045, 0.545], [0.24, 0.96]], C.ginkgo, 0.05, 'gold'); };

// ───────────────────────────────────────────── fire and smoke
/** A tuft of flame, pivot at its foot: outer tongue, and a hot heart in front of it. */
export const flame: Prop = (g) => { cut(g, [[-0.05, 0], [-0.22, 0.12], [-0.26, 0.30], [-0.18, 0.46], [-0.17, 0.62], [-0.06, 0.52], [0.02, 0.86], [0.10, 0.60], [0.20, 0.68], [0.20, 0.48], [0.27, 0.30], [0.21, 0.12], [0.05, 0]], C.vermilion, 0.06, 'gold'); cut(g, [[-0.03, 0.03], [-0.13, 0.13], [-0.14, 0.27], [-0.06, 0.36], [0.0, 0.56], [0.08, 0.36], [0.14, 0.26], [0.12, 0.12], [0.03, 0.03]], C.ginkgo, 0.05, 'gold').move(0, 0, 0.05); };

// ───────────────────────────────────────────── stone and wood
export const pebble = (seed: number): Prop => (g) => { g.ico(0.2, 2, { color: C.stone, kind: 'stone' }).noise(0.045, 5, seed).scale(1.15, 0.68, 1).move(0, 0.128, 0); };
export const bucket: Prop = (g) => { g.lathe([[0, -0.24], [0.21, -0.24], [0.27, 0.22], [0.245, 0.22], [0.2, -0.18], [0, -0.18]], { sides: 14, color: C.wood, kind: 'wood', crease: 30 }); for (const [y, r] of [[-0.13, 0.231], [0.12, 0.264]] as const) g.lathe([[r, y - 0.026], [r + 0.012, y], [r, y + 0.026]], { sides: 14, color: C.barkDeep, kind: 'metal' }); };
/** A sheet of water falling, pivot at the top. */
export const gush: Prop = (g) => { g.group(() => { g.tube(curve([[0, 0, 0], [0.02, -0.4, 0], [-0.02, -0.8, 0], [0, -1, 0]], 8), (t) => 0.13 + 0.10 * t, { sides: 8 }); for (const x of [-0.17, 0.18]) g.tube(curve([[x * 0.4, -0.1, 0.03], [x, -0.5, 0.05], [x * 1.4, -0.95, 0.03]], 6), (t) => 0.05 + 0.03 * t, { sides: 6 }); }, { color: '#9fd0e4', kind: 'matte', oneId: true }); };
export const drop: Prop = (g) => { g.lathe([[0, -0.2], [0.11, -0.165], [0.145, -0.08], [0.125, 0.02], [0.055, 0.15], [0, 0.29]], { sides: 12, crease: 60, color: '#9fd0e4', kind: 'matte' }); disc(g, 0.024, 0.05, '#ffffff', 0.135, 'ink', 6).move(-0.05, -0.05, 0); };
/** A door that was not there a moment ago: dark hole and frame; pivot at the middle of its foot. */
export const doorway: Prop = (g) => { cut(g, [...arc(0.25, 0, Math.PI, 10, 0, 0.36), [-0.25, 0], [0.25, 0]].reverse() as V2[], '#2a2430', 0.02); g.tube([[-0.27, 0, 0.02], [-0.27, 0.36, 0.02], ...arc(0.27, Math.PI, 0, 10, 0, 0.36).map(([x, y]): V3 => [x, y, 0.02]), [0.27, 0, 0.02]], 0.032, { sides: 5, color: C.woodDeep, kind: 'wood' }); };
/** Its leaf, hinged at the left edge. */
export const doorLeaf: Prop = (g) => { cut(g, ([...arc(0.235, 0, Math.PI, 10, 0.235, 0.36), [0, 0.02], [0.47, 0.02]] as V2[]).reverse(), C.vermilionDeep, 0.05, 'wood'); for (const y of [0.12, 0.34]) g.box(0.42, 0.035, 0.02, { color: C.barkDeep }).move(0.235, y, 0.035); g.tube(arc(0.038, 0, TAU, 8, 0.39, 0.25).map(([x, y]): V3 => [x, y, 0.05]), 0.011, { sides: 4, color: C.goldLeaf, kind: 'metal' }); };
/** Somebody small who lives inside: round, white, two dots, a tuft. */
export const lodger: Prop = (g) => { g.ico(0.145, 2, { color: PAPER, kind: 'paper' }).scale(1, 1.06, 0.8); for (const x of [-0.05, 0.05]) disc(g, 0.017, 0.026, INK, 0.118, 'ink', 8).move(x, 0.015, 0); disc(g, 0.012, 0.010, '#a8423c', 0.122, 'ink', 6).move(0, -0.035, 0); for (const a of [-0.5, 0, 0.5]) stroke(g, [[0, 0.14, 0], [Math.sin(a) * 0.05, 0.19, 0], [Math.sin(a) * 0.09, 0.215, 0]], 0.02, { n: 4 }); };
export const plank: Prop = (g) => { g.box(1, 0.14, 0.09, { color: C.wood, kind: 'wood', bevel: 0.02 }).move(0, -0.07, 0); for (const x of [-0.36, 0.36]) g.box(0.07, 0.17, 0.11, { color: C.barkDeep, kind: 'metal' }).move(x, -0.085, 0); };

// ───────────────────────────────────────────── bodies
/** A thin leg with a straw sandal, pivot at the hip, one unit long. */
export const leg: Prop = (g) => { g.tube(curve([[0, 0, 0], [0.015, -0.45, 0.015], [0, -0.92, 0]], 6), (t) => 0.075 - 0.02 * t, { sides: 7, color: SKIN, kind: 'skin' }); g.ico(0.085, 1, { color: SKIN, kind: 'skin' }).scale(0.9, 0.7, 1.5).move(0, -0.945, 0.05); g.box(0.21, 0.045, 0.4, { color: C.straw, kind: 'straw', bevel: 0.02 }).move(0, -1.02, 0.06); g.tube([[-0.085, -0.98, 0.02], [0, -0.885, 0.09], [0.085, -0.98, 0.02]], 0.018, { sides: 4, color: C.barkDeep, kind: 'cloth' }); };
/** Stone upper arm, pivot at the shoulder, along +x, half a unit. */
export const upperArm: Prop = (g) => { g.group(() => { g.tube([[-0.05, 0, 0], [0.2, 0.0, 0], [0.45, 0, 0]], (t) => 0.105 - 0.02 * t, { sides: 8 }); g.ico(0.12, 1).move(0, 0, 0); g.ico(0.095, 1).move(0.45, 0, 0); }, { color: C.stone, kind: 'stone', oneId: true }); };
/** The muscle, pivot in its middle. */
export const biceps: Prop = (g) => { g.ico(0.13, 2, { color: C.stone, kind: 'stone' }).scale(1.15, 1, 0.9); stroke(g, [[-0.05, 0.06, 0.11], [0.02, 0.085, 0.11], [0.075, 0.05, 0.11]], 0.018, { n: 4 }); };
/** Lower arm and fist, pivot at the elbow, straight up. */
export const foreArm: Prop = (g) => { g.group(() => { g.tube([[0, 0, 0], [0, 0.17, 0], [0, 0.36, 0]], (t) => 0.095 - 0.02 * t, { sides: 8 }); }, { color: C.stone, kind: 'stone' }); g.group(() => { g.box(0.24, 0.2, 0.2, { bevel: 0.06 }).move(0, 0.33, 0); for (let i = 0; i < 4; i++) g.ico(0.042, 1).scale(1, 1.3, 1).move(-0.078 + i * 0.052, 0.45, 0.075); g.ico(0.05, 1).scale(1.5, 0.9, 1).move(-0.03, 0.385, 0.12); }, { color: C.stone, kind: 'stone' }); };
/** An open hand, palm to you, pivot at the wrist, about 0.6 high. */
export const hand = (color: Col = C.stone, kind: 'stone' | 'paper' | 'matte' | 'skin' = 'stone'): Prop => (g) => { g.group(() => { g.box(0.27, 0.27, 0.11, { bevel: 0.05 }); for (let i = 0; i < 4; i++) { const x = -0.099 + i * 0.066, h = [0.22, 0.27, 0.255, 0.19][i], a = (i - 1.5) * 0.12; g.tube([[0, 0, 0], [0, h * 0.5, 0], [0, h, 0]], (t) => 0.038 - 0.006 * t, { sides: 6 }).rotZ(-a).move(x, 0.24, 0); g.ico(0.034, 1).move(x + Math.sin(a) * h, 0.24 + Math.cos(a) * h, 0); } g.tube([[0, 0, 0], [0.09, 0.09, 0.01], [0.13, 0.19, 0.01]], (t) => 0.045 - 0.008 * t, { sides: 6 }).move(0.115, 0.07, 0.01); g.ico(0.038, 1).move(0.247, 0.265, 0.02); }, { color, kind, oneId: true }); stroke(g, [[-0.07, 0.15, 0.062], [0.0, 0.12, 0.066], [0.07, 0.16, 0.062]], 0.014, { n: 4 }); };
/** Something to hang a hand on: a sleeve of stone from the pivot up, one unit. */
export const armStick: Prop = (g) => { g.tube([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], (t) => 0.095 - 0.025 * t, { sides: 8, color: C.stone, kind: 'stone' }); };
/** A big ear that unfolds, pivot where it grows (its left edge); looks right. */
export const ear: Prop = (g) => { cut(g, [[0, -0.16], [0.10, -0.24], [0.22, -0.18], [0.30, 0.02], [0.33, 0.20], [0.24, 0.34], [0.10, 0.36], [0.01, 0.22]], SKIN, 0.09, 'matte'); stroke(g, [[0.05, 0.20, 0.06], [0.14, 0.28, 0.06], [0.24, 0.20, 0.06], [0.21, 0.04, 0.06], [0.12, -0.06, 0.06]], 0.034, { n: 10, color: '#b86f55' }); stroke(g, [[0.07, 0.08, 0.06], [0.14, 0.12, 0.06], [0.13, 0.02, 0.06]], 0.026, { n: 5, color: '#b86f55' }); };
export const moustache: Prop = (g) => { for (const d of [1, -1]) g.tube(curve([[0, 0.02, 0], [d * 0.10, -0.045, 0.02], [d * 0.24, -0.035, 0.01], [d * 0.36, 0.05, 0], [d * 0.37, 0.14, 0], [d * 0.30, 0.15, 0]], 12), (t) => 0.062 * Math.pow(1 - t, 0.7) + 0.008, { sides: 6, color: INK, kind: 'ink' }).scale(1, 1, 0.6); };
/** Comb with plum blossom, pivot at its teeth. */
export const comb: Prop = (g) => { cut(g, arc(0.24, 0, Math.PI, 12), C.vermilionDeep, 0.06); for (let i = -3; i <= 3; i++) g.box(0.018, 0.13, 0.03, { color: C.vermilionDeep }).move(i * 0.055, -0.12, 0); const f = blossom(C.plum); for (const [x, y, s] of [[-0.10, 0.17, 0.34], [0.09, 0.22, 0.42], [0.21, 0.08, 0.28]] as const) g.group(() => { f(g); }).scale(s).move(x, y, 0.06); for (const x of [0.27, 0.32]) g.tube([[x - 0.02, 0.02, 0.03], [x, -0.22, 0.03]], 0.008, { sides: 3, color: C.goldLeaf, kind: 'metal' }); for (const x of [0.27, 0.32]) g.ico(0.024, 1, { color: C.goldLeaf, kind: 'metal' }).move(x, -0.24, 0.03); };
export const lashes = (d: number): Prop => (g) => { for (const [a, l] of [[0.35, 0.12], [0.8, 0.135], [1.25, 0.12]] as const) stroke(g, [[Math.cos(a) * 0.125 * d, Math.sin(a) * 0.16, 0], [Math.cos(a) * (0.125 + l * 0.6) * d, Math.sin(a) * (0.16 + l * 0.6) + 0.01, 0], [Math.cos(a) * (0.125 + l) * d, Math.sin(a) * (0.16 + l) + 0.045, 0]], 0.028, { n: 4, t1: 0.8 }); };
/** Rattle drum: stick, drum, two balls; pivot at the end of the stick. Turn it around y. */
export const rattle: Prop = (g) => { g.rod([0, 0, 0], [0, 0.46, 0], 0.03, { color: C.wood, kind: 'wood' }); g.cyl(0.2, 0.2, 0.14, { sides: 16, color: C.vermilionDeep, kind: 'wood', bevel: 0.02 }).rotX(Math.PI / 2).move(0, 0.62, -0.07); disc(g, 0.155, 0.155, PAPER, 0.075, 'paper', 16).move(0, 0.62, 0); disc(g, 0.045, 0.045, C.vermilion, 0.095, 'matte', 10).move(0, 0.62, 0); for (const d of [1, -1]) { g.tube([[d * 0.2, 0.62, 0], [d * 0.36, 0.60, 0]], 0.012, { sides: 3, color: C.barkDeep }); g.ico(0.05, 1, { color: C.goldLeaf, kind: 'metal' }).move(d * 0.40, 0.6, 0); } };
export const bird: Prop = (g) => { const col = C.azurite; g.group(() => { g.ico(0.17, 2).scale(1.2, 0.95, 0.9); g.ico(0.115, 2).move(0.15, 0.13, 0); cut(g, [[-0.16, 0.02], [-0.40, 0.10], [-0.42, 0.0], [-0.18, -0.08]], col, 0.05); }, { color: col, kind: 'matte', oneId: true }); g.ico(0.13, 1, { color: PAPER, kind: 'matte' }).scale(1.1, 0.75, 0.8).move(0.05, -0.05, 0.05); g.cone(0.035, 0.11, { sides: 5, color: C.amber }).rotZ(-Math.PI / 2).move(0.255, 0.13, 0); disc(g, 0.018, 0.022, INK, 0.10, 'ink', 8).move(0.185, 0.155, 0); for (const x of [-0.02, 0.06]) g.rod([x, -0.14, 0], [x + 0.01, -0.24, 0.02], 0.010, { sides: 3, color: C.amber }); };
export const wing: Prop = (g) => { cut(g, [[0, 0.05], [-0.10, 0.08], [-0.30, 0.02], [-0.24, -0.04], [-0.27, -0.09], [-0.17, -0.10], [-0.14, -0.14], [-0.03, -0.08]], C.azuriteDeep, 0.03).move(0, 0, 0.16); };
/** Two halves of a glow: a blade of light, pivot in the middle, one unit high. */
export const blade: Prop = (g) => { cut(g, [[-0.03, -0.5], [0.03, -0.5], [0.05, 0], [0.03, 0.5], [-0.03, 0.5], [-0.05, 0]], '#fff6d8', 0.02, 'emissive'); };
export const glow: Prop = (g) => { cut(g, arc(0.5, 0, TAU * (1 - 1 / 20), 19), '#fff0c0', 0.02, 'emissive'); };
/** A little head on a spring, pivot at the foot of the spring. */
export const spring: Prop = (g) => { const p: V3[] = []; for (let i = 0; i <= 34; i++) { const t = i / 34, a = t * TAU * 4; p.push([Math.cos(a) * 0.09, t * 0.42, Math.sin(a) * 0.09]); } g.tube(p, 0.016, { sides: 4, color: C.slate, kind: 'metal' }); };
void deg;
