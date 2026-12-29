/**
 * a3c: the story. One cat, six stamps, and at every door the question is only: what would a cat have to be, to …
 *
 *   door    枚  under it                       over   本  across the gap                 pour   杯  through the pipe, the stove burns
 *   up      羽  the rabbit's ears              staff  人  somebody who may open it       fly    羽  the umbrellas go home
 *   one     人  Beru: one, alone               two    二  the same word is another one   cat    匹  a cat is a cat
 *
 * Any stamp fits anything at any time; what it does is a joke, and nothing is ever lost. Whatever is solved is a flag; restore() puts everything where the flags say.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { Beru } from '../chars/beru';
import type { Courier } from '../chars';
import { ease } from '../core/ease';
import type { NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game, type Stage, type StrId, type Voice } from '../game';
import type { Lights } from '../game/lamps';
import type { Puzzle } from '../game/stage';
import type { V3 } from '../kit/geo';
import { LostCats, puff, type CatShape } from './a3c.cat';
import { CALL, FIRST, isStamp, missing, right, SHELVED, type Stamp } from './a3c.count';
import { LG, SLOTS, type Hall } from './a3c.hall';
import { countable, Morph, SELF, SHAPES } from './a3c.her';
import type { Out } from './a3c.out';
import { C, G1, LEDGE, P, spawns, WALK, WORDS } from './a3c.plan';
import type { Mine } from './a3c.mine';
import type { Rabbit, RabbitAct } from './a3c.rabbit';
import type { Goods } from './a3c.shapes';
import type { Sky } from './a3c.sky';
import { BIRDS, inGlass, type Small } from './a3c.small';
import { Tags, type Tag } from './a3c.tags';
import type { Umbrellas } from './a3c.umbrellas';

/** Beru can be counted, too: his whole body takes the shape. */
export class CountedBeru extends Beru {
  readonly morph = new Morph();
  /** 0..1: his cap in his hand, and what burns under it. */ cap = 0; capGoal = 0;
  protected override face(dt: number): void { super.face(dt); this.cap += (this.capGoal - this.cap) * (1 - Math.exp(-dt * 6)); const c = this.cap; if (c > 0.004) { this.reach(1, 0.30, 1.52, 0.04, c); this.g.hat.y += 0.23 * c; this.g.hat.x += 0.17 * c; this.g.hat.rz -= 0.62 * c; } this.morph.step(dt); this.morph.into(this.g.hips, 0.17, this.t); }
}
export interface Parts { ctx: SceneCtx; g: Stage; L: Lights; T: Tags; cats: LostCats; beru: CountedBeru; rabbit: Rabbit; goods: Goods; /** the umbrella and the mat in front of the door */ porch: Goods; /** four birds on a perch */ flock: Goods; umb: Umbrellas; hall: Hall; out: Out; sky: Sky; sm: Small }
const v = new Vector3(), BENCH: V3 = [P.bench[0] + 0.1, P.benchTop + 0.02, P.bench[2] + 0.04], EDGE: V3 = [-3.05, G1, -1.72], MOUTHSIDE: V3 = [4.75, G1, -1.75], TOPCAT: V3 = [2.75, LEDGE, -3.62], ONDESK: V3 = [P.desk[0] - 0.55, 0.98, P.desk[2] + 0.02];
/** A cat with wings sits on the pipe of the stove, in front of the moon: from every floor it is in the picture. */
const ONPIPE: V3 = [1.25, 3.43, -3.5];
/** Whoever is counted has a voice of its own in the waltz. */
const VOICE: Readonly<Record<string, string>> = { 枚: 'flat', 本: 'long', 羽: 'wings', 杯: 'cup' };
const SOUND: Readonly<Record<string, 'flutter' | 'boing' | 'wings' | 'plip' | 'pop' | 'pof'>> = { 枚: 'flutter', 本: 'boing', 羽: 'wings', 杯: 'plip', 匹: 'pop', 人: 'pof' };
/** In front of the door: an umbrella in its stand, a mat. Some clerk has counted both, and rightly. */
const PORCH: readonly { id: string; was: Stamp; at: V3; tag: V3; thread: [number, number] }[] = [
  { id: 'brolly', was: '本', at: [P.stand[0] - 0.02, 0.06, P.stand[2]], tag: [P.stand[0] - 0.42, 0.66, P.stand[2] + 0.22], thread: [0.2, 0.26] }, { id: 'mat', was: '枚', at: [P.door[0], 0.045, P.door[2] + 0.75], tag: [P.door[0] - 0.98, 0.36, P.door[2] + 1.05], thread: [0.45, 0.26] },
];
type Need = 'door' | 'enter' | 'climb' | 'over' | 'pour' | 'up' | 'staff' | 'fly' | 'one' | 'two' | 'cat';

export class Play {
  /** A show is running. */ busy = false; /** The umbrellas are on their way, and the rabbit is waiting for her. */ private waits = false; /** How fast the flight goes. */ private rate = 1; /** 0..1: the room the umbrellas leave round her. */ private clearing = 0; readonly her: Courier; readonly beru: Voice; private bridge!: NavPiece; private ropeLink!: NavPiece; private top!: NavPiece; private view = ''; private viewT = 0; inHand = false; /** Seconds for which the picture stays at the counter after she has used a stamp there. */ toy = 0; private still = 0; private flatT = 0; private flight = -1; private moonT = -1; private counted = 0;
  tagCat!: Tag; tagRabbit!: Tag; tagKasa!: Tag; tagBeru!: Tag; tagHer!: Tag; readonly morph = new Morph();
  /** The chute (a3c.chute.ts) begins here. */ onEnd: (live: boolean) => void = () => { /* later */ };
  constructor(readonly p: Parts) { this.her = p.ctx.player as Courier; this.beru = p.g.speaker({ id: 'beru', name: 'Beru', folk: 'lantern', at: { pos: p.beru.pos, lift: 1.95 }, pitch: -3 }); }
  is(f: string): boolean { return this.p.g.is(f); }
  mark(f: string): void { this.p.g.mark(f); }
  get inside(): boolean { return this.her.pos.x > -20; }
  /** Her own umbrella (a3c.mine.ts). */ mine!: Mine;
  /** For the reward: a scene, herself, a picture. */
  act(f: () => Promise<void>): Promise<void> { return this.scene(f); }
  self(): void { this.herself(); }
  view2(shot: string, s: number): Promise<void> { return this.show(shot, s); }
  /** A small line about what one sees just now. If the narrator is busy it is not said: one step later it would be about something that has gone (and it may come another time). */
  quip(id: StrId, again = false): void { if (!game.telling) void this.p.g.tell(id, { again }); }
  /** What stands between her and the end. */
  need(): Need | null { return !this.is('in') ? 'door' : !this.inside && !this.is('over') ? 'enter' : !this.is('over') ? (this.her.pos.y < 3 && !this.bridge.on ? 'climb' : 'over') : !this.is('handle') ? 'pour' : !this.is('up') ? 'up' : !this.is('staff') ? 'staff' : !this.is('flown') ? 'fly' : !this.is('one') ? 'one' : !this.is('two') ? 'two' : !this.is('end') ? 'cat' : null; }

  // ───────────────────────────────────────── what is there

