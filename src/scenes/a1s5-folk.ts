/**
 * Who else lives at the gate (scene 1-5): two giant stone hands, the two door stones (one shouts, one listens), and stand-ins for people
 * the character artist makes (stone child, cat). Each is one puppet with a few numbers to steer; update(dt) allocates nothing.
 */
import { Vector3 } from 'three';
import { INK, PALETTE, PIGMENT } from '../core/look-palette';
import { damp } from '../core/ease';
import { Puppet, Rig, type Joint } from '../core/puppet';
import { CH_ALWAYS, Geo, TAU, clamp, hash3, lerp, mix, noise2, smoothstep, type Col, type V2, type V3 } from '../kit/geo';

const P = PALETTE.gate, STONE = mix(PIGMENT.stone, PIGMENT.stoneDeep, 0.25), STONE2 = mix(PIGMENT.stoneDeep, '#7d776b', 0.25), DARK = '#2c2a2b', MOSS = mix(P.ground2, '#4e7d62', 0.35);

// ------------------------------------------------------------------ the hands

const F = ['idx', 'mid', 'rng', 'pin'] as const;
/** x of the knuckle, length of the three bones, width */
const FINGER = { idx: [0.74, [0.92, 0.66, 0.52], 0.5], mid: [0.22, [1.04, 0.74, 0.56], 0.53], rng: [-0.32, [0.96, 0.68, 0.54], 0.5], pin: [-0.82, [0.7, 0.5, 0.44], 0.43] } as const;
const PALM = 2.55;
const HAND = new Rig([
  ['wrist', null, [0, 0, 0]], ['palm', 'wrist', [0, 0.55, 0]],
  ['th1', 'palm', [0.92, 0.95, 0.12]], ['th2', 'th1', [1.62, 1.62, 0.2]],
  ...F.flatMap((f) => { const [x, l] = FINGER[f]; return [[`${f}1`, 'palm', [x, PALM, 0]], [`${f}2`, `${f}1`, [x, PALM + l[0], 0]], [`${f}3`, `${f}2`, [x, PALM + l[0] + l[1], 0]]] as const; }),
]);

/** A right hand, seen from its palm, thumb to the viewer's right. The other one is its mirror. */
function handModel(word: number, flip: boolean): Geo {
  const g = new Geo(flip ? 62 : 61), id = HAND.id as Record<string, number>;
  g.paint({ word, kind: 'stone', color: STONE, line: 'normal' });
  const bone = (joint: string, x: number, y: number, w: number, h: number, d: number, tip: boolean, soft = 0): void => {
    const p = g.box(w, h + 0.1, d, { bevel: Math.min(w, d) * 0.24, smooth: true, joint: id[joint], color: mix(STONE, STONE2, 0.15 + 0.3 * hash3(Math.round(x * 9), Math.round(y * 5), 1)) });
    if (tip) p.taper((t) => 1 - 0.34 * smoothstep(0.55, 1, t)); else p.taper((t) => 1 - 0.1 * Math.sin(t * Math.PI) - soft * t);
    p.move(x, y - 0.03, 0).tint((_, yy, z) => (z < -0.1 && noise2(yy * 1.7, x * 3) > 0.1 ? mix(STONE2, MOSS, 0.55) : undefined));
    // a crease on the inside of every joint
    g.box(w * 0.7, 0.05, 0.03, { color: STONE2, joint: id[joint], line: 'thin' }).move(x, y + 0.04, d / 2 - 0.01);
    if (tip) g.box(w * 0.5, h * 0.42, 0.03, { bevel: 0.03, color: mix(STONE, '#ffffff', 0.25), joint: id[joint], line: 'thin' }).move(x, y + h * 0.45, -d / 2 - 0.0);
  };
  const part = g.group(() => {
    // the wrist grows out of the ground
    g.box(1.62, 1.5, 0.98, { bevel: 0.22, smooth: true, joint: id.wrist, color: STONE2 }).move(0, -0.75, 0);
    // palm: a broad block, two cushions on it
    g.box(2.2, 2.2, 0.86, { bevel: 0.24, smooth: true, joint: id.palm }).taper((t) => lerp(0.8, 1.04, smoothstep(0, 0.7, t))).move(0, 0.5, 0);
    g.sphere(0.52, { seg: 12, joint: id.palm, color: mix(STONE, STONE2, 0.2) }).scale(0.9, 1.25, 0.42).rotZ(-0.5).move(0.56, 1.15, 0.36);
    g.sphere(0.46, { seg: 12, joint: id.palm, color: mix(STONE, STONE2, 0.2) }).scale(0.85, 1.5, 0.36).move(-0.64, 1.3, 0.36);
    // the lines of the palm
    for (const pts of [[[0.86, 2.0], [0.4, 2.02], [0.1, 1.6], [0.12, 0.9]], [[0.92, 2.1], [0.2, 2.05], [-0.5, 1.75]], [[-0.98, 2.02], [-0.4, 2.12], [0.1, 2.36], [0.42, 2.5]]] as V2[][]) g.tube(pts.map(([x, y]) => [x, y, 0.44] as V3), 0.035, { sides: 4, color: DARK, joint: id.palm, line: 'thin', kind: 'ink' });
    // moss on the back and in the crook of the thumb
    g.sheet(8, 5, (u, v) => [lerp(-0.9, 0.9, u), lerp(0.6, 2.2, v) + 0.2 * noise2(u * 4, 3), -0.46 - 0.06 * Math.sin(u * Math.PI)], { color: MOSS, kind: 'ground', joint: id.palm, line: 'thin' }).flip();
    for (const f of F) { const [x, l, w] = FINGER[f]; let y = PALM; for (let i = 0; i < 3; i++) { bone(`${f}${i + 1}`, x, y, w * (1 - i * 0.05), l[i], 0.52 - i * 0.05, i === 2); y += l[i]; } }
    // thumb: two bones, leaning out
    g.group(() => { g.box(0.62, 1.12, 0.6, { bevel: 0.15, smooth: true, joint: id.th1 }); }).rotZ(-0.8).move(0.92, 0.95, 0.12);
    g.group(() => { g.box(0.54, 1.0, 0.52, { bevel: 0.14, smooth: true, joint: id.th2 }).taper((t) => 1 - 0.32 * smoothstep(0.5, 1, t)); }).rotZ(-0.42).move(1.6, 1.58, 0.2);
  });
  if (flip) part.mirror('x');
  return g;
}

