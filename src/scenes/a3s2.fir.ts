/**
 * III-2: the fir that has waited in a locked shop. It stands up through the roof in one second; then the snow of a hundred winters comes down.
 * Nine metres, thirteen skirts of boughs, everything about it wide at the foot: the same tree that will stand on the market square.
 */
import { Euler, Matrix4, Quaternion, Sphere, Vector3, type InstancedMesh, type Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { perStage } from '../kit/shine';
import { Nature } from '../kit/nature';
import { clamp, curve, Geo, lerp, rng, smoothstep, TAU, type V3 } from '../kit/geo';
import { C, P, UP } from './a3s2.plan';

/** Number of the kind 'foliage' in a mesh. */
const FOLIAGE = 1;
const H = P.firH, R = 2.75, Y0 = 1.0;
const skirt = (y: number): number => { const t = clamp((y - Y0) / (H - Y0), 0, 1); return R * Math.pow(1 - t, 0.92) * (1 + 0.05 * Math.sin(t * 34)) + 0.06; };

/** Everything green faces away from the trunk: so the light falls on the tree as on one body, and snow lies only where it was put (the engine lays
 *  it on whatever looks up, and boughs look up). */
function round(m: Mesh): void {
  const g = m.geometry, p = g.getAttribute('position').array, a = g.getAttribute('aux').array, n = g.getAttribute('normal').array as Float32Array;
  for (let v = 0; v < p.length / 3; v++) {
    if (a[v * 4 + 2] !== FOLIAGE) continue; const x = p[v * 3] - P.fir[0], z = p[v * 3 + 2] - P.fir[2], r = Math.sqrt(x * x + z * z) || 1, k = 0.78, i = v * 3;
    const nx = n[i] * (1 - k) + (x / r) * k, ny = Math.abs(n[i + 1]) * (1 - k) + 0.30 * k, nz = n[i + 2] * (1 - k) + (z / r) * k, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l;
  }
}
/** Returns grow(0..1). */
export async function fir(ctx: SceneCtx): Promise<(k: number) => void> {
  const n = new Nature(ctx, { word: C.fir, season: 'winter' }), g = n.g, r = rng(41);
  // twelve skirts, and half steps between the upper ones: they are short up there and would show the trunk
  const tiers = 12, ks: number[] = []; for (let i = 0; i < tiers; i++) { ks.push(i / (tiers - 1)); if (i > 6 && i < tiers - 1) ks.push((i + 0.5) / (tiers - 1)); }
  // in three pieces, each short enough not to be felt while the place is being built
  for (const [from, to] of [[0, 4], [4, 8], [8, ks.length]] as const) { n.stand(P.fir, { word: C.fir, seed: 9 }, () => {
    if (!from) g.tube(curve([[0, 0.0, 0], [0.05, 2, 0], [0.02, 6, 0], [0, H - 0.4, 0]], 10), (t) => lerp(0.32, 0.05, t), { sides: 8, color: '#5a3a2c', kind: 'wood' });
    for (let i = from; i < to; i++) {
      const k = ks[i], y = lerp(Y0 + 0.55, H - 0.95, 1 - Math.pow(1 - k, 1.12)), len = skirt(y - 0.35), m = Math.max(5, Math.round(lerp(14, 6, k))), id = g.newId();
      for (let j = 0; j < m; j++) {
        const a = ((j + (i % 2) * 0.5 + r.range(-0.16, 0.16)) / m) * TAU, front = Math.cos(a) > -0.3; if (!front && j % 2) continue; const l = len * r.range(0.9, 1.1), w = (TAU * len) / m * r.range(1.15, 1.4) + 0.12, droop = lerp(0.62, 0.30, k) * l, lift = r.range(0, 0.1);
        const pt = (u: number, v: number): V3 => { const s = u * 2 - 1, shape = Math.sin(Math.min(1, v * 1.05 + 0.10) * Math.PI * 0.62) * (1 - 0.35 * smoothstep(0.72, 1, v)), jag = v > 0.9 ? Math.abs(Math.sin(u * 13 + j * 3)) * 0.10 * l : 0; return [s * w * 0.5 * shape, lift * v * 2 - droop * v * v - s * s * w * 0.17 * shape, l * (0.05 + 0.95 * v) - Math.abs(s) * l * 0.10 * v + jag]; };
        g.sheet(front ? 6 : 3, front ? 5 : 2, pt, { double: true, id: id + (j & 3), color: '#2c6b52', kind: 'foliage', sway: 0.04 }).gradient('#1b4a3a', r.pick(['#3a8a68', '#43976f', '#327d60']), 'z', 0.1, 1).shade(0.45, 1, 'z').rotY(a).move(0, y + r.range(-0.07, 0.07), 0);
        if (!front) continue; const co = Math.cos(a), si = Math.sin(a), at = (u: number, v: number, up = 0.02): V3 => { const p = pt(u, v); return [p[0] * co + p[2] * si, y + p[1] + up, -p[0] * si + p[2] * co]; };
        for (let q = 0; q < (k > 0.75 ? 3 : 5); q++) { const u = (q + r()) / 5, v = r.range(0.62, 1.0); n.needle.add(at(u, v), r.range(0.2, 0.34) * lerp(1, 0.7, k), { shape: 'needles', rot: Math.PI + (si * 0.7 + (u - 0.5) * co) * 0.9 + r.bell() * 0.3, color: '#1f5140', shade: r.range(0.45, 0.95), normal: [si, 0.2, co], sway: 0.05, word: C.fir }); }
        // the snow that did not fall off
        if ((j * 2 + i) % 5 < 2) g.sheet(6, 5, (u, v) => { const uu = 0.5 + (u - 0.5) * 0.74 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * v)), 0.7) + 0.05 * Math.sin(j * 5 + v * 4), p = pt(uu, 0.30 + 0.50 * v + 0.05 * Math.sin(u * 9 + j) * v); return [p[0], p[1] + 0.035 + 0.10 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)), p[2]]; }, { double: true, id: id + 8 + (j & 1), color: '#f7f8f4', kind: 'snow', sway: 0.04, line: 'thin' }).rotY(a).move(0, y + 0.01, 0);
        if (j % 2 === 0) n.ink.line([at(0.5, 0.25, 0.05), at(0.5 + r.bell() * 0.06, 0.6, 0.05), at(0.5 + r.bell() * 0.1, 0.96, 0.05)], 0.05, { dark: 0.6, dry: 0.7, taper0: 0.15, taper1: 0.6, word: C.fir });
      }
    }
    if (to === ks.length) g.cone(0.13, 0.9, { sides: 7, color: '#2a6a56', kind: 'foliage' }).move(0, H - 0.95, 0);
  }); await ctx.breathe(); }
  const p = n.done({ grow: [P.fir[0], P.fir[1] - 0.4, P.fir[2]] }); round(p.solid!); p.grow(0); return p.grow;
}

