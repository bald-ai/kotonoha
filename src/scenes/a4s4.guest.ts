/**
 * The last window: somebody comes down the mountain (docs/design/fourteen-lights.md §6). After "The other one is mine." there is one more light high up on the path, and it
 * moves. From lantern to lantern: with a steady step where the flames are back, slowly where they are not, and before those he stands still, holds up his own light and
 * looks for the way. He arrives in any case. Down at the last lantern he waits until everybody has been named; then he goes on, out of the picture, towards the house.
 *
 *   const guest = new Guest(ctx, far, floor);  guest.come();  guest.hurry();  await guest.there;  await guest.home();
 */
import { BufferAttribute, BufferGeometry, Mesh, Vector4 } from 'three';
import { audio } from '../audio/index.ts';
import type { Light } from '../core/fx';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { flames } from '../game/flames';
import { CH_ALWAYS, clamp, lerp, smoothstep, type V3 } from '../kit/geo';
import type { Far } from './a4s4.far';
import { calm } from './a4s4.ui';

/** Seconds from one lantern to the next: both have their flame · one of them has not, and how long he stands there. */
const QUICK = 4.2, SLOW = 6, LOOK = 2;
/** He stands on the summit for a moment before he goes. */
const FIRST = 3.6;

export class Guest {
  private readonly u = { uAt: { value: new Vector4(0, -99, 0, 0) }, uHow: { value: new Vector4(1, 0, 0, 0) } }; private readonly mesh: Mesh; private readonly lamp: Light;
  /** The way from lantern to lantern, along the ground. */ private readonly way: { a: V3; b: V3; lit: boolean }[] = [];
  private i = -1; private t = 0; private stood = 0; private haste = 0; private lift = 0; private side = 1; private walked = 0; private grow = 0; private gone = false; private leaving = -1; private onLeave: (() => void) | null = null; private arrive!: () => void;
  /** He is down at the last lantern. */ readonly there: Promise<void> = new Promise((r) => { this.arrive = r; });
  /** Where he is, for tests: -1 not here · 0..12 between two lanterns · 13 down · 14 out of the picture. */
  get where(): number { return this.gone ? 14 : this.i; }

  constructor(readonly ctx: SceneCtx, private readonly far: Far) {
    const { feet } = far; for (let k = 0; k + 1 < feet.length; k++) this.way.push({ a: beside(feet[k], k), b: k + 2 < feet.length ? beside(feet[k + 1], k + 1) : STAND, lit: flames.burns(k) && flames.burns(k + 1) });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-2.6, -0.4, 0, 2.6, -0.4, 0, 2.6, 4.0, 0, -2.6, 4.0, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.mesh = ctx.mesh(new Mesh(g, ctx.own(fxMaterial(VERT, FRAG, { ...this.u, uTime: U.uTime, ...ctx.app.pipe.fxUniforms }))), 'fx'); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'guest';
    this.lamp = ctx.light([0, -99, 0], { r: 3.4, color: '#ffc66e', word: CH_ALWAYS }); this.lamp.power = 0; ctx.onUpdate((dt) => this.update(dt));
    ctx.app.report('guest', () => (ctx.gone ? null : { where: this.where, lit: this.way.filter((w) => w.lit).length }));
  }
  /** High up on the path one more light. */
  come(): void { if (this.i >= 0) return; this.i = 0; this.stood = FIRST; this.t = 0; this.mesh.visible = true; }
  /** She is in a hurry, and so is he. */
  hurry(): void { this.haste = Math.min(4, this.haste + 1.7); }
  /** From the last lantern out of the picture, towards the house. */
  async home(): Promise<void> { await this.there; if (this.gone) return; await new Promise<void>((r) => { this.onLeave = r; this.leaving = 0; }); }

