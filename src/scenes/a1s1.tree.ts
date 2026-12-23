/**
 * 1-1: the wood that is 木.
 *
 * Before: four dead pieces lie about the valley. Seen from look C, and only from there, they are the four strokes of 木.
 * After: one living tree. Every point of it lies on the same line of sight as before, so from look C nothing changes when they are swapped.
 * But its boughs also lean towards and away from that eye by just so much that it is a 木 from the big picture, too. It is one tree, from everywhere.
 * While the camera walks round, the strokes slim down to boughs, twigs run out of them, and then the leaves open.
 */
import { Mesh } from 'three';
import { CH_ALWAYS, clamp, curve, Geo, lerp, rng, smoothstep, TAU, type V3 } from '../kit/geo';
import { MAT, worldMaterial } from '../core/materials';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { Leaves, PAL } from '../kit/nature';
import { floor } from './a1s1.land';
import { AT, DEPTH, EYE_C, pull, shoreL, shoreR, treeStroke, WATER } from './a1s1.plan';

const BLACK = '#1d1a1e';
/** Half the width of each stroke along its length, in metres at full size: the pressure of a brush. */
const PRESS: readonly ((t: number) => number)[] = [
  (t) => 0.40 + 0.07 * Math.cos(t * 6.6) - 0.10 * Math.sin(t * Math.PI),                                // 1 bough: pressed at both ends
  (t) => 0.34 + 0.10 * t + 0.05 * Math.cos(t * 9),                                                      // 2 trunk
  (t) => 0.44 * Math.pow(1 - t, 0.62) + 0.07,                                                           // 3 left: runs out to a point
  (t) => 0.20 + 0.42 * Math.pow(clamp(t / 0.78, 0, 1), 1.5) * (t > 0.78 ? 1 - Math.pow((t - 0.78) / 0.22, 1.6) * 0.92 : 1), // 4 right: swells, then lifts
];
/** How thick a living bough is at the same place. While the camera walks round, the strokes slim down to this. */
const GROWN: readonly ((t: number) => number)[] = [
  (t) => 0.30 - 0.20 * Math.abs(t * 2 - 1),
  (t) => 0.17 + 0.29 * Math.pow(t, 0.8),
  (t) => 0.30 * (1 - t) + 0.055,
  (t) => 0.31 * (1 - t) + 0.055,
];
/** How far the end of a bough rises when the tree wakes up: it stretches. In metres. */
const STRETCH = [0.35, 0, 2.3, 2.5] as const;
/** The stroke as a tube whose every point is `d(t)` metres from the eye. Thickness shrinks with it, so the picture stays. */
function strand(g: Geo, n: number, d: (t: number) => number, o: { sides?: number; seg?: number; grown?: boolean } = {}): V3[] {
  const seg = o.seg ?? 22, full = curve(treeStroke(n), seg), path = full.map((p, i) => pull(p, d(i / seg))), v0 = g.nv, S = o.sides ?? 9, rough = (t: number) => 1 + 0.05 * Math.sin(t * 31 + n * 2);
  // both ends are closed by one more ring that is nearly a point, so that they shrink with the rest when the tree is grown
  const beyond = (a: V3, b: V3): V3 => { const l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1; return [a[0] + (a[0] - b[0]) / l * 0.05, a[1] + (a[1] - b[1]) / l * 0.05, a[2] + (a[2] - b[2]) / l * 0.05]; };
  const all = [beyond(path[0], path[1]), ...path, beyond(path[seg], path[seg - 1])], at = (i: number) => clamp((i - 1) / seg, 0, 1), thick = (i: number) => { const t = at(i); return i === 0 || i === seg + 2 ? 0.02 : PRESS[n](t) * d(t) / 19 * rough(t); };
  g.tube(all, (t) => thick(Math.round(t * (seg + 2))), { sides: S, caps: false });
  // how much the bark has to give, in centimetres + 20, travels in front of the point of uv.y
  for (let v = v0; v < g.nv; v++) { const i = Math.floor((v - v0) / (S + 1)), t = at(i), give = o.grown ? Math.min(thick(i) - 0.01, (PRESS[n](t) - GROWN[n](t)) * d(t) / 19) : 0; g.uvs[v * 2] = t; g.uvs[v * 2 + 1] = clamp(g.uvs[v * 2 + 1], 0, 1) * 0.98 + clamp(Math.round((give + 0.2) * 100), 0, 90); }
  return path;
}

