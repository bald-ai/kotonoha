/** III-1: what comes out of a machine that nobody can set right: three things, each hot and each frozen. Every model stands on y = 0, natural size. */
import type { Mesh, RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { PIGMENT as Q } from '../core/look-palette';
import { circle, Geo, TAU, type V2, type V3 } from '../kit/geo';

export type Kind = 'toast' | 'soup' | 'ice';
export type Item = `${Kind}+` | `${Kind}-`;
const SLICE: V2[] = [[-0.12, 0], [0.12, 0], [0.12, 0.16], [0.15, 0.19], [0.135, 0.245], [0.06, 0.275], [-0.06, 0.275], [-0.135, 0.245], [-0.15, 0.19], [-0.12, 0.16]];

export function model(g: Geo, k: Item): void {
  const W = 63; g.paint({ word: W, line: 'normal' });
  if (k === 'toast+' || k === 'toast-') {
    const cold = k === 'toast-'; g.plate(SLICE, 0.075, { color: cold ? '#7f93a8' : '#7e4c26', kind: cold ? 'matte' : 'letter', bevel: 0.012 }); g.plate(SLICE.map((p) => [p[0] * 0.84, 0.018 + p[1] * 0.88] as V2), 0.082, { color: cold ? '#c6d6e2' : '#d3b57c', kind: cold ? 'glass' : 'letter', bevel: 0.006, line: 'thin' });
    if (cold) for (let i = 0; i < 5; i++) g.cone(0.016, 0.09 - (i % 2) * 0.03, { sides: 5, color: '#e8f4f8', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(-0.1 + i * 0.05, 0.005, 0.02); else { g.box(0.075, 0.03, 0.02, { color: '#ffe9a0', bevel: 0.006, line: 'thin' }).rotZ(0.3).move(0.01, 0.17, 0.046); for (let i = 0; i < 4; i++) g.box(0.10, 0.01, 0.004, { color: '#c98a3c', line: 'thin' }).rotZ(0.6).move(-0.03 + (i % 2) * 0.05, 0.06 + i * 0.045, 0.043); }
  } else if (k === 'soup+') {
    g.lathe([[0, 0], [0.085, 0], [0.09, 0.03], [0.16, 0.08], [0.205, 0.18], [0.21, 0.225], [0.196, 0.225], [0.18, 0.17], [0, 0.17]], { sides: 20, color: '#3c72a8', kind: 'letter' }); g.lathe([[0.188, 0.206], [0.12, 0.222], [0, 0.226]], { sides: 20, color: '#d9812c', kind: 'letter' });
    for (const [x, z, c] of [[0.07, 0.05, '#f7d98a'], [-0.06, 0.08, '#4f9d7e'], [-0.09, -0.04, '#f7d98a'], [0.04, -0.08, '#cf5a38'], [0.0, 0.0, '#4f9d7e']] as const) g.box(0.04, 0.02, 0.04, { color: c, bevel: 0.006, line: 'thin', kind: 'letter' }).rotY(x * 20).move(x, 0.216, z);
    g.tube(circle(0.206, 20).map((p) => [p[0], 0.2, p[1]] as V3), 0.007, { closed: true, sides: 4, color: Q.goldLeaf, line: 'thin' }); g.rod([0.10, 0.17, 0.02], [0.25, 0.33, 0.06], 0.011, { color: Q.wood, kind: 'wood' });
  } else if (k === 'soup-') {
    g.box(0.31, 0.27, 0.31, { color: '#bfe2ea', kind: 'glass', bevel: 0.03, line: 'bold' }).jitter(0.008); g.lathe([[0.05, 0.05], [0.11, 0.12], [0.12, 0.16], [0, 0.16]], { sides: 12, color: '#e0a268', line: 'thin' }).move(0, 0.02, 0.10).scale(1, 1, 0.9); g.rod([0.04, 0.2, 0.0], [0.15, 0.44, 0.04], 0.013, { color: Q.wood, kind: 'wood' }); g.sphere(0.03, { seg: 7, color: Q.wood, kind: 'wood' }).scale(1, 1.3, 0.5).move(0.16, 0.46, 0.042);
  } else if (k === 'ice+') {
    g.lathe([[0, 0], [0.12, 0], [0.19, 0.03], [0.2, 0.045], [0.18, 0.04], [0, 0.02]], { sides: 18, color: '#ddd6c6', kind: 'letter' }); g.lathe([[0.155, 0.040], [0, 0.046]], { sides: 14, color: '#d97f92', kind: 'letter' }).scale(1.05, 1, 0.8); g.rod([-0.1, 0.055, 0.03], [0.1, 0.07, -0.02], 0.014, { color: Q.straw, kind: 'wood' }); g.sphere(0.03, { seg: 7, color: '#f7c4c4' }).scale(1.2, 0.5, 1).move(0.07, 0.05, 0.06);
  } else {
    g.plate([[-0.085, 0.1], [0.085, 0.1], [0.09, 0.3], [0.065, 0.36], [0, 0.385], [-0.065, 0.36], [-0.09, 0.3]], 0.085, { color: '#d97f92', kind: 'letter', bevel: 0.02 }); g.plate([[-0.086, 0.1], [0.086, 0.1], [0.088, 0.19], [-0.088, 0.19]], 0.09, { color: '#efe2cf', kind: 'letter', bevel: 0.014, line: 'thin' }); g.box(0.035, 0.13, 0.016, { color: Q.straw, kind: 'wood', bevel: 0.004 }).move(0, -0.01, 0); for (const [x, y] of [[-0.03, 0.3], [0.04, 0.26], [0.0, 0.33]] as const) g.sphere(0.012, { seg: 5, color: '#fff', line: 'thin' }).move(x, y, 0.046);
  }
}
export const prop = (ctx: SceneCtx, k: Item, material: RawShaderMaterial): Mesh => { const g = new Geo(140); model(g, k); const m = ctx.prop(g, { shadow: false, material }); m.visible = false; return m; };

/** Ice around somebody up to the chest: crystals that belong together until they fly apart. */
export function lumps(): { geo: Geo; at: { at: V3; scale: V3; yaw: number; tilt: V2 }[] } {
  const g = new Geo(150); g.group(() => { g.cyl(0.17, 0.15, 0.62, { sides: 6, flat: true, caps: true }); g.cyl(0.17, 0.02, 0.20, { sides: 6, flat: true }).move(0, 0.62, 0); }, { color: '#cdeaf0', kind: 'glass', word: 0, line: 'normal', oneId: false }).jitter(0.012).shade(0.75, 1);
  const at: { at: V3; scale: V3; yaw: number; tilt: V2 }[] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU * 2.0 + (i > 7 ? 0.4 : 0), out = i < 8 ? 0.33 : 0.50, h = i < 8 ? 0.92 + (i % 3) * 0.10 : 0.48 + (i % 4) * 0.12, k = i < 8 ? 1.05 : 0.82; at.push({ at: [Math.sin(a) * out, -0.03, Math.cos(a) * out], scale: [k, h, k], yaw: i * 1.7, tilt: [Math.cos(a) * (i < 8 ? 0.10 : 0.30), -Math.sin(a) * (i < 8 ? 0.10 : 0.30)] }); }
  return { geo: g, at };
}
/** A round bird, white as the snow it sits in. Shima-enaga: all head, a tail like a brush. */
export function snowbird(g: Geo): void {
  g.paint({ word: 63, line: 'normal' }); g.sphere(0.085, { seg: 12, color: '#fbfbf8', kind: 'matte' }).scale(1.05, 0.95, 1.05).move(0, 0.085, 0); g.rod([0, 0.07, -0.07], [0, 0.10, -0.22], 0.016, { r1: 0.008, color: '#3b3440' }); for (const s of [-1, 1]) { g.sphere(0.0095, { seg: 6, color: '#1d1a22', line: 'thin' }).move(s * 0.034, 0.105, 0.077); g.plate([[0, 0], [0.05, 0.012], [0.045, 0.05], [0.005, 0.04]], 0.012, { color: '#8d7f86', line: 'thin' }).rotY(s * 1.3).move(s * 0.072, 0.06, 0.02); g.rod([s * 0.025, 0.02, 0.01], [s * 0.025, -0.005, 0.02], 0.004, { color: '#3b3440' }); } g.cone(0.010, 0.02, { sides: 5, color: '#2a2430', line: 'thin' }).rotX(Math.PI / 2).move(0, 0.093, 0.088);
}
