import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect, render } from '../tools/strings.mjs';
import { load } from './_load.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('the strings in the game are the strings in the documents', () => {
  const { strings, problems } = collect();
  assert.deepEqual(problems, [], 'Error: broken lines in ```strings blocks');
  assert.ok(render(strings) === fs.readFileSync(path.join(root, 'src/game/strings.data.ts'), 'utf8'), 'Error: strings are out of date, run: node tools/strings.mjs  (then commit src/game/strings.data.ts)');
});
test('str fills slots, strs collects numbered lines', async () => {
  const { str, strs, fill } = await load('src/game/strings.ts');
  assert.equal(str('pro.1'), 'One letter left.');
  assert.match(str('hint.look1', { thing: 'bell' }), /looking at the bell/);
  assert.equal(fill('{a} and {b}', { a: 'x' }), 'x and {b}');
  assert.ok(strs('wind.no').length >= 3);
  assert.throws(() => strs('no.such.thing'));
});
test('the voice keeps its rules: no exclamation marks, never "I", "me", "my"', async () => {
  const { STRINGS } = await load('src/game/strings.data.ts');
  for (const [id, text] of Object.entries(STRINGS)) {
    if (/^(set|sys|give|cover|book|cred|pause)\./.test(id)) continue;
    assert.ok(!text.includes('!'), `${id}: ${text}`);
    assert.ok(!/\b(I|me|my)\b/.test(text), `${id}: ${text}`);
  }
});
