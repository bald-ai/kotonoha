/**
 * Rings and hollows: "what should this be?". She puts a sign in, the world obeys at once. Rules in hollows.ts. A hollow that is empty looks like every place
 * that waits for a word: a leaf that is missing (sheets.ts, EMPTY).
 *
 *   g.ring({
 *     id: 'guard', at: [3.9, 0.6, 3],
 *     signs: { 木: async () => { … a tree grows … }, 水: () => wave(), 月: () => nod() },     // one hollow: what each sign does here
 *   });
 *   g.ring({
 *     id: 'mirror', slots: [[-0.9, 9.4, -12.5], [0.9, 9.4, -12.5]],                           // two hollows: they fuse
 *     makes: { 明: async () => { … } },
 *   });
 *   g.ring({ id: 'gate', at: [0, 2.9, -7.4], fixed: ['門'], keep: true, makes: { 問: ask, 聞: listen, 間: part, 開: open } });
 *
 * A sign this place has no use for is a joke and pops out at once, also from the first of two hollows; one that fits stays there and glows, and the other hollow calls.
 * A real character nobody asked for is still made and shown.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { store } from '../core/store';
import type { InteractDef } from '../core/interact';
import { ink } from '../ink/app';
import type { V2, V3 } from '../kit/geo';
import { fusionsUsing } from '../lang';
import type { Layout } from '../lang/types';
import type { About } from './diary';
import { game } from './game';
import { Hollows, newHollow, type HollowSave } from './hollows';
import { EMPTY, LEAF, type Sheet } from './sheets';
import { safely } from './safely';
import { crumb, joy } from './joy';
import { v3, whereTo, type Puzzle, type Stage, type Target, type Where } from './stage';

export interface RingAct { /** false right after a reload: jump to the end, no show. */ readonly live: boolean; readonly ring: Ring; readonly sign: string }
type Act = (a: RingAct) => void | Promise<void>;
interface Foot { readonly at: Where; readonly r?: number }
export interface RingDef {
  id: string;
  /** Middle of the ring, for one hollow. */
  at?: Where;
  /** Several hollows, in the order of the parts. */
  slots?: readonly Where[];
  /** Parts that are there already: ['門']. */
  fixed?: readonly string[];
  /** Only this arrangement counts: 'tb' for hollows on top of each other. */
  layout?: Layout;
  /** How the joined sign shows itself: 'paper' (default) on a patch of white, 'ink' without it, when what lies behind is light and calm. */
  melt?: 'paper' | 'ink';
  /** It answers with a sound of its own: no sound for the joining. */
  mute?: boolean;
  /** What single signs do here. */
  signs?: Readonly<Record<string, Act>>;
  /** What characters made here do. */
  makes?: Readonly<Record<string, Act>>;
  /** Any other sign or character. Return true when you did something with it. */
  other?: (sign: string, made: boolean) => boolean | void | Promise<boolean | void>;
  /** Is the world ready to obey? Return false and the sign goes in, but nothing is confirmed and no handler runs: `early` does (手 in the gate too soon). */
  ready?: (sign: string) => boolean;
  early?: (sign: string) => void | Promise<void>;
  /** A sign was just laid in, before anything happens. */
  put?: (sign: string, ring: Ring) => void;
  /** It came out again: she took it back, or it popped out. */
  out?: (sign: string, ring: Ring) => void;
  /** Clicked while something lies in it. Return true when that was enough (the next actor, please); otherwise the fan opens. */
  tap?: (sign: string, ring: Ring) => boolean | void;
  /** The slip with the meaning waits until the place has obeyed: first she sees what it does, then she reads what it is called. A function shows it itself. */
  slow?: boolean | ((sign: string) => void);
  /** Two hollows that each have a sign of their own: ['日', '月']. Whichever of them she puts it on, the leaf goes to its own. */
  own?: readonly string[];
  /** Leaves stay in the ring (the gate). Default false: they are used up and the ring is free again. */
  keep?: boolean;
  /** It can only mean one leaf now: its sign. A click with nothing in her hand sends that one there. */
  sure?: () => string | null;
  /** What solves it, for the fox: the signs to put in, in order. */
  wants?: readonly string[] | (() => readonly string[] | null);
  /** What it is called in hint lines: 'empty ring'. */
  thing?: string;
  clue?: { at: Where; name: string };
  /** Where the label of a new sign appears, when it would hide the show. Default: on the ring. */
  label?: Where;
  only?: readonly string[];
  when?: () => boolean;
  /** What a click gets while `when` says no (src/game/asleep.ts). Default: nothing is there; a ring you have modelled yourself is still there. */
  not?: InteractDef['not'];
  /** True while it is only busy for a moment: a leaf that is on its way waits in front of it instead of flying home. */
  soon?: () => boolean;
  /** Radius in metres. Default 0.42. */
  r?: number;
  /** The leaf hangs above, but the thing one wants to click is on the ground, or it is larger than the hollow: a second place that takes the same click and the same leaf. For several hollows one each. */
  foot?: Foot | readonly Foot[];
  /** false: something is standing there anyway (a ring of stones, a mirror, a frame), also while `when` says no. */
  drawn?: boolean;
  stand?: V2;
  /** For the puzzle ledger (docs/GATE.md §5). */
  about?: About;
}
/** From the stem of a leaf to its middle, in heights of the leaf. */
const STEM = 0.44;
const saves = () => store.section('hollows', () => ({}) as Record<string, HollowSave>);
const tmp = new Vector3();

