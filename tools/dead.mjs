#!/usr/bin/env node
// Finds code that sleeps behind a `//` comment on the same line ("x(); // a word about it this.go();"): it cost us the answer she gives with her head, for three days.
//   node tools/dead.mjs [file…]    the whole of src, or these files; exit 1 and the lines, if there are any (land.sh: the files you changed)
import fs from 'node:fs'; import path from 'node:path'; import { transformSync } from 'esbuild';
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.ts$/.test(e.name) ? [path.join(d, e.name)] : []));
const parses = (code) => { try { transformSync(`async function f(){${code}\n}`, { loader: 'ts', logLevel: 'silent' }); return true; } catch { return false; } };
/** Where the comment of a line begins: the first ` //` that stands outside of quotes. */
const start = (l) => { let q = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === "'" || c === '"' || c === '`') q = c; else if (c === '/' && l[i + 1] === '/' && (i === 0 || /\s/.test(l[i - 1]))) return i; } return -1; };
let bad = 0;
const some = process.argv.slice(2).filter((f) => f.endsWith('.ts'));
for (const f of process.argv.length > 2 ? some : files('src')) fs.readFileSync(f, 'utf8').split('\n').forEach((l, n) => {
  const at = start(l); if (at < 0 || !l.slice(0, at).trim() || !/[;}]\s*$/.test(l)) return; // a comment on a line of its own is an example or a note
  const t = l.slice(at + 2);
  for (const m of t.matchAll(/(?<=[\s:)])(?:void |await |if \(|for \(|const |let |return |this\.|\w+(?:[!?]?\.\w+)*[!?]?\.?\()/g)) if (parses(t.slice(m.index))) { bad++; console.log(`${f}:${n + 1}  sleeps behind a comment: ${t.slice(m.index, m.index + 160)}`); break; }
});
console.log(bad ? `${bad} lines: take the comment into /* */ or onto a line of its own` : 'no code sleeps behind a comment'); process.exit(bad ? 1 : 0);
