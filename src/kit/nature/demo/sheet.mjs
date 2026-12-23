// Contact sheets of the nature kit, all from one browser.
//   node src/kit/nature/demo/sheet.mjs --items all --cols 9 --out /tmp/all.png     everything
//   node src/kit/nature/demo/sheet.mjs --items pine,cherry@spring --seeds 1,2 --looks ink,day,night [--seasons autumn] [--w 480 --h 380] [--cols 4] [--t 0.4] [--out /tmp/nature.png] [--no-build]
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { args, boot, open } from '../../../../tools/chrome.mjs'; import { build, root } from '../../../../tools/build.mjs';
const o = args(), me = fileURLToPath(import.meta.url), page = path.join(root, 'dist/nature.html');
if (!process.env.NATURE_SLOT) { if (!o['no-build']) await build({ quiet: true, out: page }); process.exit(spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, NATURE_SLOT: '1' } }).status ?? 1); }
const list = (k, d) => String(o[k] ?? d).split(','), w = Number(o.w ?? 480), h = Number(o.h ?? 380), looks = list('looks', 'ink,day,night'), sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), tiles = [];
const jobs = list('items', 'pine').map((x) => x.split('@')).flatMap(([item, own]) => (own ? [own] : list('seasons', 'autumn')).flatMap((season) => list('seeds', '1').map((seed) => ({ item, season, seed: Number(seed) }))));
if (o.items === 'all') jobs.splice(0, jobs.length, ...'pine pineArm ki hayashi mori maple mapleGold cedar fir@winter bamboo@summer willow@summer cherry@spring plum@winter persimmon@winter pine@winter rocks grass wood river falls pool yama air@summer terraces'.split(' ').map((x) => { const [item, season = 'autumn'] = x.split('@'); return { item, season, seed: 1 }; }));
const s = await open({ file: page, hash: 'scene=kit_nature&item=rocks&cut&fresh', w, h });
try {
  await boot(s.page); await s.page.evaluate(() => { window.__k.app.ui.style.visibility = 'hidden'; });
  for (const j of jobs) {
    const info = await s.page.evaluate(async (j) => { window.NATURE_ITEM = j; const k = window.__k; k.flag('x'); await k.goto('kit_nature'); k.shot(window.NATURE_SHOT); return { ...window.NATURE, build: k.perf().build }; }, j);
    for (const look of looks) {
      await s.page.evaluate(async ([look, season, t]) => { const k = window.__k, M = k.moods ?? {}, base = { leaves: 0, petals: 0, snowfall: 0, fogNear: 60, fogFar: 200, snow: season === 'winter' ? 0.9 : 0 }; k.reveal(look === 'ink' ? 'none' : 'all'); k.mood({ ...(look === 'night' ? M.moonNight : M.autumnDay), ...base }); window.DROP?.drop(-1.9, 0.2); await k.step(window.DROP ? 1.7 : Number(t), { dt: 1 / 30, draw: false }); k.draw(); }, [look, j.season, o.t ?? 0.4]);
      tiles.push(await s.page.screenshot({ type: 'png' }));
    }
    const calls = await s.page.evaluate(() => { delete window.DROP; return window.__k.perf().calls; });
    console.log(j.item.padEnd(10), j.season, j.seed, `tris ${info.tris} (solid ${info.solid}, leaves ${info.leaf}, strokes ${info.ink}, needles ${info.needle})`, `calls ${calls}`);
  }
} catch (e) { console.log('FAILED', String(e).slice(0, 900)); }
if (s.page.problems.length) console.log('PROBLEMS', s.page.problems.slice(0, 5).join(' | ').slice(0, 1600));
await s.close();
if (tiles.length) { const cols = Number(o.cols ?? looks.length), rows = Math.ceil(tiles.length / cols), out = path.resolve(o.out ?? '/tmp/nature.png'); await sharp({ create: { width: cols * w + (cols - 1) * 6, height: rows * h + (rows - 1) * 6, channels: 3, background: '#111' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * (w + 6), top: Math.floor(i / cols) * (h + 6) }))).png().toFile(out); console.log(out, `${cols * w}x${rows * h}`); }
