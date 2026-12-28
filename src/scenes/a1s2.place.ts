/**
 * What stands at the shrine of sun and moon, and what of it moves. Composed for the `main` camera: sand as a pale stage, a long band of wall, one
 * tall gate that carries the sky-mirror, a pine on the left for the sun, a golden tree on the right for the moon.
 */
import { Mesh, type InstancedMesh } from 'three';
import { PALETTE, PIGMENT as P, INK, CROWN } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { circle, clamp, curve, fbm2, lerp, mix, rng, smoothstep, TAU, type Geo, type V2, type V3 } from '../kit/geo';
import { place, shimenawa, stoneLantern } from '../kit/arch';
import { Nature, Strokes } from '../kit/nature';
import { clump, limb } from '../kit/nature/trees';
import { AT, BACK, CUP_SIZE, PEBBLES, REST, SAND, STAKES, TERRACE, rim } from './a1s2.data';
import { cornerMaterial, discMaterial, fallingMaterial, flameMaterial, lightMaterial, rayMaterial, sandMaterial, springMaterial, waterMaterial } from './a1s2.stuff';

const C = PALETTE.sunMoon, NAVY = '#263a5e', NIGHTBLUE = '#1b2743';

export interface Place {
  doors: [Mesh, Mesh];
  /** Light behind the door, and the fan of it on the steps. */
  light: Mesh; rays: Mesh;
  /** The two discs of the sky-mirror and the clouds that carry them: they lie on each other until it opens. */
  discs: [Mesh, Mesh]; clouds: [Mesh, Mesh];
  /** The swarm. */
  stones: Stones;
  /** Things that are picked up at the end: the cup with its water, the bowl with its fire. */
  cup: Mesh; bowl: Mesh; flames: Mesh; water: Mesh; moonlet: Mesh; spring: Mesh;
  /** The loose end of a stroke that rolls up from the sand, where the whole sign can be pulled off: of 火, of 水. */
  tips: [Mesh, Mesh];
  /** The old basin runs again. */
  basin: Mesh;
  /** Where 水 goes when it is given back. */
  ring: Mesh; spill: Mesh;
}

/** Sixty-one river stones that lie around as a path, or hang in the air where their shadows make sense. The last one is loose: it turns over when something is wrong. */
export class Stones {
  private readonly many: InstancedMesh;
  readonly loose: Mesh;
  /** 0 = they lie on the ground, 1 = all of them float. */
  up = 0;
  private readonly seed: readonly { yaw: number; late: number; spin: number }[];
  constructor(private readonly ctx: SceneCtx) {
    const p = ctx.geo(7), one = ctx.geo(17), rp = rng(3), body = (q: Geo) => q.sphere(1, { color: '#f7f3e9', kind: 'stone', line: 'thin', seg: 14 }).noise(0.05, 1.4).scale(1, 0.24, 1), last = PEBBLES.length - 1;
    body(p); body(one);
    this.seed = PEBBLES.map((_, i) => ({ yaw: rp.range(0, TAU), late: clamp(Math.hypot(REST[i][0], REST[i][1] - SAND.z) / 13 + rp.range(-0.08, 0.08), 0, 1), spin: rp.range(-2.2, 2.2) }));
    this.many = ctx.instances(p, PEBBLES.slice(0, last).map(([x, y, z, r], i) => ({ at: [x, y, z] as const, scale: r, yaw: this.seed[i].yaw, bright: rp.range(0.9, 1.04) })));
    this.many.frustumCulled = false;
    this.loose = ctx.prop(one); this.loose.scale.setScalar(PEBBLES[last][3]);
    this.lift(0);
  }
  /** The stones near the leaf go first. Coming down, those go last. */
  lift(k: number): void {
    this.up = k; const a = this.many.instanceMatrix.array as Float32Array, n = PEBBLES.length - 1;
    for (let i = 0; i <= n; i++) {
      const [x, y, z, r] = PEBBLES[i], [gx, gz] = REST[i], s = this.seed[i], t = clamp(k * 1.55 - s.late * 0.55, 0, 1), e = t * t * (3 - 2 * t), h = e + Math.sin(e * Math.PI) * 0.10, w = Math.sin(t * Math.PI), yaw = s.yaw + s.spin * (1 - e), tilt = w * 0.5 * s.spin;
      const px = lerp(gx, x, e), py = lerp(0.1, y, h), pz = lerp(gz, z, e);
      if (i === n) { this.loose.position.set(px, py, pz); this.loose.rotation.y = yaw; continue; }
      const c = Math.cos(yaw) * r, q = Math.sin(yaw) * r, ct = Math.cos(tilt), st = Math.sin(tilt), o = i * 16; // yaw, then a tilt around x
      a[o] = c; a[o + 1] = 0; a[o + 2] = -q; a[o + 4] = q * st; a[o + 5] = r * ct; a[o + 6] = c * st; a[o + 8] = q * ct; a[o + 9] = -r * st; a[o + 10] = c * ct; a[o + 12] = px; a[o + 13] = py; a[o + 14] = pz;
    }
    this.many.instanceMatrix.needsUpdate = true; this.ctx.app.shadows.dirty = true;
  }
}

/** Ground height: flat where people walk and where the sand is, a little swell towards the edges. */
export const ground = (x: number, z: number): number => { const k = smoothstep(1.12, 1.7, rim(x, z)); return k > 0 ? k * (0.10 * fbm2(x * 0.17, z * 0.17, 2, 8) + 0.16 * smoothstep(15, 21, Math.abs(x))) : 0; };

