/**
 * An Echo Pool: spell a word and the thing rises out of the water.
 *
 *   const tools = poolTools(ctx);                                  // one per scene: drops, falling things, forty sheets, the world
 *   const cup = new EchoPool(ctx, tools, { id: 'cup', water, size: 1, hand: ctx.ch('て'), shot: 'cup', bank: {…} });
 *   cup.before = async (r) => { if (r.kind === 'answer' && r.result.id === 'rain') { await cloud(); return true; } };   // the scene takes over
 *   await cup.visit();                                              // leans in, asks, answers, asks again, until she walks away
 *
 * The order of things is always the same, because it is the pleasure of the place: her stones go down one by one, each with its note; the whirl
 * wakes; light comes up from below; the Hand breaks the surface with a wet white packet; the packet unfolds; the colour creeps in; it shakes
 * itself, looks round and has its own mind. About three seconds. A click makes it three times as fast.
 */
import { Vector3 } from 'three';
import { audio } from '../../audio/index.ts';
import { ease, type Ease } from '../../core/ease';
import { JOINTS_MAX, U } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import type { V2, V3 } from '../../kit/geo';
import { toBeatRomaji } from '../../lang';
import { ECHO, ECHO_AGAIN } from '../../lang/echo';
import { game } from '../game';
import type { LeafView, SignView, SpellAnswer } from '../ports';
import type { Sheet } from '../sheets';
import { stage, type Stage } from '../stage';
import { Fall } from './fall';
import { Crown, Drops, Sheets40 } from './fx';
import { Hand, type HandAct } from './hand';
import { Bank, type BankOptions, type Live } from './life';
import { hasModel, type ModelId } from './models';
import { paperFx, paperMaterial } from './paper';
import { PoolStones } from './stones';
import type { PoolWater } from './water';
import { promising, reply, soundsOf, type Reply, type Way } from './words';
import { World } from './world';

export interface PoolTools { drops: Drops; crown: Crown; fall: Fall; sheets: Sheets40; world: World }
export function poolTools(ctx: SceneCtx): PoolTools {
  // the paper of the things is not in the scene yet when it is built: its program is made now all the same, not when the first thing comes up
  ctx.app.pipe.lean.compileMaterial(ctx.own(paperMaterial(new Float32Array(JOINTS_MAX * 12), paperFx())));
  const drops = new Drops(ctx), fall = new Fall(ctx); return { drops, crown: new Crown(ctx), fall, sheets: new Sheets40(ctx), world: new World(ctx, drops, fall) };
}

export interface PoolOptions {
  id: string;
  water: PoolWater;
  /** 1 = the Cup. The Moon Pool: 6. Everything it gives is that much bigger. */
  size: number;
  /** Channel that gives the Hand its colour. */
  hand: number;
  handSize: number;
  /** Where the Hand comes up, metres from the middle: x, z. */
  handAt: V2;
  shot: string;
  /** Another shot for the answers: the camera looks up as the Hand rises. */
  show?: string;
  /** The stones she owns. Default: every hiragana she knows. */
  stones?: () => Iterable<string>;
  /** The few of them that lie before her now, the needed ones among them. null = all. With `more` a last key, …, turns over the whole bag. */
  tray?: () => readonly string[] | null;
  more?: () => boolean;
  /** What somebody waits for now: so many empty rings lie on the water, and when the word is whole (and the leaf beside it, if it needs one) the water answers by itself. */
  wish?: () => { readonly text: string; readonly leaf: string | null } | null;
  /** Where she stands while she spells. */
  stand: () => V2;
  /** Which shot comes after. */
  home?: string | (() => string);
  bank: Omit<BankOptions, 'water' | 'drops' | 'size'>;
}
/** What she has let go: a word, and maybe a picture beside it. */
export type Asked = SpellAnswer;
const v = new Vector3(), dirV = new Vector3(), ray = new Vector3();
/** The last key of a small tray. */
const MORE = '…';
const RAIN: Readonly<Record<string, string>> = Object.fromEntries([...'かきくけこさしすせそたちつてとはひふへほ'].map((c, i) => [c, 'がぎぐげござじずぜぞだぢづでどばびぶべぼ'[i]]));
const BUBBLE: Readonly<Record<string, string>> = Object.fromEntries([...'ばびぶべぼ'].map((c, i) => [c, 'ぱぴぷぺぽ'[i]]));

