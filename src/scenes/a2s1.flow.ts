/**
 * II-1: what happens, state by state (docs/acts/act2.md §2). Every state is a save point: `place(n)` puts everything where it stands when
 * state n begins, `run(n)` plays it.
 *
 *   0 a knock in the tree: 木 "ki"    1 a haystack, 川 "ka-wa", the river    3 上 下    4 four passengers, one after the other    6 わに    7 かめ め    8 it wakes    9 川上 川下
 * A staircase: one light and one board; two lights and two signs; then a sound she knows on a board she does not. Every step wakes only its own boards (Heard.wake), every word is
 * answered the moment it hangs (judge: 'each'), and whoever is right rides there at once. (A climb from before may have the passengers in another order: next() and deliver() do not mind.)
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
import type { NavPiece } from '../core/nav';
import type { WrittenSign } from '../game/signs';
import { Crab, Crabs, Crocs, Door, Drops, Heron, Seaweed, Umbrellas, type UmbrellaAt } from './a2s1.cast';
import { Heard, type HeardSet } from './a2s1.heard';
import { buildLand, ISLETS, type Land } from './a2s1.land';
import { AT, DECK, ISLE, LAND, LOGS, ROUND, SHOTS, STONES, STOP, WAY, type RiderId } from './a2s1.plan';
import { NightSky } from './a2s1.sky';
import { Crank, tinyBoard, Veil } from './a2s1.stuff';
import { BOARD, dome, SHELL, SIGN_PLATES, Turtle } from './a2s1.turtle';
import { Lagoon } from './a2s1.water';

/** Before the moon has come back, and after. */
export const NIGHT = { ...MOODS.moonNight, disc: 0, wet: 0.6, light: '#6480ae', shade: '#2a3d63', fog: '#8ea8cc', fogNear: 16, fogFar: 95, mist: 0.55, mistTop: 0.4, wind: 0.22, windYaw: 95, sunYaw: -118, sunPitch: 34, horizon: 0, paper: '#b7c3d6' };
/** The moon is back, and with it the white of everything that has no name yet. */
const MOONLIT = { light: '#93aed6', shade: '#374f7c', fog: '#a9c0dc', paper: '#f3f1ea' }, MISTY = { paper: '#c9d6e4' } /* the mist of a night without a river: pale blue paper, so that a light in it is really a light */;
/** Beyond the pier there is nothing yet. */
const CLOSED = { ...MISTY, dusk: 0, fogNear: 3.4, fogFar: 40, mist: 1, mistTop: 11 }, OPEN = { paper: NIGHT.paper, dusk: 0.7, fogNear: NIGHT.fogNear, fogFar: NIGHT.fogFar, mist: NIGHT.mist, mistTop: NIGHT.mistTop };

