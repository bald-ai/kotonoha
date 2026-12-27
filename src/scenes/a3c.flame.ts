/**
 * a3c: a light beside the path (game/flame.ts; it belongs to no lantern on the mountain and is never counted). Light in the crack of one drawer out of 132, where no lamp belongs.
 */
import { ease } from '../core/ease';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import { CHESTS } from './a3c.hall';
import type { Parts, Play } from './a3c.play';

/** Which drawer: column, row, in the first chest. */
export const DRAWER = { i: 8, j: 1 } as const;
/** `open` pulls the drawer out and says where its middle is, `shut` closes it (a3c.poke.ts). */
export function drawerFlame({ g }: Parts, play: Play, open: () => Promise<V3>, shut: () => void): void {
  const c = CHESTS[0], w = (c.x1 - c.x0) / c.n, h = (c.y1 - c.y0) / c.m, x = c.x0 + (DRAWER.i + 0.5) * w, y = c.y0 + (DRAWER.j + 0.5) * h, k = Math.round((c.x1 - c.x0) / 1.25);
  g.flame({ at: [x, y + h * 0.30, c.z + 0.17], size: 0.24, near: 0.5, veil: 0.5, over: [`p:drawer0.${Math.floor(((x - c.x0) / (c.x1 - c.x0)) * k)}`], when: () => play.inside && play.is('page'),
    act: async (f) => {
      const at = await open(); f.veil = 0; await f.hop([at[0], at[1] + 0.16, at[2] - 0.05], 0.35); f.sfx('sneeze', { pitch: 10, gain: 0.5 }); fx?.dust([at[0], at[1] + 0.1, at[2]], 'ground', { size: 0.22 });
      await f.tween(0.5, (q) => { f.tall = 1 + 0.18 * Math.sin(q * 12) * (1 - q); }, ease.linear); shut();
    } });
}