export class EchoPool {
  readonly stones: PoolStones; readonly hand: Hand; readonly bank: Bank; readonly g: Stage;
  /** The scene looks at an answer first. True = it did everything itself. */
  before: ((r: Reply, asked: Asked) => Promise<boolean | void> | boolean | void) | null = null;
  after: ((r: Reply, asked: Asked) => Promise<void> | void) | null = null;
  /** Something stands there now: the frogs have an opinion about its size. */
  arrived: ((l: Live | null, r: Reply) => void) | null = null;
  /** Called when she has leaned in, before the stones are laid out. */
  opened: (() => Promise<void> | void) | null = null;
  closed: (() => void) | null = null;
  /** Two drops can make a sound heavier (E10). */
  marks = false;
  /** Leaves that are lying about here and may be laid beside a word. Default: all of hers. */
  leaves: () => readonly LeafView[] = () => game.leaves().filter((l) => l.glyph.length === 1 && l.kind === 'leaf' && soundsOf(l.glyph) > 0).slice(0, 9);
  /** Asleep: the stones only float, nothing answers. */
  asleep: (() => boolean) | null = null;
  open = false; busy = false;
  /** The hand is busy with something of its own: it stays up when she leaves. */ playing = false;
  /** She has asked for the whole bag. */ wide = false; private whole = 0;
  /** 3 while she is impatient. */
  rate = 1;
  private now = 0; private leafSheet: Sheet | null = null; private laid: string | null = null; private text = '';
  private ctl: { set(text: string, leaf: string | null): void; go(): void } | null = null;
  private again: Asked | null = null; private goNow = false; private asking = false; private bub = 0; private leaving = false;
  constructor(readonly ctx: SceneCtx, readonly tools: PoolTools, readonly o: PoolOptions) {
    this.g = stage(ctx); const w = o.water, k = o.size;
    this.stones = new PoolStones(ctx, { at: w.at, r: w.r, lift: w.r > 3 ? 0.072 : 0.036, back: w.r > 3 ? 0.40 : 0 });
    this.stones.onPlip = (x, z, n) => { w.ring(x, z, 0.8); audio.sfx('plip', { pitch: n * 2 - (k > 2 ? 9 : 0) }); tools.drops.splash(x, w.at[1], z, 0.10 * w.r, 7); };
    ctx.own({ dispose: () => { if (this.open) ctx.app.rooted = false; } });
    this.hand = ctx.actor(new Hand(o.hand), [w.at[0] + o.handAt[0], w.at[1], w.at[2] + o.handAt[1]]); this.hand.nav = null; this.hand.level = w.at[1]; this.hand.scale = o.handSize; this.hand.fx.uHandFx.value.z = 1; this.hand.pos.y = w.at[1] - 3 * o.handSize;
    this.bank = new Bank(ctx, { ...o.bank, water: w, drops: tools.drops, size: k, tapped: (l) => { void this.tapped(l); } });
    ctx.onUpdate((dt) => this.update(dt));
    ctx.app.report(`pool ${o.id}`, () => (ctx.gone ? null : { open: this.open, busy: this.open && !this.asking })); // the bots wait until it asks again
    // while she spells, the water and every floating stone can be touched
    ctx.interact({ id: `${o.id}:water`, at: [w.at[0], w.at[1], w.at[2] - w.r * 0.25], r: w.r * 0.95, remote: true, priority: 0.5, when: () => this.asking, use: () => { if (this.text) this.letGo(); else { w.ring(w.at[0], w.at[2] + w.r * 0.2, 0.9); audio.sfx('plip'); } } });
    for (let i = 0; i < 10; i++) { const p = new Vector3(); ctx.onUpdate(() => { if (this.asking && i < this.stones.length) this.stones.spot(i, this.stones.length, p); }); ctx.interact({ id: `${o.id}:stone${i}`, at: { pos: p }, lift: 0, r: w.r * 0.17, remote: true, priority: 0.9, when: () => this.asking && i < this.stones.length, use: () => { this.touch(i); } }); }
  }
  private get key(): string { return `${this.ctx.id}.pool.${this.o.id}`; }
  /** How often this pool has been asked for the word without a picture. */
  times(kana: string): number { return this.ctx.flags.num(`${this.key}.n.${kana}`); }
  /** Everything that has ever come out here. */
  get seen(): readonly string[] { return String(this.ctx.flags.get(`${this.key}.seen`) ?? '').split(' ').filter(Boolean); }

  /** What stands on the bank is there again after a reload. */
  private keep(): void { this.ctx.flags.set(`${this.key}.bank`, this.bank.list.filter((l) => l.where === 'bank' && l.id !== 'umbrella').map((l) => `${l.thing.model.id}:${l.id}`).join(' ')); }
  restore(): void { if (this.o.size > 2) return; for (const x of String(this.ctx.flags.get(`${this.key}.bank`) ?? '').split(' ').filter(Boolean).slice(-8)) { const [m, id] = x.split(':'); if (!hasModel(m)) continue; const l = this.bank.make(m, id, Bank.kana(id)), s = this.bank.spot(), t = l.thing; t.unfolded = 1; t.fx.uFx.value.x = 1; t.fx.uFx.value.y = 0; this.bank.put(l, s); } }

