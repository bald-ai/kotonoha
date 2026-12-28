/**
 * The theatre itself: a giant version of the wooden box of a kamishibai man. Its doors stand open left and right, a drawer is the rail, the lid is
 * the roof. It is a puppet like everybody else in it: one draw call, ten joints, so it can unfold, wobble and, if nobody is named, dance.
 *
 *   0,0 = middle of the front edge at deck height; the audience sits at +Z.
 */
import { Puppet, Rig } from '../../core/puppet';
import { worldMaterial, type WorldMaterialOptions } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { Geo, circle, curve, rng, smoothstep, type V2, type V3 } from '../../kit/geo';
import { sweptRoof } from '../../kit/arch/shrine';
import { stageLit } from './light';
import { Vector3, Vector4, type Mesh } from 'three';

export const FLOOR = 1.72, TOP = 5.95, HALF = 4.7, BACK = -3.1;
/** Middle of the three places for cards over the stage. */
export const CARDS: readonly V3[] = [[-2.25, 6.52, 0.42], [0, 6.52, 0.42], [2.25, 6.52, 0.42]];
const WING = 0.36;
/** A point on the inside of the left or right door, u and v from its middle in metres, d in front of it. */
export const onWing = (side: -1 | 1, u: number, v: number, d = 0.1): V3 => { const w = 1.32 + u * side, c = Math.cos(WING), s = Math.sin(WING); return [side * (5.42 + w * c + d * -s * 1), 3.62 + v, 0.18 + w * s + d * c]; };
export const WING_YAW = WING;

const RIG = new Rig([
  ['root', null, [0, 0, 0]], ['base', 'root', [0, 0, 0]], ['floor', 'root', [0, FLOOR, 0]], ['postL', 'root', [-5, FLOOR, 0]], ['postR', 'root', [5, FLOOR, 0]], ['lintel', 'root', [0, TOP, 0]],
  ['roof', 'lintel', [0, 7.15, 0]], ['gable', 'roof', [0, 7.2, 1.4]], ['wingL', 'postL', [-5.42, 3.6, 0.18]], ['wingR', 'postR', [5.42, 3.6, 0.18]], ['rail', 'base', [0, 1.5, 0.45]],
]);
const J = RIG.id;
const RED = '#b5452a', RED2 = '#8c3b2a', WOOD = '#b0784a', DARK = '#5f3d2c', BLACK = '#2a2024', GOLD = '#e3b653', PAPER = '#fbf3e0', TILE = '#4d6f86';

/** Curled cloud, flat, for gold leaf on lacquer. */
function cloud(g: Geo, x: number, y: number, z: number, s: number, flip: 1 | -1, joint: number): void {
  const p: V2[] = curve([[-0.5, -0.12, 0], [-0.42, 0.10, 0], [-0.22, 0.06, 0], [-0.14, 0.24, 0], [0.08, 0.26, 0], [0.18, 0.08, 0], [0.42, 0.12, 0], [0.55, -0.08, 0], [0.2, -0.14, 0]], 26, true).map((q) => [q[0] * s * flip, q[1] * s] as const);
  g.plate(p, 0.04, { color: GOLD, kind: 'gold', joint, line: 'thin' }).move(x, y, z);
}
export interface Box { puppet: Puppet; mesh: Mesh; /** 0 = a cupboard on two thin legs … 1 = a theatre */ unfold(k: number): void; /** The two doors: 0 = folded back against the side of the stage, 1 = open towards us, something to write on. */ wing(side: -1 | 1, k: number): void; dance(b: number, k: number): void; curtain: { open: { value: number }; mesh: Mesh }; screen: Screen; /** How bright the lit paper of the house is, 0..1. */ house: { value: number } }

