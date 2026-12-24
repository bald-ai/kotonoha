#!/usr/bin/env node
// Her name changes the puzzles of Act III (which shops stand in the street, which stalls in the market, which lamps give the letters) and the last chapter.
// Plays from the save with which she enters III-1 to the window, without a browser, once for every name. docs/GATE-GIFT.md G1.
//
//   node tools/names.mjs --saves dir [--from a3s1] [--names アン,カテジナ] [--only 3] [--detours]
//
// dir comes from: node tools/dry.mjs --all --saves dir. Exit code 1 when somebody gets stuck.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args } from './chrome.mjs';
import { errors, play, playable, Stuck, throughForks } from './player.mjs';

const o = args(), me = fileURLToPath(import.meta.url);
if (!process.env.KOTONOHA_DRY) { const r = spawnSync(path.join(path.dirname(me), 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { player } = await import('./dry.mjs');
/** Two signs, a small ィ, long marks, ッ, ヴ, a middle dot, the longest that fits, signs that no shop has. */
const NAMES = String(o.names ?? 'アン,カテジナ,エヴァ,クラーラ,ジョフィエ,マルケータ,リュドミラ,ペトゥラ,アンナ・マリア,クヴィエトスラヴァ').split(',').slice(0, o.only ? Number(o.only) : undefined);
/** Where her name decides what stands there, the fox plays: its last hint even walks her out. (The street by hand, with names: test/play/a3s2-orders.mjs --names.) */
const OWN = { a3s2: 'fox', a3s4: 'fox' };
const from = String(o.from ?? 'a3s1'), save = Object.entries(JSON.parse(fs.readFileSync(path.join(String(o.saves ?? '/tmp/saves'), `${from}.json`), 'utf8'))); let bad = 0;
const time = () => new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Prague' }).slice(0, 5);
for (const kana of NAMES) {
  const t0 = Date.now(), session = await player({ address: `name=${encodeURIComponent(kana)}&kana=${encodeURIComponent(kana)}&from=${encodeURIComponent('Petr')}&note=${encodeURIComponent('Veselé Vánoce, lásko!')}&hair=%23d2a75c&coat=%233f6f95` }), b = await session(null, {}); let at = from;
  try {
    await b.load(save);
    for (let n = 0; n < 16; n++) {
      const s = await b.st(); at = s.scene; if (!at || !playable(at)) break; await play(b, at, OWN[at] ? { do: OWN[at] } : {}); if (errors(b).length) throw new Stuck(errors(b)[0]);
      for (let t = 0; (await b.st()).scene === at && t < 20; t++) await b.step(0.5); if ((await b.st()).scene === at) break; await throughForks(b, { detours: o.detours });
    }
    const s = await b.st(); if (s.scene !== 'a4s4-home') throw new Stuck(`she still stands in ${s.scene}: nothing broke, but nobody has seen her arrive`);
    console.log(`${time()}  ok    ${kana}: from ${from} to the window, ${b.clicks} clicks, ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) { bad++; console.log(`${time()}  STUCK ${kana} in ${at}: ${e.message.split('\n')[0].slice(0, 300)}`); }
  await b.close().catch(() => {});
}
console.log(bad ? `NOT RIGHT: ${bad} of ${NAMES.length}` : `all ${NAMES.length} names get to the window`); process.exit(bad ? 1 : 0);
