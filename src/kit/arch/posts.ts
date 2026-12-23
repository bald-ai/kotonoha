/** Small furniture of a path: lamps on posts, boards, signposts, the old post box, a bench, stumps, rings of kerb stones, stones to stand on. */
import { PIGMENT as C } from '../../core/look-palette';
import { Geo, TAU, circle, curve, hash3, lerp, mix, type Col, type V2, type V3 } from '../geo';
import { bar, built, lineOf, palOf, place, type Built, type PropOpts } from './common';
import { hipRoof, paperLantern } from './lanterns';
import { hang, rope } from './paper';

export interface PoleLanternOpts extends PropOpts {
  /** 'hook' = a bent bamboo with a round lantern (default). 'box' = a square paper lamp with a little roof on a post. 'twin' = a street post with an arm to each side. */
  style?: 'hook' | 'box' | 'twin'; height?: number; lit?: boolean; color?: Col;
}
/** A lamp on a pole. lights, at.lamp; faces.lamp (faces.lampB) takes a painted sign. */
export function poleLantern(g: Geo, o: PoleLanternOpts = {}): Built {
  const st = o.style ?? 'hook', H = o.height ?? (st === 'hook' ? 2.4 : st === 'box' ? 1.7 : 3), B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, lit = o.lit !== false, lights: Built['lights'] = [], faces: Built['faces'] = {};
  const hangOne = (p: V3, r: number, shape: 'round' | 'tall', key: string) => { const l = place(paperLantern(g, { ...o, r, shape, cord: 0.1, ...(o.color ? { color: o.color } : {}), lit }), p); lights.push(...l.lights); faces[key] = l.faces.front; };
  const part = g.group(() => {
    if (st === 'hook') {
      const q = curve([[0, -0.2, 0], [0.01, H * 0.3, 0], [0.04, H * 0.62, 0], [0.13, H * 0.87, 0], [0.33, H, 0], [0.55, H * 0.965, 0]], 16);
      g.tube(q, (t) => 0.045 * (1 - 0.6 * t), { ...w, sides: 7, color: C.willow }); for (const t of [0.22, 0.5]) g.cyl(0.05, 0.05, 0.025, { ...w, sides: 7, color: mix(C.willow, B.wood2, 0.4), line: 'thin' }).move(0.02 + 0.02 * t, H * t, 0);
      hangOne([0.55, H * 0.965, 0], 0.22, 'round', 'lamp');
    } else if (st === 'box') {
      g.box(0.13, H * 0.66, 0.13, { ...w, color: B.wood2, bevel: 0.015 }).move(0, -0.05, 0); g.prism(4, 0.2, 0.14, { kind: 'stone', word, color: palOf(o).ground.stone2, bevel: 0.02 }).move(0, -0.04, 0);
      const y = H * 0.62, s = 0.36, h = H * 0.25; g.box(s + 0.08, 0.05, s + 0.08, { ...w, color: B.wood2 }).move(0, y - 0.03, 0);
      g.box(s, h, s, { color: o.color ?? B.glow, kind: lit ? 'emissive' : 'paper', word }).move(0, y + 0.02, 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.04, h, 0.04, { ...w, color: B.wood2 }).move(x * s / 2, y + 0.02, z * s / 2); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) g.box(a ? 0.02 : s, 0.022, a ? s : 0.02, { ...w, color: B.wood2, line: 'thin' }).move(a * s / 2, y + h * 0.62, b * s / 2);
      g.group(() => hipRoof(g, 4, 0.36, 0.17, { color: B.roof, kind: 'wood', word, curl: 0.12, sag: 1.2 })).move(0, y + h + 0.05, 0); g.cyl(0.045, 0.03, 0.08, { ...w, sides: 6, color: B.wood2 }).move(0, y + h + 0.2, 0);
      if (lit) lights.push({ at: [0, y + h / 2, 0], r: 1.8 }); faces.lamp = { at: [0, y + 0.02 + h / 2, s / 2 + 0.006], normal: [0, 0, 1], up: [0, 1, 0], w: s * 0.8, h: h * 0.8 };
    } else {
      g.cyl(0.1, 0.075, H, { ...w, sides: 10, color: B.wood2, rings: 2 }).move(0, -0.05, 0); g.cyl(0.15, 0.13, 0.26, { ...w, sides: 10, color: B.black, bevel: 0.03 }).move(0, -0.03, 0);
      bar(g, Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * 0.62, H * 0.87 + 0.09 * u * u, 0] as const; }), 0.07, 0.08, { ...w, color: B.wood2 });
      for (const s of [-1, 1]) g.beam([s * 0.05, H * 0.72, 0], [s * 0.34, H * 0.875, 0], 0.045, 0.05, { ...w, color: B.wood2 }); g.cone(0.14, 0.16, { ...w, sides: 8, color: B.roof2 }).move(0, H - 0.06, 0);
      hangOne([-0.56, H * 0.87 + 0.03, 0], 0.21, 'tall', 'lamp'); hangOne([0.56, H * 0.87 + 0.03, 0], 0.21, 'tall', 'lampB');
    }
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: 0.13 }], lights, faces, at: { lamp: lights[0]?.at ?? [0, H * 0.8, 0], front: [0, 0, 0.9] } });
}
export interface NoticeOpts extends PropOpts { /** Of the board. Default 0.86 x 0.56 */ w?: number; h?: number; /** Middle of the board above the ground. Default 1.25 */ y?: number; /** 'roof' = under a little roof on two posts (default). 'plain' = a board nailed to one crooked post */ style?: 'roof' | 'plain' }
/** A board to write on. faces.board. */
export function noticePost(g: Geo, o: NoticeOpts = {}): Built {
  const st = o.style ?? 'roof', W = o.w ?? 0.86, H = o.h ?? 0.56, Y = o.y ?? 1.25, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word }, lean = st === 'plain' ? 0.05 : 0;
  const part = g.group(() => { g.group(() => {
    if (st === 'roof') {
      for (const x of [-1, 1]) g.box(0.085, Y + H / 2 + 0.24, 0.085, { ...w, color: B.wood2, bevel: 0.012 }).move(x * (W / 2 + 0.02), -0.1, 0);
      g.box(W + 0.3, 0.06, 0.07, { ...w, color: B.wood2 }).move(0, Y - H / 2 - 0.09, 0);
      for (const s of [-1, 1]) g.box(W + 0.52, 0.04, 0.36, { ...w, color: mix(B.wood2, B.roof2, 0.4), bevel: 0.01 }).rotX(s * 0.6).move(0, Y + H / 2 + 0.17, s * 0.14); g.box(W + 0.56, 0.07, 0.09, { ...w, color: B.wood2, bevel: 0.015 }).move(0, Y + H / 2 + 0.25, 0);
    } else { g.cyl(0.07, 0.055, Y + H * 0.62, { ...w, sides: 7, color: B.wood2, rings: 3 }).move(0, -0.15, -0.045); for (const y of [-1, 1]) g.cyl(0.018, 0.018, 0.02, { kind: 'metal', word, sides: 6, color: B.black }).rotX(Math.PI / 2).move(0, Y + y * H * 0.3, 0.03); }
    const n = 3; for (let i = 0; i < n; i++) g.box(W + (st === 'plain' ? 0.05 * hash3(i, 3, 1, o.seed ?? 1) : 0), H / n - 0.008, 0.035, { ...w, color: mix(B.wood, B.straw, 0.35 + 0.15 * hash3(i, 1, 1, o.seed ?? 1)), bevel: 0.008, line: 'thin' }).move(0, Y - H / 2 + (i * H) / n, 0);
  }).rotZ(lean); }, lineOf(o));
  return built(part, { block: st === 'roof' ? [[[-W / 2 - 0.1, -0.1], [W / 2 + 0.1, -0.1], [W / 2 + 0.1, 0.1], [-W / 2 - 0.1, 0.1]]] : [{ x: 0, z: 0, r: 0.12 }], faces: { board: { at: [-lean * Y, Y, 0.026], normal: [0, 0, 1], up: [-Math.sin(lean), Math.cos(lean), 0], w: W * 0.88, h: H * 0.8 } }, at: { front: [0, 0, 1], top: [0, Y + H / 2 + 0.3, 0] } });
}
export interface SignArm { /** Where it points, radians: 0 = +X, PI = -X, PI/2 = away from the viewer, or 'up'. */ to: number | 'up'; y?: number }
/** A stone post with one arm for each way, pointed at its end. faces.arm0, arm1 ... (dark, for a sign). */
export function signpost(g: Geo, o: PropOpts & { arms?: readonly SignArm[]; height?: number; size?: number } = {}): Built {
  const arms = o.arms ?? [{ to: 0 }], H = o.height ?? 1.5 + arms.length * 0.25, S = o.size ?? 0.46, P = palOf(o), G = P.ground, word = o.word ?? 0, c = { kind: 'stone' as const, word }, faces: Built['faces'] = {};
  const part = g.group(() => {
    g.prism(4, 0.19, H, { ...c, color: G.stone, top: 0.15, bevel: 0.02 }).move(0, -0.1, 0).shade(0.7, 1); g.prism(4, 0.34, 0.16, { ...c, color: G.stone2, bevel: 0.03 }).move(0, -0.05, 0);
    let y = H - 0.42; arms.forEach((a, i) => {
      if (a.to === 'up') { const t = a.y ?? H - 0.12; g.plate([[-S * 0.42, 0], [S * 0.42, 0], [S * 0.42, S * 1.05], [0, S * 1.5], [-S * 0.42, S * 1.05]], 0.14, { ...c, color: G.stone, bevel: 0.025 }).move(0, t, 0.02); g.plate([[-S * 0.33, S * 0.08], [S * 0.33, S * 0.08], [S * 0.33, S], [0, S * 1.33], [-S * 0.33, S]], 0.02, { kind: 'matte', word, color: P.built.slate }).move(0, t, 0.1); faces['arm' + i] = { at: [0, t + S * 0.62, 0.115], normal: [0, 0, 1], up: [0, 1, 0], w: S * 0.62, h: S * 0.9 }; return; }
      const t = a.y ?? y, back = Math.sin(a.to), s = Math.cos(a.to) >= 0 ? 1 : -1, L = S * 1.95, sh: V2[] = [[0.02, -S * 0.46], [L * 0.76, -S * 0.46], [L, 0], [L * 0.76, S * 0.46], [0.02, S * 0.46]]; y = t - S * 1.12;
      const f = sh.map(([x, q]) => [s * (0.1 + (x - 0.1) * 0.93 + 0.02), q * 0.8] as const);
      g.group(() => { g.plate(s > 0 ? sh : sh.map(([x, q]) => [-x, q] as const).reverse(), 0.13, { ...c, color: G.stone, bevel: 0.025 }).move(0, t, 0.05); g.plate(s > 0 ? f : [...f].reverse(), 0.02, { kind: 'matte', word, color: P.built.slate }).move(0, t, 0.125); }).rotY(s * back * 0.7);
      const b = s * back * 0.7, X = s * L * 0.44, Z = 0.14; faces['arm' + i] = { at: [X * Math.cos(b) + Z * Math.sin(b), t, -X * Math.sin(b) + Z * Math.cos(b)], normal: [Math.sin(b), 0, Math.cos(b)], up: [0, 1, 0], w: S * 1.2, h: S * 0.7 };
    });
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: 0.25 }], faces, at: { front: [0, 0, 1], top: [0, H, 0] } });
}
/**
 * The old post box, one in every act: a lacquered pillar with a dark slot, long out of use. Its broad flat lid is made for a fox to sit on:
 * faces.top lies under it. at.sit, at.slot.
 */
