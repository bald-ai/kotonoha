/**
 * Small wooden plates on a stick, one sign each: that is how everything is written in this wood, and how it is put right.
 *
 *   const p = new Plates(ctx, { signs, word, max: 100 });
 *   const note = p.row({ id: 'note', text: 'かたさの たなか', at: [5, 1.4, 0], size: 0.4 });    // a space = a wider gap
 *   p.taken = (row, i) => …                 // somebody has clicked plate i
 *   p.drop(note, i)                         // it jumps off its hook, lies there for a moment, and hops back. The word closes up meanwhile
 *   const n = p.free(note, i)               // it comes off for good: loose plate n, p.fly(n, x, y, z) … or set p.loose[n].goal in every frame, and it follows
 *   note.text                               // what the row says now
 *   { empty: [0] }                          // hooks that wait for a plate: p.fill(row, i, sign, n) hangs loose plate n there
 *
 *   p.turn(note, true)                      // they hang with their backs to us; p.turn(note, false): clack, clack, clack, one after the other
 *   p.breathe(row)                          // the empty places move once: something belongs here
 *
 * One drawing for all plates that hang, one for the loose ones (they move all the time), one for all sticks, the signs are in the sheet of the place. Whoever hangs still costs nothing.
 */
import { Vector3, type InstancedBufferAttribute, type InstancedMesh } from 'three';
import type { Interactable } from '../core/interact';
import type { SceneCtx } from '../core/scene';
import type { InkGlyphs } from '../ink';
import type { Geo, V2, V3 } from '../kit/geo';

/** Width and height of a plate, in sizes of its sign. */
const W = 1.10, H = 1.22, GAP = 0.42, AWAY = 1.9;
/** Seconds: falls, lies, hops back. */
const FALL = 0.42, BACK = 0.36;

export interface RowDef {
  id: string; text: string;
  /** Middle of the row. */ at: V3;
  size?: number; yaw?: number;
  /** Two thin legs to the ground, this long. */ legs?: number;
  /** Height of the ground below it, for plates that fall. */ floor?: number;
  /** Places (counted in the whole row, spaces left out) that are a bare hook. */ empty?: readonly number[];
  /** No stick: they hang on something that is already there. */ bare?: boolean;
  /** Can its plates be taken now? */ when?: () => boolean;
  /** 0 = not there yet. */ shown?: number;
  /** What she knows of the writing is shown below it, not above: there stands the thing it belongs to. */ under?: boolean;
  /** The pointer on a plate: this is what the card says something about. Default: the word as it stands. */ priority?: number;
}
export class Slot {
  on: boolean; hop = -1; k = 1; x = 0; v = 0; a = 0; w = 0; readonly pos = new Vector3(); hit: Interactable | null = null; read = ''; hollow = -1; /** a plate with nothing on it */ blank = false; /** half turns: 0 = one can read it, 1 = its back */ turn = 0;
  constructor(public c: string, readonly plate: number, readonly glyph: number, public gap: boolean, readonly hook: boolean, on: boolean) { this.on = on; this.k = on ? 1 : 0; }
}
export class Row {
  readonly slots: Slot[] = []; shown: number; show: number; awake = 2; readonly stick: number; /** pushes and pulls it, metres */ readonly off = new Vector3(); readonly size: number; readonly mid = new Vector3(); back = false; since = 9; breath = 0;
  constructor(readonly def: RowDef, stick: number) { this.size = def.size ?? 0.42; this.show = this.shown = def.shown ?? 1; this.stick = stick; this.mid.set(...def.at); }
  /** What it says now, a space where two words meet. */
  get text(): string { let t = ''; for (const s of this.slots) { if (s.gap && t) t += ' '; if (s.on && s.hop < 0 && !s.blank) t += s.c; } return t.trim(); }
  /** The same without the space. */
  get word(): string { let t = ''; for (const s of this.slots) if (s.on && s.hop < 0) t += s.c; return t; }
  index(c: string): number { return this.slots.findIndex((s) => s.on && s.c === c); }
  wake(): void { this.awake = 2.5; }
}
/** A plate that belongs to no word any more. */
export class Loose {
  used = false; k = 0; readonly from = new Vector3(); readonly goal = new Vector3(); readonly pos = new Vector3(); t = 0; time = 0; high = 0.6; size = 0.4; sizeTo = 0.2; yaw = 0; a = 0; w = 0; turns = 0; arrived: (() => void) | null = null;
  constructor(readonly plate: number, readonly glyph: number) {}
}

