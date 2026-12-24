/**
 * The forks: where the road and a long way round part (docs/EXPANSION.md §1.2). One small picture between two places, no puzzle: she reads two signs and
 * goes one of two ways. One file per detour, src/scenes/<detour>-fork.ts, says only what is different: signs, light, what stands there and what the fox thinks.
 *
 *   way:road      the arm to the right and the wide trodden road under it, down round the corner: the next place, as always
 *   way:detour    the arm to the left and the narrow stairs under it: the long way round. One lamp is lit up there
 *
 * A fork exists for her only when its detour is in the build (src/game/climb.ts, onward()). Whoever opens one without (#scene=a1d-fork) finds one arm;
 * the flag fork.both shows the other one all the same (tools/photo.mjs a1d-fork --flags fork.both).
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Loop } from '../audio/names';
import type { FoxAct } from '../chars';
import type { Shot } from '../core/camera';
import { ease } from '../core/ease';
import type { MoodSpec } from '../core/mood';
import { defineScene, type SceneCtx, type SceneDef } from '../core/scene';
import { store } from '../core/store';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { StrId } from '../game/strings';
import { poleLantern, signpost, type Built } from '../kit/arch';
import { rng, smoothstep, type Rng, type V2, type V3 } from '../kit/geo';
import { Nature, type Season } from '../kit/nature';
import { Stage as Ground, type Land, type PaletteName, type Side } from '../kit/stage';

export type Way = 'road' | 'detour';
/** What a fork has to work with when it dresses its own picture. */
export interface Dress {
  readonly ctx: SceneCtx; readonly st: Ground; readonly n: Nature; readonly r: Rng;
  readonly low: Land; readonly high: Land;
  /** The post, with faces.arm0 (road) and faces.arm1 (detour), and at.top. */
  readonly post: Built;
  /** Something that moves every frame. */
  each(fn: (dt: number, t: number) => void): void;
}
export interface ForkDef {
  /** Scene id: '<detour>-fork'. */
  readonly id: string;
  /** What stands on the two arms. The road: something she can read. The detour: one word that makes her curious. */
  readonly signs: Readonly<Record<Way, string>>;
  readonly mood: Partial<MoodSpec>;
  readonly pal: PaletteName;
  readonly season: Season;
  /** What the edge of the high ground looks like. */
  readonly side?: Side;
  readonly look?: Partial<Shot>;
  /** Trees, houses, mountains: everything but the ground, the two ways, the post and the lamp. */
  dress(d: Dress): void | Promise<void>;
  /** What the fox does when it has sniffed at the sign of the detour. */
  readonly fox: readonly FoxAct[];
  readonly loops?: Readonly<Partial<Record<Loop, number>>>;
  /** Something small she is told here, once, after "Two ways": */
  readonly line?: StrId;
  /** What the detour lets one hear or see from here, a few seconds after she has come. */
  hint?(ctx: SceneCtx, g: Stage): Promise<void>;
}
/** The high ground on the left, and the corner where the road goes down out of the picture. */
const HIGH = 1.5, sink = (x: number): number => -1.5 * smoothstep(4.6, 10.5, x);
const ROAD: readonly V2[] = [[0.9, 8.4], [0.7, 5.2], [1.6, 2.8], [4.0, 1.5], [7.2, 1.0], [11.5, 0.2]], UP: readonly V2[] = [[0.2, 3.7], [-1.7, 2.5], [-3.2, 0.7], [-4.1, -1.7]], ON: readonly V2[] = [[-4.3, -2.6], [-5.6, -4.8], [-8.2, -6.6]];
const POST: V2 = [0.15, -0.35], STONE: V2 = [-1.15, -0.15], TOP = 0.55, LAMP: V2 = [-5.75, -2.5];
const MAIN: Shot = { look: [-0.3, 2.05, -0.6], yaw: 0, pitch: 7, fov: 28, frame: [14.2, 8.0], follow: 0.1, parallax: 0.6 };
const shots = (o: Partial<Shot> = {}): Record<'main' | Way, Shot> => ({ main: { ...MAIN, ...o }, road: { ...MAIN, ...o, look: [2.0, 1.7, -0.6], frame: [11.6, 6.53] }, detour: { ...MAIN, ...o, look: [-2.4, 2.4, -1.2], frame: [11.6, 6.53] } });

