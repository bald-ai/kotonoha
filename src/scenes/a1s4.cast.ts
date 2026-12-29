/**
 * I-4, what the three of them do all day, and how they answer. Every loop can be interrupted by what she does.
 *
 *   The mother   looks down, says the child's word (it is gone: an empty square), blows a curl out of her face. She knows how to be strong.
 *   The father   pulls at his own leg, says 力, waves up at her with both arms. He has decided not to need help.
 *   The child    hugs things: the bucket, the scarecrow, the fox. 好. 好. 好.
 */
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { Crow } from '../chars';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { CH_ALWAYS, circle, len2, lerp, type V3 } from '../kit/geo';
import type { Mesh } from 'three';
import { AT, CROSS, HER, HOME, OUT, POND, Y, rim } from './a1s4.plan';
import { is } from './a1s4.facts';
import { Water } from './a1s4.water';
import { onThrees } from './a1s4.life';
import type { Play } from './a1s4.play';

type Who = 'mother' | 'father' | 'child';

export class Cast {
  /** Whose turn it is with each of them: a loop goes on only while its number is still the last one. */
  private readonly turn: Record<Who, number> = { mother: 0, father: 0, child: 0 };
  /** Somebody is busy answering. */
  private readonly busy: Record<Who, boolean> = { mother: false, father: false, child: false };
  private still = false; private lifts = 0; private pulls = 0; private asked = false; private hugsOf = 0;
  private bucket2!: Mesh; crow!: Crow;
  constructor(readonly p: Play) {}
  private get ctx() { return this.p.ctx; }
  private get v() { return this.p.v; }
  private get g() { return this.p.g; }
  private get her(): Courier { return this.ctx.player as Courier; }

  build(): void {
    const { ctx } = this, c = ctx.geo(81); // what comes flying out of the bath house
    c.group(() => { c.lathe([[0, 0], [0.13, 0], [0.16, 0.2], [0.14, 0.2], [0.115, 0.03], [0, 0.03]], { sides: 11, crease: 30, color: '#d9b06a', kind: 'wood', word: this.v.w.field }); c.tube(circle(0.152, 12).map(([x, z]): V3 => [x, 0.13, z]), 0.012, { closed: true, sides: 4, color: '#7c5236', kind: 'wood', word: this.v.w.field, line: 'thin' }); });
    this.bucket2 = ctx.prop(c, { shadow: false }); this.bucket2.visible = false;
    this.crow = ctx.actor(new Crow({ word: CH_ALWAYS }), [AT.scarecrow[0] - 1.7, 0, AT.scarecrow[2] + 1.2], 0.9); this.crow.nav = null; this.crow.scale = 1.15; onThrees(ctx, this.crow, () => this.crowBusy);
  }
  start(): void { void this.motherDay(); void this.fatherDay(); void this.childDay(); void this.crowDay(); this.offered(); }
  /** While something great happens nobody does what they usually do. */
  quiet(on: boolean): void { this.still = on; for (const k of ['mother', 'father', 'child'] as Who[]) { this.turn[k]++; this.busy[k] = false; } this.offering = false; if (!on) this.offered(); }
  private take(k: Who): () => boolean { const n = ++this.turn[k]; this.busy[k] = true; return () => n === this.turn[k]; }
  private done(k: Who, mine: () => boolean): void { if (mine()) this.busy[k] = false; }
  private free(k: Who): boolean { return !this.busy[k] && !this.still && !this.p.show; }
  private far(x: number, z: number): number { return len2(this.her.pos.x - x, this.her.pos.z - z); }

  // ─────────────────────────────────────────── what they say: one square in the ground
  private voices: Partial<Record<Who, ReturnType<Play['g']['speaker']>>> = {};
  private voice(k: Who): ReturnType<Play['g']['speaker']> {
    const at = (deg: number, out: number): V3 => { const q = rim(deg, POND.r + out); return [q[0], Y.ledge + 0.02, q[1]]; };
    return (this.voices[k] ??= this.g.speaker({
      id: k, name: k === 'mother' ? 'the one at the wall' : k === 'father' ? 'the one in the field' : 'the small one', folk: 'stone',
      at: k === 'mother' ? { pos: this.v.mother.pos, lift: 1.7 } : k === 'father' ? { pos: this.v.father.pos, lift: 1.1 } : { pos: this.v.child.pos, lift: 1.1 },
      stamps: k === 'mother' ? [at(139, 0.80), at(132.5, 0.80)] : k === 'father' ? [[CROSS[0] - 1.25, Y.mud + 0.03, CROSS[1] + 1.25], [CROSS[0] - 2.2, Y.mud + 0.03, CROSS[1] + 1.45], [CROSS[0] + 0.95, Y.mud + 0.03, CROSS[1] + 2.0]] : [[AT.child[0] + 0.15, 0.03, AT.child[2] + 1.15], [AT.child[0] + 1.0, 0.03, AT.child[2] + 0.95]],
      stampSize: k === 'mother' ? 0.42 : 0.56, keeps: k === 'father' ? [] : k === 'mother' ? ['力'] : ['好'],
    }));
  }

