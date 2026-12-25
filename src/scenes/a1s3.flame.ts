/** I-3, one of the fourteen lights: on the breath of the sleeping hill, up a little, down a little. The hill sneezes in its sleep, and out it comes, sitting in a ring of smoke. */
import { Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { clamp } from '../kit/geo';
import type { Grove } from './a1s3.world';

export function flame(ctx: SceneCtx, v: Grove): void {
  const g = stage(ctx), { hill } = v, at = { pos: new Vector3() }, c = new Vector3(); let low = 1e9, up = 0;
  g.flame({
    at, size: 0.3, near: 0.35, light: false, over: ['hill'], when: () => g.is('mori'),
    // the crater rises by a hand when it breathes in: that carries it
    hide: (_f, dt) => { hill.crater(c); if (Math.abs(c.y - low) > 0.5) low = c.y; low = Math.min(low + dt * 0.002, c.y); up += (clamp((c.y - low) / 0.07, 0, 1) - up) * Math.min(1, dt * 2.2); at.pos.set(c.x + 0.10 * Math.sin(ctx.time * 0.9), c.y + 0.12 + 0.42 * up, c.z + 0.05); },
    act: async (f) => {
      f.ride(null); void hill.play('dream'); f.sfx('breathe', { pitch: -8, gain: 0.6 }); await f.tween(0.75, (k) => { f.pos.y -= 0.004 * k; f.tall = 1 - 0.25 * k; }, ease.in); // it breathes in, and in
      hill.crater(c); f.sfx('sneeze', { pitch: -9, gain: 0.8 }); fx.puff([c.x, c.y + 0.25, c.z], { size: 0.5, n: 7, quiet: true, up: 1.4 }); const ring = v.breath.ring; v.breath.ring = 1.2;
      const x = f.pos.x, y = c.y + 0.2, z = c.z; await f.tween(1.35, (k) => { const s = Math.sin(k * 7.5) * 0.34 * (1 - k * 0.4); f.pos.set(x + s + 2.4 * k, y + 0.75 * Math.sin(k * Math.PI) + 0.2 * k, z + 1.2 * k); f.look(Math.sign(Math.cos(k * 7.5)) * 0.6, 0.2); f.tall = 1.1; }, ease.linear); v.breath.ring = ring; // (forward and over the wood, not up: the crater is close to the upper edge of the picture)
    },
  });
}
