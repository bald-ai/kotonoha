/** 1-1: ground, river, cliff, falls, far mountain. */
import { Mesh } from 'three';
import { clamp, curve, fbm2, hash3, lerp, noise3, smoothstep, type Geo, type V2, type V3 } from '../kit/geo';
import { MAT } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { FALLS, LIP, PEAKS, shoreL, shoreR, WATER } from './a1s1.plan';

/** Far away things: drawn, but not part of the shadow map. */
export function far(ctx: SceneCtx, g: Geo): Mesh {
  const m = new Mesh(g.bake(), MAT.world); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; ctx.scene.add(m); return m;
}

/** Height of the ground on both banks (the river bed is lower). */
export function ground(x: number, z: number): number {
  const mid = (shoreL(z) + shoreR(z)) / 2;
  if (x < mid) return fbm2(x * 0.16, z * 0.16, 2, 4) * 0.10 * smoothstep(0, 2.5, shoreL(z) - x);
  const d = x - shoreR(z);
  return 0.5 + smoothstep(0.5, 5, d) * 0.3 + smoothstep(5, 9.5, d) * 0.6 * smoothstep(4, -1, z) + fbm2(x * 0.2, z * 0.2, 2, 9) * 0.07 * smoothstep(0, 2, d);
}

export function terrain(ctx: SceneCtx): void {
  const g = ctx.geo(3);
  g.paint({ kind: 'ground' });
  // One grid; the columns follow the shores, so the banks are crisp.
  const strip = (x0: (z: number) => number, x1: (z: number) => number, n: number, y: (x: number, z: number) => number, color: string, z0 = -40, z1 = 26, m = 56) =>
    g.sheet(n, m, (u, v) => { const z = lerp(z0, z1, v), x = lerp(x0(z), x1(z), u); return [x, y(x, z), z]; }, { color }).flip();
  strip((z) => -46 - z * 0, shoreL, 26, ground, '#d9c79a');
  strip((z) => shoreR(z), () => 46, 22, ground, '#d9c79a');
  // banks
  strip(shoreL, (z) => shoreL(z) + 0.7, 2, (x, z) => { const t = clamp((x - shoreL(z)) / 0.7, 0, 1); return lerp(ground(shoreL(z), z), WATER - 0.6, t * t); }, '#a98a5c');
  strip((z) => shoreR(z) - 0.8, shoreR, 2, (x, z) => { const t = clamp((shoreR(z) - x) / 0.8, 0, 1); return lerp(0.5, WATER - 0.6, t * t); }, '#a98a5c');
  ctx.add(g);
}

export function river(ctx: SceneCtx, word: number): Mesh {
  const g = ctx.geo(4);
  g.sheet(6, 30, (u, v) => { const z = lerp(-12.4, 26, v); return [lerp(shoreL(z) - 0.2, shoreR(z) + 0.2, u), WATER, z]; }, { kind: 'water', color: '#3f86a0', word }).flip();
  return ctx.add(g, { shadow: false });
}

const along = (p: readonly V2[], y: number): number => { // x of a fall at height y
  for (let i = 1; i < p.length; i++) if (y >= p[i][1]) { const a = p[i - 1], b = p[i], t = clamp((a[1] - y) / (a[1] - b[1]), 0, 1); return lerp(a[0], b[0], t); }
  return p[p.length - 1][0];
};
export const fallX = (n: 0 | 1 | 2, y: number): number => along([FALLS.left, FALLS.middle, FALLS.right][n], y);
/** Half width of a fall at height y. */
export const fallW = (n: 0 | 1 | 2, y: number): number => (n === 0 ? lerp(0.30, 0.52, clamp(y / 4.7, 0, 1)) : n === 1 ? 0.46 : 0.50);

export function cliff(ctx: SceneCtx, word: number): void {
  const g = ctx.geo(5);
  const top = (x: number) => LIP * smoothstep(-7.2, -4.6, x) * (1 - 0.35 * smoothstep(10.5, 15, x)) * (1 - 0.3 * smoothstep(15, 24, x)) + (fbm2(x * 0.5, 3, 2, 5) * 0.25) * smoothstep(-6, -4, x);
  const X = (u: number) => lerp(-7.4, 26, u);
  const face = (x: number, y: number): number => {
    let z = FALLS.z + (noise3(x * 0.55, y * 0.3, 1, 3) * 0.55 + noise3(x * 1.6, y * 0.7, 5, 4) * 0.18) - 0.5;
    for (const n of [0, 1, 2] as const) { const d = Math.abs(x - fallX(n, y)), w = fallW(n, y); z -= (1 - smoothstep(w, w + 0.35, d)) * 0.9; }
    return z;
  };
  g.sheet(132, 16, (u, v) => { const x = X(u), y = lerp(WATER - 0.4, top(x), v); return [x, y, face(x, y)]; }, { kind: 'stone', color: '#8f938d', word });
  g.sheet(66, 4, (u, v) => { const x = X(u), y = top(x); return [x, y + v * 0.15, lerp(face(x, y), -19, v)]; }, { kind: 'ground', color: '#b7b083', word });
  ctx.add(g);
}

export function falls(ctx: SceneCtx, word: number): Mesh[] {
  return ([0, 1, 2] as const).map((n) => {
    const g = ctx.geo(20 + n), p = [FALLS.left, FALLS.middle, FALLS.right][n], y0 = WATER, y1 = p[0][1] + 0.12;
    g.sheet(4, 12, (u, v) => { const y = lerp(y0, y1, v), w = fallW(n, y); return [fallX(n, y) + (u - 0.5) * 2 * w, y, FALLS.z - 0.75 + Math.sin(v * Math.PI) * 0.25]; }, { kind: 'water', color: '#dfeef0', word });
    return ctx.prop(g, { shadow: false });
  });
}

export function mountain(ctx: SceneCtx, word: number): void {
  const g = ctx.geo(6), P = PEAKS;
  const line: V2[] = [[-45, P.base], [-37, 9.5], [-30.5, 13.6], [P.left[0], P.left[1]], [-22.6, 11.2], [-17, 16.6], [-13.6, 30], [P.centre[0], P.centre[1]], [-8.2, 28.6], [-4.6, 16.6], [3.0, 12.4], [P.right[0], P.right[1]], [11.2, 15.4], [20, P.base]];
  const h = (x: number) => { for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const a = line[i - 1], b = line[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return P.base; };
  g.sheet(90, 8, (u, v) => { const x = lerp(-45, 20, u), t = h(x); return [x, lerp(P.base - 1, t, v), P.centre[2] + (1 - v) * 6 + noise3(x * 0.5, v * 3, 2, 6) * 2]; }, { kind: 'stone', color: '#4d74a8', word });
  far(ctx, g);
}
void curve; void hash3; export type { V3 };
