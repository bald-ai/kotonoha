/**
 * Everybody in the garden who has an opinion: the bear, the stone with the broom, the fox. And the help, the opening, the last quiet minute.
 * Nobody here decides anything about the puzzle: they look at the season where they are, and act on it.
 */
import { Mesh, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import type { Courier } from '../chars';
import { Gardener } from '../chars/stone';
import { ease } from '../core/ease';
import { MAT } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { game, type StrId } from '../game';
import type { Voice } from '../game/speech';
import type { Puzzle } from '../game/stage';
import { Geo, lerp, TAU, type V3 } from '../kit/geo';
import { AT, LEDGE, TOP, inPond, isle, land, type Quarter } from './a4s1.data';
import { Bear, type BearAct } from './a4s1.cast';
import { need, YEAR, type Need, type Sign } from './a4s1.model';
import { LEAF_PILES } from './a4s1.plants';
import { foot, type Play } from './a4s1.play';

const P = (x: number, y: number, z: number): V3 => [x, y, z];
const v = new Vector3();

// ───────────────────────────────────────────────────────────── the bear

export class BearLife {
  readonly bear: Bear;
  private readonly bowl: Mesh;
  private readonly hat: Mesh;
  private readonly fan: Mesh;
  private season = -1;
  private girth = 1;
  private busy = false;
  private said = 0;
  private hatOn = false;
  private readonly voice: Voice;
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const ch = ctx.ch('熊'), b = (this.bear = new Bear({ word: ch }));
    const g = new Geo(3); g.lathe([[0.10, 0], [0.12, 0.02], [0.22, 0.10], [0.25, 0.17], [0.225, 0.17], [0.19, 0.09], [0, 0.04]], { sides: 18, kind: 'wood', color: '#8c3b26', word: ch, line: 'bold' }); this.bowl = new Mesh(g.bake(), MAT.world); this.bowl.position.set(0, -0.05, 0.05); b.hold.add(this.bowl);
    const f = new Geo(4); f.sheet(10, 3, (u, w) => { const a = (u - 0.5) * 2.0, r = 0.06 + w * 0.36; return P(Math.sin(a) * r, Math.cos(a) * r, 0.02 * Math.sin(u * 40)); }, { double: true, kind: 'paper', color: '#e9d08a', word: ch }); f.rod(P(0, -0.12, 0), P(0, 0.10, 0), 0.016, { sides: 5, kind: 'wood', color: '#7c5236', word: ch }); this.fan = new Mesh(f.bake(), MAT.world); this.fan.position.set(0, 0.06, 0.05); this.fan.rotation.order = 'YXZ'; b.hand.add(this.fan); ctx.own(this.bowl.geometry); ctx.own(this.fan.geometry); // hung on by hand, so nobody else throws them away
    ctx.actor(b, this.home(), 0); b.place(this.home(), 0);
    const h = new Geo(5); calyx(h); this.hat = ctx.prop(h, { shadow: false }); this.hat.visible = false;
    this.voice = play.g.speaker({ id: 'bear', name: 'the bear', folk: 'summit', at: { pos: b.pos, lift: 2.2 }, pitch: -9 });
    ctx.interact({ id: 'bear', at: b, lift: 0.8, r: 0.85, near: 1.9, priority: -0.2, when: () => !this.busy && play.reach('W') && this.season < 4, use: () => this.meet() });
    ctx.onUpdate((dt) => this.update(dt));
  }
  private home(): V3 { return [AT.bear[0], land(AT.bear[0], AT.bear[2]), AT.bear[2]]; }
  private sun(): V3 { return [AT.bearSun[0], land(AT.bearSun[0], AT.bearSun[2]), AT.bearSun[2]]; }
  /** As he is after a reload. */
  restore(): void {
    const b = this.bear, eaten = this.play.s.fruit === 'eaten', at = eaten ? this.sun() : this.home(); this.busy = false; this.season = -1; b.relax(); b.place(at, eaten ? 0.35 : 0); this.hatOn = eaten; this.look(true); b.cutNow = true;
  }
  private look(now = false): void {
    const { bear: b, play } = this, p = b.pos, w = play.p.sea.at('W', p.x, 0.5, p.z); if (w === this.season) return;
    const was = this.season, ch = this.ctx.ch('熊'); this.season = w;
    if (now) this.ctx.reveal.set(ch, w < 4 ? 1 : 0); else if (w < 4 && was > 3) void this.ctx.reveal.flood(ch, [p.x, p.y, p.z], { seconds: 0.7, reach: 4 }); else if (w > 3) void this.ctx.reveal.drain(ch, [p.x, p.y, p.z], { seconds: 0.7, reach: 4 });
    if (!this.busy) this.pose(was < 0 || now);
  }
  private pose(quiet = false): void {
    const b = this.bear, w = this.season, sat = this.play.s.fruit === 'eaten', act: BearAct = sat ? (['happy', 'fan', 'happy', 'sunsleep', 'happy'] as const)[w] : (['hungry', 'fan', 'stuck', 'den', 'den'] as const)[w];
    this.girth = sat ? [1.08, 1.02, 1.30, 1.12, 1.05][w] : [0.84, 1, 1.32, 1.08, 1.05][w];
    this.bowl.visible = act === 'hungry'; this.fan.visible = act === 'fan';
    b.yaw = act === 'fan' ? -1.35 : sat ? 0.35 : 0; if (!quiet && act !== 'den' && act !== 'fan') void b.play('up'); b.settle(act);
    if (this.said < this.ctx.time - 3) this.said = this.ctx.time - 9; // he will be heard soon
  }
  private update(dt: number): void {
    const b = this.bear, c = this.ctx; this.look(); b.girth += (this.girth - b.girth) * Math.min(1, dt * 2.2);
    if (this.fan.visible) this.fan.rotation.set(0, 1.2, 0.42 * Math.sin(c.time * 8.5));
    this.hat.visible = this.hatOn && this.season < 5; if (this.hatOn) { b.body.point('hat', [0.03, 1.60, 0.05], v); this.hat.position.copy(v); this.hat.rotation.set(b.body.j.head.rx + b.body.j.hips.rx, b.yaw, 0.12 + b.body.j.head.rz); }
    // グーグー: a snore in winter, a stomach in spring. The same word
    if (!this.busy && (this.season === 3 || (this.season === 0 && this.play.s.fruit !== 'eaten')) && c.time - this.said > 17) { const p = c.player.pos; if (Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < 17) this.growl(); else this.said = c.time - 12; }
  }
  private growl(): void { this.said = this.ctx.time; if (this.season === 3) audio.sfx('snore'); else audio.sfx('purr', { pitch: -8 }); void this.voice.say('bear'); this.play.g.saw('グーグー', this.season === 3 ? 'snore' : 'stomach', { heard: true }); }
  private async meet(): Promise<void> {
    const b = this.bear, p = this.ctx.player as Courier, w = this.season, sat = this.play.s.fruit === 'eaten';
    if (w === 3) { void p.play('peek'); this.growl(); await this.ctx.wait(1.2); return; }
    if (w === 0 && !sat) { this.growl(); b.lookAt(p); await this.ctx.wait(1.6); b.lookAt(null); return; }
    if (w === 2 && !sat) { audio.sfx('hiccup'); void p.play('surprise'); await b.play('wriggle'); return; }
    if (w === 1) { audio.sfx('breathe'); await this.ctx.wait(1.2); return; }
    void p.play('pat'); audio.sfx('laugh', { pitch: -7 }); await b.play('laugh');
  }
  /** Spring has reached him, and there is a persimmon at his nose. */
  async breakfast(): Promise<void> {
    const c = this.ctx, b = this.bear, play = this.play; if (this.busy) return; this.busy = true;
    await c.until(() => this.season === 0 || c.gone); await c.wait(0.4); if (c.gone) return;
    this.girth = 0.84; this.bowl.visible = false; b.settle('hungry'); audio.sfx('snore'); await b.play('up'); this.growl(); await c.wait(0.5);
    b.lookAt(play.fruitPos); await b.turnTo([play.fruitPos.pos.x, play.fruitPos.pos.z]); audio.sfx('sniff'); await b.play('sniff'); if (c.gone) return;
    // out into the sun with it
    const s = this.sun(), f0 = play.fruitPos.pos.clone(); b.settle('roll'); audio.sfx('roll', { gain: 0.6 });
    let on = true; const off = c.onUpdate(() => { if (!on) return; const k = Math.min(1, b.walked - w0), x = b.pos.x + Math.sin(b.yaw) * 1.15, z = b.pos.z + Math.cos(b.yaw) * 1.15; play.bite(1, [lerp(f0.x, x, k), land(x, z) + 0.66, lerp(f0.z, z, k)]); play.fruit.rotation.x += b.gait * 0.03; }), w0 = b.walked;
    await b.walkTo([-10.35, 0, 0.4], { free: true, speed: 1.35 }); await b.walkTo(s, { free: true, speed: 1.35 }); on = false; off(); if (c.gone) return;
    await b.turnTo(0.35); b.lookAt(null); b.settle('munch'); const at = (k: number): V3 => [b.pos.x + Math.sin(b.yaw) * (0.95 - 0.1 * (1 - k)), b.pos.y + 0.20 + 0.60 * k, b.pos.z + Math.cos(b.yaw) * (0.95 - 0.1 * (1 - k))];
    const from = play.fruitPos.pos.clone(); await c.tween(0.4, (k) => { const t = at(1); play.bite(1, [lerp(from.x, t[0], k), lerp(from.y, t[1], k), lerp(from.z, t[2], k)]); }, ease.inOut);
    for (const [k0, k1] of [[1, 0.78], [0.78, 0.52], [0.52, 0.26], [0.26, 0]] as const) { await c.wait(0.9); audio.sfx('pof', { pitch: -5 }); this.girth += 0.07; await c.tween(0.16, (k) => play.bite(lerp(k0, k1, k), at(lerp(k0, k1, k))), ease.out); await c.wait(0.42); if (c.gone) return; }
    this.hatOn = true; audio.sfx('pon'); this.busy = false; this.pose(true); await c.wait(0.3); void b.play('laugh'); await c.wait(0.7); if (c.gone) return; play.g.keep('bear', 'It used to be breakfast.'); await c.wait(0.6);
  }
  /** Too hot, or too full: it stays where it is. */
  refuse(): void { if (this.busy || this.play.s.fruit !== 'atBear') return; if (this.season === 1) void this.bear.play('toe'); else if (this.season === 2) void this.bear.play('wriggle'); }
}
/** The four leaves of a persimmon. After breakfast they are a hat. */
function calyx(g: Geo): void {
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; g.sheet(4, 5, (u, w) => { const q = (u - 0.5) * 2, W = 0.17 * Math.sin(Math.PI * Math.min(1, w * 0.85 + 0.15)), R = 0.03 + w * 0.34; return P(Math.cos(a) * R - Math.sin(a) * q * W, 0.10 - 0.10 * w * w, Math.sin(a) * R + Math.cos(a) * q * W); }, { double: true, kind: 'matte', color: '#7d8f4a', word: 63 }); }
  g.cyl(0.035, 0.05, 0.16, { sides: 6, kind: 'wood', color: '#6e5145', word: 63 }).move(0, 0.08, 0);
}

