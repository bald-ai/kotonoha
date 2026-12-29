/**
 * Every click gets an answer: things that are asleep. An interactable whose `when` says no is still there to be seen, and she cannot know that it is not its turn.
 *
 *   ctx.interact({ id: 'umbrella', …, when: () => counted, not: 'not.2-d.umbrella', use })            a line of the narrator (docs/acts/answers.md)
 *   not: ['not.x1', 'not.x2']                 several take turns; after the last one only the gesture is left, until a minute has gone by
 *   not: () => (tired ? 'not.x' : null)       it depends. null = the usual: she goes there and leans over to it, the fox looks, the thing says what it is made of
 *   not: () => { wobble(); return true; }     a gesture of its own is the whole answer
 *   not: { say: 'not.x', her: 'shake' }       with an act of her body; fox: 'tilt', stay: true (she does not walk there)
 *   not: () => false                          it is not there: the click means what lies behind it
 *
 * Left out, and something can be seen there: the usual (and at the third click the narrator says that it is not broken). Nothing to be seen: a click on the ground, as ever. No line comes while anybody else is telling something, or
 * during a film, and none twice in a row. Nothing here runs per frame, and the next click takes her on at once.
 */
import { audio } from '../audio/index.ts';
import type { App } from '../core/app';
import { bus } from '../core/events';
import type { Interactable, Not, Why } from '../core/interact';
import { Path } from '../core/nav';
import { beside, onFloor, strike } from '../core/sight';
import { Performer } from '../chars';
import { KIND } from '../kit/geo';
import { Vector3 } from 'three';
import { ANSWERS } from './answers';
import type { Game } from './game';
import { str, type StrId } from './strings';

type Body = Performer<string, string>;
/** What she does in front of something that says nothing: the first two take turns, the third is for the third click. */
const HERS = ['peek', 'reach', 'shake'], FOX = ['tilt', 'sniff', 'look'];
/** To whoever clicks the same silent thing three times. */
const PATIENCE: Why = { say: ['not.again1', 'not.again2', 'not.again3'] };
/** Poses with something in both arms. */
const LADEN = new Set(['carry', 'aloft', 'holdOut', 'show']);
/** A line is heard again after so many seconds. */
const AGAIN = 60;
const o = new Vector3(), d = new Vector3(), u = new Vector3(), w = new Vector3(), way = new Path(), spot = { x: 0, y: 0 };
const why = (n: Not): Why | null => (n === null || n === undefined || typeof n === 'boolean' ? null : typeof n === 'string' || Array.isArray(n) ? { say: n as StrId | readonly StrId[] } : (n as Why));

/** What a click there would get: for tools/silent.mjs. */
export interface Answer { id: string; kind: 'line' | 'own' | 'usual'; say?: StrId }

