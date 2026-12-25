/** II-1, one of the fourteen lights: under the pier, a hand above the black water. Everybody looks at the moon; nobody looks under the pier. It rows out on a leaf. */
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { CH_ALWAYS, lerp, type V3 } from '../kit/geo';

const AT: V3 = [-7.6, 0.27, 9.3], OUT: V3 = [-6.9, 0.27, 10.9];
export function flame(ctx: SceneCtx): void {
  const g = stage(ctx), q = ctx.geo(961), on = { word: CH_ALWAYS, line: 'thin' } as const;
  // a willow leaf with its ends turned up
  q.sheet(8, 4, (u, v) => { const a = u * 2 - 1, w = 0.13 * Math.pow(1 - a * a, 0.7), s = v * 2 - 1; return [a * 0.42, 0.09 * a * a + 0.05 * s * s, s * w]; }, { color: '#a9bf6a', kind: 'cloth', double: true, ...on }); q.tube([[-0.46, 0.11, 0], [0, 0.012, 0], [0.42, 0.10, 0]], 0.009, { sides: 4, color: '#6f8f45', ...on });
  const leaf = ctx.prop(q, { shadow: false }); leaf.visible = false; let bob = 0; const put = (f: { pos: { set(x: number, y: number, z: number): unknown } }, p: V3): void => { const y = 0.02 * Math.sin(bob * 3.1); leaf.position.set(p[0], 0.04 + y, p[2]); leaf.rotation.set(0.05 * Math.sin(bob * 2.3), 0.35, 0.06 * Math.sin(bob * 3.1)); f.pos.set(p[0], p[1] + y, p[2]); };
  g.flame({
    at: AT, size: 0.26, near: 0.1, light: 1.4, when: () => ctx.named('かわ'),
    hide: (f, dt) => { bob += dt; leaf.visible = true; put(f, AT); },
    far: { foot: [4.6, -3.5, -116], top: [5.4, 5.0, -116], wide: 3.6 },
    act: async (f) => {
      f.ride(null); let n = 0; f.look(0, -0.4); await f.wait(0.25);
      for (const [a, b] of [[0, 0.34], [0.34, 0.68], [0.68, 1]] as const) { f.sfx('row', { pitch: 10, gain: 0.45 }); fx.ring([leaf.position.x, 0.02, leaf.position.z], { size: 0.45, n: 1, quiet: true, color: '#dfe9f5' }); f.look(n++ % 2 ? 0.7 : -0.7, 0); await f.tween(0.42, (k) => { bob += 0.02; const u = lerp(a, b, k); put(f, [lerp(AT[0], OUT[0], u * u), AT[1], lerp(AT[2], OUT[2], u)]); f.tall = 1 - 0.18 * Math.sin(k * Math.PI); }, ease.out); }
      f.look(0, 0.6); ctx.after(0.2, () => { const x = leaf.position.x, z = leaf.position.z; void ctx.tween(9, (k) => { leaf.position.set(x + 2.2 * k, 0.04, z + 0.5 * k); leaf.scale.setScalar(k > 0.8 ? Math.max(0.001, (1 - k) * 5) : 1); }, ease.linear).then(() => { leaf.visible = false; }); }); // the leaf goes on alone
    },
  });
}
