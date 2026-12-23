#!/usr/bin/env node
// Counts what every scene costs and fails when a budget from docs/GATE.md B8 is broken.
//
//   node tools/perf.mjs                     all scenes (except the example), both colour states
//   node tools/perf.mjs a1s1 a1s2           only these
//   node tools/perf.mjs a1s1 --who          where the allocated bytes come from (uses a readable build)
//   node tools/perf.mjs --md docs/PERF.md   also write the table as Markdown
//   options: --frames 600  --warm 5000  --no-build  --file other.html
//
// Software rendering says nothing about real frame rates, so this counts work: draw calls, triangles, passes, uploads, JavaScript
// time at 320x180 (where drawing is cheap), bytes allocated per frame, build time, leaks.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, open } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args();
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true, dev: !!o.who, out: path.join(root, o.who ? 'dist/perf-dev.html' : 'dist/index.html') });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const file = o.file ? path.resolve(o.file) : path.join(root, o.who ? 'dist/perf-dev.html' : 'dist/index.html');
const N = Number(o.frames ?? 600), WARM = Number(o.warm ?? 5000);
const LIMIT = { calls: 80, tris: 300000, passes: 3, js50: 1, js95: 2, alloc: 4096, uploads: 0, links: 0, sync: 0, build: 400, block: 50, size: 8 * 1048576 };

/** Runs inside the page before anything else: counts WebGL work per frame. */
const hook = () => {
  const S = (globalThis.__pf = { calls: 0, tris: 0, full: 0, fbo: 0, tex: 0, buf: 0, links: 0, sync: 0, rows: [], on: false });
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
  const raf = requestAnimationFrame.bind(globalThis), last = new Float64Array(8);
  globalThis.requestAnimationFrame = (cb) => raf((t) => {
    if (!S.on) { cb(t); return; }
    last[0] = S.calls; last[1] = S.tris; last[2] = S.full; last[3] = S.fbo; last[4] = S.tex; last[5] = S.buf; last[6] = S.links; last[7] = S.sync;
    const t0 = performance.now(); cb(t); const ms = performance.now() - t0;
    if (S.k < S.rows.length) { const r = S.rows[S.k++]; r[0] = ms; r[1] = S.calls - last[0]; r[2] = S.tris - last[1]; r[3] = S.full - last[2]; r[4] = S.fbo - last[3]; r[5] = S.tex - last[4]; r[6] = S.buf - last[5]; r[7] = S.links - last[6]; r[8] = S.sync - last[7]; }
  });
  S.start = (n) => { S.rows = Array.from({ length: n }, () => new Float64Array(9)); S.k = 0; S.on = true; };
};
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], pct = (a, f) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))];

async function measure(page, cdp, frames, act) {
  await cdp.send('HeapProfiler.collectGarbage');
  await page.evaluate((n) => __pf.start(n), frames);
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  if (act) await page.evaluate(act);
  await page.waitForFunction(() => __pf.k >= __pf.rows.length, null, { timeout: 0, polling: 300 });
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  const rows = await page.evaluate(() => { __pf.on = false; return __pf.rows.map((r) => [...r]); });
  const by = new Map(); let bytes = 0;
  const walk = (n, up) => {
    const f = n.callFrame, name = `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`, tool = f.url.includes('pptr') || f.url.includes('playwright');
    if (!tool && n.selfSize) { bytes += n.selfSize; const k = `${name}  <  ${up}`; by.set(k, (by.get(k) ?? 0) + n.selfSize); }
    n.children.forEach((c) => walk(c, f.functionName || '(anonymous)'));
  };
  walk(profile.head, '');
  const col = (i) => rows.map((r) => r[i]);
  return {
    js50: med(col(0)), js95: pct(col(0), 0.95), jsMax: Math.max(...col(0)), calls: Math.max(...col(1)), tris: Math.max(...col(2)), passes: Math.max(...col(3)), fbo: med(col(4)),
    uploads: Math.max(...col(5)) + Math.max(...col(6)), links: Math.max(...col(7)), sync: Math.max(...col(8)), alloc: bytes / frames, who: [...by].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v / frames)]),
  };
}

const size = fs.statSync(file).size;
let ids = o._;
if (!ids.length) { const s = await open({ file, hash: 'fresh', w: 320, h: 180 }); await s.page.waitForFunction(() => window.__k); ids = (await s.page.evaluate(() => __k.app.sceneIds)).filter((i) => i !== 'example'); await s.close(); if (!ids.length) ids = ['example']; }
const table = []; let fail = [];
const check = (scene, what, v, lim) => { if (v > lim) fail.push(`${scene}: ${what} ${v < 10 ? v.toFixed(2) : Math.round(v)} is over ${lim}`); };

