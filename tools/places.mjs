#!/usr/bin/env node
// The whole game as a book: one to three true pictures of each of the 19 places, always at the same moments of their play files, and sheets that put two such
// books side by side. For every change in src/core/look.ts and other things that all places share: nothing may break where nobody looks.
//
//   node tools/places.mjs --out /tmp/book/after                     all places (about ten minutes on a quiet machine)
//   node tools/places.mjs --out /tmp/book/after a1s1 a2s2           only these
//   node tools/places.mjs --out /tmp/book/after --root /other/tree  another worktree
//   --hash whole                                                    the camera stays at the whole picture (lens.ts is off): only the look is compared
//   node tools/places.mjs --pair /tmp/book/before /tmp/book/after --sheet /tmp/pairs-%.jpg     left before, right after; % = number of the sheet
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
/** place: the steps of test/play/<place>.txt after which a picture is taken; or what photo.mjs is told */
const BOOK = {
  prologue: [0, 6], a1s1: [0, 25], a1s2: [18, 24], a1s3: [12, 31], a1s4: [1, 33, 41], a1s5: [20, 40], a2s1: [11, 35], a2s2: [27, 52], a2s3: [0, 38], a2s4: [25, 28], a2f: [17, 24],
  a3s1: [29, 38], a3s2: [0, 35], a3s3: [19, 31], a3s4: [3, 20, 60], a4s1: [0, 5, 29], a4s2: [4, 12, 36], a4s3: [2, 15, 47],
  'a4s4-letter': ['--hash', 'at=walk', '--cam', 'as-is', '--t', '12'], 'a4s4-home': ['--cam', 'as-is', '--t', '9'],
};
const argv = process.argv.slice(2), o = {}, names = [];
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--pair') { o.pair = [argv[++i], argv[++i]]; } else if (a.startsWith('--')) o[a.slice(2)] = argv[++i]; else names.push(a); }

if (o.out) for (const s of names.length ? names : Object.keys(BOOK)) {
  const at = BOOK[s], dir = path.join(o.out, s); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const how = typeof at[0] === 'number' ? ['--play', '--until', String(Math.max(1, at[at.length - 1])), '--take', JSON.stringify(Object.fromEntries(at.map((n) => [n, ['as-is']]))), ...(o.hash ? ['--hash', o.hash] : [])] : at;
  const r = spawnSync(process.execPath, [path.join(o.root ?? here, 'tools/photo.mjs'), s, ...how, '--size', o.size ?? '1280x720', '--dir', dir, '--out', path.join(o.out, `${s}.png`)], { encoding: 'utf8', timeout: 900000 });
  console.log(s.padEnd(12), (r.stdout + r.stderr).split('\n').filter((l) => /most:|PROBLEM|Error|error|ERROR/.test(l)).join(' | ').slice(0, 220) || `status ${r.status}`);
}

if (o.pair) {
  const [A, B] = o.pair, W = 960, H = 540, per = Number(o.per ?? 4), pairs = [], label = (t) => Buffer.from(`<svg width="${W}" height="22"><rect width="${t.length * 8 + 12}" height="20" fill="#fff"/><text x="6" y="15" font-family="monospace" font-size="13" fill="#c00">${t}</text></svg>`);
  for (const s of names.length ? names : Object.keys(BOOK)) { const list = (d) => (fs.existsSync(path.join(d, s)) ? fs.readdirSync(path.join(d, s)).filter((f) => f.endsWith('.png')).sort() : []), a = list(A), b = list(B); for (let i = 0; i < Math.min(a.length, b.length); i++) pairs.push([s, i, path.join(A, s, a[i]), path.join(B, s, b[i])]); }
  for (let n = 0; n * per < pairs.length; n++) {
    const part = pairs.slice(n * per, n * per + per), kids = [];
    for (const [k, [s, i, a, b]] of part.entries()) for (const [x, f] of [[0, a], [1, b]]) { kids.push({ input: await sharp(f).resize({ width: W, height: H }).toBuffer(), left: x * (W + 6), top: k * (H + 6) }); if (!x) kids.push({ input: label(`${s} ${i}`), left: 0, top: k * (H + 6) }); }
    const out = (o.sheet ?? '/tmp/pairs-%.jpg').replace('%', n); await sharp({ create: { width: 2 * W + 6, height: part.length * (H + 6), channels: 3, background: '#111' } }).composite(kids).jpeg({ quality: 88 }).toFile(out); console.log(out, part.map((p) => `${p[0]} ${p[1]}`).join(', '));
  }
}
