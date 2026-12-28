/** What is written on the house: the title over the stage, Kachi's two lines on the left door, the names of the drawers, little gold pictures on the chest. */
import { Quaternion, Vector3 } from 'three';
import type { Mesh } from 'three';
import type { SceneCtx } from '../../core/scene';
import { ink } from '../../ink/app';
import type { V2, V3 } from '../../kit/geo';
import { Geo } from '../../kit/geo';
import { onWing, WING_YAW } from './box';
import { arc, brush, oval, smooth } from './paper';

const q = new Quaternion(), Y = new Vector3(0, 1, 0);
const turned = (yaw: number): [number, number, number, number] => { q.setFromAxisAngle(Y, yaw); return [q.x, q.y, q.z, q.w]; };
export const TITLE = 'ねこと さかな';
/** The empty frame over すき: middle, and how big. */
export const FRAME = { at: onWing(-1, -0.55, -0.06, 0.16), size: 0.82, yaw: WING_YAW } as const;
/** Kachi's lines, and where they stand on the door. */
const SCRIPT: readonly (readonly [text: string, x: number, y: number, size: number])[] = [['ねこは', -1.02, 1.62, 0.48], ['さかなが', -1.02, 0.92, 0.48], ['すきです。', -1.02, -0.86, 0.46], ['だから、…', -1.02, -1.56, 0.42]];

