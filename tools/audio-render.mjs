// Writes WAV previews of what the game plays, computed by the game's own code, room and limiter included.
//   node tools/audio-render.mjs [--out /home/claude/audio-preview] [--only grove,sfx,cues,loops] [--full 80]
// Themes: first the white world (12 s), then one more layer every 8 s, then everybody (--full seconds). Effects: every take, one after the other.
import fs from 'node:fs';
import path from 'node:path';
import { args } from './chrome.mjs';
import { SR, bands, loudness, mixdown, run, stats, wav } from './audio-lib.mjs';
import { cueSound } from '../src/audio/cues.ts';
import { CUES, SCENES } from '../src/audio/names.ts';
import { Rack } from '../src/audio/orchestra.ts';
import { LOOP_SOUNDS, SOUNDS, brushLoop } from '../src/audio/sfx.ts';
import { LAYERS, THEMES } from '../src/audio/themes/index.ts';

const a = args(), out = a.out ?? '/home/claude/audio-preview', only = typeof a.only === 'string' ? a.only.split(',') : null, want = (k, group) => !only || only.includes(k) || only.includes(group), rows = [];
const report = (name, ch, extra = '') => { const L = loudness(ch), s = stats(ch); rows.push(`${name.padEnd(26)} ${(ch[0].length / SR).toFixed(1).padStart(6)} s  ${L.lufs.toFixed(1).padStart(6)} LUFS  loudest 3 s ${L.max3s.toFixed(1).padStart(6)}  peak ${s.peak.toFixed(1).padStart(6)} dB ${extra}`); console.log(rows[rows.length - 1]); };
for (const d of ['themes', 'cues', 'effects', 'loops']) fs.mkdirSync(path.join(out, d), { recursive: true });
const pair = (ch) => (ch.length === 1 ? [ch[0].map((x) => x * 0.707), ch[0].map((x) => x * 0.707)] : ch);
/** Dry sound plus the room of the place, as the page mixes it. */
const inRoom = (ch, space, send) => mixdown({ dry: ch, send: ch.map((c) => c.map((x) => x * send)), sr: SR }, space);

for (const [i, id] of SCENES.entries()) {
  if (!want(id, 'themes')) continue; const th = THEMES[id], start = 12, step = 8, full = +(a.full ?? 80), sec = start + step * (LAYERS - 1) + full; let n = 0;
  const calm = !th.void, x = mixdown(run(th, sec, { layers: calm ? LAYERS : 0, seed: 5 }, (t, o) => { const k = calm || t < start ? n : Math.min(LAYERS, 1 + Math.floor((t - start) / step)); if (k !== n) { n = k; o.layers(k); } }), th.space);
  const fade = SR * 3; for (const c of x) for (let k = 0; k < fade; k++) c[c.length - 1 - k] *= k / fade; const name = `${String(i + 1).padStart(2, '0')}-${id}`; wav(path.join(out, 'themes', name + '.wav'), x); report(name, x, bands(x).map((b) => b.toFixed(0)).join(' '));
}
const rack = new Rack(SR);
for (const c of CUES) { if (!want(c, 'cues')) continue; for (const [act, sc] of [['stone', 'grove'], ['river', 'ferry'], ['lantern', 'shops'], ['summit', 'steles'], ['home', 'title']]) {
  if (['wind', 'fold', 'unfold', 'treelight', 'name', 'twist', 'delivered'].includes(c) && act !== 'home') continue; const parts = []; for (let s = 0; s < (c === 'word' ? 8 : 1); s++) { const g = cueSound(c, sc, s, SR, rack); let r; do r = g.next(); while (!r.done); parts.push(r.value); }
  const gap = c === 'word' ? 0.9 : 0, len = Math.max(...parts.map((p, k) => k * gap * SR + p[0].length)) + SR * 2, x = [0, 1].map(() => new Float32Array(Math.ceil(len))); parts.forEach((p, k) => p.forEach((q, ci) => { const o = Math.round(k * gap * SR); for (let j = 0; j < q.length; j++) x[ci][o + j] += q[j]; })); const y = inRoom(x, THEMES[sc].space, 0.34); const name = `${c}-${act}`; wav(path.join(out, 'cues', name + '.wav'), y); report(name, y); } }
for (const [k, s] of Object.entries(SOUNDS)) { if (!want(k, 'sfx')) continue; const takes = Array.from({ length: s.takes }, (_, i) => { const r = s.make(SR, i); return pair(r.stereo ? [r.l, r.r] : [r.l]); }), gap = 0.45 * SR, len = takes.reduce((n, t) => n + t[0].length + gap, SR), x = [0, 1].map(() => new Float32Array(Math.ceil(len))); let p = 0; for (const t of takes) { t.forEach((c, i) => x[i].set(c, Math.round(p))); p += t[0].length + gap; } const y = inRoom(x, k.startsWith('step') || k.startsWith('land') ? 'snow' : 'valley', s.send), name = k.replace(':', '-'); wav(path.join(out, 'effects', name + '.wav'), y); report(name, y); }
for (const [k, f] of Object.entries({ ...LOOP_SOUNDS, brush: brushLoop })) { if (!want(k, 'loops')) continue; const c = f(SR), n = 14 * SR, x = [0, 1].map((i) => { const s = c[Math.min(i, c.length - 1)], o = new Float32Array(n); for (let j = 0; j < n; j++) o[j] = s[j % s.length]; return o; }); wav(path.join(out, 'loops', k + '.wav'), x); report(k, x); }
fs.writeFileSync(path.join(out, only ? 'last.txt' : 'levels.txt'), rows.join('\n') + '\n');
