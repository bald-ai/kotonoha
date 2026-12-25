/** II-F, one of the fourteen lights: in the fire bucket on the raft, "in case it goes wrong": the last place where one would look for a flame. It holds on to the ladle, and it is dry, thank you. */
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import type { V3 } from '../kit/geo';
import { AT, DECK } from './a2f.plan';

const LADLE: V3 = [AT.raft[0] + 2.385, 0.90, AT.raft[2] + 0.93], WET = DECK + 0.33;
export function flame(ctx: SceneCtx): void {
  const g = stage(ctx); void DECK;
  g.flame({
    at: LADLE, size: 0.24, near: 0.22, light: 1.3,
    far: { foot: [34.6, -1.6, -117], top: [35.2, 9.6, -116], wide: 6 },
    act: async (f) => {
      f.ride(null); const [x, y, z] = LADLE; f.look(0, -0.9); await f.tween(0.55, (k) => { f.pos.set(x - 0.05 * k, y - (y - 0.12 - WET) * k * k, z + 0.03 * k); f.tall = 1 + 0.12 * k; }, ease.linear); // it slips
      f.sfx('snuff', { pitch: 9, gain: 0.7 }); fx.smoke([x - 0.05, WET + 0.08, z + 0.05], { n: 3, size: 0.26, quiet: true, color: '#e8eef6' }); f.lids = 1.6; const y1 = f.pos.y; // tsss
      await f.tween(0.32, (k) => { f.pos.set(x - 0.05 - 0.05 * k, y1 + 0.62 * Math.sin(k * Math.PI * 0.5), z + 0.12 * k); f.tall = 1.4 - 0.4 * k; }, ease.out); f.lids = 1; f.look(0, -1); await f.wait(0.3); f.look(0, 0.3); await f.wait(0.15);
    },
  });
}
