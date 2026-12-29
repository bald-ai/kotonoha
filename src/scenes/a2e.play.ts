/**
 * a2e: what happens (docs/acts/detours.md, docs/EXPANSION.md §5.4). Every flag is a save point; start() puts the place as the flags say. One thing at a time, and what comes after
 * the deed goes on while her hands are free.
 *
 *   doll0..7 calm   eight on a line, and one of them has ears        up     a cloud carries her to the door, and a ladder falls down
 *   cool            snow on father's drum                            cat    雷, as small as a cat: ごろごろ
 *   tail hand plug  雷 with a tail is 電. She holds its end. It sits in the socket  on   て + two drops = で
 *   dome            her valley on the table (a2e.dome.ts)            wedding  sun and rain at the same time
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { Courier, Frog } from '../chars';
import { ease } from '../core/ease';
import { MOODS, type MoodSpec } from '../core/mood';
import type { Light } from '../core/fx';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { Voice } from '../game/speech';
import { EMPTY, LEAF } from '../game/sheets';
import type { StrId } from '../game/strings';
import { addDrawing, glyph, type InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import type { V2, V3 } from '../kit/geo';
import { TAIL } from '../lang/kanji';
import { flame } from './a2e.flame';
import { Father, Goro, lump } from './a2e.folk';
import { buildHouse, buildRock, type Words } from './a2e.house';
import { AT, BENCH, DOLLS, FOX, ground, HOUSE, lean, LIMIT, RIGHT_WAY, UNDER, UP, WALK, WORDS, type ShotName } from './a2e.plan';
import { Parade } from './a2e.parade';
import { Sky } from './a2e.sky';
import { Dolls, Drum, hookThing, ladder, Lid, Roof, Tail, tub } from './a2e.things';
import { Weather, type Kind } from './a2e.weather';
import { Dome } from './a2e.dome';
import { Two } from './a2e.two';
import { Glows } from './a2s3.crowd';
import { easy } from './a2s4.things';

/** The storm. Everything is paper and ink, and the rain draws lines across it. The paper is cold and wet; the one warm thing is the fire under the pot. */
export const STORM: MoodSpec = { ...MOODS.rainNight, paper: '#cbd6ee', disc: 0, melt: 0, light: '#8296c2', shade: '#2f3c68', fog: '#59658f', fogNear: 12, fogFar: 90, mist: 0.55, mistTop: 0.4, rain: 0.95, wind: 1, windYaw: -96, sunYaw: 150, sunPitch: 38, cast: 0.45, horizon: 0 };
/** Washed clean. */
const CLEAR: MoodSpec = { ...STORM, paper: MOODS.rainNight.paper, rain: 0, wind: 0.14, dusk: 0.62, light: '#a3b4e2', shade: '#323f7c', fog: '#4c5a94', cast: 0.8, wet: 0.75 };
/** All windows are bright. */
const LIT: MoodSpec = { ...CLEAR, light: '#a9b2dc', shade: '#33407c', fog: '#4c558e', glow: 1.1, wind: 0.08 };

type Step = 'dolls' | 'cloud' | 'drum' | 'cat' | 'tail' | 'plug' | 'sign' | 'toy';
/** How loud the signs of the house are while it is not their turn: in the storm there are only the dolls. */
const HUSH = 0.16;
const v = new Vector3(), w3 = new Vector3();
/** Things in the room, seen from below. */
const HIGH: readonly StrId[] = ['not.2-e.up1', 'not.2-e.up2'];
/** What stands on its own under 雨. The lid is already there. */
const COOK: Record<string, Kind> = { 云: '雲', ヨ: '雪', 下: '雫', 田: '雷' };

