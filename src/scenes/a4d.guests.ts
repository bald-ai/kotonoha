/**
 * IV-D: who comes to breakfast. Nobody ever walks in: when the till says 来ました they are here, and have been for a while.
 * Fifteen cups, fifteen seats: nine along the far side, two at each end, and on our side she, with the kettle and the fox.
 */
import type { Actor } from '../core/actor';
import { audio } from '../audio/index.ts';
import { Cat, Child, DayKeeper, Frog, Gama, Kachi, Karel, LanternOne, LOOKS, NightKeeper, type Fox } from '../chars';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import type { V3 } from '../kit/geo';
import { Guard } from './a1s3.guard';
import { StoneDog } from './a1d.dog';
import { Tanuki } from './a2d.tanuki';
import type { Kettle } from './a4d.kettle';
import { C, CUPS, DECK, SECOND, TABLE } from './a4d.plan';
import type { How } from './a4d.rules';

/** What everybody can do at a table, whatever kind of body they have. */
export type Deed = 'sit' | 'sleep' | 'wake' | 'talk' | 'laugh' | 'clap' | 'sip' | 'cross' | 'cheer' | 'yawn' | 'look' | 'nod' | 'wave' | 'knock' | 'dance' | 'call' | 'surprise' | 'stare' | 'sing' | 'chew' | 'listen' | 'hold' | 'tip' | 'drum';
type Acts = Partial<Record<Deed, string>>;
const FOLK: Acts = { sit: 'sit', sleep: 'sleep', wake: 'wake', talk: 'talk', laugh: 'laugh', clap: 'clap', sip: 'sip', cross: 'cross', cheer: 'joy', yawn: 'yawn', look: 'look', nod: 'nod', wave: 'wave', knock: 'knock', dance: 'dance', call: 'call', surprise: 'surprise', stare: 'think', sing: 'call', chew: 'talk', listen: 'listen', hold: 'holdOut', tip: 'tip' };
const FROG: Acts = { ...FOLK, sing: 'sing', cheer: 'cheer' };
const LAMP: Acts = { sit: 'sit', sleep: 'sleep', wake: 'surprise', talk: 'talk', laugh: 'laugh', clap: 'clap', sip: 'drink', cross: 'droop', cheer: 'cheer', yawn: 'yawn', look: 'look', nod: 'nod', wave: 'wave', knock: 'fan', dance: 'jump', call: 'whistle', surprise: 'surprise', stare: 'lean', sing: 'whistle', chew: 'eat', listen: 'huh', hold: 'hold', tip: 'yawn' };
const CAT: Acts = { sit: 'sit', sleep: 'sleep', wake: 'stretch', talk: 'blink', laugh: 'yawn', clap: 'knead', sip: 'wash', cross: 'loaf', cheer: 'stretch', yawn: 'yawn', look: 'look', nod: 'blink', wave: 'wash', knock: 'shove', dance: 'knead', call: 'yawn', surprise: 'look', stare: 'stand', sing: 'yawn', chew: 'wash', listen: 'look', hold: 'sit', tip: 'yawn' };
/** He is too big for the table: he stands in the clouds and looks in over the edge. Asleep he sits down, and then one sees only his cap. */
const ROBOT: Acts = { sit: 'stand', sleep: 'off', wake: 'jerk', talk: 'spell', laugh: 'happy', clap: 'happy', sip: 'nod', cross: 'off', cheer: 'happy', yawn: 'snow', look: 'me', nod: 'nod', wave: 'wave', knock: 'pat', dance: 'wag', call: 'spell', surprise: 'jerk', stare: 'stand', sing: 'spell', chew: 'nod', listen: 'you', hold: 'stand', tip: 'nod' };
/** He drums on his belly for as long as somebody lets him (Band). */ const TANUKI: Acts = { ...FOLK, drum: 'drum' };
const DOG: Acts = { sit: 'lie', sleep: 'lie', wake: 'shake', talk: 'bark', laugh: 'tilt', clap: 'tilt', sip: 'sniff', cross: 'lie', cheer: 'shake', yawn: 'sneeze', look: 'tilt', nod: 'tilt', wave: 'bark', knock: 'drop', dance: 'crouch', call: 'bark', surprise: 'sneeze', stare: 'sit', sing: 'bark', chew: 'sniff', listen: 'tilt', hold: 'sit', tip: 'tilt' };
const STONE: Acts = { sit: 'stand', sleep: 'sleep', wake: 'jolt', talk: 'mumble', laugh: 'both', clap: 'both', sip: 'warm', cross: 'cross', cheer: 'both', yawn: 'yawn', look: 'feel', nod: 'salute', wave: 'wave', knock: 'stamp', dance: 'both', call: 'point', surprise: 'jolt', stare: 'doze', sing: 'mumble', chew: 'mumble', listen: 'feel', hold: 'warm', tip: 'tip' };