  build(): void {
    const { ctx, g, T } = this.p, n = ctx.nav; for (const k of ['ledge', 'floor'] as const) n.area(WALK[k], 0); n.area(WALK.left, G1); n.area(WALK.right, G1); this.top = n.area(WALK.top, LEDGE); n.block([[P.bench[0] - 1.05, -0.4], [P.bench[0] + 1.05, -0.4], [P.bench[0] + 1.05, 0.45], [P.bench[0] - 1.05, 0.45]]);
    n.link([P.ladder[0], 0, -0.62], [P.ladder[0], G1, -1.55], { kind: 'climb', seconds: 1.7 }); this.ropeLink = n.link([P.rope[0], 0, -0.6], [P.rope[0], G1, -1.5], { kind: 'climb', seconds: 1.8, on: false }); this.bridge = n.path([[-3.05, G1, -1.72], [-2.62, G1 + 0.42, -1.72], [-1.3, G1 + 0.32, -1.72], [0, G1 + 0.26, -1.72], [1.3, G1 + 0.32, -1.72], [2.62, G1 + 0.42, -1.72], [3.05, G1, -1.72]], 0.5, { on: false });
    // tags: things that some clerk has counted long ago, and the rest
    const flatTag = (id: string, at: V3, was: Stamp | undefined, i: number): void => { T.add({ id, at, size: was ? 0.42 : 0.34, thread: [0, was ? 0.32 : 0.30], body: { at: [SLOTS[i].at[0], SLOTS[i].at[1] + 0.3, SLOTS[i].at[2]], r: 0.42 }, ...(was ? { was } : { late: true, stir: () => this.stir(i) }), act: (s, live) => this.thing(i, s, live), again: true, out: () => this.thing(i, '', true), when: () => this.inside && !this.is('flown') && !this.busy }); };
    SHELVED.forEach((s, i) => { this.p.goods.put(i, SLOTS[i].at, (i % 3 - 1) * 0.12); if (s.was) { /* it stands there as it is: counted rightly */ } flatTag(s.id, SLOTS[i].tag, s.was, i); });
    BIRDS.forEach((b, i) => { const at: V3 = [b.x, P.perch[1] + 0.02, P.perch[2]]; this.p.flock.put(i, at); T.add({ id: `bird${i}`, at: b.tag, size: 0.38, was: '羽', thread: [0, 0.28], body: { at: [b.x, P.perch[1] + 0.3, P.perch[2]], r: 0.36 }, again: true, act: (s, live) => this.bird(i, s, live, at), when: () => this.inside && !this.is('flown') && !this.busy }); });
    // the clue outside. They obey like everything else: whoever has seen the long cat tries them next
    PORCH.forEach(({ id, was, at, tag, thread }, i) => { this.p.porch.put(i, at, 0); if (i === 0) this.p.porch.list[0].roll = -0.13; else this.p.porch.list[2].on = false; T.add({ id, at: tag, size: 0.34, was, loose: true, thread, again: true, slip: () => [-36.3, 2.2, -1.0], act: (s, live) => this.outside(i, s, live), when: () => !this.busy }); });
    this.tagCat = T.add({ id: 'cat', wanted: () => { const n = this.need(); return n === 'door' || (n === 'over' && !this.bridge.on) || n === 'pour' || n === 'staff' || n === 'cat'; }, at: [0, 0, 0], size: 0.36, loose: true, thread: [-0.36, 0.26], body: { at: [0, 0, 0], r: 0.42 }, act: (s, live) => this.cat(s, live), out: () => this.cat('', true), when: () => !this.busy && (!this.is('flown') || this.is('two')), soon: () => this.busy, slip: () => (this.need() === 'pour' ? [0.5, 5.7, -1.6] : this.need() === 'door' ? [-38.0, 1.95, -0.2] : this.need() === 'cat' ? [-8.3, 2.55, -1.5] : null) }); // (in front of the round window: she and the cup are busy at the funnel)
    this.tagRabbit = T.add({ id: 'rabbit', late: true, stir: () => { if (!this.inside || this.busy || this.is('handle')) return false; void this.p.rabbit.play('nod'); audio.sfx('tok', { gain: 0.3, pitch: 6 }); return true; }, wanted: () => this.need() === 'up', at: [P.rabbit[0], P.rabbit[1] - 0.33, P.rabbit[2] + 0.34], size: 0.42, thread: [0, 0.3], loose: true, body: { at: [P.rabbit[0], P.rabbit[1] + 0.45, P.rabbit[2]], r: 0.4 }, act: (s, live) => this.rabbit(s, live), out: () => this.rabbit('', true), when: () => this.inside && !this.busy && !this.is('flown') && !this.is('up') });
    this.tagKasa = T.add({ id: 'kasa', wanted: () => this.need() === 'fly', at: [0, LEDGE + 1.18, -3.98], size: 0.46, loose: true, thread: [0, 0.62], act: (s, live) => this.kasa(s, live), out: () => this.kasa('', true), when: () => this.is('staff') && !this.is('flown') && !this.busy });
    this.tagBeru = T.add({ id: 'beru', wanted: () => { const n = this.need(); return n === 'one' ? true : n === 'two' ? 'num' : false; }, at: [0, 0, 0], size: 0.30, loose: true, thread: [0, 0.3], body: { at: [0, 0, 0], r: 0.6 }, only: [...FIRST, '二'], act: (s, live) => this.count(s, live), out: () => this.count('', true), when: () => this.is('flown') && !this.is('two') && !this.busy });
    this.tagHer = T.add({ id: 'me', at: [0, 0, 0], size: 0.19, loose: true, thread: [-0.2, 0.2], act: (s, live) => this.me(s, live), out: () => this.me('', true), when: () => this.inside && !this.busy && this.is('page') });
    (ctx.items.get('ring:me')!.def as { pointer?: boolean }).pointer = true; // the use key never means herself
    ctx.own({ dispose: countable(this.her, this.morph) });
    T.build(); this.tagKasa.show(false); this.tagBeru.show(false);
    g.sign({ id: 'office', text: '傘', at: [P.door[0], P.doorH + 0.62, P.door[2] + 0.48], size: 0.6, style: 'paint', color: '#efd08a' });
    g.sign({ id: 'staffonly', text: 'スタッフ オンリー', at: [0, P.cupboard.y1 + 0.12, P.cupboard.z + 0.24], size: 0.265, style: 'paint', color: '#f6e6bd', advance: 0.98 });
    g.leaf({ sign: '二', at: P.calendar, size: 0.46, lean: 0.04, when: () => this.is('one'), thing: 'calendar on the post' });
    // things to click
    ctx.interact({ id: 'door', at: [P.door[0], 1.1, P.door[2] + 0.1], r: 0.9, stand: [P.door[0], -0.65], label: '', when: () => !this.inside && !this.busy, use: () => this.door() });
    ctx.interact({ id: 'back', at: [P.inDoor[0], 1.0, P.inDoor[2]], r: 0.7, stand: [-9.0, 0.7], when: () => this.inside && this.her.pos.y < 1 && !this.busy, use: () => this.goOut() });
    ctx.interact({ id: 'path', at: [-42.0, 0.6, 1.2], r: 0.9, stand: [-41.6, 1.2], when: () => !this.inside && !this.is('end') && !this.busy, use: () => { void g.turnBack(); } });
    ctx.interact({ id: 'exit', at: [P.outDoor[0], 1.0, P.outDoor[2]], r: 0.8, stand: [9.0, 0.7], not: false, when: () => this.is('end') && (this.her.pos.y < 1 || !!this.mine.perch) && !this.busy, use: async () => { if (this.mine.perch) await this.mine.float('floor'); await this.leave(); } });
    ctx.interact({ id: 'aloft', at: { pos: this.p.rabbit.pos }, lift: -0.1, r: 1.15, remote: true, priority: 0.8, not: false, when: () => this.waits && !this.busy, use: () => { void this.roofs(); } });
    ctx.interact({ id: 'bunny', at: { pos: this.p.rabbit.pos }, lift: 0.5, r: 0.55, priority: 0.5, stand: [5.9, -1.75], not: false, when: () => this.inside && !this.busy && this.tagRabbit.stamp === '羽' && this.is('handle') && !this.is('up'), use: () => this.ride() });
    const climb = (id: string, x: number, low: V3, high: V3, when: () => boolean): void => { ctx.interact({ id, at: [x, 2.7, -0.95], r: 0.62, remote: true, not: false, when: () => this.inside && !this.busy && this.her.pos.y < 5 && when(), use: async () => { await this.her.walkTo(this.her.pos.y < 2 ? high : low); } }); };
    climb('ladder', P.ladder[0], [P.ladder[0], 0, 0.2], [P.ladder[0] + 0.9, G1, -1.7], () => true); climb('rope', P.rope[0], [P.rope[0], 0, 0.2], [P.rope[0] - 1.2, G1, -1.7], () => this.is('over'));
    ctx.interact({ id: 'catwalk', at: [0.2, G1 + 0.35, -1.7], r: 1.4, remote: true, priority: -0.1, not: () => (this.inside && this.is('page') && !this.is('over') ? { say: 'd3c.n.gap', stay: true } : false), when: () => this.bridge.on && !this.busy, use: async () => { await this.her.walkTo([3.05, G1, -1.62]); } });
    this.hints(); this.after();
  }
  private hints(): void {
    const { g, T } = this.p, put = (t: Tag, s: string) => async (): Promise<void> => { await this.until(() => !this.busy); if (g.has(s)) await g.bring(t, s); }, add = (id: Need, o: Omit<Puzzle, 'id' | 'open'>): void => g.hint({ id, open: () => this.need() === id && !(id === 'over' && this.bridge.on) && !this.waits, ...o }), at = (t: Tag) => ({ pos: t.pos });
    add('door', { look: () => ({ at: at(this.tagCat), thing: 'cat with a paper tag' }), think: () => ({ a: at(T.get('mat')), aName: 'tag on the doormat', b: at(this.tagCat), bName: 'cat' }), sign: () => '枚', show: put(this.tagCat, '枚'), about: { verb: 'count', needs: 'a gap under a door, a doormat that says 一枚, a cat', kanji: '枚 makes it flat', funny: 'a flat cat strolls under a door' } });
    add('enter', { look: () => ({ at: [P.door[0], 1.2, P.door[2]], thing: 'open door' }), show: () => this.door(), about: { verb: 'walk', needs: 'an open door' } });
    add('climb', { look: () => ({ at: [P.ladder[0], 2.7, -0.95], thing: 'ladder' }), show: async () => { await this.until(() => !this.busy); await this.her.walkTo([P.ladder[0] + 0.9, G1, -1.7]); }, about: { verb: 'climb', needs: 'a ladder, and a cat at its upper end' } });
    add('over', { look: () => ({ at: at(this.tagCat), thing: 'cat at the edge' }), think: () => ({ a: at(T.get('ski')), aName: 'tag under the ski', b: at(this.tagCat), bName: 'cat' }), sign: () => '本', show: async () => { await put(this.tagCat, '本')(); await this.her.walkTo([3.6, G1, -1.72]); }, about: { verb: 'count', needs: 'five metres of nothing, three long things that say 一本, a cat', kanji: '本 makes it long', funny: 'a cat of five metres, she walks on it' } });
    g.hint({ id: 'walk', open: () => this.need() === 'over' && this.bridge.on, look: () => ({ at: [0, G1 + 0.6, -1.7], thing: 'long cat' }), show: async () => { await this.until(() => !this.busy); await this.her.walkTo([3.05, G1, -1.62]); }, about: { verb: 'walk', needs: 'a cat as long as the gap' } });
    add('pour', { look: () => ({ at: at(this.tagCat), thing: 'cat at the big pipe' }), think: () => ({ a: at(T.get('coffee')), aName: 'tag under the cup', b: at(this.tagCat), bName: 'cat' }), sign: () => '杯', show: put(this.tagCat, '杯'), about: { verb: 'count', needs: 'a pipe with two bends, two cups that say 一杯, a cat', kanji: '杯 fills a cup with it', funny: 'a cat is poured through a pipe' } });
    add('up', { look: () => ({ at: at(this.tagRabbit), thing: 'rabbit between the birds' }), think: () => ({ a: [P.perch[0] + 0.9, P.perch[1] - 0.2, P.perch[2] + 0.3], aName: 'tags of the birds', b: at(this.tagRabbit), bName: 'rabbit' }), sign: () => '羽', show: async () => { if (this.tagRabbit.stamp !== '羽') await put(this.tagRabbit, '羽')(); else await this.ride(); }, about: { verb: 'count', needs: 'four birds that say 一羽 and somebody with long ears between them', kanji: '羽 gives wings', funny: 'a rabbit flies with its ears' } });
    add('staff', { look: () => ({ at: at(this.tagCat), thing: 'cat up here' }), think: () => ({ a: [0, P.cupboard.y1 + 0.1, -4.2], aName: 'sign on the cupboard', b: at(this.tagCat), bName: 'cat' }), sign: () => '人', show: put(this.tagCat, '人'), about: { verb: 'count', needs: 'a sign in katakana, a cat', kanji: '人 makes somebody of it', funny: 'the cat is staff' } });
    add('fly', { look: () => ({ at: at(this.tagKasa), thing: 'big tag on the umbrellas' }), think: () => ({ a: { pos: this.p.rabbit.pos, lift: 0.4 }, aName: 'rabbit', b: at(this.tagKasa), bName: 'umbrellas' }), sign: () => '羽', show: put(this.tagKasa, '羽'), about: { verb: 'count', needs: 'everything the stamps did before', kanji: '羽, and this time by the hundred', funny: 'umbrellas that hop, drip, or are a carpet' } });
    g.hint({ id: 'aloft', open: () => this.waits && !this.busy, look: () => ({ at: { pos: this.p.rabbit.pos, lift: 0.2 }, thing: 'rabbit with wings' }), show: () => this.roofs(), about: { verb: 'hold on', needs: 'the rabbit has carried her once before' } });
    add('one', { look: () => ({ at: at(this.tagBeru), thing: 'tag on the back of a coat' }), sign: () => '人', show: put(this.tagBeru, '人'), about: { verb: 'count', needs: 'a tag on a back', kanji: '人: one person, alone', funny: 'a flat stationmaster' } });
    add('two', { look: () => ({ at: at(this.tagBeru), thing: 'tag on the back of a coat' }), sign: () => '二', show: async () => { if (!g.has('二')) g.take('二'); await put(this.tagBeru, '二')(); }, about: { verb: 'change', needs: 'the same tag, a calendar', kanji: '二人: another word', funny: 'two of what? he looks round for the other one' } });
    add('cat', { look: () => ({ at: at(this.tagCat), thing: 'cat on the desk' }), sign: () => '匹', show: put(this.tagCat, '匹'), about: { verb: 'count', needs: 'the only stamp that has done nothing yet', kanji: '匹', funny: 'a cat is a cat' } });
  }
  /** After the end: the one umbrella that has stayed, and then the door. The toy itself needs no help. */
  private after(): void {
    const { g, ctx } = this.p; g.hint({ id: 'mine', open: () => this.is('end') && !this.is('mine') && this.inside, look: () => ({ at: [P.counter[0] - 1.28, P.counterH + 0.62, P.counter[2] + 0.12], thing: 'board on the counter' }), sign: () => '本', show: async () => { await this.until(() => !this.busy && !!ctx.items.get('stamp:本')?.active); await ctx.items.get('stamp:本')!.def.use(); }, about: { verb: 'count', needs: 'an umbrella on the counter; the one beside the front door says 一本', kanji: '本, once more', funny: 'the last umbrella is hers' } });
    g.hint({ id: 'on', open: () => this.is('mine') && this.inside, look: () => ({ at: P.outDoor, thing: 'open door on the right' }), show: async () => { if (this.mine.perch) await this.mine.float('floor'); await this.leave(); }, about: { verb: 'walk', needs: 'an open door' } });
  }
  private until(f: () => boolean): Promise<void> { return this.p.ctx.until(f); }

  // ───────────────────────────────────────── small things everybody needs

  /** Beru says how one says it, wherever he is. */
  call(s: string): void { if (!isStamp(s)) return; const at = this.p.beru; void at.play('talk'); void this.beru.say(CALL[s], { now: true, hold: 1.5 }); }
  private get catHome(): { at: V3; yaw: number; pose: 'sit' | 'loaf' | 'sleep' } {
    if (!this.is('in')) return { at: BENCH, yaw: 0.35, pose: 'sit' }; if (!this.inside && !this.is('over')) return { at: [P.door[0] + 0.1, 0, P.door[2] - 0.75], yaw: 0, pose: 'sit' }; if (!this.is('over')) return { at: EDGE, yaw: Math.PI / 2, pose: 'sit' }; if (!this.is('handle')) return { at: MOUTHSIDE, yaw: -1.0, pose: 'sit' };
    if (!this.is('flown')) return { at: TOPCAT, yaw: -0.5, pose: 'sit' }; return { at: ONDESK, yaw: 0.4, pose: 'loaf' };
  }
  /** Back to where cats are when nobody looks, itself again, no stamp. */
  private catBack(live: boolean): void { const h = this.catHome, { cats } = this.p; void cats.become(null, false, { at: h.at, yaw: h.yaw }); cats.cat.pose(h.pose); if (live) puff(this.p.ctx, h.at, 0.6); this.tagCat.set(null); }
  private async show(shot: string, s = 1.4): Promise<void> { this.view = shot; await this.p.ctx.cam.play(shot, s); }
  private async scene(f: () => Promise<void>): Promise<void> { this.busy = true; try { await this.p.ctx.cutscene(f); } finally { this.busy = this.bare = false; this.viewT = 0; } }
  /** The cat has something to do: its tag is out of the way until that is over. Nothing lies over its face. */ private bare = false; /** She has stood on the cat. */ private felt = false;

