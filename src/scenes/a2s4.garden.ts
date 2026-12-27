/**
 * II-4: what stands in the garden and what lies on the ground. Numbers: a2s4.plan.ts.
 *
 * The gravel is the stage. It is raked in long lines that go round the rocks like water, and it can behave like water: `gravel.swell(x, z, k)`
 * lets something come up out of it, `gravel.steps(k)` shows that somebody has run over it, `gravel.rake(k)` draws the lines afresh.
 */
import { Vector4, type Mesh } from 'three';
import type { Light } from '../core/fx';
import { INK, PIGMENT as P } from '../core/look-palette';
import { depthMaterial, worldMaterial, type WorldMaterialOptions } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { fence, gardenGate, gateLeaf, henhouse, nest, paperLantern, place, rack, shoeShelf, stoneLantern, tiledWall } from '../kit/arch';
import { CH_ALWAYS, circle, curve, fbm2, mix, noise2, rng, smoothstep, TAU, type Geo, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { PAL } from '../kit/stage/palette';
import { AT, G } from './a2s4.plan';

const pal = PAL.river;

/** Right and back edge of the islet. */
const shoreX = (z: number): number => 10.75 + 0.55 * fbm2(z * 0.22, 3.1, 2, 4) - 0.9 * smoothstep(4, 9, z);
const shoreZ = (x: number): number => -7.95 + 0.35 * fbm2(x * 0.25, 7.7, 2, 9);
export const land = (x: number, z: number): number => { const e = Math.min(shoreX(z) - x, z - shoreZ(x)); return G + 0.035 * fbm2(x * 0.5, z * 0.5, 2, 5) - 1.25 * smoothstep(0.35, -0.55, e); };

// ---------------------------------------------------------------- gravel
const ROCKS = 6, SWELLS = 3;
const GHEAD = /* glsl */ `
uniform vec4 uRk[${ROCKS}];      // rocks: x, z, half size, unused
uniform vec4 uSw[${SWELLS}];     // what is coming up: x, z, how much 0..1, its clock
uniform vec4 uGr;                // x: how fresh the lines are 0..1 (they are drawn from left to right), y: how trampled, z, w unused
float swellAt(vec2 p) { float y = 0.; for (int i = 0; i < ${SWELLS}; i++) { vec4 s = uSw[i]; if (s.z <= .001) continue; float d = length((p - s.xy) * vec2(.72, 1.)); y += s.z * (.15 * exp(-d * d * .9) + .062 * sin(d * 5.2 - s.w * 4.6) * exp(-d * .62)); } return y; }`;
const GVERT = 'wp.y += swellAt(wp.xz); { float e = .08; vec2 q = wp.xz; n = normalize(vec3(swellAt(q - vec2(e, 0.)) - swellAt(q + vec2(e, 0.)), 2. * e, swellAt(q - vec2(0., e)) - swellAt(q + vec2(0., e)))); }';
const GSURF = /* glsl */ `
{ vec2 p = W.xz; float t = uTime, wob = (texture(uNoise, p * .05).r - .5) * .9, q = p.y / .43 + wob * .5, near = 9., ringy = 0.;
  for (int i = 0; i < ${ROCKS}; i++) { vec4 r = uRk[i]; if (r.z <= 0.) break; float a = atan(p.y - r.y, p.x - r.x), d = length((p - r.xy) * vec2(.86, 1.)) - r.z * (1. + .10 * sin(a * 3. + float(i))); if (d < near) { near = d; } }
  if (near < 1.30) { q = near / .325 + .5; ringy = 1.; }
  for (int i = 0; i < ${SWELLS}; i++) { vec4 s = uSw[i]; if (s.z <= .001) continue; float d = length((p - s.xy) * vec2(.72, 1.)), z = s.z * smoothstep(3.6, 1.2, d); q = mix(q, q + sin(d * 3.1 - s.w * 4.) * .9, s.z * exp(-d * .35)); if (d < 2.3 * s.z) q = d * 2.7 - s.w * 1.1; ringy = max(ringy, z); }
  float w = fwidth(q), f = fract(q), g = abs(f - .5) * 2., aa = clamp(w * 1.6, .06, .6), fine = smoothstep(.95, .40, w);
  float drawn = smoothstep(-.10, .06, uGr.x * 1.25 - (p.x + 7.) / 14. + wob * .10);
  float worn = smoothstep(.34, .62, texture(uNoise, p * .034 + .41).g), mess = uGr.y * smoothstep(.52, .60, texture(uNoise, p * .42 + .2).b + .25 * uGr.y);
  float groove = (1. - smoothstep(.12, .24 + aa, 1. - g)) * fine * drawn * (1. - mess), lip = smoothstep(.10, .34, f) * smoothstep(.62, .34, f) * fine * drawn * (1. - mess);
  float grit = texture(uNoise, p * 2.6).a - .5, dots = smoothstep(.80, .92, texture(uNoise, p * 1.9 + .7).b);
  C *= 1. + grit * .13 + lip * .10; C = mix(C, C * vec3(.60, .69, .84), groove * .62); C = mix(C, C * vec3(.72, .78, .88), dots * .30); C = mix(C, C * vec3(.70, .76, .86), mess * .45);
  extra = groove * (.10 + .24 * worn) + dots * .05 + mess * .10; N = normalize(N + vec3(0., 0., (f - .5) * -.55 * fine * drawn * (1. - ringy * .5))); }`;

export class Gravel {
  readonly mesh: Mesh; private readonly sw = new Float32Array(SWELLS * 4); private readonly to = new Float32Array(SWELLS); private readonly gr = new Vector4(1, 0, 0, 0); private freshTo = 1; private messTo = 0;
  constructor(ctx: SceneCtx, word: number) {
    const g = ctx.geo(21), x0 = -6.55, x1 = 6.15, z0 = -6.7, z1 = 4.35, nx = 54, nz = 44, R = 1.5;
    { const s = g.begin({ kind: 'matte', color: '#dfe3e2', word, line: 'thin' }), at = (i: number, k: number) => { const u = i / nx, v = k / nz, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v, cx = Math.max(x0 + R, Math.min(x1 - R, x)), cz = Math.max(z0 + R, Math.min(z1 - R, z)), dx = x - cx, dz = z - cz, m = Math.max(Math.abs(dx), Math.abs(dz)), d = Math.hypot(dx, dz) || 1, q = m / d; return g.v(cx + dx * q, G + 0.052, cz + dz * q, u, v); };
      const rows: number[][] = []; for (let k = 0; k <= nz; k++) rows.push(Array.from({ length: nx + 1 }, (_, i) => at(i, k))); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) g.q(rows[k + 1][i], rows[k + 1][i + 1], rows[k][i + 1], rows[k][i]); g.end(s); }
    const rk = new Float32Array(ROCKS * 4); AT.rocks.forEach((r, i) => { rk[i * 4] = r[0]; rk[i * 4 + 1] = r[1]; rk[i * 4 + 2] = r[2] * 0.98; });
    const o: WorldMaterialOptions = { head: GHEAD, vert: GVERT, surface: GSURF, uniforms: { uRk: { value: rk }, uSw: { value: this.sw }, uGr: { value: this.gr } } };
    this.mesh = ctx.add(g, { material: ctx.own(worldMaterial(o)), depth: ctx.own(depthMaterial(o)) }); this.mesh.name = 'gravel';
    ctx.onUpdate((dt) => { const s = this.sw; for (let i = 0; i < SWELLS; i++) { const z = i * 4 + 2; s[z] += (this.to[i] - s[z]) * (1 - Math.exp(-dt * (this.to[i] > s[z] ? 3.6 : 1.8))); if (s[z] < 0.002 && this.to[i] === 0) s[z] = 0; s[z + 1] += dt; } this.gr.y += (this.messTo - this.gr.y) * (1 - Math.exp(-dt * 2)); void this.freshTo; });
  }
  swell(i: number, x: number, z: number, k: number): void { const s = this.sw, o = i * 4; if (k > 0 && s[o + 2] < 0.01) s[o + 3] = 0; if (k > 0) { s[o] = x; s[o + 1] = z; } this.to[i] = k; }
  steps(k: number): void { this.messTo = k; }
  /** 0 .. 1: the rake draws the lines again, from left to right. */
  set fresh(k: number) { this.gr.x = k; }
}

