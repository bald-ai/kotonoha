/** Gates. The torii frames whatever stands behind it: put the goal, the sun or the moon there and nothing else. */
import { Geo, mix, type V3 } from '../geo';
import { PIGMENT } from '../../core/look-palette';
import { bar, built, lineOf, palOf, type Built, type PropOpts } from './common';
import { shimenawa } from './paper';

export interface ToriiOpts extends PropOpts {
  /** To the top of the highest beam. Default 4.6. */
  height?: number;
  /** Between the middles of the posts, as a share of the height. Default 0.74. */
  span?: number;
  /** 'red' (lacquered, black feet and roof), 'dark' (deep plum: use it when something red must stand out in front), 'stone', 'wood'. */
  style?: 'red' | 'dark' | 'stone' | 'wood';
  /** Straw rope with folded paper. Default true. */
  rope?: boolean;
  /** Name board in the middle. Default true. */
  board?: boolean;
}
/** faces.board; at.through = the middle of the opening, at.front / at.back = 1.4 m before and behind it, at.rope. */
export function torii(g: Geo, o: ToriiOpts = {}): Built {
  const H = o.height ?? 4.6, S = H * (o.span ?? 0.74), B = palOf(o).built, G = palOf(o).ground, st = o.style ?? 'red', word = o.word ?? 0, stone = st === 'stone', kind = stone ? 'stone' : 'wood';
  const main = stone ? G.stone : st === 'wood' ? B.grey : st === 'dark' ? mix(PIGMENT.bengara, PIGMENT.lapis, 0.16) : B.red, cap = stone ? G.stone2 : st === 'wood' ? B.wood2 : B.black;
  const R = H * 0.052, yN = H * 0.715, hN = H * 0.068, yS = H * 0.875, x0 = S / 2;
  const lift = (x: number, half: number, k: number) => k * Math.abs(x / half) ** 2.5;
  const beam = (half: number, y: number, h: number, d: number, k: number, color: string | number | readonly [number, number, number]) => bar(g, Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * half; return [x, y + lift(x, half, k), 0] as const; }), d, (t) => h * (1 + 0.16 * Math.abs(t * 2 - 1) ** 3), { color, kind, word });
  const part = g.group(() => {
    for (const s of [-1, 1]) {
      const a: V3 = [s * x0 * 1.03, 0, 0], b: V3 = [s * x0 * 0.965, yS + 0.02, 0];
      g.rod(a, b, R, { r1: R * 0.86, sides: 16, color: main, kind, word }).shade(0.72, 1);
      g.lathe([[R * 2.1, -0.12], [R * 2.05, 0.05], [R * 1.75, 0.13], [R * 1.3, 0.17], [0, 0.17]], { sides: 14, color: G.stone, kind: 'stone', word }).move(a[0], 0, 0);
      if (!stone && st !== 'wood') g.rod([a[0], 0.14, 0], [a[0] - s * x0 * 0.065 * 0.12, H * 0.13, 0], R * 1.14, { r1: R * 1.12, sides: 16, color: cap, kind, word });
      // Wedges that hold the tie beam.
      for (const q of [-1, 1]) g.box(R * 0.55, R * 0.62, H * 0.075, { bevel: 0.012, color: cap, kind, word }).taper(0.8).move(s * x0 * 0.98 + q * R * 1.3, yN + hN, 0);
      if (!stone) g.cyl(R * 1.2, R * 1.24, H * 0.022, { sides: 16, color: cap, kind, word }).move(b[0], yS - H * 0.028, 0);
    }
    g.box(S * 1.36, hN, H * 0.046, { bevel: 0.02, color: main, kind, word }).move(0, yN, 0);
    beam(S * 0.735, yS + H * 0.032, H * 0.062, H * 0.078, H * 0.04, main);
    beam(S * 0.82, yS + H * 0.09, H * 0.054, H * 0.118, H * 0.062, cap);
    beam(S * 0.835, yS + H * 0.122, H * 0.018, H * 0.135, H * 0.066, mix(cap, PIGMENT.gofun, 0.06));
    const top = yS + 0.02, y1 = yN + hN;
    if (o.board !== false) {
      g.box(H * 0.05, top - y1, H * 0.036, { color: main, kind, word }).move(0, y1, 0);
      g.box(H * 0.105, (top - y1) * 1.06, H * 0.03, { bevel: 0.014, color: cap, kind, word }).rotX(0.12).move(0, y1 - 0.02, H * 0.034);
      g.box(H * 0.076, (top - y1) * 0.82, H * 0.012, { bevel: 0.006, color: B.gold, kind: 'gold', word }).rotX(0.12).move(0, y1 + (top - y1) * 0.1, H * 0.052);
    }
    if (o.rope !== false) shimenawa(g, [-x0 * 0.97, yN - H * 0.02, R * 0.9], [x0 * 0.97, yN - H * 0.02, R * 0.9], { ...o, r: H * 0.026, sag: H * 0.05, paper: 3, size: H * 0.13 });
  }, lineOf(o));
  return built(part, {
    block: [{ x: -x0 * 1.03, z: 0, r: R * 1.8 }, { x: x0 * 1.03, z: 0, r: R * 1.8 }],
    faces: { board: { at: [0, y1Mid(yN, hN, yS), H * 0.062], normal: [0, 0.12, 0.993], up: [0, 0.993, -0.12], w: H * 0.07, h: (yS - yN - hN) * 0.75 } },
    at: { through: [0, 0, 0], front: [0, 0, 1.4], back: [0, 0, -1.4], rope: [0, yN - H * 0.07, R], left: [-x0, 0, 0], right: [x0, 0, 0] },
  });
}
const y1Mid = (yN: number, hN: number, yS: number) => (yN + hN + yS) / 2;