const M = new Float32Array(16), SPOT = new Float32Array(8);
/** Turned by yaw, leaning back by lean, rolled by roll; scaled by s: into M, and the sign in front of it into SPOT. */
function lay(x: number, y: number, z: number, s: number, yaw: number, lean: number, roll: number): void {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(-lean), sx = Math.sin(-lean), cz = Math.cos(roll), sz = Math.sin(roll);
  const a = cy * cz + sy * sx * sz, b = -cy * sz + sy * sx * cz, c = sy * cx, d = cx * sz, e = cx * cz, f = -sx, g = -sy * cz + cy * sx * sz, h = sy * sz + cy * sx * cz, k = cy * cx;
  M[0] = a * s; M[1] = d * s; M[2] = g * s; M[3] = 0; M[4] = b * s; M[5] = e * s; M[6] = h * s; M[7] = 0; M[8] = c * s; M[9] = f * s; M[10] = k * s; M[11] = 0; M[12] = x; M[13] = y; M[14] = z; M[15] = 1;
  const hy = yaw / 2, hx = -lean / 2, hz = roll / 2, Cy = Math.cos(hy), Sy = Math.sin(hy), Cx = Math.cos(hx), Sx = Math.sin(hx), Cz = Math.cos(hz), Sz = Math.sin(hz);
  const o = 0.062 * s, low = -0.03 * s; SPOT[0] = x + c * o + b * low; SPOT[1] = y + f * o + e * low; SPOT[2] = z + k * o + h * low; SPOT[3] = s * 0.86;
  SPOT[4] = Cy * Sx * Cz + Sy * Cx * Sz; SPOT[5] = Sy * Cx * Cz - Cy * Sx * Sz; SPOT[6] = Cy * Cx * Sz - Sy * Sx * Cz; SPOT[7] = Cy * Cx * Cz + Sy * Sx * Sz;
}