/** What the scene file exports. */
export function fork(f: ForkDef): SceneDef {
  const detour = f.id.replace(/-fork$/, ''), both = (ctx: SceneCtx): boolean => (void ctx, game.have.includes(detour) || store.is('fork.both'));
  return defineScene({
    id: f.id, mood: f.mood, shots: shots(f.look), base: 'manual',
    spawns: { road: { at: [0.85, 0, 4.5], yaw: 188 } },
    async build(ctx) { await build(ctx, f, both(ctx)); },
    async start(ctx) {
      const g = stage(ctx); g.goal('goal.fork'); for (const [k, v] of Object.entries(f.loops ?? {})) audio.loop(k as Loop, v);
      if (!both(ctx)) return;
      const known = store.is(`fork.${detour}`); store.set(`fork.${detour}`); void sniff(ctx, g, f, known);
      await ctx.opened; await ctx.wait(0.7); if (ctx.gone) return;
      void g.tell('fork.first').then(() => { if (f.line && !ctx.gone) void g.tell(f.line); });
      await ctx.wait(1.6); if (!ctx.gone) await f.hint?.(ctx, g);
    },
  });
}

/** The fox jumps onto the stone under the upper arm, reads with its nose, and has an opinion. After a reload it sits there already. */
async function sniff(ctx: SceneCtx, g: Stage, f: ForkDef, known: boolean): Promise<void> {
  const fox = g.fox, b = fox.body, on: V3 = [STONE[0], TOP, STONE[1]], sign: V3 = [-0.75, 1.95, 0]; if (known) { fox.show(on, 0.5); b.nav = null; b.pos.set(...on); void fox.settle('sit'); fox.look(sign); return; }
  await ctx.opened; await fox.sit([STONE[0] - 0.05, 0, STONE[1] + 0.75], { pose: 'stand', look: sign, speed: 3.4 }); if (ctx.gone || !fox.here) return;
  b.nav = null; audio.sfx('foxhop'); const y0 = b.pos.y, x0 = b.pos.x, z0 = b.pos.z;
  await ctx.tween(0.34, (k) => { b.pos.set(x0 + (on[0] - x0) * k, y0 + (on[1] - y0) * k + Math.sin(k * Math.PI) * 0.34, z0 + (on[2] - z0) * k); }, ease.inOut); if (ctx.gone) return;
  void b.turnTo([sign[0], sign[2]]); fox.look(sign); await ctx.wait(0.35); audio.sfx('sniff'); await fox.do('sniff'); await ctx.wait(0.25);
  for (const a of f.fox) { if (ctx.gone || fox.mode !== 'stay') return; await fox.do(a); await ctx.wait(0.2); }
  if (!ctx.gone && fox.mode === 'stay') { fox.settle('sit'); fox.look(ctx.player); }
}

async function build(ctx: SceneCtx, f: ForkDef, both: boolean): Promise<void> {
  const g = stage(ctx, { card: 'later', warm: f.signs.road + f.signs.detour, ground: f.season === 'winter' ? 'snow' : 'grass' }), main = shots(f.look).main, st = new Ground(ctx, { shot: main, pal: f.pal }), side = f.side ?? 'rock';
  ctx.reveal.all(true);
  const low = st.land([[-13, 10], [15, 10], [15, -2.6], [9.5, -3.4], [4.6, -3.0], [2.2, -4.0], [-1.6, -4.4], [-3.6, -0.2], [-13, 1.8]], { y: 0, side: (x) => (x > 1.8 ? side : 'none'), bump: (x) => sink(x), drop: 5 });
  const high = st.land([[-15, 1.5], [-6.2, 1.2], [-3.5, -0.4], [-1.9, -2.0], [-1.2, -4.6], [-2.6, -9], [-7, -11.5], [-16, -11]], { y: HIGH, side, drop: 3 });
  await ctx.breathe();
  st.trail([...ROAD], { width: (t) => 2.0 - 0.3 * t });
  if (both) { st.steps([...UP], low, high, { width: 1.2 }); st.trail([...ON], { width: 0.9 }); }
  await ctx.breathe();
  const post = st.put(signpost, { size: 0.76, height: 2.62, line: 'bold', arms: [{ to: 0, y: 1.36 }, ...(both ? [{ to: Math.PI, y: 2.12 }] : [])] }, POST, 0.02);
  const n = new Nature(ctx, { season: f.season, ground: (x, z) => st.height(x, z), seed: 7 });
  n.rock([STONE[0], STONE[1]], { r: 0.5, seed: 14 }); n.rock([POST[0] + 0.5, POST[1] + 0.25], { r: 0.2, seed: 8 });
  if (both) st.put(poleLantern, { style: 'hook', height: 2.35 }, LAMP);
  await ctx.breathe();
  const moving: ((dt: number, t: number) => void)[] = [];
  await f.dress({ ctx, st, n, r: rng(31), low, high, post, each: (fn) => { moving.push(fn); } });
  if (moving.length) ctx.onUpdate((dt) => { for (const m of moving) m(dt, ctx.time); });
  await ctx.breathe(); n.done(); await st.finish();
  ways(ctx, g, f, both, { road: post.faces.arm0.at, detour: (post.faces.arm1 ?? post.faces.arm0).at }, { road: ROAD, detour: [...UP, ...ON] });
}

