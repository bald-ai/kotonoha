/**
 * The hill of "One Line Short". It is a dog as large as a village, asleep with its nose on its paws; its fur are maples. Nothing here changes its shape: head,
 * ears, leg and tail lie folded into the ridge from the first picture on, and later they turn in their joints.
 *
 *   hill.up 0..1 the head lifts · hill.turn 0..1 it looks down at the ledge · hill.ears · hill.yawn · hill.eyes · hill.wag · hill.bridge 0..1 (one paw across the gorge)
 *   hill.fires.run[i] 0..1   how far the fire has run along stroke i of the sign on its flank (3 = the dot)
 *   hill.lie                 where the missing first stroke of 大 lies, for the line; hill.dot  where the last dot goes
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, Vector3, Vector4, type IUniform, type RawShaderMaterial } from 'three';
import { FX_HIDE } from '../core/look';
import { CROWN } from '../core/look-palette';
import { fxMaterial, U } from '../core/materials';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { glyph } from '../ink';
import { Geo, clamp, fbm2, mix, noise3, rng, smoothstep, type Col, type V2, type V3 } from '../kit/geo';
import { leafMaterial, Leaves } from '../kit/nature/leaves';
import { HILL } from './a1d.plan';
import type { Lie } from './a1d.lines';

const RIG = new Rig([
  ['body', null, [-5, -6, -43]], ['neck', 'body', [10, 1.5, -39]], ['head', 'neck', [16.0, 2, -36.3]], ['jaw', 'head', [19.5, -2.5, -33.8]], ['earL', 'head', [20.4, 5.0, -39.4]], ['earR', 'head', [15.8, 5.0, -32.2]],
  ['leg', 'body', [11.0, -3.5, -32]], ['tail', 'body', [-24.5, -3.5, -40]], ['tail2', 'tail', [-31, 0, -37]], ['lids', 'head', [21.5, 2.6, -32]],
] as const);
type J = (typeof RIG)['names'][number];

/** It looks to the right and a little towards us. */
const F: V3 = [0.84, 0, 0.543], S: V3 = [-0.543, 0, 0.84], HEAD: V3 = [18.6, 1.2, -35.4];
/** A point of the head: forward, up, to our side. */
const on = (f: number, u: number, s: number): V3 => [HEAD[0] + F[0] * f + S[0] * s, HEAD[1] + u, HEAD[2] + F[2] * f + S[2] * s];
interface Lump { j: J; c: V3; r: V3; yaw?: number; /** crowns per square metre */ wood: number; /** golden trees: muzzle, cheeks, the end of the tail */ gold?: boolean }
const YAW = -Math.atan2(F[2], F[0]);
export const BODY: Lump = { j: 'body', c: [-6.4, 1.2, -43], r: [20.5, 16.2, 12.2], wood: 0.34 };
const LUMPS: readonly Lump[] = [
  BODY, { j: 'body', c: [-20.4, -0.6, -39.0], r: [8.8, 12.4, 8.6], wood: 0.34 }, { j: 'body', c: [9.0, -1.4, -40], r: [8.6, 11.0, 9.0], wood: 0.34 },
  { j: 'neck', c: [14.0, -0.8, -37.8], r: [7.4, 6.6, 6.8], yaw: YAW, wood: 0.38 }, { j: 'head', c: HEAD, r: [6.7, 6.2, 6.4], yaw: YAW, wood: 0.46 }, { j: 'head', c: on(6.4, -1.0, 0), r: [5.0, 2.45, 3.4], yaw: YAW, wood: 0.5, gold: true }, { j: 'head', c: on(2.6, -2.2, 3.6), r: [3.4, 3.0, 2.6], yaw: YAW, wood: 0.5, gold: true }, { j: 'head', c: on(2.6, -2.2, -3.6), r: [3.4, 3.0, 2.6], yaw: YAW, wood: 0.5, gold: true },
  { j: 'head', c: on(1.6, 3.2, 0), r: [4.3, 2.9, 4.6], yaw: YAW, wood: 0.5 }, { j: 'jaw', c: on(5.0, -4.2, 0), r: [4.1, 1.45, 2.8], yaw: YAW, wood: 0.4, gold: true },
  { j: 'leg', c: [11.8, -2.2, -27], r: [3.1, 3.4, 8.2], wood: 0.4 }, { j: 'leg', c: [12.8, 0.22, -19.4], r: [2.7, 2.7, 6.2], wood: 0.34, gold: true }, { j: 'leg', c: [13.0, 0.62, -14.2], r: [2.9, 2.35, 3.0], wood: 0.42, gold: true },
  { j: 'body', c: [18.5, -7.0, -28.5], r: [8.0, 2.8, 3.0], yaw: YAW * 0.9, wood: 0.36 },
  { j: 'tail', c: [-28.0, -2.8, -37.5], r: [5.4, 3.5, 3.7], yaw: 0.5, wood: 0.4 }, { j: 'tail2', c: [-32.4, 1.0, -35.6], r: [3.9, 4.9, 3.8], yaw: 0.5, wood: 0.42 }, { j: 'tail2', c: [-31.0, 5.6, -35.0], r: [3.0, 3.4, 3.0], wood: 0.42, gold: true },
];
/** Where the light of its eye would sit, behind the closed lid. */
export const EYE_AT = (): V3 => EYES[0];
const inside = (l: Lump, x: number, y: number, z: number, k = 1): boolean => { let dx = x - l.c[0], dz = z - l.c[2]; const dy = y - l.c[1]; if (l.yaw) { const c = Math.cos(-l.yaw), s = Math.sin(-l.yaw), a = dx * c + dz * s; dz = -dx * s + dz * c; dx = a; } return (dx / l.r[0]) ** 2 + (dy / l.r[1]) ** 2 + (dz / l.r[2]) ** 2 < k; };

