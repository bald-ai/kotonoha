#!/usr/bin/env node
// Film strips with the REAL look (paper, ink lines, washes, snow, moonlight) without a browser and without a slot: the playground runs in Node, its shaders on Mesa
// (tools/mesa.mjs, the way tools/photo.mjs does it). About 5 s to start and a quarter of a second a picture, low priority.
//
//   node src/fx/demo/film.mjs 花,夜,雷                               eight frames of each on the stone
//   node src/fx/demo/film.mjs "花 ; 口@her ; 岩@extra ; fx.stamp([-6,1.7,.6],'木')"     signs @stone|tree|post|bowl|person|child|her, five-second events, any call of the magic
//   options: --n 8  --times 0.2,0.4  --every 0.08  --view 300  --zoom 1.2  --state ink|colour|half  --mood moonNight  --cols 1  --out /tmp/fx/film.png  --look x,y,z --frame 6
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.env.LP_NUM_THREADS ??= '1'; try { os.setPriority(12); } catch { /* fine */ }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), o = {}, rest = [], argv = process.argv.slice(2), at_ = (p) => import(pathToFileURL(path.join(root, p)).href);
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else rest.push(argv[i]);
const tools = createRequire('/opt/npm-tools/node_modules/'), sharp = tools('sharp'), { createCanvas, Path2D } = tools('@napi-rs/canvas'), V = Number(o.view ?? 300), t0 = performance.now(), problems = [];
const { world } = await at_('test/_stage.mjs'), { mesa } = await at_('tools/mesa.mjs'), { allScenes } = await at_('tools/build.mjs'), { workerPlugin } = await at_('tools/worker-plugin.mjs'), esbuild = await import('esbuild');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-film-')), file = path.join(dir, 'game.mjs'); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
await esbuild.build({ entryPoints: [path.join(root, 'test/_dry-entry.ts')], outfile: file, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin, allScenes(['_fx'])], alias: { three: path.join(root, 'node_modules/three/build/three.core.js') }, loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text', '.json': 'json' }, define: { __DEV__: 'false', __BUILD__: '"film"', __RELEASE__: 'null' } });
await esbuild.stop();
const at = world({ hash: `scene=fx&manual&cut&fresh&state=${o.state ?? 'colour'}`, w: V, h: V }); globalThis.Path2D = Path2D;
Object.getPrototypeOf(at.canvas).getContext = function (kind) { if (kind === 'webgl2') return (this.gl ??= mesa(this)); if (!this.real || this.real.width !== this.width || this.real.height !== this.height) { this.real = createCanvas(Math.max(1, this.width), Math.max(1, this.height)); const c = this.real.getContext('2d'), draw = c.drawImage.bind(c); c.drawImage = (s, ...a) => draw(s?.real ?? s, ...a); } return this.real.getContext('2d'); };
const said = (x) => (x instanceof Error ? x.stack.split('\n').slice(0, 4).join('\n') : typeof x === 'string' ? x : JSON.stringify(x)), log = console.log; for (const k of ['error', 'warn']) console[k] = (...a) => problems.push(`${k}: ${a.map(said).join(' ')}`); process.on('unhandledRejection', (e) => problems.push('uncaught: ' + said(e)));
const { app, ready } = (await import(pathToFileURL(file).href)).begin(at.canvas, at.ui); let up = false; ready.then(() => { up = true; }, (e) => { up = true; problems.push('start-up: ' + said(e)); });
for (let t = 0; !up && t < 20000; t++) { app.frame(1 / 30, false); await at.settle(0); }
const f = globalThis.window.__fx, { MOODS } = await at_('test/_load.mjs').then((m) => m.load('src/core/mood.ts')); if (o.mood) app.mood.set(MOODS[o.mood] ?? JSON.parse(o.mood)); if (o.state === 'half') app.ctx.reveal.all(false);
const step = async (s) => { for (let q = s; q > 1e-6; q -= 1 / 60) app.frame(Math.min(q, 1 / 60), false); await at.settle(0); }; await step(0.6);
const many = String(rest.join(' ')).split(/\s;\s/), jobs = many.flatMap((x) => { const q = x.trim(); if (/^(fx|gags|her|app|const|let)\b/.test(q)) return [{ w: q, on: 'stone', call: true }]; const [w, on = 'stone'] = q.split('@'); return w.split(',').map((c) => ({ w: c.trim(), on: on === 'extra' ? 'her' : on, extra: on === 'extra' })); });
const n = Number(o.n ?? 8), T = (len) => (o.times ? String(o.times).split(',').map(Number) : o.every ? Array.from({ length: n }, (_, i) => 0.02 + i * Number(o.every)) : Array.from({ length: n }, (_, i) => 0.12 + (i / Math.max(1, n - 1)) * (len - 0.24))), rows = []; let count = 0, calls = 0;
for (const { w, on, call, extra } of jobs) {
  await step(0.3); f.gags.stop(); f.fx.clear(); const own = o.look ? { look: String(o.look).split(',').map(Number), frame: [Number(o.frame ?? 4), Number(o.frame ?? 4)] } : {}, z = Number(o.zoom ?? (extra ? 0.72 : 1));
  if (extra) { f.her().place([0, 0, 4], 0.3); f.cam('her', z, { look: [0.7, 1.1, 4], ...own }); f.extra(w); } else { f.cam(on, z, own); if (call) new Function('fx', 'gags', 'her', 'app', `return (async () => { ${w} })()`)(f.fx, f.gags, f.her, app); else f.fire(w, on); }
  let last = 0; const row = []; for (const t of T(extra ? 5 : 2)) { await step(t - last); last = t; app.draw(); calls = Math.max(calls, app.pipe.lean.calls); const e = at.canvas.gl.getError(); if (e) problems.push(`GL error 0x${e.toString(16)} in ${w}`); const p = at.canvas.gl.picture(); row.push(await sharp(p.data, { raw: { width: p.width, height: p.height, channels: 3 } }).png().toBuffer()); count++; }
  rows.push({ row, name: `${w.slice(0, 70)} · ${extra ? 'event' : on}` });
}
const C = Number(o.cols ?? 1), N = Math.max(...rows.map((r) => r.row.length)), R = Math.ceil(rows.length / C), out = path.resolve(o.out ?? '/tmp/fx/film.png'); fs.mkdirSync(path.dirname(out), { recursive: true });
const lab = (t) => Buffer.from(`<svg width="${N * V}" height="20"><text x="5" y="14" font-family="sans-serif" font-size="13" fill="#b22" stroke="#fff" stroke-width="2" paint-order="stroke">${t.replace(/[<&]/g, ' ')}</text></svg>`);
await sharp({ create: { width: C * N * V + (C - 1) * 8, height: R * V, channels: 3, background: '#555' } }).composite(rows.flatMap(({ row, name }, r) => { const X = (r % C) * (N * V + 8), Y = Math.floor(r / C) * V; return [...row.map((input, i) => ({ input, left: X + i * V, top: Y })), { input: lab(name), left: X, top: Y }]; })).png().toFile(out);
log(`${out}  ${rows.length} strips, ${count} pictures, at most ${calls} draw calls, ${((performance.now() - t0) / 1000).toFixed(1)} s`); const all = [...new Set(problems)]; if (all.length) log('PROBLEMS\n  ' + all.slice(0, 8).join('\n  ')); process.exit(all.some((x) => !/^warn/.test(x)) ? 1 : 0);
