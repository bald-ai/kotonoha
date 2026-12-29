/**
 * II-4: what happens (docs/acts/act2.md §5). Every state is a save point: `place(n)` puts everything where it stands when state n begins.
 *
 *   0  the sign at the gate, one knot in the wrong place; then the gate is open, and she goes in
 *   1  the ribbon. A knot in the right gap holds, and its word lights up. In a wrong one he says something else for a moment (a crocodile, a clay man, a door), and the knot slips
 *      open again. When all four hold, two old stones say which niwa means two birds
 *   2  his first full breath; the wind lays the sentence on the water
 *   4  she can walk on it. Behind her there are eggs, and hens that have smelled a fox
 */
import { Vector3, Vector4 } from 'three';
import { audio } from '../audio/index.ts';
import { Frog, Gama, Hen, Kachi, Sparrow, type Courier } from '../chars';
import type { Actor } from '../core/actor';
import { ease } from '../core/ease';
import type { Light } from '../core/fx';
import { MOODS } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import { MODELS } from '../game/pool/models';
import { Thing } from '../game/pool/thing';
import { EMPTY, LEAF, type Sheet } from '../game/sheets';
import type { Voice } from '../game/speech';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { V3 } from '../kit/geo';
import { afloat, fireflies, near } from '../kit/nature';
import { CHICKENS, cutRibbon, GATE_SIGN, ribbonSolved, STONE_KANA, type RibbonPiece } from '../lang/ribbon';
import { loadFonts } from '../ui/fonts';
import { Crocs } from './a2s1.cast';
import { Lagoon } from './a2s1.water';
import { buildGarden, land, PILLOW, type Garden } from './a2s4.garden';
import { Lamps } from './a2s4.lamps';
import { AFLOAT, AT, G, SHOTS, SKY, WALK } from './a2s4.plan';
import { Plums } from './a2s4.plums';
import { Ribbon } from './a2s4.ribbon';
import { Sky } from './a2s4.sky';
import { Tube } from './a2f.things';
import { easy, Haniwa, Small, Wardrobe, type Guest } from './a2s4.things';

export const NIGHT = { ...MOODS.moonNight, disc: 0, light: '#d0daf2', shade: '#2a3f74', fog: '#8ea8cc', fogNear: 16, fogFar: 95, mist: 0.5, mistTop: 0.2, wind: 0.24, windYaw: 95, sunYaw: 158, sunPitch: 24, horizon: 0 };
/** As long as the garden has no word the paper is the pale blue mist of the evening, so that every lamp in it is a light. With にわ it is white again (what has no name yet lies in the moonlight then, mood.dusk). */
const MISTY = '#c9d6e4', WHITE = '#fbf7ed';
/** Outside, the light comes over her shoulder: the wall is a clean sheet of paper. */
/** Outside: the light comes low from the side, along the wall (from the front it threw torn shadows over the signs of the ribbon), and the garden behind it is still in the mist. Whoever looks over the ribbon sees a pine and a ring, no more. */
const STREET = { sunYaw: -100, sunPitch: 16, fogNear: 4, fogFar: 34, mist: 1, mistTop: 2.6 };
const INSIDE = { sunYaw: NIGHT.sunYaw, sunPitch: NIGHT.sunPitch, fogNear: NIGHT.fogNear, fogFar: NIGHT.fogFar, mist: NIGHT.mist, mistTop: NIGHT.mistTop };
export const WORDS = ['はきもの', 'にわ', 'わに', 'はにわ', 'とり', 'にわとり', 'いる', '庭', '二羽', '鳥'] as const;
/** Reveal channels of things that are no words: the big lantern. */
const CH_LIGHT = 41, CH_CROC = 42, CH_CLAY = 43, CH_BIRD = 44, CH_HEN = 45, /** a raft with something big on it: it has no name yet */ CH_TUBE = 46;
/** Where he may breathe: these four hold. (3 and 11 do no harm: に は, が いる.) */
const RIGHT = [2, 4, 6, 10] as const;
const GATE_SOUNDS = ['ko', 'ko', 'de', 'wa', 'ki', 'mo', 'no', 'o', 'nu', 'i', 'de', 'ku', 'da', 'sa', 'i'], SOUNDS = ['ni', 'wa', 'ni', 'wa', 'ni', 'wa', 'ni', 'wa', 'to', 'ri', 'ga', 'i', 'ru'];
/** The words that are said while they hang together: は in はにわ is "ha". */
const soundOf = (p: RibbonPiece, i: number): string => (p.kana === 'はにわ' && i === 0 ? 'ha' : SOUNDS[p.at + i]);
const v = new Vector3(), w3 = new Vector3(), P: [number, number, number] = [0, 0, 0], Q: [number, number, number, number] = [0, 0, 0, 1];

/** Old stones on the sentence, when it lies on the water: first cloth, sign, how many cloths. */
const STEPS = [[0, '庭', 2], [4, '二', 1], [5, '羽', 1], [6, '庭', 2], [8, '鳥', 2]] as const;
interface Now { first: boolean; tray: boolean; tray2: boolean; croc: boolean; croc2: boolean; clay: boolean; hen: boolean; bird: boolean; two: boolean; light: boolean; door: boolean; shell: boolean; there: boolean }
const NOTHING: Now = { first: false, tray: false, tray2: false, croc: false, croc2: false, clay: false, hen: false, bird: false, two: false, light: false, door: false, shell: false, there: false };

