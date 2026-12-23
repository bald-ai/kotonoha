/** Things of the lantern town: knife switch, sliding gate, the little hut, sled, parcels, cart, sign boards with sockets for lamps. And the stone that takes tiles (Act IV). */
import { INK, PIGMENT as C } from '../../core/look-palette';
import { Geo, TAU, circle, hash3, mix, type Col, type V2, type V3 } from '../geo';
import { built, lineOf, palOf, type Built, type PropOpts } from './common';
import { snowOn } from './houses';
import { sweptRoof } from './shrine';

/** A dark board with a brass rim for a sign made of lamps, back at z = 0. cells = how many letters: at.l0 ..., faces.l0 ... `hang: true` = on two chains from the origin, otherwise its middle is the origin. */
export function lampBoard(g: Geo, o: PropOpts & { cells?: number; size?: number; hang?: boolean; snow?: number } = {}): Built {
  const n = o.cells ?? 3, S = o.size ?? 0.46, W = n * S * 1.04 + 0.22, H = S * 1.22, y = o.hang ? -H / 2 - 0.32 : 0, word = o.word ?? 0, brass = { kind: 'metal' as const, word, color: C.goldLeaf }, at: Record<string, V3> = {}, faces: Built['faces'] = {};
  const part = g.group(() => {
    g.box(W, H, 0.1, { ...brass, bevel: 0.025 }).move(0, y - H / 2, 0.05); g.box(W - 0.09, H - 0.09, 0.03, { kind: 'matte', word, color: palOf(o).built.slate }).move(0, y - H / 2 + 0.045, 0.1);
    if (o.hang) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.tube(circle(0.04, 7).map(([a, b]) => (i & 1 ? [s * W * 0.36 + a * 0.6, y + H / 2 + 0.03 + i * 0.075 + b, 0.05] : [s * W * 0.36, y + H / 2 + 0.03 + i * 0.075 + b, 0.05 + a * 0.6]) as V3), 0.009, { closed: true, sides: 3, ...brass, color: INK.sumi, line: 'thin' });
    if (o.snow) snowOn(g, (u, v) => [(u - 0.5) * W, y + H / 2, 0.1 - v * 0.1], [0, 1, 0], o.snow, { nu: 6, nv: 1, word, hang: o.snow * 0.4 });
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * S * 1.04; at['l' + i] = [x, y, 0.12]; faces['l' + i] = { at: [x, y, 0.125], normal: [0, 0, 1], up: [0, 1, 0], w: S * 0.94, h: S * 0.94 }; }
  }, lineOf(o));
  faces.front = { at: [0, y, 0.12], normal: [0, 0, 1], up: [0, 1, 0], w: W - 0.12, h: H - 0.12 };
  return built(part, { faces, at });
}
/** A big knife switch on a pole. Its blade is `knife` (a prop of its own: hang it at at.pivot, up = off, turn it down by about 100 degrees). */
export function knifeSwitch(g: Geo, o: PropOpts & { height?: number } = {}): Built {
  const H = o.height ?? 1.25, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, cu = { kind: 'metal' as const, word, color: mix(C.ochre, C.vermilionDeep, 0.3) };
  const part = g.group(() => { g.box(0.14, H + 0.2, 0.14, { ...w, color: B.wood2, bevel: 0.015 }).move(0, -0.12, -0.06); g.box(0.52, 0.72, 0.07, { ...w, color: mix(B.wood2, INK.sumi, 0.4), bevel: 0.02 }).move(0, H - 0.36, 0.04); g.box(0.56, 0.05, 0.12, { kind: 'metal', word, color: C.goldLeaf, bevel: 0.012 }).move(0, H + 0.36, 0.05); for (const s of [-1, 1]) for (const [y, h] of [[-0.18, 0.12], [0.16, 0.16]] as const) g.box(0.035, h, 0.1, { ...cu, bevel: 0.008 }).move(s * 0.13, H + y, 0.11); for (const s of [-1, 1]) g.tube([[s * 0.13, H + 0.36, 0], [s * 0.16, H + 0.62, -0.05], [s * 0.1, H + 0.75, -0.1]], 0.018, { sides: 5, kind: 'cloth', word, color: INK.sumi, line: 'thin' }); }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: 0.22 }], at: { pivot: [0, H - 0.12, 0.15], front: [0, 0, 0.95] } });
}
export function knife(g: Geo, o: PropOpts = {}): Built {
  const word = o.word ?? 0, cu = { kind: 'metal' as const, word, color: mix(C.ochre, C.vermilionDeep, 0.3) };
  const part = g.group(() => { for (const s of [-1, 1]) g.box(0.026, 0.42, 0.055, { ...cu, bevel: 0.006 }).move(s * 0.13, 0, 0); g.box(0.34, 0.07, 0.07, { kind: 'wood', word, color: INK.sumi, bevel: 0.015 }).move(0, 0.4, 0); g.cyl(0.035, 0.045, 0.24, { kind: 'wood', word, color: C.vermilion, sides: 10, bevel: 0.012 }).move(0, 0.46, 0); }, lineOf(o));
  return built(part, { at: { grip: [0, 0.6, 0] } });
}
/** Frame and rail of a tall sliding gate, opening `width` wide. The leaf (`slideLeaf`) runs to the right. faces.sign over it; at.leaf = where it stands when shut, at.open = when open */
export function slideGate(g: Geo, o: PropOpts & { width?: number; height?: number; snow?: number } = {}): Built {
  const W = o.width ?? 1.9, H = o.height ?? 2.9, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood2 }, iron = { kind: 'metal' as const, word, color: INK.sumi };
  const part = g.group(() => {
    for (const x of [-W / 2 - 0.13, W / 2 + 0.13, W * 1.5 + 0.35]) g.box(0.24, H + (x > W ? -0.3 : 0.2), 0.26, { ...w, bevel: 0.02 }).move(x, -0.1, -0.06); g.box(W * 2 + 0.9, 0.2, 0.3, { ...w, bevel: 0.025 }).move(W / 2 + 0.12, H - 0.02, -0.04); g.box(W * 2 + 0.7, 0.05, 0.08, iron).move(W / 2 + 0.1, H - 0.12, 0.16); g.box(W * 2 + 0.6, 0.04, 0.1, iron).move(W / 2 + 0.1, 0.0, 0.16);
    const top: V2[] = [[0.42, H + 0.24], [0.2, H + 0.44], [0, H + 0.56], [-0.2, H + 0.44], [-0.42, H + 0.24]]; g.group(() => sweptRoof(g, top, W + 0.55, 0.08, { color: B.roof, word, lift: 0.05 })).move(W / 2 + 0.12, 0, -0.04); if (o.snow) g.group(() => snowOn(g, (u, v) => { const t = v * 2 - 1; return [(u - 0.5) * (W * 2 + 1.16), H + 0.56 - 0.34 * Math.abs(t) ** 1.1, -t * 0.44]; }, [0, 1, 0], o.snow!, { nu: 12, nv: 4, word })).move(W / 2 + 0.12, 0, -0.04);
  }, lineOf(o));
  return built(part, { block: [{ x: -W / 2 - 0.13, z: 0, r: 0.2 }, { x: W / 2 + 0.13, z: 0, r: 0.2 }, { x: W * 1.5 + 0.35, z: 0, r: 0.2 }], faces: { sign: { at: [0, H * 0.62, 0.3], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.9, h: 0.5 } }, at: { leaf: [0, 0.06, 0.16], open: [W + 0.26, 0.06, 0.16], through: [0, 0, 0], front: [0, 0, 1.5] } });
}
/** The leaf of a sliding gate on two iron wheels, middle of its foot at the origin. */
export function slideLeaf(g: Geo, o: PropOpts & { width?: number; height?: number } = {}): Built {
  const W = o.width ?? 2.02, H = o.height ?? 2.7, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, n = 8;
  const part = g.group(() => { for (let i = 0; i < n; i++) g.box(W / n - 0.012, H - 0.14, 0.05, { ...w, color: mix(B.wood, B.grey, 0.25 + 0.35 * hash3(i, 1, 1, 9)), line: 'thin' }).move(((i + 0.5) / n - 0.5) * W, 0.1, 0); for (const y of [0.16, H * 0.46, H - 0.2]) g.box(W, 0.13, 0.05, { ...w, color: B.wood2, bevel: 0.012 }).move(0, y, 0.045); g.beam([-W / 2 + 0.08, 0.3, 0.045], [W / 2 - 0.08, H * 0.46, 0.045], 0.1, 0.045, { ...w, color: B.wood2, line: 'thin' }); for (const s of [-1, 1]) g.cyl(0.11, 0.11, 0.06, { kind: 'metal', word, color: INK.sumi, sides: 14 }).rotX(Math.PI / 2).move(s * W * 0.36, 0.11, 0.02); g.box(0.06, 0.42, 0.07, { kind: 'metal', word, color: C.goldLeaf, bevel: 0.015 }).move(-W / 2 + 0.16, H * 0.36, 0.06); }, lineOf(o));
  return built(part, { at: { grip: [-W / 2 + 0.16, H * 0.43, 0.12] } });
}
/** A narrow wooden hut with a heart cut into its door. `glow` = the channel of the light behind the heart. faces.sign over the door */
export function outhouse(g: Geo, o: PropOpts & { glow?: number; lit?: boolean; snow?: number } = {}): Built {
  const W = 1.35, D = 1.3, H = 2.15, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, z = D / 2, heart: V2[] = Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * TAU; return [0.0072 * 16 * Math.sin(t) ** 3, 0.0072 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as const; }).reverse();
  const part = g.group(() => {
    g.box(W + 0.1, 0.14, D + 0.1, { kind: 'stone', word, color: palOf(o).ground.stone2, bevel: 0.02 }).move(0, -0.05, 0); g.box(W, H, D, { ...w, color: B.wood, bevel: 0.02 }).move(0, 0.05, 0).shade(0.75, 1); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) g.box(0.014, H - 0.1, 0.014, { ...w, color: B.wood2, line: 'thin' }).move(s * W / 2, 0.08, -D / 2 + (i * D) / 6);
    g.box(0.86, 1.78, 0.05, { ...w, color: mix(B.wood, B.straw, 0.25), bevel: 0.012 }).move(0, 0.12, z + 0.02); for (let i = 1; i < 4; i++) g.box(0.012, 1.74, 0.012, { ...w, color: B.wood2, line: 'thin' }).move(-0.43 + i * 0.215, 0.14, z + 0.045); for (const s of [-1, 1]) g.box(0.09, 1.9, 0.08, { ...w, color: B.wood2 }).move(s * 0.49, 0.08, z + 0.02); g.box(1.07, 0.1, 0.08, { ...w, color: B.wood2 }).move(0, 1.92, z + 0.02);
    g.plate(heart, 0.02, { kind: o.lit === false ? 'ink' : 'emissive', word: o.glow ?? word, color: o.lit === false ? INK.sumi : C.lantern }).move(0, 1.42, z + 0.055); g.sphere(0.03, { seg: 7, kind: 'metal', word, color: C.goldLeaf }).move(0.33, 0.98, z + 0.07);
    const X = W / 2 + 0.28, roof = (u: number, v: number): V3 => [(u - 0.5) * 2 * X, H + 0.1 + 0.42 * (1 - v), z + 0.32 - v * (D + 0.6)]; g.sheet(2, 2, (u, v) => { const p = roof(u, v); return [p[0], p[1], p[2]]; }, { kind: 'roof', word, color: B.roof }); g.sheet(2, 1, (u, v) => { const p = roof(u, 1 - v); return [p[0], p[1] - 0.09, p[2]]; }, { ...w, color: B.wood2, shade: 0.5 }); g.box(X * 2 + 0.02, 0.1, 0.05, { ...w, color: B.wood2 }).move(0, H + 0.43, z + 0.32); for (const s of [-1, 1]) g.poly([[s * W / 2, H + 0.04, z], [s * W / 2, H + 0.04, -z], [s * W / 2, H + 0.44, z]].map((q) => q as unknown as V3), { ...w, color: B.wood, double: true }); if (o.snow) snowOn(g, roof, [0, 0.95, 0.3], o.snow, { nu: 7, nv: 4, word });
  }, lineOf(o));
  return built(part, { block: [[[-W / 2, -z], [W / 2, -z], [W / 2, z + 0.1], [-W / 2, z + 0.1]]], faces: { sign: { at: [0, H + 0.02, z + 0.36], normal: [0, 0, 1], up: [0, 1, 0], w: 1.2, h: 0.4 } }, at: { heart: [0, 1.42, z + 0.1], door: [0, 0.1, z + 0.4], front: [0, 0, z + 1] } });
}
/** A parcel tied with string. faces.label (front), faces.top */
export function parcel(g: Geo, o: PropOpts & { w?: number; h?: number; d?: number; color?: Col; string?: Col } = {}): Built {
  const W = o.w ?? 0.5, H = o.h ?? 0.4, D = o.d ?? 0.4, word = o.word ?? 0, st = o.string ?? C.vermilion;
  const part = g.group(() => { g.box(W, H, D, { kind: 'paper', word, color: o.color ?? mix(C.sand, C.earth, 0.25), bevel: 0.015 }); g.box(0.03, H + 0.012, D + 0.012, { kind: 'cloth', word, color: st, line: 'thin' }).move(-W * 0.27, -0.004, 0); g.box(W + 0.012, H + 0.012, 0.03, { kind: 'cloth', word, color: st, line: 'thin' }).move(0, -0.004, -D * 0.05); for (const s of [-1, 1]) g.tube([[-W * 0.27, H, -D * 0.05], [-W * 0.27 + s * 0.09, H + 0.09, -D * 0.05 + 0.02], [-W * 0.27 + s * 0.13, H + 0.02, -D * 0.05 + 0.05], [-W * 0.27, H + 0.005, -D * 0.05]], 0.012, { sides: 4, kind: 'cloth', word, color: st, line: 'thin' }); }, lineOf(o));
  return built(part, { block: [], faces: { label: { at: [W * 0.12, H * 0.5, D / 2 + 0.006], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.56, h: H * 0.66 }, top: { at: [W * 0.12, H + 0.006, D * 0.18], normal: [0, 1, 0], up: [0, 0, -1], w: W * 0.5, h: D * 0.5 } } });
}
/** A sled with curled runners, pulled along +X. at.load = where parcels go, at.rope = where the rope is tied */
export function sled(g: Geo, o: PropOpts & { length?: number } = {}): Built {
  const L = o.length ?? 1.7, W = 0.72, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word };
  const part = g.group(() => { for (const s of [-1, 1]) { g.tube([[-L / 2, 0.05, 0], [L * 0.2, 0.04, 0], [L * 0.44, 0.1, 0], [L * 0.6, 0.3, 0], [L * 0.52, 0.47, 0], [L * 0.42, 0.42, 0]].map(([x, y]) => [x, y, s * W * 0.42] as const), 0.035, { ...w, sides: 7, color: C.vermilionDeep }); for (const x of [-0.32, 0.05, 0.36]) g.box(0.06, 0.24, 0.05, { ...w, color: B.wood2 }).move(x * L, 0.05, s * W * 0.42); } for (let i = 0; i < 5; i++) g.box(L * 0.92, 0.035, W / 5 - 0.012, { ...w, color: mix(B.wood, B.grey, 0.2 + 0.3 * hash3(i, 1, 1, 5)), bevel: 0.008, line: 'thin' }).move(-0.02, 0.28, (i - 2) * (W / 5)); g.tube([[L * 0.52, 0.42, -W * 0.42], [L * 0.55, 0.44, 0], [L * 0.52, 0.42, W * 0.42]], 0.025, { ...w, sides: 5, color: B.wood2 }); }, lineOf(o));
  return built(part, { block: [[[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]], at: { load: [0, 0.315, 0], rope: [L * 0.56, 0.44, 0] } });
}
/** A two-wheeled stall under a striped cloth. faces.sign (over the counter), faces.board (the front), at.counter, at.keeper */
export function cart(g: Geo, o: PropOpts & { width?: number; cloth?: Col; snow?: number; lit?: boolean } = {}): Built {
  const W = o.width ?? 2.3, D = 1.15, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, y = 0.95, H = 2.3, col = o.cloth ?? C.vermilionDeep, z = D / 2;
  const part = g.group(() => {
    g.box(W, 0.62, D, { ...w, color: B.wood, bevel: 0.02 }).move(0, 0.32, 0).shade(0.7, 1); g.box(W + 0.2, 0.07, D + 0.24, { ...w, color: mix(B.wood, B.straw, 0.35), bevel: 0.015 }).move(0, y - 0.03, 0); for (const x of [-1, 1]) for (const q of [-1, 1]) g.box(0.07, H - 0.3, 0.07, { ...w, color: B.wood2 }).move(x * (W / 2 - 0.05), 0.3, q * (z - 0.05));
    for (const s of [-1, 1]) { g.lathe([[0, -0.03], [0.09, -0.05], [0.09, 0.05], [0, 0.03]], { ...w, sides: 10, color: B.wood2 }).rotZ(Math.PI / 2).move(s * (W / 2 + 0.08), 0.4, 0); g.tube(circle(0.38, 18).map(([a, b]) => [s * (W / 2 + 0.08), 0.4 + a, b] as const), 0.035, { closed: true, sides: 6, ...w, color: B.wood2 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; g.rod([s * (W / 2 + 0.08), 0.4 + Math.cos(a) * 0.36, Math.sin(a) * 0.36], [s * (W / 2 + 0.08), 0.4 - Math.cos(a) * 0.36, -Math.sin(a) * 0.36], 0.018, { ...w, sides: 5, color: B.wood, line: 'thin' }); } }
    const n = 8, roof = (u: number, v: number): V3 => [(u - 0.5) * (W + 0.5), H + 0.34 - 0.5 * Math.abs(v * 2 - 1) ** 1.3 - (Math.abs(v * 2 - 1) > 0.98 ? 0.02 : 0), (0.5 - v) * (D + 0.7)]; for (let i = 0; i < n; i++) g.sheet(1, 6, (u, v) => roof((i + u) / n, v), { double: true, kind: 'cloth', word, color: i & 1 ? C.gofun : col, line: 'thin' }); for (let i = 0; i < n; i++) for (const q of [0, 1]) { const a = roof(i / n, q), b = roof((i + 1) / n, q); g.poly([[a[0], a[1], a[2]], [(a[0] + b[0]) / 2, a[1] - 0.2, a[2]], [b[0], b[1], b[2]]], { double: true, kind: 'cloth', word, color: i & 1 ? C.gofun : col, line: 'thin' }); } if (o.snow) snowOn(g, roof, [0, 1, 0], o.snow, { nu: 8, nv: 7, word });
  }, lineOf(o));
  return built(part, { block: [[[-W / 2 - 0.12, -z - 0.1], [W / 2 + 0.12, -z - 0.1], [W / 2 + 0.12, z + 0.12], [-W / 2 - 0.12, z + 0.12]]], lights: o.lit === false ? [] : [{ at: [0, 1.85, 0.3], r: 2.6 }], faces: { sign: { at: [0, H - 0.3, z + 0.32], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.8, h: 0.42 }, board: { at: [0, 0.63, z + 0.012], normal: [0, 0, 1], up: [0, 1, 0], w: W * 0.8, h: 0.5 } }, at: { counter: [0, y + 0.04, 0.15], keeper: [0, 0, -z - 0.45], front: [0, 0, z + 0.9] } });
}

/** One piece of a sentence stone, top to bottom: writing cut into it (n = how many signs) or a recess for a tile. */
export type StonePart = { text: number } | { slot: 'round' | 'long' | 'square'; n?: number };
/**
 * A tall stone that says a sentence from top to bottom. Written parts: faces.t0, t1 ... in the order given. Recesses: faces.s0, s1 ... (hollow, 5 cm deep).
 * `tileFor(shape)` makes the piece that fits.
 */
export function sentenceStone(g: Geo, o: PropOpts & { parts: readonly StonePart[]; size?: number; lean?: number }): Built {
  const S = o.size ?? 0.42, P = palOf(o), G = P.ground, word = o.word ?? 0, faces: Built['faces'] = {}, len = (p: StonePart) => ('text' in p ? p.text * S * 1.04 : p.slot === 'long' ? (p.n ?? 3) * S * 0.98 + 0.12 : S * 1.28) + 0.09, total = o.parts.reduce((q, p) => q + len(p), 0), W = S * 2, H = total + 0.62, D = 0.4, seed = o.seed ?? 2, j = (k: number) => (hash3(k, 3, 1, seed) - 0.5) * 0.09, holes: V2[][] = [], zf = D / 2;
  let y = H - 0.36; const where = o.parts.map((p) => { const h = len(p), c = y - h / 2; y -= h; return { p, c, h: h - 0.09 }; });
  for (const q of where) if ('slot' in q.p) holes.push(outlineOf(q.p.slot, S, q.p.n ?? 3).map(([x, v]) => [x, q.c + v] as const));
  const part = g.group(() => {
    const out: V2[] = [[-W * 0.62, -0.1], [W * 0.62, -0.1], [W * 0.6 + j(1), H * 0.4], [W * 0.56 + j(2), H * 0.86], [W * 0.3, H * 0.985], [-W * 0.16, H], [-W * 0.5 + j(3), H * 0.93], [-W * 0.61 + j(4), H * 0.45]], face: V2[] = out.map(([x, v]) => [x * 0.84, H * 0.5 + (v - H * 0.5) * 0.93] as const);
    g.plate(out, D, { kind: 'stone', word, color: G.stone, bevel: 0.05, crease: 34 }).shade(0.68, 1); g.plate(face, 0.06, { kind: 'matte', word, color: P.built.slate, bevel: 0.012, holes }).move(0, 0, zf + 0.022);
    for (const h of holes) g.plate(h, 0.012, { kind: 'matte', word, color: mix(P.built.slate, P.built.paper, 0.32), line: 'thin' }).move(0, 0, zf + 0.004);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + hash3(i, 1, 2, seed), s = 0.1 + 0.11 * hash3(i, 2, 2, seed); g.ico(s, 1, { kind: 'stone', word, line: 'thin', color: mix(G.stone2, G.moss, hash3(i, 3, 2, seed) * 0.7) }).noise(s * 0.3, 5, i).scale(1.25, 0.62, 1).smooth(38).move(Math.sin(a) * W * 0.68, s * 0.2, Math.cos(a) * 0.36); }
  }, lineOf(o)); let t = 0, s = 0;
  for (const q of where) faces['text' in q.p ? 't' + t++ : 's' + s++] = { at: [0, q.c, zf + ('text' in q.p ? 0.056 : 0.014)], normal: [0, 0, 1], up: [0, 1, 0], w: 'text' in q.p ? S : S * 1.05, h: q.h };
  return built(part, { block: [[[-W * 0.64, -D * 0.7], [W * 0.64, -D * 0.7], [W * 0.64, D * 0.8], [-W * 0.64, D * 0.8]]], faces, at: { front: [0, 0, 1.3], top: [0, H, 0] } });
}
function outlineOf(shape: 'round' | 'long' | 'square', S: number, n: number): V2[] {
  if (shape === 'round') return Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU; return [Math.cos(a) * S * 0.64, Math.sin(a) * S * 0.64] as const; });
  const w = S * 0.6, h = shape === 'square' ? S * 0.6 : (n * S * 0.98) / 2 + 0.02, r = shape === 'square' ? 0.04 : w * 0.96, c: V2[] = []; for (const [x, y, a0] of [[w - r, h - r, 0], [-w + r, h - r, 1], [-w + r, -h + r, 2], [w - r, -h + r, 3]] as const) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * (Math.PI / 2); c.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return c;
}
/** A stone tile that fits the recess of a sentence stone, lying against z = 0 with its face towards +Z. faces.front */
export function tileFor(g: Geo, shape: 'round' | 'long' | 'square', o: PropOpts & { size?: number; n?: number } = {}): Built {
  const S = o.size ?? 0.42, n = o.n ?? 3, k = 0.94, word = o.word ?? 0, part = g.plate(outlineOf(shape, S, n).map(([x, y]) => [x * k, y * k] as const), 0.09, { kind: 'stone', word, color: palOf(o).ground.stone, bevel: 0.022, crease: 40, ...lineOf(o) }).move(0, 0, 0.045);
  return built(part, { faces: { front: { at: [0, 0, 0.094], normal: [0, 0, 1], up: [0, 1, 0], w: S, h: shape === 'long' ? n * S * 0.98 : S } } });
}