  // ───────────────────────────────────────── time that can run three times as fast
  private update(dt: number): void {
    this.now += dt * this.rate;
    // the wrist stands in foam, and water runs off everything that has just come up
    const h0 = this.hand, w0 = this.o.water, u = h0.visible ? Math.max(0, Math.min(1, h0.up * 1.6)) : 0; w0.collar(h0.pos.x, h0.pos.z, 0.185 * h0.scale, u);
    if (u > 0.3) { this.wetT += dt; if ((this.dripT -= dt) < 0) { this.dripT = this.wetT < 1.6 ? 0.07 : 0.32; h0.hold(this.wetT % 0.5 < 0.25 ? 'palm' : 'top', v); const k = this.o.handSize; this.tools.drops.drop([v.x + Math.sin(this.now * 41) * 0.22 * k, v.y - 0.12 * k, v.z + Math.cos(this.now * 37) * 0.12 * k], [0, -0.2, 0], 0.020 * Math.pow(k, 0.75), w0.at[1]); } if ((this.ringT -= dt) < 0) { this.ringT = 0.55; w0.ring(h0.pos.x, h0.pos.z, 0.42); } } else this.wetT = 0;
    // somebody waits for a word: its empty rings lie on the water long before she leans over it
    if (!this.open && !this.busy && (this.waitT -= dt) < 0) { this.waitT = 0.4; const w = this.o.wish?.() ?? null, n = w ? [...w.text].length : 0; if (this.stones.ringed !== n) this.stones.rings(n); }
    // bubbles while she spells: the water knows something
    if (this.open && this.bub > 0 && (this.bubT -= dt) < 0) { this.bubT = this.bub === 2 ? 0.22 : 0.7; const w = this.o.water, a = this.now * 7.3; w.ring(w.at[0] + Math.sin(a) * w.r * 0.3, w.at[2] - w.r * 0.2 + Math.cos(a * 1.7) * w.r * 0.2, 0.25); if (this.bub === 2) audio.sfx('bubble', { gain: 0.25, pitch: this.o.size > 2 ? -8 : 2 }); }
  }
  private bubT = 0; private waitT = 0; private dripT = 0; private wetT = 0; private ringT = 0;
  pause(s: number): Promise<void> { const end = this.now + s; return this.ctx.until(() => this.now >= end); }
  tween(s: number, f: (k: number) => void, e: Ease = ease.inOut): Promise<void> { const t0 = this.now; return this.ctx.until(() => { const k = Math.min(1, (this.now - t0) / s); f(e(k)); return k >= 1; }); }

  // ───────────────────────────────────────── asking
  /** She leans over the water. Resolves when she has straightened up again. */
  async visit(): Promise<void> {
    if (this.open) return; this.open = true; this.leaving = false; const c = this.ctx, w = this.o.water;
    game.ui.dismiss(); this.over = game.closeUp(() => this.leave()); const p = c.player, s = this.o.stand(); void p.walkTo(s, { face: w.at }); this.hand.lookAt(null); c.app.rooted = true; // (while she spells she stays there: a click beside the bowl sent her to stand in front of the water)
    void c.cam.play(this.o.shot, this.o.size > 2 ? 1.6 : 1.2); audio.sfx('pool'); w.stir = 0.35;
    await c.wait(this.o.size > 2 ? 1.1 : 0.75); await this.opened?.();
    const x0 = { x: 0, z: 0 }; let next: Asked | null = null;
    while (!this.leaving) {
      const a: Asked | null = next ?? (await this.ask()); next = null; x0.x = p.pos.x;
      if (!a) break;
      await this.answer(a.text, a.leaf);
      await c.wait(0.05); if (this.o.show && !this.leaving) void c.cam.play(this.o.shot, 0.9);
    }
    this.close();
  }
  /** Ends the visit from outside, after the present answer. */
  leave(): void { this.leaving = true; if (this.asking) game.ui.dismiss(); }
  private over: (() => void) | null = null;
  private close(): void { const w = this.o.water; this.open = false; this.ctx.app.rooted = false; this.over?.(); this.over = null; this.text = ''; this.stones.clear(); this.stones.rings(0); this.wide = false; this.dropLeaf(); w.stir = 0; w.glow = 0; this.bub = 0; if (this.hand.up > 0.01 && !this.busy && !this.playing) void this.hand.sink(); const h = this.o.home; void this.ctx.cam.play(typeof h === 'function' ? h() : (h ?? 'main'), 1.4); audio.sfx('close', { gain: 0.5 }); this.closed?.(); this.g.progress(); }

