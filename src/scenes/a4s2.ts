/**
 * IV-2, "Careful What You Write": the stones that are believed (docs/acts/act4.md §2).
 * Numbers a4s2.plan.ts · rules a4s2.model.ts · play a4s2.play.ts · what the sentences do a4s2.world.ts · where feet may go a4s2.nav.ts
 * light a4s2.light.ts · air a4s2.mood.ts · land a4s2.land.ts · the hill that is a mountain a4s2.mount.ts · water a4s2.water.ts · sky and moon a4s2.sky.ts
 * stones a4s2.stones.ts · the small stone a4s2.small.ts · small things a4s2.props.ts
 */
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { defineScene } from '../core/scene';
import { ease } from '../core/ease';
import { params } from '../core/params';
import type { About } from '../game/diary';
import { stage } from '../game';
import { legs } from '../game/legs';
import { str } from '../game/strings';
import type { Stage, Where } from '../game';
import { buildCorner, buildLand, buildScenery } from './a4s2.land';
import { caster, GROUP, L, Lamp, lampMaterial, LGeo } from './a4s2.light';
import { apply, moonOnTop, sizeOf, small, start, sunStone, type Stone } from './a4s2.model';
import { HAZE } from './a4s2.mood';
import { buildPath, buildSummit, cloudGeometry, hillGeometry, hillMaterial, mountainGeometry, mountainMaterial, PATH } from './a4s2.mount';
import { Ways } from './a4s2.nav';
import { FIR, HILL, LEDGE, NEEDLE, SHOTS, SPAWN, STONES, TARN, wx, wz, type StoneId } from './a4s2.plan';
import { Play, stoneAt, WORDS } from './a4s2.play';
import { Crystals, dropMaterial, dropProp, ducksProp, fishProp, Gust, lampProp, Loose, looseTile, priceTag, ribbonProp, riceProp, ropeProp, sparrowsProp } from './a4s2.props';
import { buildSky, horizonOf, moonHalo, moonMesh, onSheet, SKY } from './a4s2.sky';
import { Small } from './a4s2.small';
import { StoneSet } from './a4s2.stones';
import { waterGeometry, waterMaterial } from './a4s2.water';
import { World } from './a4s2.world';

