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
import { flame } from './a1s1.flame';
import { FALL, Trailhead } from './a1s1.flow';
import { cliff, distance, falls, floor, foam, ground, holders, plants, river, terrain } from './a1s1.land';
import { Beetle, blank, drops, eatenLeaf, Heron, hush, ring } from './a1s1.life';
import type { Courier } from '../chars';
import { fx as magic } from '../fx';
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
    main: { look: [-0.3, 4.6, -6], yaw: 0, pitch: 8.7, fov: 31, frame: [43.8, 24.6], parallax: 0.6 },
    play: { look: [-4, 3.5, -1], yaw: 0, pitch: 8, fov: 31, frame: [29, 16.3], follow: 0.85, dead: [0.22, 0.2], limit: [-9.5, -4, 8.5, 2.5], parallax: 0.7 },
    // One picture for each thing there is to do. She, the leaf and its place are in it, and the lens does not lean in: the place would be out of it.
    first: { look: [-11.0, 2.42, 7], yaw: 0, pitch: 2, fov: 26, frame: [9.8, 5.5], parallax: 0.4, near: false },
    stream: { look: [0.3, 2.5, -2], yaw: 0, pitch: 7, fov: 31, frame: [17.4, 9.8], follow: 1, dead: [0.80, 0.86], limit: [-13, -4, 0.3, 1.5], parallax: 0.5, near: false },
    woods: { look: [2.7, 3.6, -3], yaw: 0, pitch: 7.5, fov: 31, frame: [22.4, 12.6], follow: 1, dead: [0.84, 0.86], limit: [-9, -5, 2.7, 1.5], parallax: 0.5, near: false },
    falls: { look: [3, 2.9, -12], yaw: 0, pitch: 7, fov: 24, frame: [15, 8.4], parallax: 0.5 },
    plug: { look: [3.15, 4.75, -11.6], yaw: 0, pitch: 2, fov: 24, frame: [6.2, 3.5], parallax: 0.4 },
    her: { look: [-3.22, 0.80, 7.1], yaw: -66, pitch: 9, fov: 26, frame: [4.7, 2.65], parallax: 0.3, near: false },
    heron: { look: [9.2, 1.42, 2.9], yaw: -46, pitch: 4.5, fov: 26, frame: [6.6, 3.71], parallax: 0.5 },
    big: { look: [13.6, 1.4, 4.7], yaw: -6, pitch: 9, fov: 26, frame: [5.7, 3.2], parallax: 0.5 },
    lookA: LOOK.A, lookB: LOOK.B, lookC: LOOK.C,
  },
  spawns: { south: { at: [-18.5, 0, 10], yaw: 95 }, gate: { at: [16.7, 2, -4.3], yaw: 200 } },
  next: ['a1s2'],

  async build(ctx) {
    const W = { yama: ctx.ch('山'), kawa: ctx.ch('川'), ki: ctx.ch('木') }, g = stage(ctx, { warm: '山川木人大一二三', card: 'later', fox: 'later' }); await ctx.breathe();
    const turf = await terrain(ctx); await ctx.breathe();
    river(ctx, W.kawa); await ctx.breathe(); const water = falls(ctx, FALL); await ctx.breathe(); const white = foam(ctx, W.kawa); water[1].visible = white[1].visible = false; await ctx.breathe();
    const n = new Nature(ctx, { seed: 5, ground: floor });
    cliff(n, W.yama); await ctx.breathe();
    distance(n, W.yama); await ctx.breathe();
    await holders(ctx, n, W.yama); await ctx.breathe();
    await plants(ctx, n, W);
    n.done(); await ctx.breathe();
    const wood = await tree(ctx, W.ki); await ctx.breathe(); const bridgeRoot = root(ctx, W.ki); await ctx.breathe();
    const made = await props(ctx, W); await ctx.breathe();
    g.signs.stampRoom(8, '#a9a497', '山');

    // ── floors: what is not drawn yet cannot be walked on
    const west = [
      ctx.nav.area([[-15.8, 11.6], [-5.1, 12.6], [-5.1, 5.4], [-6.5, 6.9], [-6.5, 10.0], [-16.0, 10.0]], ground),      // the lower edge of the glade: before the first word the lens is so close that she would stand below the picture
      ctx.nav.area([[-5.2, 12.6], [-1.75, 12.6], [-1.75, 4.2], [-2.35, 1.9], [-3.4, -4], [-4.6, -10.4], [-5.2, -10.4]], ground),
      ctx.nav.path([[-2.2, 0, 3], ...[-1.75, -0.9, 0, 0.9, 1.7, 2.3].map((x) => [x, deck(x), 3] as const)], 1.1),
    ], east = [
      ctx.nav.path([2.2, 3.4, 4.6, 5.8, 7, 8, 9].map((x) => [x, x > 2.6 ? rootDeck(x) : deck(x), x > 8 ? 2.9 : 3] as const), 0.95),
      ctx.nav.area([[8.9, 11.5], [18.5, 11.5], [19, -0.8], [17.6, -2.4], [13.2, -2.8], [12.2, -5], [10.2, -6], [9.5, -2], [8.75, 2]], ground),
      ctx.nav.path(made.steps.nav, made.steps.width), ctx.nav.area([[13.4, -4.1], [19.8, -3.2], [19.8, -8.8], [13.2, -9]], 2),
    ];
    // the glade, without its lower left corner: there she would stand outside the picture or under the two buttons. The strip she comes in by closes behind her
    ctx.nav.area([[-16.0, 10.1], [-6.4, 10.1], [-6.4, 7], [-5.1, 5.5], [-5.1, -10.4], [-20.5, -10.4], [-20.5, 0], [-19.3, 5], [-17.4, 8.0]], ground);
    const come = ctx.nav.area([[-19.3, 10.9], [-15.2, 10.1], [-15.2, 7.9], [-19.3, 9.1]], ground); ctx.zone([[-15.6, 12.6], [-5, 12.6], [-5, -10.4], [-15.6, -10.4]], { enter: () => { come.on = false; } });
    for (const b of made.block) ctx.nav.block(b);
    for (const [x, z, r] of [[-20.2, 0.6, 0.9], [AT.smallA[0], AT.smallA[2], 1.25], [-13.2, 3.8, 0.5], [-4.2, 10.3, 0.75], [AT.tree[0], AT.tree[2], 0.6], [AT.mile3[0], AT.mile3[2], 0.3], [10.4, 6.6, 0.8], [-4.0, -2.3, 0.75], [-1.75, -1.2, 1.35], [-3.4, -5.0, 0.9]] as const) ctx.nav.block({ x, z, r });

    // ── who lives here
    const beetle = ctx.actor(new Beetle(-3.2, 0.2, 0.6)), heron = ctx.actor(new Heron(), [AT.heron[0], ground(AT.heron[0], AT.heron[2]) - 0.1, AT.heron[2]], -0.7);
    beetle.nav = null; heron.nav = null;
    const pb = ctx.geo(60); pb.ico(0.07, 2, { color: '#efe8d8', kind: 'stone', word: W.yama, line: 'normal' }).scale(1.15, 0.75, 1); const pebble = ctx.prop(pb, { shadow: 'live' }); pebble.visible = false;
    here.set(ctx, new Trailhead(ctx, { beetle, heron, blank: blank(ctx, turf), hush: hush(ctx), ring: ring(ctx), drops: drops(ctx), tree: wood, root: bridgeRoot, falls: water, foam: white, leaf: eatenLeaf(ctx), west, east, pebble, three: made.pebbles[2], late: made.late }));
    const t = here.get(ctx)!; ctx.expose('__trail', t);       // for film scripts
    ctx.on('scene:leave', () => { audio.loop('waterfall', 0, 1); audio.loop('river', 0, 1); });       // endless sounds would follow her up the whole mountain

    flame(ctx, t.small);
    pineCone(ctx, g); koi(ctx, g, (at, o) => t.p.drops.at(at, o));

    // ── what happens where she walks. (`calm`: she is not in the close picture with a leaf on her back)
    const calm = () => t.phase !== 3 && g.looking === null;
    ctx.zone([[5.2, 11], [13.4, 11], [13.4, -1.5], [5.2, -1.5]], { enter: () => { t.stroll(true); void t.farewell(); }, leave: () => { t.stroll(false); } });
    ctx.zone([[6.4, 11], [12.5, 11], [12.5, -1.5], [6.4, -1.5]], { enter: () => { void t.heron(); } });
    ctx.zone([[14.6, -5.2], [19.4, -5.2], [19.4, -8.4], [14.6, -8.4]], { enter: () => { if (t.phase === 4) void ctx.until(() => !ctx.app.input.holds('cutscene')).then(() => { if (!g.has('大')) g.take('大'); return g.next(); }); } });
    ctx.zone([[-5.9, 13], [-5.0, 13], [-5.0, -11], [-5.9, -11]], { enter: () => { if (!ctx.named('山')) { ctx.player.stop(); void (ctx.player as Courier).play('peek'); } } });
    // the gate says where it leads before anybody walks through it
    ctx.interact({ id: 'exit', at: [17.0, 3.9, -5.4], r: 2.9, stand: [16.8, -6.4], label: 'Up the mountain', priority: -0.3, when: () => t.phase === 4 && g.looking === null, use: () => undefined });
    miles(ctx, g, made.pebbles, calm);
    // Behind the cover ("Go on"): the place as she left it. Before the first word only the glade is drawn, and the lens stays on that side of the blank paper.
    ctx.on('scene:backdrop', () => { t.settle(t.phase, true); });
    // The leaf on her back, and the place on her chest: nothing else can be clicked then.
    for (const i of ctx.items.list) if (!/^(leaf:人|tag:me|read:|fox|itch)/.test(i.id)) { const w = i.def.when; i.def.when = () => t.phase !== 3 && (!w || w()); }
    let ft = 0; ctx.onUpdate((dt) => { ft += dt; for (let i = 0; i < 3; i++) if (white[i].visible && ctx.reveal.isOpen(FALL[i])) white[i].position.y = WATER + 0.035 * Math.sin(ft * 5.3 + i * 2); });
  },

  async start(ctx) {
    const t = here.get(ctx)!, st = ctx.app.params.state;
    if (!st && t.phase === 0) ctx.cam.cut('first');
    await ctx.wait(0);                                     // the game puts her back where she stood first
    if (st === 'colour') { t.settle(4); walkIn(ctx); t.g.fox.follow(); ctx.reveal.all(true); return; }
    if (st === 'ink') { t.settle(1); ctx.reveal.all(false); return; }
    const n = t.phase; if (n === 0 && !t.g.is('met')) { await t.arrive(); return; }
    t.settle(n); walkIn(ctx);
    if (n === 0) t.g.fox.show([AT.lookA[0] + 1.2, 0, AT.lookA[2] + 0.5], -1); else t.g.fox.follow();
    if (n > 0 && !t.g.is('relief')) t.g.mark('relief');
    await t.resume();
  },
});

