/**
 * One more round. Afterwards the wood is a game for ever: she closes her eyes at the old stem, counts, and somebody among twelve things is not what he says.
 * Whoever is found sits down on the hill and joins in with his own belly; the band grows from round to round until all twenty are there, and then they hide again.
 * There is no clock, no count of anything, and a real thing that is poked only does its small joke.
 */
import { Vector3, type InstancedMesh } from 'three';
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import { game } from '../game/game';
import { MODELS, type ModelId } from '../game/pool/models';
import type { Act } from '../game/pool/moves';
import { paperFx, paperMaterial } from '../game/pool/paper';
import { Thing } from '../game/pool/thing';
import { store } from '../core/store';
import { JOINTS_MAX } from '../core/materials';
import type { Shot } from '../core/camera';
import type { V3 } from '../kit/geo';
import { AT, land } from './a2d.plan';
import type { Play } from './a2d.play';
import { Guest } from './a2d.guest';
import type { Row } from './a2d.plates';
import { HIDEOUTS } from '../lang/bamboo';
import { COUNT, falseIn, honest, round, type Round, type Standing } from './a2d.rounds';

/** Where they stand, each on a stump with its name in front: five near, one by the brook, six far. No name is hidden by anybody. */
export const PLACES: readonly (readonly [number, number])[] = [[-3.9, 1.0], [-1.45, 1.35], [2.3, 1.3], [4.7, 1.1], [7.0, 0.8], [-0.5, -1.6], [-3.0, -6.8], [-0.8, -7.1], [1.4, -6.9], [3.5, -7.3], [6.1, -5.7], [8.3, -6.1]];
const STUMP = 0.40;
const JOKES: Partial<Record<string, readonly [Act, Parameters<typeof audio.sfx>[0], number]>> = {
  turtle: ['peek', 'thud', 6], umbrella: ['spin', 'flutter', 0], box: ['jump', 'thud', 2], chair: ['wobble', 'creak', 0], boat: ['wobble', 'splash', 4], house: ['nod', 'knock', 0], castle: ['proud', 'gong', 6], key: ['spin', 'ding', 4], sieve: ['shake', 'plip', 0], shoes: ['stamp', 'step', 0], book: ['shake', 'page', 0], clock: ['nod', 'tick', 0], spring: ['jump', 'boing', 0], kimono: ['bow', 'flutter', 2], tea: ['sniff', 'bubble', 6], riceball: ['startle', 'pop', 0],
  persimmon: ['wobble', 'tok', 0], chestnut: ['spin', 'tok', 5], peach: ['wobble', 'knock', 6], pear: ['no', 'tok', -3], mandarin: ['jump', 'pop', 5], strawberry: ['dance', 'pop', 8], mushroom: ['stretch', 'grow', 0], rose: ['bow', 'leaf', 0], moon: ['spin', 'glass', 0], star: ['cheer', 'sparkle', 0], cloud: ['shake', 'plip', 5], cat: ['stretch', 'purr', 0], dog: ['cheer', 'bark', 0], monkey: ['dance', 'laugh', 8], horse: ['shake', 'honk', 3], cow: ['eat', 'honk', -8], bear: ['proud', 'purr', -9], deer: ['bow', 'rin', 0], rabbit: ['jump', 'foxhop', 0], crocodile: ['bow', 'bubble', -6], snake: ['stretch', 'whistle', 0], chick: ['cheer', 'crow', 9],
};

/** The far ones stand higher, or the bridge would hide what they say. */
const high = (z: number): number => (z < -5 ? 1.7 : 1) * STUMP, up = (x: number, z: number): number => land(x, z) + high(z);

