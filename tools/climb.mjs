// The climb as the tools need it, read out of src/game/climb.ts without building anything.
//   road      what everybody walks: ['prologue', 'a1s1', …]
//   detours   the long ways round (docs/EXPANSION.md): [{ id, after }], those that have a scene file in this tree. climbTable(true): planned ones, too
//   with(ids) the road with these detours in their places
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), built = (id) => fs.existsSync(path.join(root, 'src/scenes', `${id}.ts`));
export function climbTable(all = false) {
  const t = fs.readFileSync(path.join(root, 'src/game/climb.ts'), 'utf8'), road = [...t.matchAll(/^\s*P\('(\w+)'/gm)].map((m) => m[1]);
  const detours = [...t.matchAll(/^\s*D\('(\w+)'.*'(\w+)'\),/gm)].map((m) => ({ id: m[1], after: m[2] })).filter((d) => all || built(d.id));
  return { road, detours, with: (ids) => road.flatMap((p) => [p, ...detours.filter((d) => d.after === p && ids.includes(d.id)).map((d) => d.id)]) };
}
/** For tests: `scenes:all` with an empty place (test/_detour-stub.ts) for every detour that nobody has built yet, or for all of them (all: the rules of the forks are
 *  tested with places that do nothing, however the real ones grow). scenes = allScenes(…) of build.mjs. */
export const withStubs = (scenes, all = false) => ({
  name: 'detour-stubs',
  setup(b) {
    let make; scenes.setup({ onResolve: (...a) => b.onResolve(...a), onLoad: (o, f) => { make = f; b.onLoad(o, async (a) => { const r = await f(a), ids = climbTable(true).detours.map((d) => d.id).filter((id) => all || !built(id)); return { ...r, contents: `import { stub } from '../../test/_detour-stub.ts';\n${r.contents.replace(/\];\s*$/, `].filter((d) => !${JSON.stringify(ids)}.includes(d.id)).concat([${ids.map((id) => `stub('${id}')`).join(',')}]);`)}` }; }); } }); void make;
  },
});
