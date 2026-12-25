/**
 * a1d, the old quarry: yard with a brook, workshop, ledge, and what stands in it. Colour channels: Words. What moves later is handed back in `Things`.
 */
import type { Mesh } from 'three';
import type { NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import { Puppet, Rig } from '../core/puppet';
import { fire, stoneLantern } from '../kit/arch';
import { Geo, clamp, fbm2, mix, rng, type V2, type V3 } from '../kit/geo';
import { Water } from '../kit/nature';
import { Stage, type Land } from '../kit/stage';
import { Book, Ice } from './a1d.book';
import { green, stones } from './a1d.dress';
import { AT, BROOK, HOPS, SHOTS, STAIRS, WET, Y, stepZ } from './a1d.plan';

export interface Words { water: number; stone: number; gold: number; eye: number; dog: number; hill: number; book: number }
export interface Things {
  st: Stage; yard: Land; shop: Land; ledge: Land;
  hop: Mesh; /** ten stones: 0..1 */ more: (k: number) => void; step: Mesh; disc: Disc; book: Book; ice: Ice; torch: V3;
  /** What nobody walks through: the block in its first place, and in its second. */
  body: { block: NavPiece; ready: NavPiece };
  way: { hop: NavPiece; stairs: NavPiece; paw: NavPiece };
}
const LIGHT = '#eee3cb', STONE = '#cfc3a8', DEEP = '#a99a80';

/** A slab of freshly cut stone that is written on: pale in front, rough behind, a little lean. */
export function slab(g: Geo, at: V3, w: number, h: number, yaw: number, word: number, o: { d?: number; round?: boolean } = {}): void {
  const d = o.d ?? 0.34;
  g.group(() => {
    g.box(w, h, d, { bevel: 0.07, kind: 'stone', color: STONE, word, line: 'bold' }).cuts(5).noise(0.045, 1.9).tint((_x, y, z) => (z > d * 0.36 ? LIGHT : mix(DEEP, STONE, clamp(y / h, 0, 1))));
    for (let i = 0; i < 5; i++) g.ico(0.13 + 0.05 * (i % 3), 1, { kind: 'foliage', color: '#7c9456', word, line: 'thin' }).scale(1.5, 0.45, 1.1).move(((i * 0.618) % 1 - 0.5) * w * 0.95, h - 0.02, -0.04 + 0.05 * (i % 2));
  }).rotX(-0.045).rotY(yaw).move(at[0], at[1] - 0.08, at[2]);
}

const DISC = new Rig([['disc', null, [0, 0, 0]], ['iris', 'disc', [0, 0, 0.12]], ['up', 'disc', [0, 0.95, 0.1]], ['down', 'disc', [0, -0.95, 0.1]], ['brow', 'disc', [0, 0.86, 0.12]], ['rice', 'disc', [0, 0, 0.1]], ['ridge', 'disc', [0, 0, 0.1]]] as const);
/** The stone sun on its slab. It is a sun, an eye, or a field seen from above. */
export class Disc {
  readonly body: Puppet<'disc' | 'iris' | 'up' | 'down' | 'brow' | 'rice' | 'ridge'>;
  eye = -0; field = -0; gold = -0; private e = -0; private f = -0; look = { x: -0, y: -0 }; brow = -0; private t = -0; jump = -0;
  static readonly R = 0.95;
  private readonly spot = { x: 0.5, y: 0.5, z: 0.5 };
  constructor(ctx: SceneCtx, readonly at: V3, w: Words) {
    this.spot.x = at[0]; this.spot.y = at[1]; this.spot.z = at[2]; const g = new Geo(44), id = DISC.id, R = Disc.R;
    g.cyl(R, R, 0.22, { sides: 40, bevel: 0.05, joint: id.disc, kind: 'stone', color: '#e8c98a', word: w.gold, line: 'bold' }).rotX(Math.PI / 2).move(0, 0, -0.10);
for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, l = i & 1 ? 0.20 : 0.36, w2 = i & 1 ? 0.10 : 0.15; g.plate([[-w2, 0], [w2, 0], [0, l]], 0.12, { joint: id.disc, kind: 'stone', color: '#dcae5e', word: w.gold, line: 'normal' }).move(0, R - 0.02, 0).rotZ(a).move(0, 0, -0.06); }
    // the eye: white, iris, two lids that are halves of the disc
    g.cyl(R * 0.80, R * 0.80, 0.03, { sides: 36, joint: id.disc, kind: 'letter', color: '#fbf5e6', word: w.gold, line: 'normal' }).rotX(Math.PI / 2).move(0, 0, 0.10);
    g.cyl(0.36, 0.36, 0.04, { sides: 24, joint: id.iris, kind: 'letter', color: '#a8652c', word: w.gold, line: 'normal' }).rotX(Math.PI / 2).move(0, 0, 0.14); g.cyl(0.19, 0.19, 0.04, { sides: 20, joint: id.iris, kind: 'letter', color: '#17131a', word: w.gold, id: 0 }).rotX(Math.PI / 2).move(0, 0, 0.165); g.cyl(0.06, 0.06, 0.04, { sides: 10, joint: id.iris, kind: 'letter', color: '#fffaf0', word: w.gold, id: 0 }).rotX(Math.PI / 2).move(0.08, 0.09, 0.185);
    for (const s of [1, -1] as const) { const half: V2[] = [[-R * 0.86, 0]]; for (let i = 0; i <= 18; i++) { const a = Math.PI - (i / 18) * Math.PI; half.push([Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86]); } g.plate(half.map(([x, y]) => [x, y] as const), 0.07, { joint: s > 0 ? id.up : id.down, kind: 'stone', color: '#e8c98a', word: w.gold, line: 'normal' }).rotZ(s > 0 ? 0 : Math.PI).move(0, 0, 0.19); }
    g.box(0.95, 0.10, 0.12, { bevel: 0.03, joint: id.brow, kind: 'stone', color: '#b98a45', word: w.gold, line: 'normal' }).cuts(4, 'x').move(0, 1.02, 0.10);
    // the field: ridges, and four paddies of rice that grow towards us
    for (const v of [0, 1]) g.box(R * 1.56, 0.10, 0.12, { bevel: 0.03, joint: id.ridge, kind: 'ground', color: '#8d6238', word: w.gold, line: 'normal' }).move(0, -0.05, 0.24).rotZ(v * Math.PI / 2);
    const r = rng(3); for (let i = 0; i < 190; i++) { const a = r.range(0, 6.2832), q = Math.sqrt(r()) * R * 0.76, x = Math.cos(a) * q, y = Math.sin(a) * q; if (Math.abs(x) < 0.09 || Math.abs(y) < 0.09) continue; const h = r.range(0.16, 0.30); g.tri([x - 0.03, y, 0.18], [x + 0.03, y, 0.18], [x + r.range(-0.08, 0.08), y - r.range(0.02, 0.10), 0.18 + h], { double: true, joint: id.rice, kind: 'straw', color: r.pick(['#e2b445', '#d9a23a', '#edc65c']), word: w.gold, id: 0 }); }
    this.body = new Puppet(DISC, g.bake()); ctx.scene.add(this.body.mesh); ctx.castLive.add(this.body.shadow); ctx.own({ dispose: () => this.body.dispose() }); this.update(0);
  }
  snap(): void { this.e = this.eye; this.f = this.field; }
  update(dt: number): void {
    this.t += dt; const k = 1 - Math.exp(-dt * 7), j = this.body.j; this.e += (this.eye - this.e) * k; this.f += (this.field - this.f) * (1 - Math.exp(-dt * 3.2)); this.jump *= Math.exp(-dt * 5); const e = this.e * (this.t % 4.3 < 0.13 ? 0.1 : 1), f = this.f;
    j.up.y = 0.62 * e; j.down.y = -0.62 * e; j.up.sy = 1 - 0.68 * e; j.down.sy = 1 - 0.68 * e; j.iris.x += (this.look.x * 0.36 - j.iris.x) * k; j.iris.y += (this.look.y * 0.26 - j.iris.y) * k; j.brow.sx = j.brow.sy = j.brow.sz = Math.max(0.0001, this.e); j.iris.z = this.e > 0.02 ? 0 : -0.3; j.brow.z = this.e > 0.02 ? 0 : -0.3; j.brow.rz = 0.16 * this.brow; j.brow.y = 0.10 * this.brow * this.e;
    j.rice.sz = Math.max(0.01, f); j.rice.sx = j.rice.sy = f > 0.02 ? 1 : 0.0001; j.rice.z = f > 0.02 ? 0 : -0.3; j.ridge.sx = j.ridge.sy = Math.max(0.0001, Math.min(1, f * 2)); j.ridge.sz = 1; j.ridge.z = f > 0.02 ? 0 : -0.3; j.disc.rz = 0.03 * Math.sin(this.t * 9) * this.jump; j.disc.y = 0.06 * this.jump;
    this.body.place(this.spot, 0.09, 1);
  }
}

