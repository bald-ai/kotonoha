#!/usr/bin/env node
// IV-2 can be in 193,144 states, and she may close the game in any of them. Does it open again, is she in the picture, and can she go on?
//   node tools/states.mjs [--top | --low] [--every 7] [--par 2] [--from 200 --count 100]        (a bite: a hundred states, from the two hundredth on)
// Every state that looks different after opening (on the summit: river, moon, sun, order, warmth: 440; below: she, the small stone, the mountain, the moon: 889) is put
// into a save, the page is opened with it (tools/dry.mjs, no browser), then she takes the word out of the mountain where she can and must still be in the picture.
// Reason (25 December): one state of the summit made the start fail for ever, and the play files never stood in it. They only know the straight way.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { load } = await import('../test/_load.mjs'), o = args();
const m = await load('src/scenes/a4s2.model.ts'), top = new Map(), low = new Map();
m.prove(m.start(), (s) => { const k = s.at === 'top' ? [s.C, s.N, s.L, s.T, s.order, s.warm].join('/') : [s.at, s.A, s.B, s.M, s.N && s.L ? s.N + s.L : ''].join('/'), t = s.at === 'top' ? top : low; if (!t.has(k)) t.set(k, { ...s }); });
let list = [...(o.low ? [] : top.values()), ...(o.top ? [] : low.values())]; const n = Number(o.every ?? 1); list = list.filter((_, i) => i % n === 0); const all = list.length, from = Number(o.from ?? 0); list = list.slice(from, from + Number(o.count ?? all));
const open = await player(), t0 = Date.now(); let bad = 0, done = 0;
const base = await open('a4s2', {}); await base.settle(); await base.call('save'); const saved = await base.saved(), at = saved.findIndex(([, v]) => { try { return !!JSON.parse(v).sec; } catch { return false; } }); await base.close();
const one = async (b, s) => {
  const save = JSON.parse(saved[at][1]); save.sec.a4s2 = { s, done: false, seen: { night: 1, tagM: 1, lantern: 1, along: 1, disc: 1, fire: 1 } }; const name = m.keyOf(s), fault = (x) => { bad++; console.log(`FAULT  ${name}: ${x}`); };
  try {
    await b.load(saved.map((x, i) => (i === at ? [x[0], JSON.stringify(save)] : x))); await b.settle(); await b.step(2);
    if (b.problems().length) return fault(b.problems()[0].slice(0, 200)); let e = await b.call('eye'), q = await b.st(); if (q.scene !== 'a4s2') return fault(`she is in ${q.scene}`); if (!e.in) return fault(`she is not in the picture (${e.x},${e.y})`);
    if (s.at === 'top') { // down again: the only way out of a dead end up there
      await b.do('use stone:M'); await b.do('slot 2'); await b.step(5); e = await b.call('eye'); if (b.problems().length) return fault(`on the way down: ${b.problems()[0].slice(0, 200)}`); if (!e.in) return fault(`after the way down she is not in the picture (${e.x},${e.y})`); if (e.her[1] > 15) return fault('she is still up there');
    }
  } catch (x) { fault(x.message.split('\n')[0].slice(0, 200)); }
};
await Promise.all(Array.from({ length: Number(o.par ?? 2) }, async () => { const b = await open('a4s2', {}); for (let s; (s = list.shift()); ) { await one(b, s); done++; if (done % 50 === 0) console.log(`  ${done} opened, ${bad} faults, ${((Date.now() - t0) / 1000).toFixed(0)} s`); } await b.close(); }));
console.log(`${bad ? 'FAIL' : 'ok  '}  IV-2: ${done} states opened (${from} to ${from + done} of ${all}), ${bad} faults (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
