/**
 * II-4: what a wrong breath digs up, and what the guests wear.
 *
 *   Haniwa      a clay man from an old tomb: up 0..1, sits, dances with one arm. haniwa.awake = he is really there
 *   Hoop        わ   rolls through and is gone          Door    と   a sliding door, and nothing behind it
 *   Shell       とりがい   a cockle                      Tray    にわ   a second garden, on a tray
 *   Eggs        three in each nest
 *   Wardrobe    towels, sandals, kimonos: guests.undressed / dressed
 */
import { Mesh, Object3D, Vector3 } from 'three';
import { Actor } from '../core/actor';
import { damp } from '../core/ease';
import { INK, PIGMENT as P } from '../core/look-palette';
import { MAT } from '../core/materials';
import { Puppet, Rig, type Joint } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, circle, curve, Geo, lerp, mix, rng, smoothstep, TAU, type Col, type V2, type V3 } from '../kit/geo';

const CLAY = '#c8855a', CLAY2 = '#a9683f';

// ─────────────────────────────────────────────────────────── the clay man
/** 埴輪: a tube with a face. One arm up. He has been underground for fifteen hundred years and is glad about everything. */
export class Haniwa extends Actor {
  readonly body: Puppet;
  /** 0 = under the gravel .. 1 = out. */
  up = 0; /** 0 = clay .. 1 = he moves. */ awake = 0; /** 0..1: dances. */ dance = 0; /** 0..1: sits (in a nest, for instance). */ sits = 0;
  private u = 0; private a = 0; private s = 0; private d = 0; private v = 0;
  constructor(word: number) {
    super('haniwa'); const rig = new Rig([['b', null, [0, 0, 0]], ['h', 'b', [0, 0.66, 0]], ['l', 'b', [0.20, 0.60, 0]], ['r', 'b', [-0.20, 0.60, 0]], ['m', 'h', [0, 0.80, 0.16]]]), g = new Geo(75), id = rig.id, c = { kind: 'skin' as const, word, line: 'bold' as const };
    g.lathe([[0, 0], [0.225, 0], [0.235, 0.05], [0.215, 0.09], [0.205, 0.30], [0.215, 0.33], [0.200, 0.37], [0.198, 0.55], [0.182, 0.64], [0.150, 0.68], [0, 0.69]], { ...c, sides: 18, crease: 46, color: CLAY, joint: id.b }).tint((_x, y) => (y > 0.295 && y < 0.375 ? CLAY2 : y < 0.07 ? CLAY2 : undefined));
    g.lathe([[0.120, 0.64], [0.128, 0.72], [0.142, 0.86], [0.138, 0.98], [0.110, 1.06], [0.050, 1.10], [0, 1.105]], { ...c, sides: 16, crease: 80, color: CLAY, joint: id.h });
    // round holes for eyes, a round hole for a mouth: whoever made him was in a hurry, and got it exactly right
    for (const s of [-1, 1]) g.sphere(1, { kind: 'ink', color: '#3a1f16', word: CH_ALWAYS, seg: 12, joint: id.h, id: 0 }).scale(0.028, 0.031, 0.012).rotY(s * 0.34).move(s * 0.050, 0.905, 0.131);
    g.sphere(1, { kind: 'ink', color: '#3a1f16', word: CH_ALWAYS, seg: 12, joint: id.m, id: 0 }).scale(0.025, 0.030, 0.012).move(0, 0.800, 0.134); g.beam([0, 0.900, 0.136], [0, 0.848, 0.150], 0.022, 0.026, { ...c, color: CLAY, joint: id.h, bevel: 0.006, line: 'thin' });
    for (const s of [-1, 1]) g.sphere(1, { ...c, color: '#dd9a72', seg: 8, joint: id.h, line: 'thin', id: 0 }).scale(0.020, 0.012, 0.006).rotY(s * 0.55).move(s * 0.083, 0.845, 0.110);
    // arms: one says hello, the other holds his side
    g.tube(curve([[0.185, 0.60, 0], [0.285, 0.64, 0.02], [0.325, 0.78, 0.03], [0.320, 0.93, 0.05]], 9), (t) => 0.046 - 0.012 * t, { ...c, sides: 8, color: CLAY, joint: id.l }); g.sphere(1, { ...c, color: CLAY, seg: 8, joint: id.l }).scale(0.045, 0.055, 0.030).move(0.320, 0.955, 0.052);
    g.tube(curve([[-0.185, 0.60, 0], [-0.300, 0.52, 0.02], [-0.315, 0.40, 0.07], [-0.215, 0.35, 0.15]], 9), (t) => 0.046 - 0.012 * t, { ...c, sides: 8, color: CLAY, joint: id.r }); g.sphere(1, { ...c, color: CLAY, seg: 8, joint: id.r }).scale(0.042, 0.042, 0.032).move(-0.200, 0.345, 0.165);
    // a belt and a small sword of clay
    g.tube(circle(0.222, 18).map(([x, z]): V3 => [x, 0.335, z]), 0.016, { ...c, closed: true, sides: 5, color: CLAY2, joint: id.b, line: 'thin' });
    this.body = new Puppet(rig, g.bake()); this.wear(this.body); this.scale = 1.7; this.eyeLevel = 1.5; this.nav = null; this.visible = false;
  }
  private j(n: string): Joint { return (this.body.j as Record<string, Joint>)[n]; }
  snap(): void { this.u = this.up; this.a = this.awake; this.s = this.sits; this.d = this.dance; }
  protected override animate(dt: number): void {
    const t = this.t; this.v += ((this.up - this.u) * 90 - this.v * 9) * Math.min(dt, 0.05); this.u += this.v * Math.min(dt, 0.05); this.a = damp(this.a, this.awake, 6, dt); this.s = damp(this.s, this.sits, 6, dt); this.d = damp(this.d, this.dance, 5, dt);
    const u = this.u, a = this.a, d = this.d, s = this.s, b = this.j('b'), h = this.j('h'), l = this.j('l'), r = this.j('r'), m = this.j('m'), q = Math.sin(t * 6.2), p = Math.sin(t * 3.1); this.visible = this.up > 0 || u > 0.02;
    b.y = -1.22 * (1 - Math.min(1.15, u)) + Math.abs(q) * 0.05 * d; b.ry = p * 0.35 * d + Math.sin(t * 0.7) * 0.05 * a; b.rz = q * 0.09 * d + Math.sin(t * 1.9) * 0.02 * a; const sq = 1 - 0.13 * s + (u - 1) * 0.25; b.sy = sq; b.sx = b.sz = 1 + 0.07 * s - (u - 1) * 0.12;
    h.rz = -q * 0.10 * d + Math.sin(t * 1.3) * 0.05 * a; h.ry = this.lookYaw * 0.8 * a; l.rz = -(0.5 + 0.5 * q) * 0.55 * d + Math.sin(t * 5) * 0.12 * a * (1 - d); l.rx = 0.10 * p * d; r.rz = (0.5 - 0.5 * q) * 0.45 * d; m.sx = m.sy = 1 + (0.18 * Math.sin(t * 6.2) + 0.1) * d;
  }
}

