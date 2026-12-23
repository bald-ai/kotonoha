/**
 * IV-4, home (docs/STORY.md §1.6, 6; docs/acts/act4.md §4.8). A window. Snow behind it, and far away the mountain with every lamp lit. Two cups. One red
 * scarf round both: it is exactly long enough. The fox, covered in handwriting, sleeps on the loose end.
 *
 * The last picture of the game, and from then on the first one, every time she opens it. Nothing here asks for anything.
 * This side of the glass: a4s4.sill.ts · the other side: a4s4.far.ts (the village and the mountain of the very first picture)
 */
import { audio } from '../audio/index.ts';
import { Fox } from '../chars';
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { str } from '../game/strings';
import { farVillage, TOP } from './a4s4.far';
import { writeOn } from './a4s4.foxink';
import { gift, toHer } from './a4s4.gift';
import { layoutLetter } from './a4s4.layout';
import { Night, Snow } from './a4s4.night';
import { LetterInk } from './a4s4.page';
import { BED, ROOM, sill } from './a4s4.sill';
import { here, last } from './a4s4.state';
import { Overlay } from './a4s4.ui';
import { herWords } from './a4s4.words';

/** Reveal channels of the lanterns on the mountain, so that each can go out and on by itself. */
const LAMP_CH = 20;
/** The little tree on the summit: metres per sign. */
const TREE = 0.86;

export default defineScene({
  id: 'a4s4-home', base: 'manual',
  mood: { ...MOODS.snowNight, snow: 0, snowfall: 0, disc: 0, fogNear: 90, fogFar: 420, mist: 0, wind: 0.12, sunYaw: -62, sunPitch: 27, margin: 9 },
  shots: {
    main: { look: [0, 2.95, 0], yaw: 0, pitch: 5.5, fov: 25, frame: [16, 9], parallax: 0.25 },
    near: { look: [-0.2, 1.7, 0], yaw: 0, pitch: 9, fov: 25, frame: [11, 6.19], parallax: 0.25 },
    fox: { look: [3.7, 1.0, 0.4], yaw: 0, pitch: 12, fov: 25, frame: [6.4, 3.6], parallax: 0.2 },
    tree: { eye: [0, 5.2, 19], look: [TOP[0], TOP[1] + 5, TOP[2]], fov: 5, parallax: 0 },
  },
  spawns: { sill: { at: [0, -60, 0] } },
  async build(ctx) {
    ctx.reveal.set(0, 1);
    await farVillage(ctx, (i) => LAMP_CH + i); await ctx.breathe();
    const tree = new Night(ctx, { only: true, at: [TOP[0], TOP[1] + 7.1 * TREE - 0.4, TOP[2] + 1.5], size: TREE, capacity: 180 }), words = herWords(178);
    await tree.warm(words.map((w) => w.text), () => ctx.breathe()); for (const w of words) tree.rise(w.text, [0, 0, 0], -1000, 1); tree.set({ tree: 1, feast: 1, light: 1 });
    new Snow(ctx, { from: [-22, -4, -46], to: [22, 14, -4.5], n: 380, size: 0.10 });
    const g = gift(); await sill(ctx, toHer(g).glyphs.map((q) => q.char)); await ctx.breathe();
    const page = new LetterInk(layoutLetter(g)); await page.paint(() => ctx.breathe()); ctx.own(page);
    const fox = new Fox(); fox.scale = 8.6; ctx.actor(fox, BED, -0.75); fox.settle('sleep'); const w = writeOn(ctx, fox, page, 0.034, ROOM); w.outside = 1;
  },
  async start(ctx) {
    ctx.player.visible = false; here(ctx, 'a4s4-home', 'home');
    const over = new Overlay(ctx); ctx.app.input.lock('cutscene');
    audio.scene('credits'); audio.loop('clock', 0.7); audio.loop('snow', 0.8);
    await ctx.opened;
    if (last.phase === 'window') { await ctx.wait(1.5); await over.narrate(str('end.1')); await ctx.wait(3); await over.narrate(str('end.2'), 5); last.phase = 'home'; }
  },
});
