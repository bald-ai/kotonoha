// Bundles a TypeScript module on the fly so node tests can import it:
//   import { load } from './_load.mjs';
//   const { Geo } = await load('src/kit/geo.ts');
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { workerPlugin } from '../tools/worker-plugin.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-test-'));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
let n = 0;

export async function load(file) {
  const out = path.join(dir, `m${n++}.mjs`);
  await esbuild.build({
    entryPoints: [path.join(root, file)], outfile: out, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin],
    loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text' }, define: { __DEV__: 'true', __BUILD__: '"test"' },
  });
  return import(pathToFileURL(out).href);
}
