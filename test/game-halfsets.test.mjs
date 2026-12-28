// Older versions waited until every tag of a set had its leaf. Whoever closed them in the middle opens this one: what is right there stays for good, what is wrong comes home,
// and she can go on (test/saves-open, written by playing rc7 and rc9: tools/dry.mjs of those trees).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { player } from '../tools/dry.mjs';
import { errors } from '../tools/player.mjs';

const dir = new URL('./saves-open/', import.meta.url), open = await player();
const half = fs.readdirSync(dir).filter((f) => /-(two-tags|full-wrong|hill-fire|hill-turned|family-two|step-two)/.test(f)).sort();
for (const f of half) test(`a set that was half full in an older version: ${f}`, { timeout: 120000 }, async () => {
  const b = await open(null, {}), save = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')), was = JSON.parse(save['kotonoha.save']).sec.sets; await b.load(Object.entries(save)); await b.settle(); await b.step(3);
  const s = await b.st(), at = `${s.scene}/`; assert.deepEqual(errors(b), []);
  for (const set of s.game.sets.filter((x) => !x.done)) {
    const old = was[at + set.id]?.on ?? {};
    for (const t of set.tags) { const l = set.on[t.id]; assert.ok(!l || t.is.includes(l), `${set.id}/${t.id}: ${l} is wrong and still hangs there`); if (old[t.id] && t.is.includes(old[t.id])) assert.equal(l, old[t.id], `${set.id}/${t.id}: ${old[t.id]} was right and is gone`); }
  }
  if (/^i[34]/.test(f)) { const set = s.game.sets.find((x) => !x.done); for (const t of set.tags) { if ((await b.st()).game.sets.find((x) => x.id === set.id).on[t.id]) continue; await b.do(`hang ${t.is[0]} ${set.id}/${t.id}`); await b.do('leave'); } await b.settle(90); assert.equal((await b.st()).game.sets.find((x) => x.id === set.id).done, true); assert.deepEqual(errors(b), []); }
  await b.close();
});
