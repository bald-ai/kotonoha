// node src/ink/demo/shoot.mjs <entry.ts> <out dir> '<js expression returning {name: dataUrl}>'   (run through tools/slot.sh)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/opt/npm-tools/node_modules/playwright/package.json');
const { chromium } = require('playwright');
const [entry, outDir, expr] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const js = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', define: { __DEV__: 'true', __BUILD__: '"lab"' } });
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#efe6d2"><canvas id="view"></canvas><script>${js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`;
const file = path.join(outDir, 'lab.html');
fs.writeFileSync(file, html);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  page.on('console', (m) => console.log('[page]', m.text().slice(0, 1500)));
  page.on('pageerror', (e) => console.log('[error]', String(e).slice(0, 1500)));
  await page.goto('file://' + file);
  const t = Date.now();
  const res = await page.evaluate(expr);
  console.log('ms', Date.now() - t);
  for (const [k, v] of Object.entries(res ?? {})) {
    if (typeof v === 'string' && v.startsWith('data:image/png')) { fs.writeFileSync(path.join(outDir, k + '.png'), Buffer.from(v.split(',')[1], 'base64')); console.log('wrote', path.join(outDir, k + '.png')); }
    else console.log(k, JSON.stringify(v));
  }
} finally { await browser.close(); }
