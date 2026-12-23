#!/usr/bin/env node
// Pose sheets without a browser: a small software renderer for puppets. A sheet takes about a second, no queue.
// It shows shape, pose, winding, outlines and the two states; the real look needs tools/chars.mjs.
//
//   node tools/pose.mjs "fox:sit,sneeze@1.3;koishi:山,川"            one tile per act (@ = seconds into it, default 1.2)
//   node tools/pose.mjs "cat:wash" --strip 10 --every 0.2            film strip
//   node tools/pose.mjs "courier:walk"                               walk and run work for everybody
//   node tools/pose.mjs "courier+fox+koishi:bow+sit+stand" --gap 0.8 a group in one picture
//   options: --yaw 25 --pitch 14 --state ink|colour --tile 320 --cols 6 --zoom 1.2 --small (60 px tall) --ss 1 (hard one-pixel lines, like the game) --wind 0.8,90 (strength, yaw) --pan 0.5 --lift 0.8 --places "x,z,yaw;x,z,yaw" --eval "a.heart = 1" --cast src/other/cast.ts --out file.png
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { load } from '../test/_load.mjs';

const o = { _: [] }; for (let a = process.argv.slice(2), i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; } else o._.push(a[i]);
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.location ??= { hash: '' };
const { CAST, U } = await load(o.cast ?? 'src/chars/cast.ts');
if (o.wind && U) { const [y, yaw = 90] = String(o.wind).split(',').map(Number), a = (yaw * Math.PI) / 180; U.uWind.value.set(Math.sin(a), y, Math.cos(a), 0); }
const T = Number(o.tile ?? 320), SS = Number(o.ss ?? 2), N = T * SS, colour = (o.state ?? 'colour') === 'colour', W = 1, ALWAYS = 63;
const deg = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PAPER = [251, 247, 237], INK = [27, 25, 29], SUN = (() => { const y = -55 * deg, p = 42 * deg; return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; })();