  // ───────────────────────────────────────── the things on the shelves

  private thing(i: number, s: string, live: boolean): void {
    const { goods, ctx } = this.p, was = SHELVED[i].was, l = goods.list[i]; goods.count(i, s && s !== was ? s : null, live); if (!live) return; this.call(s); audio.sfx(s ? SOUND[s] ?? 'pof' : 'pof'); puff(ctx, [l.pos[0], l.pos[1] + 0.1, l.pos[2] + 0.1], 0.5);
    const id = SHELVED[i].id, ok = !!s && right(id, s), at: V3 = [l.pos[0], l.pos[1] + 0.3, l.pos[2]]; this.hue(C.thing0 + i, ok, at); if (ok) { this.fits(at); this.mark(`c.${id}`); this.pages(); return; }
    // not one of the six is right for a piano. Whoever has tried three hears that something is missing here (it comes down the chute, later)
    if (s && missing(id, FIRST)) { const n = (this.tries.get(id) ?? new Set<string>()).add(s); this.tries.set(id, n); if (n.size === 3) { void this.p.beru.play('scratch'); this.quip('d3c.nofit'); } }
  }

  /** While it is cold in here only what a clerk has counted long ago has a tag, and the cat has an empty one: that is the one it is about. Everything else only rocks when it is clicked. */
  private stir(i: number): boolean { if (!this.inside || this.busy || this.is('handle')) return false; const l = this.p.goods.list[i], r = l.roll; audio.sfx('tok', { gain: 0.4, pitch: (i % 5) * 2 }); void this.p.ctx.tween(0.7, (k) => { l.roll = r + 0.15 * Math.sin(k * 19) * (1 - k); }, ease.linear); return true; }
  private readonly tries = new Map<string, Set<string>>();
  /** THE SILENT RULE OF THE PLACE: whatever is counted rightly has its colour. So the clues stand in colour in a white room, and everything with an empty hollow is still ink. */
  private hue(ch: number, on: boolean, at: V3): void { const R = this.p.ctx.reveal, k = R.strength(ch); if (on && k < 0.5) void R.flood(ch, at, { seconds: 1.1, reach: 2.4 }); else if (!on && k > 0.5) void R.drain(ch, at, { seconds: 0.7, reach: 2.4 }); }
  private fits(at: V3): void { fx?.sparkle(at, { size: 0.5, n: 7, quiet: true }); audio.sfx('rin', { gain: 0.35, pitch: 4 }); if (this.p.beru.act === null) void this.p.beru.play('nod'); }
  private bird(i: number, s: string, live: boolean, at: V3): void {
    const own = s === '羽', up: V3 = [at[0], at[1] + 0.3, at[2]]; this.p.flock.count(i, s && !own && !this.is('flown') ? s : null, live); if (!live) return; this.call(s); this.hue(C.bird[i], own, up); if (own) this.fits(up); puff(this.p.ctx, [at[0], at[1] + 0.25, at[2] + 0.2], 0.5); audio.sfx(own ? 'quack' : s ? SOUND[s] ?? 'pof' : 'pof');
  }
  /** The first stamp out here brings the colours, whatever it was put on. */
  private bloom(at: V3): void { if (this.is('out')) return; this.mark('out'); void this.p.ctx.reveal.flood(C.out, [at[0], 0.5, at[2]], { seconds: 2.6, reach: 26 }); void this.p.L.fade(LG.out, 1, 1.4); }
  /** The umbrella and the mat in front of the door. The umbrella needs its stand only as long as it is one, and the mat lies down only as long as it is flat. */
  private outside(i: number, s: string, live: boolean): void {
    const { porch, ctx, g } = this.p, { was, at } = PORCH[i], other = !!s && s !== was, k0 = i === 1 && other ? 2 : i, l = porch.list[k0], to: V3 = i === 0 && other ? [at[0] + 0.12, 0.03, at[2] + 0.78] : k0 === 2 ? [at[0], 0.03, at[2] + 0.2] : at;
    if (i === 1) { porch.list[1].on = !other; porch.list[2].on = other; porch.put(2, [P.door[0], 0.03, P.door[2] + 0.95]); } porch.count(k0, other ? s : null, live); if (!live) { porch.put(k0, to); l.roll = i === 0 && !other ? -0.13 : 0; return; }
    this.bloom(at); this.hue(C.porch0 + i, s === was, to); if (s === was) this.fits(to); this.call(s); audio.sfx(s ? SOUND[s] ?? 'pof' : 'pof'); puff(ctx, [to[0], to[1] + 0.35, to[2] + 0.2], 0.8); if (other && game.foxMind.here) { const w = (this.watch += 1); void g.fox.sit([this.her.pos.x - 1.25, 0, 1.35], { look: to }).then(() => ctx.wait(5)).then(() => { if (w === this.watch && !this.busy) g.fox.follow(); }); } // the fox sits down and has a look at that
    if (i > 0) return; const x = l.pos[0], y = l.pos[1], z = l.pos[2], r = l.roll, r1 = other ? 0 : -0.13;
    if (Math.abs(z - to[2]) > 0.05) void ctx.tween(0.45, (k) => { l.pos[0] = x + (to[0] - x) * k; l.pos[1] = y + (to[1] - y) * k + 0.75 * Math.sin(k * Math.PI); l.pos[2] = z + (to[2] - z) * k; l.roll = r + (r1 - r) * k; }, ease.inOut);
  }
  private watch = 0;

  /** A hundred years on page one. Whoever counts for fun gets him to page two. */
  private pages(): void {
    let n = 0, all = 0; for (const s of SHELVED) { if (!missing(s.id, FIRST)) all++; if (s.was || this.is(`c.${s.id}`)) n++; } const id = n >= all && !this.is('allpages') ? 'allpages' : n >= SHELVED.filter((s) => s.was).length + 4 && !this.is('page2') ? 'page2' : null; if (!id) return; this.mark(id);
    void this.p.ctx.wait(1.6).then(async () => { audio.sfx('page'); if (!this.busy) void this.p.beru.play('joy'); if (id === 'allpages') audio.cue('secret'); await this.p.g.tell(id === 'page2' ? 'd3c.page2' : 'd3c.allpages'); });
  }

  /** Before a show in which she has something to do she is herself again. */
  private herself(): void { if (this.morph.goal !== SELF) { this.morph.goal = SELF; this.tagHer.set(null); this.her.scarf.mood = 'free'; } }
  /** Herself. */
  private me(s: string, live: boolean): void { const { ctx } = this.p, p = this.her.pos; this.morph.goal = SHAPES[s] ?? SELF; if (!live) { this.morph.jump(); return; } this.call(s); puff(ctx, [p.x, p.y + 0.3, p.z + 0.2], 0.7); audio.sfx(s === '本' ? 'boing' : s === '羽' ? 'wings' : 'pof'); this.her.scarf.mood = s === '羽' ? 'flag' : 'free'; void this.her.play(s === '人' ? 'nod' : 'surprise'); if (s === '匹') { const c = this.p.cats; if (!c.shape && !c.hidden) { c.cat.lookAt(this.her); void c.cat.do('wiggle').then(() => { c.cat.lookAt(null); }); } this.quip('d3c.mouse'); } else if (s && s !== '人') this.quip('d3c.me'); }

  // ───────────────────────────────────────── the cat

  private async cat(s: string, live: boolean): Promise<void> {
    const { cats, ctx, g } = this.p, shape = (s || null) as CatShape, need = this.need(), h = this.catHome;
    if (!live) { if (shape) await cats.become(shape, false, { at: h.at, yaw: h.yaw }); if (shape === '本' && need === 'over') { cats.cat.snapLong(5.6); this.bridge.on = true; } return; }
    this.call(s); this.bridge.on = false; if (this.gapped()) this.off();
    if (s && this.p.ctx.reveal.strength(C.cat) < 0.5) void ctx.reveal.flood(C.cat, [h.at[0], h.at[1] + 0.3, h.at[2]], { seconds: 1.2, reach: 6 });
    if (need === 'door') { await this.scene(() => this.atDoor(shape)); return; }
    if (need === 'over') { await this.scene(() => this.atGap(shape)); return; }
    if (need === 'pour') { await this.scene(() => this.atPipe(shape)); return; }
    if (need === 'staff') { await this.scene(() => this.atCupboard(shape)); return; }
    if (need === 'cat') { await this.scene(() => this.atDesk(shape)); return; }
    await cats.become(shape, true, { at: h.at, yaw: h.yaw }); if (!shape) cats.cat.pose(h.pose); if (shape === '本') { cats.cat.long = 2.6; audio.sfx('boing'); } void g;
  }
  private line(s: CatShape): void { const id = { 枚: 'd3c.flat', 本: 'd3c.long', 羽: 'd3c.wings', 杯: 'd3c.cup', 匹: 'd3c.small', 人: 'd3c.person' } as const; if (s) this.quip(id[s]); }

  /** P1. On the bench in front of a locked door. */
  private async atDoor(s: CatShape): Promise<void> {
    const { cats, ctx, g, hall } = this.p, home = BENCH; this.bloom(home);
    await cats.become(s, true, { at: home, yaw: s === '本' ? Math.PI / 2 : s === '枚' ? Math.PI / 2 : 0.6 }); if (!s) { cats.cat.pose('sit'); return; }
    if (s === '匹') { void cats.cat.do('yawn'); await ctx.wait(1.2); } else if (s === '杯') { audio.sfx('plip'); await ctx.wait(0.9); } else if (s === '本') { cats.cat.long = 3.0; audio.sfx('boing'); await ctx.wait(1.7); }
    else if (s === '羽') { audio.sfx('wings'); const to: V3 = [P.door[0] - 1.05, P.doorH + 1.02, P.door[2] + 0.62]; await this.glide(cats.cat, to, 1.9, 0.6); cats.cat.pose('perchup'); cats.cat.wings = 0.75; }
    else if (s === '人') { cats.cat.speed = 1.3; cats.cat.pose('hurry'); cats.place([home[0] + 0.3, 0, 0.72], 1.5); await cats.cat.walkTo([P.door[0] - 0.15, 0, P.door[2] + 0.62], { free: true, speed: 1.5 }); cats.cat.yaw = Math.PI; cats.cat.pose('upright'); await cats.cat.do('rap'); for (let i = 0; i < 2; i++) audio.sfx('knock'); await ctx.wait(0.9); cats.cat.pose('hurry'); await cats.cat.walkTo([home[0] + 0.2, 0, 0.72], { free: true, speed: 1.3 }); cats.place([home[0] + 0.1, P.benchTop - 0.08, home[2] + 0.12], 0.25); cats.cat.pose('upsit'); }
    this.line(s); if (s !== '枚') return;
    // it goes flat, stays exactly as bored, slides off the bench and strolls under the door
    const f = cats.flat; await ctx.wait(0.45); this.bare = true; void this.her.walkTo([P.door[0] - 3.1, 0, 1.0], { speed: 1.6 }).then(() => this.her.turnTo([P.door[0], P.door[2]])); void this.show('door', 1.5); void f.play('slip'); audio.sfx('flutter'); await this.glide(f, [home[0] + 1.35, 0.03, home[2] + 0.55], 0.55, 0.25); f.surface = 'cloth'; await f.walkTo([P.door[0] - 0.1, 0.03, P.door[2] + 0.75], { free: true, speed: 1.7 }); void f.turnTo(Math.PI); await ctx.wait(0.35); await f.walkTo([P.door[0], 0.03, P.door[2] - 1.0], { free: true, speed: 1.15 }); cats.hidden = true; cats.show();
    audio.sfx('step', { on: 'wood' }); await ctx.wait(0.35); this.p.out.key.visible = false; audio.sfx('coin'); await ctx.wait(0.3); audio.sfx('bolt'); await ctx.wait(0.25); audio.sfx('creak'); this.mark('in'); audio.yes(); cats.hidden = false; this.catBack(false); void ctx.tween(0.8, (k) => { hall.door.rotation.y = 1.75 * k; }, ease.out); audio.cue('solved'); void this.her.play('delight'); this.quip('d3c.inside'); await ctx.wait(0.35); /* (the door is open: a click on it counts from now on, slip or no slip) */ 
  }
  /** P2. Five metres of nothing, and on the other side a toy mouse. */
  private async atGap(s: CatShape): Promise<void> {
    const { cats, ctx } = this.p; if (this.her.pos.y > 3) void this.show('gap', 1.2); await cats.become(s, true, s === '枚' ? { at: [-3.75, G1 + 0.02, -1.16], yaw: 0 } : { at: EDGE, yaw: Math.PI / 2 }); if (!s) { cats.cat.pose('sit'); return; }
    if (s === '本') { cats.cat.long = 5.6; audio.sfx('boing'); await ctx.wait(1.1); this.bridge.on = true; audio.yes(); this.line(s); return; }
    if (s === '羽') { audio.sfx('wings'); await this.glide(cats.cat, ONPIPE, 1.8, 0.9); cats.cat.pose('perchup'); cats.cat.wings = 0.75; } else if (s === '枚') { cats.flat.settle('hang'); await ctx.wait(1); } else if (s === '人') { cats.cat.pose('upright'); await cats.cat.do('inspect'); } else await ctx.wait(0.8);
    this.line(s);
  }
  private gapped(): boolean { const p = this.her.pos; return p.y > G1 + 0.05 && Math.abs(p.x) < 2.75 && p.y < G1 + 1; }
  /** The bridge has gone while she was on it: she sits down on the right side. */
  private off(): void { const r = this.her.pos.x > -0.5; this.her.place([r ? 3.3 : -3.3, G1, -1.72], r ? 1.57 : -1.57); void this.her.play('stumble'); audio.sfx('bump'); }
  /** She is over. The rest of the cat comes, too. */
  private async across(): Promise<void> {
    const { cats, ctx, g, hall } = this.p; this.busy = true; { const f = g.fox.at, t0 = ctx.time; await ctx.until(() => !(f.y > G1 + 0.04 && Math.abs(f.x) < 2.7) || ctx.time - t0 > 1.1); } this.bridge.on = false; this.bare = true; this.mark('over'); this.tagCat.set(null); const c = cats.cat; audio.sfx('boing'); // the back half: here now
    { const x0 = c.pos.x, d = 5.6; void ctx.tween(0.45, (k) => { c.snapLong(d * (1 - k)); c.pos.x = x0 + d * k; }, ease.inOut); } await ctx.wait(0.55); await cats.become(null, true, { at: [2.95, G1, -1.72], yaw: Math.PI / 2 }); this.tagCat.set(null); c.pose('stand'); c.speed = 0.95; void c.walkTo(MOUTHSIDE, { free: true }).then(() => { c.yaw = -1.0; c.pose('sit'); });
    audio.sfx('flutter'); this.ropeLink.on = true; void ctx.tween(0.7, (k) => { hall.rope.scale.y = 0.04 + 0.96 * k; }, ease.back).then(() => audio.sfx('thud', { gain: 0.5 })); audio.yes(); this.busy = this.bare = false; this.viewT = 0; g.progress(); void this.rattle();
  }
  /** Something rattles in the pipe. */
  async rattle(): Promise<void> { const { ctx } = this.p; for (let i = 0; i < 3; i++) { audio.sfx('clank', { gain: 0.5, pitch: 3 - i }); await ctx.wait(0.35); } }

