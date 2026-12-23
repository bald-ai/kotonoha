#!/usr/bin/env node
// The art review sheet of a scene, the same one the art lead looks at (docs/ART.md, section 8).
//
//   node tools/review.mjs a1s1                       every shot of the scene -> shots/review-a1s1.png
//   node tools/review.mjs a1s1 --cams main,bridge    only these shots          --t 2  seconds to wait before each picture
//   node tools/review.mjs a2s1 --mood moonNight      another mood              --file dist.html --no-build  a build you made before
// Each row: white | colour | values (colour without its hues) | both at 240 px. The numbers under it:
//   paper = share of the white picture that is bare paper (aim at 45..65 %), dark = share of full ink (8..15 %), red / gold = share of pure red and gold in colour.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args(), scene = o._[0];
if (!scene) { console.error('which scene? node tools/review.mjs a1s1'); process.exit(2); }
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), pics = {}, file = o.file ? path.resolve(o.file) : path.join(root, 'dist/index.html');
let cams = o.cams ? String(o.cams).split(',') : null, bad = 0;
for (const state of ['ink', 'colour']) {
  const s = await open({ file, hash: `scene=${encodeURIComponent(scene)}&cut&fresh&state=${state}`, w: 1280, h: 720 });
  await boot(s.page);
  cams ??= (await s.page.evaluate(() => Object.keys(window.__k.app.ctx.def.shots))).slice(0, 8);
  for (const c of cams) {
    await s.page.evaluate(async ([c, mood, t]) => { const k = window.__k; k.app.ui.style.visibility = 'hidden'; if (mood) k.mood(k.moods[mood]); k.shot(c); await k.step(t, { dt: 1 / 30, draw: false }); k.shot(c); k.draw(); }, [c, state === 'colour' ? o.mood : null, Number(o.t ?? 1)]);
    pics[`${c}-${state}`] = await s.page.screenshot({ type: 'png' });
  }
  if (s.page.problems.length) { bad = 1; console.error('PROBLEMS\n  ' + [...new Set(s.page.problems)].slice(0, 8).join('\n  ')); }
  await s.close();
}
const W = 640, H = 360, T = 240, th = 135, G = 8, rowH = H + 26, width = W * 3 + T + G * 5, tiles = [], svg = [];
for (const [i, c] of cams.entries()) {
  const y = G + i * (rowH + G), f = (s) => pics[`${c}-${s}`], big = (s) => sharp(f(s)).resize(W, H, { kernel: 'lanczos3' }), small = (s) => sharp(f(s)).resize(T, th, { kernel: 'lanczos3' }).png().toBuffer();
  tiles.push({ input: await big('ink').png().toBuffer(), left: G, top: y }, { input: await big('colour').png().toBuffer(), left: G * 2 + W, top: y }, { input: await big('colour').greyscale().png().toBuffer(), left: G * 3 + W * 2, top: y }, { input: await small('ink'), left: G * 4 + W * 3, top: y }, { input: await small('colour'), left: G * 4 + W * 3, top: y + th + G });
  const px = (s) => sharp(f(s)).resize(320, 180).removeAlpha().raw().toBuffer(), a = await px('ink'), b = await px('colour'), n = a.length / 3; let paper = 0, dark = 0, red = 0, gold = 0;
  for (let k = 0; k < n; k++) { const l = (a[k * 3] * 0.3 + a[k * 3 + 1] * 0.59 + a[k * 3 + 2] * 0.11) / 255; if (l > 0.88) paper++; if (l < 0.36) dark++; const [R, S, B] = [b[k * 3], b[k * 3 + 1], b[k * 3 + 2]]; if (R > 150 && S < R * 0.36 && B < R * 0.4) red++; if (R > 185 && S > R * 0.62 && S < R * 0.88 && B < R * 0.55) gold++; }
  const pc = (v) => `${((v / n) * 100).toFixed(v / n < 0.02 ? 1 : 0)} %`, line = `${scene} · ${c}    paper ${pc(paper)}   dark ${pc(dark)}   red ${pc(red)}   gold ${pc(gold)}`;
  svg.push(`<text x="${G}" y="${y + H + 18}" font-family="sans-serif" font-size="15" fill="#eee">${line}</text>`); console.log(line);
}
const height = G + cams.length * (rowH + G), out = path.resolve(o.out ?? path.join(root, 'shots', `review-${scene}${o.mood ? '-' + o.mood : ''}.png`));
fs.mkdirSync(path.dirname(out), { recursive: true });
await sharp({ create: { width, height, channels: 3, background: '#1b1a1e' } }).composite([...tiles, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${svg.join('')}</svg>`), left: 0, top: 0 }]).png().toFile(out);
console.log(out);
process.exit(bad);