export class Toy {
  private stumps!: InstancedMesh;
  busy = false; ready = false; private readonly rows: Row[] = []; private readonly at: Vector3[] = []; private things: (Thing | null)[] = Array.from({ length: COUNT }, () => null); private now: Round | null = null; private readonly out: boolean[] = Array.from({ length: COUNT }, () => false); private note!: Row; private notes: string[] = []; private hints = false;
  /** The plate with nothing on it. */ private guest!: Guest;
  constructor(readonly p: Play) {}
  async build(): Promise<void> {
    const { p } = this, { ctx, plates } = p; ctx.app.pipe.lean.compileMaterial(ctx.own(paperMaterial(new Float32Array(JOINTS_MAX * 12), paperFx()))); /* the paper of the things: its shader is made now, not when the game begins */ PLACES.forEach(([x, z], i) => {
      this.at.push(new Vector3(x, up(x, z) + 0.52, z)); this.rows.push(plates.row({ id: `t${i}`, text: 'いろはにほ', at: [x, up(x, z) - 0.15, z + 0.66], size: i < 6 ? 0.49 : 0.55, bare: true, under: true, floor: 0, shown: 0, when: () => this.open(i) }));
      ctx.interact({ id: `toy:${i}`, at: { pos: this.at[i] }, lift: 0, r: 0.62, near: 1.25, when: () => this.open(i), use: () => this.poke(i) });
    });
    { const g = ctx.geo(384), w = ctx.ch('竹'); g.group(() => { g.lathe([[0.52, 0], [0.47, 0.06], [0.45, STUMP - 0.05], [0.43, STUMP]], { sides: 13, kind: 'wood', color: '#6b4a35', line: 'bold' }).noise(0.02, 3, 4); g.lathe([[0.43, STUMP], [0.30, STUMP + 0.005], [0, STUMP + 0.005]], { sides: 13, kind: 'wood', color: '#d9b27c', line: 'normal' }); g.lathe([[0.25, STUMP + 0.006], [0.21, STUMP + 0.012]], { sides: 13, kind: 'wood', color: '#a97c4e', line: 'thin' }); }, { word: w });
      this.stumps = ctx.instances(g, PLACES.map(([x, z], i) => ({ at: [x, land(x, z) - 0.02, z] as V3, yaw: i * 1.9, scale: [1, high(z) / STUMP, 1] as V3, bright: 0.92 + 0.05 * (i % 4) }))); this.stumps.name = 'stumps'; this.stumps.visible = true; this.stage_(false); }
    this.note = plates.row({ id: 'where', text: 'いろはにほへとち', at: [8.3, 3.15, 0.95], size: 0.50, bare: true, floor: 0, shown: 0 });
    // her turn: any stump will do
    PLACES.forEach(([x, z], i) => { ctx.interact({ id: `hide:${i}`, at: [x, up(x, z) + 0.15, z], r: 0.7, stand: [x, z + 0.95], when: () => this.hiding, use: () => this.hideAt(i) }); });
    p.g.hint({ id: 'more', open: () => this.ready && !this.busy && !this.hiding && this.now === null && !p.party, look: () => ({ at: p.small.stem, thing: 'worn place on the old stem' }), show: () => this.round() });
    p.g.hint({ id: 'hide', open: () => this.hiding, look: () => ({ at: [PLACES[5][0], up(...PLACES[5]) + 0.2, PLACES[5][1]], thing: 'empty stump' }), show: () => this.hideAt(5) }); await ctx.breathe();
    const old = plates.taken; plates.taken = (r, i) => { const k = this.rows.indexOf(r); if (k >= 0) this.pluck(k, i); else old(r, i); };
    p.g.ring({ id: 'held', at: AT.held, r: 0.40, stand: AT.heldHer, thing: 'ring in the grass before the hill', when: () => this.ringOn, soon: () => this.busy, about: { verb: 'show', needs: 'nothing: any leaf', funny: 'they are the sign; more than six strokes and they roll down the hill' }, signs: {}, other: async (sign) => { await this.held(sign); return true; } });
    this.guest = new Guest(p, () => this.ringOn, (on) => { this.busy = on; });
    p.g.hint({ id: 'round', open: () => this.ready && this.now !== null && !this.busy, look: () => { const k = this.next(); return { at: { pos: this.at[k] }, thing: 'one that is not what it says' }; }, show: () => this.poke(this.next()) });
  }
  report(): unknown { return this.now ? { n: this.now.n, kind: this.now.kind, false: this.now.things.map((t, i) => (t.trick && !this.out[i] ? i : -1)).filter((i) => i >= 0), sat: this.sat.length } : { n: this.p.g.num('round'), sat: this.sat.length }; }
  private open(i: number): boolean { return this.ready && !this.busy && this.now !== null && !this.out[i] && this.things[i] !== null; }
  private next(): number { const t = this.now!.things, note = this.notes[0]; const k = t.findIndex((x, i) => x.trick !== null && !this.out[i] && (x.trick !== 'note' || x.note === note)); return Math.max(0, k); }
  /** The friends on the hill, without him: he sits there anyway. */
  private get sat(): number[] { return this.p.band.here.map((h, i) => (h && i !== 10 ? i : -1)).filter((i) => i >= 0); }

