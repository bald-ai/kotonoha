#!/usr/bin/env node
// Counts what every scene costs and fails when a budget from docs/GATE.md B8 is broken.
//
//   node tools/perf.mjs                     all scenes (except those starting with _), both colour states
//   node tools/perf.mjs a1s1 a1s2           only these
//   node tools/perf.mjs --quick             the graphics card does nothing and the page has its own beat: pictures come as on a computer that keeps up, so the
//                                           code gets as warm as it does there, and a place takes seconds instead of minutes. Everything is counted all the same
//   node tools/perf.mjs --climb --quick     all places one after the other in ONE game, as she meets them: work and longest block of every change, heap and buffers after it
//   node tools/perf.mjs a1s1 --who          where the allocated bytes come from (uses a readable build)
//   node tools/perf.mjs --md docs/PERF.md   also write the table as Markdown (if the file has the two marks, only what stands between them)
//   options: --frames 300  --warm 5000  --group 5 (so many places in one game and one browser slot)  --no-build  --file other.html
//
// Software rendering says nothing about real frame rates, so this counts work: draw calls, triangles, passes, uploads, bytes allocated
// per frame, JavaScript time at 320x180 (where drawing is cheap), style and layout work, work and blocks of a change of place, leaks.
// Times are PROCESSOR time of the page's own thread (from Chrome's trace): the other people on this machine do not change them. The sound worker runs, too.
// Measuring begins when the game has nothing left to prepare (App.quiet); on a computer of its own that is within the first seconds.
// Every scene waits for its own browser slot, so a long list doesn't block everybody else.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, open } from './chrome.mjs';
import { build, root } from './build.mjs';
import { climbTable } from './climb.mjs';

const o = args();
const LIMIT = { calls: 80, tris: 300000, passes: 3, js50: 1, js95: 2, alloc: 4096, uploads: 0, links: 0, sync: 0, layouts: 0.1, build: 400, block: 50, size: 8 * 1048576 };
const file = o.file ? path.resolve(o.file) : path.join(root, o.who ? 'dist/perf-dev.html' : 'dist/index.html');
const N = Number(o.frames ?? 300), WARM = Number(o.warm ?? 5000), me = fileURLToPath(import.meta.url);
const sorted = (a) => [...a].sort((x, y) => x - y), pct = (a, f) => (a.length ? sorted(a)[Math.min(a.length - 1, Math.floor(a.length * f))] : 0), med = (a) => pct(a, 0.5);
/** The places in the order of the climb. */
/** The detours that are in the tree stand between them, each behind its fork. */
const CLIMB = ((road, t) => road.flatMap((p) => [p, ...t.detours.filter((d) => d.after === p).flatMap((d) => [`${d.id}-fork`, d.id])]))(['prologue', 'a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a3s1', 'a3s2', 'a3s3', 'a3s4', 'a4s1', 'a4s2', 'a4s3', 'a4s4', 'a4s4-bend', 'a4s4-letter', 'a4s4-home'], climbTable());

if (process.env.KOTONOHA_SLOT) await (o.climb ? climb() : part()); else await main();

/** Outside: one slot per scene, then the table. */
async function main() {
  if (!o['no-build'] && !o.file) await build({ quiet: true, dev: !!o.who, out: file });
  const slot = (ids, more = []) => spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...ids, ...process.argv.slice(2).filter((a) => !o._.includes(a)), ...more], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  if (o.climb) process.exit(slot(o._).status ?? 1);
  let ids = o._;
  if (!ids.length) {
    const dir = path.join(root, 'src/scenes');
    ids = fs.readdirSync(dir).filter((f) => /^[^_].*\.ts$/.test(f)).map((f) => /^export default[\s\S]*?\bid:\s*['"]([^'"]+)['"]/m.exec(fs.readFileSync(path.join(dir, f), 'utf8'))?.[1]).filter(Boolean).sort((a, b) => (b === 'prologue') - (a === 'prologue') || (a < b ? -1 : 1));
    if (!ids.length) ids = ['example'];
  }
  const out = path.join(root, `dist/perf-${process.pid}.json`), rows = [];
  const some = Math.max(1, Number(o.group ?? 5)), missing = [...ids], tried = new Map();
  while (missing.length) {
    fs.rmSync(out, { force: true }); slot(missing.slice(0, some), ['--out', out]);
    const got = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; rows.push(...got); for (const r of got) missing.splice(missing.indexOf(r.id), 1);
    if (!got.length) { const id = missing[0], n = (tried.get(id) ?? 0) + 1; tried.set(id, n); if (n > 1) { missing.shift(); rows.push({ id, fail: [`${id}: could not be measured (see above)`], hints: [], load: 0 }); } } // (the kernel kills browsers when memory is short: once more)
  }
  rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  fs.rmSync(out, { force: true });
  process.exit(report(rows));
}

