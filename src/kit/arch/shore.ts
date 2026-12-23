/** Things at the water's edge: pier, bridge posts, mooring stone, boats, raft, umbrellas. All of them old and used. */
import { PIGMENT as C } from '../../core/look-palette';
import { Geo, TAU, circle, clamp, hash3, lerp, mix, smoothstep, type Col, type Part, type V2, type V3 } from '../geo';
import { bar, built, lineOf, palOf, type Built, type PropOpts } from './common';
import { signStone } from './stones';

export interface PierOpts extends PropOpts {
  /** From the shore outwards. Default 9. */
  length?: number;
  /** Default 1.8. */
  width?: number;
  /** How far the posts reach below the deck. Default 2.2. */
  depth?: number;
  /** Share of planks that are broken off short, 0..1. Default 0.08. */
  worn?: number;
  /** Rope wound round the last posts. Default true. */
  rope?: boolean;
}
/** A long pier on posts. It begins at the origin and runs out along +Z; the deck is 0.12 above the shore. at.shore, at.end, at.postL, at.postR. */
export function pier(g: Geo, o: PierOpts = {}): Built {
  const L = o.length ?? 9, W = o.width ?? 1.8, B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 11, y = 0.12, dep = o.depth ?? 2.2, worn = o.worn ?? 0.08, w = { kind: 'wood' as const, word }, h = (i: number, k: number) => hash3(i, k, 17, seed);
  const part = g.group(() => {
    for (const s of [-1, 1]) g.beam([s * W * 0.34, y - 0.15, -0.3], [s * W * 0.34, y - 0.17, L - 0.1], 0.14, 0.16, { ...w, color: B.wood2 });
    const n = Math.round(L / 0.27), d = L / n;
    for (let i = 0; i < n; i++) {
      const short = h(i, 1) < worn && i > 1 && i < n - 2, a = -W / 2 - 0.05 * h(i, 2), b = W / 2 + 0.05 * h(i, 3), cut = short ? 0.35 + 0.3 * h(i, 4) : 0, x0 = short && h(i, 5) < 0.5 ? a + cut : a, x1 = short && x0 === a ? b - cut : b;
      g.box(x1 - x0, 0.055, d - 0.022 - 0.025 * h(i, 6), { ...w, color: mix(mix(B.grey, B.wood, 0.25 + 0.5 * h(i, 7)), B.wood2, 0.25 * h(i, 8)), bevel: 0.012 }).rotY((h(i, 9) - 0.5) * 0.035).rotZ((h(i, 10) - 0.5) * 0.018).move((x0 + x1) / 2, y - 0.055 + 0.02 * (h(i, 11) - 0.5), (i + 0.5) * d);
    }
    const m = Math.max(2, Math.round(L / 2.3));
    for (let i = 0; i <= m; i++) for (const s of [-1, 1]) {
      const z = lerp(0.25, L - 0.22, i / m), end = i === m, tall = end || (i % 2 === 0 && s < 0 && i > 0), top = tall ? 0.62 + 0.1 * h(i, 20 + s) : 0.02, x = s * (W / 2 + 0.03);
      g.rod([x + s * 0.06, -dep, z], [x + (h(i, 22 + s) - 0.5) * 0.05, y + top, z], 0.095, { r1: 0.085, ...w, sides: 8, color: B.wood2, bevel: 0.015 }).shade(0.55, 1);
      if (end && o.rope !== false) for (let k = 0; k < 3; k++) g.tube(circle(0.112, 9).map(([a, b]) => [x + a, y + 0.33 + k * 0.045 + 0.012 * a, z + b] as const), 0.026, { sides: 5, closed: true, color: B.rope, kind: 'cloth', line: 'thin', word });
      if (s > 0 && i > 0) g.beam([-W / 2, y - 0.75, z], [W / 2, y - 0.42, z], 0.07, 0.09, { ...w, color: B.wood2, line: 'thin' });
    }
  }, lineOf(o));
  return built(part, { walk: [{ nav: [[0, 0, -0.55], [0, y, 0.05], [0, y, L * 0.5], [0, y, L - 0.12]], width: W - 0.35 }], at: { shore: [0, 0, -0.5], end: [0, y, L - 0.6], postL: [-W / 2 - 0.03, y + 0.6, L - 0.22], postR: [W / 2 + 0.03, y + 0.6, L - 0.22] } });
}

