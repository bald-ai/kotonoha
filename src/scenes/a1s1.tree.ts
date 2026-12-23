/**
 * 1-1: the wood that is 木.
 *
 * Before: four dead pieces lie about the valley. Seen from look C, and only from there, they are the four strokes of 木.
 * After: one living tree. Every point of it lies on the same line of sight as before, so from look C nothing changes when they are swapped.
 * But its boughs also lean towards and away from that eye by just so much that it is a 木 from the big picture, too. It is one tree, from everywhere.
 */
import { Mesh } from 'three';
import { CH_ALWAYS, clamp, curve, Geo, lerp, rng, TAU, type V3 } from '../kit/geo';
import { MAT, worldMaterial } from '../core/materials';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { Leaves, PAL } from '../kit/nature';
import { AT, DEPTH, pull, treeStroke } from './a1s1.plan';

const BLACK = '#1d1a1e';
/** Half the width of each stroke along its length, in metres at full size: the pressure of a brush. */
const PRESS: readonly ((t: number) => number)[] = [
  (t) => 0.40 + 0.07 * Math.cos(t * 6.6) - 0.10 * Math.sin(t * Math.PI),                                // 1 bough: pressed at both ends
  (t) => 0.34 + 0.10 * t + 0.05 * Math.cos(t * 9),                                                      // 2 trunk
  (t) => 0.44 * Math.pow(1 - t, 0.62) + 0.07,                                                           // 3 left: runs out to a point
  (t) => 0.20 + 0.42 * Math.pow(clamp(t / 0.78, 0, 1), 1.5) * (t > 0.78 ? 1 - Math.pow((t - 0.78) / 0.22, 1.6) * 0.92 : 1), // 4 right: swells, then lifts
];
/** The stroke as a tube whose every point is `d(t)` metres from the eye. Thickness shrinks with it, so the picture stays. */
function strand(g: Geo, n: number, d: (t: number) => number, o: { sides?: number; seg?: number } = {}): V3[] {
  const seg = o.seg ?? 22, full = curve(treeStroke(n), seg), path = full.map((p, i) => pull(p, d(i / seg)));
  g.tube(path, (t) => PRESS[n](t) * d(t) / 19 * (1 + 0.05 * Math.sin(t * 31 + n * 2)), { sides: o.sides ?? 9 });
  return path;
}

/** Distances for the living tree. The left half of the picture leans towards look C, the right half away from it. */
const REACH = 4.2;
const LIVING: readonly ((t: number) => number)[] = [
  (t) => 19 + REACH * (t * 2 - 1) * 1.02,
  () => 19,
  (t) => 19 - REACH * Math.pow(t, 0.9),
  (t) => 19 + REACH * Math.pow(t, 0.9),
];

export interface Tree {
  /** Swap the four pieces for the one tree. */
  whole(on: boolean): void;
  /** Brushing: how alive the wood is, 0 dead ink .. 1 living bark. Without n for all of it, with n for one stroke. */
  awake(k: number, n?: number): void;
  /** Middle of the crown, where the red starts. */
  readonly heart: V3;
  /** Ends of the boughs, for birds and for the small stone. */
  readonly tips: V3[];
  /** The shadow of the crown. */
  crown(on: boolean): void;
}

