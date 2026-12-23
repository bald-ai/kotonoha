#!/usr/bin/env node
// Film strips of the pools without a browser: tools/sketch.mjs with a clock. The show runs exactly as in the game (same code), only drawn in pencil.
//   node src/game/pool/demo/film.mjs --cam cup --eval "void __pool.cup.answer('ねこ', null)" --n 12 --every 0.3 --out /tmp/x.png [--mood day] [--size 480x270] [--from 0.2]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), argv = process.argv.slice(2), scene = argv[0]?.startsWith('--') || !argv.length ? 'a2s2' : argv.shift();
let s = fs.readFileSync(path.join(root, 'tools/sketch.mjs'), 'utf8');
const cut = (a, b) => { if (!s.includes(a)) throw new Error('sketch.mjs has changed: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
cut("path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')", JSON.stringify(root));
cut("from './worker-plugin.mjs'", `from ${JSON.stringify(path.join(root, 'tools/worker-plugin.mjs'))}`);
cut("const tBuilt = performance.now();", `const tBuilt = performance.now();
const tick = async (sec) => { for (let i = 0, n = Math.round(sec * 30); i < n; i++) { soft('update', () => ctx.update(1 / 30)); for (let q = 0; q < 3; q++) await new Promise(setImmediate); } };
soft('start', () => def.start?.(ctx)); await tick(0.2); if (o.eval) { try { await (0, eval)('(async () => { ' + o.eval + ' })()'); } catch (e) { console.error('eval:', e); } } await tick(Number(o.from ?? 0.1));`);
cut("ui: ghost(), input: ghost()", "ui: ghost(), input: { locked: false, touch: false, axis: { x: 0, y: 0 }, lock: () => () => {} }, hold: () => () => {}, width: 1600, height: 900");
cut("for (const c of cams) for (const s of states) {", `const F = Number(o.n ?? 12), every = Number(o.every ?? 0.3); for (let fr = 0; fr < F; fr++) { if (fr) await tick(every); const c = cams[0], s = states.at(-1);`);
cut("lab = `${def.id} ${name} ${s}`", "lab = (Number(o.from ?? 0.1) + fr * every).toFixed(2)");
cut("console.log(`  ${lab}:", "if (fr === F - 1) console.log(`  ${lab}:");
const tmp = path.join(root, 'tools', `.film-${process.pid}.mjs`); fs.writeFileSync(tmp, s);
const args = { '--size': '480x270', '--mood': 'day', '--state': 'colour', '--flags': 'a2s2.all', ...{} }; for (const [k, v] of Object.entries(args)) if (!argv.includes(k)) argv.push(k, v);
const r = spawnSync(process.execPath, [tmp, scene, ...argv], { stdio: 'inherit' }); fs.rmSync(tmp, { force: true }); process.exit(r.status ?? 1);
