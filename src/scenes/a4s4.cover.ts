/**
 * The first picture of the game, once more: two mittens, an envelope, the end of a red scarf, snow, lantern light. The same parts (prologue.hold.ts), the
 * same lens, the same painted night. Only now the hands have her colours, and the envelope was never blank.
 *
 *   const c = new Cover(ctx, name, AT);      ctx.cam.cut(c.shot)
 *   c.turn = 0 .. 1    her name .. the side with the flap, which is the picture of the beginning
 *   c.lift = 0 .. 1    the flap opens
 *   c.pitch            how steeply she looks down (radians). Hands and page follow c.root: x right, y up, z towards us, in units of the letter
 *   c.veil = 1 .. 0    the painted night behind her hands dissolves, and the real one is there
 */
import { Euler, Object3D, Quaternion, Vector3, type Mesh, type RawShaderMaterial } from 'three';
import type { Shot } from '../core/camera';
import { worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ink as brush } from '../ink/app';
import type { InkGlyphs } from '../ink/atlas';
import { CH_ALWAYS, Geo, type V3 } from '../kit/geo';
import { verticalForm } from '../lang/kana';
import { coverParts, ENVELOPE } from './prologue.hold';
import { NO_SHADOW, veilMaterial } from './prologue.paint';
import { COVER, PITCH } from './prologue.set';
import { NearSnow } from './prologue.wind';

/** One unit of the letter is 34 mm in the hands of the prologue. */
export const K = 1 / 0.034;
export const ENVELOPE_W = ENVELOPE.w * K, ENVELOPE_H = ENVELOPE.h * K;
const D = Math.PI / 180, UP = new Vector3(0, 1, 0);

export class Cover {
  /** The plane of her hands. */ readonly root = new Object3D();
  readonly shot: Shot;
  turn = 0; lift = 0; pitch = PITCH * D; /** the envelope sinks out of the picture, units */ drop = 0; visible = true;
  private readonly env: Mesh; private readonly flap: Mesh; private readonly tail: Mesh; private readonly back: Mesh; private readonly stamp: Mesh; private readonly flakes: NearSnow; private readonly name: InkGlyphs; private readonly n: number; private readonly size: number;
  private readonly u = { uVeil: { value: 1 }, uWarm: { value: 1.55 } }; private readonly q = new Quaternion(); private readonly q2 = new Quaternion(); private readonly e = new Euler(); private readonly v = new Vector3(); private clock = 0; private shown = -1; private readonly forms: string[];

