/** II-3, one of the fourteen lights: in the first frame over the stage, the one that stays black. The best seat in the house. When a card is hung in front of it, it moves up to the roof, offended. */
import { Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { lerp } from '../kit/geo';

export function flame(ctx: SceneCtx, card: (i: number) => string): void {
  const g = stage(ctx), at = { pos: new Vector3() }, seen = 'tag:stage/beam0', over = [seen]; let up = card(0) ? 1 : 0;
  const seat = (k: number): void => { at.pos.set(lerp(-2.24, -4.1, k), lerp(6.47, 8.05, k) + 0.5 * Math.sin(k * Math.PI), lerp(0.45, 0.9, k)); }; seat(up);
  g.flame({
    at, over, size: 0.36, near: 0.3, light: false, when: () => g.is('open2'),
    hide: (f, dt) => { const to = card(0) ? 1 : 0; if (up !== to) { up = Math.abs(up - to) < 0.02 ? to : up + Math.sign(to - up) * dt * 1.6; seat(up); if (to && up < 0.1) f.sfx('pop', { pitch: 8, gain: 0.3 }); } over[0] = !to && up < 0.5 ? seen : ''; /* as soon as a leaf is wanted there, a click means the leaf */ if (up > 0.95) f.look(0.9, 0.5); /* it looks the other way */ },
    act: async (f) => {
      const p = f.pos; for (const s of [-1, 1, -1, 1]) { f.sfx('clap', { pitch: 14 + s, gain: 0.35 }); fx.sparkle([p.x + s * 0.22, p.y + 0.05, p.z + 0.1], { size: 0.16, n: 2, quiet: true }); f.look(s * 0.3, 0); await f.tween(0.17, (k) => { f.tall = 1 + 0.16 * Math.sin(k * Math.PI); }, ease.linear); } // bravo
      f.ride(null); const y = p.y; await f.wait(0.12); await f.tween(0.5, (k) => { f.tall = 1 - 0.4 * Math.sin(k * Math.PI); p.y = y - 0.07 * Math.sin(k * Math.PI); }, ease.linear); // and a bow
    },
  });
}
