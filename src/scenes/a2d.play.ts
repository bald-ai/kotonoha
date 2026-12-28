/**
 * a2d: what happens (docs/acts/a2d.md). Every flag is a save point; start() puts the place as the flags say. One thing wants something at a time, and it is answered at once.
 *
 *   n1 umbrella       か|た|さ: one sign too many. It falls out, the umbrella opens, he sits under it (a2d.first.ts)      served   the noodle stall has its colour
 *   met               he has run into the wood                       bow      竹: the wood opens like a curtain (counted: somebody calls もう いいよ)
 *   n2                たはしの うたえ is はしの うえ: he is on the bridge  stone    a stone that cannot spell itself. Then there are two of her (a2d.twin.ts)
 *   stalk stem        he is a stem; a stem with fur                   dug      ほたる without た is ほる
 *   treasure          から, and the sign nobody wanted                found    みつけた！ Then it is a game for ever (a2d.toy.ts)
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { Courier, Crab, Frog } from '../chars';
import { ease } from '../core/ease';
import type { Light } from '../core/fx';
import { MOODS, type MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { fx } from '../fx';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { Voice } from '../game/speech';
import type { StrId } from '../game/strings';
import { ink } from '../ink/app';
import { CH_ALWAYS, type V2, type V3 } from '../kit/geo';
import { fireflies } from '../kit/nature';
import { Glows } from './a2s3.crowd';
import { easy } from './a2s4.things';
import { Band } from './a2d.band';
import { First } from './a2d.first';
import { AT, BRIDGE, EDGE, HILL, HIS_STEM, land, MOON, named, OWL, SEATS, SHOOT, sizeOf, STEMS, THINGS, WALK, type ShotName, type ThingId } from './a2d.plan';
import { Plates, type Row } from './a2d.plates';
import { Sky } from './a2d.sky';
import { looseLeaf, strayTail, Tanuki, Troop } from './a2d.tanuki';
import { BOWL, buildGround, buildSmall, Chest, Lot, Parasol, Stall, STOOL, type Top } from './a2d.things';
import { Toy } from './a2d.toy';
import { Twins } from './a2d.twin';
import { Wood } from './a2d.wood';
import { Writers } from './a2d.write';

export const WORDS = ['そば', '竹', 'かさ', 'たから', 'みつけた'] as const;
/** Outside, before the wood has its colour. */
export const DUSK: MoodSpec = { ...MOODS.moonNight, disc: 0, light: '#9fbccb', shade: '#27455f', fog: '#3f6f7c', fogNear: 9, fogFar: 46, mist: 0.85, mistTop: 0.55, melt: 0, wind: 0.16, windYaw: 95, sunYaw: 150, sunPitch: 36, horizon: 0 };
const GLADE: MoodSpec = { ...DUSK, light: '#b4d0d4', shade: '#1f3c56', fog: '#2b5a66', sunYaw: 160, sunPitch: 34 };
/** The moon stands on the ground, and everything has a rim. */
const MOONLIT: MoodSpec = { ...DUSK, light: '#ddcfa2', shade: '#2a4560', fog: '#40666a', sunYaw: 178, sunPitch: 22, wind: 0.12 };

/** Heights of the spots on the border, from the top. */
const RIM = [0.10, 0.25, 0.40, 0.54, 0.68, 0.82, 0.95] as const;
const TA = 'た', v = new Vector3(), w3 = new Vector3();
/** What the three frogs do not want: か no egg, え everything, る no leek. */
const NOT: readonly (Top | null)[] = ['egg', null, 'leek'];
const HEARS = ['d2.noegg', 'd2.soba', 'd2.noleek'] as const;
type Step = 'kasa' | 'run' | 'ring' | 'note2' | 'names' | 'twin' | 'stems' | 'dig' | 'lid' | 'board' | 'toy';

