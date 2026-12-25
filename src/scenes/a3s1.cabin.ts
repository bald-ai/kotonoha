/**
 * III-1, part A: the cabin. She lights the conductor, the conductor checks everything, the fox steps on a bell, paper comes off two old stones,
 * a lamp gives the night back, and the car goes where it goes. docs/acts/act3.md §3.4 and §3.5.
 *
 * One rule drives it: need = at the end ? (moving ? ストップ : ドア) : door open ? ドア : no lamp ? ライト : standing ? スタート : nothing.
 * Every seven seconds Chika points at the thing she needs and names it. Any press, in any order, at any time does something.
 */
import { Mesh, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { fxMaterial, U } from '../core/materials';
import { FX_HIDE } from '../core/look';
import { ease } from '../core/ease';
import type { NavPiece } from '../core/nav';
import { PIGMENT as Q } from '../core/look-palette';
import { fx } from '../fx';
import { str } from '../game/strings';
import { ink } from '../ink/app';
import { Geo, lerp, smoothstep, type V2, type V3 } from '../kit/geo';
import { Board, type Key } from './a3s1.board';
import { flat, FLOORY, NIGHT_AIR, WHITE_AIR, type Crew } from './a3s1.crew';
import type { Land } from './a3s1.land';
import { C, CAR, DOCK, LABEL, P, RIDE, floorAt, type Knob } from './a3s1.plan';
import { Ride } from './a3s1.ride';
import { SNOW, snowCap } from './a3s4.town';

type Need = 'door' | 'light' | 'start' | 'stop';
const CHIKA: V3 = [1.30, FLOORY, 0.12], SEAT: V3 = [CAR.bench[0] - 0.12, FLOORY + 0.5, CAR.bench[2] + 0.02], CALL = 7;

export class Cabin {
  readonly board: Board; readonly ride: Ride;
  /** The door she came in by, and the one at the other end. */ open = { L: true, R: false };
  /** The conductor's head shines ahead. */ lamp = false;
  private calling = -0; private bells = 0; private bangs = 0; private quick = 0; private rang = -9; private dark = 0; private still = false; private snore = 3.5; private wick = 0.6; private dip = 0; private tick = 0;
  private cap!: Mesh; private pine!: Mesh; private beard!: Mesh; private stache!: Mesh; private nimbus!: Mesh; private lump!: Mesh; private letter!: Mesh; private veil!: Mesh; private readonly veilU = { uK: { value: 0 } };
  private floors!: { low: NavPiece; high: NavPiece; inL: NavPiece; inR: NavPiece };
  private litCar; private litChika; private readonly lampWas = new Vector3(0, -99, 0); private readonly headWas = new Vector3(0, -99, 0);
  /** Part B begins. */ arrived: () => void = () => { /* set by the scene */ };

  constructor(readonly m: Crew, readonly land: Partial<Land>) {
    const { ctx } = m; this.ride = new Ride(m, m.car, DOCK.low, DOCK.high, RIDE.seconds, land, true);
    this.board = new Board(m, m.car, 'car', true, (k) => this.press(k), () => !m.busy && this.inside);
    this.litCar = ctx.light(m.car.to3([1.26, 2.5, 0.1]), { r: 2.6, color: '#ffc676', word: C.litCar }); this.litChika = ctx.light(m.car.to3([CHIKA[0], 0.95, 0.15]), { r: 1.35, color: '#ffb455', word: C.litChika });
  }

  // ───────────────────────────────────────── what is there

  build(): void {
    const { m } = this, { ctx } = m, car = m.car, prop = (fn: (g: Geo) => void, word: number = C.chika): Mesh => { const g = new Geo(120); g.paint({ word }); fn(g); return ctx.prop(g, { shadow: false }); };
    this.ride.build(); this.ride.bumped = (n) => { if (m.is('out')) return; if (n === 1) { m.mark('u', 1); void ctx.wait(0.5).then(() => { if (this.need === 'stop') void this.wants('stop'); }); } m.chika.hop(0.07); m.her.hop(0.05); if (n === 1) void m.chika.play('surprise'); };
    this.cap = prop((g) => { snowCap(g, 0.27, 0.17).paint({ word: C.chika }); }); this.cap.rotation.order = 'YXZ'; this.pine = prop((g) => { for (let i = 0; i < 4; i++) g.cone(0.34 - i * 0.07, 0.36, { sides: 10, color: Q.pine, kind: 'foliage' }).move(0, 0.12 + i * 0.2, 0); g.cyl(0.04, 0.05, 0.16, { sides: 6, color: Q.bark, kind: 'wood' }); }, C.ground); this.pine.visible = false;
    this.beard = prop((g) => { g.sheet(8, 7, (u, v) => { const w = 0.125 * (1 - v * 0.86) * (1 + 0.10 * Math.sin(v * 9)); return [(u - 0.5) * 2 * w + Math.sin(v * 5) * 0.014, -v * 0.44, 0.012 - v * 0.02 - Math.abs(u - 0.5) * 0.10 + 0.03 * Math.sin(v * 3)]; }, { color: '#fbfbf6', kind: 'paper', double: true, line: 'bold' }); for (const s of [-1, 1]) for (const k of [0, 1, 2]) g.rod([s * (0.03 + k * 0.025), -0.05, 0.03], [s * (0.015 + k * 0.010), -0.30 + k * 0.06, 0.03], 0.0035, { sides: 4, color: '#1b1820', line: 'thin' }); }); this.beard.visible = false;
    this.nimbus = prop((g) => { for (const [x, y, z, r] of [[-0.33, 0.03, 0.02, 0.15], [-0.13, 0.09, 0.02, 0.21], [0.14, 0.08, 0.02, 0.20], [0.35, 0.03, 0.02, 0.14], [-0.02, 0.02, 0.17, 0.19], [0.22, 0.0, 0.14, 0.15], [-0.24, 0.0, 0.13, 0.15]] as const) g.sphere(r, { seg: 14, color: '#fdfdfa', kind: 'paper', line: 'thin' }).scale(1, 0.72, 0.9).move(x, y, z); }); this.nimbus.visible = false;
    this.stache = prop((g) => { for (const s of [-1, 1]) g.plate(([[0, -0.012], [0.035, -0.030], [0.080, -0.020], [0.135, 0.030], [0.122, 0.046], [0.080, 0.016], [0.035, 0.014], [0, 0.012]] as V2[]).map((q): V2 => [q[0] * s, q[1]]), 0.02, { color: '#1b1820', kind: 'matte', bevel: 0.006, line: 'bold' }); }, 63); this.stache.visible = false;
    this.lump = prop((g) => { g.ico(0.42, 2, { color: SNOW, kind: 'snow' }).noise(0.14, 2).scale(1.15, 0.62, 0.95); }, C.ground); this.lump.visible = false;
    // the envelope without a name, as large as a fox. It lies on the bench while she travels
    this.letter = prop((g) => { g.box(0.66, 0.05, 0.42, { color: '#f7efdc', kind: 'paper', bevel: 0.012, line: 'normal' }); g.plate([[-0.31, 0], [0.31, 0], [0, 0.20]], 0.008, { color: '#efe3c8', kind: 'paper', line: 'thin' }).rotX(-Math.PI / 2).move(0, 0.056, 0.19); g.cyl(0.032, 0.036, 0.012, { sides: 12, color: Q.vermilionDeep, kind: 'metal' }).move(0, 0.058, 0.0); }, 63); this.letter.visible = false;
    // for a second the wall behind the conductor is white paper
    const q = new Geo(1); q.quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]); this.veil = ctx.mesh(new Mesh(q.bake(), ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uAt; out vec2 vP; out float vDep; void main() { vP = position.xy; vec4 e = viewMatrix * vec4(uAt.xyz + vec3(position.x * 2.7, position.y * 1.9, 0.), 1.); vDep = -e.z; gl_Position = projectionMatrix * e; }`,
      `precision highp float;${FX_HIDE}` + /* glsl */ `in vec2 vP; in float vDep; uniform float uK; uniform vec3 uPaper; layout(location = 0) out vec4 o; void main() { if (uK < .01 || hiddenAt(vDep)) discard; float a = smoothstep(1., .35, length(vP * vec2(1., .95))) * uK; vec3 C = mix(vec3(1., .80, .46), uPaper, smoothstep(.75, .15, length(vP - vec2(0., -.05)))); o = vec4(C * a, a); }`,
      { ...this.veilU, uAt: { value: this.veilAt }, uPaper: U.uPaper, ...ctx.app.pipe.fxUniforms }))), 'fx'); this.veil.frustumCulled = false; this.veil.visible = false;
    const nav = ctx.nav, strip = (d: V3, a: number, b: number): readonly (readonly [number, number])[] => [[d[0] + a, d[2] - 0.35], [d[0] + b, d[2] - 0.35], [d[0] + b, d[2] + 0.52], [d[0] + a, d[2] + 0.52]];
    this.floors = { low: nav.area(floorAt(DOCK.low, true).map(([x, z]) => [Math.min(x, DOCK.low[0] + 0.85), z] as const), DOCK.low[1] + FLOORY) /* the conductor stands on the right, and behind her nobody sees anybody */, high: nav.area(floorAt(DOCK.high, true), DOCK.high[1] + FLOORY, { on: false }), inL: nav.area(strip(DOCK.low, -2.75, -1.6), DOCK.low[1] + FLOORY), inR: nav.area(strip(DOCK.high, 1.5, 2.75), DOCK.high[1] + FLOORY, { on: false }) };
    this.ring();
    // the rabbit in the moon has heard that
    ctx.interact({ id: 'moon', at: P.moon, r: P.moonR, remote: true, quiet: true, priority: -0.8, when: () => m.is('night') && !m.busy && !this.hopping, use: () => this.rabbit() });
    m.g.hint({ id: 'car', about: { verb: 'press and watch', needs: 'Chika points at the thing and says what it is; the letters light with her voice', kanji: '開 and 閉 under the paper', funny: 'the flash in her face; snow on the fox' }, open: () => m.is('badge') && !m.is('out') && !m.busy && this.need !== null, look: () => ({ at: { pos: m.chika.pos, lift: 0.7 }, thing: 'girl with the cap' }), think: () => null, show: () => this.help() });
    void car;
  }
  private readonly veilAt = { x: 0, y: 0, z: 0, w: 0 };

  /** Everything as the save says. */
  restore(): void {
    const { m } = this, { ctx } = m, { car, chika } = m, out = m.is('out'), go = m.is('go');
    if (!m.is('lit')) { chika.light(0); chika.settle('droop'); } else { chika.light(1); chika.settle('stand'); this.cap.visible = false; this.board.gild(1); m.lamp(C.litChika, true); ctx.reveal.set(C.desk, 1); for (const l of Object.values(this.board.lamps).flat()) { l.lit = 0.7; l.touch(); } }
    if (m.is('peel')) { this.board.peel(1); void this.board.bare(0); }
    if (m.is('bell')) ctx.reveal.set(C.bell, 1);
    this.open.L = !m.is('door') || go ? !m.is('door') : false; car.door('L', this.open.L ? 1 : 0);
    if (m.is('night')) { this.lamp = true; car.lamp = 1; m.lamp(C.litCar, true); car.press('light', 1); }
    if (go) {
      const u = m.is('stop') ? 1 : Math.min(0.98, Number(m.g.num('u')) || 0.02); this.ride.jump(u); car.slid = 1; this.ride.update(0);
      if (out || m.is('leaving')) { this.open.R = true; car.door('R', 1); if (!out) void ctx.opened.then(() => ctx.wait(0.3)).then(() => this.outside()); } else if (!m.is('stop')) { this.ride.start(); void ctx.opened.then(() => { audio.loop('cablecar', 0.5); if (!m.is('yama')) void this.trip(); }); }
    }
    this.floor();
    const at = (p: V3): V3 => car.to3(p); chika.pos.set(...at(CHIKA)); chika.yaw = m.is('lit') ? -0.6 : 0.5; this.cap.position.set(chika.pos.x, chika.pos.y + chika.top - 0.02, chika.pos.z);
    const fox = m.g.fox;
    if (go && !out) { // on the way: everybody is on board
      m.her.place(at([-0.7, FLOORY, 0.3]), 0.4); this.aboard(); this.letter.visible = true; fox.show(at(SEAT), 0.9); fox.body.nav = null; fox.settle('sleep'); ctx.cam.cut(this.ride.shot(ctx.cam.shots.cabinGo, 0));
    } else if (!go) { if (this.within(m.her.pos.x)) ctx.cam.cut('cabin'); if (!m.is('lit')) { const [x, , z] = P.sign1; fox.show([x + 0.5, 3.18, z + 0.12], 0.4); fox.body.nav = null; fox.settle('sit'); this.waits = true; } else fox.follow(); }
  }
  private waits = false;

  // ───────────────────────────────────────── where people are

  /** x of the world: is it in the cabin? */
  private within(x: number): boolean { return Math.abs(x - this.m.car.pos.x) < CAR.L / 2 - 0.05 && !this.m.is('out'); }
  get inside(): boolean { return this.within(this.m.her.pos.x); }
  private floor(): void {
    const f = this.floors, up = this.m.is('stop') || this.ride.u >= 1, moving = this.m.is('go') && !this.m.is('stop');
    f.low.on = !up && !moving; f.inL.on = !up && !moving && this.open.L; f.high.on = up && !moving; f.inR.on = up && !moving && this.open.R;
  }
  private aboard(): void { const { m } = this; m.board(m.car, [m.her, m.chika, m.g.fox.body]); m.ctx.cam.floorY = 0; }
  private ashore(): void { const { m } = this; m.land(); }

  // ───────────────────────────────────────── the rule

  get docked(): boolean { return !this.m.is('go') || this.m.is('stop'); }
  get need(): Need | null {
    const m = this.m, r = this.ride; if (!m.is('badge')) return null;
    if (m.is('go') && r.u >= 1) return r.moving ? 'stop' : this.open.R ? null : 'door';
    return this.open.L ? 'door' : !this.lamp ? 'light' : !r.moving ? 'start' : null;
  }
  /** What she points at: the thing itself, never its sign. */
  private thing(n: Need): V3 { const c = this.m.car; return n === 'door' ? c.to3([this.ride.u >= 1 ? 2.2 : -2.2, 1.0, 0.1]) : n === 'light' ? c.to3([9, 1.5, -0.2]) : n === 'start' ? c.to3([14, 5.2, 0]) : [P.wheel2[0] - 1.0, DOCK.high[1] + 0.8, DOCK.high[2] + 0.8]; }
  /** She points at the thing she needs and names it. */
  async wants(n: Need | null = this.need): Promise<void> {
    const { m } = this; if (!n || this.still) return; this.calling = 0; const lamps = this.board.lamps[n as Knob]; m.g.saw(LABEL[n], 'car');
    await m.call(this.thing(n), LABEL[n], { quick: true, lamps });
  }
  private help(): void { const n = this.need; if (!n) return; const k: Key = n !== 'door' ? n : !this.m.is('peel') ? 'paper' : this.ride.u >= 1 ? 'open' : 'shut'; if (n !== 'door') void this.m.spell(this.board.lamps[n]); this.board.move(k); void this.press(k); }

  // ───────────────────────────────────────── any press

  /** Pressed while nobody is there to hear it. */
  private dull = 0;
  async press(k: Key): Promise<void> {
    const { m } = this, { ctx, chika } = m; if (m.busy) return; this.calling = 0;
    if (!m.is('lit')) { // nobody at home: a dull knock; the snow on her cap slides
      if (k === 'light') { // the blade falls back, and the lamp over her tries, twice. Something else has to burn first
        const { car } = m; this.board.knife(true, 0.12); await ctx.wait(0.16); for (const q of [0.42, 0.2]) { audio.sfx('relay', { gain: 0.6, pitch: q > 0.3 ? 0 : -4 }); await ctx.tween(0.2, (u) => { car.lamp = q * Math.sin(u * Math.PI); }); await ctx.wait(0.09); } car.lamp = 0; this.board.knife(false, 0.3);
      }
      if (++this.dull > 1) m.g.remark(...(this.dull > 3 ? (['not.3-1.smoke', 'not.3-1.dull'] as const) : (['not.3-1.dull'] as const)));
      audio.sfx('knock', { pitch: -4 }); void chika.play('nod'); await ctx.tween(0.55, (q) => { this.cap.rotation.z = Math.sin(q * Math.PI * 2) * 0.14 * (1 - q); this.dip = 0.02 * Math.sin(q * Math.PI); }); return;
    }
    const knob: Knob = k === 'paper' || k === 'open' || k === 'shut' ? 'door' : k; if (knob !== 'door') { m.g.saw(LABEL[knob], 'car'); void m.spell(this.board.lamps[knob]); }
    this.busyFor(k); // (one thing at a time, but the bell always rings)
    switch (k) {
      case 'paper': return this.peel();
      case 'bell': return this.ring_();
      case 'open': case 'shut': return this.swing(k === 'open');
      case 'light': return this.light();
      case 'start': return this.go();
      case 'stop': return this.halt();
    }
  }
  private busyFor(_k: Key): void { this.still = true; void this.m.ctx.wait(1.4).then(() => { this.still = false; }); }

  private async ring_(): Promise<void> {
    const { m } = this; if (!m.is('bell')) { m.mark('bell'); void m.give('ベル', m.car.to3([m.car.x.bell, 1.5, -0.9]), { seconds: 1.4, reach: 4 }); } m.confirm('ベル'); const now = m.ctx.time; this.quick = now - this.rang < 1.9 ? this.quick + 1 : 1; this.rang = now;
    if (this.quick >= 5) { this.quick = 0; void m.g.fox.do('shiver'); m.chika.settle('hide'); void m.ctx.wait(2.2).then(() => { if (m.chika.base === 'hide') m.chika.settle('stand'); }); } else void m.say('chika', 'ベル！', { act: this.quick > 2 ? 'surprise' : 'nod' });
    if (m.is('go') && this.bells++ % 2 === 0) void m.ctx.wait(1.3).then(() => { audio.sfx('say', { who: 'lantern', pitch: -9, gain: 0.28 }); void m.ctx.wait(0.16).then(() => audio.sfx('say', { who: 'lantern', pitch: -11, gain: 0.24 })); }); // a very old voice, far away: hai!
  }

  private async peel(): Promise<void> {
    const { m } = this, { ctx } = m; if (m.is('peel')) return; m.mark('peel'); audio.sfx('peel');
    void this.board.bare(1.1); await ctx.tween(1.15, (k) => { this.board.peel(k); }, ease.out); void m.say('chika', 'アレ？', { act: 'huh' }); m.g.saw('開', 'car'); m.g.saw('閉', 'car'); await ctx.wait(0.8);
  }

  private async swing(open: boolean): Promise<void> {
    const { m } = this, { ctx, car } = m, r = this.ride, up = r.u >= 1, side = up ? 'R' : 'L';
    if (m.is('go') && !m.is('stop')) { if (open) { void m.say('chika', 'ch.no', { act: 'shake' }); audio.sfx('buzz', { gain: 0.35 }); } else { audio.sfx('clank', { gain: 0.4 }); void m.chika.play('nod'); } return; }
    if (this.open[side] === open) { // there already: it bangs. Open: a load of snow falls in on the fox
      audio.sfx('cabledoor', { gain: 0.6 }); void ctx.tween(0.4, (k) => car.door(side, (open ? 1 : 0) + Math.sin(k * Math.PI) * (open ? 0.10 : 0.06))); if (open && !up) void this.snowIn(); return;
    }
    if (!open && !up && !this.inside) return;
    const first = !open && !up && !m.is('door'), leaves = open && up && !m.is('out'); this.open[side] = open; if (first) m.mark('door'); if (leaves) m.mark('leaving'); audio.sfx('cabledoor'); if (open) this.floor();
    await ctx.tween(0.62, (k) => car.door(side, open ? k : 1 - k), open ? ease.back : ease.inOut); audio.sfx('thud', { gain: 0.55 }); if (!open) this.floor();
    if (up) { if (open) await this.outside(); return; }
    if (first) { m.confirm('ドア'); void m.give('ドア', car.to3([-2.2, 1.2, 0.1]), { seconds: 1.8, reach: 7 }); await ctx.wait(0.25); await m.call(car.to3([-2.2, 1.0, 0.1]), 'ドア', { yoshi: true }); void this.wants(); }
    else if (!open) { void m.good('ドア'); } else void m.chika.play('huh');
  }
  private async snowIn(): Promise<void> {
    const { m } = this, { ctx, car } = m, f = m.g.fox, at = car.to3([-1.62, FLOORY, 0.12]); if (this.lump.visible) return; this.bangs++;
    const p = f.body.pos, near = Math.hypot(p.x - at[0], p.z - at[2]) < 1.6; if (near || this.bangs === 1) await Promise.race([f.sit([at[0], at[1], at[2]] as V3, { speed: 3.4 }), ctx.wait(0.9)]);
    this.lump.visible = true; this.lump.scale.setScalar(1); await ctx.tween(0.36, (k) => { this.lump.position.set(p.x, lerp(at[1] + 2.4, at[1] + 0.24, k * k), p.z); }, ease.linear); audio.sfx('snowfall'); fx.puff([p.x, at[1] + 0.3, p.z], { quiet: true }); void m.her.play('surprise');
    await ctx.wait(1.0); void f.do('shiver'); audio.sfx('pof'); fx.puff([p.x, at[1] + 0.35, p.z], { quiet: true }); await ctx.tween(0.22, (k) => { this.lump.scale.setScalar(1 - k); }); this.lump.visible = false; await ctx.wait(0.5); if (this.docked) f.follow();
  }

  private async light(): Promise<void> {
    const { m } = this, { ctx, chika, car } = m;
    if (!m.is('night') && this.open.L) { // a flash in your face
      this.board.knife(true, 0.12); audio.sfx('light'); chika.flame = 2.6; void chika.turnTo(m.her); void m.her.play('surprise'); await ctx.wait(0.4); chika.flame = 1; this.board.knife(false, 0.12); chika.settle('hide'); void m.say('chika', 'ライト？！'); await ctx.wait(1.5); chika.settle('stand'); if (this.open.L) await this.wants('door'); return;
    }
    if (!m.is('night')) return this.night();
    this.lamp = !this.lamp; this.board.knife(this.lamp); audio.sfx(this.lamp ? 'light' : 'relay');
    if (this.lamp) { chika.flame = 1; m.lamp(C.litCar, true); m.lamp(C.litChika, true); if (this.dark > 0) { void this.dawn(); if (m.travelling && ctx.cam.shot !== ctx.cam.shots.river && ctx.cam.shot !== ctx.cam.shots.yama && m.is('yama')) void this.along('cabinGo', 2.2); } this.dark = 0; void chika.play('nod'); }
    else { chika.flame = 0.12; m.lamp(C.litCar, false); m.lamp(C.litChika, false); this.dark = 0.001; if (m.travelling) void this.starlight(); }
    void ctx.tween(0.5, (k) => { car.lamp = this.lamp ? k : 1 - k; });
  }
  private hopping = false;
  /** Whoever points at the moon gets an answer. */
  private async rabbit(): Promise<void> {
    const { m } = this, { ctx, night } = m; this.hopping = true; m.her.lookAt(P.moon); m.g.saw('月', 'moon');
    for (let i = 0; i < 3; i++) { await ctx.tween(0.46, (k) => night.hop(Math.sin(k * Math.PI)), ease.linear); audio.sfx('tok', { pitch: -9 - (i % 2) * 3, gain: 0.34, pan: m.pan(P.moon[0]) }); await ctx.wait(0.14); }
    night.hop(0); if (!m.busy && !m.is('soup')) void m.good('ツキ'); await ctx.wait(1.2); m.her.lookAt(null); this.hopping = false;
  }
  /** The secret of the ride: without a lamp the river of stars comes out, and six of them are a fox. */
  private async starlight(): Promise<void> {
    const { m } = this, { ctx, night } = m, f = m.g.fox, off = (): boolean => !this.lamp && m.travelling; await ctx.wait(0.8); if (!off()) return;
    void this.along('ride', 2.8, 2.4); void ctx.tween(3.6, (k) => { if (off()) night.stars(0.3 + 0.7 * k, 0); }); await ctx.wait(3.0); if (!off()) return;
    const [x, y] = this.sky(0.24, 0.80), far: V3 = [x, y, -90]; night.stars(1, 0, x, y); m.chika.lookAt(far); m.her.lookAt(far); void ctx.tween(4.2, (k) => { if (off()) night.stars(1, k); }, ease.linear);
    for (let i = 0; i < 6; i++) { audio.sfx('sparkle', { pitch: [0, 4, 7, 12, 9, 7][i], gain: 0.4 }); await ctx.wait(0.7); if (!off()) return; if (i === 2) { f.settle('sit'); f.look(far); } }
    m.mark('foxstars'); await ctx.wait(6); if (off()) await this.along('cabinGo', 2.6); // the switch is in there
  }
  private async dawn(): Promise<void> { const { night, ctx } = this.m; await ctx.tween(1.6, (k) => { night.stars(1 - 0.7 * k, 1 - k); }); night.stars(0.3, 0); this.m.her.lookAt(null); this.m.g.fox.look(null); this.m.chika.lookAt(this.m.her); if (this.m.is('go') && !this.m.is('out')) this.m.g.fox.settle('sleep'); }
  /** A point of the backdrop, given where it should be in the picture (0..1 from the lower left). */
  private sky(px: number, py: number): [number, number] {
    const c = this.m.ctx.cam, p = c.cam.position, h = c.tall / c.dist / 2, w = h * (this.m.ctx.app.width / this.m.ctx.app.height), a = (px * 2 - 1) * w, b = (py * 2 - 1) * h, d = [c.fwd.x + c.right.x * a + c.up.x * b, c.fwd.y + c.right.y * a + c.up.y * b, c.fwd.z + c.right.z * a + c.up.z * b], t = (-95 - p.z) / d[2];
    return [p.x + d[0] * t, p.y + d[1] * t];
  }

  // ───────────────────────────────────────── light her: 火 on 人 = 光

  private ring(): void {
    const { m } = this, { ctx, chika } = m, head = { pos: chika.pos, lift: 0.88 }, up = (): V3 => [chika.pos.x, chika.pos.y + 1.0, chika.pos.z];
    m.g.ring({ id: 'chika', at: head, drawn: false, r: 0.36, fixed: ['人'], layout: 'tb', stand: flat(m.car.to3([0.42, 0, 0.42])), thing: 'dark girl with the cap', wants: ['火'], when: () => !m.is('lit') && !m.busy,
      about: { verb: 'give', needs: 'a head like a lamp, without a fire; 火 from the shrine; a sign can be put on a person', kanji: '火 on 人 makes 光, light', funny: '木 lets her snore under a pine, 山 makes her a hermit, 口 a big brother' },
      makes: { 光: () => this.wake(), 兄: () => this.near(async () => { // the big brother: he disapproves, in his sleep
        const o = this.stache; o.visible = true; audio.sfx('pop', { pitch: -4 }); await ctx.tween(0.35, (k) => { this.wear(o, 0.665); o.scale.setScalar(Math.max(0.01, k)); }, ease.back); audio.sfx('buzz', { gain: 0.3 }); void chika.play('shake'); void m.say('chika', 'ch.no'); await ctx.tween(2.0, (k) => { this.wear(o, 0.665); o.rotation.z = Math.sin(k * 40) * 0.06; }, ease.linear);
        await ctx.tween(0.25, (k) => { this.wear(o, 0.665); o.scale.setScalar(Math.max(0.01, 1 - k)); }); o.visible = false;
      }) },
      signs: {
        木: () => this.near(async () => { const p = this.pine; p.position.set(chika.pos.x + 0.42, chika.pos.y, chika.pos.z - 0.22); p.visible = true; audio.sfx('pop'); await ctx.tween(0.4, (k) => p.scale.setScalar(Math.max(0.01, k)), ease.back); chika.settle('lean'); audio.sfx('snore'); await ctx.wait(1.6); audio.sfx('snore', { pitch: -3 }); fx.puff([p.position.x, p.position.y + 0.9, p.position.z + 0.2], { quiet: true }); await ctx.wait(1.5); chika.settle('droop'); await ctx.tween(0.3, (k) => p.scale.setScalar(Math.max(0.01, 1 - k))); p.visible = false; }),
        山: () => this.near(async () => { // the hermit on his cloud
          const y = chika.pos.y, b = this.beard, c = this.nimbus; chika.settle('sit'); b.visible = c.visible = true; audio.sfx('sparkle', { gain: 0.4 }); audio.sfx('rin', { pitch: -5, gain: 0.5 });
          await ctx.tween(3.6, (k) => { const h = smoothstep(0, 0.22, k) * smoothstep(1, 0.86, k); chika.pos.y = y + 0.42 * h + 0.025 * Math.sin(k * 15) * h; this.wear(b, 0.60); b.scale.setScalar(Math.max(0.01, smoothstep(0, 0.12, k))); c.position.set(chika.pos.x, chika.pos.y - 0.10, chika.pos.z + 0.02); c.scale.set(1.15 * h + 0.01, 0.9 * h + 0.01, 1.1 * h + 0.01); this.wear(this.cap, chika.top - 0.02, 0); }, ease.linear);
          chika.pos.y = y; b.visible = c.visible = false; audio.sfx('thud', { gain: 0.35 }); fx.puff([chika.pos.x, y + 0.1, chika.pos.z + 0.2], { quiet: true }); chika.settle('droop'); this.cap.rotation.set(0, 0, 0); await ctx.wait(0.5);
        }),
        水: () => this.near(async () => { audio.sfx('splash'); fx.water(up()); void chika.play('shiver'); await ctx.wait(1.3); void chika.play('shiver'); audio.sfx('sneeze', { pitch: 3 }); await ctx.wait(1.3); }),
      },
      other: async () => { audio.sfx('sweep', { gain: 0.4 }); await ctx.tween(0.5, (q) => { this.cap.rotation.z = Math.sin(q * Math.PI) * 0.2; }); return false; } });
  }

  /** A joke is only one if it can be seen: from close by, and back again. */
  private async near(fn: () => Promise<void>): Promise<void> { const c = this.m.ctx.cam; void c.play('chika', 0.9); await this.m.ctx.wait(0.45); await fn(); if (!this.m.busy && c.shot === c.shots.chika) void c.play('cabin', 1.3); }
  /** Something on her face: it goes where her head goes. y = height on her head as she stands. */
  private wear(o: Mesh, y: number, z = 0.215): void { const c = this.m.chika; c.body.point('head', [0, y, z], spot); o.position.copy(spot); o.rotation.y = c.yaw; }

  private async wake(): Promise<void> {
    const { m } = this, { ctx, car, chika } = m; m.mark('lit'); m.busy = true; this.waits = false;
    try {
      await ctx.cutscene(async () => {
        const at = (): V3 => [chika.pos.x, chika.pos.y + 0.95, chika.pos.z], x = chika.pos.x, y = chika.pos.y, z = chika.pos.z, cap = this.cap.position.clone();
        void ctx.cam.play('chika', 1.3); void this.foxTo(car.to3([-1.15, FLOORY, 0.5])).then(() => m.g.fox.look([x, y + 1, z])); void m.her.walkTo(car.to3([0.02, FLOORY, 0.36]), { speed: 1.2, face: chika }); fx.hush(1.2); audio.sfx('fire', { gain: 0.6 }); await ctx.wait(0.35);
        chika.flame = 0.5; await ctx.wait(0.3); chika.flame = 0.08; await ctx.wait(0.45); chika.flame = 0.7; await ctx.wait(0.18); chika.flame = 0.25; await ctx.wait(0.3);
        // now she is the sign: her fire on top, her legs apart below, and behind her on the white the strokes settle
        audio.sfx('light'); audio.cue('word'); chika.flame = 1.9; chika.settle('stand'); void chika.turnTo(0); void chika.play('hikari');
        Object.assign(this.veilAt, { x: x + 0.02, y: y + 0.86, z: z - 0.52 }); this.veil.visible = true; void ctx.tween(0.35, (k) => { this.veilU.uK.value = k; });
        void ctx.tween(0.8, (k) => { this.cap.rotation.z = k * 1.2; this.cap.position.set(cap.x + 0.32 * k, cap.y - 0.9 * k * k, cap.z + 0.1 * k); }).then(() => { this.cap.visible = false; fx.puff([x + 0.32, y + 0.1, z + 0.1], { quiet: true }); audio.sfx('pof', { gain: 0.5 }); });
        const seen = ink.fuse(ctx, { parts: ['火', '人'], result: '光', speed: 1.15, place: { position: [x, y + 0.88, z - 0.50], size: 2.36, style: 'paint', color: [0.86, 0.46, 0.10] }, seats: [{ x: 0.5, y: 0.70, size: 0.62 }, { x: 0.5, y: 0.26, size: 0.66 }], contact: () => { fx.sparkle(at()); void m.give('光', at(), { seconds: 1.8, reach: 5 }); m.lamp(C.litChika, true, at()); } });
        m.g.confirm('光', 'chika', { at: [x + 1.0, y + 1.5, z] }); const sign = await Promise.race([seen, ctx.wait(3.2).then(() => null)]); await ctx.wait(1.0);
        void m.flood(C.desk, car.to3([0.4, 1.7, -1]), 2.0, 6); audio.sfx('relay'); for (const l of Object.values(this.board.lamps).flat()) void m.glow(l, 0.5, 0.8);
        void ctx.tween(0.7, (k) => { this.veilU.uK.value = 1 - k; }).then(() => { this.veil.visible = false; }); if (sign) sign.remove(); else void seen.then((s) => s.remove()); void ctx.tween(1.2, (k) => this.board.gild(k)); chika.flame = 1;
        await this.round();
      }, { skip: true });
    } finally { this.settleRound(); m.busy = false; }
  }
  /** Her round: herself, the fox, and you. */
  private async round(): Promise<void> {
    const { m } = this, { ctx, chika: c, her, car } = m, f = m.g.fox;
    void ctx.cam.play('round', 1.6); void m.g.tell('s31.check'); c.settle('salute'); audio.sfx('whistle', { gain: 0.45 }); await ctx.wait(0.6); c.settle('stand');
    void c.play('yoshi'); await m.say('chika', 'ch.self', { hold: 0.6 }); await ctx.wait(0.2);
    void this.foxTo(car.to3([-1.05, FLOORY, 0.50])); await ctx.wait(0.5); await c.turnTo([f.at.x, f.at.z]); void c.play('point'); audio.cue('tegami'); await m.say('chika', 'ch.fox', { hold: 0.7 }); void f.do('nod'); void ctx.wait(0.5).then(() => m.print('a3s1.chika', str('pic.chika.a'))); void c.play('yoshi'); await m.say('chika', 'ch.tegami', { hold: 0.6 });
    void ctx.cam.play('pin', 1.7); await c.turnTo(her); void c.play('point'); await m.say('chika', 'アナタ…', { romaji: 'anata…', hold: 0.8 }); await c.play('huh');
    const p = her.pos, q = car.to3([1.0, FLOORY, 0.42]), sx = Math.sign(c.pos.x - p.x) || 1; await c.walkTo([p.x + sx * 0.52, p.y, p.z + 0.02], { near: 0.05 }); void c.play('reach'); audio.sfx('stamp', { gain: 0.5 }); her.scarf.mood = 'up'; await ctx.wait(0.85); her.scarf.mood = 'free'; her.badge = true; m.mark('badge'); audio.sfx('sparkle', { gain: 0.3 }); await ctx.wait(0.7);
    void ctx.cam.play('round', 1.5); await c.walkTo(q); await c.turnTo(her); void c.play('yoshi'); await m.say('chika', 'ch.you', { hold: 0.8 }); this.greeted(); void m.g.tell('s31.badge');
    // and to work. In the middle of the paper, as always. Nothing. While she shakes the board, somebody walks over the ledge
    void ctx.cam.play('cabin', 1.8); void this.foxTo(car.to3([0.80, FLOORY, 0.45])); await c.walkTo(car.to3([car.x.door + 0.35, FLOORY, -0.36])); await c.turnTo(car.to3([-2.4, 0, 0.1]) as never); void c.play('point'); await m.say('chika', 'ドア！', { hold: 0.5 }); await c.turnTo(Math.PI);
    void this.pawOnBell(); for (let i = 0; i < 3; i++) { void c.play('reach'); audio.sfx('switch', { pitch: -6, gain: 0.5 }); void ctx.tween(0.3, (k) => car.press('door', Math.sin(k * Math.PI))); await ctx.wait(0.55); }
    await ctx.until(() => m.is('bell')); await ctx.wait(1.9); await Promise.race([this.foxTo(car.to3([-1.05, FLOORY, 0.50])), ctx.wait(1.4)]);
  }
  /** Said twice, and pointed at: these three she knows from the river, only the letters were round there. */
  private greeted(): void { if (this.met) return; this.met = true; for (const w of ['テガミ', 'アナタ', 'ヨシ']) this.m.confirm(w, 'round'); }
  private met = false;
  /** Whatever was skipped: how things are after the round. */
  private settleRound(): void {
    const { m } = this, { chika: c, car, her } = m, f = m.g.fox; c.stop(); c.settle('stand'); c.flame = 1; this.cap.visible = false; this.veil.visible = false; this.veilU.uK.value = 0; this.board.gild(1); her.badge = true; her.scarf.mood = 'free'; m.mark('badge'); m.ctx.reveal.set(C.desk, 1); m.lamp(C.litChika, true); this.greeted(); this.board.seen();
    for (const l of Object.values(this.board.lamps).flat()) if (l.lit < 0.5) { l.lit = 0.7; l.touch(); }
    if (!m.is('bell')) { m.mark('bell'); m.confirm('ベル'); void m.give('ベル', car.to3([car.x.bell, 1.5, -0.9]), { seconds: 1.4, reach: 4 }); }
    f.body.nav = m.ctx.nav; f.show(car.to3([-1.05, FLOORY, 0.50])); f.follow(); void c.walkTo(car.to3([CHIKA[0], FLOORY, 0.12])).then(() => c.turnTo(-0.7)).then(() => { this.calling = CALL - 1.2; }); if (m.ctx.cam.shot !== m.ctx.cam.shots.cabin && !m.is('go')) void m.ctx.cam.play('cabin', 1.2);
  }
  private async foxTo(p: V3): Promise<void> { const f = this.m.g.fox; f.body.nav = null; await f.sit(p, { speed: 2.6 }); }
  /** Over the bench, onto the ledge, along it, and onto the bell. By accident. */
  private async pawOnBell(): Promise<void> {
    const { m } = this, { ctx, car } = m, f = m.g.fox, y = CAR.board.ledge; f.body.nav = null;
    for (const p of [[1.25, CAR.bench[1] + 0.5, -0.70], [1.42, y, -0.86], [car.x.start, y, -0.86], [car.x.bell + 0.20, y, -0.84]] as V3[]) { audio.sfx('foxhop', { gain: 0.4 }); if (p[0] === car.x.start) void ctx.cam.play('paw', 1.3); await f.sit(car.to3(p), { speed: 2.4, pose: 'stand' }); if (m.is('bell')) return; }
    void f.do('push'); await ctx.wait(0.35); this.board.move('bell'); m.mark('bell'); m.g.saw('ベル', 'panel.bell'); void m.spell(this.board.lamps.bell); void m.say('chika', 'ベル！', { act: 'surprise' }); m.confirm('ベル'); void m.give('ベル', car.to3([car.x.bell, 1.5, -0.9]), { seconds: 1.4, reach: 4 }); f.settle('innocent'); void m.g.tell('acc.3');
  }

  // ───────────────────────────────────────── the night, the wow

  private async night(): Promise<void> {
    const { m } = this, { ctx, chika: c, car, night } = m; m.mark('night'); this.lamp = true; m.busy = true; m.confirm('ライト'); this.board.knife(true);
    const from = new Vector3(), dir: V3 = [0.952, 0.306, 0], head = (): Vector3 => from.set(c.pos.x + 0.3, c.pos.y + 0.86, c.pos.z);
    try {
      await ctx.cutscene(async () => {
        void c.walkTo(car.to3([1.52, FLOORY, 0.12])).then(() => c.turnTo(Math.PI / 2)); await ctx.cam.play('night', 2.7); fx.hush(1.4); c.settle('peer');
        audio.sfx('relay'); c.flame = 0.1; await ctx.wait(0.62);                             // half a second of nothing
        audio.sfx('light', { pitch: -5 }); audio.sfx('whirr', { gain: 0.4 }); c.flame = 2.6; void ctx.mood.to(NIGHT_AIR, 3.2); night.aim(head(), dir); ctx.cam.shake(0.12, 0.3);
        void ctx.tween(0.5, (k) => { car.lamp = k; }); m.lamp(C.litCar, true, car.to3([1.5, 2, 0])); void m.give('ライト', car.to3([1.2, 1, 0]), { seconds: 2.0, reach: 9 });
        void ctx.wait(0.5).then(() => { audio.sfx('flood'); audio.cue('colour'); });
        void ctx.wait(1.5).then(() => this.appear(true, false)); void ctx.wait(3.35).then(() => this.appear(true, true));
        // last of all, in the dark: one small lit box on a rock, under the moon
        void ctx.wait(4.1).then(() => { audio.sfx('ding', { pitch: 5, gain: 0.3 }); m.lamp(C.litMachine, true); void m.flood(C.machine, [P.machine[0], P.machine[1] + 1, P.machine[2]], 0.9, 6); });
        await ctx.tween(4.3, (k) => { const t = k * 4.3; const run = 2700 * Math.min(1, t / 2.6) ** 1.35 + 900 * Math.max(0, t - 2.6); night.spread(run, smoothstep(2.35, 3.7, t)); this.land.rope?.(Math.min(1, run / 760)); if (t > 3.2) night.shine(head(), dir, Math.min(1, (t - 3.2) / 0.9)); }, ease.linear);
        night.set(true); this.appear(true, true); ctx.reveal.set(C.ground, 1); audio.loop('snow', 0.22); audio.loop('wind', 0.30); c.flame = 1; await ctx.wait(2.1);
        c.settle('stand'); await ctx.cam.play('cabin', 2.2); await m.call(car.to3([9, 1.5, -0.2]), 'ライト', { yoshi: true });
      }, { skip: true });
    } finally { this.nightfall(); m.busy = false; }
    void this.wants();
  }
  /** How the world is once there is a night. */
  nightfall(): void {
    const { m } = this, { ctx, night, car, chika } = m; night.set(true); night.stars(0.3, 0); ctx.mood.set(NIGHT_AIR); ctx.reveal.set(C.ground, 1); ctx.reveal.set(C.machine, 1); m.lamp(C.litMachine, true); m.lamp(C.litCar, true); car.lamp = 1; this.lamp = true; chika.flame = 1; chika.settle('stand'); audio.loop('snow', 0.22); audio.loop('wind', 0.30);
    this.appear(true, true);
  }
  private appear(on: boolean, late: boolean): void { const { m, land } = this; for (const o of land.far ?? []) if (o) o.visible = on; land.rope?.(on ? 1 : 0); if (late) { m.car2.visible = m.beru.visible = on; for (const f of land.late ?? []) f(on); } }
  /** Nothing but paper. */
  dayless(): void { const { m } = this; m.night.set(false); m.ctx.mood.set(WHITE_AIR); m.ctx.reveal.set(C.ground, 0); this.appear(false, true); audio.loop('snow', 0.4); }

  // ───────────────────────────────────────── and it goes

  private async go(): Promise<void> {
    const { m } = this, { ctx, chika: c } = m, r = this.ride;
    if (r.moving) { void c.play('nod'); return; }
    if (this.docked && !m.is('stop') && this.open.L) { r.jerk(); void m.her.play('surprise'); void m.say('chika', 'ドア！', { act: 'panic' }); await ctx.wait(1.2); void this.wants('door'); return; }
    if (!this.lamp) { r.jerk(); await this.wants('light'); return; }
    if (m.is('stop')) { r.jerk(); audio.sfx('boing', { gain: 0.5 }); void c.play('huh'); return; }
    r.start(); audio.sfx('clank'); audio.loop('cablecar', 0.5); m.confirm('スタート');
    if (m.is('go')) return;
    m.mark('go'); m.mark('u', 0.02); this.floor(); this.aboard(); void m.give('スタート', m.car.to3([0, 3.8, 0]), { seconds: 2.4, reach: 9 }); void this.foxToBed();
    void ctx.wait(0.9).then(() => this.shed()); await ctx.wait(0.4); void m.call(this.thing('start'), 'スタート', { yoshi: true }); void this.trip();
  }
  /** The snow on the roof stays behind. */
  private async shed(): Promise<void> { const { ctx, car } = this.m; audio.sfx('sweep'); await ctx.tween(1.5, (k) => { car.slid = k; }, ease.in); car.slid = 1; audio.sfx('snowfall', { gain: 0.5 }); }
  private async foxToBed(): Promise<void> { const { m } = this, f = m.g.fox, car = m.car; f.body.nav = null; this.letter.visible = true; await f.sit(car.to3([1.0, FLOORY, 0.1]), { speed: 2 }); await f.sit(car.to3(SEAT), { speed: 2 }); await f.body.turnTo(0.9); if (m.is('go') && !m.is('out')) f.settle('sleep'); }

  /** The camera goes along with the car: from outside, or looking in. */
  private along(name: 'ride' | 'cabinGo', sec: number, lead = 0): Promise<void> { const c = this.m.ctx.cam; return c.play(this.ride.shot(c.shots[name], sec, lead), sec); }

  /** The stops, called out as on every Japanese train. She points at the things themselves: that is all the proof there is. */
  private async trip(): Promise<void> {
    const { m } = this, { ctx, car, night } = m, r = this.ride, by = (u: number): Promise<void> => ctx.until(() => r.u >= u), free = (): boolean => !m.busy && !m.is('stop');
    void this.along('ride', 3.2, 1.7);
    if (!m.is('kawa')) {
      await by(0.10); void ctx.tween(3.0, (k) => night.gap(k)); audio.sfx('whoosh', { gain: 0.35 }); await by(0.15); if (free()) void ctx.cam.play('river', 2.4); await ctx.wait(1.3);
      m.mark('u', 0.2); await m.call([-8, -30, -70], 'カワ…', { quick: true, hold: 1.4 }); m.confirm('カワ', 'ride'); void m.flood(C.sign1, P.sign1, 1, 4); m.mark('kawa'); await ctx.wait(2.4); if (free()) await this.along('ride', 2.6, 1.7);
    }
    if (!m.is('tsuki')) {
      await by(0.40); m.mark('u', 0.42); r.cloud(); audio.sfx('whoosh', { gain: 0.5 }); await by(0.52); void ctx.tween(3, (k) => night.gap(1 - k));
      await m.call(P.moon, 'ツキ…', { quick: true, hold: 1.4 }); m.confirm('ツキ', 'ride'); m.mark('tsuki'); audio.sfx('chime', { gain: 0.4 }); await ctx.wait(1.2);
    }
    if (!m.is('yama')) {
      await by(0.62); m.mark('u', 0.64); if (free()) void ctx.cam.play('yama', 2.6); await ctx.wait(1.6); await m.call([P.mount[0], 14, P.mount[2]], 'ヤマ…', { quick: true, hold: 1.4 }); m.confirm('ヤマ', 'ride'); void m.flood(C.sign2, P.sign2, 1, 4); m.mark('yama'); await ctx.wait(1.8);
    }
    this.board.seenAds(); m.mark('u', Math.max(0.7, r.u)); if (free() && this.lamp) await this.along('cabinGo', 2.6); if (this.lamp) void m.g.tell('fox.light');
  }

  private async halt(): Promise<void> {
    const { m } = this, { ctx, chika: c, car } = m, r = this.ride;
    if (!r.moving) { audio.sfx('whirr', { gain: 0.4 }); void c.play('nod'); return; }
    const end = r.u >= 1; r.stop(); audio.sfx('creak'); audio.loop('cablecar', end ? 0 : 0.12); if (!end) { m.confirm('ストップ'); void m.give('ストップ', car.to3([car.x.stop, 1.5, -1]), { seconds: 1.6, reach: 4 }); void m.her.play('surprise'); void c.play('panic'); return; }
    m.confirm('ストップ'); if (!m.is('stop')) { m.mark('stop'); void m.give('ストップ', car.to3([car.x.stop, 1.5, -1]), { seconds: 1.6, reach: 7 }); } this.floor(); await ctx.wait(0.5); void m.good('ストップ'); await ctx.wait(1.2); void this.wants();
  }
  /** The door at the other end. Cold air, and a very small sound of teeth. */
  private async outside(): Promise<void> {
    const { m } = this, { ctx } = m; if (m.is('out')) return; m.mark('out'); this.ashore(); this.floor(); m.busy = true; audio.loop('cablecar', 0); const f = m.g.fox; f.body.nav = ctx.nav; this.letter.visible = false;
    void m.good('ドア'); await ctx.wait(0.8); m.busy = false; this.arrived();
  }

  private async comeDown(): Promise<void> {
    const { m } = this, { ctx, car, chika } = m, f = m.g.fox; f.body.nav = null; await f.sit([P.sign1[0] + 1.5, 0, P.sign1[2] + 1.3], { speed: 3.2 }); f.body.nav = ctx.nav; await f.sit(car.to3([0.78, FLOORY, 0.36]), { look: chika, speed: 2.6 }); f.look([chika.pos.x, chika.pos.y + 1.0, chika.pos.z]);
  }

  // ───────────────────────────────────────── every frame. (No closures in here: they would make garbage sixty times a second.)

  update(dt: number): void {
    const { m } = this, { car, chika, ctx, night } = m, r = this.ride, out = m.is('out');
    r.update(dt); m.carry(); this.board.update();
    car.to(LAMP, spot); if (spot.distanceToSquared(this.lampWas) > 1e-4) { this.lampWas.copy(spot); this.litCar.move(spot.x, spot.y, spot.z); } spot.copy(chika.pos); spot.y += chika.air + 0.9; spot.z += 0.1; if (spot.distanceToSquared(this.headWas) > 1e-5) { this.headWas.copy(spot); this.litChika.move(spot.x, spot.y, spot.z); } this.litChika.power = (chika.flame > 0.5 ? 1 : 0.3) * (m.lean ? 0.35 : 1);
    if (this.letter.visible) { car.to(SEAT, spot); this.letter.position.set(spot.x, spot.y + 0.01, spot.z); this.letter.rotation.z = car.swing; if (m.travelling && !m.g.fox.body.walking) { const f = m.g.fox.body.pos, a = f.x - spot.x, b = f.z - spot.z; if (a * a + b * b < 0.09) f.y = spot.y + 0.07; } }
    if (m.is('night') && !out && !m.busy) { head.set(chika.pos.x + 0.35, chika.pos.y + 0.86, chika.pos.z); night.shine(head, DIR, this.lamp ? 1 : 0); }
    if (this.dark > 0 && !this.lamp) this.dark += dt;
    if (!m.is('lit') && !m.busy) { this.snore -= dt; if (this.snore < 0) { this.snore = 6.8; audio.sfx('snore', { pitch: 5, gain: this.inside ? 0.30 : 0.13, pan: m.pan(chika.pos.x) }); } if (this.cap.visible) { this.wear(this.cap, chika.top - 0.02 - this.dip, 0); this.cap.rotation.x = chika.base === 'droop' ? 0.42 : 0; } if ((this.wick -= dt) < 0) { this.wick = 0.95; const q = this.cap.position; fx.smoke([q.x + 0.05, q.y + 0.17, q.z + 0.12], { size: 0.4, n: 2, quiet: true, color: '#fbfaf4' }); } } // fast asleep on her feet. A thin thread of smoke: she is a lamp, and she is out
    // the fox looks for her from the sign's roof and is inside before she is
    this.tick = (this.tick + 1) & 7; if (this.waits && !this.tick && !m.is('lit')) { const a = m.her.pos.x - m.g.fox.at.x, b = m.her.pos.z - m.g.fox.at.z, r = this.inside ? 11.1 : 2.1; if (a * a + b * b < r * r) { this.waits = false; void this.comeDown(); } }
    if (out || !m.is('badge') || m.busy) { this.calling = 0; return; }
    const n = this.need; this.calling = n ? this.calling + dt : 0; if (this.calling > CALL && !ctx.app.input.locked && !(this.dark > 0 && this.dark < 15)) { this.calling = 0; void this.wants(n); }
  }
}
const head = new Vector3(), spot = new Vector3(), DIR: V3 = [0.952, 0.306, 0], LAMP: V3 = [1.26, 2.5, 0.1];
