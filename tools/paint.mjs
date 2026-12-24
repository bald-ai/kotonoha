#!/usr/bin/env node
// What a picture costs the graphics card, before and after a change of the renderer. There is no real card here, so the software one paints the same still
// picture a dozen times and its processor time is counted (other people's work does not count). The numbers say nothing about a real card in ms; they say
// whether a change made the picture dearer, and which half of it: the world (objects, ink lines, wash) or the print (paper, colours, grain, effects, letters).
//
//   node tools/paint.mjs a1s2 a2s1                     this tree, blank and in colour, 1920x1080
//   node tools/paint.mjs a1s2 --against ../art         the same in another tree: both numbers and the difference
//   node tools/paint.mjs a1s2 --file x.html --against y.html      two finished files
//   --size 1280x720   --times 12   --t 4 (seconds into the place)
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, open, boot } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), places = o._.length ? o._ : ['a1s2', 'a2s1', 'a3s4', 'a4s2'], [w, h] = String(o.size ?? '1920x1080').split('x').map(Number), N = Number(o.times ?? 12);
/** A tree or a file → a file. A tree builds itself, with its own tools. */
async function fileOf(x) {
  if (x === undefined) { const out = path.join(root, 'dist/paint.html'); await build({ quiet: true, out }); return out; }
  const p = path.resolve(String(x)); if (p.endsWith('.html')) return p;
  const out = path.join(p, 'dist/paint.html'), r = spawnSync(process.execPath, [path.join(p, 'tools/build.mjs'), '--quiet', '--out', out], { cwd: p, stdio: 'inherit' }); if (r.status) process.exit(1); return out;
}
if (!process.env.KOTONOHA_SLOT) {
  const A = await fileOf(o.file), B = o.against ? await fileOf(o.against) : '';
  process.exit(spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...places, '--size', `${w}x${h}`, '--times', String(N), '--t', String(o.t ?? 4), '--file', A, ...(B ? ['--against', B] : [])], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }).status ?? 1);
}
const files = [path.resolve(String(o.file)), ...(o.against ? [path.resolve(String(o.against))] : [])], table = new Map();
for (const [i, file] of files.entries()) {
  for (const id of places) {
    const s = await open({ file, hash: `manual&cut&fresh&scene=${id}&scale=1`, w, h }), { page } = s, root_ = await s.browser.newBrowserCDPSession(); await boot(page); await page.evaluate((t) => __k.step(t, { dt: 1 / 30, draw: false }), Number(o.t ?? 4));
    const cpu = async () => (await root_.send('SystemInfo.getProcessInfo')).processInfo.filter((p) => p.type === 'GPU').reduce((n, p) => n + p.cpuTime * 1000, 0);
    for (const state of ['ink', 'colour']) {
      if (state === 'colour') { await page.evaluate(() => { __k.reveal('all'); return __k.step(2, { dt: 1 / 30, draw: false }); }); }
      // the first ones compile and fill caches; `world` paints only the first half of the picture
      const paint = (n, half) => page.evaluate(([n, half]) => { const { app } = __k, p = app.pipe, gl = p.gl, px = new Uint8Array(4), f = p.finish; if (half) p.finish = () => {}; try { for (let k = 0; k < n; k++) { app.draw(); if (half) p.lean.into(p.wash_, 4, 4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } } finally { if (half) delete p.finish; void f; } }, [n, half]);
      await paint(3, false); await paint(2, true); const c0 = await cpu(); await paint(N, false); const c1 = await cpu(); await paint(N, true); const c2 = await cpu(), all = (c1 - c0) / N, world = Math.min(all, (c2 - c1) / N), k = `${id} ${state}`; if (!table.has(k)) table.set(k, []); table.get(k)[i] = [all, world, all - world];
    }
    if (page.problems.length) console.log(`${path.basename(file)} ${id}: ${page.problems[0].slice(0, 200)}`); await s.close();
  }
}
const cell = (x) => x.toFixed(0).padStart(5), diff = (a, b) => `${((100 * (a - b)) / Math.max(1, b)).toFixed(0).padStart(4)} %`;
console.log(`software painting, processor ms per picture at ${w}x${h}` + (files[1] ? `   (this, against ${path.relative(process.cwd(), files[1])}, difference)` : ''));
for (const [k, [a, b]] of table) console.log(`${k.padEnd(18)} picture ${cell(a[0])}${b ? ` ${cell(b[0])} ${diff(a[0], b[0])}` : ''}   world ${cell(a[1])}${b ? ` ${cell(b[1])} ${diff(a[1], b[1])}` : ''}   print ${cell(a[2])}${b ? ` ${cell(b[2])} ${diff(a[2], b[2])}` : ''}`);
void fs;
