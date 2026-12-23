/**
 * II-1: everybody who lives on the river and is not on the passenger list, and the small things that move.
 *
 *   Umbrellas   twelve, one huge red one, and one for a wet otter: u.open[i] 0..1
 *   Crabs       the family on its rock: crabs.cheer 0..1            Crab: the lost one: crab.claws, crab.grip
 *   Crocs       four logs: crocs.awake 0..1, crocs.to[i] = where they want to be, crocs.bow
 *   Heron       stands about on one leg; heron.settle('row') has taken over the ferry
 *   Door        a woodpecker's front door in the trunk of the willow: door.open 0..1, door.peck
 *   Drops       water in the air: from the willow, from an anchor, from Nagi
 */
import { InstancedMesh, Matrix4, Object3D, Quaternion, Vector3, type Mesh } from 'three';
import { Actor } from '../core/actor';
import { damp } from '../core/ease';
import { INK, PIGMENT } from '../core/look-palette';
import { Puppet, Rig, type Joint, type JointDef } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, Geo, clamp, curve, lerp, mix, smoothstep, type V3 } from '../kit/geo';
import type { Lagoon } from './a2s1.water';

const P = PIGMENT;

/** Something made of many loose pieces, one joint each, one draw call. */
class Pieces extends Actor {
  readonly body: Puppet;
  constructor(name: string, defs: JointDef[], build: (g: Geo, id: Record<string, number>) => void, seed: number) {
    super(name); const rig = new Rig(defs), g = new Geo(seed); build(g, rig.id); this.body = new Puppet(rig, g.bake()); this.wear(this.body);
  }
  j(n: string): Joint { return (this.body.j as Record<string, Joint>)[n]; }
}
/** Never walks, never looks at anybody: only its joints move, and nothing at all while it is hidden. */
class Still extends Pieces {
  override update(dt: number): void { this.t += dt; const r = this.root; if (!r.visible) return; this.animate(dt); r.position.set(this.pos.x, this.pos.y + this.air, this.pos.z); r.rotation.y = this.yaw; this.body.place(r.position, this.yaw, 1); }
}

// ─────────────────────────────────────────────────────────── umbrellas
export interface UmbrellaAt { at: V3; r: number; tilt: readonly [number, number]; yaw: number; color: string; ring: string }
/** Paper on bamboo. Closed it is a thin cone, open a wide one: the same cone, pulled at two ends. */
export class Umbrellas extends Still {
  readonly open: number[]; private readonly v: number[]; private readonly k: number[];
  constructor(readonly list: readonly UmbrellaAt[], word: number) {
    super('umbrellas', list.flatMap((u, i): JointDef[] => [[`u${i}`, null, u.at]]), (g, id) => {
      list.forEach((u, i) => g.group(() => {
        const n = 16, R = u.r, H = R * 0.46, ring = (t: number) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return [Math.sin(a) * R * t * (1 + (t === 1 ? 0.012 * (k % 2 ? -1 : 1) : 0)), H * (1 - t ** 1.25), Math.cos(a) * R * t] as V3; });
        const T = [0.05, 0.34, 0.60, 0.74, 1], C = [mix(u.color, INK.sumi, 0.35), u.color, u.ring, u.color] as const;
        for (const inn of [0, 1]) for (let q = 0; q < 4; q++) { const a = ring(T[q]), b = ring(T[q + 1]), c = inn ? mix(C[q], '#5b4636', 0.45) : C[q], s = g.begin({ color: c as string, kind: 'paper', shade: inn ? 0.55 : 1 }), A = a.map((p) => g.v(p[0], p[1] - inn * 0.012, p[2])), B = b.map((p) => g.v(p[0], p[1] - inn * 0.012, p[2])); for (let k = 0; k < n; k++) { const m = (k + 1) % n; if (inn) g.q(A[k], A[m], B[m], B[k]); else g.q(B[k], B[m], A[m], A[k]); } g.end(s).flat(); }
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; g.rod([Math.sin(a) * R * 0.06, H * 0.98, Math.cos(a) * R * 0.06], [Math.sin(a) * R, 0.012, Math.cos(a) * R], R * 0.010, { sides: 3, color: '#6a4c36', kind: 'wood', line: 'thin' }); }
        g.cyl(R * 0.06, R * 0.045, R * 0.13, { sides: 8, color: INK.sumi, kind: 'wood' }).move(0, H * 0.94, 0);
      }, { word, joint: id[`u${i}`], oneId: false }).at(u.at));
      list.forEach((u, i) => g.rod([u.at[0], u.at[1] + u.r * 0.42, u.at[2]], [u.at[0], u.at[1] - u.r * 1.15, u.at[2]], u.r * 0.022, { sides: 5, color: P.willow, kind: 'wood', word, joint: id[`u${i}`], line: 'thin' }));
    }, 61);
    this.open = list.map(() => 0); this.v = list.map(() => 0); this.k = list.map(() => 0);
  }
  snap(): void { this.open.forEach((o, i) => { this.k[i] = o; this.v[i] = 0; }); }
  protected override animate(dt: number): void {
    const { t } = this;
    for (let i = 0; i < this.list.length; i++) {
      const u = this.list[i], q = this.body.list[i]; this.v[i] += ((this.open[i] - this.k[i]) * 190 - this.v[i] * 15) * dt; this.k[i] += this.v[i] * dt; const k = Math.max(0, this.k[i]);
      q.sx = q.sz = 0.13 + 0.87 * k; q.sy = 2.3 - 1.3 * k; q.ry = u.yaw + Math.sin(t * 0.4 + i) * 0.05 * k; q.rx = u.tilt[0] * (0.4 + 0.6 * k) + Math.sin(t * 0.7 + i * 1.7) * 0.02; q.rz = u.tilt[1] * (0.4 + 0.6 * k) + Math.sin(t * 0.55 + i * 2.3) * 0.02;
    }
  }
}

