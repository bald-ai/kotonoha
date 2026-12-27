/**
 * 1-1: what happens. docs/acts/act1.md §2, states 1 to 12. Every state is a flag or a set that saves itself, so settle() can put the place
 * into any of them after a reload.
 */
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { CH, gain, SmallStone, type Courier } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx as magic } from '../fx';
import { game, stage, type Stage } from '../game';
import type { TagSet } from '../game/hang';
import type { Look } from '../game/look';
import type { NavPiece } from '../core/nav';
import { clamp, lerp, type V2, type V3 } from '../kit/geo';
import { ground, fallTop } from './a1s1.land';
import { AT, LOOK, PEAKS, pull, SECRET, secretAt, WATER } from './a1s1.plan';
import type { Beetle, Blank, Drops, Heron, Hush, Ring } from './a1s1.life';
import type { Root, Tree } from './a1s1.tree';

/** Reveal channels of this place besides its words: each fall runs by itself. */
export const FALL = [40, 41, 42] as const;
const SUMMIT: V3 = [PEAKS.centre[0], PEAKS.centre[1], PEAKS.centre[2]];
/** Where he sits, stands and lies. She never sees him move. */
export const SEAT = {
  rock: AT.smallA, notch: [3.1, 4.92, -12.32] as V3, tree: [-3.05, 1.36, -4.78] as V3, pool: [3.55, -0.32, -7.3] as V3, mile: [AT.mile3[0], ground(AT.mile3[0], AT.mile3[2]) + 1.12, AT.mile3[2]] as V3,
};
/** What he cuts into the ground, and where. */
const STAMP = { yama: [[-11.75, 0, -1.28], [-10.95, 0, -1.05], [-12.62, 0, -1.10]] as V3[], kawa: [2.55, -0.28, -6.7] as V3, dai: [14.4, 0, 5.3] as V3 };

/** Where she stands when the leaves come. */
const BANK: V2 = [-3.4, 7.3];

export interface Parts {
  beetle: Beetle; heron: Heron; blank: Blank; hush: Hush; ring: Ring; drops: Drops; tree: Tree; root: Root; falls: Mesh[]; foam: Mesh[]; leaf: { mesh: Mesh; bite(k: number): void };
  /** Floors that open: rest of the left bank and the bridge; the root and the far bank. */
  west: NavPiece[]; east: NavPiece[];
  pebble: Mesh;
  /** What lies on the third milestone, until somebody stands there. */
  three: Mesh[];
}

export class Trailhead {
  readonly g: Stage;
  readonly small: SmallStone;
  readonly mountain: TagSet;
  readonly valley: TagSet;
  readonly look: Record<'A' | 'B' | 'C', Look>;
  /** A place on her back, and the loose end of her scarf. */
  private readonly back = { pos: new Vector3() };
  private readonly scarf = { pos: new Vector3() };
  /** On which side of the picture her back is: -1 left, 1 right. `side` follows it softly. */
  private behind = -1;
  private side = -1;
  private readonly her: Courier;
  private calm = false;