  /** After the last picture, or when she comes back another evening. */
  begin(): void {
    const { p } = this, { g } = p; this.ready = true; if (g.is('toy') || g.num('round') > 0) { // they are hiding again, and somewhere somebody giggles
      const s = String(store.get('a2d.sat') ?? ''); for (let i = 0; i < 21; i++) if (i !== 10 && !s.includes(`,${i},`)) { p.band.here[i] = false; p.troop.away(i); } p.sink(1); this.stage_(true); p.ctx.cam.cut('play'); p.band.start(); void g.tell('d2.again'); audio.sfx('laugh', { gain: 0.25, pitch: 8, delay: 1.6, pan: 0.5 });
    } else { p.band.start(); }
    // she has found out since then for whom the letter is (III-4). They need no leaf for that
    this.guest.settle(); const name = game.envelope().replace(/へ$/, ''); if (name && (!g.is('guest') || (this.sat.length >= 16 && (g.is('hid') || g.num('round') === 0)))) { /* the first time all of them come out for it, whoever has been found so far */ void p.ctx.wait(1.6).then(() => { if (!p.ctx.gone && !this.busy && this.now === null) void p.ctx.cutscene(async () => { await Promise.race([p.her.walkTo(AT.audience, { speed: 3.8, face: AT.top }), p.ctx.wait(6)]); void p.her.play('lookup'); await this.guest.all(); await this.held(name, () => this.guest.offer()); }, { skip: true }); }); return; }
    if (this.sat.length >= 20 && !g.is('hid') && g.num('round') > 0) void p.ctx.wait(2).then(() => { if (!p.ctx.gone && !this.busy) void this.yourTurn(); }); // she closed the book just before the best of it
  }

