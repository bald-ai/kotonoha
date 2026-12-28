/**
 * The pieces: what the three peoples write on. Meaning is STONE, sound is a WOODEN SLAT, a sound from far away is a GLASS LAMP.
 * A word stands when the slat stands on its stone and the lamp hangs over it, the way small signs sit above kanji in Japanese books.
 *
 *   const set = await Pieces.make(ctx, [{ id: 'hi.stone', glyph: '火', stuff: 'stone', at: [-1.3, 0, 2.8] }, …], channels);
 *   set.lift(piece);                // she takes it over her head
 *   await set.put(piece, where);    // tok
 *
 * All of them are one puppet per 24 pieces: one draw call, and moving one is only a few numbers. The signs lie on top as ink (src/ink).
 */
import { Euler, Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import type { Clip } from '../chars/perform';
import { ease } from '../core/ease';
import { PIGMENT as P } from '../core/look-palette';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs, InkStyle } from '../ink';
import { Geo, circle, mix, type V3 } from '../kit/geo';

export type Stuff = 'stone' | 'slat' | 'lamp' | 'leaf';
export interface PieceDef { id: string; glyph: string; stuff: Stuff; at: V3; yaw?: number; lean?: number; size?: number; hidden?: boolean }
export interface Pose { at: V3; yaw?: number; lean?: number; roll?: number; size?: number }

/** Height of the middle of the sign, its size, and how far it stands in front of the middle of the piece. */
const FACE: Record<Stuff, { y: number; s: number; z: number; style: InkStyle; col: readonly [number, number, number] }> = {
  stone: { y: 0.205, s: 0.325, z: 0.082, style: 'paint', col: [0.985, 0.945, 0.83] }, slat: { y: 0.170, s: 0.265, z: 0.024, style: 'ink', col: [0.09, 0.075, 0.08] }, lamp: { y: 0.150, s: 0.225, z: 0.121, style: 'ink', col: [0.20, 0.075, 0.03] },
  leaf: { y: 0.225, s: 0.300, z: 0.030, style: 'paint', col: [0.985, 0.955, 0.80] },
};
export const TALL: Record<Stuff, number> = { stone: 0.41, slat: 0.335, lamp: 0.33, leaf: 0.45 };

export class Piece {
  readonly pos = new Vector3(); yaw = 0; lean = 0; roll = 0; size = 1; glyph: string;
  /** 0 = not there. */
  show = 1;
  home: Required<Pose>;
  /** home · held · busy · gone, or the name of the fitting it stands in. */
  where = 'home';
  /** For the sway of a lamp on its hook. */
  swing = 0;
  dirty = true;
  constructor(readonly def: PieceDef, readonly n: number, public ink: number) { this.glyph = def.glyph; this.home = { at: def.at, yaw: def.yaw ?? 0, lean: def.lean ?? 0, roll: 0, size: def.size ?? 1 }; this.set(this.home); if (def.hidden) { this.show = 0; this.where = 'gone'; } }
  get id(): string { return this.def.id; }
  get stuff(): Stuff { return this.def.stuff; }
  set(p: Pose): void { this.pos.set(p.at[0], p.at[1], p.at[2]); this.yaw = p.yaw ?? this.yaw; this.lean = p.lean ?? 0; this.roll = p.roll ?? 0; this.size = p.size ?? this.size; this.dirty = true; }
}

const RIG = new Rig(Array.from({ length: 24 }, (_, i) => [`p${i}`, null, [0, 0, 0]] as const));
const e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), v = new Vector3(), Z = { x: 0, y: 0, z: 0 };

