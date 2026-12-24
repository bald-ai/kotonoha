#!/usr/bin/env node
// The solver bot climbs from the cover to the closing card, from an empty profile, with real clicks. In the middle of every place the page is closed and
// opened again. Several climbs in a row, then somebody who has no idea clicks around for ten minutes. docs/GATE.md A3 and B15.
//
//   node tools/fullrun.mjs --dry                              the places of PARTIAL 1 from this tree, without a browser, in about a minute
//   node tools/fullrun.mjs                                    the same in a browser, one climb
//   node tools/fullrun.mjs --file x.html --release partial-1 --runs 3 --soak 10       a finished file, everything the goal keeper wants
//   --detours [a1d,a3d]   the long ways round, too (all that are in this tree). Without it she goes on at every fork: the road
//   --scenes a,b    other places    --shots dir   a picture after every step    --verbose    --touch    --size 1366x768    --ledger   both ledgers at the end
//   --go-on         when a place is stuck, go on with the next one from its own door: one run finds what is wrong everywhere
//   --every         close and open the page after EVERY step, not once in the middle       --no-reload   never
//   --mail          writes what broke to the owner of the place (/home/claude/mail/<scene>.md), at most once for the same thing
//   --json file     the result
//
// The steps are in test/play/<scene>.txt (words: tools/player.mjs). One place alone: node tools/dry.mjs a1s2 --reload, or tools/bot.mjs with pictures.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { args, heard } from './chrome.mjs';
import { build, root } from './build.mjs';
import { climbTable } from './climb.mjs';
import { errors, isFork, ledger, play, playable, playFile, reload, stepsOf, Stuck } from './player.mjs';

const o = args(), me = fileURLToPath(import.meta.url), MAIL = '/home/claude/mail', KNOWN = '/tmp/kotonoha.fullrun.known.json';
const def = JSON.parse(fs.readFileSync(path.join(root, 'tools/releases.json'), 'utf8'))[String(o.release ?? 'partial-1')];
const TABLE = climbTable(), ways = o.detours === true || o.detours === 'all' ? TABLE.detours.map((d) => d.id) : o.detours ? String(o.detours).split(',') : [];
const wanted = o.scenes ? String(o.scenes).split(',') : def.scenes === 'all' ? TABLE.with(ways) : def.scenes, runs = Number(o.runs ?? 1);
// With --go-on places that are not in this tree yet are left out (and the verdict is NOT YET).
const missing = o.file ? [] : wanted.filter((id) => !fs.existsSync(path.join(root, 'src/scenes', `${id}.ts`))), scenes = o['go-on'] ? wanted.filter((id) => !missing.includes(id)) : wanted;
const file = o.file ? path.resolve(String(o.file)) : path.join(root, 'dist/fullrun.html');
if (!o.dry && !process.env.KOTONOHA_SLOT) {
  if (!o.file && !o['no-build']) await build({ quiet: true, out: file, scenes, release: { name: String(o.release ?? 'partial-1'), title: def.title, line: def.line, small: '' } });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2), ...(o.file ? [] : ['--file', file])], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const session = o.dry ? await (await import('./dry.mjs')).player({ size: String(o.size ?? '1280x720').split('x').map(Number), touch: !!o.touch, scenes }) : (await import('./bot.mjs')).session;
let build0 = o.dry ? 'this tree, dry' : path.basename(file); // in a browser: as the postcard calls it, as soon as a page is open
const time = () => new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Prague' }).slice(0, 5);
const say = (t) => console.log(`${time()}  ${t}`);
const result = { file: o.dry ? 'dry' : file, scenes, missing, runs: [], soak: null, ok: !missing.length };
if (missing.length) say(`not in this tree yet: ${missing.join(', ')}`);