/** The onion on top of a bridge post. */
export function onion(g: Geo, r: number, color: Col, word = 0, kind: 'gold' | 'metal' = 'metal'): Part {
  return g.lathe([[0.72, 0], [0.8, 0.04], [0.8, 0.2], [0.72, 0.26], [0.42, 0.42], [0.42, 0.56], [0.78, 0.9], [0.84, 1.16], [0.7, 1.5], [0.36, 1.86], [0, 2.2]].map(([a, b]) => [a * r, b * r] as const), { sides: 12, crease: 50, color, kind, word });
}
/** One thick post of a bridge that is no longer there (or not yet). at.top, at.rope. rail: a broken piece of railing still sticks out to one side. */
export function bridgePost(g: Geo, o: PropOpts & { height?: number; r?: number; style?: 'red' | 'old'; /** 1 = towards +X, -1 = towards -X, 0 = none */ rail?: -1 | 0 | 1; /** below the ground. Default 0.6 */ depth?: number } = {}): Built {
  const H = o.height ?? 1.3, r = o.r ?? 0.15, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, main = o.style === 'old' ? mix(B.red, B.grey, 0.55) : B.red, bronze = mix(C.malachite, C.slate, 0.45), s = o.rail ?? 0, dep = o.depth ?? 0.6;
  const part = g.group(() => {
    g.cyl(r * 1.04, r, H + dep, { ...w, sides: 12, rings: 3, color: main, bevel: 0.02 }).move(0, -dep, 0).shade(0.6, 1);
    g.cyl(r * 1.14, r * 1.12, 0.16, { ...w, sides: 12, color: B.black, bevel: 0.02 }).move(0, -0.02, 0);
    g.cyl(r * 1.1, r * 1.1, 0.045, { kind: 'metal', word, sides: 12, color: bronze }).move(0, H - 0.2, 0);
    onion(g, r * 1.28, bronze, word).move(0, H - 0.02, 0);
    if (s) for (const [y, len, t] of [[H * 0.76, 0.62, 0.05], [H * 0.42, 0.34, 0.04]] as const) { g.tube([[0, y, 0], [s * (r + len * 0.55), y + 0.03, 0], [s * (r + len), y + 0.02, 0.02]], (k) => t * (1 - 0.12 * k), { ...w, sides: 7, color: main }); g.cone(t * 0.8, 0.16, { ...w, sides: 5, color: B.wood }).rotZ(-s * Math.PI / 2).move(s * (r + len - 0.01), y + 0.015, 0.02); }
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: r + 0.05 }], at: { top: [0, H + r * 2.6, 0], rope: [0, H * 0.78, r], front: [0, 0, 0.9] } });
}
/** An old stone that boats are tied to: leaning, a rope round its waist and a coil at its foot. faces.front for a sign. */
export function mooringStone(g: Geo, o: PropOpts & { height?: number; coil?: boolean } = {}): Built {
  const H = o.height ?? 1.35, B = palOf(o).built, word = o.word ?? 0; let s = built(null as never);
  const part = g.group(() => {
    s = signStone(g, { ...o, height: H, shape: 'tall', width: H * 0.5, depth: H * 0.3, lean: 0.05, seed: o.seed ?? 3 });
    const ring = (y: number, k: number): V3[] => circle(H * 0.285 * k, 16, H * 0.19 * k).map(([a, b]) => [a, y + 0.05 * a, b] as const);
    for (let i = 0; i < 2; i++) g.tube(ring(H * (0.15 + 0.035 * i), 1), 0.028, { sides: 5, closed: true, color: B.rope, kind: 'cloth', line: 'thin', word });
    if (o.coil !== false) { const q: V3[] = Array.from({ length: 44 }, (_, i) => { const t = i / 43, a = t * TAU * 3.2, r = 0.26 - 0.13 * t; return [H * 0.42 + Math.cos(a) * r, 0.03 + 0.05 * t, H * 0.2 + Math.sin(a) * r * 0.9] as const; }); g.tube([[H * 0.27, H * 0.17, 0.02], [H * 0.34, H * 0.1, H * 0.12], ...q], 0.026, { sides: 5, color: B.rope, kind: 'cloth', line: 'thin', word }); }
  }, lineOf(o));
  return { ...s, part };
}