// ─────────────────────────────────────────────────────────── crabs
function crabParts(g: Geo, id: Record<string, number>, n: string, word: number, col: string): void {
  const dark = mix(col, '#5a2018', 0.35), b = { kind: 'cloth' as const, word };
  g.sphere(1, { ...b, seg: 14, color: col, joint: id[`${n}b`] }).scale(0.30, 0.155, 0.215).warp((p) => { p[1] *= p[1] < 0 ? 0.62 : 1; p[0] *= 1 + 0.12 * p[2] / 0.2; }).move(0, 0.235, 0).tint((x, y, z) => (y > 0.33 && Math.sin(x * 34) * Math.sin(z * 34) > 0.45 ? '#f3d3a4' : undefined));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) g.tube([[s * 0.24, 0.22, 0.09 - i * 0.10], [s * (0.44 + 0.02 * i), 0.27, 0.10 - i * 0.13], [s * (0.55 + 0.02 * i), 0.0, 0.12 - i * 0.17]], (t) => 0.026 * (1 - t * 0.65), { ...b, sides: 5, color: dark, joint: id[`${n}b`] });
    g.rod([s * 0.09, 0.34, 0.13], [s * 0.11, 0.455, 0.15], 0.014, { ...b, sides: 5, color: dark, joint: id[`${n}b`] });
    g.sphere(0.046, { kind: 'skin', word: CH_ALWAYS, seg: 9, color: '#fffaf0', joint: id[`${n}b`] }).move(s * 0.11, 0.485, 0.15); g.sphere(0.023, { kind: 'ink', word: CH_ALWAYS, seg: 7, color: INK.sumi, joint: id[`${n}b`], id: 0 }).move(s * 0.107, 0.488, 0.190);
    const J = id[`${n}${s > 0 ? 'l' : 'r'}`]; g.tube([[s * 0.24, 0.25, 0.13], [s * 0.36, 0.28, 0.24], [s * 0.33, 0.36, 0.32]], 0.038, { ...b, sides: 6, color: dark, joint: J });
    g.group(() => { g.sphere(1, { seg: 10 }).scale(0.105, 0.085, 0.13).move(s * 0.31, 0.43, 0.36); g.cone(0.052, 0.19, { sides: 6 }).rotX(0.25).rotZ(s * -0.22).move(s * 0.335, 0.47, 0.37); g.cone(0.045, 0.18, { sides: 6 }).rotX(0.2).rotZ(s * 0.32).move(s * 0.245, 0.47, 0.37); }, { ...b, color: col, joint: J, oneId: true });
  }
  g.tube([[-0.07, 0.235, 0.205], [0, 0.222, 0.216], [0.07, 0.235, 0.205]], 0.009, { kind: 'ink', color: INK.sumi, word: CH_ALWAYS, sides: 4, joint: id[`${n}b`], id: 0 });
}
const crabRig = (n: string, at: V3): JointDef[] => [[`${n}b`, null, at], [`${n}l`, `${n}b`, [at[0] + 0.24, at[1] + 0.25, at[2] + 0.13]], [`${n}r`, `${n}b`, [at[0] - 0.24, at[1] + 0.25, at[2] + 0.13]]];
/** The lost one. */
export class Crab extends Pieces {
  /** Claws up, 0..1; clapping, 0..1; walking sideways, 0..1. */
  claws = 0; clap = 0; busy = 0; private c = 0; private w = 0;
  constructor(word: number) { super('crab', crabRig('', [0, 0, 0]), (g, id) => crabParts(g, id, '', word, P.vermilion), 63); this.eyeLevel = 0.5; }
  protected override animate(dt: number): void {
    const { t } = this, b = this.j('b'), l = this.j('l'), r = this.j('r'); this.c = damp(this.c, this.claws, 9, dt); this.w = damp(this.w, Math.max(this.busy, this.gait), 8, dt);
    const s = Math.sin(t * 17), k = this.clap * (0.5 + 0.5 * Math.sin(t * 15)); b.y = Math.abs(s) * 0.045 * this.w + Math.sin(t * 1.3) * 0.006; b.rz = s * 0.07 * this.w; b.ry = this.lookYaw * 0.4; b.rx = -0.05 * this.c;
    l.rx = -0.95 * this.c + Math.sin(t * 2.1) * 0.10; r.rx = -0.95 * this.c + Math.sin(t * 2.3 + 1) * 0.10; l.rz = -0.35 * k + 0.12 * this.c; r.rz = 0.35 * k - 0.12 * this.c; l.ry = -0.75 * k; r.ry = 0.75 * k;
  }
}
/** The family: seven of them, waiting. */
export class Crabs extends Still {
  cheer = 0; private c = 0; private readonly n: number;
  constructor(private readonly spots: readonly (readonly [V3, number, number])[], word: number) {
    super('crabs', spots.flatMap((_, i) => crabRig(`${i}`, [0, 0, 0])), (g, id) => spots.forEach((_, i) => crabParts(g, id, `${i}`, word, [P.vermilion, P.persimmon, '#c9502f', '#e08a45'][i % 4])), 64); this.n = spots.length;
  }
  protected override animate(dt: number): void {
    this.c = damp(this.c, this.cheer, 5, dt); const { t, c } = this;
    for (let i = 0; i < this.n; i++) { const o = this.spots[i], p = o[0], s = o[2], J = this.body.list, b = J[i * 3], l = J[i * 3 + 1], r = J[i * 3 + 2], f = i * 1.93, k = c * (0.5 + 0.5 * Math.sin(t * 13 + f)), h = Math.abs(Math.sin(t * 4.2 + f)); b.x = p[0]; b.y = p[1] + h * 0.16 * c; b.z = p[2]; b.ry = o[1]; b.sx = b.sy = b.sz = s; b.rz = Math.sin(t * 8.4 + f) * 0.08 * c; l.rx = -0.95 * c + Math.sin(t * 1.7 + f) * 0.14; r.rx = -0.95 * c + Math.sin(t * 1.9 + f) * 0.14; l.ry = -0.75 * k; r.ry = 0.75 * k; l.rz = -0.35 * k; r.rz = 0.35 * k; }
  }
}

