/**
 * Cut: a flat paper puppet. A drawing in pieces, each piece on its own joint, all of them one draw call.
 *
 *   const cat = new Cut(NEKO, { word: ctx.ch('ねこ') });
 *   cat.set(-2, 0, 0); cat.show();
 *   cat.jaw = 1; cat.lean = 0.2; cat.look(1, 0);                // goals: springs do the rest
 *   cat.x += 0.02;                                             // moving it makes it walk, in its own way
 *   cat.update(dt);
 *
 * Whoever acts sets goals and moves x, y; everything else (steps, tail, ears, blinking, breathing) happens by itself.
 * There is no camera, no light and no browser in here: tools/theatre.mjs draws the same puppets as SVG.
 */
import { Vector3 } from 'three';
import type { WorldMaterialOptions } from '../../core/materials';
import { Puppet, Rig, type Joint } from '../../core/puppet';
import { Geo, type Col, type Kind, type V2, type V3 } from '../../kit/geo';
import { area } from './paper';

export interface Deco { p: readonly V2[]; c: Col; kind?: Kind }
export interface Piece {
  /** Joint name. */
  id: string;
  /** Parent joint; default: the root. */
  on?: string;
  /** Pivot, in the puppet's own metres (feet at 0, 0, facing right). */
  at?: V2;
  /** Layer: more = nearer to the viewer. One layer is 14 mm. */
  z?: number;
  p?: readonly V2[]; c?: Col; kind?: Kind;
  /** Painted on it. */
  deco?: readonly Deco[];
  /** Pieces with the same number melt into one outline where they overlap. */
  part?: 0 | 1 | 2 | 3;
  /** Folded away at rest (scale 0). */
  off?: boolean;
  /** Loose: swings when the puppet moves. freq, damping, answer to sideways and up-down speed changes. */
  swing?: readonly [freq: number, damping: number, gx: number, gy: number];
}
/** A place on the puppet where something can sit: joint, x, y, turn, size. */
export type Spot = readonly [on: string, x: number, y: number, turn?: number, size?: number];
export type Gait = 'pad' | 'walk' | 'stomp' | 'hop' | 'swim' | 'float' | 'roll' | 'waddle' | 'rock' | 'flow' | 'flap';
export interface CutDef {
  id: string;
  w: number; h: number;
  /** 1 = a cat. Who climbs on whom without a disaster. */
  mass: number;
  gait: Gait;
  /** Metres per second. */
  speed: number;
  /** Length of one step, hop or stroke of the fin. */
  stride: number;
  /** Rests this high above the floor (fish, ghost, moon). */
  hover?: number;
  pieces: readonly Piece[];
  /** Where eaten things go and other people's marks grow. */
  spots: Readonly<Record<string, Spot>>;
  /** Things have no face until something wakes them. */
  thing?: boolean;
  /** Moves limbs, tail, ears: writes into c.j. Runs every frame after the general part. */
  live?(c: Cut): void;
}

const T = 0.02, LAYER = 0.014;
/** One geometry for a drawing. */
export function cutGeometry(d: CutDef, rig: Rig, o: { word?: number; words?: Readonly<Record<string, number>>; line?: 'thin' | 'normal' | 'bold' | 'use'; block?: number; /** surface of everything that names none */ kind?: Kind } = {}): ReturnType<Geo['bake']> {
  const g = new Geo(7), block = 1 + ((o.block ?? hash(d.id)) % 62);
  const plain = o.kind ?? 'paper'; g.paint({ word: o.word ?? 63, line: o.line ?? 'bold', kind: plain });
  for (const q of d.pieces) {
    const z = (q.z ?? 0) * LAYER, id = block * 4 + (q.part ?? 0), joint = rig.id[q.id], word = o.words?.[q.id] ?? o.word ?? 63;
    if (q.p) g.plate(ccw(q.p), T, { color: q.c ?? '#fbf7ee', kind: q.kind ?? plain, id, joint, word }).move(0, 0, z);
    q.deco?.forEach((e, i) => { g.poly(ccw(e.p).map((v) => [v[0], v[1], z + T / 2 + 0.0022 * (i + 1)] as V3), { color: e.c, kind: e.kind ?? plain, id, joint, word }); });
  }
  return g.bake();
}
const ccw = (p: readonly V2[]): readonly V2[] => (area(p) < 0 ? [...p].reverse() : p);
const hash = (s: string): number => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

