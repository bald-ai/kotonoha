import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const dir = new URL('../src/ui/', import.meta.url), files = fs.readdirSync(dir).filter((f) => f.endsWith('.css'));
const all = files.map((f) => [f, fs.readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]);
const CHEAP = new Set(['transform', 'opacity', 'translate', 'rotate', 'scale', 'visibility', 'none']);

test('the interface only ever animates transform and opacity', () => {
  const bad = [];
  for (const [f, css] of all) {
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const t of m[2].matchAll(/transition:([^;}]+)/g)) for (const p of t[1].replace(/\([^()]*(\([^()]*\)[^()]*)*\)/g, '').split(',')) { const name = p.trim().split(/\s+/)[0]; if (!CHEAP.has(name)) bad.push(`${f} ${m[1].trim().slice(-50)}: ${name}`); }
    for (const m of css.matchAll(/@keyframes (\w+)\{((?:[^{}]*\{[^{}]*\})+)\}/g)) for (const p of m[2].matchAll(/([a-z-]+):/g)) if (!CHEAP.has(p[1])) bad.push(`${f} @keyframes ${m[1]}: ${p[1]}`);
  }
  assert.deepEqual(bad, []);
});
test('nothing in the interface looks like a web app: no rounded cards, no glass, no blur', () => {
  for (const [f, css] of all) { assert.ok(!/backdrop-filter|filter:\s*blur/.test(css), f); const round = [...css.matchAll(/border-radius:\s*([\d.]+)(px|rem|em)\b/g)].filter((m) => Number(m[1]) > 0); assert.deepEqual(round.map((m) => m[0]), [], f); }
});
test('every font file is small enough: 450 KB for all', () => {
  const fonts = new URL('../assets/fonts/', import.meta.url), kb = fs.readdirSync(fonts).filter((f) => f.endsWith('.woff2')).reduce((n, f) => n + fs.statSync(new URL(f, fonts)).size, 0) / 1024; assert.ok(kb < 450, `${kb.toFixed(0)} KB`);
});
test('no look-behind in the game: one such pattern and an older Safari refuses the whole file', () => {
  const root = new URL('../src/', import.meta.url), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, d)) : [new URL(e.name, d)]));
  const bad = walk(root).filter((f) => f.pathname.endsWith('.ts') && /\/[^/\n]*\(\?<[=!][^/\n]*\//.test(fs.readFileSync(f, 'utf8'))).map((f) => f.pathname.split('/src/')[1]);
  assert.deepEqual(bad, []);
});
test('what she pulls belongs to her finger: a button that may be scrolled is taken away from it after a centimetre', () => {
  const css = all.map((x) => x[1]).join('\n'), rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /touch-action:none/.test(m[2])).map((m) => m[1]);
  for (const s of ['.fan-leaf', '.strip-slot.tile', '.prt-block', '.pad']) assert.ok(rules.some((r) => r.split(',').some((x) => x.trim().endsWith(s))), s);
  assert.ok(!/touch-action:(manipulation|auto)/.test(css), 'two fingers or a double tap would make the page grow');
});
