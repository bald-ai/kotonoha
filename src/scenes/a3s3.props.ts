/**
 * III-3: small things with a part of their own. The crank handle a dog digs up, a ball of snow that becomes somebody, a heart of red paper, a notebook with
 * three drawings, a coat that walks about, a thunder cloud that is embarrassed, a shadow that barks.
 */
import { BufferAttribute, BufferGeometry, Mesh, Vector3, type RawShaderMaterial } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { LanternOne, LOOKS } from '../chars/lantern';
import type { Actor } from '../core/actor';
import { ease } from '../core/ease';
import { FX_HIDE } from '../core/look';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { fxMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { circle, Geo, lerp, TAU, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { C, P } from './a3s3.plan';
import type { Shed } from './a3s3.shed';
import { BRASS, IR, TIMBER } from './a3s3.shed';

const heartShape = (r: number, n = 26): V2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU; return [r * 1.05 * Math.sin(t) ** 3, r * (0.8125 * Math.cos(t) - 0.3125 * Math.cos(2 * t) - 0.125 * Math.cos(3 * t) - 0.0625 * Math.cos(4 * t))]; });
const v = new Vector3();
const LIT = /* glsl */ `{ vec3 own = vCol.rgb * (.90 + .16 * nz.g) * vec3(1.02, .985, .92); C = uNight.x < .02 ? own : shine(own, N, W); tone *= .30; shadeOf *= .2; lum = 0.; }`;
/** Cloth in the beam that comes in from the left. */
const WOOL = /* glsl */ `{ float k = .62 + .52 * max(dot(N, normalize(vec3(-.62, .46, .64))), 0.) + .10 * (nz.g - .5); vec3 own = vCol.rgb * k; C = uNight.x < .02 ? own : shine(own, N, W); tone *= .55; shadeOf *= .3; lum = 0.; }`;

