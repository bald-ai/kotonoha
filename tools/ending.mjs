#!/usr/bin/env node
// Is the end really in this file? Makes her copy on the giver's page of a FINISHED file, exactly as he does, and lets the bot play that copy from a save to the last picture.
// (The first file of the whole game had passed every check, and the letter was not in it. docs/GATE-LOG.md, entry 8.)
//
//   node tools/ending.mjs file.html [--from a4s4|a4s3] [--out dir] [--name Kateřina --drink cocoa --note "…"]        exit code 1 when she does not arrive
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { args } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), file = path.resolve(o._[0]), from = String(o.from ?? 'a4s4'), out = path.resolve(String(o.out ?? file.replace(/\.html$/, '-ending'))), copy = path.join(out, 'Kotonoha.html');
const run = (tool, ...a) => spawnSync(process.execPath, [path.join(root, 'tools', tool), ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
fs.mkdirSync(out, { recursive: true });
const g = run('giftcheck.mjs', file, '--out', out, '--name', String(o.name ?? 'Kateřina'), '--from', String(o.by ?? 'Petr'), '--drink', String(o.drink ?? 'cocoa'), '--note', String(o.note ?? 'Milá Káťo, tuhle hru jsem ti nechal postavit z papíru, inkoustu a sněhu. Až ji dohraješ, je na stole horké kakao. Tvůj Petr'));
fs.writeFileSync(path.join(out, 'giftcheck.log'), g.stdout + g.stderr);
if (g.status || !fs.existsSync(copy)) { console.log(`FAIL  her copy could not be made: ${path.join(out, 'giftcheck.log')}`); process.exit(1); }
// her copy keeps its saves in a drawer of its own (src/core/store.ts)
const id = String(JSON.parse(/<script id="gift" type="application\/json">([\s\S]*?)<\/script>/.exec(fs.readFileSync(copy, 'utf8'))[1]).id).slice(0, 24);
const save = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(root, 'test/saves-whole', `${from}.json`), 'utf8'))).map(([k, v]) => [k.replace('kotonoha.save', `kotonoha.her.${id}`), v]));
fs.writeFileSync(path.join(out, 'save.json'), JSON.stringify(save));
const b = run('bot.mjs', '--all', '--file', copy, '--load', path.join(out, 'save.json'), '--places', from === 'a4s3' ? '2' : '1', '--shots', path.join(out, 'shots'), '--json', path.join(out, 'bot.json'));
fs.writeFileSync(path.join(out, 'bot.log'), b.stdout + b.stderr);
const last = fs.existsSync(path.join(out, 'shots')) ? fs.readdirSync(path.join(out, 'shots')).sort().at(-1) ?? '' : '', home = /home/.test(last);
console.log(!b.status && home ? `ok    her copy, from ${from} to the last picture (${last}); look at them: ${path.join(out, 'shots')}` : `FAIL  she does not arrive: exit ${b.status}, last picture ${last}, ${path.join(out, 'bot.log')}`);
process.exit(!b.status && home ? 0 : 1);
