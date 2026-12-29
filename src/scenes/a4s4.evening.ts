/**
 * The last evening at the fire, beat by beat. docs/STORY.md §1.5 (from beat 4) and §1.6; docs/acts/act4.md §4.2 to §4.5 and §4.7.
 *
 *   word     all three say it · the wind stops · she takes off a mitten and holds still · the forehead in her hand · the label · the book turns back
 *   ask      a chewed leaf, a golden place on the fox, and a look over the shoulder: it is asking
 *   open     ink rises through the white · it bows · it unfolds, once
 *   doubt    a small hollow, paw prints that lead into it, and none that lead out
 *   deliver  she delivers it to herself: one click, and she does all of it
 *   still    the letter lies in the snow. One word on a pin: ある
 *   alive    いる
 * Every phase builds its own first picture, so that a reload begins it again where it began.
 */
import { Vector3, Vector4, type Mesh, type RawShaderMaterial } from 'three';
import { audio } from '../audio/index.ts';
import { CH, Fox, FoxSheet, unfolded, type Courier } from '../chars';
import type { Clip } from '../chars/perform';
import type { Actor } from '../core/actor';
import { ease } from '../core/ease';
import type { MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { fx } from '../fx';
import { game, stage, type Stage } from '../game';
import { EMPTY, type Sheet } from '../game/sheets';
import { str, type StrId } from '../game/strings';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink/atlas';
import { CH_ALWAYS, lerp, smoothstep, type V3 } from '../kit/geo';
import { GATE, land } from './a4s3-place';
import { CHAN, joined, type Fireside } from './a4s3-set';
import { Cuts } from './a4s3-things';
import type { Elder } from './a4s3-cast';
import { OldBook } from './a4s4.book';
import { gift, toHer } from './a4s4.gift';
import { layoutLetter } from './a4s4.layout';
import { Heart, Hollow, Paws } from './a4s4.marks';
import { Snow } from './a4s4.night';
import { LetterInk, LetterPage } from './a4s4.page';
import { last, type Phase } from './a4s4.state';
import { Touch, xyz } from './a4s4.touch';
import { calm, Overlay } from './a4s4.ui';

const D = Math.PI / 180, EAST = 90 * D, WEST = -90 * D;
/** Out in the open snow, the fire far enough behind them. */
export const HER: V3 = [-1.62, 0, 5.5], SPOT: V3 = [-0.55, 0, 5.56];
/** Where the book lies open (x, z): in front of them, beyond the end of her scarf. */
export const BOOK: readonly [number, number] = [HER[0] + 1.05, HER[2] + 0.98];
/** From her middle to the fox's when its forehead lies in her palm. */
const REACH = 0.597, SIDE = 0.092;
/** Where it stands, step by step, on its way to her hand; and how long it thinks before the next one when nobody asks it to come. */
const NEARER: readonly number[] = [1.6, 1.3, 1.0, 0.6, 0.3, 0], THINKS = 1.05;
const RATE = 72 / 60;
/** Where the thread of its tag is tied, in its rest pose (src/chars/fox.ts), and how small the leaf is that hangs there. */
const KNOT: V3 = [0, 0.196, -0.160], LOW: V3 = [0, 0.095, -0.160], SMALL = 0.72;
/** After the missing scene there is a cut, and from then on the moon shines from our side: what is made of paper is the whitest thing on the mountain. */
const MOON: Partial<MoodSpec> = { sunYaw: -46, sunPitch: 33, light: '#9caee2', shade: '#3c4b84', cast: 0.85, wind: 0.05 };
/** Channels of lights that are only there for a moment. */
const GLOW = 30;

/** The fox of this evening: a scene can lay its ears back (flat) or prick them up (perk), 0..1. */
class Listener extends Fox {
  flat = 0; perk = 0;
  protected override face(dt: number): void { super.face(dt); const a = this.g.earL, b = this.g.earR, q = this.flat, k = this.perk * 0.30 - 0.85 * q; a.rx += k; b.rx += k; a.rz -= 0.38 * q; b.rz += 0.38 * q; }
}

export class LastEvening {
  f!: Fireside; g!: Stage; fox!: Listener; inside!: FoxSheet; outside!: FoxSheet; paws!: Paws; hollow!: Hollow; heart!: Heart; snow!: Snow; book!: OldBook; touch!: Touch; over!: Overlay;
  private cuts!: Cuts; private lit!: InkGlyphs; private leaf!: Mesh; private env!: Mesh; private readonly say = {} as { nagi: ReturnType<Stage['speaker']>; beru: ReturnType<Stage['speaker']> };
  private readonly v = new Vector3(); private readonly w = new Vector3(); private readonly u = new Vector3(); private readonly aim = new Vector3(); private drop!: Mesh; private heartSign = 0; private letter!: LetterPage; private gold!: Sheet;
  /** What is going on, for the bot. */ now = '';
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as unknown as Courier; }
  private get calm(): boolean { return calm(); }

  async build(f: Fireside): Promise<void> {
    await unfolded(this.ctx);
    const { ctx } = this; this.f = f; const g = (this.g = stage(ctx, { warm: '手紙心てがみテガミいるある', fox: 'none', card: 'later', sheets: 3, signs: 4 }));
    this.cuts = new Cuts(ctx, f.writing, [[-1.62, 0, 3.62], [-0.92, 0, 3.92], [-0.22, 0, 3.78]], CHAN.koishi);
    this.say.nagi = g.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: { pos: f.three.nagi.pos, lift: 1.62 } }); this.say.beru = g.speaker({ id: 'beru', name: 'Beru', folk: 'lantern', at: { pos: f.three.beru.pos, lift: 1.80 } });
    await ctx.breathe();
    const told = last.phase === 'still' || last.phase === 'alive', layout = layoutLetter(gift()), page = new LetterInk(layout, told ? undefined : (s) => !layout.lines[s.line]?.fold /* three lines nobody has found yet: they are not on this sheet */); await page.paint(() => ctx.breathe()); ctx.own(page); this.letter = new LetterPage(ctx, { layout: page.layout, ink: page, scale: 0.03 }); this.letter.visible = false;
    const L = page.layout, comma = L.signs.find((s) => s.line === 2 && s.c === '、')!, eye: [number, number] = [1 - comma.x / L.w, comma.y / L.h], t = page.uniforms.tPage.value;
    this.fox = ctx.actor(new Listener(), SPOT, WEST); this.fox.letter(t); this.fox.nav = null; this.her.nav = null; await ctx.breathe();
    this.inside = this.shining(new FoxSheet({ inside: true, last: 'R' })).addTo(ctx).letter(t, { eye }); await ctx.breathe(); this.outside = this.shining(new FoxSheet({ inside: false })).addTo(ctx).letter(t, { eye }); this.inside.visible = this.outside.visible = false; for (const s of [this.inside, this.outside]) { s.width = 0.66; s.yaw = 0; } await ctx.breathe();
    this.paws = new Paws(ctx); this.hollow = new Hollow(ctx, this.paws.tone); this.heart = new Heart(ctx); this.snow = new Snow(ctx, { from: [-6.5, -0.1, -2.5], to: [5.5, 4.6, 8.6], n: 420, size: 0.022, amount: 0 });
    this.lit = ink.signs(ctx, 6, { glow: true }); for (const c of '手紙心') this.lit.add(c, { position: [0, -9, 0], size: 0.3, color: [1, 0.82, 0.55], opacity: 0 }); this.heartSign = 2;
    this.leaf = this.chewed(); this.env = this.envelope(); this.drop = this.ink(); this.gold = g.sheets.add({ at: [0, -9, 0], shape: EMPTY, size: 0.36, visible: false });
    this.book = new OldBook(ctx); await this.book.paint(() => ctx.breathe());
    for (const c of [GLOW, GLOW + 1]) ctx.reveal.set(c, 0); ctx.light([(HER[0] + REACH + HER[0]) / 2 + 0.16, 0.42, HER[2]], { r: 0.62, color: '#ffb469', word: GLOW }); ctx.light([SPOT[0], 0.22, SPOT[2]], { r: 0.85, color: '#ffdcb0', word: GLOW + 1 });
    f.three.all((e) => { (e as unknown as { clips: Record<string, Clip<Elder>> }).clips.there ??= this.there(); });
    ctx.onUpdate((dt) => this.update(dt));
    ctx.app.report('evening', () => ({ phase: last.phase, now: this.now, her: this.her.visible, at: this.touch?.where ?? null, calm: +this.quiet.toFixed(2), fox: +(this.fox.pos.x - HER[0] - REACH).toFixed(2) }));
  }

  // ───────────────────────────────────────── small things of this evening
  /** The leaf it ate on the first day: crumpled, with tooth marks. */
  private chewed(): Mesh {
    const { ctx } = this, g = ctx.geo(101), W = 0.115, H = 0.175, o: [number, number][] = [[-0.55, -1], [0.05, -1.04], [0.62, -0.94], [0.92, -0.62], [0.98, -0.30], [0.76, -0.20], [0.80, -0.04], [0.60, 0.03], [0.70, 0.17], [0.94, 0.24], [0.96, 0.62], [0.60, 0.95], [0.20, 1.03], [0.06, 0.88], [-0.12, 0.90], [-0.30, 1.02], [-0.78, 0.90], [-0.99, 0.48], [-1.0, -0.42]];
    g.plate(o.map(([x, y]) => [x * W, y * H] as [number, number]), 0.006, { color: '#ecd9a4', kind: 'paper', word: CH_ALWAYS, line: 'normal', bevel: 0.001 }).cuts(5, 'y').cuts(3, 'x').warp((p) => { p[2] += 0.010 * Math.sin(p[1] * 52 + p[0] * 31) + 0.007 * Math.sin(p[0] * 74 - p[1] * 20); }).flat();
    const m = ctx.prop(g); m.visible = false; const s = this.f.writing; s.add(m, '手', [-0.012, 0.070, 0.016], 0.135, { color: [0.10, 0.09, 0.11] }); s.add(m, '紙', [-0.016, -0.072, 0.016], 0.135, { color: [0.10, 0.09, 0.11], hand: 1 }); return m;
  }
  /** The envelope: white, with the flap at the back. Her name is on it, now that there is a name for it. */
  private envelope(): Mesh {
    const { ctx } = this, g = ctx.geo(102), W = 0.30, H = 0.205; g.box(W, H, 0.010, { bevel: 0.003, color: '#fdf8ec', kind: 'letter', word: CH_ALWAYS }).move(0, -H / 2, 0); g.poly([[-W / 2, H / 2, -0.006], [0, 0.0, -0.007], [W / 2, H / 2, -0.006]], { color: '#efe5cd', kind: 'letter', word: CH_ALWAYS, double: true });
    const m = ctx.prop(g, { shadow: 'live' }); m.visible = false; const name = toHer(gift()).glyphs, n = name.length, s = Math.min(0.060, 0.175 / n); name.forEach((q, i) => this.f.writing.add(m, q.char, [0.004, ((n - 1) / 2 - i) * s * 1.02, 0.010], s, { color: [0.12, 0.10, 0.12], hand: i % 3 })); return m;
  }
  private ink(): Mesh { const g = this.ctx.geo(103); g.sphere(0.019, { seg: 9, color: '#17151b', kind: 'metal', word: CH_ALWAYS }).scale(1, 1.4, 1); const m = this.ctx.prop(g); m.visible = false; return m; }

  /** Light inside the paper, 0..1: what opens there is a letter, and it shines like a lamp while it does. */
  private readonly inner = { value: 0 };
  private shining(s: FoxSheet): FoxSheet { const m = s.mesh.material as RawShaderMaterial; m.uniforms.uInner = this.inner; m.fragmentShader = m.fragmentShader.replace('void main() {', 'uniform float uInner;\nvoid main() {').replace(/\}\s*$/, '  oA.rgb = mix(oA.rgb, min(C, vec3(1.)) * vec3(1.02, .995, .960), uInner);\n}'); return s; }

  /** An arm stretched out to a place in the world, for people on a bench. */
  private there(): Clip<Elder> {
    const aim = this.aim; return { d: 0, k: 1.7, eyes: false, f: (p, t) => {
      const c = (p as unknown as { clips: Record<string, Clip<Elder>> }).clips; c.sit.f(p, t, 1); const h = p.m.h, s = p.m.arm[0], dx = aim.x - p.pos.x, dz = aim.z - p.pos.z, co = Math.cos(p.yaw), si = Math.sin(p.yaw), x = dx * co - dz * si, z = dx * si + dz * co, l = Math.hypot(x, z) || 1, side = x > 0.1 ? 1 : -1, y = (aim.y - p.pos.y - s[1]) / l;
      p.reach(side as 1 | -1, side * s[0] * 0.6 + (x / l) * h * 0.95, s[1] + y * h * 0.7 + h * 0.03, s[2] + (z / l) * h * 0.95); p.g.chest.ry = Math.atan2(x, z) * 0.35; p.g.head.ry = Math.atan2(x, z) * 0.45; p.g.chest.rx = 0.07; p.wide(0.12); p.lips(1.2);
    } };
  }
  /** A light of the moment, 0..1. */
  private glow(i: number, k: number): void { const { ctx } = this, c = GLOW + i, a = ctx.reveal.a, o = c * 4; if (k <= 0.01) { ctx.reveal.set(c, 0); return; } ctx.reveal.set(c, 1); if (k > 0.99) return; const p = i ? [SPOT[0], 0.22, SPOT[2]] : [(HER[0] + REACH + HER[0]) / 2 + 0.16, 0.42, HER[2]]; a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = 2 * k; }

  // ───────────────────────────────────────── what holds on to what
  private leafAt: 'none' | 'hand' | 'tag' | 'air' = 'none'; private envAt: 'none' | 'hands' | 'air' = 'none'; private flutter = 0; private clock = 0;
  private update(dt: number): void {
    this.clock += dt; const { leaf, env, her, fox } = this, t = this.clock;
    if (this.leafAt === 'hand') { her.hand.getWorldPosition(this.v); leaf.position.set(this.v.x + 0.03, this.v.y + 0.10, this.v.z + 0.02); leaf.rotation.set(-0.42, 0.10 + 0.03 * Math.sin(t * 1.3), 0.06); }
    else if (this.leafAt === 'tag') { const p = this.tag(); const b = this.flutter; leaf.scale.setScalar(SMALL); this.fox.body.point('tag', LOW, this.u); leaf.position.set(this.u.x, Math.max(0.15, this.u.y) - 0.02 * b, Math.max(p.z, this.u.z) + 0.115); leaf.rotation.set(-0.10 + b * 0.45 * Math.sin(t * 13), 0.14 + b * 0.55 * Math.sin(t * 9.1 + 1), b * 0.42 * Math.sin(t * 11.3) + 0.04 * Math.sin(t * 1.7)); }
    leaf.visible = this.leafAt !== 'none'; if (this.wants_) { this.gold.pos.copy(this.goldAt()); this.gold.touch(); }
    if (this.envAt === 'hands') { her.hold.getWorldPosition(this.v); env.position.copy(this.v); env.position.y += 0.03; env.rotation.set(-0.16, her.yaw, 0); } env.visible = this.envAt !== 'none';
    void fox;
  }
  /** The golden place that hangs on the fox while the word is looking for it: the same one that everything else on this mountain had. */
  private goldAt(): Vector3 { const p = this.tag(); this.fox.body.point('tag', LOW, this.u); return this.u.set(this.u.x + 0.01, 0.43 /* its knot: the leaf hangs down from there, and ends above the snow */, Math.max(p.z, this.u.z) + 0.13); }
  private wants_ = false;
  private golden(on: boolean): void { if (on === this.wants_) return; this.wants_ = on; const s = this.gold; if (on) { s.pos.copy(this.goldAt()); s.grow = 0.01; s.touch(); audio.sfx('leaf', { gain: 0.5 }); void s.growTo(1, 0.45).then(() => { if (this.wants_) s.beckon(true); }); } else { s.beckon(false); void s.growTo(0, 0.25); } }
  /** The ribbon says what her hand can do now, also while the evening holds the picture. null = nothing is asked of her. */
  private asks(line: StrId | null): void { this.g.goal(line); if (line) this.free ??= this.ctx.app.input.lock('asked'); else { this.free?.(); this.free = null; } }
  private free: (() => void) | null = null;
  /** The knot of its tag. */
  private tag(): Vector3 { return this.fox.body.point('tag', KNOT, this.w); }

  /** A picture of one moment, without anything happening: for composing (node tools/sketch.mjs a4s4 --flags a4s4.show=hand). */
  show(what: string): void {
    const { her, fox, inside, outside, hollow, paws, f } = this, look = (e: Elder): void => { e.settle('sit' as never); e.yaw = Math.atan2(-0.8 - e.pos.x, 5.4 - e.pos.z); e.cutNow = true; };
    if (what !== 'say') { this.set({ cam: 'hand' }); f.three.all(look); } her.cutNow = true;
    if (what === 'hand') { fox.place([HER[0] + REACH + 1.0, 0, HER[2] + 0.02], WEST); fox.settle('wary'); }
    if (what === 'touch') { fox.place([HER[0] + REACH, 0, HER[2] + 0.02], WEST); fox.settle('palm'); this.glow(0, 1); }
    if (what === 'book') { this.book.put([BOOK[0], 0.01, BOOK[1]]); fox.place([HER[0] + REACH, 0, HER[2] + 0.02], WEST); fox.settle('palm'); }
    if (what === 'ask') { fox.place(SPOT, EAST); fox.settle('sulk'); this.leafAt = 'hand'; }
    if (what === 'open2' || what === 'open5') { inside.at(fox); inside.open = what === 'open2' ? 2.6 : 5; inside.pose(); inside.visible = true; fox.visible = false; }
    if (what === 'doubt') { fox.visible = false; hollow.put(SPOT[0], land(SPOT[0], SPOT[2]), SPOT[2], 0.23, 0.17); hollow.show = 1; paws.walk([3.0, 4.86], [SPOT[0] + 0.26, SPOT[2] - 0.05], land); }
    if (what === 'give') { fox.visible = false; her.bare = false; her.settle('holdOut'); this.envAt = 'hands'; }
    if (what === 'still') { fox.visible = false; this.letter.visible = true; this.letter.width = 1.02; this.lay(); }
  }

  // ───────────────────────────────────────── the run
  async run(): Promise<void> {
    const { ctx } = this; this.over = new Overlay(ctx); this.touch = new Touch(ctx); this.touch.miss = (x, y, n) => { this.missed(x, y, n); }; ctx.app.input.lock('cutscene'); this.her.visible = true; this.fox.wag = 0; this.fox.ink = 0;
    const steps: Partial<Record<Phase, () => Promise<Phase | null>>> = { word: () => this.word(), ask: () => this.ask(), open: () => this.open(), doubt: () => this.doubt(), deliver1: () => this.deliver(1), deliver2: () => this.deliver(2), deliver3: () => this.deliver(3), still: () => this.still(), alive: () => this.alive() };
    for (;;) { const s = steps[last.phase]; if (!s) return; const next = await s(); if (ctx.gone || !next) return; last.phase = next; }
  }
  private cam(shot: string, s = 1.8): Promise<void> { if (this.calm || s <= 0) { this.ctx.cam.cut(shot); return Promise.resolve(); } return this.ctx.cam.play(shot, s); }
  private look(who: Actor, at: Vector3 | V3 | Actor | null): void { who.lookAt(at as never); }
  /** All three turn to a place, each in his own time. */
  private face(at: V3): void { this.f.three.all((e, _w, i) => { this.ctx.after(i * 0.12, () => { void e.turnTo(at); e.lookAt(at); }); }); }
  private point(at: V3): void { this.aim.set(at[0], at[1], at[2]); this.f.three.all((e, _w, i) => { this.ctx.after(i * 0.07, () => { e.settle('there' as never); }); }); }

  // ───────────────────────────────────────── beats 4 to 9
  private async word(): Promise<Phase | null> {
    const { ctx, f, her, fox } = this, t = f.three;
    // the last picture of IV-3
    ctx.cam.cut('main'); her.place([-1.95, 0, 2.55], -140 * D); her.settle('stand'); her.bare = false; fox.place([-1.15, 0, 3.15], 30 * D); fox.settle('lie'); this.now = 'say'; audio.scene('elders', { mood: 'together' } as never); audio.loop('fire', 0.42, 0.5); audio.loop('wind', 0.14, 0.5);   // as IV-3 left them: the wind can only stop if it was there
    void ctx.tween(2.5, (k) => { this.snow.amount = k; });
    await ctx.wait(0.7); void t.koishi.turnTo([-1.2, 0, 3.0]); void t.koishi.play('joy' as never); audio.sfx('say', { who: 'stone' }); void this.cam('all', 1.5); await ctx.wait(0.35);
    audio.cue('twist'); void this.cuts.say('手'); void this.say.nagi.say({ text: 'てがみ！', romaji: 'Tegami!' }, { now: true, hold: 2.2 }); ctx.after(0.12, () => { void this.say.beru.say({ text: 'テガミ！', romaji: 'Tegami!' }, { now: true, hold: 2.2 }); }); ctx.after(0.3, () => { void this.cuts.say('紙'); });
    this.face([-1.4, 0, 3.0]); await ctx.wait(0.75); this.point([fox.pos.x, 0.3, fox.pos.z]); fox.settle('sit'); this.look(fox, t.koishi); await ctx.wait(1.15); this.point([her.pos.x, 0.7, her.pos.z]); this.look(fox, her); void her.turnTo(fox.pos); await ctx.wait(1.2);
    // 5: the wind stops
    this.now = 'hush'; this.cuts.clear(); audio.hush(0, 0.4); audio.loop('wind', 0, 0.4); this.snow.freeze(); void f.fire.to(1, 0.4, 0); f.steam.on.fill(0); ctx.mood.set({ wind: 0 }); t.all((e) => { e.settle('sit' as never); e.lookAt(fox); }); game.ui.dismiss();
    fox.settle('stand'); this.look(fox, [GATE[0], 0.6, GATE[2]]); await ctx.wait(1.1);
    void her.walkTo(HER, { speed: 1.5, face: EAST }); void fox.walkTo([HER[0] + REACH + 1.6, 0, HER[2] + SIDE], { speed: 1.7, face: WEST }); void this.cam('hand', 3.0); await ctx.wait(1.6); this.asks('goal.4-4.a'); this.look(her, fox); await ctx.wait(1.3); this.look(fox, [GATE[0], 0.6, GATE[2]]); await ctx.wait(1.0); this.look(fox, her); await ctx.wait(0.7);
    await this.holdStill();
    await this.touched(); await this.pages();
    last.phase = 'bend'; await ctx.app.go('a4s4-bend', undefined, { cut: true }); return null;
  }

  /** How near it has come, 0..1. */ private quiet = 0;
  /** 6: a hand, and nothing else. It comes by itself, one step after the other, in about six seconds. Every click is answered at once: her heart beats in the snow, and it comes one step. It never goes back. */
  private async holdStill(): Promise<void> {
    const { ctx, fox, her, touch, heart } = this, z = HER[2] + SIDE, X = (d: number): number => HER[0] + REACH + d, N = NEARER.length - 1; this.now = 'hand'; this.quiet = 0;
    audio.sfx('flutter', { gain: 0.25 }); void her.play('mitten').then(() => { her.bare = true; her.settle('palm'); }); fox.settle('wary'); touch.cursor = 'open'; heart.put(HER[0] + 0.28, land(HER[0], HER[2]), HER[2] + 0.05); this.asks('goal.4-4.a');
    let step = 0, beat = 0, think = THINKS + 0.5, asked = false, on = true, legs = 0; const hear = (): void => { if (on) void touch.anywhere().then(() => { if (!on) return; asked = true; heart.beat(0.9); audio.sfx('heart', { gain: 0.6 }); ctx.after(0, hear); }); }; hear();
    await new Promise<void>((done) => {
      const off = ctx.onUpdate((dt) => {
        beat += dt * RATE; if (beat >= 2) { beat -= 2; heart.beat(0.34); audio.sfx('heart', { gain: 0.30 + 0.2 * this.quiet }); }
        think -= dt; legs -= dt; fox.perk = Math.max(0, fox.perk - dt * 2); if (legs > 0 || !(asked || think <= 0)) return;
        if (asked) fox.perk = 1; const quick = asked; asked = false; step++; this.quiet = step / N; think = THINKS; const d = NEARER[step]; legs = quick ? 0.30 : 0.55; audio.sfx('foxstep', { gain: 0.5 }); if (step === 2) ctx.after(0.4, () => this.look(fox, her));
        void fox.walkTo([X(d), 0, z], { speed: quick ? 1.15 : 0.70, near: 0.015, face: WEST }).then(() => { if (step < N) fox.settle('wary'); }); if (step >= N) { off(); done(); }
      });
    });
    on = false; touch.off(); touch.cursor = ''; heart.stop(); this.asks(null); await ctx.wait(0.55); fox.perk = 0; fox.pos.x = X(0); fox.settle('palm');
  }

  /** 7, 8: a hand on paper. That is the word. */
  private async touched(): Promise<void> {
    const { ctx, lit, fox } = this, P: V3 = [HER[0] + REACH * 0.62, 0.43, HER[2]]; this.now = 'touch'; void this.cam('face', 2.4); void ctx.mood.to({ light: '#36437c', shade: '#131b40' }, 2.0); void this.f.fire.to(0.16, 1.8, 0); await ctx.wait(0.5); audio.sfx('heart', { gain: 0.5 }); void ctx.tween(1.6, (k) => this.glow(0, k * 0.99));
    (['て', 'が', 'み'] as const).forEach((c, i) => audio.beat(c, 0.62, (i - 1) * 0.2, 0.05 + i * 0.16)); const put = (i: number, dx: number): void => lit.place(i, [P[0] + dx, P[1] + 0.40, P[2] + 0.06], undefined, 0.24);
    put(0, -0.30); put(1, 0.30); void ctx.tween(0.7, (k) => lit.setOpacity(0, k)); await ctx.wait(0.55); void ctx.tween(0.7, (k) => lit.setOpacity(1, k)); await ctx.wait(0.9); await ctx.tween(0.9, (k) => { put(0, lerp(-0.30, -0.122, k)); put(1, lerp(0.30, 0.122, k)); joined(this.f, k); }, ease.inOut); audio.sfx('fuse', { gain: 0.35 }); await ctx.wait(0.6);
    this.now = 'label'; game.reveal('tegami', [P[0], P[1] + 0.40, P[2]]); void ctx.tween(0.7, (k) => { lit.setOpacity(0, 1 - k); lit.setOpacity(1, 1 - k); }, ease.in);      // the two go into the label: never two signs on each other
    await ctx.wait(4); void fox; await ctx.wait(0.8);
  }

  /** 9: the book turns back, and corrects itself. */
  private async pages(): Promise<void> { const { ctx, book } = this; this.now = 'book'; void ctx.tween(0.7, (k) => this.glow(0, 0.99 * (1 - k))); book.put([BOOK[0], land(BOOK[0], BOOK[1]) + 0.01, BOOK[1]]); void this.cam('book', 1.5); await ctx.wait(1.15); await book.back(() => this.touch.anywhere()); this.touch.off(); await this.cam('into', 0.9); }

  // ───────────────────────────────────────── 12, 13: it is asking
  /** Her at her place, kneeling, one hand bare; the fox in front of her. */
  private set(o: { fox?: V3; yaw?: number; pose?: 'sit' | 'palm' | 'sulk' | 'stand'; her?: 'palm' | 'stand' | 'holdOut'; cam: string }): void {
    const { her, fox, ctx, f } = this; ctx.mood.set(MOON); her.stop(); her.place(HER, EAST); her.bare = true; her.settle(o.her ?? 'palm'); fox.visible = true; fox.stop(); fox.place(o.fox ?? SPOT, o.yaw ?? WEST); fox.settle(o.pose ?? 'sit'); fox.cutNow = true; this.look(fox, her); this.look(her, fox); ctx.cam.cut(o.cam); this.snow.amount = 1; f.three.all((e) => { e.settle('sit' as never); void e.turnTo([-0.8, 0, 5.4]); e.lookAt(fox); });
    this.inside.visible = this.outside.visible = false; this.inner.value = 0; this.hollow.show = 0; this.paws.clear(); this.leafAt = 'none'; this.envAt = 'none'; this.golden(false); this.glow(0, 0); this.glow(1, 0); ctx.reveal.set(CH.fox, 0); fox.ink = 0;
  }
  private async ask(): Promise<Phase | null> {
    const { ctx, fox, her, touch, leaf, f } = this; this.set({ cam: 'ask' }); this.now = 'cough'; this.snow.freeze(); audio.hush(1, 0.1); audio.scene(null, { fade: 0.1 } as never); audio.loop('fire', 0.10, 2); audio.loop('snow', 0.15, 2);
    await ctx.wait(0.6); void fox.play('cough'); audio.sfx('cough'); await ctx.wait(0.55);
    fox.noseAt(this.v); const a = this.v.clone(); her.hand.getWorldPosition(this.v); const b = this.v.clone().add(new Vector3(0.03, 0.10, 0.02)); this.leafAt = 'air'; let landed!: () => void; const inHand = new Promise<void>((d) => { landed = d; }), given = this.given(), hung = given.then(() => inHand).then(() => this.hangs()); this.golden(true); this.asks('goal.4-4.b'); await ctx.tween(0.55, (k) => { leaf.position.lerpVectors(a, b, k); leaf.position.y += Math.sin(k * Math.PI) * 0.16; leaf.rotation.set(-0.42 + (1 - k) * 2.2, 0.1 + (1 - k) * 3, (1 - k) * 1.6); leaf.scale.setScalar(lerp(0.35, 1, k)); }, ease.out); this.leafAt = 'hand'; leaf.scale.setScalar(1); audio.sfx('leaf'); landed();
    this.look(her, xyz(b));
    // it turns round and shows her the place. The evening goes on in its own time, but it waits for nothing any more once she has given the word
    const soon = (s: number): Promise<unknown> => Promise.race([ctx.wait(s), given]);
    await soon(0.8); void f.three.koishi.play('clap' as never); audio.sfx('clap', { gain: 0.35 }); await soon(0.7);
    this.look(fox, null); await fox.turnTo(EAST); fox.settle('sulk'); await soon(0.35); this.look(fox, her); if (this.now === 'cough') this.now = 'ask'; f.three.all((e, _w, i) => { e.lookAt([e.pos.x + (i - 1) * 3, 6, -9]); });
    let t = 0, n = 0; const off = ctx.onUpdate((dt) => { t += dt; if (n === 0 && t > 8) { n = 1; this.look(fox, null); ctx.after(0.8, () => this.look(fox, her)); fx.sparkle(xyz(this.goldAt()), { size: 0.45 }); } if (n === 1 && t > 20) { n = 2; void f.three.koishi.play('nod' as never); fx.sparkle(xyz(this.goldAt()), { size: 0.45 }); } });
    await given; off(); await hung;
    await ctx.wait(0.8); this.snow.speed = 1; ctx.mood.to({ wind: 0.35 }, 0.6); audio.sfx('windtest', { gain: 0.7 }); this.look(fox, null); void ctx.tween(1.9, (k) => { this.flutter = Math.sin(Math.min(1, k * 1.15) * Math.PI); }, ease.linear); await ctx.wait(1.95); this.flutter = 0; ctx.mood.to({ wind: 0.12 }, 1.5); await ctx.wait(0.4);
    return 'open';
  }

  /** She gives the word, and every way of doing it is right the first time, from the moment the word can be seen: she pulls it, she clicks it, she clicks the fox, or the golden place. */
  private given(): Promise<void> {
    const { ctx, fox, touch, leaf } = this;
    return touch.on(() => { this.v.copy(this.goldAt()); this.v.y = 0.24; return this.v; }, 0.55 /* the whole fox: Anna pressed him, and the paper in her hand, for 50 seconds */, { or: [{ at: () => fox.pos.clone().setY(0.32), r: 0.42 }, { at: () => leaf.position, r: 0.26 }], near: (on) => { fox.flat = 0; void ctx.tween(0.18, (k) => { fox.perk = on ? k : 1 - k; }); audio.sfx('ear', { gain: 0.35 }); } });
  }
  /** The word leaves her hand. As long as she holds it, it goes where her finger goes; and then it hangs where it belongs. */
  private async hangs(): Promise<void> {
    const { ctx, fox, leaf, touch } = this, o = new Vector3(), d = new Vector3(), to = new Vector3(); this.now = 'hung'; this.asks(null); this.leafAt = 'air'; audio.sfx('leaf');
    if (touch.down) await new Promise<void>((done) => { let t = 0; const off = ctx.onUpdate((dt) => { t += dt; ctx.cam.ray(touch.x, touch.y, o, d); const k = (HER[2] + 0.62 /* in front of everything, also of the golden place */ - o.z) / d.z; to.copy(d).multiplyScalar(k).add(o); if (t > 0.10 && k > 0) { const q = 1 - Math.exp(-dt / 0.05); leaf.position.lerp(to, q); leaf.rotation.x += (-0.08 - leaf.rotation.x) * q; } if (!touch.down || t > 6) { off(); done(); } }); });
    const from = leaf.position.clone(), r = [leaf.rotation.x, leaf.rotation.y, leaf.rotation.z]; audio.sfx('hang');
    await ctx.tween(0.7, (k) => { const p = this.tag(), z = p.z; fox.body.point('tag', LOW, this.u); leaf.position.lerpVectors(from, this.u.set(this.u.x, Math.max(0.15, this.u.y), Math.max(z, this.u.z)), k); leaf.position.y += Math.sin(k * Math.PI) * 0.14; leaf.position.z += 0.115 * k; leaf.scale.setScalar(lerp(1, SMALL, k)); leaf.rotation.set(lerp(r[0], -0.1, k), lerp(r[1], 0.14, k), r[2] * (1 - k)); }, ease.inOut); this.leafAt = 'tag'; this.golden(false); audio.yes(0, 0, {}); fx.sparkle(xyz(leaf.position), { size: 0.5 }); fox.perk = 0;
  }

  // ───────────────────────────────────────── 14, 15: ink, and it opens
  private async open(): Promise<Phase | null> {
    const { ctx, fox, her, inside, f, lit, drop } = this; if (this.now !== 'hung') { this.set({ cam: 'ask', yaw: EAST, pose: 'sulk' }); this.leafAt = 'tag'; await ctx.wait(0.8); }
    // close: lines of writing rise through the white from inside. It looks at its paws, one after the other. At her
    this.now = 'ink'; f.three.all((e) => e.lookAt(fox)); void this.cam('ink', 2.2); await fox.turnTo(WEST + 0.55); fox.settle('sit'); this.look(fox, null); this.leafAt = 'none'; await ctx.wait(0.5);
    void ctx.reveal.flood(CH.fox, [fox.pos.x, 0.0, fox.pos.z], { seconds: 2.6, reach: 1.2 }); audio.sfx('melt', { gain: 0.4 }); void ctx.tween(3.4, (k) => { fox.ink = 0.50 * k; }); void ctx.tween(3, (k) => this.glow(1, 0.5 * k));
    await ctx.wait(1.2); audio.beat('み', 0.7); void fox.play('paws'); await ctx.wait(1.9); audio.beat('が', 0.7); await ctx.wait(1.9); audio.beat('て', 0.7); this.look(fox, her); await ctx.wait(1.2);
    // wide: it bows, the way she has bowed to everything on this mountain. All three bow back
    this.now = 'bow'; void this.cam('bow', 1.8); await ctx.wait(0.8); void fox.play('bow'); await ctx.wait(0.9); f.three.all((e, _w, i) => { ctx.after(i * 0.28, () => { void e.play('bow' as never); }); }); await ctx.wait(1.0); this.look(her, SPOT); await ctx.wait(1.2);
    // it opens. Once, and never again
    this.now = 'unfold'; audio.scene(null, { fade: 0.4 } as never); audio.loop('fire', 0.04, 1); void this.cam('open', 1.8); fox.settle('sit'); void fox.turnTo(WEST + 0.35); await ctx.wait(1.6); const s = inside; s.at(fox); s.open = 0; s.tip = 1; s.eye = 1; s.faint = fox.ink; s.dark = 1; s.pose(); s.visible = true; fox.visible = false;
    audio.cue('unfold'); void ctx.tween(3.4, (k) => { this.inner.value = Math.min(1, 0.15 + 0.95 * k); this.glow(1, 0.5 + 0.42 * k); }, ease.linear); ctx.after(4.6, () => { void ctx.tween(2, (k) => { this.inner.value = 1 - 0.12 * k; }); });
    ctx.after(0.55, () => { fox.tipAt(this.v); const x = this.v.x, z = this.v.z, y0 = Math.max(0.10, this.v.y), g = land(x, z); void ctx.tween(0.5, (k) => { s.tip = 1 - k; }); drop.visible = true; void ctx.tween(0.42, (k) => { drop.position.set(x, lerp(y0, g + 0.01, k * k), z); }, ease.linear).then(() => { drop.visible = false; audio.sfx('inkdrop'); this.heartAt = [x + 0.10, g + 0.02, z + 0.12]; lit.place(this.heartSign, this.heartAt, [-0.7071, 0, 0, 0.7071], 0.26); lit.setColor(this.heartSign, 0.07, 0.065, 0.10); void ctx.tween(0.8, (k) => { lit.setProgress(this.heartSign, Math.max(0.001, k)); lit.setOpacity(this.heartSign, 0.95); }).then(() => ctx.wait(2.2)).then(() => ctx.tween(1.8, (k) => lit.setOpacity(this.heartSign, 0.95 * (1 - k)))); }); });
    ctx.after(2.9, () => { void this.cam('page', 2.8); });
    await s.unfold(); s.open = 5; this.flat(true); audio.sfx('page', { gain: 0.5 }); void ctx.tween(0.9, (k) => { this.letter.open = 1 - k; }, ease.inOut); await ctx.wait(2.6);                                         // the eye was the last thing. Now it is a dot of ink in a line of writing
    // couriers do not read letters: she looks away at once, and the page slips into its envelope by itself
    this.now = 'slip'; void this.cam('open', 1.4); this.look(her, null); her.settle('stand'); void her.turnTo(-160 * D); await ctx.wait(0.4); await this.slip(); void ctx.tween(1.2, (k) => this.glow(1, 0.5 * (1 - k)));
    store.set('her.fox', true); last.phase = 'doubt'; await ctx.wait(1.0); return 'doubt';
  }
  /** While it lies there open it is the letter itself, sharp down to the last stroke. */
  private flat(on: boolean): void {
    const { letter: p, inside: s } = this; s.visible = !on; p.visible = on; if (!on) return;
    p.open = 1; p.name = 1; p.book = 0; p.belly = p.curl = p.breath = 0; p.width = s.width; p.exact = true; p.sky(1.16, 1.17, 1.22); p.lamp([-1.4, 1.2, 4.0], 2.4, [0.06, 0.04, 0.02]); p.at.position.set(s.pos.x, s.pos.y + 0.014, s.pos.z); p.at.rotation.set(-Math.PI / 2, 0, 0);
  }
  private heartAt: V3 = [0, -9, 0];
  /** The envelope comes out of her bag and leans in the snow; the page folds itself in the middle and goes in from above. */
  private async slip(): Promise<void> {
    const { ctx, env, letter: p } = this, x = p.at.position.x, y0 = p.at.position.y, z0 = p.at.position.z, z = z0 + 0.10, g = land(x, z), lean = -0.62, w0 = p.width, up = new Vector3(), bag: V3 = [HER[0] + 0.1, 0.45, HER[2] + 0.16]; this.envAt = 'air'; env.scale.setScalar(1.18); audio.sfx('flutter', { gain: 0.5 });
    // where the folded sheet hangs over its envelope: d metres above, along the way it leans, and just behind it
    const over = (d: number): Vector3 => up.set(0, d, -0.011).applyEuler(env.rotation).add(env.position);
    void ctx.tween(0.95, (k) => { p.book = k; }, ease.inOut); void ctx.tween(0.95, (k) => { p.at.rotation.set(lerp(-Math.PI / 2, lean, k), 0, 0.03 * k); over(0.27); p.at.position.set(lerp(x, up.x, k), lerp(y0, up.y, k) + Math.sin(k * Math.PI) * 0.06, lerp(z0, up.z, k)); p.width = lerp(w0, 0.42, k); }, ease.inOut);
    await ctx.tween(0.7, (k) => { env.position.set(lerp(bag[0], x + 0.02, k), lerp(bag[1], g + 0.105, k) + Math.sin(k * Math.PI) * 0.22, lerp(bag[2], z, k)); env.rotation.set(lean * k, (1 - k) * 2.6, 0.03 * k); }, ease.inOut); await ctx.wait(0.3); audio.sfx('page', { pitch: 2 });
    await ctx.tween(0.5, (k) => { p.at.position.copy(over(0.27 * (1 - k))); }, ease.in); p.visible = false; p.book = 0; audio.sfx('fold'); void ctx.tween(0.32, (k) => env.scale.setScalar(1.18 * (1 + 0.05 * Math.sin(k * Math.PI)))); await ctx.wait(0.5);
  }

  /** The one sad picture of the game. */
  private async doubt(): Promise<Phase | null> {
    const { ctx, paws, hollow, fox } = this; this.now = 'doubt'; this.her.place(HER, -165 * D); this.her.settle('stand'); fox.visible = this.inside.visible = this.letter.visible = false; this.leafAt = this.envAt = 'none'; this.env.visible = this.leaf.visible = false; this.f.writing.sync(); this.snow.amount = 1; this.snow.speed = 0.6; this.glow(1, 0); ctx.mood.set(MOON); this.f.three.all((e) => e.settle('sit' as never));
    const y = land(SPOT[0], SPOT[2]); hollow.put(SPOT[0], y, SPOT[2], 0.23, 0.17); hollow.show = 1; paws.clear(); paws.walk([3.0, 4.86], [SPOT[0] + 0.26, SPOT[2] - 0.05], land); audio.scene(null, { fade: 0.2 } as never); audio.loop('fire', 0, 0.3); audio.loop('snow', 0.25, 0.5);
    ctx.cam.cut('doubt'); if (!this.calm) void ctx.cam.play('doubt2', 4.2); await ctx.wait(3.3); return 'deliver1';
  }

  /** Waits for her touch. If she does not find the place, it glints after a while; later the three at the fire point at it. Never a word. */
  /** She touches something else: it says what it is made of, and every second time the one thing that waits for her glints. Never a word up here. */
  private missed(x: number, y: number, n: number): void {
    const { ctx } = this; ctx.cam.ray(x, y, this.u, this.aimed); ctx.app.onKnock?.(this.u, this.aimed); const w = this.touch.wanted; if (w && n % 2 === 0) fx.sparkle('x' in w ? [w.x, w.y, w.z] : [w[0], w[1], w[2]], { size: 0.45 });
  }
  private readonly aimed = new Vector3();
  private async wants(at: () => Vector3, r: number, after = 6): Promise<void> {
    const { ctx, f } = this; let t = 0, n = 0; const off = ctx.onUpdate((dt) => { t += dt; if (t < after + n * 5) return; n++; const p = xyz(at()); fx.sparkle(p, { size: 0.45, quiet: n > 1 }); if (n % 3 === 0) { this.point(p); ctx.after(3, () => f.three.all((e) => { e.settle('sit' as never); })); } });
    await this.touch.on(at, r); off();
  }

  // ───────────────────────────────────────── she delivers it to herself
  /** One click, wherever: she does all of it. The three parts are still three moments of the save, and whoever comes back in the middle of them has clicked already. */
  private async deliver(n: 1 | 2 | 3): Promise<Phase | null> {
    const { ctx, her, env, f } = this, L: V3 = [HER[0] - 0.25, 0, HER[2] - 0.10], R: V3 = [HER[0] + 0.95, 0, HER[2] - 0.10], M: V3 = [(L[0] + R[0]) / 2, 0.02, HER[2] + 0.30 /* before the dry grass, not in it */];
    if (this.now !== `deliver${n}`) { ctx.mood.set(MOON); this.fox.visible = this.inside.visible = this.letter.visible = false; this.hollow.show = 0; this.paws.clear(); her.stop(); her.place(n === 3 ? R : L, n === 3 ? WEST : EAST); her.bare = false; her.settle(n === 1 ? 'holdOut' : 'stand'); this.envAt = n === 1 ? 'hands' : 'air'; this.snow.amount = 1; this.snow.speed = 0.8; if (n > 1) { env.position.set(M[0], M[1] + 0.10, M[2]); env.rotation.set(-0.12, 0, 0); } ctx.cam.cut('give'); f.three.all((e) => { e.settle('sit' as never); void e.turnTo([-0.8, 0, 5.4]); e.lookAt(her); }); audio.loop('fire', 0.12, 1.5); audio.loop('snow', 0.2, 1); audio.hush(1, 0.2); if (n > 1) await ctx.wait(0.7); }
    this.now = `deliver${n}`; this.asks('goal.4-4.c');      // the line stays until it is delivered
    if (n === 1) { // the badge, the name, the badge, the name: she does that for herself, again and again, while nobody clicks. Then at once a bow, to nobody
      let look = 0.5; const off = ctx.onUpdate((dt) => { if ((look -= dt) > 0) return; look = 8; void her.play('check'); });
      await this.wants(() => this.v.copy(env.position), 9); off(); her.settle('holdOut'); void her.play('bow'); fx.sparkle(xyz(env.position), { size: 0.5 }); audio.sfx('flutter', { gain: 0.4 }); await ctx.wait(0.95);
      env.getWorldPosition(this.v); const a = this.v.clone(), rx = env.rotation.x, ry = env.rotation.y; this.envAt = 'air'; await ctx.tween(0.55, (k) => { env.position.set(lerp(a.x, M[0], k), lerp(a.y, M[1] + 0.10, k * k), lerp(a.z, M[2], k)); env.rotation.set(lerp(rx, -0.12, k), lerp(ry, 0, k), 0); }, ease.linear); audio.sfx('snowfall', { gain: 0.4 }); her.settle('stand'); await ctx.wait(0.3); this.now = 'deliver2'; return 'deliver2';
    }
    if (n === 2) { // she walks round to the other side and bows back
      await her.walkTo([M[0], 0, HER[2] + 0.82], { speed: 1.6 }); await her.walkTo(R, { speed: 1.6, face: WEST }); await ctx.wait(0.2); await her.play('bow'); this.now = 'deliver3'; return 'deliver3';
    }
    void her.play('take'); await ctx.wait(1.0); this.envAt = 'hands'; audio.cue('delivered'); this.asks(null); audio.sfx('page', { gain: 0.5 }); await ctx.wait(0.9); her.settle('holdOut'); void this.over.narrate(str('del.1'), 2.4); f.three.all((e, _w, i) => { ctx.after(0.35 + i * 0.37, () => { void e.play('clap' as never); }); }); await ctx.wait(3.2);
    last.phase = 'envelope'; await ctx.app.go('a4s4-letter', 'envelope'); return null;
  }

  // ───────────────────────────────────────── the last word
  private strip(turn: number | null): void {
    game.ui.strip(turn === null ? null : { id: 'last', parts: [{ text: '手紙', kind: 'cut' }, { text: 'が', kind: 'cut' }, { text: 'ある', kind: 'plate', shape: 'does', back: 'いる', turn }], tray: [], slot: (n) => { if (n === 2) this.turned?.(); }, tile: () => { /* nothing to lay */ } });
  }
  private turned: (() => void) | null = null;
  /** How the letter leans in its hollow: middle, and back from upright. */
  private lay(k = 0): void { const p = this.letter, h = p.layout.h * p.at.scale.x, lean = lerp(-0.80, -Math.PI / 2, k), g = land(SPOT[0], SPOT[2]); p.at.position.set(SPOT[0] + 0.02, g + 0.012 + (h / 2) * Math.cos(lean) * (1 - k), SPOT[2] + 0.05 * (1 - k)); p.at.rotation.set(lean, 0.05 * (1 - k), -0.035 * (1 - k)); }
  private async still(): Promise<Phase | null> {
    const { ctx, her, outside, hollow, f, fox, touch, letter } = this; this.now = 'still'; ctx.mood.set(MOON); ctx.reveal.set(CH.fox, 1); fox.visible = this.inside.visible = outside.visible = false; her.stop(); her.place([HER[0] - 0.02, 0, HER[2] - 0.12], EAST + 0.12); her.bare = true; her.settle('palm'); this.look(her, SPOT); this.leafAt = this.envAt = 'none'; this.snow.amount = 1; this.snow.speed = 0.7;
    letter.visible = true; letter.open = 1; letter.name = 1; letter.book = 0; letter.belly = 0.25; letter.curl = 0.35; letter.breath = 0.03; letter.width = 1.02; letter.exact = true; letter.sky(1.02, 1.05, 1.14); letter.lamp([-1.4, 1.2, 4.0], 2.4, [0.22, 0.14, 0.05]); this.lay();
    hollow.put(SPOT[0], land(SPOT[0], SPOT[2]), SPOT[2] + 0.16, 0.60, 0.20); hollow.show = 0.75; this.paws.clear(); f.three.all((e) => { e.settle('sit' as never); void e.turnTo([-0.8, 0, 5.4]); e.lookAt(her); }); fox.place(SPOT, WEST);
    ctx.cam.cut('still'); audio.scene(null, { fade: 0.2 } as never); audio.hush(1, 0.2); audio.loop('snow', 0.22, 1); audio.loop('fire', 0.07, 1); await ctx.wait(2.4); this.strip(0); this.now = 'plate';
    // nothing hurries her. After four seconds the ribbon says what one can do; what it means she knows herself
    let t = 0, n = 0, told = false; const off = ctx.onUpdate((dt) => { t += dt; if (!told && t > 4) { told = true; this.asks('goal.4-4.f'); } letter.curl = 0.35 + 0.10 * Math.max(0, Math.sin(t * 0.7)) ** 6; if (n === 0 && t > 14) { n = 1; audio.sfx('windtest', { gain: 0.3 }); this.strip(0.42); ctx.after(0.8, () => { if (this.turned) this.strip(0); }); } if (n === 1 && t > 28) { n = 2; void f.three.koishi.play('peek' as never); this.point([SPOT[0], 0.1, SPOT[2]]); ctx.after(3, () => f.three.all((e) => e.settle('sit' as never))); } if (n === 2 && t > 45) { n = 3; this.strip(0.5); } });
    await new Promise<void>((done) => { this.turned = done; const key = async (): Promise<void> => { await ctx.wait(1.2); await touch.on(() => SPOT, 0.001); done(); }; void key(); }); this.turned = null; touch.off(); off(); this.asks(null);
    audio.sfx('tok'); this.strip(1); return 'alive';
  }
  /** いる. She brought it back by knowing the word. */
  private async alive(): Promise<Phase | null> {
    const { ctx, her, outside, fox, f } = this, t = f.three; void f; if (this.now !== 'plate') { last.phase = 'still'; return 'still'; }
    const { letter } = this; this.now = 'nothing'; await ctx.wait(0.35 + 1.2); this.strip(null);
    // a corner moves. Nobody has touched it
    await ctx.tween(0.45, (k) => { letter.curl = 0.35 + 2.1 * Math.sin(k * Math.PI); }); audio.sfx('ear', { gain: 0.5 }); await ctx.wait(0.75); await ctx.tween(0.40, (k) => { letter.curl = 0.35 + 2.9 * Math.sin(k * Math.PI); letter.belly = 0.25 + 0.9 * Math.sin(k * Math.PI); }); audio.sfx('ear'); await ctx.wait(0.3);
    this.now = 'refold'; audio.sfx('page', { gain: 0.6 }); await ctx.tween(0.26, (k) => { this.lay(k); letter.belly = 0.25 * (1 - k); letter.curl = 0.35 * (1 - k); letter.breath = 0; }, ease.in); outside.at(fox); outside.width = letter.width; outside.yaw = 0; outside.pos.set(SPOT[0] + 0.02, land(SPOT[0], SPOT[2]) + 0.012, SPOT[2]); outside.open = 5; outside.pose(); outside.visible = true; letter.visible = false;
    audio.cue('refold'); this.inner.value = 0.9; void ctx.tween(1.2, (k) => { this.inner.value = 0.9 * (1 - k * k); }, ease.linear); await outside.fold(true); outside.visible = false; fox.place([SPOT[0] + 0.02, 0, SPOT[2]], outside.turn); fox.visible = true; fox.ink = 1; fox.settle('sit'); fox.cutNow = true; void ctx.tween(0.8, (k) => { this.hollow.show = 0.75 * (1 - k); }); await ctx.wait(0.35); void fox.play('sneeze'); audio.sfx('sneeze'); await ctx.wait(1.3);
    // the writing is on the outside. Front, back
    void this.cam('ask', 2.2); await fox.play('paws'); await fox.play('scratch'); this.look(fox, her); await ctx.wait(0.4);
    // then it does what it never did
    audio.scene('letter'); fox.settle('stand'); void her.settle('palm'); await fox.walkTo([HER[0] - 0.1 + REACH, 0, HER[2] + 0.02], { speed: 1.0, near: 0.015, face: WEST }); fox.settle('palm'); fox.wag = 1; this.now = 'iru';
    void this.cam('all2', 2.6); this.face([-1.2, 0, 5.4]); t.all((e, _w, i) => { ctx.after(0.3 + i * 0.1, () => { void e.play('joy' as never); }); }); void this.cuts.say('人'); void this.say.nagi.say({ text: 'てがみが いる！', romaji: 'Tegami ga iru!' }, { now: true, hold: 3.4 }); ctx.after(0.25, () => { void this.say.beru.say({ text: 'テガミが いる！', romaji: 'Tegami ga iru!' }, { now: true, hold: 3.4 }); }); this.snow.speed = 1; audio.loop('fire', 0.3, 1); await ctx.wait(4.6);
    last.phase = 'window'; await ctx.go('a4s4-home'); return null;
  }
}
export type { Vector4 };