  /** Every one of them says how it sounds: here she spells, she does not guess. */
  private signs(): SignView[] {
    const own = [...(this.o.stones?.() ?? game.lex.kana().hira)], few = this.wide ? null : (this.o.tray?.() ?? null), on = few ? own.filter((s) => few.includes(s)) : own, out: SignView[] = on.map((s) => ({ ...(game.lookup(s) ?? { glyph: s, script: 'hira' as const, state: 'seen' as const }), sound: toBeatRomaji(s) }));
    if (few && own.length > on.length && this.o.more?.()) out.push({ glyph: MORE, script: 'hira', state: 'seen', sound: '' }); return out;
  }
  private async ask(): Promise<Asked | null> {
    let start: Asked = this.again ?? { text: '', leaf: null }; this.again = null;
    for (;;) {
      this.asking = true; this.goNow = false; this.ctl = null; const have = new Set(this.signs().map((s) => s.glyph));
      const got = await game.ui.spell({
        signs: this.signs(), marks: this.marks ? ['rain', 'bubble'] : [], max: 10, bare: true, start, leaves: this.leaves(), rings: (l) => (l ? Math.max(1, soundsOf(this.glyph(l))) : 10), control: (c) => { this.ctl = c; },
        changed: (text, leaf, from) => { if (text.includes(MORE)) { this.wide = true; this.again = { text: text.replace(MORE, ''), leaf }; audio.sfx('leaves', { gain: 0.5 }); game.ui.dismiss(); return; } this.changed(text, leaf, have, from); },
      });
      this.asking = false; const re = this.again as Asked | null;
      if (re) { this.again = null; start = re; if (this.goNow) return re; continue; }
      if (got === null) { this.changed('', null, have); return null; }
      return got;
    }
  }
  /** She comes with a leaf in her hand: it already lies on the water when the board opens. */
  lay(leaf: string): void { this.again = { text: '', leaf }; }
  private glyph(leaf: string): string { return game.bag.glyph(leaf) || leaf; }
  /** Every change of the word: a stone hops in or out, the water has an opinion. */
  private changed(text: string, leaf: string | null, have: ReadonlySet<string>, from?: { x: number; y: number }): void {
    const w = this.o.water; this.text = text; this.stones.show(text, from ? this.world(from.x, from.y) : undefined);
    if (leaf !== this.laid) { this.laid = leaf; if (leaf) void this.catch(leaf); else this.dropLeaf(); }
    const p = this.asleep?.() && text !== 'て' ? 0 : promising(text, have); this.bub = p; w.glowAt(w.at[0], w.at[2] - w.r * 0.12, w.r * 0.42); w.glow = p === 2 ? 0.8 : p === 1 ? 0.34 : 0.0; w.stir = text ? 0.55 : 0.35;
    // a word that exists: the fingertips come up and listen
    if (!leaf && !this.busy && !this.playing) { if (p === 2 && text !== 'て' && !this.asleep?.()) this.peep(true); else this.peep(false); }
    // empty rings for a word somebody waits for, and no button to press when it is whole
    const wish = this.o.wish?.() ?? null, mine = ++this.whole; if (this.busy || !this.asking) return; if (wish && !leaf) this.stones.rings([...wish.text].length);
    if (wish && text === wish.text && (leaf ? this.glyph(leaf) : null) === wish.leaf) { void this.ctx.wait(0.3).then(() => { if (mine === this.whole && !this.busy) audio.yes(); }); void this.ctx.wait(leaf ? 1.4 : 0.95).then(() => { if (mine === this.whole && this.asking && !this.busy) this.letGo(); }); }
  }
  private peeping = false;
  private peep(on: boolean): void { if (on === this.peeping) return; this.peeping = on; const h = this.hand; if (on) { h.settle('rest'); h.visible = true; h.stand = -0.42; void h.rise(0.5); } else { void h.sink(0.3).then(() => { h.stand = 0.42; }); } }
  /** A pixel, as a point between the camera and the water: where a new stone comes from. */
  private world(x: number, y: number): V3 { const w = this.o.water, c = this.ctx.cam; c.ray(x, y, v, dirV); const d = Math.hypot(w.at[0] - v.x, w.at[1] - v.y, w.at[2] - v.z) * 0.80; ray.copy(dirV).normalize().multiplyScalar(d).add(v); return [ray.x, ray.y, ray.z]; }
  private set(text: string): void { if (this.ctl) { this.ctl.set(text, this.laid); return; } this.again = { text, leaf: this.laid }; game.ui.dismiss(); }
  /** She touches a floating stone: home it goes. Once it has rained, two drops can make it heavier first. */
  private touch(i: number): void {
    const a = [...this.text], c = a[i]; if (!c) return; const heavier = this.marks ? (RAIN[c] ?? BUBBLE[c]) : undefined, was = Object.keys(RAIN).find((k) => RAIN[k] === c || BUBBLE[RAIN[k]] === c);
    if (heavier && !(was && !BUBBLE[c])) { a[i] = heavier; this.stones.spot(i, a.length, v); const d = this.tools.drops, y = this.o.water.at[1], k = this.o.water.r; if (BUBBLE[c]) audio.sfx('bubble'); else { d.drop([v.x - 0.02 * k, y + 0.9 * k, v.z], [0, 0, 0], 0.03 * k, y); d.drop([v.x + 0.03 * k, y + 1.05 * k, v.z], [0, 0, 0], 0.03 * k, y); audio.sfx('inkdrop'); } this.set(a.join('')); return; }
    a.splice(i, 1); audio.sfx('unhang'); this.set(a.join(''));
  }
  private letGo(): void { if (!this.text) return; if (this.ctl) { this.ctl.go(); return; } this.again = { text: this.text, leaf: this.laid }; this.goNow = true; game.ui.dismiss(); }

  // ───────────────────────────────────────── a picture beside the word
  /** The Hand catches the leaf, turns it round, cannot read it, and counts on its fingers how many sounds it has. */
  private async catch(leaf: string): Promise<void> {
    this.peeping = false; const h = this.hand, w = this.o.water, g = this.glyph(leaf), k = this.o.size; h.stand = 0.42; h.settle('pinch'); void h.rise(0.45); audio.sfx('rise', { gain: 0.6 }); w.ring(h.pos.x, h.pos.z, 0.9);
    this.dropLeaf(false); const s = this.g.sheets.add({ at: this.g.hand(), glyph: g, size: 0.40 * k }); this.leafSheet = s; const pos = new Vector3(); h.hold('pinch', pos); pos.y = w.at[1] + 0.95 * this.o.handSize;
    await s.fly([pos.x, pos.y, pos.z], 0.5, { size: 0.42 * k }); if (this.leafSheet !== s || this.busy) return; const n = soundsOf(g); this.stones.rings(n); audio.sfx('leaf');
    s.follow = { pos: h.pos }; s.offset.set(-0.30 * this.o.handSize, 1.42 * this.o.handSize, 0.12 * k); await this.ctx.wait(0.35); if (this.leafSheet !== s) return;
    if (n) { for (let i = 1; i <= Math.min(5, n); i++) { h.settle(`c${i}` as HandAct); audio.sfx('tok', { pitch: i * 2 }); await this.ctx.wait(0.26); if (this.leafSheet !== s) return; } } else void h.play('shrug');
  }
  private dropLeaf(sink = true): void { const s = this.leafSheet; this.leafSheet = null; this.stones.rings(0); if (s) void this.g.home(s); if (sink && s && !this.busy) void this.hand.sink(0.35); if (sink) this.laid = null; }

