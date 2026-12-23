#!/usr/bin/env node
// A pencil sketch of a scene in a few seconds: no browser, no waiting for a slot. For framing, silhouettes, values, shadows and holes in a mesh.
// It is NOT the look: no paper, no washes, no brush texture, nothing a scene does in start(). Judge the finished picture with tools/shot.mjs.
//
//   node tools/sketch.mjs a1s1                             white and coloured side by side, each with its stamp of 240 px
//   node tools/sketch.mjs a1s1 --cam gate,falls --state ink --size 1000x562
//   node tools/sketch.mjs a1s1 --cam all                   every shot of the scene on one sheet
//   node tools/sketch.mjs a1s1 --cam '{"yaw":20,"frame":[12,6.75]}'      changes to the main shot
//   node tools/sketch.mjs a1s1 --named 木,川               only these words are named
//   node tools/sketch.mjs a1s1 --at 3,-2 --yaw 90          the courier somewhere else (default: the first spawn)
//   node tools/sketch.mjs a1s1 --mood moonNight            or --mood '{"night":1}'
//   --out f.png   --t 1 (seconds of life before the picture)   --stamp (the small picture also below 900 px)   --root dir (another worktree)   --flags a,b=3   --back (paint back faces magenta: finds parts turned inside out)
// It prints the share of paper, light wash and dark ink in the white picture (docs/ART.md §2 wants 45..65 / 20..35 / 8..15 %), triangles and draw calls.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { workerPlugin } from './worker-plugin.mjs';

const argv = process.argv.slice(2), o = {}, rest = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else rest.push(argv[i]);
const root = typeof o.root === 'string' ? path.resolve(o.root) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), id = rest[0]; if (!id) { console.error('which scene? node tools/sketch.mjs a1s1'); process.exit(2); }
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), [W, H] = String(o.size ?? '960x540').split('x').map(Number), t0 = performance.now();

// ---------------------------------------------------------------- a world without a browser
const ghost = () => { const f = function () {}; return new Proxy(f, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : ghost()), set: () => true, apply: () => ghost(), construct: () => ghost(), has: () => true }); };
const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) });
const pen = (c) => new Proxy({ canvas: c, measureText: (s) => ({ width: String(s).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10 }), getImageData: (x, y, w, h) => pixels(w, h), createImageData: (w, h) => pixels(w, h) }, { get: (t, k) => (k in t ? t[k] : ghost()), set: (t, k, v) => { t[k] = v; return true; } });
const canvas = () => { const c = { width: 300, height: 150, style: {}, getContext: () => pen(c), addEventListener() {}, setAttribute() {}, toDataURL: () => '', remove() {} }; return c; };
const G = globalThis, el = (n) => (n === 'canvas' ? canvas() : ghost()), mem = new Map();
G.window = G; G.self = G; G.document = new Proxy({ createElement: el, createElementNS: (_, n) => el(n), addEventListener() {}, fonts: { add() {}, load: async () => [], ready: Promise.resolve() }, hidden: false, body: ghost(), documentElement: ghost() }, { get: (t, k) => (k in t ? t[k] : ghost()) });
for (const [k, v] of Object.entries({ OffscreenCanvas: function (w, h) { const c = canvas(); c.width = w; c.height = h; return c; }, localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }, location: { hash: '', search: '', href: 'http://sketch/' }, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {}, innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1, Path2D: function () { return ghost(); }, Image: function () { return ghost(); }, FontFace: function () { return { load: async () => this }; }, Worker: function () { return ghost(); }, AudioContext: function () { return ghost(); }, HTMLElement: class {}, HTMLCanvasElement: class {}, Element: class {}, Node: class {}, Event: class {}, CustomEvent: class {} })) { try { G[k] = v; } catch { Object.defineProperty(G, k, { value: v, configurable: true, writable: true }); } }
try { Object.defineProperty(G, 'navigator', { value: { language: 'en', userAgent: 'sketch', platform: '', hardwareConcurrency: 4, maxTouchPoints: 0 }, configurable: true }); } catch { /* keep the one we have */ }

