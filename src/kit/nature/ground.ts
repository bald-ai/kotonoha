/** What lies on the ground: rocks, moss, grass, reeds, pampas, terraces. */
import { clamp, curve, inPoly, lerp, noise3, TAU, type Rng, type V2, type V3 } from '../geo';
import type { NatureBase } from './nature';
import { PAL } from './pal';

type N = NatureBase;
const P = (x: number, y: number, z: number): V3 => [x, y, z];

export interface RockOpts { /** radius in metres */ r?: number; /** 'boulder' (default), 'slab' flat to step on, 'stand' upright, 'crag' split and steep */ form?: 'boulder' | 'slab' | 'stand' | 'crag'; /** 0..1 */ moss?: number; color?: string }
/** 石. A lump cut by a few flat planes, moss on its back, dry brush down its shaded side. */
export function rock(n: N, r: Rng, o: RockOpts = {}): void {
  const R = o.r ?? 0.6, form = o.form ?? 'boulder', S: V3 = form === 'slab' ? [1.35, 0.34, 1.0] : form === 'stand' ? [0.62, 1.45, 0.5] : form === 'crag' ? [0.95, 1.2, 0.75] : [1.12, 0.78, 0.92], moss = o.moss ?? 0.5, col = o.color ?? r.pick(PAL.rock), s = r() * 50;
  const cuts: [V3, number][] = []; for (let i = 0; i < (form === 'crag' ? 9 : 7); i++) { const a = (i / 7) * TAU + r() * 0.7, y = r.range(-0.15, 0.75), k = Math.sqrt(1 - y * y); cuts.push([P(Math.cos(a) * k, y, Math.sin(a) * k), r.range(0.66, 0.90)]); }
  if (form === 'slab') cuts.push([P(0.04, 1, 0.03), 0.62]);
  const shape = (p: [number, number, number]) => {
    const k = 1 + 0.16 * noise3(p[0] * 1.7 + s, p[1] * 1.7, p[2] * 1.7, 3); p[0] *= k; p[1] *= k; p[2] *= k;
    for (const [c, d] of cuts) { const e = p[0] * c[0] + p[1] * c[1] + p[2] * c[2] - d; if (e > 0) { p[0] -= c[0] * e * 0.92; p[1] -= c[1] * e * 0.92; p[2] -= c[2] * e * 0.92; } }
  };
  const part = n.g.ico(1, R > 0.95 ? 3 : 2, { color: col, kind: 'stone' }).warp(shape).smooth(24).scale(R * S[0], R * S[1], R * S[2]).move(0, R * S[1] * 0.62, 0);
  const top = R * S[1] * 1.45, m = PAL.moss;
  if (moss > 0 && n.season !== 'winter') part.tint((x, y, z) => { const k = y / top + noise3(x * 2.2 / R, y * 2, z * 2.2 / R, 9) * 0.28; return k > 1.05 - moss * 0.55 ? m[k > 1.2 - moss * 0.5 ? 2 : 0] : undefined; });
  part.shade(0.45, 1);
  // hemp-fibre strokes: from near the top down the faces that turn away from the light
  const k = Math.round((form === 'slab' ? 5 : 11) * clamp(R * 1.6, 0.5, 1.6));
  for (let i = 0; i < k; i++) { const a = r.range(-0.55, 1.35), y0 = r.range(0.55, 1.18), l = r.range(0.25, 0.6), at = (t: number): V3 => { const y = y0 - l * t, w = Math.sqrt(Math.max(0.05, 1 - Math.pow(clamp(y * 0.9 - 0.25, -0.9, 0.95), 2))), q: [number, number, number] = [Math.sin(a + t * 0.16) * w, (y - 0.62) , Math.cos(a + t * 0.16) * w]; shape(q); return P(q[0] * R * S[0] * 1.015, q[1] * R * S[1] + R * S[1] * 0.62, q[2] * R * S[2] * 1.02 + 0.012); }; n.ink.line([0, 0.25, 0.5, 0.75, 1].map(at), R * r.range(0.035, 0.085), { dark: r.range(0.35, 0.7), dry: 0.6, taper0: 0.15, taper1: 0.7, word: n.word }); }
}

