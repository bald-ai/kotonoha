/**
 * III-D: the small engine. Round, eager, very clean, two wheels too few. Its face is its headlamp: a lantern, like everybody's here, with two drops of ink
 * and a small mouth. The head sits on bellows and turns, because it spends most of its life looking behind itself.
 *
 *   e.look(point | null)      where its head turns       e.mood('hope')       proud · hope · sad · push · glad · wide
 *   e.roll(x)                 it moves along the track; wheels and rod follow
 *
 * Its word hangs on its side like on every car. The front is to the left (-x): there stands ト, behind it stands ン.
 */
import { Vector3, Vector4, type BufferGeometry } from 'three';
import { Actor } from '../core/actor';
import { damp } from '../core/ease';
import type { Light } from '../core/fx';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import type { Lamp, LampLetters } from '../game/lamps';
import { circle, curve, Geo, lerp, mix, TAU, type V2, type V3 } from '../kit/geo';
import { BIG, GOLD, LAMP } from './a3d.car';
import { HUE, IRON, IRON2, SIDE, WOOD_D } from './a3d.cars';
import { C, PITCH, ROW } from './a3d.plan';

export type Mood = 'proud' | 'hope' | 'sad' | 'push' | 'glad' | 'wide' | 'sleep';
const NECK: V3 = [-0.66, 1.16, 0], FACE = -1.10, R1 = 0.40, R2 = 0.24, X1 = 0.42, X2 = -0.72, L = 2.9, RED = '#cf5431', RED2 = mix('#b5452a', INK.sumi, 0.22) as unknown as string, BRASS = { color: Q.goldLeaf, kind: 'metal' as const };
const RIG = new Rig([
  ['root', null, [0, 0, 0]], ['w1', 'root', [X1, R1, 0]], ['w2', 'root', [X2, R2, 0]], ['w3', 'root', [1.12, R2, 0]], ['rod', 'root', [X1, R1, 0]], ['body', 'root', [0.2, 0.4, 0]], ['neck', 'body', NECK], ['head', 'neck', NECK],
  ['eyes', 'head', [FACE - 0.10, 1.24, 0]], ['smile', 'head', [FACE - 0.1, 1.06, 0]], ['frown', 'head', [FACE - 0.1, 1.06, 0]], ['oh', 'head', [FACE - 0.1, 1.06, 0]], ['stack', 'body', [-0.28, 1.58, 0]], ['whistle', 'body', [0.10, 1.66, 0]], ['tail', 'body', [1.42, 1.0, 0]],
]);
type J = (typeof RIG.names)[number];

