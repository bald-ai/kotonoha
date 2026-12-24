// III-D: the rule of the night train. Every order there is, by brute force.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import * as esbuild from 'esbuild';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = await esbuild.build({ entryPoints: [path.join(root, 'src/scenes/a3d.rule.ts')], bundle: true, format: 'esm', write: false, logLevel: 'error' });
const R = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

/** All trains that can be made from this one. */
function* trains(train, plug) { yield train; for (const c of R.ALL) if (R.fits(train, c, plug)) yield* trains([...train, c], plug); }

test('exactly one train takes all nine, and only with ス in the pudding', () => {
  const full = (plug) => [...trains(['light'], plug)].filter(R.whole);
  assert.deepEqual(full('ス').map((t) => R.word(t, 'ス')), ['ライトイレコードアイスープリンスタートレイン']);
  assert.equal([...R.word(full('ス')[0], 'ス')].length, 22);
  assert.equal(full('').length, 0); assert.equal(full('ト').length, 0);
});
test('nobody can stand behind the engine', () => { for (const plug of ['', 'ス', 'ト']) for (const t of trains(['light'], plug)) if (t.includes('engine')) assert.equal(t[t.length - 1], 'engine'); });
test('in every state something can be coupled, or the last car can go home again', () => {
  for (const plug of ['', 'ス', 'ト']) for (const t of trains(['light'], plug)) assert.ok(t.length > 1 || R.ALL.some((c) => R.fits(t, c, plug)), t.join(' '));
});
test('the two short trains of the design leave somebody behind', () => {
  assert.ok(R.fits(['light'], 'engine')); assert.ok(R.fits(['light', 'toilet', 'record', 'door', 'ice'], 'start')); assert.ok(R.fits(['light', 'toilet', 'record', 'door', 'ice', 'soup', 'pudding'], 'engine', 'ト'));
});
test('one lamp, two words', () => { assert.equal(R.signal('ス'), 'トップ'); assert.equal(R.signal('ト'), 'スップ'); assert.equal(R.reads('pudding', 'ス'), 'プリンス'); assert.equal(R.reads('pudding', 'ト'), 'プリント'); });
