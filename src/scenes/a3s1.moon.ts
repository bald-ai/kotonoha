/**
 * III-1, part B: Moon Station. A machine from before the quarrel, whose stone lever no lantern can read, a stationmaster in ice who has ordered
 * soup for a hundred years, and a second car. Chika rubs the ice and names nothing: here the player reads alone. docs/acts/act3.md §3.6.
 */
import { Euler, Matrix4, Quaternion, Vector3, type InstancedMesh, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { NavPiece } from '../core/nav';
import { store } from '../core/store';
import { PIGMENT as Q } from '../core/look-palette';
import { fx } from '../fx';
import { game } from '../game/game';
import { LampLetters, type Lamp } from '../game/lamps';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { StrId } from '../game/strings';
import { bigButton } from '../kit/arch';
import { Geo, lerp, rng, type V2, type V3 } from '../kit/geo';
import { Board, type Key } from './a3s1.board';
import { FLOORY, type Crew } from './a3s1.crew';
import { lumps, model, prop, snowbird, type Item, type Kind } from './a3s1.goods';
import { HUT, type Land } from './a3s1.land';
import { C, DOCK2, floorAt, LABEL, P, type Knob } from './a3s1.plan';
import { Ride } from './a3s1.ride';

const WORDS: Record<Kind, string> = { toast: 'トースト', soup: 'スープ', ice: 'アイス' }, KINDS: readonly Kind[] = ['toast', 'soup', 'ice'], S = 1.2, BY = P.beru, GOLD: V3 = [0.95, 0.78, 0.40];
/** Where Chika rubs the ice. The other side is free for whoever brings soup. */
const RUB: V3 = [BY[0] + 0.80, BY[1], BY[2] + 0.30];
const m4 = new Matrix4(), q4 = new Quaternion(), e4 = new Euler(), v4 = new Vector3(), s4 = new Vector3();
type Need = 'door' | 'light' | 'start';

export class Moon {
  readonly board: Board; readonly ride: Ride;
  hand: Item | null = null; hot = false;
  private items = {} as Record<Item, Mesh>; private shown = {} as Record<Kind, Mesh>; private lamps = {} as Record<Kind, Lamp[]>;
  private lever!: Mesh; private frost!: Mesh; private icicle!: Mesh; private counter!: Mesh; private page!: Mesh; private tool!: Mesh; private mark!: Mesh; private moonlet!: Mesh; private date: number[] = []; private bird!: Mesh; private box!: Mesh;
  private glyphs!: InkGlyphs; private digits: number[] = []; private needle!: Mesh; private held2 = NaN; private seal: number[] = [];
  private ice!: InstancedMesh; private lumpsAt: ReturnType<typeof lumps>['at'] = []; private burst = -1;
  /** The frozen soups beside the hut. */ heap!: InstancedMesh; private heaped = 0; private tower!: InstancedMesh; private toasts = 0; private drops: V3 = [0, 0, 0];
  private teeth = 3; private calling = 0; private rub = 0; private open2 = false; private lamp2 = false; private still = false; private steam = 0;
  private floor2!: NavPiece; private way2!: NavPiece; private iceBlock!: NavPiece; private litBeru; private litCar2; private tray!: V3;

  constructor(readonly m: Crew, readonly land: Partial<Land>) {
    const { ctx } = m; this.ride = new Ride(m, m.car2, DOCK2.at, DOCK2.end, 24, land, false);
    this.board = new Board(m, m.car2, 'car2', { press: (k) => this.press(k), when: () => !m.busy && this.inCar, awake: () => true, dull: () => { /* here every word is awake: she can read them by now */ } }); this.board.warm = () => this.m.is('round2');
    this.litBeru = ctx.light([BY[0], BY[1] + 1.35, BY[2] + 0.1], { r: 1.5, color: '#ffb455', word: C.litFire }); this.litCar2 = ctx.light(m.car2.to3([1.26, 2.5, 0.1]), { r: 2.6, color: '#ffc676', word: C.litCar2 });
    for (const x of [-0.7, 0, 0.7]) ctx.light([P.machine[0] + x, P.machine[1] + 1.62, P.machine[2] + 0.95], { r: 1.25, color: '#ffa844', word: C.litMachine }); ctx.light([HUT.window[0], HUT.window[1], HUT.window[2] + 0.35], { r: 1.0, color: '#ffc676', word: C.litHut });
  }
  private get solved(): boolean { return this.m.is('soup'); }
  get inCar(): boolean { return this.m.is('round2') && Math.abs(this.m.her.pos.x - this.m.car2.pos.x) < 2.1; }

  // ───────────────────────────────────────── what is there

  build(): void {
    const { m, land } = this, { ctx } = m, mach = land.machine!, [mx, my, mz] = P.machine, r = rng(12), night = m.night, thing = (fn: (g: Geo) => void, o: { word?: number; shadow?: 'still' | false } = {}): Mesh => { const g = new Geo(160); g.paint({ word: o.word ?? C.machine }); fn(g); return ctx.prop(g, { shadow: o.shadow ?? false, material: night.mat }); };
    for (const k of KINDS) for (const s of ['+', '-'] as const) this.items[`${k}${s}`] = prop(ctx, `${k}${s}`, night.mat);
    // the machine's words, as large as its windows allow; its buttons; what stands in the windows once somebody has asked for it
    const L = new LampLetters(ctx, 12), hue = { toast: '#ffd070', soup: '#ffb066', ice: '#9fd8e8' } as const; this.tray = [mx, my + 0.42 * S, mz + 0.62 * S];
    KINDS.forEach((k, i) => {
      const f = mach.faces[`win${i}`], b = mach.at[`b${i}`]; this.lamps[k] = L.text(WORDS[k], { at: [f.at[0], my + 1.955, mz + 0.60], size: k === 'toast' ? 0.128 : 0.146, gap: 1.02, word: C.machine, color: hue[k], lit: 0.55, tag: k });
      const cap = new Geo(161); bigButton(cap, { word: C.machine, color: { toast: '#e8a84a', soup: '#cf5a38', ice: '#7fc4d4' }[k], line: 'use' }); const btn = ctx.prop(cap, { shadow: false, material: night.mat }); btn.position.set(b[0], b[1], b[2]); btn.scale.setScalar(S);
      const g = new Geo(162); model(g, k === 'ice' ? 'ice-' : `${k}+`); const w = (this.shown[k] = ctx.prop(g, { shadow: false })); w.position.set(f.at[0], f.at[1] - 0.22, f.at[2] + 0.03); w.scale.set(1.25, 1.25, 0.5); w.visible = false;
      ctx.interact({ id: `vend:${k}`, at: [b[0], b[1] + 0.12, b[2] + 0.1], r: 0.36, stand: [b[0], mz + 1.35], sign: WORDS[k], when: () => m.is('out') && !m.busy && !m.is('in2'), use: () => { void m.her.play('reach'); void ctx.tween(0.32, (t) => { btn.position.z = b[2] - 0.05 * Math.sin(t * Math.PI); }); void this.vend(k); } });
    });
    (land.late ??= []).push((on) => { this.board.show(on); for (const l of KINDS.flatMap((k) => this.lamps[k])) if (on) l.show(); else l.hide(); for (const i of [0, 1, 2, 3]) this.glyphs.setOpacity(i, on ? 1 : 0); for (const o of [this.lever, this.needle, this.frost, this.counter]) o.visible = on && (o === this.lever || o === this.needle || (o === this.frost ? !this.hot : !this.solved)); this.heap.visible = this.ice.visible = on; });
    // the lever: a stone older than the machine. 火 above, 水 below. It stands on 水
    const [lx, ly, lz] = P.lever; const stone = ctx.geo(163); stone.paint({ word: C.machine }); stone.plate([[-0.30, 0], [0.30, 0], [0.31, 1.15], [0.22, 1.50], [0, 1.60], [-0.22, 1.50], [-0.31, 1.15]], 0.2, { color: '#6b7078', kind: 'stone', bevel: 0.035, line: 'bold' }).jitter(0.008).move(lx, ly, lz); stone.box(0.09, 0.58, 0.03, { color: '#20222c', kind: 'ink', line: 'thin' }).move(lx, ly + 0.50, lz + 0.10); stone.ico(0.4, 2, { color: '#f7f8f4', kind: 'snow', line: 'thin' }).scale(1.1, 0.35, 0.8).move(lx - 0.05, ly - 0.02, lz + 0.05); 
    const dy = mach.faces.mark.at[1], dz = mach.faces.mark.at[2] - 0.004; stone.cyl(0.215, 0.215, 0.022, { sides: 28, color: Q.gofun, kind: 'paper', line: 'normal' }).rotX(Math.PI / 2).move(mx, dy, dz);
    for (const [a0, a1, col] of [[0.62, 1.52, '#0f5fc0'], [-1.52, -0.62, '#d23a22']] as const) stone.plate([...Array.from({ length: 9 }, (_, i): V2 => { const a = lerp(a0, a1, i / 8); return [-Math.sin(a) * 0.185, Math.cos(a) * 0.185]; }), ...Array.from({ length: 9 }, (_, i): V2 => { const a = lerp(a1, a0, i / 8); return [-Math.sin(a) * 0.115, Math.cos(a) * 0.115]; })], 0.008, { color: col, kind: 'paper', line: 'thin' }).move(mx, dy, dz + 0.026);
    ctx.add(stone, { material: night.mat });
    this.needle = thing((g) => { g.plate([[-0.016, -0.05], [0.016, -0.05], [0.004, 0.155], [-0.004, 0.155]], 0.012, { color: '#20222c', kind: 'metal', line: 'thin' }); g.cyl(0.026, 0.026, 0.02, { sides: 10, color: Q.goldLeaf, kind: 'metal' }).rotX(Math.PI / 2); }); this.needle.position.set(mx, dy, dz + 0.045);
    this.lever = thing((g) => { g.rod([0, 0, 0], [0, 0, 0.40], 0.028, { color: Q.goldLeaf, kind: 'metal' }); g.sphere(0.075, { seg: 12, color: Q.vermilion, kind: 'wood', line: 'use' }).move(0, 0, 0.43); }); this.lever.position.set(lx, ly + 0.79, lz + 0.08);
    const G = (this.glyphs = ink.signs(ctx, 24)); G.add('火', { position: [lx, ly + 1.27, lz + 0.125], size: 0.30, style: 'paint', color: GOLD, wet: 0 }); G.add('水', { position: [lx, ly + 0.30, lz + 0.125], size: 0.28, style: 'paint', color: GOLD, wet: 0 }); G.text('ハシ', { position: HUT.bill, size: 0.135, vertical: true, style: 'ink', wet: 0 });
    ctx.interact({ id: 'lever', at: [lx, ly + 0.85, lz + 0.3], r: 0.42, stand: [lx + 0.05, lz + 1.05], when: () => m.is('out') && !m.busy && !m.is('in2'), use: () => { void m.her.play('reach'); void this.turn(!this.hot); } });
    this.frost = thing((g) => { for (let i = 0; i < 22; i++) { const up = r.chance(0.6), x = up ? r.range(-0.92, 0.92) : r.range(-0.62, 0.62), y = up ? 2.49 : 0.55 * S; g.cone(0.022 + r() * 0.02, 0.09 + r() * 0.16, { sides: 5, color: '#dff1f6', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(mx + x, my + y, mz + 0.62 + r() * 0.05); } }, { word: C.ground });
    ctx.interact({ id: 'bill', at: [HUT.bill[0], HUT.bill[1], HUT.bill[2] + 0.05], r: 0.32, stand: [HUT.bill[0] + 0.1, HUT.bill[2] + 0.95], quiet: true, sign: 'ハシ', when: () => m.is('out') && !m.busy, use: () => this.bill() });
    // a hill of frozen soup, a spoon in each
    const cube = new Geo(164); model(cube, 'soup-'); const heap: { at: V3; yaw: number; scale: number }[] = []; [[7, 0], [5, 1], [3, 2], [1, 3]].forEach(([n, y]) => { for (let i = 0; i < n + 4; i++) { const a = (i / (n + 4)) * 6.283 + y, q = (n / 7) * 0.62; if (heap.length < 24) heap.push({ at: [P.heap[0] + Math.sin(a) * q * (0.75 + r() * 0.3), P.heap[1] + y * 0.24, P.heap[2] + Math.cos(a) * q * 0.72], yaw: r() * 6, scale: 0.86 + r() * 0.2 }); } });
    this.heaped = heap.length; for (let i = 0; i < 12; i++) heap.push({ at: [P.heap[0] - 0.8 + (i % 4) * 0.36, P.heap[1] + Math.floor(i / 4) * 0.24, P.heap[2] + 0.72], yaw: r() * 6, scale: 0.0001 }); this.heap = ctx.instances(cube, heap.map((h) => ({ ...h, word: C.soup })), { material: night.inst, shadow: false }); this.heap.frustumCulled = false;
    // the tower nobody asked for
    const slab = new Geo(165); model(slab, 'toast+'); this.tower = ctx.instances(slab, Array.from({ length: 5 }, () => ({ at: [0, -80, 0] as V3 })), { shadow: false }); this.tower.frustumCulled = false; this.bird = prop2(ctx, snowbird); this.drops = [mx - 1.55, my, mz + 1.0];
    // Beru, a hundred years on time, in ice up to the chest
    const l = lumps(); this.lumpsAt = l.at; this.ice = ctx.instances(l.geo, l.at.map((p) => ({ at: [BY[0] + p.at[0], BY[1] + p.at[1], BY[2] + p.at[2]] as V3, scale: p.scale, yaw: p.yaw, tilt: p.tilt, word: C.ice })), { material: night.inst, shadow: false }); this.ice.frustumCulled = false;
    this.icicle = prop2(ctx, (g) => { g.paint({ word: 63 }); for (const [x, h] of [[0, 0.13], [0.03, 0.07], [-0.03, 0.08]] as const) g.cone(0.014, h, { sides: 5, color: '#dff1f6', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(x, 0, 0); }); this.counter = thing((g) => { g.box(0.25, 0.15, 0.08, { color: Q.goldLeaf, kind: 'metal', bevel: 0.022 }); g.box(0.20, 0.095, 0.012, { color: Q.gofun, kind: 'paper', line: 'thin' }).move(0, 0.028, 0.042); g.cyl(0.026, 0.026, 0.045, { sides: 8, color: Q.vermilion }).move(0.06, 0.15, 0); }, { word: C.soup });
    this.digits = ['ゼ', 'ロ'].map((c) => G.add(c, { position: [0, -50, 0], size: 0.088, style: 'ink', wet: 0 })); // his counter has counted passengers for a hundred years
    // the page of her notebook that gets the stamp
    this.page = prop2(ctx, (g) => { g.paint({ word: 63 }); g.box(1.24, 0.02, 0.86, { color: '#6d3a2c', kind: 'cloth', bevel: 0.006, line: 'bold' }).move(0, -0.012, 0); g.sheet(8, 4, (u, v) => [(u - 0.5) * 1.16, 0.015 + 0.035 * Math.abs(Math.sin((u - 0.5) * 6)), (0.5 - v) * 0.78], { color: '#e4e1da', kind: 'letter', double: true, line: 'bold' }); g.box(0.02, 0.05, 0.8, { color: Q.vermilionDeep, kind: 'cloth' }).move(0, 0, 0); }); this.seal = ['月', 'ツ', 'キ'].map((c, i) => G.add(c, { position: [0, -50, 0], size: i ? 0.115 : 0.27, style: 'paint', color: i ? [0.74, 0.17, 0.08] : [0.985, 0.955, 0.88], wet: 0 }));
    this.date = [...today()].map((c) => G.add(c, { position: [0, -50, 0], size: 0.078, style: 'ink', wet: 0 }));
    // the station's stamp: a block as large as a slice of bread, a turned handle. What it leaves on paper, and what it leaves on a fox
    this.tool = prop2(ctx, (g) => { g.paint({ word: 63 }); g.box(0.37, 0.085, 0.37, { color: '#8a2f1c', kind: 'cloth', bevel: 0.014, line: 'bold' }); g.box(0.32, 0.03, 0.32, { color: '#a07a34', kind: 'cloth', bevel: 0.008 }).move(0, 0.085, 0); g.lathe([[0.085, 0], [0.05, 0.05], [0.042, 0.15], [0.062, 0.21], [0.088, 0.27], [0.072, 0.33], [0, 0.352]], { sides: 18, color: '#7a4a2c', kind: 'cloth', line: 'bold' }).move(0, 0.112, 0); });
    this.mark = prop2(ctx, (g) => { g.paint({ word: 63 }); const e = (r: number, y: number, h: number, color: string): void => { g.plate(Array.from({ length: 28 }, (_, i): V2 => { const a = (i / 28) * 6.2832, k = r / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.72; return [Math.cos(a) * k * (1 + 0.012 * Math.sin(i * 7.3)), Math.sin(a) * k * (1 + 0.012 * Math.cos(i * 5.1))]; }), h, { color, kind: 'letter', line: 'thin' }).rotX(-Math.PI / 2).move(0, y, 0); }; e(0.178, 0, 0.004, '#96210f'); e(0.160, 0.004, 0.003, '#d8c2a6'); e(0.149, 0.007, 0.003, '#96210f'); }); // ('letter' = paper that no snow ever lies on)
    this.moonlet = prop2(ctx, (g) => { g.paint({ word: 63 }); g.plate(Array.from({ length: 16 }, (_, i): V2 => { const a = (i / 16) * 6.2832; return [Math.cos(a) * 0.060, Math.sin(a) * 0.060]; }), 0.006, { color: '#96210f', kind: 'letter', line: 'thin' }).rotX(-Math.PI / 2); const c: V2[] = []; for (let i = 0; i <= 8; i++) { const a = -1.9 + (i / 8) * 3.8; c.push([Math.cos(a) * 0.040, Math.sin(a) * 0.040]); } for (let i = 8; i >= 0; i--) { const a = -1.9 + (i / 8) * 3.8; c.push([Math.cos(a) * 0.029 - 0.014, Math.sin(a) * 0.031]); } g.plate(c, 0.005, { color: '#fff6e6', kind: 'letter', line: 'thin' }).rotX(-Math.PI / 2).move(0, 0.005, 0); });
    for (const [id, who, lift, stand] of [['beru', m.beru, 1.0, [BY[0] - 1.02, BY[2] + 0.62]], ['chika', m.chika, 0.7, [RUB[0] - 0.55, RUB[2] + 0.85]]] as const) ctx.interact({ id, at: who as never, lift, r: 0.5, stand: stand as V2, when: () => m.is('out') && !m.busy && this.hand !== null && !(id === 'beru' && this.solved), priority: 0.1, use: () => { void this.give(id); } });
    this.box = prop2(ctx, (g) => { g.paint({ word: C.car2 }); g.box(0.5, 0.42, 1.0, { color: '#7a4a35', kind: 'wood', bevel: 0.02 }); });
    // floors
    const nav = ctx.nav, d = DOCK2.at; this.floor2 = nav.area(floorAt(d), d[1] + FLOORY, { on: false }); this.way2 = nav.area([[d[0] - 2.9, d[2] - 0.35], [d[0] - 1.6, d[2] - 0.35], [d[0] - 1.6, d[2] + 0.52], [d[0] - 2.9, d[2] + 0.52]], d[1] + FLOORY, { on: false });
    this.iceBlock = nav.block({ x: BY[0], z: BY[2], r: 0.62 }); nav.block({ x: P.heap[0], z: P.heap[2], r: 0.78 });
    m.g.names({ 'goal.3-1.soup': { pos: m.beru.pos, lift: 1.1 }, 'goal.3-1.next': () => m.car2.to3([0, 1.5, 0]) }); // (the frozen man, not the lever that the fox looks at; and the second car, which has no riddle of its own)
    m.g.hint({ id: 'soup', about: { verb: 'read alone; set 火', needs: 'スープ from スタート and ストップ; 火 and 水 from the shrine; teeth that say ス', kanji: '火 and 水 on the lever', funny: 'frozen soup with a spoon in it, a puddle with a stick' }, open: () => m.is('out') && !this.solved && !m.busy, goal: () => (m.is('cold') && !this.hot ? ('goal.3-1.hot' as StrId) : ('goal.3-1.soup' as StrId)),
      look: () => (this.hand === 'soup+' ? { at: { pos: m.beru.pos, lift: 1.1 }, thing: 'man in the ice' } : { at: [lx, ly + 0.9, lz + 0.2], thing: m.is('cold') && !this.hot ? 'switch that stands on water' : 'stone switch on the machine' }), sign: () => (this.hot ? null : '火'), think: () => (this.hand === 'soup+' ? null : { a: { pos: m.beru.pos, lift: 1.1 }, aName: 'teeth that say “su su su”', b: [mach.at.b1[0], mach.at.b1[1], mach.at.b1[2]], bName: 'button that begins with “su”' }), show: () => this.help() });
    m.g.hint({ id: 'car2', about: { verb: 'press and watch', needs: 'the words of the first car, without their first sounds', kanji: '閉', funny: 'a mouth full of toast' }, open: () => this.inCar && !m.is('go2') && !m.busy, look: () => ({ at: { pos: m.chika.pos, lift: 0.7 }, thing: 'girl with the cap' }), think: () => null, show: () => { const n = this.need2; if (n) { this.board.move(n); void this.press(n); } }, count: () => ({ of: 3, done: (m.is('in2') ? 1 : 0) + (m.is('light2') ? 1 : 0) }) });
  }

  restore(): void {
    const { m } = this, { ctx, beru } = m; this.counter.visible = false; this.icicle.visible = false; this.page.visible = this.tool.visible = this.mark.visible = false; this.moonlet.visible = m.is('stamped');
    this.hot = m.is('hot'); this.setLever(this.hot ? 1 : 0); this.frost.visible = !this.hot && m.is('night'); for (const k of KINDS) if (m.is(k + '.seen')) this.shown[k].visible = true;
    this.toasts = Math.min(5, m.g.num('toasts')); this.stack();
    beru.place(BY, -0.42);
    if (this.solved) { this.ice.visible = false; this.iceBlock.on = false; beru.flame = 0.75; beru.settle('stand'); m.lamp(C.litFire, true); ctx.reveal.set(C.beruHut, 1); m.lamp(C.litHut, true); } else { beru.flame = 0.10; beru.settle('iced'); this.counter.visible = m.is('night'); }
    if (m.is('round2')) { this.opened(); }
    if (m.is('in2')) { this.open2 = false; m.car2.door('L', 0); }
    if (m.is('light2')) { this.lamp2 = true; m.car2.lamp = 1; m.car2.press('light', 1); m.lamp(C.litCar2, true); }
    if (!m.is('out')) return;
    ctx.cam.floorY = P.top; ctx.cam.target = m.her; m.chika.place(RUB, -1.7); m.chika.flame = 1;
    this.away2 = m.is('go2') && !game.visiting; if (this.away2) { void this.leave(true); return; } // (who comes back to look finds the second car waiting; its lever is the way out)
    const w = ctx.app.where?.(ctx.id), c = m.car2, there = w ? w.x - c.pos.x : 9; if (m.is('in2') || (m.is('round2') && Math.abs(there) < 2.1)) { m.her.place(c.to3([Math.max(-1.6, Math.min(0.6, there)), FLOORY, 0.3]), 0.4); m.chika.place(c.to3([1.3, FLOORY, 0.12]), -0.6); ctx.cam.cut('cabin2'); this.now = 'cabin2'; } else ctx.cam.cut('moon');
    const held = store.get('a3s1.hand'); if (typeof held === 'string' && held in this.items && !m.is('in2')) this.take(held as Item);
    if (!m.is('zero') && !this.solved) void ctx.opened.then(() => this.arrive()); // the game was closed on her first steps out here
    if (this.solved && !m.is('round2')) void ctx.opened.then(() => this.after());
  }

  /** She steps out. */
  async arrive(): Promise<void> {
    const { m } = this, { ctx, chika } = m; ctx.cam.floorY = P.top; ctx.cam.target = m.her; void ctx.cam.play('moon', 2.8); m.g.fox.follow(); if (m.her.pos.x < m.car.pos.x + 1.4) void m.her.walkTo(m.car.to3([1.72, FLOORY, 0.12])); // to the door: one look outside
    void chika.walkTo(RUB, { speed: 2.9 }).then(async () => { await chika.turnTo(m.beru); }); await ctx.wait(1.4); void m.g.tell('s31.arrive'); await ctx.wait(1.2); await this.zero(); m.mark('zero'); this.teeth = 1.2;
  }
  /** His counter clicks. Another departure without anybody. */
  private async zero(): Promise<void> { const { m } = this; for (const k of KINDS) m.g.saw(WORDS[k], `label.${k}`); m.g.saw('ゼロ', 'counter'); audio.sfx('tick', { gain: 1 }); audio.sfx('clank', { gain: 0.25, pitch: 9 }); await m.say('beru', 'be.zero', { hold: 0.9 }); }

  // ───────────────────────────────────────── the machine

  private setLever(k: number): void { this.lever.rotation.x = lerp(0.62, -0.72, k); this.needle.rotation.z = lerp(1.05, -1.05, k); }
  private async turn(hot: boolean): Promise<void> {
    const { m } = this, { ctx } = m; this.hot = hot; m.mark('hot', hot); audio.sfx('lever'); audio.sfx(hot ? 'fire' : 'freeze', { delay: 0.25, gain: 0.7 }); void ctx.tween(0.3, (k) => this.setLever(hot ? k : 1 - k), ease.back); m.g.saw('火', 'lever'); m.g.saw('水', 'lever');
    this.frost.visible = true; void ctx.tween(1.2, (k) => { const s = hot ? 1 - k : k; this.frost.scale.y = Math.max(0.01, s); this.frost.position.y = (1 - s) * (P.machine[1] + 2.2); }).then(() => { this.frost.visible = !hot; }); if (hot) { audio.sfx('melt', { delay: 0.3, gain: 0.5 }); fx.smoke([P.machine[0] + 0.7, P.machine[1] + 3.1, P.machine[2]], { quiet: true }); }
  }
  /** What it was asked for, as hot or as cold as it is set. */
  private vending = false;
  private async vend(k: Kind): Promise<void> {
    if (this.vending) return; this.vending = true; const { m } = this, { ctx } = m, it: Item = `${k}${this.hot ? '+' : '-'}`, o = this.items[it]; m.mark('hand', it); /* (whoever closes the game now finds it in her hands) */ m.g.saw(WORDS[k], `label.${k}`); void this.spell(this.lamps[k]); audio.sfx('switch'); await ctx.wait(0.4); audio.sfx('whirr', { gain: 0.5 }); await ctx.wait(0.3);
    if (!m.is(k + '.seen')) { m.mark(k + '.seen'); const w = this.shown[k]; w.visible = true; audio.sfx('pop'); void ctx.tween(0.45, (q) => w.scale.set(1.25 * q, 1.25 * q, 0.5), ease.back); m.confirm(WORDS[k], `out.${k}`); }
    this.putDown(); const [x, y, z] = this.tray; o.visible = true; o.rotation.set(0, 0, 0); if (k === 'toast') { audio.sfx(this.hot ? 'ding' : 'clank', { gain: 0.7 }); await ctx.tween(0.55, (q) => o.position.set(x, y + Math.sin(q * Math.PI) * 0.75 - 0.02, z), ease.linear); if (!this.hot) audio.sfx('thud', { gain: 0.6 }); }
    else { audio.sfx('tray'); await ctx.tween(0.35, (q) => o.position.set(x, y + 0.35 * (1 - q * q), z), ease.linear); }
    if (it === 'soup-') { audio.sfx('freeze', { gain: 0.6 }); void m.her.play('surprise'); } if (!this.hot) m.mark('cold');
    await ctx.wait(0.2); this.vending = false; this.take(it); void m.her.turnTo(0.35); if (k === 'toast') this.bake(); // (she turns round with it: what comes out of there is the clue)
  }
  private async spell(l: readonly Lamp[]): Promise<void> { for (const x of l) { audio.beat(x.char, 0.8, this.m.pan(x.pos.x)); void this.m.glow(x, 1.5, 0.07).then(() => this.m.glow(x, 0.6, 0.5)); await this.m.ctx.wait(0.17); } }
  private shy: Item | null = null;
  /** Steam on the nose, or a cold drip: somebody would rather stand over there. */
  private async shyAway(it: Item): Promise<void> {
    const { m } = this, { ctx } = m, f = m.g.fox, h = m.her.pos, a = f.at.x - h.x, b = f.at.z - h.z, l = Math.sqrt(a * a + b * b) || 1, r = Math.max(1.7, l + 0.75), p = new Vector3(h.x + (a / l) * r, BY[1], h.z + (b / l) * r); this.shy = it; ctx.nav.snap(p);
    if (it.endsWith('-') || it === 'ice+') { void f.do('sneeze'); await ctx.wait(0.8); } else audio.sfx('foxhop'); if (f.mode !== 'follow') return;
    await f.sit([p.x, p.y, p.z], { speed: 3.8, pose: 'wary', look: m.her }); await ctx.wait(1.9); if ((f.mode as string) === 'stay' && !m.busy) f.follow();
  }
  private take(it: Item): void { this.hand = it; this.shy = null; this.m.mark('hand', it); this.m.her.settle('carry'); this.hold(); }
  /** Whatever she holds goes back where it came from. */
  private putDown(): void { if (this.hand) { this.items[this.hand].visible = false; this.hand = null; } this.m.mark('hand', false); this.m.her.settle('stand'); }
  private hold(): void { const { hand, m } = this; if (!hand) return; const o = this.items[hand], h = m.her; o.visible = true; o.position.set(h.pos.x + Math.sin(h.yaw) * 0.27, h.pos.y + h.air + 0.50, h.pos.z + Math.cos(h.yaw) * 0.27); o.rotation.set(hand === 'ice+' ? 0.75 : hand === 'soup+' ? 0.28 : 0, h.yaw, 0); o.scale.setScalar(0.82); } // (flat things are held so that one can see into them)
  /** Five toasts are a tower. Somebody moves in. */
  private bake(): void { const { m } = this; if (this.toasts >= 5) return; this.toasts++; m.mark('toasts', this.toasts); this.stack(); audio.sfx('tok', { pitch: this.toasts * 2 }); if (this.toasts === 5) { const b = this.bird, [x, y, z] = this.drops; b.visible = true; audio.sfx('wings'); void m.ctx.tween(1.1, (k) => { b.position.set(x + 2.4 * (1 - k), y + 1.45 + 1.7 * (1 - k) * (1 - k) + Math.sin(k * 9) * 0.1 * (1 - k), z + 0.4 * (1 - k)); b.rotation.y = 0.4; }).then(() => { audio.sfx('sparkle', { gain: 0.4 }); m.mark('tower'); }); } }
  private stack(): void { const n = this.toasts, [x, y, z] = this.drops; for (let i = 0; i < 5; i++) { q4.setFromEuler(e4.set(-Math.PI / 2, 0, i * 0.7)); m4.compose(v4.set(x, i < n ? y + 0.05 + i * 0.085 : -80, z + 0.14), q4, s4.setScalar(1.5)); m4.toArray(this.tower.instanceMatrix.array, i * 16); } this.tower.instanceMatrix.needsUpdate = true; this.bird.visible = n >= 5; this.bird.position.set(x, y + 0.48, z); this.bird.rotation.y = 0.4; }
  private async bill(): Promise<void> { const { m } = this, { ctx } = m; m.g.saw('ハシ', 'bill'); audio.beat('ハ', 0.7); void ctx.wait(0.17).then(() => audio.beat('シ', 0.7)); await ctx.wait(0.6); m.beru.lookAt(m.her); m.chika.lookAt(m.her); await ctx.wait(0.8); m.her.lookAt(P.moon); audio.sfx('whistle', { gain: 0.2 }); await ctx.wait(1.9); m.her.lookAt(null); m.mark('bill'); }

  // ───────────────────────────────────────── who gets it

  private async give(to: 'beru' | 'chika'): Promise<void> {
    const { m } = this, { ctx, beru, chika } = m, it = this.hand; if (!it) return; const o = this.items[it], who = to === 'beru' ? beru : chika, y = to === 'beru' ? 1.08 : 0.62;
    void m.her.play('give'); audio.sfx('tray', { gain: 0.3 }); this.hand = null; m.mark('hand', false); m.her.settle('stand'); const a = o.position.clone(), f = (): V3 => [who.pos.x + Math.sin(who.yaw) * 0.42, who.pos.y + y, who.pos.z + Math.cos(who.yaw) * 0.42]; if (to === 'chika' || this.solved) await who.turnTo(m.her); else who.lookAt(m.her); await ctx.tween(0.45, (k) => { const b = f(); o.position.set(lerp(a.x, b[0], k), lerp(a.y, b[1], k) + 0.14 * Math.sin(k * Math.PI), lerp(a.z, b[2], k)); });
    const done = (): void => { o.visible = false; };
    if (to === 'chika') switch (it) {
      case 'soup+': void m.say('chika', 'スープ！', { act: 'surprise' }); audio.sfx('breathe'); await ctx.wait(1.3); await chika.turnTo(beru); await ctx.tween(0.6, (k) => { const b: V3 = [beru.pos.x - 0.42, beru.pos.y + 1.08, beru.pos.z + 0.25]; o.position.lerp(v4.set(b[0], b[1], b[2]), k); }); done(); return this.thaw();
      case 'toast+': void chika.play('eat'); audio.sfx('scrape', { gain: 0.3 }); await ctx.wait(1.6); done(); void chika.play('cheer'); audio.sfx('sparkle', { gain: 0.4 }); await ctx.wait(0.9); return;
      case 'toast-': void chika.play('eat'); await ctx.wait(0.5); audio.sfx('tok'); await ctx.wait(0.4); audio.sfx('tok', { pitch: 2 }); void chika.play('shake'); await ctx.wait(0.9); done(); return;
      case 'ice-': void chika.play('eat'); await ctx.wait(1.4); done(); audio.sfx('freeze'); for (let i = 0; i < 5; i++) { chika.flame = i % 2 ? 1 : 0.1; await ctx.wait(0.12); } void chika.play('panic'); chika.flame = 0.35; await ctx.wait(1.2); chika.flame = 1; return;
      case 'ice+': void chika.play('drink'); audio.sfx('bubble'); await ctx.wait(1.6); done(); void chika.play('nod'); return;
      case 'soup-': audio.sfx('knock'); void chika.play('huh'); await ctx.wait(1.2); return this.onHeap(o);
    }
    switch (it) {
      case 'soup+': done(); return this.thaw();
      case 'soup-': audio.sfx('glass'); void beru.play('knock'); await ctx.wait(0.5); audio.sfx('glass', { pitch: 3 }); await ctx.wait(0.9); return this.onHeap(o);
      case 'toast+': beru.settle('stand'); void beru.play('sip'); audio.sfx('scrape', { gain: 0.3 }); await ctx.wait(1.4); done(); beru.flame = 0.5; audio.sfx('fire', { gain: 0.5 }); this.melt(3); await ctx.wait(2.0); void ctx.tween(1.2, (k) => { beru.flame = 0.5 - 0.4 * k; }); beru.settle('iced'); this.teeth = 1.6; return;
      case 'toast-': void beru.play('knock'); audio.sfx('knock'); await ctx.wait(0.9); void beru.play('listen'); await ctx.wait(1.4); done(); audio.sfx('thud', { gain: 0.4 }); return;
      case 'ice-': case 'ice+': void beru.play('sip'); await ctx.wait(1.3); done(); audio.sfx('freeze'); this.icicle.visible = true; void ctx.tween(0.5, (k) => this.icicle.scale.setScalar(0.3 + 0.9 * k), ease.back); void beru.play('shiver'); this.teeth = 1.2; await ctx.wait(1.2); return;
    }
  }
  /** Another bowl on the hill, with a small bow. He has done this for a hundred years. */
  private async onHeap(o: Mesh): Promise<void> {
    const { m } = this, { ctx } = m, i = this.heaped < this.heap.count ? this.heaped++ : this.heap.count - 1, a = o.position.clone(), b = new Vector3().setFromMatrixPosition(m4.fromArray(this.heap.instanceMatrix.array, i * 16));
    if (this.solved) await m.beru.turnTo([b.x, b.z] as never); await ctx.tween(0.7, (k) => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * Math.PI) * 0.5; }); audio.sfx('glass', { pitch: -4 }); o.visible = false; m4.compose(b, q4.setFromEuler(e4.set(0, i, 0)), s4.setScalar(0.95)); m4.toArray(this.heap.instanceMatrix.array, i * 16); this.heap.instanceMatrix.needsUpdate = true;
    void m.beru.play('bow'); await ctx.wait(1.3); void m.beru.turnTo(-0.42); this.teeth = 1.0;
  }
  private melt(n: number): void { for (let i = 0; i < n; i++) { const j = (i * 5 + 2) % this.lumpsAt.length; this.lump(j, 0.7); } this.ice.instanceMatrix.needsUpdate = true; audio.sfx('melt', { gain: 0.5 }); }
  private lump(i: number, k: number, x = 0, y = 0, z = 0, turn = 0): void { const p = this.lumpsAt[i]; q4.setFromEuler(e4.set(p.tilt[0] + turn, p.yaw + turn, p.tilt[1] + turn * 0.7, 'YXZ')); m4.compose(v4.set(BY[0] + p.at[0] + x, BY[1] + p.at[1] + y, BY[2] + p.at[2] + z), q4, s4.set(p.scale[0] * k, p.scale[1] * k, p.scale[2] * k)); m4.toArray(this.ice.instanceMatrix.array, i * 16); }

  /** Hot soup. The ice sings, cracks, bursts. */
  private async thaw(): Promise<void> {
    const { m } = this, { ctx, beru, chika } = m; m.mark('soup'); m.busy = true;
    try {
      await ctx.cutscene(async () => {
        this.now = 'beru'; void ctx.cam.play('beru', 1.2); beru.settle('stand'); void beru.play('sip'); fx.hush(1.2); await ctx.wait(0.8); beru.flame = 0.45; audio.sfx('light', { pitch: -7 }); await ctx.wait(0.25);
        for (let i = 0; i < 3; i++) { audio.sfx('glass', { pitch: i * 4, gain: 0.5 }); ctx.cam.shake(0.03, 0.12); await ctx.wait(0.13); } audio.sfx('crack'); await ctx.wait(0.24); audio.sfx('crack', { pitch: 4 }); await ctx.wait(0.18);
        this.burst = 0; void m.flood(C.ice, [BY[0], BY[1] + 0.4, BY[2]], 0.35, 5); audio.sfx('pof'); audio.sfx('glass', { pitch: -5 }); ctx.cam.shake(0.10, 0.4); beru.flame = 1.35; audio.sfx('fire'); audio.yes(); this.icicle.visible = false; void beru.play('joy'); void chika.play('fall');
        void m.give('スープ', [BY[0], BY[1] + 0.8, BY[2]], { seconds: 1.8, reach: 9 }); m.lamp(C.litFire, true, [BY[0], BY[1] + 1.4, BY[2]]); void m.flood(C.beruHut, P.hut, 1.8, 7); m.lamp(C.litHut, true); m.g.confirm('スープ', 'works.beru', { at: [BY[0] - 1.1, BY[1] + 1.55, BY[2] + 0.4] }); await ctx.wait(1.0);
        this.iceBlock.on = false; void m.say('beru', 'スープ… ヨシ！', { hold: 0.6, romaji: 'suupu… yoshi!' }); void beru.play('salute'); await ctx.wait(0.7); chika.settle('stand');
        await this.stampIt();
      }, { skip: true });
    } finally { this.solvedNow(); m.busy = false; }
    void this.after();
  }
  private solvedNow(): void { const { m } = this, { beru } = m; this.ice.visible = false; this.iceBlock.on = false; this.icicle.visible = false; this.counter.visible = false; this.shut(); this.moonlet.visible = true; m.her.scarf.mood = 'free'; m.her.lookAt(null); m.chika.lookAt(null); beru.flame = Math.max(0.22, Math.min(0.75, beru.flame)); if (!m.busy || beru.flame < 0.3) beru.flame = 0.75; beru.settle('stand'); beru.stop(); m.chika.settle('stand'); m.chika.flame = 1; m.mark('stamped'); m.lamp(C.litFire, true); m.lamp(C.litHut, true); m.ctx.reveal.set(C.beruHut, 1); m.g.fox.body.nav = m.ctx.nav; m.g.fox.follow(); }
  /** He sees her. He looks at his counter. He looks at her. ワン！ Then the stamp, and whoever sits on the page gets one too. */
  private async stampIt(): Promise<void> {
    const { m } = this, { ctx, beru, her } = m, f = m.g.fox; void beru.turnTo(-0.25); beru.lookAt(null); void ctx.cam.play('tally', 0.9); void beru.play('tally'); void m.say('beru', 'be.zero', { hold: 0.3 }); await ctx.wait(0.9); her.lookAt(beru);
    this.count('ワン'); audio.sfx('tick', { gain: 1 }); audio.sfx('ding', { delay: 0.12 }); m.g.saw('ワン', 'counter'); await ctx.wait(0.45); void beru.play('joy'); void m.say('beru', 'be.one', { hold: 0.7 }); await ctx.wait(0.6); m.confirm('ゼロ'); m.confirm('ワン');
    const at: V3 = [BY[0] - 0.55, BY[1] + 0.02, BY[2] + 1.05], pg = this.page, on = (x: number, y: number, z: number): V3 => [at[0] + x * Math.cos(TURN) + z * Math.sin(TURN), at[1] + y, at[2] - x * Math.sin(TURN) + z * Math.cos(TURN)];
    void m.chika.walkTo([BY[0] + 0.62, BY[1], BY[2] + 0.62]).then(() => { void m.chika.turnTo(-0.9); m.chika.lookAt(at); }); if (Math.hypot(her.pos.x - at[0], her.pos.z - at[2]) < 1.5) void her.walkTo([at[0] - 1.12, at[1], at[2] + 0.10] as never, { face: beru }); her.scarf.mood = 'up'; her.lookAt(at);
    pg.visible = true; pg.position.set(...at); pg.rotation.y = TURN; audio.sfx('page'); void ctx.tween(0.35, (k) => pg.scale.setScalar(Math.max(0.01, k)), ease.back);
    f.body.nav = null; void ctx.wait(0.35).then(() => ctx.cam.play('page', 1.1)); await Promise.race([Promise.all([f.sit(on(0.31, 0.04, 0.02), { speed: 4.6, look: beru }), beru.walkTo([at[0] + 0.02, at[1], at[2] - 0.78], { speed: 2.2 }).then(() => beru.turnTo([at[0], at[2]] as never))]), ctx.wait(1.5)]);
    { const a = beru.flame, b = m.chika.flame; void ctx.tween(1.0, (k) => { beru.flame = lerp(a, 0.22, k); m.chika.flame = lerp(b, 0.42, k); }); } await ctx.wait(0.1); /* (two lamps right over a white page: they hold their breath) */ f.look([at[0], at[1] + 1.2, at[2] - 0.4]);
    const lay = (i: number, p: V3, size: number): void => this.glyphs.place(i, p, FLAT, size); f.body.stop(); f.body.yaw = -1.25; // its tail lies on its own page, and not over what is stamped on the other one
    await this.stampOn(on(-0.25, 0.045, -0.06), 0.42, () => { this.mark.visible = true; this.mark.position.set(...on(-0.25, 0.050, -0.06)); this.mark.rotation.y = TURN; }, () => { lay(this.seal[0], on(-0.25, 0.066, -0.06), 0.27); });
    lay(this.seal[1], on(-0.315, 0.062, 0.235), 0.115); lay(this.seal[2], on(-0.195, 0.062, 0.235), 0.115); this.date.forEach((i, k) => lay(i, on(-0.515, 0.062, (k - (this.date.length - 1) / 2) * 0.088), 0.078)); audio.sfx('pen', { gain: 0.5 }); await ctx.wait(0.2);
    // whoever sits on a page belongs to it
    const b = f.at, back: V3 = [b.x, b.y + 0.12, b.z - 0.02]; f.look([b.x, b.y + 1.4, b.z]); await this.stampOn(back, 0.62, () => { f.settle('flat'); this.moonlet.visible = true; }, () => { void f.do('shiver'); }); audio.sfx('sneeze'); m.mark('stamped'); m.print('a3s1.stamp', 'One passenger'); await ctx.wait(0.4); f.settle('sit'); void f.do('offended'); await ctx.wait(0.25);
    fx.puff(on(-0.28, 0.12, 0.05), { quiet: true, size: 0.5 }); fx.puff(on(0.10, 0.12, 0.16), { quiet: true, size: 0.55 }); audio.sfx('page'); void ctx.tween(0.16, (k) => pg.scale.set(1 - 0.5 * k, 1, 1)); await ctx.wait(0.15); this.shut(); // she closes the book: a little snow flies up, and it is in her bag again
    her.scarf.mood = 'free'; her.lookAt(null); m.chika.lookAt(null); m.chika.flame = 1; void ctx.tween(0.8, (k) => { beru.flame = lerp(0.22, 0.75, k); });
  }
  private shut(): void { this.page.visible = this.tool.visible = this.mark.visible = false; for (const i of [...this.seal, ...this.date]) this.glyphs.place(i, [0, -50, 0], undefined, 0.1); }
  /** It takes aim, comes down with all its weight, rocks once, and goes up again. */
  private async stampOn(p: V3, aim: number, hit: () => void, off: () => void): Promise<void> {
    const { ctx, beru } = this.m, o = this.tool; o.visible = true; o.rotation.set(0, TURN, 0); o.scale.setScalar(1); void beru.play('stamp', { speed: 0.62 } as never);
    await ctx.tween(0.28, (k) => o.position.set(p[0], p[1] + lerp(1.7, aim, k), p[2] - 0.45 * (1 - k)), ease.out); await ctx.tween(0.16, (k) => { o.position.y = p[1] + aim + 0.05 * Math.sin(k * Math.PI * 0.5); });
    await ctx.tween(0.11, (k) => { o.position.y = p[1] + (aim + 0.05) * (1 - k * k); }, ease.linear); hit(); audio.sfx('stamp', { gain: 1 }); audio.sfx('thud', { gain: 0.6 }); ctx.cam.shake(0.09, 0.22); fx.puff([p[0], p[1] + 0.02, p[2] + 0.16], { quiet: true, size: 0.3 });
    await ctx.tween(0.24, (k) => { o.scale.y = 1 - 0.20 * Math.sin(Math.min(1, k * 2.2) * Math.PI); o.rotation.z = 0.07 * Math.sin(k * Math.PI * 2); o.rotation.x = 0.05 * Math.sin(k * Math.PI * 2 + 1.2) * (1 - k); }, ease.linear);
    let up = false; await ctx.tween(0.26, (k) => { const h = 1.7 * k * k; o.position.set(p[0], p[1] + h, p[2] - 0.45 * k); if (!up && h > 0.13) { up = true; off(); } }, ease.linear); if (!up) off(); o.visible = false;
  }
  /** The red moon on the fox's back goes where the back goes. */
  private ride3(): void { const o = this.moonlet, q = this.m.g.fox.body.body; q.point('hips', BACK0, v4); const x = v4.x, y = v4.y, z = v4.z; q.point('chest', BACK1, v4); const dx = v4.x - x, dy = v4.y - y, dz = v4.z - z; o.position.set((v4.x + x) / 2, (v4.y + y) / 2, (v4.z + z) / 2); e4.set(-Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)), Math.atan2(dx, dz), 0, 'YXZ'); o.quaternion.setFromEuler(e4); }

  // ───────────────────────────────────────── the second car

  /** The door is open at once: whoever wants to go in goes in. What has to be done before a departure is done meanwhile, whether anybody waits for it or not. */
  private async after(): Promise<void> {
    const { m } = this, { ctx, beru, chika } = m, there = (): boolean => !this.away2 && !m.busy; this.now = 'east'; void ctx.cam.play('east', 1.9); void m.flood(C.car2, m.car2.to3([-2, 1, 0]), 2.0, 9); m.mark('round2'); audio.sfx('cabledoor'); void ctx.tween(0.7, (k) => m.car2.door('L', k), ease.back); this.opened();
    // somebody has helped herself to a toast
    this.items['toast+'].visible = false; void chika.play('eat'); void chika.walkTo(m.car2.to3([1.3, FLOORY, 0.12]), { speed: 2.6 }).then(() => chika.turnTo(-0.7)).then(() => { if (there()) void chika.play('eat'); this.calling = 4.5; });
    // and nothing leaves without a knock on its wheels: ting. He listens. In order
    beru.hammer = true; await beru.walkTo([14.0, BY[1], 0.35], { speed: 1.7 }); await beru.turnTo(Math.PI / 2); if (there()) { void beru.play('tock'); for (const [d, n] of [[0.55, 0], [0.85, 4], [1.15, 7]] as const) audio.sfx('xylo', { pitch: n + 5, gain: 0.5, delay: d }); await ctx.wait(1.6); void beru.play('listen'); await ctx.wait(1.6); } beru.hammer = false; if (there()) void beru.play('salute');
  }
  private opened(): void { this.open2 = true; this.m.car2.door('L', 1); this.floor2.on = true; this.way2.on = true; this.m.ctx.reveal.set(C.car2, 1); }

  /** The second car is on its way. */
  private away2 = false;
  private get need2(): Need | null { return !this.inCar || this.away2 ? null : this.open2 ? 'door' : !this.lamp2 ? 'light' : 'start'; }
  /** Her mouth is full: every word loses its first sound. */
  private async wants(n = this.need2): Promise<void> {
    const { m } = this, c = m.car2, { chika } = m; if (!n || this.still || m.busy) return; this.calling = 0; const at = n === 'door' ? c.to3([-2.2, 1, 0.1]) : c.to3([12, n === 'light' ? 1.6 : 5, -9]), T = { door: ['…オア！', '…oa!'], light: ['…アイト！', '…aito!'], start: ['…ウタート！', '…utaato!'] }[n];
    chika.lookAt(at); await chika.turnTo([at[0], at[2]] as never); void chika.play('point'); await m.say('chika', T[0], { romaji: T[1], hold: 0.8 }); chika.lookAt(m.her);
  }
  private async press(k: Key): Promise<void> {
    const { m } = this, { ctx, chika } = m, c = m.car2; if (m.busy) return; this.calling = 0; this.still = true; void ctx.wait(1.3).then(() => { this.still = false; }); const knob: Knob = k === 'open' || k === 'shut' ? 'door' : k; m.g.saw(LABEL[knob], 'car2'); void this.board.say(knob);
    if (k === 'bell') { audio.sfx('say', { who: 'lantern', pitch: -9, gain: 0.5, delay: 0.7 }); void ctx.wait(0.7).then(() => m.say('beru', 'be.yes', { hold: 0.6 })); void chika.play('nod'); return; }
    if (k === 'door' || k === 'open' || k === 'shut') { const o = k === 'door' ? !this.open2 : k === 'open'; if (o === this.open2) { audio.sfx('cabledoor', { gain: 0.6 }); return; } this.open2 = o; m.mark('in2', !o); audio.sfx('cabledoor'); if (o) this.way2.on = true; if (!o && !this.lamp2) audio.yes(1, 3); await ctx.tween(0.5, (t) => c.door('L', o ? t : 1 - t)); audio.sfx('thud', { gain: 0.5 }); if (!o) { m.confirm('ドア', 'works2.ドア'); this.way2.on = false; void chika.play('yoshi'); void m.say('chika', '…オア、…オシ！', { romaji: '…oa, …oshi!', hold: 0.7 }); await ctx.wait(1.3); void this.wants(); } return; }
    if (k === 'light') { this.lamp2 = !this.lamp2; this.board.knife(this.lamp2); audio.sfx(this.lamp2 ? 'light' : 'relay'); m.mark('light2', this.lamp2); m.lamp(C.litCar2, this.lamp2); void ctx.tween(0.4, (t) => { c.lamp = this.lamp2 ? t : 1 - t; }); if (this.lamp2) { audio.yes(2, 3); chika.flame = 1.6; void ctx.wait(0.5).then(() => { chika.flame = 1; }); void chika.play('yoshi'); } return; }
    if (k === 'stop') { audio.sfx('whirr', { gain: 0.4 }); void chika.play('nod'); return; }
    if (this.open2) { this.ride.jerk(); void chika.play('panic'); await ctx.wait(0.9); return this.wants('door'); } if (!this.lamp2) { this.ride.jerk(); return this.wants('light'); }
    m.mark('go2'); this.away2 = true; audio.yes(3, 3); return this.leave(false);
  }
  /** Up through the top of the clouds, towards a town without a light. */
  private async leave(again: boolean): Promise<void> {
    const { m } = this, { ctx, chika, her, car2: c } = m, f = m.g.fox; m.busy = true; store.set('cabinDone');
    await ctx.cutscene(async () => {
      if (again) { her.place(c.to3([0.5, FLOORY, 0.3]), 1.2); chika.place(c.to3([1.3, FLOORY, 0.1]), 1.5); } f.body.nav = null; f.show(c.to3([0.95, FLOORY, 0.45]), 1.5); f.settle('sit'); m.board(c, [her, chika, f.body]); void her.walkTo(c.to3([0.95, FLOORY, -0.12])).then(() => her.turnTo(Math.PI / 2)); void chika.walkTo(c.to3([1.55, FLOORY, 0.12])).then(() => chika.turnTo(Math.PI / 2));
      this.ride.start(); audio.sfx('clank'); audio.loop('cablecar', 0.5); audio.loop('wind', 0.4); this.floor2.on = false; m.beru.play('salute' as never).catch(() => { /* he stays */ }); void ctx.cam.play('up', 2.4); await ctx.wait(4.2);
      ctx.cam.floorY = 0; const p = c.pos, far: V3 = [p.x + 30, p.y + 8, p.z - 4]; // three faces at a lit window, seen from out here in the dark. They stand on something
      m.lean = 0.3; for (const [a, x, z, up] of [[her, 1.90, 0.235, 0.40], [chika, 1.70, -0.235, 0.40], [f.body, 1.80, -0.02, 0.58]] as const) { a.stop(); a.pos.copy(c.to([x, FLOORY, z], v4)); a.yaw = Math.PI / 2; a.air = up; } f.settle('stand'); this.box.visible = true; ctx.cam.cut(this.ride.shot(ctx.cam.shots.faces, 0, 2.1));
      void chika.play('eat'); her.lookAt(far); await ctx.wait(1.4); chika.settle('stand'); chika.lookAt(far); chika.gape = 0.5; fx.hush(1.8); await ctx.wait(1.9);
    }, { skip: true });
    audio.loop('cablecar', 0); await m.g.next(); // (they stay at the window until the ink has closed)
  }
  private help(): void { const { m } = this; if (!this.hot) { void this.turn(true); return; } if (this.hand !== 'soup+') { void this.vend('soup'); return; } void m.her.walkTo([BY[0] - 0.9, BY[1], BY[2] + 0.7] as never, { near: 0.2 }).then(() => this.give('beru')); }

  // ───────────────────────────────────────── every frame

  update(dt: number): void {
    const { m } = this, { ctx, beru, chika } = m, c = m.car2; this.ride.update(dt); if (this.away2) m.carry(); this.board.update(dt); this.hold();
    c.to(LAMP2, v4); if (v4.distanceToSquared(this.lampWas) > 1e-4) { this.lampWas.copy(v4); this.litCar2.move(v4.x, v4.y, v4.z); } if (beru.pos.distanceToSquared(this.headWas) > 1e-5) { this.headWas.copy(beru.pos); this.litBeru.move(beru.pos.x, beru.pos.y + 1.45, beru.pos.z + 0.1); } this.litBeru.power = Math.min(1, beru.flame + 0.1);
    if (this.counter.visible) { beru.body.point('handL', PALM, v4); const o = this.counter, k = v4.x + v4.y * 7 + v4.z * 13 + beru.yaw * 3; o.position.copy(v4); o.position.y -= 0.05; o.rotation.y = beru.yaw; if (!(Math.abs(k - this.held2) <= 1e-4)) { this.held2 = k; this.dial(o.position, beru.yaw); } }
    else if (this.held2 === this.held2) { this.held2 = NaN; for (const i of this.digits) this.glyphs.place(i, [0, -50, 0], undefined, 0.088); }
    if (this.box.visible) { c.to([1.62, FLOORY, 0.10], v4); this.box.position.copy(v4); this.box.rotation.z = c.swing; }
    if (this.moonlet.visible) this.ride3();
    if (this.icicle.visible) { beru.body.point('head', NOSE, v4); this.icicle.position.copy(v4); }
    if (this.hand === 'soup+' || this.hand === 'toast+') { this.steam -= dt; if (this.steam < 0) { this.steam = 1.3; const o = this.items[this.hand]; fx.smoke([o.position.x, o.position.y + 0.3, o.position.z], { size: 0.5, quiet: true }); } }
    if (this.burst >= 0) { this.burst += dt; const t = this.burst; for (let i = 0; i < this.lumpsAt.length; i++) { const p = this.lumpsAt[i], a = Math.atan2(p.at[0], p.at[2]), v = 2.2 + (i % 4) * 0.5, y = Math.max(-p.at[1] + 0.06, (2.6 + (i % 3) * 0.6) * t - 5.4 * t * t); this.lump(i, Math.max(0.0001, 0.62 * (1 - Math.max(0, t - 0.9) / 0.7)), Math.sin(a) * v * Math.min(t, 0.9), y, Math.cos(a) * v * Math.min(t, 0.9), t * (5 + i)); } this.ice.instanceMatrix.needsUpdate = true; if (t > 1.6) { this.burst = -1; this.ice.visible = false; } }
    if (!m.is('out') || m.busy) return;
    this.look();
    if (this.hand && this.shy !== this.hand && m.g.fox.mode === 'follow') { const f = m.g.fox.at, a = f.x - m.her.pos.x, b = f.z - m.her.pos.z; if (a * a + b * b < 2.4) void this.shyAway(this.hand); }
    if (!this.solved) {
      this.teeth -= dt; if (this.teeth < 0 && m.is('zero') && !ctx.app.input.locked) { this.teeth = 9.5; void beru.play('shiver'); [0, 0.35, 0.7].forEach((d) => audio.sfx('tick', { delay: d, gain: 0.35, pitch: 6 })); void m.say('beru', 'ス… ス… スー…', { romaji: 'su… su… suu…', hold: 0.8 }); }
      this.rub -= dt; if (this.rub < 0 && !chika.walking) { this.rub = 2.6; void chika.play('reach'); }
      return;
    }
    this.puff -= dt; if (this.puff < 0) { this.puff = 1.5; fx.smoke([P.hut[0] + 0.72, P.hut[1] + 3.55, P.hut[2] - 0.2], { size: 0.75, quiet: true }); } // somebody has lit a fire in there
    if (this.inCar && !this.away2) { this.calling += dt; if (this.calling > 7) { this.calling = 0; void this.wants(); } }
  }
  /** What his counter shows. */
  private count(w: string): void { [...w].forEach((c, i) => this.glyphs.setChar(this.digits[i], c)); }
  private dial(p: { x: number; y: number; z: number }, yaw: number): void { const s = Math.sin(yaw), c = Math.cos(yaw); this.digits.forEach((i, n) => { const x = n ? 0.045 : -0.045, z = 0.062; this.glyphs.place(i, [p.x + x * c + z * s, p.y + 0.075, p.z - x * s + z * c], [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], 0.088); }); }
  /** Which picture belongs to where she stands. The wide one is for arriving and for walking back to the first car. */
  private look(): void {
    const { m } = this, c = m.ctx.cam, x = m.her.pos.x, want = this.inCar ? 'cabin2' : this.solved ? (x > 7.4 ? 'east' : 'moon') : x > (c.shot === c.shots.stage ? 6.6 : 7.5) && m.is('zero') ? 'stage' : 'moon'; if (this.now === want) return; this.now = want; void c.play(want, want === 'moon' ? 2.0 : 1.7);
  }
  private now = 'moon'; private puff = 0; private readonly lampWas = new Vector3(0, -99, 0); private readonly headWas = new Vector3(0, -99, 0);
}
const prop2 = (ctx: Crew['ctx'], fn: (g: Geo) => void): Mesh => { const g = new Geo(170); fn(g); const m = ctx.prop(g, { shadow: false }); m.visible = false; return m; };
/** The page lies a little askew. */
const TURN = 0.12, FLAT: [number, number, number, number] = [-Math.SQRT1_2 * Math.cos(TURN / 2), Math.SQRT1_2 * Math.sin(TURN / 2), Math.SQRT1_2 * Math.sin(TURN / 2), Math.SQRT1_2 * Math.cos(TURN / 2)], BACK0: V3 = [0, 0.262, -0.085], BACK1: V3 = [0, 0.268, 0.045];
/** The day, as on every station's stamp: 十二月二十四日. */
const today = (): string => { const d = new Date(), n = '〇一二三四五六七八九', k = (x: number): string => (x >= 20 ? n[Math.floor(x / 10)] : '') + (x >= 10 ? '十' : '') + (x % 10 ? n[x % 10] : ''); return `${k(d.getMonth() + 1)}月${k(d.getDate())}日`; };
const LAMP2: V3 = [1.26, 2.5, 0.1], PALM: V3 = [0.205, 0.42, 0.10], NOSE: V3 = [0, 1.165, 0.205];