// ─────────────────────────────────────────────────────────── four logs
export interface CrocAt { x: number; z: number; yaw: number }
/** Logs, until somebody says what they are. */
export class Crocs extends Still {
  /** Eyes 0..1; bowing 0..1; out of the water 0..1. */
  awake = 0; bow = 0; up = 0; readonly logs: CrocAt[]; readonly to: CrocAt[]; private e = 0; private b = 0; private u = 0;
  /** Metres per second it swims towards `to`. */
  pace = 1.6;
  constructor(at: readonly CrocAt[], word: number) {
    super('crocs', at.flatMap((_, i): JointDef[] => [[`${i}b`, null, [0, 0, 0]], [`${i}h`, `${i}b`, [0, 0.0, 0.70]], [`${i}e`, `${i}h`, [0, 0.235, 0.92]], [`${i}t`, `${i}b`, [0, 0, -0.75]]]), (g, id) => at.forEach((_, i) => {
      const skin = ['#4f8f86', '#5c9a80', '#47837f', '#67a184'][i % 4], dark = '#2f5f5c', cream = '#efe2b6', b = { kind: 'stone' as const, word, line: 'normal' as const }, B = id[`${i}b`], H = id[`${i}h`], E = id[`${i}e`], T = id[`${i}t`];
      const flank = (y: number) => (y < -0.02 ? cream : undefined), scales = g.newId();
      g.sphere(1, { ...b, seg: 16, color: skin, joint: B }).scale(0.37, 0.27, 0.98).move(0, -0.02, 0).tint((_x, y) => flank(y));
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) g.cone(0.060, 0.11, { ...b, sides: 4, color: skin, joint: B, line: 'thin', id: scales }).move(s * 0.12, 0.225 - Math.abs(k - 3) * 0.020, -0.66 + k * 0.21);
      g.tube(curve([[0, 0.02, -0.72], [0.02, 0.03, -1.15], [0.10, 0.02, -1.60], [0.26, 0.0, -2.0]], 10), (t) => 0.225 * (1 - t) ** 0.8 + 0.02, { ...b, sides: 9, color: skin, joint: T }).tint((_x, y) => flank(y)); for (let k = 0; k < 5; k++) g.cone(0.045, 0.12, { ...b, sides: 4, color: skin, joint: T, line: 'thin', id: scales }).move(0.02 + 0.03 * k, 0.20 - k * 0.035, -0.92 - k * 0.20);
      // head: a long flat plank with two hills on it, a moustache of teeth
      g.sphere(1, { ...b, seg: 14, color: skin, joint: H }).scale(0.27, 0.155, 0.36).move(0, 0.03, 0.88).tint((_x, y) => flank(y)); g.sphere(1, { ...b, seg: 14, color: skin, joint: H }).scale(0.185, 0.105, 0.50).move(0, 0.0, 1.38).tint((_x, y) => flank(y)); g.sphere(1, { ...b, seg: 10, color: skin, joint: H }).scale(0.105, 0.075, 0.095).move(0, 0.06, 1.80); for (const s of [-1, 1]) g.sphere(0.018, { kind: 'ink', color: INK.sumi, word: CH_ALWAYS, seg: 6, joint: H, id: 0 }).move(s * 0.045, 0.125, 1.83);
      for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) g.cone(0.022, 0.060, { kind: 'skin', word, sides: 4, color: '#fffaf0', joint: H, line: 'thin' }).rotX(Math.PI).move(s * (0.175 - 0.012 * k), -0.005, 1.10 + k * 0.145); g.sphere(1, { ...b, seg: 10, color: skin, joint: H }).scale(0.105, 0.115, 0.125).move(s * 0.125, 0.170, 0.84); }
      for (const s of [-1, 1]) { g.sphere(0.092, { kind: 'emissive', word: CH_ALWAYS, seg: 12, color: '#ffe48a', joint: E }).scale(0.8, 1, 0.9).move(s * 0.165, 0.222, 0.885); g.sphere(1, { kind: 'ink', word: CH_ALWAYS, seg: 8, color: INK.sumi, joint: E, id: 0 }).scale(0.020, 0.066, 0.020).move(s * 0.228, 0.222, 0.925); }
    }), 65);
    this.logs = at.map((a) => ({ ...a })); this.to = at.map((a) => ({ ...a })); 
  }
  snap(): void { this.to.forEach((q, i) => Object.assign(this.logs[i], q)); this.e = this.awake; this.u = this.up; }
  /** Everybody where they want to be? */
  get there(): boolean { return this.logs.every((a, i) => Math.hypot(a.x - this.to[i].x, a.z - this.to[i].z) < 0.15); }
  water: Lagoon | null = null; private ringT = 0;
  protected override animate(dt: number): void {
    const { t } = this; this.e = damp(this.e, this.awake, 6, dt); this.b = damp(this.b, this.bow, 4, dt); this.u = damp(this.u, this.up, 2, dt); this.ringT -= dt; let moving = -1;
    for (let i = 0; i < this.logs.length; i++) {
      const a = this.logs[i], q = this.to[i], dx = q.x - a.x, dz = q.z - a.z, d = Math.sqrt(dx * dx + dz * dz), go = Math.min(1, d * 1.6); a.x += (dx / (d || 1)) * Math.min(d, this.pace * go * dt); a.z += (dz / (d || 1)) * Math.min(d, this.pace * go * dt);
      let y = (d > 0.5 ? Math.atan2(dx, dz) : q.yaw) - a.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); a.yaw += y * (1 - Math.exp(-2.4 * dt)); if (d > 0.5 && this.ringT < 0) moving = i;
      const J = this.body.list, b = J[i * 4], h = J[i * 4 + 1], e = J[i * 4 + 2], l = J[i * 4 + 3], f = i * 1.7, awake = this.e, s = Math.sin(t * 3.4 + f);
      b.x = a.x; b.z = a.z; b.ry = a.yaw + s * 0.05 * go; b.sx = b.sy = b.sz = 1.22; b.y = -0.085 + 0.19 * this.u + Math.sin(t * 0.9 + f) * 0.022; b.rx = Math.sin(t * 0.7 + f) * 0.012 + 0.10 * this.b; b.rz = Math.sin(t * 0.8 + f * 2) * 0.03 * (1 - awake * 0.5);
      h.rx = -0.20 * this.u + 0.62 * this.b; h.y = 0.035 * awake; e.sy = Math.max(0.001, awake * (Math.sin(t * 0.83 + f * 3) > 0.985 ? 0.08 : 1)); e.sx = e.sz = awake > 0.05 ? 1 : 0.001; l.ry = Math.sin(t * (1.1 + 2.3 * go) + f) * (0.08 + 0.30 * go);
    }
    if (moving >= 0) { this.ringT = 0.22; this.water?.ring(this.logs[moving].x, this.logs[moving].z, 0.4); }
  }
}

