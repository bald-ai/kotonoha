/**
 * III-D: the play. A click on a car sends it down its siding; it comes back on the main track and bumps against the end of the train. The same sign on
 * both sides: the two lamps become one, and only then light and colour run through the car. Not the same: a small scene (a3d.wrong.ts), and it goes
 * home. The engine watches from its house, tries the front, then the back. docs/EXPANSION.md §4; the way up is a3d.ride.ts.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import type { Beru } from '../chars/beru';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game, type Stage, type Voice } from '../game';
import type { Lamp, LampLetters, Lights } from '../game/lamps';
import type { V3 } from '../kit/geo';
import { toRomaji } from '../lang';
import { Car } from './a3d.car';
import { HUE, type RollId } from './a3d.cars';
import { Engine } from './a3d.engine';
import { AWAY, C, FRONT, HOME, MAIN, P, PITCH, ROW, SIGNAL, TOP } from './a3d.plan';
import type { Ride } from './a3d.ride';
import { endOf, first, fits, READS, reads, STAGES, wanted, whole, word, type CarId, type Loose } from './a3d.rule';
import type { Sky } from './a3d.sky';
import type { Shower, Steam } from './a3d.steam';
import type { Wire } from './a3d.wire';
import { Ring } from './a3d.ring';
import { Toy } from './a3d.toy';
import { Wrong } from './a3d.wrong';
import { G, type Yard } from './a3d.yard';

const v = new Vector3(), v2 = new Vector3();
/** Where the train stands: x of its open end, height of the rails, depth. */
export interface Track { open: number; y: number; z: number }
export const YARD: Track = { open: MAIN.open, y: MAIN.y, z: MAIN.z }, UP: Track = { open: TOP.x - 1.2, y: 0, z: 0 };
export const FAR_AT = TOP.x + 6.2;
const ROLLS = ['toilet', 'record', 'door', 'ice', 'soup', 'pudding', 'start'] as const;

/** The air of the white yard: mist lies behind the cars on the siding, so that they stand clear of the hills. The searchlight cuts it open, and then the air is that of the night (NIGHT in a3d.ts). */
const MIST = { paper: '#d5dde8', fogNear: 3, fogFar: 40, mist: 1, mistTop: 2.6 } as const, CLEAR = { paper: '#fbf7ed', fogNear: 8, fogFar: 110, mist: 0.8, mistTop: 2.0 } as const;

