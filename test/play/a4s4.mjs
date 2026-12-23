// The last chapter, played with real clicks: four places, one evening, from the open screen to the window. There are no steps to list, so it asks the
// scene what it is waiting for. Used by the climb (tools/player.mjs: dry.mjs a4s4, dry.mjs --all) and by a4s4-dry.mjs, which prints every moment.
import { errors, Stuck } from '../../tools/player.mjs';

export const now = (s) => s.evening && s.scene === 'a4s4' ? s.evening : s.bend && s.scene === 'a4s4-bend' ? s.bend : s.home && s.scene === 'a4s4-home' ? s.home : s.letter && s.scene === 'a4s4-letter' ? { now: s.letter.phase, letter: s.letter } : { now: '' };
/** until: places or moments to stop at · max: seconds of play · idle: she does nothing · reload: a fresh game once at every moment. Returns the number of moments. */
export async function play(b, { until = ['a4s4-home'], max = 500, idle = false, reload = false, say } = {}) {
  let t = 0, seen = '', since = 0, held = false, n = 0; const [W, H] = b.size, pressed = new Set(), list = Array.isArray(until) ? until : ['a4s4-home'];
  for (; t < max; ) {
    const s = await b.st(), e = now(s), key = `${s.scene}:${e.now}`;
    if (key !== seen) {
      n++; say?.(`${t.toFixed(1)} ${key} ${e.at ? JSON.stringify(e.at) : ''}`); seen = key; since = 0; await b.step(0.8); await b.shot?.(`a4s4-${key}`);
      if (reload && n > 1 && !held && !pressed.has(key)) { // once at every moment: she may have to see the last one again
        pressed.add(key); await b.reopen(); await b.enter(); await b.step(0.5); const q = await b.st(); seen = `${q.scene}:${now(q).now}`; say?.(`   again: ${seen}`); }
    }
    const bad = errors(b); if (bad.length) throw new Stuck(`a4s4 at ${t.toFixed(1)} s, ${seen}: ${bad.slice(0, 3).join(' | ')}`);
    if (list.includes(s.scene) || list.includes(e.now)) { if (held) await b.key('Space', 'up'); return n; }
    if (e.now === 'hand' && !idle) { if (!held && since > 1.8) { await b.key('Space', 'down'); held = true; } } else if (held) { await b.key('Space', 'up'); held = false; }
    if (e.at && since > 0.8 && e.now !== 'hand') await b.tap(e.at.x, e.at.y);
    if (e.now === 'plate' && since > 1) await b.dom('slot:2', 2);
    if (e.letter) { const l = e.letter; if (l.waiting && l.at) await b.tap(l.at[0], l.at[1]); else if (l.seam) await b.tap(...l.seam); else if (since > 3) await b.tap(W / 2, H / 2); }
    await b.step(0.2); t += 0.2; since += 0.2;
  }
  throw new Stuck(`a4s4: not at the window after ${max} s, last ${seen}`);
}