  // ─────────────────────────────────────────── the mother
  private async motherDay(): Promise<void> {
    const { ctx, v } = this, m = v.mother; let n = 0;
    while (!is.family) {
      await ctx.wait(n ? 3.4 : 5); if (!this.free('mother')) continue;
      n++; const mine = this.turn.mother, on = () => mine === this.turn.mother && this.free('mother'), close = this.far(AT.mother[0], AT.mother[2]) < 5.5;
      m.lookAt(close && n % 3 ? this.her : null);
      if (n % 3 === 0) { m.side = -1; m.settle('down'); await ctx.wait(1.5); if (!on()) { m.settle('dam'); continue; } if (n % 6 === 3) void this.voice('mother').say('子'); await ctx.wait(1.6); m.settle('dam'); }
      else if (n % 3 === 1) { // the pond pushes. She pushes back
        await ctx.tween(0.5, (k) => { m.strain = 0.4 + 0.5 * k; }); v.plug.shake(); audio.sfx('creak', { gain: this.far(AT.mother[0], AT.mother[2]) < 9 ? 0.3 : 0.1, pitch: -6 }); await ctx.wait(0.8); await ctx.tween(0.6, (k) => { m.strain = 0.9 - 0.5 * k; }); if (on() && close) audio.sfx('breathe', { gain: 0.35, pitch: -5 });
      }
    }
  }
  /** First she lifts her chin: there is something between her teeth. Then she shows how one is strong. */
  async meetMother(arm = false): Promise<void> { // (arm: she has touched the warm stone and wants to know)
    const { ctx, g, v } = this, m = v.mother; if (this.busy.mother) return;
    const mine = this.take('mother'); m.lookAt(this.her); this.p.closer('mum', [this.her.pos.x, this.her.pos.z], this.p.owed() ? 2 : 6);
    const first = !is.lifted && !g.has('力') && (arm || g.has('子') || this.asked); if (first) this.p.fact('lifted'); // (kept at once: whoever closes the game while she lifts the wall finds the leaf lying there)
    try {
      if (!arm && !g.has('子') && !this.asked) { this.asked = true; audio.sfx('say', { who: 'stone', pitch: -3 }); await m.play('teeth'); return; }
      m.lookAt([AT.plough[0], 0.5, AT.plough[2]]); await ctx.wait(0.7); if (!mine()) return; m.lookAt(this.her); await ctx.wait(0.45); if (!mine()) return;
      const up = m.play('力'); audio.sfx('creak', { gain: 0.7, pitch: -8 }); await ctx.wait(0.95); audio.sfx('drum', { gain: 0.6 }); audio.sfx('gravel', { gain: 0.8 }); ctx.cam.shake(0.3, 0.6); v.plug.shake();
      const a = rim(HER.deg + 7, POND.r + 0.2), b = rim(HER.deg - 14, POND.r + 0.2); fx.dust([a[0], Y.ledge + 0.1, a[1]], 'ground', { n: 6 }); fx.dust([b[0], Y.ledge + 0.1, b[1]], 'ground', { n: 6 });
      void this.voice('mother').say('力'); if (first) await this.p.falls(); else if (this.lifts++ % 2) void v.child.play('好'); await up; await m.play('nod');
    } finally { if (first && !this.p.fallen) void this.p.falls(); /* (somebody came between: the leaf falls all the same) */ m.settle('dam'); this.done('mother', mine); }
  }
  /** He looks up, and there she is with her arms along the wall. */
  herArms(on: boolean): void { const m = this.v.mother; if (on) { this.take('mother'); m.settle('dam'); m.lookAt(null); this.v.father.lookAt(m); if (!is.ploughed && !this.still) void this.v.father.play('wavesUp'); } else { this.busy.mother = false; this.v.father.lookAt(null); } }

