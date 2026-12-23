/**
 * The guard. A roadside slab of 2.8 metres on two tiny feet, with a groove down his back exactly as wide as a tree.
 * Nobody ever told him that he may sit down. He is not tired. He says so in his sleep.
 *
 *   const guard = ctx.actor(new Guard({ word: ctx.ch('休') }), [0, 0, 3]);
 *   guard.settle('doze');  await guard.play('jolt');  await guard.play('point');  guard.settle('sleep');
 *
 * Asleep he leans BACKWARDS: put his back to a tree, 1.05 m in front of its middle (LEAN), and he fits.
 */
import type { BufferAttribute, BufferGeometry } from 'three';
import { CH_ALWAYS, Geo, clamp, curve, len3, noise3, type Part, type V2, type V3 } from '../kit/geo';
import { Rig } from '../core/puppet';
import { Performer, type Clip } from '../chars';

const TAU = Math.PI * 2;
const ramp = (t: number, a: number, b: number): number => { const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return x * x * (3 - 2 * x); };
const hold = (t: number, a: number, b: number, c: number, d: number): number => ramp(t, a, b) * (1 - ramp(t, c, d));
const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
const wave = (t: number, hz: number, phase = 0): number => Math.sin((t * hz + phase) * TAU);

const RIG = new Rig([
  ['root', null, [0, 0, 0]], ['hips', 'root', [0, 0.16, 0]], ['mid', 'hips', [0, 0.95, 0]], ['top', 'mid', [0, 1.62, 0]],
  ['eyes', 'top', [0, 2.04, 0.42]], ['lidL', 'top', [0.265, 2.05, 0.335]], ['lidR', 'top', [-0.265, 2.05, 0.335]], ['browL', 'top', [0.27, 2.29, 0.41]], ['browR', 'top', [-0.27, 2.29, 0.41]],
  ['line', 'top', [0, 1.60, 0.41]], ['mouth', 'top', [0, 1.62, 0.41]], ['cap', 'top', [0, 2.62, 0]],
  ['armL', 'mid', [0.86, 1.52, 0]], ['foreL', 'armL', [0.86, 1.06, 0]], ['armR', 'mid', [-0.86, 1.52, 0]], ['foreR', 'armR', [-0.86, 1.06, 0]],
  ['footL', 'root', [0.29, 0.14, 0.02]], ['footR', 'root', [-0.29, 0.14, 0.02]], ['handL', 'foreL', [0.86, 0.68, 0]], ['handR', 'foreR', [-0.86, 0.68, 0]], ['staff', 'handR', [-0.86, 0.58, 0.02]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id;

/** Radius of the groove; trunks up to this size fit. */
export const GROOVE = 0.27;
/** How far his heels stand in front of the middle of the tree, and how far he leans back, radians. */
export const LEAN = { out: 1.06, angle: 0.30 } as const;

// height, half width, half depth
const SHAPE: readonly V3[] = [[0.13, 0.50, 0.22], [0.17, 0.68, 0.33], [0.30, 0.755, 0.385], [0.90, 0.79, 0.41], [1.50, 0.805, 0.415], [2.10, 0.80, 0.405], [2.44, 0.765, 0.385], [2.64, 0.665, 0.345], [2.76, 0.45, 0.25], [2.81, 0.02, 0.02]];
const at = (v: number): V3 => { const f = clamp(v, 0, 1) * (SHAPE.length - 1), i = Math.min(SHAPE.length - 2, Math.floor(f)), k = f - i, a = SHAPE[i], b = SHAPE[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
/** The ground plan, half of it, front middle to back middle: a slab with worn corners and the groove. */
const plan = (w: number, d: number, g: number): V2[] => {
  const G = Math.min(GROOVE, w * 0.45);
  const half: V2[] = [[0, d], [w * 0.34, d * 1.005], [w * 0.70, d * 0.985], [w * 0.915, d * 0.86], [w * 0.99, d * 0.56], [w, d * 0.10], [w * 0.995, -d * 0.40], [w * 0.955, -d * 0.76], [w * 0.82, -d * 0.955], [w * 0.60, -d], [G * 1.12, -d], [G * 0.97, -d + G * 0.24 * g], [G * 0.72, -d + G * 0.68 * g], [G * 0.38, -d + G * 0.92 * g], [0, -d + G * 1.0 * g]];
  return [...half, ...half.slice(1, -1).reverse().map(([x, z]): V2 => [-x, z])];
};

/** A few corners that broke off long ago, and flat places where somebody once began to carve: [nx, ny, nz, distance]. */
const CUTS: readonly (readonly [number, number, number, number])[] = [[-0.62, 0.78, 0.06, 2.42], [0.80, 0.56, 0.20, 2.02], [0.93, 0.10, 0.35, 0.985], [-0.95, -0.05, 0.30, 0.86], [0.30, 0.06, 0.95, 0.545], [-0.42, 0.20, 0.885, 0.90], [-0.55, -0.62, 0.56, 0.32]];
/** From the regular slab to the one that has stood here for a thousand winters. */
function weather(p: [number, number, number], y: number): void {
  const s = noise3(p[0] * 1.5, y * 1.4, p[2] * 1.5 + 4, 6) * 0.032, l = Math.hypot(p[0], p[2]) || 1; p[0] += (p[0] / l) * s; p[2] += (p[2] / l) * s;
  for (const [a, b, c, d] of CUTS) { const e = p[0] * a + p[1] * b + p[2] * c - d; if (e > 0) { p[0] -= a * e * 0.94; p[1] -= b * e * 0.94; p[2] -= c * e * 0.94; } }
}
/** The front of the slab at (x, y): for things that lie on it. */
function front(x: number, y: number, up = 0.004): V3 {
  let i = 0; while (i < SHAPE.length - 2 && SHAPE[i + 1][0] < y) i++;
  const a = SHAPE[i], b = SHAPE[i + 1], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), w = a[1] + (b[1] - a[1]) * k, d = a[2] + (b[2] - a[2]) * k, P = plan(w, d, 0), ax = Math.abs(x);
  let n = 0; while (n < 5 && P[n + 1][0] < ax) n++;
  const q = clamp((ax - P[n][0]) / (P[n + 1][0] - P[n][0]), 0, 1), p: [number, number, number] = [x, y, P[n][1] + (P[n + 1][1] - P[n][1]) * q]; weather(p, y); return [p[0], p[1], p[2] + up];
}

/** Which joints carry a height of the slab: it bends a little in two places, like something that has stood for a very long time. */
function bones(part: Part): void {
  const g = part.g; g.boned = true;
  for (let v = part.v0; v < part.v1; v++) { const y = g.pos[v * 3 + 1], o = v * 4, up = y > 1.28; g.bon[o] = up ? j.mid : j.hips; g.bon[o + 1] = up ? j.top : j.mid; g.bon[o + 2] = Math.round(ramp(y, up ? 1.35 : 0.45, up ? 1.95 : 1.15) * 255); }
}

/** His pole, standing on the origin. */
export function staffModel(g: Geo): Part {
  return g.group(() => {
    g.tube([[-0.01, 0.02, 0.003], [0, 0.8, -0.002], [-0.005, 1.7, -0.002], [0.005, 2.62, -0.002], [0, 3.18, -0.002]], (t) => 0.043 - 0.006 * t, { sides: 7, color: '#7c5236', kind: 'wood' });
    g.cyl(0.055, 0.055, 0.10, { sides: 8, color: '#565860', kind: 'metal' }).move(-0.01, 0, 0.003); g.cyl(0.052, 0.052, 0.14, { sides: 8, color: '#565860', kind: 'metal' }).move(0, 3.02, -0.002);
  });
}

/** Built in five parts, so that a scene can take a breath between them. */
function* model(word: number): Generator<void, Geo> {
  const g = new Geo(41), STONE = '#c4bba6', DARK = '#8a8272', N = plan(1, 1, 1).length, V = 15;
  g.paint({ color: STONE, kind: 'stone', word, line: 'bold' });
  const body = g.newId();
  // ── the slab
  bones(g.sheet(N, V, (u, v) => {
    const [y, w, d] = at(Math.pow(v, 0.92)), groove = ramp(y, 0.10, 0.35) * (1 - ramp(y, 2.45, 2.72)), p = plan(w, d, groove)[Math.round(u * N) % N];
    const q: [number, number, number] = [p[0], y, p[1]]; weather(q, y); return q;
  }, { closedU: true, id: body }).smooth(26).shade(0.55, 1).gradient('#a79e8a', STONE, 'y', 0, 0.35));
  yield;
  // moss: a mop that nobody has cut since he was put here
  g.group(() => {
    g.sheet(26, 5, (u, v) => {
      const a = u * TAU, q = Math.sin((v * Math.PI) / 2), c = Math.cos(a), t = Math.sin(a), [, w, d] = at(0.80), n = 2 / 3.2, lob = Math.sin(a * 6 + 1) * 0.5 + Math.sin(a * 11 + 2) * 0.3;
      const x = Math.sign(c) * Math.pow(Math.abs(c), n) * w * 1.02 * q, z = -Math.sign(t) * Math.pow(Math.abs(t), n) * d * 1.10 * q, fringe = z > 0 ? 0.05 : -0.10;
      return [x - 0.015, 2.905 - 0.44 * Math.pow(v, 2.2) * (1 + 0.32 * lob) - fringe * v * v - Math.max(0, x * -0.62 + 2.80 * 0.78 - 2.47) * 0.9, z];
    }, { closedU: true });
    for (const [x, y, z, r] of [[-0.18, 2.86, 0.10, 0.17], [0.16, 2.88, 0.02, 0.19], [0.42, 2.80, 0.08, 0.15], [-0.42, 2.74, 0.02, 0.13], [0.02, 2.90, -0.12, 0.15]] as const) g.ico(r, 2).scale(1.3, 0.62, 1).noise(0.03, 5).move(x, y, z);
  }, { color: '#74b088', kind: 'foliage', joint: j.cap, oneId: true }).shade(0.35, 1);
  // ── face
  for (const s of [1, -1]) {
    yield;
    const L = s > 0 ? j.lidL : j.lidR, B = s > 0 ? j.browL : j.browR, x = s * 0.265;
    g.sphere(0.158, { seg: 14, color: '#fbf7ee', kind: 'paper', joint: j.top, line: 'normal' }).scale(1.04, 1, 0.72).move(x, 2.05, 0.335);
    g.sphere(0.074, { seg: 12, color: '#1b191d', kind: 'ink', word: CH_ALWAYS, joint: j.eyes, line: 'thin' }).scale(1, 1.12, 0.35).move(x, 2.04, 0.452);
    g.sphere(0.020, { seg: 6, color: '#fffaf0', kind: 'paper', joint: j.eyes, id: 0 }).move(x + 0.024, 2.066, 0.472);
    // the lid is a cup that turns about the eye: up = open, over the front = shut
    const lid: V2[] = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); lid.push([Math.cos(a) * 0.186, Math.sin(a) * 0.186]); }
    g.lathe([[0.150, -0.006], ...lid], { sides: 16, color: '#8f8777', joint: L, crease: 60, line: 'bold' }).scale(1.05, 1, 0.80).move(x, 2.05, 0.335);
    g.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = -1.45 + (i / 10) * 2.9; return [x + Math.sin(a) * 0.196, 2.046, 0.335 + Math.cos(a) * 0.154]; }), (t) => 0.021 * Math.sin(Math.PI * (0.12 + 0.76 * t)), { sides: 5, color: '#1b191d', kind: 'ink', word: CH_ALWAYS, joint: L, line: 'thin' });
    // brow: a ledge of darker stone
    g.tube(curve([[s * 0.075, 2.268, 0.415], [s * 0.19, 2.315, 0.445], [s * 0.34, 2.310, 0.425], [s * 0.475, 2.262, 0.345]], 8), (t) => 0.056 * (1 - 0.45 * Math.abs(t - 0.4)), { sides: 7, color: DARK, joint: B });
  }
  g.ico(0.115, 2, { color: '#b0a897', joint: j.top }).scale(1.0, 1.05, 0.78).noise(0.02, 4).move(0.005, 1.845, 0.415);
  g.tube(curve([[-0.225, -0.040, -0.012], [-0.12, 0.012, 0.004], [0, 0.026, 0.008], [0.12, 0.012, 0.004], [0.225, -0.040, -0.012]], 10), 0.019, { sides: 5, color: '#2a262b', kind: 'ink', word: CH_ALWAYS, joint: j.line, line: 'thin' }).move(0, 1.60, 0.418);
  g.sphere(1, { seg: 18, color: '#2a2230', kind: 'ink', word: CH_ALWAYS, joint: j.mouth, line: 'normal' }).scale(0.20, 0.15, 0.024).move(0, 1.60, 0.418);
  g.sphere(1, { seg: 12, color: '#c08a82', kind: 'skin', word: CH_ALWAYS, joint: j.mouth, line: 'thin' }).scale(0.115, 0.062, 0.016).move(0.008, 1.535, 0.436);
  yield;
  // ── arms: stone sausages, straight down. Hands with one thumb each
  for (const s of [1, -1]) {
    const A = s > 0 ? j.armL : j.armR, F = s > 0 ? j.foreL : j.foreR, H = s > 0 ? j.handL : j.handR, id = g.newId(), x = s * 0.86;
    g.sphere(0.140, { seg: 10, joint: A, id }).move(x, 1.52, 0); g.cyl(0.115, 0.138, 0.46, { sides: 10, joint: A, id, caps: false }).move(x, 1.06, 0);
    g.sphere(0.116, { seg: 10, joint: F, id }).move(x, 1.06, 0); g.cyl(0.098, 0.115, 0.36, { sides: 10, joint: F, id, caps: false }).move(x, 0.70, 0);
    g.group(() => { g.ico(0.152, 2).scale(0.88, 1.06, 1.0).noise(0.022, 5).move(x, 0.585, 0.01); g.sphere(0.056, { seg: 8 }).scale(0.9, 1.5, 0.9).rotX(-0.55).move(x - s * 0.055, 0.645, 0.125); }, { joint: H, id });
  }
  for (const s of [1, -1]) g.ico(0.165, 2, { joint: s > 0 ? j.footL : j.footR, color: '#8a8373' }).scale(1.05, 0.74, 1.42).warp((p) => { if (p[1] < -0.07) p[1] = -0.07; }).move(s * 0.29, 0.07, 0.10);
  // ── a straw rope for a uniform
  const rope = plan(0.815, 0.435, 0).map(([x, z], i): V3 => [x, 0.93 + Math.sin(i * 0.5) * 0.012 - 0.035 * Math.max(0, z), z]);
  bones(g.tube(rope, (t) => 0.047 + 0.006 * Math.sin(t * TAU * 26), { sides: 6, closed: true, color: '#e2b765', kind: 'straw', line: 'normal' }));
  bones(g.group(() => {
    g.ico(0.075, 1).scale(1.2, 0.9, 0.8).move(0.20, 0.915, 0.445);
    for (const [dx, l] of [[-0.03, 0.30], [0.05, 0.25]] as const) g.tube(curve([[0.20 + dx * 0.6, 0.90, 0.455], [0.20 + dx * 1.6, 0.90 - l * 0.5, 0.475], [0.20 + dx * 2.2, 0.90 - l, 0.455]], 5), (t) => 0.026 + 0.022 * t * t, { sides: 5 });
  }, { color: '#dcae58', kind: 'straw', line: 'normal' }));
  yield;
  // cracks and chisel marks: he has stood here for a while
  const cut = (pts: readonly V2[], w: number) => bones(g.tube(curve(pts.map(([x, y]) => front(x, y, -w * 0.25)), pts.length * 3), (t) => w * Math.sin(Math.PI * (0.10 + 0.86 * t)), { sides: 4, color: '#3a353a', kind: 'ink', id: body, line: 'thin' }));
  cut([[0.70, 0.36], [0.58, 0.50], [0.60, 0.62], [0.47, 0.76]], 0.013); cut([[0.60, 0.62], [0.68, 0.70]], 0.009); cut([[-0.72, 1.36], [-0.60, 1.27], [-0.55, 1.13]], 0.012); cut([[-0.34, 0.24], [-0.41, 0.40], [-0.33, 0.53], [-0.36, 0.64]], 0.012); cut([[0.52, 2.46], [0.60, 2.34], [0.57, 2.24]], 0.010);
  for (const [x, y, l] of [[-0.66, 1.78, 0.16], [-0.61, 1.72, 0.12], [0.66, 1.62, 0.14], [0.62, 1.55, 0.10], [0.10, 0.52, 0.13], [0.17, 0.48, 0.10], [-0.10, 1.12, 0.10], [0.44, 1.20, 0.13], [0.50, 1.15, 0.09]] as const) cut([[x, y], [x + l * 0.20, y - l * 0.5], [x + l * 0.26, y - l]], 0.008);
  // ── the staff: a pole with a ring of iron, taller than he is
  g.group(() => { staffModel(g).move(-0.865, 0, 0.147); }, { joint: j.staff, line: 'normal' });
  return g;
}