  // ───────────────────────────────────────── answering
  async answer(text: string, leaf: string | null): Promise<Reply> {
    this.busy = true; this.rate = 1; const c = this.ctx, w = this.o.water, big = this.o.size > 2, h = this.hand, asked: Asked = { text, leaf }, glyph = leaf ? this.glyph(leaf) : null, r = reply(text, glyph, (k) => this.times(k), c.flags.num(`${this.key}.asked`)); this.bub = 0;
    if (r.kind === 'answer') this.g.progress(); else this.g.showing(15); // what the hand brings now is for looking at: the fox's paper must not come while it is shown (Jonas, three times: "exactly now, over the best picture")
    const stop = this.impatient(); this.stones.rings(0); if (this.peeping) { this.peeping = false; void h.sink(0.25).then(() => { h.stand = 0.42; }); }
    try {
      c.flags.add(`${this.key}.asked`); this.twice = r.kind === 'answer' && r.kana !== 'はし' && this.seen.includes(r.result.id); if (r.kind === 'answer') { if (!glyph) c.flags.add(`${this.key}.n.${r.kana}`); if (!this.seen.includes(r.result.id)) c.flags.set(`${this.key}.seen`, [...this.seen, r.result.id].join(' ')); }
      if (this.o.show && r.kind !== 'silent' && !this.asleep?.()) void c.cam.play(this.o.show, 1.0); w.stir = 1; if (!this.asleep?.() || text === 'て') await this.stones.sink((n, sign, x, z) => { w.ring(x, z, 0.7); audio.beat(sign, 1, (x - w.at[0]) / w.r * 0.3); }, 0.17 / this.rate); else { await this.asleepNow(); return r; }
      w.glowAt(w.at[0] + this.o.handAt[0], w.at[2] + this.o.handAt[1], w.r * 0.42); w.glow = r.kind === 'silent' ? 0 : 1; await this.pause(big ? 0.45 : 0.2);
      if (this.leafSheet && glyph) { const s = this.leafSheet; this.leafSheet = null; this.laid = null; void h.sink(0.3); s.follow = null; void s.fly([w.at[0], w.at[1], w.at[2]], 0.4, { size: 0.1 }).then(() => { s.free(); }); await this.pause(0.45); }
      if ((await this.before?.(r, asked)) !== true) {
        if (r.kind === 'silent') { w.stir = 0; await this.pause(1.6); } else if (r.kind === 'nothing') await this.nothing(r); else await this.present(r);
      }
      if (r.kind === 'answer') { this.keep(); this.g.progress(); } await this.after?.(r, asked);
    } finally { stop(); this.rate = 1; this.busy = false; w.stir = this.open ? 0.35 : 0; w.glow = 0; }
    return r;
  }
  /** A click anywhere: everything three times as fast, until this answer is over. */
  impatient(): () => void { const f = () => { this.rate = 3; }; window.addEventListener('pointerdown', f, { passive: true }); return () => window.removeEventListener('pointerdown', f); }
  /** It sleeps, and any other word does not wake it: something large breathes out down there. Then `slept`: whoever knows better may say so. */
  private async asleepNow(): Promise<void> {
    const w = this.o.water, x = w.at[0] + this.o.handAt[0], z = w.at[2] + this.o.handAt[1]; w.stir = 0.15; await this.pause(0.3);
    for (let i = 0; i < 3; i++) { w.ring(x, z, 1.0 - i * 0.2); audio.sfx('bubble', { pitch: -13 + i, gain: 0.6 }); this.tools.drops.splash(x, w.at[1], z, 0.55, 9); await this.pause(0.42); }
    audio.sfx('snore', { gain: 0.35 }); w.stir = 0; await this.pause(0.6); this.stones.clear(); await this.slept?.(); await this.pause(0.3);
  }
  /** After any word but the one that wakes it. */
  slept: (() => Promise<void>) | null = null;

  /** The Hand breaks the surface. */
  async up(pose: HandAct, seconds = this.o.size > 2 ? 0.9 : 0.5): Promise<void> {
    const h = this.hand, w = this.o.water, k = this.o.size, x = h.pos.x, z = h.pos.z; h.stand = 0.42; h.settle(pose); w.ring(x, z, 1.4); audio.sfx('rise', { pitch: k > 2 ? -9 : 0 }); if (k > 2) audio.sfx('splash', { pitch: -9 }); this.tools.drops.splash(x, w.at[1], z, k > 2 ? 3.4 : 0.95, k > 2 ? 70 : 34); this.tools.crown.burst([x, w.at[1], z], this.o.handSize * 0.78, k > 2 ? 1.25 : 0.72); if (k > 2) this.ctx.cam.shake(0.05, 0.5);
    await h.rise(seconds / this.rate); w.ring(x, z, 0.8); h.hold('top', v); this.tools.drops.drip(v.x, v.y - 0.3 * this.o.handSize, v.z, this.o.handSize * 0.7, w.at[1], k > 2 ? 22 : 9, 1.1);
  }
  async down(seconds = this.o.size > 2 ? 0.8 : 0.45): Promise<void> { const h = this.hand, w = this.o.water; w.ring(h.pos.x, h.pos.z, 1.0); audio.sfx('sink', { gain: 0.7, pitch: this.o.size > 2 ? -9 : 0 }); await h.sink(seconds / this.rate); }
  /** The packet unfolds, then the colour creeps in. */
  async unfold(l: Live, d = 1): Promise<void> {
    const t = l.thing, fx = t.fx.uFx.value, big = this.o.size > 2 ? 1.35 : 1; audio.sfx('unfold', { pitch: this.o.size > 2 ? -7 : 2 }); await this.tween(0.62 * d * big, (k) => { t.unfolded = k; }, ease.linear); t.unfolded = 1; t.poke(0.16);
    audio.sfx('flood', { gain: 0.35, pitch: 7 }); void this.tween(0.75 * d * big, (k) => { fx.x = k; }, ease.linear).then(() => { fx.x = 1; }); void this.tween(3, (k) => { fx.y = 1 - k; });
  }
  /** Rides on the Hand. */
  carry(l: Live, how: 'palm' | 'pinch' | 'top'): void { const h = this.hand; l.where = 'hand'; l.thing.ground = null; l.thing.water = null; l.thing.follow = (t) => { h.hold(how, t.pos); if (how === 'pinch') t.pos.y -= t.h * this.o.size * 0.98; }; }
  caption(text: string | null): void { game.ui.caption(text); if (text) { const n = ++this.cap; void this.ctx.wait(4.6).then(() => { if (n === this.cap) game.ui.caption(null); }); } }
  private cap = 0;