interface Body extends Actor { settle(a: string): unknown; play(a: string, o?: { speed?: number; times?: number }): Promise<boolean>; relax(): void; readonly act: string | null }
export interface Seated { readonly id: string; readonly body: Body; readonly acts: Acts; /** where, on the ground beside the table */ readonly at: V3; readonly yaw: number; /** the cup */ readonly seat: number; readonly voice: 'stone' | 'river' | 'lantern' | 'robot'; readonly pitch: number }

/** Seats 0..8 far side from left to right, 9 10 left end, 11 12 right end, 13 the kettle, 14 she. */
const X0 = -2.9, DX = 0.725;
const seatAt = (i: number): V3 => { const [x, , z] = TABLE.out, y = DECK.y + 0.06; return i < 9 ? [x + X0 + i * DX, y, z - 0.86] : i === 9 ? [x - 3.05, y - 0.06, z - 1.95] : i === 10 ? [x - 3.75, y, z + 0.45] : i === 11 ? [x + 3.12, DECK.y + TABLE.h, z + 0.02] : i === 15 ? [6.7, -6.95, -7.5] : i === 16 ? [3.45, 0, 2.95] : [x + 3.8, y, z + 0.42]; };

/** Nobody works while he is not here, and at the far side of a table every other picture is enough. */
function lazy(b: Actor, n: number): void { const full = b.update.bind(b); let owed = 0, turn = n & 1; b.update = (dt: number): void => { if (!b.visible) return; if (dt === 0) { full(0); return; } owed += dt; turn ^= 1; if (turn) { full(owed); owed = 0; } }; }

