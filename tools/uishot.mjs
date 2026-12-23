// Photographs the interface without the game (src/ui/demo/lab.ts): every page, any size, over any picture.
//   tools/slot.sh node tools/uishot.mjs materials --out /tmp/x.png [--w 1280 --h 720 --dpr 1 --bg /abs/picture.png --night --touch --steps "js; js"]
import path from 'node:path';
import { build, root } from './build.mjs';
import { args } from './chrome.mjs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const a = args(), pages = a._.length ? a._ : ['materials'], w = +(a.w ?? 1280), h = +(a.h ?? 720), dpr = +(a.dpr ?? 1);
const html = path.resolve(a.html ?? `/tmp/uilab.${process.pid}.html`);
if (!a.html) await build({ dev: true, quiet: true, entry: path.join(root, 'src/ui/demo/lab.ts'), out: html });
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const b = await chromium.launch({ headless: true, args: ['--allow-file-access-from-files', '--no-first-run', '--disable-background-networking'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: !!a.touch, reducedMotion: a.still ? 'reduce' : 'no-preference' });
for (const p of pages) {
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() !== 'debug') console.log(`${p}: ${m.type()}: ${m.text()}`); }); page.on('pageerror', (e) => console.log(`${p}: ERROR ${e.stack ?? e.message}`));
  const bg = a.bg ? `&bg=${encodeURIComponent(pathToFileURL(path.resolve(a.bg)).href)}` : '';
  await page.goto(`${pathToFileURL(html).href}#page=${p}${bg}${a.night ? '&night=1' : ''}${a.hash ? '&' + a.hash : ''}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await page.waitForTimeout(+(a.wait ?? 900));
  if (a.js) { await page.evaluate(a.js); await page.waitForTimeout(+(a.wait2 ?? 700)); }
  if (a.hover) { await page.hover(a.hover); await page.waitForTimeout(400); }
  if (a.click) for (const sel of a.click.split(';;')) { await page.click(sel.trim()); await page.waitForTimeout(+(a.wait2 ?? 700)); }
  const out = pages.length > 1 ? (a.out ?? '/tmp/ui-%.png').replace('%', p) : (a.out ?? `/tmp/ui-${p}.png`);
  await page.screenshot({ path: out }); console.log(out);
  await page.close();
}
await b.close();
