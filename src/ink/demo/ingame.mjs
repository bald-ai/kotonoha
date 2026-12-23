// Pictures of the ink example inside the real engine: tools/slot.sh node src/ink/demo/ingame.mjs <out dir>
import fs from 'node:fs';
import path from 'node:path';
import { boot, open } from '../../../tools/chrome.mjs';
const out = process.argv[2] ?? 'shots';
fs.mkdirSync(out, { recursive: true });
const { page, close } = await open({ hash: 'scene=ink&fresh', w: 1280, h: 720 });
const shot = async (name) => { fs.writeFileSync(path.join(out, name + '.png'), await page.screenshot()); console.log('wrote', name); };
try {
  await boot(page);
  await page.evaluate(() => __k.step(2.2, { dt: 1 / 30 })); await shot('g1');
  await page.evaluate(() => __k.step(2.5, { dt: 1 / 30 })); await shot('g2');
  // the writing moment, driven by holding the space bar
  await page.evaluate(() => { window.__p = __k.app.use(__k.app.ctx.items.get('write')); });
  await page.evaluate(() => __k.step(0.7)); await shot('g3');
  await page.keyboard.down(' ');
  await page.evaluate(() => __k.step(2.6)); await shot('g4');
  await page.evaluate(() => __k.step(2.3)); await page.keyboard.up(' ');
  await page.evaluate(() => __k.step(0.55)); await shot('g5');
  await page.evaluate(() => __k.step(0.75)); await shot('g6');
  await page.evaluate(() => __k.step(1.6)); await shot('g7');
  await page.evaluate(() => { window.__p = __k.app.use(__k.app.ctx.items.get('fuse')); });
  await page.evaluate(() => __k.step(0.46)); await shot('g8');
  await page.evaluate(() => __k.step(1.5)); await shot('g9');
  console.log(JSON.stringify(await page.evaluate(() => __k.perf())));
  console.log('problems', JSON.stringify(page.problems));
} finally { await close(); }
