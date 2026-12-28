/**
 * 1-1: what happens, beat by beat. docs/acts/act1.md §2. On 28 December a real player got lost exactly here; since then there is ONE thing at a time, the leaf and
 * its place are in one picture, and every leaf is answered at once.
 *
 *   0 arrival    white. The fox eats a leaf with two signs and pushes another one towards her. By accident
 *   1 the leaf   she takes it: it rises, shows its sign, is in her hand, and the view it belongs to comes by itself. So do all the others
 *   2 mountain   the sign lies over the three peaks. The empty place is on the mountain. She writes. The flood
 *   3 river      a leaf at the end of the broken bridge · two falls and somebody who sits where the third should be · the cork, the water
 *   4 tree       a leaf on a beetle · four dead timbers, from one spot · she writes · one tree, and its root is the bridge
 *   5 herself    one leaf comes down and sticks to her back. The empty place is she
 *   6 over there heron, the big word, the red gate
 *
 * Every state is a set that saves itself or a flag, so settle() can put the place into any of them after a reload.
 */
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { CH, gain, SmallStone, type Courier } from '../chars';
import { ease } from '../core/ease';
import type { Shot } from '../core/camera';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { fx as magic } from '../fx';
import { game, stage, type Stage } from '../game';
import type { TagSet } from '../game/hang';
import type { Look } from '../game/look';
import type { NavPiece } from '../core/nav';
import { newSet, type SetSave } from '../game/sets';
import { EMPTY, type Sheet } from '../game/sheets';
import { clamp, lerp, type V2, type V3 } from '../kit/geo';
import { ground, fallTop } from './a1s1.land';
import { AT, EYE_C, HOLE, HOLE_SIZE, LOOK, PEAK_AT, PEAKS, pull, SECRET, secretAt, WATER } from './a1s1.plan';
import { deck } from './a1s1.props';
import type { Beetle, Blank, Drops, Heron, Hush, Ring } from './a1s1.life';
import type { Root, Tree } from './a1s1.tree';

/** Reveal channels of this place besides its words: each fall runs by itself. */
export const FALL = [40, 41, 42] as const;
const SUMMIT: V3 = [PEAKS.centre[0], PEAKS.centre[1], PEAKS.centre[2]];
/** Where he sits, stands and lies. She never sees him move. */
export const SEAT = {
  rock: AT.smallA, notch: [3.1, 4.92, -12.32] as V3, tree: [-3.05, 1.36, -4.78] as V3, pool: [3.55, -0.32, -7.3] as V3, mile: [AT.mile3[0], ground(AT.mile3[0], AT.mile3[2]) + 1.12, AT.mile3[2]] as V3,
};
/** What he cuts into the ground, and where. */
const STAMP = { yama: [-11.0, 0, -0.9] as V3, kawa: [2.55, -0.28, -6.7] as V3, dai: [14.4, 0, 5.3] as V3 };

/** The sign over the falls is as pale as water: it lies on the two that are there, and in the middle one sees the one that is missing. */
const PALE = [0.96, 0.70, 0.22] as const;
/** Where the sign 木 lies before eye C, and how many metres her head goes to the side while the pointer crosses half the picture. */
const FIT_C: V3 = pull([11.5, 4.8, -3.42], 1.6), SLIDE = 1.7;
/** Where she stands when the last leaf comes: the river and the tree are behind her. There she looks at the tree (her back to us), or at us. */
const BANK: V2 = [-3.4, 7.3], TO_TREE = 1.99, TO_US = -1.15;

/** 0 no word yet · 1 the river · 2 the tree · 3 herself · 4 all of them. */
export type Phase = 0 | 1 | 2 | 3 | 4;
/** The picture of each of them: it holds her, the leaf and its place. */
export const SHOT_OF = ['first', 'stream', 'woods', 'her', 'play'] as const;
const told = (s: TagSet | undefined): boolean => s?.set.save.told === true;      // (asked while the sets are still being made: then it is not)

export interface Parts {
  beetle: Beetle; heron: Heron; blank: Blank; hush: Hush; ring: Ring; drops: Drops; tree: Tree; root: Root; falls: Mesh[]; foam: Mesh[]; leaf: { mesh: Mesh; bite(k: number): void };
  /** Floors that open: rest of the left bank and the bridge; the root and the far bank. */
  west: NavPiece[]; east: NavPiece[];
  pebble: Mesh;
  /** What lies on the third milestone, until somebody stands there. */
  three: Mesh[];
  /** What stands about in the glade: drawn with the mountain. */
  late(on: boolean): void;
}

/**
 * Climbs from before 28 December: river, tree and she herself were ONE set, "valley", and nothing was answered before all three were full. The river that hung right counts
 * at once: whoever opens such a climb sees the water come. Everything else is in her hand again, and its view comes by itself when it is its turn.
 */
function carryOver(ctx: SceneCtx): void {
  const all = store.section('sets', () => ({}) as Record<string, SetSave>), old = all['a1s1/valley']; if (!old) return;
  const done = old.done && (old.told === true || store.is('a1s1.whole'));
  for (const [was, id, sign] of [['falls', 'river', '川'], ['tree', 'tree', '木'], ['me', 'me', '人']] as const) {
    const key = `a1s1/${id}`; if (all[key]) continue; const right = old.done || old.on[was] === sign;
    all[key] = done || (right && ctx.named(sign)) ? { on: { [was]: sign }, misses: 0, tries: 1, done: true, told: true, last: sign } : { ...newSet(), on: right && id === 'river' ? { [was]: sign } : {} };
  }
  delete all['a1s1/valley']; store.touch();
}

export class Trailhead {
  readonly g: Stage;
  readonly small: SmallStone;
  readonly mountain: TagSet;
  readonly river: TagSet;
  readonly wood: TagSet;
  readonly self: TagSet;
  readonly look: Record<'A' | 'B' | 'C', Look>;
  /** Flat on the back of her coat, and flat on its front, on the side of whoever looks at her. */
  private readonly back = { pos: new Vector3() };
  private readonly chest = { pos: new Vector3() };
  /** On the far mountain, in every picture; and on the dead trunk, from the front and from the side. */
  private readonly peak = { pos: new Vector3() };
  private readonly trunk = { pos: new Vector3(...HOLE.trunk) };
  private readonly her: Courier;
  private readonly tail: Sheet;
  private calm = false;
  /** The view has shown itself for a breath. Whoever puts the leaf there sooner may: it hangs, and what happens then waits for the end of the breath. Nobody gets round LOOKING. */
  private clear = true;
  /** Clicks in the view of the wood: each is a step to the right spot. */
  private steps = 0;

