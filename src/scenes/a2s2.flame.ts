/**
 * II-2, one of the fourteen lights: deep in the big pool, too deep to reach. A click only makes it sink. It wants to be asked: whoever spells ひ, in either pool, gets a
 * small fire, as always; this one has eyes. (Only this once: later ひ is a fire again, and a sun.)
 */
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import type { EchoPool } from '../game/pool/pool';
import { lerp } from '../kit/geo';
import { WATER } from './a2s2.place';

export function flame(ctx: SceneCtx, pools: readonly EchoPool[]): void {
  const g = stage(ctx), deep = { pos: ctx.player.pos.clone().set(-1.6, WATER - 0.05, 0.4) }; let sunk = 0, down = 0, from: EchoPool | null = null;
  const f = g.flame({
    at: deep, size: 0.5, near: 1.4, veil: 0.72, light: 1.6, when: () => g.is('hand'),
    hide: (me, dt) => { down += ((sunk > 0 ? 1 : 0) - down) * Math.min(1, dt * (sunk > 0 ? 3 : 0.8)); sunk = Math.max(0, sunk - dt); deep.pos.y = WATER - 0.05 - 0.35 * down; deep.pos.x = -1.6 + 0.16 * Math.sin(ctx.time * 0.5); me.tall = 1 - 0.45 * down; me.veil = 0.72 + 0.25 * down; me.grow = Math.min(me.grow, 1 - 0.55 * down); },
    touch: (me) => { if (sunk > 1.5) return; sunk = 3.4; me.sfx('sink', { pitch: 9, gain: 0.45 }); fx.ring([deep.pos.x, WATER + 0.02, deep.pos.z], { size: 0.7, n: 3, quiet: true, color: '#dfe9f5' }); }, // too deep
    act: async (me) => {
      const p = from, w = p?.o.water ?? pools[1].o.water, x = w.at[0] + (p?.o.handAt[0] ?? 0), z = w.at[2] + (p?.o.handAt[1] ?? 0) * 0.5 + 0.3, s = Math.min(1, w.r / 2.4); me.ride(null); me.pos.set(x, w.at[1] - 0.2, z); me.veil = 1;
      w.ring(x, z, 0.8); me.sfx('rise', { pitch: 7, gain: 0.6 }); await me.tween(0.9, (k) => { me.veil = 1 - k; me.pos.y = lerp(w.at[1] - 0.2, w.at[1] + 0.55 * s + 0.1, k); me.tall = 1.35 - 0.35 * k; }, ease.out); w.ring(x, z, 0.5);
      me.look(0.8, 0.2); await me.wait(0.35); me.look(-0.8, 0.2); await me.wait(0.35); me.look(0, 0.4); await me.wait(0.3); // somebody has called
    },
  });
  for (const p of pools) { const was = p.before; p.before = async (r, a) => { if (r.kind === 'answer' && a.text === 'ひ' && !a.leaf && f.there) { from = p; await f.find(); return true; } return was?.(r, a) ?? false; }; }
}
