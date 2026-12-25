/**
 * Small life in every place, without anybody having to put it there: paper sparrows by day, round snow birds in the snow, fireflies at the river by night.
 *
 *   Birds hop and peck where there is room, fly up before her feet and come down somewhere else. When she stands still they come back, and after a while
 *   one of them sits down on her hat. Fireflies drift about, gather round whoever stands still, and scatter when she walks on.
 *
 * One mesh, one draw call and one program per place, about 1,200 triangles. All motion is worked out on the graphics card from where, when and how far a bird
 * flew last; the processor writes a dozen numbers when one takes off and otherwise looks five times a second whether her feet are near. They stand on the floor
 * plan (Nav), away from everything that can be used and from everybody. A place that wants none: ctx.quiet = true in build().
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import type { App } from '../core/app';
import { bus } from '../core/events';
import { FX_HIDE } from '../core/look';
import { fxMaterial, live, U, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { Geo } from '../kit/geo';
import { dice } from './curves';

type Kind = 'sparrow' | 'enaga' | 'firefly';
/** Who lives where. Places that are one small room, or full of people, have none. */
const HOMES: Record<string, readonly [Kind, number]> = {
  a1s1: ['sparrow', 7], a1s2: ['sparrow', 5], a1s3: ['sparrow', 7], a1s4: ['sparrow', 6], a1s5: ['sparrow', 7],
  a2s1: ['firefly', 16], a2s2: ['firefly', 18], a2s3: ['firefly', 10], a2s4: ['firefly', 18], a2f: ['firefly', 20],
  a3s2: ['enaga', 6], a3s3: ['enaga', 7], a3s4: ['enaga', 5], a4s1: ['sparrow', 5], a4s2: ['enaga', 7], a4s3: ['enaga', 4],
};

/** The places on the long way round (docs/EXPANSION.md), by act. */
const DETOUR: readonly (readonly [Kind, number])[] = [['sparrow', 6], ['firefly', 14], ['enaga', 5], ['enaga', 5]];

/** A folded bird, facing +Z, 1 high. The joint says which part a corner belongs to: 0 body, 1 head, 2 / 3 wings, 4 tail. */
function bird(kind: Kind): InstancedBufferGeometry {
  const g = new Geo(5), round = kind === 'enaga', main = round ? '#fbf8f0' : '#c39a6c', back = round ? '#e4d9d4' : '#8f5f3e', INK = '#1b191d';
  const id = 4;
  if (round) { // a snowball with a tail
    g.sphere(0.40, { seg: 9, color: main, kind: 'paper', id, joint: 0 }).scale(1, 0.94, 1.04).move(0, 0.42, 0);
    for (const x of [0.15, -0.15]) g.sphere(0.05, { seg: 5, color: INK, kind: 'ink', id, joint: 0 }).move(x, 0.55, 0.345);
    g.cone(0.045, 0.11, { sides: 4, color: INK, kind: 'ink', id, joint: 0 }).rotX(1.57).move(0, 0.47, 0.38);
  } else {
    g.sphere(0.30, { seg: 7, color: main, kind: 'paper', id, joint: 0 }).scale(0.92, 0.88, 1.35).rotX(-0.35).move(0, 0.38, -0.02);
    g.sphere(0.20, { seg: 6, color: '#f1e6cf', kind: 'paper', id, joint: 0 }).move(0, 0.40, 0.20);
    g.sphere(0.20, { seg: 7, color: back, kind: 'paper', id, joint: 1 }).move(0, 0.74, 0.28);
    g.cone(0.06, 0.16, { sides: 4, color: INK, kind: 'ink', id, joint: 1 }).rotX(1.6).move(0, 0.73, 0.44);
    for (const x of [0.12, -0.12]) g.sphere(0.04, { seg: 5, color: INK, kind: 'ink', id, joint: 1 }).move(x, 0.79, 0.41);
  }
  const sx = round ? 0.30 : 0.18, sy = round ? 0.50 : 0.50;
  for (const s of [1, -1]) g.box(0.60, 0.04, 0.34, { color: back, kind: 'paper', id, joint: s > 0 ? 2 : 3 }).taper(1).move(0.30, 0, -0.03).warp((p) => { p[2] *= 1 - 0.75 * (p[0] / 0.6); p[2] -= 0.16 * (p[0] / 0.6); p[0] = s * (p[0] + sx); p[1] += sy; });
  g.box(round ? 0.09 : 0.17, 0.04, round ? 0.60 : 0.42, { color: round ? '#3a3336' : back, kind: 'paper', id, joint: 4 }).move(0, round ? 0.44 : 0.36, round ? -0.62 : -0.55);
  const b = g.bake({ noBounds: true }), part = b.getAttribute('bone'), uv = b.getAttribute('uv'), out = new InstancedBufferGeometry();
  for (let v = 0; v < uv.count; v++) uv.setXY(v, part.getX(v), 0);
  for (const k of ['position', 'normal', 'color', 'aux', 'uv']) out.setAttribute(k, b.getAttribute(k)); out.setIndex(b.index!);
  return out;
}

