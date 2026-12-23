/**
 * Footsteps. An unnamed world is a sheet of paper, and it sounds like one. Ground that has its colour back sounds like ground.
 * What it sounds like: stage(ctx, { ground: 'stone' }), or a function of the place: { ground: (x, z) => (z < -4 ? 'wood' : 'grass') }, or false for silence.
 * People of a scene are heard when their `surface` says what they walk on: gama.surface = 'wood'.
 */
import { audio } from '../audio/index.ts';
import type { Ground } from '../audio/names';
import type { App } from '../core/app';
import { bus } from '../core/events';
import { clamp } from '../kit/geo';
import { placeDef } from './climb';
import type { Stage } from './stage';

const GROUNDS: readonly string[] = ['stone', 'wood', 'grass', 'snow', 'water', 'leaves', 'paper'] satisfies Ground[];
const USUAL: readonly Ground[] = ['snow', 'grass', 'grass', 'snow', 'grass'];
const known = (s: string): s is Ground => GROUNDS.includes(s);

export function installSteps(app: App, stage: () => Stage | null): void {
  const p = { x: 0, y: 0 };
  bus.on('step', (e) => {
    const c = app.ctx, own = stage()?.o.ground, her = e.who === 'player', fox = e.who === 'fox'; if (!c || own === false) return;
    if (!her && !fox && !known(e.surface)) return;
    const y = app.player.pos.y, r = c.reveal, d = Math.hypot(e.x - app.player.pos.x, e.z - app.player.pos.z);
    if (d > 14 || !app.cam.project(e.x, y, e.z, p)) return;
    const on: Ground = known(e.surface) ? e.surface : app.mood.num('snow') > 0.5 ? 'snow' : r.reached(0, e.x, y, e.z) * r.strength(0) < 0.2 ? 'paper' : (typeof own === 'function' ? own(e.x, e.z) : own) ?? USUAL[placeDef(c.id)?.act ?? 1];
    const pan = clamp((p.x / app.width) * 2 - 1, -1, 1) * 0.7;
    if (fox) audio.sfx('foxstep', { pan, gain: 0.3 * (1 - d / 16) }); else audio.sfx('step', { on, pan, gain: (her ? 0.45 : 0.32) * (1 - d / 16) });
  });
}
