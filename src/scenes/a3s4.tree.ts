/**
 * III-4, the great fir: eleven skirts of heavy boughs with old snow on them, a spiral of about 380 bulbs that lights from the star down to the snow,
 * the garland メリークリスマス as eight lamps, a gold star.
 */
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { clamp, curve, type Geo, lerp, noise2, rng, smoothstep, TAU, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { C, P } from './a3s4.plan';
import { G, perStage, type Lamp, type LampLetters, type Lights } from './a3s4.lamps';

const H = P.treeH, R = P.treeR, Y0 = 0.95;
/** Radius of the outline at height y (above the ground). */
export const skirt = (y: number): number => { const t = clamp((y - Y0) / (H - Y0), 0, 1); return R * Math.pow(1 - t, 0.92) * (1 + 0.05 * Math.sin(t * 34)) + 0.06; };
const TURNS = 11.5;
/** Point on the spiral of lamps, t = 0 under the star .. 1 at the foot: the light pours down. */
export function spiral(t: number, out = 0.1): V3 {
  const u = 1 - Math.pow(t, 0.62), y = lerp(Y0 + 0.12, H - 0.75, u), a = u * TAU * TURNS * (0.62 + 0.38 * u) + 1.2, r = skirt(y) + out;
  return [P.tree[0] + Math.sin(a) * r, y - 0.05 * Math.sin(a * 3), P.tree[2] + Math.cos(a) * r];
}

export class Fir {
  readonly garland: Lamp[] = [];
  /** How warm the boughs are, and up to which height the lamps burn. */
  readonly u = { uFir: { value: new Float32Array([0, 0]) } };
  constructor(readonly ctx: SceneCtx) {}
  /** The light has run down this far (0 = only the star, 1 = to the snow); `k` = strength. */
  warm(run: number, k = 1): void { this.u.uFir.value[0] = k; this.u.uFir.value[1] = spiral(Math.max(0, Math.min(1, run)))[1] - 0.25; }

  async build(L: Lights, letters: LampLetters, s: Geo): Promise<void> {
    L.pops[G.tree] = 130;
    const { ctx } = this, n = new Nature(ctx, { word: C.tree, season: 'winter' }), g = n.g, r = rng(41);
    const tiers = 13; for (let from = 0; from < tiers; from += 3) { n.stand(P.tree, { word: C.tree, seed: 9 + from }, () => { // a few skirts at a time, so that the ink of the scene change keeps moving
      if (from === 0) g.tube(curve([[0, 0.2, 0], [0.05, 2, 0], [0.02, 6, 0], [0, H - 0.4, 0]], 10), (t) => lerp(0.34, 0.05, t), { sides: 9, color: '#5a3a2c', kind: 'wood' });
      for (let i = from; i < Math.min(tiers, from + 3); i++) {
        const k = i / (tiers - 1), y = lerp(Y0 + 0.55, H - 0.95, 1 - Math.pow(1 - k, 1.12)), rr = skirt(y - 0.35), len = rr * 1.0, m = Math.max(5, Math.round(lerp(15, 6, k))), id = g.newId();
        for (let j = 0; j < m; j++) {
          const a = ((j + (i % 2) * 0.5 + r.range(-0.16, 0.16)) / m) * TAU, l = len * r.range(0.9, 1.1), w = (TAU * rr) / m * r.range(1.15, 1.4) + 0.12, droop = lerp(0.62, 0.30, k) * l, lift = r.range(0.0, 0.10), front = Math.cos(a) > -0.35;
          const pt = (u: number, v: number): V3 => {
            const s = u * 2 - 1, shape = Math.sin(Math.min(1, v * 1.05 + 0.10) * Math.PI * 0.62) * (1 - 0.35 * smoothstep(0.72, 1, v)), jag = v > 0.9 ? Math.abs(Math.sin(u * 13 + j * 3)) * 0.10 * l : 0;
            const x = s * w * 0.5 * shape, d = l * (0.05 + 0.95 * v) - Math.abs(s) * l * 0.10 * v + jag, yy = lift * v * 2 - droop * v * v - s * s * w * 0.17 * shape;
            return [x, yy, d];
          };
          g.sheet(front ? 7 : 4, front ? 5 : 3, pt, { double: true, id: id + (j & 3), color: '#1f5145', kind: 'foliage', sway: 0.04 }).gradient('#143830', r.pick(['#24604f', '#2a6a56', '#1f5a4c']), 'z', 0.1, 1).shade(0.35, 1, 'z').rotY(a).move(0, y + r.range(-0.07, 0.07), 0);
          if (!front) continue;
          // needles: ink bursts along the edge, and a few long strokes down the bough
          const co = Math.cos(a), si = Math.sin(a), at = (u: number, v: number, up = 0.02): V3 => { const p = pt(u, v); return [p[0] * co + p[2] * si, y + p[1] + up, -p[0] * si + p[2] * co]; };
          for (let q = 0; q < (k > 0.75 ? 5 : 8); q++) { const u = (q + r()) / 8, v = r.range(0.93, 1.02); n.needle.add(at(u, v, -0.01), r.range(0.13, 0.21) * lerp(1, 0.75, k), { shape: 'needles', rot: Math.PI + (si * 0.7 + (u - 0.5) * co) * 0.9 + r.bell() * 0.25, color: r.pick(['#1f5143', '#1a4538', '#265e4d']), shade: r.range(0.5, 0.95), normal: [si, 0.2, co], sway: 0.05, word: C.tree }); }
          if (j % 2 === 0) n.ink.line([at(0.5, 0.20, 0.03), at(0.5 + r.bell() * 0.06, 0.38, 0.03), at(0.5 + r.bell() * 0.1, 0.56, 0.03)], 0.03, { dark: 0.5, dry: 0.8, taper0: 0.2, taper1: 0.7, word: C.tree });
        }
      }
      if (from + 3 >= tiers) g.cone(0.13, 0.9, { sides: 7, color: '#2a6a56', kind: 'foliage' }).move(0, H - 0.95, 0);
    }); await ctx.breathe(); }
    const mat = perStage(worldMaterial({ uniforms: this.u, head: '//FIR', surface: 'vec3 own = C;', frag: FIR }), '//FIR', '', 'uniform float uFir[2];');
    ctx.add(g, { material: ctx.own(mat) }); n.needle.mesh(ctx); n.ink.mesh(ctx);
    await ctx.breathe();

    // the bulbs
    const N = 380, hues = ['#ffcf7a', '#ffcf7a', '#ffd98c', '#ffb455', '#ff9e63', '#ffe6b0'];
    for (let i = 0; i < N; i++) { const t = i / (N - 1), p = spiral(t, 0.10 + 0.05 * Math.sin(i * 2.1)); if (p[2] < P.tree[2] - skirt(p[1]) * 0.45) continue; L.bulb(p, G.tree, { t: Math.max(0.0005, t), color: hues[(i * 7) % hues.length], size: lerp(0.062, 0.085, t) * (i % 5 === 0 ? 1.25 : 1), glow: 0.40, word: C.tree }); }

    // one bulb. And one more: these two come on by themselves, long before the others
    L.bulb(spiral(0.0002, 0.22), G.ember, { t: 0.02, color: '#ffe6b0', size: 0.13, glow: 1.05, word: C.tree }); { const p = spiral(0.012, 0.22); L.bulb([P.tree[0] + 0.34, p[1], P.tree[2] + 0.5], G.ember, { t: 0.6, color: '#ffd07a', size: 0.12, glow: 0.95, word: C.tree }); }

    // the garland, two rings across the front, read from the top: メリー, then クリスマス
    for (const [text, y0, y1, a0, a1, size] of [['メリー', 6.35, 6.0, -0.72, 0.62, 0.86], ['クリスマス', 3.55, 3.0, -0.88, 0.84, 0.94]] as const) {
      const cs = [...text], at = (k: number, out: number, up: number): V3 => { const a = lerp(a0, a1, k), y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * 0.34 + up, rr = skirt(y) + out; return [P.tree[0] + Math.sin(a) * rr, y, P.tree[2] + Math.cos(a) * rr]; };
      cs.forEach((c, i) => { const k = i / (cs.length - 1); this.garland.push(letters.add(c, { at: at(k, 0.36, 0), yaw: lerp(a0, a1, k) * 0.55, size, word: C.tree, color: i % 2 ? '#ffb24d' : '#ff8f5a' })); });
      const rope: V3[] = []; for (let i = -4; i <= 34; i++) { const k = i / 30; rope.push(at(k, 0.27, 0.5 - 0.16 * Math.sin(((k * (cs.length - 1)) % 1 + 1) % 1 * Math.PI))); }
      s.tube(rope, 0.028, { sides: 4, color: '#3d3f4a', word: C.tree, line: 'thin' });
    }

    // the star: five points, a little fat, gold leaf
    const o: V3[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, q = i % 2 ? 0.29 : 0.68; o.push([Math.sin(a) * q, Math.cos(a) * q, 0]); }
    const w = L.paper;
    w.paint({ word: C.tree, kind: 'paper', color: '#ffb52e', line: 'bold' });
    L.mark(w.group(() => {
      for (const s2 of [1, -1]) { const st = w.begin({ color: '#ffb52e' }), c = w.v(0, 0, 0.2 * s2), v = o.map((p) => w.v(p[0], p[1], 0)); for (let i = 0; i < 10; i++) if (s2 > 0) w.t(c, v[(i + 1) % 10], v[i]); else w.t(c, v[i], v[(i + 1) % 10]); w.end(st).flat(); }
    }, { oneId: true }), G.star).move(P.tree[0], H + 0.35, P.tree[2]);
    L.glow([P.tree[0], H + 0.35, P.tree[2] + 0.2], 2.9, '#ffa53a', G.star); L.glow([P.tree[0], H + 0.35, P.tree[2] + 0.2], 1.1, '#ffc860', G.star);
    ctx.light([P.tree[0], H + 0.3, P.tree[2] + 0.4], { r: 1.2, color: '#ffd070', word: C.litTree });
    for (const [x, y, z] of [[-3.1, 1.3, -2.6], [3.1, 1.3, -2.6], [0, 1.4, -0.9]] as const) ctx.light([x, y, z], { r: 1.7, color: '#ffbf66', word: C.litTree });
    void noise2;
  }
}

// Boughs: dark where the tier above shades them, green towards the tips, a soft rim of old snow before the edge; near burning lamps they are warm.
const FIR = /* glsl */ `
if (kind == 1) {
  float v = vUv.y, u = vUv.x, rim = v + .055 * sin(u * 8. + W.y * 5. + W.x) + (nz.r - .5) * .26 + (nf.g - .5) * .10;
  own *= .86 + .26 * nf.a; own = mix(own * .50, own * 1.12, smoothstep(.10, .85, v));
  float lie = texture(uNoise, vec2(atan(W.x, W.z + 4.7) * .55, W.y * .21)).r, sn = smoothstep(.70, .80, rim) * smoothstep(1.02, .93, v + (nf.r - .5) * .14) * smoothstep(.10, .42, N.y) * smoothstep(.44, .60, lie + (nz.b - .5) * .07) * uNight.y;
  C = mix(own, vec3(.90, .94, 1.), sn);
  tone = max(tone * .8, .74 * pow(1. - luma(own), 1.5) * (1. - sn) * (.85 + .3 * nz.g));
  tone *= 1. - .8 * sn;
  float gl = uFir[0] * smoothstep(uFir[1] - .55, uFir[1] + .35, W.y) * uNight.x;
  if (gl > 0.) { C = mix(C, shine(mix(own * vec3(1.58, 1.42, 1.06) + vec3(.050, .030, .0) * v, vec3(1., .92, .80) * .92, sn), N, W), gl * .88); tone *= 1. - .25 * gl; }
}`;