  // ─────────────────────────────────────────── the father
  /** His hand is out, and there is a leaf in it. */
  offering = false;
  /** He holds it out until somebody takes it. Whoever clicks him again and again while his hand is still closed gets it all the same: his second click used to take the turn away, and the hand never opened (Karel: "six clicks. He holds nothing"). */
  private handing: (() => boolean) | null = null;
  offered(): void {
    const { g, v, ctx } = this, f = v.father; if (!is.fist || g.has('女') || is.family) { this.offering = false; if (!is.family && f.base === 'holdOut') f.settle(is.ploughed ? 'stand' : 'stuck'); return; }
    if (this.handing?.()) return; const mine = this.take('father'); this.handing = mine; f.lookAt(this.her);
    void (async () => {
      try {
        while (mine() && !g.has('女')) {
          if (is.ploughed) { f.settle('holdOut'); await ctx.wait(0.35); this.offering = true; await ctx.until(() => !mine() || g.has('女')); f.settle('stand'); } else { const first = !this.offering, p = f.play('fist', { speed: first ? 0.8 : 0.42 }); /* (his hand is open at 1.1 s of it) */ if (first) { await ctx.wait(1.4); if (!mine()) break; audio.sfx('page', { gain: 0.4 }); this.offering = true; this.p.goals(); } await ctx.wait(first ? 2.9 : 4.2); if (g.has('女')) break; void p; }
        }
      } finally { if (this.handing === mine) { this.offering = false; this.handing = null; } this.done('father', mine); }
    })();
  }
  gave(k: 'father' | 'mother'): void {
    if (k === 'father') { this.offering = false; this.busy.father = false; this.p.apart(); /* the picture of the three comes with the leaf, not after it */ const f = this.v.father; void f.play('nod'); f.lookAt(this.v.mother); this.ctx.after(1.0, () => { if (!is.family && !this.still && !this.p.show) void f.play('wavesUp'); }); }
    else { void this.v.mother.play('nod'); audio.sfx('breathe', { gain: 0.4, pitch: -4 }); this.p.apart(); /* (it is the child's: the wide picture at once) */ }
    this.p.goals();
  }
  private async fatherDay(): Promise<void> {
    const { ctx, v } = this, f = v.father; let n = 0;
    while (!is.family) {
      await ctx.wait(n ? 3.0 : 3.6); if (!this.free('father') || this.offering) continue;
      n++; const mine = this.turn.father, on = () => mine === this.turn.father && this.free('father'), d = this.far(CROSS[0], CROSS[1]); f.lookAt(d < 5 ? this.her : v.mother);
      if (is.ploughed) { if (n % 2) await f.play('田'); else { f.lookAt([v.boot.position.x, 0, v.boot.position.z]); await f.play('boot'); } continue; }
      if (n % 3 === 1) { f.settle('heave'); for (let i = 0; i < 2 && on(); i++) { audio.sfx('creak', { gain: d < 9 ? 0.25 : 0.08, pitch: 2 }); await ctx.wait(2.2); } f.settle('stuck'); if (on() && this.pulls++ % 2 === 0) void this.voice('father').say('力'); }
      else if (n % 3 === 2) { f.lookAt(v.mother); await f.play('wavesUp'); }
      else if (d < 7) { void this.voice('father').say('田'); await f.play('田'); }
    }
  }
  async meetFather(): Promise<void> {
    const { v, g, ctx } = this, f = v.father;
    if (!is.family) this.p.closer('dad', [this.her.pos.x, this.her.pos.z], 9);
    if (is.family) { f.lookAt(this.her); if (this.talks.father++ % 2) { audio.sfx('say', { who: 'stone', pitch: -6 }); v.plug.shake(); await f.play('wavesUp'); } else { audio.sfx('breathe', { gain: 0.5, pitch: -9 }); await f.play('breathIn'); } f.lookAt(null); return; }
    if (!g.has('女')) { if (!is.fist) { this.p.fact('fist'); this.p.goals(); audio.sfx('say', { who: 'stone', pitch: -6 }); } this.offered(); return; }
    if (this.offering) return; const mine = this.take('father'); f.lookAt(this.her);
    // she pulls at his arms. He gets longer. He gets short again
    try {
      if (is.ploughed) { await f.play('boot'); return; }
      audio.sfx('creak', { gain: 0.5, pitch: 6 }); void this.her.play('reach'); await ctx.tween(0.8, (k) => { f.deep = 0.98 - 0.28 * k; }); if (!mine()) return; audio.sfx('boing', { gain: 0.6, pitch: -4 }); await ctx.tween(0.5, (k) => { f.deep = 0.70 + 0.28 * ease.back(k); }, ease.linear); void this.her.play('stumble'); if (mine() && g.has('女')) { void this.voice('father').say('力'); f.settle('heave'); await ctx.wait(2.2); }
    } finally { f.deep = 0.98; if (!is.ploughed) f.settle('stuck'); this.done('father', mine); }
  }
  /** The new word is in her hand: he looks up at the kite, too. */
  up(): void { if (!this.still && !is.family) { this.v.father.lookAt({ pos: this.v.kite.pos }); void this.v.child.play('surprise'); } }