  constructor(readonly ctx: SceneCtx, readonly p: Parts) {
    const g = (this.g = stage(ctx)), her = (this.her = ctx.player as Courier);
    this.small = ctx.actor(new SmallStone({ word: ctx.ch('山') }), SEAT.rock, 0.25);
    this.small.nav = null;
    ctx.onUpdate((dt) => {
      // In a wide picture a leaf is drawn larger than she is. So it hangs beside her and never over her: the one on her back sticks out behind, the tag of her scarf waits on the other side.
      const y = her.yaw, s = Math.sin(y), c = Math.cos(y), R = ctx.cam.right, d = -(s * R.x + c * R.z), half = 0.5 * Math.max(0.3, 50 / Math.max(1, ctx.cam.pixelsPerMetre(her.pos.x, her.pos.y + 0.9, her.pos.z)));
      if (Math.abs(d) > 0.3) this.behind = Math.sign(d);
      this.side += (this.behind - this.side) * Math.min(1, dt * 7);
      const out = this.side * Math.max(0, half - 0.1), tag = -this.side * (0.24 + half);
      this.back.pos.set(her.pos.x - s * 0.21 + R.x * out, her.pos.y + her.air + 0.50, her.pos.z - c * 0.21 + R.z * out);
      this.scarf.pos.set(her.pos.x + R.x * tag, her.pos.y + 1.0, her.pos.z + R.z * tag);
    });

    // ── leaves, in the order she can find them
    g.leaf({ sign: '山', at: [AT.lookA[0], ground(AT.lookA[0], AT.lookA[2]) + 0.48, AT.lookA[2] - 0.14], lean: 0.8, size: 0.44, stand: [AT.lookA[0], AT.lookA[2]], when: () => g.is('met'), taken: () => this.look.A.enter(), thing: 'leaf on the flat stone' });

    // ── first the mountain, alone
    const free = () => ctx.named('山');
    this.mountain = g.set({
      id: 'mountain', voice: false, when: () => g.is('sat'),
      about: { verb: 'look, hang, write', needs: 'the leaf held against the view, and what the small stone does with his arms', kanji: 'the far mountain is the sign: three peaks, three strokes', funny: 'the fox eats the first leaf' },
      tags: [{ id: 'peak', is: '山', at: [AT.tagA[0], AT.tagA[1], AT.tagA[2]], cord: 0.07, size: 0.2, thing: 'wooden stick', from: SUMMIT, clue: { at: SEAT.rock, name: 'small stone' } }],
      right: (s) => this.nameMountain(s),
    });
    this.look = {} as Record<'A' | 'B' | 'C', Look>;
    this.look.A = g.look({ id: 'A', at: [AT.lookA[0], ground(AT.lookA[0], AT.lookA[2]) + 0.12, AT.lookA[2]], drawn: false, shot: LOOK.A, spells: '山', about: { verb: 'look', needs: 'three peaks and three strokes', kanji: 'the mountain is the sign' }, fit: { at: fitA(3), size: 50 * 3 / 200 }, tag: this.mountain.tag('peak'), when: () => g.is('met'), thing: 'flat stone', enter: () => this.sitDown(), leave: () => { this.small.lookAt(null); } });

    g.leaf({ sign: '川', at: [AT.leafKawa[0] - 0.1, ground(AT.leafKawa[0], AT.leafKawa[2]) + 0.42, AT.leafKawa[2] + 0.35], lean: 0.2, when: free, thing: 'tall grass', stand: [-3.1, 9.3] });
    g.leaf({ sign: '木', at: { pos: p.beetle.back.pos }, lean: 1.15, size: 0.40, when: free, thing: 'beetle', taken: () => { p.beetle.halt(2.2); } });
    g.leaf({ sign: '人', at: this.back, lean: 0.12, size: 0.34, when: free, thing: 'back of your coat', taken: async () => { await this.dogAfterTail(); } });

    // ── two more views. The fox leads her there before it talks about tags
    const bs = LOOK.B, cs = LOOK.C;
    this.look.B = g.look({ id: 'B', at: [AT.lookB[0], AT.lookB[1] + 0.12, AT.lookB[2]], drawn: false, shot: bs, spells: '川', about: { verb: 'look', needs: 'two falls and somebody who sits where the third should be', kanji: 'three falls stand like three strokes' }, fit: { at: [2.2 + 0.97 * 0.115 - 0.021, 2.85 - 0.31 * 0.115, 3 - 14.8 * 0.115], size: 0.966 }, when: free, thing: 'end of the bridge', enter: () => { audio.loop('waterfall', 0.12); } });
    this.look.C = g.look({ id: 'C', at: [AT.lookC[0], ground(AT.lookC[0], AT.lookC[2]) + 0.12, AT.lookC[2]], drawn: false, shot: cs, spells: '木', about: { verb: 'look', needs: 'four pieces of junk wood and one place to stand', kanji: 'they line up as the four strokes of 木' }, fit: { at: pull([11.5, 4.8, -3.42], 1.6), size: 10.396 * 1.6 / 19 }, when: free, thing: 'flat stone at the end of the stone path', enter: () => this.seeTree(), leave: () => { if (!this.valley.done) void p.hush.to(0, 0.7); } });
    // ── then three at once, one of them is herself
    // In a close view the tag hangs right before the lens: a joke there would be larger than the picture (blind2: "badly framed"). The small stone sits in both views, and he likes to play what others are called.
    const act = () => (g.looking ? { pos: this.small.pos, lift: 0.24 } : undefined);
    this.valley = g.set({
      id: 'valley', when: free,
      about: { verb: 'look, hang, write', needs: 'three views that each spell a sign from one spot only; the fourth tag is on her own scarf', kanji: 'three falls are 川, four dead timbers are 木, and the sign under her own boots is 人', funny: 'the heron has seen nothing; the beetle falls on its back' },
      tags: [
        { id: 'falls', is: '川', at: [AT.tagB[0], AT.tagB[1] + 0.12, AT.tagB[2]], cord: 0.12, size: 0.27, thing: 'broken bridge', joke: act, from: [3.2, 1.5, -11.2], clue: { at: AT.signpost, name: 'signpost' } },
        { id: 'tree', is: '木', at: [AT.tagC[0], AT.tagC[1] + 0.16, AT.tagC[2]], cord: 0.12, size: 0.27, thing: 'dry branch', joke: act, from: p.tree.heart, clue: { at: AT.signpost, name: 'signpost' } },
        { id: 'me', is: '人', at: this.scarf, cord: 0.05, size: 0.30, thing: 'end of your scarf', word: null, leaves: true, clue: { at: AT.lookA, name: 'flat stone' } },
      ],
      wrong: () => { p.heron.tuck(); p.beetle.flip(); },
      right: (s) => this.wonder(s),
      done: () => { g.mark('whole'); },
    });
    this.look.B.def.tag = this.valley.tag('falls'); this.look.C.def.tag = this.valley.tag('tree');
    // ── the secret: nobody points at it
    const hill = ground(secretAt(0.46, 0.9, 0)[0], secretAt(0.46, 0.9, 0)[2]), mid = secretAt(0.46, 0.5, hill), e0 = ground(SECRET.at[0], SECRET.at[2]);
    g.look({ id: 'S', at: [SECRET.at[0], e0 + 0.12, SECRET.at[2]], drawn: false, mossy: true, shot: { eye: [SECRET.at[0], e0 + 1.45, SECRET.at[2]], look: mid, fov: 30, parallax: 0 }, when: free, seconds: 1.4, enter: () => this.secret(mid) });
    for (const v of ['B', 'C']) { const i = ctx.items.get(`look:${v}`); if (i) i.def.priority = 0.3; }      // from far away the stone and its tag are one spot: the view comes first
    // He is in the next place whenever the camera comes back.
    ctx.on('use:start', (e) => { if (e.id === 'look:B' && !this.valley.done) this.put('notch', 0.02); if (e.id === 'look:C' && !this.valley.done) { this.put('tree', -1.45); void this.p.hush.to(1, 1.5); } });

    // ── the leaf held out to him instead of the mountain: he would like that. He does what he can, and then he has to admit it
    ctx.interact({ id: 'notme', at: this.small, lift: 0.24, r: 0.44, remote: true, quiet: true, priority: 0.25, when: () => g.looking === this.look.A && !this.mountain.done && !this.mountain.busy && g.is('sat'), given: () => { void this.notMe(); return true; }, use: () => { void this.small.play('山'); } });
    // ── who asks him to move, up there, gets an answer: he holds on, his cheeks fill, a drop gets past him. He likes it here
    // The slabs are what he has said, not a riddle: whoever touches one hears it again. Tok, and his arms go up, wherever he is.
    for (const [i, q] of STAMP.yama.entries()) ctx.interact({ id: `said${i}`, at: [q[0], ground(q[0], q[2]) + 0.06, q[2]], r: 0.42, near: 1.3, priority: -0.2, when: () => g.is('relief') && g.looking === null && !this.shy, use: async () => {
      const s = this.small, there = !this.valley.done; if (there) s.lookAt(her); magic.dust([q[0], ground(q[0], q[2]) + 0.02, q[2]], 'ground', { n: 5 }); await g.signs.stamp('山', q, { size: i ? 0.6 : 0.72, where: 'small', yaw: [0, -0.2, 0.24][i] });
      audio.sfx('say', { who: 'stone', pitch: i * 2 }); if (there) { await s.play('山'); s.lookAt(null); } else await ctx.wait(0.5);
    } });
    ctx.interact({ id: 'cork', at: [SEAT.notch[0], SEAT.notch[1] + 0.2, SEAT.notch[2]], r: 0.75, remote: true, quiet: true, priority: 0.2, when: () => g.looking === this.look.B && !this.valley.done && !this.valley.busy && !game.held(), use: async () => {
      const s = this.small; s.lookAt(null); audio.sfx('bubble', { gain: 0.6 }); s.settle('plug'); await ctx.tween(1.1, (k) => { s.strain = 0.8 * Math.sin(k * Math.PI); }, ease.linear); s.settle('stand');
      p.drops.at([SEAT.notch[0] + 0.12, SEAT.notch[1] - 0.12, SEAT.notch[2] + 0.45], { strength: 0.35, spread: 0.35, size: 0.7 }); audio.sfx('plip'); void s.play('shake'); await ctx.wait(1.1);
    } });
    // ── he can be talked to, in his way
    ctx.interact({ id: 'small', at: this.small, lift: 0.22, r: 0.6, label: 'A very small stone', near: 1.6, when: () => free() && !this.calm && g.looking === null, use: () => this.meet() });
    ctx.interact({ id: 'water', at: [-0.4, WATER, 7.2], r: 1.0, stand: [-1.75, 7.2], when: () => !ctx.named('川') && free(), priority: -0.5, use: () => this.wetBoot() });
  }