/** One picture: list of { pos, nrm, col, aux, idx } already in the world. */
function draw(meshes, cam) {
  const Z = new Float32Array(N * N).fill(1e9), ID = new Int16Array(N * N).fill(-1), C = new Float32Array(N * N * 3), LINE = new Uint8Array(N * N), G = new Uint8Array(N * N);
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), f = N / (2 * Math.tan(10 * deg)), D = cam.frame / (2 * Math.tan(10 * deg));
  const eye = [cam.look[0] + sy * cp * D, cam.look[1] + sp * D, cam.look[2] + cy * cp * D];
  const project = (x, y, z, out) => { const X = x - eye[0], Y = y - eye[1], Q = z - eye[2]; const r = X * cy - Q * sy, w = X * sy + Q * cy, u = Y * cp - w * sp, d = -(w * cp + Y * sp); out[0] = N / 2 + (r / d) * f; out[1] = N / 2 - (u / d) * f; out[2] = d; };
  const tri = (a, b, c, put) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (area >= 0) return; // counter-clockwise on screen (y down) is the visible side
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(N - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w0 = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, w1 = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = w0 * a[2] + w1 * b[2] + w2 * c[2], i = y * N + x; if (z < Z[i]) put(i, z, w0, w1, w2); }
  };
  const P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  // ground, then the shadow on it
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 3; for (let k = 0; k < 3; k++) C[i + k] = (colour ? [222, 208, 172] : [243, 238, 226])[k]; }
  const ground = cam.ground ?? 0;
  for (const m of meshes) for (let i = 0; i < m.idx.length; i += 3) { for (let k = 0; k < 3; k++) { const v = m.idx[i + k] * 3, h = Math.max(0, m.pos[v + 1] - ground); project(m.pos[v] - (SUN[0] / SUN[1]) * h, ground, m.pos[v + 2] - (SUN[2] / SUN[1]) * h, P[k]); } const s = (j) => { G[j] = 1; }; tri(P[0], P[1], P[2], s); tri(P[0], P[2], P[1], s); }
  for (let i = 0; i < N * N; i++) if (G[i]) for (let k = 0; k < 3; k++) C[i * 3 + k] *= colour ? [0.70, 0.68, 0.76][k] : 0.83;
  for (const [mi, m] of meshes.entries()) {
    const n = m.pos.length / 3, S = new Float32Array(n), R = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) {
      const nx = m.nrm[v * 3], ny = m.nrm[v * 3 + 1], nz = m.nrm[v * 3 + 2], ch = m.aux[v * 4] & 63, r = m.col[v * 4], g = m.col[v * 4 + 1], b = m.col[v * 4 + 2], ao = m.col[v * 4 + 3] / 255;
      S[v] = (nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * 0.5 + 0.5 * ny * 0.25 - (1 - ao) * 0.35;
      const on = ch === ALWAYS || (colour && ch !== 60 && ch !== 0), l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, ink = 0.76 * ss(0.56, 0.06, l);
      for (let k = 0; k < 3; k++) R[v * 3 + k] = on ? [r, g, b][k] : PAPER[k] * (1 - ink) + INK[k] * ink;
    }
    for (let i = 0; i < m.idx.length; i += 3) {
      const a = m.idx[i], b = m.idx[i + 1], c = m.idx[i + 2]; project(m.pos[a * 3], m.pos[a * 3 + 1], m.pos[a * 3 + 2], P[0]); project(m.pos[b * 3], m.pos[b * 3 + 1], m.pos[b * 3 + 2], P[1]); project(m.pos[c * 3], m.pos[c * 3 + 1], m.pos[c * 3 + 2], P[2]);
      const id = mi * 256 + m.aux[a * 4 + 3], glow = m.aux[a * 4 + 2] === 3, ink = m.aux[a * 4 + 2] === 11;
      const ya = m.pos[a * 3 + 1], yb = m.pos[b * 3 + 1], yc = m.pos[c * 3 + 1];
      tri(P[0], P[1], P[2], (j, z, w0, w1, w2) => { if (w0 * ya + w1 * yb + w2 * yc < ground - 0.004) return; Z[j] = z; ID[j] = id; const s = w0 * S[a] + w1 * S[b] + w2 * S[c], t = glow || ink ? 1 : s > 0.16 ? 1 : s > -0.08 ? 0.84 : 0.70; for (let k = 0; k < 3; k++) C[j * 3 + k] = (w0 * R[a * 3 + k] + w1 * R[b * 3 + k] + w2 * R[c * 3 + k]) * (t < 1 && k === 2 ? t * 1.06 : t); });
    }
  }
  // lines: thing against thing, part against part, near against far
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; for (const j of [i + 1, i + N]) { if (ID[i] === ID[j]) { if (ID[i] >= 0 && Math.abs(Z[i] - Z[j]) > 0.035 * cam.frame) LINE[i] = 2; continue; } const same = ID[i] >= 0 && ID[j] >= 0 && ID[i] >> 2 === ID[j] >> 2; LINE[i] = Math.max(LINE[i], same ? 1 : 2); } }
  const out = Buffer.alloc(N * N * 3), rad = o.small ? 1 : 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; let l = 0; for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const q = clamp(y + dy, 0, N - 1) * N + clamp(x + dx, 0, N - 1); if (LINE[q] === 2) l = 1; else if (LINE[q] === 1 && !dx && !dy) l = Math.max(l, 0.7); } for (let k = 0; k < 3; k++) out[i * 3 + k] = clamp(C[i * 3 + k] * (1 - l) + INK[k] * l, 0, 255); }
  return sharp(out, { raw: { width: N, height: N, channels: 3 } }).resize(T, T, { kernel: 'lanczos3' }).png().toBuffer();
}
/** The puppets of an actor as they stand right now. */
function skin(a) {
  return a.puppets.filter((p) => p.visible).map((p) => {
    const g = p.mesh.geometry, pos = g.getAttribute('position').array, nrm = g.getAttribute('normal').array, col = g.getAttribute('color').array, aux = g.getAttribute('aux').array, bone = g.getAttribute('bone').array, J = p.mesh.material.uniforms.uJ.value, n = pos.length / 3, P = new Float32Array(n * 3), Q = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) for (let r = 0; r < 3; r++) { const A = bone[v * 4] * 12 + r * 4, B = bone[v * 4 + 1] * 12 + r * 4, w = bone[v * 4 + 2] / 255, m = [0, 1, 2, 3].map((k) => J[A + k] * (1 - w) + J[B + k] * w), x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; P[v * 3 + r] = m[0] * x + m[1] * y + m[2] * z + m[3]; Q[v * 3 + r] = m[0] * nrm[v * 3] + m[1] * nrm[v * 3 + 1] + m[2] * nrm[v * 3 + 2]; }
    for (let v = 0; v < n; v++) { const l = Math.hypot(Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) Q[v * 3 + k] /= l; }
    return { pos: P, nrm: Q, col, aux, idx: g.index.array };
  });
}
const tiles = [];
for (const part of String(o._[0]).split(';')) {
  const [who, acts] = part.split(':'), names = who.split('+'), casts = names.map((n) => { const c = CAST[n]; if (!c) throw new Error(`no "${n}": ${Object.keys(CAST).join(' ')}`); return c; }), gap = Number(o.gap ?? 0.8), mid = (names.length - 1) / 2;
  for (const w of (acts ?? 'stand').split(',')) {
    const [name, at] = w.split('@'), each = name.split('+'), yaw = Number(o.yaw ?? 25) * deg, h = Math.max(...casts.map((c) => c.h)), t = at === undefined ? 1.2 : Number(at), strip = o.strip ? Number(o.strip) : 1, every = Number(o.every ?? 0.15);
    let from = 0, walk = false;
    const people = casts.map((c, i) => {
      const a = c.make(W), act = each[Math.min(i, each.length - 1)]; if (a.acts.includes('stand')) a.settle('stand'); const own = o.places ? String(o.places).split(';')[i]?.split(',').map(Number) : null; a.place(own ? [own[0], Number(o.lift ?? 0), own[1]] : [(i - mid) * gap, Number(o.lift ?? 0), 0], own ? own[2] * deg : yaw); a.t = 0.4; if (o.set) for (const kv of String(o.set).split(',')) { const [k, v] = kv.split('='); a[k] = Number.isNaN(Number(v)) ? v : Number(v); }
      if (o.scale) a.scale = Number(o.scale); if (o.eval) new Function('a', 'i', String(o.eval))(a, i);
      const run = act === 'run'; if (run || act === 'walk') { walk = true; if ('running' in a) a.running = run; a.yaw = yaw; void a.walkTo([a.pos.x + Math.sin(yaw) * 60, 0, Math.cos(yaw) * 60], { free: true, speed: a.speed * (run ? 1.6 : 1) }); from = 1.1; } else { if (!a.acts.includes(act)) throw new Error(`${names[i]} cannot "${act}": ${a.acts.join(' ')}`); const d = a.clips[act].d; if (!(d > 0)) a.settle(act); void a.play(act); }
      return a;
    });
    let now = 0; const go = (to) => { while (now < to - 1e-6) { const dt = Math.min(1 / 60, to - now); for (const a of people) a.update(dt); now += dt; } };
    for (let i = 0; i < strip; i++) {
      go(from + (strip > 1 ? i * every : walk ? 0.2 : t));
      const wide = Math.max(h, (names.length - 1) * gap + 0.7 * h), frame = Number(o.frame ?? (o.small ? (T / 60) * h : (wide * 1.38) / Number(o.zoom ?? 1))), x = (names.length > 1 ? 0 : people[0].pos.x) + Number(o.pan ?? 0);
      const buf = await draw(people.flatMap(skin), { look: [walk ? people[0].pos.x + Number(o.pan ?? 0) : x, h * (o.small ? 0.5 : 0.46) + Number(o.up ?? 0) + Number(o.lift ?? 0), walk ? people[0].pos.z : 0], yaw: 0, pitch: Number(o.pitch ?? (o.small ? 24 : 14)) * deg, frame });
      tiles.push([buf, `${who} ${name}${strip > 1 ? ` ${(i * every).toFixed(2)}` : at ? `@${at}` : ''}`]);
    }
    for (const a of people) a.dispose();
  }
}
const cols = Number(o.cols ?? Math.min(tiles.length, Math.max(1, Math.round(Math.sqrt(tiles.length * 1.7))))), rows = Math.ceil(tiles.length / cols), label = (t) => Buffer.from(`<svg width="${T}" height="22"><text x="5" y="15" font-family="sans-serif" font-size="13" fill="#a33">${t.replace(/[<&]/g, '')}</text></svg>`);
const out = path.resolve(o.out ?? path.join(root, 'shots/chars/pose.png')); fs.mkdirSync(path.dirname(out), { recursive: true });
await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: '#777' } }).composite(tiles.flatMap(([input, n], i) => [{ input, left: (i % cols) * T, top: Math.floor(i / cols) * T }, { input: label(n), left: (i % cols) * T, top: Math.floor(i / cols) * T }])).png().toFile(out);
console.log(out, tiles.length, 'tiles');
process.exit(0);
