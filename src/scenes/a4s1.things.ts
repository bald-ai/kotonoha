/** What people have put into the garden: the folding screen, trellis, poles, bed, box, boards, stones; and the gold mist between the seasons. */
import { place, signStone, stele, type Face } from '../kit/arch';
import { circle, clamp, curve, lerp, rng, TAU, type Col, type Part, type Rng, type V2, type V3 } from '../kit/geo';
import { limb } from '../kit/nature/trees';
import { INK } from '../core/look-palette';
import { AT, LEDGE, TOP, WATER, land } from './a4s1.data';
import { clump, climber, type Kit } from './a4s1.plants';
import { PANEL_TURN, type S4, type SGeo, type Zone } from './a4s1.season';

const P = (x: number, y: number, z: number): V3 => [x, y, z];
const one = <T>(i: number, v: T): S4<T | null> => [0, 1, 2, 3].map((k) => (k === i ? v : null)) as unknown as S4<T | null>;
/**
 * A cloud as it lies on old gold screens (genji-gumo): long and flat, its upper edge a row of round lobes, high in the middle, its lower edge the same but shallow.
 * The outline is the hull of the lobes: where two of them meet there is a crease, and that is what makes it a cloud and not a plank.
 */
const cloudShape = (w: number, h: number, r: Rng): V2[] => {
  const n = Math.max(3, Math.round(w / (h * 1.35))), N = n * 9, lobes = (k: number, up: number) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, tall = Math.sin(Math.PI * (0.10 + 0.80 * t)); return [(t - 0.5) * w * 0.90 + (r() - 0.5) * h * 0.3, h * k * (0.42 + 0.58 * tall) * (0.80 + 0.40 * r()), (w / n) * (0.62 + 0.16 * r()), up] as const; });
  const edge = (l: readonly (readonly [number, number, number, number])[], x: number): number => { let y = 0; for (const [cx, high, wide] of l) { const q = (x - cx) / wide; if (q * q < 1) y = Math.max(y, high * Math.sqrt(1 - q * q)); } return y; };
  const a = lobes(1, 1), b = lobes(0.34, -1), x = (i: number) => (i / N - 0.5) * w * 1.06, o: V2[] = [];
  for (let i = 0; i <= N; i++) o.push([x(i), -edge(b, x(i)) - 0.008]); for (let i = N; i >= 0; i--) o.push([x(i), edge(a, x(i)) + 0.008]);
  return o;
};

// ---------------------------------------------------------------- gold mist

/** Bands of gold leaf that lie along a border while the two sides have different seasons (state 0), and more of them when the whole year is there (state 1). */
export function mist(g: SGeo): void {
  const r = rng(5), band = (zone: Zone, x: number, y: number, z: number, w: number, more = false) => {
    // a long one, and half hidden behind its shoulder a shorter one that drifts the other way
    const h = 0.40 + 0.10 * r(), side = r.sign(); w *= 1.42;
    for (const [dx, dy, dz, k] of [[side * w * 0.34, h * 0.52, -0.10, 0.56], [0, 0, 0, 1]] as const) {
      const p = g.poly(cloudShape(w * k, h * (0.62 + 0.38 * k), r).map(([a, b]) => P(a + dx, b + dy, dz)), { kind: 'matte', color: '#eec56a', id: g.newId(), line: 'thin' }).move(x, y, z), y0 = y + dy - h * 0.25, col = (_x: number, v: number): Col => { const t = clamp((v - y0) / (h * 1.05), 0, 1), q = t * t * (3 - 2 * t); return [lerp(0.93, 1.0, q), lerp(0.70, 0.93, q), lerp(0.30, 0.68, q)] as unknown as Col; };
      g.sea(p, { c: more ? [null, col, null, null] : [col, col, null, null], zone, root: P(x, y, z), wait: 0.05 + r() * 0.22, bare: false });
    }
  };
  for (const [x, y, z, w] of [[5.0, 0.05, -1.4, 2.2], [5.1, 0.12, 2.0, 2.2], [6.0, 0.35, 5.2, 2.5], [6.6, 0.30, 7.9, 2.6]] as const) band('mistSE', x, y, z, w);
  for (const [x, y, z, w] of [[-8.2, 0.05, -2.6, 1.8], [-8.6, 0.08, 0.2, 2.0], [-9.0, 0.15, 4.2, 2.2], [-9.9, 0.30, 7.6, 2.6]] as const) band('mistSW', x, y, z, w);
  for (const [x, y, z, w] of [[-6.4, 0.10, -4.5, 2.6], [-1.9, 0.22, -4.6, 3.4], [2.6, 0.10, -4.4, 2.8]] as const) band('mistSN', x, y, z, w);
  for (const [x, y, z, w] of [[7.0, 1.15, -3.9, 3.0], [10.7, 1.35, -3.2, 3.2], [14.2, 1.5, -2.0, 2.8]] as const) band('mistEN', x, y, z, w);
  for (const [x, y, z, w] of [[-8.6, 2.6, -4.3, 2.4], [-11.4, 3.5, -3.4, 3.0], [-14.4, 3.7, -1.8, 2.4]] as const) band('mistWN', x, y, z, w);
  for (const [zone, x, y, z, w] of [['mistSN', -4.0, 1.4, -4.7, 4.2], ['mistSN', 4.4, 1.2, -4.3, 3.4], ['mistEN', 12.6, 2.7, -3.2, 4.0], ['mistEN', 8.6, 2.5, -3.9, 2.6], ['mistWN', -9.6, 3.9, -3.8, 3.4], ['mistSW', -12.6, 1.3, 1.0, 2.4], ['mistSE', 7.6, 1.0, 1.4, 2.6], ['mistSE', 3.8, 0.35, 8.9, 2.6], ['mistWN', -5.4, 5.3, -9.4, 3.4], ['mistEN', 8.4, 5.4, -9.6, 3.6]] as const) band(zone, x, y, z, w, true);
  // behind the screen the steps go up into gold cloud: nobody sees where they end
  for (const [x, y, z, w] of [[0.2, TOP + 1.05, -14.7, 2.9], [1.9, TOP + 0.70, -13.8, 1.7], [1.2, TOP + 1.36, -15.5, 3.2]] as const) band('mistSN', x, y, z, w, true);
}