  // ─────────────────────────────────────────── the child
  /** She has a leaf in her bag that one of the family is waiting for: the child comes home at once and stays there, because its golden place hangs on it (a judge dragged the leaf after a place that ran out of the picture). */
  private async stays(): Promise<void> {
    const { v } = this, c = v.child; if (this.coming || this.still || this.p.show || is.family || len2(c.pos.x - AT.child[0], c.pos.z - AT.child[2]) < 0.15) return;
    this.coming = true; const mine = this.take('child'); v.hugging = 0; c.lookAt(null);
    try { await c.walkTo([...AT.child], { free: true, speed: 5.2 }); if (mine()) { c.settle('hug'); c.grip = 0.15; v.hugging = 1; } } finally { this.coming = false; this.done('child', mine); }
  }
  private coming = false;
  private async childDay(): Promise<void> {
    const { ctx, v, g } = this, c = v.child; let n = 0; c.settle('hug'); ctx.every(0.2, () => { if (this.p.owed()) void this.stays(); });
    while (!is.family) {
      await ctx.wait(n ? 2.6 : 1.8); if (!this.free('child')) continue;
      if (this.p.owed()) { c.lookAt(this.her); if (n++ % 2 === 0) { audio.sfx('heart', { gain: 0.16 }); await c.play('nod'); } continue; }
      const mine = this.turn.child, on = () => mine === this.turn.child && this.free('child') && this.her.pos.y < 2, near = this.far(c.pos.x, c.pos.z);
      n++;
      if (n % 4 === 1 && near < 14) { audio.sfx('heart', { gain: 0.2 }); void this.voice('child').say('好'); g.saw('好', 'bucket'); await c.play('好'); continue; }
      if (n % 4 === 2 && this.her.pos.y < 2) { v.hugging = 0; c.lookAt({ pos: v.kite.pos }); c.settle('reachUp'); await ctx.wait(1.9); c.lookAt(null); await this.bucketHug(on); continue; }
      if (n % 4 === 3 && on() && !g.looking) await this.visits(n % 8 === 3 ? 'scarecrow' : 'fox', on);
    }
  }
  private async bucketHug(on: () => boolean): Promise<void> { const c = this.v.child; if (!on()) return; c.settle('hug'); c.grip = 0.15; this.v.hugging = 1; await this.ctx.wait(0.3); }
  /** Off it goes with its kite, hugs somebody who did not ask for it, and comes back. */
  private async visits(whom: 'scarecrow' | 'fox', on: () => boolean): Promise<void> {
    const { v, g, ctx } = this, c = v.child, f = g.fox, S = AT.scarecrow; if (whom === 'fox' && (!f.here || len2(f.at.x - c.pos.x, f.at.z - c.pos.z) > 6 || f.at.y > 1)) whom = 'scarecrow';
    const to: V3 = whom === 'scarecrow' ? [S[0] + 0.46, 0, S[2] + 0.12] : [f.at.x + 0.42, f.at.y, f.at.z + 0.02], from = c.yaw, home = v.kite.home.clone(); if (!on()) return; v.hugging = 0; c.lookAt(null); c.settle('stand'); const mine = this.take('child');
    try {
      v.kite.home.x += (to[0] - AT.child[0]) * 0.6; v.kite.home.z += (to[2] - AT.child[2]) * 0.4;
      if (!(await c.walkTo(to, { free: true, speed: whom === 'fox' ? 2.6 : 2.1 })) || !mine()) return;
      if (whom === 'fox' && len2(f.at.x - c.pos.x, f.at.z - c.pos.z) < 1.1) { await c.turnTo(-1.15); c.grip = 0.12; c.settle('hug'); audio.sfx('heart', { gain: 0.35 }); g.saw('好', 'fox'); void c.play('好'); f.settle('innocent'); await ctx.wait(1.4); if (this.hugsOf++ % 2) audio.sfx('sneeze', { gain: 0.4 }); void f.shy(c); await ctx.wait(0.5); if (mine()) f.follow(); }
      else if (whom === 'scarecrow') { await c.turnTo(-1.2); c.grip = 0.2; c.settle('hug'); audio.sfx('heart', { gain: 0.25 }); g.saw('好', 'scarecrow'); await c.play('好'); }
      c.settle('stand');
    } finally {
      v.kite.home.copy(home); if (mine()) { await c.walkTo([...AT.child], { free: true, speed: 2.3 }); if (mine()) { void c.turnTo(from); c.settle('hug'); c.grip = 0.15; v.hugging = 1; } } this.done('child', mine);
    }
  }
  async meetChild(here = false): Promise<void> { // (here: the picture is with her already)
    const { v, ctx } = this, c = v.child; if (this.busy.child) return; const mine = this.take('child'); if (!here) this.p.closer('child', [this.her.pos.x, this.her.pos.z], 6);
    try { // it lets go of the bucket and hugs a boot
      v.hugging = 0; c.lookAt(this.her); c.settle('stand'); const h = this.her.pos; await c.walkTo([h.x + 0.40, h.y, h.z - 0.06], { free: true, speed: 2 }); if (!mine()) return;
      c.yaw = -1.15; c.grip = 0.10; c.settle('hug'); audio.sfx('heart', { gain: 0.35 }); void this.voice('child').say('好'); this.g.saw('好', 'boot'); void this.her.play('surprise'); await c.play('好'); await ctx.wait(0.3);
    } finally { if (mine()) { c.settle('stand'); c.lookAt(null); await c.walkTo([...AT.child], { free: true, speed: 2.4 }); void c.turnTo(HOME); c.settle('hug'); c.grip = 0.15; v.hugging = 1; } this.done('child', mine); }
  }
  /** She looks at it from up there, and it opens its arms: far, far down. */
  childArms(on: boolean): void {
    const { v } = this, c = v.child;
    if (on) { this.take('child'); c.stop(); v.hugging = 0; c.pos.set(...AT.child); c.yaw = Math.atan2(AT.mother[0] - AT.child[0], AT.mother[2] - AT.child[2]); c.lookAt(null); c.settle('armsOut'); audio.sfx('say', { who: 'child', gain: 0.3 }); }
    else { this.turn.child++; this.busy.child = false; c.settle('hug'); c.grip = 0.15; void c.turnTo(HOME); v.hugging = 1; }
  }
  /** Somebody has made its word before its time. */
  fond(): void { const c = this.v.child; if (this.still || is.family) return; audio.sfx('heart', { gain: 0.5 }); c.lookAt(this.her); void this.voice('child').say('好'); void c.play('joy'); }

