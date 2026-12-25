// One Cat, Flat (a3c): the counting, without a picture.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './_load.mjs';
const { FIRST, LATER, RULE, SHELVED, evening, lost, right, missing, NEW_AFTER, CALL, formOf, PLAIN } = await load('src/scenes/a3c.count.ts');
const { LOST_THINGS } = await load('src/lang/counting.ts');

test('every stamp does something, and no two do the same', () => {
  const all = [...FIRST, ...LATER], seen = new Set(all.map((s) => JSON.stringify(RULE[s])));
  assert.equal(seen.size, all.length); for (const s of all) { assert.notDeepEqual(RULE[s], PLAIN); assert.ok(CALL[s]); } assert.deepEqual(formOf(null), PLAIN);
});
test('what the clerk counted long ago is right, and every thing on a shelf has a right answer', () => {
  for (const t of SHELVED) { assert.ok(lost(t.id).right.length); if (t.was) assert.ok(right(t.id, t.was), `${t.id} ${t.was}`); }
  assert.equal(new Set(SHELVED.map((t) => t.id)).size, SHELVED.length);
});
test('an evening at the chute: all forty things, never one whose stamp has not come yet', () => {
  for (let seed = 1; seed < 400; seed++) {
    const e = evening(seed); assert.equal(e.length, LOST_THINGS.length); assert.equal(new Set(e).size, e.length);
    e.forEach((id, i) => { const have = [...FIRST, ...LATER.filter((_, k) => i >= NEW_AFTER[k])]; assert.equal(missing(id, have), null, `seed ${seed}, thing ${i}: ${id}`); });
    NEW_AFTER.forEach((n, k) => assert.equal(lost(e[n]).right[0], LATER[k]));
  }
});

// The same counting as in core-uniforms.test.mjs: what does not fit is not drawn on a weak card, and nobody here would see it.
const SIZE = { mat4: 4, mat3: 3 };
/** vec4 that the uniforms of a vertex shader take, those that are used. */
function slots(m) {
  const def = { ...m.defines }, on = [true], lines = [];
  for (const l of m.vertexShader.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    let q; if ((q = /^\s*#define\s+(\w+)\s*(.*)/.exec(l))) { if (on.at(-1)) { def[q[1]] = q[2]; lines.push(q[2]); } } else if ((q = /^\s*#if(n?)def\s+(\w+)/.exec(l))) on.push(on.at(-1) && (q[2] in def) !== !!q[1]); else if (/^\s*#if\s/.test(l)) on.push(on.at(-1)); else if (/^\s*#else/.test(l)) { const x = on.pop(); on.push(on.at(-1) && !x); } else if (/^\s*#endif/.test(l)) on.pop(); else if (on.at(-1)) lines.push(l);
  }
  const body = lines.join('\n'), seen = new Set(); let n = 0;
  for (const q of body.matchAll(/uniform\s+(?:(?:high|medium|low)p\s+)?(\w+)\s+([^;]+);/g)) for (const d of q[2].split(',')) { const x = /(\w+)\s*(?:\[\s*(\w+)\s*\])?/.exec(d.trim()); if (seen.has(x[1]) || (body.match(new RegExp(`\\b${x[1]}\\b`, 'g')) ?? []).length < 2) continue; seen.add(x[1]); n += (SIZE[q[1]] ?? 1) * (x[2] ? Number(def[x[2]] ?? x[2]) : 1); }
  return n;
}
test('the cat, the umbrellas and the counted things fit into the 256 uniform slots of a weak card', async () => {
  globalThis.location ??= { hash: '' }; const { materials } = await load('test/_a3c-mat.ts');
  for (const [name, m] of Object.entries(materials())) { const l = m.userData.live, rows = l ? l.chunk * l.names.reduce((a, k) => a + (k === 'instanceMatrix' ? 4 : 1), 0) : 0, n = slots(m); assert.ok(n > 20, `${name}: ${n}, the counting is broken`); assert.ok(n + rows <= 256, `${name}: ${n} of its own and ${rows} for live instances, more than 256`); console.log(`# ${name}: ${n + rows}`); }
});
