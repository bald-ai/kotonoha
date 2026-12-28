/** Two small things: a slip that the scene judges itself, and a plate that turns over. */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { InteractDef, Interactable } from '../core/interact';
import { store } from '../core/store';
import type { V2, V3 } from '../kit/geo';
import { game } from './game';
import { safely } from './safely';
import { EMPTY, LEAF, type Sheet } from './sheets';
import { v3, whereTo, type Stage, type Target, type Where } from './stage';

export interface SlipDef {
  id: string;
  at: Where;
  when?: () => boolean;
  only?: readonly string[];
  stand?: V2;
  size?: number;
  cord?: number;
  /** A leaf hangs here now. Do what you like: read it, blow it off with slip.blow(), leave it. */
  hung?: (sign: string, slip: Slip) => void | Promise<void>;
  /** She took it down. */
  empty?: () => void;
}
const slips = () => store.section('slips', () => ({}) as Record<string, string>);
const t = new Vector3();

export class Slip implements Target {
  readonly id: string;
  readonly pos = new Vector3();
  readonly purpose = 'hang' as const;
  readonly size: number;
  readonly r: number;
  readonly cord: number;
  readonly stand?: V2;
  readonly only?: readonly string[];
  readonly sheet: Sheet;
  private readonly key: string;
  private busy = false;
  constructor(readonly stage: Stage, readonly def: SlipDef) {
    const c = stage.ctx;
    this.id = `slip:${def.id}`; this.key = `${c.id}/${def.id}`; this.size = def.size ?? 0.62; this.r = Math.max(0.55, this.size * 0.6); this.cord = def.cord ?? 0.3;
    if (def.stand) this.stand = def.stand;
    if (def.only) this.only = def.only;
    this.sheet = stage.sheets.add({ at: v3(whereTo(def.at, t)), shape: EMPTY, size: this.size, cord: this.cord });
    if ('pos' in def.at) { this.sheet.follow = def.at; this.sheet.offset.set(def.at.offset?.[0] ?? 0, (def.at.lift ?? 0) + (def.at.offset?.[1] ?? 0), def.at.offset?.[2] ?? 0); }
    this.dress();
    c.onUpdate(() => { const on = def.when?.() ?? true; if (this.sheet.visible !== on) { this.sheet.grow = on ? 0.01 : 0; this.sheet.touch(); if (on) void this.sheet.growTo(1, 0.5); } if (on) stage.sheets.middle(this.sheet, this.pos); });
    stage.addTarget(this);
    if (slips()[`${this.key}?`]) void c.opened.then(() => { if (this.active()) void this.judge(); });
  }
  /** The sign that hangs here, '' = blank. */
  get value(): string { return slips()[this.key] ?? ''; }
  private set(v: string): void { if (v) slips()[this.key] = v; else delete slips()[this.key]; store.touch(); this.dress(); }
  private dress(): void { const v = this.value; this.sheet.set({ glyph: v, shape: v ? LEAF : EMPTY }); }
  knot = (): V3 => v3(this.sheet.pos);
  active(): boolean { return !this.busy && (this.def.when?.() ?? true); }
  text(): string { return this.value; }
  current(): string | null { return this.value || null; }
  flutter(): void { void this.sheet.push(0.5, 1.2); }
  beckon(on: boolean): void { this.sheet.beckon(on && !this.value); }
  preview(glyph: string): void { if (!this.value) this.sheet.set({ glyph, shape: glyph ? LEAF : EMPTY }); }
  async take(item: string, s: Sheet): Promise<void> {
    const old = this.value, g = game.bag.glyph(item) || item;
    if (old) void this.stage.home(this.stage.sheets.add({ at: v3(this.sheet.pos), glyph: old, size: this.size }));
    this.set(g); s.free(); audio.sfx('hang'); void this.sheet.push(0.35);
    game.lex.see(g, `${this.stage.place}:${this.def.id}`);
    await this.judge();
  }
  /** Somebody reads what hangs here. If the page is reloaded meanwhile, it is read again. */
  private async judge(): Promise<void> {
    const f = this.def.hung, open = `${this.key}?`; if (!f || !this.value) return;
    slips()[open] = '1'; this.busy = true;
    await safely(this.id, () => f(this.value, this));
    this.busy = false; delete slips()[open]; store.touch();
  }
  back(): void { const v = this.value; if (!v) return; this.set(''); void this.stage.home(this.stage.sheets.add({ at: v3(this.sheet.pos), glyph: v, size: this.size, cord: this.cord })); this.def.empty?.(); }
  /** The leaf is blown off, lands over there, and goes back into her bag. */
  async blow(to: V3, seconds = 0.9): Promise<void> {
    const v = this.value; if (!v) return;
    this.set(''); void this.sheet.push(0.7, 1.6); audio.sfx('flutter');
    const s = this.stage.sheets.add({ at: v3(this.sheet.pos), glyph: v, size: this.size });
    await s.fly([to[0], to[1] + this.size, to[2]], seconds, { lean: 1, up: 0.9 }); await this.stage.ctx.wait(0.7); await this.stage.home(s);
  }
  clear(): void { this.set(''); }
}