  // ─────────────────────────────────────────── all of them
  /** One stamp of hers, and everybody is in the air for a moment. */
  startled(): void { const { v } = this; void v.mother.play('力', { speed: 1.5 }); if (!is.ploughed) void v.father.play('surprise'); audio.sfx('gravel', { gain: 0.6 }); this.crow.hop(0.4); void this.crow.play('startle'); }
  /** Not right: the wall gives by a finger. */
  sag(): void { const m = this.v.mother; void this.ctx.tween(1.6, (k) => { m.strain = 0.4 + 0.6 * Math.sin(k * Math.PI); }); }
  /** Somebody small thinks this is funny. */
  async laugh(_at: V3): Promise<void> { audio.sfx('laugh', { gain: 0.3, pitch: 6 }); void this.v.child.play('joy'); if (!is.ploughed) void this.v.father.play('wavesUp'); }
  /** Arms that are too short, until she has an idea. */
  stretch(): void { const { child, mother } = this.v; void (async () => { while (is.water && !is.dear) { await this.ctx.wait(3.2); if (this.p.show || this.still) { this.still = false; continue; } child.hop(0.10); audio.sfx('say', { who: 'child', gain: 0.25, pitch: 4 }); await this.ctx.wait(0.7); this.v.rock = Math.max(this.v.rock, 0.5); fx.ring([mother.pos.x, Y.water, mother.pos.z], { size: 1.0, n: 2, quiet: true }); audio.sfx('plip', { gain: 0.3 }); } })(); }
  /** What is left to do for a family that has everything. */
  after(): void {
    const { v, ctx } = this, { mother, child, father } = v; this.still = false; mother.settle('tub'); child.settle('hug'); v.kite.home.set(...OUT.kite);
    if (len2(child.pos.x - AT.there[0], child.pos.z - AT.there[2]) > 1.2) void (async () => { const mine = this.take('child'); await ctx.wait(1.2); child.settle('stand'); child.lookAt(null); await child.walkTo([AT.there[0] + 0.66, Y.ridge, AT.there[2] + 0.50], { free: true, speed: 3 }); if (mine()) v.embrace(); this.done('child', mine); })(); // back to its mother, without letting go of the string
    this.g.fox.show(); void this.g.fox.sit([...OUT.fox], { speed: 3.6 }); // the kite shows the way out from everywhere, and the fox is there first
    void (async () => { let n = 0; for (;;) { await ctx.wait(4.4); if (this.p.show || this.busy.child || this.busy.mother) continue; n++; if (n % 2) { child.settle('hug'); child.grip = 0.4; await child.play('好'); } else { mother.lookAt(n % 4 ? child : father); await father.play('nod'); } } })();
  }

