/**
 * One of the fourteen lights, hiding in a place (docs/design/fourteen-lights.md; which lantern is whose: flames.ts).
 *
 *   g.flame({ at: [3, 1.2, 0], when: () => g.is('ploughed'), act: async (f) => { await f.hop([3.4, 0.2, 1], 0.5); } });
 *
 * A small gold flame with two dots for eyes, somewhere where no lamp belongs. It breathes: bright, dim, bright, then two seconds dim; nothing else in the game does that.
 * When the pointer comes near it ducks, and a moment later it peeps. One click anywhere near it and it is found: its own small scene (`act`), a hop onto her hat, where it
 * sits for a second and warms it, and then up, to its lantern. Where the mountain can be seen (`far`) every light she has found is a point on it, and the new one goes on.
 *
 * It is never asked for: no goal, no hint, no card, no line around it, and every other thing that is under the pointer wins the click (priority -1). Things that would
 * swallow it are named in `over`: as long as it is there, a click on them is a click on it; afterwards they answer as before.
 * One drawing per place; nothing is worked out while it is not there. In a long way round it works the same and belongs to no lantern.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3, Vector4 } from 'three';
import { audio } from '../audio/index.ts';
import type { Sfx, SfxOpts } from '../audio/names';
import type { Actor } from '../core/actor';
import { damp, ease, type Ease } from '../core/ease';
import type { Light } from '../core/fx';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { CH_ALWAYS, clamp, lerp, type V3 } from '../kit/geo';
import { flames, lampOf, N } from './flames';
import { game } from './game';
import { whereTo, type Stage, type Where } from './stage';

export interface FlameDef {
  /** The middle of it. Something that moves takes it along. */
  at: Where;
  /** From which fact on it is there. Left out: from the first moment. */
  when?: () => boolean;
  /** Metres from foot to tip. Never less than 15 pixels in a picture of 720. */
  size?: number;
  /** So many metres towards the viewer when it is asked what covers it: it sits IN something, and something must be seen of it. Its glow always reaches a little further. */
  near?: number;
  /** Ids of things whose click belongs to it as long as it is there. */
  over?: readonly string[];
  /** Real light on what stands around it, by night. false: a place that never has a night. */
  light?: number | false;
  /** The mountain in the background of this place: foot and top of the way up, and how wide it swings. Points stand a little in front of it. */
  far?: { foot: V3; top: V3; wide: number };
  /** Every frame while it hides: a thing glows with it, a hill breathes it in and out. k = how bright it is, 0..1. */
  hide?: (f: Flame, dt: number, k: number) => void;
  /** It sits inside a thing (a fruit, an egg, a block of ice): 1 = only its glow and its eyes are seen, 0 = all of it. */
  veil?: number;
  /** What a click does instead of finding it (one of them wants to be asked for). f.find() finds it. */
  touch?: (f: Flame) => void;
  /** Its own small scene, one or two seconds. It ends where it wants to jump from. */
  act?: (f: Flame) => Promise<void>;
}

/** The fourteen lanterns as they stand on the mountain, from the summit down: how far up, and how far to the side (as in the first picture, prologue.set.ts). */
const PATH: readonly (readonly [number, number])[] = [[1, 0.09], [0.93, -0.1], [0.86, 0.34], [0.775, -0.36], [0.685, 0.6], [0.587, -0.62], [0.48, 0.84], [0.368, -0.86], [0.26, 1], [0.168, -0.73], [0.082, 0.05], [0.03, -0.32], [-0.03, 0.12], [-0.08, 0.3]];
const TOP = [0, 1.1, -0.02] as const, S = { x: 0, y: 0 }, a = new Vector3(), b = new Vector3(), OUT = new Vector3();
/** Seconds of one round of its breath, of the two bright ones in it. */
const ROUND = 3.9, TWO = 1.8;