export class Guests {
  readonly list: Seated[] = []; shown = false; private how: How = 'rest'; private tea: How = 'rest'; private t = 0; private mood: 'story' | 'asleep' | 'awake' | 'stare' | 'lean' = 'story'; private next = 0; private turn = 0;
  /** Cups that stand the right way up. */ private readonly up: boolean[] = Array.from({ length: CUPS }, () => false);
  onChange: () => void = () => { /* the cups */ };
  constructor(readonly ctx: SceneCtx, readonly kettle: Kettle, readonly fox: () => Fox | null) {}
  build(): void {
    const w = { word: C.people }, A = (id: string, body: Actor, acts: Acts, seat: number, voice: Seated['voice'], pitch: number, yaw = 0): void => { const at = seatAt(seat); this.ctx.actor(body, at, yaw); body.nav = null; body.visible = false; body.greets = true; lazy(body, this.list.length); this.list.push({ id, body: body as Body, acts, at, yaw, seat, voice, pitch }); };
    A('guard', new Guard(w), STONE, 9, 'stone', -9, 0.12);
    A('day', new DayKeeper(w), FOLK, 0, 'stone', -3); A('moka', new LanternOne({ ...LOOKS.moka, word: C.people }, 'moka'), LAMP, 2, 'lantern', -7); A('child', new Child(w), FOLK, 1, 'stone', 6);
    const kachi = new Kachi(w); kachi.cupboard = false; A('kachi', kachi, FOLK, 3, 'river', -2);
    A('ka', new Frog('か', w), FROG, 4, 'river', 9); A('e', new Frog('え', w), FROG, 5, 'river', 5); A('ru', new Frog('る', w), FROG, 6, 'river', 0);
    A('night', new NightKeeper(w), FOLK, 7, 'stone', -5); A('chika', new LanternOne({ ...LOOKS.chika, word: C.people }, 'chika'), LAMP, 8, 'lantern', 4);
    A('gama', new Gama(w), FOLK, 12, 'river', -4, -0.9); A('cat', new Cat(w), CAT, 11, 'lantern', 3, -0.6);
    if (store.is('a2d.found')) A('tanuki', new Tanuki(w), TANUKI, 10, 'river', -1, 0.75); // she has met him in the wood of lanterns; he has brought nobody, and eats for three
    if (store.is('a1d.seen')) { const dog = StoneDog.make(C.people); dog.still = 0; dog.crust = 1; dog.wag = 0.25; dog.scale = 1.35; dog.timeScale = 0.85; dog.eyeLevel = 1.1; A('dog', dog, DOG, 16, 'stone', -7, -0.42); } // as long as its sign says so: today it is a dog of the size one can pat
    for (const s of this.list) if (['child', 'ka', 'e', 'cat'].includes(s.id)) for (const p of s.body.puppets) p.shadow.removeFromParent(); // (theirs fall into the shadow of the table anyway)
    const karel = new Karel(w); karel.pole = false; karel.heart = 1; karel.beam = 0.4; A('karel', karel, ROBOT, 15, 'robot', -12, -0.12); for (const p of karel.puppets) p.shadow.removeFromParent(); // (his shadow falls into the clouds)
  }
  seatX(i: number): number { return i < 9 ? X0 + i * DX : i === 9 ? -3.05 : i === 10 ? -3.0 : i === 11 ? 2.52 : i === 12 ? 2.95 : i === 13 ? -1.55 : 0; }
  seatZ(i: number): number { return i < 9 ? -0.27 : i === 9 ? -0.12 : i === 11 ? 0.17 : i === 10 || i === 12 ? 0.22 : 0.27; }
  turned(i: number): boolean { return !this.up[i]; }
  /** Nobody is here yet: her cup, and perhaps a second one. */
  alone(how: How): void { if (this.shown) return; this.up.fill(false); this.up[14] = how !== 'rest'; this.up[SECOND] = how === 'both'; }
  deed(s: Seated, d: Deed, forGood = false): void { const a = s.acts[d]; if (!a) return; if (forGood) { s.body.relax(); s.body.settle(a); } else void s.body.play(a); }
  perform(s: Seated, d: Deed, speed: number, times = 1): void { const a = s.acts[d]; if (a) void s.body.play(a, { speed, times }); }
  /** In the toy nobody falls asleep by himself. */ jam(): void { this.mood = 'awake'; this.tea = 'rest'; this.all('sit'); }
  say(s: Seated, gain = 0.4, pitch = 0): void { audio.sfx('say', { who: s.voice, pitch: s.pitch + pitch, gain, pan: Math.max(-0.7, Math.min(0.7, s.at[0] / 6)) }); }

