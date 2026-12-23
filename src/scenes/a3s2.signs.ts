/**
 * III-2: signs made of lamps, and the shops that obey them (docs/acts/act3.md §1.1, §4.5).
 *
 * A sign is a board with one socket for each letter. What its lamps say is what its shop does: after every change it is read again. Swap two signs
 * and both keepers do with their things whatever is written over their doors. Take a lamp out and look what is left.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import type { Lamp } from '../game/lamps';
import type { V2, V3 } from '../kit/geo';
import { hiddenIn, LOANWORDS, type Loanword } from '../lang';
import type { Thing } from './a3s2.goods';
import type { Town } from './a3s2.crew';
import { onShop, SHOPS, UP } from './a3s2.plan';
import type { Verb } from './a3s2.windows';

export interface Place { at: V3; yaw?: number; lean?: number; roll?: number }
export interface Sign {
  /** The word it was made for. */ readonly word: string; readonly size: number; readonly lead: number;
  readonly lamps: (Lamp | null)[]; /** where its sockets are now */ readonly spots: readonly Vector3[]; readonly board: Thing & { width: number };
  /** Over which shop, or where else. */ where: number | 'home' | 'hand' | 'air' | 'fixed';
  home: Place; /** its lamps burn */ on: boolean;
}
/** What is in a window: a picture, and what its keeper does when the sign is right. */
export interface Shop { own: string; it: string; verb: Verb; open: boolean; next: number; mood: Verb; quiet: number }

const ROSE = '#ff86a8', HUES = [ROSE, '#ff9a72', '#ff86a8', '#f59bd0'];
/** Words that a missing or a wrong lamp leaves behind: another picture in the window, another verb. */
const LEFT: Readonly<Record<string, { it?: string; verb: Verb }>> = {
  カメ: { it: 'turtle', verb: 'walk' }, マト: { it: 'target', verb: 'dart' }, スキ: { it: 'heart', verb: 'love' }, ホタル: { verb: 'gaze' }, パン: { it: 'loaf', verb: 'eat' }, アノ: { verb: 'shy' }, カラ: { verb: 'miss' },
};
const NOBODY = { it: '', verb: 'miss' } as const;
const WORD = new Map<string, Loanword>(LOANWORDS.map((w) => [w.kata, w]));
/** What a sign tells a keeper to do. */
export function verbOf(word: string): Verb {
  const w = WORD.get(word); if (!w) return 'read'; if (word === 'カメラ') return 'look'; if (word === 'スキー') return 'ride';
  for (const t of w.tags) { if (t === 'food') return 'eat'; if (t === 'drink') return 'drink'; if (t === 'clothes') return 'wear'; if (t === 'music') return 'play'; if (t === 'travel' || t === 'machine') return 'ride'; if (t === 'animal' || t === 'myth') return 'stroke'; if (t === 'play') return 'throw'; if (t === 'letter') return 'write'; if (t === 'home' || t === 'place') return 'sleep'; }
  return 'look';
}
const v = new Vector3();
/** What the pianist plays, over and over: eight notes, each the sound of one kana. */
const SCALE = ['コ', 'ア', 'イ', 'オ', 'エ', 'ア', 'ウ', 'イ'] as const;

export class Signs {
  readonly list: Sign[] = []; readonly shops: Shop[];
  /** The lamp in her hand, and the socket she took it from. */ away: { lamp: Lamp; from: Sign; i: number } | null = null;
  /** The turtle has gone for a walk: カメ finds an empty window. */ strolled = false;
  /** Somebody waits for a change of this sign (gate, hut, plate). */ readonly watch = new Map<Sign, () => void | Promise<void>>();
  /** A shop has changed what it does. */ changed: (i: number, text: string) => void = () => { /* set by the scene */ };
  /** Goes up whenever a lamp has changed its socket. */ rev = 0;
  private flick = 0; private wobble = 0;
  constructor(readonly t: Town, readonly own: readonly { own: string; it: string }[]) { this.shops = own.map((o) => ({ ...o, verb: verbOf(o.own), open: false, next: 0, mood: 'nap', quiet: 0 })); }

