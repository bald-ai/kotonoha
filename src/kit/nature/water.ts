/**
 * Water, drawn: current lines like a carver's, falls, pools with rings, ice. All water of a scene is one mesh.
 *
 *   const w = new Water(ctx, { word: ctx.ch('川') });
 *   w.river(points, 3.2);                         // [x, y, z][] along the flow; width in metres or (t) => width
 *   w.falls([0, 6, -20], 1.2, 6);                 // foot point is [0, 0, -20]: top, width, drop
 *   const pool = w.pool([4, 0.1, 2], 1.6);        // pool.drop(x, z) sends rings out from there
 *   w.done();
 *
 * Unnamed water stands still: ink lines on paper. Naming it lets it run.
 */
import { BufferAttribute, BufferGeometry, GLSL3, RawShaderMaterial, type Mesh } from 'three';
import { curve, fbm2, KIND, lerp, rgb, TAU, type Col, type V3 } from '../geo';
import { WORLD_FRAG, WORLD_VERT } from '../../core/look';
import { U } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { PAL } from './pal';

export interface WaterOpts { word?: number; color?: Col; deep?: Col }
export interface FlowOpts extends WaterOpts { /** how fast it runs, 1 = a lively brook */ speed?: number }
const DROPS = 4;

export class Water {
  private p: number[] = []; private nrm: number[] = []; private c: number[] = []; private a: number[] = []; private f: number[] = []; private i: number[] = [];
  private ids = 200;
  /** Rings on the pools: x, z, start time, strength. */
  readonly drops = { value: new Float32Array(DROPS * 4) };
  private next = 0;
  constructor(readonly ctx: SceneCtx, readonly o: WaterOpts = {}) {}
  private vert(x: number, y: number, z: number, n: V3, col: readonly number[], shade: number, word: number, id: number, along: number, across: number, kind: number, half: number): number { this.p.push(x, y, z); this.nrm.push(...n); this.c.push(col[0] * 255, col[1] * 255, col[2] * 255, shade * 255); this.a.push(word, 0, KIND.water, id); this.f.push(along, across, kind, half); return this.p.length / 3 - 1; }
  private quad(a: number, b: number, c: number, d: number): void { this.i.push(a, b, c, a, c, d); }

