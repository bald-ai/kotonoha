/**
 * LOOK TEST — the scene all others are checked against. Every surface kind, every line rank, water, foliage, cloud, lanterns, a sign, usable things.
 *
 *   node tools/shot.mjs --scene look                                    white and colour side by side
 *   node tools/shot.mjs --scene look --cam box --state colour           the paint box: one sample of every kind, labelled by position (see SAMPLES)
 *   node tools/shot.mjs --scene look --mood dusk                        any mood of core/mood.ts
 *   node tools/shot.mjs --scene look --flood 木 --strip 9 --every 0.4    a flood
 *   node tools/shot.mjs --scene look --flags pan --strip 6 --every 0.5   the camera pans: grain, washes and lines must travel with the world
 * If something looks right here and wrong in your scene, the scene is wrong. If it looks wrong here, tell the art lead.
 */
import { circle, curve, fbm2, rng, TAU, type Kind, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { INK, PALETTE, PIGMENT } from '../core/look-palette';
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';

const P = PALETTE.trailhead, C = PIGMENT;
const STREAM: V3[] = curve([[-3, 0, -30], [0.6, 0, -20], [1.4, 0, -11], [3.2, 0, -5.4], [8, 0, -2.4], [17, 0, -1.2]], 44);
const streamDist = (x: number, z: number) => { let d = 1e9; for (const p of STREAM) d = Math.min(d, Math.hypot(p[0] - x, p[2] - z)); return d; };
const land = (x: number, z: number) => {
  const y = fbm2(x * 0.12, z * 0.12, 3, 4) * 0.7 + 1.1 * Math.exp(-((x + 5.5) ** 2 / 26 + (z + 3) ** 2 / 30)) + Math.max(0, -z - 9) * 0.05, d = streamDist(x, z);
  return d < 2.6 ? y * Math.max(0, (d - 1.1) / 1.5) - 0.75 * Math.max(0, 1 - Math.max(0, d - 0.9) / 1.1) : y;
};
/** One of every kind, left to right, back row first. */
const SAMPLES: readonly (readonly [Kind, string])[] = [
  ['matte', C.vermilion], ['stone', C.stone], ['rock', C.azuriteDeep], ['wood', C.wood], ['roof', C.roof], ['straw', C.straw], ['metal', '#9aa3a8'],
  ['gold', C.goldLeaf], ['cloth', C.indigo], ['pattern', C.azurite], ['paper', C.gofun], ['skin', C.skin], ['glass', C.azuritePale], ['emissive', C.lantern],
  ['ground', C.moss], ['foliage', C.maple], ['snow', '#ffffff'], ['ink', INK.sumi], ['matte', C.pine], ['waterfall', '#ffffff'], ['letter', C.gofun],
];
/** Real strokes of 木, 川, 山 in a 0..1 box (y up): centre lines with widths. Enough for a carved test sign. */
const GLYPH: Record<string, V3[][]> = {
  木: [[[0.13, 0.65, 0.07], [0.5, 0.665, 0.058], [0.88, 0.67, 0.085]], [[0.5, 0.93, 0.09], [0.5, 0.5, 0.075], [0.5, 0.06, 0.075]], [[0.49, 0.64, 0.065], [0.35, 0.4, 0.065], [0.09, 0.2, 0.016]], [[0.51, 0.64, 0.035], [0.66, 0.42, 0.07], [0.92, 0.19, 0.085]]],
  川: [[[0.25, 0.86, 0.09], [0.255, 0.55, 0.075], [0.22, 0.32, 0.06], [0.1, 0.1, 0.02]], [[0.51, 0.78, 0.085], [0.51, 0.52, 0.07], [0.51, 0.26, 0.075]], [[0.79, 0.9, 0.09], [0.79, 0.5, 0.075], [0.79, 0.08, 0.075]]],
  山: [[[0.5, 0.9, 0.09], [0.5, 0.6, 0.075], [0.5, 0.2, 0.08]], [[0.19, 0.62, 0.085], [0.185, 0.4, 0.07], [0.19, 0.18, 0.085]], [[0.19, 0.185, 0.08], [0.5, 0.185, 0.065], [0.82, 0.19, 0.08]], [[0.82, 0.66, 0.09], [0.82, 0.4, 0.075], [0.82, 0.1, 0.07]]],
};

export default defineScene({
  id: 'look',
  title: 'The look',
  words: ['木', '川', '山', '石', '火'],
  mood: { ...MOODS.autumnDay, mist: 0.8, mistTop: 1.4 },
  shots: {
    main: { look: [0.6, 2.3, -2], yaw: 6, pitch: 11, fov: 22, frame: [17.5, 9.8] },
    wide: { look: [0.6, 3.6, -8], yaw: 6, pitch: 8, fov: 22, frame: [27, 15.2] },
    box: { look: [40, 1.15, 0.4], yaw: 0, pitch: 16, fov: 18, frame: [11.4, 6.4] },
    close: { look: [0.2, 0.95, 3.2], yaw: 8, pitch: 12, fov: 22, frame: [5.4, 3.04] },
    low: { look: [0.6, 2.3, -2], yaw: -34, pitch: 15, fov: 22, frame: [16, 9] },
    pan0: { look: [-4, 2.3, -2], yaw: 6, pitch: 11, fov: 22, frame: [15, 8.4] }, pan1: { look: [5, 2.9, -2], yaw: 6, pitch: 11, fov: 22, frame: [15, 8.4] },
  },
  spawns: { start: { at: [0.4, 0, 3.4], yaw: -30 } },

  async build(ctx) {
    const W = { tree: ctx.ch('木'), river: ctx.ch('川'), hill: ctx.ch('山'), stone: ctx.ch('石'), fire: ctx.ch('火') }, r = rng(12);

    // ground
    const g = ctx.geo(1);
    g.paint({ kind: 'ground', color: P.ground, line: 'thin' });
    g.terrain(40, 46, 80, 84, (x, z) => land(x, z - 9), { tint: (x, z) => (streamDist(x, z - 9) < 2.4 ? P.ground2 : fbm2(x * 0.2 + 4, z * 0.2, 3, 9) > 0.08 ? P.ground2 : P.ground) }).move(0, 0, -9);
    ctx.add(g);
    await ctx.breathe();

    // the stream, deep in the middle
    const w = ctx.geo(2);
    w.ribbon(STREAM.map((p) => [p[0], -0.34, p[2]] as const), (t) => 2.2 + 1.5 * t, { kind: 'water', color: P.water, word: W.river, double: false, line: 'thin' });
    ctx.add(w, { shadow: false });

    // far away: a mountain that stands like 山, hills with cedars, cloud bands. Everything that grows comes from the nature kit.
    const n = new Nature(ctx, { word: W.tree, ground: land, seed: 4 });
    n.yama([5.2, -1.4, -50], { w: 27, h: 10.6, seed: 1, word: W.hill, yaw: -0.09 });
    n.ridge([-14, -1.6, -40], { w: 34, h: 4.4, seed: 2, trees: 34, word: W.hill, yaw: -0.05 }); n.ridge([20, -1.6, -42], { w: 30, h: 3.6, seed: 7, trees: 22, word: W.hill, yaw: -0.1, color: '#5f9a90' });
    n.cloud([10.4, 3.9, -44], { w: 11, seed: 3, word: W.fire }); n.cloud([-6.8, 5.6, -43], { w: 8.5, seed: 4, word: W.fire });
    await ctx.breathe();

    // a gate, bold: the landmark
    const t = ctx.geo(5), gy = land(-4.4, -2.2);
    t.paint({ color: P.built, kind: 'wood', line: 'bold' });
    t.group(() => {
      for (const s of [-1, 1]) { t.cyl(0.2, 0.17, 3.7, { sides: 14 }).move(s * 1.55, 0, 0); t.cyl(0.24, 0.23, 0.5, { sides: 14, color: INK.sumi, kind: 'matte' }).move(s * 1.55, 0, 0); }
      t.box(4, 0.27, 0.16, { bevel: 0.015 }).move(0, 2.75, 0);
      t.box(4.7, 0.26, 0.28, { bevel: 0.015 }).cuts(12, 'x').warp((p) => { p[1] += 0.035 * Math.abs(p[0]) ** 2.1; }).move(0, 3.62, 0);
      t.box(5.2, 0.22, 0.4, { bevel: 0.015, color: '#3a3a40', kind: 'matte' }).cuts(12, 'x').warp((p) => { p[1] += 0.035 * Math.abs(p[0]) ** 2.1; }).move(0, 3.88, 0);
    }).rotY(0.2).move(-4.4, gy - 0.1, -2.2);
    ctx.add(t);

    // stones, thin; a lantern; a sign
    const s = ctx.geo(6);
    s.paint({ kind: 'stone', color: P.built2, word: W.stone, line: 'thin' });
    for (const [x, z, q] of [[-1.6, -4.4, 0.75], [5.4, -4.9, 0.9], [6.5, -4.2, 0.45], [-6.9, 2.4, 0.9], [2.4, 2.2, 0.36]] as const) n.rock([x, z], { r: q, word: W.stone });
    for (let i = 0; i < 9; i++) { const k = i / 8, x = 1.4 - 5.2 * k + 0.3 * Math.sin(k * 5), z = 5.4 - 7.4 * k; s.extrude(circle(0.55, 11, 0.3).map(([a, b]) => [a * r.range(0.9, 1.2), b * r.range(0.95, 1.15)] as const), 0.16, { bevel: 0.03 }).rotY(r.range(-0.2, 0.2)).move(x, land(x, z) - 0.04, z); }
    const lx = -2.1, lz = -0.7, ly = land(lx, lz);
    s.group(() => { s.paint({ line: 'normal', word: 0 }); s.lathe([[0.3, 0], [0.3, 0.09], [0.13, 0.17], [0.11, 0.55], [0.15, 0.62], [0.27, 0.68], [0.27, 0.77]], { sides: 12 }); s.prism(6, 0.18, 0.24, { kind: 'emissive', color: C.lantern, word: W.fire }).move(0, 0.77, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.box(0.045, 0.26, 0.045).move(Math.sin(a) * 0.185, 0.76, Math.cos(a) * 0.185); } s.lathe([[0.2, 1.0], [0.42, 1.02], [0.44, 1.08], [0.16, 1.24], [0.08, 1.3], [0.11, 1.38], [0, 1.48]], { sides: 12 }); }).move(lx, ly - 0.05, lz);
    ctx.light([lx, ly + 0.85, lz], { r: 1.5, word: W.fire });
    const sx = 3.9, sz = 1.2, sy = land(sx, sz) - 0.05;
    s.group(() => {
      s.paint({ word: 0, line: 'bold' });
      s.plate([[-0.62, 0], [0.64, 0], [0.62, 1.2], [0.42, 1.68], [0.02, 1.8], [-0.4, 1.66], [-0.6, 1.2]], 0.3, { bevel: 0.05, color: INK.slate, kind: 'stone' });
      for (const st of GLYPH['木']) { const pts = curve(st, 14).map((p) => [(p[0] - 0.5) * 1.0, 0.42 + p[1] * 1.0, 0.162] as const), ws = curve(st, 14).map((p) => p[2]); s.ribbon(pts, (k) => ws[Math.round(k * 14)] * 1.15, { up: [0, 0, 1], double: false, color: INK.gold, kind: 'gold', id: 0, word: 63 }); }
    }).rotY(-0.24).move(sx, sy, sz);
    ctx.add(s);
    await ctx.breathe();

    // trees, near and far, and grass
    n.maple([6.8, -5.4], { h: 4.4, seed: 3 }); n.pine([-7.6, -4.4], { h: 6, seed: 5, arm: 0.5 }); n.maple([-9.6, -8.8], { h: 5, seed: 6, tint: 'gold' }); n.maple([10.6, -8.2], { h: 5, seed: 8, tint: 'gold' }); n.maple([-1.2, -11], { h: 3.6, seed: 9 }); n.pine([3.8, -15], { h: 3.8, seed: 11 });
    for (const [x, z, h] of [[-13, -15, 8.5], [-11.2, -17, 7.4], [-15, -18, 8], [13, -17, 8.2], [15.2, -19, 7.2], [11.4, -21, 6.6]] as const) n.cedar([x, z], { h });
    await ctx.breathe();
    n.meadow([[-12, -12], [13, -12], [13, 5], [-12, 5]], 150, { h: 0.34, where: (x, z) => (streamDist(x, z) < 2.6 ? 0 : fbm2(x * 0.35, z * 0.35, 2, 3) > 0.04 ? 1 : 0.06) });
    n.pampas([1.2, -3.4], { seed: 2, h: 1.2 }); n.pampas([-6.4, 3.2], { seed: 4 });
    n.done();

    // something to use: a bell on a post
    const u = ctx.geo(9), ux = 2.1, uz = -1.6, uy = land(ux, uz);
    u.paint({ line: 'use', color: C.woodDeep, kind: 'wood' });
    u.group(() => { u.cyl(0.05, 0.045, 1.25, { sides: 7 }); u.box(0.62, 0.07, 0.09).move(0.24, 1.2, 0); u.lathe([[0.17, 0], [0.16, 0.05], [0.12, 0.2], [0.05, 0.27], [0, 0.28]], { sides: 14, color: C.goldLeaf, kind: 'gold' }).move(0.44, 0.88, 0); }).move(ux, uy, uz);
    ctx.add(u);
    ctx.interact({ id: 'bell', at: [ux + 0.3, uy + 0.9, uz], r: 0.6, stand: [ux, uz + 0.9], label: 'bell', use: async () => { await ctx.wait(0.2); } });
    await ctx.breathe();

    // the paint box, far off to the side
    const k = ctx.geo(10), cols = 7;
    k.box(12.5, 0.1, 6, { color: C.sand, kind: 'ground', line: 'thin' }).move(40, -0.1, 0);
    SAMPLES.forEach(([kind, color], i) => {
      const x = 40 + (i % cols - (cols - 1) / 2) * 1.55, z = -1.7 + Math.floor(i / cols) * 1.7;
      k.paint({ kind, color, line: 'normal' });
      k.group(() => { k.box(0.62, 0.62, 0.62, { bevel: 0.03 }).move(-0.3, 0, -0.1); k.sphere(0.32, { seg: 20 }).move(0.4, 0.32, 0.16); }).move(x, 0, z);
    });
    ctx.add(k);

    ctx.nav.area([[-9, -8], [12, -8], [12, 5.6], [-9, 5.6]], (x, z) => land(x, z));
    for (let i = 0; i < STREAM.length; i += 2) ctx.nav.block({ x: STREAM[i][0], z: STREAM[i][2], r: 1.5 });
  },

  start(ctx) { if (ctx.flags.is('pan')) { ctx.cam.cut('pan0'); void ctx.cam.play('pan1', 5); } },
});
