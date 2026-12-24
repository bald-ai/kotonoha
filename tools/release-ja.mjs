#!/usr/bin/env node
// Every piece of Japanese that can appear on the screen in the places of a release: the list the goal keeper reads (docs/GATE.md A8).
//
//   node tools/release-ja.mjs partial-1            writes docs/releases/partial-1.japanese.md
//
// Three sources: src/lang (signs of these places, everything she can join from them, lines, title), the page of the letter when the prologue is in,
// and a search of the source of these places for Japanese that src/lang does not know.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), name = process.argv[2] ?? 'partial-1';
const def = JSON.parse(fs.readFileSync(path.join(root, 'tools/releases.json'), 'utf8'))[name], tmp = fs.mkdtempSync('/tmp/kotonoha-ja-');
await build({ stdin: { contents: "export * from './src/lang/index.ts'; export { placesAll } from './src/game/climb.ts';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', outfile: path.join(tmp, 'l.mjs'), logLevel: 'silent', charset: 'utf8' });
const L = await import(pathToFileURL(path.join(tmp, 'l.mjs')).href); fs.rmSync(tmp, { recursive: true, force: true });
const places = L.placesAll().filter((p) => def.scenes.includes(p.id)), ids = new Set(places.map((p) => p.place)), title = Object.fromEntries(places.map((p) => [p.place, p.id]));
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|'), rows = (head, list) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${list.map((r) => `| ${r.map(esc).join(' | ')} |`).join('\n')}\n`;

const signs = L.KANJI.filter((k) => ids.has(k.scene)), have = new Set(signs.map((k) => k.char)); let grew = true; const made = [];
while (grew) { grew = false; for (const f of L.FUSIONS) if (f.parts.every((p) => have.has(p)) && !have.has(f.result)) { have.add(f.result); made.push(f); grew = true; } }
const sets = L.WORDS.filter((w) => w.kanji && [...w.kanji].length > 1 && [...w.kanji].every((c) => have.has(c)) && !w.secret);
const lines = L.LINES.filter((l) => ids.has(l.scene)), echo = L.LETTER.filter((l) => l.echo && ids.has(l.echo.scene));
const story = (c) => { const k = L.kanji(c); const t = k?.story; return k ? `${typeof t === 'object' && t ? `${t.text ?? t.en ?? Object.values(t).find((x) => typeof x === 'string') ?? ''}${t.truth ? ` [${t.truth}]` : ''}` : t ?? ''}${k.note ? ` (${k.note})` : ''}` : ''; };
const read = (k) => k.readings.map((r) => r.kana + (r.tail ? `(${r.tail})` : '')).join(', ');

// Japanese in the source of these places that is not on record.
const files = fs.readdirSync(path.join(root, 'src/scenes')).filter((f) => def.scenes.some((s) => new RegExp(`^${s}([.-]|$)`).test(f))).map((f) => `src/scenes/${f}`);
let strange = ''; try { strange = execFileSync(process.execPath, ['tools/lang-list.mjs', '--check', ...files, 'src/ui', 'src/game'].filter((f) => !/^src\/(ui|game)$/.test(f)), { cwd: root, encoding: 'utf8' }).trim(); } catch (e) { strange = String(e.stdout ?? e.message); }
const here = [...new Set(files.flatMap((f) => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/['"`]([^'"`\n]*[\u3040-\u30ff\u3400-\u9fff][^'"`\n]*)['"`]/g)].map((m) => m[1]).filter((t) => t.length < 40 && [...t].every((c) => /[\u3000-\u30ff\u3400-\u9fff？！?!。、 ]/.test(c)))))].sort((a, b) => a.length - b.length);

const commit = execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const out = path.join(root, 'docs/releases', `${name}.japanese.md`); fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `# ${def.kind}: all Japanese that can appear on the screen

Made by \`node tools/release-ja.mjs ${name}\` at ${commit}. Places: ${places.map((p) => p.id).join(', ')}. In Act I pictures have no sound on the screen; the readings are here for the reviewer.
Reviewed by the Japanese editor, who wrote none of it: \`docs/REVIEW-JA.md\` (all strings of the game, stroke order, stories). **Contains the page of the letter.**

## Always there
${rows(['Japanese', 'Read', 'Means', 'Where'], [[L.TITLE.text, `${L.TITLE.kana} · ${L.TITLE.romaji}`, L.TITLE.meaning, 'cover'], ['ことのは', 'kotonoha', 'the same, on the red seal', 'cover'], ['休', '', 'rest', 'the rest button, once she knows the sign']])}
## Signs of these places
${rows(['Sign', 'Read', 'Means', 'New in', 'What the notebook tells'], signs.map((k) => [k.char, read(k), k.meanings.join('; '), `${title[k.scene]}${k.tier === 'extra' ? ', extra' : ''}`, story(k.char)]))}
## More she can make by joining them
${rows(['Made', 'From', 'Read', 'Means', 'What the notebook tells'], made.filter((f) => !signs.some((k) => k.char === f.result)).map((f) => { const k = L.kanji(f.result); return [f.result, f.parts.join(' + '), k ? read(k) : '', k ? k.meanings.join('; ') : '', story(f.result)]; }))}
## Words of two or three signs that can lie side by side
${rows(['Word', 'Read', 'Means'], sets.map((w) => [w.kanji, `${w.kana} · ${w.romaji}`, w.meaning]))}
## What somebody says
${rows(['Japanese', 'Read', 'Means', 'Who, where'], lines.map((l) => [l.text, l.romaji || '(no sound)', l.meaning, `${l.who}, ${title[l.scene]}`]))}
${def.scenes.includes('prologue') ? `## The page in the prologue (she cannot read it, that is the point)\n${rows(['Line', 'Read', 'Means'], L.LETTER.filter((l) => !l.fold).map((l) => [L.lineText(l), L.lineRomaji(l), l.english]))}\n` : ''}${echo.length ? `## A line of it in the world\n${rows(['Line', 'Read', 'Means', 'Where'], echo.map((l) => [L.lineText(l), L.lineRomaji(l), l.english, `${title[l.echo.scene]}, ${l.echo.where}`]))}\n` : ''}## Every Japanese string in the source of these places
${here.join(' · ')}

Search for strings that are not on record (\`tools/lang-list.mjs --check\`): ${strange}
`);
console.log(`${path.relative(root, out)}: ${signs.length} signs, ${made.length} joined, ${sets.length} words, ${lines.length} lines · ${strange}`);
