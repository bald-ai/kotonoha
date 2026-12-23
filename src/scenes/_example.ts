/**
 * EXAMPLE SCENE — copy this file to start a new one. It shows everything a scene usually needs, in the order you need it.
 * Open it with #scene=example (add &state=colour to see it fully named).
 */
import { circle, curve, fbm2, rng, scatter, type V2 } from '../kit/geo';
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';

// Ground height as a function: the terrain, the trees and the feet all use the same one.
const ground = (x: number, z: number) => fbm2(x * 0.09, z * 0.09, 3, 4) * 1.1 + Math.max(0, -z - 7) * 0.35;
const RIVER = curve([[-16, 0, -1], [-8, 0, 2.2], [-1, 0, 1.2], [6, 0, 3.6], [16, 0, 2.4]], 40);
const riverDist = (x: number, z: number) => { let d = 1e9; for (const p of RIVER) d = Math.min(d, Math.hypot(p[0] - x, p[2] - z)); return d; };
const land = (x: number, z: number) => ground(x, z) - 0.95 * Math.max(0, 1 - Math.max(0, riverDist(x, z) - 0.9) / 1.3);
const WATER = -0.42;

export default defineScene({
  id: 'example',
  title: 'The example valley',
  words: ['木', '川', '山'],                     // each gets a colour channel: ctx.ch('木')
  mood: { ...MOODS.autumnDay },
  shots: {
    main: { look: [0, 1.6, 0], yaw: 24, pitch: 25, frame: [19, 10.5], follow: 0.7, limit: [-5, -4, 5, 4] },
    tree: { look: [-4, 1.8, -2.6], yaw: 34, pitch: 18, frame: [9, 5] },
  },
  spawns: { start: { at: [0.6, 0, 5.4], yaw: 190 }, north: { at: [2, 0, -5], yaw: 0 } },

  async build(ctx) {
    const W = { tree: ctx.ch('木'), river: ctx.ch('川'), hill: ctx.ch('山') };

    // 1. The ground. One Geo per region = one draw call each.
    const g = ctx.geo(1);
    g.paint({ kind: 'ground', color: '#c9b27c' });
    g.terrain(30, 22, 60, 44, land, { skirt: -2.6, tint: (x, z, y) => (riverDist(x, z) < 1.7 ? '#b49a6a' : y > 0.5 ? '#a9a25c' : '#c2b06f') });
    ctx.add(g);
    await ctx.breathe();

    // 2. Water: a strip with kind 'water'. The shader makes it flow.
    const w = ctx.geo(2);
    w.ribbon(RIVER.map((p) => [p[0], WATER, p[2]] as const), 3.4, { kind: 'water', color: '#3f86a0', word: W.river, double: false });
    ctx.add(w, { shadow: false });

    // 3. Far hills.
    const far = ctx.geo(3);
    far.paint({ word: W.hill, kind: 'stone' });
    for (const [x, z, r, h, c] of [[-13, -17, 9, 9, '#5d7f8c'], [2, -20, 11, 13, '#6b8ea0'], [15, -17, 8, 8, '#54788a']] as const) {
      far.cone(r, h, { sides: 9, rings: 5 }).noise(1.3, 0.25, x).gradient('#7e9c86', c, 'y', 0, 0.6).move(x, -1.5, z);
      far.cone(r * 0.32, h * 0.33, { sides: 9, rings: 2, color: '#f4f1ea' }).noise(0.45, 0.25, x).move(x + 0.15, h * 0.68 - 1.5, z + 0.1);
    }
    ctx.add(far);
    await ctx.breathe();

    // 4. One tree, stamped many times in a single draw call.
    const t = ctx.geo(4);
    t.paint({ word: W.tree });
    t.cyl(0.2, 0.08, 2.1, { sides: 7, rings: 5, color: '#5a4233', kind: 'wood' }).bend(0.25, 1).jitter(0.03);
    t.group(() => {
      const r = rng(8);
      for (let i = 0; i < 6; i++) t.ico(r.range(0.55, 0.85), 2, { color: r.pick(['#c8432b', '#d9622f', '#b8352a', '#e08a34']) }).noise(0.2, 1.5, i).scale(1, 0.72, 1).move(r.range(-0.75, 0.9), 2.1 + r.range(-0.35, 0.65), r.range(-0.7, 0.7));
    }, { kind: 'foliage', sway: 0.45, oneId: true }).shade(0.35, 1);
    const r = rng(21), trees: V2[] = scatter([[-14, -9], [14, -9], [14, 8], [-14, 8]], 46, 1.7, r, (x, z) => riverDist(x, z) < 2.6 || Math.abs(x) < 3.4 && z > -6);
    ctx.instances(t, trees.map(([x, z]) => ({ at: [x, land(x, z) - 0.08, z] as const, yaw: r.range(0, 6.28), scale: r.range(0.8, 1.45), bright: r.range(0.9, 1.08) })));

    // 5. Grass tufts sway in the wind.
    const b = ctx.geo(5);
    for (let i = 0; i < 5; i++) b.tri([-0.03, 0, 0], [0.03, 0, 0], [0.02, 0.34, 0.06], { double: true, color: '#8f8f45', kind: 'foliage' }).swayUp(0.5).rotY(i * 1.3).move(Math.sin(i) * 0.07, 0, Math.cos(i * 2) * 0.07);
    ctx.instances(b, scatter([[-14, -10], [14, -10], [14, 10], [-14, 10]], 420, 0.35, r, (x, z) => riverDist(x, z) < 1.9).map(([x, z]) => ({ at: [x, land(x, z) - 0.02, z] as const, yaw: r.range(0, 6), scale: r.range(0.7, 1.5) })), { shadow: false });

    // 6. A bridge. The nav ramp is where the feet go; the planks are only for the eyes.
    const br = ctx.geo(6);
    br.paint({ color: '#b5452c', kind: 'wood' });
    const arch = (t2: number) => 0.32 + Math.sin(t2 * Math.PI) * 0.55, B = (t2: number, x: number) => [x, arch(t2), 4.6 - t2 * 5.2] as const;
    for (let i = 0; i < 15; i++) br.beam(B(i / 14, -0.8), B(i / 14, 0.8), 0.07, 0.31, { bevel: 0.015 }).vary(0.12);
    for (const x of [-0.8, 0.8]) { br.tube(Array.from({ length: 13 }, (_, i) => { const p = B(i / 12, x); return [p[0], p[1] + 0.62, p[2]] as const; }), 0.05, { sides: 6 }); for (let i = 0; i <= 4; i++) { const p = B(i / 4, x); br.rod(p, [p[0], p[1] + 0.66, p[2]], 0.045); } }
    ctx.add(br);

    // 7. A lantern that glows at night, and the word it belongs to.
    const la = ctx.geo(7);
    la.paint({ color: '#8d8a80', kind: 'stone' });
    la.prism(6, 0.3, 0.16, { bevel: 0.03 }); la.prism(6, 0.12, 0.7).move(0, 0.16, 0); la.prism(6, 0.27, 0.12).move(0, 0.86, 0);
    la.prism(6, 0.17, 0.26, { color: '#ffd48a', kind: 'emissive' }).move(0, 0.98, 0); la.prism(6, 0.42, 0.24, { top: 0.06 }).move(0, 1.24, 0);
    la.all().move(2.6, land(2.6, 5.2), 5.2);
    ctx.add(la); ctx.light([2.6, land(2.6, 5.2) + 1.1, 5.2], { r: 1.7 });

    // 8. Where feet may go: draw floors 0.3 m inside the edges, block what stands in the way.
    const south: V2[] = [[-13, 9.5], [13, 9.5], [13, 5.9], [6, 6.2], [0, 4], [-7, 5], [-13, 3.4]], north: V2[] = [[-13, -3.4], [-8, -0.4], [-1, -1.2], [6, 1], [13, -0.2], [13, -8], [-13, -8]];
    ctx.nav.area(south, land); ctx.nav.area(north, land);
    ctx.nav.path([[0, land(0, 4.7), 4.7], [0, 0.72, 3.4], [0, 0.87, 2], [0, 0.72, 0.6], [0, land(0, -0.9), -0.9]], 1.2);
    for (const [x, z] of trees) ctx.nav.block({ x, z, r: 0.22 });
    ctx.nav.block({ x: 2.6, z: 5.2, r: 0.3 });

    // 9. Things to click.
    const stone = ctx.prop(ctx.geo(9).group(() => {}).g, { shadow: 'still' });
    stone.geometry = (() => { const s = ctx.geo(9); s.ico(0.5, 2, { color: '#97938a', kind: 'stone' }).noise(0.18, 1.6).scale(1, 0.8, 0.8).smooth(30); return s.bake(); })();
    stone.position.set(-2.2, land(-2.2, 6.4) + 0.3, 6.4);
    ctx.nav.block({ x: -2.2, z: 6.4, r: 0.45 });
    ctx.interact({ id: 'stone', at: stone, r: 0.6, label: 'A round stone', use: async () => { ctx.player.hop(0.2); await ctx.tween(0.6, (k) => { stone.rotation.z = -k * Math.PI * 0.5; stone.position.x = -2.2 + k * 0.7; }); } });
    const pick = trees.reduce((a, c) => (Math.hypot(c[0] + 4, c[1] + 2.6) < Math.hypot(a[0] + 4, a[1] + 2.6) ? c : a));
    ctx.interact({ id: 'tree', at: [pick[0], land(pick[0], pick[1]) + 1.8, pick[1]], r: 1, label: 'Name the tree', when: () => !ctx.named('木'), use: () => ctx.cutscene(async () => {
      void ctx.cam.play('tree', 1.4);
      await ctx.wait(0.7);
      await ctx.name('木', [pick[0], 1, pick[1]]);          // the flood
      await ctx.cam.play('main', 1.6);
    }) });
    ctx.interact({ id: 'river', at: [3.4, WATER, 2.3], r: 1.2, label: 'Name the river', when: () => !ctx.named('川'), use: () => ctx.name('川', [3.4, WATER, 2.3]) });
    ctx.interact({ id: 'hills', at: [2, 5, -17], r: 3, remote: true, label: 'Name the mountains', when: () => !ctx.named('山'), use: () => ctx.name('山', [2, 2, -14], { reach: 60 }) });
    void circle;
  },

  async start(ctx) {
    await ctx.opened;                                      // wait until the ink has cleared
    if (!ctx.flags.is('example.seen')) { ctx.flags.set('example.seen'); ctx.player.hop(); }
  },

  update(_dt, _ctx) {
    // Per-frame work, only if you really need it. Never create objects here.
  },
});