for (const id of ids) {
  const s = await open({ file, hash: `scene=${id}&cut&fresh&state=ink`, w: 320, h: 180, manual: false, init: hook });
  const { page } = s, cdp = await s.ctx.newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await page.waitForFunction(() => window.__k); await page.evaluate(() => __k.ready.then(() => 1));
  await page.waitForTimeout(WARM);
  const ink = await measure(page, cdp, Math.round(N / 2));
  // A colour flood must not upload, compile or allocate.
  const flood = await measure(page, cdp, 200, () => { const a = __k.app, w = (a.ctx.def.words ?? [])[0]; if (w) void a.ctx.name(w); else void a.ctx.reveal.flood(0, [0, 0, 0]); });
  await page.evaluate(() => __k.reveal('all'));
  const col = await measure(page, cdp, N);
  const p = await page.evaluate(() => __k.perf());
  // Come and go three times: everything a scene made must disappear again.
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  const h0 = await heap(), m0 = await page.evaluate(() => { const m = __k.app.pipe.lean.alive; return [m.geometries, m.textures]; });
  for (let i = 0; i < 3; i++) await page.evaluate((id) => __k.goto(id), id);
  await page.waitForTimeout(300);
  const h1 = await heap(), m1 = await page.evaluate(() => { const m = __k.app.pipe.lean.alive; return [m.geometries, m.textures]; }), again = await page.evaluate(() => __k.perf().build);
  const worst = (k) => Math.max(ink[k], flood[k], col[k]);
  const row = { id, calls: worst('calls'), tris: worst('tris'), passes: worst('passes'), js50: Math.max(ink.js50, col.js50), js95: Math.max(ink.js95, col.js95), alloc: Math.max(ink.alloc, col.alloc), uploads: worst('uploads'), links: worst('links'), sync: worst('sync'), build: Math.min(p.build.total, again.total), block: Math.min(p.build.longest, again.longest), leak: (h1 - h0) / 3 / 1024, geo: m1[0] - m0[0], tex: m1[1] - m0[1], errors: page.problems.length };
  table.push(row);
  for (const k of ['calls', 'passes', 'alloc', 'uploads', 'links', 'sync', 'build', 'block', 'js50', 'js95']) check(id, k, row[k], LIMIT[k]);
  check(id, 'triangles', row.tris, LIMIT.tris); if (row.geo > 0 || row.tex > 0) fail.push(`${id}: leaks ${row.geo} geometries and ${row.tex} textures in three visits`); check(id, 'heap growth per visit (KB)', row.leak, 300);
  if (page.problems.length) { fail.push(`${id}: console errors: ${page.problems.slice(0, 3).join(' | ').slice(0, 400)}`); }
  if (o.who) for (const [t, m] of [['first seconds, ink state', ink], ['later, colour state', col]]) { console.log(`\n${id}: ${Math.round(m.alloc)} bytes per frame by function (${t})`); for (const [k, v] of m.who) console.log(String(v).padStart(7) + '  ' + k); }
  await s.close();
}
check('file', 'size in bytes', size, LIMIT.size);

const head = ['scene', 'draw calls', 'triangles', 'full-screen passes', 'JS median ms', 'JS 95% ms', 'bytes/frame', 'uploads', 'compiles', 'read-backs', 'build ms', 'longest block ms', 'leak KB/visit'];
const rows = table.map((r) => [r.id, r.calls, r.tris.toLocaleString('en'), r.passes, r.js50.toFixed(2), r.js95.toFixed(2), Math.round(r.alloc), r.uploads, r.links, r.sync, Math.round(r.build), Math.round(r.block), Math.round(r.leak)].map(String));
const wide = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
const line = (r, sep = '  ') => r.map((c, i) => (i ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join(sep);
console.log('\n' + line(head)); for (const r of rows) console.log(line(r));
console.log(`\nfile ${(size / 1024).toFixed(0)} KB (target 4096, cap 8192)`);
if (o.md) {
  let commit = ''; try { commit = spawnSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim(); } catch { /* no git */ }
  fs.writeFileSync(path.resolve(String(o.md)), `# Performance, measured ${new Date().toISOString().slice(0, 16)} UTC at ${commit}\n\nCommand: \`node tools/perf.mjs --md ${o.md}\`. Work per frame, counted on a machine without a graphics card; JavaScript time at 320x180.\nLimits (docs/GATE.md B8): 80 draw calls, 300,000 triangles, 3 full-screen passes, 1 ms / 2 ms, 4096 bytes, 0 uploads, 0 compiles, 0 read-backs, 400 ms, 50 ms.\n\n| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n\nFile: ${(size / 1024).toFixed(0)} KB. ${fail.length ? 'Over budget:\n' + fail.map((f) => '- ' + f).join('\n') : 'Everything within budget.'}\n`);
}
if (fail.length) { console.log('\nOVER BUDGET\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('\nall within budget');
