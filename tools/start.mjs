#!/usr/bin/env node
// What opening the file costs, from the double click to the cover that can be clicked: processor time of every process, step by step.
// The clock on this machine says nothing (twelve people share two cores), processor time does.
//
//   node tools/start.mjs                    production build, 1280x720, the cover as she sees it the first time
//   node tools/start.mjs --after 20         and what goes on in the twenty seconds behind the title, by thread
//   node tools/start.mjs --who              where the main thread spends it (readable build, sampled)
//   node tools/start.mjs --blocks           the longest tasks of the page's main thread, in processor time (with --after 20: also those behind the title)
//   node tools/start.mjs --file x.html --size 1920x1080 --hash 'scene=a1s1' --runs 3 --no-build
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, launch } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), file = o.file ? path.resolve(o.file) : path.join(root, o.who ? 'dist/start-dev.html' : 'dist/index.html');
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true, dev: !!o.who, out: file });
  process.exit(spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }).status ?? 1);
}
const [w, h] = String(o.size ?? '1280x720').split('x').map(Number), url = 'file://' + file + (o.hash ? '#' + o.hash : ''), all = [];
for (let run = 0; run < Number(o.runs ?? 1); run++) {
  const browser = await launch(), root_ = await browser.newBrowserCDPSession(), ctx = await browser.newContext({ viewport: { width: w, height: h }, offline: true }), page = await ctx.newPage(), said = [];
  page.on('console', (m) => { if (m.type() === 'error') said.push(m.text()); }); page.on('pageerror', (e) => said.push('uncaught ' + e.message));
  const cpu = async () => { const t = {}; for (const p of (await root_.send('SystemInfo.getProcessInfo')).processInfo) t[p.type] = (t[p.type] ?? 0) + p.cpuTime * 1000; return t; };
  await page.addInitScript(() => {
    // the moment the cover can be clicked, and the first picture after it
    const see = () => { const b = document.querySelector('.cover .btn.first, .cover-menu .btn'); if (b || (globalThis.__k?.app?.times ?? []).some((x) => / open$/.test(x[0]))) { requestAnimationFrame(() => setTimeout(() => { globalThis.__there = performance.now(); }, 0)); return; } setTimeout(see, 30); }; setTimeout(see, 30);
  });
  if (o.who || o.trace || o.blocks) await root_.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['devtools.timeline', 'v8', 'v8.execute', 'blink.user_timing', 'gpu', 'viz', 'disabled-by-default-v8.cpu_profiler', 'disabled-by-default-v8.compile', 'disabled-by-default-devtools.timeline', 'loading', 'toplevel', 'blink'], excludedCategories: ['*'] } });
  const c0 = await cpu(), events = []; root_.on('Tracing.dataCollected', (e) => { for (const x of e.value) events.push(x); });
  await page.goto(url, { waitUntil: 'commit', timeout: 300000 }); await page.waitForFunction(() => globalThis.__there, null, { timeout: 600000, polling: 100 });
  const c1 = await cpu(), times = await page.evaluate(() => __k.app.times), frames = await page.evaluate(() => __k.app.frames), there = await page.evaluate(() => Math.round(globalThis.__there));
  const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  // the same by thread, from outside: the software card's own threads tell no tool what they do
  const byThread = async () => { const threads = {}; for (const p of (await root_.send('SystemInfo.getProcessInfo')).processInfo) if (p.type !== 'browser') for (const t of fs.readdirSync(`/proc/${p.id}/task`)) { try { const q = fs.readFileSync(`/proc/${p.id}/task/${t}/stat`, 'utf8'), name = /\((.*)\)/.exec(q)[1].replace(/[\d/#-]+$/, ''), f = q.slice(q.lastIndexOf(')') + 2).split(' '), ms = (Number(f[11]) + Number(f[12])) * 10, k = `${p.type} ${name}`; threads[k] = (threads[k] ?? 0) + ms; } catch { /* it has ended */ } } return threads; }, threads = await byThread();
  const d = Object.fromEntries(Object.keys(c1).map((k) => [k, Math.round(c1[k] - (c0[k] ?? 0))])); all.push(d);
  console.log(`${path.basename(file)} ${w}x${h}: processor ms until the cover can be clicked: ${Object.entries(d).map(([k, v]) => `${k} ${v}`).join(' · ')}   (clock ${there} ms, ${frames} frames, load ${os.loadavg()[0].toFixed(0)}; heap ${(m.JSHeapUsedSize / 1e6).toFixed(0)} MB)`);
  console.log('  by thread: ' + Object.entries(threads).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v}`).join(' · '));
  // --after 20: and what goes on behind the title in the next twenty seconds (the rest of the place, the sound workshop, jokes, rehearsals)
  if (o.after) { await page.waitForTimeout(Number(o.after) * 1000); const later = await byThread(); console.log(`  the ${o.after} s after that: ` + Object.entries(later).map(([k, v]) => [k, v - (threads[k] ?? 0)]).filter(([, v]) => v > 20).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v}`).join(' · ') + `   ${await page.evaluate(() => __k.app.times.map(([k, t]) => `${k} ${t}`).join(' · '))}   ${JSON.stringify(await page.evaluate(() => __k.state().fx))}`); }
  console.log('  ' + times.map(([k, t]) => `${k} ${t}`).join(' · ')); if (said.length) console.log('  ' + said.slice(0, 5).join('\n  '));
  if (o.who || o.trace || o.blocks) {
    const done = new Promise((r) => { root_.once('Tracing.tracingComplete', r); }); await root_.send('Tracing.end'); await done;
    if (typeof o.trace === 'string') fs.writeFileSync(o.trace, JSON.stringify({ traceEvents: events }));
    if (o.blocks) blocks(events, there); else read(events);
  }
  await browser.close();
}
if (all.length > 1) { const best = {}; for (const k of Object.keys(all[0])) best[k] = Math.min(...all.map((a) => a[k])); console.log('least: ' + Object.entries(best).map(([k, v]) => `${k} ${v}`).join(' · ')); }

/** The longest tasks of the page's main thread, in processor time: on a computer of its own every one of them is a moment in which nothing moves. */
function blocks(events, there) {
  const thread = events.find((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain' && events.some((x) => x.pid === e.pid && x.tid === e.tid && x.name === 'EvaluateScript')); if (!thread) { console.log('  no main thread in the trace'); return; }
  const mine = events.filter((e) => e.ph === 'X' && e.pid === thread.pid && e.tid === thread.tid && e.tdur !== undefined).sort((a, b) => a.ts - b.ts || b.dur - a.dur), start = mine.find((e) => e.name === 'EvaluateScript' || e.name === 'ParseHTML')?.ts ?? mine[0].ts;
  const tasks = []; let end = -1; for (const e of mine) { if (e.ts >= end) { tasks.push({ e, kids: new Map(), stack: [e] }); end = e.ts + e.dur; } else { const t = tasks[tasks.length - 1]; while (t.stack.length && t.stack[t.stack.length - 1].ts + t.stack[t.stack.length - 1].dur <= e.ts) t.stack.pop(); const up = t.stack[t.stack.length - 1]; if (up) t.kids.set(up.name, (t.kids.get(up.name) ?? 0) - e.tdur); t.kids.set(e.name, (t.kids.get(e.name) ?? 0) + e.tdur); t.stack.push(e); } }
  const long = tasks.filter((t) => t.e.tdur > 20000).sort((a, b) => b.e.tdur - a.e.tdur), cpu = (a) => a.reduce((n, t) => n + t.e.tdur, 0) / 1000;
  console.log(`  main thread: ${cpu(tasks).toFixed(0)} ms of processor time in ${tasks.length} tasks; ${tasks.filter((t) => t.e.tdur > 50000).length} over 50 ms`);
  for (const t of long.slice(0, 14)) console.log(`  ${(t.e.tdur / 1000).toFixed(0).padStart(5)} ms  at ${((t.e.ts - start) / 1000).toFixed(0).padStart(6)} (clock; cover at ${there})  ` + [...t.kids].sort((a, b) => b[1] - a[1]).slice(0, 4).filter(([, v]) => v > 1000).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}`).join(' · '));
}
/** Main thread: what kind of work, then which functions. */
function read(events) {
  const names = new Map(), pids = new Map(); for (const e of events) { if (e.name === 'thread_name') names.set(`${e.pid}/${e.tid}`, e.args.name); if (e.name === 'process_name') pids.set(e.pid, e.args.name); }
  // time of its own per kind of event, per thread, in processor time
  const by = new Map(), stack = new Map();
  for (const e of events.filter((x) => x.ph === 'X' && x.tdur !== undefined).sort((a, b) => a.ts - b.ts || b.dur - a.dur)) {
    const t = `${e.pid}/${e.tid}`, s = stack.get(t) ?? []; stack.set(t, s); while (s.length && s[s.length - 1].end <= e.ts) s.pop(); const me = { end: e.ts + e.dur, key: `${pids.get(e.pid) ?? e.pid} ${names.get(t) ?? e.tid} | ${e.name}` }; if (s.length) by.set(s[s.length - 1].key, by.get(s[s.length - 1].key) - e.tdur); by.set(me.key, (by.get(me.key) ?? 0) + e.tdur); s.push(me);
  }
  console.log('\nprocessor ms by thread and kind of work'); for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 45)) if (v > 3000) console.log(`${(v / 1000).toFixed(0).padStart(7)}  ${k}`);
  // the sampled profile of the page
  const nodes = new Map(), self = new Map(); let total = 0; const last = new Map();
  for (const e of events.filter((x) => x.name === 'ProfileChunk').sort((a, b) => a.ts - b.ts)) {
    const p = e.args.data?.cpuProfile, key = e.id ?? e.pid; for (const n of p?.nodes ?? []) nodes.set(`${key}/${n.id}`, { f: n.callFrame, up: n.parent === undefined ? null : `${key}/${n.parent}` });
    const s = p?.samples ?? [], dt = e.args.data?.timeDeltas ?? []; for (let i = 0; i < s.length; i++) { const k = `${key}/${s[i]}`; self.set(k, (self.get(k) ?? 0) + dt[i]); total += dt[i]; } void last;
  }
  const lines = o.who ? fs.readFileSync(file, 'utf8').split('\n') : [], home = (l) => { for (let i = l; i >= 0; i--) { const q = /^\s*\/\/ (src\/\S+|\S*node_modules\/\S+)/.exec(lines[i] ?? ''); if (q) return q[1].replace(/.*node_modules/, ''); } return ''; };
  const flat = new Map(), tot = new Map(), idle = /^\((idle|program|garbage collector|root)\)$/; let busy = 0;
  for (const [k, us] of self) { const n = nodes.get(k); if (!n) continue; if (!/^\((idle|program)\)$/.test(n.f.functionName)) busy += us; const name = (x) => `${x.f.functionName || '(nameless)'}  ${x.f.lineNumber >= 0 && !idle.test(x.f.functionName) ? home(x.f.lineNumber) + ':' + (x.f.lineNumber + 1) : ''}`; flat.set(name(n), (flat.get(name(n)) ?? 0) + us); const seen = new Set(); for (let x = n; x; x = x.up ? nodes.get(x.up) : null) { const q = name(x); if (seen.has(q)) continue; seen.add(q); tot.set(q, (tot.get(q) ?? 0) + us); } }
  console.log(`\nJavaScript, share of ${(busy / 1000).toFixed(0)} ms (clock) in which the page was busy: by itself`); for (const [k, v] of [...flat].sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`${((v / busy) * 100).toFixed(1).padStart(6)} %  ${k}`);
  console.log('\nwith everything it calls'); for (const [k, v] of [...tot].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log(`${((v / busy) * 100).toFixed(1).padStart(6)} %  ${k}`);
}
