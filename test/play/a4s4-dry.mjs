// The last chapter without a browser: real engine, real clicks, no pictures. node test/play/a4s4-dry.mjs [scene] [--until a,b] [--max 300] [--idle] [--reload] [--quiet]
//   --reload   a fresh game from the save after every change of state: she must stand where she stood. A game opened from the address has no save (F5 would begin a new
//              climb), so this needs --save file.json: the save of a true climb that stands at the ending (node tools/dry.mjs --all --saves DIR writes DIR/a4s4.json)
import { readFileSync } from 'node:fs';
import { player } from '../../tools/dry.mjs';
import { play } from './a4s4.mjs';
const o = {}, rest = [], a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; } else rest.push(a[i]);
const t0 = Date.now(), make = await player({ size: [1000, 562] }), b = await make(o.save ? null : (rest[0] ?? 'a4s4'), { fresh: true }); let code = 0;
if (o.save) { const d = JSON.parse(readFileSync(String(o.save), 'utf8')); await b.load(Array.isArray(d) ? d : Object.entries(d).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])); }
else if (o.reload) { console.log('--reload needs --save file.json (see above)'); process.exit(2); }
try { const n = await play(b, { until: String(o.until ?? 'a4s4-home').split(','), max: Number(o.max ?? 400), idle: !!o.idle, reload: !!o.reload, say: o.quiet ? undefined : (x) => console.log(x) }); console.log(`ok: ${n} moments in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${b.clicks} clicks`); } catch (e) { console.error('FAIL', e.message); code = 1; }
const w = b.problems(); if (w.length) console.log([...new Set(w)].slice(0, 8).join('\n'));
await b.close(); process.exit(code);
