#!/usr/bin/env node
// WHAT DOES THE FOX SAY WHEN SHE HAS IT ALREADY? No browser.
//   node tools/fox.mjs [a1s5 a3s2 …] [--all-lines] [--lines] [--frame] [--size 1536x730]        (no name: every place that has a play file)
// Plays the play file of a place. After every step it asks, without a click, what the fox would say now (first, second and third time) and what stands on the ribbon, and remembers what she has in
// her bag and in her hands. As soon as she has what is needed, the talk is about the PLACE where it goes, and never about how to find it (Martin, 28 December: the ear was in the bag, and the fox sent her to
// the stone with the big ears once more).
//   SAME     she has just taken something, the puzzle is still the same one, and the fox says exactly what it said before
//   FINDS    the next step puts something she has, and the fox still talks about finding or fetching it
//   SHRUG    a click with empty hands on the thing of the open puzzle (where the fox looks, where the ribbon points, where the fox starts and where it goes) gets the usual shrug, and at the third click
//            "It is just not its turn.": that must never be the answer to the one thing whose turn it is.   ASLEEP (with --lines): it has a line of its own there, to be read
//   OUT      (with --frame) the ribbon has changed, three seconds have gone by, and the thing it speaks about is outside the picture or less than 60 px from its edge
// With --all-lines the whole conversation, in the order of play: to be read by somebody. --where: who gets that click at every step.
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isMainThread } from 'node:worker_threads';

const me = fileURLToPath(import.meta.url), here = path.dirname(me);