// ───────────────────────────────────────── the sign on the flank

const eye = HILL.eye;
/** From where one looks, through a point of the sign's square (0..1, y down), onto the flank. */
export function onHill(u: number, v: number, lift = 0): V3 {
  const px = HILL.at[0] + (u - 0.5) * HILL.size, py = HILL.at[1] + (0.5 - v) * HILL.size, dx = px - eye[0], dy = py - eye[1], dz = HILL.at[2] - eye[2], { c, r } = BODY, k = 1 + lift / 12;
  const ox = (eye[0] - c[0]) / (r[0] * k), oy = (eye[1] - c[1]) / (r[1] * k), oz = (eye[2] - c[2]) / (r[2] * k), ex = dx / (r[0] * k), ey = dy / (r[1] * k), ez = dz / (r[2] * k), a = ex * ex + ey * ey + ez * ez, b = ox * ex + oy * ey + oz * ez, q = ox * ox + oy * oy + oz * oz - 1, d = b * b - a * q;
  const t = d > 0 ? (-b - Math.sqrt(d)) / a : 1; return [eye[0] + dx * t, eye[1] + dy * t, eye[2] + dz * t];
}
/** A stroke as n + 1 points of the square. */
function along(char: string, i: number, n: number): V2[] {
  const c = glyph(char).strokes[i]?.curve ?? new Float32Array([0.2, 0.4, 0.4, 0.4, 0.6, 0.4, 0.8, 0.4]), m = (c.length / 2 - 1) / 3, dense: V2[] = [];
  for (let k = 0; k <= m * 16; k++) { const s = Math.min(m - 1, Math.floor(k / 16)), t = k / 16 - s, w = 1 - t, o = s * 6, a = w * w * w, b = 3 * w * w * t, d = 3 * w * t * t, e = t * t * t; dense.push([a * c[o] + b * c[o + 2] + d * c[o + 4] + e * c[o + 6], a * c[o + 1] + b * c[o + 3] + d * c[o + 5] + e * c[o + 7]]); }
  let L = 0; const run = dense.map((p, k) => (k ? (L += Math.hypot(p[0] - dense[k - 1][0], p[1] - dense[k - 1][1])) : 0)), out: V2[] = [];
  for (let k = 0, j = 0; k <= n; k++) { const at = (L * k) / n; while (j < dense.length - 2 && run[j + 1] < at) j++; const f = clamp((at - run[j]) / (run[j + 1] - run[j] || 1), 0, 1); out.push([dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f]); }
  return out;
}
/** How many small fires burn along each stroke. */
const FIRES = [19, 29, 27] as const;
/** The bar is drawn a little longer than in print: it is a very big word. */
const STROKES = (): V2[][] => [along('大', 0, FIRES[0] - 1).map(([x, y]) => [0.48 + (x - 0.48) * 1.18, y] as const), along('大', 1, FIRES[1] - 1), along('大', 2, FIRES[2] - 1)];
/** Up and to the right of where print has it, so that nothing else burns near it. */
const DOTS = (): V2[] => along('犬', 3, 3).map(([x, y]) => [x + 0.055, y - 0.012] as const);
const DOT = (): V2 => { const d = DOTS(); return [(d[1][0] + d[2][0]) / 2, (d[1][1] + d[2][1]) / 2]; };