// ---------------------------------------------------------------- the scene
const dir = path.join(root, 'src/scenes'), file = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).find((f) => f === id + '.ts' || new RegExp(`\\bid: '${id}'`).test(fs.readFileSync(path.join(dir, f), 'utf8')) && /^export default/m.test(fs.readFileSync(path.join(dir, f), 'utf8')));
if (!file) { console.error(`no scene "${id}" in src/scenes`); process.exit(2); }
const tmp = path.join('/tmp', `sketch-${process.pid}.mjs`);
await esbuild.build({
  stdin: { contents: `export { default as def } from './src/scenes/${file}'; export { SceneCtx } from './src/core/scene.ts'; export { CameraRig } from './src/core/camera.ts'; export { Mood, MOODS } from './src/core/mood.ts'; export { Script } from './src/core/script.ts'; export { Actor } from './src/core/actor.ts'; export { store } from './src/core/store.ts'; export { params } from './src/core/params.ts'; export { installGame } from './src/game/game.ts'; export { installChars } from './src/chars/index.ts'; export { installInk } from './src/ink/app.ts'; export { bus } from './src/core/events.ts'; export { rgb } from './src/kit/geo.ts';`, resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', target: 'node22', outfile: tmp, logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin], loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text' }, define: { __DEV__: 'true', __BUILD__: '"sketch"', __RELEASE__: 'null' },
});
let M; try { M = await import(pathToFileURL(tmp).href); } finally { fs.rmSync(tmp, { force: true }); }
const soft = (what, f) => { try { return f(); } catch (e) { console.warn(`  ${what}: ${String(e?.message ?? e).split('\n')[0]}`); return undefined; } }, json = (v) => (typeof v === 'string' && v.trim().startsWith('{') ? JSON.parse(v) : v);
const { def } = M, cam = new M.CameraRig(), mood = new M.Mood(), parts = { cam, mood, script: new M.Script(), player: new M.Actor('player'), params: Object.assign(Object.create(M.params), { manual: true, fresh: true }), nextFrame: () => Promise.resolve(), shadows: { dirty: false }, ctx: null, time: 0, sceneIds: [def.id], late: [], over: [], times: [], breathe: () => Promise.resolve(), setPlayer(a) { parts.player = a; }, addCompanion(a) { (parts.crew ??= []).push(a); }, go: () => new Promise(() => {}), report() {}, register() {}, mark() {}, skippable() {}, ui: ghost(), input: ghost(), pipe: ghost() }, app = new Proxy(parts, { get: (t, k) => (k in t ? t[k] : ghost()), set: (t, k, v) => { t[k] = v; return true; } });
for (const f of String(o.flags ?? '').split(',').filter(Boolean)) { const [k, v] = f.split('='); M.store.set(k, v === undefined ? true : Number.isNaN(Number(v)) ? v : Number(v)); }
soft('characters', () => M.installChars(app)); soft('ink', () => M.installInk(app)); soft('game', () => M.installGame(app));
mood.set({ ...(def.mood ?? {}), ...(typeof o.mood === 'string' && M.MOODS[o.mood] ? M.MOODS[o.mood] : json(o.mood) ?? {}) }); cam.shots = def.shots; cam.cut('main');
const ctx = new M.SceneCtx(app, def); parts.ctx = ctx;
let broke = null; try { await def.build(ctx); } catch (e) { broke = e; }
soft('finish', () => ctx.finishBuild());
const sp = def.spawns[Object.keys(def.spawns)[0]], her = parts.player, at = typeof o.at === 'string' ? o.at.split(',').map(Number) : sp?.at ?? [0, 0, 0];
soft('courier', () => ctx.actor(her, at.length === 2 ? [at[0], 0, at[1]] : at, ((Number(o.yaw ?? sp?.yaw ?? 0)) * Math.PI) / 180));
cam.target = her; if (broke) console.error('  build() stopped: ' + String(broke.stack ?? broke).split('\n').slice(0, 4).join('\n  '));
const live = (s) => { for (let i = 0, n = Math.max(1, Math.round(s * 30)); i < n; i++) soft('update', () => ctx.update(1 / 30)); };
live(Number(o.t ?? 0.4)); const tBuilt = performance.now();

