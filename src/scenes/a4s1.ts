/**
 * IV-1, "Four Kinds of Weather": the garden of four seasons.
 *
 *   a4s1.data.ts    where everything is               a4s1.model.ts   the puzzle as a state machine, proven by test/a4s1-model.test.mjs
 *   a4s1.season.ts  four seasons live: zones, fronts  a4s1.play.ts    what she can do, and what the world does then
 *   a4s1.land.ts    ground, rocks, pond               a4s1.life.ts    bear, gardener, fox, help        a4s1.cast.ts  how the bear is made
 *   a4s1.plants.ts  everything that grows             a4s1.signs.ts   everything written
 *   a4s1.things.ts  screen, box, boards, bed, mist    a4s1.sky.ts     four skies, gold leaf
 *
 * For pictures: #sea=冬秋春夏 hangs seasons on S, E, W, N (- = none) · &bed planted · &ice the pond may freeze · &eaten · &ever=春夏 ghosts on the screen
 */
import type { Shot } from '../core/camera';
import { defineScene, type SceneCtx } from '../core/scene';
import { MOODS, type MoodSpec } from '../core/mood';
import { params } from '../core/params';
import { stage } from '../game';
import { legs } from '../game/legs';
import { ink } from '../ink/app';
import { store } from '../core/store';
import { rng } from '../kit/geo';
import { birds, Nature } from '../kit/nature';
import { AT, LEDGE, QUARTERS, land } from './a4s1.data';
import { buildLand } from './a4s1.land';
import { Border, evening, otherLeaves, Snowman, Sparrows, Wade } from './a4s1.extras';
import { BearLife, FoxLife, GardenerLife, help } from './a4s1.life';
import { start, YEAR, type Sign } from './a4s1.model';
import { floating, meadow, piles, pines, plum, scenery, seasonTree, type Kit } from './a4s1.plants';
import { Play } from './a4s1.play';
import { Beds, Cards, SeaMats, Seasons, SGeo, SStrokes } from './a4s1.season';
import { buildSky } from './a4s1.sky';
import { bed, fittings, icicles, mist, paintings, panelAt, panelFrame } from './a4s1.things';

const CALM: MoodSpec = { ...MOODS.day, disc: 0, fogNear: 60, fogFar: 240, mist: 0, leaves: 0 };
/** Before anything has a name it is early on a winter morning: rose on the paper, mist at the feet of the two cliffs, and a low sun behind them, so that everything throws a long blue shadow over the snow. The first season blows it away. */
const HAZE: Partial<MoodSpec> = { paper: '#fde8d8', ink: '#24265e', shade: '#dcc6d2', sunYaw: 125, sunPitch: 13, fogNear: 7, fogFar: 70, mist: 0.82, mistTop: 1.6, melt: 0 };
/** Light of the hour each season stands for: morning, noon, late afternoon, dusk · none · the whole year. */
export const HOURS: readonly Partial<MoodSpec>[] = [
  { sunYaw: -42, sunPitch: 42, wind: 0.32 }, { sunYaw: -20, sunPitch: 60, wind: 0.22 }, { sunYaw: -66, sunPitch: 27, wind: 0.5 }, { sunYaw: -52, sunPitch: 35, wind: 0.2 }, { wind: 0.25, ...HAZE }, { sunYaw: -46, sunPitch: 38, wind: 0.3 },
].map((h) => ({ paper: CALM.paper, ink: CALM.ink, shade: CALM.shade, fogNear: CALM.fogNear, fogFar: CALM.fogFar, mist: 0, ...h }));
/** `up` = the same place in an upright window, like a hanging scroll: width of the picture, middle of it (x, y). */
const near = (look: readonly [number, number, number], w: number, pitch = 17, up?: readonly [w: number, x: number, y: number]): Shot => ({ look, yaw: 0, pitch, fov: 22, frame: [w, (w * 9) / 16], ...(up ? { tall: { look: [up[1], up[2], look[2]] as const, frame: [up[0], up[0] * 1.34] as const } } : {}) });
/** Upright, the wide picture shows two thirds of the garden and goes along with her. */
const MAIN: Shot = { ...near([-0.2, 3.3, -0.4], 28.4), frame: [28.4, 16], tall: { look: [1.9, 5.2, -0.4], frame: [18.2, 24.4], follow: 0.95, dead: [0.16, 0.5], limit: [-6.2, -0.4, 5.6, -0.4] } };
interface Cast { play: Play; bear: BearLife; stone: GardenerLife; fox: FoxLife; man: Snowman }
/** One cast per visit: when she comes here straight from here, the old visit ends after the new one has been built. */
const casts = new WeakMap<SceneCtx, Cast>();