/** Head, leg and tail are drawn with a line of their own, so that they stand out from the back behind them. */
const LINE_ID: Partial<Record<J, number>> = { head: 8, jaw: 8, earL: 8, earR: 8, lids: 8, leg: 12, tail: 16, tail2: 16 };
/** The forest: thousands of dabs of the brush, five or six to a crown, that turn with the joints of the hill. `heat` = how much of the fire falls on it. */
class Forest {
  /** Where the light of the big sign comes from, and of the dot: xyz, strength. */
  readonly fire = new Vector4(-4.5, 8.5, -27.5, 0); readonly spot = new Vector4(0, 0, 0, 0);
  private readonly l = new Leaves(); private readonly extra: number[] = [];
  dab(j: J, p: V3, size: number, o: { color: Col; shade: number; normal: V3; word: number; heat?: number; rot?: number; thin?: number; shape?: 'dab' | 'plume' }): void { this.l.add(p, size, { shape: o.shape ?? 'dab', color: o.color, shade: o.shade, normal: o.normal, word: o.word, id: LINE_ID[j] ?? 4, sway: 0.10, rot: o.rot ?? 0, thin: o.thin ?? 0.2 }); this.extra.push(RIG.id[j] + clamp(o.heat ?? 0, 0, 0.98) * 0.98 + 0.005); }
  /** One tree: a dark foot, a light top. */
  tree(j: J, p: V3, n: V3, size: number, pal: readonly string[], k: number, word: number, r: Rng, heat: number): void {
    const up = (a: number, b: number): V3 => [n[0] * a, n[1] * a + b, n[2] * a], c = (t: number): Col => { const f = clamp(k + t, 0, pal.length - 1.001), i = Math.floor(f); return mix(pal[i], pal[i + 1], f - i); };
    const put = (dx: number, dy: number, dz: number, s: number, t: number, shade: number, nn: V3): void => { this.dab(j, [p[0] + dx * size, p[1] + dy * size, p[2] + dz * size], s * size, { color: t < 0 ? mix(c(0), '#54241c', -t) : c(t), shade, normal: nn, word, heat, rot: r.range(-0.5, 0.5), thin: r.range(0, 0.25) }); };
    put(0.05, -0.42, 0.15, 0.78, -0.45, 0.25, up(0.8, -0.3)); put(-0.52, -0.12, 0.2, 0.60, 0.0, 0.6, up(0.9, 0.2)); put(0.50, -0.16, 0.2, 0.60, 0.1, 0.6, up(0.9, 0.2)); put(-0.12, 0.10, 0.35, 0.66, 0.9, 0.85, up(0.9, 0.5)); put(0.28, 0.30, 0.3, 0.50, 1.6, 1, up(0.7, 0.9)); put(-0.22, 0.44, 0.25, 0.42, 2.3, 1, up(0.5, 1.2));
  }
  mesh(ctx: SceneCtx, joints: IUniform, heat: IUniform<number>): Mesh {
    const g = this.l.bake(); g.setAttribute('iJ', new InstancedBufferAttribute(new Float32Array(this.extra), 1));
    const m = leafMaterial({ head: 'uniform vec4 uJ[72]; uniform float uHeat; uniform vec4 uFire, uSpot;\n', leaf: '{ int ji = int(iJ) * 3; mat4x3 JJ = transpose(mat3x4(uJ[ji], uJ[ji + 1], uJ[ji + 2])); at = JJ * vec4(iPos.xyz, 1.); c = at + leafSway(at, sw); nJ = mat3(JJ) * (iNor.xyz - 128.); float fl = .86 + .14 * sin(uTime * 6. + iPos.x * 2.1) * sin(uTime * 3.7 + iPos.y); vec3 nn = normalize(nJ), L = uFire.xyz - c; float dl = length(L), rim = smoothstep(-.05, .75, dot(nn, L / dl)) * smoothstep(44., 9., dl) * uFire.w * (ji < 1 ? .30 : 1.15), sp = smoothstep(5.2, 1.4, distance(uSpot.xyz, c)) * uSpot.w; vHeat = clamp(fract(iJ) * uHeat * fl + rim * fl + sp * fl, 0., 1.); }', surface: 'C = mix(C, C * vec3(2.9, 1.75, .95) + vec3(.16, .04, 0.), vHeat);', uniforms: { uJ: joints, uHeat: heat, uFire: { value: this.fire }, uSpot: { value: this.spot } } });
    m.vertexShader = m.vertexShader.replace('in vec4 iPos, iNor, iRot;', 'in vec4 iPos, iNor, iRot; in float iJ; out float vHeat; vec3 nJ;').replace('n = normalize(iNor.xyz - 128.);', 'n = normalize(nJ);'); m.fragmentShader = m.fragmentShader.replace('in vec2 vLf;', 'in vec2 vLf; in float vHeat;');
    const x = ctx.add(g, { material: ctx.own(m), shadow: false }); x.frustumCulled = false; x.name = 'forest'; return x;
  }
  get tris(): number { return this.l.tris; }
}
type Rng = ReturnType<typeof rng>;

