/**
 * I-3, the place: a wood that has lost its trees. A clearing full of stumps, the rock step with the stairs, the terrace, the cliff,
 * and all around it the great cedars that nobody could blow away. The trees that grow are in a1s3.trees.ts and a1s3.wood.ts.
 */
import type { InstancedMesh, IUniform } from 'three';
import type { Placement, SceneCtx } from '../core/scene';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { NavPiece } from '../core/nav';
import { CH_ALWAYS, clamp, Geo, curve, mix, noise3, rng, smoothstep, TAU, type V2, type V3 } from '../kit/geo';
import { PALETTE, PIGMENT } from '../core/look-palette';
import { Stage, type Land } from '../kit/stage';
import { bench, lookingStone, milestone, plantingRing, shimenawa, signStone, stoneLantern, type Built } from '../kit/arch';
import { Nature } from '../kit/nature';
import { limb } from '../kit/nature/trees';
import { AT, FEET, LAND, SHOTS, STAIRS, Y } from './a1s3.plan';

const P = PALETTE.grove, STONE = PIGMENT.stone;
export interface Words { rest: number; hill: number; calm: number; one: number; two: number; three: number; grove: number; wood: number }
export interface Place {
  st: Stage; low: Land; terrace: Land; cliff: Land;
  hayashi: Built; mori: Built; echo: Built; bench: Built & { nav: NavPiece[] }; secret: Built;
  /** The pools of colour: x, z, radius for his tree, the hill, tree one, two, three. */
  pools: Float32Array;
  /** Planting rings: his, one, two, three. */
  pits: readonly [Built, Built, Built, Built];
  /** Tops of the stumps, for whoever lives in them. */
  stumps: readonly V3[];
  /** The trunks in the mist: they sink away where the new wood comes up. */
  ghosts: InstancedMesh;
  /** Floors that open later. */
  stairs: NavPiece; upper: NavPiece; top: NavPiece;
}

/** A round piece of ground laid over the big one: here the colour of a tree runs out over the paper and stops. */
function puddle(g: Geo, land: Land, c: V3, r: number, color: string, color2: string, which: number): void {
  const n = 28, m = 7, p = g.sheet(n, m, (u, v) => { const a = u * TAU, q = r * v * (1 + 0.10 * Math.sin(a * 3 + c[0]) + 0.05 * Math.sin(a * 7)), x = c[0] + Math.cos(a) * q, z = c[2] - Math.sin(a) * q; return [x, land.height(x, z) + 0.045 + which * 0.003, z]; }, { closedU: true, color, kind: 'ground', word: CH_ALWAYS, id: land.id, line: 'thin' }).flip()
    .tint((x, _y, z) => mix(color, color2, smoothstep(-0.22, 0.30, noise3(x * 0.62, 1.5, z * 0.62, 3))));
  for (let v = p.v0; v < p.v1; v++) g.uvs[v * 2] += which * 2; // which pool it belongs to
}
/** Five pools: x and z of the middle, how far the water has run. The edge is where pigment gathers when it dries; a few drops ran ahead. */
const POOL = { head: 'uniform vec4 uPool[5];', surface: /* glsl */ `
  { vec4 n1 = textureLod(uNoise, W.xz * .083, 0.), n2 = textureLod(uNoise, W.xz * .30 + .37, 0.), n3 = textureLod(uNoise, W.xz * 1.10 + .11, 0.), k = textureLod(uNoise, W.xz * .27 + .5, 0.);
    vec4 q = uPool[int(uv.x * .5)]; float d = q.z < .02 ? -9. : q.z - distance(W.xz, q.xy) + min(1., q.z * .5) * ((n1.r - .5) * 1.7 + (n2.r - .5) * .9);
    d += (n3.r - .5) * .30; float drop = step(k.b, .075 * smoothstep(-1.5, -.1, d)) * step(.5, k.a) * step(-8., d);
    if (d < 0. && drop < .5) discard;
    float rim = exp(-max(d, 0.) * 11.), band = exp(-max(d, 0.) * 1.6); C = mix(C, C * vec3(1.02, 1.0, .96) + .05, band * .6); C = mix(C, C * vec3(.62, .44, .36), max(rim * .85, drop * step(d, 0.) * .4)); }` };
