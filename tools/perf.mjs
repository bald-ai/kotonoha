#!/usr/bin/env node
// Counts what every scene costs and fails when a budget from docs/GATE.md B8 is broken.
//
//   node tools/perf.mjs                     all scenes (except those starting with _), both colour states
//   node tools/perf.mjs a1s1 a1s2           only these
//   node tools/perf.mjs a1s1 --who          where the allocated bytes come from (uses a readable build)
//   node tools/perf.mjs --md docs/PERF.md   also write the table as Markdown
//   options: --frames 300  --warm 5000  --no-build  --file other.html
//
// Software rendering says nothing about real frame rates, so this counts work: draw calls, triangles, passes, uploads, bytes allocated
// per frame, JavaScript time at 320x180 (where drawing is cheap), style and layout work, build time, leaks.
// Every scene waits for its own browser slot, so a long list doesn't block everybody else.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, open } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args();
const LIMIT = { calls: 80, tris: 300000, passes: 3, js50: 1, js95: 2, alloc: 4096, uploads: 0, links: 0, sync: 0, layouts: 0.1, build: 400, block: 50, size: 8 * 1048576 };
const file = o.file ? path.resolve(o.file) : path.join(root, o.who ? 'dist/perf-dev.html' : 'dist/index.html');
const N = Number(o.frames ?? 300), WARM = Number(o.warm ?? 5000);

if (process.env.KOTONOHA_SLOT) await part(); else await main();

/** Outside: one slot per scene, then the table. */
async function main() {
  if (!o['no-build'] && !o.file) await build({ quiet: true, dev: !!o.who, out: file });
  let ids = o._;
  if (!ids.length) {
    const dir = path.join(root, 'src/scenes');
    ids = fs.readdirSync(dir).filter((f) => /^[^_].*\.ts$/.test(f)).map((f) => /^export default[\s\S]*?\bid:\s*['"]([^'"]+)['"]/m.exec(fs.readFileSync(path.join(dir, f), 'utf8'))?.[1]).filter(Boolean).sort((a, b) => (b === 'prologue') - (a === 'prologue') || (a < b ? -1 : 1));
    if (!ids.length) ids = ['example'];
  }
  const out = path.join(root, `dist/perf-${process.pid}.json`), rows = [];
  const flags = process.argv.slice(2).filter((a) => !o._.includes(a));
  for (const id of ids) {
    fs.rmSync(out, { force: true });
    spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), id, ...flags, '--out', out], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
    rows.push(fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : { id, fail: [`${id}: could not be measured (see above)`], hints: [], load: 0 });
  }
  fs.rmSync(out, { force: true });
  process.exit(report(rows));
}

/** Inside a slot: measure the scenes and hand the numbers over. */
async function part() {
  for (const id of o._) { const r = await scene(id); if (o.out) fs.writeFileSync(String(o.out), JSON.stringify(r)); else report([r]); }
}

/** Runs inside the page before anything else: counts WebGL work per frame. */
function hook() {
  const S = (globalThis.__pf = { calls: 0, tris: 0, full: 0, fbo: 0, tex: 0, buf: 0, links: 0, sync: 0, uni: 0, rows: [], on: false });
  const P = WebGL2RenderingContext.prototype, w = (n, f) => { const g = P[n]; P[n] = function (...x) { f(x); return g.apply(this, x); }; };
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

async function measure(page, cdp, frames, act) {
  await cdp.send('HeapProfiler.collectGarbage');
  const cost = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const still = await page.evaluate((n) => { __pf.start(n); return __k.app.shadows.redraws; }, frames), c0 = await cost();
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  if (act) await page.evaluate(act);
  await page.waitForFunction(() => __pf.k >= __pf.rows.length, null, { timeout: 0, polling: 300 });
  const { profile } = await cdp.send('HeapProfiler.stopSampling'), c1 = await cost();
  const [rows, redraws] = await page.evaluate((r0) => { __pf.on = false; return [__pf.rows.map((r) => [...r]), __k.app.shadows.redraws - r0]; }, still);
  const by = new Map(); let bytes = 0;
  const walk = (n, up) => {
    const f = n.callFrame, name = `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`, tool = f.url.includes('pptr') || f.url.includes('playwright');
    if (!tool && n.selfSize) { bytes += n.selfSize; const k = `${name}  <  ${up}`; by.set(k, (by.get(k) ?? 0) + n.selfSize); }
    n.children.forEach((c) => walk(c, f.functionName || '(anonymous)'));
  };
  walk(profile.head, '');
  const col = (i) => rows.map((r) => r[i]), sorted = (a) => [...a].sort((x, y) => x - y), med = (a) => sorted(a)[a.length >> 1], pct = (a, f) => sorted(a)[Math.min(a.length - 1, Math.floor(a.length * f))], per = (k) => (c1[k] - c0[k]) / frames;
  return {
    calls: Math.max(...col(0)), tris: Math.max(...col(1)), passes: Math.max(...col(2)), uploads: Math.max(...col(4)) + Math.max(...col(5)), links: Math.max(...col(6)), sync: Math.max(...col(7)), uniforms: med(col(8)),
    js50: med(col(9)), js95: pct(col(9), 0.95), cpu: per('ScriptDuration') * 1000, layouts: per('LayoutCount'), style: (per('LayoutDuration') + per('RecalcStyleDuration')) * 1000,
    shadow: redraws / frames, alloc: bytes / frames, who: [...by].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v / frames)]),
  };
}