// ───────────────────────────────────────────────────────────── the stone with the broom

export class GardenerLife {
  readonly who: Gardener;
  private season = 4;
  private awake = false;
  private job = 0;
  private readonly voice: Voice;
  private readonly home: V3 = [AT.gardener[0], land(AT.gardener[0], AT.gardener[2]), AT.gardener[2]];
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const ch = ctx.ch('石'), w = (this.who = new Gardener({ word: ch })); w.speed = 1.5;
    ctx.actor(w, this.home, 0.35); w.place(this.home, 0.35); w.settle('asleep'); w.broom = false;
    play.g.signs.stampRoom(3, '#b4ab98', '石');
    // his broom leans against the stone and waits for somebody (the notebook speaks of it)
    { const f = play.p.faces.plate.at, b = new Geo(97); b.group(() => { b.rod([0, 0.30, 0], [0, 1.28, 0], 0.024, { sides: 6, color: '#8a6a48', kind: 'wood' }); b.lathe([[0, 0], [0.17, 0.0], [0.15, 0.12], [0.085, 0.30], [0.045, 0.42], [0, 0.44]], { sides: 11, color: '#c9ab6a', kind: 'straw' }).scale(1, 1, 0.6); b.cyl(0.052, 0.056, 0.05, { sides: 9, color: '#7a4a34', kind: 'cloth' }).move(0, 0.36, 0); }, { word: ch, line: 'use' }); const m = ctx.prop(b); m.position.set(f[0] - 1.42, land(f[0] - 1.42, f[2] + 0.34), f[2] + 0.34); m.rotation.set(-0.20, 0.1, -0.26); ctx.onUpdate(() => { m.visible = !w.broom; }); }
    this.voice = play.g.speaker({ id: 'gardener', name: 'the stone with the broom', folk: 'stone', at: w, stamps: [P(-6.0, land(-6.0, 9.2) + 0.02, 9.2), P(-5.1, land(-5.1, 9.5) + 0.02, 9.5), P(-4.2, land(-4.2, 9.75) + 0.02, 9.75)], stampSize: 0.72 });
    ctx.interact({ id: 'gardener', at: w, lift: 0.45, r: 0.6, near: 1.2, priority: -0.2, when: () => play.reach('A'), use: () => this.meet() });
    ctx.onUpdate(() => { const s = play.p.sea.at('S', w.pos.x, 0.3, w.pos.z); if (s !== this.season) { const was = this.season; this.season = s; if (this.awake && was !== s) this.think(); } });
  }
  restore(): void { this.awake = this.play.s.awake; this.ctx.reveal.set(this.ctx.ch('石'), this.awake || this.play.s.t.S !== '' ? 1 : 0); this.who.place(this.home, 0.35); this.who.broom = this.awake && this.play.s.got !== ''; if (this.play.owed) { this.play.owed = false; void this.ctx.wait(2.6).then(() => this.give()); } if (this.awake) this.think(); else this.who.settle('asleep'); }
  private async meet(): Promise<void> { const w = this.who, p = this.ctx.player as Courier; if (!this.awake) { audio.sfx('knock'); void p.play('knock'); await this.ctx.wait(0.7); return; } w.lookAt(p); audio.sfx('say', { who: 'stone' }); void p.play('bow'); await w.play('nod'); }
  /** ある → いる, and back. */
  async wake(on: boolean, live: boolean): Promise<void> {
    const w = this.who, c = this.ctx, first = on && live && !this.met; this.awake = on; const job = ++this.job;
    if (!live) { this.restore(); return; }
    if (!on) { w.stop(); w.relax(); w.settle('asleep'); audio.sfx('say', { who: 'stone', pitch: -5 }); return; }
    void c.reveal.flood(c.ch('石'), [w.pos.x, w.pos.y, w.pos.z], { seconds: 0.8, reach: 3 });
    audio.sfx('gravel'); w.settle('stand'); w.lookAt(c.player); await w.play('surprise'); if (job !== this.job) { if (first) this.give(); return; }
    if (!first) { this.think(); return; }
    this.met = true; this.play.g.confirm('石', 'plate', { quiet: true }); /* it says 石 on him, and he has opened his eyes */ void this.play.g.tell('s42.iru'); void this.voice.say('stone.hito'); await c.wait(0.8); w.broom = true;
    c.after(1.2, () => this.give()); await w.play('dig'); w.lookAt([AT.S[0], 1.6, AT.S[2]]); this.give(); if (job === this.job) { await w.play('shrug'); if (job === this.job) this.think(); }
  }
  private met = false;
  private given = false;
  /** Out of his moss: the first of four leaves. */
  private give(): void {
    if (this.given || game.bag.has('冬')) return; this.given = true; const c = this.ctx, g = this.play.g, w = this.who, at: V3 = [w.pos.x + 0.35, w.pos.y + 0.95, w.pos.z + 0.45];
    const s = g.sheets.add({ at, glyph: '冬', size: 0.5 }); s.grow = 0.01; audio.sfx('leaf');
    void (async () => { await s.growTo(1, 0.4); await c.wait(0.4); game.gain({ id: '冬', glyph: '冬', once: true }, { at }); const p = c.player; await s.fly([p.pos.x, p.pos.y + 0.75, p.pos.z], 0.7, { size: 0.2, up: 0.5 }); s.free(); g.progress(); this.play.teach(); })();
  }
  /** What a stone with a broom does all day. */
  private think(): void { const job = ++this.job; void this.day(job).catch(() => undefined); }
  private async day(job: number): Promise<void> {
    const c = this.ctx, w = this.who, ok = () => job === this.job && this.awake && !c.gone, s = this.season;
    w.broom = s !== 1; w.lookAt(null); w.settle('stand'); await c.wait(1.3); if (!ok()) return;
    if (this.play.s.planted && this.play.now.E === '秋' && this.play.s.fruit === 'tree') { await w.walkTo([5.35, 2.0], { speed: 2.2, face: [6.6, 0.3] }); w.lookAt([6.6, 1.0, 0.3]); await w.play('joy'); return; }
    if (s === 1) { await w.walkTo([3.15, 6.55], { speed: 1.6, face: 0.2 }); if (!ok()) return; w.settle('rest'); await c.wait(0.6); if (ok()) await this.voice.say('ge.kyuu'); return; }
    let n = 0; const spots: readonly (readonly [number, number])[] = [[-5.0, 7.6], [-5.5, 8.6], [-4.4, 10.2], [-2.6, 10.8], [-5.2, 10.6]];
    while (ok()) {
      const [x, z] = spots[n % spots.length]; await w.walkTo([x, z], { speed: 1.1 }); if (!ok()) return; await w.turnTo(0.3); if (!ok()) return;
      if (s > 3) { await w.play(n % 2 ? 'shrug' : 'seek'); await c.wait(3); n++; continue; }
      w.settle('sweep'); for (let i = 0; i < 3 && ok(); i++) { audio.sfx('sweep', { gain: 0.4 }); await c.wait(1.7); }
      if (n === 0 && ok()) { await this.voice.say(s === 0 ? 'ge.hana' : s === 2 ? 'ge.ha' : 'ge.yuki'); if (s === 3) this.play.g.confirm('雪', 'broom', { quiet: true }); } // he says what he sweeps
      if (n === 1 && s === 2 && ok()) { await this.voice.say('ge.ha'); await c.wait(0.8); if (ok()) await this.voice.say('ge.ha'); }
      await c.wait(1.7); w.settle('stand'); await c.wait(0.5); n++;
    }
  }
  /** The whole year is here. He looks at all four corners, puts the broom down, and rests. */
  async year(): Promise<void> {
    const job = ++this.job, c = this.ctx, w = this.who; if (!this.awake) return; await c.wait(1.4);
    w.settle('stand'); await w.play('corners'); if (job !== this.job) return;
    w.broom = false; audio.sfx('rap', { gain: 0.5 }); w.lookAt(c.player); w.settle('rest'); await this.voice.say('ge.kyuu');
  }
  /** 休: somebody leans on the tree and takes a nap. */
  async nap(at: V3, q: Quarter): Promise<void> {
    if (!this.awake || q === 'W' || q === 'N') { await this.ctx.wait(2); return; }
    const job = ++this.job, w = this.who; if (await w.walkTo(at, { speed: 3.2, face: 0.2 }) && job === this.job) { w.broom = false; w.settle('rest'); audio.sfx('snore', { pitch: 5, gain: 0.6 }); await this.ctx.wait(3.2); } if (job === this.job) this.think();
  }
  /** Something is coming up in the bed. He has to see that. */
  async kneel(): Promise<void> {
    if (!this.awake) return; const job = ++this.job, w = this.who; w.settle('stand'); w.broom = true; if (!(await w.walkTo([7.0, 1.5], { speed: 2.6, face: [AT.bed[0], AT.bed[2]] })) || job !== this.job) return;
    w.settle('kneel'); await this.ctx.wait(5); if (job === this.job) this.think();
  }
  /** Not now. Every stone knows that. */
  no(): void { if (this.awake) void this.who.play('shake'); }
  /** チョキン. */
  async snip(): Promise<void> { if (!this.awake) return; const w = this.who; if (Math.hypot(w.pos.x - 5.35, w.pos.z - 2.0) < 2.2) { await w.play('snip'); } }
}

