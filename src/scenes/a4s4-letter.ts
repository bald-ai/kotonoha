/** IV-4, the reading. Two hands, one page, and the night above it. docs/acts/act4.md §4.6. */
import { Vector3 } from 'three';
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { DEFAULT_LOOK } from '../chars';
import { WORDS } from '../lang/words';
import { gift } from './a4s4.gift';
import { Hands } from './a4s4.hands';
import { layoutLetter } from './a4s4.layout';
import { Night, Snow } from './a4s4.night';
import { LetterPage } from './a4s4.page';

export default defineScene({
  id: 'a4s4-letter', title: 'A Letter', base: 'manual',
  mood: { ...MOODS.moonNight, disc: 0, horizon: -0.4, snowfall: 0, wind: 0.2, skyLow: '#2b3f6b', skyHigh: '#0f1a3c', ambient: '#33426a', key: '#e8a565', sunYaw: -38, sunPitch: 24 },
  shots: { main: { look: [0, 0, 0], yaw: 0, pitch: 4, fov: 24, frame: [16.4, 9.2], parallax: 0.4 }, sky: { look: [0, 4.2, -2], yaw: 0, pitch: 1, fov: 28, frame: [24, 13.5], parallax: 0.4 } },
  spawns: { page: { at: [0, -30, 0] } },
  async build(ctx) {
    ctx.reveal.set(0, 1);
    const night = new Night(ctx);
    new Snow(ctx, { from: [-16, -8, -34], to: [16, 12, -2], n: 420 });
    await ctx.breathe();
    const page = new LetterPage(ctx, { layout: layoutLetter(gift()), scale: 0.37 });
    await page.paint();
    page.at.position.set(0, -0.95, 0); page.at.rotation.x = -0.10; page.open = ctx.app.params.has('open') ? 1 : 0;
    page.lamp([-6, -3, 5], 8, [0.24, 0.17, 0.05]); page.sky(0.62, 0.66, 0.76);
    const hands = new Hands(ctx, page, { coat: gift().coat ?? DEFAULT_LOOK.coat }); void hands;
    const v = new Vector3(), L = page.layout;
    (window as unknown as Record<string, unknown>).__letter = { night, page, hands, words: (n: number, t: number) => { for (let i = 0; i < n; i++) { const w = L.words[i]; page.point((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, v); night.rise(w.text, [v.x, v.y, v.z], t); page.read(i, t); } }, book: (n: number, t: number) => { let k = 0; for (const w of WORDS) { if (w.tier !== 'core' || k++ >= n) continue; night.rise(w.kanji ?? w.kana, [0, -5, 2], t); } } };
  },
  start(ctx) { ctx.player.visible = false; },
});
