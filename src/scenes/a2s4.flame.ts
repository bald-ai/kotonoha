/** II-4, one of the fourteen lights: one egg in the second nest glows from inside. The hen sits down on it. She looks at her. She stands up again, and it is out of its shell, with half of it on its head. */
import type { Mesh } from 'three';
import type { Hen } from '../chars';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { stage } from '../game';
import { CH_ALWAYS, type V3 } from '../kit/geo';
import { AT, G } from './a2s4.plan';

export function flame(ctx: SceneCtx, hen: Hen, state: () => number): void {
  // one egg that nobody has counted, at the front in the second nest
  const g = stage(ctx), E0: V3 = [AT.nest2[0] + 0.24, AT.nest2[1] + 0.34, AT.nest2[2] + 0.44], half = (up: boolean): Mesh => {
    const q = ctx.geo(up ? 971 : 972), N = 13; // broken in a zigzag
    q.sheet(N * 2, 5, (u, w) => { const a = u * Math.PI * 2, e = 0.028 * (Math.round(u * N * 2) % 2 ? 1 : -1), y = up ? 0.02 + e + (0.19 - 0.02 - e) * w : 0.02 + e - (0.17 + 0.02 + e) * w, r = 0.137 * Math.sqrt(Math.max(0, 1 - (y / (up ? 0.19 : 0.172)) ** 2)) * (y > 0 ? 1 - y * 0.9 : 1); return [Math.cos(a) * r, y, -Math.sin(a) * r]; }, { closedU: true, color: '#fffaf0', kind: 'paper', word: CH_ALWAYS, double: true });
    const m = ctx.prop(q, { shadow: false }); m.visible = false; return m;
  };
  const cap = half(true), cup = half(false), shell = ctx.geo(973); shell.sphere(0.137, { seg: 14, kind: 'paper', color: '#fffaf0', word: CH_ALWAYS }).warp((p) => { p[1] *= 1.28 * (1 + 0.10 * (p[1] > 0 ? 1 : 0)); const q = p[1] > 0 ? 1 - p[1] * 0.9 : 1; p[0] *= q; p[2] *= q; });
  const egg = ctx.prop(shell, { shadow: false }); egg.visible = false; egg.position.set(...E0); egg.rotation.set(0.3, 0, -0.2);
  const f = g.flame({
    at: E0, size: 0.24, near: 0.3, veil: 0.82, light: 1.1, over: ['hen:1'], when: () => g.is('sung') && state() > 3, hide: () => { egg.visible = true; },
    act: async (me) => {
      const e = egg.position.clone(), E: V3 = [e.x, e.y, e.z], her = ctx.player; me.ride(null); hen.lookAt([E[0], E[1], E[2]]); await me.wait(0.3);
      hen.settle('sit'); me.sfx('wings', { pitch: 3, gain: 0.35 }); await me.tween(0.35, (k) => { me.glow = 1 - 0.65 * k; }, ease.soft); hen.lookAt(her); await me.wait(1.0); // there is nothing here
      await me.tween(0.3, (k) => { me.glow = 0.35 + 0.65 * k; }); hen.lookAt([E[0], E[1], E[2]]); hen.settle('stand'); void hen.play('startle'); me.sfx('crow', { pitch: 7, gain: 0.35 });
      egg.visible = false; cup.position.copy(e); cup.visible = cap.visible = true; me.veil = 0; me.sfx('crack', { pitch: 9, gain: 0.5 }); const off = ctx.onUpdate(() => { if (me.mode === 'gone') return; cap.position.set(me.pos.x + 0.012, me.pos.y + 0.03 + 0.07 * me.tall, me.pos.z + 0.02); cap.rotation.set(0.12, 0, 0.22); cap.scale.setScalar(1.05); });
      const y = e.y; await me.tween(0.4, (k) => { me.pos.set(E[0], y + 0.20 * k, E[2]); me.tall = 0.7 + 0.3 * k; }, ease.back); me.look(-0.4, 0.4); await me.wait(0.4); hen.lookAt(null);
      // the shell stays on its head as far as her hat, and then it falls off
      void ctx.until(() => me.mode === 'gone' || me.pos.y > her.pos.y + 1.75).then(async () => { off(); const x = cap.position.x, z = cap.position.z, y0 = cap.position.y, y1 = Math.max(G, her.pos.y) + 0.04; await ctx.tween(0.55, (k) => { cap.position.set(x + 0.45 * k, y0 + (y1 - y0) * k * k + 0.25 * Math.sin(k * Math.PI), z + 0.25 * k); cap.rotation.z = 0.22 - 6.1 * k; }, ease.linear); me.sfx('tok', { pitch: 12, gain: 0.35 }); await ctx.wait(7); await ctx.tween(0.5, (k) => { cap.scale.setScalar(Math.max(0.001, 1 - k)); }); cap.visible = false; });
    },
  }); void f;
}
