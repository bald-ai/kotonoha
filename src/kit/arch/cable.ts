/**
 * The cable car of Act III and what stands at its stations. Red lacquer, brass and wood, warm inside.
 * The near wall and half of the roof of the cabin are cut away, so that one looks in as into a doll's house. Cut edges are bare paper.
 */
import { INK, PIGMENT as C } from '../../core/look-palette';
import { Geo, TAU, circle, curve, hash3, lerp, mix, type Col, type V2, type V3 } from '../geo';
import { bar, built, lineOf, palOf, type Built, type PropOpts } from './common';
import { hang } from './paper';

export interface CableCarOpts extends PropOpts {
  /** Along the cable. Default 4.4. */ length?: number; /** Default 2.6. */ depth?: number; /** Default 3. */ height?: number;
  /** Sockets in the panel on the back wall, left to right. Default 5: at.c0 ... at.c4 */ controls?: number;
  /** Little enamel plates over the windows. Default 6: faces.ad0 ... */ ads?: number;
  color?: Col; /** Channel of the lamp and the light in it. */ glow?: number; lit?: boolean;
}
/** The cabin, floor middle at the origin, moving towards +X. Door opening on the left end (its panel is `cableDoor`), big window on the right end. at.hang = where the cable runs. */
export function cableCar(g: Geo, o: CableCarOpts = {}): Built {
  const L = o.length ?? 4.4, D = o.depth ?? 2.6, H = o.height ?? 3, B = palOf(o).built, word = o.word ?? 0, red = o.color ?? C.vermilionDeep, wood = { kind: 'wood' as const, word }, lac = { kind: 'metal' as const, word, color: red }, brass = { kind: 'metal' as const, word, color: C.goldLeaf }, cut = { kind: 'paper' as const, word, color: INK.paper, line: 'bold' as const }, faces: Built['faces'] = {}, at: Record<string, V3> = {}, y0 = 0.12, x0 = L / 2, zb = -D / 2, zf = D / 2, n = o.controls ?? 5, lit = o.lit !== false, gw = o.glow ?? word;
  const part = g.group(() => {
    // Floor and the red belly under it, with a brass line.
    g.box(L, 0.1, D, { ...wood, color: B.wood2 }).move(0, y0 - 0.1, 0); for (let i = 0; i < 8; i++) g.box(L - 0.1, 0.012, D / 8 - 0.02, { ...wood, color: mix(B.wood, B.wood2, 0.25 * hash3(i, 1, 1, 3)), line: 'thin' }).move(0, y0 - 0.005, zb + (i + 0.5) * (D / 8));
    const belly: V2[] = [[-x0, 0], [x0, 0], [x0 + 0.06, 0.16], [x0, 0.44], [-x0, 0.44], [-x0 - 0.06, 0.16]]; g.plate(belly, D, { ...lac, bevel: 0.05 }).move(0, y0 - 0.5, 0); g.box(L + 0.05, 0.05, D + 0.03, { ...brass, bevel: 0.01 }).move(0, y0 - 0.12, 0);
    g.box(L, 0.2, 0.05, cut).move(0, y0 - 0.02, zf); // the cut edge of the near wall
    // Back wall: panelling, the panel, three windows, the rail with the plates.
    const wall = (y: number, h: number, c: Col, k: 'wood' | 'metal' = 'wood') => g.box(L - 0.02, h, 0.08, { kind: k, word, color: c }).move(0, y, zb + 0.04);
    wall(y0, 1.0, B.wood); for (let i = 0; i <= 8; i++) g.box(0.035, 0.98, 0.03, { ...wood, color: B.wood2, line: 'thin' }).move(-x0 + 0.1 + (i / 8) * (L - 0.2), y0, zb + 0.09);
    wall(y0 + 1.0, 0.5, mix(B.wood2, INK.sumi, 0.2)); wall(y0 + 2.28, H - y0 - 2.28, mix(B.wood, B.straw, 0.3)); g.box(L - 0.02, 0.8, 0.03, { kind: 'glass', word, color: C.azurite, shade: 0.85 }).move(0, y0 + 1.5, zb + 0.02);
    for (let i = 0; i <= 3; i++) g.box(0.12, 0.8, 0.1, { ...wood, color: B.wood }).move(-x0 + 0.07 + (i / 3) * (L - 0.14), y0 + 1.5, zb + 0.05); for (const y of [1.46, 2.27]) g.box(L - 0.04, 0.07, 0.13, { ...wood, color: B.wood2, bevel: 0.01 }).move(0, y0 + y, zb + 0.065);
    // The panel: a wide board with one brass socket for each control.
    const pw = Math.min(L - 1.1, n * 0.64), px = -0.2, py = y0 + 1.24; g.box(pw + 0.24, 0.52, 0.08, { ...wood, color: mix(B.wood2, INK.sumi, 0.45), bevel: 0.02 }).move(px, py - 0.26, zb + 0.13); g.box(pw + 0.3, 0.05, 0.12, { ...brass, bevel: 0.01 }).move(px, py - 0.31, zb + 0.14);
    for (let i = 0; i < n; i++) { const x = px + ((i + 0.5) / n - 0.5) * pw; g.lathe([[0.2, 0], [0.2, 0.03], [0.165, 0.045], [0.165, 0.02], [0, 0.02]], { ...brass, sides: 18, crease: 30 }).rotX(Math.PI / 2).move(x, py, zb + 0.165); at['c' + i] = [x, py, zb + 0.2]; faces['c' + i] = { at: [x, py, zb + 0.25], normal: [0, 0, 1], up: [0, 1, 0], w: 0.3, h: 0.3 }; }
    faces.panel = { at: [px, py, zb + 0.175], normal: [0, 0, 1], up: [0, 1, 0], w: pw, h: 0.46 };
    const m = o.ads ?? 6; for (let i = 0; i < m; i++) { const x = ((i + 0.5) / m - 0.5) * (L - 0.5); g.box((L - 0.5) / m - 0.08, 0.3, 0.02, { kind: 'paper', word, color: C.gofun, bevel: 0.008 }).move(x, y0 + 2.43, zb + 0.1); faces['ad' + i] = { at: [x, y0 + 2.58, zb + 0.125], normal: [0, 0, 1], up: [0, 1, 0], w: (L - 0.5) / m - 0.14, h: 0.24 }; }
    // Right end: the wide front window, and the worn gold mark over it.
    g.box(0.1, 0.95, D, { ...lac, color: mix(red, B.wood2, 0.15) }).move(x0 - 0.05, y0, 0); g.box(0.1, H - y0 - 2.12, D, lac).move(x0 - 0.05, y0 + 2.12, 0); for (const z of [zb + 0.09, zf - 0.09]) g.box(0.12, 1.2, 0.18, lac).move(x0 - 0.05, y0 + 0.94, z); g.box(0.03, 1.2, D - 0.3, { kind: 'glass', word, color: C.azuritePale }).move(x0 - 0.04, y0 + 0.94, 0);
    for (const y of [0.93, 2.1]) g.box(0.15, 0.06, D, { ...brass, bevel: 0.01 }).move(x0 - 0.05, y0 + y, 0); g.box(0.05, 0.95, 0.12, cut).move(x0 - 0.05, y0, zf); g.box(0.05, H - y0 - 2.12, 0.1, cut).move(x0 - 0.05, y0 + 2.12, zf);
    g.cyl(0.24, 0.24, 0.05, { ...brass, sides: 20 }).rotZ(Math.PI / 2).move(x0 - 0.1, y0 + 2.48, 0.1); faces.mark = { at: [x0 - 0.16, y0 + 2.48, 0.1], normal: [-1, 0, 0], up: [0, 1, 0], w: 0.34, h: 0.34 };
    // Left end: the door opening.
    const dz = 0.12, dw = 1.15; for (const z of [dz - dw / 2 - 0.06, dz + dw / 2 + 0.06]) g.box(0.12, 2.2, 0.12, lac).move(-x0 + 0.05, y0, z); g.box(0.1, 2.2, dz - dw / 2 - zb - 0.1, { ...lac, color: mix(red, B.wood2, 0.15) }).move(-x0 + 0.05, y0, (zb + dz - dw / 2 - 0.1) / 2); g.box(0.1, H - y0 - 2.2, D, lac).move(-x0 + 0.05, y0 + 2.2, 0); g.box(0.16, 0.05, D, { ...brass, bevel: 0.01 }).move(-x0 + 0.05, y0 + 2.19, 0); g.box(0.05, H - y0 - 2.2, 0.1, cut).move(-x0 + 0.05, y0 + 2.2, zf);
    faces.poster = { at: [-x0 + 0.13, y0 + 1.5, (zb + dz - dw / 2 - 0.1) / 2], normal: [1, 0, 0], up: [0, 1, 0], w: 0.6, h: 0.9 }; at.door = [-x0, y0, dz];
    // The roof covers only the back half; its cut edge is paper.
    const arch: V2[] = Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = Math.PI * (0.5 + 0.5 * t); return [lerp(0.2, zb - 0.12, t), H + 0.34 * Math.sin(a * 0.96 + 0.06)] as const; });
    const roof = g.begin({ ...lac }), rows = [-x0 - 0.14, x0 + 0.14].map((x) => arch.map(([z, y]) => g.v(x, y, z))), under = [-x0 - 0.14, x0 + 0.14].map((x) => arch.map(([z, y]) => g.v(x, y - 0.1, z))); for (let i = 0; i < 8; i++) { g.q(rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]); g.q(under[0][i + 1], under[1][i + 1], under[1][i], under[0][i]); for (const [e, a] of [[0, 1], [1, 0]] as const) { const v = a ? [rows[e][i + 1], under[e][i + 1], under[e][i], rows[e][i]] : [rows[e][i], under[e][i], under[e][i + 1], rows[e][i + 1]]; g.q(v[0], v[1], v[2], v[3]); } } g.end(roof).smooth(30);
    g.box(L + 0.28, 0.1, 0.04, cut).move(0, H + 0.24, 0.2); g.box(L + 0.3, 0.06, 0.06, { ...brass, bevel: 0.01 }).move(0, H - 0.0, zb - 0.1);
    // A lamp, and straps for passengers.
    g.cyl(0.02, 0.02, 0.3, { ...brass, sides: 5 }).move(0.3, H - 0.05, -0.1); g.lathe([[0.05, 0], [0.16, 0.04], [0.17, 0.16], [0.08, 0.22], [0, 0.22]], { kind: lit ? 'emissive' : 'paper', color: B.glow, word: gw, sides: 12 }).move(0.3, H - 0.27, -0.1);
    g.rod([-x0 + 0.1, H - 0.42, zb + 0.62], [x0 - 0.1, H - 0.42, zb + 0.62], 0.022, { ...brass, sides: 6, line: 'thin' }); for (let i = 0; i < 4; i++) { const x = -1.5 + i * 1.0; g.box(0.035, 0.24, 0.012, { ...wood, kind: 'cloth', color: B.wood2, line: 'thin' }).move(x, H - 0.68, zb + 0.62); g.tube(circle(0.085, 9).map(([a, b]) => [x + a, H - 0.75 + b, zb + 0.62] as const), 0.015, { closed: true, sides: 4, kind: 'paper', color: C.gofun, word, line: 'thin' }); }
    // A bench at the right of the panel.
    g.box(0.95, 0.09, 0.5, { ...wood, color: mix(C.bengara, B.cloth, 0.3), kind: 'cloth', bevel: 0.03 }).move(x0 - 0.72, y0 + 0.42, zb + 0.4); for (const x of [-0.36, 0.36]) g.box(0.07, 0.42, 0.4, { ...wood, color: B.wood2 }).move(x0 - 0.72 + x, y0, zb + 0.38);
    // The arm and the wheels that run on the cable.
    const top = H + 1.7; bar(g, curve([[0, H + 0.2, -0.35], [0, H + 0.75, -0.42], [0, H + 1.2, -0.22], [0, top - 0.12, 0]], 10), 0.16, 0.16, { ...lac, color: mix(red, INK.sumi, 0.25) }); for (const s of [-1, 1]) g.beam([s * x0 * 0.8, H + 0.3, -0.35], [0, H + 0.95, -0.4], 0.07, 0.07, { ...lac, color: mix(red, INK.sumi, 0.25) });
    g.box(1.5, 0.14, 0.12, { ...lac, color: mix(red, INK.sumi, 0.25), bevel: 0.02 }).move(0, top - 0.16, 0.07); for (const x of [-0.6, -0.2, 0.2, 0.6]) g.lathe([[0, -0.03], [0.13, -0.03], [0.13, -0.02], [0.1, 0], [0.13, 0.02], [0.13, 0.03], [0, 0.03]], { ...brass, sides: 12 }).rotX(Math.PI / 2).move(x, top + 0.09, 0);
    at.hang = [0, top - 0.02, 0]; at.lamp = [0.3, H - 0.16, -0.1]; at.seat = [x0 - 0.72, y0 + 0.51, zb + 0.42];
  }, lineOf(o));
  at.floor = [0, y0, 0]; at.window = [x0 - 0.55, y0, 0.1];
  return built(part, { walk: [{ nav: [[-x0 + 0.05, y0, 0.12], [0, y0, 0.25], [x0 - 0.45, y0, 0.2]], width: 1.5 }], lights: lit ? [{ at: [0.3, H - 0.3, 0.2], r: 3 }] : [], faces, at });
}
/** The sliding door of the cabin: closed at the origin of `at.door`, slides towards +Z. */
export function cableDoor(g: Geo, o: PropOpts & { color?: Col } = {}): Built {
  const word = o.word ?? 0, red = o.color ?? C.vermilionDeep, c = { kind: 'metal' as const, word }, W = 1.17, H = 2.16;
  const part = g.group(() => { g.box(0.05, H, W, { ...c, color: red, bevel: 0.012 }); g.box(0.07, 0.82, W - 0.36, { kind: 'glass', word, color: C.azuritePale }).move(0, 1.1, 0); for (const y of [1.06, 1.9]) g.box(0.08, 0.05, W - 0.3, { ...c, color: C.goldLeaf }).move(0, y, 0); g.box(0.1, 0.3, 0.05, { ...c, color: C.goldLeaf, bevel: 0.01 }).move(0, 0.85, -W / 2 + 0.14); }, lineOf(o));
  return built(part, { at: { handle: [0.08, 1, -W / 2 + 0.14] } });
}
/** A big round button, its flat face towards +Z, back at the origin. faces.cap for a sign. Make it a prop of its own and push it 3 cm. */
export function bigButton(g: Geo, o: PropOpts & { r?: number; color?: Col; kind?: 'metal' | 'paper' | 'stone' | 'emissive' } = {}): Built {
  const r = o.r ?? 0.155, word = o.word ?? 0, part = g.lathe([[r, 0], [r, 0.05], [r * 0.9, 0.075], [0, 0.085]], { sides: 20, crease: 40, color: o.color ?? C.gofun, kind: o.kind ?? 'paper', word, ...lineOf(o) }).rotX(Math.PI / 2);
  return built(part, { faces: { cap: { at: [0, 0, 0.09], normal: [0, 0, 1], up: [0, 1, 0], w: r * 1.4, h: r * 1.4 } } });
}
/** The cable, sagging, and the thinner rope that pulls. */
export function cableLine(g: Geo, a: V3, b: V3, o: PropOpts & { sag?: number } = {}): Built {
  const word = o.word ?? 0, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), sag = o.sag ?? L * 0.03, up = (p: V3, d: number): V3 => [p[0], p[1] + d, p[2]];
  const part = g.group(() => { g.tube(hang(a, b, sag, 20), 0.03, { sides: 4, color: INK.sumi, kind: 'metal', word, line: 'thin' }); g.tube(hang(up(a, 0.55), up(b, 0.55), sag * 0.8, 20), 0.014, { sides: 3, color: INK.sumi, kind: 'metal', word, line: 'thin' }); });
  return built(part);
}
/** A mast that carries the cable: two legs, crossed braces, a yoke. at.a, at.b = where the two cables lie. */
export function pylon(g: Geo, o: PropOpts & { height?: number } = {}): Built {
  const H = o.height ?? 9, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: mix(C.bengara, INK.sumi, 0.2) }, X = H * 0.13, at = (y: number, s: number): V3 => [s * lerp(X, X * 0.45, y / H), y, 0];
  const part = g.group(() => { for (const s of [-1, 1]) g.beam([s * X * 1.02, -0.6, 0], at(H, s), 0.24, 0.24, w); for (let i = 0; i < 4; i++) { const a = H * (0.08 + i * 0.22), b = a + H * 0.2; g.beam(at(a, -1), at(b, 1), 0.09, 0.09, { ...w, line: 'thin' }); g.beam(at(a, 1), at(b, -1), 0.09, 0.09, { ...w, line: 'thin' }); g.beam(at(b, -1), at(b, 1), 0.12, 0.12, w); }
    g.box(X * 2.6, 0.22, 0.3, { ...w, bevel: 0.03 }).move(0, H - 0.1, 0); for (const s of [-1, 1]) g.cyl(0.2, 0.2, 0.1, { sides: 12, kind: 'metal', word, color: C.goldLeaf }).rotX(Math.PI / 2).move(s * X * 1.15, H + 0.16, -0.05); void B; }, lineOf(o));
  return built(part, { block: [[[-X - 0.2, -0.25], [X + 0.2, -0.25], [X + 0.2, 0.25], [-X - 0.2, 0.25]]], at: { a: [-X * 1.15, H + 0.36, 0], b: [X * 1.15, H + 0.36, 0] } });
}
/** Enamel station sign under a little roof: three names in three writings. faces.r0c0 (top left) ... r2c2; at.dot0 ... 2 = where the red dot goes. */
export function stationSign(g: Geo, o: PropOpts & { width?: number; height?: number; rows?: number; cols?: number } = {}): Built {
  const W = o.width ?? 3.2, H = o.height ?? 1.7, R = o.rows ?? 3, K = o.cols ?? 3, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood2 }, y0 = 0.72, faces: Built['faces'] = {}, at: Record<string, V3> = {}, rh = (H - 0.2) / R, cw = (W - 0.3) / K;
  const part = g.group(() => {
    for (const s of [-1, 1]) g.box(0.12, y0 + H + 0.2, 0.12, { ...w, bevel: 0.015 }).move(s * (W / 2 + 0.02), -0.1, 0); g.box(W, H, 0.07, { kind: 'metal', word, color: C.gofun, bevel: 0.02 }).move(0, y0, 0); g.box(W - 0.1, H - 0.1, 0.075, { kind: 'metal', word, color: B.slate }).move(0, y0 + 0.05, 0);
    for (const s of [-1, 1]) g.box(W + 0.5, 0.05, 0.36, { ...w, color: mix(B.wood2, B.roof2, 0.4), bevel: 0.01 }).rotX(s * 0.55).move(0, y0 + H + 0.2, s * 0.14); g.box(W + 0.54, 0.07, 0.09, w).move(0, y0 + H + 0.28, 0);
    for (let r = 0; r < R; r++) for (let c = 0; c < K; c++) faces[`r${r}c${c}`] = { at: [(c + 0.5) * cw - (W - 0.3) / 2, y0 + H - 0.1 - (r + 0.5) * rh, 0.045], normal: [0, 0, 1], up: [0, 1, 0], w: cw * 0.86, h: rh * 0.86 };
    for (let c = 0; c < K; c++) at['dot' + c] = [(c + 0.5) * cw - (W - 0.3) / 2, y0 + 0.13, 0.05];
  }, lineOf(o));
  return built(part, { block: [[[-W / 2 - 0.1, -0.12], [W / 2 + 0.1, -0.12], [W / 2 + 0.1, 0.12], [-W / 2 - 0.1, 0.12]]], faces, at: { ...at, front: [0, 0, 1.2], top: [0, y0 + H + 0.35, 0] } });
}
/** A padded buffer where the car comes to rest; it looks along +X. at.pad */
export function buffer(g: Geo, o: PropOpts = {}): Built {
  const B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood2 };
  const part = g.group(() => { for (const z of [-0.5, 0.5]) { g.box(0.2, 1.15, 0.2, { ...w, bevel: 0.02 }).move(0, -0.1, z); g.beam([-0.75, 0, z], [-0.05, 0.8, z], 0.12, 0.12, w); const q: V3[] = Array.from({ length: 26 }, (_, i) => { const a = (i / 25) * TAU * 4; return [0.1 + (i / 25) * 0.26, 0.72 + Math.sin(a) * 0.1, z + Math.cos(a) * 0.1] as const; }); g.tube(q, 0.018, { sides: 4, kind: 'metal', word, color: C.goldLeaf, line: 'thin' }); } g.box(0.2, 0.36, 1.5, { ...w, color: C.vermilionDeep, bevel: 0.06 }).move(0.46, 0.54, 0); for (const y of [0.63, 0.77]) g.box(0.215, 0.03, 1.4, { ...w, kind: 'cloth', color: C.gofun, line: 'thin' }).move(0.46, y, 0); }, lineOf(o));
  return built(part, { block: [[[-0.8, -0.7], [0.55, -0.7], [0.55, 0.7], [-0.8, 0.7]]], at: { pad: [0.56, 0.72, 0] } });
}
/** A vending machine of brass, wood and paper. Three windows, three buttons, a tray, and a stone lever on its left side. faces.win0..2, btn0..2, at.b0..2 (sockets for bigButton), at.tray, at.lever */
export function vending(g: Geo, o: PropOpts & { glow?: number; lit?: boolean; slots?: number } = {}): Built {
  const W = 1.9, D = 0.95, H = 2.4, n = o.slots ?? 3, B = palOf(o).built, word = o.word ?? 0, gw = o.glow ?? word, lit = o.lit !== false, red = C.vermilionDeep, brass = { kind: 'metal' as const, word, color: C.goldLeaf }, faces: Built['faces'] = {}, at: Record<string, V3> = {}, z = D / 2;
  const part = g.group(() => {
    for (const x of [-1, 1]) for (const q of [-1, 1]) g.lathe([[0.06, 0], [0.1, 0.06], [0.05, 0.14], [0.08, 0.2]], { ...brass, sides: 8 }).move(x * (W / 2 - 0.14), 0, q * (z - 0.14)); g.box(W, H - 0.5, D, { kind: 'wood', word, color: red, bevel: 0.05 }).move(0, 0.18, 0);
    g.plate(Array.from({ length: 13 }, (_, i): V2 => { const a = (i / 12) * Math.PI; return [Math.cos(a) * W * 0.5, H - 0.34 + Math.sin(a) * 0.4]; }), D, { kind: 'wood', word, color: mix(red, INK.sumi, 0.15), bevel: 0.04 }); for (const y of [0.2, H - 0.36]) g.box(W + 0.05, 0.07, D + 0.05, { ...brass, bevel: 0.015 }).move(0, y, 0);
    g.cyl(0.24, 0.24, 0.05, { ...brass, sides: 18 }).rotX(Math.PI / 2).move(0, H - 0.18, z); faces.mark = { at: [0, H - 0.18, z + 0.06], normal: [0, 0, 1], up: [0, 1, 0], w: 0.34, h: 0.34 };
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (W - 0.16), w = (W - 0.16) / n - 0.1; g.box(w, 0.66, 0.03, { kind: lit ? 'emissive' : 'paper', color: lit ? B.glow : B.paper, word: gw }).move(x, 1.2, z + 0.01); for (const s of [-1, 1]) g.box(0.04, 0.72, 0.06, { ...brass, line: 'thin' }).move(x + (s * w) / 2, 1.17, z + 0.02); for (const y of [1.17, 1.85]) g.box(w + 0.04, 0.04, 0.06, { ...brass, line: 'thin' }).move(x, y, z + 0.02);
      faces['win' + i] = { at: [x, 1.53, z + 0.035], normal: [0, 0, 1], up: [0, 1, 0], w: w * 0.9, h: 0.6 }; g.lathe([[0.19, 0], [0.19, 0.03], [0.15, 0.045], [0.15, 0.02], [0, 0.02]], { ...brass, sides: 16, crease: 30 }).rotX(Math.PI / 2).move(x, 0.92, z); at['b' + i] = [x, 0.92, z + 0.03]; faces['btn' + i] = { at: [x, 0.92, z + 0.12], normal: [0, 0, 1], up: [0, 1, 0], w: 0.22, h: 0.22 }; }
    g.box(W * 0.62, 0.3, 0.06, { kind: 'ink', word, color: INK.sumi }).move(0, 0.32, z - 0.01); g.box(W * 0.68, 0.06, 0.26, { ...brass, bevel: 0.015 }).move(0, 0.3, z + 0.12); at.tray = [0, 0.37, z + 0.13];
    // The lever: a stone plate with two marks and a slot.
    g.box(0.07, 1.0, 0.5, { kind: 'stone', word, color: palOf(o).ground.stone, bevel: 0.025 }).move(-W / 2 - 0.03, 0.75, 0.08); g.box(0.03, 0.62, 0.07, { kind: 'ink', word, color: INK.sumi }).move(-W / 2 - 0.065, 0.94, -0.06); at.lever = [-W / 2 - 0.08, 1.25, -0.06]; faces.hot = { at: [-W / 2 - 0.075, 1.52, 0.15], normal: [-1, 0, 0], up: [0, 1, 0], w: 0.24, h: 0.24 }; faces.cold = { at: [-W / 2 - 0.075, 0.98, 0.15], normal: [-1, 0, 0], up: [0, 1, 0], w: 0.24, h: 0.24 };
  }, lineOf(o));
  return built(part, { block: [[[-W / 2 - 0.12, -z], [W / 2 + 0.05, -z], [W / 2 + 0.05, z + 0.2], [-W / 2 - 0.12, z + 0.2]]], lights: lit ? [{ at: [0, 1.5, z + 0.5], r: 2.6 }] : [], faces, at: { ...at, front: [0, 0, z + 1] } });
}