export class Flame {
  /** The middle of it. Write to it in your act, or use hop(). */
  readonly pos = new Vector3();
  /** (whoever looks at it looks at it, not above it) */
  readonly eyeLevel = 0;
  /** 0 = nothing of it, 1 = as large as it is. */ grow = -0;
  /** 1 = as tall as it is; 0.6 = squashed. */ tall = 1.0001;
  /** Where its eyes look, -1..1. While it hides they follow the pointer. */ lookX = -0; lookY = -0;
  /** 1 = open, 0 = shut. */ lids = 1.0001;
  /** 0..1 */ glow = 0.5;
  /** See FlameDef.veil. */ veil = -0;
  /** away: not there (yet) · hides · found: on its way · gone */
  mode: 'away' | 'hides' | 'found' | 'gone' = 'away';
  private follow: Where | null; private readonly size: number; private readonly lamp: Light | null; private readonly mesh: Mesh;
  private readonly u = { uFlame: { value: new Vector4(0, -99, 0, 0) }, uLook: { value: new Vector4(0, 0, 1, 0) }, uGlow: { value: new Vector4(1, 1, 1, 0.0215) }, uVeil: { value: 0 } };
  private readonly at: InstancedBufferAttribute; private readonly points: number;
  private t = -0; private duck = -0; private near = -0; private giggled = -99; private blink = 1.5; private inPicture = true;
  private readonly def: FlameDef; readonly ctx: SceneCtx;

  constructor(readonly g: Stage, d: FlameDef) {
    const c = (this.ctx = g.ctx); this.def = d; this.follow = d.at; this.size = d.size ?? 0.24; this.veil = d.veil ?? 0; whereTo(d.at, this.pos);
    const n = d.far ? N : 0, q = new InstancedBufferGeometry(), at = (this.at = new InstancedBufferAttribute(new Float32Array((n + 1) * 4), 4)); this.points = n;
    q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('iAt', at); q.instanceCount = n + 1;
    if (d.far) for (let i = 0; i < N; i++) { const [h, s] = PATH[i], { foot, top, wide } = d.far; at.setXYZW(i + 1, lerp(foot[0], top[0], h) + s * wide, lerp(foot[1], top[1], h), lerp(foot[2], top[2], h), flames.burns(i) ? 1 : 0); }
    this.mesh = c.mesh(new Mesh(q, c.own(fxMaterial(VERT, FRAG, { ...this.u, uTime: U.uTime, uNight: U.uNight, ...c.app.pipe.fxUniforms }))), 'fx'); this.mesh.frustumCulled = false; this.mesh.name = 'flame'; this.mesh.visible = false;
    this.lamp = d.light === false ? null : c.light([this.pos.x, this.pos.y, this.pos.z], { r: d.light ?? 1.3, color: '#ffc25e', word: CH_ALWAYS }); if (this.lamp) this.lamp.power = 0;
    if (flames.lit(c.id)) this.mode = 'gone';
    const me = this, e = d.over ?? [];
    c.interact({ id: 'flame', at: { pos: this.pos }, lift: 0, get r() { return 44 / c.cam.pixelsPerMetre(me.pos.x, me.pos.y, me.pos.z); }, remote: true, quiet: true, priority: -1, when: () => this.there && !g.looking, use: () => { this.touched(); } });
    this.over = e; c.onUpdate((dt) => this.update(dt));
  }
  private readonly over: readonly string[];
  /** It hides here, and can be found. */
  get there(): boolean { return this.mode === 'hides' && this.grow > 0.4; }
  /** Is a click on this thing meant for the light in it? */
  claims(id: string): boolean { return this.there && this.over.includes(id); }
  /** A click right on it is a click on it, whatever large thing lies there as well. (Not if it does not come for a click: then the thing is what she needs, II-2.) */
  under(x: number, y: number): boolean { const p = this.pos; if (x < 0 || this.def.touch || !this.ctx.cam.project(p.x, p.y, p.z, S)) return false; return (S.x - x) * (S.x - x) + (S.y - y) * (S.y - y) < 24 * 24; }