export class Play {
  readonly cars = {} as Record<RollId, Car>; engine!: Engine; beru!: Beru; yard!: Yard; sky!: Sky; L!: Lights; wire!: Wire; steam!: Steam; shower!: Shower; ride!: Ride; ring!: Ring; private wrongs!: Wrong; /** Only for somebody who comes back. */ private words: Toy | null = null; private voice!: Voice; private loco!: Voice; private inside!: Voice; private readonly spoke = new Vector3();
  train: CarId[] = ['light']; plug: Loose | '' = ''; hand: Loose | '' = '';
  /** Metres by which the whole train stands to the right of its place. */ shift = 0; private was = 0;
  track: Track = YARD;
  /** She is at the top. */ up = false; /** She has been to the end: the yard is a toy. */ toyed = false;
  /** Something is rolling or a show is on. */ busy = false; private wish: (() => void) | null = null;
  private loose = {} as Record<Loose, Lamp>; private post: Lamp[] = [];
  /** The car she points at, and the beat in which its first lamp and the open end swell together. */ private point: CarId | null = null; private beat = 0;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly letters: LampLetters) {}
  is(k: string): boolean { return this.g.is(k); }
  mark(k: string, x: boolean | number | string = true): void { this.g.mark(k, x); }
  get her(): Courier { return this.ctx.player as Courier; }
  pan(x: number): number { return Math.max(-0.8, Math.min(0.8, (x - this.ctx.cam.cam.position.x) / 11)); }
  get low(): boolean { return this.is('low'); }
  /** Everybody is coupled and she has only to start it. */ get ready(): boolean { return this.is('all') && !this.toyed; }
  get stage(): number { return this.is('alone') ? 3 : this.is('night') ? 2 : 1; }
  swept(id: CarId): boolean { for (let i = 0; i < this.stage; i++) if (STAGES[i].includes(id)) return true; return id === 'light'; }

  // ───────────────────────────────────────────────────────── who is there

  async build(again: boolean): Promise<void> {
    const { ctx, g, letters } = this, me = this;
    this.cars.light = ctx.actor(new Car('light', ctx, letters, READS.light, [0, MAIN.y, MAIN.z])); this.cars.light.hood = 0; await ctx.breathe(); for (const id of ROLLS) { this.cars[id] = ctx.actor(new Car(id, ctx, letters, id === 'pudding' ? 'プリンス' : READS[id], HOME[id])); await ctx.breathe(); }
    this.cars.far = ctx.actor(new Car('far', ctx, letters, 'ンジャメナ', [FAR_AT, 0, 0])); await ctx.breathe(); this.engine = ctx.actor(new Engine(ctx, letters, P.engine)); await ctx.breathe();
    for (const c of Object.values(this.cars)) c.light = ctx.light([0, -40, 0], { r: 1.9, color: HUE[c.id], word: c.ch }); this.engine.light = ctx.light([0, -40, 0], { r: 1.6, color: '#ffc070', word: C.engine });
    this.cars.pudding.lamps[3].ink = 0; this.cars.pudding.lamps[3].touch();
    // the signal: four lamps on a post, the two upper ones loose
    const [x, y, z] = P.signal; this.post = [...'ストップ'].map((c, i) => letters.add(c, { at: [x, y + SIGNAL.y0 - i * SIGNAL.step, z + SIGNAL.z], size: SIGNAL.size, word: C.signal, color: '#ff7a5a', lit: 0, upright: true, tag: 'signal' })); this.loose = { ス: this.post[0], ト: this.post[1] };
    this.voice = g.speaker({ id: 'beru', name: 'Beru', folk: 'lantern', at: { pos: this.beru.pos, lift: 1.75 }, pitch: -3 }); this.loco = g.speaker({ id: 'loco', name: 'the small engine', folk: 'lantern', at: { pos: this.engine.pos, lift: 2.5 }, pitch: 5 }); this.inside = g.speaker({ id: 'inside', name: 'somebody in there', folk: 'lantern', at: { pos: this.spoke, lift: 0 }, pitch: 2 });
    this.wrongs = new Wrong(ctx, letters, (c, text, romaji) => { this.spoke.set(c.pos.x, c.pos.y + c.top + 0.2, c.pos.z + 0.4); return this.inside.say({ text, romaji }, { now: true, hold: 0.5 }); }, (q) => this.pan(q));

    if (again) this.words = new Toy(this); ctx.interact({ id: 'beru', at: { pos: this.beru.pos }, lift: 0.9, r: 0.6, remote: true, priority: 0.5, when: () => this.words !== null && this.toyed && !this.up && !this.words.on, use: () => this.click(() => this.run(() => this.ask())) });
    for (const id of ['light', ...ROLLS] as const) { const c = this.cars[id]; ctx.interact({ id: `car:${id}`, at: { pos: c.pos }, lift: 1.0, r: 1.35, remote: true, get sign() { return reads(id, me.plug); }, under: true, when: () => c.visible && this.swept(id) && (!this.up || this.is('far')) && !ctx.app.input.locked, use: () => (this.ride.on ? void this.use(id) : this.click(() => this.use(id))) }); }
    // the last joint of the train: a click on the golden lamp opens it again
    const joint = new Vector3(); ctx.onUpdate(() => { const t = this.train; if (t.length > 1 && !this.up) this.first(t[t.length - 1], joint); else joint.set(0, -40, 0); });
    ctx.interact({ id: 'joint', at: { pos: joint }, lift: 0, r: 0.42, remote: true, quiet: true, priority: 0.5, when: () => this.train.length > 1 && !this.ready && !this.up, use: () => this.click(() => this.run(() => this.uncouple())) });
    ctx.interact({ id: 'engine', at: { pos: this.engine.pos }, lift: 1.1, r: 1.2, remote: true, sign: READS.engine, under: true, when: () => !ctx.app.input.locked && !this.ride.on, use: () => this.click(() => this.run(() => this.poke())) });
    // its first lamp sits as loosely as the ones on the post
    ctx.interact({ id: 'own', at: { pos: this.engine.lamps[0]!.pos }, lift: 0, r: 0.3, remote: true, quiet: true, priority: 0.45, sign: READS.engine, under: true, when: () => this.is('alone') && !this.up && !this.train.includes('engine') && !this.ready && this.hand === '' && !this.engine.out, use: () => this.click(() => this.run(() => this.rain())) });
    const [lx, ly, lz] = P.lever; ctx.interact({ id: 'lever', at: [lx, ly + 0.75, lz + 0.3], r: 0.72, remote: true, priority: 0.2, sign: '上下', when: () => this.is('alone') && (this.toyed || !this.train.includes('engine')) && !this.up, use: () => this.click(() => this.run(() => (this.train.includes('engine') ? this.rattle() : this.turn(!this.low)))) });
    ctx.interact({ id: 'list', at: P.list, r: 1.1, remote: true, quiet: true, sign: 'ン', when: () => this.is('alone') && !this.ready && !this.up, use: () => this.click(() => this.run(() => this.readList())) });
    ctx.interact({ id: 'cart', at: [P.cart[0], P.cart[1] + 1.0, P.cart[2] + 0.2], r: 0.75, remote: true, quiet: true, sign: '車', when: () => this.is('night') && !this.ready && !this.up, use: () => this.click(() => this.run(() => this.cart())) });
    for (const c of ['ス', 'ト'] as const) ctx.interact({ id: `loose:${c}`, at: { pos: this.loose[c].pos }, lift: 0, r: 0.27, remote: true, priority: 0.4, sign: 'ストップ', when: () => this.is('alone') && !this.ready && !this.up && this.hand !== c && this.plug !== c, use: () => this.click(() => this.run(() => this.unscrew(c))) });
    // afterwards the post waves, and the word on the wire can be played like a string of bells
    ctx.interact({ id: 'post', at: [x, y + SIGNAL.arm, z + SIGNAL.z], r: 0.45, remote: true, quiet: true, when: () => this.is('alone') && !this.up && !this.ready && this.hand === '', use: () => this.click(() => this.run(() => this.waves())) });
    const mid = new Vector3(); ctx.onUpdate(() => { const n = this.wire.length; mid.set(P.wire.x0 + ((n - 1) / 2) * P.wire.step, n && !this.up ? P.wire.y - 0.1 : -40, P.wire.z + 0.2); }); ctx.interact({ id: 'wire', at: { pos: mid }, lift: 0, r: 1.5, remote: true, quiet: true, priority: -0.2, when: () => this.is('night') && !this.up && !this.ride.on && this.wire.length > 0, use: () => this.click(() => this.run(() => this.sing())) });
    // at the top: the family, and three who have been waiting for the sun
    ctx.interact({ id: 'far', at: { pos: this.cars.far.pos }, lift: 1.1, r: 1.2, remote: true, sign: 'ンジャメナ', under: true, when: () => this.up && this.is('far') && !this.leaving, use: () => this.click(() => this.run(() => this.snow())) });
    ctx.interact({ id: 'waiters', at: { position: this.waits }, r: 0.8, remote: true, quiet: true, when: () => this.up && !this.leaving, use: () => this.click(() => this.run(() => this.voiceAt([this.waits.x, 1.9, -1.7], 'オハヨウ！', 'ohayou!', 0.7))) });
    const sock = new Vector3(); ctx.onUpdate(() => { sock.copy(this.cars.pudding.lamps[3].pos); });
    ctx.interact({ id: 'socket', at: { pos: sock }, lift: 0, r: 0.4, remote: true, priority: 0.45, when: () => this.is('alone') && !this.up && this.cars.pudding.hood === 0 && !this.ready && (this.hand !== '' || this.plug !== '') && (!this.train.includes('pudding') || this.train[this.train.length - 1] === 'pudding'), not: () => { if (!this.is('alone') || this.up || this.ready || this.cars.pudding.hood !== 0) return false; this.flick = 2.1; audio.sfx('tok', { gain: 0.4, pitch: 4 }); return true; } /* (empty hands: the two that sit loosely in the signal flicker, one after the other) */, use: () => this.click(() => this.run(() => (this.hand ? this.screw() : this.pull()))) });
    // with a lamp in her hand the whole lower half of that car is the socket: on a small screen a lamp is no larger than a grain of rice
    ctx.interact({ id: 'socket:wide', at: { pos: this.cars.pudding.pos }, lift: 0.7, r: 1.05, remote: true, quiet: true, priority: 0.35, when: () => this.hand !== '' && this.is('alone') && !this.up && this.cars.pudding.hood === 0 && !this.ready && (!this.train.includes('pudding') || this.train[this.train.length - 1] === 'pudding'), use: () => this.click(() => this.run(() => this.screw())) });
    ctx.interact({ id: 'signal', at: [x, y + SIGNAL.y0 - 1.2, z + SIGNAL.z], r: 0.75, remote: true, priority: 0.3, quiet: true, when: () => this.hand !== '' && !this.up, use: () => this.click(() => this.run(() => this.give())) });
    // the lever, and the yellow knob at its end: that is where a hand goes first
    for (const [id, at, lift, r] of [['go', this.cars.start.pos, 2.4, 0.9], ['go:knob', this.knob, 0, 0.62]] as const) ctx.interact({ id, at: { pos: at }, lift, r, remote: true, quiet: id !== 'go', priority: 0.6, when: () => whole(this.train) && this.is('all') && !this.up, use: () => this.click(() => this.run(() => this.depart())) });
    ctx.on('hover', (e) => this.pointed(e.id)); this.hints();
    void ctx.opened.then(async () => { if (this.is('night') || this.up) return; await ctx.wait(1.6); if (!this.is('night')) g.show('chain', { how: 'press', to: [{ pos: this.tail.pos }, { pos: this.cars.toilet.lamps[0].pos }], until: () => this.is('night') || this.train.length > 1, after: 1 }); });
    ctx.app.report('a3d', () => (ctx.gone ? null : { busy: (this.busy && !this.words?.waiting) || this.wish !== null, train: this.train.join(','), plug: this.plug, hand: this.hand, low: this.low, up: this.up, word: word(this.train, this.plug) }));
  }
  /** What the fox has said goes away as soon as she does something. Once for every hint, so that the narrator is not cut short. */
  tidy(film = false): void { const h = this.g.helpNow; if (film || (h && h !== this.heard)) game.ui.hush(); if (film) game.ui.nudge(null); this.heard = h; } private heard: unknown = null;
  /** A click is never lost: what cannot be done now is done next. */
  private click(fn: () => void | Promise<void>): void { if (this.words?.on) return; this.tidy(); if (this.busy) { this.wish = () => { void fn(); }; audio.sfx('tick', { gain: 0.4 }); } else void fn(); }
  async run(fn: () => Promise<void>): Promise<void> {
    if (this.busy) return; this.busy = true; this.compare(null); try { await fn(); } catch (e) { console.error('a3d', e); } finally { this.busy = false; const w = this.wish; this.wish = null; if (w && !this.ctx.gone) w(); }
  }
  async say(text: string, romaji = toRomaji(text), hold = 0.7): Promise<void> { await this.voice.say({ text, romaji }, { now: true, hold }); }
  /** The lamps on the post stay behind when the whole string rides on one matrix. */
  postLamps(on: boolean): void { for (const l of this.post) { l.grow = on && this.plug !== l.char ? 1 : 0; l.touch(); } }
  /** Somebody speaks who sits where one can't see him. */
  voiceAt(at: V3, text: string, romaji: string, hold = 0.5): Promise<void> { this.spoke.set(...at); return this.inside.say({ text, romaji }, { now: true, hold }); }
  /** Beru has time until the train goes, and the passengers have taught him a game. */
  private async ask(): Promise<void> { this.beru.lookAt(this.her); void this.beru.play('wave'); await this.say('シリトリ？', 'shiritori?', 0.4); this.beru.lookAt(null); await this.words?.play(); }
  /** The end of the green lever. */ private readonly knob = new Vector3(0, -40, 0);
  /** Where the three stand who wait for the sun. */ readonly waits = new Vector3(TOP.x + 3.4, 0.9, -1.95);
  /** The family from far away has woken up and looks out. */
  async snow(): Promise<void> { const c = this.cars.far; this.spoke.set(c.pos.x + 0.4, c.pos.y + 2.5, c.pos.z + 0.5); c.jolt(1.2); await this.inside.say({ text: 'ユキ！ ユキ！', romaji: 'yuki! yuki!' }, { now: true, hold: 0.8 }); }
  async hum(text: string, romaji: string, hold = 0.6): Promise<void> { await this.loco.say({ text, romaji }, { now: true, hold }); }

  // ───────────────────────────────────────────────────────── comparing: the whole game is in here

  private pointed(id: string | null): void { const c = id?.startsWith('car:') ? (id.slice(4) as CarId) : null; this.compare(c && !this.busy && !this.up && !this.train.includes(c) && !this.ready ? c : null); }
  /** Its first lamp and the lamp at the open end swell in the same beat, and its word hangs behind the end of the string. */
  private compare(id: CarId | null): void {
    if (id === this.point) return; const old = this.point; this.point = id; this.beat = 0; if (old) { this.size(this.carOf(old).lamps[0], 1, 0); this.size(this.tail, 1, this.train.length ? 1 : 0); }
    this.wire.ghost(id ? reads(id, this.plug) : null);
  }
  private get tail(): Lamp { const l = this.carOf(this.train[this.train.length - 1]).lamps; for (let i = l.length - 1; i >= 0; i--) if (l[i].ink > 0) return l[i]; return l[0]; }
  private size(l: Lamp, k: number, _lit: number): void { l.size = 0.56 * k; l.touch(); }
  /** The rule of the place at the first look: the last lamp of the train and the only one that looks just like it breathe in one beat, warm in all the white. */
  private sameT = 0; private idle = 0;
  private same(dt: number): void { this.sameT += dt; const u = (this.sameT * 0.62) % 1, k = u < 0.5 ? Math.sin(u * 2 * Math.PI) : 0; for (const l of [this.tail, this.cars.toilet.lamps[0]]) { l.size = 0.56 * (1 + 0.26 * k); l.lit = 0.25 + 0.75 * k; l.touch(); } }
  private swell(k: number): void { const p = this.point; if (!p) return; const a = this.carOf(p).lamps[0], b = this.tail; a.size = b.size = 0.56 * (1 + 0.24 * k); if (a.lit < 0.9) a.lit = 0.55 * k; a.touch(); b.touch(); this.wire.pulse(k); }

  // ───────────────────────────────────────────────────────── places

  carOf(id: CarId): Car | Engine { return id === 'engine' ? this.engine : this.cars[id]; }
  /** Middle of the n-th car of the train. */
  at(i: number, n = this.train.length): number { return this.track.open - PITCH / 2 - PITCH * (n - 1 - i) + this.shift; }
  first(id: CarId, out: Vector3): Vector3 { return this.carOf(id).end(false, out); }
  /** Every car where it belongs, at once, and nothing has rolled. */
  settle(): void { this.was = this.at(0); this.place(0); }
  private place(d: number): void { const t = this.train; for (let i = 0; i < t.length; i++) { const c = this.carOf(t[i]); c.pos.set(this.at(i), this.track.y, this.track.z); c.rolled += d; } }
  /** Every frame: the train is where it is. */
  update(dt: number): void {
    const x = this.at(0), d = x - this.was; this.was = x; if (!this.ring.on) this.place(Math.abs(d) < 2 ? d : 0); this.ring.update(dt);
    if (this.hand) { const l = this.loose[this.hand], h = this.her; const q = 0.5 - 0.5 * Math.cos((this.beat += dt) * 4.2), s = this.cars.pudding.lamps[3]; l.pos.set(h.pos.x + Math.sin(h.yaw) * 0.36, h.pos.y + 0.98, h.pos.z + Math.cos(h.yaw) * 0.36); l.size = SIGNAL.size * (1.15 + 0.2 * q); l.touch(); if (this.cars.pudding.hood === 0) { s.size = 0.56 * (1 + 0.22 * q); s.lit = 0.5 * q; s.touch(); this.breathes = true; } } else if (this.breathes) { this.breathes = false; const s = this.cars.pudding.lamps[3]; s.size = 0.56; if (!s.ink) s.lit = 0; s.touch(); }
    // only its last lamp counts: whenever nothing else goes on, that one breathes
    if (!this.point && !this.busy && !this.up && !this.toyed && !this.ready && this.is('night') && !this.ride.on) { const l = this.tail; l.size = 0.56 * (1 + 0.13 * (0.5 - 0.5 * Math.cos((this.idle += dt) * 3.1))); l.touch(); } else if (this.idle) { this.idle = 0; const l = this.tail; l.size = 0.56; l.touch(); }
    if (!this.point && !this.busy && !this.up && !this.hand && this.train.length === 1 && !this.is('night')) this.same(dt); else if (this.sameT) { this.sameT = 0; const b = this.cars.toilet.lamps[0]; b.size = 0.56; if (this.train.length === 1) b.lit = 0; b.touch(); if (this.train.length === 1) { const a = this.tail; a.size = 0.56; a.lit = 0; a.touch(); } }
    if (this.point) { this.beat += dt; const u = (this.beat * 1.55) % 1; this.swell(u < 0.16 ? u / 0.16 : u < 0.30 ? 1 - (u - 0.16) / 0.14 * 0.7 : u < 0.42 ? 0.3 + ((u - 0.30) / 0.12) * 0.55 : Math.max(0, 0.85 * (1 - (u - 0.42) / 0.36))); }
    { const s = this.cars.start.pos; this.knob.set(s.x - 1.3, s.y + 2.8, s.z + 0.2); }
    if (this.busy && !this.ride.on && !this.up && (this.calm += dt) > 4) { this.calm = 0; this.g.progress(); }
    this.flicker(dt); this.smoke(dt); this.steam.update(dt); this.shower.update(dt); this.ride.update(dt); this.words?.update(dt);
  }
  /** The empty socket breathes with the lamp in her hand. */ private breathes = false;
  /** While something is going on the fox keeps its mouth shut. */ private calm = 0;
  /** ス sits badly in its socket, and later ト, too. */ private flick = 0;
  private flicker(dt: number): void {
    if (!this.is('alone') || this.ready || this.up) return; this.flick += dt; const u = this.flick % 3.1; for (const c of ['ス', 'ト'] as const) { if (this.hand === c || this.plug === c || (c === 'ト' && !this.is('seen'))) continue; const l = this.loose[c], q = c === 'ス' ? u : (u + 1.4) % 3.1, on = q < 2.2 ? 1 : q < 2.3 ? 0.2 : q < 2.45 ? 0.9 : q < 2.8 ? 0.1 : 0.8, r = q > 2.1 ? Math.sin(q * 38) * 0.12 : 0.10; if (Math.abs(l.lit - on) > 0.01 || l.roll !== r) { l.lit = on; l.roll = r; l.touch(); } }
  }
  /** A little steam from the stack: a breath when it stands, one puff for every turn of the wheel when it works. */ private breath = 0; private puffed = 0;
  private smoke(dt: number): void {
    const e = this.engine; if (!e.visible || e.pos.y < -20) return; this.breath -= dt; const turn = e.rolled / (this.ride.wide ? 2.7 : 1.25), go = Math.abs(turn - this.puffed) > 1; if (this.breath > 0 && !go) return; if (go) this.puffed = turn; this.breath = go ? 0.6 : e.feels.flame < 0.6 ? 3.6 : 2.1;
    e.chimney(v); if (go && this.ride.wide) this.steam.puff(v, 0.5, 1.6, 2.3, 7.5); else if (go) this.steam.puff(v, 0.4, 1.5, 0.95, 3.0); else this.steam.puff(v, 0.10, 0.85, 0.34, 1.7);
  }
  /** Rolls a car along x and says where it is. */
  roll(c: Car | Engine, to: number, seconds: number, e = ease.inOut): Promise<void> { const a = c.pos.x, r = c.rolled; return this.ctx.tween(seconds, (k) => { c.pos.x = a + (to - a) * k; c.rolled = r + (to - a) * k; }, e); }

  // ───────────────────────────────────────────────────────── coupling

  private use(id: CarId): Promise<void> | void { if (this.ride.on) return this.playing ? undefined : this.solo(id); if (this.train.includes(id)) return this.run(() => this.toy(id)); if (this.ready) return; return this.run(() => (this.is('alone') && !this.low && !this.is('tried') && !fits(this.train, id, this.plug) ? this.behind(id) : this.come(id))); }
  /** Down the siding, out of the picture, and back on the main track. */
  private async come(id: CarId): Promise<void> {
    const { ctx } = this, c = this.cars[id as RollId], fast = this.train.length > 2 ? 0.68 : 1; this.her.lookAt(c); this.engine.look(c.pos); void this.beru.play('wave'); audio.sfx('whistle', { gain: 0.3 });
    // before it moves: these two are what matters
    this.point = id; this.wire.ghost(reads(id, this.plug)); await ctx.tween(0.42, (k) => this.swell(Math.sin(k * Math.PI)), ease.linear); this.point = null;
    audio.sfx('clank', { gain: 0.5, pan: this.pan(c.pos.x) }); audio.sfx('roll', { gain: 0.35, pan: this.pan(c.pos.x) }); const home = c.home, dist = AWAY.siding - c.pos.x; c.bump(1.2); if (this.low) void this.roll(this.engine, AWAY.main + PITCH, 0.9 * fast, ease.in); await this.roll(c, AWAY.siding, Math.max(0.65, (0.5 + dist * 0.085) * fast), ease.in);
    c.pos.set(AWAY.main, MAIN.y, MAIN.z); const hit = MAIN.open + PITCH / 2; audio.sfx('roll', { gain: 0.5, pan: 0.6 });
    const end = this.roll(c, hit, 1.15 * fast, ease.linear); if (this.low) { this.engine.pos.x = AWAY.main + PITCH; this.engine.mood('push'); void this.roll(this.engine, hit + PITCH, 1.15 * fast, ease.linear); } await end; await this.bump(c, 5); if (this.low) this.engine.mood('hope');
    if (fits(this.train, id, this.plug)) await this.join(id); else { this.wire.ghost(null); audio.sfx('no', { pan: this.pan(c.pos.x) }); await this.wrongs.play(id, c, this.tail, endOf(this.train, this.plug)); this.engine.look(null); await this.goHome(c, home, fast); if (this.is('alone')) this.mark('seen'); }
    this.her.lookAt(null); this.engine.look(null);
  }
  async bump(c: Car | Engine, speed: number): Promise<void> {
    audio.sfx('bump', { pan: this.pan(c.pos.x), gain: Math.min(1, 0.3 + speed * 0.14) }); this.ctx.cam.shake(0.04 * speed, 0.25); if (c instanceof Car) c.bump(-speed); else c.jolt(1); for (let i = this.train.length - 1, k = 0; i >= 0 && k < 5; i--, k++) { const o = this.carOf(this.train[i]); void this.ctx.wait(k * 0.05).then(() => { if (o instanceof Car) o.bump(-speed * 0.6); }); } await this.ctx.wait(0.18);
  }
  private async goHome(c: Car, home: V3, fast = 1): Promise<void> {
    if (this.low) void this.roll(this.engine, AWAY.main + PITCH, 0.85 * fast, ease.in); audio.sfx('roll', { gain: 0.35, pan: this.pan(c.pos.x) }); await this.roll(c, AWAY.main, 0.85 * fast, ease.in); c.pos.set(AWAY.siding, home[1], home[2]); if (this.low) void this.roll(this.engine, this.waiting, 0.9 * fast, ease.out); await this.roll(c, home[0], Math.max(0.65, (0.5 + (AWAY.siding - home[0]) * 0.085) * fast), ease.out); audio.sfx('clank', { gain: 0.4, pan: this.pan(home[0]) }); c.bump(1);
  }
  /** Where the engine waits when it is at the lower end: half a metre behind the last car, ト against whatever hangs there. */ private get waiting(): number { return MAIN.open + PITCH / 2 + 0.62; }

  /** The same sign on both sides. First of all the two become one; everything else can wait. */
  private async join(id: CarId): Promise<void> {
    const { ctx, g } = this, c = this.carOf(id), prev = this.carOf(this.train[this.train.length - 1]), sign = first(reads(id, this.plug)), n = this.train.length, mute = this.toyed;
    const seam: V3 = [MAIN.open, MAIN.y + ROW, MAIN.z + 0.95]; if (n < 3 && !mute) void ctx.cam.play('joint', 0.6); this.compare(null); this.wire.ghost(null);
    await ctx.tween(0.26, (k) => { prev.joinR = k; c.joinL = k; prev.touch(); c.touch(); }, ease.in); prev.given = true; prev.touch(); c.gild(1); c.lamps[0].lit = 1.6; c.touch(); audio.sfx('screw', { gain: 0.8 }); audio.beat(sign, 1); audio.yes(Math.min(n, 8), 8, { pan: this.pan(seam[0]) }); fx.rays([seam[0], seam[1], seam[2] + 0.1], { size: 0.62, n: 11, quiet: true, color: '#ffe08a' }); fx.sparkle([seam[0], seam[1], seam[2] + 0.1], { size: 1.0, quiet: true });
    const l0 = c.lamps[0]; await ctx.tween(0.5, (k) => { l0.grow = 1 + 0.35 * Math.sin(k * Math.PI); l0.touch(); }, ease.linear); l0.grow = 1; await ctx.wait(n < 3 ? 0.35 : 0.1); // one breath: these are one now
    this.train.push(id); this.shift = PITCH; this.was = this.at(0); this.save(); this.wire.set(this.train, this.plug);
    if (id !== 'engine') { const w = reads(id, this.plug), W = id === 'pudding' ? 'プリンス' : READS[id]; g.saw(w, `car.${id}`); if (id !== 'pudding' || this.plug === 'ス') void ctx.name(W, seam, { seconds: 1.4, reach: 9 }); else void ctx.reveal.flood(C.pudding, seam, { seconds: 1.4, reach: 9 }); g.confirm(w, `train.${id}`, { at: [c.pos.x, c.pos.y + 3.0, c.pos.z] }); }
    this.engine.mood(this.is('alone') && !this.low ? 'sad' : 'hope'); await this.light(id); if (c instanceof Car) { void ctx.tween(0.6, (k) => { c.wake = k; }); c.jolt(1.3); } audio.cue('word');
    if (n === 1 && !this.is('night')) await this.nightfall(); else await this.pullUp(); if (n < 3 && !mute) void ctx.cam.play('main', 1.2);
    if (id === 'toilet' && !mute) { this.spoke.set(c.pos.x, c.pos.y + 3.1, c.pos.z); audio.sfx('knock', { pan: this.pan(c.pos.x) }); void this.inside.say({ text: 'コンコン', romaji: 'konkon' }, { now: true, hold: 0.5 }); void g.tell('d3.same'); }
    if (id === 'engine') return; if (this.low) void this.roll(this.engine, this.waiting, 0.9, ease.out); if (!this.is('alone')) this.engine.mood('proud');
    if (id === 'soup' && !this.is('alone')) await this.alone(); await this.after();
  }
  /** Light runs through the word. */
  private async light(id: CarId): Promise<void> { const l = this.carOf(id).lamps; for (let i = 0; i < l.length; i++) { const x = l[i]; if (!x.ink) continue; x.lit = i ? 1.35 : 1.2; x.touch(); if (i) audio.beat(x.char, 0.8, this.pan(x.pos.x)); await this.ctx.wait(0.13); x.lit = 1; x.touch(); } }
  /** The whole train moves on by one car, so that its open end is where it always is. */
  private async pullUp(seconds = 1.0): Promise<void> { const a = this.shift; audio.sfx('whirr', { gain: 0.3 }); await this.ctx.tween(seconds, (k) => { this.shift = a * (1 - k); }); this.shift = 0; }
  /** What follows from the sign at the open end. */
  private async after(): Promise<void> { if (this.low && !this.train.includes('engine') && endOf(this.train, this.plug) === 'ト') await this.couple(); }

  /** A click on the golden lamp: they let go. */
  private async uncouple(): Promise<void> {
    const { ctx } = this, id = this.train[this.train.length - 1], c = this.carOf(id), prev = this.carOf(this.train[this.train.length - 2]); if (id === 'light') return; audio.sfx('clank'); audio.sfx('unhang');
    prev.given = false; this.train.pop(); this.shift = -PITCH; this.was = this.at(0); this.save(); this.wire.set(this.train, this.plug); void ctx.tween(0.3, (k) => { prev.joinR = 1 - k; c.joinL = 1 - k; prev.touch(); c.touch(); }); c.gild(0);
    void ctx.tween(1.0, (k) => { this.shift = -PITCH * (1 - k); }).then(() => { this.shift = 0; }); if (c instanceof Car) { if (this.low) void this.roll(this.engine, AWAY.main + PITCH, 0.8, ease.in); await this.goHome(c, c.home); } else { c.mood('hope'); await this.roll(c, this.waiting, 0.9); }
    this.shift = 0; this.mark('all', false);
  }
  /** On the way up every car is an instrument. */ private playing = false;
  private async solo(id: CarId): Promise<void> { this.playing = true; try { await this.toy(id); } finally { this.playing = false; } }
  /** Each car has something it can do. */
  async toy(id: CarId): Promise<void> {
    const c = this.carOf(id), { ctx } = this, pan = this.pan(c.pos.x); c.jolt(1.4); for (const l of c.lamps) { if (l.grow && l.ink) audio.beat(l.char, 0.7, pan); if (!this.ride.on) { const was = l.lit; l.lit = was + 0.4; l.touch(); void ctx.wait(0.16).then(() => { l.lit = was; l.touch(); }); } await ctx.wait(0.1); } if (!(c instanceof Car)) { audio.sfx('honk', { pan }); return; } const top: V3 = [c.pos.x, c.pos.y + c.top, c.pos.z + 0.3];
    switch (id) {
      case 'light': audio.sfx('switch', { pan }); await ctx.tween(1.6, (k) => { c.k.b = 0.35 * Math.sin(k * Math.PI * 2); }, ease.linear); c.k.b = 0; break;
      case 'toilet': this.spoke.set(...top); audio.sfx('knock', { pan }); await this.inside.say({ text: 'コンコン', romaji: 'konkon' }, { now: true, hold: 0.4 }); break;
      case 'record': for (let i = 0; i < 4; i++) { fx.note([c.pos.x + 0.9, c.pos.y + 2.6, c.pos.z + 0.4], i * 2, { size: 0.3, quiet: true }); audio.sfx('xylo', { pan, pitch: [0, 4, 7, 12][i], gain: 0.5 }); await ctx.wait(0.17); } break;
      case 'door': audio.sfx('creak', { pan }); await ctx.tween(0.4, (k) => { c.k.a = k; }); await ctx.wait(0.6); await ctx.tween(0.25, (k) => { c.k.a = 1 - k; }); audio.sfx('tok', { pan }); break;
      case 'ice': audio.sfx('glass', { pan }); await ctx.tween(0.6, (k) => { c.k.c = Math.sin(k * Math.PI) * 3; }); c.k.c = 0; break;
      case 'soup': audio.sfx('bubble', { pan }); fx.smoke([top[0] - 0.4, top[1] - 0.6, top[2]], { size: 0.5, quiet: true }); await ctx.wait(0.4); break;
      case 'pudding': c.jolt(2); audio.sfx('boing', { pan, pitch: 7, gain: 0.4 }); await ctx.wait(0.5); break;
      case 'start': audio.sfx('lever', { pan }); await ctx.tween(0.3, (k) => { c.k.a = 0.35 * Math.sin(k * Math.PI); }); break;
      default: break;
    }
  }

  // ───────────────────────────────────────────────────────── night, and one who is alone

  /** The searchlight cuts the white open, and behind it is the night. */
  private async nightfall(): Promise<void> {
    const { ctx } = this, l = this.cars.light, lens: V3 = [l.pos.x - 1, l.pos.y + 1.8, l.pos.z]; this.mark('night'); void ctx.cam.play('main', 1.5); await this.pullUp(1.2); audio.sfx('relay'); await ctx.wait(0.4); audio.sfx('light', { pitch: -5 }); audio.cue('colour'); this.g.confirm('ライト', 'train.light'); l.wake = 1; for (const x of l.lamps) { x.lit = 1; x.touch(); }
    void ctx.name('ライト', lens, { seconds: 1.0, reach: 7 }); void ctx.tween(0.7, (k) => this.ride.beam(k)); void ctx.wait(1.5).then(() => { for (const [i, k] of [G.points, G.house, G.station, G.vale, G.river, G.tree, G.eyes, G.pole, G.top].entries()) void ctx.wait(i * 0.22).then(() => this.L.fade(k, 1, 0.6)); });
    void ctx.mood.to(CLEAR, 3.0); await ctx.reveal.flood(C.ground, [l.pos.x - 1.5, 2.5, -8], { seconds: 3.4, reach: 62 }); this.dress(); await this.sweepAll();
  }
  /** How the place looks at this moment of the story. */
  private dress(): void { if (!this.is('night')) this.ctx.mood.set(MIST); if (!this.up) this.sky.at(-20, 1, 0.42); const r = this.ctx.reveal, on = this.is('night') ? 1 : 0; if (on) { r.set(C.ground, 1); r.set(C.shed, 1); r.set(C.beru, 1); r.set(C.engine, 1); } if (this.plug === 'ス') r.set(C.signal, 1); for (const k of Object.values(G)) this.L.set(k, k === G.ring || k === G.star || k === G.aside ? (this.is('ring') ? on : 0) : k === G.near && this.is('ring') ? 0 : on); if (on) this.ride.beam(1); }
  private async sweepAll(): Promise<void> { for (const id of STAGES[this.stage - 1]) { const c = this.cars[id as RollId]; if (c.hood === 0) continue; audio.sfx('snowfall', { gain: 0.5, pan: this.pan(c.pos.x) }); fx.puff([c.pos.x, c.pos.y + 1, c.pos.z + 1], { size: 1.6, quiet: true }); void c.sweep(); await this.ctx.wait(0.35); } await this.ctx.wait(0.5); }

  /** Everybody thinks that it belongs in front. */
  private async alone(): Promise<void> {
    const { ctx, engine: e, g } = this, shots = ctx.cam.shots, n = this.train.length, headX = this.at(0, n), nose = headX - PITCH; await ctx.cutscene(async () => {
      e.mood('proud'); void this.beru.play('salute'); void this.say('ヨシ！', 'yoshi!', 0.5); audio.sfx('honk'); void this.hum('ポッポー！', 'poppoo!', 0.4); await ctx.wait(0.5); await this.roll(e, -19, 1.3, ease.in);
      // at the head of the train, on the bridge. It backs up: behind it stands ン
      e.pos.set(nose - 10, MAIN.y, MAIN.z); e.face = 2.6; ctx.cam.cut({ ...shots.head, look: [nose + 0.6, 0.7, 5] }); await this.roll(e, nose - 0.05, 1.4, ease.out); await this.bump(e, 2); e.mood('hope'); void this.hum('ンンン？', 'nnn?', 0.5); const a = e.lamps[3], b = this.cars.light.lamps[0]; for (let i = 0; i < 3; i++) { a.lit = b.lit = 1.5; a.size = b.size = 0.68; a.touch(); b.touch(); audio.sfx('tick', { gain: 0.5, pitch: i ? 0 : 3 }); await ctx.wait(0.2); a.lit = 0.25; b.lit = 0.6; a.size = b.size = 0.56; a.touch(); b.touch(); await ctx.wait(0.18); } b.lit = 1; b.touch();
      // it has not noticed
      e.face = null; e.look(null); e.mood('proud'); audio.sfx('honk'); void ctx.cam.play({ ...shots.bridge, look: [nose - 10, -3.2, 5] }, 2.0); await this.roll(e, nose - 19, 2.5); e.face = 2.7; await ctx.wait(0.45); e.mood('wide'); await ctx.wait(0.65); e.mood('sad'); a.lit = 0; a.touch(); void g.tell('d3.alone'); await this.say('ゼロ。', 'zero.', 0.7);
    }, { skip: true }); this.mark('alone'); e.face = null; e.look(null); e.mood('sad'); e.lamps[3].lit = 0; e.lamps[3].size = 0.56; e.touch(); ctx.cam.cut('main'); e.pos.set(-19, P.engine[1], P.engine[2]); const home = this.roll(e, P.engine[0], 1.7, ease.out); void ctx.tween(0.6, (k) => { for (const l of this.post) { l.lit = k; l.touch(); } }); await this.sweepAll(); await home;
  }
  /** Somebody comes running and stops behind it. ンンン? But no word begins like this. */
  private async behind(id: CarId): Promise<void> {
    const { ctx, engine: e } = this, c = this.cars[id as RollId], x = P.engine[0] + PITCH + 0.1; void this.beru.play('wave'); audio.sfx('whistle', { gain: 0.3 }); audio.sfx('roll', { gain: 0.4 }); await this.roll(c, AWAY.siding, 1.0, ease.in); c.pos.set(AWAY.siding, FRONT.y, FRONT.z); void ctx.cam.play('shed', 1.6); e.mood('hope'); e.face = 2.6; await this.roll(c, x, 1.5, ease.out); await this.bump(c, 2);
    const a = e.lamps[3], b = c.lamps[0]; void this.hum('ンンン？', 'nnn?', 0.4); for (let i = 0; i < 3; i++) { a.lit = b.lit = 1.3; a.size = b.size = 0.68; a.touch(); b.touch(); audio.sfx('tick', { gain: 0.5, pitch: i ? 0 : 3 }); await ctx.wait(0.24); a.lit = b.lit = 0.1; a.size = b.size = 0.56; a.touch(); b.touch(); await ctx.wait(0.22); } a.lit = b.lit = 0; a.touch(); b.touch();
    audio.sfx('no', { pan: this.pan(c.pos.x) }); c.bump(4); await ctx.wait(0.5); audio.sfx('creak', { gain: 0.4 }); await this.roll(c, AWAY.siding, 1.4, ease.in); c.pos.set(AWAY.siding, c.home[1], c.home[2]); void this.roll(c, c.home[0], 1.0, ease.out); e.mood('sad'); e.face = null; await ctx.wait(0.5); this.g.saw('ン', 'list'); void this.g.tell('d3.n'); this.mark('tried'); await ctx.wait(1.6);
    // somebody has leaned on the lever
    void this.g.fox.do('push'); await ctx.tween(0.5, (k) => this.setLever(0.22 * Math.sin(k * Math.PI))); audio.sfx('tick'); await ctx.wait(1.0); await ctx.cam.play('main', 1.5);
  }
  /** The points when the engine is in the train: they click, and it looks round. */
  private async rattle(): Promise<void> { const { ctx, engine: e } = this, a = this.low ? 1 : 0; audio.sfx('lever'); e.look(P.lever); e.jolt(1); await ctx.tween(0.3, (k) => this.setLever(a + (0.5 - a) * k), ease.back); await ctx.wait(0.35); audio.sfx('tick'); await ctx.tween(0.3, (k) => this.setLever(0.5 + (a - 0.5) * k), ease.back); await this.hum('ンンン？', 'nnn?', 0.3); e.look(null); }
  /** The arm of the signal goes up and down again. */
  private async waves(): Promise<void> { const { ctx } = this, a = this.yard.arm, z = a.rotation.z; audio.sfx('ding'); await ctx.tween(1.1, (k) => { a.rotation.z = z + 0.5 * Math.sin(k * Math.PI * 4) * (1 - k); }, ease.linear); a.rotation.z = z; }
  /** One sign after the other, from the first car to the last. */
  private async sing(): Promise<void> { const { ctx } = this, l = this.string(), n = this.wire.length; for (let i = 0; i < n; i++) { const x = l[i]; if (x) { audio.beat(x.char, 0.8, this.pan(x.pos.x)); const was = x.lit; x.lit = was + 0.6; x.touch(); void ctx.wait(0.2).then(() => { x.lit = was; x.touch(); }); } this.wire.wave(i, 1); void ctx.wait(0.24).then(() => this.wire.wave(i, 0)); await ctx.wait(0.17); } }
  /** At the top. It has been alone for a hundred years. */ private petted = 0;
  private async hug(): Promise<void> {
    const { engine: e, her, ctx } = this; if (!this.is('far')) { e.look(this.cars.far.pos); e.face = 2.7; e.mood('hope'); if (this.ride.brushed < 3) await this.ride.thaw(); await this.hum('ンンン？', 'nnn?', 0.4); return; }
    if (this.petted++ % 2) { await this.toot(); return; }
    await her.walkTo([e.pos.x - 0.35, 1.72], { speed: 2.8 }); await her.turnTo(Math.PI); her.settle('holdOut'); e.face = 0.9; e.look(her.pos); e.mood('glad'); audio.sfx('purr', { gain: 0.5 }); e.jolt(0.7); fx.sparkle([e.pos.x - 0.5, 2.3, 0.7], { size: 1.0, quiet: true }); await this.hum('ンンン…', 'nnn…', 0.9); her.settle('stand'); await ctx.wait(0.2); e.look(null);
  }
  /** One long and one short, and all the steam it has. */
  async toot(): Promise<void> { const { engine: e, ctx } = this; e.mood('glad'); e.jolt(1.4); audio.sfx('honk'); for (let i = 0; i < 4; i++) void ctx.wait(i * 0.16).then(() => { e.chimney(v2); this.steam.puff(v2, 0.3, 1.5, 0.8, 2.6); }); await this.hum('ポッポー！', 'poppoo!', 0.5); }
  /** Beru has something to pass the time with. One word is enough: the arm of the post says where. */
  async invite(): Promise<void> { void this.beru.play('wave'); await this.say('シリトリ？', 'shiritori?', 0.5); void this.g.tell('d3.toy'); }
  /** She goes. The engine has seen it. */ leaving = false;
  /** The game was opened again where the way out is: resume() says goodbye, not the way. */ back = false;
  async goodbye(): Promise<void> { if (this.leaving) return; this.leaving = true; const { engine: e, ctx } = this; e.face = 2.2; e.look(this.her.pos); void this.beru.play('salute'); await ctx.wait(0.25); void this.toot(); await ctx.wait(1.9); if (ctx.gone) return; this.mark('out'); await this.g.next(); }
  /** Down again with the empty train: the yard, as a toy, and Beru's game. */
  async down(): Promise<void> { if (this.leaving) return; this.leaving = true; const { ctx } = this; void this.toot(); await ctx.wait(1.4); if (ctx.gone) return; this.mark('out'); this.g.progress(); await ctx.app.go('a3d', 'start'); }
  private async poke(): Promise<void> {
    const { engine: e, ctx } = this; if (this.up) { await this.hug(); return; } e.jolt(1); if (this.train.includes('engine')) { await this.toot(); return; } if (this.low) { e.mood('hope'); await this.hum('ンンン？', 'nnn?'); return; } if (!this.is('alone')) { e.look(this.her.pos); await this.hum('ンンン…', 'nnn…'); void this.g.tell('d3.name'); e.look(null); return; }
    const c = (['start', 'pudding'] as const).find((q) => !this.train.includes(q)); if (c && !this.is('tried')) { await this.behind(c); return; } e.face = 2.7; e.mood('hope'); await this.hum('ンンン？', 'nnn?'); e.mood('sad'); e.face = null; await ctx.wait(0.3);
  }
  /** トレイン without its first lamp is レイン, and that is what it gets: on nobody else, and only until the ト is back. */
  private async rain(): Promise<void> {
    const { engine: e, ctx, g } = this, l = e.lamps[0]!, home: V3 = [l.pos.x, l.pos.y, l.pos.z], floor = e.pos.y + 0.30, lies: V3 = [home[0] - 0.75, floor, home[2] + 0.45], size = l.size, was = e.feels; e.out = true; void ctx.cam.play({ ...ctx.cam.shots.joint!, look: [e.pos.x - 0.2, e.pos.y + 1.55, e.pos.z], frame: [11.4, 6.4] }, 1.0); audio.sfx('screw', { pan: this.pan(home[0]) }); audio.beat('ト', 0.8); e.mood('wide'); e.jolt(0.6);
    try {
      await l.fly({ at: lies, size }, 0.55, 0.7); audio.sfx('clank', { gain: 0.35, pitch: 7 }); await ctx.wait(0.35); this.shower.begin(e.pos.x + 0.1, e.pos.y + 3.15, e.pos.z); audio.loop('rain', 0.5, 0.4); e.look([e.pos.x, e.pos.y + 6, e.pos.z + 1]); for (let i = 1; i < 4; i++) { const x = e.lamps[i]!; audio.beat(x.char, 0.9); x.lit = 1.5; x.touch(); void ctx.wait(0.3).then(() => { if (e.out) { x.lit = 0.95; x.touch(); } }); await ctx.wait(0.3); }
      g.confirm('レイン', 'engine.rain', { at: [e.pos.x + 0.3, e.pos.y + 4.2, e.pos.z] }); e.mood('sad'); void g.tell('d3.rain'); await ctx.wait(1.5); void this.hum('ンンン…', 'nnn…', 0.5); await ctx.wait(1.3); e.look(l.pos); await ctx.wait(0.5); this.shower.end(); audio.loop('rain', 0, 0.8);
      await l.fly({ at: home, size }, 0.5, 0.9);
    } finally { this.shower.end(); audio.loop('rain', 0, 0.4); e.out = false; for (const x of e.lamps) x.lit = 0; e.touch(); e.look(null); void ctx.cam.play('main', 1.6); }
    audio.sfx('screw', { gain: 0.7 }); e.jolt(2.4); audio.sfx('flutter', { gain: 0.5 }); fx.water([e.pos.x, e.pos.y + 1.9, e.pos.z + 0.5], { size: 0.9, n: 12, quiet: true }); e.mood(was === undefined || !this.low ? 'sad' : 'hope'); await ctx.wait(0.4);
  }
  /** The plate above the door is a drawing of the cart beside it. */
  private async cart(): Promise<void> { const { ctx, g } = this, [x, y, z] = P.plate; await ctx.cam.play('shed', 1.2); audio.sfx('creak', { gain: 0.4, pan: -0.5 }); await ctx.wait(0.35); audio.sfx('tok', { pan: -0.5 }); fx.rays([x, y, z + 0.1], { size: 0.9, n: 11, quiet: true, color: '#ffe08a' }); g.confirm('車', 'cart', { at: [x, y + 0.8, z] }); void g.tell('d3.cart'); await ctx.wait(3.2); await ctx.cam.play('main', 1.4); }
  private async readList(): Promise<void> { const { ctx } = this; await ctx.cam.play('shed', 1.2); this.g.saw('ン', 'list'); void this.g.tell('d3.n'); await ctx.wait(3.4); await ctx.cam.play('main', 1.4); }

  // ───────────────────────────────────────────────────────── the other end

  private setLever(k: number): void { this.yard.lever.rotation.z = 0.72 - 1.44 * k; }
  private async turn(low: boolean): Promise<void> {
    const { ctx, engine: e, g } = this; audio.sfx('lever'); this.mark('low', low); void ctx.tween(0.35, (k) => this.setLever(low ? k : 1 - k), ease.back); g.saw(low ? '下' : '上', 'lever'); e.jolt(1); e.mood('hope'); e.look(P.lever); await ctx.wait(0.5); e.look(null);
    if (low) { await this.roll(e, -19, 1.7, ease.in); await ctx.wait(0.5); audio.sfx('roll', { gain: 0.3 }); await ctx.wait(0.5); e.pos.set(AWAY.main + 2, MAIN.y, MAIN.z); e.face = 0.5; e.mood('wide'); await this.roll(e, this.waiting + 1.4, 1.6, ease.out); await ctx.wait(0.5); void g.tell('d3.last'); e.face = 0; e.mood('push'); await this.roll(e, this.waiting, 0.9); await ctx.wait(0.4); e.mood('hope'); e.face = null; await this.after(); } else { await this.roll(e, AWAY.main + 3, 1.3, ease.in); await ctx.wait(0.7); e.pos.set(-19, P.engine[1], P.engine[2]); await this.roll(e, P.engine[0], 1.8, ease.out); e.mood('sad'); }
  }
  /** ト and ト: it comes by itself. */
  private async couple(): Promise<void> {
    const { ctx, engine: e } = this, all = whole([...this.train, 'engine']), slow = all && !this.toyed; e.face = 0.0; e.mood('push'); if (slow) { audio.hush(0.25, 0.8); await ctx.cam.play('joint', 1.0); } await this.roll(e, MAIN.open + PITCH / 2, slow ? 2.6 : 0.8); await this.bump(e, 2); if (slow) audio.hush(1, 1.5); await this.join('engine'); e.mood('glad'); e.face = null;
    if (all) { await this.everybody(); return; }
    // a train that holds together. But somebody is still standing there
    if (this.plug === 'ト') { audio.sfx('honk'); e.effort = 1; await ctx.tween(1.8, (k) => { this.shift = -5 * k; }, ease.in); e.effort = 0; audio.sfx('clank'); await this.cough('start'); await ctx.wait(0.5); await ctx.tween(1.4, (k) => { this.shift = -5 * (1 - k); }); }
    const left = ROLLS.find((c) => !this.train.includes(c) && this.swept(c)); if (left) { const c = this.cars[left]; await this.beru.walkTo([Math.max(-6, Math.min(12, c.pos.x)), P.beru[2]], { speed: 2.4 }); this.beru.lookAt(c); await this.cough(left); this.beru.lookAt(this.her); void this.g.tell('d3.left'); await ctx.wait(1.6); void this.beru.walkTo([P.beru[0], P.beru[2]]); this.beru.lookAt(null); }
    await this.uncouple(); e.mood('hope'); e.face = null;
  }
  private async cough(id: RollId): Promise<void> { const c = this.cars[id]; for (let i = 0; i < 2; i++) { c.jolt(2.2); audio.sfx('hiccup', { pan: this.pan(c.pos.x) }); await this.ctx.wait(0.42); } }
  /** One very long word. */
  private async everybody(): Promise<void> {
    const { ctx, engine: e, g } = this; this.mark('all'); if (this.toyed) { audio.cue('solved'); return; } await ctx.cutscene(async () => {
      void ctx.name('トレイン', [e.pos.x, 1, e.pos.z], { seconds: 2, reach: 8 }); g.confirm('トレイン', 'train.engine'); await ctx.wait(0.4); const lamps = this.string(), l0 = lamps[0].pos.x, l1 = lamps[lamps.length - 1].pos.x, shot = ctx.cam.shots.word, one = 0.19; for (const x of lamps) { x.lit = 0.12; x.touch(); } ctx.cam.cut({ ...shot, look: [l0 + 3, 0.75, 5] }); await ctx.wait(0.3); void ctx.cam.play({ ...shot, look: [l1 - 2.4, 0.75, 5] }, lamps.length * one + 0.4, ease.linear);
      for (const [i, x] of lamps.entries()) { x.lit = 1.7; x.grow = 1.25; x.touch(); audio.beat(x.char, 1, 0); this.wire.wave(i, 1); void ctx.tween(0.7, (k) => { x.lit = 1.7 - 0.7 * k; x.grow = 1.25 - 0.25 * k; x.touch(); }); await ctx.wait(one); }
      audio.cue('solved'); await ctx.wait(0.4);
    }, { skip: true }); if (ctx.gone) return; const n = this.string(); for (const x of n) { x.lit = 1; x.grow = 1; x.touch(); }
    void ctx.cam.play('main', 1.6); void ctx.wait(1.4).then(() => { for (let i = 0; i < n.length; i++) this.wire.wave(i, 0); if (this.ride.on) return; void this.beru.play('salute'); void this.say('シュッパツ、シンコウ！', 'shuppatsu, shinkou!', 1.4); });
  }
  /** Every lamp of the train, left to right, shared ones once. */
  string(): Lamp[] { const l: Lamp[] = []; this.train.forEach((id, i) => { const c = this.carOf(id).lamps; c.forEach((x, k) => { if (!(k === c.length - 1 && i < this.train.length - 1) && x.ink) l.push(x); }); }); return l; }

  // ───────────────────────────────────────────────────────── one lamp, two miracles

  private spot(c: Loose): V3 { const [x, y, z] = P.signal; return [x, y + SIGNAL.y0 - (c === 'ス' ? 0 : 1) * SIGNAL.step, z + SIGNAL.z]; }
  private async unscrew(c: Loose): Promise<void> {
    const { her } = this, l = this.loose[c]; if (this.hand) await this.give(); audio.sfx('screw', { pan: this.pan(l.pos.x) }); audio.beat(c, 0.8); void her.play('reach'); l.roll = 0; l.lit = 1; await l.fly({ at: [her.pos.x, her.pos.y + 0.8, her.pos.z + 0.3], size: 0.42 }, 0.7, 1.2); this.hand = c; this.mark('seen'); her.settle('holdOut'); this.g.saw(c, 'signal'); await this.signal();
  }
  /** What the post says without it. */
  private async signal(live = true): Promise<void> {
    const gone = this.hand || this.plug, top = gone === 'ス', a = this.yard.arm, from = a.rotation.z, to = top ? Math.PI / 2 : gone === 'ト' ? -0.35 : 0, on = this.is('alone') ? 1 : 0; this.yard.green.visible = top; for (const l of this.post) { l.lit = on; l.color(top ? '#8fe08a' : '#ff7a5a'); l.touch(); }
    if (!live) { a.rotation.z = to; return; } if (top) { audio.sfx('ding'); void this.ctx.reveal.flood(C.signal, P.signal, { seconds: 1.2, reach: 6 }); this.g.confirm('トップ', 'signal', { at: [P.signal[0], P.signal[1] + 4.6, P.signal[2]] }); void this.g.tell('d3.top'); } else if (gone) { audio.sfx('buzz', { gain: 0.4 }); void this.beru.play('scratch'); } else audio.sfx('clank', { gain: 0.4 });
    await this.ctx.tween(0.5, (k) => { a.rotation.z = from + (to - from) * k; }, ease.back);
  }
  /** Back to the post. */
  private async give(): Promise<void> { const c = this.hand; if (!c) return; const l = this.loose[c]; this.hand = ''; this.her.settle('stand'); audio.sfx('unhang'); l.show(); await l.fly({ at: this.spot(c), size: SIGNAL.size }, 0.7, 1.0); audio.sfx('screw'); await this.signal(); }
  /** Into the pudding. */
  private async screw(): Promise<void> {
    const { ctx } = this, c = this.hand as Loose, p = this.cars.pudding, s = p.lamps[3], l = this.loose[c]; if (!c) return; if (this.plug) await this.pull(true);
    this.hand = ''; this.her.settle('stand'); void this.her.play('hang'); await l.fly({ at: [s.pos.x, s.pos.y, s.pos.z + 0.04], size: s.size }, 0.7, 1.2); l.hide(); this.letters.setChar(s, c); s.ink = 1; s.lit = Math.max(0.9, p.lamps[0].lit); s.touch(); audio.sfx('screw'); audio.beat(c); this.plug = c; this.save(); this.mark('seen'); if (this.train.includes('pudding')) this.wire.set(this.train, this.plug);
    if (c === 'ス') { this.mark('prince'); p.jolt(2); await ctx.wait(0.25); audio.sfx('pop'); audio.cue('secret'); fx.gold([p.pos.x, p.pos.y + 2.9, p.pos.z + 0.3], { quiet: true }); await ctx.tween(0.7, (k) => { p.k.c = k; p.wake = Math.max(p.wake, k); }, ease.back); void this.g.tell('d3.prince'); p.jolt(1); if (this.low) { await ctx.wait(0.5); this.engine.look(p.pos); await ctx.tween(1.0, (k) => { p.k.d = Math.sin(k * Math.PI); }); this.engine.look(null); } } else { audio.sfx('pof'); fx.puff([p.pos.x, p.pos.y + 1.6, p.pos.z + 0.6], { size: 1.4, quiet: true }); void this.g.tell('d3.print'); await ctx.tween(0.35, (k) => { p.k.e = k; }); }
    if (this.train.includes('pudding')) await this.after();
  }
  /** Out of the pudding again, into her hand. */
  private async pull(back = false): Promise<void> {
    const { ctx } = this, c = this.plug as Loose, p = this.cars.pudding, s = p.lamps[3], l = this.loose[c]; if (!c) return; s.ink = 0; s.touch(); this.plug = ''; this.save(); if (this.train.includes('pudding')) this.wire.set(this.train, ''); l.pos.copy(s.pos); l.size = s.size; l.show(); audio.sfx('screw'); void ctx.tween(0.3, (k) => { p.k.c = Math.min(p.k.c, 1 - k); p.k.e = Math.min(p.k.e, 1 - k); }).then(() => { p.k.c = p.k.e = 0; });
    if (back) { await l.fly({ at: this.spot(c), size: SIGNAL.size }, 0.6, 1.0); return; } const h = this.her; await l.fly({ at: [h.pos.x, h.pos.y + 0.8, h.pos.z + 0.3], size: 0.42 }, 0.6, 1.0); this.hand = c; h.settle('holdOut'); await this.signal();
  }

  // ───────────────────────────────────────────────────────── and it goes

  private async depart(): Promise<void> { if (this.hand) await this.give(); void this.ctx.tween(0.5, (k) => { this.cars.start.k.a = k; }); audio.sfx('lever'); await this.ride.go(); }

  // ───────────────────────────────────────────────────────── saving

  private save(): void { this.mark('train', this.train.join(',')); this.mark('plug', this.plug); }
  /** Everything as it was. */
  restore(get: (k: string) => unknown): void {
    const { ctx, engine: e } = this, saved = String(get('train') || 'light').split(',') as CarId[], plug = String(get('plug') || '') as Loose | ''; this.toyed = this.is('out'); this.plug = plug; const p = this.cars.pudding;
    if (plug) { this.loose[plug].hide(); this.letters.setChar(p.lamps[3], plug); p.lamps[3].ink = 1; if (plug === 'ス') p.k.c = 1; else p.k.e = 1; }
    this.train = ['light']; for (const id of saved.slice(1)) { const c = this.carOf(id), prev = this.carOf(this.train[this.train.length - 1]); this.train.push(id); prev.joinR = 1; prev.given = true; c.joinL = 1; c.gild(1); for (const l of c.lamps) l.lit = 1; if (c instanceof Car) c.wake = 1; ctx.reveal.set(c.ch, 1); prev.touch(); c.touch(); }
    for (const id of ROLLS) if (this.swept(id)) this.cars[id].hood = 0; if (this.is('night')) { this.cars.light.wake = 1; for (const l of this.cars.light.lamps) l.lit = 1; ctx.reveal.set(C.light, 1); } for (const c of Object.values(this.cars)) c.touch();
    this.dress(); this.setLever(this.low ? 1 : 0); void this.signal(false); e.mood(this.is('alone') ? 'sad' : 'proud'); if (this.low && !this.train.includes('engine')) { e.pos.set(this.waiting, MAIN.y, MAIN.z); e.mood('hope'); } if (this.train.includes('engine')) e.mood('glad'); this.was = this.at(0); this.wire.set(this.train, this.plug, false); this.update(0);
    if (this.is('top') && !this.toyed) this.ride.arrive(false); this.stand();
  }
  /** The save knows where she stood, and the flags know where the place is now. When she closes the game between the two, the flags are right. */
  private stand(): void { const h = this.her, far = h.pos.x < -200; if (this.up && !far) { h.place([TOP.x + 1.0, 0, 3.0], 1); this.g.fox.follow(); } else if (!this.up && far) { h.place([...P.her], Math.PI); h.scarf.reset(); this.g.fox.follow(); } }
  /** After a reload in the middle of something: go on where it stopped. */
  async resume(): Promise<void> { this.stand(); if (this.toyed) { if (this.is('ring')) { audio.mood('ring'); this.ctx.cam.cut('crest'); await this.ctx.wait(1.6); await this.ctx.cam.play('main', 4.2); } void this.g.tell('d3.again'); return; } if (this.up) { if (this.is('far') && this.her.pos.x > TOP.x + 8.4) { await this.ctx.wait(3); await this.goodbye(); } return; } if (this.train.at(-1) === 'soup' && !this.is('alone')) await this.run(() => this.alone()); else if (whole(this.train) && !this.is('all')) await this.run(() => this.everybody()); else if (this.low && !this.is('all')) await this.run(() => this.after()); }

  // ───────────────────────────────────────────────────────── the fox

  /** What would help now: the next step to the one train that takes everybody. */
  private step(): (() => Promise<void>) | null {
    const t = this.train, w = wanted(t); if (this.ready) return () => this.depart(); if (this.is('alone') && !this.low) return () => this.turn(true);
    for (let i = 0; i + 1 < t.length; i++) if (wanted(t.slice(0, i + 1)) !== t[i + 1]) return () => this.uncouple();
    if (w === 'pudding' || (w === 'start' && this.plug !== 'ス')) { if (this.plug === 'ス') return () => this.come('pudding'); if (this.hand === 'ス') return () => this.screw(); return () => this.unscrew('ス'); }
    if (w === 'engine') return () => this.couple(); return w ? () => this.come(w) : null;
  }
  private hints(): void {
    const { g } = this, show = async (): Promise<void> => { const s = this.step(); if (s) await this.run(s); }, yard = (): boolean => !this.up && !this.toyed && !this.ride.on;
    const open = (): V3 => { const p = this.tail.pos; return [p.x, p.y, p.z]; }, next = (): V3 => { const w = wanted(this.train), c = w && w !== 'light' ? this.carOf(w) : this.cars.toilet; c.end(false, v2); return [v2.x, v2.y, v2.z]; };
    g.hint({ id: 'first', about: { verb: 'send a car', needs: 'ト at the end of ライト; the first sign of each car', kanji: '', funny: 'a door that opens on the wrong house' }, open: () => yard() && !this.is('night'), look: () => ({ at: open(), thing: 'last lamp of the first car' }), think: () => ({ a: open(), aName: 'last lamp', b: next(), bName: 'first lamp of the hut' }), show });
    g.hint({ id: 'middle', about: { verb: 'send a car', needs: 'the end of each word', kanji: '', funny: 'a wave of soup that freezes' }, open: () => yard() && this.is('night') && !this.is('alone'), look: () => ({ at: open(), thing: 'open end of the train' }), think: () => ({ a: open(), aName: 'last lamp of the train', b: next(), bName: 'lamp that looks just like it' }), show });
    g.names({ 'goal.3-d.c': () => ({ pos: this.engine.pos, lift: 1 }) }); // (the engine is what the line speaks of; the fox looks at the lever)
    g.hint({ id: 'lever', about: { verb: 'pull a lever', needs: '上 and 下 from the river', kanji: '上 and 下 on the lever', funny: 'an engine that looks behind itself' }, open: () => yard() && this.is('alone') && !this.low, look: () => ({ at: [P.lever[0], P.lever[1] + 0.8, P.lever[2]], thing: 'stone with a lever in it' }), think: () => ({ a: { pos: this.engine.pos, lift: 1 }, aName: 'small engine', b: [P.lever[0], P.lever[1] + 0.8, P.lever[2]], bName: 'stone with a lever' }), sign: () => '下', show });
    g.hint({ id: 'plug', about: { verb: 'take a lamp out of a word', needs: 'プリン + ス, ストップ - ス', kanji: '', funny: 'a picture of a pudding' }, open: () => yard() && this.low && this.plug !== 'ス', goal: () => (this.hand === 'ス' ? 'goal.3-d.e2' : this.is('seen') ? 'goal.3-d.e' : 'goal.3-d.d'), look: () => ({ at: { pos: this.cars.pudding.lamps[3].pos }, thing: this.hand === 'ス' ? 'place for one more lamp' : 'empty lamp behind the pudding' }), think: () => (this.hand === 'ス' ? null : { a: { pos: this.cars.pudding.lamps[3].pos }, aName: 'empty lamp', b: { pos: this.loose['ス'].pos }, bName: 'loose lamps on the post' }), show });
    g.hint({ id: 'start', about: { verb: 'send a car', needs: 'both ends of スタート', kanji: '', funny: 'an engine that hopes behind every car' }, open: () => yard() && this.low && this.plug === 'ス' && !this.is('all'), goal: () => (this.train.includes('pudding') ? 'goal.3-d.f' : 'goal.3-d.b'), look: () => ({ at: open(), thing: 'open end of the train' }), think: () => ({ a: open(), aName: 'last lamp of the train', b: next(), bName: 'lamp that looks just like it' }), show });
    g.hint({ id: 'go', about: { verb: 'start', needs: 'スタート', kanji: '', funny: '' }, open: () => yard() && this.is('all'), look: () => ({ at: { pos: this.cars.start.pos, lift: 2.4 }, thing: 'green lever' }), show });
  }
}