const HEAD = /* glsl */ `
in vec4 iA; in vec4 iB; in vec4 iC;   // A where from, when it took off · B where to, seconds in the air (0 = it is not here) · C which one 0..1, height in metres, how high it flies, 1 = it sits still (on a hat)
float dice(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec2 steps(float i, float s) { return i < .5 ? vec2(0.) : (vec2(dice(i * 1.7 + s * 91.), dice(i * 2.3 + s * 47.)) - .5) * .62; }`;
const BODY = /* glsl */ `
{
  float part = floor(uv.x + .5), t = uTime - iA.w, L = max(iB.w, .01), k = clamp(t / L, 0., 1.), s = iC.x, S = iB.w > 0. ? iC.y : 0., pitch = 0., turn = 0., flap = -1.15, yaw = atan(iB.x - iA.x, iB.z - iA.z);
  vec3 P;
  if (k < 1.) {
    float e = mix(k, k * k * (3. - 2. * k), .7), up = sin(e * 3.1416); P = mix(iA.xyz, iB.xyz, e) + vec3(sin(t * 3.1 + s * 40.) * .22, 0., cos(t * 2.3 + s * 20.) * .22) * up; P.y += iC.z * up;
    flap = sin(t * (40. + s * 9.) + s * 9.) * 1.05 + .15; pitch = -.55 * cos(e * 3.1416);
  } else {                                                      // two hops, a look round, a peck or two
    float T = 1.7 + s * 1.9, c = (t - L) / T, i = floor(c), f = c - i, m = clamp(f / .24, 0., 1.), go = 1. - iC.w; vec2 a = steps(max(i - 1., 0.), s) * go, b = steps(i, s) * go;
    if (i > .5 && go > .5) yaw = atan(b.x - a.x, b.y - a.y);
    P = iB.xyz + vec3(mix(a.x, b.x, m), abs(sin(m * 6.2832)) * .32 * iC.y * step(.5, i) * go, mix(a.y, b.y, m));
    turn = (dice(i * 3.1 + s) - .5) * 1.9 * smoothstep(.28, .32, f) * (1. - smoothstep(.92, .98, f)); float q = step(.45, dice(i * 5.3 + s * 3.)) * go * step(.42, f) * step(f, .84); pitch = q * max(0., sin((f - .42) * 45.)) * .95; turn *= 1. - q;
    flap = -1.15 + .5 * max(0., 1. - (t - L) * 5.) + .10 * abs(sin(m * 6.2832));
  }
  vec3 q = position, w = normal; float sx = \${SX}, sy = .50;
  if (part > 1.5 && part < 3.5) { float g = part < 2.5 ? 1. : -1., c = cos(flap), i = sin(flap), x = (q.x - g * sx) * g, y = q.y - sy; q = vec3(g * (sx + x * c - y * i), sy + x * i + y * c, q.z); w = vec3(g * -i, c, 0.); }
  else if (part > .5 && part < 1.5) { float c = cos(turn), i = sin(turn), z = q.z - .24; q = vec3(q.x * c + z * i, q.y, z * c - q.x * i + .24); }
  else if (part < .5) yaw += turn * .25;
  float c = cos(pitch), i = sin(pitch), y = q.y - .18; q = vec3(q.x, .18 + y * c - q.z * i, y * i + q.z * c); w = vec3(w.x, w.y * c - w.z * i, w.y * i + w.z * c);
  c = cos(yaw); i = sin(yaw); wp = P + S * vec3(q.x * c + q.z * i, q.y, q.z * c - q.x * i); n = vec3(w.x * c + w.z * i, w.y, w.z * c - w.x * i);
  if (S <= 0.) wp = vec3(0., -999., 0.); ax.w = 4. * (3. + floor(s * 58.)) + mod(ax.w, 4.);
}`;

