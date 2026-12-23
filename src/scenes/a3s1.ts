/** III-1 One Passenger: the cable car. docs/acts/act3.md §3, docs/STORY.md. Layout: a3s1.plan.ts. */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { LanternOne, LOOKS } from '../chars/lantern';
import { Car } from './a3s1.car';
import * as land from './a3s1.land';
import { C, DOCK, DOCK2, floorAt, ORDER1, ORDER2, PLATFORM, shots, spawns, STATION, WORDS } from './a3s1.plan';
import { Night } from './a3s1.sky';

export default defineScene({
  id: 'a3s1', title: 'One Passenger', words: WORDS, base: 'manual',
  mood: { ...MOODS.snowNight, snowfall: 0.55, wind: 0.12, sunYaw: 160, sunPitch: 30, skyLow: '#4a4f86', skyHigh: '#111b42', fog: '#5a649c', fogNear: 26, fogFar: 190, mist: 0, melt: 1, disc: 0, horizon: 0.42 },
  shots, spawns, next: ['a3s2'],
  async build(ctx) {
    const night = new Night(ctx), out: Partial<land.Land> = {}; Object.defineProperty(ctx, 'trip', { value: { night }, configurable: true });
    land.lower(ctx, night, out); await ctx.breathe(); land.upper(ctx, night, out); await ctx.breathe(); land.away(ctx, night, out); await ctx.breathe();
    ctx.nav.area(PLATFORM, 0); ctx.nav.area(floorAt(DOCK.low), DOCK.low[1] + 0.12); ctx.nav.area(STATION, 6);
    const car = new Car(ORDER1); ctx.actor(car); car.dock(DOCK.low); car.door('L', 1); car.lamp = 1;
    const car2 = new Car(ORDER2, C.car2); ctx.actor(car2); car2.dock(DOCK2.at);
    const chika = new LanternOne({ ...LOOKS.chika, word: C.chika }, 'chika'); ctx.actor(chika, car.to3([1.35, 0.12, 0.1]), -0.5);
    await ctx.breathe();
  },
});
