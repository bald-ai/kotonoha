#!/usr/bin/env node
// Where does something move and nobody hears it? No browser.
//   nice -n 15 node tools/audio-mute.mjs a2s4 [a3s1 …] [--least 0.5] [--all] [--pace 4 --dir /tmp/hear: also leaves the diary for tools/audio-hear.mjs --again]
// Plays the play file of a place (tools/dry.mjs) with two recorders: everything that moves (tools/pace.mjs) and every call of the sound module (tools/audio-log.mjs).
// The list: movements of at least half a second that begin without a sound (nothing from 0.3 s before to 0.5 s after their beginning, steps not counted, and no cue is playing), with the line of the script. The
// camera, light and fading are left out as far as the line says so. What is left is for a human: most of it needs no sound, but a door does.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me), root = path.resolve(here, '..');
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { play } = await import('./player.mjs'), { SourceMap } = createRequire(import.meta.url)('node:module'), o = args(), least = Number(o.least ?? 0.5);
const open = await player({ probe: path.join(here, 'pace.mjs'), hear: true }); let map = null;
const LONG = { colour: 5, solved: 4, word: 3, onetree: 7, warm: 6, forest: 8, steps: 11, wind: 12, treelight: 12, name: 14, sunrise: 14, blossom: 14, umbrellas: 24, breakfast: 10, signs: 14, lampline: 11, act: 11, moon: 7, almost: 9, dear: 5, nightfall: 5, twist: 6, climb: 7, shrink: 4, unfold: 7, scale: 6, deep: 5, ride: 3 }, DULL = /cam\.|mood|setOpacity|opacity|\.fov|hush\.to|walk|turnTo|audio\.|shade|\.lit\b|glow|light|smoke|snow|wind/i;
for (const id of o._) {
  const b = await open(id, { fresh: true }); map ??= (() => { const m = new SourceMap(JSON.parse(fs.readFileSync(`${b.file}.map`, 'utf8'))), memo = new Map(), dir = path.dirname(b.file); return (p) => { let r = memo.get(p); if (r === undefined && p) { const [l, c] = p.split(':').map(Number), e = m.findEntry(l - 1, c - 1); r = e.originalSource ? `${path.relative(root, path.resolve(dir, e.originalSource.replace(/^file:\/\//, '')))}:${e.originalLine + 1}` : ''; memo.set(p, r); } return r ?? ''; }; })();
  let bad = ''; try { await play(b, id, { pace: Number(o.pace ?? 0) }); } catch (e) { bad = e.message.split('\n')[0]; } const rec = await b.probe('take'), log = await b.sounds(); await b.close();
  if (o.dir) { fs.mkdirSync(o.dir, { recursive: true }); fs.writeFileSync(path.join(o.dir, `${id}.log.json`), JSON.stringify({ id, log, bad })); } // for tools/audio-hear.mjs --again: one play, both answers
  const loud = log.filter((x) => ['sfx', 'cue', 'beat', 'tune', 'read', 'yes', 'stroke', 'writing', 'flames'].includes(x[2]) && !(x[2] === 'sfx' && /^(step|foxstep|hover|touch)$/.test(x[3])) || (x[2] === 'brush' && x[3] > 0.05) || x[2] === 'loop').map((x) => [x[0], x[2] === 'cue' ? LONG[x[3]] ?? 2 : x[2] === 'tune' ? 3 : 0]);
  const heard = (t) => loud.some(([u, d]) => u > t - 0.3 - d && u < t + 0.5), home = (at) => { const f = at.split(' ').filter(Boolean).map(map); return f.find((x) => /^src\/scenes\//.test(x)) ?? f.find((x) => /^src\/(game|chars|fx)\//.test(x)) ?? ''; }, by = new Map(), lines = new Map();
  const text = (w) => { const [f, n] = w.split(':'); let l = lines.get(f); if (!l) lines.set(f, (l = fs.readFileSync(path.join(root, f), 'utf8').split('\n'))); return l[Number(n) - 1]?.trim() ?? ''; };
  for (const c of rec.calls) { if (!['tween', 'acts'].includes(c.k) || (c.k === 'tween' && !(c.d >= least)) || heard(c.t0)) continue; const w = home(c.at); if (!w) continue; const q = by.get(w) ?? { n: 0, s: 0, t: c.t0, k: c.k, x: c.x ?? '' }; q.n++; q.s = Math.max(q.s, c.d || 1); by.set(w, q); }
  if (o.debug) console.log(`${rec.calls.length} calls, ${log.length} sounds, ${by.size} lines`); const l = [...by].filter(([w, q]) => q.k === 'acts' ? o.all : o.all || !DULL.test(text(w))).sort((a, z) => z[1].s * Math.min(4, z[1].n) - a[1].s * Math.min(4, a[1].n));
  console.log(`\n── ${id}${bad ? ` (played only this far: ${bad})` : ''}: ${l.length} lines of the script move something in silence`); for (const [w, q] of l.slice(0, Number(o.top ?? 40))) console.log(`${q.t.toFixed(0).padStart(5)} s  ${q.s.toFixed(1)} s ${q.n > 1 ? `${q.n}x` : '  '}  ${w}  ${q.x}  ${text(w).slice(0, 230)}`);
}
process.exit(0);