/** The slab is cut once. A second one (the small one out of clay) is the same shape in another colour channel. */
let cutOnce: BufferGeometry | null = null;
/** Cuts him ahead of time, a part between two breaths. Not needed: whoever does not call it gets him in one piece, 60 ms the first time. */
export async function carve(breathe: () => Promise<unknown>): Promise<void> { if (cutOnce) return; const m = model(0); for (let r = m.next(); ; r = m.next()) { if (r.done) { cutOnce ??= r.value.bake(); return; } await breathe(); } }
function whole(): BufferGeometry { const m = model(0); for (;;) { const r = m.next(); if (r.done) return r.value.bake(); } }
function shape(word: number): BufferGeometry {
  const from = cutOnce ?? (cutOnce = whole()), g = from.clone(), a = g.getAttribute('aux') as BufferAttribute, d = a.array as Uint8Array;
  for (let i = 0; i < d.length; i += 4) if ((d[i] & 63) === 0) d[i] = (d[i] & 192) | word;
  g.boundingBox = from.boundingBox?.clone() ?? null; g.boundingSphere = from.boundingSphere?.clone() ?? null;
  return g;
}

export type GuardAct = 'stand' | 'doze' | 'cross' | 'sleep' | 'jolt' | 'point' | 'stamp' | 'yawn' | 'tip' | 'feel' | 'longing' | 'no' | 'salute' | 'warm' | 'shade' | 'wipe' | 'both' | 'lean' | 'wave' | 'mumble' | 'catch' | 'up';

