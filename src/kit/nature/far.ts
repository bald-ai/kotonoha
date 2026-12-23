/** The far landscape: the mountain that is already 山, ridges in the haze, bands of cloud. */
import { clamp, curve, fbm2, lerp, mix, noise2, smoothstep, TAU, type Rng, type V2, type V3 } from '../geo';
import type { RawShaderMaterial } from 'three';
import { worldMaterial } from '../../core/materials';
import type { NatureBase } from './nature';
import { PAL } from './pal';
import type { Water } from './water';

type N = NatureBase;
let haze: RawShaderMaterial | null = null;
/** World surface whose foot dissolves into bare paper: mountains and ridges (kind rock) stand in mist, never on an edge. uv.y = 0 at the foot. */
export const farMaterial = (): RawShaderMaterial => (haze ??= worldMaterial({ frag: 'if (kind == 16) { fog = max(fog, 1. - smoothstep(.02, .52, vUv.y + (nz.r - .5) * .30 + (nz.g - .5) * .10)); line *= smoothstep(.10, .42, vUv.y); }' }));
const P = (x: number, y: number, z: number): V3 => [x, y, z];

export interface YamaOpts { /** overall width and height in metres */ w?: number; h?: number; /** or say where the three summits are: [x, height] from left to right, in metres from the origin */ peaks?: readonly [V2, V2, V2]; /** 0 = no snow, 1 = half way down */ snow?: number; /** how far it bulges towards the viewer, share of the width */ depth?: number }
/**
 * 山. One tall peak between two lower ones, joined at the foot: the three uprights of the sign. A relief that faces +Z; put it far away
 * and turn it to the camera. Folded like paper, so that light and shade run down the ribs.
 */
export function yama(n: N, r: Rng, o: YamaOpts = {}): void {
  const pk = o.peaks, wide = pk ? (pk[2][0] - pk[0][0]) / 0.585 : 0, W = pk ? wide : (o.w ?? 40), H = pk ? pk[1][1] : (o.h ?? 21), dep = (o.depth ?? 0.30) * W, sn = o.snow ?? 0.5;
  const X = pk ? pk.map((q) => q[0] / W) : [-0.285, -0.004, 0.300], T = pk ? pk.map((q) => q[1] / H) : [0.60, 1, 0.655];
  const peaks: [number, number, number, number, number, number][] = [ // apex x, height, left foot, right foot, z, lean of the main rib
    [X[1], T[1], X[1] - 0.30, X[1] + 0.31, 0, 0.10], [X[0], T[0], X[0] - 0.215, X[0] + 0.23, 0.05, -0.16], [X[2], T[2], X[2] - 0.235, X[2] + 0.20, 0.045, 0.16],
  ];
  for (const [ax, ph, l, rt, zo, lean] of peaks) {
    const s = r() * 40, id = n.g.newId(), top = ph * H, rows = 15, cols = 22;
    // silhouette: steep at the top, sweeping out towards the foot, a little torn
    const edge = (t: number, side: number) => { const f = side < 0 ? l : rt, e = 0.34 * Math.pow(t, 0.72) + 0.66 * Math.pow(t, 1.35); return W * (lerp(ax, f, e) + side * 0.012 * noise2(t * 7 + s, side * 3 + s) * smoothstep(0, 0.12, t)); };
    const rib = (t: number) => W * (ax + (rt - l) * lean * 0.35 * t + 0.010 * Math.sin(t * 9 + s) * smoothstep(0, 0.2, t));
    const at = (u: number, t: number, lift = 0): V3 => { // u -1..1 across, t 0..1 down
      const m = rib(t), x = u < 0 ? lerp(m, edge(t, -1), -u) : lerp(m, edge(t, 1), u), y = top * (1 - t), a = Math.abs(u);
      const fold = Math.abs(((u * 3.1 + 0.35 * noise2(t * 2.2 + s, u * 2) + s) % 1 + 1) % 1 - 0.5) * 2; // side ribs
      return P(x, y, W * zo + dep * Math.pow(t, 0.8) * ph * (1 - Math.pow(a, 1.15)) + dep * 0.30 * t * ph * fold * (1 - a) * (u > 0 ? 1.2 : 0.7) + lift);
    };
    // two flanks: the right one is always the shaded one, whatever the hour. A printmaker decides that once.
    const deep = mix(PAL.mount[0], PAL.mount[1], r());
    for (const sd of [0, 1]) n.g.sheet(cols / 2, rows, (u, v) => at(sd ? u : u - 1, Math.max(0.001, Math.pow(1 - v, 1.15))), { kind: 'rock', id }).gradient(sd ? mix(PAL.mountFoot, PAL.mount[1], 0.35) : PAL.mountFoot, sd ? mix(deep, '#16294f', 0.45) : mix(PAL.mount[0], '#7fa3c4', 0.18), 'y', 0.02, 0.62).shade(sd ? 0.62 : 1, sd ? 0.40 : 0.85);
    // snow: tongues that run down the ribs, a torn lower edge
    if (sn > 0) {
      const low = (u: number) => clamp(sn * (0.34 + 0.36 * Math.pow(Math.abs(((u * 2.6 + s) % 1 + 1) % 1 * 2 - 1), 1.4) + 0.20 * noise2(u * 5 + s, 4) + 0.10 * noise2(u * 13 + s, 9)) * (ph < 0.8 ? 0.95 : 1), 0.05, 0.75), sid = n.g.newId();
      for (const sd of [0, 1]) n.g.sheet(24, 8, (u, v) => { const q = sd ? u : u - 1; return at(q, 0.001 + low(q) * (1 - v), W * 0.004); }, { kind: 'snow', id: sid, color: sd ? '#bccfe2' : PAL.snow, shade: sd ? 0.6 : 1 });
    }
    // brush: down every rib, longer and wetter on the side away from the light
    for (let i = 0; i < 26; i++) { const u = r.range(-0.86, 0.86), t0 = r.range(0.06, 0.55), len = r.range(0.12, 0.34), q = [0, 0.25, 0.5, 0.75, 1].map((k) => at(clamp(u * (1 + 0.10 * k) + 0.02 * Math.sin(k * 5 + s), -1, 1), Math.min(0.96, t0 + len * k), W * 0.008)); n.ink.line(q, W * r.range(0.0035, 0.0085), { dark: (u > 0 ? 0.62 : 0.36) * r.range(0.7, 1.1), dry: 0.6, taper0: 0.12, taper1: 0.75, word: n.word, color: '#1f3a66', tint: 0.5 }); }
    n.ink.line([0.02, 0.12, 0.25, 0.4, 0.58].map((t) => at(0, t, W * 0.009)), W * 0.007, { dark: 0.6, dry: 0.55, taper0: 0.03, taper1: 0.8, word: n.word, color: '#1f3a66', tint: 0.5 });
  }
}

