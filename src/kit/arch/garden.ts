/** Gardens, yards and fields: walls with tiles, fences, a garden gate, a henhouse, nests, a scarecrow, a plough, a height post, a tiny bath house, a tub. */
import { INK, PIGMENT as C } from '../../core/look-palette';
import { Geo, TAU, circle, curve, hash3, lerp, mix, type Brush, type Col, type Part, type V2, type V3 } from '../geo';
import { lengthOf, line as openLine, type Pt } from '../stage/shape';
import { built, lineOf, palOf, type Built, type PropOpts } from './common';
import { sweptRoof } from './shrine';
import { rope } from './paper';

/**
 * Pulls a cross-section along a line on the ground, with clean corners. profile = [out, up][], listed from the front foot over the top to the
 * back foot; `out` > 0 is the side that faces +Z when the line runs towards +X. height(x, z) lets it follow the ground.
 */
export function sweep(g: Geo, line: readonly V2[], profile: readonly V2[], o: Brush & { ends?: boolean; vs?: number; height?: (x: number, z: number) => number } = {}): Part {
  const n = line.length, dir = (i: number): V2 => { const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, H = o.height ?? (() => 0), run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const nor = line.map((_, i): V2 => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)), nx = -(a[1] + b[1]), nz = a[0] + b[0], l = Math.hypot(nx, nz) || 1, k = 1 / Math.max(0.35, (nx / l) * -b[1] + (nz / l) * b[0]); return [(nx / l) * k, (nz / l) * k]; });
  const at = (i: number, k: number): V3 => { const [x, z] = line[i], [d, y] = profile[k]; return [x + nor[i][0] * d, y + H(x, z), z + nor[i][1] * d]; }, len = [0]; for (let k = 1; k < profile.length; k++) len.push(len[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]) * (o.vs ?? 0.55));
  const s = g.begin(o); for (let k = 0; k + 1 < profile.length; k++) { let a = g.v(...at(0, k), 0, len[k]), d = g.v(...at(0, k + 1), 0, len[k + 1]); for (let i = 1; i < n; i++) { const b = g.v(...at(i, k), run[i], len[k]), c = g.v(...at(i, k + 1), run[i], len[k + 1]); g.q(a, b, c, d); a = b; d = c; } }
  const part = g.end(s).smooth(28), m = profile.length; if (o.ends === false) return part;
  // Both ends closed with the same outline id, so that they belong to the piece.
  const c = { ...o, id: g.aux[part.v0 * 4 + 3] }; g.poly(Array.from({ length: m }, (_, k) => at(0, k)), c); const b = g.poly(Array.from({ length: m }, (_, k) => at(n - 1, m - 1 - k)), c); part.v1 = b.v1; part.i1 = b.i1; return part;
}

