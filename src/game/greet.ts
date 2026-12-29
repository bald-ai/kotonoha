/**
 * Everybody answers. Who is no part of a puzzle can be clicked all the same: she walks up to him and bows (she bows to everything), and he answers.
 * He looks at her, nods if he has nothing else to do, says something in his little voice, and says again what he has said here last: that is how one learns.
 * Nobody is interrupted, nobody is woken: who sleeps, is switched off or frozen has a small answer of his own. A second and a third click get another answer.
 * Nothing waits for any of this: the next click takes her on at once.
 *
 * Something that is no Performer but wants to answer sets `greets = true` and gets the glance and a hop. `greets = false` = never.
 */
import { audio } from '../audio/index.ts';
import type { SfxOpts, Voice as Who } from '../audio/names';
import type { App } from '../core/app';
import type { Actor } from '../core/actor';
import { bus } from '../core/events';
import { Path } from '../core/nav';
import { beside, tallOf, wideOf } from '../core/sight';
import { Performer } from '../chars';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import { stageOf, whereTo } from './stage';
import { Vector3 } from 'three';

type Player = Performer<string, string>;
/** Poses in which nobody is to be disturbed. */
const REST = new Set(['sleep', 'doze', 'doorsleep', 'nap', 'snooze', 'asleep', 'off', 'down', 'lie', 'faint', 'hide', 'fall', 'iced', 'blue', 'cold']);
/** Poses with free hands: only then more than a nod. */
const FREE = new Set(['stand', 'sit', 'loaf', 'swim', 'rest']);
/** What somebody may do when he is greeted again. The first one he knows, and then the next. */
const MORE = ['wave', 'laugh', 'joy', 'yoshi', 'look', 'scratch', 'stretch', 'preen', 'huh', 'cheer', 'dance', 'tilt'];
const FIRST = ['nod', 'tilt', 'blink', 'look', 'turn', 'feel'];
const VOICE: Record<string, readonly [Who | null, number]> = { nagi: ['river', -3], kachi: ['river', 2], gama: ['river', -6], chika: ['lantern', 4], moka: ['lantern', -4], beru: ['lantern', 0], karel: ['robot', 0], koishi: ['stone', 6], day: ['stone', 2], night: ['stone', -2], guard: ['stone', -6], hill: ['stone', -10], gardener: ['stone', 0], child: ['child', 4], mother: ['stone', 1], father: ['stone', -4], bear: ['stone', -9] };

