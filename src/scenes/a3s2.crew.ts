/**
 * III-2: the thread that runs through the scene. Who is there, what they all do (speak, point and call, light letters), what she carries, and what
 * every part of the scene needs: windows, lamps, goods, her name's set of signs.
 */
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { LanternOne, LOOKS, type LanternAct, type LanternLook } from '../chars/lantern';
import { Vector3 } from 'three';
import { spotOf, type Actor, type Spot } from '../core/actor';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { stage, type Stage, type Voice } from '../game';
import type { Lamp, LampLetters, Lights } from '../game/lamps';
import type { V2, V3 } from '../kit/geo';
import { toRomaji, type Envelope, type MarketSet } from '../lang';
import type { Goods } from './a3s2.goods';
import { C } from './a3s2.plan';
import type { Windows } from './a3s2.windows';

/** Her photograph, her piano, her hotel: the keepers of the lower street, the man at the gate, and somebody who has slept in a tree. */
const OWN = {
  keeper: { shape: 'bell', size: 1.34, coat: '#3f6b62', trim: '#e3b653', paper: '#ffe0a2', hat: 'cap', hatColor: '#24443e', buttons: true, gloves: '#efe6d4', boots: '#3b2a22', fat: 1.15, word: C.hut },
  photo: { shape: 'box', size: 1.16, coat: '#4c7480', trim: '#e9d9bd', paper: '#ffd898', hat: 'none', scarf: '#d99a34', gloves: '#e9d9bd', word: C.camera },
  pianist: { shape: 'drop', size: 1.24, coat: '#39304a', trim: '#f4e7cb', paper: '#ffd7a4', hat: 'none', gloves: '#ffffff', word: C.piano },
  host: { shape: 'round', size: 1.22, coat: '#a9606a', trim: '#f4e7cb', paper: '#ffd092', hat: 'night', hatColor: '#33538a', gloves: '#e9d9bd', word: C.hotel },
  sleeper: { shape: 'barrel', size: 0.98, coat: '#5a6b8e', trim: '#f4e7cb', paper: '#ffd690', hat: 'night', hatColor: '#a9606a', word: C.fir },
} as const satisfies Record<string, LanternLook>;
export type Who = 'chika' | 'moka' | keyof typeof OWN;
const NAMES: Record<Who, string> = { chika: 'Chika', moka: 'Moka', keeper: 'the gatekeeper', photo: 'the photographer', pianist: 'the pianist', host: 'the innkeeper', sleeper: 'somebody in a tree' };
const PITCH: Record<Who, number> = { chika: 4, moka: -7, keeper: -2, photo: 1, pianist: 3, host: -4, sleeper: -6 };

/** One thing she carries over her head or in front of her. */
export interface Held { kind: 'board' | 'parcel' | 'lamp'; id: string; /** metres above her feet, metres ahead */ up: number; ahead: number; follow(x: number, y: number, z: number, yaw: number): void; /** it goes back where it came from */ back(): void }

export class Town {
  readonly g: Stage;
  L!: Lights; letters!: LampLetters; goods!: Goods; windows!: Windows;
  readonly cast = {} as Record<Who, LanternOne>;
  /** A show is on: nobody hangs or takes anything now. */ busy = false;
  hand: Held | null = null;
  private readonly voices: Partial<Record<Who, Voice>> = {};
  constructor(readonly ctx: SceneCtx, readonly env: Envelope, readonly goodsOf: MarketSet) {
    this.g = stage(ctx, { card: 'later', sheets: 14, signs: 40, ground: 'snow', warm: '休木人大中小夜' }); this.g.full = () => this.hand !== null;
  }
  async people(): Promise<void> {
    const { ctx } = this, add = (id: Who, look: LanternLook): void => { const a = new LanternOne(look, id); ctx.actor(a, [0, -40, 0]); this.cast[id] = a; };
    add('chika', LOOKS.chika); add('moka', { ...LOOKS.moka, word: C.coffee }); for (const id of Object.keys(OWN) as (keyof typeof OWN)[]) { await ctx.breathe(); add(id, OWN[id]); }
    for (const id of ['photo', 'pianist', 'host', 'sleeper'] as const) this.cast[id].visible = false;
  }
  /** Nobody works for people who are not there: whoever is hidden is left out of the round until he comes back. */
  present(): void { const l = this.ctx.actors; for (let i = 0; i < this.shy.length; i++) { const a = this.shy[i], k = l.indexOf(a); if (a.visible ? k < 0 : k >= 0) { if (k < 0) l.push(a); else l.splice(k, 1); } } }
  /** Who comes and goes. */ readonly shy: Actor[] = [];
  /** Leaving: the scene looks after those in its list, the hidden ones are ours. */
  watch(...a: Actor[]): void { if (!this.shy.length) this.ctx.own({ dispose: () => { for (const x of this.shy) if (!this.ctx.actors.includes(x)) x.dispose(); } }); this.shy.push(...a); }
  get her(): Courier { return this.ctx.player as Courier; }
  get chika(): LanternOne { return this.cast.chika; }
  is(k: string): boolean { return this.g.is(k); }
  mark(k: string, v: boolean | number | string = true): void { this.g.mark(k, v); }

  // ───────────────────────────────────────── speaking, pointing, light

