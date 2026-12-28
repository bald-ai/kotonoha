/**
 * a3c: tags. Every thing in the lost property office has one: 一 and a round hollow. A stamp in the hollow, and the thing is what it was counted as.
 *
 *   const T = new Tags(ctx, g, 40);
 *   T.add({ id: 'cat', at: [x, y, z], act: async (stamp, live) => { … }, out: async () => { … } });      // id for the play files: put 枚 cat
 *   T.build();                                                                                             // one draw call for the paper, one for the writing
 *
 * Works like a ring of src/game/ring.ts (the same fan, the same leaf in the hand, taking back, saving by itself), but what stays is the print, not the leaf.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { INK, PIGMENT as P } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { fx } from '../fx';
import { game, type Stage } from '../game';
import { safely } from '../game/safely';
import type { Sheet } from '../game/sheets';
import type { Target } from '../game/stage';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { CH_ALWAYS, circle, Geo, rgb, type V2, type V3 } from '../kit/geo';
import { FIRST, isStamp, type Stamp } from './a3c.count';

export interface TagDef {
  id: string;
  /** Middle of the paper. For something that moves: { pos } and `at()` of Tag. */
  at: V3;
  /** Height of the paper in metres. Default 0.32. */
  size?: number;
  /** What was written by some clerk long ago. */
  was?: Stamp;
  /** The number on it. Default 一. */
  num?: string;
  /** The thing itself: a click on it means its tag. For something that moves: change `foot.pos` of the Tag. */
  body?: { at: V3; r: number };
  /** It moves: its paper is a mesh of its own. */
  loose?: boolean;
  /** Where its thread goes up to, from the middle of the paper. */
  thread?: V2;
  only?: readonly string[];
  when?: () => boolean;
  soon?: () => boolean;
  stand?: V2;
  /** The world obeys. live = false: right after a reload, without a show. */
  act: (stamp: string, live: boolean) => void | Promise<void>;
  /** She has taken the stamp out: itself again. */
  out?: (live: boolean) => void | Promise<void>;
  /** Nothing is remembered (the counter of the chute does that itself). */
  forget?: boolean;
  /** Where the slip hangs that says what a new stamp means. Default: over the tag. */
  slip?: () => V3 | null;
  /** The stamp stays in her hand, for the next one. */
  again?: boolean;
  /** Clicked with empty hands. Default: the fan. */
  touch?: () => void;
  /** Is this the tag it is about just now? Then its hollow is golden like every empty place of the game, it breathes as long as she has a stamp in her hand, and letting go beside it counts. 'num': it is about the number. */
  wanted?: () => boolean | 'num';
  /** It sleeps at first: no tag is to be seen, and a click on the thing only stirs it (`stir`). Tags.wake() brings all of these at once. */
  late?: boolean;
  stir?: () => boolean;
}
const SEAL = rgb('#a3341f'), BLACK = rgb(INK.sumi), Z = 0.02;
/** Where the number and the hollow sit, in heights of the paper. */
const NX = -0.44, HX = 0.40, W = 1.86;

