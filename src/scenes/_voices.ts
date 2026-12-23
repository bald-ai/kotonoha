/**
 * SYSTEMS EXAMPLE 2 — voices, slips, plates, sentence stones, people who take things, two brushes. #scene=voices. The bot plays it (tools/bot.mjs voices).
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { game, stage } from '../game';

export default defineScene({
  id: 'voices',
  title: 'The talking shop',
  words: ['山', '火', '花'],
  mood: { ...MOODS.autumnDay },
  shots: { main: { look: [0, 2, -1], yaw: 0, pitch: 12, frame: [18, 10.1] } },
  spawns: { start: { at: [0, 0, 4], yaw: 180 } },

  async build(ctx) {
    const g = stage(ctx, { warm: '山川木火花高低大小', card: 'later' });
    const e = ctx.geo(1); e.paint({ kind: 'ground', color: '#c2b283' }); e.terrain(34, 24, 34, 24, () => 0); ctx.add(e);
    const m = ctx.geo(2); m.paint({ kind: 'stone', color: '#7a9a8a', word: ctx.ch('山') }); m.cone(2.4, 4.4, { sides: 9, rings: 4 }).noise(0.3, 0.6).move(0, 0, 0);
    const hill = ctx.prop(m); hill.position.set(-1, 0, -12);
    const b = ctx.geo(3); for (const x of [-6, 6.2]) b.box(0.9, 1.2, 0.7, { color: '#a08c70', kind: 'wood', bevel: 0.06 }).move(x, 0, -1.2);
    b.box(1.5, 2.6, 0.4, { color: '#8f8d86', kind: 'stone', bevel: 0.08 }).move(-2.6, 0, -2); b.box(0.12, 2.2, 0.12, { color: '#6a503c', kind: 'wood' }).move(3, 0, -1.6); ctx.add(b);
    ctx.nav.area([[-8.5, 6], [8.5, 6], [8.5, -5], [-8.5, -5]], 0); ctx.nav.block({ x: -2.6, z: -2, r: 0.9 });
    await ctx.breathe();

    // a voice from the river, one from the lanterns: heard beat by beat
    const nagi = g.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: [-6, 2.1, -1.2] });
    const beru = g.speaker({ id: 'beru', name: 'Beru', folk: 'lantern', at: [6.2, 2.1, -1.2], pitch: 4 });
    ctx.interact({ id: 'nagi', at: [-6, 1, -1.2], r: 0.7, label: 'Somebody from the river', use: async () => { await nagi.say({ text: 'かわへ いきましょう', romaji: 'kawa e ikimashou' }); g.mark('nagi'); } });
    ctx.interact({ id: 'beru', at: [6.2, 1, -1.2], r: 0.7, label: 'Somebody with a lamp', use: async () => { await beru.say({ text: 'コーヒー どうぞ', romaji: 'koohii douzo' }); g.mark('beru'); } });

    // a stone that is always right
    g.steles({
      tray: ['ookii'],
      stones: { S: { line: ['yama', 'wa', { how: 'hikui' }], at: [-2.6, 2.3, -1.78], size: 0.34, thing: 'grey stone', says: async (w, live) => { const k = w[2] === 'ookii' ? 1.7 : w[2] === 'hikui' ? 0.45 : 1, from = hill.scale.y; if (!live) hill.scale.setScalar(k); else await ctx.tween(1, (t) => hill.scale.setScalar(from + (k - from) * t)); if (w[2] === 'ookii') g.mark('big'); } } },
    });

    // a word on a pin, a blank slip, a girl who wants a leaf
    g.plate({ id: 'door', at: [3, 1.7, -1.5], sides: ['ある', 'いる'], size: 0.42, turned: (w, live) => { if (live && w === 'いる') g.mark('turned'); } });
    g.slip({ id: 'q', at: [0.4, 2.3, -0.6], only: ['火', '花'], hung: async (sign, slip) => { if (sign === '花') await slip.blow([2.4, 0, 3]); else g.mark('asked'); } });
    g.leaf({ sign: '火', at: [-4, 0.9, 2.6], thing: 'leaf on the left' }); g.leaf({ sign: '花', at: [4, 0.9, 2.6], thing: 'leaf on the right' });
    g.receiver({ id: 'girl', at: [6.2, 1.5, -1.0], stand: [6, 0.6], take: async (_i, glyph) => { if (glyph !== '火') return false; await ctx.name('火', [6.2, 1.4, -1]); g.mark('lit'); return true; } });

    // the writing moment
    ctx.interact({ id: 'desk', at: [0, 0.5, 5.2], r: 0.6, label: 'Paper and brush', use: async () => { await g.brush('山', { at: [-1, 2.4, -11], size: 1.4 }); await ctx.name('山', [-1, 2, -12]); g.confirm('山', 'written', { at: [-1, 3.4, -11] }); } });
    ctx.interact({ id: 'exit', at: [8, 0.8, 4], r: 0.8, label: 'On', use: () => g.next() });
    void game;
  },
});
