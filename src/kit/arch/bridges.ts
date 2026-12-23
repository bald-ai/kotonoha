/** Ways over water. All run along X, from -span/2 to +span/2, and bring their own floor in `walk`. */
import { Geo, clamp, hash3, lerp, mix, type V3 } from '../geo';
import { PIGMENT } from '../../core/look-palette';
import { bar, built, lineOf, palOf, type Built, type PropOpts } from './common';
import { hang, rope } from './paper';

export interface BridgeOpts extends PropOpts {
  /** Bank to bank. Default 5. */
  span?: number;
  /** Of the walkway. Default 1.6. */
  width?: number;
  /** How high the middle rises. Default span * 0.2. */
  rise?: number;
  /** 'red' lacquer, 'dark' (when something red must stand out), 'wood'. */
  style?: 'red' | 'dark' | 'wood';
  rail?: boolean;
  /** Length of the legs below the deck. 0 = none. Default 1.6. */
  legs?: number;
}
/** The arched bridge: planks on two curved beams, railings with onion caps. at.top = crown, at.a / at.b = the two ends. */
export function archBridge(g: Geo, o: BridgeOpts = {}): Built {
  const S = o.span ?? 5, W = o.width ?? 1.6, R = o.rise ?? S * 0.2, B = palOf(o).built, word = o.word ?? 0, st = o.style ?? 'red', main = st === 'red' ? B.red : st === 'dark' ? mix(PIGMENT.azurite, PIGMENT.slate, 0.3) : B.wood, dark = st === 'red' ? B.black : B.wood2, seed = o.seed ?? 6;
  const y = (t: number) => 0.06 + R * Math.pow(Math.sin(Math.PI * clamp(t, 0, 1)), 0.85), at = (t: number, dy = 0, z = 0): V3 => [lerp(-S / 2, S / 2, t), y(t) + dy, z], w = { kind: 'wood' as const, word };
  const part = g.group(() => {
    const n = Math.max(8, Math.round((S * 1.08) / 0.3));
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), c = mix(mix(B.wood, B.grey, 0.45), B.wood2, hash3(i, 1, 1, seed) * 0.35); g.box(Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.018, 0.07, W + 0.1 + hash3(i, 2, 1, seed) * 0.05, { ...w, color: c, bevel: 0.012 }).move(0, -0.035, 0).rotZ(Math.atan2(b[1] - a[1], b[0] - a[0])).move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); }
    const arc = (dy: number, z: number, t0 = 0, t1 = 1, m = 16) => Array.from({ length: m + 1 }, (_, i) => at(lerp(t0, t1, i / m), dy, z));
    for (const s of [-1, 1]) {
      const z = (s * W) / 2;
      bar(g, arc(-0.15, z * 0.9, -0.01, 1.01), 0.13, 0.24, { ...w, color: main });
      if (o.rail !== false) {
        const zr = s * (W / 2 + 0.02);
        g.tube(arc(0.78, zr, 0.02, 0.98), 0.05, { ...w, sides: 7, color: main }); bar(g, arc(0.46, zr, 0.02, 0.98), 0.045, 0.06, { ...w, color: main }); bar(g, arc(0.09, zr, 0, 1), 0.09, 0.09, { ...w, color: main });
        const m = Math.max(3, Math.round(S / 1.15));
        for (let i = 0; i <= m; i++) { const end = i === 0 || i === m, p = at(lerp(0.02, 0.98, i / m), 0, zr), h = end ? 0.98 : 0.8; g.box(end ? 0.15 : 0.085, h, end ? 0.15 : 0.085, { ...w, color: main, bevel: 0.012 }).move(p[0], p[1] - 0.02, p[2]); if (end) { g.box(0.18, 0.05, 0.18, { ...w, color: dark }).move(p[0], p[1] + h - 0.03, p[2]); g.lathe([[0.075, 0], [0.085, 0.03], [0.05, 0.06], [0.055, 0.08], [0.085, 0.14], [0.06, 0.21], [0, 0.27]], { sides: 9, crease: 70, color: B.gold, kind: 'gold', word }).move(p[0], p[1] + h + 0.02, p[2]); } }
      }
      const L = o.legs ?? 1.6; if (L > 0) for (const t of S > 6 ? [0.2, 0.5, 0.8] : [0.28, 0.72]) { const p = at(t, 0, z * 0.86); g.rod([p[0], p[1] - L - R * 0.4, p[2] * 1.08], [p[0], p[1] - 0.2, p[2]], 0.085, { ...w, sides: 8, color: main }).shade(0.5, 0.9); }
    }
    const L = o.legs ?? 1.6; if (L > 0) for (const t of S > 6 ? [0.2, 0.5, 0.8] : [0.28, 0.72]) { const p = at(t); g.box(0.12, 0.12, W * 1.02, { ...w, color: main }).move(p[0], p[1] - 0.55, 0); }
  }, lineOf(o));
  const nav: V3[] = [[-S / 2 - 0.55, 0, 0]]; for (let i = 0; i <= 8; i++) nav.push(at(i / 8, 0.035)); nav.push([S / 2 + 0.55, 0, 0]);
  return built(part, { walk: [{ nav, width: W - 0.35 }], at: { a: [-S / 2 - 0.4, 0, 0], b: [S / 2 + 0.4, 0, 0], top: at(0.5, 0.035) } });
}
/** Two logs and uneven planks. A poor person's bridge: narrow, a little crooked, one rope to hold on to. */
export function plankBridge(g: Geo, o: BridgeOpts & { sag?: number } = {}): Built {
  const S = o.span ?? 4, W = o.width ?? 1, B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 8, sag = o.sag ?? 0.08, w = { kind: 'wood' as const, word }, y = (x: number) => 0.09 - sag * (1 - (x / (S / 2)) ** 2);
  const part = g.group(() => {
    for (const s of [-1, 1]) g.tube(Array.from({ length: 7 }, (_, i) => { const x = lerp(-S / 2 - 0.3, S / 2 + 0.3, i / 6); return [x, y(x) - 0.12, s * W * 0.33 + 0.02 * Math.sin(i * 2 + s)] as const; }), (t) => 0.095 - 0.015 * t, { ...w, sides: 7, color: B.wood2 });
    const n = Math.round(S / 0.24); for (let i = 0; i < n; i++) { const h = (k: number) => hash3(i, k, 5, seed), x = lerp(-S / 2, S / 2, (i + 0.5) / n); g.box(S / n - 0.02 - 0.03 * h(1), 0.05, W * (0.94 + 0.16 * h(2)), { ...w, color: mix(B.grey, B.wood, h(3) * 0.6), bevel: 0.01 }).rotY((h(4) - 0.5) * 0.09).rotZ((h(5) - 0.5) * 0.03).move(x, y(x) - 0.025, (h(6) - 0.5) * 0.07); }
    if (o.rail !== false) { const z = -W / 2 - 0.06, tops: V3[] = []; for (const x of [-S / 2 - 0.1, 0, S / 2 + 0.1]) { g.rod([x, x ? -0.5 : -1.1, z], [x + 0.03, 0.86, z - 0.02], 0.04, { ...w, sides: 6, color: B.wood }); tops.push([x + 0.028, 0.78, z]); } for (let i = 0; i < 2; i++) rope(g, hang(tops[i], tops[i + 1], 0.12, 8), 0.028, o); }
  }, lineOf(o));
  return built(part, { walk: [{ nav: [[-S / 2 - 0.55, 0, 0], [-S / 2, 0.09, 0], [0, y(0), 0], [S / 2, 0.09, 0], [S / 2 + 0.55, 0, 0]], width: Math.max(0.6, W - 0.3) }], at: { a: [-S / 2 - 0.4, 0, 0], b: [S / 2 + 0.4, 0, 0], top: [0, y(0), 0] } });
}
/** One long natural stone laid across a brook. */
export function slabBridge(g: Geo, o: BridgeOpts = {}): Built {
  const S = o.span ?? 2.6, W = o.width ?? 0.8, G = palOf(o).ground, seed = o.seed ?? 2, h = (k: number) => hash3(k, 3, 7, seed) - 0.5;
  const part = g.extrude([[-S / 2 - 0.35, -W * 0.36], [-S * 0.2, -W * 0.5 + h(1) * 0.08], [S * 0.22, -W * 0.47 + h(2) * 0.08], [S / 2 + 0.3, -W * 0.38], [S / 2 + 0.38, W * 0.2], [S * 0.18, W * 0.5 + h(3) * 0.08], [-S * 0.24, W * 0.46 + h(4) * 0.08], [-S / 2 - 0.4, W * 0.26]], 0.24, { bevel: 0.045, color: G.stone, kind: 'stone', word: o.word ?? 0, crease: 40, ...lineOf(o) }).move(0, -0.1, 0);
  return built(part, { walk: [{ nav: [[-S / 2 - 0.6, 0, 0], [-S / 2, 0.14, 0], [S / 2, 0.14, 0], [S / 2 + 0.6, 0, 0]], width: Math.max(0.6, W - 0.2) }], at: { a: [-S / 2 - 0.4, 0, 0], b: [S / 2 + 0.4, 0, 0], top: [0, 0.14, 0] } });
}