class Slot implements Target {
  readonly id: string;
  readonly pos = new Vector3(); readonly mid = new Vector3();
  readonly purpose = 'set' as const;
  readonly size: number;
  /** The whole ring is the button, however big it is. */
  readonly r: number;
  readonly cord = 0;
  readonly stand?: V2;
  readonly only?: readonly string[];
  readonly foot?: { readonly pos: Vector3; readonly r: number };
  readonly not: InteractDef['not'];
  /** The leaf that lies here, or the place where one is missing. */
  readonly sheet: Sheet;
  constructor(readonly ring: Ring, readonly at: Where, readonly n: number) {
    this.id = ring.def.slots ? `ring:${ring.def.id}/${n}` : `ring:${ring.def.id}`; this.size = (ring.def.r ?? 0.42) * 1.35; this.r = Math.max(0.55, (ring.def.r ?? 0.42) * 1.1);
    if (ring.def.stand) this.stand = ring.def.stand;
    if (ring.def.only) this.only = ring.def.only;
    this.not = ring.def.not ?? (ring.def.drawn === false ? undefined : false);
    const l = ring.def.foot, f = !l ? undefined : 'length' in l ? l[n] : n === 0 ? l : undefined; if (f) { const v = new Vector3(); whereTo(f.at, v); this.foot = { pos: v, r: f.r ?? 0.9 }; }
    this.mid.copy(whereTo(at, this.pos)); this.sheet = ring.stage.sheets.add({ at: this.knot(), shape: EMPTY, size: this.size, visible: false });
    if ('pos' in at) { this.sheet.follow = at; this.sheet.offset.set(at.offset?.[0] ?? 0, (at.lift ?? 0) + (at.offset?.[1] ?? 0) + this.size * STEM, (at.offset?.[2] ?? 0) + 0.03); }
  }
  /** The stem: half a leaf above the middle. */
  knot = (): V3 => { whereTo(this.at, tmp); return [tmp.x, tmp.y + this.size * STEM, tmp.z + 0.03]; };
  active(): boolean { return this.ring.usable; }
  idle(): boolean { return !this.ring.waits; }
  soon(): boolean { return this.ring.busy || !!this.ring.def.soon?.(); }
  text(): string { return this.ring.hollows.save.in[this.n] ?? ''; }
  current(): string | null { return this.ring.hollows.save.in[this.n]; }
  take(item: string, s: Sheet): Promise<void> { return this.ring.put(this, game.bag.glyph(item) || item, s); }
  back(): void { this.ring.takeOut(this); }
  touch(): void { const g = this.current(); if (g && this.ring.def.tap?.(g, this.ring)) { audio.sfx('click'); return; } void this.ring.stage.choose(this); }
  show(glyph: string | null): void { const p = this.sheet; this.shown = false; p.gilt = p.tint = 0; p.set({ glyph: glyph ?? '', shape: glyph ? LEAF : EMPTY }); if (glyph) p.grow = 1; else if (!this.ring.waits) p.grow = 0; p.touch(); }
  flutter(): void { void this.sheet.push(0.5, 1.2); }
  needs(): readonly string[] { const own = this.ring.def.own?.[this.n]; return own ? [own] : this.ring.asks; }
  thing(): Where | undefined { const w = this.ring.asks; return w.length && !w.some((g) => game.bag.has(g)) ? this.ring.def.clue?.at : undefined; } // (the leaf cannot be had yet: the picture goes to where the idea comes from)
  sure(): string | null { return this.ring.def.own?.[this.n] ?? this.ring.def.sure?.() ?? null; }
  beckon(on: boolean): void { this.sheet.beckon((on || this.ring.half) && !this.current()); }
  preview(glyph: string): void { if (this.current()) return; this.sheet.set({ glyph, shape: glyph ? LEAF : EMPTY }); this.shown = glyph !== ''; if (glyph) { this.sheet.grow = 1; this.sheet.touch(); } }
  /** A leaf lies here as a preview. */
  private shown = false;
  /** Every frame: the empty place is there while the ring waits for a word. (One that can be used, but only for fun, takes leaves without asking for any.) */
  watch(): void { if (this.sheet.visible) this.ring.stage.sheets.middle(this.sheet, this.mid); else this.mid.copy(this.pos); if (this.current() || this.shown) return; const p = this.sheet, on = this.ring.waits; if (p.visible !== on) { p.grow = on ? 0.01 : 0; p.touch(); if (on) void p.growTo(1, 0.45); } }
}