/** Back in a place she knows she comes in from the edge again, and the edge is no place to stand. */
function walkIn(ctx: SceneCtx): void { const p = ctx.player.pos; if (p.x < -15.6 && Math.hypot(p.x - AT.spawn[0], p.z - AT.spawn[2]) < 1) void ctx.player.walkTo([-13.6, 8.7]); }

/** 一, 二, 三: one pebble, two, three. A click lets them hop one after the other, a little higher each time, and when all have had their turn the stone says what it is. */
function miles(ctx: SceneCtx, g: Stage, stones: Mesh[][], calm: () => boolean): void {
  const at = [AT.mile1, AT.mile2, AT.mile3], sign = ['一', '二', '三'], top = (i: number): V3 => [at[i][0], ground(at[i][0], at[i][2]) + 1.5, at[i][2]];
  const one = async (i: number, k: number): Promise<void> => { const m = stones[i][k]; if (!m) return; audio.sfx('pebble', { pitch: k * 4 }); const y = m.position.y; await ctx.tween(0.26, (t) => { m.position.y = y + Math.sin(t * Math.PI) * 0.16; m.rotation.y = t * 2.4 + k; }, (t) => t); m.position.y = y; };
  const hop = async (i: number): Promise<void> => { for (let k = 0; k < stones[i].length; k++) await one(i, k); };
  const know = async (list: number[]): Promise<void> => {
    for (const i of list) { if (g.is(`mile${i + 1}`)) continue; g.mark(`mile${i + 1}`); void hop(i); g.confirm(sign[i], 'mile', { at: top(i) }); await ctx.wait(1.3); }
  };
  at.forEach((p, i) => ctx.interact({ id: `mile${i + 1}`, at: [p[0], ground(p[0], p[2]) + 0.6, p[2]], r: 0.55, near: 1.35, label: 'A milestone', priority: -0.3, when: () => ctx.named('山') && calm() && !(i === 2 && g.is('whole')), /* beside it, not behind it: there it became see-through for her (Tereza) */ stand: [p[0] + 0.85, p[2] + 0.5], use: async () => { const news = !g.is(`mile${i + 1}`); await hop(i); if (!news) return; await ctx.wait(0.3); void know([i]); } }));   // (one click, and it counts itself and says what it is: one hop per click was "nothing, no word")
  const near = (x: number, z: number, r: number): V2[] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
  // Who walks past hears them: tok, tok. To somebody who stops beside them and only looks they say what they are after a while. To count by herself first is half of the fun.
  const stay = (i: number, r: number, list: number[]) => ctx.zone(near(at[i][0], at[i][2], r), { enter: async () => {
    if (!ctx.named('山') || !calm() || g.is(`mile${list[list.length - 1]}`)) return;
    if (i < 2) void hop(i);
    for (let t = 0; t < 4.6; t += 0.2) { await ctx.wait(0.2); const p = ctx.player; if (ctx.gone || Math.hypot(p.pos.x - at[i][0], p.pos.z - at[i][2]) > r + 1) return; if (p.walking || ctx.app.input.locked) t = 0; }
    void know(list);
  } });
  stay(1, 1.7, [0, 1]); stay(2, 1.9, [2]);
}