/** One piece, standing at the origin, facing +Z. */
function shape(g: Geo, s: Stuff, joint: number, word: number, seed: number): void {
  if (s === 'stone') {
    // a river pebble that somebody has worked flat in front
    g.group(() => { const w = 0.205, h = 0.41, r = 0.085, pts = [[-w + r, 0], [w - r, 0], [w, r * 0.8], [w + 0.006, h * 0.55], [w - 0.018, h - r * 0.9], [w - r * 1.2, h], [-w + r * 1.1, h - 0.006], [-w + 0.012, h - r], [-w - 0.004, h * 0.5], [-w, r * 0.9]] as const; g.plate(pts as never, 0.145, { bevel: 0.030, crease: 58 }).jitter(0.006, seed).tint((x, y, z) => (z < 0.03 ? mix('#5a606c', '#747b88', y * 2) : undefined)).shade(0.7, 1); }, { color: '#565b66', kind: 'stone', word, joint, line: 'use' });
  } else if (s === 'slat') {
    g.group(() => { const w = 0.148, h = 0.335; g.plate([[-w, 0], [w, 0], [w, h - 0.055], [w - 0.055, h], [-w + 0.055, h], [-w, h - 0.055]], 0.040, { bevel: 0.008, holes: [circle(0.013, 7).map(([x, y]) => [x, y + h - 0.030] as const)] }); }, { color: mix('#f3dcae', '#e8c995', (seed * 0.37) % 1), kind: 'letter', word, joint, line: 'use' });
  } else if (s === 'leaf') {
    // one leaf of tea, as big as a plate: veins, a stalk, a fold down the middle
    g.group(() => {
      const L = 0.47, w = (t: number) => 0.185 * Math.pow(Math.sin(Math.min(1, t * 0.97 + 0.03) * Math.PI), 0.72) * (1.12 - 0.35 * t);
      g.sheet(8, 12, (u, v) => { const x = (u - 0.5) * 2, r = w(v) * (1 + 0.035 * Math.sin(v * 40)); return [x * r + 0.015 * Math.sin(v * 3), v * L, Math.abs(x) * 0.030 + 0.030 * Math.sin(v * 3.1) - 0.012]; }, { double: true, color: '#5f9a55', kind: 'matte' }).tint((x, y) => mix('#4c8a4c', '#8fbf63', Math.min(1, Math.abs(x) * 3.2 + (y / L) * 0.25)));
      g.tube([[0, -0.055, -0.004], [0.004, 0.0, 0.0], [0.016, L * 0.5, 0.022], [0.010, L * 0.94, 0.004]], (t) => 0.0085 * (1 - t * 0.75), { sides: 4, color: '#c7d98a', kind: 'matte', line: 'thin' });
      for (let i = 1; i < 5; i++) for (const k of [-1, 1]) { const y = i * 0.082, r = w((y + 0.05) / L) * 0.86; g.tube([[0.008, y, 0.018], [k * r * 0.6, y + 0.040, 0.014 + 0.018], [k * r, y + 0.062, 0.026]], 0.0030, { sides: 3, color: '#b5cf84', kind: 'matte', line: 'thin' }); }
    }, { word, joint, line: 'use' });
  } else {
    g.group(() => {
      g.box(0.225, 0.215, 0.225, { bevel: 0.022, color: '#ffd795', kind: 'emissive' }).move(0, 0.042, 0);
      for (const [y, w, h] of [[0, 0.250, 0.046], [0.252, 0.250, 0.036], [0.286, 0.170, 0.030]] as const) g.box(w, h, w, { bevel: 0.010, color: '#8a5a34', kind: 'metal' }).move(0, y, 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.014, 0.22, 0.014, { color: '#8a5a34', kind: 'metal' }).move(x * 0.113, 0.04, z * 0.113);
      g.tube(Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 10) * 6.283; return [Math.sin(a) * 0.026, 0.338 + Math.cos(a) * 0.026, 0]; }), 0.0055, { closed: true, sides: 4, color: '#8a5a34', kind: 'metal' });
    }, { word, joint, line: 'use' });
  }
}

export class Pieces {
  readonly list: Piece[] = [];
  held: Piece | null = null;
  private readonly pups: Puppet<string>[] = [];
  private readonly signs: InkGlyphs;
  private readonly by = new Map<string, Piece>();