export function cutRig(d: CutDef): Rig {
  const by = new Map(d.pieces.map((q) => [q.id, q])), order: Piece[] = [], put = (q: Piece): void => {
    if (order.includes(q)) return;
    if (q.on) { const p = by.get(q.on); if (!p) throw new Error(`Cut ${d.id}: "${q.id}" hangs on "${q.on}", which does not exist`); put(p); }
    order.push(q);
  };
  d.pieces.forEach(put);
  return new Rig([['root', null, [0, 0, 0]], ...order.map((q) => [q.id, q.on ?? 'root', [q.at?.[0] ?? 0, q.at?.[1] ?? 0, (q.z ?? 0) * LAYER]] as const)]);
}

// sprung numbers
const TURN = 0, LEAN = 1, SQ = 2, SIZE = 3, JAW = 4, EYE = 5, LX = 6, LY = 7, JOY = 8, PUFF = 9, GHOST = 10, N = 11;
const FREQ = [13, 13, 19, 12, 22, 30, 14, 14, 24, 14, 8], DAMP = [0.72, 0.55, 0.42, 0.6, 0.62, 0.9, 0.9, 0.9, 0.9, 0.4, 1];
export interface Place { x: number; y: number; z: number; /** turn */ a: number; /** size, mirrored when negative */ sx: number; sy: number }

export class Cut {
  readonly puppet: Puppet;
  readonly j: Record<string, Joint>;
  /** Where its feet are, in metres of the stage (0, 0 = middle of the floor). Set by whoever acts; speed is measured. */
  x = 0; y = 0; z = 0;
  /** Seconds it has lived; everybody starts somewhere else, so nobody breathes in step. */
  t: number;
  /** Steps made. */
  ph = 0;
  /** 0 still .. 1 at full speed. */
  go = 0;
  vx = 0; vy = 0;
  /** Set when it borrows somebody else's way of moving. */
  gait: Gait;
  /** 1 = like stuffed: no breath, no blinking, no swinging. */
  stiff = 0;
  asleep = false;
  /** Pupils small and trembling. */
  scared = 0;
  /** Height added by an act: jumps, flying. */
  lift = 0;
  /** Turn added by an act (somersaults). */
  spin = 0;
  /** Blinks by itself. */
  blinks = true;
  /** Extra things an act writes into the joints, after everything else. */
  pose: ((c: Cut, dt: number) => void) | null = null;
  /** Is carried or rides: no steps. */
  carried = false;
  /** Sits on somebody: that one's spot takes it along (Show.update). sink = how far it has sunk in. */
  on: Cut | null = null; onSpot = 'seat'; sink = 0;
  private readonly g = new Float32Array(N);
  private readonly n = new Float32Array(N);
  private readonly v = new Float32Array(N);
  private readonly loose: { j: Joint; w: number; d: number; gx: number; gy: number; a: number; v: number }[] = [];
  private readonly offs: Joint[] = [];
  private lastX = 0; private lastY = 0; private ax = 0; private ay = 0;
  private blink = 0; private nextBlink = 2;
  private shown = false;
  readonly at = { x: 0, y: 0, z: 0 };
  /** Where 0, 0 of the stage is in the world. */
  base: { readonly x: number; readonly y: number; readonly z: number } = ZERO;

  constructor(readonly def: CutDef, o: { word?: number; words?: Readonly<Record<string, number>>; line?: 'thin' | 'normal' | 'bold' | 'use'; block?: number; kind?: Kind; material?: WorldMaterialOptions; /** the same drawing once more: shares the mesh */ like?: Cut } = {}) {
    const rig = o.like?.puppet.rig ?? cutRig(def);
    this.puppet = new Puppet(rig, o.like?.puppet.mesh.geometry ?? cutGeometry(def, rig, o), { ...o.material, double: true });
    this.j = this.puppet.j as Record<string, Joint>;
    for (const q of def.pieces) {
      if (q.off) this.offs.push(this.j[q.id]);
      if (q.swing) this.loose.push({ j: this.j[q.id], w: q.swing[0], d: q.swing[1], gx: q.swing[2], gy: q.swing[3], a: 0, v: 0 });
    }
    this.gait = def.gait;
    this.t = (hash(def.id) % 97) * 0.13;
    this.reset();
    this.puppet.visible = false;
  }

