#!/usr/bin/env node
// The paper theatre without a browser.
//   node tools/theatre.mjs sheet [ids] [--t 0.4] [--awake] [--jaw 1] [--out f.png]     every puppet, as drawn
import { createRequire } from 'node:module';
import path from 'node:path';
import { args } from './chrome.mjs';
import { load } from '../test/_load.mjs';
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
const o = args(), cmd = o._[0] ?? 'sheet';
const T = await load('src/game/theatre/tool.ts');

if (cmd === 'sheet') {
  const ids = (o._[1] ?? T.ACTORS.join(',')).split(','), px = Number(o.px ?? 150), W = 3.1, H = 2.75, cols = Math.min(ids.length, Number(o.cols ?? 5)), rows = Math.ceil(ids.length / cols);
  let svg = '';
  ids.forEach((id, i) => {
    const c = new T.Cut(T.CAST[id]); c.show(); c.set(0, c.def.hover ?? 0, 0);
    if (o.awake) c.eye = 1; if (o.jaw) c.jaw = Number(o.jaw); if (o.joy) c.joy = 1; if (o.dir) c.dir = Number(o.dir); if (o.sleep) c.asleep = true; c.snap();
    const n = Math.round(Number(o.t ?? 0.4) * 60); for (let k = 0; k < n; k++) { if (o.walk) c.x += c.def.speed / 60; c.update(1 / 60); }
    if (o.walk) { c.x -= (c.def.speed * n) / 60; c.update(0); }
    const cx = (i % cols + 0.5) * W * px, base = (Math.floor(i / cols) + 1) * H * px - 0.2 * px, night = o.night;
    svg += `<rect x="${(i % cols) * W * px}" y="${Math.floor(i / cols) * H * px}" width="${W * px}" height="${H * px}" fill="${night ? '#22335e' : (i + Math.floor(i / cols)) & 1 ? '#f1e2bd' : '#f6eacb'}"/><line x1="${cx - 1.4 * px}" x2="${cx + 1.4 * px}" y1="${base}" y2="${base}" stroke="#a98a5c" stroke-width="2"/>`;
    svg += T.drawCuts([c], px, (x) => cx + x * px, (y) => base - y * px);
    svg += `<text x="${cx - 1.45 * px}" y="${base + 0.16 * px}" font-size="${0.13 * px}" font-family="sans-serif" fill="#7c5236">${id}</text>`;
  });
  const w = Math.round(cols * W * px), h = Math.round(rows * H * px), out = path.resolve(o.out ?? 'shots/cast.png');
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${svg}</svg>`)).png().toFile(out);
  console.log(out, `${w}x${h}`);
}
