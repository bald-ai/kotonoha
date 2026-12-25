#!/usr/bin/env node
// The page is closed and opened again, AND THEN SHE GOES ON. Is the picture the one she would have seen without that?
//   node tools/twin.mjs a4s2 [a4s1 …] [--all] [--from 17] [--say]
// Every place is played twice, without a browser: once straight through (A), once with the page closed and opened before every step (B). After every step the two are
// compared: is she in the picture, how big is she, where does she stand, where does the camera stand. (dry.mjs --reload compares what is SAVED, right after opening.
// It said "ok" while in IV-2 she could never get down from the summit again: the mountain came down in the save and not in the picture. 25 December.)
// And right after opening: is she in the picture? (Two and a half seconds; src/core/found.ts sees to it.)
// A fault is only what stays: both get ten more seconds before anything is said.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { stepsOf, reload, onlyFox } = await import('./player.mjs'), { climbTable } = await import('./climb.mjs');
const o = args(), t = climbTable(), places = o.all ? t.with(t.detours.map((d) => d.id)) : o._, open = await player(); let bad = 0;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), midway = (s) => !!s.heard?.held || Object.entries(s).some(([k, v]) => k.startsWith('pool ') && v?.open);
const see = async (b) => { const s = await b.st(), e = await b.call('eye'); return { scene: s.scene, ...e }; };
/** What is different between the two pictures, in words. Nothing: the same. */
const differ = (a, b) => {
  if (a.scene !== b.scene) return [`she is in ${b.scene}, not in ${a.scene}`]; const l = [];
  if (a.in && !b.in) l.push(`she is not in the picture (${b.x},${b.y})`); if (!a.unseen && b.unseen) l.push('she is invisible');
  if (dist(a.her, b.her) > 4) l.push(`she stands ${dist(a.her, b.her).toFixed(1)} m away: ${b.her.map((x) => x.toFixed(1))} instead of ${a.her.map((x) => x.toFixed(1))}`);
  if (a.in && b.in && a.tall > 8 && (b.tall / a.tall > 2.5 || b.tall / a.tall < 0.4)) l.push(`she is ${b.tall} px tall, not ${a.tall}`);
  if (dist(a.cam, b.cam) > 9 && !a.in && !b.in /* (A leans over a stone, B stands before it and sees the whole place: that is as it should be) */) l.push(`the camera is ${dist(a.cam, b.cam).toFixed(0)} m away`); return l;
};
const queue = places.map((id) => [id, false]);
for (const [id, quick] of queue) { // quick: a step that needs speed failed because both had been given extra seconds. Once more without them
  const t0 = Date.now(); let steps; try { steps = stepsOf(id); } catch { console.log(`${id}: no play file`); continue; } if (!steps.length) continue;
  const A = await open(id, {}), B = await open(id, {}); A.from = B.from = id; let n = 0, shut = 0, faults = 0, closed = false, lastUse = '';
  try {
    for (const [i, l] of steps.entries()) {
      const line = l.replace(/\s*&$/, ''), last = i === steps.length - 1; n++;
      // Not in the middle of something: a word in her hand, a board that is open, two steps that belong together.
      if (i && !/&$/.test(steps[i - 1]) && !/^(wait|expect|until|look|leave|spell|option|write)/.test(line) && !midway(await B.st()) && n >= Number(o.from ?? 0)) { try { await reload(B); shut++; closed = true; const f = B.opening; if (f && !f.in && !f.unseen && !f.locked?.length && f.scene !== '') { bad++; faults++; console.log(`FAULT  ${id} ${n}, closed before "${line}": it opens without her (${f.x},${f.y}), she stands at ${f.her.map((x) => x.toFixed(1))}`); } } catch (e) { console.log(`  ${id} ${n} "${line}": ${e.message}`); } }
      const fresh = closed; closed = false; let stuck = null; for (const [k, b] of [['A', A], ['B', B]]) { b.onward = /^walk/.test(line) && /^walk/.test(steps[i + 1] ?? ''); try { if (k === 'B' && fresh && lastUse && /^(slot|tile)/.test(line)) await b.do(lastUse).catch(() => { /* it is open already */ }); /* the board was open: she goes there again */ await b.do(line); } catch (e) { stuck = `${k === 'A' ? 'straight through' : 'after closing'}: ${e.message.split('\n')[0]}`; if (k === 'B' || !B) break; } }
      if (/^use /.test(line)) lastUse = line;
      if (stuck?.startsWith('straight') && !quick) { queue.splice(queue.findIndex(([x]) => x === id) + 1, 0, [id, true]); console.log(`  ${id} ${n} "${line}" needs speed: once more, without extra seconds`); break; }
      if (stuck) { // is it only not yet? And if not: does the fox still lead her out of here?
        bad++; faults++; const b = stuck.startsWith('after') ? B : A; let more = ''; await b.step(20); try { await b.do(line); more = 'twenty seconds later it works'; } catch { const e = await see(b); try { const r = await onlyFox(b); more = `${e.in ? 'she is in the picture' : `SHE IS NOT IN THE PICTURE (${e.x},${e.y})`}; with the fox: ${r.left ? `DEAD END at ${r.left}` : `out of it after ${r.calls} calls`}`; } catch (x) { more = `the fox: ${x.message.split('\n')[0]}`; } }
        console.log(`FAULT  ${id} ${n} "${line}": ${stuck}. ${more}`); if (/works$/.test(more)) { if (stuck.startsWith('after')) await A.step(20); continue; } break;
      }
      let a = await see(A), b = await see(B), d = differ(a, b); if (d.length && !last && !quick) { for (let t = 0; t < 10 && d.length; t += 2) { await A.step(2); await B.step(2); a = await see(A); b = await see(B); d = differ(a, b); } }
      if (o.say) console.log(`  ${id} ${n} ${line}   ${a.in ? 'in' : 'out'}/${b.in ? 'in' : 'out'} ${dist(a.her, b.her).toFixed(1)} m, ${a.tall}/${b.tall} px`);
      if (d.length && !last) { bad++; faults++; console.log(`FAULT  ${id} ${n} "${line}", closed before it: ${d.join('; ')}`); if (faults > 5) break; }
      if ((await A.st()).scene !== id) break;
    }
  } catch (e) { bad++; console.log(`FAULT  ${id} ${n}: ${e.message.split('\n')[0]}`); }
  await A.close(); await B.close(); console.log(`${faults ? 'FAIL' : 'ok  '}  ${id}: ${n} steps, closed ${shut} times, ${faults} faults (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
process.exit(bad ? 1 : 0);
