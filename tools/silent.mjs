#!/usr/bin/env node
// Where does the game say nothing? No browser.
//   node tools/silent.mjs a2d [a3d …] [--all] [--say] [--steps] [--json f]
// Plays the play file of a place. After every step: what lies in the picture, looks as if one could click it, and is asleep (an interactable whose `when` says no)?
// What does a click there get: a line or a gesture of its own, or only the usual (she goes and looks, the fox looks, a soft sound: src/game/asleep.ts)?
// The list: the worst first = in how many steps, how large in the picture, and did somebody who played click there while the same puzzle was open (the traces of
// tools/play.mjs in /home/claude/playtests). Below it the props that can move and are nobody's: a click there is a knock, and she walks towards it.
// Then every word she could hold is held out to the first thing that is asleep: does that get an answer, too? (--words)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);
if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { stepsOf, Stuck, errors } = await import('./player.mjs'), { climbTable } = await import('./climb.mjs');
const o = args(), t = climbTable(), places = o.all ? t.with(t.detours.map((d) => d.id)) : o._, open = await player(), out = {};

/** What strangers have clicked, by place: { scene: [{ x, y, puzzle, who }] }. The blindfold and the seconds do not matter here, only where. */
const clicks = {}; const HOME = '/home/claude/playtests';
if (fs.existsSync(HOME)) for (const who of fs.readdirSync(HOME)) { const f = path.join(HOME, who, '.trace.jsonl'); if (!fs.existsSync(f) || /^(keeper|chk|cp|cb|j\d|t1|tool)/.test(who)) continue; let last = null; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; let r; try { r = JSON.parse(l); } catch { continue; } if (r.cmd === 'click' && last?.scene) (clicks[last.scene] ??= []).push({ x: r.a[0], y: r.a[1], puzzle: last.puzzle, who }); last = r; } }

/** Five plates of one word, eleven stems: one row. */
const together = (l) => { const g = {}; for (const z of l) { const k = z.id.replace(/(\/|:)?\d+$/, '*').replace(/\*$/, (m, at, all) => (all === z.id ? '' : m)), q = g[k]; if (!q) { g[k] = { ...z, id: k, hit: new Set(z.hit), say: new Set(z.say), steps: [...z.steps] }; continue; } q.usual = Math.max(q.usual, z.usual); q.own = Math.max(q.own, z.own); q.px = Math.max(q.px, z.px); q.first = Math.min(q.first, z.first); for (const h of z.hit) q.hit.add(h); for (const h of z.say) q.say.add(h); if (z.ghost) q.ghost = [...new Set([...(q.ghost ?? []), ...z.ghost])]; q.steps = [...new Set([...q.steps, ...z.steps])].sort((a, b) => a - b); } return Object.values(g); };