export async function buildPlace(ctx: SceneCtx): Promise<Place> {
  const W = { sun: ctx.ch('日'), moon: ctx.ch('月'), fire: ctx.ch('火'), water: ctx.ch('水'), bright: ctx.ch('明') };
  const ink = new Strokes(), oval = (k: number, n: number, d = 0): V2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [SAND.x + Math.cos(a) * (SAND.rx * k + d), SAND.z + Math.sin(a) * (SAND.rz * k + d)] as const; });

  // ---------------------------------------------------------------- ground: moss around a stage of sand
  const g = ctx.geo(1), gid = g.newId();
  for (const e of [-1, 1]) { g.terrain(72, 40, 60, 34, ground, { // in two bites, so that the picture can move in between
    kind: 'ground', color: C.ground, line: 'thin', skirt: -1, id: gid, keep: (_x, z) => z * e > 0,
    tint: (x, z) => {
      const r = rim(x, z), n = fbm2(x * 0.2, z * 0.2, 3, 3), way = Math.abs(z - 8.2 - Math.sin(x * 0.35) * 0.7), onWay = x < -9 ? smoothstep(1.5, 0.8, way) : 0, step = smoothstep(3.6, 2.6, Math.abs(x)) * smoothstep(0.5, -0.6, z);
      const moss = smoothstep(1.62, 1.12, r + n * 0.2) + smoothstep(0.0, 0.34, n) * 0.6 + smoothstep(12.5, 18, Math.abs(x)) * 0.8;
      return mix(mix(P.sand, P.clay, clamp(0.35 + n * 0.8, 0, 1)), mix(P.moss, C.ground2, clamp(0.45 + n, 0, 1)), clamp(moss, 0, 1) * (1 - Math.max(onWay, step) * 0.85));
    },
  }); await ctx.breathe(); }
  g.extrude(oval(1, 96, 0.62), 0.03, { color: P.stoneDeep, kind: 'stone', line: 'thin', noBase: true, shade: 0.55 });
  ctx.add(g);
  await ctx.breathe();
  const s = ctx.geo(2);
  s.extrude(oval(1, 96), 0.07, { color: '#f6e6c0', kind: 'ground', line: 'thin', noBase: true });
  ctx.add(s, { shadow: false, material: sandMaterial() });
  await ctx.breathe();

  // a kerb of river stones around it, none like the other, and between the two a gutter that waits for water
  const k = ctx.geo(3), rs = rng(11);
  k.paint({ kind: 'stone', line: 'thin' });
  for (let a = 0; a < TAU;) {
    const w = rs.range(0.26, 0.46), q = a + w / 11, x = SAND.x + Math.cos(q) * (SAND.rx + 0.86), z = SAND.z + Math.sin(q) * (SAND.rz + 0.86), local = Math.hypot(Math.sin(q) * SAND.rx, Math.cos(q) * SAND.rz);
    if (Math.abs(x) > 1.1 || z > SAND.z) k.ico(1, 1, { color: rs.pick([C.built, C.built, P.stoneDeep, P.clay, P.stoneDeep]) }).noise(0.16, 1.3, Math.round(a * 50)).scale(w * 0.92, w * rs.range(0.4, 0.56), w * 0.72).rotY(-q - Math.PI / 2 + rs.bell() * 0.3).move(x, 0.05, z);
    a += (w * 1.74) / local;
  }

  // ---------------------------------------------------------------- terrace, steps
  const zf = BACK + 4, zs = zf + 0.05;
  k.paint({ line: 'normal', color: C.built });
  const blocks = (x0: number, x1: number, y0: number, h: number, z: number, d: number, seed: number) => { const r = rng(seed); for (let x = x0; x < x1 - 0.05;) { let w = r.range(1.2, 2.2); if (x1 - x - w < 0.9) w = x1 - x; k.box(w - 0.03, h - 0.02, d, { bevel: 0.05, color: C.built }).vary(0.12).move(x + w / 2, y0, z); x += w; } };
  for (const e of [-1, 1]) { const a = e < 0 ? -10.4 : 2.75, b = e < 0 ? -2.75 : 10.4; blocks(a, b, -0.05, 0.62, zf - 0.32, 0.7, 5 + e); blocks(a, b, 0.57, 0.5, zf - 0.38, 0.7, 9 + e); }
  k.box(21.2, 0.16, 4.7, { bevel: 0.05 }).move(0, TERRACE - 0.16, zf - 2.2);
  k.box(5.6, TERRACE - 0.16, 1, { color: P.stoneDeep, shade: 0.5 }).move(0, 0, zf - 0.6);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) k.box(1.72, TERRACE / 6, 0.42, { bevel: 0.03, line: 'thin' }).vary(0.09).move((j - 1) * 1.74, (i * TERRACE) / 6, zs + 1.75 - i * 0.35);
  for (const e of [-1, 1]) { k.box(0.5, 0.42, 2.5, { bevel: 0.06 }).rotX(0.45).move(e * 2.97, 0.36, zs + 0.72); k.box(0.62, 0.9, 0.62, { bevel: 0.07 }).move(e * 2.97, 0, zs + 1.95); k.sphere(0.24, { seg: 10 }).move(e * 2.97, 1.08, zs + 1.95); }
  ctx.add(k);
  await ctx.breathe();

  // ---------------------------------------------------------------- the wall: earth between white lines, under tiles
  const w = ctx.geo(4), wz = BACK - 0.55, X0 = 3.5, X1 = 25, L = X1 - X0;
  for (const e of [-1, 1]) {
    const cx = (e * (X0 + X1)) / 2, roofY = 3.12, sl: V2[] = [[0.92, 0], [0.6, 0.12], [0.3, 0.3], [0, 0.52], [-0.3, 0.3], [-0.6, 0.12], [-0.92, 0]];
    w.box(L, 0.5, 0.95, { bevel: 0.04, color: P.stoneDeep, kind: 'stone', line: 'thin' }).move(cx, 0, wz);
    const id = w.newId();
    w.box(L, 2.75, 0.6, { color: '#f0d6a4', kind: 'matte', line: 'thin', id }).move(cx, 0.42, wz);
    for (const y of [1.5, 1.94, 2.38]) w.box(L, 0.085, 0.612, { color: P.gofun, kind: 'matte', line: 'thin', id }).move(cx, y, wz);
    w.sheet(Math.round(L / 0.8), 6, (u, v) => { const q = sl[Math.round(v * 6)]; return [cx + (u - 0.5) * L * 1.01, roofY + q[1], wz + q[0]]; }, { color: NAVY, kind: 'roof', line: 'normal' });
    w.box(L * 1.01, 0.1, 1.86, { color: NIGHTBLUE, kind: 'roof' }).move(cx, roofY - 0.1, wz);
    w.box(L * 1.01, 0.2, 0.34, { bevel: 0.05, color: NIGHTBLUE, kind: 'roof' }).move(cx, roofY + 0.44, wz);
    for (let i = 0; i < L / 0.46; i++) w.cyl(0.085, 0.085, 0.12, { sides: 7, color: P.roof, kind: 'stone', line: 'thin' }).rotX(Math.PI / 2).move(cx - L / 2 + 0.2 + i * 0.46, roofY - 0.03, wz + 0.9);
    for (let i = 0; i < 26; i++) { const x = cx - L / 2 + (i + 0.5) * (L / 26); ink.line([[x, roofY + 0.5, wz + 0.05], [x + 0.02, roofY + 0.28, wz + 0.34], [x, roofY + 0.03, wz + 0.93]], 0.05, { dark: 0.5, dry: 0.4, color: '#101626', taper0: 0.1, taper1: 0.4 }); }
  }
  ctx.add(w);
  await ctx.breathe();

  // ---------------------------------------------------------------- the gate
  const d = ctx.geo(5), gz = BACK - 0.3, sill = TERRACE + 0.3, top = TERRACE + 4.75;
  d.paint({ kind: 'wood', color: C.built2, line: 'normal' });
  d.box(8.4, 0.34, 2.5, { bevel: 0.06, color: C.built, kind: 'stone' }).move(0, TERRACE - 0.02, gz - 0.2);
  for (const e of [-1, 1]) {
    d.lathe([[0, 0], [0.62, 0], [0.62, 0.12], [0.5, 0.3], [0, 0.32]], { sides: 14, color: P.stoneDeep, kind: 'stone' }).move(e * 2.45, sill, gz + 0.32);
    d.cyl(0.38, 0.33, top - TERRACE - 0.35, { sides: 14, line: 'bold' }).move(e * 2.45, TERRACE + 0.5, gz + 0.32);
    d.cyl(0.40, 0.40, 0.5, { sides: 14, color: INK.sumi }).move(e * 2.45, TERRACE + 0.5, gz + 0.32);
    d.cyl(0.36, 0.36, 0.16, { sides: 14, color: P.goldLeaf, kind: 'gold', line: 'thin' }).move(e * 2.45, top - 0.75, gz + 0.32);
    d.box(1.35, 2.9, 0.4, { color: P.gofun, kind: 'matte', line: 'thin' }).move(e * 3.4, sill, gz - 0.25);
    d.box(0.34, 3.7, 0.5, { bevel: 0.03 }).move(e * 4.15, sill, gz - 0.25); d.box(1.8, 0.3, 0.55, { bevel: 0.03 }).move(e * 3.35, TERRACE + 3.1, gz - 0.25);
  }
  d.box(7.5, 0.5, 0.52, { bevel: 0.04, line: 'bold' }).move(0, top - 0.42, gz + 0.35); d.box(9.4, 0.42, 0.5, { bevel: 0.04 }).move(0, top + 0.16, gz + 0.1);
  for (const e of [-1, 1]) { d.box(0.12, 0.42, 0.46, { color: P.gofun, kind: 'matte' }).move(e * 3.81, top - 0.38, gz + 0.35); d.box(0.12, 0.34, 0.44, { color: P.gofun, kind: 'matte' }).move(e * 4.76, top + 0.2, gz + 0.1); }
  for (let i = -3; i <= 3; i++) d.box(0.36, 0.3, 0.7, { bevel: 0.03, color: i & 1 ? C.built2 : P.goldLeaf, line: 'thin' }).move(i * 1.12, top + 0.1, gz + 0.45);
  await ctx.breathe();
  // the roof: heavy, curved, its corners flying
  const RX = 6.1, y0 = top + 0.55, sweep = (u: number) => 0.68 * Math.pow(Math.abs(u), 3.2), slope = (v: number): V2 => [lerp(2.4, 0.12, v), 1.22 * Math.pow(v, 1.55)];
  const roofAt = (u: number, v: number): V3 => { const q = slope(v), t = 1 - 0.13 * v * Math.abs(u); return [u * RX * t, y0 + q[1] + sweep(u) * (1 - v * 0.55), gz + q[0]]; };
  const rg = ctx.geo(19); // its own mesh, without a shadow: that would touch the writing on the sand
  rg.sheet(26, 7, (a, b) => roofAt(a * 2 - 1, b), { color: NAVY, kind: 'roof', line: 'bold' });
  rg.sheet(26, 3, (a, b) => { const p = roofAt(a * 2 - 1, 1 - b); return [p[0], p[1], gz * 2 - p[2] - 0.2]; }, { color: NAVY, kind: 'roof' });
  rg.sheet(26, 1, (a, b) => { const p = roofAt(a * 2 - 1, 0); return [p[0], p[1] - (b ? 0 : 0.26), p[2] - (b ? 0 : 0.1)]; }, { color: NIGHTBLUE, kind: 'roof', line: 'bold' });
  rg.sheet(26, 1, (a, b) => { const p = roofAt(a * 2 - 1, 0); return b ? [p[0], p[1] - 0.26, p[2] - 0.1] : [p[0] * 0.8, y0 - 0.2, gz + 0.3]; }, { color: P.bengara, kind: 'wood', shade: 0.35, line: 'thin' });
  for (let i = 0; i <= 26; i++) { const u = (i / 26) * 2 - 1, a = roofAt(u, 0), q = u * 0.94; rg.cyl(0.115, 0.115, 0.16, { sides: 8, color: P.goldLeaf, kind: 'gold', line: 'thin' }).rotX(Math.PI / 2).move(a[0], a[1] - 0.06, a[2] - 0.02); ink.line([0.98, 0.7, 0.4, 0.15, 0.02].map((v) => { const p = roofAt(q, v); return [p[0], p[1] + 0.03, p[2] + 0.02] as const; }), 0.075, { dark: 0.62, dry: 0.3, color: '#0e1526', taper0: 0.05, taper1: 0.25 }); }
  const ridge = Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return [u * RX * 0.9, y0 + 1.27 + 0.4 * Math.pow(Math.abs(u), 3), gz + 0.02] as V3; });
  rg.tube(ridge, 0.24, { sides: 6, color: NIGHTBLUE, kind: 'roof', line: 'bold' });
  for (const e of [-1, 1]) { const q = ridge[e < 0 ? 0 : 12]; rg.plate([[-0.34, -0.3], [0.34, -0.3], [0.42, 0.1], [0.2, 0.3], [0.5, 0.62], [0.12, 0.5], [0, 0.78], [-0.12, 0.5], [-0.5, 0.62], [-0.2, 0.3], [-0.42, 0.1]], 0.3, { color: NIGHTBLUE, kind: 'stone', bevel: 0.03 }).rotY(e * 0.5).move(q[0], q[1] + 0.1, q[2]); }
  rg.box(8.4, 0.16, 0.5, { bevel: 0.04, color: P.bengara, kind: 'wood', line: 'thin' }).move(0, y0 + 1.42, gz + 0.3);
  ctx.add(rg, { shadow: false });
  shimenawa(d, [-2.4, top - 0.5, gz + 0.78], [2.4, top - 0.5, gz + 0.78], { r: 0.17, sag: 0.42, paper: 3, size: 0.66 });
  d.box(4.4, 0.1, 6, { color: P.gofun, kind: 'paper', line: 'thin' }).move(0, sill - 0.08, gz - 3.4);
  ctx.add(d);
  await ctx.breathe();

  // two leaves of stone. Each turns about its outer edge
  const doorH = top - sill - 0.42;
  const leaf = (e: number) => {
    const q = ctx.geo(20 + e), hx = -e * 1.32, c = e < 0 ? P.goldLeaf : '#b9c6da', word = e < 0 ? W.sun : W.moon;
    q.box(1.98, doorH, 0.3, { bevel: 0.05, color: INK.slate, kind: 'stone', word: W.bright }).move(-e * 0.99, 0, 0);
    for (const [y, h] of [[0.3, 1.2], [doorH - 0.95, 0.7]] as const) q.box(1.56, h, 0.06, { bevel: 0.03, color: P.slate, kind: 'stone', word: W.bright, line: 'thin' }).move(-e * 0.99, y, 0.16);
    q.cyl(0.52, 0.48, 0.14, { sides: 26, bevel: 0.03, color: '#2f3238', kind: 'metal', word, line: 'normal' }).rotX(Math.PI / 2).move(hx, 2.55, 0.15);
    q.tube(circle(0.5, 26).map(([a, b]) => [hx + a, 2.55 + b, 0.29] as const), 0.035, { closed: true, sides: 6, color: c, kind: 'gold', word, line: 'thin' });
    q.tube(circle(0.27, 18).map(([a, b]) => [hx + a, 1.78 + b, 0.3] as const), 0.05, { closed: true, sides: 6, color: c, kind: 'gold', word });
    const m = ctx.prop(q); m.position.set(e * 1.98, sill, gz + 0.1); return m;
  };
  const doors: Place['doors'] = [leaf(-1), leaf(1)];
  const lg = ctx.geo(30); lg.quad([-2, sill, gz - 0.35], [2, sill, gz - 0.35], [2, top, gz - 0.35], [-2, top, gz - 0.35], { color: '#fff8e2', kind: 'emissive', word: 63, line: 'thin', id: 0 });
  const light = ctx.prop(lg, { shadow: false, material: lightMaterial() }); light.visible = false;
  // the light reads what is under it, so its own shape is only a window in front of everything that can catch it
  const ry = ctx.geo(31); ry.quad([-7.5, -1, 3.4], [7.5, -1, 3.4], [7.5, 9, 3.4], [-7.5, 9, 3.4]);
  const rays = ctx.mesh(new Mesh(ry.bake(), rayMaterial(ctx.app.pipe.fxUniforms)), 'fx'); rays.visible = false; rays.frustumCulled = false;

  await ctx.breathe();
  // the sky-mirror: two bronze discs, one behind the other, each on its own bit of cloud
  const pairs = [-1, 1].map((e) => {
    const q = ctx.geo(40 + e); q.lathe([[0, -0.16], [1.58, -0.16], [1.72, -0.06], [1.7, 0.08], [1.62, 0.13], [1.53, 0.09], [1.5, 0.02], [0, 0.02]], { sides: 56, crease: 50, color: P.goldLeaf, kind: 'metal', line: 'bold' }).rotX(Math.PI / 2);
    const m = ctx.prop(q, { material: discMaterial(e), shadow: false }), c = ctx.geo(44 + e), z = e < 0 ? 0.24 : 0;
    const swirl = (x: number, y: number, r: number, dz: number, t: number) => { c.cyl(r, r, 0.24, { sides: 18, bevel: 0.03, color: '#23202a', kind: 'wood' }).rotX(Math.PI / 2).move(x, y, dz); c.tube(Array.from({ length: 15 }, (_, i) => { const v = i / 14, a = t * (v * 7.2 + 0.4), p = r * (0.84 - 0.68 * v); return [x + Math.cos(a) * p, y + Math.sin(a) * p, dz + 0.25] as const; }), (v) => 0.035 * (1 - v * 0.5), { sides: 4, color: P.goldLeaf, kind: 'gold', line: 'thin' }); };
    c.box(2.5, 0.3, 0.6, { bevel: 0.05, color: '#23202a', kind: 'wood' }).move(0, -1.98, -0.1);
    swirl(-1.18, -1.4, 0.44, 0.1, -1); swirl(1.18, -1.4, 0.44, 0.1, 1); swirl(-0.5, -1.62, 0.38, 0.22, 1); swirl(0.5, -1.62, 0.38, 0.22, -1); swirl(0, -1.74, 0.27, 0.32, 1); swirl(-1.6, -1.72, 0.27, 0.02, -1); swirl(1.6, -1.72, 0.27, 0.02, 1);
    const cl = ctx.prop(c, { shadow: false });
    m.position.set(0, AT.mirror[1], AT.mirror[2] + z); cl.position.set(0, AT.mirror[1], AT.mirror[2] + z + 0.1);
    return [m, cl] as const;
  });
  await ctx.breathe();

  // ---------------------------------------------------------------- lanterns along the wall, dark until 火 comes back
  // one shape, twelve times
  const la = ctx.geo(8), lb = stoneLantern(la, { word: W.fire, height: 1.9, moss: 0.4 }), row = [-1, 1].flatMap((e) => ([[3.95, BACK + 5.35, 1.7], [13.5, BACK + 0.95, 1.7], [15.5, BACK + 0.95, 1.7], [18.4, BACK + 1.1, 2.05], [20.6, BACK + 0.95, 1.7]] as const).map(([x, z, h]) => [e * x, z, h / 1.9] as const));
  ctx.instances(la, row.map(([x, z, k2], i) => ({ at: [x, 0, z] as const, scale: k2, yaw: Math.sin(i * 5.1) * 0.12, bright: 0.95 + 0.07 * Math.sin(i * 2.7) })));
  for (const [x, z, k2] of row) { for (const l of lb.lights) ctx.light([x + l.at[0] * k2, l.at[1] * k2, z + l.at[2] * k2], { r: l.r * k2 * (Math.abs(x) > 17 ? 0.62 : Math.abs(x) > 14 ? 0.8 : 1), word: W.fire }); ctx.nav.block({ x, z, r: 0.42 * k2 }); }
  await ctx.breathe();
  // two old things at the ends of the step: a great lantern, and a basin nothing has run into for a long time
  const og = ctx.geo(21);
  {
    const lamp = stoneLantern(og, { word: W.fire, height: 2.1, moss: 0.5 }), [x, , z] = AT.lamp; place(lamp, [x, 1.1, z]); for (const l of lamp.lights) ctx.light(l.at, { r: l.r * 1.25, word: W.fire });
    og.box(1.72, 0.2, 1.4, { bevel: 0.05, color: P.stoneDeep, kind: 'stone' }).move(x, 0, z); og.box(1.36, 0.92, 1.1, { bevel: 0.07, color: C.built, kind: 'stone' }).move(x, 0.18, z); ctx.nav.block({ x, z, r: 0.95 });
  }
  const [bx, , bz] = AT.basin;
  og.box(1.95, 0.2, 1.45, { bevel: 0.05, color: P.stoneDeep, kind: 'stone' }).move(bx, 0, bz); og.box(1.66, 0.94, 1.2, { bevel: 0.13, color: C.built, kind: 'stone' }).move(bx, 0.18, bz);
  og.cyl(0.5, 0.42, 0.03, { sides: 22, color: INK.slate, kind: 'stone', line: 'thin' }).scale(1.2, 1, 0.78).move(bx, 1.115, bz); og.tube(circle(0.52, 22).map(([a, b]) => [bx + a * 1.2, 1.14, bz + b * 0.78] as const), 0.035, { closed: true, sides: 5, color: C.built, kind: 'stone', line: 'thin' });
  og.paint({ color: P.bamboo, kind: 'wood', line: 'normal' }); og.rod([bx - 0.92, 0, bz - 0.72], [bx - 0.92, 1.98, bz - 0.72], 0.06, { sides: 7 }); og.rod([bx - 1.12, 1.93, bz - 0.84], [bx - 0.12, 1.64, bz - 0.08], 0.065, { sides: 7 });
  og.ico(1, 1, { color: P.moss, kind: 'foliage', line: 'thin' }).noise(0.2, 2).scale(0.34, 0.1, 0.24).move(bx + 0.62, 1.12, bz - 0.34);
  ctx.add(og); ctx.nav.block({ x: bx, z: bz, r: 1.05 });
  const bw = ctx.geo(22); bw.cyl(0.5, 0.5, 0.02, { sides: 22, color: P.stream, kind: 'glass', word: W.water, line: 'thin' }).scale(1.18, 1, 0.76).move(bx, 1.15, bz); bw.tube([[bx - 0.1, 1.62, bz - 0.06], [bx - 0.03, 1.5, bz - 0.01], [bx, 1.32, bz + 0.01], [bx, 1.15, bz + 0.01]], (v) => 0.036 + 0.02 * v, { sides: 7, color: P.stream, kind: 'glass', word: W.water, line: 'normal' });
  const basin = ctx.prop(bw, { shadow: false }); basin.visible = false;
  await ctx.breathe();

  // ---------------------------------------------------------------- the step: seats, cup, bowl; the cat's roof; a warm rock
  const t = ctx.geo(6);
  for (const e of [-1, 1]) { const at = e < 0 ? AT.day : AT.night; t.lathe([[0.86, -0.02], [1.02, 0.09], [1.04, 0.22], [0.94, 0.33], [0.8, 0.36], [0, 0.36]], { sides: 22, crease: 34, color: P.stoneDeep, kind: 'stone' }).shade(0.6, 1).move(at[0], TERRACE, at[2]); }
  for (const e of [-1, 1]) { const at = e < 0 ? AT.cup : AT.fire; t.box(1.15, 0.2, 0.95, { bevel: 0.05, color: C.built, kind: 'stone' }).move(at[0], TERRACE - 0.02, at[2]); }
  t.box(1.9, 0.62, 1.5, { bevel: 0.08, color: P.stoneDeep, kind: 'stone' }).move(AT.cat[0], 0, AT.cat[2]);
  for (const e of [-1, 1]) for (const z of [-0.55, 0.55]) t.box(0.12, 1.2, 0.12, { color: C.built2, kind: 'wood', line: 'thin' }).move(AT.cat[0] + e * 0.78, 0.6, AT.cat[2] + z);
  const cr = ctx.geo(18); // its own mesh: a shadow of this roof would lie across the edge of the sand
  cr.sheet(12, 8, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1; return [AT.cat[0] + a * 1.4, 2.5 - Math.pow(Math.abs(b), 1.4) * 0.76 + 0.2 * Math.abs(a) ** 3, AT.cat[2] + b * 1.2]; }, { color: NAVY, kind: 'roof', double: true });
  cr.tube([-1, -0.5, 0, 0.5, 1].map((a) => [AT.cat[0] + a * 1.42, 2.56 + 0.2 * Math.abs(a) ** 3, AT.cat[2]] as V3), 0.09, { sides: 6, color: NIGHTBLUE, kind: 'roof' });
  ctx.add(cr, { shadow: false });
  t.ico(1, 3, { color: '#cbbfa4', kind: 'stone' }).noise(0.2, 1.1, 4).warp((p) => { p[1] = Math.min(p[1], 0.42) * 0.9; }).scale(1.75, 0.95, 1.2).move(AT.rock[0], 0.12, AT.rock[2]);
  // bent bamboo that holds a leaf over everybody
  for (const [x0, x, z, y] of STAKES) { const e = Math.sign(x), h = y - TERRACE; t.tube(curve([[x0, TERRACE, z - 0.1], [x0 + e * 0.05, TERRACE + h * 0.55, z - 0.1], [lerp(x0, x, 0.16), TERRACE + h * 0.93, z - 0.05], [lerp(x0, x, 0.72), y + 0.12, z], [x, y, z]], 14), (v) => 0.05 * (1.1 - v * 0.7), { sides: 6, color: P.bamboo, kind: 'wood', line: 'thin' }); }
  // somebody rakes this sand every day
  { const a: V3 = [16.8, 0.04, -7.8], b: V3 = [16.2, 2.5, -8.75]; t.rod(a, b, 0.045, { sides: 6, color: P.wood, kind: 'wood', line: 'thin' }); t.beam([15.6, 2.5, -8.75], [16.8, 2.56, -8.75], 0.1, 0.12, { color: P.woodDeep, kind: 'wood', line: 'thin' }); for (let i = 0; i < 6; i++) t.beam([15.68 + i * 0.21, 2.5, -8.75], [15.68 + i * 0.21, 2.74, -8.68], 0.04, 0.04, { color: P.woodDeep, kind: 'wood', line: 'thin' }); }
  ctx.add(t);

  const cg = ctx.geo(13);
  cg.lathe(([[0, 0], [0.24, 0], [0.27, 0.05], [0.3, 0.12], [0.42, 0.42], [0.46, 0.72], [0.40, 0.74], [0.35, 0.5], [0, 0.42]] as const).map(([x, y]) => [x * CUP_SIZE, y * CUP_SIZE] as V2), { sides: 20, crease: 40, color: P.azuriteDeep, kind: 'stone', word: W.water, line: 'bold' });
  const cup = ctx.prop(cg); cup.position.set(AT.cup[0], TERRACE + 0.18, AT.cup[2]);
  const bg = ctx.geo(14);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; bg.box(0.15, 0.24, 0.15, { bevel: 0.03, color: P.bengara, kind: 'metal', word: W.fire }).move(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); }
  bg.lathe([[0, 0.2], [0.34, 0.2], [0.56, 0.4], [0.68, 0.66], [0.72, 0.7], [0.68, 0.76], [0.6, 0.74], [0.5, 0.52], [0, 0.44]], { sides: 20, crease: 44, color: P.vermilionDeep, kind: 'metal', word: W.fire, line: 'bold' });
  for (let i = 0; i < 5; i++) { const a = i * 1.27; bg.rod([Math.sin(a) * 0.42, 0.62, Math.cos(a) * 0.42], [-Math.sin(a) * 0.3, 0.76 + i * 0.03, -Math.cos(a) * 0.3], 0.07, { sides: 6, color: P.barkDeep, kind: 'wood', word: W.fire, line: 'thin' }); }
  const bowl = ctx.prop(bg); bowl.position.set(AT.fire[0], TERRACE + 0.18, AT.fire[2]);
  // three tongues that lean outwards and one in the middle, and a spark on either side, large enough to be seen from everywhere: 火
  const fl = ctx.geo(9); for (const [x, z, h, r, c, lean] of [[0.03, 0, 1.5, 0.35, '#f27a2a', 0.34], [0.25, 0.1, 0.94, 0.21, '#f9a53c', 0.62], [-0.25, 0.08, 0.9, 0.22, '#ee6a26', -0.6], [0, 0.2, 0.62, 0.18, '#ffd978', -0.25]] as const) fl.lathe([[0, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.60, h * 0.62], [r * 0.22, h * 0.86], [0, h]], { sides: 9, crease: 80, color: c, kind: 'matte', word: W.fire, line: 'normal' }).cuts(6).bend(Math.abs(lean), lean > 0 ? Math.PI / 2 : -Math.PI / 2).swayUp(0.4, 1.3).move(x, 0, z);
  for (const e of [-1, 1]) fl.lathe([[0, 0], [0.10, 0.07], [0.125, 0.16], [0.075, 0.32], [0, 0.52]], { sides: 7, crease: 80, color: e < 0 ? '#f9a53c' : '#f27a2a', kind: 'matte', word: W.fire, line: 'normal' }).cuts(3).rotZ(-e * 0.5).move(e * 0.74, e < 0 ? 0.42 : 0.56, 0.14);
  const flames = ctx.prop(fl, { material: flameMaterial(), shadow: false }); bowl.add(flames); flames.position.set(0, 0.68, 0); flames.visible = false;
  ctx.light([AT.fire[0], TERRACE + 1.4, AT.fire[2]], { r: 3.4, color: '#ff9a45', word: W.fire });
  const wt = ctx.geo(10), wp = { color: '#d3ecf3', kind: 'matte', word: W.water, line: 'normal' } as const;       // as white as water is in an ink drawing, on a dark cup
  wt.lathe([[0.40, -0.03], [0.44, 0.01], [0.38, 0.09], [0.27, 0.155], [0.14, 0.195], [0, 0.205]], { sides: 18, crease: 70, ...wp });
  // two rings on it
  for (const [r, a0, a1] of [[0.30, -0.9, 0.5], [0.18, -0.3, 1.2]] as const) wt.tube(Array.from({ length: 8 }, (_, i): V3 => { const a = lerp(a0, a1, i / 7); return [Math.sin(a) * r, 0.225 - r * r * 1.05, Math.cos(a) * r]; }), (v) => 0.012 * Math.sin(v * Math.PI) + 0.003, { sides: 4, color: P.stream, kind: 'matte', word: W.water, line: 'thin' });
  wt.all().scale(CUP_SIZE, CUP_SIZE, CUP_SIZE); const water = ctx.prop(wt, { shadow: false }); cup.add(water); water.position.set(0, 0.72 * CUP_SIZE, 0); water.visible = false;
  // Asked who it is, it jumps: straight up in the middle, and down again to both sides. A picture of water, and that is what 水 is
  const wj = ctx.geo(24), drop = (p: readonly V3[], r: (v: number) => number): void => { wj.tube(curve(p, 12), r, { sides: 7, ...wp }); };
  drop([[0, -0.06, 0], [0.012, 0.18, 0], [-0.006, 0.40, 0], [0, 0.58, 0]], (v) => 0.115 - 0.045 * v);
  for (const e of [-1, 1]) {
    drop([[0, 0.54, 0.02], [e * 0.13, 0.70, 0.05], [e * 0.33, 0.60, 0.10], [e * 0.47, 0.30, 0.15], [e * 0.555, -0.03, 0.18], [e * 0.585, -0.24, 0.19]], (v) => 0.074 - 0.026 * Math.sin(v * Math.PI) + 0.018 * v);
    drop([[e * 0.03, 0.25, 0.08], [e * 0.13, 0.36, 0.14], [e * 0.25, 0.26, 0.20], [e * 0.31, 0.07, 0.24]], (v) => 0.050 + 0.012 * v);
    for (const [x, y, r] of [[0.587, -0.25, 0.088], [0.605, -0.52, 0.074], [0.21, 0.88, 0.058], [0.49, 0.80, 0.05]] as const) wj.sphere(r, { seg: 8, ...wp }).scale(0.92, 1.3, 0.92).move(e * x, y, 0.18);
  }
  const spring = ctx.prop(wj, { material: springMaterial(), shadow: false }); water.add(spring); spring.position.set(0, 0.2 * CUP_SIZE, 0); spring.visible = false;
  // 月 on the cup: "there is a small moon in it already" (only then, before that it would be a wrong clue)
  const wm = ctx.geo(23); wm.plate(Array.from({ length: 16 }, (_, i) => { const t2 = i < 9 ? i / 8 : (15 - i) / 6, r = i < 9 ? 0.105 : 0.082, o2 = i < 9 ? 0 : 0.045, a = -1.35 + t2 * 2.7; return [Math.cos(a) * r - o2, Math.sin(a) * r] as V2; }), 0.012, { color: '#fffdf2', kind: 'paper', word: 63, line: 'thin' }).scale(1.5, 1.5, 1).rotX(-0.92).move(0.05, 0.19, 0.335);
  const moonlet = ctx.prop(wm, { shadow: false }); water.add(moonlet); moonlet.scale.setScalar(CUP_SIZE); moonlet.visible = false;

  // 水 comes back: over the rim, along the terrace, down beside the steps and once around the sand
  const wr = ctx.geo(11); wr.ribbon([...oval(1, 120, 0.31), oval(1, 120, 0.31)[0]].map(([x, z]) => [x, 0.05, z] as const), 0.56, { color: P.stream, kind: 'water', word: W.water, double: false, line: 'thin' });
  const ring = ctx.prop(wr, { material: waterMaterial('ring'), shadow: false }); ring.visible = false;
  const cx = AT.cup[0], cz = AT.cup[2], sp: V3[] = curve([[cx - 0.1, TERRACE + 0.9, cz + 0.42], [cx - 0.1, TERRACE + 0.24, cz + 0.55], [cx - 0.1, TERRACE + 0.03, cz + 0.8], [cx - 0.05, TERRACE + 0.03, zf + 0.02], [cx - 0.05, TERRACE - 0.05, zf + 0.12], [cx - 0.05, 0.06, zf + 0.2], [cx, 0.05, zf + 1], [-2.6, 0.05, zf + 2.6], [-1.6, 0.05, SAND.z - SAND.rz - 0.7], [-1.2, 0.05, SAND.z - SAND.rz - 0.28]], 40);
  const ws = ctx.geo(12); ws.ribbon(sp, (v) => 0.26 + 0.3 * v, { color: P.stream, kind: 'water', word: W.water, double: false, up: [0, 0.8, 0.6], line: 'thin' });
  const spill = ctx.prop(ws, { material: waterMaterial('spill'), shadow: false }); spill.visible = false;

  // the ends of the two outer legs: there nothing of hers lies over them, the leaves in her hand are in the middle of the lower edge
  const tips = ([[7.35, 8.95, 0.42, 0.91], [-7.1, 7.5, -0.42, 0.91]] as const).map(([x, z, dx, dz], i) => {
    // along the stroke: a little of it lies flat, the rest is rolled up. Violet on top like the shadow, white underneath
    const q = ctx.geo(50 + i), r0 = 0.40; q.sheet(4, 18, (u, v) => { const k = Math.max(0, v - 0.2) / 0.8, a = k * 4.3, r = r0 * (1 - 0.46 * k); return [v < 0.2 ? (v / 0.2 - 1) * 0.55 : Math.sin(a) * r, 0.012 + (v < 0.2 ? 0 : r0 - Math.cos(a) * r), (u - 0.5) * (1.12 - 0.16 * v)]; }, { color: '#fffdf6', kind: 'paper', line: 'use', word: 63, double: true });
    const m = ctx.prop(q, { shadow: false, material: cornerMaterial() }); m.position.set(x, 0.075, z); m.rotation.y = Math.atan2(-dz, dx); m.visible = false; return m;
  }) as [Mesh, Mesh];
  const stones = new Stones(ctx);
  await ctx.breathe();

  await plants(ctx);
  ink.mesh(ctx);
  return { doors, light, rays, discs: [pairs[0][0], pairs[1][0]], clouds: [pairs[0][1], pairs[1][1]], stones, tips, basin, cup, bowl, flames, water, moonlet, spring, ring, spill };
}

