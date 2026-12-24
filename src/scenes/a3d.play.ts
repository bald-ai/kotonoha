/**
 * III-D: the play. A click on a car sends it down its siding; it comes back on the main track and bumps against the end of the train. The same sign on
 * both sides: they hold hands. Not the same: a small scene, and it goes home. docs/EXPANSION.md §4.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import type { Beru } from '../chars/beru';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import type { Stage, Voice } from '../game';
import type { Lamp, LampLetters } from '../game/lamps';
import type { V3 } from '../kit/geo';
import { toRomaji } from '../lang';
import { Car, GOLD, LAMP } from './a3d.car';
import { HUE, type RollId } from './a3d.cars';
import { Engine } from './a3d.engine';
import { AWAY, C, HOME, MAIN, P, PITCH, ROW, SIGNAL, TOP } from './a3d.plan';
import { endOf, first, fits, last, READS, reads, STAGES, wanted, whole, word, type CarId, type Loose } from './a3d.rule';
import type { Yard } from './a3d.yard';

const v = new Vector3(), v2 = new Vector3();
/** Where the train stands: x of its open end, height of the rails, depth. */
interface Track { open: number; y: number; z: number }
const YARD: Track = { open: MAIN.open, y: MAIN.y, z: MAIN.z }, UP: Track = { open: TOP.x - 1.2, y: 0, z: 0 };
const FAR_AT = TOP.x + 6.2;

