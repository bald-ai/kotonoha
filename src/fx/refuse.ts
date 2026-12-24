/** The fox is not going to be anything. It shakes the leaf off, politely; water and fire it does not find funny; for a mountain it tries. */
import type { Fox } from '../chars';
import type { SceneCtx } from '../core/scene';
import type { V3 } from '../kit/geo';
import type { Magic } from './magic';

const WET = '水雨雪氷川雫雲嵐海', HOT = '火炎光灯日', TALL = '山高大峠森';
export async function refuse(sign: string, fox: Fox, ctx: SceneCtx, m: Magic): Promise<void> {
  const p = fox.pos, over = (): V3 => [p.x, p.y + 0.55, p.z], her = ctx.player, last = [...sign].pop()!;
  if (WET.includes(last)) { m.water([p.x, p.y + 0.7, p.z], { size: 0.16, n: 5, floor: p.y }); fox.lookAt(null); await fox.shy(her); void fox.play('shake'); m.water(over(), { size: 0.2, n: 8, quiet: true, floor: p.y }); m.sound('fox', over()); await ctx.wait(1.1); } else if (HOT.includes(last)) { m.smoke(over(), { size: 0.22, n: 2 }); m.sound('light', over(), { gain: 0.5 }); await fox.shy(her); await fox.play('shiver'); } else if (TALL.includes(last)) {
    // It stands on its toes. It is a very small mountain.
    const s0 = fox.scale; fox.settle('proud'); m.sound('fox', over()); await ctx.tween(0.35, (k) => { fox.scale = s0 * (1 + 0.16 * k); }); await ctx.wait(0.9); m.puff([p.x, p.y + 0.2, p.z], { size: 0.2, n: 5 }); fox.scale = s0; fox.settle('sit'); await fox.play('cough');
  } else { m.sound('ear', over()); await fox.play('shake'); m.leaves(over(), { size: 0.22, n: 2, quiet: true, green: true, floor: p.y }); m.sound('flutter', over(), { gain: 0.5 }); await fox.play('offended'); }
  fox.lookAt(her);
}