export function postBox(g: Geo, o: PropOpts & { height?: number } = {}): Built {
  const H = o.height ?? 1.12, P = palOf(o), B = P.built, G = P.ground, word = o.word ?? 0, red = mix(C.vermilionDeep, C.stoneDeep, 0.22), w = { kind: 'wood' as const, word }, r = 0.27;
  const part = g.group(() => {
    g.prism(8, 0.42, 0.18, { kind: 'stone', word, color: G.stone2, bevel: 0.03 }).move(0, -0.06, 0);
    g.lathe([[r * 1.12, 0], [r * 1.12, 0.1], [r, 0.14], [r * 0.97, H - 0.24], [r * 1.05, H - 0.16], [0, H - 0.16]], { ...w, sides: 20, crease: 30, color: red }).move(0, 0.1, 0).shade(0.65, 1);
    g.lathe([[r * 1.05, 0], [r * 1.42, 0.045], [r * 1.42, 0.1], [r * 1.3, 0.125], [0, 0.125]], { ...w, sides: 20, crease: 30, color: B.black }).move(0, H - 0.08, 0);
    // The slot with its little eave, and the door the postman used.
    g.box(0.3, 0.05, 0.1, { ...w, color: B.black, bevel: 0.012 }).move(0, H * 0.72 + 0.075, r * 0.93); g.box(0.25, 0.055, 0.03, { kind: 'ink', word, color: B.black }).move(0, H * 0.72, r * 0.985);
    g.box(0.27, H * 0.3, 0.03, { ...w, color: mix(red, B.black, 0.2), bevel: 0.01 }).move(0, H * 0.27, r * 0.98); g.sphere(0.022, { seg: 7, kind: 'metal', word, color: B.gold }).move(0.085, H * 0.42, r * 1.05);
    g.ico(0.13, 1, { kind: 'ground', word, color: G.moss, line: 'thin' }).noise(0.03, 7).scale(1.3, 0.4, 0.8).move(-0.24, 0.12, 0.22);
  }, lineOf(o));
  const y = H + 0.048;
  return built(part, { block: [{ x: 0, z: 0, r: 0.42 }], faces: { top: { at: [0, y, 0], normal: [0, 1, 0], up: [0, 0, -1], w: 0.52, h: 0.52 } }, at: { sit: [0, y, 0], slot: [0, H * 0.75, r + 0.05], front: [0, 0, 1.05] } });
}
/** A stake with a notch at the top for the string of a tag. at.knot. */
export function stake(g: Geo, o: PropOpts & { height?: number } = {}): Built {
  const H = o.height ?? 0.9, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, sides: 7 };
  const part = g.group(() => { g.cyl(0.05, 0.04, H, { ...w, color: B.wood, rings: 2 }).move(0, -0.12, 0).rotZ(0.04); g.cyl(0.046, 0.046, 0.05, { ...w, color: B.rope, kind: 'cloth', line: 'thin' }).move(-H * 0.034, H - 0.26, 0); g.cone(0.041, 0.05, { ...w, color: mix(B.wood, B.straw, 0.5) }).move(-H * 0.036, H - 0.12, 0); }, lineOf(o));
  return built(part, { at: { knot: [-H * 0.034, H - 0.25, 0.05] } });
}
/** A bench. 'stone' with a back that has room for a sign (faces.back), 'wood' = planks on two blocks. at.sitL, at.sitR: hips; both look along +Z. */
export function bench(g: Geo, o: PropOpts & { width?: number; style?: 'stone' | 'wood'; back?: boolean } = {}): Built {
  const st = o.style ?? 'stone', W = o.width ?? 2.3, P = palOf(o), G = P.ground, B = P.built, word = o.word ?? 0, c = { kind: 'stone' as const, word }, w = { kind: 'wood' as const, word }, y = 0.46, D = 0.62, bh = 1.18;
  const part = g.group(() => {
    if (st === 'stone') {
      for (const s of [-1, 1]) g.box(0.34, y - 0.08, D * 0.86, { ...c, color: G.stone2, bevel: 0.03 }).move(s * W * 0.33, -0.06, 0).shade(0.55, 0.9);
      g.extrude([[-W / 2, -D / 2], [W / 2 - 0.04, -D / 2 - 0.02], [W / 2 + 0.03, D * 0.36], [W / 2 - 0.08, D / 2], [-W * 0.1, D / 2 + 0.03], [-W / 2 + 0.05, D / 2 - 0.02]], 0.15, { ...c, color: G.stone, bevel: 0.035, crease: 40 }).move(0, y - 0.15, 0);
      if (o.back !== false) { const X = W / 2 - 0.06; g.plate([[-X, y - 0.02], [X, y - 0.02], [X * 0.97, bh * 0.82], [X * 0.72, bh * 0.98], [X * 0.2, bh * 1.03], [-X * 0.35, bh], [-X * 0.85, bh * 0.92], [-X, bh * 0.7]], 0.15, { ...c, color: G.stone, bevel: 0.035, crease: 40 }).move(0, 0, -D / 2 + 0.05).shade(0.78, 1); g.plate([[-0.34, y + 0.09], [0.34, y + 0.09], [0.36, bh * 0.92], [-0.36, bh * 0.9]], 0.02, { kind: 'matte', word, color: B.slate }).move(0, 0, -D / 2 + 0.135); }
    } else {
      for (const s of [-1, 1]) g.box(0.12, y - 0.06, D * 0.8, { ...w, color: B.wood2, bevel: 0.015 }).move(s * W * 0.37, -0.04, 0); for (let i = 0; i < 3; i++) g.box(W, 0.055, D / 3 - 0.02, { ...w, color: mix(B.wood, B.grey, 0.3 * i), bevel: 0.012 }).move(0, y - 0.055, (i - 1) * D / 3);
      if (o.back !== false) { for (const s of [-1, 1]) g.box(0.07, 0.62, 0.06, { ...w, color: B.wood2 }).rotX(-0.14).move(s * W * 0.4, y - 0.05, -D / 2); for (const k of [0.24, 0.46]) g.box(W, 0.13, 0.035, { ...w, color: B.wood, bevel: 0.01 }).rotX(-0.14).move(0, y + k, -D / 2 - 0.02 - k * 0.14); }
    }
  }, lineOf(o));
  return built(part, { block: [[[-W / 2, -D / 2 - 0.08], [W / 2, -D / 2 - 0.08], [W / 2, D / 2], [-W / 2, D / 2]]], faces: st === 'stone' && o.back !== false ? { back: { at: [0, (y + 0.09 + bh * 0.91) / 2, -D / 2 + 0.15], normal: [0, 0, 1], up: [0, 1, 0], w: 0.56, h: 0.56 } } : {}, at: { sitL: [-W * 0.26, y, 0.06], sitR: [W * 0.26, y, 0.06], front: [0, 0, D / 2 + 0.6] } });
}
/** What a felled tree leaves. at.top. */
export function stump(g: Geo, o: PropOpts & { r?: number; h?: number } = {}): Built {
  const r = o.r ?? 0.34, h = o.h ?? 0.4, B = palOf(o).built, G = palOf(o).ground, word = o.word ?? 0, seed = o.seed ?? 1, n = 11, wob = (i: number) => 1 + 0.16 * (hash3(i, 1, 1, seed) - 0.5);
  const part = g.group(() => {
    g.sheet(n, 3, (u, v) => { const i = Math.round(u * n) % n, a = (i / n) * TAU, q = r * wob(i) * (v < 0.1 ? 1.5 + 0.5 * hash3(i, 5, 1, seed) : v < 0.5 ? 1.14 : 1); return [Math.sin(a) * q, v < 0.1 ? -0.06 : v * h * (1 + 0.06 * Math.sin(a + seed)), Math.cos(a) * q]; }, { closedU: true, kind: 'wood', word, color: mix(C.bark, B.wood2, 0.4) }).smooth(40).shade(0.6, 1);
    const top = (k: number, c: Col, dy: number) => g.poly(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * wob(i) * k; return [Math.sin(a) * q, h * (1 + 0.06 * Math.sin(a + seed)) + dy, Math.cos(a) * q] as const; }), { kind: 'wood', word, color: c, line: 'thin' });
    top(0.985, mix(B.wood, B.straw, 0.65), 0.001); top(0.66, mix(B.wood, B.straw, 0.4), 0.004); top(0.36, mix(B.wood, B.straw, 0.7), 0.007);
    g.ico(r * 0.42, 1, { kind: 'ground', word, color: G.moss, line: 'thin' }).noise(0.04, 6, seed).scale(1.2, 0.5, 0.8).move(-r * 0.85, 0.05, r * 0.65);
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: r * 1.1 }], at: { top: [0, h + 0.01, 0] } });
}
/** Bare earth inside a ring of kerb stones: here something can be planted. The stone in front is bigger and has a face (faces.kerb: 一 二 三). at.centre. */
export function plantingRing(g: Geo, o: PropOpts & { r?: number; kerb?: boolean } = {}): Built {
  const r = o.r ?? 0.85, G = palOf(o).ground, B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 6, n = Math.max(8, Math.round((r * TAU) / 0.42)), c = { kind: 'stone' as const, word };
  const part = g.group(() => {
    g.lathe([[r, 0.0], [r * 0.7, 0.05], [0, 0.07]], { sides: 18, crease: 80, kind: 'ground', word, line: 'thin', color: mix(G.earth, C.bark, 0.25) });
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, h = (k: number) => hash3(i, k, 13, seed), w = ((r * TAU) / n) * (0.86 + 0.1 * h(1)); if (o.kerb !== false && Math.abs(Math.sin(a) * r) < 0.27 && Math.cos(a) > 0) continue; g.box(w, 0.2 + 0.05 * h(2), 0.2 + 0.04 * h(3), { ...c, color: mix(mix(G.stone, G.stone2, h(4)), G.moss, h(5) > 0.7 ? 0.4 : 0), bevel: 0.04 }).rotX((h(6) - 0.5) * 0.1).rotY(a + (h(7) - 0.5) * 0.08).move(Math.sin(a) * r, -0.06, Math.cos(a) * r); }
    if (o.kerb !== false) { g.box(0.56, 0.46, 0.26, { ...c, color: G.stone, bevel: 0.05 }).move(0, -0.08, 0).rotX(-0.14).move(0, 0, r + 0.02); g.box(0.4, 0.28, 0.02, { kind: 'matte', word, color: B.slate, bevel: 0.006 }).move(0, 0.03, 0.132).rotX(-0.14).move(0, 0, r + 0.02); }
  }, lineOf(o));
  const s = Math.sin(0.14), k = Math.cos(0.14);
  return built(part, { block: [{ x: 0, z: 0, r: r + 0.1 }], faces: { kerb: { at: [0, 0.17 * k + 0.146 * s, r + 0.02 + 0.146 * k - 0.17 * s], normal: [0, s, k], up: [0, k, -s], w: 0.36, h: 0.25 } }, at: { centre: [0, 0.06, 0], front: [0, 0, r + 0.9] } });
}
/** A flat round stone to stand on and look from. faces.top for the sign in it; mossy: true for the hidden ones. at.stand. */
export function lookingStone(g: Geo, o: PropOpts & { r?: number; mossy?: boolean } = {}): Built {
  const r = o.r ?? 0.6, G = palOf(o).ground, B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 8, c = { kind: 'stone' as const, word }, n = 13, ring = (k: number): V2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * k * (0.95 + 0.1 * hash3(i, 2, 3, seed)); return [Math.cos(a) * q, Math.sin(a) * q * 0.94] as const; });
  const part = g.group(() => {
    g.extrude(ring(1), 0.16, { ...c, color: o.mossy ? mix(G.stone2, G.moss, 0.45) : G.stone, bevel: 0.04, crease: 50 }).move(0, -0.05, 0);
    g.extrude(circle(r * 0.66, 22), 0.012, { kind: 'matte', word, color: B.slate, crease: 40 }).move(0, 0.108, 0);
    if (o.mossy) for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.7; g.ico(0.17, 1, { kind: 'ground', word, color: G.moss, line: 'thin' }).noise(0.04, 6, i).scale(1.3, 0.4, 0.9).move(Math.sin(a) * r * 0.93, 0.06, Math.cos(a) * r * 0.88); }
  }, lineOf(o));
  return built(part, { faces: { top: { at: [0, 0.124, 0], normal: [0, 1, 0], up: [0, 0, -1], w: r * 1.0, h: r * 1.0 } }, at: { stand: [0, 0.12, 0] } });
}
/** A rope on low posts along any line on the ground (the edge of a cliff). Posts stand `every` metres. boards: where little boards hang, 0..1 along the line: faces.board0, board1 ... */
export function ropeLine(g: Geo, pts: readonly V3[], o: PropOpts & { every?: number; h?: number; boards?: readonly number[]; boardW?: number } = {}): Built {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); const total = L[L.length - 1], n = Math.max(1, Math.round(total / (o.every ?? 1.8))), h = o.h ?? 0.72, B = palOf(o).built, word = o.word ?? 0, seed = o.seed ?? 5, faces: Built['faces'] = {}, bw = o.boardW ?? 0.42;
  const at = (s: number): V3 => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), a = pts[i - 1], b = pts[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  const posts = Array.from({ length: n + 1 }, (_, i) => at((i / n) * total)), tops = posts.map((p, i): V3 => [p[0] + 0.05 * (hash3(i, 1, 2, seed) - 0.5), p[1] + h * (0.86 + 0.08 * hash3(i, 2, 2, seed)), p[2]]);
  const part = g.group(() => {
    posts.forEach((p, i) => { g.rod([p[0], p[1] - 0.25, p[2]], [tops[i][0], p[1] + h, tops[i][2]], 0.062, { r1: 0.052, sides: 7, color: B.wood2, kind: 'wood', word, bevel: 0.012 }); });
    for (let i = 0; i < n; i++) rope(g, hang(tops[i], tops[i + 1], 0.13 + 0.06 * hash3(i, 3, 2, seed), 7), 0.03, o);
    (o.boards ?? []).forEach((t, i) => { const s = t * n, k = Math.min(n - 1, Math.floor(s)), a = tops[k], b = tops[k + 1], m = hang(a, b, 0.16, 8), q = m[Math.max(2, Math.min(6, Math.round((s - k) * 8)))], yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) , bh = bw * 0.62, y = q[1] - 0.1 - bh / 2;
      g.group(() => { for (const x of [-1, 1]) g.tube([[x * bw * 0.36, 0.0, 0], [x * bw * 0.36, -0.12, 0.012]], 0.01, { sides: 4, color: B.rope, kind: 'cloth', line: 'thin', word }); g.box(bw, bh, 0.03, { color: mix(B.wood, B.straw, 0.4), kind: 'wood', word, bevel: 0.01 }).move(0, -0.1 - bh, 0); }).rotY(yaw).move(q[0], q[1], q[2]);
      faces['board' + i] = { at: [q[0] + Math.sin(yaw) * 0.018, y, q[2] + Math.cos(yaw) * 0.018], normal: [Math.sin(yaw), 0, Math.cos(yaw)], up: [0, 1, 0], w: bw * 0.86, h: bh * 0.8 }; });
  }, lineOf(o));
  const block: Built['block'] = []; for (let i = 0; i < n; i++) { const a = posts[i], b = posts[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * 0.08, nz = (dx / l) * 0.08; block.push([[a[0] + nx, a[2] + nz], [b[0] + nx, b[2] + nz], [b[0] - nx, b[2] - nz], [a[0] - nx, a[2] - nz]]); }
  return built(part, { block, faces });
}
/** Something is going on over there: the dark roof of a stage far away, its paper wall glowing, rows of lanterns. For the background only. About 7 m wide. */
export function farStage(g: Geo, o: PropOpts & { width?: number; lit?: boolean } = {}): Built {
  const W = o.width ?? 7, k = W / 7, B = palOf(o).built, word = o.word ?? 0, w = { kind: 'wood' as const, word, line: 'thin' as const }, em = { kind: o.lit === false ? ('paper' as const) : ('emissive' as const), word, line: 'thin' as const };
  const part = g.group(() => {
    g.box(5.2 * k, 0.5 * k, 2.4 * k, { ...w, color: B.wood2 }); g.box(4.4 * k, 2 * k, 0.12 * k, { ...em, color: B.glow }).move(0, 0.5 * k, -0.7 * k);
    for (const x of [-2.35, 2.35]) g.box(0.24 * k, 2.3 * k, 0.24 * k, { ...w, color: B.wood2 }).move(x * k, 0.4 * k, 0.8 * k);
    const slope = (...q: V3[]) => { const r = g.begin({ color: B.roof2, kind: 'roof', word }), v = q.map((p, i) => g.v(...p, p[0], i < 2 ? 0 : 0.7)); if (v.length === 4) g.q(v[0], v[1], v[2], v[3]); else g.t(v[0], v[1], v[2]); g.end(r); }; // front, two sides
    slope([-3.3 * k, 2.5 * k, 1.3 * k], [3.3 * k, 2.5 * k, 1.3 * k], [2.5 * k, 3.7 * k, -0.2 * k], [-2.5 * k, 3.7 * k, -0.2 * k]); slope([-3 * k, 2.6 * k, -1.4 * k], [-3.3 * k, 2.5 * k, 1.3 * k], [-2.5 * k, 3.7 * k, -0.2 * k]); slope([3.3 * k, 2.5 * k, 1.3 * k], [3 * k, 2.6 * k, -1.4 * k], [2.5 * k, 3.7 * k, -0.2 * k]);
    g.box(5.3 * k, 0.22 * k, 0.3 * k, { ...w, color: B.black }).move(0, 3.62 * k, -0.2 * k); g.box(6.5 * k, 0.12 * k, 0.1 * k, { ...w, color: B.black }).move(0, 2.42 * k, 1.3 * k);
    for (let i = 0; i < 7; i++) g.sphere(0.15 * k, { ...em, seg: 6, color: i % 3 === 1 ? C.ember : B.glow }).scale(1, 1.2, 1).move((i - 3) * 0.92 * k, 2.16 * k, 1.34 * k);
    for (const s of [-1, 1]) { g.rod([s * 3.5 * k, 0, 1.2 * k], [s * 3.6 * k, 3.4 * k, 1.2 * k], 0.05 * k, { ...w, color: B.wood2, sides: 5 }); g.tube(Array.from({ length: 6 }, (_, i) => [s * (3.6 + 0.6 * i) * k, (3.35 - 0.52 * i + 0.09 * i * i) * k, 1.2 * k] as const), 0.02 * k, { sides: 3, color: B.black, kind: 'cloth', word }); for (let i = 0; i < 4; i++) g.sphere(0.13 * k, { ...em, seg: 6, color: B.glow }).move(s * (3.6 + 0.62 * (i + 0.6)) * k, (3.1 - 0.52 * i + 0.09 * i * i) * k, 1.2 * k); }
  }, { line: 'thin', ...(o.line ? { line: o.line } : {}) });
  return built(part, { at: { stage: [0, 0.5 * k, 0] } });
}
