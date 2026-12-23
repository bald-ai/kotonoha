/**
 * Stones that speak. Every one has a flat dark face for a sign: `faces.front`.
 * The face is dark on purpose (ART-DECISION: strokes in gold leaf or bare paper on dark stone, 4.5:1 in every state).
 */
import { Geo, TAU, hash3, mix, type Col, type V2 } from '../geo';
import { built, lineOf, palOf, type Built, type PropOpts } from './common';

/** The face a sign stands on: smooth, dark, no texture (kind 'matte' keeps its full ink in the white state). */
const slate = (o: PropOpts): Col => palOf(o).built.slate;
const heap = (g: Geo, r: number, o: PropOpts, n = 7) => { // small stones round a foot, so that nothing stands on the ground like on a table
  const G = palOf(o).ground, seed = (o.seed ?? 1) + 50;
  for (let i = 0; i < n; i++) { const h = (k: number) => hash3(i, k, 3, seed), a = (i / n) * TAU + h(1) * 0.6, s = 0.09 + 0.12 * h(2); g.ico(s, 1, { color: mix(G.stone2, G.moss, h(3) * 0.6), kind: 'stone', line: 'thin', word: o.word ?? 0 }).noise(s * 0.3, 5, i).scale(1.25, 0.62, 1).smooth(38).move(Math.sin(a) * r * (0.95 + 0.15 * h(4)), s * 0.2, Math.cos(a) * r * 0.62 * (0.95 + 0.2 * h(5))); }
};
export interface SignStoneOpts extends PropOpts {
  /** Default 1.7. The courier is about 1.1. */
  height?: number; width?: number; depth?: number;
  /** 'slab' = broad and upright, 'tall' = slender, 'round' = river stone, 'point' = like a peak. */
  shape?: 'slab' | 'tall' | 'round' | 'point';
  /** Leans back a little so that it faces a camera from above. Radians. Default 0.06. */
  lean?: number;
  /** Paint the front dark for a sign. Default true. */
  sign?: boolean;
  /** Stones round the foot. Default true. */
  foot?: boolean;
}
/** A standing stone with a smooth dark front. at.front = where to stand and read it. */
export function signStone(g: Geo, o: SignStoneOpts = {}): Built {
  const shape = o.shape ?? 'slab', H = o.height ?? 1.7, W = o.width ?? H * ({ slab: 0.62, tall: 0.42, round: 0.84, point: 0.72 } as const)[shape], D = o.depth ?? Math.min(0.55, W * 0.36), G = palOf(o).ground, seed = o.seed ?? 1, word = o.word ?? 0, lean = o.lean ?? 0.06, j = (k: number, a = 0.05) => (hash3(k, 7, 1, seed) - 0.5) * a * 2;
  const base: Record<typeof shape, V2[]> = {
    slab: [[-0.52, -0.08], [0.53, -0.08], [0.53, 0.3], [0.48, 0.72], [0.36, 0.93], [0.08, 1], [-0.24, 0.965], [-0.44, 0.82], [-0.5, 0.4]],
    tall: [[-0.54, -0.06], [0.54, -0.06], [0.52, 0.45], [0.44, 0.84], [0.2, 0.985], [-0.14, 1], [-0.42, 0.88], [-0.5, 0.5]],
    round: [[-0.4, -0.1], [0.42, -0.1], [0.53, 0.2], [0.55, 0.52], [0.42, 0.83], [0.12, 1], [-0.22, 0.98], [-0.47, 0.76], [-0.55, 0.42], [-0.5, 0.12]],
    point: [[-0.54, -0.08], [0.55, -0.08], [0.5, 0.26], [0.32, 0.6], [0.14, 0.92], [0.02, 1], [-0.12, 0.94], [-0.34, 0.58], [-0.48, 0.28]],
  };
  const out: V2[] = base[shape].map(([x, y], i) => [(x + (y > 0 ? j(i) : 0)) * W, (y + (y > 0 ? j(i + 20, 0.02) : 0)) * H] as const), face: V2[] = out.map(([x, y]) => [x * 0.86, H * 0.5 + (y - H * 0.5) * 0.88] as const);
  const part = g.group(() => {
    g.group(() => {
      g.plate(out, D, { bevel: Math.min(0.07, D * 0.24), color: G.stone, kind: 'stone', word, crease: 30 }).tint((_, y) => mix(mix(G.stone, G.stone2, 0.4 + 0.4 * Math.sin(y * 9)), G.moss, 0.75 * Math.max(0, 1 - y / (H * 0.3)))).shade(0.62, 1);
      if (o.sign !== false) g.plate(face, 0.03, { bevel: 0.01, color: slate(o), kind: 'matte', word }).move(0, 0, D / 2 + 0.006);
    }).rotX(-lean);
    if (o.foot !== false) heap(g, W * 0.56, o);
  }, lineOf(o));
  const c = Math.cos(lean), s = Math.sin(lean), y = H * (shape === 'point' ? 0.4 : 0.52), z = D / 2 + 0.024;
  return built(part, { block: [[[-W * 0.55, -D * 0.7], [W * 0.55, -D * 0.7], [W * 0.55, D * 0.8], [-W * 0.55, D * 0.8]]], faces: { front: { at: [0, y * c + z * s, z * c - y * s], normal: [0, s, c], up: [0, c, -s], w: W * (shape === 'point' ? 0.56 : 0.72), h: H * (shape === 'tall' ? 0.72 : 0.6) } }, at: { front: [0, 0, D + 0.9], top: [0, H, 0] } });
}
/** A square post with a roof-shaped head: way marks (一 二 三) and, tall and mossy, the old stone with a line of writing on it. */
export function milestone(g: Geo, o: PropOpts & { height?: number; width?: number; old?: boolean } = {}): Built {
  const H = o.height ?? 1.05, W = o.width ?? H * 0.3, G = palOf(o).ground, word = o.word ?? 0, c = { kind: 'stone' as const, word }, h1 = H * 0.86;
  const part = g.group(() => {
    g.box(W * 1.7, 0.16, W * 1.6, { ...c, color: G.stone2, bevel: 0.03 }).move(0, -0.05, 0);
    g.group(() => {
      g.box(W, h1, W * 0.86, { ...c, color: G.stone, bevel: 0.028 }).shade(0.7, 1);
      g.prism(4, W * 0.7, H - h1, { ...c, color: mix(G.stone, G.moss, o.old ? 0.45 : 0.1), top: W * 0.1 }).scale(1, 1, 0.86).move(0, h1, 0);
      g.box(W * 0.76, h1 * 0.8, 0.02, { ...c, color: slate(o), kind: 'matte', bevel: 0.006 }).move(0, h1 * 0.12, W * 0.43 + 0.004);
      if (o.old) { g.ico(W * 0.42, 1, { ...c, color: G.moss, kind: 'ground' }).noise(0.06, 6).scale(1.2, 0.35, 1).move(W * 0.2, h1 * 1.0, 0); g.ico(W * 0.3, 1, { ...c, color: G.moss, kind: 'ground' }).noise(0.05, 7).scale(0.5, 1.3, 1).move(-W * 0.5, h1 * 0.2, 0.02); }
    }).rotZ(o.old ? 0.05 : 0.015);
    heap(g, W * 1.15, o, 5);
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: W * 0.8 }], faces: { front: { at: [0, h1 * 0.52, W * 0.43 + 0.026], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.66, h: h1 * 0.76 } }, at: { front: [0, 0, W + 0.8] } });
}
/** A low round seat. mark: a sun (a full disc) or a moon (a crescent) let into the top. at.sit = where someone sits. */
export function seat(g: Geo, o: PropOpts & { mark?: 'sun' | 'moon' | 'none'; r?: number; h?: number } = {}): Built {
  const r = o.r ?? 0.52, h = o.h ?? 0.3, P = palOf(o), G = P.ground, word = o.word ?? 0, mark = o.mark ?? 'none';
  const part = g.group(() => {
    g.lathe([[r * 0.86, -0.06], [r * 1.0, h * 0.25], [r * 1.02, h * 0.62], [r * 0.93, h * 0.93], [r * 0.8, h], [0, h]], { sides: 20, crease: 34, color: G.stone, kind: 'stone', word }).shade(0.6, 1);
    if (mark !== 'none') { const R = r * 0.5, sun = mark === 'sun', pts: V2[] = sun ? Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * TAU) * R, Math.sin((i / 20) * TAU) * R] as const) : [...Array.from({ length: 13 }, (_, i) => { const a = -2.25 + (i / 12) * 4.5; return [Math.cos(a) * R, Math.sin(a) * R] as const; }), ...Array.from({ length: 11 }, (_, i) => { const a = 1.62 - (i / 10) * 3.24; return [Math.cos(a) * R * 0.86 - R * 0.42, Math.sin(a) * R * 0.86] as const; })];
      g.extrude(pts, 0.02, { color: sun ? P.built.gold : mix(P.built.tile, P.built.plaster, 0.55), kind: sun ? 'gold' : 'metal', word }).move(0, h - 0.004, 0); }
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: r * 0.95 }], at: { sit: [0, h, 0], front: [0, 0, r + 0.7] } });
}
/** An old tablet on a plinth: wide face for sentences (steles of Act IV, notices). */
export function stele(g: Geo, o: PropOpts & { width?: number; height?: number } = {}): Built {
  const W = o.width ?? 3, H = o.height ?? 1.9, G = palOf(o).ground, word = o.word ?? 0, c = { kind: 'stone' as const, word }, D = 0.34;
  const part = g.group(() => {
    g.box(W * 1.16, 0.26, D * 2.6, { ...c, color: G.stone2, bevel: 0.04 }).move(0, -0.04, 0); g.box(W * 1.04, 0.2, D * 1.9, { ...c, color: G.stone, bevel: 0.03 }).move(0, 0.22, 0);
    const y0 = 0.42, x = W / 2; const top: V2[] = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [x - t * W, y0 + H * (0.9 + 0.1 * Math.sin(Math.PI * t))] as const; });
    g.plate([[-x, y0], [x, y0], ...top], D, { ...c, bevel: 0.05, color: G.stone }).shade(0.72, 1); g.plate([[-x * 0.92, y0 + H * 0.09], [x * 0.92, y0 + H * 0.09], [x * 0.92, y0 + H * 0.84], [-x * 0.92, y0 + H * 0.84]], 0.03, { ...c, kind: 'matte', bevel: 0.01, color: slate(o) }).move(0, 0, D / 2 + 0.006);
  }, lineOf(o));
  return built(part, { block: [[[-W * 0.6, -D * 1.4], [W * 0.6, -D * 1.4], [W * 0.6, D * 1.4], [-W * 0.6, D * 1.4]]], faces: { front: { at: [0, 0.42 + H * 0.465, D / 2 + 0.03], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.88, h: H * 0.7 } }, at: { front: [0, 0, D + 1.3] } });
}