// ───────────────────────────────────────────────────────────── the fox

/** Where the wind has swept the leaves together. */
const PILE: readonly (readonly [number, number])[] = LEAF_PILES;
/** It has an opinion about each kind of weather. */
export class FoxLife {
  private season = 4;
  private busy = false;
  private wait = 0;
  private readonly petal: Mesh;
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const g = new Geo(12); g.sheet(6, 6, (u, w) => { const a = (u - 0.5) * 2, q = 0.055 * Math.sin(Math.PI * Math.min(1, w * 0.86 + 0.06)); return P(a * q, 0.022 * a * a + 0.02 * w, (w - 0.5) * 0.15); }, { double: true, kind: 'matte', color: '#f49bb0', word: 63, line: 'thin' }); this.petal = ctx.prop(g, { shadow: false }); this.petal.visible = false;
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** She walks in; it walks past her, up to a stone, and sits down on one of the words. */
  async opening(): Promise<void> {
    const f = this.play.g.fox, c = this.ctx, w = this.play.p.faces.plate.at, b = f.body, top = 0.98; this.busy = true;
    await f.sit([w[0] + 0.3, w[2] + 0.75], { pose: 'stand', look: null, speed: 3.6 }); const late = (): boolean => { if (c.gone) return true; if (!this.play.s.got && !this.play.s.awake) return false; this.busy = false; f.follow(); return true; }; if (late()) return;
    await b.turnTo([w[0], w[2]]); if (late()) return; const a = b.pos.clone(), to: V3 = [w[0] + 0.42, 0, w[2] - 0.20]; audio.sfx('foxhop');
    await c.tween(0.42, (k) => { b.pos.x = lerp(a.x, to[0], k); b.pos.z = lerp(a.z, to[2], k); b.air = top * k + Math.sin(k * Math.PI) * 0.35; }, ease.linear); this.up = top; b.air = top;
    for (let i = 0; i < 2; i++) { await b.turnTo(b.yaw + 3.1); if (c.gone) return; } void b.turnTo(0.2); f.settle('sit'); f.look(c.player);
    audio.sfx('creak', { gain: 0.5 }); await this.play.sag(); if (c.gone) return; void this.play.g.tell('acc.4'); this.busy = false;
  }
  private up = 0;
  /** Deep in a pile of leaves. */
  sunk = false;
  /** Down from the stone, when it gets interesting. */
  async down(): Promise<void> { const b = this.play.g.fox.body; if (!this.up) return; const y = this.up; this.up = 0; audio.sfx('foxhop'); const z = b.pos.z; await this.ctx.tween(0.35, (k) => { b.air = y * (1 - k * k); b.pos.z = z + 1.1 * k; }, ease.linear); b.air = 0; this.play.g.fox.follow(); }
  private update(dt: number): void {
    const f = this.play.g.fox, b = f.body; if (this.up) b.air = this.up;
    // on the ice it does not walk. It lies down on its belly and lets the ice do the work
    const ice = this.play.iceNav.on && b.pos.y < 0.2 && b.gait > 0.35 && inPond(b.pos.x, b.pos.z) && isle(b.pos.x, b.pos.z) > 1.15;
    if (this.sunk) b.air = -0.42; if (ice && b.act !== 'flat' && !b.act) void b.play('flat'); else if (!ice && b.act === 'flat') b.relax();
    this.wait -= dt; if (this.busy || this.up || !f.here || f.mode !== 'follow') return;
    const s = this.play.p.sea.here(b.pos.x, b.pos.y, b.pos.z); if (s === this.season) return; this.season = s;
    if (this.wait > 0 || s > 3) return; this.wait = 9; void this.opinion(s);
  }
  private async opinion(s: number): Promise<void> {
    const f = this.play.g.fox, c = this.ctx, b = f.body; this.busy = true; await c.wait(1.1);
    if (s === 0) { // a petal, on its nose of all places
      f.settle('sit'); let on = true; const off = c.onUpdate(() => { if (on) { b.noseAt(v); this.petal.position.set(v.x, v.y + 0.035, v.z + 0.02); this.petal.rotation.z = 0.2 * Math.sin(c.time * 3); } }), p = this.petal; p.visible = true;
      await c.tween(0.9, (k) => { p.scale.setScalar(0.3 + 0.7 * k); }); await c.wait(0.8); void c.wait(1.27).then(() => { on = false; off(); p.visible = false; b.noseAt(v); fx.petals([v.x, v.y, v.z], { n: 9, size: 1.1 }); }); await f.do('sneeze');
    }
    else if (s === 1) { f.settle('flat'); await c.wait(2.6); f.settle('stand'); }
    else if (s === 2) { // into the leaves, head first. An inky tail tip looks out
      const [x, z] = PILE.reduce((a, q) => (Math.hypot(q[0] - b.pos.x, q[1] - b.pos.z) < Math.hypot(a[0] - b.pos.x, a[1] - b.pos.z) ? q : a)), far = Math.hypot(x - b.pos.x, z - b.pos.z) > 7;
      if (far) { audio.sfx('leaves', { gain: 0.6 }); await b.play('leap'); await b.play('shake'); }
      else { await f.sit([x, z + 0.95], { pose: 'stand', look: null, speed: 3.6 }); await b.turnTo([x, z]); audio.sfx('foxhop'); const a = b.pos.clone(); await c.tween(0.4, (k) => { b.pos.x = lerp(a.x, x, k); b.pos.z = lerp(a.z, z - 0.05, k); b.air = Math.sin(k * Math.PI) * 0.55 - 0.42 * k * k; }, ease.linear); fx.leaves([x, land(x, z) + 0.5, z], { n: 12, size: 1.2 }); this.sunk = true; f.settle('flat'); await c.wait(3.4);
        this.sunk = false; fx.leaves([x, land(x, z) + 0.4, z + 0.2], { n: 14, size: 1.2 }); await c.tween(0.35, (k) => { b.pos.z = z - 0.05 + 1.0 * k; b.air = -0.42 * (1 - k) + Math.sin(k * Math.PI) * 0.4; }, ease.linear); b.air = 0; await b.play('shake'); f.follow(); }
    }
    else if (inPond(b.pos.x, b.pos.z) && isle(b.pos.x, b.pos.z) > 1) { f.settle('flat'); audio.sfx('foxhop'); await c.wait(1.6); f.settle('stand'); }
    else { await b.play('shiver'); await b.play('joy'); }
    this.busy = false;
  }
}