  get ringOn(): boolean { return this.ready && !this.busy && !this.hiding && this.now === null && this.p.is('found'); }
  /** She holds a leaf up to them. Any leaf. */
  private async held(sign: string, then?: () => Promise<void>): Promise<void> {
    const { p } = this, { ctx, g } = p; if (this.busy) return; this.busy = true; void ctx.cam.play('write', 1.4); await ctx.wait(0.7); await p.writers.hold(sign); await then?.(); this.busy = false; void ctx.cam.play('play', 2.0); g.progress();
  }
  /** もう いいかい？ */
  async round(): Promise<void> {
    const { p } = this, { ctx, g, her } = p; if (this.busy) return; this.busy = true; const n = g.num('round') + 1, first = !g.is('toy'); this.clear(); this.hiding = false; g.mark('toy'); this.lamps = this.gone = 0; this.plan(n);
    await ctx.cutscene(async () => {
      void ctx.cam.play('note', 1.6); p.band.play = false; await her.walkTo([AT.countHer[0], AT.countHer[1], AT.countHer[2]], { face: [AT.count[0], 0, AT.count[2]] }); her.settle('shy'); await Promise.race([p.says.wood.say('d2.ask', { now: true }), ctx.wait(1.6)]);
      // when all of them have been found, everybody hides again
      if (first || this.sat.length >= 20) { for (let i = 0; i < 21; i++) { if (i === 10 || !p.band.here[i]) continue; p.band.here[i] = false; if (i % 3 === 0) audio.sfx('pon', { gain: 0.25, pitch: 6 - (i % 5), delay: i * 0.05 }); p.troop.away(i); } store.set('a2d.sat', ''); void g.tell('d2.again'); }
      if (first) { audio.sfx('giantstep', { gain: 0.35, pitch: 3, pan: -0.4 }); void ctx.tween(1.6, (k) => { p.sink(k); }).then(() => { this.stage_(true); audio.sfx('tok', { pitch: -3 }); }); }
      for (let k = 0; k < 10; k++) { audio.beat('ひふみよいむなやことと'[k], 0.8, 0.5); this.lamps = k + 1; this.make(k); audio.sfx('light', { gain: 0.25, pitch: k }); await ctx.wait(first ? 0.42 : 0.24); } this.count_ = falseIn(n);
      this.deal(n); void ctx.tween(2.2, (k) => { this.gone = k; }); her.settle('stand'); await Promise.race([p.says.all.say('d2.ready', { now: true }), ctx.wait(1.5)]); void her.turnTo(0); void ctx.cam.play('play', 1.6); await ctx.wait(1.2);
    }, { skip: true });
    her.settle('stand'); p.sink(1); this.stage_(true); if (!this.now) this.deal(n); this.stay(this.left()); void ctx.cam.play('play', 0.8); p.band.play = true; this.busy = false; g.progress();
  }
  private count_ = 0;
  /** How many are still somewhere out there. */
  private left(): number { return this.now ? this.now.things.filter((t, i) => t.trick && !this.out[i]).length : 0; }
  /** Ten glow-worms count with her and fly off. As many as there are friends to be found come back and wait at the old stem; whoever is found takes one along. */
  private stay(n: number): void { this.lamps = n; this.gone = 0; }
  /** How many glow-worms have come to count with her, and how far they have flown away again. */
  lamps = 0; gone = 0;
  /** The stumps are there, or the chest is. */
  private stage_(on: boolean): void { if (this.stumps.visible === on) return; this.stumps.visible = on; for (const c of this.p.ctx.castStill.children) if ((c as InstancedMesh).instanceMatrix === this.stumps.instanceMatrix) c.visible = on; this.p.ctx.app.shadows.dirty = true; } // (its shadow is a copy that knows nothing about being hidden)
  private clear(): void { this.now = this.next_ = null; this.things.forEach((t, i) => { if (t) { this.p.ctx.dismiss(t); t.dispose(); this.things[i] = null; } this.rows[i].show = 0; }); this.note.show = 0; this.out.fill(false); }
  /** Whose right name she has had before her eyes. */
  private seen(): Set<string> { return new Set(String(store.get('a2d.seen') ?? '').split(',').filter(Boolean)); }
  /** What will stand there: decided before she counts. */
  private next_: Round | null = null;
  private plan(n: number): void { const { g } = this.p, last = String(store.get('a2d.last') ?? '').split(',').filter(Boolean), r = (this.next_ = round(n, g.num('seed') || 1, last, this.seen())); g.mark('seed', (g.num('seed') || 1) + 1); store.set('a2d.last', r.things.map((t) => t.id).join(',')); }
  /** Thing number i sneaks to its stump while her eyes are shut: one with every count, so that no single moment has to carry all twelve. */
  private make(i: number): void { if (this.things[i] || !this.next_) return; const s = this.next_.things[i], m = MODELS[s.id as ModelId], [x, z] = PLACES[i], t = new Thing(m, (i < 6 ? 0.84 : 1.0) * 2.05 / Math.max(0.62, Math.sqrt(m.h * 1.9))); t.fx.uFx.value.x = 1; this.p.ctx.actor(t, [x, up(x, z), z], (m.pose ?? 0.4) + (i % 3 - 1) * 0.25); t.nav = null; t.ground = up; t.visible = false; this.things[i] = t; }
  private deal(n: number): void {
    if (!this.next_ || this.next_.n !== n) this.plan(n); const r = (this.now = this.next_!); 
    r.things.forEach((s, i) => { this.make(i); const [x, z] = PLACES[i]; this.things[i]!.visible = true; this.p.plates.write(this.rows[i], s.says); this.rows[i].show = 1; fx?.puff([x, 0.6, z], { size: 0.5, quiet: true }); }); this.next_ = null; store.set('a2d.seen', [...new Set([...this.seen(), ...honest(r)])].join(','));
    audio.sfx('pof', { gain: 0.5 }); this.notes = r.notes.slice(); this.showNote();
  }
  private showNote(): void { const s = this.notes[0]; if (!s) { this.note.show = 0; return; } this.p.plates.write(this.note, s); this.note.show = 1; audio.sfx('ribbit', { pitch: 3 }); void this.p.says.e; }

