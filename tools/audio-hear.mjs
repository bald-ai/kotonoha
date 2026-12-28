// Hears a play-through without a browser and without ears.
//   nice -n 15 node tools/audio-hear.mjs a1s1 a1s2          play each place (tools/dry.mjs), run the game's real sound module over it, measure, draw
//     --pace 8      seconds she looks and thinks after every step of the play file (a bot is much faster than she is)
//     --again       don't play again, use the log of last time (/tmp/hear/a1s1.log.json): for tuning gains and recipes
//     --rate 24000  samples per second. 24000 is half the work and enough for loudness; 48000 for the final word
//     --wav         also writes the sound itself · --from 60 --to 120  only this part · --dir /tmp/hear
//     --climb act1  the places one after another in one engine, as she plays them: what is still in memory, what has to be made again
//     --fps 2 --speed 4  on a page that draws only twice a second, with a worker four times as slow: does the music rest or stutter?
//     --die 30      the system takes the worker away after 30 seconds: does the music come back?
//     --tail 120    seconds she stays after the last step of the play file (the credits)
//     --seed 3      another evening: other gusts of wind, another order of tunes
//   node tools/audio-hear.mjs --table                       one line per place out of everything measured so far
// How: src/audio/index.ts runs unchanged on a small Web Audio machine (tools/audio-web.mjs) with a worker that costs what it really costs, so what comes
// too late here comes too late for her. tools/audio-look.py puts the rooms behind it, measures and draws <place>.png.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { args } from './chrome.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), o = args(), dir = String(o.dir ?? '/tmp/hear'), sr = Number(o.rate ?? 24000), SPEED = Number(o.speed ?? 1), FPS = Number(o.fps ?? 0); fs.mkdirSync(dir, { recursive: true });
const ORDER = ['prologue', 'a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a3s1', 'a3s2', 'a3s3', 'a3s4', 'a4s1', 'a4s2', 'a4s3', 'a4s4'];
const py = (...a) => spawnSync('python3', [path.join(root, 'tools/audio-look.py'), ...a], { stdio: 'inherit' });
if (o.table) process.exit(py('--table', dir, ...ORDER).status ?? 1);
const list = o.all ? ORDER : o._; if (!list.length) { console.error('which place? node tools/audio-hear.mjs a1s1'); process.exit(2); }

// ---- 1. play it and write down every call ----
async function record(id) {
  const file = path.join(dir, `${id}.log.json`); if (o.again && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!process.env.KOTONOHA_DRY) { // playing takes half a gigabyte: it waits for its turn with all the other dry plays, listening does not
    const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), id, '--only-play', '--dir', dir, '--pace', String(o.pace ?? 8), ...(o.until ? ['--until', String(o.until)] : []), ...(o.tail ? ['--tail', String(o.tail)] : [])], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } });
    if (r.status) throw new Error(`${id}: could not be played`); return JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  const { player } = await import('./dry.mjs'), { play } = await import('./player.mjs'), open = await player({ hear: true }), b = await open(id, {}); let bad = '';
  try { await play(b, id, { pace: Number(o.pace ?? 8), until: o.until }); } catch (e) { bad = e.message.split('\n')[0]; }
  await b.step(Number(o.tail ?? 6)).catch(() => {}); const log = await b.sounds(); await b.close(); if (bad) console.log(`${id}: played only this far: ${bad}`); if (!log?.length) throw new Error(`${id}: no sound was asked for`);
  const x = { id, log, bad }; fs.writeFileSync(file, JSON.stringify(x)); return x;
}