  private constructor(readonly ctx: SceneCtx, count: number) { this.signs = ink.signs(ctx, count + 4); }
  /** Building goes in small bites, so that the ink on the screen keeps moving. */
  static async make(ctx: SceneCtx, defs: readonly PieceDef[], words: Record<Stuff, number>): Promise<Pieces> {
    const t = new Pieces(ctx, defs.length);
    for (let k = 0; k < defs.length; k += 24) {
      const g = ctx.geo(200 + k), some = defs.slice(k, k + 24); for (let i = 0; i < some.length; i++) { shape(g, some[i].stuff, i, words[some[i].stuff], k + i); if (i % 6 === 5) await ctx.breathe(); }
      const p = new Puppet<string>(RIG, g.bake()); t.pups.push(p); p.mesh.userData.puppet = p; ctx.scene.add(p.mesh); ctx.castLive.add(p.shadow); ctx.own({ dispose: () => p.dispose() }); await ctx.breathe();
    }
    defs.forEach((d, i) => { const f = FACE[d.stuff], pc = new Piece(d, i, t.signs.add(d.glyph, { position: [0, 0, 0], size: f.s, style: f.style, color: f.col as [number, number, number], wet: 0.3, hand: i % 3 })); t.list.push(pc); t.by.set(d.id, pc); });
    // joints nobody uses stay folded up at the origin
    for (const p of t.pups) for (const j of p.list) j.sx = j.sy = j.sz = 0.0001;
    ctx.onUpdate((dt) => t.update(dt)); t.update(0); return t;
  }
  get(id: string): Piece { const p = this.by.get(id); if (!p) throw new Error(`no piece "${id}"`); return p; }
  write(p: Piece, glyph: string): void { if (p.glyph === glyph) return; p.glyph = glyph; this.signs.setChar(p.ink, glyph, p.n % 3); p.dirty = true; }
  opacity(p: Piece, k: number): void { this.signs.setOpacity(p.ink, k); }

  private update(dt: number): void {
    const h = this.held;
    if (h) {
      const c = this.ctx, w = c.player, bob = Math.abs(Math.sin((w.walked / w.stride) * Math.PI)) * 0.035 * w.gait, L = this.low; if (this.rise < 1) this.rise = Math.min(1, this.rise + dt / 0.48); const k = this.rise < 1 ? ease.soft(Math.max(0, (this.rise - 0.35) / 0.65)) : 1;
      h.pos.set(L.x + (w.pos.x - L.x) * k, L.y + (w.pos.y + w.air + 1.17 + bob - L.y) * k + Math.sin(k * Math.PI) * 0.12, L.z + (w.pos.z - L.z) * k); h.yaw += (c.cam.shot.yaw ?? 0) * (Math.PI / 180) * 0.14 - h.yaw * 0.14; h.lean = this.tilt + (-0.06 - this.tilt) * k; h.roll = Math.sin((w.walked / w.stride) * Math.PI) * 0.05 * w.gait * k; h.dirty = true;
    }
    let any = false;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i]; if (!p.dirty) continue; p.dirty = false; any = true;
      const j = this.pups[(p.n / 24) | 0].list[p.n % 24], s = p.show * p.size, f = FACE[p.stuff];
      j.x = p.pos.x; j.y = p.pos.y; j.z = p.pos.z; j.ry = p.yaw; j.rx = p.lean; j.rz = p.roll; j.sx = j.sy = j.sz = Math.max(0.0001, s);
      e.set(p.lean, p.yaw, p.roll); q.setFromEuler(e); v.set(0, f.y * s, f.z * s).applyQuaternion(q).add(p.pos);
      this.xyz[0] = v.x; this.xyz[1] = v.y; this.xyz[2] = v.z; this.rot[0] = q.x; this.rot[1] = q.y; this.rot[2] = q.z; this.rot[3] = q.w;
      this.signs.place(p.ink, this.xyz, this.rot, Math.max(0.0001, f.s * s));
    }
    if (any) for (const p of this.pups) p.place(Z, 0, 1);
  }
  private readonly xyz: [number, number, number] = [0, 0, 0];
  private readonly rot: [number, number, number, number] = [0, 0, 0, 1];

  /** An arc from here to there. */
  async fly(p: Piece, to: Pose, seconds = 0.45, up = 0.35): Promise<void> {
    const a = p.pos.clone(), y0 = p.yaw, l0 = p.lean, r0 = p.roll, s0 = p.size, y1 = to.yaw ?? y0, l1 = to.lean ?? 0, r1 = to.roll ?? 0, s1 = to.size ?? s0;
    let d = (y1 - y0) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    await this.ctx.tween(seconds, (k) => { p.pos.set(a.x + (to.at[0] - a.x) * k, a.y + (to.at[1] - a.y) * k + Math.sin(k * Math.PI) * up, a.z + (to.at[2] - a.z) * k); p.yaw = y0 + d * k; p.lean = l0 + (l1 - l0) * k; p.roll = r0 + (r1 - r0) * k; p.size = s0 + (s1 - s0) * k; p.dirty = true; }, ease.soft);
  }
  private sound(p: Piece, k = 1): void { const at = { pan: Math.max(-1, Math.min(1, p.pos.x / 8)), gain: k }; if (p.stuff === 'stone') audio.sfx('stamp', { ...at, pitch: -3 }); else if (p.stuff === 'slat') audio.sfx('clap', { ...at, pitch: -4, gain: 0.55 * k }); else if (p.stuff === 'leaf') audio.sfx('leaf', at); else audio.sfx('ornament', at); }

  /** Up over her head. It is hers at once: she walks on, and it comes up to her on the way. */
  lift(p: Piece): void {
    const her = this.ctx.player as Courier; teach(her); audio.sfx('leaf'); this.held = p; p.where = 'held'; this.low.copy(p.pos); this.tilt = p.lean; this.rise = 0;
    void her.play('reach', { speed: 1.5 }); this.ctx.after(0.22, () => { if (this.held === p) { her.relax(); her.settle('lift' as never); } });
  }
  /** How far up it is, and where it came from. */
  private rise = 1; private readonly low = new Vector3(); private tilt = 0;
  /** Out of her hands to a place. `name` = what p.where says afterwards. */
  async put(p: Piece, to: Pose, name: string): Promise<void> {
    const her = this.ctx.player as Courier, mine = this.held === p;
    if (mine) { this.held = null; her.settle('stand'); void her.play('reach', { speed: 1.7 }); }
    p.where = 'busy'; await this.fly(p, to, mine ? 0.34 : 0.75, mine ? 0.16 : 0.85);
    p.where = name; this.sound(p); this.land(p);
  }
  /** Back to where it came from. */
  async back(p: Piece, seconds = 0.6): Promise<void> {
    if (this.held === p) { this.held = null; (this.ctx.player as Courier).settle('stand'); }
    p.where = 'busy'; await this.fly(p, p.home, seconds, 0.6); p.where = 'home'; this.sound(p, 0.6);
  }
  /** Squash on landing. */
  private land(p: Piece): void { const s = p.size; void this.ctx.tween(0.22, (k) => { p.lean = p.stuff === 'lamp' ? Math.sin(k * 9) * 0.10 * (1 - k) : Math.sin(k * 14) * 0.035 * (1 - k); p.size = s * (1 - 0.05 * Math.sin(k * Math.PI)); p.dirty = true; }, ease.linear); }
  /** All of these tremble: something is not right. */
  async shiver(list: readonly Piece[], seconds = 0.6): Promise<void> { const y = list.map((p) => p.yaw); await this.ctx.tween(seconds, (k) => list.forEach((p, i) => { p.yaw = y[i] + Math.sin(k * 42 + i) * 0.10 * (1 - k); p.dirty = true; }), ease.linear); }
  async grow(p: Piece, to = 1, seconds = 0.4): Promise<void> { const a = p.show; if (to > 0 && p.where === 'gone') p.where = 'home'; await this.ctx.tween(seconds, (k) => { p.show = a + (to - a) * k; p.dirty = true; }, to > a ? ease.back : ease.in); if (to === 0) p.where = 'gone'; }
}

