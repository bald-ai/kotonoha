/**
 * Small animals without a part in the story, which is why they are so happy.
 *
 *   new Koi({ word, look: 'red' | 'gold' | 'ink' })   lives at y = 0 of the water: settle('swim'), play('leap'), play('gulp')
 *   new Crab({ word })                                 walks sideways, whatever you tell it
 *   new Beetle({ word })                               one horn, two wings, no doubts
 */
import { CH_ALWAYS, Geo, curve, mix, type Brush, type Col, type V3 } from '../kit/geo';
import { INK, PIGMENT as P } from '../core/look-palette';
import { Rig } from '../core/puppet';
import { Performer, TAU, bump, dice, hold, wave, type Clips } from './perform';

const ink = (id?: number): Brush => ({ color: INK.sumi, kind: 'ink', word: CH_ALWAYS, ...(id ? { id } : {}) });

// ───────────────────────────────────────────────────────────── carp
const FISH = new Rig([['body', null, [0, 0, 0.06]], ['mid', 'body', [0, 0, -0.04]], ['t1', 'mid', [0, 0, -0.14]], ['t2', 't1', [0, 0, -0.23]], ['finL', 'body', [0.052, -0.020, 0.085]], ['finR', 'body', [-0.052, -0.020, 0.085]], ['jaw', 'body', [0, -0.012, 0.205]], ['eyes', 'body', [0, 0.020, 0.170]]]);
type FJ = (typeof FISH.names)[number];
export type KoiAct = 'swim' | 'rest' | 'leap' | 'gulp' | 'dart' | 'turn';
function koi(w: number | undefined, look: 'red' | 'gold' | 'ink'): Geo {
  const g = new Geo(131).paint({ line: 'bold', kind: 'cloth', word: w }), j = FISH.id, id = g.newId(), base: Col = look === 'gold' ? P.goldLeaf : P.gofun, spot: Col = look === 'gold' ? P.amber : look === 'ink' ? '#3b3a40' : P.vermilion;
  const Z = [0.225, 0.20, 0.15, 0.08, 0.0, -0.09, -0.17, -0.235, -0.262], R = [0.012, 0.030, 0.050, 0.062, 0.062, 0.050, 0.032, 0.016, 0.010], b = g.tube(curve(Z.map((z): V3 => [0, 0.004 * Math.sin(z * 9), z]), 18), (t) => { const u = t * 8, i = Math.min(7, Math.floor(u)); return R[i] + (R[i + 1] - R[i]) * (u - i); }, { sides: 12, color: base, id }).scale(0.86, 1.06, 1);
  const { pos, bon } = g; g.boned = true; for (let v = b.v0; v < b.v1; v++) { const z = pos[v * 3 + 2], o = v * 4, s = (a: number, c: number) => { const k = Math.max(0, Math.min(1, (a - z) / (a - c))); return Math.round(255 * k * k * (3 - 2 * k)); }; if (z > -0.04) { bon[o] = j.body; bon[o + 1] = j.mid; bon[o + 2] = s(0.06, -0.06); } else if (z > -0.15) { bon[o] = j.mid; bon[o + 1] = j.t1; bon[o + 2] = s(-0.07, -0.16); } else { bon[o] = j.t1; bon[o + 1] = j.t2; bon[o + 2] = s(-0.17, -0.245); } }
  b.tint((x, y, z) => (y > 0.004 && Math.sin(z * 31 + 1.1) + Math.sin(x * 44 + z * 13) * 0.7 > 0.25 ? spot : undefined));
  g.poly([[0, 0.012, -0.245], [0, 0.072, -0.335], [0, 0.030, -0.312], [0, 0.0, -0.300], [0, -0.030, -0.312], [0, -0.066, -0.330], [0, -0.010, -0.245]], { double: true, color: mix(base, spot, 0.5), joint: j.t2, id: id + 1 });
  g.poly([[0, 0.060, 0.055], [0, 0.104, 0.010], [0, 0.088, -0.045], [0, 0.050, -0.085]], { double: true, color: mix(base, spot, 0.6), joint: j.mid, id: id + 1 });
  for (const s of [1, -1]) { const F = s > 0 ? j.finL : j.finR; g.poly([[s * 0.048, -0.022, 0.100], [s * 0.118, -0.046, 0.066], [s * 0.112, -0.050, 0.030], [s * 0.050, -0.030, 0.052]], { double: true, color: mix(base, spot, 0.3), joint: F, id: id + 2 }); g.sphere(0.0105, { seg: 8, ...ink(id + 3), joint: j.eyes }).scale(0.6, 1, 1).move(s * 0.0365, 0.018, 0.168); g.sphere(0.0036, { seg: 5, ...ink(id + 3), color: INK.paper, joint: j.eyes }).move(s * 0.0430, 0.0215, 0.1715); g.rod([s * 0.012, -0.018, 0.212], [s * 0.030, -0.036, 0.226], 0.0022, { sides: 4, color: base, joint: j.jaw, line: 'thin' }); }
  g.sphere(0.013, { seg: 7, color: P.skin, joint: j.jaw, id }).scale(1, 0.7, 0.8).move(0, -0.010, 0.214);
  return g;
}
export class Koi extends Performer<FJ, KoiAct> {
  private hopAt = -1.5;
  constructor(o: { word?: number; look?: 'red' | 'gold' | 'ink'; scale?: number } = {}) { super('koi', FISH, koi(o.word, o.look ?? 'red').bake(), 'swim'); this.scale = o.scale ?? 1; this.speed = 0.55; this.stride = 0.35; this.eyeLevel = 0; this.spring(14, 0.7, 'mid', 't1', 't2'); }
  private beat(t: number, hz: number, k: number): void { const g = this.g; g.body.ry = wave(t, hz) * 0.10 * k; g.mid.ry = wave(t, hz, -0.12) * 0.20 * k; g.t1.ry = wave(t, hz, -0.26) * 0.36 * k; g.t2.ry = wave(t, hz, -0.40) * 0.52 * k; g.finL.rz = -0.2 + wave(t, hz * 0.7) * 0.25; g.finR.rz = 0.2 - wave(t, hz * 0.7, 0.2) * 0.25; }
  protected readonly clips: Clips<Koi, KoiAct> = {
    swim: { d: 0, f: (p, t) => { p.beat(t, 0.9 + 1.1 * p.gait, 0.75 + 0.5 * p.gait); p.g.body.rz = wave(t, 0.3) * 0.05; }, walk: true },
    rest: { d: 0, f: (p, t) => { p.beat(t, 0.35, 0.35); p.g.jaw.rx = 0.2 * Math.max(0, wave(t, 0.7)); }, walk: true },
    // up, over, and in again, for no reason
    leap: { d: 1.2, begin: (p) => { p.hopAt = 0.12; }, f: (p, t) => { const u = Math.max(0, Math.min(1, (t - 0.12) / 0.5)), k = hold(t, 0.05, 0.15, 0.6, 0.75); p.beat(t, 3.2, 0.7 * k + 0.3); p.g.body.rx = (-1.05 + 2.1 * u) * k; p.g.body.rz = 0.4 * k; p.g.finL.rz -= 0.7 * k; p.g.finR.rz += 0.7 * k; }, k: 1.8 },
    gulp: { d: 2.0, f: (p, t) => { const k = hold(t, 0.1, 0.4, 1.5, 1.9), o = Math.max(0, wave(t, 2.4)) * hold(t, 0.4, 0.5, 1.4, 1.5); p.beat(t, 1.2, 0.5); p.g.body.rx = -0.85 * k; p.g.jaw.rx = 0.5 * o; p.g.jaw.sx = p.g.jaw.sy = 1 + 0.7 * o; } },
    dart: { d: 0.9, f: (p, t) => { const k = hold(t, 0.02, 0.08, 0.5, 0.85); p.beat(t, 5, 0.6 + 0.9 * k); p.g.finL.rz -= 0.6 * k; p.g.finR.rz += 0.6 * k; }, walk: true, k: 1.6 },
    turn: { d: 1.4, f: (p, t) => { const k = bump(t, 0.05, 1.3); p.g.body.ry = 0.5 * k; p.g.mid.ry = 0.6 * k; p.g.t1.ry = 0.6 * k; p.g.t2.ry = 0.5 * k; }, walk: true },
  };
  protected legs(): void { /* it has better things */ }
  protected face(dt: number): void { if (this.hopAt >= 0) { this.hopAt -= dt; if (this.hopAt < 0) this.hop(0.34 * this.scale); } }
}

