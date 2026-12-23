/** IV-1, "Four Kinds of Weather": the garden of four seasons. Blockout. Numbers: a4s1.data.ts */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { rng, type V3 } from '../kit/geo';
import { AT, LEDGE, POND, TOP, WATER, cliffZ, land, ledge, wallZ } from './a4s1.data';

export default defineScene({
  id: 'a4s1', title: 'Four Kinds of Weather',
  words: ['春', '夏', '秋', '冬'],
  base: 'manual',
  mood: { ...MOODS.day, disc: 0, sunYaw: -48, sunPitch: 40 },
  shots: {
    main: { look: [-0.2, 3.3, -0.4], yaw: 0, pitch: 18, fov: 20, frame: [28.4, 16], follow: 0 },
    b: { look: [-0.2, 3.1, -0.4], yaw: 0, pitch: 22, fov: 20, frame: [28.4, 16] },
    c: { look: [-0.2, 3.3, -0.4], yaw: -9, pitch: 18, fov: 24, frame: [28.4, 16] },
    d: { look: [-0.2, 3.3, -0.4], yaw: 0, pitch: 15, fov: 26, frame: [28.4, 16] },
  },
  spawns: { south: { at: AT.spawn, yaw: 180 } },
  async build(ctx) {
    const g = ctx.geo(1);
    g.terrain(44, 24, 110, 60, (x, z) => land(x, z + 7.5), { kind: 'ground', color: '#cdbf8e', skirt: -2 }).move(0, 0, 7.5);
    g.extrude(POND, 0.02, { kind: 'water', color: '#3f86a0' }).move(0, WATER, 0);
    // wall, ledge, cliff, terrace
    g.sheet(60, 8, (u, v) => { const x = (u - 0.5) * 44; return [x, v * (LEDGE + 0.05) - 0.3 * (1 - v), wallZ(x) - 0.25 * v]; }, { kind: 'rock', color: '#9a9484' });
    g.sheet(60, 6, (u, v) => { const x = (u - 0.5) * 44, z = -3.9 - 0.4 + (cliffZ(x) + 3.9) * v; return [x, ledge(x, z), z]; }, { kind: 'ground', color: '#b7b783' });
    g.sheet(60, 8, (u, v) => { const x = (u - 0.5) * 44; return [x, LEDGE + v * (TOP - LEDGE), cliffZ(x) - 0.3 * v]; }, { kind: 'rock', color: '#8f8a80' });
    g.sheet(40, 4, (u, v) => { const x = (u - 0.5) * 44; return [x, TOP, cliffZ(x) - 0.3 - v * 6]; }, { kind: 'ground', color: '#c3bd90' });
    ctx.add(g);
    const t = ctx.geo(2), r = rng(3);
    for (const q of ['S', 'E', 'W', 'N'] as const) { const [x, , z] = AT[q], y = q === 'N' ? LEDGE : land(x, z); t.cyl(0.16, 0.08, 2.2, { kind: 'wood', color: '#5a4233' }).move(x, y, z); t.group(() => { for (let i = 0; i < 6; i++) t.ico(r.range(0.6, 0.9), 2, { kind: 'foliage', color: { S: '#e9a6b4', E: '#cf4c28', W: '#6aab76', N: '#dfe6ea' }[q] }).noise(0.2, 1.4, i).move(r.range(-0.8, 0.8), 2.6 + r.range(-0.3, 0.7), r.range(-0.6, 0.6)); }, { oneId: true }).move(x, y, z); t.box(0.95, 0.5, 0.05, { color: '#4a4d52' }).move(x, y + 1.0, z + 0.4); }
    const box = (p: V3, w: number, h: number, d: number, color: string, y = land(p[0], p[2])) => t.box(w, h, d, { color, bevel: 0.04 }).move(p[0], p[1] > 1 ? p[1] : y, p[2]);
    box(AT.old, 0.7, 1.1, 0.35, '#8f9a80'); t.sphere(0.45, { color: '#a7a294' }).move(AT.gardener[0], land(AT.gardener[0], AT.gardener[2]) + 0.4, AT.gardener[2]); box(AT.plate, 0.9, 0.6, 0.2, '#4a4d52');
    box(AT.writer, 2.1, 1.0, 0.35, '#4a4d52'); box(AT.box, 0.8, 0.55, 0.55, '#b0784a'); box(AT.board, 0.9, 0.9, 0.12, '#b0784a'); box(AT.poles, 0.8, 2.4, 0.1, '#a9b06a'); box(AT.tag, 0.3, 0.9, 0.06, '#fbf7ed');
    t.cyl(0.14, 0.05, 2.4, { color: '#6a4640', kind: 'wood', rings: 4 }).bend(0.5).move(AT.plum[0], 0.35, AT.plum[2]);
    t.sphere(0.8, { color: '#e67c35' }).move(AT.slide[0] - 2, WATER + 0.8, AT.slide[2]);
    t.sphere(0.85, { color: '#5a4a44' }).scale(1.1, 0.9, 1).move(AT.bear[0], 0.6, AT.bear[2]);
    t.box(1.7, 1.5, 0.3, { color: '#1b191d' }).move(AT.cave[0], 0, AT.cave[2] + 0.2);
    for (let i = 0; i < 4; i++) t.box(1.6, 2.9, 0.08, { color: '#fbf7ee' }).rotY((i & 1 ? 1 : -1) * 0.25).move(AT.screen[0] + (i - 1.5) * 1.56, TOP, AT.screen[2]);
    t.box(1.5, 2.5, 0.08, { color: '#a9a05c' }).move(AT.vines[0], LEDGE, AT.vines[2] + 0.2);
    ctx.add(t);
    ctx.nav.area([[-6, 6.4], [2, 6.2], [5.3, 4], [5.4, -3.4], [13, -3.4], [13, 11], [-6.5, 11]], land);
  },
});