// ─────────────────────────────────────────────────────────── the heron
/** Has seen everything. */
export class Heron extends Still {
  /** 'stand' on one leg · 'row' has the pole · 'tuck' hides its face. */
  pose: 'stand' | 'row' | 'tuck' = 'stand'; private k = 0; private r = 0; stroke = 0;
  constructor(word: number) {
    super('heron', [['b', null, [0, 0.72, 0]], ['n1', 'b', [0, 0.86, 0.20]], ['n2', 'n1', [0, 1.08, 0.30]], ['h', 'n2', [0, 1.36, 0.26]], ['wl', 'b', [0.13, 0.86, 0.08]], ['wr', 'b', [-0.13, 0.86, 0.08]], ['ll', 'b', [0.05, 0.66, 0]], ['lr', 'b', [-0.05, 0.66, 0]], ['fr', 'lr', [-0.05, 0.34, 0.0]], ['pole', 'b', [-0.30, 0.85, 0.35]]], (g, id) => {
      const grey = '#8ea2ba', pale = '#eef1f2', dark = '#33425c', b = { kind: 'cloth' as const, word };
      g.sphere(1, { ...b, seg: 14, color: grey, joint: id.b }).scale(0.155, 0.17, 0.30).rotX(-0.25).move(0, 0.80, 0).tint((_x, y) => (y < 0.76 ? pale : undefined)); g.cone(0.085, 0.36, { ...b, sides: 7, color: dark, joint: id.b }).rotX(-1.95).move(0, 0.75, -0.22);
      g.tube([[0, 0.82, 0.16], [0, 0.95, 0.30], [0, 1.08, 0.30]], (t) => 0.070 - 0.022 * t, { ...b, sides: 8, color: pale, joint: id.n1 }); g.tube([[0, 1.07, 0.30], [0, 1.22, 0.20], [0, 1.37, 0.26]], (t) => 0.050 - 0.010 * t, { ...b, sides: 8, color: pale, joint: id.n2 });
      g.sphere(1, { ...b, seg: 11, color: pale, joint: id.h }).scale(0.062, 0.058, 0.095).move(0, 1.40, 0.29); g.cone(0.024, 0.34, { ...b, sides: 6, color: P.amber, joint: id.h }).rotX(1.60).move(0, 1.39, 0.36); g.tube([[0, 1.445, 0.27], [0, 1.45, 0.14], [0, 1.38, 0.0]], (t) => 0.020 * (1 - t) + 0.004, { ...b, sides: 5, color: dark, joint: id.h });
      for (const s of [-1, 1]) { g.sphere(0.014, { kind: 'ink', color: INK.sumi, word: CH_ALWAYS, seg: 6, joint: id.h, id: 0 }).move(s * 0.050, 1.415, 0.335); g.sphere(1, { ...b, seg: 10, color: mix(grey, dark, 0.25), joint: s > 0 ? id.wl : id.wr }).scale(0.045, 0.14, 0.30).rotX(-0.25).move(s * 0.145, 0.82, -0.05); }
      const leg = { ...b, sides: 5, color: '#8a6a3c' }; g.rod([0.05, 0.70, 0], [0.05, 0.0, 0.0], 0.016, { ...leg, joint: id.ll }); g.rod([-0.05, 0.70, 0], [-0.05, 0.34, 0.0], 0.016, { ...leg, joint: id.lr }); g.rod([-0.05, 0.34, 0], [-0.05, 0.0, 0.0], 0.014, { ...leg, joint: id.fr });
      for (const [x, q] of [[0.05, id.ll], [-0.05, id.fr]] as const) for (const a of [-0.5, 0, 0.5]) g.rod([x, 0.012, 0], [x + Math.sin(a) * 0.12, 0.008, Math.cos(a) * 0.12], 0.010, { ...leg, joint: q });
      g.cyl(0.024, 0.018, 4.2, { ...b, kind: 'wood', sides: 6, color: '#d9b566', joint: id.pole }).move(-0.30, -1.35, 0.35);
    }, 66);
    this.eyeLevel = 1.4;
  }
  protected override animate(dt: number): void {
    const { t } = this, row = this.pose === 'row' ? 1 : 0; this.r = damp(this.r, row, 6, dt); this.k = damp(this.k, this.pose === 'tuck' ? 1 : 0, 5, dt); this.stroke = (this.stroke + dt / 1.7) % 1;
    const r = this.r, k = this.k, s = Math.sin(this.stroke * 6.283), b = this.j('b'), n1 = this.j('n1'), n2 = this.j('n2'), h = this.j('h'), wl = this.j('wl'), wr = this.j('wr'), lr = this.j('lr'), fr = this.j('fr'), p = this.j('pole');
    b.rx = 0.05 + 0.18 * s * r; b.y = Math.sin(t * 0.9) * 0.008; n1.rx = 0.25 * k - 0.10 * s * r + Math.sin(t * 0.5) * 0.02; n2.rx = -0.12 + 0.9 * k; h.rx = 0.12 * r * s + 0.7 * k; h.ry = this.lookYaw * 0.7 + (1 - r) * Math.sin(t * 0.23) * 0.35; n2.ry = k * 1.7;
    wl.rx = -0.9 * r - 0.35 * s * r; wr.rx = -0.9 * r - 0.35 * s * r; wl.rz = 0.25 * r; wr.rz = -0.25 * r; lr.rx = -1.15 * (1 - r); fr.rx = 2.2 * (1 - r);
    const on = r > 0.05 ? 1 : 0.001; p.sx = p.sy = p.sz = on; p.rx = -0.10 + 0.40 * s; p.z = 0.05 * s;
  }
}