/** Inside a slot: measure the scenes and hand the numbers over. */
async function part() {
  const hints = [], s = await start(o._[0], 'ink', hints), rows = [];
  for (const id of o._) { const r = await scene(id, s, hints.splice(0)); rows.push(r); if (o.out) { fs.appendFileSync(String(o.out), JSON.stringify(r) + '\n'); console.log(`${id}: JavaScript ${r.row.js50.toFixed(2)} / ${r.row.js95.toFixed(2)} ms, ${Math.round(r.row.alloc)} bytes, ${r.row.calls} draw calls`); } }
  await s.close(); if (!o.out) report(rows);
}

/** Runs inside the page before anything else: counts WebGL work per frame. idle: the card gets nothing to draw. */
function hook(idle) {
  const S = (globalThis.__pf = { calls: 0, tris: 0, full: 0, fbo: 0, tex: 0, buf: 0, links: 0, sync: 0, uni: 0, rows: [], on: false });
  if (idle) {
    // A card that takes no orders: only programs are really made, because the game asks them for their uniforms.
    const G = WebGL2RenderingContext.prototype, none = function () {}; for (const n of Object.getOwnPropertyNames(G)) if (/^(draw|clear|blit|generateMipmap|uniform(?!BlockB)|bind(?!Attrib)|enable|disable|blend|depth|cull|frontFace|viewport|scissor|activeTexture|useProgram|vertexAttrib|tex|bufferData|bufferSubData|framebuffer|renderbuffer|polygon|colorMask|pixelStore)/.test(n)) { const d = Object.getOwnPropertyDescriptor(G, n); if (typeof d.value === 'function') G[n] = none; }
    G.checkFramebufferStatus = () => 36053;
    // Its own beat: a picture, a pause of ten milliseconds in which the game may prepare things, the next picture. The browser's beat waits for four processes, and on a busy machine that is nearly all it does.
    let at = performance.now(), waiting = [], resting = [], n = 0; const beat = new MessageChannel(), rest = new MessageChannel(); let going = false; const go = () => { if (!going) { going = true; beat.port2.postMessage(0); } };
    globalThis.requestAnimationFrame = (f) => { waiting.push([++n, f]); go(); return n; }; globalThis.cancelAnimationFrame = (k) => { waiting = waiting.filter((x) => x[0] !== k); }; globalThis.requestIdleCallback = (f) => { resting.push(f); go(); return ++n; };
    beat.port1.onmessage = function picture60() { const l = waiting; waiting = []; at += 1000 / 60; for (let i = 0; i < l.length; i++) l[i][1](at); rest.port2.postMessage(0); };
    rest.port1.onmessage = function pause60() { const l = resting, t = performance.now(), d = { didTimeout: false, timeRemaining: () => Math.max(0, 10 - (performance.now() - t)) }; resting = []; for (let i = 0; i < l.length; i++) l[i](d); if (waiting.length || resting.length) beat.port2.postMessage(0); else going = false; };
  }
  const P = WebGL2RenderingContext.prototype, plain = new Map(), counting = new Map(), w = (n, f) => { const g = P[n]; if (!plain.has(n)) plain.set(n, g); P[n] = function (...x) { f(x); return g.apply(this, x); }; counting.set(n, P[n]); };
  // Every counted call collects its arguments in a new array, and Chrome builds that into the game's own functions: while bytes are counted the counters are out.
  S.bare = (on) => { for (const [n, g] of on ? plain : counting) P[n] = g; };
  const tri = (m, c, i = 1) => { S.calls++; if (m === 4) S.tris += (c / 3) * i; };
  // Full-screen passes by area: a quarter-size pass counts 1/16; the sky is depth tested and only fills what nothing covers, so it doesn't count.
  let area = 1, most = 1, depth = false;
  w('viewport', (x) => { area = x[2] * x[3]; const c = document.getElementById('view'); most = Math.max(1, c.width * c.height); });
  w('enable', (x) => { if (x[0] === 2929) depth = true; }); w('disable', (x) => { if (x[0] === 2929) depth = false; });
  w('drawArrays', (x) => { tri(x[0], x[2]); if (x[2] === 3 && !depth) S.full += area / most; }); w('drawElements', (x) => tri(x[0], x[1]));
  w('drawArraysInstanced', (x) => tri(x[0], x[2], x[3])); w('drawElementsInstanced', (x) => tri(x[0], x[1], x[4]));
  w('bindFramebuffer', () => S.fbo++); w('linkProgram', () => S.links++);
  for (const n of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D']) w(n, () => S.tex++);
  for (const n of ['bufferData', 'bufferSubData']) w(n, () => S.buf++);
  for (const n of ['readPixels', 'finish', 'checkFramebufferStatus', 'getProgramParameter']) w(n, () => S.sync++);
  for (const n of Object.getOwnPropertyNames(P)) if (n.startsWith('uniform') && !n.startsWith('uniformBlock')) w(n, () => S.uni++);
  const KEYS = ['calls', 'tris', 'full', 'fbo', 'tex', 'buf', 'links', 'sync', 'uni'], raf = requestAnimationFrame.bind(globalThis), last = new Float64Array(9);
  globalThis.requestAnimationFrame = (cb) => raf((t) => {
    if (!S.on) { cb(t); return; }
    for (let i = 0; i < 9; i++) last[i] = S[KEYS[i]];
    const t0 = performance.now(); cb(t); const ms = performance.now() - t0;
    if (S.k < S.rows.length) { const r = S.rows[S.k++]; r[9] = ms; for (let i = 0; i < 9; i++) r[i] = S[KEYS[i]] - last[i]; }
  });
  S.start = (n) => { S.rows = Array.from({ length: n }, () => new Float64Array(10)); S.k = 0; S.on = true; };
}

/** Chrome's own diary of the page's thread: every task with the processor time it took. */
async function diary(browser) {
  const root = await browser.newBrowserCDPSession(), events = []; root.on('Tracing.dataCollected', (e) => { for (const x of e.value) events.push(x); });
  await root.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['devtools.timeline', 'toplevel'], excludedCategories: ['*'] } });
  return async () => {
    const done = new Promise((r) => { root.once('Tracing.tracingComplete', r); }); await root.send('Tracing.end'); await done; await root.detach();
    const pages = new Set(events.filter((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => `${e.pid}/${e.tid}`)), sum = new Map();
    for (const e of events) { const k = `${e.pid}/${e.tid}`; if (e.ph === 'X' && e.tdur && pages.has(k)) sum.set(k, (sum.get(k) ?? 0) + e.tdur); }
    const page = [...sum].sort((a, b) => b[1] - a[1])[0]?.[0], mine = events.filter((e) => e.ph === 'X' && e.tdur !== undefined && `${e.pid}/${e.tid}` === page).sort((a, b) => a.ts - b.ts || b.dur - a.dur), tasks = []; let end = -1;
    for (const e of mine) if (e.ts >= end) { tasks.push(e.tdur / 1000); end = e.ts + e.dur; }
    return { tasks, frames: mine.filter((e) => e.name === 'FireAnimationFrame' || (e.name === 'FunctionCall' && e.args?.data?.functionName === 'picture60')).map((e) => e.tdur / 1000) };
  };
}

