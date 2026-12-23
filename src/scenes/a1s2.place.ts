/** What stands at the shrine of sun and moon. Blockout: simple shapes in the right places. */
import type { SceneCtx } from '../core/scene';
import { circle, curve, rect, rng, type Geo, type V2 } from '../kit/geo';
import { AT, PEBBLES, SAND, TERRACE, inSand } from './a1s2.data';

const STONE = '#cfc6b2', STONE2 = '#a9a290', WOOD = '#7d4a2c', TILE = '#4f6473', PLASTER = '#e9c98d';

export async function buildPlace(ctx: SceneCtx): Promise<void> {
  const W = { sun: ctx.ch('日'), moon: ctx.ch('月'), fire: ctx.ch('火'), water: ctx.ch('水'), bright: ctx.ch('明') };

  // --- ground
  const g = ctx.geo(1);
  g.paint({ kind: 'ground', color: '#b9b47a' });
  g.terrain(64, 40, 64, 40, (x, z) => (inSand(x, z, 1.4) ? 0 : 0.0) - Math.max(0, z - 12.5) * 0.02, { skirt: -1 }).move(0, -0.02, 0);
  g.extrude(ring(1, 72), 0.03, { color: '#f0dfb4', kind: 'ground' });
  g.group(() => { const r = rng(4); for (let i = 0; i < 76; i++) { const a = (i / 76) * Math.PI * 2; g.ico(r.range(0.28, 0.4), 1, { color: STONE2, kind: 'stone' }).noise(0.08, 2, i).scale(1, 0.55, 1).move(SAND.x + Math.cos(a) * (SAND.rx + 0.25), 0.05, SAND.z + Math.sin(a) * (SAND.rz + 0.25)); } });
  ctx.add(g);
  await ctx.breathe();

  // --- terrace, steps, wall
  const t = ctx.geo(2);
  t.paint({ kind: 'stone', color: STONE });
  t.box(21, TERRACE, 6, { bevel: 0.06 }).move(0, 0, -12.2);
  for (let i = 0; i < 6; i++) t.box(4.8, 0.2, 0.36, { bevel: 0.03, color: i & 1 ? STONE : '#c4bba6' }).move(0, i * 0.2, -7.35 - i * 0.33).vary(0.05);
  t.box(4.8, 1, 0.3).move(0, 0, -9.2);
  for (const s of [-1, 1]) {
    t.box(19, 2.7, 0.7, { color: PLASTER, kind: 'matte' }).move(s * 14.2, 0.35, -13.6);
    for (let k = 0; k < 4; k++) t.box(19, 0.07, 0.74, { color: '#fbf4e2', kind: 'matte' }).move(s * 14.2, 0.85 + k * 0.5, -13.6);
    t.box(19, 0.4, 0.9, { color: STONE2 }).move(s * 14.2, 0, -13.6);
    t.extrude(rect(19, 1.5), 0.16, { color: TILE }).move(s * 14.2, 3.05, -13.6);
    t.extrude(rect(19, 0.5), 0.3, { color: TILE }).move(s * 14.2, 3.2, -13.6);
  }
  ctx.add(t);

  // --- gate and mirror
  const d = ctx.geo(3);
  for (const s of [-1, 1]) {
    d.box(0.7, 6.1, 0.8, { bevel: 0.04, color: WOOD, kind: 'wood' }).move(s * 2.3, TERRACE, -13.1);
    d.box(1.8, 5, 0.3, { bevel: 0.03, color: '#b7ae9b', kind: 'stone', word: W.bright }).move(s * 0.9, TERRACE, -12.95);
    d.lathe([[0, 0], [0.3, 0.02], [0.26, 0.1], [0, 0.12]], { sides: 16, color: s < 0 ? '#e0a63c' : '#b9c6d6', kind: 'metal', word: s < 0 ? W.sun : W.moon }).rotX(Math.PI / 2).move(s * 0.45, TERRACE + 2.1, -12.78);
  }
  d.box(6.4, 0.7, 0.9, { bevel: 0.05, color: WOOD, kind: 'wood' }).move(0, TERRACE + 5.1, -13.1);
  const roof: V2[] = [[-5.2, 0.35], [-4.4, 0], [0, -0.12], [4.4, 0], [5.2, 0.35], [4.2, 0.75], [2.6, 1.25], [0, 1.35], [-2.6, 1.25], [-4.2, 0.75]];
  d.plate(roof, 2.6, { color: TILE, bevel: 0.05 }).move(0, 6.95, -13.2);
  d.plate([[-1.6, 0], [1.6, 0], [2.2, 0.5], [1.7, 0.9], [1.1, 0.7], [0.6, 0.95], [-0.6, 0.95], [-1.1, 0.7], [-1.7, 0.9], [-2.2, 0.5]], 0.5, { color: '#5b3a2a', kind: 'wood' }).move(0, 8.2, -12.6);
  d.cyl(1.7, 1.7, 0.3, { sides: 40, bevel: 0.08, color: '#b88a3a', kind: 'metal' }).rotX(Math.PI / 2).move(0, AT.mirror[1] + 0.35, -12.7);
  ctx.add(d);
  await ctx.breathe();

  // --- keepers, cup, fire, cat, rock (stand-ins)
  const k = ctx.geo(4);
  k.paint({ kind: 'stone', color: '#b9b09c' });
  k.cyl(0.75, 0.7, 0.3, { bevel: 0.05 }).move(AT.day[0], TERRACE, AT.day[2]); k.cyl(0.75, 0.7, 0.3, { bevel: 0.05 }).move(AT.night[0], TERRACE, AT.night[2]);
  k.sphere(0.62, { word: W.sun, color: '#e6b24c' }).scale(1, 0.8, 0.95).move(AT.day[0], TERRACE + 0.75, AT.day[2]);
  k.sphere(0.42, { word: W.sun, color: '#e6b24c' }).move(AT.day[0], TERRACE + 1.45, AT.day[2]);
  k.tube(curve([[0.25, 0.2, 0], [0.05, 0.8, 0], [0.1, 1.4, 0], [0.4, 1.9, 0]], 10), (u) => 0.4 - u * 0.18, { sides: 8, word: W.moon, color: '#a9b9cf' }).move(AT.night[0], TERRACE + 0.2, AT.night[2]);
  k.lathe([[0.18, 0], [0.24, 0.1], [0.3, 0.6], [0.26, 0.6], [0.2, 0.2], [0, 0.18]], { word: W.water, color: '#5a9fbd' }).move(...AT.cup);
  k.lathe([[0.2, 0], [0.42, 0.35], [0.36, 0.36], [0, 0.2]], { word: W.fire, color: '#b5452c' }).move(...AT.fire); k.cone(0.22, 0.6, { word: W.fire, color: '#ffa53c', kind: 'emissive' }).move(AT.fire[0], AT.fire[1] + 0.25, AT.fire[2]);
  k.box(1.5, 0.6, 1.2, { bevel: 0.05 }).move(AT.cat[0], 0, AT.cat[2]); k.sphere(0.3, { color: '#e9e0cc' }).scale(1, 0.8, 1).move(AT.cat[0], 0.85, AT.cat[2]);
  k.extrude(circle(1.3, 14, 1), 0.5, { bevel: 0.12 }).move(AT.rock[0], 0, AT.rock[2]);
  k.ico(0.5, 2, { color: '#7da266' }).noise(0.1).scale(1, 0.5, 1).move(AT.look[0], 0.1, AT.look[2]);
  k.cyl(0.45, 0.22, 9, { rings: 6, color: '#5a4233', kind: 'wood', sides: 7 }).bend(0.2, 0).move(...AT.pine);
  for (const [x, y, z, r] of [[-1.2, 6, 0.4, 2], [1.5, 7, 0, 2.2], [0.4, 9, 0, 2], [2.6, 5, 0.3, 1.5]] as const) k.sphere(r, { color: '#4d7a55', kind: 'foliage' }).scale(1, 0.4, 1).move(AT.pine[0] + x, y, AT.pine[2] + z);
  ctx.add(k);

  // --- the pebbles in the air
  const p = ctx.geo(5);
  p.sphere(1, { color: '#8d8f96', kind: 'stone', seg: 14 }).scale(1, 0.2, 1);
  ctx.instances(p, PEBBLES.map(([x, y, z, r], i) => ({ at: [x, y, z] as const, scale: r, yaw: i * 2.4 })));

  // --- far mountains
  const f = ctx.geo(6);
  for (const [x, z, r, h, c] of [[-46, -90, 30, 22, '#8fa7b8'], [-14, -110, 34, 26, '#7f9bb4'], [28, -100, 34, 22, '#8aa3bb'], [60, -90, 28, 20, '#93abc0']] as const) f.cone(r, h, { sides: 11, rings: 4, color: c, kind: 'stone' }).noise(2, 0.08, x).move(x, -26, z);
  ctx.add(f, { shadow: false });
  void ring;
}
function ring(k: number, n: number): V2[] { return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [SAND.x + Math.cos(a) * SAND.rx * k, SAND.z + Math.sin(a) * SAND.rz * k] as const; }); }
void (0 as unknown as Geo);