// ───────────────────────────────────────────────────────────── crab
const CRAB = new Rig([['body', null, [0, 0.075, 0]], ['eyes', 'body', [0, 0.105, 0.055]], ['armL', 'body', [0.092, 0.070, 0.055]], ['clawL', 'armL', [0.165, 0.080, 0.105]], ['tipL', 'clawL', [0.170, 0.100, 0.120]], ['armR', 'body', [-0.092, 0.070, 0.055]], ['clawR', 'armR', [-0.165, 0.080, 0.105]], ['tipR', 'clawR', [-0.170, 0.100, 0.120]], ['l1', 'body', [0.10, 0.065, 0.02]], ['l2', 'body', [0.10, 0.065, -0.03]], ['r1', 'body', [-0.10, 0.065, 0.02]], ['r2', 'body', [-0.10, 0.065, -0.03]]]);
type CJ = (typeof CRAB.names)[number];
export type CrabAct = 'stand' | 'snip' | 'threat' | 'hide' | 'dance' | 'wave' | 'look';
function crab(w?: number): Geo {
  const g = new Geo(141).paint({ line: 'bold', kind: 'cloth', word: w }), j = CRAB.id, id = g.newId(), red = mix(P.vermilion, P.persimmon, 0.4), pale = P.persimmon;
  g.sphere(1, { seg: 14, color: red, joint: j.body, id }).scale(0.125, 0.056, 0.094).warp((p) => { if (p[1] < -0.028) p[1] = -0.028; p[2] += p[0] * p[0] * -0.9; }).move(0, 0.078, 0).tint((_x, y) => (y < 0.062 ? P.skin : undefined));
  for (const s of [1, -1]) {
    const A = s > 0 ? j.armL : j.armR, C = s > 0 ? j.clawL : j.clawR, T = s > 0 ? j.tipL : j.tipR, m = (p: V3): V3 => [p[0] * s, p[1], p[2]];
    g.rod(m([0.022, 0.110, 0.066]), m([0.030, 0.152, 0.078]), 0.0055, { sides: 5, color: red, joint: j.eyes, line: 'thin' }); g.sphere(0.0145, { seg: 8, ...ink(), joint: j.eyes }).at(m([0.031, 0.160, 0.080])); g.sphere(0.0046, { seg: 5, ...ink(), color: INK.paper, joint: j.eyes }).at([0.031 * s + 0.004, 0.166, 0.0925]);
    g.tube([m([0.088, 0.070, 0.052]), m([0.135, 0.082, 0.070]), m([0.165, 0.080, 0.105])], 0.0155, { sides: 7, color: red, joint: A, id });
    g.group(() => { g.sphere(1, { seg: 9 }).scale(0.036, 0.042, 0.050).at(m([0.170, 0.088, 0.128])); g.cone(0.020, 0.062, { sides: 6 }).rotX(1.15).rotY(s * -0.45).at(m([0.176, 0.076, 0.158])); }, { color: pale, joint: C, oneId: true }); g.cone(0.018, 0.064, { sides: 6, color: pale, joint: T }).rotX(0.80).rotY(s * -0.45).at(m([0.168, 0.106, 0.150]));
    for (const [k, z, q] of [[0, 0.028, 0.02], [0, -0.006, 0.0], [1, -0.038, -0.02], [1, -0.062, -0.045]] as const) { const J = s > 0 ? (k ? j.l2 : j.l1) : k ? j.r2 : j.r1; g.tube([m([0.098, 0.062, z]), m([0.160, 0.088, z + q]), m([0.198, 0.006, z + q * 1.8])], (t) => 0.0105 - 0.007 * t, { sides: 5, color: red, joint: J, id: g.newId(), line: 'thin' }); }
  }
  g.tube([[-0.016, 0.066, 0.092], [0, 0.061, 0.095], [0.016, 0.066, 0.092]], 0.0028, { sides: 4, ...ink(), joint: j.body });
  return g;
}
export class Crab extends Performer<CJ, CrabAct> {
  private side = 0; private snipAt = 2.0000000000000004;
  constructor(o: { word?: number; scale?: number } = {}) { super('crab', CRAB, crab(o.word).bake(), 'stand'); this.scale = o.scale ?? 1; this.speed = 0.7; this.stride = 0.07; this.eyeLevel = 0.15; this.spring(26, 0.6, 'tipL', 'tipR'); this.spring(18, 0.7, 'eyes', 'clawL', 'clawR'); }
  private open(l: number, r = l): void { this.g.tipL.rx = -0.75 * l; this.g.tipR.rx = -0.75 * r; }
  protected readonly clips: Clips<Crab, CrabAct> = {
    stand: { d: 0, f: (p, t) => { p.g.body.y = wave(t, 0.6) * 0.0015; p.g.eyes.rx = wave(t, 0.23) * 0.1; p.open(0.12); }, walk: true },
    snip: { d: 1.4, f: (p, t) => { const o = Math.max(0, wave(t, 2.6)) * hold(t, 0.1, 0.2, 1.1, 1.3), k = hold(t, 0.05, 0.2, 1.1, 1.3); p.g.armL.rx = -0.5 * k; p.g.armR.rx = -0.5 * k; p.open(o, 1 - o); }, k: 1.8 },
    // no further
    threat: { d: 0, f: (p, t) => { const b = wave(t, 1.7); p.g.body.rx = -0.30; p.g.body.y = 0.012; p.g.armL.rx = p.g.armR.rx = -1.15; p.g.armL.rz = 0.35 + 0.05 * b; p.g.armR.rz = -0.35 + 0.05 * b; p.open(0.9 + 0.2 * b); }, walk: true, k: 1.6 },
    hide: { d: 0, f: (p, t) => { p.g.body.y = -0.038; p.g.eyes.sy = 0.35 + 0.3 * hold(t % 4, 2, 2.2, 3, 3.2); p.g.l1.rz = p.g.l2.rz = 0.45; p.g.r1.rz = p.g.r2.rz = -0.45; p.g.armL.ry = -0.5; p.g.armR.ry = 0.5; p.open(0); } },
    dance: { d: 0, f: (p, t) => { const b = wave(t, 1.6); p.g.body.rz = 0.14 * b; p.g.body.y = Math.abs(b) * 0.016; p.g.armL.rx = -0.9 - 0.4 * b; p.g.armR.rx = -0.9 + 0.4 * b; p.open(0.5 + 0.5 * b, 0.5 - 0.5 * b); p.g.eyes.rz = -0.2 * b; }, walk: true, k: 1.4 },
    wave: { d: 1.6, f: (p, t) => { const k = hold(t, 0.05, 0.25, 1.2, 1.5); p.g.armL.rx = -1.2 * k; p.g.armL.rz = (0.4 + 0.25 * wave(t, 2.4)) * k; p.open(0.8 * k, 0.1); p.g.body.rz = -0.08 * k; }, k: 1.5 },
    look: { d: 1.8, f: (p, t) => { p.g.eyes.ry = 0.7 * (hold(t, 0.1, 0.15, 0.6, 0.65) - hold(t, 0.8, 0.85, 1.4, 1.45)); p.g.eyes.y = 0.006; }, k: 1.6 },
  };
  protected legs(w: number): void { const g = this.g, s = (this.walked / this.stride) * Math.PI, a = Math.sin(s), c = Math.cos(s); g.l1.rz += a * 0.35 * w; g.l2.rz += -a * 0.35 * w; g.r1.rz += -a * 0.35 * w; g.r2.rz += a * 0.35 * w; g.l1.ry = c * 0.2 * w; g.r2.ry = c * 0.2 * w; g.body.y += Math.abs(c) * 0.006 * w; g.body.rz += a * 0.04 * w; }
  protected face(dt: number): void { this.side += ((this.gait > 0.05 ? 1 : 0) - this.side) * Math.min(1, dt * 9); this.g.body.ry += -Math.PI * 0.5 * this.side; this.snipAt -= dt; if (this.snipAt < 0 && !this.act) { this.snipAt = 2.5 + dice(++this.count) * 5; void this.play(this.count % 3 ? 'snip' : 'look'); } }
}

