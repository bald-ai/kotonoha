#!/usr/bin/env node
// The performance lab: what a place costs, in processor time and bytes, without a browser and without a queue for one. The real game runs in Node on a
// graphics card that does nothing (test/_stage.mjs), with its real loop (rehearsal included). Its clock is the processor time of this thread, so a busy
// machine does not change the numbers. For the last word there is tools/perf.mjs (a real browser).
//
//   node tools/lab.mjs a2s1                       build, frame time, garbage and uploads, blank and in colour
//   node tools/lab.mjs a2s1 --who                 which functions make the garbage
//   node tools/lab.mjs a2s1 --up                  which buffers are sent to the graphics card in play, and who marks them (should be none)
//   node tools/lab.mjs a2s1 --build               only the building: cold and warm, block by block (--who: where the long blocks begin and end)
//   node tools/lab.mjs --all                      a table of all places
//   --warm 240   frames before measuring (default 240: four seconds, what the browser has seen when somebody starts to play)   --frames 300
//   --v8=--trace-deopt --drill   why fast code is thrown away again, and when
//   --walk       she walks about while it is measured     --state ink|colour     --prof   where the time goes
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const me = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(me), '..'), argv = process.argv.slice(2), o = { _: [] };
for (let i = 0; i < argv.length; i++) if (/^--\w+=/.test(argv[i])) { const q = argv[i].indexOf('='); o[argv[i].slice(2, q)] = argv[i].slice(q + 1); } else if (argv[i].startsWith('--')) { const k = argv[i].slice(2), n = argv[i + 1]; if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; } } else o._.push(argv[i]);
const ids = () => { const dir = path.join(root, 'src/scenes'); return fs.readdirSync(dir).filter((f) => /^[^_].*\.ts$/.test(f)).map((f) => /^export default[\s\S]*?\bid:\s*['"]([^'"]+)['"]/m.exec(fs.readFileSync(path.join(dir, f), 'utf8'))?.[1]).filter(Boolean).sort((a, b) => (b === 'prologue') - (a === 'prologue') || (a < b ? -1 : 1)); };

