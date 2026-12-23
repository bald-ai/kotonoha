/**
 * What the things do once they are out of the water. They look about, go for a walk, and every one of them has a wish or two: a cat wants the
 * fish, a crab wants the nose, a pig is worried about the lid. When a wish stands close by it comes true, with one of six shared actions.
 * A bank holds eight. The one that has been out longest gets soggy, bows and slides back in.
 */
import { Vector3 } from 'three';
import { audio } from '../../audio/index.ts';
import type { Actor } from '../../core/actor';
import { ease } from '../../core/ease';
import type { Interactable } from '../../core/interact';
import type { SceneCtx } from '../../core/scene';
import { rng, type V3 } from '../../kit/geo';
import { ECHO, type EchoResult } from '../../lang/echo';
import type { Drops } from './fx';
import type { Act } from './moves';
import { MODELS, type ModelId } from './models';
import { Thing } from './thing';
import type { PoolWater } from './water';
import { WAYS, type Tag } from './words';

const v = new Vector3(), R = rng(2026);
const kanaOf = new Map<string, string>(); for (const e of ECHO) for (const r of e.results) if (!kanaOf.has(r.id)) kanaOf.set(r.id, e.kana);

export type Where = 'hand' | 'bank' | 'pool' | 'air' | 'worn' | 'gone';
let count = 0;
/** From the neck of the courier to the crown of her head, metres. */
const CROWN = 0.36;
/** One thing that is out of the water. */
export class Live {
  where: Where = 'hand';
  /** Who wears it or carries it. */
  on: Live | Actor | null = null;
  /** In the middle of something. */
  busy = true;
  next = 0; born = 0; n = ++count;
  readonly met = new Set<Live>();
  item: Interactable | null = null;
  /** What happens when nobody wears it any more. */ off: (() => void) | null = null;
  angle = 0; lane = 0.6;
  constructor(readonly thing: Thing, readonly id: string, readonly kana: string, readonly tags: readonly Tag[]) {}
  is(q: string): boolean { return q[0] === '#' ? this.tags.includes(q.slice(1) as Tag) : this.id === q; }
}

type Wish = 'chase' | 'eat' | 'wear' | 'ride' | 'hold' | 'startle' | 'bow' | 'open' | 'sneeze' | 'ghost' | 'share' | 'offer' | 'sit';
/** who, what it wants, what happens. The first that fits is taken. */
const WISHES: readonly (readonly [string, string, Wish])[] = [
  ['nose', '#flower', 'sneeze'], ['crab', 'nose', 'startle'], ['cat', '#fish', 'chase'], ['dog', 'cat', 'chase'], ['fox', 'rabbit', 'chase'], ['cat', 'box', 'sit'], ['key', 'box', 'open'], ['pig', 'lid', 'wear'],
  ['umbrella', 'ghost', 'ghost'], ['bird', 'spider', 'eat'], ['chick', 'spider', 'eat'], ['rabbit', 'crocodile', 'ride'], ['deer', 'origami', 'eat'], ['deer', 'god', 'bow'], ['monkey', 'persimmon', 'eat'], ['monkey', '#hat', 'wear'], ['monkey', 'hair', 'wear'],
  ['octopus', 'kite', 'hold'], ['chopsticks', '#food', 'share'], ['ogre', 'candy', 'eat'], ['god', '#food', 'offer'], ['god', 'strawhat', 'wear'], ['god', '#big', 'bow'], ['crab', '#small', 'startle'], ['ogre', '#small', 'startle'], ['ghost', '#small', 'startle'],
  ['cat', 'bird', 'chase'], ['dog', '#fish', 'eat'], ['squirrel', 'chestnut', 'eat'], ['tanuki', '#food', 'eat'], ['bear', '#food', 'eat'], ['pig', '#food', 'eat'], ['elephant', '#food', 'eat'], ['#bird', '#food', 'eat'], ['deer', '#flower', 'eat'], ['cow', '#flower', 'eat'], ['horse', '#food', 'eat'],
  ['frog', '#bug', 'eat'], ['#small', '#big', 'ride'], ['fox', '#bird', 'chase'], ['#bird', '#big', 'ride'], ['rabbit', '#food', 'eat'],
];
/** What they do when nobody watches. */
const HABITS: Readonly<Record<string, readonly (Act | 'sit' | 'lie' | 'go')[]>> = {
  cat: ['sit', 'stretch', 'look', 'lie', 'go'], dog: ['shake', 'cheer', 'go', 'sit', 'sniff'], fox: ['look', 'go', 'sniff', 'sit'], tanuki: ['dance', 'sit', 'go', 'proud'], rabbit: ['go', 'jump', 'look', 'go'], deer: ['bow', 'look', 'go'], pig: ['sniff', 'go', 'lie'], bear: ['sniff', 'sit', 'stamp'], cow: ['look', 'eat', 'lie'], horse: ['proud', 'go', 'nod'], monkey: ['look', 'cheer', 'go', 'dance'], elephant: ['cheer', 'look', 'go'],
  crab: ['go', 'dance', 'go', 'cheer'], turtle: ['go', 'go', 'look'], octopus: ['dance', 'cheer', 'go'], frog: ['jump', 'go', 'proud'], bird: ['sniff', 'go', 'eat', 'look'], chick: ['go', 'eat', 'jump'], bullfinch: ['proud', 'look', 'jump'], crane: ['bow', 'dance', 'go'], owl: ['no', 'look', 'nod'], god: ['bow', 'look', 'proud'], nose: ['sniff', 'go', 'sniff'], ogre: ['stamp', 'look', 'go', 'proud'], chopsticks: ['go', 'dance', 'bow'], candy: ['jump', 'spin'], hair: ['wobble', 'jump'],
};