// ---------------------------------------------------------------- drawing
const D = Math.PI / 180, S = mood.now ?? mood.spec ?? mood.cur ?? {}, spec = { ...M.MOODS.autumnDay, ...(S.sunYaw !== undefined ? S : def.mood ?? {}), ...(typeof o.mood === 'string' && M.MOODS[o.mood] ? M.MOODS[o.mood] : json(o.mood) ?? {}) }, col = (c) => (typeof c === 'object' && 'r' in c ? [c.r, c.g, c.b] : M.rgb(c));
const sunP = spec.sunPitch * D, sunY = spec.sunYaw * D, SUN = [Math.sin(sunY) * Math.cos(sunP), Math.sin(sunP), Math.cos(sunY) * Math.cos(sunP)], ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const words = [...(def.words ?? [])], open = new Uint8Array(64); if (o.named !== undefined) for (const w of String(o.named).split(',')) { const i = words.indexOf(w); if (i >= 0) open[i + 1] = 1; } open[63] = 1;

/** Everything solid, as { pos, idx, col, aux, bone, mat, joints }. */
function* meshes(all = false) {
  const walk = [ctx.scene], list = []; while (walk.length) { const n = walk.pop(); if (!n || n.visible === false && !all) continue; if (n.isMesh) list.push(n); walk.push(...(n.children ?? [])); }
  for (const m of list) {
    const g = m.geometry, a = g?.attributes; if (!a?.position) continue; m.updateMatrix?.(); let p = m.parent, e = m.matrix.clone(); while (p) { p.updateMatrix?.(); e.premultiply(p.matrix); p = p.parent; } if (m.matrixAutoUpdate === false && !m.parent?.isGroup) e = m.matrixWorld;
    const pup = ctx.actors.flatMap((q) => q.puppets ?? []).find((q) => q.mesh === m); yield { m, a, idx: g.index?.array, e: e.elements, joints: pup?.data ?? (a.bone ? m.material?.uniforms?.uJ?.value : undefined), inst: m.isInstancedMesh ? m.instanceMatrix.array : null, n: m.isInstancedMesh ? m.count : 1 };
  }
}
function view(shot) { // where the eye is
  const s = typeof shot === 'string' ? def.shots[shot] : { ...def.shots.main, ...shot }; if (!s) throw new Error(`no shot "${shot}" (have ${Object.keys(def.shots).join(', ')})`);
  soft('camera', () => { cam.cut(s); cam.update?.(0.016); }); soft('update', () => def.update?.(0.0001, ctx));
  const look = [...s.look]; let yaw = (s.yaw ?? 25) * D, pitch = (s.pitch ?? 24) * D, fov = (s.fov ?? 20) * D, dist, eye; const f = s.follow ?? 0;
  if (f && !s.eye) { const p = her.pos, q = s.limit, cl = (v, a, b) => Math.min(b, Math.max(a, v)); look[0] += (p.x - look[0]) * f; look[2] += (p.z - look[2]) * f; if (q) { look[0] = cl(look[0], q[0], q[2]); look[2] = cl(look[2], q[1], q[3]); } }
  if (s.eye) { const d = s.eye.map((v, i) => v - look[i]); dist = Math.hypot(...d); yaw = Math.atan2(d[0], d[2]); pitch = Math.asin(d[1] / dist); fov = 2 * Math.atan(Math.tan(fov / 2) * Math.max(1, 16 / 9 / (W / H))); eye = [...s.eye]; }
  else { const [fw, fh] = s.frame ?? [16, 9], h = Math.max(fh, fw / (W / H)); dist = h / 2 / Math.tan(fov / 2); }
  const F = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], R = [Math.cos(yaw), 0, -Math.sin(yaw)], U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]]; eye ??= look.map((v, i) => v - F[i] * dist);
  return { look, dist, eye, F, R, U, k: H / 2 / Math.tan(fov / 2) };
}
const vtx = new Float32Array(3), world = (q, v, i) => { // vertex v of instance i in the world
  const p = q.a.position.array, z = q.a.position.itemSize; let x = p[v * z], y = p[v * z + 1], w = p[v * z + 2];
  if (q.joints && q.a.bone) { const b = q.a.bone.array, m = q.joints, n = (j) => { const t = j * 12; return [m[t] * x + m[t + 1] * y + m[t + 2] * w + m[t + 3], m[t + 4] * x + m[t + 5] * y + m[t + 6] * w + m[t + 7], m[t + 8] * x + m[t + 9] * y + m[t + 10] * w + m[t + 11]]; }, a = n(b[v * 4]), k = b[v * 4 + 2] / 255, c = k ? n(b[v * 4 + 1]) : a; vtx[0] = a[0] + (c[0] - a[0]) * k; vtx[1] = a[1] + (c[1] - a[1]) * k; vtx[2] = a[2] + (c[2] - a[2]) * k; return vtx; }
  if (q.inst) { const e = q.inst, t = i * 16, X = e[t] * x + e[t + 4] * y + e[t + 8] * w + e[t + 12], Y = e[t + 1] * x + e[t + 5] * y + e[t + 9] * w + e[t + 13]; w = e[t + 2] * x + e[t + 6] * y + e[t + 10] * w + e[t + 14]; x = X; y = Y; }
  const e = q.e; vtx[0] = e[0] * x + e[4] * y + e[8] * w + e[12]; vtx[1] = e[1] * x + e[5] * y + e[9] * w + e[13]; vtx[2] = e[2] * x + e[6] * y + e[10] * w + e[14]; return vtx;
};
const stats = { tris: 0, calls: 0 };
/** Fills triangles into a depth buffer; put(o, w0, w1, w2, tri) paints. P = projected x, y, depth. */
function fill(P, a, b, c, w, h, zb, both, put) {
  const ax = P[a * 3], ay = P[a * 3 + 1], bx = P[b * 3], by = P[b * 3 + 1], cx = P[c * 3], cy = P[c * 3 + 1], za = P[a * 3 + 2], zb1 = P[b * 3 + 2], zc = P[c * 3 + 2]; if (!(za > 0.1 && zb1 > 0.1 && zc > 0.1)) return; const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (area === 0 || (area > 0 && !both)) return;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy))), ia = 1 / za, ib = 1 / zb1, ic = 1 / zc;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5, w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = 1 / (w0 * ia + w1 * ib + w2 * ic), i = y * w + x; if (z < zb[i]) { zb[i] = z; put?.(i, w0, w1, w2, area > 0); } }
}
// The shadow of the sun over the place the camera looks at.
let SH = null; function shadow(v) {
  const N = 1400, R = Math.max(14, Math.min(46, v.dist * 0.75)), z = new Float32Array(N * N).fill(1e9), ax = [SUN[2], 0, -SUN[0]], l = Math.hypot(...ax) || 1, X = ax.map((q) => q / l), Y = [SUN[1] * X[2] - SUN[2] * X[1], SUN[2] * X[0] - SUN[0] * X[2], SUN[0] * X[1] - SUN[1] * X[0]], C = v.look, k = N / 2 / R, pr = (x, y, w, o2, i) => { const a = x - C[0], b = y - C[1], c = w - C[2]; o2[i * 3] = N / 2 + k * (a * X[0] + b * X[1] + c * X[2]); o2[i * 3 + 1] = N / 2 - k * (a * Y[0] + b * Y[1] + c * Y[2]); o2[i * 3 + 2] = 200 - (a * SUN[0] + b * SUN[1] + c * SUN[2]); };
  const casts = new Set([...ctx.castStill.children, ...ctx.castLive.children].filter((c) => c.visible !== false).map((c) => c.geometry)); for (const q of meshes()) { if (!casts.has(q.m.geometry) || !q.idx || q.a.iPos) continue; const n = q.a.position.count, P = new Float32Array(n * 3); for (let i = 0; i < q.n; i++) { for (let j = 0; j < n; j++) { const p = world(q, j, i); pr(p[0], p[1], p[2], P, j); } for (let t = 0; t < q.idx.length; t += 3) fill(P, q.idx[t], q.idx[t + 1], q.idx[t + 2], N, N, z, true); } }
  const o2 = new Float32Array(3); SH = (x, y, w) => { pr(x, y, w, o2, 0); const i = Math.round(o2[1]) * N + Math.round(o2[0]); return o2[0] < 0 || o2[1] < 0 || o2[0] >= N || o2[1] >= N || z[i] > o2[2] - 0.14 ? 1 : 0; };
}
const washes = (t) => { const a = ss(0.45, 0.485, t), ra = a * (1 - ss(0.485, 0.585, t)), b = ss(0.7, 0.74, t), rb = b * (1 - ss(0.74, 0.85, t)); return 1 - (1 - 0.185 * a) * (1 - 0.13 * ra) * (1 - 0.25 * b) * (1 - 0.13 * rb); };
function draw(shot, state) {
  const v = view(shot), n = W * H, zb = new Float32Array(n).fill(1e9), ids = new Uint8Array(n), rank = new Uint8Array(n), rgb = new Float32Array(n * 3), tone = new Float32Array(n), named = new Uint8Array(n), lum = new Float32Array(n), bad = new Uint8Array(n), [fwd, R, U, E, k] = [v.F, v.R, v.U, v.eye, v.k]; shadow(v); stats.tris = stats.calls = 0;
  const pr = (x, y, z, P, i) => { const a = x - E[0], b = y - E[1], c = z - E[2], d = a * fwd[0] + b * fwd[1] + c * fwd[2], q = d > 0.1 ? k / d : 0; P[i * 3] = W / 2 + q * (a * R[0] + b * R[1] + c * R[2]); P[i * 3 + 1] = H / 2 - q * (a * U[0] + b * U[1] + c * U[2]); P[i * 3 + 2] = d; }, isOpen = (c) => (c === 63 ? 1 : state === 'ink' ? 0 : state === 'colour' ? 1 : c === 0 ? 0 : open[c]);
  const paint = (i, C, ao, nx, ny, nz, wx, wy, wz, kind, aux, shaded) => { // the same arithmetic as WORLD_FRAG, without its textures
    const dk = 0.3 * C[0] + 0.59 * C[1] + 0.11 * C[2]; let ink = 0.76 * (1 - ss(0.06, 0.56, dk)) + 0.15 * (1 - ss(0.15, 0.3, dk)), sh = shaded ? SH(wx, wy, wz) : 1, nl = Math.min(1, Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * (1 + (0.62 / Math.max(SUN[1], 0.25) - 1) * 0.75)), t = 1 - (0.62 * nl * sh + 0.38 * (0.5 + 0.5 * ny)) + (1 - ao) * 0.34, l = 0;
    if (kind === 9) { t -= 0.06 + (1 - ao) * 0.26; ink *= 0.5; } else if (kind === 2) { t = sh ? 0.3 : 0.62; ink = 0.05; } else if (kind === 3) { t = 0.3; ink = 0.03; l = 0.92 * ao; } else if (kind === 15 || kind === 19) { t = 0.2; ink = 0; } else if (kind === 4 || kind === 22) { ink *= 0.4; t = Math.min(t, 0.8); } else if (kind === 5) ink *= 0.5; else if (kind === 6) ink *= dk < 0.2 ? 1.05 : 0.6; else if (kind === 21) { ink *= 0.25; t = Math.min(t, 0.62); l = 0.55; } else if (kind === 12) t = Math.min(t, 0.43);
    if (spec.snow > 0 && kind !== 2 && kind !== 3 && kind !== 15 && ny > 0.6) { C = [0.98, 0.99, 1]; ink = 0; }
    rgb[i * 3] = C[0]; rgb[i * 3 + 1] = C[1]; rgb[i * 3 + 2] = C[2]; tone[i] = 1 - (1 - ink) * (1 - washes(t)); ids[i] = aux[3]; rank[i] = aux[0] >> 6; named[i] = isOpen(aux[0] & 63); lum[i] = l; bad[i] = 0;
  };
  for (const q of meshes()) {
    stats.calls++; const a = q.a;
    if (a.iPos) { // leaves: small discs facing us
      const p = a.iPos.array, c = a.color?.array, x = a.aux?.array, P = new Float32Array(3), m = q.m.geometry.instanceCount ?? p.length / 4; stats.tris += m * 2; if (!c || !x) continue;
      for (let j = 0; j < m; j++) { const e = q.e, X = p[j * 4], Y = p[j * 4 + 1], Z = p[j * 4 + 2], wx = e[0] * X + e[4] * Y + e[8] * Z + e[12], wy = e[1] * X + e[5] * Y + e[9] * Z + e[13], wz = e[2] * X + e[6] * Y + e[10] * Z + e[14]; pr(wx, wy, wz, P, 0); if (!(P[2] > 0.1)) continue; const r = (p[j * 4 + 3] * 0.8 * k) / P[2], C = [c[j * 4] / 255, c[j * 4 + 1] / 255, c[j * 4 + 2] / 255], ny = a.iNor ? (a.iNor.array[j * 4 + 1] - 128) / 127 : 0.6; for (let y = Math.max(0, Math.floor(P[1] - r)); y <= Math.min(H - 1, P[1] + r); y++) for (let u = Math.max(0, Math.floor(P[0] - r)); u <= Math.min(W - 1, P[0] + r); u++) { const i = y * W + u; if ((u + 0.5 - P[0]) ** 2 + (y + 0.5 - P[1]) ** 2 > r * r || P[2] >= zb[i]) continue; zb[i] = P[2]; paint(i, C, c[j * 4 + 3] / 255, 0, ny, 0.6, wx, wy, wz, 1, [x[j * 4], 0, 1, x[j * 4 + 3]], false); } }
      continue;
    }
    if (!q.idx || !a.color || !a.aux || a.position.itemSize !== 3) continue; const nv = a.position.count, P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), ca = a.color.array, xa = a.aux.array, both = q.m.material?.side === 2 || o.back;
    for (let j = 0; j < q.n; j++) {
      stats.tris += q.idx.length / 3; for (let i = 0; i < nv; i++) { const p = world(q, i, j); Q[i * 3] = p[0]; Q[i * 3 + 1] = p[1]; Q[i * 3 + 2] = p[2]; pr(p[0], p[1], p[2], P, i); }
      const N = a.normal?.array, ix = a.iaux?.array, word = ix && ix[j * 4] !== 255 ? ix[j * 4] : -1;
      for (let t = 0; t < q.idx.length; t += 3) {
        const A = q.idx[t], B = q.idx[t + 1], C = q.idx[t + 2], e1 = [0, 1, 2].map((s) => Q[B * 3 + s] - Q[A * 3 + s]), e2 = [0, 1, 2].map((s) => Q[C * 3 + s] - Q[A * 3 + s]); let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const kind = xa[A * 4 + 2], aux = word >= 0 ? [(xa[A * 4] & 192) | word, 0, kind, xa[A * 4 + 3]] : [xa[A * 4], 0, kind, xa[A * 4 + 3]], flat = q.joints || q.inst || !N;
        fill(P, A, B, C, W, H, zb, both, (i, w0, w1, w2, back) => { const za = w0 / P[A * 3 + 2], zz = w1 / P[B * 3 + 2], zc = w2 / P[C * 3 + 2], s = 1 / (za + zz + zc), u0 = za * s, u1 = zz * s, u2 = zc * s, m = (arr, s2, f) => (u0 * arr[A * s2 + f] + u1 * arr[B * s2 + f] + u2 * arr[C * s2 + f]), sg = back ? -1 : 1; let X = nx * sg, Y = ny * sg, Z = nz * sg; if (!flat && a.normal.itemSize === 3 && N instanceof Float32Array) { X = m(N, 3, 0) * sg; Y = m(N, 3, 1) * sg; Z = m(N, 3, 2) * sg; } paint(i, [m(ca, 4, 0) / 255, m(ca, 4, 1) / 255, m(ca, 4, 2) / 255], m(ca, 4, 3) / 255, X, Y, Z, m(Q, 3, 0), m(Q, 3, 1), m(Q, 3, 2), kind, aux, true); if (back && o.back && q.m.material?.side !== 2) bad[i] = 1; });
      }
    }
  }
  for (const m of ctx.paint.children.concat(ctx.ink.children)) stats.calls++;
  // --- the print
  const paper = [0.984, 0.969, 0.929], inkC = [0.13, 0.12, 0.14], hi = col(spec.skyHigh), lo = col(spec.skyLow), fogC = col(spec.fog), light = col(spec.light), shade = col(spec.shade), out = new Uint8Array(n * 3), share = [0, 0, 0], night = spec.night ?? 0, hy = 1 - (spec.horizon ?? 0.55), dx = spec.discX * H, dy = H - spec.discY * H, dr = spec.discR * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = zb[i], sky = d > 1e8, white = state === 'ink' || (!sky && !named[i]); let c;
    if (sky) { const t = Math.min(1, y / (H * Math.max(0.2, hy))); c = state === 'ink' || state === 'half' ? mixc([0.9, 0.89, 0.87], paper, Math.min(1, 0.4 + t)) : mixc(hi, lo, t ** 0.8); if (spec.disc > 0 && (x - dx) ** 2 + (y - dy) ** 2 < dr * dr) c = [1, 0.99, 0.96]; }
    else {
      const T = tone[i], far = ss(spec.fogNear, spec.fogFar, d - v.dist) * 0.9, C = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
      if (white) c = mixc(mixc(paper, inkC, T * 0.92), night > 0.5 && state !== 'ink' ? mixc(paper, hi, 0.5) : paper, far); else { const s = Math.min(1, T * 1.4), q = C.map((w, j) => w * (light[j] + (shade[j] - light[j]) * s)); c = mixc(lum[i] ? mixc(q, C, lum[i] * (night > 0.5 ? 1 : 0.6)) : q, fogC, far); }
      if (bad[i]) c = [1, 0, 0.8];
      let e = 0; for (const j of [x < W - 1 ? i + 1 : i, y < H - 1 ? i + W : i, x ? i - 1 : i, y ? i - W : i]) { if (ids[j] === ids[i] && Math.abs(zb[j] - d) < 0.02 * d + 0.25) continue; const same = zb[j] < 1e8 && ids[i] >> 2 === ids[j] >> 2 && Math.abs(zb[j] - d) < 0.5; e = Math.max(e, (same ? 0.3 : 0.75) * [0.55, 0.9, 1.2, 1.2][rank[i]]); } if (ids[i] < 4) e = 0; c = mixc(c, inkC, Math.min(1, e * (1 - far)));
    }
    const L = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; share[L > 0.8 ? 0 : L > 0.42 ? 1 : 2]++; for (let j = 0; j < 3; j++) out[i * 3 + j] = Math.max(0, Math.min(255, c[j] * 255));
  }
  return { out, share: share.map((s) => Math.round((100 * s) / n)) };
}
for (const c of typeof o.cam === 'string' && !o.cam.trim().startsWith('{') && o.cam !== 'all' ? o.cam.split(',') : []) if (!def.shots[c]) { console.error(`no shot "${c}" in ${def.id}: ${Object.keys(def.shots).join(', ')}`); process.exit(2); }
const cams = o.cam === 'all' ? Object.keys(def.shots) : typeof o.cam === 'string' && !o.cam.trim().startsWith('{') ? o.cam.split(',') : [json(o.cam) ?? 'main'], states = o.state ? String(o.state).split(',') : o.named !== undefined ? ['half'] : cams.length > 2 ? ['colour'] : ['ink', 'colour'], tiles = [];
for (const c of cams) for (const s of states) {
  const r = draw(c, s), raw = { raw: { width: W, height: H, channels: 3 } }, stamp = await sharp(Buffer.from(r.out.buffer), raw).resize(240).extend({ top: 2, bottom: 2, left: 2, right: 2, background: '#fff' }).png().toBuffer(), name = typeof c === 'string' ? c : 'main*', lab = `${def.id} ${name} ${s}`;
  tiles.push(await sharp(Buffer.from(r.out.buffer), raw).composite([...(W >= 900 || o.stamp ? [{ input: stamp, left: W - 248, top: H - Math.round((240 * H) / W) - 8 }] : []), { input: Buffer.from(`<svg width="${W}" height="26"><text x="8" y="18" font-size="14" font-family="sans-serif" fill="#b22">${lab}</text></svg>`), left: 0, top: 0 }]).png().toBuffer());
  console.log(`  ${lab}: paper ${r.share[0]} % · light ${r.share[1]} % · dark ${r.share[2]} % · ${Math.round(stats.tris / 1000)}k triangles in ${stats.calls} solid meshes`);
}
const n = tiles.length, cols = Number(o.cols ?? (n <= 2 ? n : Math.ceil(Math.sqrt(n)))), rows = Math.ceil(n / cols), out = path.resolve(typeof o.out === 'string' ? o.out : path.join(root, 'shots', `sketch-${def.id}.png`)); fs.mkdirSync(path.dirname(out), { recursive: true });
let img = sharp({ create: { width: cols * W + (cols - 1) * 6, height: rows * H + (rows - 1) * 6, channels: 3, background: '#222' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * (W + 6), top: Math.floor(i / cols) * (H + 6) }))).png(); const buf = await img.toBuffer(), big = cols * W > 2000; await (big ? sharp(buf).resize(2000) : sharp(buf)).toFile(out);
console.log(`${out}  (built in ${Math.round(tBuilt - t0)} ms, drawn in ${Math.round(performance.now() - tBuilt)} ms)`);
process.exit(broke ? 1 : 0);