/** Two poses the courier needs only here: something held over the head, and an old lady on the back. */
export function teach(her: Courier): void {
  const c = (her as unknown as { clips: Record<string, Clip<Courier>> }).clips;
  c.lift ??= { d: 0, walk: true, eyes: false, f: (p, t) => { const b = Math.sin(t * 1.9) * 0.02, g = p.g; g.armL.rx = g.armR.rx = -2.92 + b; g.armL.rz = 0.16; g.armR.rz = -0.16; g.handL.rx = g.handR.rx = -0.12; g.chest.rx = -0.05; g.head.rx = -0.06; g.hips.y = -0.012; g.smile.sx = g.smile.sy = g.smile.sz = 1; g.oh.sx = g.oh.sy = g.oh.sz = 0.001; } };
  c.piggyback ??= { d: 0, walk: true, eyes: false, f: (p, t) => { const b = Math.sin(t * 2.2) * 0.02, g = p.g; g.hips.rx = 0.20 + b; g.chest.rx = 0.36; g.head.rx = -0.40; g.armL.rx = g.armR.rx = 0.62; g.armL.rz = 0.42; g.armR.rz = -0.42; g.handL.rx = g.handR.rx = -0.75; g.hips.y = -0.03; g.eyes.sy = 0.75; g.smile.sx = g.smile.sy = g.smile.sz = 0.8; g.oh.sx = g.oh.sy = g.oh.sz = 0.001; } };
}
