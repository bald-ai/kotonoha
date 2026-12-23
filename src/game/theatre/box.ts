/** The paper theatre itself: a giant version of the wooden box of a kamishibai man. Its doors stand open left and right. */
import type { SceneCtx } from '../../core/scene';
import type { V2 } from '../../kit/geo';

export interface Opening { x0: number; x1: number; y0: number; y1: number; z: number; back: number }

export function buildBox(ctx: SceneCtx, o: Opening): void {
  const w = ctx.ch('来'), g = ctx.geo(21), W = o.x1 - o.x0, cx = (o.x0 + o.x1) / 2;
  const RED = '#b5452a', WOOD = '#b0784a', DARK = '#7c5236', GOLD = '#e3b653';
  g.paint({ word: w, kind: 'wood', color: RED });
  // deck on posts
  g.group(() => { for (let i = 0; i < 21; i++) g.box(0.98, 0.14, 6.7, { color: WOOD, bevel: 0.02 }).move(-10 + i, -0.14, 0.75).vary(0.08); }, { line: 'thin' });
  for (let i = 0; i < 6; i++) g.cyl(0.16, 0.14, 1.4, { sides: 7, color: DARK }).move(-10 + i * 4.05, -1.4, 3.9);
  // base with drawers
  g.box(W + 1.2, o.y0 - 0.1, 3.4, { bevel: 0.04 }).move(cx, 0, -1.75);
  g.box(W + 1.5, 0.14, 3.7, { bevel: 0.03, color: DARK }).move(cx, o.y0 - 0.14, -1.7);
  // posts and lintel
  for (const s of [-1, 1]) g.box(0.55, o.y1 - o.y0 + 0.2, 0.5, { bevel: 0.04 }).move(cx + s * (W / 2 + 0.28), o.y0, -0.1);
  g.box(W + 1.9, 0.95, 0.6, { bevel: 0.05 }).move(cx, o.y1, -0.1);
  g.box(W + 2.3, 0.16, 0.9, { bevel: 0.03, color: DARK }).move(cx, o.y1 + 0.95, -0.1);
  // sides and back
  for (const s of [-1, 1]) g.box(0.12, o.y1 - o.y0, 3.2, { color: DARK }).move(cx + s * (W / 2 + 0.2), o.y0, -1.7);
  // gable with the title
  const gable: V2[] = [[-3.6, 0], [3.6, 0], [3.9, 0.35], [2.9, 0.42], [1.9, 0.72], [1.1, 1.3], [0, 1.55], [-1.1, 1.3], [-1.9, 0.72], [-2.9, 0.42], [-3.9, 0.35]];
  g.plate(gable, 0.5, { color: DARK, bevel: 0.05 }).move(cx, o.y1 + 1.1, -0.1);
  g.box(3.6, 0.7, 0.12, { color: '#f4ead2', kind: 'paper', bevel: 0.02 }).move(cx, o.y1 + 1.12, 0.24);
  // wings: the open doors
  for (const s of [-1, 1]) g.group(() => {
    g.box(2.5, 4.4, 0.14, { bevel: 0.03 }).move(s * 1.25, 1.05, 0);
    g.box(2.1, 3.7, 0.06, { color: '#f4ead2', kind: 'paper' }).move(s * 1.25, 1.4, 0.09);
  }).rotY(-s * 0.32).move(cx + s * (W / 2 + 0.62), 0, 0.1);
  // rail
  g.box(W + 0.4, 0.16, 0.5, { color: DARK, bevel: 0.03 }).move(cx, 0.5, 1.05);
  for (const s of [-1, 0, 1]) g.box(0.2, 0.5, 0.36, { color: DARK }).move(cx + s * 4.2, 0, 1.05);
  for (const [x, t] of [[-3.55, 0], [-2.05, 1], [-0.55, 0], [0.95, 1], [3, 0]] as const) if (t) g.cyl(0.42, 0.42, 0.12, { sides: 20, color: '#f4ead2', kind: 'paper' }).rotX(Math.PI / 2).move(x, 1.08, 1.05); else g.box(1.8, 0.86, 0.12, { color: '#f4ead2', kind: 'paper', bevel: 0.02 }).move(x, 0.66, 1.05);
  ctx.add(g);
  // the lit screen at the back
  const b = ctx.geo(22);
  b.poly([[o.x0 - 0.2, o.y0, o.back], [o.x1 + 0.2, o.y0, o.back], [o.x1 + 0.2, o.y1 + 0.2, o.back], [o.x0 - 0.2, o.y1 + 0.2, o.back]], { word: w, kind: 'emissive', color: '#ffe3b0' });
  b.box(W + 0.3, 0.05, 3.1, { word: w, kind: 'wood', color: WOOD }).move(cx, o.y0 - 0.04, -1.6);
  // stand-in puppets
  b.sphere(0.6, { word: ctx.ch('ねこ'), color: '#f2e9d6' }).move(-1.8, o.y0 + 0.9, -0.9); b.sphere(0.45, { word: ctx.ch('ねこ'), color: '#f2e9d6' }).move(-1.1, o.y0 + 1.5, -0.8);
  b.sphere(0.6, { word: ctx.ch('さかな'), color: '#e67c35' }).scale(1.5, 0.8, 0.3).move(1.8, o.y0 + 1.1, -0.9);
  ctx.add(b);
  for (let i = 0; i < 5; i++) ctx.light([o.x0 + 0.8 + (i * (W - 1.6)) / 4, o.y0 + 0.3, 0.2], { r: 1.5 });
  ctx.light([cx, o.y1 - 0.8, -1.2], { r: 3.4 });
  void GOLD;
}
