#!/usr/bin/env node
// Does paper lie on her, on a sign or on a face? Plays a place without a browser and measures every sheet in every frame (test/_papers.ts: the real rule, sheets of about the right size).
//
//   node tools/labels.mjs a1d a2s2            plays the play files; after every step she points at everything that has a label      no name: all places
//   --cards   only the large cards and the narrator: on the ribbon, the two buttons, speech, each other, her, a leaf, a golden place? (each for more than 0.3 s; --all-lines: also on a sign or a face for more than a second); shown long enough to be read once?
//   --room test/ui-room.jsonl   writes what was in the way whenever a card came, for the small test of the rule (test/ui-room.test.mjs)
//   --quick   without the pointing      --until 20      --all-lines   also the sheets that are all right      --size 1280x720
// Per place: how many sheets, how many of them covered something for more than half a second by the old rule (always above the thing, the narrator always in the middle) and by the one of now.
// Pictures: node tools/photo.mjs a1d --until 9 --papers --do 'point lose:line'
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const file = path.join(os.tmpdir(), `papers-${process.pid}.txt`); process.env.KOTONOHA_PAPERS = file; process.on('exit', () => fs.rmSync(file, { force: true }));
const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { stepsOf } = await import('./player.mjs'), o = args(); let bad = 0, was = 0, all = 0;
const CARDS = !!o.cards || !!o.room; if (o.room) { process.env.KOTONOHA_ROOM = path.resolve(String(o.room)); if (!o._.length) fs.writeFileSync(process.env.KOTONOHA_ROOM, ''); } let cardsAll = 0, faults = 0, threads = 0;
const places = o._.length ? o._ : fs.readdirSync(path.join(here, '../test/play')).filter((f) => /^a\d.*\.txt$/.test(f)).map((f) => f.slice(0, -4)), make = await player(o);
for (const id of places) {
  fs.writeFileSync(file, ''); const b = await make(id, { fresh: true }), steps = stepsOf(id), end = o.until ? Number(o.until) : steps.length; let n = 0, why = '';
  const point = async () => {
    const s = await b.st(); if (s.locked.length || s.scene !== id) return; let k = 0;
    for (const i of s.items) { if (!i.active || !i.onScreen || k > 9 || /^flame|^leaf/.test(i.id)) continue; k++; await b.move(i.x, i.y); await b.step(0.35); }
    await b.move(3, 3); await b.step(0.1);
  };
  try { await b.settle(); while (n < end && n < steps.length) { if (!o.quick && !CARDS) await point(); await b.do(steps[n++]); } } catch (e) { why = ` (stopped at step ${n}: ${String(e.message).slice(0, 120)})`; } await b.step(6); const nowhere = CARDS ? [...new Set((await b.said()).filter((x) => /^\s*[\d.]+\s+no page /.test(x)).map((x) => x.replace(/^\s*[\d.]+\s+no page\s*/, '').trim()))] : []; await b.close();
  if (CARDS) {
    const raw = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)), l = raw.filter((x) => x.kind === 'label' || x.kind === 'narrator'), c = l.filter((x) => x.kind === 'label'), late = raw.filter((x) => x.kind === 'dropped').map((x) => x.text.trim().split(' ')[0]), wait = c.map((x) => x.wait ?? 0).sort((a, b) => a - b), wrong = [];
    for (const x of l) { const on = Object.entries(x.on ?? {}).filter(([k, [t]]) => t > 0.3 && k !== 'what changes' && (k !== 'sign or face' || (o['all-lines'] && t > 1))), short = x.kind === 'label' && x.t < x.need - 0.15; if (on.length || short) wrong.push({ x, on, short }); }
    cardsAll += c.length; faults += wrong.filter((w) => w.x.kind === 'label').length; threads += c.filter((x) => x.thread).length;
    console.log(`${id}: ${c.length} cards, ${c.filter((x) => x.thread).length} with a thread, ${wrong.length} faults; they came ${wait.length ? `${wait[Math.floor(wait.length / 2)].toFixed(1)} s (at most ${wait.at(-1).toFixed(1)})` : '-'} after the word${late.length ? `; only in the notebook: ${late.join(' ')}` : ''}${nowhere.length ? `; NO PAGE in the notebook: ${nowhere.join(' ')}` : ''}${why}`);
    for (const { x, on, short } of wrong) console.log(`    ${x.kind} "${x.text.slice(0, 46)}" at ${x.at}: ${[...on.map(([k, [t, s]]) => `${k} ${t} s (${k === 'gap' ? `${s} rem` : `${Math.round(s * 100)} %`})`), ...(short ? [`gone after ${x.t} s of ${x.need}`] : [])].join(', ')}`);
    continue;
  }
  const l = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)), half = (x) => x > 0.45, now = l.filter((x) => half(x.bad)), old = l.filter((x) => half(x.badWas)); all += l.length; bad += now.length; was += old.length;
  console.log(`${id}: ${l.length} sheets, before ${old.length}, now ${now.length} on something for more than half a second${why}`);
  const seen = new Map(); for (const x of (o['all-lines'] ? l : now).sort((p, q) => q.bad - p.bad)) { const k = `${x.kind} ${x.text}`, y = seen.get(k); if (y) { y.times++; continue; } seen.set(k, { ...x, times: 1 }); }
  for (const x of [...seen.values()].slice(0, Number(o.lines ?? 12))) console.log(`    ${x.kind} "${x.text}"${x.times > 1 ? ` (${x.times} times)` : ''}: ${x.bad} of ${x.t} s, her ${Math.round(x.her * 100)} %, a sign or face ${Math.round(x.other * 100)} %, before ${x.badWas} s; at ${x.at}`);
}
if (CARDS) { console.log(`${cardsAll} cards, ${threads} with a thread, ${faults} faults`); process.exit(0); }
console.log(`${all} sheets; on something for more than half a second: before ${was}, now ${bad}`); process.exit(0);