  // ───────────────────────────────────────── for the small scenes
  wait(s: number): Promise<void> { return this.ctx.wait(s); }
  tween(s: number, f: (k: number) => void, e?: Ease): Promise<void> { return this.ctx.tween(s, f, e); }
  sfx(name: Sfx, o: SfxOpts = {}): void { audio.sfx(name, { pan: this.g.pan([this.pos.x, this.pos.y, this.pos.z]), ...o }); }
  /** It goes along with this from now on; null = it stays where it is. */
  ride(w: Where | null): void { this.follow = w; }
  /** One hop: down first, up in an arc, and a little flat when it lands. `to` may move meanwhile. */
  async hop(to: Where | (() => Vector3), seconds = 0.5, up = 0.4, quiet = false): Promise<void> {
    this.follow = null; const goal = (): Vector3 => (typeof to === 'function' ? to() : whereTo(to, OUT));
    await this.tween(0.11, (k) => { this.tall = 1 - 0.38 * k; }, ease.soft); if (!quiet) this.sfx('pop', { pitch: 9, gain: 0.32 });
    a.copy(this.pos); const x = a.x, y = a.y, z = a.z;
    await this.tween(seconds, (k) => { const p = goal(); this.pos.set(lerp(x, p.x, k), lerp(y, p.y, k) + Math.sin(k * Math.PI) * up, lerp(z, p.z, k)); this.tall = 1 + 0.34 * Math.cos(k * Math.PI) * (k < 0.5 ? 1 : 0.4); }, ease.linear);
    void this.tween(0.42, (k) => { this.tall = 1 - 0.34 * Math.sin(k * Math.PI * 2.5) * (1 - k) * (1 - k); }, ease.linear);
  }
  /** Its eyes go there. */
  look(x: number, y: number): void { this.lookX = x; this.lookY = y; }