  /** Whoever is as small as a small animal can climb up to the funnel and look in. Everybody thinks of that. */
  async tiny(): Promise<void> {
    await this.scene(async () => {
      const { ctx, g } = this.p, her = this.her, m = P.mouth, rim: V3 = [m[0] + 0.30, m[1] + 0.06, m[2] + 0.42]; await her.walkTo([m[0] + 0.55, G1, -1.72], { face: [m[0], m[2]] }); const a: V3 = [her.pos.x, her.pos.y, her.pos.z]; her.nav = null; audio.sfx('pop', { gain: 0.5 }); await this.glide(her, rim, 0.55, 0.55);
      void her.play('look'); void this.rattle(); await ctx.wait(1.3); void her.play('shake'); void g.tell('d3c.p.tiny', { again: true }); await ctx.wait(1.4); await this.glide(her, a, 0.45, 0.35); her.nav = ctx.nav; her.place(a, -0.5); audio.sfx('pof', { gain: 0.3 });
    });
  }
  get small(): boolean { return this.morph.goal === SHAPES['匹'] && this.her.pos.y > G1 - 0.1 && this.her.pos.y < G1 + 0.6 && this.her.pos.x > 2.5; }

  /** P3. The mouth of the pipe. */
  private async atPipe(s: CatShape): Promise<void> {
    const { cats, ctx, g } = this.p; if (this.her.pos.y > 3 || s === '杯') void this.show('pipe', 1.2); await cats.become(s, true, { at: MOUTHSIDE, yaw: s === '本' ? -Math.PI / 2 : -1.0 }); if (!s) { cats.cat.pose('sit'); return; } const m = P.mouth;
    if (s === '杯') { this.bare = true; await this.pour(); return; }
    if (s === '本') { audio.sfx('boing'); cats.cat.long = 1.0; await ctx.wait(0.8); void cats.cat.do('nosein'); void this.rattle(); await ctx.wait(1.4); this.quip('d3c.stuck'); return; }
    if (s === '枚') { this.bare = true; const f = cats.flat; void f.play('slip'); await this.glide(f, [m[0], m[1] + 0.32, m[2]], 0.8, 0.5); audio.sfx('whoosh'); await ctx.tween(0.35, (k) => { f.pos.y = m[1] + 0.32 - 0.9 * k; f.scale = 1.3 * (1 - 0.7 * k); }); cats.hidden = true; cats.show(); void this.rattle(); await ctx.wait(1.3); f.scale = 1.3; cats.hidden = false; cats.show(); cats.place([P.out[0] - 0.2, 0.02, P.out[2] + 0.7], 0.5); f.settle('folded'); audio.sfx('pof'); await g.tell('d3c.towel'); await ctx.wait(1.6); this.catBack(true); return; }
    if (s === '羽') { audio.sfx('wings'); await this.glide(cats.cat, ONPIPE, 1.8, 0.9); cats.cat.pose('perchup'); cats.cat.wings = 0.75; } else if (s === '人') { cats.cat.pose('upright'); await cats.cat.do('inspect'); } else { void cats.cat.do('nosein'); await ctx.wait(1.6); }
    this.line(s);
  }
  /** She takes the cup, and pours. */
  private async pour(): Promise<void> {
    const { cats, ctx, g, L } = this.p, cup = cats.cup, m = P.mouth, her = this.her; this.herself(); cup.yaw = 0; await her.walkTo([m[0] + 0.95, G1, -1.75], { face: [m[0], m[2]], speed: 2.6 }); void her.play('take'); await this.glide(cup, [her.pos.x - 0.42, G1 + 0.72, her.pos.z - 0.1], 0.4, 0.15); her.settle('holdOut'); await ctx.wait(0.1);
    await this.glide(cup, [m[0] + 0.30, m[1] + 0.42, m[2] + 0.12], 0.4, 0.1); audio.sfx('catpour'); void ctx.tween(2.0, (k) => { cup.tip = Math.min(1, k * 2.2) * (k < 0.86 ? 1 : (1 - k) / 0.14); cup.full = 1 - Math.max(0, Math.min(1, (k - 0.2) / 0.55)); }, ease.linear); await ctx.wait(0.7); this.quip('d3c.pour'); await this.show('glass', 0.8); audio.sfx('purr', { gain: 0.7 }); void this.p.beru.walkTo([P.crank[0] - 0.75, 0, P.crank[2] + 0.75], { free: true, speed: 1.6 }); await this.gulp(); her.settle('stand');
    // below it runs out, and is a cat again, with the handle in its mouth
    void this.show('fire', 0.9); await ctx.wait(0.5); cats.shape = null; cats.show(); cats.place([P.out[0] - 0.15, 0.0, P.out[2] + 0.45], 0.5); const c = cats.cat; c.pose('loaf'); audio.sfx('splash', { gain: 0.35 }); audio.sfx('pof'); await ctx.tween(0.5, (k) => { c.scale = 1.3 * (0.35 + 0.65 * k); }, ease.back); this.tagCat.set(null); this.inHand = true; this.p.hall.handle.visible = true; this.p.hall.handle.scale.setScalar(1.45); c.pose('sit'); void c.do('shakeoff'); await ctx.wait(0.45); { const h = this.p.hall.handle.position; audio.sfx('rin', { gain: 0.6 }); fx?.sparkle([h.x, h.y + 0.15, h.z + 0.1], { size: 0.4, n: 8, quiet: true }); } this.mark('handle'); await ctx.wait(0.2);
    await this.light(true); void L;
  }
  /** Through the window in the pipe one sees it go by: fur, fur, a face, fur. */
  private async gulp(): Promise<void> {
    const { ctx, sm } = this.p, S = sm.stream.value, c = sm.glass; sm.flow.visible = true; c.visible = true; c.yaw = 0; await ctx.tween(2.0, (k) => { S[0] = k * 5.2; S[1] = Math.max(0, (k - 0.74) * 5.2); S[2] = k; const q = (k - 0.26) / 0.42; c.visible = q > -0.1 && q < 1.12; inGlass(Math.max(0, Math.min(1, q)), c.pos); c.pos.z += 0.05; c.turn = 2.55 + 0.35 * q; }, ease.linear); sm.flow.visible = false; c.visible = false;
  }
  /** Beru gets his handle. The stove roars, the lamps wake up, shelf by shelf up to the roof. */
  private async light(live: boolean): Promise<void> {
    const { ctx, L, beru, hall, cats } = this.p, at: V3 = [P.stove[0], 1.0, P.stove[2] + 1.2], ch = [C.stove, C.low, C.pipe, C.mid, C.high, C.cupboard, C.top, C.birds, C.beru, C.rabbit];
    if (!live) { hall.handle.visible = true; hall.handle.position.set(P.crank[0], P.crank[1], P.crank[2]); hall.fire.visible = true; for (const c of ch) ctx.reveal.set(c, 1); for (const k of [LG.low, LG.mid, LG.high, LG.top, LG.stove, LG.desk, LG.counter]) L.on[k] = 1; return; }
    await beru.walkTo([P.crank[0] - 0.75, 0, P.crank[2] + 0.75], { free: true, speed: 2.4 }); void beru.turnTo([P.crank[0], P.crank[2]]); this.inHand = false; hall.handle.scale.setScalar(1); hall.handle.rotation.z = 0; hall.handle.position.set(P.crank[0], P.crank[1], P.crank[2]); audio.sfx('clank'); await ctx.wait(0.2); beru.settle('push'); audio.sfx('whirr'); await ctx.tween(0.9, (k) => { hall.handle.rotation.z = -k * Math.PI * 4; }, ease.inOut); beru.settle('stand'); await ctx.wait(0.1);
    hall.fire.visible = true; audio.sfx('fire'); audio.yes(); audio.cue('colour'); ctx.cam.shake?.(0.15, 0.3); void ctx.reveal.flood(C.stove, at, { seconds: 1.0, reach: 4 }); void ctx.reveal.flood(C.beru, at, { seconds: 1.2, reach: 6 }); void L.fade(LG.stove, 1, 0.8); await ctx.wait(0.5); void this.show('main', 2.2); audio.sfx('flood'); this.quip('d3c.warm'); void this.climbing(at); void ctx.wait(1.3).then(() => { if (!this.busy && !cats.shape) this.catBack(false); }); // the cat is up there already. Cats are. (She is free from here on: the light climbs, and the next thing is the rabbit)
  }
  /** Shelf by shelf, up to the roof. It goes on while she may walk again. */
  private async climbing(at: V3): Promise<void> {
    const { ctx, L } = this.p;
    this.p.T.wake(); void ctx.reveal.flood(C.pipe, at, { seconds: 2, reach: 12 }); void ctx.reveal.flood(C.low, at, { seconds: 2.2, reach: 14 }); void L.fade(LG.low, 1, 1.0); void L.fade(LG.desk, 1, 1.0); void L.fade(LG.counter, 1, 1.0); audio.beat('ラ'); await ctx.wait(1.1); void ctx.reveal.flood(C.mid, [0, G1 + 1, -3], { seconds: 2.2, reach: 14 }); void L.fade(LG.mid, 1, 1.0); audio.beat('ン'); void ctx.reveal.flood(C.birds, at, { seconds: 2, reach: 14 }); void ctx.reveal.flood(C.rabbit, at, { seconds: 2, reach: 14 }); await ctx.wait(1.1);
    void ctx.reveal.flood(C.high, [0, LEDGE, -3], { seconds: 2.4, reach: 14 }); void ctx.reveal.flood(C.cupboard, [0, LEDGE, -3], { seconds: 2.4, reach: 10 }); void ctx.reveal.flood(C.top, [0, 11, 0], { seconds: 2.4, reach: 22 }); void L.fade(LG.high, 1, 1.2); audio.beat('プ'); await ctx.wait(1.2); void beruWarm(this.p);
  }

