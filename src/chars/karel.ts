/**
 * The lamplighter (III-3). Eight metres of stove iron, one arm long enough for a street lamp, one very short, one round window for an eye.
 * It lit everybody in town every evening, by name. Then it forgot the names. *It* until she has read the plate; after that, *he*: Karel.
 *
 *   const k = ctx.actor(new Karel({ word }), [2, 0, -3.5], 0.2);   k.settle('off');         // sits against its tower, snow on it, nobody in
 *   k.sound('口', 'ワン');  k.sound('手', 'グル');  k.sound('目', null);      // the three sockets on its chest: any four sounds, all at once, until taken out
 *   await k.sound('口', 'ワン', true);                               // a single one happens once
 *   k.heart = 1;  k.beat();                                          // the heart is in. Every call is one beat; k.rattle = 1 is ガタガタ
 *   k.beam                                                           // 0..1: how bright its eye is, for the light of the scene
 *   k.grip                                                           // Object3D in the long hand: the pole, a handle, a lamp
 */
import { Object3D, Vector3 } from 'three';
import { CH_ALWAYS, Geo, mix, type Brush, type V3 } from '../kit/geo';
import { INK, PIGMENT as P } from '../core/look-palette';
import { Rig } from '../core/puppet';
import { Performer, TAU, bump, dice, hold, ramp, wave, type Clips } from './perform';

