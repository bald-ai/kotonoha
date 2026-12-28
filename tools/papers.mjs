#!/usr/bin/env node
// How much paper comes to her unasked? ("I keep being spammed with tips and yet I feel totally confused.") Plays places without a browser, as slowly as a person who thinks, and counts what
// the game shows by itself: lines of the narrator, tips, hints of the fox that nobody has asked for, photographs that lie about, slips with a word. The ribbon "what to do" is counted apart.
//
//   node tools/papers.mjs prologue a1s1 a1s2 a1s3          8 s of thinking before every step (--think 8): about a quarter of an hour
//   node tools/papers.mjs a2s1 --root /other/tree          the same with the sources of another tree (before and after)      --list  also prints every line with its time
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { args } = await import('./chrome.mjs'), o = args(), root = typeof o.root === 'string' ? path.resolve(o.root) : path.resolve(here, '..'), from = (f) => import(pathToFileURL(path.join(root, 'tools', f)).href), { player } = await from('dry.mjs'), { stepsOf } = await from('player.mjs');
const think = Number(o.think ?? 8), make = await player({}), rows = [], told = new Set();
for (const id of o._) {
  const b = await make(id), steps = stepsOf(id); let why = '', n = 0;
  try { await b.settle(); for (const s of steps) { n++; if (id !== 'prologue' && /^(take|hang|put|walk|look|use|spell|pick|give|drag|turn|write|slot|tile|choose)/.test(s)) await b.step(think); await b.do(s); if ((await b.st()).scene !== id) break; } } catch (e) { why = ` stopped at step ${n}: ${String(e.message).slice(0, 90)}`; }
  const log = await b.said(), save = (await b.saved()).map(([, v]) => v).find((v) => /"list":\[/.test(v) && /prints/.test(v)) ?? '', time = Number(/^ *([\d.]+)/.exec(log.at(-1) ?? '')?.[1] ?? 0), of = (r) => log.filter((l) => r.test(l.slice(8))).length; let photos = 0; try { const find = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x.prints?.list)) photos = x.prints.list.length; for (const v of Object.values(x)) find(v); }; find(JSON.parse(save)); } catch { /* none */ }
  await b.close(); if (o.list) for (const l of log) console.log(l);
  rows.push({ place: id, minutes: +(time / 60).toFixed(1), narrator: log.filter((l) => /^narrator/.test(l.slice(8)) && !told.has(l.slice(8)) && told.add(l.slice(8))).length, /* (each line once: the first line of the next place belongs to that one) */ tips: of(/^nudge/), 'fox unasked': of(/^fox \d/), photographs: photos, words: of(/^label/), 'ribbon: what': of(/^goal/), 'ribbon: how': of(/^how/), note: why });
}
const sum = { place: 'all', minutes: 0, narrator: 0, tips: 0, 'fox unasked': 0, photographs: 0, words: 0, 'ribbon: what': 0, 'ribbon: how': 0, note: '' }; for (const r of rows) for (const k in sum) if (typeof sum[k] === 'number') sum[k] += r[k]; sum.minutes = +sum.minutes.toFixed(1); console.table([...rows, sum]); process.exit(0);
