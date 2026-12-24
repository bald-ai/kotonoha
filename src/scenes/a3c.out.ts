/**
 * a3c: outside. A ledge in the snow behind Moon Station, a door in the rock with two fingers of air under it, a bench with a cat on it. Beside the door stand two
 * things that some clerk has counted properly: a doormat, 一枚, and an umbrella, 一本.
 */
import type { Mesh } from 'three';
import { PIGMENT as Q } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import type { Lights } from '../game/lamps';
import { circle, curve, Geo, mix, rng, type Brush, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { LG, OAK, OAK_D, OAK_L } from './a3c.hall';
import { C, P } from './a3c.plan';
import { MODELS } from './a3c.things';

const SNOW = '#f7f8f4', STONE = '#4b5064';
export interface Out { key: Mesh; mat: V3; umbrella: V3 }
export async function outside(ctx: SceneCtx, L: Lights): Promise<Out> {
  const g = ctx.geo(230), r = rng(9), w = C.out, wd = (color = OAK, line: Brush['line'] = 'normal'): Brush => ({ color, kind: 'wood', line, word: w }), [dx, , dz] = P.door, W = P.doorW, H = P.doorH, [wx, wy] = P.window;
  // the ledge: snow, trodden between the bench and the door
  g.terrain(26, 9.5, 40, 16, (x, z) => 0.05 * Math.sin(x * 1.3 + z) * Math.cos(z * 1.7) + 0.34 * Math.max(0, Math.abs(x) - 5.5) * 0.16 + (z < -1.2 ? 0.10 : 0) - 0.02, { color: SNOW, kind: 'snow', word: w, line: 'thin', skirt: -3 }).move(-36, 0, 1.6);
  // the rock, with a hole for the door and one for the window
  const face: V2[] = [[-49, -1], [-25, -1], [-25, 9.5], [-28, 8.6], [-30.5, 7.7], [-32.8, 6.5], [-34.9, 5.5], [-36.4, 4.2], [-38.0, 3.1], [-40.0, 2.2], [-42.4, 1.3], [-45, 0.9], [-49, 0.2]];
  const arch = (x: number, y0: number, hw: number, h: number, round: number): V2[] => { const o: V2[] = [[x - hw, y0], [x + hw, y0]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; o.push([x + Math.cos(a) * hw, y0 + h - round + Math.sin(a) * round]); } return o; };
  g.plate(face, 1.6, { color: STONE, kind: 'rock', word: w, line: 'bold', holes: [arch(dx, -0.02, W / 2 + 0.06, H + 0.14, 0.32), arch(wx, wy - 0.42, 0.52, 0.95, 0.2)] }).move(0, 0, dz - 0.75);
  for (const [x, y, s] of [[-41.8, 0.3, 1.1], [-27.6, 0.2, 0.9]] as const) g.ico(s, 2, { color: STONE, kind: 'rock', word: w, oneId: true } as Brush).noise(0.25, 1.1, s * 7).scale(1.1, 0.85, 0.8).move(x, y, dz + 0.2);
  // snow that lies on it
  g.tube(curve([[-49, 0.25, dz - 0.2], [-45, 0.95, dz - 0.2], [-42.4, 1.35, dz - 0.2], [-40, 2.25, dz - 0.2], [-38, 3.15, dz - 0.2], [-36.4, 4.25, dz - 0.2], [-34.9, 5.55, dz - 0.2], [-32.8, 6.55, dz - 0.2], [-30.5, 7.75, dz - 0.2], [-28, 8.65, dz - 0.2], [-25, 9.6, dz - 0.2]], 44), (t) => 0.34 + 0.10 * Math.sin(t * 23), { sides: 9, color: SNOW, kind: 'snow', word: w });
  await ctx.breathe();
  // door frame, step, a little roof, a board over the door with a sign that is a picture
  for (const s of [-1, 1]) g.box(0.16, H + 0.05, 0.3, { ...wd(OAK_D, 'bold'), bevel: 0.02 }).move(dx + s * (W / 2 + 0.08), 0, dz + 0.10); g.box(W + 0.5, 0.18, 0.34, { ...wd(OAK_D, 'bold'), bevel: 0.02 }).move(dx, H + 0.03, dz + 0.10);
  for (const s of [-1, 1]) g.box(1.55, 0.09, 1.1, wd(OAK_D)).rotZ(-s * 0.42).move(dx + s * 0.68, H + 0.95, dz + 0.55); g.sheet(16, 5, (u, v) => { const x = (u - 0.5) * 3.0; return [dx + x, H + 1.30 - Math.abs(x) * 0.42 + 0.16 * Math.sin(v * Math.PI) ** 0.6 * (1 - Math.abs(u - 0.5) * 0.4), dz + 1.18 - v * 1.25]; }, { color: SNOW, kind: 'snow', word: w });
  g.box(0.95, 0.80, 0.07, { color: '#2c2f35', word: w, bevel: 0.02, line: 'bold' }).move(dx, H + 0.22, dz + 0.42);
  // the window: a hook inside, and on the hook the key
  for (const s of [-1, 1]) g.box(0.09, 1.05, 0.2, wd(OAK_D)).move(wx + s * 0.5, wy - 0.48, dz + 0.02); for (const y of [wy - 0.52, wy + 0.5]) g.box(1.15, 0.10, 0.24, wd(OAK_D)).move(wx, y, dz + 0.02); g.box(0.035, 0.95, 0.05, wd(OAK_D, 'thin')).move(wx, wy - 0.44, dz + 0.02); g.box(1.05, 0.03, 0.05, wd(OAK_D, 'thin')).move(wx, wy + 0.08, dz + 0.02);
  g.box(1.6, 1.4, 0.04, { color: '#2b2433', word: w, line: 'thin' }).move(wx, wy - 0.65, dz - 1.25); g.box(2.0, 2.7, 0.04, { color: '#2b2433', word: w, line: 'thin' }).move(dx, -0.1, dz - 1.2);
  // the bench
  { const [x, , z] = P.bench, y = P.benchTop; for (const q of [-0.16, 0.06, 0.28]) g.box(1.95, 0.06, 0.2, { ...wd(mix(OAK, OAK_L, r()) as unknown as string), bevel: 0.012 }).move(x, y - 0.06, z + q - 0.05); for (const s of [-1, 1]) { g.box(0.10, y - 0.05, 0.5, wd(OAK_D)).move(x + s * 0.78, 0, z); g.box(0.09, 0.62, 0.06, wd(OAK_D)).rotX(-0.12).move(x + s * 0.78, y, z - 0.26); } for (const q of [0.2, 0.42]) g.box(1.95, 0.13, 0.04, { ...wd(OAK_L), bevel: 0.01 }).rotX(-0.12).move(x, y + q, z - 0.29 - q * 0.12); for (const s of [-0.72, 0.62]) g.sphere(0.24, { seg: 12, color: SNOW, kind: 'snow', word: w }).scale(1.1, 0.45, 0.7).move(x + s, y + 0.02, z - 0.02); }
  // what does not go through the door has to wait outside: a piano, and a wooden horse that looks at the moon. Both have been waiting for a while
  const waits = (id: 'piano' | 'horse', x: number, z: number, s: number, yaw: number, cap: V3, at: V3): void => { g.group(() => { MODELS[id](g); g.sphere(1, { seg: 12, color: SNOW, kind: 'snow', word: w, line: 'normal' }).scale(...cap).move(...at); }, { word: w, color: '#ffffff', kind: 'matte', line: 'normal' }).scale(s).rotY(yaw).move(x, -0.03, z); g.sphere(1, { seg: 14, color: SNOW, kind: 'snow', word: w, line: 'thin' }).scale(0.62 * s, 0.10, 0.34 * s).move(x, 0.02, z + 0.02); };
  waits('piano', -29.75, -1.0, 1.55, -0.10, [0.41, 0.085, 0.18], [0, 0.60, -0.05]); waits('horse', -38.95, -0.95, 1.35, Math.PI - 0.35, [0.15, 0.05, 0.13], [-0.05, 0.59, 0]);
  // the umbrella stand and its one umbrella; the doormat
  const [ux, , uz] = P.stand; g.lathe([[0, 0], [0.16, 0], [0.18, 0.03], [0.15, 0.10], [0.17, 0.5], [0.19, 0.52], [0.15, 0.52], [0.14, 0.1]], { sides: 14, color: '#7d8792', kind: 'metal', word: w }).move(ux, 0, uz); g.group(() => { g.lathe([[0.012, 0], [0.05, 0.06], [0.07, 0.35], [0.035, 0.66], [0.012, 0.70]], { sides: 8, color: Q.gentian, kind: 'cloth', flat: true }); g.rod([0, 0.68, 0], [0, 0.92, 0], 0.014, { color: OAK_L, sides: 6 }); g.tube(curve([[0, 0.90, 0], [0.01, 0.98, 0], [0.07, 1.0, 0], [0.085, 0.94, 0]], 8), 0.018, { color: OAK_L, sides: 6 }); }, { word: w }).rotZ(-0.13).move(ux - 0.02, 0.06, uz);
  g.box(1.2, 0.05, 0.62, { color: '#a4703f', kind: 'straw', word: w, bevel: 0.015 }).move(dx, 0.02, dz + 0.75); for (let i = 0; i < 9; i++) g.box(0.012, 0.03, 0.62, { color: '#6d4a2c', word: w, line: 'thin' }).move(dx - 0.52 + i * 0.13, 0.045, dz + 0.75);
  // the lamp on its post
  const [lx, , lz] = P.lampOut; g.cyl(0.07, 0.05, 2.5, { sides: 8, ...wd(OAK_D, 'bold') }).move(lx, 0, lz); g.beam([lx, 2.42, lz], [lx + 0.6, 2.62, lz], 0.06, 0.07, wd(OAK_D)); g.lathe([[0.13, 0], [0.15, 0.01], [0.05, 0.12], [0, 0.14]], { sides: 12, color: Q.pine, kind: 'metal', word: w }).move(lx + 0.56, 2.36, lz); L.mark(L.paper.lathe([[0, 0], [0.09, 0], [0.13, 0.12], [0.12, 0.27], [0.08, 0.32], [0, 0.32]], { sides: 14, color: '#ffc873', word: 63 }), LG.out).move(lx + 0.56, 2.05, lz); L.glow([lx + 0.56, 2.2, lz + 0.1], 3.4, '#ffb455', LG.out); L.glow([lx + 0.56, 2.2, lz + 0.1], 0.8, '#ffe3a8', LG.out);
  // footprints: somebody has gone round and round here for a long time. Icicles under the little roof
  for (let i = 0; i < 26; i++) { const t = i / 25, x = -42 + t * 8.6 + 0.12 * Math.sin(i * 1.9), z = 1.15 - 1.4 * t * t + (i % 2 ? 0.13 : -0.13); g.lathe([[0, 0.004], [0.085, 0.004], [0.10, 0.012]], { sides: 9, color: '#c3cce2', kind: 'matte', word: w, line: 'thin' }).scale(1.35, 1, 0.8).rotY(0.25 * t + (r() - 0.5) * 0.4).move(x, 0.045, z); }
  for (let i = 0; i < 13; i++) { const x = -1.36 + i * 0.227 + (r() - 0.5) * 0.08, l = 0.10 + 0.22 * r() * (i % 3 ? 0.6 : 1); g.cone(0.028, l, { sides: 5, color: '#dcebf2', kind: 'metal', word: w, line: 'thin' }).rotX(Math.PI).move(dx + x, H + 1.16 - Math.abs(x) * 0.42, dz + 1.12); }
  await ctx.breathe(); const t = new Nature(ctx, { season: 'winter', seed: 14, word: w }); for (const [x, z, h, s] of [[-44.2, -3.0, 5.2, 1], [-41.9, -2.3, 3.6, 2], [-46.6, -1.6, 6.6, 5], [-28.3, 0.5, 2.6, 3]] as const) t.fir([x, x < -40 ? 0.5 : -0.1, z], { h, seed: s, snow: 0.9 }); g.merge(t.g); ctx.add(g); t.ink.mesh(ctx); await ctx.breathe();
  const k = ctx.geo(231); k.paint({ color: Q.goldLeaf, kind: 'metal', word: 63, line: 'thin' }); k.tube(circle(0.075, 12).map(([x, y]) => [x, y, 0] as V3), 0.018, { closed: true, sides: 5 }); k.rod([0, -0.07, 0], [0, -0.34, 0], 0.017, { sides: 5 }); for (const y of [-0.24, -0.31]) k.box(0.075, 0.03, 0.02).move(0.045, y - 0.015, 0); k.rod([0, 0.16, 0], [0, 0.07, 0], 0.006, { sides: 4 }); const key = ctx.prop(k, { shadow: false }); key.position.set(wx - 0.24, wy + 0.10, dz - 0.30);
  return { key, mat: [dx, 0.07, dz + 0.75], umbrella: [ux, 0.9, uz] };
}
