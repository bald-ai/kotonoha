/** III-D Nothing Begins with N: the night train. docs/EXPANSION.md §4, docs/STORY.md. Layout: a3d.plan.ts. */
import { audio } from '../audio/index.ts';
import { Beru } from '../chars/beru';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { stage } from '../game';
import { LampLetters, Lights } from '../game/lamps';
import { clouds, tunnel } from './a3d.away';
import { C, P, PLATFORM, shots, spawns, TOP, WORDS } from './a3d.plan';
import { Play } from './a3d.play';
import { Ride } from './a3d.ride';
import { Sky } from './a3d.sky';
import { Steam } from './a3d.steam';
import { top, vale } from './a3d.vale';
import { Wire } from './a3d.wire';
import { yard } from './a3d.yard';

export const NIGHT = { ...MOODS.snowNight, fogNear: 8, fogFar: 110, mist: 0.8, mistTop: 2.0, snowfall: 0.4, wind: 0.1, sunYaw: 150, sunPitch: 36, skyLow: '#43538f', skyHigh: '#111a42', fog: '#4c5f96', light: '#8b9ed2', shade: '#27356a', melt: 1, disc: 0, horizon: 0.42 } as const;
const here = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a3d', title: 'Nothing Begins with N', words: WORDS, base: 'manual', mood: NIGHT, shots, spawns, next: ['a4s1'],
  async build(ctx) {
    const g = stage(ctx, { card: 'later', sheets: 6, signs: 60, ground: (x) => (x > -100 ? 'wood' : 'snow'), warm: '上下車力' }), letters = new LampLetters(ctx, 80, { halo: 1.5 }), sky = new Sky(ctx), L = new Lights(ctx); await ctx.breathe();
    const y = await yard(ctx, sky, L); await ctx.breathe(); await vale(ctx, sky, L); await ctx.breathe(); await top(ctx, sky, L); await ctx.breathe(); await clouds(ctx, sky); await ctx.breathe(); const dark = await tunnel(ctx); await ctx.breathe();
    const p = new Play(ctx, g, letters); p.yard = y; p.sky = sky; p.L = L; p.wire = new Wire(ctx, letters); p.steam = new Steam(ctx); p.beru = ctx.actor(new Beru({ word: C.beru }), P.beru, -0.3); await ctx.breathe(); p.build(); p.ride = new Ride(p); p.ride.tunnel = dark; await ctx.breathe(); L.build();
    const [lx, ly, lz] = P.lever; for (const [id, dx, dy] of [['上', -0.56, 0.72], ['下', 0.56, 0.36]] as const) g.sign({ id: `lever.${id}`, text: id, at: [lx + dx, ly + dy, lz + 0.135], size: 0.42, style: 'paint', color: '#f0c65c', touch: false });
    ctx.nav.area(PLATFORM, P.platform.y); ctx.nav.area([[TOP.x - 13, 1.6], [TOP.x + 12, 1.6], [TOP.x + 12, 5], [TOP.x - 13, 5]], 0);
    ctx.zone([[TOP.x + 9.6, 1.6], [TOP.x + 12, 1.6], [TOP.x + 12, 5], [TOP.x + 9.6, 5]], { enter: () => { if (p.up && p.is('far')) { p.mark('out'); void g.next(); } } });
    here.set(ctx, p); ctx.expose('__a3d', p);
  },
  async start(ctx) {
    const p = here.get(ctx)!, g = p.g; p.restore((k) => store.get(`a3d.${k}`)); audio.loop('snow', 0.25); await ctx.opened;
    if (!g.is('card')) { g.mark('card'); await g.card(); void g.tell('d3.arrive'); } void p.resume();
  },
  update(dt, ctx) { here.get(ctx)?.update(dt); },
});