export interface RidgeOpts { w?: number; h?: number; /** how far the mist hangs down below the foot, metres (default 1.2 h) */ skirt?: number; color?: string; foot?: string; /** cedars standing on the skyline */ trees?: number; rough?: number }
/** A hill range as a relief facing +Z: skyline, a soft fall to the foot, a fringe of trees. Stack two or three, each paler. */
export function ridge(n: N, r: Rng, o: RidgeOpts = {}): void {
  const W = o.w ?? 50, H = o.h ?? 7, s = r() * 90, col = o.color ?? PAL.ridge[0], foot = o.foot ?? mix(col, '#efe6d2', 0.55), id = n.g.newId(), ro = o.rough ?? 1;
  const sky = (x: number) => { const e = smoothstep(0, 0.16, x / W + 0.5) * smoothstep(1, 0.84, x / W + 0.5); return H * (0.30 + 0.70 * e) * (0.62 + 0.55 * fbm2(x * 0.075 + s, s, 3, 5) + 0.10 * ro * fbm2(x * 0.42 + s, 2, 3, 8)); };
  const sk = o.skirt ?? H * 1.2; n.g.sheet(64, 8, (u, v) => { const x = (u - 0.5) * W, y = sky(x), t = 1 - v; return P(x, y - (y + sk) * Math.pow(t, 1.35), H * 0.9 * t + H * 0.10 * noise2(x * 0.3 + s, t * 3) * t); }, { kind: 'rock', id, color: col }).gradient(foot, col, 'y', 0.25, 0.85).shade(1, 0.8);
  const m = o.trees ?? 0; if (m) n.g.group(() => { for (let i = 0; i < m; i++) { const x = r.range(-0.47, 0.47) * W, y = sky(x), h = H * r.range(0.07, 0.17), w = h * 0.24; n.g.poly([P(x - w, y - h * 0.15, 0.05), P(x + w, y - h * 0.15, 0.05), P(x + w * 0.35, y + h * 0.42, 0.05), P(x, y + h, 0.05), P(x - w * 0.35, y + h * 0.42, 0.05)], { color: mix(col, '#1f4a48', 0.35), kind: 'foliage', id }); } });
  for (let i = 0; i < 22; i++) { const x = r.range(-0.44, 0.44) * W, y = sky(x), l = H * r.range(0.12, 0.34), d = r.range(-0.5, 0.5); n.ink.line([P(x, y - H * 0.03, 0.2), P(x + d * l * 0.5, y - l * 0.5, H * 0.22), P(x + d * l * 1.2, y - l, H * 0.42)], H * r.range(0.012, 0.028), { dark: r.range(0.25, 0.5), dry: 0.6, taper1: 0.8, word: n.word }); }
}

