// Who still holds a place that is over? Takes a picture of the memory and prints the shortest way from the roots to every SceneCtx that is left
// (weak references do not count). One line per step, from the place outwards. Used by: node tools/dry.mjs --all --places 5 --leaks
import v8 from 'node:v8';
import vm from 'node:vm';

export async function whoHolds(what = 'SceneCtx', most = 12) {
  v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc'); gc(); await new Promise((r) => { setTimeout(r, 60); }); gc();
  const parts = []; for await (const c of v8.getHeapSnapshot()) parts.push(c); const S = JSON.parse(Buffer.concat(parts).toString()); parts.length = 0;
  const { nodes: N, edges: E, strings: T, snapshot: { meta: F } } = S, nf = F.node_fields.length, ef = F.edge_fields.length, nT = F.node_types[0], eT = F.edge_types[0], n = N.length / nf, first = new Uint32Array(n + 1);
  for (let i = 0, e = 0; i < n; i++) { e += N[i * nf + 4]; first[i + 1] = e; }
  const from = new Int32Array(n).fill(-1), via = new Int32Array(n).fill(-1), q = new Int32Array(n); let z = 1; from[0] = 0;
  for (let h = 0; h < z; h++) {
    const i = q[h];
    for (let k = first[i]; k < first[i + 1]; k++) {
      const t = eT[E[k * ef]], name = E[k * ef + 1]; if (t === 'weak' || (t === 'internal' && /weak/i.test(T[name] ?? '') && Number(/^part of key .*?@(\d+)\)/.exec(T[name])?.[1]) !== N[i * nf + 2])) continue; // (what a WeakMap keeps for a key is held by that key)
      const j = E[k * ef + 2] / nf; if (from[j] < 0) { from[j] = i; via[j] = k; q[z++] = j; }
    }
  }
  const thing = (i) => `${nT[N[i * nf]]} ${T[N[i * nf + 1]].slice(0, 50)}`, step = (k) => { const t = eT[E[k * ef]], x = E[k * ef + 1]; return t === 'element' || t === 'hidden' ? `[${x}]` : T[x].slice(0, 40); };
  const field = (i, name) => { for (let k = first[i]; k < first[i + 1]; k++) if (eT[E[k * ef]] === 'property' && T[E[k * ef + 1]] === name) return E[k * ef + 2] / nf; return -1; }, out = [];
  for (let i = 0; i < n && out.length < most; i++) {
    if (nT[N[i * nf]] !== 'object' || T[N[i * nf + 1]] !== what || from[i] < 0) continue;
    const def = field(i, 'def'), id = def >= 0 ? field(def, 'id') : -1, way = []; for (let j = i, d = 0; j && d < 14; d++) { way.push(`${step(via[j])} of ${thing(from[j])}`); j = from[j]; }
    out.push(`${what} ${id >= 0 ? T[N[id * nf + 1]] : ''}\n    ${way.join('\n    ')}`);
  }
  return out;
}
