/**
 * III-D: the way up. The train goes out over the viaduct, through a tunnel, above the clouds, to a place where there is nothing but a buffer, a lamp and snow.
 * There stands somebody under a heap, who begins with ン.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { C, PITCH, TOP } from './a3d.plan';
import { FAR_AT, UP, type Play } from './a3d.play';

const v = new Vector3();
export class Ride {
  brushed = 0; private readonly ctx: SceneCtx;
  constructor(readonly p: Play) {
    this.ctx = p.ctx; const { ctx } = this, far = p.cars.far;
    ctx.interact({ id: 'heap', at: { pos: far.pos }, lift: 0.9, r: 1.5, stand: [FAR_AT + 0.2, 2.3], when: () => p.up && !p.is('far') && !p.busy, use: () => p.run(() => this.brush()) });
    p.g.hint({ id: 'far', about: { verb: 'brush and push', needs: 'ン at the end of the engine', kanji: '', funny: 'a family that has never seen snow' }, open: () => p.up && !p.is('far'), look: () => ({ at: { pos: far.pos, lift: 1 }, thing: 'heap of snow on the track' }), show: () => p.run(() => this.brush()) });
    p.g.hint({ id: 'out', open: () => p.up && p.is('far'), look: () => ({ at: [TOP.x + 9.5, 0.6, 3], thing: 'white path' }), show: () => { void p.her.walkTo([TOP.x + 10.8, 3]); } });
  }
  /** The beam of the searchlight, 0..1. */
  beam(_k: number): void { /* later */ }
  update(_dt: number): void { void v; }

  async go(): Promise<void> {
    const { p, ctx } = this, e = p.engine; await ctx.cutscene(async () => {
      e.face = 0; e.mood('push'); e.effort = 1; audio.sfx('honk'); await ctx.tween(3, (k) => { p.shift = -9 * k; }, ease.in); ctx.cam.cut('bridge'); await ctx.tween(11, (k) => { p.shift = -9 - 44 * k; }, ease.linear); void p.g.tell('d3.view'); p.g.keep('train', 'pic.d3train'); await ctx.wait(1); void p.g.tell('d3.late');
    }, { skip: true }); this.arrive(true);
  }
  /** The top. */
  arrive(live: boolean): void {
    const { p, ctx } = this, e = p.engine; p.up = true; p.mark('top'); p.shift = 0; p.track = UP; p.wire.hide(); this.brushed = p.g.num('brushed'); this.heap(); p.update(0); ctx.cam.floorY = 0; e.effort = 0; e.mood('hope'); e.face = 2.7; p.her.settle('stand'); if (live) { p.her.place([TOP.x + 1.0, 0, 3.0], 1); p.g.fox.show([TOP.x + 1.8, 0, 3.4]); p.g.fox.follow(); } p.beru.place([TOP.x - 3.4, 0, 2.6], 0.6); ctx.cam.cut('top'); if (p.is('far')) this.restoreFar();
  }
  /** Three strokes with the mitten, from the wrong end; then she leans on it with both hands. */
  private async brush(): Promise<void> {
    const { ctx, p } = this, f = p.cars.far, e = p.engine; if (this.brushed < 3) { void p.her.play('reach'); this.brushed++; p.mark('brushed', this.brushed); audio.sfx('sweep'); fx.puff([f.pos.x + 1.2 - this.brushed * 0.7, 0.9, 1.1], { size: 1.3 }); await ctx.wait(0.5); this.heap(); if (this.brushed === 3) { audio.beat('ン'); p.g.saw('ンジャメナ', 'far'); e.mood('wide'); e.look(f.lamps[0].pos); } return; }
    await ctx.cutscene(async () => {
      const x1 = UP.open + PITCH / 2, h = p.her; await h.walkTo([f.pos.x + 2.05, 0, 0.35], { free: true, speed: 1.6 }); await h.turnTo(-Math.PI / 2); h.settle('holdOut'); void ctx.cam.play('end', 2.2); audio.sfx('creak'); audio.hush(0.2, 1); const x0 = f.pos.x, r = f.rolled; await ctx.tween(3.2, (k) => { f.pos.x = x0 + (x1 - x0) * k; f.rolled = r + (x1 - x0) * k; h.pos.x = f.pos.x + 2.05; h.walked += 0.012; h.gait = 0.6; }, ease.inOut); await p.bump(f, 1.2); await this.hold(); h.settle('stand'); await ctx.wait(5); audio.hush(1, 2); await p.g.tell('d3.far');
    }, { skip: true }); p.mark('far'); this.restoreFar(); void ctx.cam.play('top', 2.0);
  }
  /** ン and ン. */
  private async hold(): Promise<void> {
    const { ctx, p } = this, f = p.cars.far, e = p.engine; await ctx.tween(0.4, (k) => { e.joinR = k; f.joinL = k; e.touch(); f.touch(); }, ease.in); e.given = true; e.touch(); f.gild(1); f.lamps[0].lit = 1; f.touch(); audio.sfx('bell', { gain: 0.6 }); audio.beat('ン'); const s = f.lamps[0].pos; fx.sparkle([s.x, s.y, s.z + 0.1], { size: 1.0, quiet: true }); void ctx.name('ンジャメナ', [s.x, s.y, s.z], { seconds: 3.0, reach: 8 }); p.g.confirm('ンジャメナ', 'far', { at: [f.pos.x, 3, 0] }); e.mood('glad'); e.face = 1.4; for (const x of f.lamps) { x.lit = 1; x.touch(); await ctx.wait(0.2); } void ctx.tween(1.2, (k) => { f.wake = k; });
  }
  /** How much of the yellow car can be seen. */
  private heap(): void { const f = this.p.cars.far, n = this.brushed; f.hood = n >= 3 ? 0 : 1; f.lamps.forEach((l, i) => { l.ink = i >= f.lamps.length - 1 - n * 1.5 || n >= 3 ? 1 : 0; }); f.touch(); }
  private restoreFar(): void { const f = this.p.cars.far, e = this.p.engine; f.hood = 0; f.pos.x = UP.open + PITCH / 2; f.joinL = 1; e.joinR = 1; e.given = true; f.gild(1); f.wake = 1; for (const l of f.lamps) { l.lit = 1; l.ink = 1; } f.touch(); e.touch(); e.face = 1.4; e.mood('glad'); this.ctx.reveal.set(C.far, 1); }
}