export interface BankOptions {
  /** Where things stand. */ spots: readonly V3[];
  /** Water they came from. */ water: PoolWater;
  /** Radius of the stone rim. */ rim: number;
  ground: (x: number, z: number) => number;
  /** Places birds like: high things. */ perches?: readonly V3[];
  drops: Drops;
  size: number;
  /** Persons who can wear something. The nearest one gets it. */ heads?: () => readonly Actor[];
  /** Somebody tapped a thing. */ tapped?: (l: Live) => void;
  most?: number;
}
type Seat = (out: Vector3) => void;

export class Bank {
  readonly list: Live[] = [];
  private t = 0; private think = 0;
  constructor(readonly ctx: SceneCtx, readonly o: BankOptions) { ctx.onUpdate((dt) => this.update(dt)); }

  /** Makes the thing, folded up and white, still under the water. */
  make(model: ModelId, id: string, kana: string): Live {
    const t = new Thing(MODELS[model], this.o.size), l = new Live(t, id, kana, WAYS[id]?.tags ?? []); t.unfolded = 0; t.fx.uFx.value.x = 0; t.fx.uFx.value.y = 1; l.born = this.t;
    this.ctx.actor(t, [this.o.water.at[0], -50, this.o.water.at[2]]); t.nav = null; this.list.push(l);
    l.item = this.ctx.interact({ id: `thing:${l.n}`, at: t, lift: t.h * this.o.size * 0.5, r: Math.max(0.2, t.h * this.o.size * 0.5), remote: true, priority: 0.12, when: () => l.where !== 'hand' && l.where !== 'gone', use: () => this.o.tapped?.(l) });
    return l;
  }
  has(id: string): Live | undefined { return this.list.find((l) => l.id === id && l.where !== 'gone'); }
  at(where: Where): Live[] { return this.list.filter((l) => l.where === where); }
  /** The free place that is furthest from everybody. */
  spot(near?: V3): V3 {
    let best = this.o.spots[0], bd = -1e9;
    for (const s of this.o.spots) { let d = 9; for (const l of this.list) if (l.where === 'bank' && l.thing) d = Math.min(d, Math.hypot(l.thing.pos.x - s[0], l.thing.pos.z - s[2])); const p = this.ctx.player.pos; d = Math.min(d, Math.hypot(p.x - s[0], p.z - s[2]) * 0.9); const k = Math.min(d, 1.6) * 3 - (near ? Math.hypot(near[0] - s[0], near[2] - s[2]) * 0.35 : 0) + R() * 0.4; if (k > bd) { bd = k; best = s; } }
    return [best[0] + R.bell() * 0.12, 0, best[2] + R.bell() * 0.1];
  }
  /** Through the air to a point, in a bow. Lands with a little squash. */
  async hop(l: Live, to: V3, o: { high?: number; seconds?: number; spin?: number; rate?: () => number } = {}): Promise<void> {
    const t = l.thing; t.follow = null; t.water = null; t.ground = null; t.pose = 'stand'; const a = t.pos.clone(), d = Math.hypot(to[0] - a.x, to[2] - a.z), y = to[1], high = o.high ?? 0.12 * this.o.size + d * 0.10, yaw0 = t.yaw, yaw1 = o.spin ? yaw0 + o.spin : Math.atan2(to[0] - a.x, to[2] - a.z) * 0.8;
    const turn = o.spin ? yaw1 - yaw0 : Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0)); t.poke(0.2);
    await this.ctx.tween((o.seconds ?? 0.42 + d * 0.05) / (o.rate?.() ?? 1), (k) => { t.pos.set(a.x + (to[0] - a.x) * k, a.y + (y - a.y) * k + 4 * high * k * (1 - k), a.z + (to[2] - a.z) * k); t.yaw = yaw0 + turn * k; }, ease.linear);
    t.poke(-0.30);
  }
  /** Out of the Hand and on to the bank. */
  async land(l: Live, at?: V3, rate?: () => number): Promise<void> {
    const s = at ?? this.spot([l.thing.pos.x, 0, l.thing.pos.z]), y = this.o.ground(s[0], s[2]);
    await this.hop(l, [s[0], y, s[2]], { rate }); l.where = 'bank'; l.thing.ground = this.o.ground; audio.sfx('step', { on: 'grass', gain: 0.8 }); this.o.drops.drip(s[0], y + 0.2, s[2], 0.4, y, 5, 0.3);
    void l.thing.turnTo(l.thing.model.pose ?? 0.4); this.free(l, 0.8 + R() * 1.5); this.tidy();
  }
  /** Stands there already. */
  put(l: Live, s: V3): void { const t = l.thing; t.follow = null; t.water = null; t.pos.set(s[0], this.o.ground(s[0], s[2]), s[2]); t.ground = this.o.ground; t.yaw = t.model.pose ?? 0.4; l.where = 'bank'; this.free(l, 1 + R() * 4); }
  private free(l: Live, after = 1.5): void { l.busy = false; l.next = this.t + after; }
  /** Never more than eight: the oldest goes home. */
  tidy(): void { const most = this.o.most ?? 8, here = this.list.filter((l) => l.where !== 'gone' && l.where !== 'hand'); for (let i = 0; i < here.length - most; i++) if (!here[i].busy) void this.home(here[i]); }
  /** Soggy, a bow, and back into the water. */
  async home(l: Live, o: { quick?: boolean } = {}): Promise<void> {
    if (l.where === 'gone') return; const t = l.thing, p = this.o.water, was = l.where; l.busy = true; l.off?.(); l.off = null; for (const x of this.list) if (x.on === l || x.on === t) { x.on = null; void this.home(x, { quick: true }); }
    t.act = null; t.stop();
    if (was === 'pool') { l.where = 'gone'; const y0 = t.water ?? p.at[1]; p.ring(t.pos.x, t.pos.z, 1); audio.sfx('sink', { gain: 0.6 }); await this.ctx.tween(1.0, (k) => { t.water = y0 - k * k * t.h * this.o.size * 1.15; }, ease.linear); this.remove(l); return; }
    l.where = 'gone';
    if (!o.quick) { t.pose = 'soggy'; await this.ctx.wait(0.8); await t.do('bow'); }
    const a = Math.atan2(t.pos.z - p.at[2], t.pos.x - p.at[0]), k = p.r * 0.45, to: V3 = [p.at[0] + Math.cos(a) * k, p.at[1], p.at[2] + Math.sin(a) * k];
    await this.hop(l, to, { high: 0.7 * this.o.size, seconds: 0.55 }); this.plunge(to[0], to[2], t.h * this.o.size); this.remove(l);
  }
  /** Something falls into the water. */
  plunge(x: number, z: number, k: number): void { const p = this.o.water; p.ring(x, z, 1.2); this.o.drops.splash(x, p.at[1], z, Math.min(2.4, 0.4 + k * 0.6), 18); audio.sfx('splash', { gain: Math.min(1, 0.35 + k * 0.3), pitch: k > 1.5 ? -7 : 3 }); }
  remove(l: Live): void { l.off?.(); l.off = null; l.where = 'gone'; const i = this.list.indexOf(l); if (i >= 0) this.list.splice(i, 1); if (l.item) this.ctx.items.remove(l.item); this.ctx.dismiss(l.thing); (l.thing.body.mesh.material as { dispose(): void }).dispose(); }
  clear(): void { for (const l of this.list.slice()) if (l.where !== 'hand') this.remove(l); }

  // ─────────────────────────────────────────── on somebody's head, on somebody's back
  /** Top of a head, a back, the tip of an arm: where something sits on a thing or a person. */
  private seat(who: Live | Actor, what: 'head' | 'back' | 'above', wig = 0): Seat {
    if (wig && !(who instanceof Live)) { const b = who.puppets[0], i = (b.rig.names as readonly string[]).indexOf('head'), at: V3 = [b.rig.rest[i * 3], b.rig.rest[i * 3 + 1] + CROWN - 0.56 * wig, b.rig.rest[i * 3 + 2]]; return (out) => { b.point('head', at, out); }; }
    if (who instanceof Live) {
      const t = who.thing, r = t.body.rig, j = what === 'head' && t.has('head') ? 'head' : 'body', i = r.id[j], z = what === 'back' ? -0.05 : r.rest[i * 3 + 2] + (j === 'head' ? 0.08 * t.tall : 0), y = what === 'back' ? (t.has('fl') ? 0.74 * Math.min(t.tall, 1.1) : 0.92 * t.tall) : t.tall * 0.95;
      return (out) => { t.body.place({ x: t.pos.x, y: t.pos.y + t.air, z: t.pos.z }, t.yaw, t.scale); t.body.point(j, [0, y, z], out); if (what === 'above') { out.y += 1.0 * this.o.size + Math.sin(this.t * 1.7) * 0.06; out.x += Math.sin(this.t * 0.9) * 0.12; } };
    }
    const a = who, b = a.puppets[0], names = b?.rig.names as readonly string[] | undefined, j = names?.includes('hat') ? 'hat' : names?.includes('head') ? 'head' : null;
    if (!b || !j) return (out) => { out.copy(a.pos); out.y += a.eyeLevel + 0.2; };
    const i = b.rig.id[j], top: V3 = [b.rig.rest[i * 3], b.rig.rest[i * 3 + 1] + 0.05, b.rig.rest[i * 3 + 2]];
    return (out) => { b.point(j, top, out); };
  }
  /** Flies on to a head and stays there. A second hat sits on the first one. */
  async wear(l: Live, who: Live | Actor, what: 'head' | 'back' | 'above' = 'head', rate?: () => number): Promise<void> {
    const hatted = !(who instanceof Live) && l.is('hair') ? (who as Actor & { wearing?: (h: 'back' | 'hat') => unknown }) : null, wig = hatted?.wearing ? l.thing.scale : 0; if (wig) { hatted!.wearing!('back'); l.off = () => hatted!.wearing!('hat'); }
    const seat = this.seat(who, what, wig), t = l.thing, before = this.list.filter((x) => x.on === who && x !== l && x.where === 'worn'), under = before.length ? before.reduce((s, x) => s + x.thing.h * this.o.size * 0.35, 0) : 0; l.busy = true;
    for (let i = 0; i < before.length - 1; i++) void this.home(before[i], { quick: true });
    seat(v); const a = t.pos.clone(); t.follow = null; t.ground = null; t.water = null; t.poke(0.25); let k0 = 0;
    await this.ctx.tween(0.55 / (rate?.() ?? 1), (k) => { seat(v); k0 = k; t.pos.set(a.x + (v.x - a.x) * k, a.y + (v.y + under - a.y) * k + 4 * 0.45 * this.o.size * k * (1 - k), a.z + (v.z - a.z) * k); t.yaw = (1 - k) * 9; }, ease.linear); void k0;
    if (l.where === 'gone') return;
    l.on = who; l.where = what === 'above' ? 'air' : 'worn'; t.pose = what === 'above' ? 'air' : 'worn'; t.poke(-0.35); audio.sfx('pof', { gain: 0.5 });
    const src = who instanceof Live ? who.thing : who; t.follow = (x) => { seat(x.pos); x.pos.y += under; x.yaw = src.yaw + (what === 'back' ? 0 : 0); }; l.busy = false; l.next = this.t + 5;
    if (who instanceof Live) { who.thing.poke(-0.2); void who.thing.do(what === 'back' ? 'look' : 'proud'); }
  }

  // ─────────────────────────────────────────── wishes
  private wish(a: Live): readonly [Live, Wish] | null {
    for (const [x, y, act] of WISHES) { if (!a.is(x)) continue; for (const b of this.list) { if (b === a || !b.is(y) || a.met.has(b) || b.where === 'gone' || b.where === 'hand' || (b.busy && b.where === 'bank') || b.where === 'worn' || (b.where === 'pool' && act !== 'eat' && act !== 'ride' && act !== 'chase')) continue; if (b.is('#big') && a.is('#big')) continue; const d = Math.hypot(a.thing.pos.x - b.thing.pos.x, a.thing.pos.z - b.thing.pos.z); if (d < 6 * this.o.size) return [b, act]; } }
    return null;
  }
  /** Walks up to it, stops a hand's breadth away and looks at it. */
  private async go(a: Live, b: Live, gap = 0.12): Promise<void> { const t = a.thing, q = b.thing, d = (t.h * 0.42 + q.h * 0.42 + gap) * this.o.size; t.pose = 'stand'; await t.walkTo([q.pos.x, q.pos.y, q.pos.z], { free: true, near: d, speed: t.speed * 1.4 }); await t.turnTo(q); }
  private async meet(a: Live, b: Live, act: Wish): Promise<void> {
    const c = this.ctx, A = a.thing, B = b.thing, size = this.o.size; a.met.add(b); b.met.add(a); a.busy = true; const pool = b.where === 'pool'; if (!pool) b.busy = true;
    try {
      A.lookAt(B); void A.do('startle'); await c.wait(0.55); if (this.lost(a, b)) return;
      if (pool && act !== 'ride') { // it swims away in time, always
        const p = this.o.water, n = Math.atan2(B.pos.z - p.at[2], B.pos.x - p.at[0]), rr = this.o.rim + A.h * 0.4 * size; await A.walkTo([p.at[0] + Math.cos(n) * rr, A.pos.y, p.at[2] + Math.sin(n) * rr], { free: true, speed: A.speed * 1.5 }); await A.turnTo([p.at[0], p.at[2]]); await A.do('peek'); if (this.lost(a, b)) return; this.o.drops.splash(A.pos.x, p.at[1], A.pos.z - 0.2, 0.7, 14); audio.sfx('slap'); void A.do('startle'); await A.do('shake'); return;
      }
      switch (act) {
        case 'chase': {
          const p = this.o.water, r = this.o.rim + 0.55 * size, a0 = Math.atan2(B.pos.z - p.at[2], B.pos.x - p.at[0]), dir = R() < 0.5 ? 1 : -1; A.pose = B.pose = 'stand'; void B.do('startle'); A.happy = 1; await c.wait(0.3);
          const lap = async (t: Thing, from: number, speed: number, late: number) => { await c.wait(late); for (let i = 1; i <= 7; i++) { const q = from + dir * i * 0.85; await t.walkTo([p.at[0] + Math.cos(q) * r * 1.12, 0, p.at[2] + Math.sin(q) * r * 0.95], { free: true, speed }); } };
          await Promise.all([lap(B, a0, Math.max(2.2, B.speed * 2.2) * Math.sqrt(size), 0), lap(A, a0 - dir * 0.7, Math.max(2.35, A.speed * 2.3) * Math.sqrt(size), 0.18)]); if (this.lost(a, b)) return;
          A.pose = B.pose = 'lie'; audio.sfx('breathe', { gain: 0.6 }); await c.wait(3.6); A.pose = B.pose = 'stand'; void A.do('stretch'); break;
        }
        case 'eat': case 'share': case 'offer': {
          await this.go(a, b); if (this.lost(a, b)) return;
          if (act === 'offer') { await A.do('bow'); audio.sfx('rin'); void A.do('proud'); }
          B.pose = 'stand'; const s0 = B.scale; const bites = A.do('eat'); for (let i = 1; i <= 3; i++) { await c.wait(0.38); audio.sfx('snip', { pitch: i * 2, gain: 0.5 }); B.scale = s0 * (1 - i * 0.24); B.poke(-0.3); } await bites; audio.sfx('pop'); this.remove(b); A.happy = 1; A.poke(0.25); if (a.id === 'ogre') { A.pose = 'sit'; for (let i = 0; i < 4; i++) { this.o.drops.drip(A.pos.x, A.pos.y + A.h * size * 0.8, A.pos.z + 0.15, 0.5, A.pos.y, 4, 0.5); await c.wait(0.5); } A.pose = 'stand'; } else await A.do('cheer'); break;
        }
        case 'wear': await this.go(a, b, 0.05); if (this.lost(a, b)) return; await A.do('bow'); await this.wear(b, a); await A.do('proud'); break;
        case 'ride': { const s = a.thing, big = b; if (!pool) { await this.go(a, b, 0.05); if (this.lost(a, b)) return; } await this.wear(a, big, 'back'); void s.do('cheer'); if (!pool) { b.busy = false; } break; }
        case 'hold': await this.go(a, b, 0.6); if (this.lost(a, b)) return; await this.wear(b, a, 'above'); void A.do('cheer'); break;
        case 'startle': { await this.go(a, b, 0.0); if (this.lost(a, b)) return; await A.do('jump'); audio.sfx(b.id === 'nose' ? 'honk' : 'boing', { pitch: 4 }); void B.do('startle'); const q = Math.atan2(B.pos.x - A.pos.x, B.pos.z - A.pos.z), to = this.floor(B.pos.x + Math.sin(q) * 0.6 * size, B.pos.z + Math.cos(q) * 0.45 * size); if (!this.wet(to)) { await this.hop(b, to, { seconds: 0.4 }); B.ground = this.o.ground; } break; }
        case 'sit': await this.go(a, b, -0.05); if (this.lost(a, b)) return; await this.wear(a, b, 'above'); A.follow = (t) => { this.seat(b, 'head')(t.pos); t.pos.y -= t.h * size * 0.42; }; a.where = 'worn'; A.pose = 'sit'; break;
        case 'bow': await this.go(a, b, 0.25); if (this.lost(a, b)) return; await A.do('bow'); await B.turnTo(A); await B.do('bow'); await A.do('bow'); void B.do('bow'); break;
        case 'open': await this.go(a, b, 0.0); if (this.lost(a, b)) return; await A.do('bow'); audio.sfx('bolt', { pitch: 12, gain: 0.6 }); await B.do('wobble'); void B.do('jump'); audio.sfx('sparkle'); this.o.drops.splash(B.pos.x, B.pos.y + B.h * size, B.pos.z, 0.5, 16); await A.do('cheer'); break;
        case 'sneeze': await this.go(a, b, 0.05); if (this.lost(a, b)) return; await A.do('sniff'); audio.sfx('sneeze', { pitch: 3 }); const s = A.do('sneeze'); await c.wait(0.7); this.blow([A.pos.x, A.pos.z], 1.3); await s; break;
        case 'ghost': { await this.go(b, a, 0.1); if (this.lost(a, b)) return; void B.do('startle'); audio.sfx('boing'); A.wake = 1; await A.do('spin'); this.remove(b); A.happy = 1; await A.do('cheer'); break; }
      }
    } finally { if (this.list.includes(a)) { A.lookAt(null); if (a.where === 'bank') this.free(a, 2 + R() * 3); else a.busy = false; } if (this.list.includes(b) && b.where === 'bank') this.free(b, 1.5 + R() * 3); }
  }
  private lost(a: Live, b: Live): boolean { return a.where === 'gone' || b.where === 'gone' || !this.list.includes(a) || !this.list.includes(b); }
  private floor(x: number, z: number): V3 { return [x, this.o.ground(x, z), z]; }
  private wet(p: V3): boolean { const q = this.o.water; return Math.hypot(p[0] - q.at[0], p[2] - q.at[2]) < this.o.rim + 0.1 * this.o.size; }
  /** Wind or a sneeze: everything light goes tumbling. */
  blow(from: readonly [number, number], k = 1): void { for (const l of this.list) if (l.where === 'bank' && l.is('#light')) { const t = l.thing, dx = t.pos.x - from[0], dz = t.pos.z - from[1], d = Math.hypot(dx, dz) || 1, to = this.floor(t.pos.x + (dx / d) * k, t.pos.z + (dz / d) * k * 0.6); if (this.wet(to)) continue; l.busy = true; void this.hop(l, to, { spin: 8, high: 0.5, seconds: 0.8 }).then(() => { t.ground = this.o.ground; this.free(l); }); } }
  /** Everybody does the same: thank you, goodbye, good night. */
  all(act: Act): void { for (const l of this.list) if (l.where !== 'gone' && l.where !== 'hand' && !l.thing.act) void this.ctx.wait(R() * 0.35).then(() => l.thing.do(act)); }
  poses(p: 'lie' | 'sit' | 'stand'): void { for (const l of this.list) if (l.where === 'bank' && !l.busy) l.thing.pose = p; }

  // ─────────────────────────────────────────── every frame
  private update(dt: number): void {
    this.t += dt; const p = this.o.water;
    for (const l of this.list) if (l.where === 'pool' && !l.thing.follow) this.swim(l, dt, p);
    this.think -= dt; if (this.think > 0) return; this.think = 0.35;
    for (const l of this.list) {
      if (l.where === 'pool' && !l.busy && this.t - l.born > 26 * Math.sqrt(this.o.size)) { void this.home(l); continue; }
      if (l.where !== 'bank' || l.busy || this.t < l.next) continue;
      const m = this.wish(l); if (m) { void this.meet(l, m[0], m[1]); return; }
      this.idea(l);
    }
  }
  private idea(l: Live): void {
    const t = l.thing, h = HABITS[l.id] ?? ['look', 'wobble', 'jump', 'go'], x = h[Math.floor(R() * h.length)]; l.next = this.t + 2.6 + R() * 4;
    if (x === 'sit' || x === 'lie') { t.pose = x; l.next += 2; return; }
    if (t.pose === 'sit' || t.pose === 'lie') { t.pose = 'stand'; if (R() < 0.5) void t.do('stretch'); return; }
    if (x !== 'go') { void t.do(x); return; }
    if (t.gaitKind === 'still') { void t.do('wobble'); return; }
    // a few steps, never through the water
    for (let i = 0; i < 5; i++) { const s = this.o.spots[Math.floor(R() * this.o.spots.length)], q: V3 = [t.pos.x + (s[0] - t.pos.x) * (0.35 + R() * 0.4), 0, t.pos.z + (s[2] - t.pos.z) * (0.35 + R() * 0.4)]; if (this.wet(q) || this.through(t.pos.x, t.pos.z, q[0], q[2]) || this.list.some((o) => o !== l && o.where === 'bank' && Math.hypot(o.thing.pos.x - q[0], o.thing.pos.z - q[2]) < 0.5 * this.o.size)) continue; void t.walkTo([q[0], t.pos.y, q[2]], { free: true }).then(() => { if (l.where === 'bank' && !l.busy) void t.turnTo((t.model.pose ?? 0.4) * (R() < 0.5 ? 1 : -1)); }); return; }
    void t.do('look');
  }
  private through(ax: number, az: number, bx: number, bz: number): boolean { const p = this.o.water.at, dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[2] - az) * dz) / l)); return Math.hypot(ax + dx * k - p[0], az + dz * k - p[2]) < this.o.rim + 0.15 * this.o.size; }
  private swim(l: Live, dt: number, p: PoolWater): void {
    const t = l.thing, r = p.r * l.lane, sp = (t.model.speed ?? 0.8) * Math.sqrt(this.o.size) * 0.55; if (t.gaitKind !== 'swim') { t.pose = 'swim'; return; }
    const before = l.angle; l.angle += (sp / r) * dt; t.pose = 'swim'; t.gait = 0.35; t.pos.x = p.at[0] + Math.cos(l.angle) * r; t.pos.z = p.at[2] - Math.sin(l.angle) * r * 0.92; t.yaw = Math.atan2(-Math.sin(l.angle), -Math.cos(l.angle) * 0.92);
    if (Math.floor(before * 1.6) !== Math.floor(l.angle * 1.6)) p.ring(t.pos.x, t.pos.z, 0.35);
  }
  /** Into the water to swim. `angle` = where it starts. */
  float(l: Live, lane = 0.6, angle = 0): void { const t = l.thing, p = this.o.water; l.where = 'pool'; l.lane = lane; l.angle = angle; t.follow = null; t.ground = null; t.pose = 'swim'; t.water = p.at[1]; if (t.gaitKind !== 'swim') { t.pos.x = p.at[0] + Math.cos(angle) * p.r * lane; t.pos.z = p.at[2] - Math.sin(angle) * p.r * lane; } l.busy = false; l.born = this.t; const inPool = this.list.filter((x) => x.where === 'pool'); if (inPool.length > 3) { const o = inPool.find((x) => !x.busy && x !== l); if (o) void this.home(o); } }
  get size(): number { return this.o.size; }
  static result(id: string): EchoResult | null { for (const e of ECHO) for (const r of e.results) if (r.id === id) return r; return null; }
  static kana(id: string): string { return kanaOf.get(id) ?? ''; }
}
