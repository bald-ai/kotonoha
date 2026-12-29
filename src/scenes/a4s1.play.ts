/**
 * The garden as a puzzle. The state is a4s1.model.ts; this file lets her change it, and turns every change into weather.
 *
 *   move(what, from)     the one door: every action goes through apply(), is saved at once, and then the world follows
 *   zones(state)         what every zone of the season engine should be. Used the same way live (a front runs out from `from`) and after a reload
 *   follow(was, live)    what else a change does: ice, crystal, fruit, vines, writing, the whole year
 */
import { Object3D, Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import type { Courier } from '../chars';
import type { V2 } from '../kit/geo';
import { ease } from '../core/ease';
import type { NavLink, NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { game, stage, type Stage } from '../game';
import { EMPTY, type Sheet } from '../game/sheets';
import type { Target } from '../game/stage';
import { clamp, curve, Geo, inPoly, lerp, smoothstep, type V3 } from '../kit/geo';
import { AT, LEDGE, POND, QUARTERS, TOP, WATER, inPond, isle, land, quarterOf, shore, type Quarter } from './a4s1.data';
import type { Land } from './a4s1.land';
import { apply, ice, need, present, seasonOf, seasonsOf, sentence, solved, start, TREES, ways, YEAR, type Garden, type Move, type PlaceId, type Sign } from './a4s1.model';
import { plateOf } from './a4s1.plants';
import { NONE, type SeaMats, type Seasons, type States } from './a4s1.season';
import { FUSED, HALF, MORE, PAPER_INK, Plates, SUMI, Writing, type Block } from './a4s1.signs';
import { GOLD } from './a4s1.sky';
import { BOX, boxLid, FRUIT, PANEL, panelAt, persimmon, type Faces } from './a4s1.things';
import { SGeo } from './a4s1.season';

const P = (x: number, y: number, z: number): V3 => [x, y, z];
/** Where the foot of a season tree is. */
export const foot = (q: Quarter): V3 => { const p = AT[q]; return [p[0], q === 'N' ? LEDGE : land(p[0], p[2]), p[2]]; };
const plateAt = (q: Quarter): V3 => { const f = foot(q), p = plateOf(q); return [f[0] + p[0], f[1] + p[1], f[2] + p[2] + 0.075]; };
/** She stands beside the plate, never in front of it. */
const STAND: Readonly<Record<Quarter, V3>> = { S: [0.75, 0, 8.35], E: [9.75, 0, 5.75], W: [-9.85, 0, 7.35], N: [3.55, LEDGE, -5.45] };
const HOME: Readonly<Record<Quarter, PlaceId>> = { S: 'A', E: 'A', W: 'W', N: 'N' };
const num = (s: Sign | ''): number => (s ? YEAR.indexOf(s) : NONE);

/** What every zone should be. `ever` = seasons that have been here: their paintings leave a ghost. `here` = the quarter she stands in. */
export function zones(s: Garden, ever: string, here: Quarter): States {
  const q = seasonsOf(s.t), all = solved(s), now = present(s.t), diff = (a: Quarter, b: Quarter): number => (!q[a] || !q[b] || q[a] === q[b] ? NONE : all ? 1 : 0), out: States = {};
  for (const k of QUARTERS) { out[k] = num(q[k]); out[`crown${k}`] = num(s.t[k]); }
  YEAR.forEach((w, i) => { out[`panel${i}` as 'panel0'] = now.includes(w) ? 0 : ever.includes(w) ? 1 : NONE; });
  out.mistSE = diff('S', 'E'); out.mistSW = diff('S', 'W'); out.mistSN = diff('S', 'N'); out.mistEN = diff('E', 'N'); out.mistWN = diff('W', 'N');
  out.sky = all ? GOLD : num(q[here]); out.ice = s.mark ? 1 : NONE; out.bed = s.planted ? num(q.E) : NONE;
  return out;
}

export interface Parts { sea: Seasons; mats: SeaMats; land: Land; faces: Faces; blossom: V3; panels: readonly Mesh[] }
/** What the people of the garden are told. a4s1.life.ts listens. */
export interface Ears { changed?(was: Garden, live: boolean, from: V3 | null): void; plate?(awake: boolean, live: boolean): void; sown?(ok: boolean, season: number): void; fruit?(at: 'grows' | 'snip' | 'plop' | 'bear' | 'eaten'): void; year?(): Promise<void> | void; /** she stands in front of the screen with the whole year behind her */ top?(): Promise<void> | void }

/** What the white garden draws firmly (x, z, metres round it) and how much of the rest is there: the stone; the first tree; everything. */
const STONE = [-3.9, 8.3, 3.0, 0.10] as const, TREE = [1.7, 7.1, 3.4, 0.17] as const, FREE = [1.7, 7.1, 3.4, 0.36] as const;
type FruitAt = 'none' | 'tree' | 'moving' | 'bear' | 'gone';
const PANELS = ['panel0', 'panel1', 'panel2', 'panel3'] as const;

const nowhere = (): { x?: number; z?: number } => ({}); // (out here: the store remembers it, and with it everything it can see)
export class Play {
  readonly g: Stage;
  private state: Garden = start();
  /** The season of every quarter, kept with the state: asked many times in every frame. */
  now: Record<Quarter, Sign | ''> = seasonsOf(this.state.t);
  private version = 0;
  get s(): Garden { return this.state; }
  set s(v: Garden) { this.state = v; this.now = seasonsOf(v.t); this.version++; }
  ever = '';
  ears: Ears = {};
  /** The quarter whose sky we see. */
  under: Quarter = 'S';
  readonly text: { writer: Block; board: Block; box: Block; lid: Block; tag: Block };
  readonly plates: Plates;
  readonly fruit: Mesh;
  fruitAt: FruitAt = 'none';
  /** Used by the camera and the eyes of everybody while it rolls. */
  readonly fruitPos = { pos: new Vector3() };
  private readonly crystal: Mesh; private glint = 0;
  private crystalAt: 'none' | 'falling' | 'rest' | 'melting' = 'none';
  private readonly lid: Mesh;
  private readonly seed: Mesh;
  private carrying = false; /** She has the seed in her arms. */ get hasSeed(): boolean { return this.carrying; }
  private bedBusy = false;
  readonly iceNav: NavPiece;
  private readonly tunnel: NavLink;
  private readonly vines: NavLink;
  /** The way on, behind the screen. */
  private readonly beyond: NavPiece;
  private run = 0;
  private readonly speed0: number;
  private readonly found = new Map<Sign, Sheet>();
  /** Where this leaf hangs: the fox looks at the leaf, not at the tree below it. */
  leafAt(w: Sign): V3 | null { const s = this.found.get(w); return s ? [s.pos.x, s.pos.y, s.pos.z] : null; }
  private opened = false;
  /** She has earned the first leaf but not got it yet. */
  owed = false;
  /** She has seen the year: the last scene of this place has begun. */
  private ended = false;

  constructor(readonly ctx: SceneCtx, readonly p: Parts) {
    const { faces } = p, g = (this.g = stage(ctx));
    this.speed0 = ctx.player.speed;
    // ---- writing
    const w = new Writing(ctx, 86);
    this.text = {
      writer: w.block({ ...faces.writer, w: faces.writer.w * 0.97 }, { room: 14, max: 0.70 }), board: w.block(faces.board, { room: 8, max: 0.40, color: PAPER_INK }), box: w.block(faces.box, { room: 9, max: 0.30, color: PAPER_INK }),
      lid: w.block({ at: P(0, 0, 0), normal: P(0, 0, 1), up: P(0, 1, 0), w: 0.5, h: 0.5 }, { room: 1, max: 0.5, color: SUMI, style: 'ink' }), tag: w.block(faces.tag, { room: 1, max: 0.64, color: SUMI, style: 'ink' }),
    };
    this.plates = new Plates(w, QUARTERS.map(plateAt), p.sea.uniforms.uGap);
    this.text.box.set('中に\nたねが ある。'); this.text.tag.set('水');
    this.panel = YEAR.map((s, i) => { const [r, c, b] = i === 3 ? [0.96, 0.95, 0.90] : SUMI; return w.g.add(s, { position: [0, 0, 0], size: 0.44, opacity: 0, style: 'paint', color: [r, c, b] }); }); this.paper = w.g; YEAR.forEach((_, i) => this.panelSign(i));
    g.sign({ id: 'lid', text: '春', at: faces.lid.at, size: 0.5, drawn: false, touch: false, notice: 4 }); 
    const later = this.later; later.push(g.sign({ id: 'pole', text: '高', at: faces.pole.at, size: 0.46, style: 'ink', color: '#1b191d', notice: 7, when: () => this.ever !== '' }));
    // the old stone at the gate: four lines from top to bottom, right to left. Somebody's handwriting
    ['言葉は', '小さい葉。', '一つ、', 'また一つ。'].forEach((line, i) => { const f = faces.old, S = 0.168, n = [...line].length; later.push(g.sign({ id: `old${i}`, text: line, at: [f.at[0] + (1.5 - i) * 0.205, f.at[1] + 0.40 - (n * S) / 2, f.at[2] + 0.008 - (1.5 - i) * 0.010], size: S, yaw: 0.05, vertical: true, style: 'paint', color: '#efe3c4', touch: false, where: 'old', notice: 5, when: () => this.ever !== '' })); });
    this.readable('old', [faces.old.at[0], faces.old.at[1] - 0.1, faces.old.at[2]], () => '言葉は 小さい 葉。一つ、また 一つ。', 0.62, () => { this.show('old', 7); }, () => this.ever !== '');
    this.readable('box', faces.box.at, () => '中に たねが ある。', 0.8, () => this.openBox(), () => this.ever !== '');
    this.readable('writer', faces.writer.at, () => this.text.writer.text, 1.6);
    this.readable('board', faces.board.at, () => this.text.board.text, 0.9);
    this.readable('tag', faces.tag.at, () => this.text.tag.text, 0.42, undefined, () => this.crystalAt !== 'rest');

    // ---- the four trees, and on each the place that waits for a leaf
    for (const q of QUARTERS) { this.tree(q); const a = plateAt(q); this.gaps[q] = g.sheets.add({ at: P(a[0] + HALF.w / 2 + HALF.gap, a[1] + HALF.h * 0.42, a[2] + 0.012), shape: EMPTY, size: 0.70, face: false, visible: false }); }
    // ---- the plate that wakes a stone
    const f = faces.plate;
    g.sign({ id: 'stone', text: '石が', at: [f.at[0] - 0.70, f.at[1], f.at[2] + 0.01], size: 0.42, yaw: 0.06, style: 'paint', color: '#f2cc70', where: 'plate' });
    g.sign({ id: 'stop', text: '。', at: [f.at[0] + 1.02, f.at[1], f.at[2] - 0.04], size: 0.42, yaw: 0.06, style: 'paint', color: '#f2cc70', touch: false });
    g.plate({ id: 'gardener', at: [f.at[0] + 0.28, f.at[1], f.at[2] + 0.03], stand: [f.at[0] + 1.62, f.at[2] + 0.75], sides: ['ある', 'いる'], size: 0.42, yaw: 0.06, style: 'ink', color: '#1b191d', turn: (k) => this.tip(k), turned: (word, live) => { const awake = word === 'いる'; if (live) this.move({ do: 'plate' }, null); else this.s = { ...this.s, awake }; this.ears.plate?.(awake, live); } });
    { const b = new Geo(5); b.box(0.94, 0.52, 0.035, { kind: 'wood', color: '#e9d9b4', bevel: 0.012, word: 63 }).move(0, -0.26, 0); b.sphere(0.035, { seg: 8, kind: 'gold', color: '#e3b653', word: 63 }).move(0, 0.22, 0.03); this.board = ctx.prop(b, { shadow: false }); this.board.position.set(f.at[0] + 0.28, f.at[1], f.at[2] - 0.005); this.board.rotation.y = 0.06; }

    // ---- the pond: a crystal that wants to become a stroke
    { const c = new Geo(6); crystal(c); this.crystal = ctx.prop(c, { shadow: false }); this.crystal.visible = false; }
    ctx.interact({ id: 'crystal', at: { position: this.crystal.position }, r: 0.55, stand: [AT.tag[0] + 0.55, AT.tag[2] + 1.15], priority: 0.4, when: () => this.crystalAt === 'rest', use: () => this.freeze() });
    ctx.interact({ id: 'crystal:tag', at: faces.tag.at, r: 0.42, stand: [AT.tag[0] + 0.55, AT.tag[2] + 1.15], quiet: true, priority: 0.2, when: () => this.crystalAt === 'rest', use: () => this.freeze() }); // (the sign it lies on: the fox looks there, and whoever clicks on the sign means the same)

    // ---- seed box and bed
    { const l = new SGeo(7); boxLid(l); this.lid = ctx.prop(l.bake(), { material: p.mats.solid.material, depth: p.mats.solid.depth, shadow: false }); const b = faces.lid, y = BOX.yaw; this.lid.position.set(b.at[0] - Math.sin(y) * (BOX.d / 2 + 0.02), b.at[1] + 0.01, b.at[2] - Math.cos(y) * (BOX.d / 2 + 0.02)); this.lid.rotation.y = y; this.lidTo(0); }
    { const d = new Geo(8); d.lathe([[0, 0], [0.09, 0.03], [0.155, 0.13], [0.14, 0.27], [0.06, 0.37], [0, 0.39]], { sides: 12, kind: 'matte', color: '#8a4f2c', word: 63, line: 'bold' }).scale(1, 1, 0.55).move(0, -0.18, 0); this.seed = ctx.prop(d, { shadow: false }); this.seed.visible = false; }
    this.text.lid.set('春'); this.lidText();
    const by = land(AT.bed[0], AT.bed[2]);
    ctx.interact({ id: 'bed', at: [AT.bed[0], by + 0.15, AT.bed[2]], r: 0.95, stand: [AT.bed[0] - 0.55, AT.bed[2] + 1.75], priority: -0.1, when: () => !this.s.planted && !this.bedBusy && this.reach('A'), not: () => (this.s.planted ? 'not.4-1.bed' : null), use: () => this.sow() });

    // ---- the fruit
    { const h = new SGeo(9); persimmon(h); this.fruit = ctx.prop(new Geo(9).box(0.01, 0.01, 0.01) && h.bake(), { shadow: 'live' }); this.fruit.visible = false; }
    ctx.interact({ id: 'persimmon', at: { position: this.fruit.position }, r: 0.95, stand: [FRUIT[0] - 0.35, FRUIT[2] + 1.5], when: () => this.fruitAt === 'tree' && this.reach('A'), use: () => this.snip() });

    // ---- leaves she finds
    // (each goes by the season that has REACHED its place: the state is ahead of the picture while a front is still on its way)
    const planted = (is: boolean) => this.s.planted && is, B = AT.bed;
    this.leaf('春', { at: p.blossom, size: 0.46, cord: 0.16, when: (here) => here === 3, reach: 'I', stand: [AT.plum[0] + 0.75, AT.plum[2] + 0.95], near: 1.4 });
    this.leaf('夏', { at: P(B[0] + 0.02, by + 1.02, B[2] + 0.1), size: 0.46, when: (here) => planted(here === 0), after: 1.6, reach: 'A', stand: [B[0] - 0.4, B[2] + 1.7], near: 1.6 });
    this.leaf('秋', { at: P(B[0] + 0.05, by + 3.75, B[2] + 0.3), size: 0.50, tint: '#e2622b', when: (here) => planted(here === 1), after: 1.3, reach: 'A', stand: [B[0] + 0.1, B[2] + 1.75], near: 1.8, high: true });

    // The tall tree in the round bed is what the ribbon speaks about, and its season hangs at the board to the right of it: a season let go on the tree itself is that board's (Alena, 29 December: "it flew back without a word")
    { const spot = { x: 0, y: 0 }, cam = ctx.cam; g.catch = (sign, x, y, hit) => { if (hit || this.ended || !this.s.planted || !YEAR.includes(sign as Sign)) return null; const e = g.targets.find((t) => t.id === 'ring:E'); if (!e?.active()) return null; for (const h of [0.7, 1.7, 2.7, 3.7]) if (cam.project(B[0], by + h, B[2], spot) && Math.hypot(spot.x - x, spot.y - y) < Math.max(34, 0.8 * cam.pixelsPerMetre(B[0], by + h, B[2]))) return e; return null; }; }

    // ---- ways
    this.floors();
    this.iceNav = ctx.nav.area(pondFloor(), (x, z) => (shore(x, z) > 0.12 ? land(x, z) : isle(x, z) < 1.05 ? Math.max(WATER, land(x, z)) : WATER), { on: false });
    this.tunnel = ctx.nav.link([AT.cave[0], land(AT.cave[0], -2.9), -2.95], [-7.35, LEDGE, -6.4], { kind: 'ride', seconds: 2, on: false });
    this.tunnel.run = (who, back) => this.through(who as { pos: Vector3; yaw: number; gait: number; walked: number }, back);
    this.beyond = ctx.nav.area([[AT.screen[0] - 1.3, -9.7], [AT.screen[0] + 1.3, -9.7], [AT.screen[0] + 1.1, -12.4], [AT.screen[0] - 1.1, -12.4]], TOP, { on: false });
    this.vines = ctx.nav.link([AT.vines[0], LEDGE, AT.vines[2] + 0.75], [AT.vines[0], TOP, AT.vines[2] - 0.95], { kind: 'climb', seconds: 2.4, on: false });
    ctx.interact({ id: 'vines', at: [AT.vines[0], LEDGE + 1.5, AT.vines[2] + 0.3], r: 1.0, stand: [AT.vines[0], LEDGE, AT.vines[2] + 0.85], priority: -0.2, when: () => this.at_ === 'N', not: () => (this.s.t.N ? null : { say: 'not.4-1.vines', why: 'later' }), use: () => this.climb() });
    ctx.interact({ id: 'screen', at: [AT.screen[0], TOP + 1.4, AT.screen[2] + 0.1], r: 1.7, stand: [AT.screen[0], TOP, AT.screen[2] + 0.75], priority: -0.3, when: () => solved(this.s) && (this.at_ === 'T' || this.vines.on), not: () => (solved(this.s) ? null : { say: 'not.4-1.screen', why: 'later' }), use: () => (this.at_ === 'T' ? this.leave() : undefined) }); // (from down there, too: the ribbon says "climb up to the screen and go through it", and one click on the screen does both)
    ctx.onUpdate((dt) => this.update(dt));
    ctx.on('scene:enter', () => this.storey()); ctx.on('leaf:near', (e) => { this.nearLeaf = e.id; });
    ctx.own({ dispose: () => { this.wayOut?.(); ctx.player.speed = this.speed0; ctx.player.surface = 'ground'; } });
  }
  private readonly gaps = {} as Record<Quarter, Sheet>; private readonly goldAt = {} as Record<Quarter, Vector3>;
  /** 0..1: how far the writing of the garden is there. */ private waking = 0; private readonly later: { opacity(k: number): void }[] = [];
  /** The stone has given her his leaf: from now on there is something to do with trees. */
  get ready(): boolean { return this.ever !== '' || (this.s.got !== '' && game.bag.has('冬')); }
  /**
   * Nothing is there before she can do something with it. First one stone with one word. With the first leaf in her hand the trees she can reach wait for it. With the first season everything else:
   * the word of the pond, the box, the stone that writes down what time of year it is. A tree across the water carries no sign before there is a way.
   */
  private rouse(dt: number, live = true): void {
    const s = this.s, any = this.ever !== '', u = this.p.sea.uniforms.uMeant.value, k = live ? 1 - Math.exp(-dt * 2.2) : 1, on = any ? 1 : 0;
    if (this.waking !== on || !live) { this.waking = live ? Math.min(1, this.waking + dt / 1.4) : on; const w = this.waking; for (const b of [this.text.tag, this.text.box, this.text.lid]) b.come(w); for (const b of this.later) b.opacity(w); }
    const go = this.ready, [x, z, r, hint] = any ? FREE : go ? TREE : STONE; u.x += (x - u.x) * k; u.y += (z - u.y) * k; u.z += (r - u.z) * k; u.w += (hint - u.w) * k;
    const id = this.nearLeaf ?? game.held(), leaf = id ? game.bag.glyph(id) : '', mine = YEAR.includes(leaf as Sign);
    for (const q of QUARTERS) {
      const on2 = s.t[q] !== '' || (go && !this.ended && this.reach(HOME[q])); this.plates.awake(q, on2 ? 1 : 0); const e = this.gaps[q], w = on2 && !s.t[q] && this.busy !== q && this.plates.waits(q) && this.hungry(q);
      this.gape(e, w, live, mine); if (w) this.g.sheets.middle(e, this.goldAt[q]); }
    // the earth waits, too, as long as she has the seed in her arms
    this.gape(this.hole ??= this.g.sheets.add({ at: P(AT.bed[0], land(AT.bed[0], AT.bed[2]) + 0.10, AT.bed[2] - 0.55), shape: EMPTY, size: 1.15, face: false, lean: 1.35, visible: false }), this.carrying && !this.bedBusy, live, true);
  }
  private hole: Sheet | null = null;
  /** A place where a leaf is missing: it opens, it calls, it is gone. */
  private gape(e: Sheet, w: boolean, live: boolean, call: boolean): void {
    if (e.visible !== w) { e.set({ visible: w }); if (w) { e.grow = live ? 0.01 : 1; e.touch(); if (live) void e.growTo(1, 0.45); } }
    if (w) e.beckon(call);
  }
  /** The second rule of the garden, shown once, as soon as there is a leaf for it. */
  teach(): void { if (this.ready && this.ever === '') this.g.show('season', { leaf: '冬', to: 'ring:S', until: () => this.ever !== '', after: 1.4 }); }
  /** A tree waits for a leaf while there is one for it: at first both that she can reach; later the one whose season is asked for now (a4s1.model.ts, need). */
  private hungry(q: Quarter): boolean { const n = need(this.s); return n === 'hang' ? q === 'S' || q === 'E' : n === 'thaw' || n === 'warm' || n === 'ripen' ? q === 'E' : n === 'winter' ? q === 'S' : n === 'wake' ? q === 'W' : n === 'vines' ? q === 'N' : n === 'more'; }
  private readonly board: Mesh;
  private readonly panel: number[];
  private readonly paper: Writing['g'];
  /** Each painting is signed with its season, in the upper corner where a painter writes. It moves with its panel. */
  private panelSign(i: number): void { const m = this.p.panels[i], y = m.rotation.y, a = panelAt(i).at; this.p.sea.uniforms.uPan.value.set([a[0], a[2], m.position.x, y], i * 4); const c = Math.cos(y), s = Math.sin(y), x = PANEL.w / 2 - 0.36, z = 0.095; this.paper.place(this.panel[i], [m.position.x + x * c + z * s, m.position.y + PANEL.h - 0.46, m.position.z + z * c - x * s], [0, Math.sin(y / 2), 0, Math.cos(y / 2)], 0.44); }

  // ───────────────────────────────────────── state

  /** Which place she stands in, as the model counts them. */
  place(p: { x: number; y: number; z: number } = this.ctx.player.pos): PlaceId {
    if (p.y > TOP - 1) return 'T'; if (p.y > 1.7 && p.z < -4) return 'N';
    if (p.x < -8.2 && !inPond(p.x, p.z)) return 'W';
    return isle(p.x, p.z) < 1.1 || inPond(p.x, p.z) ? 'I' : 'A';
  }
  /** Can she walk there now? */
  reach(to: PlaceId): boolean {
    const here = this.at_; if (here === to) return true;
    if (here !== this.from || this.version !== this.of) { // worked out again only when she or the garden has changed
      this.from = here; this.of = this.version; const w = ways(this.s); let at: PlaceId[] = [here], all: string = here;
      while (at.length) { const next: PlaceId[] = []; for (const [a, b] of w) for (const [u, v] of [[a, b], [b, a]] as const) if (at.includes(u) && !all.includes(v)) { all += v; next.push(v); } at = next; }
      this.open_ = all;
    }
    return this.open_.includes(to);
  }
  /** Where she is in this frame. */
  private at_: PlaceId = 'A';
  private from: PlaceId | '' = '';
  private of = -1;
  private open_ = '';
  private save(): void { const { at, ...rest } = this.s; void at; this.g.mark('garden', JSON.stringify({ ...rest, ever: this.ever })); }
  private static read(raw: unknown): { s: Garden; ever: string } { try { const { ever = '', ...o } = JSON.parse(String(raw)) as Partial<Garden> & { ever?: string }; return { s: { ...start(), ...o, t: { ...start().t, ...(o.t ?? {}) } }, ever }; } catch { return { s: start(), ever: '' }; } }

  /** One step of the puzzle. False when it changes nothing. */
  move(m: Move, from: V3 | null, delay = 0): boolean {
    const was = this.s, n = apply({ ...was, at: this.place() }, m), same = JSON.stringify({ ...n, at: 0 }) === JSON.stringify({ ...was, at: 0 });
    this.s = n; if (same) return false;
    for (const x of present(n.t)) if (!this.ever.includes(x)) this.ever += x;
    this.save();
    const me = ++this.run, go = () => { if (me !== this.run || this.ctx.gone) return; if (from) this.p.sea.run(from, { ...zones(this.s, this.ever, this.under), ...(solved(this.s) && !solved(was) ? { sky: num(seasonsOf(this.s.t)[this.under]) } : {}) }); this.follow(was, true, from); if (m.do === 'hang' || m.do === 'take') this.arrival(was, m.do === 'hang' ? m.on : m.from); };
    if (delay) void this.ctx.wait(delay).then(go); else go();
    return true;
  }
  /** What a season sounds like when it comes: from the tree, out over the garden. */
  private arrival(was: Garden, q: Quarter): void {
    const w = this.now[q], pan = clamp(foot(q)[0] / 16, -0.7, 0.7); if (w === seasonsOf(was.t)[q]) return;
    if (!w) { audio.sfx('page', { pan }); audio.sfx('hush', { delay: 0.2, gain: 0.5 }); return; } // back to paper
    audio.sfx('flood', { gain: 0.55, pan });
    if (w === '冬') { audio.sfx('snowfall', { pan, delay: 0.1 }); audio.sfx('glass', { pan, delay: 0.5, gain: 0.4, pitch: 5 }); }
    else if (w === '春') { audio.sfx('grow', { pan, delay: 0.1, gain: 0.7 }); audio.sfx('flutter', { pan, delay: 0.45, gain: 0.45 }); audio.sfx('sparkle', { delay: 0.9, gain: 0.3 }); }
    else if (w === '夏') { audio.sfx('leaves', { pan, delay: 0.1, gain: 0.8 }); audio.sfx('grow', { pan, delay: 0.25, gain: 0.45, pitch: -4 }); audio.sfx('chime', { delay: 0.95, gain: 0.4 }); } // a wind bell: that is what summer sounds like
    else { audio.sfx('whoosh', { pan, gain: 0.35 }); audio.sfx('leaves', { pan, delay: 0.2, gain: 0.9, pitch: -3 }); audio.sfx('rin', { delay: 1.0, gain: 0.3 }); }
  }
  /** After a reload, or when the place opens: the world as it was left. */
  open(): void {
    const raw = store.get(`${this.ctx.id}.garden`);
    if (raw !== undefined) { const r = Play.read(raw); this.s = r.s; this.ever = r.ever; }
    this.restore();
  }
  /** Put the world into the present state at once. */
  restore(): void {
    const s = this.s, c = this.ctx;
    this.owed = s.got === '冬' && !game.bag.has('冬'); // the page was closed while the stone was still digging: he will hand it over again
    for (const w of s.got) { if (this.owed) break; if (!game.bag.has(w)) game.bag.add({ id: w, glyph: w, once: true }, 'a4.seasons'); const q = QUARTERS.find((k) => s.t[k] === w); game.bag.lay(w, q ? `ring:${q}` : null); }
    this.under = quarterOf(c.player.pos.x, c.player.pos.y, c.player.pos.z);
    this.p.sea.jump(zones(s, this.ever, this.under));
    for (const q of QUARTERS) this.plates.set(q, s.t[q]);
    this.text.writer.set(present(s.t).length ? sentence(s.t) : ''); this.text.tag.set(s.mark ? '氷' : '水');
    this.text.board.set(s.planted && s.got.includes('秋') ? '木は\n高い。' : '');
    this.follow(s, false, null);
    if (s.planted && s.got.includes('夏') && this.now.E !== '春' && !this.g.is('board')) void this.ctx.opened.then(() => this.tellBoard()); // the page was closed in the middle of it
    this.weather(0); this.opened = true; this.at_ = this.place(); this.rouse(0, false); this.view = this.want(c.player.pos.x, c.player.pos.y, c.player.pos.z);
  }

  /** The save knows x and z, not the storey. Runs after the game has put her where she stood. */
  storey(): void {
    const c = this.ctx, p = c.player, y = this.g.num('floor'), h = store.section('here', nowhere);
    if (y && h.x !== undefined && h.z !== undefined && Math.abs(p.pos.y - y) > 1) p.place([h.x, y, h.z]);
    this.under = quarterOf(p.pos.x, p.pos.y, p.pos.z); this.p.sea.jump({ sky: zones(this.s, this.ever, this.under).sky! }); this.weather(0);
  }

  // ───────────────────────────────────────── what a change does

  private follow(was: Garden, live: boolean, from: V3 | null): void {
    const s = this.s, c = this.ctx, g = this.g, sea = this.p.sea, E = seasonOf(s.t, 'E'), winter = seasonOf(s.t, 'S') === '冬', all = solved(s);
    // the pond
    const now = ice(s), old = ice(was); this.iceNav.on = now;
    if (live && now !== old) {
      if (now) { audio.sfx('freeze'); c.after(0.7, () => audio.sfx('crack', { gain: 0.8 })); if (!was.mark) this.g.saw('氷', 'tag'); void this.p.land.ice.write('水が 氷に なる。', { seconds: 2.8, hold: 14 }); this.wrote('水が 氷に なる。', 'ice'); if (was.mark) return this.rest(was, live, from); c.after(1.6, () => g.confirm('氷', 'pond', { at: [-5.7, 0.7, 2.6] })); }
      else { audio.sfx('melt'); void this.p.land.ice.write('氷が 水に なる。', { seconds: 2.6, hold: 5 }); this.wrote('氷が 水に なる。', 'thaw'); }
    }
    if (!live && !now) this.p.land.ice.clear();
    void E; void winter; void all;
    this.rest(was, live, from);
  }
  private rest(was: Garden, live: boolean, from: V3 | null): void {
    const s = this.s, c = this.ctx, E = seasonOf(s.t, 'E'), winter = seasonOf(s.t, 'S') === '冬', all = solved(s), changed = JSON.stringify(s.t) !== JSON.stringify(was.t);
    // the crystal: comes with the first winter, waits on the tag until somebody needs it
    if (winter && !s.mark && this.crystalAt === 'none') void this.snow(live);
    if (!winter && this.crystalAt !== 'none' && !s.mark) void this.melt();
    // the ways
    this.tunnel.on = s.fruit === 'eaten'; this.vines.on = seasonOf(s.t, 'N') === '夏';
    // the fruit
    this.hangFruit(live, E, from);
    if (live && s.fruit === 'eaten' && was.fruit === 'atBear' && this.fruitAt !== 'moving') { this.fruitAt = 'gone'; this.ears.fruit?.('eaten'); }
    // writing
    if (live && changed && this.ever.length === 1 && !this.g.is('told')) { this.g.mark('told'); c.after(4.5, () => { void this.g.tell('s41.arrive'); }); }
    if (live && changed) {
      const t = present(s.t).length ? sentence(s.t) : '', n = this.run;
      c.after(0.75, () => { if (n !== this.run) return; void this.text.writer.write(t, 0.5 + t.length * 0.16, () => audio.sfx('scrape', { gain: 0.25 })); this.wrote(t.replace('\n', ' '), `writer${this.ever.length}${present(s.t).length}`); });
      const fresh = present(s.t).filter((w) => !present(was.t).includes(w) && !this.g.knows(w));
      for (const w of fresh) c.after(1.5, () => this.g.saw(w, 'screen'));
      for (const w of fresh) { const q = QUARTERS.find((k) => s.t[k] === w); if (q) c.after(1.9, () => this.g.confirm(w, 'tree', { at: [foot(q)[0], foot(q)[1] + 3.6, foot(q)[2]] })); }
      if (s.planted && E === '夏' && !this.g.is('board')) void this.tellBoard();
      if (!c.named(present(s.t)[0] ?? '') || fresh.length) for (const w of fresh) if (!c.named(w)) void c.name(w, from ?? c.player);
    }
    if (live && this.ever.length === 4 && !this.g.is('four')) { this.g.mark('four'); c.after(4, () => { audio.cue('secret'); this.g.confirm(YEAR.map((w) => FUSED[w]), 'plates', { quiet: true, gift: true }); }); } // four real trees: a page for the book
    this.weather(live ? 2.2 : 0);
    this.ears.changed?.(was, live, from);
    if (live && all && !solved(was)) void this.year();
  }
  /** A sentence has been in front of her. */
  private wrote(text: string, where: string): void { this.g.saw(text, where); this.g.saidHere.push({ at: this.p.faces.writer.at, line: { who: 'summit', text, romaji: '' } }); }
  private telling = false;
  private async tellBoard(): Promise<void> {
    if (this.telling) return; this.telling = true;
    const c = this.ctx, b = this.text.board; await c.wait(1.2); if (c.gone) return;
    await b.write('たねが\n木に なる。', 1.8, () => audio.sfx('brushdown', { gain: 0.4 })); this.wrote('たねが 木に なる。', 'board'); await c.wait(2.4); if (c.gone) return;
    this.g.confirm('なる', 'board', { quiet: true });
    await b.write('木は\n高い。', 1.3, () => audio.sfx('brushdown', { gain: 0.4 })); this.wrote('木は 高い。', 'board2'); await c.wait(0.6); if (c.gone) return;
    this.g.confirm('高', 'board', { at: [-2.4, 1.5, AT.board[2]] }); this.g.mark('board'); // told to the end: only now is it over
  }

  /** Sky, light and music belong to the quarter she stands in. */
  private weather(seconds: number): void {
    const s = this.s, q = seasonsOf(s.t), here = q[this.under], n = num(here), names = ['spring', 'summer', 'autumn', 'winter'], mix: Record<string, number> = {};
    for (const w of present(s.t)) mix[names[YEAR.indexOf(w)]] = w === here ? 1 : 0.26;
    if (solved(s)) audio.mood('all'); else audio.mix(mix);
    audio.loop('cicadas', here === '夏' ? 0.5 : 0); audio.loop('crickets', here === '秋' ? 0.45 : 0); audio.loop('birds', here === '春' ? 0.4 : 0);
    audio.loop('snow', here === '冬' ? 0.35 : 0); audio.loop('waterfall', q.N && q.N !== '冬' ? (this.under === 'N' ? 0.22 : 0.10) : 0); // in winter it hangs there as ice
    this.light?.(solved(s) ? 5 : n, seconds);
  }
  /** Set by the scene: light of the hour. */
  light: ((season: number, seconds: number) => void) | null = null;

  // ───────────────────────────────────────── trees

  private tree(q: Quarter): void {
    const at = plateAt(q), g = this.g, t: Target = {
      id: `ring:${q}`, pos: new Vector3(at[0], at[1] + 0.35, at[2]), foot: { pos: new Vector3(foot(q)[0], foot(q)[1] + 2.75, foot(q)[2]), r: 1.45 }, knot: () => [at[0] + HALF.w / 2 + HALF.gap * this.p.sea.uniforms.uGap.value[QUARTERS.indexOf(q)], at[1] + HALF.h * 0.42, at[2] + 0.05], size: 0.62, cord: 0, r: 0.95, stand: STAND[q] as unknown as V2, only: [...YEAR, '木', '人', '花'], purpose: 'set',
      active: () => this.opened && !this.ended && this.reach(HOME[q]), text: () => (this.s.t[q] ? FUSED[this.s.t[q] as Sign] : '木'), current: () => this.s.t[q] || null,
      take: (item, sheet) => this.hang(q, item, sheet), back: () => { void this.unhang(q); }, flutter: () => { void this.knock(q); },
    };
    g.addTarget(t);
    // The gold beside the half board, and all of it: from afar it is drawn larger than it is, and its lower half hung out of the click ball.
    const id = `ring:${q}:gold`, pos = (this.goldAt[q] = t.pos.clone()); g.alias(id, t); this.ctx.interact({ id, at: { pos }, lift: 0, r: 0.44, remote: true, pointer: true, quiet: true, not: false, priority: 0.25, when: () => t.active() && !!this.gaps[q]?.visible, use: () => { g.touch(t); } });
  }
  /** Waits until she stands there. False when she has changed her mind on the way. */
  private async arrive(x: number, y: number, z: number, r = 1.9): Promise<boolean> {
    const c = this.ctx, p = c.player, t0 = c.time, near = () => Math.hypot(p.pos.x - x, p.pos.z - z) < r && Math.abs(p.pos.y - y) < 1.2;
    await c.until(() => near() || (!p.walking && c.time - t0 > 0.7)); return near() && !c.gone;
  }
  /** She stands at this tree, or is on her way there. */
  near(q: Quarter): Promise<boolean> { return this.arrive(...STAND[q]); }
  private async hang(q: Quarter, item: string, sheet: Sheet): Promise<void> {
    const w = game.bag.glyph(item), g = this.g, at = plateAt(q);
    if (!YEAR.includes(w as Sign)) { await this.other(q, w, sheet); return; }
    if (this.s.t[q] === w) { await g.home(sheet); return; }
    // It answers the moment the leaf is there. Only a change that could take the ice from under her waits until she stands at the tree.
    if (this.place() !== HOME[q] && !(await this.arrive(...STAND[q]))) {
      const p = this.ctx.player, [x, y, z] = STAND[q]; if (Math.hypot(p.pos.x - x, p.pos.z - z) < 5 && Math.abs(p.pos.y - y) < 1.2) await p.walkTo([x, z]);   // she had stopped a few steps short, on the ice: the leaf came back three times (Anna)
      if (!(await this.arrive(x, y, z))) { await g.home(sheet); return; }
    }
    const old = this.s.t[q]; sheet.free(); audio.sfx('hang'); g.saw(FUSED[w as Sign], `tree.${q}`);
    if (old) { game.bag.lay(old, null); void g.home(g.sheets.add({ at: [at[0] + 0.2, at[1] + 0.3, at[2] + 0.06], glyph: old, size: 0.5 })); }
    game.bag.lay(w, `ring:${q}`);
    void this.plates.dress(q, w as Sign);
    const f = foot(q), before = need({ ...this.s, at: this.place() }); this.move({ do: 'hang', on: q, leaf: w as Sign }, [f[0], f[1] + 1.4, f[2]], 0.42);
    if (need({ ...this.s, at: this.place() }) !== before) audio.yes(0, 0, { pan: clamp(f[0] / 16, -0.7, 0.7) }); // (this season has brought her one step further)
    await this.ctx.wait(0.7);
  }
  private async unhang(q: Quarter): Promise<void> {
    const w = this.s.t[q], g = this.g, at = plateAt(q); if (!w || (this.place() !== HOME[q] && !(await this.arrive(...STAND[q]))) || this.s.t[q] !== w) return;
    game.bag.lay(w, null); void this.plates.bare(q); const f = foot(q); this.move({ do: 'take', from: q }, [f[0], f[1] + 1.4, f[2]], 0.15);
    await g.home(g.sheets.add({ at: [at[0] + 0.2, at[1] + 0.3, at[2] + 0.06], glyph: w, size: 0.5 }));
  }
  /** The leaf she looks at in the open fan. */
  private nearLeaf: string | null = null;
  /** Something is written on that plate for a moment. */
  busy: Quarter | null = null;
  /** What she has in her hand stands in gold beside every 木 it makes a real sign with (seasons, and 木 人 花 林 喬). She may try. */
  private golden(dt: number): void {
    const id = this.nearLeaf ?? game.held(), w = id ? game.bag.glyph(id) : '', fits = w !== '' && (w in MORE || YEAR.includes(w as Sign)), asked = this.g.asked; let fresh = false;
    for (const q of QUARTERS) if (this.plates.gild(q, fits && !this.ended && this.busy !== q && !this.s.t[q] && this.reach(HOME[q]) && (!asked || asked.id === `ring:${q}`) ? w : '', this.ctx.time, dt)) { fresh = true; const a = plateAt(q); fx.gold([a[0] + HALF.w / 2, a[1], a[2] + 0.1], { n: 6, size: 0.7, floor: a[1] - 1, quiet: true }); }
    if (fresh) { audio.sfx('rin', { gain: 0.35, pitch: 3 }); }
  }
  /** Signs that are no season. 木 人 花 林 喬 have something to say; everything else slides off. */
  other: (q: Quarter, w: string, sheet: Sheet) => Promise<void> = async (_q, _w, sheet) => { audio.sfx('slap'); await sheet.shudder(0.5); await this.g.home(sheet); };
  /** She has no season yet: the empty half knocks against the wood. */
  private async knock(q: Quarter): Promise<void> { const o = this.p.sea.uniforms.uGap.value, i = QUARTERS.indexOf(q), a = o[i]; audio.sfx('tok'); await this.ctx.tween(0.5, (k) => { o[i] = a + 0.6 * Math.sin(k * Math.PI * 3) * (1 - k); }, ease.linear); o[i] = a; }

  // ───────────────────────────────────────── things to read

  /** Something that can be pointed at: the card shows what she knows about each sign. */
  private readable(id: string, at: V3, text: () => string, r: number, use?: () => void | Promise<void>, when?: () => boolean): void {
    this.ctx.interact({ id: `read:${id}`, at, r, remote: true, priority: -0.4, get sign() { return text().replace('\n', ' '); }, when: () => text() !== '' && (when?.() ?? true), use: async () => { audio.sfx('hover'); if (text()) this.g.saw(text(), id); this.g.fox.look(at); await use?.(); } } as Parameters<SceneCtx['interact']>[0]);
  }
  /** Something has sat down on the word: it tips, and half of the other side shows. */
  async sag(): Promise<void> { const m = this.board; await this.ctx.tween(0.9, (k) => { m.rotation.z = -0.16 * (1 - Math.exp(-k * 5) * Math.cos(k * 14)); }, ease.linear); }
  /** The loose word on its pin turns over. */
  private tip(k: number): void { const m = this.board; m.rotation.z *= 1 - k; m.rotation.x = Math.sin(k * Math.PI) * 1.35; m.scale.y = Math.max(0.06, Math.abs(1 - 2 * k)); }

  // ───────────────────────────────────────── the crystal

  private corner(): V3 { const f = this.p.faces.tag; return [f.at[0] - 0.46, f.at[1] + 0.46, f.at[2] + 0.07]; /* (on the corner of the tag, so that one can still read 水) */ }
  private async snow(live: boolean): Promise<void> {
    const c = this.ctx, m = this.crystal, to = this.corner(); this.crystalAt = 'falling'; m.visible = true;
    if (live) {
      m.position.set(to[0] + 3, 9, to[2] - 1); await c.wait(1.5); audio.sfx('sparkle');
      await c.tween(3.0, (k) => { m.position.set(to[0] + Math.sin(k * 7) * 0.9 * (1 - k) + 1.6 * (1 - k), lerp(8.4, to[1], ease.inOut(k)), to[2] - 0.8 * (1 - k)); m.rotation.set(0.35 * Math.sin(k * 9) * (1 - k), k * 5 * (1 - k), k * 4); m.scale.setScalar(1.15 - 0.15 * k); }, ease.linear);
      if (this.crystalAt !== 'falling') return; audio.sfx('leaf', { pitch: 7 });
    }
    m.position.set(...to); m.rotation.set(0, 0, 0.3); m.scale.setScalar(1); this.crystalAt = 'rest';
  }
  /** Spring came before anybody thought of it: it melts. The next winter brings another one. */
  private async melt(): Promise<void> { const m = this.crystal, y = m.position.y; this.crystalAt = 'melting'; await this.ctx.tween(0.7, (k) => { m.scale.setScalar(1 - k); m.position.y = y - k * 0.4; }); m.visible = false; this.crystalAt = 'none'; if (this.now.S === '冬' && !this.s.mark) void this.snow(true); }
  /** One mark more, and water is ice. */
  private async freeze(): Promise<void> {
    const c = this.ctx, m = this.crystal, f = this.p.faces.tag, a = m.position.clone(), b: V3 = [f.at[0] - 0.115, f.at[1] + 0.205, f.at[2] + 0.035]; // where the fifth stroke of 氷 sits
    void (c.player as Courier).play('reach'); await c.wait(0.35);
    await c.tween(0.42, (k) => { m.position.set(lerp(a.x, b[0], k), lerp(a.y, b[1], k) + Math.sin(k * Math.PI) * 0.12, lerp(a.z, b[2], k)); m.rotation.z = 0.3 + k * 2.1; m.scale.setScalar(1 - 0.78 * k); }, ease.in);
    this.text.tag.set('氷'); audio.sfx('fuse'); m.visible = false; this.crystalAt = 'none';
    await c.wait(0.12); this.move({ do: 'mark' }, [AT.tag[0], WATER, AT.tag[2] - 0.6]);
    this.show('main', 3); await c.wait(1.2);
  }

  // ───────────────────────────────────────── leaves

  private leaf(w: Sign, o: { at: V3; size: number; when: (here: number) => boolean; reach: PlaceId; stand: V2; near: number; cord?: number; tint?: string; after?: number; high?: boolean }): void {
    const c = this.ctx, g = this.g, s = g.sheets.add({ at: o.at, glyph: w, size: o.size, lean: 0.1, cord: o.cord ?? 0, visible: false, ...(o.tint ? { color: o.tint, tint: 0.62 } : {}) }), pos = new Vector3(...o.at); let on = false, since = 0;
    this.found.set(w, s);
    c.onUpdate((dt) => {
      const want = this.opened && !this.s.got.includes(w) && o.when(this.p.sea.here(o.at[0], o.at[1], o.at[2])); since = want ? since + dt : 0;
      const show = want && (since > (o.after ?? 0.6) || !this.p.sea.running); if (show !== on) { on = show; if (show) { s.set({ at: o.at, visible: true }); s.grow = 0.01; void s.growTo(1, 0.6); if (c.time > 3) audio.sfx('leaf', { pitch: 4 }); } else if (!taking) void s.growTo(0, 0.25); }
      if (on) g.sheets.middle(s, pos);
    });
    let taking = false;
    c.interact({ id: `leaf:${w}`, at: { pos }, lift: 0, r: 0.62, stand: o.stand, near: o.near, priority: 0.35, when: () => on && !taking && this.reach(o.reach), use: async () => {
      if (this.s.got.includes(w)) return; taking = true; const p = c.player as Courier;
      if (o.high) { void p.play('reach'); p.hop(0.5); await c.wait(0.3); await s.fly([p.pos.x + 0.1, p.pos.y + 1.7, p.pos.z + 0.1], 1.1, { up: 0.2 }); } else { void p.play('reach'); await c.wait(0.35); }
      audio.sfx('leaf'); game.gain({ id: w, glyph: w, once: true }, { at: [s.pos.x, s.pos.y, s.pos.z] });
      this.move({ do: 'pick', leaf: w }, null);
      await s.fly([p.pos.x, p.pos.y + 0.75, p.pos.z], 0.45, { size: 0.2, up: 0.3 }); s.visible = false; on = false; taking = false; this.ears.changed?.(this.s, true, null);
    } });
    // It can be seen from far away before there is a way: she stretches, and that is all
    c.interact({ id: `far:${w}`, at: { pos }, lift: 0, r: 0.5, priority: 0.1, when: () => on && !taking && !this.reach(o.reach), use: async () => { g.fox.look(o.at); await Promise.race([(c.player as Courier).play('reach'), c.wait(1.2)]); } });
  }

  // ───────────────────────────────────────── the bed

  private lidTo(k: number): void { this.lid.rotation.x = -1.25 * k; }
  /** 春 is painted on the lid, so it opens with it. */
  private lidText(): void { const l = this.lid; l.updateMatrix(); const v = new Vector3(0, 0.085, BOX.d / 2 + 0.02).applyMatrix4(l.matrix), q = l.quaternion.clone(), up = new Vector3(0, 0, -1).applyQuaternion(q), n = new Vector3(0, 1, 0).applyQuaternion(q); const f = this.text.lid.face as { at: V3; normal: V3; up: V3 }; f.at = [v.x, v.y, v.z]; f.normal = [n.x, n.y, n.z]; f.up = [up.x, up.y, up.z]; this.text.lid.set('春'); }
  private async openBox(): Promise<void> {
    if (this.bedBusy || this.s.planted || this.carrying) { if (this.s.planted) await this.empty(); return; }
    if (!this.reach('A')) return;
    const c = this.ctx, p = c.player as Courier, b = this.p.faces.lid.at; this.bedBusy = true;
    void this.g.fox.sit([b[0] - 2.20, AT.box[2] + 0.95], { look: [b[0], b[2]] });   // (it used to sit down on ある)
    await p.walkTo([b[0] - 1.36, AT.box[2] + 0.42], { face: [b[0], b[2]] }); // beside it: the sentence on the box stays in sight
    audio.sfx('open'); await c.tween(0.45, (k) => { this.lidTo(k); this.lidText(); }, ease.back);
    const s = this.seed; s.visible = true; s.position.set(b[0], b[1] - 0.1, b[2]); s.rotation.set(0, 0, 0); s.scale.setScalar(1);
    this.g.confirm('中', 'box', { at: [b[0], b[1] + 0.9, b[2]] }); this.g.confirm('ある', 'box', { quiet: true });
    await c.tween(0.6, (k) => { s.position.y = b[1] - 0.1 + 0.62 * k; s.rotation.y = k * 6.28; }, ease.out); await c.wait(0.35);
    const a = s.position.clone(); await c.tween(0.5, (k) => { s.position.set(lerp(a.x, p.pos.x, k), lerp(a.y, p.pos.y + 0.62, k) + Math.sin(k * Math.PI) * 0.3, lerp(a.z, p.pos.z + 0.34, k)); s.scale.setScalar(1 - 0.35 * k); }, ease.inOut);
    this.carrying = true; p.settle('carry'); this.bedBusy = false; this.g.fox.follow();
  }
  private async empty(): Promise<void> { const c = this.ctx; audio.sfx('open'); await c.tween(0.35, (k) => { this.lidTo(k); this.lidText(); }, ease.out); await c.wait(0.7); await c.tween(0.3, (k) => { this.lidTo(1 - k); this.lidText(); }, ease.in); audio.sfx('close'); }
  private async shut(): Promise<void> { await this.ctx.tween(0.28, (k) => { this.lidTo(1 - k); this.lidText(); }, ease.in); audio.sfx('close'); }
  private async sow(): Promise<void> {
    const c = this.ctx, p = c.player as Courier, s = this.seed, by = land(AT.bed[0], AT.bed[2]) + 0.06, E = num(this.now.E);
    if (!this.carrying) { // empty hands: she feels the soil, and remembers the box
      void p.play('look'); if (E === 3) audio.sfx('tok'); else if (E < 3) audio.sfx('dig'); this.g.fox.look(this.p.faces.lid.at); await c.wait(0.8); return;
    }
    this.bedBusy = true; this.carrying = false; p.settle('stand'); void p.play('give');
    const a = s.position.clone(), hole: V3 = [AT.bed[0], by, AT.bed[2]];
    await c.tween(0.55, (k) => { s.position.set(lerp(a.x, hole[0], k), lerp(a.y, hole[1] + 0.12, k) + Math.sin(k * Math.PI) * 0.9, lerp(a.z, hole[2], k)); s.rotation.x = k * 5; s.scale.setScalar(0.65 + 0.35 * k); }, ease.linear);
    if (E === 0) {
      audio.sfx('dig'); await c.tween(0.5, (k) => { s.position.y = by + 0.12 - k * 0.5; s.rotation.x = 5 * (1 - k); }); s.visible = false;
      this.move({ do: 'sow' }, hole); audio.sfx('pop', { pitch: 3 }); this.ears.sown?.(true, 0); void this.shut(); await c.wait(1.4);
    } else { await this.bounce(E, hole); this.ears.sown?.(false, E); void this.shut(); void this.g.tell(E > 3 ? 's41.drawing' : 's41.seed'); }
    this.bedBusy = false;
  }
  /** The wrong time of year: every season has its own way of saying no. The lid says 春. */
  private async bounce(E: number, h: V3): Promise<void> {
    const c = this.ctx, s = this.seed, b = this.p.faces.lid.at, back = async (up: number, sec: number) => { const a = s.position.clone(); await c.tween(sec, (k) => { s.position.set(lerp(a.x, b[0], k), lerp(a.y, b[1] - 0.05, k) + Math.sin(k * Math.PI) * up, lerp(a.z, b[2], k)); s.rotation.z = k * 9; }, ease.linear); s.visible = false; };
    if (E === 1 || E === 3) { // baked, or frozen hard: tok, tok, tok
      audio.sfx('tok'); for (const [x, y, t] of [[0.35, 0.65, 0.42], [0.72, 0.38, 0.32], [0.95, 0.16, 0.22]] as const) { const x0 = s.position.x; await c.tween(t, (k) => { s.position.x = lerp(x0, h[0] - x, k); s.position.y = h[1] + 0.14 + Math.sin(k * Math.PI) * y; s.rotation.z += 0.18; }, ease.linear); audio.sfx('tok', { pitch: 3 * x }); }
      await c.wait(0.55); await back(1.5, 0.8);
    } else if (E === 2) { await c.wait(0.4); audio.sfx('flutter'); const a = s.position.clone(); await c.tween(0.9, (k) => { s.position.set(a.x + Math.sin(k * 6.28) * 0.7, a.y + k * 1.4, a.z + Math.cos(k * 6.28) * 0.5 - 0.5); s.rotation.z = k * 12; }, ease.linear); await back(0.6, 0.6); }
    else { const a = s.position.clone(); await c.tween(0.7, (k) => { s.position.x = a.x - k * 0.9; s.rotation.z = k * 4; }, ease.out); await c.wait(0.3); await back(1.2, 0.7); } // no soil at all: a drawing of a bed
  }

  // ───────────────────────────────────────── the persimmon

  private hung(): V3 { return [FRUIT[0], land(FRUIT[0], FRUIT[2]) + 0.92, FRUIT[2]]; }
  private bearSide(): V3 { return [-8.45, 0.50, -1.65]; }
  private put(p: V3): void { this.fruit.position.set(...p); this.fruitPos.pos.set(...p); }
  /** The fruit on the tree, at the bear's nose, or nowhere. */
  private hangFruit(live: boolean, E: Sign | '', from: V3 | null): void {
    const s = this.s, m = this.fruit, want: FruitAt = s.fruit === 'atBear' ? 'bear' : s.fruit === 'eaten' ? 'gone' : s.planted && E === '秋' ? 'tree' : 'none';
    if (!live) { this.fruitAt = want; m.visible = want === 'tree' || want === 'bear'; m.scale.setScalar(1); m.rotation.set(0, want === 'bear' ? 0.6 : 0, want === 'bear' ? 0.25 : 0); if (want === 'tree') this.put(this.hung()); if (want === 'bear') this.put(this.bearSide()); return; }
    if (this.fruitAt === 'moving' || want === this.fruitAt || want === 'bear' || want === 'gone') return;
    if (want === 'tree') { const f = from ?? this.hung(), h = this.hung(); void this.swell(Math.hypot(f[0] - h[0], f[1] - h[1], f[2] - h[2]) / 13 + 1.5); }
    else { this.fruitAt = 'none'; void this.ctx.tween(0.35, (k) => { if (this.fruitAt === 'none') m.scale.setScalar(1 - k); }).then(() => { if (this.fruitAt === 'none') m.visible = false; }); }
  }
  /** Swells, pop, and the branch bows down. */
  private async swell(delay: number): Promise<void> {
    const c = this.ctx, m = this.fruit, h = this.hung(); this.fruitAt = 'moving'; await c.wait(delay);
    if (!(this.s.planted && this.s.fruit === 'tree' && this.now.E === '秋')) { this.fruitAt = 'none'; m.visible = false; return; }
    m.visible = true; m.rotation.set(0, 0, 0); this.put(h); m.scale.setScalar(0.08);
    await c.tween(1.0, (k) => { m.scale.setScalar(0.08 + 0.62 * k); m.position.y = h[1] + 1.1 * (1 - k); }, ease.inOut); audio.sfx('pop');
    await c.tween(0.5, (k) => { m.scale.setScalar(0.7 + 0.3 * k); m.position.y = h[1] + 0.12 * Math.sin(k * 9) * (1 - k); }, ease.back); m.scale.setScalar(1); m.position.y = h[1];
    this.fruitAt = 'tree'; this.ears.fruit?.('grows'); if (this.now.E !== '秋') this.hangFruit(true, this.now.E, null);
  }
  private async snip(): Promise<void> {
    if (this.fruitAt !== 'tree') return; const c = this.ctx, m = this.fruit; this.fruitAt = 'moving';
    this.ears.fruit?.('snip'); await c.wait(this.s.awake ? 0.7 : 0.3); audio.sfx('snip'); if (ice(this.s)) this.move({ do: 'fruit' }, null); /* (true at once: whoever closes the game while it rolls finds it at his nose) */ void this.falls();   // it rolls by itself, and nobody has to stand there and watch: but the picture goes with it
  }
  private async falls(): Promise<void> {
    const c = this.ctx, m = this.fruit;
    const y0 = m.position.y, floor = land(FRUIT[0], FRUIT[2]) + 0.60; await c.tween(0.22, (k) => { m.position.y = lerp(y0, floor, k); }, ease.in); audio.sfx('rap', { pitch: -6 });
    await c.wait(0.25);
    const frozen = this.s.fruit !== 'tree', way = curve(frozen ? ROLL : ROLL.slice(0, 4), frozen ? 90 : 40), len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]));
    const L = len[len.length - 1], at = new Vector3(), last = new Vector3(m.position.x, 0, m.position.z), sec = frozen ? 5.4 : 1.5, spin = new Object3D(); spin.quaternion.copy(m.quaternion);
    const axis = new Vector3(), turn = spin.quaternion.clone();
    audio.sfx('roll'); if (frozen) { c.cam.target = this.fruitPos; void c.cam.play('roll', 1.0); } else this.show('main', 6, 0.8);
    await c.tween(sec, (k) => {
      const d = L * (frozen ? 1 - Math.pow(1 - k, 1.7) : k * k * (0.55 + 0.45 * k)); let i = 1; while (i < len.length - 1 && len[i] < d) i++; const t = clamp((d - len[i - 1]) / (len[i] - len[i - 1] || 1), 0, 1);
      at.set(lerp(way[i - 1][0], way[i][0], t), 0, lerp(way[i - 1][2], way[i][2], t)); at.y = (shore(at.x, at.z) > 0 ? Math.max(land(at.x, at.z), WATER) : lerp(Math.max(land(at.x, at.z), WATER), WATER, smoothstep(0, -0.5, shore(at.x, at.z)))) + 0.66;
      const dx = at.x - last.x, dz = at.z - last.z, s = Math.hypot(dx, dz); if (s > 1e-5) { axis.set(dz / s, 0, -dx / s); turn.setFromAxisAngle(axis, s / 0.68); m.quaternion.premultiply(turn); }
      last.copy(at); m.position.copy(at); this.fruitPos.pos.copy(at);
    }, ease.linear);
    if (frozen) {
      m.position.set(...this.bearSide()); this.fruitPos.pos.copy(m.position); audio.sfx('rap', { pitch: -4 });
      this.fruitAt = 'bear'; this.ears.fruit?.('bear'); if (this.s.fruit === 'eaten') { this.fruitAt = 'gone'; c.cam.target = c.player; this.ears.fruit?.('eaten'); return; } /* (she was quicker than the fruit: it is spring over there already) */
      await c.wait(1.2); c.cam.target = c.player; if (this.fruitAt === 'bear') this.show('main', 2, 1.8);
    } else {
      // plop. It bobs up once, looks at her, and sinks
      audio.sfx('splash'); c.after(0.5, () => audio.sfx('bubble')); this.ears.fruit?.('plop'); const x = m.position.x, z = m.position.z;
      await c.tween(2.6, (k) => { m.position.set(x - k * 0.5, WATER + 0.25 - 0.9 * Math.exp(-k * 5) * Math.cos(k * 16) - 2.2 * smoothstep(0.62, 1, k), z); m.rotation.x += 0.004; }, ease.linear); m.visible = false; this.fruitAt = 'none';
      c.after(1.4, () => { if (this.fruitAt === 'none' && this.s.planted && this.s.fruit === 'tree' && this.now.E === '秋') void this.swell(0.2); });
    }
  }
  /** The bear has begun: it gets smaller in his paws. */
  bite(k: number, at: V3): void { this.fruit.visible = k > 0.02; this.fruit.scale.setScalar(Math.max(0.02, k)); this.put(at); }

  // ───────────────────────────────────────── ways

  private floors(): void {
    const n = this.ctx.nav;
    n.area([[-6.45, 9.75], [-6.4, 9.0], [-6.2, 8.0], [-5.75, 6.7], [-4.7, 5.6], [-3.3, 5.45], [-1.6, 5.7], [0.8, 5.8], [3.1, 5.2], [4.8, 3.4], [5.45, 1.1], [5.55, -1.4], [5.1, -3.3], [7.5, -3.7], [10, -3.2], [12, -2.7], [13.4, -2.0], [13.7, 5], [13.6, 9.75]], land);
    n.area(Array.from({ length: 14 }, (_, i): V2 => { const a = (i / 14) * Math.PI * 2; return [AT.islet[0] + Math.cos(a) * 1.55, AT.islet[2] + Math.sin(a) * 1.12]; }), land);
    n.area([[-9.0, -2.4], [-8.95, 1.4], [-9.2, 3.9], [-9.95, 6.0], [-10.7, 9.4], [-13.2, 9.4], [-13.6, 6], [-14.0, -1.4], [-12.8, -2.5], [-11.0, -2.85], [-10.7, -3.1], [-9.2, -3.1]], land);
    n.area([[-7.75, -7.2], [-7.7, -5.55], [-4, -5.7], [0, -5.8], [4, -5.45], [8, -4.95], [11, -4.4], [13.4, -3.8], [13.4, -7.4], [8.2, -8.9], [6.6, -7.7], [4.2, -7.5], [2.6, -7.9], [0.8, -7.65], [-1.2, -8.1], [-3.2, -8.0], [-4.8, -9.0], [-6.5, -8.6]], LEDGE);
    n.area([[-3.4, -9.95], [-3.2, -9.35], [0.8, -8.95], [4.6, -8.9], [6.2, -9.3], [6.2, -9.95]], TOP);
    const f = this.p.faces;
    for (const q of QUARTERS) { const t = foot(q); n.block({ x: t[0], z: t[2], r: 0.32 }, { y: [t[1] - 1, t[1] + 1.5] }); }
    for (const [face, w, d] of [[f.writer, 2.9, 0.5], [f.plate, 1.5, 0.34], [f.box, 0.95, 0.5], [f.board, 1.0, 0.2], [f.old, 0.55, 0.3]] as const) { const [x, , z] = face.at, c = Math.cos(Math.atan2(face.normal[0], face.normal[2])), s = Math.sin(Math.atan2(face.normal[0], face.normal[2])), q = (a: number, b: number): V2 => [x + a * c + b * s, z + b * c - a * s]; n.block([q(-w, -d * 2), q(w, -d * 2), q(w, 0.05), q(-w, 0.05)]); }
    n.block({ x: AT.bed[0], z: AT.bed[2], r: 1.42 }); n.block({ x: AT.tag[0], z: AT.tag[2], r: 0.2 }); n.block({ x: AT.poles[0], z: AT.poles[2], r: 0.7 }); n.block({ x: AT.plum[0], z: AT.plum[2], r: 0.3 });
  }
  /** Into the hill beside the pond, out of it on the ledge. */
  private async through(who: { pos: Vector3; yaw: number; gait: number; walked: number }, back: boolean): Promise<void> {
    const c = this.ctx, low: V3[] = [[AT.cave[0], land(AT.cave[0], -2.95), -2.95], [AT.cave[0], land(AT.cave[0], -3.2) + 0.05, -5.0]], high: V3[] = [[-9.3, LEDGE, -6.4], [-7.35, LEDGE, -6.4]], leg = async (a: V3, b: V3, s: number) => { who.yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); await c.tween(s, (k) => { who.pos.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); who.gait = 0.9; who.walked += 0.045; }, ease.linear); };
    const a = this as unknown as object; void a;
    if (!back) { await leg(low[0], low[1], 0.8); who.pos.set(...high[0]); await c.wait(0.35); await leg(high[0], high[1], 0.8); } else { await leg(high[1], high[0], 0.8); who.pos.set(...low[1]); await c.wait(0.35); await leg(low[1], low[0], 0.8); }
  }
  /** Up the trellis: only summer has grown all the way. */
  private async climb(): Promise<void> {
    const c = this.ctx, p = c.player as Courier, s = num(this.now.N), y = LEDGE, up = async (h: number, sec: number) => { const y0 = p.pos.y; await c.tween(sec, (k) => { p.pos.y = lerp(y0, y + h, k); p.walked += 0.03; p.gait = 0.6; }, ease.linear); };
    if (s === 1) { void p.walkTo([AT.vines[0], TOP, AT.vines[2] - 1.0]); return; }
    if (s === 0) { audio.sfx('leaf'); void p.play('reach'); await c.wait(0.9); return; }
    if (s > 3) { audio.sfx('creak'); void p.play('shake'); await c.wait(0.9); return; }
    await up(s === 2 ? 1.35 : 0.8, s === 2 ? 1.3 : 0.9); audio.sfx(s === 2 ? 'leaves' : 'glass'); await c.wait(0.25);
    await c.tween(s === 2 ? 0.45 : 0.8, (k) => { p.pos.y = lerp(y + (s === 2 ? 1.35 : 0.8), y, s === 2 ? k * k : k); }, ease.linear); p.pos.y = y; p.gait = 0; audio.sfx('land', { on: s === 2 ? 'leaves' : 'snow' }); void p.play(s === 2 ? 'surprise' : 'shiver'); this.g.fox.look(p); await c.wait(0.9);
  }
  private readonly ink = [0, 0, 0, 0];
  private skyWait = 0;
  private floor = 0;
  private view = 'main';
  private up = false;
  private lookT = 0;
  /** Something is being shown: the camera stays where it is until this moment. */
  hold = 0;
  private wayOut: (() => void) | null = null;
  /** She has had enough of this close view: not again until she has been somewhere else. */
  private enough = '';
  /** A close view begins, or the wide picture comes back. */
  private look(view: string, glide: number): void {
    this.view = view; this.wayOut?.(); this.wayOut = null; void this.ctx.cam.play(view, glide);
    if (view !== 'main' && view !== 'all' && view !== 'roll' && view !== 'plate' && view !== 'first' && !view.startsWith('tree')) this.wayOut = game.closeUp(() => { this.enough = view; this.hold = 0; this.lookT = 1; });
  }
  /** A closer look where there is something small to see. */
  /** The picture for where she stands and for how far she is: one stone and one word; one tree and one leaf; and then the garden. */
  private want(x: number, y: number, z: number): string {
    const s = this.s, T = y > TOP - 1; if (T) return solved(s) ? 'top' : 'main'; if (this.ever === '' && y < 2) { const d = Math.hypot(x - AT.plate[0], z - AT.plate[2]); if (!this.ready) return d < 6.0 ? 'plate' : 'main'; return x > -8.6 && x < 7.2 && z > 3.4 ? 'first' : 'main'; }
    return x > 4.4 && x < 10.6 && z < 3.9 && z > -4 && y < 2 && s.got.includes('春') && s.fruit === 'tree' ? 'bed' : 'main';
  }
  get seen(): string { return this.view; }
  private camera(dt: number, x: number, y: number, z: number): void {
    const c = this.ctx; if (c.cam.target !== c.player) return;
    if (c.time < this.hold) { if (Math.hypot(x - this.heldX, z - this.heldZ) < 2.2) return; this.hold = 0; } // whoever walks on has seen enough of it
    const ask = this.g.asked?.id ?? (this.busy ? `ring:${this.busy}` : undefined); if (ask?.startsWith('ring:') && !this.ended) { const v2 = `tree${ask.slice(5)}`; if (this.view !== v2) { this.lookT = 0; this.look(v2, 1.0); } return; }   // the fan is open for this tree, or it is acting out what she hung there
    const want = this.want(x, y, z);
    if (want !== this.enough) this.enough = ''; const go = want === this.enough ? 'main' : want;
    if (go === this.view) { this.lookT = 0; return; }
    this.lookT += dt; if (this.lookT > 0.35 && !c.cam.moving) { this.lookT = 0; this.look(go, this.view === 'first' ? 2.8 : 1.7); }
  }
  /** Shows something for a while, then goes back by itself. */
  show(shot: string, seconds: number, glide = 1.4): void { this.hold = this.ctx.time + seconds; const p = this.ctx.player.pos; this.heldX = p.x; this.heldZ = p.z; this.look(shot, glide); }
  private heldX = 0; private heldZ = 0;
  private update(dt: number): void {
    if (!this.opened) return;
    const c = this.ctx, p = c.player, x = p.pos.x, y = p.pos.y, z = p.pos.z; this.at_ = this.place();
    // over the ice she glides
    const on = this.iceNav.on && this.at_ === 'I' && y < 0.2 && isle(x, z) > 1.1; p.speed = this.speed0 * (on ? 1.7 : 1); p.stride = on ? 1.15 : 0.55; p.surface = on ? 'stone' : this.ground(x, y, z);
    if (this.carrying) { const s = this.seed; s.position.set(p.pos.x + Math.sin(p.yaw) * 0.36, p.pos.y + 0.60 + Math.sin(c.time * 6) * 0.01 * p.gait, p.pos.z + Math.cos(p.yaw) * 0.36); s.rotation.set(0, p.yaw, 0); }
    if (this.crystalAt === 'rest') { const m = this.crystal, k = 1 + 0.10 * Math.sin(c.time * 2.4); m.scale.setScalar(k); m.rotation.z = 0.3 + c.time * 0.35; if (c.time > this.glint) { this.glint = c.time + 3.2; fx.sparkle([m.position.x + 0.12, m.position.y + 0.16, m.position.z + 0.12]); } }
    const f = y > TOP - 1 ? TOP : y > 1.7 && z < -4 ? LEDGE : 0; if (f !== this.floor && Math.abs(y - f) < 0.2) { this.floor = f; this.g.mark('floor', f); }
    this.camera(dt, x, y, z); this.golden(dt); this.rouse(dt);
    for (let i = 0; i < 4; i++) { const m = this.p.panels[i].position, t = this.p.sea.at(PANELS[i], m.x, m.y + 1.5, m.z), a = t === 0 ? 1 : t === 1 ? 0.3 : 0; if (this.ink[i] !== a) { const d = a - this.ink[i]; this.ink[i] = Math.abs(d) < 0.02 ? a : this.ink[i] + d * Math.min(1, dt * 3); this.paper.setOpacity(this.panel[i], this.ink[i]); } }
    if (this.folded && z < AT.screen[2] - 0.9 && y > TOP - 1 && !this.ended) void this.leave();
    if (y > TOP - 0.3 && !this.up && !p.walking && solved(this.s) && !this.ended) { this.up = true; void this.ears.top?.(); }
    // the sky belongs to the quarter she stands in
    const q = quarterOf(x, y, z);
    if (q !== this.under) { this.skyWait += dt; if (this.skyWait > 0.5) { this.skyWait = 0; const a = seasonsOf(this.s.t); const other = a[q] !== a[this.under]; this.under = q; if (other && !solved(this.s)) { this.p.sea.run([x, y + 3, -12], { sky: num(a[q]) }); this.weather(2.4); } else if (other) this.weather(2.4); } } else this.skyWait = 0;
  }
  private ground(x: number, y: number, z: number): string { const s = this.p.sea.here(x, y, z); return s === 3 ? 'snow' : s === 2 ? 'leaves' : s === 4 ? 'paper' : 'grass'; }

  // ───────────────────────────────────────── the whole year at once

  /** The fourth season. */
  private async year(): Promise<void> {
    const c = this.ctx, g = this.g;
    this.show('all', 9.5, 4); await c.wait(1.2); audio.cue('solved');
    this.p.sea.run([AT.screen[0], TOP + 2, AT.screen[2] - 3], { sky: GOLD }); audio.sfx('flood'); this.weather(3);
    void this.ears.year?.(); g.confirm(['今'], 'writer', { quiet: true });
    c.after(5.4, () => { if (solved(this.s) && !this.ended) g.keep('year', 'What time of year is it? All of them.'); });
  }
  /** On, through the open screen. */
  async leave(): Promise<void> {
    if (this.ended) return; this.ended = true; const c = this.ctx, p = c.player; await this.unfold(); (p as Courier).settle('stand');
    await Promise.race([p.walkTo([AT.screen[0], TOP, AT.screen[2] - 1.9]), c.wait(2.2)]); await this.g.next();
  }
  private folded = false;
  async unfold(): Promise<void> {
    if (this.folded) return; this.folded = true; const c = this.ctx; this.beyond.on = true; audio.sfx('creak'); audio.sfx('open');
    // two and two: each pair folds and moves to its side, and the year stands open like a gate
    await c.tween(2.2, (k) => { this.p.panels.forEach((m, i) => { const a = panelAt(i), side = i < 2 ? 1 : -1, inner = i === 1 || i === 2, t = ease.inOut(k), turn = (i % 2 ? 1 : -1) * lerp(PANEL.turn, PANEL.open, t), edge = AT.screen[0] + side * (PANEL.w * 2 * Math.cos(PANEL.turn) + 0.15), w = (PANEL.w / 2) * Math.cos(turn); m.rotation.y = turn; m.position.set(lerp(a.at[0], edge - side * w * (inner ? 3 : 1), t), a.at[1], a.at[2]); this.panelSign(i); }); }, ease.linear);
  }
  get over(): boolean { return this.ended; }

  // ───────────────────────────────────────── the fox does it (third step of the help)

  /** Hangs a season on a tree, whatever it takes. One tree per call. */
  async auto(q: Quarter, w: Sign): Promise<void> {
    const s = this.s, on = QUARTERS.find((k) => s.t[k] === w), t = (k: Quarter) => this.g.targets.find((x) => x.id === `ring:${k}`)!;
    if (on === q || !s.got.includes(w)) return;
    if (!this.reach(HOME[q]) || (on && !this.reach(HOME[on]))) { if (w !== '冬' && s.t.S !== '冬') await this.auto('S', '冬'); return; }
    if (on) { await this.ctx.player.walkTo([...STAND[on]] as V3); await this.unhang(on); }
    await this.ctx.player.walkTo([...STAND[q]] as V3, { face: plateAt(q) }); if (game.bag.has(w)) await this.g.bring(t(q), w);
  }
  async sowNow(): Promise<void> { const use = (id: string) => { const i = this.ctx.items.get(id); return i?.active ? this.ctx.app.use(i) : undefined; }; if (!this.carrying) await use('read:box'); await use('bed'); }
  async climbNow(): Promise<void> { const p = this.ctx.player; if (this.place() !== 'T') await p.walkTo([AT.screen[0], TOP, AT.screen[2] + 0.75]); const i = this.ctx.items.get('screen'); if (i?.active) void this.ctx.app.use(i); }
  report(): unknown { const { at, ...s } = this.s; void at; return { ...s, place: this.place(), fruitNow: this.fruitAt, crystal: this.crystalAt, carrying: this.carrying, under: this.under }; }
  /** For the hints: where she would go next. */
  get treesHere(): string { return TREES[this.place()]; }
}
/** Slope, over the edge, round the islet, up the other bank to somebody's nose. */
const ROLL: readonly V3[] = [[FRUIT[0], 0, FRUIT[2]], [5.7, 0, 0.55], [4.9, 0, 0.8], [3.6, 0, 1.35], [0.6, 0, 2.35], [-2.4, 0, 2.75], [-5.4, 0, 1.7], [-7.4, 0, -0.3], [-8.45, 0, -1.65]];
/** The pond with a metre of shore all round, so that the ice joins the banks. */
function pondFloor(): V2[] {
  const out: V2[] = [];
  for (let i = 0; i < POND.length; i++) { const a = POND[(i + POND.length - 1) % POND.length], p = POND[i], b = POND[(i + 1) % POND.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let n: V2 = [dz / l, -dx / l]; if (inPoly(POND, p[0] + n[0] * 0.1, p[1] + n[1] * 0.1)) n = [-n[0], -n[1]]; const q: V2 = [p[0] + n[0] * 0.95, p[1] + n[1] * 0.95]; if (q[1] < 10.4 && q[1] > -4.55) out.push(q); }
  return out;
}
/** A snow crystal as big as a hand: six arms, each with two pairs of thorns. */
function crystal(g: Geo): void {
  const bar = (a: V3, b: V3, w: number) => g.rod(a, b, w, { sides: 4, kind: 'emissive', color: '#86d0ff', word: 63, id: 0 }); // light and no ink line: it is the only clue to the ice, and with lines round every arm it looked like a beetle
  g.group(() => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), at = (r: number, o: number): V3 => [c * r - s * o, s * r + c * o, 0]; bar([0, 0, 0], at(0.34, 0), 0.028); for (const [r, o] of [[0.15, 0.085], [0.24, 0.065]] as const) for (const k of [-1, 1]) bar(at(r, 0), at(r + o * 0.75, o * k), 0.019); } g.prism(6, 0.075, 0.03, { kind: 'emissive', color: '#f4fbff', word: 63, id: 0 }).rotX(Math.PI / 2).move(0, 0, 0.0); }, { id: 0 }).scale(1.45);
}
