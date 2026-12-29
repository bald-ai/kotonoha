/**
 * III-2, the gate (docs/acts/act3.md §4.4, T3 and T4). A new rule, one thing at a time: a lamp can be taken out of one sign and put into another. FIRST the hut without
 * its イ, and a man who has had the large one: the lamp that is missing hangs right beside it, and is no lamp at all but the person who leans on the tree in 休. Only when he
 * comes out again does the gate say what it lacks: ラ. One lamp in the street sits loose, and what it leaves behind is a turtle. A wrong lamp flies home by itself.
 */
import type { Mesh } from 'three';
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { LanternOne } from '../chars/lantern';
import { ease } from '../core/ease';
import { store } from '../core/store';
import type { NavPiece } from '../core/nav';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { fx } from '../fx';
import type { Lamp } from '../game/lamps';
import type { WrittenSign } from '../game/signs';
import { fireflies } from '../kit/nature';
import { curve, Geo, lerp, TAU, type V2, type V3 } from '../kit/geo';
import type { Asked, Town } from './a3s2.crew';
import { fir, Lumps } from './a3s2.fir';
import { Thing } from './a3s2.goods';
import { Hole } from './a3s2.places';
import { C, G, onShop, P, SHOPS, UP } from './a3s2.plan';
import type { Sign, Signs } from './a3s2.signs';
import type { Rest, Street } from './a3s2.street';
import { Turtle } from './a3s2.turtle';

const HUT_YAW = P.hutYaw, onHut = (x: number, y: number, z: number): V3 => [P.hut[0] + x * Math.cos(HUT_YAW) + z * Math.sin(HUT_YAW), P.hut[1] + y, P.hut[2] - x * Math.sin(HUT_YAW) + z * Math.cos(HUT_YAW)];
const DOOR = onHut(0, 0, 1.15);

/** What the two signs say as long as their lamp is missing. */
const HUT0 = 'トイレ'.replace('イ', ''), GATE0 = 'スライド'.replace('ラ', '');

/** He has had the large one. Legs crossed, on tiptoe, since midnight. */
export class Urgent extends LanternOne {
  urge = 0; private u = 0;
  protected override face(dt: number): void { super.face(dt); if (this.urge <= 0) return; this.u += dt; const k = this.urge, g = this.g, h = Math.abs(Math.sin(this.u * 6.2)); g.legL.rz -= 0.30 * k; g.legR.rz += 0.30 * k; g.hips.y += 0.045 * h * k; g.hips.rz += 0.07 * Math.sin(this.u * 3.1) * k; g.chest.rx += 0.16 * k; g.head.rz += 0.06 * Math.sin(this.u * 3.1 + 0.6) * k; g.armL.rx -= 0.55 * k; g.armR.rx -= 0.55 * k; g.armL.rz -= 0.30 * k; g.armR.rz += 0.30 * k; g.handL.rx -= 0.35 * k; g.handR.rx -= 0.35 * k; }
}

export class Gate {
  sign!: Sign; hut!: Sign; plate!: Sign; kame!: Turtle; private grow!: (k: number) => void; private lumps!: Lumps; private tree!: WrittenSign; private pass!: NavPiece; private cork!: NavPiece; private shut!: NavPiece; private sleeper!: LanternOne;
  /** イ: the person who leans on the tree. */ private person!: Lamp;
  private calling = 4; private slow = 0; /** It has come out and may go for walks. Not before: a walk would swallow the turn its scene waits for, and the scene would never end. */ private loose = false; private sway = 0; private readonly v = new Vector3(); private going = false;
  constructor(readonly t: Town, readonly s: Signs, readonly st: Street, readonly rest: Rest) {}
  private get man(): Urgent { return this.t.cast.keeper as Urgent; }
  private get ready(): boolean { return this.t.is('upper'); }
  /** It is the gate's turn: the man has been helped (or its lamp was in it already, in a climb from before). */ private get turn(): boolean { return this.ready && (this.t.is('relief') || this.t.is('la')); }
  get la(): boolean { return this.s.text(this.sign) === 'スライド'; }