/** The old pine answers when somebody knocks. */
function pineCone(ctx: SceneCtx, g: Stage): void {
  const q = ctx.geo(96), her = ctx.player as Courier; q.paint({ kind: 'wood', color: '#7a5236', word: ctx.ch('木'), line: 'normal' });
  q.group(() => { q.ico(0.06, 1).scale(0.85, 1.25, 0.85); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const a = (i + r * 0.5) / 6 * Math.PI * 2, R = [0.052, 0.062, 0.055, 0.035][r]; q.ico(0.022, 1).scale(1, 0.6, 0.8).move(Math.cos(a) * R, -0.045 + r * 0.032, Math.sin(a) * R); } }, { oneId: true });
  const m = ctx.prop(q, { shadow: 'live' }); m.visible = false;
  ctx.interact({ id: 'pine', at: [-19.75, 1.2, 1.3], r: 1.0, stand: [-18.85, 1.9], label: 'An old pine', priority: -0.4, when: () => ctx.named('山') && g.looking === null, use: async () => {
    await her.turnTo([-20.2, 0.6]); void her.play('knock'); await ctx.wait(0.55); audio.sfx('knock'); await ctx.wait(0.5);
    const x = her.pos.x, z = her.pos.z, hat = her.pos.y + 1.22; m.visible = true;
    await ctx.tween(0.62, (k) => { m.position.set(x, 5.4 + (hat - 5.4) * k * k, z); m.rotation.set(k * 5, k * 3, 0); }, (t) => t);
    audio.sfx('tok'); magic.rays([x, hat, z], { size: 0.4, n: 7, quiet: true }); void her.play('surprise');
    const X = x + 0.75, Z = z + 0.35, Y = ground(X, Z) + 0.06;
    await ctx.tween(0.5, (k) => { m.position.set(x + (X - x) * k, hat + (Y - hat) * k + Math.sin(k * Math.PI) * 0.35, z + (Z - z) * k); m.rotation.set(5 + k * 7, 3, k * 4); }, (t) => t);
    audio.sfx('pebble', { pitch: -5 }); await ctx.tween(0.35, (k) => { m.position.x = X + 0.22 * k; m.position.y = Y + Math.abs(Math.sin(k * Math.PI)) * 0.08; }, (t) => t);
  } });
}

