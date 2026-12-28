/** 1-1: everything that moves by itself or turns up for a moment. Blank paper, beetle, heron, the eaten leaf, leaves in a ring, drops of water. */
import { InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, Vector3, Vector4 } from 'three';
import { Actor } from '../core/actor';
import { ease } from '../core/ease';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U, worldMaterial } from '../core/materials';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, clamp, curve, Geo, lerp, rgb, rng, smoothstep, TAU, type V3 } from '../kit/geo';
import { CROWN } from '../core/look-palette';
import { EYE_C, LOOK } from './a1s1.plan';

// ------------------------------------------------------------------ blank paper

/**
 * What has not been drawn yet. A sheet stands along x = -5.2, between the first glade and the rest of the valley, and a second one across its far end: pure
 * paper. Towards the drawing the second one gets thinner and thinner, in streaks, like the end of a dry brush: washes trail off, lines break, the painter has
 * stopped there. (One sheet alone, seen along its side, ended the sky and the mountain in a line drawn with a ruler.)
 * It costs less than what it hides. open() lets the drawing run on to the right; the camera walks through that plane afterwards.
 */
export interface Blank { open(seconds?: number): Promise<void>; set(open: boolean): void }
const EDGE = -5.2, BACK = -16.6;
/** The far sheet, from where nothing of it is left to where it is whole. It may not begin farther left: from where she comes in, the mountain must be there with all its three peaks (28 December: the right one was cut off). */
const FAR = [-9.6, -3.4] as const;
const FRAY = /* glsl */ `
  { vec4 q = texture(uNoise, vec2(W.z * .031, W.y * .061)); float st = texture(uPaperT, vec2(W.z * .021, W.y * .19)).a;
    vec3 vd = W - uEye, vr = normalize(vec3(-uFwd.z, 0., uFwd.x));                      // the brush goes over the sheet of paper, not over the valley
    vec2 sp = vec2(dot(vd, vr) / uOpen.z, dot(vd, cross(vr, uFwd)) / uOpen.w) / max(dot(vd, uFwd), .1) * .5 + .5;
    float dry = texture(uPaperT, vec2(sp.x * .10 + .2, sp.y * 1.15)).a, wide = texture(uNoise, vec2(sp.x * .22, sp.y * .55 + .3)).r;
    if (sp.x + (dry - .5) * .55 + (wide - .5) * .42 < uOpen.x) discard;
    if (W.z > ${(BACK + 0.02).toFixed(2)}) { if ((W.z + 15.5) * 1.1 + (q.g - .5) * 2.4 + (st - .5) * 1.4 < -1.6) discard; } else {      // (the side sheet runs into the far one)
      float in_ = (W.x - ${FAR[0].toFixed(2)}) / ${(FAR[1] - FAR[0]).toFixed(1)}, hair = texture(uPaperT, vec2(W.x * .030 + .13, W.y * .30)).a, broad = texture(uNoise, vec2(W.x * .012 + .4, W.y * .055)).r, fine = texture(uPaperT, vec2(W.x * .055, W.y * .95 + .4)).a;
      if (in_ * in_ * 1.10 + (broad - .5) * .85 + (hair - .5) * .46 + (fine - .5) * .20 < .60 + uThin * 1.9) discard; } }`;