// ---------------------------------------------------------------- old stones, boards
/** An old stone: upright, a little askew, moss on its head (as on the ferry). The sign goes on its face: at + [0, 0.56 h, 0.21 h]. */
export function oldStone(g: Geo, at: V3, h: number, seed: number, word: number, lean = 0.05, yaw = 0): void {
  const w = h * 0.70, d = h * 0.30;
  g.group(() => { g.plate([[-w * 0.46, -0.4], [w * 0.48, -0.4], [w * 0.50, h * 0.55], [w * 0.38, h * 0.90], [w * 0.05, h * 1.02], [-w * 0.32, h * 0.93], [-w * 0.49, h * 0.60]], d, { color: '#363b43', kind: 'stone', bevel: h * 0.05, line: 'use' }).cuts(5).noise(h * 0.030, 1.6 / h, seed).tint((x, y, z) => (y > h * 0.86 + 0.10 * h * noise2((x * 3) / h + seed, z * 4) ? P.moss : undefined)).shade(0.6, 1); g.plate([[-w * 0.38, h * 0.16], [w * 0.40, h * 0.16], [w * 0.41, h * 0.55], [w * 0.31, h * 0.82], [w * 0.04, h * 0.90], [-w * 0.27, h * 0.83], [-w * 0.41, h * 0.58]], 0.05, { color: INK.slate, kind: 'matte', bevel: 0.012, line: 'use' }).move(0, 0, d * 0.5 + 0.02); }, { word }).rotZ(lean).rotY(yaw).at(at);
}
/** The hen on the board: how somebody paints a hen who loves hens. */
function henPicture(g: Geo, x: number, y: number, z: number, s: number, dir: 1 | -1, body: string, word: number): void {
  const q = (pts: readonly V2[]): V3[] => { const o = pts.map(([a, b]): V3 => [x + a * s * dir, y + b * s, z]); return dir > 0 ? o : o.reverse(); }, b = { kind: 'skin' as const, word, line: 'thin' as const, double: true };
  g.poly(q([[-0.44, 0.34], [-0.36, 0.10], [-0.14, 0], [0.12, 0], [0.30, 0.10], [0.38, 0.30], [0.36, 0.56], [0.26, 0.66], [0.14, 0.58], [0.10, 0.42], [-0.10, 0.34], [-0.30, 0.44], [-0.42, 0.62], [-0.50, 0.52]]), { ...b, color: body });
  g.poly(q([[0.14, 0.62], [0.18, 0.76], [0.23, 0.68], [0.28, 0.78], [0.31, 0.67], [0.36, 0.60], [0.24, 0.64]]), { ...b, color: P.vermilion }); g.poly(q([[0.37, 0.50], [0.50, 0.45], [0.37, 0.41]]), { ...b, color: P.amber });
}

