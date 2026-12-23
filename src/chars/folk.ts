/**
 * Folk — the villagers. One skeleton for everybody: a body that bends in two places, a head, a face, two arms, two legs, something on the
 * head and four spare joints. So everybody knows every common act, and only proportions and temperament differ.
 *
 *   const keeper = ctx.actor(new DayKeeper({ word: ctx.ch('日') }), [-6.4, 1.2, -11]);
 *   keeper.settle('sleep');   await keeper.play('wake');   keeper.lookAt(her);
 *   keeper.hold.add(cup);     keeper.settle('offer');          // a thing between both hands, held out towards keeper.side
 *   keeper.beat = 0.5; keeper.settle('groove');                // hops in time
 *
 * Arms are not turned joint by joint: an act says where a hand goes (reach), in the coordinates of the standing model, and the arm follows.
 * That is why "warm your hands" fits a round stone and a thin lantern alike.
 */
import { Object3D, Vector3, type BufferGeometry } from 'three';
import { Rig, type JointDef } from '../core/puppet';
import type { V3 } from '../kit/geo';
import { Performer, TAU, bump, dice, hold, ramp, wave, type Clip, type Clips } from './perform';

export type FJ = 'hips' | 'chest' | 'head' | 'eyeL' | 'eyeR' | 'smile' | 'oh' | 'hat' | 'armL' | 'handL' | 'armR' | 'handR' | 'legL' | 'footL' | 'legR' | 'footR' | 'x1' | 'x2' | 'x3' | 'x4';

/** Where the joints are when the model stands straight, facing +Z. Left is +X. Arms are modelled hanging straight down. */
export interface Build {
  /** Height in metres. */
  h: number;
  hips: V3; chest: V3; head: V3;
  /** Left eye; the right one is mirrored unless given. */
  eye: V3; eyeR?: V3; mouth: V3; hat: V3;
  /** Left shoulder and the lengths of upper arm and forearm (to the palm). */
  arm: readonly [shoulder: V3, upper: number, lower: number];
  /** Middle of the shoulders when the body is not straight. */
  off?: number;
  /** Left hip joint and ankle. */
  leg?: readonly [V3, V3];
  extra?: readonly (readonly [parent: FJ | null, at: V3])[];
  /** How far the arms stand off when they hang, radians. */
  hang?: number;
  /** Big heads: where a raised hand comes out beside the head (x from the middle, y), and how much the arm stretches for it. */
  clear?: readonly [x: number, y: number, long: number];
  /** Where both hands meet when something is held: usually just in front of the belly. */
  lap: V3;
  /** How they get about: steps, a rocking shuffle, hops, or rolling. */
  walk?: 'step' | 'shuffle' | 'hop' | 'roll';
}

export function folkRig(b: Build): Rig<FJ> {
  const m = (p: V3): V3 => [-p[0], p[1], p[2]], o = b.off ?? 0, A = b.arm[0], S: V3 = [A[0] + o, A[1], A[2]], SR: V3 = [o - A[0], A[1], A[2]], E: V3 = [S[0], S[1] - b.arm[1], S[2]], ER: V3 = [SR[0], E[1], S[2]], leg = b.leg ?? [[b.h * 0.1, 0.02, 0], [b.h * 0.1, 0.01, 0]];
  const d: JointDef<FJ>[] = [
    ['hips', null, b.hips], ['chest', 'hips', b.chest], ['head', 'chest', b.head], ['eyeL', 'head', b.eye], ['eyeR', 'head', b.eyeR ?? m(b.eye)], ['smile', 'head', b.mouth], ['oh', 'head', b.mouth], ['hat', 'head', b.hat],
    ['armL', 'chest', S], ['handL', 'armL', E], ['armR', 'chest', SR], ['handR', 'armR', ER], ['legL', 'hips', leg[0]], ['footL', 'legL', leg[1]], ['legR', 'hips', m(leg[0])], ['footR', 'legR', m(leg[1])],
  ];
  const x: FJ[] = ['x1', 'x2', 'x3', 'x4'];
  (b.extra ?? []).forEach(([parent, at], i) => d.push([x[i], parent, at]));
  for (let i = b.extra?.length ?? 0; i < 4; i++) d.push([x[i], 'head', b.hat]);
  return new Rig(d);
}

/** What everybody can do. The first row are poses (settle), the rest play once. */
export type FolkAct = 'stand' | 'sit' | 'sleep' | 'doze' | 'sad' | 'warm' | 'holdOut' | 'offer' | 'carry' | 'hug' | 'push' | 'pull' | 'doorsleep' | 'cross' | 'think' | 'groove' | 'jump' | 'weep' | 'down' | 'read' | 'point'
  | 'wake' | 'look' | 'nod' | 'shake' | 'bow' | 'stamp' | 'clap' | 'wave' | 'give' | 'pat' | 'sip' | 'laugh' | 'joy' | 'surprise' | 'yawn' | 'shiver' | 'angry' | 'salute' | 'tip' | 'peek' | 'call' | 'listen' | 'talk' | 'faint' | 'scratch' | 'dance' | 'knock';

export interface FolkOptions { /** Reveal channel that gives this one its colours: ctx.ch('石'). Default: blank for ever. */ word?: number; scale?: number }

const v = new Vector3(), v2 = new Vector3();

/** The measures of a body, and what its face is up to: numbers that are looked at in every frame. One class for all villagers, for the same reason as Motion in core/actor.ts. */
class Traits {
  off = 0.5; sx = 0.5; sy = 0.5; sz = 0.5; L1 = 0.5; L2 = 0.5; mid = 0.5; fx = 0.5; fe = 0.5; h = 0.5;
  beat = 0.5; phase = 0.5; twist = 0.5; flip = 0.5;
  blinkAt = 0.5; glanceAt = 0.5; gy = 0.5; gp = 0.5; hopAt = 0.5; hopH = 0.5;
  constructor() { this.beat = 0.6; this.blinkAt = 1; this.glanceAt = 2; this.hopAt = -1; this.phase = this.twist = this.flip = this.gy = this.gp = this.hopH = 0; }
}