export interface HandPose { /** 0 straight, 1 fist */ curl: number; /** how far the fingers are apart */ spread: number; /** thumb 0 out .. 1 in */ thumb: number; /** bows forward / back */ nod: number; /** leans to its thumb side */ tilt: number; /** turns around its own axis */ twist: number; /** a wave that runs through the fingers */ wave: number }
const OPEN: HandPose = { curl: 0.04, spread: 0.5, thumb: 0.1, nod: 0, tilt: 0, twist: 0, wave: 0.4 };
const HK = Object.keys(OPEN) as (keyof HandPose)[];

export class Hand {
  readonly body: Puppet<string>;
  readonly pos = new Vector3();
  yaw = 0; roll = 0; pitch = 0;
  readonly now: HandPose = { ...OPEN };
  readonly goal: HandPose = { ...OPEN };
  /** Hop, height above the ground. */
  air = 0;
  private t: number;
  private readonly fingers: Joint[][];
  /** Each finger can bend on its own: idx, mid, rng, pin. Added to curl. */
  readonly own = new Float32Array(4);
  scale = 1;
  constructor(word: number, readonly side: -1 | 1) {
    // side -1 stands on the left: thumb towards the road, so it is the unmirrored one.
    this.body = new Puppet(HAND as unknown as Rig<string>, handModel(word, side > 0).bake()); this.t = side < 0 ? 0 : 1.7;
    this.fingers = F.map((f) => [1, 2, 3].map((i) => this.body.j[`${f}${i}`]));
  }
  set(p: Partial<HandPose>): void { Object.assign(this.goal, OPEN, p); }
  /** From now on without moving there. */
  settle(): void { Object.assign(this.now, this.goal); }
  update(dt: number): void {
    const n = this.now, g = this.goal, j = this.body.j, s = -this.side; this.t += dt;
    for (let i = 0; i < HK.length; i++) { const k = HK[i]; n[k] = dt > 0 ? damp(n[k], g[k], 9, dt) : g[k]; }
    for (let i = 0; i < 4; i++) {
      const w = Math.sin(this.t * 1.9 - i * 0.75) * 0.09 * n.wave, c = clamp(n.curl + this.own[i], -0.25, 1.15), f = this.fingers[i];
      f[0].rx = c * 1.45 + w; f[1].rx = c * 1.7 + w * 1.3; f[2].rx = c * 1.25 + w; f[0].rz = s * (0.32 - i * 0.215) * -n.spread * (1 - clamp(c, 0, 1) * 0.8);
    }
    j.th1.rz = s * (n.thumb * 0.62 - 0.12); j.th1.ry = s * -n.thumb * 0.9; j.th2.rz = s * n.thumb * 0.35; j.th2.ry = s * -n.thumb * 0.5; j.th1.rx = n.wave * 0.05 * Math.sin(this.t * 1.3);
    j.palm.rx = n.nod * 0.6 + Math.sin(this.t * 0.9) * 0.012; j.palm.rz = s * -n.tilt * 0.45; j.palm.ry = s * n.twist * 0.7;
    j.wrist.rx = this.pitch; j.wrist.rz = this.roll; j.wrist.y = this.air;
    this.body.place(this.pos, this.yaw, this.scale);
  }
  dispose(): void { this.body.dispose(); }
}

