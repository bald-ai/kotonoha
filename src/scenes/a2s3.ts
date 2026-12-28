/**
 * II-3 "The Cat Loves the Fish": the Paper Theatre. She is the director; the puppets do exactly what is written, and so does the sky.
 * Spec: docs/acts/act2.md §4. Numbers: a2s3.plan.ts · river and hills: a2s3.place.ts · sky: a2s3.sky.ts · audience: a2s3.crowd.ts · the evening: a2s3.story.ts
 * The theatre as a machine: src/game/theatre
 */
import { Frog, Kachi, Nagi } from '../chars';
import { worldMaterial } from '../core/materials';
import { defineScene } from '../core/scene';
import { stage } from '../game';
import { flame } from './a2s3.flame';
import { buildDeck, FRAME, houseLit, LAMPS, Theatre } from '../game/theatre';
import { River } from '../game/theatre/river';
import { Hand } from '../game/pool/hand';
import { ink } from '../ink/app';
import { paperLantern } from '../kit/arch';
import { Crowd, Glows } from './a2s3.crowd';
import { AT, SHOTS, WATER } from './a2s3.plan';
import { buildPlace, ISLETS, land } from './a2s3.place';
import { Heaven } from './a2s3.sky';
import { DAY, Story } from './a2s3.story';

/** Every word and every little word that can hang on the rail. The second が is for bumping heads. */
export const PLATES = ['neko', 'sakana', 'tsuki', 'inu', 'kitsune', 'kaeru', 'tori', 'kuma', 'obake', 'anata', 'ringo', 'onigiri', 'hana', 'kasa', 'hako', 'fune', 'ie', 'yama', 'kawa', 'hon', 'sora', 'naka', 'ue', 'shita', 'ookii', 'chiisai',
  'ga', 'ga2', 'o', 'ni', 'to', 'no', 'wa', 'mo', 'taberu', 'miru', 'neru', 'noru', 'suki', 'odoru', 'oikakeru', 'ageru', 'hairu', 'kakureru', 'yomu', 'kaku', 'iru', 'aru', 'desu'] as const;
const DECK = [-10.4, -2.6, 10.6, 4.1] as const;
const stories = new WeakMap<object, Story>();