let baked: BufferGeometry | null = null;
function model(): BufferGeometry {
  if (baked) return baked; const g = new Geo(77), j = RIG.id, W = C.engine; g.paint({ word: W, joint: j.root });
  const wheel = (r: number, x: number, n: number, spokes: number): void => { for (const s of [1, -1]) g.group(() => {
    g.lathe([[r - 0.08, -0.05], [r + 0.04, -0.05], [r + 0.04, -0.02], [r, 0], [r, 0.05], [r - 0.08, 0.05], [r - 0.08, -0.05]], { sides: 26, crease: 30, color: RED2 }).rotX(Math.PI / 2); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; g.beam([Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], [Math.cos(a) * (r - 0.06), Math.sin(a) * (r - 0.06), 0], 0.045, 0.035, { color: RED2, line: 'thin' }); } g.cyl(0.08, 0.07, 0.10, { ...BRASS, sides: 12 }).rotX(Math.PI / 2).move(0, 0, -0.02); if (spokes > 6) g.cyl(0.05, 0.05, 0.10, { color: IRON2, sides: 10 }).rotX(Math.PI / 2).move(r * 0.52, 0, 0.01);
  }, { joint: n, kind: 'metal' }).move(x, r, s * 0.66); g.rod([x, r, -0.7], [x, r, 0.7], 0.035, { joint: n, color: IRON, kind: 'metal' }); };
  wheel(R1, X1, j.w1, 10); wheel(R2, X2, j.w2, 6); wheel(R2, 1.12, j.w3, 6);
  g.group(() => { g.beam([0.52 * R1 + X1, R1, 0.80], [X2 + 0.24, R1 - 0.02, 0.80], 0.075, 0.04, { color: '#c9cdd6', kind: 'metal' }); g.cyl(0.075, 0.075, 0.05, { ...BRASS, sides: 12 }).rotX(Math.PI / 2).move(0.52 * R1 + X1, R1, 0.79); }, { joint: j.rod });
  g.paint({ joint: j.body });
  // frame, cylinders, the board for its name
  g.box(L - 0.2, 0.14, 1.3, { color: IRON, kind: 'metal', bevel: 0.03 }).move(0.1, 0.38, 0); g.cyl(0.15, 0.15, 0.36, { sides: 14, color: IRON2, kind: 'metal' }).rotX(Math.PI / 2).move(X2 - 0.02, 0.48, 0.52); g.cyl(0.15, 0.15, 0.36, { sides: 14, color: IRON2, kind: 'metal' }).rotX(Math.PI / 2).move(X2 - 0.02, 0.48, -0.88);
  g.box(L, 0.60, SIDE * 2 - 0.10, { color: RED, kind: 'metal', bevel: 0.04, line: 'bold' }).move(0.05, 0.43, 0); g.box(L - 0.12, 0.56, 0.05, { color: INK.slate, kind: 'matte', bevel: 0.012, line: 'thin' }).move(0.05, ROW - 0.28, SIDE - 0.02); for (const y of [ROW - 0.31, ROW + 0.29]) g.box(L - 0.02, 0.035, 0.06, { ...BRASS, line: 'thin' }).move(0.05, y, SIDE - 0.01);
  // boiler with three bands of brass, dome, whistle
  g.lathe([[0, -0.62], [0.50, -0.62], [0.52, -0.58], [0.52, 0.62], [0.50, 0.66], [0, 0.66]], { sides: 26, color: RED, kind: 'metal', crease: 34, line: 'bold' }).rotZ(-Math.PI / 2).move(0.02, 1.16, 0); for (const x of [-0.50, -0.06, 0.40]) g.tube(circle(0.528, 26).map((p) => [x, 1.16 + p[0], p[1]] as V3), 0.024, { closed: true, sides: 5, ...BRASS, line: 'thin' });
  g.lathe([[0.20, 0], [0.18, 0.12], [0.16, 0.20], [0.09, 0.28], [0, 0.30]], { sides: 16, ...BRASS, line: 'normal' }).move(0.30, 1.64, 0); g.group(() => { g.cyl(0.04, 0.04, 0.16, { sides: 8 }); g.lathe([[0.065, 0.16], [0.075, 0.18], [0.075, 0.34], [0.03, 0.39], [0, 0.39]], { sides: 12 }); }, { ...BRASS, joint: j.whistle }).move(0.0, 1.64, 0.05);
  // the stack: a flower pot upside down
  g.group(() => { g.lathe([[0.13, 0], [0.15, 0.04], [0.13, 0.10], [0.145, 0.34], [0.21, 0.50], [0.235, 0.56], [0.225, 0.60], [0.17, 0.58], [0.12, 0.40]], { sides: 18, color: IRON, kind: 'metal', crease: 36, line: 'bold' }); g.tube(circle(0.222, 18).map((p) => [p[0], 0.54, p[1]] as V3), 0.024, { closed: true, sides: 5, ...BRASS, line: 'thin' }); }, { joint: j.stack }).move(-0.28, 1.62, 0);
  // the cab: a warm window, a roof like a cap that is a little too large
  g.box(0.86, 0.62, 1.34, { color: RED, kind: 'metal', bevel: 0.03, line: 'bold' }).move(0.98, 1.0, 0); for (const x of [0.60, 1.36]) for (const z of [-0.62, 0.62]) g.box(0.10, 0.56, 0.10, { color: RED, kind: 'metal' }).move(x, 1.60, z); g.box(0.70, 0.50, 0.02, { color: '#ffc765', kind: 'emissive', line: 'thin' }).move(0.98, 1.62, -0.30);
  g.sheet(8, 10, (u, v) => { const x = lerp(1.60, 0.34, u), z = (v - 0.5) * 1.72; return [x, 2.14 + 0.14 * Math.cos((z / 0.86) * 1.3) + 0.02 * Math.cos((u - 0.5) * 3), z]; }, { color: IRON, kind: 'metal', double: true, line: 'bold' }); g.box(1.22, 0.035, 0.04, { ...BRASS, line: 'thin' }).move(0.97, 2.155, 0.84); g.box(0.60, 0.05, 0.06, { ...BRASS, line: 'thin' }).move(0.98, 1.60, 0.67);
  // 力, polished every evening: a plate of slate on the cab (the sign itself is written by the scene)
  g.box(0.44, 0.44, 0.04, { color: INK.slate, kind: 'stone', bevel: 0.012, line: 'normal' }).move(0.98, 1.08, 0.68);
  { const p = (u: number, w: number): V3 => [0.98 + (u - 0.5) * 0.36, 1.12 + w * 0.36, 0.705], q = { ...BRASS, line: 'thin' as const, sides: 5 }; g.tube(curve([p(0.12, 0.66), p(0.55, 0.69), p(0.84, 0.70), p(0.83, 0.40), p(0.74, 0.08), p(0.58, 0.16)], 16), 0.017, q); g.tube(curve([p(0.47, 0.96), p(0.45, 0.62), p(0.32, 0.30), p(0.10, 0.04)], 10), (t) => 0.018 - 0.008 * t, q); }
  // coal, the hook nobody has ever used, buffers
  g.ico(0.30, 2, { color: '#2a2832', kind: 'rock' }).noise(0.10, 3).scale(0.8, 0.5, 1.6).move(1.42, 1.02, 0); g.group(() => { g.tube(curve([[0, 0, 0], [0.14, 0.01, 0], [0.22, 0.08, 0], [0.17, 0.16, 0], [0.11, 0.12, 0]], 8), 0.03, { sides: 6 }); }, { ...BRASS, joint: j.tail }).move(1.50, 0.50, 0);
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) { const x = s < 0 ? -1.40 : 1.50; g.cyl(0.05, 0.05, 0.12, { color: IRON, kind: 'metal', sides: 8 }).rotZ(-s * Math.PI / 2).move(x, 0.56, z); g.cyl(0.125, 0.125, 0.035, { ...BRASS, sides: 14, bevel: 0.01 }).rotZ(-s * Math.PI / 2).move(x + s * 0.12, 0.56, z); }
  // bellows, and the head: a drum with a lantern in front
  g.lathe(Array.from({ length: 9 }, (_, i): V2 => [i % 2 ? 0.46 : 0.38, -0.10 + i * 0.028]), { sides: 22, color: WOOD_D, kind: 'cloth', crease: 20, joint: j.neck, line: 'thin' }).rotZ(Math.PI / 2).move(-0.60, 1.16, 0);
  g.group(() => {
    g.lathe([[0, 0], [0.50, 0], [0.56, 0.05], [0.57, 0.26], [0.60, 0.29], [0.60, 0.36], [0.55, 0.38], [0.50, 0.35]], { sides: 30, color: IRON, kind: 'metal', crease: 32, line: 'bold' }).rotZ(Math.PI / 2).move(-0.76, 1.16, 0); g.tube(circle(0.585, 30).map((p) => [-1.10, 1.16 + p[0], p[1]] as V3), 0.034, { closed: true, sides: 6, ...BRASS });
    g.lathe([[0.55, 0], [0.50, 0.04], [0.34, 0.09], [0.16, 0.115], [0, 0.12]], { sides: 28, color: '#ffe2a0', kind: 'emissive', crease: 80, line: 'thin' }).rotZ(Math.PI / 2).move(-1.09, 1.16, 0);
    // rivets, and a small cap of polished iron over the lamp
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.sphere(0.022, { seg: 5, ...BRASS, line: 'thin' }).move(-0.92, 1.16 + Math.cos(a) * 0.575, Math.sin(a) * 0.575); } g.sheet(12, 2, (u, v) => { const a = (u - 0.5) * 1.9, r = 0.61 + 0.01 * v; return [-1.05 - v * 0.16, 1.16 + Math.cos(a) * r, Math.sin(a) * r]; }, { color: IRON, kind: 'metal', double: true });
  }, { joint: j.head });
  const face = FACE - 0.10, at = (z: number, y: number): V3 => [face - 0.012 + (z * z + y * y) * 0.42, 1.16 + y, z];
  for (const s of [-1, 1]) { const p = at(s * 0.18, 0.08); g.sphere(1, { seg: 10, color: INK.sumi, kind: 'ink', word: 63, joint: j.eyes }).scale(0.016, 0.085, 0.052).move(p[0], p[1], p[2]); g.sphere(1, { seg: 7, color: '#fffaf0', kind: 'emissive', word: 63, joint: j.eyes, line: 'thin' }).scale(0.008, 0.020, 0.016).move(p[0] - 0.014, p[1] + 0.034, p[2] + 0.014); const c = at(s * 0.31, -0.06); g.sphere(1, { seg: 8, color: '#f0855a', kind: 'paper', joint: j.head, line: 'thin' }).scale(0.008, 0.032, 0.052).move(c[0], c[1], c[2]); }
  const mouth = (n: number, bend: number, w: number): void => { g.tube(curve([-1, -0.5, 0, 0.5, 1].map((q) => { const p = at(q * w, -0.12 + bend * (q * q - 0.5)); return [p[0] - 0.006, p[1], p[2]] as V3; }), 10), 0.013, { sides: 5, color: INK.sumi, kind: 'ink', word: 63, joint: n }); }; mouth(j.smile, 0.055, 0.105); mouth(j.frown, -0.05, 0.075); { const p = at(0, -0.12); g.sphere(1, { seg: 9, color: INK.sumi, kind: 'ink', word: 63, joint: j.oh }).scale(0.012, 0.045, 0.036).move(p[0] - 0.004, p[1], p[2]); }
  return (baked = g.bake());
}

