// Offline ears: renders the game's own audio code in node, puts it in its room, measures it, writes WAV files.
import fs from 'node:fs';
import { fft } from '../src/audio/dsp.ts';
import { BLOCK, Orchestra, Rack } from '../src/audio/orchestra.ts';
import { impulse } from '../src/audio/space.ts';

export const SR = 48000;
const racks = new Map(); const rack = (sr) => racks.get(sr) ?? racks.set(sr, new Rack(sr)).get(sr);

/** Runs an orchestra for `sec` seconds. at(t, orch) is called once per block. Returns dry and send, [l, r] each. */
export function run(theme, sec, o = {}, at) {
  const sr = o.sr ?? SR, orch = new Orchestra(theme, sr, rack(sr), o), n = Math.ceil((sec * sr) / BLOCK) * BLOCK, b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)), out = b.map(() => new Float32Array(n));
  if (o.log) orch.log = o.log; if (o.onNote) orch.onNote = o.onNote;
  for (let i = 0; i < n; i += BLOCK) { at?.(i / sr, orch); orch.render(b[0], b[1], b[2], b[3], BLOCK); for (let k = 0; k < 4; k++) out[k].set(b[k], i); }
  return { dry: [out[0], out[1]], send: [out[2], out[3]], sr };
}
const irs = new Map();
export const ir = (id, sr = SR) => irs.get(id + sr) ?? irs.set(id + sr, impulse(id, sr)).get(id + sr);
/** Block FFT convolution, same result as a ConvolverNode with normalize = false. */
export function convolve(x, h) {
  let N = 1; while (N < h.length * 2 || N < 65536) N <<= 1; const L = N - h.length + 1, out = new Float32Array(x.length + h.length), hr = new Float64Array(N), hi = new Float64Array(N); hr.set(h); fft(hr, hi);
  for (let p = 0; p < x.length; p += L) { const a = new Float64Array(N), b = new Float64Array(N); a.set(x.subarray(p, Math.min(x.length, p + L))); fft(a, b); for (let i = 0; i < N; i++) { const r = a[i] * hr[i] - b[i] * hi[i]; b[i] = a[i] * hi[i] + b[i] * hr[i]; a[i] = r; } fft(a, b, true); for (let i = 0; i < N && p + i < out.length; i++) out[p + i] += a[i]; }
  return out;
}
/** Same curve as the page's safety limiter: straight up to 0.7, then it bends, never past 1. */
export const ceiling = (x) => { const a = Math.abs(x); return a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3)); };
export function mixdown(r, space, wet = 1, limit = true) {
  const h = ir(space, r.sr), w = r.send.map((s, k) => convolve(s, h[k])); return r.dry.map((d, k) => { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i++) { const v = d[i] + w[k][i] * wet; o[i] = limit ? ceiling(v) : v; } return o; });
}
export function wav(file, [l, r], sr = SR) {
  const n = l.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  const q = (x) => Math.max(-32768, Math.min(32767, Math.round(x * 32767 + (Math.random() - Math.random()) * 0.5))); for (let i = 0; i < n; i++) { b.writeInt16LE(q(l[i]), 44 + i * 4); b.writeInt16LE(q(r[i]), 46 + i * 4); }
  fs.writeFileSync(file, b);
}
// ---- measuring ----
const biq = (x, [b0, b1, b2, a1, a2]) => { const y = new Float64Array(x.length); let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + z1; z1 = b1 * x[i] - a1 * v + z2; z2 = b2 * x[i] - a2 * v; y[i] = v; } return y; };
export function kweight(x, sr) { // ITU-R BS.1770 pre-filter, for any sample rate
  let G = 3.999843853973347, Q = 0.7071752369554196, f = 1681.974450955533, K = Math.tan((Math.PI * f) / sr), Vh = 10 ** (G / 20), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
  const y = biq(x, [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
  f = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan((Math.PI * f) / sr); a0 = 1 + K / Q + K * K; return biq(y, [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
}
/** Loudness (LUFS, gated) plus the loudest and the quietest 3 seconds. */
export function loudness(ch, sr = SR) {
  const w = ch.map((c) => kweight(c, sr)), hop = Math.round(0.1 * sr), n = Math.floor(w[0].length / hop), e = new Float64Array(n); for (let i = 0; i < n; i++) for (const c of w) for (let j = i * hop; j < (i + 1) * hop; j++) e[i] += c[j] * c[j];
  const win = (k) => { const o = []; for (let i = 0; i + k <= n; i++) { let s = 0; for (let j = 0; j < k; j++) s += e[i + j]; o.push(s / (k * hop)); } return o; }, L = (p) => -0.691 + 10 * Math.log10(p + 1e-12), mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const m = win(4), g1 = m.filter((p) => L(p) > -70), th = L(mean(g1)) - 10, g2 = g1.filter((p) => L(p) > th), st = win(30).map(L).sort((a, b) => a - b);
  return { lufs: L(mean(g2)), max3s: st[st.length - 1] ?? -99, min3s: st[0] ?? -99, max400: Math.max(...m.map(L)) };
}
export function stats(ch) { let pk = 0, dc = 0, e = 0, n = 0; for (const c of ch) for (const x of c) { const a = Math.abs(x); if (a > pk) pk = a; dc += x; e += x * x; n++; } return { peak: 20 * Math.log10(pk + 1e-12), dc: dc / n, rms: 10 * Math.log10(e / n + 1e-15) }; }
/** Share of energy per band, dB relative to the total. */
export function bands(ch, sr = SR, edges = [20, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000]) {
  const N = 8192, acc = new Float64Array(edges.length - 1), win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); let tot = 0;
  for (const c of ch) for (let p = 0; p + N <= c.length; p += N) { const a = new Float64Array(N), b = new Float64Array(N); for (let i = 0; i < N; i++) a[i] = c[p + i] * win[i]; fft(a, b); for (let k = 1; k < N / 2; k++) { const e = a[k] * a[k] + b[k] * b[k], f = (k * sr) / N; tot += e; for (let j = 0; j < acc.length; j++) if (f >= edges[j] && f < edges[j + 1]) { acc[j] += e; break; } } }
  return [...acc].map((x) => 10 * Math.log10(x / tot + 1e-12));
}
/** Sudden jumps that no instrument makes: compares each sample step with its surroundings. */
export function clicks(ch, sr = SR, th = 12) { const out = []; for (const c of ch) { let avg = 1e-4; for (let i = 2; i < c.length; i++) { const d = Math.abs(c[i] - 2 * c[i - 1] + c[i - 2]); if (d > th * avg && d > 0.02) { out.push(i / sr); i += 200; } avg += (d - avg) * 0.002; } } return out; }