  // ───────────────────────────────────────── putting things where they belong

  /** After a reload, or for a picture: the last finished state, at once. */
  settle(state: 'leaf' | 'free' | 'end', mute = false): void {
    const { p, ctx, small } = this;
    p.blank.set(state !== 'leaf');
    for (const f of p.west) f.on = state !== 'leaf';
    for (const f of p.east) f.on = state === 'end';
    p.falls[1].visible = p.foam[1].visible = state === 'end';
    if (state === 'end') {
      this.g.mark('whole');
      p.tree.whole(true); p.tree.awake(1); p.tree.grown(1); p.tree.crown(true); p.root.grow(1);
      for (const c of FALL) ctx.reveal.set(c, 1);
      ctx.reveal.set(0, 1);
      this.put('mile', -0.55); small.settle('stand');
      if (this.g.is('heron')) p.heron.visible = false;
      if (!mute) { audio.loop('waterfall', 0.22); audio.loop('river', 0.5); audio.folk(1); }
    } else { small.settle(state === 'free' ? 'stand' : 'sleep'); this.put('rock', 0.25); }
    if (state === 'free' && !mute) audio.folk(1);
    if (state !== 'leaf') { ctx.cam.cut('play'); }
  }
  private put(seat: keyof typeof SEAT, yaw: number): void {
    this.small.relax(); this.small.lookAt(null); this.small.place(SEAT[seat], yaw); this.small.settle('stand');
    if (seat === 'mile') for (const [i, m] of this.p.three.entries()) { const x = AT.mile3[0] - 0.34 + i * 0.17, z = AT.mile3[2] + 0.46 + (i % 2) * 0.08; m.position.set(x, ground(x, z) + 0.035, z); }      // he has tidied up
  }

  // ───────────────────────────────────────── 1, 2: she arrives, the fox eats a leaf

