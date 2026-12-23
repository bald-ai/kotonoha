// Plays the last chapter with real clicks from any of its stages, clock turned by hand, and films it.
//   tools/slot.sh node test/play/a4s4-evening.mjs --scene a4s4 --until a4s4-letter --out /tmp/a4/film --every 0.8 --size 800x450
//   --spawn still   start at the last word        --flags a,b=3    --hash 'name=…'     --file other.html
//   --hold 1.2,3    lets go of the button after so many seconds of holding, then holds again (what the fox does then)
//   --idle          never touches the asking hand: it comes by itself       --max 240  seconds of game time      --log  every change of state
import fs from 'node:fs';
import path from 'node:path';
import { start } from './a4s4-lib.mjs';
const o = {}, a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; }
const [w, h] = String(o.size ?? '800x450').split('x').map(Number), out = o.out ?? '/tmp/a4/film', every = Number(o.every ?? 0), max = Number(o.max ?? 240), until = String(o.until ?? 'a4s4-home').split(',');
fs.mkdirSync(out, { recursive: true });
const hash = [o.hash ?? '', o.spawn ? `spawn=${o.spawn}` : ''].filter(Boolean).join('&'), g = await start({ scene: o.scene ?? 'a4s4', w, h, out, flags: o.flags ?? '', hash, ...(o.file ? { file: path.resolve(o.file) } : {}) }), p = g.page;
const state = () => p.evaluate(() => { const s = window.__k.state(); return { scene: s.scene, busy: s.busy, now: s.evening?.now ?? s.bend?.now ?? s.home?.now ?? s.letter?.phase ?? '', at: s.evening?.at ?? s.home?.at ?? null, calm: s.evening?.calm ?? 0, fox: s.evening?.fox ?? 0, letter: s.letter ?? null }; });
let t = 0, n = 0, held = false, holdT = 0, lets = o.hold ? String(o.hold).split(',').map(Number) : [], seen = '', since = 0, next = 0; const events = [], T0 = Date.now();
const shot = async (name) => { const f = `${String(n++).padStart(3, '0')}-${t.toFixed(1)}-${name}`.replace(/[^\w.-]+/g, '_'); await g.shot(f); return f; };
try {
  for (; t < max;) {
    const s = await state(), key = `${s.scene}:${s.now}`;
    if (key !== seen) { events.push([+t.toFixed(1), key]); if (o.log) console.log(t.toFixed(1), key, JSON.stringify(s.at)); seen = key; since = 0; if (every) { await shot(key); next = t + every; } }
    if (until.includes(s.scene) || until.includes(s.now)) break;
    if (s.now === 'hand' && !o.idle) { if (!held && since > 1.8) { await p.mouse.move(w * 0.5, h * 0.55); await p.mouse.down(); held = true; holdT = 0; } else if (held && lets.length && holdT > lets[0]) { lets.shift(); await p.mouse.up(); held = false; since = 0.9; } } else if (held) { await p.mouse.up(); held = false; }
    if (s.at && /^(ask|deliver\d|sheet)$/.test(s.now) && since > Number(o.wait ?? 0.8)) { await p.mouse.move(s.at.x - 40, s.at.y); await g.step(0.1); await p.mouse.move(s.at.x, s.at.y); await g.step(0.15); if (every) await shot(`${key}-over`); await p.mouse.down(); await p.mouse.up(); }
    if (s.now === 'plate' && since > Number(o.wait ?? 1.2)) { const b = await p.$('[data-k="slot:2"]'); if (b) { if (every) await shot('strip'); await b.click(); } }
    const dt = held ? 0.1 : 0.2; await g.step(dt); t += dt; since += dt; holdT += dt; if (every && t >= next) { await shot(key); next = t + every; }
  }
} catch (e) { console.error('STOPPED', e.message); await shot('error'); console.log(JSON.stringify(await state().catch(() => 0))); }
console.log(`${t.toFixed(1)} s of play in ${((Date.now() - T0) / 1000).toFixed(0)} s, ${n} pictures; ${events.map(([q, k]) => `${q} ${k}`).join(' · ')}`);
if (p.problems.length) { console.log('PROBLEMS', [...new Set(p.problems)].slice(0, 12)); process.exitCode = 1; }
await g.close();