/** `wave`: the wave of the new wood (xz of its middle, radius), so that the old ghosts can make room for it. */
export async function buildPlace(ctx: SceneCtx, w: Words, wave: IUniform): Promise<Place> {
  const st = new Stage(ctx, { shot: SHOTS.main, seed: 3 });
  // ── ground
  const low = st.land(LAND.low, { y: Y.low, side: 'none', relief: 0.10, color: P.ground2, color2: P.ground, cell: 1.5, step: 2, walk: false });
  await ctx.breathe();
  const SIDE = '#cbc4b2';
  const terrace = st.land(LAND.terrace, { y: Y.terrace, side: 'rock', sideColor: SIDE, relief: 0.07, walk: false, color: '#d8c294', color2: P.ground });
  await ctx.breathe();
  const shoulder = st.land(LAND.shoulder, { y: Y.shoulder, side: 'rock', sideColor: SIDE, relief: 0.25, walk: false, color: P.ground, color2: P.ground2 });
  const ledge = st.land(LAND.ledge, { y: Y.ledge, side: 'rock', sideColor: SIDE, relief: 0.08, walk: false, color: P.ground2, color2: P.ground });
  const cliff = st.land(LAND.cliff, { y: Y.top, side: 'rock', sideColor: SIDE, drop: 9, relief: 0.12, walk: false, color: P.ground, color2: P.ground2 });
  await ctx.breathe();
  ctx.nav.area(FEET.low, low.height); const upper = ctx.nav.area(FEET.upper, terrace.height), top = ctx.nav.area(FEET.top, cliff.height);
  const way = st.steps([STAIRS.from, STAIRS.to], low, terrace, { width: STAIRS.w, kind: 'slabs' });
  st.trail([[AT.spawn[0], AT.spawn[2]], [-6.6, 4.4], [-3.2, 3.9], [0, 4.6]], { width: 1.3 });
  const g = st.geo('ground');
  await ctx.breathe();
  const pools = new Float32Array(20), wet = ctx.geo(12);
  for (const [i, p] of [AT.ringG, AT.hill, AT.r1, AT.r2, AT.r3].entries()) pools.set([p[0], p[2], 0, 0], i * 4);
  puddle(wet, low, AT.ringG, 6.4, '#e2a266', '#d8bf78', 0); puddle(wet, terrace, AT.hill, 6.0, P.ground, '#8fbf8e', 1);
  puddle(wet, terrace, AT.r1, 5.0, '#e2a266', '#cfc27c', 2); puddle(wet, terrace, AT.r2, 5.0, '#e2a266', '#cfc27c', 3); puddle(wet, ledge, AT.r3, 4.0, '#e2a266', '#cfc27c', 4);
  ctx.add(wet, { material: ctx.own(worldMaterial({ ...POOL, uniforms: { uPool: { value: pools } } })), shadow: false });
  await ctx.breathe();

  // ── the tunnel: a black mouth in the rock, held open by three old stones
  const b = st.geo('built'), T = AT.tunnel, yawT = 0.62, put = (fn: () => void) => b.group(fn).rotY(yawT).move(T[0], T[1], T[2]);
  put(() => {
    const arch = (r: number, h: number): V2[] => [[-r, 0], [r, 0], [r, h - r], ...Array.from({ length: 9 }, (_, i): V2 => { const a = ((i + 1) / 10) * Math.PI; return [Math.cos(a) * r, h - r + Math.sin(a) * r]; }), [-r, h - r]];
    b.plate(arch(1.12, 2.35), 1.4, { color: '#17131a', kind: 'ink', line: 'thin' }).move(0, 0, -0.45);
    for (const s of [-1, 1]) b.box(0.46, 1.35, 0.7, { bevel: 0.08, color: '#b3ac9b', kind: 'stone' }).jitter(0.02).rotZ(s * -0.03).move(s * 1.3, -0.05, 0.12);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.06 + (i / 6) * 0.88); b.box(0.50, 0.44, 0.74, { bevel: 0.07, color: i % 2 ? STONE : '#b9b2a0', kind: 'stone' }).jitter(0.02, i).move(0, -0.22, 0).rotZ(a - Math.PI / 2).move(Math.cos(a) * 1.36, 1.28 + Math.sin(a) * 1.36, 0.12); }
  });
  // ── planting rings, looking stones, stones with one sign each, the bench
  const pit = (p: V3, word: number, seed: number, kerb = true) => st.put(plantingRing, { r: 0.8, word, seed, kerb, line: 'use' }, [p[0], p[2]], 0, { into: 'use', block: true });
  const pits = [pit(AT.ringG, w.rest, 3, false), pit(AT.r1, w.one, 4), pit(AT.r2, w.two, 5), pit(AT.r3, w.three, 6)] as const;
  await ctx.breathe();
  const hayashi = st.put(signStone, { shape: 'slab', height: 1.15, width: 0.88, seed: 4 }, [AT.hayashi[0], AT.hayashi[2]], 0.05);
  const mori = st.put(signStone, { shape: 'slab', height: 1.3, width: 1.0, seed: 7, lean: -0.08 }, [AT.mori[0], AT.mori[2]], 0);
  const echo = st.put(milestone, { old: true, height: 2.05, width: 0.86 }, [AT.echo[0], AT.echo[2]], -0.08);
  await ctx.breathe();
  // the way on: a trodden line past the old milestone, and two lanterns where it goes in under the trees. They burn as soon as the wood has its name back
  st.trail([[4.9, -13.6], [5.3, -15.6], [5.7, -17.8], [5.25, -19.8], [4.9, -22.4]], { width: 1.2 });
  for (const [x, z, k] of [[4.0, -19.2, 3], [6.6, -19.5, 5]] as const) st.put(stoneLantern, { height: 1.6, word: w.wood, seed: k }, [x, z], 0.12 * (k - 4), { lightWord: w.wood });
  await ctx.breathe();
  const secret = st.put(lookingStone, { mossy: true, r: 0.5, line: 'use' }, [AT.secret[0], AT.secret[2]], 0, { into: 'use' });
  const seat = st.put(bench, { word: w.rest, line: 'use' }, [AT.bench[0], AT.bench[2]], 0.32, { into: 'use' });
  await ctx.breathe();

  // ── everything that grows, and has no name any more
  const n = new Nature(ctx, { word: 0, seed: 5, ground: (x, z) => st.height(x, z) }), r = rng(11);
  const stumps: V3[] = [];
  for (const [x, z, R] of [[-3.6, 1.6, 0.34], [10.6, 6.9, 0.40], [-1.9, 7.2, 0.30], [9.6, 2.6, 0.36], [5.2, 8.9, 0.30], [-3.9, -3.2, 0.36], [3.3, -2.6, 0.30], [8.6, -2.0, 0.40], [-8.3, 7.7, 0.40], [3.2, -9.8, 0.26], [9.2, -8.2, 0.36], [-6.8, -8.6, 0.34], [12.3, 4.9, 0.5]] as const) { const h = R * r.range(0.9, 1.4); n.stump([x, z], { r: R, h, seed: Math.round(x * 3 + 40) }); if (z > -4 && Math.abs(x) < 10) stumps.push([x, st.height(x, z) + h * 0.86, z]); }
  await ctx.breathe();
  for (const [x, z, R, form] of [[-7.4, 1.9, 0.5, 'boulder'], [-12.4, 5.2, 0.9, 'boulder'], [6.6, 1.0, 0.45, 'boulder'], [10.4, 1.6, 0.7, 'boulder'], [-3.2, 0.9, 0.35, 'boulder'], [13.6, 3.6, 0.94, 'crag'], [1.9, -13.2, 0.6, 'boulder'], [10.4, -15.0, 0.6, 'boulder'], [2.2, 1.0, 0.3, 'boulder']] as const) { n.rock([x, z], { r: R, form, seed: Math.round(x * 5 + 90) }); if (R > 0.6) await ctx.breathe(); }
  await ctx.breathe();
  n.meadow([[-9, 9.5], [12, 10], [12, 1.6], [2.4, 1.4], [-6.4, 1.6]], 46, { h: 0.34, where: (x, z) => (Math.hypot(x, z - 3.6) < 2.2 ? 0 : 0.8) });
  await ctx.breathe();
  n.meadow([[-8, -0.6], [10, -0.8], [11, -9], [-8, -9]], 40, { h: 0.30, where: (x, z) => (Math.hypot(x, z + 6.6) < 3.4 || Math.hypot(x, z + 2) < 1.6 ? 0 : 0.7) });
  n.meadow([[4, -14], [12, -13.4], [12, -19], [4, -19]], 26, { h: 0.34 });
  await ctx.breathe();
  giants(n, r); await ctx.breathe();
  n.done();
  await ctx.breathe();
  // While the place has no colour the light falls where one should look: the rock behind the guard and behind the hill is bare paper, and so is the ground.
  const pale = ctx.own(worldMaterial({ surface: /* glsl */ `
    { float open_ = vRev.w - distance(W, vRev.xyz) > 0. ? abs(vRevX.x) : 0., blank = 1. - smoothstep(.25, .9, open_), mid = exp(-(W.x + .3) * (W.x + .3) / 64.);
      if (kind == 16) {
        // Rock without a colour is one wash and no splinters: dark under the grass, and gone in the mist before it reaches the ground.
        vec2 wall = W.z < -11.2 && W.x > 1.6 ? vec2(8.4, 6.) : W.z < -8.2 && W.x < 5. ? vec2(4.7, 2.3) : W.x < -8. && W.z > -11. ? vec2(4.2, 4.8) : vec2(2.4, 2.4);      // its upper edge and its height
        float deep = (wall.x - W.y) / wall.y; N = normalize(mix(N, vec3(.12, -.05, .99), blank * .88));
        ao = mix(ao, 1.52 - .98 * exp(-deep * deep * 6.) + .62 * smoothstep(.30, .95, deep), blank);
        if (blank * (deep + mid * .55 + (nf.r - .5) * .5) > .52) kind = 0;      // no cracks where the paper stays bare
      }
      ao += blank * (kind == 9 ? .75 : 1.55 * mid); }` }));
  await st.finish({ ground: { material: pale }, built: { material: pale } });
  void shoulder;
  return { st, low, terrace, cliff, hayashi, mori, echo, bench: seat, secret, pits, stumps, pools, ghosts: ghosts(ctx, wave), stairs: way.piece, upper, top };
}