/** A feather on the ground. */
function feather(g: Geo, at: V3, L: number, yaw: number, col: string, word: number, tilt = 0): void { g.group(() => { g.poly([[-L * 0.5, 0, 0], [-L * 0.2, 0.015, L * 0.20], [L * 0.35, 0.02, L * 0.17], [L * 0.62, 0.02, 0], [L * 0.35, 0.02, -L * 0.15], [-L * 0.2, 0.015, -L * 0.17]], { double: true, kind: 'skin', color: col }); g.rod([-L * 0.72, 0.01, 0], [L * 0.5, 0.03, 0], 0.008, { sides: 3, color: '#d9cdb6', line: 'thin' }); }, { word, line: 'thin' }).rotZ(tilt).rotY(yaw).at(at); }
/** A fat cushion that leans back, stuffed with what the hens have lost: a few of them look out at a corner. The sign goes on its face. */
export const PILLOW = { w: 1.18, h: 1.02, lean: 0.80, face: 0.30 } as const;
function pillow(g: Geo, at: V3, word: number): void {
  const { w, h, lean } = PILLOW, D = 0.29, top = (a: number, b: number): number => D * Math.pow(Math.max(0, (1 - a ** 4) * (1 - b ** 4)), 0.55) * (0.72 + 0.28 * (1 - a * a) * (1 - b * b)), edge = (t: number): number => 1 - 0.11 * (1 - t * t); g.group(() => {
    for (const s of [1, -1]) g.sheet(14, 12, (u, v) => { const a = (s > 0 ? u : 1 - u) * 2 - 1, b = v * 2 - 1; return [a * w * 0.5 * edge(b), b * h * 0.5 * edge(a), s * top(a, b)]; }, { kind: 'cloth', color: s > 0 ? '#f6f1e4' : '#d9cfb8', line: 'bold' }).shade(0.70, 1);
    // a red seam all round, a tassel at every corner, and the creases a full cushion has there
    g.tube(curve(Array.from({ length: 40 }, (_, i): V3 => { const q = (i / 40) * 4, k = Math.floor(q), t = (q - k) * 2 - 1, [a, b] = [[t, 1], [1, -t], [-t, -1], [-1, t]][k]; return [a * w * 0.5 * edge(b), b * h * 0.5 * edge(a), 0]; }), 60, true), 0.022, { sides: 5, closed: true, kind: 'cloth', color: '#c8412c', line: 'thin' });
    for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) { g.sphere(0.052, { seg: 7, color: '#c8412c', kind: 'cloth', line: 'normal' }).move(x * w * 0.5, y * h * 0.5, 0); g.cone(0.050, 0.15, { sides: 6, color: '#c8412c', kind: 'cloth', line: 'normal' }).rotZ(-x * (Math.PI / 2 + y * -0.75)).move(x * w * 0.51, y * h * 0.51, 0);
      for (const [p, q] of [[0.80, 0.93], [0.93, 0.80]] as const) g.tube([0, 0.5, 1].map((t): V3 => { const a = x * (p - 0.26 * t), b = y * (q - 0.26 * t); return [a * w * 0.5 * edge(b), b * h * 0.5 * edge(a), top(a, b) + 0.008]; }), (t) => 0.012 * (1 - t * 0.8), { sides: 4, kind: 'ink', color: INK.sumi, line: 'thin' }); }
    for (const [x, y, L, q] of [[0.55, 0.40, 0.36, 0.75], [0.50, 0.50, 0.30, 1.25], [0.60, 0.27, 0.26, 0.25]] as const) feather(g, [x * w, y * h + 0.06, 0.05], L, 0.1, '#fffdf6', word, q);
  }, { word }).rotX(-lean).rotY(0.18).move(at[0], at[1] + 0.50, at[2]);
}
/** A sack of grain, tied with straw rope, a little spilled. */
function sack(g: Geo, at: V3, word: number): void {
  g.group(() => {
    g.lathe([[0, 0], [0.36, 0], [0.44, 0.10], [0.45, 0.38], [0.40, 0.66], [0.22, 0.80], [0.15, 0.86], [0.26, 1.02], [0.20, 1.04], [0, 0.98]], { sides: 14, kind: 'cloth', color: '#d6bf8d', crease: 60 }).scale(1, 1, 0.80).noise(0.035, 2.1, 5).tint((_x, y) => (y > 0.88 ? '#e4d2a6' : undefined)).shade(0.72, 1); g.lathe([[0.17, 0.80], [0.215, 0.835], [0.17, 0.87]], { sides: 12, kind: 'straw', color: P.straw, line: 'thin' }).scale(1, 1, 0.80);
  }, { word, line: 'normal' }).scale(0.82).rotZ(0.03).at(at);
  const r = rng(4); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.45 + r() * 0.62; g.ico(0.022, 0, { color: r.pick(['#e6c25a', '#d8a94a', '#f0d88a']), word, line: 'thin' }).move(at[0] + Math.cos(a) * d * 1.15, at[1] + 0.05, at[2] + 0.12 + Math.abs(Math.sin(a)) * d * 0.62); }
}

