/**
 * IV-D: the play. The crank decides (a4d.rules.ts), the world does it (a4d.verbs.ts), and this file watches: what is new, what comes loose, where the
 * camera looks, what is said. docs/EXPANSION.md §5.3.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import type { Stage, Voice } from '../game';
import type { Tail } from '../lang/till';
import { became, meant, rung, rung as shine, seen, sent } from './a4d.air';
import { Tanuki } from './a2d.tanuki';
import { Band, BAR, VERBS, WORD, type VerbId } from './a4d.band';
import type { Guests } from './a4d.guests';
import type { Kettle } from './a4d.kettle';
import type { Place } from './a4d.place';
import { BACK, C, DECK, EXIT, GAP, GUIDE, HER, HOUSE, KETTLE, LEDGE, PARASOL, SECOND, SHOTS, SPRING, stair, STEM_SHOT, STONES, TABLE, TILL, type ShotId, type StemId } from './a4d.plan';
import { advice, begin, bridge, FACTS, stems, tails, turn, type Fact, type How, type State } from './a4d.rules';
import type { Sky } from './a4d.sky';
import type { Steam } from './a4d.steam';
import type { Till } from './a4d.till';
import type { Verbs } from './a4d.verbs';
import { WISHES, Wishes, type Wish } from './a4d.wish';
import type { NavPiece } from '../core/nav';
import type { StrId } from '../game/strings';
import { store } from '../core/store';
import { fx as magic } from '../fx';

export class Play {
  readonly s: State = begin();
  /** A show is on: the wheels wait. */ busy = false; private shot: ShotId = 'main'; private way!: NavPiece; private pointing = false;
  verbs!: Verbs; guests!: Guests; till!: Till; kettle!: Kettle; p!: Place; sky!: Sky; steam!: Steam; band!: Band; wishes!: Wishes; private hour = 0; /** She plays the table. */ toy = false; private voices = new Map<string, Voice>();
  constructor(readonly ctx: SceneCtx, readonly g: Stage) {}
  get her(): Courier { return this.ctx.player as Courier; }
  get far(): boolean { return this.her.pos.x > 9; }

  build(): void {
    const { ctx, g, till } = this; { const tell = g.tell.bind(g); g.tell = (id, o) => tell(id, { high: true, ...o }); } // the till stands where the narrator's sheet would lie
    let about = ''; till.picked = (stem) => { if (!this.toy) { if (stem !== about) { about = stem; meant(stem as StemId); } const at = shotOf(this.s, stem as StemId); if (!this.s.here || at === 'wall' || !this.till.near) void this.look(stem as StemId); this.come(); if (at === 'wall' && !this.busy) void this.take(); } this.keepWheels(); this.g.progress(); }; till.rung = (stem, tail, who) => { if (who) this.sentence(who, stem as VerbId, tail); else this.ring(stem as StemId, tail); }; till.flip = () => { void this.play(!this.toy); }; till.free = () => !this.busy; for (const v of String(store.get('a4d.did') ?? '').split(' ')) if (v) this.did.add(v); till.met = (v) => (this.toy ? this.did.has(v) : (this.s.how[v as StemId] ?? 'done') !== 'rest'); till.pulled = () => { const h = this.her; if (!this.sitting && !h.walking && Math.hypot(h.pos.x - HER[0], h.pos.z - HER[2]) < 0.9) void h.play('reach'); };
    for (const k of ['nud.print', 'nud.nud.word']) if (!store.is(k)) store.set(k); // up here nobody needs to be told about the notebook any more, and the slip would lie on the signs
    const line = Array.from({ length: 9 }, (_, i) => { const p = stair(i / 8); return [p[0], p[1], p[2]] as const; }); this.way = ctx.nav.path([[GAP.from[0] - 0.7, 0, GAP.from[2] + 0.1], ...line, [GAP.to[0] + 0.5, 0.8, GAP.to[2]]], 1.0, { on: false });
    ctx.nav.area(LEDGE, 0.8); this.lane = ctx.nav.block([[-3.6, 3.75], [9, 3.75], [9, 5.35], [-3.6, 5.35]], { on: false });
    ctx.interact({ id: 'water', not: false as const, at: [SPRING[0], SPRING[1] + 0.35, SPRING[2]], r: 1.0, stand: [SPRING[0] - 0.4, SPRING[2] + 1.15], when: () => !this.busy && !this.s.over && (bridge(this.s) || this.far), use: () => this.fetch() });
    { const p = stair(0.32); ctx.interact({ id: 'stones', not: false as const, at: [p[0], p[1] + 0.2, p[2]], r: 1.1, stand: [SPRING[0] - 0.4, SPRING[2] + 1.15], quiet: true, priority: -0.05, when: () => !this.busy && !this.s.over && bridge(this.s), use: () => this.fetch() }); } // (on a tall screen the spring itself is out of the picture)
    const all = (): void => { this.guests.list.forEach((s, i) => { void ctx.wait(0.2 + (i * 0.13)).then(() => { if (!ctx.gone) this.guests.deed(s, 'wave'); }); }); void this.kettle.play('wave'); };
    const on = async (): Promise<void> => { // nobody says goodbye. They wave, all of them, and one of them says: again
      const h = this.her; this.busy = true; try {
        if (this.guests.shown) {
          h.place([h.pos.x, h.pos.y, h.pos.z], 2.3); void h.play('wave' as never); all(); await ctx.wait(1.5); this.till.away(true); this.lane.on = false; this.shot = 'bye'; void ctx.cam.play('bye', 3.6, ease.inOut); g.fox.follow(); await ctx.wait(0.9);
          await h.walkTo([EXIT[0] + 0.7, 0, EXIT[2] + 0.5], { face: [TABLE.out[0] - 1, 0, TABLE.out[2]] }); void h.play('wave' as never); all(); void ctx.wait(0.7).then(() => { if (!ctx.gone) void this.voice('kachi').say('ka.mata', { now: true }); }); await ctx.wait(2.4);
        }
        await h.walkTo([EXIT[0] - 2.6, 0, EXIT[2] + 0.2]); await g.next(); } finally { this.busy = false; } };
    ctx.interact({ id: 'on', not: false as const, at: [GUIDE[0] - 0.12, GUIDE[1] + 0.80, GUIDE[2]], r: 0.50, stand: [-2.55, 1.62], label: 'Home', when: () => this.s.cheers && !this.busy && this.p.guide.visible, use: on });
    ctx.interact({ id: 'on2', not: false as const, at: [EXIT[0], 0.6, EXIT[2]], r: 0.9, stand: [EXIT[0] + 0.3, EXIT[2]], label: 'Home', when: () => this.s.cheers && !this.busy && this.shot !== 'wall', use: on });
    ctx.interact({ id: 'back', not: true, at: [BACK[0], 0.6, BACK[2]], r: 0.7, stand: [BACK[0] - 0.4, BACK[2]], label: 'The way back', when: () => !this.busy && ctx.time - till.last > 6, // (the crank was there a moment ago, before the picture turned)
      use: () => { void g.turnBack(); } });
    ctx.interact({ id: 'parasol', not: false as const, at: [PARASOL[0], 3.2, PARASOL[2]], r: 1.0, remote: true, quiet: true, priority: -0.2, when: () => this.toy && !this.busy && this.p.parasol.visible, use: () => { this.band.clear(); this.name(); this.tune(); g.mark('band', ''); audio.sfx('rin', { gain: 0.4 }); this.till.lower(); } });
    ctx.interact({ id: 'seat', not: false as const, at: [TABLE.out[0], 0.5, TABLE.out[2] + 0.95], r: 0.45, remote: false, stand: [TABLE.out[0], TABLE.out[2] + 1.55], priority: 0.1, when: () => this.s.cheers && !this.busy && this.p.cushion.visible && !this.sitting, use: () => { this.sit(true); } });
    // in the toy a click on somebody turns the third wheel to him, and pointing at him shows what he is doing
    this.band = new Band(this.guests, this.kettle, () => this.her);
    for (const p of this.band.players) { const s = this.guests.list.find((x) => x.id === p.ids[Math.floor(p.ids.length / 2)]); if (!s) continue; const def = { id: `guest:${p.who}`, not: false as const, at: { pos: s.body.pos }, lift: s.id === 'karel' ? 7.6 : s.id === 'guard' ? 2.0 : s.id === 'moka' || s.id === 'night' ? 1.2 : 0.65, r: s.id === 'karel' ? 0.9 : p.ids.length > 1 ? 0.75 : 0.36, remote: true, quiet: true, priority: -0.1, label: undefined as string | undefined, when: () => this.toy && this.guests.shown && !this.busy, use: () => { till.pick(p.who); this.guests.deed(s, 'nod'); this.guests.say(s, 0.5); } }; ctx.interact(def); this.tags.set(p.who, def); }
    this.band.say = (who, line) => { if (!this.busy) void this.voice(who).say(line, { now: true, hold: 0.5 }); }; this.band.seen = (p, verb, v, k, delay) => { if (p.who === 'tanuki' && verb === 'tataki') { const him = this.guests.list.find((x) => x.id === 'tanuki')?.body; if (him instanceof Tanuki) void ctx.wait(delay).then(() => { him.beat_(k); }); } if (SHAKES.has(verb)) { const him = this.guests.list.find((x) => x.id === p.ids[k % p.ids.length])?.body; void ctx.wait(Math.max(0, delay)).then(() => { if (ctx.gone) return; if (him) him.hop(verb === 'odori' ? 0.17 : verb === 'tataki' ? 0.10 : 0.06); if (verb === 'tataki') this.verbs.jolt(0.07, 6); }); } seen(this.guests, p.who === 'you' ? this.her.pos : this.kettle.pos, p, verb, v, k, delay); }; this.band.beat = (n, loud) => { this.wishes.beat(); this.verbs.jolt(n === 0 ? 0.03 : 0.014, loud); };
    this.wishes = new Wishes(ctx, this.guests, this.kettle, till.bright, (who) => { till.pick(who); }); this.wishes.raised = (w) => { this.grow(); const s = this.guests.list.find((x) => x.id === (w.by ?? w.who)); if (s) { this.guests.deed(s, 'wave'); this.guests.say(s, 0.4, 2); } void g.tell('d4.wish'); };
    ctx.on('hover', (e) => { this.pointing = e.id === 'kettle'; }); ctx.interact({ id: 'kettle', not: true, at: { pos: this.kettle.pos }, lift: 0.4, r: 0.6, remote: true, quiet: true, priority: 0.1, when: () => this.kettle.visible && !this.busy, use: () => this.greet() });
    this.verbs.splash = (x, z, size) => { this.sky.puff(x, size * 1.6); audio.sfx('pof', { gain: 0.3, pan: Math.min(0.8, (x - 1) / 11), pitch: -6 + size * 3 }); void z; }; this.verbs.looking = () => this.pointing; this.verbs.guests = this.guests; this.verbs.seat = () => this.take(); ctx.own({ dispose: () => { ctx.app.rooted = false; } }); this.hints();
    ctx.app.report('a4d', () => (ctx.gone ? null : { busy: this.busy || till.turning, how: { ...this.s.how }, verb: till.verb, tail: till.tailNow, facts: FACTS.filter((f) => this.s[f]).join(','), shot: this.shot }));
  }
  /** The wheel shows something else: the picture goes there, the till stays in it. */
  private async look(stem: StemId, seconds = 1.05): Promise<void> { await this.view(shotOf(this.s, stem), seconds); }
  async view(id: ShotId, seconds = 1.05): Promise<void> { if (this.shot === id) return; this.shot = id; const near = id === 'wall'; if (near !== this.till.near) { const h = this.her; if (near && !this.sitting && !this.far && h.pos.z > 3.4) { h.stop(); h.place([4.4, 0, 3.1], -1.9); } /* she comes into the picture from the right, not round the wheels */ this.stand(near); this.ctx.cam.cut(id); return; } await this.swing(id, seconds); }
  /** The picture turns, and the crank with it. Whoever has pressed where it was, or where it is now, meant the crank. */
  private async swing(id: ShotId, seconds: number): Promise<void> {
    const { ctx, till: t } = this, n = ctx.app.input, c = t.spots.crank, a = { x: 0, y: 0 }, z = { x: 0, y: 0 }, before = n.presses; ctx.cam.project(c.x, c.y, c.z, a); await ctx.cam.play(id, seconds, ease.inOut);
    if (ctx.gone || n.presses === before || t.turning || this.busy || this.shot !== id) return; ctx.cam.project(c.x, c.y, c.z, z); const r = ctx.app.height * 0.09; if (Math.min(Math.hypot(n.x - a.x, n.y - a.y), Math.hypot(n.x - z.x, n.y - z.y)) < r) void t.pull();
  }
  /** The wheels stay as she has left them, also when she closes the game. */
  private keepWheels(): void { const t = this.till, x = `${t.verb}:${t.tailNow}:${t.whoNow ?? ''}`; if (store.get('a4d.wheels') !== x) store.set('a4d.wheels', x); this.due(''); }
  /** What the left wheel is about to turn to by itself. Whoever closes the game in those seconds finds it turned. */
  private due(next: StemId | ''): void { if ((store.get('a4d.next') ?? '') !== next) store.set('a4d.next', next); }
  /** The till has two places, and there is no way from one to the other: the picture cuts. While it is near nobody walks before the lens. */
  private lane!: NavPiece; private stand(near: boolean, sunk = 0): void { this.till.stand(near, sunk); this.lane.on = near; }
  /** She is always in the picture: when she has walked out of it, it follows her. */
  private lost = 0; private readonly spot = { x: 0, y: 0 };
  private seek(dt: number): void {
    if (this.shot === 'wall' && !this.busy && !this.sitting && !this.her.walking && this.her.pos.z > 3.4 && !this.far && this.p.cushion.visible) { if ((this.lost += dt) > 0.8) { this.lost = 0; void this.take(); } return; } // nobody stands before the signs
    if (this.busy || this.toy || this.shot === 'wall' || this.ctx.cam.moving || this.till.turning || this.ctx.time - this.till.last < 7) { this.lost = 0; return; } const h = this.her, a = this.ctx.app, p = this.spot, on = this.ctx.cam.project(h.pos.x, h.pos.y + 0.6, h.pos.z, p) && p.x > 12 && p.x < a.width - 12 && p.y > 0 && p.y < a.height; if (on) { this.lost = 0; return; }
    if ((this.lost += dt) < 0.7) return; this.lost = 0; const x = h.pos.x; void this.view(x > 3 ? (this.shot === 'gap' ? 'main' : 'gap') : x < -2 ? (this.shot === 'house' ? 'main' : 'house') : 'main', 1.2);
  }
  /** She comes to the till by herself: nobody waits for her. */
  private come(): void { const h = this.her; if (this.till.near || this.far || this.sitting || h.walking || Math.hypot(h.pos.x - HER[0], h.pos.z - HER[2]) < 1.0) return; void h.walkTo(HER, { face: [TILL.at[0] + 1.6, TILL.at[2] - 0.9] }); }

  /** The bell has rung. */
  private ring(stem: StemId, tail: Tail): void {
    const { s, g } = this, was = s.how[stem], got = turn(s, stem, tail); rung(this.till.spots.bell, this.till.size); g.saw(this.till.flagged, 'till'); if (!got.includes('here')) sent(stem, this.till.mouth()); if (s.how[stem] !== was) this.show(stem, s.how[stem]); void this.dawn(); g.mark(`how.${stem}`, s.how[stem]); for (const f of got) g.mark(f); this.g.progress(); if (stem !== 'nomi' && !((stem === 'ake' || stem === 'hakobi') && tail === 'ましょう')) this.come(); void this.look(stem, 0.9); audio.mood(tail === 'ます' ? 'now' : tail === 'ました' ? 'done' : tail === 'ません' ? 'held' : 'both');
    if (got.includes('here')) { void this.arrive(); return; }
    if (stem === 'ki' && tail === 'ましょう' && s.how.ki === 'done') { this.guests.shuffle(); void g.tell('d4.round'); return; }
    this.verbs.set(stem, true); this.ways(); this.beast(stem); if (got.length) this.tune(); else this.quiet(); this.guests.glance(stem === 'ochi' ? [9, 2, 0] : stem === 'ki' ? [12, 2, -20] : stem === 'ake' ? [-5, 2, 1] : [-1, 1, 6]); for (const f of got) this.news(f);
    this.remark(stem, tail, s.how[stem]); if (stem === 'ochi' && s.how.ochi === 'held') { void g.tell('d4.fall'); if (!s.over) for (const t of [2.4, 8]) void this.ctx.wait(t).then(() => { if (!this.ctx.gone && !s.over && bridge(s)) became.water(); }); }
    if (stem === 'ki' && s.how.ki === 'now') { if (g.is('far')) void g.tell('d4.far'); else void this.behold(); } if (stem === 'ki' && (s.how.ki === 'held' || s.how.ki === 'not')) void g.tell('d4.not');
    if (stem === 'nomi' && s.here && s.how.nomi === 'done' && !s.cheers) void g.tell('d4.gone'); if (stem === 'nomi' && s.here && s.how.nomi === 'both' && !s.cheers) void g.tell('d4.asleep');
  }
  /** The first time somebody comes: the picture goes out there for a moment. One has to see how small he is, and how far it is. A click brings it back. */
  private async behold(): Promise<void> {
    const { ctx, g } = this, n = ctx.app.input; this.busy = true; g.mark('far'); try { await ctx.wait(0.5); await this.view('way', 1.8); void g.tell('d4.far'); const p = n.presses, t = ctx.time; await ctx.until(() => n.presses !== p || ctx.time - t > 5.5); await this.view('path', 1.5); } finally { this.busy = false; }
  }
  private show(stem: StemId, h: How): void { if (stem === 'ake' && h === 'done') became.open(); else if (stem === 'ochi' && h === 'held') became.hung(); else if (stem === 'waki' && h === 'done') became.boiled(); else if (stem === 'waki' && (h === 'not' || h === 'held')) became.ice(); else if (stem === 'hakobi' && h === 'done') became.out(); }
  /** Whoever tries things that solve nothing gets an answer, too. Each of them once. */
  private remark(stem: StemId, tail: Tail, how: How): void {
    const id = ({ 'ake:not': 'd4.closed', 'ake:held': 'd4.closed', 'waki:held': 'd4.cold', 'hakobi:held': 'd4.stay', 'yasumi:held': 'd4.awake', 'ake:both': 'd4.both', 'ochi:done': 'd4.bald', 'ochi:both': 'd4.pair', 'waki:not': 'd4.cold', 'waki:both': 'd4.pot', 'waki:now': this.s.how.ake === 'done' || this.s.how.ake === 'both' ? 'd4.boil' : 'd4.inside', 'hakobi:now': 'd4.pull', 'hakobi:not': 'd4.stay', 'hakobi:both': 'd4.ends', 'yasumi:now': 'd4.doze', 'ki:both': 'd4.wave', 'yasumi:not': 'd4.awake', 'yasumi:both': 'd4.nap' } as Readonly<Record<string, StrId>>)[`${stem}:${how}`]; if (id) void this.ctx.wait(1.6).then(() => { if (!this.ctx.gone && this.s.how[stem] === how) void this.g.tell(id); });
    if (stem === 'nomi' && (how === 'not' || how === 'held') && !this.s.here) void this.g.tell('d4.no'); void tail; if (stem === 'ochi' && how === 'now') void this.ctx.wait(5).then(() => { if (!this.ctx.gone && !this.busy && this.s.how.ochi === 'now' && this.shot === 'gap') void this.g.tell('d4.rain'); });
    if (stem === 'ake' && how === 'now' && this.s.open) void this.ctx.wait(3.2).then(() => { if (!this.ctx.gone && this.s.how.ake === 'now') void this.g.tell('d4.again'); });
  }
  /** The music comes back with the words, one part after another. While she plays the table herself it is silent. */
  tune(): void { const s = this.s, n = [s.open, s.hung, s.over, s.boiled, s.out, s.two, s.here, s.cheers].filter(Boolean).length; audio.layers(n, 8); this.quiet(); }
  /** The table plays: the music of the place waits. */
  private hushed = false; private quiet(): void { const q = this.band.playing && this.guests.shown; if (q !== this.hushed) { this.hushed = q; audio.hush(q ? 0 : 1, 1.2, 1); } }
  /** What the fox thinks of it. */
  private beast(stem: StemId): void {
    const f = this.g.fox, h = this.s.how[stem]; if (!f.here) return;
    if (stem === 'ki' && (h === 'held' || h === 'not')) { void f.sit([4.4, 0, 1.6], { look: [12, 2, -20], speed: 3.4 }); this.astray = true; return; } // as if to fetch somebody
    if (this.astray) { this.astray = false; f.follow(); } if (stem === 'waki' && h === 'done') void f.do('leap'); else if (stem === 'ake' && h === 'done') void f.do('tilt'); else if (stem === 'nomi' && h === 'both' && !this.s.here) void f.do('look');
  }
  /** At the table it has a cup, too, at a safe distance: tea is wet and hot. */
  private beside(): void { const f = this.g.fox; if (!f.here) return; this.aloft = this.astray = false; f.show([TABLE.out[0] + 1.35, DECK.y, TABLE.out[2] + 1.18], 2.7); void f.sit([TABLE.out[0] + 1.35, DECK.y, TABLE.out[2] + 1.18], { look: [TABLE.out[0] + 1.0, 0.6, TABLE.out[2]] }); }
  private astray = false; /** It likes the stones in the air, and stays on one of them until somebody calls. */ private aloft = false;
  private perched(): void { const f = this.g.fox; if (!f.here || this.aloft || this.s.how.ochi !== 'held' || this.her.pos.x < stair(7.6 / 11)[0]) return; this.aloft = true; const p = stair(6.5 / 11); void f.sit([p[0], p[1], p[2]]).then(() => { if (this.aloft) void f.do('joy'); }); }
  private down(): void { if (!this.aloft) return; this.aloft = false; const f = this.g.fox; if (!f.here) return; f.show([GAP.from[0] - 1.4, 0, GAP.from[2] + 1.2], -1.2); void f.do('shake').then(() => { if (!this.ctx.gone) f.follow(); }); }
  /** What has just become true for good. */
  private news(f: Fact): void {
    const { ctx, g } = this, r = ctx.reveal, at = (x: number, y: number, z: number) => [x, y, z] as const;
    const colour = (ch: number, p: readonly [number, number, number], seconds = 1.6): void => { void r.flood(ch, p, { seconds }); };
    switch (f) {
      case 'open': colour(C.house, at(HOUSE.at[0], 1.5, HOUSE.at[2] + 2)); r.tint(0, this.s.hung ? 1 : 0.35); void g.tell('d4.open'); this.loose(this.s.over ? 'waki' : 'ochi', 3.4); break;
      case 'fell': void ctx.wait(1.8).then(() => { if (!ctx.gone) this.spring('ません'); }); break;
      case 'hung': colour(0, at(8, 0, 1), 3.0); colour(C.hills, at(16, 0, -45), 4); colour(C.slope, at(8, 1, 0), 2.2); this.sky.from(0.42, -0.10); void ctx.tween(4.2, (k) => { this.sky.wet(Math.max(0.001, k)); }, ease.linear); audio.cue('colour'); break;
      case 'over': this.loose(this.s.open ? 'waki' : 'ake', 3.2); break; // (she is on her way back over the stones: one sees that first)
      case 'boiled': colour(C.hearth, at(-7, 1, -1)); void ctx.wait(1.4).then(() => { if (!ctx.gone) void g.tell('d4.hot'); }); this.loose('hakobi', 4.4); break;
      case 'out': colour(C.table, at(...TABLE.out)); void g.tell('d4.out'); this.loose('nomi', 2.8); break;
      case 'sip': void ctx.wait(2.6).then(() => { if (!ctx.gone) g.confirm('茶', 'cup', { at: [TABLE.out[0], 1.1, TABLE.out[2] + 0.5] }); }); void ctx.wait(4.0).then(() => { if (!ctx.gone) void g.tell('d4.cup'); }); void ctx.wait(6.4).then(() => { if (!ctx.gone) this.spring('ましょう'); }); break;
      case 'two': this.due('ki'); void g.tell('d4.two'); void ctx.wait(2.6).then(() => { if (!ctx.gone) this.loose('ki', 1.2); }); break;
      case 'rested': break;
      case 'cheers': void this.cheers(); break;
      default: break;
    }
  }
  /** A new picture comes up on the left wheel, and the wheel turns to it. */
  private loose(to: StemId, after: number): void {
    this.due(to); const l = stems(this.s), t = this.till, now = this.ctx.time; if (l.length !== t.stems.length) { t.stems = l; t.lay(t.verb); audio.sfx('screw', { gain: 0.5, pan: -0.1 }); }
    void this.ctx.wait(after).then(() => { if (!this.ctx.gone && !this.busy && !this.toy && t.last < now + 0.4 && l.includes(to)) void t.show(to, 'ます'); }); // (whoever turns the wheels herself in the meantime is not interrupted)
  }
  /** A tail that had been rusted in springs loose: the wheel goes once round by itself, so that she sees it pass, and stops where it was. To choose it is her part. */
  private spring(tail: Tail): void { const l = tails(this.s), t = this.till; if (l.length === t.tails.length || !l.includes(tail)) return; t.tails = l; t.lay(); audio.sfx('boing', { gain: 0.5, pan: 0.2 }); void this.ctx.wait(0.25).then(async () => { await this.ctx.until(() => t.still); if (this.ctx.gone || this.toy) return; t.round(); shine(t.spots.tail, t.size * 2.2); void this.g.tell(tail === 'ません' ? 'd4.loose' : 'd4.loose2'); }); }
  private ways(): void { const on = bridge(this.s); if (!on) { this.down(); if (this.led) { this.led = false; this.verbs.home(true); } } if (this.way.on !== on) { this.way.on = on; if (!on && this.her.pos.x > GAP.from[0] + 0.4 && this.her.pos.x < GAP.to[0] - 0.3) this.slip(); } }
  /** The stones went on falling while she was on them: she sits down on the near side, wet, unhurt. */
  private slip(): void {
    const h = this.her, { ctx } = this, [x, y, z] = [h.pos.x, h.pos.y, h.pos.z], yaw = h.yaw; h.stop(); this.busy = true; void h.play('surprise'); audio.sfx('whoosh', { gain: 0.5, pan: 0.4, pitch: -3 });
    void ctx.tween(0.9, (k) => { const u = Math.max(0, k - 0.22) / 0.78; h.place([x, y - 7 * u * u, z], yaw); }, ease.linear).then(async () => {
      if (ctx.gone) return; this.sky.puff(x, 1.5); audio.sfx('pof', { gain: 0.6, pan: 0.4 }); await ctx.wait(0.7); if (ctx.gone) return; h.place([GAP.from[0] - 1.0, 0, GAP.from[2] + 0.8], -Math.PI / 2); magic.dust([GAP.from[0] - 1.0, 0.3, GAP.from[2] + 0.9], 'snow', { size: 0.3, n: 8 }); audio.sfx('boing', { gain: 0.4, pan: 0.3 }); void h.play('boot'); this.busy = false; void this.g.tell('d4.slip');
    }).finally(() => { this.busy = false; });
  }

  /** She goes over: the kettle sets out in the same moment. */
  private led = false; private readonly bound = new Vector3();
  private lead(): void { if (this.led || this.busy || this.s.over || !bridge(this.s) || !this.her.bound(this.bound) || this.bound.x < 10) return; this.led = true; this.verbs.over(); }
  /** Over the stones, and water for the kettle. As soon as it is full her hands are free: the way back is hers, and the kettle trots along. */
  private async fetch(): Promise<void> {
    const { ctx, kettle, her } = this; if (this.s.over) return; this.busy = true; void this.view('spring', 1.3); try {
      if (!this.led) this.verbs.over(); audio.sfx('pool', { gain: 0.6, pan: 0.6 }); void her.play('take'); const t = ctx.time; await ctx.until(() => !kettle.walking || ctx.time - t > 2.4); kettle.place([SPRING[0] - 0.9, SPRING[1], SPRING[2] + 0.6], 2.4); await ctx.wait(0.4);
      audio.sfx('bubble', { gain: 0.6, pan: 0.6, pitch: 2 }); void kettle.play('yes'); await ctx.wait(1.3); this.s.over = true; this.led = false; this.g.mark('over');
    } finally { this.busy = false; } if (ctx.gone) return; void this.view('gap', 1.6); this.verbs.back(); void her.walkTo([GAP.from[0] - 1.2, 0, GAP.from[2] + 1.6]); this.news('over');
  }
  private async greet(): Promise<void> { const k = this.kettle; k.lookAt(this.her); k.hop(0.16); audio.sfx('clank', { gain: 0.35, pan: Math.max(-0.7, Math.min(0.7, k.pos.x / 8)), pitch: 4 }); void this.g.tell('d4.k.kettle'); await k.play(this.s.how.waki === 'done' ? 'yes' : 'nod'); k.lookAt(null); }

  /** 来ました. Nothing. Nobody. And then a cup clinks, behind her. */
  private async arrive(): Promise<void> {
    const { ctx, g, verbs } = this; this.busy = true; const n = ctx.app.input; try {
      this.p.walker.visible = false; audio.hush(0, 0.15); { const there = this.view('way', 1.5); await ctx.wait(1.1); this.beside(); await there; } await ctx.wait(2.8); verbs.set('ki', true); this.guests.unseen(true); verbs.home(false); this.sit(true); this.till.away(true); audio.sfx('glass', { gain: 0.5, pan: -0.5, pitch: -3 });
      const from = n.presses, t0 = ctx.time; let called = false; await ctx.until(() => { if (!called && ctx.time - t0 > 3) { called = true; audio.sfx('kettle', { gain: 0.45, pan: -0.6 }); } return n.presses !== from || n.axis.x !== 0 || n.axis.y !== 0 || ctx.time - t0 > 5.5; });
      // and the picture turns round, slowly, from one end of the table to the other. This is what the whole place has been waiting for
      g.confirm('来ました', 'here', { quiet: true }); ctx.reveal.set(C.people, 1); this.guests.unseen(false); this.guests.again(); ctx.cam.cut('left'); audio.hush(1, 1.2); this.guests.greet(6); void ctx.wait(1.2).then(() => { if (!ctx.gone) void g.tell('d4.here'); }); await ctx.wait(0.5); await ctx.cam.play('right', 6, ease.inOut); await ctx.wait(0.4); this.shot = 'wall'; await ctx.cam.play('wall', 1.9, ease.inOut);
      this.till.stems = stems(this.s); this.till.lay('ki', 'ました'); this.stand(true, 1); this.till.away(false); this.guests.again(); await this.till.emerge();
    } finally { this.busy = false; } this.due('yasumi'); void ctx.wait(9).then(() => { if (!ctx.gone && !this.s.rested) void g.tell('d4.rest'); }); void ctx.until(() => this.guests.asleep() || this.s.rested).then(() => { if (!ctx.gone && !this.busy) if (this.till.verb === 'ki') void this.till.show('yasumi', 'ます'); });
  }
  /** のみましょう, and now there is somebody. */
  private async cheers(): Promise<void> {
    const { ctx, g } = this; this.busy = true; ctx.app.rooted = true; try {
      const her = this.her; if (!this.sitting) void her.walkTo([TABLE.out[0], DECK.y, TABLE.out[2] + 1.45]); await this.view('wall', 1.0); await ctx.wait(this.sitting ? 0.3 : 1.1); this.sit(true); this.verbs.toast(true); this.guests.lift(); audio.hush(0.25, 0.8); await ctx.wait(1.3);
      // fifteen cups. Cut on the clink
      this.till.away(true); ctx.cam.cut('toast'); audio.cue('breakfast'); ctx.reveal.set(C.hills, 1); void this.dawn(5.5); await ctx.wait(1.5); audio.hush(1, 2.0); await ctx.wait(2.6);
      this.guests.toast(); became.toast(); this.verbs.toast(false); await ctx.wait(1.3); void this.voice('frog').say('d4.good', { now: true }); await ctx.wait(1.1); void this.voice('moka').say('d4.good.k', { now: true }); await ctx.wait(1.0); void this.voice('day').say('d4.good.s'); void this.kettle.play('yes'); await ctx.wait(3.4); g.keep('d4table'); await ctx.wait(1.6);
      ctx.cam.cut('wall'); this.till.stand(true, 1); this.till.away(false); await this.till.emerge();
    } finally { this.busy = false; ctx.app.rooted = false; } g.mark('toast'); g.confirm('おいしい', 'toast', { quiet: true }); await this.play(true); void g.tell('d4.on');
  }
  /** Walks to her place and sits down there. */
  private async take(): Promise<boolean> { if (this.sitting) return true; if (this.far || !this.p.cushion.visible) return false; const h = this.her, ok = await h.walkTo([TABLE.out[0], DECK.y, TABLE.out[2] + 1.45], { near: 0.2 }); if (!ok || this.ctx.gone || h.pos.z > 3) return false; this.sit(true); return true; }
  private readonly tags = new Map<string, { label?: string | undefined }>();
  private name(): void { for (const [who, d] of this.tags) { const l = this.band.line(who); d.label = l ? `${l.romaji}  ·  ${l.english}` : undefined; } }
  private sitting = false; /** The shadows turn while somebody is on his way. */ private turned = 0;
  private shade(): void { const j = this.verbs.journey; if (Math.abs(j - this.turned) < 0.018) return; this.turned = j; this.mix.sunYaw = 175.8 - 34 * this.turned; this.ctx.mood.set(this.mix); }
  /** Her place is the one with the red cushion. */
  sit(on: boolean): void { this.sitting = on; if (store.get('a4d.sit') !== on) store.set('a4d.sit', on); if (!on) return; const h = this.her; h.stop(); h.place([TABLE.out[0], DECK.y + 0.11, TABLE.out[2] + 0.98], 2.62); h.settle('sit'); }
  /** The third wheel swings out, and the wheels carry other words: the table is an instrument now. */
  async play(on: boolean, live = true): Promise<void> {
    const t = this.till; if (on === this.toy && live) return; this.toy = on; t.toy = true; t.lower(); if (on) { this.back(live); this.guests.jam(); t.guests = this.band.players.map((p) => p.who); t.verbs = this.words(); t.tails = [...tails(this.s)]; t.lay('utai', 'ます'); } else { t.verbs = []; t.guests = []; t.stems = stems(this.s); t.lay('nomi', 'ましょう'); }
    if (!live) { t.wide(on ? 1 : 0); return; } audio.sfx('screw', { gain: 0.5, pan: -0.4 }); void this.view('wall'); await this.ctx.tween(0.9, (k) => { t.wide(on ? k : 1 - k); }, ease.back); if (on && !this.band.rows.size && !this.ctx.gone) { await this.ctx.wait(0.4); if (this.toy) await t.pull(); }
  }
  /** Whatever she has done to them with the old words: when the table plays, they are here, and the table is outside. */
  private back(live: boolean): void { for (const v of ['hakobi', 'ki'] as const) if (this.s.how[v] !== 'done') { this.s.how[v] = 'done'; this.g.mark(`how.${v}`, 'done'); this.verbs.set(v, live); } }
  /** The verbs of the table that she has seen somebody do. At first the three from the riddles; 見 聞き 言い she can guess from their signs, the others she has to try. */
  private readonly did = new Set<string>(['nomi', 'ake', 'yasumi']);
  /**
   * What is on the left wheel while the table plays: singing (the frog begins with it), the words from the riddles, whatever somebody has wished for so far, and what she has tried. So the one she is looking for is never more than
   * two or three clicks away. After the last wish all twelve are there, for whoever stays.
   */
  private words(): VerbId[] { const n = this.wishes.done, now = new Set<string>(['utai', ...this.did, ...WISHES.slice(0, n + 1).map((w) => w.verb)]); return VERBS.filter((v) => n >= WISHES.length || now.has(v)); }
  private grow(): void { const t = this.till, l = this.words(); if (!this.toy || l.length === t.verbs.length) return; void this.ctx.until(() => t.still || this.ctx.gone).then(() => { if (this.ctx.gone || !this.toy) return; const v = t.verb; t.verbs = l; t.lay(v); audio.sfx('screw', { gain: 0.5, pan: -0.1 }); }); }
  /** A whole sentence from the till: from the next step on it is played. */
  private sentence(who: string, verb: VerbId, tail: Tail): void { if (tail !== 'ません' && !this.did.has(verb)) { this.did.add(verb); store.set('a4d.did', [...this.did].join(' ')); void this.ctx.wait(1.1).then(async () => { const t = this.till; await this.ctx.until(() => t.still); if (this.ctx.gone || !this.toy) return; t.lay(); audio.sfx('page', { gain: 0.35, pan: -0.2 }); }); } const first = !this.band.playing; this.band.set(who, verb, tail); this.g.saw(this.till.flagged, 'till'); if (first) this.tune(); this.name(); this.g.mark('band', this.band.save()); if (this.band.rows.size >= 4) void this.g.tell('d4.score'); const w = WISHES[this.wishes.done]; if (w && this.wishes.heard(who, verb, tail)) this.granted(w); this.g.progress(); }
  /** One of them has what he wished for: a bell, one step higher each time. */
  private granted(w: Wish): void {
    const { ctx, g, wishes } = this, n = wishes.done, s = this.guests.list.find((x) => x.id === w.who); g.mark('wish', n); { const word = ({ guard: '石', child: '子', cat: 'ねこ', day: '日', night: '月', kettle: 'やかん', all: 'みんなで' } as Readonly<Record<string, string>>)[w.who]; if (word) g.confirm(word, 'wish', { quiet: true }); } { const c = wishes.plate.position; if (wishes.plate.visible) became.wish(c.x, c.y, c.z); } audio.sfx('rin', { gain: 0.6, pitch: [0, 4, 7, 12, 24][n - 1] - 5 }); void ctx.wait(0.5).then(() => { if (ctx.gone) return; if (s) this.guests.deed(s, 'cheer'); else if (w.who === 'kettle') void this.kettle.play('yes'); });
    const line = ({ kachi: 'd4.w.kachi', chika: 'd4.w.chika' } as const)[w.who as 'kachi']; if (line) void ctx.wait(1.8).then(() => { if (!ctx.gone) void g.tell(line); }); if (n === WISHES.length) void this.finale();
  }
  /** The last wish: everybody sings, and once more the picture for the wall. */
  private async finale(): Promise<void> {
    const { ctx, g } = this; this.busy = true; this.band.long = 2; try { await ctx.wait(0.8); this.till.lower(); await ctx.until(() => this.band.together); this.till.away(true); ctx.cam.cut('toast'); this.guests.lift(); became.song(); await ctx.wait(1.4); g.keep('d4song'); await ctx.wait(BAR * 2 - 1.6); this.guests.toast(); became.toast(); await ctx.wait(3.6); ctx.cam.cut('wall'); this.till.stand(true, 1); this.till.away(false); this.band.pose_(); await this.till.emerge(); } finally { this.busy = false; this.till.away(false); } g.mark('wishes'); this.grow(); void g.tell('d4.wishes');
  }
  /** Somebody at the table is greeted: he says the one word that is his. */
  hello(id: string): void { const p = this.band.players.find((x) => x.who !== 'all' && x.ids.includes(id)), w = p && WORD[p.who], s = this.guests.list.find((x) => x.id === id); if (p && w && !this.busy) void this.voice(p.who).say(w, { now: true, hold: 0.8 }); else if (s) this.guests.say(s, 0.5); }
  private voice(who: string): Voice {
    const ids = this.band.players.find((p) => p.who === who)?.ids ?? [], s = this.guests.list.find((x) => ids.includes(x.id)), k = this.kettle; let v = this.voices.get(who);
    if (!v) { v = this.g.speaker({ id: `d4.${who}`, name: who, folk: s?.voice === 'robot' ? 'lantern' : s?.voice ?? 'river', at: s ? { pos: s.body.pos, lift: s.id === 'moka' || s.id === 'night' ? 1.7 : s.id === 'guard' ? 2.4 : s.id === 'karel' ? 9 : 1.15 } : who === 'you' ? { pos: this.her.pos, lift: 1.2 } : { pos: k.pos, lift: 1.0 }, pitch: s?.pitch ?? 0, ...(s?.voice === 'stone' ? { stamps: [[s.at[0] * 0.7 - 0.8, DECK.y + 0.012, 1.72]] as const, stampSize: 0.5, keeps: ['好', '人', '月', '日'] } : {}) }); this.voices.set(who, v); } return v;
  }

  private hints(): void {
    const { g, s } = this, show = async (): Promise<void> => { const a = advice(s); if (!a) return; if (a === 'cross') { const i = this.ctx.items.get('water'); if (i) void this.ctx.app.use(i); return; } if (this.busy) await this.ctx.until(() => !this.busy); await this.till.show(a.stem, a.tail); await this.till.pull(); };
    const h = (id: string, open: () => boolean, at: () => readonly [number, number, number], what: string | (() => string), about: { verb: string; needs: string; kanji: string; funny: string }, does = show, goal?: () => StrId): void => { const thing = (): string => (typeof what === 'string' ? what : what()); g.hint({ id, open, look: () => ({ at: [...at()], thing: thing() }), think: () => ({ a: [...at()], aName: thing(), b: this.till.spot(), bName: 'wheels' }), show: does, about, ...(goal ? { goal } : {}) }); };
    g.names({ 'goal.4-d.a': { pos: this.till.spots.crank }, 'goal.4-d.b': { pos: this.till.spots.tail }, 'goal.4-d.c': [STONES.top[0], STONES.top[1] + 0.6, STONES.top[2] + 1.2] }); // (crank, right wheel, and the stones on the cliff: the picture at the till does not hold them)
    h('open', () => !s.open, () => [-5, 1.6, 0.8], 'shutters', { verb: 'turn a verb', needs: 'the same word with another tail', kanji: '開 from the gate', funny: 'the kettle lifts them by the width of a hand and sits down' }, show, () => (s.how.ake === 'rest' ? 'goal.4-d.a' : 'goal.4-d.b'));
    h('over', () => !s.over, () => (bridge(s) ? [SPRING[0], SPRING[1] + 0.6, SPRING[2]] : [9, 2, 0]), () => (bridge(s) ? 'spring on the other side' : s.how.ochi === 'now' || s.how.ochi === 'both' ? 'falling stones' : 'stones up there'), { verb: 'stop something while it happens', needs: 'let them fall first, then the tail with the crossed arms', kanji: '-', funny: 'a hare runs in the air' }, show, () => (bridge(s) ? 'goal.4-d.e' : s.how.ochi === 'now' || s.how.ochi === 'both' ? 'goal.4-d.d' : 'goal.4-d.c'));
    h('boil', () => s.open && s.over && !s.boiled, () => [KETTLE.fire[0], 1, KETTLE.fire[2]], 'kettle', { verb: 'not wait', needs: 'nothing boils while one looks', kanji: '-', funny: 'it stops when she looks' });
    h('table', () => s.boiled && !s.out, () => [TABLE.in[0], 0.8, TABLE.in[2]], 'long table', { verb: 'the same again', needs: 'she knows it already', kanji: '-', funny: 'by a finger’s breadth' });
    h('two', () => s.out && !s.two, () => [TABLE.out[0], 0.7, TABLE.out[2]], 'cup', { verb: 'invite', needs: 'the tail with two figures', kanji: '-', funny: '-' }, show, () => (s.sip ? 'goal.4-d.i' : 'goal.4-d.h'));
    h('come', () => s.two && !s.here, () => [this.p.bends[6][0], this.p.bends[6][1], this.p.bends[6][2]], 'way up', { verb: 'turn a verb', needs: 'he will never arrive if one watches him', kanji: '来 from the Letter', funny: 'he turns round' });
    h('tea', () => s.here && !s.cheers, () => [TABLE.out[0], 1, TABLE.out[2]], 'long table', { verb: 'choose the other tail', needs: 'what has worked every time is wrong now, and what did nothing is right', kanji: '休', funny: 'fifteen empty cups' }, show, () => (s.rested && s.how.yasumi === 'done' ? 'goal.4-d.l' : 'goal.4-d.k'));
    // not a riddle she has to solve: whoever asks the fox at the table gets one wish after another
    h('wish', () => this.toy && !!this.wishes.now, () => { const p = this.wishes.plate.position; return [p.x, p.y, p.z]; }, 'two small pictures', { verb: 'make a sentence', needs: 'who, what and how: three wheels, two small pictures', kanji: '石 子 日 月 on the third wheel, 開 見 言 休 on the first', funny: 'the kettle says that it was the one who opened the shutters' }, async () => { const w = this.wishes.now; if (!w) return; if (this.busy) await this.ctx.until(() => !this.busy); this.till.pick(w.who); await this.ctx.wait(0.5); await this.till.show(w.verb, w.tail); await this.till.pull(); });
  }
  /** How far the morning has come: every word that has been understood lets the sun climb a little. */
  private get late(): number { const s = this.s; return s.cheers ? 1 : s.rested ? 0.80 : s.here ? 0.70 : s.two ? 0.56 : s.out ? 0.48 : s.boiled ? 0.34 : s.over ? 0.24 : s.hung ? 0.16 : s.open ? 0.08 : 0; }
  private async dawn(seconds = 5): Promise<void> { const from = this.hour, to = this.late; if (from === to) return; this.hour = to; await this.ctx.tween(seconds, (k) => { if (this.hour === to) this.light(from + (to - from) * k); }, ease.soft); }
  private readonly mix = { sunPitch: 0, sunYaw: 175.8, light: [0, 0, 0] as [number, number, number], shade: [0, 0, 0] as [number, number, number], fog: [0, 0, 0] as [number, number, number] };
  light(k: number): void {
    this.sky.hour(k); const m = this.mix, c = (o: [number, number, number], a: readonly number[], b: readonly number[]): void => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * k; };
    m.sunPitch = 11 + 9 * k; c(m.light, LIGHT[0], LIGHT[1]); c(m.shade, SHADE[0], SHADE[1]); c(m.fog, FOG[0], FOG[1]); this.ctx.mood.set(m);
  }
  /** Reads the save, and puts everything as it was. */
  restore(is: (k: string) => string | number | boolean | undefined): void {
    const s = this.s; for (const f of FACTS) s[f] = !!is(f); for (const id of Object.keys(s.how) as StemId[]) { const h = is(`how.${id}`); if (typeof h === 'string') s.how[id] = h as How; } if (s.here && s.how.ki === 'rest') s.how.ki = 'done';
    const r = this.ctx.reveal, t = this.till; t.stems = stems(s); t.tails = tails(s); const a = advice(s), [v0, t0, w0] = String(is('wheels') ?? '').split(':'), known = t.stems.includes(v0 as StemId); t.lay(known ? v0 : a && a !== 'cross' ? a.stem : 'ake', known && t.tails.includes(t0 as Tail) ? (t0 as Tail) : 'ます'); { const next = String(is('next') ?? ''); if (next && !s.cheers && t.stems.includes(next as StemId)) t.lay(next, 'ます'); } this.verbs.jump(); this.way.on = bridge(s);
    r.set(C.till, 1); r.set(0, s.hung ? 1 : s.open ? 0.35 : 0); r.set(C.house, s.open ? 1 : 0); r.set(C.slope, s.hung ? 1 : 0); this.sky.wet(s.hung ? 1 : 0); this.sky.from(0.42, -0.10); this.hour = this.late; this.light(this.hour); r.set(C.hearth, s.boiled ? 1 : 0); r.set(C.table, s.out ? 1 : 0); r.set(C.people, s.here ? 1 : 0); r.set(C.hills, s.hung ? 1 : 0); if (s.cheers) { this.wishes.done = is('wishes') ? WISHES.length : Math.max(0, Math.min(WISHES.length - 1, Number(is('wish') ?? 0) || 0)); /* (whoever left before the last song, or in a version with seven wishes, still has it before her) */ const table = (VERBS as readonly string[]).includes(v0) && !!w0; this.wishes.soon(); void this.play(true, false); if (table) { t.lay(v0, t0 as Tail); t.pick(w0, true); } const b = is('band'); if (typeof b === 'string' && b) { this.band.load(b); this.name(); } } this.shot = this.toy ? 'wall' : shotOf(s, t.verb as StemId); if (!s.fell && !s.open) this.shot = 'main'; this.stand(this.shot === 'wall');
  }
  update(dt: number): void {
    this.sky.update(dt); this.till.update(dt); this.verbs.update(dt); this.guests.update(dt); if (this.guests.shown) this.band.update(dt); this.wishes.on = this.toy && this.guests.shown && !this.busy; this.wishes.update(dt); this.smoke(dt); if (dt > 0) { this.shade(); this.seek(dt); this.lead(); } if (this.sitting && this.her.walking) this.sit(false); const h = this.her.pos, k = this.kettle.pos; if (dt > 0 && this.s.how.ochi === 'held') { this.perched(); this.verbs.tread(h.x, h.z, h.y); if (k.x > 5) this.verbs.tread(k.x, k.z, k.y); }
  }
  /** Which cups steam. 0..14 the table, 15 the kettle, 16 the smoke hole. */
  private smoke(dt: number): void {
    const { s, steam } = this, h = s.how, hot = h.waki !== 'not' && h.waki !== 'held', out = h.hakobi === 'done' || h.hakobi === 'both', full = this.guests.shown && hot && h.nomi !== 'done'; for (let i = 0; i < 15; i++) steam.set(i, out && hot && (full || (!this.guests.shown && (i === 14 ? h.nomi === 'now' || h.nomi === 'both' : i === SECOND && h.nomi === 'both'))) ? 1 : 0);
    steam.set(15, h.waki === 'done' ? 1 : h.waki === 'now' && this.kettle.boil > 0.1 ? 0.35 : 0); steam.set(16, h.waki === 'done' ? 0.8 : h.waki === 'now' ? 0.3 : 0); for (let i = 0; i < 15; i++) steam.up[i] = this.verbs.lifted[i]; steam.sun.w = 0.35 + 0.65 * this.hour; steam.update(dt);
  }
  /** For pictures and films: as if she had done all this. pose('open,hung,over', { ake: 'done' }) */
  pose(facts: string, how: Partial<Record<StemId, How>> = {}, front?: StemId, tail: Tail = 'ます'): void { const f = new Set(facts.split(',')), m: Record<string, string | boolean> = {}; for (const x of f) m[x] = true; for (const k in how) m[`how.${k}`] = how[k as StemId]!; this.verbs.how.ki = this.verbs.how.hakobi = 'rest'; this.restore((k) => m[k]); if (front) this.till.lay(front, tail); }
  /** The picture that belongs to the wheel, at once. The first time: from far away, and then closer. */
  first(): void { this.ctx.cam.cut(this.g.is('card') ? this.shot : 'vista'); if (store.get('a4d.sit') === true || (this.shot === 'wall' && this.her.pos.z > 3)) this.sit(true); }
  async arriveHere(): Promise<void> { const { ctx, g } = this; if (g.is('card')) return; g.mark('card'); void this.her.walkTo([3.9, 0, 7.2], { face: [0, 0, -1] }); await g.card(); void g.tell('d4.arrive'); if (this.shot === 'main') await ctx.cam.play('main', 4.2, ease.inOut); /* she may have been at the wheels already */ g.show('tail', { to: 'till:crank', until: () => this.till.touched || this.s.how.ake !== 'rest', after: 0.8 }); }
}
/** Where one sees what a verb does. Tea and rest are seen from near: the same picture, first with her alone at a table for fifteen, and then with everybody. */
const shotOf = (s: State, stem: StemId): ShotId => ((s.out && (stem === 'nomi' || stem === 'yasumi')) || (stem === 'waki' && s.here && s.how.hakobi === 'done') /* the kettle sits at the table then */ ? 'wall' : STEM_SHOT[stem]);
/** Whoever does this moves with every single sound, so that one sees who it is. */
const SHAKES: ReadonlySet<VerbId> = new Set<VerbId>(['tataki', 'odori', 'warai', 'tabe', 'ake']);
const LIGHT = [[0.96, 0.84, 0.82], [1.0, 0.955, 0.87]], SHADE = [[0.64, 0.65, 0.85], [0.79, 0.765, 0.93]], FOG = [[0.93, 0.82, 0.82], [1.0, 0.92, 0.80]];
export { SHOTS };