/** The great cedars: too tall for the picture. Only their trunks are in it, and the last low boughs at the upper edge. */
function giants(n: Nature, r: ReturnType<typeof rng>): void {
  const trunk = (x: number, y: number, z: number, R: number, lean = 0, ink = 0.85) => {
    const id = n.g.newId();
    const core = limb(n, [[x, y - 0.4, z], [x + lean * 0.3, y + 4, z], [x + lean * 0.7, y + 10, z - 0.2], [x + lean, y + 19, z - 0.3]], R, R * 0.72, { sides: 13, seg: 12, flare: 0.55, id, color: '#6a4338', ink });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r() * 0.6, l = R * r.range(1.9, 2.9); limb(n, [[x + Math.cos(a) * R * 0.5, y + R * 1.3, z + Math.sin(a) * R * 0.5], [x + Math.cos(a) * R * 1.3, y + R * 0.35, z + Math.sin(a) * R * 1.3], [x + Math.cos(a) * l, y - 0.12, z + Math.sin(a) * l]], R * 0.42, R * 0.12, { sides: 6, id, color: '#6a4338', ink: 0, seg: 5 }); }
    // bark: long strips that lie ON the trunk, and not on its very edge: seen from the treetops they would float beside it
    const on = (a: number, h: number): V3 => { let i = 0; while (i < core.length - 2 && core[i + 1][1] < h) i++; const p = core[i], q = core[i + 1], k = clamp((h - p[1]) / (q[1] - p[1]), 0, 1), t = (i + k) / (core.length - 1), o = R * (1 - 0.28 * Math.pow(t, 0.85)) * (1 + 0.55 * Math.pow(1 - Math.min(1, t * 5), 2)) * (1 + 0.07 * Math.sin(t * 21 + R * 90)); return [p[0] + (q[0] - p[0]) * k + Math.sin(a) * o, h, p[2] + (q[2] - p[2]) * k + Math.cos(a) * o]; };
    for (let i = 0; i < 26; i++) { const a = r.range(-1.3, 1.4) * 0.78, y0 = y + r.range(0.2, 13), k = r.range(0.7, 2.2); n.ink.line([on(a, y0), on(a + 0.05, y0 + k * 0.5), on(a - 0.03, y0 + k)], R * 0.10, { dark: r.range(0.35, 0.75), dry: 0.6, taper0: 0.2, taper1: 0.6, word: n.word }); }
  };
  trunk(-12.6, Y.shoulder, -1.6, 1.02, -0.4); trunk(-9.9, Y.shoulder, -5.6, 0.70, 0.3); trunk(-15.4, Y.shoulder, 2.6, 0.80, 0.2);
  trunk(AT.cedar[0], AT.cedar[1], AT.cedar[2], 1.05, 0.5); trunk(14.8, Y.terrace, -8.4, 0.75, -0.2);
  shimenawa(n.g, [AT.cedar[0] - 1.12, Y.terrace + 3.2, AT.cedar[2] + 0.2], [AT.cedar[0] + 1.14, Y.terrace + 3.15, AT.cedar[2] + 0.2], { r: 0.13, sag: 0.24, paper: 3, size: 0.62 }).warp((p) => { const dx = p[0] - AT.cedar[0] - 0.08, k = Math.max(0, 1.13 * 1.13 - dx * dx); p[2] += Math.sqrt(k) - 0.15; });
}