/** A far hill as one long soft outline: points [x, height] from left to right, `z` metres away. Its foot is lost in the mist. For whatever has a shape worth recognising. */
export function hill(st: Ground, pts: readonly V2[], z: number, color: string, o: { y?: number; line?: 'thin' | 'normal'; kind?: 'rock' | 'foliage' | 'matte'; seed?: number } = {}): void {
  const y = o.y ?? -11, top: V2[] = []; for (let i = 0; i + 1 < pts.length; i++) { const p = pts[Math.max(0, i - 1)], a = pts[i], b = pts[i + 1], q = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 7; k++) { const t = k / 7, t2 = t * t, t3 = t2 * t, m = (c: 0 | 1): number => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t2 + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t3); top.push([m(0), m(1)]); } }
  top.push([...pts[pts.length - 1]]); const g = st.geo('far-hills'), l = top.length;
  g.sheet(l - 1, 3, (u, v) => { const p = top[Math.round(u * (l - 1))], h = p[1] * v ** 0.8 + y * (1 - v); return [p[0], h, z + (1 - v) * 3.2]; }, { color, kind: o.kind ?? 'rock', line: o.line ?? 'thin', double: true, id: 60 + (o.seed ?? 1) } as never);
}

/** Signs that can be read, and the two ways: a click on an arm or on the way under it, or simply walking there. With a finger the first touch of an arm reads it. */
function ways(ctx: SceneCtx, g: Stage, f: ForkDef, both: boolean, at: Readonly<Record<Way, V3>>, path: Readonly<Record<Way, readonly V2[]>>): void {
  let gone = false; const read = { road: -9, detour: -9 };
  const go = async (way: Way): Promise<void> => {
    if (gone) return; gone = true; const free = ctx.app.input.lock('scene'), p = path[way], end = way === 'road' ? p[p.length - 2] : p[p.length - 3];
    void ctx.cam.play(way, 1.9, ease.inOut); g.fox.body.nav = ctx.nav; g.fox.follow(); void ctx.player.walkTo([end[0], ctx.player.pos.y, end[1]]); await ctx.wait(1.5); free();
    await game.take(way);
  };
  for (const way of (both ? ['detour', 'road'] : ['road']) as Way[]) {
    const [x, y, z] = at[way], text = f.signs[way], p = path[way], m = way === 'road' ? p[p.length - 2] : p[p.length - 4], len = [...text].length, size = len > 1 ? 0.45 : 0.64;
    g.sign({ id: way, text, at: [x, y, z + 0.028], size, style: 'carved', color: '#f3ead2', notice: 9, touch: false });
    ctx.interact({ id: `sign:${way}`, at: [x, y, z], r: 0.7, remote: true, sign: text, use: () => { if (ctx.app.input.touch && ctx.time - read[way] > 6) { read[way] = ctx.time; game.read(`sign:${way}`); return; } return go(way); } });
    ctx.interact({ id: `way:${way}`, at: [m[0], st0(way) + 0.3, m[1]], r: 1.1, remote: true, quiet: true, priority: -0.2, use: () => go(way) });
  }
  ctx.zone([[7.6, -3], [14, -3], [14, 5], [7.6, 5]], { enter: () => { void go('road'); } });
  if (both) ctx.zone([[-9, -2.4], [-3.2, -2.4], [-3.2, -7], [-9, -8]], { enter: () => { void go('detour'); } });
}
const st0 = (way: Way): number => (way === 'road' ? sink(7.2) : HIGH);
export type { Mesh };
