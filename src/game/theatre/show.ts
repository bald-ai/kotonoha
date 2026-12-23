/**
 * Show: the stage as a machine. It knows who stands where, has its own clock (three times as fast when she taps), and gives the rules in acts.ts
 * a handful of verbs: walk, hop, gulp, puff, wear. No camera, no DOM, no scene in here; the world outside is told through `Outside`.
 *
 *   const show = new Show({ material, base, word: (id) => channel });
 *   show.cast([{ id: 'neko', x: -2.4, job: 'ga' }, { id: 'sakana', x: 1.2, job: 'o' }]);     // the preview: who is on the rail stands on the stage
 *   await show.perform(plan);                                                              // 2 to 5 seconds
 *   show.reset();
 */
import { ease, type Ease } from '../../core/ease';
import type { WorldMaterialOptions } from '../../core/materials';
import { Script } from '../../core/script';
import { CAST, type ActorId } from './cast';
import { Cut } from './cut';
import { Air, TABLE, Wardrobe, type Emote } from './extras';
import { Jobs, TOOLS, type Job } from './tools';
import { Bites } from './moon';

/** One word with everything that hangs on it: the small cat, the cat's umbrella. n = which copy, when the same word stands there twice. */
export interface Role { readonly id: ActorId; readonly n: 0 | 1; readonly size: number; readonly owner?: ActorId }
export type Where = 'in' | 'on' | 'under' | 'to';
export interface Plan {
  readonly verb: string;
  readonly agents: readonly Role[]; readonly objects: readonly Role[]; readonly mates: readonly Role[];
  /** Where it is aimed; without `at` the place stands alone (なかに = "inside"). */
  readonly goal?: { readonly at?: Role; readonly where: Where };
  readonly twist?: string; readonly too?: boolean;
  readonly text: string; readonly romaji: string; readonly english: string;
}
export interface SoundOpts { pan?: number; pitch?: number; gain?: number; delay?: number; who?: string; on?: string }
/** What the audience does. Every one of these resolves by itself or is over before the next play. */
export type Reaction = 'laugh' | 'gasp' | 'cry' | 'aww' | 'clap' | 'hush' | 'candy' | 'dance' | 'yawn' | 'duck' | 'moon' | 'lean' | 'what' | 'spoons' | 'none';
/** Everything beyond the edge of the stage. All optional: tests run without it. */
export interface Outside {
  sfx?(name: string, o?: SoundOpts): void;
  /** strength 0..1 */
  crowd?(r: Reaction, k?: number): void;
  /** 0 = the moon hangs in the sky … 3 = eaten. */
  bites?(n: number): void;
  /** The moon in the sky does what the moon on the stage does. */
  moon?(): Cut | null;
  /** The stage shakes. */
  shake?(k: number): void;
  /** Somebody's tongue shoots out of the front row and takes the thing away: resolves when it is gone. */
  tongue?(c: Cut, show: Show): Promise<void>;
  night?(): boolean;
  snow?(): boolean;
  /** Somebody has grown a mark (what it has eaten); null = everybody is as they were cut out. */
  marked?(c: Cut | null, from?: ActorId): void;
}
export interface Placed { readonly id: ActorId; readonly x: number; readonly job: Job | null; readonly size?: number; readonly owner?: ActorId; readonly n?: 0 | 1 }

/** Lanes, front to back. */
export const LANE = { front: -0.55, middle: -1.0, back: -1.5 } as const;
export const WING = 6.6;
const TWO = (n: 0 | 1, id: ActorId): string => (n ? `${id}2` : id);

export class Show {
  readonly script = new Script();
  /** 3 while she is in a hurry. */
  hurry = false;
  readonly wardrobe: Wardrobe; readonly air: Air; readonly table: Cut; readonly tools: Cut;
  readonly cuts = new Map<string, Cut>();
  /** Everybody, for the renderer. */
  readonly all: Cut[] = [];
  /** Who holds which job, for lamp, hook, boat and cord. */
  readonly jobs = new Map<Cut, Job>();
  readonly out: Outside;
  busy = false;
  /** Moon eaten: how many bites, by whom. */
  bites = 0; eater: Cut | null = null;
  /** The cat has seen the picture with the child: it holds the fish and cannot eat it any more. */
  loves = false;
  private readonly made: (c: Cut) => void;
  private run = 0;