/** The wood behind, standing in mist: every trunk one stroke. What is left of trees that have lost their name. */
function ghosts(ctx: SceneCtx, wave: IUniform): InstancedMesh {
  const g = new Geo(44), far = rng(21), list: Placement[] = [];
  g.tube(curve([[0, -6, 0], [0.12, 4, 0], [-0.08, 14, 0], [0.1, 26, 0]], 6), (t) => 0.55 * (1.2 - 0.3 * t), { sides: 7, color: '#7d5a4c', kind: 'wood', caps: false, line: 'thin' });
  for (let i = 0; i < 64; i++) {
    const z = -16 - Math.pow(far(), 0.8) * 46, x = far.range(-34, 34) * (1 + (-z - 16) * 0.012); if ((x > 1.5 && x < 20 && z > -25) || (Math.abs(x) < 3 && z > -22)) continue;
    const k = far.range(0.62, 1.4); list.push({ at: [x, 0, z], scale: [k, 1, k], yaw: far() * TAU, tilt: [far.range(-0.02, 0.02), far.range(-0.03, 0.03)], bright: far.range(0.9, 1.1) });
  }
  const o = { inst: true, uniforms: { uWood: wave }, head: 'uniform vec4 uWood;', vert: `{ float g = clamp((uWood.z - distance(instanceMatrix[3].xz, uWood.xy)) / 9., 0., 1.); wp.y = mix(wp.y, -7. + (wp.y + 7.) * .30, g * g * (3. - 2. * g)); }` };
  // Mist wanders between them for as long as they have no name: their feet are gone, and the hill in front of them stands before bare paper.
  const misty = { ...o, surface: /* glsl */ `
    { float open_ = vRev.w - distance(W, vRev.xyz) > 0. ? abs(vRevX.x) : 0., blank = 1. - smoothstep(.25, .9, open_), m = textureLod(uNoise, vec2(W.x * .016 + uTime * .0042, W.y * .030 - uTime * .0011), 0.).r;
      fog = max(fog, blank * .96 * smoothstep(15.5, 5.5, W.y + (m - .5) * 15. - W.z * .05)); }` };
  const m = ctx.instances(g, list, { material: ctx.own(worldMaterial(misty)), depth: ctx.own(depthMaterial(o)), shadow: false });
  m.frustumCulled = false; return m;
}
