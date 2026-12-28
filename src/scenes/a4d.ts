/**
 * IV-D, Already Here: the tea house whose old till turns verbs. docs/EXPANSION.md §5.3, lines docs/acts/a4d.md.
 * Numbers a4d.plan.ts · rules a4d.rules.ts · play a4d.play.ts · what the words do a4d.verbs.ts · the till a4d.till.ts, a4d.icons.ts · the kettle a4d.kettle.ts
 * who comes a4d.guests.ts · land and house a4d.place.ts · writing a4d.signs.ts · sky and clouds a4d.sky.ts
 */
import { audio } from '../audio/index.ts';
import { CH, has, type Courier } from '../chars';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { stage } from '../game';
import { Guests } from './a4d.guests';
import { Kettle } from './a4d.kettle';
import { place } from './a4d.place';
import { C, DECK, FLOOR, HOUSE, KETTLE, SHOTS, spawns, TABLE, TILL, WORDS } from './a4d.plan';
import { Play } from './a4d.play';
import { signs } from './a4d.signs';
import { small, touched } from './a4d.small';
import { Sky } from './a4d.sky';
import { Steam } from './a4d.steam';
import { Till } from './a4d.till';
import { Verbs } from './a4d.verbs';

const here = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a4d', title: 'Already Here', words: WORDS, base: 'manual', mood: { ...MOODS.dawn, sunYaw: 175.8, sunPitch: 12, night: 0, snow: 0.55, fogNear: 40, fogFar: 200, mist: 0, melt: 0, disc: 0, cast: 1, wind: 0.22, windYaw: 80, glow: 0.8, ink: '#1f1a22' }, shots: SHOTS, spawns, next: ['a4s4-home'],
  async build(ctx) {
    const g = stage(ctx, { card: 'later', ground: 'snow' }), play = new Play(ctx, g); play.sky = new Sky(ctx); await ctx.breathe(); play.p = await place(ctx); await ctx.breathe();
    signs(ctx, g, touched(g)); g.signs.stampRoom(5, '#c99763', '来'); play.kettle = ctx.actor(new Kettle({ word: C.hearth }), KETTLE.start, 0.5); await ctx.breathe(); play.till = new Till(ctx); play.till.build(); await ctx.breathe();
    play.guests = new Guests(ctx, play.kettle, () => null); play.guests.build(); await ctx.breathe(); play.verbs = new Verbs(ctx, g, play.p, play.kettle, play.s); play.guests.onChange = () => { play.verbs.cups(); play.p.tracks.visible = play.p.guide.visible = play.guests.shown; };
    ctx.nav.area(FLOOR, 0); ctx.nav.block([[TILL.at[0] - 2.0, TILL.at[2] - 0.7], [TILL.at[0] + 2.4, TILL.at[2] - 0.7], [TILL.at[0] + 2.4, TILL.at[2] + 0.7], [TILL.at[0] - 2.0, TILL.at[2] + 0.7]]);
    { const c = Math.cos(HOUSE.yaw), s = Math.sin(HOUSE.yaw), q = (x: number, z: number) => [HOUSE.at[0] + x * c + z * s, HOUSE.at[2] - x * s + z * c] as const, w = HOUSE.w / 2 + 0.1, d = HOUSE.d / 2; ctx.nav.block([q(-w, -d), q(w, -d), q(w, d + 0.1), q(-w, d + 0.1)], { y: [-1, 0.1] }); ctx.nav.area([q(-w + 0.2, -d + 0.4), q(w - 0.2, -d + 0.4), q(w - 0.1, d + 0.7), q(-w + 0.1, d + 0.7)], HOUSE.floor); ctx.nav.block({ x: q(-1.15, 0.05)[0], z: q(-1.15, 0.05)[1], r: 0.62 }); }
    ctx.nav.area([[DECK.x0 + 0.05, DECK.z0 + 0.1], [DECK.x1 - 0.05, DECK.z0 + 0.1], [DECK.x1 - 0.05, DECK.z1 - 0.05], [DECK.x0 + 0.05, DECK.z1 - 0.05]], DECK.y);
    ctx.nav.block([[TABLE.out[0] - 3.4, -0.3], [TABLE.out[0] + 3.4, -0.3], [TABLE.out[0] + 3.4, 0.9], [TABLE.out[0] - 3.4, 0.9]]);
    { const o: [number, number, number] = [0, 0, 0], src = Array.from({ length: 15 }, (_, i) => ({ at: [TABLE.out[0] + play.guests.seatX(i), DECK.y + TABLE.h + 0.09, TABLE.out[2] + play.guests.seatZ(i)] as [number, number, number], high: 1.25 })); void o; play.steam = new Steam(ctx, [...src, { at: [KETTLE.fire[0] - 0.42, KETTLE.fire[1] + 0.46, KETTLE.fire[2]], high: 1.1 }, { at: [HOUSE.at[0] - 0.9, 5.1, HOUSE.at[2] + 0.1], high: 3.6, n: 3 }]); }
    small(ctx, g, play); play.build(); play.restore((k) => store.get(`a4d.${k}`)); this.shots.main = SHOTS.main; here.set(ctx, play); ctx.expose('__a4d', play);
  },
  async start(ctx) {
    const play = here.get(ctx)!, g = play.g; (ctx.player as Courier).wearing('back'); play.first(); g.fox.follow(); audio.loop('wind', 0.25); await ctx.opened; for (const c of ['skin', 'cheeks', 'dress'] as const) if (!has(c)) ctx.reveal.set(CH[c], 1); /* so far up she has her colours, also for whoever opens only this page */ play.tune(); await play.arriveHere();
  },
  update(dt, ctx) { here.get(ctx)?.update(dt); },
});