const PAPER = `tone = .02 * nz.r; line = 0.; C = vec3(1.); flood = -900.;`;
/** `id`: outline id of the ground, so that no line is drawn where the sheet meets it. */
export function blank(ctx: SceneCtx, id: number): Blank {
  const open = { value: new Vector4(-1, 0, 1, 1) }, thin = { value: 0 }, g = new Geo(3), E = LOOK.A.eye!; let opening = false;
  g.sheet(1, 1, (u, v) => [EDGE, lerp(-6, 30, v), lerp(40, -17, u)], { kind: 'paper', color: '#ffffff', word: 0, id, double: true });
  g.sheet(1, 1, (u, v) => [lerp(FAR[0], FAR[1], u), lerp(-6, 30, v), BACK], { kind: 'paper', color: '#ffffff', word: 0, id, double: true });
  const m = ctx.prop(g, { shadow: false, material: ctx.own(worldMaterial({ uniforms: { uOpen: open, uThin: thin }, head: 'uniform vec4 uOpen; uniform float uThin;', surface: FRAY, frag: PAPER, double: true })) });
  // From look A the mountain must be whole, all three peaks of it: on the way there the far sheet thins out to nothing.
  let at = -1; ctx.onUpdate(() => { if (!m.visible || opening || at === ctx.cam.version) return; at = ctx.cam.version; const c = ctx.cam.cam.position; thin.value = 1 - smoothstep(3.5, 9, Math.hypot(c.x - E[0], c.y - E[1], c.z - E[2])); });
  return {
    async open(seconds = 1.35) { opening = true; await ctx.tween(seconds, (k) => { const c = ctx.cam.cam, t = Math.tan((c.fov * Math.PI) / 360); open.value.x = 0.1 + 1.5 * k; open.value.z = t * c.aspect; open.value.w = t; }, ease.linear); m.visible = false; },
    set(on) { m.visible = !on; open.value.x = on ? 9 : -1; },
  };
}
/** From look C the world behind the dead wood goes quiet: a white sheet washes in behind the trunk. Only near that spot, so that nobody ever sees where the sheet ends. */
export interface Hush { to(k: number, seconds?: number): Promise<void> }
export function hush(ctx: SceneCtx): Hush {
  const a = { value: 0 }, g = new Geo(4), E = EYE_C;
  g.quad([12.35, -1, 30], [12.35, -1, -48], [12.35, 26, -48], [12.35, 26, 30], { kind: 'paper', color: '#ffffff', word: 0, id: 8 });
  const m = ctx.prop(g, { shadow: false, material: ctx.own(worldMaterial({
    uniforms: { uHush: a }, head: 'uniform float uHush;', double: true,
    surface: 'if (texture(uNoise, W.zy * .05).r * .62 + texture(uPaperT, W.zy * vec2(.03, .11)).a * .38 > uHush * 1.15) discard;', frag: PAPER,
  })) });
  m.visible = false;
  let n = 0, level = 0;
  ctx.onUpdate(() => { if (level === 0 && !m.visible) return; const c = ctx.cam.cam.position; a.value = level * smoothstep(11, 3.5, Math.hypot(c.x - E[0], c.y - E[1], c.z - E[2])); m.visible = a.value > 0.01; });
  return { async to(k, seconds = 0.9) { const me = ++n, from = level; await ctx.tween(seconds, (t) => { if (me === n) level = lerp(from, k, t); }); } };
}

// ------------------------------------------------------------------ the beetle