const FLY_VERT = /* glsl */ `
precision highp float; precision highp int;
in vec3 position; in vec4 iA; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime, uCalm; uniform vec4 uHer[2]; uniform vec4 uRevX[32];
out vec2 vP; out float vDep; flat out vec2 vK;
void main() {
  float s = iA.w, t = uTime + s * 70.; vec3 c = iA.xyz + vec3(sin(t * .31 + s * 40.) * 1.3 + sin(t * .73) * .5, sin(t * .53 + s * 23.) * .5, cos(t * .27 + s * 31.) * 1.2 + sin(t * .61) * .4);
  float r = .45 + .75 * fract(s * 13.), a = t * (.35 + .5 * fract(s * 7.)), w = fract(s * 17.) * .6, g = smoothstep(w, w + .4, uCalm) * step(distance(iA.xyz, uHer[0].xyz), 13.);
  c = mix(c, uHer[0].xyz + vec3(cos(a) * r, .35 + 1.1 * fract(s * 29.) + .16 * sin(t * 1.3), sin(a) * r), g);
  float glow = pow(.5 + .5 * sin(t * (.9 + s * .8)), 2.); vK = vec2(.12 + .88 * glow, clamp(abs(uRevX[0].x) * 1.6, 0., 1.)); vP = position.xy;
  vec4 v = viewMatrix * vec4(c, 1.); vDep = -v.z; v.xy += position.xy * .22; gl_Position = projectionMatrix * v;
}`;
const FLY_FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in float vDep; flat in vec2 vK; layout(location = 0) out vec4 o;` + FX_HIDE + /* glsl */ `
void main() {
  if (hiddenAt(vDep)) discard; float r = length(vP); if (r > 1.) discard;
  float core = smoothstep(.17, .08, r), halo = pow(1. - r, 2.6) * .55; vec3 light = vec3(.86, 1., .42);
  vec4 lit = vec4(light * (core * 1.0 + halo) * vK.x, core * .85 * vK.x), ink = vec4(vec3(.11, .10, .12) * core * .6 * vK.x, core * .6 * vK.x);   // before the night has its colour they are specks of ink
  o = mix(ink, lit, vK.y); if (o.a + o.g < .004) discard;
}`;

const h = new Vector3(), v = new Vector3(), S0 = { x: 0, y: 0 };
class Flock {
  private readonly a: InstancedBufferAttribute; private readonly b: InstancedBufferAttribute; private readonly c: InstancedBufferAttribute;
  private readonly to: Vector3[] = []; private readonly down: number[] = [];
  private seed: number; private next = 0; private still = 0; private invite = 3; private hat = -1; private heard = -9; private calm = 0;
  constructor(readonly ctx: SceneCtx, readonly kind: Kind, readonly n: number, private readonly mesh: Mesh, private readonly uCalm: { value: number } | null) {
    const g = mesh.geometry as InstancedBufferGeometry; this.a = g.getAttribute('iA') as InstancedBufferAttribute; this.b = g.getAttribute('iB') as InstancedBufferAttribute; this.c = g.getAttribute('iC') as InstancedBufferAttribute;
    let k = 7; for (const x of ctx.id) k = (k * 31 + x.charCodeAt(0)) % 9973; this.seed = k;
    const min = ctx.def.shots.main, flies = kind === 'firefly', q = [new Vector3()];
    for (let i = 0; i < n; i++) {
      const at = new Vector3(0, -999, 0); this.to.push(at); let ok = false;
      for (let t = 0; t < 40 && !ok; t++) ok = this.room(at, flies ? 0.2 : 0.5) && (t > 25 || (q[0].copy(at), ctx.cam.holds(min, q, 0.03))) && Object.values(ctx.def.spawns).every((s) => Math.hypot(s.at[0] - at.x, s.at[2] - at.z) > 2.6);
      const s = (i + 0.5) / n;
      if (flies) this.a.setXYZW(i, at.x, ok ? at.y + 0.5 + this.rnd() * 1.3 : -999, at.z, s);
      else { const w = this.rnd() * 6.28; this.a.setXYZW(i, at.x - Math.sin(w), at.y, at.z - Math.cos(w), -30 - this.rnd() * 9); this.b.setXYZW(i, at.x, at.y, at.z, ok ? 1 : 0); this.c.setXYZW(i, s, (kind === 'enaga' ? 0.19 : 0.20) * (0.9 + 0.2 * this.rnd()), 1, 0); this.down.push(ok ? 0 : 1e9); }
    }
  }
  private rnd(): number { return dice(++this.seed % 9973, 11); }
  /** Some free place on the floor, away from people and from everything that can be used. */
  private room(out: Vector3, room: number): boolean {
    const c = this.ctx; if (!c.nav.some(this.rnd(), room, out)) return false;
    for (const i of c.items.list) if (Math.abs(i.pos.x - out.x) < 1.1 && Math.abs(i.pos.z - out.z) < 1.1 && !i.def.quiet) return false;
    for (const a of c.actors) if (a.visible && Math.abs(a.pos.x - out.x) < 0.9 && Math.abs(a.pos.z - out.z) < 0.9) return false;
    return true;
  }
  private seen(p: Vector3): boolean { const a = this.ctx.app; return a.cam.project(p.x, p.y, p.z, S0) && S0.x > 0 && S0.x < a.width && S0.y > 0 && S0.y < a.height; }
  private fly(i: number, x: number, y: number, z: number, arc: number, still: number, delay = 0): void {
    const p = this.to[i], d = Math.hypot(x - p.x, y - p.y, z - p.z), t = U.uTime.value + delay, L = Math.min(3.4, Math.max(0.7, d / 4.4)); this.a.setXYZW(i, p.x, p.y, p.z, t); this.b.setXYZW(i, x, y, z, L); this.c.setZ(i, arc); this.c.setW(i, still); p.set(x, y, z); this.down[i] = this.ctx.time + delay + L;
  }
  /** Up and away from (x, z). */
  private startle(i: number, x: number, z: number, delay: number): void {
    const p = this.to[i], c = this.ctx; if (this.hat === i) { this.hat = -1; (c.player as Busy).poise = false; } let ok = false;
    for (let t = 0; t < 14 && !ok; t++) { if (!this.room(v, 0.5)) continue; const d = Math.hypot(v.x - x, v.z - z), e = Math.hypot(v.x - p.x, v.z - p.z); ok = d > 4 && e > 2 && e < 15 && (t > 9 || this.seen(v)); }
    if (ok) this.fly(i, v.x, v.y, v.z, 0.7 + Math.hypot(v.x - p.x, v.z - p.z) * 0.12, 0, delay);
    else { const a = Math.atan2(p.x - x, p.z - z); this.fly(i, p.x + Math.sin(a) * 15, p.y + 9, p.z + Math.cos(a) * 15, 0.4, 0, delay); this.down[i] = c.time + 12 + this.rnd() * 8; } // out of the picture for a while: they come back by themselves
    if (c.time - this.heard > 0.5) { this.heard = c.time; const s = c.cam.project(p.x, p.y, p.z, S0) ? Math.max(-1, Math.min(1, (S0.x / c.app.width) * 2 - 1)) * 0.7 : 0; audio.sfx('wings', { gain: 0.22, pitch: 7, pan: s }); }
  }
  /** Somebody has clicked the ground here. */
  poke(x: number, z: number): void { if (this.uCalm) return; let k = 0; for (let i = 0; i < this.n; i++) if (this.ctx.time > this.down[i] && i !== this.hat && Math.hypot(this.to[i].x - x, this.to[i].z - z) < 0.9) this.startle(i, x, z, 0.04 + 0.07 * k++); }
  update(dt: number): void {
    const c = this.ctx, her = c.player, moves = her.gait > 0.12 || her.walking; this.still = moves || !her.visible ? 0 : this.still + dt;
    if (this.uCalm) { if (this.called > 0) this.called -= dt; const w = this.still > 2.5 || this.called > 0 ? 1 : 0; if (this.calm !== w) { this.calm = w ? Math.min(1, this.calm + dt / (this.called > 0 ? 1.5 : 7)) : Math.max(0, this.calm - dt / 1.3); this.uCalm.value = this.calm; } return; }
    if ((this.next -= dt) > 0) return; this.next = 0.12; const now = c.time, p = her.pos; let near = 0, up = 0;
    let fox: Actor | null = null; for (let i = 0; i < c.actors.length; i++) { const x = c.actors[i]; if (x.name === 'fox' && x.visible) fox = x; }
    for (let i = 0; i < this.n; i++) {
      if (now < this.down[i]) continue; const q = this.to[i];
      if (this.hat === i) { if (now > this.down[i] && !moves) (her as Busy).poise = true; if (moves || (her as Busy).act || now > this.down[i] + 9) this.startle(i, p.x, p.z, 0); continue; }
      if (q.y > p.y + 7) { if (this.room(v, 0.5) && Math.hypot(v.x - p.x, v.z - p.z) > 4.5) this.fly(i, v.x, v.y, v.z, 0.5, 0); else this.down[i] = now + 2; continue; }
      const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 2) near++;
      if (Math.abs(q.y - p.y) < 2 && (moves ? d < 1.35 + 0.8 * ((i * 0.37) % 1) : d < 0.4)) this.startle(i, p.x, p.z, 0.05 * up++);
      else if (fox && fox.gait > 0.2 && Math.hypot(q.x - fox.pos.x, q.z - fox.pos.z) < 0.85) this.startle(i, fox.pos.x, fox.pos.z, 0.05 * up++);
    }
    if (this.still < 3 || c.app.input.locked || (this.invite -= 0.12) > 0) return; this.invite = 1.6 + this.rnd() * 2.2;
    // It is quiet: they come nearer. Whoever waits long enough gets one on her hat.
    let i = -1; for (let t = 0; t < 6 && i < 0; t++) { const k = Math.floor(this.rnd() * this.n), q = this.to[k]; if (now > this.down[k] && k !== this.hat && q.y < p.y + 5 && Math.hypot(q.x - p.x, q.z - p.z) > 2) i = k; }
    if (this.still > 11 && this.hat < 0 && !(her as Busy).act && (her as Busy).base === 'stand') { const k = i >= 0 ? i : this.down.findIndex((d) => now > d); if (k >= 0 && this.top(her, h)) { this.hat = k; this.fly(k, h.x, h.y, h.z, 0.8, 1); her.regard({ pos: v.set(h.x, h.y + 0.4, h.z).clone(), eyeLevel: 0 }, 2.6); } return; }
    if (i < 0 || near >= 4) return; const e = c.cam.cam.position, a = Math.atan2(e.x - p.x, e.z - p.z) + (this.rnd() - 0.5) * 3.4, r = 0.95 + this.rnd() * 0.7; v.set(p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r); const y = c.nav.height(v.x, v.z, p.y); if (!Number.isNaN(y) && c.nav.free(v.x, v.z, y)) this.fly(i, v.x, y, v.z, 0.7, 0);
  }
  /** The top of her hat (or of her head). */
  private top(her: Actor, out: Vector3): boolean { const b = her.puppets[0] as unknown as { point?(j: string, at: readonly [number, number, number], o: Vector3): Vector3 } | undefined; if (!b?.point) return false; b.point('head', HEAD_TOP, out); return true; }
  /** Somebody has called them: up to five come down round this place, fireflies gather round her. */
  come(at: readonly [number, number, number]): void {
    if (this.uCalm) { this.called = 4; return; } let n = 0;
    for (let i = 0; i < this.n && n < 5; i++) { if (this.ctx.time < this.down[i] || i === this.hat) continue; for (let t = 0; t < 8; t++) { const a = this.rnd() * 6.28, r = 0.6 + this.rnd() * 1.3, x = at[0] + Math.sin(a) * r, z = at[2] + Math.cos(a) * r, y = this.ctx.nav.height(x, z, this.ctx.player.pos.y, 6); if (Number.isNaN(y) || !this.ctx.nav.free(x, z, y)) continue; this.fly(i, x, y, z, 1.1, 0, 0.12 * n++); break; } }
  }
  private called = -0;
  near(x: number, z: number, r: number): Vector3 | null { if (this.uCalm) return null; let best: Vector3 | null = null; this.to.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - z); if (i !== this.hat && this.ctx.time > this.down[i] && d < r && Math.abs(q.y - this.ctx.player.pos.y) < 0.6) { r = d; best = q; } }); return best; }
  report(): unknown { return { kind: this.kind, still: Math.round(this.still), hat: this.hat, at: this.to.map((p, i) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10, this.ctx.time > this.down[i] ? 1 : 0]) }; }
}
type Busy = Actor & { act?: string | null; base?: string; poise?: boolean };
const HEAD_TOP = [0, 1.1, -0.02] as const;

const birds: Partial<Record<Kind, ReturnType<typeof worldMaterial>>> = {};
function birdMaterial(kind: Kind): ReturnType<typeof worldMaterial> {
  const have = birds[kind]; if (have) return have;
  const m = worldMaterial({ head: 'LIFE_HEAD', vert: BODY.replace('${SX}', kind === 'enaga' ? '.30' : '.18'), surface: 'line *= smoothstep(2., 24., .2 * uPpm * uLook / dep);', defines: { OWN_SOFT: 1 }, double: true });
  m.vertexShader = m.vertexShader.replace('LIFE_HEAD', HEAD); m.fragmentShader = m.fragmentShader.replace('LIFE_HEAD', ''); m.name = `life ${kind}`;
  return (birds[kind] = live(m, ['iA', 'iB', 'iC'], 27)); // nine of them at a time
}

let now: Flock | null = null;
/** Where a bird sits on the ground near here, for a fox. */
export const flockNear = (x: number, z: number, r: number): Vector3 | null => now?.near(x, z, r) ?? null;
/** Birds, come here (src/game/obey.ts). */
export const flockTo = (at: readonly [number, number, number]): void => { now?.come(at); };
export function installLife(app: App): void {
  app.grown.push((ctx) => {
    const home = HOMES[ctx.id] ?? (/^a\d[a-eg-z]$/.test(ctx.id) ? DETOUR[Number(ctx.id[1]) - 1] : undefined); if (!home || ctx.quiet || ctx.nav.empty) return; const [kind, n] = home, flies = kind === 'firefly', cells = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    let g: InstancedBufferGeometry; if (flies) { g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); } else g = bird(kind);
    g.setAttribute('iA', cells()); if (!flies) { g.setAttribute('iB', cells()); g.setAttribute('iC', cells()); } g.instanceCount = n;
    const uCalm = flies ? { value: 0 } : null, m = new Mesh(g, flies ? fxMaterial(FLY_VERT, FLY_FRAG, { uTime: U.uTime, uCalm: uCalm!, uHer: U.uHer, uRevX: U.uRevX, tB: U.tB, uUse: U.uUse, uOut: U.uOut }) : birdMaterial(kind));
    m.frustumCulled = false; m.name = 'life'; m.userData.fx = true; ctx.mesh(m, flies ? 'fx' : 'world');
    const f = new Flock(ctx, kind, n, m, uCalm); ctx.onUpdate((dt) => { if (app.ctx === ctx) { now = f; f.update(dt); } }); ctx.on('walk:click', (e) => f.poke(e.x, e.z)); ctx.own({ dispose: () => { if (now === f) now = null; (app.player as Busy).poise = false; } });
  });
  bus.on('scene:leave', () => { now = null; }); app.report('life', () => now?.report() ?? null);
}
