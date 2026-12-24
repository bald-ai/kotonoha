/**
 * III-D: what happens when two signs are not the same. Every car says no in its own way, about a second and a half long, and then it goes home. Nobody is
 * sad about it. (Only the engine is, but that is another story.)
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { fx } from '../fx';
import type { Lamp, LampLetters } from '../game/lamps';
import { curve, Geo, noise2, type V3 } from '../kit/geo';
import type { Car } from './a3d.car';
import { DECK } from './a3d.cars';
import { C, MAIN } from './a3d.plan';
import type { CarId } from './a3d.rule';

export class Wrong {
  private readonly wave: Mesh; private readonly drops: Mesh[] = []; private readonly roll: Mesh; private readonly lolly: Mesh; /** Soup stands frozen over the buffer for the rest of the evening. */ frozen = false;
  constructor(readonly ctx: SceneCtx, readonly letters: LampLetters, readonly say: (car: Car, text: string, romaji: string) => Promise<void>, readonly pan: (x: number) => number) {
    // a wave of soup, frozen before it lands
    const g = new Geo(41); g.paint({ word: 63, color: '#cf7d30', kind: 'emissive', line: 'bold' }); g.sheet(18, 9, (u, v) => { const a = u * Math.PI * 1.25, r = 0.62 - 0.30 * u, x = 0.35 - Math.cos(a) * r - u * 0.4, y = Math.sin(a) * r * 1.15 + 0.08, z = (v - 0.5) * (1.1 - u * 0.5); return [x, Math.max(0, y) + 0.05 * noise2(u * 9, v * 7) * (1 + u), z + 0.06 * Math.sin(u * 14)]; }, { double: true }).smooth(60); for (const [x, y, z, s] of [[-0.62, 0.30, 0.2, 0.09], [-0.78, 0.12, -0.1, 0.06], [-0.5, 0.52, -0.2, 0.07], [-0.86, 0.34, 0.05, 0.045]] as const) g.sphere(s, { seg: 8 }).scale(1, 1.3, 1).move(x, y, z); for (const [x, z] of [[-0.45, 0.35], [-0.3, 0.1], [-0.6, -0.1]] as const) g.cone(0.03, 0.22, { sides: 5 }).rotX(Math.PI).move(x, 0.12, z);
    this.wave = ctx.prop(g, { shadow: false }); this.wave.visible = false;
    for (let i = 0; i < 2; i++) { const d = new Geo(42 + i); d.paint({ word: 63, color: INK.sumi, kind: 'ink' }); d.sphere(0.05, { seg: 8 }).scale(0.8, 1.25, 0.6); const m = ctx.prop(d, { shadow: false }); m.visible = false; this.drops.push(m); }
    const p = new Geo(45); p.paint({ word: 63, color: Q.gofun, kind: 'paper', line: 'normal' }); p.sheet(24, 2, (u, v) => { const x = -u * 2.2; return [x, 0.06 * Math.sin(u * 13) * (1 - u) + (u > 0.94 ? -0.05 : 0), (v - 0.5) * 0.22]; }, { double: true }); this.roll = ctx.prop(p, { shadow: false }); this.roll.visible = false;
    const c = new Geo(46); c.paint({ word: C.ice }); c.tube(curve([[-0.05, 0.02, 0], [0, -0.02, 0.006], [0.05, 0.02, 0]], 5), 0.01, { sides: 4, color: INK.sumi, kind: 'ink' }); this.lolly = ctx.prop(c, { shadow: false }); this.lolly.visible = false;
  }
  /** The two lamps look at each other and shake. */
  private shake(a: Lamp, b: Lamp): Promise<void> { return this.ctx.tween(0.6, (k) => { a.roll = Math.sin(k * 26) * 0.17 * (1 - k); b.roll = -a.roll; a.touch(); b.touch(); }, ease.linear).then(() => { a.roll = b.roll = 0; a.touch(); b.touch(); }); }

  async play(id: CarId, c: Car, end: Lamp, sign: string): Promise<void> {
    const { ctx } = this, x = MAIN.open, y = MAIN.y, z = MAIN.z + 0.9, a = c.lamps[0], pan = this.pan(x); audio.sfx('boing', { pan }); fx.rays([x, y + 0.75, z + 0.2], { size: 0.45, n: 7, quiet: true }); void this.shake(a, end); await ctx.wait(0.35);
    switch (id) {
      case 'door': {
        if (sign === 'ト') { // nearly. The two drops fall off, and then it would be right; it notices, and climbs back into them
          const [x0, y0, z0] = [a.pos.x + 0.15, a.pos.y + 0.12, a.pos.z + 0.12]; this.drops.forEach((d, i) => { d.position.set(x0 + i * 0.07, y0 - i * 0.02, z0); d.visible = true; }); this.letters.setChar(a, 'ト'); await ctx.tween(0.5, (k) => { this.drops.forEach((d, i) => { d.position.y = y0 - (k * (1.1 + i * 0.15)) ** 2; d.position.x = x0 + i * 0.07 + k * 0.1; }); }, ease.linear); audio.sfx('plip', { pan }); audio.sfx('plip', { pan, delay: 0.09, pitch: 3 });
          await ctx.wait(0.45); this.letters.setChar(a, 'ド'); for (const d of this.drops) d.visible = false; audio.sfx('pop', { pan, pitch: 5 });
        }
        audio.sfx('creak', { pan }); c.wake = 1; await ctx.tween(0.35, (k) => { c.k.a = k; }, ease.out); await this.say(c, 'アレ？', 'are?'); c.wake = 0; await ctx.tween(0.18, (k) => { c.k.a = 1 - k; }, ease.in); audio.sfx('thud', { pan, gain: 0.7 }); c.jolt(1.2); break;
      }
      case 'toilet': { audio.sfx('knock', { pan }); await this.say(c, 'コンコン', 'konkon'); const p = c.pos; this.roll.visible = true; this.roll.position.set(p.x - 0.98, p.y + DECK + 0.62, p.z + 0.42); audio.sfx('page', { pan }); await ctx.tween(0.6, (k) => { this.roll.scale.set(Math.max(0.01, k), 1, 1); this.roll.rotation.z = -0.5 * k + 0.2; }, ease.out); await ctx.tween(0.35, (k) => { this.roll.scale.x = Math.max(0.01, 1 - k); }, ease.in); this.roll.visible = false; break; }
      case 'record': { c.wake = 0.6; for (let i = 0; i < 3; i++) { audio.beat('レ', 0.6, pan); audio.beat('コ', 0.6, pan, 0.12); audio.sfx('scrape', { pan, gain: 0.35, pitch: 7, delay: 0.22 }); fx.note([c.pos.x + 0.9, c.pos.y + 2.6, c.pos.z + 0.4], i, { quiet: true, size: 0.3 }); await ctx.tween(0.36, (k) => { c.k.b = k < 0.6 ? k * 0.4 : 0; }, ease.linear); } c.k.b = 0; c.wake = 0; break; }
      case 'ice': { // the hat goes up, the lolly sways, and a very small landslide of crushed ice
        audio.sfx('glass', { pan, gain: 0.5 }); c.jolt(2.2); void ctx.tween(0.7, (k) => { c.k.c = Math.sin(k * Math.PI) * 4; }, ease.linear); c.wake = 1; fx.puff([x - 0.1, y + 0.9, z], { size: 0.8, quiet: true }); await ctx.wait(1.0); c.wake = 0; break; }
      case 'soup': {
        audio.sfx('splash', { pan }); c.jolt(2.6); const w = this.wave; w.visible = true; w.position.set(x + 0.15, y + 0.62, z - 0.55); await ctx.tween(0.32, (k) => { w.scale.set(k, k, k); w.rotation.z = (1 - k) * -0.7; }, ease.out); audio.sfx('freeze', { pan }); fx.sparkle([x - 0.4, y + 1.1, z], { size: 0.8, n: 9, quiet: true }); await ctx.wait(0.9);
        // it stands there as a sculpture: the stationmaster will put it on the platform
        const from = w.position.clone(); audio.sfx('tok', { pan }); await ctx.tween(0.5, (k) => { w.position.set(from.x + (9.9 - from.x) * k, from.y + (-0.72 - from.y) * k + Math.sin(k * Math.PI) * 1.3, from.z + (8.6 - from.z) * k); }, ease.inOut); audio.sfx('thud', { gain: 0.5 }); this.frozen = true; break; }
      case 'pudding': { for (let i = 0; i < 4; i++) { c.jolt(2.6 - i * 0.5); audio.sfx('boing', { pan, pitch: 5 + i * 2, gain: 0.35 - i * 0.06 }); await ctx.wait(0.32); } break; }
      case 'start': { // it has gone before anybody waved
        audio.sfx('lever', { pan }); await ctx.tween(0.2, (k) => { c.k.a = k; }, ease.out); audio.sfx('honk', { pan, gain: 0.4, pitch: 6 }); await ctx.wait(0.45); audio.sfx('lever', { pan, pitch: -4 }); await ctx.tween(0.35, (k) => { c.k.a = 1 - k; }); break; }
      default: await ctx.wait(0.6);
    }
    c.k.c = id === 'pudding' ? c.k.c : 0;
  }
}
export type { V3 };