  /** The drawing on the backdrop: which one, and how far the brush has come. */
  readonly drawing = { cut: null as Cut | null, clip: { value: 99 } };
  readonly biting = new Bites();
  readonly tags: Jobs;
  buns = 0;
  private readonly flying = { n: -1, k: 0, x: 0, y: 0 };
  private readonly eyes = { a: null as Cut | null, o: null as Cut | null, k: 0, on: false };

  constructor(readonly o: { /** surface of the puppets; 'sketch' = a drawing in plain ink, 'tsuki' = something that can be bitten */ material?: (id: string) => WorldMaterialOptions; base?: { x: number; y: number; z: number }; word?: (id: ActorId) => number; out?: Outside; onCut?: (c: Cut) => void } = {}) {
    this.out = o.out ?? {}; this.made = o.onCut ?? (() => { /* nobody listens */ });
    const m = this.mat('');
    this.wardrobe = new Wardrobe(this.mat('marks')); this.air = new Air(m);
    this.table = this.keep(new Cut(TABLE, m)); this.tools = this.keep(new Cut(TOOLS, { ...m, line: 'normal' })); this.tools.blinks = false;
    this.tags = new Jobs(this.tools, () => { this.dashes(); });
  }
  private mat(id: string): { material?: WorldMaterialOptions } { return this.o.material ? { material: this.o.material(id) } : {}; }
  private keep(c: Cut): Cut { if (this.o.base) c.base = this.o.base; this.all.push(c); this.made(c); return c; }
  /** Cut somebody out. Do it while building: all paper is ready before the curtain opens. */
  make(id: ActorId, n: 0 | 1 = 0): Cut {
    const k = TWO(n, id); let c = this.cuts.get(k); if (c) return c;
    const first = n ? this.make(id) : undefined;
    c = this.keep(new Cut(CAST[id], { ...this.mat(id), ...(this.o.word ? { word: this.o.word(id) } : {}), ...(first ? { like: first } : {}) }));
    this.cuts.set(k, c); return c;
  }
  /** One more of somebody, for crowds of paper. It never stands on the rail. */
  extra(id: ActorId): Cut { return this.keep(new Cut(CAST[id], { ...this.mat(id), like: this.make(id) })); }
  id(c: Cut): ActorId { return c.def.id as ActorId; }

  // ───────────────────────── who is on stage
  /** The row on the rail has changed: everybody who is named comes on, everybody else goes. They stand above their words. */
  cast(row: readonly Placed[], now = false): void {
    const want = new Set<Cut>();
    this.jobs.clear();
    row.forEach((r, i) => {
      const c = this.make(r.id, r.n ?? 0); want.add(c);
      if (r.job) this.jobs.set(c, r.job);
      const x = Math.max(-3.9, Math.min(3.9, r.x)), others = row.filter((_, k) => k !== i), near = others.length ? others.reduce((a, b) => (Math.abs(b.x - r.x) < Math.abs(a.x - r.x) ? b : a)).x : 0;
      c.size = r.size ?? 1; c.z = CAST[r.id].mass > 4 ? LANE.back : i & 1 ? LANE.middle : LANE.front; c.def.thing && this.wake(c, false);
      if (now || !c.visible) { if (now) { this.home(c, x); c.dir = near >= x ? 1 : -1; c.snap(); c.show(); } else { this.home(c, x < 0 ? -WING : WING); c.dir = x < 0 ? 1 : -1; c.snap(); c.show(); void this.walk(c, x).then(() => { c.dir = near >= x ? 1 : -1; }); } }
      else if (Math.abs(c.x - x) > 0.05) void this.walk(c, x).then(() => { c.dir = near >= x ? 1 : -1; });
      else c.dir = near >= x ? 1 : -1;
      if (r.owner) this.wardrobe.wear(c, r.owner);
    });
    for (const c of this.cuts.values()) if (c.visible && !want.has(c)) { if (now) c.hide(); else void this.leave(c); }
  }
  /** Feet on the floor, or at the height it hangs. */
  home(c: Cut, x: number): void { c.set(x, c.def.hover ?? 0); }
  async leave(c: Cut): Promise<void> { const to = c.x < 0 ? -WING : WING; await this.walk(c, to, { speed: 1.5 }); if (Math.abs(c.x) > WING - 0.2) c.hide(); }
  /** Things open their eyes. */
  wake(c: Cut, on = true): void { if (c.def.thing) c.eye = on ? 1 : 0; }
  role(r: Role): Cut {
    const c = this.make(r.id, r.n);
    if (!c.visible) { this.home(c, c.x < 0 ? -WING : WING); c.show(); }
    c.size = r.size; if (r.owner && !this.wardrobe.wears(c, r.owner)) this.wardrobe.wear(c, r.owner);
    return c;
  }
  /** Someone the play needs but nobody has put on the rail yet: there at once, at x. */
  async bring(r: Role, x: number, z: number = LANE.middle): Promise<Cut> { const was = this.make(r.id, r.n).visible, c = this.role(r); c.z = z; if (!was) { this.home(c, x < 0 ? -WING : WING); c.snap(); await this.walk(c, x, { speed: 2 }); } return c; }