  // ───────────────────────────────────────── the rabbit

  private async rabbit(s: string, live: boolean): Promise<void> {
    const { rabbit, ctx, g } = this.p, act: Record<string, RabbitAct> = { 枚: 'flat', 本: 'long', 羽: 'fly', 杯: 'cup', 匹: 'small', 人: 'late' }; rabbit.settle(act[s] ?? 'upright'); if (!live) return; this.call(s); puff(ctx, [P.rabbit[0], P.rabbit[1] + 0.2, P.rabbit[2]], 0.7); audio.sfx(s === '羽' ? 'wings' : s === '本' ? 'boing' : 'pof'); if (ctx.reveal.strength(C.rabbit) < 0.5) void ctx.reveal.flood(C.rabbit, [P.rabbit[0], P.rabbit[1], P.rabbit[2]], { seconds: 1, reach: 3 });
    if (s === '羽') { this.quip('d3c.rabbit'); if (this.is('handle')) await this.ride(); return; } if (s === '本') this.quip('d3c.ears'); if (s === '人') this.quip('d3c.late'); if (s === '匹') { void rabbit.play('nod'); this.quip('d3c.smallrabbit'); } await ctx.wait(0.5);
  }
  /** Up she goes, holding on to its feet. */
  private async ride(): Promise<void> {
    if (this.is('up')) return;
    await this.scene(async () => {
      const { rabbit, ctx, g } = this.p, her = this.her; this.herself(); if (her.pos.y < 3 || her.pos.x < 2) { await her.walkTo([6.2, G1, -1.7]); if (her.pos.y < 3) her.place([6.2, G1, -1.7], 0); } else await her.walkTo([6.2, G1, -1.7], { face: 0 }); audio.sfx('wings'); void this.show('right', 0.9); await this.glide(rabbit, [6.2, G1 + 1.32, -1.62], 0.9, 0.3); her.nav = null; her.settle('holdOut'); await ctx.wait(0.3); void this.show('roof', 2.6);
      audio.cue('found'); await this.aloft([1.0, LEDGE, P.ledgeZ], 2.7); audio.yes(); void this.glide(rabbit, [-3.4, LEDGE, -3.5], 0.8, 0.5); rabbit.yaw = 0.4; this.tagRabbit.show(false); this.mark('up'); void ctx.wait(0.8).then(() => rabbit.settle('upright')); this.catBack(false);
    });
  }

  /** By the ears of a rabbit, from where she stands to `to`. */
  private async aloft(to: V3, seconds: number, lands = true): Promise<void> {
    const { rabbit, ctx } = this.p, her = this.her, x0 = her.pos.x, y0 = her.pos.y, z0 = her.pos.z; let flap = 0; await ctx.tween(seconds, (u) => { const q = u * u * (3 - 2 * u), x = x0 + (to[0] - x0) * q + Math.sin(u * 7) * 0.35 * (1 - u), y = y0 + (to[1] - y0) * Math.min(1, u * 1.18) + 0.55 * Math.sin(u * Math.PI) + 0.10 * Math.sin(u * 40), z = z0 + (0.6 - z0) * Math.sin(u * Math.PI) + (to[2] - z0) * q; her.pos.set(x, y, z); rabbit.pos.set(x, y + 1.30, z + 0.04); her.yaw = -0.6 * Math.cos(u * 5); if (u * 9 > flap) { flap++; audio.sfx('wings', { gain: 0.6 }); } }, ease.linear);
    if (lands) { her.nav = ctx.nav; her.place(to, -0.4); her.settle('stand'); }
  }

  // ───────────────────────────────────────── P5: staff only

  private async atCupboard(s: CatShape): Promise<void> {
    const { cats, ctx, g, hall } = this.p; if (this.her.pos.y > 6) void this.show('staff', 1.2); await cats.become(s, true, s === '枚' ? { at: [2.3, LEDGE + 0.02, -3.24], yaw: 0 } : { at: TOPCAT, yaw: s === '本' ? -Math.PI / 2 : -0.5 }); const c = cats.cat; if (!s) { c.pose('sit'); return; }
    if (s !== '人') { if (s === '本') { c.long = 3; audio.sfx('boing'); } if (s === '羽') { audio.sfx('wings'); await this.glide(c, [1.7, 11.35, -1.9], 1.4, 0.3); c.pose('perchup'); c.wings = 0.75; } if (s === '枚') { await this.under(); return; } await ctx.wait(1.0); this.line(s); return; }
    c.pose('hurry'); await c.walkTo([this.her.pos.x + 0.95, LEDGE, P.ledgeZ - 0.05], { free: true, speed: 1.8 }); c.yaw = -1.2; c.pose('upright'); this.quip('d3c.staff'); await Promise.race([c.do('glasses'), ctx.wait(1.6)]); void this.her.play('bow'); c.pose('hurry'); await c.walkTo([0.2, LEDGE, -3.95], { free: true, speed: 2.2 }); c.yaw = Math.PI; c.pose('upright'); void this.show('roof', 1.4); await c.do('unlock'); audio.sfx('bolt'); await ctx.wait(0.1); audio.sfx('creak');
    this.mark('staff'); for (let i = 0; i < 4; i++) void ctx.wait(i * 0.24).then(() => audio.sfx('clank', { gain: 0.45, pitch: i * 2 })); audio.sfx('scrape'); audio.yes(); void ctx.tween(1.1, (k) => { this.doors(k); }, ease.in).then(() => { audio.sfx('leaves'); if (!this.is('flown')) this.tagKasa.show(true); }); await ctx.wait(0.35); /* (it rolls up while she is free again: what is behind it wants to be looked at) */ c.pose('hurry'); void c.walkTo([TOPCAT[0], LEDGE, TOPCAT[2]], { free: true, speed: 1.6 }).then(() => { if (this.is('flown')) return; c.yaw = -0.6; c.pose('upright'); }); void hall;
  }
  /** There is a slit under the shutter, too, and it has worked once. The flat cat goes in on one side and comes out on the other, wet. */
  private async under(): Promise<void> {
    const { cats, ctx, g } = this.p, f = cats.flat, up = this.her.pos.y > 7, x1 = up ? Math.min(3.8, this.her.pos.x + 0.95) : 2.1, x2 = up ? x1 - 1.95 : -0.2; this.bare = true; void f.play('slip'); audio.sfx('flutter'); await this.glide(f, [x1, LEDGE + 0.03, -4.15], 0.7, 0.05); await this.glide(f, [x1, LEDGE + 0.03, -4.75], 0.5); cats.hidden = true; cats.show(); await ctx.wait(0.5); audio.sfx('clank', { gain: 0.35, pitch: 5 }); void this.her.play('look'); await ctx.wait(0.6); audio.sfx('plip', { gain: 0.6 }); await ctx.wait(0.5);
    f.pos.set(x2, LEDGE + 0.03, -4.75); cats.hidden = false; cats.show(); await this.glide(f, [x2, LEDGE + 0.03, -3.75], 0.7); fx?.water([f.pos.x, f.pos.y + 0.25, f.pos.z + 0.15], { size: 0.25, n: 6, quiet: true, floor: LEDGE + 0.03 }); audio.sfx('plip', { gain: 0.5, pitch: 4 }); f.settle('rug'); this.quip('d3c.under', true); await ctx.wait(1.2);
  }
  /** She does the same with herself. It is a very good idea, and there is a hand in it that is not hers. */
  async slit(): Promise<void> { await this.scene(async () => { const { ctx, g } = this.p, her = this.her, x = her.pos.x, z = her.pos.z; await her.turnTo(Math.PI); her.nav = null; audio.sfx('flutter', { gain: 0.6 }); await this.glide(her, [x, LEDGE, -4.28], 0.5); void her.play('reach'); await ctx.wait(0.8); audio.sfx('plip', { gain: 0.6 }); void g.tell('d3c.p.slit', { again: true }); await ctx.wait(0.9); await this.glide(her, [x, LEDGE, z], 0.4); her.nav = ctx.nav; her.place([x, LEDGE, z], 0); void her.play('shiver'); }); }
  get paper(): boolean { return this.morph.goal === SHAPES['枚']; }
  /** 0 = the shutter is down, 1 = rolled up under the beam. */
  private doors(k: number): void { if (!this.is('flown')) this.p.umb.visible = true; const c = this.p.hall.cup[0]; c.scale.y = 1 - 0.965 * k; c.scale.z = 1 + 1.6 * k; }

  // ───────────────────────────────────────── P6: the umbrellas

