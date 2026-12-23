#!/usr/bin/env node
// The lid closed and opened: throws the whole graphics process of the browser away in the middle of the game (a laptop that wakes up, a driver that starts
// again) and looks whether everything comes back: the picture, and every sign on the leaves, in the notebook and on the pause button.
//
//   node tools/gpureset.mjs file.html [--scenes a2s3,a2s3:bag,a2s3:book,a3s4+colour,a4s4-letter] [--out dir]
//
// For every entry a picture before and after. Exit code 1 when they differ or the console complains.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), file = path.resolve(o._[0] ?? 'dist/index.html'), out = path.resolve(o.out ?? '/tmp/gpureset'), scenes = String(o.scenes ?? 'a2s3:bag,a2s3:book,a2s1+colour,a3s2+colour,a3s4+colour,a4s4-letter').split(',');
if (!process.env.KOTONOHA_SLOT) { const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }); process.exit(r.status ?? 1); }
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'); fs.mkdirSync(out, { recursive: true }); let bad = 0;
for (const job of scenes) { // "a2s3" = nothing open; "a2s3:bag", "a2s3:book" = with that open; "a3s4+colour" = everything named
  const [place, what] = job.split(':'), [scene, state] = place.split('+'), name = job.replace(/[:+]/g, '-');
  const s = await open({ file, w: 1280, h: 720, manual: true, hash: `scene=${scene}&cut&fresh${state ? `&state=${state}` : ''}` }), { page } = s; // a browser of its own: after a second reset Chrome gives no graphics to the page any more
  try {
    await boot(page); const step = (sec) => page.evaluate((x) => __k.step(x, { dt: 1 / 30, draw: false }), sec), still = () => page.evaluate(() => { __k.app.frame(0, true); });
    const shot = async (n) => { await still(); await page.waitForTimeout(700); await still(); const f = path.join(out, `${name}-${n}.png`); await page.screenshot({ path: f }); return f; };
    await step(6); await page.waitForTimeout(1200); if (what) { await page.click(`[data-k="${what}"]`); await step(1.5); await page.waitForTimeout(1800); }
    const before = await shot('1-before'), cdp = await s.browser.newBrowserCDPSession(); await cdp.send('Browser.crashGpuProcess').catch(() => {}); await cdp.detach().catch(() => {});
    let back = false; for (let i = 0; i < 60 && !back; i++) { await page.waitForTimeout(500); back = await page.evaluate(() => { const g = document.getElementById('view').getContext('webgl2'); return !!g && !g.isContextLost(); }); }
    await page.waitForTimeout(1500); const after = await shot('2-after');
    const [x, y] = await Promise.all([before, after].map((f) => sharp(f).removeAlpha().raw().toBuffer())); let sum = 0, far = 0; for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); sum += d; if (d > 60) far++; }
    const mean = sum / x.length, share = (100 * far) / x.length, ok = back && mean < 2 && share < 0.6; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  ${job}: ${back ? 'the graphics came back' : 'NO GRAPHICS'}, mean difference ${mean.toFixed(3)} of 255, ${share.toFixed(3)} % of the picture differs strongly`);
    const said = page.problems.filter((p) => !/CONTEXT_LOST|context lost|GPU process|GPU stall/i.test(p)); if (said.length) { bad++; console.log(`FAIL  ${job}: the console says ${said[0].slice(0, 300)}`); }
  } catch (e) { bad++; console.log(`FAIL  ${job}: ${e.message.split('\n')[0]}`); }
  await s.close();
}
console.log(bad ? `NOT RIGHT: ${bad}` : `everything comes back. Pictures: ${out}`); process.exit(bad ? 1 : 0);
