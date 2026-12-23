// The cast: rigs fit the shader, no act ever breaks a joint, budgets hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

globalThis.location ??= { hash: '' };
const chars = await load('src/chars/index.ts');

const run = (make, tris) => {
  const a = make();
  assert.ok(a.body.rig.names.length <= 24, 'too many joints');
  const n = a.puppets.reduce((s, p) => s + p.mesh.geometry.index.count / 3, 0);
  assert.ok(n < tris, `${n} triangles, allowed ${tris}`);
  for (const act of [...a.acts, null]) {
    if (act) void a.play(act); else a.steer(1, 0);
    for (let i = 0; i < 260; i++) {
      a.update(i % 3 ? 1 / 60 : 1 / 24);
      for (const p of a.puppets) for (const x of p.mesh.material.uniforms.uJ.value) if (!Number.isFinite(x) || Math.abs(x) > 1e3) assert.fail(`${act}: joint matrix ${x} at frame ${i}`);
    }
  }
  a.dispose();
};
test('courier: all acts', () => run(() => new chars.Courier(), 6000));
test('courier, prologue: all acts', () => run(() => new chars.Courier({ dark: true }), 6000));
test('fox: all acts', () => run(() => new chars.Fox(), 1500));
for (const [name, tris] of Object.entries({ SmallStone: 2600, DayKeeper: 2600, NightKeeper: 2800, Child: 2400, Cat: 2600 })) test(`${name}: all acts`, () => run(() => new chars[name]({ word: 3 }), tris));
test('an act resolves true when it ends and false when it is replaced', async () => {
  const f = new chars.Fox();
  const a = f.play('nod'); for (let i = 0; i < 120; i++) f.update(1 / 60);
  assert.equal(await a, true);
  const b = f.play('sneeze'); f.update(1 / 60); void f.play('tilt');
  assert.equal(await b, false);
});
