/**
 * Beds, banks and a plain sheet of water. The stage kit owns the hole the water lies in; the nature kit owns fine water (falls, foam,
 * reeds). `sheet` is enough for a pond or a stream seen from the usual distance: kind 'water' makes the shader move it.
 */
import { Geo, mix, type Col, type Part, type V2, type V3 } from '../geo';
import { cells, line as openLine, outline, strip, type Pt } from './shape';
import { ShapeUtils, Vector2 } from 'three';
import { area } from './shape';
import { PIGMENT } from '../../core/look-palette';
import { PAL, type Palette } from './palette';

/** What the nature kit needs to fill a stream: middle line at water level and width at t (0..1). */
export interface Stream { mid: V3[]; width: (t: number) => number; level: number; outline: V2[] }
/** Describes a stream. Nothing is drawn: give it to `sheet`, or to the nature kit. */
export function stream(pts: readonly Pt[], o: { width?: number | ((t: number) => number); level?: number } = {}): Stream {
  const mid = openLine(pts, 0.6), level = o.level ?? -0.4, w = o.width ?? 2.4, width = typeof w === 'function' ? w : () => w;
  return { mid: mid.map(([x, z]) => [x, level, z] as const), width, level, outline: strip(mid, width) };
}
/** Flat water: a running Stream, or a pond from your own points. */
export function sheet(g: Geo, where: Stream | readonly Pt[], o: { level?: number; word?: number; color?: Col; cell?: number } = {}): Part {
  // Running water: a ribbon along the flow, a little wider than the bed, so that the painted current follows the bends.
  if ('mid' in where) return g.ribbon(where.mid.map((p) => [p[0], o.level ?? where.level, p[2]] as const), (t) => where.width(t) + 0.8, { kind: 'water', line: 'thin', color: o.color ?? PIGMENT.stream, word: o.word ?? 0, double: false });
  // Still water: sway above 0 tells the shader so.
  const p = outline(where, 0.7), y = o.level ?? 0, s = g.begin({ kind: 'water', line: 'thin', sway: 1, color: o.color ?? PIGMENT.stream, word: o.word ?? 0 }), at = new Map<string, number>();
  const V = (q: V2) => { const k = q[0].toFixed(3) + ',' + q[1].toFixed(3); let v = at.get(k); if (v === undefined) at.set(k, (v = g.v(q[0], y, q[1]))); return v; };
  for (const q of cells(p, o.cell ?? 2)) for (const [a, b, c] of ShapeUtils.triangulateShape(q.map((e) => new Vector2(e[0], e[1])), [])) { const k = area([q[a], q[b], q[c]]); if (Math.abs(k) > 1e-7) { if (k < 0) g.t(V(q[a]), V(q[b]), V(q[c])); else g.t(V(q[a]), V(q[c]), V(q[b])); } }
  return g.end(s);
}
/** Gravel and mud under shallow water, a little wider than the stream itself. */
export function bed(g: Geo, st: Stream, o: { depth?: number; pal?: Palette; word?: number } = {}): Part {
  const G = (o.pal ?? PAL.autumn).ground, n = st.mid.length;
  return g.ribbon(st.mid.map((p) => [p[0], st.level - (o.depth ?? 0.25), p[2]] as const), (t) => st.width(t) + 1.2, { kind: 'ground', color: mix(G.bed, G.sand, 0.3), word: o.word ?? 0, double: false, ...(n ? {} : {}) });
}