const SH: V3 = [1.42, 4.95, 0.05], UP = 2.55, LO = 2.75; // the long arm hangs on its left
const RIG = new Rig([
  ['hips', null, [0, 2.55, 0]], ['chest', 'hips', [0, 3.0, 0]], ['head', 'chest', [0, 5.62, 0]], ['jaw', 'head', [0, 5.86, 0.80]], ['eye', 'head', [0, 6.92, 0.95]], ['lid', 'head', [0, 7.32, 1.00]], ['cap', 'head', [0, 7.62, -0.05]],
  ['armA', 'chest', SH], ['armB', 'armA', [SH[0], SH[1] - UP, SH[2]]], ['hand', 'armB', [SH[0], SH[1] - UP - LO, SH[2]]], ['f1', 'hand', [SH[0], -0.62, SH[2] + 0.26]], ['f2', 'hand', [SH[0] - 0.20, -0.66, SH[2] - 0.16]], ['f3', 'hand', [SH[0] + 0.20, -0.66, SH[2] - 0.16]],
  ['armS', 'chest', [-1.34, 4.90, 0.10]], ['handS', 'armS', [-1.34, 4.28, 0.10]],
  ['legL', 'hips', [0.58, 2.45, 0]], ['shinL', 'legL', [0.58, 1.36, 0]], ['footL', 'shinL', [0.58, 0.32, 0]], ['legR', 'hips', [-0.58, 2.45, 0]], ['shinR', 'legR', [-0.58, 1.36, 0]], ['footR', 'shinR', [-0.58, 0.32, 0]],
  ['heart', 'chest', [0, 4.66, 1.12]], ['pole', 'chest', [-0.55, 4.2, -1.30]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id;

/** Old marks on its body, in the standing model: a place 4 cm in front of the plate, how it is turned and leans back. Whoever draws them: src/scenes/a3s3.machine.ts */
const onChest = (x: number, y: number, r: number, tilt = 0): { at: V3; yaw: number; tilt: number } => { const a = Math.asin(x / (r * 1.06)); return { at: [Math.sin(a) * r * 1.06, y, Math.cos(a) * r * 0.92 + 0.01], yaw: a * 0.92, tilt }; };
export const MARKS = { 手: onChest(-0.52, 3.90, 1.27), 目: onChest(0, 3.90, 1.27), 口: onChest(0.52, 3.90, 1.27), 心: onChest(0.70, 4.66, 1.22, 0.10), 名: onChest(-0.72, 4.64, 1.22, 0.10) } as const;
/** Middle of the three sockets and of the hollow for the heart, in the standing model. */
export const SOCKETS = { 手: onChest(-0.52, 3.46, 1.30), 目: onChest(0, 3.46, 1.30), 口: onChest(0.52, 3.46, 1.30), 心: onChest(0, 4.66, 1.24, 0.10) } as const;
/** The stone on its forehead, and the word on its long arm. */
export const BROW: V3 = [0, 7.71, 0.945];
export const STENCIL = { x: SH[0] - 0.235, z: SH[2], y0: SH[1] - UP - 0.62, step: 0.46 } as const;
function model(w?: number): Geo {
  const g = new Geo(121).paint({ line: 'bold', kind: 'metal', word: w }), iron = P.roof, rust = mix(P.bengara, P.roof, 0.35), brass = P.goldLeaf, dark = mix(P.roof, INK.sumi, 0.55), ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS };
  const rivets = (y: number, r: number, n: number, joint: number, z = 1, s = 0.055) => { g.group(() => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; g.sphere(s, { seg: 5 }).move(Math.sin(a) * r, y, Math.cos(a) * r * z); } }, { color: brass, joint, oneId: true, line: 'thin' }); };
  // body: a boiler with three hoops
  const body = g.lathe([[0, 2.30], [0.62, 2.32], [0.98, 2.52], [1.16, 2.86], [1.24, 3.40], [1.26, 4.00], [1.22, 4.60], [1.10, 5.06], [0.86, 5.36], [0.52, 5.50], [0, 5.52]], { sides: 22, color: iron, joint: j.chest, crease: 50 }).scale(1.06, 1, 0.92);
  body.tint((x, y, z) => (Math.sin(x * 2.3 + y * 1.1) + Math.sin(z * 2.9 - y * 1.7 + 1) > 1.15 ? rust : undefined));
  for (const [y, r] of [[2.72, 1.12], [4.20, 1.29], [5.10, 1.09]] as const) { g.lathe([[r, y - 0.075], [r + 0.055, y - 0.06], [r + 0.055, y + 0.06], [r, y + 0.075]], { sides: 22, color: dark, joint: j.chest }).scale(1.06, 1, 0.92); rivets(y, (r + 0.05) * 1.02, 14, j.chest, 0.90); }
  // the board: three round sockets, and above them a hollow for something else
  for (const x of [-0.52, 0, 0.52]) { const a = Math.asin(x / 1.30), z = Math.cos(a) * 1.19; g.lathe([[0.17, 0], [0.225, 0], [0.225, 0.075], [0.17, 0.075]], { sides: 16, color: brass, joint: j.chest }).rotX(Math.PI / 2).rotY(a).move(Math.sin(a) * 1.31, 3.46, z - 0.03); g.cyl(0.18, 0.18, 0.03, { sides: 14, color: INK.sumi, joint: j.chest }).rotX(Math.PI / 2).rotY(a).move(Math.sin(a) * 1.305, 3.46, z - 0.02); }
  for (const k of ['手', '目', '口', '心', '名'] as const) { const m = MARKS[k], w = k === '名' ? 0.27 : k === '心' ? 0.19 : 0.215, h = k === '名' ? 0.20 : w; g.plate([[-w, -h], [w, -h], [w, h], [-w, h]], 0.045, { color: k === '名' ? brass : INK.slate, kind: k === '名' ? 'metal' : 'stone', bevel: 0.015, joint: j.chest, line: 'normal' }).rotX(-m.tilt).rotY(m.yaw).move(m.at[0], m.at[1], m.at[2]); }
  const heart = (r: number, n = 22): [number, number][] => Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU; return [r * 1.05 * Math.sin(t) ** 3, r * (0.8125 * Math.cos(t) - 0.3125 * Math.cos(2 * t) - 0.125 * Math.cos(3 * t) - 0.0625 * Math.cos(4 * t))]; });
  g.plate(heart(0.36), 0.05, { color: INK.sumi, joint: j.chest }).rotX(-0.10).move(0, 4.66, 1.105); g.plate(heart(0.30), 0.16, { color: INK.scarf, kind: 'paper', word: CH_ALWAYS, joint: j.heart, bevel: 0.04 }).rotX(-0.10).move(0, 4.66, 1.16);
  // head: a little stove
  g.lathe([[0, 5.52], [0.66, 5.54], [0.84, 5.66], [0.90, 6.00], [0.92, 6.70], [0.90, 7.32], [0.78, 7.54], [0.50, 7.66], [0, 7.70]], { sides: 18, color: iron, joint: j.head, crease: 45 }).scale(1.08, 1, 0.98).tint((x, y) => (Math.sin(x * 3.1 + y * 2.3) > 0.86 ? rust : undefined));
  g.lathe([[0.93, 7.24], [1.00, 7.26], [1.00, 7.36], [0.93, 7.40]], { sides: 18, color: dark, joint: j.head }).scale(1.08, 1, 0.98); rivets(7.31, 1.06, 10, j.head, 0.92);
  // its hat: a stove pipe with a tin lid
  g.group(() => { g.cyl(0.24, 0.24, 0.52, { sides: 12, color: dark }).move(0.22, 7.56, -0.10); g.cyl(0.29, 0.29, 0.07, { sides: 12, color: brass }).move(0.22, 7.80, -0.10); g.cone(0.42, 0.24, { sides: 12, color: rust }).move(0.22, 8.12, -0.10); for (const a of [0.5, 2.6, 4.7]) g.rod([0.22 + Math.sin(a) * 0.2, 8.04, -0.10 + Math.cos(a) * 0.2], [0.22 + Math.sin(a) * 0.24, 8.16, -0.10 + Math.cos(a) * 0.24], 0.022, { sides: 4, color: dark }); }, { joint: j.cap });
  // the plate on its forehead: empty until somebody is in there
  g.plate([[-0.27, -0.24], [0.27, -0.24], [0.29, 0.14], [0.17, 0.27], [-0.17, 0.27], [-0.29, 0.14]], 0.07, { color: INK.slate, kind: 'stone', joint: j.head, bevel: 0.025, line: 'normal' }).rotX(-0.10).move(0, 7.70, 0.90); for (const x of [-0.21, 0.21]) g.sphere(0.026, { seg: 5, color: brass, joint: j.head, line: 'thin' }).move(x, 7.51, 0.955);
  // the stove door is the mouth: hinge at the bottom, slits for teeth
  g.box(1.12, 0.62, 0.07, { color: INK.sumi, joint: j.head, line: 'thin' }).move(0, 5.80, 0.80);
  g.group(() => { g.box(1.06, 0.56, 0.10, { color: dark, bevel: 0.05 }).move(0, 5.84, 0.90); for (let i = 0; i < 5; i++) g.box(0.09, 0.34, 0.03, { color: P.ember, kind: 'emissive', line: 'thin' }).move(-0.36 + i * 0.18, 5.95, 0.955); g.sphere(0.07, { seg: 7, color: brass }).move(0.0, 6.345, 0.98); }, { joint: j.jaw });
  // the eye: a brass ring, glass, a black pupil, a lid that comes down like a shutter
  g.lathe([[0.36, 0], [0.47, 0], [0.47, 0.12], [0.43, 0.17], [0.38, 0.15]], { sides: 20, color: brass, joint: j.head }).rotX(Math.PI / 2).move(0, 6.92, 0.86); g.cyl(0.38, 0.38, 0.04, { sides: 20, color: P.lantern, kind: 'emissive', joint: j.head }).rotX(Math.PI / 2).move(0, 6.92, 0.905);
  g.group(() => { g.cyl(0.165, 0.165, 0.030, { sides: 16 }).rotX(Math.PI / 2).move(0, 6.92, 0.948); }, { ...ink, joint: j.eye, oneId: true }); g.cyl(0.050, 0.050, 0.02, { sides: 8, ...ink, color: INK.paper, joint: j.eye }).rotX(Math.PI / 2).move(0.055, 6.985, 0.979);
  { const n = 14, top: [number, number][] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; top.push([Math.cos(a) * 0.40, Math.sin(a) * 0.40]); } g.plate([...top, [-0.40, -0.40], [0.40, -0.40]], 0.03, { color: iron, joint: j.lid }).move(0, 6.92, 1.008); }
  // the long arm: two girders, an elbow like a wheel, three fingers
  const girder = (y0: number, y1: number, r0: number, r1: number, joint: number, c: string | readonly [number, number, number]) => { g.cyl(r1, r0, y0 - y1, { sides: 9, color: c, joint }).move(SH[0], y1, SH[2]); };
  g.sphere(0.42, { seg: 12, color: dark, joint: j.armA }).at(SH); girder(SH[1] - 0.2, SH[1] - UP, 0.20, 0.17, j.armA, iron); g.cyl(0.30, 0.30, 0.30, { sides: 14, color: brass, joint: j.armB }).rotZ(Math.PI / 2).move(SH[0] + 0.15, SH[1] - UP, SH[2]); girder(SH[1] - UP - 0.1, SH[1] - UP - LO + 0.12, 0.165, 0.20, j.armB, rust); g.box(0.03, STENCIL.step * 3 + 0.48, 0.43, { color: INK.slate, kind: 'matte', bevel: 0.01, line: 'thin', joint: j.armB }).move(SH[0] - 0.212, STENCIL.y0 - STENCIL.step * 3 - 0.24, SH[2]); g.lathe([[0.21, 0], [0.27, 0.02], [0.27, 0.16], [0.21, 0.18]], { sides: 12, color: brass, joint: j.armB }).move(SH[0], SH[1] - UP - LO + 0.10, SH[2]);
  g.sphere(0.30, { seg: 10, color: dark, joint: j.hand }).scale(1.1, 0.9, 1).move(SH[0], SH[1] - UP - LO - 0.10, SH[2]);
  for (const [f, x, z, s] of [[j.f1, 0, 0.26, 1], [j.f2, -0.20, -0.16, -1], [j.f3, 0.20, -0.16, -1]] as const) { g.group(() => { g.cyl(0.075, 0.095, 0.42, { sides: 7 }).move(SH[0] + x, -1.02, SH[2] + z); g.cyl(0.045, 0.075, 0.32, { sides: 7 }).rotX(s * 0.42).move(SH[0] + x, -1.32, SH[2] + z - s * 0.06); g.sphere(0.09, { seg: 7 }).move(SH[0] + x, -1.02, SH[2] + z); }, { color: iron, joint: f, oneId: true }); }
  // the short one
  g.sphere(0.30, { seg: 10, color: dark, joint: j.armS }).move(-1.34, 4.90, 0.10); g.cyl(0.14, 0.17, 0.52, { sides: 8, color: iron, joint: j.armS }).move(-1.34, 4.32, 0.10); g.cyl(0.13, 0.13, 0.42, { sides: 8, color: rust, joint: j.handS }).move(-1.34, 3.86, 0.10); g.group(() => { for (const x of [-0.10, 0.10]) g.cyl(0.035, 0.07, 0.24, { sides: 6 }).rotZ(x * 1.8).move(-1.34 + x, 3.64, 0.10); g.sphere(0.13, { seg: 8 }).move(-1.34, 3.88, 0.10); }, { color: dark, joint: j.handS, oneId: true });
  // legs like lamp posts, boots like coal scuttles
  for (const s of [1, -1]) { const L = s > 0 ? j.legL : j.legR, S = s > 0 ? j.shinL : j.shinR, F = s > 0 ? j.footL : j.footR, x = s * 0.58; g.cyl(0.19, 0.27, 1.12, { sides: 9, color: iron, joint: L }).move(x, 1.36, 0); g.sphere(0.27, { seg: 9, color: brass, joint: S }).move(x, 1.36, 0); g.cyl(0.24, 0.19, 1.04, { sides: 9, color: rust, joint: S }).move(x, 0.34, 0); g.group(() => { g.sphere(1, { seg: 12 }).scale(0.42, 0.42, 0.66).warp((p) => { if (p[1] < 0) p[1] = 0; }).move(x, 0.02, 0.20); g.box(0.88, 0.10, 1.30, { bevel: 0.04 }).move(x, 0, 0.20); }, { color: dark, joint: F, oneId: true }); }
  // the pole with the little flame
  g.rod([-0.95, 1.5, -1.32], [-0.10, 8.6, -1.32], 0.055, { sides: 6, color: P.wood, kind: 'wood', joint: j.pole }); g.group(() => { g.cyl(0.10, 0.07, 0.22, { sides: 8, color: brass }).move(-0.10, 8.52, -1.32); g.sphere(0.11, { seg: 8, color: P.ember, kind: 'emissive' }).scale(0.8, 1.5, 0.8).move(-0.09, 8.88, -1.32); }, { joint: j.pole });
  return g;
}
export type KarelAct = 'kick' | 'dig' | 'poke' | 'offer' | 'raise' | 'ride' | 'off' | 'sit' | 'stand' | 'getUp' | 'jerk' | 'snow' | 'pat' | 'lamp' | 'spell' | 'me' | 'you' | 'bend' | 'wag' | 'wave' | 'nod' | 'happy';
export type Socket = '口' | '手' | '目';
export type Sound = 'ワン' | 'ゴロ' | 'グル' | 'キラ';
const v = new Vector3();

