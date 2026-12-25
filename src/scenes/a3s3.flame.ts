/** III-3, one of the fourteen lights: behind the white dial of the clock without hands. The dial is a small moon; it strikes one, a door opens in the twelve, and out comes a cuckoo made of light. */
import type { Karel } from '../chars';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { game, stage } from '../game';
import { CH_ALWAYS, type V3 } from '../kit/geo';
import { land } from './a3s3.yard';

const X = -15.6, Z = -6.6, TURN = { x: -0.35, y: 0.25, z: 0.3 };
/** A point of the dial (x right, y up, z towards the viewer), as the clock lies on the heap (a3s3.yard.ts). */
const on = (x: number, y: number, z: number): V3 => {
  let X1 = x * Math.cos(TURN.z) - y * Math.sin(TURN.z), Y1 = x * Math.sin(TURN.z) + y * Math.cos(TURN.z); const Y2 = Y1 * Math.cos(TURN.x) - z * Math.sin(TURN.x), Z2 = Y1 * Math.sin(TURN.x) + z * Math.cos(TURN.x); Y1 = Y2; const X3 = X1 * Math.cos(TURN.y) + Z2 * Math.sin(TURN.y), Z3 = -X1 * Math.sin(TURN.y) + Z2 * Math.cos(TURN.y); X1 = X3;
  return [X - 0.75 + X1, land(X, Z) + 1.35 + Y1, Z + 0.75 + Z3];
};
export function flame(ctx: SceneCtx, karel: Karel, sees: () => boolean): void {
  const g = stage(ctx), q = ctx.geo(991), w = { word: CH_ALWAYS } as const; // the little door above the twelve, and what is dark behind it
  q.box(0.19, 0.21, 0.012, { color: '#1b1a24', kind: 'ink', ...w }).move(0, 0.265, 0.13); for (const s of [-1, 1]) q.box(0.024, 0.23, 0.03, { color: '#8a5c3c', kind: 'wood', line: 'thin', ...w }).move(s * 0.105, 0.255, 0.135); q.beam([-0.15, 0.475, 0.14], [0, 0.565, 0.14], 0.035, 0.05, { color: '#8a5c3c', kind: 'wood', line: 'thin', ...w }); q.beam([0.15, 0.475, 0.14], [0, 0.565, 0.14], 0.035, 0.05, { color: '#8a5c3c', kind: 'wood', line: 'thin', ...w });
  const d = ctx.geo(992); d.box(0.18, 0.2, 0.018, { color: '#a8462c', kind: 'wood', ...w }).move(0.09, 0, 0); const frame = ctx.prop(q, { shadow: false }), leaf = ctx.prop(d, { shadow: false }); frame.visible = leaf.visible = false;
  frame.position.set(...on(0, 0, 0)); frame.rotation.set(TURN.x, TURN.y, TURN.z, 'YXZ'); leaf.position.set(...on(-0.09, 0.27, 0.145)); leaf.rotation.set(TURN.x, TURN.y, TURN.z, 'YXZ');
  // Whoever comes back when everything is over stands at the gate, and the picture of the big hand does not reach that far: the one that goes with her does.
  void ctx.opened.then(() => { if (game.visiting) void ctx.cam.play('walk', 1.8); });
  g.flame({
    at: on(0, -0.02, 0.13), size: 0.36, near: 0.3, veil: 0.72, light: 1.5,
    act: async (f) => {
      f.ride(null); f.sfx('bell', { pitch: 12, gain: 0.4 }); f.look(0, 0.9); await f.wait(0.75); const a = on(0, -0.02, 0.13), b = on(0, 0.33, 0.12), c = on(0, 0.40, 0.42); // one
      frame.visible = leaf.visible = true; f.sfx('creak', { pitch: 12, gain: 0.35 }); await f.tween(0.3, (k) => { f.veil = 0.72 + 0.28 * k; f.pos.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); leaf.rotation.y = TURN.y - 2.0 * k; }, ease.out); f.veil = 0; f.look(0, 0);
      const out = async (s: number, from: V3, to: V3): Promise<void> => f.tween(s, (k) => { f.pos.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k); f.tall = 1 - 0.18 * Math.sin(k * Math.PI); }, ease.out);
      for (const p of [0, 1]) { await out(0.12, b, c); f.sfx('ding', { take: 0, pitch: 5, gain: 0.5 }); f.lids = 1.4; await f.wait(0.2); f.sfx('ding', { take: 0, pitch: 1, gain: 0.5 }); f.lids = 1; await f.wait(0.24); if (!p) { await out(0.12, c, b); await f.wait(0.12); } } // cuckoo
      if (sees()) { karel.lookAt([c[0], c[1], c[2]]); void karel.play('wave').then(() => karel.lookAt(null)); }
      ctx.after(1.6, () => { f.sfx('tok', { gain: 0.4, pitch: 4 }); void ctx.tween(0.25, (k) => { leaf.rotation.y = TURN.y - 2.0 * (1 - k); }, ease.in).then(() => { frame.visible = leaf.visible = false; }); });
    },
  });
}
