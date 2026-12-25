/** III-1, one of the fourteen lights: one of the frozen soups beside Beru's hut is lit from inside. He taps the block with his wheel hammer, ting, listens, ting: two halves. Somebody had ordered soup once, and stayed. */
import { Matrix4, Vector3, type InstancedMesh, type Mesh } from 'three';
import type { Beru } from '../chars/beru';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { stage } from '../game';
import { CH_ALWAYS, type V3 } from '../kit/geo';

export function flame(ctx: SceneCtx, heap: InstancedMesh, beru: Beru, on: () => boolean): void {
  const g = stage(ctx), m = new Matrix4(), v = new Vector3(), want = new Vector3(12.86, 6.12, -1.1); let k = 0, best = 1e9;
  for (let i = 0; i < heap.count; i++) { m.fromArray(heap.instanceMatrix.array, i * 16); v.setFromMatrixPosition(m); const d = v.distanceTo(want); if (m.getMaxScaleOnAxis() > 0.5 && d < best) { best = d; k = i; } } // the one at the front, in the bottom row
  m.fromArray(heap.instanceMatrix.array, k * 16); v.setFromMatrixPosition(m); const at: V3 = [v.x, v.y + 0.13, v.z + 0.02], floor = v.y;
  const half = (s: 1 | -1): Mesh => { const q = ctx.geo(981 + s); q.box(0.13, 0.25, 0.27, { color: '#bfe8ef', kind: 'glass', bevel: 0.025, word: CH_ALWAYS }).move(s * 0.066, 0, 0).noise(0.008, 9, s); const h = ctx.prop(q, { shadow: false }); h.visible = false; return h; }, two = [half(1), half(-1)];
  g.flame({
    at, size: 0.21, near: 0.35, veil: 0.72, light: 1.0, when: on,
    act: async (f) => {
      const near = Math.hypot(beru.pos.x - at[0], beru.pos.z - at[2]) < 3.5; if (near) { await Promise.race([beru.turnTo([at[0], at[2]]), f.wait(0.6)]); beru.lookAt([at[0], at[1], at[2]]); void beru.play('tock'); } else f.look(0, 0.6);
      await f.wait(near ? 0.55 : 0.2); f.sfx('glass', { pitch: -3, gain: 0.7 }); fx.sparkle([at[0], at[1] + 0.1, at[2] + 0.15], { size: 0.2, n: 3, quiet: true }); await f.wait(0.62); // ting. He listens
      f.sfx('glass', { pitch: 2, gain: 0.7 }); await f.wait(0.12); f.sfx('crack', { gain: 0.6 }); m.fromArray(heap.instanceMatrix.array, k * 16); v.setFromMatrixPosition(m); m.makeScale(0.0001, 0.0001, 0.0001).setPosition(v).toArray(heap.instanceMatrix.array, k * 16); heap.instanceMatrix.needsUpdate = true;
      for (const h of two) { h.visible = true; h.position.set(at[0], floor + 0.02, at[2]); } await f.tween(0.42, (q) => { f.veil = 0.72 * (1 - q); two.forEach((h, i) => { const s = i ? -1 : 1; h.position.x = at[0] + s * 0.13 * q; h.rotation.z = -s * 0.75 * q; h.position.y = floor + 0.02 + 0.03 * q; }); f.pos.y = at[1] + 0.12 * q; }, ease.out);
      f.sfx('freeze', { pitch: 9, gain: 0.25 }); for (let i = 0; i < 4; i++) { f.look(i % 2 ? 0.4 : -0.4, 0); f.pos.x += i % 2 ? 0.02 : -0.02; await f.wait(0.09); } if (near) beru.lookAt(null); await f.wait(0.2); // brr
    },
  });
}
