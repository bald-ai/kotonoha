/**
 * What lies behind the last window: the village and the mountain of the very first picture, seen from far away. Every lamp on the way up is lit,
 * and on the summit stands the Tree of Words. The mountain, the houses, the lanterns and the paints are the prologue's own.
 */
import { lerp, noise2, rng, smoothstep, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import type { SceneCtx } from '../core/scene';
import { flames } from '../game/flames';
import { worldMaterial } from '../core/materials';
import { mountainMaterial, skyMaterial, snowMaterial, snowyMaterial, PAINT } from './prologue.paint';
import { ground, house, lampGeo, lampSpots, SUMMIT, type Ends } from './prologue.set';

/** Prologue metres to the metres of the window. */
export const AWAY: V3 = [-1.6, -18.6, -68];
/** The village stands on a hill of its own, so that its lights look over the sill. */
const hill = (z: number): number => 3.6 * smoothstep(-46, -17, z);
export const there = (x: number, y: number, z: number): V3 => [x + AWAY[0], y + AWAY[1] + hill(z), z + AWAY[2]];
export const TOP: V3 = there(...SUMMIT);

/** The fourteenth lantern, the one she stood under in the first minute: it belongs outside this very window, at the lower right, so it stands nearer than the others. Its foot is under the sill. */
const LAST: V3 = [14.6, -5.5, -24.3], NEAR = 2.2;
export interface Far { /** x, y, z of the light of every lantern, summit first */ readonly lamps: readonly V3[]; /** where they stand */ readonly feet: readonly V3[]; /** height of the mountain, in the metres of the window */ ground(x: number, z: number): number; /** 0..1 each */ lamp(i: number, power: number): void; readonly windows: readonly V3[] }
const segDist = (l: readonly V2[], x: number, z: number): number => { let d = 1e9; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], bx = l[i][0] - ax, bz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))); d = Math.min(d, Math.hypot(ax + bx * t - x, az + bz * t - z)); } return d; };

/** The houses at its foot: x, z in the prologue's own metres, turn, width, depth, wall, pitch. */
const HOUSES: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-26, -17, 24, 6.4, 7, 2.2, 50], [-17.5, -22, 8, 5.4, 6.4, 1.9, 50], [-10.5, -14.5, -12, 6.2, 7, 2.1, 48], [-3.2, -20, 6, 5.0, 6, 1.8, 50],
  [13.6, -20, -8, 5.4, 6.4, 2.0, 50], [20.5, -14.5, -16, 6.4, 7, 2.2, 48], [28.5, -20, 10, 5.6, 6.6, 2.0, 50],
];