  constructor(ctx: SceneCtx, name: readonly string[], at: V3) {
    this.root.position.set(...at); const f = COVER.frame!; this.shot = { look: [at[0] + (COVER.look[0]) * K, at[1], at[2]], yaw: 0, pitch: PITCH, fov: COVER.fov ?? 30, frame: [f[0] * K, f[1] * K], parallax: 0.35 };
    const parts = coverParts(), big = (g: Geo): Geo => { for (let i = 0; i < g.nv * 3; i++) g.pos[i] *= K; return g; };
    // white paper in the light of a lantern that stands to the right of her
    const paper = ctx.own(worldMaterial({ double: true, frag: /* glsl */ `
  { vec2 p = W.xy * ${(1 / K).toFixed(5)}; vec4 f = texture(uPaperT, p * 3.1 + W.z * .01), g = texture(uNoise, p * 2.3 + .2); bool white = C.b > .6; float up = .82 + .20 * max(dot(N, normalize(vec3(.25, .75, .60))), 0.);
    vec3 L = vec3(.955, .935, .905) * up + vec3(.15, .070, -.02) * smoothstep(-4., 8., W.x), P = white ? vec3(.985, .960, .905) * (1. + (f.r - .5) * .07 + (g.r - .5) * .06) : C * .70 * (1. + (f.r - .5) * .16);
    pigment(P, .04 + (1. - ao) * .25, W, N, dep, 0., vAux.x, line, flood, vRevX.x, 0.); oA.rgb = P * L * (.86 + .14 * ao); return; }` }));
    this.env = ctx.prop(big(parts.body), { shadow: false, material: paper }); this.flap = ctx.prop(big(parts.flap), { shadow: false, material: paper });
    const cloth = ctx.own(worldMaterial({ double: true, frag: NO_SHADOW + 'C *= vec3(1.10, .92, .90);', vert: `{ float x_ = position.x * ${(1 / K).toFixed(5)}, k = smoothstep(.10, .36, x_), s = uTime * 2.1; vec3 up = normalize(vec3(0., .81, -.59)); wp += (up * k * (.0095 * sin(x_ * 21. - s) + .0045 * sin(x_ * 37. - s * 1.7 + 1.)) + vec3(0., .59, .81) * k * .012 * sin(x_ * 17. - s * .9 + 2.)) * ${K.toFixed(3)}; }` }));
    this.tail = ctx.prop(big(parts.tail), { shadow: false, material: cloth });
    const b = new Geo(11); b.sheet(1, 24, (u, v) => [(u - 0.5) * 3.4, (v - 0.5) * 2.2, 0], { kind: 'sky', id: 0, word: CH_ALWAYS }); for (let i = 0; i < b.nv; i++) { b.uvs[i * 2] = b.pos[i * 3]; b.uvs[i * 2 + 1] = b.pos[i * 3 + 1]; }
    const night = ctx.own(veilMaterial(this.u)); this.back = ctx.prop(big(b), { shadow: false, material: night });
    this.flakes = new NearSnow(ctx, 150, { mid: [at[0] + 0.05 * K, at[1] + 0.17 * K, at[2] + 0.20 * K], box: [0.95 * K, 0.62 * K, 0.62 * K], lens: [0.0021 * K, 0.10 * K, 0.26 * K], speed: [0.030 * K, -0.105 * K, 0.012 * K] });
    // her name, brushed, and a stamp: a small red mountain with a fox in front of it
    this.name = brush.signs(ctx, 14, { big: true }); this.n = name.length; this.forms = name.map((c) => verticalForm(c)); this.size = Math.min(0.96, (ENVELOPE_H - 0.95) / Math.max(1, name.length) / 1.0); for (const c of name) this.name.add(c, { position: [0, 0, 0], size: this.size, color: [0.33, 0.185, 0.085], style: 'ink', wet: 0 });
    this.stamp = ctx.prop(stamp(), { shadow: false, material: paper as RawShaderMaterial });
    ctx.onUpdate((dt) => { if (this.visible) { this.flakes.update(dt); this.clock += dt; this.pose(); } }); this.pose();
  }
  set veil(k: number) { this.u.uVeil.value = k; this.back.visible = this.visible && k > 0.01; this.flakes.amount(Math.min(1, k * 1.6)); }
  /** The scarf blows out of the picture. */
  scarf = 0;
  show(on: boolean): void { this.visible = on; for (const m of [this.env, this.flap, this.tail, this.back, this.stamp, this.flakes.mesh]) m.visible = on; if (!on) for (let i = 0; i < this.n; i++) this.name.setOpacity(i, 0); }