// ------------------------------------------------------------------ the door stones

const DOOR = new Rig([['body', null, [0, 0, 0]], ['hair', 'body', [0, 2.6, 0]], ['jaw', 'body', [0, 1.45, 0.6]], ['lids', 'body', [0, 2.2, 0.75]], ['arm', 'body', [1.35, 1.35, 0.1]], ['hand', 'arm', [1.6, 2.05, 0.2]], ['eyeL', 'body', [-0.46, 2.16, 0.7]], ['eyeR', 'body', [0.46, 2.16, 0.7]]]);
const Z = 0.74;

/** kind 'mouth': shouts with a square mouth. kind 'ear': holds a hand behind its ear. */
function doorModel(word: number, kind: 'mouth' | 'ear'): Geo {
  const g = new Geo(kind === 'mouth' ? 71 : 72), id = DOOR.id, s = kind === 'mouth' ? 1 : 2, m = kind === 'mouth';
  g.paint({ word, kind: 'stone', color: STONE, line: 'normal', joint: id.body });
  // body: a thick river stone with a flat face
  const out: V2[] = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU, x = Math.sin(a), y = Math.cos(a), sq = 1 + 0.10 * Math.pow(Math.abs(x * y) * 2, 1.5), w = y > 0 ? lerp(1.42, 1.18, y) : 1.42 + 0.12 * -y; return [x * w * sq * (1 + 0.035 * noise2(i * 0.7, s * 5)), 1.5 + (y > 0 ? y * 1.62 : y * 1.75) * sq * (1 + 0.03 * noise2(i * 0.9, s * 9))] as V2; });
  g.group(() => {
    g.plate(out, 1.42, { bevel: 0.3, crease: 40 }).tint((x, y) => mix(STONE, y < 0.5 ? mix(STONE2, MOSS, 0.5) : STONE2, 0.25 + 0.35 * smoothstep(0.7, -0.2, y) + 0.15 * noise2(x * 1.4, y * 1.4))).shade(0.6, 1);
    const line = (pts: readonly V2[], r = 0.05, joint: number = id.body, z = Z): void => { g.tube(pts.map(([x, y]) => [x, y, z] as V3), (t) => r * (0.55 + 0.75 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86 + 0.25)), { sides: 5, color: DARK, kind: 'ink', joint, line: 'thin' }); };
    const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 8): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as V2; });
    if (m) {
      // eyes screwed up with the effort; a square mouth as wide as it goes
      for (const q of [-1, 1]) { line([[q * 0.74, 2.42], [q * 0.34, 2.2]], 0.075, id.lids); line([[q * 0.74, 2.02], [q * 0.34, 2.2]], 0.075, id.lids); }
      for (const q of [-1, 1]) line(arc(q * 0.48, 2.12, 0.27, 0.2, Math.PI * 1.08, Math.PI * 1.92), 0.07, q < 0 ? id.eyeL : id.eyeR);
      g.plate([[-0.72, 0.42], [0.72, 0.42], [0.76, 1.62], [-0.76, 1.62]], 0.05, { color: '#2a1a1a', kind: 'matte', joint: id.body, line: 'normal' }).move(0, 0, Z - 0.0);
      g.plate([[-0.86, 1.58], [0.88, 1.6], [0.9, 1.78], [-0.9, 1.76]], 0.2, { color: STONE2, bevel: 0.05 }).move(0, 0, Z + 0.02); for (const q of [-1, 1]) g.plate([[q * 0.74, 0.3], [q * 0.9, 0.3], [q * 0.92, 1.7], [q * 0.76, 1.7]].map(([x, y]) => [x, y] as V2), 0.18, { color: STONE2, bevel: 0.04 }).move(0, 0, Z + 0.02);
      // the lower jaw slides up when it shuts
      g.plate([[-0.9, -0.1], [0.9, -0.1], [0.88, 0.46], [-0.88, 0.44]], 0.26, { color: STONE, bevel: 0.07, joint: id.jaw }).move(0, 0.05, Z + 0.02);
    } else {
      // listening: eyes shut, a very small mouth, big ears
      for (const q of [-1, 1]) line(arc(q * 0.46, 2.2, 0.28, 0.2, Math.PI * 1.1, Math.PI * 1.9), 0.07, q < 0 ? id.eyeL : id.eyeR);
      line([[-0.3, 1.12], [0.0, 1.05], [0.3, 1.13]], 0.065); line([[0.62, 2.62], [0.3, 2.72]], 0.05); line([[-0.62, 2.55], [-0.3, 2.6]], 0.05);
      g.sphere(0.12, { seg: 8, color: STONE2 }).scale(1, 0.8, 0.6).move(0, 1.62, Z);
      for (const q of [-1, 1]) g.group(() => { const e = arc(0, 0, 0.42, 0.62, 0, TAU, 14).slice(0, 14); g.plate(e, 0.3, { bevel: 0.1, crease: 40 }); g.tube(arc(0, 0.02, 0.24, 0.4, -1.9, 1.9, 9).map(([x, y]) => [x * (q > 0 ? 1 : -1), y, 0.17] as V3), 0.045, { sides: 5, color: DARK, kind: 'ink', line: 'thin' }); }).rotY(q * 0.5).move(q * 1.42, 1.95, 0.3);
      // a hand behind its ear
      g.group(() => { g.rod([1.5, 1.05, 0.1], [2.0, 1.75, 0.0], 0.17, { sides: 7, joint: id.arm }); g.group(() => { for (let i = 0; i < 4; i++) g.rod([0.02 * i, 0, 0.09 * i - 0.12], [-0.05 + 0.03 * i, 0.72 - 0.07 * Math.abs(i - 1.5), 0.17 * i - 0.25], 0.085, { sides: 6 }); g.box(0.24, 0.4, 0.5, { bevel: 0.09, smooth: true }).move(0, -0.28, 0); }, { joint: id.hand }).rotZ(0.32).move(2.02, 1.98, 0.02); });
    }
  });
  // moss hair: a mop that has grown for a hundred years
  g.group(() => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI - Math.PI / 2, x = Math.sin(a) * 1.05, y = 2.72 + Math.cos(a) * 0.42, q = 0.46 + 0.1 * hash3(i, s, 4); g.sheet(9, 4, (u, v) => { const b = u * TAU, e = Math.sin(v * Math.PI * 0.62), f = 1 + 0.12 * Math.sin(b * 5 + i); return [x + Math.cos(b) * q * e * f, y + Math.cos(v * Math.PI * 0.62) * 0.36 - 0.1, Math.sin(b) * q * 1.5 * e * f]; }, { closedU: true, color: mix(MOSS, '#8cc59b', 0.5 * hash3(i, 3, s)), kind: 'foliage', sway: 0.06 }).shade(0.4, 1); }
  }, { oneId: true, joint: id.hair });
  return g;
}

