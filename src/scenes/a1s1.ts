/**
 * 1-1 The Smallest Stone. The trailhead: the landscape is writing, and the game teaches itself.
 * Spec: docs/acts/act1.md §2. Positions a1s1.plan.ts · ground, water, plants a1s1.land.ts · things a1s1.props.ts · the tree a1s1.tree.ts ·
 * what moves a1s1.life.ts · what happens a1s1.flow.ts
 */
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { Nature } from '../kit/nature';
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { stage, type Stage } from '../game';
import type { V2, V3 } from '../kit/geo';
import { FALL, Trailhead } from './a1s1.flow';
import { cliff, distance, falls, floor, foam, ground, holders, plants, river, terrain } from './a1s1.land';
import { Beetle, blank, drops, eatenLeaf, Heron, hush, ring } from './a1s1.life';
import { AT, LOOK, WATER } from './a1s1.plan';
import { deck, props } from './a1s1.props';
import { root, rootDeck, tree } from './a1s1.tree';

const here = new WeakMap<SceneCtx, Trailhead>();

export default defineScene({
  id: 'a1s1',
  title: 'The Smallest Stone',
  words: ['山', '川', '木', '人'],
  base: 'manual',
  mood: { ...MOODS.autumnDay, sunYaw: -62, sunPitch: 26, fogNear: 46, fogFar: 420, wind: 0.45, leaves: 0, horizon: 0.5, discX: 0.30, discY: 0.80, discR: 0.055 },
  shots: {
    main: { look: [0, 4.6, -6], yaw: 0, pitch: 8.7, fov: 31, frame: [41.9, 23.6], parallax: 0.6 },
    play: { look: [-4, 3.5, -1], yaw: 0, pitch: 8, fov: 31, frame: [29, 16.3], follow: 0.85, dead: [0.22, 0.2], limit: [-9.5, -4, 8.5, 2.5], parallax: 0.7 },
    west: { look: [-12.2, 3.0, 8], yaw: 0, pitch: 6.1, fov: 31, frame: [13.8, 7.76], parallax: 0.6 },
    meet: { look: [-12.4, 1.15, 7.4], yaw: 0, pitch: 7, fov: 30, frame: [8.2, 4.6], parallax: 0.5 },
    small: { look: [-11.55, 1.22, -2.2], yaw: 3, pitch: 7.5, fov: 26, frame: [6.0, 3.38], parallax: 0.5 },
    falls: { look: [3, 2.6, -12], yaw: 0, pitch: 4, fov: 24, frame: [15, 8.4], parallax: 0.5 },
    plug: { look: [3.15, 4.75, -11.6], yaw: 0, pitch: 2, fov: 24, frame: [6.2, 3.5], parallax: 0.4 },
    lookA: LOOK.A, lookB: LOOK.B, lookC: LOOK.C,
  },
  spawns: { south: { at: [-18.5, 0, 10], yaw: 95 }, gate: { at: [15.4, 2, -3.9], yaw: 200 } },
  next: ['a1s2'],

  async build(ctx) {
    const W = { yama: ctx.ch('山'), kawa: ctx.ch('川'), ki: ctx.ch('木') }, g = stage(ctx, { warm: '山川木人大一二三', card: 'later', fox: 'later' });
    const turf = terrain(ctx); await ctx.breathe();
    river(ctx, W.kawa); const water = falls(ctx, FALL); const white = foam(ctx, W.kawa); water[1].visible = white[1].visible = false; await ctx.breathe();
    const n = new Nature(ctx, { seed: 5, ground: floor });
    cliff(n, W.yama); await ctx.breathe();
    distance(n, W.yama); await ctx.breathe();
    holders(n, W.yama); await ctx.breathe();
    await plants(ctx, n, W);
    n.done(); await ctx.breathe();
    const wood = tree(ctx, W.ki), bridgeRoot = root(ctx, W.ki); await ctx.breathe();
    const made = props(ctx, W); await ctx.breathe();
    g.signs.stampRoom(8, '#a9a497', '山');

    // ── floors: what is not drawn yet cannot be walked on
    const west = [
      ctx.nav.area([[-5.2, 12.6], [-1.75, 12.6], [-1.75, 4.2], [-2.35, 1.9], [-3.4, -4], [-4.6, -10.4], [-5.2, -10.4]], ground),
      ctx.nav.path([[-2.2, 0, 3], ...[-1.75, -0.9, 0, 0.9, 1.7, 2.3].map((x) => [x, deck(x), 3] as const)], 1.1),
    ], east = [
      ctx.nav.path([2.2, 3.4, 4.6, 5.8, 7, 8, 9].map((x) => [x, x > 2.6 ? rootDeck(x) : deck(x), x > 8 ? 2.9 : 3] as const), 0.95),
      ctx.nav.area([[8.9, 11.5], [19, 11.5], [19, -0.8], [17.6, -2.4], [13.2, -2.8], [12.2, -5], [10.2, -6], [9.5, -2], [8.75, 2]], ground),
      ctx.nav.path(made.steps.nav, made.steps.width), ctx.nav.area([[13.2, -3.9], [18.6, -3.2], [18.6, -8.5], [13, -9]], 2),
    ];
    ctx.nav.area([[-20.5, 12.6], [-5.1, 12.6], [-5.1, -10.4], [-20.5, -10.4]], ground);
    for (const b of made.block) ctx.nav.block(b);
    for (const [x, z, r] of [[-20.2, 0.6, 0.9], [AT.smallA[0], AT.smallA[2], 1.25], [-13.2, 3.8, 0.5], [-5.2, 9.9, 0.75], [AT.tree[0], AT.tree[2], 0.6], [AT.mile3[0], AT.mile3[2], 0.3], [10.4, 6.6, 0.8], [-4.0, -2.3, 0.75], [-1.75, -1.2, 1.35], [-3.4, -5.0, 0.9]] as const) ctx.nav.block({ x, z, r });

    // ── who lives here
    const beetle = ctx.actor(new Beetle(-12.4, 0.9, 1.7)), heron = ctx.actor(new Heron(), [AT.heron[0], ground(AT.heron[0], AT.heron[2]) - 0.1, AT.heron[2]], -0.7);
    beetle.nav = null; heron.nav = null;
    const pb = ctx.geo(60); pb.ico(0.07, 2, { color: '#efe8d8', kind: 'stone', word: W.yama, line: 'normal' }).scale(1.15, 0.75, 1); const pebble = ctx.prop(pb, { shadow: 'live' }); pebble.visible = false;
    here.set(ctx, new Trailhead(ctx, { beetle, heron, blank: blank(ctx, turf), hush: hush(ctx), ring: ring(ctx), drops: drops(ctx), tree: wood, root: bridgeRoot, falls: water, foam: white, leaf: eatenLeaf(ctx), west, east, pebble }));
    const t = here.get(ctx)!;

    // ── what happens where she walks
    ctx.zone([[7.2, 11], [12.5, 11], [12.5, -1.5], [7.2, -1.5]], { enter: () => { void t.letter(); } });
    ctx.zone([[11.6, 9], [16, 9], [16, 1.4], [11.6, 1.4]], { enter: () => { void t.big(); } });
    ctx.zone([[13.6, -4.6], [18.2, -4.6], [18.2, -8], [13.6, -8]], { enter: () => { if (t.valley.done) void g.next(); } });
    ctx.zone([[-5.9, 13], [-5.0, 13], [-5.0, -11], [-5.9, -11]], { enter: () => { if (!ctx.named('山')) { ctx.player.stop(); void (ctx.player as import('../chars').Courier).play('peek'); } } });
    miles(ctx, g, made.pebbles);
    let ft = 0; ctx.onUpdate((dt) => { ft += dt; for (let i = 0; i < 3; i++) if (white[i].visible && ctx.reveal.isOpen(FALL[i])) white[i].position.y = WATER + 0.035 * Math.sin(ft * 5.3 + i * 2); });
  },

  async start(ctx) {
    const t = here.get(ctx)!, st = ctx.app.params.state;
    await ctx.wait(0);                                     // the game puts her back where she stood first
    if (st === 'colour' || t.valley.done) { t.settle('end'); if (st === 'colour') ctx.reveal.all(true); return; }
    if (st === 'ink') { t.settle('free'); ctx.reveal.all(false); return; }
    if (ctx.named('山')) { ctx.reveal.set(0, 0.6); t.settle('free'); t.g.fox.follow(); return; }
    if (t.g.is('met')) { t.settle('leaf'); ctx.cam.cut('west'); t.g.fox.show([AT.lookA[0] + 1.2, 0, AT.lookA[2] + 0.5], -1); return; }
    await t.arrive();
  },
});