  // ───────────────────────── verbs for the rules
  wait(s: number): Promise<void> { return this.script.wait(s); }
  tween(s: number, f: (k: number) => void, e?: Ease): Promise<void> { return this.script.tween(s, f, e); }
  sfx(name: string, o: SoundOpts & { at?: Cut } = {}): void { const { at, ...r } = o; this.out.sfx?.(name, at ? { pan: Math.max(-1, Math.min(1, at.x / 6)), ...r } : r); }
  crowd(r: Reaction, k = 1): void { this.out.crowd?.(r, k); }

  /** In its own way and at its own pace; turns first. Steps you can hear. */
  async walk(c: Cut, x: number, o: { speed?: number; keepDir?: boolean } = {}): Promise<void> {
    const x0 = c.x, d = Math.abs(x - x0), run = (c as unknown as { going?: number }), my = (run.going = (run.going ?? 0) + 1);
    if (d < 0.02) return;
    if (!o.keepDir) c.dir = x > x0 ? 1 : -1;
    const t = Math.max(0.22, Math.min(1.35 + d * 0.06, d / (c.def.speed * (o.speed ?? 1))));                 // nobody waits for a mountain
    let steps = Math.floor(c.ph);
    await this.tween(t, (k) => { if (run.going !== my) return; c.x = x0 + (x - x0) * k; if (Math.floor(c.ph) !== steps) { steps = Math.floor(c.ph); this.foot(c); } }, (u) => (u < 0.12 ? (u * u) / 0.24 : u > 0.88 ? 1 - ((1 - u) * (1 - u)) / 0.24 : u - 0.06) / 0.88 * 1.0);
  }
  private foot(c: Cut): void { const g = c.gait; if (g === 'swim' || g === 'float' || g === 'flap') return; this.sfx(g === 'stomp' ? 'thud' : 'step', { at: c, on: 'paper', gain: g === 'stomp' ? 0.35 : 0.5, pitch: c.def.mass > 2 ? -5 : 3 }); if (g === 'stomp') this.out.shake?.(0.12); }
  stop(c: Cut): void { const r = c as unknown as { going?: number }; r.going = (r.going ?? 0) + 1; }
  /** A leap to x, y; h = how high above the straight line. */
  async hop(c: Cut, x: number, y: number, h = 0.8, t = 0.42): Promise<void> {
    this.stop(c); const x0 = c.x, y0 = c.y;
    c.sq = -0.16; await this.wait(0.10); c.sq = 0.14; c.carried = true;
    await this.tween(t, (k) => { c.x = x0 + (x - x0) * k; c.y = y0 + (y - y0) * k + 4 * h * k * (1 - k); }, ease.linear);
    c.sq = 0; c.bump(-0.7); c.carried = false; this.sfx('step', { at: c, on: 'paper' });
  }
  /** On a straight or soft line, without steps. */
  async slide(c: Cut, x: number, y: number, t = 0.4, e: Ease = ease.soft): Promise<void> { this.stop(c); const x0 = c.x, y0 = c.y, was = c.carried; c.carried = true; await this.tween(t, (k) => { c.x = x0 + (x - x0) * k; c.y = y0 + (y - y0) * k; }, e); c.carried = was; }
  // ───────────────────────── the moon, the dumplings, the long look, the drawing
  /** The n-th bite, on the stage and in the sky. */
  bite(m: Cut, n: number): void { this.bites = n; this.biting.of = m; this.biting.n = n; this.out.bites?.(n); }
  /** One dumpling flies into a mouth. */
  async bun(a: Cut): Promise<void> {
    const n = Math.max(0, this.buns - 1), f = this.flying; if (this.buns <= 0) return;
    const m = this.spot(a, 'mouth'), x1 = m.x - (-0.22 + n * 0.24), y1 = m.y - 1.0; f.n = n;
    await this.tween(0.22, (k) => { f.k = k; f.x = x1 * k; f.y = y1 * k + 1.6 * k * (1 - k); }, ease.linear);
    this.buns = n; f.n = -1;
  }
  /** The table comes down from above. */
  lay(z: number): Cut { const t = this.table; t.reset(); t.pose = () => { this.food(); }; this.buns = 3; this.flying.n = -1; t.set(0, 3.4, z); t.show(); t.snap(); void this.tween(0.34, (k) => { t.y = 3.4 * (1 - k); }, ease.in).then(() => { t.bump(-0.5); this.sfx('thud', { at: t, gain: 0.5 }); }); return t; }
  private food(): void { const f = this.flying, j = this.table.j; for (let i = 0; i < 3; i++) { const b = j[`bun${i}`], on = i < this.buns ? 1 : 0; b.sx = b.sy = on; if (i === f.n) { b.x = f.x; b.y = f.y; b.sx = b.sy = 1 - 0.5 * f.k; } } }
  /** Little lights run from its eyes to the other one. */
  gaze(a: Cut, o: Cut, on: boolean): void { const e = this.eyes; e.a = a; e.o = o; e.on = on; }
  private dashes(): void {
    const e = this.eyes, j = this.tools.j, k = e.k, a = e.a, o = e.o;
    for (let i = 0; i < 5; i++) {
      const d = j[`dash${i}`]; if (k < 0.03 || !a || !o) { d.sx = d.sy = 0; continue; }
      const p = a.spot('eyes', P), x0 = p.x - a.base.x, y0 = p.y - a.base.y, x1 = o.x, y1 = o.y + o.def.h * 0.55 * o.sizeNow, L = Math.hypot(x1 - x0, y1 - y0) || 1, u = (i / 5 + this.tools.t * 0.55) % 1, s = Math.sin(u * Math.PI) * k;
      const m = 0.30 / L, t = m + u * (1 - 2 * m); d.x = x0 + (x1 - x0) * t; d.y = y0 + (y1 - y0) * t; d.rz = Math.atan2(y1 - y0, x1 - x0); d.sx = d.sy = s;
    }
  }
  private readonly sketches = new Map<ActorId, Cut>();
  /** Ink copies share the mesh; make them while building, too. */
  makeSketch(id: ActorId): Cut { let c = this.sketches.get(id); if (!c) { c = this.keep(new Cut(CAST[id], { ...this.mat('sketch'), like: this.make(id) })); this.sketches.set(id, c); } return c; }
  /** Draws somebody on the backdrop, in one go from left to right. It stays until the curtain. */
  async sketch(id: ActorId, x: number, t: number): Promise<void> {
    const c = this.makeSketch(id); if (this.drawing.cut) this.drawing.cut.hide(); this.drawing.cut = c;
    c.reset(); c.stiff = 1; c.eye = 1; c.size = Math.min(1.5, 2.9 / c.def.h, 4 / c.def.w); c.set(x, 0.35 + (c.def.hover ?? 0) * 0.4, -2.55); c.snap(); c.show();
    const w = c.def.w * c.size * 0.62, X = this.bx + x; this.drawing.clip.value = X - w;
    await this.tween(t, (k) => { this.drawing.clip.value = X - w + 2 * w * k; }, ease.inOut); this.drawing.clip.value = 99;
  }
  /** World place of a spot, in metres of the stage. */
  spot(c: Cut, name: string): { x: number; y: number } { c.update(0); const p = c.spot(name, P); return { x: p.x - c.base.x, y: p.y - c.base.y }; }
  /** o disappears into a's mouth. */
  async swallow(a: Cut, o: Cut, t = 0.20): Promise<void> {
    this.stop(o); const x0 = o.x, y0 = o.y, s0 = o.size, spin = o.dir * a.dir > 0 ? -1.6 : 1.6; o.carried = true;
    await this.tween(t, (k) => { const m = this.spot(a, 'mouth'), u = k * k; o.x = x0 + (m.x - x0) * k; o.y = y0 + (m.y - y0 - o.def.h * 0.4 * s0 * (1 - k)) * k; o.size = s0 * (1 - u * 0.97); o.snapSize(); o.spin = spin * u; }, ease.linear);
    o.hide(); o.spin = 0; o.carried = false; o.size = s0;
  }
  /** White paper smoke. */
  puff(x: number, y: number, z = LANE.front + 0.25, n = 5, s = 1): void { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.4; this.air.add('puff', this.bx + x + Math.cos(a) * 0.12, this.by + y + Math.sin(a) * 0.08, this.bz + z + i * 0.01, { vx: Math.cos(a) * 1.1 * s, vy: Math.sin(a) * 0.8 * s + 0.25, d: 0.5 + i * 0.03, s: s * (0.9 + 0.2 * (i & 1)), vr: (i & 1 ? 1 : -1) * 0.8 }); } }
  emote(kind: Emote, c: Cut, o: { spot?: string; n?: number; vx?: number; vy?: number; g?: number; d?: number; s?: number; dx?: number; dy?: number } = {}): void {
    const p = this.spot(c, o.spot ?? 'crown'), n = o.n ?? 1;
    for (let i = 0; i < n; i++) this.air.add(kind, this.bx + p.x + (o.dx ?? 0) + (i - (n - 1) / 2) * 0.22, this.by + p.y + 0.15 + (o.dy ?? 0) + i * 0.08, this.bz + c.z + 0.25, { vx: (o.vx ?? 0) + (i - (n - 1) / 2) * 0.35, vy: o.vy ?? 0.7, g: o.g ?? 0, d: (o.d ?? 0.95) + i * 0.12, s: o.s ?? 1 });
  }
  /** The mark of `from` pops out on c, with a noise and a wobble. */
  grow(c: Cut, from: ActorId): void {
    const p = this.spot(c, 'belly'); this.puff(p.x, p.y + 0.3, c.z + 0.2, 5, 0.9); this.sfx('pof', { at: c }); c.bump(0.9);
    const m = this.wardrobe.wear(c, from); if (m.gait && !(c.def.thing && c.def.gait === 'roll')) c.gait = m.gait; if (m.size) c.size *= m.size;
    if (from === 'tsuki') this.eater = c;
    this.out.marked?.(c, from);
  }
  private get bx(): number { return this.o.base?.x ?? 0; }
  private get by(): number { return this.o.base?.y ?? 0; }
  private get bz(): number { return this.o.base?.z ?? 0; }

  /** Sits down on somebody and goes where he goes. */
  mount(c: Cut, host: Cut, spot = 'seat'): void { this.stop(c); c.on = host; c.onSpot = spot; c.sink = 0; c.carried = true; c.z = host.z + (spot === 'seat' ? 0.02 : 0.24); }
  dismount(c: Cut): void { c.on = null; c.carried = false; }
  private ride(c: Cut): void {
    const h = c.on!; if (!h.visible) return; const p = h.spot(c.onSpot, P);
    // a rider sits with its seat, not with its feet: four-legged ones a little lower
    c.x = p.x - h.base.x; c.y = p.y - h.base.y - (c.onSpot === 'seat' ? 0.10 * c.sizeNow : c.def.h * 0.5 * c.sizeNow) - c.sink; c.spin = p.a * 0.8;
  }

  // ───────────────────────── plays
  /** Runs one play; resolves false when something cut it short. */
  async perform(act: () => Promise<void>): Promise<boolean> {
    const my = ++this.run; this.busy = true; this.hurry = false;
    await act();
    if (my !== this.run) return false;
    this.busy = false; this.hurry = false; return true;
  }
  /** Stop in the middle of whatever is going on: nothing that was waiting will ever continue. */
  cancel(): void { this.run++; this.script.clear(); this.busy = false; this.hurry = false; }
  /** Everybody as they were cut out. Whoever is on the rail stays; marks go. The moon comes back unless `keepMoon`. */
  reset(o: { keepMoon?: boolean } = {}): void {
    this.wardrobe.lose(null, true); this.out.marked?.(null); this.air.clear(); this.table.hide(); this.eyes.on = false; this.eyes.k = 0;
    if (this.drawing.cut) { this.drawing.cut.hide(); this.drawing.cut = null; }
    for (const c of this.cuts.values()) c.reset();
    if (!o.keepMoon) { this.bites = 0; this.biting.n = 0; this.eater = null; this.out.bites?.(0); } else if (this.eater) this.wardrobe.wear(this.eater, 'tsuki');
  }
  update(dt: number): void {
    const d = this.hurry ? dt * 3 : dt;
    this.script.update(d);
    const a = this.all, e = this.eyes; e.k += ((e.on ? 1 : 0) - e.k) * (1 - Math.exp(-d * 9));
    this.tags.update(d, this.jobs);
    for (let i = 0; i < a.length; i++) if (!a[i].on) a[i].update(d);
    for (let i = 0; i < a.length; i++) { const c = a[i]; if (c.on) { this.ride(c); c.update(d); } }
    this.wardrobe.update(d); this.air.update(d); this.biting.update(d);
  }
}
const P = { x: 0, y: 0, z: 0, a: 0, sx: 1, sy: 1 };