export class Ring implements Puzzle {
  readonly slots: Slot[];
  readonly hollows: Hollows;
  busy = false;
  constructor(readonly stage: Stage, readonly def: RingDef) {
    const at = def.slots ?? (def.at ? [def.at] : []), key = `${stage.ctx.id}/${def.id}`, all = saves();
    if (!at.length) throw new Error(`Ring "${def.id}" needs at or slots`);
    all[key] ??= newHollow(at.length);
    this.hollows = new Hollows({ slots: at.length, ...(def.fixed ? { fixed: def.fixed } : {}), ...(def.layout ? { layout: def.layout } : {}), alone: Object.keys(def.signs ?? {}) }, all[key], () => store.touch());
    this.slots = at.map((w, i) => new Slot(this, w, i));
    for (const s of this.slots) stage.addTarget(s);
    const moves = at.some((w) => 'pos' in w); stage.ctx.onUpdate(() => { for (let i = 0; i < this.slots.length; i++) { const s = this.slots[i]; if (moves) whereTo(s.at, s.pos); s.watch(); } });
    void stage.ctx.opened.then(() => this.restore());
  }
  get id(): string { return `ring:${this.def.id}`; }
  get usable(): boolean { return !this.busy && (this.def.when?.() ?? true); }
  /** It waits for a word now: `wants` names one, or there is no `wants`. */
  get waits(): boolean { return this.usable && (this.def.wants === undefined || this.wants() !== null); }
  /** The signs it waits for, and those the world obeys here. */
  get asks(): readonly string[] { return this.wants() ?? []; }
  get obeys(): readonly string[] { return Object.keys(this.def.signs ?? {}); }
  /** The character it shows now, or null. */
  get value(): string | null { return this.hollows.result()?.char ?? null; }

  private restore(): void {
    const m = this.hollows.result();
    if (m && !this.def.keep) { this.hollows.clear(); return; } // reloaded in the middle of it: she can do it again
    this.hollows.save.in.forEach((g, i) => this.slots[i].show(g)); // a leaf that waits for its other half waits on; one that never fitted here (older versions kept it) comes home
    if (!m) { const fits = this.fits(); for (const s of this.slots) if (s.current()) { if (fits) { s.sheet.gilt = 1; s.sheet.touch(); } else this.pop(s); } this.stage.beckon(false); return; }
    void this.obey(m.char, false);
    if (this.def.slow && !this.stage.asksFor(m.char) && !game.lex.knows(m.char)) game.confirm([m.char], `${this.stage.place}:${this.def.id}`, undefined, true); // closed between the deed and its slip
  }
  private actFor(sign: string): Act | undefined { return this.def.makes?.[sign] ?? this.def.signs?.[sign]; }
  private async obey(sign: string, live: boolean): Promise<boolean> { const f = this.actFor(sign); if (!f) return false; await safely(`${this.id} ${sign}`, () => f({ live, ring: this, sign })); return true; }