/** Tell the owner, but only once for the same thing. */
function mail(scene, text) {
  result.ok = false; if (!o.mail) return;
  let known = {}; try { known = JSON.parse(fs.readFileSync(KNOWN, 'utf8')); } catch { /* first time */ }
  const key = `${scene}:${text.replace(/\d+/g, '#').slice(0, 160)}`; if (known[key] && Date.now() - known[key] < 3 * 3600e3) return;
  known[key] = Date.now(); fs.writeFileSync(KNOWN, JSON.stringify(known));
  const box = path.join(MAIL, `${scene}.md`); if (fs.existsSync(box)) fs.appendFileSync(box, `${time()} release (full run, ${build0}): ${text}\n`);
}
const tries = async (what, f) => { try { return await f(); } catch (e) { throw new Stuck(`${what}: ${(e instanceof Stuck ? e.message : e.stack.split('\n').slice(0, 2).join(' ')).split('\n')[0]}`); } };
/** One place from its first to its last step. The page is closed and opened again once, from the middle on. */
async function place(b, id, run) {
  b.from = id; // `until done` and `rub words` mean flags of THIS place; without it two climbs of 24 December stopped at doors that were open
  // A fork on the way: she takes the way that leads to the place that is wanted now, and there, too, the page is closed and opened once.
  for (let t = 0; (await b.st()).scene !== id && t < 40; t++) { const s = (await b.st()).scene; if (isFork(s)) { await tries(`the fork ${s}`, () => play(b, s, { detours: s === `${id}-fork`, reload: !o['no-reload'] })); say(`run ${run}  ${s}  ${s === `${id}-fork` ? 'the long way round' : 'the road'}. fine`); } else await b.step(0.5); }
  for (let t = 0; (await b.st()).scene !== id; t++) { if (t > 40) throw new Stuck(`expected to be in ${id}, but the game is in ${(await b.st()).scene}`); await b.step(0.5); }
  if (!playable(id)) throw new Stuck(`there is no test/play/${id}.txt yet`);
  if (!fs.existsSync(playFile(id))) { // a place that plays itself (the last chapter)
    const n = await tries('the last chapter', () => play(b, id, { say: o.verbose ? say : undefined })), s = await b.st(); say(`run ${run}  ${id}  ${n} moments, ${b.clicks} clicks. fine`); return { id, steps: n, clicks: b.clicks, reloaded: 0, seconds: Math.round(s.time) };
  }
  const steps = stepsOf(id), half = Math.floor((steps.length * run) / (runs + 1)) || 1, from = (await b.st()).time, c0 = b.clicks; let again = 0, loud = 0;
  for (const [n, line] of steps.entries()) {
    const here = `step ${n + 1} of ${steps.length} "${line}"`;
    try { await tries(here, () => b.do(line)); } catch (e) { await b.shot(`${id}-STUCK`); throw e; }
    if (errors(b).length) throw new Stuck(`${here}: the console says ${errors(b)[0].slice(0, 300)}`);
    await b.shot(`${id}-${n + 1}-${line}`);
    if (b.page && !o.quiet) loud = Math.max(loud, await heard(b.page).then((h) => h.rms, () => 0)); // (one moment alone says nothing: a new place may just have opened, and time runs faster here than the music)
    if (o.verbose) say(`   ${id} ${n + 1}/${steps.length} ${line}`);
    // From the middle on, at the first moment when a person could close the page: not while walking away to the next place.
    const now = o['no-reload'] || /&$/.test(line) ? false : o.every ? !/^(wait|expect|until|look|leave)/.test(line) : !again && n + 1 >= half;
    if (now && (await b.st()).scene === id) { again++; await tries(`closing and opening the page after ${here}`, () => reload(b)); }
  }
  const s = await b.st(), h = b.page && !o.quiet ? await heard(b.page).catch(() => null) : null; say(`run ${run}  ${id}  ${steps.length} steps, ${b.clicks - c0} clicks, ${again ? `closed and opened ${again === 1 ? 'once' : `${again} times`}` : 'never closed'}${h ? `, sound ${h.on ? `rms ${h.rms} at the end, loudest ${Math.max(loud, h.rms)}` : 'OFF'}` : ''}. fine`);
  return { id, steps: steps.length, clicks: b.clicks - c0, reloaded: again, seconds: Math.round(s.time - from) };
}
/** The end of what is built: the closing card, and from there back to the cover. The whole game ends at the window; closed and opened again, it must still be there. */
async function end(b) {
  if (def.scenes === 'all' && !o.scenes) { await b.step(6); await b.shot('the-window'); if (errors(b).length) throw new Stuck(`the console says ${errors(b)[0].slice(0, 300)}`); await tries('opening the page again after the ending', () => reload(b)); await b.step(4); await b.shot('the-window-again'); if (errors(b).length) throw new Stuck(`after opening it again the console says ${errors(b)[0].slice(0, 300)}`); return; }
  for (let t = 0; t < 30 && (await b.st()).locked.includes('scene'); t++) await b.step(0.5);
  await b.shot('closing-card'); await tries('the closing card did not come after the last step (g.next() at the way out?)', () => b.dom('option:cover', 30));
  for (let t = 0; !(await b.st()).locked.includes('title'); t++) { if (t > 60) throw new Stuck('the cover did not come back after the closing card'); await b.step(0.5); }
  if (errors(b).length) throw new Stuck(`the console says ${errors(b)[0].slice(0, 300)}`);
}