async function scene(id) {
  const s = await open({ file, hash: `scene=${id}&cut&fresh&state=ink`, w: 320, h: 180, manual: false, init: hook });
  const { page } = s, cdp = await s.ctx.newCDPSession(page), fail = [], hints = [];
  await cdp.send('HeapProfiler.enable'); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });
  await page.waitForFunction(() => window.__k); await page.evaluate(() => __k.ready.then(() => 1));
  await page.waitForTimeout(WARM);
  const ink = await measure(page, cdp, Math.round(N / 2));
  // A colour flood must not upload, compile or allocate.
  const flood = await measure(page, cdp, 120, () => { const a = __k.app, w = (a.ctx.def.words ?? [])[0]; if (w) void a.ctx.name(w); else void a.ctx.reveal.flood(0, [0, 0, 0]); });
  await page.evaluate(() => __k.reveal('all'));
  const col = await measure(page, cdp, N);
  const p = await page.evaluate(() => __k.perf());
  // Come and go three times: everything a scene made must disappear again.
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; }, alive = () => page.evaluate(() => { const m = __k.app.pipe.lean.alive; return [m.geometries, m.textures]; });
  const h0 = await heap(), m0 = await alive();
  for (let i = 0; i < 3; i++) await page.evaluate((id) => __k.goto(id), id);
  await page.waitForTimeout(300);
  const h1 = await heap(), m1 = await alive(), again = await page.evaluate(() => __k.perf().build);
  const best = again.longest < p.build.longest ? again : p.build, worst = (k) => Math.max(ink[k], flood[k], col[k]), slow = (k) => Math.max(ink[k], col[k]), load = os.loadavg()[0];
  const row = {
    id, calls: worst('calls'), tris: worst('tris'), passes: worst('passes'), js50: slow('js50'), js95: slow('js95'), cpu: slow('cpu'), alloc: slow('alloc'), uniforms: slow('uniforms'), layouts: slow('layouts'), style: slow('style'),
    uploads: worst('uploads'), links: worst('links'), sync: worst('sync'), build: Math.min(p.build.total, again.total), block: best.longest, leak: (h1 - h0) / 3 / 1024, geo: m1[0] - m0[0], tex: m1[1] - m0[1],
  };
  const check = (what, v, lim) => { if (v > lim) fail.push(`${id}: ${what} ${v < 10 ? v.toFixed(2) : Math.round(v)} is over ${lim}`); };
  check('draw calls', row.calls, LIMIT.calls); check('triangles', row.tris, LIMIT.tris); check('full-screen passes', row.passes, LIMIT.passes); check('bytes per frame', row.alloc, LIMIT.alloc); check('uploads during play', row.uploads, LIMIT.uploads);
  check('shaders compiled during play', row.links, LIMIT.links); check('read-backs during play', row.sync, LIMIT.sync); check('page layouts per frame', row.layouts, LIMIT.layouts); check('JavaScript ms (median)', Math.min(row.js50, row.cpu), LIMIT.js50);
  if (load < 3) check('JavaScript ms (95%)', row.js95, LIMIT.js95);
  check('ms to build', row.build, LIMIT.build); if (row.block > LIMIT.block) fail.push(`${id}: a block of ${Math.round(row.block)} ms while building (limit ${LIMIT.block}). Blocks between two breathe(): ${best.blocks.join(', ')} ms${load > 3 ? ' on a busy machine' : ''}`);
  if (row.geo > 0 || row.tex > 0) fail.push(`${id}: leaks ${row.geo} geometries and ${row.tex} textures in three visits`); check('KB of heap kept per visit', row.leak, 300);
  if (page.problems.length) fail.push(`${id}: console errors: ${page.problems.slice(0, 3).join(' | ').slice(0, 400)}`);
  const redrawn = Math.max(ink.shadow, col.shadow); if (redrawn > 0.3) hints.push(`${id}: the still shadow map is drawn again in ${Math.round(redrawn * 100)}% of the frames. A prop that keeps moving wants shadow: 'live' or false`);
  if (o.who) for (const [t, m] of [['first seconds, ink state', ink], ['later, colour state', col]]) { console.log(`\n${id}: ${Math.round(m.alloc)} bytes per frame by function (${t})`); for (const [k, v] of m.who) console.log(String(v).padStart(7) + '  ' + k); }
  await s.close();
  return { id, row, fail, hints, load };
}