const BEETLE = new Rig([['body', null, [0, 0.07, 0]], ['head', 'body', [0, 0.08, 0.10]], ['a', 'body', [0, 0.06, 0]], ['b', 'body', [0, 0.06, 0]]]);
/** A rhinoceros beetle with somewhere to be. It walks a circle and carries what lies on its back. */
export class Beetle extends Actor {
  readonly body: Puppet<(typeof BEETLE.names)[number]>;
  /** Where a leaf lies. */
  readonly back = { pos: new Vector3() };
  private angle = 0; private stopT = 0; private flipT = -1; private lookT = 0;
  constructor(readonly cx: number, readonly cz: number, readonly r = 2, word = 0) {
    super('beetle');
    const g = new Geo(6), j = BEETLE.id; g.paint({ kind: 'matte', color: '#33261f', word });
    g.group(() => {
      g.sphere(0.115, { seg: 12, joint: j.body }).scale(0.92, 0.62, 1.22).move(0, 0.085, -0.02);
      g.sphere(0.075, { seg: 10, joint: j.body, color: '#3d2c22' }).scale(1.1, 0.7, 0.7).move(0, 0.085, 0.10);
      g.tube([[0, 0.142, 0.09], [0, 0.158, -0.02], [0, 0.13, -0.15]], 0.004, { sides: 4, joint: j.body, color: '#120d0c' });
      g.sphere(0.036, { seg: 8, joint: j.head }).move(0, 0.075, 0.165);
      g.tube(curve([[0, 0.085, 0.185], [0, 0.115, 0.235], [0, 0.165, 0.255], [0, 0.19, 0.243]], 8), (t) => lerp(0.014, 0.008, t), { sides: 5, joint: j.head });
      for (const s of [-1, 1]) g.tube([[0, 0.185, 0.247], [s * 0.028, 0.212, 0.232]], 0.006, { sides: 4, joint: j.head });
    }, { line: 'normal' });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 0.085 - i * 0.085, x = s * 0.085; g.tube([[x, 0.07, z], [x + s * 0.075, 0.105, z + (1 - i) * 0.035], [x + s * 0.125, 0.0, z + (1 - i) * 0.06]], (t) => lerp(0.011, 0.005, t), { sides: 4, joint: (i + (s > 0 ? 1 : 0)) % 2 ? j.a : j.b, line: 'thin' }); }
    this.body = new Puppet(BEETLE, g.bake()); this.wear(this.body);
    this.scale = 1.35; this.along(0);
  }
  private along(dt: number): void { this.angle += dt; this.pos.set(this.cx + Math.sin(this.angle) * this.r, 0, this.cz + Math.cos(this.angle) * this.r); this.yaw = this.angle + Math.PI / 2; }
  /** Stops and thinks about you for so many seconds. */
  halt(seconds: number): void { this.stopT = seconds; }
  /** Falls on its back, waves, gets up again. */
  flip(): void { if (this.flipT < 0) this.flipT = 0; }
  protected override animate(dt: number): void {
    const b = this.body.j;
    this.stopT = Math.max(0, this.stopT - dt);
    const go = this.stopT <= 0 && this.flipT < 0;
    if (go) { this.along(dt * 0.17); this.walked += dt * 0.34; }
    const s = this.walked * 34, w = go ? 1 : this.flipT >= 0 ? 2.2 : 0, t = this.t;
    const q = w > 1 ? t * 15 : s;
    b.a.ry = Math.sin(q) * 0.22 * w; b.b.ry = -Math.sin(q) * 0.22 * w; b.a.y = Math.max(0, Math.cos(q)) * 0.012 * w; b.b.y = Math.max(0, -Math.cos(q)) * 0.012 * w;
    b.body.y = go ? Math.abs(Math.sin(s)) * 0.004 : 0; b.body.rx = 0; b.body.rz = go ? Math.sin(s) * 0.025 : 0; b.head.rx = go ? 0 : -0.35 * smoothstep(0, 0.4, this.lookT);
    this.lookT = go ? 0 : this.lookT + dt; b.head.ry = go ? 0 : Math.sin(t * 1.7) * 0.4;
    if (this.flipT >= 0) {
      this.flipT += dt; const f = this.flipT, over = smoothstep(0.05, 0.32, f) * (1 - smoothstep(2.0, 2.35, f));
      b.body.rz = over * Math.PI + Math.sin(f * 9) * 0.22 * over; b.body.y = over * 0.07 + Math.sin(clamp((f - 2) / 0.35, 0, 1) * Math.PI) * 0.12;
      if (f > 2.6) this.flipT = -1;
    }
    this.back.pos.set(this.pos.x, this.pos.y + 0.25 * this.scale, this.pos.z);
  }
}

// ------------------------------------------------------------------ the heron