  /** The show. */
  async present(r: Extract<Reply, { kind: 'answer' }>): Promise<void> {
    const way = r.way ?? { model: 'parcel' as ModelId, comes: 'palm' as const }, n = r.polite ? 2 : 1;
    if (r.polite) { await this.up('open'); await this.hand.play('wave'); await this.down(0.3); }
    let last: Live | null = null;
    for (let i = 0; i < n; i++) last = (await this.bring(r, way, i)) ?? last;
    this.arrived?.(last, r);
  }
  /** This has come out of this pool before. */ private twice = false;
  private async bring(r: Extract<Reply, { kind: 'answer' }>, way: Way, nth: number): Promise<Live | null> {
    const id = r.result.id, h = this.hand, w = this.o.water, k = this.o.size, bank = this.bank, big = k > 2, times = this.times(r.kana), rate = () => this.rate;
    if (nth === 0) { this.caption(this.twice ? ECHO_AGAIN[this.ctx.flags.num(`${this.key}.again`) % ECHO_AGAIN.length] : r.result.appears); if (this.twice) this.ctx.flags.add(`${this.key}.again`); }
    if (way.hand && !way.model) { // the Hand does it itself
      const list = (Array.isArray(way.hand) ? way.hand : [way.hand]) as readonly HandAct[], a = list[Math.max(0, times - 1) % list.length]; await this.up(a === 'fist' || a === 'empty' ? 'fist' : 'open'); if (way.world) void this.tools.world.run(way.world, this, id); if (h.once(a)) await h.play(a); else { h.settle(a); await this.pause(1.5); } await this.down(); return null;
    }
    if (way.world && !way.model) { await this.tools.world.run(way.world, this, id); return null; }
    const list = (Array.isArray(way.model) ? way.model : [way.model]) as readonly ModelId[], model = list[Math.max(0, times - 1 + nth) % list.length], l = bank.make(model, id, r.kana), t = l.thing, comes = way.comes ?? 'palm', pose = t.model.pose ?? 0.3;
    t.yaw = pose; t.fx.uFx.value.y = 1;
    if (big) return this.giant(l, comes);
    switch (comes) {
      case 'swim': { t.pos.set(w.at[0], w.at[1] - 0.6, w.at[2]); t.yaw = 1.2; const y1 = w.at[1] + 0.12; t.ground = null; void this.tween(0.5, (q) => { t.pos.y = w.at[1] - 0.6 + (y1 - w.at[1] + 0.6) * q; }, ease.back); this.splash(0.8); await this.pause(0.25); await this.unfold(l); await this.pause(0.35); if (t.gaitKind === 'swim' && t.model.id !== 'moon' && t.model.id !== 'sun') { await bank.hop(l, [w.at[0] + w.r * 0.55, w.at[1], w.at[2]], { high: 0.5, seconds: 0.5 }); bank.plunge(t.pos.x, t.pos.z, 0.4); } bank.float(l, 0.6, Math.atan2(-(t.pos.z - w.at[2]), t.pos.x - w.at[0])); if (r.kana === 'こい') this.heart(); break; }
      case 'leap': { this.carryUnder(l); this.splash(0.9); t.unfolded = 0.4; void this.unfold(l, 0.7); const spot = bank.spot(); if (l.is('#fish')) { await bank.hop(l, [w.at[0] - 0.3, w.at[1] + 0.9, w.at[2]], { high: 0.3, seconds: 0.35 }); void t.do('spin'); await bank.hop(l, [w.at[0] + 0.45, w.at[1], w.at[2]], { high: 0.3, seconds: 0.45 }); bank.plunge(t.pos.x, t.pos.z, 0.5); bank.float(l, 0.62, 0); } else await bank.land(l, spot, rate); break; }
      case 'grow': { t.pos.set(w.at[0], w.at[1] - 0.25, w.at[2] + 0.1); w.ring(t.pos.x, t.pos.z, 1); void this.tween(0.7, (q) => { t.pos.y = w.at[1] - 0.45 + 0.42 * q; }); await this.unfold(l, 1.4); await this.pause(0.9); await bank.land(l, undefined, rate); break; }
      case 'down': { t.pos.set(w.at[0], w.at[1] + 3.4, w.at[2]); t.pose = 'hang'; t.unfolded = 1; t.fx.uFx.value.x = 1; const line = this.g.sheets; void line; audio.sfx('whoosh', { gain: 0.4 }); await this.tween(1.2, (q) => { t.pos.y = w.at[1] + 3.4 - 2.6 * q; }, ease.out); await t.do('look'); await bank.land(l, undefined, rate); break; }
      case 'sky': { this.carryUnder(l); this.splash(0.8); void this.unfold(l); const a: V3 = [w.at[0] + 0.9, w.at[1] + 1.55, w.at[2] - 0.7]; await bank.hop(l, a, { high: 0.3, seconds: 0.9 }); l.where = 'air'; t.pose = 'air'; const x0 = t.pos.clone(); t.follow = (q) => { q.pos.set(x0.x + Math.sin(q.t * 0.6) * 0.35, x0.y + Math.sin(q.t * 1.1) * 0.12, x0.z); }; l.busy = false; void this.ctx.wait(20).then(() => { if (l.where === 'air' && !l.on) { t.follow = null; void bank.home(l, { quick: true }); } }); break; }
      default: {
        // on the open palm; or hanging from two fingers
        const pinch = comes === 'up' && (t.gaitKind === 'swim' || ['key', 'kite', 'lid', 'spider'].includes(t.model.id)); this.carry(l, pinch ? 'pinch' : 'palm'); if (pinch) t.pose = 'hang'; await this.up(pinch ? 'pinch' : 'cup'); if (!pinch) h.settle('offer'); await this.unfold(l); await this.pause(0.22); void t.do(l.is('#big') || l.is('#hunter') || l.is('#small') ? 'shake' : 'wobble'); if (l.is('#hunter') || l.is('#big')) this.tools.drops.splash(t.pos.x, t.pos.y + 0.3, t.pos.z, 0.35, 12); audio.sfx('xylo', { pitch: 7, gain: 0.5 }); await this.pause(0.75);
        if (comes === 'worn') { const who = this.nearestHead(); if (who) { await bank.wear(l, who, 'head', rate); break; } }
        if (comes === 'held') { l.where = 'air'; l.busy = false; t.follow = null; await bank.land(l, undefined, rate); break; }
        void h.play(pinch ? 'five' : 'wave'); if (l.is('#bird') && this.o.bank.perches?.length && times % 2 === 0) { const q = this.o.bank.perches[times % this.o.bank.perches.length]; t.pose = 'air'; await bank.hop(l, q, { high: 0.9, seconds: 1.1 }); t.pose = 'stand'; l.where = 'bank'; t.ground = null; l.busy = false; l.next = 1e9; } else await bank.land(l, undefined, rate);
        if (way.two && nth === 0) { const m = bank.make(way.two, id, r.kana), q = m.thing; q.yaw = -0.7; this.carry(m, 'palm'); h.settle('offer'); await this.unfold(m, 0.7); await this.pause(0.3); await bank.land(m, [t.pos.x + 0.45, 0, t.pos.z + 0.1], rate); q.lookAt(t); t.lookAt(q); }
      }
    }
    if (h.up > 0.05) void this.down(); return l;
  }
  private carryUnder(l: Live): void { const w = this.o.water; l.thing.pos.set(w.at[0], w.at[1] - 0.35 * this.o.size, w.at[2]); }
  private splash(k: number): void { const w = this.o.water; w.ring(w.at[0], w.at[2], 1.3); this.tools.crown.burst([w.at[0], w.at[1], w.at[2]], this.o.handSize * 0.8, this.o.size > 2 ? 1.2 : 0.75); this.tools.drops.splash(w.at[0], w.at[1], w.at[2], k * (this.o.size > 2 ? 3.5 : 1), this.o.size > 2 ? 50 : 20); audio.sfx('splash', { pitch: this.o.size > 2 ? -9 : 3, gain: 0.7 }); }
  private heart(): void { if (this.bank.list.filter((l) => l.id === 'carp' && l.where === 'pool').length < 2) return; const w = this.o.water; w.love = 1; this.tools.fall.go('hearts', [w.at[0], w.at[1], w.at[2]], w.r * 1.2, 4); void this.ctx.wait(5).then(() => { w.love = 0; }); }
  /** Who gets the hair? People first, the one that is nearest; every second time a thing. */
  private nearestHead() { const p = this.bank.o.heads?.() ?? [], w = this.o.water.at; let best = null as (typeof p)[number] | null, d = 1e9; for (const a of p) { const e = Math.hypot(a.pos.x - w[0], a.pos.z - w[2]) + this.bank.list.filter((l) => l.on === a).length * 2.5; if (e < d) { d = e; best = a; } } return best; }

