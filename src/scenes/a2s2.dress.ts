/** II-2 Echo Pools: everything people have put there. Old signs, a red pair of bridge posts with nothing between them, a rope that says "edge" every few metres. */
import { bridgePost, farStage, noticePost, place, postBox, punt, ropeLine, signStone, stoneLantern } from '../kit/arch';
import type { Built } from '../kit/arch/common';
import { PIGMENT } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { curve, lerp, rng, type Geo, type V2, type V3 } from '../kit/geo';
import type { SignDef, WrittenSign } from '../game/signs';
import type { Stage } from '../game/stage';
import type { Mesh } from 'three';
import { AT, CUP, land, RIM_L, RIM_R, rimX, SPAN, WATER, type Channels } from './a2s2.place';

const on = ([x, z]: V2, up = 0): V3 => [x, land(x, z) + up, z];
type F = Built['faces'][string];
/** Writing that lies on a face of a prop. */
const lie = (f: F): { at: V3; yaw: number; lean: number } => ({ at: [f.at[0] + f.normal[0] * 0.02, f.at[1] + f.normal[1] * 0.02, f.at[2] + f.normal[2] * 0.02], yaw: Math.atan2(f.normal[0], f.normal[2]), lean: Math.asin(Math.max(-1, Math.min(1, f.normal[1]))) });

/** Cut into the dark face of an old stone: pale, or nobody can read it at night. */
const PALE = '#f3eee0';
/** Writing that nobody needs before its time: 雨 · 紙 · 手 and て · the note · 花 and はな · はし on the ropes. */
export type Later = 'rain' | 'tray' | 'te' | 'note' | 'hana' | 'rim';
/** The front of an old stone, and the crust of lime over it: as long as nobody needs the sign, the stone is pale and blank like all the others. */
const CRUST = { round: [[-0.4, -0.04], [0.42, -0.04], [0.53, 0.2], [0.55, 0.52], [0.42, 0.83], [0.12, 1], [-0.22, 0.98], [-0.47, 0.76], [-0.55, 0.42], [-0.5, 0.12]], point: [[-0.54, -0.04], [0.55, -0.04], [0.5, 0.26], [0.32, 0.6], [0.14, 0.92], [0.02, 1], [-0.12, 0.94], [-0.34, 0.58], [-0.48, 0.28]] } as const satisfies Record<string, readonly V2[]>;
export interface Dressed { /** falls off when its writing comes back */ crust: Partial<Record<Later, Mesh>>; later: Record<Later, WrittenSign[]>; /** which of it can be read by now */ shown: Set<Later>; /** stone of the flower bed */ hana: V3; /** opens the flowers, 0 .. 40 m from the bowl */ bloom: { value: number }; /** 0 = the two rocks are dry .. 1 = soaked */ wet: { value: number }; /** the open end of the box: the fox sits there */ box: V3; note: V3; rain: V3; /** top of the rain stone */ frogStone: V3; te: V3; kyo: V3; ki: V3 }