export class Plates {
  readonly rows: Row[] = []; readonly loose: Loose[] = []; readonly mesh: InstancedMesh; readonly free_: InstancedMesh; readonly sticks: InstancedMesh;
  /** The hollow where a plate is missing. */ readonly hollows: InstancedMesh;
  /** A plate was clicked. */
  taken: (row: Row, i: number) => void = () => { /* nobody */ };
  /** An empty hook was clicked. */
  hooked: (row: Row, i: number) => void = () => { /* nobody */ };
  private n = 0; private sn = 0; private hn = 0; private readonly signs: InkGlyphs;
  constructor(readonly ctx: SceneCtx, readonly o: { signs: InkGlyphs; word: number; max: number; loose?: number }) {
    this.signs = o.signs; const N = o.max, L = o.loose ?? 12, away = { at: [0, -40, 0] as V3 };
    // a plate: five corners, like the ones people hang up at shrines, with a loop of string
    const board = (seed: number): Geo => { const g = ctx.geo(seed), w = W / 2, h = H / 2, face: V2[] = [[-w * 0.94, -h], [w * 0.94, -h], [w * 0.94, h * 0.70], [0, h], [-w * 0.94, h * 0.70]];
    g.group(() => { g.plate(face, 0.085, { bevel: 0.018, crease: 30 }); g.tube([[-0.07, h * 0.80, 0.0], [-0.05, h + 0.11, 0], [0.05, h + 0.11, 0], [0.07, h * 0.80, 0]], 0.018, { sides: 4, color: '#c8472e', line: 'thin' }); }, { kind: 'paper', color: '#f0d9a8', word: o.word, line: 'normal', oneId: true }); return g; };
    this.mesh = ctx.instances(board(301), Array.from({ length: N }, () => away), { shadow: false }); this.mesh.frustumCulled = false; this.mesh.name = 'plates';
    this.free_ = ctx.instances(board(303), Array.from({ length: L }, () => away), { shadow: false, live: true }); this.free_.frustumCulled = false; this.free_.name = 'loose plates';
    { const h = ctx.geo(304), f = (k: number): V2[] => { const w = (W / 2) * k, t = (H / 2) * k; return [[-w * 0.94, -t], [w * 0.94, -t], [w * 0.94, t * 0.70], [0, t], [-w * 0.94, t * 0.70]]; }; h.plate(f(1.0), 0.02, { kind: 'paper', color: '#e9cf9c', word: o.word, line: 'use', bevel: 0.004 }).move(0, 0, -0.02); h.group(() => { h.tube([[0, H * 0.36, -0.01], [0, H * 0.36, 0.09], [0, H * 0.43, 0.115]], 0.020, { sides: 5 }); }, { kind: 'metal', color: '#c9a45a', word: o.word, line: 'normal' });
      this.hollows = ctx.instances(h, Array.from({ length: 6 }, () => away), { shadow: false, live: true }); this.hollows.frustumCulled = false; this.hollows.name = 'hollows'; }
    const q = ctx.geo(302); q.cyl(0.5, 0.42, 1, { sides: 6, kind: 'wood', color: '#8f9a4e', word: o.word, line: 'thin' }); this.sticks = ctx.instances(q, Array.from({ length: 72 }, () => away), { shadow: false }); this.sticks.frustumCulled = false; this.sticks.name = 'sticks';
    for (let i = 0; i < L; i++) this.loose.push(new Loose(i, this.signs.add('た', { position: [0, -40, 0], size: 0.3, style: 'ink', wet: 0, opacity: 0 })));
    ctx.onUpdate((dt) => this.update(dt));
  }

  row(def: RowDef): Row {
    const r = new Row(def, this.sn); this.sn += def.legs ? 3 : 1; let gap = false, i = 0; const empty = def.empty ?? [];
    for (const c of def.text) {
      if (c === ' ') { gap = true; continue; }
      const hook = empty.includes(i), s = new Slot(c, this.n++, this.signs.add(c, { position: [0, -40, 0], size: r.size, style: 'ink', wet: 0.1, hand: i % 2 }), gap, hook, !hook); gap = false; if (hook) s.hollow = this.hn++; r.slots.push(s); const at = i++;
      s.hit = this.ctx.interact({ id: `plate:${def.id}/${at}`, at: { pos: s.pos }, lift: 0, r: r.size * 0.66, remote: true, quiet: true, priority: def.priority ?? 0.35, under: def.under, sign: '', when: () => r.show > 0.5 && (s.on ? s.hop < 0 : s.hook) && (def.when?.() ?? true), use: () => { if (s.on) this.taken(r, at); else this.hooked(r, at); } });
    }
    this.rows.push(r); this.settle(r); return r;
  }
  /** Another word on the same stick (as long as there are plates enough). A space = a wider gap. */
  write(r: Row, text: string): void { let gap = false, i = 0; for (const c of text) { if (c === ' ') { gap = true; continue; } const s = r.slots[i++]; if (!s) break; s.c = c; s.gap = gap; gap = false; s.on = true; s.hop = -1; s.blank = false; this.signs.setChar(s.glyph, c); } for (; i < r.slots.length; i++) r.slots[i].on = false; this.settle(r); }
  /** One plate, and nothing stands on it. */
  blank(r: Row): void { this.write(r, r.slots[0].c); r.slots[0].blank = true; r.wake(); this.reads(r); this.pose(r); }
  /** What one is asked about is as light as paper; what looks away sinks into the dusk. */
  private tone(s: Slot): void { const a = this.mesh.geometry.getAttribute('iaux') as InstancedBufferAttribute, k = s.turn > 0.5 ? 88 : 140; if (a.getZ(s.plate) !== k) { a.setZ(s.plate, k); a.needsUpdate = true; } }
  /** Shows its back, or its face again. */
  turn(r: Row, back: boolean, delay = 0): void { if (r.back === back) return; r.back = back; r.since = -delay; r.wake(); r.awake += delay; }
  breathe(r: Row): void { r.breath = 1; r.wake(); }
  /** Everything at once where it belongs. */
  settle(r: Row): void { for (const s of r.slots) { s.turn = r.back ? 1 : 0; this.tone(s); } this.target(r); for (const s of r.slots) { s.x = this.want[s.plate]; s.v = s.a = s.w = 0; s.k = s.on || s.hook ? 1 : 0; s.hop = -1; } r.shown = r.show; r.wake(); this.reads(r); this.pose(r); this.send(); }
  private readonly want: Record<number, number> = {};
  /** Where each of its plates wants to hang, metres from the middle. */
  private target(r: Row): number { const w = r.size * W * 1.04; let x = 0, first = true; for (const s of r.slots) { const here = (s.on && !this.off(s)) || (s.hook && !s.on); if (!here) { this.want[s.plate] = x; continue; } if (s.gap && !first) x += r.size * GAP; this.want[s.plate] = x + w / 2; x += w; first = false; } for (const s of r.slots) this.want[s.plate] -= x / 2; return x; }
  /** It has jumped off and is not back yet. */
  private off(s: Slot): boolean { return s.hop > 0.04 && s.hop < AWAY - BACK * 0.55; }
  private reads(r: Row): void { const t = r.text; for (const s of r.slots) if (s.hit) s.hit.def.sign = t; }