const HERON = new Rig([['body', null, [0, 0.62, 0]], ['n1', 'body', [0, 0.70, 0.13]], ['n2', 'n1', [0, 0.86, 0.17]], ['head', 'n2', [0, 1.05, 0.13]], ['wL', 'body', [0.085, 0.74, 0.02]], ['wL2', 'wL', [0.10, 0.70, -0.20]], ['wR', 'body', [-0.085, 0.74, 0.02]], ['wR2', 'wR', [-0.10, 0.70, -0.20]], ['legL', 'body', [0.03, 0.54, -0.02]], ['legR', 'body', [-0.03, 0.54, -0.02]]]);
/** From far away: something white, folded, by the water. */
export class Heron extends Actor {
  readonly body: Puppet<(typeof HERON.names)[number]>;
  /** 0 folded up, head under the wing .. 1 awake, neck long. */
  up = 0;
  private upNow = 0; private tuckT = -1; private flyT = -1;
  private readonly from = new Vector3();
  constructor() {
    super('heron');
    const g = new Geo(12), j = HERON.id, W = '#fbf7ee'; g.paint({ kind: 'paper', color: W, word: 0 });
    // folded paper: a few flat planes, no feathers
    g.group(() => {
      g.soup([0, 0.80, 0.16, 0.10, 0.66, 0.10, 0, 0.52, 0.10, 0, 0.80, 0.16, 0, 0.52, 0.10, -0.10, 0.66, 0.10, 0, 0.80, 0.16, 0.115, 0.70, -0.16, 0.10, 0.66, 0.10, 0, 0.80, 0.16, -0.10, 0.66, 0.10, -0.115, 0.70, -0.16, 0, 0.80, 0.16, 0, 0.74, -0.24, 0.115, 0.70, -0.16, 0, 0.80, 0.16, -0.115, 0.70, -0.16, 0, 0.74, -0.24,
        0.10, 0.66, 0.10, 0.115, 0.70, -0.16, 0, 0.52, 0.10, -0.10, 0.66, 0.10, 0, 0.52, 0.10, -0.115, 0.70, -0.16, 0.115, 0.70, -0.16, 0, 0.60, -0.40, 0, 0.52, 0.10, -0.115, 0.70, -0.16, 0, 0.52, 0.10, 0, 0.60, -0.40, 0.115, 0.70, -0.16, 0, 0.74, -0.24, 0, 0.60, -0.40, -0.115, 0.70, -0.16, 0, 0.60, -0.40, 0, 0.74, -0.24], undefined, { joint: j.body });
      for (const s of [1, -1]) {
        const a = s > 0 ? j.wL : j.wR, b = s > 0 ? j.wL2 : j.wR2;
        g.tri([s * 0.09, 0.79, 0.09], [s * 0.125, 0.70, -0.20], [s * 0.115, 0.58, 0.02], { double: true, joint: a, color: '#f4efe2' });
        g.tri([s * 0.125, 0.70, -0.20], [s * 0.05, 0.56, -0.46], [s * 0.115, 0.58, 0.02], { double: true, joint: b, color: '#efe8d8' });
      }
      g.tube([[0, 0.70, 0.13], [0, 0.78, 0.19], [0, 0.86, 0.17]], (t) => lerp(0.042, 0.03, t), { sides: 5 }).skin(j.n1, j.n2);
      g.tube([[0, 0.86, 0.17], [0, 0.96, 0.12], [0, 1.05, 0.13]], (t) => lerp(0.03, 0.022, t), { sides: 5 }).skin(j.n2, j.head);
      g.sphere(0.036, { seg: 8, joint: j.head }).scale(0.8, 0.85, 1.3).move(0, 1.06, 0.155);
    }, { line: 'bold' });
    g.cone(0.016, 0.17, { sides: 5, joint: j.head, color: '#d9a441' }).rotX(Math.PI / 2).move(0, 1.055, 0.19);
    for (const s of [1, -1]) g.sphere(0.007, { seg: 5, joint: j.head, color: '#15121a', word: CH_ALWAYS }).move(s * 0.026, 1.072, 0.175);
    g.tri([0, 1.088, 0.12], [0.004, 1.06, 0.09], [0, 1.02, -0.05], { double: true, joint: j.head, color: '#2a2630' });
    for (const s of [1, -1]) { const J = s > 0 ? j.legL : j.legR; g.tube([[s * 0.03, 0.56, -0.02], [s * 0.032, 0.28, 0.015], [s * 0.032, 0, -0.01]], 0.0085, { sides: 4, joint: J, color: '#4d4a44', line: 'thin' }); for (const a of [-0.5, 0, 0.5]) g.rod([s * 0.032, 0.006, -0.01], [s * 0.032 + Math.sin(a) * 0.09, 0.004, -0.01 + Math.cos(a) * 0.09], 0.005, { sides: 3, joint: J, color: '#4d4a44', line: 'thin' }); }
    this.body = new Puppet(HERON, g.bake()); this.wear(this.body);
    this.scale = 1.25;
  }
  /** Tucks its head away for a moment. It has seen nothing. */
  tuck(): void { if (this.flyT < 0) this.tuckT = 0; }
  /** Flies off and is gone. */
  fly(): void { if (this.flyT < 0) { this.flyT = 0; this.from.copy(this.pos); } }
  get flown(): boolean { return this.flyT > 5; }
  protected override animate(dt: number): void {
    const b = this.body.j, t = this.t; let up = this.up;
    if (this.tuckT >= 0) { this.tuckT += dt; up = Math.min(up, 0) - 0.4 * Math.sin(clamp(this.tuckT / 2.4, 0, 1) * Math.PI); if (this.tuckT > 2.4) this.tuckT = -1; }
    this.upNow += (up - this.upNow) * Math.min(1, dt * 7);
    const u = clamp(this.upNow, 0, 1), d = 1 - u, k = clamp(-this.upNow, 0, 1), br = Math.sin(t * 1.6) * 0.012;
    // folded: the neck is a flat S and the bill lies on the breast; under the wing: it turns right round
    b.n1.rx = -0.5 * d + br; b.n2.rx = 1.9 * d; b.head.rx = -1.15 * d + 0.05 * u; b.n1.ry = 1.5 * k; b.n2.ry = 0.9 * k; b.head.ry = u * Math.sin(t * 0.7) * 0.5;
    b.n2.y = -0.05 * d; b.head.y = -0.03 * d;
    b.legR.rx = -1.35 * d; b.legR.y = 0.05 * d; b.body.y = br * 0.4; b.body.rx = 0; b.body.rz = 0;
    let f = 0;
    if (this.flyT >= 0) {
      this.flyT += dt; const s = this.flyT, crouch = Math.sin(clamp(s / 0.4, 0, 1) * Math.PI), go = smoothstep(0.3, 0.9, s); f = smoothstep(0.15, 0.4, s);
      const fl = Math.sin(s * (s < 1.6 ? 9.5 : 6)) * (s < 3 ? 1 : 0.6), T = Math.max(0, s - 0.35);
      b.body.y -= crouch * 0.10; b.body.rx = -0.35 * go; b.legL.rx = 1.2 * go; b.legR.rx = 1.25 * go; b.n1.rx = 0.5 * go; b.n2.rx = 0.7 * go; b.head.rx = -0.9 * go; b.head.ry = 0;
      b.wL.rz = f * (0.55 + 0.75 * fl); b.wR.rz = -f * (0.55 + 0.75 * fl); b.wL2.rz = f * (0.2 - 0.55 * Math.cos(s * 9.5)); b.wR2.rz = -b.wL2.rz;
      b.wL.sx = b.wR.sx = 1 + f * 3.4; b.wL.sz = b.wR.sz = 1 + f * 0.6; b.wL.ry = -f * 1.05; b.wR.ry = f * 1.05;
      this.pos.set(this.from.x + T * 1.5 + T * T * 0.55, this.from.y + go * T * 1.15 + T * T * 0.16, this.from.z - T * 0.8 - T * T * 0.55); this.yaw = 2.2;
      if (s > 7) this.visible = false;
    } else { b.wL.rz = b.wR.rz = b.wL2.rz = b.wR2.rz = b.wL.ry = b.wR.ry = 0; b.wL.sx = b.wR.sx = b.wL.sz = b.wR.sz = 1; b.legL.rx = 0; }
  }
}

