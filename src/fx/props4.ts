/** The prop box, fourth drawer: gold leaf, night cloths, lenses and whatever else the later acts asked for. Same rules as props.ts. */
import { PIGMENT as C } from '../core/look-palette';
import { curve, TAU, type Col, type Geo, type V2, type V3 } from '../kit/geo';
import type { Prop } from './cast';
import { disc, stroke } from './face';
import { arc, cut } from './props2';

const INK = '#1d181e', PAPER = '#fbf7ee';

/** One square of gold leaf, a little creased. Pivot in its middle. */
export const goldLeaf: Prop = (g) => { cut(g, [[-0.5, -0.47], [0.02, -0.5], [0.48, -0.46], [0.5, 0.03], [0.46, 0.5], [-0.04, 0.47], [-0.49, 0.5], [-0.46, -0.05]], C.goldLeaf, 0.02, 'gold'); for (const [x, y, a] of [[-0.25, 0.1, 0.5], [0.2, -0.22, -0.4]] as const) stroke(g, [[x - 0.13, y - a * 0.2, 0.02], [x + 0.13, y + a * 0.2, 0.02]], 0.022, { n: 2, color: '#fbe6ab' }); };
/** One petal of a big flower; pivot in the middle of the flower. */
export const petal = (color: Col = '#f3b9c4'): Prop => (g) => { cut(g, [[-0.05, 0.36], [-0.20, 0.56], [-0.21, 0.80], [-0.09, 0.97], [0, 0.90], [0.09, 0.97], [0.21, 0.80], [0.20, 0.56], [0.05, 0.36]], color, 0.03, 'skin'); stroke(g, [[0, 0.44, 0.02], [0, 0.68, 0.02]], 0.02, { n: 2, color: '#cf6f86' }); };
/** Three furrows raked round something: flat on the ground, one unit = the outer ring. */
export const furrows: Prop = (g) => { for (const [r, w] of [[0.62, 0.030], [0.80, 0.034], [0.98, 0.036]] as const) g.tube(Array.from({ length: 30 }, (_, i): V3 => { const a = (i / 30) * TAU; return [Math.sin(a) * r, 0.015, Math.cos(a) * r]; }), w, { closed: true, sides: 5, color: '#e9dfc8', kind: 'skin' }); };
export const twig: Prop = (g) => { g.tube(curve([[0, 0, 0], [0.18, 0.10, 0], [0.42, 0.16, 0]], 6), (t) => 0.026 - 0.008 * t, { sides: 5, color: C.barkDeep, kind: 'wood' }); for (const [x, y, u, v] of [[0.30, 0.13, 0.36, 0.28], [0.36, 0.15, 0.50, 0.08], [0.42, 0.16, 0.54, 0.24]] as const) g.rod([x, y, 0], [u, v, 0], 0.013, { sides: 4, color: C.barkDeep, kind: 'wood' }); };
/** The sort of coin that goes with a beckoning cat: an oval of gold. */
export const koban: Prop = (g) => { disc(g, 0.13, 0.19, C.goldLeaf, 0, 'skin', 18); for (const y of [-0.07, 0, 0.07]) stroke(g, [[-0.065, y, 0.035], [0.065, y, 0.035]], 0.018, { n: 2, color: C.earth }); };
/** Night as a cloth that you throw over a birdcage: radius 0.5 at the hem, one unit high, pivot on the ground. */
export const nightCloth: Prop = (g) => { g.group(() => { g.lathe([[0.52, 0], [0.50, 0.04], [0.47, 0.32], [0.45, 0.62], [0.36, 0.85], [0.18, 0.98], [0, 1.0]], { sides: 22, crease: 60 }).warp((p) => { const a = Math.atan2(p[0], p[2]), k = 1 + 0.045 * Math.sin(a * 9) * Math.max(0, 1 - p[1] * 1.4); p[0] *= k; p[2] *= k; }); }, { color: '#2f4a8c', kind: 'cloth' }); const on = (x: number, y: number, r: number): V3 => { const R = y < 0.62 ? 0.475 : 0.45 - (y - 0.62) * 0.6; return [x, y, Math.sqrt(Math.max(0.01, R * R - x * x)) + r]; }; for (const [x, y, s] of [[-0.24, 0.30, 0.055], [0.20, 0.20, 0.042], [0.05, 0.50, 0.050], [-0.10, 0.72, 0.040], [0.30, 0.56, 0.038], [-0.33, 0.56, 0.034], [-0.02, 0.14, 0.034]] as const) { const p: V2[] = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? s * 0.46 : s; p.push([Math.cos(a) * q, Math.sin(a) * q]); } g.group(() => cut(g, p, C.ginkgo, 0.02, 'skin')).move(...on(x, y, 0.012)); } g.ico(0.05, 1, { color: C.ginkgo, kind: 'skin' }).move(0, 1.03, 0); };
export const moth: Prop = (g) => { g.ico(0.05, 1, { color: '#cbb894', kind: 'cloth' }).scale(0.7, 1.4, 0.7); for (const d of [-1, 1]) stroke(g, [[d * 0.01, 0.06, 0], [d * 0.05, 0.14, 0]], 0.012, { n: 2 }); };
export const mothWing: Prop = (g) => { cut(g, [[0, 0.03], [0.17, 0.12], [0.21, 0.02], [0.13, -0.08], [0, -0.03]], '#efe3c4', 0.012, 'paper'); disc(g, 0.026, 0.026, '#a98a5a', 0.01, 'skin', 8).move(0.13, 0.03, 0); };
/** The beam of a lighthouse: from the pivot along +x, widening. */
export const beam: Prop = (g) => { cut(g, [[0, 0.05], [1, 0.34], [1.04, 0], [1, -0.34], [0, -0.05]], '#fff0b8', 0.02, 'emissive'); };
/** The light that falls from heaven: top narrow, pivot at the middle of the pool of light on the ground, one unit wide. */
export const shaft: Prop = (g) => { cut(g, [[-0.5, 0], [-0.20, 2.4], [0.20, 2.4], [0.5, 0], [0.3, -0.05], [-0.3, -0.05]], '#fff3c9', 0.02, 'emissive'); };
/** Opera glasses held up in two hands: two rims to look through, pivot between them. */
export const binoculars: Prop = (g) => { for (const x of [-0.25, 0.25]) { g.tube(arc(0.23, 0, TAU * (1 - 1 / 20), 19, x, 0).map(([a, b]): V3 => [a, b, 0]), 0.042, { sides: 7, closed: true, color: C.barkDeep, kind: 'wood' }); g.tube(arc(0.20, 0, TAU * (1 - 1 / 20), 19, x, 0).map(([a, b]): V3 => [a, b, 0.035]), 0.014, { sides: 4, closed: true, color: C.goldLeaf, kind: 'metal' }); stroke(g, [[x - 0.13, 0.08, 0.05], [x - 0.05, 0.15, 0.05]], 0.024, { n: 2, color: '#ffffff' }); } g.box(0.10, 0.10, 0.08, { color: C.goldLeaf, kind: 'metal', bevel: 0.02 }).move(0, -0.05, 0); for (const d of [-1, 1]) { g.ico(0.085, 1, { color: C.stone, kind: 'stone' }).scale(1.1, 1.0, 0.9).move(d * 0.50, -0.08, 0.02); for (let i = 0; i < 3; i++) g.ico(0.034, 1, { color: C.stone, kind: 'stone' }).scale(1.5, 0.9, 1).move(d * 0.45, -0.03 - i * 0.055, 0.075); } };
/** A small brother: a pebble with a face, pivot at its foot. */
export const kid: Prop = (g) => { g.ico(0.2, 2, { color: '#d3ccbc', kind: 'stone' }).noise(0.02, 5, 3).scale(1.08, 0.86, 1).move(0, 0.165, 0); for (const x of [-0.066, 0.066]) { disc(g, 0.045, 0.058, '#fffdf6', 0.185, 'paper', 12).move(x, 0.20, 0); disc(g, 0.027, 0.036, INK, 0.20, 'ink', 10).move(x + 0.004, 0.198, 0); } stroke(g, [[-0.035, 0.115, 0.205], [0, 0.10, 0.21], [0.035, 0.115, 0.205]], 0.016, { n: 4 }); };
/** Goods and money. */
export const coin: Prop = (g) => { disc(g, 0.12, 0.12, C.goldLeaf, 0, 'skin', 18); g.tube(arc(0.10, 0, TAU * 0.94, 14).map(([x, y]): V3 => [x, y, 0.024]), 0.007, { closed: true, sides: 4, color: C.earth }); cut(g, [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]], INK, 0.01, 'ink').move(0, 0, 0.026); };
export const openHand = (d: number): Prop => (g) => { g.group(() => { g.box(0.20, 0.20, 0.08, { bevel: 0.035 }); for (let i = 0; i < 4; i++) { const x = -0.072 + i * 0.048; g.tube([[x, 0.17, 0], [x, 0.17 + [0.13, 0.17, 0.16, 0.12][i], 0]], 0.028, { sides: 6 }); } g.tube([[d * 0.08, 0.06, 0.01], [d * 0.16, 0.15, 0.02]], 0.032, { sides: 6 }); }, { color: C.stone, kind: 'stone', oneId: true }); };
/** A bar to pass under. */
export const bar: Prop = (g) => { g.rod([-0.9, 0, 0], [0.9, 0, 0], 0.032, { sides: 7, color: C.vermilion, kind: 'skin' }); for (const x of [-0.78, -0.26, 0.26, 0.78]) g.rod([x - 0.10, 0, 0], [x + 0.10, 0, 0], 0.035, { sides: 7, color: PAPER, kind: 'paper' }); };
/** A bare twig that stands up, with a place for one leaf at (0.17, 0.62). */
export const bareTwig: Prop = (g) => { g.tube(curve([[0, -0.03, 0], [0.02, 0.26, 0], [-0.03, 0.48, 0], [0.04, 0.78, 0]], 8), (t) => 0.036 - 0.016 * t, { sides: 6, color: C.barkDeep, kind: 'wood' }); for (const [x, y, u, v] of [[-0.02, 0.40, 0.17, 0.62], [0.01, 0.24, -0.20, 0.44], [0.0, 0.58, -0.14, 0.76]] as const) g.rod([x, y, 0], [u, v, 0], 0.015, { sides: 4, color: C.barkDeep, kind: 'wood' }); };
/** The line of the horizon: a long brush stroke, pivot in its middle. */
export const horizon: Prop = (g) => { stroke(g, [[-0.95, 0.0, 0], [-0.3, 0.018, 0], [0.35, -0.012, 0], [0.95, 0.01, 0]], 0.075, { n: 14, t0: 0.08, t1: 0.2 }); };
export const disk = (r: number, color: Col): Prop => (g) => { disc(g, r, r, color, 0, 'skin', 24); };
/** A string, one unit long, from the pivot up. */
export const string: Prop = (g) => { g.rod([0, 0, 0], [0, 1, 0], 0.010, { sides: 4, color: INK, kind: 'ink' }); };
/** A pointed cap of paper hair that stands on end. */
export const shock: Prop = (g) => { const p: V2[] = [], n = 9; for (let i = 0; i <= n * 2; i++) { const a = Math.PI * (1 - i / (n * 2)), q = i % 2 ? 0.40 + 0.06 * Math.sin(i * 3) : 0.20; p.push([Math.cos(a) * q * 1.05, Math.sin(a) * q * 1.25]); } cut(g, p.reverse(), INK, 0.06, 'ink'); };
export const letterCard: Prop = (g) => { g.box(0.62, 0.42, 0.02, { color: PAPER, kind: 'paper', bevel: 0.006 }).move(0, -0.21, 0); stroke(g, [[-0.30, 0.20, 0.016], [0, -0.02, 0.018], [0.30, 0.20, 0.016]], 0.020, { n: 6 }); };
export const flap: Prop = (g) => { cut(g, [[-0.30, 0], [0, -0.22], [0.30, 0]], '#eadfc8', 0.012, 'paper'); };
export const paperPlane: Prop = (g) => { g.tri([0.42, 0.05, 0], [-0.30, 0.20, 0.10], [-0.24, 0.06, 0], { double: true, color: PAPER, kind: 'paper' }); g.tri([0.42, 0.05, 0], [-0.24, 0.06, 0], [-0.26, -0.10, 0.04], { double: true, color: '#e2d8c2', kind: 'paper' }); g.tri([0.42, 0.05, 0], [-0.30, 0.16, -0.14], [-0.24, 0.06, 0], { double: true, color: '#f1e9d6', kind: 'paper' }); };
export const sunglasses: Prop = (g) => { for (const x of [-0.205, 0.205]) cut(g, [[-0.165, 0.09], [0.165, 0.09], [0.15, -0.06], [0.07, -0.13], [-0.07, -0.13], [-0.15, -0.06]], INK, 0.03, 'ink').move(x, 0, 0); g.rod([-0.06, 0.06, 0.01], [0.06, 0.06, 0.01], 0.016, { sides: 4, color: INK, kind: 'ink' }); for (const x of [-0.28, 0.13]) stroke(g, [[x, -0.03, 0.02], [x + 0.07, 0.05, 0.02]], 0.022, { n: 2, color: '#ffffff' }); };
export const topHat: Prop = (g) => { g.cyl(0.36, 0.36, 0.045, { sides: 20, color: INK, kind: 'cloth' }); g.cyl(0.235, 0.215, 0.36, { sides: 18, color: '#2b2832', kind: 'cloth' }).move(0, 0.04, 0); g.cyl(0.232, 0.231, 0.065, { sides: 18, color: C.vermilion, kind: 'cloth' }).move(0, 0.055, 0); };
export const crackLines: Prop = (g) => { for (const L of [[[0, 0.10], [0.08, 0.02], [0.04, -0.10], [0.14, -0.22]], [[0, 0.10], [-0.10, 0.06], [-0.16, -0.06], [-0.10, -0.16], [-0.20, -0.26]], [[0, 0.10], [0.03, 0.22], [-0.04, 0.32]]] as const) stroke(g, L.map(([x, y]): V3 => [x, y, 0]), 0.026, { n: 5, color: '#7ea9bf' }); };