export class Play {
  g!: Stage; sky!: Sky; dolls!: Dolls; lid!: Lid; drum!: Drum; tail!: Tail; roof!: Roof; w!: Weather; any!: Weather; cat!: Weather; valley!: Dome; private parade!: Parade; goro!: Goro; lump!: Mesh; frog!: Frog; father!: Father; ladder!: Mesh; hook!: Mesh; ink!: InkGlyphs; glows!: Glows; says!: Record<'far' | 'girl' | 'frog' | 'cat' | 'dad' | 'folk', Voice>;
  busy = true; hands = false; private t = 0; private readonly gl: number[] = []; private readonly bulbs: Light[] = []; private candle!: Light; /** The drum is hot: it glows and breathes until there is snow on it. */ private heatLight!: Light; private hot = 0; /** The fire under the pot throws its light on the yard as long as the storm is there. */ private stoveLight!: Light; private cold = -1; private readonly areas: Record<string, { on: boolean }> = {}; private strips: { on: boolean }[] = []; private readonly cookAt: [number, number] = [AT.cook[0], AT.cook[1]]; private link!: { on: boolean };
  private carrying = false; private grown = 0; private live = 0; private riding = false; private tremble = 1; private stormy = 1; private roomLight = 0; /** 1 = she bends over the valley: the room steps back. */ dim = 0; /** 1 = she has switched the big lantern off. */ private dark = 0; private wire = 0; private rung = 0; private readonly far4: number[] = []; private readonly near4: number[] = []; private readonly paper4: number[] = []; private farK = 0; private nearK = 0; private papK = 0; private fire = 0.6;
  private readonly drops: { m: Mesh; v: number }[] = []; private readonly plugAt = new Vector3(AT.hook[0], AT.hook[1] + 0.1, AT.hook[2]); private readonly rest: V3 = [3.55, UP + 0.12, 0.78];
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as Courier; }
  is(k: string): boolean { return this.g.is(k); }
  get step(): Step { const i = (k: string) => this.is(k); return i('on') ? 'toy' : i('plug') ? 'sign' : i('tail') ? 'plug' : i('cat') ? 'tail' : i('cool') ? 'cat' : i('up') ? 'drum' : i('calm') ? 'cloud' : 'dolls'; }
  get home(): ShotName { const s = this.step; return s === 'dolls' ? 'main' : s === 'cloud' ? (this.w.kind === '雲' ? 'house' : 'yard') : s === 'sign' ? 'sign' : s === 'toy' ? 'line' : 'house'; }
  /** How many hang the right way round. */ get right(): number { let n = 0; for (let i = 0; i < DOLLS; i++) if (i === RIGHT_WAY || this.is(`doll${i}`)) n++; return n; }

  // ═══════════════════════════════════════════════════════════════ building
  async build(): Promise<void> {
    const { ctx } = this, W: Words = { yard: ctx.ch('はれ'), cloud: ctx.ch('雲'), snow: ctx.ch('雪'), cat: ctx.ch('雷'), light: ctx.ch('でんき') }; addDrawing(TAIL, [glyph('電')!.strokes.at(-1)!]);
    const g = (this.g = stage(ctx, { fox: 'later', warm: `雨云ヨ田下雲雪雫雷電${TAIL}てんきでぎごろ`, sheets: 14, signs: 40, ground: (x, z) => (this.her.pos.y > 1.5 ? 'wood' : z > 1.5 ? 'stone' : 'grass') }));
    for (const [s, from] of [['田', 'a1.terraces'], ['下', 'a2.ferry'], ['雨', 'a2.pools']] as const) if (!game.bag.has(s)) { game.bag.add(s, from); game.bag.look(s); } // (a climb has them long since; a test place that is opened alone may not)
    this.sky = new Sky(ctx); await ctx.breathe(); await buildRock(ctx, W); await buildHouse(ctx, W); this.ink = ink.signs(ctx, 90);
    this.dolls = new Dolls(ctx, this.ink, W.yard); await ctx.breathe(); this.lid = new Lid(ctx, this.ink, W); this.drum = new Drum(ctx, this.ink, W); await ctx.breathe(); this.ladder = ladder(ctx, W); this.tub = tub(ctx, W.cloud); this.tail = new Tail(ctx, W.cat); this.hook = hookThing(ctx); this.roof = new Roof(ctx, this.ink, W); await ctx.breathe();
    this.w = new Weather(ctx, W, ['雲', '雪', '雫']); await ctx.breathe(); this.any = new Weather(ctx, W, ['雪']); this.any.dry = true; for (let i = 0; i < RAIN; i++) { const n = this.ink.add('雨', { position: [0, -30, 0], size: 0.4, style: 'paint', color: [1, 0.85, 0.48] }); this.ink.setOpacity(n, 0); this.fall8.push(n); } await ctx.breathe(); this.cat = new Weather(ctx, W, ['雷']); this.cat.full = 0.84; await ctx.breathe(); this.goro = ctx.actor(new Goro({ word: W.cat, scale: 1.0 }), [...AT.sit], 0); this.goro.nav = null; this.goro.visible = false; this.lump = lump(ctx, W.cat); this.lump.position.set(AT.bed[0] + 0.12, UP + 0.50, AT.bed[2] + 0.10); await ctx.breathe(); this.father = new Father(ctx, W.light); this.parade = new Parade(ctx); await ctx.breathe();
    this.frog = ctx.actor(new Frog('か', { word: W.yard, scale: 0.9 }), AT.frog, 0.5); this.frog.nav = null; await ctx.breathe();
    for (const [x, y, z, r] of [[lean(AT.lamp[0], AT.lamp[1]), AT.lamp[1], AT.lamp[2] + 0.25, 2.3], [AT.stove[0], 0.4, AT.stove[2] + 1.1, 1.1], [UNDER[0], 2.42, 1.35, 1.5], [UNDER[1], 2.42, 1.35, 1.5]] as const) this.bulbs.push(ctx.light([x, y, z], { r, color: '#ffbe6a', word: W.light })); this.candle = ctx.light([lean(AT.candle[0], AT.candle[1]), AT.candle[1] + 0.05, AT.candle[2] + 0.45], { r: 2.5, color: '#ffb866', word: W.snow }); this.candle.power = 0; this.heatLight = ctx.light([this.drum.face[0], this.drum.face[1], this.drum.face[2] + 0.45], { r: 2.7, color: '#ff7a36' }); this.heatLight.power = 0; this.stoveLight = ctx.light([AT.stove[0], 0.62, AT.stove[2] + 1.45], { r: 4.2, color: '#ff9348' }); this.stoveLight.power = 0; this.glows = new Glows(ctx, 12); for (let i = 0; i < 12; i++) this.gl.push(this.glows.add());
    { const d = ctx.geo(470); d.sphere(0.055, { seg: 9, kind: 'glass', word: 63, color: '#9fd6f4', line: 'normal' }).scale(0.85, 1.3, 0.85); const geo = d.bake(); for (let i = 0; i < 2; i++) { const m = ctx.prop(geo, { shadow: false }); m.visible = false; this.drops.push({ m, v: 0 }); } }
    this.parts(W); await ctx.breathe(); this.writing(); this.floors(); this.touch(); this.pot(); this.help(); this.valley = new Dome(this, W.light); await ctx.breathe(); this.two = new Two(this, W.yard); await ctx.breathe(); flame(ctx); this.w.home = (o) => this.beside(o); this.any.home = (o) => { const p = this.her.pos; o.set(p.x + (this.w.kind === '雪' ? 1.15 : 0.02), p.y + 1.62, p.z + 0.05); }; this.cat.home = (o) => { o.set(AT.lap[0], AT.lap[1] - 0.24, AT.lap[2]); }; easy(ctx, [this.frog]); ctx.onUpdate((dt) => this.update(dt));
    ctx.app.report('weather', () => (ctx.gone ? null : { busy: this.busy, step: this.step, right: this.right, weather: this.w.kind, cat: this.cat.kind, carrying: this.carrying, run: Math.round(this.sky.run * 100) }));
  }
  /** The three lines of the scroll, and how loud each of them is now: the one that is wanted is lit, the others wait. */ private readonly book: Record<string, { opacity(k: number): void }> = {}; private readonly bookK: Record<string, number> = { 雲: 1, 雪: 1, 雫: 1 };
  private readonly quiet: { opacity(k: number): void }[] = []; private quietK = -1;
  /** In the storm the gold signs of the house step back; afterwards they come forward. */
  private hush(k: number): void { if (k === this.quietK) return; this.quietK = k; for (const q of this.quiet) q.opacity(k); for (const n of [...this.roof.n, this.lid.n, this.drum.n, ...this.two.kana.flat()]) this.ink.setOpacity(n, k); }
  /** Two things that count as halves of signs. */
  private readonly half: Record<string, Mesh> = {};
  private parts(W: Words): void {
    const { ctx, g } = this, c = ctx.geo(471); c.group(() => { c.tube(Array.from({ length: 22 }, (_, i): V3 => { const a = i * 0.42, r = 0.06 + 0.011 * i; return [Math.cos(a) * r, 0.30 + Math.sin(a) * r, 0]; }), 0.030, { sides: 6, kind: 'metal', color: '#5b6072' }); c.rod([0.10, 0, 0], [0.12, 0.10, 0], 0.03, { kind: 'metal', color: '#5b6072' }); }, { word: W.yard, line: 'bold' }); this.half.云 = ctx.prop(c); this.half.云.position.set(AT.curl[0] - 0.42, 0, AT.curl[2] - 0.25);
    const b = ctx.geo(472); b.group(() => { b.box(0.62, 0.10, 0.16, { kind: 'wood', color: '#a87246', bevel: 0.02 }).move(0, 0.36, 0); for (let i = 0; i < 13; i++) b.cyl(0.022, 0.010, 0.36, { sides: 5, kind: 'straw', color: '#e2b765', line: 'thin' }).rotZ((i - 6) * 0.03).move((i - 6) * 0.046, 0.0, ((i * 5) % 3 - 1) * 0.03); }, { word: W.yard, line: 'bold' }); this.half.ヨ = ctx.prop(b); this.half.ヨ.position.set(AT.broom[0] - 0.40, UP, AT.broom[2] - 0.22); this.half.ヨ.rotation.set(-0.12, 0.25, 0.10);
    g.leaf({ sign: '云', at: [AT.curl[0], 0.18, AT.curl[2]], size: 0.56, lean: 0.35, thing: 'curl of iron beside the way', when: () => this.is('calm'), taken: () => { if (this.step === 'cloud') g.show('rain', { leaf: '云', to: 'ring:pot', after: 0.4 }); } });
    for (const [ch, id, x, y, z] of [['云', 'curl', AT.curl[0] - 0.42, 0.3, AT.curl[2] - 0.25], ['ヨ', 'broom', AT.broom[0] - 0.40, UP + 0.3, AT.broom[2] - 0.22]] as const) ctx.interact({ id, not: () => false, at: [x, y, z], r: 0.42, quiet: true, remote: true, touch: false, priority: -0.05, when: () => this.hands && this.is(ch === 'ヨ' ? 'up' : 'calm') && !g.has(ch), use: () => this.use(`leaf:${ch}`) }); // whoever presses the thing means the leaf beside it
    // a cook book for weather: three pictures on a scroll. The fourth has been torn off
    const s = ctx.geo(473), [x, , z] = AT.scroll; s.group(() => { s.cyl(0.05, 0.05, 2.62, { sides: 7, kind: 'wood', color: '#6d4a3a' }).move(-0.62, 0, 0); s.box(1.30, 0.07, 0.07, { kind: 'wood', color: '#6d4a3a' }).move(-0.02, 2.46, 0.02); s.poly([[-0.5, 2.44, 0.05], [0.5, 2.44, 0.05], [0.5, 0.74, 0.05], [0.28, 0.80, 0.05], [0.12, 0.70, 0.05], [-0.10, 0.82, 0.05], [-0.30, 0.71, 0.05], [-0.5, 0.78, 0.05]].reverse() as unknown as V3[], { kind: 'paper', color: '#f6ead0', double: true });
      const line = (p: readonly V2[], r = 0.012, col = '#3a2f45'): void => { s.tube(p.map(([a, q]): V3 => [a, q, 0.075]), r, { sides: 4, kind: 'ink', color: col, line: 'thin', id: 0 }); }, puffs = (cx: number, cy: number, k: number): void => { for (const [a, q, r] of [[0, 0, 0.075], [0.09, -0.01, 0.055], [-0.09, -0.01, 0.058]] as const) s.sphere(r * k, { seg: 8, kind: 'paper', color: '#aebbd8', line: 'normal', id: 9 }).scale(1, 0.85, 0.12).move(cx + a * k, cy + q, 0.075); };
      puffs(0.22, 2.02, 1.35); s.sphere(0.042, { seg: 7, kind: 'ink', color: '#3a2f45' }).scale(1, 1, 0.2).move(0.22, 2.25, 0.08); line([[0.22, 2.21], [0.22, 2.12]], 0.026); line([[0.14, 2.17], [0.22, 2.19], [0.31, 2.24]]); // somebody sits on it and waves
      puffs(0.22, 1.66, 1.0); for (const [a, q] of [[0.12, 1.55], [0.22, 1.50], [0.32, 1.55], [0.17, 1.45], [0.28, 1.44]] as const) s.sphere(0.014, { seg: 5, kind: 'paper', color: '#ffffff', line: 'normal' }).scale(1, 1, 0.3).move(a, q, 0.075); line([[0.10, 1.38], [0.22, 1.42], [0.34, 1.38]], 0.016, '#7f93c0');
      s.lathe([[0, -0.11], [0.085, -0.06], [0.075, 0.03], [0, 0.15]], { sides: 12, kind: 'paper', color: '#8fc4e2' }).scale(1, 1, 0.15).move(0.22, 1.08, 0.075); for (const e of [-0.03, 0.03]) s.sphere(0.012, { seg: 5, kind: 'ink', color: '#3a2f45' }).move(0.22 + e, 1.06, 0.095); }, { word: W.cloud }).scale(SCROLL, SCROLL, 1).move(x, 0, z); ctx.add(s);
    for (const [ch, y] of [['雲', 2.10], ['雪', 1.58], ['雫', 1.06]] as const) this.book[ch] = g.sign({ id: `book.${ch}`, text: ch, at: [x - 0.24 * SCROLL, y * SCROLL, z + 0.085], size: 0.42 * SCROLL, style: 'ink', where: 'book of weather', notice: 9 });
  }
  /** What stands written about. */
  private writing(): void {
    const { g, ink: I } = this, far = (o: number[], ch: string, x: number, y: number, z: number, size: number, col: V3): void => { const n = I.add(ch, { position: [x, y, z], size, style: 'paint', color: col }); I.setOpacity(n, 0); o.push(n); };
    // thunder rolls through the window, ring by ring; the small one says the same thing later, very quietly
    for (const [i, c] of [...'ごろごろ'].entries()) { far(this.far4, c, 1.52 + (i % 2) * 0.66, 5.00 - Math.floor(i / 2) * 0.64, -4.0, 0.62, [1, 0.86, 0.52]); } // (close behind the window: farther away the frame cuts them off as soon as the camera goes near)
    const [px, py, pz] = AT.picture, lx = lean(px, py - 0.45), q0 = g.sign({ id: 'drawing', text: 'ごろごろ', at: [lx, py - 0.44, pz + 0.075], size: 0.285, advance: 0.96, style: 'ink', where: 'her drawing', notice: 9, when: () => this.is('up') }); this.quiet.push(q0);
    for (const [i, c] of [...'ごろごろ'].entries()) far(this.near4, c, AT.lap[0] - 0.62 - (3 - i) * 0.285, UP + 0.86 + 0.05 * Math.cos(i * 2.1), AT.lap[2] + 0.3, 0.30, [1, 0.88, 0.56]);
    for (const [i, c] of [...'ごろごろ'].entries()) far(this.paper4, c, lx + (i - 1.5) * 0.285 * 0.96, py - 0.44, pz + 0.095, 0.30, [0.92, 0.45, 0.10]);
    g.sign({ id: 'fathersdrum', text: '雷', at: this.drum.face, size: 0.98, drawn: false, where: 'big drum', notice: 14 }); g.sign({ id: 'lid', text: '雨', at: [AT.lid[0], AT.lid[1], AT.lid[2] + 0.05], size: 0.9, drawn: false, where: 'lid of the pot', notice: 9 });
    const [x, y, z] = AT.plate, q1 = g.sign({ id: 'plate', text: '電', at: [lean(x, 0), y + 0.16, z + 0.02], size: 0.74, style: 'paint', color: '#f7f2e2', where: 'plate on the post', notice: 12 }), q2 = g.sign({ id: 'plate.kana', text: 'でんき', at: [x, y - 0.42, z + 0.02], size: 0.285, style: 'paint', color: '#f0c65c', where: 'plate on the post', notice: 12 }); this.quiet.push(q1, q2);
    this.signText = g.sign({ id: 'roof', text: 'てんき', at: [AT.sign[1], AT.signY, AT.signZ + 0.1], size: 1.0, advance: 1.5, drawn: false, touch: false, where: 'roof', notice: 0 });
    const [bx, , bz] = AT.bed; const q3 = g.sign({ id: 'bed', text: '子', at: [lean(bx - 0.72, UP + 0.2), UP + 0.175, bz + 0.60], size: 0.24, style: 'paint', color: '#f0c65c', where: 'post of the bed', notice: 6, when: () => this.is('up') }); this.quiet.push(q3);
    const at = (a: { pos: Vector3 } | V3, lift = 0) => ('pos' in a ? { pos: a.pos, lift } : a), sp = (id: string, name: string, a: ReturnType<typeof at>, pitch: number) => g.speaker({ id, name, folk: 'river', at: a, pitch });
    this.says = { far: sp('far', 'thunder, far away', [1.9, 5.9, -3], -12), girl: sp('girl', "the thunder's daughter", at(this.goro, 1.1), 7), frog: sp('frog', 'the frog', at(this.frog, 0.9), -2), cat: sp('cat', 'thunder, the size of a cat', at({ pos: this.cat.pos }, 0.45), 2), dad: sp('dad', 'her father', [6.4, 8.9, -3], -14), folk: sp('folk', 'what people say', [-8.2, 2.1, -0.75], 3) };
  }
  signText!: { set(t: string): void }; private two!: Two;

  private floors(): void {
    const n = this.ctx.nav, west: V2[] = [[-11.3, 2.2], [LIMIT(1), 2.2], [LIMIT(1), 5.3], [-11.3, 5.3]]; this.areas.west = n.area(west, 0); for (let k = 2; k < DOLLS; k++) this.strips.push(n.area([[LIMIT(k - 1) - 0.1, 2.2], [LIMIT(k), 2.2], [LIMIT(k), 5.3], [LIMIT(k - 1) - 0.1, 5.3]], 0, { on: false }));
    this.areas.yard = n.area(WALK.yard, 0, { on: false }); this.areas.road = n.area(WALK.road, 0, { on: false }); this.areas.room = n.area(WALK.room, UP, { on: false }); this.link = n.link(AT.foot, AT.top, { kind: 'climb', seconds: 1.5, on: false });
    const lo = { y: [-1, 1.5] as const }, hi = { y: [UP - 1, UP + 2] as const }; n.block({ x: AT.stove[0], z: AT.stove[2], r: 1.05 }, lo); n.block({ x: AT.scroll[0], z: AT.scroll[2], r: 0.6 }, lo); n.block({ x: AT.poles[0], z: AT.poles[2], r: 0.45 }, lo); for (const x of [1.25, 2.1, 2.95, 3.8, 4.65]) n.block({ x, z: BENCH.z, r: 0.5 }, lo); n.block({ x: AT.back[0], z: AT.back[2], r: 0.2 }, lo); n.block({ x: AT.dome[0], z: AT.dome[2], r: 0.45 }, hi); n.block({ x: AT.drum[0], z: AT.drum[2], r: 0.9 }, hi);
  }
  private ways(): void { const a = this.areas, calm = this.is('calm'), n = this.right; this.strips.forEach((s, i) => { s.on = !calm && n >= i + 2; }); a.yard.on = calm; a.west.on = !calm; a.road.on = this.is('on'); a.room.on = this.is('up'); this.link.on = this.is('up'); this.ctx.nav.touch(); }
  /** Where a weather that follows her wants to be. */
  private beside(o: Vector3): void { const p = this.her.pos, k = this.w.kind; if (k === '雪') { o.set(p.x + 0.02, p.y + 1.55, p.z + 0.02); this.w.floor = p.y; return; } if (p.y > 1.5) { o.set(AT.lies[0] - 0.5, 0, AT.lies[2] - 0.1); return; } /* she is up there: it waits below, where it hides nothing */ o.set(p.x + (p.x < -1 ? 1.25 : -1.25), 0, p.z - 0.2); }

  // ═══════════════════════════════════════════════════════════════ what can be touched
  private touch(): void {
    const { ctx, g } = this, h = () => this.hands, at = (s: Step) => () => this.hands && this.step === s, sfx = audio.sfx.bind(audio), none = () => false, high = () => (this.is('calm') && !this.is('up') ? HIGH : this.is('up') ? null : false);
    for (let i = 0; i < DOLLS; i++) ctx.interact({ id: `doll:${i}`, not: none, at: { pos: this.dolls.mid[i] }, lift: 0, r: 0.42, remote: true, touch: 'cloth', when: () => this.hands && (i !== FOX || this.dolls.foxHere), use: () => { void this.pull(i); } });
    ctx.interact({ id: 'gust', at: [-3.6, 1.0, 3.2], r: 2.2, remote: true, quiet: true, priority: -0.6, when: at('dolls'), not: none, use: () => this.gust() }); ctx.interact({ id: 'gust2', at: [1.8, 4.4, 0], r: 3.0, remote: true, quiet: true, priority: -0.7, when: at('dolls'), not: none, use: () => this.gust() });
    for (const [i, x, y, z, r] of [[3, 7.25, 1.6, 1.35, 1.2], [4, -6.1, 0.4, 2.6, 0.95], [5, -5.6, -0.4, 4.2, 1.5], [6, -2.6, -0.5, 4.2, 1.7], [7, 0.6, -0.5, 4.2, 1.7], [8, 3.8, -0.5, 4.2, 1.7], [9, 7.0, -0.5, 4.2, 1.7]] as const) /* the whole ground before her: a click there was a click into nothing */ ctx.interact({ id: `gust${i}`, at: [x, y, z], r, remote: true, quiet: true, priority: -0.55, when: at('dolls'), not: none, use: () => this.gust() });
    // old weather, up the chimney. The ladder. The window
    ctx.interact({ id: 'chimney', at: [AT.mouth[0], 8.9, AT.mouth[2] + 0.6], r: 0.85, remote: true, touch: 'stone', when: () => this.hands && this.is('calm'), not: none, use: async () => { sfx('hiccup', { pitch: -8, gain: 0.6 }); fx?.puff(AT.mouth, { size: 0.8, quiet: true }); fx?.smoke([AT.mouth[0], AT.mouth[1] + 0.5, AT.mouth[2]], { size: 0.8, n: 3 }); await ctx.wait(0.6); } });
    ctx.interact({ id: 'ladder', at: [AT.ladder[0], 1.55, AT.ladder[2]], r: 0.62, remote: true, touch: 'wood', priority: -0.1, when: () => this.hands && this.is('up'), not: none, use: async () => { await this.her.walkTo(this.her.pos.y > 1.5 ? AT.foot : AT.top); } });
    ctx.interact({ id: 'window', at: [AT.window[0] - 0.2, 4.7, HOUSE.back + 0.2], r: 0.62, remote: true, touch: false, priority: -0.1, when: () => this.hands && this.is('up'), not: high, use: async () => { void this.her.play('look'); if (this.step === 'cat') { this.pulseAt = 0; void this.both(true); await ctx.wait(0.6); /* not awaited: while a use runs the input is locked, and both() then says nothing */ } else { this.sky.breath(0.8); sfx('thunder', { gain: 0.3, far: 0.9 }); await ctx.wait(0.7); } } });
    ctx.interact({ id: 'lamp', at: [lean(AT.lamp[0], AT.lamp[1]), AT.lamp[1], AT.lamp[2]], r: 0.36, remote: true, touch: 'paper', when: () => this.hands && this.is('up') && !this.valley.near, not: high, use: async () => { sfx('switch'); if (this.is('on')) { const a = this.dark, b = a > 0.5 ? 0 : 1; await ctx.tween(0.25, (k) => { this.dark = a + (b - a) * k; }); return; } void this.g.tell('d5.lamp'); await ctx.wait(0.5); } });
    // the yard
    ctx.interact({ id: 'cloud', at: { pos: this.w.pos }, lift: 0, r: 0.92, remote: true, priority: 0.25, when: () => this.hands && this.w.kind === '雲', not: none, use: () => this.ride() });
    ctx.interact({ id: 'other', at: { pos: this.w.pos }, lift: 0, r: 0.55, remote: true, when: () => this.hands && this.w.here && this.w.kind !== '雲', not: none, use: async () => { this.w.poke(); sfx(this.w.kind === '雫' ? 'bubble' : 'snowfall'); await ctx.wait(0.4); } });
    ctx.interact({ id: 'door', at: [1.1, UP + 0.25, HOUSE.front + 0.2], r: 0.95, stand: [AT.foot[0] + 0.5, AT.foot[2] + 0.35], when: () => this.hands && this.is('calm') && !this.is('up'), not: none, use: () => this.tooHigh() });
    ctx.interact({ id: 'frog', at: this.frog, lift: 0.4, r: 0.5, remote: true, sign: 'か', when: h, use: async () => { sfx('ribbit', { pan: g.pan(this.frog) }); if (this.step === 'dolls') void this.frog.play('gasp'); else if (this.is('cool')) { void this.frog.play('belly'); await this.say('frog', 'd5.navel'); } else void this.frog.play('belly'); await ctx.wait(0.5); } });
    // the room
    ctx.interact({ id: 'drum', at: [this.drum.face[0], this.drum.face[1], this.drum.face[2]], r: 0.85, stand: [AT.drumHer[0], UP, AT.drumHer[2]], touch: false, given: (item: string) => { if (this.step === 'drum' && '雪雲雫'.includes(item)) ctx.after(4.2, () => { if (this.step === 'drum') void g.tell('d5.leaf'); }); /* the joke of the word goes on; afterwards somebody says why the drum is still hot */ }, when: () => this.hands && this.is('up'), not: high, use: () => { void this.beat(); } });
    ctx.interact({ id: 'drumfar', at: [this.drum.face[0], this.drum.face[1], this.drum.face[2]], r: 0.85, remote: true, quiet: true, touch: false, sign: '雷', when: () => this.hands && !this.is('up'), not: none, use: async () => { g.saw('雷', 'big drum'); this.drum.roll(3); sfx('drum', { gain: 0.75, pitch: -7 }); { const F = this.drum.face; for (const e of [-1, 1]) fx?.puff([F[0] + e * 0.95, F[1] - 0.3, F[2] + 0.3], { size: 0.45, quiet: true }); fx?.dust([F[0], UP, F[2] + 0.5], 'ground', { size: 0.5, n: 7 }); } this.sky.breath(0.9); void this.jolt(); await ctx.wait(0.6); } }); // from the yard: it is a drum, so it booms, and something under the blanket jumps
    { // before the wind has gone nobody can go there, but everything can be pressed from afar and says something (Nora: ten clicks, and nothing came)
      const far = (id: string, p: V3, r: number, use: () => void): void => { ctx.interact({ id: `far:${id}`, at: p, r, remote: true, quiet: true, touch: false, priority: 0.05, when: at('dolls'), not: none, use: () => { use(); } }); }, pan = (p: V3): number => g.pan(p), [px, py, pz] = AT.picture;
      for (let i = 0; i < 3; i++) far(`roof${i}`, [AT.sign[i], AT.signY, AT.signZ + 0.1], 0.66, () => { this.roof.knock(i, i % 2 ? 0.9 : -0.9); sfx('knock', { gain: 0.6, pitch: i * 2 }); });
      far('pot', [AT.pot[0], AT.pot[1] + 0.25, AT.pot[2]], 0.62, () => { this.lid.clap(2); sfx('clank', { gain: 0.5, pitch: -5, pan: pan(AT.pot) }); fx?.smoke([AT.pot[0], AT.pot[1] + 0.8, AT.pot[2]], { size: 0.6, n: 3 }); });
      far('fire', [AT.stove[0], 0.35, AT.stove[2] + 1.05], 0.5, () => { this.fire = 2; sfx('fire', { gain: 0.7, pan: pan(AT.pot) }); fx?.gold([AT.stove[0], 0.5, AT.stove[2] + 1.15], { n: 10, size: 0.6, quiet: true }); });
      far('child', [AT.bed[0] + 0.1, UP + 0.7, AT.bed[2] + 0.4], 0.62, () => { void this.jolt(); sfx('say', { who: 'child', pitch: 6, gain: 0.45 }); fx?.puff([AT.bed[0], UP + 1.1, AT.bed[2] + 0.6], { size: 0.35, quiet: true }); });
      far('poster', [lean(px, py), py - 0.15, pz + 0.1], 0.6, () => { sfx('page', { gain: 0.5 }); void ctx.tween(0.7, (k) => { this.papK = k; }).then(async () => { await ctx.wait(1.4); await ctx.tween(0.8, (k) => { this.papK = 1 - k; }); }); });
      far('globe', [AT.dome[0], AT.dome[1] + 0.15, AT.dome[2] + 0.2], 0.42, () => { sfx('glass', { gain: 0.5 }); fx?.sparkle([AT.dome[0], AT.dome[1] + 0.3, AT.dome[2] + 0.3], { n: 8, size: 0.6 }); void g.tell('d5.sleeps'); });
      far('socket', [AT.socket[0], AT.socket[1], AT.socket[2] + 0.1], 0.5, () => { sfx('zap', { gain: 0.4, pitch: 7 }); fx?.sparkle(this.sock, { n: 6, size: 0.4, quiet: true }); void g.tell('d5.socket'); });
      for (const x of BENCH.x) far(`bench${x}`, [x, BENCH.top - 0.15, BENCH.z + 0.3], 0.6, () => { sfx('tok', { gain: 0.6, pitch: x * 2 }); fx?.dust([x, BENCH.top, BENCH.z], 'ground', { size: 0.35, n: 5 }); });
    }
    ctx.interact({ id: 'lump', at: [AT.bed[0] - 0.2, UP + 0.8, AT.bed[2] + 0.4], r: 0.7, stand: [AT.bedHer[0], UP, AT.bedHer[2]], touch: 'cloth', when: () => this.hands && this.is('up') && !this.is('cat'), not: () => (this.is('cat') ? false : high()), use: () => { void this.knock(); } });
    ctx.interact({ id: 'goro', at: this.goro, lift: 0.75, r: 0.42, stand: [AT.bedHer[0], UP, AT.bedHer[2]], when: () => this.hands && this.is('cat') && this.goro.visible, not: none, use: () => { void this.greet(); } });
    ctx.interact({ id: 'hookthing', at: [AT.hook[0], AT.hook[1] + 0.1, AT.hook[2]], r: 0.4, stand: [AT.hook[0] - 0.7, UP, AT.hook[2] + 0.1], when: () => this.hands && this.is('up') && !g.has(TAIL) && !this.is('tail'), not: () => (g.has(TAIL) || this.is('tail') ? false : high()), use: () => this.takeHook() });
    ctx.interact({ id: 'plug', at: { pos: this.plugAt }, lift: 0, r: 0.42, remote: true, priority: 0.3, touch: false, when: () => this.hands && this.step === 'plug' && !this.carrying, not: none, use: () => this.takePlug() });
    ctx.interact({ id: 'tail', at: [4.35, UP + 0.22, 0.45], r: 0.36, remote: true, quiet: true, priority: 0.2, touch: false, when: () => this.hands && this.step === 'plug' && !this.carrying, not: none, use: () => this.takePlug() }); // (whoever presses the tail means its end)
    ctx.interact({ id: 'post', at: [AT.plate[0], AT.plate[1], AT.plate[2] + 0.05], r: 0.62, stand: AT.socketHer, touch: 'metal', priority: 0.35, when: () => this.hands && this.step === 'plug' && this.carrying, not: none, use: () => this.socket() }); // (with the plug in her hand the whole post means its two holes)
    ctx.interact({ id: 'socket', at: AT.socket, r: 0.55, stand: AT.socketHer, touch: 'metal', when: () => this.hands && this.is('calm') && !(this.step === 'plug' && !this.carrying), use: () => this.socket() });
    ctx.interact({ id: 'fetch', at: [AT.plate[0], AT.plate[1] - 0.6, AT.plate[2] + 0.05], r: 1.0, remote: true, touch: 'metal', priority: 0.3, when: () => this.hands && this.step === 'plug' && !this.carrying, not: none, use: () => { void this.fetch(); } }); // whoever points at the post first means the same: she fetches the plug and brings it there
    for (let i = 0; i < 3; i++) ctx.interact({ id: `roof:${i}`, at: [AT.sign[i], AT.signY, AT.signZ + 0.1], r: 0.66, remote: true, touch: 'wood', sign: 'てんき', when: () => this.hands && this.is('calm'), use: () => { if (this.is('on')) void this.ring(i); else void this.wet(i); } });
    ctx.interact({ id: 'dome', at: [AT.dome[0], AT.dome[1] + 0.4, AT.dome[2]], r: 0.5, stand: [AT.domeHer[0], UP, AT.domeHer[2]], touch: 'glass', when: () => this.hands && this.is('up'), not: high, use: () => this.dome() });
    // the ways
    const lit = () => this.is('on'); ctx.interact({ id: 'exit', at: AT.exit, r: 0.9, stand: AT.exitHer, get label() { return lit() ? 'The path goes on' : ''; }, when: () => this.hands && this.is('calm'), use: () => this.leave() });
    // the picture of the house ends where the line of the dolls begins: whoever goes there takes the wide one along
    ctx.zone([[-11.6, 1.5], [WEST, 1.5], [WEST, 5.6], [-11.6, 5.6]], { enter: () => { if (this.hands && this.home !== 'main' && this.home !== 'line') void ctx.cam.play('main', 1.6); }, leave: () => { if (this.hands && this.home !== 'main' && this.home !== 'line' && !this.valley.near) void ctx.cam.play(this.home, 1.6); } });
    ctx.zone([[9.7, 1.4], [10.8, 1.4], [10.8, 5.2], [9.7, 5.2]], { enter: () => { if (this.hands && this.is('on') && !this.valley.near && !ctx.app.using) void this.leave(); } });
    ctx.interact({ id: 'road', at: AT.road, r: 1.3, stand: AT.exitHer, quiet: true, pointer: true, priority: -0.3, label: 'The path goes on', when: () => this.hands && this.is('on'), not: none, use: () => this.leave() });
    ctx.interact({ id: 'back', at: [AT.back[0], 0.95, AT.back[2]], r: 0.42, stand: AT.backHer, label: 'The way back', when: () => this.hands && !this.is('on'), not: 'not.2-e.back', use: () => { void g.turnBack(); } });
  }
  private say(who: keyof Play['says'], line: string, hold = 1.9): Promise<void> { return Promise.race([this.says[who].say(line, { now: true }), this.ctx.wait(hold)]); }

  // ═══════════════════════════════════════════════════════════════ begin, or go on
  async start(): Promise<void> {
    const { ctx } = this; ctx.own({ dispose: () => { for (const l of ['rain', 'wind', 'fire', 'crickets'] as const) audio.loop(l, 0); audio.hush(1, 0.2); } }); this.restore(); audio.layers(this.right, 8); audio.mood(this.is('on') ? 'clear' : 'storm'); ctx.on('word:named', () => { audio.layers(this.right, 8); }); /* the players are the dolls, not the words */ ctx.cam.cut(this.home === 'house' && this.her.pos.x < WEST ? 'main' : this.home); await ctx.opened; this.free(); if (this.step === 'dolls' && !this.is('came')) this.arrive(); else if (ctx.cam.shot === ctx.cam.shots.main && this.home !== 'main' && this.her.pos.x > WEST) void ctx.cam.play(this.home, 1.4); /* she had stood up in the room, and that was not open yet when the game put her somewhere: it does it a second time, and then takes the widest picture (game.ts, entered) */
    ctx.every(1, () => this.pulse());
  }
  private free(): void { this.hands = true; this.busy = false; this.g.progress(); }
  private air(): void { const c = this.is('calm'); audio.loop('rain', c ? 0 : 0.55, 1); audio.loop('wind', c ? 0.10 : 0.5, 1); audio.loop('crickets', c ? 0.16 : 0, 3); audio.loop('fire', c ? 0.10 : 0, 2); }
  /** Puts everything where the flags say. */
  private restore(): void {
    const { ctx, g } = this, i = (k: string) => this.is(k), r = ctx.reveal, set = (w: string) => r.set(ctx.ch(w), 1); for (let n = 0; n < DOLLS; n++) { const on = n === RIGHT_WAY || i(`doll${n}`); this.dolls.up[n] = on ? 1 : 0; this.sky.hole(n, on ? 1 : 0); }
    const calm = i('calm'); this.stormy = calm ? 0 : 1 - (this.right - 1) / 8; this.gale(); if (calm) { this.dolls.foxHere = false; this.sky.calm = 1; r.set(0, 1); set('はれ'); ctx.mood.set(i('on') ? LIT : CLEAR); g.fox.show([-7.0, 0, 3.6]); g.fox.follow(); } else { ctx.mood.set({ ...STORM, rain: 0.45 + 0.5 * this.stormy, wind: 0.25 + 0.75 * this.stormy }); }
    this.half.云.visible = !g.has('云'); this.half.ヨ.visible = !g.has('ヨ'); this.ladder.scale.y = i('up') ? 1 : 0.07; if (i('up')) set('雲'); if (i('cool')) { set('雪'); this.candle.power = 1; this.drum.heat = 0; this.drum.snow = 1; }
    this.goro.visible = i('cat'); this.lump.visible = !i('cat'); this.tremble = i('cool') ? 0.5 : 1; if (i('cat')) { set('雷'); this.goro.settle('pet'); this.cat.set('雷', [...AT.lap]); this.cat.nap = 1; } this.hook.visible = !g.has(TAIL) && !i('tail'); if (i('tail')) { this.grown = 1; this.tail.plug.visible = true; } this.carrying = i('hand') && i('tail') && !i('plug'); if (i('plug')) { this.live = i('on') ? 1 : 0; if (!i('on')) this.foxOnRoof(true); }
    if (i('on')) { set('でんき'); this.sky.run = 1; this.sky.star = 1; this.roof.set(0, 'で'); this.signText.set('でんき'); this.roomLight = 1; }
    const k = g.is('now') ? String(ctx.flags.get('a2e.now')) : ''; if (calm && (k === '雲' || k === '雪' || k === '雫')) this.w.set(k, k === '雲' && !i('up') ? [AT.lies[0], AT.lies[1] + 0.42, AT.lies[2]] : k === '雫' ? this.onFrog() : undefined); this.ways(); this.air(); this.hush(calm ? 1 : HUSH); this.recipe(1); void ground;
  }
  /** How hard it blows, everywhere at once. */
  private gale(): void { const k = this.stormy; this.dolls.wind = k; this.sky.blow = k; this.roof.wind = k; }
  /** Her hands are free from the first moment. The wind says good evening. */
  private arrive(): void {
    const { ctx, g } = this; g.mark('came'); this.sky.breath(0.9, -0.10, 0.12); audio.sfx('thunder', { gain: 0.8, far: 0.6 }); ctx.after(0.5, () => { this.wind(5); if (!this.her.walking) void this.her.play('stumble'); }); void g.tell('d5.arrive');
  }
  /** Which line of the scroll is wanted now? It is lit, the others wait. */
  private recipe(dt: number): void { const s = this.step, w = s === 'cloud' ? '雲' : s === 'drum' && this.is('up') ? '雪' : ''; let lit = 0; for (const ch in this.book) { const to = !this.is('calm') ? HUSH : !w ? 0.75 : ch === w ? 1 : 0.30, k = this.bookK[ch] + (to - this.bookK[ch]) * Math.min(1, dt * 3); if (Math.abs(k - this.bookK[ch]) > 0.002 || dt >= 1) { this.bookK[ch] = k; this.book[ch].opacity(k); } } if (w && !this.w.here) lit = 1; this.bookLit += (lit - this.bookLit) * Math.min(1, dt * 2.5); this.glows.set(this.gl[11], AT.scroll[0] - 0.05, (w === '雪' ? 1.58 : 2.10) * SCROLL, AT.scroll[2] + 0.16, 1.05, this.bookLit * (0.34 + 0.08 * Math.sin(this.t * 2.6)), 1, 0.80, 0.42); }
  private bookLit = 0;

  // ═══════════════════════════════════════════════════════════════ 1: eight on a line
  /** Rubber soles on wet rock. */
  private async blowBack(by: number): Promise<void> { const p = this.her.pos, x = p.x, to = Math.max(-10.7, x - by); audio.sfx('whoosh', { gain: 0.5 }); audio.sfx('scrape', { gain: 0.35, pitch: 6 }); this.her.stop(); await this.ctx.tween(0.55, (k) => { this.her.place([x + (to - x) * k, p.y, p.z], Math.PI / 2); }, ease.out); }
  /** One sees the wind: strokes of a dry brush across the yard, against her. */
  private wind(n: number, strong = 1): void { const x = this.her.pos.x; for (let i = 0; i < n; i++) { const y = 0.45 + ((this.blows++ * 0.62) % 1) * 2.3, z = 3.2 + (i % 3) * 0.5; void fx?.wind([x + 7.5 - i * 0.6, y + 0.5, z], [x - 5.5, y, z], { seconds: 0.75 + 0.12 * i, bend: [0, 0.5 - 0.35 * (i % 3), 0], width: 0.05 + 0.03 * strong, delay: i * 0.09, alpha: 0.55 + 0.4 * strong, leaves: strong > 0.5 && i === 0 ? 3 : 0, quiet: true } as never); } }
  private blows = 0;
  private async gust(): Promise<void> { const { ctx } = this, x = LIMIT(this.right) - 0.25; await this.her.walkTo([x, 0, 3.6]); await this.her.turnTo(Math.PI / 2); this.wind(5); void this.g.tell('d5.wind'); void this.her.play('stumble'); this.dolls.tug((Math.floor(this.t) * 3) % DOLLS, 0.8); await this.blowBack(0.8); await ctx.wait(0.2); }
  private async pull(i: number): Promise<void> {
    const { ctx, g } = this, m = this.dolls.mid[i], pan = g.pan([m.x, m.y, m.z]); if (this.step !== 'dolls') { this.dolls.tug(i, 0.6); audio.sfx('laugh', { gain: 0.3, pitch: 8 + i, pan }); await ctx.wait(0.4); return; }
    if (i === FOX) { await this.foxDoll(); return; } if (this.dolls.up[i] > 0.5) { this.dolls.tug(i, 0.8); audio.sfx('laugh', { gain: 0.35, pitch: 9, pan }); await ctx.wait(0.5); return; }
    if (this.is(`doll${i}`)) return; g.mark(`doll${i}`); void this.her.play('reach'); void this.her.turnTo([m.x, m.z]); ctx.after(2.8, () => g.saw('はれ', 'dolls')); /* first the hole in the clouds, then the paper about it */ await ctx.wait(0.12); audio.sfx('flutter', { pan }); void this.dolls.turn(i); await ctx.wait(0.42); const n = this.right; audio.sfx('rin', { pitch: [-5, -3, 0, 2, 4, 7, 9, 12][n - 1], gain: 0.7, pan }); audio.layers(n, 8); fx?.water([m.x, m.y - 0.3, m.z + 0.2], { n: 6, size: 0.4, quiet: true });
    const s0 = this.stormy, s1 = 1 - (n - 1) / 8; void ctx.tween(1.1, (k) => { this.sky.hole(i, k); this.stormy = s0 + (s1 - s0) * k; this.gale(); }, ease.back); void ctx.mood.to({ rain: 0.45 + 0.5 * s1, wind: 0.25 + 0.75 * s1 }, 1.0); audio.loop('rain', 0.25 + 0.3 * s1, 1); audio.loop('wind', 0.15 + 0.35 * s1, 1); this.ways(); g.progress();
    if (!this.her.walking && this.her.pos.x < LIMIT(n) - 0.5) void this.her.walkTo([LIMIT(n) - 0.3, 0, 3.6], { speed: 1.5 }); if (n === DOLLS - 1) { await ctx.wait(1.0); if (!this.is('doll4')) void g.tell('d5.fox2', { again: true }); /* (she may have pressed it long ago and crossed it off: Nora) */ }
  }
  /** That one is no doll. */
  private async foxDoll(): Promise<void> {
    const { ctx, g } = this, m = this.dolls.mid[FOX]; this.dolls.tug(FOX, 0.5); if (this.right < DOLLS - 1) { audio.sfx('sniff', { gain: 0.6, pan: g.pan([m.x, m.y, m.z]) }); fx?.water([m.x, m.y - 0.2, m.z + 0.2], { n: 3, size: 0.25, quiet: true }); void g.tell('d5.fox'); await ctx.wait(0.7); return; }
    this.busy = true; this.hands = false; const f = g.fox, x = m.x, z = 2.7, y0 = m.y - 0.35;
    await ctx.cutscene(async () => {
      audio.sfx('snip'); await ctx.wait(0.2); this.dolls.foxHere = false; f.show([x, y0, m.z], 0.2); void f.do('leap'); audio.sfx('fox'); await ctx.tween(0.5, (k) => { f.body.place([x, y0 * (1 - k * k), m.z + (z - m.z) * k], 0.2); }, ease.linear); audio.sfx('foxhop'); fx?.water([x, 0.1, z], { n: 8, size: 0.4, quiet: true }); void f.do('shake'); void this.her.play('delight'); await ctx.wait(0.5);
    }, { skip: true });
    this.dolls.foxHere = false; g.mark('doll4'); g.mark('calm'); audio.layers(8, 8); this.ways(); this.air(); this.sayBook(); this.free(); void this.clears();
  }
  /** The last string is in tune, and there is no storm any more. She may walk about in it while it goes. */
  private async clears(): Promise<void> {
    const { ctx, g } = this, m = this.dolls.mid[FOX], s0 = this.stormy, up0 = this.dolls.up[FOX]; audio.cue('colour'); audio.sfx('flood', { delay: 0.3 }); void ctx.tween(1.0, (k) => { this.sky.hole(FOX, k); this.dolls.up[FOX] = up0 + (1 - up0) * k; }, ease.back); g.confirm('はれ', 'dolls', { at: [m.x, m.y + 1.0, m.z] }); void ctx.mood.to(CLEAR, 4.5); ctx.reveal.tint(0, 1); void ctx.name('はれ', [m.x, 3, 0], { seconds: 4.2, reach: 34 }); void ctx.tween(3.0, (k) => { this.stormy = s0 * (1 - k); this.gale(); this.hush(HUSH + (1 - HUSH) * k); }); void ctx.wait(0.9).then(() => g.fox.follow());
    ctx.after(2.4, () => { if (this.step === 'cloud' && this.hands && !this.her.walking && !this.w.here) void ctx.cam.play('yard', 2.6); }); await ctx.tween(4.6, (k) => { this.sky.calm = Math.max(0.0001, k); }, ease.inOut);
  }
  private sayBook(): void { for (const s of ['雲', '雫'] as const) this.g.saw(s, 'book of weather'); this.g.saw('下', 'book of weather'); this.g.saw('田', 'big drum'); /* they stand inside 雫 and 雷, right before her: so they lie on top of the bag, not four pages down */ }

  // ═══════════════════════════════════════════════════════════════ the pot
  /** The empty place under the lid is there as long as there is something to cook. Afterwards the pot takes leaves, too, but it does not ask for any. */ private get pots(): boolean { const s = this.step; return s === 'cloud' || s === 'drum' || s === 'cat' || s === 'toy'; }
  private pot(): void {
    const { ctx, g } = this, make = (k: Kind) => async (): Promise<void> => { await this.cook(k); }; ctx.onUpdate(() => { const p = this.her.pos; if (p.y > 1.5) { this.cookAt[0] = p.x; this.cookAt[1] = p.z; } else { this.cookAt[0] = AT.cook[0]; this.cookAt[1] = AT.cook[1]; } });
    const need = (): string | null => { const s = this.step, k = this.w.kind; return s === 'cloud' ? (k === '雲' ? null : '云') : s === 'drum' ? (k === '雪' ? null : 'ヨ') : s === 'cat' ? '田' : null; };
    const late = (): boolean => this.step === 'cat', face = this.drum.face;
    g.leaf({ sign: 'ヨ', at: [AT.broom[0], UP + 0.18, AT.broom[2]], size: 0.5, lean: 0.35, thing: 'broom without a handle', when: () => this.is('up') }); // (before the ring: the fox names the leaf first)
    g.ring({ id: 'pot', at: AT.hollow, fixed: ['雨'], layout: 'tb', r: 0.36, stand: this.cookAt as unknown as V2, foot: { at: AT.pot, r: 0.75 }, get thing() { const w = need(); return w === '云' ? 'pot for a cloud' : w === 'ヨ' ? 'pot for snow' : w === '田' ? 'pot for thunder' : 'pot with the lid'; }, wants: () => { const n = need(); return n ? [n] : null; }, when: () => this.hands && this.is('calm') && this.pots, label: [AT.hollow[0] + 0.2, AT.hollow[1] + 2.0, AT.hollow[2]], clue: { get at(): V3 { return late() ? face : [AT.scroll[0], 1.7, AT.scroll[2]]; }, get name(): string { return late() ? 'sign on the big drum' : 'scroll beside the stove'; } },
      about: { verb: 'cook', needs: '云 · ヨ · 田 under 雨', kanji: 'whatever stands under 雨 becomes weather', funny: 'it snows on her, only on her; a drop as large as a cow for the frog; a flower comes out as petals' },
      makes: { 雲: make('雲'), 雪: make('雪'), 雫: make('雫'), 雷: make('雷') }, other: (sign: string) => this.taste(sign) });
    ctx.on('leaf:near', (e) => { this.near = e.id; });
  }
  /** The leaf under her pointer, or in her hand. */ private near: string | null = null;
  /** While she touches a leaf that makes weather, the lid says which: 雨 and 田 in her fingers, and there stands 雷. */
  private lidSays(): void {
    const { g } = this, id = this.near ?? game.held(), w = id ? game.bag.glyph(id) : '', k = w ? COOK[w] : undefined, a = g.asked, on = !!k && this.hands && this.is('calm') && (!a || a.id === 'ring:pot'), c = on ? k! : '雨'; if (c === this.lid.sign) return;
    this.lid.wear(c); if (on) fx?.gold([AT.lid[0], AT.lid[1], AT.lid[2] + 0.2], { n: 6, size: 0.8, quiet: true });
  }
  /** The two halves melt over the pot, large enough to be read. */
  private async melt(part: string, char: string): Promise<void> {
    const { ctx, g } = this, mid: V3 = [(AT.lid[0] + AT.hollow[0]) / 2, (AT.lid[1] + AT.hollow[1]) / 2 + 0.1, AT.lid[2] + 0.35], { at, k } = g.nearer(mid), size = 1.55 * k, q = ctx.cam.cam.quaternion.setFromRotationMatrix(ctx.cam.cam.matrixWorld), fade = g.patch(at, size, 2.0);
    fade(await ink.fuse(ctx, { parts: ['雨', part], result: char, place: { position: at, size, rotation: [q.x, q.y, q.z, q.w] } }));
  }
  private async cook(k: Kind): Promise<void> {
    const { ctx, g } = this, part = Object.keys(COOK).find((p) => COOK[p] === k)!; this.lid.clap(); for (let i = 0; i < 4; i++) audio.sfx('bubble', { gain: 0.35, pitch: i * 2, delay: i * 0.1, pan: g.pan(AT.pot) }); this.fire = 1.6; fx?.smoke([AT.pot[0], AT.pot[1] + 0.8, AT.pot[2]], { size: 0.5, n: 2 }); await this.melt(part, k); this.lid.clap(1.4); audio.sfx('rise', { gain: 0.5 }); await ctx.wait(0.25);
    if (k === '雷') { await this.thunder(); return; }
    g.mark('now', k); const first = !ctx.named('雲'); if (first && k === '雲') { audio.cue('word'); void ctx.name('雲', AT.mouth, { seconds: 1.8, reach: 12 }); }
    await this.w.come(k); if (k === '雲') { this.w.goto(this.is('up') ? null : [AT.lies[0], AT.lies[1] + 0.42, AT.lies[2]]); if (!this.is('up')) void ctx.cam.play('house', 2.0); await this.w.arrives(3.0); this.w.poke(0.6); audio.sfx('pof', { gain: 0.3, pitch: -6 }); }
    else if (k === '雪') { this.w.goto(null); await ctx.wait(1.4); void this.her.play('shiver'); void g.tell('d5.snow'); audio.sfx('snowfall', { gain: 0.5 }); }
    else { const [x, , z] = this.onFrog(); this.w.goto([x, 3.4, z]); await ctx.wait(1.2); void this.frog.play('gasp'); this.w.goto(this.onFrog()); await this.w.arrives(2); this.w.poke(1.6); audio.sfx('splash'); audio.sfx('ribbit', { pitch: 5, delay: 0.5 }); fx?.water([x, 0.3, z + 0.3], { n: 14, size: 0.8, quiet: true }); void this.frog.play('belly'); }
    g.progress();
  }
  private onFrog(): V3 { return [AT.frog[0], 0.62, AT.frog[2]]; }
  /** Anything else under the lid. It has its own opinion about each. */
  private async taste(sign: string): Promise<boolean> {
    const { ctx, g } = this, p = this.her.pos; this.lid.clap(1.2); audio.sfx('bubble', { gain: 0.4 }); await ctx.wait(0.45); const up: V3 = [p.x, p.y + 1.7, p.z + 0.3];
    if (sign === TAIL) { audio.sfx('zap'); fx?.sparkle([AT.hollow[0], AT.hollow[1], AT.hollow[2] + 0.3], { n: 9, size: 0.6 }); await ctx.wait(0.6); return true; }
    if (sign === '日') { await this.wedding(); return true; }
    if ('雨雲雪雫雷電'.includes(sign)) { audio.sfx('tok'); this.lid.clap(2); void g.tell('d5.lids'); await ctx.wait(0.8); return true; }
    if ('花桜春'.includes(sign)) { audio.sfx('pof'); fx?.petals(up, { n: 26, size: 2.2 }); } else if ('木林森竹葉椛'.includes(sign)) { audio.sfx('pof'); fx?.leaves(up, { n: 20, size: 1.8, green: sign !== '椛' }); } else if ('火炎'.includes(sign)) { audio.sfx('fire'); fx?.gold(up, { n: 22, size: 1.6 }); fx?.smoke(up, { size: 1.1, n: 3 }); } else if ('水川'.includes(sign)) { audio.sfx('splash'); fx?.water(up, { n: 20, size: 1.4 }); } else if ('月星'.includes(sign)) { audio.sfx('sparkle'); fx?.sparkle(up, { n: 16, size: 1.8 }); } else if ('鳥羽'.includes(sign)) { audio.sfx('wings'); fx?.feathers(up, { n: 14, size: 1.4 }); } else if ('紙手'.includes(sign)) { audio.sfx('page'); fx?.scraps(up, { n: 16, size: 1.4 }); } else { audio.sfx('pof', { pitch: -4 }); fx?.puff(up, { size: 0.9 }); }
    this.lid.clap(0.6); void this.rainSign(sign); await ctx.wait(0.8); return true;
  }
  private readonly fall8: number[] = []; private readonly at8 = new Float32Array(8); private rainT = -1; private rains = 0;
  /** Whatever stands under 雨, it rains. A small cloud brings it, and it falls on her: the sign itself, for as long as four seconds. */
  private async rainSign(sign: string): Promise<void> {
    const { ctx, any } = this, me = ++this.rains, there = any.here; for (const n of this.fall8) { this.ink.setOpacity(n, 0); this.ink.setChar(n, sign); } this.rainT = -1; if (there) any.poke(0.8); else { any.goto(null); await any.come('雪'); await any.arrives(1.6); } if (me !== this.rains) return;
    { const p = this.her.pos; ctx.app.lens.look([p.x, p.y + 0.95, p.z], RAIN_FOR + 0.6, 1.5); } this.rainT = 0; audio.sfx('snowfall', { gain: 0.4, pitch: 4 }); void this.her.play('surprise'); await ctx.wait(RAIN_FOR + 1.6); if (me !== this.rains || ctx.gone) return; this.rainT = -1; for (const n of this.fall8) this.ink.setOpacity(n, 0); any.rainOff();
  }
  /** Eight signs on their way down, one behind the other. */
  private raining(dt: number): void {
    if (this.rainT < 0) return; const T = (this.rainT += dt), c = this.any.pos, a = this.at8, floor = this.her.pos.y + 0.14, top = c.y - 0.20; for (let i = 0; i < RAIN; i++) {
      const q = T / 1.7 - i / RAIN, u = q - Math.floor(q), on = q > 0 && (Math.floor(q) + i / RAIN) * 1.7 < RAIN_FOR, w = Math.sin(this.t * 2.1 + i * 2.4) * 0.22, k = on ? Math.min(1, u * 8, (1 - u) * 6) : 0; a[0] = c.x + ((i * 0.382) % 1 - 0.5) * 1.25 + w * 0.15; a[1] = top - u * Math.max(0.3, top - floor); a[2] = c.z + 0.30 + (i % 3) * 0.04; a[3] = 0.40; a[4] = 0; a[5] = 0; a[6] = Math.sin(w); a[7] = Math.cos(w); this.ink.put(this.fall8[i], a); this.ink.setOpacity(this.fall8[i], k); }
  }

  // ═══════════════════════════════════════════════════════════════ 2: a cloud that carries one person, not gladly
  private async tooHigh(): Promise<void> { const { ctx, g, her } = this; her.settle('lookup'); audio.sfx('creak', { gain: 0.5 }); fx?.dust([AT.foot[0], UP - 0.5, HOUSE.front + 0.3], 'ground', { size: 0.3, n: 4 }); void g; await ctx.wait(0.7); her.settle('stand'); }
  private async ride(): Promise<void> {
    const { ctx, g, her, w } = this; if (this.is('up')) { w.poke(); audio.sfx('pof', { gain: 0.3, pitch: 6 }); void her.play('pat'); await ctx.wait(0.5); return; } if (this.riding) return; this.riding = true; this.busy = true; this.hands = false;
    await ctx.cutscene(async () => {
      w.goto([AT.lies[0], 0.42, AT.lies[2]]); await her.walkTo([AT.lies[0] - 0.85, 0, AT.lies[2] + 0.15], { face: AT.lies }); her.stop(); her.nav = null; /* no ground under her until she is up there: it pulled her feet down through the cloud */ her.hop(0.55); const x0 = her.pos.x, z0 = her.pos.z; void ctx.wait(0.18).then(() => { audio.sfx('pof', { pitch: -3 }); w.poke(1.4); }); await ctx.tween(0.34, (k) => { her.place([x0 + (AT.lies[0] - x0) * k, 0.80 * k, z0 + (AT.lies[2] + 0.06 - z0) * k], 0.4); }); w.load = 1; w.still = true; w.floor = 0; void g.fox.sit([AT.lies[0] + 0.1, 0, AT.lies[2] + 0.5], { pose: 'stand', look: her }); await ctx.wait(0.3); audio.sfx('creak', { pitch: 7, gain: 0.4 });
      // up it goes, and complains
      const a: V3 = [AT.lies[0], 0.42, AT.lies[2]], b: V3 = [AT.land[0] - 0.1, UP + 0.20, HOUSE.front + 0.55], q: V3 = [0, 0, 0]; audio.sfx('rise', { gain: 0.6 }); await ctx.tween(2.7, (k) => { const s = Math.sin(k * 9) * 0.05 * (1 - k); (q as [number, number, number])[0] = a[0] + (b[0] - a[0]) * k * k + s; (q as [number, number, number])[1] = a[1] + (b[1] - a[1]) * k - 0.12 * Math.sin(k * Math.PI * 3) * (1 - k); (q as [number, number, number])[2] = a[2] + (b[2] - a[2]) * k; w.goto([q[0], q[1], q[2]]); her.place([w.pos.x, w.pos.y + 0.36, w.pos.z + 0.06], 0.5 + k * 1.2); /* on it, not in it: one saw only her hat */ }, ease.inOut);
      her.hop(0.35); audio.sfx('step', { on: 'wood' }); const h0 = her.pos.clone(); await ctx.tween(0.36, (k) => { her.place([h0.x + (AT.land[0] - h0.x) * k, h0.y + (UP - h0.y) * k, h0.z + (AT.land[2] - h0.z) * k], 2.6); }); her.nav = ctx.nav; w.load = 0; w.poke(1.6); w.still = false; audio.sfx('pof', { pitch: 8, gain: 0.5 });
    }, { skip: true });
    her.nav = ctx.nav; this.riding = false; w.load = 0; w.still = false; w.goto(null); g.mark('up'); this.ways(); if (her.pos.y < UP - 0.2) her.place(AT.top, 2.6); this.free(); this.pulseAt = 0; g.confirm('雲', 'ride', { at: [AT.lies[0], 2.0, AT.lies[2]], quiet: true }); void this.drop().then(() => g.fox.follow());
  }
  /** Somebody has rolled it up, so that nobody comes. */
  private async drop(): Promise<void> { const { ctx } = this; await ctx.wait(0.25); audio.sfx('gravel', { gain: 0.5 }); for (let i = 0; i < 6; i++) audio.sfx('tok', { delay: i * 0.07, pitch: 8 - i, gain: 0.5 }); await ctx.tween(0.7, (k) => { this.ladder.scale.y = 0.07 + 0.93 * k; }, ease.back); this.ladder.scale.y = 1; }

  // ═══════════════════════════════════════════════════════════════ 3: the drum
  private beating = false;
  private async beat(): Promise<void> { if (this.beating || this.busy) return; this.beating = true; try { await this.strike(); } finally { this.beating = false; } }
  private async strike(): Promise<void> {
    const { ctx, g, her, w, drum } = this, k = w.kind, F = drum.face, top: V3 = [F[0], F[1] + 1.65, F[2] - 0.2]; if (this.is('cool')) { drum.roll(); audio.sfx('drum', { gain: 0.6 }); drum.snow = Math.max(0.55, drum.snow - 0.15); fx?.scraps([F[0], F[1] + 0.9, F[2]], { n: 8, size: 0.6, color: '#ffffff', quiet: true }); if (!this.is('cat')) void this.jolt(); await ctx.wait(0.6); return; }
    if (k === '雪') { await this.cool(); return; }
    if (k === '雫') { // the whole room is a bathtub, and a drum can swim
      this.busy = true; this.hands = false; await ctx.cutscene(async () => { w.goto(top); await w.arrives(2.5); w.goto([F[0], F[1] + 0.4, F[2] + 0.3]); await ctx.wait(0.5); audio.sfx('splash'); w.rainOff(); g.mark('now', ''); for (let i = 0; i < 5; i++) fx?.water([F[0] - 0.8 + i * 1.1, UP + 0.5, 0.3], { n: 12, size: 1.1, quiet: true }); await this.flood(); }, { skip: true }); this.water(0); if (her.pos.y > 1.5) her.place([her.pos.x, UP, her.pos.z]); her.nav = ctx.nav; void g.tell('d5.wet'); this.free(); return;
    }
    if (k === '雲') { w.goto([F[0], F[1] + 1.05, F[2] - 0.1]); await w.arrives(2.5); audio.sfx('scorch', { gain: 0.7 }); for (let i = 0; i < 5; i++) fx?.smoke([F[0] - 0.5 + i * 0.25, F[1] + 1.1, F[2] + 0.1], { size: 0.8, n: 1 }); await ctx.wait(0.5); w.rainOff(); g.mark('now', ''); void g.tell('d5.steam'); await ctx.wait(0.6); return; }
    // with bare hands
    void her.play('reach'); await ctx.wait(0.45); audio.sfx('scorch', { gain: 0.6 }); fx?.smoke([F[0] + 0.5, F[1], F[2] + 0.3], { size: 0.3, n: 1 }); void her.play('breath'); void g.tell('d5.hot'); await ctx.wait(1.4);
  }
  private tub!: Mesh;
  /** Water in the room, k metres high. Everything that can swim, swims. */
  private water(k: number): void { const y = UP + k; this.drum.swim = k * 0.62; this.lump.position.y = UP + 0.50 + k * 0.55; this.tub.visible = k > 0.01; this.tub.position.y = y; }
  private async flood(): Promise<void> { const { ctx, her } = this, y0 = her.pos.y, x = her.pos.x, z = her.pos.z, on = y0 > 1.5; her.stop(); her.nav = null; audio.sfx('pool'); await ctx.tween(1.0, (k) => { this.water(0.95 * k); if (on) her.place([x, y0 + 0.75 * k, z]); }); void this.her.play('surprise'); await ctx.tween(2.8, (k) => { const s = Math.sin(k * TAU2); this.water(0.95 + 0.05 * Math.sin(k * 19)); this.lump.position.x = AT.bed[0] + 0.12 + 0.35 * s; this.lump.rotation.y = s * 0.6; if (on) her.place([x - 0.3 * s, y0 + 0.75 + 0.04 * Math.sin(k * 17), z], 0.4 + s); }, ease.linear); audio.sfx('sink'); for (let i = 0; i < 4; i++) fx?.water([0.2 + i * 0.4, UP - 0.3, HOUSE.front + 0.5], { n: 14, size: 1, quiet: true }); await ctx.tween(1.0, (k) => { this.water(0.95 * (1 - k)); if (on) her.place([x, y0 + 0.75 * (1 - k), z]); }); this.lump.position.x = AT.bed[0] + 0.12; this.lump.rotation.y = 0; }
  private async cool(): Promise<void> {
    const { ctx, g, w, drum, her } = this, F = drum.face; this.busy = true; this.hands = false; await ctx.cutscene(async () => {
      void ctx.cam.play('room', 1.3); w.floor = F[1] + 0.7; w.goto([F[0], F[1] + 1.75, F[2] - 0.35]); void her.turnTo([F[0], F[2]]); await w.arrives(1.2); audio.sfx('scorch'); audio.sfx('melt', { delay: 0.3 }); for (let i = 0; i < 6; i++) void ctx.wait(i * 0.16).then(() => { fx?.smoke([F[0] - 0.55 + i * 0.22, F[1] + 0.8, F[2] + 0.2], { size: 0.65, n: 1 }); }); await ctx.tween(1.5, (k) => { drum.heat = 1 - k; drum.snow = Math.max(0, k * 1.5 - 0.5); }); drum.snow = 1; audio.yes(); audio.cue('word'); g.confirm('雪', 'drum', { at: [F[0], F[1] + 1.5, F[2]] }); void ctx.name('雪', F, { seconds: 1.8, reach: 9 }); void ctx.tween(1.6, (k) => { this.candle.power = k; }); audio.sfx('light', { gain: 0.4, delay: 0.5 }); await ctx.wait(0.5);
    }, { skip: true });
    drum.heat = 0; drum.snow = 1; this.candle.power = 1; g.mark('cool'); if (w.here) w.rainOff(); /* (it stayed over her and hung before the drawing, which is what she needs next) */ g.mark('now', ''); this.free(); void this.wakes();
  }
  /** The blanket stops trembling. Somebody looks out; thunder says something, and her drawing says the same: she hides again. All of it in the picture of the room, and nobody has to wait for it. */
  private async wakes(): Promise<void> {
    const { ctx } = this, on = (): boolean => this.step === 'cat' && !this.busy && !ctx.gone; void ctx.tween(1.0, (k) => { this.tremble = 1 - 0.95 * k; }); await ctx.wait(0.9); if (!on()) return; this.peek(true); audio.sfx('say', { who: 'child', pitch: 5, gain: 0.5 }); await ctx.wait(1.5); if (!on()) return; await this.roll(true); if (on()) this.tremble = 0.5;
    if (on() && ctx.cam.shot === ctx.cam.shots.room) void ctx.cam.play('house', 1.8);
  }
  /** Out of the blanket, or back under it. */
  private peek(on: boolean): void { const G = this.goro; if (on === G.visible) return; G.visible = on; if (on) { G.place([...AT.sit], 0); G.settle('sit'); void G.play('peek'); this.lump.scale.set(1, 0.55, 1); this.lump.position.y = UP + 0.46; } else { this.lump.scale.set(1, 1, 1); this.lump.position.y = UP + 0.50; } fx?.puff([AT.bed[0], UP + 0.8, -1.2], { size: 0.4, quiet: true }); audio.sfx('flutter', { gain: 0.5 }); }
  private async jolt(): Promise<void> { this.tremble = 2; await this.ctx.tween(1.6, (k) => { this.tremble = 2 - 1.5 * k; }); }
  private async knock(): Promise<void> { const { ctx } = this; void this.jolt(); audio.sfx('say', { who: 'child', pitch: 6, gain: 0.45 }); await this.say('girl', 'd5.scary'); await ctx.wait(0.2); }

  // ═══════════════════════════════════════════════════════════════ 4: ごろごろ
  /** He is out, working. */
  private async roll(big = false): Promise<void> {
    const { ctx, g } = this; audio.sfx('thunder', { gain: big ? 0.9 : 0.6, far: 0.7, pan: -0.15 }); this.sky.breath(1.2); void this.frog.play('belly'); if (!big && !this.is('cat')) void this.jolt(); void ctx.tween(0.5, (k) => { this.farK = k; }).then(async () => { await ctx.wait(2.6); await ctx.tween(1.2, (k) => { this.farK = 1 - k; }); }); g.saw('ごろごろ', 'window');
    if (!big) return; this.pulseAt = 0; void ctx.tween(0.9, (k) => { this.papK = k; }).then(async () => { await ctx.wait(3.2); await ctx.tween(1.0, (k) => { this.papK = 1 - k; }); }); this.peek(false); void this.jolt(); void this.frog.play('belly'); void this.say('far', 'd5.goro', 2.2); await ctx.wait(1.5); audio.sfx('ribbit', { pitch: -3 }); void this.say('frog', 'd5.navel', 1.4); void g.fox.do('back'); await ctx.wait(1.6); void g.tell('d5.navel');
  }
  /** The clouds in the window say it, and her drawing says it, sign by sign and in the same breath. For that one goes near: from outside nobody can read it. `room`: the drum with 雷, the window, the drawing and she are all in it. */
  private async both(asked = false): Promise<void> {
    const { ctx } = this, near = this.step === 'cat' && this.her.pos.y > 1.5 && !this.her.walking && (asked || !ctx.app.using), still = (): boolean => this.hands && !this.busy && !this.her.walking && !ctx.app.input.locked; if (near) { await ctx.cam.play('room', 1.2); if (!still()) { if (this.hands) void ctx.cam.play(this.home, 1.2); return; } }
    void this.roll(); if (this.step === 'cat') void ctx.tween(0.9, (k) => { this.papK = k; }).then(async () => { await ctx.wait(2.4); await ctx.tween(1.0, (k) => { this.papK = 1 - k; }); }); if (near) { const t = ctx.time; await ctx.until(() => !still() || ctx.time - t > 4.2); if (this.hands && !this.busy) void ctx.cam.play(this.home, 1.6); }
  }
  private puffs = 0; private itches = 0; private lone = 0;
  private pulseAt = 0; /** When she left the valley: a while later the picture opens again, up to the star. */ said = 1e9;
  /** Now and then the clouds say it again, as long as it is of use. */
  private pulse(): void { if (this.is('calm') && ++this.puffs % 4 === 0) fx?.smoke([AT.mouth[0] + 0.1, AT.mouth[1] - 0.2, AT.mouth[2]], { size: 0.75 + 0.25 * Math.sin(this.puffs), n: 1 }); if (!this.hands || this.busy || this.ctx.app.input.locked || this.ctx.app.lens.foot > 0.1 /* her bag is open: she is looking for a leaf, and the picture stays with the pot */) return; const s = this.step; if (s === 'dolls') { if (++this.puffs % 3 === 0 && this.stormy > 0.2) this.wind(2, 0.4 * this.stormy); if (this.right === 1 && this.puffs % 2 === 0) { this.dolls.tug(this.puffs % 4 ? 0 : 2, 1.1); audio.sfx('flutter', { gain: 0.25, pan: -0.6 }); } this.pulseAt += 1; if (this.right === DOLLS - 1 && ++this.itches % 4 === 0) { /* only one is left, and she looks for it in the whole yard (Nora): it cannot keep still */ const m = this.dolls.mid[FOX]; this.dolls.tug(FOX, 1.3); audio.sfx(this.itches % 8 ? 'sniff' : 'sneeze', { gain: 0.6, pitch: 5, pan: this.g.pan([m.x, m.y, m.z]) }); fx?.water([m.x, m.y - 0.25, m.z + 0.25], { n: 7, size: 0.4, quiet: true }); } if (this.pulseAt > 11) { this.pulseAt = 0; this.sky.breath(0.8, -0.2 + 0.4 * Math.abs(Math.sin(this.t)), 0.13); audio.sfx('thunder', { gain: 0.35, far: 0.9 }); } } else if (s === 'cat' || (s === 'drum' && this.is('up'))) { this.pulseAt += 1; if (this.pulseAt > (s === 'cat' ? 13 : 1e9)) { this.pulseAt = 0; void this.both(); } } else if (s === 'drum') this.pulseAt = 0; else { if (s === 'toy' && !this.valley.near && !this.her.walking && this.ctx.time - this.said > 14) { this.said = this.ctx.time + 1e6; void this.ctx.cam.play('line', 3.2); } if (s === 'toy' && ++this.lone === 50) void this.g.tell('d5.road'); if (s === 'toy' && !this.is('dome') && !this.valley.near && ++this.itches % 5 === 0) { /* 'nearly missed it, nothing pointed here' (Nora): in the glass on the low table it glitters until she has been there */ const [x, y, z] = AT.dome; fx?.sparkle([x, y + 0.35, z + 0.2], { n: 12, size: 0.8 }); audio.sfx('sparkle', { gain: 0.35, pitch: 7 }); } this.pulseAt += 1; if (this.pulseAt > 21) { this.pulseAt = 0; this.sky.breath(0.6); if (this.is('on')) audio.sfx('thunder', { pitch: -3, gain: 0.18, far: 1 }); } } }
  /** 雷. Father, but small. */
  private async thunder(): Promise<void> {
    const { ctx, g, cat, goro } = this; if (this.is('cat')) { audio.sfx('thunder', { pitch: 24, gain: 0.7 }); cat.nap = 0; cat.poke(0.7); fx?.puff(AT.mouth, { size: 0.7 }); await ctx.wait(1.2); cat.nap = 1; return; }
    if (!this.is('cool')) { // two thunders in one room
      await cat.come('雷'); const F = this.drum.face; cat.goto([-0.3, UP + 0.6, HOUSE.front + 0.6]); await cat.arrives(3); this.drum.roll(1.4); audio.sfx('drum', { gain: 0.7, pitch: -8 }); void this.jolt(); await ctx.wait(0.35); cat.poke(2); audio.sfx('fox', { pitch: 6 }); cat.goto([-3.2, 6.6, 2.0]); await ctx.wait(0.5); cat.rainOff(); void F; void g.tell('d5.shy'); return; }
    this.busy = true; this.hands = false; await ctx.cutscene(async () => {
      if (this.w.here) { this.w.rainOff(); g.mark('now', ''); } audio.hush(0.3, 0.5); void ctx.cam.play('room', 1.4); if (this.her.pos.y > 1.5) void this.her.walkTo([1.5, UP, 0.35], { face: AT.lap }); /* not before the bed: the cat is about to say something there */ await cat.come('雷'); audio.sfx('thunder', { pitch: 12, gain: 0.5 }); cat.goto([0.2, 7.2, 2.7]); await cat.arrives(0.55); cat.goto([2.1, UP + 0.9, 1.5]); await cat.arrives(0.9); audio.sfx('zap', { gain: 0.5 });
      this.peek(true); void goro.play('shiver'); goro.lookAt({ pos: cat.pos } as never); void this.say('girl', 'd5.scary', 1.8); await ctx.wait(0.75); cat.goto([AT.lap[0] - 0.55, UP + 0.62, -0.35]); await ctx.wait(0.55); this.lump.visible = false; goro.settle('sit'); void goro.play('surprise');
      // it turns twice, and lies down
      for (let i = 0; i < 2; i++) { cat.goto([AT.lap[0] + 0.24 * Math.cos(i * 2.6), AT.lap[1] + 0.20, AT.lap[2] + 0.14 * Math.sin(i * 2.6)]); cat.poke(0.4); audio.sfx('foxstep', { gain: 0.4 }); await ctx.wait(0.32); } cat.goto([...AT.lap]); await ctx.wait(0.3); void ctx.tween(0.7, (k) => { cat.nap = k; }); for (const d of [0.2, 1.2, 2.2]) audio.sfx('thunder', { pitch: 24, gain: 0.8, delay: d }); void ctx.tween(0.8, (k) => { this.nearK = k; }); void ctx.tween(0.8, (k) => { this.papK = k; }); await ctx.wait(1.0); // (it says it in gold beside the bed, and the drawing says it with it)
      goro.settle('hug'); void ctx.tween(0.7, (k) => { goro.charge = k; }, ease.back); audio.sfx('zap', { gain: 0.6, pitch: 4 }); fx?.sparkle([AT.lap[0], AT.lap[1] + 0.8, AT.lap[2] + 0.3], { n: 14, size: 0.9 }); audio.hush(1, 1.2); audio.cue('colour'); g.confirm('ごろごろ', 'cat', { at: [AT.lap[0], AT.lap[1] + 1.25, AT.lap[2] + 0.4] }); void ctx.name('雷', AT.lap, { seconds: 2.2, reach: 9 }); await ctx.wait(0.4);
    }, { skip: true });
    audio.hush(1, 0.3); goro.visible = true; this.lump.visible = false; cat.set('雷', [...AT.lap]); cat.nap = 1; g.mark('cat'); this.free(); void this.purrs();
  }
  /** What the two of them have to say to each other. */
  private async purrs(): Promise<void> {
    const { ctx, g, goro } = this; goro.settle('sit'); void goro.play('laugh'); audio.sfx('laugh', { pitch: 9 }); void this.say('girl', 'd5.sweet', 2.2); await ctx.wait(1.3); void g.tell('d5.goro'); g.keep('cloud', 'd5cloud', { at: [AT.lap[0], AT.lap[1] + 0.2, AT.lap[2]], r: 1.0 }); await ctx.wait(1.4); void this.say('girl', 'd5.cat', 1.8); goro.settle('pet'); this.goro.charge = 0.35; void ctx.tween(1.5, (k) => { this.nearK = Math.min(this.nearK, 1 - k); this.papK = Math.min(this.papK, 1 - k); });
  }
  private async greet(): Promise<void> { const { ctx, goro } = this; void this.her.play('bow'); void goro.play('nod'); audio.sfx('say', { who: 'child', pitch: 7, gain: 0.5 }); void ctx.tween(0.8, (k) => { goro.charge = 0.35 + 0.6 * Math.sin(k * Math.PI); }); await this.say('girl', this.is('tail') ? 'd5.sweet' : 'd5.cat', 1.6); }

  // ═══════════════════════════════════════════════════════════════ 5: a tail with a plug
  private async takeHook(): Promise<void> { const { ctx, g } = this; void this.her.play('take'); await ctx.wait(0.5); audio.sfx('clank', { gain: 0.4, pitch: 7 }); this.hook.visible = false; g.take({ id: TAIL, glyph: TAIL, here: true }, [AT.hook[0], AT.hook[1] + 0.3, AT.hook[2]]); g.show('put', { leaf: TAIL, to: 'cat', after: 0.4, until: () => this.is('tail') }); }
  private async tie(): Promise<void> {
    const { ctx, g, cat } = this; if (this.is('tail')) return; this.busy = true; this.hands = false; await ctx.cutscene(async () => {
      void ctx.cam.play('room', 1.0); const p = cat.pos, { at, k } = g.nearer([p.x, p.y + 0.35, p.z + 0.3]), size = 1.15 * k, q = ctx.cam.cam.quaternion.setFromRotationMatrix(ctx.cam.cam.matrixWorld), fade = g.patch(at, size, 2.2); fade(await ink.fuse(ctx, { parts: ['雷', TAIL], result: '電', place: { position: at, size, rotation: [q.x, q.y, q.z, q.w] }, seats: [{ x: 0.42, y: 0.45, size: 0.9 }, { x: 0.95, y: 0.85, size: 0.5 }] })); cat.nap = 0; cat.poke(1.2); audio.sfx('zap'); audio.sfx('thunder', { pitch: 24, gain: 0.6, delay: 0.2 }); g.confirm('電', 'cat', { at: [p.x, p.y + 1.1, p.z + 0.4] }); g.take('電', [p.x, p.y, p.z]); this.tail.plug.visible = true; void ctx.cam.play('house', 1.8); for (let i = 0; i < 4; i++) audio.sfx('zap', { gain: 0.3, pitch: 2 + i * 3, delay: 0.1 + i * 0.36 }); await ctx.tween(1.1, (e) => { this.grown = e; }, ease.back); audio.sfx('tok');
    }, { skip: true }); this.grown = 1; this.tail.plug.visible = true; cat.nap = 1; game.bag.remove(TAIL); g.mark('tail'); this.free();
  }
  private async takePlug(): Promise<void> { const { ctx, her } = this; if (!(await her.walkTo([this.rest[0] - 0.55, UP, this.rest[2]], { face: this.rest })) || this.step !== 'plug') return; void her.play('take'); await ctx.wait(0.75); this.carrying = true; audio.sfx('click'); this.g.mark('hand'); }
  /** She goes for the plug and brings it where it belongs, all in one. */
  private async fetch(): Promise<void> { this.g.mark('hand'); /* whoever closes the game on the way has it in her hand afterwards */ await this.takePlug(); if (!this.carrying || this.step !== 'plug') return; if (await this.her.walkTo([AT.socketHer[0], 0, AT.socketHer[1]], { face: AT.socket }) && this.carrying) await this.socket(); }
  private async socket(): Promise<void> {
    const { ctx, g, her } = this; if (this.is('plug')) { audio.sfx('zap', { gain: 0.4 }); fx?.sparkle(this.sock, { n: 6, size: 0.4, quiet: true }); await ctx.wait(0.4); return; } if (!this.is('tail') || !this.carrying) { void her.play('peek'); audio.sfx('zap', { gain: 0.35, pitch: 7 }); await ctx.wait(0.5); if (this.is('tail')) { fx?.sparkle([this.plugAt.x, this.plugAt.y, this.plugAt.z + 0.1], { n: 10, size: 0.5 }); audio.sfx('sparkle', { gain: 0.5 }); } void g.tell('d5.socket'); await ctx.wait(0.8); return; }
    this.busy = true; this.hands = false; await ctx.cutscene(async () => {
      await Promise.race([her.turnTo([AT.socket[0], AT.socket[2]]), ctx.wait(0.4)]); void her.play('reach'); await ctx.wait(0.3); const a = this.plugAt.clone(); this.inHand = 0; await ctx.tween(0.4, (k) => { this.plugAt.lerpVectors(a, v.set(...this.sock), k); }, ease.in); this.carrying = false; this.wire = 1; audio.sfx('screw', { gain: 0.6 }); audio.sfx('switch'); audio.sfx('zap', { delay: 0.2 }); fx?.sparkle(this.sock, { n: 12, size: 0.6 }); audio.yes(); await ctx.wait(0.4); void ctx.cam.play('sign', 1.8);
    }, { skip: true });
    this.carrying = false; this.wire = 1; g.mark('plug'); this.foxOnRoof(false); this.free();
    // nothing. One lamp coughs: it is still a weather house
    await ctx.wait(1.2); for (const k of [0.8, 0.35]) { if (this.step !== 'sign') return; audio.sfx('cough', { gain: 0.6, pitch: 4 }); audio.sfx('zap', { gain: 0.4, pitch: 8 }); this.sky.cough.value = k; await ctx.wait(0.14); this.sky.cough.value = 0; await ctx.wait(0.35); } void g.tell('d5.house');
  }
  /** A board that is lit and has been knocked at. */
  private async ring(i: number): Promise<void> { this.roof.knock(i, i % 2 ? 0.7 : -0.7); audio.sfx('zap', { gain: 0.3, pitch: i * 4 }); audio.beat(['で', 'ん', 'き'][i]); await this.ctx.wait(0.4); }
  private inHand = 1; private readonly sock: V3 = [AT.socket[0], AT.socket[1], AT.socket[2] + 0.22];

  // ═══════════════════════════════════════════════════════════════ 6: two drops
  private foxX = AT.roofFox[0];
  /** It wanted to be somewhere dry. There is a hole in the gutter. */
  private foxOnRoof(now: boolean): void { const f = this.g.fox; f.hide(); f.show([AT.roofFox[0], AT.roofFox[1] + 0.75, AT.roofFox[2]], 0.3); f.settle('sulk'); this.foxX = AT.roofFox[0]; if (!now) { audio.sfx('foxhop'); void f.do('shiver'); } }
  private dripping = false;
  private async wet(i: number): Promise<void> { if (this.dripping || this.busy) return; this.dripping = true; try { await this.drip(i); } finally { this.dripping = false; } }
  private async drip(i: number): Promise<void> {
    const { ctx, g } = this, s = this.step, S = AT.signSize, x = AT.sign[i] + 0.30 * S, y = AT.signY + 0.30 * S, z = AT.signZ + 0.14; this.roof.knock(i, i % 2 ? 0.6 : -0.6); if (s !== 'sign') ctx.app.lens.wide(2.6); audio.sfx('knock', { gain: 0.5, pan: g.pan([x, y, z]) }); g.saw('てんき', 'roof'); if (s !== 'sign') { // the wood is still wet from the storm: two drops come down by themselves
      await this.fall(x, y, z, y + 1.0); if (i === 1) { audio.sfx('plip', { pitch: 5 }); await ctx.wait(0.5); return; } this.roof.set(i, i ? 'ぎ' : 'で'); await ctx.wait(0.35); if (i === 0) { this.sky.cough.value = 0.4; this.roomLight = 0.25; audio.sfx('zap', { gain: 0.6 }); await ctx.wait(0.18); this.sky.cough.value = 0; this.roomLight = 0; } else { audio.sfx('sneeze', { pitch: -6, gain: 0.6 }); fx?.puff(AT.mouth, { size: 0.8 }); } await ctx.wait(0.9); this.roof.set(i, i ? 'き' : 'て'); audio.sfx('plip', { gain: 0.4 }); return; }
    const f = g.fox, x0 = this.foxX, x1 = AT.sign[i] + 0.1, y0 = AT.roofFox[1] + 0.75, top = AT.signY + 0.62 * S, right = i === 0; if (right) { this.busy = true; this.hands = false; }
    const hop = async (): Promise<void> => {
      void f.do('leap'); audio.sfx('foxhop'); await ctx.tween(0.45, (k) => { f.body.place([x0 + (x1 - x0) * k, y0 + (top - y0) * k + Math.sin(k * Math.PI) * 0.5, AT.roofFox[2]], x1 > x0 ? 1.2 : -1.2); }, ease.linear); this.roof.knock(i, 0.5); void f.body.turnTo(0.2); f.settle('stand'); await ctx.wait(0.15); void f.do('shake'); audio.sfx('leaves', { gain: 0.5 }); await ctx.wait(0.4); await this.fall(x, y, z, top + 0.2);
    };
    if (right) { await ctx.cutscene(hop, { skip: true }); await this.light(); return; }
    // the other two: the drops roll off, or the house sneezes. Her hands are free meanwhile
    await hop(); audio.sfx('no'); if (i === 1) { audio.sfx('plip', { pitch: 7 }); void g.tell('d5.rolls'); await ctx.wait(0.4); } else { this.roof.set(2, 'ぎ'); audio.sfx('inkdrop'); await ctx.wait(0.5); audio.sfx('sneeze', { pitch: -7 }); ctx.cam.shake(0.06); fx?.puff(AT.mouth, { size: 1.3 }); for (let n = 0; n < DOLLS; n++) this.dolls.tug(n, 0.6); void g.tell('d5.sneeze'); await ctx.wait(0.8); this.roof.set(2, 'き'); audio.sfx('plip'); }
    const x2 = f.at.x; audio.sfx('foxhop'); await ctx.tween(0.45, (k) => { f.body.place([x2 + (AT.roofFox[0] - x2) * k, top + (y0 - top) * k + Math.sin(k * Math.PI) * 0.4, AT.roofFox[2]], -1.2); }, ease.linear); f.settle('sulk'); for (const d of this.drops) d.m.visible = false; g.progress();
  }
  /** Two drops, one after the other. */
  async fall(x: number, y: number, z: number, from: number, size = 2): Promise<void> { const { ctx } = this; for (const [i, d] of this.drops.entries()) void ctx.wait(i * 0.22).then(async () => { d.m.visible = true; d.m.scale.setScalar(size); const X = x + (i ? 0.10 : -0.06), Y = y + (i ? 0.02 : -0.05); await ctx.tween(0.42, (k) => { d.m.position.set(X, from + (Y - from) * k * k, z + 0.03); }, ease.linear); d.m.visible = false; audio.sfx('inkdrop', { pitch: i * 3 }); fx?.water([X, Y, z + 0.05], { n: 4, size: 0.25, quiet: true }); }); await ctx.wait(0.70); }
  /** で. One second. Then the house takes a deep breath. */
  private async light(): Promise<void> {
    const { ctx, g } = this; this.roof.set(0, 'で'); this.roof.knock(0, 0.8); g.mark('on'); await ctx.cutscene(async () => {
      audio.yes(); audio.hush(0, 0.25); g.confirm('てんき', 'roof', { quiet: true }); g.confirm('でんき', 'roof', { at: [AT.sign[1], AT.signY + 1.3, AT.signZ] }); await ctx.wait(0.8); audio.sfx('breathe', { pitch: -7 }); this.cat.nap = 0; for (let i = 0; i < 3; i++) this.roof.knock(i, 0.7); await ctx.wait(0.65); audio.hush(1, 0.4);
      audio.sfx('light'); audio.sfx('flood', { delay: 0.1 }); void ctx.tween(0.5, (k) => { this.live = k; this.roomLight = k; }); void ctx.name('でんき', [2, UP + 1.5, 1], { seconds: 2.4, reach: 30 }); void ctx.mood.to(LIT, 3); void this.goro.play('joy'); void this.her.play('delight'); this.cat.nap = 1; void ctx.cam.play('line', 3.4); await ctx.wait(1.0);
    }, { skip: true });
    this.live = this.roomLight = 1; this.signText.set('でんき'); this.cat.nap = 1; audio.hush(1, 0.3); audio.mood('clear'); const f = g.fox; f.show([1.2, 0, 3.4], 0); f.follow(); this.ways(); this.free(); void this.lamps();
  }
  /** Lamp by lamp, round the first bend, faster, over the trees, until the last one is a star. Then her father comes home. She can go up the road under them. */
  private async lamps(): Promise<void> {
    const { ctx, g, sky } = this; await ctx.wait(0.6); audio.cue('lampline'); await ctx.tween(9.0, (k) => { sky.run = Math.max(0.001, Math.pow(k, 1.45)); }, ease.linear); audio.sfx('rin', { pitch: 12, far: 0.9, gain: 0.8 }); await ctx.tween(0.9, (k) => { sky.star = k; }, ease.back); g.keep('line', 'd5line'); await ctx.wait(1.2); await this.dad(); this.father.gone(); this.sky.run = this.sky.star = 1; if (!ctx.gone && this.hands && !this.busy && !this.is('dome') && !this.valley.near && !this.her.walking) g.seek(); /* the show is over: the dome the ribbon speaks of is small in this picture, so it shines once */
  }
  /** Father comes home. One sees his feet. */
  private async dad(): Promise<void> { const { ctx, g, father } = this; audio.sfx('giantstep', { pitch: -4 }); await father.step(0, -7.2, -6.5); this.goro.lookAt({ pos: father.feet[0].position } as never); await ctx.wait(0.5); audio.sfx('giantstep', { pitch: -6 }); await father.step(1, 10.2, -7.5); await ctx.wait(1.4); void this.say('dad', 'd5.father', 3); audio.sfx('thunder', { pitch: 5, gain: 0.35 }); void g.tell('d5.father'); await ctx.wait(1.6); void this.goro.play('wave'); await father.lift(0, 1.6, -3); await ctx.wait(0.2); await father.lift(1, 1.6, 3); await ctx.wait(0.4); }

  // ═══════════════════════════════════════════════════════════════ the rest
  /** Sun under the rain. Somebody is getting married. */
  private async wedding(): Promise<void> {
    const { ctx, g } = this; if (this.parade.on) return; audio.cue('secret'); fx?.gold(AT.mouth, { n: 16, size: 1.6 }); void ctx.mood.to({ rain: 0.40, light: '#ffe2ac', shade: '#5a5a94' }, 1.2); audio.loop('rain', 0.22, 1); if (this.her.pos.y < 1.5 || this.step === 'toy') void ctx.cam.play('wide', 1.6); await ctx.wait(1.4); const all = this.parade.go(); void this.says.folk.say('d5.wedding'); void g.fox.do('look'); await ctx.wait(1.6); void g.tell('d5.wedding'); g.mark('wedding');
    void all.then(async () => { if (ctx.gone) return; void ctx.mood.to(this.is('on') ? LIT : CLEAR, 2.5); audio.loop('rain', 0, 2); if (this.hands && !this.busy) void ctx.cam.play(this.home, 2.0); }); await ctx.wait(1.5);
  }
  private async dome(): Promise<void> { const { ctx } = this; if (!this.is('on')) { audio.sfx('glass', { gain: 0.4 }); void this.g.tell('d5.sleeps'); await ctx.wait(0.6); return; } await this.valley.enter(); }
  private async leave(): Promise<void> { const { ctx, g } = this; if (!this.is('on')) { void this.her.play('look'); void g.tell('d5.dark'); await ctx.wait(1.0); return; } this.hands = false; void this.her.play('bow'); await ctx.wait(0.8); g.mark('gone'); await g.next(); }

  // ═══════════════════════════════════════════════════════════════ the fox helps
  private help(): void {
    const { g } = this, open = (s: Step) => () => this.hands && this.step === s, next = (): number => { for (let i = 0; i < DOLLS; i++) if (i !== FOX && !this.is(`doll${i}`) && i !== RIGHT_WAY) return i; return FOX; };
    // "A thunder as small as a cat" is said in the picture of the room, where somebody looks out of her blanket: it stays there, the cat in her drawing is what the line means. The pot comes with the picture of the house, by itself (wakes)
    g.names({ 'goal.2-e.d': () => (this.ctx.cam.shot === this.ctx.cam.shots.room ? AT.picture : null) });
    g.hint({ id: 'dolls', open: open('dolls'), count: () => ({ of: DOLLS - 1, done: this.right - 1 }), about: { verb: 'turn', needs: 'はれ', funny: 'one of them has ears' }, look: () => ({ at: { pos: this.dolls.mid[next()] }, thing: next() === FOX ? 'white one with the ears' : 'white doll' }), think: () => ({ a: { pos: this.dolls.mid[RIGHT_WAY] }, aName: 'doll that hangs the right way round', b: { pos: this.dolls.mid[next()] }, bName: next() === FOX ? 'one with the ears' : 'one with its head down' }), show: () => this.pull(next()), act: () => true });
    g.hint({ id: 'ride', open: () => this.hands && this.step === 'cloud' && this.w.kind === '雲', about: { verb: 'ride', needs: '雲', funny: 'it sags, and complains' }, look: () => ({ at: { pos: this.w.pos }, thing: 'cloud that has lain down' }), think: () => ({ a: [AT.scroll[0] + 0.2, 2.1, AT.scroll[2]], aName: 'first picture on the scroll', b: { pos: this.w.pos }, bName: 'cloud' }), show: () => this.ride() });
    g.hint({ id: 'drum', open: open('drum'), about: { verb: 'cool', needs: '雪', kanji: 'ヨ under 雨 is snow', funny: 'a drop turns the room into a bathtub' }, look: () => ({ at: this.drum.face, thing: 'big drum' }), think: () => ({ a: [AT.scroll[0] + 0.2, 1.6, AT.scroll[2]], aName: 'second picture on the scroll', b: this.drum.face, bName: 'hot drum' }), show: () => this.use('drum') });
    g.hint({ id: 'hook', open: () => this.hands && this.step === 'tail' && !g.has(TAIL), look: () => ({ at: [AT.hook[0], AT.hook[1] + 0.1, AT.hook[2]], thing: 'hook on the floor' }), show: () => this.use('hookthing') });
    // where its tail is missing: the same empty golden leaf as everywhere
    const rear = { pos: new Vector3() }, hole = g.sheets.add({ at: [...AT.lap], shape: EMPTY, size: 0.36 }), bare = (): boolean => this.hands && this.step === 'tail'; hole.visible = false; hole.follow = rear;
    this.ctx.onUpdate(() => { const c = this.cat.pos; rear.pos.set(c.x + 0.44, c.y + 0.12, c.z + 0.36); const on = bare(); if (on === hole.visible) return; hole.grow = on ? 0.01 : 0; hole.touch(); if (on) void hole.growTo(1, 0.4); });
    const cat = g.receiver({ id: 'cat', at: rear, r: 0.62, stand: [AT.bedHer[0], AT.bedHer[2]], name: 'small thunder', when: bare, take: async (item) => { if (item === TAIL) { void this.tie(); return true; /* not awaited: the leaf would stick out under the cat all the while */ } this.cat.poke(); audio.sfx('thunder', { pitch: 24, gain: 0.6 }); return false; } });
    Object.assign(cat, { beckon: (on: boolean) => hole.beckon(on), preview: (sign: string) => { hole.set({ glyph: sign, shape: sign ? LEAF : EMPTY }); if (sign) { hole.grow = 1; hole.touch(); } } });
    g.hint({ id: 'tail', open: () => this.hands && this.step === 'tail' && g.has(TAIL), about: { verb: 'join', needs: '雷 + a hook', kanji: '電 is 雷 with a tail', funny: 'the tail has a plug' }, look: () => ({ at: { pos: this.cat.pos }, thing: 'small thunder' }), think: () => ({ a: [AT.picture[0], AT.picture[1] + 0.1, AT.picture[2]], aName: 'cat in her drawing', b: { pos: this.cat.pos }, bName: 'cat in her lap' }), sign: () => TAIL, show: async () => { await g.bring(cat, TAIL); } });
    g.hint({ id: 'plug', open: open('plug'), about: { verb: 'connect', needs: '電', kanji: 'the same sign on the post', funny: 'the tail gets longer and longer' }, look: () => (this.carrying ? { at: AT.socket, thing: 'two holes on the post' } : { at: { pos: this.plugAt }, thing: 'plug at the end of the tail' }), think: () => ({ a: { pos: this.plugAt }, aName: 'plug', b: AT.socket, bName: 'post with the blue plate' }), show: () => this.use(this.carrying ? 'socket' : 'plug') });
    g.hint({ id: 'sign', open: open('sign'), about: { verb: 'compare', needs: 'てんき / でんき', kanji: '電 is read でん', funny: 'the house sneezes' }, look: () => ({ at: [AT.sign[0], AT.signY, AT.signZ], thing: 'first sign on the roof' }), think: () => ({ a: [AT.plate[0], AT.plate[1] - 0.4, AT.plate[2]], aName: 'small word on the blue plate', b: [AT.sign[0], AT.signY, AT.signZ], bName: 'big word on the roof' }), act: (n: 1 | 2) => { g.fox.look(n === 1 ? [AT.sign[0], AT.signY, AT.signZ] : [AT.plate[0], AT.plate[1], AT.plate[2]]); void g.fox.do(n === 1 ? 'nod' : 'shake'); return true; }, show: () => this.use('roof:0') });
    g.hint({ id: 'valley0', open: () => this.hands && this.step === 'toy' && !this.is('dome'), look: () => ({ at: [AT.dome[0], AT.dome[1] + 0.3, AT.dome[2]], thing: 'glass dome on the low table' }), show: () => this.use('dome') }); g.hint({ id: 'way', open: () => this.hands && this.step === 'toy' && !this.valley.near, look: () => ({ at: AT.exit, thing: 'road with the lamps' }), show: () => this.use('exit') });
  }
  private use(id: string): void { const i = this.ctx.items.get(id); if (i) void this.ctx.app.use(i); }

  // ═══════════════════════════════════════════════════════════════ every frame
  private update(dt: number): void {
    const t = (this.t += dt), G = this.glows, F = this.gl, D = this.drum.face, lit = this.roomLight, pick = this.g, V = this.valley; G.set(F[10], AT.dome[0], AT.dome[1] + 0.16, AT.dome[2] + 0.1, 0.62, (0.16 + 0.30 * this.dim) * V.glow * lit, V.v.night ? 0.62 : 1, V.v.night ? 0.72 : 0.84, V.v.night ? 1 : 0.56); if (this.half.云.visible !== !pick.has('云')) this.half.云.visible = !pick.has('云'); if (this.half.ヨ.visible !== !pick.has('ヨ')) this.half.ヨ.visible = !pick.has('ヨ');
    this.raining(dt); this.two.update(); this.lidSays(); this.recipe(dt);
    // the blanket trembles, the drum rumbles
    if (this.lump.visible) { const k = this.tremble; this.lump.rotation.z = Math.sin(t * 31) * 0.010 * k; this.lump.scale.x = 1 + Math.sin(t * 27) * 0.008 * k; } if (this.drum.heat > 0.05) { this.rung += dt; if (this.rung > 2.7) { this.rung = 0; this.drum.roll(1.2 * this.drum.heat); if (this.is('calm')) audio.sfx('drum', { gain: this.is('up') ? 0.28 : 0.14, pitch: -7 }); } }
    // the tail: from the cat to where its end lies, hangs from her hand, or sits in the wall
    if (this.grown > 0) { const c = this.cat.pos, p = this.plugAt; if (this.wire || this.is('plug')) p.set(this.sock[0], this.sock[1], this.sock[2]); else if (this.carrying) { if (this.inHand) { const h = this.her; p.set(h.pos.x + Math.sin(h.yaw) * 0.30, h.pos.y + 0.42, h.pos.z + Math.cos(h.yaw) * 0.30); } } else p.set(this.rest[0], this.rest[1], this.rest[2]); A3[0] = c.x + 0.36; A3[1] = c.y; A3[2] = c.z + 0.02; B3[0] = p.x; B3[1] = p.y; B3[2] = p.z; const far = p.y < UP - 0.3; this.tail.lay(A3, B3, this.grown, this.live, far ? 0.1 : 0.35, far ? 3.4 : 1.2); const e = this.tail.end, q = this.tail.plug; q.position.set(e.x, e.y, e.z); if (this.is('plug') || this.wire) q.rotation.set(0, Math.PI, 0); else if (this.carrying) q.rotation.set(0, this.her.yaw, 0); else q.rotation.set(0, -1.9, 0); }
    { const p = lit * (1 - 0.80 * this.dim), p0 = p * (1 - this.dark); for (let i = 0; i < this.bulbs.length; i++) { const b = this.bulbs[i], q = i ? p : p0 * 0.5; if (b.power !== q) b.power = q; } const c = this.is('cool') ? 1 - 0.92 * this.dim : -1; if (c >= 0 && this.dimmed !== this.dim) { this.dimmed = this.dim; this.candle.power = c; } }
    { const e = this.is('calm') ? this.drum.heat : 0; if (e || this.hot) { this.hot += (e - this.hot) * Math.min(1, dt * 1.8); if (!e && this.hot < 0.01) this.hot = 0; this.drum.ember = this.hot; this.heatLight.power = this.hot * (0.80 + 0.20 * Math.sin(t * 3.1)) * (1 - 0.80 * this.dim); } }
    // writing in the air
    for (let i = 0; i < 4; i++) { const a = Math.max(0, Math.min(1, this.farK * 2.2 - i * 0.4)), b = Math.max(0, Math.min(1, this.nearK * 2.2 - i * 0.4)); if (this.seen[i] !== a) { this.seen[i] = a; this.ink.setOpacity(this.far4[i], a); } if (this.seen[i + 4] !== b) { this.seen[i + 4] = b; this.ink.setOpacity(this.near4[i], b); } const c = Math.max(0, Math.min(1, this.papK * 2.2 - i * 0.4)); if (this.seen[i + 8] !== c) { this.seen[i + 8] = c; this.ink.setOpacity(this.paper4[i], c); } }
    // lights
    this.fire += (0.55 - this.fire) * Math.min(1, dt * 0.8); const fl = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 5.3), calm = this.is('calm') ? 1 : 0.35; G.set(F[0], AT.stove[0], 0.36, AT.stove[2] + 1.0, 1.25, 0.55 * this.fire * fl * calm); { const to = calm === 1 ? 0 : 1; this.cold = this.cold < 0 ? to : this.cold + (to - this.cold) * Math.min(1, dt * 0.7); const p = this.cold < 0.01 ? 0 : this.cold * fl * Math.min(1.1, 0.35 + 0.75 * this.fire); if (this.stoveLight.power !== p) this.stoveLight.power = p; } { const hot = this.drum.heat, clue = this.step === 'cat' ? 0.26 + 0.08 * Math.sin(t * 2.6) : 0; /* hot: red. Afterwards, while she is looking for the small thunder, the sign on it is the recipe */ G.set(F[1], D[0], D[1], D[2] + 0.15, hot > 0.02 ? 1.7 : 1.5, hot > 0.02 ? 0.60 * hot * fl * (this.is('up') ? 1 : 0.5) : clue, 1, hot > 0.02 ? 0.36 : 0.80, hot > 0.02 ? 0.14 : 0.42); } const c = this.cat; G.set(F[2], c.pos.x, c.pos.y + 0.1, c.pos.z + 0.2, 0.95, c.kind ? 0.12 + 0.05 * Math.sin(t * 2.2) + 0.10 * this.live : 0, 0.72, 0.60, 1);
    { const cmp = this.step === 'sign' ? 0.30 + 0.09 * Math.sin(t * 2.6) : 0; G.set(F[9], AT.plate[0], AT.plate[1] - 0.12, AT.plate[2] + 0.2, 1.15, cmp, 1, 0.82, 0.46); } /* what the roof has to say stands on the post */ G.set(F[3], 2.4, UP + 1.7, -0.4, 4.6, 0.12 * lit * fl * (1 - this.dim) * (1 - this.dark), 1, 0.74, 0.36); G.set(F[4], 1.4, 1.7, 1.9, 3.4, 0.10 * lit, 1, 0.70, 0.36); for (let i = 0; i < 3; i++) G.set(F[5 + i], AT.sign[i], AT.signY, AT.signZ + 0.3, 1.45, 0.24 * lit * (0.93 + 0.07 * Math.sin(t * 3 + i * 2)), 1, 0.80, 0.42); G.set(F[8], this.plugAt.x, this.plugAt.y, this.plugAt.z + 0.1, 0.7, this.grown > 0.5 ? 0.20 + 0.25 * this.live + 0.08 * Math.sin(t * 5) : 0, 0.9, 0.80, 0.5); 
    this.goro.visible && this.goro.charge > 0.3 && !this.busy ? (this.goro.charge = 0.22 + 0.10 * Math.sin(t * 1.7)) : 0; void w3;
  }
  private readonly seen = new Float32Array(12); private dimmed = 0;
}
/** So many signs fall at once, and for so long. */
const RAIN = 8, RAIN_FOR = 4.2;
/** The scroll is a recipe: large enough to be read from where the pot is. */
const SCROLL = 1.28;
/** Left of this she is not in the picture `house`. */
const WEST = -8.2;
const TAU2 = Math.PI * 2, A3: [number, number, number] = [0, 0, 0], B3: [number, number, number] = [0, 0, 0];
