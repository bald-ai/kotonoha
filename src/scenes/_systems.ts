/**
 * SYSTEMS EXAMPLE — every puzzle building block once, on a bare stage. Open it with #scene=systems. The bot plays it (tools/bot.mjs systems).
 * Read it together with docs/SYSTEMS.md.
 */
import { MOODS } from '../core/mood';
import { defineScene } from '../core/scene';
import { stage } from '../game';
import { game } from '../game';

export default defineScene({
  id: 'systems',
  title: 'The workshop',
  words: ['山', '川', '木', '人', '休'],
  mood: { ...MOODS.autumnDay },
  shots: {
    main: { look: [0, 2.2, -1], yaw: 0, pitch: 14, frame: [20, 11.2] },
    peak: { eye: [-4, 1.5, 4.5], look: [-4.2, 4.2, -14], fov: 30 },
  },
  spawns: { start: { at: [0, 0, 4.2], yaw: 180 } },

  async build(ctx) {
    const g = stage(ctx, { warm: '山川木人大休林一火水明' });

    // --- the ground and four things that can be named
    const e = ctx.geo(1); e.paint({ kind: 'ground', color: '#c9b27c' }); e.terrain(34, 24, 34, 24, () => 0); ctx.add(e);
    const m = ctx.geo(2); m.paint({ kind: 'stone', color: '#6f9aa0', word: ctx.ch('山') }); for (const [x, h] of [[-6.6, 4.2], [-4.2, 6.4], [-1.8, 4]] as const) m.cone(1.7, h, { sides: 7, rings: 3 }).noise(0.2, 0.7, x).move(x, 0, -11); ctx.add(m);
    const w = ctx.geo(3); w.ribbon([[2, 0.03, -8], [2.6, 0.03, -4], [1.8, 0.03, -1]], 1.3, { kind: 'water', color: '#3f86a0', word: ctx.ch('川') }); ctx.add(w, { shadow: false });
    const t = ctx.geo(4); t.paint({ word: ctx.ch('木') }); t.cyl(0.2, 0.09, 2, { color: '#5a4233', kind: 'wood', rings: 4 }).bend(0.2); t.ico(1, 2, { color: '#c8432b', kind: 'foliage', sway: 0.4 }).noise(0.2, 1.4).move(0.1, 2.5, 0); t.all().move(6, 0, -3); ctx.add(t);
    const b = ctx.geo(5); b.box(1.6, 0.5, 0.5, { color: '#9a978d', kind: 'stone', word: ctx.ch('休'), bevel: 0.05 }).move(-7.6, 0, 1.5); ctx.add(b);
    ctx.nav.area([[-9, 6.5], [9, 6.5], [9, -6], [-9, -6]], 0); ctx.nav.block({ x: 6, z: -3, r: 0.4 });
    await ctx.breathe();

    // --- writing in the world: every one of these is a clue
    g.sign({ id: 'post', text: '山川木', at: [-6.4, 1.5, 3.2], size: 0.5, style: 'carved', notice: 5 });
    g.sign({ id: 'post2', text: '人', at: [-1.2, 1, 5.4], size: 0.5, notice: 5 });
    g.signs.stampRoom(8);

    // --- leaves to find
    g.leaf({ sign: '山', at: [-2.2, 0.9, 3.4], thing: 'leaf on the path' });
    g.leaf({ sign: '川', at: [3.4, 0.8, 2.2], thing: 'leaf by the water' });
    g.leaf({ sign: '木', at: [6.6, 1.6, 0.4], cord: 0.3 });
    g.leaf({ sign: '人', at: { pos: ctx.player.pos, lift: 0.7, offset: [0, 0, -0.3] }, when: () => g.has('木'), thing: 'back of your coat' });

    // --- one of the stone people
    const small = g.speaker({ id: 'small', name: 'the small stone', folk: 'stone', at: [-3.4, 0.6, -1.6], stamps: [[-3.4, 0.01, -0.6], [-2.6, 0.01, -0.5], [-1.8, 0.01, -0.6]], keeps: ['大'] });
    ctx.interact({ id: 'small', at: [-3.4, 0.5, -1.8], r: 0.6, label: 'A small stone', use: async () => { void small.say('山'); void small.say('大'); } });
    const st = ctx.geo(6); st.ico(0.42, 2, { color: '#8d8a80', kind: 'stone' }).scale(1, 1.2, 0.9).move(-3.4, 0.45, -1.8); ctx.add(st);

    // --- something that is not its turn yet: every click gets an answer (src/game/asleep.ts, answers.ts)
    const box = ctx.geo(7); box.box(0.7, 0.6, 0.6, { color: '#8a5a3a', kind: 'wood', bevel: 0.04 }).move(1.2, 0, 4.6); ctx.add(box);
    ctx.interact({ id: 'box', at: [1.2, 0.35, 4.6], r: 0.5, when: () => g.is('rested'), use: () => { g.mark('box'); } });

    const crate = ctx.geo(8); crate.box(0.6, 0.5, 0.5, { color: '#9a978d', kind: 'stone', bevel: 0.04 }).move(4.8, 0, 5.4); ctx.add(crate); // … and one that has no words for it
    ctx.interact({ id: 'crate', at: [4.8, 0.3, 5.4], r: 0.5, when: () => g.is('rested'), use: () => { g.mark('crate'); } });

    // --- the set of tags the wind reads
    const set = g.set({
      id: 'valley',
      tags: [
        { id: 'peak', is: '山', at: [-4.4, 2.6, -2.8], thing: 'post with a string', from: [-4.2, 4, -11], clue: { at: [-6.4, 0, 3.2], name: 'signpost' } },
        { id: 'brook', is: '川', at: [2.4, 1.5, -2.2], thing: 'wet stone', from: [2.2, 0, -3] },
        { id: 'tree', is: '木', at: [5.2, 2.2, -1.6], thing: 'black trunk', from: [6, 1.5, -3] },
        { id: 'me', is: '人', at: { pos: ctx.player.pos, lift: 1.55, offset: [0.35, 0, 0] }, thing: 'end of your scarf', size: 0.5 },
      ],
      wrong: () => { ctx.mood.to({ leaves: 1 }, 0.3).then(() => ctx.mood.to({ leaves: 0.35 }, 1.5)); },
      done: () => { game.openJoining(); g.mark('named'); },
      about: { verb: 'hang', needs: 'the signpost and the things it points at; one tag is on herself', kanji: 'its shape is the thing', funny: 'she calls the brook a tree' },
    });

    // --- a looking stone: from here the three peaks are the sign
    g.look({ id: 'peak', at: [-4, 0, 4.5], shot: ctx.def.shots.peak, spells: '山', fit: { at: [-4.2, 3, -11], size: 7.4 }, tag: set.tag('peak'), thing: 'flat stone', about: { verb: 'look', needs: 'three peaks and three strokes', kanji: 'the mountain is the sign' } });

    // --- a ring: person + tree
    g.ring({
      id: 'rest', slots: [[-8.1, 1.4, 1.6], [-7.0, 1.4, 1.6]], when: () => set.done, wants: ['人', '木'], thing: 'stone bench', about: { verb: 'join', needs: 'a person, a tree and a bench', kanji: '人 + 木 = 休', funny: 'two trees on a bench' },
      makes: { 休: async (a) => { if (a.live) await ctx.name('休', [-7.6, 0.4, 1.5]); a.ring.solved(); g.mark('rested'); } },
    });
    ctx.interact({ id: 'exit', at: [8.4, 0.8, 4], r: 0.8, label: 'On', when: () => g.is('rested'), use: () => g.next() });
  },

  async start(ctx) {
    const g = stage(ctx);
    g.goal('Give the workshop its names back.');
    await ctx.opened;
    // --- new rules, each shown once by a ghost, one after the other (docs/acts/rules.md)
    g.show('walk', { to: [-2.2, 0, 3.4] }); await ctx.until(() => ctx.player.walked > 0.8 || g.has('山')); // (one click, one deed: a leaf comes at once, so she may have one before she has taken a step)
    g.show('take', { to: 'leaf:山' }); await ctx.until(() => g.has('山'));
    g.show('put', { leaf: '山', to: 'valley/peak' });
  },
});