export interface Asleep { /** What a click there would get. */ answer(x: number, y: number): Answer | null; /** A remark beside the story, by the same rules: not while anybody else is telling something, and none twice. */ remark(say: StrId | readonly StrId[]): boolean }
export function installAsleep(app: App, game: Game): Asleep {
  const heard = new Map<StrId, number>(); let last: StrId | null = null, n = 0, seen = '', times = 0, at = -99;

  /** What it says itself, or what answers.ts says for it. undefined = nothing special. */
  const own = (i: Interactable): Not => {
    const n = i.def.not; if (n !== undefined) return typeof n === 'function' ? n() : n; const t = ANSWERS[app.ctx!.id], g = game.stage; if (!t || !g) return undefined;
    const e = t[i.id] ?? t[i.id.slice(0, i.id.indexOf(':') + 1)] ?? t[i.id.replace(/\d+$/, '')]; return typeof e === 'function' ? e(g, i) : e;
  };
  /** Is anything of it to be seen? Its middle and four places around it. */
  const visible = (i: Interactable): boolean => {
    const c = app.ctx!, r = i.def.r ?? 0.7, m = app.cam; if (!m.project(i.pos.x, i.pos.y, i.pos.z, spot)) return false; const x = spot.x, y = spot.y, px = Math.min(90, r * 0.5 * m.pixelsPerMetre(i.pos.x, i.pos.y, i.pos.z));
    for (let k = 0; k < 5; k++) { m.ray(x + (k === 1 ? px : k === 2 ? -px : 0), y + (k === 3 ? px : k === 4 ? -px : 0), u, w); const h = strike(c, u, w); if (h && h.kind !== KIND.ground && h.kind !== KIND.sky && h.kind !== KIND.snow && h.kind !== KIND.cloud && !onFloor(c, h) && Math.hypot(h.x - i.pos.x, h.y - i.pos.y, h.z - i.pos.z) < Math.max(0.6, r * 1.25)) return true; }
    return false;
  };
  /** The first one under the pointer that has something to say, and what. */
  const find = (x: number, y: number): { i: Interactable; not: Not; at: Vector3 } | null => {
    const c = app.ctx; if (!c) return null; let first: Interactable | null = null;
    if (x < 0) { // the use key: only what has an answer of its own, and only right in front of her
      const p = app.player.pos, far = (i: Interactable): number => Math.hypot(i.pos.x - p.x, i.pos.z - p.z) - (i.def.r ?? 0.7) * 0.5;
      for (const i of c.items.list.filter((q) => q.def.not !== false && !q.active && far(q) < 1.9 && Math.abs(q.pos.y - p.y) < 2.4).sort((q, r) => far(q) - far(r))) { const a = own(i); if (a !== undefined && a !== null && a !== false) return { i, not: a, at: i.pos }; }
      return null;
    }
    const l = c.items.sleeping(x, y, app.cam, app.input.touch); if (!l.length) return null;
    app.cam.ray(x, y, o, d); const h = strike(c, o, d), who = app.someone(x, y), hit = h ? new Vector3(h.x, h.y, h.z) : null, floor = !h || h.kind === KIND.ground || h.kind === KIND.sky || h.kind === KIND.snow || h.kind === KIND.cloud || onFloor(c, h);
    for (const i of l) {
      const r = i.def.r ?? 0.7, there = who ? Math.hypot(who.pos.x - i.pos.x, who.pos.z - i.pos.z) < 0.4 : !!hit && !floor && hit.distanceTo(i.pos) < Math.max(0.5, Math.min(1.3, r));
      if (who && !there) continue; const a = own(i); if (a === false) continue; if (a === undefined || a === null) { if (there && !who) first ??= i; continue; } // (who has nothing of his own to say is greeted: greet.ts)
      const near = app.cam.project(i.pos.x, i.pos.y, i.pos.z, spot) ? Math.hypot(spot.x - x, spot.y - y) / Math.max(24, r * app.cam.pixelsPerMetre(i.pos.x, i.pos.y, i.pos.z)) : 9;
      if (!there && (near > 0.6 || !visible(i))) continue; // beside a thin thing, or the ground in front of it: that is where she wants to go; and nobody talks about cups that are not on the table yet
      return { i, not: a, at: there && hit && !who ? hit : i.pos };
    }
    return first ? { i: first, not: null, at: hit! } : null;
  };
  /** The next line of this thing that has not been said for a while. */
  const line = (w: Why): StrId | null => {
    if (!w.say) return null; const l = typeof w.say === 'string' ? [w.say] : w.say;
    for (const s of l) { const t = heard.get(s); if (s !== last && (t === undefined || app.time - t > AGAIN)) return s; }
    return null;
  };

  const remark = (w: Why | null): boolean => { const s = w && !game.telling && !app.ctx?.only && !app.input.holds('cutscene') ? line(w) : null; if (!s) return false; heard.set(s, app.time); last = s; game.aside(str(s)); return true; };

  app.onAsleep = (x, y) => {
    const f = find(x, y), c = app.ctx; if (!f || !c) return false; const { i, not } = f, w = why(not), p = app.player as unknown as Body, fox = game.stage?.fox, me = ++n, to = { pos: f.at.clone(), eyeLevel: 0 };
    app.using = null; times = i.id === seen && app.time - at < 14 ? times + 1 : 0; seen = i.id; at = app.time;
    // At once: the thing gives way a little and says what it is made of, both of them look at it.
    app.touch.pop(to.pos, 0.7, app.cam); app.ripple(to.pos.x, to.pos.y, to.pos.z, 0.3);
    if (x >= 0 && app.onKnock) { app.cam.ray(x, y, o, d); app.onKnock(o, d, true); }
    p.regard(to, 2.2); if (fox?.here && fox.mode !== 'sleep') fox.body.regard(to, 2.6);
    if (not === true) return true; // (it makes its own sound)
    audio.sfx('answer', { why: w?.why ?? 'no', pan: app.cam.project(to.pos.x, to.pos.y, to.pos.z, spot) ? Math.max(-1, Math.min(1, (spot.x / app.width) * 2 - 1)) * 0.7 : 0 });
    if (w) remark(w); else if (times === 2) { const g = game.stage; if (g?.ctx === c && (g.means(to.pos) || g.means(i.pos))) g.speaks(); else remark(PATIENCE); } // (the third click: is it broken? Never said about the one thing the ribbon names: then the fox speaks)
    if (app.rooted || c.only) return true;
    void (async () => {
      const live = (): boolean => me === n && !c.gone && app.ctx === c && !app.using;
      const def = i.def, r = def.r ?? 0.7, near = def.near ?? r + 0.5, flat = Math.hypot(i.pos.x - p.pos.x, i.pos.z - p.pos.z);
      if (!w && x >= 0) { // nothing special: she goes where a click there has always sent her, and turns to it (a bamboo curtain that has opened is as wide as the wood: whoever clicks there wants to walk through)
        app.walkTowards(x, y, true, [to.pos.x, to.pos.y, to.pos.z]); const t = c.time; await c.until(() => !p.walking || c.time - t > 12); if (p.walking) return;
      } else if (!w?.stay && !def.remote && flat > near + 0.4) {
        // To where one stands when one uses it, if there is a short way; else as near as a click on the ground there would bring her.
        const side = def.stand ? null : beside(c, p, i.pos, near), goal = def.stand ?? side ?? [i.pos.x, p.pos.y, i.pos.z], g = goal as readonly number[], gx = g[0], gz = g[g.length - 1];
        const there = !c.nav.empty && c.nav.find(p.pos, { x: gx, y: p.pos.y, z: gz }, way), e = (way.n - 1) * 3, reach = there && Math.hypot(way.pts[e] - gx, way.pts[e + 2] - gz) < (def.stand || side ? 0.4 : near + 0.6) && way.length() < 16;
        if (reach) { bus.emit('walk:click', { x: gx, y: g.length > 2 ? g[1] : p.pos.y, z: gz }); if (!(await p.walkTo(goal as [number, number, number], { near: def.stand || side ? 0.05 : near }))) return; }
        else if (x >= 0) { app.walkTowards(x, y, false); const t = c.time; await c.until(() => !p.walking || c.time - t > 12); if (p.walking) return; }
      } else if (p.walking) p.stop();
      if (!live() || p.walking) return; await p.turnTo([to.pos.x, to.pos.z]); const free = p.base === 'stand'; if (!live() || p.walking || p.act !== null || !(free || LADEN.has(p.base)) || app.input.locked) return;
      const l = p.acts as string[], act = free ? w?.her ?? HERS[times < 2 ? me % 2 : 2] : 'shake'; /* (only her head: something lies in her arms) */ if (l.includes(act)) void p.play(act);
      if (fox?.here && fox.mode === 'follow' && !fox.body.walking && fox.body.act === null) void fox.do((w?.fox ?? FOX[times % FOX.length]) as 'tilt');
    })();
    return true;
  };
  // And the scenery: she turns to it by herself (App.walkTowards), the fox looks, too.
  bus.on('walk:click', (e) => { const f = game.stage?.fox, t = e.thing; if (t && f?.here && f.mode !== 'sleep') f.body.regard({ pos: new Vector3(t[0], t[1], t[2]), eyeLevel: 0 }, 1.6); });
  return { remark: (say) => remark({ say }), answer: (x, y) => { const f = find(x, y); if (!f) return null; const w = why(f.not), say = w?.say ? (typeof w.say === 'string' ? w.say : w.say[0]) : undefined; return { id: f.i.id, kind: say ? 'line' : f.not === null || f.not === undefined ? 'usual' : 'own', ...(say ? { say } : {}) }; } };
}
