/** II-1, "Do Not Mention the Bridge": the ferry. The first sounds of the language, and an island that turns out to be listening. */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { buildLand, ISLETS } from './a2s1.land';
import { AT, DECK, SHOTS, WALK } from './a2s1.plan';
import { NightSky } from './a2s1.sky';
import { Lagoon } from './a2s1.water';

const NIGHT = { ...MOODS.moonNight, disc: 0, ambient: '#33466b', key: '#5a6f8f', fog: '#9fb4d4', fogNear: 14, fogFar: 90, wind: 0.22, windYaw: 95, sunYaw: -118, sunPitch: 34 };

export default defineScene({
  id: 'a2s1', title: 'Do Not Mention the Bridge',
  words: ['き', 'かわ', 'つき', 'にわ', 'かに', 'かさ', 'わに', 'かめ'],
  base: 'manual',
  mood: NIGHT,
  shots: SHOTS,
  spawns: { pier: { at: [-14, DECK, 8.7], yaw: 70 }, bank: { at: [-17, DECK, 7], yaw: 60 } },
  next: ['a2s2'],
  async build(ctx) {
    const sky = new NightSky(ctx, SHOTS.main);
    const water = new Lagoon(ctx, ctx.ch('かわ'), ISLETS, SHOTS.main, sky.moonDir);
    const land = await buildLand(ctx);
    for (const m of land.solids) water.mirror(m);
    water.mirror(land.umbrellas);
    ctx.nav.area(WALK.pier, DECK); ctx.nav.area(WALK.bank, DECK);
    (globalThis as Record<string, unknown>).__a2 = { sky, water };
    if (ctx.app.params.state === 'colour') { sky.night = 1; sky.moon = 1; water.moon = 1; water.speed = 1; }
    void AT;
  },
});
