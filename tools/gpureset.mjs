#!/usr/bin/env node
// The lid closed and opened: throws the whole graphics process of the browser away in the middle of the game (a laptop that wakes up, a driver that starts
// again) and looks whether everything comes back: the picture, and every sign on the leaves, in the notebook and on the pause button.
//
//   node tools/gpureset.mjs file.html [--scenes a1s3,a2s3,a4s4-letter] [--out dir]
//
// For every place: a picture before and after with nothing open, with the bag open, with the notebook open. Exit code 1 when they differ too much or the console complains.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), file = path.resolve(o._[0] ?? 'dist/index.html'), out = path.resolve(o.out ?? '/tmp/gpureset'), scenes = String(o.scenes ?? 'a1s3,a2s3,a4s4-letter').split(',');
if (!process.env.KOTONOHA_SLOT) { const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }); process.exit(r.status ?? 1); }
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'); fs.mkdirSync(out, { recursive: true }); let bad = 0;
for (const scene of scenes) {
  const s = await open({ file, w: 1280, h: 720, manual: true, hash: `scene=${scene}&cut&fresh` }), { page } = s; await boot(page);
  const step = (sec) => page.evaluate((x) => __k.step(x, { dt: 1 / 30, draw: false }), sec), still = () => page.evaluate(() => { __k.app.frame(0, true); }), shot = async (n) => { await still(); await page.waitForTimeout(700); await still(); const f = path.join(out, `${scene}-${n}.png`); await page.screenshot({ path: f }); return f; };
  await step(6); await page.waitForTimeout(1500);
  for (const [name, key] of [['plain', null], ['bag', 'b'], ['notebook', 'n']]) {
    if (key) { await page.keyboard.press(key); await step(1.2); await page.waitForTimeout(1500); }
    const before = await shot(`${name}-1-before`), cdp = await s.browser.newBrowserCDPSession(); await cdp.send('Browser.crashGpuProcess').catch(() => {}); await cdp.detach().catch(() => {});
    let back = false; for (let i = 0; i < 60 && !back; i++) { await page.waitForTimeout(500); back = await page.evaluate(() => { const c = document.getElementById('view'), g = c.getContext('webgl2'); return !!g && !g.isContextLost(); }); }
    await page.waitForTimeout(1500); await step(0.05); const after = await shot(`${name}-2-after`);
    const [a, b] = await Promise.all([before, after].map((f) => sharp(f).removeAlpha().raw().toBuffer())); let sum = 0, far = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); sum += d; if (d > 60) far++; }
    const mean = sum / a.length, share = (100 * far) / a.length, ok = back && mean < 2.5 && share < 1; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  ${scene} ${name}: ${back ? 'the graphics came back' : 'NO GRAPHICS'}, mean difference ${mean.toFixed(2)} of 255, ${share.toFixed(2)} % of the picture differs strongly`);
    if (key) { await page.keyboard.press('Escape'); await step(1); await page.waitForTimeout(900); }
  }
  const said = page.problems.filter((p) => !/CONTEXT_LOST|context lost|GPU process|GPU stall/i.test(p)); if (said.length) { bad++; console.log(`FAIL  ${scene}: the console says ${said[0].slice(0, 300)}`); }
  await s.close();
}
console.log(bad ? `NOT RIGHT: ${bad}` : `everything comes back. Pictures: ${out}`); process.exit(bad ? 1 : 0);