  async arrive(): Promise<void> {
    const { ctx, g, her } = this, f = g.fox, L = AT.lookA, sy = ground(L[0], L[2]) + 0.12;
    this.settle('leaf');
    f.show([L[0], sy, L[2]], -1.0); f.settle('sit'); f.look(her);
    ctx.cam.cut('west');
    await ctx.cutscene(async () => {
      her.place([AT.spawn[0], 0, AT.spawn[2]], 1.65);
      const walk = her.walkTo([-13.1, 8.4], { speed: 2.0 });
      void ctx.opened.then(() => g.tell('act1.open'));
      await ctx.wait(1.3);
      void ctx.cam.play('meet', 2.4);
      await walk;
      her.lookAt(f.body); void f.do('tilt');
      void g.signs.stamp('山', STAMP.yama[0], { size: 0.72, taken: true, where: 'small' });       // tok, far behind: somebody has been saying something for a long time
      void g.tell('fox.meet');
      await ctx.wait(1.4);
      await this.eat();
      // By accident.
      const A = new Vector3(L[0] + 0.95, ground(L[0], L[2]), L[2] + 0.42), leaf = g.sheets.add({ at: [A.x - 0.12, A.y + 0.10, A.z - 0.02], glyph: '山', size: 0.44, lean: 1.35, yaw: 0.4 });
      leaf.visible = false;
      await f.body.walkTo([A.x + 0.28, A.z + 0.12], { speed: 3 });
      void g.tell('acc.1');
      void f.body.turnTo([L[0], L[2]]);
      leaf.visible = true; leaf.grow = 0.01; void leaf.growTo(1, 0.3); audio.sfx('leaf');
      await ctx.wait(0.35);
      const push = f.do('push');
      await ctx.wait(0.45);
      await ctx.tween(0.7, (k) => { leaf.pos.set(lerp(A.x - 0.12, L[0], k), lerp(A.y + 0.10, sy + 0.36, k), lerp(A.z - 0.02, L[2] - 0.14, k)); leaf.lean = lerp(1.35, 0.8, k); leaf.yaw = 0.4 * (1 - k); leaf.touch(); }, ease.out);
      await push;
      f.settle('innocent');
      her.lookAt(null);
      g.mark('met'); leaf.free();
    });
    f.mode = 'stay';
    g.nudge('nud.walk', { draw: 'click', at: [L[0], sy + 0.3, L[2]], until: () => g.has('山'), after: 4 });
    void ctx.cam.play('west', 2.4);
  }