/** Distances for the living tree: it leans over the river, towards look C, with the half that is right in that view, and back over the terrace with the other. */
const sway = (t: number): number => 19 + 0.42 * Math.sin(3.4 * t - 0.26);         // the trunk, top to foot: a slow bend that only the big picture sees
const FORK = sway(0.33);
const LIVING: readonly ((t: number) => number)[] = [
  (t) => FORK - 4.1 * (t * 2 - 1),
  sway,
  (t) => FORK + 3.5 * Math.pow(t, 0.9),
  (t) => FORK - 4.0 * Math.pow(t, 0.9),
];
/** The crown: flat clouds one above the other, as the maples stand in old prints. x, y, z, half width, height, leaves. */
const PADS: readonly (readonly [number, number, number, number, number, number])[] = [
  [11.7, 11.35, -3.7, 2.35, 1.30, 580], [9.35, 10.15, -3.0, 2.05, 1.10, 450], [14.2, 10.45, -4.7, 2.15, 1.15, 450],
  [7.35, 8.65, -2.0, 1.95, 1.00, 390], [16.4, 9.0, -5.9, 1.95, 1.00, 390], [11.1, 9.05, -2.0, 1.95, 1.00, 400],
  [6.35, 6.75, -0.9, 1.65, 0.82, 330], [16.6, 7.35, -7.3, 1.6, 0.80, 290], [7.0, 5.0, -0.4, 1.55, 0.74, 300], [15.2, 5.75, -7.7, 1.5, 0.72, 270],
];

export interface Tree {
  /** Swap the four pieces for the one tree. */
  whole(on: boolean): void;
  /** Brushing: how alive the wood is, 0 dead ink .. 1 living bark. Without n for all of it, with n for one stroke. */
  awake(k: number, n?: number): void;
  /** 0 = exactly the brush strokes .. 1 = a grown tree: boughs slim down, twigs run out of them. */
  grown(k: number): void;
  /** Middle of the crown, where the red starts. */
  readonly heart: V3;
  /** The shadow of the crown. */
  crown(on: boolean): void;
}