  private update(dt0: number): void {
    if (this.i < 0 || this.gone) return; const dt = dt0 * (this.haste > 0 ? 2.6 : 1); this.haste = Math.max(0, this.haste - dt0); this.grow = Math.min(1, this.grow + dt0 / 1.6);
    const n = this.way.length, still = calm(); let moves = false; let p = AT; const w = this.way[Math.min(this.i, n - 1)];
    if (this.leaving >= 0) {
      this.leaving += dt0 / 2.6; const k = Math.min(1, this.leaving), e = this.way[n - 1].b; moves = true; p[0] = e[0] - 2.2 * k; p[1] = e[1] - 4.6 * k * k; p[2] = e[2] + 8 * k; this.side = -1; if (k >= 1) { this.gone = true; this.mesh.visible = false; this.lamp.power = 0; this.onLeave?.(); return; }
    } else if (this.i >= n) { const e = this.way[n - 1].b; p[0] = e[0]; p[1] = e[1]; p[2] = e[2]; this.side = -1; } // he turns round, towards the window
    else if (this.stood > 0) { this.stood -= dt; p = put(w.a); if (this.i === 0 && this.stood > 0.4) this.side = Math.sin(this.stood * 2.2) > 0 ? 1 : -1; else if (!w.lit) this.side = Math.sin(this.stood * 3.0) > 0 ? 1 : -1; }
    else {
      this.t += dt / (w.lit ? QUICK : SLOW); const k = Math.min(1, this.t), s = w.lit ? k : k * k * (3 - 2 * k); moves = true; this.side = w.b[0] > w.a[0] ? 1 : -1; p[0] = lerp(w.a[0], w.b[0], s); p[2] = lerp(w.a[2], w.b[2], s); const y = this.far.ground(p[0], p[2]), q = lerp(w.a[1], w.b[1], s); p[1] = this.i < n - 1 ? Math.max(q, y) : q;
      if (this.t >= 1) { this.t = 0; this.i++; if (this.i >= n) this.arrive(); else if (!this.way[this.i].lit) this.stood = LOOK; }
    }
    const up = !moves && this.i < n ? 1 : 0; this.lift += (up - this.lift) * Math.min(1, dt0 * 5); if (moves) this.walked += dt * (w.lit ? 1.15 : 0.8);
    const size = lerp(1.55, 1.25, clamp(this.i / 12, 0, 1)) * (this.i >= n - 1 ? 1 + 0.05 * (this.i >= n ? 1 : this.t) : 1), swing = still ? 0 : Math.sin(this.walked * Math.PI * 2) * (moves ? 0.16 : 0.03), at = this.u.uAt.value, h = this.u.uHow.value;
    at.set(p[0], p[1] + (still || !moves ? 0 : Math.abs(Math.sin(this.walked * Math.PI * 2)) * 0.05 * size), p[2], size); h.x += (this.side - h.x) * Math.min(1, dt0 * 6); h.y = swing; h.z = this.lift; h.w = moves && !still ? Math.sin(this.walked * Math.PI * 2) : 0;
    const x = (0.62 * h.x + swing) * size, y = (1.12 + 0.62 * this.lift) * size; this.lamp.move(p[0] + x, at.y + y, p[2] + 0.3); this.lamp.power = this.grow * (this.i >= n - 1 ? 1 - 0.5 * (this.i >= n ? 1 : this.t) : 1) * (0.94 + 0.06 * Math.sin(this.ctx.time * 5.1)); this.mesh.visible = this.grow > 0.02;
  }
}
const AT: [number, number, number] = [0, 0, 0], put = (v: V3): typeof AT => { AT[0] = v[0]; AT[1] = v[1]; AT[2] = v[2]; return AT; };
/** Where he waits: on the bank of snow beside the last lantern, between it and the bar of the window. (Its own foot is below the sill; the last piece of the way goes behind the fox.) */
const STAND: V3 = [12.1, -2.75, -23.3];
/** He passes a lantern on our side of it. */
const beside = (f: V3, i: number): V3 => [f[0] + (i % 2 ? 0.9 : -0.9), f[1], f[2] + 0.7];