export class Guard extends Performer<J, GuardAct> {
  /** false once he has let go of it. */
  hasStaff = true;
  private blinkAt = 2; private winks = 0;
  /** Called at the exact moment a foot or a pole hits the ground, for sounds and shaking. */
  onThud: ((what: 'foot' | 'staff') => void) | null = null;
  private thudAt = -1; private thudIs: 'foot' | 'staff' = 'foot';

  constructor(o: { word?: number } = {}) {
    super('guard', RIG, shape(o.word ?? 0), 'stand', { surface: 'if (vRev.w - distance(W, vRev.xyz) > 0.) ao += .75; else ao -= .30;' }); // the dark shape in front of the paper; once he has his colour he is old, pale stone, although his back is to the sun
    this.speed = 1.5; this.stride = 0.30;
    this.spring(15, 0.75, 'hips', 'mid'); this.spring(16, 0.7, 'top'); this.spring(14, 0.6, 'cap', 'staff'); this.spring(26, 0.95, 'lidL', 'lidR', 'eyes', 'mouth', 'line'); this.spring(20, 0.75, 'browL', 'browR'); this.spring(17, 0.72, 'foreL', 'foreR');
  }

  // ── a few words of body language
  /** 1 = shut, 0.5 = the way he always looks, 0 = wide awake, -0.3 = startled. */
  private lids(l: number, r = l): void { this.g.lidL.rx = -0.62 + l * 1.95; this.g.lidR.rx = -0.62 + r * 1.95; }
  /** stern 1 .. worried -1, and how high. */
  private brows(stern: number, up = 0): void { const a = this.g.browL, b = this.g.browR; a.rz = 0.30 * stern; b.rz = -0.30 * stern; a.y = b.y = 0.085 * up - 0.022 * Math.max(0, stern); }
  /** 0 = a line, 1 = a proper yawn. smile: -1 turns the line upside down. */
  private mouth(open: number, wide = 1, smile = 1): void { const m = this.g.mouth, l = this.g.line, k = Math.max(0.001, open); m.sx = Math.max(0.001, Math.min(1, k * 3) * wide * (0.72 + 0.5 * k)); m.sy = Math.max(0.001, k * 1.75); m.sz = open > 0.02 ? 1 : 0.001; m.y = -0.12 * open; l.sx = open > 0.10 ? 0.001 : 1; l.sy = smile; l.sz = open > 0.10 ? 0.001 : 1; }
  private arm(side: 1 | -1, fwd: number, out: number, elbow: number, turn = 0): void { const a = side > 0 ? this.g.armL : this.g.armR, f = side > 0 ? this.g.foreL : this.g.foreR; a.rx = -fwd; a.rz = side * out; a.ry = -side * turn; f.rx = -elbow; }
  /** Elbow about there, hand exactly there (metres, as he stands at rest), k = how far on the way. The forearm may stretch a little. */
  private put(side: 1 | -1, k: number, ex: number, ey: number, ez: number, hx: number, hy: number, hz: number): void {
    const a = side > 0 ? this.g.armL : this.g.armR, f = side > 0 ? this.g.foreL : this.g.foreR, sx = side * 0.86, sy = 1.52, L1 = 0.46, L2 = 0.475;
    let ux = (ex - sx) * k, uy = 1.06 + (ey - 1.06) * k - sy, uz = ez * k; const l1 = L1 / (len3(ux, uy, uz) || 1); ux *= l1; uy *= l1; uz *= l1;
    hx = sx + (hx - sx) * k; hy = 0.585 + (hy - 0.585) * k; hz *= k;
    const A = Math.acos(clamp(-uy / L1, -1, 1)), Y = A < 1e-3 ? 0 : Math.atan2(ux, uz);
    a.rx = -A; a.ry = Y; a.rz = 0;
    // the forearm, seen from the upper arm
    const vx = hx - sx - ux, vy = hy - sy - uy, vz = hz - uz, l2 = len3(vx, vy, vz) || 1, cy = Math.cos(Y), sn = Math.sin(Y), cx = Math.cos(-A), sr = Math.sin(-A);
    const px = vx * cy - vz * sn, q = vx * sn + vz * cy, py = vy * cx + q * sr, pz = -vy * sr + q * cx, B = Math.acos(clamp(-py / l2, -1, 1));
    f.rx = -B; f.ry = B < 1e-3 ? 0 : Math.atan2(px, pz); f.rz = 0; f.sy = clamp((l2 - 0.10) / (L2 - 0.10), 0.7, 2.6); (side > 0 ? this.g.handL : this.g.handR).sy = 1 / f.sy;
  }
  /** The hand with the staff keeps the pole upright, whatever the arm does. */
  private pole(fwd = 0.16, out = 0.05, elbow = 0.42): void { this.arm(-1, fwd, out, elbow); const s = this.g.staff; s.rx = fwd + elbow; s.rz = out; }
  /** Falls towards his left (+) or right (-), turning about the outer edge of his foot. */
  private topple(a: number): void { const r = this.g.root, s = Math.sign(a), x = 0.62 * s; r.rz = -a; r.x = x * (1 - Math.cos(a)); r.y = Math.abs(x * Math.sin(a)); }
  private thud(t: number, what: 'foot' | 'staff' = 'foot'): void { this.thudAt = t; this.thudIs = what; }

