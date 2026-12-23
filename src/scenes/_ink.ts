/**
 * INK EXAMPLE — writing in the world and the writing moment. Open it with #scene=ink. See docs/INK.md.
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { ink } from '../ink/app';

export default defineScene({
  id: 'ink',
  title: 'The ink test garden',
  words: ['木', '石'],
  mood: { ...MOODS.autumnDay },
  shots: { main: { look: [0, 1.7, 0], yaw: 0, pitch: 12, frame: [13, 7.3], follow: 0.4 } },
  spawns: { start: { at: [0, 0, 3.6], yaw: 180 } },

  async build(ctx) {
    const g = ctx.geo(1);
    g.paint({ kind: 'ground', color: '#c9b27c' }); g.terrain(26, 16, 26, 16, () => 0);
    g.paint({ kind: 'stone', color: '#5f646a', word: ctx.ch('石') }); g.box(1.5, 2.5, 0.35, { bevel: 0.06 }).move(-3.6, 0, 0);      // a stele
    g.paint({ kind: 'cloth', color: '#a83a2a', word: 63 }); g.box(0.86, 2.9, 0.04).move(-1.35, 0.5, 0);                          // a banner
    g.paint({ kind: 'paper', color: '#f3ead6', word: 63 }); g.box(0.9, 0.9, 0.04).move(0.5, 1.0, 0); g.box(0.9, 0.9, 0.04).move(1.75, 1.0, 0); // two leaves
    g.paint({ kind: 'wood', color: '#2b2d3d', word: 63 }); g.box(2.4, 0.8, 0.2).move(4.1, 1.9, 0);                                // a shop sign
    g.paint({ kind: 'wood', color: '#6b4a36', word: ctx.ch('木') }); g.cyl(0.18, 0.14, 3.4).move(2.62, 0, 0.6);                   // a post in front, to test hiding
    ctx.add(g);
    ctx.nav.area([[-7, 1], [7, 1], [7, 6], [-7, 6]], () => 0);

    const signs = ink.signs(ctx, 32), carved = ink.signs(ctx, 4, { big: true }), lamps = ink.signs(ctx, 8, { glow: true });
    carved.add('木', { position: [-3.6, 1.72, 0.19], size: 1.15, style: 'carved', color: [0.30, 0.32, 0.35] });
    carved.add('石', { position: [-3.6, 0.68, 0.19], size: 0.9, style: 'paint', color: [0.93, 0.76, 0.38] });                     // gold leaf
    signs.text('ことのは', { position: [-1.35, 1.95, 0.03], size: 0.62, vertical: true, style: 'paint', color: [0.98, 0.94, 0.84] });
    signs.add('日', { position: [0.5, 1.45, 0.03], size: 0.72 }); signs.add('月', { position: [1.75, 1.45, 0.03], size: 0.72 });
    lamps.text('ホテル', { position: [4.1, 2.3, 0.12], size: 0.62, advance: 1.02, color: [1.0, 0.62, 0.25] });

    // Characters write themselves in the air when you come near.
    const air = signs.text('山川木', { position: [0.4, 3.35, 0], size: 0.8, progress: 0 });
    ctx.after(0.6, () => { void ctx.tween(3, (k) => { for (let i = 0; i < 3; i++) signs.setProgress(air + i, Math.max(0, Math.min(1, k * 1.6 - i * 0.3))); }); });

    ctx.interact({ id: 'write', at: [-3.6, 1.2, 0.2], r: 1.2, remote: true, label: 'Write 木', use: async () => {
      await ink.write('木', { at: [-3.6, 1.72, 0.2], size: 1 });
      await ctx.name('木', [-3.6, 1, 0]);
    } });
    ctx.interact({ id: 'fuse', at: [1.1, 1.4, 0], r: 0.9, remote: true, label: '日 + 月', use: async () => {
      signs.setOpacity(signs.count - 5, 0); signs.setOpacity(signs.count - 4, 0);
      await ink.fuse(ctx, { parts: ['日', '月'], result: '明', place: { position: [1.12, 1.45, 0.05], size: 0.9 }, seats: [{ x: -0.19, y: 0.5, size: 0.8 }, { x: 1.2, y: 0.5, size: 0.8 }] });
      await ctx.name('石', [1, 1, 0]);
    } });
  },
});
