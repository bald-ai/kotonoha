// Quick look at paper things and at the Hand without a browser: a little software renderer (flat colour, light, ink line at every outline).
//   node src/game/pool/demo/preview.mjs things cat,dog,crab out.png [cell=300] [yaw=40] [open=1]
//   node src/game/pool/demo/preview.mjs hand open,offer,fist,wave@0.4 out.png [cell=300]
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
const [mode, what, out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((r) => r.split('=')));
const src = `export { MODELS, hasModel } from './src/game/pool/models'; export { Thing } from './src/game/pool/thing'; export { Hand } from './src/game/pool/hand'; export { Vector3 } from 'three';`;
const r = await esbuild.build({ stdin: { contents: src, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.glsl': 'text', '.woff2': 'binary' }, alias: { three: path.join(root, 'node_modules/three/build/three.core.js') }, logLevel: 'error' });
const K = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const S = Number(opt.cell ?? 300), tiles = [];
function draw(mesh, joints, o) { // o: { cx, cy, w, pitch }
  const g = mesh.geometry, P = g.getAttribute('position').array, C = g.getAttribute('color').array, A = g.getAttribute('aux').array, B = g.getAttribute('bone').array, I = g.index.array, n = P.length / 3, V = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const w = B[i * 4 + 2] / 255; for (let row = 0; row < 3; row++) { let s = 0; for (const [b, k] of [[B[i * 4], 1 - w], [B[i * 4 + 1], w]]) { if (!k) continue; const o2 = b * 12 + row * 4; s += k * (joints[o2] * P[i * 3] + joints[o2 + 1] * P[i * 3 + 1] + joints[o2 + 2] * P[i * 3 + 2] + joints[o2 + 3]); } V[i * 3 + row] = s; } }
  const px = new Float32Array(S * S * 3).fill(0.93), z = new Float32Array(S * S).fill(-1e9), id = new Int16Array(S * S).fill(-1), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), k = S / o.w, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = V[i * 3], y = V[i * 3 + 1], q = V[i * 3 + 2]; X[i] = S / 2 + (x - o.cx) * k; Y[i] = S / 2 - ((y - o.cy) * cp - q * sp) * k; Z[i] = q * cp + y * sp; }
  const L = [-0.45, 0.65, 0.6], ll = Math.hypot(...L);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]); if (ar >= 0) continue; // back side
    const ux = V[b * 3] - V[a * 3], uy = V[b * 3 + 1] - V[a * 3 + 1], uz = V[b * 3 + 2] - V[a * 3 + 2], vx = V[c * 3] - V[a * 3], vy = V[c * 3 + 1] - V[a * 3 + 1], vz = V[c * 3 + 2] - V[a * 3 + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; const li = 0.72 + 0.36 * Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nl / ll);
    const x0 = Math.max(0, Math.floor(Math.min(X[a], X[b], X[c]))), x1 = Math.min(S - 1, Math.ceil(Math.max(X[a], X[b], X[c]))), y0 = Math.max(0, Math.floor(Math.min(Y[a], Y[b], Y[c]))), y1 = Math.min(S - 1, Math.ceil(Math.max(Y[a], Y[b], Y[c])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w0 = ((X[b] - x - 0.5) * (Y[c] - y - 0.5) - (Y[b] - y - 0.5) * (X[c] - x - 0.5)) / ar, w1 = ((X[c] - x - 0.5) * (Y[a] - y - 0.5) - (Y[c] - y - 0.5) * (X[a] - x - 0.5)) / ar, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue; const d = w0 * Z[a] + w1 * Z[b] + w2 * Z[c], p = y * S + x; if (d <= z[p]) continue; z[p] = d; id[p] = A[a * 4 + 3]; const foam = mode === 'hand' ? 1 - (w0 * C[a * 4 + 3] + w1 * C[b * 4 + 3] + w2 * C[c * 4 + 3]) / 255 : 0; for (let q = 0; q < 3; q++) px[p * 3 + q] = Math.min(1, (C[a * 4 + q] / 255 * (1 - foam) + 0.97 * foam) * li); }
  }
  const o8 = Buffer.alloc(S * S * 3); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const p = y * S + x; let e = 0; for (const q of [p + 1, p + S]) if (q < S * S) { const da = Math.abs(z[p] - z[q]); if (id[p] !== id[q] && (id[p] < 0 || id[q] < 0 || (id[p] >> 2) !== (id[q] >> 2))) e = 1; else if (da > 0.05 * o.w) e = 1; else if (id[p] !== id[q]) e = Math.max(e, 0.35); } for (let q = 0; q < 3; q++) o8[p * 3 + q] = 255 * (px[p * 3 + q] * (1 - e) + 0.1 * e); }
  return sharp(o8, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer();
}
const label = (t) => Buffer.from(`<svg width="${S}" height="18"><text x="4" y="13" font-family="sans-serif" font-size="12" fill="#a33">${t}</text></svg>`);
for (const w of what === 'all' ? Object.keys(K.MODELS) : what.split(',')) {
  const [name, at] = w.split('@');
  if (mode === 'hand') { const h = new K.Hand(1); h.visible = true; h.up = 1; h.stand = 0.42; h.place([0, 0, 0], opt.yaw ? Number(opt.yaw) * Math.PI / 180 : 0); const d = h.clips[name].d; if (d) void h.play(name); else h.settle(name); h.cutNow = true; const T = Number(at ?? (d ? d / 2 : 0.8)); for (let t = 0; t < T; t += 1 / 60) h.update(1 / 60); tiles.push([await draw(h.body.mesh, h.body.data, { cx: 0, cy: 0.95, w: 2.5, pitch: 0.28 }), w]); }
  else { const m = K.MODELS[name]; if (!m) { console.error('no model ' + name); continue; } const t = new K.Thing(m); t.unfolded = Number(opt.open ?? 1); t.place([0, 0, 0], opt.yaw ? Number(opt.yaw) * Math.PI / 180 : (m.pose ?? 0)); t.update(1 / 60); const H = Number(opt.w ?? 1.05); tiles.push([await draw(t.body.mesh, t.body.data, { cx: 0, cy: H * 0.40, w: H, pitch: 0.36 }), name]); }
}
const cols = Number(opt.cols ?? Math.ceil(Math.sqrt(tiles.length * 1.7))), rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: cols * S, height: rows * S, channels: 3, background: '#777' } }).composite(tiles.flatMap(([b, n], i) => [{ input: b, left: (i % cols) * S, top: Math.floor(i / cols) * S }, { input: label(n), left: (i % cols) * S, top: Math.floor(i / cols) * S }])).png().toFile(out);
console.log(out, tiles.length);