  protected readonly clips: Record<GuardAct, Clip<Guard>> = {
    // On duty. The lids sink, and every seven seconds he catches them.
    stand: { d: 0, f: (p, t) => {
      const c = t % 7.3, sink = ramp(c, 1.2, 5.6) * (1 - ramp(c, 5.75, 5.85)), b = wave(t, 0.22);
      p.g.hips.sy = 1 + b * 0.008; p.g.hips.sx = 1 - b * 0.004; p.lids(0.42 + 0.46 * sink); p.brows(0.85 - 0.6 * sink, bump(c, 5.72, 6.5) * 0.6); p.mouth(0);
      p.g.top.rx = 0.10 * sink; p.g.hips.rz = wave(t, 0.09) * 0.015 * (1 + sink * 2); p.pole(); p.arm(1, 0.05, 0.10, 0.14 + b * 0.02);
      if (p.thudAt < 0 && c > 5.7 && c < 5.75) p.thud(0.02, 'staff');
    } },
    // Asleep on his feet, in the most upright way.
    doze: { d: 0, f: (p, t) => {
      const c = t % 4.4, nod = ramp(c, 0.4, 3.1) * (1 - ramp(c, 3.25, 3.42)), b = wave(t, 0.23);
      p.lids(1); p.brows(0.15 + bump(c, 3.2, 4.0) * 0.5, 0.1); p.mouth(0.16 + 0.12 * b); p.g.top.rx = 0.12 + 0.30 * nod; p.g.mid.rx = 0.05 * nod; p.g.hips.sy = 1 + b * 0.012;
      p.g.hips.rz = wave(t, 0.14) * 0.05; p.g.hips.rx = wave(t, 0.11, 0.2) * 0.03; p.pole(0.20, 0.06, 0.36); p.g.staff.rz += wave(t, 0.14, 0.1) * 0.06; p.arm(1, 0.02, 0.07, 0.05);
    }, eyes: false },
    // Both arms in front of him: no.
    cross: { d: 0, f: (p, t) => { const b = wave(t, 0.25), n = wave(t, 1.5) * hold(t, 0.35, 0.5, 1.5, 1.8); p.lids(0.40); p.brows(1.1); p.mouth(0); p.crossed(1); p.g.top.ry = 0.20 * n; p.g.hips.sy = 1 + b * 0.006; } },
    // The most important thing in the scene. His back has found what it was made for.
    sleep: { d: 0, f: (p, t) => {
      const c = (t % 3.8) / 3.8, inn = ramp(c, 0, 0.42) * (1 - ramp(c, 0.48, 0.92)), out = hold(c, 0.5, 0.56, 0.84, 0.94);
      p.g.root.rx = -LEAN.angle; p.g.top.rx = -0.06 + 0.05 * inn; p.g.top.rz = 0.07; p.g.hips.sx = 1 + 0.035 * inn; p.g.hips.sz = 1 + 0.05 * inn; p.g.hips.sy = 1 + 0.012 * inn;
      p.lids(1.02); p.brows(-0.35 - 0.2 * inn, 0.25 + 0.3 * inn); p.mouth(0.16 + 0.20 * inn + 0.05 * out * Math.sin(t * 42), 0.9);
      p.arm(1, 0.30 + 0.05 * inn, 0.02, 1.10, 0.75); p.arm(-1, 0.02, 0.10 + 0.03 * inn, 0.10); p.g.footL.rx = p.g.footR.rx = LEAN.angle * 0.7; p.g.cap.rx = 0.05 * inn;
    }, eyes: false },
    // Awake! All of him at once.
    jolt: { d: 1.15, k: 2.1, begin: (p) => { p.hopIn = 0.09; p.hopUp = 0.16; p.thud(0.50, 'staff'); }, f: (p, t) => {
      const k = hold(t, 0.06, 0.12, 0.62, 0.95), s = bump(t, 0.42, 0.62);
      p.lids(0.42 - 0.95 * k); p.brows(0.8 - 1.2 * k, k); p.mouth(0.22 * k); p.g.hips.sy = 1 + 0.07 * k - 0.09 * s; p.g.hips.sx = 1 - 0.03 * k + 0.05 * s; p.g.top.rx = -0.14 * k;
      p.pole(0.16 + 0.3 * k, 0.05 + 0.35 * k, 0.42); p.arm(1, 0.3 * k, 0.75 * k, 0.4 * k); p.g.cap.y = 0.09 * bump(t, 0.12, 0.5); p.g.cap.rz = 0.10 * k; p.g.eyes.y = 0.012 * k;
    }, eyes: false },
    // As if SHE had been asleep.
    point: { d: 1.7, k: 1.7, f: (p, t) => {
      const w = hold(t, 0.02, 0.18, 0.20, 0.32), k = hold(t, 0.24, 0.34, 1.35, 1.65); p.lids(0.42 - 0.35 * k); p.brows(1.2 * k + 0.5); p.mouth(0.30 * hold(t, 0.30, 0.38, 0.75, 0.95));
      p.arm(1, 1.52 * k - 0.4 * w, 0.02, 0.05 + 1.3 * w); p.g.mid.rx = 0.10 * k - 0.05 * w; p.g.mid.ry = -0.24 * k; p.g.top.rx = 0.04 * k; p.pole();
    } },
    stamp: { d: 0.75, k: 2.2, begin: (p) => { p.thud(0.34, 'foot'); }, f: (p, t) => { const u = hold(t, 0.02, 0.24, 0.28, 0.34), s = bump(t, 0.33, 0.58); p.g.footL.y = 0.30 * u; p.g.footL.rx = -0.3 * u; p.g.root.rz = -0.05 * u; p.g.hips.sy = 1 - 0.055 * s; p.g.hips.sx = 1 + 0.03 * s; p.g.cap.y = 0.05 * bump(t, 0.36, 0.7); p.lids(0.3); p.brows(1); p.mouth(0); p.pole(); p.arm(1, 0.2 * u, 0.25 * u, 0.7 * u); } },
    // It starts in the feet.
    yawn: { d: 3.4, f: (p, t) => {
      const k = hold(t, 0.35, 1.25, 1.95, 2.55), pre = hold(t, 0, 0.3, 0.45, 0.8), sm = Math.max(0, wave(t, 2.6)) * hold(t, 2.6, 2.7, 3.15, 3.3), hand = hold(t, 1.75, 2.15, 2.5, 2.9);
      p.g.hips.sy = 1 + 0.055 * k - 0.02 * pre; p.g.hips.sx = 1 - 0.025 * k; p.g.mid.rx = -0.10 * k; p.g.top.rx = -0.26 * k + 0.10 * pre; p.g.top.sy = 1 + 0.10 * k; p.g.top.rz = 0.06 * k;
      p.lids(0.62 + 0.42 * Math.max(k, 0.6 * sm)); p.brows(-0.5 * k, 0.9 * k); p.mouth(Math.max(1.0 * k, 0.10 * sm), 1.1);
      p.pole(0.16 + 0.10 * k, 0.05 + 0.55 * k, 0.42); p.arm(1, 0.6 * k * (1 - hand) + 1.75 * hand, 1.35 * k * (1 - hand) + 0.1 * hand, 0.9 * k * (1 - hand) + 1.75 * hand, 0.75 * hand); p.g.cap.y = -0.02 * k; p.g.cap.rx = -0.05 * k;
    }, eyes: false },
    // Falls asleep to the left, where something to lean on ought to be. There is nothing.
    tip: { d: 3.0, begin: (p) => { p.thud(1.98, 'foot'); }, f: (p, t) => {
      const q = ramp(t, 0.15, 1.72), a = 0.50 * q * q * (1 - ramp(t, 1.74, 1.98)), up = hold(t, 1.72, 1.80, 2.25, 2.7), over = bump(t, 1.96, 2.35), look = hold(t, 2.2, 2.35, 2.75, 2.95);
      p.topple(a - 0.07 * over); p.lids(0.72 + 0.32 * ramp(t, 0.1, 0.5) - 1.35 * up); p.brows(0.2 - 1.0 * up, up); p.mouth(0.14 * q * (1 - up) + 0.28 * up); p.g.top.rz = -0.16 * q * (1 - ramp(t, 1.74, 1.9)); p.g.mid.rz = -0.07 * q * (1 - ramp(t, 1.74, 1.9));
      const flap = up * wave(t, 3.4); p.arm(1, 0.2 * up, 0.12 * q + (1.15 + 0.45 * flap) * up, 0.15); p.pole(0.16, 0.05 + 0.75 * up, 0.42); p.g.staff.rz += a * 0.9; p.g.footR.rx = -0.5 * a; p.g.footR.y = 0.02 * q;
      p.g.eyes.x = 0.05 * look * wave(t, 1.6); p.g.top.ry = 0.35 * look * wave(t, 1.3, 0.1);
    }, k: 1.35, eyes: false },
    // One hand goes down his own back. Exactly as wide as ...
    feel: { d: 2.8, f: (p, t) => { const k = hold(t, 0.1, 0.55, 2.2, 2.7), s = wave(t, 0.9) * k; p.g.root.ry = 2.35 * k; p.g.top.ry = 0.62 * k; p.g.mid.ry = 0.18 * k; p.g.top.rz = -0.10 * k; p.put(1, k, 1.05, 1.02, -0.45, 0.10, 1.24 + 0.24 * s, -0.56); p.lids(0.45 + 0.1 * s); p.brows(-0.4 * k, 0.6 * k); p.mouth(0.05 * k); p.pole(); p.g.eyes.x = 0.035 * k; }, eyes: false },
    // The bench. Other people look like this at cake.
    longing: { d: 2.8, f: (p, t) => { const k = hold(t, 0.15, 0.7, 2.1, 2.6), s = bump(t, 1.1, 2.0); p.g.top.ry = -0.72 * k; p.g.mid.ry = -0.16 * k; p.g.eyes.x = -0.05 * k; p.g.top.rz = 0.10 * k; p.lids(0.42 + 0.10 * s); p.brows(-1.0 * k, 0.55 * k); p.mouth(0.07 * s, 0.6); p.g.hips.sy = 1 + 0.02 * k - 0.045 * s; p.pole(); p.arm(1, 0.1 * k, 0.06, 0.2); p.g.cap.rx = -0.06 * k; }, eyes: false },
    no: { d: 1.5, f: (p, t) => { const k = hold(t, 0.05, 0.2, 1.1, 1.4); p.g.top.ry = 0.42 * wave(t, 1.7) * k; p.g.mid.ry = 0.08 * wave(t, 1.7) * k; p.lids(0.42); p.brows(1.0); p.mouth(0); p.pole(); p.arm(1, 0.05, 0.1, 0.14); }, k: 1.5, eyes: false },
    salute: { d: 1.8, k: 1.8, begin: (p) => { p.thud(0.30, 'staff'); }, f: (p, t) => { const k = hold(t, 0.14, 0.30, 1.35, 1.7); p.g.hips.sy = 1 + 0.035 * k; p.g.top.rx = -0.07 * k; p.lids(0.42 - 0.8 * k); p.brows(0.35, 0.8 * k); p.mouth(0); p.put(1, k, 1.30, 1.55, 0.20, 0.66, 2.20, 0.42); p.pole(); }, eyes: false },
    // hands over the fire, and a small tune
    warm: { d: 3.2, f: (p, t) => { const k = hold(t, 0.2, 0.6, 2.6, 3.1), r = wave(t, 1.8) * k; p.g.root.ry = 0.62 * k; p.g.mid.rx = 0.12 * k; p.g.hips.rz = 0.03 * wave(t, 0.8) * k; p.put(1, k, 0.80, 1.12, 0.40, 0.42 + 0.05 * r, 1.10 + 0.06 * r, 0.86); p.put(-1, k, -0.80, 1.12, 0.40, -0.42 + 0.05 * r, 1.10 - 0.06 * r, 0.86); p.g.staff.sx = p.g.staff.sy = p.g.staff.sz = Math.max(0.001, 1 - k * 1.2); p.lids(0.42 + 0.45 * k); p.brows(-0.3 * k, 0.5 * k); p.mouth(0.06 + 0.05 * wave(t, 1.6), 0.5, 1 - 2 * k); p.g.top.ry = 0.10 * r; p.g.top.rz = 0.05 * wave(t, 0.8) * k; }, eyes: false },
    shade: { d: 2.4, f: (p, t) => { const k = hold(t, 0.10, 0.35, 1.8, 2.2); p.put(1, k, 1.30, 1.70, 0.30, 0.24, 2.40, 0.60); p.lids(0.42 + 0.22 * k); p.brows(0.8, -0.2 * k); p.g.top.rx = -0.13 * k; p.g.mid.rx = 0.05 * k; p.g.top.ry = 0.35 * k; p.mouth(0.10 * k); p.pole(); }, eyes: false },
    // a wave in the face
    wipe: { d: 2.6, f: (p, t) => { const hit = hold(t, 0.0, 0.05, 0.35, 0.6), k = hold(t, 0.75, 1.0, 1.75, 2.0), w = wave(t, 1.7) * k, sh = wave(t, 7) * hold(t, 1.95, 2.05, 2.35, 2.55); p.g.root.rx = -0.16 * hit; p.g.top.rx = -0.20 * hit; p.g.top.ry = 0.16 * sh; p.g.top.rz = 0.14 * sh; p.lids(0.42 + 0.6 * Math.max(hit, k) - 1.0 * hold(t, 2.0, 2.1, 2.5, 2.6)); p.brows(-0.2, 0.7 * hit); p.mouth(0.30 * hit + 0.10 * k); p.put(1, Math.max(k, 0.8 * hit), 1.05 + 0.2 * hit, 1.34, 0.55, 0.16 + 0.16 * w + 0.6 * hit, 1.96 + 0.05 * w, 0.64); p.pole(0.16, 0.05 + 0.4 * hit); }, k: 1.6, eyes: false },
    // Is anybody looking? Left. Right.
    both: { d: 2.9, f: (p, t) => { const a = hold(t, 0.15, 0.40, 1.05, 1.25) * 0.75 - hold(t, 1.35, 1.6, 2.3, 2.6) * 0.8, s = hold(t, 0.1, 0.3, 2.5, 2.8); p.g.top.ry = a; p.g.mid.ry = a * 0.15; p.g.eyes.x = a * 0.07; p.lids(0.42 + 0.18 * s); p.brows(0.3 - 0.5 * s, 0.35 * s); p.mouth(0); if (p.hasStaff) p.pole(); p.g.hips.sy = 1 - 0.02 * s; }, eyes: false },
    // He leans. It fits.
    lean: { d: 2.6, begin: (p) => { p.thud(1.62, 'foot'); }, f: (p, t) => {
      const q = ramp(t, 0.35, 1.62), a = LEAN.angle * q * q, back = bump(t, 1.62, 2.0), w = hold(t, 1.62, 1.72, 2.1, 2.5); p.g.root.rx = -a + 0.022 * back; p.g.top.rx = 0.10 * q * (1 - w) - 0.08 * w; p.g.hips.sx = 1 + 0.03 * back; p.g.hips.sz = 1 + 0.04 * back;
      p.lids(0.42 - 0.75 * w + 0.6 * ramp(t, 2.1, 2.6)); p.brows(-0.4 * q, 0.9 * w); p.mouth(0.10 * w, 0.6); p.arm(1, -0.25 * q * (1 - w), 0.30 * q, 0.15); p.arm(-1, -0.25 * q * (1 - w), 0.30 * q, 0.15); p.g.footL.rx = p.g.footR.rx = a * 0.7;
    }, eyes: false },
    // Smoke? Go away. Without waking up.
    wave: { d: 2.3, f: (p, t) => { p.clips.sleep.f(p, t, 1); const k = hold(t, 0.2, 0.5, 1.7, 2.1), w = wave(t, 1.9) * k; p.arm(-1, 1.75 * k, 0.15 * k + 0.55 * w, 0.75 * k + 0.35 * w); p.g.top.ry = 0.16 * k; p.brows(0.6 * k - 0.35, 0.2); }, eyes: false },
    // Not tired. Definitely not.
    mumble: { d: 2.4, f: (p, t) => { p.clips.sleep.f(p, t, 1); const k = hold(t, 0.15, 0.35, 1.9, 2.3); p.g.top.ry = 0.26 * wave(t, 1.1) * k; p.brows(0.9 * k - 0.35, 0.1); p.mouth(0.12 + 0.12 * Math.abs(wave(t, 2.7)) * k, 0.7); }, eyes: false },
    // So close. Nothing to lean on, and he catches himself.
    catch: { d: 3.4, f: (p, t) => { p.clips.tip.f(p, t * 0.88, 1); }, begin: (p) => { p.thud(2.25, 'foot'); }, eyes: false, k: 1.35 },
    // upright again
    up: { d: 0.9, f: (p, t) => { const k = 1 - ramp(t, 0.1, 0.6); p.g.root.rx = -LEAN.angle * k; p.lids(0.1); p.brows(0.4, 0.5); p.mouth(0); }, k: 1.8, eyes: false },
  };
  private hopIn = -1; private hopUp = 0;

