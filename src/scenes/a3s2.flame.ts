/** III-2, one of the fourteen lights: in the lens on the back of the turtle. She is still good for one picture; this time the flash does not go out. */
import { Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import type { Turtle } from './a3s2.turtle';

const LENS = [0, 0.475, 0.09] as const;
export function flame(ctx: SceneCtx, kame: Turtle, free: () => boolean): void {
  const g = stage(ctx), v = new Vector3(), at = { get pos(): Vector3 { return kame.body.point('lens', LENS, v); } };
  g.flame({
    at, size: 0.17, near: 0.12, light: 1.0, over: ['kame'], when: () => kame.visible && kame.pos.y > -5 && free(),
    act: async (f) => {
      const her = ctx.player as { play?(a: string): Promise<void> } & typeof ctx.player; kame.stop(); await Promise.race([kame.turnTo(her), f.wait(0.7)]); void her.play?.('wave'); void kame.play('flash'); f.sfx('tick', { gain: 0.6 }); await f.wait(0.45);
      f.sfx('switch', { pitch: 6 }); const p = f.pos; fx.rays([p.x, p.y + 0.1, p.z + 0.1], { size: 0.9, quiet: true }); fx.sparkle([p.x, p.y + 0.1, p.z], { size: 0.6, n: 7, quiet: true }); await f.tween(0.5, (k) => { f.glow = 1 + 1.1 * (1 - k); f.tall = 1 + 0.35 * (1 - k); }, ease.out); // and it stays on
      void kame.play('blink'); f.look(0, 0.8); await f.wait(0.55);
    },
  });
}