for (let run = 1; run <= runs; run++) {
  const t0 = Date.now(), r = { run, places: [], ok: true, stuck: [] }; result.runs.push(r);
  let b = await session(null, {}), clicks = 0; if (b.page) build0 = await b.page.evaluate(() => window.__k.postcard().split(' |')[0]);
  for (const [i, id] of [...scenes, 'the end'].entries()) {
    try { if (id === 'the end') await end(b); else r.places.push(await place(b, id, run)); } catch (e) {
      const why = e instanceof Stuck ? e.message : e.stack.split('\n').slice(0, 2).join(' '), who = id === 'the end' ? scenes[scenes.length - 1] : id;
      r.ok = false; r.stuck.push({ id, why }); say(`run ${run}  STUCK  ${id}: ${why}`); mail(who, `${why}. Try it: node tools/dry.mjs ${who} --reload`);
      if (!o['go-on'] || i + 1 >= scenes.length) break;
      // --go-on: the next place from its own door, so that one run finds what is wrong everywhere.
      clicks += b.clicks; await b.close(); b = await session(scenes[i + 1], {});
    }
  }
  clicks += b.clicks; r.clicks = clicks; r.seconds = Math.round((Date.now() - t0) / 1000);
  if (r.ok) say(`run ${run}  from the cover to ${def.scenes === 'all' && !o.scenes ? 'the window' : 'the closing card and back to the cover'}, ${clicks} ${o.dry ? 'clicks' : 'real clicks'}, ${r.seconds} s. FINE`);
  if (r.ok && o.ledger && run === runs) { const { load } = await import('../test/_load.mjs'); result.ledger = await ledger(b, (await load('src/game/sets.ts')).guessTries, (t) => console.log(t)); }
  await b.close(); if (!r.ok) break;
}
if (o.soak && result.ok && !o.dry) {
  const min = o.soak === true ? 10 : Number(o.soak);
  const r = spawnSync(process.execPath, [path.join(root, 'tools/soak.mjs'), '--file', file, '--minutes', String(min), '--no-build', '--seed', String(o.seed ?? 1 + Math.floor(Math.random() * 1000))], { encoding: 'utf8', env: process.env });
  result.soak = { ok: r.status === 0, text: r.stdout.trim().slice(0, 1500) }; say(`somebody without a clue, ${min} minutes: ${r.status === 0 ? 'survived' : 'FAILED'}\n${result.soak.text}`);
  if (r.status !== 0) result.ok = false;
}
if (o.json) fs.writeFileSync(path.resolve(String(o.json)), JSON.stringify(result, null, 1));
say(`${result.ok ? 'ALL FINE' : 'NOT YET'}  ${build0}`);
process.exit(result.ok ? 0 : 1);