  /** One more shop: its own word and the picture that belongs to it. */
  add(own: string, it: string): void { this.shops.push({ own, it, verb: verbOf(own), open: false, next: 0, mood: 'nap', quiet: 0 }); }

  // ───────────────────────────────────────── making and moving

  /** `gaps` = sockets that are empty from the start. */
  make(word: string, size: number, word63: number, home: Place, k: { mark?: string; gaps?: readonly number[]; fixed?: boolean; hue?: string } = {}): Sign {
    const { t } = this, cs = [...word], board = t.goods.board(cs.length, size, word63, k.mark), n = this.list.length;
    const s: Sign = { word, size, lead: k.mark ? size * 0.92 : 0, board, where: k.fixed ? 'fixed' : 'home', home, on: false, spots: cs.map(() => new Vector3()), lamps: cs.map((c, i) => (k.gaps?.includes(i) ? null : t.letters.add(c, { at: home.at, size: size * 0.95, word: word63, color: k.hue ?? HUES[n % HUES.length], lit: 0, tag: word }))) };
    this.list.push(s); this.rev++; this.lay(s, home); return s;
  }
  /** Middle of a socket in the world. */
  socket(s: Sign, i: number, out: Vector3): Vector3 { return s.board.on(s.lead / 2 + (i - (s.lamps.length - 1) / 2) * s.size * 1.04, 0, 0.075, out); }
  show(s: Sign): void { const b = s.board; b.show(); s.lamps.forEach((l, i) => { const q = this.socket(s, i, s.spots[i]); if (!l) return; l.pos.copy(q); l.yaw = b.yaw; l.lean = b.lean; l.size = s.size * 0.95 * b.grow; l.touch(); }); }
  lay(s: Sign, p: Place): void { const b = s.board; b.pos.set(...p.at); b.yaw = p.yaw ?? 0; b.lean = p.lean ?? 0; b.roll = p.roll ?? 0; this.show(s); }
  hook(i: number): Place { const p = SHOPS[i]; return { at: onShop(i, 0, p.sign.y, p.sign.z) }; }
  /** Flies in an arc; ends exactly there. */
  async move(s: Sign, to: Place, seconds = 0.7, up = 0.8, spin = 0.2): Promise<void> {
    const b = s.board, a = b.pos.clone(), y = b.yaw, l = b.lean, r = b.roll, y1 = to.yaw ?? 0, l1 = to.lean ?? 0, r1 = to.roll ?? 0;
    await this.t.ctx.tween(seconds, (k) => { b.pos.set(a.x + (to.at[0] - a.x) * k, a.y + (to.at[1] - a.y) * k + Math.sin(k * Math.PI) * up, a.z + (to.at[2] - a.z) * k); b.yaw = y + (y1 - y) * k + Math.sin(k * Math.PI) * spin; b.lean = l + (l1 - l) * k; b.roll = r + (r1 - r) * k; this.show(s); }); this.t.ctx.app.shadows.dirty = true; // its shadow comes along when it hangs still
  }
  /** Over her head. */
  carry(s: Sign, back: () => void): void { s.where = 'hand'; this.t.carry({ kind: 'board', id: s.word, up: 1.66, ahead: 0.02, back, follow: (x, y, z) => { if (s.where !== 'hand') return; s.board.pos.set(x, y, z); s.board.yaw = s.board.lean = s.board.roll = 0; this.show(s); } }); }
  at(i: number): Sign | null { for (const s of this.list) if (s.where === i) return s; return null; }
  text(s: Sign): string { let x = ''; for (const l of s.lamps) if (l) x += l.char; return x; }
  /** Read out: her finger goes along the letters. */
  async read(s: Sign, where: string): Promise<void> { const { t } = this; t.g.saw(this.text(s), where); for (const l of s.lamps) { if (!l) continue; const was = l.lit; audio.beat(l.char, 0.5, t.pan(l.pos.x)); void t.glow(l, Math.max(0.8, was), 0.1).then(() => t.glow(l, was, 0.5)); await t.ctx.wait(0.14); } }

