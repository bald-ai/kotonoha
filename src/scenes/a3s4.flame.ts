/** III-4, the last of the fourteen lights: under the hat of the snowman. That is why he drips. He lifts his hat, very relieved: it had been much too warm. */
import { Vector3 } from 'three';
import type { LanternOne } from '../chars/lantern';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';

const BRIM = [0.02, 0.945, 0.135] as const, BALD = [0, 0.985, 0.03] as const;
export function flame(ctx: SceneCtx, snowman: LanternOne): void {
  const g = stage(ctx), v = new Vector3(), at = (p: typeof BRIM | typeof BALD, j: 'hat' | 'head') => ({ get pos(): Vector3 { return snowman.body.point(j, p, v); } }), hat = at(BRIM, 'hat'); let drop = 1;
  g.flame({
    at: hat, size: 0.25, near: 0.2, light: 0.75, when: () => snowman.visible,
    hide: (f, dt) => { if ((drop -= dt) < 0) { drop = 2.4 + (ctx.time % 1) * 1.6; const s = drop > 3.2 ? 0.16 : -0.15; fx.drip([f.pos.x + s, f.pos.y - 0.12, f.pos.z + 0.05], { size: 0.035, color: '#a9d3ec', floor: snowman.pos.y + 0.5, quiet: true }); } },
    act: async (f) => {
      f.sfx('melt', { pitch: 6, gain: 0.4 }); void snowman.play('hatoff'); await f.wait(0.28); f.ride(at(BALD, 'head')); f.look(0, -0.5); await f.wait(0.2);
      const p = f.pos; fx.smoke([p.x + 0.1, p.y + 0.1, p.z], { n: 3, size: 0.4, quiet: true, color: '#f4f6fb' }); f.sfx('breathe', { pitch: 5, gain: 0.6 }); await f.wait(0.75); f.look(0, 0.6); await f.tween(0.25, (k) => { f.tall = 1 + 0.2 * Math.sin(k * Math.PI); }, ease.linear); await f.wait(0.25);
    },
  });
}