for (const id of places) {
  let steps; try { steps = stepsOf(id); } catch { console.log(`${id}: no play file`); continue; } if (!steps.length) continue;
  const b = await open(id, {}); b.from = id; const by = {}, props = {}, nobody = []; let n = 0, bad = '';
  const look = async (step, wide) => {
    const s = await b.st(); if (s.scene !== id) return; const puzzle = s.game?.puzzle ?? null, touched = (clicks[id] ?? []).filter((k) => k.puzzle === puzzle), fresh = touched.filter((k) => !k.seen); const { items, props: ps, locked, hits } = await b.silence(wide, fresh.map((k) => [k.x, k.y])); if (locked) return;
    fresh.forEach((k, i) => { k.seen = true; const h = hits[i]; if (h.how !== 'knock' || h.floor || /ground|water|sky|cloud/.test(h.kind)) return; const q = (nobody.find((z) => z.kind === h.kind && Math.hypot(z.at[0] - h.at[0], z.at[1] - h.at[1], z.at[2] - h.at[2]) < 1.4) ?? (nobody.push({ kind: h.kind, at: h.at, n: 0, who: new Set(), step, x: h.x, y: h.y }), nobody.at(-1))); q.n++; q.who.add(k.who); });
    for (const i of items) { if (!i.how) continue; const z = (by[i.id] ??= { id: i.id, usual: 0, own: 0, px: 0, first: step, steps: [], hit: new Set(), say: new Set(), kind: i.kind, at: null }); if (i.how === 'usual' && (!z.at || i.px > z.px)) z.at = [step, i.x, i.y]; if (i.how === 'usual') { z.usual++; z.steps.push(step); } else { z.own++; if (i.say) z.say.add(i.say); if (!i.solid) (z.ghost ??= []).push(step); } z.px = Math.max(z.px, i.px); for (const k of touched) if (i.how === 'usual' && Math.hypot(k.x - i.x, k.y - i.y) < Math.max(24, i.px)) z.hit.add(`${k.who}:${k.x},${k.y}`); }
    for (const [k, p] of Object.entries(ps)) { const z = (props[k] ??= { n: 0, seen: 0, ...p, first: step }); z.n = Math.max(z.n, p.n); z.seen++; }
  };
  try {
    await b.settle(); await look(0, true);
    for (const [k, l] of steps.entries()) { const line = l.replace(/\s*&$/, ''); n = k + 1; b.onward = /^walk/.test(line) && /^walk/.test(steps[k + 1] ?? ''); await b.do(line); if (errors(b).length) throw new Stuck(errors(b)[0]); if ((await b.st()).scene !== id) break; await look(n, n % 6 === 0); }
  } catch (e) { bad = `${n} "${steps[n - 1]}": ${e.message.split('\n')[0]}`; }
  const score = (z) => z.usual * Math.sqrt(Math.max(8, z.px)) * (1 + 1.5 * z.hit.size), rows = together(Object.values(by)).sort((a, c) => score(c) - score(a)), silent = rows.filter((z) => z.usual);
  out[id] = { steps: n, bad, nobody: nobody.map((z) => ({ ...z, who: [...z.who] })), rows: rows.map((z) => ({ ...z, hit: [...z.hit], say: [...z.say], score: Math.round(score(z)) })), props };
  console.log(`\n${id}: ${n} steps, ${silent.length} things asleep with only the usual answer, ${rows.filter((z) => z.own && !z.usual).length} with one of their own${bad ? `\n  STUCK at ${bad}` : ''}`);
  for (const z of silent.slice(0, o.say ? 99 : 14)) console.log(`  ${String(Math.round(score(z))).padStart(5)}  ${z.id.padEnd(20)} ${String(z.usual).padStart(3)} steps${z.own ? ` (+${z.own} own)` : ''}, from ${z.first}, ${z.px} px, ${z.kind ?? '-'}, step ${z.at?.[0]} at ${z.at?.[1]},${z.at?.[2]}${z.hit.size ? `   CLICKED by ${[...new Set([...z.hit].map((x) => x.split(':')[0]))].join(' ')} (${z.hit.size})` : ''}${o.steps ? `   [${z.steps.join(' ')}]` : ''}`);
  if (o.say) for (const z of rows.filter((x) => x.own)) console.log(`     ok  ${z.id.padEnd(20)} ${[...z.say].join(' ') || 'a gesture'}${z.ghost ? `   IS IT THERE? nothing to be seen at steps ${z.ghost.slice(0, 12).join(' ')}` : ''}`);
  if (!o.say && silent.length > 14) { const rest = {}; for (const z of silent.slice(14)) { const k = z.id.split(/[:/]/)[0]; (rest[k] ??= []).push(z); } console.log(`  … and ${Object.entries(rest).map(([k, l]) => `${k} (${l.length})`).join(', ')}`); }
  const want = nobody.sort((a, c) => c.n - a.n).slice(0, o.say ? 12 : 5); if (want.length) console.log(`  strangers clicked what is nobody's: ${want.map((z) => `${z.kind} at ${z.at.join(',')} ${z.n} times by ${[...z.who].join(' ')} (step ${z.step}, ${z.x},${z.y})`).join(' · ')}`);
  const big = Object.values(props).filter((p) => p.n >= 3).sort((a, c) => c.n * c.seen - a.n * a.seen).slice(0, o.say ? 20 : 6); if (big.length) console.log(`  props of nobody: ${big.map((p) => `${p.kind} ${p.n} squares at ${p.at.join(',')} (${p.x},${p.y})`).join(' · ')}`);
  if (o.words) { // with every word in her hand
    const c = await open(id, {}); c.from = id; const s = await c.st(), first = (await c.silence(false)).items.find((i) => i.how), mute = [], all = s.game?.bag ?? [];
    if (first) for (const w of all) { const was = (await c.sounds())?.length; void was; await c.call('hold', w); await c.tap(first.x, first.y); await c.step(0.5); const z = await c.st(); if (z.game.hand === w) mute.push(w); await c.settle(); }
    console.log(`  words held out to "${first?.id ?? '-'}": ${all.length}${mute.length ? `, still in her hand and nothing said: ${mute.join('')}` : ', all of them answered'}`); await c.close();
  }
  await b.close(); if (o.json) fs.writeFileSync(o.json, JSON.stringify(out, null, 1));
}