  /** The Moon Pool: as big as a house, very careful. The thing sits in the pool like in a bath. */
  private async giant(l: Live, comes: string): Promise<Live> {
    const t = l.thing, h = this.hand, w = this.o.water, k = this.o.size, bank = this.bank, H = t.h * k; for (const o of bank.list.slice()) if (o !== l && o.where === 'pool' && !o.busy && (o.thing.gaitKind !== 'swim' || bank.at('pool').length > 2)) void bank.home(o);
    const side = this.sideN++ % 2 ? 1 : -1, to: V3 = [w.at[0] + side * w.r * 0.34, w.at[1], w.at[2] + w.r * 0.10]; t.draught = t.gaitKind === 'swim' ? 0.40 : 0.28;
    if (comes === 'swim' || comes === 'leap' || comes === 'grow' || comes === 'down' || comes === 'sky') {
      t.pos.set(w.at[0], w.at[1] - H * 0.9, w.at[2]); t.yaw = t.model.pose ?? 0.4; this.splash(1); t.water = null; void this.tween(0.8, (q) => { t.pos.y = w.at[1] - H * 0.9 + H * (comes === 'swim' ? 0.62 : 0.72) * q; }, ease.back); await this.pause(0.35); await this.unfold(l); this.tools.drops.drip(t.pos.x, w.at[1] + H * 0.7, t.pos.z, H * 0.7, w.at[1], 26, 1.4); await this.pause(0.8);
      if (comes === 'sky') { l.where = 'air'; t.pose = 'air'; const a = t.pos.clone(); let q = 0; t.follow = (x) => { q = Math.min(1, q + 0.006); x.pos.set(a.x + Math.sin(x.t * 0.5) * 0.8, a.y + q * 3.4 + Math.sin(x.t) * 0.3, a.z - q); }; void this.ctx.wait(12).then(() => { if (l.where === 'air') { t.follow = null; void bank.home(l, { quick: true }); } }); } else bank.float(l, 0.5, Math.PI / 2);
    } else {
      this.carry(l, 'palm'); await this.up('cup'); h.settle('offer'); await this.unfold(l); void t.do('shake'); this.tools.drops.splash(t.pos.x, t.pos.y + H * 0.5, t.pos.z, H * 0.5, 40); audio.sfx('xylo', { pitch: -5 }); await this.pause(1.0);
      h.hold('palm', v); const a = v.clone(); t.follow = null; t.pose = 'stand'; h.leanX = 0; h.settle('open'); await this.tween(0.85, (q) => { t.pos.set(a.x + (to[0] - a.x) * q, a.y + (to[1] - t.draught * H - a.y) * q + 4 * 1.1 * q * (1 - q), a.z + (to[2] - a.z) * q); }, ease.in); w.ring(to[0], to[2], 1.5); this.tools.drops.splash(to[0], w.at[1], to[2], 3.2, 60); audio.sfx('splash', { pitch: -10 }); this.ctx.cam.shake(0.04, 0.4); t.poke(-0.3); bank.float(l, 0.36, side > 0 ? -0.3 : Math.PI + 0.3); t.water = w.at[1]; void h.play('wave'); await this.pause(1.0); await this.down();
    }
    return l;
  }
  private sideN = 0;

