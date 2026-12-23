// Collects every line of English the game shows from the documents into src/game/strings.data.ts.
//
//   node tools/strings.mjs           write the file
//   node tools/strings.mjs --check   only say whether it is up to date (exit code 1 when it is not)
//
// Reads ```strings blocks in docs/STORY.md, docs/UI.md (words of the interface) and docs/acts/*.md:   id | text   # note
// A note starts after at least two spaces and '#'. The same id may appear twice only with the same text.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'src/game/strings.data.ts');

export function collect() {
  const docs = [path.join(root, 'docs/STORY.md'), path.join(root, 'docs/UI.md'), path.join(root, 'docs/SYSTEMS.md')], acts = path.join(root, 'docs/acts');
  if (fs.existsSync(acts)) for (const f of fs.readdirSync(acts).sort()) if (f.endsWith('.md')) docs.push(path.join(acts, f));
  const out = new Map(), problems = [];
  for (const d of docs) {
    if (!fs.existsSync(d)) continue;
    let on = false, n = 0;
    for (const raw of fs.readFileSync(d, 'utf8').split('\n')) {
      n++;
      if (/^\s*```/.test(raw)) { on = !on && /^\s*```strings\b/.test(raw); continue; }
      if (!on || !raw.trim() || raw.trim().startsWith('#')) continue;
      const m = /^\s*([a-z0-9][\w.-]*)\s*\|\s?(.*)$/i.exec(raw), where = `${path.relative(root, d)}:${n}`;
      if (!m) { problems.push(`${where}: not "id | text": ${raw.trim()}`); continue; }
      const text = m[2].replace(/\s{2,}#.*$/, '').trim();
      if (!text) { problems.push(`${where}: "${m[1]}" is empty`); continue; }
      const had = out.get(m[1]);
      if (had !== undefined && had !== text) { problems.push(`${where}: "${m[1]}" already says something else: ${had}`); continue; }
      out.set(m[1], text);
    }
  }
  return { strings: out, problems };
}
export function render(strings) {
  return `// Made by tools/strings.mjs from docs/STORY.md and docs/acts/*.md. Don't edit: change the document, then run node tools/strings.mjs.
export const STRINGS = {
${[...strings].map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}
} as const;
`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { strings, problems } = collect(), text = render(strings), have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  for (const p of problems) console.error(p);
  if (process.argv.includes('--check')) { if (have !== text) { console.error('src/game/strings.data.ts is out of date: run node tools/strings.mjs'); process.exit(1); } } else if (have !== text) { fs.writeFileSync(OUT, text); console.log(`${strings.size} strings`); }
  if (problems.length) process.exit(1);
}