  // ───────────────────────────────────────── a shop obeys

  /** A shop is awake from now on. */
  open(i: number): void { const s = this.shops[i]; s.open = true; s.next = 6 + i; }
  /** What stands over this door now, and what follows from it. */
  obey(i: number, quiet = false): void {
    const { t } = this, w = t.windows, shop = this.shops[i], s = this.at(i); if (!shop.open) return; shop.quiet = quiet ? 3 : 0;
    if (!s) { shop.mood = 'gaze'; w.act(i, 'gaze'); w.light(i, 0.55, 0.5); w.sign(i, 0); return; }
    const text = this.text(s), left = text === 'カメ' && this.strolled ? NOBODY : LEFT[text], same = text === shop.own, whole = WORD.has(text), real = whole || !!left || hiddenIn(s.word).some((h) => h.kata === text);
    w.light(i, 1, 0.4); for (const l of s.lamps) if (l) void t.glow(l, real ? 1 : 0.22, 0.25); w.sign(i, real ? 1 : 0.3); if (!real) audio.sfx('buzz', { gain: 0.35, pan: t.pan(SHOPS[i].at[0]) });
    const verb: Verb = left ? left.verb : same ? shop.verb : whole ? verbOf(text) : 'read', it = left?.it ?? shop.it; shop.mood = same ? 'idle' : verb; shop.next = same ? 3.2 : 0;
    if (w.list[i].it !== it && !(quiet && w.list[i].it === '')) { w.thing(i, it, true); if (!quiet) audio.sfx('page', { gain: 0.4 }); } else w.thing(i, it);
    w.act(i, verb); this.changed(i, text);
  }
  /** Every frame: right shops work a little and rest a little; the loose lamp. */
  update(dt: number): void {
    const { t } = this, w = t.windows; for (let i = 0; i < this.shops.length; i++) { const s = this.shops[i]; if (!s.open || s.mood !== 'idle') continue; s.next -= dt; if (s.next > 0) continue; const work = w.list[i].verb === 'idle'; w.act(i, work ? s.verb : 'idle'); s.next = work ? 7.2 + (i % 3) * 1.7 : 4.5 + (i % 4) * 1.6; }
    this.loose(dt);
  }
  /** ラ sits badly in its socket. Every few seconds it goes out, and for that moment one can see what is left. */
  private loose(dt: number): void {
    const { t } = this, s = this.list[0], l = s?.lamps[2]; if (!l || !s.on || t.busy || !this.blinks || s.where === 'hand' || s.where === 'air') return; const w = t.windows, i = s.where as number, cam = this.shops[i]?.it === 'camera';
    this.flick += dt; const u = this.flick % 3.3, k = u < 2.3 ? 1 : u < 2.38 ? 0.3 : u < 2.5 ? 0.9 : u < 2.56 ? 0.1 : u < 2.66 ? 0.7 : u < 3.12 ? 0.03 : 0.8; this.wobble = u > 2.2 ? Math.sin(u * 40) * 0.13 * (3.3 - u) : 0.09;
    if (Math.abs(l.lit - k) > 0.01 || u > 2.2) { l.lit = k; l.roll = this.wobble; l.touch(); }
    if (cam && this.shops[i].open && this.text(s) === 'カメラ') { const out = k < 0.05; if (out !== this.dark) { this.dark = out; w.thing(i, out ? 'turtle' : 'camera'); if (out && Math.abs(t.her.pos.x - SHOPS[i].at[0]) < 11 && t.her.pos.y < 1) audio.sfx('buzz', { gain: 0.16, pitch: 7, pan: t.pan(SHOPS[i].at[0]) }); } }
  }
  /** Somebody has hit it: it burns for this long, then it goes out again. */ steady(seconds: number): void { this.flick = 2.3 - Math.min(2.2, seconds); }
  /** Does it flicker already? */ blinks = false; private dark = false;

