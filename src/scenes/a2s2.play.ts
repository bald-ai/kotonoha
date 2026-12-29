/**
 * II-2 · what happens at the Echo Pools (docs/acts/act2.md §3, E0 to E12). Every step is a flag; start() puts the place as the flags say,
 * so any order of play works and a reload in any state goes on from there.
 *
 *   ame candy came · rain1 the little cloud · kami paper · note read · hand awake · sticks laid · crossed · rain · drops two drops on か
 *   kasa umbrella · origami · (木+喬: the ring saves itself) · bridge planks · sign Nagi's board · passed
 *
 * One wish at a time. Three small ones at the small bowl, all in one close picture: two sounds; the same two sounds and a leaf; two new sounds and a leaf. Whoever has a wish says it, and
 * brings the leaf when it is needed (turns()). Only what is wished for lies on the tray, and the word answers when it is whole (wish(), tray()). What belongs to later is blank and still:
 * the big pool, its stone, the note, the flower bed (wakes()).
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier, Frog } from '../chars';
import { ease } from '../core/ease';
import { MOODS, type MoodSpec } from '../core/mood';
import { worldMaterial } from '../core/materials';
import type { NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import { game } from '../game';
import { OWN_HEAD, ownEnd } from '../game/pool/night';
import { EchoPool, poolTools, type PoolTools } from '../game/pool/pool';
import type { Live } from '../game/pool/life';
import type { Thing } from '../game/pool/thing';
import type { PoolWater } from '../game/pool/water';
import { soundsOf, type Reply } from '../game/pool/words';
import type { LeafView } from '../game/ports';
import type { WrittenSign } from '../game/signs';
import type { Stage } from '../game/stage';
import { fx } from '../fx';
import { rng, type V2, type V3 } from '../kit/geo';
import { Crossing } from './a2s2.bridge';
import { Cast } from './a2s2.cast';
import type { Dressed, Later } from './a2s2.dress';
import { AT, CUP, land, POOL, RIM_L, RIM_R, rimX, SPAN, WATER, type Channels } from './a2s2.place';

export const NIGHT: MoodSpec = { ...MOODS.moonNight, wind: 0.25, mist: 0.25, mistTop: -0.4, discX: 1.20, discY: 0.80, discR: 0.085, fogNear: 16, fogFar: 60 };
const RAIN: MoodSpec = { ...NIGHT, rain: 0.85, wind: 0.32, mist: 0.45, mistTop: 0.1, skyLow: '#435d8a', skyHigh: '#152247', fog: '#567096', fogNear: 12, fogFar: 52, light: '#86a5cb', shade: '#2c4163' };
const v = new Vector3(), v2 = new Vector3(), dice = rng(22);
type Answer = Extract<Reply, { kind: 'answer' }>;

/** Where Nagi stands on the bridge: between two posts, so that one sees all of her. */
const GUARD = Crossing.mid + 0.85;
/** Where she stands while it rains and the fox is made of paper. */
const DRY_NEAR: V2 = [AT.brella[0], AT.brella[1]], DRY_FAR: V2 = [AT.shelter[0] - 0.25, AT.shelter[1] + 0.35];
const circle = ([x, z]: V2, r: number): V2[] => Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * 6.283) * r, z + Math.sin((i / 12) * 6.283) * r] as const);