// ---------------------------------------------------------------- the folding screen

export const PANEL = { w: 1.56, h: 2.9, turn: PANEL_TURN, open: 0.98 } as const;
/** Middle of a panel's foot and its turn; 春 is on the right, as Japanese screens are read. */
export const panelAt = (i: number): { at: V3; yaw: number } => ({ at: P(AT.screen[0] + (1.5 - i) * PANEL.w * Math.cos(PANEL.turn), TOP + 0.05, AT.screen[2]), yaw: (i % 2 ? 1 : -1) * PANEL.turn });
/** The frame of a panel, built around its foot (they are props: at the end they fold open). */
export function panelFrame(g: SGeo): void {
  const { w, h } = PANEL, c = { kind: 'wood' as const, color: '#4a2f2c' };
  g.group(() => {
    g.box(w - 0.02, h, 0.05, { kind: 'paper', color: '#fbf8ef', line: 'normal' }).move(0, 0, -0.02);
    for (const [x, y, a, b] of [[0, 0, w, 0.09], [0, h - 0.08, w, 0.09], [-w / 2 + 0.04, 0, 0.08, h], [w / 2 - 0.04, 0, 0.08, h]] as const) g.box(a, b, 0.085, { ...c, bevel: 0.012 }).move(x, y, 0);
    for (const x of [-1, 1]) for (const y of [0.02, h - 0.13]) g.box(0.15, 0.14, 0.095, { kind: 'gold', color: '#e3b653', bevel: 0.01 }).move(x * (w / 2 - 0.075), y, 0);
  });
  g.sea(g.all(), { zone: 'N' });
}
/** The four paintings. A panel is painted while its season is somewhere in the garden (state 0); when it goes, a pale ghost stays (state 1). */
export function paintings(k: Kit): void {
  const { g, c, s } = k, { w, h } = PANEL, pale = (x: string): Col => { const n = parseInt(x.slice(1), 16), f = (q: number) => 0.80 + 0.20 * (((n >> q) & 255) / 255) - 0.02; return [f(16), f(8), f(0)]; };
  for (let i = 0; i < 4; i++) {
    const zone = ('panel' + i) as Zone, { at, yaw } = panelAt(i), r = rng(60 + i), cs = Math.cos(yaw), sn = Math.sin(yaw);
    const on = (x: number, y: number, z = 0.03): V3 => P(at[0] + x * cs + z * sn, at[1] + y, at[2] + z * cs - x * sn), root = on(0, 0.1), col = (x: string): S4<Col | null> => [x, pale(x), null, null];
    const field = (pts: V2[], a: string, b: string, z: number, always = false) => { const p = g.poly(pts.map(([x, y]) => on(x, y, z)), { kind: 'paper', color: '#fbf8ef', id: 0 }), y0 = Math.min(...pts.map((q) => q[1])), y1 = Math.max(...pts.map((q) => q[1])), f = (u: string, v: string) => (_x: number, y: number): Col => { const t = clamp((y - at[1] - y0) / (y1 - y0), 0, 1), m = parseInt(u.slice(1), 16), q = parseInt(v.slice(1), 16); return [16, 8, 0].map((e) => lerp((m >> e) & 255, (q >> e) & 255, t) / 255) as unknown as Col; }; const pa = (x: string) => { const e = pale(x) as readonly number[]; return '#' + e.map((q) => Math.round(clamp(q, 0, 1) * 255).toString(16).padStart(2, '0')).join(''); }; g.sea(p, { c: [f(a, b), f(pa(a), pa(b)), '#fbf8ef', '#fbf8ef'], ...(always ? { bare: true } : { size: [1, 1, 0, 0], bare: false }), root, zone }); };
    const X = w / 2 - 0.07, H = h - 0.08; // the paper inside the frame, in strips so that the colour can run
    const sky = [['#f7e3d2', '#f3c4c6'], ['#cfe9e2', '#5fa9d2'], ['#f4d081', '#eaa756'], ['#8fa6cb', '#2c3f74']][i] as [string, string];
    for (let q = 0; q < 5; q++) field([[-X, 0.09 + (H - 0.09) * (q / 5)], [X, 0.09 + (H - 0.09) * (q / 5)], [X, 0.09 + (H - 0.09) * ((q + 1) / 5)], [-X, 0.09 + (H - 0.09) * ((q + 1) / 5)]], mixHex(sky[0], sky[1], q / 5), mixHex(sky[0], sky[1], (q + 1) / 5), 0.012, true);
    const hill = (y0: number, y1: number, a: string, b: string, z: number, bump: number) => { const pts: V2[] = [[-X, 0.09], [X, 0.09]]; for (let q = 8; q >= 0; q--) { const t = q / 8; pts.push([lerp(-X, X, t), lerp(y0, y1, t) + bump * Math.sin(t * Math.PI)]); } field(pts, a, b, z); };
    const branch = (pts: V2[], w0: number, colr: string) => s.line(curve(pts.map(([x, y]) => on(x, y, 0.045)), 14), w0, { dark: 0.95, taper0: 0.05, taper1: 0.7, color: colr, tint: 0.8, sea: { c: col(colr), root, zone, wait: 0.12 } });
    const spot = (x: number, y: number, size: number, cl: string, shape: Parameters<Kit['c']['add']>[2]['shape'], o: { rot?: number; thin?: number; wait?: number } = {}) => { if (Math.abs(x) > X - size * 0.6 || y > H - size * 0.6 || y < 0.12) return; c.add(on(x, y, 0.06), size, { c: col(cl), shape, zone, sway: 0, rot: o.rot ?? r() * TAU, thin: o.thin ?? r() * 0.3, normal: P(0, 0.3, 1), wait: (o.wait ?? 0.2) + y * 0.06, kind: 'matte' }); };
    if (i === 0) { // a cherry branch over young hills, one green bird
      hill(0.55, 0.30, '#7fb58c', '#a9cf9a', 0.02, 0.16); hill(0.22, 0.46, '#4f9d7e', '#86bd8c', 0.026, 0.10);
      branch([[X, 1.75], [0.35, 1.92], [-0.05, 1.70], [-0.42, 1.78]], 0.07, '#5a3a35'); branch([[0.36, 1.92], [0.18, 2.32], [-0.18, 2.46]], 0.045, '#5a3a35'); branch([[0.02, 1.72], [-0.12, 1.34], [-0.34, 1.16]], 0.035, '#5a3a35');
      for (let q = 0; q < 74; q++) { const t = r(), L = r.int(0, 2), b = [[lerp(X, -0.46, t), 1.76 + 0.14 * Math.sin(t * 3)], [lerp(0.36, -0.22, t), lerp(1.95, 2.48, t)], [lerp(0.0, -0.36, t), lerp(1.7, 1.12, t)]][L]; spot(b[0] + r.bell() * 0.16, b[1] + r.bell() * 0.13, r.range(0.06, 0.10), r.pick(['#f3a9bb', '#f7c6d0', '#fbe0e4', '#ec8fa6']), 'blossom'); }
      for (let q = 0; q < 12; q++) spot(r.range(-0.6, 0.6), r.range(0.4, 1.5), 0.035, '#f7c6d0', 'oval');
      spot(-0.28, 1.90, 0.11, '#7f9a3e', 'oval', { rot: 0.9, thin: 0.1 }); spot(-0.36, 2.0, 0.06, '#7f9a3e', 'dab', { thin: 0 });
    } else if (i === 1) { // irises in blue water
      hill(0.62, 0.50, '#3f86b8', '#8fc6d8', 0.02, 0.05); hill(0.34, 0.42, '#2b6aa6', '#5fa3cc', 0.026, 0.04);
      for (let q = 0; q < 26; q++) { const x = r.range(-0.6, 0.6), l = r.range(0.7, 1.25); spot(x, 0.35 + l * 0.42, l * 0.52, r.pick(['#2f7d5a', '#4a9468', '#3b8d63']), 'blade', { rot: r.range(-0.22, 0.22), thin: 0 }); }
      for (const [x, y] of [[-0.42, 1.42], [-0.12, 1.78], [0.18, 1.30], [0.44, 1.62], [0.05, 1.05]] as const) { spot(x, y + 0.08, 0.13, '#5a63c4', 'oval', { rot: 0, thin: 0.1 }); for (const a of [-1.9, 1.9, -2.6, 2.6]) spot(x + Math.sin(a) * 0.09, y + Math.cos(a) * 0.05, 0.12, r.pick(['#3f4bb0', '#6f78d0']), 'oval', { rot: a, thin: 0.2 }); spot(x, y - 0.02, 0.035, '#f4cf4a', 'dab'); }
      spot(-0.34, 2.38, 0.17, '#fdfaf0', 'dab', { thin: 0 }); // the other upper corner is for the sign
    } else if (i === 2) { // a red maple branch before the full moon, pampas
      c.add(on(0.18, 2.05, 0.035), 0.42, { c: col('#fff8e2'), shape: 'needles' as never, zone, sway: 0, thin: 0, rot: 0, normal: P(0, 0, 1), wait: 0.1, kind: 'matte' });
      hill(0.30, 0.52, '#b5743a', '#dca155', 0.02, 0.08);
      for (let q = 0; q < 9; q++) { const x = r.range(-0.62, -0.05), l = r.range(0.6, 1.0); branch([[x, 0.35], [x + 0.05, 0.35 + l * 0.6], [x + 0.20, 0.35 + l]], 0.02, '#8a7a3e'); for (let e = 0; e < 4; e++) spot(x + 0.20 + e * 0.035, 0.33 + l - e * 0.05, 0.075, '#fbeecb', 'slip', { rot: 1.4 + e * 0.2 }); }
      branch([[-X, 2.42], [-0.30, 2.20], [0.10, 2.26], [0.46, 2.02]], 0.06, '#4c3a39'); branch([[-0.26, 2.20], [-0.10, 1.90], [0.10, 1.74]], 0.035, '#4c3a39');
      for (let q = 0; q < 58; q++) { const t = r(), b = r.chance(0.65) ? [lerp(-X, 0.5, t), 2.36 - 0.28 * t] : [lerp(-0.28, 0.14, t), lerp(2.16, 1.70, t)]; spot(b[0] + r.bell() * 0.18, b[1] + r.bell() * 0.16 - 0.05, r.range(0.07, 0.115), r.pick(['#c8341f', '#dc5228', '#e98a31', '#a92c1c']), 'maple'); }
    } else { // pine and berries under snow
      hill(0.75, 0.40, '#c9d7ea', '#f4f8fd', 0.02, 0.10); hill(0.30, 0.55, '#e4ecf6', '#ffffff', 0.026, 0.06);
      branch([[-X, 1.30], [-0.25, 1.46], [0.12, 1.36], [0.50, 1.52]], 0.075, '#3a2d33'); branch([[-0.2, 1.45], [0.02, 1.86], [0.34, 2.02]], 0.05, '#3a2d33');
      for (const [x, y, q] of [[-0.45, 1.50, 0.22], [-0.05, 1.52, 0.24], [0.36, 1.60, 0.22], [0.10, 2.02, 0.20], [0.40, 2.12, 0.16]] as const) { for (let e = 0; e < 9; e++) spot(x + r.range(-1, 1) * q, y - 0.05 + r.range(-0.05, 0.03), 0.11, r.pick(['#1f5145', '#2c6652']), 'oval', { rot: r.range(-1, 1), thin: 0.4 }); for (let e = 0; e < 5; e++) spot(x + (e / 4 - 0.5) * q * 1.7, y + 0.05 + 0.03 * Math.sin(e * 2), 0.105, '#fbfdff', 'dab', { thin: 0 }); }
      for (let q = 0; q < 6; q++) spot(-0.35 + (q % 3) * 0.07, 1.30 - Math.floor(q / 3) * 0.07, 0.035, '#d3141a', 'dab');
      for (let q = 0; q < 34; q++) spot(r.range(-0.62, 0.62), r.range(0.8, 2.7), r.range(0.015, 0.035), '#fbfdff', 'dab');
    }
  }
}
const mixHex = (a: string, b: string, t: number): string => { const m = parseInt(a.slice(1), 16), n = parseInt(b.slice(1), 16); return '#' + [16, 8, 0].map((e) => Math.round(lerp((m >> e) & 255, (n >> e) & 255, t)).toString(16).padStart(2, '0')).join(''); };

