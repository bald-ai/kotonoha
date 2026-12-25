#!/usr/bin/env node
// She closes the game wherever she likes, not where the play file would. Then: does it open, is she in the picture, does the fox lead her out?
//   node tools/closings.mjs a4s2 [a2s3 …] [--all] [--rounds 6] [--seed 1] [--fox]
// Each round: the straight way up to some step, then half a minute of random clicks, keys and drags, then the page is closed and opened (tools/dry.mjs, no browser).
// --fox: afterwards only the fox plays, to the end of the place (slow). Without it only the last round of each place does that.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { stepsOf, reload, onlyFox, wild, errors } = await import('./player.mjs'), { climbTable } = await import('./climb.mjs');
const o = args(), t = climbTable(), places = o.all ? t.with(t.detours.map((d) => d.id)) : o._, open = await player(), rounds = Number(o.rounds ?? 6); let bad = 0, seed = Number(o.seed ?? 1);
const R = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000), short = (x) => String(x).split('\n')[0].slice(0, 220);
for (const id of places) {
  let steps; try { steps = stepsOf(id); } catch { continue; } const t0 = Date.now(), said = [];
  for (let k = 0; k < rounds; k++) {
    const b = await open(id, {}), n = Math.floor(((k + R()) / rounds) * Math.max(1, steps.length - 2)), s0 = Math.floor(R() * 1e6), where = `${id}, ${n} steps "${(steps[n - 1] ?? 'the beginning').replace(/\s*&$/, '')}", then wild (--seed ${s0})`, fault = (x) => { bad++; said.push(x); console.log(`FAULT  ${where}: ${x}`); };
    b.from = id;
    try {
      for (const [i, l] of steps.slice(0, n).entries()) { const line = l.replace(/\s*&$/, ''); b.onward = /^walk/.test(line) && /^walk/.test(steps[i + 1] ?? ''); await b.do(line); }
      const w = await wild(b, 25, s0); if (w.errors.length) { fault(`error in random play: ${short(w.errors[0])}`); await b.close(); continue; }
      if (w.scene !== id) { await b.close(); continue; } // she has gone on or back
      try { await reload(b); } catch (e) { if (/colour of the ground|flags|leaves|signs|the set/.test(e.message)) fault(short(e.message)); else throw e; }
      if (errors(b).length) { fault(`after opening: ${short(errors(b)[0])}`); await b.close(); continue; }
      let e = await b.call('eye'); for (let i = 0; i < 6 && !e.in; i++) { await b.step(2.5); e = await b.call('eye'); }
      const s = await b.st(); if (s.scene !== id) fault(`she is in ${s.scene}`); else if (!e.in) fault(`fifteen seconds after opening she is not in the picture (${e.x},${e.y}), she stands at ${e.her.map((x) => x.toFixed(1))}`);
      if (s.scene === id && (o.fox || k === rounds - 1)) { const r = await onlyFox(b); if (r.left) fault(`the fox does not lead her out: ${r.left}`); if (errors(b).length) fault(`with the fox: ${short(errors(b)[0])}`); }
    } catch (e) { fault(short(e.message)); }
    await b.close();
  }
  console.log(`${said.length ? 'FAIL' : 'ok  '}  ${id}: ${rounds} closings, ${said.length} faults (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
process.exit(bad ? 1 : 0);
