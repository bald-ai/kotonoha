/**
 * I-4, small lives. Two sparrows who have understood the scarecrow, dragonflies that stand in the air and are suddenly somewhere else, steam over the bath
 * house, a persimmon that lets go when one looks at the tree for too long, and later rings on the water. None of them matter. All of them answer.
 */
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { Sparrow } from '../chars';
import type { Actor } from '../core/actor';
import { ease } from '../core/ease';
import { fxMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game } from '../game/game';
import { CH_ALWAYS, len2, lerp, type V3 } from '../kit/geo';
import { AT, Y } from './a1s4.plan';
import { is } from './a1s4.facts';
import type { Terraces } from './a1s4.world';

const FLIES = 4;
/** Where a dragonfly likes to stand: over the field, the rope, the post, the plough. */
const PERCH: readonly V3[] = [[-3.2, 1.5, -2.2], [2.9, 1.35, 1.0], [4.6, 1.7, -3.4], [-8.4, 1.6, -1.6], [-11.9, 2.75, 8.2], [0.2, 1.9, 1.6], [6.6, 1.5, 2.6], [-6.2, 1.9, 1.4], [-1.4, 1.6, -6.2], [8.8, 2.4, -1.4]];
const TREE: V3 = [14.0, 3.0, 1.6], ARM: readonly V3[] = [[-0.92, 1.70, 0.06], [0.72, 1.70, 0.06]];

/**
 * A bird that lives at a third of the frame rate, like a drawing that is shot on threes. While it flies it moves in every frame. It is not one of the
 * scene's actors any more: nobody turns to look at it, and it costs next to nothing.
 */
export function onThrees(ctx: SceneCtx, b: Actor, flying: () => boolean): void { const i = ctx.actors.indexOf(b); if (i >= 0) ctx.actors.splice(i, 1); ctx.on('scene:leave', () => { ctx.actors.push(b); } /* so that it is given back with the others */); let t = 0; ctx.onUpdate((dt) => { t += dt; if (t >= 0.05 || flying()) { b.preUpdate(t); b.update(t); t = 0; } }); }