// ---------------------------------------------------------------- wood, bamboo, water

export const BOX = { w: 1.75, h: 0.62, d: 0.72, yaw: 0.10 } as const, BOARD = { w: 1.92, h: 0.90, yaw: 0.08 } as const;
/** The lid of the seed box, hinged at the back: built around its hinge. */
export function boxLid(g: SGeo): void {
  g.group(() => { g.box(BOX.w + 0.14, 0.07, BOX.d + 0.14, { kind: 'wood', color: '#a87446', bevel: 0.02 }).move(0, 0, BOX.d / 2 + 0.02); for (const x of [-1, 1]) g.box(0.10, 0.05, BOX.d + 0.10, { kind: 'wood', color: '#8a5a3c' }).move(x * (BOX.w / 2 - 0.2), 0.06, BOX.d / 2 + 0.02); g.box(0.62, 0.03, 0.56, { kind: 'paper', color: '#fbf8ef' }).move(0, 0.065, BOX.d / 2 + 0.02); }); g.sea(g.all(), { zone: 'place' });
}

/** Flat places for writing. */
export interface Faces { writer: Face; plate: Face; box: Face; lid: Face; board: Face; old: Face; tag: Face; pole: Face }
export function fittings(k: Kit): Faces {
  const { g, c, s } = k, r = rng(23), BAM = '#b9b06a';
  // the fall from the ledge, and in winter what is left of it
  const [fx, , fz] = AT.falls, fall = g.sheet(8, 12, (u, v) => { const t = 1 - v, x = (u - 0.5) * (1.05 + 0.35 * t), y = lerp(LEDGE + 0.02, WATER - 0.03, Math.pow(t, 0.9)); return P(fx + x + 0.05 * Math.sin(t * 9 + u * 5), y, fz + 0.05 + 0.55 * Math.pow(t, 0.55) - 0.35 * Math.pow(2 * u - 1, 2)); }, { kind: 'waterfall', color: '#f2f7f5', line: 'thin' });
  g.sea(fall, { c: ['#f2f7f5', '#f2f7f5', '#f2f7f5', null], bare: true, zone: 'N', root: P(fx, LEDGE, fz) });
  for (let i = 0; i < 13; i++) { const x = (i / 12 - 0.5) * 1.3 + r.bell() * 0.05, l = r.range(0.9, 2.45) * (1 - Math.abs(i - 6) * 0.04), p = g.cyl(0.015, r.range(0.07, 0.13), l, { sides: 6, rings: 3, kind: 'matte', color: '#d4e6f1' }).noise(0.03, 4, i).move(fx + x, LEDGE + 0.05 - l, fz + 0.28 + 0.16 * Math.cos(i * 2.1) - 0.3 * Math.pow(x / 0.65, 2)); g.sea(p, { c: [null, null, null, ['#a9c9df', '#eef6fb']], zone: 'N', root: P(fx + x, LEDGE + 0.05, fz + 0.2), wait: 0.1 + r() * 0.25 }); }
  for (let i = 0; i < 20; i++) c.add(P(fx + r.bell() * 1.0, WATER + 0.03 + r() * 0.06, fz + 0.75 + r.bell() * 0.4), r.range(0.10, 0.2), { c: ['#ffffff', '#f4fbfd', '#fbf4ea', null], bare: '#ffffff', shape: 'dab', flat: 0.7, normal: P(0, 1, 0.2), rot: r() * TAU, sway: 0, zone: 'S', kind: 'matte' });
  const brook = curve([P(-5.3, LEDGE - 0.10, -8.9), P(-4.9, LEDGE - 0.10, -7.6), P(-4.5, LEDGE - 0.10, -6.3), P(-4.3, LEDGE - 0.08, -4.95)], 14);
  g.sea(g.ribbon(brook, 0.92, { kind: 'water', color: '#6fb0c8', double: false, line: 'thin' }), { c: ['#8cc4cf', '#4f9fb8', '#6f93ad', null], bare: true, zone: 'N' });
  g.sea(g.ribbon(brook, 0.96, { kind: 'matte', color: '#d4e6f1', double: false, line: 'thin' }), { c: [null, null, null, '#cfe2ee'], size: [0, 0, 0, 1], zone: 'N' });

  // trellis on the mesa, dry stems of bindweed on it
  const [vx, vy, vz] = AT.vines, tr = g.group(() => { for (let i = 0; i < 4; i++) g.rod(P(vx - 0.72 + i * 0.48, vy - 0.1, vz + 0.42), P(vx - 0.68 + i * 0.45, vy + 2.95, vz + 0.18), 0.038, { sides: 6, kind: 'wood', color: BAM }); for (let i = 0; i < 6; i++) g.rod(P(vx - 0.92, vy + 0.35 + i * 0.48, vz + 0.42 - i * 0.04), P(vx + 0.92, vy + 0.38 + i * 0.48, vz + 0.42 - i * 0.04), 0.030, { sides: 6, kind: 'wood', color: '#a39a58' }); }); g.sea(tr, { zone: 'N' });
  const up = (x: number, k2: number): V3[] => [0, 0.2, 0.42, 0.63, 0.84, 1].map((t, i) => P(vx + x + 0.24 * Math.sin(i * 1.9 + k2), vy + 0.05 + t * 2.95, vz + 0.50 - t * 0.24));
  climber(k, rng(31), [up(-0.62, 0), up(-0.18, 1.4), up(0.26, 3), up(0.62, 4.4)], 'N', [0.34, 1, 0.5, 0], vy, 2.95, 0.13);
  // three poles by the bed with the same plant
  const [px, , pz] = AT.poles, py = land(px, pz), top = P(px, py + 2.35, pz), feet = [P(px - 0.55, py, pz + 0.25), P(px + 0.55, py, pz + 0.3), P(px + 0.05, py, pz - 0.5)];
  g.sea(g.group(() => { for (const f of feet) g.rod(P(f[0], f[1] - 0.1, f[2]), P(top[0] + (top[0] - f[0]) * 0.12, top[1] + 0.2, top[2] + (top[2] - f[2]) * 0.12), 0.036, { sides: 6, kind: 'wood', color: BAM }); g.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 9) * TAU; return P(top[0] + Math.cos(a) * 0.09, top[1] - 0.05, top[2] + Math.sin(a) * 0.09); }), 0.025, { closed: true, sides: 5, kind: 'straw', color: '#e6c06c' }); }), { zone: 'E' });
  climber(k, rng(37), [0, 1].map((i) => { const f = feet[i]; return [0, 0.25, 0.5, 0.75, 1].map((t, q): V3 => P(lerp(f[0], top[0], t) + 0.08 * Math.sin(q * 2.4 + i * 2), lerp(f[1], top[1], t), lerp(f[2], top[2], t) + 0.08)); }), 'E', [0.26, 1, 0.8, 0], py, 2.35, 0.115);

  // seed box, board, old stone, the stone that writes, the small one that says 石が ある
  const wood = (x: number, z: number, fn: () => void, yaw = 0, y = land(x, z)): V3 => { const p = g.group(fn).rotY(yaw).move(x, y, z); g.sea(p, {}); return P(x, y, z); };
  const face = (o: V3, yaw: number, x: number, y: number, z: number, w: number, h: number): Face => ({ at: P(o[0] + x * Math.cos(yaw) + z * Math.sin(yaw), o[1] + y, o[2] + z * Math.cos(yaw) - x * Math.sin(yaw)), normal: P(Math.sin(yaw), 0, Math.cos(yaw)), up: P(0, 1, 0), w, h });
  // the seed box: writing on its front, the season on its slanting lid (the lid is a prop, a4s1.play.ts opens it)
  const bo = wood(AT.box[0], AT.box[2], () => { g.box(BOX.w, BOX.h, BOX.d, { kind: 'wood', color: '#b98455', bevel: 0.03 }); for (const x of [-1, 1]) g.box(0.13, BOX.h + 0.05, BOX.d + 0.06, { kind: 'wood', color: '#8a5a3c', bevel: 0.015 }).move(x * (BOX.w / 2 - 0.05), -0.02, 0); g.box(BOX.w - 0.30, BOX.h - 0.12, 0.03, { kind: 'matte', color: INK.slate }).move(0, 0.06, BOX.d / 2 + 0.012); g.box(BOX.w - 0.2, 0.03, BOX.d - 0.1, { kind: 'matte', color: '#2a2326' }).move(0, BOX.h - 0.05, 0); }, BOX.yaw);
  // the board that knows what becomes of a seed
  const bd = wood(AT.board[0], AT.board[2], () => { for (const x of [-0.66, 0.66]) g.box(0.11, 2.95, 0.11, { kind: 'wood', color: '#7c5236', bevel: 0.015 }).move(x, -1.22, 0); g.box(BOARD.w, BOARD.h, 0.07, { kind: 'matte', color: INK.slate, bevel: 0.015 }).move(0, 0.62, 0.07); g.plate([[-1.12, 0], [1.12, 0], [0.90, 0.20], [-0.90, 0.20]], 0.34, { kind: 'wood', color: '#8a5a3c' }).move(0, 1.56, 0.02); }, BOARD.yaw, 0); // it stands in the corner of the pond, clear of the fruit
  const [ox, , oz] = AT.old, old = place(signStone(g, { height: 1.42, width: 1.16, depth: 0.34, lean: 0, shape: 'slab', seed: 4 }), P(ox, land(ox, oz) - 0.04, oz), 0.05); g.sea(old.part, {});
  const [wx, , wz] = AT.writer, wr = place(stele(g, { width: 4.9, height: 1.12 }), P(wx, land(wx, wz) - 0.18, wz), -0.07); g.sea(wr.part, {});
  const [qx, , qz] = AT.plate, ps = place(signStone(g, { height: 0.98, width: 2.9, depth: 0.40, lean: 0, shape: 'round' }), P(qx, land(qx, qz) - 0.05, qz), 0.06); g.sea(ps.part, {});
  // the pond's tag on a stake
  const [tx, , tz] = AT.tag, ty = land(tx, tz); g.sea(g.group(() => { g.rod(P(tx, ty - 0.2, tz), P(tx + 0.03, ty + 1.42, tz), 0.040, { sides: 6, kind: 'wood', color: '#7c5236' }); g.box(0.76, 0.82, 0.04, { kind: 'paper', color: '#fbf8ef', bevel: 0.008, line: 'bold' }).move(tx + 0.03, ty + 0.58, tz + 0.06); }), { zone: 'S' });
  // behind the screen: broad steps that go up into the light
  for (let i = 0; i < 6; i++) { const p = g.box(2.5 - i * 0.16, 0.30, 0.62, { kind: 'stone', color: i % 2 ? '#e2d3ae' : '#d6c49c', bevel: 0.03 }).move(AT.screen[0] + 0.05 * Math.sin(i * 2), TOP - 0.24 + i * 0.24, AT.screen[2] - 2.2 - i * 0.56); g.sea(p, { zone: 'N' }); }
  // a little plate where the poles meet, at the highest point of the garden's edge
  const ply = land(AT.poles[0], AT.poles[2]) + 2.86; g.sea(g.group(() => { g.box(0.56, 0.60, 0.045, { kind: 'matte', color: '#5b3b2c' }).move(AT.poles[0], ply - 0.30, AT.poles[2] + 0.10); g.box(0.48, 0.52, 0.02, { kind: 'paper', color: '#fbf3de' }).move(AT.poles[0], ply - 0.26, AT.poles[2] + 0.125); }), { zone: 'E' });
  void s; void circle;
  return { pole: face(P(AT.poles[0], ply, AT.poles[2]), 0, 0, 0, 0.17, 0.48, 0.52), writer: wr.faces.front, plate: ps.faces.front, box: face(bo, BOX.yaw, 0, 0.06 + (BOX.h - 0.12) / 2, BOX.d / 2 + 0.045, BOX.w - 0.34, BOX.h - 0.16), lid: face(bo, BOX.yaw, 0, BOX.h, 0, BOX.w, BOX.d), board: face(bd, BOARD.yaw, 0, 0.62 + BOARD.h / 2, 0.13, BOARD.w - 0.16, BOARD.h - 0.14), old: old.faces.front, tag: face(P(tx + 0.03, ty, tz), 0, 0, 0.99, 0.10, 0.70, 0.76) };
}