const m4 = new Matrix4(), q4 = new Quaternion(), e4 = new Euler(), p4 = new Vector3(), s4 = new Vector3();
/** Lumps of snow that were on a roof a moment ago. */
export class Lumps {
  private readonly mesh: InstancedMesh; private readonly n = 34; private t = -1; private readonly a: { x: number; z: number; vx: number; vz: number; vy: number; s: number; w: number; down: number; y0: number }[] = [];
  /** One of them has landed. */ landed: (x: number, y: number, z: number, n: number) => void = () => { /* silent */ };
  private readonly hit = new Uint8Array(40);
  constructor(ctx: SceneCtx) {
    const g = new Geo(91), r = rng(8); g.ico(0.3, 2, { color: '#f7f8f4', kind: 'snow', word: C.ground, line: 'normal' }).noise(0.12, 2.4).scale(1.1, 0.8, 1); this.mesh = ctx.instances(g, Array.from({ length: this.n }, () => ({ at: [0, -60, 0] as V3 })), { shadow: false, material: ctx.own(perStage(worldMaterial({ inst: true, head: '//LUMP', frag: 'C = shine(mix(vec3(1., .74, .46), vec3(.84, .90, 1.), smoothstep(-.7, .5, N.y)) * (.80 + .2 * nf.g), N, W); tone *= .5;' }), '//LUMP', '', '')) }); this.mesh.frustumCulled = false; this.mesh.boundingSphere = new Sphere(new Vector3(), 1e4); this.mesh.visible = false;
    for (let i = 0; i < this.n; i++) { const a = r.range(-1.45, 1.45), v = r.range(1.2, 5.2); this.a.push({ x: P.fir[0] + r.range(-1.4, 1.4), z: P.rest[2] - r.range(0.2, 1.6), vx: Math.sin(a) * v * 1.35, vz: Math.max(0.4, Math.cos(a) * v), vy: r.range(6.5, 12.5), s: r.range(0.4, 1.25), w: r.range(-6, 6), down: 0, y0: UP + 4 }); }
  }
  go(): void { this.t = 0; this.mesh.visible = true; this.hit.fill(0); }
  update(dt: number): void {
    if (this.t < 0) return; this.t += dt; const t = this.t;
    for (let i = 0; i < this.n; i++) { const o = this.a[i], T = (o.vy + Math.sqrt(o.vy * o.vy + 4 * 4.6 * (o.y0 - UP))) / (2 * 4.6), u = Math.min(t, T), y = Math.max(UP + 0.04, o.y0 + o.vy * u - 4.6 * u * u), x = o.x + o.vx * u, z = o.z + o.vz * u, fade = 1 - smoothstep(T + 0.5, T + 3.5, t); if (t >= T && !this.hit[i]) { this.hit[i] = 1; this.landed(x, UP, z, i); } q4.setFromEuler(e4.set(u * o.w, u * o.w * 0.7, 0)); m4.compose(p4.set(x, y, z), q4, t >= T ? s4.set(o.s * 1.25 * fade + 1e-4, o.s * 0.55 * fade + 1e-4, o.s * 1.25 * fade + 1e-4) : s4.setScalar(o.s)); m4.toArray(this.mesh.instanceMatrix.array, i * 16); }
    this.mesh.instanceMatrix.needsUpdate = true; if (t > 7) { this.t = -1; this.mesh.visible = false; }
  }
}