  constructor(readonly ctx: SceneCtx, readonly p: Parts) {
    const g = (this.g = stage(ctx)), her = (this.her = ctx.player as Courier);
    carryOver(ctx); g.sheets.minPx = 60; ctx.own({ dispose: () => { audio.hold(false); audio.hush(1, 0.1); audio.loop('snow', 0, 1); audio.loop('wind', 0, 1); } }); void ctx.opened.then(() => { if (this.phase === 4) audio.layers(4, 4); });      // 人 is her own colour and no channel of the place: the orchestra has to be told
    this.small = ctx.actor(new SmallStone({ word: ctx.ch('山') }), SEAT.rock, 0.25);
    this.small.nav = null;
    const free = () => this.phase >= 1, now = (n: Phase) => () => this.phase === n;      // (an empty place is never gone while the leaf is in the hand, not even while the picture changes)

    // ONE glowing thing at a time: first the leaf. Its place opens in the moment in which she has it. ("The biggest and brightest leaf in the picture is the empty place. I clicked it, six times.")
    const mine = (sign: string, s: TagSet | undefined): boolean => g.has(sign) || (!!s && (s.busy || s.set.done || s.tags[0].busy || !!s.tags[0].current()));

    // ── one leaf, one place, one after the other. In this order the fox helps, and the line "what to do" follows it (src/game/goals.ts)
    const leaf = (sign: string, at: V3 | { readonly pos: Vector3 }, thing: string, o: { size: number; lean: number; stand?: V2; when: () => boolean; taken: () => void }): Sheet => g.leaf({ sign, at, thing, size: o.size, lean: o.lean, ...(o.stand ? { stand: o.stand } : {}), next: true, when: o.when, taken: async () => { if (await this.pulled(sign)) return; if (!game.held()) game.hold(sign); o.taken(); } });
    const single = (id: string, tag: { id: string; is: string; at: V3 | { readonly pos: Vector3 }; size: number; thing: string; word?: null; from?: V3; clue: V3; clueName: string }, when: () => boolean, about: { needs: string; kanji: string; funny: string }, right: (s: TagSet) => Promise<void>, done?: () => void): TagSet => g.set({
      id, when, about: { verb: 'look, put, write', ...about }, right, ...(done ? { done } : {}),
      tags: [{ id: tag.id, is: tag.is, at: tag.at, cord: 0, size: tag.size, thing: tag.thing, leaves: true, clue: { at: tag.clue, name: tag.clueName }, ...(tag.word === null ? { word: null } : {}), ...(tag.from ? { from: tag.from } : {}) }],
    });

    const A = AT.lookA, B = AT.lookB, C = AT.lookC, gA = ground(A[0], A[2]);
    this.leaves[0] = leaf('山', [A[0], gA + 0.52, A[2] - 0.14], 'leaf on the flat stone', { size: 0.5, lean: 0.7, stand: [A[0], A[2]], when: () => g.is('met') && this.phase === 0, taken: () => { void this.toView('A'); } });
    this.mountain = single('mountain', { id: 'peak', is: '山', at: this.peak, size: HOLE_SIZE.peak, thing: 'mountain', from: SUMMIT, clue: SEAT.rock, clueName: 'small stone' }, () => g.is('met') && mine('山', this.mountain), { needs: 'the leaf held against the view', kanji: 'the far mountain is the sign: three peaks, three strokes', funny: 'the fox eats the first leaf' }, (s) => this.nameMountain(s));
    this.leaves[1] = leaf('川', [B[0] - 0.02, deck(B[0]) + 0.62, B[2] - 0.1], 'leaf at the end of the bridge', { size: 0.6, lean: 0.35, stand: [B[0], B[2]], when: now(1), taken: () => { void this.toView('B'); } });
    this.river = single('river', { id: 'falls', is: '川', at: HOLE.falls, size: HOLE_SIZE.falls, thing: 'waterfall', from: [3.2, 1.5, -11.2], clue: [B[0], B[1], B[2]], clueName: 'round stone' }, () => this.phase === 1 && mine('川', this.river), { needs: 'two falls and somebody who sits where the third should be', kanji: 'three falls stand like three strokes', funny: 'he plugs the third one, until a pebble comes' }, (s) => this.theRiver(s));
    this.leaves[2] = leaf('木', { pos: p.beetle.back.pos }, 'beetle', { size: 0.52, lean: 0.9, when: now(2), taken: () => { this.wood.busy = true; void this.toView('C'); } });
    this.wood = single('tree', { id: 'tree', is: '木', at: this.trunk, size: HOLE_SIZE.trunk, thing: 'dead tree', from: p.tree.heart, clue: [C[0], ground(C[0], C[2]), C[2]], clueName: 'round stone' }, () => this.phase === 2 && mine('木', this.wood), { needs: 'four pieces of junk wood and one place to stand', kanji: 'they line up as the four strokes of 木', funny: 'the leaf walks away on a beetle' }, (s) => this.oneTree(s));
    this.leaves[3] = this.tail = g.leaf({ sign: '人', at: this.back, thing: 'back of your coat', size: 0.36, lean: 0.02, stand: [BANK[0], BANK[1]], when: () => this.phase === 3 && g.is('stuck'), pick: () => { this.glows = true; ctx.after(0.15, () => { void her.turnTo(TO_US); }); }, taken: () => { if (!game.held()) game.hold('人'); this.whose(); } });
    this.tail.gilt = 1;
    this.self = single('me', { id: 'me', is: '人', at: this.chest, size: HOLE_SIZE.her, thing: 'girl with the red scarf', word: null, clue: [C[0], ground(C[0], C[2]), C[2]], clueName: 'round stone' }, () => this.phase === 3 && (this.glows || g.has('人')), { needs: 'whose word is this?', kanji: 'the sign for a person is she herself', funny: 'she turns round and round like a dog after its tail' }, (s) => this.herself(s), () => { g.mark('whole'); });
    // A word whose colour has come back was given to the end, whatever the page was closed in the middle of.
    for (const [s, w] of [[this.mountain, '山'], [this.river, '川'], [this.wood, '木']] as const) if (ctx.named(w) && !told(s)) { s.set.save.on[s.tags[0].def.id] = w; s.set.save.done = true; s.set.told(); }

    // ── from three spots the world spells these signs. The view comes by itself when she has the leaf; a click on an empty place shows it, too
    this.look = {} as Record<'A' | 'B' | 'C', Look>;
    const view = (id: 'A' | 'B' | 'C', at: V3, set: TagSet, spells: string, fit: { at: V3; size: number }, when: () => boolean, thing: string, kanji: string, enter: () => void, leave?: () => void): void => {
      const tag = set.tags[0]; this.look[id] = g.look({ id, at, drawn: false, shot: LOOK[id], spells, seconds: 1.3, about: { verb: 'look', needs: 'to stand where the leaf lay', kanji }, fit, tag, still: true, ...(id === 'B' ? { tone: PALE } : {}), when, thing, enter, ...(leave ? { leave } : {}) });
      const i = ctx.items.get(`look:${id}`); if (i) i.def.priority = 0.1;
      // One click, one deed: the leaf she has goes there, from wherever she stands (at the wood she has to see the sign first). Without it: the leaf calls.
      Object.assign(tag, { touch: () => { if (!g.has(spells)) { if (g.looking) void g.looking.leave(); this.calls(); return; } if (g.looking === this.look[id]) { void g.bring(tag, spells); return; } void this.toView(id).then(() => { if (id !== 'C' && g.looking === this.look[id] && g.has(spells) && tag.active()) void g.bring(tag, spells); }); } });
    };
    view('A', [A[0], gA + 0.12, A[2]], this.mountain, '山', { at: fitA(3), size: 50 * 3 / 200 }, () => this.phase === 0 && g.has('山'), 'flat stone', 'the mountain is the sign', () => { void this.sitDown(); }, () => { this.small.lookAt(null); });
    view('B', [B[0], B[1] + 0.12, B[2]], this.river, '川', { at: [2.2 + 0.97 * 0.115 - 0.021, 2.85 - 0.31 * 0.115, 3 - 14.8 * 0.115], size: 0.966 }, () => this.phase === 1 && g.has('川'), 'round stone at the end of the bridge', 'three falls stand like three strokes', () => { this.put('notch', 0.02); audio.loop('waterfall', 0.12); });
    view('C', [C[0], ground(C[0], C[2]) + 0.12, C[2]], this.wood, '木', this.fitC, () => this.phase === 2 && g.has('木'), 'round stone', 'they line up as the four strokes of 木', () => { void this.small.play('木', { times: 3 }); }, () => { if (this.phase === 2 && !this.wood.done) void p.hush.to(0, 0.7); });
    // Four pieces of wood, and she has to stand right: the view follows the pointer (or the keys) until they are the sign. She does that herself
    Object.assign(this.look.C.def, { shot: this.shotC, update: () => { const e = ctx.cam.cam.position; this.fitC.at = [FIT_C[0] + e.x - EYE_C[0], FIT_C[1] + e.y - EYE_C[1], FIT_C[2] + e.z - EYE_C[2]]; }, keys: (x: number, _y: number, dt: number) => { if (this.lined) return false; ctx.cam.sway = clamp(ctx.cam.sway + x * dt * 0.7, -2, 2); return true; } });
    g.hint({ id: 'line', open: () => this.phase === 2 && !this.lined && g.has('木') && !this.wood.done, look: () => ({ at: HOLE.trunk, thing: 'dead tree' }), show: () => { this.help = true; if (g.looking !== this.look.C) void this.toView('C'); } });
    // The thing itself means its place: anywhere on the mountain, the falls, the wood. (Dropped there, or the leaf in the hand and a click.) Before she has the leaf, the leaf calls.
    const thing = (id: string, at: { readonly pos: Vector3 } | V3, lift: number, r: number, n: Phase, set: TagSet): void => {
      const tag = set.tags[0] as { touch?: () => void };
      ctx.interact({ id, at, lift, r, remote: true, quiet: true, not: false, priority: -0.7, when: () => this.phase === n && g.is('met') && !set.busy && !set.done && (g.looking === null || g.looking.tag === set.tags[0]), use: () => { tag.touch?.(); } }); g.alias(id, set.tags[0]);
    };
    thing('summit', { pos: this.peak.pos }, -HOLE_SIZE.peak * 0.5, 5.2, 0, this.mountain);
    thing('cliff', HOLE.falls, -0.6, 3.1, 1, this.river);
    thing('timbers', { pos: this.trunk.pos }, 0.3, 2.3, 2, this.wood);

    // While the wood does not line up yet, every click in its view is a step to the right spot (and the leaf stays in her hand).
    const eye = { pos: new Vector3() }; ctx.onUpdate(() => { eye.pos.copy(ctx.cam.cam.position).addScaledVector(ctx.cam.fwd, 8); });
    const step = (): boolean => { this.steps++; audio.sfx('step', { on: 'stone' }); return true; };
    ctx.interact({ id: 'side', at: eye, lift: 0, r: 14, remote: true, pointer: true, quiet: true, not: false, priority: 4, when: () => g.looking === this.look.C && !this.lined, given: step, use: () => { step(); } });

    ctx.onUpdate(() => {
      const y = her.yaw, s = Math.sin(y), c = Math.cos(y), q = her.pos, e = ctx.cam.cam.position, h = q.y + her.air; let dx = e.x - q.x, dz = e.z - q.z; const l = Math.hypot(dx, dz) || 1;
      this.back.pos.set(q.x - s * 0.205, h + 0.60, q.z - c * 0.205); this.chest.pos.set(q.x + dx / l * 0.27, h + 0.60, q.z + dz / l * 0.27);
      dx = HOLE.peak[0] - e.x; dz = HOLE.peak[2] - e.z; const dy = HOLE.peak[1] - e.y, k = PEAK_AT / Math.hypot(dx, dy, dz); this.peak.pos.set(e.x + dx * k, e.y + dy * k + HOLE_SIZE.peak * 0.5, e.z + dz * k);
      { const a = HOLE.trunk, b = HOLE.trunkC, u = 1 - clamp((Math.hypot(e.x - EYE_C[0], e.y - EYE_C[1], e.z - EYE_C[2]) - 3) / 8, 0, 1); this.trunk.pos.set(lerp(a[0], b[0], u), a[1], lerp(a[2], b[2], u)); }
      const t = this.tail; if (t.visible && t.follow) { const turn = y + Math.PI; if (t.face || t.yaw !== turn) { t.face = false; t.yaw = turn; t.touch(); } }      // flat on the cloth: it turns with her, not towards us
    });

    // ── the secret: nobody points at it
    const hill = ground(secretAt(0.46, 0.9, 0)[0], secretAt(0.46, 0.9, 0)[2]), mid = secretAt(0.46, 0.5, hill), e0 = ground(SECRET.at[0], SECRET.at[2]);
    g.look({ id: 'S', at: [SECRET.at[0], e0 + 0.12, SECRET.at[2]], drawn: false, mossy: true, shot: { eye: [SECRET.at[0], e0 + 1.45, SECRET.at[2]], look: mid, fov: 30, parallax: 0 }, when: free, seconds: 1.4, enter: () => this.secret(mid), leave: () => { if (this.phase < 4) this.put(SEAT_OF[this.phase], SEAT_YAW[this.phase]); else this.put('mile', -0.55); } });

    // ── the one small choice of this place: at the wood two things could take the leaf, and only one of them is what the sign shows. He does what he can. It costs nothing
    const hat = { pos: new Vector3() }, his = g.sheets.add({ at: SEAT.tree, shape: EMPTY, size: 0.5 }), wants = (): boolean => this.phase === 2 && this.clear && this.lined && g.looking === this.look.C && !this.wood.done && !this.wood.busy && !this.shy;
    his.visible = false; his.follow = hat; ctx.onUpdate(() => { const q = this.small.pos; hat.pos.set(q.x + 0.12, q.y + 1.12, q.z + 0.02); const on = wants(); if (his.visible !== on) { his.grow = on ? 0.01 : 0; his.touch(); if (on) void his.growTo(1, 0.4); } });
    const him = g.receiver({ id: 'him', at: hat, r: 0.42, when: wants, touch: () => { void his.push(0.4); void this.small.play('surprise'); }, take: async () => { await this.notHim(); return false; } }); Object.assign(him, { beckon: (on: boolean) => his.beckon(on) });

    // ── the leaf held out to him instead of the mountain: he would like that. He does what he can, and then he has to admit it
    ctx.interact({ id: 'notme', at: this.small, lift: 0.24, r: 0.44, remote: true, quiet: true, priority: 0.25, when: () => g.looking === this.look.A && !this.mountain.done && !this.mountain.busy, given: () => { void this.notMe(); return true; }, use: () => { void this.small.play('山'); } });
    // The slab is what he has said, not a riddle: whoever touches it hears it again. Tok, and his arms go up, wherever he is.
    ctx.interact({ id: 'said', at: [STAMP.yama[0], ground(STAMP.yama[0], STAMP.yama[2]) + 0.06, STAMP.yama[2]], r: 0.42, near: 1.3, priority: -0.2, quiet: true, when: () => g.is('relief') && g.looking === null, use: async () => {
      const q = STAMP.yama; magic.dust([q[0], ground(q[0], q[2]) + 0.02, q[2]], 'ground', { n: 5 }); await g.signs.stamp('山', q, { size: 0.72, where: 'small' }); audio.sfx('say', { who: 'stone' }); await ctx.wait(0.5);
    } });
    // ── who asks him to move, up there, gets an answer: he holds on, his cheeks fill, a drop gets past him. He likes it here
    ctx.interact({ id: 'cork', at: [SEAT.notch[0], SEAT.notch[1] + 0.2, SEAT.notch[2]], r: 0.75, remote: true, quiet: true, priority: 0.2, when: () => this.phase === 1 && g.looking === this.look.B && !this.river.done && !this.river.busy && !game.held(), use: async () => {
      const s = this.small; s.lookAt(null); audio.sfx('bubble', { gain: 0.6 }); s.settle('plug'); await ctx.tween(1.1, (k) => { s.strain = 0.8 * Math.sin(k * Math.PI); }, ease.linear); s.settle('stand');
      p.drops.at([SEAT.notch[0] + 0.12, SEAT.notch[1] - 0.12, SEAT.notch[2] + 0.45], { strength: 0.35, spread: 0.35, size: 0.7 }); audio.sfx('plip'); void s.play('shake'); await ctx.wait(1.1);
    } });
    // ── he can be talked to, in his way, wherever she can get to him
    ctx.interact({ id: 'small', at: this.small, lift: 0.22, r: 0.6, label: 'A very small stone', near: 1.6, when: () => this.phase >= 2 && !this.calm && g.looking === null, use: () => this.meet() });
    ctx.interact({ id: 'heron', at: p.heron, lift: 0.8, r: 1.0, remote: true, label: 'Something white', when: () => this.phase === 4 && !g.is('heron') && p.heron.visible, use: () => this.run() });
    ctx.interact({ id: 'water', at: [-0.4, WATER, 7.2], r: 1.0, stand: [-1.75, 7.2], when: () => this.phase === 1, priority: -0.5, use: () => this.wetBoot() });
    // ── the leaf on her back itches: whatever she clicks beside it, she turns round and round after it
    ctx.interact({ id: 'itch', at: { pos: her.pos }, lift: 0.5, r: 6, remote: true, pointer: true, quiet: true, not: false, priority: -3, when: () => this.phase === 3 && g.is('stuck') && !this.self.busy && !this.turning, use: () => { if (g.has('人')) this.glow(); else { this.calls(); void this.dogAfterTail(); } } });
  }

