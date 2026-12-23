// The last chapter without a browser: real engine, real clicks, no pictures. node test/play/a4s4-dry.mjs [scene] [--until a,b] [--max 300] [--idle] [--reload] [--quiet]
//   --reload   a fresh game from the save after every change of state: she must stand where she stood
import { player } from '../../tools/dry.mjs';
const o = {}, rest = [], a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; } else rest.push(a[i]);
const scene = rest[0] ?? 'a4s4', until = String(o.until ?? 'a4s4-home').split(','), max = Number(o.max ?? 400), t0 = Date.now(), make = await player({ size: [1000, 562] }), b = await make(scene, { fresh: true });
let t = 0, seen = '', since = 0, held = false, code = 0; const track = [], W = 1000, H = 562;
const now = (s) => s.evening && s.scene === 'a4s4' ? s.evening : s.bend && s.scene === 'a4s4-bend' ? s.bend : s.home && s.scene === 'a4s4-home' ? s.home : s.letter && s.scene === 'a4s4-letter' ? { now: s.letter.phase, letter: s.letter } : { now: '' };
try {
  for (; t < max;) {
    const s = await b.st(), e = now(s), key = `${s.scene}:${e.now}`;
    if (key !== seen) { track.push(`${t.toFixed(1)} ${key}`); if (!o.quiet) console.log(t.toFixed(1), key, e.at ? JSON.stringify(e.at) : ''); seen = key; since = 0; if (o.reload && track.length > 1 && !held) { await b.reopen(); await b.step(0.5); const q = await b.st(), f = now(q); if (!o.quiet) console.log('   again:', `${q.scene}:${f.now}`); seen = `${q.scene}:${f.now}`; } }
    const errs = b.problems().filter((x) => !/^warning/.test(x)); if (errs.length) throw new Error(errs.slice(0, 3).join(' | '));
    if (until.includes(s.scene) || until.includes(e.now)) break;
    if (e.now === 'hand' && !o.idle) { if (!held && since > 1.8) { await b.key('Space', 'down'); held = true; } } else if (held) { await b.key('Space', 'up'); held = false; }
    if (e.at && since > 0.8 && e.now !== 'hand') await b.tap(e.at.x, e.at.y);
    if (e.now === 'plate' && since > 1) await b.dom('slot:2', 2);
    if (e.letter) { const l = e.letter; if (l.waiting && l.at) await b.tap(l.at[0], l.at[1]); else if (l.seam) await b.tap(...l.seam); else if (since > 3) await b.tap(W / 2, H / 2); }
    await b.step(0.2); t += 0.2; since += 0.2;
  }
} catch (e) { console.error('STOPPED at', t.toFixed(1), seen, '\n ', e.message); code = 1; }
if (t >= max) { console.error('too long, last:', seen); code = 1; }
console.log(`${code ? 'FAIL' : 'ok'}: ${t.toFixed(1)} s of play in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${b.clicks} clicks; ${track.length} moments; last ${seen}`); const w = b.problems(); if (w.length) console.log([...new Set(w)].slice(0, 8).join('\n'));
await b.close(); process.exit(code);
