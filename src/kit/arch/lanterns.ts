/** Things that hold a light. Every one returns its lamp in `lights`: Stage passes it on to ctx.light, which glows at night. */
import { Geo, TAU, mix, type Col, type V2, type V3 } from '../geo';
import { INK } from '../../core/look-palette';
import { built, lineOf, palOf, type Built, type PropOpts } from './common';
import { hang } from './paper';

/** Six- or four-sided roof with corners that turn up. */
export function hipRoof(g: Geo, sides: number, r: number, h: number, o: { color: Col; under?: Col; kind?: 'stone' | 'wood'; word?: number; curl?: number; top?: number; sag?: number }): void {
  const n = sides * 4, curl = o.curl ?? 0.16, rt = o.top ?? r * 0.16, sag = o.sag ?? 1.7, off = sides % 2 ? 0 : Math.PI / sides;
  const P = (k: number, t: number, dr = 0, dy = 0): V3 => { // t: 0 = eaves, 1 = top
    const a = (k / n) * TAU + off, m = ((k % 4) + 4) % 4, c = m === 0 ? 1 : m === 2 ? 0 : 0.35, flat = Math.cos(Math.PI / sides) / Math.cos((((k / n) * TAU) % (TAU / sides)) - Math.PI / sides), R = (r * (1 - t) ** 1 + rt * t + dr) * flat;
    return [Math.sin(a) * R, h * Math.pow(t, sag) * 1 + curl * r * c * (1 - t) ** 3 + dy, Math.cos(a) * R];
  };
  g.sheet(n, 5, (u, v) => P(Math.round(u * n), v), { closedU: true, color: o.color, kind: o.kind ?? 'stone', word: o.word ?? 0 }).smooth(42);
  g.sheet(n, 1, (u, v) => { const k = Math.round(u * n), a = P(k, 0, 0, v ? 0 : -r * 0.1); return a; }, { closedU: true, color: mix(o.color, INK.slate, 0.18), kind: o.kind ?? 'stone', word: o.word ?? 0 });
  g.sheet(n, 1, (u, v) => { const k = Math.round(u * n); return v ? P(k, 0, 0, -r * 0.1) : ([P(k, 0)[0] * 0.3, 0.0, P(k, 0)[2] * 0.3] as const); }, { closedU: true, color: o.under ?? mix(o.color, INK.slate, 0.35), kind: o.kind ?? 'stone', word: o.word ?? 0, }).shade(0.55, 0.55);
}

export interface LanternOpts extends PropOpts { /** Default 1.9 (kasuga), 1.0 (yukimi) */ height?: number; /** 'kasuga' = tall, on a post. 'yukimi' = low with a wide roof on curved legs, for the edge of water and for snow */ kind?: 'kasuga' | 'yukimi'; /** Has a flame. Default true */ lit?: boolean; moss?: number }
/** Stone lantern. A sun is cut into one side of the fire box and a moon into the other, as on real ones. */
export function stoneLantern(g: Geo, o: LanternOpts = {}): Built {
  const yuki = o.kind === 'yukimi', H = o.height ?? (yuki ? 1 : 1.9), P = palOf(o), S = P.ground.stone, S2 = P.ground.stone2, word = o.word ?? 0, k = H / (yuki ? 1 : 1.9), c = { kind: 'stone' as const, word }, glow = P.built.glow;
  let yBox = 0;
  const part = g.group(() => {
    const box = (y: number, r: number, h: number) => {
      yBox = y + h / 2;
      g.prism(6, r, h, { ...c, color: mix(S, INK.slate, 0.35), shade: 0.75 }).move(0, y, 0);
      for (let i = 0; i < 6; i++) { // corner posts and what is cut into each side
        const a = (i / 6) * TAU, b = a + Math.PI / 6, ap = r * Math.cos(Math.PI / 6);
        g.box(r * 0.26, h, r * 0.26, { ...c, color: S }).rotY(b).move(Math.sin(b) * r * 0.94, y, Math.cos(b) * r * 0.94);
        const lit = o.lit === false ? P.built.paper : glow, em = { kind: o.lit === false ? ('paper' as const) : ('emissive' as const), color: lit, word };
        if (i % 3 === 0) g.box(r * 0.56, h * 0.62, 0.012 * k, em).rotY(a).move(Math.sin(a) * (ap + 0.004), y + h * 0.19, Math.cos(a) * (ap + 0.004));
        else { const sun = i === 1 || i === 4, R = r * 0.25, pts: V2[] = sun ? Array.from({ length: 12 }, (_, q) => [Math.cos((q / 12) * TAU) * R, Math.sin((q / 12) * TAU) * R] as const) : [...Array.from({ length: 9 }, (_, q) => { const t = -2.1 + (q / 8) * 4.2; return [Math.cos(t) * R, Math.sin(t) * R] as const; }), ...Array.from({ length: 7 }, (_, q) => { const t = 1.5 - (q / 6) * 3; return [Math.cos(t) * R * 0.78 - R * 0.42, Math.sin(t) * R * 0.86] as const; })]; g.plate(pts, 0.012 * k, em).rotY(a).move(Math.sin(a) * (ap + 0.004), y + h * 0.52, Math.cos(a) * (ap + 0.004)); }
      }
    };
    const jewel = (y: number, s: number) => g.lathe([[0.05 * s, 0], [0.115 * s, 0.02 * s], [0.07 * s, 0.055 * s], [0.075 * s, 0.075 * s], [0.115 * s, 0.14 * s], [0.085 * s, 0.215 * s], [0, 0.3 * s]], { ...c, sides: 10, color: S, crease: 70 }).move(0, y, 0);
    if (yuki) {
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; g.tube([[0.12, 0.42, 0], [0.26, 0.38, 0], [0.33, 0.2, 0], [0.38, -0.04, 0]].map((q) => [q[0] * k * Math.sin(a), q[1] * k, q[0] * k * Math.cos(a)] as const), (t) => 0.075 * k * (1.05 - 0.25 * t), { ...c, sides: 6, color: S2 }); }
      g.prism(6, 0.31 * k, 0.09 * k, { ...c, color: S, bevel: 0.015 }).move(0, 0.4 * k, 0);
      box(0.49 * k, 0.2 * k, 0.2 * k);
      g.group(() => hipRoof(g, 6, 0.62 * k, 0.2 * k, { color: mix(S, P.ground.moss, 0.12), word, curl: 0.12, sag: 1.25 })).move(0, 0.7 * k, 0);
      jewel(0.86 * k, 0.8 * k);
    } else {
      g.prism(6, 0.36 * k, 0.15 * k, { ...c, color: S2, bevel: 0.02 }).move(0, -0.02, 0);
      g.lathe([[0.31, 0], [0.3, 0.05], [0.2, 0.12], [0.17, 0.13], [0, 0.13]].map(([a, b]) => [a * k, b * k] as const), { ...c, sides: 12, color: S }).move(0, 0.13 * k, 0);
      g.lathe([[0.125, 0], [0.12, 0.3], [0.155, 0.315], [0.155, 0.375], [0.118, 0.39], [0.115, 0.7], [0, 0.7]].map(([a, b]) => [a * k, b * k] as const), { ...c, sides: 12, color: S }).move(0, 0.25 * k, 0).shade(0.75, 1);
      g.lathe([[0.13, 0], [0.33, 0.12], [0.34, 0.19], [0.27, 0.21], [0, 0.21]].map(([a, b]) => [a * k, b * k] as const), { ...c, sides: 6, flat: true, color: S }).rotY(Math.PI / 6).move(0, 0.94 * k, 0);
      box(1.15 * k, 0.215 * k, 0.31 * k);
      g.group(() => hipRoof(g, 6, 0.45 * k, 0.25 * k, { color: mix(S, P.ground.moss, (o.moss ?? 0.3) * 0.5), word, curl: 0.22 })).move(0, 1.46 * k, 0);
      jewel(1.68 * k, 0.95 * k);
    }
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: 0.34 * k }], lights: o.lit === false ? [] : [{ at: [0, yBox, 0], r: 1.9 * Math.max(0.6, k) }], at: { flame: [0, yBox, 0], front: [0, 0, 0.9 * k + 0.2] } });
}

