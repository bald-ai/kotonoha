/**
 * GALLERY of characters: #scene=chars. Everyone in a row; click one and it plays its next act.
 * tools/chars.mjs drives the same scene through window.__chars to make pose sheets and film strips.
 */
import { defineScene, type SceneCtx } from '../core/scene';
import { MOODS } from '../core/mood';
import type { Actor } from '../core/actor';
import type { Shot } from '../core/camera';
import { Cat, Child, Courier, DayKeeper, Fox, NightKeeper, PARTS, CH, SmallStone, type Performer } from '../chars';

type Any = Performer<string, string>;
/** One channel gives everybody but her their colours. */
const W = 1;
const CAST: Record<string, () => Actor> = {
  courier: () => new Courier(),
  courier3: () => new Courier().wearing('back'),
  prologue: () => new Courier({ dark: true }),
  fox: () => new Fox(),
  koishi: () => new SmallStone({ word: W }),
  day: () => new DayKeeper({ word: W }),
  night: () => new NightKeeper({ word: W }),
  child: () => new Child({ word: W }),
  cat: () => new Cat({ word: W }),
};
const HIGH: Record<string, number> = { fox: 0.62, courier: 1.12, courier3: 1.12, prologue: 1.1, koishi: 0.56, day: 1.42, night: 2.0, child: 1.02, cat: 0.56 };

interface StageOpts { yaw?: number; zoom?: number; pitch?: number; small?: boolean; face?: number }

export default defineScene({
  id: 'chars', title: 'Everybody', mood: { ...MOODS.autumnDay, leaves: 0, wind: 0.4, windYaw: 70 },
  shots: { main: { look: [0, 0.6, 0], yaw: 12, pitch: 14, frame: [7, 3.2] } },
  spawns: { start: { at: [-1.6, 0, 0], yaw: 20 } },
  async build(ctx) {
    const g = ctx.geo(3); g.terrain(30, 30, 24, 24, () => 0, { kind: 'ground', color: '#d9cba6' }); ctx.add(g);
    ctx.nav.area([[-9, -9], [9, -9], [9, 9], [-9, 9]]);
  },
  async start(ctx: SceneCtx) {
    const cast = new Map<string, Any>();
    const get = (id: string): Any => { let a = cast.get(id); if (!a) { const make = CAST[id]; if (!make) throw new Error(`no character "${id}": ${Object.keys(CAST).join(' ')}`); a = ctx.actor(make(), [0, 0, 0]) as Any; cast.set(id, a); } return a; };
    const colour = ctx.app.params.state === 'colour';
    for (const p of PARTS) ctx.reveal.set(CH[p], colour && p !== 'fox' ? 1 : 0);
    ctx.reveal.set(W, colour ? 1 : 0);
    let i = 0, track: Any | null = null, trackShot: Shot = { look: [0, 0, 0], frame: [2, 2] };
    ctx.onUpdate(() => { if (track) ctx.cam.cut({ ...trackShot, look: [track.pos.x, trackShot.look[1], track.pos.z] }); });
    for (const id of Object.keys(CAST)) { const a = get(id); a.place([-2.4 + i++ * 1.35, 0, 0], 0.3); ctx.interact({ id, at: a, r: 0.6, label: id, remote: true, use: async () => { const n = a.acts, k = ((a as { k?: number }).k = ((a as { k?: number }).k ?? -1) + 1) % n.length; void a.play(n[k]); } }); }
    ctx.player.visible = false; ctx.player.place([0, 0, 8]);
    (window as unknown as Record<string, unknown>).__chars = {
      cast, acts: (id: string) => get(id).acts,
      /** One character alone in the light, doing one thing from its beginning. */
      stage: async (id: string, act: string, o: StageOpts = {}) => {
        const a = get(id), h = HIGH[id] ?? 1;
        for (const [n, b] of cast) { b.visible = n === id; b.relax(); if (n !== id) b.place([0, 0, 40], 0); }
        a.relax(); a.lookAt(null); a.settle('stand'); a.place([0, 0, 0], ((o.yaw ?? 35) * Math.PI) / 180); a.gait = 0; a.t = 0.4;
        if (o.small) ctx.cam.cut({ look: [0, h * 0.62, 0], yaw: 0, pitch: 24, frame: [200 / 60, 200 / 60], fov: 20 }); else ctx.cam.cut({ look: [0, h * 0.46, 0], yaw: 0, pitch: o.pitch ?? 14, frame: [(h * 1.45) / (o.zoom ?? 1), (h * 1.32) / (o.zoom ?? 1)], fov: 20 });
        track = null;
        if (act === 'walk' || act === 'run') { const run = act === 'run', dir = ((o.yaw ?? 35) * Math.PI) / 180 + 0.6; if ('running' in a) (a as unknown as { running: boolean }).running = run; a.place([0, 0, 0], dir); void a.walkTo([Math.sin(dir) * 60, 0, Math.cos(dir) * 60], { free: true, speed: a.speed * (run ? 1.6 : 1) }); track = a; trackShot = { look: [0, h * 0.46, 0], yaw: 0, pitch: o.pitch ?? 14, frame: [h * 2.0, h * 1.4], fov: 20 }; await ctx.app.step(1.1, { dt: 1 / 60, draw: false }); return; }
        if (!a.acts.includes(act)) throw new Error(`${id} cannot "${act}": ${a.acts.join(' ')}`);
        const c = (a as unknown as { clips: Record<string, { d: number }> }).clips[act];
        if (c.d > 0) void a.play(act); else { a.settle(act); void a.play(act); }
      },
    };
  },
});