// ───────────────────────────────────────────────────────────── beetle
const BUG = new Rig([['body', null, [0, 0.040, 0]], ['head', 'body', [0, 0.044, 0.068]], ['wingL', 'body', [0.006, 0.066, 0.036]], ['wingR', 'body', [-0.006, 0.066, 0.036]], ['airL', 'body', [0.012, 0.060, 0.020]], ['airR', 'body', [-0.012, 0.060, 0.020]], ['l1', 'body', [0.030, 0.034, 0.030]], ['l2', 'body', [0.034, 0.034, -0.014]], ['r1', 'body', [-0.030, 0.034, 0.030]], ['r2', 'body', [-0.034, 0.034, -0.014]]]);
type BJ = (typeof BUG.names)[number];
export type BeetleAct = 'stand' | 'lift' | 'wings' | 'fly' | 'feel' | 'tip';
function beetle(w?: number): Geo {
  const g = new Geo(151).paint({ line: 'bold', kind: 'metal', word: w }), j = BUG.id, id = g.newId(), shell = P.barkDeep, dark = mix(P.barkDeep, INK.sumi, 0.5);
  g.sphere(1, { seg: 12, color: dark, joint: j.body, id }).scale(0.046, 0.030, 0.076).move(0, 0.040, -0.012); g.sphere(1, { seg: 10, color: dark, joint: j.body, id: id + 1 }).scale(0.038, 0.027, 0.026).move(0, 0.045, 0.052);
  for (const s of [1, -1]) { const W = s > 0 ? j.wingL : j.wingR, A = s > 0 ? j.airL : j.airR, m = (p: V3): V3 => [p[0] * s, p[1], p[2]]; g.sphere(1, { seg: 12, color: shell, joint: W, id: id + 2 }).scale(0.049, 0.034, 0.080).warp((p) => { if (p[0] * s < 0.0008) p[0] = 0.0008 * s; }).move(0, 0.043, -0.012); g.poly([m([0.010, 0.060, 0.020]), m([0.060, 0.060, -0.020]), m([0.072, 0.060, -0.085]), m([0.030, 0.060, -0.112])], { double: true, color: P.mist, kind: 'glass', joint: A, line: 'thin' }); g.sphere(0.0065, { seg: 6, ...ink(), color: INK.paper, joint: j.head }).at(m([0.0165, 0.050, 0.087])); g.sphere(0.0036, { seg: 5, ...ink(), joint: j.head }).at(m([0.0190, 0.0515, 0.0918])); for (const [J, z, q] of [[s > 0 ? j.l1 : j.r1, 0.034, 0.030], [s > 0 ? j.l2 : j.r2, -0.004, -0.004], [s > 0 ? j.l1 : j.r1, -0.040, -0.040]] as const) g.tube([m([0.030, 0.034, z]), m([0.064, 0.044, z + q]), m([0.078, 0.004, z + q * 1.7])], 0.0042, { sides: 4, color: dark, joint: J, line: 'thin' }); }
  g.sphere(1, { seg: 9, color: dark, joint: j.head, id: id + 3 }).scale(0.024, 0.018, 0.018).move(0, 0.044, 0.080); g.tube([[0, 0.052, 0.090], [0, 0.082, 0.118], [0, 0.112, 0.128]], (t) => 0.0078 - 0.002 * t, { sides: 6, color: dark, joint: j.head, id: id + 3 }); for (const s of [1, -1]) g.tube([[0, 0.110, 0.127], [s * 0.012, 0.126, 0.132], [s * 0.022, 0.130, 0.140]], 0.0045, { sides: 5, color: dark, joint: j.head, id: id + 3 });
  return g;
}
export class Beetle extends Performer<BJ, BeetleAct> {
  constructor(o: { word?: number; scale?: number } = {}) { super('beetle', BUG, beetle(o.word).bake(), 'stand'); this.scale = o.scale ?? 1.3; this.speed = 0.16; this.stride = 0.05; this.eyeLevel = 0.06; }
  private wings(k: number, t: number): void { const g = this.g, s = wave(t, 17) * 0.45 * k; g.wingL.ry = 0.65 * k; g.wingR.ry = -0.65 * k; g.wingL.rz = 0.75 * k; g.wingR.rz = -0.75 * k; g.airL.sx = g.airL.sz = g.airR.sx = g.airR.sz = Math.max(0.05, k * 1.25); g.airL.rz = 0.2 * k + s; g.airR.rz = -0.2 * k - s; }
  protected readonly clips: Clips<Beetle, BeetleAct> = {
    stand: { d: 0, f: (p, t) => { p.wings(0, 0); p.g.head.ry = wave(t, 0.17) * 0.12; }, walk: true },
    feel: { d: 1.6, f: (p, t) => { p.wings(0, 0); p.g.head.ry = 0.35 * wave(t, 1.3) * hold(t, 0.05, 0.15, 1.3, 1.5); p.g.head.rx = 0.12; } },
    // its horn under something ten times its size
    lift: { d: 2.4, f: (p, t) => { p.wings(0, 0); const a = hold(t, 0.1, 0.4, 0.6, 0.8), u = hold(t, 0.75, 1.1, 1.7, 2.2); p.g.head.rx = 0.30 * a - 0.55 * u; p.g.body.rx = 0.12 * a - 0.24 * u; p.g.body.x = wave(t, 14) * 0.0012 * u; }, k: 1.8 },
    wings: { d: 1.8, f: (p, t) => { p.wings(hold(t, 0.1, 0.3, 1.3, 1.6), t); } },
    fly: { d: 0, f: (p, t) => { p.wings(1, t); p.g.body.rx = -0.38; p.g.body.y = 0.10 + wave(t, 1.1) * 0.012; p.g.l1.rz = 0.5; p.g.r1.rz = -0.5; p.g.l2.rz = 0.6; p.g.r2.rz = -0.6; }, walk: true, k: 1.4 },
    // on its back. All six legs have an idea
    tip: { d: 3.0, f: (p, t) => { p.wings(0, 0); const k = hold(t, 0.05, 0.3, 2.2, 2.5), s = wave(t, 3.6); p.g.body.rz = Math.PI * k; p.g.body.y = 0.020 * k; p.g.l1.rz = 0.5 * s * k; p.g.r1.rz = 0.5 * s * k; p.g.l2.rz = -0.5 * s * k; p.g.r2.rz = -0.5 * s * k; }, k: 1.6 },
  };
  protected legs(w: number): void { const g = this.g, a = Math.sin((this.walked / this.stride) * TAU * 0.5); g.l1.ry += a * 0.4 * w; g.r2.ry += a * 0.4 * w; g.r1.ry += a * 0.4 * w; g.l2.ry += a * 0.4 * w; }
  protected face(): void { /* that is its face */ }
}
