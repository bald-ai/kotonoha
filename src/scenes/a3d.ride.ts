/**
 * III-D: the way up. The train goes out over the viaduct, high above everything she has done; through a tunnel, where a small fox has a large shadow; above
 * the clouds, where there is nothing but stars and somebody who apologises; and arrives where there is only a buffer, a lamp and snow. There stands
 * somebody under a heap, who begins with ン.
 *
 * It really drives: `x` is how far, `goal` how fast it wants to be. All lamps go along with one matrix. Whoever wants may click on the cars meanwhile.
 */
import { Matrix4, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { Shot } from '../core/camera';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { lerp, smoothstep, type V3 } from '../kit/geo';
import { CLOUDS, TUNNEL, type Tunnel } from './a3d.away';
import { Beam } from './a3d.beam';
import { DECK } from './a3d.cars';
import { C, MAIN, PITCH, TOP } from './a3d.plan';
import { FAR_AT, UP, YARD, type Play, type Track } from './a3d.play';

const v = new Vector3(), m4 = new Matrix4(), spot = { x: 0, y: 0 };
export class Ride {
  brushed = 0; private readonly ctx: SceneCtx; tunnel!: Tunnel;
  private readonly air: Beam; private power = 0; private lit = false; private reach = 24;
  /** On the way. */ on = false; private speed = 0; private goal = 0; private pull = 1; private readonly from = new Vector3(); private metres = 0; private clacks = 0;
  /** Seen from far away: larger clouds of steam. */ wide = false;
  /** What the camera goes along with. */ private readonly anchor = { pos: new Vector3() }; private along: ((dt: number) => void) | null = null;
  private seated = false; private late = -1; private lateT = 0;
  constructor(readonly p: Play) {
    this.ctx = p.ctx; this.air = new Beam(p.ctx); const { ctx } = this, far = p.cars.far;
    ctx.interact({ id: 'heap', at: { pos: far.pos }, lift: 0.9, r: 1.5, stand: [FAR_AT + 0.2, 2.3], when: () => p.up && !p.is('far') && !p.busy, use: () => { p.tidy(); void p.run(() => this.brush()); } });
    p.g.hint({ id: 'far', about: { verb: 'brush and push', needs: 'ン at the end of the engine', kanji: '', funny: 'a family that has never seen snow' }, open: () => p.up && !p.is('far'), look: () => ({ at: { pos: far.pos, lift: 1 }, thing: 'heap of snow on the track' }), show: () => p.run(async () => { while (!p.is('far') && !this.ctx.gone) await this.brush(); }) });
    p.g.hint({ id: 'out', open: () => p.up && p.is('far'), look: () => ({ at: [TOP.x + 9.5, 0.6, 3], thing: 'white path' }), show: () => { void p.her.walkTo([TOP.x + 10.8, 3]); } });
  }
  /** The searchlight, 0..1. */
  beam(k: number): void { this.power = k; }

  // ───────────────────────────────────────────────────────── every frame

  update(dt: number): void {
    const { p } = this; if (this.on) this.drive(dt); if (p.up && !p.is('far')) this.rub();
    const l = p.cars.light; if (this.power > 0 || this.lit) { this.lit = this.power > 0; l.body.point('b', [-0.98, 1.81, 0], v); const a = l.k.b, n = Math.hypot(1, 0.15 + a); this.air.shine(v.x, v.y, v.z, -1 / n, (0.15 + a) / n, 0, this.power * (0.96 + 0.04 * Math.sin(l.t * 21)), this.reach); }
  }
  private drive(dt: number): void {
    const { p, ctx } = this; this.speed += (this.goal - this.speed) * (1 - Math.exp(-dt * this.pull)); const d = this.speed * dt; p.shift -= d; this.metres += d; const e = p.engine;
    // one matrix for all lamps
    if (this.frozen) { const t = p.track; m4.makeTranslation(p.at(0) - this.from.x, t.y - this.from.y, t.z - this.from.z); p.letters.ride(m4); }
    // wheels over the joints of the rails: da-dan
    const n = Math.floor(this.metres / 3.4); if (n !== this.clacks) { this.clacks = n; const g = 0.10 + 0.05 * Math.min(1, this.speed / 4); audio.sfx('tok', { pitch: -10, gain: g }); audio.sfx('tok', { pitch: -7, gain: g * 0.8, delay: 0.13 }); }
    if (this.seated) this.passengers(dt); this.along?.(dt); void e; void ctx;
  }
  /** She sits in the open side of the door car, the fox beside her; Beru goes from car to car. */
  private passengers(dt: number): void {
    const { p } = this, d = p.cars.door.pos, h = p.her, f = p.g.fox.body; h.pos.set(d.x - 0.02, d.y + DECK - 0.04, d.z + 0.70); if (!this.foxAt) f.pos.set(d.x - 0.58, d.y + DECK, d.z + 0.62); else { const l = p.cars.light.pos; f.pos.set(l.x - 1.32, l.y + DECK, l.z + 0.05); }
    if (this.late >= 0) { this.lateT += dt; const t = this.lateT, step = 2.5, i = Math.min(this.late - 1, Math.floor(t / step)), u = t - i * step, k = smoothstep(0, 0.7, u), a = p.carOf(p.train[Math.max(0, 7 - i)]).pos.x, b = p.carOf(p.train[Math.max(0, 6 - i)]).pos.x; p.beru.pos.set(lerp(a, b, k) + 0.9, d.y + DECK + Math.sin(k * Math.PI) * 0.7, d.z + 0.45); if (this.bowed !== i && u > 0.8 && i < this.late) { this.bowed = i; void p.beru.play('bow'); if (i % 2 === 0) void p.say('スミマセン。', 'sumimasen.', 0.5); } } else { const s = p.cars.start.pos; p.beru.pos.set(s.x + 0.72, s.y + DECK, s.z + 0.50); }
  }
  private bowed = -1; private foxAt = false; private frozen = false;
  /** From now on the lamps are not written any more. */
  private freeze(on: boolean): void { const { p } = this; if (on === this.frozen) return; p.postLamps(!on); if (on) { this.from.set(p.at(0), p.track.y, p.track.z); p.update(0); for (const id of p.train) p.carOf(id).lay(); } this.frozen = on; for (const id of p.train) { const c = p.carOf(id); c.still = on; c.touch(); } if (!on) p.letters.ride(m4.identity()); }
  /** The train is somewhere else now. */
  private set(t: Track, shift: number): void { const { p } = this; p.track = t; p.shift = shift; p.settle(); }
  private cut(name: string, x: number, o: Partial<Shot> = {}): void { const c = this.ctx.cam, s = c.shots[name]; this.anchor.pos.set(x, c.floorY, s.look[2]); c.target = this.anchor; c.cut({ ...s, ...o, look: [x, (o.look ?? s.look)[1], (o.look ?? s.look)[2]], follow: 1, dead: [0, 0], limit: undefined, eye: undefined }); }

  // ───────────────────────────────────────────────────────── the way

  async go(): Promise<void> {
    const { p, ctx } = this; this.on = true; p.mark('riding'); ctx.app.rooted = true; p.tidy(true); const run = this.trip(); ctx.app.skippable(run); try { await run; } finally { this.on = false; this.seated = false; this.wide = false; this.along = null; this.late = -1; this.foxAt = false; this.freeze(false); ctx.app.rooted = false; ctx.cam.target = p.her; this.power = 0; this.tunnel.u.y = 0; for (const m of [this.tunnel.shade, this.tunnel.tail, ...this.tunnel.ribs]) m.visible = false; }
    if (!ctx.gone) this.arrive(true);
  }
  private async trip(): Promise<void> {
    const { p, ctx } = this, e = p.engine, f = p.g.fox, her = p.her;
    // ── it goes. Nothing moves at first but the wheels
    audio.mood('ride'); e.face = 0; e.mood('push'); e.effort = 1; audio.sfx('honk'); void p.beru.play('wave'); this.speed = 0; this.goal = 0; void her.walkTo([-6, 7.3], { speed: 3.4 }); const r0 = e.rolled; await ctx.tween(1.1, (k) => { e.rolled = r0 - 3.4 * k * k; }, ease.linear); audio.sfx('honk', { pitch: 2 }); this.goal = 3.0; this.pull = 0.8;
    for (const [i, id] of p.train.entries()) void ctx.wait(0.5 + (8 - i) * 0.22).then(() => { const c = p.carOf(id); audio.sfx('snowfall', { gain: 0.3 }); fx.puff([c.pos.x, c.pos.y + 1.9, c.pos.z + 0.9], { size: 1.1, quiet: true }); }); await ctx.wait(3.4);
    // ── the picture for the wall: over the viaduct, with everything she has done beneath it
    this.seated = true; this.foxAt = false; f.show([0, 0, 0]); f.body.nav = null; f.settle('sit'); f.look(null); f.body.yaw = -0.5; her.stop(); her.nav = null as never; her.settle('sit'); her.yaw = -0.15; her.scarf.reset(); void ctx.mood.to({ wind: 0.75, windYaw: 90, snowfall: 0.2 }, 1); p.beru.settle('stand'); p.beru.yaw = -0.4;
    p.wire.hide(); this.set(YARD, -8); this.freeze(true); p.sky.at(-46, 4.5, 0.86, 0, -16, 36); this.wide = true; let cx = -58; this.speed = this.goal = 3.5; this.cut('bridge', cx); this.along = (dt) => { cx -= dt * 0.9; this.anchor.pos.x = cx; };
    await ctx.wait(4.2); void p.g.tell('d3.view'); await ctx.wait(3.0); p.g.keep('train'); await ctx.wait(1.0);
    // closer, and down: small lights go by under the arches
    { const s = ctx.cam.shots.under; void ctx.cam.play({ ...s, look: [cx, s.look[1], s.look[2]], follow: 1, dead: [0, 0] }, 2.8); } await ctx.wait(4.6);
    // ── the open door
    this.along = () => { this.anchor.pos.x = p.cars.door.pos.x - 1.15; /* ド stands right of the notebook and the bag */ }; this.cut('door', p.cars.door.pos.x - 1.15); void ctx.wait(1.2).then(() => { if (this.on) void her.play('wave'); }); f.settle('stand'); await ctx.wait(2.0); f.look([-90, 6, 40]); await ctx.wait(2.4); her.lookAt(null);
    // ── a tunnel: only the searchlight, and what stands before it
    const T = this.tunnel, u = T.u, len = PITCH * 8; this.set({ open: TUNNEL.x + len + PITCH + 2.2, y: TUNNEL.y, z: TUNNEL.z }, 0); this.speed = this.goal = 0; this.pull = 3; this.foxAt = true; f.settle('sit'); f.body.yaw = -Math.PI / 2; f.look(null); u.y = 0; this.power = 0; for (const r of T.ribs) r.visible = true; T.shade.visible = T.tail.visible = true; T.shade.scale.set(1, 3.0, 3.0); T.tail.scale.set(1, 3.0, 3.0); let t = 0, wag = 0; const size = { k: 3.4 };
    ctx.cam.cut('tunnel'); audio.sfx('whoosh', { gain: 0.6, pitch: -5 }); this.along = (dt) => { t += dt; u.x += dt * 2.6; this.metres += dt * 4; const k = size.k, ty = TUNNEL.y + 3.1 - 4.15, sway = Math.sin(t * 5.3) * 0.02; T.shade.scale.set(1, k, k); T.shade.position.set(T.shade.position.x, ty, 0.35 + sway); wag += dt * 7; T.tail.scale.set(1, k, k); T.tail.position.set(T.tail.position.x, ty + 0.02, 0.35 + 0.24 * k + sway); T.tail.rotation.x = 0.16 * Math.sin(wag); T.ribs.forEach((r, i) => { const q = ((t * 4.2 + i * 5) % 20); r.position.x = TUNNEL.x - 13 + q; }); };
    await ctx.wait(0.7); audio.sfx('relay'); await ctx.wait(0.25); audio.sfx('light', { pitch: -6 }); this.reach = 14; void ctx.tween(0.35, (k) => { u.y = k; this.power = 0.7 * k; }); await ctx.wait(1.2); void f.do('look'); await ctx.wait(1.0); void ctx.tween(1.4, (k) => { size.k = 3.4 + 2.5 * k; }); f.settle('proud'); audio.sfx('purr', { gain: 0.3 }); await ctx.wait(2.3); await ctx.tween(0.5, (k) => { u.y = 1 - k; this.power = 0.7 * (1 - k); });
    // ── above the clouds. Stars from edge to edge, and no sound but the wheels
    for (const r of T.ribs) r.visible = false; T.shade.visible = T.tail.visible = false; this.foxAt = false; f.settle('sit'); f.body.yaw = -0.4; f.look([CLOUDS - 50, 60, -100]); audio.hush(0.15, 1.2); this.reach = 26; this.power = 1; this.set({ open: CLOUDS + 26, y: MAIN.y, z: MAIN.z }, 0); this.speed = this.goal = 2.6; this.pull = 1; p.sky.at(CLOUDS - 22, 33, 1.28, 0, -10, 60); p.steam.clear();
    let sx = CLOUDS - 2; this.cut('stars', sx); this.along = (dt) => { sx -= dt * 1.9; this.anchor.pos.x = sx; }; this.late = 5; this.lateT = -1.2; this.bowed = -1; her.settle('lookup'); await ctx.wait(4.4); void p.g.tell('d3.late'); await ctx.wait(2.8); this.along = (dt) => { const a = this.anchor.pos; a.x -= this.speed * dt; a.x += (p.cars.door.pos.x + 1.2 - a.x) * (1 - Math.exp(-dt * 0.8)); }; { const s = ctx.cam.shots.sit; void ctx.cam.play({ ...s, look: [sx - 5, s.look[1], s.look[2]], follow: 1, dead: [0, 0] }, 3.6); } await ctx.wait(5.2);
    audio.hush(1, 3);
  }

  // ───────────────────────────────────────────────────────── the top

  arrive(live: boolean): void {
    const { p, ctx } = this, e = p.engine; audio.mood(p.is('ring') ? 'ring' : 'wait'); p.up = true; p.mark('top'); p.shift = 0; p.track = UP; p.wire.hide(); this.brushed = p.g.num('brushed'); this.heap(); p.settle(); ctx.cam.floorY = 0; e.effort = 0; e.mood('hope'); e.face = 2.7; ctx.mood.set({ wind: 0.08, snowfall: 0.35 }); this.dawn(); this.beam(0); p.her.nav = ctx.nav; p.g.fox.body.nav = ctx.nav; p.her.settle('stand'); p.her.lookAt(null);
    if (live) { p.her.place([TOP.x + 1.0, 0, 3.0], 1); p.her.scarf.reset(); p.g.fox.show([TOP.x + 1.8, 0, 3.4]); p.g.fox.follow(); p.g.progress(); } p.beru.place([TOP.x - 5.5, 0, 2.7], 0.5); p.beru.settle('stand'); ctx.cam.target = p.her; ctx.cam.cut({ ...ctx.cam.shots.top!, follow: 0 }); /* (nothing left of the way up: or the heap stands half outside) */ ctx.cam.cut('top'); if (p.is('far')) this.restoreFar(); p.ring.settle();
  }
  /** The sky at the top: the last stars, and the first light behind the third mountain. */
  dawn(): void { this.p.sky.at(TOP.x - 26, 23, 0.72, 0.9, -7, 40, TOP.x + 34); }
  /** It cannot brush. But it is warm, and has a lot of breath. */
  async thaw(): Promise<void> {
    const { p, ctx } = this, e = p.engine, f = p.cars.far; e.mood('push'); audio.sfx('breathe', { gain: 0.8, pan: p.pan(e.pos.x) }); for (let i = 0; i < 9; i++) void ctx.wait(0.25 + i * 0.09).then(() => { e.chimney(v); v.y -= 0.35; p.steam.puff(v, 5.4 + (i % 3) * 0.5, -0.45 + (i % 4) * 0.2, 1.25, 2.6); });
    await ctx.wait(1.7); audio.sfx('snuff', { gain: 0.5, pan: p.pan(f.pos.x) }); fx.smoke([f.pos.x - 0.4, 1.7, 0.9], { size: 0.7, quiet: true }); await this.less(1.9);
  }
  /** Rubbing helps, too: a hand that goes to and fro over the heap. */ private rubbed = 0; private rx = 0; private ry = 0;
  private rub(): void {
    const { p, ctx } = this, i = ctx.app.input, f = p.cars.far.pos; const d = Math.abs(i.x - this.rx) + Math.abs(i.y - this.ry); this.rx = i.x; this.ry = i.y; if (!i.down || p.busy || this.brushed >= 3 || i.held < 0.1) { this.rubbed = 0; return; }
    if (!ctx.cam.project(f.x, f.y + 1.0, f.z + 0.9, spot)) return; const x = spot.x, y = spot.y; ctx.cam.project(f.x, f.y + 2.6, f.z + 0.9, spot); if (Math.hypot(i.x - x, i.y - y) > Math.abs(spot.y - y) * 1.1) return; this.rubbed += d; if (this.rubbed > 170) { this.rubbed = 0; p.tidy(); void p.run(() => this.brush()); }
  }
  /** One layer less, by whatever means. */
  private async less(at: number): Promise<void> {
    const { ctx, p } = this, f = p.cars.far, e = p.engine; this.brushed++; p.mark('brushed', this.brushed); audio.sfx('sweep'); fx.puff([f.pos.x + at - this.brushed * 0.7, 0.9, 1.1], { size: 1.3 }); await ctx.wait(0.4); const h0 = f.hood; this.heap(); const h1 = f.hood; if (h1 > 0) { f.hood = h0; void ctx.tween(0.35, (k) => { f.hood = h0 + (h1 - h0) * k; f.touch(); }); e.mood(this.brushed === 1 ? 'hope' : 'wide'); e.look(f.lamps[f.lamps.length - 1].pos); e.jolt(0.5); } if (this.brushed === 3) { /* and out of the light: there stands a word */ void p.her.walkTo([FAR_AT - 2.0, 2.4], { speed: 2.6 }).then(() => { if (!ctx.gone && !p.is('far') && !p.busy) p.her.lookAt(f.lamps[0].pos); }); audio.beat('ン'); p.g.saw('ンジャメナ', 'far'); e.mood('wide'); e.look(f.lamps[0].pos); }
  }
  /** Three strokes with the mitten, from the wrong end; then she leans on it with both hands. */
  private async brush(): Promise<void> {
    const { ctx, p } = this, f = p.cars.far; if (this.brushed < 3) { void p.her.play('reach'); await this.less(1.2); return; }
    await ctx.cutscene(async () => {
      const x1 = UP.open + PITCH / 2, h = p.her; await h.walkTo([f.pos.x + 2.05, 0, 0.35], { free: true, speed: 1.6 }); await h.turnTo(-Math.PI / 2); h.settle('holdOut'); void ctx.cam.play('end', 2.2); audio.sfx('creak'); audio.hush(0.2, 1); const x0 = f.pos.x, r = f.rolled; await ctx.tween(2.8, (k) => { f.pos.x = x0 + (x1 - x0) * k; f.rolled = r + (x1 - x0) * k; h.pos.x = f.pos.x + 2.05; h.walked += 0.012; h.gait = 0.6; }, ease.inOut); await p.bump(f, 1.2); await this.hold(); h.settle('stand'); await ctx.wait(1.9);
    }, { skip: true }); if (ctx.gone) return; p.her.settle('stand'); if (p.her.pos.z < 1.7) p.her.place([p.her.pos.x + 0.5, 0, 2.5], 0); p.mark('far'); this.restoreFar(); void ctx.wait(1.2).then(() => { if (ctx.gone) return; audio.hush(1, 2); void p.snow(); void ctx.cam.play('top', 2.0); void ctx.wait(1.6).then(() => p.g.tell('d3.far')); }); void ctx.wait(6).then(() => { if (!ctx.gone && p.up && !p.leaving) void p.ring.come(); });
  }
  /** ン and ン. */
  private async hold(): Promise<void> {
    const { ctx, p } = this, f = p.cars.far, e = p.engine; await ctx.tween(0.4, (k) => { e.joinR = k; f.joinL = k; e.touch(); f.touch(); }, ease.in); e.given = true; e.touch(); f.gild(1); f.lamps[0].lit = 1; f.touch(); audio.sfx('bell', { gain: 0.6 }); audio.beat('ン'); const s = f.lamps[0].pos; fx.sparkle([s.x, s.y, s.z + 0.1], { size: 1.0, quiet: true }); void ctx.name('ンジャメナ', [s.x, s.y, s.z], { seconds: 3.0, reach: 8 }); p.g.confirm('ンジャメナ', 'far', { at: [f.pos.x, 3, 0] }); e.mood('glad'); e.face = 1.4; for (const x of f.lamps) { x.lit = 1; x.touch(); await ctx.wait(0.12); } void ctx.tween(1.2, (k) => { f.wake = k; });
  }
  /** How much of the yellow car can be seen. */
  private heap(): void { const f = this.p.cars.far, n = this.brushed; f.hood = [1, 0.74, 0.46, 0][Math.min(3, n)]; f.lamps.forEach((l, i) => { l.ink = i >= f.lamps.length - 1 - n * 1.5 || n >= 3 ? 1 : 0; }); f.touch(); }
  private restoreFar(): void { const f = this.p.cars.far, e = this.p.engine; f.hood = 0; f.pos.x = UP.open + PITCH / 2; f.joinL = 1; e.joinR = 1; e.given = true; f.gild(1); f.wake = 1; for (const l of f.lamps) { l.lit = 1; l.ink = 1; } f.touch(); e.touch(); e.face = 1.4; e.mood('glad'); this.ctx.reveal.set(C.far, 1); }
}
export type { V3 };
