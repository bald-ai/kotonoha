#!/usr/bin/env node
// Looks at the folding fox without a browser: node tools/sheetview.mjs in 0,0.5,1,1.5,2 --yaw 35 --pitch 24 --out /tmp/x.png
import { createRequire } from 'node:module';
import { load } from '../test/_load.mjs';
const o = { _: [] }; for (let a = process.argv.slice(2), i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i]; else o._.push(a[i]);
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'); globalThis.location ??= { hash: '' };
const { sitting, foxNets, PAGE_RATIO } = await load('src/chars/sheet.ts');
const t0 = performance.now(), s = sitting(), nets = foxNets(), side = o._[0] ?? 'in', net = nets[side === 'in' ? 'in' : 'out'], other = nets[side === 'in' ? 'out' : 'in'];
console.log('made in', Math.round(performance.now() - t0), 'ms; facets', net.n, 'vertices', net.nv, 'page triangles', net.idx.length / 3, 'flat', net.width.toFixed(3), 'x', net.height.toFixed(3), 'other', other.width.toFixed(3));
const L = `冬の夜に、この手紙を書く。|山は高い。川は大きい。|でも、あなたは来ました。|言葉は小さい葉。|一つ、また一つ。|木が林に、林が森になる。|今、あなたの中に森がある。|月がきれいですね。|さむいですね。|コーヒーをのみましょう。|メリークリスマス。`.split('|');
const TW = 1640, TH = 800, cw = TW / 12.2; const svg = `<svg width="${TW}" height="${TH}"><rect width="100%" height="100%" fill="#fff"/>${L.map((l, i) => [...l].map((c, k) => `<text x="${TW - cw * (i + 0.9)}" y="${90 + k * 54}" font-size="50" text-anchor="middle" font-family="Noto Sans CJK JP, sans-serif">${c}</text>`).join('')).join('')}</svg>`;
const tex = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer(), read = (u, v) => 1 - tex[Math.min(TH - 1, Math.max(0, (v * TH) | 0)) * TW + Math.min(TW - 1, Math.max(0, (u * TW) | 0))] / 255;
const T = Number(o.tile ?? 420), N = T * 2, deg = Math.PI / 180, yaw = Number(o.yaw ?? 30) * deg, pitch = Number(o.pitch ?? 24) * deg, turn = Number(o.turn ?? 90) * deg, frame = Number(o.frame ?? 1.1), pos = new Float32Array(net.nv * 3), order = new Uint16Array(net.n * 3 + net.idx.length); for (let i = 0; i < net.n * 3; i++) order[i] = i;
const tiles = [];
for (const at of o._[1].split(',').map(Number)) {
  net.pose(at, pos); const extra = net.between(at, pos, order, net.n * 3), count = net.n * 3 + extra, Z = new Float32Array(N * N).fill(1e9), C = new Float32Array(N * N * 3), ID = new Int16Array(N * N).fill(-1);
  for (let i = 0; i < N * N; i++) { C[i * 3] = 205; C[i * 3 + 1] = 208; C[i * 3 + 2] = 214; }
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = N / (2 * Math.tan(10 * deg)), D = frame / (2 * Math.tan(10 * deg)), eye = [sy * cp * D, 0.18 + sp * D, cy * cp * D], ct = Math.cos(turn), st = Math.sin(turn);
  const k = Math.max(0, Math.min(1, at - 4)), e = k * k * (3 - 2 * k), tt = turn - (Math.PI / 2) * e, c2 = Math.cos(tt), s2 = Math.sin(tt); void ct; void st;
  const pr = (v) => { const x = pos[v * 3] * c2 + pos[v * 3 + 2] * s2, y = pos[v * 3 + 1], z = -pos[v * 3] * s2 + pos[v * 3 + 2] * c2, X = x - eye[0], Y = y - eye[1], Q = z - eye[2], r = X * cy - Q * sy, w = X * sy + Q * cy, u = Y * cp - w * sp, d = -(w * cp + Y * sp); return [N / 2 + (r / d) * f, N / 2 - (u / d) * f, d, x, y, z]; };
  const fill = (a, b, c, put) => { const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-9) return; const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(N - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w0 = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar, w1 = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = w0 * a[2] + w1 * b[2] + w2 * c[2], i = y * N + x; if (z < Z[i]) put(i, z, w0, w1, w2, ar < 0); } };
  for (let i = 0; i < count; i += 3) { const p = [order[i], order[i + 1], order[i + 2]].map((v) => { const q = pr(v); return [q[0], q[1], q[2], q[3], q[4], q[5]]; }), g = p.map((q) => { const h = Math.max(0, q[4]), x = q[3] + h * 0.9, z = q[5] - h * 0.6, X = x - eye[0], Y = -eye[1], Q = z - eye[2], r = X * cy - Q * sy, w = X * sy + Q * cy, u = Y * cp - w * sp, d = -(w * cp + Y * sp); return [N / 2 + (r / d) * f, N / 2 - (u / d) * f, 0]; }); fill(...g, (j) => { C[j * 3] = 168; C[j * 3 + 1] = 172; C[j * 3 + 2] = 186; }); }
  for (let i = 0; i < count; i += 3) {
    const v = [order[i], order[i + 1], order[i + 2]], p = v.map(pr), e1 = [p[1][3] - p[0][3], p[1][4] - p[0][4], p[1][5] - p[0][5]], e2 = [p[2][3] - p[0][3], p[2][4] - p[0][4], p[2][5] - p[0][5]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1, sh = 0.72 + 0.28 * Math.abs((n[0] * -0.5 + n[1] * 0.75 + n[2] * 0.4) / l), F = i < net.n * 3, part = F ? net.f.part[i / 3] : 0;
    fill(p[0], p[1], p[2], (j, z, w0, w1, w2, front) => {
      Z[j] = z; ID[j] = at > 4.9 ? 0 : F ? s.id[i] : 200; const u = w0 * net.uv[v[0] * 2] + w1 * net.uv[v[1] * 2] + w2 * net.uv[v[2] * 2], q = w0 * net.uv[v[0] * 2 + 1] + w1 * net.uv[v[1] * 2 + 1] + w2 * net.uv[v[2] * 2 + 1]; let ink = 0;
      const written = side === 'in' ? !front : front; if (written) ink = read(u, q); else if (F && side === 'in') { const u2 = w0 * other.uv[v[0] * 2] + w1 * other.uv[v[1] * 2] + w2 * other.uv[v[2] * 2], q2 = w0 * other.uv[v[0] * 2 + 1] + w1 * other.uv[v[1] * 2 + 1] + w2 * other.uv[v[2] * 2 + 1]; ink = read(u2, q2) * 0.18; }
      if (F && s.inked[i] >= 0) ink = 1; let c = [251, 247, 237]; if (o.parts) c = [[251, 247, 237], [255, 190, 150], [170, 210, 255], [255, 170, 200], [190, 240, 170], [230, 220, 140], [230, 220, 140], [210, 190, 240], [210, 190, 240]][part]; if (!F) c = o.parts ? [220, 220, 220] : c; for (let t = 0; t < 3; t++) C[j * 3 + t] = c[t] * sh * (1 - ink) + 30 * ink;
    });
  }
  const out = Buffer.alloc(N * N * 3); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = ID[i], line = x < N - 1 && y < N - 1 && (a !== ID[i + 1] || a !== ID[i + N] || Math.abs(Z[i] - Z[i + 1]) > 0.02 || Math.abs(Z[i] - Z[i + N]) > 0.02); for (let t = 0; t < 3; t++) out[i * 3 + t] = line ? 40 : Math.min(255, C[i * 3 + t]); }
  tiles.push([await sharp(out, { raw: { width: N, height: N, channels: 3 } }).resize(T, T).png().toBuffer(), `open ${at}`]);
}
const cols = Number(o.cols ?? 5), rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: '#777' } }).composite(tiles.flatMap(([input, n], i) => [{ input, left: (i % cols) * T, top: Math.floor(i / cols) * T }, { input: Buffer.from(`<svg width="${T}" height="22"><text x="5" y="15" font-family="sans-serif" font-size="13" fill="#a33">${n}</text></svg>`), left: (i % cols) * T, top: Math.floor(i / cols) * T }])).png().toFile(o.out ?? '/tmp/ch/sheet.png');
console.log(o.out, PAGE_RATIO); process.exit(0);