/** Lit paper that goes out together with the house. */
export const houseLit = (house: { value: number }): WorldMaterialOptions => ({ head: 'uniform float uHouse;', uniforms: { uHouse: house }, frag: 'if (kind == 3) { lum *= uHouse; C *= mix(vec3(.20, .24, .40), vec3(1.), mix(1., uHouse, uNight.x)); }' });
export async function buildBox(ctx: SceneCtx, word: number): Promise<Box> {
  const g = new Geo(21), r = rng(4);
  g.paint({ word, kind: 'wood', color: RED });
  // ── base: a chest with panels; the rail stands in front of it
  g.group(() => {
    g.box(10.9, 1.52, 3.5, { bevel: 0.04, color: RED2, joint: J.base }).move(0, 0.05, -1.55);
    for (let i = 0; i < 5; i++) { const x = -4.28 + i * 2.14; g.box(1.92, 1.16, 0.06, { color: DARK, joint: J.base, bevel: 0.015 }).move(x, 0.2, 0.21); g.lathe([[0, 0], [0.05, 0], [0.09, 0.03], [0.05, 0.06], [0, 0.065]], { sides: 10, color: GOLD, kind: 'gold', joint: J.base, line: 'thin' }).rotX(Math.PI / 2).move(x, 0.78, 0.24); }
    for (const x of [-5.4, 5.4]) g.box(0.34, 1.6, 0.34, { bevel: 0.03, color: BLACK, joint: J.base }).move(x, 0, 0.16);
  });
  // ── floor: a black lip with a gold line, planks, three slits for the sticks, seven foot lights
  g.group(() => {
    g.box(11.2, 0.17, 0.4, { bevel: 0.03, color: BLACK, joint: J.floor }).move(0, FLOOR - 0.17, 0.24);
    g.box(11.24, 0.045, 0.42, { color: GOLD, kind: 'gold', joint: J.floor, line: 'thin' }).move(0, FLOOR - 0.115, 0.25);
    for (let i = 0; i < 7; i++) g.box(9.7, 0.05, 0.44, { color: WOOD, joint: J.floor, line: 'thin' }).move(0, FLOOR - 0.05, 0.02 - i * 0.455).vary(0.1);
    for (const z of [-0.55, -1.0, -1.5]) g.box(9.3, 0.012, 0.05, { color: BLACK, joint: J.floor, line: 'thin' }).move(0, FLOOR, z);
  });
  for (let i = 0; i < 7; i++) { const x = -4.05 + i * 1.35; g.group(() => { g.sheet(8, 4, (u, v) => { const a = Math.PI * (u - 0.5), q = 0.20 * Math.cos(v * Math.PI * 0.5); return [Math.sin(a) * q, Math.sin(v * Math.PI * 0.5) * 0.21, Math.cos(a) * q * 0.55]; }, { color: BLACK, joint: J.floor, double: true }); g.sphere(0.07, { seg: 8, color: '#ffe0a0', kind: 'emissive', joint: J.floor }).move(0, 0.07, -0.03); }).move(x, FLOOR, 0.28); }
  // ── posts
  for (const [s, j] of [[-1, J.postL], [1, J.postR]] as const) g.group(() => {
    g.box(0.52, TOP - FLOOR + 0.1, 0.5, { bevel: 0.05, joint: j }).move(s * 5, FLOOR, 0.02);
    g.box(0.6, 0.5, 0.58, { bevel: 0.03, color: BLACK, joint: j }).move(s * 5, FLOOR, 0.02);
    for (const y of [2.26, 5.35]) g.box(0.57, 0.09, 0.55, { color: GOLD, kind: 'gold', joint: j, line: 'thin' }).move(s * 5, y, 0.02);
    g.box(0.14, TOP - FLOOR, 3.1, { color: DARK, joint: j, shade: 0.6 }).move(s * 4.82, FLOOR, -1.7);
  });
  await ctx.breathe();
  // ── lintel with three niches
  g.group(() => {
    g.box(11.1, 1.2, 0.5, { bevel: 0.05, joint: J.lintel }).move(0, TOP, 0);
    g.box(10.6, 0.13, 0.62, { color: BLACK, joint: J.lintel, bevel: 0.02 }).move(0, TOP - 0.02, 0.02); g.box(11.5, 0.15, 0.86, { color: BLACK, joint: J.lintel, bevel: 0.03 }).move(0, 7.1, 0.06);
    g.box(11.54, 0.04, 0.88, { color: GOLD, kind: 'gold', joint: J.lintel, line: 'thin' }).move(0, 7.155, 0.06);
    for (const [x] of CARDS) { g.box(1.32, 0.98, 0.05, { color: GOLD, kind: 'gold', joint: J.lintel, line: 'thin' }).move(x, 6.06, 0.235); g.box(1.2, 0.86, 0.07, { color: BLACK, joint: J.lintel }).move(x, 6.12, 0.24); g.tube([[x, 7.06, 0.4], [x, 7.0, 0.46], [x + 0.03, 6.95, 0.46], [x + 0.03, 6.93, 0.41]], 0.022, { sides: 5, color: GOLD, kind: 'gold', joint: J.lintel }); }
    cloud(g, -1.12, 6.52, 0.28, 0.62, 1, J.lintel); cloud(g, 1.12, 6.52, 0.28, 0.62, -1, J.lintel); cloud(g, -3.55, 6.55, 0.28, 0.85, 1, J.lintel); cloud(g, 3.55, 6.55, 0.28, 0.85, -1, J.lintel); cloud(g, -4.75, 6.45, 0.28, 0.62, -1, J.lintel); cloud(g, 4.75, 6.45, 0.28, 0.62, 1, J.lintel);
    g.box(9.7, 0.08, 3.1, { color: DARK, joint: J.lintel, shade: 0.55 }).move(0, TOP - 0.05, -1.7);
  });
  // ── roof
  const prof: V2[] = [[1.75, 7.18], [1.2, 7.28], [0.6, 7.48], [0, 7.8], [-0.6, 8.22], [-1.1, 8.58], [-1.5, 8.72], [-1.9, 8.55], [-2.6, 8.1], [-3.6, 7.6]];
  g.group(() => { sweptRoof(g, prof, 6.7, 0.18, { color: TILE, edge: '#3b5566', word, lift: 0.42 }); }, { joint: J.roof, line: 'bold' }).paint({ kind: 'roof', joint: J.roof });
  g.group(() => { g.box(12.4, 0.24, 0.34, { color: '#3b5566', bevel: 0.05, joint: J.roof }).move(0, 8.72, -1.5); for (const s of [-1, 1]) { g.lathe([[0.02, 0], [0.22, 0.02], [0.26, 0.2], [0.12, 0.42], [0, 0.5]], { sides: 8, color: GOLD, kind: 'gold', joint: J.roof }).move(s * 6.2, 8.86, -1.5); } });
  await ctx.breathe();
  // ── gable: one long wave, with the title in it
  const wave = (d: number): V2[] => curve([[-3.7, 7.14 - d * 0.2, 0], [-3.0, 7.22 - d * 0.3, 0], [-2.2, 7.5 - d * 0.7, 0], [-1.2, 8.24 - d, 0], [0, 8.62 - d, 0], [1.2, 8.24 - d, 0], [2.2, 7.5 - d * 0.7, 0], [3.0, 7.22 - d * 0.3, 0], [3.7, 7.14 - d * 0.2, 0]], 30).map((p) => [p[0], p[1]] as const);
  g.group(() => {
    g.plate([...wave(0.0), ...[...wave(0.34)].reverse()], 0.42, { color: '#3b5566', kind: 'roof', joint: J.gable, line: 'bold' }).move(0, 0, 1.62);
    g.plate([...wave(0.32), ...[...wave(0.46)].reverse()], 0.3, { color: GOLD, kind: 'gold', joint: J.gable, line: 'thin' }).move(0, 0, 1.62);
    g.plate([...wave(0.42), [2.9, 7.02], [-2.9, 7.02]], 0.16, { color: RED2, joint: J.gable }).move(0, 0, 1.58);
    g.box(4.0, 0.80, 0.1, { color: BLACK, bevel: 0.02, joint: J.gable }).move(0, 7.13, 1.74); g.box(3.84, 0.66, 0.06, { color: PAPER, kind: 'emissive', shade: 0.8, joint: J.gable, line: 'thin' }).move(0, 7.2, 1.78);
    cloud(g, 0, 8.03, 1.7, 0.7, 1, J.gable);
  });
  await ctx.breathe();
  // ── doors
  for (const [s, j] of [[-1, J.wingL], [1, J.wingR]] as const) g.group(() => {
    g.box(2.64, 4.7, 0.16, { bevel: 0.04, joint: j }).move(s * 1.32, 1.27, 0);
    g.box(2.28, 4.3, 0.06, { color: s < 0 ? PAPER : DARK, kind: s < 0 ? 'emissive' : 'wood', shade: s < 0 ? 0.72 : 1, joint: j, line: 'thin' }).move(s * 1.32, 1.47, 0.08);
    for (const [y, h] of [[1.27, 0.14], [5.83, 0.14]] as const) g.box(2.7, h, 0.22, { color: BLACK, joint: j, bevel: 0.02 }).move(s * 1.32, y, 0.02);
    if (s > 0) { // the card stand, and two drawers
      g.box(1.56, 1.56, 0.06, { color: GOLD, kind: 'gold', joint: j, line: 'thin' }).move(1.32, 3.70, 0.11); g.box(1.42, 1.42, 0.07, { color: BLACK, joint: j, line: 'use' }).move(1.32, 3.77, 0.12); g.box(1.7, 0.1, 0.3, { color: GOLD, kind: 'gold', joint: j }).move(1.32, 3.60, 0.2);
      for (const y of [1.62, 2.54]) { g.box(1.94, 0.8, 0.12, { color: WOOD, joint: j, bevel: 0.02 }).move(1.32, y, 0.1); g.lathe([[0, 0], [0.05, 0], [0.085, 0.03], [0.05, 0.06], [0, 0.065]], { sides: 10, color: GOLD, kind: 'gold', joint: j }).rotX(Math.PI / 2).move(2.06, y + 0.4, 0.22); }
    }
  }).rotY(-s * WING).move(s * 5.42, 0, 0.18);
  // ── rail and ledge
  g.group(() => {
    g.box(11.0, 0.12, 0.14, { color: GOLD, kind: 'wood', joint: J.rail, bevel: 0.03 }).move(0, 1.46, 0.62);
    for (const x of [-5.35, 5.35]) { g.box(0.16, 0.7, 0.16, { color: BLACK, joint: J.rail }).move(x, 0.86, 0.62); g.box(0.16, 0.14, 0.42, { color: BLACK, joint: J.rail }).move(x, 1.4, 0.46); }
    g.box(10.9, 0.1, 0.56, { color: WOOD, joint: J.rail, bevel: 0.025 }).move(0, 0.02, 0.62);
  });
  void r; void circle; await ctx.breathe();
  const house = { value: 1 };
  const p = new Puppet(RIG, g.bake(), houseLit(house));
  ctx.scene.add(p.mesh); p.mesh.frustumCulled = false; ctx.castStill.add(p.shadow); ctx.own(p);
  const at = { x: 0, y: 0, z: 0 }; await ctx.breathe();
  const screen = new Screen(ctx, word); await ctx.breathe();
  // ── curtain: black, green, persimmon, as in every old theatre; a stagehand runs it aside
  const open = { value: 0 }, cg = new Geo(22), n = 24;
  for (let i = 0; i < n; i++) cg.sheet(3, 5, (u, v) => [-HALF - 0.1 + ((i + u) / n) * (HALF * 2 + 0.2), FLOOR + 0.02 + v * (TOP - FLOOR), -0.12], { word, kind: 'cloth', color: ['#2a2430', '#3f7d5c', '#e07a35'][i % 3], id: 40 + (i % 3) }).shade(0.8, 1);
  const curtain = ctx.prop(cg, { shadow: false, material: ctx.own(worldMaterial(stageLit({ double: true, head: 'uniform float uOpen;', uniforms: { uOpen: open }, vert: /* glsl */ `
    { float u = (wp.x + 4.8) / 9.6, k = uOpen, a = u * 50.27; // it runs behind the left post; two folds stay in sight
      wp.x = mix(-4.8, -7.45, k) + u * 9.6 * mix(1., .35, k); wp.z += sin(a) * mix(.035, .09, k) + sin(u * 11. + uTime * 1.3) * .02 * (1. - k); n = normalize(vec3(-cos(a) * mix(.3, .9, k), 0., 1.)); }` }))) });
  const J1 = p.j as Record<string, import('../../core/puppet').Joint>;
  let front = 1; const door = [1, 1], doors = (): void => { for (let i = 0; i < 2; i++) { const a = (1 - front) * 2.78 - 1.94 * (1 - door[i]) * front; (i ? J1.wingR : J1.wingL).ry = i ? -a : a; } };
  const box: Box = {
    puppet: p, mesh: p.mesh, screen, house, curtain: { open, mesh: curtain },
    wing(side, k) { door[side < 0 ? 0 : 1] = k; doors(); p.place(at, 0, 1); ctx.app.shadows.dirty = true; },
    unfold(k) {
      const e = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };
      // first the two doors, as with every paper theatre on a bicycle; then it goes on unfolding, twice as wide, twice again, up and up
      const wing = e(0.02, 0.20), big = 0.46 + 0.54 * e(0.22, 0.52), wide = 0.24 + 0.36 * e(0.22, 0.36) + 0.40 * e(0.38, 0.54), lid = e(0.52, 0.70), gab = e(0.68, 0.82), rail = e(0.82, 1);
      for (const q of ['base', 'floor', 'lintel'] as const) J1[q].sx = wide;
      J1.root.sx = J1.root.sy = J1.root.sz = big;
      J1.postL.x = 5 * (1 - wide); J1.postR.x = -5 * (1 - wide);
      front = wing; doors(); J1.wingL.sx = J1.wingR.sx = 0.655 + 0.345 * Math.max(0, Math.min(1, wing));
      J1.roof.sy = 0.12 + 0.88 * lid; J1.gable.sy = 0.02 + 0.98 * gab; J1.gable.y = (1 - gab) * -0.1; J1.rail.sy = 0.05 + 0.95 * rail; J1.rail.z = (1 - rail) * -0.35;
      p.place(at, 0, 1); ctx.app.shadows.dirty = true;
      const on = wide > 0.985; screen.mesh.scale.set(wide * big, big, big); screen.mesh.visible = true; curtain.scale.set(wide * big, big, big); void on;
    },
    dance(b, k) {
      const s = Math.sin(b * Math.PI), c = Math.abs(s);
      J1.root.y = c * 0.10 * k; J1.root.rz = Math.sin(b * Math.PI * 0.5) * 0.012 * k; J1.wingL.ry = -0.35 * c * k; J1.wingR.ry = 0.35 * c * k; J1.roof.y = c * 0.14 * k; J1.roof.rz = s * 0.02 * k; J1.gable.rz = -s * 0.03 * k; J1.gable.y = c * 0.1 * k;
      p.place(at, 0, 1);
    },
  };
  box.unfold(1);
  return box;
}
/** The boards in front of the stage, on posts in the water. */
export function buildDeck(ctx: SceneCtx, o: { x0: number; x1: number; z0: number; z1: number; water: number; word?: number }): void {
  const g = new Geo(24), n = Math.round((o.x1 - o.x0) / 0.62), w = (o.x1 - o.x0) / n, d = o.z1 - o.z0, cz = (o.z0 + o.z1) / 2;
  g.paint({ kind: 'wood', color: WOOD, word: o.word ?? 0, line: 'thin' });
  g.group(() => { for (let i = 0; i < n; i++) { const e = 0.10 * Math.sin(i * 2.4) + 0.06 * Math.sin(i * 5.1); g.box(w - 0.02, 0.13, d + e, { bevel: 0.02, uv: 1 } as never).move(o.x0 + (i + 0.5) * w, -0.13, cz + e / 2).vary(0.16); } });
  g.paint({ line: 'normal' });
  g.box(o.x1 - o.x0 - 0.2, 0.2, 0.2, { color: DARK }).move((o.x0 + o.x1) / 2, -0.33, o.z1 - 0.35);
  for (let i = 0; i < 6; i++) { const x = o.x0 + 0.5 + (i * (o.x1 - o.x0 - 1)) / 5; g.cyl(0.15, 0.13, 1.5, { sides: 7, color: DARK }).move(x, -1.6, o.z1 - 0.32); const end = i === 0 || i === 5; g.cyl(0.17, 0.15, end ? 0.74 : 0.10, { sides: 7, color: DARK, bevel: 0.02 }).move(x, 0, o.z1 - 0.12); }
  void o.water; ctx.add(g);
}