  /** The last click counts: whoever is asked while the other one is still busy comes next. */
  private asks = 0;
  private talks: Record<Who, number> = { mother: 0, father: 0, child: 0 };
  /** Afterwards. They have time now. */
  async callOn(k: 'mother' | 'child'): Promise<void> {
    const { v, ctx } = this, { mother: m, child: c } = v, her = this.her, turn = ++this.asks; await ctx.until(() => turn !== this.asks || !(this.busy.mother || this.busy.child)); if (turn !== this.asks) return; const n = this.talks[k]++ % 3, mine = this.take(k); this.p.closer('glide', [her.pos.x, her.pos.z], 8); const there = [AT.there[0] + 0.66, Y.ridge, AT.there[2] + 0.50] as V3, at = (y: number): V3 => [c.pos.x, c.pos.y + y, c.pos.z], aside = async (): Promise<void> => { c.settle('stand'); await c.walkTo([0.35, Y.ridge, -4.72], { free: true, speed: 2.6 }); c.yaw = 0; }; // out of the shadow of its mother
    try {
      if (k === 'mother') {
        m.lookAt(her); audio.sfx('say', { who: 'stone', pitch: -3 });
        if (n === 0) { await ctx.wait(0.5); m.settle('dam'); m.strain = 0; await ctx.wait(0.8); m.settle('hug'); audio.sfx('heart', { gain: 0.35 }); void her.play('hug'); await ctx.wait(1.6); m.settle('tub'); void c.play('好'); await ctx.wait(1.0); } // one for the girl with the letter as well
        else if (n === 1) { await ctx.wait(0.4); m.lookAt(c); void m.play('nod'); await ctx.wait(0.45); audio.sfx('splash', { gain: 0.4, pitch: 5 }); fx.water(at(0.95), { size: 0.55, n: 14, floor: Y.water }); c.hop(0.25); void c.play('surprise'); await ctx.wait(1.3); c.settle('hug'); await c.play('好'); } // behind the ears, too
        else { v.rock = 1.7; audio.sfx('tub', { gain: 0.6 }); fx.ring([m.pos.x, Y.water, m.pos.z], { size: 1.5, n: 3, quiet: true }); c.hop(0.3); void her.play('delight'); await ctx.wait(0.7); audio.sfx('laugh', { gain: 0.4 }); audio.sfx('creak', { gain: 0.3, pitch: -4, delay: 0.5 }); void v.father.play('nod'); await ctx.wait(1.1); }
      } else {
        c.lookAt(her); audio.sfx('say', { who: 'child', pitch: 3 });
        if (n === 0) { c.settle('stand'); const h = her.pos; await c.walkTo([h.x - 0.40, h.y, h.z - 0.06], { free: true, speed: 2.6 }); c.yaw = 1.15; c.grip = 0.10; c.settle('hug'); audio.sfx('heart', { gain: 0.35 }); void her.play('hug'); await c.play('好'); await ctx.wait(0.4); }
        else if (n === 1) { await aside(); c.settle('armsOut'); await ctx.wait(0.7); c.hop(0.3); audio.sfx('boing', { gain: 0.25, pitch: 8 }); await ctx.wait(0.9); } // this much
        else { await aside(); c.lookAt({ pos: v.kite.pos }); c.settle('reachUp'); v.kite.nod(); audio.sfx('flutter', { gain: 0.5 }); her.lookAt({ pos: v.kite.pos }); await ctx.wait(1.7); her.lookAt(null); } // look, over there
      }
    } finally { m.lookAt(null); if (mine()) { m.settle('tub'); if (len2(c.pos.x - there[0], c.pos.z - there[2]) > 0.3) { c.settle('stand'); c.lookAt(null); await c.walkTo(there, { free: true, speed: 3 }); } if (mine()) v.embrace(); } this.done(k, mine); }
  }
  /** The right word lies on somebody, and he knows it. */
  itsMe(k: Who): void {
    const { v } = this, a = v[k]; if (this.still || is.family) return; const h = k === 'mother' ? 1.7 : k === 'child' ? 0.9 : 1.1;
    audio.sfx('heart', { gain: 0.45 }); audio.sfx('say', { who: k === 'child' ? 'child' : 'stone', pitch: k === 'mother' ? 3 : k === 'father' ? -2 : 6, delay: 0.15 }); fx.sparkle([a.pos.x, a.pos.y + h, a.pos.z], { size: 0.6, n: 8 });
    if (k === 'mother') void v.mother.play('nod'); else if (k === 'child') { v.child.hop(0.3); void v.child.play('joy'); } else void v.father.play('wavesUp');
  }