// ─────────────────────────────────────────────────────────── small things
export class Small {
  readonly hoop: Mesh; readonly door: Mesh; readonly pane: Mesh; readonly shellA: Mesh; readonly shellB: Mesh; readonly tray: Mesh; readonly tray2: Mesh; readonly eggs: Mesh[] = []; readonly tash: Mesh;
  private k = { door: 0, shell: 0, tray: 0, tray2: 0 }; readonly on = { door: false, shell: false, tray: false, tray2: false };
  private rolling = -1; private t = 0; private slide = 0;
  constructor(readonly ctx: SceneCtx, W: { niwa: number; hen: number }, readonly at: { door: V3; shell: V3; nest1: V3; nest2: V3; ground: number }) {
    const small = (seed: number, fn: (g: Geo) => void, name: string): Mesh => { const g = ctx.geo(seed); fn(g); const m = ctx.prop(g, { shadow: false }); m.visible = false; m.name = name; return m; };
    this.hoop = small(51, (g) => { g.group(() => { for (const q of [0, 1]) g.tube(circle(0.52, 34).map(([x, y], i): V3 => [x, y, 0.028 * Math.sin(i * 1.85 + q * Math.PI)]), 0.028, { closed: true, sides: 6, color: q ? '#c5cf7e' : '#a9bf6a' }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; g.cyl(0.048, 0.048, 0.09, { sides: 8, color: '#7e9a4e' }).rotZ(-a + Math.PI / 2).move(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0).move(0, 0, 0); } }, { kind: 'wood', word: CH_ALWAYS, line: 'bold' }); }, 'hoop');
    this.door = small(52, (g) => { g.group(() => { for (const s of [-1, 1]) g.box(0.12, 2.5, 0.16, { color: '#6d4d3a', bevel: 0.02 }).move(s * 1.02, 0, 0); g.box(2.4, 0.13, 0.22, { color: '#6d4d3a', bevel: 0.02 }).move(0, 2.44, 0); g.box(2.2, 0.08, 0.2, { color: '#6d4d3a', bevel: 0.02 }).move(0, 0, 0); g.box(0.95, 2.36, 0.05, { color: '#efe3c4', kind: 'paper' }).move(0.49, 0.06, -0.04); for (let i = 1; i < 6; i++) g.box(0.95, 0.03, 0.07, { color: '#7a5a42', line: 'thin' }).move(0.49, 0.06 + i * 0.395, -0.04); for (let i = 1; i < 3; i++) g.box(0.03, 2.36, 0.07, { color: '#7a5a42', line: 'thin' }).move(0.03 + i * 0.32, 0.06, -0.04); }, { kind: 'wood', word: CH_ALWAYS, line: 'bold' }); }, 'door');
    this.pane = small(53, (g) => { g.group(() => { g.box(1.0, 2.36, 0.05, { color: '#fbf3dc', kind: 'paper' }); for (const [w, h, x, y] of [[1.0, 0.06, 0, 0], [1.0, 0.06, 0, 2.30], [0.06, 2.36, -0.47, 0], [0.06, 2.36, 0.47, 0]] as const) g.box(w, h, 0.08, { color: '#7a5a42' }).move(x, y, 0); for (let i = 1; i < 6; i++) g.box(0.95, 0.03, 0.07, { color: '#7a5a42', line: 'thin' }).move(0, i * 0.395, 0); for (let i = 1; i < 3; i++) g.box(0.03, 2.36, 0.07, { color: '#7a5a42', line: 'thin' }).move(-0.5 + i * 0.333, 0, 0); }, { kind: 'wood', word: CH_ALWAYS, line: 'normal' }); }, 'pane');
    const half = (g: Geo) => { g.group(() => { g.sheet(14, 7, (u, v) => { const a = (u - 0.5) * Math.PI * 1.04, q = Math.sin((v * Math.PI) / 2), R = 0.58 * (1 + 0.025 * Math.cos(u * 14 * TAU)); return [Math.sin(a) * R * q, 0.24 * Math.sqrt(Math.max(0, 1 - q * q)) + 0.012 * Math.cos(u * 14 * TAU) * q, Math.cos(a) * R * q - 0.10]; }, { double: true }).tint((x, _y, z) => { const d = Math.hypot(x, z + 0.1); return Math.sin(d * 34) > 0.35 ? '#c98a6a' : undefined; }); }, { kind: 'skin', color: '#f0dcc4', word: CH_ALWAYS, line: 'bold', oneId: true }); };
    this.shellA = small(54, (g) => { half(g); g.all().scale(1, -1, 1).move(0, 0.24, 0); g.group(() => { g.tube([[0.05, 0.22, 0.10], [0.12, 0.30, 0.42], [0.02, 0.34, 0.62], [-0.14, 0.42, 0.56]], (t) => 0.095 * (1 - t * 0.75), { sides: 8 }); }, { kind: 'skin', color: '#4a3444', word: CH_ALWAYS, line: 'normal' }); g.sphere(0.055, { seg: 10, kind: 'paper', color: '#ffffff', word: CH_ALWAYS }).move(-0.18, 0.30, 0.30); }, 'shell'); this.shellB = small(55, half, 'shell lid');
    const garden = (g: Geo) => { g.group(() => {
      g.box(1.5, 0.13, 1.05, { kind: 'wood', color: '#8c3b2a', bevel: 0.03, line: 'bold' }); g.box(1.36, 0.03, 0.91, { kind: 'matte', color: '#e9ebe6', line: 'thin' }).move(0, 0.125, 0); for (let i = 0; i < 4; i++) g.tube(Array.from({ length: 9 }, (_, k): V3 => [-0.6 + k * 0.15, 0.158, 0.10 + i * 0.09 + 0.018 * Math.sin(k * 1.1 + i)]), 0.006, { sides: 3, kind: 'ink', color: '#8c97a6', line: 'thin' });
      g.ico(0.16, 2, { kind: 'foliage', color: '#74b088' }).scale(1.7, 0.6, 1.1).move(-0.36, 0.15, -0.16); g.tube(curve([[-0.36, 0.15, -0.16], [-0.30, 0.36, -0.15], [-0.42, 0.52, -0.16], [-0.33, 0.68, -0.15]], 9), (t) => 0.034 - 0.016 * t, { kind: 'wood', color: '#7a4f3a', sides: 6 }); for (const [x, y, q] of [[-0.12, 0.52, 0.15], [-0.56, 0.60, 0.16], [-0.32, 0.77, 0.19]] as const) g.ico(q, 2, { kind: 'foliage', color: '#2f7d68' }).scale(1.35, 0.42, 1).noise(0.02, 7, x).move(x, y, -0.15);
      for (const [x, z, q] of [[0.14, -0.05, 0.10], [0.28, 0.02, 0.06]] as const) g.ico(q, 1, { kind: 'stone', color: '#98a4aa' }).scale(1.1, 0.9, 0.9).move(x, 0.15 + q * 0.5, z); for (const s of [-1, 1]) g.box(0.032, 0.32, 0.032, { kind: 'wood', color: P.vermilion }).move(0.48 + s * 0.12, 0.14, -0.22); for (const y of [0.36, 0.45]) g.box(y > 0.4 ? 0.40 : 0.32, 0.034, 0.045, { kind: 'wood', color: P.vermilion }).move(0.48, y, -0.22);
    }, { word: CH_ALWAYS, line: 'normal' }); };
    this.tray = small(56, garden, 'second garden'); this.tray2 = small(57, garden, 'third garden');
    for (let i = 0; i < 6; i++) { const e = small(58, (g) => { g.sphere(0.135, { seg: 12, kind: 'paper', color: '#fffaf0', word: CH_ALWAYS, line: 'normal' }).warp((p) => { p[1] *= 1.28 * (1 + 0.10 * (p[1] > 0 ? 1 : 0)); const q = p[1] > 0 ? 1 - p[1] * 0.9 : 1; p[0] *= q; p[2] *= q; }); }, `egg ${i}`); this.eggs.push(e); }
    this.tash = small(59, (g) => { g.group(() => { for (const s of [-1, 1]) g.tube(curve([[0, 0, 0], [s * 0.07, 0.024, 0.006], [s * 0.15, 0.0, 0], [s * 0.20, 0.036, -0.01]], 9), (t) => 0.030 * (1 - t * 0.85), { sides: 6 }); }, { kind: 'ink', color: INK.sumi, word: CH_ALWAYS, oneId: true }); }, 'moustache');
    void W; ctx.onUpdate((dt) => this.update(dt));
  }
  roll(): void { if (this.rolling < 0) { this.rolling = 0; } }
  snap(): void { for (const k of ['door', 'shell', 'tray', 'tray2'] as const) this.k[k] = this.on[k] ? 1 : 0; }
  private update(dt: number): void {
    this.t += dt; const { t, at, k, on } = this, y0 = at.ground; for (const q of ['door', 'shell', 'tray', 'tray2'] as const) k[q] = damp(k[q], on[q] ? 1 : 0, on[q] ? 9 : 14, dt);
    if (this.rolling >= 0) { this.rolling += dt * 4.6; const x = -7.4 + this.rolling, u = this.rolling / 19, h = this.hoop; h.visible = u < 1; const b = Math.abs(Math.sin(this.rolling * 0.55)) * 0.85 * (1 - u); h.position.set(x, y0 + 0.62 + b, 2.6 - Math.sin(u * 3) * 1.1); h.rotation.set(0.05, 0.12, -x / 0.52); h.scale.setScalar(1.15); if (u >= 1) this.rolling = -1; }
    { const q = k.door, m = this.door, p = this.pane, v = q > 0.02; m.visible = p.visible = v; if (v) { const drop = (1 - q) * 5, w = on.door ? Math.sin(q * 14) * (1 - q) * 0.12 : 0; m.position.set(at.door[0], at.door[1] + drop, at.door[2]); m.rotation.set(0, -0.16, w); this.slide = damp(this.slide, on.door && q > 0.98 ? Math.max(0, Math.sin(t * 0.55)) * 0.86 : 0, 5, dt); const c = Math.cos(-0.16), s = Math.sin(-0.16), o = -0.47 + this.slide * 0.94; p.position.set(at.door[0] + o * c + 0.04 * s, at.door[1] + 0.06 + drop, at.door[2] - o * s + 0.04 * c); p.rotation.copy(m.rotation); } }
    { const q = k.shell, a = this.shellA, b = this.shellB, v = q > 0.02; a.visible = b.visible = v; if (v) { const [x, y, z] = at.shell, o = 0.25 + 0.42 * Math.max(0, Math.sin(t * 2.2)) * (on.shell ? 1 : 0); a.position.set(x, y - 0.5 * (1 - q), z); a.scale.setScalar(1.35 * q); b.position.set(x, y + 0.30 * q - 0.5 * (1 - q), z - 0.10); b.rotation.x = -o; b.scale.setScalar(1.35 * q); a.rotation.y = b.rotation.y = 0.25; } }
    for (const [m, q, p] of [[this.tray, k.tray, at.nest2], [this.tray2, k.tray2, at.nest1]] as const) { m.visible = q > 0.02; if (m.visible) { m.position.set(p[0], p[1] + 0.34 + (1 - q) * 2.6, p[2] + 0.05); m.rotation.y = 0.12; m.scale.setScalar(0.4 + 0.72 * q); } }
  }
}

