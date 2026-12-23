/** The ground of the garden: banks, rocks, ledge, mesa, and the pond with its water, its ice and what the ice writes. */
import { Vector4, type Mesh } from 'three';
import { ink } from '../ink/app';
import { INK_READ, INK_TILE } from '../ink';
import type { SceneCtx } from '../core/scene';
import { clamp, fbm2, inPoly, lerp, noise2, rng, smoothstep, type Col, type Part, type V2, type V3 } from '../kit/geo';
import type { Nature } from '../kit/nature';
import { AT, LEDGE, MESA, POND, ROCKS, TOP, WALL, WATER, WAYS, field, land, near, shore, wear } from './a4s1.data';
import { Beds, SGeo, type SeaMats, type SStrokes, type Zone } from './a4s1.season';

const P = (x: number, y: number, z: number): V3 => [x, y, z];

interface WallOpts { h: (t: number, x: number) => number; foot: (x: number, z: number) => number; color: string; zone: Zone | 'place'; seed: number; rows?: number; step?: number; batter?: number; rib?: number; deep?: (x: number, y: number) => number; strokes?: number; sea: SStrokes }
/** A wall of rock along a line in plan (left to right, facing the viewer): ribs folded like paper, two ledges, a torn brow. Returns its upper edge. */
function rocks(g: SGeo, line: readonly V2[], o: WallOpts): V3[] {
  const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const len = L[L.length - 1], cols = Math.max(8, Math.round(len / (o.step ?? 0.34))), rows = o.rows ?? 8, s = o.seed * 7.7, rib = o.rib ?? 0.5;
  const at = (a: number) => { let i = 1; while (i < L.length - 1 && L[i] < a) i++; const t = clamp((a - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), p = line[i - 1], q = line[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return { x: lerp(p[0], q[0], t), z: lerp(p[1], q[1], t), nx: -dz / l, nz: dx / l }; };
  const brow: V3[] = [];
  const pt = (u: number, v: number): V3 => {
    const a = u * len, q = at(a), h = o.h(u, q.x) + 0.16 * noise2(a * 0.7 + s, 1) + 0.10 * noise2(a * 2.1 + s, 4), y0 = o.foot(q.x, q.z) - 0.5;
    const f = Math.abs((((a * 0.46 + 0.55 * noise2(v * 1.6 + s, a * 0.23)) % 1) + 1) % 1 - 0.5) * 2, l1 = 0.40 + 0.13 * noise2(a * 0.4 + s, 9), l2 = 0.74 + 0.10 * noise2(a * 0.55 + s, 12);
    const y = lerp(y0, h, v); let d = (f - 0.35) * rib + 0.30 * noise2(a * 0.9 + s, v * 2.6) + (1 - v) * (h - y0) * (o.batter ?? 0.13);
    d -= 0.20 * smoothstep(l1 - 0.03, l1 + 0.03, v) + 0.17 * smoothstep(l2 - 0.03, l2 + 0.03, v) + Math.pow(v, 9) * 0.22;
    if (o.deep) d -= o.deep(q.x, y);
    return P(q.x + q.nx * d, y, q.z + q.nz * d);
  };
  for (let i = 0; i <= cols; i++) brow.push(pt(i / cols, 1));
  const dark = (x: number, y: number) => (o.deep ? clamp(o.deep(x, y) / 1.3, 0, 1) : 0);
  const part = g.sheet(cols, rows, pt, { kind: 'rock', color: o.color }).smooth(32).tint((x, y, z) => { const n = noise2(x * 0.5 + s, y * 0.9 + z), k = dark(x, y); const c = n > 0.18 ? '#a59d8a' : n < -0.25 ? '#87847c' : o.color; return k > 0.5 ? '#1f1c20' : c; }).shade(0.42, 1);
  g.sea(part, { zone: o.zone });
  // hemp-fibre strokes: long wet ones in the folds, short dry ones on the faces
  const r = rng(o.seed * 31 + 5), m = Math.round(len * (o.strokes ?? 2.2));
  for (let i = 0; i < m; i++) { const u = r(), v0 = r.range(0.45, 0.98), l = r.range(0.14, 0.42), p = [0, 0.33, 0.66, 1].map((k): V3 => { const a = pt(clamp(u + 0.004 * Math.sin(k * 5 + i), 0, 1), Math.max(0.03, v0 - l * k)), n = at(u * len); return P(a[0] + n.nx * 0.05, a[1], a[2] + n.nz * 0.05 + 0.02); }); if (dark(p[1][0], p[1][1]) > 0.2) continue; o.sea.line(p, r.range(0.025, 0.07), { dark: r.range(0.35, 0.75), dry: 0.6, taper0: 0.12, taper1: 0.75, color: '#2b2a33', tint: 0.35 }); }
  return brow;
}

export interface Land { water: Mesh; ice: IceText }

export async function buildLand(ctx: SceneCtx, beds: Beds, mats: SeaMats, g: SGeo, s: SStrokes, n: Nature): Promise<Land> {
  // ---- the lower garden
  const toWall = field((x, z) => near(WALL, x, z), 0.5), toRocks = field((x, z) => near(ROCKS, x, z), 0.5);
  for (let z = -6; z < 16; z += 0.35) { for (let x = -20; x < 20; x += 0.35) wear(x, z); await ctx.breathe(); } // the slow part, a row at a time
  const lo = new SGeo(11), t = lo.terrain(40, 21, 96, 52, (x, z) => land(x, z + 5), { kind: 'ground', line: 'thin', tint: (x, z) => [wear(x, z + 5), 0.8, 0.75] as Col }).move(0, 0, 5);
  await ctx.breathe();
  for (let v = t.v0; v < t.v1; v++) { const x = lo.pos[v * 3], z = lo.pos[v * 3 + 2]; lo.col[v * 4 + 3] = 255 * clamp(0.45 + 0.55 * smoothstep(0.1, 1.5, toWall(x, z)) * smoothstep(0.1, 1.2, toRocks(x, z)), 0, 1); }
  lo.sea(t, { zone: 'place' });
  const on = lo.terrain(48, 26, 110, 5, (x, z) => land(x, Math.min(15.5, z + 28.2)) - 0.02 * Math.max(0, z), { kind: 'ground', line: 'thin', id: lo.aux[t.v0 * 4 + 3], tint: (x) => [wear(x, 15.4), 0.8, 0.75] as Col }).move(0, 0, 28.2); lo.sea(on, { zone: 'place' }); await ctx.breathe();
  beds.solid(lo, { shadow: false });
  await ctx.breathe();

  // ---- rocks. The wall under the ledge, the mesa, the rocks in the west with the bear's cave
  const wall = rocks(g, WALL, { h: () => LEDGE + 0.04, foot: (x, z) => (shore(x, z + 0.6) < 0.2 ? -0.9 : land(x, z + 0.4)), color: '#968f82', zone: 'place', seed: 3, rows: 8, sea: s });
  await ctx.breathe();
  const top = rocks(g, MESA, { h: (_t, x) => TOP + 0.05 + 0.12 * smoothstep(-2, -5, x), foot: () => LEDGE, color: '#8f897e', zone: 'N', seed: 5, rows: 9, rib: 0.62, batter: 0.16, step: 0.36, strokes: 3, sea: s });
  await ctx.breathe();
  const west = [...ROCKS].reverse(), cave = (x: number, y: number) => { const a = (x - AT.cave[0]) / 0.98, b = Math.max(0, y) / 1.62; return 2.0 * (1 - smoothstep(0.72, 1.06, a * a + b * b)); };
  const wtop = rocks(g, west, { h: (_t, x) => lerp(3.1, 4.6, smoothstep(-9.4, -14.5, x)) + 0.35 * noise2(x * 0.6, 7), foot: (x, z) => land(x, z + 0.4), color: '#8b867c', zone: 'W', seed: 8, rows: 11, rib: 0.72, batter: 0.15, step: 0.3, deep: cave, strokes: 2.6, sea: s });
  await ctx.breathe();

  // ---- what lies on top: ledge, terrace, back of the western rocks
  const up = new SGeo(12), ledgeOut: V2[] = [...wall.map((p) => [p[0], p[2] - 0.02] as V2), [27, -14], [-9, -14]];
  const way = [[-8.2, -6.4], [-5.8, -6.6], [-2, -6.7], [1.2, -7.0], [5.2, -7.3]] as V2[];
  const edge = wall.map((p) => [p[0], p[2]] as V2); // once, not for every cell
  const lt = up.terrain(38, 14, 84, 32, (x, z) => { const X = x + 9, Z = z - 7; return LEDGE + 0.07 * fbm2(X * 0.4, Z * 0.4, 2, 9) - 0.03 - 0.25 * smoothstep(0.9, 0.5, Math.abs(X + 4.5 + (Z + 5) * 0.16)); }, {
    kind: 'ground', line: 'thin', keep: (x, z) => inPoly(ledgeOut, x + 9, z - 7) && near(edge, x + 9, z - 7) > 0.12, tint: (x, z) => [Math.max(smoothstep(0.75, 0.3, near(way, x + 9, z - 7)), 0), 0.8, 0.75] as Col,
  }).move(9, 0, -7);
  await ctx.breathe();
  for (let v = lt.v0; v < lt.v1; v++) up.col[v * 4 + 3] = 255 * (0.5 + 0.5 * smoothstep(0.1, 1.0, near(MESA, up.pos[v * 3], up.pos[v * 3 + 2])));
  up.sea(lt, { zone: 'N' });
  // the brow of the ledge: a rim of turf that hangs over the rock
  const rim = up.ribbon(wall.map((p) => P(p[0], LEDGE + 0.05, p[2] - 0.32)), 0.9, { kind: 'ground', line: 'thin', color: [0.05, 0.8, 0.75], double: false }); up.sea(rim, { zone: 'N' });
  const mt = up.poly([...top.map((p) => P(p[0], TOP + 0.03, p[2])), P(6.6, TOP + 0.03, -15), P(-4, TOP + 0.03, -15)], { kind: 'ground', line: 'thin', color: [0.25, 0.8, 0.75] }); up.sea(mt, { zone: 'N' });
  const wt = up.poly([...wtop.map((p) => P(p[0], p[1] - 0.03, p[2])), P(-9, 3.0, -16), P(-26, 4.4, -16)], { kind: 'ground', line: 'thin', color: [0.1, 0.8, 0.75] }); up.sea(wt, { zone: 'W' });
  beds.solid(up);
  await ctx.breathe();

  // ---- loose stones
  const r = rng(77), stone = (x: number, z: number, R: number, form: 'boulder' | 'crag', y = land(x, z)): Part => {
    // one lump, cut flat a few times: 320 triangles, and light finds planes on it
    const e = r() * 40, cuts = Array.from({ length: 7 }, (_, i): V3 & { d?: number } => { const a = i * 2.4 + e, h = r.range(-0.15, 0.95), c = Math.sqrt(1 - Math.min(1, h * h)); return P(Math.cos(a) * c, h, Math.sin(a) * c); }), deep = cuts.map(() => r.range(0.62, 0.92)), tall = form === 'crag' ? r.range(1.15, 1.45) : r.range(0.62, 0.80);
    const p = g.ico(1, 2, { kind: 'rock', color: form === 'crag' ? '#9a9386' : r.pick(['#a8a192', '#96918a', '#b3ab9a']) }).warp((q) => { const l = 1 + 0.16 * noise2(q[0] * 1.3 + e, q[2] * 1.3 + q[1]); q[0] *= l; q[1] *= l; q[2] *= l; cuts.forEach((c, i) => { const d = q[0] * c[0] + q[1] * c[1] + q[2] * c[2] - deep[i]; if (d > 0) { q[0] -= c[0] * d; q[1] -= c[1] * d; q[2] -= c[2] * d; } }); }).smooth(34).scale(R * r.range(1.05, 1.25), R * tall, R).rotY(r.range(-0.6, 0.6)).move(x, y + R * tall * 0.42, z).shade(0.55, 1);
    g.sea(p, {}); return p;
  };
  for (const [x, z, R, f] of [[-7.8, -3.6, 0.62, 'crag'], [-8.75, 1.3, 0.34, 'boulder'], [-8.9, 4.0, 0.42, 'boulder'], [-9.9, 7.0, 0.45, 'boulder'], [-10.9, 9.2, 0.75, 'crag'], [-11.7, 10.0, 0.4, 'boulder'], [-6.2, 6.0, 0.42, 'boulder'], [-7.0, 8.4, 0.66, 'crag'], [-4.9, 5.35, 0.28, 'boulder'], [-2.9, 5.55, 0.32, 'boulder'], [2.3, 5.35, 0.36, 'boulder'], [3.2, 4.75, 0.3, 'boulder'], [4.9, 2.6, 0.36, 'boulder'], [5.35, -0.9, 0.42, 'boulder'], [6.6, -3.75, 0.42, 'boulder'], [-0.4, -5.0, 0.55, 'crag'], [-3.35, -0.35, 0.34, 'boulder'], [-0.95, 0.75, 0.36, 'boulder'], [-1.6, 1.45, 0.26, 'boulder'], [13.9, 8.3, 0.7, 'crag'], [13.2, 9.1, 0.35, 'boulder'], [11.5, -3.6, 0.5, 'crag'], [-13.6, 2.9, 0.5, 'boulder'], [-13.7, 6.6, 0.36, 'boulder'], [-11.6, -2.9, 0.62, 'crag'], [-12.3, -2.5, 0.34, 'boulder']] as const) stone(x, z, R, f);
  for (const [x, z, R] of [[-2.0, -5.7, 0.35], [6.9, -5.6, 0.5], [7.7, -6.1, 0.3], [-6.8, -7.3, 0.55], [11.2, -5.2, 0.6]] as const) stone(x, z, R, 'boulder', LEDGE - 0.05);
  for (const [x, z, R] of [[-4.0, -10.0, 0.4], [6.6, -10.2, 0.5], [6.0, -9.5, 0.28]] as const) stone(x, z, R, 'boulder', TOP - 0.05);
  await ctx.breathe();
  // stepping stones on the way, flat and pale; two across the little stream on the ledge
  let k = 0; for (const l of WAYS) for (let i = 2; i < l.length; i += l.length > 30 ? 2 : 3) { const [x, z] = l[i]; if (z > 10.6 || shore(x, z) < 0.5) continue; k++; const p = g.group(() => { g.sphere(1, { seg: 9, kind: 'stone', color: '#cfc7b4', line: 'thin' }).warp((q) => { const e = 1 + 0.18 * noise2(q[0] * 1.6 + k * 3, q[2] * 1.6); q[0] *= e; q[2] *= e; if (q[1] > 0.4) q[1] = 0.4; }).smooth(30).scale(0.34 + r() * 0.10, 0.13, 0.25 + r() * 0.06).rotY(r() * 3); }).move(x + r.bell() * 0.12, land(x, z) + 0.0, z + r.bell() * 0.1); g.sea(p, {}); }
  for (const [x, z] of [[-4.75, -6.5], [-4.2, -6.75]] as const) { const p = g.ico(1, 2, { kind: 'stone', color: '#cfc7b4' }).warp((q) => { if (q[1] > 0.4) q[1] = 0.4; }).smooth(30).scale(0.26, 0.2, 0.22).move(x, LEDGE - 0.1, z); g.sea(p, {}); }
  // a ring of stones round the bed, soil inside
  const [bx, , bz] = AT.bed, by = land(bx, bz);
  g.sea(g.lathe([[0, 0.05], [1.0, 0.04], [1.34, -0.03]], { sides: 22, kind: 'matte', color: '#e5dcc8', line: 'thin' }).scale(1.12, 1, 1).move(bx, by + 0.02, bz), { c: ['#7d5a43', '#c3996a', '#9c7350', '#e9f0f8'] });
  for (let i = 0; i < 17; i++) { const a = (i / 17) * Math.PI * 2 + 0.1, p = g.ico(r.range(0.17, 0.24), 1, { kind: 'stone', color: r.pick(['#b8b0a0', '#a7a091', '#c6bfae']) }).noise(0.05, 3, i).smooth(40).scale(1.15, 0.8, 1).rotY(a).move(bx + Math.cos(a) * 1.58, land(bx + Math.cos(a) * 1.58, bz + Math.sin(a) * 1.4) + 0.05, bz + Math.sin(a) * 1.4); g.sea(p, {}); }
  await ctx.breathe();

  // ---- the pond
  const w = new SGeo(14), sheet = w.terrain(17.5, 21, 50, 60, () => WATER, { kind: 'water', id: w.newId(), keep: (x, z) => shore(x - 2.2, z + 4.6) < 0.7, tint: (x, z) => { const d = -shore(x - 2.2, z + 4.6), i = Math.hypot((x - 2.2 - AT.islet[0]) / 1.55, (z + 4.6 - AT.islet[2]) / 1.15) - 1; return [clamp(Math.min(d, i * 1.3) / 3.2, 0, 1), 0, 0] as Col; } }).move(-2.2, 0, 4.6);
  w.sea(sheet, { zone: 'S' });
  const ice = new IceText(ctx), m = mats.special(ctx, { fh: ICE_HEAD, s: POND_SURFACE, f: POND_OUT, u: { ...ink.atlas.uniforms, uIceS: ice.slots, uIceT: ice.line } });
  const water = ctx.add(w.bake(), { material: m.material, shadow: false });
  void POND;
  return { water, ice };
}

/** What the pond writes while it changes: nine cells in a row, each a sign or a gap. */
export class IceText {
  readonly slots = { value: new Float32Array(9).fill(-1) };
  /** x, z of the first cell, how much has been written (0..9), how much of it is still there. */
  readonly line = { value: new Vector4(-8.3, 3.42, 0, 0) };
  private run = 0;
  constructor(private readonly ctx: SceneCtx) {}
  /** 水が 氷に なる。 A new line replaces the old one. `hold` seconds later it fades. */
  async write(text: string, o: { seconds?: number; hold?: number } = {}): Promise<void> {
    const me = ++this.run, l = this.line.value, s = this.slots.value; s.fill(-1);
    [...text].slice(0, 9).forEach((c, i) => { if (c.trim()) s[i] = ink.atlas.slot(c); });
    l.z = 0; l.w = 1;
    await this.ctx.tween(o.seconds ?? 2.6, (k) => { if (me === this.run) l.z = k * 9.2; }, (x) => x);
    if (o.hold === undefined || me !== this.run) return;
    await this.ctx.wait(o.hold); if (me !== this.run) return;
    await this.ctx.tween(1.6, (k) => { if (me === this.run) l.w = 1 - k; });
  }
  clear(): void { this.run++; this.line.value.w = 0; }
}

const ICE_HEAD = INK_TILE + INK_READ + /* glsl */ `
uniform float uIceS[9]; uniform vec4 uIceT;
const float ICE_W = .92, ICE_D = 2.35;                 // one cell, in metres: drawn out in depth, because she looks along the ice, not down on it
float iceInk(vec3 W, vec2 wob) {
  vec2 p = vec2((W.x - uIceT.x + wob.x * .10) / ICE_W, (W.z - uIceT.y + wob.y * .22) / ICE_D + .5); int i = int(floor(p.x));
  if (uIceT.w < .01 || i < 0 || i > 8 || p.y < 0. || p.y > 1.) return 0.;
  float s = uIceS[i]; if (s < -.5) return 0.;
  vec2 b = vec2(fract(p.x) * 1.04 - .02, p.y), dx = dFdx(p), dy = dFdy(p); vec4 g = textureGrad(tInk, inkUv(b, s), dx * uInkGrid.y * vec2(1., -1.), dy * uInkGrid.y * vec2(1., -1.));
  Ink k = readInk(g, max(length(dx), length(dy)) * .8, clamp(uIceT.z - float(i), 0., 1.), .5, 0.); return k.cover * uIceT.w;
}
// the pond before it has a season: bare paper and a few long lines from one breath each
float longLines(vec3 W, float n) {
  float a = 0., px = fwidth(W.z) * .75;
  for (int i = 0; i < 7; i++) { float f = float(i), z0 = -3.55 + f * 1.62 + .30 * sin(f * 2.3), x0 = -8.2 + 7.4 * fract(f * .618 + .13), len = 2.2 + 3.4 * fract(f * .37 + .21), t = (W.x - x0) / len; if (t < 0. || t > 1.) continue; float d = abs(W.z - z0 - .16 * sin(W.x * .8 + f * 2.1 + uTime * .22) - (n - .5) * .25), w = (.016 + .030 * sin(t * 3.14)) ; a = max(a, smoothstep(w + px, w * .3, d) * smoothstep(0., .10, t) * smoothstep(1., .62, t) * (.62 + .38 * fract(f * .77))); }
  return a;
}
float crack(vec2 p) { vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); } return d2 - d1; }
`;
/** The pond: C.r = metres to the shore / 3.2. */
const POND_SURFACE = /* glsl */ `
  kind = 50; gZone = 0; int frozen = seaAt(W, 18); float iceD = gBand; int sea = seaAt(W, 0); bool ice = sea == 3 && frozen == 1;
  float dS = vCol.r * 3.2, inkIt = 0.; N = vec3(0., 1., 0.); ao = 1.;
  vec4 w1 = texture(uNoise, W.xz * vec2(.052, .15) + vec2(uTime * .005, uTime * .003)), w2 = texture(uNoise, W.xz * vec2(.21, .52) - vec2(uTime * .008, 0.));
  vec3 deep, pale, lit;
  if (sea == 0) { deep = vec3(.36, .62, .74); pale = vec3(.72, .87, .84); lit = vec3(.99, .95, .95); }
  else if (sea == 1) { deep = vec3(.10, .42, .58); pale = vec3(.36, .70, .66); lit = vec3(.80, .94, .97); }
  else if (sea == 2) { deep = vec3(.20, .36, .58); pale = vec3(.52, .62, .66); lit = vec3(1., .86, .64); }
  else if (sea == 3) { deep = vec3(.10, .16, .33); pale = vec3(.34, .46, .64); lit = vec3(.72, .82, .95); }
  else { deep = vec3(.80, .80, .78); pale = vec3(.95, .93, .87); lit = vec3(1.); }
  if (!ice) {
    // the rock wall stands on its head at the far shore; long strokes of sky lie on the rest
    float far = smoothstep(-2.0, -4.3, W.z + (w1.g - .5) * 2.4 + sin(W.x * 5. + w2.r * 9. + uTime * .7) * .16);
    C = mix(deep, pale, smoothstep(1.9, .0, dS + (w1.r - .5) * 1.2)); C = mix(C, C * vec3(.52, .55, .62), far * .62);
    float q = W.z * 2.1 + (w1.g - .5) * 4.6, l = abs(fract(q) - .5) * 2., on = texture(uNoise, vec2(W.x * .085 + floor(q) * .37 - uTime * .006, floor(q) * .137)).g;
    float st = (1. - smoothstep(.10, .24, l)) * smoothstep(.50, .64, on + smoothstep(1.2, .2, dS) * .06); C = mix(C, lit, st * (sea == 3 ? .30 : .74) * (1. - .6 * far));
    float rimW = smoothstep(.20, .03, abs(dS - .16 - .05 * sin(uTime * 1.1 + W.x * 2. + W.z * 3.))) * smoothstep(.38, .55, w2.g); C = mix(C, lit, rimW * .85);
    if (sea > 3) { C = vec3(.985, .975, .95); inkIt = longLines(W, w1.g) * 1.05 + smoothstep(.10, .02, abs(dS - .07)) * .30 * smoothstep(.40, .60, w2.g) + smoothstep(-3.6, -5.0, W.z + (w1.g - .5) * 1.4) * .22; }
    if (sea == 3) { float skin = smoothstep(1.3, .1, dS + (w1.r - .5) * 1.7); C = mix(C, vec3(.62, .74, .88), skin * .75); }        // a thin skin at the edge: almost ice
    float txt = iceInk(W, w2.rg - .5); C = mix(C, vec3(.98, .99, .98), txt * .95);
  } else {
    float b = smoothstep(.30, .70, w1.r * .6 + w2.g * .4); C = mix(vec3(.64, .79, .90), vec3(.87, .94, .97), b); C = mix(C, vec3(.42, .60, .78), smoothstep(.62, .80, w1.g) * .55);
    float c1 = crack(W.xz * vec2(.62, .80) + (w1.gr - .5) * 1.5), px = fwidth(W.z) * .9; float line_ = smoothstep(.022 + px, .004, c1); C = mix(C, vec3(1.), line_ * .8); C = mix(C, vec3(.30, .47, .70), smoothstep(.075 + px, .03, c1) * (1. - line_) * .28);
    float snowed = smoothstep(.95, .25, dS + (w1.r - .5) * 1.8 + (w2.g - .5) * .5); C = mix(C, vec3(.965, .98, 1.), snowed);
    float gl = smoothstep(.10, .02, abs(fract((W.x * .8 + W.z * .35) * .32 + (w1.g - .5) * .35) - .5)) * smoothstep(.5, .7, w2.r); C = mix(C, vec3(1.), gl * .55 * (1. - snowed));
    float txt = iceInk(W, w2.rg - .5); C = mix(C, vec3(.13, .27, .52), txt * .92);
    if (iceD < 6.) { C = mix(C, vec3(1.), smoothstep(.45, .0, iceD + (w2.g - .5) * .5)); }
  }`;
const POND_OUT = /* glsl */ `
  tone = 1. - (1. - tone * (ice ? .55 : sea > 3 ? .5 : .35)) * (1. - inkIt * .55); line = 0.;`;
void Vector4;