  /**
   * Try it on. A word hangs on one of them, and he does his best to be it: the mother is a small child for a second, and nobody holds the wall; the father says it in a very high voice; the
   * child walks about like a man of stone. Whoever got the right one is simply glad. Then all is as it was.
   */
  async tryOn(k: Who, sign: string): Promise<void> {
    const { ctx, v, g } = this; if (this.still || this.p.show || is.family) return; const a = v[k], in4 = !!g.looking;
    if (sign === { mother: '女', father: '男', child: '子' }[k]) { if (!in4) this.itsMe(k); return; } // (in a view he has shown it already)
    if (this.offering && k === 'father') return; const mine = this.take(k), c = v.child, voice = (pitch: number, who: 'stone' | 'child' = 'stone'): void => { audio.sfx('say', { who, pitch }); };
    const size = async (to: number, d = 0.36): Promise<void> => { const from = a.scale; audio.sfx(to < from ? 'melt' : 'grow', { gain: 0.5, pitch: to < from ? 5 : -3 }); await ctx.tween(d, (t) => { if (mine()) a.scale = from + (to - from) * ease.back(t); }, ease.linear); };
    if (k === 'child') { v.hugging = 0; c.settle('stand'); } a.lookAt(this.her);
    try {
      if (sign === '大') { await size(k === 'child' ? 2.1 : 1.5, 0.5); if (!mine()) return; audio.sfx('giantstep', { gain: 0.6 }); ctx.cam.shake(0.2, 0.25); if (k === 'child') { c.settle('armsOut'); v.kite.dodge(); } else if (k === 'mother') v.plug.shake(); else void v.father.play('wavesUp'); await ctx.wait(1.2); if (mine()) await size(1); return; }
      if (k === 'mother') {
        if (sign === '子') { // … and who holds the wall?
          v.mother.settle('armsTo'); voice(9, 'child'); await size(0.62); a.hop(0.22); await ctx.wait(0.6); if (!mine()) return;
          const h = Water.HOLE; v.plug.shake(); audio.sfx('gravel', { gain: 0.5 }); fx.water([h[0] - 0.12, h[1], h[2] + 0.12], { size: 0.3, n: 9, floor: Y.ledge }); void v.child.play('surprise'); await ctx.wait(0.4); if (!mine()) return; v.mother.settle('dam'); await size(1, 0.22); audio.sfx('creak', { gain: 0.6, pitch: -5 }); ctx.cam.shake(0.25, 0.2); await ctx.wait(0.3);
        } else { voice(-12); await size(1.16); if (mine()) await v.mother.play('力'); }
      } else if (k === 'father') {
        if (sign === '子') { voice(10, 'child'); await size(0.6); void v.father.play('wavesUp'); await ctx.wait(1.4); } else { if (is.ploughed) v.father.settle('dam'); else void v.father.play('wavesUp'); voice(9); await ctx.wait(0.5); voice(11); fx.sparkle([a.pos.x, a.pos.y + 1.2, a.pos.z], { size: 0.5, n: 5 }); await ctx.wait(1.1); if (mine() && is.ploughed) v.father.settle('stand'); }
      } else if (sign === '男') { // very heavy steps
        await size(1.55); for (let i = 0; i < 2 && mine(); i++) { c.settle(i ? 'stand' : 'armsOut'); a.hop(0.18); await ctx.wait(0.36); audio.sfx('giantstep', { gain: 0.45, pitch: 2 }); fx.dust([a.pos.x, 0.05, a.pos.z + 0.1], 'ground', { n: 6, size: 0.22 }); ctx.cam.shake(0.14, 0.15); if (!i) voice(-9); await ctx.wait(0.24); }
      } else { c.settle('armsOut'); voice(5); await size(1.25); await ctx.wait(0.7); if (mine()) { a.hop(0.5); v.kite.dodge(); audio.sfx('flutter', { gain: 0.5 }); } await ctx.wait(0.6); } // arms along a wall that is not there: the kite takes it for wings
      if (mine() && a.scale !== 1) await size(1, 0.25); if (mine()) { void a.play('shake'); await ctx.wait(0.7); }
    } finally {
      a.scale = 1; a.lookAt(null);
      if (mine()) {
        if (k === 'mother') v.mother.settle('dam'); else if (k === 'father') v.father.settle(is.ploughed ? 'stand' : 'stuck');
        else if (g.looking) c.settle('armsOut'); else { c.settle('stand'); if (this.far2(c)) await c.walkTo([...AT.child], { free: true, speed: 2.4 }); if (mine()) { void c.turnTo(HOME); c.settle('hug'); c.grip = 0.15; v.hugging = 1; } }
        this.done(k, mine); if (k === 'father') this.offered();
      }
    }
  }
  private far2(c: { pos: { x: number; z: number } }): boolean { return len2(c.pos.x - AT.child[0], c.pos.z - AT.child[2]) > 0.2; }

