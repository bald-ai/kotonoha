/**
 * II-1: what happens, state by state (docs/acts/act2.md §2). Every state is a save point: `place(n)` puts everything where it stands when
 * state n begins, `run(n)` plays it.
 *
 *   0 a haystack    1 木 "ki"    2 川 "ka-wa", the river    3 上 下    4 four passengers    5 the tour    6 わに    7 かめ め    8 it wakes    9 川上 川下
 */
import { Quaternion, Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { Courier, Frog, Gama, Kachi, Nagi, type FrogSign } from '../chars';
import type { Actor } from '../core/actor';
import { ease } from '../core/ease';
import { MOODS } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { Voice } from '../game/speech';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { curve, type V2, type V3 } from '../kit/geo';
import { loadFonts } from '../ui/fonts';
import { Boat, SEATS, type SeatId } from './a2s1.boat';
import { Crab, Crabs, Crocs, Door, Drops, Heron, Seaweed, Umbrellas, type UmbrellaAt } from './a2s1.cast';
import { Heard, type HeardSet } from './a2s1.heard';
import { buildLand, ISLETS, type Land } from './a2s1.land';
import { AT, DECK, ISLE, LAND, LOGS, QUEUE, SHOTS, STONES, WAY } from './a2s1.plan';
import { NightSky } from './a2s1.sky';
import { Bars, Crank, tinyBoard, Veil } from './a2s1.stuff';
import { BOARD, dome, SHELL, SIGN_PLATES, Turtle } from './a2s1.turtle';
import { Lagoon } from './a2s1.water';

/** Before the moon has come back, and after. */
export const NIGHT = { ...MOODS.moonNight, disc: 0, wet: 0.6, light: '#6480ae', shade: '#2a3d63', fog: '#8ea8cc', fogNear: 16, fogFar: 95, mist: 0.55, mistTop: 0.4, wind: 0.22, windYaw: 95, sunYaw: -118, sunPitch: 34, horizon: 0, paper: '#b7c3d6' };
/** The moon is back, and with it the white of everything that has no name yet. */
const MOONLIT = { light: '#93aed6', shade: '#374f7c', fog: '#a9c0dc', paper: '#f3f1ea' }, DAYLESS = { paper: '#fbf7ed' };
/** Beyond the pier there is nothing yet. */
const CLOSED = { ...DAYLESS, dusk: 0, fogNear: 3.4, fogFar: 40, mist: 1, mistTop: 11 }, OPEN = { paper: NIGHT.paper, dusk: 0.7, fogNear: NIGHT.fogNear, fogFar: NIGHT.fogFar, mist: NIGHT.mist, mistTop: NIGHT.mistTop };

type RiderId = 'frogs' | 'gama' | 'crab' | 'kachi';
interface Rider { id: RiderId; who: { a: Actor; seat: SeatId; at: V3; yaw: number }[]; in: boolean; want: boolean; busy: boolean; here: boolean }
const P2 = Math.PI / 2, v = new Vector3(), w3 = new Vector3(), q0 = new Quaternion(), q1 = new Quaternion(), P0: [number, number, number] = [0, 0, 0], Q0: [number, number, number, number] = [0, 0, 0, 1];
const turnBy = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Flow {
  g!: Stage; h!: Heard; sky!: NightSky; water!: Lagoon; land!: Land; boat!: Boat; turtle!: Turtle; crank!: Crank; bars!: Bars; veil!: Veil; tiny!: Mesh; umb!: Umbrellas; weed!: Seaweed; drops!: Drops; door!: Door;
  nagi!: Nagi; kachi!: Kachi; gama!: Gama; crab!: Crab; crabs!: Crabs; crocs!: Crocs; heron!: Heron; readonly frogs: Record<FrogSign, Frog> = {} as Record<FrogSign, Frog>;
  /** The first two words: き under the tree, かわ under the river. */ two!: HeardSet; four!: HeardSet; kame!: HeardSet;
  readonly riders = new Map<RiderId, Rider>();
  private say!: Voice; private chorus!: Voice; private toad!: Voice; private actorSays!: Voice; private bird!: Voice;
  private bellies!: InkGlyphs; private plates!: InkGlyphs;
  /** On the way somewhere: taps make it faster. */
  trip = false; haste = 1;
  /** Something is being shown: nothing can be used. */
  busy = true;
  private dt = 0; private t = 0; private wet = 0; private dripT = 0; private aboard = false; private plateK = 0;
  private readonly aim = new Vector3(); private readonly light = new Vector3(); private lightK = 0; private readonly light2 = new Vector3(); private light2K = 0; private readonly mouth = new Vector3();

  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as Courier; }

  // ═══════════════════════════════════════════════════════════════ building

  async build(): Promise<void> {
    const { ctx } = this, ch = (s: string) => ctx.ch(s);
    this.g = stage(ctx, { fox: 'bag', warm: 'きかわつにさめ上下木川月島山高大', sheets: 8, signs: 40 });
    await ctx.breathe(); this.sky = new NightSky(ctx, SHOTS.main); await ctx.breathe(); this.water = new Lagoon(ctx, ch('かわ'), ISLETS, SHOTS.main, this.sky.moonDir);
    await ctx.breathe(); this.land = await buildLand(ctx); await ctx.breathe();
    this.boat = new Boat(ctx, ch('かわ')); this.boat.moor(AT.boat, P2); await ctx.breathe();
    this.turtle = ctx.actor(new Turtle(ch('かめ')), ISLE.at, ISLE.yaw); this.turtle.nav = null; await ctx.breathe();
    this.crank = new Crank(ctx, ch('かわ')); this.tiny = tinyBoard(ctx, ch('かめ'), 0.75); await ctx.breathe(); this.bars = new Bars(ctx, ch('かわ')); this.veil = new Veil(ctx); this.drops = new Drops(ctx, this.water); await ctx.breathe();
    this.nagi = ctx.actor(new Nagi({ word: ch('かわ') }), [-2.1, 0.4, 9.2], P2); await ctx.breathe();
    for (const s of ['か', 'え', 'る'] as const) { this.frogs[s] = ctx.actor(new Frog(s, { word: ch('つき') }), [-20, DECK, 8], P2); await ctx.breathe(); }
    this.kachi = ctx.actor(new Kachi({ word: ch('かさ') }), [-20, DECK, 8], P2); await ctx.breathe();
    this.gama = ctx.actor(new Gama({ word: ch('にわ') }), [-20, DECK, 8], P2); await ctx.breathe();
    this.crab = ctx.actor(new Crab(ch('かに')), [0, -5, 0]); const c = this.land.crab, L = LAND.crab.at;
    this.crabs = ctx.actor(new Crabs(([[-1.75, 0.75, 0.35, 0.95], [1.62, 0.95, -0.4, 1.05], [-1.55, -0.35, 0.5, 0.8], [1.85, 0.1, -0.5, 0.8], [-1.05, 9, 0.1, 0.85], [0.0, 9, 0.0, 1.1], [0.95, 9, -0.15, 0.8]] as const).map(([x, z, yaw, s]) => (z > 5 ? [[LAND.crab.board[0] + x, LAND.crab.board[1] + 0.945, LAND.crab.board[2] + 0.02] as V3, yaw, s] as const : [[L[0] + x, c(L[0] + x, L[1] + z) - 0.02, L[1] + z] as V3, yaw, s] as const)), ch('かに')), [0, 0, 0]); await ctx.breathe();
    this.crocs = ctx.actor(new Crocs(LOGS.drift.map(([x, z, yaw]) => ({ x, z, yaw })), ch('わに')), [0, 0, 0]); this.crocs.water = this.water;
    this.heron = ctx.actor(new Heron(ch('かわ')), AT.heron, 0.6); this.door = ctx.actor(new Door(ch('き')), AT.nest, 0); await ctx.breathe();
    for (const a of [this.crab, this.crabs, this.crocs, this.heron, this.door, this.nagi]) a.nav = null;
    this.umb = ctx.actor(new Umbrellas(umbrellas(), ch('かさ')), [0, 0, 0]); this.umb.nav = null; this.weed = new Seaweed(ctx, 8); await ctx.breathe();

    for (const a of [this.turtle, this.crocs, this.crabs, this.heron, this.door, this.umb]) for (const p of a.puppets) p.shadow.removeFromParent();
    // the mirror: everything that stands in the water or close to it
    for (const m of this.land.solids) this.water.mirror(m);
    this.water.mirror(this.boat.hull); this.water.mirror(this.boat.cloth);
    for (const a of [this.turtle, this.nagi, this.kachi, this.gama, this.umb, this.crabs, this.heron, ...Object.values(this.frogs)] as Actor[]) for (const p of a.puppets) this.water.mirrorPuppet(p);
    await ctx.breathe();

    // the signs the frogs carry, and those that light up on the shell
    this.bellies = ink.signs(ctx, 4); for (const s of ['か', 'え', 'る'] as const) this.bellies.add(s, { position: [0, -50, 0], size: 0.3, style: 'ink', wet: 0 });
    this.bellies.add('島', { position: [0, -50, 0], size: 0.6, style: 'ink', wet: 0 });
    this.plates = ink.signs(ctx, 8, { glow: true }); for (const s of ['き', 'か', 'わ', 'つ', 'に', 'さ', 'め']) this.plates.add(s, { position: [0, -50, 0], size: 0.9, style: 'paint', color: [1, 0.86, 0.5], opacity: 0 });

    { const s = ctx.geo(88); s.group(() => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.3; s.tube([[0, 0.05, 0], [Math.cos(a) * 0.24, 0.06, Math.sin(a) * 0.24], [Math.cos(a) * 0.46, 0.02, Math.sin(a) * 0.46]], (t) => 0.11 * (1 - t * 0.72), { sides: 7 }); } s.sphere(0.14, { seg: 9 }).scale(1, 0.6, 1).move(0, 0.05, 0); }, { color: '#e67c35', kind: 'cloth', word: 63, oneId: true }); this.star = ctx.prop(s, { shadow: false }); this.star.visible = false; }
    this.passengers(); this.choir.push(this.frogs['か'], this.frogs['え'], this.frogs['る']); this.wetOne = this.riders.get('kachi')!; this.words(); this.signs(); this.things(); this.help();
    ctx.nav.area([[-15, 7.95], [-3.4, 7.95], [-3.4, 9.75], [-15, 9.75]], DECK); ctx.nav.area([[-19, 4.6], [-12.2, 6.4], [-12.4, 7.2], [-12.45, 8.3], [-19, 9.4]], DECK); /* (the bank goes right up to the boards: with a notch there she got stuck in it) */
    const s = this.g, at = (a: Actor, lift: number) => ({ pos: a.pos, lift });
    this.say = s.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: at(this.nagi, 1.75), beat: (_n, sign) => this.tapped(sign) });
    this.chorus = s.speaker({ id: 'frogs', name: 'the three frogs', folk: 'river', at: at(this.frogs['え'], 1.3), pitch: 5, beat: (_n, sign) => { const f = this.frogs[sign as FrogSign]; if (f) { void f.play('sing'); this.water.ring(f.pos.x, f.pos.z + 1.2, 0.6); } } });
    this.toad = s.speaker({ id: 'gama', name: 'Gama', folk: 'river', at: at(this.gama, 1.1), pitch: -5 }); this.actorSays = s.speaker({ id: 'kachi', name: 'Kachi', folk: 'river', at: at(this.kachi, 1.75), pitch: 2 });
    this.bird = s.speaker({ id: 'bird', name: 'somebody behind a small door', folk: 'river', at: [AT.nest[0], AT.nest[1] + 0.8, AT.nest[2]], pitch: 9 });
    ctx.onUpdate((dt) => this.update(dt));
    this.hooks();
    await this.h.ready(loadFonts());
  }

  private readonly far: { opacity(k: number): void }[] = [];
  /** What stands behind the mist: 0 nothing yet, 1 all of it. */
  private unveil(k: number): void { for (const id of ['moon', 'garden', 'crab', 'raft', 'wani', 'kame', 'me']) this.h.show(this.h.boards.get(id)!, k); for (const s of this.far) s.opacity(k); for (const m of this.land.beyond) m.visible = k > 0.4; }

  private passengers(): void {
    const f = QUEUE.frogs, add = (id: RiderId, who: Rider['who']) => this.riders.set(id, { id, who, in: false, want: false, busy: false, here: false });
    add('frogs', [{ a: this.frogs['か'], seat: 'ka', at: [f[0] - 0.82, f[1], f[2] + 0.05], yaw: 0.25 }, { a: this.frogs['え'], seat: 'eh', at: [f[0] + 0.02, f[1], f[2] - 0.12], yaw: 0.0 }, { a: this.frogs['る'], seat: 'ru', at: [f[0] + 0.62, f[1], f[2] + 0.10], yaw: -0.2 }]);
    add('gama', [{ a: this.gama, seat: 'gama', at: QUEUE.gama, yaw: 0.15 }]); add('kachi', [{ a: this.kachi, seat: 'kachi', at: QUEUE.kachi, yaw: 0.45 }]);
    add('crab', [{ a: this.crab, seat: 'crab', at: QUEUE.crab, yaw: 0.15 }]);
    this.weed.wear(this.nagi, 1.42, 1.1); this.weed.wear(this.kachi, 1.72, 1.25); this.weed.wear(this.gama, 0.62, 1.15); this.weed.wear(this.frogs['か'], 0.40, 1.15); this.weed.wear(this.frogs['え'], 0.60, 1.0); this.weed.wear(this.frogs['る'], 0.88, 0.85); this.weed.wear(this.crab, 0.36, 0.7);
  }

  /** Strings of light, and the boards they can hang on. */
  private words(): void {
    const h = (this.h = new Heard(this.ctx, this.g, { water: this.water, signs: 40 })), st = STONES, open = () => this.after(3), near = (a: Actor, y: number, x = 0): (() => V3) => { const o: [number, number, number] = [0, 0, 0]; return () => { o[0] = a.pos.x + x; o[1] = a.pos.y + y; o[2] = a.pos.z + 0.1; return o; }; };
    h.board({ id: 'ki', text: 'き', at: st.ki.board, size: st.ki.size, thing: 'board under the tree stone' }); h.board({ id: 'kawa', text: 'かわ', at: st.kawa.board, size: st.kawa.size, thing: 'board at the river stone', quiet: () => this.passed >= 4 });
    for (const [id, l] of Object.entries(LAND)) h.board({ id, text: l.word, at: l.board, size: l.sign, light: l.light, thing: { moon: 'board on the moon rock', garden: 'board with the red gate behind it', crab: 'board on the slate rock', raft: 'board on the raft', wani: 'board by the four logs' }[id as keyof typeof LAND], ...(id === 'wani' ? { tap: () => this.bow() } : {}) });
    h.board({ id: 'kame', text: 'かめ', at: [0, 3, 0], size: BOARD.size, light: 0.88, thing: 'board on the island' }); h.board({ id: 'me', text: 'め', at: AT.me, size: 0.75, thing: 'tiny board at the big rock' });
    h.board({ id: 'stand', text: 'かさ', at: AT.standBoard, size: 0.62, hang: false }); h.board({ id: 'door', text: 'きつつき', at: [AT.nest[0], AT.nest[1] - 0.50, AT.nest[2] + 0.02], size: 0.42, light: 0.92, hang: false, pale: true });
    // who says what, and where the string waits
    h.word({ id: 'ki', text: 'き', at: () => this.floating(), thing: 'light with a sound on it', when: () => this.lightK > 0, say: () => this.point(AT.willow, 2.2, 'pole'), size: 0.72 });
    h.word({ id: 'kawa', text: 'かわ', at: () => { KAWA_AT[0] = this.light2.x; KAWA_AT[1] = this.light2.y + 0.03 * Math.sin(this.t * 2 + 1); KAWA_AT[2] = this.light2.z; return KAWA_AT; }, thing: 'two lights over the river', when: () => this.light2K > 0, say: () => this.point([-3.4, 0.05, 6.9], 0, 'pole'), size: 0.72 });
    this.ctx.interact({ id: 'board:me:eye', at: [AT.head[0] + 0.3, 1.4, AT.head[2] + 0.7], r: 0.85, remote: true, priority: 0.22, when: () => this.state === 7 && !this.busy && this.h.held?.def.id === 'me', use: () => { const w = this.h.held; if (w) this.h.hang(w, this.h.boards.get('me')!); } }); // Nagi points at the eye: who brings the light there has understood it
    const F = this.frogs, on = (id: RiderId) => () => this.riders.get(id)!.here;
    h.word({ id: 'frogs', text: 'つき', at: near(F['え'], 1.72), who: near(F['え'], 0.5), r: 1.25, thing: 'three frogs', when: on('frogs'), say: () => { this.point([-7.4, 5, -13], 3, 'pole'); for (const f of Object.values(F)) f.settle('moon'); } });
    h.word({ id: 'gama', text: 'にわ', at: near(this.gama, 1.16, 0.04), who: near(this.gama, 0.35), r: 0.95, thing: 'fat frog with the watering can', when: on('gama'), say: () => { void this.gama.play('ribbon'); } });
    h.word({ id: 'crab', text: 'かに', at: near(this.crab, 0.92), who: near(this.crab, 0.2), r: 0.75, thing: 'crab on the little roof', when: on('crab'), say: () => { this.crab.claws = 1; this.ctx.after(1.2, () => { this.crab.claws = 0; }); } });
    h.word({ id: 'kachi', text: 'かさ', at: near(this.kachi, 2.25, 0.22), who: near(this.kachi, 0.9), r: 1.05, thing: 'wet frog with the cupboard', when: on('kachi'), say: () => { void this.kachi.play('scratch'); this.kachi.lookAt([AT.stand[0], 1, AT.stand[2]]); },
      twin: () => { const { ctx, kachi } = this, b = LAND.raft.board; void kachi.play('shake'); ctx.after(0.7, () => { kachi.lookAt(b); void this.actorSays.say('n.kasa', { now: true }); ctx.app.lens.look(b, 1.9, 1.3); }); } }); // this one is empty, and out there is another board with his word on it
    h.word({ id: 'kame', text: 'かめ', at: () => this.floating(), thing: 'two lights over the island', when: () => this.lightK > 0, say: () => this.point([0.9, 0.75, -0.9], 0, 'pole') });
    h.word({ id: 'me', text: 'め', at: () => { ME_AT[1] = 2.55 + 0.05 * Math.sin(this.t * 1.7); return ME_AT; }, r: 0.7, thing: 'light over the big rock', when: () => this.meK > 0, say: () => this.point([AT.head[0] + 0.3, 1.5, AT.head[2] + 0.7], 0, 'pole') });
    // both words are in the air before she hangs anything, and both old stones stand there: one light for every sound, or look where the pole pointed
    this.two = h.set({ id: 'two', long: true, words: ['ki', 'kawa'], boards: ['ki', 'kawa'], is: { ki: 'ki', kawa: 'kawa' }, judge: 'now', when: () => this.state === 1 && !this.busy, hung: (id, to) => { this.hangs(id, id === to); }, right: () => this.both() });
    this.four = h.set({ id: 'four', long: true, words: ['frogs', 'gama', 'crab', 'kachi'], boards: ['moon', 'garden', 'crab', 'raft', 'wani', 'kame'], is: { frogs: 'moon', gama: 'garden', crab: 'crab', kachi: 'raft' }, when: () => this.state === 4 && !this.busy,
      hung: (id, b) => { const r = this.riders.get(id as RiderId)!; r.want = true; for (const q of r.who) q.a.lookAt(h.boards.get(b)!.def.at); this.sync(r); }, taken: (id) => { const r = this.riders.get(id as RiderId)!; r.want = false; for (const q of r.who) q.a.lookAt(null); this.sync(r); }, wrong: (n, drop) => this.lost(n, drop as RiderId | null), right: () => this.run(5) });
    this.kame = h.set({ id: 'kame', long: true, words: ['kame', 'me'], boards: ['kame', 'me'], is: { kame: 'kame', me: 'me' }, judge: 'now', when: () => this.state === 7 && !this.busy,
      hung: (id) => { if (id === 'me') { this.turtle.lid = 0.12; audio.sfx('thud', { gain: 0.5 }); this.ctx.after(0.35, () => { if (this.state === 7) this.turtle.lid = 0; }); } }, right: () => this.eye() });
    void open;
  }

  private signs(): void {
    const s = this.g, k = STONES.ki.stone, w = STONES.kawa.stone, m = LAND.moon.at; void m;
    s.sign({ id: 'stone.ki', text: '木', at: [k[0] - 0.02, k[1] + 1.12, k[2] + 0.40], size: 0.82, style: 'paint', color: '#efe6cf', where: 'river stone 木' }); s.sign({ id: 'stone.kawa', text: '川', at: [w[0] + 0.02, w[1] + 1.08, w[2] + 0.38], size: 0.78, style: 'paint', color: '#efe6cf', where: 'river stone 川' });
    this.far.push(s.sign({ id: 'stone.tsuki', text: '月', at: [AT.tsuki[0] - 0.02, this.land.moon(AT.tsuki[0], AT.tsuki[2]) + 1.50, AT.tsuki[2] + 0.48], size: 0.98, style: 'paint', color: '#efe6cf', where: 'river stone 月', notice: 60, when: () => this.after(3) }));
    this.far.push(s.sign({ id: 'up', text: '川上', at: [AT.up[0], AT.up[1] + 1.9, AT.up[2] + 0.62], size: 1.12, vertical: true, style: 'paint', color: '#efe6cf', where: 'river stone 川上', notice: 60, when: () => this.after(3) })); s.sign({ id: 'down', text: '川下', at: [AT.down[0] - 0.01, AT.down[1] + 0.86, AT.down[2] + 0.33], size: 0.56, vertical: true, style: 'paint', color: '#efe6cf', where: 'river stone 川下', notice: 90, when: () => this.after(3) });
    s.sign({ id: 'isle', text: '島', at: v3ish(ISLE.at), size: 0.6, drawn: false, touch: false, notice: 60, where: 'old stone on the island', when: () => this.after(3) && this.state < 8 });
    this.ctx.interact({ id: 'isle', at: { pos: this.isleAt }, lift: 0, r: 0.75, remote: true, priority: 0.05, sign: '島', when: () => !this.busy && !this.trip && this.state >= 3 && this.state < 8, use: async () => { audio.sfx('tok'); this.g.confirm('島', 'old stone on the island', { at: [this.isleAt.x + 1.5, this.isleAt.y + 0.5, this.isleAt.z] }); if (++this.knocks % 3 === 0) await this.knocksBack(); else void this.her.play('nod'); } });
    const [cx, cy, cz] = AT.crank; for (const [id, c, h] of [['crank.up', '上', 1.33], ['crank.down', '下', 0.27]] as const) s.sign({ id, text: c, at: [cx, cy + h, cz + 0.150], size: 0.42, style: 'paint', color: '#efe6cf', where: 'stone with a lever' });
  }

  /** Everything else that answers a tap. */
  private things(): void {
    const { ctx } = this, can = (a: number, b: number) => () => !this.busy && !this.trip && this.state >= a && this.state <= b;
    ctx.interact({ id: 'crank', at: this.crank, lift: 0, r: 0.8, stand: [-4.75, 9.1], priority: 0.05, when: can(3, 4), use: () => this.turnCrank() });
    ctx.interact({ id: 'nagi', at: this.nagi, lift: 1.0, r: 0.85, remote: true, priority: -0.1, when: can(0, 9), use: () => this.greet() });
    ctx.interact({ id: 'bag', at: ctx.player, lift: 0.45, r: 0.42, remote: true, priority: 0.12, when: () => !this.busy && !this.trip && this.state >= 1 && !this.g.is('bag'), use: () => this.bag() });                   // once; from then on a click there calls the fox, as everywhere
    for (const [i, p] of AT.posts.entries()) ctx.interact({ id: `post${i}`, at: [p[0], 2.4, p[2]], r: 1.5, remote: true, priority: -0.2, when: can(3, 9), use: () => this.bridge() });
    ctx.interact({ id: 'logs', at: { pos: new Vector3(-6.2, 0.4, -2.8) }, lift: 0, r: 2.6, remote: true, when: () => this.state === 6 && (!this.busy || this.bowing), use: () => { void this.bow(); } }); // (it must not wait for the end: the next click is the next bow)
    ctx.interact({ id: 'heron', at: this.heron, lift: 0.9, r: 0.6, remote: true, priority: -0.1, when: can(3, 9), use: async () => { this.heron.pose = 'tuck'; audio.sfx('crow', { gain: 0.3, pitch: -4 }); await ctx.wait(1.6); this.heron.pose = 'stand'; } });
    // the island with the open eye: it blinks, very slowly, and something in there hums
    ctx.interact({ id: 'kame.up', at: [ISLE.at[0], 4.4, ISLE.at[2]], r: 3.4, remote: true, quiet: true, priority: -0.3, when: can(9, 9), use: async () => { const t = this.turtle; audio.sfx('purr', { pitch: -14 }); t.tilt = 0.14; t.lid = 0.1; await ctx.wait(0.8); t.lid = 1; await ctx.wait(0.5); t.tilt = 0; } });
    ctx.interact({ id: 'way.up', at: [AT.up[0], 2.0, AT.up[2]], r: 1.7, remote: true, priority: 0.3, sign: '川上', when: can(9, 9), use: () => this.upstream() });
    ctx.interact({ id: 'way.down', at: [AT.down[0], 0.85, AT.down[2]], r: 1.0, remote: true, priority: 0.3, sign: '川下', when: can(9, 9), use: () => this.downstream() });
  }
  private help(): void {
    const { g, h } = this, at = (p: V3) => p, word = (id: string) => h.words.get(id)!, hook = (id: string): V3 => { const b = h.boards.get(id)!; return [b.pos.x, b.pos.y - b.size * 0.8, b.pos.z + 0.2]; };
    const show = (id: string, b: string) => async () => { const W = word(id); if (W.board === h.boards.get(b)) return; W.def.say?.(); h.speak(W); await this.ctx.wait(0.6); h.hang(W, h.boards.get(b)!); };
    const hear = (id: 'ki' | 'kawa', sign: string, when: () => boolean) => g.hint({ id, open: () => this.state === 1 && !this.busy && (id === 'ki' ? this.lightK : this.light2K) > 0 && word(id).board !== h.boards.get(id) && when(), look: () => ({ at: { pos: word(id).pos }, thing: word(id).def.thing }), think: () => ({ a: { pos: word(id).pos }, aName: word(id).def.thing, b: hook(id), bName: 'hook under the board' }), show: show(id, id), about: { verb: 'hang a heard word', needs: [sign], kanji: sign, funny: id === 'ki' ? 'one light on two hooks: it squeaks' : 'two lights on one hook: one of them falls into the river' } as never });
    hear('ki', '木', () => true); hear('kawa', '川', () => word('ki').board === h.boards.get('ki'));
    g.hint({ id: 'crank', open: () => this.state === 3 && !this.busy, look: () => ({ at: { pos: this.crank.pos }, thing: 'stone with a handle' }), think: () => ({ a: { pos: this.boat.pos }, aName: 'boat that does not move', b: { pos: this.crank.pos }, bName: 'stone at the end of its rope' }), show: () => this.turnCrank(), about: { verb: 'turn a crank', needs: ['上', '下'], kanji: '上', funny: 'splash: Nagi is wet' } as never });
    const next = (): RiderId | null => (['gama', 'crab', 'frogs', 'kachi'] as const).find((id) => this.four.boardOf(id) !== this.four.def.is[id]) ?? null;
    g.hint({ id: 'four', open: () => this.state === 4 && !this.busy && this.riders.get('kachi')!.here, look: () => ({ at: at(LAND.garden.board), thing: 'board with the small gate behind it' }), think: () => ({ a: at(AT.standBoard), aName: 'empty umbrella stand', b: at(LAND.raft.board), bName: 'raft on the water' }),
      show: async () => { const id = next(); if (id) await show(id, this.four.def.is[id])(); }, about: { verb: 'hang a heard word', needs: ['か', 'わ', 'き'], kanji: '月', funny: 'seaweed hats, a heron at the oar' } as never });
    g.hint({ id: 'wani', open: () => this.state === 6 && !this.busy, look: () => ({ at: [-6.2, 0.4, -2.8], thing: 'four logs' }), think: () => ({ a: at(LAND.wani.board), aName: 'board beside the water', b: [-6.2, 0.4, -2.8], bName: 'logs that swim by themselves' }), show: () => this.bow(), about: { verb: 'read a word', needs: ['わ', 'に'], kanji: null, funny: null } as never });
    g.hint({ id: 'kame', open: () => this.state === 7 && !this.busy && !this.kame.done, look: () => ({ at: at(AT.head), thing: 'big rock' }), think: () => ({ a: at(AT.me), aName: 'tiny board', b: hook('kame'), bName: 'board on the island' }), show: async () => { if (!word('kame').board) await show('kame', 'kame')(); else await show('me', 'me')(); }, about: { verb: 'hang a heard word', needs: ['か'], kanji: '島', funny: 'the boulder twitches' } as never });
    g.hint({ id: 'way', open: () => this.state === 9 && !this.busy, look: () => ({ at: [4.6, 4, -40], thing: 'mountain' }), think: () => ({ a: [4.6, 4, -40], aName: 'mountain', b: at(AT.up), bName: 'old stone in the water' }), show: () => this.upstream(), about: { verb: 'choose a way', needs: ['川', '上', '下'], kanji: '上', funny: 'home again, with a starfish' } as never });
  }
  private hooks(): void {
    const { ctx } = this, app = ctx.app;
    this.door.onPeck = (left) => audio.sfx('tok', { gain: 0.75, pitch: left === 3 || left === 0 ? 6 : 1, pan: -0.35 });          // き つ つ き: high, low, low, high
    this.nagi.onStroke = (part) => { if (this.boat.moving || this.turtle.swim > 0.5) { ctx.cam.project(this.nagi.pos.x, 1, this.nagi.pos.z, SCR); audio.sfx('row', { gain: part ? 0.24 : 0.42, pan: Math.max(-0.8, Math.min(0.8, (SCR.x / app.width) * 2 - 1)) }); } };
    ctx.on('scene:leave', () => this.air(0, 1));                                                                        // or the river would follow her to the next place
    listen(this);
  }
  /** A tap while the ferry is on its way hurries Nagi; a tap on nothing puts the string back. */
  clicked(i: unknown): boolean {
    if (this.atDoor) return true; // she knocks: that hurries nobody
    if (this.trip) { this.haste = 3; this.boat.haste = 3; audio.sfx('pole', { gain: 0.5 }); this.ctx.after(1.4, () => { this.haste = 1; this.boat.haste = 1; }); return true; }
    if (!i && (this.h.held || this.h.wants)) { this.h.release(); this.h.wants = null; } return false;
  }

  // ═══════════════════════════════════════════════════════════════ where we are

  get state(): number {
    const g = this.g; if (!g.is('woke')) return 0; if (!this.two.done && !this.ctx.named('かわ')) return 1; if (!g.is('up')) return 3; if (!this.four.done) return 4;
    if (!g.is('tour')) return 5; if (!g.is('wani')) return 6; if (!this.kame.done || !g.is('eye')) return 7; return g.is('risen') ? 9 : 8;
  }
  /** Is state n over? */
  after(n: number): boolean { return this.state > n || (this.state === n && this.passed >= n); }
  private passed = 0;

  /** Everything as it stands when state n begins. */
  place(n: number): void {
    const { ctx, nagi, boat, sky, water, turtle } = this, her = this.her, wet = n >= 3;
    for (const [w, i] of WORDS) if (n > i && !ctx.named(w)) { ctx.flags.set(`named.${ctx.id}.${w}`, true); ctx.reveal.set(ctx.ch(w), 1); }       // she left in the middle of a flood
    sky.night = wet ? 1 : 0; water.speed = wet ? 1 : 0; ctx.mood.set({ ...NIGHT, ...(wet ? OPEN : CLOSED), ...(n >= 6 ? MOONLIT : {}) }); water.mist = 1; sky.mist = wet ? 1 : 2; this.unveil(wet ? 1 : 0);
    this.crocs.visible = this.crabs.visible = wet;                                       // dark eyes would look through the mist
    sky.moon = water.moon = n >= 6 ? 1 : 0; this.lightK = this.light2K = 0; this.meK = 0; this.passed = n >= 3 ? n : 0;
    audio.layers(n >= 6 ? 6 : n >= 4 ? 2 : n >= 3 ? 1 : 0, 6); this.air(n);
    boat.carrier = null; boat.sail(0); boat.moor(AT.boat, P2); boat.seat(nagi, 'stern'); nagi.staff = 'hands'; nagi.settle(n === 0 ? 'nap' : 'ride'); if (n === 0) { nagi.staff = 'stuck'; nagi.stick = [-0.40, 0.02, -0.15]; } nagi.aim = this.aim; nagi.fury = nagi.hush = 0; nagi.tempo = 1;
    this.crank.set(n >= 4 ? 1 : 0); this.crank.rope.visible = n <= 3; this.crank.rope.slack = 0.8;
    for (const r of this.riders.values()) { r.in = r.want = r.busy = false; r.here = false; for (const q of r.who) { q.a.nav = null; q.a.lookAt(null); this.boat.unseat(q.seat); q.a.place([-21, DECK, 8.6], P2); } }
    this.boat.unseat('her'); this.boat.unseat('bow'); this.boat.unseat('heron'); this.boat.unseat('floor');
    this.umb.open.fill(0); this.brolly = this.g.num('splash') >= 5; if (this.brolly) this.umb.open[13] = 1; this.crabs.cheer = 0; this.crocs.awake = this.crocs.up = this.crocs.bow = 0; LOGS.drift.forEach(([x, z, yaw], i) => Object.assign(this.crocs.to[i], { x, z, yaw })); this.door.open = 0; this.weed.k = 0;
    this.heron.place(AT.heron, 0.6); this.heron.pose = 'stand'; this.kachi.side = 1; this.kachi.settle('longing'); for (const f of Object.values(this.frogs)) f.settle('stand');
    turtle.place(ISLE.at, ISLE.yaw); turtle.set({ lid: 0, rise: 0, neck: 0, swim: 0, stone: 0, birds: 0 }); this.tiny.visible = true;
    if (n >= 4) { const c = this.riders.get('crab')!; c.here = n > 4 || ctx.flags.is(`${ctx.id}.queue`); if (!c.here) { this.crab.place([0, -9, 0]); } }
    if (n === 4 && ctx.flags.is(`${ctx.id}.queue`)) for (const r of this.riders.values()) this.waiting(r, !!this.four.boardOf(r.id));
    if (n === 5) for (const r of this.riders.values()) this.waiting(r, true);
    if (n >= 6) {
      for (const r of this.riders.values()) for (const [i, q] of r.who.entries()) { const [p, yaw] = this.home(r.id, i); q.a.place(p, yaw); }
      this.umb.open.fill(1); this.crabs.cheer = 0; this.kachi.settle('stand'); this.crocs.awake = n >= 7 ? 1 : 0; this.crocs.up = n >= 7 ? 1 : 0.25; (n >= 7 ? LOGS.aside : LOGS.bar).forEach(([x, z, yaw], i) => Object.assign(this.crocs.to[i], { x, z, yaw }));
      const at = n === 6 ? WAY.wani[2] : WAY.kame[5]; boat.moor([at[0], 0, at[1]], n === 6 ? 0.12 : 2.02); this.take();
    }
    if (n >= 8) turtle.set({ lid: 1 });
    if (n >= 9) { turtle.set({ lid: 1, rise: 1, neck: 1, swim: 0, stone: 1, birds: 1 }); this.ride(); this.plateK = 1; this.tiny.visible = false; this.h.show(this.h.boards.get('me')!, 0); water.islet(1, 0, 90, 0.1, 0.1); } else { this.plateK = 0; water.islet(1, ISLETS[1].x, ISLETS[1].z, ISLETS[1].rx, ISLETS[1].rz); }
    this.veil.k = 1; this.veil.snap(); this.umb.snap(); this.crocs.snap(); this.door.snap(); turtle.update(0); this.boards();
    if (n < 6) { ctx.app.rooted = false; this.aboard = false; her.settle('stand'); }
    ctx.cam.cut(n <= 2 ? 'pier' : n === 6 ? 'wani' : n === 7 ? 'kame' : n === 8 ? 'eye' : 'main');
    this.h.refresh(true);
  }
  /** What can be heard around her: nothing until the river runs; then water and a cricket or two; and when the moon is back, the whole shore. */
  private air(n: number, sec = 3): void { audio.loop('river', n >= 3 ? 0.34 : 0, sec); audio.loop('crickets', n >= 6 ? 0.30 : n >= 3 ? 0.14 : 0, sec); audio.loop('frogs', n >= 6 ? 0.14 : 0, sec); }
  /** Where everybody stays after the tour. */
  private home(id: RiderId, i: number): readonly [V3, number] {
    if (id === 'kachi') return [[LAND.raft.at[0] - 1.45, 0.30, LAND.raft.at[1] + 0.65], 0.1]; if (id === 'crab') return [[LAND.crab.at[0] - 0.15, this.land.crab(LAND.crab.at[0] - 0.15, 1.15) + 0.02, 1.15], 0.1];
    if (id === 'gama') return [[13.1, this.land.garden(13.1, -11.9), -11.9], 0.1];
    const p = ([[-7.55, -11.75], [-6.35, -11.55], [-5.35, -11.95]] as const)[i]; return [[p[0], this.land.moon(p[0], p[1]) + 0.02, p[1]], [0.25, 0.05, -0.2][i]];
  }
  private waiting(r: Rider, aboard: boolean): void { r.here = true; r.in = r.want = aboard; for (const q of r.who) { if (aboard) { this.boat.seat(q.a, q.seat); this.sits(q.a); } else q.a.place(q.at, q.yaw); } if (r.id === 'crab' && !aboard) this.crab.pos.set(...r.who[0].at); }
  private sits(a: Actor): void { if (a === this.kachi || a === this.gama) (a as Kachi).settle('sit'); else if (a instanceof Frog) a.settle('stand'); }

  /** Tests and pictures: go straight to the beginning of state n. */
  jump(n: number): void {
    const f = this.ctx.flags, id = this.ctx.id, done = (h: HeardSet, on: boolean) => { if (on) h.finish(); else { h.rules.save.done = h.rules.save.told = false; h.rules.save.on = {}; } for (const w of h.def.words) { const W = this.h.words.get(w)!; if (W.board) W.board.word = null; W.board = on ? this.h.boards.get(h.def.is[w])! : null; if (W.board) W.board.word = W; } };
    for (const [i, m] of [[0, 'woke'], [3, 'up'], [5, 'tour'], [6, 'wani'], [7, 'eye'], [8, 'risen']] as const) f.set(`${id}.${m}`, n > i); f.set(`${id}.queue`, n > 4); done(this.two, n > 2); done(this.four, n > 4); done(this.kame, n > 7);
    for (const [w, i] of WORDS) { f.set(`named.${id}.${w}`, n > i); this.ctx.reveal.set(this.ctx.ch(w), n > i ? 1 : 0); }
    this.ctx.script.clear(); game.lex.confirm(['き', 'か', 'わ', 'に', 'つ', 'さ', 'め'].slice(0, n > 7 ? 7 : n > 4 ? 6 : n > 2 ? 3 : n > 1 ? 1 : 0), 'jump'); this.busy = true; this.trip = false; this.place(n); void this.run(n);
  }
  async run(n: number): Promise<void> {
    switch (n) { case 0: return this.haystack(); case 1: case 2: return this.showTree(); case 3: return this.stuck(); case 4: return this.queue(); case 5: return this.tour(); case 6: return this.logs(); case 7: return this.kame.done ? this.eye() : this.knock(); case 8: return this.wakes(); default: return this.fork(); }
  }
  async start(): Promise<void> {
    const n = this.state; this.busy = true; this.place(n); this.her.nose = n >= 1 ? 0.6 : 1;
    if (n > 0 || this.ctx.behind) await this.ctx.opened; await this.run(n);
  }

  // ═══════════════════════════════════════════════════════════════ small helpers

  /** Waits like the water does: tapping hurries it. */
  private rest(sec: number): Promise<void> { let left = sec; return this.ctx.until(() => (left -= this.dt * (this.trip ? this.haste : 1)) <= 0); }
  private readonly hover: [number, number, number] = [0, 0, 0];
  private floating(): V3 { const k = this.lightK, s = Math.sin(this.t * 2.2), P0 = this.hover; P0[0] = this.light.x + (this.state === 1 ? Math.max(0, Math.sin(this.t * 2.4)) * -0.16 * k : 0); P0[1] = this.light.y + s * 0.03; P0[2] = this.light.z; return P0; }
  private meK = 0;
  /** Nagi points the pole at something and says it again. */
  private point(p: V3, up: number, pose: 'pole' | 'ride'): void { this.aim.set(p[0], p[1] + up, p[2]); this.nagi.settle(pose); const n = this.nagi; this.ctx.after(0.05, () => { void n.play('tap'); }); this.ctx.after(3.2, () => { if (n.base === 'pole' && !this.busy) n.settle('ride'); }); }
  /** A sound was heard: the pole taps, a ring opens on the water. */
  private tapped(sign: string): void { void sign; const n = this.nagi; if (n.base === 'pole') { void n.play('tap'); audio.sfx(this.water.speed > 0 ? 'pole' : 'knock', { gain: 0.7 }); } else audio.sfx('pole', { gain: 0.35 }); this.water.ring(n.pos.x + 0.6, n.pos.z + 1.5, 0.7); }
  private async hop(a: Actor, to: (o: Vector3) => void, sec: number, h: number, yaw?: () => number): Promise<void> {
    a.stop(); a.nav = null; const x = a.pos.x, y = a.pos.y, z = a.pos.z, y0 = a.yaw, p = new Vector3();
    await this.ctx.tween(sec, (k) => { to(p); a.pos.set(x + (p.x - x) * k, y + (p.y - y) * k + Math.sin(k * Math.PI) * h, z + (p.z - z) * k); if (yaw) a.yaw = y0 + turnBy(y0, yaw()) * k; }, ease.linear);
  }
  private sync(r: Rider): void { if (r.busy || r.in === r.want) return; r.busy = true; void (async () => { while (r.in !== r.want) { const inn = r.want; await (inn ? this.board(r) : this.leave(r)); r.in = inn; } r.busy = false; })(); }
  private async board(r: Rider): Promise<void> {
    await Promise.all(r.who.map(async (q, i) => { await this.ctx.wait(i * 0.13); const s = SEATS[q.seat]; await this.hop(q.a, (o) => this.boat.point(s.at[0], s.at[1], s.at[2], o), 0.62, 0.95, () => this.boat.yaw + s.yaw); this.boat.seat(q.a, q.seat); this.sits(q.a); this.boat.bump(0.05 * (i % 2 ? -1 : 1), q.a === this.gama ? 0.22 : 0.08); audio.sfx(q.a === this.gama ? 'thud' : 'step', { on: 'wood', gain: 0.6 }); this.water.ring(this.boat.pos.x, this.boat.pos.z + 1.3, 0.5); }));
  }
  private async leave(r: Rider): Promise<void> {
    await Promise.all(r.who.map(async (q, i) => { await this.ctx.wait(i * 0.12); this.boat.unseat(q.seat); (q.a as Kachi).settle?.(q.a === this.kachi ? 'longing' : 'stand'); await this.hop(q.a, (o) => { o.set(...q.at); }, 0.62, 0.95, () => q.yaw); audio.sfx('step', { on: 'wood', gain: 0.5 }); }));
  }
  /** She is on board from now on. */
  private take(): void { const { her } = this; this.aboard = true; this.ctx.app.rooted = true; her.stop(); her.steer(0, 0); this.boat.seat(her, 'her'); her.settle('sit'); }
  private async climb(): Promise<void> { const { her } = this; if (this.aboard) return; this.ctx.app.rooted = true; her.stop(); her.steer(0, 0); if (her.pos.x < -4.2 || her.pos.z < 7.5) { her.nav = this.ctx.nav; await Promise.race([her.walkTo([-3.9, 9.2], { speed: 5 }), this.ctx.wait(3)]); } const s = SEATS.her; await this.hop(her, (o) => this.boat.point(s.at[0], s.at[1], s.at[2], o), 0.6, 0.8, () => this.boat.yaw); this.take(); this.boat.bump(0.05, 0.08); audio.sfx('step', { on: 'wood' }); }
  /** She changes her place on board. */
  private async shift(to: 'her' | 'bow'): Promise<void> { const { her } = this, s = SEATS[to]; this.boat.unseat(to === 'her' ? 'bow' : 'her'); her.settle('stand'); await this.hop(her, (o) => this.boat.point(s.at[0], s.at[1], s.at[2], o), 0.55, 0.75, () => this.boat.yaw + s.yaw); this.boat.seat(her, to); if (to === 'her') her.settle('sit'); this.boat.bump(0.03, 0.06); audio.sfx('step', { on: 'wood', gain: 0.6 }); }
  private async sail(way: readonly V2[], speed = 2.6, brake = 0.55): Promise<void> { this.nagi.tempo = 0.8 + speed * 0.3; this.nagi.settle('row'); await this.boat.go(way, { speed, brake }); this.nagi.tempo = 1; this.nagi.settle('ride'); }
  /** The boards that stand on something that moves. */
  private boards(): void {
    const t = this.turtle; t.spot(BOARD.at, v); t.shellQuat(q0); q1.setFromAxisAngle(w3.set(0, 1, 0), BOARD.yaw); q0.multiply(q1); P0[0] = v.x; P0[1] = v.y; P0[2] = v.z; this.h.place(this.h.boards.get('kame')!, P0, 0, q0);
  }
  private shima(): void {
    // seven plates carry the signs she knows
    const t = this.turtle, k = this.plateK; for (let i = 0; i < 7; i++) {
      const on = Math.max(0, Math.min(1, k * 9 - i)); if (on !== this.plateOn[i]) { this.plateOn[i] = on; this.plates.setOpacity(i, on); } if (on <= 0) continue; const p = PLATES[i % PLATES.length], x = p[0], z = p[1], e = 0.05, dx = (dome(x + e, z) - dome(x - e, z)) / (2 * e), dz = (dome(x, z + e) - dome(x, z - e)) / (2 * e);
      v.set(-dx, 1, -dz).normalize(); const ux = -v.x * v.y, uy = 1 - v.y * v.y, uz = -v.z * v.y, l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; w3.set(ux / l, uy / l, uz / l); q1.setFromRotationMatrix(M.makeBasis(X.crossVectors(w3, v), w3, v)); t.shellQuat(q0); q0.multiply(q1);
      P0[0] = x + v.x * 0.27; P0[1] = dome(x, z) + v.y * 0.27; P0[2] = z + v.z * 0.27; t.spot(P0, w3); P0[0] = w3.x; P0[1] = w3.y; P0[2] = w3.z; Q0[0] = q0.x; Q0[1] = q0.y; Q0[2] = q0.z; Q0[3] = q0.w; this.plates.place(i, P0, Q0, 1.0);
    }
  }

  // ═══════════════════════════════════════════════════════════════ every frame

  private update(dt: number): void {
    this.dt = dt; this.t += dt; const { t, boat, water, crank } = this;
    crank.update(dt, t); this.bars.update(dt, t); this.veil.update(dt, this.sky.night); this.weed.update(dt, t);
    boat.point(0, 0.55, -3.55, v); crank.rope.from.copy(v); crank.rope.to.set(AT.davit[0], 0.05, AT.davit[2]);
    water.shine(79, boat.lamp.x, boat.carrier ? 0 : boat.lamp.y, boat.lamp.z, boat.carrier ? 0 : 1.15 * this.sky.night, 0.52);
    water.wake(boat.pos.x, boat.pos.z, boat.yaw, boat.carrier ? 0 : Math.min(1, boat.speed / 3));
    for (let i = 0; i < 3; i++) { const f = this.choir[i]; f.signAt(v, q0); P0[0] = v.x; P0[1] = v.y; P0[2] = v.z; Q0[0] = q0.x; Q0[1] = q0.y; Q0[2] = q0.z; Q0[3] = q0.w; this.bellies.place(i, P0, Q0, f.signSize); }
    this.stoneSign();
    // drops from the willow, always on the same head
    const K = this.wetOne; if (K.here && !K.in && this.state === 4) { this.dripT -= dt; if (this.dripT < 0) { this.dripT = 1.1 + ((t * 7.3) % 1) * 0.9; const k = this.kachi.pos; this.drops.fall(k.x + 0.05, k.y + 5.2, k.z + 0.1, 0.05, k.y + 1.3); } }
    if (this.crank.k > 0.5) { this.wet -= dt; if (this.wet < 0) { this.wet = 0.35 + (t % 0.4); this.drops.fall(crank.hook.x, crank.hook.y - 0.5, crank.hook.z, 0.03); } }
    if (this.turtle.up > 0.002 || this.turtle.swim > 0) this.boards(); if (this.star.visible) { this.turtle.body.point('head', STAR, this.star.position); this.star.rotation.y = this.turtle.yaw; }
    this.shima();
    if (this.brolly) { const q = this.umb.body.list[13], p = this.nagi.pos, a = this.nagi.yaw, r = this.umb.list[13].at; q.x = p.x - Math.sin(a) * 0.26 - r[0]; q.y = p.y + 1.80 - r[1]; q.z = p.z - Math.cos(a) * 0.26 - r[2]; }
    // the crab holds on to whatever goes up
    if (this.holding) this.crab.pos.copy(crank.hook);
  }
  /** Five times wet: she has put up an umbrella, and she keeps it. */
  private brolly = false;
  private holding = false; private readonly choir: Frog[] = []; private wetOne!: Rider; private readonly plateOn = new Float32Array(7).fill(-1);
  /** 島 on the old stone: it goes where the stone goes. */
  private stoneSign(): void {
    const t = this.turtle; t.isle(0, 0, v); t.isle(0.1, 0, X).sub(v).normalize(); t.isle(0, 0.1, w3).sub(v).normalize(); q1.setFromRotationMatrix(M.makeBasis(X, w3, Z3.crossVectors(X, w3)));
    P0[0] = this.isleAt.x = v.x; P0[1] = this.isleAt.y = v.y; P0[2] = this.isleAt.z = v.z; Q0[0] = q1.x; Q0[1] = q1.y; Q0[2] = q1.z; Q0[3] = q1.w; this.bellies.place(3, P0, Q0, 0.76); this.bellies.setOpacity(3, t.stone > 0.9 ? 0 : this.h.boards.get('kame')!.shown);
  }
  private readonly isleAt = new Vector3();
  /** Three knocks on the island. Somebody is at home. */
  private knocks = 0;
  private async knocksBack(): Promise<void> {
    const { ctx, nagi, her, boat } = this, at: V3 = [ISLE.at[0], 0, ISLE.at[2]]; her.lookAt(at); await ctx.wait(1.1);
    for (let i = 0; i < 3; i++) { audio.sfx('rap', { pitch: -13, gain: 1 }); audio.sfx('giantstep', { gain: 0.3, pitch: -4 }); ctx.cam.shake(0.07, 0.2); boat.bump(0.025, 0.03); this.water.ring(at[0] - 1.6, at[2] + 1.8, 1); this.water.ring(at[0] + 1.9, at[2] + 1.5, 0.8); if (i === 1) { nagi.lookAt(at); void nagi.play('surprise'); } await ctx.wait(0.36); }
    void her.play('surprise'); this.g.keep('island'); await ctx.wait(1.3); for (let i = 0; i < 4; i++) audio.sfx('bubble', { delay: i * 0.22, pitch: i * 2, gain: 0.5 }); her.lookAt(null); nagi.lookAt(null);
  }

  // ═══════════════════════════════════════════════════════════════ 0: a haystack

  private async haystack(): Promise<void> {
    const { ctx, g, nagi } = this, her = this.her; let seen = false;
    const off = ctx.on('walk:click', () => { seen = true; }), off2 = ctx.on('use:start' as never, () => { seen = true; });
    await ctx.opened; void g.tell('act2.open').then(() => g.tell('s21.arrive')); let left = 3.4; this.busy = false; await ctx.until(() => seen || (left -= this.dt) <= 0); this.busy = true; off(); off2();
    if (her.pos.x < -9.5) void her.walkTo([-8.4, 9.1]);
    await ctx.cutscene(async () => {
      audio.sfx('leaves', { pan: 0.3 }); this.boat.bump(0.05, 0.05); void nagi.play('emerge'); await ctx.wait(0.6); void her.play('surprise'); await ctx.wait(2.1); nagi.settle('ride'); nagi.staff = 'hands'; nagi.lookAt(her); await her.turnTo(nagi.pos.x > her.pos.x ? P2 : -P2);
      const line = this.say.say('n.first'); await ctx.wait(0.25); void nagi.play('toFox'); her.nose = 1; await ctx.wait(1.2); g.keep('nagi'); await ctx.wait(1.1); void nagi.play('toHer'); await Promise.race([line, ctx.wait(4.2)]);
    }, { skip: true });
    g.mark('woke'); await this.run(1);
  }
  private async greet(): Promise<void> {
    const { nagi, ctx } = this, n = this.state; if (n === 0) return; if (n === 1) { const tree = this.h.words.get('ki')!.board !== this.h.boards.get('ki'); this.h.speak(this.h.words.get(tree ? 'ki' : 'kawa')!); if (tree) this.point(AT.willow, 2.2, 'pole'); else this.point([-3.4, 0.05, 6.9], 0, 'pole'); return; } if (n === 2) { this.h.speak(this.h.words.get('kawa')!); this.point([-3.4, 0.05, 6.9], 0, 'pole'); return; }
    nagi.lookAt(this.her); await nagi.play((['shake', 'sniff', 'oar', 'count'] as const)[this.greeted++ % 4]); await ctx.wait(0.2); nagi.lookAt(null);
  }
  private greeted = 0;
  private async bag(): Promise<void> { const { her } = this; this.g.mark('bag'); her.nose = 1; void this.g.tell('s21.bag'); audio.sfx('fox', { gain: 0.5 }); if (Math.hypot(her.pos.x - this.nagi.pos.x, her.pos.z - this.nagi.pos.z) < 3.2 && !this.nagi.act) { this.nagi.lookAt(her); await this.nagi.play('sniff'); this.nagi.lookAt(null); } else await her.play('pat'); her.nose = 0.6; }
  /** はし？ ない！ */
  private async bridge(): Promise<void> {
    const { nagi } = this, fury = nagi.fury, base = nagi.base; nagi.settle('row'); nagi.fury = 1; nagi.tempo = 3.2; audio.sfx('row'); void this.say.say('n.hashi', { now: true }); for (let i = 0; i < 5; i++) { this.boat.bump(0.05 * (i % 2 ? 1 : -1), 0.05); await this.ctx.wait(0.42); } nagi.tempo = 1; nagi.fury = fury; nagi.settle('innocent'); await this.ctx.wait(1.6); nagi.settle(base === 'innocent' ? 'ride' : base);
  }

  // ═══════════════════════════════════════════════════════════════ 1, 2: the first two boards

  private async fly(from: Vector3, to: V3, second = false): Promise<void> { const L = second ? this.light2 : this.light, on = (k: number): void => { if (second) this.light2K = k; else this.lightK = k; }; L.copy(from); on(0.01); const x = from.x, y = from.y, z = from.z; this.h.refresh(); await this.ctx.tween(1.5, (k) => { L.set(x + (to[0] - x) * k, y + (to[1] - y) * k + Math.sin(k * Math.PI) * 1.1, z + (to[2] - z) * k); on(Math.max(0.01, k)); }); }
  /** She points at the tree and says it, she points at the river and says it. What she says is in the air then, one light for every sound. */
  private async showTree(): Promise<void> {
    const { nagi, ctx, h } = this, a = STONES.ki.board, b = STONES.kawa.board, gone = (): boolean => this.state !== 1 || ctx.gone; this.busy = false; nagi.lookAt(null); this.aim.set(AT.willow[0], 2.8, AT.willow[2]); nagi.settle('pole'); await ctx.wait(0.7);
    nagi.tip(v); this.mouth.copy(v); void this.say.say({ text: 'き', romaji: 'ki' }, { now: true }); h.speak(h.words.get('ki')!); await this.fly(this.mouth, [a[0] + 0.88, a[1] - 1.05, a[2] + 0.16]); if (gone()) return;
    this.aim.set(-3.4, 0.05, 6.9); await ctx.wait(0.8); if (gone()) return;
    this.mouth.set(-3.4, 0.4, 6.9); void this.say.say('n.kawa', { now: true }); h.speak(h.words.get('kawa')!); await this.fly(this.mouth, [b[0] - 0.75, 1.05, b[2] + 1.5], true); nagi.settle('ride'); if (gone()) return;
    this.g.nudge('nud.light', { at: { pos: h.words.get('ki')!.pos }, /* a light, not a board: which one is hers to find out */ draw: 'click', until: () => this.state !== 1 || !!h.words.get('ki')!.board || !!h.words.get('kawa')!.board }); void this.tink(1);
  }
  /** They bump against each other. They would so much like to hang somewhere. */
  private async tink(n: number): Promise<void> { while (this.state === n && !this.ctx.gone) { await this.ctx.wait(2.6); if (this.state !== n || this.h.held || this.busy) continue; audio.sfx('tok', { gain: 0.35, pan: -0.4 }); await this.ctx.wait(0.24); audio.sfx('tok', { gain: 0.25, pitch: 2, pan: -0.4 }); } }
  /** One of the two hangs. Nagi knows at once whether that was it. */
  private hangs(id: string, right: boolean): void {
    const { nagi, ctx } = this, b = this.h.words.get(id)!.board!;
    if (right) { void nagi.play('nod'); void this.her.play('nod'); audio.sfx(id === 'ki' ? 'leaves' : 'pool', { gain: 0.6 }); this.water.ring(b.pos.x, b.pos.z + 0.8, 0.8); return; }
    ctx.after(0.5, () => { if (id === 'ki') { audio.sfx('creak', { pitch: 7, gain: 0.5 }); audio.sfx('creak', { pitch: 9, gain: 0.4, delay: 0.35 }); } else { audio.sfx('tok', { gain: 0.5 }); audio.sfx('plip', { delay: 0.3 }); this.water.ring(b.pos.x + 0.4, b.pos.z + 0.8, 1); } void nagi.play('shake'); });
  }
  private async both(): Promise<void> {
    const { ctx, g } = this; this.busy = true; this.lightK = this.light2K = 0; void this.her.play('delight'); void this.her.turnTo([STONES.ki.board[0], STONES.ki.board[2]]); void ctx.name('き', [STONES.ki.board[0], 1.2, STONES.ki.board[2]], { seconds: 2.4 }); audio.sfx('leaves'); await ctx.wait(0.4); this.slip('木', 'き', [STONES.ki.board[0] + 0.5, STONES.ki.board[1] + 1.55, STONES.ki.board[2]]); await ctx.wait(0.8); g.sound('木', 'river stone 木'); await ctx.wait(0.4); await this.river();
  }
  /** The first two words with a sound: she has hung them, the world has answered, and a slip says what it was. Picture, sound and meaning together for the first time. (Until now nothing said it, and a beginner did not know かわ an hour later.) */
  private slip(kanji: string, kana: string, at: V3): void { const w = game.lookup(kanji); if (w?.state === 'known' && w.meaning) game.ui.label({ at, kanji, kana, meaning: w.meaning, seconds: 3.6 }); }
  /** The first big flood. */
  private async river(): Promise<void> {
    const { ctx, g, sky, water, boat, nagi } = this; this.busy = true; this.lightK = 0; void this.her.turnTo([0, 0]);
    await ctx.cutscene(async () => {
      this.crocs.visible = this.crabs.visible = true; audio.cue('colour'); const from: V3 = [STONES.kawa.stone[0], 0, STONES.kawa.stone[2]]; void ctx.name('かわ', from, { seconds: 3.6, reach: 74 }); void ctx.tween(2.6, (k) => { water.speed = k; }); this.air(3);
      void ctx.wait(0.5).then(() => { boat.bump(0.10, -0.22); nagi.play('surprise'); this.frame('main', 5.2); }); void ctx.mood.to(OPEN, 3.4); void ctx.tween(3.4, (k) => { sky.mist = 2 - k; this.unveil(k); }); void this.her.play('surprise');
      await ctx.wait(1.1); void ctx.tween(4.2, (k) => { sky.night = k; }, ease.linear); await ctx.wait(1.9); this.passed = 3; g.sound('川', 'river stone 川'); this.slip('川', 'かわ', [STONES.kawa.board[0] + 1.4, STONES.kawa.board[1] + 1.9, STONES.kawa.board[2]]); audio.layers(1, 6);
      await this.h.spread(['か', 'わ', 'き'], [STONES.kawa.board[0], 2.4, STONES.kawa.board[2] + 0.6]); await ctx.wait(0.6);
    }, { skip: true });
    sky.night = 1; water.speed = 1; sky.mist = 1; this.unveil(1); this.h.refresh(); await this.run(3);
  }
  private frame(shot: string, sec: number): void { void this.ctx.cam.play(shot, sec); }

  // ═══════════════════════════════════════════════════════════════ 3: up, down

  private async stuck(): Promise<void> {
    const { ctx, nagi, crank, boat } = this; this.passed = 3; crank.rope.visible = true; crank.rope.slack = 0.8; this.busy = false; nagi.settle('row'); nagi.tempo = 1.1; audio.sfx('row'); void this.pull(3);
    await ctx.wait(1.6); if (this.state !== 3) return; crank.rope.slack = 0; audio.sfx('creak'); boat.bump(0.06, 0.03); nagi.tempo = 2; nagi.fury = 0.7; await ctx.wait(1.0); this.frame('crank', 2.4); await ctx.wait(1.4); if (this.state !== 3) return; nagi.tempo = 3; nagi.fury = 1; await ctx.wait(1.4); if (this.state !== 3) return;
    crank.rope.slack = 0.5; nagi.settle('ride'); await nagi.play('oar'); if (this.state !== 3) return; void nagi.play('kick'); await ctx.wait(0.42); audio.sfx('thud', { gain: 0.6 }); await ctx.wait(1.6); if (this.state === 3) nagi.settle('ride');
  }
  /** Every stroke pulls the ferry half a metre, and the rope pulls it back. */
  private async pull(n: number): Promise<void> { let last = 0; while (this.state === n && !this.ctx.gone) { await this.ctx.wait(0.05); if (this.nagi.base !== 'row') continue; const s = this.nagi.stroke; if (last < 0.3 && s >= 0.3) { audio.sfx('row', { gain: 0.6 }); this.boat.bump(0.02, 0.02); void this.ctx.tween(0.7, (k) => { if (!this.boat.moving) this.boat.pos.x = AT.boat[0] + Math.sin(k * Math.PI) * 0.16; }); } last = s; } }
  private turning = false;
  async turnCrank(): Promise<void> {
    if (this.turning) return; this.turning = true; const { ctx, crank, nagi, boat, g, crab } = this, up = crank.k < 0.5, first = this.state === 3 && up, her = this.her;
    try {
      void her.play('reach'); audio.sfx('creak'); await ctx.wait(0.25);
      if (up) {
        if (first) { this.busy = true; crab.place(crank.hook); crab.yaw = 0.3; crab.claws = 1; this.holding = true; }
        audio.sfx('rise'); void ctx.wait(0.45).then(() => { this.drops.splash(AT.davit[0], 0.1, AT.davit[2], 14, 0.6); audio.sfx('splash', { gain: 0.5 }); }); await ctx.tween(1.25, (k) => crank.set(k), ease.back ?? ease.soft); audio.sfx('bolt', { gain: 0.5 });
        g.confirm('上', 'crank', { at: [crank.hub[0], crank.hub[1] + 0.5, crank.hub[2]] });
        if (first) {
          crank.rope.visible = false; nagi.lookAt(crab); void nagi.play('surprise'); await ctx.wait(0.5); void this.say.say('n.crab', { now: true }); await ctx.wait(0.7); audio.sfx('whoosh', { gain: 0.6 }); this.frame('main', 3.2);
          boat.bump(-0.08, -0.05); void nagi.play('sitHard'); void ctx.wait(0.26).then(() => audio.sfx('thud')); await ctx.tween(0.8, (k) => { boat.pos.x = AT.boat[0] + 2.3 * k; }, ease.out ?? ease.soft); this.water.ring(boat.pos.x + 3.4, boat.pos.z, 1); await ctx.wait(0.7); void her.play('nod'); await ctx.tween(2.2, (k) => { boat.pos.x = AT.boat[0] + 2.3 * (1 - k); }); nagi.lookAt(null); nagi.settle('ride'); g.mark('up'); this.holding = false; await this.run(4);
        }
      } else {
        audio.sfx('creak', { pitch: -3 }); await ctx.tween(0.35, (k) => crank.set(1 - k), ease.in ?? ease.soft); audio.sfx('splash'); this.drops.splash(AT.davit[0], 0.1, AT.davit[2], 40, 1.25); boat.bump(0.12, 0.14); nagi.lookAt(null); void nagi.play('splash'); ctx.after(0.28, () => { g.keep('dive', 'dive', { at: { pos: nagi.pos, lift: 1 }, r: 2.4 }); });
        g.confirm('下', 'crank', { at: [crank.hub[0], crank.hub[1] - 0.4, crank.hub[2]] }); const n = g.num('splash') + 1; g.mark('splash', n); await ctx.wait(1.2); void her.play('shake'); if (n === 5) { audio.cue('secret'); await nagi.play('shake'); audio.sfx('pof', { pitch: -2 }); this.brolly = true; this.umb.open[13] = 1; void nagi.play('laugh'); } else if (n > 5) audio.sfx('drum', { gain: 0.25, pitch: 7 });       // from now on it only drums on paper
      }
    } finally { this.turning = false; }
  }

  // ═══════════════════════════════════════════════════════════════ 4: four passengers, six boards

  private async queue(): Promise<void> {
    const { ctx, g, kachi, frogs, gama, crab, nagi, h } = this, key = `${ctx.id}.queue`; this.passed = 4; audio.layers(2, 6); this.busy = false;
    if (ctx.flags.is(key)) { this.h.refresh(); return; }
    const walk = async (a: Actor, to: V3, yaw: number) => { a.place([-13.6, DECK, 8.7], P2); a.nav = null; await a.walkTo(to, { free: true, face: yaw, speed: a === gama ? 1.25 : a === kachi ? 1.5 : 2.6 }); };
    const hers = this.riders, K = hers.get('kachi')!, F = hers.get('frogs')!, G = hers.get('gama')!, C = hers.get('crab')!;
    // the crab jumps from the anchor onto the nearest roof and stays there
    if (crab.pos.y < 0) crab.place(this.crank.hook); crab.claws = 0; crab.busy = 1; await this.hop(crab, (o) => { o.set(...C.who[0].at); }, 0.95, 1.1, () => 0.15); crab.busy = 0; audio.sfx('tok', { gain: 0.6 }); C.here = true; h.refresh(); nagi.lookAt(crab); void this.say.say('n.kani', { now: true }); h.speak(h.words.get('crab')!);
    // Gama comes first, because he started first
    void walk(gama, QUEUE.gama, 0.15).then(async () => { await gama.play('breath'); G.here = true; h.speak(h.words.get('gama')!); void this.toad.say('n.niwa', { now: true }); await gama.play('ribbon'); });
    await ctx.wait(1.4); void Promise.all(F.who.map(async (q, i) => { await ctx.wait(i * 0.35); await walk(q.a, q.at, q.yaw); (q.a as Frog).settle('moon'); })).then(async () => { for (const s of ['る', 'か', 'え'] as const) { void frogs[s].play('sing'); audio.sfx('ribbit', { take: 0, pitch: s === 'か' ? 0 : s === 'え' ? 4 : -4 } as never); await ctx.wait(0.45); } await ctx.wait(0.3); this.aim.set(-7.4, 8, -13); nagi.lookAt(null); nagi.settle('pole'); await ctx.wait(0.4); F.here = true; h.speak(h.words.get('frogs')!); await this.say.say('n.tsuki', { now: true }); if (nagi.base === 'pole') nagi.settle('ride'); });
    await ctx.wait(2.2); await walk(kachi, QUEUE.kachi, 0.45); void kachi.play('clack'); await ctx.wait(1.2); kachi.lookAt(this.her); this.her.nose = 1; await this.actorSays.say({ text: 'てがみが いる！', romaji: 'tegami ga iru!' }, { now: true }); void g.tell('fox.name'); kachi.lookAt([AT.stand[0], 1.0, AT.stand[2]]); await ctx.wait(0.7); K.here = true; h.speak(h.words.get('kachi')!); await this.actorSays.say('n.kasa', { now: true }); kachi.lookAt(null);
    await ctx.until(() => G.here && F.here); ctx.flags.set(key, true); g.progress(); h.refresh();
  }
  /** Not right: once round the island, and nobody says a word about it. */
  private async lost(miss: number, drop: RiderId | null): Promise<void> {
    const { ctx, boat, nagi, bars, weed, heron, h } = this, all = [...this.riders.values()], actors = all.flatMap((r) => r.who.map((q) => q.a)); this.busy = true;
    await ctx.until(() => all.every((r) => r.in && !r.busy)); if (this.crank.k < 0.5) { this.crab.claws = 1; await ctx.tween(0.8, (k) => this.crank.set(k)); this.crab.claws = 0; }
    this.trip = true; bars.k = 1; nagi.lookAt(null); nagi.settle('row'); nagi.tempo = 2.4; nagi.fury = 0.3; audio.sfx('whoosh', { gain: 0.35 });
    await boat.go(WAY.out, { speed: 7.6 }); await this.rest(0.3);
    if (miss === 1) weed.k = 1; if (miss === 2) { for (const a of actors) (a as Kachi).settle?.('sleep'); nagi.settle('nap'); boat.unseat('stern'); boat.seat(nagi, 'floor'); nagi.staff = 'none'; heron.pose = 'row'; boat.seat(heron, 'heron'); }
    boat.moor([-4.7, 0, -8.4], 0.05); await boat.go(WAY.back, { speed: 7.6 }); bars.k = 0; nagi.tempo = 1; nagi.fury = 0; if (miss !== 2) nagi.settle('ride');
    const y0 = boat.yaw; await ctx.tween(0.9, (k) => { boat.yaw = y0 + turnBy(y0, P2) * k; }); boat.moor(AT.boat, P2); this.trip = false; this.haste = boat.haste = 1;
    if (miss === 1) { void nagi.play('shake'); for (const a of actors) void (a as Kachi).play?.('look'); await ctx.wait(1.5); weed.k = 0; this.drops.splash(boat.pos.x, 1, boat.pos.z + 0.8, 10, 0.5); }
    else if (miss === 2) { await ctx.wait(1.2); audio.sfx('crow', { gain: 0.4 }); boat.unseat('heron'); await this.hop(heron, (o) => { o.set(...AT.heron); }, 1.6, 2.6, () => 0.6); heron.pose = 'stand'; for (const a of actors) { this.sits(a); void (a as Kachi).play?.('wake'); } boat.unseat('floor'); boat.seat(nagi, 'stern'); nagi.staff = 'hands'; nagi.settle('ride'); await nagi.play('emerge'); }
    else if (drop) { const r = this.riders.get(drop)!; for (const q of r.who) void (q.a as Kachi).play?.('shake'); await ctx.wait(1.0); }
    for (const r of all) { const b = h.words.get(r.id)!.board; if (b) for (const q of r.who) q.a.lookAt(b.def.at); } this.busy = false;
  }

  // ═══════════════════════════════════════════════════════════════ 5: the tour, and the lagoon blooms

  private async tour(): Promise<void> {
    const { ctx, g, boat, nagi, water, sky, kachi, crab, crabs, gama, frogs, umb } = this, all = [...this.riders.values()]; this.busy = true; this.passed = 5; for (const r of all) for (const q of r.who) q.a.lookAt(null);
    await ctx.until(() => all.every((r) => r.in && !r.busy)); if (this.crank.k < 0.5) await ctx.tween(0.6, (k) => this.crank.set(k)); this.crank.rope.visible = false; await this.climb(); this.trip = true;
    const count = (n: number) => { void nagi.play('count'); void this.say.say({ text: ['ひとつ', 'ふたつ', 'みっつ', 'よっつ'][n], romaji: ['hitotsu', 'futatsu', 'mittsu', 'yottsu'][n] }, { now: true }); };
    const out = async (id: RiderId) => { const r = this.riders.get(id)!; await Promise.all(r.who.map(async (q, i) => { await this.rest(i * 0.14); boat.unseat(q.seat); (q.a as Kachi).settle?.('stand'); const [p, yaw] = this.home(id, i); await this.hop(q.a, (o) => { o.set(...p); }, 0.62, 1.2, () => yaw); audio.sfx('step', { on: 'wood', gain: 0.5 }); })); boat.bump(0.08, -0.08); };
    // the raft: twelve umbrellas, and one that fits a cupboard
    this.frame('raft', 1.9); await this.sail(WAY.raft, 3.4, 1.4); audio.cue('colour'); void ctx.name('かさ', [LAND.raft.board[0] - 0.8, 0.8, LAND.raft.board[2]], { seconds: 1.9, reach: 11 }); g.confirm('かさ', 'raft', { at: [LAND.raft.board[0], 3.0, LAND.raft.board[2]] }); audio.layers(3, 6); count(0); void out('kachi').then(() => kachi.play('joy')); await this.rest(0.5);
    this.heron.pose = 'tuck'; for (let i = 0; i < 12; i++) { umb.open[i] = 1; audio.sfx('pof', { pitch: i * 0.9 - 3, gain: 0.5, pan: -0.4 + i * 0.07 }); await this.rest(0.085); } await this.rest(0.25); umb.open[12] = 1; audio.sfx('pon', { pitch: -4 }); this.heron.pose = 'stand'; await this.rest(0.65); kachi.settle('stand'); void kachi.play('bow');
    // the slate rock: somebody was missed
    this.frame('crab', 3.0); await this.sail(WAY.crab, 5.6, 1.5); void ctx.name('かに', [LAND.crab.board[0], 0.8, LAND.crab.board[2]], { seconds: 1.8, reach: 10 }); g.confirm('かに', 'slate rock', { at: [LAND.crab.board[0], 3.0, LAND.crab.board[2]] }); audio.layers(4, 6); count(1); void out('crab').then(() => { crab.claws = 1; crab.clap = 1; }); await this.rest(0.35); crabs.cheer = 1; for (let i = 0; i < 6; i++) { audio.sfx('clap', { gain: 0.35, pitch: 6 + (i % 3) }); await this.rest(0.17); } await this.rest(0.25);
    // the garden: one drop of water, and the green runs
    this.frame('garden', 3.2); this.veil.k = 0.45; await this.sail(WAY.garden, 5.2, 1.4); count(2); void out('gama').then(() => gama.play('water')); await this.rest(0.95); void ctx.name('にわ', [13.4, 1.1, -11.3], { seconds: 2.2, reach: 13 }); g.confirm('にわ', 'red gate', { at: [LAND.garden.board[0], 4.0, LAND.garden.board[2]] }); audio.layers(5, 6); audio.sfx('grow'); await this.rest(1.7); void nagi.play('oar'); crabs.cheer = crab.claws = crab.clap = 0;
    // the moon rock: what was missing up there
    void ctx.wait(0.35).then(() => { this.frame('over', 1.7); return ctx.wait(1.55); }).then(() => { this.frame('moon', 2.3); }); await this.sail(WAY.moon, 4.8, 1.2); count(3); void out('frogs').then(() => { for (const f of Object.values(frogs)) f.settle('moon'); }); void gama.play('bow'); void ctx.name('つき', [LAND.moon.board[0], 1.0, LAND.moon.board[2]], { seconds: 2.0, reach: 12 }); g.confirm('つき', 'moon rock', { at: [LAND.moon.board[0], 4.0, LAND.moon.board[2]] }); audio.layers(6, 6); await this.rest(1.0);
    audio.cue('moon'); this.air(6, 5); void ctx.mood.to(MOONLIT, 4); await ctx.tween(3.4, (k) => { sky.moon = Math.max(sky.moon, k); water.moon = Math.max(water.moon, k * k); }, ease.linear); sky.moon = water.moon = 1; void this.her.play('delight');
    void this.chorus.say({ text: 'る！ か！ え！', romaji: 'ru! ka! e!' }, { now: true }); await this.rest(1.9); for (const f of Object.values(frogs)) void f.play('argue'); await this.rest(0.5);
    // what she can read now lights up by itself: a door in a willow, and four logs
    this.h.refresh(); this.veil.k = 1; g.mark('tour'); await this.run(6);
  }

  // ═══════════════════════════════════════════════════════════════ 6: four logs

  private async logs(): Promise<void> {
    const { ctx, boat, nagi, crocs, door } = this; this.busy = true; this.passed = 6; if (!this.aboard) this.take();
    if (Math.hypot(boat.pos.x - WAY.wani[2][0], boat.pos.z - WAY.wani[2][1]) > 1) {
      this.trip = true; void this.sail(WAY.wani, 2.0); this.h.dark(this.h.boards.get('door')!); this.frame('nest', 2.0); await this.rest(1.7); await this.knocking(); door.open = 1; audio.sfx('open'); await this.rest(0.45); door.peck = 4; void this.bird.say('n.pecker', { now: true }); await this.rest(1.7); this.frame('main', 1.8);
      crocs.awake = 0; crocs.up = 0.25; audio.sfx('bubble'); await this.rest(0.7); /* four logs come swimming, all by themselves. What they are stands on the board; nobody opens an eye before she has asked */ LOGS.bar.forEach(([x, z, yaw], i) => Object.assign(crocs.to[i], { x, z, yaw })); crocs.pace = 2.6; this.frame('wani', 2.6); await ctx.until(() => crocs.there && !boat.moving); this.trip = false;
    } else { crocs.awake = 0; crocs.up = 0.25; door.open = 1; }
    nagi.settle('ride'); await ctx.wait(0.3); this.h.speak; void this.say.say('n.wani', { now: true }); await ctx.wait(0.9); nagi.settle('hatdown'); this.busy = false;
  }
  /** Four lights hang at a small closed door, and she can read them all by now: ki, tsu, tsu, ki. They are out, and the one whose turn it is blinks. Every touch (anywhere) is a knock: that light burns, its sound is
   *  heard, and at the fourth somebody opens. Whoever does not touch anything is not kept waiting: he was at the door anyway. */
  private atDoor = false;
  private async knocking(): Promise<void> {
    const { ctx, h } = this, b = h.boards.get('door')!, input = ctx.app.input, mine = input.answers(); this.atDoor = true;
    for (let i = 0; i < 4; i++) {
      const n = input.presses; let left = i ? 3.4 : 2.8, blink = 0; await ctx.until(() => { if ((blink -= this.dt) <= 0) { blink = 0.8; h.blink(b, i); } return input.presses > n || (left -= this.dt) <= 0; });
      if (input.presses === n) break; h.blink(b, i, true); audio.sfx('tok', { gain: 0.75, pitch: i === 0 || i === 3 ? 6 : 1, pan: -0.35 }); await ctx.wait(0.12);
    }
    this.atDoor = false; mine(); h.refresh(); await ctx.wait(0.25);
  }
  /** One bow is enough. But whoever bows again gets a deeper one back, and nobody wants to be the first to stop: the fourth time there is nothing left of them but bubbles. */
  private bowing = false; private again = false;
  private async bow(): Promise<void> {
    if (this.bowing) { this.again = true; return; } if (this.state !== 6 || this.busy) return; const { ctx, g, her, crocs, nagi, boat } = this; this.busy = true; this.frame('bows', 1.8); audio.hush(0.2, 0.3); audio.sfx('tok', { gain: 0.6 }); await ctx.wait(0.8); crocs.awake = 1; audio.sfx('pop', { pitch: 9 }); audio.sfx('pop', { pitch: 12, delay: 0.12 }); audio.sfx('pop', { pitch: 10, delay: 0.21 }); crocs.up = 1; void her.play('surprise'); await ctx.wait(1.0); audio.hush(1, 1.5); void nagi.play('hatup'); LOGS.fan.forEach(([x, z, yaw], i) => Object.assign(crocs.to[i], { x, z, yaw })); await this.shift('bow'); her.scarf.mood = 'flag'; crocs.up = 2.3; await ctx.wait(0.35);
    for (let n = 1; ; n++) {
      this.again = false; void her.play('bow', { speed: n > 2 ? 0.8 : 1 }); if (n > 2) boat.bump(0.05 * n, 0.03 * n); await ctx.wait(0.7); crocs.up = [1.2, 0.8, 0.3, 0][n - 1]; crocs.bow = [1.0, 1.4, 1.9, 2.3][n - 1]; audio.sfx('bubble', { pitch: -2 - n * 2 }); if (n > 1) audio.sfx('heart', { gain: 0.5, pitch: n * 2 });
      if (n === 1) { await ctx.wait(1.1); audio.cue('colour'); void ctx.name('わに', [LAND.wani.board[0] + 1, 0.4, LAND.wani.board[2]], { seconds: 2.6, reach: 13 }); g.confirm('わに', 'four logs', { at: [-3.9, 2.3, -4.2] /* over the open water: above its board it would lie outside this picture, and nobody would read it */ }); }
      if (n === 3) { void nagi.play('surprise'); ctx.after(0.5, () => { g.keep('bows'); }); }
      if (n === 4) { await ctx.wait(0.35); crocs.up = -3.6; crocs.awake = 0; audio.sfx('sink'); for (let i = 0; i < 6; i++) ctx.after(0.3 + i * 0.28, () => { const l = crocs.logs[i % 4]; this.water.ring(l.x + 0.4 * Math.sin(i), l.z + 0.9, 0.7); audio.sfx('bubble', { pitch: 3 + i, gain: 0.5 }); }); void nagi.play('laugh'); await ctx.wait(2.6); crocs.up = 1; crocs.awake = 1; crocs.bow = 0; audio.sfx('rise', { gain: 0.6 }); this.drops.splash(crocs.logs[1].x, 0.1, crocs.logs[1].z, 18, 0.8); void her.play('delight'); await ctx.wait(1.1); break; }
      await ctx.wait(1.0); crocs.bow = 0; crocs.up = 2.3 + 0.25 * n; /* taller than before: is that all? */ this.bowing = true; let left = 2.8; await ctx.until(() => this.again || (left -= this.dt) <= 0); this.bowing = false; if (!this.again) break;
    }
    crocs.up = 1; her.scarf.mood = 'free'; void this.shift('her');
    LOGS.aside.forEach(([x, z, yaw], i) => Object.assign(crocs.to[i], { x, z, yaw })); audio.sfx('pool', { gain: 0.5 }); g.mark('wani'); await ctx.wait(1.3); await this.run(7);
  }

  // ═══════════════════════════════════════════════════════════════ 7: the last white thing

  private async knock(): Promise<void> {
    const { ctx, boat, nagi, h } = this, end = WAY.kame[5]; this.busy = true; this.passed = 7;
    if (Math.hypot(boat.pos.x - end[0], boat.pos.z - end[1]) > 1) { this.trip = true; nagi.settle('row'); nagi.hush = 1; nagi.tempo = 2.1; this.frame('kame', 5); await this.sail(WAY.kame.slice(0, 3), 2.6, 3); nagi.hush = 0; await this.sail(WAY.kame.slice(3), 3.4, 0.9); this.trip = false; }
    nagi.settle('pole'); this.aim.set(0.9, 0.75, -0.9); this.busy = false; await ctx.wait(0.6); if (!h.words.get('kame')!.board) { this.mouth.set(0.9, 1.4, -0.7); void this.say.say('n.kame', { now: true }); h.speak(h.words.get('kame')!); await this.fly(this.mouth, [5.2, 4.75, -2.4]); }
    if (this.state !== 7 || this.kame.done) return; this.aim.set(AT.head[0] + 0.3, 1.5, AT.head[2] + 0.7); await ctx.wait(0.7); this.meK = 1; this.h.refresh(); if (!h.words.get('me')!.board) { h.speak(h.words.get('me')!); await this.say.say('n.me', { now: true }); } if (nagi.base === 'pole') nagi.settle('ride');
  }
  /** She writes it on the boulder. It is an eye. */
  private async eye(): Promise<void> {
    const { ctx, g, turtle, nagi } = this; this.busy = true; this.lightK = this.meK = 0; await ctx.wait(0.5); audio.hush(0, 0.5); nagi.lookAt(null); this.frame('eye', 2.2); await ctx.wait(2.4); if (nagi.base !== 'ride') nagi.settle('ride'); turtle.eye(v); const at: V3 = [v.x, v.y, v.z];
    await g.brush('め', { at: { pos: new Vector3(...at) } as never, size: 0.62 }); g.confirm('め', 'boulder', { quiet: true }); g.mark('eye'); await this.run(8);
  }

  // ═══════════════════════════════════════════════════════════════ 8: it wakes

  private async wakes(): Promise<void> {
    const { ctx, g, turtle, boat, nagi, water, her } = this; this.busy = true; this.passed = 8; audio.hush(0, 0.05); her.nose = 1;
    await ctx.cutscene(async () => {
      await ctx.wait(0.35); turtle.lid = 1; audio.cue('deep'); void ctx.wait(0.25).then(() => { void nagi.play('surprise'); void her.play('surprise'); }); await ctx.wait(1.7);
      turtle.eye(v); void ctx.name('かめ', [v.x, v.y, v.z], { seconds: 6.2, reach: 17 }); await ctx.wait(1.6); this.frame('rise', 3.6); await ctx.wait(1.1); void ctx.tween(2.6, (k) => { this.plateK = k; }, ease.linear); for (let i = 0; i < 7; i++) void ctx.wait(0.3 + i * 0.29).then(() => { audio.cue('word'); });
      await ctx.wait(1.5); audio.hush(1, 1.2); audio.sfx('rise'); turtle.rise = 1; turtle.neck = 1; turtle.drip = 1; turtle.birds = 1; void ctx.wait(0.4).then(() => audio.sfx('wings')); this.h.show(this.h.boards.get('me')!, 0); void ctx.tween(0.9, (k) => { this.tiny.position.y = AT.me[1] - 2.6 * k; this.tiny.rotation.z = 0.9 * k; }); water.islet(1, 0, 90, 0.1, 0.1);
      for (let i = 0; i < 5; i++) water.ring(ISLE.at[0] + Math.cos(i) * 5, ISLE.at[2] + Math.sin(i) * 4.5, 1); audio.sfx('pool');
      // the ferry goes up with it
      const x = boat.pos.x, z = boat.pos.z, y0 = boat.yaw; nagi.settle('row'); nagi.tempo = 1.6; void ctx.wait(1.5).then(() => { audio.sfx('scrape', { gain: 0.6 }); void ctx.tween(1.6, (k) => { turtle.stone = k; }, ease.linear); }); await ctx.tween(1.9, (k) => { turtle.saddle(w3); boat.pos.set(x + (w3.x - x) * k, w3.y * k, z + (w3.z - z) * k); boat.lift = Math.sin(k * Math.PI) * 0.9; boat.yaw = y0 + turnBy(y0, turtle.yaw) * k; boat.roll = Math.sin(k * 9) * 0.08 * (1 - k); }); boat.lift = 0; this.ride(); boat.bump(0.10, 0.2); audio.sfx('thud');
      await ctx.wait(1.0); audio.sfx('splash'); turtle.stone = 1; turtle.spot([3.6, -2, 5], v); this.drops.splash(v.x, 0.1, v.z, 24, 0.9); g.confirm('かめ', 'the whole island', { at: [ISLE.at[0] + 3, 7, ISLE.at[2]] }); audio.cue('solved');
      turtle.turn = 0.7; await ctx.wait(0.9); void her.play('delight'); await ctx.wait(1.2); this.frame('main', 3.4); await ctx.wait(1.6);
    }, { skip: true });
    this.tiny.visible = false; g.mark('risen'); await this.run(9);
  }
  private ride(): void { this.boat.carrier = (p) => { this.turtle.saddle(p); this.boat.yaw = this.turtle.yaw + 0.04; }; }

  // ═══════════════════════════════════════════════════════════════ 9: river up, river down

  private async fork(): Promise<void> {
    const { nagi, turtle } = this; this.passed = 9; turtle.turn = 0.5; nagi.settle('row'); nagi.tempo = 1.2; this.busy = false; await this.ctx.wait(1.2); this.aim.set(AT.down[0], 1.5, AT.down[2]); if (this.busy) return; nagi.settle('pole'); await this.ctx.wait(2.2); if (!this.busy) nagi.settle('row');
  }
  /** The turtle swims along a line of points: [x, z]. */
  private async swim(points: readonly V2[], sec: number, e = ease.soft): Promise<void> {
    const t = this.turtle, c = curve([[t.pos.x, 0, t.pos.z], ...points.map((p) => [p[0], 0, p[1]] as V3)], 60), n = c.length - 1; t.swim = 1; let y = t.yaw;
    await this.ctx.tween(sec, (k) => { const f = k * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a = c[i], b = c[i + 1], m = c[Math.min(n, i + 3)]; t.pos.x = a[0] + (b[0] - a[0]) * u; t.pos.z = a[2] + (b[2] - a[2]) * u; const to = Math.atan2(m[0] - t.pos.x, m[2] - t.pos.z); if (k < 0.985) y += turnBy(y, to) * (1 - Math.exp(-this.dt * 1.8)); t.yaw = y; this.water.islet(0, t.pos.x, t.pos.z, 5.0, 4.6); }, e);
  }
  private async pivot(yaw: number, sec: number): Promise<void> { const t = this.turtle, y = t.yaw, d = turnBy(y, yaw); t.swim = 1; await this.ctx.tween(sec, (k) => { t.yaw = y + d * k; }); }
  private async downstream(): Promise<void> {
    const { ctx, g, turtle, nagi } = this; this.busy = true; g.confirm('下', 'river stone 川下', { quiet: true }); g.confirm('川下', 'river stone 川下', { at: [AT.down[0], 2.6, AT.down[2]] }); turtle.turn = 0; nagi.settle('row'); this.trip = true; await this.pivot(1.45, 2.2); await this.swim([[10, -5.4], [18, -5.8], [31, -6.2]], 3.6, ease.in ?? ease.soft); this.star.visible = true; await ctx.wait(0.7); audio.sfx('pof');
    turtle.pos.set(31, 0, -6.2); turtle.yaw = -1.5; await this.swim([[18, -5.8], [10, -5.2], [ISLE.at[0], ISLE.at[2]]], 3.6, ease.out ?? ease.soft); await this.pivot(ISLE.yaw, 1.2); turtle.swim = 0; this.trip = false; g.mark('starfish'); void nagi.play('shake'); this.busy = false; void this.fork();
  }
  star!: Mesh;
  private async upstream(): Promise<void> {
    const { ctx, g, turtle, nagi, boat } = this; this.busy = true; g.confirm('上', 'river stone 川上', { quiet: true }); g.confirm('川上', 'river stone 川上', { at: [AT.up[0], 4.6, AT.up[2]] }); turtle.turn = 0; nagi.settle('ride'); nagi.lookAt(this.her); await ctx.wait(0.5); void this.say.say('n.go', { now: true }); void nagi.play('nod'); await ctx.wait(1.6); nagi.lookAt(null); nagi.settle('row');
    this.trip = true; this.frame('leave', 5); void ctx.wait(1.2).then(() => { audio.sfx('flutter'); void ctx.tween(2.6, (k) => boat.sail(k)); }); await this.pivot(1.62, 4.4); audio.cue('act'); await this.swim([[7.4, -5.2], [9.4, -8.4], [6.4, -14.5], [3.8, -21], [3.6, -34]], 11, ease.in ?? ease.soft); this.trip = false; await g.next();
    if (!ctx.gone && ctx.app.ctx === ctx) { this.place(9); await this.fork(); }                                          // the path is still being drawn: the lagoon stays open
  }
}
/**
 * The next place is built while this one still stands, and hooks itself in front of this one. So a place that is gone has to let go of itself,
 * or it would stay in memory for ever. (Outside the class on purpose: closures of one function share what they hold.)
 */
