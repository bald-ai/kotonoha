#!/usr/bin/env node
// Jokes and events in a real scene, without a browser and without a slot: the real App builds the scene in Node (test/_play.mjs), game.gag fires on the real
// thing, the pencil draws what is there. Shows whether the right thing acts, whether the face lands on it and whether anything hides the joke.
//
//   node src/fx/demo/flipscene.mjs a1s1 --list                      what can be used there, with its place
//   node src/fx/demo/flipscene.mjs a1s1 休,火,力 --on bowl,her,fox   ids, her, fox, or x:y:z
//   node src/fx/demo/flipscene.mjs a1s1 岩,雲 --extra                events beside her
//   options: --size 0.8  --frame 3.4 (metres)  --n 7  --tile 220  --yaw 20 --pitch 14 (default: the scene's own shot)  --hash "state=colour"  --ink  --t 1 (seconds before)  --spawn name  --at x,z (where she stands)  --out f.png
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { playground } from '../../../test/_play.mjs';
import { pencil } from './pencil.mjs';

const argv = process.argv.slice(2), o = {}, rest = []; for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else rest.push(argv[i]);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'), t0 = performance.now(), [scene, list = ''] = rest, T = Number(o.tile ?? 220), W = T * 2;
const p = await playground(scene, { loud: false, hash: `fresh&state=colour${typeof o.hash === 'string' ? '&' + o.hash : ''}`, spawn: typeof o.spawn === 'string' ? o.spawn : undefined }), { app, ctx, M } = p, { U } = M; await p.step(Number(o.t ?? 1.2)); const her = app.player; if (typeof o.at === 'string') { const [x, z] = o.at.split(',').map(Number); her.place([x, ctx.nav.empty ? 0 : ctx.nav.ground?.(x, z) ?? her.pos.y, z], 0); }
const items = ctx.items.list ?? []; if (o.list) { for (const i of items) { i.track(); console.log(`${i.active ? '+' : '-'} ${i.id.padEnd(24)} ${[i.pos.x, i.pos.y, i.pos.z].map((v) => v.toFixed(2)).join(' ').padEnd(22)} r ${i.def.r ?? 0.7}  ${i.def.label ?? ''}`); } for (const a of ctx.actors) console.log(`actor ${a.name}  ${[a.pos.x, a.pos.y, a.pos.z].map((v) => v.toFixed(2)).join(' ')}`); process.exit(0); }
const P0 = pencil({ W, U, sharp, ink: !!o.ink }), signs = [], fx = M.fx, gags = M.gags; fx.signs = { add: (c, x, y, z, s = {}) => signs.push({ c, x, y, z, vx: s.right ?? 0, vy: s.up ?? 0.5, t: app.time + (s.delay ?? 0), life: s.life ?? 1.4, size: s.size ?? 0.3, turn: s.turn ?? 0 }), update() {} };
const known = new Set(ctx.actors.flatMap((a) => (a.puppets ?? []).map((q) => q.mesh))), pup = (m) => ctx.actors.flatMap((a) => a.puppets ?? []).find((q) => q.mesh === m), main = ctx.def?.shots?.main ?? {}, spot = (id) => { if (id === 'her') return [her.pos.x, her.pos.y + 0.55, her.pos.z]; if (/^[-\d.]+:[-\d.]+:[-\d.]+$/.test(id)) return id.split(':').map(Number); const i = items.find((q) => q.id === id), a = ctx.actors.find((q) => q.name === id); if (a && !i) return [a.pos.x, a.pos.y + 0.4, a.pos.z]; if (!i) throw new Error(`no "${id}": ${items.map((q) => q.id).join(' ')} ${ctx.actors.map((q) => q.name).join(' ')}`); i.track(); return [i.pos.x, i.pos.y, i.pos.z]; };
async function frame() {
  const c = app.cam, k = c.cam; P0.cam.eye = [k.position.x, k.position.y, k.position.z]; P0.cam.R = [c.right.x, c.right.y, c.right.z]; P0.cam.U = [c.up.x, c.up.y, c.up.z]; P0.cam.F = [c.fwd.x, c.fwd.y, c.fwd.z]; P0.cam.k = W / 2 / Math.tan((k.fov * Math.PI) / 360); P0.clear(); let base = 0; const walk = [ctx.scene], mine = new Set([fx.blobs.mesh, fx.flakes.mesh]);
  while (walk.length) { const n = walk.pop(); if (!n || n.visible === false) continue; if (n.isMesh && !mine.has(n)) { const g = n.geometry, a = g.attributes, joke = [gags.act, gags.event].flatMap((x) => [x.props, x.face.cast]).find((x) => x.group === n.parent); base += 1000; if (joke) P0.draw(g, { joints: joke.data, pull: joke.pull.value, base, always: true, acts: 'props', still: joke.still.value }); else { n.updateWorldMatrix?.(true, false); const e = n.matrixWorld.elements, q = known.has(n) ? pup(n) : null; if (a.iPos) { P0.leaves(a, g.instanceCount === Infinity ? a.iPos.count : g.instanceCount, e); } else P0.draw(g, { e, base, joints: q?.data ?? null, acts: q ? 'people' : 'thing', inst: n.isInstancedMesh ? n.instanceMatrix.array : null, iaux: a.iaux?.array ?? null, n: n.isInstancedMesh ? n.count : 1 }); } } walk.push(...(n.children ?? [])); }
  P0.bits(fx.blobs, 6e6); P0.bits(fx.flakes, 7e6); P0.lines(); P0.marks(fx.marks); return P0.print(signs, app.time, T);
}
const rows = [], n = Number(o.n ?? (o.extra ? 10 : 7)), len = o.extra ? 5 : 2, times = o.times ? String(o.times).split(',').map(Number) : Array.from({ length: n }, (_, i) => (o.extra ? 0.3 : 0.14) + (i / (n - 1)) * (len - (o.extra ? 0.5 : 0.3)));
for (const on of o.extra ? ['her'] : String(o.on ?? 'her').split(',')) for (const w of list.split(',').filter(Boolean)) {
  gags.stop(); fx.clear(); signs.length = 0; await p.step(0.2); const at = spot(on), f = Number(o.frame ?? (o.extra ? 4.4 : 3.2)); ctx.cam.cut({ look: [at[0], at[1] + 0.25 + (o.extra ? 0.3 : 0), at[2]], yaw: Number(o.yaw ?? main.yaw ?? 20), pitch: Number(o.pitch ?? Math.min(20, main.pitch ?? 16)), fov: 20, frame: [f * 16 / 9, f], follow: 0, parallax: 0 }); await p.step(0.05);
  if (o.extra) void p.game.extra(w, ctx); else void p.game.gag(w, { at, size: Number(o.size ?? 0.8), ctx }); const k = gags.act.thing, row = []; if (!o.extra && k) console.log(`${w} on ${on}: ${k.who}${k.actor ? ` (${k.actor.name})` : ''} ${k.w.toFixed(2)} wide, ${k.h.toFixed(2)} high, block ${k.block}, foot ${[k.x, k.y, k.z].map((v) => v.toFixed(2)).join(' ')}, front ${k.front.toFixed(2)}, S ${gags.act.S.toFixed(2)}`);
  let last = 0; for (const t of times) { await p.step(t - last, 1 / 60); last = t; row.push(await frame()); } rows.push({ row, name: `${scene} · ${w} · ${on}` });
}
const out = path.resolve(typeof o.out === 'string' ? o.out : path.join(root, 'shots/flipscene.png')); fs.mkdirSync(path.dirname(out), { recursive: true });
await sharp({ create: { width: times.length * T, height: rows.length * (T + 3), channels: 3, background: '#555' } }).composite(rows.flatMap(({ row, name }, r) => [...row.map((input, i) => ({ input, left: i * T, top: r * (T + 3) })), { input: Buffer.from(`<svg width="${times.length * T}" height="22"><text x="5" y="16" font-family="sans-serif" font-size="15" fill="#b22">${name}</text></svg>`), left: 0, top: r * (T + 3) }])).png().toFile(out);
console.log(`${out}  ${rows.length} strips in ${((performance.now() - t0) / 1000).toFixed(1)} s${p.errors.length ? `, ${p.errors.length} errors: ${p.errors[0].slice(0, 400)}` : ''}`); process.exit(0);