// ---------------------------------------------------------------- everything
export interface Garden { gravel: Gravel; front: Mesh; leaves: readonly [Mesh, Mesh]; lantern: Mesh; solids: Mesh[]; /** the two lanterns outside: out of sight, they must not shine */ gateLights: readonly Light[]; /** where the name of the place stands on them, seen from the front wall */ gateFaces: readonly V3[]; /** middle of the board on the henhouse */ board: V3; shelf: readonly V3[]; leafAt: readonly [V3, V3] }

export async function buildGarden(ctx: SceneCtx, W: { gate: number; niwa: number; tori: number; hen: number; light: number }): Promise<Garden> {
  const solids: Mesh[] = [], r = rng(11);
  // ---- the ground: moss, a path of stepping stones, sand along the street
  const g = ctx.geo(20);
  { const nx = 58, nz = 54, X0 = -17, X1 = 12.4, Z0 = -9.4, Z1 = 17; const s = g.begin({ kind: 'ground', color: '#7fa67c', word: W.niwa, line: 'thin' }), rows: number[][] = [];
    for (let k = 0; k <= nz; k++) { const z = Z0 + ((Z1 - Z0) * k) / nz; rows.push(Array.from({ length: nx + 1 }, (_, i) => { const x = X0 + ((X1 - X0) * i) / nx; return g.v(x, land(x, z), z, x, z); })); } for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) g.q(rows[k + 1][i], rows[k + 1][i + 1], rows[k][i + 1], rows[k][i]);
    g.end(s).tint((x, y, z) => { const n = fbm2(x * 0.6, z * 0.6, 3, 8); if (z > 8.9) return mix('#d9cdb0', '#a9bf8a', smoothstep(0.1, 0.5, n + (z > 14.4 ? 0.4 : 0))); if (y < G - 0.25) return '#8a8f7c'; return mix(mix('#7fa67c', '#a7bb7f', smoothstep(-0.2, 0.5, n)), '#5f8f74', smoothstep(0.1, 0.6, -n)); }).shade(0.7, 1); }
  // the street outside belongs to the gate, not to the garden
  for (let i = 0; i < g.nv; i++) if (g.pos[i * 3 + 2] > 9.3) g.aux[i * 4] = (g.aux[i * 4] & 0xc0) | W.gate;
  const stones = (list: readonly (readonly [number, number, number, number])[], word: number) => { for (const [x, z, a, b] of list) g.group(() => { g.lathe([[0, -0.05], [1.0, -0.05], [1.02, 0.03], [0.90, 0.075], [0, 0.085]], { sides: 11, crease: 60, kind: 'stone', color: r.pick(['#aab3b4', '#98a4aa', '#b7bbb2']) }).scale(a, 1, b).noise(0.05, 1.5, x * 7).rotY(x * 3); }, { word, line: 'normal' }).move(x, land(x, z), z); };
  stones([[-4.7, 7.9, 0.62, 0.42], [-4.0, 6.75, 0.60, 0.40], [-2.75, 6.1, 0.66, 0.42], [-1.35, 6.25, 0.55, 0.38], [-0.1, 5.9, 0.64, 0.43], [1.3, 6.2, 0.56, 0.38], [2.6, 5.85, 0.66, 0.42], [4.0, 6.15, 0.58, 0.40], [5.35, 5.8, 0.62, 0.42], [6.7, 5.4, 0.56, 0.40], [7.7, 4.35, 0.60, 0.42], [8.2, 3.0, 0.52, 0.40], [8.75, 1.8, 0.62, 0.44], [-6.1, 6.0, 0.58, 0.40], [-7.3, 5.2, 0.55, 0.40], [-7.9, 3.9, 0.52, 0.38]], W.niwa);
  stones([[-4.75, 10.2, 0.62, 0.40], [-4.45, 11.3, 0.60, 0.40], [-4.95, 12.45, 0.66, 0.42], [-4.6, 13.6, 0.6, 0.4]], W.gate);
  // the kerb of the gravel: small round stones, half in the moss
  { const x0 = -6.7, x1 = 6.3, z0 = -6.85, z1 = 4.5, R = 1.6, pts: V2[] = []; for (const [cx, cz, a0] of [[x1 - R, z1 - R, 0], [x0 + R, z1 - R, 1], [x0 + R, z0 + R, 2], [x1 - R, z0 + R, 3]] as const) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * (Math.PI / 2); pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
    const line = curve(pts.map(([x, z]): V3 => [x, 0, z]), 116, true); for (let i = 0; i < line.length - 1; i++) { const [x, , z] = line[i], q = 0.15 + 0.07 * r(); g.ico(q, 1, { kind: 'stone', color: r.pick(['#8f9aa3', '#a7afb0', '#7d8b96']), word: W.niwa, line: 'normal' }).scale(1.15, 0.72, 0.95).rotY(r() * 6).move(x + r.range(-0.03, 0.03), G + 0.05, z + r.range(-0.03, 0.03)); } }
  await ctx.breathe();
  solids.push(ctx.add(g)); const gravel = new Gravel(ctx, W.niwa); await ctx.breathe();

  // ---- plants and rocks
  const n = new Nature(ctx, { seed: 21, word: W.niwa, season: 'summer', ground: land });
  n.pine([AT.pine[0], G - 0.05, AT.pine[2]], { h: 7.0, lean: 0.10, arm: 0.36, boughs: 7, age: 0.85, seed: 7 }); await ctx.breathe();
  for (const [i, [x, z, q]] of AT.rocks.entries()) { n.rock([x, G - 0.12 * q, z], { r: q * 0.92, seed: 60 + i, yaw: i * 1.7, moss: 0.55, form: i === 0 ? 'stand' : 'boulder' }); await ctx.breathe(); }
  n.rock([AT.gama[0], G - 0.16, AT.gama[2]], { r: 1.05, form: 'slab', seed: 71, moss: 0.15, color: '#8d979d' });
  for (let i = 0; i < 24; i++) { const back = i < 15, x = back ? -9.8 + i * 1.42 + r.range(-0.3, 0.3) : shoreX(-7 + (i - 15) * 1.75) + r.range(-0.15, 0.25), z = back ? shoreZ(x) - r.range(0.0, 0.35) : -7 + (i - 15) * 1.75; if (Math.abs(z - 1.6) < 0.9 && !back) continue; const q = r.range(0.34, 0.72); n.rock([x, -0.08, z], { r: q, seed: 80 + i, moss: 0.4 }); if (i % 4 === 3) await ctx.breathe(); }
  for (const [x, z, h] of [[9.9, 6.9, 1.5], [10.3, 6.0, 1.25], [10.0, -5.9, 1.4], [-9.7, -7.2, 1.3], [3.9, -7.7, 1.15]] as const) n.reeds([x, 0.12, z], { h, count: 13, w: 1.1 });
  for (const [x, z] of [[-9.1, 5.6], [-7.0, -5.2], [-9.4, 0.4], [6.9, 6.9], [2.2, 7.1], [-2.0, 7.0], [8.7, -6.7], [6.6, 0.2], [9.8, 0.0], [-7.2, 7.4]] as const) n.tuft([x, z], { h: r.range(0.30, 0.55), seed: Math.round(x * 9 + z) });
  await ctx.breathe();
  // clipped bushes, like clouds that have sat down
  for (const [x, z, q] of [[-9.7, -5.7, 1.15], [-6.6, -6.95, 0.80], [-4.9, -7.15, 0.62], [5.0, -7.0, 0.70], [10.2, -6.6, 0.95], [-9.9, 6.8, 0.75]] as const) n.g.group(() => { for (const [a, b, c, k] of [[0, 0, 0, 1], [0.72, -0.12, 0.1, 0.66], [-0.70, -0.16, -0.05, 0.62]] as const) n.g.ico(q * k, 2, { kind: 'foliage', color: '#4f8a6c' }).scale(1.15, 0.74, 0.95).noise(0.07 * q, 2.4 / q, x * 3 + a).move(a * q, q * 0.42 + b * q, c * q); }, { word: W.niwa, oneId: true }).gradient('#2f6656', '#7fb083').shade(0.5, 1).move(x, G - 0.1, z);
  await ctx.breathe();
  const planted = n.done(); if (planted.solid) solids.push(planted.solid); await ctx.breathe();

  // ---- built things inside
  const b = ctx.geo(22);
  fence(b, { path: [[-10.2, -7.35], [-3, -7.45], [4, -7.42], [10.3, -7.2]], height: 0.98, style: 'bamboo', word: W.niwa, pal, ground: land, line: 'thin' });
  { const h = place(henhouse(b, { word: W.hen, pal }), AT.house, -0.10, 1.72); void h;
    // its board, on the ridge: にわとりの いえ, and the two of them, painted long ago
    const [x, y, z] = AT.house; b.group(() => { b.box(4.05, 0.74, 0.09, { kind: 'paper', color: '#f6e9c8', bevel: 0.02, line: 'normal' }); for (const s of [-1, 1]) b.beam([s * 1.6, -0.75, -0.06], [s * 1.6, 0.86, -0.06], 0.11, 0.09, { kind: 'wood', color: '#7a5a42' }); for (const q of [0, 0.70]) b.box(4.1, 0.05, 0.12, { kind: 'wood', color: '#7a5a42', line: 'thin' }).move(0, q, 0); henPicture(b, -1.62, 0.115, 0.058, 0.62, 1, '#fffdf4', W.hen); henPicture(b, 1.44, 0.115, 0.058, 0.62, -1, '#b0683a', W.hen); }, { word: W.hen }).rotZ(-0.012).rotY(-0.10).move(x - 0.05, y + 3.18, z + 0.42); }
  // a light over the two nests: it burns as soon as somebody lives there
  { const p: V3 = [6.45, G + 2.62, -3.72]; b.rod([p[0], p[1] + 0.12, -5.1], [p[0], p[1] + 0.12, p[2] - 0.05], 0.035, { sides: 5, kind: 'wood', color: '#7a5a42', word: W.hen }); const l = place(paperLantern(b, { r: 0.21, shape: 'tall', word: W.hen, lit: true, cord: 0.1, pal }), p); for (const h of l.lights) ctx.light([h.at[0], h.at[1], h.at[2] + 0.15], { r: 2.1, word: W.hen }); }
  for (const p of [AT.nest1, AT.nest2]) place(nest(b, { word: W.hen, r: 0.74, seed: p[0] }), p, 0.3);
  for (const [p, dx] of [[AT.nest1, -0.98], [AT.nest2, -1.0]] as const) b.group(() => { b.plate([[-0.30, -0.2], [0.30, -0.2], [0.31, 0.52], [0.20, 0.72], [-0.18, 0.74], [-0.31, 0.55]], 0.20, { kind: 'matte', color: INK.slate, bevel: 0.035 }).noise(0.012, 3, p[0]); }, { word: W.hen }).rotY(0.12).move(p[0] + dx, G, p[2] + 0.42);
  oldStone(b, AT.stoneNiwa, 1.72, 4, W.niwa, 0.05, 0.10); oldStone(b, AT.stoneWa, 1.50, 7, W.tori, -0.05, -0.02); oldStone(b, AT.stoneTori, 1.58, 11, W.tori, 0.04, -0.14);
  // feathers all round the second one
  for (let i = 0; i < 15; i++) { const a = r() * TAU, d = r.range(0.55, 1.45), x = AT.stoneWa[0] + Math.cos(a) * d * 1.2, z = AT.stoneWa[2] + 0.35 + Math.sin(a) * d * 0.8, L = r.range(0.16, 0.30), w = r() * 6; feather(b, [x, land(x, z) + 0.03, z], L, w, i % 4 ? '#f6f2e8' : '#b98a5e', W.tori); }
  // 羽 and 鳥 once more, on things one can use: a pillow where he always falls, and a sack beside the henhouse
  pillow(b, AT.pillow, W.tori); for (const [dx, dz, L, w] of [[0.95, 0.30, 0.24, 0.6], [-0.72, 0.42, 0.20, 2.1], [0.35, 0.62, 0.22, 4.0]] as const) feather(b, [AT.pillow[0] + dx, G + 0.03, AT.pillow[2] + dz], L, w, '#f6f2e8', W.tori); sack(b, AT.sack, W.tori); ctx.nav.block({ x: AT.pillow[0], z: AT.pillow[2], r: 0.55 });
  { const [x, y, z] = AT.pole; b.cyl(0.10, 0.075, 5.15, { sides: 9, rings: 5, kind: 'wood', color: '#a9bf6a', word: W.niwa }).bend(0.05, 0).move(x, y - 0.1, z); for (let i = 1; i < 6; i++) b.cyl(0.108, 0.108, 0.035, { sides: 9, kind: 'wood', color: '#7e9a4e', word: W.niwa, line: 'thin' }).move(x, y - 0.1 + i * 0.86, z); b.beam([x + 0.02, y, z - 0.9], [x, y + 1.9, z - 0.05], 0.07, 0.07, { kind: 'wood', color: '#7e9a4e', word: W.niwa }); }
  { const l = place(stoneLantern(b, { kind: 'yukimi', height: 1.45, word: W.niwa, pal }), AT.yukimi, 0.3); for (const q of l.lights) ctx.light(q.at, { r: 1.9, word: W.niwa }); for (const q of l.block) ctx.nav.block(q); }
  solids.push(ctx.add(b)); await ctx.breathe();
  // the big lantern over the garden: は
  const la = ctx.geo(23); place(paperLantern(la, { r: 0.62, word: W.light, lit: false, color: '#ffb650', cord: 0.35, pal, line: 'bold' }), [0, 0, 0]); const lantern = ctx.prop(la, { shadow: false }); lantern.position.set(AT.lantern[0], AT.lantern[1] + 1.7, AT.lantern[2]); lantern.name = 'big lantern';

  // ---- the front wall. It is one piece: once she is inside, it folds away like the page of a picture book
  const f = ctx.geo(24), gx = AT.gate[0], O: V3 = [0, 0, 0]; void O;
  tiledWall(f, { path: [[-17.5, 9], [gx - 1.55, 9]], height: 1.72, word: W.gate, pal }); tiledWall(f, { path: [[gx + 1.55, 9], [9.8, 9]], height: 1.72, word: W.gate, pal });
  const gate = place(gardenGate(f, { width: 2.7, height: 2.62, cover: 'bark', word: W.gate, pal }), [gx, 0, 9]);
  for (const s of [AT.signA, AT.signB]) { f.cyl(0.095, 0.07, s[1] - G + 0.35, { sides: 9, rings: 4, kind: 'wood', color: '#a9bf6a', word: W.gate }).bend(s[0] < 0 ? -0.03 : 0.03, 0).move(s[0] + (s[0] < 0 ? -0.25 : 0.25), 0, s[2] - 0.12); for (let i = 1; i < 5; i++) f.cyl(0.102, 0.102, 0.03, { sides: 9, kind: 'wood', color: '#7e9a4e', word: W.gate, line: 'thin' }).move(s[0] + (s[0] < 0 ? -0.25 : 0.25), i * 0.95, s[2] - 0.12); }
  const gateLights: Light[] = [], gateFaces: V3[] = [];
  { const q = place(shoeShelf(f, { word: W.gate, pal }), [AT.shelf[0], 0, AT.shelf[2]], 0, 1.15); const slots = Array.from({ length: 9 }, (_, i): V3 => { const p = q.at['s' + i]; return [p[0], p[1] + G, p[2]]; });
    place(rack(f, { width: 3.5, height: 1.95, word: W.gate, pal }), [AT.rack[0], 0, AT.rack[2]]);
    for (const x of [gx - 2.25, gx + 2.25]) { const l = place(paperLantern(f, { r: 0.30, shape: 'tall', word: CH_ALWAYS, lit: true, cord: 0.1, pal }), [x, 2.12, 9.46]), q2 = l.faces.front.at; gateFaces.push([q2[0], q2[1], q2[2] - 9 + 0.02]); for (const h of l.lights) gateLights.push(ctx.light([h.at[0], h.at[1] + G, h.at[2]], { r: 1.9, word: CH_ALWAYS /* two lights at a gate: the first thing one sees of the place */ })); f.beam([x, 1.62, 9.18], [x, 2.05, 9.42], 0.05, 0.05, { kind: 'wood', color: '#5f3d2c', word: W.gate }); }
    f.all().move(0, 0, -9); const front = ctx.prop(f, { material: ctx.own(worldMaterial({ surface: /* glsl */ `
    // the plaster without a colour: one calm wash, a little darker under the tiles, no torn spots of light on it. Whoever stands in front of it is the picture
    if (kind == 0) { float open_ = vRev.w - distance(W, vRev.xyz) > 0. ? abs(vRevX.x) : 0., blank = 1. - smoothstep(.25, .9, open_); N = normalize(mix(N, normalize(vec3(-uSun.x, -.05, -uSun.z)), blank * .92)); ao = mix(ao, 1.80 - .75 * exp(-max(${(G + 1.72).toFixed(2)} - W.y, 0.) * 2.6), blank); }` })) }); front.position.set(0, G, 9); front.name = 'front wall'; await ctx.breathe();
    const hinge = (s: 1 | -1): Mesh => { const q2 = ctx.geo(25 + s); gateLeaf(q2, { width: 1.27, height: 2.02, side: s, word: W.gate, pal }); const m = ctx.prop(q2); m.position.set(gate.at[s > 0 ? 'hingeL' : 'hingeR'][0], G + 0.1, 9.02); m.name = `gate leaf ${s}`; return m; };
    const leaves = [hinge(1), hinge(-1)] as const; await ctx.breathe();
    return { gravel, front, leaves, lantern, solids, gateLights, gateFaces, board: [AT.house[0] - 0.05, G + 3.18 + 0.36, AT.house[2] + 0.50], shelf: slots, leafAt: [[gx - 1.25, G + 0.1, 9], [gx + 1.25, G + 0.1, 9]] }; }
}
void INK; void CH_ALWAYS; void circle;
