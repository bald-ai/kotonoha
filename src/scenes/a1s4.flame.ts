/** I-4, one of the fourteen lights: one persimmon on the tree beside the bath house shines from inside. It hops onto the thatch, rolls down the roof, to her boots, opens, and out it steps. */
import type { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { CH_ALWAYS, lerp, type V3 } from '../kit/geo';

const AT: V3 = [14.2, 4.15, 1.4];
/** The tree stands behind the bath house (a1s4.plan.ts AT.bath, turned by -0.24; its roof is in kit/arch): x along the ridge, z towards us. */
const HOUSE = [12.4, 4.1] as const, SIN = Math.sin(-0.24), COS = Math.cos(-0.24), by = (x: number, y: number, z: number): V3 => [HOUSE[0] + x * COS + z * SIN, y, HOUSE[1] - x * SIN + z * COS], roof = (z: number): number => 2.12 + 0.85 * Math.pow(Math.max(0, 1 - Math.abs(z) / 1.6), 1.2);
export function flame(ctx: SceneCtx): void {
  const g = stage(ctx), half = (s: 1 | -1): Mesh => { const q = ctx.geo(940 + s), on = { word: CH_ALWAYS, kind: 'matte' } as const; q.sphere(0.15, { seg: 14, color: '#f08a34', ...on }).warp((p) => { p[1] *= 0.86; if (p[0] * s < 0) p[0] = 0; }); if (s > 0) q.ico(0.07, 1, { color: '#5e7a45', line: 'thin', ...on }).scale(1.2, 0.28, 1.2).move(0, 0.125, 0); const m = ctx.prop(q, { shadow: false }); m.position.set(...AT); return m; };
  const two = [half(1), half(-1)], show = (on: boolean): void => { for (const m of two) if (m.visible !== on) m.visible = on; }; show(false);
  g.flame({
    at: AT, size: 0.24, near: 0.4, veil: 0.8, light: false, over: ['persimmon'], when: () => g.is('ploughed'), hide: () => show(true),
    far: { foot: [-10.3, 4, -80], top: [-9.4, 16.6, -94.4], wide: 5 },
    act: async (f) => {
      const her = ctx.player.pos, dx = her.x - HOUSE[0], dz = her.z - HOUSE[1], front = dx * SIN + dz * COS > 1.5 || Math.abs(dx * COS - dz * SIN) > 2.7, seen = front && Math.hypot(her.x - AT[0], her.z - AT[2]) < 11, land = (seen ? her.y : 0) + 0.13; // (behind the house nobody would see it)
      const put = (q: V3, rx: number, rz: number): void => { for (const m of two) { m.position.set(...q); m.rotation.set(rx, 0, rz); } f.pos.set(...q); }, top = by(0.1, roof(0.35), 0.35), low = by(0.1, land, 2.4), end: V3 = seen ? [her.x + (low[0] > her.x ? 0.62 : -0.62), land, her.z + 0.35] : [low[0] - 0.9, land, low[2] + 0.7];
      f.ride(null); f.sfx('leaf', { gain: 0.5 }); await f.tween(0.22, (k) => put([AT[0] + Math.sin(k * 18) * 0.03, AT[1], AT[2]], 0, 0), ease.linear); // it wriggles off its twig
      await f.tween(0.55, (k) => put([lerp(AT[0], top[0], k), lerp(AT[1], top[1], k) + 1.6 * k * (1 - k), lerp(AT[2], top[2], k)], 0, 0), ease.linear); f.sfx('pof', { pitch: 7, gain: 0.35 }); // onto the thatch
      f.sfx('roll', { pitch: 5, gain: 0.35 }); await f.tween(0.6, (k) => { const z = lerp(0.35, 1.65, k); put(by(0.1, roof(z) + 0.09 * Math.abs(Math.sin(k * 7)) * (1 - k), z), 4.4 * k, 0); }, ease.in);
      const edge = by(0.1, roof(1.65), 1.65); await f.tween(0.32, (k) => put([lerp(edge[0], low[0], k), lerp(edge[1], land, k * k), lerp(edge[2], low[2], k)], 4.4 + 1.88 * k, 0), ease.linear); f.sfx('pof', { pitch: 4, gain: 0.55 }); fx.dust([low[0], land - 0.1, low[2]], 'ground', { n: 5 });
      f.sfx('roll', { pitch: 7, gain: 0.35 }); await f.tween(0.95, (k) => put([lerp(low[0], end[0], k), land + 0.16 * Math.abs(Math.sin(k * 7)) * (1 - k), lerp(low[2], end[2], k)], 0, -Math.PI * 2 * Math.sign(end[0] - low[0]) * k), ease.out); // to her boots, the right way up
      await f.wait(0.25); f.sfx('peel', { gain: 0.6 }); await f.tween(0.34, (k) => { f.veil = 0.8 * (1 - k); two[0].position.x = end[0] + 0.09 * k; two[0].rotation.z = -1.25 * k; two[1].position.x = end[0] - 0.09 * k; two[1].rotation.z = 1.25 * k; f.pos.y = end[1] + 0.16 * k; }, ease.back);
      f.look(0, 0.5); await f.wait(0.4); ctx.after(6, () => { void ctx.tween(0.5, (k) => { for (const m of two) m.scale.setScalar(Math.max(0.001, 1 - k)); }).then(() => show(false)); });
    },
  });
}
