/** III-1 One Passenger: the cable car. docs/acts/act3.md §3, docs/STORY.md. Layout: a3s1.plan.ts. */
import { audio } from '../audio/index.ts';
import { Beru } from '../chars/beru';
import { LanternOne, LOOKS } from '../chars/lantern';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { circle, type V2 } from '../kit/geo';
import { Cabin } from './a3s1.cabin';
import { Car } from './a3s1.car';
import { Crew, NIGHT_AIR } from './a3s1.crew';
import { flame } from './a3s1.flame';
import * as land from './a3s1.land';
import { Moon } from './a3s1.moon';
import { C, DOCK, DOCK2, FLOOR, ORDER1, ORDER2, P, PLATFORM, shots, spawns, STATION, WORDS } from './a3s1.plan';
import { Night } from './a3s1.sky';

interface Here { m: Crew; cabin: Cabin; moon: Moon; night: Night }
const here = new WeakMap<SceneCtx, Here>();

export default defineScene({
  id: 'a3s1', title: 'One Passenger', words: WORDS, base: 'manual',
  mood: { ...MOODS.snowNight, ...NIGHT_AIR, wind: 0.12, sunYaw: 160, sunPitch: 30, skyLow: '#4a4f86', skyHigh: '#111b42', fog: '#5a649c', melt: 1, disc: 0, horizon: 0.42 },
  shots, spawns, next: ['a3s2'],
  async build(ctx) {
    const m = new Crew(ctx), night = new Night(ctx), out: Partial<land.Land> = {}; m.night = night;
    await ctx.breathe(); const brush = await land.lower(ctx, night, out); await ctx.breathe(); await land.upper(ctx, night, out, brush); await ctx.breathe(); await land.away(ctx, night, out); await ctx.breathe();
    const ads = m.goods.words.length; m.car = ctx.actor(new Car(ORDER1, 0, ads)); m.car.dock(DOCK.low); m.car2 = ctx.actor(new Car(ORDER2, C.car2, ads)); m.car2.dock(DOCK2.at); await ctx.breathe();
    m.chika = ctx.actor(new LanternOne({ ...LOOKS.chika, word: C.chika }, 'chika'), m.car.to3([1.3, 0.12, 0.12]), 0.5); m.beru = ctx.actor(new Beru({ word: C.soup }), P.beru, -0.5); await ctx.breathe();
    // where feet may go
    const nav = ctx.nav, box = (at: readonly [number, number, number], w: number, d: number, yaw = 0): V2[] => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [at[0] + x * Math.cos(yaw) + z * Math.sin(yaw), at[2] - x * Math.sin(yaw) + z * Math.cos(yaw)] as V2);
    nav.area(PLATFORM, 0); nav.area(STATION, P.top); nav.block(box(P.sign1, 3.4, 0.3, 0.06)); nav.block(box(P.sign2, 3.4, 0.3, 0.1)); nav.block(box(P.machine, 2.4, 1.3)); nav.block(box(P.lever, 0.7, 0.35)); nav.block(box(P.hut, 2.6, 1.9)); nav.block({ x: P.clock[0], z: P.clock[2], r: 0.2 }); nav.block({ x: P.wheel1[0] - 1.25, z: P.wheel1[2], r: 0.42 });
    for (const [x, , z] of [P.wheel1, [P.wheel2[0], 0, P.wheel2[2]] as const]) for (const s of [-1, 1]) for (const e of [-1, 1]) nav.block({ x: x + e * 1.05, z: z + s * 1.5, r: 0.13 });
    for (const [x, , z] of P.firs) nav.block({ x, z, r: 0.5 }); void circle;
    const cabin = new Cabin(m, out); cabin.build(); await ctx.breathe(); const moon = new Moon(m, out); moon.build(); await ctx.breathe(); cabin.arrived = () => { void moon.arrive(); };
    signs(ctx, m, out as land.Land); flame(ctx, moon.heap, m.beru, () => m.is('round2'));
    here.set(ctx, { m, cabin, moon, night }); Object.defineProperty(ctx, 'trip', { value: { m, cabin, moon, night }, configurable: true }); // for tests and pictures
    // stepping into the car is a picture of its own
    const d = DOCK.low, at = (): boolean => !m.is('go') && !ctx.app.input.locked; ctx.zone([[d[0] + FLOOR.x0 - 0.25, d[2] - 1], [d[0] + 2.4, d[2] - 1], [d[0] + 2.4, d[2] + 1.2], [d[0] + FLOOR.x0 - 0.25, d[2] + 1.2]], { enter: () => { if (at()) void ctx.cam.play('cabin', 1.7); }, leave: () => { if (at()) void ctx.cam.play('main', 1.7); } });
    const [gx, , gz] = P.sign1; ctx.zone([[gx - 1.9, gz], [gx + 1.8, gz], [gx + 1.8, gz + 2.05], [gx - 1.9, gz + 2.05]], { enter: () => { if (at()) void ctx.cam.play('sign', 1.6); }, leave: () => { if (at() && ctx.cam.shot === shots.sign) void ctx.cam.play('main', 1.6); } });
  },
  early: true,
  async start(ctx) {
    const { m, cabin, moon } = here.get(ctx)!; if (m.is('night')) cabin.nightfall(); else cabin.dayless(); if (m.is('badge')) m.her.badge = true;
    for (const [w, c] of [['kawa', C.sign1], ['yama', C.sign2]] as const) if (m.is(w)) ctx.reveal.set(c, 1);
    cabin.restore(); moon.restore();
    await ctx.opened;
    if (!m.is('card')) { m.mark('card'); audio.loop('snow', 0.4); await m.g.card(); void m.g.tell('act3.open'); }
  },
  update(dt, ctx) { const h = here.get(ctx); if (!h) return; h.cabin.update(dt); h.moon.update(dt); h.night.drift(ctx.time * 0.16); },
});