  show(here: boolean, live: boolean): void {
    if (here === this.shown) return; this.shown = here; for (const s of this.list) s.body.visible = here; this.up.fill(here); if (!here) this.up[14] = true;
    if (here) { this.t = 0; this.next = 0; this.mood = this.how === 'done' ? 'awake' : live ? 'story' : 'asleep'; this.all(this.mood === 'asleep' ? 'sleep' : 'sit'); } this.onChange();
  }
  private all(d: Deed): void { for (const s of this.list) this.deed(s, d, true); }
  /** 休み: have they rested? */
  rest(how: How, live: boolean): void {
    this.how = how; this.turn = 0; if (!this.shown) return; this.next = 0; this.t = 0;
    if (how === 'done') { this.mood = 'awake'; this.all('sit'); if (live) for (const s of this.list) this.deed(s, 'wake'); }
    else if (how === 'now') { this.mood = 'asleep'; this.all('sleep'); } else if (how === 'not' || how === 'held') { this.mood = 'stare'; this.all('stare'); } else if (how === 'both') { this.mood = 'lean'; this.all('sleep'); }
  }
  /** のみ with everybody here. */
  drink(how: How, live: boolean): void {
    this.tea = how; this.turn = 0; this.t = 0; if (how === 'done' && live && this.mood !== 'asleep') for (const s of this.list) this.deed(s, 'nod');
    if (how === 'both' && live && this.mood !== 'awake') { for (const s of this.list) this.deed(s, 'tip'); } // they lift their cups in their sleep. It is not the same
    if ((how === 'not' || how === 'held') && this.mood === 'awake') this.all('cross'); else if (this.mood === 'awake') this.all('sit'); this.onChange();
  }
  /** The cups go up: 0 on the table … 1 in the air. They follow one after another from the middle outwards. */
  private up_ = 0; private want = 0; get lifting(): boolean { return this.up_ !== this.want; }
  raised(i: number): number { const d = Math.abs(this.seatX(i)) * 0.09, x = Math.max(0, Math.min(1, this.up_ * 1.3 - d)); return x * x * (3 - 2 * x); }
  lift(): void { this.want = 1; for (const s of this.list) this.deed(s, 'hold', true); }
  toast(): void { this.want = 0; for (const s of this.list) { this.deed(s, 'sit', true); this.deed(s, 'sip'); } }
  /** Something has happened over there: heads turn. */
  glance(at: V3): void { if (!this.shown || this.mood === 'asleep' || this.mood === 'lean') return; for (const s of this.list) s.body.lookAt(at); void this.ctx.wait(2.4).then(() => { for (const s of this.list) s.body.lookAt(null); }); }
  all_(d: Deed): void { if (this.shown && this.mood !== 'asleep') for (const s of this.list) this.deed(s, d); }
  /** In the toy those who have nothing to do nod along, one half of them on one beat and the other half on the next. */
  bob(beat: number, busy: (id: string) => boolean): void { for (let i = 0; i < this.list.length; i++) { const s = this.list[i]; if (((i + beat) & 1) === 0 && s.seat < 15 && !s.body.act && !busy(s.id)) s.body.hop(0.035); } }
  /** 来ましょう with everybody here: they come. One seat further. */ private round = 0;
  shuffle(): void { const far = this.list.filter((s) => s.seat < 9); this.round++; audio.sfx('step', { on: 'wood', gain: 0.5 }); for (let i = 0; i < far.length; i++) { const s = far[i], to = seatAt((s.seat + this.round) % 9), a = s.body.pos.x, b = to[0], d = i * 0.05; void this.ctx.wait(d).then(() => this.ctx.tween(0.45, (k) => { s.body.pos.x = a + (b - a) * k; s.body.pos.y = to[1] + Math.sin(k * Math.PI) * (Math.abs(b - a) > 2 ? 0.8 : 0.22); })); } }
  /** The first look: whoever the camera comes to does something. `sec` = how long it takes from one end of the table to the other. */
  greet(sec: number): void {
    const does: Readonly<Record<string, Deed>> = { guard: 'nod', day: 'wave', child: 'laugh', moka: 'yawn', kachi: 'chew', ka: 'talk', e: 'laugh', ru: 'clap', night: 'look', chika: 'talk', cat: 'yawn', gama: 'wave', karel: 'wave', tanuki: 'laugh', dog: 'wave' };
    for (const s of this.list) { const k = Math.max(0, Math.min(1, (s.at[0] + 3.3) / 8.0)); void this.ctx.wait(0.35 + k * sec * 0.86).then(() => { if (this.ctx.gone || !this.shown) return; this.deed(s, does[s.id] ?? 'nod'); this.say(s, 0.34); }); }
  }
  /** The story begins again from here. */ again(): void { this.t = this.turn = 0; }
  /** They are here, but nobody has turned round yet. */ unseen(yes: boolean): void { for (const s of this.list) s.body.visible = !yes && this.shown; }
  asleep(): boolean { return this.shown && this.mood === 'asleep' && this.next >= this.list.length; }
  update(dt: number): void {
    if (this.up_ !== this.want) { const d = dt * (this.want ? 0.9 : 1.6); this.up_ = this.want ? Math.min(1, this.up_ + d) : Math.max(0, this.up_ - d); } if (!this.shown) return; this.t += dt; const l = this.list;
    if (this.mood === 'story') { // somebody is telling a story, somebody laughs; and then, one after another, their heads sink
      if (this.t > 9.5) { this.mood = 'asleep'; this.t = 0; this.next = 0; } else if (this.t > this.turn) { this.turn += 0.55; const s = l[(this.turn * 7.3 | 0) % l.length]; this.deed(s, (this.turn * 13 | 0) % 3 ? 'talk' : 'laugh'); this.say(s, 0.3); } return;
    }
    if (this.mood === 'asleep' && this.next < l.length) { if (this.t > 0.42) { this.t = 0; const s = l[(this.next++ * 5) % l.length]; this.deed(s, 'sleep', true); if (this.next % 3 === 0) audio.sfx('snore', { gain: 0.3, pitch: s.pitch * 0.5, pan: s.at[0] / 7 }); } return; }
    if (this.mood === 'awake' && this.tea === 'now' && this.t > 0.5) { this.t = 0; const s = l[(this.turn++ * 5) % l.length]; this.deed(s, 'sip'); }
  }
}