  /** A leaf with two signs comes down between them. She reaches. It is faster. */
  private async eat(): Promise<void> {
    const { ctx, g, p, her } = this, f = g.fox, m = p.leaf.mesh, fx = f.body;
    p.leaf.bite(0); m.visible = true; audio.sfx('flutter');
    her.lookAt({ pos: m.position as Vector3 }); f.look({ pos: m.position as Vector3 });
    const x0 = -11.95, z0 = 7.55;
    const fall = ctx.tween(2.3, (k) => { const w = Math.sin(k * 8.5) * 0.55 * (1 - k * 0.5); m.position.set(x0 + w, lerp(3.7, 0.86, k), z0 + Math.cos(k * 7) * 0.2); m.rotation.set(Math.sin(k * 8) * 0.35, 0.35 + Math.sin(k * 7.5) * 0.85, Math.cos(k * 7) * 0.55); }, (t) => t);
    await ctx.wait(1.2);
    void her.walkTo([-12.6, 7.9], { speed: 1.5 });
    await ctx.wait(0.6);
    void her.play('reach');
    await fall;
    // hop, snap
    const from = fx.pos.clone(), to = new Vector3(-11.8, ground(-11.8, 7.4), 7.4); void fx.play('leap'); fx.yaw = Math.atan2(to.x - from.x, to.z - from.z); audio.sfx('foxhop');
    await ctx.tween(0.42, (k) => { fx.pos.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * 0.55, lerp(from.z, to.z, k)); if (k > 0.62) { fx.noseAt(v); m.position.set(v.x, v.y - 0.06, v.z); } }, (t) => t);
    audio.sfx('leaf');
    let hold = true; const off = ctx.onUpdate(() => { if (hold) { fx.noseAt(v); m.position.set(v.x + Math.sin(fx.yaw) * 0.04, v.y - 0.02, v.z + Math.cos(fx.yaw) * 0.04); m.rotation.set(0.2, fx.yaw + 0.4, 1.35); } });
    void fx.turnTo([her.pos.x, her.pos.z]); fx.lookAt(null);
    void her.play('surprise');
    const eat = fx.play('eat');
    for (let i = 1; i <= 3; i++) { await ctx.wait(0.36); p.leaf.bite(i / 3); audio.sfx('leaf', { pitch: 4 + i * 2, gain: 0.7 }); magic.scraps([v.x, v.y, v.z], { n: 4, size: 0.22, color: '#f6ecd2', floor: v.y - 0.4, quiet: true }); }
    hold = false; off(); m.visible = false;
    void g.tell('fox.leaf');
    await eat;
    f.settle('innocent'); her.lookAt(fx);
    await ctx.wait(1.2);
  }

  // ───────────────────────────────────────── 3: look A

  private async sitDown(): Promise<void> {
    const { ctx, g, small } = this;
    void g.fox.sit([AT.lookA[0] + 1.15, 0, AT.lookA[2] + 0.75], { look: SUMMIT });
    if (ctx.named('山')) return;
    if (!g.is('sat')) {
      const free = ctx.app.input.lock('cutscene');
      void g.tell('s11.arrive');
      await ctx.wait(0.7);
      void this.her.play('bow');
      await ctx.wait(0.4);
      await small.play('wake', { speed: 1.25 }); small.settle('stand'); void g.tell('s11.bow');
      small.lookAt([SUMMIT[0] * 0.2 - 9, 14, -60]);
      await ctx.wait(0.7);
      small.lookAt(null); audio.sfx('say', { who: 'stone' });
      void small.play('山', { times: 3 });
      await ctx.wait(0.8);
      g.mark('sat');                                                  // the tag on the stake is there now
      free();
    } else void small.play('山');
    if (g.has('山') && !game.held()) game.hold('山');                  // the sign lies over the mountain
    g.nudge('nud.hang', { draw: 'click', at: [AT.tagA[0] - 0.40, AT.tagA[1] - 0.24, AT.tagA[2]], until: () => this.mountain.done, after: 7 }); // when the two lines about the small stone have been read
  }

  // ───────────────────────────────────────── 5: the first flood

  private async nameMountain(s: TagSet): Promise<void> {
    const { ctx, g, p, small, her } = this, r = ctx.reveal, ch = ctx.ch('山');
    const free = ctx.app.input.lock('cutscene');
    g.nudge('nud.write', { draw: 'hold', until: () => ctx.named('山'), after: 1 });       // at the foot of the page, under the sign she writes, from whatever picture she hung the leaf
    // Every stroke lets a little more blue soak into the summit.
    r.set(ch, 0); const a = r.a, i = ch * 4; let soaked = 0, goal = 0;
    a[i] = SUMMIT[0]; a[i + 1] = SUMMIT[1]; a[i + 2] = SUMMIT[2];
    const soak = ctx.onUpdate((dt) => { soaked += (goal - soaked) * Math.min(1, dt * 1.6); if (goal > 0) { a[i + 3] = soaked; r.b[ch * 2] = 1; } });
    await g.brush('山', { live: true, at: fitA(30), size: 50 * 30 / 200, stroke: (n) => { goal = [10, 17, 24][n] ?? 24; ctx.cam.shake(0.05, 0.3); }, hooks: { land: () => { /* the flood starts below */ } } });
    soak();
    void this.look.A.leave(true);
    audio.cue('colour'); audio.sfx('flood');
    void s.give('peak', { from: SUMMIT, seconds: 4.4, reach: 262 });
    await ctx.wait(0.55);
    void ctx.cam.play('main', 3.0, ease.soft);
    void p.blank.open(1.35);                                          // the drawing runs on to the right
    await ctx.wait(1.3);
    void r.flood(0, [-14, 6, -70], { seconds: 3.6, reach: 112, strength: 0.6 });   // sky and ground follow, paler
    for (const f of p.west) f.on = true;
    await ctx.wait(5.4);                                              // nobody pulls her away from this picture
    free();
    g.mark('path');
    void this.relief();
    void her; void small;
  }

  /** 6: he has it back. */
  async relief(): Promise<void> {
    const { ctx, g, small, her } = this, f = g.fox;
    await ctx.cutscene(async () => {
      audio.folk(1);
      small.place(SEAT.rock, 0.2); small.settle('stand');
      void her.walkTo([-9.85, -1.75], { speed: 3.4, face: small }); void f.sit([-13.75, 0, -1.7], { look: small });
      await ctx.cam.play('small', 1.9);
      void small.play('joy'); audio.sfx('say', { who: 'stone', pitch: 3 });
      await ctx.wait(1.3);
      for (const n of [1, 2]) { void small.play('stamp', { speed: 1.7 }); await ctx.wait(0.26); { const q = STAMP.yama[n]; magic.dust([q[0], ground(q[0], q[2]) + 0.02, q[2]], 'ground', { n: 5 }); } await g.signs.stamp('山', STAMP.yama[n], { size: 0.6, where: 'small', yaw: n === 1 ? -0.2 : 0.24 }); }
      void her.play('bow');
      void ctx.cam.play('close', 1.1);
      small.side = 1; small.lookAt(f.body); await ctx.wait(0.35); void small.play('point'); await ctx.wait(0.8);     // that one. For you
      small.lookAt(her); await ctx.wait(0.8);
      small.relax(); small.lookAt(f.body); void f.do('look');
      await small.play('almost', { speed: 1.2 }); f.settle('innocent');
      await small.play('search', { speed: 1.7 });
      small.lookAt(her); void small.play('shake');
      await ctx.wait(0.8);
      small.lookAt(null);
    });
    await g.card();
    void her.walkTo([-8.0, 1.5], { speed: 2.2, face: 0.7 });           // out from behind the leaf on the stake, and her face to us: the leaf on her back would cover all of her
    await ctx.cam.play('play', 2.0);
    f.follow(); g.mark('relief');
    g.nudge('nud.tag', { until: () => this.valley.tags.some((t) => t.current()) || g.looking !== null, after: 5, seconds: 9 });
  }

  /** The envelope, once more. He turns it over twice and gives it back upside down. */
  private async meet(): Promise<void> {
    const { ctx, g, small, her } = this;
    this.calm = true;
    small.lookAt(her);
    await her.play('bow');
    if (!g.is('envelope')) { g.mark('envelope'); void her.play('give'); await ctx.wait(0.8); audio.sfx('page'); await small.play('letter'); void her.play('think'); await ctx.wait(1); her.relax(); } else { const act = this.valley.done ? '大' : (['山', '人', 'wave'] as const)[g.num('hello') % 3]; g.mark('hello', g.num('hello') + 1); audio.sfx('say', { who: 'stone' }); await small.play(act); }
    small.lookAt(null);
    this.calm = false;
  }
  private shy = false;
  private async notMe(): Promise<void> {
    const { ctx, small } = this; if (this.shy) return; this.shy = true;
    audio.sfx('say', { who: 'stone', pitch: 5 }); void small.play('surprise'); await ctx.wait(0.8); await small.play('山'); await ctx.wait(0.15); void small.play('shake'); small.lookAt([SUMMIT[0] * 0.2 - 9, 14, -60]); await ctx.wait(1.4); small.lookAt(null); this.shy = false;
  }
  private async wetBoot(): Promise<void> {
    const { ctx, p, her } = this;
    await her.turnTo([0, 7.2]);
    void her.play('peek'); await ctx.wait(0.6); audio.sfx('plip'); p.drops.at([-1.0, WATER, 7.2], { strength: 0.35, spread: 0.5, size: 0.7 }); await ctx.wait(0.7);
    void her.play('surprise'); her.scarf.mood = 'up'; await ctx.wait(0.8); her.scarf.mood = 'free'; await her.play('shake');
  }
  /** There has been a leaf on her own back all the time. */
  private async dogAfterTail(): Promise<void> {
    const { ctx, her } = this, y = her.yaw;
    audio.sfx('whoosh', { gain: 0.5 });
    await ctx.tween(0.85, (k) => { her.yaw = y + k * Math.PI * 4; }, ease.inOut); her.yaw = y;
    await her.play('stumble');
  }

  // ───────────────────────────────────────── 7: views

  /** Rubble, and from one place it is his own sign. He is there already, of course, on top of it, and very proud. */
  private async secret(at: V3): Promise<void> {
    const { ctx, g, small } = this;
    g.saw('石', 'look.S');
    if (g.is('stone')) { void small.play('proud'); return; }
    const y = ground(at[0], at[2]), top = secretAt(0.34, 0.185, y);
    small.relax(); small.lookAt(null); small.place([top[0], top[1] + 0.14, top[2]], SECRET.yaw); small.settle('proud');
    await ctx.wait(1.5);
    audio.sfx('say', { who: 'stone', pitch: 2 }); void small.play('pat'); await ctx.wait(1.1);        // this. Me
    g.mark('stone'); magic.sparkle([at[0], at[1] + 0.5, at[2]], { size: 1.5, n: 9 });
    g.confirm('石', 'dolmen', { at: [at[0], at[1] + 0.4, at[2]] });
    g.take('石', [at[0], at[1], at[2]]);
    await ctx.wait(0.8); void small.play('joy'); await ctx.wait(0.5); g.keep('dolmen');
  }
  private seeTree(): void { if (!this.valley.done) void this.small.play('木', { times: 3 }); }

  // ───────────────────────────────────────── 9, 10, 11: river, tree, her

  /** The page was closed in the middle of it: once more from the beginning. */
  async again(): Promise<void> {
    const { ctx, g, p } = this, r = ctx.reveal;
    this.settle('free'); r.set(0, 0.6); r.set(ctx.ch('川'), 0); r.set(ctx.ch('木'), 0); for (const c of FALL) r.set(c, 0);
    p.falls[1].visible = p.foam[1].visible = false;
    await this.wonder(this.valley); g.mark('whole');
  }
  private give(s: TagSet, id: 'falls' | 'tree' | 'me', o: { from?: V3; seconds?: number; reach?: number; at?: V3 } = {}): void {
    if (!s.tag(id).given) { void s.give(id, o); return; }
    const w = id === 'falls' ? '川' : id === 'tree' ? '木' : null; if (w && o.from) void this.ctx.reveal.flood(this.ctx.ch(w), o.from, o);
  }
  private async wonder(s: TagSet): Promise<void> {
    const { ctx, g } = this;
    void g.looking?.leave(true);
    void this.her.walkTo([BANK[0], BANK[1]], { speed: 3 });                  // where the river is behind her when the leaves come; the end of the bridge is about to be busy
    await ctx.cutscene(async () => { await this.river(s); await this.oneTree(s); await this.herself(s); });
    for (const v of ['B', 'C']) if (!g.is(`look.${v}`)) g.mark(`look.${v}`);      // nobody has to be led there any more
    this.g.fox.follow();
  }

  private async river(s: TagSet): Promise<void> {
    const { ctx, p, small, drops } = { ...this, drops: this.p.drops }, r = ctx.reveal;
    this.put('notch', 0.02);
    p.falls[1].visible = true; p.falls[1].scale.y = 0.001;
    await ctx.cam.play('falls', 1.6);
    for (const n of [0, 2] as const) { audio.sfx('splash', { pan: n ? 0.4 : -0.3 }); void r.flood(FALL[n], fallTop(n), { seconds: 1.5, reach: 11 }); audio.loop('waterfall', n ? 0.3 : 0.16); await ctx.wait(1.05); }
    // The water rises behind him. His cheeks fill. He holds.
    small.settle('plug'); void ctx.cam.play('plug', 2.4);
    audio.sfx('bubble');
    let t = 0, go = false, was = ctx.app.input.down; const off = ctx.onUpdate((dt) => { t += dt; small.strain = clamp(t / 3.6, 0, 1); const d = ctx.app.input.down; if (d && !was && t > 0.7) go = true; was = d; });
    await ctx.until(() => go || t > 5);
    off();
    // A pebble. Tok.
    const m = p.pebble, A: V3 = [4.6, 2.2, -5.4], B: V3 = [SEAT.notch[0], SEAT.notch[1] + 0.12, SEAT.notch[2] + 0.18]; m.visible = true;
    await ctx.tween(0.34, (k) => { m.position.set(lerp(A[0], B[0], k), lerp(A[1], B[1], k) + Math.sin(k * Math.PI) * 0.7, lerp(A[2], B[2], k)); }, (x) => x);
    audio.sfx('pebble', { pitch: -3 }); m.visible = false; small.strain = 1;
    await ctx.wait(0.22);
    // He flies like a cork.
    audio.sfx('cork'); ctx.cam.shake(0.25, 0.4); small.settle('stand'); void small.play('pop'); drops.at([SEAT.notch[0], SEAT.notch[1], SEAT.notch[2] + 0.4], { strength: 1.1, spread: 1.6 }); magic.rays([SEAT.notch[0], SEAT.notch[1] + 0.2, SEAT.notch[2] + 0.5], { size: 1.0, n: 11, quiet: true });
    void ctx.cam.play('falls', 1.0); ctx.after(1.0, () => { this.g.keep('cork', 'cork', { at: small, r: 2.4 }); });
    void ctx.tween(0.55, (k) => { p.falls[1].scale.y = Math.max(0.001, k); }, ease.in).then(() => { const m = p.foam[1]; m.visible = true; void ctx.tween(0.4, (k) => m.scale.setScalar(0.2 + 0.8 * k), ease.back); });
    void r.flood(FALL[1], fallTop(1), { seconds: 1.0, reach: 11 });
    const P = SEAT.notch, Q = SEAT.pool;
    await ctx.tween(1.6, (k) => { small.pos.set(lerp(P[0], Q[0] + 0.5 * Math.sin(k * Math.PI), k), lerp(P[1], Q[1], k) + Math.sin(k * Math.PI) * 3.3, lerp(P[2] + 0.3, Q[2], k)); small.yaw = k * Math.PI * 4; }, (x) => x);
    audio.sfx('splash'); audio.loop('waterfall', 0.5); audio.loop('river', 0.6);
    drops.at([Q[0], WATER, Q[2]], { strength: 1.3, spread: 1.7, size: 1.2 }); small.yaw = 0.3; small.relax();
    this.give(s, 'falls', { from: [3.2, 1.5, -11.2], seconds: 3.4, reach: 46 });
    r.tint(0, 0.8);
    await ctx.wait(0.8);
    drops.at([Q[0], Q[1] + 0.44, Q[2]], { strength: 0.62, spread: 0.35, fountain: true, size: 0.8 }); audio.sfx('rise', { gain: 0.5 });       // a jet from the top of the moss
    void ctx.cam.play('main', 3.2);
    await ctx.wait(1.7);
    void small.play('川', { times: 6 });
    await this.g.signs.stamp('川', STAMP.kawa, { size: 0.7, where: 'small' });
    await ctx.wait(1.4);
  }

  private async oneTree(s: TagSet): Promise<void> {
    const { ctx, g, p } = this;
    p.tree.whole(false);
    void p.hush.to(1, 1.6);
    await ctx.cam.play('lookC', 2.4);
    await g.brush('木', { live: true, at: pull([11.5, 7.4, -3.5], 9), size: 1.0, stroke: (n) => { p.tree.awake(n < 3 ? (n + 1) / 4 : 1, n); audio.sfx('creak', { pitch: [4, -5, 2, 0][n], gain: 0.7 }); ctx.cam.shake(0.06, 0.25); } });
    // From here on nothing changes, and that is the trick.
    p.tree.grown(0); p.tree.whole(true); p.tree.awake(1);
    audio.cue('onetree');
    await ctx.wait(0.5);
    void p.hush.to(0, 1.4);
    void ctx.cam.play('main', 4.2, ease.soft);
    void ctx.tween(1.9, (k) => p.tree.grown(k), ease.inOut);
    await ctx.wait(1.25);
    this.give(s, 'tree', { from: p.tree.heart, seconds: 4.6, reach: 62 });
    p.tree.crown(true);
    await ctx.wait(0.55);
    ctx.reveal.tint(0, 1);
    await ctx.wait(0.1);
    audio.sfx('grow'); void ctx.tween(1.9, (k) => p.root.grow(k), ease.linear);
    await ctx.wait(1.9);
    p.root.grow(1); for (const f of p.east) f.on = true;
    void ctx.mood.to({ leaves: 1, wind: 0.85 }, 1.2);
    await ctx.wait(1.6); g.keep('root');
  }

  private async herself(s: TagSet): Promise<void> {
    const { ctx, g, p, her } = this;
    void ctx.mood.to({ windYaw: -70, leaves: 0.7 }, 1.4);
    if (Math.hypot(her.pos.x - BANK[0], her.pos.z - BANK[1]) > 0.4) her.place([BANK[0], ground(BANK[0], BANK[1]), BANK[1]], -0.9);
    void her.turnTo(-0.9);
    const P = her.pos;
    void ctx.cam.play('her', 2.4); void g.fox.sit([BANK[0] - 0.62, 0, BANK[1] - 1.05], { look: her });
    const round = p.ring.play(p.tree.heart, her);
    await ctx.wait(2.9);
    her.lookAt([P.x - 1.0, P.y + 1.22, P.z + 0.2]); her.scarf.mood = 'shy';      // up, but her hat stays on her head, and the wind does not lay the scarf over her face
    void gain(ctx.reveal, 'skin', [P.x - 0.3, P.y + 0.75, P.z + 0.2], 2.4);
    await ctx.wait(1.2);
    this.give(s, 'me', { at: [P.x + 0.50, P.y + 1.12, P.z + 1.12] });      // beside her, over the water
    her.lookAt(null); void her.play('mitten');                         // one mitten off: a warm hand
    await ctx.wait(1.3);
    void g.tell('name.1');
    await ctx.wait(1.9);
    void her.play('delight'); void g.fox.do('joy'); magic.leaves([P.x + 0.1, P.y + 1.25, P.z + 0.15], { n: 22, size: 0.62, floor: P.y });
    await round;
    this.put('mile', -0.55);
    void ctx.mood.to({ windYaw: 80, leaves: 0.35, wind: 0.45 }, 3);
    await ctx.cam.play('play', 2.6);
  }

  // ───────────────────────────────────────── 12: over there

  /** Something white and folded by the water. She runs. */
  async letter(): Promise<void> {
    const { ctx, g, p, her } = this;
    if (g.is('heron') || !this.valley.done || !ctx.named('木')) return;
    g.mark('heron');
    await ctx.cutscene(async () => {
      her.lookAt(p.heron); void her.play('surprise');
      await ctx.wait(0.45); void ctx.cam.play('heron', 1.9); await ctx.wait(0.25);
      her.running = true; const sp = her.speed; her.speed = 4.4;
      await her.walkTo([AT.heron[0] - 0.2, AT.heron[2] + 1.15], { face: p.heron });
      her.running = false; her.speed = sp;
      void her.play('reach'); await ctx.wait(0.5);
      p.heron.up = 1; audio.sfx('wings', { gain: 0.4 });
      await ctx.wait(1.5);
      p.heron.fly(); audio.sfx('wings'); magic.feathers([AT.heron[0], ground(AT.heron[0], AT.heron[2]) + 0.9, AT.heron[2]], { n: 3 }); her.scarf.mood = 'up'; await ctx.wait(1.3); her.scarf.mood = 'sad'; void her.play('sad'); await ctx.wait(1.6); her.relax(); her.scarf.mood = 'free'; her.lookAt(null);
      void ctx.cam.play('play', 1.8); await ctx.wait(0.5);
    });
  }
  /** The word he never let go of. */
  async big(): Promise<void> {
    const { ctx, g, small, her } = this;
    if (g.is('big') || !this.valley.done) return;
    g.mark('big'); her.stop();                                        // a friend is speaking: her feet wait, too
    const at: V3 = [STAMP.dai[0], ground(STAMP.dai[0], STAMP.dai[2]) + 0.01, STAMP.dai[2]];
    small.lookAt(null); small.side = -1;
    await ctx.cutscene(async () => {
      // beside him, not behind his stone
      const seat: [number, number] = [12.15, 4.9]; if (Math.hypot(her.pos.x - seat[0], her.pos.z - seat[1]) > 0.5) void her.walkTo(seat, { speed: 2.4 }).then(() => her.turnTo([AT.mile3[0], AT.mile3[2]]));
      her.lookAt(small); void ctx.cam.play('big', 1.7);
      await ctx.wait(1.0); await this.count();
      void small.play('大', { times: 3 }); audio.sfx('say', { who: 'stone', pitch: -4 });
      await ctx.wait(0.9);
      magic.dust([at[0], at[1] + 0.02, at[2]], 'ground', { n: 7, size: 0.24 }); await g.signs.stamp('大', at, { size: 1.0, where: 'small' });
      void her.turnTo([at[0], at[2]]);
      void g.tell('s11.big');
      await ctx.wait(0.9); g.confirm('大', 'small', { at: [at[0], at[1] + 0.55, at[2]] }); await ctx.wait(1.4); // both arms, and that is what it means
      her.lookAt(null); void ctx.cam.play('play', 1.8);
    });
    for (const [i, c] of [...'一二三'].entries()) if (!g.knows(c)) { g.mark(`mile${i + 1}`); g.confirm(c, 'mile', { quiet: true }); } if (!g.knows('大')) g.confirm('大', 'small', { quiet: true }); // (skipped)
    g.take('大', at);
  }
  /** She has passed three stones with one, two and three pebbles, and knows what is on them. Nobody has told her that she is right: the last three pebbles do. The first one hops by itself, the next two
   *  tremble and wait for her: one touch, one hop, one word. Whoever does not touch anything is not kept waiting for long. */
  private async count(): Promise<void> {
    const { ctx, g } = this; let first = true;
    for (const [i, c] of [...'一二三'].entries()) {
      if (g.knows(c)) continue; const m = this.p.three[i]; if (!first) await this.touched(m, 2.4); first = false;
      g.mark(`mile${i + 1}`); const y = m.position.y; audio.sfx('pebble', { pitch: i * 4 }); void ctx.tween(0.34, (k) => { m.position.y = y + Math.sin(k * Math.PI) * 0.34; m.rotation.y = k * 3 + i; }, (k) => k).then(() => { m.position.y = y; });
      g.confirm(c, 'mile', { at: [AT.mile3[0] + [-1.55, -0.05, 1.3][i], y + [1.35, -0.5, 1.35][i], AT.mile3[2] + 0.6] /* round him: he, his stone and the pebbles stay in view */ }); await ctx.wait(0.62);
    }
  }
  /** It trembles until she clicks (anywhere: her feet and her hands wait just now), or until `most` seconds are over. */
  private async touched(m: Mesh, most: number): Promise<void> {
    const { ctx } = this, x = m.position.x; let t = 0; const n = ctx.app.input.presses;
    const off = ctx.onUpdate((dt) => { t += dt; m.position.x = x + 0.018 * Math.sin(t * 34) * Math.max(0, Math.sin(t * 5.2)); m.rotation.z = 0.16 * Math.sin(t * 27) * Math.max(0, Math.sin(t * 5.2)); });
    await ctx.until(() => ctx.app.input.presses > n || t > most); off(); m.position.x = x; m.rotation.z = 0;
  }
}
const v = new Vector3();
void CH;
/** Where the sign 山 lies over the mountain, `d` metres in front of eye A. */
function fitA(d: number): V3 { const k = d / 200; return [-10.5 - 0.7 * k, 1.45 + 15.15 * k, 6 - 200 * k]; }