function model(word: number, strokes: V2[][], dot: V2, wood: Forest): Geo {
  const g = new Geo(12), id = RIG.id, r = rng(5), base = g.newId();
  // where no trees stand: the two strokes that are there, and one small round place
  const Q = HILL.size, near = (u: number, v: number): number => { let d = 9; for (const s of [strokes[1], strokes[2]]) for (const p of s) d = Math.min(d, Math.hypot(p[0] - u, p[1] - v)); return Math.min(d, Math.hypot(dot[0] - u, dot[1] - v) + 0.012); }, first = (u: number, v: number): number => { let d = 9; for (const p of strokes[0]) d = Math.min(d, Math.hypot(p[0] - u, p[1] - v)); return d; };
  const square = (x: number, y: number, z: number): V2 => { const t = (HILL.at[2] - eye[2]) / (z - eye[2]); return [(eye[0] + (x - eye[0]) * t - HILL.at[0]) / Q + 0.5, 0.5 - (eye[1] + (y - eye[1]) * t - HILL.at[1]) / Q]; };
  // the ground under the trees; bare grass where the strokes are
  for (const l of LUMPS) { const body = l === BODY, p = g.ico(1, body ? 5 : 3, { joint: id[l.j], kind: 'foliage', color: '#8f4a2e', word, line: 'normal', id: base }); p.scale(l.r[0] * 0.985, l.r[1] * 0.985, l.r[2] * 0.985); if (l.yaw) p.rotY(l.yaw); p.move(l.c[0], l.c[1], l.c[2]).noise(0.30, 0.21).tint((x: number, y: number, z: number) => { if (l.j === 'leg' && z > -24) { const k = smoothstep(0.30, 0.62, (y - l.c[1]) / l.r[1]) * smoothstep(2.0, 1.1, Math.abs(x - 13)); if (k > 0) return mix('#b8683a', '#f4d9a6', k); } const c = mix(l.gold ? '#b8683a' : '#a4502f', l.gold ? '#7e4028' : '#6e2f24', smoothstep(-0.2, 0.5, noise3(x * 0.3, y * 0.3, z * 0.3))); if (!body || z > -20 || z < -46) return c; const [u, v] = square(x, y, z); return mix('#e3cf94', c, smoothstep(0.040, 0.066, near(u, v))); }).shade(0.5, 1); }
  for (const l of LUMPS) {
    if (!l.wood) continue; const [a, b, c] = l.r, area = 4 * Math.PI * ((((a * b) ** 1.6 + (a * c) ** 1.6 + (b * c) ** 1.6) / 3) ** (1 / 1.6)), face = l.j === 'head' || l.j === 'jaw', n = Math.round(area * l.wood * (face ? 2.1 : 1));
    for (let i = 0; i < n; i++) {
      const y0 = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y0 * y0), f = i * 2.39996 + r.range(-0.3, 0.3); let x = Math.cos(f) * q * a, z = Math.sin(f) * q * c; const nx0 = Math.cos(f) * q / a, nz0 = Math.sin(f) * q / c; let nx = nx0, nz = nz0; const ny = y0 / b, y = l.c[1] + y0 * b;
      if (l.yaw) { const C = Math.cos(l.yaw), D = Math.sin(l.yaw), x1 = x * C + z * D; z = -x * D + z * C; x = x1; nx = nx0 * C + nz0 * D; nz = -nx0 * D + nz0 * C; }
      x += l.c[0]; z += l.c[2]; if (y < -9.5) continue; const L = Math.hypot(nx, ny, nz), vx = eye[0] - x, vy = 9 - y, vz = 14 - z, V = Math.hypot(vx, vy, vz); if (!face && (nx * vx + ny * vy + nz * vz) / L / V < -0.12) continue; if (face && nz < -0.02 && nx / L * F[0] + nz / L * F[2] < -0.2) continue;
      if (LUMPS.some((m) => m !== l && inside(m, x, y, z, 0.96))) continue; if (l.j === 'leg' && z > -24 && (y > l.c[1] + 0.2 && Math.abs(x - 13) < 1.75 || y > l.c[1] + 0.55)) continue; // where one walks, and nothing in front of her when it lifts her up
      const [u, v] = square(x, y, z), ring = Math.hypot(dot[0] - u, dot[1] - v), size = r.range(0.95, 1.55) * (l === BODY ? 1 : face ? 0.62 : 0.92), bare = l === BODY ? near(u, v) : 9, d1 = l === BODY ? Math.min(bare, first(u, v)) : 9; if (bare < 0.050 + size * 0.016 || (l === BODY && ring < 0.075 + size * 0.014)) continue;
      if (l.j === 'head' && Math.hypot(x - NOSE[0], y - NOSE[1], z - NOSE[2]) < 2.3) continue; if (EYES.some((e) => Math.hypot(x - e[0], y - e[1], z - e[2]) < 2.75)) continue;
      const hue = fbm2(x * 0.075 + 3, y * 0.12 + z * 0.05, 3, 4) + r.range(-0.20, 0.20), gold = l.gold || hue > 0.42, green = !l.gold && hue < -0.52, pal: readonly string[] = l.gold ? PALE : gold ? CROWN.ginkgo : green ? CROWN.pine : CROWN.maple;
      wood.tree(l.j, [x + nx / L * size * 0.35, y + ny / L * size * 0.45, z + nz / L * size * 0.35], [nx / L, ny / L, nz / L], size, pal, (green ? 0 : 0.2) + r.range(0, 1.6) + (gold ? 0.4 : 0), word, r, smoothstep(0.17, 0.03, d1));
    }
  }
  // the end of the tail is grass: long pale plumes
  for (let i = 0; i < 70; i++) { const a = r.range(-1.5, 1.5), k = r(), p: V3 = [-31.5 + Math.sin(a) * 3.2 + r.range(-0.6, 0.6), 4.2 + 4.4 * k + Math.cos(a) * 1.6, -34.4 + r.range(-1.2, 2.2)]; wood.dab('tail2', p, r.range(1.5, 2.5), { shape: 'plume', color: r.pick(['#e8874a', '#f0a05a', '#d9702f', '#f4b070']), shade: 0.6 + 0.4 * k, normal: [Math.sin(a) * 0.6 + 0.3, 0.6, 0.7], word, heat: 0.22, rot: -a * 0.55 + r.range(-0.2, 0.2), thin: r.range(0, 0.3) }); }
  // little piles of wood in two long rows, and one alone
  const pile = (q: V2): void => { const p = onHill(q[0], q[1]), a = r.range(-0.5, 0.5); g.group(() => { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) g.box(0.46, 0.13, 0.13, { color: i & 1 ? '#4a3028' : '#5e3d2e', kind: 'wood' }).move(0, i * 0.13, s * 0.15).rotY(a + (i & 1) * 1.5708); }, { joint: id.body, word, oneId: true, line: 'normal' }).move(p[0], p[1] - 0.12, p[2] + 0.15); };
  for (const s of [strokes[1], strokes[2]]) for (const q of s) pile(q); pile(dot);
  // four toes, each with its own line round it, and claws like cut stones: from above one has to see at once what this bridge is
  for (const [x, z, k] of [[10.9, -12.1, 0.88], [12.25, -11.5, 1], [13.8, -11.5, 1], [15.15, -12.1, 0.88]] as const) {
    g.ico(1, 3, { joint: id.leg, kind: 'foliage', color: '#c9774a', word, line: 'normal', id: g.newId() }).scale(0.86 * k, 0.98 * k, 1.35 * k).noise(0.05, 0.9).move(x, 2.42, z).tint((_x: number, y: number) => mix('#a85a34', '#f0c08c', smoothstep(2.4, 3.2, y)));
    g.cone(0.23 * k, 0.50 * k, { sides: 6, joint: id.leg, kind: 'rock', color: '#4a3b40', word, line: 'normal', id: g.newId() }).rotX(1.75).move(x, 2.98, z + 1.10 * k);
  }
  // the face, for later: a nose that is a boulder, two eyes under lids that are ledges of rock, ears that are groves
  g.ico(1, 2, { joint: id.head, kind: 'rock', color: '#3a2f33', word, line: 'normal', id: g.newId() }).scale(1.35, 1.25, 1.75).noise(0.10, 0.8).rotY(YAW).move(...NOSE);
  g.sphere(1, { joint: id.head, kind: 'letter', color: '#b9a3b4', seg: 8, word, id: 0 }).scale(0.25, 0.20, 0.58).rotY(YAW).move(NOSE[0] + F[0] * 0.85, NOSE[1] + 0.88, NOSE[2] + F[2] * 0.85);
  g.sphere(1, { joint: id.head, kind: 'letter', color: '#ff9a50', seg: 8, word, id: 0 }).scale(0.15, 0.36, 0.20).rotY(YAW).move(NOSE[0] + F[0] * 0.90 + S[0] * 1.10, NOSE[1] + 0.42, NOSE[2] + F[2] * 0.90 + S[2] * 1.10); // the fire is on this side
  g.sphere(1, { joint: id.head, kind: 'letter', color: '#3a1a20', seg: 12, word, line: 'normal', id: g.newId() }).scale(3.7, 1.0, 2.5).rotY(YAW).move(...on(6.6, -3.1, 0)); g.sphere(1, { joint: id.jaw, kind: 'letter', color: '#e07f80', seg: 12, word, line: 'normal', id: g.newId() }).scale(3.1, 0.42, 1.55).rotY(YAW).move(...on(7.0, -2.95, 0));
  EYES.forEach((e) => {
    const at = (f: number, u: number, q: number): V3 => [e[0] + F[0] * f + S[0] * q, e[1] + u, e[2] + F[2] * f + S[2] * q], ball = (r0: number, c: string, kind: 'letter' | 'emissive', p: V3, line: 'normal' | null): void => { g.sphere(r0, { joint: id.head, kind, color: c, seg: 16, word, line: 'normal', id: line ? g.newId() : 0 }).move(...p); };
    ball(1.90, '#1d1216', 'letter', at(-0.1, 0, 0), 'normal'); ball(1.62, '#ffb040', 'emissive', at(0.50, 0, 0), null); ball(1.30, '#140d10', 'letter', at(1.04, 0, 0), null); ball(0.42, '#fff8e6', 'letter', at(2.0, 0.62, -0.46), null);
    // what it sees: the sign of fire, quite small. By the time the lids go up it says who is looking
    const see = (p: V2): V3 => { const q = 0.30 - (p[0] - 0.5) * 1.2, u = -0.24 - (p[1] - 0.5) * 1.2; return at(1.06 + Math.sqrt(Math.max(0.1, 1.69 - q * q - u * u)), u, q); }, spot = DOTS();
    for (const s of [...strokes, spot]) { const n = s.length - 1, m = Math.min(4, n); for (let k = 0; k < m; k++) g.rod(see(s[Math.round((k * n) / m)]), see(s[Math.round(((k + 1) * n) / m)]), s === spot ? 0.075 : 0.052, { joint: id.head, kind: 'emissive', color: '#ff8f30', sides: 5, word, id: 0 }); }
    g.sphere(1, { joint: id.lids, kind: 'foliage', color: '#8f3a26', seg: 14, word, line: 'normal', id: g.newId() }).scale(2.75, 2.35, 2.6).move(e[0], e[1] + 0.05, e[2]);
    for (let k = 0; k < 5; k++) wood.tree('head', [e[0] - F[0] * 0.6 + (k - 2) * 0.5 * S[0], e[1] + 3.5 + 0.25 * (k & 1), e[2] - F[2] * 0.6 + (k - 2) * 0.5 * S[2]], [F[0], 0.7, F[2]], 0.62, PALE, 2.2, word, r, 0.2);
    for (let k = 0; k < 16; k++) { const a = r.range(-1.5, 1.5) + (Math.PI / 2 - Math.atan2(F[2], F[0]) * 0.5) * 0, h = r.range(-0.5, 1), q = Math.sqrt(1 - h * h), d: V3 = [Math.sin(a) * q, h, Math.cos(a) * q]; wood.tree('lids', [e[0] + d[0] * 2.7, e[1] + d[1] * 2.35, e[2] + d[2] * 2.6], d, r.range(0.7, 0.95), CROWN.maple, 0.4 + h, word, r, 0); }
  });
  for (const s of [-1, 1] as const) {
    const j: J = s < 0 ? 'earL' : 'earR', c = on(-0.6, 3.6, s * 4.3); g.cone(2.7, 7.4, { sides: 7, rings: 3, joint: id[j], kind: 'foliage', color: '#8f3a26', word, line: 'normal', id: g.newId() }).scale(0.55, 1, 1).noise(0.25, 0.7).rotZ(0).rotY(YAW).move(c[0], c[1] - 0.6, c[2]);
    for (let i = 0; i < 80; i++) { const h = Math.pow(r(), 0.85), w = (1 - h) * 2.7, a = r.range(-1, 1), b = r.range(-0.5, 0.75), n: V3 = [F[0] * b * 1.4 + S[0] * a * 0.6, 0.3, F[2] * b * 1.4 + S[2] * a * 0.6]; wood.tree(j, [c[0] + S[0] * a * w + F[0] * b * w * 0.6, c[1] - 0.4 + h * 7.0, c[2] + S[2] * a * w + F[2] * b * w * 0.6], n, r.range(0.5, 0.8) * (1 - h * 0.3), CROWN.maple, 0.3 + h * 2.4, word, r, 0.12); }
  }
  return g;
}
/** Muzzle, cheeks, paws, the end of the tail: orange, not yellow, because yellow goes grey at night. */
const PALE: readonly string[] = ['#b9562a', '#d8763a', '#e88f4c', '#f0a663', '#f6c08a'];
const NOSE = on(11.0, 0.1, 0), EYES: readonly V3[] = [on(4.7, 2.5, 3.5), on(4.7, 2.5, -3.5)];