/** A leaning rock on two others: the only roof over there. */
function shelter(g: Geo, at: V3, word: number): void {
  g.group(() => {
    g.ico(1, 2, { kind: 'rock', color: PIGMENT.slate, line: 'bold' }).noise(0.16, 1.4).scale(1.75, 0.34, 1.25).rotZ(-0.17).rotX(0.16).move(0, 2.08, -0.1);
    g.ico(1, 2, { kind: 'rock', color: PIGMENT.stoneDeep }).noise(0.18, 1.6).scale(0.62, 1.25, 0.8).rotZ(0.10).move(1.12, 0.85, -0.15);
    g.ico(1, 2, { kind: 'rock', color: PIGMENT.slate }).noise(0.18, 1.8).scale(0.45, 1.05, 0.55).rotZ(-0.16).move(-1.15, 0.80, -0.75);
    g.ico(1, 1, { kind: 'ground', color: '#6da06a', line: 'thin' }).noise(0.10, 2).scale(1.35, 0.16, 0.9).rotZ(-0.17).move(-0.1, 2.36, -0.15);
  }, { word }).scale(1, 0.78, 1).move(at[0], at[1], at[2]);
}
/** The stone frog with its leaf: it sits on the rain stone and shows what the sign means. */
function stoneFrog(g: Geo, at: V3, word: number): void {
  g.group(() => {
    const st = { kind: 'stone' as const, color: '#8d978f' }; g.ico(1, 2, st).scale(0.15, 0.12, 0.15).move(0, 0.12, 0); g.ico(1, 2, st).scale(0.135, 0.10, 0.12).move(0, 0.25, 0.05);
    for (const q of [1, -1]) { g.ico(1, 1, st).scale(0.045, 0.05, 0.045).move(q * 0.075, 0.33, 0.06); g.ico(1, 1, { kind: 'ink', color: '#262a2c' }).scale(0.018, 0.02, 0.012).move(q * 0.078, 0.335, 0.105); g.ico(1, 1, st).scale(0.055, 0.05, 0.09).move(q * 0.13, 0.05, 0.07); }
    g.tube([[0.12, 0.14, 0.08], [0.17, 0.32, 0.07], [0.12, 0.48, 0.02]], 0.022, { ...st, sides: 6 }); g.tube([[0.12, 0.44, 0.02], [0.08, 0.62, 0.0]], 0.012, { sides: 5, color: '#5f8a4e', kind: 'foliage' });
    g.sheet(12, 4, (u, v) => { const a = u * Math.PI * 2, r = (1 - v) * (0.34 + 0.04 * Math.cos(a * 2)); return [0.05 + Math.sin(a) * r, 0.66 - r * r * 0.9 + 0.02 * Math.cos(a * 6) * (1 - v), Math.cos(a) * r * 0.85]; }, { closedU: true, double: true, color: '#7fae62', kind: 'foliage', line: 'normal' });
  }, { word }).scale(1.25).rotY(0.25).move(at[0], at[1], at[2]);
}

/** Eighty flowers, asleep in the grass of the whole bank. They open from the bowl outwards. */
function blossoms(ctx: SceneCtx, W: Channels): { value: number } {
  const bloom = { value: 0 }, g = ctx.geo(35), R = rng(35);
  g.tube([[0, 0, 0], [0.015, 0.12, 0], [0, 0.22, 0]], 0.010, { sides: 4, color: '#5f9a5a', kind: 'foliage', line: 'thin', word: W.hana });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283, d = (r: number, u: number, y: number): V3 => [Math.sin(a + u) * r, 0.22 + y, Math.cos(a + u) * r]; g.poly([d(0.012, 0, 0), d(0.085, -0.55, 0.035), d(0.135, -0.18, 0.05), d(0.135, 0.18, 0.05), d(0.085, 0.55, 0.035)], { double: true, color: '#f29bb4', kind: 'paper', word: W.hana, line: 'normal' }); }
  g.sphere(0.032, { seg: 7, color: '#f2c14a', word: W.hana }).move(0, 0.245, 0);
  const at: { at: V3; yaw: number; scale: number; bright: number }[] = []; for (let i = 0; i < 400 && at.length < 86; i++) { const x = R.range(-19, -6.4), z = R.range(-6.5, 11.5); if (x > rimX(RIM_L, z) - 1.0 || Math.hypot(x - CUP.x, z - CUP.z) < 2.0 || Math.hypot(x - AT.flowers[0], z - AT.flowers[1]) < 0.6) continue; at.push({ at: [x, land(x, z) - 0.01, z], yaw: R.range(0, 6), scale: R.range(0.9, 1.7), bright: R.range(0.85, 1.12) }); }
  for (let i = 0; i < 12; i++) { const a = R.range(0, 6.28), r = R.range(0.5, 1.3), x = AT.flowers[0] + Math.cos(a) * r, z = AT.flowers[1] + Math.sin(a) * r * 0.7; at.push({ at: [x, land(x, z) - 0.01, z], yaw: a, scale: R.range(1.2, 1.7), bright: 1 }); }
  const m = ctx.own(worldMaterial({ inst: true, uniforms: { uBloom: bloom }, head: 'uniform float uBloom;', vert: `{ vec3 c = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float bed = step(distance(c.xz, vec2(${AT.flowers[0].toFixed(2)}, ${AT.flowers[1].toFixed(2)})), 1.6), k = clamp((uBloom - distance(c.xz, vec2(${CUP.x.toFixed(2)}, ${CUP.z.toFixed(2)}))) * .8, 0., 1.); k = max(k, bed * .55); k = k * k * (3. - 2. * k) * (1. + .35 * sin(k * 3.14)); wp = c + (wp - c) * k; }` }));
  const q = ctx.instances(g, at, { material: m, shadow: false }); q.frustumCulled = false; return bloom;
}