export class Karel extends Performer<J, KarelAct> {
  /** 0 nobody in · 1 the heart is in its place */ heart = 0;
  /** ガタガタ: how much the door rattles, 0..1 */ rattle = 0;
  /** How bright the eye is, 0..1. */ beam = 0.12;
  /** The pole is on its back. */ pole = true;
  /** キラ in the eye: how far it turns its head to shine somewhere, radians, + = towards its long arm. */ aim = 0;
  /** グル in the hand: the middle of the circle it turns, in the standing model; null = in the air. */ crank: V3 | null = null;
  /** Its eye is dark: it hears, it feels, it does not see. 0..1 */ blind = 0; /** The lid, when the scene wants to say something with it: -1 = as it likes, 0 open .. 1 shut. */ squint = -1; /** Where its eye rolls while it dozes: right and up, -1..1. null = as ever. */ glance: readonly [number, number] | null = null;
  /** How far it leans over to its long arm to reach something, 0..1. */ lean = 0;
  /** In the long hand. */ readonly grip = new Object3D();
  private readonly on: Record<Socket, { s: Sound | null; t: number; once: ((ok: boolean) => void) | null }> = { '口': { s: null, t: 0, once: null }, '手': { s: null, t: 0, once: null }, '目': { s: null, t: 0, once: null } };
  private beatT = 9.5; private blinkAt = 3.0000000000000004; private hopAt = -1.5; private hopH = -0;
  constructor(o: { word?: number; scale?: number } = {}) {
    super('karel', RIG, model(o.word).bake(), 'off'); this.scale = o.scale ?? 1; this.eyeLevel = 6.9; this.speed = 2.6; this.stride = 2.3; this.root.add(this.grip);
    this.spring(7, 0.8, 'hips', 'chest', 'armA', 'armB'); this.spring(9, 0.7, 'head', 'hand', 'legL', 'legR', 'shinL', 'shinR'); this.spring(26, 0.35, 'jaw', 'cap'); this.spring(20, 0.9, 'eye', 'lid'); this.spring(16, 0.6, 'f1', 'f2', 'f3', 'armS', 'handS'); this.spring(30, 0.5, 'heart');
  }
  /** Puts a sound into a socket. null takes it out. `once` = it happens one time and comes back out. */
  sound(where: Socket, what: Sound | null, once = false): Promise<boolean> { const c = this.on[where]; c.once?.(false); c.once = null; c.s = what; c.t = 0; if (!once || !what) return Promise.resolve(true); return new Promise((r) => { c.once = r; }); }
  hears(where: Socket): Sound | null { return this.on[where].s; }
  /** One beat of the heart. */
  beat(): void { this.beatT = 0; }
  /** The long hand goes to a point of the standing model. */
  private to(x: number, y: number, z: number, k = 1): void { const g = this.g, dx = x - SH[0], dy = y - SH[1], dz = z - SH[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01, r = Math.max(0.5, Math.min((UP + LO) * 0.995, d)), e = Math.acos(Math.max(-1, Math.min(1, (r * r - UP * UP - LO * LO) / (2 * UP * LO)))), up = Math.acos(Math.max(-1, Math.min(1, -dy / d))) - Math.atan2(LO * Math.sin(e), UP + LO * Math.cos(e)); g.armA.rx += (-up - g.armA.rx) * k; g.armA.ry += (Math.atan2(dx, dz) - g.armA.ry) * k; g.armA.rz *= 1 - k; g.armB.rx += (-e - g.armB.rx) * k; }
  /** The long hand to a point over the ground, whatever the back is doing: x right, y up from the snow, z in front. */
  private toGround(x: number, y: number, z: number, k = 1): void { const g = this.g; let Y = y - g.hips.y - 2.55, Z = z, c = Math.cos(-g.hips.rx), s = Math.sin(-g.hips.rx), t = Y * c - Z * s; Z = Y * s + Z * c; Y = t + 2.55 - 3.0; c = Math.cos(-g.chest.rx); s = Math.sin(-g.chest.rx); t = Y * c - Z * s; Z = Y * s + Z * c; this.to(x, t + 3.0, Z, k); }
  private claw(open: number): void { const g = this.g; g.f1.rx = -0.75 * open; g.f2.rx = g.f3.rx = 0.75 * open; g.f2.rz = 0.25 * open; g.f3.rz = -0.25 * open; }
  private shut(k: number): void { this.g.lid.sy = Math.max(0.02, k); }
  private seat(k: number): void { const g = this.g; g.hips.y = -1.80 * k; g.legL.rx = g.legR.rx = -1.42 * k; g.legL.ry = 0.16 * k; g.legR.ry = -0.16 * k; g.shinL.rx = 0.06 * k; g.shinR.rx = 0.12 * k; g.footL.rx = 0.05 * k; }

  protected readonly clips: Clips<Karel, KarelAct> = {
    // a machine somebody left out in the snow
    off: { d: 0, f: (p) => { p.seat(1); const g = p.g; g.chest.rx = 0.10; g.head.rx = 0.30; g.head.rz = 0.10; p.to(3.6, 2.35, 2.35); g.hand.rx = -0.6; p.claw(0.2); g.armS.rx = -0.25; g.handS.rx = -0.3; p.shut(0.80); g.jaw.rx = 0.10; }, eyes: false },
    // somebody has knocked under the knee: the leg flies up. Nobody is in, and it still works
    kick: { d: 1.25, f: (p, t) => { p.clips[p.base === 'off' ? 'off' : 'sit'].f(p, 0, 1); const g = p.g, k = hold(t, 0.06, 0.16, 0.24, 0.75), b = bump(t, 0.75, 1.0); g.legR.rx -= 0.30 * k; g.shinR.rx = 0.12 - 0.95 * k + 0.10 * b; g.footR.rx = 0.25 * k; g.chest.rz += 0.03 * k; g.head.rz += 0.05 * k; g.cap.rx = 0.10 * b; }, k: 2.4, eyes: false },
    // holds the pole out in front of it, low. It cannot see what is there
    poke: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.22); g.chest.rx = 0.16; g.hips.rx = 0.05; p.to(1.5 + 0.12 * b, 3.3 + 0.10 * wave(t, 0.31), 3.5); g.hand.rx = -0.4; p.claw(-0.1); g.armS.rx = -0.5; g.handS.rx = -0.7; g.head.rz = 0.09 * b; g.head.rx = 0.14; }, k: 0.8, walk: true },
    // the long hand lies on the ground like a step, palm up; then it comes up to the chest; then somebody sits on the other shoulder
    offer: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.2) * 0.01; g.hips.y = -0.70; g.legL.rx = g.legR.rx = -1.12; g.legL.ry = 0.30; g.legR.ry = -0.30; g.shinL.rx = g.shinR.rx = 1.42; g.footL.rx = g.footR.rx = -0.30; g.hips.z = 0.35; g.hips.rx = 0.12; g.chest.rx = 0.16 + b; g.head.rx = 0.14; g.head.rz = 0.10; p.toGround(2.35, 0.42, 3.1); g.hand.rx = -1.35; p.claw(0.9); g.armS.rx = -0.5; g.handS.rx = -0.6; p.shut(0.14); }, k: 0.8 },
    raise: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.2) * 0.02; g.chest.rx = 0.06; g.head.rx = 0.34; g.head.ry = 0.12; p.to(0.7, 4.0 + b, 2.7); g.hand.rx = -1.35; p.claw(0.9); g.armS.rx = -0.3; p.shut(0.12); }, k: 0.55 },
    ride: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.14); g.chest.y = b * 0.02; g.head.rz = -0.07; g.head.rx = 0.08; p.to(2.2, 2.6, 1.6); g.hand.rx = -0.4; p.claw(-0.1); g.armS.rx = -1.0; g.armS.rz = -0.3; g.handS.rx = -1.1; p.shut(0.15); }, k: 0.8, walk: true },
    // rakes something towards itself with the long hand
    dig: { d: 2.4, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.6, 1.9, 2.3), s = 0.5 - 0.5 * Math.cos(t * 5.2); p.to(4.6 - 1.1 * s, 2.0 + 0.5 * bump(t % 1.2, 0, 0.5), 2.8, k); g.hand.rx = -0.8 * k; p.claw(0.7); g.chest.rz = -0.12 * k; }, k: 1.2, walk: true },
    sit: { d: 0, f: (p, t) => { p.seat(1); const g = p.g, b = wave(t, 0.16); g.chest.rx = 0.03; g.chest.y = b * 0.02; g.head.rx = 0.06 + b * 0.012; p.to(3.3, 2.35, 2.45); g.hand.rx = -0.6; p.claw(0.3); g.armS.rx = -0.35; g.handS.rx = -0.5; p.shut(0.25); } },
    stand: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.14); g.chest.y = b * 0.02; g.head.rx = 0.12; p.to(2.35, 1.35, 1.0); g.hand.rx = 0.1; p.claw(0.3); g.armS.rx = -0.2; g.handS.rx = -0.45; p.shut(0.2); } },
    // very slowly, and the snow comes off
    getUp: { d: 5.0, begin: (p) => { p.settle('stand'); }, f: (p, t) => { const g = p.g, k = 1 - ramp(t, 1.2, 3.8), f = hold(t, 0.4, 1.2, 2.6, 3.8), s = wave(t, 11) * 0.03 * hold(t, 1.0, 1.3, 3.2, 3.6); p.seat(k); g.hips.rx = 0.40 * f; g.chest.rx = 0.20 * f; g.head.rx = -0.25 * f; p.to(3.0 - 0.6 * (1 - k), 2.3 * k + 1.35 * (1 - k), 2.4 * k + 1.0 * (1 - k)); g.hips.x = s; g.chest.rz = s; g.cap.rx = s * 3; p.claw(0.6 * f); p.shut(0.25); g.jaw.rx = 0.12 * f; }, k: 0.9, eyes: false },
    // once. As if somebody had knocked from inside
    jerk: { d: 1.3, begin: (p) => { p.beat(); }, f: (p, t) => { p.clips[p.base === 'off' ? 'off' : 'sit'].f(p, 0, 1); const g = p.g, k = hold(t, 0, 0.05, 0.12, 0.6); g.chest.rx -= 0.22 * k; g.head.rx -= 0.42 * k; g.hips.y += 0.10 * k; g.armS.rx -= 0.5 * k; g.f1.rx -= 0.6 * k; g.f2.rx += 0.6 * k; g.jaw.rx = 0.5 * k; p.shut(0.80 - 0.7 * hold(t, 0.05, 0.1, 0.16, 0.2) - 0.6 * hold(t, 0.3, 0.33, 0.4, 0.45)); p.beam = Math.max(0.05, 0.9 * hold(t, 0.05, 0.1, 0.16, 0.2) + 0.6 * hold(t, 0.3, 0.33, 0.4, 0.5)); }, k: 3, eyes: false },
    // like a wet dog, only that it is eight metres
    snow: { d: 2.2, f: (p, t) => { const g = p.g, s = (d: number) => wave(t - d, 4.4) * hold(t, 0.1 + d, 0.25 + d, 1.4 + d, 1.8 + d); g.head.rz += s(0) * 0.28; g.chest.rz += s(0.10) * 0.13; g.hips.rz += s(0.18) * 0.07; g.armA.rz += s(0.22) * 0.25; g.armS.rz += s(0.16) * 0.6; g.cap.rz = -s(0.05) * 0.8; g.jaw.rx = 0.2 + s(0.02) * 0.25; p.shut(0.9); }, k: 2.2, eyes: false, walk: true },
    // bends down, feels the air, finds a head, pats it. Three times, each softer than the last
    pat: { d: 5.6, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 1.0, 4.6, 5.4), f = hold(t, 0.8, 1.1, 1.8, 2.25), a = bump(t, 2.4, 2.75) + 0.7 * bump(t, 2.95, 3.3) + 0.5 * bump(t, 3.5, 3.9); g.hips.rx = 0.34 * k; g.chest.rx = 0.28 * k; g.head.rx = 0.10 * k; g.legL.rx = g.legR.rx = -0.34 * k; g.shinL.rx = g.shinR.rx = 0.34 * k; p.toGround(0.70 * wave(t, 0.9) * f, 1.18 + 0.36 * a + 0.55 * f, 4.25, k); g.hand.rx = (0.24 - 0.34 * a - 0.30 * f) * k; p.claw(0.12 * k); p.shut(0.4); g.jaw.rx = 0.05; }, k: 1, eyes: false },
    // arm up to a street lamp: the light is there at 1.6 s
    lamp: { d: 3.2, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 1.1, 2.3, 3.0), n = bump(t, 1.4, 1.8); p.to(2.4, 8.4 + 0.3 * n, 2.6, k); g.hand.rx = -0.2 * k; p.claw(0.1); g.head.rx -= 0.38 * k; g.head.ry += 0.30 * k; g.chest.rz = -0.08 * k; g.legR.rx = -0.12 * k; p.shut(0.15); g.jaw.rx = 0.14 * n; }, k: 1, walk: true, eyes: false },
    // カ … レ … ル …
    spell: { d: 3.0, f: (p, t) => { const g = p.g, o = hold(t, 0.2, 0.3, 0.6, 0.75) + hold(t, 1.1, 1.2, 1.5, 1.65) + hold(t, 2.0, 2.1, 2.5, 2.7); g.jaw.rx = 0.62 * o; g.head.rx = 0.10 - 0.16 * o; p.shut(0.35 - 0.3 * hold(t, 2.0, 2.2, 2.8, 3.0)); }, k: 1.6, walk: true },
    me: { d: 2.6, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.6, 2.0, 2.5), n = bump(t, 0.8, 1.1) + bump(t, 1.2, 1.5); g.armS.rx = -1.25 * k; g.armS.ry = 0.75 * k; g.handS.rx = (-1.0 - 0.2 * n) * k; p.to(0.75, 4.2, 1.9 - 0.15 * n, k * 0.9); p.claw(-0.1); g.hand.rx = -0.5 * k; g.head.rx += 0.16 * k; g.jaw.rx = 0.25 * n; }, k: 1.2, eyes: false },
    you: { d: 2.6, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.7, 2.0, 2.5), n = bump(t, 0.9, 1.2); p.to(0.9, 3.0, 4.8 + 0.2 * n, k); g.hand.rx = -0.25 * k; g.f1.rx = 0.5 * k; g.f2.rx = -0.05; g.f3.rx = -0.6 * k; g.chest.rx = 0.12 * k; g.head.rx += 0.14 * k; g.head.rz = 0.14 * k; g.jaw.rx = 0.3 * n; }, k: 1.2, eyes: false },
    bend: { d: 0, f: (p, t) => { const g = p.g, b = wave(t, 0.16); g.hips.rx = 0.48; g.chest.rx = 0.40 + b * 0.01; g.head.rx = 0.02; g.head.rz = 0.10 + b * 0.02; g.legL.rx = g.legR.rx = -0.48; g.shinL.rx = g.shinR.rx = 0.40; g.hips.y = -0.35; p.to(2.6, 0.9, 2.6); p.claw(0.4); g.armS.rx = -0.6; p.shut(0.1); }, k: 0.8 },
    // finger up: now listen
    wag: { d: 2.6, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.5, 2.0, 2.5), s = wave(t, 1.7) * hold(t, 0.5, 0.6, 1.9, 2.0); p.to(1.3, 5.6, 3.0, k); g.hand.rx = (-2.5) * k; g.hand.rz = 0.28 * s; g.f1.rx = 0.5 * k; g.f3.rx = -0.6 * k; g.head.rz = 0.10 * s; g.jaw.rx = 0.12 * Math.abs(s); }, k: 1.4 },
    wave: { d: 2.8, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.8, 2.2, 2.7), s = wave(t, 1.3); p.to(2.6 + 0.7 * s, 9.2, 1.2, k); p.claw(0.5 + 0.2 * s); g.head.rz = -0.08 * s * k; }, k: 1.1, walk: true },
    nod: { d: 1.4, f: (p, t) => { p.g.head.rx += 0.26 * (bump(t, 0.05, 0.55) + 0.7 * bump(t, 0.6, 1.1)); }, walk: true },
    // it has a name
    happy: { d: 2.6, begin: (p) => { p.hopAt = 0.5; p.hopH = 0.7; }, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.4, 2.0, 2.5), s = wave(t, 2.0); p.to(2.4, 8.8, 1.0, k); g.armS.rx = -2.6 * k; g.armS.rz = 0.25 * s * k; g.head.rz = 0.10 * s * k; g.hips.sy = 1 + 0.03 * bump(t, 0.45, 0.8); g.cap.y = 0.22 * hold(t, 0.5, 0.6, 0.8, 1.0); g.jaw.rx = 0.5 * k; p.shut(0.02); p.claw(0.8 * k); p.beam = 0.4 + 0.6 * k; }, k: 1.4, eyes: false },
  };
  /** The three sockets, over whatever else it does. */
  private layers(dt: number): void {
    const g = this.g, m = this.on['口'], h = this.on['手'], e = this.on['目']; let light = this.act ? this.beam : 0.12 + 0.25 * this.heart;
    for (const c of [m, h, e]) if (c.s) { c.t += dt; if (c.once && c.t >= 1.4) { const f = c.once; c.once = null; c.s = null; f(true); } }
    { const t = m.t; if (m.s === 'ワン') { const o = bump(t % 0.95, 0.05, 0.25) + bump(t % 0.95, 0.38, 0.60); g.jaw.rx = 0.80 * o; g.head.rx -= 0.16 * o; g.head.z += 0.22 * o; g.chest.y += 0.05 * o; g.cap.y += 0.10 * o; } else if (m.s === 'ゴロ') { g.jaw.rx = 0.42 + 0.10 * wave(t, 7.3); g.head.rz += 0.05 * wave(t, 5.1); g.chest.x += 0.03 * wave(t, 9.1); g.head.rx += 0.06; } else if (m.s === 'グル') { const a = t * 5.2; g.jaw.rx = 0.26 + 0.20 * Math.sin(a); g.jaw.x = 0.14 * Math.cos(a); g.jaw.rz = 0.10 * Math.cos(a); g.head.ry += 0.05 * Math.cos(a); } else if (m.s === 'キラ') { const k = hold(t % 2.4, 0.1, 0.3, 1.9, 2.1); g.jaw.rx = 0.20 * k; g.jaw.sx = 1 + 0.12 * k; g.head.rz += 0.16 * k; g.head.ry += 0.25 * wave(t, 0.42) * k; } }
    { const t = h.t; if (h.s === 'ワン') { this.to(2.3, 6.6 + 0.12 * wave(t, 1.05), 2.8); const o = Math.max(bump(t % 0.95, 0.05, 0.25), bump(t % 0.95, 0.38, 0.6)); g.hand.rx = -1.45 - 0.12 * o; g.f1.rx = 0.25 - 0.70 * o; g.f2.rx = -0.30; g.f3.rx = -0.15; } else if (h.s === 'ゴロ') { const a = t * 2.1, seated = g.hips.y < -1 ? 1.8 : 0, L = this.lean; g.chest.rz -= 0.16 * L; g.hips.rz -= 0.06 * L; this.to(3.4 + 1.0 * L + 0.5 * Math.cos(a), 0.75 + seated + 0.22 * Math.sin(a), 2.7 + 0.6 * L + 0.75 * Math.sin(a)); g.hand.rx = -0.9; this.claw(0.9); } else if (h.s === 'グル') { const a = t * 3.6, c = this.crank; if (c) { g.chest.rz -= 0.17 + 0.02 * Math.cos(a); g.hips.rz -= 0.06; g.chest.ry += 0.12; this.to(c[0] + 0.30 * Math.cos(a), c[1] + 0.30 * Math.sin(a), c[2]); g.hand.rx = -0.3; this.claw(-0.15); } else { this.to(3.0 + 0.72 * Math.cos(a), 4.6 + 0.72 * Math.sin(a), 2.2); g.hand.rx = -0.8; this.claw(-0.1); g.chest.rz += 0.02 * Math.cos(a); } } else if (h.s === 'キラ') { this.to(2.7, 7.4, 1.7); g.hand.rx = -2.2; g.hand.ry = wave(t, 4.6) * 0.55; this.claw(0.95 + 0.15 * wave(t, 4.6)); } }
    { const t = e.t; if (e.s === 'ワン') { const b = hold(t % 3.2, 2.6, 2.7, 2.78, 2.9); g.eye.sx = g.eye.sy = 1.42; g.eye.y = 0.05; this.shut(0.16 + 0.8 * b); g.head.rx += 0.14; g.head.rz += 0.20; light = Math.max(light, 0.35); } else if (e.s === 'ゴロ') { const a = t * 4.4 + Math.sin(t * 2.3) * 1.6; g.eye.x = Math.cos(a) * 0.19; g.eye.y = -Math.abs(Math.sin(a * 0.5)) * 0.10 + Math.sin(a) * 0.10; g.head.rz += Math.cos(a) * 0.05; this.shut(0.05); } else if (e.s === 'グル') { const c = t % 6, a = t * 11, d = hold(c, 1.2, 2.6, 4.4, 5.2), f = ramp(c, 3.0, 3.6) * (1 - ramp(c, 4.6, 5.6)); g.eye.x = Math.cos(a) * 0.18; g.eye.y = Math.sin(a) * 0.18; g.head.rz += 0.16 * d * wave(t, 0.8); g.head.rx += 0.10 * d * wave(t, 0.8, 0.25); g.chest.rz += -0.20 * f; g.hips.rz += -0.16 * f; this.shut(0.05); } else if (e.s === 'キラ') { light = 0.92 + 0.08 * wave(t, 6); this.shut(0); g.eye.sx = g.eye.sy = 0.55; const k = ramp(t, 0.15, 0.9), a = this.aim * k; g.head.rx += 0.02 - 0.11 * k * Math.min(1, Math.abs(this.aim)); g.head.ry += a * 0.78; g.chest.ry += a * 0.22; g.head.rz *= 1 - k; } }
    this.beam += (light - this.beam) * Math.min(1, dt * 14);
  }
  protected legs(w: number): void {
    // every step is an event
    const g = this.g, s = (this.walked / this.stride) * Math.PI, sn = Math.sin(s), cs = Math.cos(s), up = Math.max(0, cs), dn = Math.max(0, -cs); if (this.base === 'off' || this.base === 'sit' || this.base === 'bend' || this.base === 'offer') { if (this.walking && w > 0.03) this.settle('stand'); } // (only while it walks: the last bit of a step must not make it stand up again)
    g.legL.rx += (sn * 0.42 - 0.35 * dn) * w; g.legR.rx += (-sn * 0.42 - 0.35 * up) * w; g.shinL.rx += 0.75 * dn * w; g.shinR.rx += 0.75 * up * w; g.footL.rx += (-sn * 0.2 - 0.3 * dn) * w; g.footR.rx += (sn * 0.2 - 0.3 * up) * w;
    g.hips.y += (Math.abs(cs) * 0.14 - 0.10) * w; g.hips.rz += -sn * 0.05 * w; g.chest.rz += sn * 0.06 * w; g.chest.ry += -sn * 0.12 * w; g.head.rz += -sn * 0.05 * w; g.cap.rx += Math.sin(s * 2) * 0.10 * w; g.jaw.rx += Math.abs(Math.sin(s * 2)) * 0.05 * w;
  }
  protected face(dt: number): void {
    const g = this.g; this.layers(dt); this.beatT += dt;
    if (this.blind > 0 && !this.on['目'].s) { g.eye.sx = g.eye.sy = Math.max(0.001, 1 - this.blind); this.beam *= 1 - 0.9 * this.blind; this.shut(0.90 - 0.05 * Math.abs(wave(this.t, 0.23))); }
    else if (this.eyesOn && !this.on['目'].s) { g.head.ry += this.lookYaw * 0.65; g.chest.ry += this.lookYaw * 0.20; g.head.rx += this.lookPitch * 0.7; g.eye.x += this.lookYaw * 0.16; g.eye.y += -this.lookPitch * 0.16; this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 2.5 + dice(++this.count) * 4; if (this.blinkAt < 0.14) this.shut(0.98); }
    if (this.glance) { g.eye.x += this.glance[0] * 0.13; g.eye.y += this.glance[1] * 0.10; }
    if (this.squint >= 0) this.shut(this.squint);
    if (this.rattle > 0) { const t = this.t, r = this.rattle * (0.5 + 0.5 * Math.max(0, wave(t, 0.9))); g.jaw.rx += (0.05 + 0.05 * wave(t, 12.7)) * r; g.jaw.x += 0.015 * wave(t, 10.3) * r; g.cap.y += 0.03 * Math.abs(wave(t, 8.9)) * r; g.chest.x += 0.008 * wave(t, 13.9) * r; }
    const b = this.beatT < 0.5 ? Math.exp(-this.beatT * 9) : 0, q = Math.max(0.0001, this.heart); g.heart.sx = g.heart.sy = g.heart.sz = q * (1 + 0.32 * b); g.chest.sx += 0.012 * b; g.chest.sz += 0.02 * b;
    g.pole.sx = g.pole.sy = g.pole.sz = this.pole ? 1 : 0.0001; if (this.hopAt >= 0) { this.hopAt -= dt; if (this.hopAt < 0) this.hop(this.hopH); }
  }
  protected override after(): void {
    v.set(this.pos.x, this.pos.y + this.air, this.pos.z); this.body.place(v, this.yaw, this.scale); this.body.point('hand', [SH[0], -0.98, SH[2] + 0.05], v);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = v.x - this.pos.x, z = v.z - this.pos.z; this.grip.position.set((x * c - z * s) / this.scale, (v.y - this.pos.y - this.air) / this.scale, (x * s + z * c) / this.scale); this.grip.rotation.set(this.body.j.armA.rx + this.body.j.armB.rx + this.body.j.hand.rx, this.body.j.armA.ry, 0, 'YXZ');
  }
  /** Where its eye is, for the beam. */
  eyeAt(out: Vector3): Vector3 { return this.body.point('head', [0, 6.92, 0.95], out); }
}
