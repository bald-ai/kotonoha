/**
 * The Lantern Folk: people with a paper lantern for a head. One rig, one class, many looks (docs/STORY.md §2, docs/acts/act3.md §10).
 *
 *   const chika = ctx.actor(new LanternOne(LOOKS.chika), [2, 0, 1]);
 *   chika.flame = 1;                                   // 0 = out (grey paper), 1 = burning, 1.5 = flares up
 *   await chika.play('point');  chika.settle('sit');   // acts and poses like every Performer (src/chars)
 *   chika.shut = 1;                                    // eyes closed
 *
 * Also here: Taro, the tin dog (LOOKS.taro), and the snowman (LOOKS.snowman). They use the same rig, so every act works on them, too.
 */
import type { RawShaderMaterial } from 'three';
import { Vector3 } from 'three';
import { Rig } from '../core/puppet';
import { damp } from '../core/ease';
import { circle, CH_ALWAYS, curve, deg, Geo, lerp, type Col, type Part, type V2, type V3 } from '../kit/geo';
import { bump, dice, hold, Performer, ramp, TAU, wave, type Clips } from './perform';
import { perStage } from '../kit/shine';

const RIG = new Rig([
  ['hips', null, [0, 0.20, 0]], ['chest', 'hips', [0, 0.32, 0]], ['head', 'chest', [0, 0.50, 0]], ['hat', 'head', [0, 0.90, 0]], ['eyes', 'head', [0, 0.70, 0.2]], ['smile', 'head', [0, 0.63, 0.2]], ['oh', 'head', [0, 0.62, 0.2]],
  ['armL', 'chest', [0.105, 0.445, 0]], ['handL', 'armL', [0.165, 0.345, 0.01]], ['armR', 'chest', [-0.105, 0.445, 0]], ['handR', 'armR', [-0.165, 0.345, 0.01]],
  ['legL', 'hips', [0.058, 0.18, 0]], ['bootL', 'legL', [0.06, 0.07, 0]], ['legR', 'hips', [-0.058, 0.18, 0]], ['bootR', 'legR', [-0.06, 0.07, 0]],
  ['hem', 'hips', [0, 0.26, 0]], ['beard', 'head', [0, 0.56, 0.16]], ['held', 'handR', [-0.2, 0.26, 0.05]], ['tail', 'hips', [0, 0.26, -0.18]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id;
const INK = '#1d1a22', LACQUER = '#2b2430', BRASS = '#d59a44';

export type HeadShape = 'round' | 'barrel' | 'tall' | 'bell' | 'balloon' | 'box' | 'drop';
export interface LanternLook {
  shape: HeadShape;
  /** Scale of the whole person. */ size?: number;
  /** Width of the body, 1 = slim. */ fat?: number;
  coat: Col; trim: Col; paper: Col; boots?: Col; gloves?: Col;
  hat?: 'cap' | 'bobble' | 'night' | 'bow' | 'ears' | 'scroll' | 'none';
  hatColor?: Col;
  apron?: Col; beard?: boolean; scarf?: Col; tape?: boolean; bigBoots?: boolean; buttons?: boolean; cane?: boolean; spoon?: boolean; whistle?: boolean;
  /** Reveal channel. */ word?: number;
  body?: 'folk' | 'dog' | 'snow';
  /** Longer body and legs. */ long?: number;
}
const HEAD: Record<HeadShape, { p: V2[]; r: number; mid: number; h: number; sides: number }> = {
  round: { p: [[0.11, 0], [0.165, 0.035], [0.208, 0.11], [0.216, 0.2], [0.205, 0.29], [0.16, 0.365], [0.11, 0.4]], r: 0.216, mid: 0.2, h: 0.4, sides: 30 },
  barrel: { p: [[0.135, 0], [0.165, 0.03], [0.18, 0.11], [0.183, 0.21], [0.178, 0.31], [0.16, 0.39], [0.13, 0.42]], r: 0.183, mid: 0.21, h: 0.42, sides: 24 },
  tall: { p: [[0.115, 0], [0.142, 0.03], [0.15, 0.2], [0.152, 0.4], [0.148, 0.62], [0.136, 0.74], [0.11, 0.78]], r: 0.152, mid: 0.38, h: 0.78, sides: 22 },
  bell: { p: [[0.21, 0], [0.222, 0.05], [0.2, 0.14], [0.17, 0.25], [0.13, 0.34], [0.09, 0.38]], r: 0.2, mid: 0.17, h: 0.38, sides: 24 },
  balloon: { p: [[0.10, 0], [0.2, 0.04], [0.285, 0.15], [0.31, 0.28], [0.285, 0.41], [0.2, 0.52], [0.10, 0.56]], r: 0.31, mid: 0.28, h: 0.56, sides: 30 },
  box: { p: [[0.17, 0], [0.2, 0.03], [0.205, 0.19], [0.2, 0.35], [0.17, 0.38]], r: 0.16, mid: 0.19, h: 0.38, sides: 4 },
  drop: { p: [[0.10, 0], [0.18, 0.05], [0.205, 0.14], [0.18, 0.25], [0.12, 0.35], [0.06, 0.43]], r: 0.205, mid: 0.15, h: 0.43, sides: 24 },
};

export const LOOKS = {
  chika: { shape: 'round', size: 1.12, coat: '#27406e', trim: '#f0c35a', paper: '#ffd48a', gloves: '#ffffff', hat: 'cap', hatColor: '#1d2f55', buttons: true, boots: '#7a3b2c', whistle: true },
  noel: { shape: 'round', size: 0.56, coat: '#8b8f98', trim: '#d8d3c8', paper: '#ffcf86', hat: 'none', tape: true, bigBoots: true, boots: '#6d4a3a', gloves: '#c9c4ba' },
  moka: { shape: 'tall', size: 1.55, long: 1.25, coat: '#6b4a36', trim: '#d9b98a', paper: '#ffc98a', apron: '#f1e6cf', hat: 'none', gloves: '#e9d9bd', boots: '#3b2a22' },
  seller: { shape: 'barrel', size: 1.42, coat: '#5a3f78', trim: '#e3b653', paper: '#ffd9a0', beard: true, hat: 'scroll', hatColor: '#e9dcc0', gloves: '#e9d9bd', boots: '#3b2a22', fat: 1.15 },
  kidA: { shape: 'round', size: 0.84, coat: '#cf4c28', trim: '#f4e7cb', paper: '#ffd890', hat: 'bobble', hatColor: '#cf4c28' },
  kidB: { shape: 'box', size: 0.84, coat: '#2f7d68', trim: '#f4e7cb', paper: '#ffe0a6', hat: 'bow', hatColor: '#2f7d68' },
  kidC: { shape: 'drop', size: 0.78, coat: '#dba14a', trim: '#f4e7cb', paper: '#ffd08a', hat: 'ears', hatColor: '#dba14a' },
  she: { shape: 'bell', size: 1.26, coat: '#a8506f', trim: '#f4e7cb', paper: '#ffdcae', hat: 'none', scarf: '#4f9d9a', gloves: '#f4e7cb' },
  he: { shape: 'barrel', size: 1.32, coat: '#3d5c8a', trim: '#f4e7cb', paper: '#ffd59a', hat: 'none', scarf: '#4f9d9a', gloves: '#f4e7cb' },
  big: { shape: 'balloon', size: 1.95, fat: 1.9, coat: '#8c3b2a', trim: '#e3b653', paper: '#ffcf84', hat: 'none', spoon: true, gloves: '#e9d9bd', boots: '#3b2a22' },
  girl: { shape: 'round', size: 0.92, coat: '#d58a9c', trim: '#f4e7cb', paper: '#ffd6b0', hat: 'bow', hatColor: '#c0468a', boots: '#7a3b2c' },
  boy: { shape: 'round', size: 0.92, coat: '#5a86b8', trim: '#f4e7cb', paper: '#ffd9a0', hat: 'bobble', hatColor: '#33538a', boots: '#7a3b2c' },
  taro: { shape: 'box', size: 0.95, coat: '#aab6c2', trim: BRASS, paper: '#ffd890', body: 'dog' },
  snowman: { shape: 'round', size: 1.4, coat: '#fbfaf5', trim: '#e67c35', paper: '#fbfaf5', body: 'snow' },
} satisfies Record<string, LanternLook>;
export type FolkId = keyof typeof LOOKS;

function model(o: LanternLook): Geo {
  const g = new Geo(17), W = o.word ?? CH_ALWAYS, fat = o.fat ?? 1, long = o.long ?? 1;
  g.paint({ word: W });
  if (o.body === 'dog') return dog(g, W, o);
  if (o.body === 'snow') return snow(g, W);
  const H = HEAD[o.shape], y0 = 0.50, boots = o.boots ?? '#4a3a3a', bb = o.bigBoots ? 1.75 : 1;
  // coat: a small padded bell
  g.lathe([[0, 0.155], [0.165 * fat, 0.15], [0.19 * fat, 0.165], [0.185 * fat, 0.20], [0.16 * fat, 0.29], [0.135 * fat, 0.37], [0.10 * Math.min(fat, 1.4), 0.45], [0.075, 0.495], [0, 0.505]], { sides: 18, color: o.coat, kind: 'cloth', crease: 50 }).skin(j.hem, j.chest, 'y', 0.2, 0.7);
  g.lathe([[0.166 * fat, 0.146], [0.198 * fat, 0.156], [0.196 * fat, 0.182], [0.182 * fat, 0.19]], { sides: 18, color: o.trim, kind: 'cloth', joint: j.hem });
  g.tube([[0.004, 0.19, 0.187 * fat], [0.004, 0.30, 0.158 * fat], [0.004, 0.41, 0.118 * Math.min(fat, 1.5)]], 0.007, { sides: 4, color: o.trim, joint: j.chest, line: 'thin' });
  if (o.buttons) for (const y of [0.26, 0.33, 0.40]) for (const s of [-1, 1]) g.sphere(0.013, { seg: 6, color: o.trim, joint: j.chest, line: 'thin' }).move(s * 0.042, y, (0.205 - y * 0.2) * 0.98);
  if (o.apron) g.sheet(6, 4, (u, v) => { const a = (u - 0.5) * 1.7, y = lerp(0.17, 0.42, v), r = (0.198 - (y - 0.17) * 0.30) * fat; return [Math.sin(a) * r, y, Math.cos(a) * r + 0.004]; }, { color: o.apron, kind: 'cloth', joint: j.chest, double: true, line: 'normal' });
  // legs, boots
  for (const s of [1, -1]) { const L = s > 0 ? j.legL : j.legR, B = s > 0 ? j.bootL : j.bootR, x = s * 0.058 * Math.min(fat, 1.5);
    g.cyl(0.03, 0.036, 0.12, { sides: 7, color: LACQUER, joint: L }).move(x, 0.06, 0);
    g.group(() => { g.cyl(0.042, 0.046, 0.06, { sides: 9 }).move(0, 0.03, -0.004); g.sphere(0.042, { seg: 9 }).scale(1.05, 0.8, 1.6).warp((p) => { if (p[1] < -0.02) p[1] = -0.02; }).move(0, 0.021, 0.024); }, { color: boots, joint: B, oneId: true }).scale(bb).move(x, 0, 0); }
  // arms and gloves
  for (const s of [1, -1]) { const A = s > 0 ? j.armL : j.armR, Hh = s > 0 ? j.handL : j.handR, k = Math.min(fat, 1.6);
    const t = g.tube([[s * 0.07 * k, 0.455, 0], [s * 0.115 * k, 0.42, 0.002], [s * 0.15 * k, 0.365, 0.006], [s * 0.178 * k, 0.30, 0.012]], (u) => 0.036 + 0.010 * Math.sin(u * 2.6), { sides: 8, color: o.coat, kind: 'cloth' }); if (s > 0) t.skin(A, Hh, 'x', 0.42, 0.9); else t.skin(Hh, A, 'x', 0.1, 0.58);
    g.cyl(0.040, 0.042, 0.022, { sides: 8, color: o.trim, joint: Hh }).along([s * 0.172 * k, 0.312, 0.011], [s * 0.19 * k, 0.27, 0.015]);
    g.group(() => { g.sphere(0.037, { seg: 9 }).scale(0.9, 1.15, 1).move(s * 0.193 * k, 0.262, 0.017); g.sphere(0.016, { seg: 6 }).scale(0.9, 1.3, 1).move(s * 0.178 * k, 0.262, 0.05); }, { color: o.gloves ?? '#efe6d4', kind: 'cloth', joint: Hh, oneId: true, line: 'bold' });
  }
  if (o.scarf) { g.tube(circle(0.105, 12).map((p) => [p[0], 0.475 + p[1] * 0.06, p[1]] as V3), 0.034, { closed: true, sides: 7, color: o.scarf, kind: 'cloth', joint: j.chest }); g.box(0.06, 0.17, 0.02, { color: o.scarf, kind: 'cloth', bevel: 0.006, joint: j.chest }).move(0.06, 0.29, 0.13); }
  // head: ribs of bamboo under paper, lacquer rings, a wire handle
  const rot = H.sides === 4 ? Math.PI / 4 : 0;
  g.lathe((H.sides < 5 ? H.p : curve(H.p.map(([r, y]): V3 => [r, y, 0]), H.p.length * 2)).map((p) => [p[0], y0 + 0.03 + p[1]] as V2), { sides: H.sides, color: o.paper, kind: 'glass', crease: H.sides === 4 ? 20 : 80, joint: j.head, line: 'bold' }).rotY(rot);
  for (const [r, y, h] of [[H.p[0][0] + 0.012, 0, 0.034], [H.p[H.p.length - 1][0] + 0.012, H.h + 0.026, 0.034]] as const) g.cyl(r, r, h, { sides: H.sides === 4 ? 4 : 16, color: LACQUER, kind: 'wood', joint: j.head, bevel: 0.006 }).rotY(rot).move(0, y0 + y, 0);
  if (!o.hat || o.hat === 'none') g.tube(curve([[-0.06, 0, 0], [-0.045, 0.06, 0], [0.045, 0.06, 0], [0.06, 0, 0]], 8), 0.006, { sides: 4, color: LACQUER, joint: j.head, line: 'thin' }).move(0, y0 + H.h + 0.055, 0);
  // face: two ink drops, a small mouth
  const fy = y0 + 0.03 + H.mid, z = H.r * 0.985, ex = Math.min(0.075, H.r * 0.36), id = g.newId();
  const front = (x: number): number => (H.sides === 4 ? H.r * 0.93 : Math.sqrt(Math.max(0, z * z - x * x)));
  for (const s of [1, -1]) g.sphere(1, { seg: 9, color: INK, kind: 'ink', word: CH_ALWAYS, joint: j.eyes, id }).scale(0.0165, 0.029, 0.008).rotY(H.sides === 4 ? 0 : Math.asin((s * ex) / z)).move(s * ex, fy + 0.012, front(ex));
  g.tube(curve([[-0.022, 0, 0], [-0.01, -0.0085, 0.003], [0.01, -0.0085, 0.003], [0.022, 0, 0]], 6), 0.0045, { sides: 4, color: INK, kind: 'ink', word: CH_ALWAYS, joint: j.smile, id }).move(0, fy - 0.052, front(0) + 0.002);
  g.sphere(1, { seg: 9, color: INK, kind: 'ink', word: CH_ALWAYS, joint: j.oh, id }).scale(0.018, 0.024, 0.007).move(0, fy - 0.058, front(0) + 0.002);
  const top = y0 + H.h + 0.05, hc = o.hatColor ?? '#cf4c28', add = (fn: () => void): Part => g.group(fn, { joint: j.hat, color: hc, kind: 'cloth', line: 'normal' });
  if (o.hat === 'cap') { add(() => { g.lathe([[0.18, 0], [0.19, 0.03], [0.225, 0.075], [0.232, 0.10], [0.2, 0.13], [0, 0.145]], { sides: 20, crease: 50 }); g.lathe([[0.184, 0.004], [0.194, 0.04]], { sides: 20, color: '#c0468a' }); g.sheet(10, 2, (u, v) => { const a = (u - 0.5) * 2.0, r = 0.18 + v * 0.10; return [Math.sin(a) * r, 0.008 - v * 0.03 - Math.abs(u - 0.5) * 0.01, Math.cos(a) * r]; }, { color: '#15182a', kind: 'metal', double: true, line: 'bold' }); g.sphere(0.03, { seg: 8, color: BRASS, kind: 'metal' }).scale(1, 1, 0.4).move(0, 0.066, 0.216); }).rotZ(0.10).move(0.012, top - 0.075, 0.0); }
  if (o.hat === 'bobble') { add(() => { g.lathe([[0.165, 0], [0.18, 0.03], [0.17, 0.09], [0.12, 0.16], [0.03, 0.2], [0, 0.2]], { sides: 16, crease: 60 }); g.lathe([[0.168, -0.012], [0.188, 0.0], [0.186, 0.036], [0.17, 0.045]], { sides: 16, color: '#f4e7cb' }); g.ico(0.05, 1, { color: '#f4e7cb' }).noise(0.012, 18).move(0, 0.235, 0); }).move(0, top - 0.09, 0); }
  if (o.hat === 'bow') add(() => { for (const s of [-1, 1]) g.sphere(0.055, { seg: 9 }).scale(1.25, 0.85, 0.5).rotZ(s * 0.4).move(s * 0.062, 0.03, 0); g.sphere(0.024, { seg: 7 }).move(0, 0.028, 0.012); }).move(0.05, top - 0.01, 0.05);
  if (o.hat === 'ears') add(() => { for (const s of [-1, 1]) g.cone(0.05, 0.11, { sides: 7 }).rotZ(-s * 0.3).move(s * 0.075, -0.02, 0.02); }).move(0, top - 0.02, 0);
  if (o.hat === 'night') add(() => { g.tube(curve([[0, 0, 0], [0.02, 0.14, 0], [0.12, 0.2, 0], [0.2, 0.1, 0.02]], 8), (t) => 0.15 * (1 - t) + 0.012, { sides: 10 }); g.ico(0.035, 1, { color: '#f4e7cb' }).move(0.21, 0.08, 0.02); }).move(0, top - 0.06, 0);
  if (o.hat === 'scroll') add(() => { g.cyl(0.06, 0.06, 0.42, { sides: 12, kind: 'paper' }).rotZ(Math.PI / 2).move(0.21, 0.05, 0); for (const s of [-1, 1]) g.cyl(0.028, 0.028, 0.06, { sides: 8, color: LACQUER }).rotZ(Math.PI / 2).move(s * 0.25 + 0.03, 0.05, 0); }).move(0, top - 0.02, 0);
  if (o.beard) { const b = g.sheet(5, 12, (u, v) => { const x = (u - 0.5) * lerp(0.2, 0.15, v), y = fy - 0.075 - v * 0.40, zz = z + 0.012 + Math.sin(v * 2.2) * 0.05 * (v > 0.1 ? 1 : v * 10); return [x, y, zz]; }, { color: '#f6efdf', kind: 'paper', joint: j.beard, double: true, line: 'bold' }); void b; g.cyl(0.03, 0.03, 0.19, { sides: 9, color: '#efe3c8', kind: 'paper', joint: j.beard }).rotZ(Math.PI / 2).move(0.095, fy - 0.49, z + 0.075); }
  if (o.tape) { for (const [x, y, r] of [[0.10, 0.06, 0.6], [0.10, 0.06, -0.7], [-0.13, 0.11, 0.3]] as const) { const a = x / H.r; g.box(0.115, 0.03, 0.006, { color: '#e9dcc0', kind: 'paper', joint: j.head, line: 'thin' }).move(0, -0.015, 0).rotZ(r).rotY(a).move(Math.sin(a) * (H.r + 0.002), fy + y, Math.cos(a) * (H.r - 0.004)); } }
  if (o.spoon) g.group(() => { g.rod([-0.2 * 1.6, 0.26, 0.05], [-0.2 * 1.6, 0.66, 0.12], 0.012); g.sphere(0.06, { seg: 9 }).scale(0.85, 1.25, 0.35).move(-0.2 * 1.6, 0.73, 0.135); }, { color: '#c9d2da', kind: 'metal', joint: j.held, oneId: true });
  if (o.whistle) g.group(() => { g.cyl(0.013, 0.013, 0.05, { sides: 7 }).rotZ(Math.PI / 2).move(0.03, 0.405, 0.135); }, { color: BRASS, kind: 'metal', joint: j.chest });
  if (long !== 1) g.all().warp((p) => { if (p[1] > 0.15 && p[1] < 0.5) p[1] = 0.15 + (p[1] - 0.15) * 1; });
  return g;
}
/** ワン: tin, on wheels, one of them square. */
function dog(g: Geo, W: number, o: LanternLook): Geo {
  g.group(() => { g.box(0.24, 0.19, 0.4, { color: o.coat, kind: 'metal', bevel: 0.03, joint: j.chest }).move(0, 0.13, 0); for (const z of [-0.12, 0.12]) g.box(0.25, 0.025, 0.03, { color: '#7d8894', kind: 'metal', joint: j.chest }).move(0, 0.21, z); }, { word: W, line: 'bold' });
  g.cyl(0.045, 0.055, 0.12, { sides: 9, color: '#7d8894', kind: 'metal', joint: j.chest, word: W }).rotX(0.5).move(0, 0.27, 0.13);
  g.group(() => {
    g.box(0.25, 0.2, 0.22, { color: o.coat, kind: 'metal', bevel: 0.03, line: 'bold' }).move(0, 0.38, 0.2); g.box(0.13, 0.095, 0.13, { color: '#c4ced8', kind: 'metal', bevel: 0.025 }).move(0, 0.385, 0.36); g.sphere(0.024, { seg: 7, color: INK, word: CH_ALWAYS }).move(0, 0.468, 0.43);
    for (const s of [-1, 1]) { g.box(0.05, 0.13, 0.09, { color: '#7d8894', kind: 'metal', bevel: 0.015 }).rotZ(s * 0.35).move(s * 0.15, 0.45, 0.16); }
  }, { joint: j.head, word: W });
  g.group(() => { for (const s of [-1, 1]) g.cyl(0.024, 0.024, 0.012, { sides: 10, color: '#ffe6a8', kind: 'glass' }).rotX(Math.PI / 2).move(s * 0.062, 0.5, 0.312); }, { joint: j.head, word: W });
  g.group(() => { for (const s of [-1, 1]) g.sphere(0.012, { seg: 7, color: INK, kind: 'ink', word: CH_ALWAYS }).move(s * 0.062, 0.5, 0.326); }, { joint: j.eyes, oneId: true });
  // collar with the name plate; a spring for a tail; four wheels
  g.tube(circle(0.075, 12).map((p) => [p[0], 0.33 + p[1] * 0.3, 0.155 + p[1]] as V3), 0.013, { closed: true, sides: 5, color: '#cf4c28', joint: j.chest, word: W }); g.box(0.10, 0.13, 0.012, { color: BRASS, kind: 'metal', joint: j.chest, word: W, bevel: 0.004 }).rotX(-0.25).move(0, 0.17, 0.235);
  const sp: V3[] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * TAU * 4; sp.push([Math.cos(a) * 0.022, 0.26 + t * 0.17, -0.2 + Math.sin(a) * 0.022 - t * 0.05]); } g.tube(sp, 0.007, { sides: 4, color: BRASS, kind: 'metal', joint: j.tail, word: W }); g.sphere(0.022, { seg: 7, color: '#cf4c28', joint: j.tail, word: W }).move(0, 0.45, -0.25);
  for (const [x, z, joint, sq] of [[0.14, 0.13, j.legL, 0], [-0.14, 0.13, j.legR, 0], [0.14, -0.13, j.bootL, 0], [-0.14, -0.13, j.bootR, 1]] as const) g.cyl(0.066, 0.066, 0.035, { sides: sq ? 4 : 14, color: '#8a5c3c', kind: 'wood', joint, word: W, bevel: 0.008 }).rotZ(Math.PI / 2).move(x + 0.0175, 0.068, z);
  return g;
}
function snow(g: Geo, W: number): Geo {
  g.group(() => { g.ico(0.26, 3).noise(0.02, 5).scale(1.08, 0.9, 1).move(0, 0.22, 0).paint({ joint: j.hips }); g.ico(0.19, 3).noise(0.015, 6).scale(1, 0.92, 1).move(0, 0.53, 0).paint({ joint: j.chest }); }, { color: '#fbfaf5', kind: 'snow', word: W, line: 'bold', joint: j.hips });
  g.ico(0.145, 3, { color: '#fbfaf5', kind: 'snow', word: W, joint: j.head, line: 'bold' }).move(0, 0.79, 0);
  g.group(() => { for (const s of [-1, 1]) g.sphere(0.017, { seg: 7 }).move(s * 0.055, 0.82, 0.135); }, { color: INK, word: CH_ALWAYS, joint: j.eyes, oneId: true });
  g.cone(0.026, 0.17, { sides: 8, color: '#e67c35', word: W, joint: j.beard }).rotX(Math.PI / 2).move(0, 0.785, 0.135);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.22; g.sphere(0.011, { seg: 5, color: INK, word: CH_ALWAYS, joint: j.smile }).move(Math.sin(a) * 0.075, 0.735 + Math.cos(a) * -0.018 + 0.018, 0.142 - Math.abs(a) * 0.02); }
  for (const y of [0.5, 0.6]) g.sphere(0.017, { seg: 6, color: INK, word: CH_ALWAYS, joint: j.chest }).move(0, y, 0.185);
  for (const s of [1, -1]) { g.rod([s * 0.16, 0.57, 0], [s * 0.4, 0.66, 0.03], 0.012, { color: '#5a3a2c', kind: 'wood', word: W, joint: s > 0 ? j.armL : j.armR }); g.rod([s * 0.33, 0.632, 0.022], [s * 0.40, 0.59, 0.05], 0.008, { color: '#5a3a2c', word: W, joint: s > 0 ? j.armL : j.armR }); }
  g.group(() => { g.cyl(0.17, 0.17, 0.022, { sides: 16 }).move(0, 0.905, 0); g.cyl(0.11, 0.10, 0.17, { sides: 16 }).move(0, 0.92, 0); g.cyl(0.113, 0.111, 0.04, { sides: 16, color: '#cf4c28' }).move(0, 0.93, 0); }, { color: '#2b2f3f', kind: 'cloth', word: W, joint: j.hat });
  return g;
}

const FRAG = /* glsl */ `
if (kind == 13) { lum = 0.; float a = uFlame.x, V = abs(dot(N, normalize(uEye - W))), ribs = smoothstep(.0, .16, abs(fract(uv.y * 9.) - .5)), mid = smoothstep(1.05, .1, abs(uv.y - .44) * 1.7);
  float fl = .95 + .05 * sin(uTime * 8. + uFlame.y) * sin(uTime * 3.7 + uFlame.y * 2.);
  vec3 dark = mix(vec3(.46, .50, .58), C * .62, .35) * (.80 + .20 * ribs), hot = mix(C * vec3(1., .82, .62), vec3(1., .955, .83), mid * (.35 + .65 * V)) * (.74 + .34 * V) * (.90 + .10 * ribs) * fl * (.80 + .28 * a);
  C = uNight.x < .02 ? mix(vec3(.96, .94, .90), C, .30 + .45 * min(a, 1.)) : mix(shine(dark * .72, N, W), shine(hot, N, W), min(a, 1.)); tone *= 1. - .85 * min(a, 1.); if (a < .5) tone += (1. - ribs) * .10; }`;

export type LanternAct = 'stand' | 'sit' | 'sleep' | 'lean' | 'hold' | 'offer' | 'droop' | 'shy' | 'point' | 'aim' | 'yoshi' | 'salute' | 'nod' | 'shake' | 'huh' | 'surprise' | 'jump' | 'cheer' | 'laugh' | 'bow' | 'wave' | 'puff' | 'shiver' | 'yawn' | 'eat' | 'drink' | 'sigh' | 'fall' | 'lie' | 'fingers' | 'dizzy' | 'look' | 'clap' | 'panic' | 'talk' | 'write' | 'whistle' | 'fan' | 'reach' | 'peer' | 'run' | 'hide' | 'hikari' | 'hatoff';

export class LanternOne extends Performer<J, LanternAct> {
  /** How brightly the head burns: 0 = out. */
  flame = 0.5;
  /** Eyes: 0 open .. 1 closed. */
  shut = -0;
  /** 0 = smile .. 1 = round open mouth. */
  gape = -0;
  /** The face makes room for a written word. */
  blank = -0;
  /** The fingers it holds up (the act 'fingers'). */
  digits = 1;
  private readonly fl: Float32Array;
  private lit = 0.5; private blinkAt = 2.0000000000000004; private bk = -0;
  readonly top: number;
  constructor(readonly look: LanternLook, name = 'lantern') {
    super(name, RIG, model(look).bake(), 'stand', { head: '//FOLK', frag: FRAG } as { head: string }); this.flame = this.lit = 1; // (born as fractions: see Motion in core/actor.ts)
    const m = this.body.mesh.material as RawShaderMaterial, H = HEAD[look.shape];
    this.fl = new Float32Array([1, (name.length * 7.3 + name.charCodeAt(0)) % 9, 0, 0]);
    perStage(m, '//FOLK', '', 'uniform vec4 uFlame;');
    m.uniforms.uFlame = { value: this.fl };
    this.scale = look.size ?? 1; this.speed = 1.5 + 0.7 * this.scale; this.stride = 0.34 * this.scale; this.surface = 'snow';
    this.top = (0.55 + H.h) * this.scale;
    this.spring(12, 0.55, 'hat', 'hem', 'beard', 'tail'); this.spring(24, 1, 'eyes', 'smile', 'oh'); this.spring(20, 0.8, 'handL', 'handR', 'bootL', 'bootR');
  }
  /** Middle of the face in the world. */
  face3(out: Vector3, forward = 0.02): Vector3 { const H = HEAD[this.look.shape]; return this.body.point('head', [0, 0.53 + H.mid, H.r + forward], out); }
  get faceW(): number { return HEAD[this.look.shape].r * 1.7 * this.scale; }
  hand(side: 1 | -1, out: Vector3): Vector3 { return this.body.point(side > 0 ? 'handL' : 'handR', [side * 0.195 * Math.min(this.look.fat ?? 1, 1.6), 0.25, 0.03], out); }

  private arm(side: 1 | -1, fwd: number, out: number, elbow: number, turn = 0): void { const a = side > 0 ? this.g.armL : this.g.armR, h = side > 0 ? this.g.handL : this.g.handR; a.rx = -fwd; a.rz = side * out; a.ry = -side * turn; h.rx = -elbow; }
  private both(fwd: number, out: number, elbow: number, turn = 0): void { this.arm(1, fwd, out, elbow, turn); this.arm(-1, fwd, out, elbow, turn); }

  protected readonly clips: Clips<LanternOne, LanternAct> = {
    stand: { d: 0, f: (p, t) => { const b = wave(t, 0.33, p.fl[1]); p.g.chest.y = b * 0.004; p.both(0.05, 0.05 + b * 0.02, 0.12); p.g.head.rz = wave(t, 0.11, p.fl[1]) * 0.035; p.g.head.y = b * 0.004; p.g.hips.rz = wave(t, 0.07, p.fl[1]) * 0.012; } },
    sit: { d: 0, f: (p, t) => { const b = wave(t, 0.29, p.fl[1]); p.g.hips.y = -0.115; p.g.legL.rx = p.g.legR.rx = -1.3; p.g.bootL.rx = 0.1 + wave(t, 0.5, p.fl[1]) * 0.12; p.g.bootR.rx = 0.1 + wave(t, 0.5, p.fl[1] + 0.4) * 0.12; p.g.hem.rx = -0.12; p.g.chest.y = b * 0.004; p.both(0.55, 0.05, 0.5, 0.25); p.g.head.rz = wave(t, 0.1, p.fl[1]) * 0.05; } },
    sleep: { d: 0, f: (p, t) => { const b = wave(t, 0.16); p.g.head.rx = 0.34 + b * 0.05; p.g.head.rz = 0.16; p.g.chest.rx = 0.10 + b * 0.02; p.both(0.1, 0.02, 0.2); p.shutNow = 1; }, eyes: false },
    // Moka: the sleepier, the more he leans
    lean: { d: 0, f: (p, t) => { const s = 0.5 + 0.5 * Math.sin(t * 0.55), q = s * s; p.g.hips.rz = 0.05 + 0.13 * q; p.g.chest.rz = 0.08 * q; p.g.head.rz = 0.10 * q + wave(t, 0.2) * 0.02; p.g.head.rx = 0.12 * q; p.both(0.25, 0.05, 0.5, 0.2); p.shutNow = 0.35 + 0.6 * q; }, eyes: false },
    hold: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.both(1.12 + b * 0.02, -0.10, 0.62, 0.42); p.g.head.rx = 0.16; } },
    offer: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.both(1.42 + b * 0.02, -0.14, 0.28, 0.40); p.g.chest.rx = 0.08; p.g.head.rx = 0.05; } },
    droop: { d: 0, f: (p, t) => { const b = wave(t, 0.2); p.g.head.rx = 0.38 + b * 0.02; p.g.chest.rx = 0.14; p.both(0.02, 0.0, 0.05); p.g.head.y = -0.01; p.shutNow = 0.45; } },
    shy: { d: 0, f: (p, t) => { const k = 1 + wave(t, 0.8) * 0.02; p.both(1.45 * k, -0.2, 1.35, 0.8); p.g.head.rx = 0.24; p.g.head.rz = 0.12 + wave(t, 0.35) * 0.05; p.g.hips.rz = wave(t, 0.35) * 0.06; p.g.bootL.rx = 0.3 * Math.max(0, wave(t, 0.35)); } },
    hide: { d: 0, f: (p, t) => { p.both(1.75, -0.18, 1.55, 0.75); p.g.head.rx = 0.34; p.g.head.rz = wave(t, 0.4) * 0.06; p.shutNow = 1; }, eyes: false },
    // 指差喚呼: straight, at the thing, a small jab; then the hand comes back to the ear for "yoshi"
    point: { d: 1.5, k: 1.7, f: (p, t) => { const k = hold(t, 0.05, 0.22, 1.15, 1.45), jab = bump(t, 0.26, 0.46); p.arm(-1, (1.5 + 0.12 * jab) * k, 0.02, 0.05 * k, 0.05 * k); p.arm(1, -0.12 * k, 0.12 * k, 0.1); p.g.chest.rx = 0.07 * k + 0.05 * jab; p.g.chest.ry = 0.22 * k; p.g.head.ry = -0.20 * k; p.g.head.rx = -0.06 * k; p.g.hips.y = 0.012 * jab; } },
    aim: { d: 0, k: 1.5, f: (p, t) => { const b = wave(t, 0.5) * 0.015; p.arm(-1, 1.52 + b, 0.02, 0.04, 0.05); p.arm(1, -0.12, 0.12, 0.1); p.g.chest.rx = 0.07; p.g.chest.ry = 0.22; p.g.head.ry = -0.20; } },
    yoshi: { d: 1.15, k: 2, begin: (p) => { p.ctxHop = 1; }, f: (p, t) => { const up = hold(t, 0, 0.16, 0.30, 0.42), dn = hold(t, 0.34, 0.44, 0.85, 1.1); p.arm(-1, 2.5 * up + 1.5 * dn, 0.10 * up, 0.55 * up + 0.05 * dn, 0.1); p.arm(1, -0.12, 0.12, 0.1); p.g.chest.rx = -0.06 * up + 0.10 * dn; p.g.head.rx = -0.10 * up + 0.08 * dn; p.g.hips.y = 0.05 * bump(t, 0.12, 0.46); p.gapeNow = dn; } },
    salute: { d: 0, k: 1.4, f: (p, t) => { p.arm(-1, 2.25, 0.62, 1.75, 0.55); p.arm(1, -0.05, 0.02, 0.05); p.g.head.rx = -0.05; p.g.chest.rx = -0.04; p.g.head.y = 0.006; p.g.chest.y = wave(t, 0.3) * 0.003; } },
    nod: { d: 0.9, f: (p, t) => { p.g.head.rx = 0.30 * bump(t, 0.05, 0.4) + 0.24 * bump(t, 0.42, 0.75); } },
    shake: { d: 1.2, f: (p, t) => { p.g.head.ry = Math.sin(t * 10) * 0.42 * hold(t, 0, 0.15, 0.85, 1.15); p.g.head.rx = 0.06; }, eyes: false },
    huh: { d: 1.5, f: (p, t) => { const k = hold(t, 0.12, 0.3, 1.15, 1.45); p.g.head.rz = 0.36 * k; p.g.head.rx = -0.05 * k; p.arm(1, 1.6 * k, 0.15 * k, 1.9 * k, 0.5 * k); p.gapeNow = 0.4 * k; } },
    surprise: { d: 1.5, k: 2, f: (p, t) => { const k = hold(t, 0.22, 0.30, 1.0, 1.4); p.both(0.45 * k, 1.05 * k, 0.3 * k); p.g.head.rx = -0.18 * k; p.g.head.y = 0.03 * k; p.g.hat.y = 0.07 * k; p.g.eyes.sx = p.g.eyes.sy = 1 + 0.45 * k; p.gapeNow = k; p.flare = 0.35 * k; } },
    jump: { d: 0.95, k: 1.6, f: (p, t) => { const a = bump(t, 0.12, 0.62); p.g.hips.y = 0.20 * a - 0.03 * bump(t, 0, 0.14); p.both(0.4 * a, 1.5 * a, 0.2); p.g.legL.rx = -0.4 * a; p.g.legR.rx = 0.3 * a; p.g.hat.y = 0.05 * bump(t, 0.3, 0.8); p.gapeNow = a; p.flare = 0.3 * a; } },
    cheer: { d: 0, k: 1.5, f: (p, t) => { const b = Math.abs(wave(t, 1.25, p.fl[1])); p.g.hips.y = 0.09 * b; p.both(0.3, 1.9 + wave(t, 2.5, p.fl[1]) * 0.25, 0.15); p.g.head.rx = -0.16; p.g.head.rz = wave(t, 1.25, p.fl[1]) * 0.09; p.g.legL.rx = wave(t, 1.25) * 0.35; p.g.legR.rx = -wave(t, 1.25) * 0.35; p.gapeNow = 0.8; p.flare = 0.25; } },
    laugh: { d: 1.8, f: (p, t) => { const k = hold(t, 0.05, 0.25, 1.4, 1.75); p.g.head.rx = -0.16 * k + 0.07 * wave(t, 5) * k; p.g.chest.y = 0.012 * Math.abs(wave(t, 5)) * k; p.both(0.8 * k, 0.0, 1.3 * k, 0.8 * k); p.shutNow = k; p.gapeNow = 0.7 * k; } },
    bow: { d: 1.7, f: (p, t) => { const k = hold(t, 0.05, 0.45, 1.0, 1.5); p.g.hips.rx = 0.25 * k; p.g.chest.rx = 0.55 * k; p.g.head.rx = 0.18 * k; p.g.hips.z = -0.03 * k; p.both(-0.35 * k, 0, 0.05); p.shutNow = k; }, eyes: false },
    wave: { d: 1.9, f: (p, t) => { const k = hold(t, 0.05, 0.3, 1.5, 1.85); p.arm(-1, 2.5 * k, 0.55 * k + wave(t, 2.4) * 0.28 * k, 0.3 * k, 0.1); p.g.head.rz = -0.08 * k; } },
    // the smallest lamp tries: takes a breath, strains, fff, nothing
    puff: { d: 2.6, f: (p, t) => { const a = ramp(t, 0.1, 0.9) * (1 - ramp(t, 1.0, 1.1)), b = hold(t, 1.0, 1.12, 1.5, 1.7), s = ramp(t, 1.7, 2.2); p.g.head.sx = p.g.head.sz = 1 + 0.10 * a; p.g.head.y = 0.03 * a - 0.02 * s; p.both(0.3 * a, 0.35 * a + 0.1 * b, 0.4 * a); p.g.head.rx = -0.12 * a + 0.16 * b + 0.26 * s; p.g.head.rz = wave(t, 11) * 0.03 * b; p.shutNow = Math.max(b, 0.5 * s); p.gapeNow = b; p.flare = -1 + 0.42 * bump(t, 1.0, 1.35) * (0.6 + 0.4 * wave(t, 13)); } },
    shiver: { d: 1.8, k: 1.6, f: (p, t) => { const k = hold(t, 0.05, 0.3, 1.3, 1.7), s = wave(t, 11); p.both(0.9 * k, -0.14 * k, 1.3 * k, 0.75 * k); p.g.chest.rz = s * 0.022 * k; p.g.head.rz = -s * 0.04 * k; p.g.head.y = -0.02 * k; } },
    yawn: { d: 2.4, f: (p, t) => { const k = hold(t, 0.3, 0.9, 1.5, 2.1); p.g.head.rx = -0.30 * k; p.gapeNow = k * 1.3; p.shutNow = k; p.arm(-1, 1.9 * k, 0.1 * k, 1.7 * k, 0.6 * k); p.flare = -0.25 * k; } },
    eat: { d: 2.4, f: (p, t) => { const k = hold(t, 0.05, 0.3, 2.0, 2.35), m = Math.abs(wave(t, 2.6)) * hold(t, 0.35, 0.45, 1.9, 2.1); p.arm(-1, (1.3 + 0.5 * m) * k, 0, 1.2 * k + 0.4 * m, 0.6 * k); p.arm(1, 1.0 * k, 0, 1.0 * k, 0.5 * k); p.g.head.rx = 0.14 * k - 0.10 * m; p.gapeNow = m; p.shutNow = 0.8 * k; p.flare = 0.5 * ramp(t, 0.6, 2.0) * k; } },
    drink: { d: 2.3, f: (p, t) => { const k = hold(t, 0.05, 0.4, 1.7, 2.2), u = hold(t, 0.5, 0.9, 1.5, 1.8); p.both((1.35 + 0.35 * u) * k, -0.12 * k, (1.1 + 0.4 * u) * k, 0.6 * k); p.g.head.rx = -0.26 * u; p.shutNow = u; p.flare = 0.55 * ramp(t, 0.8, 1.9) * k; } },
    sigh: { d: 1.9, f: (p, t) => { const a = bump(t, 0.05, 0.8), b = hold(t, 0.7, 1.1, 1.5, 1.9); p.g.head.y = 0.02 * a - 0.03 * b; p.g.head.rx = -0.12 * a + 0.30 * b; p.g.chest.rx = 0.12 * b; p.shutNow = b; p.flare = -0.35 * b; } },
    // over backwards into the snow, stiff as a board
    fall: { d: 1.5, k: 2, f: (p, t) => { const k = ramp(t, 0.35, 0.85), w = hold(t, 0.0, 0.1, 0.3, 0.4); p.g.hips.rx = -1.45 * k * k - 0.06 * w; p.g.hips.y = -0.10 * k; p.g.hips.z = -0.10 * k; p.both(0.3 * k + 0.3 * w, 1.3 * k + 0.3 * w, 0.1); p.g.legL.rx = p.g.legR.rx = -0.5 * bump(t, 0.75, 1.2); p.gapeNow = 1; p.g.eyes.sx = p.g.eyes.sy = 1.4; }, eyes: false },
    lie: { d: 0, f: (p, t) => { p.g.hips.rx = -1.45; p.g.hips.y = -0.10; p.g.hips.z = -0.10; p.both(0.3, 1.3 + wave(t, 0.4) * 0.05, 0.1); p.g.bootL.rx = wave(t, 0.7) * 0.1; p.gapeNow = 0.7; }, eyes: false },
    // three fingers, held sideways, look exactly like 三
    fingers: { d: 2.4, f: (p, t) => { const k = hold(t, 0.05, 0.3, 2.0, 2.35), n = Math.max(1, Math.min(p.digits, 1 + Math.floor((t - 0.35) / 0.5))), tap = bump((t - 0.35) % 0.5, 0, 0.22) * (n < p.digits || t < 0.35 + 0.5 * p.digits ? 1 : 0); p.arm(-1, 1.45 * k + 0.12 * tap, 0.30 * k, 0.55 * k, 0.9 * k); p.g.head.rz = 0.10 * k; p.g.head.rx = 0.05 * tap; } },
    dizzy: { d: 0, f: (p, t) => { p.g.hips.rz = wave(t, 0.7) * 0.16; p.g.hips.rx = wave(t, 0.7, 0.25) * 0.12; p.g.head.rz = wave(t, 0.7, 0.2) * 0.25; p.g.head.rx = wave(t, 0.7, 0.45) * 0.18; p.both(0.3, 0.6, 0.2); p.g.eyes.rz = t * 5; p.gapeNow = 0.4; }, eyes: false },
    look: { d: 2.6, f: (p, t) => { p.g.head.ry = hold(t, 0.1, 0.4, 1.0, 1.25) * 0.8 - hold(t, 1.25, 1.6, 2.2, 2.5) * 0.8; p.g.chest.ry = p.g.head.ry * 0.25; }, eyes: false },
    clap: { d: 1.6, f: (p, t) => { const k = hold(t, 0.05, 0.2, 1.3, 1.55), c = Math.abs(wave(t, 2.6)); p.both(1.25 * k, (-0.25 + 0.35 * c) * k, 0.7 * k, 0.5 * k); p.g.head.rx = -0.08 * k; p.g.hips.y = 0.02 * c * k; p.gapeNow = 0.5 * k; } },
    panic: { d: 1.7, k: 2, f: (p, t) => { const k = hold(t, 0.02, 0.12, 1.35, 1.65); p.both((2.2 + wave(t, 6) * 0.3) * k, 0.5 * k, 0.5 * k); p.g.head.ry = wave(t, 5) * 0.4 * k; p.g.hips.y = 0.05 * Math.abs(wave(t, 4)) * k; p.gapeNow = k; p.flare = 0.4 * k; }, eyes: false },
    talk: { d: 0, f: (p, t) => { const b = wave(t, 0.4); p.gapeNow = 0.5 + 0.5 * wave(t, 3.1) * wave(t, 0.7); p.g.head.rz = wave(t, 0.45) * 0.09; p.g.head.rx = wave(t, 0.8) * 0.05 - 0.02; p.arm(1, 0.7 + 0.25 * b, 0.15, 0.9, 0.4); p.arm(-1, 0.6 + 0.3 * wave(t, 0.55, 0.3), 0.15, 0.9, 0.4); } },
    write: { d: 0, f: (p, t) => { p.arm(-1, 1.0 + wave(t, 1.4) * 0.12, wave(t, 0.9) * 0.10, 0.9 + wave(t, 1.4, 0.3) * 0.12, 0.6); p.arm(1, 0.9, 0, 1.0, 0.55); p.g.head.rx = 0.30; p.g.chest.rx = 0.12; p.g.head.rz = 0.06 * wave(t, 0.5); } },
    whistle: { d: 1.4, f: (p, t) => { const k = hold(t, 0.05, 0.25, 1.05, 1.35); p.arm(-1, 1.75 * k, 0.02, 1.8 * k, 0.6 * k); p.g.head.rx = -0.12 * k; p.g.head.sx = p.g.head.sz = 1 + 0.05 * bump(t, 0.25, 1.1); p.flare = 0.3 * k; } },
    // both hands at the brim, up with it, and a long breath: it had been much too warm
    hatoff: { d: 2.9, k: 1.6, f: (p, t) => { const k = hold(t, 0.1, 0.35, 2.1, 2.6), s = hold(t, 0.5, 0.8, 1.5, 1.9); p.both(0.35 * k, 2.35 * k, 0.5 * k); p.g.hat.y = 0.27 * k; p.g.hat.rz = 0.24 * k; p.g.hat.x = 0.05 * k; p.g.eyes.sy = 1 - 0.75 * s; p.g.chest.y = -0.012 * s; p.g.head.rx = -0.08 * k; p.gapeNow = 0.5 * s; } },
    fan: { d: 0, f: (p, t) => { p.arm(-1, 1.3, 0.05, 1.3 + wave(t, 2.2) * 0.35, 0.5); p.g.head.rz = wave(t, 0.4) * 0.06; p.g.head.rx = -0.05; } },
    reach: { d: 1.4, f: (p, t) => { const k = hold(t, 0.05, 0.4, 0.95, 1.35); p.arm(-1, 1.62 * k, 0.05, 0.10 * k, 0.12 * k); p.arm(1, 0.3 * k, 0.12 * k, 0.4 * k); p.g.chest.rx = 0.16 * k; } },
    peer: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.g.chest.rx = 0.24 + b * 0.02; p.g.hips.rx = 0.10; p.g.head.rx = 0.10; p.both(-0.25, 0.06, 0.1); } },
    // she is the sign 光: the flame its three upper strokes, the arms its level line, the legs apart below
    hikari: { d: 2.6, k: 2, f: (p, t) => { const k = hold(t, 0.06, 0.24, 2.15, 2.55), b = wave(t, 0.5) * 0.02; p.both(0, (1.46 + b) * k, 0.02); p.g.legL.rz = 0.50 * k; p.g.legR.rz = -0.50 * k; p.g.hips.y = -0.012 * k + 0.05 * bump(t, 0.05, 0.4); p.g.head.rx = -0.05 * k; p.g.chest.rx = -0.03 * k; p.gapeNow = 0.7 * hold(t, 0.1, 0.25, 0.9, 1.2); p.flare = 0.35 * k; }, eyes: false },
    run: { d: 0, k: 2, walk: true, f: (p, t) => { p.both(0.5 + wave(t, 3) * 0.6, 0.6, 0.6); p.g.chest.rx = 0.22; p.gapeNow = 0.9; p.g.hips.y = 0.03 * Math.abs(wave(t, 3)); } },
  };
  /** Written by the acts, read by face(). */
  shutNow = -0; gapeNow = -0; flare = -0; ctxHop = -0;

  protected legs(w: number): void {
    const g = this.g;
    if (this.look.body === 'dog') { const a = this.walked / (0.066 * this.scale); g.legL.rx = g.legR.rx = g.bootL.rx = a; g.bootR.rx = a; g.hips.y = Math.max(0, Math.sin(a * 4)) * 0.016 * w; g.hips.rx = 0.02 * Math.sin(a * 4) * w; g.tail.rx = Math.sin(this.t * 22) * 0.3; return; }
    if (this.look.body === 'snow') { g.hips.y = Math.abs(Math.sin(this.walked * 6)) * 0.03 * w; return; }
    const s = (this.walked / this.stride) * Math.PI, c = Math.sin(s), up = Math.abs(Math.cos(s));
    g.legL.rx = -c * 0.75 * w; g.legR.rx = c * 0.75 * w; g.bootL.rx = Math.max(0, Math.cos(s)) * 0.4 * w; g.bootR.rx = Math.max(0, -Math.cos(s)) * 0.4 * w;
    g.hips.y += up * 0.028 * w; g.hips.rz += c * 0.05 * w; g.head.rz -= c * 0.07 * w; g.chest.rx += 0.06 * w;
    if (!this.act) { g.armL.rx += c * 0.55 * w; g.armR.rx -= c * 0.55 * w; }
  }
  protected face(dt: number): void {
    const g = this.g, t = this.t;
    if (this.eyesOn) { g.head.ry += this.lookYaw; g.head.rx += this.lookPitch * 0.7; }
    if (t > this.blinkAt) { this.bk = 0.16; this.blinkAt = t + 1.8 + dice(++this.count, this.fl[1]) * 3.6; }
    this.bk = Math.max(0, this.bk - dt);
    const shut = Math.max(this.shut, this.shutNow, this.bk > 0 ? 1 : 0), gape = Math.max(this.gape, this.gapeNow), show = Math.max(0.001, 1 - this.blank);
    g.eyes.sy *= Math.max(0.1, 1 - 0.9 * shut) * show; g.eyes.sx *= show; g.smile.sx = g.smile.sy = Math.max(0.001, (1 - gape) * show); g.oh.sx = g.oh.sy = Math.max(0.001, gape * show);
    const want = Math.max(0, this.flame <= 0.01 && this.flare < 0 ? 1 + this.flare < 0 ? 0 : (1 + this.flare) : this.flame + (this.flame > 0.01 ? this.flare : 0));
    this.lit = damp(this.lit, want, want > this.lit ? 9 : 6, dt); this.fl[0] = this.lit;
    this.shutNow = this.gapeNow = this.flare = 0;
  }
  /** Set the flame without any glide. */
  light(k: number): this { this.flame = k; this.lit = k; this.fl[0] = k; return this; }
}
void deg; void lerp;