export interface WallOpts extends PropOpts { /** Its line on the ground, [x, z]. Or give `length`: straight along X. */ path?: readonly Pt[]; length?: number; /** Of the wall itself. Default 1.6 */ height?: number; thick?: number; /** 'plaster' = white on a stone foot, 'earth' = clay with pale lines, 'stone' */ style?: 'plaster' | 'earth' | 'stone'; /** Tiles on top. Default true */ cap?: boolean; ground?: (x: number, z: number) => number }
/** A garden wall under tiles. */
export function tiledWall(g: Geo, o: WallOpts = {}): Built {
  const L = o.length ?? 6, line: V2[] = o.path ? openLine(o.path, 0.5) : [[-L / 2, 0], [L / 2, 0]], H = o.height ?? 1.6, t = (o.thick ?? 0.34) / 2, P = palOf(o), B = P.built, G = P.ground, word = o.word ?? 0, st = o.style ?? 'plaster', hg = o.ground ? { height: o.ground } : {}, body: Col = st === 'plaster' ? B.plaster : st === 'earth' ? mix(C.clay, C.earth, 0.35) : G.stone;
  const part = g.group(() => {
    sweep(g, line, [[t + 0.07, -0.4], [t + 0.06, 0.34], [t - 0.02, 0.36], [-t + 0.02, 0.36], [-t - 0.06, 0.34], [-t - 0.07, -0.4]], { kind: 'stone', word, color: G.stone2, ...hg });
    sweep(g, line, [[t, 0.3], [t * 0.92, H], [-t * 0.92, H], [-t, 0.3]], { kind: st === 'stone' ? 'stone' : 'matte', word, color: body, ...hg }); if (st === 'earth') for (const y of [0.42, 0.62, 0.82]) sweep(g, line, [[t + 0.008, H * y - 0.03], [t + 0.008, H * y + 0.03]], { kind: 'matte', word, color: B.plaster, line: 'thin', ends: false, ...hg });
    if (o.cap !== false) {
      const y = H - 0.04, e = t + 0.36, w = { kind: 'wood' as const, word, color: B.wood2, shade: 0.6, line: 'thin' as const }; sweep(g, line, [[t, y - 0.04], [e - 0.03, y - 0.0], [e - 0.03, y + 0.05]], { ...w, ...hg }); sweep(g, line, [[-e + 0.03, y + 0.05], [-e + 0.03, y], [-t, y - 0.04]], { ...w, ...hg });
      const tile = { kind: 'roof' as const, word, color: B.tile, ...hg }; sweep(g, line, [[e, y + 0.03], [e, y + 0.085], [e * 0.55, y + 0.19], [0.1, y + 0.38]], tile); sweep(g, line, [[-0.1, y + 0.38], [-e * 0.55, y + 0.19], [-e, y + 0.085], [-e, y + 0.03]], tile); sweep(g, line, [[0.1, y + 0.34], [0.115, y + 0.46], [0.06, y + 0.51], [-0.06, y + 0.51], [-0.115, y + 0.46], [-0.1, y + 0.34]], { ...tile, color: mix(B.tile, INK.sumi, 0.35), vs: 0.1 });
    }
  }, lineOf(o));
  const block: Built['block'] = []; for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * (t + 0.08), nz = ((b[0] - a[0]) / l) * (t + 0.08); block.push([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]); }
  return built(part, { block, at: { top: [line[line.length >> 1][0], H + 0.47, line[line.length >> 1][1]] } });
}
export interface FenceOpts extends PropOpts { path?: readonly Pt[]; length?: number; height?: number; /** 'bamboo' = lattice tied with cord, 'boards' = uprights with gaps, 'brush' = a woven panel */ style?: 'bamboo' | 'boards' | 'brush'; ground?: (x: number, z: number) => number }
/** A light fence along a line. */
export function fence(g: Geo, o: FenceOpts = {}): Built {
  const L0 = o.length ?? 5, pts: V2[] = openLine(o.path ?? [[-L0 / 2, 0], [L0 / 2, 0]], 0.25), L = lengthOf(pts), H = o.height ?? 0.95, st = o.style ?? 'bamboo', B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 3, y = o.ground ?? (() => 0), bam = mix(C.willow, C.straw, 0.45), w = { kind: 'wood' as const, word };
  const at = (s: number, h: number, off = 0): V3 => { const k = Math.min(pts.length - 2, Math.max(0, Math.floor((s / L) * (pts.length - 1)))), t = Math.min(1, Math.max(0, (s / L) * (pts.length - 1) - k)), a = pts[k], b = pts[k + 1], x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * off, y(x, z) + h, z + ((b[0] - a[0]) / l) * off]; };
  const part = g.group(() => {
    const n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) { const s = (i / n) * L; g.rod(at(s, -0.25), at(s, H * 1.06), 0.055, { ...w, sides: 7, color: B.wood2, bevel: 0.012 }); }
    if (st === 'bamboo') { for (const h of [0.3, 0.86]) { const m = Math.max(2, Math.round(L / 0.8)); g.tube(Array.from({ length: m + 1 }, (_, i) => at((i / m) * L, H * h, 0.05)), 0.026, { ...w, sides: 6, color: bam }); } const k = Math.round(L / 0.42); for (let i = 0; i < k; i++) for (const d of [-1, 1]) { const s = (i + 0.5) * (L / k); g.rod(at(Math.max(0, Math.min(L, s - d * 0.32)), H * 0.02, 0.05 + 0.02 * d), at(Math.max(0, Math.min(L, s + d * 0.32)), H * 0.98, 0.05 + 0.02 * d), 0.019, { ...w, sides: 5, color: mix(bam, C.bamboo, 0.4 * hash3(i, d + 2, 1, seed)), line: 'thin' }); } }
    else if (st === 'boards') { for (const h of [0.28, 0.78]) g.tube(Array.from({ length: Math.max(3, Math.round(L / 0.8)) }, (_, i, a = Math.max(3, Math.round(L / 0.8)) - 1) => at((i / a) * L, H * h, -0.04)), 0.03, { ...w, sides: 4, color: B.wood2, line: 'thin' }); const k = Math.round(L / 0.2); for (let i = 0; i < k; i++) { const s = (i + 0.5) * (L / k), h = H * (0.94 + 0.1 * hash3(i, 1, 1, seed)); g.beam(at(s, 0.04), at(s, h), 0.12, 0.028, { ...w, color: mix(B.wood, B.grey, 0.3 + 0.4 * hash3(i, 2, 1, seed)), line: 'thin' }); } }
    else { const m = Math.max(2, Math.round(L / 0.5)); g.sheet(m, 3, (u, v) => { const p = at(u * L, 0.06 + v * H * 0.92, 0.03); return p; }, { double: true, kind: 'straw', word, color: mix(C.straw, C.bark, 0.3) }); for (const h of [0.2, 0.55, 0.9]) g.tube(Array.from({ length: m + 1 }, (_, i) => at((i / m) * L, H * h, 0.06)), 0.024, { ...w, sides: 5, color: bam, line: 'thin' }); }
  }, lineOf(o));
  const block: Built['block'] = []; for (let i = 0; i + 1 < pts.length; i += 2) { const a = pts[i], b = pts[Math.min(pts.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * 0.1, nz = ((b[0] - a[0]) / l) * 0.1; block.push([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]); }
  return built(part, { block });
}
/** A roofed gate for a garden: two posts, a small swept roof, a beam a long cloth can hang from (at.clothL, at.clothR). Its two leaves are not in it: `gateLeaf`. */
export function gardenGate(g: Geo, o: PropOpts & { width?: number; height?: number; cover?: 'straw' | 'bark' | 'tile'; snow?: number } = {}): Built {
  const W = o.width ?? 2.2, H = o.height ?? 2.7, B = palOf(o).built, G = palOf(o).ground, word = o.word ?? 0, w = { kind: 'wood' as const, word }, cv = o.cover ?? 'bark', rc = cv === 'straw' ? B.straw : cv === 'tile' ? B.roof : mix(B.wood2, B.roof2, 0.35);
  const part = g.group(() => {
    for (const s of [-1, 1]) { g.box(0.42, 0.18, 0.42, { kind: 'stone', word, color: G.stone2, bevel: 0.03 }).move(s * W / 2, -0.05, 0); g.box(0.2, H, 0.2, { ...w, color: B.wood2, bevel: 0.02 }).move(s * W / 2, 0.08, 0); g.beam([s * W / 2, 0, -0.75], [s * W / 2, H * 0.62, -0.06], 0.1, 0.1, { ...w, color: B.wood2 }); }
    g.box(W + 0.7, 0.18, 0.16, { ...w, color: B.wood2, bevel: 0.02 }).move(0, H * 0.84, 0); g.box(W + 0.5, 0.14, 0.14, { ...w, color: B.wood2, bevel: 0.02 }).move(0, H + 0.06, 0); g.rod([-W / 2, H * 0.8, 0.16], [W / 2, H * 0.8, 0.16], 0.025, { ...w, sides: 6, color: C.willow, line: 'thin' });
    const prof: V2[] = [-1, -0.62, -0.3, 0, 0.3, 0.62, 1].map((t) => [-t * 0.95, H + 0.1 + 0.62 * Math.pow(1 - Math.abs(t), 1.25)] as const); sweptRoof(g, prof, W / 2 + 0.75, cv === 'straw' ? 0.24 : 0.12, { color: rc, edge: mix(rc, C.bark, 0.3), word, lift: 0.14, kind: cv === 'straw' ? 'straw' : 'roof' }); g.cyl(0.09, 0.09, W + 1.2, { ...w, sides: 8, color: mix(rc, INK.sumi, 0.35) }).rotZ(Math.PI / 2).move(W / 2 + 0.6, H + 0.75, 0);
  }, lineOf(o));
  return built(part, { block: [{ x: -W / 2, z: 0, r: 0.2 }, { x: W / 2, z: 0, r: 0.2 }], at: { clothL: [-W / 2 + 0.12, H * 0.8, 0.19], clothR: [W / 2 - 0.12, H * 0.8, 0.19], through: [0, 0, 0], front: [0, 0, 1.4], hingeL: [-W / 2 + 0.1, 0.1, 0], hingeR: [W / 2 - 0.1, 0.1, 0] } });
}
/** One leaf of a wooden gate, hinge at the origin, reaching towards +X (side -1: towards -X). */
export function gateLeaf(g: Geo, o: PropOpts & { width?: number; height?: number; side?: 1 | -1 } = {}): Built {
  const W = o.width ?? 0.98, H = o.height ?? 1.9, s = o.side ?? 1, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, n = 5;
  const part = g.group(() => { for (let i = 0; i < n; i++) g.box(W / n - 0.012, H, 0.045, { ...w, color: mix(B.wood, B.grey, 0.25 + 0.35 * hash3(i, 1, 1, 7)), line: 'thin' }).move(s * (i + 0.5) * (W / n), 0, 0); for (const y of [0.18, 0.5, 0.82]) g.box(W, 0.1, 0.05, { ...w, color: B.wood2, bevel: 0.01 }).move(s * W / 2, H * y, 0.04); g.tube(circle(0.07, 10).map(([a, b]) => [s * (W - 0.16) + a, H * 0.52 + b, 0.09] as const), 0.014, { closed: true, sides: 5, kind: 'metal', word, color: INK.sumi }); }, lineOf(o));
  return built(part);
}
/** A small house for hens on short legs, with a ladder and a round door. faces.board over the door. at.door, at.roof */
export function henhouse(g: Geo, o: PropOpts & { snow?: number } = {}): Built {
  const B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, W = 1.5, D = 1.1, y0 = 0.55, H = 0.85;
  const part = g.group(() => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.1, y0 + 0.05, 0.1, { ...w, color: B.wood2 }).move(x * (W / 2 - 0.08), -0.02, z * (D / 2 - 0.08));
    g.box(W, H, D, { ...w, color: mix(B.wood, B.straw, 0.25), bevel: 0.02 }).move(0, y0, 0).shade(0.75, 1); for (let i = 1; i < 7; i++) g.box(0.012, H - 0.06, 0.012, { ...w, color: B.wood2, line: 'thin' }).move(-W / 2 + (i * W) / 7, y0 + 0.03, D / 2);
    g.cyl(0.24, 0.24, 0.02, { kind: 'ink', word, color: INK.sumi, sides: 18 }).rotX(Math.PI / 2).move(-0.3, y0 + 0.32, D / 2 + 0.005); g.tube(circle(0.25, 16).map(([a, b]) => [-0.3 + a, y0 + 0.32 + b, D / 2 + 0.02] as const), 0.028, { closed: true, sides: 5, ...w, color: B.wood2 });
    g.beam([-0.3, 0, D / 2 + 0.72], [-0.3, y0 + 0.02, D / 2 + 0.02], 0.3, 0.035, { ...w, color: B.wood }); for (let i = 1; i < 5; i++) g.box(0.3, 0.025, 0.03, { ...w, color: B.wood2, line: 'thin' }).move(-0.3, (y0 * i) / 5 + 0.02, D / 2 + 0.72 - (0.7 * i) / 5);
    g.box(0.82, 0.24, 0.025, { ...w, color: mix(B.wood, B.straw, 0.55), bevel: 0.008 }).move(0.22, y0 + H * 0.68, D / 2 + 0.03);
    const prof: V2[] = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1].map((t) => [-t * (D / 2 + 0.28), y0 + H - 0.06 + 0.5 * Math.pow(1 - Math.abs(t), 1.15)] as const); sweptRoof(g, prof, W / 2 + 0.25, 0.16, { color: B.straw, edge: mix(B.straw, C.bark, 0.3), word, lift: 0.05, kind: 'straw' }); g.cyl(0.07, 0.07, W + 0.4, { ...w, sides: 7, color: mix(B.straw, C.bark, 0.5) }).rotZ(Math.PI / 2).move(W / 2 + 0.2, y0 + H + 0.46, 0);
  }, lineOf(o));
  return built(part, { block: [[[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]], faces: { board: { at: [0.22, y0 + H * 0.68 + 0.12, D / 2 + 0.06], normal: [0, 0, 1], up: [0, 1, 0], w: 0.76, h: 0.2 } }, at: { door: [-0.3, y0 + 0.1, D / 2 + 0.1], ladder: [-0.3, 0, D / 2 + 0.85], roof: [0, y0 + H + 0.5, 0] } });
}
/** A nest of straw, big enough for a hen. at.seat */
export function nest(g: Geo, o: PropOpts & { r?: number } = {}): Built {
  const r = o.r ?? 0.42, word = o.word ?? 0, seed = o.seed ?? 2;
  const part = g.group(() => { g.lathe([[r * 0.7, 0], [r * 1.02, 0.08], [r * 1.05, 0.2], [r * 0.86, 0.27], [r * 0.68, 0.18], [r * 0.4, 0.1], [0, 0.09]], { sides: 18, crease: 70, kind: 'straw', word, color: C.straw }).noise(0.03, 5, seed); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + hash3(i, 1, 1, seed), b = a + 0.9; g.tube([[Math.sin(a) * r * 0.95, 0.2, Math.cos(a) * r * 0.95], [Math.sin((a + b) / 2) * r * 1.08, 0.25, Math.cos((a + b) / 2) * r * 1.08], [Math.sin(b) * r * 1.15, 0.2 + 0.1 * hash3(i, 2, 1, seed), Math.cos(b) * r * 1.15]], 0.012, { sides: 3, kind: 'straw', word, color: mix(C.straw, C.bark, 0.3 * hash3(i, 3, 1, seed)), line: 'thin' }); } }, lineOf(o));
  return built(part, { at: { seat: [0, 0.12, 0] } });
}
/** A rack with a pole on top: for kimonos, cloths, straw. at.left, at.right = ends of the pole */
export function rack(g: Geo, o: PropOpts & { width?: number; height?: number } = {}): Built {
  const W = o.width ?? 2.4, H = o.height ?? 1.6, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood2, sides: 7 };
  const part = g.group(() => { for (const s of [-1, 1]) { g.rod([s * W / 2, -0.1, -0.3], [s * W / 2, H + 0.12, 0.03], 0.04, w); g.rod([s * W / 2, -0.1, 0.3], [s * W / 2, H + 0.12, -0.03], 0.04, w); } g.rod([-W / 2 - 0.25, H, 0], [W / 2 + 0.25, H, 0], 0.035, { ...w, color: C.willow }); }, lineOf(o));
  return built(part, { block: [[[-W / 2, -0.25], [W / 2, -0.25], [W / 2, 0.25], [-W / 2, 0.25]]], at: { left: [-W / 2, H, 0], right: [W / 2, H, 0] } });
}
/** Three shelves for shoes, empty. at.s0 ... s8 */
export function shoeShelf(g: Geo, o: PropOpts = {}): Built {
  const B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, at: Record<string, V3> = {};
  const part = g.group(() => { for (const s of [-1, 1]) g.box(0.06, 1.0, 0.36, { ...w, color: B.wood2, bevel: 0.01 }).move(s * 0.7, 0, 0); g.box(1.42, 0.98, 0.03, { ...w, color: mix(B.wood2, INK.sumi, 0.3) }).move(0, 0, -0.17); for (let r = 0; r < 4; r++) { g.box(1.46, 0.045, 0.38, { ...w, color: B.wood, bevel: 0.01 }).move(0, 0.06 + r * 0.31, 0); if (r < 3) for (let c = 0; c < 3; c++) at['s' + (r * 3 + c)] = [(c - 1) * 0.46, 0.11 + r * 0.31, 0.02]; } }, lineOf(o));
  return built(part, { block: [[[-0.75, -0.2], [0.75, -0.2], [0.75, 0.2], [-0.75, 0.2]]], at });
}