export class DoorStone {
  readonly body: Puppet<(typeof DOOR.names)[number]>;
  readonly pos = new Vector3(); yaw = 0;
  /** 1 = as she finds it: mouth wide open / hand behind the ear. 0 = at ease. */
  strain = 1; goal = 1;
  /** Wobble when something jolts it. */
  private wob = 0; private wobV = 0;
  air = 0; private airV = 0;
  /** Shakes the sleeping hand. */
  shake = 0;
  private t: number;
  constructor(word: number, readonly kind: 'mouth' | 'ear') { this.body = new Puppet(DOOR, doorModel(word, kind).bake()); this.t = kind === 'mouth' ? 0.4 : 2.2; }
  bump(k = 1): void { this.wobV += 1.6 * k; }
  hop(v = 4.6): void { if (this.air <= 0) this.airV = v; }
  update(dt: number): void {
    this.t += dt; const j = this.body.j, m = this.kind === 'mouth';
    this.strain = dt > 0 ? damp(this.strain, this.goal, 6, dt) : this.goal;
    if (dt > 0) { this.wobV += (-this.wob * 90 - this.wobV * 6) * dt; this.wob += this.wobV * dt; if (this.airV || this.air > 0) { this.airV -= 16 * dt; this.air += this.airV * dt; if (this.air <= 0) { this.air = 0; this.airV = 0; this.wobV += 1.4; } } }
    const s = this.strain, br = Math.sin(this.t * (m ? 5.5 : 1.3)) * (m ? 0.012 * s : 0.01);
    j.body.rz = this.wob * 0.12 + (m ? 0 : 0.07 * s); j.body.y = this.air; j.body.sy = 1 + br; j.hair.rz = -this.wob * 0.22; j.hair.y = Math.abs(this.wob) * 0.1;
    if (m) { j.jaw.y = (1 - s) * 1.02 + Math.max(0, br) * 2; j.lids.sx = j.lids.sy = Math.max(0.001, smoothstep(0.35, 0.7, s)); const o = Math.max(0.001, 1 - smoothstep(0.3, 0.6, s)); j.eyeL.sx = j.eyeL.sy = j.eyeR.sx = j.eyeR.sy = o; } else { j.arm.rz = (1 - s) * -1.5; j.hand.rz = (1 - s) * 0.5 + Math.sin(this.t * 32) * 0.4 * this.shake; }
    this.body.place(this.pos, this.yaw, 1);
  }
  dispose(): void { this.body.dispose(); }
}

