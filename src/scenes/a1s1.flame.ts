/** I-1, the first of the fourteen lights: under the moss of the small stone, when he sits on the third milestone. The moss glows like a lampshade. He had kept it warm. */
import { Vector3 } from 'three';
import type { SmallStone } from '../chars/stone';
import type { SceneCtx } from '../core/scene';
import { stage } from '../game';
import { SEAT } from './a1s1.flow';

const UNDER = [0.075, 0.300, 0.115] as const, BALD = [0.015, 0.415, 0.02] as const;
export function flame(ctx: SceneCtx, small: SmallStone): void {
  const g = stage(ctx), v = new Vector3(), on = (joint: 'hat' | 'head', at: typeof UNDER | typeof BALD) => ({ get pos(): Vector3 { return small.body.point(joint, at, v); } });
  g.flame({
    at: on('hat', UNDER), size: 0.17, near: 0.12, light: false, over: ['small'],
    when: () => g.is('whole') && Math.abs(small.pos.x - SEAT.mile[0]) < 0.3 && Math.abs(small.pos.z - SEAT.mile[2]) < 0.3,
    far: { foot: [-11.2, 18.4, -190], top: [-11.4, 33.4, -190], wide: -5.2 }, // (above the maples on the cliff)
    act: async (f) => {
      small.lookAt(null); void small.play('moss'); f.sfx('leaf', { gain: 0.5, pitch: 3 }); await f.wait(0.3);
      f.ride(on('head', BALD)); f.look(0, -0.4); f.sfx('say', { who: 'stone', pitch: 5, gain: 0.5 }); await f.wait(0.75); f.look(0.6, 0.6); await f.wait(0.35);
    },
  });
}