export default defineScene({
  id: 'a2s3',
  title: 'The Cat Loves the Fish',
  words: ['来', 'ねこ', 'さかな', '朝', '夜', 'つき', 'かえる', '好き', 'あなた', '花'],
  base: 'manual',
  mood: DAY,
  shots: SHOTS,
  spawns: { west: { at: [AT.spawn[0], AT.spawn[1], AT.spawn[2]], yaw: 80 } },
  next: ['a2s4'],
  async build(ctx) {
    const g = stage(ctx, { signs: 24 }), word = ctx.ch('来'), night = ctx.ch('夜');
    await ctx.breathe(); for (const _ of ink.atlas.warm('来朝夜雪日花好林森休明', 1)) await ctx.breathe(); // the big signs, one after the other
    const place = await buildPlace(ctx, { lamp: night });
    const river = new River(ctx, { word: night, level: WATER, shot: SHOTS.main, moon: [AT.moon[0], AT.moon[2]], deck: DECK, islets: ISLETS }); await ctx.breathe();
    buildDeck(ctx, { x0: DECK[0], z0: DECK[1], x1: DECK[2], z1: DECK[3], water: WATER, word: night });
    await ctx.breathe();
    const glows = new Glows(ctx, 26), crowd = new Crowd(ctx, { word: night, river, level: WATER, glows }); await ctx.breathe(); const heaven = new Heaven(ctx, { night, moon: ctx.ch('つき'), glows });
    await ctx.breathe();
    const late: { story?: Story } = {};
    const t = new Theatre(ctx, {
      word, plateWord: word, plates: PLATES, words: { neko: ctx.ch('ねこ'), sakana: ctx.ch('さかな'), tsuki: ctx.ch('つき'), kaeru: ctx.ch('かえる'), anata: ctx.ch('あなた'), hana: ctx.ch('花') },
      scenery: (part) => (part === 'branch' ? ctx.ch('花') : undefined),
      out: { sfx: (n, o) => late.story?.out.sfx?.(n, o), crowd: (r, k) => late.story?.out.crowd?.(r, k), bites: (n) => late.story?.out.bites?.(n), shake: (k) => late.story?.out.shake?.(k), night: () => late.story?.out.night?.() ?? true, snow: () => late.story?.out.snow?.() ?? false, marked: (c, f) => late.story?.out.marked?.(c, f), tongue: async (c, s) => { await late.story?.out.tongue?.(c, s); } },
    });
    await t.company();
    { // the lantern on the last post, beside her place. It belongs to the house and goes out with it
      const l = ctx.geo(9), [x, y, z] = AT.corner; l.paint({ word: night, kind: 'wood', color: '#5f3d2c' });
      l.tube([[x + 0.32, 0.5, z], [x + 0.32, y + 0.2, z], [x + 0.28, y + 0.48, z], [x + 0.12, y + 0.60, z], [x, y + 0.50, z]], 0.034, { sides: 6 }); l.group(() => { paperLantern(l, { r: 0.25, word: night, lit: true, cord: 0.12 }); }).at([x, y + 0.50, z]);
      ctx.prop(l, { shadow: false, material: ctx.own(worldMaterial(houseLit(t.box.house))) }); ctx.light([x, y + 0.12, z], { r: 1.7, word: LAMPS });
    }
    river.house = t.box.house; river.mirrorPuppet(t.box.puppet); river.mirror(t.box.screen.mesh, t.box.screen.paint, 1);
    // people
    const kachi = ctx.actor(new Kachi({ word: night, scale: 1.3 }), [...AT.kachi], 0.5); kachi.cupboard = false; await ctx.breathe();
    const frog = async (s: 'か' | 'え' | 'る', i: number): Promise<Frog> => { const f = ctx.actor(new Frog(s, { word: ctx.ch('かえる'), scale: 1.6 }), [...AT.frogs[i]] as [number, number, number], Math.PI); f.nav = null; await ctx.breathe(); return f; };
    const frogs = [await frog('か', 0), await frog('え', 1), await frog('る', 2)] as const, nagi = ctx.actor(new Nagi({ word: night, scale: 1.25 }), [-15.5, 0.1, 4.6], 1.2); nagi.staff = 'none'; nagi.nav = null; nagi.settle('ride'); await ctx.breathe();
    const hand = ctx.actor(new Hand(word), [AT.hand[0], 0.36, AT.hand[2]], 0.35); hand.nav = null; hand.scale = 0.5; hand.level = 0.36;
    await ctx.breathe();
    // where feet may go
    ctx.nav.area([[-10.2, 1.7], [10.2, 1.7], [10.2, 3.7], [-10.2, 3.7]], 0); ctx.nav.area([[8.5, 1.8], [10.2, 1.8], [10.2, -2.4], [8.5, -2.4]], 0); ctx.nav.area([[-20, -1], [-10, -1], [-10, 6], [-12.6, 9], [-20, 9]], (x, z) => Math.max(0, land(x, z)));
    const road = ctx.nav.area([[9.4, -2.0], [10.4, -2.0], [12.7, -5.0], [18.2, -28], [16.2, -28], [10.8, -5.0]], (_, z) => (z > -3 ? 0 : Math.max(WATER + 0.06, (z + 3) * 0.55)), { on: false });
    // the story
    const story = (late.story = new Story(ctx, { t, crowd, heaven, river, glows, lantern: place.lantern, kachi, frogs, nagi, hand })); stories.set(ctx, story);
    story.road = (on) => { road.on = on; };
    story.ring = g.ring({ id: 'love', at: [FRAME.at[0], FRAME.at[1] - 0.02, FRAME.at[2] + 0.05], r: 0.60, drawn: false, keep: true, only: ['好'], thing: 'empty frame', when: () => story.step === 6 && story.hands && !g.is('love'), signs: { 好: async (a) => { await story.love(a.live); } } });
    flame(ctx, (i) => t.cards.char(i) || (story.hands && story.gapAt(i) ? '?' : ''));
    story.hints(); story.restore(); { let first = true; ctx.onUpdate(() => { if (first) { first = false; story.daylight(); } }); }
    (ctx as unknown as { theatre: Theatre; story: Story }).theatre = t; (ctx as unknown as { story: Story }).story = story;
  },
  early: true,
  async start(ctx) { await stories.get(ctx)?.run(); },
});