// ─────────────────────────────────────────────────────────── the woodpecker's front door
export class Door extends Still {
  open = 0; private o = 0; /** Knocks still to come. */ peck = 0; private n = 0; onPeck: ((left: number) => void) | null = null;
  constructor(word: number) {
    super('door', [['d', null, [-0.16, 0, 0]], ['bird', null, [0, 0.10, -0.12]], ['head', 'bird', [0, 0.23, -0.06]]], (g, id) => {
      g.plate([[-0.15, -0.02], [0.15, -0.02], [0.15, 0.32], [0.09, 0.43], [0, 0.465], [-0.09, 0.43], [-0.15, 0.32]], 0.035, { color: P.vermilionDeep, kind: 'wood', word, bevel: 0.01, joint: id.d }); g.sphere(0.018, { color: P.goldLeaf, kind: 'metal', word, seg: 7, joint: id.d }).move(0.10, 0.18, 0.03); for (const y of [0.10, 0.28]) g.box(0.27, 0.022, 0.05, { color: '#5b2a22', kind: 'wood', word, joint: id.d }).move(0, y, 0);
      const b = { kind: 'cloth' as const, word }; g.sphere(1, { ...b, seg: 11, color: '#3a4a5e', joint: id.bird }).scale(0.085, 0.12, 0.085).move(0, 0.12, -0.12).tint((_x, _y, z) => (z > -0.08 ? '#f2ead8' : undefined)); g.sphere(1, { ...b, seg: 11, color: '#f2ead8', joint: id.head }).scale(0.068, 0.066, 0.070).move(0, 0.262, -0.065); g.sphere(1, { ...b, seg: 9, color: P.vermilion, joint: id.head }).scale(0.060, 0.040, 0.062).move(0, 0.312, -0.072); g.cone(0.018, 0.12, { ...b, sides: 6, color: '#4a4a4a', joint: id.head }).rotX(1.57).move(0, 0.258, -0.005); for (const s of [-1, 1]) g.sphere(0.012, { kind: 'ink', color: INK.sumi, word: CH_ALWAYS, seg: 6, joint: id.head, id: 0 }).move(s * 0.042, 0.278, -0.018);
    }, 67);
  }
  snap(): void { this.o = this.open; }
  protected override animate(dt: number): void {
    this.o = damp(this.o, this.open, 7, dt); const d = this.j('d'), b = this.j('bird'), h = this.j('head'); d.ry = -1.9 * this.o; b.z = -0.14 + 0.24 * smoothstep(0.4, 1, this.o); b.sx = b.sy = b.sz = this.o > 0.05 ? 1 : 0.001;
    if (this.peck > 0) { this.n += dt * PECKS; const u = this.n % 1; h.rx = u < 0.4 ? 0.55 * (u / 0.4) : 0.55 * (1 - (u - 0.4) / 0.6); h.z = u < 0.4 ? 0.06 * (u / 0.4) : 0.06 * (1 - (u - 0.4) / 0.6); if (Math.floor(this.n + 0.6) !== Math.floor(this.n + 0.6 - dt * PECKS)) { this.peck--; this.onPeck?.(this.peck); } } else { this.n = 0; h.rx = damp(h.rx, 0, 9, dt); h.z = damp(h.z, 0, 9, dt); h.ry = Math.sin(this.t * 1.1) * 0.5; }
  }
}