export function tree(ctx: SceneCtx, word: number): Tree {
  // Dead wood is plain black ink in every state. As she brushes, life runs into it stroke by stroke: bark, and a thread of light along its edge.
  const alive = { value: new Float32Array(4) };
  const wood = (n: number) => ctx.own(worldMaterial({
    uniforms: { uAlive: alive }, head: 'uniform float uAlive[4];',
    surface: `float al = uAlive[${n}]; { float g = texture(uPaperT, vec2(uv.x * .16 + W.y * .05, uv.y * 1.3)).a; C = mix(C, mix(vec3(.26, .155, .125), vec3(.50, .33, .23), smoothstep(.42, .70, g)), al); }`,
  }));
  // the trunk is always there: a dead mast with a few roots
  const t = ctx.geo(31);
  t.paint({ kind: 'matte', color: BLACK, word: CH_ALWAYS, line: 'normal' });
  const id = t.newId();
  t.group(() => {
    strand(t, 1, LIVING[1], { sides: 11, seg: 26 });
    const r = rng(5), f = AT.tree;
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r() * 0.5, l = r.range(0.9, 1.7) * (Math.abs(Math.cos(a)) > 0.7 ? 1 : 0.7); t.tube(curve([[f[0] + Math.cos(a) * 0.12, f[1] + 0.75, f[2] + Math.sin(a) * 0.12], [f[0] + Math.cos(a) * 0.5, f[1] + 0.18, f[2] + Math.sin(a) * 0.42], [f[0] + Math.cos(a + 0.2) * l, f[1] - 0.16, f[2] + Math.sin(a + 0.2) * l * 0.8]], 6), (k) => lerp(0.24, 0.05, k), { sides: 6 }); }
  }, { id });
  ctx.add(t, { material: wood(1) });

  // before: the pieces. after: the boughs of the living tree
  const pieces: Mesh[] = [], boughs: Mesh[] = [], tips: V3[] = [];
  for (const n of [0, 2, 3]) {
    const p = ctx.geo(32 + n), b = ctx.geo(36 + n), m = wood(n);
    for (const x of [p, b]) x.paint({ kind: 'matte', color: BLACK, word: CH_ALWAYS, line: 'normal' });
    strand(p, n, () => DEPTH[n], { sides: n === 3 ? 7 : 9 });
    let s: V3[] = []; b.group(() => { s = strand(b, n, LIVING[n], { sides: 9, seg: 26 }); }, { id });
    if (n === 0) tips.push(s[0]); tips.push(s[s.length - 1]);
    pieces.push(ctx.prop(p, { material: m })); const q = ctx.prop(b, { material: m }); q.visible = false; boughs.push(q);
  }
  const top = pull(treeStroke(1)[0], 19); tips.push(top);

  // leaves that wait for the word
  const leaves = new Leaves(), r = rng(77), C = PAL.maple.autumn, crownId = 240;
  const cloud = (c: V3, w: number, h: number, count: number, lumps: number) => {
    for (let k = 0; k < lumps; k++) {
      const u = lumps > 1 ? (k / (lumps - 1)) * 2 - 1 : 0, q = w * (0.62 - 0.2 * Math.abs(u)) * r.range(0.9, 1.12), cx = c[0] + u * w * 0.66, cy = c[1] + (1 - u * u) * h * 0.42 + r.bell() * h * 0.1, cz = c[2] + r.bell() * w * 0.35;
      for (let i = 0; i < 7; i++) { const a = r() * TAU, e = Math.sqrt(r()) * 0.62; leaves.add([cx + Math.cos(a) * e * q, cy + r.range(-0.06, 0.3) * h, cz + Math.sin(a) * e * q * 0.6 - 0.15], q * r.range(0.30, 0.42), { shape: 'dab', color: r.pick(['#8f2c1c', '#a53420', '#b93a22']), shade: 0.4, rot: r() * TAU, normal: [Math.cos(a) * 0.3, 0.5, 0.8], sway: 0.3, word, id: crownId, grow: true }); }
      for (let i = 0; i < count / lumps; i++) {
        const a = r() * TAU, el = Math.pow(r(), 0.75), x = Math.cos(a) * Math.sqrt(1 - el * el * 0.86), z = Math.sin(a) * Math.sqrt(1 - el * el * 0.86), y = el, fall = r() < 0.16 ? -0.28 * r() : 0, k2 = r.range(0.80, 1.06), hi = clamp(0.30 + y * 0.62 + r.bell() * 0.22, 0, 0.999);
        leaves.add([cx + x * q * k2, cy + (y * 0.62 + fall) * h * k2, cz + z * q * 0.72 * k2 + 0.03], 0.155 * r.range(0.72, 1.3), { shape: 'maple', color: C[Math.floor(hi * C.length)], shade: clamp(0.36 + y * 0.5 + r.bell() * 0.22, 0.08, 1), rot: r() * TAU, thin: r() * 0.45, normal: [x * 0.8, y * 0.8 + 0.4, z * 0.5 + 0.45], sway: 0.42, word, id: crownId, grow: true });
      }
    }
  };
  const [bl, br, ll, lr] = tips;
  cloud([top[0], top[1] + 0.35, top[2]], 2.7, 1.9, 760, 5);
  cloud([lerp(top[0], bl[0], 0.42), top[1] - 1.5, top[2] - 0.4], 1.5, 1.0, 230, 3); cloud([lerp(top[0], br[0], 0.42), top[1] - 1.2, top[2] + 0.4], 1.5, 1.0, 230, 3);
  cloud([bl[0] - 0.3, bl[1] + 0.35, bl[2]], 2.0, 1.25, 420, 4); cloud([br[0] + 0.4, br[1] + 0.35, br[2]], 2.0, 1.25, 420, 4);
  cloud([ll[0] - 0.2, ll[1] + 0.2, ll[2]], 1.15, 0.72, 170, 3); cloud([lr[0] + 0.3, lr[1] + 0.2, lr[2]], 1.15, 0.72, 170, 3);
  leaves.mesh(ctx);

  // shade under a crown of cards: a few lumps that only the light can see
  const s = new Geo(9), lump = (c: V3, w: number, h: number) => { s.ico(1, 1).scale(w, h, w * 0.7).move(c[0], c[1] + h * 0.35, c[2]); };
  lump(top, 2.3, 1.2); lump(bl, 1.6, 0.8); lump(br, 1.6, 0.8); lump(ll, 0.95, 0.45); lump(lr, 0.95, 0.45);
  const shade = new Mesh(s.bake(), MAT.worldDepth);
  shade.matrixAutoUpdate = shade.matrixWorldAutoUpdate = false; shade.visible = false; ctx.castStill.add(shade); ctx.own(shade.geometry);

  return {
    heart: [top[0], top[1] - 2.2, top[2]], tips,
    whole(on) { for (const m of pieces) m.visible = !on; for (const m of boughs) m.visible = on; },
    awake(k, n) { if (n === undefined) alive.value.fill(k); else void ctx.tween(0.7, (t) => { alive.value[n] = t; }); },
    crown(on) { if (shade.visible !== on) { shade.visible = on; ctx.app.shadows.dirty = true; } },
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