export async function farVillage(ctx: SceneCtx, light: (i: number) => number): Promise<Far> {
  const snowMat = ctx.own(snowMaterial()), spots = lampSpots().slice(0, 13), sky = ctx.geo(1);
  PAINT.uGlow.value = [TOP[0], TOP[1], 40, 0.42]; ctx.own({ dispose() { PAINT.uGlow.value = [9, 27, 46, 0.55]; } });
  sky.sheet(16, 1, (u, v) => { const a = (u - 0.5) * 1.5; return [Math.sin(a) * 236, -60 + v * 190, 20 - Math.cos(a) * 236]; }, { kind: 'sky', id: 0 });
  ctx.add(sky, { material: ctx.own(skyMaterial()), shadow: false }).frustumCulled = false;

  // the mountain: more columns where the path is; uv carries the distance to it and the height
  const m = ctx.geo(4), path: V2[] = [...spots.map((p) => [p[0], p[2]] as const), [1.3, -4]];
  m.sheet(92, 60, (u, v) => { const z = lerp(-8, -122, Math.pow(v, 0.94)), s = u * 2 - 1, e = 0.36 * s + 0.64 * s * s * s, c = lerp(3, 8, v), x = c + e * lerp(44, 90, v); return [x, ground(x, z), z]; }, { kind: 'matte', color: '#31508a', id: 40, line: 'thin' });
  for (let v = 0; v < m.nv; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; m.uvs[v * 2] = Math.min(12, segDist(path, x, z)); m.uvs[v * 2 + 1] = smoothstep(0.5, 28, y); if (z > -19) m.uvs[v * 2] = Math.min(m.uvs[v * 2], Math.max(0, (-12 - z) * 0.5)); m.pos[v * 3] = x + AWAY[0]; m.pos[v * 3 + 1] = y + AWAY[1] + hill(z); m.pos[v * 3 + 2] = z + AWAY[2]; }
  ctx.add(m, { material: ctx.own(mountainMaterial()), shadow: false }); await ctx.breathe();

  // the village
  const a: Ends = { g: ctx.geo(5), sn: ctx.geo(15) }, windows: V3[] = [];
  HOUSES.forEach(([x, z, yaw, w, d, wall, pitch], i) => {
    const v0 = a.g.nv, s0 = a.sn.nv, y = ground(x, z) - 0.25; house(a, { x, z, yaw, w, d, wall, pitch }, { seed: 21 + i, plain: true, snow: 0.7 });
    const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180), at = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
    const pane = (lx: number, ly: number, pw: number, ph: number): void => { a.g.box(pw + 0.24, ph + 0.2, 0.08, { color: '#2a2230', kind: 'wood', line: 'thin' }).move(lx, ly - 0.1, d / 2 - 0.02).rotY((yaw * Math.PI) / 180).move(x, 0, z); a.g.box(pw, ph, 0.08, { color: '#ffd98c', kind: 'emissive', line: 'thin' }).move(lx, ly, d / 2 + 0.03).rotY((yaw * Math.PI) / 180).move(x, 0, z); a.g.box(0.06, ph, 0.06, { color: '#2a2230', kind: 'wood', line: 'thin' }).move(lx, ly, d / 2 + 0.09).rotY((yaw * Math.PI) / 180).move(x, 0, z); const p = at(lx, ly + ph / 2, d / 2 + 0.5); windows.push(there(p[0], p[1] + y, p[2])); };
    if (i % 3 !== 1) { pane(w * (i % 2 ? 0.20 : -0.22), 0.75, 1.5, 0.95); if (i % 2 === 0) pane(w * 0.24, 0.75, 1.1, 0.95); } pane(0, wall + 0.75, 0.95, 0.75);
    for (let v = v0; v < a.g.nv; v++) { a.g.pos[v * 3] += AWAY[0]; a.g.pos[v * 3 + 1] += y + AWAY[1] + hill(z); a.g.pos[v * 3 + 2] += AWAY[2]; } for (let v = s0; v < a.sn.nv; v++) { a.sn.pos[v * 3] += AWAY[0]; a.sn.pos[v * 3 + 1] += y + AWAY[1] + hill(z); a.sn.pos[v * 3 + 2] += AWAY[2]; }
  });
  ctx.add(a.g, { shadow: false }); ctx.add(a.sn, { material: snowMat, shadow: false }); await ctx.breathe();
  windows.forEach((p) => ctx.light(p, { r: 1.9, color: '#ffab48' }));

  // firs: a dark wood on the lower slopes, open where the path goes
  const whites = ctx.own(snowyMaterial(true)), t = new Nature(ctx, { season: 'winter', seed: 8 }); t.fir([0, 0, 0], { h: 5, far: true, seed: 3 });
  const wood: { at: V3; yaw: number; scale: readonly [number, number, number]; bright: number }[] = [], r = rng(12);
  for (let i = 0; i < 2200 && wood.length < 170; i++) {
    const z = r.range(-15, -70), x = r.range(-1, 1) * lerp(40, 72, (-z - 15) / 55) + 4; if (noise2(x * 0.07 + 9, z * 0.06, 3) < 0.04) continue;
    const d = segDist(path, x, z), y = d < 6.5 - z * 0.05 ? 99 : ground(x, z); if (y > 14 || HOUSES.some((h) => Math.hypot(h[0] - x, h[1] - z) < 6 || (Math.abs(h[0] - x) < 4 && z > h[1]))) continue;
    const k = r.range(0.7, 1.2); wood.push({ at: there(x, y - 0.3, z), yaw: r.range(0, 6), scale: [k * 0.85, k * r.range(1.0, 1.4), k * 0.85], bright: r.range(0.8, 1.05) });
  }
  ctx.instances(t.g, wood, { shadow: false, material: whites }); await ctx.breathe();

  // the lanterns, larger than they are: from here they would be nothing but dots
  const lit = { value: new Float32Array(16).fill(1) }, lampMat = ctx.own(worldMaterial({ inst: true, uniforms: { uLit: lit }, head: 'uniform float uLit[16];', vert: 'if (abs(ax.z - 3.) < .5) col.a = uLit[gl_InstanceID];' }));
  // (one that has its flame back is larger and golden, and it breathes: src/game/flames.ts)
  const n = spots.length + 1, back = Array.from({ length: n }, (_, i) => flames.burns(i)), size = (i: number): number => (i === n - 1 ? NEAR : lerp(1.5, 1.15, i / 12)) * (back[i] ? 1.33 : 1), feet: V3[] = [...spots.map((p) => there(p[0], p[1] - 0.05, p[2])), LAST], lamps: V3[] = feet.map((p, i) => [p[0], p[1] + 0.05 + 1.32 * size(i), p[2]]);
  ctx.instances(lampGeo(), feet.map((p, i) => ({ at: p, yaw: 0.2 * Math.sin(i * 2.3), scale: size(i), bright: back[i] ? 1.18 : 1 })), { material: lampMat, shadow: false });
  const halos = lamps.map((p, i) => ctx.light(p, { r: (i === n - 1 ? 4.2 : lerp(4.4, 2.6, i / 12)) * (back[i] ? 1.25 : 1), color: back[i] ? '#ffc85c' : '#ffb455', word: light(i) }));
  if (back.includes(true)) ctx.onUpdate(() => { for (let i = 0; i < n; i++) if (back[i]) { const u = (ctx.time + i * 0.28) % 3.9; halos[i].power = 0.92 + 0.34 * (u < 1.8 ? 0.5 - 0.5 * Math.cos((u / 1.8) * Math.PI * 4) : 0); } });
  const lamp = (i: number, p: number): void => { lit.value[i] = p; const c = light(i), A = ctx.reveal.a, o = c * 4; if (p <= 0.01) { ctx.reveal.set(c, 0); return; } ctx.reveal.set(c, 1); if (p >= 0.99) return; A[o] = lamps[i][0]; A[o + 1] = lamps[i][1]; A[o + 2] = lamps[i][2]; A[o + 3] = 2 * p; };
  for (let i = 0; i < lamps.length; i++) lamp(i, 1);
  return { lamps, feet, lamp, windows, ground: (x, z) => ground(x - AWAY[0], z - AWAY[2]) + AWAY[1] + hill(z - AWAY[2]) };
}
