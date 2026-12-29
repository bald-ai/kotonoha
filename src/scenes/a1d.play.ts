/**
 * a1d, what happens. The world is driven by its state: where the line lies, where the dot lies, and a few facts. Every thing moves towards what its sign says by itself
 * (update), so nothing can be interrupted in the wrong moment, and after a reload everything is simply where it belongs.
 *
 *   line   stone (on his knees) · hand · one two flat up sky pine three (hollows) · hill
 *   dot    crow · slab (it has put it down) · hand · fat ear ice (hollows) · hill
 *   facts  over (the brook) · up (the stairs) · got (the dot) · dog (it was one, once) · fetched · laid · lit · hill
 */
import { Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { Crow, SmallStone, type Courier } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { fx } from '../fx';
import { game, stage, type Stage, type StrId } from '../game';
import { clamp, len2, lerp, type V2, type V3 } from '../kit/geo';
import { StoneDog } from './a1d.dog';
import { Below, PRACTICE, Stars } from './a1d.dress';
import { Hill, onHill } from './a1d.hill';
import { buildLand, type Things, type Words } from './a1d.land';
import { Lines, type Hollow, type Lie, type Loose, type SlabDef } from './a1d.lines';
import { AT, BROOK, CLEAR, DAY, DUSK, HOPS, NIGHT, SHOTS, STAIRS, Y, stepZ } from './a1d.plan';

const FACTS = ['over', 'up', 'got', 'dog', 'fetched', 'laid', 'lit', 'hill'] as const;
type Fact = (typeof FACTS)[number];
type Puzzle = 'brook' | 'stairs' | 'crow' | 'big' | 'throw' | 'stay' | 'torch' | 'ear' | 'nose' | 'way';
type Region = 'west' | 'yard' | 'up';
/** What the fox would do next. */
interface Next { kind: 'line' | 'dot' | 'lay' | 'walk' | 'throw' | 'ring' | 'wait' | 'nose'; id?: string; at: V3; thing: string }

const UPQ = new Quaternion(), YAX = new Vector3(0, 1, 0), v = new Vector3(), v2 = new Vector3();
/** The ledge is his place; from there he leaps. */
const BLOCK: V3 = [AT.block[0], AT.block[1], AT.block[2]], READY: V3 = [AT.ready[0], AT.ready[1], AT.ready[2]], HOME_YAW = -0.42;
/** Where she stands on the paw when it lifts her. */
const PAW: V3 = [AT.paw[0], 2.84, -15.4];
const WHERE_HE_STANDS = 0.70 * 4.6; // height of his mouth

export class Play {
  readonly g: Stage; L!: Lines; t!: Things; dog!: StoneDog; hill!: Hill; crow!: Crow; small!: SmallStone;
  stars!: Stars; below!: Below; private glow!: ReturnType<SceneCtx['light']>[]; private flame!: ReturnType<SceneCtx['light']>; private lamp!: ReturnType<SceneCtx['light']>; private bridge!: ReturnType<SceneCtx['light']>;
  readonly is: Record<Fact, boolean> = { over: false, up: false, got: false, dog: false, fetched: false, laid: false, lit: false, hill: false };
  /** Where the big one belongs: in its old place, or behind the slab at the edge, since it has seen the line. */
  private get home_(): V3 { return this.g.is('ready') ? READY : BLOCK; }
  /** Somebody is doing something important: the camera and the everyday loops wait. */
  show = 0; private open = false; private w!: Words;
  // things and where they are on their way to
  private hopK = -0; private tenK = -0; private stepK = -0; private skyK = -0; private koishiAt = 0; big = -0;
  /** The dog: at home, on its way out, standing on the hill with the line, on its way back. */
  mode: 'home' | 'out' | 'held' | 'back' | 'hill' = 'home'; private run = 0; private mouth = 0;
  private crowAt = new Vector3(); private wantShot = 'main'; private wide = 0; private near: { shot: string; x: number; z: number; t: number } | null = null; private sign = '人';

  constructor(readonly ctx: SceneCtx) { this.g = stage(ctx, { warm: '一二三十日目田大天太犬人木本水氷火', ground: (x, z) => (ctx.player.pos.y > 1 ? 'stone' : Math.abs(x - brookX(z)) < 1 ? 'stone' : 'grass') }); }
  get her(): Courier { return this.ctx.player as Courier; }
  fact(f: Fact, on = true): void { this.is[f] = on; this.g.mark(f, on); }
  private keep(): void { const w = this.L.where, tidy = (s: string): string => (s === 'mouth' || s === 'air' || s === 'me' ? 'hand' : s); this.g.mark('line', tidy(w.line)); this.g.mark('dot', tidy(w.dot)); }
  region(): Region { const p = this.her.pos; return p.y > Y.shop - 0.2 ? 'up' : p.x < brookX(p.z) ? 'west' : 'yard'; }
  get line(): string { return this.L.where.line; } get dot(): string { return this.L.where.dot; }

  // ───────────────────────────────────────────────────────────── build

  async build(): Promise<void> {
    const { ctx, g } = this, w = (this.w = { water: ctx.ch('二'), stone: ctx.ch('三'), gold: ctx.ch('田'), eye: ctx.ch('目'), dog: ctx.ch('犬'), hill: ctx.ch('大'), book: ctx.ch('本') });
    for (const f of FACTS) this.is[f] = g.is(f);
    this.small = ctx.actor(new SmallStone({ word: w.water }), [...AT.koishi[0]], 0.5); this.small.nav = null; await ctx.breathe();
    this.crow = ctx.actor(new Crow({ word: w.dog, scale: 2.1 }), [AT.block[0], Y.ledge + 4.4, AT.block[2]], -0.3); this.crow.nav = null; await ctx.breathe();
    this.dog = ctx.actor(StoneDog.make(w.dog), [...this.home_], HOME_YAW); this.dog.nav = null; await ctx.breathe();
    this.t = await buildLand(ctx, w); await ctx.breathe();
    this.hill = new Hill(ctx, w.hill); await ctx.breathe();
    this.L = new Lines(ctx, this.slabs()); await ctx.breathe(); this.stars = new Stars(ctx); this.glow = [[-1.5, 1.4, -13.2, 5.4], [4.0, 1.4, -13.2, 5.8], [9.4, 1.4, -13.2, 5.4]].map(([x, y, z, r]) => ctx.light([x, y, z], { r, color: '#ff7a30' })); for (const l of this.glow) l.power = 0; this.flame = ctx.light([AT.torch[0], AT.torch[1] + 1.5, AT.torch[2]], { r: 2.4, color: '#ffb455' }); this.flame.power = 0; this.lamp = ctx.light([AT.lamp[0], Y.ledge + 1.12, AT.lamp[2] + 0.1], { r: 2.2, color: '#ffc06a' }); this.lamp.power = 0; this.bridge = ctx.light([AT.paw[0] - 0.2, 4.7, -15.2], { r: 3.4, color: '#ffa04a' }); this.bridge.power = 0; this.below = new Below(ctx, w); await ctx.breathe();
    this.L.ready = (h) => this.fits(h);
    this.L.where.line = String(store.get('a1d.line') ?? 'stone'); this.L.where.dot = String(store.get('a1d.dot') ?? 'crow');
    this.voice = g.speaker({ id: 'small', name: 'the small stone', folk: 'stone', at: this.small, stamps: [[0.2, Y.ledge + 0.02, -10.0], [1.2, Y.ledge + 0.02, -9.9]], keeps: ['大'] }); g.signs.stampRoom(6, '#b8a27c', '大');
    this.t.book.onPage = (n) => { audio.sfx('page', { pitch: -n }); };
    this.signs(); this.uses(); this.hints(); this.restore(); await ctx.breathe();
    ctx.onUpdate((dt) => this.update(dt));
    ctx.zone([[11, -14.2], [16, -14.2], [16, -18.4], [11, -18.4]], { enter: () => { void this.carry(); } });
    ctx.zone([[11, -22], [16, -22], [16, -18.6], [11, -18.6]], { enter: () => { if (this.is.hill) void this.leave(); } });
    ctx.zone([[-15.6, 2.2], [-14.2, 2.2], [-14.2, 6.6], [-15.6, 6.6]], { enter: () => { if (!this.is.hill && this.open) void g.turnBack(); } });
    ctx.zone([[-5.9, -1], [18, -1], [18, 8], [-5.9, 8]], { enter: () => { if (!this.is.over) this.fact('over'); } });
    ctx.zone([[-6, -11.5], [18, -11.5], [18, -1.4], [-6, -1.4]], { enter: () => { if (!this.is.up) this.fact('up'); } });
    ctx.bounds.min.set(-18, -1.5, -13); ctx.bounds.max.set(19, 9, 9);
    ctx.app.report('a1d', () => (ctx.gone ? null : { busy: this.show > 0 || this.mode === 'out' || this.mode === 'back', line: this.line, dot: this.dot, mode: this.mode, next: this.next()?.kind ?? '' }));
  }
  private slabs(): SlabDef[] {
    const at = (p: readonly number[], h: number, yaw: number, d = 0.21): { at: V3; yaw: number; lean: number } => ({ at: [p[0] + Math.sin(yaw) * d, p[1] + h, p[2] + Math.cos(yaw) * d], yaw, lean: 0.045 });
    return [
      { id: 'one', base: '一', ...at(AT.one, 0.86, 0.10), size: 1.25, stand: [AT.one[0] + 0.3, AT.one[2] + 1.2], hollows: [{ id: 'one', takes: 'line', makes: '二', stroke: 1 }, { id: 'ten', takes: 'line', makes: '十', stroke: 1, when: () => this.is.over }], changed: (s, live) => this.brook(s, live) },
      { id: 'two', base: '二', ...at(AT.two, 0.86, 0), size: 1.25, stand: [AT.two[0] - 0.4, AT.two[2] + 1.2], hollows: [{ id: 'two', takes: 'line', makes: '三', stroke: 2 }], changed: (s, live) => this.stairs(s, live) },
      { id: 'sun', base: '日', ...at(AT.sun, 0.92, 0.09), size: 1.5, stand: [AT.sun[0], AT.sun[2] + 1.3], hollows: [{ id: 'flat', takes: 'line', makes: '目', stroke: 2 }, { id: 'up', takes: 'line', makes: '田', stroke: 2 }], changed: (s, live) => this.sun(s, live) },
      { id: 'big', base: '大', ...at(AT.big, 1.0, 0.14), size: 1.7, stand: [AT.big[0] - 0.3, AT.big[2] + 1.4], hollows: [{ id: 'sky', takes: 'line', makes: '天', stroke: 0 }, { id: 'fat', takes: 'dot', makes: '太', stroke: 3 }, { id: 'ear', takes: 'dot', makes: '犬', stroke: 3 }], changed: (s, live) => this.block(s, live) },
      { id: 'pine', base: '木', ...at(AT.pine, 0.74, 0.12), size: 1.1, stand: [AT.pine[0], AT.pine[2] + 1.2], hollows: [{ id: 'pine', takes: 'line', makes: '本', stroke: 4 }], changed: (s, live) => this.pine(s, live) },
      { id: 'ice', base: '水', ...at(AT.ice, 0.58, 0.06, 0.17), size: 0.9, stand: [AT.ice[0] + 0.2, AT.ice[2] + 1.0], hollows: [{ id: 'ice', takes: 'dot', makes: '氷', stroke: 1 }], changed: (s, live) => this.ice(s, live) },
    ];
  }
  /** Could what she holds go there? */
  private fits(h: Hollow): boolean { return (!h.when || h.when()) /* a place that cannot be seen yet takes no clicks: 十 lay over the golden line of 二 */ && this.L.where[h.takes] === 'hand' && !this.show && !(h.id === 'sky' && this.dogUp()) && !(h.id !== 'ice' && h.takes === 'dot' && this.line === 'sky'); }
  private dogUp(): boolean { return this.dot === 'ear' || this.mode !== 'home'; }

  // ───────────────────────────────────────────────────────────── what the signs do

  private brook(s: string, live: boolean): void {
    const on = s !== '一'; this.t.way.hop.on = on; if (!live) { this.hopK = on ? 1 : 0; this.tenK = s === '十' ? 1 : 0; return; }
    if (s === '十') { audio.sfx('rise', { gain: 0.6 }); for (let i = 0; i < 9; i++) { audio.sfx('tok', { delay: 0.15 + i * 0.11, pitch: i * 1.2 - 4, gain: 0.7 }); audio.sfx('plip', { delay: 0.12 + i * 0.11, gain: 0.5 }); } if (!this.ctx.named('十')) { this.ctx.flags.set('named.a1d.十'); this.g.confirm('十', 'brook', { at: [HOPS.b[0], 0.6, HOPS.b[1]], quiet: true }); } void this.g.tell('d1.ten'); return; }
    if (on) { audio.sfx('pool', { pan: -0.4 }); audio.sfx('rise', { gain: 0.6 }); fx.water([HOPS.b[0], Y.water + 0.05, HOPS.b[1]], { size: 0.8 }); if (!this.ctx.named('二')) void this.name('二', [HOPS.b[0], 0, HOPS.b[1]]); }
    else { audio.sfx('splash', { gain: 0.5, pan: -0.4 }); const p = this.her.pos; if (p.y < 1 && Math.abs(p.x - brookX(p.z)) < 1.1) { const e = p.x > brookX(p.z) - 0.2; this.hopTo(e ? [HOPS.east[0], 0, HOPS.east[1]] : [HOPS.west[0], 0, HOPS.west[1]]); } }
  }
  private stairs(s: string, live: boolean): void {
    const on = s === '三'; this.t.way.stairs.on = on; if (!live) { this.stepK = on ? 1 : 0; return; }
    audio.sfx('scrape', { gain: 0.8 }); audio.sfx('thud', { delay: 0.35, gain: 0.7 });
    if (on) { if (!this.ctx.named('三')) void this.name('三', [STAIRS.x, 1, stepZ(2)]); }
    else { const p = this.her.pos; if (p.y < Y.shop - 0.05 && p.z < stepZ(1) - 0.2 && Math.abs(p.x - STAIRS.x) < 1.3) this.hopTo([STAIRS.x, STAIRS.rise * 2, stepZ(1)]); }
  }
  /** The floor has gone from under her. */
  private hopTo(at: V3): void { const h = this.her, a = h.pos.clone(); h.stop(); h.hop(0.3); void this.ctx.tween(0.35, (k) => { h.pos.x = lerp(a.x, at[0], k); h.pos.z = lerp(a.z, at[2], k); h.pos.y = lerp(a.y, at[1], k); }).then(() => { h.pos.set(at[0], at[1], at[2]); }); }
  private sun(s: string, live: boolean): void {
    const { disc } = this.t; disc.eye = s === '目' ? 1 : 0; disc.field = s === '田' ? 1 : 0; if (!live) { disc.snap(); return; }
    disc.jump = 1; const at: V3 = [disc.at[0], disc.at[1], disc.at[2] + 0.4];
    if (s === '目') { audio.sfx('pop'); void this.staring(at); }
    else if (s === '田') { audio.sfx('grow'); fx.gold(at, { n: 14 }); void this.feeding(at); }
    else audio.sfx('tok', { gain: 0.6 });
  }
  /** The eye looks at her, then at the crow. The crow poses. */
  private async staring(at: V3): Promise<void> {
    const { ctx, t } = this, d = t.disc; d.look.x = -0.6; d.look.y = -0.7; d.brow = 0; await ctx.wait(0.9); if (this.line !== 'flat') return; if (!ctx.named('目')) { ctx.flags.set('named.a1d.目'); this.g.confirm('目', 'disc', { at }); } await ctx.wait(1.0); if (this.line !== 'flat') return;
    d.look.x = 1; d.look.y = 0.25; d.brow = 1; audio.sfx('ear'); if (this.dot === 'crow') { void this.crow.play('tilt'); await ctx.wait(1.2); if (this.line === 'flat') void this.crow.play('bow'); void this.g.tell('d1.eye'); }
  }
  /** Rice, and who comes to every field? It needs its beak for that. */
  private async feeding(at: V3): Promise<void> {
    const { ctx } = this; await ctx.wait(0.5); if (!ctx.named('田')) void this.name('田', at); if (this.dot !== 'crow') { if (this.line === 'up' && this.crow.pos.x > at[0] + 1) void this.crowTo([at[0] + 0.1, at[1] + 0.98, at[2] - 0.4]); return; }
    await ctx.wait(1.3); if (this.line !== 'up' || this.dot !== 'crow') return; this.show++;
    try {
      void this.crow.play('call'); audio.sfx('crow'); await ctx.wait(0.5);
      // it puts the dot down on the edge of the slab
      const from = new Vector3(); this.crow.beakAt(from); this.L.where.dot = 'air'; const to = this.dotOnSlab(); audio.sfx('boing', { gain: 0.4 }); void this.crowTo([at[0] + 0.1, at[1] + 0.98, at[2] - 0.4]);
      await ctx.tween(0.7, (k) => { this.L.dot.position.set(lerp(from.x, to[0], k), lerp(from.y, to[1], k * k) + Math.sin(k * Math.PI) * 0.8, lerp(from.z, to[2], k)); this.L.dot.scale.setScalar(0.3); this.L.dot.rotation.set(0, 0, k * 7); }, ease.linear);
      audio.sfx('tok'); this.L.where.dot = 'slab'; this.keep(); await ctx.wait(0.5); void this.g.tell('d1.rice');
    } finally { this.show--; }
  }
  private dotOnSlab(): V3 { return [AT.big[0] - 0.62, AT.big[1] + 2.06, AT.big[2] + 0.04]; }
  private async crowTo(to: V3): Promise<void> {
    const c = this.crow, a = c.pos.clone(), yaw = Math.atan2(to[0] - a.x, to[2] - a.z); this.crowAt.set(to[0], to[1], to[2]); audio.sfx('flutter'); c.yaw = yaw; const token = ++this.crowRun;
    void c.play('flap', { times: 3 }); const d = Math.max(0.9, Math.hypot(to[0] - a.x, to[1] - a.y, to[2] - a.z) / 9); await this.ctx.tween(d, (k) => { if (token !== this.crowRun) return; c.pos.set(lerp(a.x, to[0], k), lerp(a.y, to[1], k) + Math.sin(k * Math.PI) * 1.3, lerp(a.z, to[2], k)); }, ease.soft); if (token !== this.crowRun) return;
    c.relax(); c.settle('stand'); c.yaw = -0.3; if (this.line === 'up') void c.play('peck', { times: 3 });
  }
  private crowRun = 0; private crowRoof(): V3 { return [AT.shed[0] + 1.3, Y.shop + 2.84, AT.shed[2] + 0.3]; }
  private crowHome(): V3 { return this.is.dog ? [AT.shed[0] + 1.3, Y.shop + 2.84, AT.shed[2] + 0.3] : [this.home_[0] - 1.15, Y.ledge + 4.42, this.home_[2] + 0.5]; }

  private block(s: string, live: boolean): void {
    const d = this.dog; d.fat = s === '太' ? 1 : 0; if (!live) { this.skyK = s === '天' ? 1 : 0; return; }
    const at: V3 = [this.home_[0], Y.ledge + 2, this.home_[2] + 1.4];
    if (s === '太') { audio.sfx('grow', { pitch: -5 }); audio.sfx('creak', { delay: 0.3 }); this.ctx.cam.shake(0.15, 0.4); if (!this.ctx.named('太')) { this.ctx.flags.set('named.a1d.太'); this.g.confirm('太', 'block', { at, quiet: true }); } void this.g.tell('d1.fat'); }
    else if (s === '天') { audio.sfx('whoosh', { gain: 0.6 }); audio.sfx('rise'); fx.dust([this.home_[0], Y.ledge, this.home_[2] + 1], 'stone', { n: 14, size: 0.5 }); if (!this.ctx.named('天')) { this.ctx.flags.set('named.a1d.天'); this.g.confirm('天', 'block', { at, quiet: true }); } void this.g.tell('d1.sky'); }
    else if (s === '犬') void this.wakes();
    else if (this.L.where.dot !== 'ear' && this.dog.alive) void this.sleeps();
    if (s === '大' && this.skyK > 0.5) { audio.sfx('whoosh', { gain: 0.4 }); }
  }
  private pine(s: string, live: boolean): void {
    if (!live) { this.t.book.open = s === '本' ? 1 : 0; this.t.book.snap(); return; } if (s === '本') this.t.book.begin(); audio.sfx(s === '本' ? 'page' : 'fold'); if (s === '本') { if (!this.ctx.named('本')) void this.name('本', [AT.tree[0], 1.4, AT.tree[2]], true); void this.g.tell('d1.book'); audio.cue('secret'); }
  }
  private ice(s: string, live: boolean): void { if (!live) { this.t.ice.on = s === '氷' ? 1 : 0; this.t.ice.snap(); return; } if (s === '氷') void this.slides(); audio.sfx(s === '氷' ? 'chime' : 'plip', { gain: 0.6 }); if (s === '氷' && !this.ctx.named('氷')) { this.ctx.flags.set('named.a1d.氷'); this.g.confirm('氷', 'basin', { at: [AT.ice[0], AT.ice[1] + 1, AT.ice[2]], quiet: true }); } }
  /** The fox wants to drink. */
  private async slides(): Promise<void> { const { ctx, g } = this; if (this.is.lit) return; const a = this.t.ice.at; await g.fox.sit([a[0], a[1] + 0.52, a[2]], { look: this.her }); if (this.dot !== 'ice') { g.fox.follow(); return; } audio.sfx('chime', { pitch: 5, gain: 0.5 }); await g.fox.do('look'); await ctx.wait(0.5); g.fox.follow(); }
  /** A thing has shown her what the word means: colour, label, stamp. */
  private async name(word: string, at: V3, quiet = false): Promise<void> { audio.sfx('flood'); this.g.confirm(word, 'line', { at, quiet }); audio.cue('word'); await this.ctx.name(word, at, { seconds: 2.6, reach: 34 }); this.score(); }
  /** The tune of the place is one note short. While the line lies in a sign, the note is there. */
  private tune(): void { const l = this.line; audio.mood(l !== 'hand' && l !== 'stone' && l !== 'air' && l !== 'me' ? 'line' : 'gap'); }
  /** How much colour sky and ground have: a little more with every word, and all of it when the fire is lit. */
  private tint(): number { let n = 0; for (const w of ['二', '三', '田', '犬']) if (this.ctx.named(w)) n++; return this.is.lit ? 1 : n * 0.13; }
  private score(): void { this.tune(); this.ctx.reveal.tint(0, this.tint()); audio.layers(['二', '三', '田', '犬', '大'].filter((x) => this.ctx.named(x)).length + (this.is.hill ? 1 : 0), 6); audio.folk(this.is.hill ? 8 : this.is.lit ? 6 : this.is.dog ? 4 : 2); }

  // ───────────────────────────────────────────────────────────── the dog

  /** Moss and corners fall off, two ears, and it looks at her. Or it was asleep, on the ledge or on the hill. */
  private async wakes(): Promise<void> {
    const { ctx, dog } = this, first = !this.is.dog; this.show++;
    try {
      if (first) {
        void ctx.cam.play('ledge', 0.9); await ctx.tween(0.5, (k) => { dog.twitch = Math.sin(k * 25) * (1 - k); }); audio.sfx('chip'); await ctx.wait(0.35); if (this.crow.pos.x > 5) { void this.crow.play('startle'); audio.sfx('crow'); void this.crowTo(this.crowRoof()); }
        audio.sfx('giantstep'); audio.sfx('gravel'); ctx.cam.shake(0.4, 0.6); for (const x of [-1.4, 1.4]) fx.dust([this.home_[0] + x, Y.ledge + 0.1, this.home_[2] + 1.6], 'stone', { n: 14, size: 0.7 }); void ctx.tween(0.95, (k) => { dog.crust = Math.max(0.001, k); }, ease.in).then(() => { dog.crust = 1; }); await ctx.wait(0.4); this.fact('dog');
        dog.still = 0; void dog.play('shake'); fx.leaves([this.home_[0], Y.ledge + 3.4, this.home_[2] + 1], { green: true, n: 16 } as never); audio.sfx('wings', { pitch: -7 }); await ctx.wait(1.5); audio.sfx('giantstep', { gain: 0.7 }); ctx.cam.shake(0.25, 0.3);
        dog.lookAt(this.her); void this.name('犬', [this.home_[0], Y.ledge + 1, this.home_[2] + 1.5]); await ctx.wait(1.6); void dog.play('tilt'); void this.g.tell('d1.dog'); await ctx.wait(0.8);
      } else { dog.still = 0; audio.sfx('pop'); void dog.play('shake'); dog.lookAt(this.her); await ctx.wait(1.2); if (this.mode === 'hill') { if (!this.is.lit) { this.fact('laid', false); this.L.where.line = 'mouth'; this.mouth = 1; } this.show--; void this.back(++this.run); this.show++; } }
    } finally { this.show--; } if (this.mode === 'home') this.home(1.2);
  }
  /** It has seen the line, and now it cannot think of anything else: over to the edge. */
  private async eager(): Promise<void> {
    const { ctx, dog } = this; if (this.g.is('ready') || !dog.alive || this.mode !== 'home') return; this.show++; const a = dog.pos.clone(); dog.wag = 1; void dog.play('bark'); audio.sfx('bark', { pitch: -9 }); await ctx.wait(0.5); dog.settle('air'); audio.sfx('giantstep', { gain: 0.6 });
    this.g.mark('ready'); this.floor(); await ctx.tween(0.75, (k) => { dog.pos.set(lerp(a.x, READY[0], k), Y.ledge + Math.sin(k * Math.PI) * 1.9, lerp(a.z, READY[2], k)); }, ease.linear); dog.pos.set(...READY); dog.settle('crouch'); audio.sfx('giantstep'); ctx.cam.shake(0.35, 0.35); fx.dust([READY[0], Y.ledge + 0.1, READY[2] + 1], 'stone', { n: 12, size: 0.7 }); this.show--;
  }
  /** Nobody walks through a dog of stone. */
  private floor(): void { const r = this.g.is('ready'); this.t.body.block.on = !r; this.t.body.ready.on = r && this.mode === 'home'; }
  /** The dot is gone: a stone again, wherever it stands. */
  private async sleeps(): Promise<void> {
    const { dog } = this; if (this.mode === 'out' || this.mode === 'held') return; // on the hill, or on its way there: see fetch()
    if (this.mode === 'back') return; // it comes home first
    dog.settle('sit'); dog.lookAt(null); dog.still = 1; audio.sfx('tok', { pitch: -7 }); audio.sfx('thud', { gain: 0.6 }); fx.dust([dog.pos.x, dog.pos.y + 0.1, dog.pos.z + 1.2], 'stone', { n: 8, size: 0.5 }); await this.ctx.wait(0.1);
  }

  /** She throws. Whoever is awake over there cannot help it. */
  private async throw_(): Promise<void> {
    const { ctx, her, dog, hill } = this, token = ++this.run; this.show++; this.wantShot = 'hill'; void ctx.cam.play('hill', 1.3);
    try {
      if (len2(her.pos.x - AT.throw[0], her.pos.z - AT.throw[2]) > 1.2) await her.walkTo([...AT.throw]); await her.turnTo([...hill.lie.at]); const awake = dog.alive && this.mode === 'home';
      if (awake) { dog.settle('crouch'); dog.wag = 1; await ctx.wait(0.45); }
      const a = this.L.line.position.clone(), b = hill.lie.at; this.L.where.line = 'air'; this.pose(); void her.play('delight', { speed: 1.4 }); audio.sfx('whoosh');
      if (!awake) { await this.mist(a); return; }
      this.mode = 'out'; this.floor(); const H = this.holdAt(), d0 = dog.pos.clone(), y0 = dog.yaw; dog.settle('air'); audio.sfx('giantstep'); fx.dust([dog.pos.x, dog.pos.y + 0.1, dog.pos.z], 'stone', { n: 12, size: 0.7 }); ctx.cam.shake(0.3, 0.3); void this.small.play('大');
      await ctx.tween(1.45, (k) => {
        const u = Math.min(1, k * 1.02), m = this.L.line; m.position.set(lerp(a.x, b[0], u), lerp(a.y, b[1], u) + Math.sin(u * Math.PI) * 5.5, lerp(a.z, b[2], u)); m.quaternion.setFromAxisAngle(YAX, u * 12.56 * 2); this.L.stretch('line', lerp(1, hill.lie.len, u * u), lerp(0.094, hill.lie.wide, u * u));
        const q = clamp((k - 0.10) / 0.86, 0, 1); dog.pos.set(lerp(d0.x, H[0], q), lerp(d0.y, H[1], q) + Math.sin(q * Math.PI) * 6.5, lerp(d0.z, H[2], q)); dog.yaw = lerp(y0, Math.PI * 1.06, Math.min(1, q * 3)) * (q < 0.75 ? 1 : 1 - (q - 0.75) * 4) + (q < 0.75 ? 0 : (q - 0.75) * 4 * 0.02);
      }, ease.linear);
      dog.pos.set(H[0], H[1], H[2]); dog.yaw = 0.02; dog.settle('stand'); this.mouth = 1; dog.mouth = 1; this.L.where.line = 'mouth'; this.tune(); this.mode = 'held'; audio.sfx('tok', { pitch: -5 }); audio.sfx('giantstep', { delay: 0.05 }); ctx.cam.shake(0.25, 0.4); fx.dust([H[0], H[1], H[2] + 1], 'stone', { n: 10, size: 1 });
      fx.sparkle([H[0], H[1] + 4, H[2] + 3], { size: 4 }); this.g.saw('大', 'hill'); void this.big_(); audio.sfx('chime', { gain: 0.5 });
    } finally { this.show--; }
    void this.held(token);
  }
  /** Seven seconds of a very big word. */
  private async held(token: number): Promise<void> {
    const { ctx } = this; void this.small.play('大'); for (let i = 0; i < 28; i++) { await ctx.wait(0.25); if (token !== this.run) return; if (this.dot !== 'ear') { void this.stays(); return; } if (i === 12) void this.small.play('大'); if (i % 5 === 1) { const h = this.hill.strokes, q = onHill(...h[1 + (i % 2)][i % 20]); fx.smoke(q, { size: 1.6 }); audio.sfx('light', { gain: 0.25, pitch: 5 }); } if (i === 9 && this.foxy) { this.foxy = false; this.use('lose:dot'); } }
    void this.back(token);
  }
  /** Back with it, and at her feet. */
  private async back(token: number): Promise<void> {
    const { ctx, dog, her, hill } = this, has = this.line === 'mouth'; this.mode = 'back'; if (has) audio.mood('gap'); this.show++;
    try {
      dog.settle('crouch'); await ctx.wait(0.35); const d0 = dog.pos.clone(); dog.settle('air'); audio.sfx('giantstep', { gain: 0.6 });
      await ctx.tween(1.35, (k) => { dog.pos.set(lerp(d0.x, this.home_[0], k), lerp(d0.y, this.home_[1], k) + Math.sin(k * Math.PI) * 5.5, lerp(d0.z, this.home_[2], k)); dog.yaw = lerp(0.02, HOME_YAW, k); if (has) { this.shrink = k; } }, ease.linear); this.shrink = 1;
      dog.pos.set(...this.home_); dog.settle('sit'); audio.sfx('giantstep'); ctx.cam.shake(0.45, 0.4); fx.dust([this.home_[0], Y.ledge + 0.1, this.home_[2] + 1.6], 'stone', { n: 16, size: 0.8 }); her.hop(0.18); this.mode = 'home'; this.floor(); if (this.is.lit) this.g.mark('dogHome');
      if (has) { void dog.turnTo([her.pos.x, her.pos.y, her.pos.z]); await ctx.wait(0.25); void dog.play('drop'); await ctx.wait(0.55); const a = this.L.line.position.clone(); this.L.where.line = 'air'; this.mouth = 0; dog.mouth = 0; audio.sfx('tok', { pitch: -3 }); audio.sfx('sniff', { pitch: -9 }); await ctx.tween(0.45, (k) => { this.L.line.position.set(lerp(a.x, her.pos.x, k), lerp(a.y, her.pos.y + 1.29, k) + Math.sin(k * Math.PI) * 0.7, lerp(a.z, her.pos.z, k)); this.L.line.quaternion.setFromAxisAngle(YAX, her.yaw + (1 - k) * 6); this.L.stretch('line', lerp(3.2, 1, k), lerp(0.30, 0.094, k)); }); this.L.where.line = 'hand'; this.tune(); this.pose(); this.keep(); if (!this.is.fetched) { this.fact('fetched'); } void this.g.tell('d1.fetch'); dog.wag = 1; void dog.play('bark'); audio.sfx('bark', { pitch: -9 }); }
      if (this.dot !== 'ear') void this.sleeps();
    } finally { this.show--; } void token; void hill; this.shrink = 0; this.home(1.6);
  }
  private shrink = -0;
  /** A dog brings things back. A stone does not. */
  private async stays(): Promise<void> {
    const { ctx, dog, hill } = this; this.show++; this.run++;
    try {
      dog.still = 1; dog.lookAt(null); audio.sfx('tok', { pitch: -9 }); audio.sfx('thud'); audio.hush(0.2, 0.3); await ctx.wait(0.7); const a = this.L.line.position.clone(), b = hill.lie.at; this.L.where.line = 'air'; this.mouth = 0; dog.mouth = 0; audio.sfx('scrape'); audio.sfx('pebbles');
      const S = this.sitAt(), d0 = dog.pos.clone(); await ctx.tween(0.9, (k) => { this.L.line.position.set(lerp(a.x, b[0], k), lerp(a.y, b[1], k), lerp(a.z, b[2], k)); dog.pos.set(lerp(d0.x, S[0], k), lerp(d0.y, S[1], k), lerp(d0.z, S[2], k)); if (k > 0.5) dog.settle('sit'); }, ease.in);
      audio.sfx('giantstep'); ctx.cam.shake(0.5, 0.6); fx.dust([S[0], S[1], S[2] + 2], 'stone', { n: 14, size: 1.2 }); this.L.where.line = 'hill'; this.tune(); this.mode = 'hill'; this.fact('laid'); this.keep(); audio.hush(1, 1.5); void this.small.play('大'); void this.big_(); await ctx.wait(0.8); void this.g.tell('d1.stay'); await ctx.wait(1.6); this.moveSmall(2);
    } finally { this.show--; } this.home(1.4);
  }
  /** Nobody catches it: it falls into the mist. The crow has seen it. */
  private async mist(a: Vector3): Promise<void> {
    const { ctx, her, crow } = this; await ctx.tween(1.3, (k) => { this.L.line.position.set(lerp(a.x, a.x - 3, k), a.y + Math.sin(k * 2.2) * 3 - k * k * 14, lerp(a.z, -17.5, k)); this.L.line.quaternion.setFromAxisAngle(YAX, k * 14); }, ease.linear);
    this.L.line.visible = false; audio.sfx('glass', { gain: 0.4 }); await ctx.wait(0.8); audio.sfx('crow', { gain: 0.6 }); crow.pos.set(her.pos.x - 6, 0.5, -17); const to: V3 = [her.pos.x, her.pos.y + 2.3, her.pos.z]; this.L.line.visible = true; void crow.play('flap', { times: 4 }); crow.yaw = 0.5;
    const token = ++this.crowRun; await ctx.tween(1.6, (k) => { crow.pos.set(lerp(her.pos.x - 6, to[0], k), lerp(0.5, to[1] + 0.3, k), lerp(-17, to[2], k)); this.L.line.position.set(crow.pos.x, crow.pos.y - 0.12, crow.pos.z); this.L.line.quaternion.setFromAxisAngle(YAX, 0.3); this.L.stretch('line', 1, 0.094); }); this.L.where.line = 'hand'; this.pose(); audio.sfx('tok'); her.hop(0.1); void her.play('surprise'); this.keep(); if (token === this.crowRun) void this.crowTo(this.crowHome()); await ctx.wait(0.4);
  }
  /** Where it stands so that the line in its mouth is the first stroke of 大, and where it sits afterwards. */
  private holdAt(): V3 { const b = this.hill.lie.at; return [b[0] + 0.3, b[1] - WHERE_HE_STANDS + 0.1, b[2] + 0.4]; }
  private sitAt(): V3 { return [-4.4, -1.4, -28.9]; }

  // ───────────────────────────────────────────────────────────── fire, and what the hill is

  private async burn(): Promise<void> {
    const { ctx, hill, small, her } = this, run = hill.fires.run; this.show++;
    await ctx.cutscene(async () => {
      void ctx.cam.play('hill', 1.2); void her.turnTo([0, 8, -33]); void ctx.mood.to(DUSK, 4); ctx.reveal.tint(0, 1); await ctx.wait(0.6);
      // a spark over the gorge
      const a: V3 = [AT.torch[0], AT.torch[1] + 1.8, AT.torch[2]]; await fx.wind(a, [hill.lie.at[0] - hill.lie.len / 2, hill.lie.at[1], hill.lie.at[2]], { width: 0.12, seconds: 0.9 } as never); audio.hush(0.15, 0.3); await ctx.wait(0.4); audio.hush(1, 0.4); void ctx.tween(9, (k) => { this.stars.k = Math.max(this.stars.k, k); });
      void ctx.name('大', [hill.lie.at[0], hill.lie.at[1], hill.lie.at[2]], { seconds: 7, reach: 46 }); this.g.confirm('大', 'hill', { at: [2, 6.4, -9] });
      const stroke = (s: 'x' | 'y' | 'z', seconds: number, n: number) => { audio.sfx('bell', { pitch: [-9, -7, -2][n] }); audio.sfx('drum', { gain: 0.6, pitch: -5 }); audio.sfx('light', { pitch: n * 2 }); return ctx.tween(seconds, (k) => { run[s] = k; }, ease.linear); };
      await stroke('x', 1.2, 0); await stroke('y', 1.5, 1); await stroke('z', 1.4, 2); void ctx.mood.to(NIGHT, 5); small.lookAt([-30, 0, -40]);
    }, { skip: true });
    run.set(1, 1, 1, 0); this.fact('lit'); this.score(); this.show--; this.home(1.2); void this.g.tell('d1.big'); void this.voice.say('大', { now: true });
  }
  /** One small fire, and then it breathes in. */
  private async ear(): Promise<void> {
    const { ctx, hill, her, small, g } = this, L = this.L; this.show++; this.wantShot = 'hill'; void ctx.cam.play('hill', 1.0);
    if (len2(her.pos.x - AT.throw[0], her.pos.z - AT.throw[2]) > 1.2) await her.walkTo([...AT.throw]); await her.turnTo([...hill.dot.at]);
    await ctx.cutscene(async () => {
      const a = L.dot.position.clone(), b = hill.dot.at; L.where.dot = 'air'; this.pose(); void her.play('delight', { speed: 1.4 }); audio.sfx('whoosh'); await ctx.tween(1.1, (k) => { L.dot.position.set(lerp(a.x, b[0], k), lerp(a.y, b[1], k) + Math.sin(k * Math.PI) * 4, lerp(a.z, b[2], k)); L.dot.scale.setScalar(lerp(0.3, 1.6, k)); L.dot.rotation.set(0, 0, k * 9); }, ease.linear); L.where.dot = 'hill'; audio.sfx('tok'); audio.sfx('light', { pitch: 7 });
      await ctx.tween(0.6, (k) => { hill.fires.run.w = k; }); audio.hush(0, 0.4); await ctx.wait(1.0);
      // it breathes in. One ear comes up out of the wood, then the other
      audio.sfx('breathe', { pitch: -14 }); audio.cue('deep'); await ctx.tween(1.9, (k) => { hill.heave = k; ctx.cam.shake(0.05 + 0.1 * k, 0.1); }); audio.sfx('pop', { pitch: -9 }); audio.sfx('leaves'); fx.leaves([2, 6, -9], { n: 30 }); void ctx.tween(0.45, (k) => { hill.ears = ease.back(k); }, ease.linear); await ctx.wait(0.5);
      void ctx.cam.play('end', 2.4); audio.sfx('grow', { pitch: -10 }); void ctx.tween(1.4, (k) => { hill.heave = 1 - 0.7 * k; hill.awake = k; hill.tail = ease.back(k); }, ease.linear); await ctx.wait(0.4); audio.hush(1, 1.2); await ctx.tween(2.2, (k) => { hill.up = ease.soft(k); hill.turn = 0.55 * ease.soft(k); ctx.cam.shake(0.06, 0.1); });
      // it yawns, and then it opens its eyes, and there is its nose
      audio.sfx('breathe', { pitch: -10 }); await ctx.tween(1.5, (k) => { hill.yawn = Math.sin(k * Math.PI); ctx.cam.shake(0.12, 0.1); }, ease.linear); void g.fox.do('shiver'); await ctx.tween(0.35, (k) => { hill.eyes = k; }); void ctx.cam.play('nose', 1.8); void ctx.tween(1.6, (k) => { hill.turn = 0.55 + 0.45 * ease.soft(k); }); await ctx.wait(0.9);
    }, { skip: true });
    hill.fires.run.w = 1; hill.yawn = 0; hill.eyes = hill.up = hill.awake = 1; this.face = true; this.show--; void this.smells();
  }
  /** It is awake, its nose is in front of her, and it waits for what a courier does now. */
  private face = false; private readonly nose = new Vector3();
  private async smells(): Promise<void> { const { ctx, hill } = this; for (let n = 0; this.face && !this.show; n++) { audio.sfx('sniff', { pitch: -13 }); if (n % 2) fx.wind([this.nose.x, this.nose.y - 1, this.nose.z + 1], [this.her.pos.x, this.her.pos.y + 0.8, this.her.pos.z], { width: 0.12, quiet: true } as never); await ctx.tween(0.7, (k) => { if (!this.show) hill.sniff = Math.sin(k * Math.PI); }); await ctx.wait(1.5); } }
  /** Couriers bow to everything. And he shows it one more time, quite small. */
  private async hello(): Promise<void> {
    if (!this.face || this.show) return; const { ctx, hill, her, small, g } = this; this.show++; this.wantShot = 'nose';
    await ctx.cutscene(async () => {
      void ctx.cam.play('nose', 0.8); void her.turnTo([this.nose.x, 0, this.nose.z]).then(() => { void her.play('bow'); }); audio.sfx('tok', { gain: 0.5, pitch: -8 }); for (let i = 0; i < 2; i++) { audio.sfx('sniff', { pitch: -13 + i }); await ctx.tween(0.6, (k) => { hill.sniff = Math.sin(k * Math.PI); }); }
      void small.play('大'); void this.voice.say('大', { now: true }); g.confirm('犬', 'hill', { quiet: true }); await ctx.wait(1.5);
      // it has understood
      void ctx.cam.play('end', 1.4); void ctx.tween(0.4, (k) => { hill.wag = k * 1.6; }); await ctx.wait(0.8); audio.sfx('bark', { pitch: -17 }); audio.sfx('drum', { pitch: -6, gain: 0.8 }); ctx.cam.shake(0.45, 0.5); fx.leaves([0, 7, -9], { n: 60, size: 1.3 }); void her.play('surprise'); await ctx.tween(0.5, (k) => { hill.yawn = 0.55 * Math.sin(k * Math.PI); }, ease.linear);
      void ctx.tween(0.4, (k) => { hill.pant = k; }); audio.cue('solved'); await ctx.wait(0.9); g.keep('d1hill'); void g.tell('d1.came'); await ctx.wait(1.5);
      // and it lies down again, one paw across the gorge
      void ctx.tween(0.5, (k) => { hill.pant = 1 - k; }); await ctx.tween(2.2, (k) => { hill.up = 1 - k; hill.turn = 1 - k; hill.heave = 0.3 * (1 - k); hill.tail = 1 - k; hill.wag = 1.6 * (1 - k); }); ctx.cam.shake(0.6, 0.6); audio.sfx('giantstep'); void ctx.cam.play('paw', 1.3); void ctx.tween(1.8, (k) => { hill.eyes = 1 - k; hill.ears = 1 - 0.55 * k; }); await ctx.wait(0.4); await ctx.tween(0.9, (k) => { hill.bridge = k; }, ease.in); audio.sfx('giantstep', { pitch: -4 }); ctx.cam.shake(0.8, 0.8); fx.dust([AT.paw[0], Y.ledge, -12], 'stone', { n: 20, size: 1 }); audio.sfx('breathe', { pitch: -14 }); await ctx.wait(0.6);
    }, { skip: true });
    this.face = false; this.again(); this.fact('hill'); this.keep(); this.asleep(); this.score(); this.show--; this.home(1.8); void this.ahead();
  }
  /** The fox goes first: if it carries a fox, it carries a courier. */
  private async ahead(): Promise<void> { const { ctx, g } = this; await ctx.until(() => this.region() === 'up'); await g.fox.sit([AT.paw[0], Y.ledge + 0.1, -15.0], { look: this.her }); await ctx.until(() => this.her.pos.z < -12.4 || this.her.pos.y < 2.2); g.fox.follow(); }
  /** The first line has burned. He has another one on his knees, and the crow has found another round black thing: everything here can be tried again. */
  private again(): void { const w = this.L.where; w.line = 'stone'; w.dot = 'crow'; this.small.settle('holdOut'); const c = this.crowHome(); this.crow.pos.set(c[0], c[1], c[2]); this.L.settle(false); }
  /** As it lies from then on: one paw across the gorge, one ear up. */
  private asleep(): void { const h = this.hill; h.up = h.turn = h.pant = h.tail = h.yawn = h.eyes = h.wag = h.sniff = h.heave = h.lift = 0; h.awake = 1; h.bridge = 1; h.ears = 0.45; h.fires.run.set(1, 1, 1, 1); this.t.way.paw.on = true; }
  /**
   * The present at the end of the way. It is not quite asleep: it lifts her up in front of its face, and from there one can see down to the river. Somebody has read his big
   * word. They have lamps down there, and one line over.
   */
  private async carry(): Promise<void> {
    const { ctx, hill, her, small, g, below } = this; if (this.show || !this.is.hill || g.is('seen')) return; this.show++; this.near = null; her.stop(); g.fox.bag();
    await ctx.cutscene(async () => {
      if (len2(her.pos.x - PAW[0], her.pos.z - PAW[2]) > 0.5) await her.walkTo([PAW[0], her.pos.y, PAW[2]]);
      this.aloft = true; void ctx.cam.play('lift', 1.9); audio.sfx('breathe', { pitch: -13 }); audio.hush(0.45, 1.0); void ctx.tween(1.0, (k) => { hill.eyes = 0.62 * k; hill.ears = lerp(0.45, 1, k); }); await ctx.wait(0.35); audio.sfx('giantstep', { gain: 0.6 }); fx.leaves([PAW[0], Y.ledge + 1, PAW[2]], { n: 24, size: 1.1 }); void her.play('surprise');
      await ctx.tween(2.3, (k) => { hill.lift = k; hill.up = 0.62 * k; hill.turn = 0.9 * k; }, ease.soft); audio.sfx('sniff', { pitch: -13 }); void ctx.tween(0.8, (k) => { hill.sniff = Math.sin(k * Math.PI); }); void her.play('bow'); await ctx.wait(0.7); void her.turnTo([-40, her.pos.y, -40]); await ctx.wait(0.3);
      // down there
      const l = below.lamps; below.show(true); below.go(0.36); l.v.y = 0; l.lit(0.004); ctx.mood.pin(CLEAR); ctx.cam.cut('answer'); await ctx.wait(0.4); let n = 0; void g.tell('d1.row');
      void ctx.tween(5.0, (k) => { below.go(0.36 + 0.125 * k); }); await ctx.tween(2.9, (k) => { l.lit(0.92 * k); const m = Math.floor(k * 26); if (m > n) { n = m; audio.sfx('light', { gain: 0.22, pitch: 4 + (m % 5) * 2 }); } }, ease.linear); audio.sfx('rin', { gain: 0.6 } as never); await ctx.wait(0.5);
      await ctx.tween(0.4, (k) => { l.lit(0.92 + 0.08 * k); }); audio.sfx('tok', { gain: 0.5 }); await ctx.tween(2.0, (k) => { l.v.y = k; }, ease.linear); audio.hush(1, 0.3); audio.cue('solved'); g.confirm('目', 'valley', { quiet: true }); void g.tell('d1.answer'); await ctx.wait(0.4); g.keep('d1eye'); await ctx.wait(1.0);
      this.dark(); this.asleep(); her.pos.set(...PAW); ctx.cam.cut('paw');
    }, { skip: true });
    this.dark(); g.mark('seen'); this.aloft = false; her.pos.set(...PAW); this.asleep(); her.rescue(); audio.hush(1, 0.3); audio.sfx('giantstep', { pitch: -4, gain: 0.7 }); void small.play('proud', { seconds: 4 }); small.hop(0.35); /* (he has seen it, too) */ g.fox.show([PAW[0] + 0.5, Y.ledge + 0.2, PAW[2] - 1.2], Math.PI); g.fox.follow(); this.show--; this.home(1.2);
  }
  /** She stands on the lifted paw. */
  private aloft = false;
  /** Away from the river again. */
  private dark(): void { this.below.lamps.v.y = 0; this.below.lamps.lit(0); this.below.show(false); this.ctx.mood.pin({ fogNear: NIGHT.fogNear!, fogFar: NIGHT.fogFar!, mist: NIGHT.mist! }); }
  private async leave(): Promise<void> { if (this.left) return; this.left = true; await this.g.next(); }
  private left = false;

  // ───────────────────────────────────────────────────────────── what she can do

  /** Her arms, as they are for what she holds. */
  private pose(): void { const h = this.her, l = this.line === 'hand', d = this.dot === 'hand'; h.span = l ? 0.30 : 0.085; h.settle(l ? 'aloft' : d ? 'carry' : 'stand'); }
  private async take(w: Loose): Promise<void> {
    const { her, L } = this, m = w === 'line' ? L.line : L.dot, from = L.where[w]; if (from === 'hand') return; void her.play('reach', { speed: 1.5 }); const a = m.position.clone(), s = m.scale.clone(), was = from; L.where[w] = 'air'; this.tune(); audio.sfx('unhang'); L.settle(true); if (was === 'slab') { this.fact('got'); audio.cue('found'); if (!this.is.dog) void this.sits(); }
    await this.ctx.tween(clamp(her.pos.distanceTo(a) / 14, 0.25, 0.6), (k) => { const y = w === 'line' ? 1.29 : 0.8; m.position.set(lerp(a.x, her.pos.x, k), lerp(a.y, her.pos.y + y, k) + Math.sin(k * Math.PI) * 0.7, lerp(a.z, her.pos.z, k)); m.quaternion.setFromAxisAngle(YAX, her.yaw * k); const q = w === 'line' ? 1 : 0.3; m.scale.set(lerp(s.x, q, k), lerp(s.y, q, k), lerp(s.z, q, k)); });
    L.where[w] = 'hand'; audio.sfx('tok', { gain: 0.5, pitch: 3 }); this.pose(); this.keep(); if (was === 'stone') { audio.cue('found'); const k = this.small; k.settle('stand'); k.lookAt(her); void this.ctx.wait(0.7).then(() => { if (this.koishiAt === 0) { audio.sfx('say', { who: 'stone' }); void k.play('大'); } }); }
  }
  private async lay(id: string): Promise<void> {
    const { her, L } = this, f = L.hollow(id); if (!f) return; const w = f.h.takes, m = w === 'line' ? L.line : L.dot; if (L.where[w] !== 'hand') return; await her.turnTo([...f.lie.at]); const a = m.position.clone(), l = f.lie; UPQ.copy(m.quaternion); v2.copy(m.scale); L.where[w] = 'air'; this.pose(); void her.play('reach', { speed: 1.5 }); audio.sfx('whoosh', { gain: 0.35 });
    const q = new Quaternion(l.quat[0], l.quat[1], l.quat[2], l.quat[3]), q0 = m.quaternion.clone(), s0 = m.scale.clone(); await this.ctx.tween(clamp(a.distanceTo(v.set(...l.at)) / 11, 0.28, 0.6), (k) => { m.position.set(lerp(a.x, l.at[0], k), lerp(a.y, l.at[1], k) + Math.sin(k * Math.PI) * 0.6, lerp(a.z, l.at[2], k)); m.quaternion.slerpQuaternions(q0, q, k); if (w === 'line') m.scale.set(lerp(s0.x, l.len, k), lerp(s0.y, l.wide / 0.094, k), lerp(s0.z, Math.min(1.6, l.wide / 0.094), k)); }, ease.in);
    L.where[w] = id; L.set(w, l); this.tune(); audio.sfx('lacquer'); audio.sfx('tok', { delay: 0.03 }); fx.sparkle([l.at[0], l.at[1], l.at[2] + 0.2], { size: 0.7, quiet: true }); this.keep(); L.settle(true);
  }
  /** The line lies across her own shoulders: 人 and a line. */
  private async bigger(): Promise<void> {
    const { ctx, her, L } = this; this.show++; L.where.line = 'me'; const p = her.pos; void ctx.cam.play({ look: [p.x, p.y + 2.0, p.z - 0.5], eye: undefined, follow: 0, pitch: 9, yaw: 4, fov: 28, frame: [15, 8.4] } as never, 0.6); audio.sfx('lacquer'); audio.sfx('grow', { pitch: -7 }); this.g.saw('大', 'me');
    try { await ctx.tween(0.7, (k) => { this.big = ease.back(k); }, ease.linear); ctx.cam.shake(0.3, 0.3); audio.sfx('giantstep'); void this.small.play('大'); this.small.lookAt(her); await ctx.wait(2.6); audio.sfx('melt'); await ctx.tween(0.45, (k) => { this.big = 1 - k; }); } finally { this.big = 0; her.scale = 1; L.where.line = 'hand'; this.pose(); this.show--; }
    void this.g.tell('d1.me'); this.home(1.0); void her.play('look');
  }

  private uses(): void {
    const { ctx, g, L } = this, line = L.line, dot = L.dot;
    void ctx.until(() => this.is.over || (!this.show && ['stone', 'hand'].includes(this.line))).then(() => { g.show('line', { to: ['lose:line', 'hollow:one'], how: 'press', after: 3, until: () => this.is.over || !['stone', 'hand'].includes(this.line) }); });
    for (const s of L.slabs) for (const [i, h] of s.def.hollows.entries()) { const l = s.lies[i]; ctx.interact({ id: `hollow:${h.id}`, at: l.at, r: h.takes === 'dot' ? 0.36 : Math.min(0.5, l.len * 0.45), near: 5.2, priority: 0.35, label: h.takes === 'dot' ? 'Room for a dot' : 'Room for a line', when: () => this.fits(h) && !L.taken(s.def), not: () => { if (this.show || L.taken(s.def) || L.where[h.takes] === 'hand') return false; void this.nothing(s.def.id); return true; }, use: () => this.lay(h.id) }); }
    const near = (w: Loose): number => this.reach(w), stand = (w: Loose): V3 | undefined => this.before(w);
    const lose = (w: Loose, m: typeof line) => { ctx.interact({ id: `lose:${w}`, at: { position: m.position }, r: w === 'line' ? 0.55 : 0.42, get near(): number { return near(w); }, get stand(): V3 | undefined { return stand(w); }, priority: 0.3, label: w === 'line' ? 'A thick black line' : 'A black dot', when: () => !this.show && this.loose(w), not: () => false, use: () => this.take(w) }); }; lose('line', line); lose('dot', dot);
    ctx.interact({ id: 'me', at: { pos: ctx.player.pos }, lift: 0.75, r: 0.5, remote: true, pointer: true, priority: -0.1, label: 'You', when: () => !this.show && this.line === 'hand', not: () => false, use: () => this.bigger() });
    ctx.interact({ id: 'hollow:hill', at: this.hill.lie.at, r: 3.2, stand: [...AT.throw], priority: 0.25, label: 'Room for a line, far away', when: () => !this.show && this.line === 'hand' && this.region() === 'up' && !this.is.laid && this.mode === 'home', use: () => this.throw_() });
    // the word on the hill and the cold torch always answer, also when nothing can be done there yet
    ctx.interact({ id: 'word', at: this.hill.lie.at, r: 5, remote: true, quiet: true, priority: -0.5, label: 'A big word on the hill', when: () => !this.show && !this.face && !this.is.hill && (this.mode === 'home' || this.mode === 'hill'), use: () => this.askHill() });
    ctx.interact({ id: 'cold', at: [AT.torch[0], AT.torch[1] + 1.4, AT.torch[2]], r: 0.7, near: 1.6, priority: -0.2, label: 'A cold torch', when: () => !this.show && !this.is.laid && this.region() === 'up', not: () => (this.is.laid ? false : null), use: async () => { audio.sfx('tok', { gain: 0.5, pitch: -4 }); this.small.lookAt(this.her); void this.small.play('人'); await this.askHill(); } });
    ctx.interact({ id: 'hollow:dot', at: this.hill.dot.at, r: 1.6, stand: [...AT.throw], priority: 0.3, label: 'A small dark place', when: () => !this.show && this.dot === 'hand' && this.is.lit && !this.is.hill && this.region() === 'up', use: () => this.ear() });
    ctx.interact({ id: 'nose', at: { pos: this.nose }, lift: 0, r: 2.6, remote: true, priority: 0.4, label: 'A nose', when: () => this.face && !this.show, use: () => { void this.hello(); } });
    ctx.interact({ id: 'small', at: this.small, lift: 0.3, r: 0.45, near: 1.6, label: 'A very small stone', when: () => !this.show, use: () => (this.line === 'stone' ? this.take('line') : this.talk()) });
    ctx.interact({ id: 'crow', at: this.crow, lift: 0.35, r: 0.5, remote: true, label: 'A crow', when: () => !this.show, use: () => this.teaseCrow() });
    ctx.interact({ id: 'sleeper', at: [14, 5.5, -33], r: 7, remote: true, quiet: true, priority: -0.6, label: 'A hill', when: () => !this.show && this.is.hill, not: () => { if (this.show || this.is.hill) return false; void this.sighs(); return true; }, use: () => this.pet() });
    ctx.interact({ id: 'dog', at: this.dog, lift: 2.2, r: 1.5, near: 3, priority: -0.2, label: 'Something big', when: () => !this.show && this.mode === 'home', use: () => this.touchDog() });
    g.ring({ id: 'torch', at: [AT.torch[0], AT.torch[1] + 1.75, AT.torch[2] + 0.1], r: 0.5, stand: [AT.torch[0] + 0.4, AT.torch[2] + 1.0], thing: 'cold torch', wants: ['火'], when: () => this.is.laid && !this.is.lit && !this.show, about: { verb: 'light', needs: '火', kanji: '火 is fire', funny: '水 drips, 木 grows leaves' }, signs: { 火: async (a) => { await this.burn(); a.ring.solved(); }, 水: async () => { audio.sfx('plip'); fx.drip([AT.torch[0], AT.torch[1] + 1.2, AT.torch[2]]); await ctx.wait(0.8); } } });
  }
  /** From how far she takes it: off his knees and off the edge of the slab from close by, out of a sign also across the brook and from above. */
  private reach(w: Loose): number { const at = this.L.where[w]; return at === 'stone' ? 1.6 : at === 'slab' && this.region() === 'up' ? 2.4 : 9.5; }
  /** She goes up to the sign it lies in, when that is on her side of the brook and on her floor, and not when she stands close enough already. (While the dog holds the line over there every second counts: then from where she is.) */
  private before(w: Loose): V3 | undefined {
    const s = this.L.hollow(this.L.where[w])?.slab.def, p = this.her.pos, at = (w === 'line' ? this.L.line : this.L.dot).position; if (!s || len2(p.x - at.x, p.z - at.z) < (this.mode === 'held' ? 9 : 2.6)) return undefined;
    const up = s.at[1] > Y.shop, r = this.region(); return up !== (r === 'up') || (!up && (s.id === 'two') !== (r === 'yard')) ? undefined : [s.stand[0], s.at[1] > Y.ledge ? Y.ledge : up ? Y.shop : 0, s.stand[1]];
  }
  /** Can she take it from where it is now? */
  private loose(w: Loose): boolean { const at = this.L.where[w]; if (at === 'hand' || at === 'air' || at === 'mouth' || at === 'me' || at === 'crow' || at === 'hill') return false; return true; }
  /** It always sits on what one is trying to read. This time it helps. */
  private async sits(): Promise<void> { const { ctx, g } = this; await ctx.wait(1.6); if (this.is.dog || this.dot !== 'hand') return; const h = this.L.hollow('ear')!.lie.at; await g.fox.sit([h[0] + 0.05, h[1] - 0.30, h[2] + 0.12], { look: this.her }); void g.tell('d1.fox'); await ctx.until(() => this.dot !== 'hand'); g.fox.follow(); }
  private voice!: ReturnType<Stage['speaker']>;
  /** She looks up at it. What is missing: the line, then the fire (he shows her the torch), then the dot. */
  private async askHill(): Promise<void> {
    const { ctx, her, small, is } = this, w: Loose = is.laid ? 'dot' : 'line'; ctx.app.lens.wide(4); await her.turnTo([...(is.lit ? this.hill.dot.at : this.hill.lie.at)]);
    if (is.laid && !is.lit) { small.lookAt(her); void small.play('大'); await ctx.wait(1.1); const t: V3 = [AT.torch[0], AT.torch[1] + 1.5, AT.torch[2] + 0.2]; her.lookAt(t as never); fx.sparkle(t, { size: 1.2 }); audio.sfx('chime', { gain: 0.35 }); await ctx.wait(1.2); her.lookAt(null); }
    else if (this.L.where[w] !== 'hand') await this.mittens(w); else { void her.play('look'); audio.sfx('leaves', { gain: 0.4 }); await ctx.wait(1.4); }
  }
  /** He says it with both arms, and cuts it into the ledge. */
  private async big_(): Promise<void> { await this.voice.say('大', { now: true }); }
  private async talk(): Promise<void> { const s = this.small; s.lookAt(this.her); audio.sfx('say', { who: 'stone' }); await s.play(this.is.lit ? 'proud' : this.region() === 'west' ? '人' : '大', { seconds: 1.8 }); }
  private async teaseCrow(): Promise<void> { this.ctx.app.lens.wide(4); /* the eye that stares, the crow and she belong in one picture */ audio.sfx('crow', { gain: 0.6 }); const c = this.crow; if (this.dot === 'crow') { c.hop(0.4); const s = c.pos.x > this.home_[0] ? -1.15 : 0.95; const x0 = c.pos.x; await this.ctx.tween(0.3, (k) => { c.pos.x = lerp(x0, this.home_[0] + s, k); }); await this.hungry(); } else await c.play('tilt'); }
  /** What it wants stands on the ribbon, and it looks there itself: the sign under the sun has room for a line, and a field is what a crow dreams of. */
  private async hungry(): Promise<void> {
    const { ctx, L, crow: c } = this, h = L.hollow('up'); if (!h || this.line === 'up' || this.show || this.dreaming) return; this.dreaming = true; const p = h.lie.at, yaw = c.yaw;
    await ctx.wait(0.25); c.yaw = Math.atan2(p[0] - c.pos.x, p[2] - c.pos.z); await c.play('tilt'); if (this.line !== 'up' && !this.show) { fx.sparkle([p[0], p[1], p[2] + 0.25], { size: 1.3 }); audio.sfx('chime', { gain: 0.4 }); void c.play('bow'); } await ctx.wait(1.6); if (this.dot === 'crow' && this.line !== 'up') c.yaw = yaw; this.dreaming = false;
  }
  private dreaming = false;
  /** One ear, or a sigh, or it dreams of running. */
  private async pet(): Promise<void> {
    const { ctx, hill } = this, n = this.petted++ % 3; if (n === 0) { audio.sfx('ear', { pitch: -9 }); await ctx.tween(1.0, (k) => { hill.ears = 0.45 + 0.4 * Math.sin(k * 12) * (1 - k); }); hill.ears = 0.45; } else if (n === 1) { audio.sfx('breathe', { pitch: -12 }); fx.leaves([6, 7, -12], { n: 40, size: 1.4 }); await ctx.tween(2.2, (k) => { hill.heave = Math.sin(k * Math.PI); }); hill.heave = 0; } else { audio.sfx('leaves'); await ctx.tween(1.8, (k) => { hill.wag = Math.sin(k * Math.PI) * 0.9; }); hill.wag = 0; }
  }
  private petted = 0; private sighing = false;
  /** Long before anybody knows: something over there breathes when one touches it. */
  private async sighs(): Promise<void> { const { ctx, hill } = this; if (this.sighing) return; this.sighing = true; audio.sfx('breathe', { pitch: -15, gain: 0.4 }); fx.leaves([13, 6, -14], { n: 14, size: 1.1 }); await ctx.tween(2.4, (k) => { if (!this.show && !this.is.hill) hill.heave = 0.5 * Math.sin(k * Math.PI); }); if (!this.show && !this.is.hill) hill.heave = 0; this.sighing = false; }
  private async touchDog(): Promise<void> { const d = this.dog; if (!this.is.dog) { audio.sfx('knock', { pitch: -5 }); await this.ctx.tween(0.5, (k) => { d.twitch = Math.sin(k * 25) * (1 - k); }); } else if (d.alive) { void d.play('sniff'); audio.sfx('sniff', { pitch: -7 }); await this.ctx.wait(1.4); } else audio.sfx('knock', { pitch: -8 }); }
  /** She stands in front of a hollow and has nothing to lay in it. Two empty mittens; and then: over there it lies. */
  private async nothing(id: string): Promise<void> {
    const { L } = this, s = L.slab(id); if (this.show || L.taken(s.def)) return; const w = s.def.hollows.find((h) => this.L.where[h.takes] !== 'hand')?.takes; if (!w || s.def.hollows.some((h) => this.fits(h))) return; void this.her.turnTo([...s.def.at]); await this.mittens(w);
  }
  private async mittens(w: Loose): Promise<void> {
    const { ctx, her, L } = this; void her.play('hands', { speed: 1.9 }); await ctx.wait(2.0); if (!this.loose(w) && L.where[w] !== 'crow') return; const m = w === 'line' ? L.line : L.dot; her.lookAt([m.position.x, m.position.y, m.position.z] as never); fx.sparkle([m.position.x, m.position.y + 0.1, m.position.z + 0.2], { size: 1.0 }); audio.sfx('chime', { gain: 0.35 }); this.L.glint(w); await ctx.wait(0.9); her.lookAt(null);
  }
  private signs(): void { PRACTICE.forEach((p, i) => { this.g.sign({ id: `practice${i}`, text: '大', at: p.at, size: p.size, style: 'carved', color: '#7a6a54', where: 'practice', notice: 7 }); }); /* clues on slabs come with the lines */ for (const s of this.L.slabs) { const d = s.def; this.g.sign({ id: `slab.${d.id}`, text: d.base, at: d.at, size: d.size, drawn: false, notice: 9, when: () => s.sign === d.base, use: () => this.nothing(d.id) }); for (const h of d.hollows) this.g.sign({ id: `slab.${d.id}.${h.id}`, text: h.makes, at: d.at, size: d.size, drawn: false, notice: 9, when: () => s.sign === h.makes }); } }

  // ───────────────────────────────────────────────────────────── help

  puzzle(): Puzzle { const i = this.is; return !i.over ? 'brook' : !i.up ? 'stairs' : !i.got ? 'crow' : !i.dog ? 'big' : !i.laid ? (i.fetched ? 'stay' : 'throw') : !i.lit ? 'torch' : !i.hill ? (this.face ? 'nose' : 'ear') : 'way'; }
  /** One thing she could do now that brings her on, wherever she is and wherever everything lies. */
  next(): Next | null {
    const r = this.region(), L = this.L, p = this.puzzle(), line = this.line, at = (m: { position: Vector3 }): V3 => [m.position.x, m.position.y, m.position.z], lay = (id: string, thing: string): Next => ({ kind: 'lay', id, at: L.hollow(id)!.lie.at, thing }), get: Next = { kind: 'line', at: at(L.line), thing: 'black line' };
    if (this.mode === 'out' || this.mode === 'back') return { kind: 'wait', at: this.home_, thing: 'dog' };
    if (r === 'west') return line === 'one' || line === 'ten' ? { kind: 'walk', at: [HOPS.east[0] + 0.6, 0, HOPS.east[1] + 0.4], thing: 'second stone in the brook' } : line === 'hand' ? lay('one', 'long hollow under the line') : get;
    if (r === 'yard') return line === 'two' ? { kind: 'walk', at: [STAIRS.x, Y.shop, -2.2], thing: 'third step' } : line === 'hand' ? lay('two', 'long hollow under the two lines') : get;
    if (p === 'crow') return this.dot === 'slab' ? { kind: 'dot', at: at(L.dot), thing: 'round black thing' } : line === 'up' ? { kind: 'wait', at: at(L.dot), thing: 'crow' } : line === 'hand' ? lay('up', 'standing hollow in the sign under the sun') : get;
    if (p === 'big') return this.dot === 'hand' ? lay('ear', 'round hollow at the shoulder') : { kind: 'dot', at: at(L.dot), thing: 'round black thing' };
    if (p === 'throw' || p === 'stay') { if (this.mode === 'held') return p === 'stay' ? { kind: 'dot', at: at(L.dot), thing: 'dot in his sign' } : { kind: 'wait', at: at(L.line), thing: 'big word' }; if (this.dot !== 'ear') return this.dot === 'hand' ? lay('ear', 'round hollow at the shoulder') : { kind: 'dot', at: at(L.dot), thing: 'round black thing' }; return line === 'hand' ? { kind: 'throw', at: this.hill.lie.at, thing: 'word on the hill' } : get; }
    if (p === 'torch') return { kind: 'ring', at: [AT.torch[0], AT.torch[1] + 1.4, AT.torch[2]], thing: 'cold torch' };
    if (p === 'nose') return { kind: 'nose', at: [this.nose.x, this.nose.y, this.nose.z], thing: 'big nose' };
    if (p === 'ear') return this.dot === 'hand' ? { kind: 'throw', id: 'dot', at: this.hill.dot.at, thing: 'dark place at the shoulder' } : { kind: 'dot', at: at(L.dot), thing: 'black dot' };
    return { kind: 'walk', at: [AT.exit[0], AT.exit[1], AT.exit[2]], thing: 'big paw' };
  }
  private use(id: string): void { const i = this.ctx.items.get(id); if (i?.active) void this.ctx.app.use(i); }
  /** The fox has thrown it: then it also sits down on the dot, by accident, while the dog stands there. */
  private foxy = false;
  private help(): void { const n = this.next(); if (!n) return; if (this.puzzle() === 'stay' && n.kind === 'throw') this.foxy = true; if (n.kind === 'line') this.use('lose:line'); else if (n.kind === 'dot') this.use('lose:dot'); else if (n.kind === 'lay') this.use(`hollow:${n.id}`); else if (n.kind === 'walk') void this.her.walkTo(n.at); else if (n.kind === 'nose') this.use('nose'); else if (n.kind === 'throw') this.use(n.id === 'dot' ? 'hollow:dot' : 'hollow:hill'); }
  private hints(): void {
    const about: Partial<Record<Puzzle, { verb: string; needs: string; kanji: string; funny: string }>> = {
      brook: { verb: 'lay', needs: 'one line under another', kanji: '一 and a line is 二, and there are two stones', funny: 'across her own shoulders it makes her 大' }, stairs: { verb: 'take along', needs: 'to take the line out of the first sign', kanji: '二 and a line is 三', funny: 'the step goes back into the wall under her' },
      crow: { verb: 'lay', needs: 'to try both ways', kanji: 'the same line in 日 makes 目 lying down and 田 standing up', funny: 'the eye stares at the crow, the crow poses' }, big: { verb: 'lay', needs: 'where the dot belongs', kanji: '大 with a dot is 犬 at the shoulder and 太 between the legs', funny: 'the block blows up like a rice cake' },
      throw: { verb: 'throw', needs: 'somebody who can jump that far', kanji: '人 and a line is 大', funny: 'it brings it back' }, stay: { verb: 'take out', needs: 'to take the dot while it stands there', kanji: '犬 without its dot is 大: a stone', funny: 'it does it as often as she likes' }, ear: { verb: 'throw', needs: 'to dare', kanji: '大 and a dot is 犬', funny: 'the hill yawns' }, nose: { verb: 'greet', needs: 'a click', kanji: '', funny: 'couriers bow to everything' }, way: { verb: 'walk', needs: 'to walk over a paw', kanji: '', funny: '' } };
    this.g.names({ 'goal.1-d.c': () => ({ pos: this.crow.pos, lift: 0.3 }), 'goal.1-d.e': () => this.hill.lie.at });
    for (const id of ['brook', 'stairs', 'crow', 'big', 'throw', 'stay', 'ear', 'nose', 'way'] as const) this.g.hint({ id, open: () => this.puzzle() === id && !this.show, look: () => { const n = this.next(); return n && { at: n.at, thing: n.thing }; }, show: () => this.help(), ...(id === 'brook' ? { goal: () => (this.line === 'stone' ? 'goal.1-d.take' : this.line === 'one' || this.line === 'ten' ? 'goal.1-d.over' : 'goal.1-d.a') } : id === 'stairs' ? { goal: () => (this.line === 'two' ? 'goal.1-d.up' : 'goal.1-d.b') } : {}), ...(about[id] ? { about: about[id]! } : {}) } as never);
  }

  // ───────────────────────────────────────────────────────────── start, reload, frames

  private restore(): void {
    const { is, L, dog, hill, ctx } = this; if (is.laid && !is.hill) L.where.line = 'hill'; L.settle(false); dog.crust = is.dog ? 1 : 0; dog.still = this.dot === 'ear' ? 0 : 1; this.mode = 'home';
    if (is.laid && !is.lit) this.mode = 'hill'; if (is.lit && this.dot !== 'ear') this.mode = this.g.is('dogHome') ? 'home' : 'hill'; if (this.mode === 'hill') { const s = this.sitAt(); dog.pos.set(s[0], s[1], s[2]); dog.yaw = 0.06; } else { const h = this.home_; dog.pos.set(h[0], h[1], h[2]); }
    if (is.laid && !is.hill) L.where.line = 'hill'; if (is.lit) hill.fires.run.set(1, 1, 1, 0); if (is.hill) this.asleep(); void ctx;
    const c = this.line === 'up' && this.dot !== 'crow' ? ([AT.sun[0] + 0.1, Y.shop + 1.75 + 1.86, AT.sun[2] - 0.1] as V3) : this.crowHome(); this.crow.pos.set(c[0], c[1], c[2]); this.crowAt.copy(this.crow.pos);
    if (this.line === 'stone') this.small.settle('holdOut'); this.koishiAt = is.laid ? 2 : is.over ? 1 : 0; const k = AT.koishi[this.koishiAt]; this.small.pos.set(k[0], k[1], k[2]); this.pose(); this.place(); this.floor();
  }
  start(): void {
    const { ctx, g } = this; if (!g.has('火')) game.gain('火'); // she has had it since I-2
    ctx.player.rescue(); this.pose(); if (len2(ctx.player.pos.x - AT.spawn[0], ctx.player.pos.z - AT.spawn[2]) < 0.6) { g.fox.show([AT.spawn[0] - 0.9, 0, AT.spawn[2] + 0.5], 1.2); g.fox.follow(); }
    if (this.is.lit) { ctx.mood.set(NIGHT); this.stars.k = 1; }
    ctx.reveal.set(0, this.tint()); this.score(); const first = !g.is('came'); ctx.cam.cut('main'); this.wide = first ? 5 : 0; this.wx = ctx.player.pos.x; this.wz = ctx.player.pos.z; g.mark('came');
    void (async () => { await ctx.opened; this.open = true; this.wantShot = 'main'; if (first) void g.tell('d1.arrive'); if (!this.is.over) void this.offers(); if (this.is.hill) void this.ahead(); if (this.line === 'up' && this.dot === 'crow') { const d = this.t.disc.at; void this.feeding([d[0], d[1], d[2] + 0.4]); } })();
  }
  /** He holds it out to her. */
  private async offers(): Promise<void> { const { ctx, small } = this; await ctx.wait(3); while (this.line === 'stone') { if (!this.show) { small.lookAt(this.her); await small.play('人'); } await ctx.wait(4); } }
  /** He is always already there. */
  private moveSmall(i: number): void { this.koishiAt = i; const k = AT.koishi[i]; this.small.pos.set(k[0], k[1], k[2]); this.small.yaw = i === 2 ? 2.6 : 0.35; }
  private wx = -0; private wz = -0; private wait_ = -0; /** until the thing she needs next wriggles again */ private calls = 4;
  /**
   * Would she be in this picture, from her feet to her hat, and not behind the big slab? The great pictures stand still and do not follow her, so they are only taken when she is in
   * them. A little more room for the one that is on already: it does not go to and fro at the edge.
   */
  private sees(name: 'hill' | 'end' | 'paw'): boolean {
    const { width, height } = this.ctx.app, a = width / height, s = SHOTS[name], L = a < 0.85 ? s.tall.look : s.look, E = s.eye, t = Math.tan(((a < 0.85 ? s.tall.fov : s.fov) * Math.PI) / 360) * Math.max(1, 16 / 9 / a), p = this.her.pos, m = this.wantShot === name ? 0.96 : 0.88;
    const fx = L[0] - E[0], fy = L[1] - E[1], fz = L[2] - E[2], h = Math.hypot(fx, fz), n = Math.hypot(h, fy), dx = p.x - E[0], dz = p.z - E[2], side = (fx * dz - fz * dx) / h, ahead = (fx * dx + fz * dz) / h, far = (ahead * h + (p.y - E[1]) * fy) / n; if (far < 1) return false;
    const y = (q: number): number => ((q - E[1]) * h - ahead * fy) / n / ((ahead * h + (q - E[1]) * fy) / n) / t; if (Math.abs(side / far / t / a) > m || y(p.y) < -m - 0.02 || y(p.y + 1.7) > m) return false;
    const k = dx / -dz, w = AT.big[2] - E[2]; return name === 'paw' || p.z > AT.big[2] || k < (AT.big[0] - 1.0 - E[0]) / -w || k > (AT.big[0] + 1.0 - E[0]) / -w;
  }
  private where(): string { if (this.near) return this.near.shot; if (this.face) return len2(this.her.pos.x - AT.throw[0], this.her.pos.z - AT.throw[2]) < 5 ? 'nose' : 'end'; if (this.mode !== 'home' && this.mode !== 'hill') return 'hill'; const p = this.her.pos, r = this.region(); if (this.is.hill && p.y > 2.2) return p.z >= -12.3 && p.x <= 6.6 && this.sees('end') ? 'end' : this.sees('paw') ? 'paw' : 'ledge'; if (this.is.laid && p.y > 2.2) return this.sees('hill') ? 'hill' : 'ledge'; if (this.wide > 0) return 'main'; return r === 'west' ? (p.z < 3 && p.x < -10.6 ? 'pine' : 'brook') : r === 'yard' || (this.line === 'two' && p.y < 2) ? 'yard' : p.y > 2.2 ? (this.line === 'hand' && this.dog.alive && this.sees('hill') ? 'hill' : 'ledge') : 'shop'; }
  home(s = 1.6): void { if (this.show) return; this.wantShot = this.where(); void this.ctx.cam.play(this.wantShot, s); }
  /** Puts the line and the dot where they are. */
  private place(): void {
    const { L, her } = this, p = her.pos, at = this.line, s = Math.sin(her.yaw), c = Math.cos(her.yaw), k = 1 + 2.1 * this.big;
    if (this.big) her.scale = k;
    if (at === 'hand' || at === 'me') { L.line.position.set(p.x, p.y + her.air + (1.29 - 0.62 * Math.min(1, this.big)) * k, p.z - (this.big ? 0.02 : 0)); L.line.quaternion.setFromAxisAngle(YAX, her.yaw); L.stretch('line', 1 + 2.6 * this.big, 0.094 * k); }
    else if (at === 'stone') { const q = this.small.pos; L.line.position.set(q.x + 0.04, q.y + 0.15, q.z + 0.27); L.line.quaternion.setFromAxisAngle(YAX, 0.12); L.stretch('line', 1, 0.10); }
    else if (at === 'mouth') { this.dog.mouthAt(v); const h = this.hill.lie, u = this.mode === 'held' ? 1 : 1 - this.shrink; L.line.position.copy(v); L.line.quaternion.setFromAxisAngle(YAX, this.dog.yaw); L.stretch('line', lerp(3.2, h.len, u), lerp(0.3, h.wide, u)); }
    else if (at === 'hill') L.set('line', this.hill.lie); else if (at !== 'air') { const f = L.lieOf(at); if (f) L.set('line', f); }
    const d = this.dot; if (d === 'hand') { if (at === 'hand') L.dot.position.set(p.x + c * 0.52, p.y + her.air + 1.17, p.z - s * 0.52); else L.dot.position.set(p.x + s * 0.30, p.y + her.air + 0.66, p.z + c * 0.30); L.dot.scale.setScalar(0.27); L.dot.quaternion.setFromAxisAngle(YAX, her.yaw); }
    else if (d === 'crow') { this.crow.beakAt(v); L.dot.position.set(v.x, v.y - 0.10, v.z + 0.06); L.dot.scale.setScalar(0.36); L.dot.quaternion.setFromAxisAngle(YAX, this.crow.yaw); }
    else if (d === 'slab') { const q = this.dotOnSlab(); L.dot.position.set(q[0], q[1], q[2]); L.dot.scale.setScalar(0.3); }
    else if (d === 'hill') L.set('dot', this.hill.dot); else if (d !== 'air') { const f = L.lieOf(d); if (f) L.set('dot', f); }
    L.line.visible = !(at === 'hill' && this.is.lit); L.dot.visible = d !== 'hill';
  }
  private update(dt: number): void {
    const { t, L, dog, ctx } = this;
    this.hopK += ((this.line === 'one' || this.line === 'ten' ? 1 : 0) - this.hopK) * soft(dt, 6); const ten = this.line === 'ten' ? 1 : 0; if (this.tenK !== ten) { this.tenK += Math.sign(ten - this.tenK) * Math.min(Math.abs(ten - this.tenK), dt / 1.1); t.more(this.tenK); } this.stepK += ((this.line === 'two' ? 1 : 0) - this.stepK) * soft(dt, 6); t.book.open = this.line === 'pine' ? 1 : 0; t.ice.on = this.dot === 'ice' ? 1 : 0; this.skyK += ((this.line === 'sky' ? 1 : 0) - this.skyK) * soft(dt, this.line === 'sky' ? 1.4 : 5);
    t.hop.position.y = HOPS.y - 0.95 * (1 - this.hopK); t.step.position.z = stepZ(2) - 0.68 * (1 - this.stepK); t.book.update(dt); t.ice.update(dt);
    if (this.mode === 'home' && this.skyK > 0.001) dog.pos.y = Y.ledge + this.skyK * (3.4 + 0.12 * Math.sin(ctx.time * 1.1)); else if (this.mode === 'home' && dog.pos.y !== Y.ledge) dog.pos.y = Y.ledge; if (this.mode === 'home') dog.pos.x = this.home_[0] + 1.5 * clamp(dog.girth, 0, 1.2);
    if (dog.alive && this.mode === 'home') { const h = this.line === 'hand' && this.region() === 'up'; if (h && !this.show && !this.g.is('ready') && this.her.pos.y > 2.2) void this.eager(); const away = this.loose('line'); dog.wag = h ? 1 : away ? 0.12 : 0.35; if (!dog.act) { dog.settle(h && len2(this.her.pos.x - this.home_[0], this.her.pos.z - this.home_[2]) < 9 ? 'crouch' : away ? 'lie' : 'sit'); if (away) { LOOK[0] = L.line.position.x; LOOK[1] = L.line.position.y; LOOK[2] = L.line.position.z; dog.lookAt(LOOK as unknown as V3); } else dog.lookAt(this.her); } }
    // he moves when nobody looks
    const want = this.is.laid ? 2 : this.region() === 'west' ? 0 : this.region() === 'yard' ? (this.koishiAt === 2 ? 2 : this.koishiAt) : this.is.dog ? 2 : 1; if (want !== this.koishiAt && !this.show && !this.seen(AT.koishi[this.koishiAt]) && !this.seen(AT.koishi[want])) this.moveSmall(want);
    const fl = 0.92 + 0.08 * Math.sin(ctx.time * 7.3) * Math.sin(ctx.time * 3.1), burn = (this.hill.fires.run.x + this.hill.fires.run.y + this.hill.fires.run.z) / 3; if (burn > 0) { for (let i = 0; i < 3; i++) this.glow[i].power = 0.62 * burn * fl; this.flame.power = fl; this.lamp.power = burn; this.bridge.power = 0.85 * this.hill.bridge * fl; }
    if (this.open) this.hear(); this.place(); L.update(dt); t.disc.update(dt); this.hill.update(dt); if (this.aloft) this.hill.onPaw(PAW, this.her.pos);
    this.hill.noseAt(this.nose); if (this.is.lit && !this.is.hill && !this.show && !this.face) { this.wait_ += dt; const q = this.wait_ % 14; if (this.wait_ > 16) { this.hill.ears = q < 0.7 ? 0.30 * Math.sin((q / 0.7) * Math.PI) : 0; if (q < dt) audio.sfx('ear', { pitch: -8, gain: 0.6 }); } } else this.wait_ = 0;
    if (!this.show && this.open && (this.calls -= dt) < 0) { this.calls = 2.6; const n = this.next(); if (n && (n.kind === 'line' || n.kind === 'dot') && !this.her.walking && n.thing !== 'dot in his sign') { const w: Loose = n.kind; if (this.loose(w) && this.L.where[w] !== 'stone') this.L.glint(w); } }
    if (this.wide > 0) { this.wide -= dt; const p = this.her.pos; if (len2(p.x - this.wx, p.z - this.wz) > 1.6) this.wide = 0; }
    if (!this.show && this.open && !this.g.looking) { const w = this.where(); if (w !== this.wantShot) { this.wantShot = w; void ctx.cam.play(w, 1.8); } }
  }
  /** What one hears of the place itself: the brook, the fires, and one very low breath every six seconds. */
  private near_ = ''; private breath = 0;
  private hear(): void {
    const r = this.region(), k = `${r}${this.is.lit}${this.ctx.named('二')}`; if (k !== this.near_) { this.near_ = k; audio.loop('river', !this.ctx.named('二') ? 0.05 : r === 'up' ? 0.14 : 0.42); audio.loop('fire', this.is.lit ? 0.45 : 0); audio.loop('crickets', this.is.lit ? 0.22 : 0.06); }
    const n = this.hill.breaths; if (n !== this.breath) { this.breath = n; if (r === 'up' && !this.show) audio.sfx('breathe', { pitch: -14, gain: this.is.hill ? 0.55 : 0.28 }); }
  }
  private seen(p: V3): boolean { return this.ctx.cam.project(p[0], p[1] + 0.3, p[2], SPOT) && SPOT.x > -20 && SPOT.y > -20 && SPOT.x < this.ctx.app.width + 20 && SPOT.y < this.ctx.app.height + 20; }
}
/** Share of the way that is left behind in dt seconds. */
const soft = (dt: number, r: number): number => 1 - Math.exp(-dt * r);
const SPOT = { x: 0.5, y: 0.5 }, LOOK: [number, number, number] = [0, 0, 0];
/** Middle of the brook at this depth. */
export function brookX(z: number): number { const b: readonly V2[] = BROOK; for (let i = 1; i < b.length; i++) if (z <= b[i][1]) return lerp(b[i - 1][0], b[i][0], clamp((z - b[i - 1][1]) / (b[i][1] - b[i - 1][1]), 0, 1)); return b[b.length - 1][0]; }
void game; void DAY; export type { Lie, StrId };