  /** A word that is not there: a line, and to cheer her up a shadow animal on the wall. The one stone that is wrong rocks. */
  private async nothing(r: Extract<Reply, { kind: 'nothing' }>): Promise<void> {
    const w = this.o.water; this.caption(r.line); audio.sfx('bubble'); w.glow = 0.2; await this.pause(0.35); w.ring(w.at[0], w.at[2], 0.4); audio.sfx('bubble', { pitch: 4 }); await this.up('open');
    if (r.rocks !== null) { this.stones.show(r.text); void this.stones.rock(r.rocks); this.hand.settle('point'); await this.pause(1.3); this.stones.clear(); } else { const a = (['shrug', 'beak', 'legs', 'heart', 'scissors'] as const)[this.ctx.flags.num(`${this.key}.asked`) % 5]; if (this.hand.once(a)) await this.hand.play(a); else { this.hand.settle(a); await this.pause(1.5); } } await this.down();
  }

  // ───────────────────────────────────────── somebody touches a thing
  private async tapped(l: Live): Promise<void> {
    if (l.where === 'gone' || l.where === 'hand') return; const t = l.thing; audio.sfx('pof', { gain: 0.35, pitch: 5 });
    if (l.id === 'parcel' || t.model.id === 'parcel') { if (t.scale > t.unit * this.o.size * 0.4) { const s0 = t.scale; await t.do('wobble'); audio.sfx('pop'); await this.ctx.tween(0.25, (k) => { t.scale = s0 * (1 - 0.32 * k); }); t.poke(0.3); return; } }
    if (l.met.has(l)) { l.met.delete(l); void this.bank.home(l, { quick: true }); return; }
    l.met.add(l); void this.ctx.wait(4).then(() => { l.met.delete(l); }); if (l.where === 'bank' && !l.busy) { t.stop(); t.pose = 'stand'; void t.turnTo(0.2); } t.poke(0.25); void t.do(['cheer', 'spin', 'jump', 'dance'][l.n % 4] as 'cheer'); this.name(l);
  }
  /** The pool says its name, sound by sound. */
  name(l: Live): void { const e = ECHO.find((x) => x.kana === l.kana); if (!e) return; game.lex.see(l.kana, `${this.g.place}:pool`, { heard: true, words: [] }); game.ui.say({ pos: l.thing.pos, lift: l.thing.h * this.o.size * 1.05 + 0.15 }, { who: 'river', text: l.kana, romaji: e.romaji, onBeat: (n) => { audio.beat([...l.kana][n] ?? 'あ'); this.o.water.ring(this.o.water.at[0] + (n - 1) * 0.2, this.o.water.at[2], 0.4); } }); }
  report(): Record<string, unknown> { return { open: this.open, busy: this.busy, asking: this.asking, text: this.text, leaf: this.laid, things: this.bank.list.map((l) => `${l.id}@${l.where}`), stones: this.stones.length, t: Math.round(U.uTime.value) }; }
}