// ───────────────────────────────────────── fire

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iP; in vec4 iK;      // place on the hill, size · kind (0 flame, 1 glow, 2 spark), stroke, how far along it, seed
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye, uFwd; uniform float uTime; uniform vec2 uOut; uniform mat4 uBody; uniform vec4 uRun;
out vec2 vP; out vec4 vK; out float vDep; out float vLit;
void main() {
  int s = int(iK.y + .5); float run = s == 0 ? uRun.x : s == 1 ? uRun.y : s == 2 ? uRun.z : uRun.w, lit = smoothstep(iK.z, iK.z + .07, run * 1.08), fresh = lit * (1. - smoothstep(iK.z + .05, iK.z + .35, run * 1.08)); vLit = lit; vP = position.xy; vK = iK;
  if (lit < .004) { gl_Position = vec4(2., 2., 2., 1.); vDep = 1.; return; }
  vec3 c = (uBody * vec4(iP.xyz, 1.)).xyz; vec3 right = normalize(vec3(-uFwd.z, 0., uFwd.x)); vec3 q; float t = uTime;
  if (iK.x < .5) { float f = .86 + .14 * sin(t * 7.3 + iK.w * 40.) + .10 * sin(t * 12.9 + iK.w * 90.), h = iP.w * lit * f * (1. + .8 * fresh), y = position.y * .5 + .5; q = c + right * (position.x * iP.w * .46 + y * y * iP.w * .16 * sin(t * 3.1 + iK.w * 60.)) + vec3(0., 1., 0.) * (y * h * 1.55 + .3); }
  else if (iK.x < 1.5) { float f = .92 + .08 * sin(t * 5.1 + iK.w * 50.); q = c + (right * position.x + vec3(0., 1., 0.) * (position.y + .12)) * iP.w * f * (.6 + .4 * lit) * (1. + .5 * fresh); }
  else { float life = 3.4 + 3. * iK.w, u = fract(t / life + iK.w * 7.7); vec3 p = c + vec3(0., 1., 0.) * (u * (6. + 11. * iK.w)) + right * (sin(u * 9. + iK.w * 40.) * 1.1 * u + u * u * 3.5); q = p + (right * position.x + vec3(0., 1., 0.) * position.y * 1.5) * iP.w * (1. - u * .6); vLit *= (1. - u) * smoothstep(0., .06, u) * (.55 + .45 * sin(t * 17. + iK.w * 99.)); }
  vDep = dot(q - uEye, uFwd) - (iK.x > .5 && iK.x < 1.5 ? 3. : 1.2); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
}`;
const FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in vec4 vK; in float vDep; in float vLit; uniform float uTime; uniform sampler2D uNoise; layout(location = 0) out vec4 o;
void main() {
  if (hiddenAt(vDep)) discard;
  if (vK.x > 1.5) { float r = length(vP); if (r > 1.) discard; o = vec4(vec3(1., .66, .28) * (1. - r) * vLit * 1.25, 0.); return; }
  if (vK.x > .5) { float r = length(vP * vec2(1., .92)); if (r > 1.) discard; float g = (1. - r) * (1. - r); o = vec4(vec3(1., .40, .11) * g * vLit * .52, 0.); return; }
  float y = vP.y * .5 + .5, n = textureLod(uNoise, vec2(vP.x * .21 + vK.w * 5., y * .30 - uTime * .55 + vK.w), 1.).r - .5, x = abs(vP.x + n * .75 * y);
  float w = pow(max(1. - y, 0.), .62) * smoothstep(-.02, .20, y) * .95, a = 1. - smoothstep(w * .80, w + .02, x); if (a < .01) discard;
  float core = 1. - smoothstep(w * .15, w * .72, x + y * .30); vec3 c = mix(vec3(.93, .30, .07), vec3(1., .62, .16), smoothstep(.95, .15, y + x * .5)); c = mix(c, vec3(1., .93, .62), core); a *= vLit; o = vec4(c * a, a * .92);
}`;