export interface HullOpts extends PropOpts {
  /** Default 4.6. */ length?: number; /** At its widest. Default 1.15. */ width?: number;
  /** Side height amidships. Default 0.4. */ height?: number;
  /** How much bow and stern rise. Default 0.32. */ sheer?: number;
  /** Width of the bow, as a share. Default 0.16 (sharp); 0.7 = a blunt punt. */ bow?: number; /** Same for the stern. Default 0.62. */ stern?: number;
  color?: Col; inside?: Col; /** Below the water line. Default 0.18. */ draft?: number;
}
/** A flat-bottomed wooden boat of broad planks, open on top, bow towards +Z, water line at y = 0. Give it size and character, add the rest yourself. */
export function hull(g: Geo, o: HullOpts = {}): Built & { /** inner half width at t (0 = stern, 1 = bow) */ half: (t: number) => number; rim: (t: number, side: number) => V3 } {
  const L = o.length ?? 4.6, W = o.width ?? 1.15, H = o.height ?? 0.4, sh = o.sheer ?? 0.32, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, col = o.color ?? B.wood, ins = o.inside ?? mix(B.wood, B.grey, 0.5), draft = o.draft ?? 0.18, n = 14, th = 0.045;
  const wide = (t: number) => { const a = lerp(o.stern ?? 0.62, 1, smoothstep(0, 0.42, t)), b = lerp(1, o.bow ?? 0.16, Math.pow(clamp((t - 0.45) / 0.55, 0, 1), 1.9)); return Math.min(a, b) * W / 2; };
  const keel = (t: number) => -draft + sh * 0.75 * Math.pow(Math.abs(t - 0.42) / 0.58, 2.4), rimY = (t: number) => -draft + H + 0.12 + sh * Math.pow(Math.abs(t - 0.42) / 0.58, 2), Z = (t: number) => (t - 0.5) * L;
  // One section, from the keel to the gunwale: bottom edge, knuckle, rim. inn = inner skin.
  const P = (t: number, k: number, side: number, inn: number): V3 => { const hw = wide(t), y0 = keel(t) + inn * th, y1 = rimY(t), q = [[0, y0], [hw * 0.72 - inn * th, y0], [hw * 0.94 - inn * th, lerp(y0, y1, 0.52)], [hw - inn * th, y1]][k]; return [side * q[0], q[1], Z(t) + (k === 3 ? 0.12 : k === 2 ? 0.06 : 0) * (t > 0.5 ? (t - 0.5) * 2 : (t - 0.5) * 1.2)]; };
  const part = g.group(() => {
    for (const inn of [0, 1]) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { // three broad planks a side
      const s = g.begin({ ...w, color: inn ? (k ? ins : mix(ins, B.wood2, 0.25)) : mix(col, B.wood2, k === 1 ? 0.25 : k === 0 ? 0.5 : 0), shade: inn ? (k ? 0.8 : 0.62) : k === 0 ? 0.5 : 1 }); let a = -1, b = -1;
      for (let i = 0; i <= n; i++) { const t = i / n, p = P(t, k, side, inn), q = P(t, k + 1, side, inn), c = g.v(...p, k * 0.3, t * L), d = g.v(...q, k * 0.3 + 0.3, t * L); if (i) { if ((side > 0) !== !!inn) g.q(a, b, d, c); else g.q(a, c, d, b); } a = c; b = d; }
      g.end(s);
    }
    for (const t of [0, 1]) for (const inn of [0, 1]) { const e = [3, 2, 1].map((k) => P(t, k, -1, inn)).concat([1, 2, 3].map((k) => P(t, k, 1, inn))); g.poly((t === 1) !== !!inn ? e : e.reverse(), { ...w, color: inn ? ins : col }); }
    for (const side of [-1, 1]) bar(g, Array.from({ length: n + 1 }, (_, i) => { const p = P(i / n, 3, side, 0.5); return [p[0], p[1] + 0.012, p[2]] as const; }), 0.075, 0.05, { ...w, color: mix(col, B.wood2, 0.4) });
    for (const t of [0, 1]) { const a = P(t, 3, -1, 0.5), b = P(t, 3, 1, 0.5); g.beam([a[0] - 0.05, a[1] + 0.012, a[2]], [b[0] + 0.05, b[1] + 0.012, b[2]], 0.05, 0.1, { ...w, color: B.wood2 }); }
  }, lineOf(o));
  const y = keel(0.42) + th + 0.02;
  return { ...built(part, { walk: [{ nav: [[0, y + 0.02, Z(0.12)], [0, y, Z(0.45)], [0, y + 0.02, Z(0.8)]], width: Math.max(0.4, W * 0.55) }], at: { bow: [0, rimY(0.93), Z(0.93)], stern: [0, rimY(0.05), Z(0.05)], mid: [0, y, Z(0.45)] } }), half: (t) => wide(t) - th, rim: (t, side) => P(t, 3, side, 0.5) };
}
/** A small fishing punt: hull, two seats, a pole across it, a basket. at.seat, at.bow, at.stern. */
export function punt(g: Geo, o: HullOpts & { pole?: boolean; basket?: boolean } = {}): Built {
  const B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }; let h!: ReturnType<typeof hull>; const L = o.length ?? 4.2;
  const part = g.group(() => {
    h = hull(g, { length: L, width: 1.05, bow: 0.3, sheer: 0.36, ...o });
    for (const t of [0.24, 0.62]) { const a = h.rim(t, 1), q = h.half(t) * 0.97; g.box(q * 2, 0.045, 0.24, { ...w, color: mix(B.wood, B.grey, 0.35), bevel: 0.01 }).move(0, a[1] - 0.13, a[2]); }
    for (const [t, len] of [[0.9, 0.42], [0.06, 0.4]] as const) { const a = h.rim(t, 1), q = h.half(t); g.poly([[-q, a[1] - 0.03, a[2] + len / 2], [q, a[1] - 0.03, a[2] + len / 2], [h.half(t + (t > 0.5 ? -0.08 : 0.08)), a[1] - 0.06, a[2] - len / 2], [-h.half(t + (t > 0.5 ? -0.08 : 0.08)), a[1] - 0.06, a[2] - len / 2]], { ...w, color: mix(B.wood, B.wood2, 0.3) }); }
    if (o.pole !== false) { const a = h.rim(0.12, 1), b = h.rim(0.8, -1); g.rod([a[0] * 0.8, a[1] + 0.06, a[2] - 0.7], [b[0] * 0.9, b[1] + 0.05, b[2] + 0.6], 0.028, { ...w, sides: 6, color: C.willow }); }
    if (o.basket !== false) { const a = h.rim(0.42, 1); g.lathe([[0.12, 0], [0.2, 0.1], [0.19, 0.22], [0.11, 0.3], [0.13, 0.33], [0.1, 0.33], [0.09, 0.28], [0, 0.1]], { sides: 11, crease: 60, color: B.straw, kind: 'straw', word }).move(-0.12, a[1] - 0.42, a[2] + 0.1); }
  }, lineOf(o));
  const seat = h.rim(0.24, 1);
  return { ...built(part, { walk: h.walk, at: { ...h.at, seat: [0, seat[1] - 0.09, seat[2]] } }) };
}
/** Logs lashed together. Floats at the origin, the water line at y = 0. */
export function raft(g: Geo, o: PropOpts & { length?: number; width?: number } = {}): Built {
  const L = o.length ?? 3.2, W = o.width ?? 2.2, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, seed = o.seed ?? 4, n = Math.max(3, Math.round(W / 0.3)), r = W / n / 2, top = r * 0.9, h = (i: number, k: number) => hash3(i, k, 23, seed);
  const part = g.group(() => {
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * r * 2 - W / 2, a = L / 2 + 0.24 * (h(i, 1) - 0.4), b = L / 2 + 0.24 * (h(i, 2) - 0.4); g.rod([x, 0, -a], [x + 0.03 * (h(i, 3) - 0.5), 0.02 * (h(i, 4) - 0.5), b], r * 1.02, { r1: r * 0.94, ...w, sides: 9, color: mix(mix(B.wood, B.grey, 0.5 * h(i, 5)), B.wood2, 0.3 * h(i, 6)), bevel: 0.015 }); }
    for (const z of [-0.32, 0.32]) { g.rod([-W / 2 - 0.12, top + 0.06, z * L], [W / 2 + 0.12, top + 0.07, z * L], 0.06, { ...w, sides: 7, color: B.wood2 }); for (let i = 0; i < n; i += 2) { const x = (i + 0.5) * r * 2 - W / 2; for (const k of [-1, 1]) g.tube([[x - 0.09 * k, top - 0.03, z * L - 0.1], [x - 0.03 * k, top + 0.125, z * L - 0.03], [x + 0.03 * k, top + 0.125, z * L + 0.03], [x + 0.09 * k, top - 0.03, z * L + 0.1]], 0.02, { sides: 4, color: B.rope, kind: 'cloth', line: 'thin', word }); } }
  }, lineOf(o));
  return built(part, { walk: [{ nav: [[0, top, -L * 0.4], [0, top, L * 0.4]], width: W * 0.75 }], at: { deck: [0, top, 0] } });
}