function listen(flow: Flow): void {
  let me: Flow | null = flow; const app = flow.ctx.app, prev = app.onClick, mine: NonNullable<typeof app.onClick> = (i, x, y) => (me?.clicked(i) ? true : prev?.(i, x, y) ?? false);
  app.onClick = mine; flow.ctx.own({ dispose: () => { me = null; if (app.onClick === mine) app.onClick = prev; app.rooted = false; } });
}
const PLATES: readonly V2[] = SIGN_PLATES;
const v3ish = (p: V3): V3 => [p[0], p[1] + 3, p[2]];
/** After which state a word has its colour. */
const WORDS = [['き', 1], ['かわ', 2], ['かさ', 5], ['かに', 5], ['にわ', 5], ['つき', 5], ['わに', 6], ['かめ', 8]] as const;
import { Matrix4 } from 'three';
const SCR = { x: 0, y: 0 }, M = new Matrix4(), X = new Vector3(), Z3 = new Vector3(), STAR: V3 = [0.1, 1.78, 6.3], ME_AT: [number, number, number] = [AT.head[0] + 0.15, 2.55, AT.head[2] + 0.6], KAWA_AT: [number, number, number] = [0, 0, 0];
void SHELL;

/** Twelve on the raft, in three rows, one for a cupboard, and one that nobody sees unless Nagi gets wet five times. */
function umbrellas(): UmbrellaAt[] {
  const [x, z] = LAND.raft.at, C = ['#df6138', '#dba14a', '#3f8f8a', '#8b5a86', '#33538a', '#e67c35', '#c05a4a', '#e3b653', '#4f7fa0', '#e9a6b4', '#4f9d7e', '#b5452a'], R = ['#fbf7ee', '#7a3a2a', '#fbf7ee', '#f3c65a', '#fbf7ee', '#fbf7ee', '#f3c65a', '#b5452a', '#fbf7ee', '#c65a78', '#fbf7ee', '#e3b653'];
  const at: readonly (readonly [number, number, number, number, number, number])[] = [[-0.30, 2.62, -1.05, 0.72, -0.15, 0.06], [0.95, 2.72, -1.1, 0.74, -0.15, -0.08], [2.15, 2.60, -1.05, 0.70, -0.2, -0.10], [-2.0, 2.55, -1.15, 0.62, -0.18, 0.12], [-0.45, 1.62, -0.55, 0.62, 0.75, 0.18], [0.65, 1.78, -0.6, 0.60, 0.65, -0.1], [1.70, 1.55, -0.5, 0.62, 0.8, -0.22], [-0.05, 0.92, 0.35, 0.60, 1.05, 0.22], [1.10, 0.98, 0.25, 0.62, 0.98, -0.12], [0.45, 0.62, 1.15, 0.52, 1.25, 0.1], [2.15, 0.85, 0.3, 0.55, 1.0, -0.35], [1.55, 0.58, 1.1, 0.50, 1.25, -0.2]];
  return [...at.map(([dx, y, dz, r, tx, tz], i): UmbrellaAt => ({ at: [x + dx, y, z + dz], r, tilt: [tx, tz], yaw: i * 1.3, color: C[i], ring: R[i] })), { at: [x - 1.42, 2.50, z + 0.60], r: 1.20, tilt: [0.10, 0.06], yaw: 0.4, color: '#b84a2a', ring: '#fbf7ee' },
    { at: [x, -40, z], r: 0.82, tilt: [0.05, 0.10], yaw: 0.2, color: '#3f7f8a', ring: '#fbf7ee' }];                                                  // Nagi's own, for somebody who cannot stop playing with the crank
}