export class Fires {
  /** How far the fire has run along each stroke: across, left foot, right foot, the dot. */
  readonly run = new Vector4(0, 0, 0, 0); readonly mesh: Mesh; readonly body = new Matrix4(); private readonly mats;
  constructor(ctx: SceneCtx, strokes: V2[][], dot: V2) {
    const rows: number[][] = [], r = rng(17), put = (p: V3, size: number, kind: number, s: number, t: number): void => { rows.push([p[0], p[1], p[2], size, kind, s, t, r()]); };
    const each = (fn: (p: V3, s: number, t: number, big: number) => void): void => { strokes.forEach((l, s) => l.forEach((q, i) => fn(onHill(q[0], q[1], s ? 0 : 0.9), s, (i / (l.length - 1)) * 0.92, s === 0 && i > l.length - 4 ? 0.8 : 1))); DOTS().forEach(([x, y], i) => { fn(onHill(x, y), 3, i * 0.12, 1.0 + 0.22 * i); if (i) fn(onHill(x + 0.016, y - 0.014), 3, i * 0.12 + 0.06, 0.9 + 0.15 * i); }); };
    each((p, s, t, b) => put(p, r.range(1.7, 2.1) * b, 1, s, t)); each((p, s, t, b) => put(p, r.range(0.52, 0.72) * b, 0, s, t)); for (let i = 0; i < 4; i++) each((p, s, t) => { if (r.chance(0.72)) put([p[0] + r.range(-0.5, 0.5), p[1] + 1, p[2] + 0.4], r.range(0.09, 0.17), 2, s, t); });
    const g = new InstancedBufferGeometry(), n = rows.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); rows.forEach((x, i) => { a.set(x.slice(0, 4), i * 4); b.set(x.slice(4), i * 4); });
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new InstancedBufferAttribute(a, 4)); g.setAttribute('iK', new InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    this.mats = ctx.own(fxMaterial(VERT, FRAG, { uEye: U.uEye, uFwd: U.uFwd, uTime: U.uTime, uNoise: U.uNoise, uBody: { value: this.body }, uRun: { value: this.run }, ...ctx.app.pipe.fxUniforms }));
    const m = (this.mesh = new Mesh(g, this.mats)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.visible = false; m.name = 'fires'; ctx.fx.add(m); ctx.own({ dispose: () => g.dispose() });
  }
  update(): void { const r = this.run; this.mesh.visible = r.x + r.y + r.z + r.w > 0.001; }
}