// ─────────────────────────────────────────────────────────── what one wears
const FR = { ka: { rx: 0.40, rz: 0.31, h: 0.36 }, e: { rx: 0.315, rz: 0.29, h: 0.56 }, ru: { rx: 0.20, rz: 0.19, h: 0.84 }, kachi: { rx: 0.165, rz: 0.145, h: 1.0 } } as const;
export type Guest = keyof typeof FR;
const prof = (y: number): number => Math.sqrt(Math.max(0, 1 - ((y - 0.40) / (y < 0.40 ? 0.46 : 0.62)) ** 2)) * (y < 0.40 ? 1 : 1 - 0.10 * (y - 0.40));
/** Pretty cloth, one design each: background, pattern, collar, belt. */
const CLOTH: Record<Guest, readonly [Col, Col, Col, Col]> = { ka: ['#33538a', '#dfe6ea', '#fbf7ee', P.goldLeaf], e: ['#a94a6a', '#f6cdd3', '#fbf7ee', '#2f7d68'], ru: ['#2f7d68', '#dba14a', '#fbf7ee', '#8c3b2a'], kachi: ['#5b4a86', '#a99acb', '#fbf7ee', P.goldLeaf] };

function towel(g: Geo, who: Guest, word: number): void {
  const f = FR[who], c = { kind: 'cloth' as const, color: '#f4f1e8', word, line: 'normal' as const }, y0 = who === 'kachi' ? 0.46 : 0.05 * f.h, y1 = who === 'kachi' ? 0.80 : 0.60 * f.h;
  const R = (y: number): number => (who === 'kachi' ? 1.12 : 1.06 * Math.max(0.55, prof(y / f.h)));
  g.sheet(26, 5, (u, v) => { const a = u * TAU, y = lerp(y0, y1, v), q = R(y) + 0.020 * Math.sin(u * TAU * 7 + v * 2); return [Math.sin(a) * f.rx * q, y, Math.cos(a) * f.rz * q + (who === 'kachi' ? 0.03 : 0)]; }, { ...c, closedU: true, double: true }).tint((_x, y) => { const v = (y - y0) / (y1 - y0); return v > 0.14 && v < 0.24 ? '#7fa3cf' : undefined; });
  // the end, tucked in
  { const a = 0.55, y = y1 - 0.06, q = R(y) + 0.05; g.sheet(3, 4, (u, v) => { const b = a + (u - 0.5) * 0.42, yy = y + 0.05 - v * (y1 - y0) * 0.55; return [Math.sin(b) * f.rx * (q + 0.03 * v), yy, Math.cos(b) * f.rz * (q + 0.03 * v) + (who === 'kachi' ? 0.03 : 0)]; }, { ...c, double: true }); }
}
/** The small towel one puts on one's head in a hot spring. Folded twice. Nobody can say why, everybody does it. */
function headTowel(g: Geo, who: Guest, word: number): void { const f = FR[who], y = who === 'kachi' ? 1.205 : f.h + 0.005, z = who === 'kachi' ? 0.12 : -0.01; g.group(() => { g.box(0.23, 0.045, 0.17, { bevel: 0.018 }).move(0, 0, 0); g.box(0.215, 0.04, 0.155, { bevel: 0.016 }).move(0.008, 0.040, 0.004); }, { kind: 'cloth', color: '#f7f4ec', word, line: 'normal' }).tint((x) => (Math.abs(x - 0.075) < 0.02 ? '#7fa3cf' : undefined)).rotZ(0.06).move(0, y, z); }
/** Worn: long, belted, closed left over right as seen by whoever wears it: in the picture the collar draws a small y. */
function kimonoOn(g: Geo, who: Guest, word: number): void {
  const f = FR[who], [bg, pat, col, obi] = CLOTH[who], k = who === 'kachi', y0 = k ? 0.10 : 0.015, y1 = k ? 0.93 : f.h * 0.70, z0 = k ? 0.03 : 0, c = { kind: 'cloth' as const, word, line: 'normal' as const }, R = (y: number): number => (k ? lerp(1.55, 0.88, smoothstep(0.1, 0.9, y)) : Math.max(1.05 * Math.max(0.62, prof(y / f.h)), 0.98 * (1 - 0.25 * (y / f.h)))) + 0.03;
  const at = (a: number, y: number, up = 0): V3 => [Math.sin(a) * f.rx * (R(y) + up), y, Math.cos(a) * f.rz * (R(y) + up) + z0];
  g.sheet(28, 9, (u, v) => at(u * TAU, lerp(y0, y1, v), 0.012 * Math.sin(u * TAU * 5) * (1 - v)), { ...c, color: bg, closedU: true, double: true }).tint((x, y, z) => { const a = Math.atan2(x, z), q = Math.floor((a / TAU) * 14 + 100), r = Math.floor((y - y0) / 0.085); return (q * 3 + r * 5) % 7 === 0 && y < y1 - 0.12 ? pat : undefined; });
  { const ym = lerp(y0, y1, 0.56); g.sheet(26, 2, (u, v) => at(u * TAU, ym + (v - 0.5) * (y1 - y0) * 0.24, 0.045), { ...c, color: obi, closedU: true, double: true }); g.group(() => { for (const s of [-1, 1]) g.sphere(1, { seg: 8 }).scale(0.085, 0.055, 0.04).rotZ(s * 0.35).move(s * 0.075, 0, 0); }, { ...c, color: mix(obi, INK.paper, 0.25), oneId: true }).move(0, ym + 0.02, -f.rz * R(ym) - 0.07 + z0); }
  const cw = k ? 0.040 : 0.034, long: V3[] = [], short: V3[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = lerp(y1 + 0.012, lerp(y0, y1, 0.66), t); long.push(at(lerp(0.72, -0.20, t), y, 0.055)); if (i <= 5) short.push(at(lerp(-0.72, -0.06, t * 1.3), y, 0.045)); } // the long band falls from the viewer's right to the left: y
  for (const q of [short, long]) g.ribbon(q, cw, { ...c, color: col, up: [0, 0, 1], line: 'thin' });
}
/** On the rack, back to the viewer, arms wide: that is how one shows a kimono. */
function kimonoHung(g: Geo, who: Guest, word: number, at: V3, s: number, seed: number): void {
  const [bg, pat, col, obi] = CLOTH[who], r = rng(seed), c = { kind: 'cloth' as const, word, line: 'normal' as const }; void obi;
  g.group(() => {
    g.sheet(12, 12, (u, v) => { const y = 1.34 * v, x = (u - 0.5) * lerp(0.92, 0.80, v); return [x, y, 0.05 * Math.sin(u * 9 + 1) * (1 - v) + 0.02]; }, { ...c, color: bg, double: true, sway: 0.06 }).tint((x, y) => { const q = Math.floor((x + 1) * 7.5), w = Math.floor(y * 6.5); return y < 0.42 && (q * 3 + w * 2) % 5 === 0 ? pat : (q + w * 3) % 11 === 0 ? pat : undefined; });
    for (const e of [-1, 1]) g.sheet(6, 7, (u, v) => { const x = e * (0.38 + 0.44 * u), y = lerp(0.62 + 0.03 * u, 1.34 - 0.02 * u, v); return [x, y, 0.028 + 0.03 * Math.sin(u * 5 + v * 3)]; }, { ...c, color: bg, double: true, sway: 0.08 }).tint((x, y) => (Math.abs(x) > 0.74 ? col : (Math.floor(x * 8) + Math.floor(y * 7)) % 4 === 0 ? pat : undefined));
    g.ribbon([[-0.12, 1.36, 0.05], [0, 1.31, 0.07], [0.12, 1.36, 0.05]], 0.07, { ...c, color: col, up: [0, 0, 1] });
    const [fx, fy] = [r.range(-0.12, 0.12), r.range(0.75, 0.95)]; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.poly(circle(0.052, 7).map(([x, y]): V3 => [fx + Math.cos(a) * 0.075 + x, fy + Math.sin(a) * 0.075 + y, 0.062]), { ...c, color: pat, line: 'thin', double: true }); }
  }).scale(s).at(at);
}