export interface UmbrellaOpts extends PropOpts { /** Default 0.62. */ r?: number; color?: Col; /** The ring painted on it. Default bare paper. false = none */ ring?: Col | false; /** 0 = closed, 1 = open. Default 1. */ open?: number; /** Default 0.95. 0 = none */ handle?: number }
/** A paper umbrella on bamboo ribs, its tip at the origin and the handle hanging down along -Y. */
export function umbrella(g: Geo, o: UmbrellaOpts = {}): Built {
  const k = o.open ?? 1, R = o.r ?? 0.62, B = palOf(o).built, word = o.word ?? 0, col = o.color ?? C.vermilion, ring = o.ring === undefined ? B.paper : o.ring, n = 16, len = R * 1.16, a = lerp(0.06, 1.06, k), hd = o.handle ?? 0.95;
  const at = (t: number): V2 => [Math.sin(a * (0.94 + 0.1 * t)) * len * t, -Math.cos(a * (0.94 + 0.1 * t)) * len * t];
  const part = g.group(() => {
    const T = [0.04, 0.3, 0.52, 0.72, 1], face = (inn: boolean) => { for (let q = 0; q < T.length - 1; q++) { const c = ring !== false && q === 2 ? ring : q === 0 ? mix(col, B.black, 0.35) : col, s = g.begin({ color: inn ? mix(c, B.straw, 0.5) : c, kind: 'paper', word, shade: inn ? 0.6 : 1 }); // every second line is a rib: the paper sags a little between them
      const row = (t: number) => Array.from({ length: n * 2 }, (_, i) => { const e = (i / (n * 2)) * TAU, [r, y] = at(t), rr = r * (i & 1 ? 1 - 0.022 * k : 1 + (k < 0.5 ? 0.12 : 0)); return g.v(Math.sin(e) * rr, y - (inn ? 0.006 : 0), Math.cos(e) * rr); }), u = row(T[q + 1]), v = row(T[q]); for (let i = 0; i < n * 2; i++) { const j = (i + 1) % (n * 2); if (inn) g.q(u[j], u[i], v[i], v[j]); else g.q(u[i], u[j], v[j], v[i]); } g.end(s).flat(); } };
    face(false); if (k > 0.25) face(true);
    g.cyl(0.035, 0.028, 0.07, { sides: 8, color: B.black, kind: 'wood', word }).move(0, -0.05, 0);
    if (hd > 0) { g.rod([0, -0.03, 0], [0, -hd, 0], 0.014, { sides: 6, color: C.willow, kind: 'wood', word, line: 'thin' }); g.rod([0, -hd + 0.18, 0], [0, -hd - 0.02, 0], 0.02, { sides: 6, color: B.black, kind: 'wood', word, line: 'thin' }); }
  }, lineOf(o));
  return built(part, { at: { grip: [0, -hd + 0.06, 0], rim: [0, at(1)[1], R] } });
}
/** A wooden stand for umbrellas with a little board on the front. n = how many stand in it (0: it waits for them). */
export function umbrellaStand(g: Geo, o: PropOpts & { n?: number; colors?: readonly Col[] } = {}): Built {
  const n = o.n ?? 0, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood2, bevel: 0.01 }, X = 0.5, Z = 0.2, H = 0.62, seed = o.seed ?? 2, cols = o.colors ?? [C.vermilion, C.ochre, C.malachite, C.plum, C.azurite];
  const part = g.group(() => {
    for (const x of [-X, X]) for (const z of [-Z, Z]) g.box(0.06, H, 0.06, w).move(x, 0, z);
    for (const y of [0.05, H - 0.09]) { for (const z of [-Z, Z]) g.box(X * 2 + 0.12, 0.055, 0.045, w).move(0, y, z); for (const x of [-X, X]) g.box(0.045, 0.055, Z * 2, w).move(x, y, 0); }
    g.box(X * 2, 0.03, Z * 2, { ...w, color: B.wood, bevel: 0 }).move(0, 0.05, 0);
    for (let i = 1; i < 4; i++) g.box(0.035, 0.045, Z * 2, w).move(-X + (i / 4) * X * 2, H - 0.085, 0);
    g.box(0.44, 0.3, 0.03, { ...w, color: B.wood }).rotX(-0.08).move(0, H * 0.34, Z + 0.045);
    for (let i = 0; i < n; i++) { const h = (k: number) => hash3(i, k, 9, seed), x = -X + ((i + 0.5) / Math.max(n, 4)) * X * 2, u = umbrella(g, { ...o, open: 0, r: 0.6, handle: 0, color: cols[i % cols.length] }); u.part.scale(1, 1, 1).rotZ(Math.PI).rotZ((h(1) - 0.5) * 0.24).rotX((h(2) - 0.5) * 0.2).move(x, 0.1, (h(3) - 0.5) * 0.12); g.rod([x, 0.75, 0], [x + (h(1) - 0.5) * -0.3, 1.02, (h(2) - 0.5) * 0.25], 0.017, { sides: 6, color: C.willow, kind: 'wood', line: 'thin', word }); }
  }, lineOf(o));
  return built(part, { block: [[[-X - 0.05, -Z - 0.05], [X + 0.05, -Z - 0.05], [X + 0.05, Z + 0.08], [-X - 0.05, Z + 0.08]]], faces: { board: { at: [0, H * 0.34 + 0.15, Z + 0.075], normal: [0, 0.08, 0.997], up: [0, 0.997, -0.08], w: 0.4, h: 0.26 } }, at: { inside: [0, 0.1, 0], front: [0, 0, 0.9] } });
}