const plays = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a4s2', title: 'Careful What You Write',
  words: ['石', '川', '人', '山', '水', '木', '月'],
  base: 'manual',
  mood: HAZE,
  shots: { main: SHOTS.tiny, ...SHOTS },
  spawns: { south: { at: [wx(SPAWN[0], 10), 0, wz(SPAWN[1], 10)], yaw: 120 } },
  next: ['a4s3'],

  async build(ctx) {
    const g = stage(ctx, { fox: 'later', card: 'later', signs: 12 }), lamp = new Lamp(), own = { stone: ctx.ch('石'), river: ctx.ch('川'), water: ctx.ch('水'), tree: ctx.ch('木'), ground: 0, green: ctx.ch('石') };
    g.signs.stampRoom(6, '#aeb4bf'); const solid = ctx.own(lampMaterial()), stones = new StoneSet(ctx, lamp, start());
    await ctx.breathe(); buildSky(ctx); await ctx.breathe();
    for (const [side, id] of [['west', 3], ['east', 6]] as const) { const a = new LGeo(id); buildLand(a, own, side); await ctx.breathe(); lamp.ride(ctx.add(a.bakeL(), { shadow: false, material: solid })); await ctx.breathe(); }
    const b = new LGeo(5), n = buildScenery(ctx, b, own); await ctx.breathe(); buildSummit(b, own); buildPath(b, own); await ctx.breathe(); stones.model(b, { stone: own.stone });
    lamp.ride(ctx.add(b.bakeL(), { shadow: false, material: solid })); await ctx.breathe();
    const c = new LGeo(8); buildCorner(c, own); const corner = lamp.ride(ctx.add(c.bakeL(), { shadow: false, material: solid })); await ctx.breathe();
    const strokes = n.ink.mesh(ctx); if (strokes) lamp.ride(strokes);
    lamp.ride(ctx.add(hillGeometry(ctx.ch('山')), { shadow: false, material: ctx.own(hillMaterial()) })); await ctx.breathe();
    const mt = new LGeo(7); mountainGeometry(mt, ctx.ch('山')); cloudGeometry(mt); const mountain = lamp.ride(ctx.add(mt.bakeL(), { shadow: false, material: ctx.own(mountainMaterial()) })); await ctx.breathe();
    const w = new LGeo(9); waterGeometry(w, own); lamp.ride(ctx.add(w.bakeL(), { shadow: false, material: ctx.own(waterMaterial()) }));
    const moon = moonMesh(ctx); moonHalo(ctx); const crystals = new Crystals(ctx); lamp.ride(crystals.mesh); await ctx.breathe();
    // small things
    const prop = (x: LGeo) => { const m = lampProp(ctx, x, solid); m.visible = false; return m; }, how = looseTile('how2');
    const t = { tag: prop(priceTag()), rope: prop(ropeProp()), takai: new Loose(ctx, prop(how), '高い'), naka: new Loose(ctx, prop(looseTile('where')), '中'), ki: new Loose(ctx, prop(looseTile('thing')), '木'), rice: prop(riceProp()), fish: prop(fishProp()), drop: lampProp(ctx, dropProp(), ctx.own(dropMaterial())), ducks: prop(ducksProp()), sparrows: prop(sparrowsProp()), ribbon: prop(ribbonProp()), sail: new Loose(ctx, prop(looseTile('how2')), '大きい') };
    t.drop.visible = false; await ctx.breathe();
    // what throws a shadow
    const st = (id: StoneId, group: number) => lamp.add(caster(STONES[id].at, STONES[id].w * 0.54, STONES[id].h, { group, top: 0.55, pow: 5 }));
    lamp.add(caster([NEEDLE[0] + 0.15, NEEDLE[2]], 1.0, NEEDLE[1], { top: 0.12, pow: 1.1 })); lamp.add(caster([FIR[0], FIR[2]], 1.7, FIR[1], { top: 0.04, pow: 1, y: 0.5 }));
    st('A', GROUP.west); st('C1', GROUP.west); st('C2', GROUP.east); st('B', GROUP.east); st('L', GROUP.east); st('W', GROUP.east);
    const casts = { M: st('M', GROUP.M), T: st('T', GROUP.T), koishi: lamp.add(caster([-11.2, 1.72], 0.17, 0.42, { group: GROUP.west, top: 0.5, pow: 3 })), her: lamp.add(caster([0, 0], 0.2, 1, { k: 0 })) };
    const world = new World(ctx, lamp, moon, casts), kid = new Small(ctx, world, own.stone);
    let play!: Play; const ways = new Ways(ctx.nav, (who, to) => play.hop(who, to)); play = new Play(ctx, g, lamp, world, stones, ways, kid, new Gust(ctx), t); plays.set(ctx, play);

    // ── what she can use
    const V = () => ctx.player.pos.clone();
    for (const id of Object.keys(STONES) as StoneId[]) {
      const st1 = id[0] as Stone, pos = V(), stand: [number, number] = [0, 0], def = { id: `stone:${id}`, at: { pos }, lift: 0, r: 0.6, stand, priority: 0.4, when: () => play.can(st1) && (id !== 'C1' || play.s.at === 'west') && (id !== 'C2' || play.s.at === 'east'), not: () => (play.across(st1) ? ('not.4-2.far' as const) : null), use: () => { play.focus(); } };
      play.spots.push({ id, st: st1, pos, stand, def, near: 2.4 }); ctx.interact(def);
    }
    // the river's word stands on both banks, and both recesses glow when it is out: a click on the stone over there means the word, and she goes to the one on her side
    for (const [there, mine, bank] of [['C2', 'C1', 'west'], ['C1', 'C2', 'east']] as const) { const q = play.spots.find((x) => x.id === there)!; ctx.interact({ id: `stone:${there}:far`, at: { pos: q.pos }, lift: 0, get r() { return q.def.r; } /* (the world has several sizes) */, stand: play.spots.find((x) => x.id === mine)!.stand, quiet: true, priority: 0.35, when: () => play.s.at === bank && play.can('C'), not: false, use: () => { play.focus(); } }); }
    // every pale word can be taken where it is, and every empty recess can be clicked (the sentence at the lower edge does the same)
    for (const t of WORDS) {
      const st = stoneAt(t), pos = V(), spot = play.spots.find((x) => x.id === (st === 'C' ? t : st))!, def = { id: `word:${t}`, at: { pos }, lift: 0, r: 0.3, stand: spot.stand, priority: 0.75 /* the whole word and the whole recess, not only its middle: its last letter belonged to the stone */, quiet: true, touch: 'stone' as const, when: () => play.can(st) && (t !== 'C1' || play.s.at === 'west') && (t !== 'C2' || play.s.at === 'east'), not: false as const, use: () => { play.pluck(t); } };
      play.words.set(t, { pos, def }); ctx.interact(def);
    }
    ctx.on('hover', (e) => { play.over = e.id?.startsWith('word:') ? e.id.slice(5) : null; });
    legs(ctx, { far: 4.5, run: 4.6 });
    const plain = () => !small(play.s) && sizeOf(play.s) !== 'giant' && play.s.at !== 'top';
    ctx.interact({ id: 'fir', at: [FIR[0], 2.0, FIR[2] + 0.9], r: 1.25, stand: [FIR[0] + 0.5, FIR[2] + 2.1], priority: -0.1, when: () => plain() && play.s.at === 'east', use: async () => { world.shiver = Math.max(world.shiver, 0.4); audio.sfx('leaves'); await ctx.wait(0.25); if (apply(play.s, 'shake')) play.do('shake'); else { world.shiver = 1; audio.sfx('snowfall'); } } });
    ctx.interact({ id: 'small', at: { pos: kid.body.pos }, lift: 0.25, r: 0.42, near: 0.95, quiet: true, priority: 0.2, when: () => plain() && play.s.A !== '大', use: async () => { await play.greet(); } });
    ctx.interact({ id: 'sunstone', at: [STONES.T.at[0], LEDGE.y + 2.2, STONES.T.at[1] + 0.3], r: 0.9, stand: [STONES.T.at[0] - 0.05, STONES.T.at[1] + 2.0], when: () => play.s.at === 'top' && !play.done && !sunStone(play.s), use: async () => { void g.fox.do(moonOnTop(play.s) ? 'scratch' : 'tilt'); void g.tell(moonOnTop(play.s) ? 's42.moon' : 's42.dark', { again: true }); await (ctx.player as unknown as { play(x: string): Promise<boolean> }).play(moonOnTop(play.s) ? 'shake' : 'peek'); } });
    // the river, ten kilometres down: she writes on it from here
    ctx.interact({ id: 'river', at: { pos: play.valley }, lift: 0, r: 1.25, remote: true, quiet: true, priority: -0.2, label: 'River', when: () => play.s.at === 'top' && play.can('C') && play.near !== 'C', use: () => play.write() });
    ctx.interact({ id: 'on', at: [PATH[0][0], PATH[0][1] + 0.2, PATH[0][2]], r: 0.95, stand: [LEDGE.x1 - 0.15, PATH[0][2] + 0.1], label: 'Go on', when: () => play.way && play.s.at === 'top', use: async () => {
      const p = ctx.player, nav = p.nav, top = SHOTS.top; p.nav = null; void ctx.cam.play({ ...top, look: [top.look[0] + 3.0, top.look[1], top.look[2]] }, 2.6, ease.inOut); for (let i = 0; i < 3; i++) await play.hop(p, [PATH[i][0], PATH[i][1] + 0.12, PATH[i][2]]); p.nav = nav; await g.next();
    } });
    play.path = (live) => { const y = (k: number) => lamp.setShift(GROUP.path, 0, -5 * (1 - k)); if (!live) { y(1); return; } audio.sfx('grow', { pitch: -4 }); audio.sfx('chime', { delay: 1.1 }); void ctx.tween(2.2, y, ease.back); };
    lamp.setShift(GROUP.path, 0, -60);

    hints(g, play);
    play.restore(); this.shots.main = this.shots[play.shot()]; const ops = params.get('ops'); if (ops !== null) play.jump(ops.split(',').filter(Boolean));
    if (ops !== null) this.shots.main = this.shots[play.shot()];
    ctx.app.report('a4s2', () => plays.get(ctx) && !ctx.gone ? play.report() : null);
    ctx.expose('__steles', { play, world, stones, kid, g, get s() { return play.s; }, jump: (o: string[]) => { play.jump(o); this.shots.main = this.shots[play.shot()]; } });

    ctx.onUpdate((dt) => {
      play.update(dt); corner.visible = play.s.at !== 'top' && world.s > 0.5; mountain.visible = world.hk.v > 0.001; crystals.mesh.visible = world.s > 1.6 && world.day.v < 0.5;
      SKY.uHour.value.w = horizonOf(ctx.cam);
      const lit = SKY.uLit.value; lit.z = world.hk.v * Math.max(world.inner.v, world.red.v); lit.w = world.red.v; if (lit.z > 0.01) onSheet(ctx.cam, HILL[0] + 1, Math.max(14, ctx.cam.cam.position.y - 5.6), HILL[1], lit);
      // everybody who walks here is lit from where the lamp is
      if (ctx.time < play.moodFree) return; const p = ctx.player.pos, m = L.uMoon.value, dx = m.x - p.x, dy = m.y - p.y - 0.5, dz = m.z - p.z;
      let yaw = (Math.atan2(dx, dz) * 180) / Math.PI; if (yaw < 0) yaw += 360; const pitch = Math.max(14, Math.min(60, (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI));
      if (Math.abs(ctx.mood.num('sunYaw') - yaw) > 2 || Math.abs(ctx.mood.num('sunPitch') - pitch) > 2) { sunAt.sunYaw = yaw; sunAt.sunPitch = pitch; ctx.mood.set(sunAt); }
    });
  },

  early: true,
  async start(ctx) {
    const play = plays.get(ctx)!, g = stage(ctx); if (ctx.behind) { play.ground(); play.asLeft(); await ctx.opened; } if (play.lost()) play.feet(); play.ground(); play.begin();
    if (play.done) return; await ctx.opened; void g.card(); await play.arrive();
  },
});
const sunAt = { sunYaw: 0, sunPitch: 20 };

