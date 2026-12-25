/**
 * The fourteen lights (docs/design/fourteen-lights.md). In the first minute fourteen lanterns on the way up go out, from the summit down to her. Their flames ran
 * away and hid, one in each place from I-1 to III-4. This file: which lantern belongs to which place, and which of them burn again. No picture here, no count shown
 * anywhere, and nothing that waits for any of it.
 *
 *   flames.lit('a2s1')      has she found the one in this place?          flames.burns(8)     does the lantern of this number burn? (0 = summit)
 *   flames.white(been)      the lowest place she has been to whose lantern is still white paper, or null (the mountain page: Karel stands beside it)
 *
 * What lives in the world is flame.ts: g.flame({ … }).
 */
import { audio } from '../audio/index.ts';
import { store } from '../core/store';

/** The way up. The first place is the lowest lantern, the one she stood under; the last one is the star on the summit. */
export const WAY = ['a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a3s1', 'a3s2', 'a3s3', 'a3s4'] as const;
export const N = WAY.length;
/** Which lantern of lampSpots() (prologue.set.ts: 0 = summit, 13 = the last one before her) belongs to a place. -1: none, a long way round has only a light beside the path. */
export const lampOf = (place: string): number => { const i = (WAY as readonly string[]).indexOf(place); return i < 0 ? -1 : N - 1 - i; };
export const placeOf = (lamp: number): string => WAY[N - 1 - lamp];
const key = (place: string): string => `flame.${place}`;

export const flames = {
  lit: (place: string): boolean => store.is(key(place)),
  burns: (lamp: number): boolean => store.is(key(placeOf(lamp))),
  light(place: string): void { store.set(key(place)); store.save(); },
  /** Every lantern on the way. */
  get all(): boolean { for (const p of WAY) if (!store.is(key(p))) return false; return true; },
  get any(): boolean { for (const p of WAY) if (store.is(key(p))) return true; return false; },
  white(been: readonly string[]): string | null { for (const p of WAY) if (been.includes(p) && !store.is(key(p))) return p; return null; },
  /** The notes of all that burn, in their order; the new one a little louder (audio/cues.ts FLAMES: together the first two lines of the letter). */
  sing(now: string): void { const n = (WAY as readonly string[]).indexOf(now); if (n < 0) return; let mask = 0; for (let i = 0; i < N; i++) if (store.is(key(WAY[i]))) mask |= 1 << i; audio.flames(mask, n); },
};