export class Tag implements Target {
  readonly id: string; readonly pos = new Vector3(); readonly purpose = 'set' as const; readonly size: number; readonly cord = 0; readonly r: number; readonly stand?: V2; readonly only: readonly string[]; readonly foot?: { readonly pos: Vector3; readonly r: number };
  stamp: string | null = null; busy = false; mesh: Mesh | null = null; private n0 = -1; private n1 = -1; private k = 1; seen = true;
  private readonly key: string; /** it calls */ private calls = false; /** how large it is just now */ private z = 1;
  /** Only a tag that can be the one it is about lights up (Target): with twenty of them all calling at once nobody would hear any. */ beckon?: (on: boolean) => void;
  /** (declare: without `stir` there must be no such field at all, or the stage thinks that something is standing there) */ declare not?: () => boolean;
  constructor(readonly T: Tags, readonly def: TagDef) {
    if (def.late) this.seen = false; if (def.stir) this.not = () => !this.seen && def.stir!();
    if (def.wanted) this.beckon = (on) => { this.calls = on && !!def.wanted!(); };
    this.id = `ring:${def.id}`; this.size = def.size ?? 0.32; this.r = Math.max(0.34, this.size * 1.1); this.only = def.only ?? FIRST; if (def.stand) this.stand = def.stand; if (def.body) this.foot = { pos: new Vector3(...def.body.at), r: def.body.r }; this.pos.set(def.at[0], def.at[1], def.at[2]); this.key = `${T.ctx.id}.tag.${def.id}`;
    const s = def.forget ? undefined : store.get(this.key); this.stamp = typeof s === 'string' ? (s === '-' ? null : s) : (def.was ?? null);
  }
  /** Paper and writing, in build(). */
  make(paper: Geo): void {
    const { T, size: s, def } = this, g = def.loose ? T.ctx.geo(71) : paper; draw(g, s, def.thread, def.loose ? [0, 0, 0] : [this.pos.x, this.pos.y, this.pos.z]); if (def.loose) { this.mesh = T.ctx.prop(g, { shadow: false }); this.mesh.position.copy(this.pos); }
    const p = this.pos; this.n0 = T.glyphs.add(def.num ?? '一', { position: [p.x + NX * s, p.y, p.z + Z], size: s * 0.80, color: BLACK, opacity: this.seen ? 1 : 0 }); this.n1 = T.glyphs.add(this.stamp ?? '枚', { position: [p.x + HX * s, p.y, p.z + Z], size: s * 0.80, color: SEAL, opacity: this.stamp && this.seen ? 1 : 0 }); if (this.mesh) this.mesh.visible = this.seen;
    if (def.wanted) { const q = T.ctx.geo(73); q.paint({ word: CH_ALWAYS }); q.plate(circle(s * 0.37, 24).map(([x, y]) => [x, y] as V2), 0.003, { color: '#ffcb5e', kind: 'paper', line: 'thin' }); this.gold = T.ctx.prop(q, { shadow: false }); this.gold.name = 'gold'; this.gold.visible = false; }
  }
  /** The gold in the hollow it is about. */ private gold: Mesh | null = null; private want: boolean | 'num' = false; private wantT = 0;
  /** Moves it, paper, writing and all. */
  at(x: number, y: number, z: number): void { const p = this.pos; if (p.x === x && p.y === y && p.z === z) return; p.set(x, y, z); if (this.mesh) this.mesh.position.set(x, y, z); this.write(); }
  private write(): void { const p = this.pos, s = this.size * this.z, G = this.T.glyphs, L = this.T.row; L[0] = p.x + NX * s; L[1] = p.y; L[2] = p.z + Z; L[3] = s * 0.80; L[4] = L[5] = L[6] = 0; L[7] = 1; G.put(this.n0, L); L[0] = p.x + HX * s; L[3] = s * 0.80 * this.k; G.put(this.n1, L); }
  show(on: boolean): void { if (on === this.seen) return; this.seen = on; if (this.mesh) this.mesh.visible = on; this.T.glyphs.setOpacity(this.n0, on ? 1 : 0); this.T.glyphs.setOpacity(this.n1, on && this.stamp ? 1 : 0); }
  /** The stamp hangs over it: its print stands there already, pale. */
  preview(sign: string): void { if (this.stamp) return; if (sign) this.T.glyphs.setChar(this.n1, sign); this.T.glyphs.setOpacity(this.n1, sign && this.seen ? 0.42 : 0); }
  /** Every frame, as long as it calls or has not lain down again. */
  breathe(time: number, dt: number): void {
    const G = this.gold; this.wantT -= dt; if (this.wantT < 0) { this.wantT = 0.2; this.want = this.def.wanted?.() ?? false; }
    if (G) { const w = this.want, on = this.seen && !this.busy && (w === 'num' || (w && !this.stamp)); if (G.visible !== on) G.visible = on; if (on) { const p = this.pos, s = this.size * this.z; G.position.set(p.x + (w === 'num' ? NX : HX) * s, p.y, p.z + 0.013); G.scale.setScalar(this.z * (1 + 0.05 * Math.sin(time * 2.2))); } }
    if (this.z === 1 && !this.calls) return; const on = this.calls && this.seen && !this.busy, to = on ? 1.13 + 0.07 * Math.sin(time * 4.4) : 1; this.z += (to - this.z) * (1 - Math.exp(-dt * 10)); if (!on && Math.abs(this.z - 1) < 0.003) this.z = 1;
    this.mesh?.scale.setScalar(this.z); this.write();
  }
  num(sign: string): void { this.T.glyphs.setChar(this.n0, sign); }
  /** What it says now, without anything happening. */
  set(stamp: string | null): void { this.stamp = stamp; if (stamp) this.T.glyphs.setChar(this.n1, stamp); this.T.glyphs.setOpacity(this.n1, stamp && this.seen ? 1 : 0); if (!this.def.forget) store.set(this.key, stamp ?? '-'); }

