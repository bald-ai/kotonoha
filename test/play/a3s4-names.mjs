// III-4 with HER name: which stalls there are, how many of them, and what stands on them depends on it (marketSet). The ordinary steps, with the boards of this
// name put in, from the spine and, with a save from the climb, as she really comes there: node test/play/a3s4-names.mjs [KANA …] [--save a3s4.json] [--reload]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { player } from '../../tools/dry.mjs';
import { errors, reload, Stuck } from '../../tools/player.mjs';
import { load } from '../_load.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), at = args.indexOf('--save'), save = at >= 0 ? args.splice(at, 2)[1] : null, again = args.includes('--reload'), names = args.filter((a) => !a.startsWith('--'));
if (!names.length) names.push('', 'アン', 'カテジナ', 'クヴィエトスラヴァ');
const L = await load('src/lang/index.ts'), { rng } = await load('src/kit/geo.ts'), mixed = await load('src/scenes/a3s4.mix.ts'), { P } = await load('src/scenes/a3s4.plan.ts'); let bad = 0;
for (const kana of names) {
  const name = L.envelope(kana, kana ? { override: kana } : {}).name, words = L.marketSet(name, 'spine').words.map((w) => w.kata), r = rng([...name].reduce((a, c) => a * 31 + (c.codePointAt(0) ?? 0), 7) | 0), order = words.map((_, i) => i), t0 = Date.now(), n = words.length;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } // as in a3s4.stalls.ts
  const make = await player({ address: `name=${encodeURIComponent(kana)}&kana=${encodeURIComponent(kana)}&from=Petr&hair=%23d2a75c&coat=%233f6f95` }), b = await make(save ? null : 'a3s4', { fresh: !save });
  if (save) await b.load(Object.entries(JSON.parse(fs.readFileSync(save, 'utf8')))); b.from = 'a3s4';
  const file = fs.readFileSync(path.join(root, 'test/play/a3s4.txt'), 'utf8').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean), one = file.findIndex((l) => /mix:|board:/.test(l)), end = file.indexOf('until stalls');
  const stalls = save ? mixed.steps(order.map((i, k) => [P.stalls[k][0], words[i]]).sort((a, c) => a[0] - c[0]).map((x) => x[1]), name).map((k) => `use mix:${k} &`) : order.flatMap((i, k) => [`use board:${words[i]} &`, `use stall:${k}`]); file.splice(one, end - one, ...stalls);
  let k = 0, line = ''; try { for (line of file) { await b.do(line); k++; if (errors(b).length) throw new Stuck(errors(b)[0]); if (again && !/&$|^(wait|expect|until|rub)/.test(line)) await reload(b); } console.log(`${name}: ${n} stalls, ${k} steps, ${Math.round((Date.now() - t0) / 1000)} s. OK`); } catch (e) { bad++; console.log(`${name}: STUCK at step ${k + 1} "${line}": ${String(e.message).slice(0, 400)}`); }
  await b.close();
}
process.exit(bad ? 1 : 0);