/** The act's Rosetta stone: three names, each written three times. The first two rows she can read. */
function signs(ctx: SceneCtx, m: Crew, l: land.Land): void {
  const T = [['川', 'かわ', 'カワ'], ['月', 'つき', 'ツキ'], ['山', 'やま', 'ヤマ']] as const, g = m.g;
  ([['sign1', l.sign1, 0.06], ['sign2', l.sign2, 0.1]] as const).forEach(([id, b, yaw], n) => {
    T.forEach((col, c) => col.forEach((t, r) => { const f = b.faces[`r${r}c${c}`], w = g.sign({ id: `${id}.${c}${r}`, where: `${id}.${c}`, text: t, at: [f.at[0], f.at[1], f.at[2] + 0.02], size: r === 0 ? 0.50 : 0.34, yaw, style: 'paint', color: r === 0 ? '#f3e9d2' : r === 1 ? '#9fc4e8' : '#ffc46a' }); if (n) l.late.push((on) => w.opacity(on ? 1 : 0)); }));
    T.forEach((col, c) => { const f = b.faces[`r1c${c}`], w = col[2]; ctx.interact({ id: `${id}:${c}`, at: [f.at[0], f.at[1], f.at[2] + 0.05], r: 0.52, stand: [f.at[0], f.at[2] + 1.5], quiet: true, under: true, sign: w, priority: 0.1, when: () => (n === 0 ? !m.is('go') : m.is('out')) && !m.busy, use: async () => {
      m.her.lookAt([f.at[0], f.at[1], f.at[2]]); for (const ch of w) { audio.beat(ch, 0.8); await ctx.wait(0.2); } g.confirm(w, id, { at: [f.at[0], f.at[1] + 1.1, f.at[2] + 0.1] }); if (m.is('night')) void ctx.reveal.flood(n === 0 ? C.sign1 : C.sign2, [f.at[0], f.at[1], f.at[2]], { seconds: 1.6, reach: 5 }); await ctx.wait(0.8); m.her.lookAt(null); } }); });
  });
}
