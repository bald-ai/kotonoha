#!/usr/bin/env node
// THE WORD IN THE HAND (src/game/obey.ts): every leaf she has, on a grid of points, on people and on the fox. Does anything break, is anything saved or solved, does the light come back?
//   node tools/sweep.mjs a1s4 a2s2          all places without a name
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
if (!process.env.KOTONOHA_DRY) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
const { player } = await import('./dry.mjs');
let bad = 0; const make = await player({}), places = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync(path.join(here, '../test/play')).filter((f) => /^a\d.*\.txt$/.test(f)).map((f) => f.slice(0, -4)), W = 1280, H = 720, P = [[0.5, 0.1], [0.2, 0.45], [0.75, 0.4], [0.5, 0.6], [0.3, 0.8], [0.8, 0.75]];
for (const id of places) {
  const b = await make(id, { fresh: true }); await b.step(4); await b.settle().catch(() => {});
  const s0 = await b.st(), folk = []; for (let k = 0; k < 4; k++) { const q = await b.call('person', ['', folk.map((x) => x.name)]); if (q) folk.push(q); } const bag = s0.game.bag, f0 = JSON.stringify(s0.flags), w0 = JSON.stringify(s0.words); let n = 0, hit = 0;
  for (const leaf of bag) { const [x, y] = P[n++ % P.length]; await b.drag(leaf, async () => ({ x: x * W, y: y * H })).then(() => { hit++; }, () => {}); await b.step(1.4); }
  await b.settle().catch(() => {}); const locks = (await b.st()).locked.join(); let said = 0; for (const who of folk) for (const leaf of bag.filter((_, k) => k % Math.ceil(bag.length / 10) === 0)) { const q = (await b.call('person', who.name)) ?? who; await b.drag(leaf, async () => q).then(() => { said++; }, () => {}); await b.step(1.8); }
  const fx = await b.st(), it = fx.items.find((i) => i.id === 'fox' && i.active); if (it) for (const leaf of ['山', '水', '紙', 'て', '火'].filter((l) => bag.includes(l))) { await b.drag(leaf, async () => ({ x: it.x, y: it.y })).catch(() => {}); await b.step(3); }
  await b.step(6); const s1 = await b.st(), f1 = Object.keys(s1.flags).filter((k) => !(k in s0.flags) || s0.flags[k] !== s1.flags[k]);
  console.log(id, `${bag.length} leaves, ${hit} said to things, ${said} to ${folk.map((x) => x.name).join(' ') || 'nobody'}; solved ${w0 === JSON.stringify(s1.words) ? 'nothing' : 'SOMETHING'}; new flags ${f1.filter((k) => !/^nud|^told|^n\./.test(k)).slice(0, 6).join(' ')}; hand ${s1.game.hand};${locks ? ` locked by ${locks} meanwhile;` : ''} ${b.problems().length} problems ${b.problems().slice(0, 4).join(' | ').slice(0, 500)}`); if (b.problems().length || w0 !== JSON.stringify(s1.words)) bad++; await b.close();
}
process.exit(bad ? 1 : 0);