  // ─────────────────────────────────────────── bath house, crow
  /** A wooden bucket, thrown by nobody one can see. */
  async flung(from: V3, n: 0 | 1): Promise<void> {
    const { ctx } = this, b = this.bucket2, p = this.her.pos; ctx.after(0.42, () => { this.g.keep('bath', 'bath', { at: from, r: 2.2 }); }); const x1 = lerp(from[0], p.x, 0.55) + (n ? 0.5 : -0.5), z1 = from[2] + 2.2; b.visible = true; audio.sfx('whoosh', { gain: 0.5 }); fx.smoke([from[0], from[1] + 0.5, from[2]], { n: 4, size: 0.5, color: '#efeadd' });
    await ctx.tween(0.62, (k) => { b.position.set(lerp(from[0], x1, k), 0.1 + from[1] * (1 - k) + 3.0 * k * (1 - k), lerp(from[2], z1, k)); b.rotation.set(k * 8, 0.4, k * 5); }, ease.linear); audio.sfx('clank', { gain: 0.3, pitch: -7 }); audio.sfx('thud', { gain: 0.5 }); void this.her.play('surprise');
    await ctx.tween(0.45, (k) => { b.position.set(x1 + 0.4 * k, 0.1 + 0.5 * k * (1 - k) * 2, z1 + 0.35 * k); b.rotation.x = 8 + k * 3; b.rotation.z = 5 + k * 1.28; }, ease.linear); await ctx.wait(2.2); await ctx.tween(0.3, (k) => { b.scale.setScalar(1 - k + 0.001); }); b.visible = false; b.scale.setScalar(1);
  }
  private crowHome(): V3 { return [AT.scarecrow[0] - 1.7, 0, AT.scarecrow[2] + 1.2]; }
  private crowBusy = false;
  private async crowDay(): Promise<void> {
    const { ctx, crow } = this; for (let n = 0; ; n++) { await ctx.wait(2.7 + (n % 3)); if (this.crowBusy) continue; await crow.play(n % 5 === 4 ? 'call' : n % 2 ? 'peck' : 'look'); if (n % 5 === 4 && this.far(crow.pos.x, crow.pos.z) < 12) audio.sfx('crow', { gain: 0.25 }); }
  }
  /** 大, and beside its head something small and black: 犬. It barks once. It is sorry at once. */
  async dog(): Promise<void> {
    const { ctx, g, crow } = this, S = AT.scarecrow, on = () => g.looking?.def.id === 'secret', first = !g.is('dog'), perch: V3 = [S[0] + 0.66, 1.68, S[2] + 0.05]; if (this.crowBusy) return; this.crowBusy = true;
    try {
      g.saw('大', 'scarecrow'); await ctx.wait(0.8); if (!on()) return; const a = crow.pos.clone(); void crow.play('flap'); audio.sfx('wings', { gain: 0.5 }); crow.yaw = 0.7; this.p.life.scare(1);
      await ctx.tween(0.9, (k) => { crow.pos.set(lerp(a.x, perch[0], k), lerp(a.y, perch[1], k) + 0.5 * Math.sin(k * Math.PI), lerp(a.z, perch[2], k)); }, ease.soft); void crow.play('look'); await ctx.wait(0.9); if (!on()) return;
      audio.sfx('bark'); fx.rays([S[0], 1.95, S[2] + 0.3], { size: 0.7, n: 8 }); ctx.cam.shake(0.25, 0.2); void crow.play('startle'); await ctx.wait(0.5); g.saw('犬', 'scarecrow'); g.confirm('犬', 'scarecrow', { at: [S[0], 2.75, S[2]] }); g.take('犬', [S[0], 1.9, S[2]]); if (first) { g.mark('dog'); audio.cue('secret'); }
      g.keep('dog'); await ctx.wait(1.4); // embarrassed. Everybody looks the other way
      audio.sfx('crow', { gain: 0.3 }); void crow.play('call'); void this.v.child.play('surprise'); await ctx.wait(2);
    } finally { const a = crow.pos.clone(), h = this.crowHome(); if (a.y > 0.3) { audio.sfx('wings', { gain: 0.3 }); void crow.play('flap'); await ctx.tween(0.9, (k) => { crow.pos.set(lerp(a.x, h[0], k), lerp(a.y, h[1], k) + 0.4 * Math.sin(k * Math.PI), lerp(a.z, h[2], k)); }, ease.soft); void crow.play('shake'); } this.crowBusy = false; }
  }
}