export interface Wear { towel: Mesh; head: Mesh; kimono: Mesh }
/** Everybody's clothes. They hang on the actors, so they move along. */
export class Wardrobe {
  readonly of = {} as Record<Guest, Wear>; onRack!: Mesh; readonly sandals: Mesh[] = []; boots!: Mesh; private readonly spots: { from: Vector3; to: Vector3; k: number; go: boolean; delay: number }[] = [];
  constructor(private readonly ctx: SceneCtx, private readonly word: number, private readonly who: Record<Guest, Actor>, private readonly rackAt: V3) {
    ctx.onUpdate((dt) => { for (let i = 0; i < this.spots.length; i++) { const s = this.spots[i]; if (!s.go || s.k >= 1) continue; if ((s.delay -= dt) > 0) continue; s.k = Math.min(1, s.k + dt / 0.55); this.pose(i); } });
  }
  /** Sewn in small steps, so that nothing stands still meanwhile. */
  async sew(): Promise<this> {
    const { ctx, word, who, rackAt } = this;
    const hang = (a: Actor, fn: (g: Geo) => void, seed: number): Mesh => { const g = ctx.geo(seed); fn(g); const m = new Mesh(ctx.own(g.bake()), MAT.world); m.frustumCulled = false; a.root.add(m); return m; }; // their shapes go with the place: an actor only clears away his own
    for (const [i, k] of (Object.keys(FR) as Guest[]).entries()) { this.of[k] = { towel: hang(who[k], (g) => towel(g, k, word), 61 + i), head: hang(who[k], (g) => headTowel(g, k, word), 65 + i), kimono: hang(who[k], (g) => kimonoOn(g, k, word), 69 + i) }; await ctx.breathe(); }
    { const g = ctx.geo(73); (['ka', 'e', 'ru', 'kachi'] as const).forEach((k, i) => kimonoHung(g, k, word, [rackAt[0] - 1.32 + i * 0.90, rackAt[1] + 0.56, rackAt[2] + 0.04 + i * 0.03], 1.04, i + 3)); this.onRack = ctx.prop(g, { shadow: false }); } await ctx.breathe();
    const pair = (seed: number, col: Col, strap: Col, s: number): Mesh => { const g = ctx.geo(seed); g.group(() => { for (const e of [-1, 1]) { g.extrude(Array.from({ length: 14 }, (_, i): V2 => { const a = (i / 14) * TAU; return [e * 0.10 + Math.sin(a) * 0.062, Math.cos(a) * 0.135 * (1 + 0.06 * Math.cos(a))]; }), 0.034, { color: col, bevel: 0.008 }); for (const q of [-1, 1]) g.tube([[e * 0.10, 0.045, 0.075], [e * 0.10 + q * 0.032, 0.075, 0.02], [e * 0.10 + q * 0.048, 0.040, -0.045]], 0.012, { sides: 5, color: strap, kind: 'cloth' }); } }, { kind: 'straw', word, line: 'normal' }).scale(s); const m = ctx.prop(g, { shadow: false }); m.name = 'sandals'; return m; };
    for (const [i, [c, d, s]] of ([['#e2b765', P.vermilion, 1.5], ['#d9a35a', '#33538a', 1.4], ['#e2b765', '#2f7d68', 1.35], ['#8c3b2a', '#fbf7ee', 1.35], ['#e2b765', '#5b4a86', 0.8]] as const).entries()) { this.sandals.push(pair(74 + i, c, d, s)); this.spots.push({ from: new Vector3(), to: new Vector3(), k: 0, go: false, delay: 0 }); }
    { const g = ctx.geo(80); g.group(() => { for (const e of [-1, 1]) { g.sphere(1, { seg: 10 }).scale(0.062, 0.050, 0.105).move(e * 0.082, 0.045, 0.035); g.cyl(0.056, 0.064, 0.15, { sides: 10 }).move(e * 0.082, 0.05, -0.025); g.cyl(0.068, 0.068, 0.035, { sides: 10, color: '#fffdf6' }).move(e * 0.082, 0.185, -0.025); } }, { kind: 'paper', color: '#ffffff', word: CH_ALWAYS, line: 'normal' }).scale(1.25); this.boots = ctx.prop(g, { shadow: false }); this.boots.visible = false; this.boots.name = 'boots'; }
    await ctx.breathe(); return this;
  }
  private pose(i: number): void { const s = this.spots[i], m = this.sandals[i], e = s.k * s.k * (3 - 2 * s.k); m.position.lerpVectors(s.from, s.to, e); m.position.y += Math.sin(s.k * Math.PI) * 0.75; m.rotation.y = s.k * Math.PI; }
  /** Where the pair stands now, and where on the shelf it belongs. */
  sandal(i: number, from: V3, shelf: V3): void { const s = this.spots[i]; s.from.set(...from); s.to.set(...shelf); s.k = 0; s.go = false; this.pose(i); }
  /** One after another, neatly. */
  tidy(now = false): void { for (const [i, s] of this.spots.entries()) { s.go = true; s.delay = i * 0.14; if (now) { s.k = 1; this.pose(i); } } }
  towels(k: Guest, on: boolean): void { const w = this.of[k]; w.towel.visible = w.head.visible = on; }
  kimono(k: Guest, on: boolean): void { this.of[k].kimono.visible = on; }
}
void Object3D;

/** Who only stands and breathes moves every second frame; whoever is hidden or out of the picture sleeps. The trick of II-2 (a2s2.cast.ts), for both places. */
export function easy(ctx: SceneCtx, list: readonly (Actor & { act?: unknown })[]): void {
  const cam = ctx.cam, win = cam as unknown as { readonly w: number; readonly h: number };
  list.forEach((a, i) => {
    const full = a.update.bind(a), p = { x: 0, y: 0 }, owed = new Float32Array(1); let n = i, seen = true;
    a.update = (dt) => {
      owed[0] += dt; n++; if (n % 8 === 0) seen = a.visible && cam.project(a.pos.x, a.pos.y + 0.6, a.pos.z, p) && p.x > -140 && p.x < win.w + 140 && p.y > -140 && p.y < win.h + 180;
      if (!a.walking && !a.act && a.gait === 0 && (n % 2 !== 0 || (!seen && n % 8 !== 0))) return;
      full(Math.min(owed[0], 0.14)); owed[0] = 0;
    };
  });
}
