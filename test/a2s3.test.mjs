// II-3, the Paper Theatre: the evening from the first clap to the road of the moon, without a browser (test/_evening.mjs).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { evening } from './_evening.mjs';

const B = 'tag:stage/beam2', S = 'tag:stage/stand';
/** One step for each thing she has to work out: what she does, and the flag that says it worked. */
const STEPS = [
  ['a grove', async (e) => { await e.until('open1'); await e.bring('木', B); await e.step(3); }, (e) => e.story.beam.includes('林')],
  ['a wood', async (e) => { await e.bring('木', B); await e.until('open2'); }, 'gift'],
  ['come', async (e) => { await e.bring('来', S); await e.until('cat'); }, 'cat'],
  ['next one', async (e) => { await e.use(S); await e.until('fish'); await e.until('open3'); }, 'old'],
  ['swap the tags', async (e) => { await e.use('plate:ga'); await e.use('plate:o'); await e.use('cord'); await e.until('other'); await e.until('open4'); }, 'other'],
  ['night', async (e) => { await e.bring('夜', B); await e.until('night'); await e.step(5); }, 'night'],
  ['the moon comes', async (e) => { await e.use(S); await e.step(4); assert.ok(!e.store.is('a2s3.moon'), 'come alone is not enough: who?'); await e.bring('月', S); await e.until('moon'); await e.step(3); }, 'moon'],
  ['eat the moon', async (e) => { const r = e.theatre.rail.row; await e.use('plate:tsuki'); await e.use(`plate:${r[r.indexOf('o') - 1]}`); await e.use('cord'); await e.until('eaten'); await e.until('open5'); }, 'eaten'],
  ['the wrong way round', async (e) => { for (const f of ['ru', 'ka', 'e']) await e.use(`frog:${f}`, 0.8); await e.step(5); }, (e) => e.story.hung.every((x) => x === null)],
  ['go home', async (e) => { for (const f of ['ka', 'e', 'ru']) await e.use(`frog:${f}`, 0.8); await e.until('road'); await e.until('open6'); }, 'back'],
  ['love', async (e) => { await e.bring('好', 'ring:love'); await e.until('love'); await e.step(5); }, 'love'],
  ['and', async (e) => { await e.use('plate:to'); await e.use('plate:ga'); await e.use('plate:o'); await e.use('plate:ga'); await e.use('cord'); await e.until('together'); }, 'together'],
  ['curtain', async (e) => { await e.until('open8', 140); }, 'you'],
  ['the end', async (e) => { await e.use('exit'); await e.until('closed'); await e.step(8); }, (e) => !!(e.ended || e.app.went)],
];
const ok = (e, f) => (typeof f === 'function' ? f(e) : e.store.is(`a2s3.${f}`));

test('the evening from the first clap to the road of the moon', async () => {
  const e = await evening(); for (const [name, go, flag] of STEPS) { await go(e); assert.ok(ok(e, flag), name); } e.close();
});
test('reloaded after every step, nothing is lost', async () => {
  let e = await evening(); for (const [name, go, flag] of STEPS) { await go(e); assert.ok(ok(e, flag), name); if (name === 'the end') break; const step = e.story.step, beam = [...e.story.beam].join(), bag = e.game.leaves().map((l) => l.glyph).join(''); e.close(); e = await evening('reload'); await e.step(1.5); assert.ok(e.story.step >= step, `${name}: step`); assert.equal([...e.story.beam].join(), beam, `${name}: beam`); assert.equal(e.game.leaves().map((l) => l.glyph).join(''), bag, `${name}: bag`); } e.close();
});
test('any order: night comes early, the fish eats the moon, nobody ever swaps the tags', async () => {
  const e = await evening(); await e.until('open1'); await e.bring('森', B); await e.until('open2');
  await e.bring('夜', B); await e.until('night'); await e.step(5); await e.bring('来', S); await e.until('cat'); await e.use(S); await e.until('fish'); await e.until('open3'); await e.use(S); await e.step(4); await e.bring('月', S); await e.until('moon'); await e.step(3);
  await e.use('plate:tsuki'); await e.use('plate:neko'); await e.use('cord'); await e.step(6); assert.ok(!e.store.is('a2s3.eaten'), 'the moon eats the fish: not dark yet');
  await e.use('plate:sakana'); await e.use('plate:tsuki'); await e.use('cord'); await e.until('eaten'); assert.equal(e.store.get('a2s3.eater'), 'sakana'); await e.until('open5'); for (const f of ['ka', 'e', 'ru']) await e.use(`frog:${f}`, 0.8); await e.until('open6');
  await e.use('plate:to'); await e.use('plate:ga'); await e.use('plate:o'); await e.use('plate:ga'); await e.use('cord'); await e.step(9); assert.ok(!e.store.is('a2s3.together'), 'without the picture of love it is only dinner'); await e.bring('好', 'ring:love'); await e.until('love'); await e.step(5); await e.use('cord'); await e.until('together'); e.close();
});
after(() => { setTimeout(() => process.exit(process.exitCode ?? 0), 50).unref(); });
