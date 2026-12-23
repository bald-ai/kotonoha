/**
 * What stands at the shrine of sun and moon, and what of it moves. Composed for the `main` camera: sand as a pale stage, a dark band of wall, one
 * tall gate with the sky-mirror on its back, a pine on the left for the sun, a golden tree on the right for the moon.
 */
import { Group, type Mesh } from 'three';
import { PALETTE, PIGMENT as P, INK } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { circle, clamp, curve, fbm2, lerp, mix, noise2, rect, rng, smoothstep, TAU, type Geo, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { Strokes } from '../kit/nature';
import { AT, BACK, PEBBLES, SAND, TERRACE, rim } from './a1s2.data';
import { mirrorMaterial, sandMaterial } from './a1s2.stuff';

const C = PALETTE.sunMoon;

export interface Place {
  doorL: Mesh; doorR: Mesh;
  /** The two discs of the sky-mirror: they lie on each other until it opens. */
  mirrorL: Mesh; mirrorR: Mesh;
  pebbles: Mesh;
  light: Mesh;
}

/** Ground height: flat where people walk and where the sand is, a little swell towards the edges. */
export const ground = (x: number, z: number): number => {
  const e = smoothstep(1.1, 1.7, rim(x, z)) * (1 - smoothstep(-6, -4, -Math.abs(x) + 2.6) * 0);
  return e * (0.10 * fbm2(x * 0.17, z * 0.17, 3, 8) + 0.16 * smoothstep(15, 21, Math.abs(x)) + 0.2 * smoothstep(10.6, 14, z));
};

export async function buildPlace(ctx: SceneCtx): Promise<Place> {
  const W = { sun: ctx.ch('日'), moon: ctx.ch('月'), fire: ctx.ch('火'), water: ctx.ch('水'), bright: ctx.ch('明') };
  const ink = new Strokes();

  // ---------------------------------------------------------------- ground: moss around a stage of sand
  const g = ctx.geo(1);
  g.terrain(76, 44, 76, 44, ground, {
    kind: 'ground', color: C.ground, line: 'thin', skirt: -1,
    tint: (x, z) => {
      const r = rim(x, z), n = fbm2(x * 0.22, z * 0.22, 3, 3), path = Math.min(Math.abs(x) - 2.3, Math.abs(noise2(x * 0.3, 7) * 0.7 + z - 8.9 - smoothstep(-19, -9, x) * -1.4) - (x < -9 ? 0.9 : -9));
      const moss = smoothstep(1.5, 1.05, r + n * 0.16) * smoothstep(0.98, 1.04, r) + smoothstep(0.02, 0.3, n) * 0.75 + smoothstep(13.5, 18, Math.abs(x)) * 0.8;
      return mix(mix(P.clay, P.sand, clamp(n + 0.5, 0, 1)), mix(P.moss, P.malachite, clamp(0.5 + n, 0, 1)), clamp(moss, 0, 1) * smoothstep(-0.1, 0.5, path));
    },
  });
  ctx.add(g);
  const s = ctx.geo(2);
  s.extrude(Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * TAU; return [SAND.x + Math.cos(a) * SAND.rx, SAND.z + Math.sin(a) * SAND.rz] as const; }), 0.06, { color: '#f3e3bd', kind: 'ground', line: 'thin', noBase: true });
  ctx.add(s, { shadow: false, material: sandMaterial() });
  await ctx.breathe();

  // a kerb of river stones around the sand, none like the other
  const k = ctx.geo(3), rs = rng(11);
  k.paint({ kind: 'stone', line: 'thin' });
  for (let a = 0; a < TAU;) {
    const w = rs.range(0.26, 0.5), q = a + w / 11, x = SAND.x + Math.cos(q) * (SAND.rx + 0.2), z = SAND.z + Math.sin(q) * (SAND.rz + 0.2), local = Math.hypot(Math.sin(q) * SAND.rx, Math.cos(q) * SAND.rz);
    k.ico(1, 1, { color: rs.pick([C.built, P.stoneDeep, P.clay, P.slate]) }).noise(0.16, 1.3, Math.round(a * 50)).scale(w * 0.92, w * rs.range(0.42, 0.6), w * 0.72).rotY(-q - Math.PI / 2 + rs.bell() * 0.3).move(x, 0.06, z);
    a += (w * 1.72) / local;
  }

  // ---------------------------------------------------------------- terrace, steps
  const zf = BACK + 4, zs = zf + 0.05;
  k.paint({ line: 'normal', color: C.built });
  const blocks = (x0: number, x1: number, y0: number, h: number, z: number, d: number, seed: number, c: string) => { const r = rng(seed); for (let x = x0; x < x1 - 0.05;) { const w = Math.min(r.range(1.1, 2.1), x1 - x); k.box(w - 0.03, h - 0.02, d, { bevel: 0.05, color: c }).vary(0.1).move(x + w / 2, y0, z); x += w; } };
  for (const e of [-1, 1]) { const a = e < 0 ? -10.4 : 2.7, b = e < 0 ? -2.7 : 10.4; blocks(a, b, -0.05, 0.62, zf - 0.32, 0.7, 5 + e, C.built); blocks(a, b, 0.57, 0.5, zf - 0.38, 0.7, 9 + e, C.built); }
  k.box(21.2, 0.16, 4.7, { bevel: 0.05, color: C.built, line: 'normal' }).move(0, TERRACE - 0.16, zf - 2.2);
  k.box(5.4, TERRACE - 0.16, 1, { color: P.stoneDeep, shade: 0.5 }).move(0, 0, zf - 0.6);
  for (let i = 0; i < 6; i++) { const y = (i * TERRACE) / 6, z = zs + 1.75 - i * 0.35; for (let j = 0; j < 3; j++) k.box(1.72, TERRACE / 6, 0.42, { bevel: 0.03, line: 'thin' }).vary(0.09).move((j - 1) * 1.74, y, z); }
  for (const e of [-1, 1]) { k.box(0.5, 0.42, 2.5, { bevel: 0.06 }).rotX(0.45).move(e * 2.95, 0.36, zs + 0.72); k.box(0.62, 0.9, 0.62, { bevel: 0.07 }).move(e * 2.95, 0, zs + 1.95); k.sphere(0.24, { seg: 10 }).move(e * 2.95, 1.08, zs + 1.95); }
  ctx.add(k);
  await ctx.breathe();

  // ---------------------------------------------------------------- the wall: earth between white lines, under tiles
  const w = ctx.geo(4), wz = BACK - 0.55;
  for (const e of [-1, 1]) {
    const x0 = 3.5, x1 = 25, L = x1 - x0, cx = (e * (x0 + x1)) / 2;
    w.box(L, 0.5, 0.95, { bevel: 0.04, color: P.stoneDeep, kind: 'stone', line: 'thin' }).move(cx, 0, wz);
    w.box(L, 2.75, 0.6, { color: P.ochre, kind: 'matte', line: 'thin' }).move(cx, 0.42, wz).shade(0.72, 1);
    for (let i = 0; i < 4; i++) w.box(L, 0.055, 0.63, { color: P.gofun, kind: 'matte', line: 'thin' }).move(cx, 1.32 + i * 0.42, wz);
    // tiles: a slope with round ends in a row
    const roofY = 3.12, sl: V2[] = [[0.92, 0], [0.6, 0.12], [0.3, 0.3], [0, 0.52], [-0.3, 0.3], [-0.6, 0.12], [-0.92, 0]];
    w.sheet(Math.round(L / 0.8), 6, (u, v) => { const q = sl[Math.round(v * 6)]; return [cx + (u - 0.5) * L * 1.01, roofY + q[1], wz + q[0]]; }, { color: P.indigo, kind: 'roof', line: 'normal' });
    w.box(L * 1.01, 0.1, 1.86, { color: '#22304c', kind: 'roof', line: 'normal' }).move(cx, roofY - 0.1, wz);
    w.box(L * 1.01, 0.2, 0.34, { bevel: 0.05, color: '#22304c', kind: 'roof' }).move(cx, roofY + 0.44, wz);
    for (let i = 0; i < L / 0.42; i++) w.cyl(0.085, 0.085, 0.12, { sides: 7, color: P.roof, kind: 'stone', line: 'thin' }).rotX(Math.PI / 2).move(cx - L / 2 + 0.2 + i * 0.42, roofY - 0.03, wz + 0.9);
    for (let i = 0; i < 26; i++) { const x = cx - L / 2 + (i + 0.5) * (L / 26); ink.line([[x, roofY + 0.5, wz + 0.05], [x + 0.02, roofY + 0.28, wz + 0.34], [x, roofY + 0.03, wz + 0.93]], 0.05, { dark: 0.5, dry: 0.4, color: '#101626', taper0: 0.1, taper1: 0.4 }); }
  }
  ctx.add(w);
  await ctx.breathe();

  // ---------------------------------------------------------------- the gate
  const d = ctx.geo(5), gz = BACK - 0.3, top = TERRACE + 5.35;
  d.paint({ kind: 'wood', color: C.built2, line: 'normal' });
  d.box(8.2, 0.34, 2.5, { bevel: 0.06, color: C.built, kind: 'stone' }).move(0, TERRACE - 0.02, gz - 0.2);
  for (const e of [-1, 1]) {
    d.lathe([[0, 0], [0.62, 0], [0.62, 0.12], [0.5, 0.3], [0, 0.32]], { sides: 14, color: P.stoneDeep, kind: 'stone' }).move(e * 2.45, TERRACE + 0.3, gz + 0.32);
    d.cyl(0.38, 0.33, top - TERRACE - 0.35, { sides: 14, line: 'bold' }).move(e * 2.45, TERRACE + 0.5, gz + 0.32);
    d.cyl(0.40, 0.40, 0.5, { sides: 14, color: INK.sumi }).move(e * 2.45, TERRACE + 0.5, gz + 0.32);
    d.cyl(0.36, 0.36, 0.16, { sides: 14, color: P.goldLeaf, kind: 'gold', line: 'thin' }).move(e * 2.45, top - 0.75, gz + 0.32);
    d.box(1.35, 3.1, 0.4, { color: P.gofun, kind: 'matte', line: 'thin' }).move(e * 3.35, TERRACE + 0.3, gz - 0.25);
    d.box(0.34, 4.2, 0.5, { bevel: 0.03 }).move(e * 4.05, TERRACE + 0.3, gz - 0.25);
    d.box(1.7, 0.3, 0.55, { bevel: 0.03 }).move(e * 3.3, TERRACE + 3.4, gz - 0.25);
  }
  // beams, with ends that stick out and are capped in white
  d.box(7.4, 0.5, 0.52, { bevel: 0.04, line: 'bold' }).move(0, top - 0.42, gz + 0.35); d.box(9.2, 0.42, 0.5, { bevel: 0.04 }).move(0, top + 0.16, gz + 0.1);
  for (const e of [-1, 1]) { d.box(0.12, 0.42, 0.46, { color: P.gofun, kind: 'matte' }).move(e * 3.76, top - 0.38, gz + 0.35); d.box(0.12, 0.34, 0.44, { color: P.gofun, kind: 'matte' }).move(e * 4.66, top + 0.2, gz + 0.1); }
  for (let i = -3; i <= 3; i++) { d.box(0.36, 0.3, 0.7, { bevel: 0.03, color: i & 1 ? C.built2 : P.goldLeaf, line: 'thin' }).move(i * 1.12, top + 0.1, gz + 0.45); }
  // the roof: heavy, curved, its corners flying
  const RX = 5.9, y0 = top + 0.55, sweep = (u: number) => 0.62 * Math.pow(Math.abs(u), 3.2), slope = (v: number): V2 => [lerp(2.35, 0.12, v), 1.28 * Math.pow(v, 1.55)];
  const roofAt = (u: number, v: number): V3 => { const q = slope(v), t = 1 - 0.13 * v * Math.abs(u); return [u * RX * t, y0 + q[1] + sweep(u) * (1 - v * 0.55), gz + q[0]]; };
  d.sheet(26, 7, (a, b) => roofAt(a * 2 - 1, b), { color: '#2c4166', kind: 'roof', line: 'bold' });
  d.sheet(26, 3, (a, b) => { const p = roofAt(a * 2 - 1, 1 - b); return [p[0], p[1], gz * 2 - p[2] - 0.2]; }, { color: '#2c4166', kind: 'roof' });
  d.sheet(26, 1, (a, b) => { const p = roofAt(a * 2 - 1, 0); return [p[0], p[1] - (b ? 0 : 0.26), p[2] - (b ? 0 : 0.1)]; }, { color: '#1d2a44', kind: 'roof', line: 'bold' });
  d.sheet(26, 1, (a, b) => { const p = roofAt(a * 2 - 1, 0); return b ? [p[0], p[1] - 0.26, p[2] - 0.1] : [p[0] * 0.8, y0 - 0.2, gz + 0.3]; }, { color: P.bengara, kind: 'wood', shade: 0.35, line: 'thin' });
  for (let i = 0; i <= 26; i++) { const u = (i / 26) * 2 - 1, a = roofAt(u, 0), q = u * 0.94; d.cyl(0.115, 0.115, 0.16, { sides: 8, color: P.goldLeaf, kind: 'gold', line: 'thin' }).rotX(Math.PI / 2).move(a[0], a[1] - 0.06, a[2] - 0.02); ink.line([0.98, 0.7, 0.4, 0.15, 0.02].map((v) => { const p = roofAt(q, v); return [p[0], p[1] + 0.03, p[2] + 0.02] as const; }), 0.075, { dark: 0.62, dry: 0.3, color: '#0e1526', taper0: 0.05, taper1: 0.25 }); }
  const ridge = Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return [u * RX * 0.9, y0 + 1.33 + 0.4 * Math.pow(Math.abs(u), 3), gz + 0.02] as V3; });
  d.tube(ridge, 0.24, { sides: 6, color: '#1d2a44', kind: 'roof', line: 'bold' });
  for (const e of [-1, 1]) { const q = ridge[e < 0 ? 0 : 12]; d.plate([[-0.34, -0.3], [0.34, -0.3], [0.42, 0.1], [0.2, 0.3], [0.5, 0.62], [0.12, 0.5], [0, 0.78], [-0.12, 0.5], [-0.5, 0.62], [-0.2, 0.3], [-0.42, 0.1]], 0.3, { color: '#1d2a44', kind: 'stone', bevel: 0.03 }).rotY(e * 0.5).move(q[0], q[1] + 0.1, q[2]); }
  // clouds of dark wood that carry the mirror
  const swirl = (x: number, y: number, r: number, z: number, e: number) => { d.cyl(r, r, 0.26, { sides: 18, bevel: 0.03, color: INK.sumi, line: 'normal' }).rotX(Math.PI / 2).move(x, y, z); ink.line(Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = e * (t * 7.6 + 0.4), q = r * (0.86 - 0.7 * t); return [x + Math.cos(a) * q, y + Math.sin(a) * q, z + 0.29] as const; }), 0.075, { dark: 1, color: P.goldLeaf, tint: 1, taper0: 0.02, taper1: 0.3 }); };
  const my = y0 + 1.45;
  d.box(3.6, 0.32, 0.7, { bevel: 0.05, color: INK.sumi }).move(0, my - 0.02, gz + 0.45);
  for (const e of [-1, 1]) { swirl(e * 1.72, my + 0.36, 0.48, gz + 0.62, e); swirl(e * 0.95, my + 0.2, 0.42, gz + 0.72, -e); swirl(e * 2.3, my + 0.1, 0.3, gz + 0.55, e); swirl(e * 0.32, my + 0.06, 0.3, gz + 0.8, e); }
  // the straw rope with its paper
  const rope = curve([[-2.5, top - 0.55, gz + 0.72], [-1.2, top - 0.95, gz + 0.8], [0, top - 1.08, gz + 0.82], [1.2, top - 0.95, gz + 0.8], [2.5, top - 0.55, gz + 0.72]], 22);
  for (const o of [0, Math.PI]) d.tube(rope.map((p, i) => [p[0], p[1] + Math.cos(i * 0.9 + o) * 0.07, p[2] + Math.sin(i * 0.9 + o) * 0.07] as const), (t) => 0.06 + 0.075 * Math.sin(Math.PI * t), { sides: 6, color: P.straw, kind: 'straw', line: 'thin' });
  for (const x of [-1.5, -0.5, 0.5, 1.5]) { const y = top - 1.12 + Math.abs(x) * 0.12; for (let i = 0; i < 4; i++) d.quad([x + (i & 1 ? 0.13 : -0.02) - 0.11, y - i * 0.2 - 0.2, gz + 0.86], [x + (i & 1 ? 0.13 : -0.02) + 0.11, y - i * 0.2 - 0.26, gz + 0.86], [x + (i & 1 ? 0.13 : -0.02) + 0.11, y - i * 0.2 - 0.02, gz + 0.86], [x + (i & 1 ? 0.13 : -0.02) - 0.11, y - i * 0.2 + 0.04, gz + 0.86], { double: true, color: P.gofun, kind: 'paper', sway: 0.12, line: 'thin' }); }
  // the way behind it
  d.box(4.2, 0.1, 5, { color: P.gofun, kind: 'paper' }).move(0, TERRACE + 0.02, gz - 3); 
  ctx.add(d);
  await ctx.breathe();

  // two leaves of stone. Each turns about its outer edge
  const leaf = (e: number) => {
    const q = ctx.geo(20 + e);
    q.box(1.92, 4.75, 0.3, { bevel: 0.05, color: P.slate, kind: 'stone', word: W.bright, line: 'normal' }).move(-e * 0.96, 0, 0);
    q.box(1.5, 1.35, 0.06, { bevel: 0.03, color: P.slate, kind: 'stone', word: W.bright, line: 'thin' }).move(-e * 0.96, 3.1, 0.16); q.box(1.5, 1.6, 0.06, { bevel: 0.03, color: P.slate, kind: 'stone', word: W.bright, line: 'thin' }).move(-e * 0.96, 0.3, 0.16);
    const c = e < 0 ? P.goldLeaf : '#b9c6da', word = e < 0 ? W.sun : W.moon, hx = -e * 1.42;
    q.cyl(0.36, 0.33, 0.12, { sides: 22, bevel: 0.03, color: INK.slate, kind: 'metal', word, line: 'bold' }).rotX(Math.PI / 2).move(hx, 2.42, 0.15);
    q.tube(circle(0.3, 18).map(([a, b]) => [hx + a, 2.02 + b, 0.33] as const), 0.045, { closed: true, sides: 6, color: c, kind: 'gold', word });
    const m = ctx.prop(q); m.position.set(e * 1.92, TERRACE + 0.3, gz + 0.1); return m;
  };
  const doorL = leaf(-1), doorR = leaf(1);
  const lg = ctx.geo(30); lg.quad([-1.95, TERRACE + 0.3, gz - 0.35], [1.95, TERRACE + 0.3, gz - 0.35], [1.95, TERRACE + 5.2, gz - 0.35], [-1.95, TERRACE + 5.2, gz - 0.35], { color: '#fff6dc', kind: 'emissive', word: W.bright, line: 'thin' });
  const light = ctx.prop(lg, { shadow: false }); light.visible = false;

  // the sky-mirror: two bronze discs, one behind the other
  const disc = (e: number) => { const q = ctx.geo(40 + e), word = e < 0 ? W.sun : W.moon; void word; q.lathe([[0, 0.02], [1.52, 0.02], [1.56, 0.1], [1.66, 0.14], [1.74, 0.08], [1.76, -0.06], [1.6, -0.16], [0, -0.16]], { sides: 56, crease: 50, color: P.goldLeaf, kind: 'metal', line: 'bold' }).rotX(Math.PI / 2); const m = ctx.prop(q, { material: mirrorMaterial(e) }); m.position.set(0, AT.mirror[1], AT.mirror[2] + (e < 0 ? 0.24 : 0.02)); return m; };
  const mirrorL = disc(-1), mirrorR = disc(1);
  await ctx.breathe();

  // ---------------------------------------------------------------- things that belong to somebody (stand-ins until the character kit is in)
  const t = ctx.geo(6);
  for (const [x, z] of [[AT.day[0], AT.day[2]], [AT.night[0], AT.night[2]]]) { t.lathe([[0, 0], [1, 0], [1.05, 0.08], [0.95, 0.2], [0.86, 0.34], [0, 0.36]], { sides: 18, color: P.stoneDeep, kind: 'stone' }).move(x, TERRACE, z); }
  t.box(1.9, 0.62, 1.5, { bevel: 0.08, color: P.stoneDeep, kind: 'stone' }).move(AT.cat[0], 0, AT.cat[2]);
  for (const e of [-1, 1]) for (const z of [-0.55, 0.55]) t.box(0.12, 1.15, 0.12, { color: C.built2, kind: 'wood', line: 'thin' }).move(AT.cat[0] + e * 0.75, 0.6, AT.cat[2] + z);
  t.sheet(10, 6, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1; return [AT.cat[0] + a * 1.35, 2.42 - Math.pow(Math.abs(b), 1.4) * 0.72 + 0.14 * Math.abs(a) ** 3, AT.cat[2] + b * 1.15]; }, { color: '#2c4166', kind: 'roof', double: true, line: 'normal' });
  t.ico(1, 3, { color: '#b9ae97', kind: 'stone' }).noise(0.22, 1.1, 4).warp((p) => { p[1] = Math.min(p[1], 0.42) * 0.9; }).scale(1.75, 0.95, 1.25).move(AT.rock[0], 0.12, AT.rock[2]);
  t.extrude(circle(0.62, 16, 0.52), 0.2, { bevel: 0.06, color: P.moss, kind: 'stone' }).move(AT.look[0], 0, AT.look[2]);
  ctx.add(t);

  // ---------------------------------------------------------------- the pebbles in the air
  const p = ctx.geo(7);
  p.sphere(1, { color: '#f0ebdf', kind: 'stone', seg: 14, line: 'normal' }).noise(0.05, 1.4).scale(1, 0.24, 1);
  const rp = rng(3), pebbles = ctx.instances(p, PEBBLES.map(([x, y, z, r]) => ({ at: [x, y, z] as const, scale: r, yaw: rp.range(0, TAU), bright: rp.range(0.9, 1.04) })));
  await ctx.breathe();

  // ---------------------------------------------------------------- what grows
  const n = new Nature(ctx, { seed: 4, ground });
  n.pine([AT.pine[0], AT.pine[2]], { h: 12.5, seed: 11, lean: 0.10, age: 0.8, boughs: 7 });
  await ctx.breathe();
  n.maple([18.2, -6.6], { h: 12.6, seed: 5, tint: 'gold', wide: 1.15, lean: -0.1, carpet: 160 });
  await ctx.breathe();
  for (const [x, z, h, sd] of [[-8.5, -15.5, 7.4, 21], [-22, -14, 9, 22], [9.5, -16, 7, 23], [24, -13, 8.5, 24]] as const) n.cedar([x, z], { h, seed: sd, far: true });
  n.rock([-15.6, 12.4], { r: 1.9, seed: 3, moss: 0.8 }); n.rock([-12.7, 13.4], { r: 0.9, seed: 5 }); n.rock([16.2, 12.2], { r: 1.7, seed: 8, moss: 0.7 }); n.rock([13.6, 13.5], { r: 0.8, seed: 9 });
  n.rock([-11.9, -4.4], { r: 0.9, seed: 12, moss: 0.9 }); n.rock([11.4, -4.6], { r: 0.75, seed: 14 }); n.rock([12.5, -4.1], { r: 0.4, seed: 15 });
  n.pampas([-14.4, 11], { h: 2.1, seed: 2, stems: 9 }); n.pampas([15, 10.6], { h: 1.9, seed: 7, stems: 8, yaw: Math.PI }); n.pampas([-18.6, 7.5], { h: 2, seed: 4 });
  n.meadow([[-20, 13], [20, 13], [20, -5.5], [-20, -5.5]], 90, { h: 0.34, where: (x, z) => (rim(x, z) > 1.12 && Math.abs(x) > 3.2 ? 0.25 + 0.75 * smoothstep(9, 16, Math.abs(x)) : 0) });
  n.done();
  ink.mesh(ctx);
  void new Group; void rect;
  return { doorL, doorR, mirrorL, mirrorR, pebbles, light };
}
export type { Geo };