  async put(slot: Slot, glyph: string, s: Sheet): Promise<void> {
    const mine = this.def.own?.indexOf(glyph) ?? -1; if (mine >= 0 && mine !== slot.n && !this.slots[mine].current()) { slot = this.slots[mine]; await s.fly(slot.knot(), 0.45, { size: slot.size }); }
    const c = this.stage.ctx, situation = `${this.stage.place}:${this.def.id}`, old = this.hollows.put(slot.n, glyph);
    s.free(); slot.show(glyph); void slot.sheet.land(); c.app.touch.pop(slot.pos, 0.9, c.cam); c.app.ripple(slot.pos.x, slot.pos.y, slot.pos.z, 0.5);
    if (old) { const o = this.stage.sheets.add({ at: slot.knot(), glyph: old, size: slot.size }); void this.stage.home(o); }
    game.lex.see(glyph, situation);
    this.stage.progress();
    this.def.put?.(glyph, this);
    const m = this.hollows.result();
    if (!m) {
      if (!this.hollows.full && this.fits()) { void slot.sheet.gild(); joy(this.stage, v3(slot.pos), { size: slot.size, color: game.tint(glyph) }); audio.yes(1, this.slots.length, { pan: this.stage.pan(v3(slot.pos)) }); this.stage.beckon(game.held() !== null); return; } // it waits for its other half
      await this.refuse(slot, glyph);
      return;
    }
    if (this.def.ready && !this.def.ready(m.char)) {
      this.busy = true; if (this.def.early) await safely(`${this.id} early`, () => this.def.early!(m.char)); this.busy = false;
      if (!this.def.keep) this.pop(slot);
      return;
    }
    // What the place asks for is a yes. Any other sign the world obeys all the same, for the fun of it, and the leaf comes home.
    const joined = m.parts.length > 1, w = this.wants(), yes = this.def.wants === undefined || (!!w && (w.includes(glyph) || w.includes(m.char)));
    this.busy = true; if (!this.def.mute && yes) void slot.sheet.gild(0.5);
    if (joined && this.slots.length > 1) await this.melt(m.parts, m.char);
    else if (!this.def.mute && joined) audio.sfx('fuse');
    if (!this.def.mute) { const n = this.slots.length, pan = this.stage.pan(v3(slot.pos)); if (yes) { joy(this.stage, v3(slot.pos), { size: slot.size, color: game.tint(m.char) }); if (n > 1) audio.yes(n, n, { pan }); else audio.yes(0, 0, { pan }); } else audio.sfx('hang', { pan }); }
    this.hollows.made(m.char);
    if (joined && !m.parts.includes(m.char)) game.lex.made(m.char, m.parts, situation);
    // A sign without a tag in this place is confirmed by the first real thing it does.
    const own = this.def.slow, name = (): void => { if (this.stage.asksFor(m.char) || game.lex.knows(m.char)) return; if (typeof own === 'function') own(m.char); else game.confirm([m.char], situation, this.def.label ? v3(whereTo(this.def.label, tmp)) : v3(slot.pos)); };
    if (!this.def.slow) name();
    if (joined) game.bag.add(m.char, game.placeId(c));
    let used = await this.obey(m.char, true);
    if (!used && this.def.other) used = (await safely(`${this.id} other`, () => this.def.other!(m.char, joined))) === true;
    if (!used && joined) { audio.cue('secret'); void game.extra?.(m.char, c); void game.tell('fuse.extra'); }
    if (this.def.slow && !c.gone) name();
    if (used && yes) this.stage.fox.cheer();
    this.busy = false;
    if (!this.def.keep) { this.clear(); if (!yes && !joined && !c.gone) void this.stage.home(this.stage.sheets.add({ at: slot.knot(), glyph, size: slot.size })); }
    this.stage.progress();
  }
  /** What lies here can still become something this place waits for. (Without a list of its own: any real character.) */
  private fits(): boolean { const w = this.def.makes; return w ? fusionsUsing(this.hollows.parts).some((f) => f.result in w) : this.hollows.promising; }
  /** Two hollows, and one is full: the other one calls. */
  get half(): boolean { return this.slots.length > 1 && !this.hollows.empty; }
  /** Nothing in this place obeys: the leaf shakes its head and pops out, and the word does its best there for two seconds. */
  private async refuse(slot: Slot, glyph: string): Promise<void> {
    const c = this.stage.ctx;
    this.busy = true;
    const used = !!this.def.other && (await safely(`${this.id} other`, () => this.def.other!(glyph, false))) === true;
    if (!used) {
      audio.sfx('no', { pan: this.stage.pan(v3(slot.pos)) }); this.stage.met('wrong'); this.stage.fox.shrug(); crumb(this.stage, v3(slot.pos), slot.size); if (game.gag && game.lex.knows(glyph)) void game.gag(glyph, { at: v3(slot.pos), size: 0.8, ctx: c });
      await slot.sheet.shudder(0.55); if (c.gone) return;
    }
    this.busy = false;
    if (!used || !this.def.keep) this.pop(slot);
  }
  /** The leaf hops out and goes back into her bag. Without a slot: all of them. */
  pop(slot?: Slot): void {
    if (!slot) { for (const s of this.slots) this.pop(s); return; }
    const g = this.hollows.take(slot.n); slot.show(null); if (g) this.def.out?.(g, this); if (g) { const s = this.stage.sheets.add({ at: slot.knot(), glyph: g, size: slot.size }); void this.stage.home(s); }
  }
  takeOut(slot: Slot): void { this.pop(slot); this.stage.progress(); }
  /** Empty the ring. */
  clear(): void { this.hollows.clear(); for (const s of this.slots) s.show(null); }
  /** The parts slide together into the new sign: between the hollows, and never small. */
  private async melt(parts: readonly string[], char: string): Promise<void> {
    const c = this.stage.ctx, cam = c.cam, mid = new Vector3(), n = this.slots.length;
    for (const s of this.slots) mid.add(s.pos);
    mid.divideScalar(n);
    const { at: position, k } = this.stage.nearer([mid.x, mid.y, mid.z + 0.1]), span = this.slots[0].pos.distanceTo(this.slots[n - 1].pos);
    const tall = Math.max(0.7, span * 0.75, (0.24 * Math.min(c.app.height, c.app.width * 0.7)) / cam.pixelsPerMetre(mid.x, mid.y, mid.z)), size = tall * k;
    const seats = this.slots.map((s) => { tmp.copy(s.pos).sub(mid); return { x: 0.5 + tmp.dot(cam.right) / tall, y: 0.5 - tmp.dot(cam.up) / tall, size: (s.size * 0.6) / tall }; });
    for (const s of this.slots) void s.sheet.growTo(0, 0.25);
    const fade = this.stage.patch(position, size, 2.3, this.def.melt !== 'ink'), q = cam.cam.quaternion.setFromRotationMatrix(cam.cam.matrixWorld);
    fade(await ink.fuse(c, { parts: [...parts], result: char, place: { position, size, rotation: [q.x, q.y, q.z, q.w] }, ...(this.def.fixed ? {} : { seats }) }));
  }