  private put(m: Object3D, x: number, y: number, z: number, turn: number): void { this.q2.setFromAxisAngle(UP, turn); m.position.set(x, y, z).applyQuaternion(this.q2); m.position.y += this.breath - this.drop; m.position.applyQuaternion(this.root.quaternion).add(this.root.position); m.quaternion.copy(this.root.quaternion).multiply(this.q2); }
  private breath = 0;
  pose(): void {
    const { root, env, flap, tail, back, stamp } = this; root.rotation.set(-this.pitch, 0, 0); root.updateMatrixWorld(); this.breath = 0.026 * Math.sin(this.clock * 1.1); const turn = Math.PI * (1 - this.turn);
    this.put(env, 0, 0, 0, turn); this.put(stamp, 0, 0, 0, turn); const a = -2.95 * this.lift, k = Math.min(1, -a / 3); this.put(flap, 0, (ENVELOPE.h / 2 - 0.0006) * K, (0.0046 - 0.0078 * k) * K, turn); this.e.set(a, 0, 0); flap.quaternion.multiply(this.q.setFromEuler(this.e));
    tail.position.set(-0.34 * K * this.scarf, -0.16 * K * this.scarf, 0).applyQuaternion(root.quaternion).add(root.position); tail.quaternion.copy(root.quaternion); tail.visible = this.scarf < 0.99; back.position.set(0, 0, -0.150 * K).applyQuaternion(root.quaternion).add(root.position); back.quaternion.copy(root.quaternion); back.scale.setScalar(0.88);   // nearer than in the prologue, in front of the ground of the real night
    // the name is on the side that looks away from the flap
    const see = Math.max(0, Math.min(1, (Math.cos(turn + Math.PI) - 0.12) * 5)) * (this.drop > 0.5 ? 0 : 1), key = turn * 7 + this.pitch * 13 + this.breath * 29 + this.drop * 31; if (see !== this.seen) { this.seen = see; for (let i = 0; i < this.n; i++) this.name.setOpacity(i, see); } if (see <= 0 || Math.abs(key - this.shown) < 1e-4) return; this.shown = key;
    this.q.setFromAxisAngle(UP, turn + Math.PI); this.q.premultiply(root.quaternion);
    for (let i = 0; i < this.n; i++) { this.v.set(0.1, ((this.n - 1) / 2 - i) * this.size * 1.0, 0.078).applyQuaternion(this.q2.setFromAxisAngle(UP, turn + Math.PI)); this.v.y += this.breath - this.drop; this.v.applyQuaternion(root.quaternion).add(root.position); const q = this.q, bar = this.forms[i] === 'bar'; if (bar) this.q2.copy(q).multiply(QUARTER); const r = bar ? this.q2 : q; this.name.place(i, [this.v.x, this.v.y, this.v.z], [r.x, r.y, r.z, r.w], this.size); }
  }
  private seen = -1;
}
/** ー stands upright in a column. */
const QUARTER = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2);

/** The side with her name: clean paper, and a small stamp. Seen from -z, so everything here is laid out for a viewer who stands there. */
function stamp(): Geo {
  const g = new Geo(17), on = { kind: 'paper', word: CH_ALWAYS, line: 'thin', double: true } as const, w = 0.42, h = 0.50, X = 2.56, Y = 1.46, edge: [number, number][] = [], N = 7, M = 8, notch = 0.036, W2 = ENVELOPE_W / 2, H2 = ENVELOPE_H / 2;
  g.poly([[-W2, -H2, -0.082], [-W2, H2, -0.082], [W2, H2, -0.082], [W2, -H2, -0.082]] as V3[], { ...on, color: '#fffaf0', line: 'bold' });
  const side = (x0: number, y0: number, x1: number, y1: number, n: number, nx: number, ny: number): void => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 0.5) / n; edge.push([x0 + (x1 - x0) * a, y0 + (y1 - y0) * a], [x0 + (x1 - x0) * b + nx * notch, y0 + (y1 - y0) * b + ny * notch]); } };
  side(-w, -h, w, -h, N, 0, 1); side(w, -h, w, h, M, -1, 0); side(w, h, -w, h, N, 0, -1); side(-w, h, -w, -h, M, 1, 0);
  let z = -0.10; const p = (list: readonly (readonly [number, number])[], color: string): void => { g.poly(list.map(([x, y]) => [X - x, Y + y, z] as V3), { ...on, color }); z -= 0.014; }; p(edge, '#fff6e4');
  p([[-0.33, -0.41], [0.33, -0.41], [0.33, 0.41], [-0.33, 0.41]], '#c4543c'); p([[-0.33, -0.41], [0.33, -0.41], [0.33, -0.14], [0.12, 0.05], [0.03, 0.19], [-0.10, 0.04], [-0.33, -0.16]], '#6f93bd'); p([[0.03, 0.19], [0.10, 0.075], [0.04, 0.10], [-0.01, 0.06], [-0.055, 0.09]], '#fffaf0');
  p([[-0.17, -0.38], [-0.16, -0.21], [-0.23, -0.09], [-0.205, 0.03], [-0.15, -0.045], [-0.10, 0.03], [-0.085, -0.10], [0.0, -0.18], [0.07, -0.38]], '#fffaf0'); p([[0.05, -0.36], [0.15, -0.32], [0.21, -0.16], [0.12, -0.22], [0.03, -0.29]], '#fffaf0'); p([[0.155, -0.23], [0.21, -0.12], [0.205, -0.19]], '#2a2226');
  return g;
}