  private async kasa(s: string, live: boolean): Promise<void> {
    const { umb, ctx, g } = this.p, m = { 本: 1, 枚: 2, 杯: 3, 匹: 4, 人: 4 } as Record<string, number>; if (!live) { umb.mode(m[s] ?? 0, s && s !== '羽' ? 1 : 0); return; } this.call(s); if (this.her.pos.y > 6) void this.show('roof', 1);
    if (s === '羽') { await this.scene(() => this.home()); return; }
    if (s === '枚' && this.her.pos.y > 6 && !this.is('carpet')) { await this.scene(() => this.carpet()); return; }
    this.busy = true; const u = umb.u.uK.value, k0 = u[3]; if (k0 > 0.01) await ctx.tween(0.35, (k) => { umb.mode(u[2], k0 * (1 - k)); }); if (m[s]) { audio.sfx(s === '枚' ? 'whoosh' : s === '杯' ? 'plip' : s === '本' ? 'tok' : 'pebbles'); await ctx.tween(s === '枚' ? 1.6 : 0.7, (k) => { umb.mode(m[s], k); }, s === '枚' ? ease.inOut : ease.back); this.quip(({ 本: 'd3c.right', 枚: 'd3c.carpet', 杯: 'd3c.rain', 匹: 'd3c.hop', 人: 'd3c.hop' } as const)[s as '本']); if (s === '本') { for (let i = 0; i < 3; i++) { await this.beru.say('d3c.hon', { now: true, hold: 0.6 }); } } else if (s === '杯') void this.drip(); else if (s === '匹' || s === '人') void this.p.cats.cat.do(this.p.cats.shape === '人' ? 'inspect' : 'wiggle'); } this.busy = false;
  }
  /** Every one of them is full of its last rain, and he stands right under it. */
  private async drip(): Promise<void> { const { ctx, beru } = this.p; void ctx.wait(0.8).then(() => beru.play('shiver')); for (let i = 0; i < 9; i++) { fx?.water([beru.pos.x + (i % 3 - 1) * 0.4, 5.2 - (i % 2) * 0.5, beru.pos.z + 0.3], { size: 0.22, n: 4, quiet: true, floor: 0.05 }); if (i % 2 === 0) audio.sfx('plip', { gain: 0.4, pitch: i }); await ctx.wait(0.22); } }
  /** A thousand flat ones are a carpet, and she is standing on it. Two floors. Then the rabbit comes to fetch her, and says nothing about it. */
  private async carpet(): Promise<void> {
    const { umb, ctx, g, beru, rabbit } = this.p, her = this.her, x0 = her.pos.x, z0 = her.pos.z, k0 = umb.u.uK.value[3], m0 = umb.u.uK.value[2]; this.mark('carpet'); this.herself(); if (k0 > 0.01) await ctx.tween(0.3, (k) => { umb.mode(m0, k0 * (1 - k)); });
    void ctx.tween(1.9, (k) => { umb.mode(2, k); }, ease.inOut); await ctx.wait(0.35); void this.show('main', 1.5); void her.play('surprise'); await ctx.wait(0.35); audio.sfx('whoosh'); her.nav = null; her.settle('slapped'); beru.lookAt(her);
    await ctx.tween(1.6, (k) => { her.pos.set(x0 + (3.1 - x0) * k, LEDGE * (1 - k * k) + 0.22 * Math.abs(Math.sin(k * 9)) * (1 - k), z0 + (0.85 - z0) * Math.pow(k, 1.4)); her.yaw = 1.2 * Math.sin(k * 6.28); }, ease.linear);
    audio.sfx('thud'); ctx.cam.shake?.(0.12, 0.3); puff(ctx, [3.1, 0.1, 1.1], 0.9); her.nav = ctx.nav; her.place([3.1, 0, 0.85], 0); her.settle('sit'); void beru.play('surprise'); await g.tell('d3c.carpet'); await ctx.wait(1.5); void beru.play('tally');
    rabbit.settle('fly'); audio.sfx('wings'); await this.glide(rabbit, [3.1, 1.32, 0.89], 1.6, 0.8); her.settle('holdOut'); her.nav = null; await ctx.wait(0.35); void this.show('roof', 2.4); await this.aloft([1.0, LEDGE, P.ledgeZ], 2.8); await this.glide(rabbit, [-3.4, LEDGE, -3.5], 0.8, 0.5); rabbit.yaw = 0.4; rabbit.settle('upright');
  }
  /** One opens. Then the next. A sound like a wood in the wind. Through the roof they go, and the rabbit comes to fetch her. */
  private async home(): Promise<void> {
    const { ctx, umb, hall, beru, goods, cats, rabbit } = this.p, her = this.her; this.herself(); this.tagKasa.show(false); umb.mode(0, 0); audio.cue('umbrellas'); audio.yes(); this.rate = 1.55; this.flight = 0; umb.fly(0.001, false); audio.sfx('brolly', { gain: 0.8 }); await ctx.wait(0.6); void her.play('surprise'); audio.sfx('flutter'); audio.sfx('brolly', { gain: 0.6, pitch: 3 }); await ctx.wait(0.5); void this.show('fly', 2.2); beru.lookAt([0, 9, -3]); void this.beru.say('d3c.fly', { now: true, hold: 2.0 }).then(() => { beru.capGoal = 1; beru.flame = 0.7; }); her.settle('lookup'); her.scarf.mood = 'flag'; if (cats.shape === '人') void cats.cat.do('glasses'); // one, two, three. Then he takes off his cap and stops counting
    await ctx.wait(1.1); audio.sfx('whoosh'); audio.sfx('creak'); void ctx.tween(1.0, (k) => { hall.hatch[0].rotation.z = 1.9 * k; hall.hatch[1].rotation.z = -1.9 * k; }, ease.out); void ctx.mood.to({ snowfall: 0.35 }, 2); this.p.T.clear(['cat', 'beru']);
    // whatever stands on the shelves hangs itself to an umbrella
    BIRDS.forEach((b, i) => { this.p.flock.count(i, null, true); this.hue(C.bird[i], true, [b.x, P.perch[1] + 0.3, P.perch[2]]); }); goods.list.forEach((l, i) => { goods.count(i, null, true); l.free = true; void ctx.wait(0.1 + (i * 0.37) % 3).then(() => { this.hue(C.thing0 + i, true, [l.pos[0], l.pos[1] + 0.3, l.pos[2]]); this.lift(i); }); }); /* whatever nobody could count gets its colour when it is let go */ void (async () => { for (let i = 0; i < 5; i++) { audio.sfx('wings', { gain: 0.8 }); await ctx.wait(0.8); } })();
    await ctx.wait(2.4); this.tagRabbit.set('羽'); rabbit.visible = true; rabbit.settle('fly'); audio.sfx('wings'); void this.show('lift', 1.8); void ctx.tween(1.6, (k) => { this.clearing = k; }, ease.inOut); await this.glide(rabbit, [her.pos.x, her.pos.y + 1.42, her.pos.z + 0.04], 1.2, 0.6); her.settle('stand'); this.waits = true; // (they all wait: while she stands there the swarm hangs in the air, and beats)
  }
  /** Up through the roof, with everybody. Over the snow stands the moon, and there is still a place free in it. */
  private async roofs(): Promise<void> {
    if (!this.waits || this.busy) return; this.waits = false; this.rate = 2.3; this.her.stop();
    await this.scene(async () => {
      const { ctx, g, umb, beru, goods, cats, rabbit } = this.p, her = this.her; her.settle('holdOut'); her.nav = null; audio.cue('found'); await this.aloft([0.3, 13.4, -2.4], 2.2, false); this.clearing = 0;
      this.moonT = 3.2; this.rate = 1.4; umb.fly(0.001, true); this.flight = -1; cats.hidden = true; cats.show(); her.nav = null; her.place([P.hatch[0] - 0.45, P.hatch[1] + 0.25, P.hatch[2] + 0.35], 0.6); beru.nav = null; beru.place([P.hatch[0] + 0.6, P.hatch[1] + 0.12, P.hatch[2] + 0.3], 0.5); her.settle('lookup'); her.scarf.mood = 'flag'; if (game.foxMind.here) { g.fox.show([P.hatch[0] - 1.75, P.hatch[1] + 0.02, P.hatch[2] + 0.55], 0.9); void g.fox.sit([P.hatch[0] - 1.75, P.hatch[1] + 0.02, P.hatch[2] + 0.55], { look: [6, 26, -40] }); } rabbit.visible = false; rabbit.settle('fly'); goods.list.forEach((l, i) => { goods.count(i, null, false); l.free = true; l.scale = 1.25; }); this.p.sky.moonAt('sky'); ctx.cam.cut('hatch'); this.view = 'moon'; await ctx.wait(0.8); void ctx.cam.play('moon', 2.6); void her.play('wave'); void beru.play('wave'); void g.tell('d3c.home', { high: true }); await ctx.until(() => this.moonT > 9.2); void ctx.cam.play('moonnear', 2.4); void ctx.tween(2.0, (k) => { umb.clear(k); }, ease.inOut); await ctx.until(() => this.moonT > 16); umb.clear(0); g.keep('d3cmoon'); void beru.play('salute');
      this.mark('flown'); this.rate = 1; this.empty(); her.nav = ctx.nav; beru.nav = ctx.nav; her.settle('stand'); her.scarf.mood = 'free'; her.place([2.6, 0, 0.9], -1.2); beru.place([0, 0, 0.35], Math.PI); beru.capGoal = beru.cap = 0; beru.flame = 0; beru.lookAt(null); beru.settle('stand'); this.foxWaits(); cats.hidden = false; this.catBack(false); void ctx.mood.to({ wind: 0, snowfall: 0.12 }, 1); this.moonT = -1; this.p.sky.moonAt('hall'); ctx.cam.cut('main'); this.view = 'main'; audio.hush(0.15, 0.2); void g.tell('d3c.empty', { high: true }); this.tagBeru.show(true); void ctx.wait(1.6).then(() => this.show('one', 2.6)); void ctx.wait(3).then(() => audio.hush(1, 4));
    });
  }
  /** Beru in the middle, she on his right, and on his left somebody who says nothing. */
  private foxWaits(): void { const { g } = this.p; if (!game.foxMind.here) return; g.fox.show([-1.7, 0, 0.95], 0.5); void g.fox.sit([-1.7, 0, 0.95], { look: [0, 1.2, 0.35] }); }
  /** Over the roof: everything from the shelves hangs under an umbrella of its own, and one goes to the moon by ear. */
  private overRoof(t: number): void {
    const { goods, umb, rabbit, sky, ctx } = this.p; for (let i = 0; i < goods.list.length; i++) { const l = goods.list[i], on = umb.moonPath((i * 2 + 1) * 8 + 3, t, v); l.on = on && !(t > 10.6 && v.z < -34); if (on) { l.pos[0] = v.x; l.pos[1] = v.y - l.h * 0.95; l.pos[2] = v.z; l.roll = 0.22 * Math.sin(t * 1.6 + i); } }
    // it flies by ear, and it stays as large as she sees it: this is what one has to see. Then it is a drawing on the moon, exactly where the pale place was
    const k = (t - 8.4) / 5.4; if (k > 0 && k < 1) { rabbit.visible = true; const e = k * k; rabbit.pos.set(P.hatch[0] + 0.4 + (5.0 - P.hatch[0]) * k + Math.sin(k * 9) * 0.5 * (1 - k), P.hatch[1] + 0.4 + 9.0 * k + 1.6 * Math.sin(k * Math.PI), P.hatch[2] + 1 - 30 * e); rabbit.scale = 1.25 * (1 + 1.5 * k) * (k > 0.9 ? 1 - 0.75 * ((k - 0.9) / 0.1) : 1); } else if (k >= 1 && rabbit.visible) { rabbit.visible = false; audio.sfx('rin'); void ctx.tween(1.8, (q) => { sky.rabbit = q; }); void this.p.g.tell('d3c.moonrabbit', { high: true }); }
  }
  private lift(i: number): void { const { goods, ctx } = this.p, l = goods.list[i], x0 = l.pos[0], y0 = l.pos[1], z0 = l.pos[2]; void ctx.tween(4.6, (k) => { const q = k * k; l.pos[0] = x0 + (Math.sin(i * 2.4) * 0.7 - x0) * Math.min(1, k * 1.3) * k; l.pos[1] = y0 + (14 - y0) * q; l.pos[2] = z0 + (-1.6 - z0) * Math.min(1, k * 2); l.roll = 0.3 * Math.sin(k * 11 + i); if (k >= 1) l.on = false; }, ease.linear); }
  /** After the flight: shelves with nothing on them. */
  private empty(): void { const { goods, umb, T, hall, rabbit } = this.p; umb.visible = false; goods.mesh.visible = false; T.clear(['cat', 'beru', 'mat', 'brolly']); hall.hatch[0].rotation.z = 1.9; hall.hatch[1].rotation.z = -1.9; rabbit.visible = false; this.tagRabbit.show(false); this.tagKasa.show(false); this.doors(1); }

  // ───────────────────────────────────────── P7: one