  // ───────────────────────────────────────── found
  touched(): void { if (!this.there) return; if (this.def.touch) this.def.touch(this); else void this.find(); }
  /** She has seen it. */
  async find(): Promise<void> { if (this.mode !== 'hides') return; this.mode = 'found'; flames.light(this.ctx.id); await this.story(); }
  private async story(): Promise<void> {
    const { ctx } = this, her = ctx.player, fox = game.foxMind; this.glow = 1;
    if (her.visible) her.regard(this, 6); if (fox.here) fox.body.regard(this, 5); this.sfx('light', { gain: 0.5, pitch: 5 });
    void this.tween(0.3, (k) => { this.lids = 1 + 0.45 * Math.sin(k * Math.PI); }); // caught
    if (this.def.act) await this.def.act(this); else await this.wait(0.35);
    if (await this.onHat(her)) await this.wait(0.02);
    await this.home();
    if (lampOf(ctx.id) < 0) return; // a light beside a long way round: nobody speaks of it
    const all = flames.all; if (all) void game.tell('lamp.last'); else void game.tell('lamp.first', { loose: true }); // (not over a finale: the next light can say it, too)
  }
  /** The crown of her hat. */
  private hat(her: Actor): Vector3 | null { const p = her.puppets[0] as unknown as { point?(j: string, at: readonly [number, number, number], o: Vector3): Vector3 } | undefined; if (!p?.point || !her.visible) return null; p.point('head', TOP, b); b.y += this.height * 0.42; return b; }
  private get height(): number { return this.size * this.grow; }
  private async onHat(her: Actor): Promise<boolean> {
    const { ctx } = this, h = this.hat(her), busy = her as Actor & { poise?: boolean }; if (!h || !this.seen(h)) return false;
    const d = this.pos.distanceTo(h); await this.hop(() => this.hat(her) ?? this.pos, clamp(0.42 + d * 0.045, 0.5, 1.15), 0.45 + d * 0.09); this.sfx('leaf', { gain: 0.35 });
    const off = ctx.onUpdate(() => { const p = this.hat(her); if (p) this.pos.copy(p); if (!her.walking) busy.poise = true; });
    this.look(0, -0.6); await this.wait(0.55); this.look(0.7, 0.1); await this.wait(0.35); this.look(-0.5, 0.5); await this.wait(0.3); off(); busy.poise = false; return true;
  }
  private seen(p: Vector3): boolean { const w = this.ctx.app; return this.ctx.cam.project(p.x, p.y, p.z, S) && S.x > 0 && S.x < w.width && S.y > 0 && S.y < w.height; }
  /** Up, and out of the picture; or, where one sees the mountain, all the way to its lantern. */
  private async home(): Promise<void> {
    const { ctx, u } = this, c = ctx.cam, i = lampOf(ctx.id), eye = c.cam.position, her = ctx.player; if (her.visible) her.regard(this, 1.6);
    await this.tween(0.13, (k) => { this.tall = 1 - 0.42 * k; }, ease.soft); this.sfx('pop', { pitch: 12, gain: 0.3 }); flames.sing(ctx.id); fx?.trail(this, { kind: 'gold', every: 0.16, seconds: 1.3 });
    const goal = this.points && i >= 0 ? a.set(this.at.getX(i + 1), this.at.getY(i + 1), this.at.getZ(i + 1)).clone() : null, x = this.pos.x, y = this.pos.y, z = this.pos.z, d0 = this.pos.distanceTo(eye);
    if (goal && this.seen(goal)) {
      // along the line of sight: from the hat to a point as far away as the mountain, smaller and smaller
      const from = this.pos.clone().sub(eye).divideScalar(d0), to = goal.clone().sub(eye), d1 = to.length(); to.divideScalar(d1);
      await this.tween(1.9, (k) => { const w = k * k * (3 - 2 * k), d = d0 * Math.pow(d1 / d0, k * k); OUT.copy(from).lerp(to, w).normalize(); this.pos.copy(eye).addScaledVector(OUT, d); this.pos.y += Math.sin(k * Math.PI) * 0.05 * d; this.tall = 1.25 - 0.25 * k; u.uGlow.value.w = lerp(0.0215, 0.006, k); }, ease.linear);
    } else {
      const ppm = c.pixelsPerMetre(x, y, z), far = (c.project(x, y, z, S) ? S.y + 70 : 500) / Math.max(1, ppm), R = c.right, side = Math.sin(x * 3.1 + z) > 0 ? 1 : -1;
      await this.tween(1.25, (k) => { const h = far * k * k, s = side * Math.sin(k * Math.PI * 1.5) * far * 0.07; this.pos.set(x + R.x * s, y + h, z + R.z * s); this.tall = 1.3; }, ease.linear);
    }
    this.mode = 'gone'; if (i < 0 || !this.points) return;
    // its lantern burns again, and stays
    await this.tween(1.1, (k) => { this.at.setW(i + 1, 1 + 2.4 * (1 - k) * (1 - k)); this.at.needsUpdate = true; }, ease.linear);
  }

