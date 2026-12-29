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
  assert.match(str('hint.look1', { thing: 'bell' }), /Look at the bell/);
  assert.equal(fill('{a} and {b}', { a: 'x' }), 'x and {b}');
  assert.ok(strs('hint.look').length >= 2);
  assert.throws(() => strs('no.such.thing'));
});
test('the goal lines: docs/GOALS.md says the same as STORY.md, each line has its row, and none is long or gives something away', () => {
  const { strings } = collect(), rows = fs.readFileSync(path.join(root, 'docs/GOALS.md'), 'utf8').split('\n').map((l) => l.split('|').slice(1, -1).map((x) => x.trim())).filter((c) => /^goal\./.test(c[2] ?? '')), lines = [...strings].filter(([id]) => id.startsWith('goal.'));
  for (const [, , id, line] of rows) assert.equal(line, strings.get(id), `Error: ${id} in docs/GOALS.md`);
  for (const [id, line] of lines) {
    assert.ok(rows.some((r) => r[2] === id), `Error: ${id} has no row in docs/GOALS.md`);
    assert.ok(line.split(' ').length <= (/^goal\.[p1]/.test(id) ? 12 : 15), `Error: ${id} is too long for somebody who is tired`);
    assert.doesNotMatch(line.replace(/“[^”]*”/g, '“”') /* (a sound in quotation marks is a sound: “ka me”) */, /\b(I|me|my|mine)\b|!|tegami|てがみ|手紙|kanji|kana\b/i, `Error: ${id} says something it must not say (docs/STORY.md, "What she wants")`);
    if (!/^goal\.(p|4-4)\./.test(id)) assert.doesNotMatch(line, /\bletters?\b/i, `Error: ${id}: "letter" belongs to the prologue and to IV-4`);
  }
});
test('no scene asks for a goal line that does not exist, and every line is used by somebody', () => {
  const { strings } = collect(), dir = path.join(root, 'src/scenes'), files = [...fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => path.join(dir, f)), path.join(root, 'src/game/goals.ts')], used = new Map();
  for (const f of files) for (const [, id] of fs.readFileSync(f, 'utf8').matchAll(/'(goal\.[\w.-]+)'/g)) if (!used.has(id)) used.set(id, path.basename(f));
  for (const [id, f] of used) assert.ok(strings.has(id), `Error: ${f} asks for ${id}. It is not in docs/STORY.md, "What she wants"`);
  for (const id of strings.keys()) if (id.startsWith('goal.')) assert.ok(used.has(id), `Error: nobody ever says ${id}`);
});