export interface PlateDef {
  /** Where she goes when she turns it. Default: straight up to it. */
  stand?: readonly [number, number];
  id: string;
  /** Middle of the plate. */
  at: V3;
  /** Two words, front first. */
  sides: readonly [string, string];
  size?: number;
  yaw?: number;
  style?: 'carved' | 'paint' | 'ink';
  color?: string;
  when?: () => boolean;
  /** What a click gets while it cannot be turned (src/game/asleep.ts). */
  not?: InteractDef['not'];
  /** It shows this word now. live = false right after a reload. */
  turned: (word: string, live: boolean) => void | Promise<void>;
  /** The thing on the pin, if you have modelled one: it turns with the word. */
  turn?: (k: number) => void;
}
export class Plate {
  private busy = false;
  constructor(readonly stage: Stage, readonly def: PlateDef) {
    const c = stage.ctx, key = `${c.id}.plate.${def.id}`;
    const w = stage.sign({ id: `plate.${def.id}`, text: this.text(), at: def.at, size: def.size ?? 0.4, yaw: def.yaw, style: def.style ?? 'carved', ...(def.color ? { color: def.color } : {}), touch: false });
    this.write = w;
    this.item = c.interact({ id: `plate:${def.id}`, at: def.at, r: Math.max(0.5, (def.size ?? 0.4) * def.sides[0].length * 0.6), sign: this.text(), ...(def.stand ? { stand: def.stand } : {}), when: () => !this.busy && (def.when?.() ?? true), ...(def.not !== undefined ? { not: def.not } : {}), use: () => this.flip() });
    void c.opened.then(() => def.turned(this.value, false));
    this.key = key;
  }
  private readonly item: Interactable;
  private readonly write: { set(text: string): void; opacity(k: number): void };
  private readonly key: string;
  private text(): string { return this.def.sides[store.num(`${this.stage.ctx.id}.plate.${this.def.id}`) ? 1 : 0]; }
  /** The word it shows. */
  get value(): string { return this.text(); }
  async flip(): Promise<void> {
    if (this.busy) return;
    const c = this.stage.ctx;
    this.busy = true; audio.sfx('switch');
    store.set(this.key, store.num(this.key) ? 0 : 1);
    let swapped = false;
    await c.tween(0.45, (k) => { this.def.turn?.(k); this.write.opacity(Math.abs(1 - 2 * k)); if (k > 0.5 && !swapped) { swapped = true; this.write.set(this.text()); this.item.def.sign = this.text(); } }, ease.inOut);
    this.write.opacity(1);
    game.lex.see(this.value, `${this.stage.place}:${this.def.id}`);
    this.stage.progress();
    this.busy = false;
    await this.def.turned(this.value, true);
  }
}
