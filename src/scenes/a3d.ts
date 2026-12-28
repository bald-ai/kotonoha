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
import { Ring } from './a3d.ring';
import { Sky } from './a3d.sky';
import { Shower, Steam } from './a3d.steam';
import { family, top, vale } from './a3d.vale';
import { Wire } from './a3d.wire';
import { yard } from './a3d.yard';

export const NIGHT = { ...MOODS.snowNight, fogNear: 8, fogFar: 110, mist: 0.8, mistTop: 2.0, snowfall: 0.4, wind: 0.1, sunYaw: 150, sunPitch: 36, skyLow: '#43538f', skyHigh: '#111a42', fog: '#4c5f96', light: '#8b9ed2', shade: '#27356a', melt: 1, disc: 0, horizon: 0.42 } as const;
const here = new WeakMap<SceneCtx, Play>();

export default defineScene({
  id: 'a3d', title: 'Nothing Begins with N', words: WORDS, base: 'manual', mood: NIGHT, shots, spawns, next: ['a4s1'],
  async build(ctx) {
    const again = !!store.get('a3d.out'), g = stage(ctx, { card: 'later', sheets: 6, signs: 60, ground: (x) => (x > -100 ? 'wood' : 'snow'), warm: '上下車力' }), letters = new LampLetters(ctx, again ? 124 : 82, { halo: 1.5 }), sky = new Sky(ctx), L = new Lights(ctx); await ctx.breathe();
    const y = await yard(ctx, sky, L); await ctx.breathe(); await vale(ctx, sky, L); await ctx.breathe(); await top(ctx, sky, L); await ctx.breathe(); await clouds(ctx, sky); await ctx.breathe(); const dark = await tunnel(ctx); await ctx.breathe();
    const p = new Play(ctx, g, letters); p.yard = y; p.sky = sky; p.L = L; p.wire = new Wire(ctx, letters); await ctx.breathe(); p.steam = new Steam(ctx); p.shower = new Shower(ctx); await ctx.breathe(); p.beru = ctx.actor(new Beru({ word: C.beru }), P.beru, -0.3); await ctx.breathe(); await p.build(again); await ctx.breathe(); p.ring = new Ring(p, family(ctx, L)); await ctx.breathe(); p.ride = new Ride(p); p.ride.tunnel = dark; await ctx.breathe(); L.build();
    const [lx, ly, lz] = P.lever; for (const [id, dx, dy] of [['上', -0.56, 0.72], ['下', 0.56, 0.36]] as const) g.sign({ id: `lever.${id}`, text: id, at: [lx + dx, ly + dy, lz + 0.135], size: 0.42, style: 'paint', color: '#f0c65c', touch: false });
    g.sign({ id: 'cart', text: '車', at: [P.plate[0], P.plate[1], P.plate[2] + 0.04], size: 0.74, style: 'paint', color: '#f0c65c', touch: false });
    // Beru's list: one word for every sign. He has got as far as ン
    { const [x, y, z] = P.list, w = ['アイス', 'エンジン', 'コーヒー', 'チケット', 'ベル', 'ボタン', 'ホテル', 'ワイン'], at = (cx: number, cy: number): [number, number, number] => [x + cx, y + cy, z + 0.055]; w.forEach((t, i) => { const c = Math.floor(i / 4), r = i % 4, x0 = -1.10 + c * 1.17, yy = 0.92 - r * 0.36; g.sign({ id: `list.${t}.a`, text: t[0], at: at(x0 + 0.13, yy), size: 0.26, style: 'paint', color: '#ffcf6a', touch: false }); g.sign({ id: `list.${t}`, text: t, at: at(x0 + 0.29 + t.length * 0.086, yy - 0.02), size: 0.17, style: 'paint', color: '#e9e2d0', touch: false }); }); g.sign({ id: 'list.n', text: 'ン', at: at(-0.84, -0.78), size: 0.64, style: 'paint', color: '#ff9a72', touch: false }); ['ンア', 'ンキ', 'ンム', 'ンロ'].forEach((t, i) => g.sign({ id: `list.x${i}`, text: t, at: at(-0.24 + i * 0.405, -0.80 + (i % 2) * 0.04), size: 0.215, style: 'paint', color: '#8d8fa0', touch: false })); }
    ctx.interact({ id: 'back', at: [P.back[0], P.back[1] + 0.7, P.back[2]], r: 0.42, stand: [P.back[0] - 0.1, P.back[2] + 0.75], label: 'The way back', when: () => !p.busy && !p.up, use: () => { void g.turnBack(); } });
    ctx.nav.area(PLATFORM, P.platform.y); ctx.nav.block({ x: P.back[0], z: P.back[2], r: 0.16 }); ctx.nav.area([[TOP.x - 13, 1.6], [TOP.x + 12, 1.6], [TOP.x + 12, 5], [TOP.x - 13, 5]], 0);
    // the post at the top: 上 is the white path, 下 the yard again. A click on the first lamp of the path is enough, too
    { const [a, , b] = P.ways, x = TOP.x + a, free = (): boolean => p.up && p.is('far') && !p.busy && !p.leaving, on = (): void => { void p.her.walkTo([TOP.x + 10, 3]); }; for (const [id, dx, dy] of [['上', 0.06, 1.13], ['下', -0.04, 0.61]] as const) g.sign({ id: `ways.${id}`, text: id, at: [x + dx, dy, b + 0.135], size: 0.34, style: 'paint', color: '#f0c65c', touch: false });
      ctx.interact({ id: 'up', at: [x, 1.28, b + 0.1], r: 0.36, remote: true, sign: '上', when: free, use: on }); ctx.interact({ id: 'up:lamp', at: [TOP.x + 9.6, 1.9, 1.4], r: 1.0, remote: true, quiet: true, when: free, use: on }); ctx.interact({ id: 'down', at: [x, 0.74, b + 0.1], r: 0.36, remote: true, sign: '下', when: free, use: () => { void p.down(); } }); ctx.nav.block({ x, z: b, r: 0.2 }); }
    ctx.zone([[TOP.x + 8.4, 1.6], [TOP.x + 12, 1.6], [TOP.x + 12, 5], [TOP.x + 8.4, 5]], { enter: () => { if (p.back) p.back = false; else if (p.up && p.is('far')) void p.goodbye(); } });
    here.set(ctx, p); ctx.expose('__a3d', p);
  },
  early: true,
  async start(ctx) {
    const p = here.get(ctx)!, g = p.g; p.restore((k) => store.get(`a3d.${k}`)); p.back = p.up && g.is('far') && p.her.pos.x > TOP.x + 8.4; audio.loop('snow', 0.25); await ctx.opened;
    if (!g.is('card')) { g.mark('card'); await g.card(); void g.tell('d3.arrive'); } void p.resume();
  },
  update(dt, ctx) { here.get(ctx)?.update(dt); },
});