/** Time and work of every picture; with `bytes` also what is thrown away, measured afterwards because the sampler costs time itself. */
async function measure(page, cdp, frames, act, bytes = true) {
  const begin = () => page.evaluate((n) => { __pf.start(n); return __k.app.shadows.redraws; }, frames), over = () => page.waitForFunction(() => __pf.k >= __pf.rows.length, null, { timeout: 0, polling: 200 });
  const cost = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value])), read = () => page.evaluate(() => { __pf.on = false; return [__pf.rows.map((r) => [...r]), __k.app.shadows.redraws]; });
  const close = await diary(page.context().browser()), c0 = await cost(), still = await begin(); if (act) await page.evaluate(act); await over(); const c1 = await cost(), [rows, redraws] = await read(), day = await close(), by = new Map(); let sum = 0, tools = 0;
  if (bytes) {
    await page.evaluate(() => { __pf.bare(true); globalThis.__from = __k.app.frames; }); await page.waitForFunction((n) => __k.app.frames > globalThis.__from + n, o.quick ? 150 : 30, { timeout: 0, polling: 200 }); // (the fast code is made anew without the counters)
    await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await begin(); await over(); const { profile } = await cdp.send('HeapProfiler.stopSampling'); await read(); await page.evaluate(() => __pf.bare(false));
    const walk = (n, up) => {
      const f = n.callFrame, name = `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`, tool = f.url.includes('pptr') || f.url.includes('playwright');
      if (!tool && n.selfSize) { if (!f.url && !/^\(/.test(f.functionName)) tools += n.selfSize; sum += n.selfSize; const k = `${name}  <  ${up}`; by.set(k, (by.get(k) ?? 0) + n.selfSize); }
      n.children.forEach((c) => walk(c, f.functionName || '(anonymous)'));
    };
    walk(profile.head, '');
  }
  const col = (i) => rows.map((r) => r[i]), per = (k) => (c1[k] - c0[k]) / frames;
  return {
    calls: Math.max(...col(0)), tris: Math.max(...col(1)), passes: Math.max(...col(2)), uploads: Math.max(...col(4)) + Math.max(...col(5)), links: Math.max(...col(6)), sync: Math.max(...col(7)), uniforms: med(col(8)),
    js50: med(day.frames), js95: pct(day.frames, 0.95), cpu: per('ScriptDuration') * 1000, layouts: per('LayoutCount'), style: (per('LayoutDuration') + per('RecalcStyleDuration')) * 1000,
    shadow: (redraws - still) / frames, alloc: sum / frames, tools: tools / frames, who: [...by].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v / frames)]),
  };
}