/** A nod, if he stands about and has nothing else to do. */
export function nodIf(a: Actor): void { if (!(a instanceof Performer)) return; const p = a as unknown as Player; if (p.act === null && !a.walking && a.gait < 0.05 && FREE.has(p.base) && (p.acts as string[]).includes('nod')) void p.play('nod'); }
const v = new Vector3(), way = new Path();
export function installGreetings(app: App): void {
  let n = 0, again = 0, seen: Actor | null = null, noticed: Actor | null = null, at = -9;
  const pan = (a: Actor): number => fx?.pan([a.pos.x, a.pos.y, a.pos.z]) * 0.7 || 0;

  const voice = (a: Actor): void => {
    const o: SfxOpts = { pan: pan(a), gain: 0.8 }, k = a.name.toLowerCase(), h = tallOf(a);
    if (/hen|sparrow|crow|heron|duck/.test(k)) { audio.sfx(k.includes('crow') ? 'crow' : k.includes('duck') ? 'quack' : 'wings', { ...o, gain: 0.35, pitch: h < 0.3 ? 9 : h > 1 ? -5 : 4 }); return; }
    if (k.includes('cat')) { audio.sfx('purr', { ...o, gain: 0.7 }); return; }
    if (k.includes('koi')) { audio.sfx('plip', { ...o, gain: 0.6 }); return; }
    if (/crab|beetle/.test(k)) { audio.sfx('tok', { ...o, gain: 0.4, pitch: 7 }); return; }
    if (/^frog/.test(k)) { audio.sfx('ribbit', { ...o, gain: 0.6 }); return; }
    const w = VOICE[k] ?? [app.ctx?.id.startsWith('a2') ? 'river' : app.ctx?.id.startsWith('a3') ? 'lantern' : 'stone', h > 2.4 ? -9 : h < 0.7 ? 5 : 0]; if (w[0]) audio.sfx('say', { ...o, who: w[0], pitch: w[1] + (again % 3) * 2 });
  };
  /** What he has said here last, once more. */
  const word = (a: Actor): { spot: V3 | null } | null => { const s = stageOf(app.ctx); return s?.voices.find((x) => 'pos' in x.def.at && (x.def.at.pos === a.pos || Math.hypot(whereTo(x.def.at, v).x - a.pos.x, v.z - a.pos.z) < 0.5))?.again() ?? null; };
  /** The other one's turn. */
  const answer = (a: Actor, words: boolean, told = false): void => {
    const her = app.player, p = a instanceof Performer ? (a as unknown as Player) : null, busy = !p || p.act !== null || a.walking || a.gait > 0.05, acts = p ? p.acts as string[] : [];
    if (p && REST.has(p.base)) { // it sleeps: she must not wake it. A cat opens one eye
      if (acts.includes('one') && !busy) void p.play('one'); else a.hop(0.035); if (fx) fx.puff([a.pos.x, a.pos.y + tallOf(a) * 0.8, a.pos.z], { size: 0.16, n: 4, quiet: true }); audio.sfx('snore', { pan: pan(a), gain: 0.22, pitch: 5 }); return;
    }
    a.regard(her, 2.4);
    if (!busy && p) { const l = again && FREE.has(p.base) ? MORE.filter((x) => acts.includes(x)) : []; const act = l.length ? l[(again - 1) % l.length] : FIRST.find((x) => acts.includes(x)); if (act) void p.play(act, { seconds: 2.4 }); else a.hop(0.08); } else if (!p) a.hop(0.08);
    if (!words) { voice(a); return; }
    if (told) { voice(a); return; }
    const said = word(a); if (!said) voice(a); else if (said.spot) { const k = said.spot; voice(a); a.regard({ pos: new Vector3(k[0], k[1], k[2]), eyeLevel: 0 }, 1.6); fx?.ring([k[0], k[1] + 0.03, k[2]], { size: 0.5, quiet: true }); }
  };

  app.onSomeone = (a) => {
    const c = app.ctx, p = app.player, me = ++n; if (!c || !p.visible) return false;
    const live = (): boolean => me === n && !c.gone && app.ctx === c && !app.input.locked;
    again = a === seen && c.time - at < 14 ? again + 1 : 0; seen = a; at = c.time;
    app.ripple(a.pos.x, a.pos.y + tallOf(a) * 0.5, a.pos.z, Math.min(0.6, tallOf(a) * 0.4)); if (!(a instanceof Performer && REST.has((a as unknown as Player).base))) a.regard(p, 1.4); // at once: he has noticed
    const near = 0.75 + wideOf(a), flat = Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z), told = !(a instanceof Performer && REST.has((a as unknown as Player).base)) && !!word(a); // his word comes at once: whoever clicks on somebody who calls wants to read it again, not to watch her walk
    void (async () => {
      if (flat > near + 0.35 && !app.rooted) {
        const there = !c.nav.empty && c.nav.find(p.pos, { x: a.pos.x, y: p.pos.y, z: a.pos.z }, way), e = (way.n - 1) * 3, reach = there && Math.hypot(way.pts[e] - a.pos.x, way.pts[e + 2] - a.pos.z) < near + 0.9 && Math.abs(way.pts[e + 1] - a.pos.y) < 1.6 && way.length() < 13;
        if (reach) { const s = beside(c, p, a.pos, near, near + 0.35); if (!(await p.walkTo(s ?? [a.pos.x, p.pos.y, a.pos.z], { near: s ? 0.05 : near })) || !live()) return; } else p.stop(); // too far, or no way there: from where she is
      } else p.stop();
      await p.turnTo([a.pos.x, a.pos.z]); if (!live() || p.walking) return;
      const h = p as unknown as Player;
      if (a.name === 'cat' && h.base === 'stand' && h.act === null && a instanceof Performer && !a.walking) { // a cat: down on her knees, and let it decide
        const cat = a as unknown as Player, asleep = REST.has(cat.base); h.settle('palm'); a.regard(p, 3); await c.wait(0.8);
        if (live()) { void cat.play(asleep ? 'one' : again % 2 ? 'stretch' : 'blink'); audio.sfx('purr', { pan: pan(a), gain: 0.8 }); fx?.note([a.pos.x, a.pos.y + 0.55, a.pos.z], 2, { quiet: true, size: 0.13 }); await c.until(() => !live() || p.walking || c.time - at > 60 || cat.act === null); }
        if ((h.base as string) === 'palm') h.settle('stand'); return;
      }
      if (h.act === null) void h.play(h.base === 'stand' && !again ? 'bow' : 'nod'); // (her hands may be full)
      await c.wait(again ? 0.3 : 0.5); if (!live()) return;
      answer(a, true, told);
    })();
    return true;
  };
  // Left alone she follows the pointer with her eyes, as somebody does whom one shows something. And whoever stays away for long gets a wave.
  const spot = { pos: new Vector3(), eyeLevel: 0 }, o = new Vector3(), d = new Vector3(); let px = 0, py = 0, moved = -9, idle = 0, waved = 40, shaken = false;
  app.late.push((dt) => {
    const c = app.ctx, p = app.player as unknown as Player, q = app.input; if (!c || dt <= 0) return;
    const shook = p.act === 'snowhat' && p.actTime > 0.85; if (shook && !shaken) { const y = p.pos.y + 1.12; for (let i = 0; i < 3; i++) fx?.dust([p.pos.x + Math.sin(i * 2.1) * 0.16, y, p.pos.z + Math.cos(i * 2.1) * 0.16], 'snow', { size: 0.15, n: 3, delay: i * 0.13, floor: p.pos.y }); audio.sfx('sweep', { gain: 0.12, pitch: 5 }); } shaken = shook; // the snow from her hat
    if (p.walking || p.gait > 0.02 || p.act !== null || q.locked || app.using || app.rooted || !p.visible || c.only) { idle = 0; if (p.walking) waved = 40; return; }
    idle += dt; if (q.x !== px || q.y !== py) { px = q.x; py = q.y; moved = app.time; }
    if (p.base !== 'stand' || p.watching) return;
    if (idle > 0.5 && q.over && !q.touch && !q.byKeys && app.time - moved < 2.2) {
      app.cam.ray(px, py, o, d); const k = ((p.pos.x - o.x) * d.x + (p.pos.y + 0.7 - o.y) * d.y + (p.pos.z - o.z) * d.z); spot.pos.copy(o).addScaledVector(d, k * 0.985); // a little on our side of her: she looks at the glass, not through it
      p.regard(spot, 0.35);
    } else if (idle > waved && app.time - moved > 20) { waved = idle + 90; const e = app.cam.cam.position; void p.turnTo([e.x, e.z]).then(() => { if (!p.walking && p.act === null && !app.input.locked) void p.play('wave'); }); }
  });
  // A new place: she looks about, as one does, unless the place has something else in mind for her.
  bus.on('scene:enter', (e) => { const c = app.ctx, p = app.player as unknown as Player; if (e.from && c) void c.opened.then(() => c.wait(0.25)).then(() => { if (!c.gone && p.act === null && !p.walking && !p.watching && p.base === 'stand' && p.visible && !app.input.locked && !app.using) void p.play('look'); }); });
  // Pointed at, people look up: they know that they are meant.
  app.onNotice = (a) => { const t = app.time; if (a === noticed && t < at + 4) return; noticed = a; at = Math.max(at, t - 4); const p = a instanceof Performer ? (a as unknown as Player) : null; if (p && REST.has(p.base)) return; a.regard(app.player, 1.1); };
}