/** 銀杏: level boughs, fans of gold. The moon stands behind its left hand. */
function ginkgo(n: Nature, at: V2, h: number, seed: number): void {
  n.stand(at, { seed }, (r) => {
    const id = n.g.newId(), crown = n.g.newId(), bark = P.barkDeep, R = h * 0.034;
    const T = limb(n, [[0, -0.1, 0], [-h * 0.02, h * 0.2, 0], [h * 0.012, h * 0.45, 0.1], [-h * 0.01, h * 0.72, 0], [h * 0.015, h * 0.96, 0]], R, R * 0.16, { sides: 9, flare: 0.7, id, color: bark, seg: 18, ink: 0.9 }), on = (t: number): V3 => T[Math.round(clamp(t, 0, 1) * (T.length - 1))];
    const G = CROWN.ginkgo;
    const arm = (t: number, s: number, len: number, up: number, z: number, big: number) => {
      const a = on(t), e: V3 = [a[0] + s * len, a[1] + up, a[2] + z], L2 = limb(n, [a, [a[0] + s * len * 0.35, a[1] + up * 0.55, a[2] + z * 0.3], [a[0] + s * len * 0.72, a[1] + up * 0.86, a[2] + z * 0.8], e], R * lerp(0.55, 0.25, t), R * 0.08, { sides: 6, id, color: bark, seg: 9, ink: 0.7 });
      for (const [k, q] of [[1, 1], [0.72, 0.85], [0.44, 0.6]] as const) { const p2 = L2[Math.round(k * (L2.length - 1))]; clump(n, r, [p2[0] + r.bell() * 0.3, p2[1] + big * 0.22, p2[2] + r.bell() * 0.5], big * 1.35 * q, big * 0.5 * q, big * 0.95 * q, { colors: G, shape: 'ginkgo', size: 0.27, count: Math.round(62 * q * big), id: crown, sway: 0.35, loose: 0.18, solid: '#c98f30' }); }
    };
    arm(0.42, -1, h * 0.34, h * 0.06, 0.6, 1.15); arm(0.52, 1, h * 0.3, h * 0.07, 0.2, 1.2); arm(0.6, -1, h * 0.42, h * 0.10, -0.3, 1.3); arm(0.7, 1, h * 0.28, h * 0.08, 0.5, 1.2); arm(0.76, -1, h * 0.3, h * 0.09, 0.4, 1.15); arm(0.86, 1, h * 0.18, h * 0.07, 0, 1);
    const q = on(1); clump(n, r, [q[0], q[1], q[2]], 1.7, 0.85, 1.3, { colors: G, shape: 'ginkgo', size: 0.27, count: 110, id: crown, sway: 0.35, solid: '#c98f30' });
  });
}

