// The fox that opens: folded it is exactly the sitting fox, open it is exactly the flat page, and nothing stretches on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

globalThis.location ??= { hash: '' };
const { sitting, foxNets, foxPage, marksOn, PAGE_RATIO, inked, FoxSheet } = await load('src/chars/sheet.ts');
const s = sitting(), nets = foxNets(), len = (p, a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
for (const side of ['in', 'out']) {
  const net = nets[side], p = new Float32Array(net.nv * 3), F = net.n * 3;
  test(`${side}: closed = the sitting fox`, () => { net.pose(0, p, -1); let worst = 0; for (let i = 0; i < F * 3; i++) worst = Math.max(worst, Math.abs(p[i] - s.f.pos[i])); assert.ok(worst < 1e-4, `off by ${worst} m`); });
  test(`${side}: open = the page, every corner where the page has it`, () => {
    net.pose(5, p, 0); assert.ok(Math.abs(net.width / net.height - PAGE_RATIO) < 1e-6);
    for (let v = 0; v < net.nv; v++) { const x = (net.uv[v * 2] - 0.5) * net.width, z = (net.uv[v * 2 + 1] - 0.5) * net.height; assert.ok(Math.abs(p[v * 3] - x) < 2e-3 && Math.abs(p[v * 3 + 2] - z) < 2e-3 && p[v * 3 + 1] < 3e-3, `vertex ${v}: ${[p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]} should be ${[x, 0, z]}`); assert.ok(net.uv[v * 2] > -0.001 && net.uv[v * 2] < 1.001 && net.uv[v * 2 + 1] > -0.001 && net.uv[v * 2 + 1] < 1.001, 'outside the page'); }
  });
  test(`${side}: no facet stretches`, () => { const q = new Float32Array(net.nv * 3); net.pose(0, q, -9); for (const at of [0.4, 1.3, 2.5, 3.6, 4.3, 4.7]) { net.pose(at, p, -9); for (let i = 0; i < net.n; i++) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) assert.ok(Math.abs(len(p, i * 3 + a, i * 3 + b) - len(q, i * 3 + a, i * 3 + b)) < 1e-4, `facet ${i} at ${at}`); } });
  test(`${side}: the page between the facets is whole at the end`, () => { net.pose(5, p, 0); const idx = new Uint16Array(F + net.idx.length); assert.equal(net.between(5, p, idx, F), net.idx.length); });
  test(`${side}: eyes and nose lie on the page`, () => { for (const m of marksOn(net)) assert.ok(m.x > 0 && m.x < 1 && m.y > 0 && m.y < 1 && m.rx > 0 && m.ry > 0, JSON.stringify(m)); });
}
test('the living fox gets a place on the page for most of its corners', () => { const uv = foxPage(4000); let n = 0; for (let i = 0; i < uv.length; i += 2) if (uv[i] >= 0) n++; assert.ok(n > 400, `${n}`); });
test('the ink hook still finds its line in the look shader (src/core/look.ts), or the writing would silently turn grey', () => {
  const src = new FoxSheet({ inside: true }).mesh.material.fragmentShader; assert.ok(src.includes('k_ > .1 ? 60. : flood'), 'inked() found nothing to replace'); assert.notEqual(inked('pigment(C, tone, W, N, dep, fog, vAux.x, line, flood, vRevX.x, lum);'), 'pigment(C, tone, W, N, dep, fog, vAux.x, line, flood, vRevX.x, lum);');
});
