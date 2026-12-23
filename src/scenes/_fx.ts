/**
 * PLAYGROUND of jokes and magic: #scene=fx. Click a thing (stone, tree, post, bowl, a person, yourself), then a sign in the panel.
 * src/fx/demo/strips.mjs drives the same scene through window.__fx to make film strips.
 */
import { Vector3 } from 'three';
import { Courier } from '../chars';
import { Actor } from '../core/actor';
import type { Shot } from '../core/camera';
import { MOODS } from '../core/mood';
import { Puppet, Rig } from '../core/puppet';
import { defineScene, type SceneCtx } from '../core/scene';
import { EXTRAS, fx, GAGS, gags } from '../fx';
import { CH_ALWAYS, Geo, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';

/** Somebody to practise on until all the stone people are here: a stone lady with a bun. */
const RIG = new Rig([['hips', null, [0, 0, 0]], ['head', 'hips', [0, 0.95, 0]]]);
class Neighbour extends Actor {
  body = new Puppet(RIG, (() => {
    const g = new Geo(5); g.paint({ joint: RIG.id.hips, word: 1, kind: 'stone', color: '#a9b7a4' });
    g.lathe([[0, 0], [0.36, 0], [0.40, 0.12], [0.36, 0.5], [0.22, 0.86], [0.12, 0.98]], { sides: 16, line: 'bold' }); g.lathe([[0.2, 0.80], [0.3, 0.66], [0.32, 0.60], [0.24, 0.72]], { sides: 14, color: '#b5452a', kind: 'cloth' });
    g.group(() => { g.sphere(0.25, { seg: 16 }).scale(1.05, 0.95, 1).move(0, 1.16, 0); g.sphere(0.11, { seg: 10 }).move(0, 1.42, -0.05); }, { joint: RIG.id.head, oneId: true, line: 'bold' });
    for (const d of [-1, 1]) g.sphere(0.03, { seg: 8, color: '#1f1b22', kind: 'ink', joint: RIG.id.head }).scale(1, 0.35, 0.3).move(d * 0.09, 1.16, 0.245); return g.bake();
  })());
  constructor() { super('neighbour'); this.wear(this.body); }
}
export const THINGS: Record<string, { at: V3; size: number; look: V3; frame: number }> = {
  stone: { at: [-6, 0.5, 0], size: 0.8, look: [-6, 0.75, 0], frame: 3.3 }, tree: { at: [6.4, 1.4, -1], size: 0.8, look: [6.4, 2.2, -1], frame: 6.4 }, post: { at: [-3, 0.9, 0.2], size: 0.8, look: [-3, 1.0, 0.2], frame: 3.3 },
  bowl: { at: [-0.4, 0.3, 0.3], size: 0.7, look: [-0.4, 0.7, 0.3], frame: 3.3 }, person: { at: [2.6, 0.7, 0], size: 0.7, look: [2.6, 1.05, 0], frame: 3.6 }, her: { at: [0, 0.6, 4], size: 0.7, look: [0, 0.95, 4], frame: 3.4 },
};

export default defineScene({
  id: 'fx', title: 'Jokes', words: ['石', '木'], mood: { ...MOODS.autumnDay, leaves: 0 },
  shots: { main: { look: [0, 1.2, 0.5], yaw: 0, pitch: 14, frame: [17, 9.6] } },
  spawns: { start: { at: [0, 0, 4], yaw: 0 } },
  async build(ctx) {
    const e = ctx.geo(3); e.terrain(44, 30, 44, 30, () => 0, { kind: 'ground', color: '#d9cba6' }); ctx.add(e);
    const s = ctx.geo(4); s.group(() => { s.ico(0.52, 3).noise(0.09, 1.7).scale(1.1, 0.95, 0.95).move(-6, 0.44, 0); }, { color: '#b8b3a4', kind: 'stone', word: ctx.ch('石'), line: 'bold', oneId: true });
    s.group(() => { s.box(0.13, 1.15, 0.13, { bevel: 0.02 }).move(-3, 0, 0.2); }, { color: '#8a5f42', kind: 'wood', word: ctx.ch('木') });
    s.lathe([[0, 0], [0.2, 0], [0.24, 0.06], [0.42, 0.40], [0.38, 0.42], [0.2, 0.14], [0, 0.12]], { sides: 18, color: '#a59f90', kind: 'stone', word: ctx.ch('石') }).move(-0.4, 0, 0.3); ctx.add(s);
    const n = new Nature(ctx, { word: ctx.ch('木'), season: 'autumn' }); n.ki([6.4, -1], { h: 4, seed: 2 }); n.tuft([-5.2, 0.3], { h: 0.25 }); n.done();
    ctx.actor(new Neighbour(), [2.6, 0, 0], 0);
    ctx.nav.area([[-14, -8], [14, -8], [14, 9], [-14, 9]]);
    for (const id of Object.keys(THINGS)) ctx.interact({ id, at: THINGS[id].at, r: 0.7, remote: true, label: id, use: () => { aim = id; } });
  },
  start(ctx) {
    if (ctx.app.params.state !== 'ink') { ctx.reveal.all(true); } void CH_ALWAYS;
    if (!ctx.app.params.manual) panel(ctx);
    (window as unknown as Record<string, unknown>).__fx = {
      fx, gags, gagList: [...GAGS.keys()], extraList: [...EXTRAS.keys()], things: THINGS,
      cam: (id: string, zoom = 1, more: Partial<Shot> = {}) => { const t = THINGS[id]; ctx.cam.cut({ look: t.look, yaw: 0, pitch: 12, fov: 20, frame: [t.frame / zoom, t.frame / zoom], follow: 0, parallax: 0, ...more }); },
      fire: (sign: string, id = 'stone') => { void gags.play(sign, { at: spot(ctx, id), size: THINGS[id].size, ctx }); },
      extra: (sign: string) => { void gags.extra(sign, ctx); }, her: () => ctx.player as Courier,
    };
  },
});
let aim = 'stone';
const spot = (ctx: SceneCtx, id: string): V3 => { if (id === 'her') { const p = ctx.player.pos; return [p.x, p.y + 0.6, p.z]; } return THINGS[id].at; };
function panel(ctx: SceneCtx): void {
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:10px;right:10px;bottom:8px;display:flex;flex-wrap:wrap;gap:3px;pointer-events:auto;font:20px serif;z-index:5'; ctx.app.ui.append(d); ctx.own({ dispose: () => d.remove() });
  const add = (t: string, f: () => void, c = '#fbf7ed'): void => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = `border:1px solid #999;background:${c};border-radius:4px;padding:2px 5px;cursor:pointer`; b.onclick = (e) => { e.stopPropagation(); f(); }; b.onpointerdown = (e) => e.stopPropagation(); d.append(b); };
  for (const id of Object.keys(THINGS)) add(id, () => { aim = id; }, '#e8d6b0'); for (const s of GAGS.keys()) add(s, () => { void gags.play(s, { at: spot(ctx, aim), size: THINGS[aim].size, ctx }); }); for (const s of EXTRAS.keys()) add(s, () => { void gags.extra(s, ctx); }, '#d6e6d0');
  const at = (): V3 => { const p = spot(ctx, aim); return [p[0], p[1] + 0.8, p[2] + 0.5]; };
  for (const [n, f] of Object.entries({ splash: () => fx.splash(at()), drip: () => fx.drip(at(), { floor: 0 }), water: () => fx.water(at(), { floor: 0 }), ring: () => fx.ring([at()[0], 0, at()[2]]), puff: () => fx.puff(at()), rays: () => fx.rays(at()), scraps: () => fx.scraps(at(), { floor: 0 }), leaves: () => fx.leaves(at(), { floor: 0 }), petals: () => fx.petals(at(), { floor: 0 }), feathers: () => fx.feathers(at(), { floor: 0 }), gold: () => fx.gold(at(), { floor: 0 }), sparkle: () => fx.sparkle(at()), note: () => fx.note(at(), Math.floor(Math.random() * 8)), smoke: () => fx.smoke(at()) })) add(n, f, '#dce3ee');
}
void Vector3;