export async function tree(ctx: SceneCtx, word: number): Promise<Tree> {
  // Dead wood is plain black ink in every state. As she brushes, life runs into it stroke by stroke: bark, and a thread of light along its edge.
  const alive = { value: new Float32Array(4) }, grow = { value: 0 }, twig = { value: 0 }, deep = { value: 1 };
  // Before it wakes up the living tree is as flat as the sign: what reaches back over the terrace is pulled up to the trunk along the lines of sight of look C.
  const UNFOLD = `{ vec3 eye = vec3(${EYE_C.map((x) => x.toFixed(2)).join(', ')}); float d = wp.x - eye.x; if (d > 19.) wp = eye + (wp - eye) * ((19. + (d - 19.) * uDeep) / d); }`;
  // dead: charred wood, no colour at all: ink that ran dry in streaks along the grain, a paler side where the sun meets it, long cracks. alive: bark
  const BARK = `{ float g = texture(uPaperT, vec2(uv.x * 1.2 + W.y * .05, fract(uv.y) * 1.3)).a, g2 = texture(uPaperT, vec2(uv.x * 2.6 + .3, fract(uv.y) * .7 + W.y * .02)).a;
    float li = smoothstep(-.15, .75, dot(N, uSun)), crack = smoothstep(.40, .30, texture(uPaperT, vec2(uv.x * .55 + .2, fract(uv.y) * 2.1 + .37)).a);
    C = mix(mix(vec3(.27, .245, .255), vec3(.68, .64, .61), clamp((smoothstep(.46, .76, g) * .62 + smoothstep(.60, .84, g2) * .30) * (.40 + .75 * li) + .15 * li, 0., 1.)) * (1. - .55 * crack), mix(vec3(.40, .26, .21), vec3(.66, .47, .35), smoothstep(.42, .70, g)), al); }`;
  const wood = (n: number) => ctx.own(worldMaterial({
    uniforms: { uAlive: alive, uGrown: grow, uDeep: deep }, head: 'uniform float uAlive[4]; uniform float uGrown, uDeep;', // uv: along the stroke 0..1, across + what the bark gives
    vert: `wp -= n * (floor(uv.y) * .01 - .2) * uGrown; ${STRETCH[n] ? `{ float q = ${n === 0 ? 'abs(uv.x * 2. - 1.)' : 'uv.x'}; wp.y += uGrown * ${STRETCH[n].toFixed(2)} * q * q; } ${UNFOLD}` : ''}`, surface: `float al = uAlive[${n}]; ${BARK}`,
  }));
  // the trunk is always there: a dead mast with a few roots
  const t = ctx.geo(31);
  t.paint({ kind: 'matte', color: BLACK, word: CH_ALWAYS, line: 'normal' });
  const id = t.newId();
  t.group(() => {
    const r = rng(5), f = AT.tree, mid = strand(t, 1, LIVING[1], { sides: 11, seg: 26, grown: true });
    // seen from the river it is a slender old trunk: flat in the direction of look C, where nobody can tell
    for (let v = 0; v < t.nv; v++) { const c = mid[clamp(Math.floor(v / 12) - 1, 0, 26)][0]; t.pos[v * 3] = c + (t.pos[v * 3] - c) * 0.70; }
    const v0 = t.nv;
    // broken branches. They all point at that eye or away from it, so that from there they are not
    for (const [k, l, up, r0] of [[0.10, -0.95, 0.50, 0.13], [0.20, 0.80, 0.42, 0.12], [0.30, -1.25, 0.34, 0.14], [0.45, 0.60, 0.30, 0.10]] as const) { const c = mid[Math.round(k * 26)], q = Math.sign(l) * 0.16; t.tube([[c[0] + q, c[1], c[2]], [c[0] + l * 0.55, c[1] + up * 0.45, c[2] + 0.03], [c[0] + l, c[1] + up, c[2] - 0.02]], (u) => lerp(r0, r0 * 0.42, u), { sides: 6 }); }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r() * 0.5, l = r.range(0.9, 1.7) * (Math.abs(Math.cos(a)) > 0.7 ? 1 : 0.7); t.tube(curve([[f[0] + Math.cos(a) * 0.12, f[1] + 0.75, f[2] + Math.sin(a) * 0.12], [f[0] + Math.cos(a) * 0.5, f[1] + 0.18, f[2] + Math.sin(a) * 0.42], [f[0] + Math.cos(a + 0.2) * l, f[1] - 0.16, f[2] + Math.sin(a + 0.2) * l * 0.8]], 6), (k) => lerp(0.24, 0.05, k), { sides: 6 }); }
    for (let v = v0; v < t.nv; v++) t.uvs[v * 2 + 1] = clamp(t.uvs[v * 2 + 1], 0, 1) * 0.98 + 20;
  }, { id });
  ctx.add(t, { material: wood(1) });

  // before: the pieces. after: the boughs of the living tree
  const pieces: Mesh[] = [], boughs: Mesh[] = [], S: V3[][] = [[], [], [], []];
  for (const n of [0, 2, 3]) {
    const p = ctx.geo(32 + n), b = ctx.geo(36 + n), m = wood(n);
    for (const x of [p, b]) x.paint({ kind: 'matte', color: BLACK, word: CH_ALWAYS, line: 'normal' });
    strand(p, n, () => DEPTH[n], { sides: n === 3 ? 7 : 9 });
    b.group(() => { S[n] = strand(b, n, LIVING[n], { sides: 9, seg: 26, grown: true }); }, { id });
    pieces.push(ctx.prop(p, { material: m })); const q = ctx.prop(b, { material: m }); q.visible = false; boughs.push(q);
  }
  const top = pull(treeStroke(1)[0], sway(0)), on = (n: number, k: number): V3 => { const p = S[n][Math.round(k * (S[n].length - 1))], q = n === 0 ? Math.abs(k * 2 - 1) : k; return [p[0], p[1] + STRETCH[n] * q * q, p[2]]; };

  await ctx.breathe();
  // twigs: they run out of the boughs like lines out of a brush
  const w = ctx.geo(44); w.paint({ kind: 'matte', color: BLACK, word: CH_ALWAYS, line: 'thin' });
  w.group(() => {
    // uv.x: when it comes (the side twigs wait until the first has reached them), uv.y: how far its foot still has to rise with the bough, in centimetres
    const r = rng(12), limb = (a: V3, b: V3, r0: number, side: number, lift: number, t0 = 0) => { const v0 = w.nv, m: V3 = [lerp(a[0], b[0], 0.45), lerp(a[1], b[1], 0.62) + 0.1, lerp(a[2], b[2], 0.45) + side]; w.tube(curve([a, m, b], 9), (k) => lerp(r0, r0 * 0.22, k), { sides: 6 }); for (let v = v0; v < w.nv; v++) { w.uvs[v * 2] = lerp(t0, 1, Math.min(1, Math.floor((v - v0) / 7) / 9)); w.uvs[v * 2 + 1] = clamp(w.uvs[v * 2 + 1], 0, 1) * 0.98 + Math.round(lift * 100); } return m; };
    const from: V3[] = [[top[0], top[1] - 0.3, top[2]], [top[0], top[1] - 0.9, top[2]], [top[0], top[1] - 0.7, top[2]], on(0, 0.80), on(0, 0.20), [top[0], top[1] - 0.5, top[2]], on(0, 0.97), on(0, 0.03), on(3, 0.93), on(2, 0.94)], R = [0.17, 0.14, 0.14, 0.11, 0.11, 0.12, 0.10, 0.10, 0.07, 0.07];
    const lift = [0, 0, 0, STRETCH[0] * 0.36, STRETCH[0] * 0.36, 0, STRETCH[0] * 0.88, STRETCH[0] * 0.88, STRETCH[3] * 0.865, STRETCH[2] * 0.884];
    for (const [i, p] of PADS.entries()) {
      const c: V3 = [p[0], p[1] + p[4] * 0.2, p[2]], m = limb(from[i], c, R[i], r.bell() * 0.3, lift[i]);
      for (const s of [-1, 1]) limb(m, [p[0] + s * p[3] * 0.62, p[1] + p[4] * 0.12, p[2] + r.bell() * 0.4], R[i] * 0.55, r.bell() * 0.2, lift[i] * 0.73, 0.46);
    }
  }, { id });
  const twigs = ctx.prop(w, { material: ctx.own(worldMaterial({ uniforms: { uTwig: twig, uGrown: grow, uDeep: deep }, head: 'uniform float uTwig, uGrown, uDeep;', vert: `wp.y -= (1. - uGrown) * floor(uv.y) * .01 * (1. - uv.x * .6); ${UNFOLD}`, surface: `if (uv.x > uTwig) discard; float al = 1.; ${BARK}` })) }); twigs.visible = false;

  await ctx.breathe();
  // leaves that wait for the word
  const leaves = new Leaves(), r = rng(77), C = PAL.maple.autumn, crownId = 240;
  for (const [px, py, pz, W, h, count] of PADS) {
    const lumps = W > 1.8 ? 5 : W > 1.2 ? 4 : 3;
    for (let k = 0; k < lumps; k++) {
      const u = (k / (lumps - 1)) * 2 - 1, q = W * (0.60 - 0.2 * Math.abs(u)) * r.range(0.9, 1.12), cx = px + u * W * 0.66, cy = py + (1 - u * u) * h * 0.34 + r.bell() * h * 0.1, cz = pz + r.bell() * W * 0.35;
      for (let i = 0; i < 6; i++) { const a = r() * TAU, e = Math.sqrt(r()) * 0.62; leaves.add([cx + Math.cos(a) * e * q, cy + r.range(-0.10, 0.22) * h, cz + Math.sin(a) * e * q * 0.6 - 0.15], q * r.range(0.26, 0.38), { shape: 'dab', color: r.pick(['#8f2c1c', '#a53420', '#b93a22']), shade: 0.4, rot: r() * TAU, normal: [Math.cos(a) * 0.3, 0.5, 0.8], sway: 0.3, word, id: crownId, grow: true }); }
      for (let i = 0; i < count / lumps; i++) {
        const a = r() * TAU, el = Math.pow(r(), 0.75), x = Math.cos(a) * Math.sqrt(1 - el * el * 0.86), z = Math.sin(a) * Math.sqrt(1 - el * el * 0.86), fall = r() < 0.18 ? -0.34 * r() : 0, k2 = r.range(0.80, 1.08), hi = clamp(0.30 + el * 0.62 + r.bell() * 0.22, 0, 0.999);
        leaves.add([cx + x * q * k2, cy + (el * 0.62 + fall) * h * k2, cz + z * q * 0.72 * k2 + 0.03], 0.15 * r.range(0.72, 1.3), { shape: 'maple', color: C[Math.floor(hi * C.length)], shade: clamp(0.36 + el * 0.5 + r.bell() * 0.22, 0.08, 1), rot: r() * TAU, thin: r() * 0.45, normal: [x * 0.8, el * 0.8 + 0.4, z * 0.5 + 0.45], sway: 0.42, word, id: crownId, grow: true });
      }
    }
  }
  // and those that have come down already: on the grass, on the root, on the water
  for (let i = 0; i < 300; i++) { const a = r() * TAU, e = Math.sqrt(r()), x = AT.tree[0] - 1.6 + Math.cos(a) * e * 6.6, z = AT.tree[2] + 2.0 + Math.sin(a) * e * 5.2, wet = x > shoreL(z) + 0.4 && x < shoreR(z) - 0.2; leaves.add([x, wet ? WATER + 0.03 : floor(x, z) + 0.03, z], (wet ? 0.12 : 0.105) * r.range(0.8, 1.3), { shape: 'maple', color: r.pick(C), thin: 0.55, rot: r() * TAU, normal: [0, 1, 0.1], sway: 0, word, grow: true }); }
  await ctx.breathe();
  leaves.mesh(ctx);

  // shade under a crown of cards: a few lumps that only the light can see
  const s = new Geo(9);
  for (const [x, y, z, W, h] of PADS) s.ico(1, 1).scale(W * 0.92, h * 0.7, W * 0.62).move(x, y + h * 0.25, z);
  const shade = new Mesh(s.bake(), MAT.worldDepth);
  shade.matrixAutoUpdate = shade.matrixWorldAutoUpdate = false; shade.visible = false; ctx.castStill.add(shade); ctx.own(shade.geometry);

  return {
    heart: [11.3, 8.9, -2.9],
    whole(yes) { for (const m of pieces) m.visible = !yes; for (const m of boughs) m.visible = yes; },
    awake(k, n) { if (n === undefined) alive.value.fill(k); else void ctx.tween(0.7, (q) => { alive.value[n] = q; }); },
    grown(k) { grow.value = clamp(k * 1.25, 0, 1); deep.value = lerp(0.12, 1, smoothstep(0.12, 0.6, k)); twig.value = clamp((k - 0.2) / 0.8, 0, 1) * 1.02; twigs.visible = k > 0.2; },
    crown(yes) { if (shade.visible !== yes) { shade.visible = yes; ctx.app.shadows.dirty = true; } },
  };
}