  private crossed(k: number): void {
    const g = this.g; g.armL.x = -0.10 * k; g.armR.x = 0.10 * k; g.armL.z = g.armR.z = 0.12 * k; this.put(1, k, 0.70, 0.86, 0.46, -0.36, 1.66, 0.42); this.put(-1, k, -0.70, 0.86, 0.50, 0.36, 1.66, 0.58);
    // while his hands are busy the pole leans on his shoulder
    g.staff.sx = g.staff.sy = g.staff.sz = 1 - k * 0.999;
  }

  /** Nobody pays for a guard who is not there. */
  override update(dt: number): void { if (this.visible) super.update(dt); }

  /** Two tiny feet under two tons: the slab rocks from one to the other. */
  protected legs(w: number): void {
    const g = this.g, s = (this.walked / this.stride) * Math.PI, a = Math.sin(s), c = Math.cos(s);
    g.root.rz += a * 0.085 * w; g.root.y += Math.abs(a) * 0.055 * w; g.hips.rz -= a * 0.03 * w; g.top.rz -= a * 0.05 * w;
    g.footL.rx += c * 0.55 * w; g.footR.rx -= c * 0.55 * w; g.footL.y += Math.max(0, -a) * 0.10 * w; g.footR.y += Math.max(0, a) * 0.10 * w;
    g.armL.rx += c * 0.30 * w; g.cap.rz = a * 0.05 * w; g.cap.y = Math.abs(c) * 0.02 * w;
    this.lids(0.30); this.brows(0.8);
  }

  protected face(dt: number): void {
    const g = this.g;
    if (this.eyesOn) { g.top.ry += this.lookYaw * 0.55; g.mid.ry += this.lookYaw * 0.12; g.top.rx += this.lookPitch * 0.4; g.eyes.x += this.lookYaw * 0.045; g.eyes.y -= this.lookPitch * 0.05; }
    this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 3 + ((++this.winks * 0.618) % 1) * 4;
    if (this.blinkAt < 0.13 && g.lidL.rx < 0.9) g.lidL.rx = g.lidR.rx = 1.36;
    if (!this.hasStaff) g.staff.sx = g.staff.sy = g.staff.sz = 0.001;
    if (this.hopIn >= 0) { this.hopIn -= dt; if (this.hopIn < 0) this.hop(this.hopUp); }
    if (this.thudAt >= 0) { this.thudAt -= dt; if (this.thudAt < 0) { this.thudAt = -1; this.onThud?.(this.thudIs); } }
  }
}
