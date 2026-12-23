// One headless Chrome with the game loaded, for shot.mjs, perf.mjs and bots.
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

function playwright() {
  for (const base of ['/opt/npm-tools/node_modules/', path.resolve('node_modules') + '/', ...(process.env.NODE_PATH ?? '').split(':').filter(Boolean).map((p) => p + '/')]) {
    for (const name of ['playwright', 'playwright-core']) { try { return createRequire(base)(name); } catch { /* try the next place */ } }
  }
  throw new Error('playwright not found');
}

/**
 * opens dist/index.html (or `file`) with the given address switches.
 * manual: no loop, only __k.step() moves time. Collects console errors in page.problems.
 */
export async function open({ file = 'dist/index.html', hash = '', w = 1280, h = 720, dpr = 1, manual = true, args = [], offline = true, touch = false, init, browser: shared } = {}) {
  const f = path.resolve(file);
  if (!fs.existsSync(f)) throw new Error(`${f} does not exist: run node tools/build.mjs first`);
  const { chromium } = playwright();
  // `browser`: a session that is still open; a new page in it saves the start of Chrome and most of the shader compiling
  const browser = shared ?? await chromium.launch({ headless: true, args: ['--disable-extensions', '--disable-background-networking', '--no-first-run', ...args] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline, hasTouch: touch });
  const page = await ctx.newPage();
  page.problems = [];
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push(m.text()); else if (m.type() === 'warning' && !/GPU stall|swiftshader|software WebGL/i.test(m.text())) page.problems.push('warning: ' + m.text()); });
  page.on('pageerror', (e) => page.problems.push('uncaught: ' + (e.stack ?? e.message)));
  if (init) await page.addInitScript(init);
  const all = [manual ? 'manual' : '', hash].filter(Boolean).join('&');
  await page.goto(pathToFileURL(f).href + '#' + all, { timeout: 180000 }); // thirty seconds are not enough when twenty people share two cores
  return { browser, ctx, page, leave: () => ctx.close(), close: () => browser.close() };
}

/** Boots in manual mode: turns the crank until the first scene is on stage. */
export async function boot(page, limit = 240000) {
  await page.waitForFunction(() => window.__k, null, { timeout: limit });
  await page.evaluate(async (limit) => {
    const k = window.__k; let done = false, err = null;
    k.ready.then(() => { done = true; }, (e) => { done = true; err = e; });
    const t0 = performance.now();
    while (!done) { if (k.app.params.manual) k.app.frame(1 / 30, false); await new Promise((r) => setTimeout(r, 0)); if (performance.now() - t0 > limit) throw new Error('the game did not start: ' + JSON.stringify(k.state())); }
    if (err) throw err;
    if (k.app.params.manual) k.app.frame(1 / 30, true); // the canvas takes clicks from its first picture on
  }, limit);
}
export const args = (argv = process.argv.slice(2)) => {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (!a.startsWith('--')) { o._.push(a); continue; } const k = a.slice(2), n = argv[i + 1]; if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; } }
  return o;
};
