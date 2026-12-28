// Every character the game can show must be in our cut-down fonts. If this fails: python3 tools/fonts.py  (needs: pip install fonttools brotli), then commit assets/fonts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const strip = (s) => s.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g, (_m, keep) => keep ?? ' ');
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const isJa = (c) => /[\u3000-\u30ff\u3400-\u9ffe\uff00-\uffef]/.test(c); // (U+9FFF is the end of the block: it stands in ranges, nobody writes it)

test('fonts: every character in our strings has a glyph', () => {
  const have = JSON.parse(fs.readFileSync(path.join(root, 'assets/fonts/chars.json'), 'utf8')), ja = new Set(have.ja), la = new Set(have.la), missing = new Map();
  for (const f of files(path.join(root, 'src'))) {
    if (!/\.(ts|css|html|txt)$/.test(f)) continue;
    let s = fs.readFileSync(f, 'utf8');
    s = f.endsWith('.ts') ? strip(s) : f.endsWith('.txt') ? s.split('\n').filter((l) => !l.startsWith('#')).join('\n') : f.endsWith('.css') ? s.replace(/\/\*[\s\S]*?\*\//g, '') : s;
    for (const c of s) if (c > '~' && !/\s/.test(c) && (isJa(c) ? !ja.has(c) : /src.(game|ui|scenes)./.test(f) && !f.endsWith('names.ts') && c.codePointAt(0) < 0x2190 && !la.has(c) && !ja.has(c))) missing.set(c, path.relative(root, f));
  }
  // names.ts holds names from all over the world as look-up keys; what the giver types may fall back to a system font.
  for (const c of 'ẞ№゠') missing.delete(c); // not in the fonts we chose; never used in our own lines
  assert.deepEqual([...missing], [], 'run: python3 tools/fonts.py');
});
test('fonts: within the budget of 450 KB', () => {
  const dir = path.join(root, 'assets/fonts'), n = fs.readdirSync(dir).filter((f) => f.endsWith('.woff2')).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0);
  assert.ok(n < 450 * 1024, `${n} bytes`);
});