/** The game in one readable module. Made anew only when a source has changed. */
async function bundle() {
  const out = path.join(os.tmpdir(), `kotonoha-lab-${path.basename(root)}`, 'game.mjs'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const esbuild = await import('esbuild'), { allScenes } = await import('./build.mjs'), { workerPlugin } = await import('./worker-plugin.mjs');
  await esbuild.build({ entryPoints: [path.join(root, 'test/_dry-entry.ts')], outfile: out, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin, allScenes(null)], alias: { three: path.join(root, 'node_modules/three/build/three.core.js') }, loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text', '.json': 'json' }, define: { __DEV__: 'false', __BUILD__: '"lab"', __RELEASE__: 'null' } });
  await esbuild.stop(); return out;
}
if (!process.env.KOTONOHA_LAB) {
  const file = await bundle(), list = o.all ? ids() : o._, rows = [];
  for (const id of list) {
    const r = spawnSync(process.execPath, ['--expose-gc', ...(o.v8 ? String(o.v8).split(' ') : []), me, id, ...argv.filter((a) => a !== id && a !== '--all'), '--file', file], { encoding: 'utf8', env: { ...process.env, KOTONOHA_LAB: '1' }, maxBuffer: 1 << 26 });
    const line = /^ROW (.*)$/m.exec(r.stdout)?.[1]; if (line) { rows.push(JSON.parse(line)); if (list.length > 1 && !o.who) console.log(JSON.stringify(rows[rows.length - 1])); } process.stdout.write(r.stdout.replace(/^ROW .*\n/m, '')); if (r.status) process.stdout.write(r.stderr.slice(-1500));
  }
  if (rows.length) {
    const head = Object.keys(rows[0]), wide = head.map((h) => Math.max(h.length, ...rows.map((r) => String(r[h]).length)));
    console.log(head.map((h, i) => h.padStart(wide[i])).join('  ')); for (const r of rows) console.log(head.map((h, i) => String(r[h]).padStart(wide[i])).join('  '));
  }
  process.exit(0);
}

// ── one place, in a process of its own
const id = o._[0], cpu = clock();
/** Processor time of this thread in ms, exact to the microsecond (Node's own is counted in ticks of 4 ms): one line of C, compiled once. */
function clock() {
  const dir = path.join(os.tmpdir(), 'kotonoha-clock'), lib = path.join(dir, 'clock.node');
  if (!fs.existsSync(lib)) {
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'clock.c'), `#include <node_api.h>
#include <time.h>
static napi_value now(napi_env e, napi_callback_info i) { struct timespec t; clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t); napi_value v; napi_create_double(e, t.tv_sec * 1e3 + t.tv_nsec / 1e6, &v); return v; }
static napi_value init(napi_env e, napi_value x) { napi_value f; napi_create_function(e, "now", 3, now, 0, &f); return f; }
NAPI_MODULE(clock, init)
`); const tmp = `${lib}.${process.pid}`, r = spawnSync('gcc', ['-O2', '-shared', '-fPIC', `-I${path.join(path.dirname(process.execPath), '../include/node')}`, '-o', tmp, path.join(dir, 'clock.c')], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); fs.renameSync(tmp, lib);
  }
  return createRequire(import.meta.url)(lib);
}
const { FakeGL, world } = await import(pathToFileURL(path.join(root, 'test/_stage.mjs')).href);
const at = world({ hash: `scene=${id}&cut&fresh`, w: 1280, h: 720 }), bad = [];
Object.defineProperty(globalThis, 'performance', { value: { now: cpu, mark() {}, measure() {} }, configurable: true, writable: true });
for (const k of ['error', 'warn']) console[k] = (...a) => bad.push(a.map((x) => (x instanceof Error ? x.stack.split('\n').slice(0, 3).join(' ') : String(x))).join(' ').slice(0, 300));
process.on('unhandledRejection', (e) => bad.push('uncaught ' + (e?.stack ?? e)));
let kb = 0; for (const k of ['texImage2D', 'texSubImage2D', 'bufferData', 'bufferSubData']) FakeGL.prototype[k] = function (...a) { this.n.uploads++; if (k === 'bufferSubData') kb += (a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : a[2]?.byteLength ?? 0) / 1024; };
const c0 = cpu(), m = await import(pathToFileURL(o.file).href), c1 = cpu(), g = m.begin(at.canvas, at.ui), { app, game } = g, gl = at.canvas.gl; let ready = false;
g.ready.then(() => { ready = true; }, (e) => { ready = true; bad.push('start ' + (e?.stack ?? e)); });
// the pauses between frames, as on a machine that has time: ten milliseconds each (rehearsals, jokes). They count for the bytes, not for the frame time.
const idle = []; globalThis.requestIdleCallback = (f) => idle.push(f); const pause = () => { const end = cpu() + 10; for (let k = idle.length; k > 0 && cpu() < end; k--) idle.shift()({ timeRemaining: () => Math.max(0, end - cpu()), didTimeout: false }); };
const turn = async (n) => { for (let i = 0; i < n; i++) { at.frame(1000 / 60); await at.settle(1); pause(); } };
for (let i = 0; !ready && i < 20000; i++) await turn(1);
const cold = { ...app.buildStats, blocks: [...app.buildStats.blocks] }, started = cpu();
const fmt = (x) => (x < 10 ? x.toFixed(2) : Math.round(x)), home = (() => { let lines = null; return (l) => { lines ??= fs.readFileSync(o.file, 'utf8').split('\n'); for (let i = l - 1; i >= 0; i--) { const q = /^\/\/ (src\/\S+|node_modules\/\S+|test\/\S+)/.exec(lines[i]); if (q) return q[1]; } return ''; }; })();
/** The same place again, with warm code: what a scene change costs. */
const again = async () => { let done = false; void app.go(id, undefined, { cut: true }).then(() => { done = true; }); for (let i = 0; !done && i < 5000; i++) await turn(1); return { ...app.buildStats, blocks: [...app.buildStats.blocks] }; };
if (o.build) {
  // which stretch between two breaths is long: the place where each block of more than --over ms (30) ends, and the breath before it
  const ends = [], proto = Object.getPrototypeOf(app), breathe = proto.breathe, over = Number(o.over ?? 30); let last = 'start', t0 = 0;
  const where = () => new Error().stack.split('\n').slice(3, 9).map((l) => { const q = /at (?:async )?(?:(\S+) )?.*?:(\d+):\d+\)?$/.exec(l.trim()); return q ? `${(q[1] ?? '').replace(/^_/, '')} ${home(Number(q[2])).replace('src/', '')}:${q[2]}` : ''; }).filter((x) => x && !/core\/scene/.test(x)).slice(0, 2).join(' < ');
  proto.breathe = function () { // a breath that comes too early goes on at once: the block ends at the next one that really waits
    const now = cpu(), at = where(), waits = now - this.sliceStart >= this.buildBudget, p = breathe.call(this); if (t0 && now - t0 > over && now - t0 > 0) ends.push(`${String(Math.round(now - t0)).padStart(5)} ms  between ${last}   and ${at}`);
    if (waits) { t0 = 0; last = at; return p.then(() => { t0 = cpu(); }); } if (t0) t0 = now; last = at; return p;
  };
  const w = []; for (let i = 0; i < 3; i++) w.push(await again()); const best = w.reduce((a, b) => (a.total < b.total ? a : b));
  if (o.who) console.log(ends.sort().reverse().slice(0, 12).join('\n'));
  console.log(`${id}: cold ${fmt(cold.total)} ms, longest ${fmt(cold.longest)}: ${cold.blocks.join(' ')}\n   warm ${fmt(best.total)} ms, longest ${fmt(best.longest)}: ${best.blocks.join(' ')}`);
  console.log('ROW ' + JSON.stringify({ id, cold: Math.round(cold.total), 'longest cold': Math.round(cold.longest), warm: Math.round(best.total), 'longest warm': Math.round(best.longest) })); if (bad.length) console.log('  ' + [...new Set(bad)].slice(0, 4).join('\n  ')); process.exit(0);
}
if (o.state) app.ctx.reveal.all(o.state === 'colour');
// who says that a buffer has changed? (needsUpdate of three's attributes, asked at the place where it is set)
if (o.who) { let proto = null; app.ctx.scene.traverse((x) => { const a = x.geometry?.getAttribute?.('position'); if (a && !proto) { proto = a; while (!Object.getOwnPropertyDescriptor(proto, 'needsUpdate')) proto = Object.getPrototypeOf(proto); } }); const old = Object.getOwnPropertyDescriptor(proto, 'needsUpdate'); Object.defineProperty(proto, 'needsUpdate', { set(v) { if (globalThis.__trace && v) { const s = new Error().stack.split('\n').slice(2, 7).map((l) => { const q = /at (?:(\S+) )?.*?:(\d+):\d+\)?$/.exec(l.trim()); return q ? `${q[1] ?? ''} ${home(Number(q[2]))}` : ''; }).join(' < '); globalThis.__trace.set(s, (globalThis.__trace.get(s) ?? 0) + 1); } old.set.call(this, v); }, configurable: true }); }
// --up: only who uploads, frame after frame: every buffer once, with the place that has marked it (much faster than --who)
if (o.up) {
  let proto = null, seen = null; app.ctx.scene.traverse((x) => { const a = x.geometry?.getAttribute?.('position'); if (a && !proto) { proto = a; while (!Object.getOwnPropertyDescriptor(proto, 'needsUpdate')) proto = Object.getPrototypeOf(proto); } });
  const old = Object.getOwnPropertyDescriptor(proto, 'needsUpdate'), frames = Number(o.frames ?? 90); Object.defineProperty(proto, 'needsUpdate', { set(v) { if (seen && v) { const e = seen.get(this); if (e) e.n++; else { Error.stackTraceLimit = 9; seen.set(this, { n: 1, size: this.array.byteLength, s: new Error().stack.split('\n').slice(2, 6).map((l) => { const q = /at (?:(\S+) )?.*?:(\d+):\d+\)?$/.exec(l.trim()); return q ? `${q[1] ?? ''} ${home(Number(q[2])).replace('src/', '')}` : ''; }).join(' < ') }); } } old.set.call(this, v); }, configurable: true });
  await turn(Number(o.warm ?? 120));
  for (const name of ['first', 'in colour']) {
    seen = new Map(); const u = gl.n.uploads; let most = 0; for (let i = 0; i < frames; i++) { const w = gl.n.uploads; await turn(1); most = Math.max(most, gl.n.uploads - w); } const by = new Map(); for (const e of seen.values()) { const x = by.get(e.s) ?? { n: 0, bufs: 0, size: 0 }; x.n += e.n; x.bufs++; x.size += e.size; by.set(e.s, x); }
    console.log(`${id}, ${name}: ${((gl.n.uploads - u) / frames).toFixed(2)} uploads per frame, at most ${most}`); for (const [k, x] of [...by].sort((a, b) => b[1].n - a[1].n).slice(0, 16)) console.log(`   ${(x.n / frames).toFixed(2).padStart(6)} per frame, ${String(x.bufs).padStart(2)} buffers, ${String(Math.round(x.size / 1024)).padStart(4)} KB  ${k}`);
    seen = null; app.ctx.reveal.all(true); await turn(40);
  }
  if (bad.length) console.log('  ' + [...new Set(bad)].slice(0, 4).join('\n  ')); process.exit(0);
}
const { Session } = await import('node:inspector/promises'), v = new Session(); v.connect(); await v.post('HeapProfiler.enable');
async function measure(name, frames) {
  if (o.drill) console.log('MEASURE ' + name);
  gc(); kb = 0; const ms = new Float64Array(frames), before = { ...gl.n }; let most = 0; globalThis.__trace = o.who ? new Map() : null;
  await v.post('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  for (let i = 0; i < frames; i++) { const u0 = gl.n.uploads, t = cpu(); at.frame(1000 / 60); ms[i] = cpu() - t; most = Math.max(most, gl.n.uploads - u0); await at.settle(1); pause(); }
  const { profile } = await v.post('HeapProfiler.stopSampling'), by = new Map(); let sum = 0; const trace = globalThis.__trace; globalThis.__trace = null;
  const walk = (n, up) => { const c = n.callFrame, own = c.url.includes('game.mjs'); if (n.selfSize && (own || (!c.url && up.own))) { sum += n.selfSize; const k = own ? `${c.functionName || '(nameless)'}  <  ${up.name}   ${home(c.lineNumber + 1)}:${c.lineNumber + 1}` : `[${c.functionName}]  <  ${up.name}`; by.set(k, (by.get(k) ?? 0) + n.selfSize); } for (const x of n.children) walk(x, { name: c.functionName || '(nameless)', own: own || (up.own && !c.url) }); };
  walk(profile.head, { name: '', own: false }); ms.sort();
  const r = { bytes: Math.round(sum / frames), p50: +ms[frames >> 1].toFixed(2), p95: +ms[Math.floor(frames * 0.95)].toFixed(2), uploads: most, 'uploads all': gl.n.uploads - before.uploads, 'KB up': Math.round(kb), draws: Math.round((gl.n.draws - before.draws) / frames), uniforms: Math.round((gl.n.uniforms - before.uniforms) / frames) };
  if (o.who) { console.log(`\n${id}, ${name}: ${JSON.stringify(r)}`); for (const [k, x] of [...by].sort((a, b) => b[1] - a[1]).slice(0, Number(o.top ?? 24))) if (x / frames >= 8) console.log(`${String(Math.round(x / frames)).padStart(7)}  ${k}`); for (const [k, n] of [...trace].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`   changed x${n}  ${k}`); }
  return r;
}
if (o.practice) { app.practice = Number(o.practice); app.practiceEnd = Infinity; }
const N = Number(o.frames ?? 300), W0 = Number(o.warm ?? 240); for (let i = 0; i < W0; i += 60) { const t = cpu(), k = app.practice; await turn(Math.min(60, W0 - i)); if (o.drill) console.log(`  frame ${i + 60}: rehearsals left ${k} -> ${app.practice}, ${fmt(cpu() - t)} ms`); } if (o.walk) { let k = 0; app.late.push(() => { if (k++ % 90 === 0 && !app.input.locked) { const p = app.ctx.player.pos, d = app.door, s = (k / 90) % 4; void app.player.walkTo([d.x + (s % 2 ? 1.6 : -1.6), d.z + (s < 2 ? 1 : -1)]); } }); }
if (o.prof) { await v.post('Profiler.enable'); await v.post('Profiler.setSamplingInterval', { interval: 200 }); await v.post('Profiler.start'); await turn(N); const { profile: p } = await v.post('Profiler.stop'), self = new Map(); for (const n of p.nodes) { const c = n.callFrame, k = `${c.functionName || '(nameless)'} ${c.url.includes('game.mjs') ? home(c.lineNumber + 1) + ':' + (c.lineNumber + 1) : c.url.slice(-20)}`; self.set(k, (self.get(k) ?? 0) + (n.hitCount ?? 0)); } const all = [...self.values()].reduce((a, b) => a + b, 0); for (const [k, x] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`${((x / all) * 100).toFixed(1).padStart(6)} %  ${k}`); }
const a = await measure('first', N); app.ctx.reveal.all(true); await turn(30); const b = await measure('later, in colour', N), warm = o.quick ? cold : await again();
console.log('ROW ' + JSON.stringify({ id, 'bytes first': a.bytes, 'bytes later': b.bytes, 'ms 50%': Math.max(a.p50, b.p50), 'ms 95%': Math.max(a.p95, b.p95), 'uploads/frame': Math.max(a.uploads, b.uploads), 'in all': a['uploads all'] + b['uploads all'], draws: Math.max(a.draws, b.draws), uniforms: Math.max(a.uniforms, b.uniforms), 'build cold': Math.round(cold.total), longest: Math.round(cold.longest), 'build warm': Math.round(warm.total), 'longest warm': Math.round(warm.longest), 'load js': Math.round(c1 - c0), start: Math.round(started - c1) }));
if (bad.length) console.log('  ' + [...new Set(bad)].slice(0, 6).join('\n  ')); process.exit(0);