  async build(): Promise<void> {
    const { t, s } = this, { ctx, g } = t, L = t.L;
    // ── two signs with a hole in each; their letters are frozen
    this.sign = s.make('スライド', 0.60, C.gate, { at: P.gateSign }, { gaps: [1], fixed: true, hue: '#8fe6da' }); this.hut = s.make('トイレ', 0.44, C.hut, { at: onHut(0, 2.36, 1.02), yaw: HUT_YAW }, { gaps: [1], fixed: true, hue: '#ffe08a' });
    for (const [sg, empty] of [[this.hut, () => this.ready && !t.is('relief') && !this.hut.lamps[1]], [this.sign, () => this.turn && !t.is('la') && !this.sign.lamps[1]]] as const) { const q = s.socket(sg, 1, this.v); void new Hole(t, sg === this.hut ? 81 : 83, [q.x, q.y, q.z + 0.03], sg.board.yaw, sg.size * 0.42, empty); }
    // ── the old plate of the shop that never opens: a tree cut in stone and gilded, and somebody who leans on it, hung on a nail
    const p = ctx.geo(101), [x, y, z] = P.plate; p.paint({ word: C.rest }); p.box(1.62, 1.06, 0.10, { color: Q.stoneDeep, kind: 'stone', bevel: 0.03, line: 'use' }).move(x, y - 0.53, z - 0.05); p.box(1.48, 0.92, 0.04, { color: INK.slate, kind: 'matte' }).move(x, y - 0.46, z + 0.02); for (const e of [-1, 1]) p.rod([x + e * 0.62, y + 0.5, z], [x + e * 0.62, y + 0.86, z - 0.04], 0.018, { color: Q.goldLeaf, kind: 'metal' }); p.cyl(0.03, 0.03, 0.09, { sides: 8, color: Q.goldLeaf, kind: 'metal' }).rotX(Math.PI / 2).move(x - 0.43, y + 0.24, z + 0.05); ctx.add(p);
    this.tree = g.sign({ id: 'plate', text: '木', at: [x + 0.24, y, z + 0.065], size: 0.80, style: 'paint', color: '#f0c65c', notice: 7, touch: false });
    const lamp = t.letters.add('イ', { at: [x - 0.42, y - 0.02, z + 0.11], size: 0.66, word: C.rest, color: '#ffd27a', lit: 0, tag: 'イ' }), nail = Object.assign(new Thing(), { width: 0 }); this.person = lamp; this.plate = { word: 'イ', size: 0.66 / 0.95, lead: 0, lamps: [lamp as Lamp | null], spots: [new Vector3()], board: nail, where: 'fixed', home: { at: [x - 0.42, y - 0.02, z + 0.035] }, on: false }; s.list.push(this.plate); s.lay(this.plate, this.plate.home);
    // ── who is there
    this.kame = ctx.actor(new Turtle(C.camera), [0, -40, 0]); this.kame.visible = false; this.sleeper = t.cast.sleeper; this.man.place(P.keeper, -0.35); this.man.urge = 1; await ctx.breathe(); this.grow = await fir(ctx); await ctx.breathe(); this.lumps = new Lumps(ctx); this.lumps.landed = (a, b, c, n) => { if (n % 2 === 0) fx.puff([a, b + 0.1, c], { quiet: true, size: 0.9 }); if (n % 3 === 0) audio.sfx('chime', { gain: 0.35, pitch: 12 - (n % 12), pan: t.pan(a) }); audio.sfx('pof', { gain: 0.3, pan: t.pan(a), pitch: -(n % 5) }); };
    // the large one: knee high, 大 on it, empty
    const c = ctx.geo(102), [cx, cy, cz] = P.cup; c.paint({ word: C.hut }); c.group(() => { c.lathe([[0.2, 0], [0.42, 0.02], [0.46, 0.045], [0.24, 0.05]], { sides: 18, color: '#f4eee2' }); c.lathe([[0.17, 0.05], [0.26, 0.12], [0.31, 0.36], [0.315, 0.62], [0.292, 0.62], [0.28, 0.36], [0, 0.16]], { sides: 18, color: '#fffaf0', kind: 'paper', line: 'bold' }); c.lathe([[0.312, 0.46], [0.318, 0.46], [0.318, 0.52], [0.313, 0.52]], { sides: 18, color: '#33538a' }); c.tube(curve([[0.30, 0.52, 0], [0.47, 0.49, 0], [0.47, 0.27, 0], [0.285, 0.23, 0]], 9), 0.036, { sides: 7, color: '#f7f2e8' }); }).move(cx, cy, cz); ctx.add(c); g.sign({ id: 'cup', text: '大', at: [cx, cy + 0.30, cz + 0.318], size: 0.36, style: 'ink', color: '#2a1712', notice: 4 });
    // the heart in the door, and light behind it
    const w = L.paper, h: V2[] = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; return [0.0079 * 16 * Math.sin(a) ** 3, 0.0079 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))] as const; }).reverse(); w.paint({ kind: 'paper', word: 63, line: 'thin' }); L.mark(w.plate(h, 0.012, { color: '#ffc24a', kind: 'paper' }).rotY(HUT_YAW), G.heart).move(...onHut(0, 1.42, 0.72)); L.glow(onHut(0, 1.42, 0.95), 1.15, '#ffb040', G.heart); ctx.light(onHut(0, 1.4, 1.2), { r: 1.4, color: '#ffc05a', word: C.litHut });
    ctx.light([P.gate[0] - 1.05, UP + 2.55, P.gate[2] - 0.75], { r: 0.8, color: '#ffe2a8', word: C.litGate }); for (const [a, b, c, q] of [[-1.4, 0.7, 1.15, 1.5], [-1.7, 3.9, 0.5, 1.5], [1.5, 5.3, 0.1, 1.3], [-0.5, 7.3, -0.5, 1.1]] as const) ctx.light([P.fir[0] + a, UP + b, P.rest[2] + c], { r: q, color: '#ffbf66', word: C.litFir });
    await ctx.breathe();
    // ── hands on
    const near = (): boolean => this.ready && !t.busy; for (const sg of s.list) sg.lamps.forEach((l, i) => { if (!l || sg === this.plate) return; ctx.interact({ id: `lamp:${sg.word}:${i}`, at: { pos: l.pos }, lift: 0, r: 0.27, near: 1.7, stand: undefined, sign: sg.word, priority: 0.35, when: () => l.visible && this.turn && (!t.is('la') || t.is('out')) && this.lies(l) !== null && s.free(this.lies(l)!.s, this.lies(l)!.i) && t.hand?.kind !== 'board' && t.hand?.kind !== 'parcel', use: () => this.touch(l) }); });
    // a gap takes any lamp
    for (const sg of s.list) if (sg.where !== 'fixed') sg.spots.forEach((p, i) => { ctx.interact({ id: `socket:${sg.word}:${i}`, at: { pos: p }, lift: 0, r: 0.27, near: 1.7, quiet: true, priority: 0.35, when: () => t.hand?.kind === 'lamp' && sg.on && !sg.lamps[i] && !t.busy, use: () => s.put(sg, i) }); });
    ctx.interact({ id: 'lamp:イ', at: { pos: lamp.pos }, lift: 0, r: 0.3, near: 1.7, priority: 0.35, when: () => { const q = this.lies(lamp); return q !== null && q.s !== this.plate && s.free(q.s, q.i) && !(q.s === this.hut && t.is('relief')) && t.hand?.kind !== 'board' && t.hand?.kind !== 'parcel'; }, use: () => this.touch(lamp) });
    for (const [id, sg, stand] of [['gate', this.sign, [P.gateSign[0] - 0.9, P.gate[2] + 1.35]], ['hut', this.hut, flat(onHut(-0.9, 0, 1.75))]] as const) ctx.interact({ id: `socket:${id}`, at: v3(s.socket(sg, 1, this.v)), r: 0.5, stand, priority: 0.4, when: () => near() && t.hand?.kind === 'lamp' && (id === 'hut' ? !t.is('relief') : this.turn), use: () => s.put(sg, 1) });
    ctx.interact({ id: 'plate', at: [x - 0.1, y, z + 0.1], r: 0.72, stand: [x - 0.2, z + 1.7], sign: '休', priority: 0.1, when: () => !t.busy && this.ready && this.plate.lamps[0] !== null && t.hand?.kind !== 'board' && t.hand?.kind !== 'parcel', use: () => this.pull() });
    ctx.interact({ id: 'tree', at: [x + 0.24, y, z + 0.1], r: 0.5, stand: [x - 0.2, z + 1.7], sign: '木', quiet: true, when: () => !t.busy && this.plate.lamps[0] === null, use: async () => { t.her.lookAt([P.fir[0], UP + 7, P.fir[2]]); audio.sfx('sparkle', { gain: 0.3 }); await ctx.wait(1.2); t.her.lookAt(null); } });
    ctx.interact({ id: 'keeper', at: this.man as never, lift: 0.9, r: 0.62, stand: [P.keeper[0] - 0.95, P.keeper[2] + 0.55], when: () => !t.busy && !t.is('relief') && !this.fonder, use: () => this.ask() });
    // afterwards he still answers: he points at what is missing, or is simply content
    ctx.interact({ id: 'keeper:glad', at: this.man as never, lift: 0.9, r: 0.62, quiet: true, when: () => !t.busy && t.is('relief') && !this.fonder && this.man.visible, use: async () => {
      const m = this.man; m.lookAt(t.her); if (t.is('open')) { void m.play('yoshi'); await t.say('keeper', 'ヨシ！', { romaji: 'yoshi!', hold: 0.7 }); } else { void this.blink(this.sign); if (!t.is('la')) void t.say('keeper', 'スライド！', { romaji: 'suraido!', hold: 1.4, words: ['slide'] }); /* (whoever asks him wants to hear his word once more) */ await m.turnTo([P.gate[0], P.gate[2]] as never); void m.play('point'); await ctx.wait(0.9); } m.lookAt(null);
    } });
    // the empty place in a sign, with nothing in her hand: it crackles
    for (const [id, sg, stand] of [['gate', this.sign, [P.gateSign[0] - 0.9, P.gate[2] + 1.35]], ['hut', this.hut, flat(onHut(-0.9, 0, 1.75))]] as const) ctx.interact({ id: `gap:${id}`, at: v3(s.socket(sg, 1, this.v)), r: 0.42, stand, quiet: true, priority: 0.36, when: () => near() && !t.hand && !sg.lamps[1] && (id === 'hut' || this.turn), use: async () => { const q = s.socket(sg, 1, this.v); void t.her.play('reach'); audio.sfx('buzz', { gain: 0.35, pitch: 5 }); fx.sparkle([q.x, q.y, q.z + 0.1], { size: 0.5, n: 5, quiet: true }); void (id === 'hut' ? t.say('keeper', 'l.toilet', { act: 'panic' }) : t.say('keeper', 'スライド！', { romaji: 'suraido!', hold: 1.4, words: ['slide'] })); /* and whose sign it is says what ought to stand there */ await ctx.wait(0.5); } });
    ctx.interact({ id: 'kame', at: this.kame as never, lift: 0.3, r: 0.55, near: 1.0, when: () => this.kame.visible && !t.busy, use: () => this.photo() });
    ctx.interact({ id: 'gate', at: [P.gate[0], UP + 1.2, P.gate[2]], r: 0.9, stand: [P.gate[0], P.gate[2] + 1.1], get priority() { return t.is('out') ? 0.7 : 0; } /* (open: a click into it means the way, whoever stands in it) */, when: () => !t.busy, use: () => this.push() });
    ctx.interact({ id: 'post', at: [P.post[0], P.post[1] + 0.9, P.post[2]], r: 0.5, stand: [P.post[0] - 0.05, P.post[2] - 1.15], quiet: true, when: () => !t.busy, use: () => this.bow() });
    s.watch.set(this.sign, () => this.slide()); s.watch.set(this.hut, () => this.toilet()); s.watch.set(this.plate, () => { this.tree.opacity(1); });
    // ── floors: the way through opens with the gate; a tree stands where a shop was
    const nav = ctx.nav; this.pass = nav.area([[P.gate[0] - 0.8, P.gate[2] - 3.2], [P.gate[0] + 0.8, P.gate[2] - 3.2], [P.gate[0] + 0.8, P.gate[2] + 0.3], [P.gate[0] - 0.8, P.gate[2] + 0.3]], UP, { on: false }) as NavPiece; this.cork = nav.block({ x: P.keeper[0], z: P.keeper[2], r: 0.34 }); this.shut = nav.block([[P.gate[0] - 1.3, P.gate[2] - 1.5], [P.gate[0] + 1.35, P.gate[2] - 1.5], [P.gate[0] + 1.35, P.gate[2] + 0.5], [P.gate[0] - 1.3, P.gate[2] + 0.5]]) as NavPiece; /* while the gate is closed nobody stands between its planks */ nav.block({ x: P.cup[0], z: P.cup[2], r: 0.45 });
    ctx.zone([[P.gate[0] - 0.85, P.gate[2] - 3.3], [P.gate[0] + 0.85, P.gate[2] - 3.3], [P.gate[0] + 0.85, P.gate[2] - 0.9], [P.gate[0] - 0.85, P.gate[2] - 0.9]], { enter: () => { if (t.is('out')) void this.leave(); } });
    if (s.list.some((x) => x.lamps.some((l) => l?.char === 'タ'))) this.flies = fireflies(ctx, { at: [-4, 2.4, 2.6], size: [32, 3.4, 5.4], count: 230, word: C.flies, radius: 0.46, color: '#dcff7a' });
    // ── what helps
    g.names({ 'goal.3-2.hut': () => v3(s.socket(this.hut, 1, this.v)), 'goal.3-2.gate': () => v3(s.socket(this.sign, 1, this.v)) }); // (the hole, never the lamp that belongs in it: that one she has to find)
    const loose = (): V3 => { const l = this.ra(); return l ? [l.pos.x, l.pos.y, l.pos.z] : onShop(0, 0.6, 3, 0.5); };
    // "The little house has lost a lamp", "The gate has lost a lamp, too": she looks for the house and the gate, not for the lamp that the fox looks at (that would be the answer)
    g.names({ 'goal.3-2.hut': () => v3(s.socket(this.hut, 1, this.v)), 'goal.3-2.gate': () => v3(s.socket(this.sign, 1, this.v)) });
    g.hint({ id: 'hut', about: { verb: 'take a sign apart', needs: 'トイレ！ and a hole; 休 from the forest: a person who leans on a tree', kanji: 'イ is the person in 休; without it a tree is left', funny: 'トラレ: the hut growls' }, open: () => this.ready && !t.is('relief') && !t.busy, goal: () => (t.hand?.id === 'イ' ? 'goal.3-2.hut2' : 'goal.3-2.hut'), look: () => (t.hand?.id === 'イ' ? { at: v3(s.socket(this.hut, 1, this.v)), thing: 'hole in the small sign' } : this.plate.lamps[0] ? { at: P.plate, thing: 'old sign' } : { at: { pos: this.person.pos }, thing: 'small lamp' }), sign: () => (t.hand?.id === 'イ' ? null : '休'), think: () => (t.hand?.id === 'イ' ? null : { a: v3(s.socket(this.hut, 1, this.v)), aName: 'little wooden hut', b: this.plate.lamps[0] ? P.plate : { pos: this.person.pos }, bName: this.plate.lamps[0] ? 'shop that never opens' : 'small lamp' }),
      show: async () => { if (t.hand?.id !== 'イ') { if (t.hand) t.back(); if (this.plate.lamps[0]) { await t.goTo([x - 0.2, z + 1.7]); await this.pull(); } else if (!(await this.fetch(this.person))) return; } if (t.hand?.id === 'イ') { await t.goTo(flat(onHut(-0.9, 0, 1.75)) as V2); await s.put(this.hut, 1); } } });
    g.hint({ id: 'gate', about: { verb: 'move a letter', needs: 'スライド from ス, ラ, イ, ド of the cable car; a lamp that flickers by itself', funny: 'the camera becomes a turtle' }, open: () => this.turn && !this.la && !t.is('open') && !t.busy, goal: () => (t.hand?.id === 'ラ' ? 'goal.3-2.gate2' : 'goal.3-2.gate'), look: () => (t.hand?.id === 'ラ' ? { at: v3(s.socket(this.sign, 1, this.v)), thing: 'hole in the big sign' } : { at: loose(), thing: 'lamp that flickers' }), think: () => (t.hand?.id === 'ラ' ? null : { a: v3(s.socket(this.sign, 1, this.v)), aName: 'hole in the big sign', b: loose(), bName: 'lamp that flickers' }),
      show: async () => { if (t.hand?.id !== 'ラ') { if (t.hand) t.back(); const l = this.ra(); if (!l || !(await this.fetch(l))) return; /* somebody may come out of a shop now: he has the street to himself */ await t.ctx.wait(0.3); await t.ctx.until(() => !t.busy); if (t.hand?.id !== 'ラ') return; } await t.goTo([P.gateSign[0] - 0.9, P.gate[2] + 1.35]); await s.put(this.sign, 1); } });
    g.hint({ id: 'out', open: () => t.is('out') && !this.going, look: () => ({ at: [P.gate[0], UP + 1, P.gate[2]], thing: 'open gate' }), show: () => { void t.goTo([P.gate[0], P.gate[2] - 2.4]); } });
  }
  /** The word whose lamp is missing, first the little house, then the gate; and when it is open, what he sees behind it. */
  asked(): Asked | null { const { t, s } = this; return !this.ready ? null : !t.is('relief') ? { word: 'l.toilet', at: v3(s.socket(this.hut, 1, this.v)), lamps: this.hut.lamps } : !this.la && !t.is('open') ? { word: 'スライド！', romaji: 'suraido!', words: ['slide'], at: v3(s.socket(this.sign, 1, this.v)), lamps: this.sign.lamps } : { word: 'ロボット…', romaji: 'robotto…', words: [], at: [P.gate[0] + 0.3, UP + 1.0, P.gate[2] - 6] }; }
  /** She walks there and takes it. (lies() always answers with the same object: remember what it says before anything else asks.) */
  private async fetch(l: Lamp): Promise<boolean> { const q = this.lies(l); if (!q) return false; const { s, i } = q; await this.t.goTo(this.s.stand(s)); await this.s.take(s, i); return true; }
  /** A click on a lamp: into her hand, or, with one in her hand already, the two change places. */
  private touch(l: Lamp): Promise<void> | undefined { const q = this.lies(l); return q ? (this.t.hand?.kind === 'lamp' ? this.s.put(q.s, q.i) : this.s.take(q.s, q.i)) : undefined; }
  /** Where is this lamp now? */
  private lies(l: Lamp): { s: Sign; i: number } | null { // asked by every lamp in every frame: looked up once after each change
    if (this.seen !== this.s.rev) { this.seen = this.s.rev; this.spot.fill(-1); this.s.list.forEach((s, k) => { s.lamps.forEach((x, i) => { if (x) this.spot[x.index] = k * 16 + i; }); }); } const q = this.spot[l.index]; if (q < 0) return null; const o = this.found; o.s = this.s.list[q >> 4]; o.i = q & 15; return o;
  }
  private readonly found: { s: Sign; i: number } = { s: null as never, i: 0 }; private readonly spot = new Int16Array(64).fill(-1); private seen = -1;
  private ra(): Lamp | null { for (const s of this.s.list) for (const l of s.lamps) if (l?.char === 'ラ' && s !== this.sign) return l; return null; }

  // ───────────────────────────────────────── the man, his cup, his hut

  private async ask(): Promise<void> { const { t } = this, m = this.man; m.stop(); m.lookAt(t.her); void t.say('keeper', 'l.toilet', { act: 'panic' }); await t.ctx.wait(0.9); await m.turnTo([P.hut[0], P.hut[2]] as never); void m.play('point'); await t.ctx.wait(0.9); m.lookAt(v3(this.s.socket(this.hut, 1, this.v))); void this.blink(this.hut); await t.ctx.wait(0.7); await m.turnTo(-0.35); m.lookAt(null); }
  /** The hole in a sign: its neighbours glow once. */
  private async blink(s: Sign): Promise<void> { for (const k of [0.5, 0, 0.5, 0]) { for (const l of s.lamps) if (l) void this.t.glow(l, k, 0.12); await this.t.ctx.wait(0.18); } }
  private async toilet(): Promise<void> {
    const { t, s } = this, { ctx } = t, x = s.text(this.hut), l = this.hut.lamps; if (t.is('relief') && x === 'トイレ') { t.lit(l, 1); return; }
    if (x === HUT0) { t.lit(l, t.is('relief') ? 0.15 : 0); if (t.is('relief')) { void t.L.fade(G.heart, 0, 0.3); } return; }
    if (x === 'トイレ') return this.relief();
    await t.spell(l, { to: 0.15, gain: 0.6 }); t.g.saw(x, 'hut'); void this.home(this.hut); if (x === 'トラレ') { // there is a tiger in that word
      audio.sfx('purr', { pitch: -12, gain: 1 }); audio.sfx('giantstep', { gain: 0.35 }); ctx.cam.shake(0.10, 0.9); void t.L.fade(G.heart, 1.3, 0.1).then(() => t.L.fade(G.heart, 0, 0.5)); const m = this.man; void m.play('panic'); m.nav = null; await m.walkTo([P.keeper[0] - 1.5, UP, P.keeper[2] - 0.5], { speed: 5, face: [P.hut[0], P.hut[2]] as never }); void t.say('keeper', 'l.toilet'); await ctx.wait(1.0); void m.walkTo(P.keeper, { speed: 1.6 }).then(() => { void m.turnTo(-0.35); m.nav = ctx.nav; });
    } else { audio.sfx('buzz', { gain: 0.5 }); audio.sfx('rap', { pitch: -4, delay: 0.3 }); void this.man.play('shake'); }
  }
  /** Not that one: a buzz, and it flies back to the sign it came from. */
  private async home(sg: Sign): Promise<void> { const { t, s } = this, l = sg.lamps[1]; if (!l) return; await t.ctx.wait(1.3); if (sg.lamps[1] !== l || t.busy) return; audio.sfx('no', { pan: t.pan(l.pos.x) }); t.g.met('wrong'); sg.lamps[1] = null; s.rev++; await s.home(l); }
  /** トイレ. He is inside before the letters have finished. */
  private async relief(): Promise<void> {
    const { t, s } = this, { ctx } = t, m = this.man; t.busy = true; try {
      await ctx.cutscene(async () => {
        void ctx.cam.play('relief', 1.1); m.stop(); m.lookAt(null); audio.yes(); void t.spell(this.hut.lamps, { step: 0.26, gain: 1 }); audio.sfx('bolt'); await ctx.wait(0.3); void m.play('surprise'); this.cork.on = false; m.nav = null; await ctx.wait(0.25); audio.sfx('whoosh', { gain: 0.6 }); fx.puff([m.pos.x, UP + 0.2, m.pos.z], { quiet: true }); await m.walkTo(DOOR, { speed: 8.5 }); m.visible = false; m.urge = 0; audio.sfx('gate', { pitch: 7, gain: 0.7 }); ctx.cam.shake(0.05, 0.2); void t.give('トイレ', onHut(0, 1.4, 0.6), { seconds: 1.8, reach: 7 }); audio.cue('word');
        t.L.on[G.heart] = 0.25; t.g.confirm('トイレ', 'works.hut', { at: onHut(-0.95, 1.9, 1.0) }); await ctx.wait(0.6); audio.hush(0.2, 0.4); audio.loop('river', 0.5); t.lamp(C.litHut, true, onHut(0, 1.4, 1)); await ctx.tween(1.4, (k) => { t.L.on[G.heart] = 0.25 + 1.0 * k; }); audio.loop('river', 0); void this.sigh(); await ctx.wait(0.6); audio.hush(1, 0.6);
        audio.sfx('bolt', { pitch: 3 }); m.place(DOOR, HUT_YAW); m.visible = true; m.flame = 1.25; await ctx.wait(0.15); void m.play('bow'); await ctx.wait(0.55);
      }, { skip: true });
    } finally { audio.loop('river', 0); t.mark('relief'); this.eased(); t.busy = false; } if (this.la) { await this.open(); return; } void ctx.cam.play('gate', 1.5); s.blinks = true; void this.word();
  }
  /** Now he has time for his gate. He goes there, reads it out loud, and does not get to its end. */
  private async word(): Promise<void> {
    const { t } = this, { ctx } = t, m = this.man, on = (): boolean => !t.busy && !this.la && !t.is('open'); await ctx.wait(0.4); if (!on()) return; await m.walkTo([P.gate[0] - 0.5, UP, P.gate[2] + 1.5], { speed: 2.2, free: true }); if (!on()) return; m.lookAt(v3(this.s.socket(this.sign, 1, this.v))); await m.turnTo([P.gate[0] + 0.4, P.gate[2]] as never); if (!on()) return; void m.play('point'); void this.blink(this.sign); void t.say('keeper', 'スライド！', { romaji: 'suraido!', hold: 1.8, words: ['slide'] }); await ctx.wait(1.6); if (on()) { void m.play('shake'); audio.sfx('buzz', { gain: 0.3 }); } m.lookAt(null);
  }
  private async sigh(): Promise<void> { audio.sfx('breathe'); await this.t.voice('keeper').say({ text: '', romaji: 'haaa…', words: [] }, { now: true, hold: 0.9 }).catch(() => { /* gone */ }); }
  /** A new man. */
  private eased(): void { const { t } = this, m = this.man; m.stop(); m.urge = 0; m.visible = true; m.flame = 1.1; m.settle('stand'); m.nav = null; m.place([P.keeper[0] + 0.5, UP, P.keeper[2] - 0.7], -0.2); this.cork.on = false; t.L.set(G.heart, 1); t.lamp(C.litHut, true); t.ctx.reveal.set(C.hut, 1); t.g.confirm('トイレ', 'hut', { quiet: true }); }

  // ───────────────────────────────────────── the gate

  private async slide(): Promise<void> {
    const { t, s } = this, { ctx } = t, x = s.text(this.sign), l = this.sign.lamps; if (x === GATE0) { t.lit(l, 0); return; }
    if (x !== 'スライド') { await t.spell(l, { to: 0.12, gain: 0.6 }); t.g.saw(x, 'gate'); audio.sfx('buzz', { gain: 0.5 }); void this.man.play('shake'); void this.home(this.sign); return; }
    if (t.is('open')) { t.lit(l, 1); return; } t.mark('la'); audio.yes(); void t.give('スライド', P.gateSign, { seconds: 1.8, reach: 8 }); audio.cue('word'); await t.spell(l, { step: 0.2, gain: 1 }); t.g.confirm('スライド', 'works.gate', { at: [P.gateSign[0] - 2.2, P.gateSign[1] + 0.1, P.gateSign[2] + 0.3] }); for (let i = 0; i < 4; i++) { audio.sfx('crack', { pitch: i * 2, gain: 0.5 }); fx.scraps([P.gate[0] - 0.9 + i * 0.7, UP + 0.1, P.gate[2] + 0.2], { quiet: true, size: 0.5, color: '#dff1f6' }); await ctx.wait(0.1); }
    if (t.is('relief')) { await this.open(); return; } await this.nudge(); if (t.is('relief')) await this.open(); else { void this.man.play('huh'); void t.say('keeper', 'l.toilet'); }
  }
  /** It would like to. */
  private async nudge(): Promise<void> { const m = this.st.leaf, x = this.st.gate.at.leaf[0]; audio.sfx('bump', { gain: 0.6 }); await this.t.ctx.tween(0.5, (k) => { m.position.x = x + 0.10 * Math.sin(k * Math.PI); }); }
  private async push(): Promise<void> { const { t } = this; if (t.is('out')) { await t.goTo([P.gate[0], P.gate[2] - 2.4]); return; } void t.her.play('knock'); if (this.la) await this.nudge(); else { audio.sfx('knock', { pitch: -3 }); void this.blink(this.sign); } await t.ctx.wait(0.6); }
  /** スライド… ヨシ！ */
  private async open(): Promise<void> {
    const { t } = this, { ctx } = t, m = this.man; if (t.is('open')) return; t.busy = true; t.mark('open'); try {
      await ctx.cutscene(async () => {
        void ctx.cam.play('slide', 1.6); await m.walkTo([P.gate[0] - 0.62, UP, P.gate[2] + 0.62], { speed: 2.4, free: true }); await m.turnTo(Math.PI * 0.62); m.settle('aim'); void t.say('keeper', 'スライド…', { romaji: 'suraido…', words: ['slide'] }); await ctx.wait(0.35); audio.sfx('roll', { gain: 0.8 }); audio.sfx('gate', { pitch: -2, gain: 0.7 }); this.pass.on = true; this.shut.on = false; t.lamp(C.litGate, true, [P.gate[0] - 0.8, UP + 1.6, P.gate[2] - 0.8]); void t.L.fade(G.yard, 1, 1.8);
        const a = this.st.gate.at.leaf, b = this.st.gate.at.open; void m.walkTo([P.gate[0] + 0.55, UP, P.gate[2] + 0.62], { speed: 1.4, free: true }); await ctx.tween(1.4, (k) => { this.st.leaf.position.x = lerp(a[0], b[0], k); }, ease.inOut); audio.sfx('thud', { gain: 0.7 }); audio.cue('solved'); ctx.cam.shake(0.06, 0.25); await ctx.wait(0.35);
      }, { skip: true });
    } finally { this.opened(true); t.busy = false; } void ctx.cam.play('gate', 1.6); void this.pleased(); void this.wants();
  }
  /** He steps aside: it is open, and he has read it himself. She need not wait for him. */
  private async pleased(): Promise<void> { const { t } = this, m = this.man; await m.walkTo([P.gate[0] - 1.75, UP, P.gate[2] + 1.05], { speed: 2.6, free: true }); if (t.ctx.gone || this.going) return; await m.turnTo(-0.2); m.settle('stand'); void m.play('yoshi'); audio.sfx('whistle', { gain: 0.3 }); void t.say('keeper', 'ヨシ！', { romaji: 'yoshi!', hold: 0.8 }); }
  private opened(live = false): void { const { t } = this, m = this.man; this.st.leaf.position.x = this.st.gate.at.open[0]; this.pass.on = true; this.shut.on = false; t.lamp(C.litGate, true); t.L.set(G.yard, 1); m.stop(); m.settle('stand'); m.nav = null; if (!live) m.place([P.gate[0] - 1.75, UP, P.gate[2] + 1.05], -0.2); t.mark('out'); const c = t.chika; c.stop(); c.settle('stand'); c.gape = 0; }
  /** T4: Chika wants that tree. She pulls, she pushes, she hangs on it. Then she sees what is lying in the yard. */
  private async wants(): Promise<void> {
    const { t } = this, { ctx } = t, c = t.chika, x = P.fir[0], on = (): boolean => !this.going && !t.busy && !ctx.gone; if (!t.is('fir')) return; const foot: V3 = [x + 1.5, UP, P.rest[2] + 0.95]; await c.walkTo(foot, { speed: 4 }); if (!on()) return; await c.turnTo([x, P.fir[2]] as never); c.settle('aim'); audio.sfx('creak', { gain: 0.5 }); for (let i = 0; i < 2 && on(); i++) { await ctx.tween(0.45, (k) => { c.pos.x = foot[0] + 0.14 * Math.sin(k * Math.PI); }); audio.sfx('tok', { gain: 0.4, pitch: -5 }); }
    c.settle('stand'); if (!on()) return; void c.play('sigh'); await ctx.wait(1.1); if (!on()) return; await c.walkTo([P.gate[0] - 0.55, UP, P.gate[2] + 1.15], { speed: 3.2 }); if (!on()) return; await c.turnTo([P.gate[0] + 0.6, P.gate[2] - 8] as never); c.gape = 0.5; void t.say('chika', 'ロボット…', { romaji: 'robotto…', hold: 1.4, words: [] }); t.g.saw('ロボット', 'chika'); await ctx.wait(2.2); c.gape = 0;
  }
  private async leave(): Promise<void> { if (this.going) return; this.going = true; const { t } = this; store.set('streetDone'); void t.chika.walkTo([P.gate[0], UP, P.gate[2] - 2.6], { speed: 2.6, free: true }); await t.ctx.wait(0.35); await t.g.next(); }

  // ───────────────────────────────────────── the person leaves the tree

  /** イ off its nail. */
  private async pull(): Promise<void> { const { t, s } = this; if (t.busy || !this.plate.lamps[0]) return; if (!this.ready) return this.squeak(); const first = !t.is('fir'); if (t.hand) t.back(); if (!first) this.tree.opacity(0.6); else audio.sfx('creak', { gain: 0.5, pitch: 5 }); this.free(true); try { await s.take(this.plate, 0); } finally { this.free(false); } if (first) await this.wow(); }
  /** As long as the street is cold it is frozen to its nail. It swings and squeaks, and a little frost comes down. */
  private async squeak(): Promise<void> { const { t } = this, l = this.plate.lamps[0]!; void t.her.play('reach'); audio.sfx('creak', { gain: 0.4, pitch: 7, pan: t.pan(l.pos.x) }); fx.sparkle([l.pos.x, l.pos.y - 0.2, l.pos.z + 0.1], { size: 0.5, n: 4, quiet: true }); await t.ctx.tween(1.3, (k) => { this.jolt = Math.sin(k * 22) * 0.30 * (1 - k); }, ease.linear); this.jolt = 0; audio.sfx('creak', { gain: 0.2, pitch: 9, pan: t.pan(l.pos.x) }); await t.ctx.wait(0.35); audio.sfx('snore', { gain: 0.3, pitch: -3, pan: t.pan(P.rest[0]) }); t.her.lookAt([P.rest[0], UP + 1.2, P.rest[2]]); await t.ctx.wait(0.9); t.her.lookAt(null); }
  private jolt = 0; private wind = 2; /** she has stood in front of the two frozen signs */ private read = false;
  /** It hangs on a nail, not in a socket: it can be taken although it does not burn. */
  private free(on: boolean): void { this.plate.on = on; }
  private async wow(): Promise<void> {
    const { t } = this, { ctx } = t, sh = this.rest.shutter, [l, r] = this.rest.lids, gable = this.rest.gable, x = P.rest[0]; t.busy = true; t.mark('fir'); try {
      await ctx.cutscene(async () => {
        void ctx.cam.play('plate', 0.9); t.g.saw('木', 'plate'); audio.hush(0, 0.25); fx.sparkle([P.plate[0] + 0.24, P.plate[1], P.plate[2] + 0.2], { size: 1, quiet: true }); audio.sfx('sparkle', { gain: 0.5 }); void ctx.tween(0.7, (k) => this.tree.opacity(0.6 + 0.4 * k)); await ctx.wait(0.75);
        // something behind the shutter turns over in its sleep
        for (const [k, d] of [[0.6, 0.36], [1.2, 0.28]] as const) { audio.sfx('creak', { gain: 0.6 * k, pitch: -6 }); audio.sfx('giantstep', { gain: 0.35 * k, pitch: -4 }); ctx.cam.shake(0.04 * k, 0.3); fx.puff([x - 1 + k, UP + 0.4, P.rest[2] + 0.5], { quiet: true, size: 0.8 * k }); await ctx.tween(d, (q) => { sh.rotation.x = Math.sin(q * Math.PI) * 0.034 * k; sh.position.z = P.rest[2] + 0.02 + Math.sin(q * Math.PI) * 0.085 * k; }); await ctx.wait(0.14); }
        audio.sfx('creak', { gain: 1, pitch: -12 }); await ctx.wait(0.4); // one beat of nothing
        this.sleeper.place([P.fir[0] + 0.62, UP, P.fir[2] + 1.2], 0.1); void ctx.cam.play('fir', 0.9, ease.out); await ctx.wait(0.12); audio.sfx('pof'); audio.sfx('pof', { pitch: -7 }); audio.sfx('grow', { gain: 0.8 }); audio.sfx('snowfall', { delay: 0.2 }); ctx.cam.shake(0.22, 0.7); this.lumps.go(); void ctx.mood.to({ snowfall: 1, wind: 0.3 }, 0.6); void t.give('木', [P.fir[0], UP + 0.5, P.fir[2]], { seconds: 1.4, reach: 11 }); void t.flood(C.rest, P.plate, 2.0, 8); t.lamp(C.litFir, true, [P.fir[0], UP + 2, P.rest[2] + 1]);
        void t.her.play('surprise'); void t.chika.play('fall'); void t.g.fox.do('back'); void this.man.play('surprise'); void ctx.tween(0.42, (k) => { l.rotation.z = 2.05 * k; r.rotation.z = -2.05 * k; gable.rotation.x = -1.45 * k; }, ease.back).then(() => { gable.visible = false; }); fx.scraps([x, UP + 3.6, P.rest[2] + 0.1], { size: 1.1, n: 14, quiet: true, color: '#8b8378' }); await ctx.tween(1.0, (k) => { this.grow(k); }, ease.linear); audio.cue('colour'); audio.sfx('flood', { gain: 0.6 }); audio.hush(1, 1.6); for (let i = 0; i < 9; i++) audio.sfx('rin', { gain: 0.25, pitch: 14 - i * 2, delay: 0.1 + i * 0.12 });
        for (let i = 0; i < 26; i++) { const q = i * 2.39996, a = 1.2 + (i % 9) * 0.95; fx.sparkle([P.fir[0] + Math.sin(q) * a * 1.25, UP + 6.4 - (i % 13) * 0.4, P.rest[2] + 0.9 + Math.abs(Math.cos(q)) * 1.8], { size: 0.5, n: 3, quiet: true, delay: 0.25 + i * 0.17 }); }
        this.perch(); t.her.lookAt([P.fir[0], UP + 8, P.fir[2]]); t.g.keep('fir', 'Somebody was leaning on it.'); await ctx.wait(1.1);
      }, { skip: true });
    } finally { this.grown(); t.busy = false; } void ctx.cam.play(t.her.pos.x > 10.5 ? 'gate' : 'upper', 1.8); void this.tsurii(); void ctx.wait(7).then(() => ctx.mood.to({ snowfall: 0.42, wind: 0.12 }, 5));
  }
  /** Those two have to talk about it. She has a lamp in her hand and need not wait for them. */
  private async tsurii(): Promise<void> {
    const { t } = this, { ctx } = t, z = this.sleeper, c = t.chika, on = (): boolean => !t.busy && !ctx.gone; await ctx.wait(0.5); if (!on()) return; void z.play('yawn'); audio.sfx('say', { who: 'lantern', pitch: -8, gain: 0.5 }); c.lookAt([P.fir[0], UP + 7, P.fir[2]]); await ctx.wait(0.7); if (!on()) return; await t.say('chika', 'ツリー！！', { act: 'jump', romaji: 'tsurii!!', hold: 1.0, words: ['tree'] }); if (!on()) return; audio.sfx('whistle', { gain: 0.35 }); z.lookAt(c); await t.say('sleeper', 'ツリー？', { act: 'huh', romaji: 'tsurii?', hold: 0.9, words: ['tree'] }); c.lookAt(null); z.lookAt(null);
  }
  /** Somebody has slept in there. He sits on a bough now and does not know where he is. */
  private perch(): void { const z = this.sleeper; z.nav = null; z.place([P.fir[0] + 0.95, UP + 5.15, P.fir[2] + 1.35], 0.15); z.visible = true; z.settle('sit'); z.shut = 1; z.flame = 0.7; }
  private grown(): void { const { t } = this, [l, r] = this.rest.lids; this.rest.gable.visible = false; this.grow(1); l.rotation.z = 2.05; r.rotation.z = -2.05; this.rest.shutter.rotation.x = 0; this.rest.shutter.position.z = P.rest[2] + 0.02; this.perch(); this.sleeper.shut = 0; this.sleeper.flame = 0.9; t.ctx.reveal.set(C.fir, 1); t.ctx.reveal.set(C.rest, 1); t.lamp(C.litFir, true); this.tree.opacity(1); const c = t.chika; c.stop(); c.settle('stand'); c.lookAt(null); t.her.lookAt(null); t.g.confirm('木', 'plate', { quiet: true }); t.g.confirm('ツリー', 'tree', { quiet: true }); }

  // ───────────────────────────────────────── カメ, and a post box

  /** Something changed over a shop. */
  shop(i: number, text: string): void {
    const { t } = this; if (text === 'カメ' && this.s.shops[i].it === 'camera' && !t.is('kame')) void this.turtle(i);
    if (text === 'スキ' && this.s.shops[i].open) void this.fond(i);
    if (this.flies) { const on = this.s.list.some((x) => typeof x.where === 'number' && this.s.text(x) === 'ホタル'); if (on !== this.lit) { this.lit = on; if (on) { const p = SHOPS[i], at = onShop(i, p.win.x, 1.6, 0.8); void t.flood(C.flies, at, 3.5, 12); audio.sfx('sparkle', { gain: 0.5 }); for (let k = 0; k < 6; k++) audio.sfx('chime', { gain: 0.14, pitch: 12 + ((k * 5) % 9), delay: 0.3 + k * 0.33 }); t.mark('hotaru'); t.g.keep('hotaru', 'In the middle of winter.'); } else t.ctx.reveal.set(C.flies, 0); } }
  }
  private flies: Mesh | null = null; private lit = false; private fonder = false;
  /** スキ is written over the ski shop now. The man at the gate can read. */
  private async fond(i: number): Promise<void> {
    const { t } = this, m = this.man, w = t.windows, [x, y, z] = w.head(i); if (this.fonder) return; this.fonder = true; let was = m.urge; try {
      await t.ctx.until(() => !t.busy); const sg = this.s.at(i); if (!sg || this.s.text(sg) !== 'スキ' || m.walking || !m.visible) return; was = m.urge; await t.ctx.wait(0.7); if (t.busy) return; m.urge = 0; m.lookAt([x, y, z]); await m.turnTo([x, z] as never); void m.play('surprise'); m.flame = 1.35; audio.sfx('heart', { gain: 0.35, pan: t.pan(m.pos.x) }); fx.sparkle([m.pos.x, m.pos.y + 1.5, m.pos.z + 0.2], { size: 0.8, quiet: true, color: '#ff86a8' }); await t.ctx.wait(1.3); if (t.busy) return; void m.play('shy'); fx.sparkle([x, y + 0.25, z + 0.2], { size: 0.8, quiet: true, color: '#ff86a8' }); audio.sfx('heart', { gain: 0.35, pitch: 4, pan: t.pan(x) }); await t.ctx.wait(1.6); if (t.busy) return; void m.play('bow'); await t.ctx.wait(1.2); t.mark('suki'); t.g.keep('suki', 'He can read.');
    } finally { m.urge = t.is('relief') ? 0 : was; m.flame = 1; m.lookAt(null); this.fonder = false; if (!t.busy && !m.walking) void m.turnTo(-0.35); }
  }
  private async turtle(i: number): Promise<void> {
    const { t } = this, { ctx } = t, k = this.kame, d = onShop(i, SHOPS[i].door, 0, 0.55), y = SHOPS[i].at[1]; t.mark('kame'); await ctx.until(() => !t.busy); t.busy = true; try {
      await ctx.cutscene(async () => {
        t.g.saw('カメ', 'over.camera'); void ctx.cam.play({ ...ctx.cam.shots.turtle, look: [d[0] - 0.75, y + 0.95, d[2] + 1.1] }, 1.0); void t.her.walkTo([d[0] - 2.15, y, d[2] + 1.35], { speed: 2.6, free: true }).then(() => t.her.turnTo(1.05)); void t.g.fox.sit([d[0] - 2.75, y, d[2] + 1.95], { speed: 3.2, look: [d[0], y + 0.4, d[2] + 1] }); await ctx.wait(0.8); audio.sfx('rap', { gain: 0.4, pitch: -4 }); k.nav = null; k.place(d, 0); k.visible = true; k.settle('stand'); void ctx.wait(0.8).then(() => this.empty(i)); await k.walkTo([d[0] - 0.12, y, d[2] + 1.6], { free: true, speed: 1.5 }); void k.turnTo(-0.35); k.settle('sit'); audio.sfx('pof', { gain: 0.3 }); k.lookAt(t.her); void k.play('blink'); t.g.confirm('カメ', 'turtle', { at: [d[0] - 0.12, y + 1.05, d[2] + 1.6] }); await ctx.wait(0.8); t.g.keep('kame', 'It was a camera a moment ago.');
      }, { skip: true });
    } finally { this.out(i); t.g.fox.follow(); t.busy = false; } void ctx.cam.play(y > 1 ? 'upper' : 'lower', 1.8);
  }
  private out(i: number): void { const { t } = this, k = this.kame, d = onShop(i, SHOPS[i].door, 0, 0.55); k.stop(); k.nav = null; k.place([d[0] - 0.12, SHOPS[i].at[1], d[2] + 1.6], -0.35); k.visible = true; this.empty(i); k.settle('sit'); this.slow = 6; this.loose = true; t.mark('kame.at', i); }
  /** The photographer has not seen it leave. Now he looks for it everywhere. */
  private empty(i: number): void { const { s, t } = this; if (s.strolled) return; s.strolled = true; const x = s.at(i); if (x && s.text(x) === 'カメ') { t.windows.thing(i, ''); s.obey(i, true); } }
  /** It is still good for one picture. */
  private async photo(): Promise<void> { const { t } = this, k = this.kame; k.stop(); this.slow = 9; await k.turnTo(t.her); void t.her.play('wave'); void k.play('flash'); await t.ctx.wait(0.5); audio.sfx('switch', { pitch: 6 }); fx.rays([k.pos.x, k.pos.y + 0.65, k.pos.z + 0.3], { size: 0.9, quiet: true }); await t.ctx.wait(1.2); void k.play('blink'); this.slow = 9; }
  /** Old things: one is polite to them. */
  private async bow(): Promise<void> { const { t } = this, f = t.g.fox, [x, y, z] = this.st.post.at.sit; void t.her.play('bow'); if (!t.is('post')) { t.mark('post'); f.body.nav = null; await f.sit([x, y, z], { speed: 3.4 }); void t.g.tell('fox.box'); await t.ctx.wait(2.6); f.body.nav = t.ctx.nav; f.follow(); } else await t.ctx.wait(1.4); }

  // ───────────────────────────────────────── every frame, and after a reload

  private puff = 1; private stack = 0;
  update(dt: number): void {
    const { t } = this; this.lumps.update(dt); this.puff -= dt; if (this.puff < 0) { this.puff = 0.85; const [i, x, y] = STACKS[(this.stack = (this.stack + 1) % STACKS.length)], p = SHOPS[i].at; if (this.s.shops[i].open && Math.abs(p[0] - t.her.pos.x) < 14) fx.smoke([p[0] + x + 0.05, p[1] + y, p[2] - 1.35], { size: 0.62, n: 2, quiet: true, color: '#b9c3d8' }); } if (this.plate.lamps[0] && !t.busy && (t.her.pos.x > 1 || this.jolt)) { this.sway += dt; const l = this.plate.lamps[0], a = 0.055 + 0.05 * Math.sin(this.sway * 1.9) * (0.6 + 0.4 * Math.sin(this.sway * 0.53)); l.roll = a + this.jolt; l.touch(); this.wind -= dt; if (this.wind < 0) { this.wind = 5.2 + 2 * Math.sin(this.sway); if (Math.abs(t.her.pos.x - P.plate[0]) < 6 && t.her.pos.y > 1) { audio.sfx('creak', { gain: 0.09, pitch: 9, pan: t.pan(l.pos.x) }); if (!t.is('fir') && this.sway % 3 < 1.2) audio.sfx('snore', { gain: 0.07, pitch: -3, delay: 1.1, pan: t.pan(P.rest[0]) }); } } }
    if (this.ready && !t.is('relief') && !t.busy && !t.ctx.app.input.locked) { this.calling -= dt; if (this.calling < 0 && t.her.pos.x > 7.5 && t.her.pos.y > 1.5) { this.calling = 6.5; if (!this.read) { this.read = true; t.g.saw(this.s.text(this.hut), 'hut.sign'); t.g.saw(this.s.text(this.sign), 'gate.sign'); t.g.show('lamp', { leaf: 'イ', from: 'plate', to: 'socket:hut', after: 2, until: () => t.is('relief') || t.is('fir') || t.hand?.id === 'イ' }); } void t.say('keeper', 'l.toilet', { act: this.calling > 0 ? 'panic' : undefined }); } }
    if (this.loose && !t.busy && !this.kame.walking) { this.slow -= dt; if (this.slow < 0) { this.slow = 11; const k = this.kame, low = k.pos.y < 1, z = k.pos.z > 3.2 ? k.pos.z - 0.6 : k.pos.z + 0.5; if (low && k.pos.x < -6.6) { k.settle('stand'); void k.walkTo([k.pos.x + 1.5, 0, z], { free: true }).then(() => k.settle('sit')); } } }
  }
  restore(): void {
    const { t, s } = this, m = this.man; if (t.is('la') || t.is('open')) { const cam = s.list[0], l = cam.lamps[2]; if (l?.char === 'ラ') { cam.lamps[2] = null; this.sign.lamps[1] = l; s.rev++; s.show(this.sign); if (typeof cam.where === 'number') s.obey(cam.where, true); } t.lit(this.sign.lamps, 1); t.ctx.reveal.set(C.gate, 1); }
    if (t.is('kame')) this.out(t.g.num('kame.at'));
    if (t.is('fir')) this.grown(); if (t.is('relief')) { const l = this.plate.lamps[0]; if (l) { this.plate.lamps[0] = null; this.hut.lamps[1] = l; s.rev++; s.show(this.hut); } t.lit(this.hut.lamps, 1); this.eased(); }
    if (t.is('open')) this.opened(); else if (t.is('relief')) void t.ctx.opened.then(() => (t.is('la') ? this.open() : this.word()));
    if (this.ready) t.chika.place(t.is('open') ? [P.gate[0] - 0.6, UP, P.gate[2] + 1.3] : P.chika3, -0.4);
  }
}
/** Shop, x of its chimney, height of its mouth. */
const STACKS: readonly (readonly [number, number, number])[] = [[2, -0.95, 6.2], [4, 0.8, 5.85], [7, -0.8, 6.55]];
const flat = (p: V3): V2 => [p[0], p[2]], v3 = (v: Vector3): V3 => [v.x, v.y, v.z];