export interface TuftOpts { h?: number; blades?: number; spread?: number; lean?: number; dark?: number; colors?: readonly string[] }
/** A handful of blades. */
export function tuft(n: N, r: Rng, at: V3, o: TuftOpts = {}): void {
  const h = o.h ?? 0.4, m = o.blades ?? 6, C = o.colors ?? PAL.grass[n.season], sp = o.spread ?? h * 0.5;
  for (let i = 0; i < m; i++) { const a = r.range(-0.8, 0.8) + (o.lean ?? 0.25), l = h * r.range(0.5, 1.2), x = at[0] + r.bell() * sp * 0.5, z = at[2] + r.bell() * sp * 0.35; n.ink.line([P(x, at[1] - 0.03, z), P(x + a * l * 0.12, at[1] + l * 0.45, z), P(x + a * l * 0.38, at[1] + l * 0.82, z + 0.02), P(x + a * l * 0.80, at[1] + l * 0.96, z + 0.03)], h * 0.085, { dark: (o.dark ?? 0.62) * r.range(0.65, 1.1), taper0: 0.1, taper1: 0.9, sway: 0.35 * Math.min(1, h * 1.4), color: r.pick(C), tint: 0.75, word: n.word }); }
}
export interface PampasOpts { h?: number; stems?: number }
/** 薄. Pampas grass: the wind made visible. */
export function pampas(n: N, r: Rng, o: PampasOpts = {}): void {
  const h = o.h ?? 1.7, m = o.stems ?? 8, dry = n.season === 'autumn' || n.season === 'winter', green = n.season === 'spring' ? '#a9b06a' : dry ? '#a08c4a' : '#7f9a52';
  for (let i = 0; i < m; i++) {
    const a = r.range(0.15, 0.95), l = h * r.range(0.72, 1.12), x = r.bell() * h * 0.22, z = r.bell() * h * 0.14, tip = P(x + a * l * 0.40, l, z), sw = 0.5;
    n.ink.line(curve([P(x, -0.04, z), P(x + a * l * 0.09, l * 0.55, z), tip], 8), 0.030 * h, { dark: 0.7, taper0: 0.05, taper1: 0.35, sway: sw, color: green, tint: 0.8, word: n.word });
    if (n.season === 'spring') continue;
    // the head: pale feathers one over the other, with a few dark hairs so that it reads on bare paper too
    for (let k = 0; k < 7; k++) { const t = k / 6, q = l * (0.17 - 0.06 * t), v = -(0.55 + 0.75 * t) * (0.6 + a) + r.bell() * 0.18, bx = tip[0] - a * l * 0.045 * (1 - t), by = tip[1] - l * 0.09 * (1 - t); n.leaf.add(P(bx - Math.sin(v) * q * 0.72, by + Math.cos(v) * q * 0.72, z + 0.012 * k), q, { shape: 'plume', color: r.chance(0.3) ? '#e6cd98' : PAL.plume, rot: v, thin: 0.25, shade: r.range(0.75, 1), normal: P(0.2, 0.8, 0.5), sway: sw + 0.12, word: n.word }); }
    for (let k = 0; k < 6; k++) { const t = k / 5, q = l * (0.20 - 0.07 * t) * r.range(0.8, 1.15), v = -(0.45 + 0.85 * t) * (0.6 + a), bx = tip[0] - a * l * 0.045 * (1 - t), by = tip[1] - l * 0.09 * (1 - t); n.ink.line([P(bx, by, z + 0.09), P(bx - Math.sin(v * 0.85) * q * 0.6, by + Math.cos(v * 0.85) * q * 0.6, z + 0.09), P(bx - Math.sin(v) * q * 1.15, by + Math.cos(v) * q * 1.1, z + 0.09)], 0.012 * h, { dark: 0.5, dry: 0.3, taper0: 0.1, taper1: 0.8, sway: sw + 0.12, color: '#a98a52', tint: 0.8, word: n.word }); }
  }
  for (let i = 0; i < m * 1.5; i++) { const s = r.sign(), l = h * r.range(0.35, 0.75), x = r.bell() * h * 0.25, z = r.bell() * h * 0.16; n.ink.line([P(x, -0.04, z), P(x + s * l * 0.22, l * 0.72, z), P(x + s * l * 0.55, l * 0.92, z + 0.02), P(x + s * l * 0.98, l * 0.62, z + 0.03)], 0.034 * h, { dark: 0.55, taper0: 0.1, taper1: 0.9, sway: 0.35, color: green, tint: 0.8, word: n.word }); }
}
/** Scatter tufts over an area; denser where `where` returns more (0..1). */
export function meadow(n: N, r: Rng, poly: readonly V2[], count: number, o: TuftOpts & { where?: (x: number, z: number) => number } = {}): void {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let i = 0, t = 0; i < count && t < count * 20; t++) { const x = r.range(x0, x1), z = r.range(z0, z1); let c = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const p = poly[a], q = poly[b]; if (p[1] > z !== q[1] > z && x < ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]) + p[0]) c = !c; } if (!c || (o.where && r() > o.where(x, z))) continue; i++; tuft(n, r, P(x, n.ground(x, z), z), { ...o, h: (o.h ?? 0.32) * r.range(0.6, 1.3) }); }
}

