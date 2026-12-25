/** I-2, one of the fourteen lights: a star that stands in FRONT of the roof. It has been pretending. Caught, it slides down the tiles, trips over three gold ends and falls into her hat. */
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { lerp, type V3 } from '../kit/geo';
import { BACK, TERRACE } from './a1s2.data';

/** The front of the roof, as a1s2.place.ts builds it: v = 0 at the eave, 1 at the ridge; x in metres. */
const on = (x: number, v: number): V3 => { const u = x / 6.1; return [x * (1 - 0.13 * v * Math.abs(u)), TERRACE + 5.3 + 1.22 * v ** 1.55 + 0.68 * Math.abs(u) ** 3.2 * (1 - v * 0.55), BACK - 0.3 + lerp(2.4, 0.12, v)]; };
/** From one gold tile end to the next. */
const TILE = 12.2 / 26;
export function flame(ctx: SceneCtx, sky: () => string): void {
  const [x, y, z] = on(3.05, 0.52), put = (f: { pos: { set(x: number, y: number, z: number): unknown } }, p: V3): void => { f.pos.set(p[0], p[1] + 0.16, p[2] + 0.1); };
  stage(ctx).flame({
    at: [x, y + 0.16, z + 0.1], size: 0.28, light: 1.1, when: () => sky() === 'night' || sky() === 'both',
    act: async (f) => {
      f.look(0, 0.9); await f.wait(0.55); f.look(0, 0); await f.wait(0.25); // nobody here but us stars
      f.sfx('scrape', { pitch: 12, gain: 0.25 }); await f.tween(0.62, (k) => { put(f, on(3.05 - 0.1 * k, 0.52 * (1 - k))); f.tall = 1 - 0.3 * k; f.look(0, -k); }, ease.in);
      for (let i = 0; i < 3; i++) { const a = 2.95 - i * TILE, b = a - TILE; f.sfx('tok', { pitch: 14 + i * 2, gain: 0.5 }); fx.sparkle(on(a, 0), { size: 0.22, n: 3, quiet: true }); await f.tween(0.19, (k) => { const p = on(lerp(a, b, k), 0); put(f, [p[0], p[1] + 0.22 * Math.sin(k * Math.PI), p[2]]); f.tall = 0.8 + 0.4 * Math.sin(k * Math.PI); }, ease.linear); }
      f.look(0, -1);
    },
  });
}
