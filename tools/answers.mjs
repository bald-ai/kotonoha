#!/usr/bin/env node
// Does everything answer? Clicks each thing of a place once (and a second time with --twice) and prints what was said, shown or stamped after it. No browser.
//   node tools/answers.mjs a3s4 --flags cabinDone,a3s4.tree,a3s4.bells      from this state of the save      --until 40   plays the first 40 steps of the play file first
//   … --first "use gift:chika"   before EVERY click (something in her hand; more than one step with ;)      --only to:,hi:   only things whose id begins like that, out of the picture, too: she walks there (single letters, sign:…, only if asked for)      --not lamp:,slip:
//   … --name アン                 Exit code 1 if anything goes wrong on the way. A line that ends in "…" said nothing (a sound or a gesture may still have been there: look).
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (!process.env.KOTONOHA_DRY) { // the queue of the players without a browser
  const r = spawnSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } });
  process.exit(r.status ?? 1);
}
const { player } = await import('./dry.mjs'), { errors, stepsOf, Stuck } = await import('./player.mjs'), argv = process.argv.slice(2), o = {}, id = argv.find((a, i) => !a.startsWith('--') && !String(argv[i - 1]).startsWith('--'));
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true;
const list = (x) => (typeof x === 'string' ? x.split(',') : []), only = list(o.only), not = ['fox', ...(only.length ? [] : ['sign:']), ...list(o.not)], like = (k, l) => l.some((x) => k.startsWith(x));
const make = await player({ address: [o.flags ? `flags=${encodeURIComponent(o.flags)}` : '', typeof o.name === 'string' ? `name=${encodeURIComponent(o.name)}&kana=${encodeURIComponent(o.name)}` : ''].filter(Boolean).join('&') }), b = await make(id, { fresh: true });
let mute = 0, n = 0, bad = 0; const done = new Set();
try {
  for (const s of o.until ? stepsOf(id).slice(0, Number(o.until)) : []) await b.do(s); await b.settle();
  for (let guard = 0; guard < 200; guard++) {
    if (typeof o.first === 'string') try { for (const s of o.first.split(';')) await b.do(s.trim()); await b.settle(); } catch (e) { if (!(e instanceof Stuck)) throw e; }
    const it = (await b.st()).items.find((i) => i.active && (i.onScreen || only.length) && !done.has(i.id) && (!only.length || like(i.id, only)) && !like(i.id, not)); if (!it) break; done.add(it.id);
    for (let t = 0; t < (o.twice ? 2 : 1); t++) {
      const was = (await b.said()).length; try { await b.click(it.id); await b.step(2.5); await b.settle(40); } catch (e) { if (!(e instanceof Stuck)) throw e; console.log(`${it.id.padEnd(22)} STUCK ${e.message.slice(0, 160)}`); bad++; break; }
      const now = (await b.said()).slice(was).map((l) => l.replace(/^\s*[\d.]+\s+/, '').replace(/\s+/g, ' ')); n++; if (!now.length) mute++; console.log(`${(t ? '' : it.id).padEnd(22)} ${now.join(' | ').slice(0, 220) || '…'}`); if (errors(b).length) throw new Stuck(errors(b)[0]);
    }
  }
} catch (e) { bad++; console.log(e instanceof Stuck ? `ERROR ${e.message}` : e); }
console.log(`${id}: ${n} clicks, ${mute} without a word, ${bad} faults`); await b.close(); process.exit(bad ? 1 : 0);