/** Opens the game at a place, with sound (a key counts as her first touch), and waits until nothing is left to prepare. */
async function start(id, state, hints) {
  const s = await open({ file, hash: `scene=${id}&cut&fresh${state ? `&state=${state}` : ''}&scale=1`, w: 320, h: 180, manual: false, init: `(${hook})(${!!o.quick})` }), { page } = s, cdp = await s.ctx.newCDPSession(page);
  await cdp.send('HeapProfiler.enable'); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });
  await page.waitForFunction(() => window.__k, null, { timeout: 120000 }); await page.evaluate(() => __k.ready.then(() => 1)); await page.waitForTimeout(500); await page.keyboard.press('q'); await page.waitForTimeout(WARM); await page.keyboard.press('q');
  await page.waitForFunction(() => __k.app.quiet ?? true, null, { timeout: Number(o.patience ?? 90000), polling: 500 }).catch(() => { hints.push(`${id}: the game was still preparing jokes in its pauses when measuring began (no pauses on a busy machine): compiles, uploads and read-backs can come from there`); });
  return { ...s, cdp };
}

async function scene(id, s, hints) {
  const fail = [], { page, cdp } = s; page.problems.length = 0;
  // She arrives (the first visit is the dear one), stands still for a moment, and everything is measured.
  const close = await diary(s.browser); await page.evaluate((id) => __k.goto(id), id); const { tasks } = await close(), trip = [tasks.reduce((a, b) => a + b, 0), Math.max(0, ...tasks)], blocks = await page.evaluate(() => __k.perf().build.blocks);
  await page.waitForFunction((n) => __k.app.frames > n, await page.evaluate((n) => __k.app.frames + n, o.quick ? 200 : 40), { timeout: 0, polling: 200 }); await page.waitForFunction(() => __k.app.quiet ?? true, null, { timeout: 30000, polling: 500 }).catch(() => 0);
  const ink = await measure(page, cdp, Math.round(N / 2));
  // A colour flood must not upload, compile or allocate.
  const flood = await measure(page, cdp, 120, () => { const a = __k.app, w = (a.ctx.def.words ?? [])[0]; if (w) void a.ctx.name(w); else void a.ctx.reveal.flood(0, [0, 0, 0]); }, false);
  await page.evaluate(() => __k.reveal('all'));
  const col = await measure(page, cdp, N);
  // Come and go twice: everything a scene made must disappear again.
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; }, alive = () => page.evaluate(() => { const m = __k.app.pipe.lean.alive; return [m.geometries, m.textures]; });
  await page.evaluate((id) => __k.goto(id), id); // (some places go on to the next one by themselves)
  const h0 = await heap(), m0 = await alive(); for (let i = 0; i < 2; i++) await page.evaluate((id) => __k.goto(id), id); await page.waitForTimeout(300);
  const h1 = await heap(), m1 = await alive();
  const worst = (k) => Math.max(ink[k], flood[k], col[k]), slow = (k) => Math.max(ink[k], col[k]), load = os.loadavg()[0];
  const row = {
    id, calls: worst('calls'), tris: worst('tris'), passes: worst('passes'), js50: slow('js50'), js95: worst('js95'), cpu: slow('cpu'), alloc: slow('alloc'), tools: slow('tools'), uniforms: slow('uniforms'), layouts: slow('layouts'), style: slow('style'),
    uploads: worst('uploads'), links: worst('links'), sync: worst('sync'), build: trip[0], block: trip[1], leak: (h1 - h0) / 2 / 1024, geo: m1[0] - m0[0], tex: m1[1] - m0[1],
  };
  const check = (what, v, lim) => { if (v > lim) fail.push(`${id}: ${what} ${v < 10 ? v.toFixed(2) : Math.round(v)} is over ${lim}`); };
  check('draw calls', row.calls, LIMIT.calls); check('triangles', row.tris, LIMIT.tris); check('full-screen passes', row.passes, LIMIT.passes); check('bytes per frame', row.alloc, LIMIT.alloc); check('uploads during play', row.uploads, LIMIT.uploads);
  check('shaders compiled during play', row.links, LIMIT.links); check('read-backs during play', row.sync, LIMIT.sync); check('page layouts per frame', row.layouts, LIMIT.layouts); check('JavaScript ms (median)', row.js50, LIMIT.js50); check('JavaScript ms (95%)', row.js95, LIMIT.js95);
  check('ms of work for a change of place', row.build, LIMIT.build); if (row.block > LIMIT.block) fail.push(`${id}: a block of ${Math.round(row.block)} ms while the place changes (limit ${LIMIT.block}). By the clock, between two breathe(): ${blocks.join(', ')} ms`);
  if (row.geo > 0 || row.tex > 0) fail.push(`${id}: leaks ${row.geo} geometries and ${row.tex} textures in two visits`); check('KB of heap kept per visit', row.leak, 300);
  if (page.problems.length) fail.push(`${id}: console errors: ${page.problems.slice(0, 3).join(' | ').slice(0, 400)}`);
  const redrawn = Math.max(ink.shadow, col.shadow); if (redrawn > 0.3) hints.push(`${id}: the still shadow map is drawn again in ${Math.round(redrawn * 100)}% of the frames. A prop that keeps moving wants shadow: 'live' or false`);
  if (o.who) for (const [t, m] of [['first seconds, ink state', ink], ['later, colour state', col]]) { console.log(`\n${id}: ${Math.round(m.alloc)} bytes per frame by function (${t}), ${Math.round(m.tools)} of them made by this tool`); for (const [k, v] of m.who) console.log(String(v).padStart(7) + '  ' + k); }
  return { id, row, fail, hints, load };
}