export abstract class Folk<X extends string = never> extends Performer<FJ, FolkAct | X> {
  /** Sits between the two hands: hang a cup, a fire, a bundle on it. */
  readonly hold = new Object3D();
  /** Follows the right hand. */
  readonly hand = new Object3D();
  /** Which side 'offer', 'pat' and 'tip' go to: 1 = its left (screen right when it faces you), -1 = the other. */
  side: 1 | -1 = 1;
  readonly q = new Traits();
  /** Turns the held thing: twist = like a steering wheel, flip = over, front to back. Radians. */
  get twist(): number { return this.q.twist; } set twist(x: number) { this.q.twist = x; }
  get flip(): number { return this.q.flip; } set flip(x: number) { this.q.flip = x; }
  /** Middle of the shoulders, middle of the face, half the distance of the eyes: not every body stands straight. */
  get mid(): number { return this.q.mid; } get fx(): number { return this.q.fx; } get fe(): number { return this.q.fe; }
  /** Seconds per beat and offset for 'groove' and 'jump'. */
  get beat(): number { return this.q.beat; } set beat(x: number) { this.q.beat = x; }
  get phase(): number { return this.q.phase; } set phase(x: number) { this.q.phase = x; }
  protected override readonly clips: Clips<never, FolkAct | X>;
  /** Glances about when nobody asks for anything (0 = stares ahead like a stone). */
  protected curious = 1;

  constructor(name: string, readonly m: Build, geometry: (rig: Rig<FJ>) => BufferGeometry, own?: Clips<never, X>, rig = folkRig(m)) {
    super(name, rig, geometry(rig), 'stand' as FolkAct | X);
    this.clips = { ...COMMON, ...own } as Clips<never, FolkAct | X>;
    const q = this.q; [q.sx, q.sy, q.sz] = m.arm[0]; q.off = q.mid = m.off ?? 0; q.h = m.h; const er = m.eyeR?.[0] ?? -m.eye[0]; q.fx = (m.eye[0] + er) / 2; q.fe = Math.abs(m.eye[0] - er) / 2; q.L1 = m.arm[1]; q.L2 = m.arm[2];
    this.eyeLevel = m.eye[1]; this.speed = 1.2; this.stride = m.h * 0.35;
    this.spring(14, 0.85, 'hips', 'chest', 'head'); this.spring(9, 0.34, 'hat'); this.spring(8.5, 0.36, 'x1', 'x2', 'x3', 'x4'); this.spring(24, 1, 'eyeL', 'eyeR', 'smile', 'oh'); this.spring(15, 0.8, 'armL', 'armR'); this.spring(17, 0.72, 'handL', 'handR');
    this.root.add(this.hold, this.hand);
  }

