#!/usr/bin/env node
// A TRUE picture without a browser: the real game in Node, its real shaders on Mesa's software renderer (tools/mesa.mjs). Same paper, washes, floods, snow
// and halos as in the browser, in seconds, and nobody waits for a slot. Missing: everything that is HTML (captions, cards, leaves in the fan).
//
//   node tools/photo.mjs a1s1                                 un-named and named side by side -> /tmp/photo/a1s1.png
//   node tools/photo.mjs a1s1 --state colour --cam gate,falls  several shots on one sheet (--cam all: every shot of the place)
//   node tools/photo.mjs a1s1 --cam '{"yaw":60,"frame":[6,3.4]}'    --size 1280x720 (default 960x540)    --out f.png    --crop x,y,w,h --zoom 2
//   node tools/photo.mjs a1s1 --named 木,川   --at 3,-2 --yaw 90   --mood moonNight   --flags bell.rung,count=3   --spawn gate   --t 1.5
//   node tools/photo.mjs a3s1 --until 6 --cam as-is           plays the first 6 lines of test/play/a3s1.txt, then takes the picture as the camera stands
//   node tools/photo.mjs a3s1 --do 'put 火 chika; wait 2'      plays these steps first (language of the play files, tools/player.mjs)
//   node tools/photo.mjs a3s1 --film 12 --every 0.5           film strip from there on    --then 'use bell'  a step that runs while the film is taken
//   … --film 6 --every 0.2 --from 5                         the film begins 5 s after `--then`
//   node tools/photo.mjs a3s1 --count --size 320x180          no pictures: programs, textures and read-backs per step of the play file (should be none)
//   node tools/photo.mjs a3s1 --play                          the whole play file, a picture after every step (one sheet)
//   … --take '{"0":["as-is"],"12":["main",{"pitch":16,"frame":[30,17]}]}'   plays the play file and takes only these pictures: after step 12 from the shot
//                                                             "main" and with the camera as it stands but lower and closer (a file name works, too)
//   node tools/photo.mjs a4s4 --play --every 2               a place that plays itself (test/play/a4s4.mjs): a picture at every moment, or one every 2 s; --until a,b --max s
//   … --dir /tmp/x                                          every picture as a file of its own as well (000-start.png …)
//   _kit_sheet --id sheet     a test scene whose file has another name than the scene
//   --eval "js"  runs before the picture: app, ctx, game, step   --film 9 --each "js"  runs before every picture of a film (also b = the hand, i)      --thumb  adds the 240 px stamp      --root dir  another worktree
//   --steady  loading takes no frames at all (to compare two versions of the engine: every clock in the place shows the same time)
//   --papers  draws the paper of the interface (labels, bubbles, the narrator, the ribbon "what to do") where it would lie; --papers was: where the old rule put it
//   --clock   lets the game see the real clock while it loads (pictures of the same sources may then differ a little)
// Be kind to the machine: it runs with low priority and paints with one thread; ask for small pictures.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Each picture takes half a gigabyte: at most two at a time on this machine (a queue of its own, apart from the browser's).
if (!process.env.KOTONOHA_PHOTO) {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'slot.sh'), [process.execPath, ...process.execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2)],
    { stdio: 'inherit', env: { ...process.env, KOTONOHA_PHOTO: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.photo.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.photo.slot' } });
  process.exit(r.status ?? 1);
}
if (process.argv.includes('--papers')) process.env.KOTONOHA_PAPERS ??= '/dev/null'; process.env.LP_NUM_THREADS ??= '1'; try { os.setPriority(10); } catch { /* fine */ }
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), o = {}, rest = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else rest.push(argv[i]);
const id = rest[0] ?? o.scene, root = typeof o.root === 'string' ? path.resolve(o.root) : here, tools = createRequire('/opt/npm-tools/node_modules/'), sharp = tools('sharp'), { createCanvas, Path2D } = tools('@napi-rs/canvas'), t0 = performance.now();
if (!id) { console.error('which place? node tools/photo.mjs a1s1'); process.exit(2); }
const [W, H] = String(o.size ?? '960x540').split('x').map(Number), json = (v) => (typeof v === 'string' && /^\s*[{[]/.test(v) ? JSON.parse(v) : v);

// ── the game, from this worktree's sources
const { world } = await import(pathToFileURL(path.join(root, 'test/_stage.mjs')).href), { mesa } = await import('./mesa.mjs'), { steps, stepsOf } = await import(pathToFileURL(path.join(root, 'tools/player.mjs')).href);
const { allScenes, glslMin } = await import(pathToFileURL(path.join(root, 'tools/build.mjs')).href), { workerPlugin } = await import(pathToFileURL(path.join(root, 'tools/worker-plugin.mjs')).href), esbuild = await import('esbuild');
// (a place in several parts that plays itself: test/play/<id>.mjs, like the last one)
const own = o.play && !fs.existsSync(path.join(root, 'test/play', `${id}.txt`)) ? path.join(root, 'test/play', `${id}.mjs`) : null, parts = own ? fs.readdirSync(path.join(root, 'src/scenes')).filter((f) => f.startsWith(`${id}-`)).map((f) => f.replace(/\.ts$/, '')) : [];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-photo-')), file = path.join(dir, 'game.mjs'); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const steady = { name: 'steady', setup: (b) => b.onLoad({ filter: /core\/app\.ts$/ }, (x) => ({ loader: 'ts', contents: fs.readFileSync(x.path, 'utf8').replace(/  private async warm\([\s\S]*?\n  }\n/, (w) => w.replaceAll('this.nextFrame()', 'macro()').replaceAll('this.turn()', 'macro()')) })) };
await esbuild.build({ entryPoints: [path.join(root, 'test/_dry-entry.ts')], outfile: file, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin, allScenes([id, ...parts]), ...(glslMin ? [glslMin] : []), ...(o.steady ? [steady] : [])], alias: { three: path.join(root, 'node_modules/three/build/three.core.js') }, loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text', '.json': 'json' }, define: { __DEV__: 'false', __BUILD__: '"photo"', __RELEASE__: 'null' } });
await esbuild.stop();
const hash = [`scene=${o.id ?? id}`, 'manual', 'cut', 'fresh', o.spawn ? `spawn=${o.spawn}` : '', o.flags ? `flags=${encodeURIComponent(o.flags)}` : '', o.hash ?? ''].filter(Boolean).join('&'), at = world({ hash, w: W, h: H }), problems = [];
{ // canvases that can really be drawn on
  const proto = Object.getPrototypeOf(at.canvas); globalThis.Path2D = Path2D;
  proto.getContext = function (kind) {
    if (kind === 'webgl2') return (this.gl ??= mesa(this)); if (!this.real || this.real.width !== this.width || this.real.height !== this.height) { this.real = createCanvas(Math.max(1, this.width), Math.max(1, this.height)); const c = this.real.getContext('2d'), draw = c.drawImage.bind(c); c.drawImage = (s, ...a) => draw(s?.real ?? s, ...a); }
    return this.real.getContext('2d');
  };
}
// The clock stands still for the game: how many breaths a build takes would depend on how busy the machine is, and with it how many frames pass before the picture. So the same sources give the same picture, to the last pixel.
const clock = performance.now.bind(performance); if (!o.clock) { const still = clock(); Object.defineProperty(performance, 'now', { value: () => still, configurable: true, writable: true }); }
const said = (x) => (x instanceof Error ? x.stack.split('\n').slice(0, 5).join('\n') : typeof x === 'string' ? x : JSON.stringify(x)), log = console.log; for (const k of ['error', 'warn']) console[k] = (...a) => problems.push(`${k}: ${a.map(said).join(' ')}`); process.on('unhandledRejection', (e) => problems.push('uncaught: ' + said(e)));
const { app, game, hands, ready, store } = { ...(await import(pathToFileURL(file).href)).begin(at.canvas, at.ui), store: (await import(pathToFileURL(file).href)).store }; let up = false; ready.then(() => { up = true; }, (e) => { up = true; problems.push('start-up: ' + said(e)); });
for (let t = 0; !up && t < 20000; t++) { app.frame(1 / 30, false); await at.settle(o.steady ? 400 : 0); }
if (!app.ctx) { log(`${id} did not start\n  ${[...new Set(problems)].join('\n  ') || 'no message'}`); process.exit(1); }
const built = clock(), step = (s) => app.step(s, { dt: 1 / 30, draw: !!o.count }), CODE = { h: 'KeyH', b: 'KeyB', e: 'KeyE', w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD' }, shots = [];
const point = (x, y) => ({ clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0 }), key = (type, k) => at.fire(at.window, type, { code: CODE[k] ?? k, key: k === 'Space' ? ' ' : k, repeat: false, ctrlKey: false, metaKey: false, altKey: false });
const snap = async (name) => { app.draw(); if (app.pipe.lean.calls > 80 || app.pipe.lean.tris > 300000) app.draw(); /* the first frame may have drawn the shadow map again */ const { gl } = at.canvas, e = gl.getError(); if (e) problems.push(`GL error 0x${e.toString(16)} at ${name}`); const shot = { name, calls: app.pipe.lean.calls, tris: app.pipe.lean.tris, ...gl.picture() };
  if (typeof o.dir === 'string' && shots.length > 12) { fs.mkdirSync(o.dir, { recursive: true }); await sharp(shot.data, { raw: { width: shot.width, height: shot.height, channels: 3 } }).png().toFile(fileOf(shots.length, name)); shot.width = 320; shot.height = Math.round((320 * H) / W); shot.data = await sharp(fileOf(shots.length, name)).resize(shot.width, shot.height).removeAlpha().raw().toBuffer(); shot.kept = true; }   // a long film: every picture goes to the disk at once, the sheet gets a small one
  if (o.papers && hands.papers) paint(shot); shots.push(shot); };
// --papers: the sheets of the interface, by its own rule (test/_papers.ts); plain boxes of the right size with the right words
/** The ribbon "what to do" (src/ui/todo.ts): the same shape, colours and size as the real one, letters of another print. */
const ribbon = (g, s, q, k) => {
  const x = q.x * k, y = q.y * k, w = q.w * k, h = q.h * k, r = (app.height / 720) * 16 * k, shape = (i) => { g.beginPath(); g.moveTo(x, y + i); g.lineTo(x + w - i * 2, y + i); g.lineTo(x + w - 0.92 * r - i * 1.2, y + h * 0.51); g.lineTo(x + w - i * 2, y + h - i); g.lineTo(x, y + h - i); g.closePath(); }, [box, line, leaves] = /^(□ )?(.*?)( [●○]+)?$/.exec(s.text).slice(1), goal = s.kind === 'goal';
  g.fillStyle = '#241f26'; shape(0); g.fill(); g.fillStyle = goal ? '#fdfaf1' : '#e3d8bf'; shape(0.13 * r); g.fill(); if (goal) { g.fillStyle = '#c1301f'; g.fillRect(x, y + 0.33 * r, w - 0.7 * r, 0.1 * r); g.fillRect(x, y + h - 0.43 * r, w - 0.7 * r, 0.1 * r); }
  g.strokeStyle = '#c1301f'; g.lineWidth = 0.27 * r; if (box) g.strokeRect(x + 1.65 * r, y + h / 2 - 0.62 * r, 1.22 * r, 1.22 * r); else { g.beginPath(); g.arc(x + 2.6 * r, y + h / 2, 0.62 * r, 0, 7); g.fillStyle = '#c1301f'; g.fill(); } const n = leaves ? leaves.length - 1 : 0, from = x + (goal ? 3.72 : 5) * r, room = x + w - 2.1 * r - from - (n ? n * 1.78 * r + 0.7 * r : 0), px = (goal ? 1.5 : 1.25) * r;
  g.fillStyle = '#241f26'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${px}px Palatino, 'Palatino Linotype', 'EB Garamond', serif`; const rows = h > 4 * r ? [line.slice(0, line.lastIndexOf(' ', line.length * 0.56)), line.slice(line.lastIndexOf(' ', line.length * 0.56) + 1)] : [line]; rows.forEach((t, i) => g.fillText(t, from, y + h * 0.52 + (i - (rows.length - 1) / 2) * px * 1.16, room));
  for (let i = 0; i < n; i++) { const cx = x + w - 2.3 * r - (n - i - 0.5) * 1.78 * r, cy = y + h / 2; g.beginPath(); g.ellipse(cx, cy, 0.62 * r, 0.7 * r, 0, 0, 7); g.lineWidth = 0.1 * r; g.strokeStyle = '#94701f'; g.setLineDash(leaves[i + 1] === '●' ? [] : [0.18 * r, 0.14 * r]); if (leaves[i + 1] === '●') { g.fillStyle = '#efb440'; g.fill(); } g.stroke(); g.setLineDash([]); } g.lineWidth = 1;
};
const paint = (shot) => {
  const c = createCanvas(shot.width, shot.height), g = c.getContext('2d'), im = g.createImageData(shot.width, shot.height), k = shot.width / app.width, P = hands.papers; for (let i = 0, j = 0; i < shot.data.length; i += 3, j += 4) { im.data[j] = shot.data[i]; im.data[j + 1] = shot.data[i + 1]; im.data[j + 2] = shot.data[i + 2]; im.data[j + 3] = 255; } g.putImageData(im, 0, 0);
  const film = ['cutscene', 'scene', 'ink', 'write', 'title', 'letter', 'page'].some((n) => app.input.holds(n));
  for (const s of [...P.all].sort((a, b) => (a.kind === 'goal') - (b.kind === 'goal'))) { if (s.pin?.hidden) continue; if (s.kind === 'goal' || s.kind === 'how') { if (!film) ribbon(g, s, P.rect(s), k); continue; } const q = o.papers === 'was' ? P.was(s) : P.rect(s), x = q.x * k, y = q.y * k, w = q.w * k, h = q.h * k, em = (h / (s.big && s.text ? 2.1 : 1)) * 0.62; g.fillStyle = s.kind === 'say' ? '#2f6a78' : '#f6eedb'; g.strokeStyle = '#3a3026'; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.fillStyle = s.kind === 'say' ? '#fff' : '#2a241e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (s.big) { g.font = `${Math.min(em * 1.3, (w * 0.86) / Math.max(1, [...s.big].length))}px Klee, 'Noto Sans CJK JP', sans-serif`; g.fillText(s.big, x + w / 2, y + (s.text ? h * 0.36 : h / 2)); } if (s.text) { g.font = `${Math.min(em * 0.72, 15 * k * (shot.height / 720 > 0.7 ? 1 : 1.1))}px serif`; g.fillText(s.text, x + w / 2, y + (s.big ? h * 0.8 : h / 2), w * 0.94); } }
  const d = g.getImageData(0, 0, shot.width, shot.height).data; for (let i = 0, j = 0; i < shot.data.length; i += 3, j += 4) { shot.data[i] = d[j]; shot.data[i + 1] = d[j + 1]; shot.data[i + 2] = d[j + 2]; }
};
const fileOf = (i, name) => path.join(o.dir, `${String(i).padStart(3, '0')}-${name.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 40)}.png`);
const b = { size: [W, H], clicks: 0, problems: () => problems.concat(hands.problems), st: async () => JSON.parse(JSON.stringify(app.state())), step, top: async (x, y) => ({ id: app.ctx.items.pick(x, y, app.cam, false)?.id ?? (app.someone(x, y) ? 'somebody' : null), dom: null }), key: async (k, how) => { if (how !== 'up') key('keydown', k); if (how !== 'down') key('keyup', k); },
  press: async (x, y) => at.fire(at.canvas, 'pointerdown', point(x, y)), lift: async () => at.fire(at.canvas, 'pointerup', point(0, 0)),
  move: async (x, y) => at.fire(at.canvas, 'pointermove', point(x, y)), tap: async (x, y) => { const p = point(x, y); for (const t of ['pointermove', 'pointerdown', 'pointerup']) at.fire(at.canvas, t, p); }, dom: async (k, wait = 8) => { for (let t = 0; t < wait; t += 0.1) { if (await hands.press(k)) return; await step(0.1); } throw new Error(`no button "${k}": ${hands.buttons().join(' ')}`); },
  drag: async (leaf, to) => { const p = await to(); game.drop(leaf, p.x, p.y); }, call: async (n, a) => (n === 'person' ? app.person(a) : n === 'join' ? game.join(a) : n === 'walk' ? void app.player.walkTo(a) : n === 'knows' ? game.lex.knows(a) : null) }; steps(b); b.from = o.id ?? id;

// ── --count: what the graphics card is asked to do while the play file runs (GATE B8: programs, textures, read-backs 0 in play and in a colour flood)
if (o.count) {
  const { gl } = at.canvas, N = {}, names = { linkProgram: 'programs', texImage2D: 'textures', texSubImage2D: 'parts of textures', texStorage2D: 'textures', readPixels: 'read-backs', getBufferSubData: 'read-backs', generateMipmap: 'mipmaps', bufferData: 'buffers' }; let kb = 0;
  for (const [k, name] of Object.entries(names)) if (typeof gl[k] === 'function') { const f = gl[k].bind(gl); gl[k] = (...a) => { N[name] = (N[name] ?? 0) + 1; return f(...a); }; }
  { const f = gl.bufferSubData.bind(gl); gl.bufferSubData = (...a) => { kb += (a[2]?.byteLength ?? 0) / 1024; return f(...a); }; }
  await step(2); for (const k in N) delete N[k]; kb = 0; let frames = app.info?.frames ?? 0; void frames;
  for (const s of stepsOf(id).slice(0, o.until ? Number(o.until) : undefined)) { await b.do(s); const t = Object.entries(N).map(([k, n]) => `${n} ${k}`).join(', '); log(`  ${s.padEnd(18)} ${t || '-'}   (${kb.toFixed(0)} KB into buffers)`); for (const k in N) delete N[k]; kb = 0; }
  if (problems.length) log('  ' + [...new Set(problems)].slice(0, 5).join('\n  ')); process.exit(0);
}

// ── to the moment that is wanted
const ctx = () => app.ctx, run = new Function('app', 'ctx', 'game', 'store', 'step', `return (async () => { ${o.eval ?? ''} })()`);
const each = new Function('app', 'ctx', 'game', 'store', 'step', 'b', 'i', `return (async () => { ${o.each ?? ''} })()`);
if (own) { // a picture at every moment, or with --every 2 one every two seconds, all the way through
  const { play } = await import(pathToFileURL(own).href), every = Number(o.every ?? 0), walk = b.step; let t = 0, last = 0, now = 'start'; if (every) b.step = async (s) => { await walk(s); t += s; if (t - last >= every) { last = t; await snap(`${t.toFixed(0)} s ${now}`); } }; else b.shot = (n) => snap(n);
  try { await play(b, { until: String(o.until ?? `${id}-home`).split(','), max: Number(o.max ?? 500), say: (x) => { now = String(x).split(' ')[1] ?? now; } }); } catch (e) { problems.push(`stopped: ${String(e.message).slice(0, 300)}`); } await b.step(3); if (!every) await snap('end');
}
const take = own ? null : o.take ? (typeof json(o.take) === 'object' ? json(o.take) : JSON.parse(fs.readFileSync(o.take, 'utf8'))) : null, many = !!(o.play || take);
// --marks f.json: next to every picture of --take what the fox would name in it, and where that is (docs/playtests/HINTS.md)
const marks = [], spot = (w) => { if (!w) return null; const q = { x: 0, y: 0 }, v = 'pos' in w ? [w.pos.x + (w.offset?.[0] ?? 0), w.pos.y + (w.lift ?? 0) + (w.offset?.[1] ?? 0), w.pos.z + (w.offset?.[2] ?? 0)] : [w[0], w[1], w[2]]; app.cam.project(v[0], v[1], v[2], q); return [Math.round((q.x * W) / app.width), Math.round((q.y * H) / app.height)]; };
const mark = (name) => { if (o.marks) marks.push({ name, tips: (game.stage?.puzzles ?? []).filter((p) => p.open() && !p.id.startsWith('leaf:')).map((p) => { const l = p.look?.() ?? null, t = p.think?.() ?? null; return { id: p.id, thing: l?.thing ?? null, at: spot(l?.at), a: t?.aName ?? null, aAt: spot(t?.a), b: t?.bName ?? null, bAt: spot(t?.b), line: t?.line ?? null }; }) }); };
const shoot = async (i, s) => { if (!take) { if (o.play) await snap(s); return; } for (const [k, c] of (take[i] ?? []).entries()) { if (c === 'as-is') { mark(`${i} ${s}`); await snap(`${i} ${s}`); continue; } const was = app.cam.shot; app.cam.cut(c); await step(0.05); app.cam.cut(c); await snap(`${i} ${s} · ${typeof c === 'string' ? c : k}`); app.cam.cut(was); } };
if (!own && (many || o.until)) { const l = stepsOf(id), n = o.until ? Number(o.until) : take ? Math.max(...Object.keys(take).map(Number)) : l.length; if (many) { await b.settle(); await shoot(0, 'start'); } for (const [i, s] of l.slice(0, n).entries()) { try { await b.do(s); } catch (e) { problems.push(`stopped at "${s}": ${String(e.message).slice(0, 200)}`); if (many) await snap(`STOPPED ${s}`); break; } await shoot(i + 1, s); } }
if (o.do) for (const s of String(o.do).split(';').map((x) => x.trim()).filter(Boolean)) await b.do(s);
if (o.named !== undefined) { ctx().reveal.all(false); for (const w of String(o.named).split(',').filter(Boolean)) ctx().reveal.set(ctx().ch(w), 1); }
if (o.at) { const p = String(o.at).split(',').map(Number); app.player.place(p, o.yaw !== undefined ? (Number(o.yaw) * Math.PI) / 180 : undefined); }
if (o.mood) app.mood.set(typeof json(o.mood) === 'object' ? json(o.mood) : (await import(pathToFileURL(path.join(root, 'test/_load.mjs')).href).then((m) => m.load('src/core/mood.ts'))).MOODS[o.mood]);
if (!many) {
  const played = o.do || o.until, states = o.state ? [o.state] : played || o.named !== undefined || o.film || o.eval ? ['as-is'] : ['ink', 'colour'], cams = o.cam === 'all' ? Object.keys(app.cam.shots) : typeof json(o.cam) === 'object' ? [json(o.cam)] : o.cam ? String(o.cam).split(',') : [played || o.film ? 'as-is' : 'main'];
  for (const c of cams) for (const s of states) {
    if (s !== 'as-is') ctx().reveal.all(s === 'colour'); if (c !== 'as-is') app.cam.cut(c); await run(app, ctx(), game, store, step); await step(Number(o.t ?? (o.film ? 0 : 0.5)));
    if (o.film) { const n = Number(o.film), every = Number(o.every ?? 0.4); if (o.then) { const calm = b.settle; b.settle = async () => b.st(); await b.do(String(o.then)); b.settle = calm; } if (o.from) await step(Number(o.from)); for (let i = 0; i < n; i++) { if (o.each) await each(app, ctx(), game, store, step, b, i); else if (i) await step(every); await snap(o.each ? `${i}` : `${(i * every).toFixed(1)} s`); } } else await snap(`${typeof c === 'string' ? c : 'own'} ${s}`);
  }
}
if (o.marks) fs.writeFileSync(String(o.marks), JSON.stringify(marks));
// ── one sheet
if (typeof o.dir === 'string') { fs.mkdirSync(o.dir, { recursive: true }); for (const [i, s] of shots.entries()) if (!s.kept) await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toFile(fileOf(i, s.name)); }
const n = shots.length, cols = n === 1 ? 1 : n <= 4 ? 2 : Math.ceil(Math.sqrt(n)), k = Math.min(1, Number(o.sheet ?? 1920) / (cols * W)), tw = Math.round(W * k), th = Math.round(H * k), rows = Math.ceil(n / cols), out = path.resolve(o.out ?? `/tmp/photo/${id}.png`); fs.mkdirSync(path.dirname(out), { recursive: true });
const tiles = []; for (let i = 0; i < n; i++) { const s = shots[i], raw = { raw: { width: s.width, height: s.height, channels: 3 } }, left = (i % cols) * (tw + 6), top = Math.floor(i / cols) * (th + 6); tiles.push({ input: await sharp(s.data, raw).resize(tw, th).png().toBuffer(), left, top }); if (n > 1) tiles.push({ input: Buffer.from(`<svg width="${tw}" height="20"><text x="7" y="14" font-family="sans-serif" font-size="12" fill="#ff3b30" stroke="#fff" stroke-width="2.4" paint-order="stroke">${s.name.replace(/[<&]/g, ' ')}</text></svg>`), left, top }); if (o.thumb) tiles.push({ input: await sharp(s.data, raw).resize(240).extend({ top: 2, left: 2, right: 2, bottom: 2, background: '#fff' }).png().toBuffer(), left: left + tw - 244, top: top + th - Math.round((240 * H) / W) - 4 }); }
let img = sharp({ create: { width: cols * tw + (cols - 1) * 6, height: rows * th + (rows - 1) * 6, channels: 3, background: '#111' } }).composite(tiles);
if (o.crop) { const [x, y, cw, ch] = String(o.crop).split(',').map(Number); img = sharp(await img.png().toBuffer()).extract({ left: x, top: y, width: cw, height: ch }); if (o.zoom) img = sharp(await img.png().toBuffer()).resize(Math.round(cw * Number(o.zoom)), null, { kernel: 'nearest' }); }
await img.png().toFile(out); const l = app.pipe.lean, most = (k) => shots.reduce((a, b) => (b[k] > a[k] ? b : a)), over = shots.filter((s) => s.calls > 80 || s.tris > 300000);
log(`${out}  ${n} pictures, ${l.calls} draw calls, ${Math.round(l.tris / 1000)}k triangles, started in ${((built - t0) / 1000).toFixed(1)} s, all in ${((clock() - t0) / 1000).toFixed(1)} s`);
if (n > 1) log(`  most: ${most('calls').calls} draw calls (${most('calls').name}), ${Math.round(most('tris').tris / 1000)}k triangles (${most('tris').name})${over.length ? `   OVER THE BUDGET (80, 300k): ${over.map((s) => `${s.name} ${s.calls}/${Math.round(s.tris / 1000)}k`).join(' · ')}` : ''}`);
const all = [...new Set(b.problems())]; if (all.length) log('PROBLEMS\n  ' + all.slice(0, 10).join('\n  ')); process.exit(all.some((x) => !/^warn/.test(x)) ? 1 : 0);