// ------------------------------------------------------------------ stand-ins

/** The stone child that hugs everything. 90 cm, mostly head. Built hugging something at its own +X side. */
export function childModel(): Geo {
  const g = new Geo(81); g.paint({ word: CH_ALWAYS, kind: 'stone', color: '#e2d6bd', line: 'bold' });
  g.lathe([[0, 0], [0.27, 0.02], [0.33, 0.18], [0.3, 0.4], [0.24, 0.5], [0, 0.52]], { sides: 14 });
  g.sphere(0.36, { seg: 16 }).scale(1, 0.92, 0.95).move(0, 0.76, 0);
  // red bib, moss hair
  g.plate([[-0.2, 0.42], [0.2, 0.42], [0.17, 0.2], [0, 0.14], [-0.17, 0.2]], 0.03, { color: PIGMENT.persimmon, kind: 'cloth' }).move(0, 0.02, 0.33);
  g.sheet(16, 5, (u, v) => { const a = u * TAU, e = Math.sin(v * 1.42), q = 0.39 * (1 + 0.06 * Math.sin(a * 7) * v); return [Math.cos(a) * q * e, 0.79 + Math.cos(v * 1.42) * 0.38 - (Math.sin(a) > 0.2 ? 0 : 0.12 * v), Math.sin(a) * q * e]; }, { closedU: true, color: '#77b48c', kind: 'foliage' });
  // eyes shut, cheek against what it loves; arms around it
  for (const s of [-1, 1]) g.tube(Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (1.12 + 0.76 * (i / 5)); return [s * 0.13 + Math.cos(a) * 0.07, 0.72 + Math.sin(a) * 0.05, 0.352 - Math.abs(s * 0.13 + Math.cos(a) * 0.07) * 0.18] as V3; }), 0.014, { sides: 4, color: INK.sumi, kind: 'ink' });
  for (const s of [-1, 1]) g.sphere(0.05, { seg: 8, color: PIGMENT.plum }).scale(1, 0.7, 0.3).move(s * 0.22, 0.66, 0.29);
  for (const z of [0.2, -0.16]) g.tube([[0.18, 0.46, z], [0.4, 0.5, z * 1.7], [0.62, 0.52, z * 1.6]] as V3[], 0.07, { sides: 7 });
  return g;
}

/** The cat, asleep in a loaf. */
export function catModel(word: number): Geo {
  const g = new Geo(82), fur: Col = '#efe4cf', spot: Col = PIGMENT.persimmon; g.paint({ word, kind: 'matte', color: fur, line: 'bold' });
  g.group(() => {
    g.sphere(0.3, { seg: 16 }).scale(1.45, 0.86, 0.95).move(0, 0.24, 0).tint((x, y) => (y > 0.3 && noise2(x * 5, y * 4) > -0.1 ? spot : undefined));
    g.sphere(0.17, { seg: 14 }).scale(1.05, 0.92, 0.95).move(0.36, 0.27, 0.1).tint((x, y) => (y > 0.33 && x > 0.36 ? spot : undefined));
    for (const s of [-1, 1]) g.cone(0.055, 0.12, { sides: 5, color: s > 0 ? spot : fur }).rotZ(-0.3 * s).move(0.36 + s * 0.09, 0.4, 0.1);
    g.tube([[-0.38, 0.16, 0.05], [-0.4, 0.09, 0.24], [-0.16, 0.07, 0.34], [0.12, 0.07, 0.33]] as V3[], (t) => 0.055 - 0.015 * t, { sides: 7, color: spot });
  }, { oneId: true });
  for (const s of [-1, 1]) g.tube([[0.36 + s * 0.08 - 0.03, 0.27, 0.262], [0.36 + s * 0.08, 0.255, 0.268], [0.36 + s * 0.08 + 0.03, 0.27, 0.262]] as V3[], 0.009, { sides: 4, color: INK.sumi, kind: 'ink' });
  return g;
}
