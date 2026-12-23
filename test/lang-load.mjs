// Bundles src/lang for the tests. The bundle goes to the system's temp folder, not into the project.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

export const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = mkdtempSync(path.join(tmpdir(), 'kotonoha-lang-'));
const file = path.join(dir, 'lang.mjs');
await build({ entryPoints: [path.join(root, 'src/lang/index.ts')], bundle: true, format: 'esm', outfile: file, logLevel: 'silent', charset: 'utf8' });
export const L = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true, force: true });

/** From KanjiVG (CC BY-SA 3.0): stroke counts and the elements inside each character. */
export const KVG = JSON.parse(readFileSync(path.join(root, 'test/lang.kanjivg.json'), 'utf8'));

/** Source of every file in src/lang, for searches. */
export const SOURCES = Object.fromEntries(readdirSync(path.join(root, 'src/lang')).filter((f) => f.endsWith('.ts')).map((f) => [f, readFileSync(path.join(root, 'src/lang', f), 'utf8')]));