  // ───────────────────────────────────────── every frame
  private update(dt: number): void {
    const { u, def: d } = this;
    if (this.mode === 'gone') { if (this.grow > 0) { this.grow = 0; u.uFlame.value.w = 0; if (this.lamp) this.lamp.power = 0; } const on = this.points > 0; if (this.mesh.visible !== on) this.mesh.visible = on; return; }
    if (this.mode !== 'found') {
      const now = d.when ? d.when() : true; if (now && this.mode === 'away') { this.mode = 'hides'; this.grow = Math.max(0.001, this.grow); } else if (!now && this.mode === 'hides') this.mode = 'away';
      const to = this.mode === 'hides' ? 1 : 0; if (this.grow !== to) this.grow = Math.abs(this.grow - to) < 0.004 ? to : damp(this.grow, to, to ? 2.2 : 6, dt);
      if (this.grow <= 0) { if (u.uFlame.value.w !== 0) { u.uFlame.value.w = 0; if (this.lamp) this.lamp.power = 0; } const on = this.points > 0; if (this.mesh.visible !== on) this.mesh.visible = on; return; }
      if (this.follow) whereTo(this.follow, this.pos);
      this.t += dt; const r = this.t % ROUND, k = r < TWO ? 0.5 - 0.5 * Math.cos((r / TWO) * Math.PI * 4) : 0; this.glow = 0.36 + 0.64 * k;
      this.shy(dt); d.hide?.(this, dt, this.glow);
    } else if (this.follow) whereTo(this.follow, this.pos);
    if (!this.mesh.visible) this.mesh.visible = true;
    if ((this.blink -= dt) < 0) { this.blink = 1.8 + ((this.t * 7.3) % 1) * 2.6 + 0.3; } const lid = this.blink < 0.1 ? 0.1 : this.lids, h = this.height * (1 - 0.46 * this.duck), v = u.uFlame.value, l = u.uLook.value, w = u.uGlow.value;
    v.x = this.pos.x; v.y = this.pos.y - (this.height - h) * 0.5; v.z = this.pos.z; v.w = h; l.x = this.lookX; l.y = this.lookY; l.z = lid; l.w = this.mode === 'found' ? Math.max(0.25, d.near ?? 0) : d.near ?? 0.05; u.uVeil.value = this.veil;
    w.x = this.glow; w.y = this.tall; w.z = clamp(this.grow * 1.6, 0, 1);
    if (this.lamp) { this.lamp.move(this.pos.x, this.pos.y, this.pos.z); this.lamp.power = this.grow * (0.35 + 0.65 * this.glow); }
  }
  /** The pointer comes near: it makes itself small. After a moment it wants to know who that is. */
  private shy(dt: number): void {
    const q = this.ctx.app.input, on = this.ctx.cam.project(this.pos.x, this.pos.y, this.pos.z, S); this.inPicture = on; let x = 0, y = 0, close = false;
    if (on && q.over && !q.touch && !q.locked) { const dx = q.x - S.x, dy = S.y - q.y, l = Math.sqrt(dx * dx + dy * dy); close = l < 120 * Math.max(1, this.ctx.app.height / 900); const k = 1 / Math.max(60, l); x = dx * k; y = dy * k; }
    if (close) { if (this.near === 0 && this.ctx.time - this.giggled > 5) { this.giggled = this.ctx.time; this.sfx('laugh', { pitch: 17, gain: 0.16 }); } this.near += dt; } else this.near = 0;
    const down = close ? (this.near < 0.6 ? 1 : 0.22) : 0; this.duck = damp(this.duck, down, down > this.duck ? 16 : 7, dt); if (Math.abs(this.duck - down) < 0.002) this.duck = down;
    this.lookX = damp(this.lookX, close && this.near < 0.6 ? 0 : x, 9, dt); this.lookY = damp(this.lookY, close && this.near < 0.6 ? -0.8 : y, 9, dt); this.lids = damp(this.lids, close ? (this.near < 0.6 ? 0.35 : 1.25) : 1, 12, dt);
  }
  report(): unknown { if (this.inPicture) this.ctx.cam.project(this.pos.x, this.pos.y, this.pos.z, S); return { mode: this.mode, grow: Math.round(this.grow * 100) / 100, over: this.over, at: [this.pos.x, this.pos.y, this.pos.z].map((v) => Math.round(v * 100) / 100), x: Math.round(S.x), y: Math.round(S.y) }; }
}

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iAt; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uFlame, uLook, uGlow;
out vec2 vP; out float vDep; flat out vec2 vK;                // K: 0 = the flame, else how bright a lantern on the mountain is · one that is its own
void main() {
  bool far = gl_InstanceID > 0; vec4 v = viewMatrix * vec4(far ? iAt.xyz : uFlame.xyz, 1.); float d = -v.z, page = 2. * d / projectionMatrix[1][1];     // metres in the height of the picture, there
  float h = far ? page * .0062 * step(.01, iAt.w) : max(uFlame.w, page * uGlow.w * step(1e-3, uFlame.w)), R = far ? 3.4 + iAt.w : 3.8; vK = vec2(far ? iAt.w : 0., float(gl_InstanceID) * 1.7); if (!far) h *= min(1., uGlow.z * 1.2);
  vP = position.xy * R; vDep = far ? d : d - uLook.w; v.xy += vP * h; gl_Position = projectionMatrix * v;
}`;
const FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in float vDep; flat in vec2 vK; uniform float uTime, uVeil; uniform vec4 uNight, uLook, uGlow; layout(location = 0) out vec4 o;
uniform sampler2D tB; uniform vec2 uUse; uniform vec2 uOut;
void main() {
  float there = 24. / max(textureLod(tB, gl_FragCoord.xy / uOut * uUse, 0.).x, 1e-4), r = length(vP), nt = uNight.x, px = fwidth(vP.x) * .8;      // there: metres to whatever stands at this spot of the picture
  if (vK.x > 0.) {                                                                                                                                    // a lantern on the mountain, far away
    if (there < vDep * .85) discard; float a = max(0., 1. - r / (3.4 + vK.x)), k = min(vK.x, 1.6) * (.90 + .10 * sin(uTime * 1.9 + vK.y)), c = smoothstep(.62 + px, .34 - px, r), g = a * a * a * .62 * k; if (g + c < .004) discard;
    vec3 gold = mix(vec3(.96, .66, .20), vec3(1., .74, .34), nt); o = vec4(gold * g * (1. - c) + mix(vec3(1., .80, .36), vec3(1., .95, .76), max(nt, .4)) * c * min(k, 1.), mix(g, g * .4, nt) * (1. - c) + c * min(k, 1.)); return;
  }
  vec2 p = vec2(vP.x, vP.y / uGlow.y); float y = p.y + .5, up = clamp(y, 0., 1.), sway = (sin(uTime * 2.7) * .065 + sin(uTime * 7.1 + 1.) * .028) * up * up, x = p.x + sway;
  float w = y > 0. && y < 1. ? 1.06 * sqrt(y) * pow(1. - y, 1.12) : 0., e = w - abs(x), body = there < vDep ? 0. : smoothstep(-px, px, e) * step(1e-3, w);
  float k = clamp(e / .30, 0., 1.), hot = smoothstep(.30, .95, k) * smoothstep(.80, .18, y); vec3 c = mix(vec3(1., .69, .25), vec3(1., .87, .50), smoothstep(.05, .55, k)); c = mix(c, vec3(1., .985, .87), hot); c = mix(c * vec3(.93, .80, .62), c, uGlow.x);
  c = mix(c, mix(vec3(.55, .25, .06), vec3(.86, .46, .13), nt), (1. - smoothstep(.018, .045 + px * .7, e)) * mix(.92, .7, nt));                       // its line
  vec2 at = vec2(.112, -.17) , s = vec2(max(.042, px * .85), max(.066 * uLook.z, px * .7)); vec2 q = vec2(abs(p.x - uLook.x * .055), p.y - uLook.y * .055) - at; float eye = 1. - smoothstep(.75, 1.25, length(q / s)); c = mix(c, vec3(.11, .07, .08), eye); eye *= body; body *= 1. - uVeil * (1. - eye);
  float a = max(0., 1. - r / 3.8), halo = a * a * (.30 + .70 * a) * uGlow.x * smoothstep(-.9, 0., there - vDep + .7); halo *= mix(.78, .88, nt);
  float lit = uVeil * smoothstep(.62, .06, length(vec2(p.x, p.y + .12))) * (.45 + .55 * uGlow.x) * step(-.25, there - vDep) * (1. - eye);                        // the thing it sits in shines from inside
  vec4 g = vec4(mix(vec3(1., .77, .30), vec3(1., .72, .32), nt) * halo, halo * mix(.92, .34, nt)); g = mix(g, vec4(mix(vec3(1., .90, .55), vec3(1., .97, .80), smoothstep(.45, 1., lit)), 1.), lit * .92); o = (vec4(c * body, body) + g * (1. - body)) * uGlow.z; if (o.a + o.r < .004) discard;
}`;
