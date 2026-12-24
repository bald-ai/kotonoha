// A weak graphics card promises 256 vec4 of uniforms for a vertex shader, no more. Beyond that a program does not link, and what it draws is simply not there:
// on her laptop, not on ours. Our shader of the world is big (words, lamps, touch), and instances that move all the time bring their numbers along as uniforms.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { MAT } = await load('src/core/materials.ts'), SIZE = { mat4: 4, mat3: 3 };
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
test('the shaders of the world fit into the 256 uniform slots of a weak card', () => {
  for (const [name, m] of Object.entries({ world: MAT.world, inst: MAT.inst, instLive: MAT.instLive, instLiveDepth: MAT.instLiveDepth, puppet: MAT.puppet[0] })) {
    const own = slots(m), l = m.userData.live, rows = l ? l.chunk * l.names.reduce((a, k) => a + (k === 'instanceMatrix' ? 4 : 1), 0) : 0;
    assert.ok(own > 20, `${name}: ${own}, the counting is broken`); assert.ok(own + rows <= 256, `${name}: ${own} of its own and ${rows} for live instances are ${own + rows}, more than 256. Pack the new uniform into one that is there, or lower \`room\` in live() (src/core/materials.ts): then ctx.instances(…, { live: true }) can carry fewer than 27`);
  }
});
