/** Rope, folded paper and tags: the light things that hang and move in the wind. */
import { Geo, hash3, mix, type Part, type V3 } from '../geo';
import { PIGMENT } from '../../core/look-palette';
import { built, lineOf, palOf, type Built, type PropOpts } from './common';

/** Points of a rope hanging between a and b, `sag` metres deep. */
export const hang = (a: V3, b: V3, sag: number, n = 14): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as const; });

/** Two twisted strands along points. r may swell in the middle. */
export function rope(g: Geo, pts: readonly V3[], r: number | ((t: number) => number), o: PropOpts & { turns?: number; sides?: number } = {}): Part {
  const R = typeof r === 'number' ? () => r : r, turns = o.turns ?? pts.length * 0.45, c = palOf(o).built.rope;
  return g.group(() => { for (const s of [0, Math.PI]) g.tube(pts.map((p, i) => { const t = i / (pts.length - 1), a = t * turns * Math.PI * 2 + s, k = R(t) * 0.5; return [p[0], p[1] + Math.sin(a) * k, p[2] + Math.cos(a) * k] as const; }), (t) => R(t) * 0.62, { sides: o.sides ?? 5, color: c }); }, { kind: 'cloth', word: o.word ?? 0, line: 'thin', oneId: true });
}
/** Zigzag of folded white paper, hanging from its top end at the origin. */
export function shide(g: Geo, h = 0.6, o: PropOpts = {}): Part {
  const w = h * 0.26, p = palOf(o).built.paper;
  return g.group(() => {
    // Built upside down so that the sway can grow towards the free end, then turned over.
    let x = 0, y = 0; const n = 4, s = h / n;
    for (let i = 0; i < n; i++) { const d = i & 1 ? -1 : 1, x1 = x + d * w * 0.55, y1 = y + s * 1.12; g.poly([[x - w * 0.5, y, 0.012 * i], [x + w * 0.5, y + s * 0.12, 0.012 * i], [x1 + w * 0.5, y1 + s * 0.12, 0.012 * i], [x1 - w * 0.5, y1, 0.012 * i]].map((q) => q as unknown as V3), { double: true, color: i & 1 ? mix(p, PIGMENT.mist, 0.6) : p, kind: 'paper', word: o.word ?? 0 }); x = x1 - d * w * 0.3; y = y1 - s * 0.12; }
  }, { oneId: true, line: 'thin' }).swayUp(0.35).rotZ(Math.PI);
}
/** A straw tassel hanging from the origin. */
export function tassel(g: Geo, h = 0.5, o: PropOpts = {}): Part {
  return g.cyl(h * 0.05, h * 0.17, h, { sides: 7, color: palOf(o).built.rope, kind: 'cloth', line: 'thin', word: o.word ?? 0 }).swayUp(0.25).rotZ(Math.PI);
}
/** The straw rope of a holy place, between two points: thick in the middle, with folded paper and tassels. */
export function shimenawa(g: Geo, a: V3, b: V3, o: PropOpts & { r?: number; sag?: number; paper?: number; size?: number } = {}): Part {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), r = o.r ?? L * 0.03, sag = o.sag ?? L * 0.07, pts = hang(a, b, sag, 26), n = o.paper ?? 3, yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), h = o.size ?? L * 0.19;
  return g.group(() => {
    rope(g, pts, (t) => r * (0.35 + 0.75 * Math.sin(Math.PI * t) ** 0.7), { ...o, turns: 8 });
    for (let i = 0; i < n; i++) { const p = pts[Math.round(((i + 0.5) / n) * 26)]; shide(g, h, o).rotY(yaw).move(p[0], p[1] - r * 0.5, p[2]); }
    for (let i = 1; i < n; i++) { const p = pts[Math.round((i / n) * 26)]; tassel(g, h * 0.6, o).move(p[0], p[1] - r * 0.4, p[2]); }
  });
}
export interface TagOpts extends PropOpts { w?: number; h?: number; /** length of the thread above it. Default 0.16 */ thread?: number; /** 0 = flat, 1 = well curled. Default 0.35 */ curl?: number }
/** A blank paper tag on a thread. The knot is at the origin, the tag hangs below and faces +Z. faces.front is where a sign goes. */
export function tag(g: Geo, o: TagOpts = {}): Built {
  const w = o.w ?? 0.3, h = o.h ?? 0.44, th = o.thread ?? 0.16, k = (o.curl ?? 0.35) * 0.05, p = palOf(o).built, word = o.word ?? 0, bx = (x: number, y: number) => k * Math.sin((x / w) * Math.PI) - k * 1.5 * (y / h) ** 2;
  const part = g.group(() => {
    const c = Math.min(0.06, w * 0.24);
    g.sheet(2, 4, (u, v) => { const x = (u - 0.5) * w * (v < 0.01 ? 1 - (2 * c) / w : 1), y = v * h; return [x, y, bx(x, y)] as const; }, { double: true, color: p.paper, kind: 'paper', word }).swayUp(0.3).rotZ(Math.PI).move(0, -th, 0);
    g.tube([[0, 0, 0], [0.012, -th * 0.5, 0], [0, -th, 0], [0, -th - 0.03, 0.006]], 0.008, { sides: 4, color: p.red, kind: 'cloth', line: 'thin', word });
    g.cyl(0.024, 0.024, 0.012, { sides: 8, color: p.red, kind: 'paper', word }).rotX(Math.PI / 2).move(0, -th - 0.045, 0.004);
  }, lineOf(o));
  return built(part, { faces: { front: { at: [0, -th - h * 0.55, 0.012 + k * 0.3], normal: [0, 0, 1], up: [0, 1, 0], w: w * 0.86, h: h * 0.78 } }, at: { knot: [0, 0, 0] } });
}
/** A string between two points with a few blank tags on it. */
export function tagLine(g: Geo, a: V3, b: V3, o: TagOpts & { n?: number; sag?: number } = {}): Built {
  const n = o.n ?? 5, pts = hang(a, b, o.sag ?? 0.35, 16), faces: Built['faces'] = {}, yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), seed = o.seed ?? 4;
  const part = g.group(() => {
    g.tube(pts, 0.014, { sides: 4, color: palOf(o).built.rope, kind: 'cloth', line: 'thin', word: o.word ?? 0 });
    for (let i = 0; i < n; i++) {
      const p = pts[Math.round(((i + 0.5) / n) * 16)], t = tag(g, { ...o, thread: 0.08 + 0.1 * hash3(i, 1, 1, seed) }), y = yaw + (hash3(i, 2, 1, seed) - 0.5) * 0.5; t.part.rotY(y).move(p[0], p[1], p[2]);
      const f = t.faces.front; faces['tag' + i] = { ...f, at: [p[0] + f.at[2] * Math.sin(y), p[1] + f.at[1], p[2] + f.at[2] * Math.cos(y)], normal: [Math.sin(y), 0, Math.cos(y)] };
    }
  });
  return built(part, { faces });
}