/** What is left to do when he is out of the picture: steps, a knock, an ear, and the second cup. Nothing else. */
export async function knock(ctx: SceneCtx, o: { ear: (k: number) => void; steam: (k: number) => void }): Promise<void> {
  // six steps in the snow, coming nearer
  for (let i = 0; i < 6; i++) { audio.sfx('step', { on: 'snow', far: 0.7 - 0.1 * i, gain: 0.7 + 0.06 * i, pan: 0.6 - 0.07 * i, band: true }); await ctx.wait(i < 4 ? 0.52 : 0.6 + 0.1 * (i - 4)); }
  await ctx.wait(0.75); audio.sfx('knock', { far: 0.3, gain: 1, pan: 0.2 });
  await ctx.wait(1.25); audio.sfx('ear', { gain: 0.4 }); /* three knuckles, and when the last one has rung out: */ void ctx.tween(0.32, (k) => o.ear(smoothstep(0, 1, k)));
  await ctx.wait(0.9); void ctx.tween(6.5, (k) => o.steam(1 + 0.9 * smoothstep(0, 0.22, k) * (1 - smoothstep(0.45, 1, k))));
  await ctx.wait(3.4); void ctx.tween(1.6, (k) => o.ear(1 - smoothstep(0, 1, k)));
}

const VERT = /* glsl */ `
precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uAt; out vec2 vP; out float vDep;
void main() { vec4 v = viewMatrix * vec4(uAt.xyz, 1.); vDep = -v.z; vP = position.xy; v.xy += position.xy * uAt.w; gl_Position = projectionMatrix * v; }`;
/** A thick coat, a hat with snow on it, and a lantern on a short stick. From this far away it is hardly more than a brush dot under a light. */
const FRAG = /* glsl */ `
precision highp float; in vec2 vP; in float vDep; uniform vec4 uAt, uHow; uniform float uTime; uniform sampler2D tB; uniform vec2 uUse, uOut; layout(location = 0) out vec4 o;
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
void main() {
  float there = 24. / max(textureLod(tB, gl_FragCoord.xy / uOut * uUse, 0.).x, 1e-4); if (there < vDep - 2.4 * uAt.w) discard;
  float px = fwidth(vP.x) * .8, s = uHow.x; vec2 p = vP, L = vec2(.62 * s + uHow.y, 1.12 + .62 * uHow.z), hand = vec2(.36 * s, .98 + .5 * uHow.z);
  float w = mix(.40, .17, smoothstep(.12, 1.18, p.y)), coat = max(abs(p.x) - w, max(p.y - 1.20, .16 - p.y)), legs = min(seg(p, vec2(-.12, .24), vec2(-.12 + .10 * uHow.w, .02)), seg(p, vec2(.12, .24), vec2(.12 - .10 * uHow.w, .02))) - .075, head = length((p - vec2(.02 * s, 1.36)) * vec2(1., .95)) - .19, hat = max(abs(p.x - .02 * s) - mix(.34, .05, smoothstep(1.44, 1.72, p.y)), max(p.y - 1.72, 1.44 - p.y)), arm = seg(p, vec2(.12 * s, 1.05), hand) - .06, rod = seg(p, hand, L + vec2(0., .20)) - .02;
  float d = min(min(min(coat, legs), min(head, hat)), min(arm, rod)), body = smoothstep(px, -px, d), snow = smoothstep(px, -px, max(hat, 1.58 - p.y)) * .85, r = length(p - L), near = exp(-r * 1.6);
  vec3 c = mix(vec3(.045, .055, .12), vec3(.62, .34, .13), near * .45); c = mix(c, vec3(.80, .86, .97), snow);
  float glass = max(abs(p.x - L.x) - .115, abs(p.y - L.y) - .15), core = smoothstep(px, -px, glass), roof = smoothstep(px, -px, max(abs(p.x - L.x) - .16, abs(p.y - L.y - .18) - .035)), a = max(0., 1. - r / 1.5), g = a * a * a * .62; body *= .94;
  c = mix(c, vec3(.06, .05, .08), roof * (1. - body)); body = max(body, roof * .9); c = mix(c, vec3(1., .93, .70), core); body = max(body, core); o = vec4(c * body + vec3(1., .74, .34) * g * (1. - body), body + g * .35 * (1. - body)); if (o.a < .004) discard;
}`;