export class Hill {
  readonly body: Puppet<J>; readonly fires: Fires; readonly strokes: V2[][]; readonly dotAt: V2;
  up = -0; turn = -0; ears = -0; yawn = -0; pant = -0; eyes = -0; wag = -0; bridge = -0; sniff = -0; lift = -0; tail = -0; heave = -0; awake = -0;
  /** The first stroke of 大, as a thing that lies on the slope. */
  readonly lie: Lie; readonly dot: Lie;
  /** How much the forest glows in the light of the fires. */
  private readonly heat: IUniform<number> = { value: 0 }; private readonly wood: Forest;
  private t = -0; private readonly p = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  constructor(ctx: SceneCtx, word: number) {
    this.strokes = STROKES(); this.dotAt = DOT(); const wood = (this.wood = new Forest()); this.body = new Puppet(RIG, model(word, this.strokes, this.dotAt, wood).bake()); wood.mesh(ctx, (this.body.mesh.material as RawShaderMaterial).uniforms.uJ, this.heat); ctx.scene.add(this.body.mesh); ctx.own({ dispose: () => this.body.dispose() });
    this.fires = new Fires(ctx, this.strokes, this.dotAt);
    const s = this.strokes[0], a = onHill(s[0][0], s[0][1], 1.6), b = onHill(s[s.length - 1][0], s[s.length - 1][1], 1.6), len = Math.hypot(b[0] - a[0], b[1] - a[1]), z = Math.atan2(b[1] - a[1], b[0] - a[0]) / 2, m = onHill(s[9][0], s[9][1], 1.7), d = onHill(this.dotAt[0], this.dotAt[1], 0.6);
    this.lie = { at: [m[0], (a[1] + b[1]) / 2, m[2]], quat: [0, 0, Math.sin(z), Math.cos(z)], len, wide: 1.15 }; this.dot = { at: d, quat: [0, 0, -0.38, 0.92], len: 1.5, wide: 1.0 };
    this.update(0);
  }
  /** Where a point of the paw is now that it has been lifted. */
  onPaw(at: V3, out: Vector3): Vector3 { return this.body.point('leg', at, out); }
  /** The middle of its nose, wherever it is now. */
  noseAt(out: Vector3): Vector3 { return this.body.point('head', NOSE, out); }
  /** Counts its breaths. */
  get breaths(): number { return Math.floor(this.t / 6 + 0.25); }
  update(dt: number): void {
    this.t += dt; const j = this.body.j, t = this.t, br = Math.sin((t * 6.2832) / 6); // one breath every six seconds
    j.body.sy = 1 + 0.006 * br + 0.02 * this.heave; j.body.y = 0.9 * this.heave; j.body.rz = 0.012 * this.heave;
    j.neck.rz = 0.62 * this.up + 0.006 * br; j.neck.ry = -0.95 * this.turn; j.neck.y = 5.4 * this.up;
    j.head.rz = -0.74 * this.up + 0.42 * this.yawn - 0.16 * this.sniff + 0.02 * Math.sin(t * 1.3) * this.up; j.head.ry = -0.32 * this.turn; j.head.rx = 0.05 * Math.sin(t * 0.9) * this.up;
    j.jaw.rz = -0.72 * this.yawn - (0.30 + 0.05 * Math.sin(t * 11)) * this.pant; const e = this.ears; j.earL.rx = -1.15 * (1 - e); j.earR.rx = 1.15 * (1 - e); j.earL.rz = 0.75 * (1 - e); j.earR.rz = 0.75 * (1 - e); j.earL.y = j.earR.y = -2.4 * (1 - e);
    j.lids.y = 2.72 * this.eyes; j.lids.sy = 1 - 0.70 * this.eyes; j.lids.x = -2.1 * this.eyes; j.lids.z = -1.35 * this.eyes; j.leg.rx = 0.30 * (1 - this.bridge) - 0.20 * this.lift; j.leg.y = -0.8 * (1 - this.bridge) + 0.5 * this.lift;
    const T = this.tail; j.tail.rz = -0.95 * T + 0.22 * Math.sin(t * 7) * this.wag; j.tail.ry = 0.15 * Math.sin(t * 7) * this.wag; j.tail.y = 7.5 * T; j.tail.x = 3.0 * T; j.tail.sx = 1 + 0.25 * T; j.tail2.rz = 0.55 * Math.sin(t * 7 - 0.7) * this.wag - 0.25 * (1 - this.awake); j.tail2.ry = 0.35 * Math.sin(t * 7 - 0.7) * this.wag;
    this.body.place(ZERO, 0, 1);
    // the fires sit on its flank and breathe with it
    const P = this.p, o = P[0], x = P[1], y = P[2], z = P[3], b = this.body; b.point('body', O, o); b.point('body', X, x); b.point('body', Y1, y); b.point('body', Z, z); this.fires.body.set(x.x - o.x, y.x - o.x, z.x - o.x, o.x, x.y - o.y, y.y - o.y, z.y - o.y, o.y, x.z - o.z, y.z - o.z, z.z - o.z, o.z, 0, 0, 0, 1); this.fires.update(); const f = this.fires.run; this.heat.value = (f.x + f.y + f.z) / 3; this.wood.fire.w = this.heat.value; const q = this.dot.at; this.wood.spot.set(q[0], q[1] + 0.5, q[2] + 1.2, f.w);
  }
}
const ZERO = { x: 0, y: 0, z: 0 }, O: V3 = [0, 0, 0], X: V3 = [1, 0, 0], Y1: V3 = [0, 1, 0], Z: V3 = [0, 0, 1];