/** The lit paper at the back: sky from low to top, painted by numbers so that a card can change the hour in half a second. */
export class Screen {
  readonly top = { value: new Vector3(0.62, 0.78, 0.86) };
  readonly low = { value: new Vector3(0.98, 0.90, 0.72) };
  /** x = stars 0..1, y = light behind the paper 0..1, z = sun or moon glow x, w = its strength */
  readonly look = { value: new Vector4(0, 1, 0, 0) };
  readonly mesh: Mesh;
  /** Its surface, for whoever wants to draw it once more (the river). */
  readonly paint: WorldMaterialOptions;
  constructor(ctx: SceneCtx, word: number) {
    const g = new Geo(23); g.sheet(2, 2, (u, v) => [(u - 0.5) * 9.7, FLOOR - 0.05 + v * (TOP - FLOOR + 0.1), BACK], { word, kind: 'paper', color: '#fff6e0', line: 'thin' });
    const o: WorldMaterialOptions = stageLit(this.paint = {
      head: 'uniform vec3 uTopC; uniform vec3 uLowS; uniform vec4 uScreen;', uniforms: { uTopC: this.top, uLowS: this.low, uScreen: this.look },
      surface: /* glsl */ `
        nf = textureLod(uNoise, W.xy * .060 + .27, 0.); nz = textureLod(uNoise, W.xy * .034 + .61, 0.);
        float h = sat((W.y - 1.72) / 4.2), wob = (nf.r - .5) * .10 + (nz.g - .5) * .16;
        C = mix(uLowS, uTopC, smoothstep(.05, .95, h + wob));
        C *= .95 + .10 * nf.g;
        float gl = exp(-pow(length(vec2((W.x - uScreen.z) * .42, (W.y - 4.2) * .55)), 2.)) * uScreen.w; C = mix(C, vec3(1., .96, .82), gl * .65);
        { vec2 q = W.xy * vec2(1.9, 2.1), c = floor(q), f = fract(q) - .5; float r = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5), r2 = fract(r * 91.7), d = length(f - (vec2(r, r2) - .5) * .7); C = mix(C, vec3(1., .97, .86), uScreen.x * step(.62, r2) * smoothstep(.055 + .03 * r, .02, d) * smoothstep(.25, .5, h) * (.75 + .25 * sin(uTime * (1. + r * 2.) + r * 40.))); }`,
      frag: 'tone *= .55;',
    });
    this.mesh = ctx.prop(g, { shadow: false, material: ctx.own(worldMaterial(o)) });
  }
}
void smoothstep;