  voice(id: Who): Voice { const a = this.cast[id]; return (this.voices[id] ??= this.g.speaker({ id, name: NAMES[id], folk: 'lantern', at: { pos: a.pos, lift: a.top + 0.2 }, pitch: PITCH[id] })); }
  /** A line. `act` goes with it. Resolves when it has been read. */
  say(id: Who, text: string, k: { act?: LanternAct; romaji?: string; hold?: number; words?: readonly string[] } = {}): Promise<void> {
    if (k.act) void this.cast[id].play(k.act);
    return this.voice(id).say(/^[a-z]/.test(text) ? text : { text, ...(k.romaji !== undefined ? { romaji: k.romaji } : {}), ...(k.words ? { words: k.words } : {}) }, { now: true, ...(k.hold !== undefined ? { hold: k.hold } : {}) });
  }
  pan(x: number): number { return Math.max(-0.8, Math.min(0.8, (x - this.ctx.cam.cam.position.x) / 11)); }
  /** Chika stops, points at the thing (never at its sign) and says what it is. With yoshi: a second time, and it is in order. */
  async call(at: V3, word: string, k: { yoshi?: boolean; lamps?: readonly (Lamp | null)[]; quick?: boolean } = {}): Promise<void> {
    const c = this.chika, q = k.quick ? 0.72 : 1; c.lookAt([at[0], at[1], at[2]]); await c.turnTo([at[0], at[2]] as unknown as Spot); void c.play('point', { speed: 1 / q });
    if (k.lamps) void this.spell(k.lamps); void this.say('chika', word, { hold: 0.6 }); await this.ctx.wait(0.9 * q); if (k.yoshi) await this.good(word, q); c.lookAt(this.her);
  }
  async good(word: string, q = 1): Promise<void> { audio.sfx('whistle', { gain: 0.3 }); void this.chika.play('yoshi'); void this.say('chika', `${word}、ヨシ！`, { hold: 0.6, romaji: `${toRomaji(word)}, yoshi!` }); await this.ctx.wait(1.0 * q); }
  /** Letters light one after the other, each with its own note. */
  async spell(l: readonly (Lamp | null)[], k: { to?: number; gain?: number; step?: number } = {}): Promise<void> {
    for (const x of l) { if (!x || !x.visible) continue; audio.beat(x.char, k.gain ?? 0.8, this.pan(x.pos.x)); void this.glow(x, 1.35, 0.07).then(() => this.glow(x, k.to ?? 1, 0.4)); await this.ctx.wait(k.step ?? 0.16); }
  }
  async glow(l: Lamp, to: number, s = 0.4): Promise<void> { const a = l.lit; await this.ctx.tween(s, (k) => { l.lit = a + (to - a) * k; l.touch(); }); }
  lit(l: readonly (Lamp | null)[], k: number): void { for (const x of l) if (x) { x.lit = k; x.touch(); } }

  /** Light without a surface of its own: at once, or growing from its middle. */
  lamp(ch: number, on: boolean, at?: V3): void { const r = this.ctx.reveal; if (!on) r.set(ch, 0); else if (at) void r.flood(ch, at, { seconds: 0.9, reach: 14 }); else r.set(ch, 1); }
  flood(ch: number, at: V3, seconds = 2.0, reach = 9): Promise<void> { return this.ctx.reveal.flood(ch, at, { seconds, reach }); }
  give(word: string, at: V3, k: { seconds?: number; reach?: number } = {}): Promise<void> { return this.ctx.name(word, at, k); }

  // ───────────────────────────────────────── carrying one thing

  carry(h: Held): void { this.hand = h; this.her.settle(h.kind === 'lamp' ? 'holdOut' : 'carry'); this.place(); }
  /** Her hands are free again; what she held is somebody else's business. */
  drop(): Held | null { const h = this.hand; this.hand = null; this.her.settle('stand'); return h; }
  /** Whatever she holds goes home by itself. */
  back(): void { const h = this.drop(); if (h) { audio.sfx('unhang', { gain: 0.6 }); h.back(); } }
  place(): void { const h = this.hand; if (!h) return; const p = this.her.pos, a = this.her.yaw; h.follow(p.x + Math.sin(a) * h.ahead, p.y + this.her.air + h.up, p.z + Math.cos(a) * h.ahead, a); }
  /** The street is long: for anything more than a few steps away she runs, and when a key is held down she gets faster (as in the valley of I-4). */
  legs(): void {
    const { ctx, her } = this, walk = her.walkTo.bind(her), v0 = her.speed, own = her as { walkTo?: Courier['walkTo'] }, goal = new Vector3(); let fast = false, held = 0;
    her.walkTo = (to, o = {}) => { spotOf(to, her.pos.y, goal); fast = o.speed === undefined && !o.free && goal.distanceTo(her.pos) > 6.5; return walk(to, fast ? { ...o, speed: 4.4 } : o); };
    ctx.onUpdate((dt) => { const a = ctx.app.input.axis, keys = !ctx.app.input.locked && (a.x || a.y); held = keys ? Math.min(1.6, held + dt) : 0; her.speed = v0 + 1.8 * ease.soft(Math.max(0, held - 0.6)); her.running = (fast && her.walking) || held > 1.1; });
    ctx.own({ dispose: () => { delete own.walkTo; her.speed = v0; her.running = false; } });
  }
  goTo(to: V2 | V3, face?: Spot | number): Promise<boolean> { return this.her.walkTo(to as Spot, face === undefined ? {} : { face }); }
}
