/**
 * II-E, one more light beside the path (no lantern on the mountain is missing it). Under the house hang two lanterns, and there is no current yet. One of them burns.
 * It has made itself useful, and hopes that nobody asks how.
 */
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { lean, UNDER } from './a2e.plan';

export function flame(ctx: SceneCtx): void {
  const g = stage(ctx), X = lean(UNDER[1], 2.42), Y = 2.40, Z = 1.32;
  g.flame({
    at: [X, Y, Z], size: 0.26, near: 0.32, veil: 0.8, light: 1.1, when: () => g.is('calm'),
    act: async (f) => {
      f.ride(null); f.look(-1, 0); await f.wait(0.35); f.look(1, 0); await f.wait(0.35); f.look(0, 0.2); f.sfx('switch', { pitch: 7, gain: 0.5 }); // a lamp. Just a lamp
      await f.tween(0.18, (k) => { f.tall = 1 - 0.35 * k; }, ease.out); await f.wait(0.45); f.sfx('switch', { pitch: 5, gain: 0.5 }); await f.tween(0.18, (k) => { f.tall = 0.65 + 0.45 * k; }, ease.out); await f.wait(0.3); // on, off, on: is that enough?
      f.veil = 0; f.sfx('pop', { pitch: 6 }); fx.sparkle([X, Y, Z + 0.3], { n: 5, size: 0.4, quiet: true }); await f.tween(0.5, (k) => { f.pos.set(X - 0.35 * k, Y - 0.55 * k + 0.5 * Math.sin(k * Math.PI), Z + 0.7 * k); f.tall = 1.1; }, ease.linear); f.look(0, -0.6); await f.wait(0.25);
    },
  });
}