export class Play {
  g!: Stage; wood!: Wood; sky!: Sky; stall!: Stall; parasol!: Parasol; lot!: Lot; chest!: Chest; plates!: Plates; him!: Tanuki; crab!: Crab; frogs!: readonly [Frog, Frog, Frog]; troop!: Troop; band!: Band; glows!: Glows; toy!: Toy; writers!: Writers; first!: First; twins!: Twins;
  /** She, once more; what gives him away; the leaf of the fox; the towel of the cook. */ twin!: Courier; private tail!: Mesh; private leafOf!: Mesh; private towel!: Mesh;
  small!: ReturnType<typeof buildSmall>; rows!: Record<string, Row>; says!: Record<'crab' | 'ka' | 'e' | 'ru' | 'wood' | 'kasa' | 'him' | 'all', Voice>;
  busy = true; hands = false; /** What the stall says: nothing, as long as it has no colour. */ private readonly boards: { opacity(k: number): void }[] = []; /** Twenty of them celebrate, and she may do what she likes. */ party = false; private t = 0; private readonly tas: number[] = []; private readonly bowls: { x: number; y: number; z: number; tilt: number; egg: number; leek: number }[] = []; private lamp!: Light; private walked = 0;
  private readonly fly = [0, 0, 0]; private readonly areas: Record<string, { on: boolean }> = {}; private readonly flash: number[] = []; private laughing = false; private steam = 0; private looked = false;
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as Courier; }
  /** What has happened. Eighty things ask in every frame, and every question used to build a new string: so it is remembered, and g.mark writes it (see build). */
  private readonly facts: Record<string, boolean | undefined> = {};
  is(k: string): boolean { return (this.facts[k] ??= this.g.is(k)); }
  get step(): Step { const i = (k: string): boolean => this.is(k); return i('found') ? 'toy' : i('treasure') ? 'board' : i('dug') ? 'lid' : i('stem') ? 'dig' : i('stone') ? (this.twins.on ? 'twin' : i('stalk') ? 'stems' : 'run') : i('n2') ? 'names' : i('bow') ? 'note2' : i('met') ? 'ring' : i('n1') ? 'run' : 'kasa'; }
  /** The picture in which the open question and its answer stand side by side. */
  get home(): ShotName { const s = this.step; return s === 'kasa' ? 'hello' : s === 'ring' || (s === 'run' && !this.is('bow')) ? 'ring' : s === 'note2' || s === 'names' ? 'hunt' : s === 'twin' ? 'twins' : s === 'stems' || s === 'run' ? 'stems' : s === 'dig' || s === 'lid' || s === 'board' ? 'chest' : 'play'; }

  // ═══════════════════════════════════════════════════════════════ building
  async build(): Promise<void> {
    const { ctx } = this, W = { soba: ctx.ch('そば'), wood: ctx.ch('竹'), kasa: ctx.ch('かさ'), box: ctx.ch('たから'), moon: ctx.ch('みつけた') };
    const g = (this.g = stage(ctx, { warm: '竹たぬきけほるから', sheets: 10, signs: 40, ground: (x, z) => (z > 5 ? 'stone' : Math.abs(x - AT.bridge[0]) < BRIDGE.half && Math.abs(z - AT.bridge[2]) < 0.8 ? 'wood' : 'grass') }));
    { const mark = g.mark.bind(g); g.mark = (k: string, v: boolean | number | string = true): void => { this.facts[k] = !!v; mark(k, v); }; }
    this.sky = new Sky(ctx); await ctx.breathe(); await buildGround(ctx, W); this.wood = new Wood(ctx, W.wood); await this.wood.build(); await ctx.breathe();
    this.stall = new Stall(ctx, W.soba); await ctx.breathe(); this.parasol = new Parasol(ctx, W.kasa, CH_ALWAYS /* one red ring: also a shut umbrella in a white world is seen */); this.lot = new Lot(ctx, W.wood); await ctx.breathe(); this.chest = new Chest(ctx, W.box); this.small = buildSmall(ctx, W); await ctx.breathe();
    this.glows = new Glows(ctx, 18); for (let i = 0; i < 18; i++) this.flash.push(this.glows.add());
    // who is here
    const frog = (s: 'か' | 'え' | 'る', i: number): Frog => { const f = ctx.actor(new Frog(s, { word: W.soba, scale: 1.45 }), [AT.seats[i], STOOL[i], AT.seatZ], 0); f.nav = null; return f; };
    const ka = frog('か', 0); await ctx.breathe(); const e = frog('え', 1); await ctx.breathe(); this.frogs = [ka, e, frog('る', 2)]; await ctx.breathe();
    this.crab = ctx.actor(new Crab({ word: W.soba, scale: 3.1 }), AT.crab, 0); this.crab.nav = null; await ctx.breathe();
    this.him = ctx.actor(new Tanuki({ word: W.kasa /* he gets his colour with the umbrella */, scale: 0.98 }), [0, -20, 0], 0); this.him.visible = false; this.him.nav = null; await ctx.breathe();
    { const t = (this.twin = new Courier({ like: this.her })), prop = (id: number, f: (g: ReturnType<SceneCtx['geo']>) => void): Mesh => { const q = ctx.geo(id); f(q); const m = ctx.prop(q, { shadow: false }); m.visible = false; return m; }; t.dispose = () => { t.stop(); for (const p of t.puppets) p.dispose(p !== (t.body as unknown)); t.root.removeFromParent(); }; ctx.actor(t, [0, -20, 0], 0); t.nav = null; t.visible = false; await ctx.breathe();
      this.tail = prop(381, (q) => { strayTail(q, W.wood); }); this.leafOf = prop(382, (q) => { looseLeaf(q, W.wood); });
      this.towel = prop(383, (q) => { q.group(() => { q.tube(Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 0.105, Math.sin(a * 2) * 0.002, Math.sin(a) * 0.070]; }), (t2) => 0.0098 + 0.0022 * Math.sin(t2 * 60), { kind: 'cloth', color: '#f4efe2', word: W.soba, sides: 6, line: 'normal' }).tint((x, _y, z) => (Math.floor((Math.atan2(z, x) + 4) * 4.2) % 3 === 0 ? '#3f6fa8' : undefined)); for (const e of [-1, 1]) q.tube([[0.082, 0.004, 0.052], [0.098, 0.022 + e * 0.012, 0.066], [0.112, 0.030 + e * 0.030, 0.078]], (t2) => 0.0060 + 0.0045 * t2, { kind: 'cloth', color: '#f4efe2', word: W.soba, sides: 5, line: 'thin' }); }, {}).scale(3.1, 3.1, 3.1); }); this.towel.visible = true; await ctx.breathe(); }
    this.troop = new Troop(ctx, { word: W.wood, count: 21 }); await ctx.breathe(); this.band = new Band(this.troop, () => (this.him.base === 'drum' ? this.him : null), this.wood, this.sky, (i) => Math.max(-0.7, Math.min(0.7, (SEATS[i][0] - HILL.x) / 14)));
    this.writing(W); await ctx.breathe(); this.floors(); this.touch(); this.ring(); this.help();
    this.lamp = ctx.light(AT.lantern, { r: 3.4, word: W.soba }); const lan = g.sign({ id: 'lantern', text: 'そば', at: [AT.lantern[0], AT.lantern[1] - 0.02, AT.lantern[2] + 0.375], size: 0.27, vertical: true, style: 'ink', where: 'red lantern', when: () => this.is('served') }); this.boards.push(lan); fireflies(ctx, { at: [AT.moss[0], 0.9, AT.moss[2]], size: [2.6, 1.2, 1.8], count: 22, word: W.wood }); fireflies(ctx, { at: [2, 1.8, -5], size: [18, 2.4, 9], count: 24, word: W.wood });
    this.writers = new Writers(this); this.first = new First(this); this.twins = new Twins(this); this.toy = new Toy(this); await this.toy.build(); easy(ctx, [ka, e, this.frogs[2], this.crab]); ctx.onUpdate((dt) => this.update(dt));
    ctx.app.report('wood', () => (ctx.gone ? null : { busy: this.busy || this.toy.busy, step: this.step, ta: this.tas.length, rows: Object.fromEntries(Object.entries(this.rows).filter(([, r]) => r.show > 0).map(([k, r]) => [k, r.text])), toy: this.toy.report() }));
  }

  /** Everything written here. Boards of the stall are paper; whatever belongs to the wood hangs on plates. */
  private writing(W: { wood: number; soba: number }): void {
    const { ctx, g } = this, f = this.small.face; this.carved = g.sign({ id: 'stone', text: '竹', at: f.at, size: 0.72, yaw: f.yaw, lean: f.lean, style: 'carved', color: '#f3eee0', where: 'old stone', when: () => !this.is('bow') });
    { const b = ctx.geo(380); for (const [i, t] of ['たまご ぬき', 'そば', 'ねぎ ぬき'].entries()) { const x = AT.seats[i], w = [...t].length * 0.25 + 0.16; b.box(w, 0.36, 0.03, { kind: 'paper', color: '#fff3d6', word: W.soba, bevel: 0.008 }).move(x, AT.boardY - 0.18, AT.boardZ); for (const e of [-1, 1]) b.rod([x + e * w * 0.36, AT.boardY + 0.17, AT.boardZ], [x + e * w * 0.36, 2.86, AT.boardZ], 0.008, { sides: 4, kind: 'matte', color: '#6d4a35', word: W.soba, line: 'thin' }); const q = g.sign({ id: `board${i}`, text: t, at: [x, AT.boardY, AT.boardZ + 0.03], size: 0.275, advance: 0.94, style: 'ink', where: 'order boards', notice: 14, when: () => this.is('served') }); this.boards.push(q); }
      for (const [id, t, x, y, z] of [['eggs', 'たまご', AT.eggs[0] + 0.02, AT.eggs[1] - 0.02, AT.eggs[2] + 0.36], ['leeks', 'ねぎ', AT.leeks[0] - 0.0, 0.22, AT.leeks[2] + 0.33]] as const) { b.box([...t].length * 0.19 + 0.10, 0.26, 0.025, { kind: 'paper', color: '#fff3d6', word: W.soba, bevel: 0.006 }).move(x, y - 0.13, z); const q = g.sign({ id, text: t, at: [x, y, z + 0.024], size: 0.19, style: 'ink', where: id, notice: 14, when: () => this.is('served') }); this.boards.push(q); }
      ctx.add(b, { shadow: false }); }
    const p = (this.plates = new Plates(ctx, { signs: ink.signs(ctx, 220), word: W.wood, max: 200 })), at = (s: Step) => () => this.hands && this.step === s, R: Record<string, Row> = (this.rows = {});
    { const [x, y, z] = AT.kasaNote; R.kasa = p.row({ id: 'kasa', text: 'かたさ', at: [x, y, z], size: 0.66, legs: y - 0.12, floor: 0, shown: 0, when: at('kasa') }); }
    R.face = p.row({ id: 'face', text: 'た ぬき', at: [AT.note2[0] + 0.78, 0.86, AT.note2[2] + 0.10], size: 0.46, bare: true, floor: 0, shown: 0, when: at('note2') });
    R.note2 = p.row({ id: 'note2', text: 'たはしの うたえ', at: [AT.note2[0], 1.92, AT.note2[2]], size: 0.44, legs: 1.8, floor: 0, shown: 0, when: at('note2') });
    for (const t of THINGS) if (t.on) R[t.id] = p.row({ id: t.id, text: t.text, at: [t.x, t.id === 'tortoise' ? 0.28 : 0.54 /* or it stands before the tortoise */, t.z + 0.98], size: 0.48, legs: t.id === 'tortoise' ? 0.16 : 0.42, floor: 0, shown: 0, when: at('names') });
    STEMS.forEach(([x, z], i) => { if (named(i)) R[`stem${i}`] = p.row({ id: `stem${i}`, text: i === HIS_STEM ? 'け' : 'たけ', at: [x, 1.42, z + 0.24], size: 0.50, bare: true, floor: land(x, z), shown: 0, when: at('stems') }); });
    const c = AT.chest; R.fire = p.row({ id: 'fire', text: 'ほたる', at: [c[0], 0.62, c[2] + 1.35], size: 0.48, legs: 0.5, floor: 0, shown: 0, when: at('dig') });
    R.lid = p.row({ id: 'lid', text: 'たからた', empty: [0, 3], at: [c[0], 0.43, c[2] + 0.64], size: 0.38, bare: true, floor: 0, shown: 0, when: at('lid') });
    R.board = p.row({ id: 'board', text: 'みつけた', empty: [3], at: [c[0], 2.02, c[2] - 0.02], size: 0.58, bare: true, floor: 0, shown: 0, when: at('board') });
    p.taken = (r, i) => { this.pluck(r, i); }; p.hooked = (r, i) => { void this.hook(r, i); }; p.clack = (r, i) => { audio.sfx('xylo', { gain: 0.34, pitch: 9 + ((i * 5 + r.stick) % 8), pan: g.pan([r.def.at[0], r.def.at[1], r.def.at[2]]) }); }; p.landed = (r, i) => { audio.sfx('tok', { gain: 0.5, pitch: 3 + i, pan: g.pan([r.def.at[0], r.def.at[1], r.def.at[2]]) }); };
    const pos = (o: { pos: Vector3 }, lift: number) => ({ pos: o.pos, lift }), sp = (id: string, name: string, a: { pos: Vector3; lift: number } | V3, pitch: number) => g.speaker({ id, name, folk: 'river', at: a, pitch });
    this.says = { crab: sp('crab', 'the crab', pos(this.crab, 0.75), 6), ka: sp('ka', 'the flat frog', pos(this.frogs[0], 0.95), -2), e: sp('e', 'the round frog', pos(this.frogs[1], 1.15), 0), ru: sp('ru', 'the long frog', pos(this.frogs[2], 1.5), 4), wood: sp('wood', 'somebody in the wood', [1.4, 3.6, -8.5], 3), kasa: sp('kasa', 'somebody in the umbrella', [AT.kasa[0], 3.35, AT.kasa[2]], 2), him: sp('him', 'the tanuki', pos(this.him, 1.35), 2), all: sp('all', 'twenty tanuki', [HILL.x, 4.4, HILL.z], 5) };
  }
  /** One thing to read at a time: a thing in the wood has its name out only while somebody is asking for it, and only what the note speaks of. */
  private asked_(id: string): boolean { if (id === `stem${HIS_STEM}`) return this.step === 'stems'; return THINGS.some((t) => t.id === id) ? this.step === 'names' : id.startsWith('stem') && this.step === 'stems'; }
  faces(now = false): void {
    const p = this.plates; let n = 0;
    for (const [id, r] of Object.entries(this.rows)) {
      if (!THINGS.some((t) => t.id === id) && !id.startsWith('stem')) continue; const on = this.asked_(id);
      if (now) { r.show = on ? 1 : 0; p.settle(r); } else if (!on) r.show = 0; else if (!r.show) { const k = n++; this.ctx.after(0.09 * k, () => { if (!this.asked_(id)) return; r.show = 1; p.shake(r, 0.7); audio.sfx('xylo', { gain: 0.34, pitch: 9 + ((k * 5) % 8), pan: this.g.pan([r.def.at[0], r.def.at[1], r.def.at[2]]) }); }); }
    }
  }
  private carved!: { opacity(k: number): void };
  /** The old stone makes room, too. It is a polite stone; and stones do not hop. */
  private stoneTo(k: number): void { const a = AT.stone, b = AT.stoneOff, m = this.small.stone, u = k * 5, h = Math.abs(Math.sin(u * Math.PI)); m.position.set((b[0] - a[0]) * k, h * 0.45, (b[2] - a[2]) * k); m.rotation.z = Math.sin(u * Math.PI) * 0.06; this.carved.opacity(k > 0 ? 0 : 1); }

  private floors(): void {
    const n = this.ctx.nav; for (const [k, p] of Object.entries(WALK)) this.areas[k] = n.area(p, land, { on: k === 'front' || k === 'yard' });
    const X = AT.stall[0]; n.block([[X - 2.7, 4.4], [X + 2.7, 4.4], [X + 2.7, 5.9], [X - 2.7, 5.9]]); n.block([[X - 3.3, 6.1], [X + 3.85, 6.1], [X + 3.85, 7.3], [X - 3.3, 7.3]]); n.block({ x: AT.count[0], z: AT.count[2], r: 0.3 }); n.block({ x: AT.umbrella[0], z: AT.umbrella[2], r: 0.4 });
    for (const t of THINGS) if (!t.on) n.block({ x: t.x, z: t.z, r: t.id === 'lantern' ? 0.45 : 0.55 }); { const [bx, , bz] = AT.bridge, l = BRIDGE.half + 0.15, w = BRIDGE.wide + 0.1; n.block([[bx - l, bz - w], [bx + l, bz - w], [bx + l, bz + w], [bx - l, bz + w]]); } for (const [x, z] of STEMS) n.block({ x, z, r: 0.2 }); n.block({ x: AT.moss[0], z: AT.moss[2], r: 0.85 });
  }
  private ways(): void { const a = this.areas, open = this.is('bow'); a.gap.on = a.glade.on = a.exit.on = open; a.back.on = this.is('found'); this.ctx.nav.touch(); }

  // ═══════════════════════════════════════════════════════════════ what can be touched
  private touch(): void {
    const { ctx, g } = this, at = (s: Step) => () => this.hands && this.step === s;
    for (let i = 0; i < 3; i++) for (const w of ['egg', 'leek'] as const) { const p = new Vector3(); this.tops[w].push(p); ctx.interact({ id: `${w}:${i}`, at: { pos: p }, lift: 0, r: 0.20, remote: true, priority: 0.4, when: () => this.hands && this.is('served') && !this.is('bow') && !this.is(`s${i}`) && this.bowls[i]?.[w] > 0.5, use: () => this.pick(i, w) }); }
    for (const [i, f] of this.frogs.entries()) ctx.interact({ id: `frog:${i}`, at: f, lift: 0.6, r: 0.5, remote: true, sign: f.sign, when: () => this.hands, use: async () => { audio.sfx('ribbit', { pitch: i * 3 - 2, pan: g.pan(f) }); if (this.is('served') && !this.is(`s${i}`)) await this.order(i); else { void f.play('gasp'); await ctx.wait(0.6); } } });
    ctx.interact({ id: 'crab', at: this.crab, lift: 0.3, r: 0.5, remote: true, when: () => this.hands, use: async () => { audio.sfx('snip', { pan: g.pan(this.crab) }); await this.crab.play('snip'); } });
    // the wood
    ctx.interact({ id: 'curtain', at: [AT.ring[0], 2.9, 3.4], r: 1.5, remote: true, quiet: true, priority: -0.5, when: () => this.hands && !this.is('bow'), use: async () => { audio.sfx('xylo', { pitch: 5 }); audio.sfx('leaves', { gain: 0.5 }); this.wood.gust = 0.7; void ctx.tween(1.2, (k) => { this.wood.gust = 0.7 * (1 - k); }); await ctx.wait(0.5); } });
    ctx.interact({ id: 'again', at: this.small.stem, r: 0.55, stand: [AT.countHer[0], AT.countHer[2]], when: () => this.hands && this.step === 'toy' && this.toy.ready && !this.toy.hiding, use: () => this.toy.round() });
    ctx.interact({ id: 'kasa', at: [AT.kasa[0], 1.8, AT.kasa[2]], r: 0.8, remote: true, touch: 'paper', when: at('kasa'), use: () => { void this.first.knock(); } });
    ctx.interact({ id: 'umbrella', at: [AT.umbrella[0], 2.3, AT.umbrella[2]], r: 1.1, remote: true, touch: 'paper', priority: -0.2, when: () => this.hands && this.is('bow'), use: async () => { audio.sfx('pof', { pitch: -4, gain: 0.5 }); fx?.petals([AT.umbrella[0], 2.7, AT.umbrella[2]], { n: 10, size: 1.4 }); await ctx.tween(0.7, (k) => { this.parasol.open = 1 - 0.16 * Math.sin(k * Math.PI); }); } });
    ctx.interact({ id: 'portrait', at: [AT.note2[0] - 0.92, 0.95, AT.note2[2] + 0.1], r: 0.6, remote: true, quiet: true, touch: 'paper', when: () => this.hands && this.small.note.visible, use: () => { void this.wobble(); audio.sfx('laugh', { pitch: 5, gain: 0.5 }); this.plates.shake(this.rows.face, 0.6); } });
    ctx.interact({ id: 'twin', at: this.twin, lift: 0.72, r: 0.55, remote: true, priority: 0.3, when: at('twin'), use: () => { void this.twins.click(true); } }); ctx.interact({ id: 'me', at: this.her, lift: 0.72, r: 0.42, remote: true, priority: 0.25, when: at('twin'), use: () => { void this.twins.click(false); } });
    for (const t of THINGS) ctx.interact({ id: `thing:${t.id}`, at: [t.x, t.id === 'lantern' ? 1.45 : t.on ? 1.22 : 0.98, t.z], r: t.id === 'lantern' ? 0.6 : 0.55, ...(t.on ? { stand: [t.x + 0.95, -2.62] as V2 } : { near: 1.25 }), when: () => this.hands && this.is('bow') && !this.is('found') && (t.id !== 'false' || !this.is('stone')), use: () => { void this.poke(t.id); } });
    STEMS.forEach(([x, z], i) => ctx.interact({ id: `stem:${i}`, at: [x, 2.35, z], r: 0.55, stand: [x + (i === 3 ? -1.55 : i === 4 ? 2.1 : 0.95), z + 1.3] /* never before the name of the bamboo child, nor behind the stone */, priority: -0.05, when: () => this.hands && !this.is('found') && (i === HIS_STEM ? this.step === 'stems' : this.is('bow')), use: () => { void this.pull(i); } }));
    ctx.interact({ id: 'shoot', at: [SHOOT[0], 0.75, SHOOT[2]], r: 0.4, near: 1.2, when: () => this.hands && this.is('bow'), use: async () => { audio.sfx('say', { who: 'child', pitch: 9 }); this.squeak = 1; void this.her.play('bow'); await ctx.wait(0.9); } });
    ctx.interact({ id: 'owl', at: [OWL[0], 1.95, OWL[2]], r: 0.45, near: 1.6, when: () => this.hands && this.is('bow'), use: async () => { this.head = 1; audio.sfx('creak', { gain: 0.3, pitch: 8 }); await ctx.wait(1.3); } });
    ctx.interact({ id: 'moss', at: [AT.moss[0], 0.4, AT.moss[2]], r: 0.9, near: 1.5, priority: -0.1, when: () => this.hands && this.is('bow') && !this.is('dug'), use: async () => { fx?.sparkle([AT.moss[0], 0.7, AT.moss[2]], { n: 8, size: 0.9 }); audio.sfx('sparkle', { gain: 0.4 }); if (this.step === 'dig') void game.foxFor(g).do('sniff'); await ctx.wait(0.7); } });
    ctx.interact({ id: 'chest', at: [AT.chest[0], 0.85, AT.chest[2]], r: 0.95, stand: AT.chestHer, priority: 0.05, when: at('lid'), use: () => this.lookInside() });
    const due = (): boolean => this.step === 'lid' || this.step === 'board'; for (let k = 0; k < 8; k++) { this.pegs.push(new Vector3(0, -20, 0)); ctx.interact({ id: `ta:${k}`, at: { pos: this.pegs[k] }, lift: 0, r: 0.3, remote: true, pointer: true, quiet: true, get priority() { return due() ? 0.7 : -0.15; }, touch: 'wood', when: () => this.hands && k < this.tas.length && this.step !== 'twin' && this.step !== 'toy', use: () => (due() ? this.drag(k) : this.clack(k)) }); }
    SEATS.forEach(([x, , z], i) => { if (i !== 10) ctx.interact({ id: `seat:${i}`, at: [x, land(x, z) + 0.5 * sizeOf(i), z], r: 0.42, remote: true, quiet: true, touch: false, priority: -0.2, when: () => this.hands && (this.party || (this.step === 'toy' && this.toy.ready && !this.toy.busy && !this.toy.hiding)) && !this.writers.busy && this.band.here[i], use: () => this.tap(i) }); });
    ctx.interact({ id: 'him', at: this.him, lift: 0.6, r: 0.55, remote: true, when: () => this.hands && this.him.visible, use: () => this.tickle() });
    ctx.interact({ id: 'exit', at: AT.exit, r: 0.75, stand: AT.exitHer, label: 'The path goes on', when: () => this.hands && this.is('bow') && !this.toy.busy, use: () => this.leave() });
    EDGE.forEach(([x, y, z, e], i) => ctx.interact({ id: `edge:${i}`, at: [x, y, z], r: e, stand: AT.exitHer, pointer: true, quiet: true, priority: -0.4, label: 'The path goes on', when: () => this.hands && this.is('found') && !this.toy.busy && !this.toy.hiding, use: () => this.leave() }));
    // the same along the real border of the window, however wide it is
    RIM.forEach((_, i) => { const pos = new Vector3(0, -40, 0); this.rim.push(pos); ctx.interact({ id: `rim:${i}`, at: { pos }, lift: 0, r: 1.15, stand: AT.exitHer, pointer: true, quiet: true, priority: -0.5, label: 'The path goes on', when: () => this.rimOn && this.hands && this.is('found') && !this.toy.busy && !this.toy.hiding, use: () => this.leave() }); });
    ctx.interact({ id: 'back', at: [AT.back[0], 0.95, AT.back[2]], r: 0.42, stand: AT.backHer, label: 'The way back', when: () => this.hands && this.is('met') && !this.is('found'), use: () => { void g.turnBack(); } });
  }
  private readonly pegs: Vector3[] = [];
  private readonly tops: Record<Top, Vector3[]> = { egg: [], leek: [] };
  private squeak = 0; private head = 0; private gate = 0;
  /** Seven spots down the right border of the picture. Only there while that border lies beyond the end of the path: when the camera is near something else, the border means nothing. */
  private readonly rim: Vector3[] = []; private rimOn = false; private readonly eye = new Vector3(); private readonly ray = new Vector3();
  private border(): void { const a = this.ctx.app, x = a.width - Math.max(30, a.width * 0.028), o = this.eye, d = this.ray; a.cam.ray(x, a.height * 0.84, o, d); this.rimOn = d.z < -0.01 && o.x + d.x * ((2 - o.z) / d.z) > 10.6; if (this.rimOn) for (let i = 0; i < RIM.length; i++) { a.cam.ray(x, a.height * RIM[i], o, d); this.rim[i].copy(o).addScaledVector(d, 30); } }

  private ring(): void {
    const { g } = this; g.leaf({ sign: '竹', at: AT.leaf, lean: 1.1, size: 0.5, thing: 'leaf in the grass', when: () => this.is('met') });
    g.ring({ id: 'wood', at: AT.ring, thing: 'ring between the stems', wants: ['竹'], stand: AT.ringStand, when: () => this.is('met') && !this.is('bow'), about: { verb: 'open', needs: '竹', kanji: 'the wood only knows its own old sign', funny: 'other signs rattle at the stems like a stick at a fence' }, signs: {
      竹: async (a) => { a.ring.solved(); await this.curtain(); },
    }, other: () => { this.wood.gust = 1; audio.sfx('xylo', { pitch: 2 }); audio.sfx('leaves', { gain: 0.5 }); void this.ctx.tween(1.3, (k) => { this.wood.gust = 1 - k; }); return false; } } as Parameters<Stage['ring']>[0]);
  }

  // ═══════════════════════════════════════════════════════════════ begin, or go on
  async start(): Promise<void> {
    const { ctx } = this; audio.loop('insects', 0.3); audio.loop('wind', 0.12); ctx.own({ dispose: () => { for (const l of ['insects', 'wind'] as const) audio.loop(l, 0); audio.hold(false); audio.hush(1, 0.2); } });
    this.restore(); ctx.cam.cut(this.home); await ctx.opened; this.free(); if (this.step === 'kasa') this.first.begin(); else if (this.step === 'toy') { this.drums(); this.toy.begin(); } else if (ctx.cam.shot === ctx.cam.shots.main) void ctx.cam.play(this.home, 1.6); /* she had stood in the wood, and it was not open yet when the game put her somewhere: it does it a second time, and then takes the widest picture (game.ts, entered) */
  }
  /** What it says, large, beside the thing: also when she has known the word for a long time. */
  card(word: string, where: string, at: V3): void { const had = this.g.knows(word), m = had ? game.lookup(word)?.meaning : ''; this.g.confirm(word, where, { at }); if (m) game.ui.label({ at, kana: word, meaning: m, seconds: 3.4 }); }
  free(): void { this.hands = true; this.busy = false; this.g.progress(); }
  /** Puts everything where the flags say. */
  private restore(): void {
    const { ctx, g, plates: p, rows: R } = this, i = (k: string) => this.is(k), r = ctx.reveal, set = (w: string) => r.set(ctx.ch(w), 1), want = (...l: string[]): void => { for (const k of l) if (!i(k)) g.mark(k); };
    // whoever closed the game while he was on his way finds him gone; and climbs from before the first note was this short have their flags in another order
    if (i('n1')) want('umbrella', 'met'); if (i('bow')) want('n1', 'umbrella', 'met', 'counted'); if (i('met')) want('served'); if (i('stone')) want('stalk'); if (i('found')) want('wrote'); if (!i('stone') && store.get('a2d.off.false')) { store.set('a2d.off.false', ''); g.mark('ta', Math.max(0, g.num('ta') - 1)); }
    for (let n = 0; n < 3; n++) { const full = i(`s${n}`) ? 0 : 1; this.bowls.push({ x: AT.seats[n], y: AT.bowlY, z: AT.bowlZ, tilt: 0, egg: full, leek: full }); if (full) for (const w of ['egg', 'leek'] as const) if (store.is(`a2d.${w}${n}`)) this.bowls[n][w] = 0; }
    for (const [id, row] of Object.entries(R)) { const gone = String(store.get(`a2d.off.${id}`) ?? ''); for (const c of gone) { const s = row.slots[Number(c)]; if (s) { s.on = false; s.k = 0; } } if (gone) p.settle(row); }
    const n = g.num('ta'); for (let k = 0; k < n; k++) this.wear(true);
    const inn = i('bow'); this.wood.part = inn ? 1 : 0; this.sky.night = inn ? 1 : 0; if (inn) { r.set(0, 1); set('竹'); ctx.mood.set(GLADE); } if (i('served')) set('そば'); this.lamp.power = i('served') ? 1 : 0; for (const b of this.boards) b.opacity(i('served') ? 1 : 0);
    this.stall.tofu.visible = false; this.wood.here(HIS_STEM, this.step === 'stems' ? 1 : 0); if (i('umbrella')) set('かさ'); if (i('met')) this.umbrellaHome(); else { this.parasol.at.set(AT.kasa[0], AT.kasa[1], AT.kasa[2]); this.parasol.open = 0; }
    this.faces(true); const show = (id: string, on: boolean) => { R[id].show = on ? 1 : 0; p.settle(R[id]); };
    this.inside(inn); this.stoneTo(inn ? 1 : 0); this.wood.beams.value = inn ? 1 : 0; this.small.arrow.visible = i('met');
    show('kasa', !i('n1')); this.note(inn && !i('stone'), true); if (i('stone')) this.lot.hide('false');
    show('fire', this.step === 'dig'); if (i('dug')) { this.chest.up = 1; show('lid', !i('found')); if (i('treasure')) { set('たから'); p.fill(R.lid, 0, TA); this.chest.lid = 1; this.chest.glow.visible = true; this.boardUp(true); } }
    if (this.step === 'dig' || this.step === 'lid' || this.step === 'board') { this.him.visible = true; this.him.place([AT.chestHim[0], land(AT.chestHim[0], AT.chestHim[2]), AT.chestHim[2]], 0.6); this.him.settle(i('dug') ? 'stand' : 'pant'); }
    if (i('found')) this.after(); this.ways(); for (const f of this.frogs) f.settle('stand');
  }
  /** What stands in the clearing. From outside there is nothing but lines. */
  private inside(on: boolean): void { const s = this.small; for (const m of [s.owl, s.shoot, ...Object.values(this.lot.of)]) m.visible = on; if (this.is('stone')) this.lot.hide('false'); this.parasol.mesh.visible = on || !this.is('met'); }
  /** His note, with his portrait under it, and what stands under the portrait. */
  private note(on: boolean, now = false): void { const R = this.rows; R.note2.show = R.face.show = on ? 1 : 0; this.small.note.visible = on; if (now) { this.plates.settle(R.note2); this.plates.settle(R.face); } else if (on) { this.plates.shake(R.note2, 0.6); this.plates.shake(R.face, 0.5); audio.sfx('xylo', { pitch: 7, gain: 0.6 }); audio.sfx('xylo', { pitch: 12, delay: 0.12, gain: 0.6 }); } }
  /** He has left it standing in the wood, open: there it stays. */
  umbrellaHome(): void { this.parasol.at.set(AT.umbrella[0], AT.umbrella[1], AT.umbrella[2]); this.parasol.open = 1; this.parasol.mesh.visible = this.is('bow'); this.small.arrow.visible = true; }

  // ═══════════════════════════════════════════════════════════════ the noodle stall. Nobody has to do anything there; but three frogs have a wish each

  /** The lantern goes on, the boards say what they say, and everybody has a bowl. */
  stallOn(): void { const { ctx, g } = this; if (this.is('served')) return; audio.sfx('light'); g.mark('served'); void ctx.tween(0.7, (k) => { this.lamp.power = k; for (const b of this.boards) b.opacity(k); }); g.confirm('そば', 'stall', { quiet: true }); void ctx.name('そば', AT.lantern, { seconds: 1.8, reach: 9 }); void ctx.wait(1.6).then(() => { if (!ctx.gone && !this.is('s1')) void this.eats(1); }); }
  say(who: keyof Play['says'], line: string): Promise<void> { return Promise.race([this.says[who].say(line, { now: true }), this.ctx.wait(1.9)]); }
  /** He says what he wants. What he does not want, he will not even look at. */
  private async order(i: number): Promise<void> { const f = this.frogs[i]; void f.play('argue'); audio.sfx('ribbit', { gain: 0.5, pitch: i * 3 - 2 }); await this.say((['ka', 'e', 'ru'] as const)[i], HEARS[i]); if (!this.is(`s${i}`)) void f.play('shake'); }
  /** Out it comes, back into the basket. ぬき. */
  private async pick(i: number, w: Top): Promise<void> {
    const { ctx, g } = this, b = this.bowls[i], from: V3 = [this.tops[w][i].x, this.tops[w][i].y, this.tops[w][i].z], to = this.stall.spot[w]; audio.sfx('pop', { pitch: w === 'egg' ? 4 : 7, pan: g.pan(from) }); audio.sfx('plip', { gain: 0.5 }); fx?.water(from, { size: 0.16, n: 4, quiet: true }); void this.crab.play('look'); g.saw(w === 'egg' ? 'たまご' : 'ねぎ', w === 'egg' ? 'eggs' : 'leeks');
    b[w] = 0; const right = NOT[i] === w; await ctx.tween(0.62, (k) => { this.air = { w, i, x: from[0] + (to.x - from[0]) * k, y: from[1] + (to.y - from[1]) * k + Math.sin(k * Math.PI) * 0.9, z: from[2] + (to.z - from[2]) * k, a: k * 6 }; }, ease.linear); this.air = null; audio.sfx('tok', { pitch: 5, gain: 0.6 });
    if (right) { g.mark(`${w}${i}`); audio.yes(0, 0, { pan: g.pan(this.frogs[i]) }); await this.eats(i); if (this.is('s0') && this.is('s2')) { for (const o of this.frogs) void o.play('joy'); void this.crab.play('wave'); void this.say('crab', 'd2.cook'); } return; }
    // not that one. Into the bowl, under the bowl, at the crab
    const f = this.frogs[i]; if (i === 1) { audio.sfx('ribbit', { pitch: 6 }); void f.play('gasp'); await this.say('e', 'd2.soba'); } else { void f.play('belly'); await ctx.wait(0.9); b.tilt = 0.5; await ctx.wait(0.35); b.tilt = -0.4; await ctx.wait(0.3); b.tilt = 0; f.lookAt(this.crab); await ctx.wait(0.5); f.lookAt(null); }
    audio.sfx('snip'); void this.crab.play('snip'); await ctx.tween(0.5, (k) => { this.air = { w, i, x: to.x + (from[0] - to.x) * k, y: to.y + (from[1] - to.y) * k + Math.sin(k * Math.PI) * 0.8, z: to.z + (from[2] - to.z) * k, a: -k * 6 }; }, ease.linear); this.air = null; b[w] = 1; audio.sfx('plip'); g.progress();
  }
  private air: { w: Top; i: number; x: number; y: number; z: number; a: number } | null = null;
  /** All of it, in one go. */
  private async eats(i: number): Promise<void> {
    const { ctx, g } = this, f = this.frogs[i], b = this.bowls[i], y0 = b.y; g.mark(`s${i}`); f.settle('holdOut'); await ctx.tween(0.35, (k) => { b.y = y0 + (f.pos.y + 0.62 * f.m.h * 1.45 - y0) * k; b.z = AT.bowlZ - 0.12 * k; }); f.settle('gape'); audio.sfx('pool', { gain: 0.35, pitch: 9 }); for (let k = 0; k < 4; k++) audio.sfx('bubble', { gain: 0.3, pitch: 6 + k, delay: k * 0.12 });
    await ctx.tween(0.6, (k) => { b.tilt = -0.9 * k; b.egg = Math.min(b.egg, 1 - k); b.leek = Math.min(b.leek, 1 - k); }); f.settle('stand'); void f.play('gulp'); await ctx.tween(0.3, (k) => { b.tilt = -0.9 * (1 - k); b.y = b.y + (y0 - b.y) * k; b.z = AT.bowlZ - 0.12 * (1 - k); }); b.y = y0; audio.sfx('tok', { gain: 0.6 }); void f.play('joy');
  }

  // ═══════════════════════════════════════════════════════════════ 2: the wood
  /** 竹. She can go in while the last stems are still on their way. */
  private async curtain(): Promise<void> {
    const { ctx, g, wood, her } = this; this.busy = true; this.hands = false;
    await ctx.cutscene(async () => {
      g.confirm('竹', 'ring', { at: [AT.ring[0], 3.2, AT.ring[2]] }); audio.cue('colour'); audio.sfx('flood'); void ctx.cam.play('main', 3.2); void ctx.mood.to(GLADE, 4); void ctx.name('竹', AT.ring, { seconds: 4.2, reach: 46 }); void ctx.tween(4, (k) => { this.sky.night = k; }); ctx.reveal.tint(0, 1);
      for (let i = 0; i < 15; i++) { audio.sfx('xylo', { delay: 0.12 + i * 0.13, pitch: [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5) - 12, pan: (i % 2 ? 1 : -1) * Math.min(0.7, i * 0.06), gain: 0.75 - i * 0.03 }); } audio.sfx('leaves', { delay: 0.3 }); audio.sfx('leaves', { delay: 1.2, pitch: -3 });
      this.inside(true); this.parasol.mesh.visible = true; void ctx.wait(0.5).then(async () => { this.carved.opacity(0); let n = -1; await ctx.tween(2.6, (k) => { this.stoneTo(Math.max(0.0001, k)); const q = Math.floor(k * 5); if (q !== n) { n = q; audio.sfx('thud', { gain: 0.35, pitch: 3, pan: 0.2 + 0.1 * q }); } }, ease.linear); });
      void ctx.tween(5, (k) => { wood.beams.value = k * k; }); void ctx.tween(3.8, (k) => { wood.part = k; }, ease.inOut); fx?.leaves([AT.ring[0], 4, 3], { n: 14, green: true, size: 1.4, quiet: true }); await ctx.wait(2.1);
    });
    g.mark('bow'); g.mark('counted'); this.ways(); this.free(); if (!her.walking) void her.walkTo([1.9, 0, 0.9], { speed: 2.4, face: AT.note2 }); g.sound('竹', 'ring');
    // the first thing in there is his note
    ctx.after(0.6, () => { if (this.step === 'note2') this.note(true); }); ctx.after(2.6, () => { if (this.step === 'note2') void g.tell('d2.nuki'); }); ctx.after(1.3, () => { if (this.step === 'note2') void ctx.cam.play('hunt', 2.4); }); ctx.after(1.7, () => { if (this.step === 'note2') void this.says.wood.say('d2.ready'); });
  }

  // ═══════════════════════════════════════════════════════════════ plates
  /** Somebody turns into something, or stops being it. */
  pon(at: V3, size = 0.8, pitch = 0): void { fx?.puff(at, { size, quiet: true }); fx?.leaves([at[0], at[1] + 0.3, at[2]], { n: 3, green: true, quiet: true }); audio.sfx('pon', { pitch, pan: this.g.pan(at) }); audio.sfx('pof', { gain: 0.5, pan: this.g.pan(at) }); }
  private pluck(r: Row, i: number): void {
    const s = r.slots[i], c = s.c, id = r.def.id, pan = this.g.pan([s.pos.x, s.pos.y, s.pos.z]);
    if (id === `stem${HIS_STEM}`) { void this.fur(); return; } if (id === 'false' && c !== TA) { void this.poke('false'); return; }
    // where the sign is needed it goes home again: only what is one too many comes along with her
    if (c !== TA || id.startsWith('stem') || id === 'board' || id === 'lid') { this.plates.drop(r, i); audio.sfx('no', { pan }); this.g.progress(); void this.without(r, i, r.word); return; }
    const n = this.plates.free(r, i); fx?.puff([s.pos.x, s.pos.y, s.pos.z + 0.15], { size: 0.3, quiet: true }); store.set(`a2d.off.${id}`, String(store.get(`a2d.off.${id}`) ?? '') + i); this.pin(n); this.g.mark('ta', this.tas.length);
    if (id === 'face') audio.sfx('pon', { pitch: 6, pan }); else if (id === 'note2') audio.yes(r.index(TA) < 0 ? 2 : 1, 2, { pan }); else audio.yes(0, 0, { pan }); this.words(r);
  }
  /** A た that nobody wants. She pegs it to her scarf, like washing. */
  private pin(n: number): void { const k = this.tas.length; this.tas.push(n); this.peg(k, v); this.plates.fly(n, v.x, v.y, v.z, { seconds: 0.72, size: PEG, high: 0.9, turns: 1, then: () => { audio.sfx('tok', { gain: 0.45, pitch: 7 + (k % 5) }); } }); }
  private wear(now: boolean): void { this.peg(this.tas.length, v); const n = this.plates.spawn(TA, v, PEG); this.tas.push(n); void now; }
  /** Where plate k hangs on her scarf: from its end upwards. */
  private peg(k: number, out: Vector3): void { const long = k < 6, j = long ? 14 - k * 2 : 8 - (k - 6) * 2, s = this.her.scarf; LOCAL[0] = long ? 0 : 1; LOCAL[2] = long ? (j / 14) * 1.75 : (j / 8) * 0.72; s.point(`c${long ? j : 15 + j}`, LOCAL, out); out.y = Math.max(land(out.x, out.z) + 0.11, out.y - 0.12); out.z += 0.05; }
  /** Before anybody needs one: it is wood, so it clacks, and its neighbours clack with it. */
  private clack(k: number): void { for (const j of [k, k - 1, k + 1]) { const l = this.plates.loose[this.tas[j]]; if (!l?.used) continue; l.w += j === k ? 11 : 5; audio.sfx('xylo', { gain: j === k ? 0.4 : 0.2, pitch: 12 + j * 2, delay: j === k ? 0 : 0.08, pan: this.g.pan(this.her) }); } }
  /** She takes one off her scarf and holds it: it goes where the hand goes, and hangs where it is let go before an empty nail. A short tap sends it to the place in front. */
  private held = -1;
  private async drag(k: number): Promise<void> {
    const { ctx, plates } = this, inp = ctx.app.input, id = this.tas[k], l = plates.loose[id], row = this.step === 'board' ? this.rows.board : this.rows.lid; if (!l?.used) return; const x0 = inp.x, y0 = inp.y, t0 = this.t, o = new Vector3(), d = new Vector3(), Z = row.def.at[2] + 0.3; let far = 0;
    this.held = id; audio.sfx('unhang', { gain: 0.6 }); l.sizeTo = row.size * 0.95; while (inp.down && this.t - t0 < 15 && !ctx.gone) { ctx.app.cam.ray(inp.x, inp.y, o, d); const q = (Z - o.z) / d.z; l.pos.set(o.x + d.x * q, Math.max(0.15, o.y + d.y * q), Z); far = Math.max(far, Math.hypot(inp.x - x0, inp.y - y0)); await ctx.wait(0.001); }
    const nail = row.slots.findIndex((s) => s.hook && !s.on && (far < 10 || Math.hypot(s.pos.x - l.pos.x, s.pos.y - l.pos.y) < 0.62)); this.held = -1;
    if (nail < 0) { l.sizeTo = PEG; this.peg(k, v); plates.fly(id, v.x, v.y, v.z, { seconds: 0.4, size: PEG, high: 0.3, turns: 0 }); audio.sfx('flutter', { gain: 0.4 }); return; } this.tas.splice(k, 1); this.tas.push(id); await this.hook(row, nail);
  }
  /** One た goes from her scarf to somewhere else. Returns the number of its plate, -1 when she has none. */
  private give(): number { const n = this.tas.pop(); this.g.mark('ta', this.tas.length); return n ?? -1; }

  /** Has a word come out right? */
  private words(r: Row): void {
    const id = r.def.id; let w = ''; for (const q of r.slots) if (q.on) w += q.c; // (a plate that is just hopping back belongs to it: whoever clicked か and then quickly た had it right, and nothing happened)
   
    if (id === 'kasa' && w === 'かさ') void this.first.opens(); else if (id === 'note2' && w === 'はしのうえ') this.read2(); else if (id === 'false') void this.caught(); else if (id === 'fire' && w === 'ほる') void this.dig(); else if (id === 'face') { audio.sfx('laugh', { pitch: 6, gain: 0.5 }); this.g.confirm('ぬき', 'face', { quiet: true }); void this.wobble(); }
  }
  private async wobble(): Promise<void> { const n = this.small.note; await this.ctx.tween(0.7, (k) => { n.rotation.z = Math.sin(k * 14) * 0.09 * (1 - k); }); }
  /** Two seconds without that sign: the word means something else, or nothing, and the thing does its best. */
  private async without(r: Row, i: number, left: string): Promise<void> {
    const { ctx } = this, id = r.def.id, at = r.def.at;
    if (id.startsWith('stem')) { const k = Number(id.slice(4)); if (r.slots[i].c === TA) { audio.sfx('say', { who: 'child', pitch: 3, gain: 0.4 }); void ctx.tween(0.25, (q) => this.wood.fur(k, q)); this.wood.shake(k, 0.8); await ctx.wait(1.45); void ctx.tween(0.3, (q) => this.wood.fur(k, 1 - q)); } else this.wood.shake(k, 0.4); return; }
    if (id === 'kasa') { this.first.wobble(1.6); return; }
    if (id === 'jar') { audio.sfx('say', { who: 'gate', pitch: 8, gain: 0.6 }); this.lot.poke('jar'); return; }
    if (left === 'し') { audio.hush(0, 0.15); this.lot.poke(id); await ctx.wait(1.5); audio.hush(1, 0.5); return; } // し: shh
    if (left === 'め' || left === 'か') { this.lot.poke(id, 0.5); if (left === 'か') audio.sfx('buzz', { gain: 0.25, pitch: 12 }); return; }
    if (id === 'note2' || id === 'face') { void this.wobble(); return; }
    this.lot.poke(id, 0.6); void at;
  }
  /** An empty hook. */
  private async hook(r: Row, i: number): Promise<void> {
    const { ctx, g } = this, id = r.def.id; if (this.busy) return; if (!this.tas.length) { this.plates.nudge(r, i); audio.sfx('creak', { gain: 0.3 }); return; }
    this.hands = false; this.busy = true; const C = AT.chestHer; if (Math.hypot(this.her.pos.x - C[0], this.her.pos.z - C[1]) > 0.9) void this.her.walkTo([C[0], 0, C[1]], { face: AT.chest, speed: 3 }); const n = this.give(), s = r.slots[i];
    await new Promise<void>((done) => { this.plates.fly(n, s.pos.x, s.pos.y, s.pos.z + 0.05, { seconds: 0.5, size: r.size, high: 0.6, turns: 1, then: done }); }); this.plates.gone(n); this.plates.fill(r, i, TA);
    if (id === 'board') { audio.yes(); await this.found(); return; } if (i === 0) { audio.yes(); await this.treasure(); return; }
    // からた. Nobody has ever heard of that, and it comes back by itself
    audio.sfx('no'); this.plates.shake(r); void this.him.play('laugh'); await ctx.wait(1.0); v.copy(s.pos); this.plates.empty(r, i); const back = this.plates.spawn(TA, v, r.size); this.pin(back); g.mark('ta', this.tas.length); this.free();
  }

  // ═══════════════════════════════════════════════════════════════ 3: one name too many
  /** はしの うえ. The three on the bridge say what they are called, one after the other. */
  private read2(): void { const { ctx, g } = this, [x, , z] = AT.note2; this.plates.shake(this.rows.note2, 0.4); g.mark('n2'); this.card('はし', 'note2', [x - 0.9, 3.0, z]); ctx.after(1.1, () => { this.card('うえ', 'note2', [x + 1.2, 3.0, z]); }); ctx.after(0.5, () => this.faces()); g.progress(); }
  private async poke(id: ThingId): Promise<void> {
    const { ctx, g } = this, p = this.lot.at(id), at: V3 = [p.x, p.y + 0.6, p.z]; if (id === 'false' && this.step === 'names') { void this.caught(); return; } this.lot.poke(id); const pan = g.pan(at);
    if (id === 'jar') { audio.sfx('tub', { pan, pitch: 3 }); await ctx.wait(0.35); audio.sfx('tub', { pan, pitch: -4, gain: 0.5 }); } else if (id === 'tortoise') { audio.sfx('thud', { pan, gain: 0.4, pitch: 6 }); } else if (id === 'lantern') { audio.sfx('snuff', { pan, gain: 0.5 }); await ctx.wait(0.7); audio.sfx('light', { pan, gain: 0.5 }); }
    else { audio.sfx('scrape', { pan, gain: 0.5 }); this.lot.turn(id, Math.PI); void this.her.play('bow'); } // it has been a stone for a very long time, and nobody has ever knocked
    await ctx.wait(0.6); g.progress();
  }
  /** いたし. Off with the た, and the stone is no stone; and the next moment there are two of her. */
  private async caught(): Promise<void> {
    if (this.is('stone') || this.busy) return; const { ctx, g, him, her } = this, p = this.lot.at('false'), at: V3 = [p.x, p.y, p.z], r = this.rows.false, i = r.index(TA); this.busy = true; this.hands = false; if (i >= 0) { const n = this.plates.free(r, i); store.set('a2d.off.false', String(i)); this.pin(n); g.mark('ta', this.tas.length); audio.yes(); } g.mark('stone');
    await ctx.cutscene(async () => {
      void ctx.cam.play('caught', 1.0); await ctx.wait(0.3); g.confirm('いし', 'false', { quiet: true }); for (let k = 0; k < 2; k++) { this.lot.poke('false', 0.8); audio.sfx('tub', { gain: 0.35, pitch: 5 }); await ctx.wait(0.22); }
      this.pon([at[0], at[1] + 0.6, at[2]], 1.0); this.lot.hide('false'); him.visible = true; him.place(at, 0.15); void him.play('caught'); void this.say('him', 'd2.pon'); r.show = 0; for (let k = 0; k < 3; k++) audio.sfx('laugh', { pitch: 3 + k, delay: 0.2 + k * 0.4, gain: 0.6 }); void her.play('delight'); await ctx.wait(1.05);
      this.note(false); this.faces(); await this.twins.begin();
    }, { skip: true });
    this.lot.hide('false'); r.show = 0; this.note(false); this.faces(); this.free();
  }
  wag = 0;

  // ═══════════════════════════════════════════════════════════════ 5: the careful one
  private pulls = 0;
  private async pull(i: number): Promise<void> {
    const { ctx, g } = this, [x, z] = STEMS[i]; if (i === HIS_STEM) { await this.fur(); return; } this.wood.shake(i, 1.4); audio.sfx('xylo', { pitch: i - 6, pan: g.pan([x, 1, z]) }); const n = this.pulls++ % 3; void this.her.play('tug' as never);
    if (n === 0) { fx?.leaves([x, 4.2, z + 0.3], { n: 12, green: true, size: 0.8 }); audio.sfx('leaves'); } else if (n === 1) { fx?.sparkle([x, 3.0, z + 0.3], { n: 10, size: 0.8 }); audio.sfx('sparkle'); } else { await ctx.wait(0.5); audio.sfx('sniff', { gain: 0.35, pitch: 4, pan: g.pan([x, 1, z]) }); } // did it hold its breath?
    await ctx.wait(0.7); g.progress();
  }
  private async fur(): Promise<void> {
    if (this.step !== 'stems' || this.busy) return; const { ctx, g, him } = this, [x, z] = STEMS[HIS_STEM]; this.busy = true; this.hands = false; audio.yes();
    await ctx.cutscene(async () => {
      void ctx.cam.play({ look: [x + 0.5, 1.75, z + 0.6], yaw: 0, pitch: 7, fov: 24, frame: [9.2, 5.18], parallax: 0.3, near: false }, 1.0); if (Math.abs(this.her.pos.x - x) < 1.55 && this.her.pos.z > z) void this.her.walkTo([x + 1.75, 0, z + 1.7], { speed: 3.4 }).then(() => this.her.turnTo([x, z + 0.9]));
      this.wood.shake(HIS_STEM, 0.8); audio.sfx('purr', { gain: 0.6 }); g.confirm('け', 'stem', { at: [x, 2.3, z + 0.3] }); await ctx.tween(0.4, (k) => { this.wood.fur(HIS_STEM, k); }); this.wood.shake(HIS_STEM, 1.8); audio.sfx('laugh', { pitch: 7, gain: 0.5 }); await ctx.wait(0.4); await ctx.tween(0.16, (k) => { this.wood.here(HIS_STEM, 1 - k); }); this.rows[`stem${HIS_STEM}`].show = 0;
      this.pon([x, 0.8, z + 0.6], 1.0); him.visible = true; him.place([x, 0, z + 0.9], 0); void him.play('caught'); void this.say('him', 'd2.win'); await ctx.wait(1.0);
    }, { skip: true });
    this.wood.here(HIS_STEM, 0); him.visible = true; g.mark('stem'); this.faces(); this.rows[`stem${HIS_STEM}`].show = 0; this.free(); void this.owes();
  }
  /** He gives up, and he owes her something. He knows where it is: where the fireflies are. */
  private async owes(): Promise<void> {
    const { ctx, him, her } = this; ctx.after(1.5, () => { if (this.step === 'dig') { this.rows.fire.show = 1; this.plates.shake(this.rows.fire, 0.6); audio.sfx('xylo', { pitch: 5 }); } }); void ctx.cam.play('chest', 2.2); if (!her.walking) void her.walkTo([AT.chestHer[0], 0, AT.chestHer[1]], { face: AT.moss, speed: 3.2 });
    await him.walkTo([AT.chestHim[0] + 0.6, 0, -2.2], { free: true, speed: 4.4 }); await him.walkTo(AT.chestHim, { free: true, speed: 3.2 }); void him.turnTo(0.6); if (!this.is('dug')) him.settle('pant');
  }

  // ═══════════════════════════════════════════════════════════════ 6: the treasure
  private async dig(): Promise<void> {
    const { ctx, g } = this, [x, , z] = AT.chest; this.busy = true; this.hands = false;
    await ctx.cutscene(async () => {
      const f = g.fox; g.confirm('ほる', 'moss', { at: [x, 1.7, z + 1.0] }); void f.sit([x + 0.2, 0, z + 1.0], { pose: 'stand', look: [x, 0, z], speed: 5 }); await ctx.wait(0.6); this.rows.fire.show = 0; for (let k = 0; k < 4; k++) { void f.do('push'); audio.sfx('dig', { pitch: k }); fx?.dust([x + 0.2, 0.2, z + 0.5], 'grass', { size: 0.5, n: 6 }); fx?.dust([x - 0.2, 0.2, z + 0.4], 'ground', { size: 0.4, n: 5 }); await ctx.wait(0.25); }
      void f.sit([x - 2.95, 0, z + 1.35], { pose: 'innocent' }); audio.sfx('giantstep', { gain: 0.5, pitch: 4 }); audio.sfx('creak'); ctx.cam.shake(0.05); await ctx.tween(1.0, (k) => { this.chest.up = k; }, ease.back); for (const e of [-1, 0, 1]) fx?.dust([x + e * 0.9, 0.1, z + 0.6], 'grass', { size: 0.5, n: 5 });
    }, { skip: true });
    this.chest.up = 1; this.rows.fire.show = 0; this.rows.lid.show = 1; g.mark('dug'); this.him.settle('stand'); this.free(); void this.lookInside(); void this.shows();
  }
  /** The other way round for the first time: one goes IN. If she stands there and does not see it, a pale one shows the way, from her scarf to the empty place. */
  private async shows(): Promise<void> {
    const { ctx } = this; await ctx.wait(4.5); for (let k = 0; k < 3; k++) { const on = (): boolean => this.step === 'lid' && this.hands && !this.busy && this.tas.length > 0 && !ctx.gone; if (!on()) return; game.ui.show?.({ how: 'put', leaf: [TA], from: { pos: this.pegs[0] }, to: [{ pos: this.rows.lid.slots[0].pos }], size: 0.38 }); const t = ctx.time; await ctx.until(() => !on() || ctx.time - t > 3.2); game.ui.show?.(null); await ctx.wait(5); }
  }
  /** から: it opens by itself, and it says what is in it. She may be quicker than that. */
  private async lookInside(): Promise<void> {
    const { ctx, g } = this, on = (): boolean => this.step === 'lid' && !this.busy; if (this.peeking || !on()) return; this.peeking = true; const first = !this.looked; this.looked = true;
    audio.sfx('creak', { pitch: -4 }); await ctx.tween(0.7, (k) => { if (on()) this.chest.lid = k; }, ease.out); if (on() && first) { g.confirm('から', 'chest', { at: [AT.chest[0], 1.9, AT.chest[2]] }); for (const [k, q] of [0.5, 0.25, 0.12].entries()) audio.sfx('rap', { gain: q, pitch: -7, delay: k * 0.35 }); this.him.settle('sad'); this.him.lookAt(null); void g.tell('d2.kara'); await ctx.wait(1.3); } else await ctx.wait(0.4);
    await ctx.tween(0.4, (k) => { if (on()) this.chest.lid = 1 - k; }); if (on()) { audio.sfx('thud', { gain: 0.5 }); for (let k = 0; k < this.tas.length; k++) { this.plates.loose[this.tas[k]].w += 9; audio.sfx('xylo', { gain: 0.3, pitch: 12 + k * 2, delay: k * 0.09 }); } } this.peeking = false;
  }
  private peeking = false;
  /** た · から. */
  private async treasure(): Promise<void> {
    const { ctx, g, him } = this, [x, , z] = AT.chest, l0 = this.chest.lid; await ctx.cutscene(async () => {
      this.plates.shake(this.rows.lid, 0.5); g.confirm('たから', 'chest', { at: [x, 2.0, z] }); audio.cue('colour'); audio.sfx('light'); this.chest.glow.visible = true; void ctx.name('たから', [x, 0.5, z], { seconds: 1.8, reach: 6 }); him.settle('stand'); void him.play('surprise'); void ctx.tween(1.2, (k) => { this.shine = k; }); await ctx.wait(0.45); audio.sfx('creak', { pitch: 3 }); await ctx.tween(1.0, (k) => { this.chest.lid = l0 + (1 - l0) * k; }, ease.back); fx?.gold([x, 1.0, z], { n: 20, size: 1.2 });
    }, { skip: true });
    this.chest.lid = 1; this.shine = 1; g.mark('treasure'); this.free(); void this.boardUp(false); void g.tell('d2.takara');
    // and all the others want to go home, too. All but one
    while (this.tas.length > 1) { const n = this.give(); audio.sfx('pon', { pitch: 4 + this.tas.length * 2, gain: 0.6 }); this.plates.fly(n, x + (this.tas.length % 3 - 1) * 0.4, 0.75, z, { seconds: 0.5, size: 0.3, high: 1.1, turns: 2, then: () => { this.plates.gone(n); fx?.gold([x, 0.9, z], { n: 7, size: 0.8 }); audio.sfx('sparkle', { gain: 0.4 }); } }); await ctx.wait(0.15); } if (!this.tas.length && this.step === 'board') { this.wear(true); g.mark('ta', 1); }
  }
  private shine = 0;
  private async boardUp(now: boolean): Promise<void> { const { ctx, chest } = this, [x, , z] = AT.chest, r = this.rows.board, set = (k: number) => { chest.board.position.set(x, 0.75 + 1.22 * k, z - 0.10); r.off.y = -1.22 * (1 - k); }; chest.board.visible = true; r.show = 1; this.shine = 1; if (now) { set(1); r.off.y = 0; this.plates.settle(r); return; } audio.sfx('rise', { pitch: 4 }); await ctx.tween(1.0, (k) => { set(k); r.wake(); }, ease.back); r.off.y = 0; r.wake(); }

  // ═══════════════════════════════════════════════════════════════ 7: found
  /** Where they have been all the time, in the order in which they give up. */
  private hidden(): { at: V3; size: number; gone: () => void }[] {
    const l: { at: V3; size: number; gone: () => void }[] = [], lot = this.lot; for (const id of ['stone2', 'jar', 'lantern', 'stone1', 'post1', 'post2'] as const) { const p = lot.at(id); l.push({ at: [p.x, p.y, p.z], size: 1.15 + 0.1 * (l.length % 3), gone: () => { lot.hide(id); if (this.rows[id]) this.rows[id].show = 0; } }); }
    STEMS.forEach(([x, z], i) => { if (i !== HIS_STEM) l.push({ at: [x, 0, z + 0.3], size: 1.1 + 0.12 * ((i * 7) % 4), gone: () => { void this.ctx.tween(0.18, (k) => this.wood.here(i, 1 - k)); const r = this.rows[`stem${i}`]; if (r) r.show = 0; } }); });
    l.push({ at: [9.6, 0, 1.9], size: 1.2, gone: () => { this.small.stone.visible = false; } }, { at: [AT.umbrella[0] + 0.7, 0, AT.umbrella[2] + 0.6], size: 1.0, gone: () => { /* he sat behind the handle */ } }, { at: [0.9, 0, -0.9], size: 0.95, gone: () => { /* he was the moon in the brook */ } }); return l.slice(0, 20);
  }
  /** From now on the bellies have the beat, and the orchestra only holds the ground under them. */
  drums(): void { audio.scene(null, { fade: 0.3 }); audio.scene('bamboo', { mood: 'drum' }); audio.loop('insects', 0.22, 3); }
  private readonly spots: { x: number; y: number; z: number; size: number }[] = [];
  private async found(): Promise<void> {
    const { ctx, g, him } = this, list = this.hidden(); await ctx.cutscene(async () => {
      audio.scene(null, { fade: 0.4 }); audio.loop('insects', 0, 0.3); g.confirm('みつけた', 'board', { at: [AT.chest[0], 3.0, AT.chest[2]] }); this.plates.shake(this.rows.board, 0.6); g.mark('found'); void this.her.play('surprise'); await ctx.wait(0.7); void ctx.cam.play('main', 1.3);
      // one. Then nothing. Then all of them
      for (const [i, h] of list.entries()) { const seat = i < 10 ? i : i + 1; h.gone(); this.pon([h.at[0], 0.7, h.at[2]], 1.0, [0, 3, 5, 7, 10][i % 5] - 6 + 12 * Math.floor(i / 10)); this.appear(seat, h.at, h.size); await ctx.wait(i === 0 ? 0.7 : i === 1 ? 0.45 : i < 6 ? 0.25 : 0.1); if (i === 2) void him.play('surprise'); }
      void this.says.all.say('d2.us', { now: true, hold: 1.4 }); await ctx.wait(0.4);
    }, { skip: true });
    void this.celebrate(list.length);
  }
  /** They sit down on the hill, the moon comes to look at them, the bellies begin, and in the end they write a word. She is free all the while: she can go up to them, drum with them, or go on. */
  private async celebrate(n: number): Promise<void> {
    const { ctx, g, him, her, troop, band } = this, seat = (i: number): number => (i < 10 ? i : i + 1); this.party = true; this.ways(); this.free(); void ctx.cam.play('moon', 3.0);
    const up = Promise.all(Array.from({ length: n }, (_, i) => this.climb(seat(i), 0.07 * i).then(() => { band.here[seat(i)] = true; }))); void this.sits().then(() => { him.settle('drum'); band.here[10] = true; }); if (!her.walking) void her.walkTo(AT.audience, { speed: 3.4, face: AT.top }); void g.fox.sit([AT.audience[0] + 1.0, 0, AT.audience[2] + 0.2], { look: AT.top });
    await ctx.wait(1.4); void ctx.tween(5.5, (k) => { this.sky.back = 0.9 * k; troop.rim.value = him.rim.value = k; }); void ctx.mood.to(MOONLIT, 5); void g.tell('d2.hundred'); await ctx.wait(0.8); this.drums(); band.start(); void ctx.name('みつけた', [HILL.x, 1, HILL.z], { seconds: 4, reach: 40 }); audio.cue('solved'); void ctx.tween(5.0, (k) => { this.sky.moon = k; }, ease.out); await up; await ctx.wait(2.6); void this.says.him.say('d2.drum', { now: true, hold: 2.4 }); await ctx.wait(4.4);
    // and now that there are twenty-one of them, they can write
    void ctx.cam.play('write', 1.6); await this.writers.film(); g.keep('moon', 'd2moon'); void g.tell('d2.write'); await ctx.wait(3.0); await this.writers.home(); band.start(); this.party = false; g.mark('wrote'); this.after(); void ctx.cam.play('play', 2.6); this.toy.begin(); g.progress(); await ctx.wait(9); if (!ctx.gone && !this.toy.busy) void this.foxTries();
  }
  /** She is before the wood, or right of the stall, where the picture of the open question does not reach: then the picture of the forecourt, and back again. Nobody walks out of the picture. */
  private outside = false;
  private follow(): void {
    if (!this.hands || this.busy || this.toy.busy || this.toy.hiding || this.ctx.app.input.locked) return; const p = this.her.pos, cam = this.ctx.cam, out = this.is('bow') && p.z > (this.outside ? 4.0 : 4.6); if (out === this.outside) return; this.outside = out;
    if (out) void cam.play('front', 1.6); else if (cam.shot === cam.shots.front) void cam.play(this.home, 1.8);
  }
  private ringLit = 0; private needLit = 0; private pulse = 3; private tries = 0; private trying = false;
  /** A leaf on one's head, eyes shut, a very big wish. If that fat one can do it … */
  async foxTries(): Promise<void> {
    if (this.trying || !this.looseFox()) return; const { ctx, g, leafOf: leaf } = this, f = g.fox, a = AT.audience, x = a[0] + 1.35, z = a[2] + 0.7, works = this.tries++ % 3 === 2, pot = this.stall.pot; this.trying = true; const on = (): boolean => !ctx.gone && this.trying && !this.toy.busy, over = (): void => { this.trying = false; leaf.visible = false; if (works) { pot.visible = false; pot.scale.setScalar(1); f.body.visible = true; } };
    await Promise.race([f.sit([x, 0, z], { look: [x, 0.8, z + 4] }), ctx.wait(3)]); if (!on()) { over(); return; } leaf.visible = true; audio.sfx('leaf', { gain: 0.6 }); await ctx.wait(1.4); if (!on()) { over(); return; } f.settle('proud'); await ctx.wait(1.1); if (!on()) { over(); return; }
    this.pon([x, 0.3, z], 0.7, 9);
    if (works) { // it can! For two seconds
      f.body.visible = false; pot.visible = true; pot.position.set(x, 0.02, z); pot.rotation.z = 0; pot.scale.setScalar(0.62); await ctx.wait(1.3); await ctx.tween(0.5, (k) => { pot.rotation.z = Math.sin(k * 19) * 0.12; }); audio.sfx('sneeze', { pitch: 5 }); this.pon([x, 0.3, z], 0.6, 11); pot.visible = false; f.body.visible = true; f.settle('proud'); await ctx.wait(2.2);
    } else { f.settle('stand'); await ctx.wait(0.9); if (on()) { void f.do('back'); await ctx.wait(1.2); } void this.him.play('laugh'); audio.sfx('laugh', { pitch: 5, gain: 0.6 }); if (on()) { leaf.visible = false; audio.sfx('leaf', { gain: 0.5, pitch: -3 }); await f.do('offended'); } }
    over(); if (!ctx.gone) f.follow();
  }
  private looseFox(): boolean { return this.g.fox.body.visible; }
  /** For the toy: number i comes out here … */ comes(i: number, at: V3): void { this.appear(i, at, 1.1); }
  /** … and goes to his place on the hill. */ async go(i: number): Promise<void> { this.moving.add(i); await this.climb(i, 0); this.moving.delete(i); }
  private readonly moving = new Set<number>(); onHisWay(i: number): boolean { return this.moving.has(i); }
  private appear(i: number, at: V3, size: number): void { const s = (this.spots[i] = { x: at[0], y: land(at[0], at[2]), z: at[2] + 0.2, size }); void this.ctx.tween(0.45, (k) => { const q = Math.sin(k * 9) * 0.35 * (1 - k); this.troop.put(i, s.x, s.y + Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.35, s.z, s.size * Math.min(1, 0.4 + k * 1.4), 0, q); }); }
  /** Stiff from sitting: small hops, all of them different. */
  private async climb(i: number, wait: number): Promise<void> { const [x, , z] = SEATS[i]; await this.hopTo(i, x, z, sizeOf(i), wait); this.seat(i); }
  /** Down from the hill and off to somewhere: is she here? */
  async search(i: number, to: V3, wait: number): Promise<void> { this.band.here[i] = false; await this.hopTo(i, to[0], to[2], 1.12, wait); await this.ctx.tween(1.1, (k) => { this.troop.nod(i, 0.42 * Math.sin(k * Math.PI)); }); this.troop.nod(i, 0); }
  /** On the spot, for joy. */
  jump(i: number, wait: number): void { const s = this.spots[i]; if (!s) return; void this.ctx.wait(wait).then(() => { this.troop.hit(i, 0, 1); this.troop.hit(i, 1, 1); return this.ctx.tween(0.9, (k) => { const h = Math.abs(Math.sin(k * Math.PI * 2)) * 0.45 * (1 - k * 0.4); this.troop.put(i, s.x, s.y + h, s.z, s.size, 0, 0.14 * (h - 0.2)); }); }); }
  private async hopTo(i: number, x1: number, z1: number, size: number, wait: number): Promise<void> {
    const s = this.spots[i], y1 = land(x1, z1), x0 = s.x, y0 = s.y, z0 = s.z, d = Math.hypot(x1 - x0, z1 - z0), hops = Math.max(3, Math.round(d / 1.5)), T = 0.9 + d * 0.13, s0 = s.size; await this.ctx.wait(wait); let last = 0;
    await this.ctx.tween(T, (k) => { const u = k * hops, n = Math.floor(u), f = u - n, h = Math.sin(f * Math.PI); if (n > last && n < hops) { last = n; if (i % 3 === 0) audio.sfx('pon', { gain: 0.10, pitch: 8 + (n % 4) }); } this.troop.put(i, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + h * 0.42, z0 + (z1 - z0) * k, s0 + (size - s0) * k, Math.atan2(x1 - x0, z1 - z0) * (1 - k) * 0.6, 0.16 * (h - 0.5)); }, ease.linear); s.x = x1; s.y = y1; s.z = z1; s.size = size;
  }
  /** Number i on his place. */
  seat(i: number): void { const [x, , z] = SEATS[i], s = sizeOf(i); this.spots[i] = { x, y: land(x, z), z, size: s }; this.troop.put(i, x, land(x, z), z, s, (HILL.x - x) * 0.03, 0); this.troop.nod(i, -0.06 + 0.05 * Math.sin(i * 2.1)); }
  /** He goes back to his place in the middle. */
  async sitsAgain(): Promise<void> { const { him } = this, [x, , z] = SEATS[10]; await him.walkTo([AT.top[0], 0, -9.5], { free: true, speed: 3.6 }); await him.walkTo([x, land(x, z), z], { free: true, speed: 2.8 }); him.settle('drum'); }
  /** Who touches a belly gets its note: low on the left, high on the right. The whole hill is one instrument. */
  private async tap(i: number): Promise<void> {
    const k = Math.floor((i < 10 ? i : i - 1) / 2), q = [0, 3, 5, 7, 10][k % 5] + 12 * Math.floor(k / 5), pan = this.band.pan(i); audio.sfx('pon', { band: true, pitch: q - 6, gain: 0.85, pan }); audio.sfx('xylo', { band: true, pitch: q - 10, gain: 0.4, pan }); this.troop.hit(i, 0, 1); this.troop.hit(i, 1, 1); this.jump(i, 0); this.lit = (this.lit + 1) % 3; this.shot[this.lit] = i; this.spark[this.lit] = 1; await this.ctx.wait(0.12);
    for (const j of [i - 1, i + 1]) if (j >= 0 && j < 21 && j !== 10 && this.band.here[j]) { this.ctx.after(0.16, () => { this.troop.hit(j, j > i ? 1 : 0, 0.6); }); }
  }
  private lit = 0; private readonly shot = [0, 0, 0]; private readonly spark = [0, 0, 0];
  /** He himself, in the middle, and she down in front with the fox. */
  private async sits(): Promise<void> { const { ctx, him } = this; await him.walkTo([AT.top[0], 0, -9.5], { free: true, speed: 3.4 }); const [x, , z] = SEATS[10]; void him.walkTo([x, land(x, z), z], { free: true, speed: 2.6 }); void ctx; }
  /** Everything as it is when it is over. */
  after(): void {
    const { ctx } = this; this.writers.reset(); ctx.reveal.set(0, 1); for (const w of WORDS) ctx.reveal.set(ctx.ch(w), 1); ctx.mood.set(MOONLIT); this.sky.night = 1; this.sky.back = 0.9; this.sky.moon = 1; this.troop.rim.value = this.him.rim.value = 1; this.wood.part = 1; this.parasol.open = 1; STEMS.forEach((_, i) => { this.wood.here(i, 0); });
    for (const r of Object.values(this.rows)) { r.show = 0; } for (const id of ['stone1', 'stone2', 'false', 'jar', 'lantern', 'post1', 'post2'] as const) this.lot.hide(id); this.small.stone.visible = false; this.rows.board.show = 1; this.plates.fill(this.rows.board, 3, TA); this.boardUpNow(); this.chest.up = 1; this.chest.lid = 1; this.chest.glow.visible = true; this.shine = 1;
    for (let i = 0; i < 21; i++) if (i !== 10) { this.seat(i); this.band.here[i] = true; } this.band.here[10] = true; const [x, , z] = SEATS[10]; this.him.visible = true; this.him.place([x, land(x, z), z], 0); this.him.settle('drum'); this.ways();
  }
  /** 1 = the chest and the board have gone back under the moss: the game needs the room. */
  sink(k: number): void { const c = this.chest, e = k * k * (3 - 2 * k), [x, , z] = AT.chest; c.up = 1 - e; c.board.position.set(x, 1.97 - 2.7 * e, z - 0.10); this.rows.board.off.y = -2.7 * e; this.rows.board.wake(); this.shine = 1 - k; const on = k < 1; c.board.visible = c.glow.visible = on; if (!on) this.rows.board.show = 0; this.ctx.app.shadows.dirty = true; }
  private boardUpNow(): void { const [x, , z] = AT.chest; this.chest.board.visible = true; this.chest.board.position.set(x, 1.97, z - 0.10); this.rows.board.off.y = 0; }
  private async tickle(): Promise<void> { if (this.laughing) return; this.laughing = true; const h = this.him; audio.sfx('laugh', { pitch: 4 + Math.random() * 3 }); await h.play(h.base === 'pant' ? 'laugh' : h.base === 'sad' ? 'nod' : 'tease'); this.laughing = false; }
  private asked = -99;
  /** Whoever goes before he has been found is asked once whether that is meant. Nobody is kept. */
  private async leave(): Promise<void> { if (!this.is('found') && this.t - this.asked > 14) { this.asked = this.t; void this.her.play('look'); void this.g.tell('d2.arrive'); await this.ctx.wait(0.8); return; } this.hands = false; void this.her.play('bow'); await this.ctx.wait(0.9); this.g.mark('gone'); await this.g.next(); }

  // ═══════════════════════════════════════════════════════════════ the fox helps
  private help(): void {
    const { g } = this, open = (s: Step) => () => this.hands && this.step === s, line = (id: string): StrId => id as StrId; void line;
    const row = (id: string, s: Step, r: () => Row, thing: string, clue: V3, name: string, count?: () => { of: number; done: number }): void => { g.hint({ id, open: open(s), ...(count ? { count } : {}), about: { verb: 'take out', needs: 'た', funny: 'every other plate hops back' }, look: () => { const q = r(), i = q.index(TA); return { at: i >= 0 ? { pos: q.slots[i].pos } : q.def.at, thing: thing }; }, think: () => ({ a: clue, aName: name, b: r().def.at, bName: thing }), show: () => { const q = r(), i = q.index(TA); if (i >= 0) this.pluck(q, i); } }); };
    row('kasa', 'kasa', () => this.rows.kasa, 'plate in the middle', [AT.kasa[0], 1.6, AT.kasa[2]], 'shut umbrella'); row('note2', 'note2', () => this.rows.note2, 'note', [AT.note2[0], 1.0, AT.note2[2]], 'drawing of his face', () => ({ of: 2, done: 2 - this.rows.note2.slots.filter((q) => q.on && q.c === TA).length }));
    g.hint({ id: 'names', open: open('names'), about: { verb: 'read', needs: 'いたし', funny: 'a jar that booms, a tortoise that does not care' }, look: () => ({ at: this.rows.false.def.at, thing: 'one with three plates' }), think: () => ({ a: this.rows.note2.def.at, aName: 'note', b: this.rows.false.def.at, bName: 'stone on the bridge' }), show: () => this.caught() });
    g.hint({ id: 'twin', open: open('twin'), about: { verb: 'compare', needs: 'a tail', funny: 'she bows, and she bows' }, look: () => ({ at: { pos: this.twin.pos, lift: 0.4 }, thing: 'one with the tail' }), show: () => this.twins.click(true) });
    g.hint({ id: 'stems', open: open('stems'), about: { verb: 'compare', needs: 'け', funny: 'moonlit leaves on her hat' }, look: () => ({ at: this.rows[`stem${HIS_STEM}`].def.at, thing: 'stem with the short name' }), think: () => ({ a: this.rows[`stem${HIS_STEM - 1}`].def.at, aName: 'name of this stem', b: this.rows[`stem${HIS_STEM}`].def.at, bName: 'name of the next one' }), show: () => this.fur() });
    row('dig', 'dig', () => this.rows.fire, 'plate before the fireflies', [AT.chestHim[0], 1.0, AT.chestHim[2]], 'tired one');
    g.hint({ id: 'lid', open: open('lid'), about: { verb: 'add', needs: 'た before から', funny: 'からた: the frogs argue what that is' }, look: () => ({ at: { pos: this.rows.lid.slots[0].pos }, thing: 'empty hook in front' }), think: () => ({ a: { pos: this.her.pos, lift: 0.5 }, aName: 'plates on your scarf', b: { pos: this.rows.lid.slots[0].pos }, bName: 'empty hook' }), show: () => this.hook(this.rows.lid, 0) });
    g.hint({ id: 'party', open: () => this.party, look: () => ({ at: [SEATS[8][0], land(SEATS[8][0], SEATS[8][2]) + 0.6, SEATS[8][2]], thing: 'round belly on the hill' }), show: () => this.tap(8) });
    g.hint({ id: 'way', open: () => this.hands && this.toy.ringOn && !this.party && g.num('round') > 0, look: () => ({ at: AT.exit, thing: 'path beside the wood' }), show: () => this.leave() });
    g.hint({ id: 'board', open: open('board'), look: () => ({ at: { pos: this.rows.board.slots[3].pos }, thing: 'empty hook on the old board' }), show: () => this.hook(this.rows.board, 3) });
  }
  private use(id: string): void { const i = this.ctx.items.get(id); if (i) void this.ctx.app.use(i); }

  // ═══════════════════════════════════════════════════════════════ every frame
  private update(dt: number): void {
    const t = (this.t += dt), S = this.stall, night = this.is('served') ? 1 : 0;
    for (let i = 0; i < this.bowls.length; i++) {
      const b = this.bowls[i]; S.bowl(i, b.x, b.y, b.z, b.tilt);
      const c = Math.cos(b.tilt), s = Math.sin(b.tilt), top = 0.312; for (const w of ['egg', 'leek'] as const) { const dx = w === 'egg' ? -0.150 : 0.160, x = b.x + dx * c - top * s, y = b.y + dx * s + top * c, p = this.tops[w][i]; p.set(x, y + 0.03, b.z + 0.02); if (this.air && this.air.w === w && this.air.i === i) S.put(w, i, this.air.x, this.air.y, this.air.z, 1, this.air.a); else S.put(w, i, x, y, b.z + 0.02, b[w], b.tilt); }
    }
    { const food = this.is('served') && !this.is('bow'); if (S.eggs.visible !== food) S.eggs.visible = S.leeks.visible = food; const nails = !this.is('found'); if (this.plates.hollows.visible !== nails) this.plates.hollows.visible = nails; }
    this.first.update(); this.twins.update(dt);
    // steam: from the bowls, and from the pot as long as it is one
    this.steam -= dt; if (this.steam < 0) { this.steam = 0.55; const i = Math.floor(t * 1.8) % 5; if (i < 3 && !this.is(`s${i}`)) fx?.smoke([AT.seats[i], AT.bowlY + 0.45, AT.bowlZ], { size: 0.22, n: 1 }); else if (i > 2 && S.pot.visible) fx?.smoke([AT.pot[0], AT.pot[1] + 0.95, AT.pot[2]], { size: 0.34, n: 1 }); }
    // the string of plates on her scarf. They click when she walks
    for (let k = 0; k < this.tas.length; k++) { const l = this.plates.loose[this.tas[k]]; if (!l || !l.used) continue; this.pegs[k]?.copy(l.pos); if (this.tas[k] === this.held) continue; this.peg(k, v); if (l.t >= 1) { w3.copy(l.pos); l.w += (v.x - l.pos.x) * 9; l.pos.copy(v); } else l.goal.copy(v); }
    const h = this.her; if (this.tas.length && h.walked - this.walked > 0.46) { this.walked = h.walked; for (let k = 0; k < Math.min(4, this.tas.length); k++) audio.sfx('xylo', { gain: 0.05 + 0.012 * this.tas.length, pitch: 14 + ((k * 5 + Math.floor(h.walked * 3)) % 9), delay: k * 0.05 }); }
    // where a plate is missing: it breathes when she stands there with one on her scarf
    const need = this.hands && this.tas.length > 0 && (this.step === 'lid' || this.step === 'board'); if (need) { this.pulse += dt; if (this.pulse > 2.6) { this.pulse = 0; this.plates.breathe(this.is('treasure') ? this.rows.board : this.rows.lid); } } else this.pulse = 2.2;
    { const q = this.is('treasure') ? this.rows.board.slots[3].pos : this.rows.lid.slots[0].pos; this.needLit += ((need ? 1 : 0) - this.needLit) * Math.min(1, dt * 3); this.glows.set(this.flash[17], q.x, q.y, q.z + 0.12, this.is('treasure') ? 0.95 : 0.66, this.needLit * (0.42 + 0.16 * Math.sin(t * 2.9)), 1, 0.84, 0.44); }
    // the bamboo child, the owl
    if (this.squeak > 0) { this.squeak = Math.max(0, this.squeak - dt * 1.4); const s = this.small.shoot, q = Math.sin(this.squeak * 22) * this.squeak * 0.16; s.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5); }
    if (this.head > 0) { this.head = Math.max(0, this.head - dt * 0.75); const k = 1 - this.head, e = k * k * (3 - 2 * k); this.small.owl.rotation.y = e * Math.PI * 2; if (!this.head) this.small.owl.rotation.y = 0; }
    // the towel round the head of the cook; what looks out from under the coat of the second one; the leaf of the fox
    this.crab.body.point('body', [0, 0.124, 0.010], v); this.towel.position.copy(v); this.towel.rotation.set(-0.10 + this.crab.g.body.rx, this.crab.yaw + this.crab.g.body.ry, this.crab.g.body.rz);
    { const T = this.tail, w = this.twin; if (T.visible !== w.visible) T.visible = w.visible; if (w.visible) { this.wag = Math.max(0, this.wag - dt * 0.55); T.position.set(w.pos.x + 0.10, w.pos.y + 0.17, w.pos.z - 0.13); T.rotation.set(0, w.yaw, Math.sin(t * 2.1) * 0.07 + Math.sin(t * 17) * 0.32 * this.wag); } }
    if (this.leafOf.visible) { const b = this.g.fox.body; b.body.point('head', [0, 0.375, 0.115], v); this.leafOf.position.copy(v); this.leafOf.rotation.set(0.1, b.yaw, 0); }
    if (this.is('found')) this.border();
    // whoever walks to where the path goes on, goes on, however she got there
    if (this.hands && this.is('found') && !this.toy.busy && !this.toy.hiding && !this.ctx.app.input.locked && !h.walking && h.pos.x > 10.1 && h.pos.z > 2.2) { this.gate += dt; if (this.gate > 0.7) { this.gate = -9; void this.leave(); } } else this.gate = 0;
    for (let i = 0; i < 3; i++) { const a = this.spark[i] = Math.max(0, this.spark[i] - dt * 2.6), j = this.shot[i], q0 = SEATS[j]; this.glows.set(this.flash[13 + i], q0[0], land(q0[0], q0[2]) + 0.42 * sizeOf(j), q0[2] + 0.5, 0.95, 0.75 * a * a, 1, 0.86, 0.5); }
    this.follow();
    // the ring in the grass glimmers, brighter when she has something in her hand
    { const on = this.toy.ringOn ? 1 : 0, l = AT.held; this.ringLit += (on - this.ringLit) * Math.min(1, dt * 3); this.glows.set(this.flash[16], l[0], l[1], l[2] - 0.12, 1.0 + 0.08 * Math.sin(t * 1.7), this.ringLit * ((game.held() ? 0.62 : 0.36) + 0.08 * Math.sin(t * 2.3)), 1, 0.86, 0.48); }
    // lights: the lantern of the stall, the chest, the moon behind the hill
    const G = this.glows, F = this.flash; G.set(F[0], AT.lantern[0], AT.lantern[1], AT.lantern[2] + 0.3, 1.5, 0.45 * night * this.lamp.power * (0.94 + 0.06 * Math.sin(t * 7)));
    const c = AT.chest, q = this.shine; G.set(F[1], c[0], 0.95, c[2] - 0.05, 1.9 + 0.15 * Math.sin(t * 2.1), 0.42 * q, 1, 0.80, 0.42); { const n = this.toy.lamps, off = this.toy.gone; for (let i = 0; i < 10; i++) { const a = 0.35 + i * 0.27, R = 0.95 + 0.10 * Math.sin(i * 2.3) + off * (3 + i % 4), b = t * 0.9 + i * 1.7, on = i < n ? 1 - off : 0; G.set(F[3 + i], AT.count[0] - 0.25 - Math.cos(a) * R + 0.05 * Math.sin(b), 0.95 + Math.sin(a) * R * 0.95 + 0.05 * Math.cos(b * 1.3) + off * 1.5, AT.count[2] + 0.9, 0.30, on * (0.62 + 0.18 * Math.sin(b * 2.1)), 0.78, 1, 0.42); } } const m = this.sky.moon; G.set(F[2], MOON.x, this.sky.disc.position.y, MOON.z - 0.6, MOON.r * 2.2, 0.36 * m, 1, 0.90, 0.62);
    this.band.update(dt); this.toy.update(dt);
  }
}
/** How large the plates are that hang from her scarf. */
const PEG = 0.22;
const LOCAL: [number, number, number] = [0, 0, 0];
