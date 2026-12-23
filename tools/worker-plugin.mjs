// esbuild plugin: `import code from './x.ts?worker'` gives the bundled source of x.ts as a string, to be started from a Blob URL.
import * as esbuild from 'esbuild';
import path from 'node:path';

export const workerPlugin = {
  name: 'inline-worker',
  setup(b) {
    b.onResolve({ filter: /\?worker$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?worker$/, '')), namespace: 'inline-worker' }));
    b.onLoad({ filter: /.*/, namespace: 'inline-worker' }, async (a) => {
      const { target, minify, define } = b.initialOptions;
      const r = await esbuild.build({ entryPoints: [a.path], bundle: true, write: false, format: 'iife', target, minify, define, legalComments: 'none', charset: 'utf8', metafile: true, logLevel: 'silent' });
      const cwd = process.cwd();
      return { contents: r.outputFiles[0].text, loader: 'text', watchFiles: Object.keys(r.metafile.inputs).map((f) => path.resolve(cwd, f)) };
    });
  },
};