export async function buildLand(ctx: SceneCtx, w: Words): Promise<Things> {
  const st = new Stage(ctx, { shot: SHOTS.main, pal: 'terraces' }), nav = ctx.nav, edge = (s: 1 | -1): V2[] => BROOK.map((p) => [p[0] + (s * WET) / 2, p[1]] as const);
  const l = edge(-1), r = edge(1), swell = (x: number, z: number): number => fbm2(x * 0.16, z * 0.16, 2, 5) * 0.14, stone = { word: w.stone, color: '#f0e6cc', color2: '#d3c39c' } as const;
  // the yard, on both sides of the brook
  const west = st.land([...l.filter((q) => q[1] > -1.6), [-17, 8.4], [-17, -1.45], [-8.75, -1.45]], { y: Y.yard, side: 'bank', bump: swell, ...stone }), yard = st.land([...r.filter((q) => q[1] > -1.1), [19, 8.4], [19, -3.75], [2.65, -3.75, '!'], [2.65, -1.25, '!'], [-6.8, -1.25]], { y: Y.yard, side: 'bank', bump: (x, z) => swell(x, z) * (x > 5 ? 1 : 0.6), ...stone }); void west;
  // three cuts, each a step higher
  const shop = st.land([[-6.3, -1.2, '!'], [2.7, -1.2, '!'], [3.0, -11.6, '!'], [-6.0, -11.6, '!']], { y: Y.shop, side: 'wall', drop: 2.4, word: w.stone, color: '#e6d6b0', color2: '#c9b184' });
  st.land([[-18, -1.4, '!'], [-8.7, -1.4, '!'], [-8.5, -4.2, '!'], [-6.3, -4.2, '!'], [-6.2, -12, '!'], [-18, -12, '!']], { y: 4.3, side: 'rock', drop: 5.4, walk: false, word: w.stone, color: '#e2cfa0', color2: '#c2b078', sideColor: '#d2b88c' });
  const ledge = st.land([[2.6, -3.7, '!'], [18.4, -3.7, '!'], [18.8, -12.2, '!'], [-3.6, -12.6, '!'], [-3.6, -9.5, '!'], [2.6, -9.3, '!']], { y: Y.ledge, side: 'rock', drop: 4.6, word: w.dog, color: '#e8d6b0', color2: '#cbaf7c', sideColor: '#d6bb8e' });
  st.steps(AT.steps, shop, ledge, { width: 2.0, word: w.stone });
  // what is written on
  const b = st.geo('built');
  slab(b, [AT.one[0], 0, AT.one[2]], 1.5, 1.75, 0.10, w.water); slab(b, [AT.two[0], 0, AT.two[2]], 1.5, 1.75, 0.0, w.stone); slab(b, [AT.sun[0], Y.shop, AT.sun[2]], 1.7, 1.8, 0.09, w.gold); slab(b, [AT.big[0], Y.ledge, AT.big[2]], 1.9, 2.0, 0.14, w.dog); slab(b, [AT.pine[0], 0, AT.pine[2]], 1.3, 1.5, 0.12, w.book); slab(b, [AT.ice[0], Y.shop, AT.ice[2]], 1.05, 1.2, 0.06, w.water, { d: 0.28 });
  // two steps that are there
  for (let i = 0; i < 2; i++) b.box(STAIRS.w, STAIRS.rise * (i + 1), STAIRS.tread, { bevel: 0.05, kind: 'stone', color: LIGHT, word: w.stone, line: 'normal' }).cuts(4, 'x').noise(0.02, 1.7).move(STAIRS.x, 0, stepZ(i));
  // the first stepping stone
  const hopStone = (g: Geo): void => { g.cyl(0.52, 0.44, 0.55, { sides: 11, bevel: 0.09, kind: 'stone', color: STONE, word: w.water, line: 'normal' }).noise(0.05, 2.2).move(0, -0.49, 0); };
  b.group(() => hopStone(b)).move(HOPS.a[0], HOPS.y, HOPS.a[1]);
  // workshop: a roof on posts, open in front, and a rack that is too long for what hangs there: nothing
  const [sx, sy, sz] = AT.shed, W = w.gold;
  b.group(() => {
    for (const x of [-2.3, 2.3]) for (const z of [-1.1, 1.1]) b.beam([x, 0, z], [x, z > 0 ? 2.75 : 2.3, z], 0.20, 0.20, { color: '#7a5236', kind: 'wood', word: W });
    b.box(5.0, 2.2, 0.12, { color: '#c39a62', kind: 'wood', word: W }).move(0, 0, -1.12); b.box(5.6, 0.16, 3.4, { bevel: 0.04, color: '#d9b56a', kind: 'straw', word: W }).cuts(6, 'x').rotX(0.20).move(0, 2.62, 0);
    for (const x of [-2.2, 2.2]) b.beam([x, 2.05, 1.12], [x, 2.05, 1.55], 0.08, 0.08, { color: '#5a3a2c', kind: 'wood', word: W });
    for (const y of [0.95, 1.35]) b.box(4.2, 0.17, 0.02, { color: '#ecd9ac', kind: 'wood', word: W, id: 0 }).move(0, y, -1.045); // two pale stripes on the wall: something very long hung here
  }).move(sx, sy, sz);
  b.box(1.7, 0.42, 0.6, { bevel: 0.06, kind: 'stone', color: STONE, word: w.gold }).cuts(3, 'x').noise(0.02, 2).move(AT.koishi[1][0], Y.shop, AT.koishi[1][2] - 0.1); // bench
  b.cyl(0.42, 0.36, 0.34, { sides: 10, bevel: 0.05, kind: 'stone', color: STONE, word: w.water }).noise(0.03, 2).move(AT.koishi[0][0], 0, AT.koishi[0][2]); // his seat at the brook
  st.put(fire, { lit: false, word: w.dog, size: 1.05 }, [AT.torch[0], AT.torch[1], AT.torch[2]]);
  st.put(stoneLantern, { word: w.dog, kind: 'kasuga', height: 1.5 }, [AT.lamp[0], AT.lamp[1], AT.lamp[2]], 0.1, { light: false });
  stones(b, st, w); const ice = new Ice(ctx, st, [AT.ice[0] + 1.05, Y.shop, AT.ice[2] + 0.55], w.water); await ctx.breathe();
  await st.finish(); await ctx.breathe();

  // ── what moves
  const hg = new Geo(8); hopStone(hg); const hop = ctx.prop(hg); hop.position.set(HOPS.b[0], HOPS.y - 0.9, HOPS.b[1]);
  // eight more, all the way down: only when the sign says ten
  const eight: V3[] = [[-7.5, 0, -1.9], [-7.75, 0, -0.75], [-7.45, 0, 0.45], [-7.1, 0, 3.5], [-7.7, 0, 4.7], [-7.75, 0, 5.8], [-7.4, 0, 6.9], [-7.6, 0, 7.9]], eg = new Geo(8); hopStone(eg); const many = ctx.instances(eg, eight.map((p, i) => ({ at: p, yaw: i * 1.7, scale: 0.8 + 0.1 * (i % 3) })), { live: true, shadow: false }); many.visible = false; many.frustumCulled = false;
  const more = (k: number): void => { many.visible = k > 0.001; const a = many.instanceMatrix.array; for (let i = 0; i < eight.length; i++) { const u = clamp(k * 2.2 - i * 0.15, 0, 1); a[i * 16 + 13] = HOPS.y - 0.95 * (1 - u) + 0.12 * Math.sin(u * 3.1416); } }; more(0);
  const sg = new Geo(9); sg.box(STAIRS.w, STAIRS.rise * 3, STAIRS.tread, { bevel: 0.05, kind: 'stone', color: LIGHT, word: w.stone, line: 'normal' }).cuts(4, 'x').noise(0.02, 1.7); const step = ctx.prop(sg); step.position.set(STAIRS.x, 0, stepZ(2) - 0.68);
  const disc = new Disc(ctx, [AT.sun[0], Y.shop + 1.75 + Disc.R - 0.06, AT.sun[2]], w);
  const book = new Book(ctx, [AT.tree[0] - 0.55, 2.55, AT.tree[2] + 1.0], w.book);
  await ctx.breathe();
  await green(ctx, st, w);
  const water = new Water(ctx, { word: w.water }); water.river(BROOK.map((p) => [p[0], Y.water, p[1]] as const), WET + 0.5); water.falls([-7.35, 3.6, -3.9], 1.0, 4.0, { seed: 3, bend: 0.1 }); water.done(); await ctx.breathe();

  // ── floors that come and go
  const way = {
    hop: nav.path([[HOPS.west[0], 0.03, HOPS.west[1]], [HOPS.a[0], HOPS.y, HOPS.a[1]], [HOPS.b[0], HOPS.y, HOPS.b[1]], [HOPS.east[0], 0.03, HOPS.east[1]]], 0.9),
    stairs: nav.path([[STAIRS.x, 0, STAIRS.z + 0.4], [STAIRS.x, STAIRS.rise, stepZ(0)], [STAIRS.x, STAIRS.rise * 2, stepZ(1)], [STAIRS.x, STAIRS.rise * 3, stepZ(2)], [STAIRS.x, Y.shop, -1.75]], 1.9),
    paw: nav.path([[AT.paw[0], Y.ledge, -9.9], [AT.paw[0], Y.ledge + 0.36, -11.4], [AT.paw[0], Y.ledge + 0.04, -13.2], [...AT.paw], [AT.exit[0], AT.exit[1], AT.exit[2]]], 1.7),
  };
  way.hop.on = way.stairs.on = way.paw.on = false;
  for (const [x, z, q] of [[AT.one[0], AT.one[2], 0.7], [AT.two[0], AT.two[2], 0.7], [AT.sun[0], AT.sun[2], 0.8], [AT.big[0], AT.big[2], 0.95], [AT.pine[0], AT.pine[2], 0.6], [AT.ice[0], AT.ice[2], 0.5], [AT.tree[0], AT.tree[2], 0.5], [AT.koishi[0][0], AT.koishi[0][2], 0.45], [AT.koishi[1][0], AT.koishi[1][2], 0.8]] as const) nav.block({ x, z, r: q });
  nav.block([[sx - 2.6, sz - 1.4], [sx + 2.6, sz - 1.4], [sx + 2.6, sz + 0.5], [sx - 2.6, sz + 0.5]]);
  const body = { block: nav.block({ x: AT.block[0], z: AT.block[2], r: 2.1 }), ready: nav.block({ x: AT.ready[0], z: AT.ready[2], r: 1.5 }, { on: false }) };
  return { body, st, yard, shop, ledge, hop, more, step, disc, book, ice, torch: [AT.torch[0], AT.torch[1], AT.torch[2]], way };
}