  private async poke(i: number): Promise<void> {
    const { p } = this, s = this.now!.things[i], t = this.things[i]!; if (s.trick && (s.trick !== 'note' || s.note === this.notes[0])) { await this.found(i, s); return; }
    const [act, sound, pitch] = JOKES[s.id] ?? ['jump', 'pop', 0]; t.poke(-0.2); audio.sfx(sound, { pitch, gain: 0.6, pan: p.g.pan(t) }); await Promise.race([t.do(act), p.ctx.wait(1.2)]);
  }
  private pluck(i: number, slot: number): void { const { p } = this, r = this.rows[i], s = this.now!.things[i]; if (r.slots[slot].c === 'た' && s.trick === 'ta') { void this.found(i, s); return; } p.plates.shake(r, 0.6); audio.sfx('xylo', { pitch: 4 + slot, gain: 0.4 }); void this.poke(i); } // a finger on the name means the thing
  private async found(i: number, s: Standing): Promise<void> {
    const { p } = this, { ctx, g, band, troop } = p, [x, z] = PLACES[i], t = this.things[i]!, own = s.trick === 'note'; this.busy = true; g.mark('found.n', g.num('found.n') + 1);
    p.pon([x, 0.7, z], 1.0, (g.num('found.n') * 2) % 12); this.out[i] = true; const seat = this.free(); if (s.trick === 'ta') { const k = this.rows[i].index('た'); if (k >= 0) { const n = p.plates.free(this.rows[i], k); p.plates.fly(n, AT.chest[0] + 1.0, 2.0, AT.chest[2], { seconds: 0.8, size: 0.4, turns: 2, then: () => p.plates.gone(n) }); } }
    if (!own) { ctx.dismiss(t); t.dispose(); this.things[i] = null; this.rows[i].show = 0; } else { t.poke(0.3); this.notes.shift(); const spot = s.note!.split(' ')[1]; g.confirm(spot, 'where', { at: [x, 2.3, z], quiet: g.knows(spot) }); }
    g.confirm(s.kana, `round.${s.id}`, { at: [x, 2.0, z], quiet: g.knows(s.kana) }); p.comes(seat, [x, land(x, z), z + (own ? 0.8 : 0)]); await ctx.wait(0.55); void p.go(seat).then(() => { band.here[seat] = true; band.hit(seat, 0, 1); ctx.after(0.18, () => band.hit(seat, 1, 0.8)); if (!band.play) band.start(); });
    store.set('a2d.sat', `${this.sat.concat(seat).map((q) => `,${q},`).join('')}`); g.progress(); this.busy = false; const left = this.left(); this.lamps = left; if (own) this.showNote(); if (!left) await this.over(); else { audio.sfx('laugh', { gain: 0.16, pitch: 9, delay: 0.9, pan: ((left * 37) % 9) / 9 - 0.4 }); } // one of those who are left cannot hold it back
  }
  /** The free seat nearest to the middle. */
  private free(): number { let best = 0, d = 99; for (let i = 0; i < 21; i++) { if (i === 10 || this.p.band.here[i] || this.p.onHisWay(i)) continue; const q = Math.abs(i - 10); if (q < d) { d = q; best = i; } } return best; }
  private async over(): Promise<void> {
    const { p } = this, { ctx, g } = p; this.busy = true; g.mark('round', this.now!.n); await ctx.wait(1.6); await ctx.cutscene(async () => {
      audio.sfx('right'); void Promise.race([p.says.all.say('d2.found', { now: true }), ctx.wait(2)]); for (let i = 0; i < COUNT; i++) this.rows[i].show = 0; this.note.show = 0; this.things.forEach((t) => { if (t) void t.do('cheer'); }); await ctx.wait(0.9); void ctx.cam.play('moon', 2.2); p.band.loud = 1.25; if (this.sat.length >= 20) { audio.cue('solved'); fx?.gold([2, 4, -12], { n: 24, size: 3 }); } await ctx.wait(this.sat.length >= 20 ? 5.5 : 4.2); p.band.loud = 1;
      if (this.sat.length < 20) await ctx.cam.play('play', 1.5); // the picture stands still before she may click again
    }, { skip: true }); p.band.loud = 1; this.clear(); this.lamps = 0; if (this.sat.length >= 20) { this.busy = false; void this.yourTurn(); return; /* not awaited: the click that found the last one has to end, or her hands are not free to choose a stump */ }
    ctx.cam.cut('play'); this.busy = false; g.progress(); void this.hints; void ctx.wait(2.5).then(() => { if (!ctx.gone && !this.busy) void p.foxTries(); });
  }
  // ───────────────────────────────────────────────────────── and now they look for her
  /** All twenty have been found. They put their paws before their eyes: it is her turn. Somebody comes looking. */
  hiding = false; private me: Thing | null = null; private spot = -1;
  private async yourTurn(): Promise<void> {
    const { p } = this, { ctx, g, band, troop, him, her } = p; if (this.busy || this.hiding) return; this.busy = true; g.mark('turn');
    await ctx.cutscene(async () => {
      void ctx.cam.play('moon', 1.4); await ctx.wait(1.2); band.play = false; audio.scene(null, { fade: 0.15 }); await ctx.wait(1.3); // twenty bellies stop in the middle of a bar
      him.settle('hide'); audio.sfx('tok', { pitch: 2 }); await ctx.tween(0.45, (k) => { troop.cover.value = k; }); await ctx.wait(0.7); void her.play('look'); await p.says.all.say('d2.ask', { now: true, hold: 1.5 }); void g.tell('d2.hide', { again: true }); await ctx.cam.play('play', 1.8);
    }, { skip: true });
    him.settle('hide'); troop.cover.value = 1; this.stage_(true); ctx.cam.cut('play'); this.hiding = true; this.busy = false; g.progress(); this.lamps = this.gone = 0;
    // they count slowly, and they do not cheat
    for (let k = 0; k < 10; k++) { await ctx.wait(1.35); if (ctx.gone || !this.hiding) return; audio.beat('ひふみよいむなやこと'[k], 0.7, 0); this.lamps = k + 1; audio.sfx('light', { gain: 0.2, pitch: k }); }
    await ctx.wait(1.5); if (!ctx.gone && this.hiding) await this.hideAt(5); // whoever does not know where to go is pushed by the fox
  }
  /** She is no better at it than he is: the thing has a scarf, and its name has a た. */
  private async hideAt(i: number): Promise<void> {
    if (!this.hiding) return; const { p } = this, { ctx, g, her, him, troop, band, plates } = p, [x, z] = PLACES[i], y = up(x, z), row = this.rows[i], list = ['turtle', 'box', 'umbrella', 'boat', 'castle'], h = HIDEOUTS.find((q) => q.id === list[g.num('hid.n') % list.length])!, m = MODELS[h.id as ModelId]; this.hiding = false; this.busy = true; this.spot = i; g.mark('hid.n', g.num('hid.n') + 1);
    const t = (this.me = new Thing(m, 2.05 / Math.max(0.62, Math.sqrt(m.h * 1.9)))); t.fx.uFx.value.x = 1; ctx.actor(t, [x, y, z], m.pose ?? 0.4); t.nav = null; t.ground = up; t.visible = false; const show = (on: boolean): void => { her.body.visible = !on; t.visible = on; }, near = (w: number, up_: number, dx = 0): Shot => ({ look: [x + dx, up_, z], yaw: 0, pitch: 8, fov: 24, frame: [w, w * 0.5625], parallax: 0.3, near: false }),
      // round about her on both sides and behind her, never before her: she has to be seen by us, and only by us
      at = (j: number): V3 => { const e = j % 2 ? 1 : -1, a = 0.35 + ((j * 7) % 10) * 0.23, R = 1.9 + ((j * 3) % 5) * 0.75; return [x + e * (1.15 + Math.sin(a) * R), 0, z + 0.5 - Math.cos(a) * R * 0.8]; };
    await ctx.cutscene(async () => {
      void ctx.cam.play(near(9.5, 1.55), 1.5); her.hop(0.5); await ctx.tween(0.4, (k) => { her.pos.set(her.pos.x + (x - her.pos.x) * k, y * k + Math.sin(k * Math.PI) * 0.35, her.pos.z + (z - her.pos.z) * k); }); await her.turnTo(1.3); /* sideways: what gives her away has to hang where one sees it */ her.settle('stand'); her.scarf.mood = 'free'; await ctx.wait(0.5); p.pon([x, y + 0.5, z], 0.9, 5); show(true); plates.write(row, h.ta[0]); row.show = 1; audio.sfx('xylo', { pitch: 7 }); void g.fox.sit([x + 1.15, 0, z + 0.9], { pose: 'innocent', look: [x + 1.15, 0.6, z + 9] }); await ctx.wait(1.5);
      // もう いいよ
      void ctx.cam.play('moon', 1.2); await ctx.wait(1.1); him.settle('stand'); await ctx.tween(0.3, (k) => { troop.cover.value = 1 - k; }); await ctx.wait(0.5); audio.scene('bamboo', { mood: '' }); audio.sfx('laugh', { pitch: 5 }); void ctx.cam.play(near(13.5, 2.1), 2.2);
      for (let j = 0; j < 21; j++) if (j !== 10) void p.search(j, at(j), 0.06 * j); void him.walkTo([x - 3.4, 0, z + 1.3], { free: true, speed: 3.6 }); await ctx.wait(3.4); for (let j = 0; j < 21; j += 3) if (j !== 10) { void p.search(j, at(j + 7), 0.1 * (j % 5)); audio.sfx('sniff', { gain: 0.2, delay: j * 0.09, pan: Math.sin(j) * 0.6 }); } t.poke(0.2); await ctx.wait(2.6);
      // he only has to read
      void ctx.cam.play(near(7.2, 1.25), 2.2); await him.walkTo([x - 1.45, 0, z + 0.75], { free: true, speed: 2.4 }); await him.turnTo([x, z]); await ctx.wait(0.5); const s = row.index('た'); if (s >= 0) { const n = plates.free(row, s); audio.sfx('pon', { pitch: 4 }); plates.fly(n, him.pos.x, 1.25, him.pos.z + 0.2, { seconds: 0.5, size: 0.24, high: 0.4, then: () => { void him.play('tease'); } }); await ctx.wait(1.3); plates.gone(n); }
      this.back(show); void p.says.him.say('d2.found', { now: true, hold: 1.6 }); void her.play('delight'); him.hop(0.6); void him.play('caught'); for (let j = 0; j < 21; j++) if (j !== 10) p.jump(j, 0.03 * j); for (let k = 0; k < 3; k++) { audio.sfx('pon', { band: true, pitch: -6 + k * 5, gain: 0.9, delay: 0.05 + k * 0.17 }); band.hit(k * 9, k, 1); } fx?.gold([x, 1.6, z], { n: 26, size: 2 }); await ctx.wait(1.5); g.keep('you', 'd2you'); void g.tell('d2.you'); await ctx.wait(3.2);
    }, { skip: true });
    this.back(show); g.mark('hid'); troop.cover.value = 0; row.show = 0; t.poke(0); ctx.dismiss(t); t.dispose(); this.me = null; this.spot = -1; her.place([x, 0, z + 1.0], 0); g.fox.follow();
    // home again, and on with the music
    void ctx.cam.play('play', 2.6); void p.sitsAgain(); p.drums(); band.start(); g.progress();
    await Promise.all(band.here.map((_, j) => (j === 10 ? null : p.go(j).then(() => { band.here[j] = true; })))); this.busy = false; g.progress(); // nobody counts again before the last one sits
  }
  private back(show: (on: boolean) => void): void { if (!this.me?.visible) { show(false); return; } const [x, z] = PLACES[this.spot]; this.p.pon([x, up(x, z) + 0.5, z], 1.1, 7); show(false); }
  /** While she is a thing, she stands on the stump, whatever her feet think about it. */
  update(_dt: number): void { if (this.me?.visible && this.spot >= 0) { const [x, z] = PLACES[this.spot]; /* a little before it, so that the scarf hangs outside */ this.p.her.pos.set(x + 0.28, up(x, z) + 0.02, z + 0.44); } }
}