export interface CliffOpts { w?: number; h?: number; color?: string; /** grooves for falls: x positions in metres */ grooves?: readonly number[]; /** 0..1 */ moss?: number }
/** A rock wall facing +Z: upright ribs like folded paper, ledges, moss and small cedars on the brow. */
export function cliff(n: N, r: Rng, o: CliffOpts = {}): (x: number) => number {
  const W = o.w ?? 14, H = o.h ?? 8, s = r() * 60, G = o.grooves ?? [], id = n.g.newId(), col = o.color ?? '#6f8787', moss = o.moss ?? 0.6, cols = Math.round(clamp(W * 2.2, 18, 52));
  const top = (x: number) => H * (0.90 + 0.13 * noise2(x * 0.35 + s, 1) + 0.06 * noise2(x * 1.1 + s, 2)) * (1 - 0.35 * Math.pow(Math.abs(x / W) * 2, 3)), groove = (x: number) => { let g = 0; for (const q of G) g = Math.max(g, smoothstep(W * 0.075, W * 0.02, Math.abs(x - q))); return g; };
  const at = (x: number, v: number): V3 => { const rib = Math.abs((((x * 0.62 + 0.5 * noise2(v * 2 + s, x * 0.3)) % 1) + 1) % 1 - 0.5) * 2, g = groove(x), y = top(x) * v; return P(x + 0.18 * noise2(v * 5 + s, x), y, (1 - g) * (0.95 * rib + 0.5 * noise2(x * 0.8 + s, v * 3)) + (1 - v) * H * 0.16 - Math.pow(v, 6) * H * 0.10 - g * 0.35 - 0.12 * W * Math.pow(Math.abs(x / W) * 2, 2)); };
  n.g.sheet(cols, 11, (u, v) => at((u - 0.5) * W, v), { kind: 'rock', id, color: col }).smooth(34).shade(0.55, 1).tint((x, y) => { const t = y / top(x); return t > 1.03 - moss * 0.16 + 0.08 * noise2(x * 1.9 + s, 6) ? PAL.moss[1] : t < 0.13 * moss + 0.06 * noise2(x * 2.3, s) ? PAL.moss[0] : undefined; });
  for (let i = 0; i < Math.round(W * 2.6); i++) { const x = r.range(-0.47, 0.47) * W; if (groove(x) > 0.2) continue; const v0 = r.range(0.35, 0.96), l = r.range(0.10, 0.34); n.ink.line([0, 0.33, 0.66, 1].map((k) => { const p = at(x + 0.12 * Math.sin(k * 4 + i), Math.max(0.02, v0 - l * k)); return P(p[0], p[1], p[2] + 0.05); }), H * r.range(0.008, 0.020), { dark: r.range(0.35, 0.7), dry: 0.6, taper0: 0.12, taper1: 0.75, word: n.word }); }
  return top;
}
export interface KawaOpts { w?: number; h?: number; /** or your own three falls, left to right: lip and foot in metres from the origin; null = only the dry groove (put the water in later with its own Water) */ falls?: readonly ({ from: V2; to: V2; width?: number; wet?: boolean } )[]; /** the slabs that catch the middle fall (default true) */ ledge?: boolean }
/** 川. The left fall swings out to the left, the middle one is short and lands on a ledge, the right one is the longest and dead straight. */
export function kawa(n: N, r: Rng, w: Water, at: V3, o: KawaOpts & { yaw?: number; scale?: number; water?: number } = {}): void {
  const W = o.w ?? 13, H = o.h ?? 8, k = o.scale ?? 1, yaw = o.yaw ?? 0, c = Math.cos(yaw), s = Math.sin(yaw), own = o.falls, X = own ? own.map((f) => f.from[0]) : [-W * 0.20, 0, W * 0.205];
  const brow = cliff(n, r, { w: W, h: H, grooves: X }), Y = X.map((x) => brow(x) - H * 0.035);
  const put = (x: number, y: number, z: number): V3 => [at[0] + (x * c + z * s) * k, at[1] + y * k, at[2] + (z * c - x * s) * k], f = { yaw, ...(o.water !== undefined ? { word: o.water } : {}) };
  if (own) for (const [i, q] of own.entries()) { if (q.wet === false) continue; w.falls(put(q.from[0], q.from[1], 0.30), (q.width ?? W * 0.06) * k, (q.from[1] - q.to[1]) * k, { ...f, bend: (q.to[0] - q.from[0]) * k, seed: 2 + i * 3 }); }
  else {
  w.falls(put(X[0], Y[0], 0.30), W * 0.062 * k, (Y[0] - H * 0.02) * k, { ...f, bend: -W * 0.070 * k, seed: 2 });
  w.falls(put(X[1], Y[1], 0.35), W * 0.056 * k, (Y[1] - H * 0.27) * k, { ...f, seed: 5 });
  w.falls(put(X[2], Y[2], 0.30), W * 0.066 * k, (Y[2] - H * 0.005) * k, { ...f, seed: 9 });
  }
  if (o.ledge === false) return;
  // the ledge that catches the middle fall: two flat slabs growing out of the wall
  for (const [dx, y, q] of [[0, 0.235, 1], [W * 0.035, 0.165, 1.25]] as const) n.g.ico(1, 3, { color: '#7d918f', kind: 'stone' }).noise(0.22, 1.3, q * 9).warp((p) => { if (p[1] > 0.35) p[1] = 0.35; }).smooth(30).scale(W * 0.085 * q, H * 0.085, W * 0.075).move(X[1] + dx, H * y, H * 0.13).shade(0.5, 1).tint((x, yy) => (yy > H * (y + 0.018) && noise2(x * 2, yy) > -0.2 ? PAL.moss[0] : undefined));
  for (let i = 0; i < 6; i++) { const x = r.range(-0.42, 0.42) * W; n.g.ico(1, 2, { color: r.pick(PAL.rock), kind: 'stone' }).noise(0.22, 1.5, i).scale(W * r.range(0.035, 0.07), H * r.range(0.04, 0.08), W * 0.04).move(x, H * 0.02, H * 0.25 + r() * 0.6); }
}