  // ───────────────────────── goals
  /** 1 looks right, -1 looks left. The paper turns on its stick. */
  get dir(): number { return this.g[TURN]; } set dir(v: number) { this.g[TURN] = v < 0 ? -1 : 1; }
  /** Radians, positive = leans the way it looks. */
  get lean(): number { return this.g[LEAN]; } set lean(v: number) { this.g[LEAN] = v; }
  /** -0.6 flat … 0 … 0.4 stretched. */
  get sq(): number { return this.g[SQ]; } set sq(v: number) { this.g[SQ] = v; }
  get size(): number { return this.g[SIZE]; } set size(v: number) { this.g[SIZE] = v; }
  /** 0 shut … 1 wide open. */
  get jaw(): number { return this.g[JAW]; } set jaw(v: number) { this.g[JAW] = v; }
  /** 0 shut … 1 open … 1.4 surprised. */
  get eye(): number { return this.g[EYE]; } set eye(v: number) { this.g[EYE] = v; }
  /** 0 … 1: eyes become two happy arcs. */
  get joy(): number { return this.g[JOY]; } set joy(v: number) { this.g[JOY] = v; }
  /** Swollen like a balloon, 0 … 1. */
  get puff(): number { return this.g[PUFF]; } set puff(v: number) { this.g[PUFF] = v; }
  /** Pupils: x = the way it faces, y up, -1 … 1. */
  look(x: number, y = 0): void { this.g[LX] = x; this.g[LY] = y; }
  /** Current value of the mouth, for things that should wait for it. */
  get jawNow(): number { return this.n[JAW]; }
  get turnNow(): number { return this.n[TURN]; }
  get sizeNow(): number { return this.n[SIZE]; }
  get puffNow(): number { return this.n[PUFF]; }
  /** A knock: -1 = pressed down, +1 = jumps up. */
  bump(k: number): void { this.v[SQ] += k * 7; }
  /** A knock from the side: it wobbles on its stick. */
  knock(k: number): void { this.v[LEAN] += k * 6; }

  /** Back to how it was cut out. */
  reset(): void {
    this.g.fill(0); this.g[TURN] = 1; this.g[SIZE] = 1; this.g[EYE] = this.def.thing ? 0 : 1;
    this.stiff = 0; this.asleep = false; this.scared = 0; this.lift = 0; this.spin = 0; this.carried = false; this.on = null; this.sink = 0; this.pose = null; this.gait = this.def.gait; this.blinks = true; this.ph = 0; this.go = 0; this.vx = this.vy = 0;
    this.snap();
  }
  /** Jump to the goals. */
  snap(): void { this.n.set(this.g); this.v.fill(0); for (const l of this.loose) { l.a = 0; l.v = 0; } this.lastX = this.x; this.lastY = this.y + this.lift; this.ax = this.ay = 0; }
  /** The size at once, without the spring. */
  snapSize(): void { this.n[SIZE] = this.g[SIZE]; this.v[SIZE] = 0; }
  set(x: number, y = 0, z = this.z): this { this.x = x; this.y = y; this.z = z; this.lastX = x; this.lastY = y + this.lift; this.vx = this.vy = 0; return this; }
  show(on = true): this { this.shown = on; this.puppet.visible = on; return this; }
  hide(): this { return this.show(false); }
  get visible(): boolean { return this.shown; }
  /** Does it face that way? Turns if not. */
  faceTo(x: number): void { if (Math.abs(x - this.x) > 0.05) this.dir = x > this.x ? 1 : -1; }

