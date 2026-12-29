/**
 * III-3, from the second beat on: silence breaks and comes down as snow, colour runs out of a chest in rings, and somebody eight metres tall tries to do its
 * job again without being able to see. An eye, a name, and a way out on its shoulder. docs/acts/act3.md §5.5 (R4 to R6), §5.6.
 */
import { BufferAttribute, BufferGeometry, Mesh, Quaternion, Vector3, Vector4 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { FX_HIDE } from '../core/look';
import { fxMaterial } from '../core/materials';
import { fx } from '../fx';
import { game, type Ring } from '../game';
import { Geo, type V2, type V3 } from '../kit/geo';
import { G as FG } from './a3s3.frost';
import { Lamp } from './a3s3.guide';
import { C, P } from './a3s3.plan';
import type { Parts, Play } from './a3s3.play';
import type { Yard } from './a3s3.yard';
import { GL, land } from './a3s3.yard';
import { BRASS } from './a3s3.shed';

/** One beat of the heart in seconds: the music of the place goes at 76, and its drum is this heart. */
const T = 60 / 76, UP = new Vector3(0, 1, 0), X1 = new Vector3(1, 0, 0), v = new Vector3(), w = new Vector3(), q = new Quaternion();
const flat = (x: number, z: number): V2 => [x, z];
/** Everything that takes its colour from the heart, and with which beat. */
const RINGS: readonly (readonly number[])[] = [[C.robot, C.stencil], [C.plan, C.chika, C.taro], [C.wheel, C.barrel, C.ice], [C.yard, C.scrap, C.heap], [C.shed, C.lift], [C.fir]];

export class Mend {
  private pole!: Mesh; private readonly tip = new Vector3(); private readonly aimAt = new Vector3(); poleOn = 0; private poleLit = 0; private readonly poleLight: Lamp; private readonly heartLight: Lamp; private readonly eyeLight: Lamp; private readonly chikaLight: Lamp; /** The glow of the heart: where, and how strong in this moment. */ private readonly glow = new Vector4(0, -50, 0, 0);
  private rings: { age: Float32Array; at: Vector3 } = { age: new Float32Array(6).fill(-1), at: new Vector3() }; private nextRing = 0; private beatIn = -1; private n = 0;
  ring!: Ring; private riding = false; private readonly fire = { nose: 0, tail: 0, tea: 0 }; private readonly noseLight: Lamp; private readonly tailLight: Lamp; private readonly teaLight: Lamp; private readonly roomLight: Lamp; private steamT = 0;
  /** Where the snow on his badge was when it was made: it goes where he goes. */ private readonly lump = new Vector3();
  /** The giant fir: 0 = on its sleds, 1 = over his shoulder. */ private firUp = 0; private readonly firAt = new Vector3(); private readonly dir = new Vector3(); private readonly qb = new Quaternion();
  constructor(readonly p: Parts, readonly play: Play, readonly yd: Yard) {
    this.firAt.copy(yd.fir.position); this.lump.copy(p.m.at.badge);
    const { ctx } = p; const lamp = (r: number, color: string, word: number): Lamp => new Lamp(ctx.light([0, -50, 0], { r, color, word })); this.poleLight = lamp(2.7, '#ffb455', C.litPole); this.heartLight = lamp(2.6, '#ff5a48', C.litHeart); this.eyeLight = lamp(2.2, '#ffd98c', C.litEye); this.chikaLight = lamp(2.5, '#ffb455', C.litChika);
    this.noseLight = lamp(1.1, '#ffb455', C.litPole); this.tailLight = lamp(0.9, '#ffb455', C.litPole); this.teaLight = lamp(1.0, '#ffb455', C.litTea).at(P.sled[0] + 0.1, 0.75, P.sled[2] + 0.1); this.roomLight = lamp(5.4, '#ffb455', C.litShed).at(13.1, 3.3, -3.1);
  }
  build(): void {
    const { ctx, g, m, k } = this.p, pole = new Geo(91); pole.paint({ word: 63 }); pole.rod([0, -1.5, 0], [0, 3.0, 0], 0.055, { sides: 7, color: '#8a5c3c', kind: 'wood', line: 'bold' }); pole.cyl(0.10, 0.07, 0.22, { sides: 8, ...BRASS }).move(0, 2.92, 0); pole.group(() => { pole.sphere(0.13, { seg: 9, color: '#ff9e45', kind: 'emissive' }).scale(0.8, 1.6, 0.8).move(0, 3.30, 0); pole.sphere(0.07, { seg: 7, color: '#ffe9b0', kind: 'emissive' }).scale(0.8, 1.5, 0.8).move(0, 3.24, 0.08); }, { oneId: true }); this.pole = ctx.prop(pole, { shadow: false }); this.pole.visible = false;
    // rings of red that run out through the snow and through the air
    const geo = new BufferGeometry(), pos: number[] = [], idx: number[] = []; for (let r = 0; r < 7; r++) for (const up of r < 6 ? [0, 1] : [1]) { const b = pos.length / 4; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(x, y, r, up); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 4)); geo.setIndex(idx);
    const mesh = ctx.mesh(new Mesh(geo, ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec4 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uAge[6]; uniform vec3 uAt; uniform vec4 uGlow; out vec2 vP; out float vA; out float vUp; out float vDep;
void main() { if (position.z > 5.5) { vP = position.xy; vA = -1.; vUp = uGlow.w; vec4 g = viewMatrix * vec4(uGlow.xyz, 1.); g.xy += position.xy * 1.9; vDep = -g.z - .9; gl_Position = uGlow.w > .004 ? projectionMatrix * g : vec4(2., 2., 2., 1.); return; }
  float a = uAge[int(position.z + .5)], R = 26.; vP = position.xy * R; vA = a; vUp = position.w; vec3 p = position.w > .5 ? uAt : vec3(uAt.x, .06, uAt.z) + vec3(position.x, 0., -position.y) * R; vec4 e = viewMatrix * vec4(p, 1.); if (position.w > .5) e.xy += position.xy * R; vDep = -e.z - (position.w > .5 ? .6 : .1); gl_Position = a < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * e; }`, `precision highp float;${FX_HIDE}` + /* glsl */ ` in vec2 vP; in float vA; in float vUp; in float vDep; layout(location = 0) out vec4 o;
void main() { if (vA < 0.) { float g = 1. - length(vP); if (g <= 0. || hiddenAt(vDep)) discard; g = g * g * vUp; o = vec4(vec3(1., .20, .13) * g * .62, g * .12); return; }
  float r = vA * 8.5, d = length(vP), w = .16 + r * .035, e = d - r, k = smoothstep(w, 0., abs(e)) + .28 * smoothstep(0., -2.6, e) * step(e, 0.) * smoothstep(-2.8, 0., e); k *= exp(-vA * 1.25) * smoothstep(0., .08, vA) * (vUp > .5 ? .34 * smoothstep(7., 1., r) : .95); if (k < .004 || hiddenAt(vDep)) discard; o = vec4(vec3(1., .13, .08) * k * .95, k * .35); }`, { uAge: { value: this.rings.age }, uAt: { value: this.rings.at }, uGlow: { value: this.glow }, ...ctx.app.pipe.fxUniforms }))), 'fx'); mesh.frustumCulled = false;
    // the stone on its forehead: 儿 below, a hollow above
    this.ring = g.ring({ id: 'brow', at: { pos: m.at.browUp }, fixed: ['人'], layout: 'tb', drawn: false, r: 0.36, stand: [P.robot[0] - 0.4, P.robot[2] + 5.4], wants: ['目'], only: ['目', '火', '口', '手', '日', '月', '木', '水', '山', '心', '耳', '田'], thing: 'empty place on the robot’s forehead', when: () => this.play.is('mended') && this.sits && !this.play.is('see') && !this.play.busy,
      about: { verb: 'join on a person', needs: '目 from the drawing and the board; 光 from the first evening, fire over the same two legs', kanji: '見 = 目 + 儿', funny: '兄, a big brother who straightens her scarf' }, clue: { at: { pos: m.at.目 }, name: 'middle hole in the robot’s chest' },
      makes: { 見: () => this.see(), 光: () => this.blaze(), 兄: () => this.brother() }, other: () => { void k.play('nod'); return false; } });
    { const slot = this.ring.slots[0]; g.alias('brow:eye', slot); ctx.interact({ id: 'brow:eye', at: { pos: m.at.eye }, lift: 0, r: 0.8, remote: true, pointer: true, quiet: true, not: false, priority: -0.1, when: () => slot.active() && !slot.current(), use: () => { g.touch(slot); } }); } // (目 let go on the eye itself is the eye's: the empty place is a hand's breadth above it)
    ctx.interact({ id: 'badge', at: { pos: m.at.badge }, lift: 0, r: 0.5, stand: [P.robot[0] - 0.5, P.robot[2] + 3.5], when: () => this.play.is('see') && !this.play.is('name') && !this.play.busy, use: () => this.name() });
    // half mended he walks about and lights the wrong things. Whoever clicks him, wherever he is by then, calls him to her
    ctx.interact({ id: 'blind', at: { pos: k.pos }, lift: 3.4, r: 2.4, remote: true, when: () => this.blind && !this.called && !this.play.busy, use: () => { this.called = true; void this.play.her.play('wave'); audio.sfx('whistle', { gain: 0.35, pitch: 7 }); k.lookAt(this.play.her); } });
    g.hint({ id: 'blind', about: { verb: 'call', needs: 'somebody who works again and cannot see', funny: 'he lights a teapot, a snowman and the tail of a dog' }, open: () => this.play.is('beats') && !this.play.is('mended') && !this.play.busy, look: () => ({ at: { pos: k.pos, lift: 3 }, thing: 'robot' }), show: () => { this.called = true; } });
    // the ride: every lamp of the lane is hers to call. He knows them all by name
    P.lane.forEach(([x, z], i) => ctx.interact({ id: `lane:${i}`, at: [x, 4.75, z], r: 1.15, remote: true, priority: 0.5, when: () => this.lane >= 0 && this.lane <= i && !this.asked[i], not: () => { if (!this.asked[i] || this.lane > i) return null; audio.sfx('take', { gain: 0.5, pitch: 2 }); void this.play.her.play('point' as never); return true; } /* (she has shown it to him, he is on his way: she shows it once more) */, use: () => { this.asked[i] = true; audio.sfx('take', { gain: 0.6 }); void this.play.her.play('point' as never); } }));
    g.hint({ id: 'lane', about: { verb: 'click', needs: 'dark lamps along a lane, somebody with a flame on a pole', funny: 'he says hello to every single one' }, count: () => ({ of: 3, done: Math.max(0, this.lane) }), open: () => this.lane >= 0 && this.lane < 3, look: () => { const i = Math.max(0, Math.min(2, this.lane)); return { at: [P.lane[i][0], 4.75, P.lane[i][1]], thing: 'dark lamp beside the lane' }; }, show: () => { const i = Math.max(0, Math.min(2, this.lane)); this.asked[i] = true; } });
    ctx.interact({ id: 'shoulder', at: { pos: m.at.hand }, lift: 0, r: 0.9, near: 1.2, when: () => this.play.is('name') && this.offers && !this.riding && !this.play.busy, use: () => { void this.leave(); } }); // (her hands are free again as soon as she sits up there)
    g.hint({ id: 'badge', about: { verb: 'read', needs: 'the badge everybody here wears, 名 and then letters she knows', funny: 'its door says every letter after her' }, open: () => this.play.is('see') && !this.play.is('name') && !this.play.busy, look: () => ({ at: { pos: m.at.badge }, thing: 'snow on the robot’s chest' }), show: async () => { await this.play.her.walkTo([P.robot[0] - 0.5, P.robot[2] + 3.5]); await this.name(); } });
    g.hint({ id: 'shoulder', about: { verb: 'climb on', needs: 'a hand as big as a sled, palm up', funny: 'he carries the tree nobody could lift like an umbrella' }, open: () => this.play.is('name') && this.offers && !this.riding && !this.play.busy, look: () => ({ at: { pos: m.at.hand }, thing: 'big hand' }), show: () => { void this.leave(); } });
  }

  // ───────────────────────────────────────── the second beat

  /** Two that are not alone. */
  async beats(): Promise<void> {
    const { ctx, g, so, m, k, F, chika, taro } = this.p, pl = this.play, her = pl.her; pl.busy = true; pl.own = false;
    await pl.film(async (free) => {
      void ctx.cam.play('heart', 1.0); const c = m.at.心, a = so.make('ドキ', false, c, 0.12), b = so.make('ドキ', false, [c.x + 1.8, c.y + 0.1, c.z + 1.3], 0.44); void k.play('jerk'); audio.sfx('heart', { pitch: -5 });
      await ctx.tween(0.5, (t) => { a.pos.set(c.x - 1.42 * t, c.y + 0.98 * t, c.z + 0.7); a.size = 0.12 + 0.50 * t; b.size = 0.44 + 0.18 * t; b.pos.set(c.x + 1.8 - 0.38 * t, c.y + 0.1 + 0.88 * t, c.z + 1.3 - 0.6 * t); }, ease.back); a.shake = b.shake = 1; audio.sfx('buzz', { gain: 0.2, pitch: 9 }); await ctx.wait(0.45); a.shake = b.shake = 0;
      await ctx.tween(0.12, (t) => { const u = 1.42 * (1 - t * t) + 0.02; a.pos.x = c.x - u; b.pos.x = c.x + u; a.hook = b.hook = 1 - t; }, ease.linear); so.free(b); a.two = true; a.pos.set(c.x, c.y + 0.98, c.z + 0.7); a.squash = 1; audio.sfx('tok', { pitch: -3 }); audio.sfx('fuse'); g.confirm('ドキ', 'heart', { quiet: true });
      await ctx.wait(0.3); await ctx.tween(0.3, (t) => { a.pos.y = c.y + 0.98 * (1 - t); a.size = 0.62 * (1 - 0.8 * t); }); so.free(a);
      // one ring for every beat, and every ring leaves colour behind
      ctx.reveal.set(C.litHeart, 1); this.heartLight.set(0.8); this.beatIn = -1; this.shown = 0; pl.sunk = 0;
      for (let i = 0; i < 6; i++) {
        this.thump(i); const at: V3 = [c.x, c.y, c.z]; for (const ch of RINGS[i]) if (!ctx.reveal.isOpen(ch)) void ctx.reveal.flood(ch, at, { seconds: 2.1, reach: 12 + i * 7 });
        if (i === 0) { F.start(FG.snowSi); audio.sfx('crack', { gain: 0.5 }); k.settle('sit'); k.squint = 0.8; } if (i === 1) { F.start(FG.snowBar, FG.snowN); audio.sfx('snowfall'); void ctx.cam.play('hush', 2.2); } if (i === 2) { audio.sfx('crack'); audio.sfx('crack', { delay: 0.2, pitch: 5 }); void her.walkTo([P.robot[0] - 1.5, P.robot[2] + 6.2] as unknown as V2, { speed: 3 }).then(() => her.turnTo(k)); } if (i === 3) { F.start(FG.n); audio.sfx('glass', { pitch: -7 }); audio.sfx('crack', { pitch: -4 }); ctx.cam.shake(0.10, 0.4); }
        if (i === 4) { F.start(FG.si, FG.bar); audio.sfx('glass', { pitch: -9 }); audio.sfx('snowfall'); ctx.cam.shake(0.16, 0.7); pl.mark('beats'); audio.hush(1, 0.5); audio.loop('snow', 0.5); audio.loop('wind', 0.25); void ctx.name('心', at, { seconds: 2.4, reach: 40 }); audio.cue('colour'); void ctx.mood.to({ snowfall: 1, wind: 0.10 }, 1.2); chika.settle('stand'); void chika.play('surprise'); void taro.play('jump'); audio.sfx('bark'); void ctx.cam.play('main', 3.4); }
        await ctx.wait(T); if (i === 4) { pl.busy = false; free(); } // (the last ring runs over the firs while she can already go)
      }
      this.beatIn = 0; await ctx.wait(0.7); this.alive();
      chika.settle('cheer'); void ctx.wait(3).then(() => { if (chika.base === 'cheer') chika.settle('stand'); }); void ctx.mood.to({ snowfall: 0.35 }, 6);
      await this.about();
    });
    pl.busy = false;
  }
  private shown = 9;
  private thump(i: number): void { const { k, m, so } = this.p; k.beat(); this.shown = 0; audio.sfx('heart', { gain: Math.max(0.25, 1 - i * 0.12), pitch: -4 }); this.rings.age[this.nextRing] = 0; this.nextRing = (this.nextRing + 1) % 6; this.rings.at.copy(m.at.心); this.p.ctx.cam.shake(0.035, 0.2); const c = m.at.心; so.letter('ドキ'[i % 2], 'ドキ', 'rise', [c.x + (i % 2 ? 0.75 : -0.75), c.y + 0.5, c.z + 0.5], { vy: 1.0, size: 0.62, life: 1.5 }); }
  /** Everything as it is once it lives. */
  private alive(): void { const { ctx, F, k } = this.p; this.play.mark('beats'); for (const l of RINGS) for (const c of l) ctx.reveal.set(c, 1); F.gone(FG.si, FG.bar, FG.n, FG.snowSi, FG.snowBar, FG.snowN); ctx.reveal.set(C.litHeart, 1); this.heartLight.set(0.8); k.heart = 1; audio.hush(1, 0.3); if (this.beatIn < 0) this.beatIn = 0; }

  // ───────────────────────────────────────── R4: half mended

  /** He is up and does his job, without being able to see. */ private blind = false; /** She has called him. */ private called = false;
  /** Half mended he stands up and lights things: a teapot, a snowman, the tail of a dog. Her hands are free all the while; when she calls him, or when there is nothing left to light, he comes to her. */
  private async about(): Promise<void> {
    const { ctx, g, k, chika, taro, pr } = this.p, pl = this.play, her = pl.her, home = P.robot, quick = (): boolean => ctx.gone || this.called;
    const boot = (): void => { audio.sfx('giantstep', { gain: 0.7 }); ctx.cam.shake(0.05, 0.22); fx.puff([k.pos.x, 0.1, k.pos.z + 0.5], { size: 1.2, n: 5, quiet: true }); }, off = ctx.on('step', (e) => { if (e.who === 'karel') boot(); });
    // nobody stands under his feet: whoever is in his way hops aside
    const aside = ctx.onUpdate(() => { if (!this.blind || her.walking || ctx.app.input.locked) return; const dx = her.pos.x - k.pos.x, dz = her.pos.z - k.pos.z - 0.6, d = Math.hypot(dx, dz); if (d < 2.0 && k.walking) void her.walkTo([k.pos.x + (dx >= 0 ? 2.7 : -2.7), her.pos.z + 0.9] as unknown as V2, { speed: 4 }); });
    this.blind = true; k.blind = 1; k.squint = -1; k.rattle = 0.7; k.nav = null; k.speed = 1.9; void chika.walkTo([home[0] + 3.4, home[2] + 5.4] as unknown as V2).then(() => chika.turnTo(k)); her.lookAt(k); chika.lookAt(k); g.fox.follow(); void pl.stay(9, 'stand', 2.6);
    const step = async (s: number): Promise<void> => { const t0 = ctx.time; await ctx.until(() => quick() || ctx.time - t0 > s); };
    audio.sfx('creak', { pitch: -9 }); audio.sfx('creak', { pitch: -12, delay: 1.2 }); void k.play('getUp'); await ctx.wait(3.5); fx.puff([home[0], 1.5, home[2] + 1], { size: 2, n: 8 }); audio.sfx('snowfall'); if (!quick()) void k.play('snow'); await step(1.2); her.lookAt(null);
    k.pole = false; this.pole.visible = true; this.aimAt.set(home[0] + 1.6, 8.2, home[2] + 3.4); void ctx.tween(0.5, (t) => { this.poleOn = t; }); audio.sfx('pole'); if (!quick()) void k.play('lamp'); await step(1.4); await this.light(true); k.settle('poke');
    const go = async (x: number, z: number, face: V3): Promise<void> => { const a = Math.atan2(face[0] - x, face[2] - z); await k.walkTo([x, 0, z], { free: true, face: a }); this.aim(face); };
    const jobs: (() => Promise<void>)[] = [
      async () => { // the teapot. It whistles
        const tea: V3 = [P.sled[0] + 0.1, 0.62, P.sled[2]]; void pl.stay(8, 'job', 2.2); this.aim([tea[0] + 1, 1.8, tea[2] - 1]); await go(P.sled[0] + 0.6, P.sled[2] - 4.8, tea); if (quick()) return; await this.touch(tea); this.fire.tea = 1; ctx.reveal.set(C.litTea, 1); audio.sfx('light'); await ctx.wait(0.4); audio.sfx('whistle', { gain: 0.8, pitch: 5 }); for (let i = 0; i < 4; i++) { fx.smoke([tea[0] + 0.35, 0.75, tea[2]], { size: 0.8, quiet: true }); await ctx.wait(0.22); } },
      async () => { // the nose of the snowman
        const nose: V3 = [P.ball[0] + 0.02, 1.68, P.ball[2] + 0.42]; void pl.stay(9, 'job2', 2.4); this.aim([nose[0] - 1, 3, nose[2] - 1.4]); await go(P.ball[0] - 2.0, P.ball[2] - 3.9, nose); if (quick()) return; await this.touch(nose); this.fire.nose = 1; ctx.reveal.set(C.litPole, 1); audio.sfx('light', { pitch: 3 }); void pr.snow.play('surprise'); await ctx.wait(0.7); pr.snow.settle('peer'); },
      async () => { // Taro's tail
        const tx = P.ball[0] - 3.4, tz = P.ball[2] + 0.9; await taro.walkTo([tx, tz] as unknown as V2, { speed: 4 }); if (quick()) return; const tail: V3 = [taro.pos.x - 0.1, 0.55, taro.pos.z - 0.1]; await this.touch(tail); this.fire.tail = 1; audio.sfx('light', { pitch: 7 }); audio.sfx('bark', { pitch: 6 }); void taro.play('jump'); await ctx.wait(0.3); void taro.walkTo([tx - 2.4, tz + 1.5] as unknown as V2, { speed: 5.5 }).then(async (ok) => { if (ok) await taro.walkTo([tx + 0.6, tz + 2.0] as unknown as V2, { speed: 5.5 }); this.fire.tail = 0; audio.sfx('snuff'); fx.smoke([taro.pos.x, 0.5, taro.pos.z]); void taro.play('shake'); }); await step(1.5); },
    ];
    for (const job of jobs) { if (quick()) break; await job(); }
    off(); aside(); if (ctx.gone) return; this.blind = false; await this.comes(boot);
  }
  /** He comes towards her with the flame, blind, and somebody who is made of paper sits down between them. Then a hand as big as she is feels the air, finds a head, and pats it. */
  private async comes(boot: () => void): Promise<void> {
    const { ctx, g, k, m } = this.p, pl = this.play, her = pl.her, off = ctx.on('step', (e) => { if (e.who === 'karel') boot(); }); pl.busy = true; her.stop();
    try {
      await ctx.cutscene(async () => {
        const mx = Math.max(-9, Math.min(7, her.pos.x)), mz = Math.max(-0.4, Math.min(3.2, her.pos.z)), h: V3 = [mx, 1.0, mz], S = P.robotS, /* in the open snow: he does not fit under a roof */ out = Math.hypot(mx - her.pos.x, mz - her.pos.z) > 0.3 ? her.walkTo([mx, mz] as unknown as V2, { speed: 4 }) : null, near = { fox: { look: [h[0] + 0.1, 1.9, h[2] - 1.2] as V3 }, pat: { look: [h[0] + 0.95, 1.95, h[2] - 0.5] as V3 } }; void ctx.cam.play({ ...ctx.cam.shots.fox, ...near.fox }, 1.8); void Promise.resolve(out).then(() => her.turnTo(k)); this.aim([h[0] + 0.8, 2.2, h[2] - 1.6]); void g.fox.sit([h[0] + 0.32, 0, h[2] - 0.55], { pose: 'sit', look: k, speed: 3.4 });
        const x = h[0] + 2.0 * S, z = h[2] - 4.2 * S, d = Math.hypot(x - k.pos.x, z - k.pos.z); await k.walkTo([x, 0, z], { free: true, face: Math.atan2(h[0] - x, h[2] - z), speed: Math.max(1.9, d / 2.0) }); if (out) await out; this.aim([h[0] + 0.5, 0.9, h[2] - 1.1]); audio.hush(0.25, 0.8); await ctx.wait(0.5); void g.fox.do('shiver'); her.lookAt(this.tipOf()); void g.tell('s33.fox', { high: true });
        await ctx.tween(1.2, (t) => { this.aimAt.set(h[0] + 0.5, 0.9, h[2] - 1.1 + 0.45 * t); }, ease.inOut); await ctx.wait(0.6);
        void this.light(false); audio.sfx('snuff', { gain: 0.5 }); void ctx.tween(0.6, (t) => { this.poleOn = 1 - t; }).then(() => { this.pole.visible = false; k.pole = true; }); audio.hush(1, 1.6); k.settle('stand'); void k.play('pat'); void ctx.cam.play({ ...ctx.cam.shots.pat, ...near.pat }, 1.8); her.lookAt(k); await ctx.wait(2.1); void her.play('nod'); audio.sfx('tok', { pitch: -10, gain: 0.5 }); await ctx.wait(0.35);
      }, { skip: true });
    } finally { pl.mark('mended'); pl.busy = false; }
    // her hands are free. He pats her once more, feels his way home and sits down
    void her.play('nod'); audio.sfx('tok', { pitch: -10, gain: 0.38 }); g.fox.follow(); her.lookAt(null); void pl.stay(9); await ctx.wait(1.0); k.settle('stand'); k.speed = 2.7; await k.walkTo([P.robot[0], 0, P.robot[2]], { free: true, face: P.robotYaw }); off(); if (ctx.gone) return; this.mended(true);
    // on its forehead a stone has lit up
    audio.sfx('sparkle', { gain: 0.5 }); void ctx.reveal.flood(C.plate, [m.at.brow.x, m.at.brow.y, m.at.brow.z], { seconds: 1.2, reach: 3 }); await ctx.tween(0.9, (t) => m.show(m.id.legs, t));
  }
  /** He is in his place again and holds his head down to her. */ private sits = false;
  /** After the show, or after a reload: it stands bent over, blind, and waits. */
  private mended(live = false): void {
    const { ctx, k, m, pr, g } = this.p, pl = this.play; pl.mark('mended'); k.nav = null; k.stop(); k.relax(); k.heart = 1; k.blind = 1; k.squint = -1; k.rattle = 0.7; k.pole = true; this.pole.visible = false; this.poleOn = 0; this.poleLit = 0; this.fire.tea = this.fire.nose = 1; this.fire.tail = 0; ctx.reveal.set(C.litTea, 1); ctx.reveal.set(C.litPole, 1); pr.snowman(false); k.place([P.robot[0], 0, P.robot[2]], P.robotYaw); k.settle('sit'); m.show(m.id.legs, 1); this.sits = true; if (live) { void pl.stay(90, 'brow', 1.8); return; } if (Math.hypot(pl.her.pos.x - k.pos.x, pl.her.pos.z - k.pos.z) < 3.4) pl.her.place([P.robot[0] - 0.4, 0, P.robot[2] + 5.4], Math.PI); void ctx.cam.play('brow', 1.8); if (g.fox.mode !== 'follow') g.fox.follow();
  }
  private tipOf(): V3 { return [this.tip.x, this.tip.y, this.tip.z]; }
  private aim(at: V3): void { const a = this.aimAt.clone(); void this.p.ctx.tween(0.9, (t) => { this.aimAt.set(a.x + (at[0] - a.x) * t, a.y + (at[1] - a.y) * t, a.z + (at[2] - a.z) * t); }, ease.inOut); }
  private async touch(at: V3): Promise<void> { this.aim(at); await this.p.ctx.wait(1.05); }
  private async light(on: boolean): Promise<void> { const { ctx } = this.p; if (on) { ctx.reveal.set(C.litPole, 1); audio.sfx('light'); fx.sparkle([this.tip.x, this.tip.y, this.tip.z], { size: 0.9, quiet: true }); } const a = this.poleLit; await ctx.tween(0.4, (t) => { this.poleLit = a + ((on ? 1 : 0) - a) * t; }); }

  // ───────────────────────────────────────── 光, 兄, and at last 見

  /** 光: a head like a lighthouse. Beautiful. It walks into a street lamp. */
  private async blaze(): Promise<void> {
    const { ctx, k, m } = this.p, pl = this.play; pl.busy = true; m.show(m.id.legs, 0); this.brow('光'); void ctx.cam.play('stand', 1.6); ctx.reveal.set(C.litEye, 1); this.eyeLight.set(2.6); audio.sfx('light', { pitch: -9 }); k.settle('stand'); await ctx.wait(1.5); void k.play('happy'); await ctx.wait(1.5); const x = k.pos.x, z = k.pos.z; await k.walkTo([P.shed.x0 - 2.35, 0, -4.1], { free: true, speed: 2.4 }); audio.sfx('bell', { pitch: -12 }); audio.sfx('clank', { pitch: -8 }); ctx.cam.shake(0.14, 0.5); fx.rays([P.shed.x0 - 0.9, 6.9, -2.9], { size: 1.4 }); void k.play('jerk'); audio.sfx('snowfall', { delay: 0.25 }); for (let i = 0; i < 5; i++) { await ctx.wait(0.12); fx.puff([k.pos.x + 0.5 - i * 0.25, 8.6 - i * 0.55, k.pos.z + 0.9], { size: 1.5, n: 6, quiet: true }); } await ctx.wait(0.6); this.eyeLight.set(0); this.brow(null); await k.walkTo([x, 0, z], { free: true, speed: 2.4, face: P.robotYaw }); k.settle('sit'); m.show(m.id.legs, 1); void ctx.cam.play('brow', 1.6); await ctx.wait(1.0); pl.busy = false;
  }
  /** 兄: a big brother. It straightens her scarf and wags a finger. */
  private async brother(): Promise<void> {
    const { ctx, k, m } = this.p, pl = this.play; pl.busy = true; m.show(m.id.legs, 0); this.brow('兄'); void ctx.cam.play('stand', 1.6); await ctx.wait(1.0); void k.play('pat'); await ctx.wait(2.2); void pl.her.play('tug'); await ctx.wait(1.6); k.settle('stand'); void k.play('wag'); for (let i = 0; i < 3; i++) { audio.sfx('say', { who: 'robot', pitch: -8 + i }); await ctx.wait(0.6); } await ctx.wait(1.0); k.settle('sit'); this.brow(null); m.show(m.id.legs, 1); void ctx.cam.play('brow', 1.6); await ctx.wait(1.0); pl.busy = false;
  }
  private brow(c: string | null): void { const { m } = this.p; if (!c) { m.show(m.id.eye, 0); return; } m.char(m.id.eye, c); m.show(m.id.eye, 1); }
  /** 見. The eye opens, narrows, widens. The first thing it sees is you. */
  private async see(): Promise<void> {
    const { ctx, k, m, chika } = this.p, pl = this.play; pl.busy = true; ctx.reveal.set(C.litEye, 1); /* (the ring has said yes already) */
    await ctx.cutscene(async () => {
      m.show(m.id.legs, 0); this.brow('見'); void ctx.cam.play('seen', 1.4); audio.hush(0.4, 0.5); k.squint = 0.95; k.lookAt(pl.her); await ctx.wait(0.6); audio.sfx('screw', { pitch: 5 }); await ctx.tween(1.0, (t) => { k.blind = 1 - t; k.squint = 0.95 - 0.55 * t; this.eyeLight.set(0.9 * t); }); audio.sfx('light', { pitch: -4 }); await ctx.wait(0.35);
      await ctx.tween(0.3, (t) => { k.squint = 0.40 + 0.28 * t; }); await ctx.wait(0.4); void ctx.name('見', [m.at.eye.x, m.at.eye.y, m.at.eye.z], { seconds: 1.4, reach: 8 }); await ctx.tween(0.22, (t) => { k.squint = 0.68 * (1 - t); this.eyeLight.set(0.9 + 0.4 * t); }, ease.back); audio.cue('word'); audio.hush(1, 1.2); void pl.her.play('wave'); await ctx.wait(0.9);
    }, { skip: true }); this.seen(); pl.busy = false; void k.play('nod'); chika.settle('cheer'); void ctx.wait(1.6).then(() => { chika.settle('stand'); }); void this.whoAmI();
  }
  private seen(): void { const { ctx, k, m } = this.p; this.play.mark('see'); k.blind = 0; k.squint = -1; k.nav = null; m.show(m.id.legs, 0); this.brow('見'); ctx.reveal.set(C.litEye, 1); this.eyeLight.set(0.9); k.lookAt(this.play.her); k.place([P.robot[0], 0, P.robot[2]], P.robotYaw); k.settle('sit'); }

  // ───────────────────────────────────────── R5: what he is, who he is

  private async whoAmI(): Promise<void> {
    const { ctx, k } = this.p, pl = this.play, over = (): boolean => ctx.gone || pl.busy || pl.is('name'); void ctx.cam.play('robot', 1.8); await ctx.wait(1.5); if (over()) return; void k.play('me'); void ctx.name('ロボット', [P.robot[0] + 2, 2, P.robot[2] + 1.5], { seconds: 1.4, reach: 6 }); this.p.g.confirm('ロボット', 'says', { quiet: true }); await pl.karel.say('kr.iam', { now: true, hold: 1.4 }); if (over()) return; k.lookAt([P.robot[0] - 0.7, 1.2, P.robot[2] + 1.4]);
  }
  /** Under the snow on its chest: 名, and three letters. Its door says them after her. */
  private async name(): Promise<void> {
    const { ctx, g, k, m, F, chika, taro, L } = this.p, pl = this.play; pl.busy = true;
    await pl.film(async (free) => {
      void pl.her.play('reach'); await ctx.wait(0.3); F.start(FG.badge); audio.sfx('snowfall', { gain: 0.6 }); void ctx.cam.play('badge', 1.3); await ctx.wait(0.5); m.show(m.id.na, 1); for (const i of m.id.name) m.show(i, 1); audio.sfx('sparkle', { gain: 0.4 }); await ctx.wait(1.35);
      void ctx.cam.play('face', 1.2); await ctx.wait(0.6); void k.play('spell'); for (const [i, c] of [...'カレル'].entries()) { await ctx.wait(i ? 0.6 : 0.15); audio.beat(c, 1); audio.sfx('say', { who: 'robot', pitch: -6 + i * 2 }); this.p.so.letter(c === 'カ' ? 'カ' : c === 'ル' ? 'ル' : 'レ', 'ピカ', 'rise', [m.at.mouth.x - 1.2 + i * 1.2, m.at.mouth.y + 0.1, m.at.mouth.z + 0.4], { vy: 0.22, size: 0.70, life: 3.2 - i * 0.6 }); }
      await ctx.wait(0.6); audio.hush(0.1, 0.2); await ctx.wait(0.55); audio.hush(1, 0.4); k.rattle = 0; void ctx.cam.play('stand', 1.4); k.settle('stand'); void k.play('happy'); audio.yes(1, 1); audio.cue('solved'); void pl.karel.say('kr.name', { now: true, hold: 1.6 }); g.confirm('カレル', 'says', { quiet: true }); void ctx.name('カレル', [m.at.badge.x, m.at.badge.y, m.at.badge.z], { seconds: 3, reach: 45 }); taro.play('jump').catch(() => { /* he is somewhere else */ }); chika.settle('cheer'); this.shine(); pl.mark('name'); await ctx.wait(0.6); pl.busy = false; free(); await ctx.wait(1.1); if (ctx.gone) return;
      // the lamps of the yard remember, too: his flame goes up, and one after the other they come on
      this.named(true); void pl.stay(5, 'main', 2.2); void this.light(true); ctx.reveal.set(C.litYard, 1); void L.fade(GL.yard, 1, 2.4, 'climb'); for (let i = 0; i < 6; i++) { audio.sfx('light', { pitch: i * 2, gain: 0.7, delay: 0.2 + i * 0.36 }); audio.beat('アイウエオカ'[i], 0.5, 0, 0.2 + i * 0.36); } await ctx.wait(1.6);
      void g.tell('s33.plate'); await ctx.wait(1.0); ctx.reveal.set(C.litRoof, 1); void L.fade(GL.roof, 1, 1.4); audio.sfx('light', { pitch: -7 }); audio.cue('word'); void L.fade(GL.town, 1, 3.4, 'climb'); ctx.reveal.set(C.litTown, 1); await ctx.wait(1.4); chika.settle('stand'); if (this.riding || ctx.gone) return;
      // and you? His hand lies on the snow like a step
      void pl.stay(60, 'offer', 1.8); void pl.karel.say('kr.you', { now: true, hold: 1.8 });
    });
    pl.busy = false;
  }
  private reach(at: V3): void { this.p.k.pole = false; this.pole.visible = true; this.aimAt.set(...at); void this.p.ctx.tween(0.4, (t) => { this.poleOn = t; }); }
  /** ピカピカ. */
  private shine(): void { const { ctx, so, m } = this.p; for (let i = 0; i < 6; i++) void ctx.wait(i * 0.28).then(() => { const a = i * 1.05 + 0.4; so.letter('ピカ'[i % 2], 'ピカ', 'wink', [m.at.brow.x + Math.cos(a) * 1.7, m.at.brow.y - 0.4 + Math.sin(a) * 1.0, m.at.brow.z + 0.4], { size: 0.56, life: 1.1 }); if (i % 2 === 0) audio.sfx('sparkle', { gain: 0.35 }); }); this.p.g.confirm('ピカ', 'karel.shines', { quiet: true }); }
  /** His hand lies on the snow. */ private offers = false;
  /** As it is from now on: *he*. The big hand lies on the snow like a step. */
  private named(live = false): void {
    const { ctx, k, m, F, L, shed } = this.p; this.offers = true; { const room = shed.u.uAim.value, on = (t: number): void => { room.w = 0.88 * t; this.roomLight.set(t); }; ctx.reveal.set(C.litShed, 1); if (live) void ctx.wait(1.6).then(() => ctx.tween(1.8, on)); else on(1); } /* and a lamp hangs in the black shed for good */ if (!live) this.play.mark('name'); k.rattle = 0; k.blind = 0; k.squint = -1; k.nav = null; F.gone(FG.badge); m.show(m.id.na, 1); for (const i of m.id.name) m.show(i, 1); if (!live) { for (const [ch, gr] of [[C.litYard, GL.yard], [C.litRoof, GL.roof], [C.litTown, GL.town]] as const) { ctx.reveal.set(ch, 1); L.set(gr, 1); } this.poleLit = 1; void ctx.cam.play('offer', 1.8); } ctx.reveal.set(C.litPole, 1); k.pole = false; this.pole.visible = true; this.poleOn = 1; this.aimAt.set(P.robot[0] + 2.2, 7.5, P.robot[2] + 3.4); k.settle('offer'); k.lookAt(this.play.her);
    // Chika steps out of the way: the hand on the snow is what one should see now
    const c = this.p.chika; void c.walkTo([P.robot[0] + 1.3, P.robot[2] + 5.7] as unknown as V2).then(async () => { if (this.riding) return; await c.turnTo([m.at.hand.x, m.at.hand.z] as unknown as V2); void c.play('point', { speed: 0.8 } as never); });
  }

  // ───────────────────────────────────────── R6: out

  /** The lamp of the lane that is next while they ride, -1 = nobody rides. */ private lane = -1; /** Which ones she has called. */ private readonly asked = [false, false, false];
  /** On his shoulder along the lane. She points at a lamp, he touches it, and he knows every one by name. Whoever only looks: he does it himself after a while. */
  private async leave(): Promise<void> {
    const { ctx, k, chika, L, m, g, taro } = this.p, pl = this.play, her = pl.her; if (this.riding) return; this.riding = true; pl.busy = true; audio.sfx('creak', { pitch: -6 }); const off = ctx.on('step', (e) => { if (e.who === 'karel') { audio.sfx('giantstep', { gain: 0.55 }); ctx.cam.shake(0.04, 0.2); fx.puff([k.pos.x, 0.1, k.pos.z + 0.5], { size: 1.0, n: 4, quiet: true }); } }), f = this.firAt;
    await ctx.cutscene(async () => {
      this.poleOn = 0; this.pole.visible = false; k.pole = true; void taro.walkTo([20.2, 7.0] as unknown as V2, { speed: 4 }); void chika.walkTo([19.1, 6.7] as unknown as V2, { speed: 4 }).then(async () => { await chika.turnTo([f.x, f.z] as unknown as V2); void chika.play('point'); });
      await her.walkTo([m.at.hand.x - 0.7, m.at.hand.z + 0.5] as unknown as V2, { speed: 3.2 }); her.nav = null; const a = her.pos.clone(); await ctx.tween(0.35, (t) => { this.palm(v); her.pos.lerpVectors(a, v, t); her.pos.y += Math.sin(t * Math.PI) * 0.5; }); this.seat = 'hand'; her.settle('sit'); her.nose = 1; g.fox.hide(); k.settle('raise'); void ctx.cam.play('stand', 2.0); await ctx.wait(1.9); this.seat = null; const b = her.pos.clone(); await ctx.tween(0.6, (t) => { this.shoulder(v); her.pos.lerpVectors(b, v, t); her.pos.y += Math.sin(t * Math.PI) * 0.6; }, ease.inOut); this.seat = 'shoulder'; k.settle('ride'); k.lookAt(null); audio.sfx('laugh', { gain: 0.3 });
      ctx.app.rooted = true; ctx.own({ dispose: () => { ctx.app.rooted = false; } });
    });
    // from here on her hands are free: she sits up there and shows him the lamps
    this.lane = 0; pl.busy = false; pl.mark('ride'); ctx.cam.target = k; this.reach([k.pos.x + 3, 7.4, k.pos.z + 3]); void this.light(true); void ctx.cam.play('go', 2.6); k.speed = 2.6;
    // the tree for the market, on two sleds. Eleven people have tried. One hand is enough
    this.aim([f.x + 1, 6.2, f.z]); await k.walkTo([f.x - 2.6 * P.robotS, 0, f.z - 2.7 * P.robotS], { free: true, face: 0 });
    void this.light(false); void ctx.tween(0.3, (t) => { this.poleOn = 1 - t; }).then(() => { this.pole.visible = false; k.pole = true; }); k.settle('bend'); await ctx.wait(0.9); audio.sfx('creak', { pitch: -7 }); k.settle('stand'); audio.sfx('snowfall'); for (let i = 0; i < 4; i++) fx.puff([f.x - 2.4 + i * 1.7, 0.9, f.z + 0.4], { size: 1.3, n: 6, quiet: true }); void chika.play('surprise'); await ctx.tween(1.2, (t) => { this.firUp = t; }, ease.inOut); audio.sfx('thud', { gain: 0.6 }); ctx.cam.shake(0.05, 0.2); fx.puff([k.pos.x + 1.6, 6.6, k.pos.z], { size: 1.6, n: 7, quiet: true }); void chika.play('clap'); await ctx.wait(0.4); k.settle('ride'); this.reach([k.pos.x + 3, 7.0, k.pos.z + 3]); void this.light(true); void chika.walkTo([27.4, 4.1] as unknown as V2, { speed: 2.7, free: true }); void taro.walkTo([28.2, 3.6] as unknown as V2, { speed: 3, free: true }); // so far back that all of them is in the picture, not only their heads
    const names = ['カメラ', 'ピアノ', 'モカ'] as const; for (const [i, [x, z]] of P.lane.entries()) {
      const px = x - 3.1, pz = z + 1.9; this.aim([px + 2.4, 6.4, pz + 1.2]); await k.walkTo([px, land(px, pz), pz], { free: true }); const t0 = ctx.time; await ctx.until(() => this.asked[i] || ctx.gone || ctx.time - t0 > (i ? 3.2 : 5)); if (ctx.gone) return; this.asked[i] = true;
      this.aim([x, 4.75, z]); await ctx.wait(0.7); ctx.reveal.set([C.litLane1, C.litLane2, C.litLane3][i], 1); void L.fade([GL.lane1, GL.lane2, GL.lane3][i], 1, 0.6); audio.sfx('light', { pitch: i * 3 }); audio.yes(i + 1, 3); this.lane = i + 1; void pl.karel.say({ text: `${names[i]}…` }, { now: true, hold: 0.9 }); await ctx.wait(i === 2 ? 1.1 : 0.5);
    }
    this.aim([k.pos.x + 4, 7.2, k.pos.z + 2]); void k.walkTo([P.exit[0] + 8, 0, P.exit[2] + 1.4], { free: true }); await ctx.wait(0.9);
    off(); pl.mark('out'); await g.next(); // (she stays where she sits until the brush has covered it)
  }
  private seat: 'hand' | 'shoulder' | null = null;
  private palm(out: Vector3): Vector3 { const { m, k } = this.p; void k; return out.copy(m.at.hand).add(w.set(0, 0.30, 0.1)); }
  private shoulder(out: Vector3): Vector3 { return this.p.m.point('chest', [-1.30, 5.20, 0.20], out); }

  // ───────────────────────────────────────── every frame

  private carried = false;
  update(dt: number): void {
    const { ctx, m, k, pr, taro } = this.p, pl = this.play, r = this.rings; for (let i = 0; i < 6; i++) if (r.age[i] >= 0) { r.age[i] += dt; if (r.age[i] > 4.5) r.age[i] = -1; }
    this.shown += dt; if (this.beatIn >= 0) { this.beatIn += dt; if (this.beatIn >= T) { this.beatIn -= T; this.n++; this.shown = this.beatIn; k.beat(); if (this.n < 24 && this.n % 2 === 0) { r.age[this.nextRing] = 0; r.at.copy(m.at.心); this.nextRing = (this.nextRing + 1) % 6; } } }
    if (this.heartLight.on && !pl.heart) { const h = m.at.心; this.heartLight.at(h.x, h.y, h.z + 0.5); this.glow.set(h.x, h.y, h.z + 0.4, 0.22 + 0.78 * Math.min(1, this.shown * 16) * Math.exp(-this.shown * 4.5)); }
    if (pl.heart) { const h = pr.heart.position; if (!ctx.reveal.isOpen(C.litHeart)) ctx.reveal.set(C.litHeart, 1); this.heartLight.at(h.x, h.y, h.z + 0.25).set(0.42); this.carried = true; } else if (this.carried) { this.carried = false; if (!pl.is('beats')) this.heartLight.set(0); } // the way to its place glows red, then it is quiet
    if (ctx.reveal.isOpen(C.litChika)) { const c = this.p.chika; this.chikaLight.at(c.pos.x, c.pos.y + c.top * 0.8, c.pos.z + 0.3).set(0.85); }
    this.eyeLight.at(m.at.eye.x, m.at.eye.y, m.at.eye.z + 0.4);
    if (this.poleOn > 0) { const h = m.at.hand; v.copy(this.aimAt).sub(h); const d = v.length() || 1; v.multiplyScalar(1 / d); q.setFromUnitVectors(UP, v); const out = Math.min(0, d - 3.35); this.pole.position.set(h.x + v.x * out, h.y + v.y * out, h.z + v.z * out); this.pole.quaternion.copy(q); this.pole.scale.setScalar(this.poleOn); this.tip.set(this.pole.position.x + v.x * 3.3, this.pole.position.y + v.y * 3.3, this.pole.position.z + v.z * 3.3); this.poleLight.at(this.tip.x, this.tip.y, this.tip.z).set(this.poleLit); } else this.poleLight.set(0);
    if (this.fire.nose > 0) this.noseLight.at(pr.snow.pos.x - 0.1, 1.68, pr.snow.pos.z + 0.62).set(0.95); this.tailLight.set(this.fire.tail > 0 ? 1 : 0); if (this.fire.tail > 0) this.tailLight.at(taro.pos.x - Math.sin(taro.yaw) * 0.3, 0.6, taro.pos.z - Math.cos(taro.yaw) * 0.3); this.teaLight.set(this.fire.tea > 0 ? 0.95 : 0);
    if (this.fire.tea > 0 && dt > 0) { this.steamT -= dt; if (this.steamT < 0) { this.steamT = 1.7; fx.smoke([P.sled[0] + 0.45, 0.75, P.sled[2]], { size: 0.5, quiet: true }); } }
    if (this.p.F.go[FG.badge] < 60) this.p.F.shift(FG.badge, m.at.badge.x - this.lump.x, m.at.badge.y - this.lump.y, m.at.badge.z - this.lump.z);
    if (this.firUp > 0) { const { tree, ink } = this.yd.firs, u = this.firUp; m.point('chest', [2.05, 6.2, -0.2], v); m.point('chest', [2.05, 6.5, -1.2], w); this.dir.copy(w).sub(v).normalize(); this.qb.setFromUnitVectors(X1, this.dir); tree.quaternion.identity().slerp(this.qb, u); tree.position.lerpVectors(this.firAt, v, u); tree.position.y += Math.sin(u * Math.PI) * 0.9; if (ink) { tree.updateMatrix(); ink.matrix.copy(tree.matrix); ink.matrixWorld.copy(tree.matrix); } }
    if (this.seat) { const h = this.play.her; if (this.seat === 'hand') this.palm(h.pos); else this.shoulder(h.pos); }
  }
  restore(): void {
    const { ctx, m } = this.p, pl = this.play; m.show(m.id.legs, 0); m.show(m.id.eye, 0); if (!pl.is('beats')) return; this.alive(); if (!pl.is('mended')) { void ctx.opened.then(() => this.about()); return; }
    this.mended(); if (!pl.is('see')) return; this.seen(); if (!pl.is('name')) { ctx.cam.cut('robot'); return; } this.named(); ctx.cam.cut('offer'); void game; void flat;
  }
}
