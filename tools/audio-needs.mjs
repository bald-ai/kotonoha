// Writes src/audio/needs.ts: which effects each place uses, from the logs of tools/audio-hear.mjs. The workshop makes one take of each while the place is
// being built; without that the first use of a rare sound comes too late (sfx() drops what is not ready within 0.2 s).
//   node tools/audio-hear.mjs --all && node tools/audio-needs.mjs [/tmp/hear]
import fs from 'node:fs';
import path from 'node:path';
import { load } from '../test/_load.mjs';
const dir = process.argv[2] ?? '/tmp/hear', CLIMB = (await load('src/game/climb.ts')).placesAll(), src = fs.readFileSync('src/audio/index.ts', 'utf8'), stock = new Set(/const STOCK = \[([^\]]*)\]/.exec(src)[1].match(/'[^']+'/g).map((x) => x.slice(1, -1)));
const MORE = { letter: 'knock ear foxstep snowfall breathe light', home: 'knock ear foxstep snowfall breathe light snuff roll', market: 'heart sniff crack drum knock', elders: 'cough creak chime', steles: 'rin pon snore bell fire wings snuff quack' }; // asked for by the builders: their play files do not come past it
const by = {}, kana = {}, flat = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)), add = (m, k) => { if (m && !stock.has(k) && k !== 'right' && k !== 'wrong') (by[m] ??= new Map()).set(k, (by[m].get(k) ?? 0) + 1); };
for (const p of CLIMB) {
  const f = path.join(dir, `${p.id}.log.json`); if (!fs.existsSync(f)) { console.log(`${p.id}: no log`); continue; } let music = p.music;
  for (const [, place, what, a, o] of JSON.parse(fs.readFileSync(f, 'utf8')).log) { if (place && place !== p.id) continue; if (what === 'scene' && a) music = a; if (what === 'beat' && a && [...a].length === 1) (kana[music] ??= new Set()).add(flat(a)); if (what === 'sfx') add(music, a === 'step' || a === 'land' ? `${a}:${o?.on ?? 'paper'}` : a === 'say' ? `say:${o?.who ?? 'stone'}` : a); }
}
for (const [m, l] of Object.entries(MORE)) for (const k of l.split(' ')) add(m, k);
// What the play file does not come past (a wrong answer, a thing nobody has to click) stays in the list as long as the code of the place still asks for it.
const was = await load('src/audio/needs.ts'), files = fs.readdirSync('src/scenes'), code = {}; for (const p of CLIMB) if (p.music) code[p.music] = (code[p.music] ?? '') + files.filter((f) => f.startsWith(p.id.slice(0, 4)) || f.startsWith(p.id)).map((f) => fs.readFileSync(path.join('src/scenes', f), 'utf8')).join('\n');
for (const [m, l] of Object.entries(was.NEEDS)) for (const k of l.split(' ')) { const [n, q] = k.split(':'); if (!by[m] || !code[m] || (code[m].includes(`'${n}'`) && (!q || code[m].includes(`'${q}'`) || n === 'say'))) add(m, k); }
for (const [m, l] of Object.entries(was.KANA)) for (const c of l) (kana[m] ??= new Set()).add(c);
const line = (m, l) => `  ${m}: '${[...l.keys()].join(' ')}',`;
fs.writeFileSync('src/audio/needs.ts', `/** Written by tools/audio-needs.mjs from play-throughs: the effects of each place, in the order in which she hears them, without the stock that is always there. */\nimport type { SceneMusic } from './names.ts';\n\nexport const NEEDS: Partial<Record<SceneMusic, string>> = {\n${Object.entries(by).map(([m, l]) => line(m, l)).join('\n')}\n};\n/** … and the signs of the kana whose note is heard there (audio.beat). */\nexport const KANA: Partial<Record<SceneMusic, string>> = {\n${Object.entries(kana).map(([m, l]) => `  ${m}: '${[...l].join('')}',`).join('\n')}\n};\n`);
console.log(Object.entries(by).map(([m, l]) => `${m} ${l.size}`).join(', '));
