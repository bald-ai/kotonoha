/** I-5, one of the fourteen lights: in one of the straw sandals that travellers have hung up beside the gate. Somebody had come on foot. */
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { stage } from '../game';
import type { Geo, V3 } from '../kit/geo';

export function flame(ctx: SceneCtx, knot: V3, pair: (g: Geo) => void): void {
  const g = stage(ctx), q = ctx.geo(951); pair(q); const m = ctx.prop(q); m.position.set(...knot);
  /** In the left one, looking out over the straps; the pair may swing on its string. */
  const seat = (f: { pos: { set(x: number, y: number, z: number): unknown } }, dy = 0): void => { const r = m.rotation.z, L = 1.02 - dy, x = -0.40; f.pos.set(knot[0] + m.position.x - knot[0] + x * Math.cos(r) + L * Math.sin(r), m.position.y + x * Math.sin(r) - L * Math.cos(r), m.position.z + 0.28); };
  // When the gate has turned one of the great hands stands before the shoes: then it sits up on the line, where one sees it over the fingers
  const shoe: V3 = [knot[0] - 0.40, knot[1] - 1.02, knot[2] + 0.28], line: V3 = [knot[0] + 0.22, knot[1] + 0.13, knot[2] + 0.12], pos = ctx.player.pos.clone(), at = { get pos() { return pos.set(...(g.is('turned') ? line : shoe)); } };
  g.flame({
    at, size: 0.3, near: 0.25, light: 1.2, when: () => g.is('asked'),
    act: async (f) => {
      f.ride(null); if (g.is('turned')) await f.hop(shoe, 0.35, 0.2);
      // hop, hop: two steps along the line, in a shoe that is ten times too large
      for (let i = 0; i < 2; i++) { const x = knot[0] - 0.34 * i, r0 = m.rotation.z; f.sfx('step', { on: 'wood', gain: 0.8, pitch: 6 }); await f.tween(0.36, (k) => { m.rotation.z = r0 + (i % 2 ? -1 : 1) * 0.30 * Math.sin(k * Math.PI); m.position.set(x - 0.34 * k, knot[1] - 0.02 * Math.sin(k * Math.PI), knot[2]); seat(f, 0.10 * Math.sin(k * Math.PI)); f.look(-0.7, 0); }, ease.soft); }
      await f.wait(0.15); f.look(0, 0.4); await f.tween(0.3, (k) => { seat(f, 0.42 * k); }, ease.back);
      void ctx.tween(2.2, (k) => { m.rotation.z = 0.12 * Math.sin(k * 14) * (1 - k); }, ease.linear); // and the shoe swings
    },
  });
}