// ─────────────────────────────────────────────────────────── drops
const DROPS = 72;
interface Drop { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; floor: number; on: boolean }
/** A woodpecker knocks its own name: one knock for each beat of き つ つ き. */
const PECKS = 4.4;
/** Water in the air. One draw call. */
export class Drops {
  private readonly d: Drop[] = Array.from({ length: DROPS }, () => ({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, s: 0, floor: 0, on: false })); private n = 0; private readonly mesh: InstancedMesh; private live = 0; private readonly m = new Matrix4(); private readonly q = new Quaternion(); private readonly v = new Vector3(); private readonly sc = new Vector3(); private readonly up = new Vector3(0, 1, 0); private readonly p = new Vector3();
  constructor(ctx: SceneCtx, private readonly water: Lagoon) {
    const g = new Geo(68); g.sphere(1, { seg: 8, color: '#eaf4fa', kind: 'skin', word: CH_ALWAYS, line: 'thin' }).warp((p) => { if (p[1] > 0) { const k = 1 - p[1] * 0.85; p[0] *= k; p[2] *= k; p[1] *= 1.7; } });
    this.mesh = ctx.instances(g, this.d.map(() => ({ at: [0, -50, 0] as V3, scale: 0.0001 })), { shadow: false }); this.mesh.frustumCulled = false; this.mesh.visible = false; ctx.onUpdate((dt) => this.update(dt));
  }
  /** One drop falls from here. */
  fall(x: number, y: number, z: number, s = 0.045, floor = 0): void { this.add(x, y, z, 0, -0.2, 0, s, floor); }
  private add(x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, floor: number): void { const d = this.d[this.n]; this.n = (this.n + 1) % DROPS; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.floor = floor; if (!d.on) this.live++; d.on = true; this.mesh.visible = true; }
  /** Something heavy went in. */
  splash(x: number, y: number, z: number, n = 26, power = 1): void { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (i % 3) * 0.4, r = (0.6 + ((i * 7) % 5) * 0.35) * power; this.add(x + Math.cos(a) * 0.15, y, z + Math.sin(a) * 0.15, Math.cos(a) * r, (3.2 + ((i * 5) % 7) * 0.42) * power, Math.sin(a) * r, 0.05 + ((i * 3) % 4) * 0.016, 0); } this.water.ring(x, z, 1); }
  private update(dt: number): void {
    if (!this.live) return; const { m, q, v, sc, p } = this;
    for (let i = 0; i < DROPS; i++) { const d = this.d[i]; if (!d.on) continue; d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < d.floor) { d.on = false; this.live--; if (i % 4 === 0 && d.floor < 0.2) this.water.ring(d.x, d.z, 0.35); d.y = -50; }
      v.set(-d.vx, -d.vy, -d.vz).normalize(); q.setFromUnitVectors(this.up, v); const l = Math.min(1.6, 0.8 + Math.abs(d.vy) * 0.12); m.compose(p.set(d.x, d.y, d.z), q, sc.set(d.s, d.s * l, d.s)); m.toArray(this.mesh.instanceMatrix.array as Float32Array, i * 16); }
    this.mesh.instanceMatrix.needsUpdate = true; if (!this.live) this.mesh.visible = false;
  }
}

