// The fourteen lights (docs/design/fourteen-lights.md), without a picture: every place from I-1 to III-4 has exactly one, every lantern belongs to one place, and the
// notes come in the order of the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './_load.mjs';
import { climbTable } from '../tools/climb.mjs';

const { WAY, N, lampOf, placeOf } = await load('src/game/flames.ts'), root = new URL('..', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8');

test('fourteen places, fourteen lanterns, fourteen notes, and nothing twice', () => {
  assert.equal(N, 14); assert.equal(/export const FLAMES = \[([^\]]*)\]/.exec(read('src/audio/cues.ts'))[1].split(',').length, 14, 'one note for each'); assert.equal(new Set(WAY).size, 14);
  const { road } = climbTable(); assert.deepEqual([...WAY], road.slice(road.indexOf('a1s1'), road.indexOf('a3s4') + 1), 'the way is the road from I-1 to III-4');
  assert.deepEqual([...WAY].map(lampOf).sort((a, b) => a - b), Array.from({ length: 14 }, (_, i) => i)); assert.equal(lampOf('a1s1'), 13, 'the one she stood under'); assert.equal(lampOf('a3s4'), 0, 'the star on the summit');
  for (const p of WAY) assert.equal(placeOf(lampOf(p)), p); assert.equal(lampOf('a1d'), -1); assert.equal(lampOf('prologue'), -1);
});
test('one light hides in each of them, and only there', () => {
  const files = fs.readdirSync(new URL('src/scenes', root)), calls = files.filter((f) => f.endsWith('.ts') && /\.flame\(\{/.test(read(`src/scenes/${f}`)));
  for (const p of WAY) { assert.ok(files.includes(`${p}.flame.ts`), `${p}.flame.ts`); assert.equal((read(`src/scenes/${p}.flame.ts`).match(/g\.flame\(\{|stage\(ctx\)\.flame\(\{/g) ?? []).length, 1, p); assert.ok(files.some((f) => f !== `${p}.flame.ts` && read(`src/scenes/${f}`).includes(`./${p}.flame'`)), `${p}: somebody has to call it`); }
  for (const f of calls) assert.ok(/^a\d(s\d|f|[a-e])\.flame\.ts$/.test(f), `${f}: a light belongs into a file of its own`);
});
test('nobody is told about them: no goal, no hint, no number', () => {
  for (const f of ['src/game/flame.ts', ...WAY.map((p) => `src/scenes/${p}.flame.ts`)]) { const s = read(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.ok(!/g\.(hint|goal|nudge)\(|label:/.test(s), f); if (!f.endsWith('/flame.ts')) assert.ok(!/\.tell\(/.test(s), `${f}: the voice speaks twice in the whole game`); }
  const said = read('docs/acts/lights.md').match(/^lamp\.\w+ \|/gm); assert.deepEqual(said, ['lamp.first |', 'lamp.last |']);
});