  /** A stream along points, downstream first to last. The ribbon hugs the points' heights, so it may fall in steps. */
  river(pts: readonly V3[], width: number | ((t: number) => number), o: FlowOpts & { steps?: number; seed?: number } = {}): this {
    const m = o.steps ?? Math.max(16, pts.length * 7), C = curve(pts, m), W = typeof width === 'number' ? () => width : width, col = rgb(o.color ?? this.o.color ?? PAL.water), deep = rgb(o.deep ?? this.o.deep ?? PAL.waterDeep), word = o.word ?? this.o.word ?? 0, id = this.ids++, sp = o.speed ?? 1, sd = o.seed ?? 3;
    let L = 0, prev: number[] = [];
    for (let k = 0; k <= m; k++) {
      const q = C[k], u = C[Math.max(0, k - 1)], v = C[Math.min(m, k + 1)], dx = v[0] - u[0], dz = v[2] - u[2], l = Math.hypot(dx, dz) || 1; if (k) L += Math.hypot(q[0] - C[k - 1][0], q[1] - C[k - 1][1], q[2] - C[k - 1][2]);
      const row: number[] = [], hw = W(k / m) / 2;
      for (let j = 0; j <= 6; j++) { const t = (j / 6) * 2 - 1, wob = Math.abs(t) > 0.99 ? 1 + 0.10 * fbm2(L * 0.35 + (t > 0 ? 40 : 0), sd, 3) : 1, s = t * hw * wob, e = 1 - Math.abs(t); row.push(this.vert(q[0] - (dz / l) * s, q[1], q[2] + (dx / l) * s, [0, 1, 0], [0, 1, 2].map((i) => lerp(col[i], deep[i], Math.min(1, e * 1.3))), 1, word, id, L / sp, t, 0, hw)); }
      if (k) for (let j = 0; j < 6; j++) this.quad(prev[j], prev[j + 1], row[j + 1], row[j]);
      prev = row;
    }
    return this;
  }
  /** A fall, seen from +Z (or turned by yaw). `top` is the lip, `drop` its height. It leans out a little and widens. */
  falls(top: V3, width: number, drop: number, o: FlowOpts & { yaw?: number; bend?: number; seed?: number } = {}): this {
    const col = rgb(o.color ?? PAL.fall), word = o.word ?? this.o.word ?? 0, id = this.ids++, c = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0), sd = o.seed ?? top[0] * 3.1 + 1, m = 14; let prev: number[] = [];
    for (let k = 0; k <= m; k++) { const t = k / m, row: number[] = [], w = width * (0.80 + 0.34 * t * t) * (1 + 0.10 * Math.sin(t * 11 + sd)), x0 = (o.bend ?? 0) * Math.pow(t, 2.2), z = width * (0.10 + 0.55 * Math.pow(t, 0.6)); for (let j = 0; j <= 6; j++) { const u = (j / 6) * 2 - 1, x = x0 + (u * w) / 2 + (Math.abs(u) > 0.99 ? 0.06 * width * Math.sin(t * 23 + sd + u * 5) : 0), zz = z - 0.16 * width * u * u; row.push(this.vert(top[0] + x * c + zz * s, top[1] - drop * t, top[2] + zz * c - x * s, [s, 0.15, c], col, 1, word, id, (t * drop) / (o.speed ?? 1), u, 1, width / 2)); } if (k) for (let j = 0; j < 6; j++) this.quad(row[j], row[j + 1], prev[j + 1], prev[j]); prev = row; }
    return this;
  }
  /** Still water. drop(x, z) makes rings. */
  pool(at: V3, r: number, o: WaterOpts & { rz?: number; ragged?: number; ice?: boolean } = {}): { drop: (x: number, z: number, strength?: number) => void } {
    const ice = !!o.ice, col = rgb(o.color ?? this.o.color ?? (ice ? PAL.ice : PAL.water)), deep = rgb(o.deep ?? this.o.deep ?? (ice ? '#b9d3df' : PAL.waterDeep)), word = o.word ?? this.o.word ?? 0, id = this.ids++, rz = o.rz ?? r, g = o.ragged ?? 0.10, m = 40, R = 7, rows: number[][] = [];
    for (let k = 0; k <= R; k++) { const t = k / R, row: number[] = []; for (let j = 0; j < m; j++) { const a = (j / m) * TAU, e = t * (1 + g * fbm2(Math.cos(a) * 1.6 + at[0], Math.sin(a) * 1.6 + at[2], 3) * t); row.push(this.vert(at[0] + Math.cos(a) * r * e, at[1], at[2] + Math.sin(a) * rz * e, [0, 1, 0], [0, 1, 2].map((i) => lerp(deep[i], col[i], t * t)), 1, word, id, t * r, t, ice ? 3 : 2, r)); } if (k) for (let j = 0; j < m; j++) { const q = (j + 1) % m, p = rows[k - 1]; this.quad(p[j], p[q], row[q], row[j]); } rows.push(row); }
    return { drop: (x, z, s = 1) => { this.drop(x, z, s); } };
  }
  /** Rings spreading from a point of any pool. At most four at a time; the oldest gives way. */
  drop(x: number, z: number, strength = 1): void { const d = this.drops.value, i = this.next * 4; d[i] = x; d[i + 1] = z; d[i + 2] = U.uTime.value; d[i + 3] = strength; this.next = (this.next + 1) % DROPS; }
  get tris(): number { return this.i.length / 3; }
  bake(): BufferGeometry {
    const g = new BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nrm), 3)); g.setAttribute('color', new BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aux', new BufferAttribute(new Uint8Array(this.a), 4)); g.setAttribute('aFlow', new BufferAttribute(new Float32Array(this.f), 4));
    g.setIndex(new BufferAttribute(n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  done(): Mesh | null {
    if (!this.i.length) return null;
    return this.ctx.add(this.bake(), { shadow: false, material: this.ctx.own(waterMaterial(this.drops)) });
  }
}

/**
 * Replaces what the look worked out for the surface (hook //#FRAG, the last word before the pigment layer). Two readings of one drawing:
 * unnamed = ink lines on bare paper, standing still; named = the same lines left as paper in blue pigment, running.
 */
const FRAG = /* glsl */ `
  { float al = vFlow.x, ac = vFlow.y, hw = vFlow.w, k = smoothstep(-6., 40., flood), T = mod(uTime, 600.) * k, ln = 0., shore = 0., deepen = 0.; int w = int(vFlow.z + .5);
    if (w <= 1) {                                                   // river, falls: lines along the current, broken like a carver lifting the blade
      float fall = float(w), m = ac * hw, gap = mix(.46, .30, fall) * max(1., hw * mix(.55, 1.2, fall));
      float q = m / gap + (nz.g - .5) * mix(1.9, .5, fall), i = floor(q), f = abs(fract(q) - .5), h = fract(sin(i * 37.7 + vAux.x) * 91.7);
      float ph = al * mix(.55, .9, fall) * (.8 + .5 * h) + h * 17. - T * mix(1.1, 4.6, fall) * (.8 + .4 * h);
      float br = smoothstep(mix(-.15, -.6, fall), 1., sin(ph)) * (.65 + .35 * sin(al * .31 + i * 2.)), wd = mix(.17, .24, fall) * br, aa = fwidth(q) * .8;
      ln = smoothstep(wd + aa, wd - aa, f) * step(.02, br) * smoothstep(1., .86, abs(ac)) * smoothstep(1.4, .5, fwidth(q));
      float edge = (1. - abs(ac)) * hw; shore = (1. - fall) * smoothstep(.20, .12, edge + (nf.g - .5) * .14); deepen = (1. - fall) * smoothstep(.0, .55, 1. - abs(ac));
    } else if (w == 2) {                                            // pool: level strokes, a line that follows the bank, rings
      float px = fwidth(W.x) + fwidth(W.z);
      for (int i = 0; i < ${DROPS}; i++) { vec4 d = uDrops[i]; float age = uTime - d.z; if (age > 6. || d.w <= 0.) continue; float r = distance(W.xz, d.xy), a = d.w * exp(-age * .40); for (int j = 0; j < 3; j++) { float R = age * .75 - float(j) * .34; if (R > .02) ln = max(ln, a * smoothstep(.030 + px, .030, abs(r - R - (nf.g - .5) * .05)) * (1. - float(j) * .25)); } }
      float e = (1. - ac) * hw; shore = .9 * smoothstep(.050 + px, .050, abs(e - .13 - .03 * sin(uTime * .9 * k + nz.r * 9.))) * smoothstep(.40, .55, nz.g + .12); deepen = smoothstep(1., .35, ac);
      vec2 gq = vec2(W.x * .55 + W.z * .2, W.z * 2.4 + (nz.g - .5) * 2.4); float gl = abs(fract(gq.y) - .5), gh = fract(sin(floor(gq.y) * 71.3) * 437.5), gb = smoothstep(.35, 1., sin(gq.x * (1.2 + gh) + gh * 40. - T * .25)) * .13; ln = max(ln, smoothstep(gb + fwidth(gq.y), gb, gl) * step(.01, gb) * .6 * smoothstep(.99, .80, ac));
    } else {                                                        // ice: a net of cracks
      vec2 c = W.xz * 1.1 + (nf.gr - .5) * .5, i = floor(c), f = fract(c); float d1 = 9., d2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); }
      ln = smoothstep(.050, .015, d2 - d1) * .8;
    }
    vec3 foam = mix(vec3(.985, .975, .93), vec3(1.35, 1.45, 1.55), uNight.x), body = vCol.rgb;
    float still = (1. - k), shade = 1. - sh;
    if (w == 1) { C = mix(foam, vec3(.42, .64, .80), ln * .55); tone = still * ln * .42 + .03 + shade * .10; }
    else { C = mix(body * mix(1.30, .92, deepen), body, .35) * (.92 + .16 * nz.r); C = mix(C, foam, max(ln, shore) * .92); tone = max(ln, shore) * mix(.52, .0, k) + (1. - max(ln, shore)) * (.05 + .12 * deepen * nz.r + shade * .20); if (w == 3) tone *= .8; }
    line = vAux.w * .8; }`;
export function waterMaterial(drops: { value: Float32Array }): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3, uniforms: { ...U, uDrops: drops },
    vertexShader: WORLD_VERT.replace('//#HEAD', 'in vec4 aFlow; out vec4 vFlow;').replace('//#VERT', 'vFlow = aFlow;'),
    fragmentShader: WORLD_FRAG.replace('//#HEAD', `in vec4 vFlow; uniform vec4 uDrops[${DROPS}];`).replace('//#SURFACE', 'kind = 99;').replace('//#FRAG', () => FRAG),
  });
}