export class Life {
  private readonly f = { value: new Float32Array(FLIES * 4) }; private readonly beat = { value: 0 }; private readonly size = { value: 1 }; private readonly at: Vector3[] = []; private readonly to: Vector3[] = []; private readonly rest: number[] = []; private readonly turn: number[] = [];
  private readonly birds: Sparrow[] = []; private readonly away = [0, 0]; private readonly fly = [false, false]; private readonly fruit: Mesh; private falling = false; private puffAt = 1; private ringAt = 2; private n = 0;
  constructor(private readonly ctx: SceneCtx, private readonly v: Terraces, /** Something important is on: dragonflies out of the picture. */ private readonly hidden: () => boolean) {
    // ── dragonflies: a body like a brush stroke, four wings one can see through. Painted on the finished picture, each on a card of its own
    const pos = new Float32Array(FLIES * 12), idx: number[] = []; for (let i = 0; i < FLIES; i++) { for (let k = 0; k < 4; k++) pos.set([k % 2 ? 1 : -1, k > 1 ? 1 : -1, i], (i * 4 + k) * 3); idx.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); }
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setIndex(idx);
    const m = ctx.mesh(new Mesh(geo, ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec3 position; uniform vec4 uF[${FLIES}]; uniform float uS; uniform mat4 viewMatrix, projectionMatrix; out vec2 vP; flat out vec2 vD;
void main() { vec4 f = uF[int(position.z + .5)]; vP = position.xy; vec4 c = viewMatrix * vec4(f.xyz, 1.), d = viewMatrix * vec4(sin(f.w), 0., cos(f.w), 0.); vec2 q = d.xy; float l = length(q); vD = l > .15 ? q / l : vec2(1., 0.); c.xy += position.xy * .25 * uS; gl_Position = projectionMatrix * c; }`,
      /* glsl */ `precision highp float; in vec2 vP; flat in vec2 vD; uniform float uT; layout(location = 0) out vec4 o;
float el(vec2 p, vec2 c, vec2 r, float a) { float s = sin(a), k = cos(a); p -= c; p = vec2(k * p.x + s * p.y, -s * p.x + k * p.y) / r; return 1. - dot(p, p); }
void main() { vec2 p = vec2(dot(vP, vD), dot(vP, vec2(-vD.y, vD.x))); p.y *= vD.x < 0. ? -1. : 1.; float b = .06 * sin(uT * 70.);
  float w = max(max(el(p, vec2(.20, .42 + b), vec2(.50, .10), 1.18), el(p, vec2(.00, .40 - b), vec2(.48, .115), 1.92)), max(el(p, vec2(.24, -.24 - b * .6), vec2(.36, .085), -1.02), el(p, vec2(.04, -.22 + b * .6), vec2(.34, .095), -2.02)));
  float t = clamp((p.x + .82) / 1.2, 0., 1.), body = smoothstep(.02, -.02, abs(p.y) - mix(.028, .062, t)) * step(-.82, p.x) * step(p.x, .38), head = smoothstep(.0, .25, el(p, vec2(.44, 0.), vec2(.10, .095), 0.));
  float wa = smoothstep(.0, .06, w) * .50, rim = smoothstep(.0, .05, w) * smoothstep(.24, .10, w); vec4 c = vec4(vec3(1., .97, .88) * wa, wa); c = mix(c, vec4(.30, .25, .24, 1.), rim * .72);
  c = mix(c, vec4(mix(vec3(.80, .40, .12), vec3(.95, .60, .20), smoothstep(-.05, .05, p.y)), 1.), body); c = mix(c, vec4(.24, .18, .17, 1.), head); o = c; }`, { uF: this.f, uT: this.beat, uS: this.size }))), 'fx'); m.frustumCulled = false;
    for (let i = 0; i < FLIES; i++) { this.at.push(new Vector3(...PERCH[i])); this.to.push(new Vector3(...PERCH[i])); this.rest.push(1.5 + i * 1.7); this.turn.push(i * 1.9); }
    // ── two sparrows. They come here because of the scarecrow, not in spite of it
    for (const i of [0, 1]) { const b = ctx.actor(new Sparrow({ word: v.w.field }), [0, 0, 0], i ? -0.5 : 0.6); b.nav = null; b.scale = 1.5; this.seat(i, b); this.birds.push(b); onThrees(ctx, b, () => this.fly[i]); }
    // ── a persimmon
    const f = ctx.geo(92); f.sphere(0.125, { seg: 12, color: '#ee7f30', kind: 'matte', word: CH_ALWAYS }).scale(1.08, 0.86, 1.08).move(0, 0.1, 0); f.ico(0.06, 1, { color: '#5e7a45', kind: 'matte', word: CH_ALWAYS, line: 'thin' }).scale(1.2, 0.28, 1.2).move(0, 0.205, 0);
    this.fruit = ctx.prop(f, { material: ctx.own(worldMaterial({})) }); this.fruit.visible = false;
    ctx.interact({ id: 'persimmon', at: TREE, r: 1.3, remote: true, priority: -0.6, when: () => !this.falling, use: () => this.drop() });
    ctx.interact({ id: 'scarecrow', at: [AT.scarecrow[0], 1.3, AT.scarecrow[2]], r: 0.8, remote: true, priority: -0.6, use: () => { this.scare(0); this.scare(1); audio.sfx('wings', { gain: 0.4 }); } });
    ctx.onUpdate((dt) => this.update(dt));
  }
  private seat(i: number, b: Sparrow): void { const s = AT.scarecrow, a = ARM[i]; b.pos.set(s[0] + a[0], a[1], s[2] + a[2]); }
  /** Off they go, up to the terraces, and after a while they are back as if nothing had happened. */
  scare(i: number): void {
    if (this.away[i] > 0) return; const b = this.birds[i], a = b.pos.clone(), q: V3 = [a.x - 2.6 + i * 4.2, 3.6 + i * 0.5, a.z - 5.0 - i]; this.away[i] = 9 + i * 1.7; this.fly[i] = true; void b.play('flap'); b.yaw = i ? 2.5 : 3.6;
    void this.ctx.tween(1.0, (k) => { b.pos.set(lerp(a.x, q[0], k), lerp(a.y, q[1], k) + 0.7 * Math.sin(k * Math.PI), lerp(a.z, q[2], k)); }, ease.linear).then(() => { b.visible = false; this.fly[i] = false; });
    this.ctx.after(this.away[i] - 1.2, () => { b.visible = true; this.fly[i] = true; b.yaw = i ? -0.5 : 0.6; void b.play('flap'); const s = AT.scarecrow, e = ARM[i]; void this.ctx.tween(1.1, (k) => { b.pos.set(lerp(q[0], s[0] + e[0], k), lerp(q[1], e[1], k) + 0.4 * Math.sin(k * Math.PI), lerp(q[2], s[2] + e[2], k)); }, ease.out).then(() => { this.fly[i] = false; void b.play('shake'); }); });
  }
  private drop(): void {
    const { ctx, fruit: f } = this, x = TREE[0] - 0.9 - (this.n++ % 3) * 0.35, z = TREE[2] + 0.35; this.falling = true; f.visible = true; f.scale.setScalar(1); audio.sfx('leaves', { gain: 0.3 });
    void (async () => {
      await ctx.tween(0.55, (k) => { f.position.set(x, lerp(2.9, 0, k * k), z); f.rotation.x = k * 1.4; }, ease.linear); audio.sfx('pof', { gain: 0.5, pitch: 3 }); fx.dust([x, 0.04, z], 'ground', { n: 5 }); game.stage?.keep('fruit', 'fruit', { at: [x + 0.3, 1.6, z], r: 2.2 });
      await ctx.tween(1.3, (k) => { f.position.set(x - 1.5 * k, 0.16 * Math.abs(Math.sin(k * 7)) * (1 - k), z + 0.7 * k); f.rotation.z = k * 9; }, ease.out); await ctx.wait(5); await ctx.tween(0.5, (k) => { f.scale.setScalar(1 - k + 0.001); }); f.visible = false; this.falling = false;
    })();
  }
  private update(dt: number): void {
    const { ctx, at, to, rest, turn } = this, t = ctx.time, h = ctx.player.pos;
    for (let i = 0; i < FLIES; i++) {
      rest[i] -= dt; const a = at[i], b = to[i];
      if (rest[i] < 0 || (len2(h.x - a.x, h.z - a.z) < 1.5 && rest[i] < 2.4)) { this.n++; const k = PERCH[(i * 3 + this.n * 7) % PERCH.length]; b.set(k[0] + 0.5 * Math.sin(this.n * 2.3), k[1] + 0.25 * Math.sin(this.n * 1.7), k[2] + 0.4 * Math.cos(this.n * 3.1)); rest[i] = 2.6 + (this.n % 5) * 0.9; turn[i] = Math.atan2(b.x - a.x, b.z - a.z); }
      const e = Math.min(1, dt * 5.5); a.x += (b.x - a.x) * e; a.y += (b.y - a.y) * e; a.z += (b.z - a.z) * e;
      const o = i * 4, F = this.f.value; F[o] = a.x; F[o + 1] = a.y + 0.05 * Math.sin(t * 2.1 + i * 2); F[o + 2] = a.z; F[o + 3] = turn[i] + 0.3 * Math.sin(t * 0.7 + i);
    }
    this.beat.value = t % 100; this.size.value += ((this.hidden() ? 0 : 1) - this.size.value) * Math.min(1, dt * 5);
    for (let i = 0; i < 2; i++) { if (this.away[i] > 0) this.away[i] -= dt; else if (len2(h.x - AT.scarecrow[0], h.z - AT.scarecrow[2]) < 2.2) { this.scare(i); if (!i) audio.sfx('wings', { gain: 0.3 }); } }
    this.puffAt -= dt; if (this.puffAt < 0) { this.puffAt = 1.5; const c = this.v.v.things.bath.at.chimney; if (c) fx.smoke([c[0], c[1] + 0.1, c[2]], { n: 1, size: 0.62, color: '#e9e4d8' }); }
    if (is.water) { this.ringAt -= dt; if (this.ringAt < 0) { this.ringAt = 1.9 + (this.n++ % 4) * 0.7; fx.ring([-3.6 + ((this.n * 37) % 97) / 11, Y.water, -6.9 + ((this.n * 53) % 89) / 18], { size: 0.55, n: 2, quiet: true, color: '#ffffff' }); } }
  }
}