export interface ReedOpts { h?: number; count?: number; /** width of the clump */ w?: number; /** brown cat's tails */ heads?: boolean }
/** 葦. Reeds at the water's edge: upright, a few snapped. */
export function reeds(n: N, r: Rng, o: ReedOpts = {}): void {
  const h = o.h ?? 1.3, m = o.count ?? 16, w = o.w ?? 1.1, C = n.season === 'autumn' || n.season === 'winter' ? ['#b59a55', '#a08a4c', '#c9b06a'] : ['#7f9f56', '#93b068', '#6c8f50'];
  for (let i = 0; i < m; i++) { const x = r.bell() * w * 0.6, z = r.bell() * w * 0.3, l = h * r.range(0.55, 1.15), a = r.range(-0.12, 0.22), col = r.pick(C), snap = r.chance(0.16); if (snap) { const y = l * r.range(0.45, 0.7), s = r.sign(); n.ink.line([P(x, -0.05, z), P(x + a * y, y, z)], h * 0.030, { dark: 0.7, taper1: 0.1, sway: 0.15, color: col, tint: 0.8, word: n.word }); n.ink.line([P(x + a * y, y, z), P(x + a * y + s * l * 0.36, y - l * 0.16, z + 0.02)], h * 0.026, { dark: 0.6, taper0: 0.05, taper1: 0.6, sway: 0.25, color: col, tint: 0.8, word: n.word }); continue; }
    n.ink.line([P(x, -0.05, z), P(x + a * l * 0.4, l * 0.5, z), P(x + a * l, l, z)], h * 0.030, { dark: 0.7, taper0: 0.05, taper1: 0.45, sway: 0.4, color: col, tint: 0.8, word: n.word }); const s = r.sign(), y = l * r.range(0.25, 0.6); n.ink.line([P(x + a * y, y, z), P(x + a * y + s * l * 0.12, y + l * 0.30, z + 0.01), P(x + a * y + s * l * 0.34, y + l * 0.34, z + 0.02)], h * 0.036, { dark: 0.55, taper0: 0.15, taper1: 0.85, sway: 0.4, color: col, tint: 0.8, word: n.word });
    if (o.heads !== false && r.chance(0.35)) n.ink.line([P(x + a * l * 0.86, l * 0.86, z + 0.01), P(x + a * l * 1.02, l * 1.02, z + 0.01)], h * 0.075, { dark: 0.85, taper0: 0.25, taper1: 0.25, sway: 0.4, color: '#7a4a2c', tint: 0.8, word: n.word }); }
}

