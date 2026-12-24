// Bundles src/main.ts and everything it touches into ONE self-contained file: dist/index.html
//
//   node tools/build.mjs            production build, prints the size
//   node tools/build.mjs --dev      readable output with __DEV__ = true
//   node tools/build.mjs --quiet    only prints errors
//   node tools/build.mjs --out f    write somewhere else
//   node tools/build.mjs --why      what takes up the space
//   node tools/build.mjs --scenes prologue,a1s1     only these scenes are in the file. Releases for the user are made with tools/release.mjs
//
// * CSS: every file in src/ui/*.css is included automatically, in alphabetical order. Do not import CSS from TypeScript.
// * Scenes: every file in src/scenes with a default export is registered automatically (`scenes:all`). Nothing to edit when you add one.
// * import font from '../../assets/x.woff2'  -> Uint8Array   (use `new FontFace(name, font)`, never a data: URL)
// * import data from '../../assets/x.json'   -> object        (.bin -> Uint8Array; .glsl .txt .svg -> string)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { workerPlugin } from './worker-plugin.mjs';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = ['chrome109', 'firefox115', 'safari16.4', 'edge109'];
const loader = { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text', '.json': 'json' };
const HARD_CAP = 8 * 1024 * 1024, TARGET = 4 * 1024 * 1024;

/** Strips comments and indentation from template literals tagged with a glsl comment (but keeps the //#HOOK markers). Only runs in production builds. */
export const glslMin = {
  name: 'glsl-min',
  setup(b) {
    b.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, async (a) => {
      let s = await fs.promises.readFile(a.path, 'utf8');
      if (!s.includes('/* glsl */')) return null;
      s = s.replace(/\/\* glsl \*\/\s*`((?:\\[\s\S]|[^`\\])*)`/g, (m, body) => {
        const out = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/(?!#)[^\n]*/g, '$1').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n');
        return '`' + out + '`';
      });
      return { contents: s, loader: 'ts' };
    });
  },
};

/** `import scenes from 'scenes:all'`: every .ts file directly in src/scenes that has a default export (or only the ones in `only`). Files starting with _ come last. */
/** What scene file a detour has: src/scenes/<id>.ts. `stubs`: empty places for the detours that nobody has built yet (tests only, test/_detour-stub.ts). */
export const allScenes = (only, stubs = []) => ({
  name: 'all-scenes',
  setup(b) {
    b.onResolve({ filter: /^scenes:all$/ }, () => ({ path: 'all', namespace: 'scenes' }));
    b.onLoad({ filter: /.*/, namespace: 'scenes' }, () => {
      const dir = path.join(root, 'src/scenes'); only = only?.map((id) => (!fs.existsSync(path.join(dir, `${id}.ts`)) && fs.existsSync(path.join(dir, `_${id}.ts`)) ? `_${id}` : id)); // test scenes: systems = _systems.ts
      const every = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && /^export default/m.test(fs.readFileSync(path.join(dir, f), 'utf8')));
      // A place may go on in scenes of its own (a4s4-bend, a4s4-letter, a4s4-home belong to a4s4): they come along. Without this rule the letter was missing in the first file of the whole game.
      const files = every.filter((f) => !only || only.some((id) => f === `${id}.ts` || f.startsWith(`${id}-`)))
        .sort((a, c) => (a.startsWith('_') - c.startsWith('_')) || (a < c ? -1 : 1));
      for (const id of only ?? []) if (!files.includes(`${id}.ts`)) throw new Error(`there is no scene file src/scenes/${id}.ts`);
      return { contents: files.map((f, i) => `import s${i} from './${f}';`).join('\n') + (stubs.length ? `\nimport { stub } from '../../test/_detour-stub.ts';` : '') + `\nexport default [${[...files.map((_, i) => 's' + i), ...stubs.map((id) => `stub('${id}')`)].join(',')}];`, resolveDir: dir, loader: 'ts', watchDirs: [dir] };
    });
  },
});

/** The climb as the tools need it, read out of src/game/climb.ts without building anything. road: what everybody walks. detours: [{ id, after }] that have a scene file in this tree (all = true: planned ones, too). */
export function climbTable(all = false) {
  const t = fs.readFileSync(path.join(root, 'src/game/climb.ts'), 'utf8'), road = [...t.matchAll(/^\s*P\('(\w+)'/gm)].map((m) => m[1]);
  const detours = [...t.matchAll(/^\s*D\('(\w+)'.*'(\w+)'\),/gm)].map((m) => ({ id: m[1], after: m[2] })).filter((d) => all || fs.existsSync(path.join(root, 'src/scenes', `${d.id}.ts`)));
  return { road, detours, /** The road with these detours in their places. */ with: (ids) => road.flatMap((p) => [p, ...detours.filter((d) => d.after === p && ids.includes(d.id)).map((d) => d.id)]) };
}

export async function build({ dev = false, quiet = false, out = path.join(root, 'dist/index.html'), entry = path.join(root, 'src/main.ts'), why = false, scenes = null, release = null } = {}) {
  let hash = 'dev';
  try { hash = execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* not a checkout */ }
  // The game draws with src/core/lean.ts: only three's maths, containers and geometry are needed, not its renderer (160 KB of shader text).
  const alias = { three: path.join(root, 'node_modules/three/build/three.core.js') };
  const common = { bundle: true, write: false, minify: !dev, target, loader, alias, logLevel: 'warning', absWorkingDir: root, legalComments: 'none' };
  const js = await esbuild.build({
    ...common, entryPoints: [entry], format: 'iife', charset: 'utf8', metafile: why, plugins: [workerPlugin, allScenes(scenes), ...(dev ? [] : [glslMin])],
    define: { __DEV__: String(dev), __BUILD__: JSON.stringify(release ? `${release.name} ${hash}` : hash), __RELEASE__: JSON.stringify(release) },
  });
  const uiDir = path.join(root, 'src/ui');
  const sheets = fs.existsSync(uiDir) ? fs.readdirSync(uiDir).filter((f) => f.endsWith('.css')).sort() : [];
  let css = '';
  if (sheets.length) {
    const r = await esbuild.build({ ...common, stdin: { contents: sheets.map((f) => `@import "./${f}";`).join('\n'), resolveDir: uiDir, loader: 'css' }, charset: 'utf8' });
    css = r.outputFiles[0].text;
  }
  const code = js.outputFiles.find((f) => !f.path.endsWith('.css')).text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  const html = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8')
    .replace('<!--CSS-->', () => (css ? `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>` : ''))
    .replace('<!--JS-->', () => `<script>${code}</script>`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = `${out}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, html);
  fs.renameSync(tmp, out); // never leave a half-written page for another process to open
  const bytes = Buffer.byteLength(html);
  if (!quiet) {
    const kb = (n) => (n / 1024).toFixed(0) + ' KB';
    console.log(`${path.relative(process.cwd(), out)}  ${kb(bytes)}  (gzip ${kb(zlib.gzipSync(html).length)})  js ${kb(code.length)}  css ${kb(css.length)}  ${dev ? 'dev' : 'production'} ${hash}`);
  }
  if (why) {
    const o = Object.values(js.metafile.outputs)[0].inputs;
    for (const [f, i] of Object.entries(o).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 30)) console.log(String((i.bytesInOutput / 1024).toFixed(1)).padStart(9) + ' KB  ' + f);
  }
  if (dev) return { out, bytes }; // (readable names and comments: nobody gets this one)
  if (bytes > TARGET) console.warn(`WARNING: ${(bytes / 1048576).toFixed(2)} MB is over the 4 MB target`);
  if (bytes > HARD_CAP) throw new Error('over the 8 MB hard cap');
  return { out, bytes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const val = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  build({ dev: a.includes('--dev'), quiet: a.includes('--quiet'), why: a.includes('--why'), scenes: val('--scenes')?.split(',') ?? null, ...(val('--out') ? { out: path.resolve(val('--out')) } : {}) })
    .catch((e) => { if (!e.errors) console.error(e.message ?? e); process.exit(1); });
}