/** Where a leaf hangs in front of a stone: far enough that the same sign on the stone stays behind it. */
const before = (f: { at: V3; yaw: number }): V3 => [f.at[0] + Math.sin(f.yaw) * 0.17, f.at[1], f.at[2] + Math.cos(f.yaw) * 0.17];

export async function dress(ctx: SceneCtx, g: Stage, W: Channels): Promise<Dressed> {
  const m = ctx.geo(31), blocks = ctx.nav, out = { later: { rain: [], tray: [], te: [], note: [], hana: [], rim: [] }, shown: new Set(), crust: {} } as unknown as { -readonly [K in keyof Dressed]: Dressed[K] };
  const sign = (group: Later, s: SignDef): void => { const w = g.sign({ ...s, when: () => out.shown.has(group) }); w.opacity(0); out.later[group].push(w); };
  const crust = (group: Later, shape: keyof typeof CRUST, at: V2, yaw: number, H: number, W1: number, word: number): void => { const c = ctx.geo(38), D = Math.min(0.55, W1 * 0.36); c.plate(CRUST[shape].map(([x, y]) => [x * W1 * 0.95, H * 0.5 + (y - 0.5) * H * 0.95] as const), 0.05, { color: '#dcd8cc', kind: 'stone', word, bevel: 0.015 }).move(0, 0, D / 2 + 0.035).rotX(-0.06); const q = ctx.prop(c, { shadow: false }); q.position.set(...on(at)); q.rotation.y = yaw; out.crust[group] = q; };
  crust('rain', 'round', AT.rain, 0.30, 1.45, 1.15, W.ame); crust('te', 'point', AT.te, 0.18, 1.15, 1.15 * 0.72, W.ame); crust('hana', 'point', AT.flowers, 0.25, 0.95, 0.95 * 0.72, W.hana);
  const put = (b: Built): Built => { for (const f of b.block) blocks.block(f); return b; };
  // ── rain stone, under the willow
  const rs = put(place(signStone(m, { shape: 'round', height: 1.45, width: 1.15, word: W.ame, seed: 4, line: 'bold' }), on(AT.rain), 0.30)); out.rain = on(AT.rain); const top: V3 = [AT.rain[0] - 0.02, land(...AT.rain) + 1.40, AT.rain[1] - 0.05]; stoneFrog(m, top, W.ame); out.frogStone = top;
  { const f = lie(rs.faces.front); out.rain = before(f); sign('rain', { id: 'stone.rain', text: '雨', at: [f.at[0], f.at[1] + 0.05, f.at[2]], yaw: f.yaw, lean: f.lean, size: 0.56, style: 'carved', color: PALE }); }
  // ── one warm lamp beside the bowl: at night it is her stage
  { const l = put(place(stoneLantern(m, { height: 1.62, word: W.ame }), on(AT.lamp), 0.2)); for (const q of l.lights) ctx.light(q.at, { r: 3.4, color: q.color, word: W.ame }); }
  // ── the post box and the note
  const pb = put(place(postBox(m, { word: W.kami }), on(AT.post), 0.35)); out.box = pb.at.sit;
  const np = put(place(noticePost(m, { style: 'plain', w: 0.62, h: 0.92, y: 1.32, word: W.kami }), on(AT.note), 0.22)); { const f = lie(np.faces.board); out.note = f.at; m.box(0.57, 0.85, 0.012, { color: '#fff8e6', kind: 'paper', word: W.kami, line: 'thin' }).rotZ(0.05).rotY(f.yaw).move(f.at[0] - 0.02, f.at[1] - 0.43, f.at[2] - 0.012); sign('note', { id: 'note', text: 'はしを', at: [f.at[0] + 0.13, f.at[1], f.at[2]], yaw: f.yaw, size: 0.235, vertical: true, style: 'ink', where: 'note' }); sign('note', { id: 'note2', text: 'ください', at: [f.at[0] - 0.13, f.at[1] - 0.02, f.at[2] + 0.03], yaw: f.yaw, size: 0.205, vertical: true, style: 'ink', where: 'note' }); }
  // ── a tray for paper, with its name on it, and nothing in it: this is what Kachi is waiting for
  { const [x, y, z] = on(AT.tray), a = 0.16, s = Math.sin(a), co = Math.cos(a), W2 = { kind: 'wood' as const, color: '#8a6440', word: W.kami };
    m.group(() => { m.box(0.92, 0.035, 0.60, W2).move(0, 0.03, 0); for (const q of [-1, 1]) { m.box(0.92, 0.13, 0.035, W2).move(0, 0.03, q * 0.30); m.box(0.035, 0.13, 0.60, W2).move(q * 0.45, 0.03, 0); } m.box(0.36, 0.36, 0.03, { color: '#fff8e6', kind: 'paper', word: W.kami, bevel: 0.006 }).move(0, 0.03, 0.335); }).rotY(a).move(x, y, z);
    sign('tray', { id: 'tray', text: '紙', at: [x + s * 0.36, y + 0.21, z + co * 0.36], yaw: a, size: 0.29, style: 'ink', where: 'tray' }); blocks.block({ x, z, r: 0.42 }); }
  // ── 手, the old stone at the lip, with its board
  const ts = put(place(signStone(m, { shape: 'point', height: 1.15, word: W.ame, seed: 7 }), on(AT.te), 0.18)); { const f = lie(ts.faces.front); out.te = f.at; sign('te', { id: 'stone.te', text: '手', at: [f.at[0], f.at[1] + 0.10, f.at[2]], yaw: f.yaw, lean: f.lean, size: 0.48, style: 'carved', color: PALE }); m.group(() => { m.box(0.36, 0.36, 0.035, { color: '#fff6de', kind: 'paper', bevel: 0.008 }); m.box(0.05, 0.55, 0.04, { color: '#7a5a3a', kind: 'wood' }).move(0, -0.38, -0.02); }, { word: W.ame }).rotY(f.yaw + 0.12).move(f.at[0] + 0.62, land(...AT.te) + 0.52, f.at[2] + 0.12); sign('te', { id: 'board.te', text: 'て', at: [f.at[0] + 0.63, land(...AT.te) + 0.66, f.at[2] + 0.16], yaw: f.yaw + 0.12, size: 0.31, style: 'ink', where: 'stone.te' }); }
  await ctx.breathe();
  // ── posts for a bridge that is not there
  for (const s of [-1, 1]) for (const z of [-1, 1]) { const x = s < 0 ? SPAN.x0 + 0.75 : SPAN.x1 - 0.75, q: V2 = [x, SPAN.z + z * 2.05]; put(place(bridgePost(m, { height: 1.55, r: 0.17, word: W.hashi, rail: s < 0 ? 1 : -1 }), on(q))); }
  // ── the rope along both edges, and what it says
  const rope = (rim: readonly V2[], side: number, a: number, b: number, boards: readonly number[]) => { const p: V3[] = []; for (let i = 0; i <= 10; i++) { const z = lerp(a, b, i / 10), x = rimX(rim, z) + side * 0.42; p.push([x, land(x, z), z]); } const r = ropeLine(m, curve(p, 14), { every: 1.7, h: 0.62, boards, word: W.kami, seed: 3 }); boards.forEach((_, i) => { const f = lie(r.faces['board' + i]); sign('rim', { id: `rim${side}${a}${i}`, text: 'はし', at: f.at, yaw: f.yaw, size: 0.165, style: 'ink', where: 'rim' }); }); };
  rope(RIM_L, -1, -0.9, 6.6, [0.16, 0.62]); rope(RIM_R, 1, -0.9, 6.6, [0.12, 0.6]); rope(RIM_L, -1, -5.9, -12, [0.3]); rope(RIM_R, 1, -5.9, -12, [0.3]);
  // ── the flower bed: a stone, a board, and buds that wait
  const hs = put(place(signStone(m, { shape: 'point', height: 0.95, word: W.hana, seed: 12 }), on(AT.flowers), 0.25)); { const f = lie(hs.faces.front); out.hana = before(f); sign('hana', { id: 'stone.hana', text: '花', at: [f.at[0], f.at[1] - 0.02, f.at[2]], yaw: f.yaw, lean: f.lean, size: 0.38, style: 'carved', color: PALE }); m.group(() => { m.box(0.60, 0.31, 0.035, { color: '#fff6de', kind: 'paper', bevel: 0.008 }); m.box(0.05, 0.5, 0.04, { color: '#7a5a3a', kind: 'wood' }).move(0, -0.34, -0.02); }, { word: W.hana }).rotY(0.15).move(AT.flowers[0] + 0.85, land(...AT.flowers) + 0.50, AT.flowers[1] + 0.15); sign('hana', { id: 'board.hana', text: 'はな', at: [AT.flowers[0] + 0.86, land(...AT.flowers) + 0.63, AT.flowers[1] + 0.19], yaw: 0.15, size: 0.25, style: 'ink' }); }
  out.bloom = blossoms(ctx, W);
  await ctx.breathe();
  shelter(m, on(AT.shelter), W.rain); blocks.block({ x: AT.shelter[0] + 1.12, z: AT.shelter[1] - 0.15, r: 0.7 }); blocks.block({ x: AT.shelter[0] - 1.15, z: AT.shelter[1] - 0.75, r: 0.5 });
  // ── two rocks with half a sign each: pale and too dry to read until it rains, and then dark and wet
  const h2 = ctx.geo(36);
  for (const [k, p, yaw, sd] of [['ki', AT.ki, 0.14, 1], ['kyo', AT.kyo, -0.02, 2]] as const) {
    const at = on(p, -0.1), q = sd === 1 ? 1 : -1; h2.group(() => {
      // a slab split off the cliff: straight at the back, one shoulder lower than the other
      h2.extrude(([[-1.02, 0], [1.00, 0], [1.10, 0.75], [0.98, 1.55], [0.62, 2.12], [0.10, 2.36], [-0.46, 2.20], [-0.94, 1.62], [-1.12, 0.80]] as V2[]).map(([x, y]) => [x * q, -y] as V2), 0.72, { kind: 'rock', color: '#4d5c66', bevel: 0.10, line: 'bold' }).rotX(Math.PI / 2).noise(0.07, 1.7).rotX(-0.10).move(0, 0, -0.66);
      h2.extrude(([[-0.80, 0.22], [0.78, 0.18], [0.86, 0.95], [0.72, 1.60], [0.36, 1.98], [-0.28, 1.92], [-0.74, 1.52], [-0.86, 0.86]] as V2[]).map(([x, y]) => [x * q, -y] as V2), 0.05, { kind: 'stone', color: '#43525c', bevel: 0.02, line: 'thin' }).rotX(Math.PI / 2).rotX(-0.10).move(0, 0, 0.08);
      for (const [x, z, r] of [[-1.15, 0.2, 0.30], [1.12, 0.15, 0.24], [0.72, 0.42, 0.16], [-0.62, 0.40, 0.13]] as const) h2.ico(r, 1, { kind: 'rock', color: '#5b6b76', line: 'thin' }).noise(0.12, 3).scale(1.2, 0.8, 1).move(x * q, 0.08, z);
    }, { word: W.rain }).rotY(yaw).move(at[0], at[1], at[2]); blocks.block({ x: p[0], z: p[1] - 0.3, r: 1.05 }); out[k] = [p[0] + Math.sin(yaw) * 0.2, at[1] + 1.10, p[1] + 0.12];
  }
  out.wet = { value: 0 }; ctx.add(h2, { material: ctx.own(worldMaterial({ uniforms: { uWet: out.wet }, head: 'uniform float uWet;', surface: 'C = mix(vec3(.80, .79, .74) * (.94 + .12 * nf.r), C, uWet);' })) });
  // ── Nagi's boat on the lower water
  place(punt(m, { word: W.te, pole: false }), [AT.boat[0], WATER + 0.12, AT.boat[1]], 1.35);
  ctx.add(m); await ctx.breathe();
  // ── far: the lights of Kachi's theatre between the trees; Nagi's boat below
  const f = ctx.geo(33); place(farStage(f, { width: 6.4, word: W.bridge }), [21.4, 1.15, -11.6], -0.42); ctx.add(f, { shadow: false });
  ctx.light([21.0, 2.7, -10.6], { r: 3.4, word: W.bridge }); ctx.light([19.4, 1.7, -9.8], { r: 1.5, word: W.bridge }); // the way on is lit
  return out as Dressed;
}