  /** How far she is. What has been told to its end counts, nothing else: whoever closes the game in the middle of a film sees it again. */
  get phase(): Phase { return this.g.is('whole') ? 4 : !told(this.mountain) ? 0 : !told(this.river) ? 1 : !told(this.wood) ? 2 : 3; }

  // ───────────────────────────────────────── putting things where they belong

  /** After a reload, or for a picture: the last finished state, at once. */
  settle(n: Phase, mute = false): void {
    const { p, ctx, small } = this;
    p.blank.set(n > 0); p.late(n > 0);
    for (const f of p.west) f.on = n > 0;
    for (const f of p.east) f.on = n > 2;
    p.falls[1].visible = p.foam[1].visible = n > 1; p.falls[1].scale.y = 1;
    if (n > 1) { for (const c of FALL) ctx.reveal.set(c, 1); if (!mute) { audio.loop('waterfall', 0.22); audio.loop('river', 0.5); } }
    if (n > 2) { p.tree.whole(true); p.tree.awake(1); p.tree.grown(1); p.tree.crown(true); p.root.grow(1); }
    if (n > 0) { ctx.reveal.set(0, n > 2 ? 1 : 0.6); if (!mute) { audio.folk(1); audio.hush(1, 0.1); } }
    if (!mute) { audio.loop('snow', n ? 0 : 0.6); audio.loop('wind', n ? 0 : 0.3); }      // while there is no music the white must be heard, or one thinks the loudspeaker is broken
    p.beetle.visible = n === 2 || n === 4;
    if (n === 4) { this.put('mile', -0.55); small.settle('stand'); if (this.g.is('heron')) p.heron.visible = false; } else { this.put(SEAT_OF[n], SEAT_YAW[n]); small.settle(n ? 'stand' : 'sleep'); }
    ctx.cam.cut(SHOT_OF[n]);
  }
  private put(seat: keyof typeof SEAT, yaw: number): void {
    this.small.relax(); this.small.lookAt(null); this.small.place(SEAT[seat], yaw); this.small.settle('stand');
    if (seat === 'mile') for (const [i, m] of this.p.three.entries()) { const x = AT.mile3[0] - 0.34 + i * 0.17, z = AT.mile3[2] + 0.46 + (i % 2) * 0.08; m.position.set(x, ground(x, z) + 0.035, z); }      // he has tidied up
  }
  /** Back again: she goes on where she was. A leaf that is in her bag and has not found its place yet is in her hand, before the view it belongs to. */
  async resume(): Promise<void> {
    const { ctx, g } = this, n = this.phase; if (n === 4) return;
    if (n === 3) { this.close(); if (!g.has('人')) g.mark('stuck'); else void this.her.turnTo(TO_US); }
    await ctx.opened; await ctx.wait(0.4); await this.inHand(n, true);
  }
  /** The leaf that is needed now lies in her bag already (an old climb, or she has closed the game with it): it is in her hand, and its view comes. */
  private async inHand(n: Phase, wait = false): Promise<void> {
    const { ctx, g } = this; if (n === 4) return; const sign = ['山', '川', '木', '人'][n], s = [this.mountain, this.river, this.wood, this.self][n];
    if (this.phase !== n || !g.has(sign) || s.tags[0].current() || s.busy || g.looking || game.held()) return;
    game.hold(sign); if (n === 3) return; const t = ctx.time; await ctx.until(() => ctx.time - t > (wait ? 2.4 : 0) || this.her.walking || !!g.looking); if (!this.her.walking && !g.looking && !s.busy) await this.toView((['A', 'B', 'C'] as const)[n]);      // (first she sees where she is. Who goes on by herself is not called back)
  }