const HEAD = 'uniform vec4 uGo;', SURF = /* glsl */ `W -= uGo.xyz; nz = texture(uNoise, W.xz * .070 + W.y * vec2(.043, .064)); nf = texture(uNoise, W.xy * .29 + W.z * vec2(.18, .235));`, FRAG = /* glsl */ `W += uGo.xyz; if (kind == 3) { lum *= uGo.w; C = mix(vec3(.50, .52, .60), C, min(uGo.w, 1.)); }`;
interface Pose { pitch: number; eye: number; mouth: 'smile' | 'frown' | 'oh'; flame: number; squash: number; stack: number; roll: number }
const POSES: Record<Mood, Pose> = {
  proud: { pitch: -0.14, eye: 0.82, mouth: 'smile', flame: 1, squash: 1.03, stack: 0, roll: 0 }, hope: { pitch: -0.02, eye: 1.25, mouth: 'oh', flame: 1.1, squash: 1.02, stack: 0, roll: 0.10 }, sad: { pitch: 0.17, eye: 0.62, mouth: 'frown', flame: 0.42, squash: 0.93, stack: 0.22, roll: 0.08 },
  push: { pitch: 0.06, eye: 0.08, mouth: 'frown', flame: 0.9, squash: 0.96, stack: -0.12, roll: 0 }, glad: { pitch: -0.10, eye: 0.14, mouth: 'smile', flame: 1.35, squash: 1.04, stack: 0, roll: 0.14 }, wide: { pitch: -0.05, eye: 1.55, mouth: 'oh', flame: 1.4, squash: 1.06, stack: 0, roll: 0 }, sleep: { pitch: 0.30, eye: 0.07, mouth: 'smile', flame: 0.35, squash: 0.95, stack: 0.10, roll: 0.05 },
};