export default defineScene({
  id: 'a4s1', title: 'Four Kinds of Weather',
  words: ['春', '夏', '秋', '冬', '石', '熊'],
  base: 'manual',
  mood: { ...CALM, ...HOURS[4] },
  shots: {
    main: MAIN,
    all: { ...near([-0.2, 3.9, -0.8], 31, 17, [26, -0.2, 7.4]), frame: [31, 17.4] },
    // before the garden has a season: one stone with one word, and then one tree with one empty place
    plate: { ...near([-2.6, 1.25, 7.8], 11.6, 14, [9.2, -2.9, 2.3]), near: false }, first: near([0.1, 1.75, 6.2], 16.4, 14, [11, 0.4, 2.8]), pond: near([-2.6, 1.2, 2.2], 16, 17, [12.5, -2.6, 2.6]), bed: near([7.8, 2.3, 0.2], 14, 17, [10.8, 7.6, 3.0]), bear: near([-7.3, 1.8, -0.6], 13, 17, [9.6, -8.2, 2.6]),
    top: near([0.9, 6.2, -9.6], 11.5, 11, [9.4, 0.9, 7.0]), two: near([0.9, 5.95, -9.6], 8.2, 9, [7.6, 0.9, 6.7]), old: near([-1.45, 0.75, 9.4], 4.4, 12, [3.6, -1.35, 1.2]), box: near([7.6, 0.7, 3.2], 6, 17, [4.8, 7.4, 1.3]),
    // behind the title: the same garden, a little higher in the picture, or she and the first tree stand under 'Go on'
    title: { ...near([-0.2, 1.5, -0.4], 28.4), frame: [28.4, 16], near: false, tall: { look: [1.9, 3.0, -0.4], frame: [18.2, 24.4], follow: 0.95, dead: [0.16, 0.5], limit: [-6.2, -0.4, 5.6, -0.4] } },
    // a tree while the fan is open for it: in the wide picture the leaves lay on its plate, on what is written there, and on her
    treeS: { ...near([1.9, 1.0, 7.2], 13, 15, [7.4, 1.5, 0.4]), near: false }, treeE: { ...near([10.3, 1.35, 4.5], 13, 15, [7.4, 10.2, 0.7]), near: false }, treeW: { ...near([-10.5, 1.3, 6.5], 13, 15, [7.4, -10.4, 0.7]), near: false }, treeN: { ...near([4.4, 3.6, -6.2], 13, 15, [7.4, 4.2, 3.0]), near: false },
    roll: { ...near([4, 1.6, 0.4], 17), follow: 1, dead: [0.12, 0.2], limit: [-6.6, -0.6, 4.4, 1.4], tall: { look: [4, 3.4, 0.4], frame: [12, 16] } },
  },
  spawns: { south: { at: AT.spawn, yaw: 180 }, screen: { at: [AT.screen[0], 4.9, AT.screen[2] + 0.7], yaw: 0 } },

  async build(ctx) {
    const phone = (): void => { const a = ctx.app, x = a.height < 480 && a.width > 1.8 * a.height ? -3.0 : -0.2; if (MAIN.look[0] !== x) { MAIN.look = [x, 3.3, -0.4]; if (ctx.cam.shot === MAIN) void ctx.cam.play('main', 0.4); } };
    phone(); ctx.onUpdate(phone);
    stage(ctx, { signs: 60 }); // signs that will appear later are painted now, a few at a time
    for (const _ of ink.atlas.warm('春夏秋冬椿榎楸柊林森休椛橋喬木人花水氷今雪葉中石高はですもあるがになたねい。', 3)) { void _; await ctx.breathe(); }
    const sea = new Seasons(ctx), mats = new SeaMats(sea, ctx), beds = new Beds(ctx, mats);
    const kit = (seed: number): Kit => { const g = new SGeo(seed), s = new SStrokes(), n = new Nature(ctx, { seed, ground: land }); n.g = g; (n as unknown as { ink: SStrokes }).ink = s; return { g, s, n, c: new Cards() }; };
    const put = async (k: Kit, shadow = true) => { if (k.g.nv) beds.solid(k.g, { shadow }); await ctx.breathe(); beds.cards(k.c); await ctx.breathe(); beds.strokes(k.s); if (k.n.needle.n) k.n.needle.mesh(ctx); await ctx.breathe(); };
    buildSky(ctx, sea, this.shots.main);
    await ctx.breathe();
    const a = kit(1), ground = await buildLand(ctx, beds, mats, a.g, a.s, a.n); await put(a);
    const b = kit(2); for (const [i, q] of QUARTERS.entries()) { const p = AT[q]; seasonTree(b, [p[0], q === 'N' ? LEDGE : land(p[0], p[2]), p[2]], q, i + 1); await ctx.breathe(); }
    await put(b);
    const c = kit(3); await scenery(c, () => ctx.breathe()); const blossom = plum(c); await ctx.breathe(); pines(c); await put(c);
    const d = kit(4); await meadow(d, () => ctx.breathe()); await put(d);
    const w = kit(7); floating(w); piles(w); await put(w, false);
    const e = kit(5), faces = fittings(e); await ctx.breathe(); bed(e, rng(9)); await put(e);
    const f = kit(8); paintings(f); await ctx.breathe(); mist(f.g); icicles(f.g); await put(f, false);
    const r = rng(33), pick = <T,>(l: readonly T[]) => r.pick(l);
    beds.drift(420, () => ({ at: [r.range(0, 31), r.range(0, 9.2), r.range(0, 21)], size0: r.range(0.75, 1.25) * 0.15, c: [pick(['#f7c3ce', '#fbdde1', '#f3a9bb']), pick(['#fff3b0', '#fffbe0']), pick(['#c93f24', '#e98734', '#f1b04a', '#a92c1c']), '#ffffff'], shape: ['oval', 'dab', 'maple', 'dab'], size: [0.80, 0.22, 0.95, 0.40] }));
    birds(ctx, { from: [-26, 8.5, -24], to: [27, 11.5, -30], count: 7, seconds: 52, size: 0.42, spread: 1.1 });
    const panels = [0, 1, 2, 3].map((i) => { const g = new SGeo(6); panelFrame(g); const m = ctx.prop(g.bake(), { material: mats.solid.material, depth: mats.solid.depth }), p = panelAt(i); m.position.set(p.at[0], p.at[1], p.at[2]); m.rotation.y = p.yaw; return m; });
    await ctx.breathe();

    legs(ctx, { far: 4.5, run: 4.6 });
    const play = new Play(ctx, { sea, mats, land: ground, faces, blossom, panels });
    play.light = (n, sec) => { const m = HOURS[n]; if (sec) void ctx.mood.to(m, sec); else ctx.mood.set({ ...CALM, ...m }); };
    await ctx.breathe();
    const bear = new BearLife(ctx, play); await ctx.breathe();
    const stone = new GardenerLife(ctx, play), fox = new FoxLife(ctx, play);
    play.ears = {
      plate: (on, live) => { if (on && live) void fox.down(); void stone.wake(on, live); },
      changed: (_was, live) => { if (live) bear.refuse(); },
      fruit: (at) => { if (at === 'eaten') { play.show('bear', 23, 2); void bear.breakfast().then(() => { play.hold = 0; }); } if (at === 'snip') void stone.snip(); },
      sown: (ok) => { if (ok) void stone.kneel(); else stone.no(); },
      year: () => stone.year(), top: () => evening(ctx, play),
    };
    otherLeaves(ctx, play, stone); new Wade(ctx, play); new Border(ctx, play); new Sparrows(ctx, play); const man = new Snowman(ctx, play);
    help(play);
    const cast: Cast = { play, bear, stone, fox, man }; casts.set(ctx, cast);
    ctx.expose('__sea', sea); ctx.expose('__garden', cast);
    ctx.app.report('garden', () => play.report());
  },

  early: true,
  start(ctx) {
    ctx.reveal.set(0, 0); // as on the first visit: the seasons are painted at the strength of this channel, and the engine turns it down to nothing for whoever comes back with a word (the whole garden was paper until its end: 25 December)
    const k = casts.get(ctx)!; k.play.open();
    const want = params.get('sea');
    if (want) { // a picture
      const t = [...want].map((x) => (YEAR.includes(x as Sign) ? (x as Sign) : '')), has = (x: string) => params.has(x);
      k.play.s = { ...start(), t: { S: t[0] ?? '', E: t[1] ?? '', W: t[2] ?? '', N: t[3] ?? '' }, got: '春夏秋冬', awake: true, planted: has('bed'), mark: has('ice'), fruit: has('eaten') ? 'eaten' : has('nose') ? 'atBear' : 'tree' };
      k.play.ever = [...(params.get('ever') ?? ''), ...t].join(''); k.play.restore();
    }
    k.bear.restore(); k.stone.restore(); k.man.restore();
    if (ctx.behind && !want) { ctx.cam.cut('title'); void ctx.opened.then(() => { if (!ctx.gone) void ctx.cam.play(k.play.seen, 1.8); }); } else if (!want) ctx.cam.cut(k.play.seen);
    void (async () => {
      await ctx.opened; if (ctx.gone || want) return;
      const g = k.play.g, s = (): typeof k.play.s => k.play.s;
      if (!s().got && !s().awake) { g.show('turn', { to: 'plate:gardener', until: () => s().awake, after: 3.0 }); await ctx.wait(0.3); void k.fox.opening(); }
      else k.play.teach();
    })();
    void store;
  },
});
