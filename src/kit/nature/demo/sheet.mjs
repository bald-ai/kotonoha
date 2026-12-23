// Contact sheets of the nature kit. node src/kit/nature/demo/sheet.mjs --items pine,cherry@spring --seeds 1,2 --looks ink,day,night [--seasons autumn] [--w 640 --h 560] [--out /tmp/nature.png]
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { args, boot, open } from '../../../../tools/chrome.mjs'; import { build, root } from '../../../../tools/build.mjs';
const o = args(), me = fileURLToPath(import.meta.url);
if (!process.env.NATURE_SLOT) { if (!o['no-build']) await build({ quiet: true }); process.exit(spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, NATURE_SLOT: '1' } }).status ?? 1); }
const list = (k, d) => String(o[k] ?? d).split(','), w = Number(o.w ?? 640), h = Number(o.h ?? 560), looks = list('looks', 'ink,day,night'), sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), tiles = [];
for (const [item, own] of list('items', 'pine').map((x) => x.split('@'))) for (const season of own ? [own] : list('seasons', 'autumn')) for (const seed of list('seeds', '1')) {
  const s = await open({ hash: `scene=${o.scene ?? 'kit_nature'}&item=${item}&seed=${seed}&season=${season}&cut&fresh`, w, h });
  try { await boot(s.page); await s.page.evaluate(() => { window.__k.app.ui.style.visibility = 'hidden'; });
    for (const look of looks) { const t0 = Date.now(); await s.page.evaluate(async (look) => { const k = window.__k; k.reveal(look === 'ink' ? 'none' : 'all'); if (look === 'night') k.mood({ ...k.moods?.moonNight, night: 1, light: '#9dbbd6', shade: '#3d4a73', skyLow: '#3f6c8c', skyHigh: '#14233f', fog: '#2c4d6b', sunYaw: 35, sunPitch: 50 }); window.DROP?.drop(-1.9, 0.2); await k.step(window.DROP ? 1.7 : 0.4, { dt: 1 / 30, draw: false }); k.draw(); }, look); tiles.push(await s.page.screenshot({ type: 'png' })); }
    console.log(item, season, seed, JSON.stringify(await s.page.evaluate(() => ({ ...window.NATURE, calls: window.__k.perf().calls }))), s.page.problems.slice(0, 4).join(' | ').slice(0, 900));
  } catch (e) { console.log(item, 'FAILED', String(e).slice(0, 600), s.page.problems.slice(0, 4).join(' | ').slice(0, 1800)); }
  await s.close();
}
if (tiles.length) { const cols = Number(o.cols ?? looks.length), rows = Math.ceil(tiles.length / cols), out = path.resolve(o.out ?? '/tmp/nature.png'); await sharp({ create: { width: cols * w + (cols - 1) * 6, height: rows * h + (rows - 1) * 6, channels: 3, background: '#111' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * (w + 6), top: Math.floor(i / cols) * (h + 6) }))).png().toFile(out); console.log(out, `${cols * w}x${rows * h}`); }