export interface CloudOpts { /** overall width in metres */ w?: number; /** bars on top of each other */ bars?: number; h?: number; color?: string }
/** A band of cloud as printmakers cut it: level bars with round ends, one outline around all of them. Faces +Z. */
export function cloud(n: N, r: Rng, o: CloudOpts = {}): void {
  const W = o.w ?? 14, b = o.bars ?? 3, h = o.h ?? W * 0.075;
  n.g.group(() => {
    for (let i = 0; i < b; i++) {
      const w = W * (i === (b >> 1) ? 1 : r.range(0.42, 0.72)), x = (i === (b >> 1) ? 0 : r.sign() * (W - w) * r.range(0.25, 0.5)), y = (i - (b - 1) / 2) * h * 0.86, R = h / 2, pts: V2[] = [];
      for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; pts.push([x + w / 2 - R + Math.cos(a) * R, y + Math.sin(a) * R]); }
      for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + (k / 8) * Math.PI; pts.push([x - w / 2 + R + Math.cos(a) * R, y + Math.sin(a) * R]); }
      n.g.poly(pts.map(([px, py]) => P(px, py, i * 0.03)));
    }
  }, { oneId: true, kind: 'cloud', color: o.color ?? PAL.cloud });
}

export interface BirdOpts { count?: number; spread?: number; size?: number }
/** Geese in a loose wedge, two strokes each. Faces +Z. For birds that fly, see air.ts. */
export function geese(n: N, r: Rng, o: BirdOpts = {}): void {
  const m = o.count ?? 7, d = o.spread ?? 1.2, s = o.size ?? 0.55;
  for (let i = 0; i < m; i++) { const k = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, x = k * d * (sd > 0 ? 1 : 0.85) + r.bell() * d * 0.15, y = -k * d * (sd > 0 ? 0.55 : -0.42) + r.bell() * d * 0.12, q = s * r.range(0.8, 1.15), f = r.range(0.15, 0.55); for (const e of [-1, 1]) n.ink.line([P(x, y, 0), P(x + e * q * 0.45, y + q * f, 0), P(x + e * q, y + q * f * 0.55, 0)], s * 0.16, { dark: 0.95, taper0: 0.05, taper1: 0.8, word: n.word }); }
}
void curve; void TAU;