interface Rider { id: RiderId; who: { a: Actor; seat: SeatId }[]; in: boolean }
const P2 = Math.PI / 2, v = new Vector3(), w3 = new Vector3(), q0 = new Quaternion(), q1 = new Quaternion(), P0: [number, number, number] = [0, 0, 0], Q0: [number, number, number, number] = [0, 0, 0, 1];
const turnBy = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Flow {
  g!: Stage; h!: Heard; sky!: NightSky; water!: Lagoon; land!: Land; boat!: Boat; turtle!: Turtle; crank!: Crank; veil!: Veil; private fence!: NavPiece; tiny!: Mesh; umb!: Umbrellas; weed!: Seaweed; drops!: Drops; door!: Door;
  nagi!: Nagi; kachi!: Kachi; gama!: Gama; crab!: Crab; crabs!: Crabs; crocs!: Crocs; heron!: Heron; readonly frogs: Record<FrogSign, Frog> = {} as Record<FrogSign, Frog>;
  /** The first two words: き under the tree, かわ at the river. */ two!: HeardSet; four!: HeardSet; kame!: HeardSet;
  readonly riders = new Map<RiderId, Rider>();
  private say!: Voice; private chorus!: Voice; private toad!: Voice; private actorSays!: Voice; private bird!: Voice;
  private bellies!: InkGlyphs; private plates!: InkGlyphs;
  /** On the way somewhere: taps make it faster. */
  trip = false; haste = 1;
  /** Something is being shown: nothing can be used. */
  busy = true;
  private dt = 0; private t = 0; private wet = 0; private aboard = false; private plateK = 0;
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
    this.crank = new Crank(ctx, ch('かわ')); this.tiny = tinyBoard(ctx, ch('かめ'), 0.75); await ctx.breathe(); this.veil = new Veil(ctx); this.drops = new Drops(ctx, this.water); await ctx.breathe();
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
    this.passengers(); this.choir.push(this.frogs['か'], this.frogs['え'], this.frogs['る']); this.words(); this.signs(); this.things(); this.help();
    this.fence = ctx.nav.block([[-9.7, 7.4], [-2, 7.4], [-2, 10.4], [-9.7, 10.4]], { on: false }); /* while there is only one thing to do, she stays where it is */
    ctx.nav.area([[-15, 7.95], [-3.4, 7.95], [-3.4, 9.75], [-15, 9.75]], DECK); ctx.nav.area([[-19, 4.6], [-12.2, 6.4], [-12.4, 7.2], [-12.45, 8.3], [-19, 9.4]], DECK); /* (the bank goes right up to the boards: with a notch there she got stuck in it) */
    const s = this.g, at = (a: Actor, lift: number) => ({ pos: a.pos, lift });
    this.say = s.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: at(this.nagi, 1.75), beat: (_n, sign) => this.tapped(sign) });
    this.chorus = s.speaker({ id: 'frogs', name: 'the three frogs', folk: 'river', at: at(this.frogs['え'], 0.1), pitch: 5, beat: (_n, sign) => { const f = this.frogs[sign as FrogSign]; if (f) { void f.play('sing'); this.water.ring(f.pos.x, f.pos.z + 1.2, 0.6); } } });
    this.toad = s.speaker({ id: 'gama', name: 'Gama', folk: 'river', at: at(this.gama, 1.1), pitch: -5 }); this.actorSays = s.speaker({ id: 'kachi', name: 'Kachi', folk: 'river', at: at(this.kachi, 1.75), pitch: 2 });
    this.bird = s.speaker({ id: 'bird', name: 'somebody behind a small door', folk: 'river', at: [AT.nest[0], AT.nest[1] + 0.8, AT.nest[2]], pitch: 9 });
    ctx.onUpdate((dt) => this.update(dt));
    this.hooks();
    await this.h.ready(loadFonts());
  }

  /** What stands behind the mist: 0 nothing yet, 1 all of it. */
  private unveil(k: number): void { for (const m of this.land.beyond) m.visible = k > 0.4; }

  private passengers(): void {
    const add = (id: RiderId, who: Rider['who']) => this.riders.set(id, { id, who, in: false });
    add('frogs', [{ a: this.frogs['か'], seat: 'ka' }, { a: this.frogs['え'], seat: 'eh' }, { a: this.frogs['る'], seat: 'ru' }]); add('gama', [{ a: this.gama, seat: 'gama' }]); add('kachi', [{ a: this.kachi, seat: 'kachi' }]); add('crab', [{ a: this.crab, seat: 'crab' }]);
    this.weed.wear(this.nagi, 1.42, 1.1); this.weed.wear(this.kachi, 1.72, 1.25); this.weed.wear(this.gama, 0.62, 1.15); this.weed.wear(this.frogs['か'], 0.40, 1.15); this.weed.wear(this.frogs['え'], 0.60, 1.0); this.weed.wear(this.frogs['る'], 0.88, 0.85); this.weed.wear(this.crab, 0.36, 0.7);
  }

  /** Strings of light, and the boards they can hang on. A board is blank until somebody says what stands on it. */
  private words(): void {
    const h = (this.h = new Heard(this.ctx, this.g, { water: this.water, signs: 40 })), st = STONES, near = (a: Actor, y: number, x = 0): (() => V3) => { const o: [number, number, number] = [0, 0, 0]; return () => { o[0] = a.pos.x + x; o[1] = a.pos.y + y; o[2] = a.pos.z + 0.1; return o; }; };
    h.board({ id: 'ki', text: 'き', at: st.ki.board, size: st.ki.size, thing: 'board under the tree stone' }); h.board({ id: 'kawa', text: 'かわ', at: st.kawa.board, size: st.kawa.size, thing: 'board at the river stone' });
    for (const [id, l] of Object.entries(LAND)) h.board({ id, text: l.word, at: l.board, size: l.sign, light: l.light, thing: { moon: 'board on the moon rock', garden: 'board with the red gate behind it', crab: 'board on the slate rock', raft: 'board on the raft', wani: 'board by the four logs' }[id as keyof typeof LAND], ...(id === 'wani' ? { tap: () => this.bow() } : {}) });
    h.board({ id: 'kame', text: 'かめ', at: [0, 3, 0], size: BOARD.size, light: 0.88, thing: 'board on the island' }); h.board({ id: 'me', text: 'め', at: AT.me, size: 0.75, thing: 'tiny board at the big rock' });
    h.board({ id: 'stand', text: 'かさ', at: AT.standBoard, size: 0.62, hang: false }); h.board({ id: 'door', text: 'きつつき', at: [AT.nest[0], AT.nest[1] - 0.50, AT.nest[2] + 0.02], size: 0.42, light: 0.92, hang: false, pale: true, tap: () => this.pecker() });
    // who says what, and where the string waits
    h.word({ id: 'ki', text: 'き', at: () => this.floating(), thing: 'light with a sound on it', when: () => this.lightK > 0 && this.state === 0, say: () => { this.door.peck = 2; }, size: 0.80 });
    h.word({ id: 'kawa', text: 'かわ', at: () => { KAWA_AT[0] = this.light2.x; KAWA_AT[1] = this.light2.y + 0.03 * Math.sin(this.t * 2 + 1); KAWA_AT[2] = this.light2.z; return KAWA_AT; }, thing: 'two lights over the river', when: () => this.light2K > 0, say: () => this.point([-3.4, 0.05, 6.9], 0, 'pole'), size: 0.80 });
    this.ctx.interact({ id: 'board:me:eye', at: [AT.head[0] + 0.3, 1.4, AT.head[2] + 0.7], r: 0.85, remote: true, priority: 0.22, when: () => this.state === 7 && !this.busy && this.h.held?.def.id === 'kame', use: () => { const w = this.h.held; if (w) this.h.hang(w, this.h.boards.get('me')!); } });
    const F = this.frogs, on = (id: RiderId) => () => this.turn === id;
    h.word({ id: 'frogs', text: 'つき', at: near(F['え'], 3.5, 0.5), who: near(F['え'], 0.6), r: 1.35, thing: 'three frogs', when: on('frogs'), say: () => { for (const f of Object.values(F)) f.settle('moon'); }, size: 0.95 });
    h.word({ id: 'gama', text: 'にわ', at: near(this.gama, 4.0, 5.2), who: near(this.gama, 0.45), r: 1.1, thing: 'fat frog with the watering can', when: on('gama'), say: () => { void this.gama.play('breath'); }, size: 0.95 });
    h.word({ id: 'crab', text: 'かに', at: near(this.crab, 2.35, 0.5), who: near(this.crab, 0.3), r: 0.95, thing: 'crab with nobody', when: on('crab'), say: () => { this.crab.claws = 1; this.crabs.cheer = 0.7; this.ctx.after(1.6, () => { this.crab.claws = 0; if (this.turn === 'crab') this.crabs.cheer = 0; }); }, size: 0.80 }); // seven of its kind sit round one of the boards, and they have heard it
    h.word({ id: 'kachi', text: 'かさ', at: near(this.kachi, 2.45, 0.22), who: near(this.kachi, 0.9), r: 1.15, thing: 'wet frog with the cupboard', when: on('kachi'), say: () => { void this.kachi.play('shake'); this.drip(); }, size: 0.80 });
    h.word({ id: 'kame', text: 'かめ', at: () => this.floating(), thing: 'two lights over the island', when: () => this.lightK > 0 && this.state === 7, say: () => this.point([0.9, 0.75, -0.9], 0, 'pole'), size: 0.86 });
    h.word({ id: 'me', text: 'め', at: () => ME_AT, r: 0.5, thing: 'light at the board on the island', when: () => this.meK > 0, size: 0.6 }); // it goes by itself: the same sound is always the same sign
    h.blank = (b) => { if (!['ki', 'kawa', 'stand', 'door'].includes(b.def.id) && this.state < 3) return false; audio.sfx('creak', { pitch: 4, gain: 0.45, pan: this.g.pan(b.def.at) }); return true; }; // it swings on its hooks and has nothing to say yet
    // one word at a time, and every one is answered the moment it hangs
    this.two = h.set({ id: 'two', long: true, words: ['ki', 'kawa'], boards: ['ki', 'kawa'], is: { ki: 'ki', kawa: 'kawa' }, judge: 'each', when: () => this.state < 3 && !this.busy, yes: (id) => (id === 'ki' ? this.tree() : this.river()), no: (id, b) => this.squeaks(id, b) });
    this.four = h.set({ id: 'four', long: true, words: ['kachi', 'crab', 'gama', 'frogs'], boards: ['raft', 'crab', 'garden', 'moon', 'wani', 'kame'], is: { frogs: 'moon', gama: 'garden', crab: 'crab', kachi: 'raft' }, judge: 'each', when: () => this.state === 4 && !this.busy, yes: (id) => this.deliver(id as RiderId), no: (id, b) => this.nope(id as RiderId, b), right: () => this.run(6) });
    this.kame = h.set({ id: 'kame', long: true, words: ['kame', 'me'], boards: ['kame', 'me'], is: { kame: 'kame', me: 'me' }, judge: 'each', when: () => this.state === 7 && !this.busy, yes: (id) => { if (id === 'kame') void this.hops(); else this.twitch(); }, no: () => this.twitch(), right: () => this.eye() });
  }

  /** What was carved here long ago: nobody can read it yet, or nobody needs it yet. Then the stone is blank. */
  private readonly old = new Map<string, WrittenSign>();
  private carve(ids: readonly string[], sec = 0): void { for (const id of ids) { const s = this.old.get(id)!; if (this.carved.has(id)) continue; this.carved.add(id); s.opacity(1); void s.write(sec || 0.01); if (sec) audio.sfx('brushdown', { gain: 0.5 }); } }
  private blank(ids: readonly string[]): void { for (const id of ids) { this.carved.delete(id); this.old.get(id)!.opacity(0); } }
  private readonly carved = new Set<string>();
  private signs(): void {
    const s = this.g, k = STONES.ki.stone, w = STONES.kawa.stone, o = this.old, up = (id: string) => () => this.carved.has(id);
    s.sign({ id: 'stone.ki', text: '木', at: [k[0] - 0.02, k[1] + 1.12, k[2] + 0.40], size: 0.82, style: 'paint', color: '#efe6cf', where: 'river stone 木' }); s.sign({ id: 'stone.kawa', text: '川', at: [w[0] + 0.02, w[1] + 1.08, w[2] + 0.38], size: 0.78, style: 'paint', color: '#efe6cf', where: 'river stone 川' });
    o.set('tsuki', s.sign({ id: 'stone.tsuki', text: '月', at: [AT.tsuki[0] - 0.02, this.land.moon(AT.tsuki[0], AT.tsuki[2]) + 1.50, AT.tsuki[2] + 0.48], size: 0.98, style: 'paint', color: '#efe6cf', where: 'river stone 月', notice: 60, when: up('tsuki') }));
    o.set('up', s.sign({ id: 'up', text: '川上', at: [AT.up[0], AT.up[1] + 1.9, AT.up[2] + 0.62], size: 1.12, vertical: true, style: 'paint', color: '#efe6cf', where: 'river stone 川上', notice: 60, when: up('up') })); o.set('down', s.sign({ id: 'down', text: '川下', at: [AT.down[0] - 0.01, AT.down[1] + 0.86, AT.down[2] + 0.33], size: 0.56, vertical: true, style: 'paint', color: '#efe6cf', where: 'river stone 川下', notice: 90, when: up('down') }));
    s.sign({ id: 'isle', text: '島', at: v3ish(ISLE.at), size: 0.6, drawn: false, touch: false, notice: 60, where: 'old stone on the island', when: () => this.after(3) && this.state < 8 });
    this.ctx.interact({ id: 'isle', at: { pos: this.isleAt }, lift: 0, r: 0.75, remote: true, priority: 0.05, quiet: true, sign: '島', when: () => !this.busy && !this.trip && this.state >= 3 && this.state < 8, use: async () => { audio.sfx('tok'); this.g.confirm('島', 'old stone on the island', { at: [this.isleAt.x + 1.5, this.isleAt.y + 0.5, this.isleAt.z] }); if (++this.knocks % 3 === 0) await this.knocksBack(); else void this.her.play('nod'); } });
    const [cx, cy, cz] = AT.crank; for (const [id, c, h] of [['crank.up', '上', 1.33], ['crank.down', '下', 0.27]] as const) o.set(id, s.sign({ id, text: c, at: [cx, cy + h, cz + 0.150], size: 0.42, style: 'paint', color: '#efe6cf', where: 'stone with a lever', when: up(id) }));
  }

  /** Everything else that answers a tap. What is only there for fun calls nobody (quiet). */
  private things(): void {
    const { ctx } = this, can = (a: number, b: number) => () => !this.busy && !this.trip && this.state >= a && this.state <= b;
    ctx.interact({ id: 'crank', at: this.crank, lift: 0, r: 0.8, stand: [-4.75, 9.1], priority: 0.05, when: can(3, 3), use: () => { void this.turnCrank(); } });
    ctx.interact({ id: 'crank2', at: this.crank, lift: 0, r: 0.8, remote: true, quiet: true, priority: 0.05, when: () => can(4, 4)() && this.stop < 1, use: () => { void this.turnCrank(); } }); // from the boat, as long as it lies beside it: splash
    ctx.interact({ id: 'nagi', at: this.nagi, lift: 1.0, r: 0.85, remote: true, quiet: true, priority: -0.1, when: can(1, 9), use: () => this.greet() });
    ctx.interact({ id: 'bag', at: ctx.player, lift: 0.45, r: 0.42, remote: true, quiet: true, priority: 0.12, when: () => !this.busy && !this.trip && this.state >= 1 && !this.g.is('bag'), use: () => this.bag() });                   // once; from then on a click there calls the fox, as everywhere
    for (const [i, p] of AT.posts.entries()) ctx.interact({ id: `post${i}`, at: [p[0], 2.4, p[2]], r: 1.5, remote: true, quiet: true, priority: -0.2, when: can(3, 9), use: () => this.bridge() });
    ctx.interact({ id: 'logs', at: { pos: new Vector3(-6.2, 0.4, -2.8) }, lift: 0, r: 2.6, remote: true, when: () => this.state === 6 && (!this.busy || this.bowing), use: () => { void this.bow(); } }); // (it must not wait for the end: the next click is the next bow)
    ctx.interact({ id: 'heron', at: this.heron, lift: 0.9, r: 0.6, remote: true, quiet: true, priority: -0.1, when: can(3, 9), use: async () => { this.heron.pose = 'tuck'; audio.sfx('crow', { gain: 0.3, pitch: -4 }); await ctx.wait(1.6); this.heron.pose = 'stand'; } });
    // the island with the open eye: it blinks, very slowly, and something in there hums
    ctx.interact({ id: 'kame.up', at: [ISLE.at[0], 4.4, ISLE.at[2]], r: 3.4, remote: true, quiet: true, priority: -0.3, when: can(9, 9), use: async () => { const t = this.turtle; audio.sfx('purr', { pitch: -14 }); t.tilt = 0.14; t.lid = 0.1; await ctx.wait(0.8); t.lid = 1; await ctx.wait(0.5); t.tilt = 0; } });
    ctx.interact({ id: 'way.up', at: [AT.up[0], 2.0, AT.up[2]], r: 1.7, remote: true, priority: 0.3, sign: '川上', when: can(9, 9), use: () => this.upstream() });
    ctx.interact({ id: 'way.hill', at: [4.6, 5, -40], r: 5, remote: true, quiet: true, priority: -0.4, when: can(9, 9), use: () => this.upstream() }); // "towards the mountain": then a click on the mountain is the way, too
    ctx.interact({ id: 'way.down', at: [AT.down[0], 0.85, AT.down[2]], r: 1.0, remote: true, priority: 0.3, sign: '川下', when: can(9, 9), use: () => this.downstream() });
  }
  private help(): void {
    const { g, h } = this, at = (p: V3) => p, word = (id: string) => h.words.get(id)!, hook = (id: string): V3 => { const b = h.boards.get(id)!; return [b.pos.x, b.pos.y - b.size * 0.8, b.pos.z + 0.2]; }, plate = (id: string) => h.boards.get(id)!.def.thing!, has = (id: string): boolean => h.held?.def.id === id, hand = { pos: this.her.pos, lift: 1.2 }; // (with the lights in her hand the talk is about the board, not about who says the word)
    const show = (id: string, b: string) => async () => { const W = word(id); if (W.board === h.boards.get(b)) return; W.def.say?.(); h.speak(W); await this.ctx.wait(0.6); h.hang(W, h.boards.get(b)!); };
    const hear = (id: 'ki' | 'kawa', sign: string, n: number) => g.hint({ id, open: () => this.state === n && !this.busy && (id === 'ki' ? this.lightK : this.light2K) > 0, look: () => (has(id) ? { at: hook(id), thing: plate(id) } : { at: { pos: word(id).pos }, thing: word(id).def.thing }), think: () => (has(id) ? null : { a: { pos: word(id).pos }, aName: word(id).def.thing, b: hook(id), bName: 'hook under the board' }), show: show(id, id), about: { verb: 'hang a heard word', needs: [sign], kanji: sign, funny: id === 'ki' ? 'one light, one hook' : 'two lights on one hook: one of them falls into the river' } as never });
    hear('ki', '木', 0); hear('kawa', '川', 1);
    g.hint({ id: 'crank', open: () => this.state === 3 && !this.busy, look: () => ({ at: { pos: this.crank.pos }, thing: 'stone with a handle' }), think: () => ({ a: { pos: this.boat.pos }, aName: 'boat that does not move', b: { pos: this.crank.pos }, bName: 'stone at the end of its rope' }), show: () => this.turnCrank(), about: { verb: 'turn a crank', needs: ['上', '下'], kanji: '上', funny: 'splash: Nagi is wet' } as never });
    // one passenger at a time; four small leaves in the strip, one for each who is home
    const HELD = { kachi: 'lights ka sa in your hand', crab: 'lights ka ni in your hand', gama: 'lights ni wa in your hand', frogs: 'lights tsu ki in your hand' } as const satisfies Record<RiderId, string>;
    const now = (): RiderId => this.turn ?? 'kachi', to = (): string => this.four.def.is[now()];
    g.hint({ id: 'four', open: () => this.state === 4 && !this.busy && !!this.turn, look: () => (has(now()) ? { at: hand, thing: HELD[now()] } : { at: { pos: word(now()).pos }, thing: word(now()).def.thing }), think: () => ({ a: has(now()) ? hand : { pos: word(now()).pos }, aName: has(now()) ? HELD[now()] : word(now()).def.thing, b: hook(to()), bName: plate(to()) }), show: () => show(now(), to())(),
      about: { verb: 'hang a heard word', needs: ['か', 'わ', 'き'], kanji: '月', funny: 'a wave, and seaweed on every head' } as never, count: () => ({ of: 4, done: this.four.count }) });
    g.hint({ id: 'wani', open: () => this.state === 6 && !this.busy, look: () => ({ at: at(LAND.wani.board), thing: plate('wani') }), think: () => ({ a: at(LAND.wani.board), aName: 'board beside the water', b: [-6.2, 0.4, -2.8], bName: 'logs that swim by themselves' }), show: () => this.bow(), about: { verb: 'read a word', needs: ['わ', 'に'], kanji: null, funny: null } as never });
    g.hint({ id: 'kame', open: () => this.state === 7 && !this.busy && !this.kame.done && this.lightK > 0, look: () => (has('kame') ? { at: hook('kame'), thing: 'board on the island' } : { at: { pos: word('kame').pos }, thing: 'two lights over the island' }), think: () => (has('kame') ? null : { a: { pos: word('kame').pos }, aName: 'two lights over the island', b: hook('kame'), bName: 'board on the island' }), show: () => show('kame', 'kame')(), about: { verb: 'hang a heard word', needs: ['か'], kanji: '島', funny: 'the boulder twitches' } as never });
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
    if (this.trip) { this.haste = 3; this.boat.haste = 3; audio.sfx('pole', { gain: 0.5 }); this.ctx.after(1.4, () => { this.haste = 1; this.boat.haste = 1; }); return true; }
    if (!i && (this.h.held || this.h.wants)) { this.h.release(); this.h.wants = null; } return false;
  }

  // ═══════════════════════════════════════════════════════════════ where we are

  get state(): number {
    const g = this.g; if (!this.two.right('ki')) return 0; if (!this.two.done && !this.ctx.named('かわ')) return 1; if (!g.is('up')) return 3; if (!this.four.done) return 4;
    if (!g.is('wani')) return 6; if (!this.kame.done || !g.is('eye')) return 7; return g.is('risen') ? 9 : 8;
  }
  /** Is state n over? */
  after(n: number): boolean { return this.state > n || (this.state === n && this.passed >= n); }
  private passed = 0;
  /** Whose turn it is to say where he wants to go. */
  private turn: RiderId | null = null;
  private next(): (typeof ROUND)[number] | null { return ROUND.find((r) => !this.four.right(r.id)) ?? null; }
  /** Where the boat lies: -1 the pier, 0 … 3 the landings in the order of ROUND. */
  private stop = -1;

  /** Everything as it stands when state n begins. */
  place(n: number): void {
    const { ctx, nagi, boat, sky, water, turtle, h, four } = this, her = this.her, wet = n >= 3, woke = this.g.is('woke'), home = (id: RiderId): boolean => n > 4 || (n === 4 && four.right(id)), aboard = n === 4 && ctx.flags.is(`${ctx.id}.queue`), moonlit = home('frogs');
    const give = (w: string): void => { if (!ctx.named(w)) { ctx.flags.set(`named.${ctx.id}.${w}`, true); ctx.reveal.set(ctx.ch(w), 1); } }; for (const [w, i] of WORDS) if (n > i) give(w); for (const r of ROUND) if (home(r.id)) give(LAND[r.board].word);       // she left in the middle of a flood
    sky.night = wet ? 1 : 0; water.speed = wet ? 1 : 0; ctx.mood.set({ ...NIGHT, ...(wet ? OPEN : CLOSED), ...(moonlit ? MOONLIT : {}) }); water.mist = 1; sky.mist = wet ? 1 : 2; this.unveil(wet ? 1 : 0);
    this.crocs.visible = this.crabs.visible = wet;                                       // dark eyes would look through the mist
    sky.moon = water.moon = moonlit ? 1 : 0; this.lightK = this.light2K = 0; this.meK = 0; this.turn = null; this.passed = n >= 3 ? n : 0;
    audio.layers(n >= 6 ? 6 : n >= 4 ? 2 + four.count : n >= 3 ? 1 : 0, 6); this.air(moonlit ? 6 : n);
    boat.carrier = null; boat.sail(0); boat.moor(AT.boat, P2); boat.seat(nagi, 'stern'); nagi.staff = 'hands'; nagi.settle(woke || n > 1 ? 'ride' : 'nap'); if (!woke && n < 2) { nagi.staff = 'stuck'; nagi.stick = [-0.40, 0.02, -0.15]; } nagi.aim = this.aim; nagi.fury = nagi.hush = 0; nagi.tempo = 1;
    this.crank.set(n >= 4 ? 1 : 0); this.crank.rope.visible = n <= 3; this.crank.rope.slack = 0.8;
    for (const r of this.riders.values()) { r.in = false; for (const q of r.who) { q.a.nav = null; q.a.lookAt(null); this.boat.unseat(q.seat); q.a.place([-21, DECK, 8.6], P2); } }
    this.boat.unseat('her'); this.boat.unseat('bow');
    this.umb.open.fill(home('kachi') ? 1 : 0); this.brolly = this.g.num('splash') >= 5; this.umb.open[13] = this.brolly ? 1 : 0; this.crabs.cheer = 0; this.crocs.awake = this.crocs.up = this.crocs.bow = 0; LOGS.drift.forEach(([x, z, yaw], i) => Object.assign(this.crocs.to[i], { x, z, yaw })); this.door.open = n > 0 ? 1 : 0; this.weed.k = 0;
    this.heron.place(AT.heron, 0.6); this.heron.pose = 'stand'; this.kachi.side = 1; this.kachi.settle('stand'); for (const f of Object.values(this.frogs)) f.settle('stand');
    turtle.place(ISLE.at, ISLE.yaw); turtle.set({ lid: 0, rise: 0, neck: 0, swim: 0, stone: 0, birds: 0 }); this.tiny.visible = true; if (n < 4) this.crab.place([0, -9, 0]);
    // what stands on the boards and stones: only what she has heard, and what is asked now
    for (const id of h.boards.keys()) h.sleep(id); const read = (...ids: string[]): void => { for (const id of ids) { void h.wake(id, 0); h.rest(id); } }; if (n > 0) read('ki'); if (n > 1) read('kawa'); for (const r of ROUND) if (home(r.id)) read(r.board); if (home('kachi')) read('stand'); if (n > 6) read('wani'); if (n > 7) read('kame');
    this.blank([...this.old.keys()]); if (wet) this.carve(['crank.up', 'crank.down']); if (moonlit) this.carve(['tsuki']); if (n >= 9) this.carve(['up', 'down']);
    if (n >= 4) for (const r of this.riders.values()) if (home(r.id)) for (const [i, q] of r.who.entries()) { const [p, yaw] = this.home(r.id, i); q.a.place(p, yaw); if (r.id === 'frogs') (q.a as Frog).settle('moon'); } else if (aboard) { r.in = true; for (const q of r.who) { this.boat.seat(q.a, q.seat); this.sits(q.a); } } else if (r.id === 'crab') this.crab.place(this.crank.hook);
    this.stop = -1; if (aboard) { const i = ROUND.findIndex((r) => !four.right(r.id)) - 1; if (i >= 0) { const [x, z, yaw] = STOP[i]; boat.moor([x, 0, z], yaw); this.stop = i; } this.take(); }
    if (n >= 6) {
      this.crocs.awake = n >= 7 ? 1 : 0; this.crocs.up = n >= 7 ? 1 : 0.25; (n >= 7 ? LOGS.aside : LOGS.bar).forEach(([x, z, yaw], i) => Object.assign(this.crocs.to[i], { x, z, yaw }));
      const at = n === 6 ? WAY.wani[2] : WAY.kame[5]; boat.moor([at[0], 0, at[1]], n === 6 ? 0.12 : 2.02); this.take(); this.stop = 4;
    }
    if (n >= 8) turtle.set({ lid: 1 });
    if (n >= 9) { turtle.set({ lid: 1, rise: 1, neck: 1, swim: 0, stone: 1, birds: 1 }); this.ride(); this.plateK = 1; this.tiny.visible = false; water.islet(1, 0, 90, 0.1, 0.1); void h.wake('door', 0); } else { this.plateK = 0; water.islet(1, ISLETS[1].x, ISLETS[1].z, ISLETS[1].rx, ISLETS[1].rz); }
    this.veil.k = n >= 6 ? 0.6 : 1; this.veil.snap(); this.umb.snap(); this.crocs.snap(); this.door.snap(); turtle.update(0); this.boards();
    if (!aboard && n < 6) { ctx.app.rooted = false; this.aboard = false; her.settle('stand'); }
    this.fence.on = n === 0; ctx.nav.touch(); if (n === 0 && her.pos.x > -10) her.place([-12.4, DECK, 8.6], -2.4);
    ctx.cam.cut(n === 0 ? 'tree' : n === 1 ? 'pier' : n === 3 ? 'crank' : aboard ? this.next()!.shot : n === 4 ? 'board' : n === 6 ? 'wani' : n === 7 ? 'kame' : n === 8 ? 'eye' : 'main');
    h.refresh(true);
  }
  /** What can be heard around her: nothing until the river runs; then water and a cricket or two; and when the moon is back, the whole shore. */
  private air(n: number, sec = 3): void { audio.loop('river', n >= 3 ? 0.34 : 0, sec); audio.loop('crickets', n >= 6 ? 0.30 : n >= 3 ? 0.14 : 0, sec); audio.loop('frogs', n >= 6 ? 0.14 : 0, sec); }
  /** Where everybody stays from then on. */
  private home(id: RiderId, i: number): readonly [V3, number] {
    if (id === 'kachi') return [[LAND.raft.at[0] - 1.45, 0.30, LAND.raft.at[1] + 0.65], 0.1]; if (id === 'crab') return [[LAND.crab.at[0] - 0.15, this.land.crab(LAND.crab.at[0] - 0.15, 1.15) + 0.02, 1.15], 0.1];
    if (id === 'gama') return [[13.1, this.land.garden(13.1, -11.9), -11.9], 0.1];
    const p = ([[-7.55, -11.75], [-6.35, -11.55], [-5.35, -11.95]] as const)[i]; return [[p[0], this.land.moon(p[0], p[1]) + 0.02, p[1]], [0.25, 0.05, -0.2][i]];
  }
  private sits(a: Actor): void { if (a === this.kachi || a === this.gama) (a as Kachi).settle('sit'); else if (a instanceof Frog) a.settle('stand'); }

  /** Tests and pictures: go straight to the beginning of state n. */
  jump(n: number): void {
    const f = this.ctx.flags, id = this.ctx.id, done = (h: HeardSet, on: boolean, some: readonly string[] = []) => { if (on) h.finish(); else { h.rules.save.done = h.rules.save.told = false; h.rules.save.on = Object.fromEntries(some.map((w) => [w, h.def.is[w]])); } for (const w of h.def.words) { const W = this.h.words.get(w)!, yes = on || some.includes(w); if (W.board) W.board.word = null; W.board = yes ? this.h.boards.get(h.def.is[w])! : null; if (W.board) W.board.word = W; } };
    for (const [i, m] of [[0, 'woke'], [3, 'up'], [4, 'tour'], [6, 'wani'], [7, 'eye'], [8, 'risen']] as const) f.set(`${id}.${m}`, n > i); f.set(`${id}.queue`, n > 4); done(this.two, n > 1, n > 0 ? ['ki'] : []); done(this.four, n > 4); done(this.kame, n > 7);
    const word = (w: string, on: boolean): void => { f.set(`named.${id}.${w}`, on); this.ctx.reveal.set(this.ctx.ch(w), on ? 1 : 0); }; for (const [w, i] of WORDS) word(w, n > i); for (const r of ROUND) word(LAND[r.board].word, n > 4);
    this.ctx.script.clear(); game.lex.confirm(['き', 'か', 'わ', 'に', 'つ', 'さ', 'め'].slice(0, n > 7 ? 7 : n > 4 ? 6 : n > 1 ? 3 : n > 0 ? 1 : 0), 'jump'); this.busy = true; this.trip = false; this.place(n); void this.run(n);
  }
  async run(n: number): Promise<void> {
    switch (n) { case 0: return this.rap(); case 1: case 2: return this.haystack(); case 3: return this.stuck(); case 4: return this.queue(); case 5: case 6: return this.logs(); case 7: return this.kame.done ? this.eye() : this.knock(); case 8: return this.wakes(); default: return this.fork(); }
  }
  async start(): Promise<void> {
    const n = this.state; this.busy = true; if (n > 4 && !this.g.is('tour')) this.g.mark('tour'); this.place(n); this.her.nose = n >= 1 ? 0.6 : 1;
    if (n > 0 || this.ctx.behind) await this.ctx.opened; await this.run(n);
  }

  // ═══════════════════════════════════════════════════════════════ small helpers

  /** Waits like the water does: tapping hurries it. */
  private rest(sec: number): Promise<void> { let left = sec; return this.ctx.until(() => (left -= this.dt * (this.trip ? this.haste : 1)) <= 0); }
  private readonly hover: [number, number, number] = [0, 0, 0];
  private floating(): V3 { const s = Math.sin(this.t * 2.2), P0 = this.hover; P0[0] = this.light.x; P0[1] = this.light.y + s * 0.03; P0[2] = this.light.z; return P0; }
  private meK = 0;
  /** Nagi points the pole at something and says it again. */
  private point(p: V3, up: number, pose: 'pole' | 'ride'): void { this.aim.set(p[0], p[1] + up, p[2]); this.nagi.settle(pose); const n = this.nagi; this.ctx.after(0.05, () => { void n.play('tap'); }); this.ctx.after(3.2, () => { if (n.base === 'pole' && !this.busy) n.settle('ride'); }); }
  /** A sound was heard: the pole taps, a ring opens on the water. */
  private tapped(sign: string): void { void sign; const n = this.nagi; if (n.base === 'pole') { void n.play('tap'); audio.sfx(this.water.speed > 0 ? 'pole' : 'knock', { gain: 0.7 }); } else audio.sfx('pole', { gain: 0.35 }); this.water.ring(n.pos.x + 0.6, n.pos.z + 1.5, 0.7); }
  private async hop(a: Actor, to: (o: Vector3) => void, sec: number, h: number, yaw?: () => number): Promise<void> {
    a.stop(); a.nav = null; const x = a.pos.x, y = a.pos.y, z = a.pos.z, y0 = a.yaw, p = new Vector3();
    await this.ctx.tween(sec, (k) => { to(p); a.pos.set(x + (p.x - x) * k, y + (p.y - y) * k + Math.sin(k * Math.PI) * h, z + (p.z - z) * k); if (yaw) a.yaw = y0 + turnBy(y0, yaw()) * k; }, ease.linear);
  }
  private async board(r: Rider): Promise<void> {
    await Promise.all(r.who.map(async (q, i) => { await this.ctx.wait(i * 0.13); const s = SEATS[q.seat]; await this.hop(q.a, (o) => this.boat.point(s.at[0], s.at[1], s.at[2], o), 0.62, 0.95, () => this.boat.yaw + s.yaw); this.boat.seat(q.a, q.seat); this.sits(q.a); this.boat.bump(0.05 * (i % 2 ? -1 : 1), q.a === this.gama ? 0.22 : 0.08); audio.sfx(q.a === this.gama ? 'thud' : 'step', { on: 'wood', gain: 0.6 }); this.water.ring(this.boat.pos.x, this.boat.pos.z + 1.3, 0.5); })); r.in = true;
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
    crank.update(dt, t); this.veil.update(dt, this.sky.night); this.weed.update(dt, t);
    boat.point(0, 0.55, -3.55, v); crank.rope.from.copy(v); crank.rope.to.set(AT.davit[0], 0.05, AT.davit[2]);
    water.shine(79, boat.lamp.x, boat.carrier ? 0 : boat.lamp.y, boat.lamp.z, boat.carrier ? 0 : 1.15 * this.sky.night, 0.52);
    water.wake(boat.pos.x, boat.pos.z, boat.yaw, boat.carrier ? 0 : Math.min(1, boat.speed / 3));
    for (let i = 0; i < 3; i++) { const f = this.choir[i]; f.signAt(v, q0); P0[0] = v.x; P0[1] = v.y; P0[2] = v.z; Q0[0] = q0.x; Q0[1] = q0.y; Q0[2] = q0.z; Q0[3] = q0.w; this.bellies.place(i, P0, Q0, f.signSize); }
    this.stoneSign();
    if (this.crank.k > 0.5) { this.wet -= dt; if (this.wet < 0) { this.wet = 0.35 + (t % 0.4); this.drops.fall(crank.hook.x, crank.hook.y - 0.5, crank.hook.z, 0.03); } }
    if (this.turtle.up > 0.002 || this.turtle.swim > 0) this.boards(); if (this.star.visible) { this.turtle.body.point('head', STAR, this.star.position); this.star.rotation.y = this.turtle.yaw; }
    this.shima();
    if (this.brolly) { const q = this.umb.body.list[13], p = this.nagi.pos, a = this.nagi.yaw, r = this.umb.list[13].at; q.x = p.x - Math.sin(a) * 0.26 - r[0]; q.y = p.y + 1.80 - r[1]; q.z = p.z - Math.cos(a) * 0.26 - r[2]; }
    // the crab holds on to whatever goes up
    if (this.holding) this.crab.pos.copy(crank.hook);
  }
  /** Five times wet: she has put up an umbrella, and she keeps it. */
  private brolly = false;
  private holding = false; private readonly choir: Frog[] = []; private readonly plateOn = new Float32Array(7).fill(-1);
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

  // ═══════════════════════════════════════════════════════════════ 0: somebody knocks

  /** While she thinks, whoever has said it says it again. Never while the light is in her hand. */
  private async repeat(n: number, every: number, f: () => void): Promise<void> { for (let left = every; this.state === n && !this.ctx.gone; ) { await this.ctx.wait(0.5); if (this.state !== n || this.ctx.gone) return; if (this.busy || this.h.held) { left = every; continue; } if ((left -= 0.5) <= 0) { left = every; f(); } } }
  /** A small door opens in the tree she can read. Somebody knocks on the wood and says one sound. It hangs in the air with the sound written on it, and on the board under the tree the brush writes one sign. One light, one board: that is all there is. */
  private async rap(): Promise<void> {
    const { ctx, g, h, door } = this, n = AT.nest, gone = (): boolean => this.state !== 0 || ctx.gone; this.passed = 0; await ctx.opened; void g.tell('act2.open'); await ctx.wait(0.6); if (gone()) return;
    door.open = 1; audio.sfx('open', { gain: 0.6 }); await ctx.wait(0.5); door.peck = 4; await ctx.wait(0.95); if (gone()) return;
    this.mouth.set(n[0] + 0.1, n[1] + 0.35, n[2] + 0.4); void this.bird.say({ text: 'き！', romaji: 'ki!' }, { now: true }); h.speak(h.words.get('ki')!); void h.wake('ki', 0.6); await this.fly(this.mouth, [n[0] + 1.25, n[1] - 0.15, n[2] + 1.35], false, 0.9); if (gone()) return;
    this.busy = false; h.refresh(); g.show('carry', { to: ['word:ki', 'board:ki'], until: () => this.state !== 0 }); void this.repeat(0, 7, () => { door.peck = 2; h.speak(h.words.get('ki')!); });
  }
  /** It hangs there, and the tree has its sound and its green back. */
  private async tree(): Promise<void> {
    const { ctx, g, h, door } = this, b = STONES.ki.board; this.busy = true; this.lightK = 0; void this.her.play('delight'); void this.her.turnTo([b[0], b[2]]); door.peck = 4; audio.sfx('leaves'); void ctx.name('き', [b[0], 1.2, b[2]], { seconds: 2.4 });
    await ctx.wait(0.6); this.slip('木', 'き', [b[0] + 0.5, b[1] + 1.55, b[2]]); g.sound('木', 'river stone 木'); await ctx.wait(0.9); h.rest('ki'); this.fence.on = false; ctx.nav.touch(); await this.run(1);
  }

  // ═══════════════════════════════════════════════════════════════ 1: a haystack, and the river

  private async greet(): Promise<void> {
    const { nagi, ctx, h, turn } = this, n = this.state; if (n === 1) { const w = h.words.get('kawa')!; h.speak(w); w.def.say?.(); return; } if (n === 4 && turn) { const w = h.words.get(turn)!; h.speak(w); w.def.say?.(); return; }
    nagi.lookAt(this.her); await nagi.play((['shake', 'sniff', 'oar', 'count'] as const)[this.greeted++ % 4]); await ctx.wait(0.2); nagi.lookAt(null);
  }
  private greeted = 0;
  private async bag(): Promise<void> { const { her } = this; this.g.mark('bag'); her.nose = 1; void this.g.tell('s21.bag'); audio.sfx('fox', { gain: 0.5 }); if (Math.hypot(her.pos.x - this.nagi.pos.x, her.pos.z - this.nagi.pos.z) < 3.2 && !this.nagi.act) { this.nagi.lookAt(her); await this.nagi.play('sniff'); this.nagi.lookAt(null); } else await her.play('pat'); her.nose = 0.6; }
  /** はし？ ない！ */
  private async bridge(): Promise<void> {
    const { nagi } = this, fury = nagi.fury, base = nagi.base; nagi.settle('row'); nagi.fury = 1; nagi.tempo = 3.2; audio.sfx('row'); void this.say.say('n.hashi', { now: true }); for (let i = 0; i < 5; i++) { this.boat.bump(0.05 * (i % 2 ? 1 : -1), 0.05); await this.ctx.wait(0.42); } nagi.tempo = 1; nagi.fury = fury; nagi.settle('innocent'); await this.ctx.wait(1.6); nagi.settle(base === 'innocent' ? 'ride' : base);
  }
  /** Something flies from a mouth to where it can be taken. */
  private async fly(from: Vector3, to: V3, second = false, sec = 1.2): Promise<void> { const L = second ? this.light2 : this.light, on = (k: number): void => { if (second) this.light2K = k; else this.lightK = k; }; L.copy(from); on(0.01); const x = from.x, y = from.y, z = from.z, up = Math.min(1.1, sec * 0.7); this.h.refresh(); await this.ctx.tween(sec, (k) => { L.set(x + (to[0] - x) * k, y + (to[1] - y) * k + Math.sin(k * Math.PI) * up, z + (to[2] - z) * k); on(Math.max(0.01, k)); }); }
  /** At the end of the pier a haystack sneezes and is a woman. She has seen the fox. Then she knocks on the river with her pole: it is paper. Two sounds, two signs. */
  private async haystack(): Promise<void> {
    const { ctx, g, h, nagi, her } = this, b = STONES.kawa.board, gone = (): boolean => this.state !== 1 || ctx.gone; this.busy = true; this.passed = 1;
    if (!g.is('woke')) {
      this.frame('pier', 1.5); await ctx.wait(0.3); audio.sfx('leaves', { pan: 0.4 }); this.boat.bump(0.05, 0.05); void nagi.play('emerge'); await ctx.wait(0.6); void her.play('surprise'); await ctx.wait(1.1); if (gone()) return;
      nagi.settle('ride'); nagi.staff = 'hands'; nagi.lookAt(her); void her.turnTo(nagi.pos.x > her.pos.x ? P2 : -P2); g.mark('woke'); her.nose = 1; void this.say.say('n.first', { now: true }); /* the most important sentence of this act (IV-3 turns it round): it runs on while she already points at the river */ void nagi.play('toFox'); await ctx.wait(1.1); g.keep('nagi'); if (gone()) return; void nagi.play('toHer'); await ctx.wait(1.1); if (gone()) return;
    } else { this.frame('pier', 1.4); await ctx.wait(0.8); }
    nagi.lookAt(null); this.aim.set(-3.4, 0.05, 6.9); nagi.settle('pole'); await ctx.wait(0.5); if (gone()) return; void nagi.play('tap'); audio.sfx('knock', { gain: 0.8 });
    this.mouth.set(-3.4, 0.4, 6.9); h.speak(h.words.get('kawa')!); void h.wake('kawa', 0.7); await this.fly(this.mouth, [b[0] - 4.1, 1.95, b[2] + 1.7], true, 0.9); nagi.settle('ride'); if (gone()) return;
    this.busy = false; h.refresh(); g.show('count', { to: ['word:kawa', 'board:kawa'], until: () => this.state !== 1 }); void this.repeat(1, 8, () => { const w = h.words.get('kawa')!; h.speak(w); w.def.say?.(); }); void g.tell('s21.arrive');
  }
  /** Two lights on one hook: one of them falls into the river. It goes tok: paper. */
  private squeaks(id: string, b: string): void { const p = this.h.boards.get(b)!.pos; audio.sfx('creak', { pitch: 7, gain: 0.5 }); this.ctx.after(0.3, () => { audio.sfx(id === 'kawa' ? 'tok' : 'creak', { gain: 0.5, pitch: 4 }); this.water.ring(p.x + 0.4, p.z + 0.8, 1); }); if (this.g.is('woke')) void this.nagi.play('shake'); else this.door.peck = 2; }
  /** The first words with a sound: she has hung them, the world has answered, and a slip says what it was. Picture, sound and meaning together for the first time. (Until now nothing said it, and a beginner did not know かわ an hour later.) */
  private slip(kanji: string, kana: string, at: V3): void { const w = game.lookup(kanji); if (w?.state === 'known' && w.meaning) game.ui.label({ at, kanji, kana, meaning: w.meaning, seconds: 3.6 }); }
  /** The first big flood. */
  private async river(): Promise<void> {
    const { ctx, g, h, sky, water, boat, nagi } = this; this.busy = true; this.light2K = 0; void this.her.turnTo([0, 0]);
    await ctx.cutscene(async () => {
      this.crocs.visible = this.crabs.visible = true; audio.cue('colour'); const from: V3 = [STONES.kawa.stone[0], 0, STONES.kawa.stone[2]]; void ctx.name('かわ', from, { seconds: 3.4, reach: 74 }); void ctx.tween(2.4, (k) => { water.speed = k; }); this.air(3);
      void ctx.wait(0.4).then(() => { boat.bump(0.10, -0.22); nagi.play('surprise'); this.frame('main', 4.6); }); void ctx.mood.to(OPEN, 3.2); void ctx.tween(3.2, (k) => { sky.mist = 2 - k; this.unveil(k); }); void this.her.play('surprise');
      await ctx.wait(0.9); void ctx.tween(3.4, (k) => { sky.night = k; }, ease.linear); await ctx.wait(1.4); this.passed = 3; g.sound('川', 'river stone 川'); this.slip('川', 'かわ', [STONES.kawa.board[0] + 1.4, STONES.kawa.board[1] + 1.9, STONES.kawa.board[2]]); audio.layers(1, 6); await ctx.wait(2.2);
    }, { skip: true });
    sky.night = 1; water.speed = 1; sky.mist = 1; this.unveil(1); h.rest('kawa'); await this.run(3);
  }
  private frame(shot: string, sec: number): void { void this.ctx.cam.play(shot, sec); }

  // ═══════════════════════════════════════════════════════════════ 3: up, down

  private async stuck(): Promise<void> {
    const { ctx, nagi, crank, boat } = this, over = (): boolean => this.state !== 3 || this.busy || ctx.gone; this.passed = 3; crank.rope.visible = true; crank.rope.slack = 0.8; this.busy = false; nagi.settle('row'); nagi.tempo = 1.6; audio.sfx('row'); void this.pull(3);
    // From where she has hung the word she would be just outside the picture of the stone with the handle: she goes along (whoever closed the game in the great flood opened it without her)
    if (!this.aboard && !this.her.walking && this.her.pos.x < -7.2) void this.her.walkTo([-6.5, 9.05], { face: [AT.crank[0], AT.crank[2]] });
    await ctx.wait(0.9); if (over()) return; crank.rope.slack = 0; audio.sfx('creak'); boat.bump(0.06, 0.03); nagi.tempo = 2.6; nagi.fury = 0.8; this.frame('crank', 1.8); await ctx.wait(0.8); if (over()) return; this.carve(['crank.up', 'crank.down'], 0.6); await ctx.wait(1.8); if (over()) return; nagi.tempo = 3; nagi.fury = 1; await ctx.wait(1.4); if (over()) return;
    crank.rope.slack = 0.5; nagi.settle('ride'); await nagi.play('oar'); if (over()) return; void nagi.play('kick'); await ctx.wait(0.42); audio.sfx('thud', { gain: 0.6 }); await ctx.wait(1.6); if (!over()) nagi.settle('ride');
  }
  /** Every stroke pulls the ferry half a metre, and the rope pulls it back. */
  private async pull(n: number): Promise<void> { let last = 0; while (this.state === n && !this.busy && !this.ctx.gone) { await this.ctx.wait(0.05); if (this.nagi.base !== 'row') continue; const s = this.nagi.stroke; if (last < 0.3 && s >= 0.3) { audio.sfx('row', { gain: 0.6 }); this.boat.bump(0.02, 0.02); void this.ctx.tween(0.7, (k) => { if (!this.boat.moving && !this.busy) this.boat.pos.x = AT.boat[0] + Math.sin(k * Math.PI) * 0.16; }); } last = s; } }
  private turning = false;
  async turnCrank(): Promise<void> {
    if (this.turning) return; this.turning = true; const { ctx, crank, nagi, boat, g, crab } = this, up = crank.k < 0.5, first = this.state === 3 && up, her = this.her;
    try {
      if (!this.aboard) void her.play('reach'); audio.sfx('creak'); if (first) { this.busy = true; g.mark('up'); /* first of all: whoever leaves now finds everybody in the boat */ void this.come(); } await ctx.wait(0.2);
      if (up) {
        if (first) { crab.place(crank.hook); crab.yaw = 0.3; crab.claws = 1; this.holding = true; }
        audio.sfx('rise'); void ctx.wait(0.4).then(() => { this.drops.splash(AT.davit[0], 0.1, AT.davit[2], 14, 0.6); audio.sfx('splash', { gain: 0.5 }); }); await ctx.tween(1.1, (k) => crank.set(k), ease.back ?? ease.soft); audio.sfx('bolt', { gain: 0.5 }); 
        g.confirm('上', 'crank', { at: [crank.hub[0], crank.hub[1] + 0.5, crank.hub[2]] });
        if (first) { // the ferry shoots off like a cork, and comes back for the others
          crank.rope.visible = false; nagi.lookAt(crab); void nagi.play('surprise'); void this.say.say('n.crab', { now: true }); await ctx.wait(0.4); audio.sfx('whoosh', { gain: 0.6 }); this.frame('board', 1.8);
          boat.bump(-0.08, -0.05); void nagi.play('sitHard'); void ctx.wait(0.26).then(() => audio.sfx('thud')); const x0 = boat.pos.x; await ctx.tween(0.7, (k) => { boat.pos.x = x0 + (AT.boat[0] + 2.3 - x0) * k; }, ease.out ?? ease.soft); this.water.ring(boat.pos.x + 3.4, boat.pos.z, 1); await ctx.wait(0.1); void ctx.tween(1.0, (k) => { boat.pos.x = AT.boat[0] + 2.3 * (1 - k); }); await ctx.wait(0.55); /* they jump while it is still coming back */ nagi.lookAt(null); nagi.settle('ride'); this.holding = false; await this.run(4);
        }
      } else {
        audio.sfx('creak', { pitch: -3 }); await ctx.tween(0.35, (k) => crank.set(1 - k), ease.in ?? ease.soft); audio.sfx('splash'); this.drops.splash(AT.davit[0], 0.1, AT.davit[2], 40, 1.25); boat.bump(0.12, 0.14); nagi.lookAt(null); void nagi.play('splash'); ctx.after(0.28, () => { g.keep('dive', 'dive', { at: { pos: nagi.pos, lift: 1 }, r: 2.4 }); });
        g.confirm('下', 'crank', { at: [crank.hub[0], crank.hub[1] - 0.4, crank.hub[2]] }); const n = g.num('splash') + 1; g.mark('splash', n); await ctx.wait(1.2); void her.play('shake'); if (n === 5) { audio.cue('secret'); await nagi.play('shake'); audio.sfx('pof', { pitch: -2 }); this.brolly = true; this.umb.open[13] = 1; void nagi.play('laugh'); } else if (n > 5) audio.sfx('drum', { gain: 0.25, pitch: 7 });       // from now on it only drums on paper
      }
    } finally { this.turning = false; }
  }

  // ═══════════════════════════════════════════════════════════════ 4: four passengers, one after the other

  /** They have waited for a ferry for years: they come running along the pier before the anchor is up. */
  private coming = false;
  private async come(): Promise<void> {
    const { ctx, gama, kachi } = this; this.coming = true; const run = async (a: Actor, x: number, z: number, speed: number, late: number): Promise<void> => { a.nav = null; a.place([-13.4, DECK, z], P2); await ctx.wait(late); await a.walkTo([x, DECK, z], { free: true, face: P2, speed }); };
    const F = this.riders.get('frogs')!.who; await Promise.all([run(gama, -4.4, 8.55, 3.6, 0), ...F.map((q, i) => run(q.a, -5.6 - i * 0.75, 9.05 + 0.12 * (i % 2), 4.4, 0.35 + i * 0.22)), run(kachi, -7.9, 8.6, 3.4, 0.8)]);
  }
  /** Everybody jumps in, and so does she. */
  private async queue(): Promise<void> {
    const { ctx, g, kachi, crab, nagi } = this, key = `${ctx.id}.queue`; this.passed = 4; audio.layers(2 + this.four.count, 6); this.busy = true;
    if (!ctx.flags.is(key)) {
      if (!this.coming) { this.frame('board', 1.2); void this.come(); await ctx.wait(2.4); } if (crab.pos.y < 0) crab.place(this.crank.hook); const R = this.riders; void this.board(R.get('crab')!); await ctx.wait(0.25); void this.board(R.get('gama')!); await ctx.wait(0.3); void this.board(R.get('frogs')!); void this.climb(); await ctx.wait(0.45); await this.board(R.get('kachi')!); await ctx.until(() => this.aboard && [...R.values()].every((r) => r.in));
      ctx.flags.set(key, true); g.progress(); this.coming = false; kachi.lookAt(this.her); this.her.nose = 1; void this.actorSays.say({ text: 'てがみが いる！', romaji: 'tegami ga iru!' }, { now: true }); void kachi.play('surprise'); nagi.lookAt(this.her); await ctx.wait(0.4); ctx.after(1.3, () => { kachi.lookAt(null); nagi.lookAt(null); }); void g.tell('fox.name');
    }
    await this.ask();
  }
  /** The next one says where he wants to go; out there the boards that could be meant remember their signs, and the sounds she knows light up on them. */
  private async ask(): Promise<void> {
    const { ctx, h, g } = this, r = this.next(); if (!r) return; const w = h.words.get(r.id)!, i = ROUND.indexOf(r), gone = (): boolean => ctx.gone || this.state !== 4;
    this.frame(r.shot, 1.8); await ctx.wait(0.2); if (gone()) return; this.turn = r.id; const line = ({ kachi: null, crab: [this.say, 'n.kani'], gama: [this.toad, 'n.niwa'], frogs: [this.say, 'n.tsuki'] } as const)[r.id]; if (line) void line[0].say(line[1], { now: true }); /* (Kachi is still looking at the bag: his lights say it) */ h.speak(w); w.def.say?.();
    if (r.id === 'frogs') this.carve(['tsuki'], 0.8); const boards = ROUND.slice(0, i + 1).flatMap((x) => x.wakes).filter((b) => !ROUND.some((x) => x.board === b && this.four.right(x.id))); await Promise.all(boards.map(async (b, k) => { await ctx.wait(0.1 + k * 0.13); await h.wake(b, 0.6); })); if (gone()) return;
    this.busy = false; h.refresh(); if (i === 0) g.show('same', { to: [`word:${r.id}`, `board:${r.board}`], until: () => this.four.right(r.id) || this.state !== 4 }); void this.repeat2(r.id);
  }
  private async repeat2(id: RiderId): Promise<void> { await this.repeat(4, 9, () => { if (this.turn !== id) return; const w = this.h.words.get(id)!; this.h.speak(w); w.def.say?.(); }); }
  /** The willow has dripped on him for years. It still does. */
  private drip(): void { const k = this.kachi.pos; for (let i = 0; i < 3; i++) this.ctx.after(i * 0.18, () => { this.drops.fall(k.x + 0.08 * (i - 1), k.y + 2.0, k.z + 0.1, 0.05, k.y + 1.2); }); }
  /** That was it: the ferry goes there at once, he jumps out, and the place has its word and its colours back. */
  private async deliver(id: RiderId): Promise<void> {
    const { ctx, h, nagi, boat } = this, i = ROUND.findIndex((r) => r.id === id), r = ROUND[i], who = this.riders.get(id)!.who; this.busy = true; this.turn = null; this.crabs.cheer = 0; void nagi.play('nod'); for (const q of who) q.a.lookAt(LAND[r.board].board);
    if (this.crank.k < 0.5) void ctx.tween(0.6, (k) => this.crank.set(Math.max(this.crank.k, k))); const way = ROUND.slice(this.stop + 1, i + 1).flatMap((x) => WAY[x.board] as readonly V2[]), end = way[way.length - 1];
    if (end && Math.hypot(boat.pos.x - end[0], boat.pos.z - end[1]) > 1) { this.trip = true; audio.sfx('whoosh', { gain: 0.3 }); if (id === 'frogs') { this.frame('over', 1.5); void ctx.wait(1.5).then(() => { this.frame('moon', 1.8); }); } else this.frame(r.board, 2.4); if (id === 'gama') this.veil.k = 0.45; await this.sail(way, 7.2, 1.7); this.trip = false; } else this.frame(r.board, 1.5);
    this.stop = i; for (const q of who) q.a.lookAt(null); await ({ kachi: () => this.at_kachi(), crab: () => this.at_crab(), gama: () => this.at_gama(), frogs: () => this.at_frogs() })[id](); h.rest(r.board); this.g.progress(); if (this.next()) await this.ask();
  }
  /** Nagi counts them. */
  private count(): void { const n = this.four.count - 1; void this.nagi.play('count'); void this.say.say({ text: ['ひとつ', 'ふたつ', 'みっつ', 'よっつ'][n], romaji: ['hitotsu', 'futatsu', 'mittsu', 'yottsu'][n] }, { now: true }); }
  private async out(id: RiderId): Promise<void> { const r = this.riders.get(id)!; r.in = false; await Promise.all(r.who.map(async (q, i) => { await this.rest(i * 0.12); this.boat.unseat(q.seat); (q.a as Kachi).settle?.('stand'); const [p, yaw] = this.home(id, i); await this.hop(q.a, (o) => { o.set(...p); }, 0.6, 1.2, () => yaw); audio.sfx('step', { on: 'wood', gain: 0.5 }); })); this.boat.bump(0.08, -0.08); }
  /** The raft: twelve umbrellas, and one that fits a cupboard. */
  private async at_kachi(): Promise<void> {
    const { ctx, g, h, kachi, umb } = this, b = LAND.raft.board; audio.cue('colour'); void ctx.name('かさ', [b[0] - 0.8, 0.8, b[2]], { seconds: 1.7, reach: 11 }); g.confirm('かさ', 'raft', { at: [b[0], 3.0, b[2]] }); audio.layers(3, 6); this.count(); void this.out('kachi').then(() => kachi.play('joy')); void h.wake('stand', 0.6).then(() => { h.rest('stand'); });
    await ctx.wait(0.45); this.heron.pose = 'tuck'; for (let i = 0; i < 12; i++) { umb.open[i] = 1; audio.sfx('pof', { pitch: i * 0.9 - 3, gain: 0.5, pan: -0.4 + i * 0.07 }); await ctx.wait(0.085); } await ctx.wait(0.2); umb.open[12] = 1; audio.sfx('pon', { pitch: -4 }); this.heron.pose = 'stand'; ctx.after(0.7, () => { kachi.settle('stand'); void kachi.play('bow'); }); await ctx.wait(0.55);
  }
  /** The slate rock: somebody was missed. */
  private async at_crab(): Promise<void> {
    const { ctx, g, crab, crabs } = this, b = LAND.crab.board; audio.cue('colour'); void ctx.name('かに', [b[0], 0.8, b[2]], { seconds: 1.7, reach: 10 }); g.confirm('かに', 'slate rock', { at: [b[0], 3.0, b[2]] }); audio.layers(4, 6); this.count(); void this.out('crab').then(() => { crab.claws = 1; crab.clap = 1; });
    await ctx.wait(0.35); crabs.cheer = 1; for (let i = 0; i < 9; i++) audio.sfx('clap', { gain: 0.35, pitch: 6 + (i % 3), delay: i * 0.17 }); ctx.after(3.2, () => { crabs.cheer = crab.claws = crab.clap = 0; }); await ctx.wait(1.35);
  }
  /** The garden: one drop of water, and the green runs. */
  private async at_gama(): Promise<void> {
    const { ctx, g, gama } = this, b = LAND.garden.board; this.count(); void this.out('gama').then(() => gama.play('water')); await ctx.wait(0.75); audio.cue('colour'); void ctx.name('にわ', [13.4, 1.1, -11.3], { seconds: 2.0, reach: 13 }); g.confirm('にわ', 'red gate', { at: [b[0], 4.0, b[2]] }); audio.layers(5, 6); audio.sfx('grow'); await ctx.wait(1.5); this.veil.k = 1; ctx.after(1.4, () => { void gama.play('bow'); });
  }
  /** The moon rock: what was missing up there. */
  private async at_frogs(): Promise<void> {
    const { ctx, g, sky, water, frogs } = this, b = LAND.moon.board; this.count(); void this.out('frogs').then(() => { for (const f of Object.values(frogs)) f.settle('moon'); }); void ctx.name('つき', [b[0], 1.0, b[2]], { seconds: 1.8, reach: 12 }); g.confirm('つき', 'moon rock', { at: [b[0], 4.0, b[2]] }); audio.layers(6, 6); await ctx.wait(0.7);
    audio.cue('moon'); this.air(6, 5); this.veil.k = 0.25; /* the air clears when it comes back */ void ctx.mood.to(MOONLIT, 3.6); void ctx.tween(3.2, (k) => { sky.moon = Math.max(sky.moon, k); water.moon = Math.max(water.moon, k * k); }, ease.linear).then(() => { sky.moon = water.moon = 1; }); void this.her.play('delight'); await ctx.wait(1.5);
    void this.chorus.say({ text: 'る！ か！ え！', romaji: 'ru! ka! e!' }, { now: true }); ctx.after(1.9, () => { for (const f of Object.values(frogs)) void f.play('argue'); }); await ctx.wait(0.5);
  }
  /** Not there. The river has its own way of saying so. */
  private wrong = 0;
  private nope(id: RiderId, b: string): void {
    const { ctx, boat, water, h } = this, p = h.boards.get(b)!.pos; this.wrong++; for (const q of this.riders.get(id)!.who) void (q.a as Kachi).play?.('shake'); this.ctx.app.lens.look([p.x, p.y, p.z], 1.2, 0.9);
    if (b === 'kame') { audio.sfx('rap', { pitch: -13, gain: 1 }); audio.sfx('giantstep', { gain: 0.3, pitch: -4 }); ctx.cam.shake(0.07, 0.25); water.ring(ISLE.at[0] - 1.6, ISLE.at[2] + 1.8, 1); water.ring(ISLE.at[0] + 1.9, ISLE.at[2] + 1.5, 0.8); boat.bump(0.03, 0.03); ctx.after(0.5, () => { audio.sfx('snore', { gain: 0.5, pitch: -6 }); }); return; } // whatever that is, it does not want to be called that
    if (this.wrong % 2 === 1) { water.ring(boat.pos.x, boat.pos.z + 1.6, 1.2); audio.sfx('splash', { gain: 0.8 }); this.drops.splash(boat.pos.x, 1.4, boat.pos.z + 0.8, 34, 1.1); boat.bump(0.12, 0.10); this.weed.k = 1; ctx.after(2.0, () => { this.weed.k = 0; this.drops.splash(boat.pos.x, 1, boat.pos.z + 0.8, 10, 0.5); }); return; } // a wave, and seaweed on every head
    this.heron.pose = 'tuck'; audio.sfx('crow', { gain: 0.35 }); ctx.after(1.5, () => { this.heron.pose = 'stand'; });
  }

  // ═══════════════════════════════════════════════════════════════ 6: four logs

  /** Four logs come swimming, all by themselves, and lie down across the way. What they are stands on the board, and she knows both signs. Nagi would rather not say it. */
  private async logs(): Promise<void> {
    const { ctx, boat, nagi, crocs, h, g } = this, end = WAY.wani[2]; this.busy = true; this.passed = 6; if (!this.aboard) this.take(); if (!g.is('tour')) g.mark('tour'); for (const id of ['raft', 'crab', 'garden', 'moon', 'kame']) h.rest(id); void h.wake('wani', 0.7);
    crocs.awake = 0; crocs.up = 0.25; LOGS.bar.forEach(([x, z, yaw], i) => Object.assign(crocs.to[i], { x, z, yaw })); crocs.pace = 3.4;
    if (Math.hypot(boat.pos.x - end[0], boat.pos.z - end[1]) > 1) { this.trip = true; audio.sfx('bubble'); this.frame('wani', 2.4); await this.sail(this.stop < 3 ? [...ROUND.slice(this.stop + 1).flatMap((x) => WAY[x.board] as readonly V2[]), ...WAY.wani] : WAY.wani, 5.2, 1.4); this.trip = false; }
    this.veil.k = 0.6; this.stop = 4; nagi.settle('hatdown'); h.bright = 1e4; h.nod('wani'); this.busy = false; h.refresh(); void this.repeat(6, 5, () => { h.nod('wani'); });
  }
  /** One bow is enough. But whoever bows again gets a deeper one back, and nobody wants to be the first to stop: the fourth time there is nothing left of them but bubbles. */
  private bowing = false; private again = false;
  private async bow(): Promise<void> {
    if (this.bowing) { this.again = true; return; } if (this.state !== 6 || this.busy) return; const { ctx, g, her, crocs, nagi, boat, h } = this; this.busy = true;
    audio.hush(0.2, 0.3); h.read('wani'); await ctx.wait(0.7); this.frame('bows', 1.5); crocs.awake = 1; audio.sfx('pop', { pitch: 9 }); audio.sfx('pop', { pitch: 12, delay: 0.12 }); audio.sfx('pop', { pitch: 10, delay: 0.21 }); crocs.up = 1; void her.play('surprise'); await ctx.wait(0.8); audio.hush(1, 1.5); void nagi.play('hatup'); LOGS.fan.forEach(([x, z, yaw], i) => Object.assign(crocs.to[i], { x, z, yaw })); await this.shift('bow'); her.scarf.mood = 'flag'; crocs.up = 2.3; await ctx.wait(0.2);
    for (let n = 1; ; n++) {
      this.again = false; void her.play('bow', { speed: n > 2 ? 0.8 : 1 }); if (n > 2) boat.bump(0.05 * n, 0.03 * n); await ctx.wait(0.6); crocs.up = [1.2, 0.8, 0.3, 0][n - 1]; crocs.bow = [1.0, 1.4, 1.9, 2.3][n - 1]; audio.sfx('bubble', { pitch: -2 - n * 2 }); if (n > 1) audio.sfx('heart', { gain: 0.5, pitch: n * 2 });
      if (n === 1) { await ctx.wait(0.6); audio.cue('colour'); void ctx.name('わに', [LAND.wani.board[0] + 1, 0.4, LAND.wani.board[2]], { seconds: 2.4, reach: 13 }); g.confirm('わに', 'four logs', { at: [-3.9, 2.3, -4.2] /* over the open water: above its board it would lie outside this picture, and nobody would read it */ }); }
      if (n === 3) { void nagi.play('surprise'); ctx.after(0.5, () => { g.keep('bows'); }); }
      if (n === 4) { await ctx.wait(0.35); crocs.up = -3.6; crocs.awake = 0; audio.sfx('sink'); for (let i = 0; i < 6; i++) ctx.after(0.3 + i * 0.28, () => { const l = crocs.logs[i % 4]; this.water.ring(l.x + 0.4 * Math.sin(i), l.z + 0.9, 0.7); audio.sfx('bubble', { pitch: 3 + i, gain: 0.5 }); }); void nagi.play('laugh'); await ctx.wait(2.6); crocs.up = 1; crocs.awake = 1; crocs.bow = 0; audio.sfx('rise', { gain: 0.6 }); this.drops.splash(crocs.logs[1].x, 0.1, crocs.logs[1].z, 18, 0.8); void her.play('delight'); await ctx.wait(0.8); break; }
      await ctx.wait(0.7); crocs.bow = 0; crocs.up = 2.3 + 0.25 * n; /* taller than before: is that all? */ this.bowing = true; let left = 2.2; await ctx.until(() => this.again || (left -= this.dt) <= 0); this.bowing = false; if (!this.again) break;
    }
    crocs.up = 1; her.scarf.mood = 'free'; void this.shift('her'); h.bright = 0.01; h.rest('wani');
    LOGS.aside.forEach(([x, z, yaw], i) => Object.assign(crocs.to[i], { x, z, yaw })); audio.sfx('pool', { gain: 0.5 }); g.mark('wani'); await ctx.wait(0.25); await this.run(7);
  }

  // ═══════════════════════════════════════════════════════════════ 7: the last white thing

  private async knock(): Promise<void> {
    const { ctx, boat, nagi, h } = this, end = WAY.kame[5], gone = (): boolean => this.state !== 7 || ctx.gone; this.busy = true; this.passed = 7;
    if (Math.hypot(boat.pos.x - end[0], boat.pos.z - end[1]) > 1) { this.trip = true; nagi.settle('row'); nagi.hush = 1; nagi.tempo = 2.1; this.frame('kame', 3.2); await this.sail(WAY.kame.slice(0, 3), 5.0, 3); nagi.hush = 0; await this.sail(WAY.kame.slice(3), 6.2, 1.5); this.trip = false; }
    if (gone()) return; if (this.kame.right('kame')) { this.busy = false; void h.wake('kame', 0); void h.wake('me', 0.4); await this.hops(); return; }
    nagi.settle('pole'); this.aim.set(0.9, 0.75, -0.9); await ctx.wait(0.2); if (gone()) return; void nagi.play('tap'); audio.sfx('knock', { gain: 0.7 }); this.mouth.set(0.9, 1.4, -0.7); void this.say.say('n.kame', { now: true }); h.speak(h.words.get('kame')!); void h.wake('kame', 0); void h.wake('me', 0.6); await this.fly(this.mouth, [2.6, 4.0, 0.2], false, 0.8); if (gone()) return;
    if (nagi.base === 'pole') nagi.settle('ride'); this.busy = false; h.refresh(); void this.repeat(7, 8, () => { if (this.kame.right('kame')) return; const w = h.words.get('kame')!; h.speak(w); w.def.say?.(); });
  }
  /** かめ hangs, so she knows め. The same sound is always the same sign: its light hops over to the tiny board by itself, and there it hangs before an eye. */
  private async hops(): Promise<void> {
    const { ctx, h } = this, o = h.boards.get('kame')!.slots[1]; this.lightK = 0; ME_AT[0] = o.hx; ME_AT[1] = o.hy - 0.5; ME_AT[2] = o.hz + 0.15; this.twitch(); await ctx.wait(0.55); if (this.state !== 7 || this.kame.done) return; this.meK = 1; h.refresh(); audio.beat('め'); await ctx.wait(0.3); if (this.state === 7 && !this.kame.done) h.hang(h.words.get('me')!, h.boards.get('me')!);
  }
  /** Something behind the lid has heard it. */
  private twitch(): void { this.turtle.lid = 0.12; audio.sfx('thud', { gain: 0.5 }); this.ctx.after(0.35, () => { if (this.state === 7) this.turtle.lid = 0; }); }
  /** She writes it on the boulder. It is an eye. */
  private async eye(): Promise<void> {
    const { ctx, g, turtle, nagi } = this; this.busy = true; this.lightK = this.meK = 0; audio.hush(0, 0.5, 0.8); /* (the tune stops, the water goes on) */ nagi.lookAt(null); this.frame('eye', 1.7); await ctx.wait(1.5); if (nagi.base !== 'ride') nagi.settle('ride'); turtle.eye(v); const at: V3 = [v.x, v.y, v.z];
    await g.brush('め', { at: { pos: new Vector3(...at) } as never, size: 0.62 }); g.confirm('め', 'boulder', { quiet: true }); g.mark('eye'); await this.run(8);
  }

  // ═══════════════════════════════════════════════════════════════ 8: it wakes

  private async wakes(): Promise<void> {
    const { ctx, g, turtle, boat, nagi, water, her } = this; this.busy = true; this.passed = 8; audio.hush(0, 0.05); her.nose = 1;
    await ctx.cutscene(async () => {
      await ctx.wait(0.35); turtle.lid = 1; audio.cue('deep'); void ctx.wait(0.25).then(() => { void nagi.play('surprise'); void her.play('surprise'); }); await ctx.wait(1.5);
      turtle.eye(v); void ctx.name('かめ', [v.x, v.y, v.z], { seconds: 5.6, reach: 17 }); await ctx.wait(1.2); this.frame('rise', 3.2); await ctx.wait(0.8); void ctx.tween(2.4, (k) => { this.plateK = k; }, ease.linear); for (let i = 0; i < 7; i++) void ctx.wait(0.3 + i * 0.27).then(() => { audio.cue('word'); });
      await ctx.wait(1.1); audio.hush(1, 1.2); audio.sfx('rise'); turtle.rise = 1; turtle.neck = 1; turtle.drip = 1; turtle.birds = 1; void ctx.wait(0.4).then(() => audio.sfx('wings')); this.h.sleep('me'); void ctx.tween(0.9, (k) => { this.tiny.position.y = AT.me[1] - 2.6 * k; this.tiny.rotation.z = 0.9 * k; }); water.islet(1, 0, 90, 0.1, 0.1);
      for (let i = 0; i < 5; i++) water.ring(ISLE.at[0] + Math.cos(i) * 5, ISLE.at[2] + Math.sin(i) * 4.5, 1); audio.sfx('pool');
      // the ferry goes up with it
      const x = boat.pos.x, z = boat.pos.z, y0 = boat.yaw; nagi.settle('row'); nagi.tempo = 1.6; void ctx.wait(1.4).then(() => { audio.sfx('scrape', { gain: 0.6 }); void ctx.tween(1.5, (k) => { turtle.stone = k; }, ease.linear); }); await ctx.tween(1.9, (k) => { turtle.saddle(w3); boat.pos.set(x + (w3.x - x) * k, w3.y * k, z + (w3.z - z) * k); boat.lift = Math.sin(k * Math.PI) * 0.9; boat.yaw = y0 + turnBy(y0, turtle.yaw) * k; boat.roll = Math.sin(k * 9) * 0.08 * (1 - k); }); boat.lift = 0; this.ride(); boat.bump(0.10, 0.2); audio.sfx('thud');
      await ctx.wait(0.8); audio.sfx('splash'); turtle.stone = 1; turtle.spot([3.6, -2, 5], v); this.drops.splash(v.x, 0.1, v.z, 24, 0.9); g.confirm('かめ', 'the whole island', { at: [ISLE.at[0] + 3, 7, ISLE.at[2]] }); audio.cue('solved'); turtle.turn = 0.7; void ctx.wait(0.7).then(() => her.play('delight')); await ctx.wait(0.5);
    }, { skip: true });
    this.tiny.visible = false; this.h.rest('kame'); g.mark('risen'); await this.run(9);
  }
  private ride(): void { this.boat.carrier = (p) => { this.turtle.saddle(p); this.boat.yaw = this.turtle.yaw + 0.04; }; }

  // ═══════════════════════════════════════════════════════════════ 9: river up, river down

  /** The picture opens, two old stones in the water remember where they point, and at the little door in the tree she can read the whole name by now. */
  private async fork(): Promise<void> {
    const { nagi, turtle, h } = this; this.passed = 9; turtle.turn = 0.5; nagi.settle('row'); nagi.tempo = 1.2; this.busy = false; this.frame('main', 3.0); this.carve(['up'], 0.8); this.ctx.after(0.5, () => { if (this.state === 9) { this.carve(['down'], 0.6); void h.wake('door', 0.9); } }); await this.ctx.wait(1.2); this.aim.set(AT.down[0], 1.5, AT.down[2]); if (this.busy) return; nagi.settle('pole'); await this.ctx.wait(2.2); if (!this.busy) nagi.settle('row');
  }
  /** き つ つ き: the knocks, and what they say. */
  private async pecker(): Promise<void> { const { h, door, ctx } = this; if (door.peck > 0) return; door.peck = 4; for (let i = 0; i < 4; i++) { h.blink(h.boards.get('door')!, i, true); await ctx.wait(0.23); } await this.bird.say('n.pecker', { now: true }); }
  /** The turtle swims along a line of points: [x, z]. */
  private async swim(points: readonly V2[], sec: number, e = ease.soft): Promise<void> {
    const t = this.turtle, c = curve([[t.pos.x, 0, t.pos.z], ...points.map((p) => [p[0], 0, p[1]] as V3)], 60), n = c.length - 1; t.swim = 1; let y = t.yaw;
    await this.ctx.tween(sec, (k) => { const f = k * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a = c[i], b = c[i + 1], m = c[Math.min(n, i + 3)]; t.pos.x = a[0] + (b[0] - a[0]) * u; t.pos.z = a[2] + (b[2] - a[2]) * u; const to = Math.atan2(m[0] - t.pos.x, m[2] - t.pos.z); if (k < 0.985) y += turnBy(y, to) * (1 - Math.exp(-this.dt * 1.8)); t.yaw = y; this.water.islet(0, t.pos.x, t.pos.z, 5.0, 4.6); }, e);
  }
  private async pivot(yaw: number, sec: number): Promise<void> { const t = this.turtle, y = t.yaw, d = turnBy(y, yaw); t.swim = 1; await this.ctx.tween(sec, (k) => { t.yaw = y + d * k; }); }
  private async downstream(): Promise<void> {
    const { ctx, g, turtle, nagi } = this; this.busy = true; g.confirm('下', 'river stone 川下', { quiet: true }); g.confirm('川下', 'river stone 川下', { at: [AT.down[0], 2.6, AT.down[2]] }); turtle.turn = 0; nagi.settle('row'); this.trip = true; await this.pivot(1.45, 1.4); await this.swim([[10, -5.4], [18, -5.8], [31, -6.2]], 2.6, ease.in ?? ease.soft); this.star.visible = true; await ctx.wait(0.5); audio.sfx('pof');
    turtle.pos.set(31, 0, -6.2); turtle.yaw = -1.5; await this.swim([[18, -5.8], [10, -5.2], [ISLE.at[0], ISLE.at[2]]], 2.6, ease.out ?? ease.soft); await this.pivot(ISLE.yaw, 0.9); turtle.swim = 0; this.trip = false; g.mark('starfish'); void nagi.play('shake'); this.busy = false; void this.fork();
  }
  star!: Mesh;
  private async upstream(): Promise<void> {
    const { ctx, g, turtle, nagi, boat } = this; this.busy = true; g.confirm('上', 'river stone 川上', { quiet: true }); g.confirm('川上', 'river stone 川上', { at: [AT.up[0], 4.6, AT.up[2]] }); turtle.turn = 0; nagi.settle('ride'); nagi.lookAt(this.her); await ctx.wait(0.3); void this.say.say('n.go', { now: true }); void nagi.play('nod'); await ctx.wait(1.0); nagi.lookAt(null); nagi.settle('row');
    this.trip = true; this.frame('leave', 4); void ctx.wait(0.6).then(() => { audio.sfx('flutter'); void ctx.tween(2.2, (k) => boat.sail(k)); }); await this.pivot(1.62, 2.2); audio.cue('act'); await Promise.race([this.swim([[7.4, -5.2], [9.4, -8.4], [6.4, -14.5], [3.8, -21], [3.6, -34]], 7.6, ease.in ?? ease.soft), ctx.wait(5.0)]); this.trip = false; await g.next(); /* it swims on while the path is being drawn */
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
/** After which state a word has its colour. The four landings of state 4 one by one: place(). */
const WORDS = [['き', 0], ['かわ', 1], ['わに', 6], ['かめ', 8]] as const;
import { Matrix4 } from 'three';
const SCR = { x: 0, y: 0 }, M = new Matrix4(), X = new Vector3(), Z3 = new Vector3(), STAR: V3 = [0.1, 1.78, 6.3], ME_AT: [number, number, number] = [0, 3, 0], KAWA_AT: [number, number, number] = [0, 0, 0];
void SHELL;

/** Twelve on the raft, in three rows, one for a cupboard, and one that nobody sees unless Nagi gets wet five times. */
function umbrellas(): UmbrellaAt[] {
  const [x, z] = LAND.raft.at, C = ['#df6138', '#dba14a', '#3f8f8a', '#8b5a86', '#33538a', '#e67c35', '#c05a4a', '#e3b653', '#4f7fa0', '#e9a6b4', '#4f9d7e', '#b5452a'], R = ['#fbf7ee', '#7a3a2a', '#fbf7ee', '#f3c65a', '#fbf7ee', '#fbf7ee', '#f3c65a', '#b5452a', '#fbf7ee', '#c65a78', '#fbf7ee', '#e3b653'];
  const at: readonly (readonly [number, number, number, number, number, number])[] = [[-0.30, 2.62, -1.05, 0.72, -0.15, 0.06], [0.95, 2.72, -1.1, 0.74, -0.15, -0.08], [2.15, 2.60, -1.05, 0.70, -0.2, -0.10], [-2.0, 2.55, -1.15, 0.62, -0.18, 0.12], [-0.45, 1.62, -0.55, 0.62, 0.75, 0.18], [0.65, 1.78, -0.6, 0.60, 0.65, -0.1], [1.70, 1.55, -0.5, 0.62, 0.8, -0.22], [-0.05, 0.92, 0.35, 0.60, 1.05, 0.22], [1.10, 0.98, 0.25, 0.62, 0.98, -0.12], [0.45, 0.62, 1.15, 0.52, 1.25, 0.1], [2.15, 0.85, 0.3, 0.55, 1.0, -0.35], [1.55, 0.58, 1.1, 0.50, 1.25, -0.2]];
  return [...at.map(([dx, y, dz, r, tx, tz], i): UmbrellaAt => ({ at: [x + dx, y, z + dz], r, tilt: [tx, tz], yaw: i * 1.3, color: C[i], ring: R[i] })), { at: [x - 1.42, 2.50, z + 0.60], r: 1.20, tilt: [0.10, 0.06], yaw: 0.4, color: '#b84a2a', ring: '#fbf7ee' },
    { at: [x, -40, z], r: 0.82, tilt: [0.05, 0.10], yaw: 0.2, color: '#3f7f8a', ring: '#fbf7ee' }];                                                  // Nagi's own, for somebody who cannot stop playing with the crank
}