  // ───────────────────────────────────────── lamps out, lamps in

  /** Letters can be taken from signs that burn, and wherever she has put them herself. */
  free(s: Sign, i: number): boolean { const l = s.lamps[i]; return !!l && !this.t.busy && (s.on || l.tag !== s.word); }
  stand(s: Sign): V2 { const p = s.board.pos; return p.y > UP + 0.6 && s.where !== 'fixed' ? [p.x, p.z + 1.25] : [p.x, p.z + 1.5]; }
  async take(s: Sign, i: number): Promise<void> {
    const { t } = this, l = s.lamps[i]; if (!l || !this.free(s, i)) return; if (t.hand) t.back(); const { her } = t;
    s.lamps[i] = null; this.rev++; this.away = { lamp: l, from: s, i }; void her.play('grab'); audio.sfx('screw', { pan: t.pan(l.pos.x) }); audio.beat(l.char, 0.7); l.roll = 0; t.busy = true; const j = this.after(s);
    try { await t.ctx.wait(0.22); void t.glow(l, 0.55, 0.3); await l.fly({ at: [her.pos.x, her.pos.y + 0.72, her.pos.z + 0.34], yaw: 0, lean: 0, size: 0.42 }, 0.6, 0.5); } finally { t.busy = false; }
    this.hold(l, s, i); t.g.saw(l.char, 'lamp'); await j; t.g.progress();
  }
  /** The sign a lamp was made for, and its place there. */
  private readonly born = new Map<Lamp, { s: Sign; i: number }>();
  remember(): void { for (const s of this.list) s.lamps.forEach((l, i) => { if (l) this.born.set(l, { s, i }); }); }
  /** In her hand from now on. */
  private hold(l: Lamp, from: Sign, i: number): void { this.away = { lamp: l, from, i }; this.t.carry({ kind: 'lamp', id: l.char, up: 0.72, ahead: 0.36, back: () => { void this.home(l); }, follow: (x, y, z) => { l.pos.set(x, y, z); l.yaw = 0; l.size = 0.42; l.touch(); } }); }
  /** The lamp in her hand goes into this socket. What was there takes its old place: the two lamps change places, like the signs. If that
   *  place is no socket of the street (イ came from a nail), it comes into her hand. Out of the gate and the hut it flies home. */
  async put(s: Sign, i: number): Promise<void> {
    const { t } = this, a = this.away; if (!a || t.hand?.kind !== 'lamp') return; const l = a.lamp, old = s.lamps[i], street = typeof s.where === 'number', trade = street && typeof a.from.where === 'number' && !a.from.lamps[a.i], next = old && street && !trade ? old : null; t.drop(); this.away = null; s.lamps[i] = null; this.rev++;
    if (old && trade) void this.into(old, a.from, a.i); else if (old && !next) void this.home(old);
    t.busy = true; try { const { her } = t; void her.play('hang'); if (next) void next.fly({ at: [her.pos.x, her.pos.y + 0.72, her.pos.z + 0.34], yaw: 0, lean: 0, size: 0.42 }, 0.5, 0.3); this.socket(s, i, v); await l.fly({ at: [v.x, v.y, v.z], yaw: s.board.yaw, lean: s.board.lean, size: s.size * 0.95 }, 0.6, 0.4); this.settle(l, s, i); audio.beat(l.char, 0.7); await t.ctx.wait(0.2); } finally { t.busy = false; }
    if (next) this.hold(next, s, i); await this.after(s); t.g.progress();
  }
  /** It has arrived. Whoever got there first goes home: no lamp is ever lost. */
  private settle(l: Lamp, s: Sign, i: number, gain = 1): void { const x = s.lamps[i]; s.lamps[i] = l; this.rev++; if (x && x !== l) void this.home(x); this.show(s); audio.sfx('screw', { gain, pan: this.t.pan(s.spots[i].x) }); }
  /** Into an empty socket, by itself. */
  private async into(l: Lamp, s: Sign, i: number): Promise<void> { const p = s.spots[i]; await l.fly({ at: [p.x, p.y, p.z], yaw: s.board.yaw, lean: s.board.lean, size: s.size * 0.95 }, 0.8, 1.0); if (s.lamps[i]) return this.home(l); this.settle(l, s, i, 0.6); await this.after(s); }
  /** Back to the sign it was made for. */
  async home(l: Lamp): Promise<void> {
    const b = this.born.get(l); if (!b) return; if (this.away?.lamp === l) this.away = null; const wild = b.s.lamps[b.i]; this.rev++; if (wild && wild !== l) { b.s.lamps[b.i] = null; void this.home(wild); }
    this.socket(b.s, b.i, v); await l.fly({ at: [v.x, v.y, v.z], yaw: b.s.board.yaw, lean: b.s.board.lean, size: b.s.size * 0.95 }, 0.8, 1.0); this.settle(l, b.s, b.i, 0.6); await this.after(b.s);
  }
  /** Lamps that are neither in a socket nor in her hand. Those in the air count, too: a moment later it must be 0. */
  get lost(): number { let n = this.born.size - (this.away ? 1 : 0); for (const s of this.list) for (const l of s.lamps) if (l) n--; return n; }
  /** A sign says something else now. */
  private async after(s: Sign): Promise<void> { const f = this.watch.get(s); if (f) { await f(); return; } if (typeof s.where === 'number') { const x = this.text(s); if (x.length > 1) this.t.g.saw(x, `over.${s.where}`); this.obey(s.where); } }

