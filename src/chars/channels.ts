/**
 * Reveal channels that belong to people, not to places. Scenes hand out 1, 2, 3 … for their words; these sit at the top end.
 *
 * The courier is blank paper. 人 gives her skin (I-1), あなた her cheeks (Act II), her own name everything else (III-4).
 * The fox is blank until its tag is hung (IV-3). Because they are ordinary channels, colour floods over her like over a hillside:
 *
 *   await courier.gain('skin');              // flood from where she stands, remembered in the save
 *   dress(ctx.reveal);                       // Performer does this for you on every scene change
 */
import type { V3 } from '../kit/geo';
import type { Reveal } from '../core/reveal';
import { store } from '../core/store';

export const CH = { skin: 57, cheeks: 58, dress: 59, fox: 60 } as const;
export type Part = keyof typeof CH;
/** Order in which she (and at the very end the fox) is given back. */
export const PARTS: readonly Part[] = ['skin', 'cheeks', 'dress', 'fox'];

export const has = (p: Part): boolean => store.is(`her.${p}`);
/** Put the channels of a fresh scene into the state of the story. */
export function dress(r: Reveal): void { for (const p of PARTS) r.set(CH[p], has(p) ? 1 : 0); }
/** She has been given this part: flood it from `at`, and remember it. */
export function gain(r: Reveal, p: Part, at: V3, seconds = 1.6): Promise<void> {
  store.set(`her.${p}`);
  return r.flood(CH[p], at, { seconds, reach: 3.2 });
}