// ---------------------------------------------------------------- fields
/** A scarecrow with arms and legs apart: it stands like the sign 大. at.shoulder = where a crow can sit, at.head */
export function scarecrow(g: Geo, o: PropOpts & { height?: number; cloth?: Col } = {}): Built {
  const H = o.height ?? 2.1, k = H / 2.1, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood, sides: 7 }, st = { kind: 'straw' as const, word, color: C.straw }, cl = o.cloth ?? C.indigo, p = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
  const part = g.group(() => {
    for (const s of [-1, 1]) { g.rod(p(s * 0.52, -0.15), p(0.02 * s, 1.0), 0.045 * k, w); g.rod(p(0, 1.36), p(s * 0.92, 1.42), 0.035 * k, w); g.group(() => { g.cone(0.12 * k, 0.34 * k, { ...st, sides: 7 }).rotZ(-s * Math.PI / 2 + s * Math.PI).move(s * 0.68 * k, 1.4 * k, 0); }); for (let i = 0; i < 3; i++) g.rod(p(s * 0.9, 1.42), p(s * (1.08 + 0.03 * i), 1.3 + 0.1 * i, 0.03 * (i - 1)), 0.012 * k, { ...st, sides: 3, line: 'thin' }); }
    g.rod(p(0, 0.95), p(0, 1.9), 0.045 * k, w);
    g.sheet(10, 5, (u, v) => { const a = (u - 0.5) * TAU, y = lerp(0.72, 1.5, v), r = lerp(0.42, 0.17, v) * (1 + 0.06 * Math.sin(u * 40)); return p(Math.sin(a) * r * 1.15, y - 0.03 * Math.sin(u * 23) * (1 - v), Math.cos(a) * r * 0.62); }, { double: true, closedU: true, kind: 'cloth', word, color: cl }); for (const s of [-1, 1]) g.sheet(4, 6, (u, v) => { const a = u * TAU, r = lerp(0.13, 0.11, v); return p(s * lerp(0.12, 0.7, v), 1.39 + 0.03 * v + Math.sin(a) * r - 0.05 * Math.sin(v * 3), Math.cos(a) * r * 0.8 * s); }, { double: true, closedU: true, kind: 'cloth', word, color: cl }); g.tube(circle(0.35 * k, 14, 0.2 * k).map(([a, b]) => [a, 1.02 * k, b] as const), 0.03 * k, { closed: true, sides: 5, kind: 'cloth', word, color: B.rope, line: 'thin' });
    g.sphere(0.21 * k, { seg: 12, kind: 'cloth', word, color: C.gofun }).scale(1, 1.08, 1).move(0, 1.78 * k, 0); g.lathe([[0.4, 0], [0.39, 0.03], [0.2, 0.13], [0.05, 0.24], [0, 0.25]].map(([a, b]) => [a * k, b * k] as const), { sides: 16, crease: 70, ...st, line: 'bold' }).rotZ(0.12).move(0, 1.88 * k, 0);
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: 0.35 * k }], at: { shoulder: p(0.44, 1.5), head: p(0, 2.12), face: p(0, 1.78, 0.2), hand: p(0.95, 1.4) } });
}
/** An old wooden plough, ready to be pushed along +Z. at.grip */
export function plough(g: Geo, o: PropOpts = {}): Built {
  const B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, color: B.wood, sides: 7 };
  const part = g.group(() => {
    g.tube(curve([[0, 0.1, -0.15], [0, 0.16, 0.5], [0, 0.5, 1.05], [0, 0.62, 1.6]], 10), (t) => 0.075 - 0.025 * t, w); for (const s of [-1, 1]) g.tube(curve([[0, 0.14, 0.1], [s * 0.16, 0.55, -0.35], [s * 0.27, 0.95, -0.78], [s * 0.29, 1.0, -1.0]], 8), 0.036, w); g.rod([-0.17, 0.58, -0.38], [0.17, 0.58, -0.38], 0.025, w);
    g.poly([[-0.17, 0.02, 0.02], [0.17, 0.02, 0.02], [0, 0.0, 0.52]], { kind: 'metal', word, color: B.slate, double: true }); g.poly([[0.02, 0.03, 0.5], [0.2, 0.05, -0.05], [0.3, 0.34, -0.12], [0.06, 0.32, 0.26]], { kind: 'metal', word, color: B.slate, double: true }); g.tube(circle(0.09, 10).map(([a, b]) => [a, 0.62 + b * 0.9, 1.6] as const), 0.02, { closed: true, sides: 5, kind: 'metal', word, color: INK.sumi });
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0.4, r: 0.45 }], at: { grip: [0, 1.0, -1.0], stand: [0, 0, -1.35], tip: [0, 0.6, 1.7] } });
}
/** A post with notches to measure how somebody has grown. faces.n0 (lowest) ... = small flat places beside the notches. */
export function heightPost(g: Geo, o: PropOpts & { notches?: readonly number[]; height?: number } = {}): Built {
  const N = o.notches ?? [0.55, 0.72, 0.86, 0.98, 1.5, 1.85], H = o.height ?? 2.35, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, faces: Built['faces'] = {}, W = 0.34;
  const part = g.group(() => { g.box(W, H, W * 0.62, { ...w, color: B.wood, bevel: 0.03 }).move(0, -0.1, 0).shade(0.75, 1); g.prism(4, 0.3, 0.16, { ...w, color: B.wood2, top: 0.05 }).move(0, H - 0.12, 0); { const y0 = Math.min(...N) - 0.11, y1 = Math.max(...N) + 0.15; g.box(0.205, y1 - y0, 0.02, { kind: 'stone', word, color: INK.slate, line: 'thin', bevel: 0.006 }).move(0.045, y0, W * 0.31); /* a strip of slate let into the wood: gold on wood cannot be read before the wood has a colour */ } N.forEach((y, i) => { g.box(0.13, 0.03, 0.05, { kind: 'ink', word, color: INK.sumi, line: 'thin' }).move(-W / 2 + 0.05, y, W * 0.31); faces['n' + i] = { at: [0.045, y + 0.015, W * 0.31 + 0.024], normal: [0, 0, 1], up: [0, 1, 0], w: 0.2, h: 0.2 }; }); }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: 0.25 }], faces, at: { front: [0, 0, 0.9], top: [0, H + 0.05, 0] } });
}
/** A wooden tub with hoops: washing, bathing, crossing the sky. at.seat */
export function tub(g: Geo, o: PropOpts & { r?: number; h?: number } = {}): Built {
  const r = o.r ?? 0.62, h = o.h ?? 0.5, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, n = 16;
  const part = g.group(() => { g.lathe([[0, 0.02], [r * 0.86, 0], [r, h], [r * 0.93, h], [r * 0.81, 0.07], [0, 0.07]], { ...w, sides: n, crease: 30, color: mix(B.wood, B.straw, 0.35) }); for (const t of [0.2, 0.74]) { const q = lerp(r * 0.86, r, t) + 0.012; g.tube(circle(q, 20).map(([a, b]) => [a, h * t, b] as const), 0.022, { closed: true, sides: 5, ...w, color: C.willow, line: 'thin' }); } for (const s of [-1, 1]) g.box(0.05, 0.2, 0.2, { ...w, color: B.wood2, bevel: 0.015 }).move(s * r * 0.98, h - 0.06, 0); }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r }], at: { seat: [0, 0.1, 0] } });
}
/** A little stone bath house with two doors and steam holes: faces.left, faces.right over the doors. at.doorL, at.doorR, at.chimney */
export function bathHouse(g: Geo, o: PropOpts & { width?: number; snow?: number } = {}): Built {
  const W = o.width ?? 3.6, P = palOf(o), B = P.built, G = P.ground, word = o.word ?? 0, D = 2.2, H = 1.9, z = D / 2, w = { kind: 'wood' as const, word }, faces: Built['faces'] = {}, at: Record<string, V3> = {};
  const part = g.group(() => {
    g.box(W + 0.3, 0.2, D + 0.3, { kind: 'stone', word, color: G.stone2, bevel: 0.04 }).move(0, -0.08, 0); g.box(W, H, D, { kind: 'stone', word, color: G.stone, bevel: 0.05 }).move(0, 0.08, 0).shade(0.7, 1); g.box(0.22, H - 0.12, 0.12, { kind: 'stone', word, color: G.stone2, bevel: 0.03 }).move(0, 0.08, z);
    for (const s of [-1, 1]) { const x = s * W * 0.25; g.box(0.86, 1.42, 0.05, { ...w, color: mix(B.wood, B.wood2, 0.4) }).move(x, 0.12, z + 0.01); for (const e of [-1, 1]) g.box(0.1, 1.5, 0.09, { ...w, color: B.wood2 }).move(x + e * 0.46, 0.12, z + 0.02); g.box(1.06, 0.1, 0.1, { ...w, color: B.wood2 }).move(x, 1.6, z + 0.02);
      g.sheet(2, 3, (u, v) => [x + (u - 0.5) * 0.84, 1.56 - 0.5 * (1 - v), z + 0.09 + 0.035 * Math.sin(u * 6) * (1 - v)], { double: true, kind: 'cloth', word, color: s < 0 ? C.azurite : C.plum }); faces[s < 0 ? 'left' : 'right'] = { at: [x, 1.32, z + 0.13], normal: [0, 0, 1], up: [0, 1, 0], w: 0.42, h: 0.42 }; at[s < 0 ? 'doorL' : 'doorR'] = [x, 0.1, z + 0.6]; }
    // boards up to the eaves, a rail, and the window behind which it steams
    for (let i = 0; i < 13; i++) { const x = -W / 2 + 0.14 + (i * (W - 0.28)) / 12; if (Math.abs(Math.abs(x) - W * 0.25) < 0.5 || Math.abs(x) < 0.1) continue; g.box((W - 0.28) / 12 - 0.03, H - 0.30, 0.03, { ...w, color: mix(B.wood, G.stone, 0.25 + 0.30 * hash3(i, 3, 1, 5)), bevel: 0.008, line: 'thin' }).move(x, 0.16, z + 0.01); }
    g.box(W + 0.06, 0.11, 0.10, { ...w, color: B.wood2, bevel: 0.015 }).move(0, H - 0.18, z + 0.02); for (const s of [-1, 1]) g.box(0.13, H - 0.02, 0.13, { ...w, color: B.wood2, bevel: 0.02 }).move(s * (W / 2 - 0.02), 0.08, z);
    g.box(0.58, 0.44, 0.05, { ...w, color: B.wood2, bevel: 0.012 }).move(0, 1.10, z + 0.055); g.box(0.48, 0.34, 0.02, { kind: 'paper', word, color: '#f6e6bd', line: 'thin' }).move(0, 1.15, z + 0.085); for (let i = -3; i <= 3; i++) g.box(0.022, 0.36, 0.02, { ...w, color: B.wood2, line: 'thin' }).move(i * 0.068, 1.14, z + 0.10);
    // a bench, two buckets one on the other, and dry wood for the fire
    g.box(0.66, 0.05, 0.26, { ...w, color: B.wood, bevel: 0.012 }).move(0, 0.40, z + 0.30); for (const s of [-1, 1]) g.box(0.05, 0.40, 0.20, { ...w, color: B.wood2 }).move(s * 0.26, 0, z + 0.30); for (const [x, y] of [[-0.14, 0.45], [0.15, 0.45], [0.0, 0.59]] as const) { g.cyl(0.10, 0.085, 0.13, { sides: 11, ...w, color: B.wood, line: 'thin' }).move(x, y, z + 0.30); g.cyl(0.104, 0.10, 0.018, { sides: 11, ...w, color: B.wood2, line: 'thin' }).move(x, y + 0.075, z + 0.30); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) g.cyl(0.085, 0.085, 0.62, { sides: 8, ...w, color: mix(B.wood2, B.wood, hash3(r, i, 2, 9)), line: 'thin' }).rotX(Math.PI / 2).move(W / 2 + 0.26 + (i + r * 0.5) * 0.172, 0.085 + r * 0.150, z - 0.62);
    const prof: V2[] = [-1, -0.62, -0.3, 0, 0.3, 0.62, 1].map((t) => [-t * (D / 2 + 0.5), H - 0.04 + 0.85 * Math.pow(1 - Math.abs(t), 1.2)] as const); sweptRoof(g, prof, W / 2 + 0.4, 0.14, { color: B.roof, edge: mix(B.roof2, B.wood, 0.25), word, lift: 0.1 }); g.box(W + 0.7, 0.14, 0.2, { ...w, kind: 'roof', color: mix(B.roof, INK.sumi, 0.35), bevel: 0.03 }).move(0, H + 0.76, 0);
    g.box(0.5, 0.36, 0.5, { ...w, color: B.wood2 }).move(W * 0.24, H + 0.55, 0); g.box(0.76, 0.07, 0.76, { ...w, kind: 'roof', color: B.roof2, bevel: 0.02 }).move(W * 0.24, H + 0.92, 0); at.chimney = [W * 0.24, H + 0.95, 0];
  }, lineOf(o));
  return built(part, { block: [[[-W / 2 - 0.1, -z - 0.1], [W / 2 + 0.1, -z - 0.1], [W / 2 + 0.1, z + 0.12], [-W / 2 - 0.1, z + 0.12]]], faces, at });
}
/** A rope as thick as an arm (or a tree trunk), lying along a line on the ground. */
export function bigRope(g: Geo, pts: readonly V3[], o: PropOpts & { r?: number } = {}): Built {
  const r = o.r ?? 0.4, m = curve(pts, Math.max(12, pts.length * 7)), part = g.group(() => { rope(g, m.map((p) => [p[0], p[1] + r * 0.75, p[2]] as const), r, { ...o, turns: m.length * 0.22, sides: 7 }); }, lineOf(o));
  return built(part);
}

