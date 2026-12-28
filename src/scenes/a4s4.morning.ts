/**
 * The morning after (docs/acts/a4d.md): on the shoulder of the mountain, where there was nothing on the last evening, stands a small house with its lights on, and it
 * steams. Whoever sees it can touch it; the slip of the cover has the same way in words. Only when the climb is over and the tea house is in this file.
 */
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import { TOP, type Far } from './a4s4.far';
import { calm } from './a4s4.ui';
import { snowMaterial } from './prologue.paint';
import { house, type Ends } from './prologue.set';

export class Morning {
  readonly at: V3; private readonly lamp: { power: number }; private next = 0.4; private on = 0;
  constructor(ctx: SceneCtx, far: Far) {
    const x = TOP[0] + 8.7, z = TOP[2] + 3, y = far.ground(x, z) - 1.2, a: Ends = { g: ctx.geo(171), sn: ctx.geo(172) }, W = 4.2, D = 4, WALL = 1.7, yaw = -20, c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
    house(a, { x: 0, z: 0, yaw, w: W, d: D, wall: WALL, pitch: 46 }, { seed: 41, plain: true, snow: 0.8 });
    const pane = (lx: number, ly: number, w: number, h: number): void => { a.g.box(w + 0.2, h + 0.16, 0.08, { color: '#2a2230', kind: 'wood', line: 'thin' }).move(lx, ly - 0.08, D / 2).rotY((yaw * Math.PI) / 180); a.g.box(w, h, 0.08, { color: '#ffe09a', kind: 'emissive', line: 'thin' }).move(lx, ly, D / 2 + 0.05).rotY((yaw * Math.PI) / 180); };
    pane(-0.85, 0.1, 0.9, 1.35); pane(0.85, 0.65, 1.1, 0.8); a.g.box(0.6, 1.7, 0.6, { color: '#4a3a3c', kind: 'stone', line: 'thin' }).move(1.25, WALL + 0.8, -0.6);
    for (const g of [a.g, a.sn]) for (let v = 0; v < g.nv; v++) { g.pos[v * 3] += x; g.pos[v * 3 + 1] += y; g.pos[v * 3 + 2] += z; }
    ctx.add(a.g, { shadow: false }); ctx.add(a.sn, { material: ctx.own(snowMaterial()), shadow: false });
    this.at = [x, y + 2.2, z]; this.lamp = ctx.light([x + (D / 2 + 0.8) * s, y + 1.2, z + (D / 2 + 0.8) * c], { r: 5.6, color: '#ffc46a' });
    const up: V3 = [x + 1.25, y + WALL + 2.7, z]; ctx.onUpdate((dt) => { this.lamp.power = 0.9 + 0.08 * Math.sin(ctx.time * 2.3) + 0.7 * this.on; if ((this.next -= dt) > 0) return; this.next = calm() ? 5 : 1.1; fx.smoke(up, { size: 2.4, n: 1, quiet: true, color: '#e8e4ee' }); });
  }
  /** A hand is near. */
  set near(on: boolean) { this.on = on ? 1 : 0; }
}
