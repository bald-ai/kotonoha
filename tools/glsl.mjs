#!/usr/bin/env node
// Compiles and links the game's shaders with Mesa: real GLSL ES 3.00 errors in a second, no browser, no queue.
//
//   node tools/glsl.mjs                    the shared materials, everybody in src/chars/cast.ts, the folding fox
//   node tools/glsl.mjs a1s1 a3s4          every material a scene has after it was built and started (test/_play.mjs builds it in Node)
//   node tools/glsl.mjs src/x.ts           a module that exports `materials`: a record of RawShaderMaterial, or a function that returns one
//   --lines 5                              prints that many lines of source around an error
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from '../test/_load.mjs';

globalThis.location ??= { hash: '' };
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), args = process.argv.slice(2), li = args.indexOf('--lines'), around = li >= 0 ? Number(args.splice(li, 2)[1]) : 0, jobs = [], seen = new Map();
/** The same text the renderer hands to the graphics card (src/core/lean.ts). */
const text = (m, frag) => `#version 300 es\nprecision highp int; precision highp sampler2D;\n${Object.entries(m.defines ?? {}).filter(([, v]) => v !== false).map(([k, v]) => `#define ${k} ${v}\n`).join('')}${frag ? m.fragmentShader : m.vertexShader}`;
const add = (name, m) => { if (!m?.fragmentShader) return; const vert = text(m, false), frag = text(m, true), key = vert + frag; if (seen.has(key)) return; seen.set(key, name); jobs.push({ name, vert, frag }); };
const all = (name, v) => { if (!v) return; if (Array.isArray(v)) v.forEach((m, i) => all(`${name}[${i}]`, m)); else if (v.fragmentShader) add(name, v); else if (typeof v === 'object') for (const [k, m] of Object.entries(v)) all(`${name}.${k}`, m); };
if (args.length) for (const f of args) {
  if (!f.includes('.')) { // a scene
    const { playground } = await import('../test/_play.mjs'), p = await playground(f, { loud: false }), c = p.app.ctx, met = new Set();
    const look = (o, d) => { if (!o || typeof o !== 'object' || met.has(o) || d > 3) return; met.add(o); if (o.isObject3D) { o.traverse((q) => { for (const m of [q.material].flat()) if (m) add(`${f} ${q.name || q.parent?.name || q.type}`, m); }); return; } if (Array.isArray(o) || o instanceof Set) for (const q of o) look(q, d + 1); else if (d < 2) for (const k of Object.keys(o)) { let v; try { v = o[k]; } catch { continue; } look(v, d + 1); } };
    look(c, 0); for (const k of Object.keys(p.app)) if (k !== 'ctx') look(p.app[k], 1); if (p.errors.length) console.log(`(${f}: ${p.errors.length} errors while building it in Node, first: ${p.errors[0].split('\n')[0].slice(0, 160)})`); continue;
  }
  const mod = await load(f), m = typeof mod.materials === 'function' ? await mod.materials() : mod.materials; if (!m) throw new Error(`${f} exports no "materials"`); all(path.basename(f, '.ts'), m); }
else {
  const { MAT } = await load('src/core/materials.ts'), { CAST } = await load('src/chars/cast.ts'), { FoxSheet } = await load('src/chars/sheet.ts'), { Fox } = await load('src/chars/fox.ts');
  all('MAT', MAT); for (const [n, c] of Object.entries(CAST)) { const a = c.make(1); a.puppets.forEach((p, i) => { add(`${n}${i ? ` ${i}` : ''}`, p.mesh.material); add(`${n}${i ? ` ${i}` : ''} shadow`, p.shadow.material); }); a.dispose(); }
  for (const inside of [true, false]) { const s = new FoxSheet({ inside }); add(`sheet ${inside ? 'inside' : 'outside'}`, s.mesh.material); add('sheet shadow', s.depth); } add('fox with writing', new Fox().letter(null).body.mesh.material);
}
const r = spawnSync('python3', [path.join(root, 'tools/glsl.py')], { input: JSON.stringify(jobs), encoding: 'utf8', maxBuffer: 1 << 26 });
let out = r.stdout; if (around) out = out.replace(/^(.*?)0:(\d+)\((\d+)\): (.*)$/gm, (line, _a, n, _c, _m, at) => { const name = out.slice(0, at).split('\n').reverse().find((l) => l.startsWith('FAIL '))?.slice(5), frag = out.slice(0, at).lastIndexOf('FRAG ') > out.slice(0, at).lastIndexOf('VERT ') || line.startsWith('FRAG'), j = jobs.find((q) => q.name === name), src = (frag ? j?.frag : j?.vert)?.split('\n') ?? []; return `${line}\n${src.slice(Math.max(0, n - around), Number(n) + around - 1).map((s, i) => `      ${Math.max(1, n - around + 1) + i}| ${s.slice(0, 220)}`).join('\n')}`; });
process.stdout.write(out); process.stderr.write(r.stderr ?? ''); console.log(`${jobs.length} programs, ${r.status === 0 ? 'all fine' : 'PROBLEMS'}`); process.exit(r.status ?? 1);
