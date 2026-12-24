/** Materials of a3c without a browser: node tools/glsl.mjs test/_a3c-mat.ts */
import { Mesh, Object3D } from 'three';
import { FlatCat, LostCat } from '../src/scenes/a3c.cat';
import { goodsMaterials, Goods } from '../src/scenes/a3c.shapes';
import { Umbrellas } from '../src/scenes/a3c.umbrellas';
import { Geo } from '../src/kit/geo';
import { SHELVED } from '../src/scenes/a3c.count';

const fake = (): never => {
  const own = <T>(x: T): T => x, prop = (g: Geo, o: { material?: unknown } = {}): Mesh => { (g as { bake?: () => unknown }).bake?.(); const m = new Mesh(); (m as { material: unknown }).material = o.material; return m; };
  const instances = (_g: Geo, l: readonly unknown[], o: { material?: unknown }): unknown => { const m = new Mesh() as unknown as Record<string, unknown>; m.material = o.material; m.instanceMatrix = { array: new Float32Array(l.length * 16), needsUpdate: false }; m.geometry = { setAttribute: () => 0 }; return m; };
  const ctx = { own, prop, instances, geo: (n: number) => new Geo(n), time: 0, root: new Object3D() } as never;
  return ctx;
};
/** For looking at the way of the flock without a picture: moonPath(i, t, out). */
export function umbrellas(): Umbrellas { return new Umbrellas(fake()); }
export function materials(): Record<string, unknown> {
  const ctx = fake(), cat = new LostCat(ctx, { word: 3 }), umb = new Umbrellas(ctx), goods = new Goods(ctx, SHELVED.map((s) => s.id), () => 3); void goodsMaterials; void FlatCat;
  return { cat: cat.body.mesh.material, catShadow: cat.body.shadow.material, extras: cat.extras.material, umb: umb.mesh.material, goods: goods.mesh.material };
}