  // ───────────────────────────────────────── small sounds of work

  /** The key moment of a verb behind a window. */
  key(i: number, verb: Verb): void {
    const { t } = this, s = this.shops[i], p = SHOPS[i].at, h = t.her.pos, far = Math.abs(p[0] - h.x) + Math.abs(p[1] - h.y) * 3; if (far > 12) return; const pan = t.pan(p[0]), g = (s.quiet > 1 ? 0.10 : 0.34) * Math.max(0.25, 1 - far / 13), [x, y, z] = t.windows.head(i), loud = s.quiet < 2 || s.mood !== 'idle';
    switch (verb) {
      case 'look': if (s.it === 'camera') { audio.sfx('switch', { gain: g, pitch: 6, pan }); fx.rays([x - 0.3, y - 0.1, z + 0.2], { size: 0.8, quiet: true }); } else audio.sfx('tick', { gain: g, pan }); break;
      case 'play': if (loud) { const n = Math.floor(t.ctx.time / 0.68) % 8; audio.beat(SCALE[n], g * 1.5, pan); if (n % 2 === 0) fx.note([x - 0.7, y + 0.35, z + 0.15], n, { quiet: true, size: 0.8 }); } break;
      case 'drink': audio.sfx('bubble', { gain: g, pan }); break; case 'eat': audio.sfx('scrape', { gain: g * 0.6, pitch: 5, pan }); break;
      case 'sleep': audio.sfx('snore', { gain: g * 0.9, pan }); break; case 'wear': audio.sfx('sweep', { gain: g * 0.7, pan }); break; case 'ride': audio.sfx('tok', { gain: g * 0.7, pitch: -3, pan }); break;
      case 'stroke': audio.sfx('boing', { gain: g * 0.6, pitch: 5, pan }); break; case 'throw': audio.sfx('pon', { gain: g * 0.6, pan }); break; case 'write': audio.sfx('pen', { gain: g * 0.6, pan }); break;
      case 'love': audio.sfx('heart', { gain: g, pan }); break; case 'dart': audio.sfx('thud', { gain: g, pitch: 7, pan }); break; case 'shy': audio.sfx('say', { who: 'lantern', gain: g, pitch: 6, pan }); break; case 'read': audio.sfx('say', { who: 'lantern', gain: g * 0.8, pan }); break; default: break;
    }
  }
}