export interface Board { /** Every sign, for hovering. */ readonly lines: readonly { text: string; at: V3; w: number }[]; /** The empty frame over すき. */ frame(on: boolean): void; /** The lower lines step aside and make room for it: 0 = no gap, 1 = open. A gap that is there too early looks like something to fill in. */ gap(k: number): void; /** Three big hooks on the rail, for whoever wants to hang there. */ hooks(on: boolean): void; /** All that is written, there or not (while the cupboard is still folded). */ show(on: boolean): void; /** His lines on the left door, 0..1. */ script(k: number): void; /** かく and よむ on the two drawers, each 0..1. */ names(kaku: number, yomu: number): void }
export function writeBoard(ctx: SceneCtx, word: number): Board {
  const n = ink.signs(ctx, 40), lines: { text: string; at: V3; w: number }[] = [], yaw = turned(WING_YAW);
  n.text(TITLE, { position: [0, 7.53, 1.835], size: 0.53, advance: 0.94 }); lines.push({ text: TITLE, at: [0, 7.53, 1.84], w: 3.6 });
  const written: number[] = [], c = Math.cos(WING_YAW), s = Math.sin(WING_YAW), low: { i: number; x: number; y: number; size: number }[] = [];
  for (const [text, x, y, size] of SCRIPT) {
    const chars = [...text]; chars.forEach((ch, i) => { const small = ch === '。' || ch === '、' ? 0.8 : 1; const id = n.add(ch, { position: onWing(-1, x + size * 0.5 + i * size * 0.98, y, 0.115), size: size * small, rotation: yaw, hand: i % 2 }); written.push(id); if (y < 0) low.push({ i: id, x: x + size * 0.5 + i * size * 0.98, y, size: size * small }); });
    lines.push({ text, at: onWing(-1, x + (chars.length * size) / 2, y, 0.12), w: chars.length * size });
  }
  const w = turned(-WING_YAW), drawers: number[] = [], door = onWing(1, 0, 2.48 - 3.62, 0.17); for (const [text, y] of [['かく', 2.94], ['よむ', 2.02]] as const) [...text].forEach((ch, i) => { drawers.push(n.add(ch, { position: onWing(1, -0.36 + i * 0.52, y - 3.62, 0.17), size: 0.5, rotation: w })); });
  // Pale on brown wood. While the wood is still white paper they are ink, like everything else that is written here.
  let tone = -1; const ink0 = [0.15, 0.12, 0.10], pale = [0.98, 0.93, 0.80]; ctx.onUpdate(() => { const k = Math.round(ctx.reveal.reached(word, door[0], door[1], door[2]) * 24) / 24; if (k === tone) return; tone = k; const m = (j: number): number => ink0[j] + (pale[j] - ink0[j]) * k; for (const i of drawers) n.setColor(i, m(0), m(1), m(2)); });
  const gap = (k: number): void => { for (const l of low) n.place(l.i, onWing(-1, l.x, l.y + 0.84 * (1 - k), 0.115), yaw, l.size); }; gap(0);
  void c; void s;
  const f = new Geo(64), q0 = FRAME.size / 2 + 0.05, q1 = FRAME.size / 2 - 0.03; f.paint({ word, kind: 'wood', color: '#b5452a', line: 'use' });
  for (const [x, y, a, b] of [[0, q0, q0 * 2 + 0.08, 0.08], [0, -q0, q0 * 2 + 0.08, 0.08], [-q0, 0, 0.08, q0 * 2], [q0, 0, 0.08, q0 * 2]] as const) f.box(a, b, 0.05, { bevel: 0.012 }).move(x, y - b / 2, 0);
  f.poly([[-q1, -q1, 0.004], [q1, -q1, 0.004], [q1, q1, 0.004], [-q1, q1, 0.004]], { color: '#fbf3e0', kind: 'paper', line: 'thin' });
  const frame = ctx.prop(f, { shadow: false }); frame.position.set(...FRAME.at); frame.rotation.y = FRAME.yaw; frame.visible = false;
  const h = new Geo(65); h.paint({ word, kind: 'gold', color: '#e3b653', line: 'use' }); for (const x of [0.95, 2.35, 3.70]) h.tube([[x, 1.50, 0.72], [x, 1.40, 0.76], [x + 0.10, 1.26, 0.80], [x + 0.02, 1.16, 0.84], [x - 0.10, 1.22, 0.84], [x - 0.09, 1.30, 0.84]], 0.035, { sides: 6 });
  const hooks = ctx.prop(h, { shadow: false }); hooks.visible = false;
  return { lines, gap, frame(on) { frame.visible = on; }, hooks(on) { hooks.visible = on; }, show(on) { n.mesh.visible = on; }, script(k) { for (const i of written) n.setOpacity(i, k); }, names(kaku, yomu) { drawers.forEach((i, n0) => { n.setOpacity(i, n0 < 2 ? kaku : yomu); }); } };
}
/** A little chest beside the stage. Five drawers, five pictures: animals, things, where and how, what happens, the round ones. The sixth is locked. */
export const DRAWERS = ['who', 'thing', 'where', 'act', 'tag'] as const;
export type Drawer = (typeof DRAWERS)[number];
const CHEST = { x: 5.72, z: 0.86, w: 0.70, h: 0.50 } as const;
export const drawerAt = (i: number): V3 => [CHEST.x + CHEST.w * ((i % 3) + 0.5), 0.06 + CHEST.h * (i < 3 ? 1.5 : 0.5), CHEST.z + 0.06];
const cat = (): V2[][] => [smooth([[-0.17, -0.10], [-0.19, 0.06], [-0.17, 0.24, 1], [-0.07, 0.15], [0.07, 0.15], [0.17, 0.24, 1], [0.19, 0.06], [0.17, -0.10], [0, -0.17]], 0.05)];
const apple = (): V2[][] => [smooth([[0, 0.08], [0.12, 0.13], [0.20, 0.0], [0.12, -0.16], [0, -0.14], [-0.12, -0.16], [-0.20, 0.0], [-0.12, 0.13]], 0.05), brush([[0, 0.08], [0.03, 0.18], [0.09, 0.22]], 0.045, { blunt: 0.7 })];
const box = (): V2[][] => [smooth([[-0.20, -0.16, 1], [-0.20, 0.06, 1], [-0.12, 0.06, 1], [-0.12, -0.08, 1], [0.12, -0.08, 1], [0.12, 0.06, 1], [0.20, 0.06, 1], [0.20, -0.16, 1]], 9), smooth([[-0.05, 0.22, 1], [0.05, 0.22, 1], [0.05, 0.10, 1], [0.11, 0.10, 1], [0, -0.04, 1], [-0.11, 0.10, 1], [-0.05, 0.10, 1]], 9)];
const run = (): V2[][] => [oval(0.07, 0.17, 0.065), brush([[0.03, 0.09], [-0.02, -0.03], [0.10, -0.10], [0.06, -0.21]], 0.07, { blunt: 0.7 }), brush([[-0.02, -0.03], [-0.12, -0.12], [-0.22, -0.08]], 0.065, { blunt: 0.7 }), brush([[-0.14, 0.0], [-0.06, 0.07], [0.06, 0.05], [0.16, 0.01]], 0.055, { blunt: 0.7 })];
const tag = (): V2[][] => [arc(0, -0.02, 0.15, 0, 180, 0.055), arc(0, -0.02, 0.15, 180, 360, 0.055), brush([[0, 0.13], [0, 0.24]], 0.04, { blunt: 0.8 }), oval(0, -0.02, 0.045)];
/** The chest with its gold pictures. */
export function cabinet(ctx: SceneCtx, word: number): Mesh {
  const g = new Geo(62), W = CHEST.w * 3; g.paint({ word, kind: 'wood', line: 'normal' });
  g.box(W + 0.16, CHEST.h * 2 + 0.10, 0.62, { color: '#8c3b2a', bevel: 0.03 }).move(CHEST.x + W / 2, 0, CHEST.z - 0.33); g.box(W + 0.24, 0.07, 0.70, { color: '#2a2024', bevel: 0.02 }).move(CHEST.x + W / 2, CHEST.h * 2 + 0.10, CHEST.z - 0.33);
  for (let i = 0; i < 6; i++) { const [x, y] = drawerAt(i); g.box(CHEST.w - 0.06, CHEST.h - 0.05, 0.05, { color: '#5f3d2c', bevel: 0.012, line: i < 5 ? 'use' : 'thin' }).move(x, y - CHEST.h / 2 + 0.03, CHEST.z); }
  g.paint({ kind: 'gold', color: '#e3b653', line: 'thin' });
  [cat, apple, box, run, tag].forEach((f, i) => { const [x, y, z] = drawerAt(i); for (const p of f()) g.poly((area2(p) < 0 ? [...p].reverse() : p).map(([a, b]) => [x + a * 0.92, y + b * 0.92 + 0.01, z + 0.012] as V3)); });
  { const [x, y, z] = drawerAt(5); g.poly(oval(x, y + 0.03, 0.045).map(([a, b]) => [a, b, z + 0.012] as V3)); g.poly([[x - 0.02, y + 0.02, z + 0.013], [x - 0.03, y - 0.09, z + 0.013], [x + 0.03, y - 0.09, z + 0.013], [x + 0.02, y + 0.02, z + 0.013]]); }
  return ctx.prop(g);
}
const area2 = (p: readonly V2[]): number => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; } return a; };
