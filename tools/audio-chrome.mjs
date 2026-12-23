// Plays the real engine in headless Chrome and measures it: does music come out, without gaps or clicks, and what does it cost the page?
//   tools/slot.sh node tools/audio-chrome.mjs [--sec 12] [--scene shops] [--noworker] [--out /tmp/rec.wav]
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { args, open } from './chrome.mjs';
import { workerPlugin } from './worker-plugin.mjs';
import { clicks, loudness, stats, wav } from './audio-lib.mjs';

const a = args(), sec = +(a.sec ?? 12), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-audio-')), file = path.join(dir, 'index.html');
const js = (await esbuild.build({ stdin: { contents: `import { audio } from './src/audio/index.ts'; window.audio = audio; audio.init();`, resolveDir: path.resolve(import.meta.dirname, '..'), loader: 'ts' }, bundle: true, minify: true, write: false, format: 'iife', target: ['chrome109', 'safari16.4'], plugins: [workerPlugin] })).outputFiles[0].text;
console.log(`audio code with worker and fallback: ${(js.length / 1024).toFixed(0)} KB`);
fs.writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><body><script>
${a.noworker ? 'window.Worker = function () { throw new Error("no workers here"); };' : ''}
// a second pair of ears on the last cable before the loudspeaker
window.rec = []; const real = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination && !window.tap) { const c = this.context, t = window.tap = c.createScriptProcessor(4096, 2, 2); t.onaudioprocess = (e) => { window.rec.push([e.inputBuffer.getChannelData(0).slice(), e.inputBuffer.getChannelData(1).slice()]); }; real.call(this, t); real.call(t, c.destination); } return real.call(this, d, ...r); };
window.long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] });
</script><script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
const { page, close } = await open({ file, manual: false, args: ['--autoplay-policy=user-gesture-required'] });
try {
  const scene = a.scene ?? 'shops';
  await page.evaluate((s) => window.audio.scene(s, { layers: 0 }), scene); await page.waitForTimeout(1500);
  console.log('before the first click:', await page.evaluate(() => ({ context: !!window.audio.ctx, heard: window.rec.length })));
  await page.mouse.click(50, 50); await page.waitForTimeout(300); const t0 = await page.evaluate(() => performance.now());
  await page.waitForTimeout(3000); await page.evaluate(() => { window.audio.layers(3, 6); window.audio.cue('word'); }); await page.waitForTimeout(2500); await page.evaluate(() => { window.audio.layers(6, 6); window.audio.cue('solved'); window.audio.loop('snow', 1); });
  for (let i = 0; i < 12; i++) { await page.evaluate((i) => { window.audio.sfx('step', { on: 'snow', pan: i % 2 ? 0.2 : -0.2 }); window.audio.brush(0.2 + 0.06 * i); }, i); await page.waitForTimeout(180); }
  await page.evaluate(() => window.audio.brush(0)); await page.waitForTimeout(Math.max(0, sec - 9) * 1000);
  // a page that is busy for 0.6 s at a time must not starve the music
  await page.evaluate(() => { const e = performance.now() + 600; while (performance.now() < e); }); await page.waitForTimeout(1500);
  const r = await page.evaluate((t0) => { const n = window.rec.length * 4096, l = new Float32Array(n), q = new Float32Array(n); window.rec.forEach((c, i) => { l.set(c[0], i * 4096); q.set(c[1], i * 4096); }); const b64 = (f) => { const u = new Uint8Array(f.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }; return { l: b64(l), r: b64(q), stats: window.audio.stats, state: window.audio.ctx?.state, rate: window.audio.ctx?.sampleRate, long: window.long.filter((x) => x[0] > t0), heap: performance.memory?.usedJSHeapSize }; }, t0);
  const f = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, ch = [f(r.l), f(r.r)], L = loudness(ch), s = stats(ch);
  console.log(`state ${r.state} at ${r.rate} Hz | worker ${r.stats.worker} | pieces ${r.stats.chunks}, gaps ${r.stats.gaps}, last lead ${r.stats.ahead.toFixed(2)} s | longest single answer on the main thread ${r.stats.main.toFixed(2)} ms | long tasks after the click (one of 600 is ours): ${JSON.stringify(r.long)} | heap ${(r.heap / 1048576).toFixed(1)} MB`);
  console.log(`recorded ${(ch[0].length / r.rate).toFixed(1)} s: ${L.lufs.toFixed(1)} LUFS, peak ${s.peak.toFixed(1)} dB, dc ${s.dc.toExponential(1)}`); console.log('problems:', page.problems);
  // hidden tab: everything stops
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(500); const n0 = await page.evaluate(() => [window.audio.stats.chunks, window.audio.ctx.state]); await page.waitForTimeout(1500); const n1 = await page.evaluate(() => [window.audio.stats.chunks, window.audio.ctx.state]);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(900); const n2 = await page.evaluate(() => [window.audio.stats.chunks, window.audio.ctx.state]); console.log('hidden:', n0, '->', n1, '| shown again:', n2);
  if (a.out) wav(a.out, ch, r.rate); void clicks;
} finally { await close(); fs.rmSync(dir, { recursive: true, force: true }); }