export class Play {
  readonly cars = {} as Record<RollId, Car>; engine!: Engine; beru!: Beru; yard!: Yard; private voice!: Voice; private loco!: Voice;
  train: CarId[] = ['light']; plug: Loose | '' = ''; hand: Loose | '' = '';
  /** Metres by which the whole train still stands to the right of its place. */ private shift = 0; private was = 0;
  private track: Track = YARD;
  /** Something is rolling or a show is on. */ busy = false; private wish: (() => void) | null = null;
  private loose = {} as Record<Loose, Lamp>; private post: Lamp[] = [];
  /** The engine is part of the train and pushes. */ private pushing = false;
  brushed = 0;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly letters: LampLetters) {}
  is(k: string): boolean { return this.g.is(k); }
  mark(k: string, x: boolean | number | string = true): void { this.g.mark(k, x); }
  get her(): Courier { return this.ctx.player as Courier; }
  pan(x: number): number { return Math.max(-0.8, Math.min(0.8, (x - this.ctx.cam.cam.position.x) / 11)); }
  get low(): boolean { return this.is('low'); }
  get stage(): number { return this.is('alone') ? 3 : this.is('night') ? 2 : 1; }
  swept(id: CarId): boolean { for (let i = 0; i < this.stage; i++) if (STAGES[i].includes(id)) return true; return id === 'light'; }

  // ───────────────────────────────────────────────────────── who is there

  build(): void {
    const { ctx, g, letters } = this;
    this.cars.light = ctx.actor(new Car('light', ctx, letters, READS.light, [0, MAIN.y, MAIN.z])); for (const id of ['toilet', 'record', 'door', 'ice', 'soup', 'pudding', 'start'] as const) this.cars[id] = ctx.actor(new Car(id, ctx, letters, id === 'pudding' ? 'プリンス' : READS[id], HOME[id]));
    this.cars.far = ctx.actor(new Car('far', ctx, letters, 'ンジャメナ', [FAR_AT, 0, 0])); this.engine = ctx.actor(new Engine(ctx, letters, P.engine));
    for (const c of Object.values(this.cars)) c.light = ctx.light([0, -40, 0], { r: 2.0, color: HUE[c.id], word: c.ch }); this.engine.light = ctx.light([0, -40, 0], { r: 1.7, color: '#ffc070', word: C.engine });
    this.cars.pudding.lamps[3].ink = 0; this.cars.pudding.lamps[3].touch();
    // the signal: four lamps on a post, the two upper ones loose
    const [x, y, z] = P.signal; this.post = [...'ストップ'].map((c, i) => letters.add(c, { at: [x, y + SIGNAL.y0 - i * SIGNAL.step, z + SIGNAL.z], size: SIGNAL.size, word: C.signal, color: '#ff7a5a', lit: 0, upright: true, tag: 'signal' })); this.loose = { ス: this.post[0], ト: this.post[1] };
    this.voice = g.speaker({ id: 'beru', name: 'Beru', folk: 'lantern', at: { pos: this.beru.pos, lift: 1.75 }, pitch: -3 }); this.loco = g.speaker({ id: 'loco', name: 'the small engine', folk: 'lantern', at: { pos: this.engine.pos, lift: 2.5 }, pitch: 5 });

    for (const c of Object.values(this.cars)) if (c.id !== 'far') {
      const id = c.id as CarId; ctx.interact({ id: `car:${id}`, at: { pos: c.pos }, lift: 1.0, r: 1.35, remote: true, sign: READS[id], under: true, when: () => c.visible && this.swept(id) && !this.is('top') && !ctx.app.input.locked, use: () => this.click(() => this.use(id)) });
    }
    // the last joint of the train: a click on the golden lamp opens it again
    const joint = new Vector3(); ctx.onUpdate(() => { const t = this.train; if (t.length > 1) this.first(t[t.length - 1], joint); else joint.set(0, -40, 0); });
    ctx.interact({ id: 'joint', at: { pos: joint }, lift: 0, r: 0.42, remote: true, quiet: true, priority: 0.5, when: () => this.train.length > 1 && !this.is('all') && !this.busy, use: () => this.click(() => this.run(() => this.uncouple())) });
    ctx.interact({ id: 'engine', at: { pos: this.engine.pos }, lift: 1.1, r: 1.2, remote: true, sign: READS.engine, under: true, when: () => !this.is('top') && !ctx.app.input.locked, use: () => this.click(() => this.run(() => this.poke())) });
    const [lx, ly, lz] = P.lever; ctx.interact({ id: 'lever', at: [lx, ly + 0.9, lz + 0.4], r: 0.55, remote: true, priority: 0.2, when: () => this.is('alone') && !this.train.includes('engine') && !this.is('all'), use: () => this.click(() => this.run(() => this.turn(!this.low))) });
    ctx.interact({ id: 'list', at: P.list, r: 1.1, remote: true, quiet: true, when: () => this.is('alone') && !this.is('all'), use: () => this.click(() => this.run(() => this.readList())) });
    for (const c of ['ス', 'ト'] as const) ctx.interact({ id: `loose:${c}`, at: { pos: this.loose[c].pos }, lift: 0, r: 0.26, remote: true, priority: 0.4, sign: 'ストップ', when: () => this.is('alone') && !this.is('all') && this.hand !== c && this.plug !== c, use: () => this.click(() => this.run(() => this.unscrew(c))) });
    const sock = new Vector3(); ctx.onUpdate(() => { sock.copy(this.cars.pudding.lamps[3].pos); });
    ctx.interact({ id: 'socket', at: { pos: sock }, lift: 0, r: 0.4, remote: true, priority: 0.45, when: () => this.is('alone') && this.cars.pudding.hood === 0 && !this.is('all') && (this.hand !== '' || this.plug !== '') && (!this.train.includes('pudding') || this.train[this.train.length - 1] === 'pudding'), use: () => this.click(() => this.run(() => (this.hand ? this.screw() : this.pull()))) });
    ctx.interact({ id: 'signal', at: [x, y + SIGNAL.y0 - 0.2, z + SIGNAL.z], r: 0.5, remote: true, priority: 0.3, quiet: true, when: () => this.hand !== '', use: () => this.click(() => this.run(() => this.give())) });
    ctx.interact({ id: 'go', at: { pos: this.cars.start.pos }, lift: 2.4, r: 0.9, remote: true, priority: 0.6, when: () => this.is('all') && !this.is('top'), use: () => this.click(() => this.run(() => this.depart())) });
    ctx.interact({ id: 'heap', at: { pos: this.cars.far.pos }, lift: 0.9, r: 1.5, stand: [FAR_AT - 0.4, 2.3], when: () => this.is('top') && !this.is('far') && !this.busy, use: () => this.run(() => this.brush()) });
    this.hints();
    ctx.app.report('a3d', () => (ctx.gone ? null : { busy: this.busy || this.wish !== null, train: this.train.join(','), plug: this.plug, hand: this.hand, low: this.low, word: word(this.train, this.plug) }));
  }
  /** A click is never lost: what cannot be done now is done next. */
  private click(fn: () => void | Promise<void>): void { if (this.busy) { this.wish = () => { void fn(); }; audio.sfx('tick', { gain: 0.4 }); } else void fn(); }
  private async run(fn: () => Promise<void>): Promise<void> {
    if (this.busy) return; this.busy = true; try { await fn(); } catch (e) { console.error('a3d', e); } finally { this.busy = false; const w = this.wish; this.wish = null; if (w && !this.ctx.gone) w(); }
  }
  private async say(text: string, romaji = toRomaji(text), hold = 0.7): Promise<void> { await this.voice.say({ text, romaji }, { now: true, hold }); }
  private async hum(text: string, romaji: string, hold = 0.6): Promise<void> { await this.loco.say({ text, romaji }, { now: true, hold }); }

  // ───────────────────────────────────────────────────────── places

  private carOf(id: CarId): Car | Engine { return id === 'engine' ? this.engine : this.cars[id]; }
  /** Middle of the n-th car of the train. */
  private at(i: number, n = this.train.length): number { return this.track.open - PITCH / 2 - PITCH * (n - 1 - i) + this.shift; }
  private first(id: CarId, out: Vector3): Vector3 { return this.carOf(id).end(false, out); }
  /** Every frame: the train is where it is. */
  update(): void {
    const t = this.train, d = this.at(0) - this.was; this.was = this.at(0);
    for (let i = 0; i < t.length; i++) { const c = this.carOf(t[i]); c.pos.set(this.at(i), this.track.y, this.track.z); if (Math.abs(d) < 2) c.rolled += d; }
    if (this.hand) { const l = this.loose[this.hand], h = this.her; l.pos.set(h.pos.x + Math.sin(h.yaw) * 0.34, h.pos.y + 0.78, h.pos.z + Math.cos(h.yaw) * 0.34); l.touch(); }
  }
  /** Rolls a car along x and says where it is. */
  private roll(c: Car | Engine, to: number, seconds: number, e = ease.inOut): Promise<void> { const a = c.pos.x, r = c.rolled; return this.ctx.tween(seconds, (k) => { c.pos.x = a + (to - a) * k; c.rolled = r + (to - a) * k; }, e); }

  // ───────────────────────────────────────────────────────── coupling

  private use(id: CarId): Promise<void> | void {
    if (this.train.includes(id)) return this.run(() => this.toy(id)); if (this.is('all')) return; return this.run(() => this.come(id));
  }
  /** Down the siding, out of the picture, and back on the main track. */
  private async come(id: CarId): Promise<void> {
    const { ctx } = this, c = this.cars[id as RollId], fast = this.train.length > 2 ? 0.62 : 1; this.her.lookAt(c); void this.beru.play('wave'); audio.sfx('whistle', { gain: 0.3 }); await ctx.wait(0.25);
    audio.sfx('clank', { gain: 0.5, pan: this.pan(c.pos.x) }); const home = c.home, dist = AWAY.siding - c.pos.x; await this.roll(c, AWAY.siding, Math.max(0.7, (0.55 + dist * 0.10) * fast), ease.in);
    if (this.low) await this.roll(this.engine, AWAY.main + PITCH, 0.7 * fast);
    c.pos.set(AWAY.main, MAIN.y, MAIN.z); const hit = MAIN.open + PITCH / 2; audio.sfx('roll', { gain: 0.5, pan: 0.6 });
    const end = this.roll(c, hit, 1.25 * fast, ease.linear); if (this.low) { this.engine.pos.x = AWAY.main + PITCH; void this.roll(this.engine, hit + PITCH, 1.25 * fast, ease.linear); } await end; await this.bump(c, 5);
    if (fits(this.train, id, this.plug)) await this.join(id); else { await this.wrong(id); await this.goHome(c, home, fast); }
    this.her.lookAt(null);
  }
  private async bump(c: Car | Engine, speed: number): Promise<void> {
    audio.sfx('bump', { pan: this.pan(c.pos.x) }); this.ctx.cam.shake(0.05 * speed, 0.25); if (c instanceof Car) c.bump(-speed); else c.jolt(1); for (let i = this.train.length - 1, k = 0; i >= 0 && k < 5; i--, k++) { const o = this.carOf(this.train[i]); void this.ctx.wait(k * 0.05).then(() => { if (o instanceof Car) o.bump(-speed * 0.6); }); } await this.ctx.wait(0.22);
  }
  private async goHome(c: Car, home: V3, fast = 1): Promise<void> {
    if (this.low) void this.roll(this.engine, AWAY.main + PITCH, 0.95 * fast, ease.in); await this.roll(c, AWAY.main, 0.95 * fast, ease.in); c.pos.set(AWAY.siding, home[1], home[2]); if (this.low) void this.roll(this.engine, this.waiting, 0.9 * fast, ease.out); await this.roll(c, home[0], Math.max(0.7, (0.55 + (AWAY.siding - home[0]) * 0.10) * fast), ease.out); audio.sfx('clank', { gain: 0.4, pan: this.pan(home[0]) });
  }
  /** Where the engine waits when it is at the lower end: near enough to hope. */ private get waiting(): number { return MAIN.open + PITCH / 2 + 3.6; }

  /** The same sign on both sides. */
  private async join(id: CarId): Promise<void> {
    const { ctx, g } = this, c = this.carOf(id), prev = this.carOf(this.train[this.train.length - 1]), sign = first(reads(id, this.plug)), n = this.train.length;
    const seam = new Vector3(MAIN.open, MAIN.y + ROW, MAIN.z + 0.95); if (n < 3) void ctx.cam.play('joint', 0.7);
    audio.beat(sign, 0.9); await ctx.tween(0.32, (k) => { prev.joinR = k; c.joinL = k; prev.touch(); c.touch(); }, ease.in); prev.given = true; prev.touch(); c.gild(1); c.lamps[0].lit = 1.3; c.touch();
    audio.sfx('screw'); audio.sfx('bell', { gain: 0.5, pitch: n }); fx.sparkle([seam.x, seam.y, seam.z + 0.1], { size: 1.1 }); this.train.push(id); this.shift = PITCH; this.was = this.at(0); this.save();
    if (id !== 'engine') { const w = reads(id, this.plug), W = id === 'pudding' ? 'プリンス' : READS[id]; g.saw(w, `car.${id}`); if (id !== 'pudding' || this.plug === 'ス') void ctx.name(W, [seam.x, seam.y, seam.z], { seconds: 1.5, reach: 9 }); else void ctx.reveal.flood(C.pudding, [seam.x, seam.y, seam.z], { seconds: 1.5, reach: 9 }); g.confirm(w, `train.${id}`, { at: [c.pos.x, c.pos.y + 3.0, c.pos.z] }); }
    await this.light(id); if (c instanceof Car) { void ctx.tween(0.6, (k) => { c.wake = k; }); c.jolt(1.2); } audio.cue('word');
    if (n === 1) await this.nightfall();
    await this.pullUp(); if (n < 3) void ctx.cam.play('main', 1.2);
    if (id === 'toilet') { audio.sfx('knock', { pan: this.pan(c.pos.x) }); void g.tell('d3.same'); }
    if (id === 'engine') return; if (id === 'soup' && !this.is('alone')) await this.alone();
    await this.after();
  }
  /** Light runs through the word. */
  private async light(id: CarId): Promise<void> { const l = this.carOf(id).lamps; for (let i = 0; i < l.length; i++) { const x = l[i]; if (!x.ink) continue; x.lit = i ? 1.25 : x.lit; x.touch(); if (i) audio.beat(x.char, 0.8, this.pan(x.pos.x)); await this.ctx.wait(0.12); x.lit = 1; x.touch(); } }
  /** The whole train moves on by one car, so that its open end is where it always is. */
  private async pullUp(): Promise<void> { const a = this.shift; audio.sfx('whirr', { gain: 0.3 }); await this.ctx.tween(1.1, (k) => { this.shift = a * (1 - k); }); this.shift = 0; }
  /** What follows from the sign at the open end. */
  private async after(): Promise<void> { if (this.low && !this.train.includes('engine') && endOf(this.train, this.plug) === 'ト') await this.couple(); }

  /** A click on the golden lamp: they let go. */
  private async uncouple(): Promise<void> {
    const { ctx } = this, id = this.train[this.train.length - 1], c = this.carOf(id), prev = this.carOf(this.train[this.train.length - 2]); if (id === 'light') return; audio.sfx('clank'); audio.sfx('unhang');
    prev.given = false; this.train.pop(); this.shift = -PITCH; this.was = this.at(0); this.save(); void ctx.tween(0.3, (k) => { prev.joinR = 1 - k; c.joinL = 1 - k; prev.touch(); c.touch(); }); c.gild(0);
    const x = c.pos.x; void ctx.tween(1.0, (k) => { this.shift = -PITCH * (1 - k); }).then(() => { this.shift = 0; });
    if (c instanceof Car) { c.pos.x = x; if (this.low) void this.roll(this.engine, AWAY.main + PITCH, 0.8, ease.in); await this.roll(c, AWAY.main, 1.1, ease.in); await this.goHome(c, c.home); } else { await this.roll(c, this.waiting, 0.9); }
    this.shift = 0;
  }
  private async wrong(id: CarId): Promise<void> {
    const { ctx } = this, c = this.cars[id as RollId], end = endOf(this.train, this.plug); audio.sfx('boing', { pan: this.pan(c.pos.x) }); fx.sparkle([MAIN.open, MAIN.y + 0.6, MAIN.z + 0.9], { size: 0.7, n: 6, quiet: true }); c.jolt(1.6);
    const a = c.lamps[0], b = this.carOf(this.train[this.train.length - 1]).lamps, z = b[b.length - 1]; void ctx.tween(0.5, (k) => { a.roll = z.roll = Math.sin(k * 25) * 0.16 * (1 - k); a.touch(); z.touch(); }); void end; await ctx.wait(1.0);
  }
  private async toy(id: CarId): Promise<void> { const c = this.carOf(id); c.jolt(1.4); audio.sfx('tok'); for (const l of c.lamps) { if (l.grow && l.ink) audio.beat(l.char, 0.7, this.pan(l.pos.x)); await this.ctx.wait(0.1); } }

  // ───────────────────────────────────────────────────────── night, and one who is alone

  /** The searchlight cuts the white open, and behind it is the night. */
  private async nightfall(): Promise<void> { const { ctx } = this; this.mark('night'); const l = this.cars.light; void ctx.name('ライト', [l.pos.x, l.pos.y + 1.6, l.pos.z], { seconds: 1.4, reach: 8 }); this.g.confirm('ライト', 'train.light'); l.wake = 1; for (const x of l.lamps) { x.lit = 1; x.touch(); } void ctx.cam.play('main', 1.6); audio.cue('colour'); await ctx.reveal.flood(C.ground, [l.pos.x - 1, l.pos.y + 2, l.pos.z], { seconds: 3.2, reach: 70 }); this.dress(false); await this.sweepAll(); }
  /** How the place looks at this moment of the story. */
  private dress(now: boolean): void { const r = this.ctx.reveal; if (this.is('night')) r.set(C.ground, 1); if (this.is('low')) r.set(C.shed, 1); if (this.plug === 'ス') r.set(C.signal, 1); void now; }
  private async sweepAll(): Promise<void> { for (const id of STAGES[this.stage - 1]) { const c = this.cars[id as RollId]; if (c.hood === 0) continue; audio.sfx('snowfall', { gain: 0.5, pan: this.pan(c.pos.x) }); fx.puff([c.pos.x, c.pos.y + 1, c.pos.z + 1], { size: 1.6, quiet: true }); void c.sweep(); await this.ctx.wait(0.35); } await this.ctx.wait(0.5); }

  /** Everybody thinks that it belongs in front. */
  private async alone(): Promise<void> {
    const { ctx, engine: e, g } = this; await ctx.cutscene(async () => {
      e.mood('proud'); e.look(this.beru.pos); await this.say('ヨシ！', 'yoshi!'); void this.beru.play('salute'); await this.hum('ポーッ！', 'poo!', 0.4); audio.sfx('honk'); await this.roll(e, -20, 2.0, ease.in);
      const head = this.at(0), x = head - PITCH; e.pos.set(x - 16, MAIN.y, MAIN.z); await ctx.cam.play({ ...ctx.cam.shots.head, look: [head - 3.5, 1, 5] }, 2.2); e.face = 2.6; await this.roll(e, x, 2.2, ease.out); await this.bump(e, 3); e.mood('hope'); await this.hum('ンンン？', 'nnn?', 0.6); const a = e.lamps[3], b = this.cars.light.lamps[0]; for (let i = 0; i < 2; i++) { a.lit = b.lit = 1.4; a.touch(); b.touch(); await ctx.wait(0.25); a.lit = 0.2; b.lit = 1; a.touch(); b.touch(); await ctx.wait(0.2); }
      e.face = null; e.look(null); e.mood('proud'); audio.sfx('honk'); void ctx.cam.play({ ...ctx.cam.shots.bridge }, 3.0); await this.roll(e, x - 26, 4.2); e.face = 2.7; e.mood('hope'); await ctx.wait(1.2); e.mood('sad'); await this.say('ゼロ。', 'zero.'); void g.tell('d3.alone'); await this.roll(e, x - 5, 4.5); await ctx.cam.play('main', 2.0); e.face = null; e.pos.set(-20, P.engine[1], P.engine[2]); await this.roll(e, P.engine[0], 2.0, ease.out);
    }, { skip: true }); this.mark('alone'); e.face = null; e.look(null); e.mood('sad'); e.pos.set(...P.engine); ctx.cam.cut('main'); await this.sweepAll();
  }
  private async poke(): Promise<void> {
    const { engine: e } = this; e.jolt(1); if (this.train.includes('engine')) { audio.sfx('honk'); return; } if (!this.is('alone')) { e.look(this.her.pos); await this.hum('ンンン…', 'nnn…'); e.look(null); return; } e.face = 2.7; e.mood('hope'); await this.hum('ンンン？', 'nnn?'); e.mood('sad'); e.face = null; await this.ctx.wait(0.3);
  }
  private async readList(): Promise<void> { const { ctx } = this; await ctx.cam.play('shed', 1.2); this.g.saw('ン', 'list'); void this.g.tell('d3.n'); await ctx.wait(3.2); await ctx.cam.play('main', 1.4); }

  // ───────────────────────────────────────────────────────── the other end

  private setLever(k: number): void { this.yard.lever.rotation.x = -0.62 + 1.24 * k; }
  private async turn(low: boolean): Promise<void> {
    const { ctx, engine: e, g } = this; audio.sfx('lever'); this.mark('low', low); void ctx.tween(0.35, (k) => this.setLever(low ? k : 1 - k), ease.back); g.saw(low ? '下' : '上', 'lever'); e.jolt(1); e.mood('hope');
    if (low) { void ctx.reveal.flood(C.shed, P.lever, { seconds: 2, reach: 14 }); await this.roll(e, -20, 1.8, ease.in); await ctx.wait(0.8); e.pos.set(AWAY.main + 2, MAIN.y, MAIN.z); e.face = 0.4; e.mood('wide'); await this.roll(e, this.waiting, 1.8, ease.out); void g.tell('d3.last'); await ctx.wait(0.6); e.face = null; e.mood('hope'); await this.after(); } else { await this.roll(e, AWAY.main + 3, 1.4, ease.in); await ctx.wait(0.8); e.pos.set(-20, P.engine[1], P.engine[2]); await this.roll(e, P.engine[0], 1.8, ease.out); e.mood('sad'); }
  }
  /** ト and ト: it comes by itself. */
  private async couple(): Promise<void> {
    const { ctx, engine: e } = this, all = whole([...this.train, 'engine']); e.face = 0.0; e.mood('push'); await this.roll(e, MAIN.open + PITCH / 2, all ? 2.2 : 1.0); await this.bump(e, 2); await this.join('engine'); e.mood('glad');
    if (all) { await this.everybody(); return; }
    // somebody is still standing there
    const left = (Object.keys(this.cars) as RollId[]).find((c) => c !== 'far' && !this.train.includes(c as CarId) && this.swept(c as CarId)); if (this.plug === 'ト') { await ctx.tween(1.2, (k) => { this.shift = -1.4 * k; }); audio.sfx('clank'); await ctx.tween(0.8, (k) => { this.shift = -1.4 * (1 - k); }); }
    if (left) { const c = this.cars[left]; await this.beru.walkTo([Math.max(-6, Math.min(12, c.pos.x)), P.beru[2]]); this.beru.lookAt(c); c.jolt(2); audio.sfx('knock', { pan: this.pan(c.pos.x) }); await ctx.wait(0.8); this.beru.lookAt(this.her); void this.g.tell('d3.left'); await ctx.wait(1.4); void this.beru.walkTo([P.beru[0], P.beru[2]]); this.beru.lookAt(null); }
    await this.uncouple(); e.mood('hope'); e.face = null;
  }
  private async everybody(): Promise<void> {
    const { ctx, engine: e, g } = this; this.mark('all'); await ctx.cutscene(async () => {
      void ctx.name('トレイン', [e.pos.x, 1, e.pos.z], { seconds: 2, reach: 8 }); g.confirm('トレイン', 'train.engine'); const lamps = this.string(), l0 = lamps[0].pos.x, l1 = lamps[lamps.length - 1].pos.x; ctx.cam.cut({ ...ctx.cam.shots.word, look: [l0 + 3, 0.6, 5] }); void ctx.cam.play({ ...ctx.cam.shots.word, look: [l1 - 3, 0.6, 5] }, lamps.length * 0.26, ease.linear); for (const x of lamps) { x.lit = 0.2; x.touch(); } for (const x of lamps) { x.lit = 1.4; x.touch(); audio.beat(x.char, 1, 0); await ctx.wait(0.26); x.lit = 1; x.touch(); }
      audio.cue('solved'); void this.beru.play('salute'); await this.say('シュッパツ、シンコウ！', 'shuppatsu, shinkou!', 1.0); await ctx.cam.play('main', 1.8);
    }, { skip: true }); for (const x of this.string()) { x.lit = 1; x.touch(); }
  }
  /** Every lamp of the train, left to right, shared ones once. */
  private string(): Lamp[] { const l: Lamp[] = []; this.train.forEach((id, i) => { const c = this.carOf(id).lamps; c.forEach((x, k) => { if (!(k === c.length - 1 && i < this.train.length - 1) && x.ink) l.push(x); }); }); return l; }

  // ───────────────────────────────────────────────────────── one lamp, two miracles

  private async unscrew(c: Loose): Promise<void> {
    const { ctx, her } = this, l = this.loose[c]; if (this.hand) await this.give(); audio.sfx('screw'); audio.beat(c, 0.8); void her.play('reach'); await l.fly({ at: [her.pos.x, her.pos.y + 0.8, her.pos.z + 0.3], size: 0.42 }, 0.7, 1.2); this.hand = c; this.mark('seen'); her.settle('holdOut'); this.g.saw(c, 'signal'); await this.signal(); await ctx.wait(0.05);
  }
  /** What the post says without it. */
  private async signal(live = true): Promise<void> {
    const gone = this.hand || this.plug, top = gone === 'ス', a = this.yard.arm, from = a.rotation.z, to = top ? Math.PI / 2 : gone === 'ト' ? -0.35 : 0; this.yard.green.visible = top; for (const l of this.post) { l.lit = top ? 1 : l.lit; l.color(top ? '#8fe08a' : '#ff7a5a'); l.touch(); }
    if (!live) { a.rotation.z = to; return; } if (top) { audio.sfx('ding'); void this.ctx.reveal.flood(C.signal, P.signal, { seconds: 1.2, reach: 6 }); this.g.confirm('トップ', 'signal', { at: [P.signal[0], P.signal[1] + 4.2, P.signal[2]] }); void this.g.tell('d3.top'); } else if (gone) { audio.sfx('buzz', { gain: 0.4 }); void this.beru.play('scratch'); } else audio.sfx('clank', { gain: 0.4 });
    await this.ctx.tween(0.5, (k) => { a.rotation.z = from + (to - from) * k; }, ease.back);
  }
  /** Back to the post. */
  private async give(): Promise<void> { const c = this.hand; if (!c) return; const l = this.loose[c], i = c === 'ス' ? 0 : 1, [x, y, z] = P.signal; this.hand = ''; this.her.settle('stand'); audio.sfx('unhang'); l.show(); await l.fly({ at: [x, y + SIGNAL.y0 - i * SIGNAL.step, z + SIGNAL.z], size: SIGNAL.size }, 0.7, 1.0); audio.sfx('screw'); await this.signal(); }
  /** Into the pudding. */
  private async screw(): Promise<void> {
    const { ctx } = this, c = this.hand as Loose, p = this.cars.pudding, s = p.lamps[3], l = this.loose[c]; if (!c) return; if (this.plug) await this.pull(true);
    this.hand = ''; this.her.settle('stand'); void this.her.play('hang'); await l.fly({ at: [s.pos.x, s.pos.y, s.pos.z + 0.04], size: s.size }, 0.7, 1.2); l.hide(); this.letters.setChar(s, c); s.ink = 1; s.lit = p.lamps[0].lit; s.touch(); audio.sfx('screw'); audio.beat(c); this.plug = c; this.save(); this.mark('seen');
    if (c === 'ス') { this.mark('prince'); audio.sfx('pop'); void this.g.tell('d3.prince'); await ctx.tween(0.7, (k) => { p.k.c = k; }, ease.back); p.jolt(1); } else { audio.sfx('pof'); void this.g.tell('d3.print'); await ctx.tween(0.35, (k) => { p.k.e = k; }); }
    if (this.train.includes('pudding')) await this.after();
  }
  /** Out of the pudding again, into her hand. */
  private async pull(back = false): Promise<void> {
    const { ctx } = this, c = this.plug as Loose, p = this.cars.pudding, s = p.lamps[3], l = this.loose[c]; if (!c) return; s.ink = 0; s.touch(); this.plug = ''; this.save(); l.pos.copy(s.pos); l.size = s.size; l.show(); audio.sfx('screw'); void ctx.tween(0.3, (k) => { p.k.c = Math.min(p.k.c, 1 - k); p.k.e = Math.min(p.k.e, 1 - k); });
    if (back) { const i = c === 'ス' ? 0 : 1, [x, y, z] = P.signal; await l.fly({ at: [x, y + SIGNAL.y0 - i * SIGNAL.step, z + SIGNAL.z], size: SIGNAL.size }, 0.6, 1.0); return; } const h = this.her; await l.fly({ at: [h.pos.x, h.pos.y + 0.8, h.pos.z + 0.3], size: 0.42 }, 0.6, 1.0); this.hand = c; h.settle('holdOut'); await this.signal();
  }

  // ───────────────────────────────────────────────────────── and it goes

  private async depart(): Promise<void> {
    const { ctx, engine: e, g } = this; void ctx.tween(0.5, (k) => { this.cars.start.k.a = k; }); audio.sfx('lever'); await ctx.cutscene(async () => {
      e.mood('push'); e.effort = 1; audio.sfx('honk'); void ctx.cam.play('bridge', 5); await ctx.tween(9, (k) => { this.shift = -44 * k * k; }); void g.tell('d3.view'); g.keep('train', 'pic.d3train'); await ctx.wait(1); void g.tell('d3.late');
    }, { skip: true }); this.arrive(true);
  }
  /** The top. */
  private arrive(live: boolean): void {
    const { ctx } = this; this.mark('top'); this.shift = 0; this.track = UP; this.was = this.at(0); this.update(); ctx.cam.floorY = 0; const e = this.engine; e.effort = 0; e.mood('hope'); e.face = 2.7; this.her.settle('stand'); if (live) { this.her.place([TOP.x + 1.0, 0, 3.0], 1); this.g.fox.show([TOP.x + 1.8, 0, 3.4]); this.g.fox.follow(); } this.beru.place([TOP.x - 3.4, 0, 2.6], 0.6); ctx.cam.cut('top');
  }
  /** Three strokes with the mitten, from the wrong end. */
  private async brush(): Promise<void> {
    const { ctx, g } = this, f = this.cars.far; void this.her.play('reach');
    if (this.brushed < 3) { this.brushed++; this.mark('brushed', this.brushed); audio.sfx('sweep'); fx.puff([f.pos.x + 1.2 - this.brushed * 0.7, 0.9, 1.1], { size: 1.3 }); await ctx.wait(0.5); this.heap(); if (this.brushed === 3) { audio.beat('ン'); g.saw('ンジャメナ', 'far'); this.engine.mood('wide'); this.engine.look(f.lamps[0].pos); } return; }
    // she leans on it, and it rolls
    const e = this.engine; this.her.settle('stand'); await ctx.cutscene(async () => { void ctx.cam.play('end', 1.6); void this.her.play('reach'); await this.roll(f, UP.open + PITCH / 2, 2.0, ease.in); await this.bump(f, 2); const s = f.lamps[0]; await ctx.tween(0.4, (k) => { e.joinR = k; f.joinL = k; e.touch(); f.touch(); }); e.given = true; e.touch(); f.gild(1); audio.sfx('bell'); audio.beat('ン'); fx.sparkle([s.pos.x, s.pos.y, s.pos.z + 0.1], { size: 1.2 }); void ctx.name('ンジャメナ', [s.pos.x, s.pos.y, s.pos.z], { seconds: 2.2, reach: 8 }); g.confirm('ンジャメナ', 'far', { at: [f.pos.x, 3, 0] }); for (const x of f.lamps) { x.lit = 1; x.touch(); audio.beat(x.char, 0.8); await ctx.wait(0.16); } f.wake = 1; e.face = 1.4; e.mood('glad'); await ctx.wait(1.2); await g.tell('d3.far'); }, { skip: true });
    this.mark('far'); this.restoreFar(); void ctx.cam.play('top', 2.0);
  }
  /** How much of the yellow car can be seen. */
  private heap(): void { const f = this.cars.far, n = this.brushed; f.hood = n >= 3 ? 0 : 1; f.lamps.forEach((l, i) => { l.ink = i >= f.lamps.length - 1 - n * 1.5 || n >= 3 ? 1 : 0; }); f.touch(); }
  private restoreFar(): void { const f = this.cars.far, e = this.engine; f.hood = 0; f.pos.x = UP.open + PITCH / 2; f.joinL = 1; e.joinR = 1; e.given = true; f.gild(1); f.wake = 1; for (const l of f.lamps) { l.lit = 1; l.ink = 1; } f.touch(); e.touch(); e.face = 1.4; e.mood('glad'); this.ctx.reveal.set(C.far, 1); }

  // ───────────────────────────────────────────────────────── saving

  private save(): void { this.mark('train', this.train.join(',')); this.mark('plug', this.plug); }
  /** Everything as it was. */
  restore(get: (k: string) => unknown): void {
    const { ctx, engine: e } = this, saved = String(get('train') || 'light').split(',') as CarId[], plug = String(get('plug') || '') as Loose | ''; this.plug = plug; const p = this.cars.pudding;
    if (plug) { this.loose[plug].hide(); this.letters.setChar(p.lamps[3], plug); p.lamps[3].ink = 1; if (plug === 'ス') p.k.c = 1; else p.k.e = 1; }
    this.train = ['light']; for (const id of saved.slice(1)) { const c = this.carOf(id), prev = this.carOf(this.train[this.train.length - 1]); this.train.push(id); prev.joinR = 1; prev.given = true; c.joinL = 1; c.gild(1); for (const l of c.lamps) l.lit = 1; if (c instanceof Car) c.wake = 1; ctx.reveal.set(c.ch, 1); prev.touch(); c.touch(); }
    for (const c of Object.values(this.cars)) if (c.id !== 'far' && this.swept(c.id as CarId)) c.hood = 0; if (this.is('night')) { this.cars.light.wake = 1; for (const l of this.cars.light.lamps) l.lit = 1; ctx.reveal.set(C.light, 1); } for (const c of Object.values(this.cars)) c.touch();
    this.dress(true); this.setLever(this.low ? 1 : 0); void this.signal(false); e.mood(this.is('alone') ? 'sad' : 'proud'); if (this.low && !this.train.includes('engine')) { e.pos.set(this.waiting, MAIN.y, MAIN.z); e.mood('hope'); } if (this.train.includes('engine')) e.mood('glad'); this.was = this.at(0); this.update();
    this.brushed = this.g.num('brushed'); this.heap(); if (this.is('top')) { this.arrive(false); if (this.is('far')) this.restoreFar(); }
  }
  /** After a reload in the middle of something: go on where it stopped. */
  async resume(): Promise<void> { if (this.train.at(-1) === 'soup' && !this.is('alone')) await this.run(() => this.alone()); else if (whole(this.train) && !this.is('all')) await this.run(() => this.everybody()); else if (this.low && !this.is('all') && !this.is('top')) await this.run(() => this.after()); }

  // ───────────────────────────────────────────────────────── the fox

  /** What would help now: the next step to the one train that takes everybody. */
  private step(): (() => Promise<void>) | null {
    const t = this.train, w = wanted(t); if (this.is('all')) return () => this.depart();
    if (this.is('alone') && !this.low) return () => this.turn(true);
    for (let i = 0; i < t.length; i++) if (wanted(t.slice(0, i + 1)) === null) break; else if (i + 1 < t.length && wanted(t.slice(0, i + 1)) !== t[i + 1]) return () => this.uncouple();
    if (w === 'pudding' || (w === 'start' && this.plug !== 'ス')) { if (this.plug === 'ス') return () => this.come('pudding'); if (this.hand === 'ス') return () => this.screw(); return () => this.unscrew('ス'); }
    if (w === 'engine') return () => this.couple(); return w ? () => this.come(w) : null;
  }
  private hints(): void {
    const { g } = this, show = async (): Promise<void> => { const s = this.step(); if (s) await this.run(s); }, end = { pos: v }, free = (): boolean => !this.is('top');
    const open = (): V3 => { const c = this.carOf(this.train[this.train.length - 1]); c.end(true, v2); return [v2.x, v2.y, v2.z]; }; void end;
    const next = (): V3 => { const w = wanted(this.train), c = w && w !== 'light' ? this.carOf(w) : this.cars.toilet; c.end(false, v2); return [v2.x, v2.y, v2.z]; };
    g.hint({ id: 'first', about: { verb: 'send a car', needs: 'ト from ライト; the first sign of each car', kanji: '', funny: 'a door that opens on the wrong house' }, open: () => !this.is('night'), look: () => ({ at: open(), thing: 'last lamp of the first car' }), think: () => ({ a: open(), aName: 'last lamp', b: next(), bName: 'first lamp of the hut' }), show });
    g.hint({ id: 'middle', about: { verb: 'send a car', needs: 'the end of each word', kanji: '', funny: 'a wave of soup that freezes' }, open: () => this.is('night') && !this.is('alone'), look: () => ({ at: open(), thing: 'open end of the train' }), think: () => ({ a: open(), aName: 'last lamp of the train', b: next(), bName: 'lamp that looks just like it' }), show });
    g.hint({ id: 'lever', about: { verb: 'pull a lever', needs: '上 and 下 from the river', kanji: '上 and 下 on the lever', funny: 'an engine that looks behind itself' }, open: () => this.is('alone') && !this.low, look: () => ({ at: [P.lever[0], P.lever[1] + 1, P.lever[2]], thing: 'stone with a lever in it' }), think: () => ({ a: { pos: this.engine.pos, lift: 1 }, aName: 'small engine', b: [P.lever[0], P.lever[1] + 1, P.lever[2]], bName: 'stone with a lever' }), sign: () => '下', show });
    g.hint({ id: 'plug', about: { verb: 'take a lamp out of a word', needs: 'プリン + ス, ストップ - ス', kanji: '', funny: 'a picture of a pudding' }, open: () => this.low && this.plug !== 'ス', look: () => ({ at: { pos: this.cars.pudding.lamps[3].pos }, thing: 'empty lamp behind the pudding' }), think: () => ({ a: { pos: this.cars.pudding.lamps[3].pos }, aName: 'empty lamp', b: { pos: this.loose['ス'].pos }, bName: 'loose lamps on the post' }), show });
    g.hint({ id: 'start', about: { verb: 'send a car', needs: 'both ends of スタート', kanji: '', funny: '' }, open: () => this.low && this.plug === 'ス' && !this.is('all'), look: () => ({ at: open(), thing: 'open end of the train' }), think: () => ({ a: open(), aName: 'last lamp of the train', b: next(), bName: 'lamp that looks just like it' }), show });
    g.hint({ id: 'go', about: { verb: 'start', needs: 'スタート', kanji: '', funny: '' }, open: () => this.is('all') && free(), look: () => ({ at: { pos: this.cars.start.pos, lift: 2.4 }, thing: 'green lever' }), show });
    g.hint({ id: 'far', about: { verb: 'brush and push', needs: 'ン at the end of the engine', kanji: '', funny: 'a family that has never seen snow' }, open: () => this.is('top') && !this.is('far'), look: () => ({ at: { pos: this.cars.far.pos, lift: 1 }, thing: 'heap of snow on the side track' }), show: () => this.run(() => this.brush()) });
    g.hint({ id: 'out', open: () => this.is('far'), look: () => ({ at: [TOP.x + 9.5, 0.6, 3], thing: 'white path' }), show: () => { void this.her.walkTo([TOP.x + 10.5, 3]); } });
  }
}
void GOLD; void LAMP; void last; void AWAY;