/** What it has let go of. */
function goldenFloor(n: Nature, at: V2, h: number, seed: number): void {
  n.stand(at, { seed }, (r) => {
    for (let i = 0; i < 230; i++) { const a = r() * TAU, e = Math.sqrt(r()) * h * 0.5, x = Math.cos(a) * e - 0.8, z = Math.sin(a) * e * 0.8 + 1.2; if (z + at[1] < BACK + 1.4) continue; n.leaf.add([x, 0.05 + r() * 0.02, z], 0.2 * r.range(0.8, 1.3), { shape: 'ginkgo', color: r.pick(CROWN.ginkgo), thin: 0.45, rot: r() * TAU, normal: [0, 1, 0.1], sway: 0, word: n.word }); }
  });
}

async function plants(ctx: SceneCtx): Promise<void> {
  // The two great trees draw no shadow of their own: it would lie across the writing on the sand. Smaller ones stand in for it.
  const big = new Nature(ctx, { seed: 4, ground });
  big.pine([AT.pine[0], AT.pine[2]], { h: 12.2, seed: 11, lean: 0.10, age: 0.8, boughs: 7 });
  await ctx.breathe();
  ginkgo(big, [18.6, -6.4], 12.4, 5);
  await ctx.breathe();
  goldenFloor(big, [18.6, -6.4], 12.4, 6);
  await ctx.breathe();
  big.done({ shadow: false });
  const lf = ctx.geo(70); lf.plate([[0.011, -0.15], [0.02, -0.03], [0.15, 0.04], [0.165, 0.10], [0.11, 0.155], [0.035, 0.165], [0, 0.10], [-0.035, 0.165], [-0.11, 0.155], [-0.165, 0.10], [-0.15, 0.04], [-0.02, -0.03], [-0.011, -0.15]], 0.004, { color: '#f2b52f', kind: 'matte', line: 'thin', id: 0 }).scale(1.25);
  ctx.instances(lf, Array.from({ length: 9 }, (_, i) => ({ at: [0, 0, 0] as const, bright: 0.86 + 0.03 * i })), { shadow: false, material: ctx.own(fallingMaterial(12.6, 5.6, -6.9, 6.6)) }).frustumCulled = false;
  await ctx.breathe();
  const n = new Nature(ctx, { seed: 9, ground });
  for (const [x, z, o] of [[-13.1, 9.9, { r: 1.25, seed: 3, moss: 0.8 }], [-11.2, 10.7, { r: 0.6, seed: 5 }], [13.3, 9.7, { r: 1.35, seed: 8, moss: 0.7 }], [11.5, 10.6, { r: 0.55, seed: 9 }], [-15.3, -4.6, { r: 0.95, seed: 12, moss: 0.9 }], [14.7, -4.4, { r: 0.8, seed: 14 }], [15.9, -3.9, { r: 0.42, seed: 15 }]] as const) { n.rock([x, z], o); await ctx.breathe(); }
  n.pampas([-12, 9.1], { h: 1.9, seed: 2, stems: 9 }); n.pampas([12.4, 8.8], { h: 1.7, seed: 7, stems: 8, yaw: Math.PI }); n.pampas([-16.6, 3.0], { h: 1.9, seed: 4 });
  await ctx.breathe();
  n.meadow([[-19, 12], [19, 12], [19, -5.4], [-19, -5.4]], 80, { h: 0.3, where: (x, z) => (rim(x, z) > 1.16 && Math.abs(x) > 3.4 ? 0.25 + 0.75 * smoothstep(9, 16, Math.abs(x)) : 0) });
  await ctx.breathe();
  n.ridge([-31, -5.2, -36], { w: 46, h: 9, seed: 3, trees: 36, color: '#7fa79a' }); n.ridge([33, -5.6, -38], { w: 48, h: 9.4, seed: 7, trees: 34, color: '#7a9fa8' });
  await ctx.breathe();
  n.done();
  await ctx.breathe();
}
