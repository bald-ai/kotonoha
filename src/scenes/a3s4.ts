/** III-4 Say It in the Dark: the Christmas market. docs/acts/act3.md §6 and §7, docs/STORY.md. */
import type { Mesh } from 'three';
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import * as town from './a3s4.town';
import { LampLetters, Lights } from './a3s4.lamps';
import { Fir } from './a3s4.tree';
import { makeCast } from './a3s4.cast';
import { CLOSE, CloseUp } from './a3s4.close';
import { envelope } from '../lang';
import { ARCH_YAW, byArch, P, shots, SQUARE, WORDS, YARD } from './a3s4.plan';

const peaks: { mesh: Mesh | null } = { mesh: null };

export default defineScene({
  id: 'a3s4',
  title: 'Say It in the Dark',
  words: WORDS,
  base: 'manual',
  mood: { ...MOODS.snowNight, snowfall: 0.55, wind: 0.12, sunYaw: -128, sunPitch: 34, discX: 0.5, discY: 0.885, discR: 0.052, horizon: 0.5 },
  shots: { ...shots, ...CLOSE },
  spawns: { yard: { at: byArch(0.4, 6.6), yaw: 130 }, square: { at: [-8.6, 0, 3.6], yaw: 120 } },
  next: ['a4s1'],
  async build(ctx) {
    town.ground(ctx); await ctx.breathe();
    town.stalls(ctx, 6); await ctx.breathe();
    town.moka(ctx); await ctx.breathe();
    town.wordStall(ctx); await ctx.breathe();
    town.square(ctx); await ctx.breathe();
    town.arch(ctx); await ctx.breathe();
    const far = town.far(ctx); peaks.mesh = far.peaks; await ctx.breathe();
    const L = new Lights(ctx), letters = new LampLetters(ctx, 96), fir = new Fir(ctx);
    await fir.build(L, letters);
    letters.text('クリスマス', { at: town.onArch(0, 5.1, 0.24), yaw: ARCH_YAW, size: 0.92, word: 2, color: '#e0559a' });
    const close = new CloseUp(ctx, L);
    L.build();
    const cast = makeCast(ctx);
    Object.assign(window as object, { L, letters, fir, far, cast, close, envelopeOf: envelope });
    ctx.nav.area(SQUARE, town.land); ctx.nav.area(YARD, town.land);
    ctx.nav.path([byArch(0, 2), byArch(0, 0), byArch(0, -2.6), [-9.6, 0, 3.4]], 3.4);
    for (const [x, z, r] of [[P.tree[0], P.tree[2], 2.4], [P.A[0], P.A[2], 1.2], [P.B[0], P.B[2], 1.2], [P.C[0], P.C[2], 1.2], [P.D[0], P.D[2], 0.9], [P.switch[0], P.switch[2], 0.6], [P.hut[0], P.hut[2], 0.95], [P.fire[0], P.fire[2], 0.5]] as const) ctx.nav.block({ x, z, r });
  },
  async start(ctx) { await ctx.opened; },
  update(_dt, ctx) { peaks.mesh!.visible = ctx.cam.fwd.y > -0.2; },
});