export class Play {
  g!: Stage; sky!: Sky; water!: Lagoon; garden!: Garden; lamps!: Lamps; signs!: InkGlyphs; sign!: Ribbon; ribbon!: Ribbon; small!: Small; wear!: Wardrobe;
  gama!: Gama; ka!: Frog; e!: Frog; ru!: Frog; kachi!: Kachi; god!: Thing; hens!: readonly [Hen, Hen]; bird!: Sparrow; crocs!: Crocs; clay!: Haniwa;
  /** 庭 on the two lanterns outside: they turn with the wall. */
  private readonly gateNames: number[] = []; private gateOn = false;
  private plums!: Plums;
  private says!: Record<'gama' | 'kachi' | 'frogs' | 'clay' | 'cock', Voice>; private readonly blue = { value: 0 }; private blueTo = 0;
  busy = true; now: Now = { ...NOTHING }; private run = 0; private talking = false; private idle = 0; private t = 0; private dt = 0; private inside = false; private held: string | null = null; private readonly gaps: Vector3[] = []; private readonly cloths: Vector3[] = []; private readonly signGaps: Vector3[] = [];
  private henHome: V3[] = []; private birdOn = false; private birdK = 0; private readonly areas: Record<string, { on: boolean }> = {}; private fold = 0; private counted = 0; private afloat = 0; private seen: string[] = [];
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as Courier; }
  get guests(): Record<Guest, Actor> { return { ka: this.ka, e: this.e, ru: this.ru, kachi: this.kachi }; }

  // ═══════════════════════════════════════════════════════════════ building
  async build(): Promise<void> {
    const { ctx } = this, ch = (s: string) => ctx.ch(s), g = (this.g = stage(ctx, { fox: 'bag', warm: '庭二羽鳥一鳴', sheets: 8, signs: 24, ground: (x, z) => (z > 8.9 ? 'stone' : x > 9 ? 'water' : 'grass') }));
    this.sky = new Sky(ctx, { main: SHOTS.main, horizon: SKY.horizon, moon: SKY.moon, peak: SKY.peak }); this.water = new Lagoon(ctx, ch('にわ'), [{ x: 0.5, z: 3, rx: 10.4, rz: 11 }], SHOTS.main, this.sky.moonDir); this.water.mist = 1; this.sky.veil = 0.8;
    this.garden = await buildGarden(ctx, { gate: ch('はきもの'), niwa: ch('にわ'), tori: ch('とり'), hen: ch('にわとり'), light: CH_LIGHT }); await ctx.breathe();
    this.lamps = new Lamps(ctx, 44); this.signs = ink.signs(ctx, 60); this.big = ctx.light([AT.lantern[0], AT.lantern[1] + 0.75, AT.lantern[2] + 0.75], { r: 2.6 }); this.big.power = 0; { const t = new Tube(ctx, CH_TUBE, [AT.raft[0], 0, AT.raft[2]]); t.match.visible = false; this.water.mirror(t.raft); this.water.mirror(t.barrel); }
    this.sign = new Ribbon(ctx, { text: GATE_SIGN.text, word: ch('はきもの'), cell: 1.0, half: 0.47, size: 0.82, a: AT.signA, b: AT.signB, sag: 0.34, signs: this.signs, lamps: this.lamps, sounds: GATE_SOUNDS, lamp: 0.50, slack: 0.22 });
    this.ribbon = new Ribbon(ctx, { text: CHICKENS.text, word: 63, cell: 1.16, half: 0.56, size: 0.94, a: AT.ribbonA, b: AT.ribbonB, sag: 0.72, signs: this.signs, lamps: this.lamps, sounds: SOUNDS, lamp: 0.60, slack: 0.30 }); this.lamps.tile('ha'); await ctx.breathe();
    for (const m of this.garden.solids) this.water.mirror(m);
    // people
    const gm = (this.gama = ctx.actor(new Gama({ word: ch('はきもの'), scale: 1.75 }), AT.gama, 0.55)); gm.body.reskin({ uniforms: { uBlue: this.blue }, head: 'uniform float uBlue;', surface: 'if (kind == 5 || kind == 12) { float q = luma(C); if (q < .86) C = mix(C, vec3(.30, .50, .95) * (.30 + 1.0 * q), uBlue * smoothstep(-.1, .9, uBlue * 1.4)); }' }); gm.can = false; gm.nav = null; await ctx.breathe();
    const at = AT.guests, frog = (s: 'か' | 'え' | 'る', p: V3, yaw: number) => ctx.actor(new Frog(s, { word: ch('はきもの'), scale: 1.55 }), p, yaw); this.ka = frog('か', at.ka, 0.25); await ctx.breathe(); this.e = frog('え', at.e, 0.1); await ctx.breathe(); this.ru = frog('る', at.ru, -0.1); await ctx.breathe();
    this.kachi = ctx.actor(new Kachi({ word: ch('はきもの'), scale: 1.3 }), at.kachi, -0.25); this.kachi.cupboard = this.kachi.sticks = false; await ctx.breathe();
    this.god = ctx.actor(new Thing(MODELS.god, 1.7), at.god, -0.3); this.god.nav = null;
    this.hens = [ctx.actor(new Hen({ word: CH_HEN, look: 'white', scale: 2.35 }), AT.nest1, 0.35), ctx.actor(new Hen({ word: CH_HEN, look: 'brown', scale: 2.35 }), AT.nest2, -0.35)]; await ctx.breathe();
    this.bird = ctx.actor(new Sparrow({ word: CH_BIRD, scale: 3.0 }), [0, -9, 0], 0.2); this.clay = ctx.actor(new Haniwa(CH_CLAY), [AT.haniwa[0], G, AT.haniwa[1]], 0.1); await ctx.breathe();
    this.crocs = ctx.actor(new Crocs([{ x: 0, z: 0, yaw: 1.15 }, { x: 0, z: 0, yaw: -0.9 }], CH_CROC), [0, G - 1.4, 0]); this.crocs.scale = 1.32;
    for (const a of [this.crocs, this.clay, this.bird, this.hens[0], this.hens[1]]) a.nav = null; for (const h of this.hens) h.visible = false;
    this.small = new Small(ctx, { niwa: ch('にわ'), hen: ch('にわとり') }, { door: [AT.door[0], G + 0.02, AT.door[1]], shell: [AT.shell[0], G + 0.05, AT.shell[1]], nest1: AT.nest1, nest2: AT.nest2, ground: G }); await ctx.breathe(); this.wear = await new Wardrobe(ctx, ch('はきもの'), this.guests, AT.rack).sew();
    this.e.root.add(this.small.tash); ctx.own(this.small.tash.geometry); this.small.tash.position.set(0, 0.435, 0.285); this.small.tash.visible = true;
    // people on their way to the fireworks. Not lanterns alone on the water: that would be a farewell to the dead
    afloat(ctx, { boats: true, path: [[40, 0.15, -18], [27, 0.15, -13], [16, 0.15, -12.4], [2, 0.15, -14.5], [-15, 0.15, -18]], word: ch('いる'), count: 5, seconds: 460, width: 1.8, size: 0.40 });
    afloat(ctx, { boats: true, path: [[-28, 0.15, -23], [-8, 0.15, -21], [10, 0.15, -22], [34, 0.15, -27]], word: ch('いる'), count: 5, seconds: 560, width: 2.2, size: 0.38, seed: 5 });
    near(ctx, SHOTS.out, { kind: 'pine', corner: 'tr', reach: 0.78, share: 0.34, word: ch('いる'), seed: 9 });      // the last picture looks past a branch
    afloat(ctx, { boats: true, path: [[40, 0.15, 7.5], [30, 0.15, 5.6], [22.6, 0.15, 3.4]], word: ch('いる'), count: 2, seconds: 280, width: 0.8, size: 0.44, seed: 3 });
    fireflies(ctx, { at: [0, 1.6, -2], size: [20, 2.2, 9], count: 34, word: ch('いる') });

    // floors
    const area = (id: string, p: Parameters<typeof ctx.nav.area>[0]) => { this.areas[id] = ctx.nav.area(p, (x, z) => Math.max(G, land(x, z)), { on: false }); }; for (const [k, p] of Object.entries(WALK)) area(k, p); const x = AT.gate[0]; area('gate', [[x - 0.95, 6.6], [x + 0.95, 6.6], [x + 0.95, 10.8], [x - 0.95, 10.8]]);
    for (const s of [AT.stoneNiwa, AT.stoneTori]) ctx.nav.block({ x: s[0], z: s[2], r: 0.7 }); for (const s of [AT.nest1, AT.nest2]) ctx.nav.block({ x: s[0], z: s[2], r: 0.85 });
    this.plums = new Plums(ctx, g, this.signs, this.lamps, () => this.state === 0 && !this.busy); await ctx.breathe(); this.words(); this.things(); this.help();
    // open from the start: otherwise the engine finds her last place only after start(), and cuts to the main picture while she still stands in the street
    this.walk(...(this.state === 0 ? ['street'] : ['front', 'left', 'right']));
    const sp = (id: string, name: string, a: Actor, lift: number, pitch: number) => g.speaker({ id, name, folk: 'river', at: { pos: a.pos, lift }, pitch }); this.says = { gama: g.speaker({ id: 'gama', name: 'Gama', folk: 'river', at: { pos: this.mouthAt, lift: 0 }, pitch: -7 }), kachi: g.speaker({ id: 'kachi', name: 'Kachi', folk: 'river', at: { pos: this.readAt, lift: 0 }, pitch: 2 }), frogs: sp('frogs', 'the three frogs', this.e, 1.35, 5), clay: sp('clay', 'the clay man', this.clay, 2.15, -3), cock: sp('cock', 'one of the chickens', this.hens[1], 1.25, 9) };
    easy(ctx, [this.gama, this.ka, this.e, this.ru, this.kachi, this.god, this.hens[0], this.hens[1], this.bird, this.clay, this.crocs]);
    ctx.onUpdate((dt) => this.update(dt)); ctx.app.report('garden', () => (ctx.gone ? null : { busy: this.busy || this.talking, state: this.state, sign: this.sign.knotList(), knots: this.ribbon.knotList(), stones: this.ribbon.stones.filter((s) => s.on).map((s) => `${s.at}${s.sign}`), garden: Object.entries(this.now).filter(([, on]) => on).map(([k]) => k) }));
    g.onJoin((c) => { if (c !== '鳴') return false; void this.crow(); return true; });
    await this.lamps.ready(loadFonts());
  }
  /** Behind the wall, and later in his face. */
  private readonly mouthAt = new Vector3(-8.0, 6.35, 9.6);
  /** Kachi reads the sign aloud. Outside both speak into the open sky: the row of cloths below is what she has to look at. */
  private readonly readAt = new Vector3(-0.3, 6.35, 9.6);

  /** Signs that stand about, and boards. */
  private words(): void {
    const g = this.g, face = (p: V3, h: number, z = 0.22): V3 => [p[0], p[1] + h * 0.56, p[2] + h * z]; const st = { style: 'paint', color: '#efe6cf' } as const, on = () => this.inside;
    this.within.push(g.sign({ id: 'stone.niwa', text: '庭', at: face(AT.stoneNiwa, 1.72), size: 0.82, ...st, where: 'garden stone 庭', when: on })); this.within.push(g.sign({ id: 'stone.wa', text: '羽', at: face(AT.stoneWa, 1.50), size: 0.74, ...st, where: 'garden stone 羽', when: on })); this.within.push(g.sign({ id: 'stone.tori', text: '鳥', at: face(AT.stoneTori, 1.58), size: 0.78, ...st, where: 'garden stone 鳥', when: on }));
    this.within.push(g.sign({ id: 'nest.1', text: '一', at: [AT.nest1[0] - 0.96, G + 0.36, AT.nest1[2] + 0.56], size: 0.42, ...st, when: on })); this.within.push(g.sign({ id: 'nest.2', text: '二', at: [AT.nest2[0] - 0.98, G + 0.36, AT.nest2[2] + 0.56], size: 0.42, ...st, when: on }));
    // the same three signs a second time, each on something that shows what it means
    for (const [i, q] of this.garden.gateFaces.entries()) { const at: V3 = [q[0], q[1] + G, q[2] + 9]; this.gateNames.push(this.signs.add('庭', { position: at, size: 0.40, style: 'ink', wet: 0.3, hand: i })); g.sign({ id: `gate.niwa${i}`, text: '庭', at, size: 0.40, drawn: false, where: 'lanterns at the gate', when: () => !this.inside }); }
    { const c = Math.cos(PILLOW.lean), k = Math.sin(PILLOW.lean), [x, y, z] = AT.pillow, f = PILLOW.face; this.within.push(g.sign({ id: 'pillow', text: '羽', at: [x + 0.18 * c * f, y + 0.50 + k * f - c * 0.13, z + c * f + k * 0.13], size: 0.56, style: 'ink', yaw: 0.18, lean: PILLOW.lean, where: 'pillow behind Gama', when: on })); this.within.push(g.sign({ id: 'sack', text: '鳥', at: [AT.sack[0], G + 0.33, AT.sack[2] + 0.325], size: 0.42, style: 'ink', where: 'sack beside the henhouse', when: on })); }
    const b = this.garden.board; this.within.push(g.sign({ id: 'house', text: 'にわとりの いえ', at: [b[0] - 0.12, b[1], b[2] + 0.03], size: 0.33, advance: 0.94, style: 'ink', where: 'board on the henhouse', when: on }));
  }

  // ═══════════════════════════════════════════════════════════════ what can be touched
  private things(): void {
    const { ctx, g } = this, S = this.sign, R = this.ribbon, st = (n: number) => () => this.state === n && !this.busy;
    for (let i = 0; i <= S.n; i++) this.signGaps.push(new Vector3()); for (let i = 0; i <= R.n; i++) { this.gaps.push(new Vector3()); this.cloths.push(new Vector3()); }
    for (let i = 1; i < S.n; i++) ctx.interact({ id: `sign:${i}`, at: { pos: this.signGaps[i] }, lift: 0, r: 0.52, remote: true, priority: 0.2, quiet: true, when: () => this.state === 0 && !this.busy && !g.is('dressed'), use: () => this.moveKnot(i) });
    const inn = (): boolean => this.state === 0 && !this.busy && g.is('dressed'); ctx.interact({ id: 'gate', at: [AT.gate[0], G + 1.35, AT.gate[2] + 0.5], r: 1.5, stand: [AT.gate[0] + 0.7, 10.6], remote: false, priority: 0.5, when: inn, use: () => this.enter() } as never);
    ctx.zone([[AT.gate[0] - 1.0, 7.0], [AT.gate[0] + 1.0, 7.0], [AT.gate[0] + 1.0, 9.9], [AT.gate[0] - 1.0, 9.9]], { enter: () => { if (inn()) void this.enter(); } });
    for (let i = 1; i < R.n; i++) ctx.interact({ id: `gap:${i}`, at: { pos: this.gaps[i] }, lift: 0, r: 0.60, remote: true, priority: 0.15, quiet: true, when: () => this.state === 1 && !this.busy && !this.stoneInHand && !this.joined(i), use: () => this.cut(i) });
    for (let i = 0; i < R.n; i++) g.addTarget({ id: `tag:ribbon/${i}`, pos: this.cloths[i], knot: () => [this.cloths[i].x, this.cloths[i].y, this.cloths[i].z + 0.1], size: 0.5, cord: 0, r: 0.64, purpose: 'set', only: ['庭', '二', '羽', '鳥', '一'], stand: [Math.max(-6, Math.min(8.6, AT.ribbonA[0] + 0.6 + i * 1.22)), 5.7], active: () => this.state === 1 && !this.busy && this.four && (this.stoneInHand || g.flying > 0 || ((i === 4 || i === 5) && !R.stoneAt(i))), text: () => R.stoneAt(i)?.sign ?? '', current: () => null, ...(i === 4 || i === 5 ? { beckon: (on: boolean) => { this.gapsTwo[i - 4]?.beckon(on && !R.stoneAt(i)); }, preview: (sign: string) => { this.gapsTwo[i - 4]?.set({ glyph: sign, shape: sign ? LEAF : EMPTY }); } } : {}) /* only two of them call */, take: async (item, sheet) => { const sign = game.bag.glyph(item); if (!this.fits(i, sign)) { audio.sfx('no'); R.bump(i, -2.4); R.bump(i + 1, -2.4); await sheet.shudder(0.45); await g.home(sheet); g.progress(); return; } await sheet.growTo(0, 0.12); sheet.free(); await this.lay(i, sign); } });
    { const all = g.lying.bind(g); g.lying = (most) => (this.state === 1 && !this.busy && this.four ? all(most) : []); } // only then a leaf is wanted here: before and after it nothing lies over the garden
    for (const i of [4, 5]) { const q = g.sheets.add({ at: [0, -9, 0], shape: EMPTY, size: 0.88, visible: false }); q.follow = { pos: this.cloths[i], lift: 0.42, offset: [0, 0, 0.14] } as never; q.offset.set(0, 0.42, 0.14); this.gapsTwo.push(q); }
    // the old stones give their sign to whoever asks
    const give = (id: string, sign: string, p: V3, r: number) => ctx.interact({ id: `stone:${id}`, at: [p[0], p[1] + (r > 0.6 ? 0.85 : 0.35), p[2] + 0.3], r, remote: true, sign, priority: 0.1, when: () => this.inside && !this.busy && (this.state !== 1 || this.four), not: () => { if (this.state !== 1) return false; fx?.puff([p[0], p[1] + 0.8, p[2] + 0.5], { size: 0.3, quiet: true }); audio.sfx('scrape', { gain: 0.3 }); return true; }, use: async () => { const from: V3 = [p[0], p[1] + 0.9, p[2] + 0.5]; if (game.held() === sign) { game.hold(null); return; } fx?.puff(from, { size: 0.35, quiet: true }); audio.sfx('scrape', { gain: 0.4 }); if (!g.has(sign)) { g.take(sign, from); await ctx.wait(0.35); } if (this.state === 1) { this.took.add(sign); game.hold(sign); } g.progress(); } });
    give('niwa', '庭', AT.stoneNiwa, 0.95); give('wa', '羽', AT.stoneWa, 0.85); give('tori', '鳥', AT.stoneTori, 0.9); give('one', '一', [AT.nest1[0] - 0.96, G + 0.25, AT.nest1[2] + 0.4], 0.66); give('two', '二', [AT.nest2[0] - 0.98, G + 0.25, AT.nest2[2] + 0.4], 0.66);
    // all five of them: which two mean two birds, is hers to find (cloth -1: it belongs nowhere now)
    for (const [cloth, sign, q] of [[4, '二', [AT.nest2[0] - 0.98, G + 1.0, AT.nest2[2] + 0.62]], [5, '羽', [AT.stoneWa[0], G + 1.95, AT.stoneWa[2] + 0.62]], [-1, '庭', [AT.stoneNiwa[0], G + 2.15, AT.stoneNiwa[2] + 0.62]], [-1, '鳥', [AT.stoneTori[0], G + 2.0, AT.stoneTori[2] + 0.62]], [-1, '一', [AT.nest1[0] - 0.96, G + 0.95, AT.nest1[2] + 0.62]]] as const) this.rubs.push({ sheet: g.sheets.add({ at: q as unknown as V3, glyph: sign, size: 0.86, visible: false }), at: cloth, sign });
    // while she is on the left she sees the garden, on the right the water and the way
    ctx.zone([[-10, -8], [2.6, -8], [2.6, 9], [-10, 9]], { enter: () => { if (this.state === 4 && !this.busy) void ctx.cam.play('main', 1.6); }, leave: () => { if (this.state === 4 && !this.busy) void ctx.cam.play('out', 1.8); } });
    ctx.interact({ id: 'gama', at: this.gama, lift: 0.7, r: 0.85, remote: true, when: () => this.inside && !this.busy, use: async () => { if (this.state === 1) { void this.speak(); return; } void this.gama.play('relief'); audio.sfx('breathe', { gain: 0.5 }); await ctx.wait(0.8); } });
    ctx.interact({ id: 'clay', at: this.clay, lift: 1.0, r: 0.7, remote: true, priority: 0.05, when: () => this.inside && !this.busy && this.clay.up > 0.5, use: async () => { this.clay.dance = 1; audio.sfx('tub', { gain: 0.4, pitch: 5 }); await Promise.race([this.says.clay.say('ga.haniwa', { now: true }), ctx.wait(2.6)]); this.clay.dance = 0; } });
    ctx.interact({ id: 'croc', at: { pos: this.crocAt }, lift: 0, r: 1.3, remote: true, when: () => this.inside && !this.busy && this.crocs.awake > 0.5, use: async () => { this.crocs.bow = 1; audio.sfx('bubble', { pitch: -4 }); void this.her.play('bow'); await ctx.wait(1.3); this.crocs.bow = 0; } });
    for (const [i, h] of this.hens.entries()) ctx.interact({ id: `hen:${i}`, at: h, lift: 0.55, r: 0.6, remote: true, priority: 0.08, when: () => this.inside && !this.busy && h.visible, use: async () => { audio.sfx('crow', { gain: 0.35, pitch: 5 + i * 3 }); if (h.timeScale < 0.5) return; await h.play((['flap', 'tilt', 'preen', 'startle'] as const)[Math.floor(this.t) % 4]); } });
    for (const [i, e] of this.small.eggs.entries()) ctx.interact({ id: `egg:${i}`, at: e, lift: 0, r: 0.34, remote: true, priority: 0.3, when: () => this.state === 4 && !this.busy && e.visible, use: () => this.count(i) });
    ctx.interact({ id: 'way', at: [AFLOAT[0][0] + 1.2, 0.5, AFLOAT[0][2]], r: 1.6, stand: [9.2, 1.9], priority: 0.1, when: () => this.state === 4 && !this.busy && g.is('afloat'), use: () => this.leave() }); ctx.interact({ id: 'raft', at: [AT.raft[0], 1.8, AT.raft[2]], r: 2.6, stand: [9.2, 1.9], when: () => this.state === 4 && !this.busy && g.is('afloat'), use: () => this.leave() });
    AFLOAT.forEach((p, i) => { if (i) ctx.interact({ id: `way:${i}`, at: [p[0], 0.4, p[2]], r: 1.5, stand: [9.2, 1.9], quiet: true, priority: 0.05, when: () => this.state === 4 && !this.busy && g.is('afloat'), use: () => this.leave() }); }); // every piece of the sentence that floats there leads across, not only the first
  }
  /** What she has taken from the stones since the page is open: it is in her hand now, not over the stone. */
  private readonly took = new Set<string>();
  /** The leaves that lie on the old stones, once somebody needs them. */
  private readonly rubs: { sheet: Sheet; at: number; sign: string }[] = [];
  private readonly crocAt = new Vector3(0, -9, 0);
  private get stoneInHand(): boolean { const h = game.held(); return h !== null && ['庭', '二', '羽', '鳥', '一'].includes(game.bag.glyph(h)); }
  /** Is this gap inside a stone, or between two that hold on to each other? */
  private joined(i: number): boolean { const a = this.ribbon.stoneAt(i - 1), b = this.ribbon.stoneAt(i); return !!a && !!b && (a.at === b.at || !!CHICKENS.pieces[a.sign + b.sign]); }

  // ═══════════════════════════════════════════════════════════════ the ribbon, as it is cut now
  private stonesNow(): Record<number, string> { const o: Record<number, string> = {}; for (const s of this.ribbon.stones) if (s.on) o[s.at] = s.sign; return o; }
  get pieces(): RibbonPiece[] { return cutRibbon(CHICKENS, this.ribbon.knotList().filter((i) => !this.joined(i)), this.stonesNow()); }
  private read(p: readonly RibbonPiece[]): Now {
    const n: Now = { ...NOTHING }, has = (what: string) => p.some((x) => x.what === what);
    for (const x of p) { if (x.what === 'garden') { if (x.at === 0) n.first = true; else if (x.at === 4) n.tray = true; else n.tray2 = true; } if (x.what === 'crocodile') { if (x.at < 3) n.croc = true; else n.croc2 = true; } }
    n.clay = has('haniwa'); n.hen = has('chicken'); n.bird = has('bird'); n.two = has('two-birds'); n.light = has('topic'); n.door = has('door'); n.shell = has('cockle'); n.there = has('there'); if (n.clay) n.tray = false; if (n.hen) n.tray2 = false; return n;
  }
  /** What is not said any more is not there any more. */
  private leaves(next: Now): void {
    const was = this.now, gone = (k: keyof Now) => was[k] && !next[k], pof = (p: V3, s = 0.7) => { fx?.puff(p, { size: s, quiet: true }); audio.sfx('pof', { gain: 0.5, pan: this.g.pan(p) }); };
    if (gone('croc') || gone('croc2')) { this.crocs.awake = 0; this.crocs.up = 0; if (!next.croc) this.garden.gravel.swell(0, 0, 0, 0); if (!next.croc2) this.garden.gravel.swell(1, 0, 0, 0); audio.sfx('sink', { gain: 0.6 }); }
    if (gone('clay')) { pof([this.clay.pos.x, G + 1, this.clay.pos.z]); this.clay.up = 0; this.clay.sits = this.clay.dance = 0; }
    if (gone('hen')) { pof([AT.nest1[0], G + 0.8, AT.nest1[2]]); this.hens[0].visible = false; } if (gone('tray')) { this.small.on.tray = false; pof([AT.nest2[0], G + 0.7, AT.nest2[2]], 0.6); } if (gone('tray2')) { this.small.on.tray2 = false; pof([AT.nest1[0], G + 0.7, AT.nest1[2]], 0.6); }
    if (gone('bird')) this.birdOn = false; if (gone('door')) { this.small.on.door = false; pof([AT.door[0], G + 1.2, AT.door[1]]); } if (gone('shell')) this.small.on.shell = false; if (gone('light')) { this.ctx.reveal.drain(CH_LIGHT, AT.lantern); this.big.power = 0; audio.sfx('snuff', { gain: 0.5 }); }
    if (gone('there')) this.wakes(false);
    for (const k of Object.keys(was) as (keyof Now)[]) if (!next[k]) was[k] = false;
  }
  private big!: Light;
  /** This piece has been said. */
  private async answers(p: RibbonPiece, quick = false): Promise<void> {
    const { ctx, g, now, small, garden } = this, gv = garden.gravel, sfx = (n: Parameters<typeof audio.sfx>[0], at: V3, o = {}) => { if (!quick) audio.sfx(n, { pan: g.pan(at), ...o }); };
    switch (p.what) {
      case 'garden':
        if (p.at === 0) { now.first = true; if (!ctx.named('にわ') && !quick) await this.bloom(p.stones === '庭' ? [AT.stoneNiwa[0], 1, AT.stoneNiwa[2]] : [this.cloths[0].x, 0.8, -1.5]); else if (p.stones === '庭') this.learn('庭', [AT.stoneNiwa[0], 2.6, AT.stoneNiwa[2]]); }
        else if (p.at === 4) { if (now.tray) break; now.tray = small.on.tray = true; const a = AT.nest2; sfx('tray', a); ctx.after(0.35, () => { sfx('thud', a, { gain: 0.4 }); }); this.funny(); } else if (!now.hen) { now.tray2 = small.on.tray2 = true; sfx('tray', AT.nest1); }
        break;
      case 'crocodile': { const i = p.at < 3 ? 0 : 1, at = i ? AT.croc2 : AT.croc; now[i ? 'croc2' : 'croc'] = true; const c = this.crocs; for (const k of [0, 1]) { const on = k ? now.croc2 : now.croc, q = k ? AT.croc2 : AT.croc; if (!on) { c.to[k].x = c.logs[k].x = 0; c.to[k].z = c.logs[k].z = -60; } else if (k === i) { c.logs[k].x = c.to[k].x = q[0] / c.scale; c.logs[k].z = c.to[k].z = q[1] / c.scale; c.logs[k].yaw = c.to[k].yaw = k ? -0.9 : 1.15; } }
        c.up = c.awake = 1; gv.swell(i, at[0], at[1], 1); sfx('pool', [at[0], 0, at[1]]); sfx('rise', [at[0], 0, at[1]], { pitch: -5, gain: 0.7 }); this.crocAt.set(at[0], G + 0.7, at[1]); ctx.after(1.1, () => { if (!now.croc && !now.croc2) return; c.bow = 1; ctx.after(1.0, () => { c.bow = 0; }); }); this.learn('わに', [at[0], 2.4, at[1]]); this.funny(); break; }
      case 'haniwa': { if (now.clay) break; now.clay = true; now.tray = small.on.tray = false; const c = this.clay, [x, z] = AT.haniwa; c.place([x, G, z], 0.1); c.up = 1; c.sits = 0; gv.swell(2, x, z, 0.8); sfx('pop', [x, 1, z], { pitch: -4 }); fx?.dust([x, G + 0.1, z], 'ground', { size: 0.9 }); ctx.after(0.9, () => { gv.swell(2, x, z, 0); }); ctx.after(1.0, () => { if (!now.clay) return; this.leap(c, [AT.nest2[0], G + 0.30, AT.nest2[2]], 0.7, 1.7, () => { c.sits = 1; sfx('thud', AT.nest2, { gain: 0.4 }); }); }); this.learn('はにわ', [x, 3.1, z]); this.funny(); break; }
      case 'chicken': { if (now.hen) break; now.hen = true; now.tray2 = small.on.tray2 = false; const h = this.hens[0]; h.place([AT.nest1[0], G + 0.28, AT.nest1[2]], 0.35); h.visible = true; h.settle('stand'); fx?.feathers([AT.nest1[0], G + 1.1, AT.nest1[2]], { n: 6 }); sfx('crow', AT.nest1, { gain: 0.4, pitch: 6 }); if (p.stones === '庭鳥') this.learn('鳥', [AT.stoneTori[0], 2.4, AT.stoneTori[2]]); this.learn('にわとり', [AT.nest1[0], 2.7, AT.nest1[2]]); ctx.after(0.7, () => { h.lookAt([AT.nest2[0], G, AT.nest2[2]]); }); break; }
      case 'bird': if (now.bird) break; now.bird = this.birdOn = true; this.birdK = 0; sfx('wings', [this.cloths[8].x, 4, -3], { gain: 0.5 }); this.learn(p.stones === '鳥' ? '鳥' : 'とり', [this.cloths[8].x, 6.2, -3]); break;
      case 'two-birds': now.two = true; this.fingers(); if (p.at === 4) this.learn('二羽', [AT.nest2[0], 2.4, AT.nest2[2]], true); break;
      case 'wings': fx?.feathers([AT.stoneWa[0], G + 1.2, AT.stoneWa[2] + 0.5], { n: 7 }); break;
      case 'two': this.fingers(); break;
      case 'topic': if (now.light) break; now.light = true; sfx('light', AT.lantern); void ctx.reveal.flood(CH_LIGHT, AT.lantern, { seconds: 0.8, reach: 3 }); this.big.power = 1; break;
      case 'hoop': small.roll(); sfx('roll', [-6, 1, 2]); break;
      case 'door': if (now.door) break; now.door = small.on.door = true; ctx.after(0.32, () => sfx('thud', [AT.door[0], 1, AT.door[1]])); this.funny(); break;
      case 'cockle': if (now.shell) break; now.shell = small.on.shell = true; gv.swell(2, AT.shell[0], AT.shell[1], 0.5); sfx('clap', [AT.shell[0], 1, AT.shell[1]], { pitch: 4 }); this.learn('とりがい', [AT.shell[0], 2.0, AT.shell[1]], true); g.once('cockle', () => { audio.cue('secret'); }); ctx.after(1.0, () => { g.keep('cockle'); }); break;
      case 'there': if (now.there) break; now.there = true; this.wakes(true); break;
      default: break;
    }
  }
  private learn(word: string, at: V3, quiet = false): void { if (this.seen.includes(word)) return; this.seen.push(word); this.g.confirm(word, 'ribbon', { at, quiet }); }
  private laughs = 0;
  /** The guests are a very good audience. */
  private funny(): void { const l = this.laughs++, a = [this.ka, this.e, this.ru]; void a[l % 3].play('gasp'); this.ctx.after(0.7, () => { void a[(l + 1) % 3].play('laugh'); void this.kachi.play(l % 2 ? 'laugh' : 'surprise'); }); audio.sfx('laugh', { gain: 0.35, delay: 0.5, pan: -0.4 }); }
  /** いる: whatever has been found opens its eyes. Without it, it is only a drawing. */
  private wakes(on: boolean): void {
    const { ctx } = this, r = ctx.reveal, set = (ch: number, p: V3) => { if (on) void r.flood(ch, p, { seconds: 1.1, reach: 5 }); else r.drain(ch, p); }; for (const h of this.hens) { h.timeScale = on ? 1 : 0.0001; } this.bird.timeScale = on ? 1 : 0.0001; this.clay.awake = on ? 1 : 0;
    set(CH_HEN, [AT.nest1[0], 1, AT.nest1[2]]); set(CH_CLAY, [this.clay.pos.x, 1, this.clay.pos.z]); set(CH_CROC, [this.crocAt.x, 0.6, this.crocAt.z]); set(CH_BIRD, [this.cloths[8].x, 5, -3]); if (on) { for (const h of this.hens) if (h.visible) void h.play('shake'); if (!ctx.named('いる')) void ctx.name('いる', [2, 1, -2], { seconds: 2, reach: 16 }); this.learn('いる', [this.cloths[11].x, 6.0, -3]); audio.sfx('sparkle', { gain: 0.4 }); }
  }
  /** His head has found the pillow. */
  private poof(): void { this.ctx.after(0.62, () => { const [x, y, z] = AT.pillow; fx?.feathers([x + 0.15, y + 1.0, z + 0.2], { n: 9 }); audio.sfx('pof', { gain: 0.35, pitch: -3, pan: -0.45 }); }); }
  /** Two fingers, and he flaps his elbows. Two. Wings. */
  private fingers(): void { void this.gama.play('wave').then(() => { void this.gama.play('clap'); }); audio.sfx('wings', { gain: 0.35 }); }

  // ═══════════════════════════════════════════════════════════════ her hands
  /** This knot is right: it holds. */
  private held4(i: number): boolean { return (RIGHT as readonly number[]).includes(i) && this.ribbon.isKnot(i); }
  /** All four hold: he can breathe. */
  private get four(): boolean { return RIGHT.every((i) => this.ribbon.isKnot(i) || this.joined(i)); }
  private get holds(): number { return RIGHT.filter((i) => this.ribbon.isKnot(i) || this.joined(i)).length; }
  /** The two cloths where a leaf is missing, once he can breathe: に and わ of the second niwa. */
  private readonly gapsTwo: Sheet[] = [];
  /** Knots that only make a joke. They slip open again. */
  private loose: number[] = []; private slips = 0;
  /** A wrong gap is a joke of its own, and some jokes need a second knot: わに has two ends. Where is it? */
  private partner(i: number): number | null { const k = (n: number): boolean => this.ribbon.isKnot(n), p = ({ 1: k(2) ? null : 3, 3: k(2) ? (k(4) || k(6) ? null : 6) : 1, 5: k(6) ? null : 7, 7: k(6) ? null : 5, 8: k(10) ? null : 10, 9: 8, 12: 8 } as Record<number, number | null>)[i] ?? null; return p !== null && !k(p) && !this.joined(p) ? p : null; }
  private async cut(i: number): Promise<void> {
    const R = this.ribbon, a = R.stoneAt(i - 1), b = R.stoneAt(i), pan = this.g.pan([this.gaps[i].x, 4, -3]);
    if (this.held4(i) && !(a && a.at + a.len === i) && !(b && b.at === i)) { R.bump(i, 1.3); audio.sfx('tok', { pan }); void this.gama.play('nod'); return; } // this one is right: it holds
    this.slip(true);
    if (R.isKnot(i) && ((a && a.at + a.len === i) || (b && b.at === i))) { const s = b && b.at === i ? b : a!; this.takeOff(s.at); return; } // the knot belongs to a stone: the stone goes
    if (R.isKnot(i)) { R.knot(i, false); audio.sfx('unhang', { pan }); this.changed(i); return; }
    const right = (RIGHT as readonly number[]).includes(i), fine = right || i === 11 || (i === 3 && R.isKnot(2) && R.isKnot(4)); R.knot(i, true); fx?.scraps([this.gaps[i].x, this.gaps[i].y, this.gaps[i].z + 0.1], { n: 3, quiet: true });
    if (right) { audio.yes(this.holds, RIGHT.length, { pan }); fx?.gold([this.gaps[i].x, this.gaps[i].y, this.gaps[i].z + 0.2], { n: 7 }); } else { audio.sfx('hang', { pan }); if (!fine) { const q = this.partner(i); this.loose = q === null ? [i] : [i, q]; if (q !== null) R.knot(q, true); } }
    this.changed(i);
  }
  /** The joke is over: what does not belong there opens by itself, and what it had called is gone. */
  private slip(now = false): void {
    this.slips++; if (!this.loose.length) return; const R = this.ribbon, l = this.loose; this.loose = []; for (const i of l) { if (R.isKnot(i) && !this.held4(i)) R.knot(i, false); } audio.sfx('no', { pan: this.g.pan([this.gaps[l[0]].x, 4, -3]), gain: now ? 0.4 : 0.8 }); fx?.scraps([this.gaps[l[0]].x, this.gaps[l[0]].y - 0.2, this.gaps[l[0]].z + 0.1], { n: 4, quiet: true });
    if (now) return; this.g.mark('knots', R.knotList().join(',')); this.leaves(this.read(this.pieces)); this.wear4(); this.g.progress();
  }
  /** Every cloth looks as its word is: lit, or limp. */
  private wear4(): void { const R = this.ribbon; for (const x of this.pieces) for (let i = 0; i < x.kana.length; i++) { const c = x.at + i, ok = !!x.what; R.lit[c] = ok ? 1 : 0; R.limp[c] = ok ? 0 : 1; R.lamps[c].hueTo = ok ? 1 : 0; R.lamps[c].litTo = ok ? 1 : 0.02; } }
  private takeOff(at: number): void { const R = this.ribbon, s = R.stoneAt(at); if (!s) return; R.stone(s.at, null); audio.sfx('unhang'); for (const k of [s.at, s.at + s.len]) if (k > 0 && k < R.n && R.isKnot(k) && !this.other(k, s.at)) R.knot(k, false); this.changed(); }
  /** Does another stone end or begin here? */
  private other(k: number, not: number): boolean { return this.ribbon.stones.some((s) => s.on && s.at !== not && (s.at === k || s.at + s.len === k)); }
  /** Where on the ribbon this sign could lie when it is let go on this cloth. -1 = it means something else. While he only needs his two birds, only they stick. */
  private seat(cloth: number, sign: string): number { const kana = STONE_KANA[sign], len = kana?.length ?? 1, text = this.ribbon.text.join(''); if (!kana) return -1; for (const s of [cloth, cloth - 1]) if (s >= 0 && text.slice(s, s + len) === kana && cloth < s + len && !(s === 4 && len > 1)) return s; return -1; }
  private fits(cloth: number, sign: string): boolean { return this.seat(cloth, sign) >= 0; }
  /** A rubbing is laid on the ribbon: it covers the cloths that spell it, or it slides off again. */
  private async lay(cloth: number, sign: string): Promise<void> {
    const R = this.ribbon, len = STONE_KANA[sign]?.length ?? 1, at = this.seat(cloth, sign); game.lex.see(sign, `${this.g.place}:ribbon`); if (at < 0) return;
    for (let c = at; c < at + len; c++) { const o = R.stoneAt(c); if (o && o.at !== at) this.drop(o.at); } for (let k = at + 1; k < at + len; k++) if (R.isKnot(k)) R.knot(k, false); // whatever lay there makes room
    R.stone(at, sign, len); for (const k of [at, at + len]) if (k > 0 && k < R.n) R.knot(k, true); for (const k of [at, at + len]) if (k > 0 && k < R.n && this.joined(k)) R.knot(k, false); audio.sfx('stamp'); if (at === 4 || at === 5) audio.yes([4, 5].filter((c) => R.stoneAt(c)).length, 2); this.ctx.cam.shake(0.05); this.changed();
  }
  private drop(at: number): void { const R = this.ribbon, s = R.stoneAt(at); if (!s) return; R.stone(s.at, null); }
  /** After every knot and every stone he tries again, first of all the words beside it. */
  private changed(near?: number): void {
    const g = this.g, R = this.ribbon, keep = R.knotList().filter((i) => !this.loose.includes(i)); g.mark('knots', keep.join(',')); g.mark('stones', R.stones.filter((s) => s.on).map((s) => `${s.at}${s.sign}`).join(',')); g.mark('tries', g.num('tries') + 1); g.progress(); this.leaves(this.read(this.pieces));
    if (ribbonSolved(CHICKENS, this.pieces)) { this.run++; this.talking = false; void this.solve(); return; } void this.speak(near);
  }

  /** He takes a breath and says it, piece by piece, as she has cut it. `near`: only the words that end or begin at this gap. */
  private async speak(near?: number): Promise<void> {
    const { ctx, gama, ribbon: R } = this, run = ++this.run, all = this.pieces, l = this.loose, p = near === undefined ? all : all.filter((x) => x.at === near || x.at + x.kana.length === near || (l.length > 1 && l.includes(x.at) && l.includes(x.at + x.kana.length))), stop = () => this.run !== run || ctx.gone; this.idle = 0; this.talking = true;
    this.wear4(); for (const x of p) [...x.kana].forEach((_, i) => { R.lit[x.at + i] = 0; R.limp[x.at + i] = 0; R.lamps[x.at + i].hueTo = 0; R.lamps[x.at + i].litTo = 0.05; R.lamps[x.at + i].say(soundOf(x, i)); });
    const dead = all.filter((x) => !x.what).reduce((a, x) => a + x.kana.length, 0); this.blueTo = this.four ? 0.22 : 0.30 + 0.70 * Math.min(1, dead / 9); gama.settle('stand'); void gama.play('breath', { speed: near === undefined ? 1.7 : 2.6 }); audio.sfx('breathe', { gain: 0.55 }); await ctx.wait(near === undefined ? 0.42 : 0.24); if (stop()) return;
    void gama.play('ribbon', { speed: 0.8 }); gama.wind = 1;
    for (const [n, x] of p.entries()) {
      const cells = [...x.kana], ok = !!x.what, fast = p.length < 3 ? 0.075 : 0.105;
      for (let i = 0; i < cells.length; i++) { const c = x.at + i, l = R.lamps[c]; l.hueTo = ok ? 1 : 0; l.litTo = ok ? 1 : 0.35; l.lit = 1.3; l.vy += 0.9; R.lit[c] = ok ? 1 : 0.25; audio.beat(R.text[c], ok ? 0.75 : 0.5, this.g.pan([this.cloths[c].x, 3, -3])); audio.sfx('say', { who: 'river', gain: 0.35, pitch: -7 + ((c * 5) % 7) }); await ctx.wait(fast); if (stop()) return; }
      if (ok) void this.answers(x); else { for (let i = 0; i < cells.length; i++) { R.limp[x.at + i] = 1; R.lit[x.at + i] = 0; R.lamps[x.at + i].litTo = 0.02; } gama.wind = 0.4; if (cells.length > 4) audio.sfx('wring', { gain: 0.25 }); }
      if (n < p.length - 1) { gama.wind = 1; await ctx.wait(0.16); if (stop()) return; }
    }
    gama.wind = 0; this.talking = false; const mine = ++this.slips;
    if (this.loose.length) { const joke = this.pieces.some((x) => x.what && this.loose.some((k) => x.at === k || x.at + x.kana.length === k) && ['crocodile', 'haniwa', 'door', 'hoop', 'cockle', 'bird'].includes(x.what)); ctx.after(joke ? 3.0 : 0.5, () => { if (this.slips === mine && !ctx.gone) this.slip(); }); }
    if (!R.knotList().length) { void gama.play('faint'); this.poof(); audio.sfx('thud', { gain: 0.6, delay: 0.5, pan: -0.4 }); } else gama.settle(this.four ? 'stand' : 'blue');
  }

  // ═══════════════════════════════════════════════════════════════ 0: the sign at the gate
  private wrong = 0;
  /** Every move of the knot has its number: a joke that is not over yet gives way to the next one. Her hands are free all the time. */
  private turn = 0;
  private async moveKnot(i: number): Promise<void> {
    const S = this.sign, old = S.knotList()[0] ?? 0; if (this.busy) return; if (old === i) { this.grab(i); return; } const { ctx, g } = this, my = ++this.turn; g.progress(); if (old) S.knot(old, false); S.knot(i, true); g.mark('signknot', i); audio.sfx('unhang'); audio.sfx('hang', { delay: 0.12 }); this.read0(i); g.saw('ここで', 'gate');
    for (const l of S.lamps) { l.lit = 1.1; } if (i === GATE_SIGN.right) { await this.dressed(); return; } void this.misread(i, my);
  }
  /** Her finger is on the knot itself: it gives way a little, and the gaps on both sides call. Pulled to another gap and let go there, it is tied there. */
  private grab(i: number): void {
    const { ctx, sign: S } = this; S.bump(i, 1.8); audio.sfx('tok', { pitch: 4, pan: this.g.pan([this.signGaps[i].x, 4, 9]) });
    for (const k of [i - 1, i + 1]) if (k > 0 && k < S.n) ctx.after(0.15, () => { const q = this.signGaps[k]; S.bump(k, 0.7); ctx.app.ripple(q.x, q.y, q.z + 0.1, 0.55); });
    if (!ctx.app.input.down) return;
    const up = (e: PointerEvent): void => { window.removeEventListener('pointerup', up, true); if (ctx.gone) return; const id = ctx.items.pick(e.clientX, e.clientY, ctx.cam, ctx.app.input.touch)?.id ?? ''; if (id.startsWith('sign:')) { const k = Number(id.slice(5)); if (k !== i) void this.moveKnot(k); } }; window.addEventListener('pointerup', up, true);
  }
  /** They read it again, and do what it says now. */
  private async misread(i: number, my: number): Promise<void> {
    const { ctx } = this, all: Actor[] = [this.ka, this.e, this.ru, this.kachi], t = this.small.tash, over = (): boolean => this.turn !== my || ctx.gone; for (const a of all) a.lookAt(null); t.position.set(0, 0.435, 0.285); t.rotation.z = 0; await ctx.wait(0.35); if (over()) return; audio.sfx('no', { gain: 0.6 }); this.wrong++;
    if (i === GATE_SIGN.hangs) { void this.says.kachi.say('ga.kimono', { now: true }); for (const a of all) void (a as Kachi).play('nod'); await ctx.wait(1.6); }
    else if (i === 6) { void this.says.kachi.say({ text: 'ものを ぬいで ください', romaji: 'mono o nuide kudasai' }, { now: true }); await ctx.wait(0.8); if (over()) return; for (const a of all) void (a as Kachi).play('scratch'); audio.sfx('peel', { gain: 0.7 }); await ctx.tween(0.7, (k) => { if (over()) return; t.position.set(0.16 * k, 0.435 - 0.40 * k * k, 0.285 + 0.25 * k); t.rotation.z = k * 2.4; }, ease.linear); await ctx.wait(1.2); if (over()) return; void this.e.play('gasp'); await ctx.tween(0.35, (k) => { if (over()) return; t.position.set(0.16 * (1 - k), 0.035 + 0.40 * k, 0.535 - 0.25 * k); t.rotation.z = 2.4 * (1 - k); }); audio.sfx('slap', { gain: 0.5 }); }
    else { for (const a of all) { a.lookAt(all[(all.indexOf(a) + 1) % 4]); void (a as Kachi).play('shiver'); } audio.sfx('wring', { gain: 0.3 }); await ctx.wait(1.3); if (over()) return; for (const a of all) a.lookAt(null); }
    if (!over() && (this.wrong === 1 || this.wrong % 3 === 0)) void this.shout(true);
  }
  /** は is "wa" when it is a little word by itself, "ha" inside a word. */
  private read0(i: number): void { this.sign.lamps[3].say(i === 4 ? 'wa' : 'ha'); }
  /** Somebody behind the wall. All in one breath, or just the one word that matters to him. */
  private async shout(short = false): Promise<void> { if (this.state !== 0) return; audio.sfx('thud', { gain: 0.3 }); await this.says.gama.say(short ? { text: 'はきもの！', romaji: 'hakimono!' } : { text: GATE_SIGN.text, romaji: 'kokodehakimonoonuidekudasai' }); }
  /** Here, please take off your *shoes*. They look down, they are dressed, and the gate opens. */
  private async dressed(): Promise<void> {
    const { ctx, g, sign: S, wear } = this, all: Actor[] = [this.ka, this.e, this.ru, this.kachi]; this.busy = true; this.turn++; this.small.tash.position.set(0, 0.435, 0.285); this.small.tash.rotation.z = 0; for (const a of all) a.lookAt(null);
    await ctx.cutscene(async () => {
      audio.yes(); for (const [i, l] of S.lamps.entries()) ctx.after(i * 0.04, () => { l.hueTo = 1; l.litTo = 1; l.vy += 1; audio.beat(S.text[i], 0.6, this.g.pan([-11 + i, 4, 9])); }); S.lit.fill(1); void this.says.kachi.say('ga.shoes', { now: true }); await ctx.wait(0.7);
      for (const a of all) { void (a as Kachi).play('look'); a.lookAt([a.pos.x, G - 1, a.pos.z + 0.6]); } await ctx.wait(0.5); for (const a of all) void (a as Kachi).play('surprise'); await ctx.wait(0.35);
      for (const [i, k] of (['ka', 'e', 'ru', 'kachi'] as const).entries()) ctx.after(i * 0.1, () => { const a = this.guests[k]; fx?.puff([a.pos.x, a.pos.y + 0.7, a.pos.z + 0.3], { size: 1.1 }); wear.towels(k, false); wear.kimono(k, true); a.lookAt(null); }); ctx.after(0.2, () => { wear.onRack.visible = false; }); await ctx.wait(0.5);
      audio.sfx('step', { on: 'wood' }); wear.tidy(); void ctx.name('はきもの', [this.signGaps[3].x, 2.4, 10], { seconds: 2.6, reach: 24 }); g.confirm('はきもの', 'gate', { at: [this.signGaps[5].x, 6.0, 9.8] }); audio.cue('word');
      await ctx.wait(0.15);
    }, { skip: true });
    this.ajar(); this.open = 0; audio.cue('solved'); audio.sfx('gate', { gain: 0.6 }); void ctx.tween(1.1, (k) => { if (!this.inside) this.open = k; }); for (const a of all) void (a as Kachi).play('bow'); g.mark('dressed'); this.busy = false; g.progress();
  }
  /** The gate stands open, they are dressed, and somebody only has to go in. */
  private ajar(): void { const { wear } = this; this.open = 1; for (const l of this.sign.lamps) l.litTo = 1; for (const k of ['ka', 'e', 'ru', 'kachi'] as const) { wear.towels(k, false); wear.kimono(k, true); } wear.onRack.visible = false; wear.tidy(true); this.walk('street', 'gate'); }
  private set open(k: number) { this.garden.leaves[0].rotation.y = 1.75 * k; this.garden.leaves[1].rotation.y = -1.75 * k; }
  /** She goes in, in her socks. The wall folds away like the page of a picture book, and behind it he is in the middle of his sentence. */
  private async enter(): Promise<void> {
    const { ctx, g, her, wear, gama, ribbon: R } = this; if (this.busy) return; this.busy = true; const x = AT.gate[0]; g.mark('gate'); this.walk('street', 'gate', 'front', 'left', 'right');
    await ctx.cutscene(async () => {
      this.open = 1; if (her.pos.z > 10) { void her.play('boot', { speed: 1.5 } as never); await ctx.wait(0.55); } const s = this.garden.shelf[5]; wear.boots.position.set(s[0], s[1], s[2]); wear.boots.visible = true; audio.sfx('step', { on: 'wood', gain: 0.5 });
      void her.walkTo([x, 7.2], { speed: 3.0 }).then(() => her.walkTo([-2.3, 5.9], { speed: 2.4 })); this.seats(false); gama.place(AT.gama, 0.55); void ctx.cam.play('main', 2.6); await ctx.wait(0.25); audio.sfx('page', { gain: 0.8 }); void ctx.mood.to(INSIDE, 1.4); ctx.after(0.7, () => { void gama.play('breath', { speed: 1.4 }); audio.sfx('breathe'); gama.wind = 1; }); await ctx.tween(1.15, (k) => { this.fold = k; for (const q of this.within) q.opacity(k); }, ease.in ?? ease.soft); audio.sfx('flutter');
      this.indoors(); this.mouthAt.set(gama.pos.x + 0.6, gama.pos.y + 1.5, gama.pos.z); gama.settle('stand'); await this.oneBreath(2.1); void R;
    }, { skip: true });
    this.fold = 1; this.indoors(); ctx.mood.set({ ...NIGHT, paper: MISTY }); this.gama.place(AT.gama, 0.55); if (her.pos.z > 7.6) her.place([-2.3, G, 5.9], 2.6); g.mark('hung'); await this.run1();
  }
  /** Everything in one breath: thirteen cloths out of one mouth, and he turns blue. */
  private async oneBreath(seconds: number): Promise<void> {
    const { ctx, gama, ribbon: R } = this; void gama.play('ribbon', { speed: 0.5 }); v.set(gama.pos.x + 0.45, gama.pos.y + 0.75, gama.pos.z + 0.4); R.hidden = false; const out = R.emerge(v, seconds); for (let i = 0; i < R.n; i++) ctx.after(0.12 + i * (seconds / 15), () => { audio.beat(R.text[i], 0.8, this.g.pan([-6 + i, 3, -3])); audio.sfx('leaf', { gain: 0.3, pitch: i * 0.7 }); const l = R.lamps[i]; l.lit = 1.4; l.litTo = 0.3; }); void ctx.tween(seconds + 0.2, (k) => { this.blue.value = k; this.blueTo = 1; }, ease.linear); await out;
    audio.sfx('thud', { delay: 0.55, pan: -0.4 }); gama.wind = 0; void gama.play('faint'); this.poof(); await ctx.wait(0.25);
  }
  private walk(...on: string[]): void { for (const k in this.areas) { const w = on.includes(k); if (this.areas[k].on !== w) this.areas[k].on = w; } }
  /** The street is behind us. */
  /** The signs of the garden. From the street its stones stand in the mist, and a sign without a stone would hang in the air. */
  private readonly within: { opacity(k: number): void }[] = [];
  private indoors(): void { this.inside = true; for (const q of this.within) q.opacity(1); this.readAt.set(7.75, G + 2.2, 6.75); const q = this.garden; q.front.visible = q.leaves[0].visible = q.leaves[1].visible = false; this.sign.hidden = true; this.plums.show(false); for (const l of q.gateLights) l.power = 0; for (const s of this.wear.sandals) s.visible = false; this.wear.boots.visible = this.wear.onRack.visible = false; this.walk('front', 'left', 'right'); }
  /** Where the guests sit and watch. */
  private seats(now: boolean): void { const s: readonly (readonly [Actor, V3, number])[] = [[this.ka, [-7.75, G, 5.55], 2.5], [this.e, [-6.65, G, 6.0], 2.7], [this.ru, [-5.75, G, 6.25], 2.85], [this.kachi, [7.75, G, 6.75], -2.75], [this.god, [6.75, G, 7.15], -2.6]]; for (const [i, [a, p, yaw]] of s.entries()) { if (now) { a.stop(); a.place(p, yaw); } else { a.place([AT.gate[0] + (i % 2 ? 0.4 : -0.4), G, 7.9 + i * 0.5], Math.PI); void a.walkTo(p, { free: true, speed: 3.2, face: yaw }); } } }

  // ═══════════════════════════════════════════════════════════════ 1: one breath
  private async run1(): Promise<void> {
    const { ctx, g, gama, ribbon: R } = this; this.busy = true; this.mouthAt.set(gama.pos.x + 0.6, gama.pos.y + 1.5, gama.pos.z); gama.settle('stand');
    if (!g.is('hung')) { await ctx.cutscene(async () => { gama.wind = 1; await this.oneBreath(2.5); }, { skip: true }); g.mark('hung'); }
    R.hidden = false; this.blueTo = 1; this.busy = false; this.idle = 4; g.progress(); if (!g.num('tries')) { void g.tell('s24.arrive'); this.funny(); }
    this.loose = R.knotList().filter((i) => !this.held4(i) && !this.joined(i) && i !== 11 && !(i === 3 && R.isKnot(2) && R.isKnot(4)) && !R.stones.some((s) => s.on && (s.at === i || s.at + s.len === i))); if (this.loose.length) ctx.after(1.2, () => this.slip()); // (an older version let every knot stay)
    if (g.num('tries') === 0) g.show('cut', { to: [this.gaps[2].x, this.gaps[2].y, this.gaps[2].z], until: () => g.num('tries') > 0 || this.state !== 1, after: 2 }); else { this.wear4(); void this.speak(); }
  }
  /** The first garden: colour, night, and the moon behind torn clouds. */
  private async bloom(from: V3): Promise<void> {
    const { ctx, sky, water } = this; audio.cue('colour'); audio.sfx('flood'); audio.loop('insects', 0.30, 4); this.learn('にわ', [this.cloths[0].x + 0.6, 6.4, -3]); void ctx.name('にわ', from, { seconds: 3.4, reach: 46 }); void ctx.tween(2.4, (k) => { water.speed = k; }); void ctx.mood.to({ dusk: 0.7, paper: WHITE }, 4.2); void ctx.tween(4.2, (k) => { sky.night = k; }, ease.linear); void ctx.wait(1.6).then(() => ctx.tween(4.5, (k) => { sky.moon = Math.max(sky.moon, k); water.moon = Math.max(water.moon, k * k); }, ease.linear)); void this.her.play('delight'); await ctx.wait(0.4);
  }

  // ═══════════════════════════════════════════════════════════════ 2: his first full breath
  private async solve(): Promise<void> {
    const { ctx, g, gama, ribbon: R, her } = this; if (this.busy) return; this.busy = true; this.loose = []; g.mark('solved'); game.hold(null); const slow = this.pieces;
    await ctx.cutscene(async () => {
      audio.hush(0, 0.6); this.blueTo = 0.95; void ctx.cam.play('gama', 1.5); gama.settle('stand'); gama.lookAt(null); for (const l of R.lamps) l.litTo = 0.12; R.lit.fill(0); await ctx.wait(0.3);
      // everything is drawn in with it
      audio.sfx('breathe', { gain: 1, pitch: -4 }); void gama.play('breath', { speed: 0.8 }); await ctx.tween(1.3, (k) => { gama.wind = k; R.gust = Math.sin(k * Math.PI) * 0.55; this.lamps.gust = R.gust; }, ease.linear); R.gust = this.lamps.gust = 0; await ctx.wait(0.2);
      audio.hush(1, 1.2); void ctx.cam.play('main', 3.2); void gama.play('ribbon', { speed: 0.27 }); { const b0 = this.blue.value; void ctx.tween(3.4, (k) => { this.blue.value = this.blueTo = b0 * (1 - k); }); } // the colour leaves him while he speaks
      void her.walkTo([AT.quay[0], AT.quay[2]], { speed: 3.6, face: [AT.nest2[0], 0, AT.nest2[2]] });
      for (const x of slow) { const cells = [...x.kana]; for (let i = 0; i < cells.length; i++) { const c = x.at + i, l = R.lamps[c]; l.hueTo = 1; l.litTo = 1; l.lit = 1.5; l.vy += 1.2; R.lit[c] = 1; R.limp[c] = 0; audio.beat(R.text[c], 1, g.pan([this.cloths[c].x, 3, -3])); audio.beat(R.text[c], 0.5, 0, 0.02); await ctx.wait(0.14); } audio.cue('word'); await ctx.wait(0.14); }
      gama.wind = 0; audio.cue('solved');
      const h = this.hens; for (const [w, p] of [['にわ', [0, 1, 0]], ['にわとり', [AT.nest1[0], 1, AT.nest1[2]]], ['とり', [AT.stoneWa[0], 1, AT.stoneWa[2]]]] as const) void ctx.name(w, p as unknown as V3, { seconds: 2.2, reach: 22 });
      this.wakes(true); this.now.there = true; h[0].visible = true; h[1].place([AT.nest2[0], G + 0.28, AT.nest2[2]], -0.35); h[1].visible = true; fx?.feathers([AT.nest2[0], G + 1.2, AT.nest2[2]], { n: 12 }); fx?.gold([AT.nest2[0], G + 1.5, AT.nest2[2]], { n: 9 }); audio.sfx('crow', { gain: 0.6, pitch: 3 }); void h[0].play('startle'); void h[1].play('flap'); void ctx.cam.play('nests', 1.6); await ctx.wait(1.0); h[0].lookAt(h[1]); h[1].lookAt(h[0]); for (const f of [this.ka, this.e, this.ru]) f.settle('cheer'); audio.sfx('laugh', { gain: 0.5 }); void h[0].play('bow'); void h[1].play('bow'); await ctx.wait(0.3); void ctx.cam.play('out', 2.2);
    }, { skip: true });
    audio.hush(1, 0.5); this.blueTo = 0; for (const w of WORDS) if (!ctx.named(w) && !['わに', 'はにわ'].includes(w)) void ctx.name(w, [2, 1, -2], { seconds: 1.5, reach: 20 }); for (const w of ['庭', '羽', '鳥', '二羽', 'にわとり', 'いる', 'とり']) this.learn(w, [0, 5, -3], true); for (const k of ['sung', 'laid', 'chased']) g.mark(k); this.small.on.tray = this.small.on.tray2 = false; this.busy = false; g.progress();
    void this.party(); await this.liesDown();
  }

  // ═══════════════════════════════════════════════════════════════ 4: signs like stepping stones in a river of sounds
  /** The evening wind takes the sentence and lays it on the water, from the shore to the raft. */
  private async liesDown(): Promise<void> {
    const { ctx, g, ribbon: R, garden } = this; audio.sfx('whoosh', { gain: 0.6 }); void ctx.mood.to({ wind: 0.85 }, 0.8); await ctx.tween(1.5, (k) => { R.lie(k, AFLOAT); R.gust = 0.5 * Math.sin(k * Math.PI); }, ease.soft); if (ctx.gone) return; R.gust = 0; void ctx.mood.to({ wind: NIGHT.wind }, 3); for (let i = 0; i < 6; i++) this.water.ring(9.5 + i * 2, 1.4 - i * 0.8, 0.8); audio.sfx('pool', { gain: 0.6 }); void ctx.tween(1.5, (k) => { garden.gravel.fresh = k; }, ease.linear); g.mark('afloat'); g.progress();
    for (const [i, s, n] of STEPS) if (!R.stoneAt(i)) { R.stone(i, s, n); audio.sfx('stamp', { gain: 0.6 }); await ctx.wait(0.16); }
  }
  private going = false;
  /** What goes on behind her while she can already go: he has air, the hens lay eggs, one, and then another; and then they smell a fox. */
  private async party(): Promise<void> {
    const { ctx, g, gama, hens, her } = this, gone = (): boolean => this.going || ctx.gone; gama.lookAt(her); void gama.play('relief'); g.keep('breath'); await ctx.wait(1.1); if (gone()) return; void this.says.gama.say('ga.thanks', { now: true }); void gama.play('bow'); void g.tell('s24.breathe');
    await ctx.wait(1.5); if (gone()) return; for (const f of [this.ka, this.e, this.ru]) f.settle('stand'); for (const h of hens) { h.lookAt(null); void h.play('lay'); } gama.lookAt(null); gama.nav = null; void gama.walkTo([3.15, G, -1.75], { free: true, speed: 2.1, face: 1.05 }).then(() => { this.mouthAt.set(gama.pos.x + 0.2, gama.pos.y + 1.7, gama.pos.z); if (!gone()) void this.says.gama.say('ga.eggs', { now: true }); });
    await ctx.wait(0.9); this.counted = 1; for (const [k, i] of [1, 4, 2].entries()) { this.egg(i); audio.sfx('pop', { pitch: 5 + k * 2 }); await ctx.wait(0.4); } await ctx.wait(1.4); if (!gone() && !g.fox.here) await this.chase();
  }
  private egg(i: number): void { const e = this.small.eggs[i], n = i < 3 ? AT.nest1 : AT.nest2, k = i % 3; e.position.set(n[0] + (k - 1) * 0.27, n[1] + 0.33 + (k === 1 ? 0.03 : 0), n[2] + 0.42 - (k === 1 ? 0.10 : 0)); e.rotation.set(0.35, k, 0.3 * (k - 1)); e.visible = true; }
  /** An egg goes to whoever counts. */
  private fly(i: number): void { const e = this.small.eggs[i], a = e.position.clone(), g = this.gama; audio.sfx('pop', { pitch: 4, gain: 0.6 }); void this.ctx.tween(0.7, (k) => { e.position.set(a.x + (g.pos.x + 0.1 - a.x) * k, a.y + (g.pos.y + 1.15 - a.y) * k + Math.sin(k * Math.PI) * 0.9, a.z + (g.pos.z + 0.3 - a.z) * k); e.rotation.x = k * 5; }, ease.linear).then(() => { e.visible = false; }); }
  private async count(i: number): Promise<void> { const n = this.counted++, w = [['ひとつ', 'hitotsu'], ['ふたつ', 'futatsu'], ['みっつ', 'mittsu'], ['よっつ', 'yottsu']][Math.min(3, n - 1)]; this.fly(i); void this.gama.play('nod'); await Promise.race([this.says.gama.say({ text: w[0], romaji: w[1] }, { now: true }), this.ctx.wait(1.0)]); }
  /** They have found the fox. Once round the nests, and then where no hen goes: over the words, to the raft. It shows the way. */
  private async chase(): Promise<void> {
    const { ctx, g, her, hens, ribbon: R } = this, fox = g.fox, p = her.pos, gone = (): boolean => this.going || ctx.gone; for (const h of hens) { h.lookAt(her); void h.play('tilt'); } audio.sfx('crow', { gain: 0.3, pitch: 8 }); her.nose = 1; await ctx.wait(0.8); if (gone()) return;
    for (const [i, h] of hens.entries()) { h.pos.y = G; h.lookAt(null); void h.walkTo([p.x + (i ? 1.0 : -0.9), G, p.z - 0.9], { free: true, speed: 5, face: 0.2 }); } await ctx.wait(1.1); if (gone()) return; audio.sfx('foxhop'); her.nose = 0; fox.show([p.x - 0.4, G, p.z - 0.4], -1.2); void fox.body.play('leap'); audio.sfx('fox'); void this.gama.play('surprise'); this.funny(); ctx.after(1.1, () => { g.keep('chase'); });
    const way: readonly (readonly [number, number])[] = [[7.6, 2.9], [5.0, 0.9], [6.3, -0.8], [8.8, 0.2], [9.2, 1.7]], goes = async (a: Actor, d: number, n: number): Promise<void> => { await ctx.wait(d); for (const [x, z] of way.slice(0, n)) { if (gone()) return; await a.walkTo([x + (a === hens[1] ? 0.5 : 0), G, z], { free: true, speed: 7.0 }); } }, beat = ctx.every(0.36, () => { const h = hens[0].pos; fx?.feathers([h.x, G + 0.9, h.z], { n: 2 }); audio.sfx('wings', { gain: 0.25, pan: g.pan([h.x, 1, h.z]) }); });
    await ctx.wait(0.3); void goes(hens[0], 0.25, 5); void goes(hens[1], 0.45, 4); await goes(fox.body, 0, 5);
    if (!gone() && g.is('afloat')) { for (const [i, n] of [[0, 2], [2, 1], [4, 1], [5, 1], [6, 2], [8, 2], [10, 1], [12, 1]] as const) { R.mid(i, n, v); await this.hop(fox.body, new Vector3(v.x, 0.17, v.z), 0.20, 0.45); R.bump(i + 1, -1.2); this.water.ring(v.x, v.z + 0.1, 0.7); audio.sfx('foxhop', { gain: 0.35, pitch: i }); if (gone()) break; } if (!gone()) { await this.hop(fox.body, new Vector3(AT.raft[0] - 1.1, AT.raft[1] + 0.12, AT.raft[2] + 0.5), 0.35, 0.6); fox.body.yaw = Math.atan2(p.x - AT.raft[0], p.z - AT.raft[2]); fox.settle('sit'); void fox.do('joy'); } }
    beat(); for (const h of hens) void h.play('flap'); await ctx.wait(1.4); if (gone()) return; for (const [i, h] of hens.entries()) { h.stop(); void h.walkTo(i ? [AT.nest2[0] - 0.6, G, AT.nest2[2] + 1.5] : [AT.nest1[0] - 0.4, G, AT.nest1[2] + 1.7], { free: true, speed: 1.6, face: 0.4 - i * 0.8 }); }
  }
  /** She walks over what he has said: every word carries her. */
  private async leave(): Promise<void> {
    const { ctx, her, ribbon: R, g } = this; if (this.busy) return; this.busy = this.going = true; ctx.app.rooted = true; void ctx.cam.play('out', 1.6); her.nav = null;
    await ctx.cutscene(async () => {
      for (const [i, n] of [[0, 2], [2, 1], [4, 1], [5, 1], [6, 2], [8, 2], [10, 1], [12, 1]] as const) { R.mid(i, n, v); w3.set(v.x, 0.17, v.z); await this.hop(her, w3, 0.25, 0.42); R.bump(i + 1, -1.4); this.water.ring(v.x, v.z + 0.1, 0.9); audio.sfx('step', { on: R.stoneAt(i) ? 'stone' : 'water' }); audio.beat(R.text[i], 0.8, 0); await ctx.wait(0.02); }
      w3.set(AT.raft[0] - 1.3, AT.raft[1] + 0.1, AT.raft[2] + 0.4); await this.hop(her, w3, 0.45, 0.6); audio.sfx('step', { on: 'wood' }); if (g.fox.here) g.fox.bag();
    }, { skip: true });
    ctx.app.rooted = false; await this.g.next();
  }
  private hop(a: Actor, to: Vector3, sec: number, up: number): Promise<void> { const x = a.pos.x, y = a.pos.y, z = a.pos.z, X = to.x, Y = to.y, Z = to.z; a.yaw = Math.atan2(X - x, Z - z); return this.ctx.tween(sec, (k) => { a.pos.set(x + (X - x) * k, y + (Y - y) * k + Math.sin(k * Math.PI) * up, z + (Z - z) * k); }, ease.linear); }
  private leap(a: Actor, to: V3, sec: number, up: number, done: () => void): void { const s = this.now; w3.set(...to); void this.hop(a, new Vector3(...to), sec, up).then(() => { if (s.clay) done(); }); }
  /** 口 + 鳥 = 鳴: for one second it is morning. */
  private async crow(): Promise<void> { const { ctx, g } = this, h = this.hens[1]; if (h.visible) void h.play('call'); audio.sfx('crow'); void this.says.cock.say('ga.cock', { now: true }); void ctx.mood.to({ light: '#ffb08a', shade: '#8a5a86' }, 0.5); await ctx.wait(1.3); void ctx.mood.to({ light: NIGHT.light, shade: NIGHT.shade }, 1.2); g.confirm('鳴', 'ribbon', { at: [2, 5, -2] }); }

  // ═══════════════════════════════════════════════════════════════ help
  /** What is still missing on the ribbon, one thing at a time. */
  private next(): { do: 'knot' | 'stone'; at: number; sign?: string } | null {
    const R = this.ribbon; for (const i of [2, 6, 10, 4]) if (!R.isKnot(i) && !this.joined(i)) return { do: 'knot', at: i }; if (R.stoneAt(4)?.sign !== '二') return { do: 'stone', at: 4, sign: '二' }; if (R.stoneAt(5)?.sign !== '羽') return { do: 'stone', at: 5, sign: '羽' }; return null;
  }
  private help(): void {
    const { g } = this, at = (p: V3): V3 => [p[0], p[1] + 0.8, p[2]], gap = (i: number) => ({ pos: this.gaps[i] }), sg = (i: number) => ({ pos: this.signGaps[i] }), num = (of: number, done: () => number): object => ({ count: () => ({ of, done: done() }) });
    g.names({ 'goal.2-4.a': () => sg(this.sign.knotList()[0] ?? 4), 'goal.2-4.b': () => ({ pos: this.cloths[6] }) }); // the knot, not the feet; the sentence, not the stones that help with it
    g.hint({ id: 'gate', open: () => this.state === 0 && !this.busy && !g.is('dressed'), look: () => ({ at: [AT.guests.e[0], G + 0.2, AT.guests.e[2] + 0.4], thing: 'feet of the three frogs' }), think: () => ({ a: sg(this.sign.knotList()[0] ?? 4), aName: 'knot in the sign', b: sg(3), bName: 'gap beside it' }), show: () => this.moveKnot(3), about: { verb: 'cut', needs: ['は', 'きもの', 'はきもの'], kanji: null, funny: 'towels, sandals, a moustache' } as never });
    g.hint({ id: 'enter', open: () => this.state === 0 && !this.busy && g.is('dressed'), look: () => ({ at: [AT.gate[0], G + 1.2, AT.gate[2] + 0.4], thing: 'open gate' }), show: () => this.enter(), about: { verb: 'walk in', needs: 'nothing' } as never });
    const what = () => { const n = this.next()?.at ?? 2; if (n === 2) return { look: at(AT.stoneNiwa), thing: 'stone at the gate', b: gap(2), bName: 'second cloth of the ribbon' }; if (n === 4) return { look: at([this.clay.up ? this.clay.pos.x : AT.nest2[0], G, AT.nest2[2]]), thing: 'big lantern', b: gap(4), bName: 'fourth cloth' }; return { look: this.garden.board, thing: 'board over the henhouse', b: gap(n), bName: 'end of the ribbon' }; };
    g.hint({ id: 'ribbon', open: () => this.state === 1 && !this.busy && !this.four, ...num(4, () => this.holds), look: () => { const w = what(); return { at: w.look, thing: w.thing }; }, think: () => { const w = what(); return { a: w.look, aName: w.thing, b: w.b, bName: w.bName }; }, show: async () => { const n = this.next(); if (n?.do === 'knot') await this.cut(n.at); }, about: { verb: 'cut', needs: ['にわ', 'には', 'にわとり', 'は = wa'], kanji: 'none: the ear and the lamps', funny: 'a crocodile, a clay man, a door, a shell' } as never });
    g.hint({ id: 'two', open: () => this.state === 1 && !this.busy && this.four, ...num(2, () => [4, 5].filter((c) => this.ribbon.stoneAt(c)).length), look: () => { const n = this.next(), wa = n?.sign === '羽'; return n?.sign && g.has(n.sign) ? { at: { pos: this.cloths[n.at] }, thing: wa ? 'second sign of the second niwa' : 'first sign of the second niwa' } : { at: at(wa ? AT.stoneWa : AT.nest2), thing: wa ? 'tall stone at the fence' : 'second nest' }; }, think: () => { const n = this.next(); return n?.sign && g.has(n.sign) ? null : { a: at(AT.nest2), aName: 'second nest', b: { pos: this.cloths[n?.at ?? 4] }, bName: 'middle of the ribbon' }; }, sign: () => this.next()?.sign ?? null, show: async () => { const n = this.next(); if (n?.do !== 'stone') return; if (!g.has(n.sign!)) g.take(n.sign!, at(n.sign === '羽' ? AT.stoneWa : AT.nest2)); await this.lay(n.at, n.sign!); }, about: { verb: 'lay a leaf on a sound', needs: ['二', '羽'], kanji: '二 羽: the sound cannot say which niwa it is, the picture can', funny: 'a second garden on a tray' } as never });
    g.hint({ id: 'way', open: () => this.state === 4 && !this.busy && g.is('afloat'), look: () => ({ at: [AFLOAT[0][0] + 1, 0.4, AFLOAT[0][2]], thing: 'first word on the water' }), show: () => this.leave(), about: { verb: 'walk', needs: 'nothing: it is the way out' } });
  }

  // ═══════════════════════════════════════════════════════════════ where we are
  get state(): number { const g = this.g; if (!g.is('gate')) return 0; if (!g.is('solved')) return 1; if (!g.is('sung')) return 2; if (!g.is('chased')) return 3; return 4; }
  place(n: number): void {
    const { ctx, sky, water, sign: S, ribbon: R, g, wear, gama } = this; ctx.mood.set(n === 0 ? { ...NIGHT, ...STREET } : NIGHT); audio.hush(1, 0.1);
    const k0 = g.num('signknot') || GATE_SIGN.hangs; for (const i of S.knotList()) S.knot(i, false); S.knot(n > 0 ? 3 : k0, true); this.read0(n > 0 ? 3 : k0); for (const l of S.lamps) { l.hueTo = 0; l.litTo = 0.35; }
    for (const i of R.knotList()) R.knot(i, false); for (const s of R.stones) s.on = false; R.hidden = !(n > 1 || g.is('hung'));
    const saved = String(ctx.flags.get(`${ctx.id}.knots`) ?? ''), st = String(ctx.flags.get(`${ctx.id}.stones`) ?? ''); if (n >= 1) { for (const q of saved.split(',').filter(Boolean)) R.knot(Number(q), true); for (const q of st.split(',').filter(Boolean)) { const m = /^(\d+)(.)$/.exec(q); if (m) R.stone(Number(m[1]), m[2], STONE_KANA[m[2]]?.length ?? 1); } }
    this.open = n > 0 ? 1 : 0; this.fold = n > 0 ? 1 : 0; for (const [i, k] of (['ka', 'e', 'ru', 'kachi'] as const).entries()) { wear.towels(k, n === 0); wear.kimono(k, n > 0); const p = AT.guests[k]; wear.sandal(i, [p[0], p[1] + 0.02, p[2] + 0.05], this.garden.shelf[i < 3 ? i : 3]); } wear.sandal(4, [AT.guests.god[0], G + 0.02, AT.guests.god[2] + 0.05], this.garden.shelf[4]);
    const night = ctx.named('にわ'); ctx.mood.pin({ dusk: night ? 0.7 : 0, paper: night ? WHITE : MISTY }); sky.night = night ? 1 : 0; sky.moon = water.moon = night ? 1 : 0; water.speed = night ? 1 : 0; for (const h of this.hens) h.timeScale = 0.0001; this.bird.timeScale = 0.0001;
    if (n === 0) { this.inside = false; for (const q of this.within) q.opacity(0); this.mouthAt.set(-8.0, 6.35, 9.6); this.readAt.set(-0.3, 6.35, 9.6); this.plums.restore(); for (const l of this.garden.gateLights) l.power = 1; this.walk('street'); ctx.cam.cut('gate'); this.gama.place([-1.9, G, 7.4], Math.PI); } else { this.indoors(); this.seats(true); ctx.cam.cut(n === 4 ? 'out' : 'main'); gama.place(AT.gama, 0.55); this.mouthAt.set(gama.pos.x + 0.6, gama.pos.y + 1.5, gama.pos.z); if (this.her.pos.z > 8) this.her.place([-2.3, G, 5.9], 2.6); }
    this.blue.value = n === 1 ? 1 : 0; this.blueTo = this.blue.value;
    if (n >= 1) { const p = this.pieces; this.now = { ...NOTHING }; if (n > 1) { for (const x of p) void this.answers(x, true); this.now.there = true; this.wakes(true); for (const c of [CH_LIGHT, CH_CROC, CH_CLAY, CH_BIRD, CH_HEN]) ctx.reveal.set(c, 1); const [a, b] = this.hens; a.place([AT.nest1[0], G + 0.28, AT.nest1[2]], 0.35); b.place([AT.nest2[0], G + 0.28, AT.nest2[2]], -0.35); a.visible = b.visible = true; R.lit.fill(1); for (const l of R.lamps) { l.hueTo = 1; l.litTo = 1; } } }
    if (n === 4) { if (g.is('afloat')) { R.lie(1, AFLOAT); this.garden.gravel.fresh = 1; for (const [i, q, l] of STEPS) if (R.stoneAt(i)?.sign !== q) R.stone(i, q, l); } this.small.on.tray = this.small.on.tray2 = false; for (const i of [1, 4]) this.egg(i); gama.place([3.15, G, -1.75], 1.05); gama.nav = null; this.mouthAt.set(gama.pos.x + 0.2, gama.pos.y + 1.7, gama.pos.z); for (const [i, h] of this.hens.entries()) h.place(i ? [AT.nest2[0] - 0.6, G, AT.nest2[2] + 1.5] : [AT.nest1[0] - 0.4, G, AT.nest1[2] + 1.7], 0.2); }
    this.small.snap(); S.settle(); R.settle(); this.lamps.jump();
  }
  async start(): Promise<void> {
    if (this.state === 3) for (const k of ['laid', 'chased']) this.g.mark(k); /* (older versions had two films here) */ const n = this.state, { ctx, g } = this; this.busy = true; this.place(n); audio.loop('river', 0.16); audio.loop('insects', ctx.named('にわ') ? 0.30 : 0.05); ctx.own({ dispose: () => { audio.loop('river', 0); audio.loop('insects', 0); audio.hush(1, 0.1); } }); /* a garden at night, water all round it; before it has its name there is hardly a sound */ this.her.nose = 0.6; await ctx.opened;
    if (n === 0 && g.num('signknot') === GATE_SIGN.right) { if (g.is('dressed')) { this.ajar(); this.busy = false; } else await this.dressed(); return; } // the page was closed while they were getting dressed
    if (n === 0) {
      this.busy = false; for (const a of [this.ka, this.e, this.ru, this.kachi]) void (a as Kachi).play('shiver'); { const p = this.signGaps[3]; g.show('cut', { to: [p.x, p.y, p.z], until: () => this.state !== 0 || g.num('signknot') > 0, after: 2.5 }); }
      if (!g.is('called')) { await ctx.wait(1.2); if (this.state !== 0) return; void this.shout(); await ctx.wait(4.2); if (this.state !== 0) return; if (!this.busy) { void this.says.kachi.say('ga.kimono'); void this.kachi.play('nod'); } g.mark('called'); }
      return;
    }
    if (n === 1) { await this.run1(); return; } if (n === 2) { this.busy = false; await this.solve(); return; } this.busy = false; g.progress(); if (!g.is('afloat')) await this.liesDown();
  }

  // ═══════════════════════════════════════════════════════════════ every frame
  private update(dt: number): void {
    this.dt = dt; this.t += dt; const { sign: S, ribbon: R, garden, ctx } = this; this.blue.value += (this.blueTo - this.blue.value) * (1 - Math.exp(-dt * 1.6));
    if (!this.inside) for (let i = 1; i < S.n; i++) S.gap(i, this.signGaps[i]); for (let i = 1; i < R.n; i++) R.gap(i, this.gaps[i]); for (let i = 0; i < R.n; i++) R.mid(i, 1, this.cloths[i]);
    const h = ctx.app.hover?.id ?? ''; S.hover = h.startsWith('sign:') ? Number(h.slice(5)) : 0; R.hover = h.startsWith('gap:') ? Number(h.slice(4)) : 0; R.wind = S.wind = 0.2;
    { const two = this.state === 1 && !this.busy && this.four; for (let i = 0; i < 2; i++) { const q = this.gapsTwo[i], on = two && !R.stoneAt(4 + i); if (q && q.visible !== on) { q.grow = on ? 0.01 : 0; q.touch(); if (on) void q.growTo(1, 0.5); } } for (const r of this.rubs) { const on = two && !R.stoneAt(r.at) && !this.took.has(r.sign); if (r.sheet.visible !== on) { r.sheet.grow = on ? 0.01 : 0; r.sheet.touch(); if (on) { void r.sheet.growTo(1, 0.5); void r.sheet.push(0.5, 1.6); } } } }
    // the page of the picture book
    if (!this.inside || this.gateOn) { const on = !this.inside, w = garden.front; for (let i = 0; i < 2; i++) { const q = garden.gateFaces[i]; v.set(q[0], q[1], q[2]).applyQuaternion(w.quaternion).add(w.position); if (on && this.fold > 0) { P[0] = v.x; P[1] = v.y; P[2] = v.z; Q[0] = w.quaternion.x; Q[1] = w.quaternion.y; Q[2] = w.quaternion.z; Q[3] = w.quaternion.w; this.signs.place(this.gateNames[i], P, Q, 0.40); } else if (on) { P[0] = v.x; P[1] = v.y; P[2] = v.z; if (!this.gateOn) this.signs.place(this.gateNames[i], P, undefined, 0.40); } if (on !== this.gateOn) this.signs.setOpacity(this.gateNames[i], on ? 1 : 0); } this.gateOn = on; }
    const f = garden.front, k = this.fold; f.rotation.x = k * 1.62; f.position.y = G - k * k * 0.6; if (!this.inside && k > 0) { for (const l of garden.leaves) { l.visible = k < 0.25; } S.hidden = k > 0.2; }
    // a bird on the ribbon
    { const b = this.bird; this.birdK += ((this.birdOn ? 1 : 0) - this.birdK) * (1 - Math.exp(-dt * 3)); const q = this.birdK, c = this.cloths[8]; b.visible = q > 0.02; if (b.visible) { b.pos.set(c.x + 0.2 + (1 - q) * 5, c.y + 0.54 + (1 - q) * 3.4, c.z + 0.02); b.yaw = 0.5; } }
    // the clay man's hole and the crocodile's back go with the gravel
    this.crocs.pos.y = G - 0.10; this.crocs.visible = this.now.croc || this.now.croc2 || this.crocs.awake > 0;
    garden.lantern.rotation.z = Math.sin(this.t * 0.8) * 0.03;
    // he says it again until he can breathe
    if (this.state === 1 && !this.busy && !this.talking) { this.idle += dt; if (this.idle > 15) void this.speak(); }
  }
}
export type { Vector4 };
