#!/usr/bin/env node
// Somebody has played PARTIAL 1 and opens the whole game in the same browser: her climb must go on from there. Saves made by playing that very file in
// Chrome (three moments: in the prologue, in I-2, after the closing card) are opened in this tree and played on to II-1, without a browser. docs/GATE.md B15.
//
//   node tools/oldsave.mjs [--saves test/saves-partial-1] [--to a2s1] [--detours]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args } from './chrome.mjs';
import { errors, play, stepsOf, Stuck, throughForks } from './player.mjs';

const o = args(), me = fileURLToPath(import.meta.url), dir = String(o.saves ?? path.join(path.dirname(me), '../test/saves-partial-1')), to = String(o.to ?? 'a2s1');
if (!process.env.KOTONOHA_DRY) { const r = spawnSync(path.join(path.dirname(me), 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { player } = await import('./dry.mjs'), session = await player({}); let bad = 0;
/** Where each save stops: the number of steps of the play file that were done. */
const DONE = { 'prologue-middle': 6, 'a1s2-middle': 13, 'closing-card': -1 };
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const name = f.slice(0, -5), b = await session(null, {}); let at = '', first = true;
  try {
    await b.load(Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))); const start = (await b.st()).scene; await b.settle();
    for (let n = 0; n < 12; n++) {
      const s = await b.st(); at = s.scene; if (at === to || !at) break; b.from = at; const all = stepsOf(at), done = DONE[name] ?? 0, rest = !first ? all : done >= 0 ? all.slice(done) : all.slice(all.findLastIndex((l) => /^(use|walk) /.test(l))); /* -1: only the way out is left */ first = false;
      await play(b, at, rest.length === all.length ? {} : { do: rest.join('; ') }); if (errors(b).length) throw new Stuck(errors(b)[0]);
      for (let t = 0; (await b.st()).scene === at && t < 20; t++) await b.step(0.5); if ((await b.st()).scene === at) throw new Stuck(`did not get out of ${at}`); await throughForks(b, { detours: o.detours });
    }
    const s = await b.st(); if (s.scene !== to) throw new Stuck(`ended in ${s.scene}`); console.log(`ok     ${name}: opened in ${start}, went on to ${s.scene}, ${b.clicks} clicks, bag ${s.game.bag?.length ?? 0} leaves, knows ${s.game.known}`);
  } catch (e) { bad++; console.log(`STUCK  ${name} in ${at}: ${e.message.split('\n')[0].slice(0, 300)}`); }
  await b.close().catch(() => {});
}
console.log(bad ? `NOT RIGHT: ${bad}` : 'every old climb goes on'); process.exit(bad ? 1 : 0);
