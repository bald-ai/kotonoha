/**
 * II-3 "The Cat Loves the Fish": the Paper Theatre. She is the director; the puppets do exactly what is written, and so does the sky.
 * Spec: docs/acts/act2.md §4. Numbers: a2s3.plan.ts · river and hills: a2s3.place.ts · the theatre as a machine: src/game/theatre
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { buildDeck, Theatre } from '../game/theatre';
import { AT, DECK, SHOTS, WATER } from './a2s3.plan';
import { buildPlace } from './a2s3.place';

export default defineScene({
  id: 'a2s3',
  title: 'The Cat Loves the Fish',
  words: ['来', 'ねこ', 'さかな', '朝', '夜', 'つき', 'かえる', '好き', 'あなた', '花'],
  base: 'manual',
  mood: { ...MOODS.moonNight, disc: 0, wind: 0.25 },
  shots: SHOTS,
  spawns: { west: { at: [AT.spawn[0], AT.spawn[1], AT.spawn[2]], yaw: 80 } },
  next: ['a2s4'],
  async build(ctx) {
    await buildPlace(ctx);
    await ctx.breathe();
    buildDeck(ctx, { x0: -10.4, x1: 10.6, z0: -2.6, z1: 4.1, water: WATER });
    const t = new Theatre(ctx, { word: ctx.ch('来'), words: { neko: ctx.ch('ねこ'), sakana: ctx.ch('さかな'), tsuki: ctx.ch('つき') } });
    await t.company();
    (ctx as unknown as { theatre: Theatre }).theatre = t;
    ctx.nav.area(DECK.map(([x, z]) => [x * 0.96, z < 0 ? 1.7 : z - 0.35] as const), 0);
    ctx.nav.area([[-20, -2], [-10, -2], [-9.4, 1.8], [-9.4, 3.8], [-11, 7], [-20, 7]], 0.08);
  },
});
