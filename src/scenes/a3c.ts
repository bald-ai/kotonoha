/** a3c One Cat, Flat: the lost property office, a detour behind the cable car. docs/EXPANSION.md §5.2, docs/acts/a3c.md. Places: a3c.plan.ts. */
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { game, stage } from '../game';
import { Lights } from '../game/lamps';
import { LostCats } from './a3c.cat';
import { MEANS, SHELVED } from './a3c.count';
import { hall } from './a3c.hall';
import { outside } from './a3c.out';
import { C, shots, spawns, WORDS } from './a3c.plan';
import { CountedBeru, Play, type Parts } from './a3c.play';
import { Rabbit } from './a3c.rabbit';
import { Chute } from './a3c.chute';
import { Mine } from './a3c.mine';
import { pokes } from './a3c.poke';
import { roof, small } from './a3c.small';
import { Goods } from './a3c.shapes';
import { Sky } from './a3c.sky';
import { Tags } from './a3c.tags';
import { Umbrellas } from './a3c.umbrellas';

const here = new WeakMap<SceneCtx, { p: Parts; play: Play; chute: Chute }>();
export default defineScene({
  id: 'a3c', title: 'One Cat, Flat', words: WORDS, base: 'manual', mood: { ...MOODS.lanternNight, snowfall: 0.3, snow: 0, wind: 0.05, mist: 0, disc: 0, dusk: 0.6, skyLow: '#33457c', skyHigh: '#0f1738', fog: '#3b4d80', light: '#a9b2d6', shade: '#4a4f7c', sunYaw: -35, sunPitch: 30 }, shots, spawns, next: ['a3s2'],
  async build(ctx) {
    ctx.quiet = true; // no live birds in here: four that do not move are a clue, and two that hop across the carpet spoil the quietest moment
    const g = stage(ctx, { card: 'later', sheets: 12, signs: 24, warm: '枚本羽杯匹人一二傘台冊足頭', ground: (x) => (x < -20 ? 'snow' : 'wood') }); await ctx.breathe();
    const sky = new Sky(ctx); sky.build(C.valley); await ctx.breathe(); const L = new Lights(ctx), H = await hall(ctx, L); await ctx.breathe(); const out = await outside(ctx, L); await ctx.breathe(); sky.roof = await roof(ctx, L); const sm = small(ctx); await ctx.breathe(); L.build(); await ctx.breathe();
    const cats = new LostCats(ctx, C.cat); await ctx.breathe(); const beru = ctx.actor(new CountedBeru({ word: C.beru }), [0, 0, 0]), rabbit = ctx.actor(new Rabbit({ word: C.rabbit }), [0, 0, 0]); beru.nav = null; rabbit.nav = null; rabbit.prints = false; await ctx.breathe();
    const goods = new Goods(ctx, SHELVED.map((s) => s.id), (i) => C.thing0 + i); await ctx.breathe(); const porch = new Goods(ctx, ['brolly', 'mat', 'matup'], (i) => C.porch0 + (i ? 1 : 0), 332, { wide: 1.15, tall: 0.75 }); await ctx.breathe(); const flock = new Goods(ctx, ['bird0', 'bird1', 'bird2', 'bird3'], (i) => C.bird[i], 334, { wide: 0.8, tall: 0.5 }); await ctx.breathe(); const umb = new Umbrellas(ctx); await ctx.breathe(); const T = new Tags(ctx, g, 40), p: Parts = { ctx, g, L, T, cats, beru, rabbit, goods, porch, flock, umb, hall: H, out, sky, sm }, play = new Play(p); play.build(); play.mine = new Mine(p, play); pokes(p, play); await ctx.breathe(); const chute = new Chute(p, play, sky); await chute.build(); play.onEnd = (live) => chute.begin(live); await ctx.breathe();
    here.set(ctx, { p, play, chute }); ctx.app.report('office', () => (ctx.gone ? null : play.report())); ctx.app.report('chute', () => (ctx.gone ? null : chute.report())); Object.defineProperty(ctx, 'office', { value: { ...p, play, chute }, configurable: true }); // for tests and pictures
  },
  async start(ctx) {
    const { p, play } = here.get(ctx)!, { g } = p; game.means = MEANS; play.restore(); play.mine.restore(); play.stranded(); ctx.cam.cut(play.first()); await ctx.opened; if (!g.is('card')) await arrive(ctx, p, play); else if (!g.is('stamps')) await play.stamps();
  },
  update(dt, ctx) { const h = here.get(ctx); if (!h) return; h.play.update(dt); h.play.mine.update(dt); h.p.goods.update(dt); if ((h.p.porch.mesh.visible = !h.play.inside)) h.p.porch.update(dt); else h.p.flock.update(dt); h.chute.update(dt); },
});

/** Beru is locked out of his own office, on the first free evening of his life. He has five things in his pocket that he cannot read. */
async function arrive(ctx: SceneCtx, p: Parts, play: Play): Promise<void> {
  const { g, beru } = p; play.busy = true; const said = g.card().then(() => { void g.tell('d3c.arrive'); }); await ctx.wait(1.4); void beru.play('knock'); await ctx.wait(1.6); beru.lookAt(ctx.player); await ctx.wait(0.8); void beru.play('scratch'); g.mark('card');
  play.busy = false; void ctx.until(() => ctx.player.pos.x > -39.9).then(() => { if (!p.cats.shape && !g.is('in')) void p.cats.cat.do('yawn'); }); await ctx.until(() => ctx.player.pos.x > -39.5 || ctx.time > 9); if (g.is('stamps')) return; await said; await play.stamps(); // one after the other: first whose door this is, then what he has in his pocket
}