// ------------------------------------------------------------------ the root that mends the bridge

const ROOT: V3[] = [[11.0, 0.55, -2.6], [10.2, 0.62, -0.6], [9.2, 0.62, 1.6], [8.0, 0.72, 2.8], [6.6, 1.10, 3.1], [5.2, 1.34, 2.95], [3.9, 1.44, 3.05], [2.7, 1.40, 3.0], [1.9, 1.34, 2.75], [1.2, 1.18, 2.45]];
const JOINTS = 16;
/** Joints one behind the other: scaling joint n from 0 to 1 lets the root grow out of joint n-1. No uploads, only numbers. */
const RIG = new Rig(Array.from({ length: JOINTS }, (_, i) => { const c = curve(ROOT, JOINTS - 1)[i]; return [`r${i}`, i ? `r${i - 1}` : null, c] as const; }));
export interface Root { grow(k: number): void; readonly line: V3[] }
/** Height of the walkway on the root at x. */
export const rootDeck = (x: number): number => { const c = ROOT; for (let i = 1; i < c.length; i++) if (x >= c[i][0]) { const a = c[i - 1], b = c[i], t = (x - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], clamp(t, 0, 1)) + 0.24; } return c[c.length - 1][1]; };
export function root(ctx: SceneCtx, word: number): Root {
  const g = new Geo(41), line = curve(ROOT, 60), w = (t: number) => lerp(0.62, 0.34, t) * (1 + 0.08 * Math.sin(t * 23));
  g.paint({ kind: 'wood', color: '#5a3d36', word });
  const part = g.group(() => {
    // broad and flat on top: three strands grown together, so that she can walk on it
    g.tube(line, (t) => w(t) * 0.62, { sides: 9 });
    g.tube(line.map((p, i) => [p[0], p[1] + 0.02, p[2] + 0.30 * Math.sin(i * 0.16 + 0.4) + 0.16] as V3), (t) => w(t) * 0.42, { sides: 7 });
    g.tube(line.map((p, i) => [p[0], p[1] - 0.05, p[2] - 0.30 * Math.cos(i * 0.13) - 0.10] as V3), (t) => w(t) * 0.40, { sides: 7 });
    const r = rng(8);
    for (let i = 0; i < 9; i++) { const k = 12 + i * 5, p = line[Math.min(59, k)], s = r.sign(); g.tube(curve([[p[0], p[1], p[2] + s * 0.2], [p[0] - 0.25, p[1] + r.range(-0.25, 0.1), p[2] + s * 0.55], [p[0] - r.range(0.3, 0.7), p[1] - r.range(0.3, 0.7), p[2] + s * r.range(0.6, 0.9)]], 6), (t) => lerp(0.075, 0.018, t), { sides: 5 }); }
  }, { oneId: true });
  part.tint((x, y, z) => (y > 1.0 + 0.2 * Math.sin(x * 3 + z * 5) ? '#7d5441' : undefined));
  // every vertex belongs to the two joints around it
  const J = RIG.rest, n = JOINTS;
  g.boned = true;
  for (let v = 0; v < g.nv; v++) {
    const x = g.pos[v * 3], z = g.pos[v * 3 + 2]; let best = 0, bd = 1e9, bt = 0;
    for (let i = 0; i + 1 < n; i++) { const ax = J[i * 3], az = J[i * 3 + 2], dx = J[i * 3 + 3] - ax, dz = J[i * 3 + 5] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < bd) { bd = d; best = i; bt = t; } }
    g.bon[v * 4] = best; g.bon[v * 4 + 1] = best + 1; g.bon[v * 4 + 2] = Math.round(bt * 255);
  }
  const p = new Puppet(RIG, g.bake()), zero = { x: 0, y: 0, z: 0 };
  ctx.scene.add(p.mesh); ctx.castStill.add(p.shadow); ctx.own(p);
  const grow = (k: number) => {
    for (let i = 0; i < n; i++) { const s = clamp(k * (n + 2) - i, 0, 1), e = i ? 1 + 2.2 * (s - 1) ** 3 + 1.2 * (s - 1) ** 2 : s, q = p.list[i], v = Math.max(1e-3, e); q.sx = q.sy = q.sz = i === 0 ? Math.max(1e-3, s) : v; }
    p.place(zero, 0, 1); p.visible = k > 0.001; ctx.app.shadows.dirty = true;
  };
  grow(0);
  return { grow, line };
}
