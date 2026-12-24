/**
 * The meeting place on the summit: a round stone bench, a hearth that has been cold for a hundred years, a spring, a ditch, and a very big sky.
 * IV-3 plays here, and the first minutes of IV-4 do too: both scenes build it with summitPlace(ctx), so the cut between them cannot be seen.
 *
 * Metres, x right, z towards the viewer. The three sit on one circle, backs to the fire: Koishi in front (left), Nagi right, Beru behind (left).
 */
import { curve, fbm2, lerp, mix, noise2, rng, scatter, smoothstep, TAU, type V2, type V3 } from '../kit/geo';
import { PIGMENT as P } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { Nature } from '../kit/nature';
import { worldMaterial } from '../core/materials';
import { Sky } from './a4s3-sky';

const D = Math.PI / 180;
export const polar = (deg: number, r: number, y = 0): V3 => [Math.sin(deg * D) * r, y, Math.cos(deg * D) * r];

/** The round bench. `seat` is where they sit, angles are measured from the viewer to the right. */
export const RING = { seat: 1.92, inner: 1.48, outer: 2.34, h: 0.42 } as const;
/** Where each of them sits, and which way round he turns (+1 = to his left). */
export const SEATS = { koishi: { deg: -20, dir: 1 }, nagi: { deg: 100, dir: -1 }, beru: { deg: 220, dir: 1 } } as const;
export type Who = keyof typeof SEATS;
/** The stand with three fittings, in the gap between Koishi and Beru: it hides nobody, and it is the first thing on the path. */
export const RACK = { at: [-2.95, 0, 1.15] as V3, yaw: 6 * D } as const;
/** Beru's signal post: his lamps hang on it. */
export const POST = { at: [-1.86, 0, -2.75] as V3, arm: 1.46 } as const;
export const HEARTH = { r: 0.80, h: 0.50 } as const;

/** The ditch, downstream. */
export const DITCH: readonly V2[] = [[8.0, -3.4], [7.7, -2.2], [6.9, -0.6], [5.9, 1.2], [5.0, 3.2], [4.25, 5.3], [2.7, 8.2], [0.8, 11.0], [-1.2, 14.5]];
/** The two hollows for the ends of the plank, one on each bank. */
export const PLANK = { mid: [5.0, 0, 3.2] as V3, yaw: -0.385, a: [4.07, 0, 2.83] as V3, b: [5.93, 0, 3.58] as V3, long: 2.7 } as const;
export const SPRING = { at: [8.0, 0, -3.7] as V3, stand: [6.75, -2.75] as V2 } as const;
/** The water of the basin. */
export const POOL_Y = 0.20;
/** Where people come in, and the way that goes on. */
export const GATE: V3 = [-8.6, 0, 5.6];

const segDist = (x: number, z: number, a: V2, b: V2): number => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
let dx1 = NaN, dz1 = NaN, dv = 99, bx1 = NaN, bv = 0;   // the last answers: height and colour of a vertex ask the same thing
export const ditchAt = (x: number, z: number): number => { if (x < -2.6 || x > 9.6 || z < -4.8) return 99; if (x === dx1 && z === dz1) return dv; let d = 99; for (let i = 1; i < DITCH.length; i++) d = Math.min(d, segDist(x, z, DITCH[i - 1], DITCH[i])); dx1 = x; dz1 = z; dv = d; return d; };
/** The brink behind the bench: beyond it there is only cloud. */
export const brink = (x: number): number => { if (x === bx1) return bv; bx1 = x; return bv = -5.35 - 0.55 * Math.sin(x * 0.42 + 0.8) - 0.35 * noise2(x * 0.8, 3) - smoothstep(5, 9, x) * 1.6 + smoothstep(-7, -13, x) * 5; };
/** Height of the ground without the ditch. */
export function plain(x: number, z: number): number {
  const r = Math.hypot(x, z), flat = smoothstep(6.4, 9.6, r);
  let y = -0.0068 * (x * x * 0.55 + z * z) * flat + flat * 0.10 * fbm2(x * 0.32, z * 0.32, 3, 7);
  y += smoothstep(7.5, 19, x) * 2.1 * smoothstep(12, 2, z);                                  // the empty path climbs to the right
  y += 0.55 * smoothstep(5.6, 8.5, x) * smoothstep(-1.6, -4.4, z);                           // the spring stands a little higher
  { const q = Math.hypot((x - 7.75) / 1.25, z + 3.52); if (q < 1.25) y = lerp(y, 0.02, smoothstep(1.25, 0.8, q)); }
  const over = brink(x) - z; if (over > 0) y -= over * 1.5 + over * over * 0.25;
  const left = -12.5 - x - 0.3 * noise2(z * 0.6, 9); if (left > 0) y -= left * 0.9;
  if (y < -5) y = -5 - (-5 - y) * 0.05;
  return y;
}
/** Height of the ground. The feet, the rocks and the snow all use this one. */
export function land(x: number, z: number): number { const d = ditchAt(x, z); return plain(x, z) - (d < 1.1 && z > -3.6 ? 0.62 * smoothstep(1.04, 0.52, d) : 0); }

