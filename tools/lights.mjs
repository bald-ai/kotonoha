#!/usr/bin/env node
// The fourteen lights in true pictures, one process for all of them (docs/design/fourteen-lights.md). The real game in Node on Mesa like tools/photo.mjs, from a climb
// in which everything is solved (test/saves-whole-1/a4s1.json), walking from place to place.
//
//   node tools/lights.mjs                      a sheet of all fourteen, in colour, each with a part of the picture three times as large -> /tmp/lights/all.png
//   node tools/lights.mjs a1s1,a2s2 --ink      these two, in colour and in ink
//   node tools/lights.mjs a1s1 --find          … then it is touched: a film strip of what happens (--film 14 --every 0.35), and the picture afterwards
//   --lit a1s1,a1s2 | all     lights that burn already        --cam name  --at x,z   another picture        --size 1280x720   --out f.png   --bright: always at its brightest
//   --near: the pointer comes near it before the picture      --cams a,b,c  several shots of one place
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.env.KOTONOHA_PHOTO) {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_PHOTO: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.photo.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.photo.slot' } });
  process.exit(r.status ?? 1);
}
process.env.LP_NUM_THREADS ??= '1'; try { os.setPriority(10); } catch { /* fine */ }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), o = {}, rest = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else rest.push(argv[i]);
/** From which picture she sees it: the shot, and where she stands. */
const VIEW = {
  a1s1: ['play', [12.3, 5.2]], a1s2: ['main', null], a1s3: ['top', null], a1s4: ['walk', [9.8, 7.6]], a1s5: ['near', null], a2s1: ['main', null], a2s2: ['moonpool', null], a2s3: ['main', null], a2s4: ['nests', null], a2f: ['tube', null],
  a3s1: ['east', null], a3s2: ['lower', null], a3s3: ['walk', [-13.4, -5]], a3s4: ['walk', [6.4, 4.4]],
};
const ids = rest[0] ? rest[0].split(',') : Object.keys(VIEW), [W, H] = String(o.size ?? '1280x720').split('x').map(Number), t0 = Date.now(), log = console.log;
const tools = createRequire('/opt/npm-tools/node_modules/'), sharp = tools('sharp'), { createCanvas, Path2D } = tools('@napi-rs/canvas');
const { world } = await import(pathToFileURL(path.join(root, 'test/_stage.mjs')).href), { mesa } = await import('./mesa.mjs'), { allScenes, glslMin } = await import('./build.mjs'), { workerPlugin } = await import('./worker-plugin.mjs'), esbuild = await import('esbuild');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-lights-')), file = path.join(dir, 'game.mjs'); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
await esbuild.build({ entryPoints: [path.join(root, 'test/_dry-entry.ts')], outfile: file, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin, allScenes(ids), ...(glslMin ? [glslMin] : [])], alias: { three: path.join(root, 'node_modules/three/build/three.core.js') }, loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text', '.json': 'json' }, define: { __DEV__: 'false', __BUILD__: '"photo"', __RELEASE__: 'null' } });
await esbuild.stop();
const saved = Object.entries(JSON.parse(fs.readFileSync(path.resolve(root, String(o.load ?? 'test/saves-whole-1/a4s1.json')), 'utf8'))).map(([k, v]) => { const s = JSON.parse(v); if (!s?.flags) return [k, v]; for (const p of (o.lit === 'all' ? Object.keys(VIEW) : String(o.lit ?? '').split(',').filter(Boolean))) s.flags[`flame.${p}`] = true; s.flags['told.lamp.first'] = true; return [k, JSON.stringify(s)]; });
const at = world({ hash: `scene=${ids[0]}&manual&cut`, w: W, h: H, saved: new Map(saved) }), problems = [];
{ const proto = Object.getPrototypeOf(at.canvas); globalThis.Path2D = Path2D;
  proto.getContext = function (kind) { if (kind === 'webgl2') return (this.gl ??= mesa(this)); if (!this.real || this.real.width !== this.width || this.real.height !== this.height) { this.real = createCanvas(Math.max(1, this.width), Math.max(1, this.height)); const c = this.real.getContext('2d'), draw = c.drawImage.bind(c); c.drawImage = (s, ...a) => draw(s?.real ?? s, ...a); } return this.real.getContext('2d'); }; }
{ const still = performance.now(); Object.defineProperty(performance, 'now', { value: () => still, configurable: true, writable: true }); }
const said = (x) => (x instanceof Error ? x.stack.split('\n').slice(0, 5).join('\n') : typeof x === 'string' ? x : JSON.stringify(x)); for (const k of ['error', 'warn']) console[k] = (...a) => problems.push(`${k}: ${a.map(said).join(' ')}`); process.on('unhandledRejection', (e) => problems.push('uncaught: ' + said(e)));
const m = await import(pathToFileURL(file).href), { app, game, ready } = m.begin(at.canvas, at.ui); let up = false; ready.then(() => { up = true; }, (e) => { up = true; problems.push('start-up: ' + said(e)); });
const pump = async (done, max = 20000) => { for (let t = 0; !done() && t < max; t++) { app.frame(1 / 30, false); await at.settle(0); } }; await pump(() => up);
const step = (s) => app.step(s, { dt: 1 / 30, draw: false }), flame = () => app.state().game?.flame, point = (x, y) => ({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0 }), move = (x, y) => at.fire(at.canvas, 'pointermove', point(x, y));
const snap = () => { app.draw(); app.draw(); const p = at.canvas.gl.picture(); return sharp(p.data, { raw: { width: p.width, height: p.height, channels: 3 } }).png().toBuffer(); };
const text = (s, w, h = 24) => Buffer.from(`<svg width="${w}" height="${h}"><text x="8" y="17" font-family="sans-serif" font-size="14" fill="#ff3b30" stroke="#fff" stroke-width="3" paint-order="stroke">${s.replace(/[<&]/g, ' ')}</text></svg>`);
const tiles = [], small = Math.round((o.find ? 480 : 620)), sh = Math.round((small * H) / W);
/** The whole picture, and beside it the part round the light, three times as large. */
const pair = async (name) => { const f = flame(), png = await snap(), cw = Math.round(W / 4), ch = Math.round(H / 4), x = Math.max(0, Math.min(W - cw, Math.round((f?.x ?? W / 2) - cw / 2))), y = Math.max(0, Math.min(H - ch, Math.round((f?.y ?? H / 2) - ch / 2)));
  tiles.push([await sharp(png).resize(small, sh).png().toBuffer(), name], [await sharp(png).extract({ left: x, top: y, width: cw, height: ch }).resize(small, sh).png().toBuffer(), `${f?.mode ?? 'none'}  ${f ? `${f.x}, ${f.y}` : ''}`]); return png; };
for (const id of ids) {
  if (app.ctx?.id !== id) { void game.visit(id); await pump(() => app.ctx?.id === id && !app.input.holds?.('scene'), 6000); }
  await step(3); const [cam, spot] = VIEW[id] ?? ['main', null], her = o.at ? String(o.at).split(',').map(Number) : o.cam === 'as-is' ? null : spot, ctx = app.ctx;
  if (her) { const v = [her[0], ctx.nav.height(her[0], her[1], 0, 9), her[1]]; app.player.stop(); app.player.place(Number.isNaN(v[1]) ? [her[0], app.player.pos.y, her[1]] : v, app.player.yaw); }
  for (const c of o.cams ? String(o.cams).split(',') : [o.cam ?? cam]) {
    if (c !== 'as-is') app.cam.cut(c.startsWith?.('{') ? JSON.parse(c) : c); await step(1.5); const f = game.stage?.light; if (f) { f.t = 0.42; await step(1 / 30); } if (o.near) { const q = flame(); await move(q.x + 30, q.y - 20); await step(1.2); }
    const L = `${id} · ${typeof c === 'string' ? c : 'own'}`; await pair(L); log(`${id} ${JSON.stringify(flame())} ${app.pipe.lean.calls} calls`);
    if (o.ink) { const keep = [ctx.reveal.a.slice(), ctx.reveal.b.slice()]; ctx.reveal.all(false); if (f) f.t = 0.42; await step(1 / 30); await pair(`${L} · ink`); ctx.reveal.a.set(keep[0]); ctx.reveal.b.set(keep[1]); await step(1 / 30); }
  }
  if (o.find) { const f = flame(); await move(f.x, f.y); await step(1 / 30); for (const t of ['pointerdown', 'pointerup']) at.fire(at.canvas, t, point(f.x, f.y)); await step(1 / 30); if (flame().mode === 'hides') void game.stage.light.find(); /* (II-2 does not come for a click) */ await move(W * 0.02, H * 0.5); const n = Number(o.film ?? 12), e = Number(o.every ?? 0.4); for (let i = 0; i < n; i++) { await step(e); const q = flame(), png = await snap(), cw = Math.round(W / 2), ch = Math.round(H / 2), x = Math.max(0, Math.min(W - cw, Math.round(q.x - cw / 2))), y = Math.max(0, Math.min(H - ch, Math.round(q.y - ch / 2))); tiles.push([await sharp(png).extract({ left: x, top: y, width: cw, height: ch }).resize(small, sh).png().toBuffer(), `${((i + 1) * e).toFixed(2)} s ${q.mode}`]); } await step(1.5); await pair(`${id} afterwards`); }
}
const cols = Number(o.cols ?? 4), rows = Math.ceil(tiles.length / cols), out = path.resolve(String(o.out ?? '/tmp/lights/all.png')); fs.mkdirSync(path.dirname(out), { recursive: true });
await sharp({ create: { width: cols * (small + 4), height: rows * (sh + 4), channels: 3, background: '#111' } }).composite(tiles.flatMap(([png, name], i) => { const left = (i % cols) * (small + 4), top = Math.floor(i / cols) * (sh + 4); return [{ input: png, left, top }, { input: text(name, small), left, top }]; })).png().toFile(out);
log(`${out}  ${tiles.length} pictures in ${Math.round((Date.now() - t0) / 1000)} s`); if (problems.length) log('PROBLEMS\n  ' + [...new Set(problems)].slice(0, 12).join('\n  ')); process.exit(0);