  private async count(s: string, live: boolean): Promise<void> {
    const { beru, ctx, g } = this.p; beru.morph.goal = SHAPES[s] ?? SELF; if (!live) beru.morph.jump(); if (!live) { if (s === '人' || s === '二') { /* restore() */ } return; }
    if (s === '人' && this.is('one')) { this.call(s); await ctx.wait(0.6); return; }
    if (s === '人') { await this.scene(async () => { this.herself(); puff(ctx, [beru.pos.x, 0.9, beru.pos.z + 0.3], 0.5); audio.yes(); await ctx.wait(0.3); await beru.turnTo(0); this.tagBeru.show(false); void this.beru.say('d3c.one', { now: true, hold: 1.8 }); await ctx.wait(1.3); beru.flame = 0; audio.hush(0.1, 1.2); void g.tell('d3c.one'); beru.settle('sad'); await ctx.wait(1.9); this.mark('one'); beru.settle('stand'); await beru.turnTo(Math.PI); this.tagBeru.show(true); }); void ctx.wait(3).then(() => audio.hush(1, 3)); return; }
    if (s === '二' && !this.is('one')) { this.tagBeru.num('二'); await ctx.wait(0.5); await beru.play('look'); void g.tell('d3c.twofirst'); await ctx.wait(1.2); this.tagBeru.num('一'); return; } // two of what? He looks round
    if (s === '二') { await this.two(); return; } this.call(s); audio.sfx('pof'); puff(ctx, [beru.pos.x, 0.9, beru.pos.z + 0.3], 0.7); void beru.play('surprise'); await ctx.wait(0.6);
  }
  private async two(): Promise<void> {
    await this.scene(async () => { const { beru, ctx, g } = this.p, her = this.her; this.herself(); beru.morph.goal = SELF; this.tagBeru.set('人'); this.tagBeru.num('二'); await her.walkTo([beru.pos.x + 0.98, 0, beru.pos.z + 0.3], { free: false, speed: 2.4 }); void her.turnTo(-0.55); await ctx.wait(0.2); await beru.turnTo(0.55); await ctx.wait(0.45); // half towards each other, half towards us: this is the moment in which one wants to see both faces
      audio.hush(1, 1.2); audio.cue('dear'); void this.beru.say('d3c.two', { now: true, hold: 2 }); this.tagBeru.show(false); beru.capGoal = 1; beru.flame = 1; await ctx.wait(0.7); void g.tell('d3c.two'); void her.play('delight'); await ctx.wait(1.9); beru.capGoal = 0; await ctx.wait(0.3); beru.flame = 0; this.mark('two'); await this.supper(); if (game.foxMind.here) g.fox.follow(); void this.show('end', 2.4); beru.lookAt(null); her.lookAt(null); this.stays = true; });
  }
  /** He looks at her, at the tag, clears his throat, and gets the soup. Two bowls. */
  private async supper(): Promise<void> {
    const { beru, ctx, g, sm } = this.p, her = this.her, [a, b] = sm.bowls; beru.lookAt(null); her.lookAt(null); await beru.turnTo(Math.PI); beru.settle('holdOut'); audio.sfx('clank', { gain: 0.35 }); audio.sfx('bubble', { gain: 0.5 }); await ctx.wait(0.55);
    this.at(beru, 0.02, 0.80, 0.46, v); a.position.copy(v); b.position.set(v.x, v.y + 0.09, v.z); a.visible = b.visible = true; this.bowl = 1; await beru.turnTo(0.75); her.settle('warm'); void her.turnTo(-0.35); this.bowl = 2; audio.sfx('pof', { gain: 0.4 }); await ctx.wait(0.45); void beru.turnTo(0.2); void her.turnTo(0);
    void g.tell('d3c.soup'); this.sipT = 0.4; void ctx.wait(0.6).then(() => audio.sfx('slurp', { gain: 0.7 })); void beru.play('sip'); await ctx.wait(1.9); this.sipT = -1; void her.play('breath'); beru.settle('stand'); her.settle('stand'); this.bowl = 0; audio.sfx('pof', { gain: 0.3 }); this.setBowls();
  }
  /** Where the bowls stand afterwards: beside the ledger, one in the other's light. */
  private setBowls(): void { const [a, b] = this.p.sm.bowls; a.visible = b.visible = true; a.position.set(P.desk[0] - 0.72, 0.99, P.desk[2] + 0.14); b.position.set(P.desk[0] + 0.74, 0.99, P.desk[2] + 0.16); }
  /** 0 on the desk, 1 both in his hands, 2 one each */ private bowl = 0; private sipT = -1; private smokeT = 0;
  /** A place on somebody's body: right, up, in front. */
  private at(a: { pos: Vector3; yaw: number; scale: number }, x: number, y: number, z: number, out: Vector3): Vector3 { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), k = a.scale; return out.set(a.pos.x + (x * c + z * s) * k, a.pos.y + y * k, a.pos.z + (z * c - x * s) * k); }
  private soup(dt: number): void {
    const [a, b] = this.p.sm.bowls, { beru } = this.p, q = 1 - Math.exp(-dt * 11); let k = 0; if (this.sipT >= 0) { const t = (this.sipT += dt), up = Math.min(1, Math.max(0, (t - 0.1) / 0.7)), down = Math.min(1, Math.max(0, (t - 1.9) / 0.6)); k = up * (1 - down); k = k * k * (3 - 2 * k); }
    b.position.lerp(this.at(beru, 0, 0.80 + 0.21 * k, 0.46 - 0.10 * k, v), q); if (this.bowl === 2) a.position.lerp(this.at(this.her, 0, 0.605, 0.25, v), q); else a.position.lerp(this.at(beru, 0, 0.89, 0.46, v), q);
    this.smokeT -= dt; if (this.smokeT <= 0) { this.smokeT = 0.45; const m = this.smokeT0++ % 2 ? a : b; fx?.mark('smoke', m.position.x, m.position.y + 0.10, m.position.z, 0.03, 0.34, 0, { size: 0.16, life: 1.3, alpha: 0.5, color: '#f4efe4', from: 0.5 }); }
  }
  private smokeT0 = 0;
  /** The cat has watched all this from the ledger. */
  private async atDesk(s: CatShape): Promise<void> {
    const { cats, ctx, g } = this.p, c = cats.cat, fox = game.foxMind; await cats.become(s, true, { at: ONDESK, yaw: 0.4 }); if (!s) { c.pose('loaf'); return; } if (s !== '匹') { if (s === '本') { c.long = 2.2; audio.sfx('boing'); } await ctx.wait(1); this.line(s); return; }
    void g.tell('d3c.cat'); audio.yes(); await ctx.wait(0.4); void c.do('stretch'); await ctx.wait(1.7); await this.glide(c, [P.desk[0] - 1.45, 0, 0.45], 0.6, 0.4); this.mark('end'); audio.cue('solved'); void (async () => { if (fox.here) { await g.fox.sit([P.desk[0] - 1.9, 0, 0.55]); c.nav = ctx.nav; await c.sitOn(fox.body); c.nav = null; void ctx.wait(9).then(() => { c.getUp(); c.pos.y = 0; c.pose('sleep'); g.fox.follow(); }); } else c.pose('loaf'); })(); this.onEnd(true);
  }

  // ───────────────────────────────────────── ways in and out

  first(): string { const s = this.pick(); this.view = s; this.p.sky.moonAt(s === 'out' ? 'out' : 'hall'); this.p.sky.rabbit = this.is('flown') ? 1 : 0; return s; }
  /** The stamps are of stone and older than the quarrel. For a hundred years he has used them as paperweights. One of them is in his pocket: with it she learns what they do. */
  async stamps(first?: Promise<unknown>): Promise<void> {
    const { ctx, g, beru } = this.p; if (this.is('stamps') || this.is('first') || this.is('in')) return; void beru.play('give'); await ctx.wait(0.5); this.hand(FIRST[0]); this.mark('first'); void Promise.resolve(first).then(() => { if (!this.is('in')) void g.tell('d3c.stamps'); }); await ctx.wait(0.4); g.show('stamp', { leaf: FIRST[0], to: 'ring:cat', after: 1.2, until: () => this.tagCat.stamp !== null || this.is('in') });
  }
  /** After a reload: whatever she should have by now. */
  async late(): Promise<void> { if (this.is('stamps')) return; if (!this.is('in')) { await this.stamps(); return; } if (this.inside) await this.rest(); }
  /** The others lie on his desk. */
  private async rest(): Promise<void> { const { ctx, g, beru } = this.p; if (this.is('stamps')) return; void beru.play('give'); await ctx.wait(0.35); for (const s of FIRST) { if (g.has(s)) continue; this.hand(s); await ctx.wait(0.16); } this.mark('stamps'); }
  private hand(s: Stamp): void { const { g, beru } = this.p; g.take({ id: s, glyph: s, once: false, ...(s === '枚' || s === '杯' || s === '匹' ? { here: true } : {}) }, [beru.pos.x, 1.0, beru.pos.z + 0.3]); audio.sfx('tok', { pitch: (FIRST as readonly string[]).indexOf(s) * 2 }); }

  private async door(): Promise<void> {
    if (!this.is('in')) { void this.her.play('knock'); audio.sfx('knock'); await this.p.ctx.wait(0.7); void this.p.beru.play('scratch'); return; }
    await this.scene(async () => { const { ctx, g, cats } = this.p; void this.her.walkTo([P.door[0], 0, P.door[2] - 0.9], { free: true }); await ctx.wait(1.0); this.her.place(P.enter, 1.6); if (!this.is('over')) { this.catBack(false); } void cats; if (!this.is('handle')) this.p.beru.place(P.beru, -0.45); this.p.sky.moonAt('hall'); ctx.cam.cut('main'); this.view = 'main'; g.fox.show([-9.2, 0, 1.2], 1.5); g.fox.follow(); if (!this.is('page')) { this.mark('page'); await ctx.wait(1.3); void this.show('low', 2.0); void this.welcome(); } /* what is wrong here, and where the rest of it is: she knows it from the first minute */ });
  }
  /** He counts whoever comes in, and gives her what he has used as paperweights: the other five. Then it is said what is wrong here. She is free all the while. */
  private async welcome(): Promise<void> {
    const { ctx, g, beru } = this.p; await ctx.wait(0.3); void this.beru.say('d3c.one', { now: true, hold: 1.4 }); await ctx.wait(1.1); await this.rest(); await g.tell('d3c.page', { high: true }); await ctx.until(() => !this.busy); if (this.is('handle')) return; void beru.play('shiver'); fx?.sparkle([P.crank[0], P.crank[1], P.crank[2] + 0.15], { size: 0.5, n: 9 }); audio.sfx('clank', { gain: 0.5, pitch: -3 }); void g.tell('d3c.p.cold', { high: true }); void this.rattle();
  }
  private async goOut(): Promise<void> { await this.scene(async () => { this.morph.goal = SELF; this.tagHer.set(null); this.her.place([P.door[0], 0, -0.5], 0); this.p.sky.moonAt('out'); this.p.ctx.cam.cut('out'); this.view = 'out'; this.p.g.fox.show([P.door[0] - 0.8, 0, 0.2], 0); this.p.g.fox.follow(); await this.p.ctx.wait(0.2); }); }
  private async leave(): Promise<void> { const { ctx, hall, beru, g } = this.p; this.busy = true; this.morph.goal = SELF; this.tagHer.set(null); void beru.play('salute'); audio.sfx('creak'); await ctx.tween(0.6, (k) => { hall.exit.rotation.y = Math.PI / 2 - 1.5 * k; }, ease.out);
    // whoever goes out is counted, too. He takes a long look at the fox, and leaves it at two
    if (!this.is('out2') && game.foxMind.here) {
      this.mark('out2'); void this.show('counter', 1.4); const fox = g.fox; beru.lookAt(null); void fox.sit([7.75, 0, 1.0], { look: null, speed: 2.2 }).then(() => { if (this.busy) { fox.settle('proud'); void fox.body.turnTo(0.1); } }); await beru.walkTo([6.45, 0, 0.55], { speed: 2.6 }); void beru.turnTo(0.45); void this.her.turnTo(-0.55); await ctx.wait(0.35);
      void this.beru.say('d3c.two', { now: true, hold: 1.6 }); void g.tell('d3c.out', { high: true }); await ctx.wait(0.7); void this.her.play('delight'); await ctx.wait(1.0); void beru.play('salute'); await ctx.wait(0.5); fox.follow();
    }
    void this.her.walkTo([P.outDoor[0] + 1.2, 0, P.outDoor[2]], { free: true }); await ctx.wait(0.9); await g.next(); this.busy = false; }

  /** In an arc through the air. */
  private async glide(a: { pos: Vector3 }, to: V3, seconds: number, up = 0): Promise<void> { const x = a.pos.x, y = a.pos.y, z = a.pos.z; await this.p.ctx.tween(seconds, (k) => { a.pos.set(x + (to[0] - x) * k, y + (to[1] - y) * k + up * Math.sin(k * Math.PI), z + (to[2] - z) * k); }, ease.inOut); }

  // ───────────────────────────────────────── after a reload

  restore(): void {
    const { ctx, hall, beru, rabbit, umb, T, L, goods, out } = this.p, R = ctx.reveal; R.set(C.out, this.is('out') ? 1 : 0); if (this.is('out')) L.on[LG.out] = 1; umb.visible = false; R.set(C.glass, 1); R.set(C.litSky, 1); R.set(C.valley, 1);
    if (this.is('in')) { hall.door.rotation.y = 1.75; out.key.visible = false; beru.place(P.beru, -0.45); } else beru.place(P.beruOut, -0.7); if (this.is('over')) { this.ropeLink.on = true; hall.rope.scale.y = 1; } if (this.is('handle')) void this.light(false); if (this.is('handle') || T.list.some((t) => t.def.late && t.stamp)) T.wake(); /* (in an older climb she may have counted some of them already) */ if (this.is('out')) R.set(C.cat, 1);
    rabbit.place(this.is('up') ? [-3.4, LEDGE, -3.5] : P.rabbit, this.is('up') ? 0.4 : 0); if (this.is('up')) this.tagRabbit.show(false); if (this.is('staff')) { this.doors(1); umb.visible = !this.is('flown'); this.tagKasa.show(true); } SHELVED.forEach((s, i) => { const t = T.get(s.id).stamp; R.set(C.thing0 + i, this.is('flown') || (t && right(s.id, t)) ? 1 : 0); }); PORCH.forEach((d, i) => { R.set(C.porch0 + i, T.get(d.id).stamp === d.was ? 1 : 0); }); BIRDS.forEach((_, i) => { R.set(C.bird[i], this.is('flown') || T.get(`bird${i}`).stamp === '羽' ? 1 : 0); });
    // the page was closed in the middle of a show: the stamp comes out again, so that she can do it once more
    const undo = (t: Tag, s: string): void => { if (t.stamp === s) t.set(null); }; if (!this.is('in')) undo(this.tagCat, '枚'); else if (this.is('over') && !this.is('handle')) { undo(this.tagCat, '杯'); undo(this.tagCat, '本'); } else if (this.is('up') && !this.is('staff')) undo(this.tagCat, '人'); if (!this.is('flown')) undo(this.tagKasa, '羽');
    T.restore(); this.catHomeNow(); if (this.is('flown')) { this.empty(); beru.place(this.is('end') ? P.beruCounter : [0, 0, 0.35], this.is('end') ? -0.6 : this.is('two') ? 0.2 : Math.PI); this.stays = this.is('two') && !this.is('end'); if (!this.is('two') && this.inside) void ctx.opened.then(() => { if (!this.is('two')) this.foxWaits(); }); this.tagBeru.show(!this.is('two')); if (this.is('two')) this.setBowls(); if (!this.is('two')) { this.tagBeru.set(this.is('one') ? '人' : null); beru.morph.goal = SELF; beru.morph.jump(); } } if (this.is('end')) { const { cats } = this.p; cats.place([P.desk[0] - 1.45, 0, 0.45], 0.6); cats.cat.pose('sleep'); this.tagCat.set('匹'); this.onEnd(false); } void goods; void WORDS;
  }
  /** The page may be closed at any moment, also between two floors: she never wakes up where no way leads on. */
  stranded(): void {
    if (!this.inside || this.mine.perch) return; const y = this.her.pos.y, to = (n: keyof typeof spawns): void => { this.her.place(spawns[n].at, spawns[n].yaw * Math.PI / 180); };
    if (this.is('flown')) { if (y > 1 && !(Math.abs(y - G1) < 0.1 && Math.abs(this.her.pos.x) > 2.6 && this.her.pos.z > -3)) to('middle'); } else if (this.is('up')) { if (y < 6) to('roof'); } else if (y > 6) to('right'); else if (this.gapped() && !this.bridge.on) to(this.is('over') ? 'right' : 'left');
  }
  private catHomeNow(): void { const h = this.catHome, { cats } = this.p; if (!cats.shape) { cats.place(h.at, h.yaw); cats.cat.pose(h.pose); } }

  // ───────────────────────────────────────── every frame

  private pick(): string {
    const p = this.her.pos, m = this.mine, up = m?.perch; if (p.x < -20) return 'out'; if (up) return up === 'ledge' ? 'roof' : m.close ? up : 'main'; if (p.y > 6.5) return this.waits ? 'lift' : 'roof'; if (p.y > 3) return !this.is('over') ? 'gap' : !this.is('handle') ? 'pipe' : p.x < 1 ? 'gap' : 'right';
    if (this.is('flown')) return this.is('end') ? (this.toy > 0 || p.x > 3.4 ? 'counter' : 'main') : this.is('two') ? 'end' : 'one'; return this.is('handle') ? 'main' : this.is('page') ? 'low' : 'main';
  }
  update(dt: number): void {
    const { cats, hall, umb, ctx } = this.p, c = cats.cat, w = cats.who, her = this.her;
    // the tag swings beside whatever the cat is now
    { const s = cats.shape, x = w.pos.x, y = w.pos.y, z = w.pos.z, on = !cats.hidden && !this.bare && !(this.is('in') && !this.inside && !this.is('over')) && !(s === null && this.busy && this.is('flown') && !this.is('two')) && (!this.is('flown') || this.is('two')); this.tagCat.show(on); if (s === '枚') this.tagCat.at(x + 0.1, y + 0.52, z + 0.25); else if (s === '本') this.tagCat.at(x + 0.62, y + 1.0, z + 0.2); else if (s === '人') this.tagCat.at(x + 0.66, y + 0.42, z + 0.25); else if (s === '羽') this.tagCat.at(x - 0.74, y + 0.42, z + 0.3); /* up there, on the side where neither roof nor sign is */ else this.tagCat.at(x + 0.72, y + (s === '杯' ? 0.55 : 0.36), z + 0.28); this.tagCat.foot!.pos.set(x + (s === '本' ? 0.5 : 0), this.bridge.on ? -50 : y + (s === '枚' ? 0.15 : s === '人' ? 0.7 : 0.35), z); } // (a bridge is there to be walked on: a click on it means the way)
    { const p = her.pos, n = this.morph.now, on = this.inside && this.is('page') && !this.busy && (!this.is('flown') || this.is('two')) && !this.mine.perch; this.tagHer.show(on); if (on) this.tagHer.at(p.x + 0.36 + 0.06 * n[0], p.y + 0.30 + n[3], p.z + 0.18); }
    if (this.inHand) { c.body.point('jaw', [0, 0.262, 0.30], v); hall.handle.rotation.z = 1.42; hall.handle.position.set(v.x + 0.25, v.y - 0.055, v.z + 0.05); } // across, as one carries a stick
    { const b = this.p.beru; this.tagBeru.foot!.pos.set(b.pos.x, b.pos.y + 0.8, b.pos.z); if (this.tagBeru.seen) { const r = 0.34 + 0.09 * b.morph.now[2]; this.tagBeru.at(b.pos.x + 0.02 - Math.sin(b.yaw) * r, 0.62 * b.morph.now[1] + b.morph.now[3], b.pos.z - Math.cos(b.yaw) * r); } } // on his back, wherever that is: he cannot see it, and when he turns round we cannot
    if (this.waits) { const r = this.p.rabbit.pos, p = her.pos, q = 1 - Math.exp(-dt * 3.5); r.x += (p.x - r.x) * q; r.y += (p.y + 1.42 + 0.09 * Math.sin(ctx.time * 3.1) - r.y) * q; r.z += (p.z + 0.04 - r.z) * q; this.rate += (0.05 - this.rate) * (1 - Math.exp(-dt * 2.2)); }
    if (this.flight >= 0) { this.flight += dt * this.rate; umb.room(her.pos.x, her.pos.y + 1.25, 2.1 * this.clearing); umb.fly(0.001 + this.flight, false); } if (this.moonT >= 0) { this.moonT += dt * this.rate; umb.fly(0.001 + this.moonT, true); this.overRoof(this.moonT); }
    // she stands on the cat: it gives a little. On the other side the rest of it follows
    if (this.bridge.on && !this.busy) { const p = her.pos, on = this.gapped(); if (on && !this.felt) { this.felt = true; this.quip('d3c.bridge'); } c.weight += ((on ? 1 : 0) - c.weight) * Math.min(1, dt * 6); c.stood = Math.max(0, Math.min(1, (p.x - c.pos.x) / Math.max(1, c.stretched))); if (on && her.act === null && her.base === 'stand') her.settle('stand'); if (p.x > 2.8 && p.y > 3) void this.across(); } else c.weight = 0;
    this.tuneT -= dt; if (this.tuneT <= 0) { this.tuneT = 0.25; this.tune(); } this.viewT -= dt; if (this.viewT <= 0 && !this.busy) { this.viewT = 0.25; const s = this.pick(); if (s !== this.view && !ctx.cam.moving) { this.view = s; void ctx.cam.play(s, 1.7); } }
    if (this.bowl > 0) this.soup(dt); if (this.p.beru.cap > 0.4) this.ember(dt); if (this.inside) this.stare(Math.min(dt, 0.05));
    this.aside(dt); this.live(dt);
  }
  /** Warm air round the flame on his head, and now and then a spark: without them it is a horn. */
  private ember(dt: number): void {
    this.emberT -= dt; if (this.emberT > 0) return; this.emberT = 0.16; const b = this.p.beru; this.at(b, 0, 1.53, 0.06, v);
    fx?.mark('smoke', v.x, v.y, v.z, 0, 0.12, 0, { size: 0.62, life: 0.75, alpha: 0.30, color: '#ff9a3d', from: 0.8 }); if (this.emberN++ % 3 === 0) fx?.mark('glint', v.x + 0.05 * Math.sin(this.emberN), v.y + 0.12, v.z + 0.02, 0.12 * Math.sin(this.emberN * 2.4), 0.55, 0, { size: 0.09, life: 0.9, color: '#ffd06a', from: 0.6 });
  }
  private emberT = 0; private emberN = 0;
  /** The clockwork waltz has three states, and the cat plays along in the voice of its shape. With every errand that is done one more of its players comes in: no word here is named, so the place says itself how many are back. */
  private tune(): void {
    const n = (['in', 'over', 'handle', 'up', 'staff', 'two', 'end'] as const).filter((x) => this.is(x)).length; if (n !== this.players) { this.players = n; audio.layers(n, 7); }
    const c = this.p.cats.shape, lit = this.is('handle'), m = c && VOICE[c] ? VOICE[c] : !lit ? 'cold' : this.is('flown') && !this.is('two') ? 'empty' : 'waltz'; if (m !== this.mood) { this.mood = m; audio.mood(m); }
    const room = !this.inside ? 0 : lit ? 2 : 1; if (room !== this.room) { this.room = room; audio.loop('clock', room === 0 ? 0 : room === 1 ? 0.34 : 0.16); audio.loop('fire', room === 2 ? 0.3 : 0); }
  }
  private mood = ''; private room = -1; private tuneT = 0; private players = 0;
  /** The stove has two dials, and whoever has two dials looks at people. While it is cold they hang down, asleep. */
  private stare(dt: number): void {
    const { hall, ctx } = this.p, N = hall.needles, T = ctx.time, lit = hall.fire.visible, p = this.flight >= 0 ? null : this.her.pos;
    for (let i = 0; i < 2; i++) { const q = i ? 1 : -1, sleep = Math.PI - q * 0.5, to = !lit ? sleep : p ? Math.atan2(P.stove[0] + q * 0.34 - p.x, p.y + 0.6 - 1.78) : 0.5 * Math.sin(T * 5 + i); const now = N[i].rotation.z; let d = (to - now) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.spin[i] = (this.spin[i] + d * 60 * dt) * Math.exp(-dt * 9); N[i].rotation.z = now + this.spin[i] * dt + (lit ? 0.0025 * Math.sin(T * 37 + i) : 0); }
  }
  private readonly spin = [0, 0];
  /** Both needles go round once: that is how it laughs. */
  blink(): void { this.spin[0] += 26; this.spin[1] -= 26; }
  /** She looks up at the round window for a moment. */
  gaze(): void { const h = this.her; if (h.act === null && !h.walking) void h.play('look'); }
  /** He stays beside her until she goes. */ private stays = false;
  /** Up here everybody stands in one line, and the picture looks straight at it: a fox that waits where she stands sticks out of her coat. It moves a step aside. */
  private aside(dt: number): void {
    this.roomT -= dt; if (this.roomT > 0) return; this.roomT = 0.4; const f = game.foxMind, h = this.her, b = f.body, dx = b.pos.x - h.pos.x, y = h.pos.y; if (this.busy || f.mode !== 'follow' || !b.visible || h.walking || h.gait > 0.08 || b.walking || b.act !== null || Math.abs(dx) > 0.58 || Math.abs(b.pos.y - y) > 0.3 || Math.abs(b.pos.z - h.pos.z) > 1.1) return;
    const [lo, hi] = !this.inside ? [-42, -30.4] : y > 6.5 ? [-4.8, 4.8] : y > 3 ? (h.pos.x < 0 ? [-9.4, -2.9] : [2.9, 9.4]) : [-9.3, 9.3]; let s = dx < 0 ? -1 : 1; if (h.pos.x + s < lo || h.pos.x + s > hi) s = -s; void b.walkTo([h.pos.x + s * 0.98, y, h.pos.z + 0.12], { near: 0.06, speed: 1.6 });
  }
  private roomT = 0;
  /** What goes on while nobody does anything. */
  private live(dt: number): void {
    if (this.stays && !this.busy && this.her.walking) { this.stays = false; if (!this.is('end')) void this.p.beru.walkTo([P.desk[0] + 3.0, 0, 0.1], { speed: 1.2 }).then(() => this.p.beru.turnTo(0.6)); }
    const { beru, cats, g } = this.p, still = !this.busy && beru.act === null && !beru.walking; this.still += dt; if (this.toy > 0) { this.toy -= dt; if (this.her.walking && this.her.pos.x < 2.5) this.toy = 0; } if (this.inside && !this.is('flown')) beru.lookAt(this.her);
    if (still && this.still > 9) { this.still = 0; const k = this.counted++ % 5; void beru.play((['tally', 'look', 'scratch', 'tally', 'yawn'] as const)[k]); }
    // a flat cat: for the first time somebody else is the one who is sat on
    const f = cats.shape === '枚' && !this.busy && cats.flat.base === 'rug' ? (this.flatT += dt) : (this.flatT = 0); if (f > 3.5 && !this.is('foxflat') && game.foxMind.here && Math.abs(cats.pos.y - this.her.pos.y) < 0.6) { this.mark('foxflat'); void g.fox.sit([cats.pos.x - 0.1, cats.pos.y, cats.pos.z - 0.1], { pose: 'lie' }).then(() => this.p.ctx.wait(4)).then(() => g.fox.follow()); }
  }
  report(): unknown { return { busy: this.busy, need: this.need(), view: this.view, shape: this.p.cats.shape }; }
}
/** The first warm air of a hundred years. */
const beruWarm = (p: Parts): Promise<void> => p.beru.play('joy').then(() => { /* and back to his ledger */ });