/** 一, 二, 三: one pebble, two, three. Passing the second one makes the first two clear, the third explains itself. Touched, the pebbles hop: tok, tok. */
function miles(ctx: SceneCtx, g: Stage, stones: Mesh[][]): void {
  const at = [AT.mile1, AT.mile2, AT.mile3], sign = ['一', '二', '三'], top = (i: number): V3 => [at[i][0], ground(at[i][0], at[i][2]) + 1.5, at[i][2]];
  const hop = async (i: number): Promise<void> => { for (const [k, m] of stones[i].entries()) { audio.sfx('pebbles', { pitch: k * 4 }); const y = m.position.y; await ctx.tween(0.26, (t) => { m.position.y = y + Math.sin(t * Math.PI) * 0.16; m.rotation.y = t * 2.4 + k; }, (t) => t); m.position.y = y; } };
  const know = async (list: number[]): Promise<void> => {
    if (g.is(`mile${list[list.length - 1]}`)) return;
    g.mark(`mile${list[list.length - 1]}`);
    for (const i of list) { void hop(i); g.confirm(sign[i], 'mile', { at: top(i) }); await ctx.wait(1.3); }
  };
  at.forEach((p, i) => ctx.interact({ id: `mile${i + 1}`, at: [p[0], ground(p[0], p[2]) + 0.6, p[2]], r: 0.55, near: 2.2, label: 'A milestone', priority: -0.3, when: () => g.is('met') && g.looking === null, use: () => hop(i) }));
  const near = (x: number, z: number, r: number): V2[] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
  ctx.zone(near(AT.mile2[0], AT.mile2[2], 1.7), { enter: () => { if (ctx.named('山')) void know([0, 1]); } });
  ctx.zone(near(AT.mile3[0], AT.mile3[2], 1.9), { enter: () => { void know([2]); } });
}