export interface Place { sky: Sky; land: typeof land; /** the outline id of the snow: what carries it too gets no line on the snow */ snowId: number; /** channel of the fire and everything it warms */ fire: number; /** metres round the fire without snow */ melt: { value: number }; /** 0..1: the sun looks straight into the bowl */ beam: { value: number }; /** 0..1: how warm the fire makes everything round it */ glow: { value: number } }

/** Everything that never moves. Channels: 0 = the summit, `fire` = hearth, bench and the floor inside the ring. */
export async function summitPlace(ctx: SceneCtx, fire: number): Promise<Place> {
  const sky = new Sky(ctx); await ctx.breathe();
  // ── the ground: snow, with a ring of swept sand
  const g = ctx.geo(3), ring = (x: number, z: number) => smoothstep(3.55, 2.85, Math.hypot(x, z) + 0.45 * noise2(x * 1.3, z * 1.3, 4)), foot = (x: number, z: number) => { const d = segDist(x, z, [-13, 7.6], [-6.2, 4.2]), e = segDist(x, z, [-6.2, 4.2], [-1.6, 3.2]), f = segDist(x, z, [6.6, 3.9], [20, 1.4]); return smoothstep(0.85, 0.2, Math.min(d, e, f) + 0.35 * noise2(x * 1.7, z * 1.7, 8)); };
  const snow = g.newId(); g.paint({ kind: 'snow', color: P.gofun, line: 'thin', id: snow });
  g.terrain(48, 32, 96, 64, land, { keep: (x, z) => brink(x) - z < 7 && x > -21 + z * 0.1, tint: (x, z) => {
    const k = ring(x, z), d = ditchAt(x, z), t = foot(x, z), over = brink(x) - z;
    if (d < 0.62 && z > -3.5) return mix('#8d8577', '#b9ad97', smoothstep(0.3, 0.6, d));
    if (over > 0.35) return mix('#a9b4c4', '#7f8ca4', smoothstep(0.3, 3, over));
    return mix(mix(P.gofun, '#dfe5ec', t * 0.9), '#d8c39c', k * 0.92);
  } });
  await ctx.breathe();
  // the ditch has its own banks: a lip of snow, then wet earth
  const line = curve(DITCH.map(([x, z]) => [x, 0, z] as V3), 46), side = line.map((p, i): V2 => { const a = line[Math.max(0, i - 1)], b2 = line[Math.min(line.length - 1, i + 1)], dx = b2[0] - a[0], dz = b2[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
  // The skirt runs far out under the snow: the ground's own squares sink as soon as one corner stands in the ditch, and a lip that ends above such a dent draws stray lines.
  const cut: readonly V2[] = [[-1.95, -0.07], [-1.36, 0.004], [-0.78, 0.030], [-0.56, 0.045], [-0.455, -0.005], [-0.43, -0.10], [-0.41, -0.40], [0.41, -0.40], [0.43, -0.10], [0.455, -0.005], [0.56, 0.045], [0.78, 0.030], [1.36, 0.004], [1.95, -0.07]];
  g.sheet(line.length - 1, cut.length - 1, (u, v) => { const i = Math.round(u * (line.length - 1)), [o, h] = cut[Math.round(v * (cut.length - 1))], p = line[i], q = o * (1 + 0.16 * noise2(i * 0.35 + Math.sign(o) * 9, 5)), x = p[0] + side[i][0] * q, z = p[2] + side[i][1] * q; return [x, plain(x, z) + h, z]; }, { color: P.gofun, kind: 'snow', double: true }).tint((x, y, z) => (y < plain(x, z) - 0.05 ? '#8a7a6b' : undefined));
  // Snow under a low sun: it faces the light a little, so that the open stays clean paper and only real shadows are painted, in the colour of the hour.
  // Round the fire the snow goes: first a wet edge, then sand. uMelt = how far.
  const melt = { value: 0 }, beam = { value: 0 }, glow = { value: 0 }, HEAD = 'uniform float uMelt; uniform float uBeam; uniform float uGlow; vec3 own; vec3 warm(vec3 c, vec3 P, vec3 n) { float r = length(P.xz), k = uGlow * exp(-r * r * .085) * (.45 + .55 * clamp(-dot(normalize(vec3(P.x, -.4, P.z)), n) * .7 + .45, 0., 1.)); return mix(c, c * vec3(1.14, .80, .46) + vec3(.05, .02, 0.), k * .75); } float meltAt(vec3 P, float n) { float r = length(P.xz) + (n - .5) * 2.2; return smoothstep(uMelt + .10, uMelt - .16, r) * step(.01, uMelt); } float wetAt(vec3 P, float n) { float r = length(P.xz) + (n - .5) * 2.2; return smoothstep(uMelt + .02, uMelt - .10, r) * smoothstep(uMelt - .75, uMelt - .12, r) * step(.01, uMelt); }';
  ctx.add(g, { shadow: false, material: ctx.own(worldMaterial({ uniforms: { uMelt: melt, uBeam: beam, uGlow: glow }, head: HEAD, surface: 'N = normalize(N + uSun * .62);', frag: `
    float me = meltAt(W, nz.r * .7 + nf.g * .3); C = mix(C, mix(vec3(.86, .74, .55), vec3(.72, .60, .45), nz.g) * (.92 + .16 * nf.r), me); C = mix(C, vec3(.52, .43, .36), wetAt(W, nz.r * .7 + nf.g * .3) * .55); C = mix(C, vec3(1., .90, .58) * 1.04, uBeam * smoothstep(3.4, 1.2, length(W.xz)) * .8); C = warm(C, W, vec3(0., 1., 0.));
    float dark = (1. - sh) * smoothstep(.02, .16, nl); shadeOf = sat(max(dark, smoothstep(.50, .80, t) * .5)); tone *= 1. - .25 * dark;` })) });
  await ctx.breathe();

  // ── the ring: paving, bench, hearth
  const b = ctx.geo(5); b.paint({ word: fire, kind: 'stone' });
  { const r = rng(4); for (let i = 0; i < 58; i++) { const a = r() * TAU, q = 0.95 + Math.sqrt(r()) * 1.95, w = r.range(0.24, 0.44), x = Math.sin(a) * q, z = Math.cos(a) * q; b.ico(w, 1, { color: mix(P.stone, P.stoneDeep, r()), line: 'thin' }).noise(0.10, 2.2, i).scale(1, 0.13, 0.82).smooth(40).rotY(a + r.bell()).move(x, 0.005, z); } }
  for (const s of Object.values(SEATS)) {
    const N = 12, half = 39, pts: V2[] = [];
    for (let i = 0; i <= N; i++) { const a = (s.deg - half + (2 * half * i) / N) * D; pts.push([Math.sin(a) * RING.outer, Math.cos(a) * RING.outer]); }
    for (let i = N; i >= 0; i--) { const a = (s.deg - half + (2 * half * i) / N) * D; pts.push([Math.sin(a) * RING.inner, Math.cos(a) * RING.inner]); }
    b.group(() => {
      b.extrude(pts, 0.13, { bevel: 0.035, color: P.stone }).move(0, RING.h - 0.13, 0).jitter(0.008, 1);
      for (const k of [-0.68, 0, 0.68]) { const a = (s.deg + half * k) * D, m = (RING.inner + RING.outer) / 2; b.box(0.62, RING.h - 0.10, 0.34, { bevel: 0.05, color: P.stoneDeep, shade: 0.75 }).rotY(a).move(Math.sin(a) * m, 0, Math.cos(a) * m); }
    });
  }
  hearth(ctx, b);
  // where it is warm, the snow has gone from the bench too
  ctx.add(b, { material: ctx.own(worldMaterial({ uniforms: { uMelt: melt, uBeam: beam, uGlow: glow }, head: HEAD, surface: 'own = C;', frag: 'C = mix(C, own * (.95 + .10 * nf.g), meltAt(W, nz.r * .7 + nf.g * .3)); C = mix(C, vec3(1., .93, .70), uBeam * smoothstep(3.4, 1.2, length(W.xz)) * .55); C = warm(C, W, N);' })) });
  await ctx.breathe();

  // ── rocks along the brink, the spring, a pine that has seen a lot of wind
  const n = new Nature(ctx, { season: 'winter', ground: land, seed: 11 }), r = rng(21), cold = { color: '#8b95a3', moss: 0 };
  for (const [x, q, form] of [[-11.2, 1.15, 'crag'], [-10.0, 0.62, 'boulder'], [-7.1, 0.42, 'boulder'], [-6.3, 0.95, 'crag'], [-5.5, 0.38, 'slab'], [-3.5, 0.30, 'boulder'], [3.6, 0.34, 'slab'], [4.4, 0.55, 'boulder'], [12.6, 0.9, 'crag']] as const) { const z = brink(x) - 0.10 - q * 0.25; n.rock([x, land(x, z) - q * 0.10, z], { r: q, form, yaw: x * 2.1, seed: Math.round(x * 31) + 700, ...cold, color: r.pick(['#8b95a3', '#9aa3ae']) }); }
  await ctx.breathe();
  // the spring: a split rock, taller than Nagi
  for (const [x, z, q, form, sd] of [[8.6, -5.0, 1.55, 'crag', 3], [7.35, -5.05, 1.15, 'crag', 8], [9.9, -4.5, 1.25, 'boulder', 5], [8.0, -4.55, 0.62, 'boulder', 12], [9.0, -3.75, 0.48, 'slab', 14], [7.05, -4.2, 0.45, 'boulder', 17]] as const) n.rock([x, land(x, z) - 0.15, z], { r: q, form, seed: sd, yaw: sd, ...cold, color: q > 1 ? '#7f8b9b' : '#8b95a3' });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35, q = 0.24 + 0.10 * r(), x = SPRING.at[0] - 0.25 + Math.sin(a) * 1.28, z = SPRING.at[2] + 0.18 + Math.cos(a) * 0.98; if (z > SPRING.at[2] - 0.5) n.rock([x, POOL_Y - 0.14, z], { r: q, form: 'boulder', seed: 40 + i, yaw: i, ...cold, color: '#9aa3ae' }); }
  await ctx.breathe();
  n.pine([10.6, land(10.6, -6.2), -6.2], { h: 6.4, lean: -0.42, arm: -0.42, seed: 9, boughs: 6, yaw: 0.2 });
  for (const [x, z, q, sd] of [[-10.6, 2.6, 0.9, 31], [-9.4, 1.5, 0.5, 33], [12.6, 5.6, 0.8, 35], [6.9, 5.4, 0.35, 36], [3.3, 6.4, 0.42, 37], [-5.4, -3.9, 0.5, 38]] as const) n.rock([x, land(x, z) - 0.08, z], { r: q, seed: sd, yaw: sd, ...cold });
  await ctx.breathe();
  // dry grass that looks out of the snow
  for (const [x, z] of scatter([[-12, -4.2], [12.5, -4], [12.5, 7.5], [-12, 7.5]], 34, 1.2, rng(8), (x, z) => Math.hypot(x, z) < 4.2 || ditchAt(x, z) < 0.8 || z < brink(x) + 0.5 || (x > 5.8 && z > 2.6 && z < 5))) n.tuft([x, land(x, z), z], { h: 0.34, blades: 5, colors: ['#b9a886', '#a3987e'] });
  n.done();
  await ctx.breathe();

  // melt water, always in a hurry; and the basin it comes from, which is warm
  const w = ctx.geo(8), water = line.slice(1).map((p): V3 => [p[0], plain(p[0], p[2]) - 0.25, p[2]]);
  w.ribbon(water, (t) => lerp(0.80, 0.88, t), { kind: 'water', color: '#9cc4d6', double: false });
  { const [x, , z] = SPRING.at, y = POOL_Y; w.sheet(20, 3, (u, v) => { const a = u * TAU, r = v * (1.02 + 0.10 * Math.sin(a * 2 + 1)); return [x - 0.25 + Math.sin(a) * r * 1.15, y, z + 0.18 + Math.cos(a) * r * 0.86]; }, { closedU: true, kind: 'water', color: '#8fd0c6', double: true }); }
  ctx.add(w, { shadow: false });
  return { sky, land, snowId: snow, fire, melt, beam, glow };
}

/** Three stones carry a ring of stone; three poles lean on each other over it, and from them hangs a kettle. */
function hearth(ctx: SceneCtx, b: ReturnType<SceneCtx['geo']>): void {
  void ctx;
  const { r, h } = HEARTH;
  b.group(() => {
    b.lathe([[r - 0.24, h - 0.22], [r - 0.20, h - 0.02], [r - 0.02, h], [r, h - 0.03], [r - 0.02, h - 0.16], [r - 0.12, h - 0.34], [r - 0.30, 0.0], [0, 0.0]], { sides: 26, color: '#b9b2a2', crease: 32 }).jitter(0.006, 2);
    b.cyl(r - 0.22, r - 0.22, 0.02, { sides: 22, color: '#6d6a68', kind: 'matte', shade: 0.55 }).move(0, h - 0.17, 0);
  });
  // three poles that hold each other up. Take one away and the other two fall
  const top: V3 = [0.02, 2.42, 0];
  b.group(() => {
    for (const [i, a] of [-62, 62, 180].entries()) { const f = polar(a, 0.93, 0.02), k = 1.14 + 0.03 * i; b.tube([f, [lerp(f[0], top[0], 0.5) + 0.02, 1.2, lerp(f[2], top[2], 0.5)], [lerp(f[0], top[0], k), top[1] * k, lerp(f[2], top[2], k)]], (t) => 0.042 - 0.014 * t, { sides: 6, color: mix(P.bark, P.barkDeep, i / 3), kind: 'wood' }); }
    for (let i = 0; i < 4; i++) b.tube(Array.from({ length: 11 }, (_, k): V3 => { const a = (k / 10) * TAU; return [top[0] + Math.sin(a) * 0.066, top[1] - 0.05 + i * 0.032, top[2] + Math.cos(a) * 0.066]; }), 0.016, { sides: 4, color: '#cbb48a', kind: 'cloth' });
    b.rod([top[0], top[1], top[2]], [top[0], 1.80, top[2]], 0.012, { sides: 5, color: '#cbb48a', kind: 'cloth' }); b.tube([[top[0], 1.82, 0], [top[0] - 0.03, 1.79, 0], [top[0], 1.765, 0], [top[0] + 0.025, 1.785, 0]], 0.009, { sides: 5, color: '#3d3f49', kind: 'metal' }); // cord and hook
  }, { line: 'thin' });
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.3, q = 0.40; b.rod([Math.sin(a) * q, h - 0.10, Math.cos(a) * q], [-Math.sin(a) * q * 0.45, h + 0.05 + i * 0.022, -Math.cos(a) * q * 0.45], 0.055, { sides: 7, color: mix('#4a3a36', '#2e2830', (i % 3) / 2), kind: 'wood' }); }
}