/** The seven puzzles, for the fox and for the ledger (docs/GATE.md §5). The fox follows the advice of the model, so it is right in every state. */
function hints(g: Stage, play: Play): void {
  const NAME: Readonly<Record<Stone, string>> = { A: 'stone on the left', B: 'stone about a person', C: 'stone by the river', W: 'stone by the lake', M: 'stone on the hill', L: 'stone about the moon', T: 'highest stone' };
  const at = (st: Stone): Where => ({ pos: play.face(st), lift: 0 }), kid: Where = { pos: play.kid.body.pos, lift: 0.3 }, sky: Where = [HILL[0] + 6, LEDGE.y + 1, -9];
  const target = () => { const n = play.next(); if (!n) return null; if (n.op === 'cross') { const p = play.ways.other(2.7, play.s); return { at: p as Where, thing: 'other side of the water' }; } return n.stone ? { at: at(n.stone), thing: n.stone === 'C' && play.s.at === 'top' ? 'dry valley' : NAME[n.stone] } : null; };
  const p = (n: number, about: About, think?: () => { a: Where; aName: string; b: Where; bName: string; line?: string } | null) => g.hint({
    id: `p${n}`, open: () => play.step() === n, look: target, about, show: () => play.help(), ...(think ? { think } : {}),
    act: (step) => { if (!small(play.s)) return false; const f = g.fox.body, q = target(); if (q) f.lookAt('pos' in q.at ? { pos: q.at.pos } : q.at); void f.play(step === 1 ? 'point' : 'paw'); return true; },
  });
  p(1, { verb: 'change a sentence', needs: 'two stones: a word that is true anyway is taken from one and put into the other', kanji: '小さい and 大きい are the same everywhere, so one stone can lend its word to the next', funny: 'one gigantic foot' }, () => ({ a: at('A'), aName: NAME.A, b: at('C'), bName: NAME.C, line: str('hint.eyes', { a: NAME.A, b: NAME.C }) }));
  p(2, { verb: 'take a word away', needs: 'nobody else is here, so 人 is she', kanji: '人 at the edge of the stone is the person who reads it', funny: 'mittens as big as boats' }, () => ({ a: at('B'), aName: NAME.B, b: { pos: play.ctx.player.pos, lift: 0.5 }, bName: 'courier', line: str('s42.you') }));
  p(3, { verb: 'give a word away', needs: 'what the small stone wishes for is what she needs', kanji: '大 in his arms, 大きい in his stone', funny: 'a giant bows to a tree, twice' }, () => ({ a: [NEEDLE[0], NEEDLE[1], NEEDLE[2]], aName: 'word on the high rock', b: kid, bName: 'small stone' }));
  p(4, { verb: 'read two stones as one', needs: 'the moon lies on the mountain, and the mountain is low', kanji: 'the three humps are 山', funny: 'a full moon on a molehill' }, () => ({ a: at('L'), aName: NAME.L, b: at('M'), bName: NAME.M }));
  p(5, { verb: 'change a sentence', needs: 'the moon came along and sits on the last stone, so its own stone has to say something else', kanji: '上, 中 and 下: a line, and what is over it, through it, under it', funny: 'the mountain is expensive for one second' }, () => ({ a: at('M'), aName: NAME.M, b: at('L'), bName: NAME.L }));
  p(6, { verb: 'hand a word on, or turn the sentence round', needs: 'the word that the moon gave back, or no new word at all', kanji: '日 and 山 change places, 上 becomes 下, the picture is the same', funny: 'a volcano, and hot feet' }, () => ({ a: sky, aName: 'light under the edge of the world', b: at('T'), bName: NAME.T }));
  p(7, { verb: 'put it back', needs: 'the river she made small at the beginning', kanji: '川は 大きい, letter for letter', funny: 'the lake is expensive' }, () => ({ a: play.s.at === 'top' ? { pos: play.valley, lift: 0 } : [TARN.at[0], 0, TARN.at[1]], aName: 'dry valley', b: play.s.at === 'top' ? { pos: play.ctx.player.pos, lift: 0.5 } : at('C'), bName: play.s.at === 'top' ? 'courier' : NAME.C }));
}
