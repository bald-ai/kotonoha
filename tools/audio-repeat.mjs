// How soon does the same music come again? Lets the conductor of every place work for twenty minutes (without listening) and writes down which section comes when.
//   nice -n 15 node tools/audio-repeat.mjs [--min 20] [--md] [--only market,pools]
import { args } from './chrome.mjs';
import { load } from '../test/_load.mjs';

const o = args(), min = Number(o.min ?? 20), sr = 4000, { THEMES } = await load('src/audio/themes/index.ts'), { Orchestra, Rack, BLOCK } = await load('src/audio/orchestra.ts'), rack = new Rack(sr);
/** place, music, what she has to have done, mood, words that are back (0 = the white world) */
const ROWS = [
  ['prologue', 'prologue', 'in colour', '', 7], ['I-1', 'trailhead', 'white', '', 0], ['I-1', 'trailhead', 'colour', '', 4], ['I-2', 'shrine', 'white', 'day', 0], ['I-2', 'shrine', 'sun', 'day', 4], ['I-2', 'shrine', 'moon', 'night', 4], ['I-2', 'shrine', 'both', 'both', 7],
  ['I-3', 'grove', 'white', '', 0], ['I-3', 'grove', 'colour', '', 4], ['I-4', 'terraces', 'white', '', 0], ['I-4', 'terraces', 'colour', '', 4], ['I-5', 'gate', 'white', '', 0], ['I-5', 'gate', 'colour', '', 4],
  ['II-1, II-F', 'ferry', 'white', '', 0], ['II-1, II-F', 'ferry', 'colour', '', 4], ['II-2', 'pools', 'white', '', 0], ['II-2', 'pools', 'colour', '', 4], ['II-3', 'theatre', 'white', '', 0], ['II-3', 'theatre', 'colour', '', 4], ['II-4', 'garden', 'white', '', 0], ['II-4', 'garden', 'colour', '', 4], ['II-F', 'finale', 'fireworks', 'loud', 7], ['II-F', 'finale', 'afterwards', 'quiet', 7],
  ['III-1', 'cablecar', 'white', '', 0], ['III-1', 'cablecar', 'colour', '', 4], ['III-2', 'shops', 'white', '', 0], ['III-2', 'shops', 'colour', '', 4], ['III-3', 'robot', 'after the heart', '', 4], ['III-4', 'market', 'white', '', 0], ['III-4', 'market', 'colour', '', 4],
  ['IV-1', 'seasons', 'white', '', 0], ['IV-1', 'seasons', 'one season', 'winter', 4], ['IV-1', 'seasons', 'all four', 'winter+spring+summer+autumn', 7], ['IV-2', 'steles', 'white', '', 0], ['IV-2', 'steles', 'colour', '', 4], ['IV-3', 'elders', 'three who do not listen', 'apart', 1], ['IV-3', 'elders', 'two who do', 'nearer', 4], ['IV-3', 'elders', 'all together', 'together', 7],
  ['II-D', 'bamboo', 'white', '', 0], ['II-D', 'bamboo', 'colour', '', 4], ['III-D', 'nighttrain', 'white', 'wait', 0], ['III-D', 'nighttrain', 'the station', 'wait', 5], ['III-D', 'nighttrain', 'the ride', 'ride', 7], ['III-C', 'lostfound', 'the waltz', 'waltz', 4], ['II-E', 'weather', 'the storm', 'storm', 4], ['II-E', 'weather', 'the sun', 'clear', 7], ['IV-D', 'teahouse', 'ます', 'now', 4],
  ['IV-4', 'letter', 'the letter theme', '', 7], ['IV-4', 'credits', 'credits', '', 7], ['IV-4', 'home', 'the quiet room', '', 7],
], out = [];
for (const [place, id, state, mood, layers] of ROWS) {
  if (o.only && !String(o.only).split(',').includes(id)) continue;
  const log = [], O = new Orchestra(THEMES[id], sr, rack, { seed: 11, layers, mood }), b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)); O.log = (t, n) => log.push([t, n]); // (the first section was named before anybody listened)
  for (let i = 0; i < min * 60 * sr; i += BLOCK) O.render(...b); const first = O.firstName ?? null; void first;
  const at = log.map(([t, n]) => ({ t, n: n.split('·')[0], look: n })); const near = (key) => { const last = new Map(), d = []; for (const x of at) { if (last.has(x[key])) d.push([x.t, x.t - last.get(x[key])]); last.set(x[key], x.t); } return d; };
  const tune = near('n'), same = near('look'), len = new Map(); at.forEach((x, i) => { if (at[i + 1]) len.set(x.n, at[i + 1].t - x.t); }); const all = [...len.values()].reduce((a, x) => a + x, 0);
  out.push([place, id, state, len.size, Math.round(all), tune.length ? Math.round(tune[0][1]) : '–', tune.length ? Math.round(Math.min(...tune.map((x) => x[1]))) : '–', tune.length ? Math.round(tune.reduce((a, x) => a + x[1], 0) / tune.length) : '–', same.length ? Math.round(same.reduce((a, x) => a + x[1], 0) / same.length) : '–']);
}
const head = ['place', 'music', 'state', 'different tunes', 'seconds of them', 'first time again after', 'soonest later', 'on average', 'in the same dress, on average'];
if (o.md) { console.log(`| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|`); for (const r of out) console.log(`| ${r.join(' | ')} |`); } else for (const r of [head, ...out]) console.log(r.map((x, i) => String(x).padEnd([12, 10, 24, 6, 6, 6, 6, 6, 6][i])).join(' '));