/** One game through all places. */
async function climb() {
  const hints = [], ids = o._.length ? o._ : CLIMB, s = await start(ids[0], null, hints), { page, cdp } = s, has = await page.evaluate(() => __k.app.sceneIds), all = [];
  const living = async () => { const { result } = await cdp.send('Runtime.evaluate', { expression: 'Object.getPrototypeOf(__k.app.ctx)' }), { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: result.objectId }), { result: n } = await cdp.send('Runtime.callFunctionOn', { objectId: objects.objectId, functionDeclaration: 'function () { return this.length; }', returnByValue: true }); await cdp.send('Runtime.releaseObject', { objectId: objects.objectId }); return n.value; };
  const memory = async () => { await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); return [u.usedSize / 1048576, (u.backingStorageSize ?? 0) / 1048576]; };
  const row = async (id, work, longest, over) => { const [h, b] = await memory(), r = [id, work, longest, over, h.toFixed(1), b.toFixed(1), await living()]; all.push(r); console.log(`${String(r[0]).padEnd(12)} work ${String(r[1]).padStart(5)} ms, longest block ${String(r[2]).padStart(4)} ms, over 50: ${(r[3] || '-').padEnd(18)} heap ${r[4].padStart(5)} MB, buffers ${r[5].padStart(5)} MB, ${r[6]} place${r[6] > 1 ? 's' : ''} in memory`); };
  await row(ids[0], '', '', '');
  for (const id of ids.slice(1)) { if (!has.includes(id)) continue; const close = await diary(s.browser); await page.evaluate((id) => __k.goto(id), id); const { tasks } = await close(); await page.waitForTimeout(Number(o.stay ?? 3000)); await row(id, Math.round(tasks.reduce((a, b) => a + b, 0)), Math.round(Math.max(0, ...tasks)), sorted(tasks.filter((t) => t > 50)).reverse().map(Math.round).join(' ')); }
  if (page.problems.length) console.log('console: ' + [...new Set(page.problems)].slice(0, 5).join(' | ').slice(0, 800)); for (const h of hints) console.log(h);
  if (o.md) mark(String(o.md), 'climb', `| place | work of the change, ms | longest block, ms | blocks over 50 ms | heap, MB | buffers, MB | places in memory |\n|---|---|---|---|---|---|---|\n${all.map((r) => `| ${r.join(' | ')} |`).join('\n')}`);
  await s.close(); process.exit(page.problems.length ? 1 : 0);
}
/** Puts text between <!-- name --> and <!-- /name --> of a document. Returns false when there are no such marks. */
function mark(to, name, text) {
  const f = path.resolve(to), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', a = `<!-- ${name} -->`, b = `<!-- /${name} -->`, i = old.indexOf(a), j = old.indexOf(b); if (i < 0 || j < i) return false;
  fs.writeFileSync(f, old.slice(0, i + a.length) + '\n' + text + '\n' + old.slice(j)); return true;
}