/** Table on the screen, and as Markdown with --md. Returns the exit code. */
function report(parts) {
  const size = fs.statSync(file).size, fail = parts.flatMap((p) => p.fail), hints = parts.flatMap((p) => p.hints), load = Math.max(...parts.map((p) => p.load)), cores = os.cpus().length;
  if (size > LIMIT.size) fail.push(`the file has ${(size / 1048576).toFixed(1)} MB`);
  const head = ['scene', 'draw calls', 'triangles', 'full-screen passes', 'JS median ms', 'JS 95% ms', 'JS CPU ms', 'bytes/frame', 'uniforms sent', 'style+layout ms', 'uploads', 'compiles', 'read-backs', 'build ms', 'longest block ms', 'leak KB/visit'];
  const rows = parts.filter((p) => p.row).map(({ row: r }) => [r.id, r.calls, r.tris.toLocaleString('en'), r.passes.toFixed(2), r.js50.toFixed(2), r.js95.toFixed(2), r.cpu.toFixed(2), Math.round(r.alloc), r.uniforms, r.style.toFixed(2), r.uploads, r.links, r.sync, Math.round(r.build), Math.round(r.block), Math.max(0, Math.round(r.leak))].map(String));
  const wide = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length))), line = (r) => r.map((c, i) => (i ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join('  ');
  console.log('\n' + line(head)); for (const r of rows) console.log(line(r));
  console.log(`\nfile ${(size / 1024).toFixed(0)} KB (target 4096, cap 8192)`);
  const busy = load > cores ? `The machine was busy (load up to ${load.toFixed(1)} on ${cores} cores): median, 95% and build times are too high; counts, bytes and CPU time are right.` : '';
  if (busy) console.log(busy);
  if (hints.length) console.log('\nHINTS\n  ' + hints.join('\n  '));
  if (fail.length) console.log('\nOVER BUDGET\n  ' + fail.join('\n  ')); else console.log('\nall within budget');
  if (o.md) {
    const commit = spawnSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout?.trim() ?? '';
    fs.writeFileSync(path.resolve(String(o.md)), `# Performance, measured ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC at ${commit}

Command: \`node tools/perf.mjs --md ${o.md}\`. Work per frame in the worst of three states (ink, during a colour flood, everything named), counted on a machine without a graphics card; JavaScript time at 320x180. ${busy}
Limits (docs/GATE.md B8): 80 draw calls, 300,000 triangles, 3 full-screen passes, JavaScript 1 ms (median) and 2 ms (95%), 4096 bytes, 0 uploads, 0 compiles, 0 read-backs, 400 ms to build, no block over 50 ms.

| ${head.join(' | ')} |
|${head.map(() => '---').join('|')}|
${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}

File: ${(size / 1024).toFixed(0)} KB (limit 8192). ${fail.length ? 'Over budget:\n\n' + fail.map((f) => '- ' + f).join('\n') : 'Everything within budget.'}
${hints.length ? '\nHints:\n\n' + hints.map((f) => '- ' + f).join('\n') + '\n' : ''}`);
  }
  return fail.length ? 1 : 0;
}
