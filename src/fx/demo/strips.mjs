#!/usr/bin/env node
// Film strips of jokes and magic, many per browser run, all on one sheet. Drives the scene src/scenes/_fx.ts.
//
//   node src/fx/demo/strips.mjs 山,川,木                       eight frames of each on the stone
//   node src/fx/demo/strips.mjs all --on her --n 6             every joke on the courier
//   node src/fx/demo/strips.mjs 岩,炎 --extra                  the five-second events
//   node src/fx/demo/strips.mjs "fx.puff([-6,1.4,.5])" --call --n 6 --every 0.08     any call
//   node src/fx/demo/strips.mjs --mix "花 ; 口@her ; 岩@extra ; fx.stamp([-6,1.7,.6],'木')" --n 5    all kinds in one short run (please: the browser slots are shared)
//   options: --on stone|tree|post|bowl|person|her  --state colour|ink  --n 8  --times 0.2,0.4  --tile 240  --view 600  --zoom 1.2  --mood moonNight  --out f.png  --no-build  --scene a1s2 --cam …
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from '../../../tools/chrome.mjs';
import { build, root } from '../../../tools/build.mjs';

const o = args(), file = path.join(root, 'dist/fx.html');
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build']) await build({ quiet: true, dev: true, out: file });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }); process.exit(r.status ?? 1);
}
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), V = Number(o.view ?? 560), T = Number(o.tile ?? 230);
const s = await open({ file, hash: `scene=fx&cut&fresh&state=${o.state ?? 'colour'}`, w: V, h: V }), { page } = s; let bad = 0;
const t0 = Date.now();
try {
  await boot(page); await page.evaluate(async (o) => { const k = window.__k; k.app.ui.style.visibility = 'hidden'; if (o.mood) k.mood(k.moods[o.mood] ?? JSON.parse(o.mood)); await k.step(0.4, { dt: 1 / 30, draw: false }); }, o);
  const things = String(o.on ?? 'stone').split(','), all = await page.evaluate((x) => (x ? window.__fx.extraList : window.__fx.gagList), !!o.extra);
  const what = o.call ? [o._.join(' ')] : o._[0] === 'all' ? all.slice(Number(o.from ?? 0), Number(o.to ?? 999)) : o._.join(',').split(',').filter(Boolean);
  const len = o.extra ? 5 : 2, n = Number(o.n ?? 8), times = o.times ? String(o.times).split(',').map(Number) : o.every ? Array.from({ length: n }, (_, i) => 0.02 + i * Number(o.every)) : Array.from({ length: n }, (_, i) => 0.12 + (i / (n - 1)) * (len - 0.24));
  const tiles = [], jobs = o.mix ? String(o.mix).split(' ; ').map((x) => { const q = x.trim(); if (q.startsWith('fx.')) return { w: q, on: 'stone', call: true }; const [w, on = 'stone'] = q.split('@'); return { w, on: on === 'extra' ? 'her' : on, extra: on === 'extra' }; }) : things.flatMap((on) => what.map((w) => ({ w, on, call: !!o.call, extra: !!o.extra })));
  for (const { w, on, call, extra } of jobs) {
    await page.evaluate(async ([w, on, o]) => { const k = window.__k, f = window.__fx; await k.step(0.3, { dt: 1 / 30, draw: false }); f.gags.stop(); f.fx.clear(); if (o.isExtra) { f.her().place([0, 0, 4], 0.3); f.cam('her', Number(o.zoom ?? 0.72), { look: [0.7, 1.1, 4] }); f.extra(w); } else { f.cam(on, Number(o.zoom ?? 1)); if (o.isCall) (0, eval)(`(({ fx, gags, her }) => { ${w} })`)(f); else f.fire(w, on); } }, [w, on, { ...o, isCall: !!call, isExtra: !!extra }]);
    let last = 0; const row = [], T1 = extra && !o.extra ? times.map((q) => 0.4 + (q - times[0]) * 2.4) : times;
    for (const t of T1) { await page.evaluate(async (dt) => { if (dt > 0) await window.__k.step(dt, { dt: 1 / 60, draw: false }); window.__k.draw(); }, t - last); last = t; row.push(await sharp(await page.screenshot({ type: 'png' })).resize(T, T).toBuffer()); }
    tiles.push({ row, name: `${w.slice(0, 60)} · ${on}` });
  }
  const W = times.length * T, R = tiles.length, lab = (t) => Buffer.from(`<svg width="${W}" height="22"><text x="5" y="16" font-family="sans-serif" font-size="15" fill="#b22">${t.replace(/[<&]/g, '')}</text></svg>`), out = path.resolve(o.out ?? path.join(root, 'shots/fx.png')); fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp({ create: { width: W, height: R * T, channels: 3, background: '#777' } }).composite(tiles.flatMap(({ row, name }, r) => [...row.map((input, i) => ({ input, left: i * T, top: r * T })), { input: lab(name), left: 0, top: r * T }])).png().toFile(out);
  const p = await page.evaluate(() => window.__k.perf()); console.log(`${out}  ${tiles.length} strips, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${p.calls} calls`);
} catch (e) { bad = 1; console.error(String(e.stack ?? e).slice(0, 2500)); }
if (page.problems.length) { bad = 1; console.error('PROBLEMS\n  ' + [...new Set(page.problems)].slice(0, 8).join('\n  ').slice(0, 3000)); }
await s.close(); process.exit(bad);