/** Once the river runs somebody lives in it. */
function koi(ctx: SceneCtx, g: Stage, splash: (at: V3, o: { strength: number; spread: number; size?: number }) => void): void {
  const q = ctx.geo(98), her = ctx.player as Courier; q.paint({ kind: 'matte', color: '#fbf3e4', word: ctx.ch('川'), line: 'normal' });
  q.group(() => {
    q.sphere(0.15, { seg: 12 }).scale(0.62, 0.72, 1.7).tint((x, y, z) => (Math.sin(z * 21 + 1) + x * 5 + y * 3 > 0.35 ? '#e2612c' : undefined));
    for (const s of [-1, 1]) { q.tri([0, 0, -0.22], [0, s * 0.13, -0.42], [0, 0, -0.33], { double: true, color: '#e2612c' }); q.tri([s * 0.08, -0.02, 0.08], [s * 0.22, -0.06, -0.02], [s * 0.08, -0.03, -0.02], { double: true }); }
    q.tri([0, 0.09, 0.09], [0, 0.19, -0.06], [0, 0.08, -0.12], { double: true, color: '#e2612c' });
  }, { oneId: true });
  for (const s of [-1, 1]) q.sphere(0.014, { seg: 5, color: '#15121a', word: 63 }).move(s * 0.066, 0.035, 0.17);
  const m = ctx.prop(q, { shadow: 'live' }); m.visible = false; m.rotation.order = 'YXZ';
  ctx.interact({ id: 'koi', at: [2.4, WATER, 6.6], r: 1.5, stand: [-1.72, 6.9], label: 'The river', priority: -0.5, when: () => ctx.named('川') && g.looking === null && !m.visible, use: async () => {
    await her.turnTo([2.4, 6.6]); void her.play('peek'); await ctx.wait(0.5);
    const a: V3 = [1.0, WATER, 7.4], b: V3 = [3.5, WATER, 5.9]; m.visible = true; m.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
    audio.sfx('splash', { gain: 0.6 }); splash(a, { strength: 0.8, spread: 0.7 }); ctx.after(0.5, () => { g.keep('koi', 'koi', { at: [2.3, WATER + 0.7, 6.7], r: 1.9 }); });
    await ctx.tween(1.05, (k) => { m.position.set(a[0] + (b[0] - a[0]) * k, WATER - 0.25 + Math.sin(k * Math.PI) * 1.55, a[2] + (b[2] - a[2]) * k); m.rotation.x = -1.05 + k * 2.1; m.rotation.z = Math.sin(k * 14) * 0.12; }, (t) => t);
    m.visible = false; audio.sfx('splash', { pitch: -3 }); splash(b, { strength: 1.0, spread: 1.0 }); void her.play('delight');
  } });
}