export class Props {
  readonly handleAt = new Vector3(0, -50, 0);
  handle!: Mesh; ball!: Mesh; heart!: Mesh; private book!: Mesh; private pages: Mesh[] = []; private cloak!: Mesh; private cloud!: Mesh; private moon!: Mesh; private dog!: Mesh; private jaw!: Mesh; snow!: LanternOne; kettle!: Mesh;
  constructor(readonly ctx: SceneCtx, readonly shed: Shed) {}
  build(): void {
    // paper in the light of a lamp: it has its own colours, whatever the night does
    const page0 = this.ctx.own(perStage(worldMaterial({ head: '//PAGE', frag: LIT }), '//PAGE', '', ''));
    const { ctx } = this, mk = (seed: number, word: number, f: (g: Geo) => void, o: { shadow?: 'still' | 'live' | false; material?: RawShaderMaterial } = {}): Mesh => { const g = ctx.geo(seed); g.paint({ word }); f(g); const m = ctx.prop(g, { shadow: o.shadow ?? false, material: o.material }); m.visible = false; return m; };
    this.handle = mk(51, 63, (g) => { g.group(() => { g.box(0.17, 0.17, 0.13, { ...BRASS, bevel: 0.015 }).move(0, -0.085, 0); g.beam([0, 0, 0.02], [0, 0.62, 0.02], 0.085, 0.06, { ...IR }); g.cyl(0.055, 0.055, 0.30, { sides: 9, color: '#b5452a', kind: 'wood', bevel: 0.01 }).rotX(Math.PI / 2).move(0, 0.60, 0.0); }, { line: 'use' }); });
    this.ball = mk(52, C.ground, (g) => { g.ico(1, 3, { color: '#f7f8f4', kind: 'snow', line: 'bold' }).noise(0.09, 1.7).smooth(70); }, { shadow: 'live' });
    this.heart = mk(53, 63, (g) => { g.group(() => { g.plate(heartShape(0.30), 0.20, { color: INK.scarf, kind: 'paper', bevel: 0.055, crease: 60, line: 'bold' }); g.tube(heartShape(0.315, 22).map((p) => [p[0], p[1], 0] as V3), 0.026, { closed: true, sides: 5, ...BRASS }); g.cyl(0.05, 0.05, 0.05, { sides: 8, ...BRASS }).move(0, 0.10, 0); g.rod([0, 0.15, 0], [0, 0.28, 0], 0.018, { ...BRASS }); for (const s of [-1, 1]) g.sphere(0.022, { seg: 6, ...BRASS }).move(s * 0.12, 0.02, 0.105); }, { oneId: false }); });
    this.kettle = mk(54, C.chika, (g) => { g.group(() => { g.lathe([[0.13, 0], [0.21, 0.05], [0.23, 0.14], [0.18, 0.24], [0.09, 0.28], [0, 0.28]], { sides: 16, color: '#5f7f86', kind: 'metal', crease: 50 }); g.sphere(0.03, { seg: 6, ...BRASS }).move(0, 0.30, 0); g.tube([[0.20, 0.10, 0], [0.30, 0.17, 0], [0.35, 0.27, 0]], (t) => 0.036 - 0.014 * t, { sides: 7, color: '#5f7f86', kind: 'metal' }); g.tube(Array.from({ length: 9 }, (_, i) => { const a = lerp(0.35, Math.PI - 0.35, i / 8); return [Math.cos(a) * 0.17, 0.24 + Math.sin(a) * 0.17, 0] as V3; }), 0.014, { sides: 5, ...IR }); }, { line: 'normal' }); }); this.kettle.visible = true; this.kettle.position.set(P.sled[0] + 0.1, 0.36, P.sled[2]); this.kettle.rotation.y = -0.5;
    this.snow = ctx.actor(new LanternOne({ ...LOOKS.snowman, size: 2.1, word: C.heap }, 'snowman'), [P.ball[0], 0, P.ball[2]], -0.25); this.snow.visible = false;
    // the notebook: three spreads, everything on them cut out of paper
    const paper = '#f4ead2', W = 1.55, H = 1.12, sheet = (g: Geo): void => { g.sheet(12, 5, (a, b) => { const x = (a - 0.5) * 2 * W, e = Math.abs(a - 0.5) * 2; return [x, (b - 0.5) * 2 * H, 0.03 - 0.10 * Math.exp(-((e / 0.10) ** 2)) + 0.05 * Math.sin(e * 3)]; }, { color: paper, kind: 'paper', line: 'bold', double: true }); };
    this.book = mk(55, 63, (g) => { g.box(2 * W + 0.16, 2 * H + 0.16, 0.05, { color: '#6d3a2c', kind: 'cloth', bevel: 0.02, line: 'bold' }).move(0, -H - 0.08, -0.12); sheet(g); g.box(0.05, 0.9, 0.02, { color: INK.scarf, kind: 'cloth', line: 'thin' }).move(0.35, -H - 0.75, -0.05); }, { material: page0 });
    const machine = (g: Geo, x: number, y: number, s: number, arm = 0): void => { g.group(() => { g.plate([[-0.20, 0], [0.20, 0], [0.24, 0.30], [0.16, 0.42], [-0.16, 0.42], [-0.24, 0.30]], 0.02, { color: '#4d6f86' }); g.plate([[-0.15, 0.44], [0.15, 0.44], [0.16, 0.70], [0.10, 0.78], [-0.10, 0.78], [-0.16, 0.70]], 0.02, { color: '#5c8098' }); g.plate(circle(0.065, 12).map((p) => [p[0], 0.63 + p[1]] as V2), 0.03, { color: '#ffd98c', line: 'thin' }); for (const e of [-1, 1]) g.plate([[e * 0.12 - 0.05, -0.24], [e * 0.12 + 0.05, -0.24], [e * 0.12 + 0.05, 0.02], [e * 0.12 - 0.05, 0.02]], 0.015, { color: '#3f5a6c' }); g.beam([0.22, 0.34, 0], [0.42, 0.34 + arm * 0.5, 0], 0.05, 0.02, { color: '#8a4a30' }); g.beam([0.42, 0.34 + arm * 0.5, 0], [0.46 + 0.1 * arm, 0.05 + arm * 1.0, 0], 0.045, 0.02, { color: '#8a4a30' }); }).scale(s).move(x, y, 0.05); };
    const lampPost = (g: Geo, x: number, y: number, h: number, on: boolean): void => { g.plate([[x - 0.02, y], [x + 0.02, y], [x + 0.02, y + h], [x - 0.02, y + h]], 0.012, { color: '#2b2430', line: 'thin' }).move(0, 0, 0.045); g.plate([[x - 0.055, y + h], [x + 0.055, y + h], [x + 0.08, y + h + 0.15], [x - 0.08, y + h + 0.15]], 0.02, { color: on ? '#ffcf7a' : '#9aa4b0', line: 'thin' }).move(0, 0, 0.05); };
    const page = (f: (g: Geo) => void): void => { this.pages.push(mk(56 + this.pages.length, 63, (g) => { g.paint({ kind: 'matte', line: 'normal' }); g.group(() => f(g)).move(0, 0, 0.075); }, { material: page0 })); };
    page((g) => { // a stone, an otter and a lantern build somebody big
      machine(g, 0.42, -0.42, 1.35, 0.1); g.plate([[-1.32, -0.62], [-0.98, -0.62], [-0.94, -0.42], [-1.02, -0.20], [-1.18, -0.14], [-1.32, -0.26], [-1.38, -0.44]], 0.02, { color: '#9aa39a' }).move(0, 0, 0.05); g.plate([[-1.30, -0.21], [-1.15, -0.11], [-1.00, -0.22], [-1.1, -0.16]], 0.02, { color: '#74b088', line: 'thin' }).move(0, 0.03, 0.06);
      g.plate([[-0.82, -0.62], [-0.50, -0.62], [-0.54, -0.30], [-0.60, -0.05], [-0.72, -0.05], [-0.80, -0.30]], 0.02, { color: '#dba14a' }).move(0, 0, 0.05); g.plate([[-0.80, -0.02], [-0.66, 0.12], [-0.52, -0.02]], 0.02, { color: '#8a6a4c' }).move(0, 0, 0.06); g.plate([[-0.34, -0.62], [-0.10, -0.62], [-0.14, -0.36], [-0.30, -0.36]], 0.02, { color: '#33538a' }).move(0, 0, 0.05); g.plate(circle(0.12, 14).map((p) => [-0.22 + p[0], -0.24 + p[1]] as V2), 0.02, { color: '#ffcf7a' }).move(0, 0, 0.06); g.beam([-0.55, 0.0, 0.05], [0.12, 0.42, 0.05], 0.035, 0.015, { color: TIMBER }); g.beam([-0.18, -0.4, 0.06], [0.1, -0.1, 0.06], 0.03, 0.015, { color: TIMBER });
    });
    page((g) => { machine(g, -0.15, -0.36, 1.05, 0.9); for (const [x, h, on] of [[-1.30, 0.75, true], [-0.88, 0.6, true], [0.62, 0.72, true], [1.05, 0.62, false], [1.38, 0.78, false]] as const) lampPost(g, x, -0.66, h, on); for (const [x, c] of [[-1.08, '#cf4c28'], [-0.62, '#2f7d68'], [0.85, '#dba14a']] as const) { g.plate([[x - 0.07, -0.66], [x + 0.07, -0.66], [x + 0.05, -0.50], [x - 0.05, -0.50]], 0.015, { color: c, line: 'thin' }).move(0, 0, 0.05); g.plate(circle(0.065, 10).map((p) => [x + p[0], -0.43 + p[1]] as V2), 0.015, { color: '#ffd98c', line: 'thin' }).move(0, 0, 0.05); g.beam([x + 0.05, -0.54, 0.05], [x + 0.13, -0.40, 0.05], 0.02, 0.01, { color: c, line: 'thin' }); } });
    page((g) => { // two hearts side by side, one of a machine, one of a person
      machine(g, -0.92, -0.62, 0.95, 0.05); for (const [x, c] of [[-0.40, '#b5452a'], [0.42, INK.scarf]] as const) g.plate(heartShape(0.30), 0.03, { color: c, bevel: 0.008 }).move(x, 0.16, 0.055); g.tube(heartShape(0.315, 20).map((p) => [p[0] - 0.40, p[1] + 0.16, 0.075] as V3), 0.02, { closed: true, sides: 4, ...BRASS, line: 'thin' });
      g.plate([[0.78, -0.88], [1.12, -0.88], [1.05, -0.52], [0.85, -0.52]], 0.02, { color: '#e9e2cf' }).move(0, 0, 0.05); g.plate(circle(0.13, 14).map((p) => [0.95 + p[0], -0.40 + p[1]] as V2), 0.02, { color: '#fbf7ee' }).move(0, 0, 0.055); g.plate([[0.70, -0.36], [0.95, -0.16], [1.20, -0.36]], 0.02, { color: '#d9c79a' }).move(0, 0, 0.065); g.plate([[0.82, -0.56], [1.08, -0.56], [1.08, -0.50], [0.82, -0.50]], 0.02, { color: INK.scarf, line: 'thin' }).move(0, 0, 0.07); g.plate([[1.06, -0.56], [1.42, -0.66], [1.40, -0.58], [1.08, -0.50]], 0.015, { color: INK.scarf, line: 'thin' }).move(0, 0, 0.07);
    });
    // a coat for somebody eight metres tall. On her it is a house with sleeves: a hat's tip looks out above, a tail below
    const wool = this.ctx.own(perStage(worldMaterial({ head: '//WOOL', frag: WOOL }), '//WOOL', '', '')), cut: readonly V2[] = [[0.90, 0], [0.93, 0.05], [0.84, 0.42], [0.63, 0.84], [0.55, 1.08], [0.47, 1.30], [0.30, 1.43], [0.20, 1.46]];
    const wide = (y: number): number => { for (let i = 1; i < cut.length; i++) if (y <= cut[i][1]) { const p = cut[i - 1], q = cut[i]; return lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1] || 1)); } return 0.2; }, front = (x: number, y: number, out = 0.02): V3 => { const r = wide(y) + out; return [x, y, Math.sqrt(Math.max(0, r * r - x * x)) * 0.86]; };
    this.cloak = mk(60, 63, (g) => { const B = '#3d6298', D = '#22365c', GOLD = '#d59a35'; g.paint({ kind: 'cloth', line: 'normal' });
      const folds = (p: [number, number, number]): void => { const a = Math.atan2(p[0], p[2]), f = 1 + 0.055 * Math.max(0, 1 - p[1] / 1.0) * Math.sin(a * 8 + 1.5); p[0] *= f; p[2] *= f * 0.86; };
      g.lathe(cut, { sides: 32, color: B, crease: 60, line: 'bold' }).warp(folds); g.lathe([[0.915, 0.0], [0.955, 0.02], [0.935, 0.13], [0.895, 0.14]], { sides: 32, color: GOLD }).warp(folds); g.lathe([[0.60, 0.80], [0.665, 0.81], [0.645, 0.92], [0.59, 0.93]], { sides: 24, color: '#6b3f2a' }).warp((q) => { q[2] *= 0.86; }); g.box(0.17, 0.15, 0.03, { ...BRASS }).move(...front(0, 0.79, 0.045));
      g.tube([0.12, 0.35, 0.6, 0.79].map((y) => front(0, y, 0.012)), 0.013, { sides: 4, color: D, line: 'thin' }); g.tube([0.94, 1.1, 1.25, 1.36].map((y) => front(0, y, 0.012)), 0.013, { sides: 4, color: D, line: 'thin' }); for (const y of [0.30, 0.52, 0.72, 1.00, 1.18]) for (const e of [-1, 1]) g.sphere(0.042, { seg: 8, ...BRASS, line: 'thin' }).move(...front(e * 0.15, y, 0.02));
      for (const e of [-1, 1]) { g.tube([[e * 0.34, 1.27, 0.0], [e * 0.70, 1.10, 0.08], [e * 0.98, 0.66, 0.18], [e * 1.10, 0.14, 0.30]], (t) => 0.15 + 0.06 * t, { sides: 11, color: B, line: 'bold' }); g.tube([[e * 1.075, 0.27, 0.27], [e * 1.105, 0.10, 0.31]], 0.235, { sides: 11, color: GOLD }); g.sphere(1, { seg: 9, color: '#3a2a2a', kind: 'matte' }).scale(0.10, 0.07, 0.15).move(e * 0.17, 0.05, 0.80); }
      g.lathe([[0.22, 1.40], [0.36, 1.43], [0.45, 1.66], [0.41, 1.68], [0.28, 1.47]], { sides: 18, color: GOLD }); g.cone(0.36, 0.27, { sides: 16, color: '#fbf7ee', kind: 'paper' }).move(0, 1.50, 0.02);
      g.tube([[-0.45, 0.12, 0.30], [-0.80, 0.13, 0.46], [-1.08, 0.20, 0.52], [-1.30, 0.36, 0.50], [-1.42, 0.58, 0.45], [-1.44, 0.74, 0.42]], (t) => 0.045 + 0.125 * Math.sin(Math.min(1, t * 1.02) * Math.PI), { sides: 12, color: '#fbf9f4', kind: 'matte', line: 'bold' }).smooth(80);
    }, { material: wool });
    // a thunder cloud, about as big as a cushion. It is sorry
    this.cloud = mk(61, 63, (g) => { g.group(() => { for (const [x, y, r] of [[0, 0, 0.42], [-0.42, -0.06, 0.32], [0.44, -0.05, 0.34], [-0.2, 0.22, 0.30], [0.22, 0.24, 0.28]] as const) g.ico(r, 2, { color: '#7e8aa8', kind: 'matte' }).noise(0.05, 3).move(x, y, 0); }, { oneId: true, line: 'bold' }); for (const s of [-1, 1]) g.sphere(1, { seg: 7, color: INK.sumi, kind: 'ink' }).scale(0.035, 0.06, 0.02).move(s * 0.13, 0.02, 0.40); for (const s of [-1, 1]) g.sphere(1, { seg: 7, color: '#e08a94', line: 'thin' }).scale(0.07, 0.04, 0.015).move(s * 0.25, -0.08, 0.385); g.tube([[-0.04, -0.09, 0.41], [0, -0.075, 0.415], [0.04, -0.09, 0.41]], 0.010, { sides: 4, color: INK.sumi, kind: 'ink' }); });
    // a patch of moonlight on the front of the shed, and in it the shadow of a hand that looks like a dog
    const flat = (pts: readonly V2[], tris: readonly (readonly [number, number, number])[], frag: string): Mesh => { const g = new BufferGeometry(), a = new Float32Array(pts.length * 3); pts.forEach((p, i) => { a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = 0; }); g.setAttribute('position', new BufferAttribute(a, 3)); g.setIndex(tris.flat() as number[]); const m = ctx.mesh(new Mesh(g, ctx.own(fxMaterial(`precision highp float; in vec3 position; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out float vDep; out vec2 vP; void main() { vP = position.xy; vec4 e = viewMatrix * modelMatrix * vec4(position, 1.); vDep = -e.z - .06; gl_Position = projectionMatrix * e; }`, `precision highp float;${FX_HIDE} in float vDep; in vec2 vP; uniform float uK; layout(location = 0) out vec4 o; void main() { if (hiddenAt(vDep)) discard; ${frag} }`, { uK: { value: 0 }, ...ctx.app.pipe.fxUniforms }))), 'fx'); m.frustumCulled = false; m.visible = false; return m; }, DARK = 'float a = smoothstep(1., .82, length((vP * 1.12 - vec2(.10, .12)) / 2.15)) * uK; if (a < .004) discard; o = vec4(vec3(.020, .030, .085) * a, .93 * a);';
    this.moon = flat([[-1, -1], [1, -1], [1, 1], [-1, 1]], [[0, 1, 2], [0, 2, 3]], 'float r = length(vP), a = smoothstep(1., .84, r + .035 * sin(atan(vP.y, vP.x) * 9.)) * uK * (.80 + .20 * smoothstep(1., 0., r)); if (a < .004) discard; o = vec4(vec3(.66, .75, .93) * a * .95, a * .88);');
    this.dog = flat([[-2.2, -1.35], [-0.35, -0.42], [0.10, -0.14], [0.95, -0.02], [1.30, 0.10], [1.34, 0.32], [1.10, 0.46], [0.50, 0.56], [0.28, 0.82], [0.02, 1.42], [-0.26, 0.92], [-0.52, 1.36], [-0.70, 0.74], [-1.10, 0.22], [-2.2, -0.45]], [[0, 1, 14], [1, 13, 14], [1, 2, 13], [2, 12, 13], [2, 10, 12], [10, 11, 12], [2, 8, 10], [8, 9, 10], [2, 7, 8], [2, 3, 7], [3, 6, 7], [3, 5, 6], [3, 4, 5]], DARK); this.jaw = flat([[-0.40, -0.44], [0.08, -0.10], [0.90, -0.10], [0.98, -0.24], [0.40, -0.42], [-0.20, -0.62]], [[0, 5, 1], [5, 4, 1], [1, 4, 2], [4, 3, 2]], DARK);
  }

  // ───────────────────────────────────────── the handle

  async handleOut(at: V3, to: Vector3): Promise<void> { const { ctx, handle: h } = this, x = at[0] + (to.x - at[0]) * 0.35, z = at[2] + (to.z - at[2]) * 0.35 + 0.35; h.visible = true; audio.sfx('clank', { pitch: 6 }); await ctx.tween(0.6, (t) => { h.position.set(lerp(at[0], x, t), 0.1 + Math.sin(t * Math.PI) * 1.0, lerp(at[2], z, t)); h.rotation.set(-1.35, 0, t * 7); }, ease.linear); audio.sfx('clank'); fx.puff([x, 0.1, z], { size: 0.5, quiet: true }); this.handleRest([x, 0.12, z]); }
  handleRest(at: V3 | 'peg' | null): void { const h = this.handle; if (at === null) { h.visible = false; this.handleAt.set(0, -50, 0); return; } h.visible = true; if (at === 'peg') { h.position.set(P.crank[0], P.crank[1], P.crank[2] + 0.20); h.rotation.set(0, 0, 0.4); this.handleAt.set(0, -50, 0); return; } h.position.set(...at); h.rotation.set(-1.35, 0, 0.7); this.handleAt.set(at[0], at[1] + 0.1, at[2]); }
  async handleTo(her: Vector3): Promise<void> { const h = this.handle, a = h.position.clone(); await this.ctx.tween(0.45, (t) => { h.position.set(lerp(a.x, her.x, t), lerp(a.y, her.y + 0.7, t) + Math.sin(t * Math.PI) * 0.4, lerp(a.z, her.z, t)); h.scale.setScalar(1 - 0.75 * t); }); h.scale.setScalar(1); this.handleRest(null); }
  async handlePeg(): Promise<void> { const h = this.handle, p = this.ctx.player.pos, a = new Vector3(p.x, p.y + 0.8, p.z); h.visible = true; await this.ctx.tween(0.55, (t) => { h.position.set(lerp(a.x, P.crank[0], t), lerp(a.y, P.crank[1], t) + Math.sin(t * Math.PI) * 0.3, lerp(a.z, P.crank[2] + 0.20, t)); h.rotation.set(0, 0, 0.4 + (1 - t) * 4); }); this.handleRest('peg'); }
  turnHandle(a: number): void { this.handle.rotation.z = a; }

  // ───────────────────────────────────────── somebody made of snow

  snowman(live: boolean): void { this.ball.visible = false; this.snow.visible = true; this.snow.settle('stand'); if (live) void this.snow.play('surprise'); }

  // ───────────────────────────────────────── the notebook

  /** `on`: she still looks at it. */
  async notebook(again: boolean, on: () => boolean): Promise<void> {
    const { ctx, book, pages } = this, at = new Vector3(P.drawers.note + 1.3, P.liftTop + 1.35, P.shed.z1 - 0.5), from = new Vector3(P.drawers.note, P.drawers.y + 0.4, P.drawers.z + 0.6); audio.sfx('page'); const look = async (s: number): Promise<void> => { const t0 = ctx.time; await ctx.until(() => !on() || ctx.time - t0 > s); };
    const put = (m: Mesh, t: number): void => { m.position.lerpVectors(from, at, t); m.position.y += Math.sin(t * Math.PI) * 0.4; m.scale.setScalar(0.15 + 0.85 * t); m.rotation.set(-0.10, -0.05, (1 - t) * 1.6); };
    book.visible = true; await ctx.tween(0.65, (t) => put(book, t)); let i = 0;
    for (const m of pages) { if (!on()) break; m.visible = true; m.position.copy(book.position); m.rotation.copy(book.rotation); m.scale.set(0.02, 1, 1); await ctx.tween(0.35, (t) => m.scale.set(0.02 + 0.98 * t, 1, 1)); if (i === 1 && !again) this.told(); await look(i === 2 ? 0.2 : again ? 1.2 : 2.2); if (i === 2 && on()) { await this.hearts(); await look(1.2); } audio.sfx('page', { pitch: i * 2 }); await ctx.tween(0.25, (t) => m.scale.set(1 - 0.98 * t, 1, 1)); m.visible = false; i++; }
    await ctx.tween(0.4, (t) => put(book, 1 - t)); book.visible = false;
  }
  told: () => void = () => { /* the line of the narrator */ };
  /** The two hearts on the last page each say their word. */ hearts: () => Promise<void> = async () => { /* set by the scene */ };
  /** Middle of the open book. */ get bookAt(): Vector3 { return this.book.position; }

  // ───────────────────────────────────────── the coat

  async coat(her: Courier, fox: Actor): Promise<void> {
    const { ctx, cloak: c } = this, y = her.pos.y, x0 = her.pos.x, z0 = her.pos.z; c.visible = true; c.scale.setScalar(1); await ctx.tween(0.55, (t) => { c.position.set(x0, y + 2.6 * (1 - t * t), z0 + 0.05); c.rotation.set(0.2 * (1 - t), 0, 0.2 * Math.sin(t * 5)); }, ease.linear); audio.sfx('pof'); audio.sfx('leaves', { gain: 0.4 }); her.visible = false; void fox;
    const dir = x0 < P.lift[0] - 1 ? 1 : -1; await ctx.wait(0.5); for (const [d, s] of [[0.9, 0.75], [-0.4, 0.55]] as const) { const a = c.position.x, b = x0 + d * dir; await ctx.tween(s, (t) => { c.position.x = lerp(a, b, t); c.position.y = y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.05; c.rotation.z = Math.sin(t * Math.PI * 4) * 0.09; }); audio.sfx('step', { on: 'wood', gain: 0.5 }); await ctx.wait(0.12); }
    audio.sfx('sneeze', { pitch: 3 }); await ctx.tween(0.2, (t) => { c.scale.set(1 + 0.1 * Math.sin(t * Math.PI), 1 - 0.12 * Math.sin(t * Math.PI), 1); }); await ctx.wait(0.35); her.visible = true; her.pos.x = c.position.x; void her.play('shake'); const a = c.position.x, b = P.drawers.coat; await ctx.tween(0.7, (t) => { c.position.set(lerp(a, b, t), y + 0.2 + 1.5 * t + Math.sin(t * Math.PI) * 0.5, lerp(z0, P.drawers.z + 0.4, t)); c.scale.setScalar(1 - 0.75 * t); c.rotation.y = t * 3; }); c.visible = false; audio.sfx('pof', { gain: 0.4 });
  }

  // ───────────────────────────────────────── weather in a mouth, a shadow that barks

  async thunder(mouth: Vector3, on: () => boolean): Promise<void> {
    const { ctx, cloud: c } = this; if (c.visible) return; c.visible = true; const x = mouth.x - 1.5, y = mouth.y + 1.2, z = mouth.z + 0.8, a = mouth.clone(); audio.sfx('pof', { pitch: -5 }); await ctx.tween(1.1, (t) => { c.position.set(lerp(a.x, x, t), lerp(a.y, y, t), lerp(a.z, z, t)); c.scale.setScalar(0.15 + 0.85 * t); }, ease.back);
    let t = 0; const stop = ctx.onUpdate((dt) => { t += dt; c.position.set(x + Math.sin(t * 0.8) * 0.25, y + Math.sin(t * 1.3) * 0.08, z); c.rotation.z = Math.sin(t * 1.7) * 0.06; c.rotation.y = 0.35 * Math.sin(t * 0.7); if (dt > 0 && Math.floor(t / 1.6) !== Math.floor((t - dt) / 1.6)) fx.drip([c.position.x, c.position.y - 0.3, c.position.z]); }); await ctx.until(() => !on()); stop(); await ctx.tween(0.6, (k) => { c.position.lerp(mouth, k); c.scale.setScalar(1 - 0.95 * k); }); c.visible = false;
  }
  /** Where the shadow's mouth is: its bark comes out there. */ readonly muzzle: V3 = [12.55, 3.62, P.shed.z1 + 0.35];
  async shadowDog(on: () => boolean): Promise<void> {
    const { ctx, dog: d, jaw: j, moon: l } = this, all = [l, d, j]; if (d.visible) return; const uk = all.map((m) => (m.material as unknown as { uniforms: { uK: { value: number } } }).uniforms.uK), x = 11.35, y = 3.35, z = P.shed.z1 + 0.16; for (const m of all) { m.visible = true; m.matrixAutoUpdate = false; } let t = 0, k = 0, off = false;
    const lay = (m: Mesh, dx: number, dy: number, dz: number, r: number, size: number): void => { m.position.set(x + dx, y + dy, z + dz); m.rotation.set(0, 0, r); m.scale.setScalar(size); m.updateMatrix(); m.matrixWorld.copy(m.matrix); }; lay(l, 0, 0, 0, 0, 2.15);
    await new Promise<void>((done) => { const stop = ctx.onUpdate((dt) => { t += dt; k += ((off ? 0 : 1) - k) * (1 - Math.exp(-dt * 6)); const c = t % 0.99, o = Math.max(0, Math.sin(Math.min(1, c / 0.25) * Math.PI)) + Math.max(0, Math.sin(Math.max(0, Math.min(1, (c - 0.33) / 0.25)) * Math.PI)); lay(d, -0.10, -0.12 + 0.05 * o, 0.02, 0.10 * o, 1.12); lay(j, -0.10, -0.12, 0.03, -0.42 * o, 1.12); for (const u of uk) u.value = k; if (!on()) off = true; if (off && k < 0.03) { stop(); done(); } }); }); for (const m of all) m.visible = false; void v;
  }
}
export { Q };