export interface RiceOpts { /** distance between hills, metres */ gap?: number; h?: number }
/** 稲. Rows of rice inside an outline, by season: seedlings in water, green, golden with bowed ears, stubble. Two triangles a hill. */
export function rice(n: N, r: Rng, poly: readonly V2[], y: number, o: RiceOpts = {}): void {
  const g = o.gap ?? 0.34, S = n.season, h = o.h ?? { spring: 0.13, summer: 0.27, autumn: 0.30, winter: 0.055 }[S], C = { spring: ['#8fc25c', '#a5cf6c'], summer: ['#5fa04e', '#74b05a', '#4f9048'], autumn: ['#e2b03e', '#eec257', '#d69c34'], winter: ['#c9b07c', '#b59c6c'] }[S];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let z = z0 + g * 0.5, k = 0; z < z1; z += g, k++) for (let x = x0 + (k % 2 ? 0.25 : 0.6) * g; x < x1; x += g * 0.9) {
    const px = x + r.bell() * g * 0.10, pz = z + r.bell() * g * 0.08; if (!inPoly(poly, px, pz) || !inPoly(poly, px, pz + g * 0.55) || !inPoly(poly, px + g * 0.5, pz) || !inPoly(poly, px - g * 0.5, pz)) continue;
    const q = h * r.range(0.85, 1.18); n.leaf.add(P(px, y + q * 0.94, pz), q, { shape: S === 'autumn' ? 'ears' : 'hill', color: r.pick(C), shade: r.range(0.62, 1), rot: r.bell() * 0.12, normal: P(0, 0.75, 0.6), sway: S === 'winter' ? 0 : 0.35, word: n.word });
  }
}
export interface TerraceOpts { levels?: number; w?: number; d?: number; /** height of one step */ step?: number; /** how far each level moves back, share of its depth */ back?: number; /** plant rice (default true) */ rice?: boolean; gap?: number }
export interface TerraceLevel { y: number; outline: V2[] }
/** 棚田. Paddies stacked up a slope like contour lines: dry stone fronts, a raised lip of earth, rice or still water inside. Returns each level's outline, for walking and for placing things. */
export function terraces(n: N, r: Rng, o: TerraceOpts = {}): TerraceLevel[] {
  const L = o.levels ?? 6, W = o.w ?? 16, D = o.d ?? 9, st = o.step ?? 0.55, S = n.season, out: TerraceLevel[] = [], ph = r() * 9, m = 56, field = PAL.paddy[S], bank = PAL.bank[S];
  for (let i = 0; i < L; i++) {
    const f = 1 - (i / L) * 0.72, y = (i + 1) * st, cz = -(1 - f) * D * (o.back ?? 0.62), cx = W * 0.05 * Math.sin(i * 1.4 + ph), pt = (a: number, k = 1): V2 => { const c = Math.cos(a), s = Math.sin(a), q = 1 + 0.10 * Math.sin(a * 3 + i * 0.7 + ph) + 0.055 * Math.sin(a * 5 - i * 1.1) + 0.03 * Math.sin(a * 9 + i * 2); return [cx + (Math.sign(c) * Math.pow(Math.abs(c), 0.8) * W * f * q * k) / 2, cz + (Math.sign(s) * Math.pow(Math.abs(s), 0.85) * D * f * q * k) / 2]; };
    const ring = Array.from({ length: m }, (_, k) => pt((k / m) * TAU)), id = n.g.newId();
    const rowY = [y - st - 0.25, y - st * 0.5, y - st * 0.16, y - 0.05, y]; // earth, dry stone, then grass hanging over the edge
    n.g.sheet(m, 4, (u, v) => { const j = Math.round(v * 4), [x, z] = pt(-u * TAU, 1.014 - 0.0035 * j); return P(x, rowY[j], z); }, { closedU: true, kind: 'stone', color: '#a89c84', id }).shade(0.45, 0.95).tint((x, yy, z) => (S !== 'winter' && yy > y - 0.06 - 0.10 * (1 + Math.sin(x * 3.1 + z * 2.3)) * st ? PAL.moss[1] : Math.sin(x * 5.3 + i) + Math.sin(z * 7.1) > 1.1 ? '#8d8471' : undefined));
    n.g.sheet(m, 3, (u, v) => { const [x, z] = pt(-u * TAU, 1 - v * 0.98); return P(x, y + 0.002 - (v > 0.05 && S === 'spring' ? 0.05 : 0), z); }, { closedU: true, kind: S === 'spring' ? 'water' : 'ground', sway: S === 'spring' ? 1 : 0, color: field, id: id + 1 });
    n.g.tube(Array.from({ length: m }, (_, k): V3 => { const [x, z] = pt((k / m) * TAU, 0.985); return P(x, y + 0.02, z); }), 0.085, { closed: true, sides: 5, color: bank, kind: 'foliage', id: id + 2 });
    for (let k = 0; k < 34; k++) { const [x, z] = pt(r.range(0.03, 0.97) * Math.PI, 1.02), t = y - st * r.range(0.08, 0.35); n.ink.line([P(x, t, z + 0.02), P(x + r.bell() * 0.06, t - st * r.range(0.2, 0.55), z + 0.03)], 0.045, { dark: r.range(0.3, 0.6), dry: 0.5, taper1: 0.8, word: n.word }); if (r.chance(0.5)) tuft(n, r, P(x, y + 0.04, z - 0.04), { h: 0.16, blades: 4, colors: [bank, PAL.moss[0]], dark: 0.5 }); }
    out.push({ y, outline: ring });
  }
  if (o.rice !== false) for (let i = 0; i < L; i++) { const a = out[i], up = out[i + 1], inner = a.outline.map(([x, z]) => { const cx = a.outline.reduce((q, p) => q + p[0], 0) / m, cz = a.outline.reduce((q, p) => q + p[1], 0) / m; return [cx + (x - cx) * 0.965, cz + (z - cz) * 0.955] as V2; }), keep = n.leaf.n; rice(n, r, inner, a.y - (S === 'spring' ? 0.04 : 0), { ...(o.gap !== undefined ? { gap: o.gap } : {}) }); if (up) n.leaf.drop(keep, (x, z) => inPoly(up.outline, x, z - 0.12)); }
  return out;
}
