#!/usr/bin/env node
// What a picture costs the graphics card, before and after a change of the renderer. There is no real card here, so Mesa paints the same still picture a
// dozen times on one thread, in Node, and the processor time is counted (other people's work does not count, no browser, no browser queue). The numbers say
// nothing about a real card in ms; they say whether a change made the picture dearer, and which part of it: shadows, the world (objects, ink lines, wash)
// or the print (paper, colours, grain, effects, letters).
//
//   node tools/paint.mjs a1s2 a2s1                     this tree, blank and in colour, 960x540
//   node tools/paint.mjs a1s2 --against ../art         the same places in another tree, taken in turns: both numbers and the difference
//   --size 1280x720   --times 10   --rounds 2 (best of)   --cam gate
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { args } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), places = o._.length ? o._ : ['a1s2', 'a2s1', 'a3s4', 'a4s2'], N = Number(o.times ?? 10), trees = [root, ...(o.against ? [path.resolve(String(o.against))] : [])], table = new Map();
const inside = `
  const p = app.pipe, gl = p.gl, px = new Uint8Array(4), cost = (n, f) => { const t = process.cpuUsage(); for (let i = 0; i < n; i++) { f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } const u = process.cpuUsage(t); return (u.user + u.system) / 1000 / n; }, finish = p.finish.bind(p);
  for (const on of [false, true]) {
    ctx.reveal.all(on); await step(0.6); cost(2, () => app.draw()); const all = cost(${N}, () => app.draw()); p.finish = () => {}; cost(1, () => app.draw()); const world = cost(${N}, () => app.draw()); p.finish = finish;
    const still = cost(${Math.max(3, N >> 1)}, () => { app.shadows.dirty = true; app.shadows.drawStatic(ctx.castStill, ctx.bounds); }), calls = (app.draw(), app.draw(), app.pipe.lean.calls);
    console.log('PAINT ' + JSON.stringify([all, world, all - world, still, calls, app.pipe.lean.tris]));
  }`;
for (let round = 0; round < Number(o.rounds ?? 2); round++) for (const id of places) for (const [i, tree] of trees.entries()) {
  const r = spawnSync(process.execPath, [path.join(root, 'tools/photo.mjs'), id, '--root', tree, '--size', String(o.size ?? '960x540'), '--eval', inside, '--out', `/tmp/paint-${process.pid}.png`, ...(o.cam ? ['--cam', String(o.cam)] : [])], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = [...r.stdout.matchAll(/^PAINT (.*)$/gm)].map((m) => JSON.parse(m[1])); if (rows.length < 2) { console.log(`${id} in ${tree}: ${(r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | ').slice(0, 300)}`); continue; }
  for (const [k, state] of ['blank', 'colour'].entries()) { const key = `${id} ${state}`, t = table.get(key) ?? []; table.set(key, t); t[i] = t[i] ? t[i].map((x, q) => Math.min(x, rows[k][q])) : rows[k]; }
}
const n = (x) => x.toFixed(0).padStart(4), d = (a, b) => `${((100 * (a - b)) / Math.max(1, b)).toFixed(0).padStart(4)} %`;
console.log(`processor ms per picture, painted by Mesa at ${o.size ?? '960x540'}, best of ${o.rounds ?? 2}` + (trees[1] ? `: this tree, ${path.basename(trees[1])}, difference` : ''));
for (const [k, [a, b]] of table) { if (!a) continue; console.log(k.padEnd(18) + [['picture', 0], ['world', 1], ['print', 2], ['still shadows', 3]].map(([w, q]) => `${w} ${n(a[q])}${b ? ` ${n(b[q])} ${d(a[q], b[q])}` : ''}`).join('   ') + `   ${a[4]} draw calls${b ? ` (${b[4]})` : ''}, ${Math.round(a[5] / 1000)}k triangles`); }