  // ───────────────────────────────────────── for the fox

  private wants(): readonly string[] | null { const w = this.def.wants; return typeof w === 'function' ? w() : (w ?? null); }
  open(): boolean { const w = this.wants(); return !!w && this.usable && !this.stage.is(`${this.def.id}.solved`) && w.some((g, i) => this.hollows.save.in[i] !== g); }
  look() { return { at: this.slots[0].at, thing: this.def.thing ?? 'ring' }; }
  think() { return this.def.clue ? { a: this.def.clue.at, aName: this.def.clue.name, b: this.slots[0].at, bName: this.def.thing ?? 'ring' } : null; }
  sign(): string | null { const w = this.wants(); return w?.find((g, i) => this.hollows.save.in[i] !== g) ?? null; }
  async show(): Promise<void> { const w = this.wants(); if (!w) return; const lies = this.hollows.save.in, open = w.map((_, i) => i).filter((i) => lies[i] !== w[i] && game.bag.has(w[i]));
    const i = open.find((k) => lies[k]) ?? open[0]; if (i !== undefined) await this.stage.bring(this.slots[i], w[i]); } // what lies in the wrong hollow first: else the same sign comes to the empty one, too, and that is never right
  get about(): About | undefined { return this.def.about; }
  /** The puzzle is over: the fox stops caring about it. */
  solved(): void { this.stage.mark(`${this.def.id}.solved`); }
  report(): unknown { return { id: this.def.id, open: this.open(), usable: this.usable, in: [...this.hollows.save.in], made: [...this.hollows.save.made], value: this.value, wants: this.wants() }; }
}
