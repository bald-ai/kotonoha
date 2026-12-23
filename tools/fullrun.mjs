#!/usr/bin/env node
// The solver bot climbs from the cover to the closing card, from an empty profile, with real clicks. In the middle of every place the page is closed and
// opened again. Three climbs in a row, then somebody who has no idea clicks around for ten minutes. docs/GATE.md A3 and B15.
//
//   node tools/fullrun.mjs                                    this tree: PARTIAL 1's places, one climb
//   node tools/fullrun.mjs --release partial-1 --runs 3 --soak 10
//   node tools/fullrun.mjs --file x.html --release partial-1 --runs 3 --soak 10       a finished file
//   --scenes a,b    other places    --shots dir   a picture after every step    --verbose    --touch    --size 1366x768
//   --no-reload     don't close the page on the way
//   --mail          writes what broke to the owner of the place (/home/claude/mail/<scene>.md), at most once for the same thing
//   --json file     the result
//
// The steps are in test/play/<scene>.txt. Repeat one of them alone: node tools/bot.mjs a1s2 --until 14 --shots /tmp/x
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { args } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), MAIL = '/home/claude/mail', KNOWN = '/tmp/kotonoha.fullrun.known.json';
const def = JSON.parse(fs.readFileSync(path.join(root, 'tools/releases.json'), 'utf8'))[String(o.release ?? 'partial-1')];
const scenes = o.scenes ? String(o.scenes).split(',') : def.scenes, runs = Number(o.runs ?? 1);
const file = o.file ? path.resolve(String(o.file)) : path.join(root, 'dist/fullrun.html');
if (!process.env.KOTONOHA_SLOT) {
  if (!o.file && !o['no-build']) await build({ quiet: true, out: file, scenes, release: { name: String(o.release ?? 'partial-1'), title: def.title, line: def.line, small: '' } });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2), ...(o.file ? [] : ['--file', file])], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const { Stuck, errors, playFile, reload, session, stepsOf } = await import('./bot.mjs');
let build0 = path.basename(file); // as the postcard calls it, as soon as a page is open
const time = () => new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Prague' }).slice(0, 5);
const say = (t) => console.log(`${time()}  ${t}`);
const result = { file, scenes, runs: [], soak: null, ok: true };

/** Tell the owner, but only once for the same thing. */
function mail(scene, text) {
  result.ok = false; if (!o.mail) return;
  let known = {}; try { known = JSON.parse(fs.readFileSync(KNOWN, 'utf8')); } catch { /* first time */ }
  const key = `${scene}:${text.replace(/\d+/g, '#').slice(0, 160)}`; if (known[key] && Date.now() - known[key] < 3 * 3600e3) return;
  known[key] = Date.now(); fs.writeFileSync(KNOWN, JSON.stringify(known));
  const box = path.join(MAIL, `${scene}.md`); if (fs.existsSync(box)) fs.appendFileSync(box, `${time()} release (full run on ${build0}): ${text}\n`);
}

for (let run = 1; run <= runs; run++) {
  const t0 = Date.now(), r = { run, places: [], ok: false }; result.runs.push(r);
  const b = await session(null, {}); let at = 'cover'; build0 = await b.page.evaluate(() => window.__k.postcard().split(' |')[0]);
  try {
    for (const id of scenes) {
      at = id;
      for (let t = 0; (await b.st()).scene !== id; t++) { if (t > 40) throw new Stuck(`expected to be in ${id}, but the game is in ${(await b.st()).scene}`); await b.step(0.5); }
      if (!fs.existsSync(playFile(id))) throw new Stuck(`there is no test/play/${id}.txt yet`);
      const steps = stepsOf(id), half = Math.floor((steps.length * run) / (runs + 1)) || 1, from = (await b.st()).time, c0 = b.clicks; let again = false;
      for (const [n, line] of steps.entries()) {
        try { await b.do(line); } catch (e) { if (o.shots) await b.shot(`${id}-STUCK`); throw new Stuck(`step ${n + 1} of ${steps.length} "${line}": ${e.message.split('\n')[0]}`); }
        if (errors(b).length) throw new Stuck(`step ${n + 1} "${line}": the console says ${errors(b)[0].slice(0, 300)}`);
        if (o.shots) await b.shot(`${id}-${n + 1}-${line}`);
        if (o.verbose) say(`   ${id} ${n + 1}/${steps.length} ${line}`);
        // The first moment from the middle on where a person could close the page: not while walking away to the next place.
        if (!o['no-reload'] && !again && n + 1 >= half && (await b.st()).scene === id) { again = true; try { await reload(b); } catch (e) { throw new Stuck(`closing and opening the page after step ${n + 1} "${line}": ${e.message.split('\n')[0]}`); } }
      }
      const s = await b.st(); r.places.push({ id, steps: steps.length, clicks: b.clicks - c0, reloaded: again, seconds: Math.round(s.time - from) }); say(`run ${run}  ${id}  ${steps.length} steps, ${b.clicks - c0} clicks, ${again ? 'closed and opened once' : 'never closed'}. fine`);
    }
    at = scenes[scenes.length - 1];
    // The end of what is built: the closing card, and from there back to the cover.
    for (let t = 0; !(await b.page.locator('.end-sheet:visible').count()); t++) { if (t > 60) throw new Stuck('the closing card did not come after the last step (g.next() at the way out?)'); await b.step(0.5); }
    if (o.shots) await b.shot('closing-card');
    await b.step(1); await b.dom('option:cover'); for (let t = 0; !(await b.page.locator('.cover:visible').count()); t++) { if (t > 60) throw new Stuck('the cover did not come back after the closing card'); await b.step(0.5); }
    if (errors(b).length) throw new Stuck(`the console says ${errors(b)[0].slice(0, 300)}`);
    r.ok = true; r.seconds = Math.round((Date.now() - t0) / 1000); say(`run ${run}  from the cover to the closing card and back to the cover, ${b.clicks} real clicks, ${r.seconds} s. FINE`);
  } catch (e) {
    r.error = `${at}: ${e instanceof Stuck ? e.message : e.stack.split('\n').slice(0, 2).join(' ')}`; say(`run ${run}  STUCK  ${r.error}`); mail(at, `${r.error.replace(`${at}: `, '')}. Try it: node tools/bot.mjs ${at} --reload --shots /tmp/x`);
  }
  await b.close(); if (!r.ok) break;
}
if (o.soak && result.ok) {
  const r = spawnSync(process.execPath, [path.join(root, 'tools/soak.mjs'), '--file', file, '--minutes', String(o.soak === true ? 10 : o.soak), '--no-build', '--seed', String(o.seed ?? 1 + Math.floor(Math.random() * 1000))], { encoding: 'utf8', env: process.env });
  result.soak = { ok: r.status === 0, text: r.stdout.trim().slice(0, 1500) }; say(`somebody without a clue, ${o.soak === true ? 10 : o.soak} minutes: ${r.status === 0 ? 'survived' : 'FAILED'}\n${result.soak.text}`);
  if (r.status !== 0) result.ok = false;
}
if (o.json) fs.writeFileSync(path.resolve(String(o.json)), JSON.stringify(result, null, 1));
say(`${result.ok ? 'ALL FINE' : 'NOT YET'}  ${path.basename(file)}  ${build0}`);
process.exit(result.ok ? 0 : 1);