/** Under the brow of the ledge, in winter. */
export function icicles(g: SGeo): void {
  const r = rng(29);
  for (let i = 0; i < 34; i++) { const x = r.range(-7.8, 12), z = lerp(-4.9, -4.35, clamp((x - 2) / 7, 0, 1)) + 0.12 + (x > 10 ? (x - 10) * 0.25 : 0), l = r.range(0.18, 0.55); g.sea(g.cone(r.range(0.03, 0.055), l, { sides: 5, kind: 'matte', color: '#d4e6f1' }).rotX(Math.PI).move(x, LEDGE - 0.02, z), { c: [null, null, null, '#dcebf5'], root: P(x, LEDGE, z), zone: 'N', wait: r() * 0.3 }); }
}

// ---------------------------------------------------------------- what grows in the bed

/** Where the giant fruit hangs, touching the slope. */
export const FRUIT: V3 = [6.65, 0, 0.30];
/** Four plants in one place (zone 'bed'): sprout, young tree, tree with its fruit, bare tree. Nothing while the bed is empty (state 4). */
export function bed(k: Kit, r: Rng): void {
  const { g, s, c, n } = k, [bx, , bz] = AT.bed, y = land(bx, bz) + 0.05, root = P(bx, y, bz), zone: Zone = 'bed', BR = '#6e5145';
  const grow = (i: number, fn: () => void, wait = 0) => { const a = s.nv, keep = s.brush; s.brush = { c: [0, 1, 2, 3].map((q) => (q === i ? '#4a3a36' : null)) as unknown as S4<Col | null>, root, zone, wait }; const p = g.group(fn); s.brush = keep; void a; g.sea(p, { c: one(i, BR), root, zone, wait, bare: false }); };
  // spring: two seed leaves (the third is a leaf she can take)
  grow(0, () => { g.tube(curve([P(bx, y - 0.05, bz), P(bx + 0.03, y + 0.2, bz), P(bx - 0.02, y + 0.44, bz + 0.02)], 6), (t) => 0.035 - 0.015 * t, { sides: 6, kind: 'matte', color: '#8fbf58' }); });
  g.sea(g.group(() => { for (const sd of [-1, 1]) g.sheet(5, 6, (u, v) => { const w = 0.115 * Math.sin(Math.PI * Math.pow(v, 0.8)) + 0.004, q = (u - 0.5) * 2; return P(bx + sd * (0.03 + v * 0.36), y + 0.42 + 0.16 * Math.sin(v * 2.2) - 0.03 * q * q, bz + 0.03 + q * w); }, { double: true, kind: 'matte', color: '#9ccc60' }); }), { c: one(0, ['#7fb552', '#b6dc7c'] as const), root: P(bx, y + 0.4, bz), zone, wait: 0.12, bare: false });
  // summer: a young tree, all green
  const T: V3[] = [P(bx, y - 0.1, bz), P(bx + 0.06, y + 0.9, bz), P(bx - 0.05, y + 1.9, bz), P(bx + 0.02, y + 2.9, bz)];
  grow(1, () => { const L = limb(n, T, 0.10, 0.04, { sides: 7, color: BR, seg: 10, flare: 0.5, ink: 0.8 }); for (const [f, x, q] of [[0.5, -0.75, 1.75], [0.55, 0.8, 1.9], [0.72, -0.55, 2.5], [0.76, 0.55, 2.6]] as const) limb(n, [L[Math.round(f * (L.length - 1))], P(bx + x * 0.6, y + q - 0.12, bz + 0.05), P(bx + x, y + q, bz + 0.05)], 0.04, 0.014, { sides: 5, color: BR, seg: 5, ink: 0.5 }); });
  const id1 = g.newId(), id2 = g.newId();
  for (const [x, q, z, a] of [[-0.8, 1.85, 0.05, 0.46], [0.85, 2.0, 0.05, 0.48], [-0.5, 2.55, -0.05, 0.50], [0.52, 2.68, 0.05, 0.50], [0.0, 2.2, 0.35, 0.50], [0.02, 3.15, 0, 0.44]] as const) clump(k, r, P(bx + x, y + q, bz + z), a * 1.12, a * 0.72, a * 0.9, { cols: one(1, ['#2c7a52', '#3f8f5e', '#62a769', '#93c882']) as never, shape: 'oval', size: 0.095, count: 44, id: id1, zone, heart: one(1, '#246a49') as never, sway: 0.35, wait: 0.05 + q * 0.07 });
  // autumn: bent to the ground by one persimmon
  const F = P(FRUIT[0], land(FRUIT[0], FRUIT[2]) + 1.6, FRUIT[2]);
  grow(2, () => {
    const L = limb(n, [P(bx, y - 0.1, bz), P(bx + 0.18, y + 0.9, bz), P(bx + 0.05, y + 1.9, bz + 0.05), P(bx - 0.45, y + 2.55, bz + 0.2)], 0.15, 0.09, { sides: 8, color: BR, seg: 12, flare: 0.6, ink: 0.9 }), e = L[L.length - 1];
    limb(n, [e, P(bx - 1.1, y + 2.62, bz + 0.6), P(bx - 1.7, y + 2.15, bz + 1.05), P(F[0] + 0.02, F[1] + 0.16, F[2]), P(F[0], F[1] - 0.03, F[2])], 0.085, 0.035, { sides: 6, color: BR, seg: 12, ink: 0.8 });
    limb(n, [L[8], P(bx + 0.7, y + 2.35, bz), P(bx + 1.15, y + 2.75, bz + 0.05)], 0.055, 0.016, { sides: 5, color: BR, seg: 6, ink: 0.6 }); limb(n, [L[10], P(bx - 0.1, y + 3.0, bz - 0.05), P(bx + 0.2, y + 3.35, bz)], 0.05, 0.016, { sides: 5, color: BR, seg: 6, ink: 0.6 });
  });
  for (const [x, q, z, a] of [[1.1, 2.85, 0.05, 0.50], [0.25, 3.35, 0, 0.54], [-0.45, 2.95, 0.15, 0.52], [0.6, 2.35, 0.25, 0.42], [-1.15, 2.80, 0.55, 0.40]] as const) clump(k, r, P(bx + x, y + q, bz + z), a * 1.15, a * 0.66, a * 0.9, { cols: one(2, ['#a5321f', '#c4432a', '#dc6a2e', '#ee9a41']) as never, shape: 'oval', size: 0.105, count: 36, id: id2, zone, heart: one(2, '#8f3524') as never, sway: 0.45, loose: 0.3, wait: 0.05 + q * 0.06 });
  // winter: bare, a cap of snow, one last small fruit for the birds
  grow(3, () => {
    const L = limb(n, [P(bx, y - 0.1, bz), P(bx + 0.14, y + 1.0, bz), P(bx - 0.02, y + 2.0, bz), P(bx + 0.1, y + 2.9, bz)], 0.14, 0.05, { sides: 8, color: BR, seg: 12, flare: 0.6, ink: 0.9 });
    for (const [f, x, q] of [[0.45, -1.0, 2.0], [0.52, 1.05, 2.15], [0.66, -0.8, 2.75], [0.72, 0.75, 2.95], [0.85, -0.2, 3.35]] as const) limb(n, [L[Math.round(f * (L.length - 1))], P(bx + x * 0.55, y + q - 0.35, bz), P(bx + x, y + q, bz + 0.05)], 0.05, 0.014, { sides: 5, color: BR, seg: 6, ink: 0.7 });
  });
  g.sea(g.sphere(0.085, { seg: 10, kind: 'matte', color: '#e8762c' }).scale(1, 0.85, 1).move(bx + 1.02, y + 1.98, bz + 0.07), { c: one(3, '#e8762c'), zone, root: P(bx + 1.02, y + 2.1, bz + 0.07), wait: 0.4, bare: false });
}
/** The fruit itself: as big as a cart. Built around its middle. */
export function persimmon(g: SGeo): void {
  g.group(() => {
    g.sphere(0.8, { seg: 28, kind: 'matte', color: '#ea7a2c', word: 63, line: 'bold' }).warp((p) => { const a = Math.atan2(p[2], p[0]), e = 1 + 0.045 * Math.cos(a * 4) * (1 - Math.pow(p[1] / 0.8, 2)); p[0] *= e; p[2] *= e; p[1] *= 0.86; if (p[1] > 0.52) p[1] = 0.52 + (p[1] - 0.52) * 0.3; }).gradient('#d9581f', '#f7a548', 'y', 0.05, 0.95).shade(0.55, 1);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; g.sheet(4, 5, (u, v) => { const q = (u - 0.5) * 2, w = 0.20 * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.15)), R = 0.05 + v * 0.42; return P(Math.cos(a) * R - Math.sin(a) * q * w, 0.60 + 0.06 * Math.sin(v * 3.1) - 0.02 * q * q, Math.sin(a) * R + Math.cos(a) * q * w); }, { double: true, kind: 'matte', color: '#7d8f4a', word: 63 }); }
    g.cyl(0.05, 0.065, 0.16, { sides: 7, kind: 'wood', color: '#6e5145', word: 63 }).move(0, 0.60, 0);
  });
}