  knot = (): V3 => [this.pos.x + HX * this.size, this.pos.y + this.size * 0.45, this.pos.z + 0.05];
  active(): boolean { return !this.busy && this.seen && (this.def.when?.() ?? true); }
  soon(): boolean { return this.busy || !!this.def.soon?.(); }
  text(): string { return this.stamp ?? ''; }
  current(): string | null { return this.stamp && game.bag.has(this.stamp) ? this.stamp : null; }
  touch(): void { if (this.def.touch) this.def.touch(); else void this.T.g.choose(this); }
  back(): void { void this.take(null, null); }
  /** The stamp comes down: tok. */
  async take(item: string | null, sheet: Sheet | null): Promise<void> {
    const { T, def } = this, sign = item ? game.bag.glyph(item) || item : null; this.busy = true; if (item && def.again && T.lately(item)) game.hold(item);
    if (sheet) { void sheet.growTo(0, 0.16).then(() => sheet.free()); }
    if (sign && !isStamp(sign)) { // no stamp, but another number: it goes where the number stands
      audio.sfx('tok'); audio.sfx('stamp', { gain: 0.8 }); game.lex.see(sign, `${T.g.place}:${def.id}`); await safely(`tag ${def.id} ${sign}`, () => def.act(sign, true));
    } else if (sign && isStamp(sign)) {
      game.lex.see(sign, `${T.g.place}:${def.id}`); this.set(sign); audio.sfx('tok', { pan: T.g.pan([this.pos.x, this.pos.y, this.pos.z]) }); audio.sfx('stamp', { gain: 0.8 }); T.splash(this); void T.ctx.tween(0.22, (k) => { this.k = 1.7 - 0.7 * k; this.write(); }, ease.back);
      if (!game.lex.knows(sign)) game.confirm([sign], `${T.g.place}:${def.id}`, def.slip?.() ?? [this.pos.x, this.pos.y + 0.3, this.pos.z]);
      await safely(`tag ${def.id} ${sign}`, () => def.act(sign, true));
    } else { this.set(null); audio.sfx('unhang'); await safely(`tag ${def.id} out`, () => (def.out ?? (() => def.act('', true)))(true)); }
    this.busy = false; T.g.progress();
  }
  /** After a reload: what it says is so. */
  restore(): void { if (this.stamp && !(this.def.was && this.stamp === this.def.was)) void safely(`tag ${this.def.id} restore`, () => this.def.act(this.stamp!, false)); }
}

function draw(g: Geo, s: number, thread: V2 | undefined, at: V3): void {
  const w = s * W, h = s, c = s * 0.10; g.paint({ word: CH_ALWAYS });
  const p = g.group(() => {
    // a card with clipped corners and an eye in its upper edge: on a pointed one the stroke of 一 would look like an arrow
    g.plate([[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [s * 0.13, h / 2], [s * 0.10, h / 2 + s * 0.14], [-s * 0.10, h / 2 + s * 0.14], [-s * 0.13, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]], 0.014, { color: '#f7efdc', kind: 'paper', line: 'use' });
    g.tube(circle(s * 0.385, 22).map(([x, y]) => [HX * s + x, y, 0.011] as V3), s * 0.013, { closed: true, sides: 4, color: '#b9785f', kind: 'ink', line: 'thin' });
    if (thread) g.rod([0, h / 2 + s * 0.05, 0.004], [thread[0], thread[1], -0.02], 0.0065, { color: P.bengara, sides: 4, line: 'thin' });
  }); p.move(at[0], at[1], at[2]);
}

export class Tags {
  private hand: string | null = null; private handT = -9;
  /** Did she have this one in her hand just now, and not out of the fan? */
  lately(item: string): boolean { return this.hand === item && this.ctx.time - this.handT < 2.6; }
  readonly list: Tag[] = []; readonly glyphs: InkGlyphs; readonly row = new Float32Array(8);
  constructor(readonly ctx: SceneCtx, readonly g: Stage, cap: number) { this.glyphs = ink.signs(ctx, cap * 2); ctx.onUpdate((dt) => { const h = game.held(); if (h) { this.hand = h; this.handT = ctx.time; } for (const t of this.list) if (t.beckon) t.breathe(ctx.time, dt); }); }
  add(d: TagDef): Tag { const t = new Tag(this, d); this.list.push(t); this.g.addTarget(t); return t; }
  get(id: string): Tag { const t = this.list.find((x) => x.def.id === id); if (!t) throw new Error(`no tag "${id}"`); return t; }
  build(): void { const p = this.ctx.geo(70), q = this.ctx.geo(72); for (const t of this.list) t.make(t.def.late ? q : p); if (p.nv) this.paper = this.ctx.prop(p, { shadow: false }); if (q.nv) { this.later = this.ctx.prop(q, { shadow: false }); this.later.visible = false; } }
  /** The paper of everything that never moves: of what has a tag from the beginning, and of what gets it later. */ private paper: Mesh | null = null; private later: Mesh | null = null;
  /** All tags are there now. */
  wake(): void { if (this.later) this.later.visible = true; for (const t of this.list) if (t.def.late) t.show(true); }
  /** No tags any more but these. */
  clear(keep: readonly string[]): void { for (const t of this.list) if (!keep.includes(t.def.id)) t.show(false); if (this.paper) this.paper.visible = false; if (this.later) this.later.visible = false; }
  restore(): void { for (const t of this.list) t.restore(); }
  get busy(): boolean { for (const t of this.list) if (t.busy) return true; return false; }
  splash(t: Tag): void { const { x, y, z } = t.pos, q = x + HX * t.size; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; fx?.mark('dot', q, y, z + 0.06, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0, { size: t.size * 0.16, life: 0.32, color: '#a3341f', alpha: 0.8, from: 0.8 }); } }
}