  // ───────────────────────────────────────── small tools

  /** The leaf of each phase, where it lies in the world. */
  private readonly leaves: Sheet[] = []; private called = -9;
  /** She has clicked a place, or the thing itself, and does not have its leaf yet. No close picture, no ripple and nothing: the leaf hops and glitters, she looks at it, the fox runs there and points. */
  private calls(): void {
    const { ctx, g, her } = this, n = this.phase, l = n < 4 ? this.leaves[n] : null; if (!l?.visible || ctx.time - this.called < 0.5) return; this.called = ctx.time;
    const at = l.pos, o = l.offset, y = l.follow ? o.y : at.y, up = Math.max(0.12, l.size * 0.7), size = Math.max(0.8, l.size * 1.9);
    audio.sfx('glow'); audio.sfx('leaf', { delay: 0.12 }); if (n < 3) void ctx.tween(0.62, (k) => { const h = y + Math.abs(Math.sin(k * Math.PI * 2)) * up * (1 - k * 0.5); if (l.follow) o.y = h; else at.y = h; l.touch(); }, ease.linear).then(() => { if (l.follow) o.y = y; else at.y = y; l.touch(); });
    void l.push(0.6, 1.4); const c = g.sheets.middle(l, new Vector3()); magic.sparkle([c.x, c.y, c.z], { size, n: 12 }); ctx.app.ripple(c.x, c.y, c.z, size * 0.7); ctx.after(0.45, () => ctx.app.ripple(c.x, c.y, c.z, size));
    if (n === 3) return;
    her.lookAt({ pos: at }); ctx.after(1.8, () => { her.lookAt(null); });
    const side = n === 0 ? 1.15 : -1.0; void g.fox.sit([c.x + side, n === 1 ? deck(c.x + side) : 0, c.z + (n === 1 ? 0.1 : 0.75)], { look: { pos: at }, speed: 5.4 }).then(() => g.fox.do('look'));
  }

  /** A breath in a film: so long, or until she clicks. */
  private async beat(seconds: number, least = 0.3): Promise<void> { const { ctx } = this, q = ctx.app.input, n = q.presses, t = ctx.time; await ctx.until(() => ctx.time - t >= seconds || (q.presses > n && ctx.time - t >= least)); }
  /** She may pull the leaf straight from where it lies to where it belongs, without letting go: then the picture stands still until she lets go, and its place does the rest. true: it is on its way there. */
  private async pulled(sign: string): Promise<boolean> {
    const { ctx, g } = this, q = ctx.app.input, there = (): boolean => !g.has(sign) || g.flying > 0 || [this.mountain, this.river, this.wood, this.self].some((s) => s?.tags[0].current() === sign);
    if (there()) return true; if (!q.down) return false;      // (a quick hand has let go before the leaf is off the ground: then it is on its way already, and nothing puts it into her hand again)
    await ctx.until(() => !q.down); await ctx.wait(0.05); return there();
  }
  /** The view in which the world spells her sign, with the leaf in her hand: the sign lies over the thing for a breath, large and quiet, and only then the empty place is there. */
  private async toView(id: 'A' | 'B' | 'C'): Promise<void> {
    const { ctx, g, her } = this, l = this.look[id], at = l.def.at; if (g.looking === l) return;
    if (Math.hypot(her.pos.x - at[0], her.pos.z - at[2]) > 0.35) await her.walkTo([at[0], at[2]], { speed: 3.2 });
    this.clear = false; if (id === 'C') { this.askew(); this.wood.busy = true; audio.hush(0.25, 1.5, 0.4); }      // (busy: its place is to be seen, and takes nothing before the wood is the sign)
    const go = l.enter(), hangs = !game.held() && !!l.tag?.over; if (hangs) l.lay(l.def.spells!);      // (pulled there from where it lay: she has not seen it in her hand, so the sign lies over the thing now, as large as for everybody, and stands there for two seconds before the brush comes)
    await ctx.wait(1.3); if (id === 'C') { await this.lineUp(); this.idle(); }
    if (g.looking === l) await ctx.wait(hangs ? (id === 'C' ? 1.6 : 2.0) : 1.0); this.clear = true; ctx.after(0.3, () => { if (game.held()) g.beckon(true); });
    if (id === 'A') { audio.hush(1, 3); ctx.after(2.5, () => { if (this.phase === 0 && g.has('山') && !this.mountain.busy && !this.mountain.done && !g.flying) g.show('put', { leaf: '山', to: 'mountain/peak' }); }); }      // one string begins to remember a tune
    await go;
  }

  // ── the view of the wood
  /** Its place takes a leaf again. (Not while its own film runs: the leaf may have been put there from afar.) */
  private idle(): void { if (!this.wood.tags[0].current() && !this.wood.tags[0].busy) this.wood.busy = false; }
  /** The four pieces are the sign (in this visit of the view). */
  private lined = false;
  /** Whoever waits, or asks the fox, is moved to the spot. */
  private help = false;
  private readonly fitC: { at: V3; size: number } = { at: FIT_C, size: 10.396 * 1.6 / 19 };
  private readonly shotC: Shot & { look: V3 } = { ...LOOK.C, look: [...LOOK.C.look] as V3, eye: [...EYE_C] as V3 };
  /** She stands a little beside the right spot, always so far that the pointer has a hand's breadth to go. */
  private askew(): void {
    const { ctx } = this, x = ctx.app.input.nx, spot = x > 0 ? x - 0.62 : x + 0.62, d = spot * SLIDE, C = LOOK.C, s = this.shotC; ctx.cam.sway = 0; this.lined = this.help = false;
    s.eye = [EYE_C[0], EYE_C[1], EYE_C[2] - d]; s.look = [C.look[0], C.look[1], C.look[2] - d]; s.slide = SLIDE;
  }
  /** Until the eye has come past the one spot from which they are the sign. Nobody can miss it: after a while it comes by itself. */
  private async lineUp(): Promise<void> {
    const { ctx, g } = this, l = this.look.C, cam = ctx.cam, off = (): number => cam.cam.position.z - EYE_C[2]; let t = 0, was = off();
    this.steps = 0; g.nudge('nud.side', { draw: 'drag', until: () => this.lined || g.looking !== l, after: 0.5 }); const by = ctx.onUpdate((dt) => { t += dt; if (g.looking !== l) return; if (this.steps > 0) { this.steps--; const d = -off() / SLIDE; cam.sway += Math.sign(d) * Math.min(Math.abs(d) + 0.04, 0.24); } if (t > 6 || this.help) cam.sway -= clamp(off() * 0.9, -0.6, 0.6) * dt * (this.help ? 2 : 1 + Math.max(0, t - 6) * 0.4); });
    await ctx.until(() => { const now = off(), hit = Math.abs(now) < 0.12 || now * was < 0; was = now; return hit || g.looking !== l; }); by();
    if (g.looking !== l) return;
    this.lined = true; this.idle(); cam.sway = 0; const s = this.shotC; s.eye = [...EYE_C] as V3; s.look = [...LOOK.C.look] as V3; delete s.slide;
    audio.sfx('tok'); audio.sfx('near', { pitch: 5 }); void cam.play({ ...LOOK.C, slide: undefined, follow: 0, parallax: 0 }, 0.45); cam.breathe(0.6);
    void this.p.hush.to(1, 0.9); await ctx.wait(0.5); if (!this.wood.done) void g.rule('s11.look', 6);
  }