// ─────────────────────────────────────────────────────────── the rope between the boat and a crank nobody can read
export class Rope {
  private readonly mesh: InstancedMesh; private readonly n = 14; private readonly m = new Matrix4(); private readonly q = new Quaternion(); private readonly a = new Vector3(); private readonly b = new Vector3(); private readonly s = new Vector3(); private readonly up = new Vector3(0, 1, 0);
  /** 0 tight as a string .. 1 slack. */
  slack = 0.6; private k = 0.6; readonly from = new Vector3(); readonly to = new Vector3();
  constructor(ctx: SceneCtx, word: number) { const g = new Geo(69); g.cyl(0.035, 0.035, 1, { sides: 5, color: '#c9a25c', kind: 'straw', word, line: 'thin' }); this.mesh = ctx.instances(g, Array.from({ length: this.n }, () => ({ at: [0, -50, 0] as V3 })), { shadow: false }); this.mesh.frustumCulled = false; }
  get visible(): boolean { return this.mesh.visible; } set visible(v: boolean) { this.mesh.visible = v; }
  update(dt: number, t: number): void {
    this.k = damp(this.k, this.slack, 7, dt); if (!this.mesh.visible) return;
    const { from, to, n, a, b, q, m, s, up } = this, L = from.distanceTo(to), sag = this.k * L * 0.26, hum = (1 - this.k) * Math.sin(t * 46) * 0.012;
    b.copy(from);
    for (let i = 0; i < n; i++) { const u = (i + 1) / n; a.copy(b); b.lerpVectors(from, to, u); b.y -= sag * 4 * u * (1 - u) - hum * Math.sin(u * 9.4); s.subVectors(b, a); const l = s.length() || 1; q.setFromUnitVectors(up, s.divideScalar(l)); m.compose(a, q, s.set(1, l * 1.02, 1)); m.toArray(this.mesh.instanceMatrix.array as Float32Array, i * 16); }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
/** Four arms of iron. */
export function anchor(g: Geo, word: number): void { g.group(() => { g.cyl(0.040, 0.032, 0.72, { sides: 7 }).move(0, 0, 0); g.tube(curve([[0.10, 0.80, 0], [0, 0.90, 0], [-0.10, 0.80, 0], [0, 0.70, 0]], 12, true), 0.020, { sides: 5, closed: true }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.4, c = Math.cos(a), s = Math.sin(a); g.tube([[0, 0.03, 0], [c * 0.16, -0.03, s * 0.16], [c * 0.30, 0.10, s * 0.30], [c * 0.33, 0.24, s * 0.33]], (t) => 0.034 - 0.018 * t, { sides: 6 }); } }, { color: '#5a6068', kind: 'metal', word }); }

// ─────────────────────────────────────────────────────────── seaweed: worn on the head, by everybody
export class Seaweed {
  readonly mesh: InstancedMesh; private readonly who: { a: Actor; y: number; s: number }[] = []; k = 0; private c = 0; private readonly m = new Matrix4(); private readonly q = new Quaternion(); private readonly p = new Vector3(); private readonly s = new Vector3(); private readonly o = new Object3D();
  constructor(ctx: SceneCtx, n: number) {
    const g = new Geo(70); g.group(() => { for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, L = 0.30 + ((i * 5) % 4) * 0.07, c = Math.cos(a), s = Math.sin(a), w = Math.sin(i * 2.1) * 0.06; g.ribbon([[c * 0.02, 0.10, s * 0.02], [c * 0.14, 0.12, s * 0.14], [c * 0.23 + w, 0.0, s * 0.23], [c * 0.25 - w, -L * 0.55, s * 0.25], [c * 0.24 + w, -L, s * 0.24]], (t) => 0.085 * (1 - 0.55 * t), { up: [c, 0.35, s], color: i % 3 ? '#4a7a4c' : '#6c9a4e' }); } g.sphere(0.13, { seg: 9, color: '#3f6b45' }).scale(1.25, 0.6, 1.2).move(0, 0.06, 0); g.poly(Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 10) * 6.283, r = i % 2 ? 0.045 : 0.10; return [Math.cos(a) * r + 0.06, 0.15, Math.sin(a) * r + 0.06]; }), { color: P.persimmon, double: true }); }, { kind: 'foliage', word: CH_ALWAYS });
    this.mesh = ctx.instances(g, Array.from({ length: n }, () => ({ at: [0, -50, 0] as V3 })), { shadow: false }); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** Who wears one: height of the crown over the feet, size. */
  wear(a: Actor, y: number, s: number): void { this.who.push({ a, y, s }); }
  update(dt: number, t: number): void {
    this.c = damp(this.c, this.k, 8, dt); const on = this.c > 0.02; this.mesh.visible = on; if (!on) return; void this.o;
    this.who.forEach(({ a, y, s }, i) => { this.q.setFromAxisAngle(UP, a.yaw + i); this.m.compose(this.p.set(a.pos.x, a.pos.y + a.air + y + (1 - this.c) * 1.2, a.pos.z), this.q, this.s.setScalar(s * this.c * (1 + 0.03 * Math.sin(t * 3 + i)))); this.m.toArray(this.mesh.instanceMatrix.array as Float32Array, i * 16); }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const UP = new Vector3(0, 1, 0);
export { clamp, lerp }; export type { Mesh };