  /** Off its hook, on the ground, and back again. */
  drop(r: Row, i: number): void { const s = r.slots[i]; if (!s.on || s.hop >= 0) return; s.hop = 0; r.wake(); this.reads(r); this.nudge(r, i, 1); }
  /** It is gone from this word. Returns the number of the loose plate it has become. */
  free(r: Row, i: number): number { const s = r.slots[i]; s.on = false; s.hop = -1; r.wake(); this.reads(r); this.nudge(r, i, 1.3); return this.spawn(s.c, s.pos, r.size, r.def.yaw ?? 0); }
  spawn(c: string, at: { x: number; y: number; z: number }, size: number, yaw = 0): number { let n = this.loose.findIndex((l) => !l.used); if (n < 0) n = 0; const l = this.loose[n]; l.used = true; l.k = 1; l.pos.set(at.x, at.y, at.z); l.from.copy(l.pos); l.goal.copy(l.pos); l.t = 1; l.time = 1; l.size = l.sizeTo = size; l.yaw = yaw; l.a = l.w = 0; this.signs.setChar(l.glyph, c); this.signs.setOpacity(l.glyph, 1); return n; }
  /** Loose plate n flies there. */
  fly(n: number, x: number, y: number, z: number, o: { seconds?: number; size?: number; high?: number; turns?: number; then?: () => void } = {}): void { const l = this.loose[n]; l.from.copy(l.pos); l.goal.set(x, y, z); l.t = 0; l.time = o.seconds ?? 0.6; l.high = o.high ?? 0.7; l.sizeTo = o.size ?? l.size; l.turns = o.turns ?? 1; l.arrived = o.then ?? null; }
  gone(n: number): void { const l = this.loose[n]; l.used = false; l.k = 0; l.pos.set(0, -40, 0); this.signs.setOpacity(l.glyph, 0); lay(0, -40, 0, 0.001, 0, 0, 0); this.hold(l); }
  /** A bare hook gets a plate. */
  fill(r: Row, i: number, c: string): void { const s = r.slots[i]; s.c = c; this.signs.setChar(s.glyph, c); s.on = true; s.k = 1; s.w = 3.5; s.hop = -1; r.wake(); this.reads(r); this.nudge(r, i, 1.2); }
  /** … and loses it again. */
  empty(r: Row, i: number): void { const s = r.slots[i]; s.on = false; r.wake(); this.reads(r); }
  /** Everybody next to it swings. */
  nudge(r: Row, i: number, k = 1): void { r.slots.forEach((s, j) => { const d = j - i; if (d) s.w += (d > 0 ? 1 : -1) * k * 3.2 / Math.abs(d); }); }
  shake(r: Row, k = 1): void { r.slots.forEach((s, j) => { s.w += (j % 2 ? 1 : -1) * 4 * k; }); r.wake(); }