  // ── words of body language, used by every act
  /** Put a hand somewhere: a point in the coordinates of the standing model. k = how much (0 hangs, 1 there). */
  reach(side: 1 | -1, x: number, y: number, z: number, k = 1): void {
    const a = side > 0 ? this.g.armL : this.g.armR, h = side > 0 ? this.g.handL : this.g.handR, c = this.m.clear, q = this.q, off = q.off; let { L1, L2 } = q;
    if (c && y > c[1] * 0.75 && (Math.abs(z) < c[0] * 0.55 || Math.abs(x - off) > this.m.eye[0] * 1.3)) { // a raised hand goes round the head, not through it
      const H = q.h, far = Math.abs(x - off); x = off + side * (c[0] + 0.6 * (far - 0.36 * H)); y = c[1] + 0.35 * (y - H); a.sy = Math.max(a.sy, 1 + (c[2] - 1) * k); L1 *= c[2]; L2 *= c[2];
    }
    const dx = x - off - side * q.sx, dy = y - q.sy, dz = z - q.sz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
    if (c && L1 === q.L1 && d > (L1 + L2) * 0.98) { const f = Math.min(c[2], d / ((L1 + L2) * 0.98)); a.sy = Math.max(a.sy, 1 + (f - 1) * k); L1 *= f; L2 *= f; } // short arms stretch to get to the face
    const r = Math.max(Math.abs(L1 - L2) + 0.02 * L1, Math.min((L1 + L2) * 0.995, d));
    const e = Math.acos(Math.max(-1, Math.min(1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2)))), up = Math.acos(Math.max(-1, Math.min(1, -dy / d))) - Math.atan2(L2 * Math.sin(e), L1 + L2 * Math.cos(e));
    a.rx += (-up - a.rx) * k; a.ry += (Math.atan2(dx, dz) - a.ry) * k; a.rz += (0 - a.rz) * k; h.rx += (-e - h.rx) * k; h.ry *= 1 - k; h.rz *= 1 - k;
  }
  /** Both hands to the same place, `gap` metres apart. */
  both(x: number, y: number, z: number, gap: number, k = 1): void { this.reach(1, x + gap / 2, y, z, k); this.reach(-1, x - gap / 2, y, z, k); }
  /** Arms hang, a little away from the body. */
  hang(more = 0): void { const w = (this.m.hang ?? 0.18) + more; this.g.armL.rz = w; this.g.armR.rz = -w; this.g.handL.rx = this.g.handR.rx = -0.14; }
  lids(l: number, r = l): void { this.g.eyeL.sy = Math.max(0.09, l); this.g.eyeR.sy = Math.max(0.09, r); }
  wide(k: number): void { const s = 1 + k; this.g.eyeL.sx = this.g.eyeL.sy = this.g.eyeR.sx = this.g.eyeR.sy = s; }
  lips(smile: number, oh = 0): void { const s = this.g.smile, o = this.g.oh; s.sx = s.sy = s.sz = Math.max(0.001, smile); o.sx = o.sy = o.sz = Math.max(0.001, oh); }
  /** The mouth opens and shuts as if it were saying n beats a second. */
  chatter(t: number, k = 1): void { const o = Math.max(0, wave(t, 3.1) * 0.6 + wave(t, 4.7, 0.2) * 0.4) * k; this.lips(o > 0.12 ? 0 : 1, o > 0.12 ? 0.55 + o * 0.6 : 0); }
  /** Breathing: b from -1 to 1. */
  breathe(b: number, k = 1): void { const c = this.g.chest; c.sy = 1 + b * 0.014 * k; c.sx = c.sz = 1 + b * 0.008 * k; }
  /** Jump `h` metres, `at` seconds from now. */
  hopIn(at: number, h: number): void { this.q.hopAt = at; this.q.hopH = h; }

  protected legs(w: number): void {
    const g = this.g, mo = this.mo, s = (mo.walked / mo.stride) * Math.PI, sn = Math.sin(s), cs = Math.cos(s), H = this.q.h, k = this.m.walk ?? 'step';
    if (this.base !== 'stand' && !(this.clips[this.base] as Clip<this>).walk && w > 0.05) this.settle('stand');
    if (k === 'step') {
      g.legL.rx = sn * 0.62 * w; g.legR.rx = -sn * 0.62 * w; g.footL.rx = Math.max(0, -cs) * 0.5 * w; g.footR.rx = Math.max(0, cs) * 0.5 * w;
      g.hips.y += Math.abs(cs) * H * 0.022 * w; g.hips.rz += sn * 0.05 * w; g.chest.rz -= sn * 0.07 * w; g.chest.ry -= sn * 0.10 * w; g.chest.rx += 0.05 * w;
      if (!this.act && this.base === 'stand') { g.armL.rx = sn * 0.5 * w; g.armR.rx = -sn * 0.5 * w; }
    } else if (k === 'shuffle') {
      // rocks from one foot to the other like a cupboard being moved
      g.hips.rz += sn * 0.10 * w; g.hips.ry += cs * 0.16 * w; g.chest.rz -= sn * 0.045 * w; g.hips.y += Math.abs(sn) * H * 0.018 * w;
      g.legL.y = Math.max(0, sn) * H * 0.05 * w; g.legR.y = Math.max(0, -sn) * H * 0.05 * w; g.legL.z = cs * H * 0.05 * w; g.legR.z = -cs * H * 0.05 * w;
      if (!this.act && this.base === 'stand') { g.armL.rz += 0.25 * w + sn * 0.12 * w; g.armR.rz += -0.25 * w + sn * 0.12 * w; }
    } else if (k === 'hop') {
      const u = (mo.walked / mo.stride) % 1, j = Math.sin(Math.min(1, u * 1.35) * Math.PI), c = bump(u, 0.74, 1);
      g.hips.y += (Math.max(0, j) * H * 0.34 - c * H * 0.05) * w; g.hips.sy = 1 + (j * 0.10 - c * 0.20) * w; g.hips.sx = g.hips.sz = 1 - (j * 0.05 - c * 0.12) * w; g.hips.rx += (0.20 - u * 0.36) * w;
      g.legL.rx = g.legR.rx = (0.9 * j - 0.3 * c) * w;
    } else { g.chest.rx += 0.06 * w; }
    g.hat.rx += Math.sin(s * 2 - 0.7) * 0.05 * w;
  }

  protected face(dt: number): void {
    const g = this.g, q = this.q, mo = this.mo;
    if (this.curious && mo.gait < 0.05 && !this.act && this.base === 'stand') { q.glanceAt -= dt; if (q.glanceAt < 0) { const n = ++this.blinks; q.glanceAt = 1.4 + dice(n) * 3.4; const on = dice(n, 1) > 0.4; q.gy = on ? (dice(n, 2) - 0.5) * 1.3 * this.curious : 0; q.gp = on ? (dice(n, 3) - 0.55) * 0.4 * this.curious : 0; } } else q.gy = q.gp = 0;
    if (this.eyesOn) {
      const on = Math.abs(mo.lookYaw) + Math.abs(mo.lookPitch) > 0.02, y = on ? mo.lookYaw : q.gy, p = on ? mo.lookPitch : q.gp, w = q.h * 0.008;
      g.head.ry += y * 0.72; g.chest.ry += y * 0.22; g.head.rx += p * 0.8; g.eyeL.x += y * w; g.eyeR.x += y * w; g.eyeL.y -= p * w; g.eyeR.y -= p * w;
    }
    q.blinkAt -= dt; if (q.blinkAt < 0) q.blinkAt = 2 + dice(++this.blinks, 5) * 3.8;
    if (q.blinkAt < 0.12) { if (g.eyeL.sy > 0.3) g.eyeL.sy = 0.09; if (g.eyeR.sy > 0.3) g.eyeR.sy = 0.09; }
    if (q.hopAt >= 0) { q.hopAt -= dt; if (q.hopAt < 0) this.hop(q.hopH); }
  }
  private blinks = 0;

  /** Where the hands are is only worked out while there is something in them. true = always (whoever reads hand.position itself: a pole, a broom). */
  protected busyHands = false;
  protected override after(_dt: number): void {
    if (!this.busyHands && this.hand.children.length === 0 && this.hold.children.length === 0) return;
    // the things in its hands sit exactly on this frame's hands
    const q = this.q, mo = this.mo; v2.set(this.pos.x, this.pos.y + mo.air, this.pos.z); this.body.stand(v2, mo);
    this.palm[0] = q.off + q.sx; this.palm[1] = q.sy - q.L1 - q.L2; this.palm[2] = q.sz; this.body.point('handL', this.palm, v); this.palm[0] = q.off - q.sx; this.body.point('handR', this.palm, v2);
    this.toRoot(v2, this.hand.position); v.add(v2).multiplyScalar(0.5); this.toRoot(v, this.hold.position);
    this.hold.rotation.set(this.body.j.chest.rx * 0.5 + q.flip, this.body.j.chest.ry, q.twist);
  }
  private readonly palm: [number, number, number] = [-0, -0, -0];
  private toRoot(p: Vector3, out: Vector3): void { const m = this.mo, k = m.scale, c = Math.cos(m.yaw), s = Math.sin(m.yaw), x = p.x - this.pos.x, z = p.z - this.pos.z; out.set((x * c - z * s) / k, (p.y - this.pos.y - m.air) / k, (x * s + z * c) / k); }
}

