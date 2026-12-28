// Plays the real engine in headless Chrome and measures it: does music come out, without gaps or clicks, and what does it cost the page?
//   tools/slot.sh node tools/audio-chrome.mjs [--sec 12] [--scene shops] [--noworker] [--out /tmp/rec.wav]
//   … --cpu    also records a trace: the longest tasks of the page in processor time, which says more than wall time on a busy machine
//   … --log /tmp/hear/a1s1.log.json --to 120   plays the first two minutes of a place out of the diary of tools/audio-hear.mjs, in real time, and measures loudness and peak
//   … --tour   calls every scene, mood, cue, effect, loop and word function once in the real engine and says what went wrong
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { args, open } from './chrome.mjs';
import { workerPlugin } from './worker-plugin.mjs';
import { clicks, loudness, stats, wav } from './audio-lib.mjs';

const a = args(), sec = +(a.sec ?? 12), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-audio-')), file = path.join(dir, 'index.html');
const js = (await esbuild.build({ stdin: { contents: `import { audio } from './src/audio/index.ts'; import * as names from './src/audio/names.ts'; window.audio = audio; window.names = names; audio.init();`, resolveDir: path.resolve(import.meta.dirname, '..'), loader: 'ts' }, bundle: true, minify: true, write: false, format: 'iife', target: ['chrome109', 'safari16.4'], plugins: [workerPlugin] })).outputFiles[0].text;
console.log(`audio code with worker and fallback: ${(js.length / 1024).toFixed(0)} KB`);
fs.writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><body><script>
${a.noworker ? 'window.Worker = function () { throw new Error("no workers here"); };' : ''}
// a second pair of ears on the last cable before the loudspeaker
window.rec = []; const real = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) {
  if (d === this.context.destination && !window.tap) { // in the audio thread, not on the page: a page that is busy would lose pieces of the recording
    const c = this.context, g = window.tap = c.createGain(), src = "registerProcessor('tap', class extends AudioWorkletProcessor { constructor() { super(); this.a = [new Float32Array(4096), new Float32Array(4096)]; this.n = 0; } process(i) { const x = i[0]; for (let k = 0; k < 2; k++) if (x[k] || x[0]) this.a[k].set(x[k] || x[0], this.n); else this.a[k].fill(0, this.n, this.n + 128); this.n += 128; if (this.n === 4096) { this.port.postMessage(this.a.map((y) => y.slice())); this.n = 0; } return true; } });";
    real.call(this, g); const page = () => { const t = c.createScriptProcessor(16384, 2, 2), q = 4096; t.onaudioprocess = (e) => { const a = [0, 1].map((k) => e.inputBuffer.getChannelData(k)); for (let i = 0; i < 16384; i += q) window.rec.push(a.map((y) => y.slice(i, i + q))); }; real.call(g, t); real.call(t, c.destination); window.tapped = 'on the page'; };
    if (!c.audioWorklet) page(); else c.audioWorklet.addModule('data:text/javascript,' + encodeURIComponent(src)).then(() => { const t = new AudioWorkletNode(c, 'tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }); t.port.onmessage = (e) => { window.rec.push(e.data); }; real.call(g, t); real.call(t, c.destination); window.tapped = 'in the audio thread'; }).catch(page);
  }
  return real.call(this, d, ...r); };
window.long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] });
</script><script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
const { page, close, browser } = await open({ file, manual: false, args: ['--autoplay-policy=user-gesture-required'] });
if (a.log) { // the same calls at the same moments as in the play, and the same numbers as from the offline tool, or one of the two is wrong
  const { id, log } = JSON.parse(fs.readFileSync(a.log, 'utf8')), to = +(a.to ?? 120), L = [[], []];
  try {
    await page.evaluate((s) => { window.audio.settings({ music: 0.8, sfx: 0.9, muted: false }); window.audio.soon(s); }, log.find((x) => x[2] === 'scene' && x[3])?.[3]); await page.waitForTimeout(9000); await page.mouse.click(50, 50);
    await page.evaluate(({ log, to }) => { const c = window.audio.ctx, t0 = c.currentTime, w0 = performance.now(); let k = 0; /* by the clock of the sound: on a full machine it is slower than the one on the wall */ const tick = () => { const t = c.currentTime - t0; while (k < log.length && log[k][0] <= t) { const [, , f, ...x] = log[k++]; if (f === 'deaf') window.audio.deaf = x[0]; else if (f !== 'place' && f !== 'step') window.audio[f]?.(...x); } if (t < to) setTimeout(tick, 12); else { window.pace = (t * 1000) / (performance.now() - w0); window.done = true; } }; tick(); }, { log: log.filter((x) => x[0] < to), to });
    for (;;) { await page.waitForTimeout(4000); const [l, r, done] = await page.evaluate(() => { const done = !!window.done, b64 = (k) => { const c = window.rec.map((x) => x[k]), f = new Float32Array(c.length * 4096); c.forEach((x, i) => f.set(x, i * 4096)); const u = new Uint8Array(f.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, o = [b64(0), b64(1)]; window.rec = []; return [...o, done]; }); [l, r].forEach((x, k) => L[k].push(Buffer.from(x, 'base64'))); if (done) break; }
    const ch = L.map((x) => { const b = Buffer.concat(x); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }), m = loudness(ch), s = stats(ch), st = await page.evaluate(() => ({ ...window.audio.stats, rate: window.audio.ctx.sampleRate, pace: window.pace, tapped: window.tapped }));
    console.log(`${id} in Chrome, first ${to} s at ${st.rate} Hz: ${m.lufs.toFixed(1)} LUFS, loudest 3 s ${m.max3s.toFixed(1)}, peak ${s.peak.toFixed(1)} dB · pieces of music ${st.chunks}, gaps ${st.gaps}, the clock of the sound ran at ${(st.pace * 100).toFixed(0)} % of real time, recorded ${st.tapped} (${(ch[0].length / st.rate).toFixed(1)} s), problems ${JSON.stringify(page.problems.filter((x) => !/ScriptProcessor/.test(x)))}`); if (a.out) wav(a.out, ch, st.rate);
  } finally { await close(); fs.rmSync(dir, { recursive: true, force: true }); } process.exit(0);
}
try {
  const scene = a.scene ?? 'shops';
  await page.evaluate((s) => window.audio.scene(s, { layers: 0 }), scene); await page.waitForTimeout(1500);
  console.log('before the first click:', await page.evaluate(() => ({ context: !!window.audio.ctx, heard: window.rec.length })));
  if (a.cpu) await browser.startTracing(page, { categories: ['-*', 'toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', '__metadata'] });
  await page.mouse.click(50, 50); await page.waitForTimeout(300); const t0 = await page.evaluate(() => performance.now());
  await page.waitForTimeout(3000); await page.evaluate(() => { window.audio.layers(3, 6); window.audio.cue('word'); }); await page.waitForTimeout(2500); await page.evaluate(() => { window.audio.layers(6, 6); window.audio.cue('solved'); window.audio.loop('snow', 1); });
  for (let i = 0; i < 12; i++) { await page.evaluate((i) => { window.audio.sfx('step', { on: 'snow', pan: i % 2 ? 0.2 : -0.2 }); window.audio.brush(0.2 + 0.06 * i); }, i); await page.waitForTimeout(180); }
  await page.evaluate(() => window.audio.brush(0)); await page.waitForTimeout(Math.max(0, sec - 9) * 1000);
  if (a.tour) { const t = await page.evaluate(async () => {
    const { audio, names } = window, wait = (ms) => new Promise((r) => setTimeout(r, ms)), bad = [], go = async (what, f, ms) => { const t = performance.now(); try { f(); } catch (e) { bad.push(`${what}: ${e.message}`); } worst = Math.max(worst, performance.now() - t); n++; await wait(ms); }; let worst = 0, n = 0;
    for (const s of names.SCENES) { await go(s, () => audio.scene(s, { layers: 3, of: 5 }), 250); await go(`${s} full`, () => { audio.layers(5, 5); audio.folk(8); audio.intensity(0.8); }, 250); }
    for (const [s, ms] of [['shrine', ['day', 'night', 'both']], ['seasons', ['winter', 'winter+spring', 'all']], ['elders', ['apart', 'nearer', 'together']], ['finale', ['loud', 'quiet']]]) { audio.scene(s); for (const m of ms) await go(`mood ${m}`, () => audio.mood(m), 200); }
    audio.scene('seasons'); await go('mix', () => audio.mix({ winter: 1, spring: 0.25 }), 200);
    for (const c of names.CUES) await go(`cue ${c}`, () => audio.cue(c), 150);
    for (const k of [...'あかさたなはまやらわんがぱっー', 'きゃ']) await go(`beat ${k}`, () => audio.beat(k, 0.8, 0), 60); for (const w of ['box', 'all']) await go(`tune ${w}`, () => audio.tune('アナタへ', w), 300);
    for (const [s, w] of [['trailhead', 0], ['ferry', 2], ['shops', 1], ['steles', 3], ['tree', 0]]) { audio.scene(s, { layers: w, of: 5 }); await wait(400); await go(`yes in ${s}`, () => audio.yes(), 700); for (let k = 1; k <= 3; k++) await go(`yes ${k} of 3 in ${s}`, () => { audio.yes(k, 3, { pan: 0.4 }); audio.sfx('flood'); audio.cue(k < 3 ? 'word' : 'solved'); audio.sfx('strike'); audio.sfx('card'); }, 500); }
    await go('writing', () => { audio.writing(true); }, 200); for (let i = 0; i < 5; i++) await go(`stroke ${i}`, () => audio.stroke(i, i === 4, 0.2), 200); await go('writing over', () => audio.writing(false), 100); await go('fill, cork', () => audio.sfx('fill'), 300); await go('cork', () => audio.sfx('cork'), 100);
    await go('hurry', () => { audio.cue('steps'); audio.hurry(3); audio.sfx('step', { on: 'snow', delay: 0.3 }); }, 300); await go('skip', () => { audio.hurry(30); audio.sfx('boing'); audio.cue('solved'); }, 40); await go('over', () => audio.hurry(1), 600); await go('hold', () => { audio.hold(true); }, 200); await go('hold off', () => { audio.hold(false); }, 200);
    audio.scene('letter'); for (let i = 0; i < 69; i++) await go(`read ${i}`, () => audio.read(i), 40); for (const x of ['dai', 'suki', 'from']) await go(`read ${x}`, () => audio.read(x), 100);
    for (const s of names.SFX) await go(`sfx ${s}`, () => audio.sfx(s, { pan: 0.3, pitch: -2 }), 30); for (const on of ['stone', 'wood', 'grass', 'snow', 'water', 'leaves', 'paper']) await go(`step ${on}`, () => audio.sfx('step', { on }), 30); for (const who of ['stone', 'river', 'lantern', 'robot', 'frog', 'fox', 'gate', 'child']) await go(`say ${who}`, () => audio.sfx('say', { who }), 30);
    for (const l of names.LOOPS) { await go(`loop ${l}`, () => audio.loop(l, 0.6), 120); audio.loop(l, 0); }
    await go('hush', () => { audio.hush(0, 0.2); audio.hush(1, 0.2); audio.settings({ music: 0.5, sfx: 0.5, muted: true }); audio.settings({ music: 0.7, sfx: 0.8, muted: false }); audio.scene('trailhead', { layers: 2, of: 4 }); }, 2500);
    return { calls: n, bad, worst };
  }); console.log(`tour: ${t.calls} calls, longest call ${t.worst.toFixed(1)} ms, errors: ${JSON.stringify(t.bad)}`); }
  if (a.cpu) {
    const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents, main = new Set(ev.filter((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => `${e.pid}/${e.tid}`)), on = ev.filter((e) => e.ph === 'X' && e.tdur && main.has(`${e.pid}/${e.tid}`)), run = on.filter((e) => /RunTask$/.test(e.name)).sort((x, y) => y.tdur - x.tdur);
    console.log(`page tasks: ${run.length}, processor time ${(run.reduce((n, e) => n + e.tdur, 0) / 1e6).toFixed(2)} s in all; the longest:`); for (const t of run.slice(0, 6)) { const inside = on.filter((e) => e !== t && e.pid === t.pid && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && !/RunTask/.test(e.name)).sort((x, y) => y.tdur - x.tdur).slice(0, 3).map((e) => `${e.args?.data?.functionName || e.args?.data?.type || e.name} ${(e.tdur / 1000).toFixed(1)}`); console.log(`  ${(t.tdur / 1000).toFixed(1)} ms (${(t.dur / 1000).toFixed(0)} on the clock): ${inside.join(', ')}`); }
  }
  // a page that is busy for 0.6 s at a time must not starve the music
  await page.evaluate(() => { const e = performance.now() + 600; while (performance.now() < e); }); await page.waitForTimeout(1500);
  const r = await page.evaluate((t0) => { const n = window.rec.length * 4096, l = new Float32Array(n), q = new Float32Array(n); window.rec.forEach((c, i) => { l.set(c[0], i * 4096); q.set(c[1], i * 4096); }); const b64 = (f) => { const u = new Uint8Array(f.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }; return { l: b64(l), r: b64(q), stats: window.audio.stats, state: window.audio.ctx?.state, rate: window.audio.ctx?.sampleRate, long: window.long.filter((x) => x[0] > t0), heap: performance.memory?.usedJSHeapSize }; }, t0);
  const f = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, ch = [f(r.l), f(r.r)], L = loudness(ch), s = stats(ch);
  console.log(`state ${r.state} at ${r.rate} Hz | worker ${r.stats.worker} | pieces ${r.stats.chunks}, gaps ${r.stats.gaps}, last lead ${r.stats.ahead.toFixed(2)} s | longest single answer on the main thread ${r.stats.main.toFixed(2)} ms | long tasks after the click (wall time, so a busy machine counts too): ${JSON.stringify(r.long)} | heap ${(r.heap / 1048576).toFixed(1)} MB`);
  console.log(`recorded ${(ch[0].length / r.rate).toFixed(1)} s: ${L.lufs.toFixed(1)} LUFS, peak ${s.peak.toFixed(1)} dB, dc ${s.dc.toExponential(1)}`); console.log('problems:', page.problems);
  // hidden tab: everything stops
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(500); const n0 = await page.evaluate(() => [window.audio.stats.chunks, window.audio.ctx.state]); await page.waitForTimeout(1500); const n1 = await page.evaluate(() => [window.audio.stats.chunks, window.audio.ctx.state]);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(900); const n2 = await page.evaluate(() => [window.audio.stats.chunks, window.audio.ctx.state]); console.log('hidden:', n0, '->', n1, '| shown again:', n2);
  if (a.out) wav(a.out, ch, r.rate); void clicks;
} finally { await close(); fs.rmSync(dir, { recursive: true, force: true }); }