/** Table on the screen, and as Markdown with --md. Returns the exit code. */
function report(parts) {
  const size = fs.statSync(file).size, fail = parts.flatMap((p) => p.fail), hints = parts.flatMap((p) => p.hints), load = Math.max(...parts.map((p) => p.load)), cores = os.cpus().length;
  if (size > LIMIT.size) fail.push(`the file has ${(size / 1048576).toFixed(1)} MB`);
  const head = ['scene', 'draw calls', 'triangles', 'full-screen passes', 'JS median ms', 'JS 95% ms', 'JS mean ms', 'bytes/frame', 'of them this tool', 'uniforms sent', 'style+layout ms', 'uploads', 'compiles', 'read-backs', 'change ms', 'longest block ms', 'leak KB/visit'];
  const rows = parts.filter((p) => p.row).map(({ row: r }) => [r.id, r.calls, r.tris.toLocaleString('en'), r.passes.toFixed(2), r.js50.toFixed(2), r.js95.toFixed(2), r.cpu.toFixed(2), Math.round(r.alloc), Math.round(r.tools), r.uniforms, r.style.toFixed(2), r.uploads, r.links, r.sync, Math.round(r.build), Math.round(r.block), Math.max(0, Math.round(r.leak))].map(String));
  const wide = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length))), line = (r) => r.map((c, i) => (i ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join('  ');
  console.log('\n' + line(head)); for (const r of rows) console.log(line(r));
  console.log(`\nfile ${(size / 1024).toFixed(0)} KB (target 4096, cap 8192)`);
  const busy = load > cores ? `The machine was busy (load up to ${load.toFixed(1)} on ${cores} cores); times are processor time.` : '';
  if (busy) console.log(busy);
  if (hints.length) console.log('\nHINTS\n  ' + hints.join('\n  '));
  if (fail.length) console.log('\nOVER BUDGET\n  ' + fail.join('\n  ')); else console.log('\nall within budget');
  if (o.md) {
    const commit = spawnSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout?.trim() ?? '';
    const table = `Measured ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC at ${commit}${o.file ? `, file ${path.basename(file)}` : ''}: \`node tools/perf.mjs ${process.argv.slice(2).join(' ')}\`. Work per frame in the worst of three states (ink, during a colour flood, everything named), counted on a machine without a graphics card${o.quick ? ', with a card that does nothing (--quick)' : ''}; JavaScript at 320x180, processor time of the page's thread, sound worker running. ${busy}
Limits (docs/GATE.md B8): 80 draw calls, 300,000 triangles, 3 full-screen passes, JavaScript 1 ms (median) and 2 ms (95%), 4096 bytes, 0 uploads, 0 compiles, 0 read-backs, 400 ms of work for a change of place, no block over 50 ms.

| ${head.join(' | ')} |
|${head.map(() => '---').join('|')}|
${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}

File: ${(size / 1024).toFixed(0)} KB (limit 8192). ${fail.length ? 'Over budget:\n\n' + fail.map((f) => '- ' + f).join('\n') : 'Everything within budget.'}
${hints.length ? '\nHints:\n\n' + hints.map((f) => '- ' + f).join('\n') + '\n' : ''}`;
    if (!mark(String(o.md), 'perf', table)) fs.writeFileSync(path.resolve(String(o.md)), `# Performance\n\n${table}`);
  }
  return fail.length ? 1 : 0;
}
