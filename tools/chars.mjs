#!/usr/bin/env node
// Pose sheets and film strips of the characters (gallery scene _kit_chars).
//
//   node tools/chars.mjs sheet  fox  sit,sniff,sulk            one tile per pose   -> shots/chars/fox-sit,sniff,sulk.png
//   node tools/chars.mjs strip  fox  sneeze 10 0.12            ten frames, 0.12 s apart
//   node tools/chars.mjs small  courier,fox                    how it reads at 60 pixels
//   node tools/chars.mjs mixed  "cat:sit,loaf;night:stand"       different acts per character in one picture
//   options: --state ink|colour  --mood moonNight  --yaw 40  --tile 360  --zoom 1.2  --t 1.2  --out file.png  --no-build
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args(), [mode = 'sheet', who = 'fox', what = 'idle', n = '8', every = '0.12'] = o._;
const file = path.join(root, `dist/chars-${process.env.KOTONOHA_TAG ?? 'x'}.html`);
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build']) await build({ quiet: true, dev: true, out: file });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { CHROMIUM_WEBGL_RENDERER: 'lavapipe', ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), T = Number(o.tile ?? (mode === 'small' ? 200 : 400));
const s = await open({ file, hash: `scene=chars&cut&fresh&state=${o.state ?? 'ink'}`, w: T, h: T }), { page } = s;
let bad = 0;
try {
  await boot(page);
  const jobs = mode === 'strip' ? Array.from({ length: Number(n) }, (_, i) => ({ act: what, t: i * Number(every), name: `${(i * Number(every)).toFixed(2)}` })) : what.split(',').map((w) => { const [act, t] = w.split('@'); return { act, t: t === undefined ? Number(o.t ?? 1.2) : Number(t), name: w }; });
  const tiles = [], one = (w) => { const [act, t] = w.split('@'); return { act, t: t === undefined ? Number(o.t ?? 1.2) : Number(t), name: w }; };
  let last = null;
  const list = mode === 'mixed' ? who.split(';').flatMap((q) => { const [c, a] = q.split(':'); return a.split(',').map((w) => [c, one(w)]); }) : who.split(',').flatMap((c) => jobs.map((j) => [c, j]));
  for (const [c, j] of list) {
    const again = mode !== 'strip' || !last;
    await page.evaluate(async ([c, j, o, again, step, mode]) => {
      const k = window.__k; k.app.ui.style.visibility = 'hidden';
      if (o.mood) k.mood(k.moods?.[o.mood] ?? JSON.parse(o.mood));
      if (again) await window.__chars.stage(c, j.act, { yaw: Number(o.yaw ?? 35), zoom: Number(o.zoom ?? 1), pitch: Number(o.pitch ?? 14), small: mode === 'small', face: o.face });
      const t = again ? j.t : step; if (t > 0) await k.step(t, { dt: 1 / 60, draw: false });
      k.draw();
    }, [c, j, o, again, Number(every), mode]);
    last = j;
    tiles.push([await page.screenshot({ type: 'png' }), `${who.includes(',') || mode === 'mixed' ? c + ' ' : ''}${j.name}`]);
  }
  const cols = Number(o.cols ?? Math.min(tiles.length, Math.max(1, Math.round(Math.sqrt(tiles.length * 1.7))))), rows = Math.ceil(tiles.length / cols);
  const label = (t) => Buffer.from(`<svg width="${T}" height="24"><text x="6" y="17" font-family="sans-serif" font-size="14" fill="#a33">${t.replace(/[<&]/g, '')}</text></svg>`);
  const out = path.resolve(o.out ?? path.join(root, 'shots/chars', `${mode === 'mixed' ? 'mixed' : who}-${mode}-${what}.png`));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: '#777' } })
    .composite(tiles.flatMap(([input, name], i) => [{ input, left: (i % cols) * T, top: Math.floor(i / cols) * T }, { input: label(name), left: (i % cols) * T, top: Math.floor(i / cols) * T }])).png().toFile(out);
  const p = await page.evaluate(() => window.__k.perf());
  console.log(out, `${p.calls} calls ${p.triangles} tris`);
} catch (e) { bad = 1; console.error(String(e.stack ?? e).slice(0, 1500)); }
if (page.problems.length) { bad = 1; console.error('PROBLEMS\n  ' + [...new Set(page.problems)].slice(0, 8).join('\n  ').slice(0, 2500)); }
await s.close(); process.exit(bad);
