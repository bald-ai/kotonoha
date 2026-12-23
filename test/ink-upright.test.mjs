// Writing from top to bottom: ー stands up, small signs and 、。 sit in the upper right of their square, whichever way the sign faces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
import { world } from './_stage.mjs';

world();
const { InkGlyphs } = await load('src/ink/atlas.ts');
const { Quaternion, Vector3 } = await import('three');
const near = (a, b, what) => assert.ok(Math.hypot(...a.map((x, i) => x - b[i])) < 1e-3, `${what}: ${a.map((x) => x.toFixed(3))} instead of ${b.map((x) => x.toFixed(3))}`);

for (const [name, q] of [['to the viewer', new Quaternion()], ['to the right', new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.2)], ['on the ground', new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)]]) test(`upright writing ${name}`, () => {
  const g = new InkGlyphs({ uniforms: {}, slot: () => 0 }, 32), at = [3, 2, -1], size = 0.5, first = g.text('コーッ、', { position: at, rotation: [q.x, q.y, q.z, q.w], size, vertical: true });
  const right = new Vector3(1, 0, 0).applyQuaternion(q), up = new Vector3(0, 1, 0).applyQuaternion(q);
  const where = (i) => Array.from(g.pos.array.slice((first + i) * 4, (first + i) * 4 + 3)), turn = (i) => new Quaternion(...g.rot.array.slice((first + i) * 4, (first + i) * 4 + 4));
  const want = (row, x, y) => new Vector3(...at).addScaledVector(up, (1.5 - row + y) * size).addScaledVector(right, x * size).toArray();
  near(where(0), want(0, 0, 0), 'コ'); near(where(1), want(1, 0, 0), 'ー'); near(where(2), want(2, 0.13, 0.1), 'ッ'); near(where(3), want(3, 0.6, 0.6), '、');
  near(new Vector3(1, 0, 0).applyQuaternion(turn(1)).toArray(), up.clone().negate().toArray(), 'ー runs down');
  near(new Vector3(1, 0, 0).applyQuaternion(turn(0)).toArray(), right.toArray(), 'コ stays as it is');
});