interface Wish { readonly who: 'ka' | 'e' | 'ru' | 'kachi'; readonly kana: string; readonly romaji: string; readonly eat?: true }
/** One after the other, from two sounds to four. */
const WISHES: readonly Wish[] = [
  { who: 'e', kana: 'いか', romaji: 'ika', eat: true }, { who: 'ru', kana: 'いす', romaji: 'isu' }, { who: 'ka', kana: 'ねこ', romaji: 'neko' }, { who: 'kachi', kana: 'はさみ', romaji: 'hasami' }, { who: 'e', kana: 'みかん', romaji: 'mikan', eat: true }, // (nothing with two drops: those come with the rain)
];
export class Play {
  tools!: PoolTools; cup!: EchoPool; moon!: EchoPool; cast!: Cast; way!: Crossing;
  private readonly her: Courier; private brella!: Mesh; private cloud!: Mesh; private board!: Mesh; private readonly boardText: WrittenSign[] = [];
  private halves!: { ki: WrittenSign; kyo: WrittenSign }; private readonly daiSigns: WrittenSign[] = [];
  private banks!: NavPiece[]; private dry!: NavPiece[];
  /** Something is being shown: nothing else starts. */
  private show = false;
  private umb: Thing | null = null; private lane: -1 | 0 | 1 = 0; private asked = 0;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly W: Channels, readonly d: Dressed, private readonly water: { cup: PoolWater; moon: PoolWater }) { this.her = ctx.player as Courier; this.shown = d.shown; }
  /** Makes everybody and everything, a little per frame. */
  async build(): Promise<this> {
    const { ctx: c, g, W, d, water } = this; this.tools = poolTools(c); await c.breathe(); this.cast = new Cast(c, g, W); await this.cast.build(); await c.breathe();
    const all = c.flags.is('a2s2.all') ? [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'] : null, stones = () => all ?? this.cast.have();
    const ask = (p: () => EchoPool) => ({ wish: () => this.wish(p()), tray: () => (all ? null : this.tray(p())), more: () => this.is('kami') });
    this.cup = new EchoPool(c, this.tools, { id: 'cup', ...ask(() => this.cup), water: water.cup, size: 1.4, hand: W.ame, handSize: 0.98, handAt: [0, -0.15], shot: 'cup', show: 'cupup', stand: () => (this.wetNow ? this.nearDry() : [CUP.x + 1.75, CUP.z + 1.0]), stones, home: () => this.shot(), bank: { rim: CUP.r * 1.28, ground: land, most: 8, heads: () => [...this.cast.frogs, this.cast.kachi, this.her], perches: [[this.d.note[0], this.d.note[1] + 0.55, this.d.note[2]], [this.d.frogStone[0] + 0.3, this.d.frogStone[1] + 0.02, this.d.frogStone[2]]], spots: [[-14.3, 0, 1.6], [-13.0, 0, 0.9], [-11.6, 0, 0.8], [-10.9, 0, 1.0], [-11.2, 0, 6.4], [-14.7, 0, 3.4], [-14.5, 0, 5.0], [-8.5, 0, 4.8], [-12.9, 0, 5.8]] } });
    const away = (): boolean => this.away;
    await c.breathe(); this.moon = new EchoPool(c, this.tools, { id: 'moon', ...ask(() => this.moon), water: water.moon, size: 6, hand: W.te, handSize: 6, handAt: [0.4, -4.4], get shot() { return away() ? 'poolfar' : 'moonpool'; }, get show() { return away() ? 'handfar' : 'hand'; }, stand: () => (this.wetNow ? this.nearDry() : this.her.pos.x > POOL.x ? [rimX(RIM_R, 0.6) + 0.95, 0.6] : [rimX(RIM_L, 1.0) - 0.95, 1.0]), stones, home: () => this.shot(), bank: { rim: POOL.r * 1.1, ground: land, most: 3, spots: [[-9, 0, -3], [12, 0, -3]] } });
    for (const p of [this.cup, this.moon]) { p.leaves = () => this.beside(p); p.after = (r) => this.turns(p, r); }
    this.moon.asleep = () => !this.is('hand'); this.moon.slept = () => this.callIt(); await c.breathe();
    this.way = new Crossing(c, W, this.tools, water.moon); this.way.clock = this.moon; /* a click makes the great works of the Hand run three times as fast */ this.tools.world.folk = () => this.cast.folk; this.tools.world.base = () => this.air();

    await c.breathe();
    // ── things with one part to play
    const u = c.geo(51); const umb = u.group(() => { const n = 14, R = 1.35; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, P = (q: number, r: number, y: number): V3 => [Math.sin(q) * r, y, Math.cos(q) * r]; const col = i % 2 ? '#cf3a26' : '#b82f20'; u.paint({ color: col, kind: 'paper', word: W.kasa }).tri([0, 2.32, 0], P(a, R, 1.80), P(b, R, 1.80), { double: true }); } u.cyl(0.03, 0.026, 2.42, { sides: 6, color: '#8a5a34', kind: 'wood', word: W.kasa }); u.sphere(0.05, { seg: 7, color: '#2a2328', word: W.kasa }).move(0, 2.42, 0); }); umb.rotZ(-0.10).move(AT.brella[0] + 0.1, land(...AT.brella), AT.brella[1] - 0.35);
    this.brella = c.prop(u); this.brella.visible = false; await c.breathe();
    // a cloud as one paints it: one line around, flat underneath, wet blue below and white on top
    const k = c.geo(52), one = k.newId(); k.group(() => { for (const [x, y, z, r] of [[0, 0.16, 0, 1], [0.98, 0, 0.05, 0.74], [-0.98, 0.02, 0, 0.80], [0.48, 0.56, -0.1, 0.72], [-0.44, 0.60, -0.05, 0.68], [1.72, -0.16, 0, 0.44], [-1.76, -0.14, 0.05, 0.47]] as const) k.ico(r, 3, { kind: 'letter', color: '#ffffff', word: 63, line: 'bold', id: one }).scale(1, 0.80, 0.8).move(x, y, z); }).warp((q) => { if (q[1] < -0.34) q[1] = -0.34 + (q[1] + 0.34) * 0.18; }).gradient('#8fa9c9', '#ffffff', 'y', 0.02, 0.55);
    this.cloud = c.prop(k, { shadow: false, material: c.own(worldMaterial({ head: OWN_HEAD, surface: 'ownC = C;', frag: ownEnd('.75') })) }); this.cloud.visible = false;
    await c.breathe(); const b = c.geo(53); b.group(() => { b.box(1.50, 1.56, 0.07, { color: '#fff4da', kind: 'letter', bevel: 0.015 }).move(0, 0.62, 0); for (const y of [0.74, 1.90]) b.box(1.50, 0.075, 0.05, { color: '#7a5636', kind: 'wood' }).move(0, y, -0.06); b.box(0.12, 2.3, 0.08, { color: '#6a4c32', kind: 'wood' }).move(0, -0.12, -0.08); }, { word: W.bridge });
    this.board = c.prop(b); this.board.visible = false; const at = this.boardAt; this.board.position.set(at[0], at[1], at[2]); this.board.rotation.y = 0.16;
    await c.breathe(); (['この', 'はし', 'わたる', 'べからず'] as const).forEach((t, i) => { const x = (1.5 - i) * 0.35, a = 0.16, s = 0.34, y = at[1] + 2.12 - 0.27 - (t.length - 1) * s * 0.5; this.boardText.push(g.sign({ id: `board${i}`, text: t, at: [at[0] + Math.cos(a) * x + Math.sin(a) * 0.05, y, at[2] - Math.sin(a) * x + Math.cos(a) * 0.05], yaw: a, size: s, vertical: true, style: 'ink', where: 'board', progress: 0, when: () => this.is('sign') })); });
    await c.breathe();
    // ── the two halves of the bridge
    this.halves = { ki: g.sign({ id: 'half.ki', text: '木', at: d.ki, yaw: 0.14, lean: 0.10, size: 0.95, style: 'carved', color: '#f3eee0', when: () => this.is('rain') }), kyo: g.sign({ id: 'half.kyo', text: '喬', at: d.kyo, yaw: -0.02, lean: 0.10, size: 0.95, style: 'carved', color: '#f3eee0', when: () => this.is('rain') && !g.has('喬') && !g.has('橋') }) }; this.halves.ki.opacity(0.10); this.halves.kyo.opacity(0.10);
    for (const q of [0, 1] as const) this.daiSigns[q] = g.sign({ id: `dai${q}`, text: '大', at: this.way.sign(q), size: 0.50, style: 'paint', color: '#f2c65a', where: 'sticks', notice: 5, when: () => this.is('sticks'), progress: 0, use: () => { void g.tell('s22.big'); } });
    c.interact({ id: 'nagi', at: { pos: this.cast.nagi.pos }, lift: 1.0, r: 0.8, remote: true, priority: -0.1, when: () => this.is('sticks') && !this.is('bridge') && !this.show, use: () => { void this.cast.nagi.play('sniff'); void g.tell('s22.quarrel'); } });
    // ── floors
    const inset = (rim: readonly V2[], e: number) => rim.filter(([, z]) => z > -7.5 && z < 12).map(([x, z]) => [x + e, z] as V2);
    this.banks = [c.nav.area([[-20, -7.5], ...inset(RIM_L, -0.62), [-20, 12]], land), c.nav.area([...inset(RIM_R, 0.62), [21, 12], [21, -7.5]], land)];
    this.dry = [c.nav.area(circle(DRY_NEAR, 1.05), land, { on: false }), c.nav.area(circle(DRY_FAR, 0.95), land, { on: false })];
    this.leaves(); this.pools(); this.puzzles(); this.guard();
    c.onUpdate((dt) => this.update(dt));
    c.expose('__play', this); return this;
  }
  is(k: string): boolean { return this.g.is(k); }
  /** The mood of the place as it is now. On the far bank the moon hangs further to the left, so that no cliff cuts it. */
  private air(): MoodSpec { return { ...(this.is('rain') ? RAIN : NIGHT), dusk: 0.9 * this.deep(), discX: this.far ? 0.96 : NIGHT.discX }; }
  private far = false; private moonFar = false;
  /** Channel 0, the sky and the air: paper at first; every word she gives back makes the night a little deeper; all of it with the rain. */
  private deep(): number { return this.is('rain') ? 1 : this.is('sticks') ? 0.72 : this.is('hand') ? 0.55 : this.is('kami') ? 0.34 : this.is('rain1') ? 0.18 : 0; }
  private sky(now = false): void { const k = this.deep(); if (now) this.ctx.reveal.set(0, k); else { this.ctx.reveal.tint(0, k); void this.ctx.mood.to(this.air(), 2.4); } }
  private get boardAt(): V3 { const x = SPAN.x0 - 0.72, z = SPAN.z + 2.3; return [x, land(x, z), z]; }
  /** It pours, and she has nothing over her head. */
  get wetNow(): boolean { return this.is('rain') && !this.is('kasa'); }
  /** She has to stay under the stone table on the far bank. */
  private get away(): boolean { return this.wetNow && this.her.pos.x > POOL.x; }
  private nearDry(): V2 { return this.her.pos.x > POOL.x ? DRY_FAR : DRY_NEAR; }
  private shot(): string { const p = this.her.pos; return this.guarding && p.x > SPAN.x0 - 3.2 && p.x < SPAN.x1 + 0.8 && Math.abs(p.z - SPAN.z) < 3.4 ? this.lanes : this.near ? 'near' : 'main'; }
  /** While all there is to do is at the small bowl, the picture stays with it. */
  private get near(): boolean { return this.small && this.her.pos.x < -2; }
  /** The three small wishes. (A climb from before may have them in another order.) */
  private get small(): boolean { return !(this.is('rain1') && this.is('kami')) && !this.is('sticks'); }
  /** The three lanes, seen from the bank she stands on. */
  private get lanes(): string { return this.her.pos.x < Crossing.mid ? 'lanes' : 'lanes2'; }

  // ───────────────────────────────────────── signs she can take
  private leaves(): void {
    const g = this.g;
    // at the lower edge lies only what the water or the broken sign asks for now
    { const all = g.lying.bind(g); g.lying = (most) => { const want = [this.cup, this.moon].map((p) => this.wish(p)?.leaf ?? ''); if (this.is('kasa') && !g.has('橋')) want.push('喬'); return all(most).filter((l) => want.includes(l.glyph)).map((l) => ({ ...l, rest: false })); }; }
    // (雨 and 紙 are brought to her when they are needed: turns())
    g.leaf({ sign: '花', at: this.d.hana, size: 0.36, lean: 0.1, when: () => this.is('kasa'), taken: () => { void this.cast.reads('はな'); } }); // the tag beside it says how it sounds. な is said by nobody here: without this no flower ever came out of the water (Jonas: "its second sign never came to my keyboard. A little itch")
    g.leaf({ sign: '喬', at: [this.d.kyo[0], this.d.kyo[1] - 0.05, this.d.kyo[2] + 0.12], size: 0.8, lean: 0.1, thing: 'rock on the other side', when: () => this.is('kasa') && !g.has('橋') });
  }

  // ───────────────────────────────────────── one wish at a time
  /** What somebody waits for now, at this pool. */
  private wish(p: EchoPool): { text: string; leaf: string | null } | null {
    const is = this.is.bind(this), has = (s: string): boolean => this.g.has(s), w = (text: string, leaf: string | null = null) => ({ text, leaf });
    if (p === this.moon) return this.small && !is('hand') ? null : !is('hand') ? w('て') : !is('sticks') ? w('はし') : this.wetNow ? w('かさ') : !is('rain') ? (is('crossed') ? w('あめ', '雨') : null) : has('橋') && !is('bridge') ? w('はし', '橋') : null;
    return !is('ame') ? w('あめ') : !is('rain1') ? w('あめ', '雨') : !is('kami') ? w('かみ', has('紙') ? '紙' : null) : is('heardOri') && is('drops') && !is('origami') ? w('おりがみ') : this.wishing && this.told ? w(this.wishing.kana) : null;
  }
  /** The signs that lie before her: the ones she needs now, then those of the wishes before, then a few old friends. Five at first, never more than ten. (か さ め わ: with the two she needs that makes seven words already.) */
  private tray(p: EchoPool): readonly string[] {
    const w = this.wish(p); if (w) this.cast.give(w.text); /* (she may be quicker than whoever calls it) */ const have = new Set(this.cast.have()), out: string[] = [], is = this.is.bind(this), most = Math.min(10, 5 + ['rain1', 'kami', 'hand', 'sticks', 'kasa'].filter(is).length), put = (t: string): void => { for (const s of t) if (have.has(s) && out.length < most && !out.includes(s)) out.push(s); };
    if (w) put(w.text); if (this.g.has('花')) put('はな'); if (is('heardOri') && !is('origami')) put('おりかみ'); for (const [k, t] of [['rain', 'かさ'], ['sticks', 'はし'], ['hand', 'て'], ['kami', 'かみ']] as const) if (is(k)) put(t); put('あめさかわつきに'); return out;
  }
  /** Leaves beside the signs: only those that have to do with a word here. */
  private beside(p: EchoPool): LeafView[] {
    const all = game.leaves().filter((l) => l.glyph.length === 1 && l.kind === 'leaf'); if (p.wide) return all.filter((l) => soundsOf(l.glyph) > 0).slice(0, 9);
    const is = this.is.bind(this), want = this.wish(p), w = want?.leaf; if (want && !w && !is('sticks')) return []; const on = [w, is('rain1') ? '雨' : '', is('kami') ? '紙' : '', is('kami') ? '花' : '', '橋']; return all.filter((l) => on.includes(l.glyph)).slice(0, 5);
  }
  /** After every answer of the small bowl the next one has his turn, still in the same picture: he says what he wants, and he brings the leaf for it. */
  private async turns(p: EchoPool, r: Reply): Promise<void> {
    if (r.kind !== 'answer') return; const g = this.g, k = this.cast, c = this.ctx, is = this.is.bind(this);
    if (p === this.moon) { if (is('hand') && !is('sticks') && !is('note')) { k.give('はし'); void this.readNote(); await p.pause(0.3); } return; }
    if (r.result.id === 'candy' && is('ame') && !is('rain1')) {
      await p.pause(is('asked2') ? 0.4 : 1.0); k.ka.settle('moon'); void k.ka.play('gasp'); void k.says.ka.say('fr.ame', { now: true }); g.mark('asked2'); await p.pause(0.7);
      if (!g.has('雨')) { this.later(['rain'], 0.6); g.take('雨', [k.ka.pos.x + 0.1, k.ka.pos.y + 0.9, k.ka.pos.z + 0.3]); await p.pause(0.5); }
      g.show('which', { keys: ['spell:あ', 'spell:め', 'leaf:雨'], until: () => this.is('rain1') }); return;
    }
    if (r.result.id === 'rain' && !is('kami')) { k.ka.settle('stand'); await c.wait(0.2); this.later(['tray'], 0.6); void k.kachi.play('drawer'); k.give('かみ'); await k.says.kachi.say({ text: 'かみ…', romaji: 'kami…' }); return; }
    if (r.kana === 'かみ' && !is('kami') && !g.has('紙')) { // hair. It is not hair he wanted
      void g.tell('s22.arrive');
      await p.pause(0.6); void k.kachi.play('shake'); void k.says.kachi.say({ text: 'かみ！', romaji: 'kami!' }, { now: true }); await p.pause(0.7); g.take('紙', [k.kachi.pos.x + 0.36, k.kachi.pos.y + 0.86, k.kachi.pos.z + 0.36]); await p.pause(0.5); return;
    }
    if (!this.small && !is('hand') && (r.result.id === 'paper' || r.result.id === 'rain')) { p.leave(); void this.bigOne(); return; }
    // something else came out. It is his now, but it is not what he meant: he says it once more
    if (this.small) { const who = !is('ame') ? 'e' : !is('rain1') ? 'ka' : 'kachi'; await p.pause(0.4); void (k[who] as Frog).play(who === 'kachi' ? 'shake' : 'gasp'); void k.says[who].say(who === 'kachi' ? { text: 'かみ…', romaji: 'kami…' } : 'fr.ame', { now: true }); await p.pause(0.4); }
  }
  /** The picture opens, and there is a second bowl, as large as a house. The frogs know what one shouts to it. */
  private async bigOne(): Promise<void> {
    const c = this.ctx, k = this.cast, w = this.moon.o.water; this.talking = true; try { await c.until(() => !this.cup.open); this.wasNear = false; void c.cam.play('main', 1.8); await c.wait(0.9); this.later(['te'], 0.7); for (let i = 0; i < 4; i++) { w.ring(w.at[0] - 2.6 + i * 0.9, w.at[2] + 1.6, 0.6 + i * 0.3); audio.sfx('bubble', { pitch: -10 + i * 2, gain: 0.5, delay: i * 0.18 }); } if (this.is('hand') || this.busyAnywhere) return; for (const f of k.frogs) { f.side = 1; void f.play('highfive'); } k.give('て'); this.called = true; await k.says.e.say('fr.hand'); } finally { this.talking = false; if (!this.is('rain')) k.settle(); }
  }
  /** Old writing that belongs to later: blank until then. */
  private later(ids: readonly Later[], sec = 0): void { for (const id of ids) { if (this.shown.has(id)) continue; this.shown.add(id); const m = this.d.crust[id]; if (m) { if (sec) this.crumble(m); else m.visible = false; } for (const s of this.d.later[id]) { s.opacity(1); void s.write(sec || 0.01); } if (sec) audio.sfx('brushdown', { gain: 0.4 }); } }
  /** The crust falls off an old stone. */
  private crumble(m: Mesh): void { const p = m.position, { x, y, z } = p, a = m.rotation.y; m.rotation.order = 'YXZ'; audio.sfx('crack', { pitch: 5, gain: 0.6 }); void this.ctx.tween(0.55, (k) => { m.rotation.x = k * k * 1.45; p.y = y - 0.35 * k * k; p.x = x + Math.sin(a) * 0.5 * k; p.z = z + Math.cos(a) * 0.5 * k; }, ease.linear).then(() => { m.visible = false; audio.sfx('land', { on: 'grass', gain: 0.5 }); fx.puff([p.x, y + 0.15, p.z + 0.2], { size: 0.7 }); }); }
  readonly shown: Set<Later>;
  private told = false; /** The frogs have just shouted what one shouts here. */ private called = false;

  // ───────────────────────────────────────── the pools
  private pools(): void {
    const c = this.ctx, free = () => !this.show && !this.cup.open && !this.moon.open && !c.app.input.locked;
    // with a leaf in her hand, or with a leaf dropped on the water: the leaf lies on it already, and what is missing is the word
    const with_ = (p: EchoPool) => (leaf: string): boolean => { if (p.open || this.show) return false; game.hold(null); p.lay(leaf); void this.visit(p); return true; };
    c.interact({ id: 'cup', at: [CUP.x, CUP.y + 0.35, CUP.z], r: 1.35, remote: true, priority: 0.1, when: free, use: () => { void this.visit(this.cup); }, given: with_(this.cup) });
    // the big one is only a dark water until its time has come: one slow bubble
    const big = (): boolean => free() && (this.is('kami') || this.is('hand')), breath = (): boolean => { if (big() || this.busyAnywhere) return false; const w = this.moon.o.water; w.ring(w.at[0] + 0.4, w.at[2] + 1, 0.9); audio.sfx('bubble', { pitch: -13, gain: 0.5 }); return true; };
    c.interact({ id: 'moon', at: [POOL.x - 3.2, WATER, POOL.z + 2], r: 3.0, remote: true, when: big, not: breath, use: () => { void this.visit(this.moon); }, given: with_(this.moon) });
    c.interact({ id: 'moon:mid', at: [POOL.x + 0.2, WATER, POOL.z + 1.6], r: 3.4, remote: true, quiet: true, pointer: true, priority: -0.1, when: big, not: false, use: () => { void this.visit(this.moon); }, given: with_(this.moon) }); // (the gold ring in the middle lay between the two: a player clicked it three times and was told that it is not its turn)
    c.interact({ id: 'moon2', at: [POOL.x + 3.4, WATER, POOL.z + 2], r: 2.6, remote: true, when: big, not: breath, use: () => { void this.visit(this.moon); }, given: with_(this.moon) });
    // One click anywhere on the two chopsticks takes her all the way, the first time: the ribbon says "Cross the pool", and a click on the middle left her standing there (Jana).
    for (let i = 0; i < 6; i++) c.interact({ id: `over:${i}`, at: [SPAN.x0 + ((i + 0.5) / 6) * (SPAN.x1 - SPAN.x0), 0.35, SPAN.z], r: 1.7, remote: true, quiet: true, pointer: true, priority: 0.05, when: () => free() && this.is('sticks') && !this.is('crossed') && !this.wetNow, not: false, use: () => { void this.her.walkTo([SPAN.x1 + 1.3, SPAN.z], { speed: 3.4 }); } });
    for (const p of [this.cup, this.moon]) { p.before = (r, a) => this.answer(p, r, a.leaf); p.arrived = (l, r) => this.comment(p, l, r); p.opened = async () => { if (p === this.moon && !this.is('hand') && !this.called) await this.callIt(); await this.twoDrops(p); if (this.wish(p)?.text === 'おりがみ') this.g.show('drops', { keys: ['spell:か', 'option:rain'], until: () => this.is('heavier') || !p.open, after: 1.0 }); }; }
  }
  private async visit(p: EchoPool): Promise<void> {
    if (this.show || this.hurry) return; this.hurry = true; p.rate = 3; for (const s of Object.values(this.cast.says)) s.hush(); if (![...this.cast.have()].length) this.cast.give('あめて'); await this.ctx.until(() => !p.busy && !p.playing && !this.tricking); p.rate = 1; this.hurry = false; if (this.show) return; this.g.show('spell', { keys: ['spell:あ', 'spell:め'], until: () => this.is('spelled'), after: 1.4 }); await p.visit();
  }
  private hurry = false; private talking = false; private tricking = false;

  /** The scene looks at every answer first. */
  private async answer(p: EchoPool, r: Reply, leaf: string | null): Promise<boolean> {
    this.g.mark('spelled'); const big = p === this.moon; if (p.playing) await this.ctx.until(() => !p.playing); // (it still waves: that comes first)
    if (r.kind === 'silent') { this.her.nose = 1; p.o.water.stir = 0; p.o.water.glow = 0; await p.pause(0.8); await this.g.tell('pool.tegami', { again: true }); return true; }
    if (big && !this.is('hand')) { if (r.text !== 'て') { return true; } await this.wake(p); return true; }
    if (r.kind !== 'answer') return false;
    const id = r.result.id;
    if (id === 'rain') { if (big) await this.bigRain(p); else await this.smallRain(p); return true; }
    if (id === 'paper') { await this.paper(p); return true; }
    if (id === 'origami') { await this.origami(p, r); return true; }
    if (id === 'flower') { await this.flowers(p); return false; }
    if (id === 'umbrella' && this.wetNow) { await this.umbrella(p); return true; }
    if (big && id === 'chopsticks' && !this.is('sticks')) { await this.sticks(p); return true; }
    if (big && id === 'bridge') { if (!this.is('bridge')) { await this.bridge(p); return true; } await p.up('open'); await p.hand.play('five'); await this.way.tune(p.hand); await p.down(); return true; }
    if (r.stoneIgnored && leaf && r.kana === 'はし') { await this.halfRight(p, leaf); return true; }
    if (id === 'chopsticks' && !big) this.g.mark('hashi1');
    return false;
  }
  /** It is asleep. The frogs know what one shouts: the word on the old stone at its lip. */
  private async callIt(): Promise<void> { const k = this.cast; for (const f of k.frogs) { f.side = 1; void f.play('highfive'); } void k.says.e.say('fr.hand'); k.give('て'); await this.ctx.wait(1.1); }
  /** What the frogs think of it. */
  private comment(p: EchoPool, l: Live | null, r: Reply): void {
    if (r.kind === 'answer' && !l && p !== this.moon && r.text === this.wishing?.kana) { void this.thanked(this.wishing); return; } // the hand has kept it, and he has seen it all the same
    if (r.kind !== 'answer' || !l) return; const big = p === this.moon;
    if (r.result.id === 'candy' && !big) { this.g.mark('ame'); this.sweet(l); }
    if (r.result.id === 'god' && !big) { this.g.mark('god'); void this.ctx.wait(0.6).then(() => { game.ui.say({ pos: l.thing.pos, lift: 0.75 }, { who: 'river', text: 'かみです。', romaji: 'kami desu.' }); void l.thing.do('bow'); void this.ctx.wait(0.7).then(() => { this.g.keep('god', 'god', { at: { pos: l.thing.pos, lift: 0.5 }, r: 1.3 }); }); }); }
    if (!big && r.text === this.wishing?.kana) { void this.granted(l, this.wishing); return; }
    if (!this.is('kami')) return; const n = this.ctx.flags.add('a2s2.comments'); if (n <= 2 || n % 5 === 0) this.cast.chorus(big ? 'fr.ookii' : 'fr.chiisai');
  }
  /** Candy rolls to the nearest open mouth. */
  private sweet(l: Live): void { const c = this.ctx, e = this.cast.e, t = l.thing; void c.wait(2.2).then(async () => { if (l.where !== 'bank' || l.busy) return; l.busy = true; await t.walkTo([e.pos.x + 0.25, t.pos.y, e.pos.z + 0.75], { free: true }); if (l.where !== 'bank') return; await this.swallow(l); }); }
  private async swallow(l: Live): Promise<void> { const e = this.cast.e; await this.cup.bank.hop(l, [e.pos.x, e.pos.y + 0.52, e.pos.z + 0.28], { high: 0.5, seconds: 0.4 }); this.cup.bank.remove(l); audio.sfx('pop'); if (l.id === 'candy') void this.ctx.wait(0.35).then(() => { this.g.keep('sweet', 'sweet', { at: { pos: e.pos, lift: 0.6 }, r: 1.3 }); }); await e.play('gulp'); }

  // ───────────────────────────────────────── what else they would like
  /** When the three presents are there, somebody at the small bowl has a wish. He says it, its sounds fall into the water and are hers, and what comes out of the bowl is his. */
  private get wishing(): Wish | null { return this.is('ame') && this.is('kami') && this.is('hana') ? (WISHES[this.g.num('wish')] ?? null) : null; }
  private wishT = 6;
  private async wishFor(w: Wish): Promise<void> { const k = this.cast, who = k[w.who]; k.pool = this.cup; if (w.who === 'kachi') void k.kachi.play('scratch'); else void (who as Frog).play('gasp'); await k.say(w.who, { text: `${w.kana}！`, romaji: `${w.romaji}!` }); }
  private async thanked(w: Wish): Promise<void> {
    const c = this.ctx, k = this.cast; this.g.mark('wish', this.g.num('wish') + 1); this.wishT = 5; await c.wait(1.6); this.talking = true;
    try { if (w.who === 'kachi') void k.kachi.play('joy'); else void (k[w.who] as Frog).play('highfive'); await k.say(w.who, { text: 'ありがとう！', romaji: 'arigatou!' }); } finally { this.talking = false; }
  }
  private async granted(l: Live, w: Wish): Promise<void> {
    const c = this.ctx, k = this.cast, who = k[w.who], t = l.thing; this.g.mark('wish', this.g.num('wish') + 1); this.wishT = 5; void (w.who === 'kachi' ? k.kachi.play('surprise') : (who as Frog).play('gasp')); await c.wait(1.8); let n = 0; await c.until(() => !l.busy || (n += 1 / 60) > 9); this.talking = true; // (somebody may have sat down in it first)
    try {
      l.busy = true; if (l.where === 'bank') await t.walkTo([who.pos.x + 0.35, t.pos.y, who.pos.z + 0.75], { free: true }); if (l.where !== 'bank' && !(w.eat && l.where === 'pool')) return;
      if (w.eat) { await this.swallow(l); audio.sfx('hiccup', { delay: 0.5 }); if (w.kana === 'いか') { await c.wait(0.6); fx?.puff([who.pos.x + 0.2, who.pos.y + 0.9, who.pos.z + 0.4], { size: 0.5, color: '#2a2630' } as never); void (who as Frog).play('gasp'); } }
      else if (w.kana === 'ねこ') { // he had not thought this through
        void t.do('proud'); await c.wait(0.5); audio.sfx('ribbit', { pitch: 9 }); const f = k.frogs, y = f.map((x) => x.pos.y); for (const x of f) void x.play('gasp'); await c.tween(0.55, (q) => { f.forEach((x, i) => { x.pos.y = y[i] + 1.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, q * 1.3 - i * 0.12))); }); }, (q) => q); f.forEach((x, i) => { x.pos.y = y[i]; }); audio.sfx('land', { on: 'grass' }); await c.wait(0.4); void t.do('bow'); await c.wait(0.8); for (const x of f) void x.play('friends');
      } else { void t.do('bow'); await c.wait(0.5); if (w.who === 'kachi') void k.kachi.play('joy'); else void (who as Frog).play('highfive'); audio.sfx('clap', { gain: 0.5 }); }
      await c.wait(0.5); await k.say(w.who, { text: 'ありがとう！', romaji: 'arigatou!' }); if (this.g.num('wish') === WISHES.length) { audio.cue('secret'); for (const x of k.frogs) void x.play('sing'); }
    } finally { l.busy = false; this.talking = false; if (!this.is('rain')) k.settle(); this.wetPoses(); }
  }

  // ───────────────────────────────────────── E1: the frogs show how it is done
  private turn = 0;
  private async trick(): Promise<void> {
    const c = this.ctx, k = this.cast, p = this.cup, stop = () => this.hurry || p.open || this.show; this.talking = this.tricking = true; k.pool = p;
    try {
      await k.says.ka.say('fr.ame'); if (stop()) return; await c.wait(0.2); await k.says.e.say('fr.ame'); if (stop()) return;
      // two stones have popped up. る rolls them back in
      k.give('あめ'); void k.ru.play('roll'); await c.wait(0.5); p.o.water.stir = 0.8; await p.stones.sink((_, s, x, z) => { p.o.water.ring(x, z, 0.6); audio.beat(s, 0.8); }); if (stop()) return;
      p.busy = true; const l = p.bank.make((['candy', 'candy2', 'candy3', 'candy4'] as const)[this.turn % 4], 'candy', 'あめ'); p.carry(l, 'palm'); await p.up('cup'); p.hand.settle('offer'); await p.unfold(l, 0.7); await c.wait(0.3); await this.swallow(l);
      for (const f of k.frogs) { f.side = 1; void c.wait(0.12 * k.frogs.indexOf(f)).then(() => f.play('highfive')); } await c.wait(0.35); void p.hand.play('five'); audio.sfx('clap'); void k.says.ru.say('fr.hand'); k.give('て'); await c.wait(1.0); await p.down(); p.busy = false; await k.collect();
    } finally { p.busy = false; p.o.water.stir = 0; if (!p.open) p.stones.clear(); this.turn++; k.settle(); this.wetPoses(); this.talking = this.tricking = false; }
  }

  // ───────────────────────────────────────── E2: a cloud the size of a cushion
  private async smallRain(p: EchoPool): Promise<void> {
    const c = this.ctx, w = p.o.water, m = this.cloud, f = this.cast.ka, first = !this.is('rain1'); p.caption('A small cloud climbs out of the pool and starts to rain.'); await p.up('cup'); p.hand.settle('offer'); m.visible = true; const to = v.set(f.pos.x + 0.02, f.pos.y + 1.72, f.pos.z + 0.05).clone();
    await p.tween(0.9, (k) => { p.hand.hold('palm', v2); m.position.set(v2.x, v2.y + 0.15 + 0.25 * k, v2.z); m.scale.setScalar(0.05 + 0.27 * k); }, ease.back); audio.sfx('breathe'); await p.pause(0.2); const a = m.position.clone(); void p.hand.play('wave');
    await p.tween(1.2, (k) => { m.position.set(a.x + (to.x - a.x) * k, a.y + (to.y - a.y) * k + 0.25 * Math.sin(k * 3.14), a.z + (to.z - a.z) * k); }); void p.down(); audio.loop('rain', 0.35); f.settle('moon'); f.voice = 0;
    let n = 0; const y0 = to.y, drops = c.every(0.04, () => { n++; m.position.y = y0 + 0.05 * Math.sin(n * 0.21); for (let q = 0; q < 3; q++) this.tools.drops.drop([m.position.x + (dice() - 0.5) * 1.05, m.position.y - 0.10, m.position.z + 0.05 + dice.bell() * 0.22], [0, -3.4, 0], 0.021 + 0.008 * dice(), f.pos.y + 0.02, (n + q) % 3 ? '#5fa3e0' : '#cfe9f8', dice() * 0.04); if (n % 5 === 0) this.tools.drops.splash(f.pos.x + dice.bell() * 0.25, f.pos.y + 0.52, f.pos.z + 0.12, 0.09, 3); if (n % 24 === 6) { void f.play('sing'); audio.sfx('ribbit', { pitch: (n / 24 | 0) % 3 * 2 }); } });
    await p.pause(0.8); if (first) { this.g.mark('rain1'); this.sky(); void c.name('あめ', [CUP.x, 0.3, CUP.z]); this.g.confirm(['雨'], 'cup', { at: [f.pos.x, f.pos.y + 1.2, f.pos.z] }); this.g.sound('雨', 'cup'); await p.pause(1.1); void this.cast.says.ka.say({ text: 'あめ！', romaji: 'ame!' }); await p.pause(0.7); } else await p.pause(1.4);
    drops(); audio.loop('rain', this.is('rain') ? 0.8 : 0); void c.tween(0.7, (k) => { m.scale.setScalar(0.32 * (1 - k) + 0.001); }).then(() => { m.visible = false; }); void w;
  }
  // ───────────────────────────────────────── E3: forty sheets
  private async paper(p: EchoPool): Promise<void> {
    const c = this.ctx, w = p.o.water, big = p === this.moon, k = this.cast.kachi, first = !this.is('kami'); p.caption('Paper. The fox pretends not to know it.'); p.o.water.glow = 1; await p.up('fist'); p.hand.settle('open'); audio.sfx('flutter'); audio.sfx('pof'); p.hand.hold('top', v); this.tools.sheets.go([v.x, v.y, v.z], big ? [w.at[0], w.at[1], w.at[2]] : [AT.tray[0], land(...AT.tray) + 0.07, AT.tray[1]], big ? 4 : 1.15); for (let i = 0; i < 7; i++) audio.sfx('page', { delay: 0.2 + i * 0.22, gain: 0.5 }); void k.play('surprise'); this.cast.e.settle('stand');
    await p.pause(1.3); await p.down(); if (big && first) { // much too large for him, and he shows where he wants it: from the small bowl
      const c0: V3 = [CUP.x, 0.9, CUP.z]; await p.pause(0.5); await c.cam.play({ look: [(k.pos.x + CUP.x) / 2, 0.95, (k.pos.z + CUP.z) / 2], frame: [8.4, 4.7], pitch: 15, follow: 0 }, 1.5); void k.play('shake'); await c.wait(0.9); await k.turnTo([CUP.x, CUP.z]); void k.play('point'); void this.cast.say('kachi', { text: 'かみ…', romaji: 'kami…' }); for (const d of [-0.5, 0, 0.5]) fx.sparkle([c0[0] + d, c0[1], c0[2] + 0.3], { size: 0.9, n: 7, quiet: d !== 0 }); await c.wait(2.0); k.settle('stand'); await c.cam.play(p.open ? p.o.shot : this.shot(), 1.4); return;
    }
    if (big || !first) { await p.pause(0.8); return; }
    this.g.mark('kami'); this.sky(); void c.name('かみ', [k.pos.x, k.pos.y + 0.8, k.pos.z]); this.g.confirm(['紙'], 'cup', { at: [k.pos.x, k.pos.y + 1.7, k.pos.z] }); this.g.sound('紙', 'cup'); await p.pause(0.8); void k.play('happyTears'); void this.cast.say('kachi', { text: 'ありがとう。', romaji: 'arigatou.' }).then(() => { if (!this.is('rain')) this.cast.settle(); if (!k.walking) k.settle('stand'); }); await p.pause(0.7);
  }
  /** He folds one: it comes out as a ball. What he wants is written with a stone that nobody has. */
  private async kachiFolds(): Promise<void> { const k = this.cast.kachi; this.talking = true; try { await k.play('foldBall'); if (this.busyAnywhere) return; this.cast.pool = this.cup; await this.cast.say('kachi', { text: 'おりがみ', romaji: 'origami' }); this.g.mark('heardOri'); void k.play('despair'); } finally { this.talking = false; } }
  private get busyAnywhere(): boolean { return this.cup.open || this.moon.open || this.show || this.hurry; }

  /** はな + 花: from the water outwards over the whole bank. */
  private async flowers(_p: EchoPool): Promise<void> { const c = this.ctx, first = !this.is('hana'); if (first) { this.g.mark('hana'); void c.name('はな', [CUP.x, 0.3, CUP.z]); this.g.confirm(['花'], 'cup'); this.g.sound('花', 'cup'); } const b = this.d.bloom, from = b.value > 20 ? 0 : b.value; audio.sfx('grow'); for (let i = 0; i < 7; i++) audio.sfx('sparkle', { delay: 0.3 + i * 0.28, pitch: i * 2, gain: 0.35 }); void c.tween(4.5, (k) => { b.value = from + (24 - from) * k; }, ease.out); this.tools.fall.go('petals', [CUP.x + 1, 0.2, CUP.z], 5, 6); }

  // ───────────────────────────────────────── E5: the Moon Pool wakes up
  private async wake(p: EchoPool): Promise<void> {
    const c = this.ctx, w = p.o.water, h = p.hand, x = h.pos.x, z = h.pos.z; this.show = true; audio.hush(0, 0.5); w.stir = 0.2; for (let i = 0; i < 4; i++) { w.ring(x, z, 0.3 + i * 0.2); audio.sfx('bubble', { pitch: -12 + i * 2, gain: 0.5 + i * 0.12 }); this.tools.drops.splash(x, w.at[1], z, 0.3 + i * 0.15, 5); await p.pause(0.36 - i * 0.05); }
    await p.pause(0.4); void c.cam.play(this.moon.o.show!, 1.6); w.glowAt(x, z, 4); w.glow = 1; w.stir = 1; audio.sfx('rise', { pitch: -14 }); h.settle('open'); h.stand = -0.50; c.cam.shake(0.05, 1.4); this.tools.drops.splash(x, w.at[1], z, 2.0, 40); this.tools.crown.burst([x, w.at[1], z], 2.6, 1.0); await h.rise(1.1 / p.rate); await p.pause(0.25);
    h.stand = 0.42; h.up = 0.36; h.settle('open'); this.tools.drops.splash(x, w.at[1], z, 3.8, 90); this.tools.crown.burst([x, w.at[1], z], 6.4, 1.5); audio.sfx('splash', { pitch: -11 }); c.cam.shake(0.10, 1.0); await h.rise(1.25 / p.rate); for (let i = 0; i < 5; i++) { h.hold('top', v); this.tools.drops.drip(v.x, v.y - 1.4, v.z, 3.6, w.at[1], 14, 1.0); } audio.hush(1, 1.2);
    this.g.mark('hand'); this.sky(); void c.name('て', [x, w.at[1], z]); this.g.sound('手', 'pool'); this.g.confirm(['て'], 'pool'); await p.pause(0.5); for (let i = 0; i < 4; i++) audio.sfx('crack', { delay: (0.62 + i * 0.22) / p.rate, pitch: -5 - i }); await h.play('crack', { speed: p.rate }); void this.cast.says.e.say('fr.hand'); for (const f of this.cast.frogs) void f.play('gasp'); void c.wait(0.55).then(() => this.g.keep('hand', 'The pool put up its hand.')); p.playing = true; void h.play('wave').then(() => p.down()).then(() => { p.playing = false; }); await p.pause(0.4); w.glow = 0; this.show = false; // she may spell on while it still waves
  }

  // ───────────────────────────────────────── E6: two chopsticks, eighteen metres
  private async sticks(p: EchoPool): Promise<void> {
    const c = this.ctx, h = p.hand; this.show = true; void c.cam.play(this.moon.o.show!, 1.2); audio.hush(0, 0.3); await p.up('open', 0.7); h.settle('fist'); await p.down(0.6); await p.pause(0.2); void h.rise(1.6 / p.rate); await this.way.lay(0, h); await p.pause(0.15); await this.way.lay(1, h);
    this.g.mark('sticks'); this.later(['rim']); this.sky(); this.way.state = 1; this.way.sticksWay.on = true; c.nav.touch(); h.settle('open'); this.cast.nagi.settle('hatdown'); void c.name('はし', [SPAN.x0, 0.3, SPAN.z]); audio.hush(1, 2); h.settle('thumb'); this.cast.give('おおきい'); for (const q of [0, 1]) this.dai(q); void this.g.tell('s22.sticks'); await p.pause(0.8); this.show = false; p.leave(); void this.cast.says.e.say('fr.ookii');
  }
  private dai(q: number): void { const s = this.daiSigns[q]; if (s) void s.write(0.8); }
  /** 木 beside はし: half right. The Hand holds the leaf next to the chopsticks, tilts, almost. */
  private async halfRight(p: EchoPool, _leaf: string): Promise<void> { await p.up('pinch'); await p.hand.play('shrug'); p.caption('Half right. The pool turns the sign over and looks for the rest of it.'); await p.pause(0.8); await p.down(); }

  // ───────────────────────────────────────── E8: she writes 雨 into a hand
  private async bigRain(p: EchoPool): Promise<void> {
    const c = this.ctx, h = p.hand, w = p.o.water, first = !this.is('rain'); this.show = true; void c.cam.play(this.moon.o.show!, 1.0); await p.up('open'); h.settle('offer'); await p.pause(0.3); h.hold('palm', v); const palm: V3 = [v.x, v.y + 0.6, v.z + 0.4];
    if (first) {
      const falls: readonly (() => V3)[] = [() => { const f = this.cast.e.pos; return [f.x, f.y + 0.9, f.z + 0.2]; }, () => { const k = this.cast.kachi.pos; return [k.x, k.y + 1.5, k.z]; }, () => { const n = this.cast.nagi.pos; return [n.x, n.y + 1.5, n.z]; }, () => [w.at[0], w.at[1], w.at[2] + 1]];
      await this.g.brush('雨', { live: true, at: palm, size: 2.6, stroke: (i, last) => { void h.play('twitch'); const n = i - 4; if (n < 0) return; const q = falls[Math.min(3, n)](); this.tools.drops.drop([q[0], q[1] + 4, q[2]], [0, -2, 0], n === 3 ? 0.12 : 0.06, q[1]); void c.wait(0.62).then(() => { audio.sfx('plip', { pitch: [0, 4, 7, 12][Math.min(3, n)] }); if (n === 0) void this.cast.e.play('gasp'); if (n === 1) void this.cast.kachi.play('surprise'); if (n === 2) void this.cast.nagi.play('sniff'); if (n === 3) w.ring(w.at[0], w.at[2] + 1, 1.4); }); void last; } }); p.rate = 1; /* (writing is no impatience) */ }
    // it closes over the sheet, reaches up, takes a cloud …
    h.settle('fist'); audio.sfx('page', { pitch: -9 }); await p.pause(0.6); const m = this.cloud, x0 = h.pos.x; m.visible = true; m.scale.setScalar(2.6); m.position.set(x0 + 9, 9.4, h.pos.z - 0.5); h.settle('open'); void p.tween(1.5, (k) => { h.stand = 0.42 + 0.42 * k; m.position.x = x0 + 9 - 9 * k; }, ease.inOut); audio.sfx('whoosh', { pitch: -9 }); await p.pause(1.6); audio.hush(0, 0.4); h.settle('cup'); await p.pause(0.3);
    // … and wrings it out like a cloth
    const y0 = m.position.y; void h.play('squeeze', { speed: p.rate }); audio.sfx('wring'); audio.sfx('wring', { delay: 0.9 / p.rate, pitch: -3 }); await p.tween(1.5, (k) => { h.hold('top', v); m.position.set(v.x, Math.min(y0, v.y + 0.2), v.z); m.scale.set(2.6 - 1.3 * k + 0.25 * Math.sin(k * 26), 2.6 - 0.5 * k, 2.6 - 1.3 * k); m.rotation.y = k * 4; if (k > 0.35) this.tools.drops.drip(v.x, v.y - 0.8, v.z, 3.2, w.at[1], 3, 0.1); }, ease.linear);
    audio.hush(1, 0.5); audio.loop('rain', 0.85); audio.sfx('splash', { pitch: -6 }); w.rain = 1; if (first) this.g.mark('rain'); void c.mood.to(this.air(), 2.4); if (first) { this.sky(); audio.cue('colour'); void c.name('雨', [w.at[0], 0.2, w.at[2]]); this.wetWorld(true); }
    await p.tween(0.8, (k) => { m.scale.setScalar(1.3 * (1 - k) + 0.01); }); m.visible = false; audio.loop('frogs', 0.6); for (const f of this.cast.frogs) void f.play('sing'); void h.play('shrug'); void p.tween(0.4, (k) => { h.stand = 0.84 - 0.42 * k; }); await p.pause(first ? 0.45 : 1.2); if (!first) await p.down(); h.stand = 0.42; this.show = false;
    if (first) { p.leave(); void this.runForCover(); }
  }
  /** Everything the rain has done, at once or with a flood. */
  private wetWorld(live: boolean): void {
    const g = this.g; this.moon.o.water.rain = 1; this.cup.o.water.rain = 0.8; this.brella.visible = true; if (live) { void this.ctx.tween(1.2, (k) => { this.halves.ki.opacity(0.1 + 0.9 * k); this.halves.kyo.opacity(0.1 + 0.9 * k); this.d.wet.value = k; }); } else { this.d.wet.value = 1; this.halves.ki.opacity(1); this.halves.kyo.opacity(g.has('喬') || g.has('橋') ? 0 : 1); }
    if (live) { const [x, z] = [CUP.x + 2.65, CUP.z - 0.75]; this.cast.kachi.settle('stand'); void this.cast.kachi.walkTo([x, land(x, z), z], { free: true, speed: 2.7, face: -0.45 }); } // under his umbrella
    this.wetPoses(); this.cover();
  }
  private wetPoses(): void { if (!this.is('rain') || this.is('passed')) return; const { ka, e, ru } = this.cast; ka.settle('moon'); e.settle('hug'); ru.settle('hug'); }
  /** While it pours she stays where it is dry: the bag is full of paper. */
  private cover(): void { const wet = this.wetNow, far = this.her.pos.x > POOL.x; for (const b of this.banks) b.on = !wet; this.dry[0].on = wet && !far; this.dry[1].on = wet && far; this.way.sticksWay.on = this.is('sticks') && !this.is('bridge') && !wet; this.way.deckWay.on = this.is('bridge') && !wet; this.ctx.nav.touch(); this.her.nose = wet ? 0 : this.is('hand') ? 1 : 0.6; }
  private wetAt = -99;
  /** She will not go out into it, and one sees why: a hand into the rain, a look up, a shiver, and the word for what is missing. */
  private refuse(): void {
    const c = this.ctx, h = this.her; if (!this.wetNow || this.show || this.busyAnywhere || c.time < this.wetAt + 5) return; this.wetAt = c.time;
    void (async () => { await c.until(() => !h.walking); if (!this.wetNow || this.show || this.busyAnywhere) return; h.settle('lookup'); audio.sfx('plip', { pitch: 3 }); audio.sfx('plip', { pitch: 7, delay: 0.25 }); void this.g.once('refused', () => { void this.g.tell('s22.wet'); }); await c.wait(1.3); if (h.base === 'lookup') h.settle('hug'); void h.play('shiver'); await c.wait(0.7); if (this.wetNow && !this.show) { void this.cast.kachi.play('shiver'); void this.cast.says.kachi.say({ text: 'かさ…', romaji: 'kasa…' }); } })();
  }
  private async runForCover(): Promise<void> {
    const c = this.ctx, h = this.her; h.scarf.mood = 'up'; void h.play('surprise'); void this.g.fox.do('sneeze'); audio.sfx('cough'); for (const b of this.banks) b.on = true; this.way.sticksWay.on = true; c.nav.touch(); const on = this.way.on(h.pos), to = on || h.pos.x > POOL.x ? DRY_FAR : DRY_NEAR; void c.cam.play('main', 1.6); await h.walkTo(to, { speed: h.speed * 1.35 }); if (Math.hypot(h.pos.x - to[0], h.pos.z - to[1]) > 1.2) h.place([to[0], land(to[0], to[1]), to[1]]); this.cover(); if (!this.busyAnywhere) h.settle('hug'); h.scarf.mood = 'free'; this.brella.visible = true; void this.cast.says.e.say('fr.samui'); this.cast.give('さむいかさ'); void this.cast.kachi.play('shiver'); await c.wait(0.7); void this.cast.says.kachi.say({ text: 'かさ！', romaji: 'kasa!' });
  }

  // ───────────────────────────────────────── E9: one small umbrella between two very large fingers
  private async umbrella(p: EchoPool): Promise<void> {
    const c = this.ctx, big = p === this.moon, h = p.hand, w = p.o.water, her = this.her; this.show = true; p.caption('A paper umbrella. It opens itself.'); const l = this.cup.bank.make('umbrella', 'umbrella', 'かさ'), t = l.thing; if (l.item) l.item.enabled = false; 
    if (big) {
      const side = her.pos.x > POOL.x ? 1 : -1, x0 = h.pos.x, z0 = h.pos.z; h.pos.x = w.at[0] + side * 3.4; h.pos.z = 0.2; t.follow = () => { h.hold('pinch', v); t.pos.set(v.x, v.y - t.h * 1.05, v.z); }; void c.cam.play(this.moon.o.show!, 1.2); await p.up('pinch', 1.0); await p.unfold(l, 1.0); await p.pause(0.2);
      // it leans over the bank into the picture, and lets go: the umbrella sails down beside the big one, and she runs under it
      const q: V2 = [her.pos.x - side * 1.3, her.pos.z + 0.55], qy = land(...q) + 0.44; void c.cam.play({ look: [her.pos.x - side * 3.5, 1.75, her.pos.z - 0.4], yaw: 7, pitch: 15, fov: 20, frame: [13.2, 7.43], follow: 0 }, 1.6); void her.play('look');
      const lean0 = h.leanZ; await p.tween(1.3, (k) => { h.leanZ = lean0 - side * 0.62 * k; h.leanX = 0.25 * k; }); h.hold('pinch', v); const a = v.clone(); let k2 = 0; t.follow = (x) => { const w2 = 1 - k2; x.pos.set(a.x + (q[0] - a.x) * k2 + 0.22 * Math.sin(k2 * 8) * w2, a.y - t.h * 1.05 + (qy - a.y + t.h * 1.05) * k2, a.z + (q[1] - a.z) * k2); }; audio.sfx('unhang'); await p.tween(1.3, (k) => { k2 = k; }, ease.inOut);
      for (const b of this.banks) b.on = true; c.nav.touch(); await her.walkTo(q, { speed: her.speed * 1.35 });
      this.dryAgain(t, l.n); await p.pause(0.3); p.playing = true; void h.play('thumb'); void c.tween(0.7, (k) => { h.leanZ = -side * 0.62 * (1 - k); h.leanX = 0.25 * (1 - k); }).then(() => p.down()).then(() => { h.pos.x = x0; h.pos.z = z0; h.leanX = h.leanZ = 0; p.playing = false; }); // she may go: it goes home by itself
    } else { p.carry(l, 'palm'); await p.up('cup'); h.settle('offer'); await p.unfold(l); await p.pause(0.4); await this.cup.bank.hop(l, [her.pos.x + 0.1, her.pos.y + 0.5, her.pos.z + 0.1], { high: 1.0, seconds: 0.8 }); void h.play('wave'); this.dryAgain(t, l.n); await p.pause(0.8); await p.down(); }
    this.show = false; p.leave();
  }
  private dryAgain(t: Thing, _n: number): void { const her = this.her; this.umb = t; this.holdUmbrella(); this.g.mark('kasa'); this.later(['hana']); void this.ctx.name('かさ', [her.pos.x, her.pos.y + 1, her.pos.z]); her.settle('stand'); this.cover(); her.nose = 1; void her.play('look'); audio.sfx('pof'); audio.sfx('sniff', { delay: 0.8 }); this.g.confirm(['か', 'さ'], 'pool', { quiet: true }); }
  /** She carries it herself from now on. */
  private holdUmbrella(): void { const t = this.umb; if (!t) return; const her = this.her; t.pose = 'worn'; t.follow = (x) => { const s = Math.sin(her.yaw), co = Math.cos(her.yaw); x.pos.set(her.pos.x - co * 0.20 + s * 0.12, her.pos.y + her.air + 0.44, her.pos.z + s * 0.20 + co * 0.12); x.yaw = her.yaw; }; }

  // ───────────────────────────────────────── E10: two drops
  private async twoDrops(p: EchoPool): Promise<void> {
    if (!this.is('kasa') || this.is('drops')) { p.marks = this.is('drops'); return; }
    const c = this.ctx, w = p.o.water, big = p === this.moon; p.stones.show('か'); await c.wait(0.45); { const q = p.stones.spot(0, 1); void c.cam.play({ look: [q.x, q.y + w.r * 0.05, q.z], yaw: 7, pitch: 27, fov: 20, frame: [w.r * 1.35, w.r * 0.76] }, 1.1); } void this.g.tell('acc.2'); void this.g.fox.do('shake'); audio.sfx('leaves'); await c.wait(0.6); const at = p.stones.spot(0, 1).clone();
    for (const k of [0, 1]) { this.tools.drops.drop([at.x + (k ? 0.05 : -0.04) * w.r, at.y + (big ? 5 : 1.5), at.z], [0, 0, 0], big ? 0.16 : 0.045, at.y, '#a8d8f2', k * 0.28); } await c.wait(big ? 1.0 : 0.58); audio.sfx('inkdrop'); audio.sfx('inkdrop', { delay: 0.28, pitch: -3 }); await c.wait(0.28); p.stones.show('が'); audio.beat('が'); this.g.confirm(['が'], 'pool'); w.ring(at.x, at.z, 0.9); this.tools.drops.splash(at.x + 0.05 * w.r, at.y + 0.06 * w.r, at.z, big ? 0.9 : 0.16, 9);
    this.g.mark('drops'); this.cup.marks = this.moon.marks = true; await c.wait(1.1); void c.cam.play(p.o.shot, 1.0); p.stones.clear();
  }
  /** A sheet folds itself, corner over corner. Kachi's actors. The fox has seen this trick before and looks elsewhere. */
  private async origami(p: EchoPool, r: Answer): Promise<void> {
    const first = !this.is('origami'), big = p === this.moon; this.her.nose = 0.3; p.caption(r.result.appears); this.g.mark('heavier');
    if (big) { await p.up('open'); for (const id of ['cat', 'fish'] as const) { const l = this.moon.bank.make(id, 'origami', 'おりがみ'), t = l.thing; p.carry(l, 'palm'); p.hand.settle('offer'); await p.unfold(l, 1.6); void t.do('bow'); await p.pause(0.9); t.follow = null; await this.moon.bank.hop(l, [p.o.water.at[0] + (id === 'cat' ? -2.4 : 2.4), p.o.water.at[1], p.o.water.at[2] + 0.6], { high: 2, seconds: 0.7 }); this.moon.bank.plunge(t.pos.x, t.pos.z, 2); this.moon.bank.float(l, 0.4, id === 'cat' ? Math.PI : 0); } await p.down(); } else {
      const k = this.cast.kachi; await p.up('open'); const made: Live[] = [];
      for (const id of ['cat', 'fish'] as const) { const l = p.bank.make(id, 'origami', 'おりがみ'); l.thing.fx.uFx.value.w = 0.7; p.carry(l, 'palm'); p.hand.settle('offer'); await p.unfold(l, 1.5); void l.thing.do(id === 'cat' ? 'bow' : 'wobble'); await p.pause(0.8); await p.bank.land(l, [k.pos.x + (id === 'cat' ? -1.1 : -0.5), 0, k.pos.z + (id === 'cat' ? 0.9 : 1.25)], () => p.rate); made.push(l); } void p.down();
      if (first) { void k.play('happyTears'); for (const l of made) void p.bank.wear(l, k, 'above'); }
    }
    if (first) { this.g.mark('origami'); void this.ctx.name('おりがみ', [this.cast.kachi.pos.x, 1, this.cast.kachi.pos.z]); this.g.confirm(['おりがみ'], 'pool'); await this.cast.says.kachi.say({ text: 'ありがとう！', romaji: 'arigatou!' }); this.wetPoses(); }
  }

  // ───────────────────────────────────────── E11: the word for bridge was broken in two
  private puzzles(): void {
    const c = this.ctx, g = this.g, her = this.her, k = this.cast, dry = () => !this.wetNow;
    c.zone([[9.2, -7], [21, -7], [21, 12], [9.2, 12]], { enter: () => { this.far = true; if (this.is('sticks') && !this.is('crossed')) { g.mark('crossed'); void g.tell('s22.cross'); c.after(2.6, () => { if (!c.gone && !this.show && !this.is('rain') && !this.moon.open) g.seek(); }); /* small grey frogs in the snow: the one the ribbon speaks of shines once */ } }, leave: () => { this.far = false; } });
    // What the lines NAME, where the fox would look at something else first (Stage.names): the pool she is to ask, the chopsticks under her feet, the woman, the light over the theatre.
    { const pool: V3 = [POOL.x, WATER + 0.4, POOL.z]; g.names({ 'goal.2-2.d': pool, 'goal.2-2.e': [(SPAN.x0 + SPAN.x1) / 2, 0.5, SPAN.z], 'goal.2-2.f': () => ({ pos: k.dry[1].pos, lift: 0.4 }), 'goal.2-2.g': pool, 'goal.2-2.i': pool, 'goal.2-2.j': () => ({ pos: k.nagi.pos, lift: 1.0 }), 'goal.2-2.k': [20.4, 2.5, -10.2] }); }
    g.hint({ id: 'two wishes', open: () => !this.is('rain1'), look: () => (this.is('ame') ? { at: { pos: k.ka.pos, lift: 0.6 }, thing: 'flat frog with a leaf' } : { at: { pos: k.e.pos, lift: 0.8 }, thing: 'open mouth' }), think: () => (this.is('ame') ? { a: this.d.rain, aName: 'old round stone', b: [CUP.x, 0.7, CUP.z], bName: 'bowl' } : { a: { pos: k.e.pos, lift: 0.8 }, aName: 'open mouth', b: [CUP.x, 0.7, CUP.z], bName: 'bowl' }), sign: () => (this.is('ame') ? '雨' : null), act: (s) => { const w = this.is('ame') ? k.ka : k.e, at: V3 = [w.pos.x, w.pos.y + 0.7, w.pos.z]; return this.spark(s, () => at, this.is('ame') ? this.d.rain : at, [CUP.x, 0.7, CUP.z]); }, show: async () => { if (!this.is('ame')) { await this.auto(this.cup, 'あめ', null); return; } if (!g.has('雨')) g.take('雨', [k.ka.pos.x, k.ka.pos.y + 0.9, k.ka.pos.z]); await this.auto(this.cup, 'あめ', '雨'); }, about: { verb: 'spell', needs: ['あめ', '雨'], kanji: 'cloud or candy', funny: 'candy, as often as she likes' } as never });
    g.hint({ id: 'three presents', open: () => !this.is('kami'), look: () => ({ at: { pos: k.kachi.pos, lift: 0.9 }, thing: g.has('紙') ? 'drawer that is still empty' : 'empty drawer' }), think: () => ({ a: { pos: k.kachi.pos, lift: 0.9 }, aName: 'empty drawer', b: [CUP.x, 0.7, CUP.z], bName: 'bowl' }), sign: () => '紙', act: (s) => this.spark(s, () => [k.kachi.pos.x + 0.3, k.kachi.pos.y + 0.9, k.kachi.pos.z + 0.3], [k.kachi.pos.x + 0.3, k.kachi.pos.y + 0.9, k.kachi.pos.z + 0.3], [CUP.x, 0.7, CUP.z]), show: async () => { if (!g.has('紙')) g.take('紙', [k.kachi.pos.x, 0.9, k.kachi.pos.z]); await this.auto(this.cup, 'かみ', '紙'); }, about: { verb: 'spell', needs: ['かみ', '紙'], kanji: 'hair, a god or paper', funny: 'hair on whoever stands nearest' } as never });
    g.hint({ id: 'wake it', open: () => !this.is('hand'), look: () => ({ at: [POOL.x - 3, WATER + 0.4, POOL.z + 1], thing: 'big dark pool' }), think: () => ({ a: [CUP.x, 0.7, CUP.z], aName: 'spiral on the small bowl', b: [POOL.x - 4, WATER + 0.3, POOL.z + 1], bName: 'spiral on the big pool' }), act: (s) => this.spark(s, () => this.d.te, [CUP.x, 0.7, CUP.z], [POOL.x - 3.5, WATER + 0.3, POOL.z + 1]), show: () => this.auto(this.moon, 'て', null), about: { verb: 'spell', needs: ['て'], funny: 'one slow bubble' } as never });
    g.hint({ id: 'ha-shi', open: () => !this.is('sticks'), look: () => ({ at: this.d.note, thing: 'old note' }), think: () => ({ a: this.d.note, aName: 'old note', b: [POOL.x - 3, WATER + 0.4, POOL.z + 1], bName: 'big pool' }), act: (s) => this.spark(s, () => this.d.note, this.d.note, [POOL.x - 3.5, WATER + 0.3, POOL.z + 1]), show: () => this.auto(this.moon, 'はし', null), about: { verb: 'spell', needs: ['はし'], funny: 'a pair to eat with' } as never });
    g.hint({ id: 'big rain', open: () => !this.is('rain'), look: () => ({ at: { pos: k.dry[1].pos, lift: 0.4 }, thing: 'dry frogs' }), think: () => ({ a: this.d.rain, aName: 'old round stone', b: [POOL.x, WATER + 0.4, POOL.z + 1], bName: 'big pool' }), sign: () => '雨', act: (s) => this.spark(s, () => [k.dry[1].pos.x, k.dry[1].pos.y + 0.5, k.dry[1].pos.z], this.d.rain, [POOL.x, WATER + 0.3, POOL.z + 1]), show: async () => { if (!g.has('雨')) g.take('雨'); await this.auto(this.moon, 'あめ', '雨'); }, about: { verb: 'spell', needs: ['あめ', '雨'], kanji: 'rain or candy, nine metres tall', funny: 'a candy as big as a house' } as never });
    g.hint({ id: 'umbrella', open: () => this.wetNow, look: () => ({ at: [AT.brella[0], 1.9, AT.brella[1]], thing: 'thing that keeps the theatre man dry' }), think: () => ({ a: [AT.brella[0], 1.9, AT.brella[1]], aName: 'big umbrella', b: [POOL.x, WATER + 0.4, POOL.z], bName: 'big pool' }), act: (s) => this.spark(s, () => [AT.brella[0], 1.9, AT.brella[1]], [AT.brella[0], 1.9, AT.brella[1]], [POOL.x, WATER + 0.3, POOL.z]), show: () => this.auto(this.moon, 'かさ', null), about: { verb: 'spell', needs: ['かさ'], funny: 'everything else gets wet too' } as never });
    g.ring({ id: 'bridge', at: [this.d.ki[0] + 1.02, this.d.ki[1], this.d.ki[2] + 0.05], stand: [this.d.ki[0] - 1.75, this.d.ki[2] + 1.15], fixed: ['木'], thing: 'rock with half a sign', wants: () => (g.has('喬') && !g.has('橋') ? ['喬'] : null), signs: {}, makes: { 橋: async (a: { live: boolean; ring: { solved(): void } }) => { if (a.live) { void c.name('木', this.d.ki); g.take('橋', this.d.ki); a.ring.solved(); this.halves.ki.opacity(0.0); await c.wait(1.2); } else this.halves.ki.opacity(0); } }, when: () => this.is('rain') && !g.has('橋') && dry() } as never);
    g.hint({ id: 'ha-shi with a sign', open: () => g.has('橋') && !this.is('bridge'), look: () => ({ at: [SPAN.x0 + 1, 0.4, SPAN.z], thing: 'two very long chopsticks' }), think: () => ({ a: this.d.ki, aName: 'sign on the rock', b: [POOL.x, WATER + 0.4, POOL.z], bName: 'big pool' }), sign: () => '橋', act: (s) => this.spark(s, () => [SPAN.x0 + 1, 0.5, SPAN.z], this.d.ki, [POOL.x, WATER + 0.3, POOL.z]), show: () => this.auto(this.moon, 'はし', '橋'), about: { verb: 'spell', needs: ['はし', '橋'], kanji: 'bridge, edge or chopsticks', funny: 'the Hand runs one finger along the edge' } as never });
    g.hint({ id: 'this ha-shi', goal: () => (this.side > 0 ? 'goal.2-2.k' : this.is('sign') ? 'goal.2-2.j' : 'goal.2-2.i') /* (no word about the woman before she is there) */, open: () => this.is('bridge') && !this.is('passed'), look: () => ({ at: [this.way.arc.value > 0 ? (SPAN.x0 + SPAN.x1) / 2 : SPAN.x0, 1.5, SPAN.z], thing: 'middle of the bridge' }), act: (s) => this.spark(s, () => [SPAN.x0, 0.6, SPAN.z], [SPAN.x0, 0.6, SPAN.z], [SPAN.x1, 0.6, SPAN.z]), show: async () => { if (this.lane === 0) await this.dash(1); await this.pass(); }, about: { verb: 'walk', needs: ['はし'], funny: 'she is always there first' } as never });
    g.onJoin((ch) => { if (ch !== '橋' || !this.is('rain')) return false; void c.name('木', this.d.ki); this.halves.ki.opacity(0); return true; }); // made in the bag instead of at the rock: she does need it
    void her;
  }
  /** The fox does it: her stones hop on the water by themselves. */
  private async auto(p: EchoPool, text: string, leaf: string | null): Promise<void> { if (this.show || p.busy) return; const other = p === this.cup ? this.moon : this.cup; if (other.open) other.leave(); const was = p.open; if (was) { p.leave(); await this.ctx.until(() => !p.open); } this.cast.give(text); void this.ctx.cam.play(p.o.shot, 1.2); await this.ctx.wait(0.8); let s = ''; for (const c of text) { s += c; p.stones.show(s); await this.ctx.wait(0.45); } await p.answer(text, leaf); if (!this.busyAnywhere) void this.ctx.cam.play('main', 1.6); }
  /** The fox sits in the bag. It blows a little light to where one should look. */
  private async spark(step: 1 | 2, look: () => V3, a: V3, b: V3): Promise<boolean> { const p = this.her.pos, from: V3 = [p.x, p.y + 0.7, p.z]; this.her.nose = 1; audio.sfx('sniff'); const fly = async (q: V3, r: V3) => { audio.sfx('sparkle', { gain: 0.5 }); for (let i = 0; i < 18; i++) { const t = i / 17, d = this.tools.drops; d.drop([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t + Math.sin(t * 3.14) * 1.1, q[2] + (r[2] - q[2]) * t], [0, 0.9, 0], 0.045, -9, '#ffd970', t * 0.8); } await this.ctx.wait(1.0); }; if (step === 1) await fly(from, look()); else { await fly(from, a); await fly(a, b); } return true; }

  private async bridge(p: EchoPool): Promise<void> {
    const c = this.ctx, h = p.hand; this.show = true; if (this.way.state < 1) { this.way.set(1); this.g.mark('sticks'); this.sky(); } p.caption('A red bridge, still dripping.'); void c.cam.play(this.moon.o.show!, 1.1); await p.up('open'); const scale = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26];
    await this.way.planksDown(h, (i) => { audio.sfx('tok', { pitch: scale[i] - 7, pan: (i / 16 - 0.5) * 1.2 }); }); h.settle('cup'); for (const q of this.daiSigns) q.opacity(0); await this.way.bend(() => { audio.cue('word'); void c.name('橋', [Crossing.mid, 1.4, SPAN.z]); }); this.g.mark('bridge'); this.way.state = 2; this.g.confirm(['橋'], 'pool'); this.g.sound('橋', 'pool'); this.cover(); c.after(1.0, () => { this.g.keep('planks'); }); await p.pause(0.2); p.playing = true; void this.way.tune(h).then(() => p.down()).then(() => { p.playing = false; }); await p.pause(0.7); p.leave(); void c.until(() => !p.open).then(() => this.nagiComes()); // two fingers run along the planks while she is already stamping up the bank
  }

  // ───────────────────────────────────────── E12: this ha-shi
  private gate: NavPiece | null = null;
  private guard(): void {
    // (nav has already pulled the click to the edge of the dry place: whoever clicks there wants to get out)
    this.ctx.on('walk:click', (e) => { if (!this.wetNow) return; const d = this.nearDry(); if (Math.hypot(e.x - d[0], e.z - d[1]) > 0.7) this.refuse(); });
    const c = this.ctx, x = GUARD, z = SPAN.z; this.gate = c.nav.block([[x - 0.95, z - 2.2], [x + 0.95, z - 2.2], [x + 0.95, z + 2.2], [x - 0.95, z + 2.2]], { on: false });
    c.zone([[SPAN.x0 - 3.2, SPAN.z - 3.4], [SPAN.x1 + 0.8, SPAN.z - 3.4], [SPAN.x1 + 0.8, SPAN.z + 3.4], [SPAN.x0 - 3.2, SPAN.z + 3.4]], { enter: () => { if (this.guarding && !this.show) void c.cam.play(this.lanes, 1.3); }, leave: () => { if (this.guarding && !this.show) void c.cam.play('main', 1.4); } });
    for (const [n, s] of [['left', -1], ['middle', 0], ['right', 1]] as const) c.interact({ id: `lane:${n}`, at: { pos: new Vector3(x - 2.3, 1.3, z + s * 1.3) }, lift: 0, r: s ? 0.72 : 0.95, remote: true, priority: 0.1, when: () => this.guarding && !this.show, use: () => { this.tryLane(s, true); } });
    c.interact({ id: 'guard', at: this.cast.nagi, lift: 0.9, r: 1.0, remote: true, quiet: true, priority: 0.12, when: () => this.guarding && !this.show && !this.dashing, use: () => { this.tryLane(0, true); } }); // whoever clicks the woman wants to get past her: she knocks, and the second time she steps aside
    c.on('walk:click', (e) => { if (!this.guarding || this.show) return; const side = this.way.on(e) && Math.abs(e.z - z) > 0.72 ? (Math.sign(e.z - z) as -1 | 1) : 0, near = this.her.pos.x < x; if (side || e.x < x !== near) this.tryLane(side, false); });
  }
  private tryLane(side: -1 | 0 | 1, walk: boolean): void {
    const x = GUARD, z = SPAN.z, near = this.her.pos.x < x ? -1 : 1; if (walk && (side || this.lane === 0)) void this.her.walkTo([x + near * 1.5, z + side * 1.2], { face: [x, z + side * 1.2] });
    if (side) void this.dash(side); else if (this.lane === 0) { this.met = true; this.asked++; void this.knock(); } else void this.pass();
  }
  /** She has walked up to the woman and stands before her: that is asking, too. */
  private met = false;
  private get guarding(): boolean { return this.is('sign') && !this.is('passed'); }
  /** From which bank she came. Once she is behind Nagi, however she did it, she has walked over the bridge. */
  private side = 0;
  private behind(): boolean { const x = this.her.pos.x; if (!this.guarding) { this.side = 0; return false; } this.side ||= x < GUARD ? -1 : 1; return !this.show && !this.dashing && this.way.on(this.her.pos) && (x - GUARD) * this.side < -1.0; }
  /** She stamps up the bank, plants a board and reads it out, one knock for every sound. */
  private async nagiComes(): Promise<void> {
    const c = this.ctx, n = this.cast.nagi, x = GUARD, z = SPAN.z; this.show = true; void c.cam.play('board', 1.8); n.staff = 'hands'; n.place([SPAN.x0 - 2.6, land(SPAN.x0 - 2.6, z + 4.6), z + 4.6], 2.6); n.settle('ride'); const p = this.moon, stop = p.impatient(); await n.walkTo([this.boardAt[0] - 1.02, this.boardAt[2] + 0.42], { speed: 4.2, free: true, face: 0.5 }); void n.play('stamp'); await p.pause(0.4); this.board.visible = true; audio.sfx('thud'); audio.sfx('rap'); this.g.mark('sign'); for (const s of this.boardText) void s.write(0.5); await p.pause(0.3); void n.turnTo(0.3);
    let i = 0; const knock = c.every(0.27, () => { if (i++ < 12) audio.sfx('rap', { pitch: i % 3 }); }); this.cast.give('このはしわたるべからず'); void this.cast.says.nagi.say('n.sign').then(knock); await p.pause(1.7); void c.cam.play(this.lanes, 1.7); await n.walkTo([SPAN.x0 - 1.0, z], { speed: 4.4 * p.rate, free: true }); await n.walkTo([x, this.way.height(x), z], { speed: 4.6 * p.rate, free: true, face: -Math.PI / 2 }); stop(); p.rate = 1; this.stand(0); n.settle('cross'); this.show = false; if (this.her.pos.x < SPAN.x0 - 3.5 || this.her.pos.x > SPAN.x1 + 1) void c.cam.play('main', 1.6);
  }
  private stand(lane: -1 | 0 | 1): void { this.lane = lane; const n = this.cast.nagi, x = GUARD, z = SPAN.z + lane * 1.32; n.nav = null; n.pos.set(x, this.way.height(x), z); if (this.gate) this.gate.on = lane === 0; this.ctx.nav.touch(); if (lane) for (const d of [-0.5, 0.1, 0.7]) fx.sparkle([x + d, this.way.height(x + d) + 0.25, SPAN.z], { size: 0.8, n: 6, quiet: d !== 0.1 }); /* now the middle is free */ n.settle('cross'); void n.turnTo(this.her.pos.x < x ? -Math.PI / 2 : Math.PI / 2); }
  /** She is there first. */
  private async dash(side: -1 | 1): Promise<void> { const n = this.cast.nagi; if (this.lane === side || this.dashing) return; this.dashing = true; const x = GUARD; n.settle('ride'); await n.walkTo([x, this.way.height(x), SPAN.z + side * 1.32], { free: true, speed: 4.6 }); this.stand(side); this.dashing = false; audio.sfx('giantstep', { gain: 0.4, pitch: 9 }); void n.play('stamp'); void this.cast.says.nagi.say({ text: 'はし！', romaji: 'hashi!' }, { now: true });
    if (!this.is('edge')) { this.g.mark('edge'); this.ctx.after(0.5, () => { game.ui.label({ at: [x + 1.9, this.way.height(x) + 0.8, SPAN.z + side * 1.5], kana: 'はし', meaning: 'edge', seconds: 3.6 }); }); } } // the third はし: nobody ever said what the joke is (Jonas passed her "without understanding what was funny")
  private dashing = false;
  /** The pole knocks on the board. The second time she cannot bear it and shows what it means. */
  private async knock(): Promise<void> { const c = this.ctx, n = this.cast.nagi; await c.wait(0.5); await c.until(() => !this.her.walking); if (!this.guarding) return; audio.sfx('knock'); void n.play('shake'); if (this.asked >= 2) { await c.wait(0.7); await this.dash(this.asked % 2 ? -1 : 1); } }
  /** Down the middle, where nobody is standing now. */
  private async pass(): Promise<void> {
    if (this.is('passed') || this.show) return; const c = this.ctx, her = this.her, n = this.cast.nagi, k = this.cast, z = SPAN.z, h = this.way.height; this.show = true; const dir = this.side ? -this.side : her.pos.x < GUARD ? 1 : -1, far = dir > 0 ? SPAN.x1 + 1.6 : SPAN.x0 - 1.6; if (this.gate) this.gate.on = false; c.nav.touch(); void c.cam.play(this.lanes, 1.0); if ((her.pos.x - GUARD) * dir < 0) await her.walkTo([dir > 0 ? Math.min(GUARD - 1.3, Math.max(SPAN.x0 + 0.9, her.pos.x + 0.6)) : Math.max(GUARD + 1.3, Math.min(SPAN.x1 - 0.9, her.pos.x - 0.6)), z]); void c.wait(2.2).then(() => c.cam.play('bridge', 2.4)); await her.walkTo([far, z]); this.g.mark('passed');
    // she looks at the feet, at the board, at the edge; and then the straw is shaking
    void n.turnTo([her.pos.x, her.pos.z]); await n.play('look'); await n.turnTo(Math.PI); void n.play('laugh'); audio.sfx('laugh', { gain: 0.4, pitch: -2 }); await c.wait(0.8); this.show = false;
    // she may stay and watch the others, or walk on: then the picture goes with her
    let gone = Math.hypot(her.pos.x - far, her.pos.z - z) > 1.1, over = false; if (gone) void c.cam.play('main', 1.4); else { void c.until(() => over || Math.hypot(her.pos.x - far, her.pos.z - z) > 1.1).then(() => { if (!over) { gone = true; void c.cam.play('main', 1.4); } }); void c.cam.play('file', 2.2); }
    await this.file(true, () => { over = true; if (!gone) void c.cam.play('main', 2.2); });
  }
  /** The others follow in single file, exactly in the middle, toes together; last the little Hand from the Cup, on two fingers. */
  private async file(live: boolean, last?: () => void): Promise<void> {
    const c = this.ctx, k = this.cast, z = SPAN.z, h = this.way.height, list = [k.kachi, k.ka, k.e, k.ru], end: V2[] = [[17.4, -2.9], [16.5, -1.9], [15.7, -2.7], [15.0, -3.6]]; k.settle();
    if (!live) { list.forEach((a, i) => { a.place([end[i][0], land(...end[i]), end[i][1]], -0.4); a.settle('stand'); }); k.nagi.nav = null; k.nagi.place([AT.boat[0] - 0.1, WATER + 0.18, AT.boat[1] - 0.6], 0.25); return; }
    await Promise.all(list.map(async (a, i) => { a.settle('stand'); a.nav = null; await c.wait(i * 0.75); await a.walkTo([SPAN.x0 - 1.2, land(SPAN.x0 - 1.2, z), z], { free: true, speed: 3.8 }); for (let q = 0; q <= 8; q++) { const x = SPAN.x0 + ((SPAN.x1 - SPAN.x0) * q) / 8; await a.walkTo([x, h(x), z], { free: true, speed: 2.9 }); } await a.walkTo([end[i][0], land(...end[i]), end[i][1]], { free: true, speed: 2.2 }); await a.turnTo(-0.4); }).concat([this.littleHand(last)]));
    const n = k.nagi; n.settle('ride'); await n.walkTo([SPAN.x0 - 1, h(SPAN.x0), z], { free: true, speed: 2.4 }); n.place([AT.boat[0] - 0.1, WATER + 0.18, AT.boat[1] - 0.6], 0.25); n.settle('row'); n.tempo = 0.8;
  }
  /** Last of all, the small Hand from the Cup, on two fingers. */
  private async littleHand(near?: () => void): Promise<void> {
    const c = this.ctx, h = this.cup.hand, k = h.scale, x0 = h.pos.x, z0 = h.pos.z, l0 = h.level, z = SPAN.z; await c.wait(5.6); h.settle('legs'); h.up = 1; h.visible = true; const at = (x: number, y: number, q: number) => { h.pos.x = x; h.pos.z = q; h.level = y + 0.1 * k; }; let last = SPAN.x0 - 2.4; at(last, land(last, z), z); h.gait = 1; h.turnY = Math.PI / 2;
    await c.tween(6.6, (u) => { const x = SPAN.x0 - 2.4 + (SPAN.x1 - SPAN.x0 + 5.6) * u; at(x, x > SPAN.x0 && x < SPAN.x1 ? this.way.height(x) : land(x, z), z); if (Math.floor(x * 2.2) !== Math.floor(last * 2.2)) audio.sfx('tok', { pitch: 7, gain: 0.35 }); last = x; h.gait = 1; if (u > 0.72 && near) { near(); near = undefined; } }, ease.linear); near?.(); await c.wait(0.4); h.settle('open'); h.turnY = 0; h.level = land(last, z) - 0.2; await h.play('wave'); await h.sink(0.4); h.level = l0; h.pos.x = x0; h.pos.z = z0;
  }

  // ───────────────────────────────────────── from the flags, after a reload too
  start(): void {
    const c = this.ctx, k = this.cast, g = this.g, F = this.is.bind(this); if (F('sticks')) for (const q of [0, 1]) { void this.daiSigns[q].write(0.01); if (F('bridge')) this.daiSigns[q].opacity(0); }
    this.later([...(F('ame') || g.has('雨') ? ['rain' as const] : []), ...(F('rain1') || F('kami') ? ['tray' as const] : []), ...(F('kami') || F('hand') ? ['te' as const] : []), ...(F('hand') ? ['note' as const] : []), ...(F('kasa') || g.has('花') ? ['hana' as const] : []), ...(F('sticks') ? ['rim' as const] : [])]);
    // she comes up from the boat, and the picture goes with her to the small bowl: that is where it begins
    this.wasNear = this.near; if (this.near) { if (!F('spelled') && Math.hypot(this.her.pos.x + 4.6, this.her.pos.z - 8.2) < 0.8) void c.opened.then(() => { if (!this.busyAnywhere) void this.her.walkTo([-7.7, 6.4], { face: [CUP.x, CUP.z] }); }); void c.opened.then(() => c.wait(0.5)).then(() => { if (this.near && !this.busyAnywhere) void c.cam.play('near', 2.2); }); }
    this.way.set(F('bridge') ? 2 : F('sticks') ? 1 : 0); this.sky(true); this.far = this.moonFar = this.her.pos.x > 5.5; c.mood.set(this.air()); if (F('rain')) { this.wetWorld(false); audio.loop('rain', 0.8); } if (F('drops')) this.cup.marks = this.moon.marks = true; this.her.nose = F('hand') ? 1 : 0.6; this.moon.o.water.stir = 0;
    if (this.g.has('花')) this.cast.give('はな'); if (F('hana')) this.d.bloom.value = 24; if (F('sticks') && !F('bridge')) k.nagi.settle('hatdown');
    if (F('kasa')) { const l = this.cup.bank.make('umbrella', 'umbrella', 'かさ'); l.thing.unfolded = 1; l.thing.fx.uFx.value.set(1, 0, 0, 0.4); if (l.item) l.item.enabled = false; this.umb = l.thing; this.holdUmbrella(); }
    this.cup.restore(); if (F('kami')) this.tools.sheets.go([CUP.x, 1, CUP.z], [AT.tray[0], land(...AT.tray) + 0.07, AT.tray[1]], 1.15, true);
    if (F('sign')) { this.board.visible = true; for (const s of this.boardText) void s.write(0.01); if (!F('passed')) this.stand(0); } else if (F('bridge')) void c.opened.then(() => this.nagiComes());
    if (F('passed')) void this.file(false); if (this.wetNow) { const d = this.nearDry(); this.her.place([d[0], land(...d), d[1]]); this.her.settle('hug'); }
    c.zone([[18.2, -8], [21.2, -8], [21.2, 5], [18.2, 5]], { enter: () => { if (this.is('passed')) void g.next(); } }); // she need not wait for the others, who are still crossing
    // "Over there, where the light is": then a click on the light is the way, too (Jonas stood under it and clicked it three times)
    c.interact({ id: 'light', at: [20.4, 2.5, -10.2], r: 1.7, stand: [19.6, -6.6], quiet: true, priority: 0.05, when: () => !this.show && (this.is('passed') || this.guarding && this.side > 0), use: () => { if (!this.is('passed')) this.g.mark('passed'); void g.next(); } });
  }
  private wasNear = false; private noteT = 1.5; private kaT = 6; private dryT = 3; private callT = 0.6; private teT = 9; private calls = 0;
  private async call(): Promise<void> {
    const k = this.cast; k.pool = this.cup; if (this.busyAnywhere) return;
    if (!this.is('ame')) { if (++this.calls % 4 === 0) { await this.trick(); return; } void k.e.play('gasp'); await k.say('e', 'fr.ame'); return; }
    if (!this.is('rain1')) { k.ka.settle('moon'); void k.ka.play('gasp'); if (!this.g.has('雨')) { this.later(['rain'], 0.6); this.g.take('雨', [k.ka.pos.x + 0.1, k.ka.pos.y + 0.9, k.ka.pos.z + 0.3]); } await k.say('ka', 'fr.ame'); return; }
    this.later(['tray'], 0.6); void k.kachi.play('drawer'); await k.say('kachi', { text: 'かみ…', romaji: 'kami…' });
  }
  /** Seen from so high up the moon would only be a slice between two cliffs: there it lies in the water and nowhere else. */
  private moonUp = 1;
  private update(dt: number): void {
    if (dt > 0 && this.behind()) void this.pass();
    // She was on the theatre's side already when the woman took her place on the bridge: nobody sends her back over it only to come here again. She may go on, or play with her. (Jonas: "but I am already on the other side of her", three quarters of a minute.)
    if (dt > 0 && this.guarding && !this.show && this.side > 0 && this.her.walking && this.her.pos.x > 18.2 && !this.ctx.app.input.locked) { this.g.mark('passed'); void this.g.next(); }
    this.cast.dry[3].visible = !(this.her.pos.x > 9.5 && (this.ctx.cam.shot.frame?.[0] ?? 0) < 30);                  // he sits far left: out of every picture of the far bank, and people are never skipped by themselves
    { const s = this.ctx.cam.shot, up = (s.pitch ?? 0) > 15.5 && (s.frame?.[0] ?? 0) < 25.5 ? 0 : 1; if (this.moonUp !== up || Math.abs(this.ctx.mood.real('disc') - up) > 0.01) { this.moonUp = Math.abs(up - this.moonUp) < 0.02 ? up : this.moonUp + (up - this.moonUp) * Math.min(1, dt * 5); this.ctx.mood.pin({ disc: this.moonUp }); } }
    const c = this.ctx, k = this.cast, her = this.her.pos; if (this.far !== this.moonFar && !this.show) { this.moonFar = this.far; void c.mood.to(this.air(), 1.8); }
    if (this.show || this.talking || this.cup.open || this.moon.open || c.app.input.locked || c.time < 2) return;
    if (this.near !== this.wasNear) { this.wasNear = this.near; void c.cam.play(this.near ? 'near' : 'main', 1.6); }
    const near = Math.hypot(her.x - CUP.x, her.z - CUP.z) < 9 && her.x < 0;
    // Three wishes, one after the other: whoever's turn it is says it, again and again. If nobody does anything for a long time, the frogs show each other how it is done.
    this.callT -= dt; if (this.callT < 0 && near && !(this.is('rain1') && this.is('kami')) && !this.is('rain')) { this.callT = 7.5; this.talking = true; void this.call().finally(() => { this.talking = false; }); return; }
    { const w = near && !this.wetNow && this.is('hand') ? this.wishing : null; if (w && (this.wishT -= dt) < 0) { this.wishT = 18; this.talking = this.told = true; void this.wishFor(w).finally(() => { this.talking = false; }); return; } }
    this.kaT -= dt; if (this.kaT < 0 && near && this.is('kasa') && !this.is('origami')) { this.kaT = 24; this.talking = true; void this.kachiFolds(); return; }
    this.noteT -= dt; if (this.noteT < 0 && !this.is('sticks') && this.is('hand') && her.x < 0) { this.noteT = 26; this.talking = true; void this.readNote().finally(() => { this.talking = false; }); return; }
    this.teT -= dt; if (this.teT < 0 && this.is('kami') && !this.is('hand') && her.x < POOL.x) { this.teT = 9; this.talking = true; for (const x of k.frogs) { x.side = 1; void x.play('highfive'); } this.moon.o.water.ring(POOL.x - 3, POOL.z + 2, 1); void k.says.e.say('fr.hand').finally(() => { this.talking = false; }); return; }
    // with the keys: she walks down the middle by herself
    if (this.guarding && !this.dashing) { const x = GUARD, dz = her.z - SPAN.z; if (Math.abs(her.x - x) < 2.4 && Math.abs(dz) > 0.8 && this.her.gait > 0.3) void this.dash(dz > 0 ? 1 : -1); else if (this.lane !== 0 && Math.abs(her.x - x) < 0.5 && Math.abs(dz) < 0.8) { void this.pass(); return; } if (Math.abs(her.x - x) > 2.8) this.met = false; else if (!this.met && this.lane === 0 && Math.abs(her.x - x) < 1.8 && Math.abs(dz) < 0.8 && this.her.gait < 0.1) { this.met = true; this.asked++; void this.knock(); } }
    if (this.is('sticks') && !this.is('tried') && !this.is('rain') && her.x < 4) { this.g.mark('tried'); void this.kachiTries(); }
    this.dryT -= dt; if (this.dryT < 0 && this.is('crossed') && !this.is('rain') && her.x > 6) { this.dryT = 13; this.talking = true; k.pool = this.moon; for (const d of k.dry) void d.play('sing'); void k.say('dry', 'fr.ame').finally(() => { this.talking = false; }); }
  }
  /** One foot on it, with the cupboard on his back. No. */
  private async kachiTries(): Promise<void> { const a = this.cast.kachi, h = this.way.height; a.nav = null; a.settle('stand'); await a.walkTo([SPAN.x0 - 1.0, land(SPAN.x0 - 1.0, SPAN.z), SPAN.z - 0.6], { free: true }); if (this.busyAnywhere || this.is('rain')) return; await a.walkTo([SPAN.x0 + 0.3, h(SPAN.x0 + 0.3) - 0.08, SPAN.z - 0.6], { free: true, speed: 0.5 }); await a.play('shiver'); if (this.is('rain')) return; await a.play('shake'); if (this.is('rain')) return; await a.walkTo([SPAN.x0 - 2.9, land(SPAN.x0 - 2.9, SPAN.z + 1.9), SPAN.z + 1.9], { free: true }); if (this.is('rain')) return; await a.turnTo([SPAN.x1, SPAN.z]); a.settle('longing'); }
  /** はしを ください. The writing on the note comes back, he reads it, looks at the gap, points. */
  private async readNote(): Promise<void> {
    const k = this.cast, a = k.kachi; k.pool = this.moon; a.nav = null; this.later(['note'], 0.8); k.give('はし'); const to: V3 = [AT.note[0] + 0.98, land(AT.note[0] + 0.98, AT.note[1] + 0.35), AT.note[1] + 0.35]; if (this.is('kami') && Math.hypot(a.pos.x - to[0], a.pos.z - to[2]) > 0.6) void a.walkTo(to, { free: true, speed: 3.0, face: -1.4 });
    void k.says.kachi.say('note', { now: true }); this.g.mark('note'); await this.ctx.wait(1.9); void a.turnTo([SPAN.x1, SPAN.z]).then(() => { if (!a.walking) a.settle('point'); }); void this.ctx.wait(1.6).then(() => k.says.kachi.say({ text: 'はし…', romaji: 'hashi…' })).then(() => { a.settle('longing'); });
  }
}