  // ───────────────────────────────────────── 0: she arrives, the fox eats a leaf

  /** Ten seconds. White, she, a fox, a mountain. */
  async arrive(): Promise<void> {
    const { ctx, g, her } = this, f = g.fox, L = AT.lookA, sy = ground(L[0], L[2]) + 0.12, F: V2 = [L[0] + 0.62, L[2] + 0.62];
    this.settle(0); audio.hush(0, 0.1, 0.8);                                                // no music at all: snow, wind, white
    f.show([F[0], ground(F[0], F[1]), F[1]], -1.0); f.settle('sit'); f.look(her);
    await ctx.cutscene(async () => {
      her.place([-16.6, 0, 8.9], 1.65);
      const walk = her.walkTo([-13.05, 7.7], { speed: 2.2 });
      void ctx.opened.then(() => { void g.card('scene'); return g.tell('act1.open', { hold: 2.6 }); });      // (its name in the corner, as in every place)
      await ctx.wait(1.5); void f.do('tilt'); await walk;
      her.lookAt(f.body); await this.beat(0.8);
      await this.eat();
      // By accident.
      const X = new Vector3(L[0] + 0.95, ground(L[0], L[2]), L[2] + 0.42), leaf = g.sheets.add({ at: [X.x - 0.12, X.y + 0.10, X.z - 0.02], glyph: '山', size: 0.5, lean: 1.35, yaw: 0.4 });
      leaf.visible = false;
      await f.body.walkTo([X.x + 0.28, X.z + 0.12], { speed: 3.4 });
      void f.body.turnTo([L[0], L[2]]);
      leaf.visible = true; leaf.grow = 0.01; void leaf.growTo(1, 0.25); audio.sfx('leaf');
      const push = f.do('push');
      await ctx.wait(0.42);
      await ctx.tween(0.6, (k) => { leaf.pos.set(lerp(X.x - 0.12, L[0], k), lerp(X.y + 0.10, sy + 0.40, k), lerp(X.z - 0.02, L[2] - 0.14, k)); leaf.lean = lerp(1.35, 0.7, k); leaf.yaw = 0.4 * (1 - k); leaf.touch(); }, ease.out);
      her.lookAt(null); f.settle('innocent');
      g.mark('met'); leaf.free(); void push;
    });
    f.mode = 'stay'; ctx.after(3.5, () => { if (this.phase === 0 && !g.has('山')) g.show('take', { to: 'leaf:山' }); });      // (HOW is for whoever hesitates: "gone before I could read it")
  }