// ------------------------------------------------------------------ the leaf with two signs

/** Paper, the shape of a leaf, and ink that shines through from the other side. Two signs: that much can be seen. Which ones: never. */
export function eatenLeaf(ctx: SceneCtx): { mesh: Mesh; bite(k: number): void } {
  const k = { value: 0 }, g = new Geo(8), half: [number, number][] = [[0, 0.262], [0.040, 0.222], [0.098, 0.165], [0.152, 0.092], [0.186, 0.008], [0.190, -0.078], [0.160, -0.150], [0.104, -0.186], [0.050, -0.178], [0.012, -0.142]];
  const o: [number, number][] = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y] as [number, number])];
  g.group(() => { g.plate(o, 0.006, { kind: 'paper', color: '#fbf7ee', word: CH_ALWAYS, line: 'bold' }); g.tube([[0, -0.140, 0], [0.012, -0.215, 0.004], [0.034, -0.268, 0]], 0.0065, { sides: 4, color: '#cbb98f', kind: 'paper', word: CH_ALWAYS, line: 'normal' }); }, { oneId: true });
  const m = ctx.prop(g, { shadow: 'live', material: ctx.own(worldMaterial({
    uniforms: { uBite: k }, head: 'uniform float uBite; float bar_(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }', double: true,
    // a rib and veins, and two signs one above the other: they turn too fast, one sees that it is writing and not what it says. Bites are taken from the top
    surface: `vec2 lp = uv; float in_ = step(-.2, lp.y), vein = smoothstep(.0045, .0015, abs(lp.x)) * step(lp.y, .24) * .55; { float q = (lp.y - abs(lp.x) * .85) * 15., v = abs(fract(q) - .5); vein = max(vein, smoothstep(.10, .02, v) * .28 * step(.004, abs(lp.x))); }
      vec2 a = lp + (nf.rg - .5) * .012; float s1 = 1.; for (int i = 0; i < 2; i++) { vec2 c = vec2(0., i == 0 ? .088 : -.050); s1 = min(s1, min(min(bar_(a, c + vec2(0., .036), vec2(.046, .003)), bar_(a, c + vec2(0., i == 0 ? .008 : -.004), vec2(.056, .003))), min(bar_(a, c + vec2(i == 0 ? .004 : -.026, 0.), vec2(.003, .050)), bar_(a, c + vec2(i == 0 ? -.024 : .024, -.022), vec2(.004, .026))))); }
      float blots = smoothstep(.030, -.004, s1); C = mix(C, vec3(.80, .74, .60), vein * in_); C = mix(C, vec3(.30, .28, .30), blots * .70 * in_); if (lp.y > .27 - uBite * .55 + .03 * sin(lp.x * 40.) * step(.01, uBite)) discard;`,
  })) });
  m.visible = false;
  return { mesh: m, bite: (x) => { k.value = x; } };
}

