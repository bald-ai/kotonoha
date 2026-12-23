#!/usr/bin/env node
// Flip book: film strips of jokes and events in seconds, WITHOUT a browser and without a slot. Real jokes (act.ts, magic.ts, props, faces, the soft body),
// drawn by a small pencil: flat pigment, two washes, one line. For timing, places, sizes and holes. The look itself: strips.mjs (needs a browser slot).
//
//   node src/fx/demo/flip.mjs 山,川,木                    nine frames of each on a stone
//   node src/fx/demo/flip.mjs all --from 0 --to 24        by number
//   node src/fx/demo/flip.mjs 岩,炎 --extra --n 12        the five-second events, with her standing beside
//   options: --on stone|post|tree|wide|her (comma list)  --n 9  --tile 200  --times 0.2,0.4  --zoom 1.2  --ink  --out f.png  --cols 1
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { pencil } from './pencil.mjs';

const argv = process.argv.slice(2), o = {}, rest = []; for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else rest.push(argv[i]);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), t0 = performance.now(), tmp = `/tmp/flip-${process.pid}.mjs`;
// Sound and written signs are not drawn here: two stand-ins.
const mute = { name: 'mute', setup(b) { b.onResolve({ filter: /audio\/index/ }, () => ({ path: 'audio', namespace: 'mute' })); b.onResolve({ filter: /^\.\/signs$/ }, (a) => (a.importer.includes('/src/fx/') ? { path: 'signs', namespace: 'mute' } : undefined)); b.onLoad({ filter: /.*/, namespace: 'mute' }, (a) => ({ contents: a.path === 'audio' ? 'export const audio = { sfx() {}, cue() {}, hush() {} };' : 'export class FloatingSigns {}', loader: 'js' })); } };
await esbuild.build({ stdin: { contents: `export { Act } from './src/fx/act'; export { Magic } from './src/fx/magic'; export { GAGS, EXTRAS } from './src/fx/registry'; import './src/fx/gags'; export { Geo } from './src/kit/geo'; export { U } from './src/core/materials'; export { Vector3, Group } from 'three';`, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', target: 'node22', outfile: tmp, logLevel: 'error', absWorkingDir: root, plugins: [mute], define: { __DEV__: 'true', __BUILD__: '"flip"' } });
let M; try { M = await import(pathToFileURL(tmp).href); } finally { fs.rmSync(tmp, { force: true }); }
const { Act, Magic, GAGS, EXTRAS, Geo, U, Vector3, Group } = M;

// ---------------------------------------------------------------- the stage
const T = Number(o.tile ?? 200), W = T * 2, extra = !!o.extra, zoom = Number(o.zoom ?? 1);
const stone = () => { const g = new Geo(4); g.ico(0.52, 3, { color: '#b8b3a4', kind: 'stone' }).noise(0.09, 1.7).scale(1.1, 0.95, 0.95).move(0, 0.44, 0); return g.bake(); };
const post = () => { const g = new Geo(4); g.box(0.13, 1.15, 0.13, { color: '#8a5f42', bevel: 0.02 }); return g.bake(); };
const wide = () => { const g = new Geo(4); g.box(2.2, 0.9, 0.7, { color: '#b8b3a4', kind: 'stone', bevel: 0.08 }).noise(0.06, 2); return g.bake(); };
const tree = () => { const g = new Geo(4); g.cyl(0.2, 0.12, 2.6, { color: '#6d4a36' }); for (const [x, y, r] of [[0, 3.1, 0.9], [-0.8, 2.6, 0.7], [0.8, 2.7, 0.7]]) g.ico(r, 2, { color: '#cf4c28' }).noise(0.1, 2, x).move(x, y, 0); return g.bake(); };
const girl = () => { const g = new Geo(4); g.lathe([[0, 0], [0.21, 0.04], [0.20, 0.12], [0.13, 0.40], [0.07, 0.48]], { color: '#fbf7ee', sides: 14 }); g.ico(0.185, 2, { color: '#fbf7ee' }).move(0, 0.63, 0); g.lathe([[0.33, 0.70], [0.12, 0.86], [0, 0.90]], { color: '#e2b765', sides: 16 }); g.lathe([[0.12, 0.44], [0.13, 0.48], [0.11, 0.52]], { color: '#d3141a', sides: 12 }); for (const x of [-0.065, 0.065]) g.ico(0.024, 1, { color: '#1d181e' }).move(x, 0.61, 0.175); return g.bake(); };
const THINGS = { stone: { geo: stone, h: 0.93, w: 1.12, front: 0.5, view: 3.3, at: 0.78 }, post: { geo: post, h: 1.15, w: 0.13, front: 0.07, view: 3.3, at: 1.0 }, tree: { geo: tree, h: 4, w: 2.8, front: 0.9, view: 7, at: 2.4, part: true }, wide: { geo: wide, h: 0.9, w: 2.2, front: 0.35, view: 4.4, at: 0.9 }, her: { geo: girl, h: 0.92, w: 0.5, front: 0.2, view: 2.6, at: 0.7, who: 'her' } };
let cam = { eye: [0, 0, 0], F: [0, 0, 0], R: [1, 0, 0], U: [0, 1, 0], k: 1 };
function aim(x, y, size) { const p = 12 * Math.PI / 180, f = 20 * Math.PI / 180, d = size / zoom / 2 / Math.tan(f / 2); cam.F = [0, -Math.sin(p), -Math.cos(p)]; cam.U = [0, Math.cos(p), -Math.sin(p)]; cam.eye = [x, y + Math.sin(p) * d, Math.cos(p) * d]; cam.k = W / 2 / Math.tan(f / 2); rig.cam.position.set(...cam.eye); rig.px = cam.k / d; }
const proj = (x, y, z, P, i) => { const a = x - cam.eye[0], b = y - cam.eye[1], c = z - cam.eye[2], d = a * cam.F[0] + b * cam.F[1] + c * cam.F[2], q = d > 0.1 ? cam.k / d : 0; P[i * 3] = W / 2 + q * (a * cam.R[0] + b * cam.R[1] + c * cam.R[2]); P[i * 3 + 1] = W / 2 - q * (a * cam.U[0] + b * cam.U[1] + c * cam.U[2]); P[i * 3 + 2] = d; };
const rig = { right: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0), fwd: new Vector3(0, 0, -1), cam: { position: new Vector3() }, px: 100, project(x, y, z, s) { const P = [0, 0, 0]; proj(x, y, z, P, 0); s.x = P[0]; s.y = P[1]; return true; }, pixelsPerMetre() { return this.px; } };
const player = { name: 'player', visible: true, pos: new Vector3(-1.55, 0, 0), air: 0, acts: [], play() {} }, app = { time: 0, width: W, height: 900, cam: rig, shadows: { dirty: false }, player, ctx: null, pipe: {}, params: {} };
const ctx = { scene: new Group(), castLive: new Group(), fx: new Group(), actors: [player], player, mood: { num: () => 0 }, reveal: { strength: () => 1, reached: () => 1 }, gone: false, app }; app.ctx = ctx;
const m = new Magic(app); m.ctx = ctx; const signs = []; m.signs = { add: (c, x, y, z, s = {}) => signs.push({ c, x, y, z, vx: s.right ?? 0, vy: s.up ?? 0.5, t: app.time + (s.delay ?? 0), life: s.life ?? 1.4, size: s.size ?? 0.3, turn: s.turn ?? 0 }), update() {} };
const gagAct = new Act(app, m, true), event = new Act(app, m, false), made = new Map();
const ready = (d, a) => { if (!made.has(d)) made.set(d, a.bake(d, made.size + 1)); return made.get(d); };

// ---------------------------------------------------------------- drawing
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), P0 = pencil({ W, U, sharp, ink: !!o.ink }), { mesh, bits, marks } = P0; Object.assign(P0.cam, cam); cam = P0.cam;
async function frame(geo) {
  P0.clear(); P0.ground(shadows); if (geo) mesh(geo, null, 0, 1000, false); if (extra) { const g = herGeo; g.attributes.position.array.set(herPos); mesh(g, null, 0, 2000, false); }
  for (const a of [gagAct, event]) { if (!a.playing) continue; for (const c of [a.props, a.face.cast]) { if (!c.group.visible) continue; for (const q of c.group.children) if (q.visible) mesh(q.geometry, c.data, c.pull.value, c === a.props ? 3000 : 4000, true, c.still.value); } }
  bits(m.blobs, 6000); bits(m.flakes, 7000); P0.lines(); marks(m.marks); return P0.print(signs, app.time, T);
}
let shadows = []; const herGeo = girl(), herRest = Float32Array.from(herGeo.attributes.position.array), herPos = Float32Array.from(herRest);

// ---------------------------------------------------------------- all strips
const DEF = extra ? EXTRAS : GAGS, all = [...DEF.keys()], want = rest[0] === 'all' ? all.slice(Number(o.from ?? 0), Number(o.to ?? 999)) : rest.join(',').split(',').filter(Boolean), things = extra ? ['spot'] : String(o.on ?? 'stone').split(','), len = extra ? 5 : 2, n = Number(o.n ?? (extra ? 12 : 9)), times = o.times ? String(o.times).split(',').map(Number) : Array.from({ length: n }, (_, i) => (extra ? 0.3 : 0.12) + (i / (n - 1)) * (len - (extra ? 0.5 : 0.24))), rows = [];
for (const on of things) for (const w of want) {
  const c = [...w], d = DEF.get(w) ?? (extra ? undefined : GAGS.get(c[c.length - 1]) ?? GAGS.get(c[0]) ?? GAGS.get('?')); if (!d) { console.error(`nothing for ${w}`); continue; }
  gagAct.stop(); event.stop(); m.clear(); signs.length = 0; const th = THINGS[on], a = extra ? event : gagAct; let geo = null;
  if (extra) { aim(-0.62, 1.02, 4.4); for (let i = 0; i < herRest.length; i += 3) { herPos[i] = herRest[i] * 1.1 - 1.55; herPos[i + 1] = herRest[i + 1] * 1.1; herPos[i + 2] = herRest[i + 2] * 1.1; } player.pos.set(-1.55, 0, 0); void a.play(ready(d, a), { who: 'thing', actor: null, x: 0, y: 0, z: 0, h: 1, w: 1, block: -1, front: 0.1, paper: NaN, part: false }, ctx, 1); a.v[15] = 1; } else { geo = th.geo(); aim(0, th.at, th.view); player.pos.set(-2, 0, 1); const actor = th.who ? { name: 'player', visible: true, pos: new Vector3(), air: 0, acts: [], play() {} } : null; void a.play(ready(d, a), { who: th.who ?? 'thing', actor, x: 0, y: 0, z: 0, h: th.h, w: th.w, block: -1, front: th.front, paper: NaN, part: !!th.part }, ctx); }
  let t = 0; const row = []; for (const at of times) { while (t < at - 1e-6) { const dt = Math.min(1 / 60, at - t); t += dt; app.time += dt; U.uTime.value = app.time; m.update(dt); a.update(dt); } const s = a.soft; shadows = extra ? [[-1.55, 0, 0.3]] : [[(s.x ?? 0), 0, th.w * 0.5 * (on === 'post' ? 1.6 : 1) * clamp(s.sr * (1 - 0.35 * s.y), 0.2, 2)]]; row.push(await frame(geo, on)); } rows.push({ row, name: `${w} · ${on}` });
}
const out = path.resolve(typeof o.out === 'string' ? o.out : path.join(root, 'shots/flip.png')); fs.mkdirSync(path.dirname(out), { recursive: true }); const cols = Number(o.cols ?? 1), SW = times.length * T, R = Math.ceil(rows.length / cols);
await sharp({ create: { width: SW * cols + (cols - 1) * 8, height: R * (T + 3), channels: 3, background: '#555' } }).composite(rows.flatMap(({ row, name }, r) => { const X = (r % cols) * (SW + 8), Y = Math.floor(r / cols) * (T + 3); return [...row.map((input, i) => ({ input, left: X + i * T, top: Y })), { input: Buffer.from(`<svg width="${SW}" height="22"><text x="5" y="16" font-family="sans-serif" font-size="15" fill="#b22">${name}</text></svg>`), left: X, top: Y }]; })).png().toFile(out);
console.log(`${out}  ${rows.length} strips in ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(0);
