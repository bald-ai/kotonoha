/**
 * The forks: where the road and a long way round part (docs/EXPANSION.md §1.2). One small picture between two places, no puzzle: she reads two signs and
 * goes one of two ways. One file per detour, src/scenes/<detour>-fork.ts, says only what is different: signs, light, what grows there.
 *
 *   way:road      the arm to the right and the wide trodden road under it: the next place, as always
 *   way:detour    the arm to the left and the narrow stairs under it: the long way round. One lamp is lit there
 *
 * A fork exists for her only when its detour is in the build (src/game/climb.ts, onward()). Whoever opens one without (#scene=a1d-fork) finds one arm; #both shows the other one all the same.
 */
import { audio } from '../audio/index.ts';
import type { Shot } from '../core/camera';
import type { MoodSpec } from '../core/mood';
import { defineScene, type SceneCtx, type SceneDef } from '../core/scene';
import { store } from '../core/store';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { StrId } from '../game/strings';
import { poleLantern, signpost } from '../kit/arch';
import type { V2 } from '../kit/geo';
import { Stage as Ground, type PaletteName } from '../kit/stage';

export type Way = 'road' | 'detour';
export interface ForkDef {
  /** Scene id: '<detour>-fork'. */
  readonly id: string;
  /** What stands on the two arms. The road: something she can read. The detour: one word that makes her curious. */
  readonly signs: Readonly<Record<Way, string>>;
  readonly mood: Partial<MoodSpec>;
  readonly pal: PaletteName;
  /** Something small she is told here, once. */
  readonly line?: StrId;
}
const SHOTS = {
  main: { look: [0, 1.55, 0], yaw: 0, pitch: 13, fov: 22, frame: [12.4, 6.98], follow: 0.12, parallax: 0.5 },
  post: { look: [0, 1.55, 0], yaw: 0, pitch: 9, fov: 20, frame: [7.2, 4.05], parallax: 0.4 },
} satisfies Record<string, Shot>;
const HIGH = 1.35, ROAD: readonly V2[] = [[-0.4, 7.2], [0, 4.4], [1.8, 2.2], [5.2, 1.0], [11, 0.4]], UP: readonly V2[] = [[-0.6, 3.6], [-2.4, 1.6], [-4.0, -0.6]];

/** What the scene file exports. */
export function fork(f: ForkDef): SceneDef {
  const detour = f.id.replace(/-fork$/, ''), both = (ctx: SceneCtx): boolean => game.have.includes(detour) || ctx.app.params.has('both'); // #both: for pictures of a fork whose detour is not in the file
  return defineScene({
    id: f.id, mood: f.mood, shots: SHOTS, base: 'manual',
    spawns: { road: { at: [-0.3, 0, 5.2], yaw: 180 } },
    async build(ctx) { await build(ctx, f, both(ctx)); },
    async start(ctx) {
      const g = stage(ctx); store.set(`fork.${detour}`); g.goal('goal.fork');
      await ctx.opened; await ctx.wait(0.8); if (ctx.gone) return;
      if (both(ctx)) void g.tell('fork.first');
    },
  });
}

async function build(ctx: SceneCtx, f: ForkDef, both: boolean): Promise<void> {
  const g = stage(ctx, { card: 'later', warm: f.signs.road + f.signs.detour }), st = new Ground(ctx, { shot: SHOTS.main, pal: f.pal });
  ctx.reveal.all(true);
  const low = st.land([[-14, 9], [15, 9], [15, -5], [-2, -4.6], [-4.4, -0.4], [-14, 0.6]], { y: 0, side: 'none' });
  const high = st.land([[-15, 0.4], [-3.4, -1.2], [-1.4, -5], [-2, -13], [-16, -13]], { y: HIGH, side: 'rock' });
  st.trail([...ROAD], { width: 1.9 });
  if (both) st.steps([...UP, [-5.4, -3]], low, high, { width: 1.15 });
  await ctx.breathe();
  const post = st.put(signpost, { size: 0.72, height: 2.35, arms: [{ to: 0, y: 1.22 }, ...(both ? [{ to: Math.PI, y: 1.92 }] : [])] }, [0, 0]);
  if (both) st.put(poleLantern, { style: 'hook', height: 2.3 }, [-6.3, -3.2]);
  await st.finish();
  ways(ctx, g, f, both, { road: post.faces.arm0.at, detour: (post.faces.arm1 ?? post.faces.arm0).at }, { road: ROAD, detour: [...UP, [-5.4, -3], [-6.4, -5]] });
}

/** Signs that can be read, and the two ways: a click on an arm or on the way under it, or simply walking there. With a finger the first touch of an arm reads it. */
function ways(ctx: SceneCtx, g: Stage, f: ForkDef, both: boolean, at: Readonly<Record<Way, readonly [number, number, number]>>, path: Readonly<Record<Way, readonly V2[]>>): void {
  let gone = false; const read = { road: -9, detour: -9 };
  const go = async (way: Way): Promise<void> => {
    if (gone || !ctx.app.ctx) return; gone = true;
    const p = path[way], end = p[p.length - 1], free = ctx.app.input.lock('scene'); audio.sfx('step');
    void ctx.player.walkTo([end[0], ctx.player.pos.y, end[1]]).catch(() => {}); await ctx.wait(1.1); free();
    await game.take(way);
  };
  for (const way of (both ? ['detour', 'road'] : ['road']) as Way[]) {
    const [x, y, z] = at[way], text = f.signs[way], p = path[way], m = p[p.length - 2], h = way === 'road' ? 0 : HIGH;
    g.sign({ id: way, text, at: [x, y, z + 0.03], size: 0.62, style: 'carved', color: '#efe6cf', notice: 7, touch: false });
    ctx.interact({ id: `sign:${way}`, at: [x, y, z], r: 0.72, remote: true, quiet: true, sign: text, use: () => { if (ctx.app.input.touch && ctx.time - read[way] > 6) { read[way] = ctx.time; game.read(`sign:${way}`); return; } return go(way); } });
    ctx.interact({ id: `way:${way}`, at: [m[0], h + 0.3, m[1]], r: 1.2, remote: true, quiet: true, priority: -0.2, use: () => go(way) });
  }
  ctx.zone([[8.2, -3], [14, -3], [14, 5], [8.2, 5]], { enter: () => { void go('road'); } });
  if (both) ctx.zone([[-9, -3], [-4.6, -3], [-3.6, -6.5], [-9, -8]], { enter: () => { void go('detour'); } });
}