export class Engine extends Actor {
  readonly body: Puppet<J>; readonly lamps: Lamp[] = []; readonly ch = C.engine;
  /** 1 = its ト has become the joint with the train. */ joinL = 0; /** 1 = its ン holds on to somebody behind. */ joinR = 0; /** its last lamp has melted into the next one */ given = false;
  /** 0..1: steam builds up; the body trembles. */ effort = 0; rolled = 0;
  private now: Pose = { ...POSES.proud }; private want: Pose = POSES.proud; private readonly to = new Vector3(); private looking = false; private yawNow = 0.5; private pitchNow = 0.5; private rollNow = 0.5; private flameNow = 0.5; private wob = 0.5; private wobV = 0.5;
  /** Turns the head there, whatever it looks at. radians from the front: PI / 2 = towards us, PI = behind itself. */ face: number | null = null;
  light: Light | null = null; private readonly go = new Vector4(0, 0, 0, 1); private readonly last = new Vector4(1e9, 0, 0, 0); private dirty = true;
  constructor(readonly ctx: SceneCtx, letters: LampLetters, readonly home: V3) {
    super('engine'); this.yawNow = this.pitchNow = this.rollNow = this.wob = this.wobV = 0; this.flameNow = 1; this.body = new Puppet(RIG, model(), { uniforms: { uGo: { value: this.go } }, head: HEAD, surface: SURF, frag: FRAG }); this.wear(this.body); this.pos.set(...home);
    for (const c of 'トレイン') this.lamps.push(letters.add(c, { at: [0, -40, 0], size: LAMP, word: C.engine, color: HUE.engine, lit: 0, tag: 'engine' }));
  }
  override rescue(): void { /* rails */ }
  mood(m: Mood): void { this.want = POSES[m]; } get feels(): Pose { return this.want; }
  look(p: Vector3 | V3 | null): void { this.looking = p !== null; if (p) { if (p instanceof Vector3) this.to.copy(p); else this.to.set(p[0], p[1], p[2]); } }
  jolt(k = 1): void { this.wobV += 3 * k; }
  still = false; /** Its first lamp is somewhere else for a moment. */ out = false;
  touch(): void { this.dirty = true; }
  /** Its middle when it stands in the train as a car. */ static readonly MID = 0;
  private slot(i: number): number { const e = 1.28, j = PITCH / 2, l = -e + (-j + e) * this.joinL, r = e + 0.06 + (j - e - 0.06) * this.joinR; return i === 0 ? l : i === 3 ? r : l + ((r - l) * i) / 3; }
  end(right: boolean, out: Vector3): Vector3 { return out.set(this.pos.x + this.slot(right ? 3 : 0), this.pos.y + ROW, this.pos.z + 0.9); }
  gild(k: number): void { const l = this.lamps[0], c = mix(HUE.engine, GOLD, k); l.color(c); l.touch(); }
  turn = 0; swell = 1;
  lay(): void {
    const p = this.pos, w = this.last, y = this.body.j.body.y; if ((!this.dirty && w.x === p.x && w.y === p.y && w.z === p.z && Math.abs(w.w - y) < 0.002) || this.still) return; this.dirty = false; w.set(p.x, p.y, p.z, y);
    for (let i = this.out ? 1 : 0; i < 4; i++) { const l = this.lamps[i], s = i === 0 ? this.joinL : 0, a = this.slot(i), b = 0.905 + 0.02 * s, co = Math.cos(this.turn), si = Math.sin(this.turn); l.pos.set(p.x + a * co + b * si, p.y + ROW + y, p.z - a * si + b * co); l.yaw = this.turn; l.size = (LAMP + (BIG - LAMP) * s) * this.swell; l.grow = !this.visible || (i === 3 && this.given) ? 0 : 1; l.touch(); }
  }
  /** Middle of its lamp, for light and steam. */ mouth(out: Vector3): Vector3 { return this.body.point('head', [FACE - 0.3, 1.16, 0], out); }
  chimney(out: Vector3): Vector3 { return this.body.point('stack', [-0.28, 2.22, 0], out); }
  override update(dt: number): void {
    if (!this.visible) return; this.t += dt; const d = Math.min(dt, 0.04), q = this.body.j, t = this.t, w = this.want, n = this.now, r = Math.min(1, dt * 5);
    n.pitch += (w.pitch - n.pitch) * r; n.eye += (w.eye - n.eye) * Math.min(1, dt * 11); n.squash += (w.squash - n.squash) * r; n.stack += (w.stack - n.stack) * r; n.roll += (w.roll - n.roll) * r; this.flameNow = damp(this.flameNow, w.flame, 3, dt);
    this.wobV += (-this.wob * 140 - this.wobV * 5) * d; this.wob += this.wobV * d;
    let yaw = 0.95, pitch = 0; if (this.face !== null) yaw = this.face; else if (this.looking) { const dx = this.to.x - (this.pos.x - 0.7), dz = this.to.z - this.pos.z, dy = this.to.y - (this.pos.y + 1.16); yaw = Math.max(-0.5, Math.min(2.75, Math.atan2(dz, -dx))); if (dz < 0 && dx > 0) yaw = 2.75; pitch = -Math.max(-0.4, Math.min(0.4, Math.atan2(dy, Math.hypot(dx, dz)))) * 0.7; }
    this.yawNow = damp(this.yawNow, yaw, 4.5, dt); this.pitchNow = damp(this.pitchNow, pitch, 5, dt); this.rollNow = n.roll;
    const br = Math.sin(t * 1.9), e = this.effort, sh = e * Math.sin(t * 47) * 0.010; q.body.sy = n.squash * (1 + 0.010 * br) + this.wob * 0.05; q.body.sx = 2 - n.squash - this.wob * 0.02; q.body.y = sh; q.body.rz = this.wob * 0.05;
    q.neck.ry = this.yawNow * 0.35; q.head.ry = this.yawNow * 0.65; q.head.rz = -(n.pitch + this.pitchNow) * -1; q.head.rx = this.rollNow * Math.sin(t * 0.9) * 0.6 + this.rollNow * 0.4; q.head.y = -0.55 * Math.max(0, n.pitch) + this.wob * 0.04;
    const blink = t % 3.9 < 0.12 ? 0.08 : 1; q.eyes.sy = Math.max(0.06, n.eye * blink); q.eyes.sz = 1 + Math.max(0, n.eye - 1) * 0.5; q.eyes.y = 0.012 * Math.sin(t * 0.7); const m = w.mouth; q.smile.sx = q.smile.sy = q.smile.sz = m === 'smile' ? 1 : 0.001; q.frown.sx = q.frown.sy = q.frown.sz = m === 'frown' ? 1 : 0.001; q.oh.sx = q.oh.sy = q.oh.sz = m === 'oh' ? 1 : 0.001;
    q.stack.rz = n.stack + this.wob * 0.12; q.stack.sy = 1 + 0.05 * Math.max(0, Math.sin(t * 5)) * (0.3 + e) - Math.abs(n.stack) * 0.2; q.whistle.y = 0;
    const a = -this.rolled / R1; q.w1.rz = a; q.w2.rz = q.w3.rz = -this.rolled / R2; q.rod.x = (Math.cos(a) - 1) * R1 * 0.52; q.rod.y = Math.sin(a) * R1 * 0.52;
    this.go.set(this.pos.x - this.home[0], this.pos.y - this.home[1], this.pos.z - this.home[2], this.flameNow * (0.96 + 0.04 * Math.sin(t * 7))); this.body.place(this.pos, this.turn, 1); this.lay(); if (this.light) { this.mouth(MO); this.light.move(MO.x, MO.y, MO.z); this.light.power = Math.max(0.15, Math.min(1.3, this.flameNow)); }
  }
}
const MO = new Vector3();