/** Inside the game (tools/dry.mjs, probe). */
export function install({ app, game }) {
  const v = { x: 0, y: 0 }, p = app.player.pos.clone(), put = (w) => { if (!w) return null; if (Array.isArray(w)) p.set(w[0], w[1], w[2]); else { const q = w.pos ?? w.position; if (!q) return null; p.copy(q); p.y += w.lift ?? 0; if (w.offset) { p.x += w.offset[0]; p.y += w.offset[1]; p.z += w.offset[2]; } } return p; };
  /** Who gets a click there (the order of App.press), and what does somebody who sleeps say? */
  const click = (x, y) => { const c = app.ctx, i = c.items.pick(x, y, app.cam, app.input.touch); if (i) return { who: i.id === 'fox' ? 'the fox' : i.id }; const a = game.asleep?.answer(x, y); if (a) return { who: a.id, asleep: a.kind, say: a.say ?? null }; const w = app.someone(x, y); return { who: w ? `somebody: ${w.name}` : 'the ground' }; };
  const there = (w) => { if (!put(w) || !app.cam.project(p.x, p.y, p.z, v)) return null; const x = v.x, y = v.y; if (x < 0 || y < 0 || x > app.cssW || y > app.cssH) return { x: Math.round(x), y: Math.round(y), off: true, edge: -1 }; const l = [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].map(([a, b]) => click(x + a, y + b)); return { x: Math.round(x), y: Math.round(y), edge: Math.round(Math.min(x, y, app.cssW - x, app.cssH - y)), ...l[0], bad: l.filter((q) => q.asleep && q.asleep !== 'own').length, shrug: [...new Set(l.filter((q) => q.asleep === 'usual').map((q) => q.who))] }; };
  return {
    says: () => {
      const g = game.stage, p = g?.current?.() ?? null; if (!g || g.ctx !== app.ctx) return null; const goal = game.goal?.() ?? null; if (!p) return { id: null, goal, bag: game.leaves().map((l) => l.id) };
      const l = p.look?.() ?? null, th = p.think?.() ?? null, thing = l?.thing ?? '', own = (s) => p.lines?.[s - 1] ?? g.written_for(p, s, thing);
      return { id: p.id, thing, own: [own(1), own(2)], th: th ? [th.aName, th.bName, th.line ?? null] : null, goal, hand: game.held(), bag: game.leaves().map((x) => x.id), locked: app.input.locked, looking: !!g.looking, at: app.input.locked ? null : there(l?.at), aim: app.input.locked || !g.spoken ? null : there(g.spoken) /* what the ribbon NAMES (stage.names) */, first: app.input.locked || !th?.a ? null : there(th.a), then: app.input.locked || !th?.b ? null : there(th.b) };
    },
  };
}

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === me) {
  if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
  const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { play, stepsOf } = await import('./player.mjs'), o = args(), size = String(o.size ?? '1536x730').split('x').map(Number);
  const text = Object.fromEntries([...fs.readFileSync(path.join(here, '../src/game/strings.data.ts'), 'utf8').matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*("(?:[^"\\]|\\.)*"),?$/gm)].map((m) => [JSON.parse(m[1]), JSON.parse(m[2])]));
  const places = o._.length ? o._ : ['prologue', 'a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a1d', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a2d', 'a2e', 'a3s1', 'a3s2', 'a3s3', 'a3s4', 'a3c', 'a3d', 'a4s1', 'a4s2', 'a4s3', 'a4d'], open = await player({ size, probe: me }); let faults = 0;
  /** Everything a place says about her hands, in one line. */
  const hands = (s) => { const out = []; for (const [k, v] of Object.entries(s)) if (v && typeof v === 'object' && !Array.isArray(v)) for (const q of ['held', 'hand', 'carrying', 'line', 'dot']) if (q in v && k !== 'game' && v[q] !== null && v[q] !== false && v[q] !== '' && !(k === 'a1d' && v[q] !== 'hand') && !(k === 'garden')) out.push(`${q} ${typeof v[q] === 'object' ? JSON.stringify(v[q]) : v[q]}`); const h = /(\S+)=held/.exec(s.flags?.['a4s3.at'] ?? ''); if (h) out.push(`held ${h[1]}`); if (s.game?.hand) out.push(`leaf ${s.game.hand}`); return out.join(', '); };
  const FIND = /\b(take|fetch|find|pull|roll|click the (leaf|light|lights|dog|ice|barrel|hook)|lies|is lying|holding|out of|on the (left|right) has|has something|in the snow|in its mouth|big ears)\b/i;
  for (const id of places) {
    try { if (!stepsOf(id).length) continue; } catch { console.log(`${id}: no play file`); continue; }
    const steps = stepsOf(id), b = await open(id, {}); let n = 0, last = null, had = '', bag = [], stuck = null; const bad = [], lines = [];
    const said = (r) => { const l = r.own.map((k, i) => (k ? text[k] ?? `?? ${k}` : i ? (r.th ? r.th[2] ?? `(general) the ${r.th[0]} and the ${r.th[1]}` : `(general) the ${r.thing}`) : `(general) the ${r.thing}`)); return l; };
    const look = async (line) => {
      const s = await b.st(); if (s.scene !== id) return; const r = await b.probe('says'); if (!r) return; const hand = hands(s), more = r.bag.filter((x) => !bag.includes(x)), took = more.length ? `leaf ${more.join(' ')}` : hand !== had && hand ? hand : '', l = r.id ? said(r) : [];
      if (o.frame && last && last.goal !== r.goal && r.id) { // three seconds later: is it in the picture?
        await b.step(3); const q = await b.probe('says'), z = q?.at ?? q?.aim; if (q?.goal === r.goal && z && (z.off || z.edge < 60)) bad.push(['OUT', n, line, `three seconds after the ribbon has changed: ${z.off ? 'outside the picture' : `${z.edge} px from the edge`} (${z.x},${z.y})${hand ? `, she holds ${hand}` : ''}`, r, l]);
      }
      const now = JSON.stringify([r.id, r.thing, l, r.goal]), next = steps.slice(n).find((x) => !/^(wait|until|expect|look|leave|walk|write|point|\?)/.test(x)) ?? '', [verb, leaf] = next.replace(/\s*&$/, '').split(/\s+/), puts = (/^(put|hang|give|drag|wear)$/.test(verb) && r.bag.includes(leaf)) || (verb === 'use' && !!hand);
      if (took && last && r.id && last.id === r.id && last.l.join() === l.join()) bad.push(['SAME', n, line, took, r, l]); else if (puts && r.id && !r.id.startsWith('leaf:') && l.some((x) => FIND.test(x))) bad.push(['FINDS', n, line, hand || `leaf ${leaf}`, r, l]);
      for (const [what, z] of [['the thing', r.at], ['the ribbon', r.aim], [`the fox starts at (${r.th?.[0]})`, r.first], [`the fox goes to (${r.th?.[1]})`, r.then]]) if (z && !r.looking && (z.shrug?.length || (o.lines && z.bad))) bad.push([z.shrug.length ? 'SHRUG' : 'ASLEEP', n, line, `${what} at ${z.x},${z.y}: ${z.who} ${z.asleep ?? ''} ${z.say ? `“${text[z.say] ?? z.say}”` : ''} (${z.bad} of 5 points${z.shrug.length ? `, a shrug from ${z.shrug.join(', ')}` : ''})`, r, l]);
      if (o.where && r.at) console.log(`     ${n} ${line}: ${r.id} (${r.thing}) ${r.at.off ? 'not in the picture' : `${r.at.x},${r.at.y} -> ${r.at.who}${r.at.asleep ? ` asleep ${r.at.asleep} ${r.at.say ?? ''}` : ''}`}`);
      if (!last || last.now !== now || took) lines.push(`  ${String(n).padStart(3)} ${line.padEnd(24)}${took ? `  + ${took}` : hand ? `  [${hand}]` : ''}\n        ribbon: ${r.goal ?? '-'}${r.id ? `\n        ${r.id} (${r.thing})\n          1 ${l[0]}\n          2 ${l[1]}${r.th ? `   <the fox walks: ${r.th[0]} -> ${r.th[1]}>` : ''}` : '\n        (nothing open)'}`);
      last = { now, id: r.id, l, goal: r.goal }; had = hand; bag = r.bag;
    };
    const step = b.do; b.do = async (l) => { const top = steps[n]?.replace(/\s*&$/, '') === l || steps[n] === l; if (top) n++; const r = await step(l); if (top) await look(l); return r; };
    try { await b.settle(); await look('(the place opens)'); await play(b, id, {}); } catch (e) { stuck = e.message.split('\n')[0]; }
    await b.close().catch(() => {}); faults += bad.length;
    console.log(`\n${id}: ${n} steps${stuck ? ` (stuck: ${stuck.slice(0, 160)})` : ''}, ${bad.length ? `${bad.length} TO READ` : 'the fox talks about the place as soon as she has what goes there'}`);
    for (const [kind, k, line, took, r, l] of bad) console.log(`  ${kind}  step ${k} "${line}"  ${/ASLEEP|SHRUG|OUT/.test(kind) ? '' : 'she has: '}${took}  |  ${r.id} (${r.thing})\n         1 ${l[0]}\n         2 ${l[1]}${r.th ? `   <${r.th[0]} -> ${r.th[1]}>` : ''}\n         ribbon: ${r.goal ?? '-'}`);
    if (o['all-lines']) console.log(lines.join('\n'));
  }
  console.log(`\n${faults} to read`); process.exit(0);
}