  /** A leaf with two signs comes down between them. She reaches. It is faster. */
  private async eat(): Promise<void> {
    const { ctx, g, p, her } = this, f = g.fox, m = p.leaf.mesh, fx = f.body;
    p.leaf.bite(0); m.visible = true; audio.sfx('flutter');
    her.lookAt({ pos: m.position as Vector3 }); f.look({ pos: m.position as Vector3 });
    const x0 = -11.75, z0 = 7.55, q = ctx.app.input, n = q.presses, t0 = ctx.time, mine = q.answers(), hit = (): boolean => q.presses > n, till = (t: number): Promise<void> => ctx.until(() => hit() || ctx.time - t0 >= t); let air = true;
    void ctx.tween(1.8, (k) => { if (!air) return; const w = Math.sin(k * 7.5) * 0.5 * (1 - k * 0.5); m.position.set(x0 + w, lerp(3.7, 0.86, k), z0 + Math.cos(k * 7) * 0.2); m.rotation.set(Math.sin(k * 8) * 0.35, 0.35 + Math.sin(k * 7.5) * 0.85, Math.cos(k * 7) * 0.55); }, (t) => t);
    await till(0.8); if (!hit()) void her.walkTo([-12.45, 7.9], { speed: 1.6 });
    await till(1.3); if (!hit()) void her.play('reach');
    await till(1.8); air = false; mine();                                                      // (she has clicked it: then it is even faster)
    // hop, snap: however high it is
    const from = fx.pos.clone(), to = new Vector3(lerp(-11.6, m.position.x, 0.7), 0, 7.4), up = Math.max(0.55, m.position.y - 0.45); to.y = ground(to.x, to.z); void fx.play('leap'); fx.yaw = Math.atan2(to.x - from.x, to.z - from.z); audio.sfx('foxhop');
    await ctx.tween(0.42, (k) => { fx.pos.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * up, lerp(from.z, to.z, k)); if (k > 0.55) { fx.noseAt(v); m.position.set(v.x, v.y - 0.06, v.z); } }, (t) => t);
    audio.sfx('leaf');
    let hold = true; const off = ctx.onUpdate(() => { if (hold) { fx.noseAt(v); m.position.set(v.x + Math.sin(fx.yaw) * 0.04, v.y - 0.02, v.z + Math.cos(fx.yaw) * 0.04); m.rotation.set(0.2, fx.yaw + 0.4, 1.35); } });
    void fx.turnTo([her.pos.x, her.pos.z]); fx.lookAt(null);
    void her.play('surprise');
    void fx.play('eat');
    for (let i = 1; i <= 3; i++) { await ctx.wait(0.24); p.leaf.bite(i / 3); audio.sfx('crunch', { gain: 0.5, pitch: 4 + 2 * i }); magic.scraps([v.x, v.y, v.z], { n: 4, size: 0.22, color: '#f6ecd2', floor: v.y - 0.4, quiet: true }); }
    hold = false; off(); m.visible = false;
    void g.tell('fox.leaf', { hold: 3.4 });
    f.settle('innocent'); her.lookAt(fx);
    await this.beat(1.1);
  }

  // ───────────────────────────────────────── 1, 2: the mountain

  /** He sits at the foot of the picture and shows her with both arms what the mountain is. Her hands are free all the time. */
  private async sitDown(): Promise<void> {
    const { ctx, g, small } = this;
    void g.fox.sit([AT.lookA[0] + 1.15, 0, AT.lookA[2] + 0.75], { look: SUMMIT });
    if (this.mountain.done || this.mountain.busy) return;
    if (!g.is('sat')) {
      g.mark('sat'); await ctx.wait(0.7);
      if (this.mountain.done) return;
      await small.play('wake', { speed: 1.4 }); small.settle('stand'); audio.sfx('say', { who: 'stone' });
    }
    if (!this.mountain.done) void small.play('山', { times: 3 });
  }

  /** She writes it, and every stroke lets a little more blue soak into the summit. Then the first flood: the drawing runs on, sky and ground follow. */
  private async nameMountain(s: TagSet): Promise<void> {
    const { ctx, g, p, small, her } = this, r = ctx.reveal, ch = ctx.ch('山'); if (g.looking !== this.look.A && !ctx.gone) await this.toView('A');      // (put there from afar: she sees first that it IS the sign)
    await ctx.until(() => this.clear);
    r.set(ch, 0); const a = r.a, i = ch * 4; let soaked = 0, goal = 0;
    a[i] = SUMMIT[0]; a[i + 1] = SUMMIT[1]; a[i + 2] = SUMMIT[2];
    const soak = ctx.onUpdate((dt) => { soaked += (goal - soaked) * Math.min(1, dt * 1.6); if (goal > 0) { a[i + 3] = soaked; r.b[ch * 2] = 1; } });
    await g.brush('山', { live: true, at: fitA(30), size: 50 * 30 / 200, stroke: (n) => { goal = [10, 17, 24][n] ?? 24; ctx.cam.shake(0.05, 0.3); } });
    soak();
    await ctx.cutscene(async () => {
      void this.look.A.leave(true);
      audio.cue('colour'); audio.sfx('flood'); audio.loop('snow', 0, 4); audio.loop('wind', 0, 4);
      void s.give('peak', { from: SUMMIT, seconds: 4.4, reach: 262 });
      await ctx.wait(0.55);
      void ctx.cam.play('main', 2.8, ease.soft);
      void p.blank.open(1.35); p.late(true); for (const f of p.west) f.on = true;      // the drawing runs on to the right
      await ctx.wait(1.2);
      void r.flood(0, [-14, 6, -70], { seconds: 3.4, reach: 112, strength: 0.6 });      // sky and ground follow, paler
      void her.walkTo([-4.5, 3.3], { speed: 2.8 });                                      // out into it, while it is being painted
      await ctx.wait(1.1); void small.play('joy'); audio.sfx('say', { who: 'stone', pitch: 3 }); audio.folk(1);
      await this.beat(1.3); void small.play('stamp', { speed: 1.7 }); ctx.after(0.26, () => { magic.dust([STAMP.yama[0], ground(STAMP.yama[0], STAMP.yama[2]) + 0.02, STAMP.yama[2]], 'ground', { n: 5 }); void g.signs.stamp('山', STAMP.yama, { size: 0.72, where: 'small' }); });
      await this.beat(1.2);
    });
    g.mark('path'); g.mark('relief'); void g.fox.sit([-3.0, 0, 4.7], { look: her });      // (beside the way, not on the leaf)
    void g.rule('s11.rule', 5);
    void ctx.cam.play('stream', 2.4, ease.soft).then(() => { if (this.phase === 1) { this.put('notch', 0.02); void small.play('wave'); } });      // he is in the next place whenever the camera comes back
  }

  // ───────────────────────────────────────── 3: the river

  /** Two falls begin to run. He plugs the third. His cheeks fill. A pebble. */
  private async theRiver(s: TagSet): Promise<void> {
    const { ctx, g, p, small } = this, r = ctx.reveal, drops = p.drops, w = ctx.ch('川'); await ctx.until(() => this.clear);
    r.set(w, 0); for (const c of FALL) r.set(c, 0); p.falls[1].visible = true; p.falls[1].scale.y = 0.001; p.foam[1].visible = false;
    this.put('notch', 0.02); const near = !!g.looking; void g.looking?.leave(true);
    await ctx.cutscene(async () => {
      if (!near) await ctx.cam.play('falls', 1.2); else await ctx.wait(0.25);
      for (const n of [0, 2] as const) { audio.sfx('splash', { pan: n ? 0.4 : -0.3 }); void r.flood(FALL[n], fallTop(n), { seconds: 1.3, reach: 11 }); audio.loop('waterfall', n ? 0.3 : 0.16); await ctx.wait(n ? 0.45 : 0.6); }
      // The water rises behind him. He holds. (A click, and the pebble comes sooner.)
      const leaf = s.tags[0]; void leaf.sheet.growTo(0, 0.35).then(() => { leaf.gone = true; });      // (before the lens it would be larger than he is; it comes back with the word)
      small.settle('plug'); void ctx.cam.play('plug', 1.3); audio.hold(true); audio.sfx('fill');      // (the music stops in the middle of a bar)
      let t = 0; const off = ctx.onUpdate((dt) => { t += dt; small.strain = clamp(t / 2.5, 0, 1); });
      await this.beat(2.7, 1.0); off();
      const m = p.pebble, A: V3 = [4.6, 2.2, -5.4], B: V3 = [SEAT.notch[0], SEAT.notch[1] + 0.12, SEAT.notch[2] + 0.18]; m.visible = true;
      await ctx.tween(0.34, (k) => { m.position.set(lerp(A[0], B[0], k), lerp(A[1], B[1], k) + Math.sin(k * Math.PI) * 0.7, lerp(A[2], B[2], k)); }, (x) => x);
      audio.sfx('pebble', { pitch: -3 }); m.visible = false; small.strain = 1;
      await ctx.wait(0.22);
      // He flies like a cork.
      audio.sfx('cork'); ctx.cam.shake(0.25, 0.4); small.settle('stand'); void small.play('pop'); drops.at([SEAT.notch[0], SEAT.notch[1], SEAT.notch[2] + 0.4], { strength: 1.1, spread: 1.6 }); magic.rays([SEAT.notch[0], SEAT.notch[1] + 0.2, SEAT.notch[2] + 0.5], { size: 1.0, n: 11, quiet: true });
      void ctx.cam.play('falls', 0.9); ctx.after(1.0, () => { g.keep('cork', 'cork', { at: small, r: 2.4 }); });
      void ctx.tween(0.55, (k) => { p.falls[1].scale.y = Math.max(0.001, k); }, ease.in).then(() => { const f = p.foam[1]; f.visible = true; void ctx.tween(0.4, (k) => f.scale.setScalar(0.2 + 0.8 * k), ease.back); });
      void r.flood(FALL[1], fallTop(1), { seconds: 1.0, reach: 11 });
      const P = SEAT.notch, Q = SEAT.pool;
      await ctx.tween(1.5, (k) => { small.pos.set(lerp(P[0], Q[0] + 0.5 * Math.sin(k * Math.PI), k), lerp(P[1], Q[1], k) + Math.sin(k * Math.PI) * 3.3, lerp(P[2] + 0.3, Q[2], k)); small.yaw = k * Math.PI * 4; }, (x) => x);
      audio.hold(false); audio.sfx('splash'); audio.loop('waterfall', 0.5); audio.loop('river', 0.6);      // … and goes on from the very note
      drops.at([Q[0], WATER, Q[2]], { strength: 1.3, spread: 1.7, size: 1.2 }); small.yaw = 0.3; small.relax();
      leaf.gone = false; void s.give('falls', { from: [3.2, 1.5, -11.2], seconds: 3.4, reach: 46 }); r.tint(0, 0.8);
      void this.her.play('delight');
      await this.beat(0.9);
      drops.at([Q[0], Q[1] + 0.44, Q[2]], { strength: 0.62, spread: 0.35, fountain: true, size: 0.8 }); audio.sfx('rise', { gain: 0.5 });       // a jet from the top of the moss
      await this.beat(1.0);
    });
    // The river goes on running while she looks round. He says what it is, and then he is somewhere else.
    const { beetle } = p; beetle.visible = true; g.mark('water');
    void small.play('川', { times: 3 }); void g.signs.stamp('川', STAMP.kawa, { size: 0.7, where: 'small' });
    void this.her.walkTo([-4.5, 2.9], { speed: 2.6 });
    void ctx.cam.play('woods', 2.6, ease.soft).then(() => ctx.wait(1.2)).then(() => { if (this.phase === 2 && !this.wood.busy) this.put('tree', -1.45); void this.inHand(2); });
  }

  // ───────────────────────────────────────── 4: the tree

  /** Each stroke wakes one of the four timbers. Then nothing changes, and that is the trick: it is one tree. Its root goes down to the bridge. */
  private async oneTree(s: TagSet): Promise<void> {
    const { ctx, g, p, her } = this;
    p.tree.whole(false);
    if (g.looking === this.look.C && !this.lined) { this.help = true; await ctx.until(() => this.lined || g.looking !== this.look.C); }      // (dropped there before it was the sign)
    if (g.looking !== this.look.C) { if (!ctx.gone) await this.toView('C'); if (g.looking !== this.look.C) await ctx.cam.play('lookC', 1.0); }      // (put there from afar: she has to see it first)
    void p.hush.to(1, 0.8);
    await g.brush('木', { live: true, at: pull([11.5, 7.4, -3.5], 9), size: 1.0, stroke: (n) => { p.tree.awake(n < 3 ? (n + 1) / 4 : 1, n); audio.sfx('creak', { pitch: [4, -5, 2, 0][n], gain: 0.7 }); ctx.cam.shake(0.06, 0.25); } });
    void g.looking?.leave(true);
    await ctx.cutscene(async () => {
      p.tree.grown(0); p.tree.whole(true); p.tree.awake(1);
      audio.hush(1, 0.3); audio.cue('onetree');
      await ctx.wait(0.3);
      void p.hush.to(0, 1.2);
      void ctx.cam.play('main', 3.4, ease.soft); void her.walkTo([BANK[0], BANK[1]], { speed: 3.4 });      // where the river and the tree are behind her when the last leaf comes
      void ctx.tween(1.8, (k) => p.tree.grown(k), ease.inOut);
      await ctx.wait(1.1);
      void s.give('tree', { from: p.tree.heart, seconds: 4.4, reach: 62 });
      p.tree.crown(true);
      await ctx.wait(0.5);
      ctx.reveal.tint(0, 1);
      audio.sfx('grow'); void ctx.tween(1.8, (k) => p.root.grow(k), ease.linear);
      await ctx.wait(1.85);
      p.root.grow(1); for (const f of p.east) f.on = true;
      void ctx.mood.to({ leaves: 1, wind: 0.85 }, 1.2); g.keep('root');
      await this.beat(1.9);
    });
    void ctx.until(() => this.phase === 3).then(() => this.stick());
  }

  // ───────────────────────────────────────── 5: herself

  /** The picture is close to her, and nothing in it but her: only the leaf (and then the place on her chest) can be clicked. */
  private close(): void {
    const { ctx, her } = this; her.stop(); if (Math.hypot(her.pos.x - BANK[0], her.pos.z - BANK[1]) > 0.4) her.place([BANK[0], ground(BANK[0], BANK[1]), BANK[1]], TO_TREE);
    ctx.app.rooted = true; void this.g.fox.sit([BANK[0] - 0.62, 0, BANK[1] - 1.05], { look: her });
  }
  private turning = false;
  /** Her hand is on the leaf: the place on her chest is there before she has turned round. */
  private glows = false;
  /** One leaf is left. It comes down from the tree and takes the one place she cannot reach. */
  private async stick(): Promise<void> {
    const { ctx, g, p, her } = this; if (g.is('stuck')) return;
    await ctx.cutscene(async () => {
      void ctx.mood.to({ windYaw: 24, leaves: 0.7 }, 1.0);      // across the picture: her scarf shall not lie over the leaf on her back
      if (her.walking) await Promise.race([her.walkTo([BANK[0], BANK[1]], { speed: 3.6 }), ctx.wait(1.6)]);
      this.close(); void her.turnTo(TO_TREE);
      void ctx.cam.play('her', 2.0, ease.soft); if (g.has('人')) { g.mark('stuck'); await ctx.wait(1.6); return; }
      const s = g.sheets.add({ at: p.tree.heart, glyph: '人', size: 0.9 }); audio.sfx('flutter');
      her.lookAt(s); await s.fly(this.back, 2.3, { size: 0.36, up: 1.6 }); her.lookAt(null);
      audio.sfx('stick'); s.free(); g.mark('stuck'); void her.play('surprise');
      await ctx.wait(0.45);
    });
    if (g.has('人')) { game.hold('人'); this.whose(); } else await this.dogAfterTail();
  }
  /** There is something on her back. She turns after it, and it turns with her. */
  private async dogAfterTail(): Promise<void> {
    const { ctx, her } = this; if (this.turning) return; this.turning = true; const y = her.yaw;
    audio.sfx('whoosh', { gain: 0.5 });
    await ctx.tween(1.3, (k) => { her.yaw = y + k * Math.PI * 4; }, ease.inOut);
    her.yaw = y; void her.turnTo(TO_TREE); await her.play('stumble'); this.turning = false;
  }
  /** She has it. She turns round, and looks at it, and at us. Whose word is this? */
  private whose(): void {
    const { ctx, g, her } = this; void her.turnTo(TO_US); ctx.after(0.4, () => { void her.play('think'); });
    ctx.after(9, () => { if (this.phase === 3 && !this.self.done) g.show('self', { leaf: '人', to: 'me/me' }); });      // (first she may find out by herself)
  }
  /** She has the leaf and clicks somewhere else: the place on her chest stirs. */
  private glow(): void { this.self.tags[0].flutter(); void this.her.play('think'); audio.sfx('glow'); }

  private async herself(s: TagSet): Promise<void> {
    const { ctx, g, p, her } = this;
    await ctx.cutscene(async () => {
      this.close(); her.relax(); void her.turnTo(TO_US);
      const P = her.pos; void p.ring.play(p.tree.heart, her);
      her.lookAt([P.x - 1.0, P.y + 1.22, P.z + 0.2]); her.scarf.mood = 'shy';      // up, but her hat stays on her head, and the wind does not lay the scarf over her face
      void gain(ctx.reveal, 'skin', [P.x - 0.3, P.y + 0.75, P.z + 0.2], 2.4);
      audio.layers(4, 4); audio.cue('warm'); void s.give('me', { at: [P.x + 0.50, P.y + 1.12, P.z + 1.12] });              // beside her, over the water
      await ctx.wait(1.0);
      her.lookAt(null); void her.play('mitten');                                   // one mitten off: a warm hand
      await ctx.wait(1.2); void g.tell('name.1');
      await this.beat(1.9);
      { const l = s.tags[0]; void l.sheet.growTo(0, 0.7).then(() => { l.gone = true; }); }      // it is her own word now: it goes into her
      void her.play('delight'); void g.fox.do('joy'); magic.leaves([P.x + 0.1, P.y + 1.25, P.z + 0.15], { n: 22, size: 0.62, floor: P.y });
      await this.beat(1.4);
    });
    her.scarf.mood = 'free'; ctx.app.rooted = false; this.put('mile', -0.55); p.beetle.visible = true; audio.cue('solved');      // the only closing chord of the valley: all four are back
    void ctx.mood.to({ windYaw: 80, leaves: 0.35, wind: 0.45 }, 3);
    void ctx.cam.play('play', 2.6, ease.soft); void ctx.until(() => this.phase === 4).then(() => this.off());
  }

  // ───────────────────────────────────────── he, and other small things

  /** The envelope: he turns it over twice and gives it back upside down. The next time he wants to carve what the fox is, turns everything over for the word, and has none. */
  private async meet(): Promise<void> {
    const { ctx, g, small, her } = this, f = g.fox;
    this.calm = true;
    if (this.phase === 4 && !g.is('bigger')) { await this.big(); this.calm = false; return; }
    small.lookAt(her);
    await her.play('bow');
    if (!g.is('envelope')) { g.mark('envelope'); void her.play('give'); await ctx.wait(0.8); audio.sfx('page'); await small.play('letter'); void her.play('think'); await ctx.wait(1); her.relax(); } else if (!g.is('noword')) {
      g.mark('noword'); small.lookAt(f.body); await ctx.wait(0.35); void small.play('point'); await ctx.wait(0.8); void f.do('look');
      await small.play('almost', { speed: 1.2 }); f.settle('innocent'); await small.play('search', { speed: 1.7 }); small.lookAt(her); void small.play('shake'); await ctx.wait(0.8); g.fox.follow();
    } else { const act = this.phase === 4 ? '大' : (['山', '人', 'wave'] as const)[g.num('hello') % 3]; g.mark('hello', g.num('hello') + 1); audio.sfx('say', { who: 'stone' }); await small.play(act); }
    small.lookAt(null);
    this.calm = false;
  }
  private shy = false;
  /** 木 on a very small stone. He makes himself long, he makes himself wide, one red leaf comes out of his moss, and then he has to admit it. */
  private async notHim(): Promise<void> {
    const { ctx, g, small } = this; this.shy = true; audio.sfx('no');
    await small.play('木'); small.settle('plug'); await ctx.tween(0.9, (k) => { small.strain = 0.8 * Math.sin(k * Math.PI); }, ease.linear); small.settle('stand');
    const q = small.pos; audio.sfx('pop'); magic.leaves([q.x + 0.05, q.y + 0.62, q.z], { n: 3, size: 0.42, floor: q.y }); void small.play('proud'); await ctx.wait(0.9); void small.play('shake'); await ctx.wait(0.5);
    this.shy = false; ctx.after(0.9, () => { if (this.phase === 2 && g.looking === this.look.C && !this.wood.done && !game.held()) game.hold('木'); });
  }
  private async notMe(): Promise<void> {
    const { ctx, small } = this; if (this.shy) return; this.shy = true;
    audio.sfx('say', { who: 'stone', pitch: 5 }); void small.play('surprise'); await ctx.wait(0.8); await small.play('山'); await ctx.wait(0.15); void small.play('shake'); small.lookAt([SUMMIT[0] * 0.2 - 9, 14, -60]); await ctx.wait(1.4); small.lookAt(null); this.shy = false;
  }
  private async wetBoot(): Promise<void> {
    const { ctx, p, her } = this;
    await her.turnTo([0, 7.2]);
    void her.play('peek'); await ctx.wait(0.6); audio.sfx('plip'); p.drops.at([-1.0, WATER, 7.2], { strength: 0.35, spread: 0.5, size: 0.7 }); await ctx.wait(0.7);
    void her.play('surprise'); her.scarf.mood = 'up'; await ctx.wait(0.8); her.scarf.mood = 'free'; await her.play('shake');
  }

  /** Rubble, and from one place it is his own sign. He is there already, of course, on top of it, and very proud. */
  private async secret(at: V3): Promise<void> {
    const { ctx, g, small } = this;
    g.saw('石', 'look.S');
    if (g.is('stone')) { void small.play('proud'); return; }
    const y = ground(at[0], at[2]), top = secretAt(0.34, 0.185, y);
    small.relax(); small.lookAt(null); small.place([top[0], top[1] + 0.14, top[2]], SECRET.yaw); small.settle('proud');
    await ctx.wait(1.5);
    audio.sfx('say', { who: 'stone', pitch: 2 }); void small.play('pat'); await ctx.wait(1.1);        // this. Me
    g.mark('stone'); magic.sparkle([at[0], at[1] + 0.5, at[2]], { size: 1.5, n: 9 });
    g.confirm('石', 'dolmen', { at: [at[0], at[1] + 0.4, at[2]] });
    g.take('石', [at[0], at[1], at[2]]);
    await ctx.wait(0.8); void small.play('joy'); await ctx.wait(0.5); g.keep('dolmen');
  }

  // ───────────────────────────────────────── 6: over there

  // Beside her, while she walks: nobody stops her, no lens comes close ("I wanted to the gate, now a stone counts for me. I did not ask for it"). Whoever clicks one of them gets all of it.

  /** The way is open. She walks a little faster, and somebody is at the gate before her. */
  private async off(): Promise<void> {
    const { ctx, g, her } = this;
    void g.fox.sit([16.25, 2, -5.0], { look: her, speed: 5.4 }); await ctx.wait(1.6); if (this.phase === 4 && !g.is('late')) { g.mark('late'); void g.tell('fox.meet', { hold: 3 }); }
  }
  /** Here there is something to see: she does not run past it, she walks and looks. */
  stroll(on: boolean): void { const m = this.her.mo; if (!this.her.walking || this.phase < 4) return; if (on && m.walkSpeed > 3.3) { m.walkSpeed = 3.3; this.her.running = false; } else if (!on && m.walkSpeed < 4.4) m.walkSpeed = 4.4; }
  /** Something white and folded by the water. It has seen her, too. */
  async heron(): Promise<void> {
    const { ctx, g, p, her } = this; if (g.is('heron') || this.phase < 4) return; g.mark('heron');
    her.lookAt(p.heron); p.heron.up = 1; audio.sfx('wings', { gain: 0.4 }); await ctx.wait(0.8);
    this.flies(); her.scarf.mood = 'up'; await ctx.wait(1.5); her.scarf.mood = 'free'; her.lookAt(null);
  }
  private flies(): void { const { p } = this, [x, , z] = AT.heron; p.heron.fly(); audio.sfx('wings'); magic.feathers([x, ground(x, z) + 0.9, z], { n: 3 }); }
  /** She clicks it: she runs, and is nearly there. */
  private async run(): Promise<void> {
    const { ctx, g, p, her } = this; if (g.is('heron')) return; g.mark('heron');
    her.lookAt(p.heron); her.running = true; await her.walkTo([AT.heron[0] - 0.2, AT.heron[2] + 1.15], { face: p.heron, speed: 4.4 }); her.running = false;
    void her.play('reach'); await ctx.wait(0.4); p.heron.up = 1; audio.sfx('wings', { gain: 0.4 }); await ctx.wait(0.9);
    this.flies(); her.scarf.mood = 'up'; await ctx.wait(1.2); her.scarf.mood = 'sad'; void her.play('sad'); await ctx.wait(1.0); her.relax(); her.scarf.mood = 'free'; her.lookAt(null);
  }
  /** A small word beside a thing: what it is, and gone again. */
  private word(c: string, at: V3): void { const m = game.lex.lookup(c)?.meaning; if (m) game.ui.label({ at, kanji: c, meaning: m, seconds: 1.9 }); }
  /** She has passed three stones with one, two and three pebbles. He says them again as she goes by, a pebble and a word each, and then the word he never let go of, and throws her its leaf. */
  async farewell(): Promise<void> {
    const { ctx, g, small, her } = this; if (g.is('big') || this.phase < 4) return; g.mark('big'); const [mx, , mz] = AT.mile3, y = ground(mx, mz);
    const news = [...'一二三'].filter((c) => !g.knows(c)); for (const [i, c] of [...'一二三'].entries()) { g.mark(`mile${i + 1}`); g.confirm(c, 'mile', { quiet: true }); } g.confirm('大', 'small', { quiet: true });      // (known before anything is shown: she may be through the gate sooner)
    small.lookAt(her);
    for (const [i, c] of [...'一二三'].entries()) { if (!news.includes(c)) continue; this.hop(i); this.word(c, [mx + [-1.5, 0, 1.5][i], y + [1.55, 2.25, 1.55][i], mz]); await ctx.wait(0.62); }
    small.lookAt(null); small.side = -1; void small.play('大', { times: 2 }); audio.sfx('say', { who: 'stone', pitch: -4 }); await ctx.wait(0.5);
    void this.carveBig(); if (!g.has('大')) g.take('大', [mx, y + 1.5, mz]);
  }
  private hop(i: number): void { const { ctx } = this, m = this.p.three[i], y = m.position.y; audio.sfx('pebble', { pitch: i * 4 }); void ctx.tween(0.34, (k) => { m.position.y = y + Math.sin(k * Math.PI) * 0.34; m.rotation.y = k * 3 + i; }, (k) => k).then(() => { m.position.y = y; }); }
  private carveBig(): Promise<unknown> { const [x, , z] = STAMP.dai, at: V3 = [x, ground(x, z) + 0.01, z]; magic.dust([x, at[1] + 0.02, z], 'ground', { n: 7, size: 0.24 }); return this.g.signs.stamp('大', at, { size: 1.0, where: 'small' }); }
  /** She clicks him: close by, three pebbles that wait for her finger, and then both arms. */
  private async big(): Promise<void> {
    const { ctx, g, small, her } = this, first = !g.is('big'); g.mark('big'); g.mark('bigger');
    small.lookAt(null); small.side = -1;
    await ctx.cutscene(async () => {
      const seat: [number, number] = [12.15, 4.9]; if (Math.hypot(her.pos.x - seat[0], her.pos.z - seat[1]) > 0.5) void her.walkTo(seat, { speed: 2.8 }).then(() => her.turnTo([AT.mile3[0], AT.mile3[2]]));      // beside him, not behind his stone
      her.lookAt(small); void ctx.cam.play('big', 1.4);
      await ctx.wait(1.0); if (first) await this.count();
      void small.play('大', { times: 3 }); audio.sfx('say', { who: 'stone', pitch: -4 });
      await ctx.wait(0.7); await this.carveBig();
      void her.turnTo([STAMP.dai[0], STAMP.dai[2]]); void g.tell('s11.big');
      await ctx.wait(0.7); if (g.knows('大')) this.word('大', [STAMP.dai[0], ground(STAMP.dai[0], STAMP.dai[2]) + 0.56, STAMP.dai[2]]); else g.confirm('大', 'small', { at: [STAMP.dai[0], ground(STAMP.dai[0], STAMP.dai[2]) + 0.56, STAMP.dai[2]] });
      await ctx.wait(1.2); her.lookAt(null); void ctx.cam.play('play', 1.6);
    });
    for (const [i, c] of [...'一二三'].entries()) if (!g.knows(c)) { g.mark(`mile${i + 1}`); g.confirm(c, 'mile', { quiet: true }); } if (!g.knows('大')) g.confirm('大', 'small', { quiet: true }); // (skipped)
    if (!g.has('大')) g.take('大', [STAMP.dai[0], ground(STAMP.dai[0], STAMP.dai[2]) + 0.2, STAMP.dai[2]]);
  }
  /** She has passed three stones with one, two and three pebbles, and knows what is on them. Nobody has told her that she is right: the last three pebbles do. The first one hops by itself, the next two
   *  tremble and wait for her: one touch, one hop, one word. Whoever does not touch anything is not kept waiting for long. */
  private async count(): Promise<void> {
    const { ctx, g } = this; let first = true;
    for (const [i, c] of [...'一二三'].entries()) {
      if (g.knows(c)) continue; const m = this.p.three[i]; if (!first) await this.touched(m, 2.4); first = false;
      g.mark(`mile${i + 1}`); const y = m.position.y; this.hop(i);
      g.confirm(c, 'mile', { at: [AT.mile3[0] + [-1.55, -0.05, 1.3][i], y + [1.35, -0.5, 1.35][i], AT.mile3[2] + 0.6] /* round him: he, his stone and the pebbles stay in view */ }); await ctx.wait(0.62);
    }
  }
  /** It trembles until she clicks (anywhere: her feet and her hands wait just now), or until `most` seconds are over. */
  private async touched(m: Mesh, most: number): Promise<void> {
    const { ctx } = this, x = m.position.x; let t = 0; const n = ctx.app.input.presses;
    const off = ctx.onUpdate((dt) => { t += dt; m.position.x = x + 0.018 * Math.sin(t * 34) * Math.max(0, Math.sin(t * 5.2)); m.rotation.z = 0.16 * Math.sin(t * 27) * Math.max(0, Math.sin(t * 5.2)); });
    await ctx.until(() => ctx.app.input.presses > n || t > most); off(); m.position.x = x; m.rotation.z = 0;
  }
}
const v = new Vector3();
void CH;
/** Where he is while each of them is still to do. */
const SEAT_OF = ['rock', 'notch', 'tree', 'pool', 'mile'] as const, SEAT_YAW = [0.25, 0.02, -1.45, 0.3, -0.55] as const;
/** Where the sign 山 lies over the mountain, `d` metres in front of eye A. */
function fitA(d: number): V3 { const k = d / 200; return [-10.5 - 0.7 * k, 1.45 + 15.15 * k, 6 - 200 * k]; }