  private dirty = false;
  private put(plate: number, glyph: number): void { (this.mesh.instanceMatrix.array as Float32Array).set(M, plate * 16); this.signs.put(glyph, SPOT); this.dirty = true; }
  private hold(l: Loose): void { (this.free_.instanceMatrix.array as Float32Array).set(M, l.plate * 16); this.signs.put(l.glyph, SPOT); }
  private stick(i: number, x: number, y: number, z: number, len: number, thick: number, yaw: number, flat: boolean): void {
    const a = this.sticks.instanceMatrix.array as Float32Array, o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw); a.fill(0, o, o + 16); a[o + 15] = 1;
    if (flat) { a[o] = 0; a[o + 1] = -thick; a[o + 4] = c * len; a[o + 6] = -s * len; a[o + 8] = s * thick; a[o + 10] = c * thick; } else { a[o] = c * thick; a[o + 2] = -s * thick; a[o + 5] = len; a[o + 8] = s * thick; a[o + 10] = c * thick; }
    a[o + 12] = x; a[o + 13] = y; a[o + 14] = z;
  }
  private pose(r: Row): void {
    const { size: S, def } = r, yaw = def.yaw ?? 0, c = Math.cos(yaw), q = Math.sin(yaw), k = r.shown, X = def.at[0] + r.off.x, Y = def.at[1] + r.off.y - (1 - k) * 0.25, Z = def.at[2] + r.off.z, floor = def.floor ?? 0; let x0 = 1e9, x1 = -1e9;
    r.mid.set(X, Y, Z);
    for (const s of r.slots) {
      const hx = X + c * s.x, hz = Z - q * s.x; let px = hx, py = Y, pz = hz, lean = 0, roll = s.a, size = S * k * (s.on ? s.k : s.hook ? 0 : s.k);
      if (s.hop >= 0) { // it falls in front of the row, lies there and looks up, hops back
        const t = s.hop, u = t < FALL ? t / FALL : t > AWAY - BACK ? Math.max(0, (AWAY - t) / BACK) : 1, e = u * u, gy = floor + S * 0.34, up = t > AWAY - BACK ? 0.55 : 0.18;
        px += q * S * 1.1 * u; pz += c * S * 1.1 * u; py = Y + (gy - Y) * e + Math.sin(u * Math.PI) * up * S * 1.4; lean = 0.95 * u + (u >= 1 ? 0.05 * Math.sin(t * 31) * Math.exp(-(t - FALL) * 4) : 0); roll += (t < FALL ? 0.25 : 0.12) * Math.sin(t * 9) * u; if (t > 1.05 && t < 1.4) py += Math.abs(Math.sin((t - 1.05) * 18)) * 0.03; size = S * k;
      } else px += Math.sin(s.a) * 0.55 * S * c;
      s.pos.set(hx, Y, hz); if (s.on || s.hook) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); }
      if (size < 0.004) { lay(0, -40, 0, 0.001, 0, 0, 0); this.put(s.plate, s.glyph); continue; }
      lay(px, py, pz, size, yaw + s.turn * Math.PI, lean, roll); if (s.turn > 0.5 || s.blank) SPOT[1] = -40; this.put(s.plate, s.glyph);
    }
    for (const s of r.slots) if (s.hook && s.hollow >= 0) { const on = !s.on && k > 0.05; lay(on ? X + c * s.x : 0, on ? Y : -40, on ? Z - q * s.x : 0, S * k * (1 + 0.16 * Math.sin(r.breath * Math.PI)), yaw, 0, 0); (this.hollows.instanceMatrix.array as Float32Array).set(M, s.hollow * 16); }
    const bar = Y + S * (H / 2 + 0.10), len = Math.max(0.01, x1 - x0 + S * 1.55) * (k > 0.02 && !def.bare ? k : 0.001), m = (x0 + x1) / 2, bx = X + c * m, bz = Z - q * m, th = S * 0.10 + 0.012, B = -0.02;
    this.stick(r.stick, bx - (c * len) / 2 + q * B, k > 0.02 && !def.bare ? bar : -40, bz + (q * len) / 2 + c * B, len, th, yaw, true);
    if (def.legs) for (const e of [-1, 1]) { const l = e * (len / 2 - S * 0.16); this.stick(r.stick + (e < 0 ? 1 : 2), bx + c * l + q * B, k > 0.02 ? floor : -40, bz - q * l + c * B, Math.max(0.01, (bar - floor + S * 0.16) * k), th * 1.1, yaw, false); }
  }
  private send(): void { this.mesh.instanceMatrix.needsUpdate = true; this.sticks.instanceMatrix.needsUpdate = true; this.dirty = false; }

  private update(dt: number): void {
    const h = Math.min(dt, 0.033); let any = false;
    for (const r of this.rows) {
      if (r.shown !== r.show) { r.shown += (r.show - r.shown) * (1 - Math.exp(-9 * dt)); if (Math.abs(r.shown - r.show) < 0.004) r.shown = r.show; r.wake(); }
      if (r.awake <= 0) continue; r.awake -= dt; any = true; this.target(r); let busy = false; r.since += dt; if (r.breath > 0) { r.breath = Math.max(0, r.breath - dt * 0.9); busy = true; }
      for (let j = 0; j < r.slots.length; j++) { const s = r.slots[j], goal = r.back ? 1 : 0; if (s.turn === goal || r.since < j * 0.09) continue; const was = s.turn; s.turn += (goal - s.turn) * (1 - Math.exp(-13 * dt)); if (Math.abs(goal - s.turn) < 0.006) s.turn = goal; if ((was - 0.5) * (s.turn - 0.5) <= 0) { s.w += 3; this.tone(s); this.clack(r, j); } }
      for (const s of r.slots) {
        if (s.hop >= 0) { s.hop += dt; busy = true; if (s.hop >= AWAY) { s.hop = -1; s.w += 5; this.landed(r, r.slots.indexOf(s)); this.reads(r); } }
        const w = this.want[s.plate], F = 190, D = 17; s.v += ((w - s.x) * F - s.v * D) * h; s.x += s.v * h; s.w += (-s.a * 150 - s.w * 5.5 - s.v * 5) * h; s.a += s.w * h; if (s.a > 0.6) s.a = 0.6; else if (s.a < -0.6) s.a = -0.6;
        const k = s.on ? 1 : 0; if (s.k !== k) s.k = k;
      }
      if (busy) r.awake = Math.max(r.awake, 1.6); this.pose(r);
    }
    for (let i = 0; i < this.loose.length; i++) {
      const l = this.loose[i]; if (!l.used) continue;
      if (l.t < 1) { l.t = Math.min(1, l.t + dt / l.time); const e = l.t * l.t * (3 - 2 * l.t); l.pos.lerpVectors(l.from, l.goal, e); l.pos.y += Math.sin(l.t * Math.PI) * l.high; l.size += (l.sizeTo - l.size) * (1 - Math.exp(-7 * dt)); l.a = l.turns * 6.2832 * (1 - (1 - l.t) * (1 - l.t)); if (l.t >= 1) { l.a = 0; l.w = 2; const f = l.arrived; l.arrived = null; f?.(); } if (!l.used) continue; }
      else { l.w += (-l.a * 120 - l.w * 4.5) * h; l.a += l.w * h; l.size += (l.sizeTo - l.size) * (1 - Math.exp(-9 * dt)); }
      lay(l.pos.x, l.pos.y, l.pos.z, l.size, l.yaw, 0, l.a); this.hold(l);
    }
    if (any || this.dirty) this.send();
  }
  /** A plate has turned round. */
  clack: (row: Row, i: number) => void = () => { /* clack */ };
  /** A plate is back on its hook. */
  landed: (row: Row, i: number) => void = () => { /* tok */ };
}