// ------------------------------------------------------------------ red leaves that go round her twice

const RING_V = /* glsl */ `
precision highp float;
in vec3 position; in vec4 seed;
uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uRing; uniform vec3 uFrom, uHer; uniform vec3 uCa, uCb, uCc;   // uRing: seconds, 1 = on
out vec2 vP; out vec3 vC; out float vDep; out float vA;
void main() {
  float t = uRing.x - seed.x * 1.5, come = smoothstep(0., 2.2, t), leave = smoothstep(5.0, 7.4, t);
  vec3 a = uFrom + (seed.yzw - .5) * vec3(5., 3.2, 5.);
  float ang = seed.y * 6.2832 + max(t - 1.0, 0.) * (2.6 + seed.z * .7), rad = mix(2.6, .52 + seed.w * .5, smoothstep(1.2, 3.4, t)) + leave * 3.5;
  vec3 b = uHer + vec3(cos(ang) * rad, .25 + seed.z * 1.1 + .16 * sin(t * 3. + seed.w * 20.) + leave * (2. + seed.y * 2.5), sin(ang) * rad);
  vec3 mid = mix(uFrom, uHer, .5) + vec3(0., 2.4 + seed.w * 1.4, 1.5);
  vec3 p = mix(mix(a, mid, come), mix(mid, b, come), come);
  vA = step(0., t) * (1. - smoothstep(6.3, 7.4, t)) * uRing.y;
  float r = t * (3. + seed.z * 4.) + seed.x * 6.28, f = abs(sin(t * (2.2 + seed.w * 3.) + seed.y * 6.)) * .8 + .2;
  vec2 q = position.xy * vec2(1., f); q = mat2(cos(r), sin(r), -sin(r), cos(r)) * q;
  vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z; e.xy += q * (.055 + .05 * seed.w) * step(.01, vA);
  vP = position.xy; vC = seed.w < .4 ? uCa : seed.w < .75 ? uCb : uCc;
  gl_Position = projectionMatrix * e;
}`;
const RING_F = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in vec3 vC; in float vDep; in float vA; layout(location = 0) out vec4 o;
void main() {
  vec2 p = vP; p.y += .1; float r = length(p), a = atan(p.x, p.y), k = a / .88, i = floor(k + .5), d = abs(k - i) * 2., L = i == 0. ? 1. : abs(i) < 1.5 ? .92 : abs(i) < 2.5 ? .66 : .34, R = mix(.24, L, pow(max(1. - d * 1.02, 0.), 1.35));
  if (vA < .01 || max(R - r, .05 - max(abs(p.x), max(p.y, -p.y - .95))) < 0. || hiddenAt(vDep)) discard;
  o = vec4(vC * (1. - .25 * r) * vA, vA);
}`;
export interface Ring { play(from: V3, her: { pos: Vector3 }): Promise<void> }
export function ring(ctx: SceneCtx, n = 260): Ring {
  const g = new InstancedBufferGeometry(), seed = new Float32Array(n * 4), r = rng(31), c = (i: number) => new Vector3(...rgb(CROWN.maple[i]));
  for (let i = 0; i < seed.length; i++) seed[i] = r();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const u = { uRing: { value: new Vector4() }, uFrom: { value: new Vector3() }, uHer: { value: new Vector3() }, uCa: { value: c(0) }, uCb: { value: c(2) }, uCc: { value: c(4) } };
  const m = new Mesh(g, ctx.own(fxMaterial(RING_V, RING_F, { ...u, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; m.visible = false; ctx.mesh(m, 'fx'); ctx.own(g);
  return { async play(from, her) { u.uFrom.value.set(...from); m.visible = true; await ctx.tween(8.6, (k) => { u.uRing.value.x = k * 8.6; u.uRing.value.y = 1; u.uHer.value.copy(her.pos); }, (t) => t); m.visible = false; } };
}

// ------------------------------------------------------------------ drops

const DROP_V = /* glsl */ `
precision highp float;
in vec3 position; in vec4 seed;
uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uSp; uniform vec4 uSd;   // uSp: place, seconds; uSd: strength, spread, straight up, size
out vec2 vP; out float vDep; out float vA;
void main() {
  float t = uSp.w - seed.w * .10 - uSd.z * seed.x * 1.6, a = seed.x * 6.2832, up = (2.2 + 2.6 * seed.y) * uSd.x, out_ = (.35 + 1.0 * seed.z) * uSd.y;
  vec3 p = uSp.xyz + vec3(cos(a) * out_ * t, up * t - 4.9 * t * t, sin(a) * out_ * t);
  vA = step(0., t) * step(-.25, p.y - uSp.y) * step(uSp.w, 4.);
  vec2 v = vec2(cos(a) * out_, up - 9.8 * t); float l = length(v); vec2 d = v / max(l, .01);
  vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z; vec2 q = position.xy * (.03 + .03 * seed.z) * uSd.w * vec2(.75, 1. + l * .22); q = vec2(q.x * d.y + q.y * d.x, -q.x * d.x + q.y * d.y);
  e.xy += q * vA; vP = position.xy; gl_Position = projectionMatrix * e;
}`;
const DROP_F = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vDep; in float vA; uniform vec3 uCol; layout(location = 0) out vec4 o;
void main() { float r = length(vP); if (vA < .5 || r > 1. || hiddenAt(vDep)) discard; float rim = smoothstep(.62, .9, r); vec3 c = mix(vec3(.99, .98, .95), uCol, rim); o = vec4(c, 1.); }`;
export interface Drops { at(p: V3, o?: { strength?: number; spread?: number; fountain?: boolean; size?: number }): void }
/** A splash, or for `fountain` a jet that keeps coming for two seconds. */
export function drops(ctx: SceneCtx, n = 34): Drops {
  const g = new InstancedBufferGeometry(), seed = new Float32Array(n * 4), r = rng(5); for (let i = 0; i < seed.length; i++) seed[i] = r();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const u = { uSp: { value: new Vector4(0, 0, 0, 99) }, uSd: { value: new Vector4(1, 1, 0, 1) }, uCol: { value: new Vector3(...rgb('#6f93b8')) } };
  const m = new Mesh(g, ctx.own(fxMaterial(DROP_V, DROP_F, { ...u, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; m.visible = false; ctx.mesh(m, 'fx'); ctx.own(g);
  let id = 0;
  return { at(p, o = {}) { const me = ++id; u.uSp.value.set(p[0], p[1], p[2], 0); u.uSd.value.set(o.strength ?? 1, o.spread ?? 1, o.fountain ? 1 : 0, o.size ?? 1); m.visible = true; void ctx.tween(o.fountain ? 3.2 : 1.6, (k) => { if (me === id) u.uSp.value.w = k * (o.fountain ? 3.2 : 1.6); }, (t) => t).then(() => { if (me === id) m.visible = false; }); } };
}
void TAU;