type P = Folk<string>;
/** Shake of the shoulders: laughing, crying. */
const shook = (t: number, hz: number) => Math.abs(wave(t, hz));

export const COMMON: Clips<P, FolkAct> = {
  stand: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.27)); p.hang(wave(t, 0.27) * 0.02); p.g.hips.rz = wave(t, 0.06) * 0.012; p.lips(1); } },
  sit: { d: 0, f: (p, t) => { p.breathe(wave(t, 0.24)); p.hang(); const a = p.m.leg; if (a) { p.g.hips.y = -(a[0][1] - a[1][1]) * 0.92; p.g.legL.rx = p.g.legR.rx = -1.42; p.g.legL.rz = 0.10; p.g.legR.rz = -0.10; } p.g.chest.rx = 0.03; p.lips(1); } },
  // asleep where it stands or sits: everything sinks, the mouth makes one small o per breath
  sleep: { d: 0, f: (p, t) => { const b = wave(t, 0.19); p.breathe(b, 2.2); p.hang(-0.04); p.g.chest.rx = 0.10 + b * 0.018; p.g.head.rx = 0.20 + b * 0.05; p.g.head.rz = 0.10; p.lids(0); p.lips(b > 0.3 ? 0 : 0.8, b > 0.3 ? 0.4 + b * 0.35 : 0); }, eyes: false },
  // fights it, loses, snaps upright, looks round to see whether anybody noticed
  doze: { d: 5.2, loop: true, f: (p, t) => { const dn = ramp(t, 0.4, 3.3), up = ramp(t, 3.42, 3.52), k = dn * (1 - up), l = hold(t, 3.7, 3.85, 4.9, 5.15); p.hang(); p.breathe(wave(t, 0.3)); p.g.chest.rx = 0.16 * k; p.g.head.rx = 0.42 * k - 0.10 * bump(t, 3.42, 3.9); p.g.head.rz = 0.10 * k; p.lids(1 - 0.92 * k + 0.2 * l); p.g.head.ry = l * wave(t - 3.7, 0.83) * 0.55; p.lips(0.8, 0); }, k: 1.3, eyes: false },
  sad: { d: 0, f: (p, t) => { const b = wave(t, 0.18); p.breathe(b); p.hang(-0.08); p.g.chest.rx = 0.16 + b * 0.012; p.g.head.rx = 0.34; p.lids(0.55); p.lips(0.6); }, eyes: false, walk: true },
  warm: { d: 0, f: (p, t) => { const [x, y, z] = p.m.lap, r = wave(t, 1.9) * hold(t % 4.2, 1.6, 1.8, 2.9, 3.1), h = p.q.h; p.breathe(wave(t, 0.25)); p.reach(1, x + h * (0.10 - 0.055 * Math.abs(r)), y + h * (0.02 + 0.012 * r), z + h * 0.10); p.reach(-1, x - h * (0.10 - 0.055 * Math.abs(r)), y + h * (0.02 - 0.012 * r), z + h * 0.10); p.g.chest.rx = 0.10; p.g.head.rx = 0.06; p.lids(0.72 + wave(t, 0.11) * 0.12); p.lips(1.15); } },
  holdOut: { d: 0, f: (p, t) => { const [x, y, z] = p.m.lap, h = p.q.h, b = wave(t, 0.26); p.breathe(b); p.both(x, y + h * (0.08 + b * 0.004), z + h * 0.24, h * 0.10); p.g.chest.rx = 0.07; p.lips(1); }, walk: true },
  // held out to somebody at its side, without looking at them
  offer: { d: 0, f: (p, t) => { const [x, y, z] = p.m.lap, h = p.q.h, b = wave(t, 0.22); p.breathe(b); p.g.chest.ry = p.side * 0.62; p.g.head.ry = p.side * -0.30; p.both(x, y + h * (0.05 + b * 0.004), z + h * 0.22, h * 0.10); p.g.chest.rz = -p.side * 0.05; p.lips(1); }, walk: true },
  carry: { d: 0, f: (p, t) => { const [x, y, z] = p.m.lap, h = p.q.h; p.breathe(wave(t, 0.26)); p.both(x, y, z + h * 0.02, h * 0.11); p.lips(1); }, walk: true },
  hug: { d: 0, f: (p, t) => { const [x, y, z] = p.m.lap, h = p.q.h, b = wave(t, 0.24); p.breathe(b, 1.4); p.both(x, y + h * 0.10, z + h * 0.10, h * 0.02); p.g.chest.rx = 0.10 + b * 0.012; p.g.head.rz = 0.24; p.g.head.rx = 0.08; p.lids(0.09); p.lips(1.35); }, eyes: false },
  push: { d: 0, f: (p, t) => { const h = p.q.h, q = wave(t, 9) * 0.006 * h, s = ramp(t % 2.4, 0, 0.5) * (1 - ramp(t % 2.4, 1.9, 2.4)); p.g.hips.rx = 0.16 + 0.08 * s; p.g.chest.rx = 0.12; p.both(p.q.mid, p.m.arm[0][1] - h * 0.02, p.m.arm[0][2] + (p.m.arm[1] + p.m.arm[2]) * (0.90 + 0.04 * s), h * 0.26); p.g.head.rx = 0.05; p.g.hips.x = q * s; p.lids(1 - 0.75 * s); p.lips(0.7); p.g.legL.rx = 0.35; p.g.legR.rx = -0.30; }, eyes: false },
  // hauls at something in front of it: a rope, a leg, a plough
  pull: { d: 1.5, loop: true, f: (p, t) => { const h = p.q.h, k = ramp(t, 0.1, 0.55) * (1 - ramp(t, 1.0, 1.4)), [x, y, z] = p.m.lap; p.both(x, y + h * 0.05, z + h * (0.26 - 0.14 * k), h * 0.05); p.g.hips.rx = -0.22 * k + 0.08; p.g.chest.rx = 0.18 - 0.32 * k; p.g.head.rx = -0.12 * k; p.lids(1 - 0.8 * k); p.lips(0.6); }, eyes: false },
  // asleep on its feet with the forehead against a door
  doorsleep: { d: 0, f: (p, t) => { const b = wave(t, 0.17); p.breathe(b, 2); p.hang(-0.1); p.g.hips.rx = 0.30; p.g.chest.rx = 0.05 + b * 0.008; p.g.head.rx = 0.02; p.g.armL.rx = p.g.armR.rx = 0.34; p.lids(0); p.lips(b > 0.35 ? 0 : 0.8, b > 0.35 ? 0.5 : 0); }, eyes: false },
  cross: { d: 0, f: (p, t) => { const [x, y, z] = p.m.lap, h = p.q.h; p.breathe(wave(t, 0.25)); p.reach(1, x - h * 0.10, y + h * 0.13, z + h * 0.02); p.reach(-1, x + h * 0.10, y + h * 0.10, z + h * 0.05); p.g.chest.rx = -0.05; p.g.head.rx = 0.04; p.lids(0.7); p.lips(0.75); } },
  think: { d: 0, f: (p, t) => { const m = p.m.mouth, h = p.q.h, [x, y, z] = p.m.lap; p.breathe(wave(t, 0.22)); p.reach(-1, m[0] - h * 0.05, m[1] - h * 0.07, m[2] + h * 0.03); p.reach(1, x - h * 0.06, y + h * 0.02, z + h * 0.02); p.g.head.rz = -0.12; p.g.head.rx = -0.08; p.g.eyeL.y = p.g.eyeR.y = h * 0.007; p.g.eyeL.x = p.g.eyeR.x = h * 0.006; p.lips(0.7); }, eyes: false },
  // in time with the music: down on the beat, up between
  groove: { d: 0, f: (p, t) => { const u = ((t + p.q.phase) / p.q.beat) % 2, s = Math.abs(Math.sin(u * Math.PI)), d = 1 - s, side = u < 1 ? 1 : -1, h = p.q.h; p.g.hips.y = s * h * 0.055; p.g.hips.sy = 1 - d * d * 0.09; p.g.hips.sx = p.g.hips.sz = 1 + d * d * 0.05; p.g.hips.rz = side * s * 0.07; p.g.head.rz = -side * s * 0.10; p.g.hat.rx = -0.1 * s; p.hang(0.10 + s * 0.5); p.lids(0.9); p.lips(1.25); }, k: 1.5 },
  jump: { d: 0, f: (p, t) => { const u = ((t + p.q.phase) / p.q.beat) % 1, s = Math.sin(Math.min(1, u * 1.25) * Math.PI), c = bump(u, 0.78, 1), h = p.q.h; p.g.hips.y = Math.max(0, s) * h * 0.28; p.g.hips.sy = 1 + 0.06 * s - 0.16 * c; p.g.hips.sx = p.g.hips.sz = 1 - 0.03 * s + 0.09 * c; p.reach(1, p.q.mid + h * 0.40, h * (0.85 + 0.12 * s), h * 0.06); p.reach(-1, p.q.mid - h * 0.40, h * (0.85 + 0.12 * s), h * 0.06); p.g.legL.rx = p.g.legR.rx = 0.4 * s; p.lids(1.05); p.lips(0, 1); }, k: 1.8 },
  weep: { d: 0, f: (p, t) => { const e = p.m.eye, h = p.q.h, s = shook(t, 1.7) * hold(t % 3.4, 0.2, 0.5, 2.4, 2.7); p.g.chest.rx = 0.16 + s * 0.05; p.g.head.rx = 0.26 - s * 0.06; p.g.chest.y = s * h * 0.008; p.reach(1, p.q.fx + p.q.fe * 0.9, e[1] - h * 0.03, e[2] + h * 0.03, 1); p.reach(-1, p.q.fx - p.q.fe * 0.9, e[1] - h * 0.03, e[2] + h * 0.03, 1); p.lids(0.1); p.lips(0, 0.6 + s * 0.4); }, eyes: false },
  // flat on its back, looking at the sky
  down: { d: 0, f: (p, t) => { const h = p.q.h; p.breathe(wave(t, 0.3), 1.5); p.g.hips.rx = -1.42; p.g.hips.y = h * 0.02; p.g.hips.z = -h * 0.10; p.hang(0.9); p.g.legL.rx = -0.25; p.g.legR.rx = -0.1; p.lids(1); p.lips(1); }, eyes: false },
  read: { d: 0, f: (p, t) => { const e = p.m.eye, h = p.q.h, u = (t * 0.32) % 1; p.breathe(wave(t, 0.24)); p.both(p.q.fx, e[1] - h * 0.20, e[2] + h * 0.20, h * 0.20); p.g.head.rx = 0.12 + 0.12 * u; p.g.head.ry = 0.10 - 0.05 * Math.floor((t * 0.32) % 4); p.lids(0.8); p.lips(0.8); }, eyes: false },
  // an arm like a signpost, at whatever is in front of it
  point: { d: 0, f: (p, t) => { const h = p.q.h, s = p.m.arm[0]; p.breathe(wave(t, 0.3)); p.hang(); p.reach(-1, p.q.mid - s[0] * 0.35, s[1] + h * 0.03, s[2] + h); p.g.chest.ry = 0.22; p.g.chest.rx = 0.07; p.g.head.ry = -0.16; p.lips(1); }, k: 1.5 },

  // one eye. The other eye. Then the news arrives.
  wake: { d: 2.9, f: (p, t) => { const a = ramp(t, 0.35, 0.55) * (1 - 0.8 * bump(t, 0.75, 1.0)), b = ramp(t, 1.25, 1.4), up = ramp(t, 1.3, 1.9); p.hang(); p.breathe(wave(t, 0.4), 1.4); p.g.chest.rx = 0.10 * (1 - up); p.g.head.rx = 0.20 * (1 - up) - 0.10 * bump(t, 1.5, 2.3); p.g.head.rz = 0.10 * (1 - up); p.lids(a * (0.55 + 0.45 * b) - 0.8 * bump(t, 1.95, 2.12), b - 0.8 * bump(t, 1.95, 2.12)); p.g.head.ry = 0.35 * hold(t, 2.05, 2.25, 2.6, 2.85); p.lips(0.9, 0); }, eyes: false },
  look: { d: 3.0, f: (p, t) => { p.hang(); p.breathe(wave(t, 0.3)); const a = hold(t, 0.1, 0.35, 1.1, 1.35) * 0.95 - hold(t, 1.4, 1.75, 2.5, 2.85) * 1.05; p.g.head.ry = a * 0.8; p.g.chest.ry = a * 0.28; p.g.eyeL.x = p.g.eyeR.x = a * p.q.h * 0.007; }, eyes: false },
  nod: { d: 1.0, f: (p, t) => { p.g.head.rx += 0.26 * (bump(t, 0.05, 0.4) + 0.7 * bump(t, 0.45, 0.8)); p.g.chest.rx += 0.05 * bump(t, 0.05, 0.4); }, walk: true },
  shake: { d: 1.3, f: (p, t) => { const k = hold(t, 0, 0.15, 0.9, 1.25); p.g.head.ry += wave(t, 1.9) * 0.45 * k; p.g.chest.ry += wave(t, 1.9, -0.06) * 0.12 * k; p.lids(1 - 0.6 * k); }, eyes: false, walk: true },
  // deep, and a beat too long
  bow: { d: 2.0, f: (p, t) => { const k = hold(t, 0.05, 0.5, 1.25, 1.8); p.hang(-0.1 * k); p.g.hips.rx = 0.30 * k; p.g.chest.rx = 0.42 * k; p.g.head.rx = 0.28 * k; p.g.armL.rx = p.g.armR.rx = 0.40 * k; p.lids(1 - 0.95 * hold(t, 0.25, 0.45, 1.2, 1.4)); }, eyes: false },
  // puts a sign into the ground: up, and down with everything it has. The blow lands at 0.45 s
  stamp: { d: 1.15, begin: (p) => { p.hopIn(0.12, p.q.h * 0.14); }, f: (p, t) => { const a = hold(t, 0, 0.14, 0.36, 0.45), z = ramp(t, 0.43, 0.47) * (1 - ramp(t, 0.6, 1.0)), h = p.q.h; p.hang(); p.reach(1, p.q.mid + h * 0.28, h * 1.0, h * 0.1, a); p.reach(-1, p.q.mid - h * 0.28, h * 1.0, h * 0.1, a); p.g.hips.sy = 1 + 0.10 * a - 0.16 * z; p.g.hips.sx = p.g.hips.sz = 1 - 0.05 * a + 0.09 * z; p.g.head.rx = -0.12 * a + 0.16 * z; p.lids(1 - 0.85 * z); p.lips(1 - a, a * 0.7); }, k: 2.2, eyes: false },
  clap: { d: 1.8, f: (p, t) => { const h = p.q.h, [x, y, z] = p.m.lap, k = hold(t, 0.02, 0.2, 1.5, 1.75), o = 0.5 + 0.5 * Math.cos(t * 2.6 * TAU); p.hang(); p.both(x, y + h * 0.18, z + h * 0.08, h * (0.03 + 0.24 * o), k); p.g.head.rx = -0.06 * k; p.lids(1 - 0.6 * k); p.lips(1.3); p.g.hips.y = (1 - o) * h * 0.012 * k; }, k: 2 },
  wave: { d: 1.9, f: (p, t) => { const h = p.q.h, k = hold(t, 0.05, 0.28, 1.5, 1.85), s = p.m.arm[0]; p.hang(); p.reach(-1, p.q.mid - s[0] - h * (0.12 + 0.10 * wave(t, 2.3)), h * 1.08, s[2] + h * 0.06, k); p.g.head.rz = 0.08 * k; p.g.chest.rz = -0.06 * k; p.lips(1.2); }, k: 1.3 },
  give: { d: 2.6, f: (p, t) => { const h = p.q.h, [x, y, z] = p.m.lap, k = hold(t, 0.05, 0.5, 1.9, 2.5), n = hold(t, 0.7, 1.0, 1.6, 1.95); p.hang(); p.both(x, y + h * 0.08, z + h * 0.26, h * 0.10, k); p.g.chest.rx = 0.10 * k + 0.26 * n; p.g.head.rx = 0.20 * n; p.lids(1 - 0.92 * n); }, eyes: false },
  // pats the seat next to it: here, sit
  pat: { d: 2.0, f: (p, t) => { const h = p.q.h, k = hold(t, 0.05, 0.35, 1.6, 1.95), tap = shook(t, 1.7) * hold(t, 0.4, 0.5, 1.45, 1.5), s = p.side; p.hang(); p.reach(s, p.q.mid + s * (p.m.arm[0][0] + h * 0.30), h * (0.10 + 0.13 * tap), h * 0.10, k); p.g.hips.rz = -s * 0.12 * k; p.g.head.ry = s * 0.55 * k; p.g.head.rx = 0.12 * k; p.lips(1.2); }, k: 1.4, eyes: false },
  // the cup goes up with both hands. Then the long, happy breath out
  sip: { d: 3.4, f: (p, t) => { const h = p.q.h, m = p.m.mouth, [x, y, z] = p.m.lap, k = hold(t, 0.1, 0.8, 1.9, 2.5), a = hold(t, 2.5, 2.7, 3.1, 3.4); p.both(x + (m[0] - x) * k, y + (m[1] - h * 0.05 - y) * k, z + (m[2] + h * 0.05 - z) * k, h * 0.09); p.g.head.rx = -0.16 * hold(t, 0.8, 1.2, 1.7, 2.1) + 0.06 * k; p.g.chest.y = h * 0.010 * a; p.lids(1 - 0.92 * hold(t, 0.8, 1.0, 2.9, 3.2)); p.lips(1 - a, a * 0.7); }, eyes: false },
  laugh: { d: 2.6, f: (p, t) => { const k = hold(t, 0.02, 0.2, 2.0, 2.5), s = shook(t, 2.7) * k, h = p.q.h, [x, y, z] = p.m.lap; p.g.chest.rx = -0.12 * k + s * 0.06; p.g.head.rx = -0.20 * k + s * 0.08; p.g.chest.y = s * h * 0.018; p.both(x, y + s * h * 0.02, z, h * 0.16, k * 0.9); p.g.hat.rx = -s * 0.2; p.lids(1 - 0.91 * k); p.lips(1 - k, k * (0.9 + 0.45 * s)); }, k: 1.8, eyes: false },
  joy: { d: 1.9, begin: (p) => { p.hopIn(0.10, p.q.h * 0.22); }, f: (p, t) => { const h = p.q.h, k = hold(t, 0.02, 0.16, 1.5, 1.85), w = wave(t, 3.2) * 0.05; if (t > 0.78 && t < 0.8) p.hopIn(0, h * 0.16); p.hang(); p.reach(1, p.q.mid + h * (0.36 + w), h * 1.12, h * 0.08, k); p.reach(-1, p.q.mid - h * (0.36 + w), h * 1.12, h * 0.08, k); p.g.head.rx = -0.14 * k; p.g.head.rz = wave(t, 1.6) * 0.12 * k; p.lids(1 - 0.9 * k); p.lips(1 - k, k); }, k: 1.9, eyes: false },
  // nothing at all for a quarter of a second, then everything
  surprise: { d: 1.6, begin: (p) => { p.hopIn(0.30, p.q.h * 0.16); }, f: (p, t) => { const h = p.q.h, k = hold(t, 0.28, 0.36, 1.1, 1.5); p.hang(0.7 * k); p.g.handL.rx = p.g.handR.rx = -0.5 * k; p.g.chest.rx = -0.10 * k; p.g.head.rx = -0.12 * k; p.g.hat.y = h * 0.06 * k; p.g.hat.rx = -0.2 * k; p.lids(1 + 0.32 * k); p.g.eyeL.sx = p.g.eyeR.sx = 1 + 0.32 * k; p.lips(1 - k, k); }, k: 2.2, eyes: false },
  yawn: { d: 3.0, f: (p, t) => { const h = p.q.h, k = hold(t, 0.3, 1.2, 1.8, 2.5), s = p.m.arm[0]; p.hang(); p.reach(1, p.q.mid + s[0] + h * 0.20, h * 1.02, -h * 0.02, k); p.reach(-1, p.q.mid - s[0] - h * 0.16, h * 0.96, -h * 0.02, k); p.g.chest.rx = -0.16 * k; p.g.chest.sy = 1 + 0.05 * k; p.g.head.rx = -0.26 * k; p.lids(1 - 0.92 * k); p.lips(1 - k, 1.7 * k); }, eyes: false },
  shiver: { d: 1.9, f: (p, t) => { const h = p.q.h, [x, y, z] = p.m.lap, k = hold(t, 0.05, 0.3, 1.4, 1.8), s = wave(t, 10.5); p.hang(); p.reach(1, x - h * 0.10, y + h * 0.14, z, k); p.reach(-1, x + h * 0.10, y + h * 0.14, z + h * 0.02, k); p.g.chest.rz = s * 0.022 * k; p.g.head.rz = -s * 0.03 * k; p.g.head.rx = 0.12 * k; p.g.hat.rz = s * 0.05 * k; p.lids(1 - 0.75 * k); p.lips(0.6); }, k: 1.7 },
  angry: { d: 1.9, f: (p, t) => { const h = p.q.h, k = hold(t, 0.05, 0.2, 1.5, 1.85), s = shook(t, 2.6) * k; p.hang(0.35 * k); p.g.handL.rx = p.g.handR.rx = -0.9 * k; p.g.hips.y = s * h * 0.03; p.g.hips.sy = 1 - (1 - s) * 0.05 * k; p.g.chest.rx = 0.10 * k; p.g.head.rx = 0.10 * k; p.g.legL.y = Math.max(0, wave(t, 1.3)) * h * 0.06 * k; p.g.legR.y = Math.max(0, -wave(t, 1.3)) * h * 0.06 * k; p.lids(1 - 0.55 * k); p.lips(0.6 * (1 - k), 0.8 * k); }, k: 2, eyes: false },
  salute: { d: 1.8, f: (p, t) => { const h = p.q.h, e = p.m.eye, k = hold(t, 0.05, 0.16, 1.4, 1.7); p.hang(-0.12 * k); p.reach(-1, p.q.fx - p.q.fe - h * 0.06, e[1] + h * 0.09, e[2] + h * 0.02, k); p.g.chest.rx = -0.10 * k; p.g.head.rx = -0.04 * k; p.g.hips.y = h * 0.012 * k; p.lips(0.9); }, k: 2.4 },
  // tips over sideways, sleep first, and just catches itself
  tip: { d: 3.0, f: (p, t) => { const s = p.side, a = ramp(t, 0.3, 1.7) * (1 - ramp(t, 1.74, 1.9)), z = hold(t, 1.74, 1.86, 2.2, 2.7); p.hang(0.9 * z); p.g.hips.rz = -s * (0.34 * a - 0.10 * z); p.g.head.rz = -s * 0.22 * a; p.g.head.rx = 0.14 * a; p.lids(1 - 0.95 * a + 0.3 * z); p.lips(1 - z, z * 0.8); p.g.legL.rz = s > 0 ? 0 : 0.3 * z; p.g.legR.rz = s > 0 ? -0.3 * z : 0; }, k: 1.8, eyes: false },
  peek: { d: 2.2, f: (p, t) => { const k = hold(t, 0.1, 0.5, 1.6, 2.05), s = p.side; p.hang(); p.g.hips.rz = -s * 0.12 * k; p.g.chest.rz = -s * 0.24 * k; p.g.head.rz = -s * 0.14 * k; p.g.head.ry = s * 0.2 * k; p.wide(0.12 * k); }, eyes: false },
  // both hands round the mouth
  call: { d: 1.9, f: (p, t) => { const h = p.q.h, m = p.m.mouth, k = hold(t, 0.05, 0.3, 1.5, 1.85), s = hold(t, 0.4, 0.48, 1.2, 1.35); p.hang(); p.both(m[0], m[1], m[2] + h * 0.03, h * 0.13, k); p.g.chest.rx = -0.12 * bump(t, 0.1, 0.5) + 0.14 * s; p.g.head.rx = -0.10 * k; p.lids(1 - 0.7 * s); p.lips(1 - s, s * 1.5); }, k: 1.6, eyes: false },
  listen: { d: 2.4, f: (p, t) => { const h = p.q.h, e = p.m.eye, k = hold(t, 0.1, 0.4, 1.9, 2.3), s = p.side; p.hang(); p.reach(s, p.q.fx + s * (p.q.fe + h * 0.13), e[1], e[2] - h * 0.04, k); p.g.chest.rz = -s * 0.16 * k; p.g.head.ry = -s * 0.42 * k; p.g.head.rz = -s * 0.10 * k; p.lids(1 - 0.4 * k); p.lips(0.8); }, eyes: false },
  talk: { d: 1.5, f: (p, t) => { const h = p.q.h, [x, y, z] = p.m.lap, a = wave(t, 0.67), k = hold(t, 0, 0.15, 1.3, 1.5); p.hang(); p.reach(1, x + h * (0.18 + 0.03 * a), y + h * (0.10 + 0.05 * a), z + h * 0.08, 0.8 * k); p.reach(-1, x - h * (0.18 - 0.03 * a), y + h * (0.10 - 0.05 * a), z + h * 0.08, 0.8 * k); p.g.head.rz = a * 0.06; p.g.head.rx = wave(t, 2.0) * 0.035; p.chatter(t, k); }, k: 1.2 },
  // falls over backwards like a plank, thinks about it, gets up
  faint: { d: 4.2, f: (p, t) => { const h = p.q.h, k = ramp(t, 0.35, 0.75) * (1 - ramp(t, 3.2, 3.9)), b = bump(t, 0.75, 1.05); p.hang(1.1 * k); p.g.hips.rx = -1.42 * k + 0.10 * b - 0.05 * bump(t, 0.1, 0.35); p.g.hips.z = -h * 0.10 * k; p.g.hips.y = h * 0.02 * k + b * h * 0.03; p.g.legL.rx = -0.55 * k * (1 - ramp(t, 1.1, 1.6)); p.g.legR.rx = -0.7 * k * (1 - ramp(t, 1.0, 1.5)); p.lids(1 - 0.9 * hold(t, 0.3, 0.4, 2.2, 2.5)); p.lips(1 - k, k * 0.6); }, k: 1.7, eyes: false },
  scratch: { d: 2.0, f: (p, t) => { const h = p.q.h, e = p.m.eye, k = hold(t, 0.05, 0.35, 1.6, 1.95), s = wave(t, 4.2) * 0.02 * h * hold(t, 0.35, 0.45, 1.5, 1.6); p.hang(); p.reach(-1, p.q.fx - p.q.fe - h * 0.05, e[1] + h * 0.16 + s, e[2] - h * 0.10, k); p.g.head.rz = 0.12 * k; p.g.hat.rz = s * 4 / h * 0.02; p.g.eyeL.y = p.g.eyeR.y = h * 0.006 * k; p.lips(0.7); }, k: 1.5, eyes: false },
  dance: { d: 0, f: (p, t) => { const u = ((t + p.q.phase) / p.q.beat) % 4, s = Math.sin((u / 2) * TAU), a = Math.abs(Math.sin(u * Math.PI)), h = p.q.h; p.g.hips.y = a * h * 0.05; p.g.hips.rz = s * 0.10; p.g.hips.ry = Math.sin((u / 4) * TAU) * 0.55; p.g.head.rz = -s * 0.14; p.reach(1, p.q.mid + h * 0.40, h * (0.72 + 0.32 * s), h * 0.12); p.reach(-1, p.q.mid - h * 0.40, h * (0.72 - 0.32 * s), h * 0.12); p.g.legL.y = Math.max(0, s) * h * 0.05; p.g.legR.y = Math.max(0, -s) * h * 0.05; p.lids(0.2); p.lips(1.4); }, k: 1.4, eyes: false },
  knock: { d: 1.5, f: (p, t) => { const h = p.q.h, s = p.m.arm[0], k = hold(t, 0.05, 0.3, 1.1, 1.45), n = Math.max(0, wave(t, 3.2, 0.1)) * hold(t, 0.35, 0.4, 1.0, 1.05); p.hang(); p.reach(-1, p.q.mid - s[0] * 0.4, s[1] + h * 0.10, s[2] + (p.m.arm[1] + p.m.arm[2]) * (0.55 + 0.25 * n), k); p.g.chest.rx = 0.05 * k + 0.04 * n; }, k: 1.6 },
};
/** Pose helper for own acts of single characters. */
export const pose = <X extends string>(f: Clip<Folk<X>>['f'], o: Partial<Clip<Folk<X>>> = {}): Clip<Folk<X>> => ({ d: 0, f, ...o });
export { ramp, bump, hold, wave, TAU };
