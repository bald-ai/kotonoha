/**
 * What is behind the gate (scene 1-5): a night valley with one river in three arms, and from the crack it is the sign 川.
 * The arms are the strokes of 川, thrown from the eye at the crack onto the valley floor, so the picture is exact there and still reads from the road.
 *
 * Also here: Peep, the dark wood she looks along when her eye is at the crack. What the crack has shown stays on the wood as pale ink.
 */
import { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { MAT, worldMaterial } from '../core/materials';
import { ink } from '../ink/app';
import { glyph, INK_READ, INK_TILE, NOISE } from '../ink';
import { Geo, clamp, fbm2, lerp, mix, rng, smoothstep, type V2, type V3 } from '../kit/geo';

/** Eye at the crack, and how far the head can move to each side. */
export const EYE: V3 = [0, 1.7, -5.6];
export const SLIDE = 0.42;
/** Width of the crack. */
export const CRACK = 0.15;
/** The wood she looks along: just in front of the leaves of the gate, which slide apart unseen behind it while her eye is there. */
const WOOD = -7.42;

/** The box of the sign as seen from the crack: tangents. x: -0.21 .. 0.21, y: from the far end down to the near end. */
const SIGN = { x: 0.225, top: -0.012, low: -0.262 };
/** So far the ground behind the gate is level. */
const EDGE = 13.6;
/** Valley floor along the line of sight: distance from the eye -> height. */
const floorAt = (d: number): number => (d < 14 ? 0 : lerp(0, -9.4, smoothstep(12, 44, d)) + Math.max(0, d - 45) * 0.122);
export const valleyLand = (x: number, z: number): number => {
  const d = EYE[2] - z, side = Math.abs(x + 1.5 * Math.sin(z * 0.05)), w = lerp(13, 24, smoothstep(40, 110, d));
  return floorAt(d) + smoothstep(w, w + 26, side) * (11 + 5 * fbm2(x * 0.04, z * 0.04, 3, 2)) * smoothstep(16, 46, d) + 0.5 * fbm2(x * 0.12, z * 0.12, 3, 7) * smoothstep(16, 34, d) * smoothstep(0.23, 0.36, Math.abs(x) / Math.max(d, 1));
};
/** Where a line of sight (tangents tx, ty) meets the floor. */
function land(tx: number, ty: number): V3 {
  if (ty < -EYE[1] / EDGE) { const n = EYE[1] / -ty; return [EYE[0] + tx * n, 0.06, EYE[2] - n]; } // on the level ground right behind the gate
  let d = 30;
  for (let i = 0; i < 24; i++) { const y = EYE[1] + ty * d, f = floorAt(d); d += clamp((y - f) / Math.max(0.05, 0.122 - ty), -8, 8); }
  return [EYE[0] + tx * d, floorAt(d) + 0.22, EYE[2] - d];
}

/** Seen through the open gate the same water is a river: the arms swing, they grow wider as they come nearer, and far back they leave a lake in which the moon lies. */
const RIVER_VERT = /* glsl */ `wp.x += uShift; if (uClose < .5 && col.r < .97) { float q = -wp.z, a = clamp(wp.x * .2, -1., 1.); wp.x += -(uv.y - .5) * mix(8.6, .6, smoothstep(56., 98., q)) + (1.15 * sin(q * .125 + a * 2.4) + .5 * sin(q * .27 + a * 4.)) * smoothstep(99., 86., q); }`;
const RIVER_FRAG = (): string => /* glsl */ `
  bool lake = vCol.r > .97; if (uClose < .5 ? W.z > ${(EYE[2] - EDGE - 9).toFixed(2)} || (!lake && W.z < -97.) : lake) discard;   // the ends that lie on the level ground belong to the picture in the crack only, the lake to the other one
  { float al = vUv.x, ac = abs(vUv.y * 2. - 1.), n1 = texture(uNoise, vec2(al * .035 - uTime * .018, vUv.y * .35)).r, q = vUv.y * 7. + (n1 - .5) * 3.4, f = abs(fract(q) - .5) * 2.;
    float run = sin(al * .55 - uTime * 1.3 + floor(q) * 2.1) * .5 + .5, strand = smoothstep(.32 + .3 * run, .12, f), glit = smoothstep(.70, .86, texture(uNoise, vec2(al * .22 - uTime * .05, vUv.y * 1.7 + uTime * .013)).g);
    vec3 day = mix(vec3(.50, .66, .78), vec3(.93, .96, .95), strand), nite = mix(vec3(1.9, 1.85, 1.6), vec3(4.6, 4.1, 3.3), strand * .55 + glit * .5) * (1. - .35 * smoothstep(.7, 1., ac));
    if (uClose < .5) {                                                             // moonlight on it: broken into short level strokes, brightest in the middle, where the moon stands
      float r1 = texture(uNoise, vec2(W.x * .050 + uTime * .011, W.z * .11)).r, r2 = texture(uNoise, vec2(W.x * .090 - uTime * .009, W.z * .30 + .4)).g, dash = smoothstep(.52, .60, r1 * .45 + r2 * .55), glade = exp(-pow((W.x - .6) * (lake ? .13 : .16), 2.));
      if (ac + (r1 - .5) * .8 > .94) discard;
      nite = mix(vec3(1.50, 1.66, 1.80), vec3(2.5, 2.6, 2.5), smoothstep(.35, .65, r1)); nite = mix(nite, vec3(4.6, 4.2, 3.4), dash * (.12 + .88 * glade)); nite *= 1. - .30 * smoothstep(.55, .95, ac);
      if (lake) nite = mix(nite, vec3(5.2, 4.7, 3.8), exp(-pow(length(vec2((W.x - .6) * .30, (W.z + 98.) * .40)), 2.)));      // the moon lies in it
    }
    C = mix(day, nite, uNight.x); tone = .10 * strand * (1. - uNight.x) + .02; line = vAux.w * .5; fog *= .35; }`;

export class Valley {
  /** One lantern on the water, far below. */
  readonly boat: Mesh;
  /** Metres to the side. While she looks through the crack the river goes along with her eye: behind the wood lies one still picture. */
  readonly shift = { value: 0 };
  /** 1 while she looks through the crack: then the three lines come right up to the gate, as the sign wants it. */
  readonly close = { value: 0 };
  private t = 0;
  private readonly way: V3[];
  constructor(ctx: SceneCtx, ch: number) {
    // Nothing may stand between the three arms and the two places they are seen from: the crack, and the big picture through the open gate.
    const far = [0, 11, 47], arms = this.strokes.flatMap((s) => s.map(([tx, ty]) => { const p = land(tx, ty), d = far[2] - p[2]; return [(p[0] - far[0]) / d, (p[1] - far[1]) / d, p[2]] as const; }));
    const hides = (x: number, z: number, h: number): boolean => { const d = far[2] - z, u = x / d, y0 = (valleyLand(x, z) - far[1]) / d, y1 = y0 + h / d; return arms.some(([a, b, q]) => q < z + 1 && Math.abs(a - u) < 0.028 && b > y0 - 0.004 && b < y1 + 0.004); };
    const g = new Geo(91); g.paint({ word: ch, kind: 'ground', line: 'thin', color: '#6f8f7d' });
    // the floor and its slopes: starts right behind the gate, a path leads down
    g.sheet(44, 40, (u, v) => { const d = 6 + 150 * Math.pow(v, 1.5), x = (u - 0.5) * lerp(24, 210, Math.pow(v, 1.2)), z = EYE[2] - d; return [x, valleyLand(x, z) - 0.6 * smoothstep(15.6, 13.2, d), z]; }, { color: '#6f8f7d' }).tint((x, y, z) => { const d = EYE[2] - z, n = fbm2(x * 0.09, z * 0.09, 3, 4); return mix(mix('#87a68c', '#5f8078', clamp(n + 0.5, 0, 1)), '#39566b', smoothstep(-6, 6, y) * smoothstep(26, 60, d) * 0.7); });
    // hills close the valley, one behind the other
    for (const [z, h, x0, c] of [[-118, 22, -46, '#4a6a86'], [-124, 26, 52, '#4a6a86'], [-150, 34, -14, '#6d8aa6'], [-158, 30, 60, '#7f9ab4'], [-160, 27, -84, '#7f9ab4']] as const) g.sheet(26, 5, (u, v) => { const a = (u - 0.5) * 2, y = h * Math.pow(Math.max(0, 1 - Math.abs(a)), 0.8) * (0.86 + 0.24 * fbm2(u * 5 + x0, 1, 3, 3)); return [x0 + a * 62, lerp(-6, y - 3, v), z + (1 - v) * 16]; }, { color: c, kind: 'rock' });
    // dark woods along the banks: rows of tips, so that the arms stand bright between them
    const r = rng(12), tree = new Geo(92); tree.paint({ kind: 'foliage', color: '#3c5f5c', word: ch, line: 'thin' });
    tree.group(() => { tree.cone(0.62, 1.5, { sides: 6 }).move(0, 0.4, 0); tree.cone(0.46, 1.2, { sides: 6 }).move(0, 1.15, 0); tree.cone(0.1, 0.5, { sides: 4, color: '#39403c' }); }, { oneId: true }).shade(0.35, 1);
    const near = (x: number, z: number, m: number): boolean => { const d = EYE[2] - z, tx = x / d, ty = (floorAt(d) - EYE[1]) / d; for (const s of this.strokes) for (let i = 1; i < s.length; i++) { const [ax, ay] = s[i - 1], [bx, by] = s[i], l2 = (bx - ax) ** 2 + (by - ay) ** 2, k = clamp(((tx - ax) * (bx - ax) + (ty - ay) * (by - ay)) / l2, 0, 1); if (Math.hypot(tx - lerp(ax, bx, k), (ty - lerp(ay, by, k)) * 0.6) < m) return true; } return false; };
    const list: { at: V3; scale: number; yaw: number; bright: number }[] = [];
    for (let i = 0; i < 900 && list.length < 430; i++) { const d = 40 + 74 * r(), x = (r() - 0.5) * lerp(46, 104, (d - 40) / 74), z = EYE[2] - d; const s = r.range(0.8, 1.6) * lerp(0.9, 1.4, (d - 40) / 74); if (near(x, z, 0.044) || hides(x, z, 3 * s) || (z < -89 && z > -107)) continue; list.push({ at: [x, valleyLand(x, z) - 0.2, z], scale: s, yaw: r() * 6, bright: r.range(0.75, 1.15) }); }
    // (not into the shadow map: it would stretch over the whole valley)
    const box = ctx.bounds.clone(); ctx.instances(tree, list, { shadow: false }); ctx.bounds.copy(box);
    ctx.mesh(new Mesh(g.bake(), MAT.world));

    // the river: three strokes of the brush
    const w = new Geo(93); w.paint({ word: ch, kind: 'matte', color: '#dfe9ee', line: 'normal' });
    for (const s of this.strokes) {
      // a stroke has a far part, down in the valley, and a near one on the level ground. From the crack they meet; from anywhere else one sees the water come down the slope
      const run = s.map(([tx, ty], i) => ({ p: land(tx, ty), u: i / (s.length - 1) })), cut = run.findIndex(({ p }) => EYE[2] - p[2] <= EDGE);
      if (cut > 0) { const A = run[cut - 1], B = { p: land(lerp(s[cut - 1][0], s[cut][0], 0.5), -EYE[1] / EDGE - 1e-4), u: run[cut].u }, m = 14; run.splice(cut, 0, ...Array.from({ length: m }, (_, i) => { const k = Math.pow((i + 1) / (m + 1), 0.8), x = lerp(A.p[0], B.p[0], k), z = lerp(A.p[2], B.p[2], k); return { p: [x, valleyLand(x, z) + 0.35, z] as V3, u: lerp(A.u, B.u, k) }; }), B); }
      w.ribbon(run.map((q) => q.p), (t) => { const q = run[Math.round(t * (run.length - 1))], d = EYE[2] - q.p[2]; return d * 0.036 * (0.72 + 0.5 * Math.pow(Math.abs(q.u * 2 - 1), 2)) * (1 + 0.1 * Math.sin(q.u * 9)); }, { double: false });
    }
    w.ribbon([[-44, floorAt(94) + 0.2, -99], [-20, floorAt(92) + 0.24, -98], [0, floorAt(92) + 0.24, -97.5], [24, floorAt(93) + 0.24, -98.5], [48, floorAt(95) + 0.2, -100]], (t) => 9 + 5 * Math.sin(t * Math.PI), { color: '#ffffff', double: false });
    ctx.mesh(new Mesh(w.bake(), ctx.own(worldMaterial({ uniforms: { uShift: this.shift, uClose: this.close }, head: 'uniform float uShift, uClose;', vert: RIVER_VERT, frag: RIVER_FRAG() }))));
    // The lamp drifts on the middle arm. With the blindfold (src/lang/blind.ts) the river is another sign, and its second stroke may lie all at her feet: then it takes the arm that goes furthest out.
    const ways = this.strokes.map((s) => s.map(([tx, ty]) => land(tx, ty)).filter((p) => EYE[2] - p[2] > 60)); this.way = ways[1]?.length > 1 ? ways[1] : ways.reduce((a, b) => (b.length > a.length ? b : a)); if (this.way.length < 2) this.way = this.strokes[0].map(([tx, ty]) => land(tx, ty));
    const l = new Geo(94); l.paint({ word: 63, kind: 'emissive', color: '#ffd98c', line: 'thin' }); l.sphere(0.34, { seg: 8 }).move(0, 0.7, 0); l.plate([[-0.9, 0], [0.9, 0], [0.6, -0.3], [-0.6, -0.3]], 0.5, { kind: 'wood', color: '#2c2a33' }).move(0, 0.3, 0);
    this.boat = ctx.prop(l, { shadow: false }); this.update(0);
  }
  /** Strokes of 川 as tangents from the eye, far end first. */
  readonly strokes: V2[][] = glyph('川').strokes.map((s) => {
    const c = s.curve, n = (c.length - 2) / 6, out: V2[] = [], m = 14;
    for (let k = 0; k < n; k++) for (let j = k ? 1 : 0; j <= m; j++) { const t = j / m, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, e = 3 * t * t * (1 - t), f = t ** 3, o = k * 6, x = a * c[o] + b * c[o + 2] + e * c[o + 4] + f * c[o + 6], y = a * c[o + 1] + b * c[o + 3] + e * c[o + 5] + f * c[o + 7]; out.push([(x - 0.5) * 2 * SIGN.x, lerp(SIGN.top, SIGN.low, (y - 0.12) / 0.77)]); }
    return out;
  });
  update(dt: number): void {
    this.t += dt; const w = this.way, k = 0.5 + 0.42 * Math.sin(this.t * 0.045 + 1.2), f = k * (w.length - 1), i = Math.min(w.length - 2, Math.floor(f)), u = f - i, a = w[i], b = w[i + 1];
    this.boat.position.set(lerp(a[0], b[0], u) + 0.5, lerp(a[1], b[1], u) + 0.05 * Math.sin(this.t * 1.7), lerp(a[2], b[2], u)); this.boat.rotation.z = 0.05 * Math.sin(this.t * 1.1);
  }
}
const SEEN = 32;
/**
 * The wood on both sides of the crack, seen from a hand's breadth. Its shader draws 川 in pale ink wherever the crack has already passed:
 * for every spot of wood it asks what lies behind it, and whether that direction has been seen.
 */
export class Peep {
  readonly mesh: Mesh;
  /** What has been seen, by direction, 0..1. */
  readonly seen = { value: new Float32Array(SEEN) };
  private readonly show = { value: 0 };
  private readonly slot = { value: 0 };
  constructor(ctx: SceneCtx) {
    const g = new Geo(95); g.paint({ kind: 'wood', color: '#4a3026', word: 63, line: 'normal' });
    for (const s of [-1, 1]) g.quad([s < 0 ? -3.4 : CRACK / 2, 0, 0], [s < 0 ? -CRACK / 2 : 3.4, 0, 0], [s < 0 ? -CRACK / 2 : 3.4, 4.6, 0], [s < 0 ? -3.4 : CRACK / 2, 4.6, 0]);
    this.slot.value = ink.big.slot('川');
    const a = ink.big.uniforms, m = ctx.own(worldMaterial({
      uniforms: { tInk: a.tInk, uInkGrid: a.uInkGrid, uSeen: this.seen, uShow: this.show, uSlot: this.slot },
      head: /* glsl */ `
uniform float uSeen[${SEEN}]; uniform float uShow; uniform float uSlot;`,
      surface: /* glsl */ `
        vec2 d = (W.xy - uEye.xy) / (uEye.z - W.z); float px = max(length(dFdx(d)), length(dFdy(d)));
        float s = clamp((d.x + .30) / .60, 0., 1.) * ${SEEN - 1}., i = floor(s), k = mix(uSeen[int(i)], uSeen[min(int(i) + 1, ${SEEN - 1})], s - i);
        // planks like those of the door: long grain, dark seams, a knot here and there
        float bx = W.x / 1.033, bi = floor(bx + step(0., bx) * 0.), sd = abs(bx - floor(bx + .5)) * 1.033, g1 = texture(uNoise, vec2(W.x * 1.9 + bi * .37, W.y * .13 + bi * .21)).r, g2 = texture(uNoise, vec2(W.x * 7.3 + bi * .71 + g1 * .25, W.y * .30)).g, g3 = texture(uPaperT, vec2(W.x * 5.1 + bi * .3, W.y * .55)).a;
        float gr = clamp(g1 * .55 + g2 * .50 + g3 * .25 - .15, 0., 1.);
        C = mix(vec3(.36, .24, .155), vec3(.92, .77, .56), smoothstep(.18, .86, gr)); C *= 1. - .62 * smoothstep(.034, .004, sd); C *= 1. - .30 * smoothstep(.62, .70, g2) * smoothstep(.4, .6, g1); extra = 0.;
        woodC = C;
        vec2 b = vec2((d.x / ${SIGN.x.toFixed(4)}) * .5 + .5, .12 + .77 * (d.y - (${SIGN.top.toFixed(4)})) / (${(SIGN.low - SIGN.top).toFixed(4)}));
        if (k > .01 && abs(b.x - .5) < .56 && abs(b.y - .5) < .56) { vec4 t4 = texture(tInk, inkUv(b, uSlot)); Ink q = readInk(t4, px * ${(0.5 / SIGN.x).toFixed(3)}, 1., .5, 0.); emitInk = q.cover * (1. - exp(-2.7 * q.load)) * k * uShow; }
      `,
      frag: /* glsl */ `{ float lid = exp(-max(abs(W.x) - ${(CRACK / 2).toFixed(3)}, 0.) * 7.), far = smoothstep(1.5, .1, length(d - vec2(0., -.05)) * 1.6);
        vec3 dark = woodC * vec3(.44, .45, .60) * (.50 + .70 * far) + vec3(.30, .44, .62) * lid * lid * .60 * (.6 + .6 * gr);
        C = mix(C, dark, uNight.x); C = mix(C, mix(vec3(.96, .93, .84), vec3(.98, 1.02, 1.10), .5), emitInk * mix(.75, .92, uNight.x)); tone *= (1. - .85 * uNight.x) * (1. - emitInk); }`,
    }));
    m.fragmentShader = m.fragmentShader.replace('void main() {', `${NOISE}\n${INK_READ}\n${INK_TILE}\nfloat emitInk = 0.; vec3 woodC = vec3(0.);\nvoid main() {`);
    this.mesh = ctx.prop(g, { shadow: false, material: m }); this.mesh.position.set(0, 0, WOOD); this.mesh.visible = false;
  }
  /** Looks through the crack from eye x. Returns how many of the three lines have been seen. */
  look(eyeX: number, dt: number): number {
    const z = EYE[2] - this.mesh.position.z, s = this.seen.value, a = (-CRACK / 2 - eyeX) / z, b = (CRACK / 2 - eyeX) / z;
    for (let i = 0; i < SEEN; i++) { const d = (i / (SEEN - 1)) * 0.6 - 0.3; if (d > a - 0.008 && d < b + 0.008) s[i] = Math.min(1, s[i] + dt * 4.5); }
    this.show.value = Math.min(1, this.show.value + dt * 2);
    let n = 0; for (const x of LINES) { let m = 1; for (let i = 0; i < SEEN; i++) { const d = (i / (SEEN - 1)) * 0.6 - 0.3; if (Math.abs(d - x) < 0.022) m = Math.min(m, s[i]); } if (m > 0.85) n++; }
    return n;
  }
  all(): void { this.seen.value.fill(1); }
  hide(): void { this.mesh.visible = false; this.show.value = 0; }
}
/** Directions of the three lines, for counting them. */
const LINES = [-0.13, 0.002, 0.135];