// ───────────────────────────────────────────────────────────── help

/** What is to be done while this is missing: one line for every single deed, as the strip says it (docs/GOALS.md). */
const AIM: Readonly<Record<Need, StrId>> = { plate: 'goal.4-1.a', hang: 'goal.4-1.b', mark: 'goal.4-1.c', spring: 'goal.4-1.d', thaw: 'goal.4-1.e', sow: 'goal.4-1.f', summer: 'goal.4-1.g', warm: 'goal.4-1.h', autumn: 'goal.4-1.i', ripen: 'goal.4-1.j', winter: 'goal.4-1.k', roll: 'goal.4-1.l', wake: 'goal.4-1.m', vines: 'goal.4-1.n', more: 'goal.4-1.p', go: 'goal.4-1.q' };
/** What the fox helps with: the first thing the model says is missing. */
export function help(play: Play): void {
  const { g, ctx } = play, use = (id: string) => { const i = ctx.items.get(id); if (i?.active) void ctx.app.use(i); };
  const S = (): V3 => [foot('S')[0], 1.6, foot('S')[2]], tree = (q: Quarter): V3 => { const f = foot(q); return [f[0], f[1] + 1.6, f[2]]; };
  /** Hangs a season there; if it hangs somewhere else, fetches it; if the way is not open, freezes the pond first. */
  const dress = (q: Quarter, w: Sign): Promise<void> => play.auto(q, w);
  const canon: Record<Quarter, Sign> = { S: '冬', E: '秋', W: '春', N: '夏' };
  const LIST: { id: string; on: readonly Need[]; at: (n: Need) => V3; thing: (n: Need) => string; walk?: (n: Need) => [V3, string, V3, string] | null; sign?: (n: Need) => string | null; show: (n: Need) => Promise<void> | void; about: Puzzle['about'] }[] = [
    { id: 'plate', on: ['plate'], at: () => play.p.faces.plate.at, thing: () => 'loose word', show: () => use('plate:gardener'), about: { verb: 'turn', needs: 'a word on a pin, a broom without anybody', kanji: '石 is a stone; ある and いる are not the same kind of being', funny: 'turned back, he stops in mid-sweep' } },
    { id: 'dress', on: ['hang'], at: S, thing: () => 'empty half of the board', show: () => dress('S', '冬'), about: { verb: 'hang', needs: '木 on one half, nothing on the other', kanji: 'two signs become one: 木 + 冬 = 柊', funny: 'hang 人 and somebody takes a nap' } },
    { id: 'ice', on: ['mark'], at: () => play.p.faces.tag.at, thing: () => 'cold thing on the tag', show: () => use('crystal'), about: { verb: 'join', needs: 'water that is almost ice, one crystal', kanji: '水 and one mark more is 氷', funny: 'spring comes first and it melts' } },
    { id: 'islet', on: ['spring'], at: () => play.p.blossom, thing: () => 'leaf over the little island', show: () => use('leaf:春'), about: { verb: 'walk', needs: 'ice', funny: 'in autumn the pond only looks solid' } },
    { id: 'sow', on: ['sow', 'thaw'], at: () => (play.hasSeed ? P(AT.bed[0], 0.5, AT.bed[2]) : play.p.faces.lid.at), thing: (n) => (!play.hasSeed ? (n === 'thaw' ? 'lid of the box' : 'box with a seed in it') : n === 'thaw' ? 'hard ground' : 'soft ground'), walk: (n) => (!play.hasSeed ? (n === 'thaw' ? [play.p.faces.lid.at, 'box', tree('E'), 'second tree'] : [play.p.faces.lid.at, 'box', P(AT.bed[0], 0.5, AT.bed[2]), 'round bed']) : n === 'thaw' ? [P(AT.bed[0], 0.5, AT.bed[2]), 'bed', tree('E'), 'second tree'] : null), sign: () => '春', show: (n) => (n === 'thaw' ? dress('E', '春') : play.sowNow()), about: { verb: 'sow', needs: 'the word on the lid, earth that is hard or soft', kanji: '春 on the lid is the date', funny: 'the seed says tok' } },
    { id: 'grow', on: ['summer', 'warm', 'autumn', 'ripen'], at: (n) => (n === 'summer' || n === 'autumn' ? play.leafAt(n === 'summer' ? '夏' : '秋') ?? P(AT.bed[0], 2.6, AT.bed[2]) : tree('E')), thing: (n) => (n === 'summer' ? 'third leaf' : n === 'autumn' ? 'fourth leaf' : 'second tree'), sign: (n) => (n === 'warm' ? '夏' : n === 'ripen' ? '秋' : null), show: (n) => (n === 'summer' ? use('leaf:夏') : n === 'autumn' ? use('leaf:秋') : dress('E', n === 'warm' ? '夏' : '秋')), about: { verb: 'change', needs: 'each season grows the next leaf', kanji: '夏 and 秋 say what happens next', funny: 'bindweed overtakes the tree' } },
    { id: 'breakfast', on: ['winter', 'roll', 'wake'], at: (n) => (n === 'wake' ? P(AT.bear[0], 1.2, AT.bear[2]) : n === 'roll' ? P(6.6, 1.2, 0.3) : P(0, 0, 3.5)), thing: (n) => (n === 'wake' ? 'shut eye' : n === 'roll' ? 'round orange thing' : 'pond'), walk: () => [P(6.0, 0.6, 1.8), 'slope', P(4.6, 0, 2.6), 'water'], sign: (n) => (n === 'winter' ? '冬' : n === 'wake' ? '春' : null), show: (n) => (n === 'wake' ? dress('W', '春') : n === 'roll' ? use('persimmon') : dress('S', '冬')), about: { verb: 'roll', needs: 'autumn fruit, winter ice, a hungry spring', kanji: 'three seasons at once', funny: 'plop' } },
    { id: 'vines', on: ['vines', 'more', 'go'], at: (n) => (n === 'vines' ? P(AT.vines[0], LEDGE + 1.4, AT.vines[2] + 0.4) : P(AT.screen[0], TOP + 1.5, AT.screen[2])), thing: (n) => (n === 'vines' ? 'dry plant on the rock' : n === 'go' ? 'folding screen' : 'white panel'), walk: () => [P(AT.poles[0], 1.2, AT.poles[2]), 'poles', tree('N'), 'last tree'], sign: (n) => (n === 'vines' ? '夏' : null), show: async (n) => { if (n === 'vines') return dress('N', '夏'); if (n === 'go') return play.climbNow(); for (const q of ['S', 'E', 'W', 'N'] as const) if (play.s.t[q] !== canon[q]) return dress(q, canon[q]); }, about: { verb: 'climb', needs: 'what summer did to the poles; four panels', kanji: 'the fourth of a set', funny: 'halfway up, and down in a heap of leaves' } },
  ];
  g.names({ 'goal.4-1.n': P(AT.bear[0], 1.2, AT.bear[2]), 'goal.4-1.o': P(AT.screen[0], TOP + 1.5, AT.screen[2]) }); // (his cave, and the white screen high above her: the fox looks at the dry plant on the rock)
  for (const l of LIST) {
    const now = (): Need | null => { if (play.over) return null; const n = need(play.s); return l.on.includes(n) ? n : null; };
    g.hint({ id: l.id, open: () => now() !== null, look: () => { const n = now(); return n ? { at: l.at(n), thing: l.thing(n) } : null; }, ...(l.walk ? { think: () => { const n = now(); if (!n || n === 'go' || (n === 'more')) return null; const w = l.walk!(n); if (!w) return null; const [a, aName, b, bName] = w; return { a, aName, b, bName }; } } : {}), sign: () => { const n = now(); return n ? (l.sign?.(n) ?? null) : null; }, show: async () => { const n = now(); if (n) await l.show(n); }, goal: () => { const n = need(play.s); return n === 'vines' && play.place() === 'N' ? 'goal.4-1.o' : AIM[n]; }, about: l.about });
  }
  void YEAR;
}
