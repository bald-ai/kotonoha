/** III-4: who stands where. Everybody is a LanternOne; the ones with a story get names, the rest are guests. */
import type { SceneCtx } from '../core/scene';
import type { V3 } from '../kit/geo';
import { land } from './a3s4.town';
import { C, P } from './a3s4.plan';
import { LanternOne, LOOKS, type FolkId, type LanternLook } from './a3s4.folk';
import { MOKA, onMoka, onWords, WORDSTALL } from './a3s4.town';

export type Cast = Record<FolkId, LanternOne>;
const WORD: Record<FolkId, number> = { chika: C.chika, noel: C.noel, moka: C.stand, seller: C.seller, kidA: C.kids, kidB: C.kids, kidC: C.kids, she: C.tabA, he: C.tabA, big: C.tabC, girl: C.words, boy: C.words, taro: C.taro, snowman: C.tabD };
export const on = (x: number, z: number): V3 => [x, land(x, z), z];
/** Where people belong: position and the way they look. */
export const HOME: Record<FolkId, { at: V3; yaw: number; pose: Parameters<LanternOne['settle']>[0] }> = {
  chika: { at: P.chika, yaw: -0.9, pose: 'stand' },
  noel: { at: [P.noel[0], land(P.noel[0], P.noel[2]), P.noel[2]], yaw: 2.6, pose: 'droop' },
  moka: { at: onMoka([MOKA.keeper[0], 0.1, MOKA.keeper[2]]), yaw: P.mokaYaw, pose: 'lean' },
  seller: { at: onWords([WORDSTALL.keeper[0], 0.1, WORDSTALL.keeper[2]]), yaw: P.wordsYaw, pose: 'write' },
  kidA: { at: on(P.B[0] - 0.98, P.B[2] - 0.2), yaw: 1.2, pose: 'sit' }, kidB: { at: on(P.B[0] + 0.02, P.B[2] - 0.98), yaw: 0, pose: 'sit' }, kidC: { at: on(P.B[0] + 0.98, P.B[2] - 0.16), yaw: -1.2, pose: 'sit' },
  she: { at: on(P.A[0] - 0.95, P.A[2] - 0.15), yaw: 1.0, pose: 'sit' }, he: { at: on(P.A[0] + 0.95, P.A[2] - 0.15), yaw: -1.0, pose: 'sit' },
  big: { at: on(P.C[0], P.C[2] - 1.15), yaw: 0, pose: 'sit' },
  girl: { at: on(4.6, -1.35), yaw: 0.35, pose: 'stand' }, boy: { at: on(5.75, -1.75), yaw: -0.5, pose: 'stand' },
  taro: { at: on(1.9, 1.6), yaw: -0.5, pose: 'stand' }, snowman: { at: on(P.D[0] + 0.1, P.D[2] - 0.75), yaw: -0.2, pose: 'fan' },
};
export async function makeCast(ctx: SceneCtx, only?: readonly FolkId[]): Promise<Cast> {
  const out = {} as Cast;
  for (const id of Object.keys(LOOKS) as FolkId[]) {
    if (only && !only.includes(id)) continue;
    const look: LanternLook = { ...LOOKS[id], word: WORD[id] }, who = new LanternOne(look, id), h = HOME[id];
    ctx.actor(who, h.at, h.yaw); who.settle(h.pose); out[id] = who; await ctx.breathe();
  }
  return out;
}
