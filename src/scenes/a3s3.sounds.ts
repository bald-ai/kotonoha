/**
 * III-3: sounds that can be carried. A sound with a small ッ happens once; the ッ is a hook that waits for a partner. Two of the same catch each other,
 * the hooks vanish, and the sound goes on and on: ワンッ + ワンッ = ワンワン. (True for hundreds of Japanese words.) She holds at most one word; a second
 * sound of another kind knocks it out of her arms. This file knows how words look, fly, join and sit in a socket, and what comes out of the machine
 * while they run. What it means for the story: a3s3.play.ts.
 */
import { Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import type { Courier } from '../chars';
import type { Karel, Socket, Sound as Four } from '../chars/karel';
import type { Machine } from './a3s3.machine';
import { layout, TINT, type Letters, type Sound } from './a3s3.shapes';

export type S = Four | 'ドキ';
/** Height of a letter that she carries. */
export const HELD = 0.44;
export type Where = Socket | '心';
type State = 'off' | 'snow' | 'air' | 'hand' | 'plug';
const v = new Vector3(), w3 = new Vector3(), q = new Quaternion(), qz = new Quaternion(), Z = new Vector3(0, 0, 1), L3: [number, number, number] = [0, 0, 1];

/** One word made of wood. */
export class Word {
  s: S = 'ワン'; two = false; state: State = 'off'; slot: Where | null = null;
  readonly pos = new Vector3(); size = 0.3; roll = 0; lean = 0; /** 0 = in a row, 1 = two and two */ plug = 0; /** 0 = whole, up to 1 = trembles */ shake = 0; /** the hook gets smaller as it catches */ hook = 1; squash = 0; t = 0; glow = 1; yaw = 0;
}
type Mode = 'toss' | 'turn' | 'wink' | 'ray' | 'rattle' | 'rise';
interface Fly { on: boolean; c: string; tint: V3; mode: Mode; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; size: number; a: number; r: number; flat: boolean; spin: number; o: Vector3 | null; of: Where | 'jaw' | null }

export class Sounds {
  readonly words: Word[] = Array.from({ length: 9 }, () => new Word());
  held: Word | null = null;
  readonly plug: Record<Where, Word | null> = { 手: null, 目: null, 口: null, 心: null };
  private readonly fly: Fly[] = Array.from({ length: 44 }, () => ({ on: false, c: 'ワ', tint: TINT.ワン, mode: 'toss' as Mode, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, size: 0.5, a: 0, r: 0, flat: false, spin: 0, o: null, of: null }));
  private next = 0;
  /** A whole word that has just been pushed out of a hole by another one. true = somebody has picked it up; otherwise it is gone. */ onOut: ((w: Word) => boolean) | null = null;
  /** Everything that is heard pushes the silence up: metres a second for this frame. */ push = 0;
  /** Where the ball of snow is while the hand rolls it. */ readonly ball = new Vector3(0, -50, 0); ballR = 0;
  /** Where a shadow barks. */ muzzle: V3 = [12.55, 3.62, -2.25];
  /** Heard too long is too much: full for five seconds after it was put in, then it steps back behind the music. The letters go on flying. */ private loud(where: Socket): number { return 0.12 + 0.88 * Math.exp(-Math.max(0, this.clock[where] - 5) / 4); }
  private clock: Record<Where, number> = { 手: 0, 目: 0, 口: 0, 心: 0 }; private rat = 0;
  constructor(readonly ctx: SceneCtx, readonly L: Letters, readonly m: Machine) {}
  private get k(): Karel { return this.m.k; }

  // ───────────────────────────────────────── words

  /** A free word at a place. */
  make(s: S, two: boolean, at: V3 | Vector3, size = 0.3): Word { const w = this.words.find((x) => x.state === 'off') ?? this.words[0]; w.s = s; w.two = two; w.state = 'air'; w.slot = null; if (at instanceof Vector3) w.pos.copy(at); else w.pos.set(at[0], at[1], at[2]); w.size = size; w.roll = w.lean = w.plug = w.shake = w.squash = w.t = 0; w.hook = 1; w.glow = 1; w.yaw = 0; return w; }
  free(w: Word | null): void { if (!w) return; w.state = 'off'; if (this.held === w) this.held = null; }
  /** Where a held word is: over her head, on both hands, so that it can always be read. */
  place(out: Vector3): Vector3 { const h = this.ctx.player; return out.set(h.pos.x, h.pos.y + h.air + 1.50, h.pos.z + 0.06); }
  /** Flies in an arc. `to` may move. */
  async go(w: Word, to: () => Vector3, o: { seconds?: number; up?: number; size?: number; spin?: number } = {}): Promise<void> {
    w.state = 'air'; const a = w.pos.clone(), s0 = w.size, s1 = o.size ?? s0, r0 = w.roll, p0 = w.plug, up = o.up ?? 0.9; w.shake = 0;
    await this.ctx.tween(o.seconds ?? 0.6, (k) => { const b = to(); w.pos.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * up, a.z + (b.z - a.z) * k); w.size = s0 + (s1 - s0) * k; w.roll = r0 * (1 - k) + Math.sin(k * Math.PI) * (o.spin ?? 0.5); w.plug = p0 * (1 - k); }, ease.inOut);
    w.roll = 0;
  }
  /** Into her arms. What she holds already decides what happens: the same single sound = they catch each other; anything else gets knocked out. */
  async catch(w: Word): Promise<'held' | 'joined' | 'swapped'> {
    const h = this.held; await this.go(w, () => this.place(v), { seconds: 0.55, size: HELD, up: 0.8 });
    if (h && this.held === h && h.s === w.s && !h.two && !w.two) { await this.join(h, w); return 'joined'; }
    if (h && this.held === h) { audio.sfx('boing'); audio.sfx('tok', { pitch: -4 }); this.held = null; void this.drop(h); }
    this.take(w); audio.sfx('tok', { gain: 0.6 }); return h ? 'swapped' : 'held';
  }
  take(w: Word): void { this.held = w; w.state = 'hand'; w.t = 0; w.squash = 0.6; const h = this.ctx.player as Courier; h.span = 0.27; h.settle('aloft'); }
  let(): Word | null { const h = this.held; this.held = null; if (h) h.state = 'air'; const p = this.ctx.player as Courier; p.span = 0.085; if (p.base === 'aloft') p.settle('stand'); return h; }
  /** The two hooks reach for each other. */
  private async join(a: Word, b: Word): Promise<void> {
    a.state = b.state = 'air'; this.held = null; const c = this.ctx, m = this.place(new Vector3()), d = 0.60;
    void c.tween(0.22, (k) => { const u = d * k; a.pos.set(m.x - u * 1.3, m.y + 0.10, m.z + 0.1); b.pos.set(m.x + u * 1.3, m.y + 0.10, m.z + 0.1); }); await c.wait(0.24); a.shake = b.shake = 1; audio.sfx('buzz', { gain: 0.25, pitch: 7 }); await c.wait(0.22); a.shake = b.shake = 0;
    await c.tween(0.13, (k) => { const u = d * 1.3 * (1 - k * k) + 0.02; a.pos.x = m.x - u; b.pos.x = m.x + u; a.hook = b.hook = 1 - k; }, ease.linear);
    audio.sfx('tok', { gain: 1 }); audio.sfx('fuse', { gain: 0.6 }); fx.sparkle([m.x, m.y + 0.10, m.z + 0.3], { size: 0.8, quiet: true }); c.cam.shake(0.03, 0.15); this.free(b); a.two = true; a.pos.set(m.x, m.y + 0.10, m.z + 0.1); a.squash = 1; await c.wait(0.12); await c.tween(0.2, (k) => { const p = this.place(v); a.pos.lerp(p, k); }); this.take(a);
  }
  /** Knocked away, or not wanted any more: a hop, a dent in the snow, and it is gone. */
  async drop(w: Word, dir = Math.random() < 0.5 ? -1 : 1): Promise<void> {
    const c = this.ctx, a = w.pos.clone(), x = a.x + dir * 1.1; w.state = 'air'; await c.tween(0.5, (k) => { w.pos.set(a.x + (x - a.x) * k, a.y * (1 - k) + 0.12 * k + Math.sin(k * Math.PI) * 0.7, a.z + 0.5 * k); w.roll = dir * -2.4 * k; }, ease.linear); audio.sfx('letters', { gain: 0.35 }); fx.puff([w.pos.x, 0.1, w.pos.z], { size: 0.6, quiet: true }); await c.tween(0.35, (k) => { w.size *= 1 - 0.12 * k; w.pos.y = 0.12 - 0.3 * k; }); this.free(w);
  }
  /** A word lies down in the snow, thunk, and stands there crooked. */
  async land(w: Word, x: number, z: number, roll: number): Promise<void> { await this.go(w, () => v.set(x, 0.33, z), { seconds: 0.6, up: 1.1, size: 0.60, spin: 2.2 }); w.state = 'snow'; w.roll = roll; w.squash = 1; audio.sfx('letters', { gain: 0.6 }); audio.sfx('thud', { gain: 0.3, pitch: 5 }); fx.puff([x, 0.08, z + 0.1], { size: 0.7, quiet: true }); }

  // ───────────────────────────────────────── in the machine

  /** Into a socket. A single one happens once and comes back to her; a double one stays. Resolves with what was there before, or for a single one when it is over. */
  async insert(where: Where, w: Word): Promise<void> {
    const old = this.plug[where], to = this.m.at[where]; await this.go(w, () => v.copy(to).add(w3.set(0, 0, 0.12)), { seconds: 0.6, size: where === '心' ? 0.23 : 0.245, up: 0.7 }); if (old) { this.plug[where] = null; this.quiet(where); if (!this.onOut?.(old)) void this.drop(old); }
    w.state = 'plug'; w.slot = where; w.squash = 1; this.plug[where] = w; audio.sfx('screw', { gain: 0.6 }); audio.sfx('tok', { pitch: -7, gain: 0.8 }); this.clock[where] = 0;
  }
  /** Out of a socket again, into nothing. */
  out(where: Where): Word | null { const w = this.plug[where]; if (!w) return null; this.plug[where] = null; w.slot = null; w.state = 'air'; this.quiet(where); return w; }
  /** Sits there already (after a reload). */
  set(where: Where, s: S): void { const w = this.make(s, true, this.m.at[where], where === '心' ? 0.23 : 0.245); w.state = 'plug'; w.slot = where; w.plug = 1; this.plug[where] = w; this.clock[where] = 0; }
  private quiet(where: Where): void { for (const f of this.fly) if (f.on && f.of === where && f.life > 90) { f.life = f.t + 0.3; } }

  // ───────────────────────────────────────── what flies

  letter(c: string, s: Sound, mode: Mode, at: Vector3 | V3, o: Partial<Pick<Fly, 'vx' | 'vy' | 'vz' | 'life' | 'size' | 'a' | 'r' | 'flat' | 'spin' | 'o' | 'of'>> = {}): void {
    const f = this.fly[this.next]; this.next = (this.next + 1) % this.fly.length; f.on = true; f.c = c; f.tint = TINT[s]; f.mode = mode; if (at instanceof Vector3) { f.x = at.x; f.y = at.y; f.z = at.z; } else { f.x = at[0]; f.y = at[1]; f.z = at[2]; }
    f.vx = o.vx ?? 0; f.vy = o.vy ?? 0; f.vz = o.vz ?? 0; f.t = 0; f.life = o.life ?? 1.4; f.size = o.size ?? 0.5; f.a = o.a ?? 0; f.r = o.r ?? 0; f.flat = o.flat ?? false; f.spin = o.spin ?? 0; f.o = o.o ?? null; f.of = o.of ?? null;
  }
  /** One beat of a sound at a part of the body. n counts up. */
  beat(where: Socket, s: Four, n: number, gain = 1): void {
    const { at } = this.m, i = n % 2, c = s[i], left = n % 4 < 2 ? 1 : -1, o = where === '口' ? at.mouth : where === '目' ? at.eye : at.hand, own = { of: where } as const; this.push += 0.9;
    if (s === 'ワン') {
      if (where === '口') { audio.sfx('bark', { pitch: -13, gain }); this.letter(c, s, 'toss', o, { vx: left * (1.0 + (n % 3) * 0.5), vy: 2.6, vz: 2.4, size: 0.84, life: 1.9, spin: left * -0.55, ...own }); this.ctx.cam.shake(0.03, 0.12); }
      else if (where === '手') { audio.sfx('bark', { pitch: 3, gain: gain * 0.5 }); this.letter(c, s, 'rise', [this.muzzle[0] + 0.25 + i * 0.42, this.muzzle[1] - 0.1 + i * 0.12, this.muzzle[2]], { vy: 0.55, size: 0.50, life: 1.2, ...own }); }
      else { audio.sfx('bark', { pitch: 12, gain: gain * 0.35 }); this.letter(c, s, 'rise', [o.x + left * 0.7, o.y + 0.2, o.z + 0.3], { vy: 0.5, size: 0.38, life: 1.3, ...own }); }
    } else if (s === 'ゴロ') {
      if (n % 4 === 0) audio.sfx('roll', { gain: gain * (where === '目' ? 0.4 : 0.9), pitch: where === '目' ? 14 : where === '口' ? -3 : 0 });
      if (where === '口') this.letter(c, s, 'toss', o, { vx: left * 0.7, vy: 0.6, vz: 1.5, size: 0.74, life: 2.4, spin: left * -5, ...own }); else if (where === '目') this.letter(c, s, 'toss', o, { vx: left * 1.1, vy: 1.2, vz: 1.0, size: 0.34, life: 1.2, spin: left * -9, ...own }); else this.letter(c, s, 'toss', this.ball.y > -10 ? this.ball : o, { vx: left * 1.4, vy: 2.2, vz: 1.1, size: 0.6, life: 1.6, spin: left * -6, ...own });
    } else if (s === 'グル') {
      if (n % 2 === 0) audio.sfx('whirr', { gain: gain * 0.5, pitch: where === '目' ? 9 : where === '口' ? 2 : -5 });
      if (n < 4) this.letter(c, s, 'turn', o, { o, a: n * -0.62, r: where === '目' ? 1.5 : where === '口' ? 1.12 : 1.05, flat: where === '目', spin: where === '目' ? 5 : 3.6, size: where === '手' ? 0.52 : 0.44, life: 999, ...own });
    } else {
      if (n % 3 === 0) audio.sfx('sparkle', { gain: gain * 0.6 });
      if (where === '目') this.letter(c, s, 'ray', o, { r: 0.9, a: i, size: 0.42, life: 1.5, ...own }); else { const a = n * 2.4, R = where === '口' ? 0.95 : 0.85, x = o.x + Math.cos(a) * R * 1.25, y = o.y + Math.sin(a) * R * 0.8 + (where === '手' ? 0.3 : 0); this.letter(c, s, 'wink', [x, y, o.z + 0.3], { size: 0.46, life: 0.9, ...own }); if (n % 2 === 0) fx.sparkle([o.x + Math.cos(a + 1) * 0.6, o.y + Math.sin(a + 1) * 0.4, o.z + 0.5], { size: 0.7, quiet: true }); }
    }
  }
  /** Seconds between two beats. */
  static readonly PACE: Record<Four, number> = { ワン: 0.33, ゴロ: 0.45, グル: 0.42, キラ: 0.38 };

  update(dt: number): void {
    const { ctx, L } = this, cam = ctx.cam; this.push *= Math.exp(-dt * 3);
    // what runs, runs
    for (let j = 0; j < 3; j++) { const s = SOCK3[j], w = this.plug[s]; if (!w || w.s === 'ドキ' || !this.k.hears(s)) continue; const a = this.clock[s], P = Sounds.PACE[w.s], n0 = Math.floor(a / P); this.clock[s] = a + dt; const n = Math.floor((a + dt) / P); if (n !== n0 && (w.s !== 'ワン' || n % 3 !== 2)) this.beat(s, w.s, w.s === 'ワン' ? n - Math.floor(n / 3) : n, this.loud(s)); }
    if (this.k.rattle > 0.05 && dt > 0) { this.rat -= dt; if (this.rat <= 0) { this.rat = 0.55 / this.k.rattle; const o = this.m.at.mouth, i = (this.next & 1); this.letter(i ? 'ガ' : 'タ', 'ガタ', 'rattle', [o.x + (i ? -1.25 : 1.25), o.y + 0.15 + 0.3 * Math.sin(this.next * 1.7), o.z - 0.2], { size: 0.32, life: 0.7, of: 'jaw' }); if (this.next % 3 === 0) audio.sfx('clank', { gain: 0.10, pitch: 5 }); } }
    L.begin(); q.setFromRotationMatrix(cam.cam.matrixWorld);
    for (let j = 0; j < this.words.length; j++) { const w = this.words[j];
      if (w.state === 'off') continue; w.t += dt; w.squash = Math.max(0, w.squash - dt * 3.4);
      if (w.state === 'hand') { this.place(v); w.pos.lerp(v, 1 - Math.exp(-dt * 16)); w.pos.y += Math.sin(w.t * 2.3) * 0.0016; w.roll = Math.sin(w.t * 1.7) * 0.05; } else if (w.state === 'plug' && w.slot) { const p = this.m.at[w.slot]; w.pos.copy(p); w.plug += (1 - w.plug) * (1 - Math.exp(-dt * 12)); } else if (w.state === 'snow') w.shake = Math.max(w.shake, 0);
      const plug = w.state === 'plug', rot = plug ? qz.copy(this.m.chest) : qz.copy(q); if (w.roll) rot.multiply(q2.setFromAxisAngle(Z, w.roll)); if (w.state === 'snow') rot.multiply(q2.setFromAxisAngle(X, -0.12));
      const s1 = w.squash * Math.sin(w.squash * 9) * 0.28, run = plug && w.slot !== '心' && this.k.hears(w.slot as Socket) !== null;
      const inRow = w.two ? 4 : 3; if (!plug && w.two) { for (let i = 0; i < 4; i++) { const c = layout(w.s, 'two', i, L3); if (c) this.set1(w, c, L3, rot, s1, i, false); } } else for (let i = 0; i < inRow; i++) { const c = w.two ? layout(w.s, 'plug', i, L3) : layout(w.s, 'one', i, L3); if (!c) continue; if (c === 'ッ') { if (w.hook < 0.02) continue; L3[2] *= w.hook; } this.set1(w, c, L3, rot, s1, i, run); }
    }
    for (let j = 0; j < this.fly.length; j++) { const f = this.fly[j];
      if (!f.on) continue; f.t += dt; const u = f.t / f.life; if (u >= 1) { f.on = false; continue; } let k = Math.min(1, f.t * 7), roll = 0; const end = f.life < 90 ? Math.min(1, (f.life - f.t) * 4) : 1; k = (k < 1 ? k * (1.25 - 0.25 * k) : 1) * end;
      if (f.mode === 'toss') { f.vy -= 6.2 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; roll = f.spin * f.t; if (f.y < f.size * 0.42 && f.vy < 0) { f.y = f.size * 0.42; if (f.vy < -1.6) fx.puff([f.x, 0.08, f.z], { size: 0.5, n: 3, quiet: true }); f.vy *= -0.42; f.vx *= 0.7; f.vz *= 0.6; f.spin *= 0.5; } } else if (f.mode === 'turn') { const a = f.a + f.t * f.spin, o = f.o!; if (f.flat) { f.x = o.x + Math.sin(a) * f.r; f.y = o.y + 0.75 + Math.sin(a * 2) * 0.10; f.z = o.z - 0.7 + Math.cos(a) * f.r; } else { f.x = o.x + Math.cos(a) * f.r; f.y = o.y + Math.sin(a) * f.r; f.z = o.z + 0.35; roll = a - Math.PI / 2; } }
      else if (f.mode === 'wink') { k = Math.sin(u * Math.PI) ** 0.5 * (0.85 + 0.15 * Math.sin(f.t * 22)); roll = Math.sin(f.t * 5) * 0.12; f.y += dt * 0.25; } else if (f.mode === 'rise') { f.y += f.vy * dt; if (f.r) f.x += Math.sin(f.t * 1.4 + f.a) * f.r * dt; roll = Math.sin(f.t * (f.r ? 1.7 : 6) + f.a) * (f.r ? 0.35 : 0.12); } else if (f.mode === 'ray') { const d = this.m.at.eye, e = this.ray; f.r += dt * 7.5; f.x = d.x + e.x * f.r; f.y = d.y + e.y * f.r + Math.sin(f.t * 9 + f.a * 2) * 0.12 + (f.a ? -0.25 : 0.25); f.z = d.z + e.z * f.r + 0.2; k *= 0.8 + 0.25 * Math.sin(f.t * 25 + f.a * 3); } else if (f.mode === 'rattle') { roll = Math.sin(f.t * 48) * 0.22; }
      v.set(f.x + (f.mode === 'rattle' ? Math.sin(f.t * 61) * 0.025 : 0), f.y, f.z); qz.copy(q).multiply(q2.setFromAxisAngle(Z, roll)); L.putQ(f.c, v.x, v.y, v.z, qz, f.size * k, f.size * k, f.tint);
    }
    L.end();
  }
  readonly ray = new Vector3(1, 0, 0);
  private set1(w: Word, c: string, o: [number, number, number], rot: Quaternion, s1: number, i: number, run: boolean): void {
    let x = o[0] * w.size, y = o[1] * w.size; if (w.shake > 0) { x += Math.sin(w.t * 71 + i) * 0.018 * w.shake; y += Math.cos(w.t * 63 + i * 2) * 0.014 * w.shake; } if (run) y += Math.max(0, Math.sin(w.t * 13 - i * 1.4)) * 0.03; else if (w.state === 'hand') y += Math.sin(w.t * 3.2 - i * 0.7) * 0.018;
    v.set(x * (1 + s1), y * (1 - s1), w.state === 'plug' ? 0.09 : 0).applyQuaternion(rot).add(w.pos); this.L.putQ(c, v.x, v.y, v.z, rot, w.size * o[2] * (1 + s1), w.size * o[2] * (1 - s1), TINT[w.s]);
  }
}
const q2 = new Quaternion(), X = new Vector3(1, 0, 0), SOCK3: readonly Socket[] = ['手', '目', '口'];