// ---- 2. the sound module on a Web Audio machine ----
async function engine() {
  const esbuild = await import('esbuild'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-hear-')), out = path.join(tmp, 'audio.mjs');
  await esbuild.build({
    stdin: { contents: "export { audio } from './src/audio/index.ts'; export * from './src/audio/core.ts'; export { SOUNDS } from './src/audio/sfx.ts'; export { THEMES } from './src/audio/themes/index.ts'; export { impulse } from './src/audio/space.ts';", resolveDir: root, loader: 'ts' },
    outfile: out, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', define: { setTimeout: '__later', clearTimeout: '__forget', 'performance.now': '__now', 'Date.now': '__now', 'Math.random': '__rand' },
    plugins: [{ name: 'hear', setup(b) {
      b.onResolve({ filter: /\?worker$/ }, () => ({ path: 'none', namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default ""' }));
      b.onLoad({ filter: /audio\/core\.ts$/ }, (a) => ({ loader: 'ts', contents: fs.readFileSync(a.path, 'utf8').replace(/RATE = 48000/, `RATE = ${sr}`).replace(/CHUNK = 16384/, `CHUNK = ${sr < 40000 ? 8192 : 16384}`) }));
      if (sr < 40000) b.onLoad({ filter: /audio\/index\.ts$/ }, (a) => ({ loader: 'ts', contents: fs.readFileSync(a.path, 'utf8').replace(/STOCK_MB = (\d+), PIECES_MB = (\d+)/, (_, x, y) => `STOCK_MB = ${(x * sr) / 48000}, PIECES_MB = ${(y * sr) / 48000}`) })); // half the samples, half the memory: the same things are thrown away
    } }],
  }); await esbuild.stop(); const m = await import(pathToFileURL(out).href); fs.rmSync(tmp, { recursive: true, force: true }); return m;
}
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16), read = (f) => fs.readFileSync(path.join(root, 'src/audio', f), 'utf8');
/** What a buffer depends on: a change of one recipe must not make a thousand others again. */
function recipes() {
  const sfx = read('sfx.ts'), base = ['dsp.ts', 'studio.ts', 'modal.ts', 'pluck.ts', 'perc.ts'].map(read).join(''), i = sfx.indexOf('export const SOUNDS'), j = sfx.indexOf('// ---- things that go on'), by = new Map(), kit = sha(base + sfx.slice(0, i) + sfx.slice(i, sfx.indexOf('// ---- paper and fox')));
  for (const part of [sfx.slice(i, j), sfx.slice(j)]) { let key = ''; for (const l of part.split('\n')) { const m = /^ {2}(\w+): /.exec(l); if (m) key = m[1]; if (key) by.set(key + (part[0] === '/' ? '~' : ''), (by.get(key + (part[0] === '/' ? '~' : '')) ?? '') + l); if (/^\}/.test(l)) key = ''; } }
  const tunes = sha(base + ['orchestra.ts', 'flute.ts', 'pad.ts', 'score.ts', 'kana.ts', 'read.ts', 'wind.ts'].map(read).join('')), cues = read('cues.ts'), space = sha(read('space.ts') + read('dsp.ts') + read('core.ts'));
  const songs = sha(read('tunes.ts') + fs.readdirSync(path.join(root, 'src/audio/themes')).map((f) => read(`themes/${f}`)).join(''));
  return (q) => { const k = q.key ?? q.name ?? q.space; if (q.t === 'room') return space + k; if (q.t === 'sound') return kit + sha(k.startsWith('life:') ? read('life.ts') : by.get(k.split(':')[0]) ?? read('detours.ts') + read('yesno.ts')) + k + q.take; if (q.t === 'loop') return kit + sha(by.get(`${k}~`) ?? '') + k; const [kind, name] = k.split('/'); return tunes + (kind === 'cue' ? (/^(word|colour|solved)$/.test(name) ? songs : '') + sha(cues.slice(0, cues.indexOf('export function* cueSound')) + (cues.match(new RegExp(`name === '${name}'[\\s\\S]*?\\n(?=  if \\(name|  \\/\\/|  return)`))?.[0] ?? cues)) : sha(cues + (kind === 'yes' || kind === 'card' ? read('yesno.ts') : ''))) + k; };
}
const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };

async function hear({ id, log, bad }) {
  const { Context, Q, page } = await import('./audio-web.mjs'), { kweight } = await import('./audio-lib.mjs'); let clock = 0, seed = 7; const HEAD = 12; globalThis.__rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
  const P = page(() => clock); { const f = globalThis.__now; globalThis.__now = () => f() + Number(o.seed ?? 0) * 977; } const recipe = recipes(), store = path.join(dir, `buffers-${sr}`), work = { ms: 0, by: {} }; fs.mkdirSync(store, { recursive: true });
  let m, burned = 0; const box = [];
  globalThis.Worker = class { // one processor core of its own, with its own clock
    constructor() { const me = this; this.t = this.born = clock; class Mine extends m.Core { *make(q) {
      if (!['room', 'sound', 'loop', 'piece'].includes(q.t)) { yield* super.make(q); return; }
      const f = path.join(store, sha(recipe(q)) + '.bin'), tag = `${q.t}:${q.key ?? q.name ?? q.space}${q.t === 'sound' ? `#${q.take}` : ''}`; let ch, cost;
      if (fs.existsSync(f)) { const b = fs.readFileSync(f), n = b.readUInt32LE(0), h = JSON.parse(b.toString('utf8', 4, 4 + n)); cost = h.cost; let p = 4 + n; ch = h.len.map((k) => { const x = new Float32Array(b.buffer.slice(b.byteOffset + p, b.byteOffset + p + k * 4)); p += k * 4; return x; }); }
      else { const g = super.make(q), c0 = cpu(), keep = this.send; let got; this.send = (a) => { got = a; }; let r; do { r = g.next(); } while (!r.done); this.send = keep; cost = cpu() - c0; ch = got.ch; let h = JSON.stringify({ tag, cost, len: ch.map((c) => c.length) }); while (Buffer.byteLength(h) % 4) h += ' '; const n = Buffer.alloc(4); n.writeUInt32LE(Buffer.byteLength(h)); fs.writeFileSync(f, Buffer.concat([n, Buffer.from(h), ...ch.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength))])); }
      for (const c of ch) { c.tag = tag; c.keep = true; } for (let left = cost; left > 0; left -= 6) { burned += Math.min(6, left); if (left > 6 && q.t !== 'sound' && q.t !== 'loop') yield; } // what is made in one go blocks the others here, too
      (work.by[q.t] ??= [0, 0])[0]++; work.by[q.t][1] += cost; this.send({ ...q, ch });
    } } this.core = new Mine((a) => { box.push([me.t, a]); }); }
    postMessage([q, soon]) { this.core.ask(q, soon); }
    turn() { if (o.die && clock - HEAD > +o.die && this.born - HEAD < +o.die) return; while (this.t < clock) { burned = 0; const c0 = cpu(); if (!this.core.jobs.length) { this.t = clock; break; } const k = this.core.jobs[0]; this.core.run(0); const c = (burned || cpu() - c0) * SPEED; if (!burned) { (work.by.music ??= [0, 0])[1] += c; } void k; work.ms += c; this.t += c / 1000; for (const x of box) x[0] = Math.max(x[0], x.done ? 0 : this.t), (x.done = true); } while (box.length && box[0][0] <= clock) this.onmessage({ data: box.shift()[1] }); }
    terminate() {}
  };
  m = await engine(); const { audio, SOUNDS } = m; let W; const real = globalThis.Worker; globalThis.Worker = class extends real { constructor(...a) { super(...a); W = this; } };
  // the last curve of the page: what stands at 1 when WIDE goes in
  const WIDE = Number(/const WIDE = (\d+)/.exec(read('index.ts'))[1]); const ceil = /const BEND = ([\d.]+), ROOM = ([\d.]+)/.exec(read('index.ts')).slice(1).map(Number);
  const plays = [], asked = [], wait = [], live = new Set(), kin = new Map(); let what = null, c;
  const cum = (b) => { let x = kin.get(b); if (!x) { const h = sr / 100, n = Math.ceil(b.length / h) + 1, e = new Float64Array(n + 1); for (let k = 0; k < Math.min(2, b.numberOfChannels); k++) { const y = kweight(b.getChannelData(k), sr); for (let i = 0; i < y.length; i++) e[Math.floor(i / h) + 1] += y[i] * y[i]; } for (let i = 0; i < n; i++) e[i + 1] += e[i]; kin.set(b, (x = e)); } return x; };
  const upto = (e, p) => { const x = p / (sr / 100), i = Math.min(e.length - 1, Math.floor(x)); return e[i] + ((e[i + 1] ?? e[i]) - e[i]) * (x - i); };
  const route = (s) => { let g = 1, pan = false, n = s.outs[0]; for (; n && n !== s.c.destination; n = n.outs[0]) { if (n.gain) g *= n.gain.b; if (n.pan) pan = true; } return n ? [g, pan] : null; }; // null: it has just ended and is taken off already
  const wired = () => { c = audio.ctx; c.onstart = (s) => { const tag = s.buffer.tag; if (!tag) return; const p = { t: clock - HEAD + (s.t0 - c.frame) / sr, tag, dur: s.loop ? 0 : s.buffer.duration / s.playbackRate.value, first: Math.abs(s.buffer.getChannelData(0)[Math.floor(s.p)]), s }; plays.push(p); live.add(p); p.at = s.p; p.way = route(s); if (what) { what.ok = true; what.late = 0; } else { const base = tag.replace(/^(sound|piece):/, '').replace(/#\d+$/, ''), w = wait.findIndex((x) => base === x.key || base.startsWith(x.key + '/')); if (w >= 0) { wait[w].ok = true; wait[w].late = clock - HEAD - wait[w].t; wait.splice(w, 1); } } }; };
  const T = [], sums = { music: [], fx: [], all: [] }, K = {}; // K-weighted energy every 100 ms
  const kf = () => { const G = 10 ** (3.999843853973347 / 20), V = G ** 0.4996667741545416; let k = Math.tan((Math.PI * 1681.974450955533) / sr), q = 0.7071752369554196, a0 = 1 + k / q + k * k; const A = [(G + (V * k) / q + k * k) / a0, (2 * (k * k - G)) / a0, (G - (V * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]; k = Math.tan((Math.PI * 38.13547087602444) / sr); q = 0.5003270373238773; a0 = 1 + k / q + k * k; const B = [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0], z = new Float64Array(4); return (x, g) => { let e = 0; for (let i = 0; i < Q; i++) { const v = x[i] * g, y = A[0] * v + z[0]; z[0] = A[1] * v - A[3] * y + z[1]; z[1] = A[2] * v - A[4] * y; const w = B[0] * y + z[2]; z[2] = B[1] * y - B[3] * w + z[3]; z[3] = B[2] * y - B[4] * w; e += w * w; } return e; }; };
  for (const k of Object.keys(sums)) K[k] = { f: [kf(), kf()], e: 0 };
  const fd = fs.openSync(path.join(dir, `${id}.dry.f32`), 'w'), rooms = new Map(), chunkOf = () => ({ b: new Float32Array(Q * 2 * 512), n: 0 }), D = chunkOf(), put = (f, d, l, r, g) => { for (let i = 0; i < Q; i++) { d.b[d.n++] = l ? l[i] * g : 0; d.b[d.n++] = l ? (r ?? l)[i] * g : 0; } if (d.n === d.b.length) { fs.writeSync(f, Buffer.from(d.b.buffer)); d.n = 0; } }, flush = (f, d) => { fs.writeSync(f, Buffer.from(d.b.buffer, 0, d.n * 4)); fs.closeSync(f); };
  const end = log[log.length - 1][0] + 8, from = Number(o.from ?? -1e9), to = Math.min(end, Number(o.to ?? 1e9)), tick = Math.round((0.1 * sr) / Q); let k = 0, blocks = 0, frames = 0; const dt = Q / sr, t0 = Date.now(), c0 = cpu();
  const first = log.find((x) => x[2] === 'scene' && x[3]); let early = false;
  clock = 0; audio.settings({ music: 0.8, sfx: 0.9, muted: false }); audio.init();
  while (clock - HEAD < to) {
    const t = clock - HEAD; if (!audio.ctx && t >= -11) { P.fire('pointerdown'); await null; await null; wired(); }
    const awake = !FPS || Math.floor(clock * FPS) !== Math.floor((clock - dt) * FPS); if (c) c.asleep = !awake; // a page that draws slowly hears of everything late
    let told = false; if (awake) { P.run(); W?.turn(); } if (!early && first && t >= first[0] - 2) { early = true; audio.soon?.(first[3]); } // the engine says two seconds ahead, while the ink is closed, which place comes next
    while (awake && k < log.length && log[k][0] <= t) {
      told = true; const [at, place, f, ...a] = log[k++]; if (f === 'place' || f === 'step') continue; if (f === 'deaf') { audio.deaf = a[0]; continue; }
      if (['sfx', 'cue', 'beat', 'tune', 'read', 'yes'].includes(f)) {
        const q = (f === 'yes' ? a[2] : a[1]) ?? {}, key = f === 'sfx' ? (a[0] === 'step' || a[0] === 'land' ? `${a[0]}:${q.on ?? 'paper'}` : a[0] === 'say' ? `say:${q.who ?? 'stone'}` : a[0]) : null, sh = key && audio.shelf.get(key), gap = key && sh && c.currentTime - sh.at < (SOUNDS[key]?.gap ?? 0) / 1000 && !q.delay; what = { t: at, place, f, name: f === 'yes' ? 'yes' : String(a[0]), key: key ?? '', o: f === 'sfx' ? q : f === 'beat' ? { gain: a[1], pan: a[2], delay: a[3] } : a[1] !== undefined ? { who: a[1] } : {}, ok: false, late: null, why: '' }; asked.push(what); const w = what, twice = f === 'cue' && audio.told.name === a[0] && c.currentTime - audio.told.at < 1.5, great = audio.great; audio[f](...a); what = null;
        if (!w.ok && f === 'cue' && a[0] === 'act' && audio.guest) w.ok = true; // (an orchestra plays it)
        if (!w.ok) { if (gap || (twice && !audio.late.has(`cue/${a[0]}/${audio.here()}/0`))) w.why = 'gap'; else if (f === 'cue' && !(a[0] === 'act' && audio.guest) && audio.great === great) w.why = 'a greater one has just begun'; else if (audio.deaf) w.why = 'deaf'; else if (f === 'sfx' && !SOUNDS[key]) w.why = 'no such sound'; else { w.why = 'not ready'; if (f !== 'sfx') w.key = f === 'cue' ? `cue/${a[0]}` : f === 'yes' ? 'yes' : `${f}/${a[0]}`; wait.push(w); } }
      } else audio[f](...a);
    }
    if (told) { await null; await null; }
    if (c) {
      const d = c.turn(), g = audio.master.gain.b; if (t >= from) { put(fd, D, d?.o[0], d?.n > 1 ? d.o[1] : null, WIDE); frames += Q; for (const [i] of c.rooms()) { let r = rooms.get(i); if (!r) { const n = rooms.size, seen = [...c.rooms().get(i)].sort((x, y) => x[0] - y[0]); rooms.set(i, (r = { at: frames - Q, file: `${id}.room${n}.f32`, d: chunkOf(), ir: seen, f: fs.openSync(path.join(dir, `${id}.room${n}.f32`), 'w') })); } r.ir = c.rooms().get(i).length > r.ir.length ? [...c.rooms().get(i)] : r.ir; for (let z = r.at + r.count * Q; r.count !== undefined && z < frames - Q; z += Q) { put(r.f, r.d, null, null, 0); r.count++; } r.count = (r.count ?? 0) + 1; put(r.f, r.d, i.n ? i.o[0] : null, i.n > 1 ? i.o[1] : null, g * WIDE); } }
      const M = audio.music, F = audio.fx, G = g * WIDE; if (M.n && M.q === c.block) { K.music.e += K.music.f[0](M.o[0], G) + K.music.f[1](M.o[1], G); } if (F.n && F.q === c.block) K.fx.e += K.fx.f[0](F.o[0], G) + K.fx.f[1](F.n > 1 ? F.o[1] : F.o[0], G); if (d?.n) K.all.e += K.all.f[0](d.o[0], WIDE) + K.all.f[1](d.n > 1 ? d.o[1] : d.o[0], WIDE);
      if (blocks % tick === tick - 1 && t >= from) { for (const n in sums) { sums[n].push(+(K[n].e / (tick * Q)).toExponential(4)); K[n].e = 0; } const l = []; for (const p of live) { const s = p.s, e = cum(s.buffer), [g2, pan] = (p.way = route(s) ?? p.way ?? [0, false]); let z = upto(e, s.p) - upto(e, p.at); if (s.p < p.at) z += upto(e, s.buffer.length); p.at = s.p; z *= g2 * g2 * WIDE * WIDE * (s.buffer.numberOfChannels === 1 && !pan ? 2 : 1); const x = z / (tick * Q); p.max = Math.max(p.max ?? 0, x); p.sum = (p.sum ?? 0) + x; if (x > 1e-8) l.push([plays.indexOf(p), +x.toExponential(3)]); if (s.over) live.delete(p); } T.push(l); }
      blocks++;
    }
    clock += dt; if (blocks % 2000 === 0) await null; for (let i = wait.length - 1; i >= 0; i--) if (t - wait[i].t > 4) wait.splice(i, 1);
  }
  flush(fd, D); const R = []; let n = 0; for (const r of rooms.values()) { flush(r.f, r.d); const len = Math.max(...r.ir.map(([d, b]) => Math.round(d * sr) + b.length)), x = [0, 1].map(() => new Float32Array(len)); for (const [d, b] of r.ir) for (let q = 0; q < 2; q++) { const p = Math.round(d * sr), y = b.getChannelData(q); for (let i = 0; i < y.length; i++) x[q][p + i] += y[i]; } const f = `${id}.ir${n++}.f32`; fs.writeFileSync(path.join(dir, f), Buffer.concat(x.map((y) => Buffer.from(y.buffer)))); R.push({ file: r.file, at: r.at, ir: f, len }); }
  const start = Math.max(from, -11), res = { id, bad, sr, ceil, start, tick: (tick * Q) / sr, frames, rooms: R, log: log.filter((x) => ['place', 'step', 'scene', 'layers', 'mood', 'mix', 'folk', 'intensity', 'hush', 'deaf', 'loop', 'cue', 'tune'].includes(x[2])), asked: asked.map((a) => ({ ...a, late: a.late === null ? null : +a.late.toFixed(3) })), plays: plays.map((p) => ({ t: +p.t.toFixed(3), tag: p.tag, dur: +p.dur.toFixed(2), max: p.max ?? 0, sum: p.sum ?? 0, first: +p.first.toFixed(4) })), who: T, sums, work: { ms: Math.round(work.ms), by: work.by }, gaps: audio.stats.gaps, memory: { effects: audio.bytes, pieces: audio.heap, kept: [...audio.pieces].map(([k, b]) => [k, Math.round((b.length * b.numberOfChannels) / 256)]) }, seconds: +(to - start).toFixed(1), cost: [Date.now() - t0, Math.round(cpu() - c0)] };
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(res)); return res;
}
/** Several places behind one another as one evening: each log up to the moment when the next place begins. */
async function climb(ids) {
  const all = []; let t0 = 0; for (const [i, id] of ids.entries()) { const { log } = await record(id), from = i ? log.find((x) => x[2] === 'place')?.[0] ?? log[0][0] : 0, next = ids[i + 1], cut = log.find((x) => x[2] === 'place' && x[3] === next)?.[0] ?? log.at(-1)[0] + 1; for (const x of log) if (x[0] >= from && x[0] < cut) all.push([t0 + x[0] - from, ...x.slice(1)]); t0 += cut - from; }
  return { id: String(o.climb === true ? 'climb' : o.climb), log: all, bad: '' };
}
if (o['only-play']) { await record(list[0]); process.exit(0); }
if (o.climb) { const r = await hear(await climb(list)); console.log(`${r.id}: ${r.seconds} s heard in ${(r.cost[0] / 1000).toFixed(0)} s (${(r.cost[1] / 1000).toFixed(0)} s of processor), worker ${(r.work.ms / 1000).toFixed(1)} s, gaps ${r.gaps}`); process.exit(py(path.join(dir, `${r.id}.json`)).status ?? 0); }
if (list.length > 1) { for (const id of list) { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), id, ...process.argv.slice(2).filter((x) => !list.includes(x) && x !== '--all')], { stdio: 'inherit' }); if (r.status) console.log(`${id}: failed`); } py('--table', dir, ...ORDER); }
else { const r = await hear(await record(list[0])); console.log(`${r.id}: ${r.seconds} s heard in ${(r.cost[0] / 1000).toFixed(0)} s (${(r.cost[1] / 1000).toFixed(0)} s of processor), worker ${(r.work.ms / 1000).toFixed(1)} s, gaps ${r.gaps}`); process.exit(py(path.join(dir, `${r.id}.json`), ...(o.wav ? ['--wav'] : [])).status ?? 0); }