  update(dt: number): void {
    if (!this.shown) return;
    const { g, n, v, j, def } = this;
    if (dt > 0) {
      const steps = Math.min(5, Math.ceil(dt / 0.012)), h = dt / steps;
      for (let i = 0; i < N; i++) { const w = FREQ[i], w2 = w * w, z = 2 * DAMP[i] * w; for (let s = 0; s < steps; s++) { v[i] = (v[i] + (g[i] - n[i]) * w2 * h) / (1 + z * h); n[i] += v[i] * h; } }
      const Y = this.y + this.lift, vx = (this.x - this.lastX) / dt, vy = (Y - this.lastY) / dt, k = 1 - Math.exp(-dt * 26);
      this.lastX = this.x; this.lastY = Y;
      const ox = this.vx, oy = this.vy; this.vx += (vx - ox) * k; this.vy += (vy - oy) * k;
      this.ax = (this.vx - ox) / dt; this.ay = (this.vy - oy) / dt;
      this.t += dt;
      const want = this.carried ? 0 : Math.min(1, Math.abs(this.vx) / (def.speed * 0.8));
      this.go += (want - this.go) * (1 - Math.exp(-dt * 14));
      if (!this.carried) this.ph += (Math.abs(this.vx) * dt) / (def.stride * n[SIZE]);
      if (this.blinks && !this.stiff) { this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = 1.4 + 2.8 * frac(this.t * 7.13); } }
      this.blink = Math.max(0, this.blink - dt * 7);
    }
    for (const q of this.puppet.list) q.zero();
    // the whole sheet
    const life = 1 - this.stiff, size = n[SIZE] * (1 + 0.28 * n[PUFF]), sq = n[SQ] + Math.sin(this.t * 2.3) * 0.010 * life, r = j.root, turn = n[TURN], k = Math.abs(turn) < 0.06 ? 0.06 * Math.sign(turn || 1) : turn;
    r.sx = k * size * (1 - sq * 0.55); r.sy = size * (1 + sq);
    r.rz = -n[LEAN] * Math.sign(k);
    this.steps(r, life);
    r.rz += this.spin;
    // face
    const f = j.face; if (f) { f.x = n[LX] * 0.045; f.y = n[LY] * 0.035; }
    const joy = n[JOY], shut = this.asleep ? 1 : 0, open = Math.max(0.02, n[EYE] * (1 - Math.sin(Math.min(1, this.blink) * Math.PI) * 0.95 * life)), arcs = Math.max(joy, shut);
    if (j.eyes) { const e = arcs > 0.5 ? 0 : 1; j.eyes.sy = open * e; j.eyes.sx = e * (n[EYE] > 1 ? 1 + (n[EYE] - 1) * 0.6 : Math.min(1, n[EYE] * 3)); }
    if (j.pupils) { const e = arcs > 0.5 ? 0 : 1, s = 1 - this.scared * 0.45; j.pupils.sx = e * s * Math.min(1, n[EYE] * 3); j.pupils.sy = open * e * s; j.pupils.x = n[LX] * 0.03 + this.scared * Math.sin(this.t * 41) * 0.008; j.pupils.y = n[LY] * 0.028; }
    if (j.arcs) { const e = arcs > 0.5 ? 1 : 0; j.arcs.sx = e; j.arcs.sy = shut ? -e : e; }
    if (j.mouth) { const m = Math.max(0, n[JAW]); j.mouth.sx = m < 0.03 ? 0 : 0.35 + 0.65 * m; j.mouth.sy = m < 0.03 ? 0 : m; }
    for (const o of this.offs) { o.sx = 0; o.sy = 0; }
    // loose parts
    const ax = this.ax * Math.sign(k), ay = this.ay;
    for (const l of this.loose) {
      if (dt > 0) { const a = Math.max(-26, Math.min(26, ax)) * l.gx + Math.max(-30, Math.min(30, ay)) * l.gy, w2 = l.w * l.w, m = Math.min(4, Math.ceil(dt / 0.014)), h = dt / m; for (let i = 0; i < m; i++) { l.v = (l.v + (a - l.a) * w2 * h) / (1 + 2 * l.d * l.w * h); l.a += l.v * h; } }
      l.j.rz += Math.max(-1.1, Math.min(1.1, l.a)) * life;
    }
    def.live?.(this);
    this.pose?.(this, dt);
    this.at.x = this.base.x + this.x; this.at.y = this.base.y + this.y + this.lift; this.at.z = this.base.z + this.z;
    this.puppet.place(this.at, 0, 1);
  }
  /** How it moves over the floor: the whole sheet. Legs are its own business (live). */
  private steps(r: Joint, life: number): void {
    const go = this.go * life, a = this.ph * Math.PI, s = Math.sin(a), t = this.t, d = this.def;
    switch (this.gait) {
      case 'pad': r.y += Math.abs(s) * 0.05 * go; r.rz += Math.sin(a * 0.5) * 0.035 * go; break;
      case 'walk': r.y += Math.abs(s) * 0.07 * go; r.rz += Math.sin(a) * 0.055 * go; break;
      case 'stomp': r.y += Math.abs(s) * 0.05 * go; r.rz += Math.sin(a) * 0.085 * go; r.sy *= 1 - (1 - Math.abs(s)) * 0.03 * go; break;
      case 'hop': { const q = frac(this.ph), h = 4 * q * (1 - q); r.y += h * 0.34 * go; r.sy *= 1 + (h - 0.45) * 0.16 * go; r.sx *= 1 - (h - 0.45) * 0.10 * go; r.rz += (0.5 - q) * 0.16 * go * Math.sign(this.vx || 1); break; }
      case 'swim': r.y += Math.sin(t * 2.1) * 0.035 * life + Math.sin(a * 0.5) * 0.06 * go; r.rz += Math.sin(t * 1.7) * 0.03 * life + Math.sin(a) * 0.05 * go; break;
      case 'float': r.y += Math.sin(t * 1.5) * 0.05 * life; r.rz += Math.sin(t * 1.1) * 0.03 * life - this.vx * 0.05; break;
      case 'roll': { const b = this.j.body ?? r; this.roll += (this.vx / (d.h * 0.46 * Math.max(0.2, this.n[SIZE]))) * this.dtSeen(); if (go < 0.08) this.roll += (Math.round(this.roll / TAU) * TAU - this.roll) * 0.14; b.rz -= this.roll * Math.sign(this.n[TURN] || 1); break; }
      case 'waddle': { r.rz += s * 0.12 * go; r.y += Math.abs(s) * 0.045 * go; break; }
      case 'rock': r.rz += Math.sin(t * 1.4) * 0.045 * life + s * 0.09 * go; r.y += Math.sin(t * 1.9) * 0.025 * life; break;
      case 'flow': r.sx *= 1 + s * 0.06 * go; r.y += Math.abs(s) * 0.03 * go; break;
      case 'flap': r.y += (0.10 + Math.sin(t * 9) * 0.05) * Math.max(go, 0.25) * life; r.rz += Math.sin(t * 2.3) * 0.05 * life; break;
    }
  }
  private roll = 0;
  private seen = 0;
  private dtSeen(): number { const d = Math.min(0.05, this.t - this.seen); this.seen = this.t; return d > 0 ? d : 0; }

  /** Where one of its spots is right now, with turn and size, for things that sit on it. */
  spot(name: string, out: Place): Place {
    const s = this.def.spots[name] ?? this.def.spots.back ?? (['root', 0, this.def.h * 0.6] as Spot), P = this.puppet;
    q3[0] = s[1]; q3[1] = s[2]; P.point(s[0], q3, O); q3[0] = s[1] + 0.1; P.point(s[0], q3, X); q3[0] = s[1]; q3[1] = s[2] + 0.1; P.point(s[0], q3, Y);
    const ex = (X.x - O.x) * 10, ey = (X.y - O.y) * 10, fx = (Y.x - O.x) * 10, fy = (Y.y - O.y) * 10, det = ex * fy - ey * fx, k = s[4] ?? 1;
    out.x = O.x; out.y = O.y; out.z = O.z; out.a = Math.atan2(-fx, fy) + (s[3] ?? 0) * Math.sign(det || 1); out.sx = Math.hypot(ex, ey) * Math.sign(det || 1) * k; out.sy = Math.hypot(fx, fy) * k;
    return out;
  }
  dispose(): void { this.puppet.dispose(); }
}
const O = new Vector3(), X = new Vector3(), Y = new Vector3(), TAU = Math.PI * 2;
const ZERO = { x: 0, y: 0, z: 0 };
const q3: [number, number, number] = [0, 0, 0];
export const frac = (x: number): number => x - Math.floor(x);
