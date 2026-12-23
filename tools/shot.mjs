#!/usr/bin/env node
// Pictures of the game. Builds first, waits for a browser slot by itself, never runs the loop: only the frames you ask for are drawn.
//
//   node tools/shot.mjs --scene a1s1                              both states side by side -> shots/a1s1.png
//   node tools/shot.mjs --scene a1s1 --state colour --t 3         one picture, 3 seconds after the scene opened
//   node tools/shot.mjs --scene a1s1 --cam gate --size 1920x1080  another camera, full HD (default 1280x720)
//   node tools/shot.mjs --scene a1s1 --cam '{"yaw":60,"frame":[6,3.4]}'
//   node tools/shot.mjs --scene a1s1 --named 木,川                 only these words are named
//   node tools/shot.mjs --scene a1s1 --mood moonNight             or --mood '{"night":1,"snowfall":1}'
//   node tools/shot.mjs --scene a1s1 --at 3,-2 --yaw 90           put the player somewhere
//   node tools/shot.mjs --scene a1s1 --flags bell.rung,count=3    story flags before the scene is built
//   node tools/shot.mjs --scene a1s1 --click bell --t 1           walk there, use it, wait 1 s, picture
//   node tools/shot.mjs --scene a1s1 --flood 木 --strip 8 --every 0.4      film strip of a colour flood
//   node tools/shot.mjs --scene a1s1 --strip 6 --every 0.5        film strip of whatever moves
//   node tools/shot.mjs --script my.json                          [{ "scene": "a1s1", "state": "ink", "out": "a.png" }, ...] in one browser
//
//   --out file.png   --dpr 2   --spawn gate   --ui (show buttons and labels; hidden otherwise)   --eval "js run before the picture"
//   --crop x,y,w,h   cut out a detail   --zoom 2  enlarge it   --no-build   --file other.html   --spawnyaw
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args();
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
const jobs = o.script ? JSON.parse(fs.readFileSync(o.script, 'utf8')).map((j) => ({ ...o, script: undefined, ...j })) : [o];
let bad = 0, session = null, key = '';
const json = (v) => { if (typeof v !== 'string') return v; const s = v.trim(); return s.startsWith('{') || s.startsWith('[') ? JSON.parse(s) : s; };

for (const j of jobs) {
  if (!j.scene) { console.error('which scene? --scene a1s1'); process.exit(2); }
  const [w, h] = String(j.size ?? '1280x720').split('x').map(Number), dpr = Number(j.dpr ?? 1);
  const states = j.state ? [j.state] : j.named !== undefined || j.flood || j.strip || j.click ? ['as-is'] : ['ink', 'colour'];
  const parts = [];
  for (const state of states) {
    const hash = [`scene=${encodeURIComponent(j.scene)}`, 'cut', 'fresh', state !== 'as-is' ? `state=${state}` : '', j.spawn ? `spawn=${j.spawn}` : '', j.flags ? `flags=${encodeURIComponent(j.flags)}` : '', j.hash ?? ''].filter(Boolean).join('&');
    const k = [w, h, dpr, hash].join('|');
    if (key !== k) {
      if (session) await session.leave();
      session = await open({ browser: session?.browser, file: j.file ? path.resolve(j.file) : path.join(root, 'dist/index.html'), hash, w, h, dpr }); key = k;
      await boot(session.page);
    }
    const { page } = session;
    await page.evaluate(async (j) => {
      const k = window.__k, a = k.app;
      if (!j.ui) a.ui.style.visibility = 'hidden';
      if (j.named !== undefined) { k.reveal('none'); const l = String(j.named).split(',').filter(Boolean); for (const w of l) k.reveal(w, 1); }
      if (j.mood) k.mood(typeof j.mood === 'string' ? k.moods[j.mood] ?? (() => { throw new Error('no mood ' + j.mood); })() : j.mood);
      if (j.at) { const p = String(j.at).split(',').map(Number); a.player.place(p.length === 2 ? [p[0], p[1]] : p, j.yaw !== undefined ? (Number(j.yaw) * Math.PI) / 180 : undefined); }
      if (j.cam) k.shot(j.cam);
      if (j.click) for (const id of String(j.click).split(',')) await k.click(id);
      if (j.walk) await k.walk(String(j.walk).split(',').map(Number));
      if (j.flood) void a.ctx.name(j.flood, j.from ? String(j.from).split(',').map(Number) : undefined);
      if (j.eval) await (0, eval)(`(async () => { ${j.eval} })()`);
      const t = Number(j.t ?? 0.5); if (t > 0) await k.step(t, { dt: 1 / 30, draw: false });
    }, { ...j, cam: json(j.cam), mood: json(j.mood) });
    const n = Number(j.strip ?? 1), every = Number(j.every ?? 0.4);
    for (let i = 0; i < n; i++) {
      await page.evaluate(async ([s]) => { if (s > 0) await window.__k.step(s, { dt: 1 / 30, draw: false }); window.__k.draw(); }, [i ? every : 0]);
      parts.push(await page.screenshot({ type: 'png' }));
    }
  }
  // One file: side by side, or a grid for film strips.
  const out = path.resolve(j.out ?? path.join(root, 'shots', `${j.scene}${j.state ? '-' + j.state : ''}${typeof j.cam === 'string' && !j.cam.startsWith('{') ? '-' + j.cam : ''}${j.strip ? '-strip' : ''}.png`));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  let img;
  if (parts.length === 1) img = sharp(parts[0]);
  else {
    const cols = parts.length === 2 ? 2 : Math.ceil(Math.sqrt(parts.length)), k = j.full ? 1 : Math.min(1, 1920 / (cols * w * dpr)), tw = Math.round(w * dpr * k), th = Math.round(h * dpr * k), rows = Math.ceil(parts.length / cols);
    const tiles = await Promise.all(parts.map((p) => sharp(p).resize(tw, th).toBuffer()));
    img = sharp({ create: { width: cols * tw + (cols - 1) * 6, height: rows * th + (rows - 1) * 6, channels: 3, background: '#111' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * (tw + 6), top: Math.floor(i / cols) * (th + 6) })));
  }
  if (j.crop) { const [x, y, cw, ch] = String(j.crop).split(',').map(Number); img = sharp(await img.png().toBuffer()).extract({ left: x, top: y, width: cw, height: ch }); if (j.zoom) img = sharp(await img.png().toBuffer()).resize(Math.round(cw * Number(j.zoom)), null, { kernel: 'nearest' }); }
  await img.png().toFile(out);
  const p = await session.page.evaluate(() => window.__k.perf());
  console.log(`${out}  ${p.calls} draw calls, ${Math.round(p.triangles / 1000)}k triangles, built in ${Math.round(p.build.total)} ms`);
  if (session.page.problems.length) { bad = 1; console.error('PROBLEMS\n  ' + [...new Set(session.page.problems)].slice(0, 12).join('\n  ')); session.page.problems.length = 0; }
}
if (session) await session.close();
process.exit(bad);