/** One paper lantern hanging from the origin. shape 'round' or 'tall'. faces.front takes a painted sign. */
export function paperLantern(g: Geo, o: PropOpts & { r?: number; shape?: 'round' | 'tall'; color?: Col; lit?: boolean; cord?: number } = {}): Built {
  const r = o.r ?? 0.24, tall = o.shape === 'tall', h = r * (tall ? 2.9 : 1.75), B = palOf(o).built, word = o.word ?? 0, cord = o.cord ?? 0.12, n = 9, y0 = -cord - h - r * 0.16, pr: V2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, e = tall ? Math.min(1, Math.sin(Math.PI * (0.13 + 0.74 * t)) * 1.35) : Math.sin(Math.PI * (0.15 + 0.7 * t)); pr.push([r * e * (i % 2 ? 1 : 0.955), t * h]); }
  const part = g.group(() => {
    g.lathe(pr, { sides: 14, crease: 80, color: o.color ?? B.glow, kind: o.lit === false ? 'paper' : 'emissive', word }).move(0, y0, 0);
    for (const y of [y0 - r * 0.1, y0 + h]) g.cyl(r * 0.5, r * 0.5, r * 0.16, { sides: 12, color: B.black, kind: 'wood', word }).move(0, y, 0);
    g.tube([[0, 0, 0], [0, -cord, 0]], 0.012, { sides: 4, color: B.black, line: 'thin', word });
    g.cone(r * 0.12, r * 0.7, { sides: 5, color: B.red, kind: 'cloth', word }).swayUp(0.3).rotZ(Math.PI).move(0, y0 - r * 0.1, 0);
  }, lineOf(o));
  return built(part, { lights: o.lit === false ? [] : [{ at: [0, y0 + h / 2, 0], r: r * 7 }], faces: { front: { at: [0, y0 + h / 2, r * 1.01], normal: [0, 0, 1], up: [0, 1, 0], w: r * 1.2, h: h * 0.7 } } });
}
/** Lanterns on a cord between two points. */
export function lanternLine(g: Geo, a: V3, b: V3, o: PropOpts & { n?: number; r?: number; sag?: number; colors?: readonly Col[]; lit?: boolean; shape?: 'round' | 'tall' } = {}): Built {
  const n = o.n ?? 6, m = 20, pts = hang(a, b, o.sag ?? 0.5, m), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), out: Built = built(null as never);
  out.part = g.group(() => {
    g.tube(pts, 0.016, { sides: 4, color: palOf(o).built.black, kind: 'cloth', line: 'thin', word: o.word ?? 0 });
    for (let i = 0; i < n; i++) { const p = pts[Math.round(((i + 0.5) / n) * m)], l = paperLantern(g, { ...o, ...(o.colors ? { color: o.colors[i % o.colors.length] } : {}) }); l.part.rotY(yaw).move(p[0], p[1], p[2]); for (const q of l.lights) out.lights.push({ ...q, at: [p[0], p[1] + q.at[1], p[2]] }); const f = l.faces.front; out.faces['l' + i] = { ...f, at: [p[0] + Math.sin(yaw) * f.at[2], p[1] + f.at[1], p[2] + Math.cos(yaw) * f.at[2]], normal: [Math.sin(yaw), 0, Math.cos(yaw)] }; }
  });
  return out;
}
