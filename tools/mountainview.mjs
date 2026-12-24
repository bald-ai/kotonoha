#!/usr/bin/env node
// The mountain page of the notebook without a browser: src/ui/mountain/scroll.ts on a real canvas (@napi-rs/canvas), in a second. The signs come out of the brush of the game.
//
//   node tools/mountainview.mjs --out /tmp/m.png                     everything seen, everything in colour
//   … --at a2s4                she is there, on her way: nothing above it is painted     --dark a1d,a2d    detours she has passed    --ink a1s4   not over yet     --lit a1s1,a1s2   lanterns with their flame
//   … --name テレザ   her name at the end     --karel a1s4   he stands beside this lantern
//   … --tall                   the upright one     --scale 1.5       --box x,y,w,h (in units: a detail, larger)     --new a1s4     painted in ink although it is over (before it takes colour)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (n, d) => { const i = process.argv.indexOf('--' + n), v = process.argv[i + 1]; return i < 0 ? d : v === undefined || v.startsWith('--') ? true : v; }, list = (n) => String(arg(n, '')).split(',').filter(Boolean);
const { createCanvas } = createRequire('/opt/npm-tools/node_modules/')('@napi-rs/canvas'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-mountain-')); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
await esbuild.build({ stdin: { contents: "export * from './src/ui/mountain/scroll.ts'; export { placesAll, placeTitle } from './src/game/climb.ts'; export { InkWriter } from './src/ui/brush.ts';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: path.join(dir, 'm.mjs'), logLevel: 'error', absWorkingDir: root, define: { __DEV__: 'false', __BUILD__: '"view"', __RELEASE__: 'null' }, loader: { '.woff2': 'binary', '.svg': 'text', '.txt': 'text' } });
globalThis.document ??= { createElement: () => createCanvas(8, 8), getElementById: () => null }; globalThis.window ??= globalThis; globalThis.OffscreenCanvas ??= class { constructor(w, h) { return createCanvas(w, h); } };
const m = await import(pathToFileURL(path.join(dir, 'm.mjs')).href), l = arg('tall') ? m.TALL : m.WIDE, all = m.placesAll(), at = arg('at', 'a4s4'), end = all.findIndex((p) => p.id === at), dark = list('dark'), ink = list('ink'), lit = list('lit');
const places = all.slice(0, end + 1).filter((p) => !p.after || arg('detours') || dark.includes(p.id) || at === 'a4s4').map((p) => ({ id: p.id, title: p.key, sign: p.sign, act: p.act, detour: !!p.after, lamp: ['prologue'].includes(p.id) || p.act === 4 ? 'none' : lit.includes(p.id) || arg('lit') === true ? 'lit' : 'white', state: dark.includes(p.id) ? 'dark' : ink.includes(p.id) || (p.id === at && at !== 'a4s4') ? 'ink' : 'colour' }));
const s = Number(arg('scale', 1.5)), c = createCanvas(Math.round(l.w * s), Math.round(l.h * s)), g = c.getContext('2d');
const sign = (g2, ch, x, y, size, color, down) => { if (down && 'ー'.includes(ch)) { g2.save(); g2.translate(x, y); g2.rotate(Math.PI / 2); g2.scale(1, -1); g2.translate(-x, -y); } const w = new m.InkWriter(g2, ch, x - size / 2, y - size / 2, size, { color, seed: 3, weight: 1.15, hairs: false }); w.finish(); if (down && 'ー'.includes(ch)) g2.restore(); };
const t0 = performance.now(); let steps = 0, worst = 0, t1 = t0; for (const _ of m.paintScroll(g, l, { places, at, home: at, back: null, may: true }, s, sign, { wait: new Set(list('new')), ...(arg('name') ? { name: arg('name') } : {}) })) { const t = performance.now(); worst = Math.max(worst, t - t1); t1 = t; steps++; }
g.setTransform(s, 0, 0, s, 0, 0); for (const p of places) m.lamp(g, l, p.id, p.lamp); if (arg('karel')) { const [x, y] = m.knot(l, arg('karel')); m.karel(g, x - 17, y + 6, 1.05); } { const [x, y] = m.knot(l, at); m.walker(g, x + 29, y + 6, 1.25); }
let out = c; const box = arg('box'); if (box) { const [x, y, w, h] = String(box).split(',').map(Number), k = 1200 / w; out = createCanvas(1200, Math.round(h * k)); out.getContext('2d').drawImage(c, x * s, y * s, w * s, h * s, 0, 0, out.width, out.height); }
const f = path.resolve(String(arg('out', '/tmp/mountain.png'))); fs.writeFileSync(f, out.toBuffer('image/png')); console.log(`${f}  ${out.width}x${out.height}, painted in ${Math.round(performance.now() - t0)} ms, ${steps} pieces, the longest ${worst.toFixed(0)} ms`);
