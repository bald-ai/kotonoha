/**
 * III-D: the train that has no end (docs/EXPANSION.md §4, idea: design, 25 December). Whoever ends on ン has lost; this train ends on ナ. A deer from Nara
 * comes down the white path with two lamps round its neck, ナ and ラ. It bows, it takes hold of the yellow car, and the ラ that is left over is the one with
 * which the whole train begins. Then, from far away, the train runs round the summit like a toy train round a Christmas tree, and its word never comes to an
 * end. Nobody asks for it and nobody hints at it; the deer stays, and a click on it plays it again. Later the ring hangs behind the yard as a string of lights.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { JOINTS_MAX } from '../core/materials';
import { fx } from '../fx';
import type { Lamp } from '../game/lamps';
import { MODELS } from '../game/pool/models';
import { paperFx, paperMaterial } from '../game/pool/paper';
import { Thing } from '../game/pool/thing';
import { BIG, GOLD, LAMP, type Car } from './a3d.car';
import { HUE } from './a3d.cars';
import type { Engine } from './a3d.engine';
import { C, PITCH, RING, ROW, shots, TOP } from './a3d.plan';
import type { Play } from './a3d.play';
import { ASIDE } from './a3d.vale';
import { G } from './a3d.yard';

/** Where the joint with the yellow car is, and where the deer waits for somebody to look at it. */
const JOINT = TOP.x - 1.2 + PITCH, /* behind the edge of the path: nobody can stand behind its lamps */ WAITS: readonly [number, number, number] = [TOP.x + 5.7, 0, 1.12], LEFT = -Math.PI / 2, N = 128;
export class Ring {
  /** The film runs: cars stand where the ring says. */ on = false; /** The deer has come. */ here = false;
  private readonly deer: Thing; private readonly na: Lamp; private readonly ra: Lamp; private docked = false; private beat = 0; private s = 0; private speed = 0; private readonly way = new Float32Array(N + 1); private long = 0; private pulse = 0;
  private readonly head = new Vector3(0, -40, 0); private asked = false;
  constructor(readonly p: Play, private readonly three: Mesh) {
    const { ctx, letters } = p; ctx.app.pipe.lean.compileMaterial(ctx.own(paperMaterial(new Float32Array(JOINTS_MAX * 12), paperFx()))); // its paper is made now, not when it comes
    const d = this.deer = new Thing(MODELS.deer, 2.9); d.fx.uFx.value.x = 1; ctx.actor(d, [WAITS[0], 0, WAITS[2]], LEFT); d.nav = null; d.ground = null; d.visible = false;
    const lamp = (c: string): Lamp => letters.add(c, { at: [0, -40, 0], size: LAMP, word: C.far, color: HUE.far, lit: 1, tag: 'deer' }).hide(); this.na = lamp('ナ'); this.ra = lamp('ラ');
    for (let i = 1; i <= N; i++) { const a = this.spot(((i - 1) / N) * Math.PI * 2, A).clone(), b = this.spot((i / N) * Math.PI * 2, B); this.way[i] = this.way[i - 1]! + a.distanceTo(b); } this.long = this.way[N]!;
    // all of it is the deer: the body with the two lamps, and the head with everything that grows on it
    for (const [id, at, lift, r, quiet] of [['deer', d.pos, 1.0, 0.85, false], ['deer:head', this.head, 0, 0.82, true]] as const) ctx.interact({ id, at: { pos: at }, lift, r, remote: true, quiet, sign: 'ナラ', under: true, when: () => this.here && p.up && !this.on && !p.leaving && !p.busy, use: () => { p.tidy(); void p.run(() => this.play()); } });
  }
  private spot(a: number, out: Vector3): Vector3 { return out.set(RING.x + RING.rx * Math.cos(a), RING.y, RING.z + RING.rz * Math.sin(a)); }
  /** Angle after so many metres. */
  private angle(m: number): number { const L = this.long, x = ((m % L) + L) % L, w = this.way; let lo = 0, hi = N; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (w[c]! <= x) lo = c; else hi = c; } return ((lo + (x - w[lo]!) / (w[hi]! - w[lo]!)) / N) * Math.PI * 2; }

  // ───────────────────────────────────────────────────────── the deer

  /** As it was left. */
  settle(): void { const { p } = this, d = this.deer; this.here = p.up && p.is('far'); this.docked = this.here && p.is('ring'); d.visible = this.here; this.room(this.docked ? 1 : 0); if (!this.here) return; d.place(this.docked ? [JOINT + 1.12, 0, 0.5] : [...WAITS], LEFT); if (this.docked) this.dock(1); }
  /** Down the white path, when it has been quiet for a while. */
  async come(): Promise<void> {
    const { p } = this, d = this.deer; if (this.here || !p.up || !p.is('far')) return; this.here = true; d.visible = true; d.place([TOP.x + 12.2, 0, 2.3], LEFT); audio.sfx('chime', { gain: 0.3, pan: 0.8 }); await d.walkTo([...WAITS], { free: true, speed: 2.1 }); await d.turnTo(LEFT); if (!p.leaving) void d.do('look'); this.invite(32);
  }
  /** The three make room for it: small steps, one after the other would be too much to ask. */
  private room(k: number): void { this.three.position.set(ASIDE * k, k > 0 && k < 1 ? 0.10 * Math.abs(Math.sin(k * 14)) : 0, 0); this.p.waits.x = TOP.x + 3.4 + ASIDE * k; }
  private aside(): void { const { ctx, L } = this.p; void L.fade(G.near, 0, 0.5); void ctx.tween(1.1, (k) => this.room(k)).then(() => { void L.fade(G.aside, 1, 0.5); }); }
  /** Beru has something to pass the time with. Not before it has been quiet. */
  private invite(after: number): void { const { p } = this; if (p.toyed) return; void p.ctx.wait(after).then(() => { if (this.asked || p.ctx.gone || !p.up || p.leaving) return; if (p.busy) { this.invite(4); return; } this.asked = true; void p.invite(); }); }
  private dock(k: number): void { const f = this.p.cars.far; f.joinR = k; f.given = k >= 1; f.touch(); }
  update(dt: number): void {
    const { p } = this, d = this.deer; if (this.on) this.roll(dt); if (!this.here) return; this.head.set(d.pos.x - 1.0, d.pos.y + 2.15, d.pos.z + 0.1);
    // ナ looks for a partner: the last lamp of the train and the one round its neck swell in one beat, as the cars did
    this.beat += dt; const u = (this.beat * 0.9) % 1, k = u < 0.16 ? u / 0.16 : u < 0.30 ? 1 - (u - 0.16) / 0.14 * 0.7 : u < 0.42 ? 0.3 + ((u - 0.30) / 0.12) * 0.55 : Math.max(0, 0.85 * (1 - (u - 0.42) / 0.36)), up = p.up && !this.on, y = d.pos.y + ROW + 0.02 * Math.sin(this.beat * 2.2), z = d.pos.z + 0.42, a = this.na, b = this.ra;
    a.grow = b.grow = up ? 1 : 0; if (this.docked) a.at(JOINT, ROW, 0.925); else a.at(d.pos.x - 0.60, y + 0.06, z); b.at(d.pos.x + (this.docked ? -0.02 : 0.30), this.docked ? ROW : y, this.docked ? 0.925 : z); a.size = this.docked ? BIG : LAMP * (1 + 0.2 * k); b.size = LAMP * (1 + (this.docked ? 0.24 * Math.max(k, this.pulse) : 0)); b.lit = 1 + (this.docked ? 0.5 * k : 0); a.color(this.docked ? GOLD : HUE.far); a.touch(); b.touch();
    if (up && !this.docked) { const l = p.cars.far.lamps[4]!; l.size = LAMP * (1 + 0.2 * k); l.lit = 1 + 0.5 * k; l.touch(); }
  }

  // ───────────────────────────────────────────────────────── the film

  /** Every lamp of the ring, in the order in which one reads it. */
  private signs(): Lamp[] { const { p } = this; return [...p.string().slice(0, -1), ...p.cars.far.lamps]; }
  private get cars(): (Car | Engine)[] { return [...this.p.train.map((id) => this.p.carOf(id)), this.p.cars.far]; }
  private roll(dt: number): void {
    const d = this.speed * dt; this.s += d; this.cars.forEach((c, i) => { const a = this.angle(this.s - i * PITCH), v = this.spot(a, A); c.pos.copy(v); c.swell = 1.36; c.turn = Math.atan2(RING.rz * Math.cos(a), RING.rx * Math.sin(a)); c.rolled -= d; c.touch(); });
  }
  private async play(): Promise<void> {
    const { p } = this, { ctx } = p, d = this.deer, first = !this.docked, light = p.cars.light; p.tidy(true); p.her.lookAt(d);
    await ctx.cutscene(async () => {
      if (first) {
        void d.do('bow'); audio.sfx('chime', { gain: 0.35 }); void ctx.wait(1.3).then(() => { if (!ctx.gone) this.aside(); }); void p.her.play('bow').then(() => p.her.walkTo([JOINT + 3.6, 0, 2.9], { free: true, speed: 2.6 })).then(() => { if (!ctx.gone) p.her.lookAt(d); }); await ctx.wait(1.5); await d.walkTo([JOINT + 1.12, 0, 0.5], { free: true, speed: 2.4 }); await d.turnTo(LEFT); await ctx.tween(0.3, (k) => this.dock(k * 0.99), ease.in); this.docked = true; this.dock(1); p.mark('ring'); audio.sfx('screw', { gain: 0.8 }); audio.beat('ナ'); audio.cue('endless'); fx.rays([JOINT, ROW, 1.0], { size: 0.62, n: 11, quiet: true, color: '#ffe08a' }); p.cars.far.jolt(1); p.engine.look(d.pos); p.engine.mood('wide'); await ctx.wait(1.3);
      }
      // one sign is left over. Where has he seen it before?
      const b = this.ra, l0 = light.lamps[0]!; p.g.saw('ナラ', 'deer'); void p.beru.walkTo([JOINT + 0.2, 0, 2.3], { free: true, speed: 2.6 }); for (let i = 0; i < 2; i++) { audio.beat('ラ', 0.8); await ctx.tween(0.5, (k) => { this.pulse = Math.sin(k * Math.PI); }, ease.linear); } p.beru.lookAt(l0.pos); await ctx.wait(0.4);
      void ctx.cam.play({ ...shots.top, look: [light.pos.x + 2.6, 1.6, 0], frame: [12, 6.75], follow: 0, limit: undefined, tall: { frame: [8, 12] } }, 3.6, ease.inOut); await ctx.wait(3.4); for (let i = 0; i < 2; i++) { audio.beat('ラ', 1); await ctx.tween(0.55, (k) => { const q = Math.sin(k * Math.PI); l0.size = LAMP * (1 + 0.4 * q); l0.lit = 1 + 0.7 * q; l0.touch(); }, ease.linear); } await ctx.wait(0.3);
      await this.round();
    }, { skip: true }); if (ctx.gone) return; this.back(); if (first) this.invite(4);
  }
  /** From far away. */
  private async round(): Promise<void> {
    const { p } = this, { ctx } = p, S = shots.ring!; this.on = true; this.docked = true; p.mark('ring'); this.speed = 1.5; this.s = this.long * 0.36; p.sky.at(RING.x - 17, 25, 0.62, 0, -14, 36); p.L.set(G.ring, 0); p.L.set(G.top, 0); p.L.set(G.star, 1); p.cars.far.joinR = 0.55; p.cars.far.given = false; p.engine.face = 0; p.engine.mood('glad'); p.engine.effort = 0.6; audio.mood('ring'); this.roll(0);
    const all = this.signs(); for (const l of all) { l.lit = 0.10; l.touch(); } ctx.cam.cut({ ...S, follow: 0, limit: undefined, eye: undefined }); await ctx.wait(0.5);
    // the whole word, near enough to read it, two signs to a beat; then the picture for the album; and it goes on and on, while one sees how small it is
    for (let i = 0; i < all.length * 2 && !ctx.gone; i++) { const l = all[i % all.length]!; audio.beat(l.char, 0.9); void ctx.tween(0.7, (k) => { l.lit = 1.9 - 0.9 * k; l.touch(); }); if (i === all.length) { p.g.keep('ring'); void ctx.cam.play({ ...shots.crest!, follow: 0, limit: undefined }, 6.5, ease.inOut); } if (i === all.length + 8) void p.g.tell('d3.ring'); await ctx.wait(0.26); } await ctx.wait(1.2);
  }
  /** Everything stands at the top again, the deer beside it. */
  private back(): void {
    const { p } = this, { ctx } = p; this.on = false; this.docked = true; this.room(1); p.L.set(G.near, 0); p.L.set(G.aside, 1); p.mark('ring'); for (const c of this.cars) { c.turn = 0; c.swell = 1; c.touch(); } for (const l of this.signs()) { l.lit = 1; l.touch(); } p.cars.far.pos.set(JOINT - PITCH / 2, 0, 0); p.settle(); this.dock(1); this.deer.place([JOINT + 1.12, 0, 0.5], LEFT); p.L.set(G.ring, 1); p.L.set(G.top, 1); p.L.set(G.star, 1); p.engine.effort = 0; p.engine.face = 1.4; p.engine.look(null); p.engine.mood('glad'); audio.mood('ring'); p.steam.clear(); p.ride.dawn(); p.beru.lookAt(null); p.beru.settle('stand'); p.beru.place([TOP.x - 5.5, 0, 2.7], 0.5); p.her.lookAt(null); ctx.cam.cut('top'); void this.deer.do('bow');
  }
}
const A = new Vector3(), B = new Vector3();
