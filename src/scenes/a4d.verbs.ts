/**
 * IV-D: what the words do. Every verb is one small machine with four ways to run (a4d.rules.ts), looks only at its own state, and can be changed into
 * any other at any moment. set(…, live = false) jumps to how it is.
 */
import { Matrix4, Quaternion, Vector3, Euler, type InstancedMesh } from 'three';
import { fx as magic } from '../fx';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import type { Stage } from '../game';
import { clamp, lerp, smoothstep, type V3 } from '../kit/geo';
import { became } from './a4d.air';
import type { Kettle } from './a4d.kettle';
import type { Guests } from './a4d.guests';
import type { Place } from './a4d.place';
import { BENDS, CUPS, DECK, GAP, HOUSE, KETTLE, SECOND, SPRING, stair, STONES, TABLE, type StemId } from './a4d.plan';
import type { How, State } from './a4d.rules';

const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), v = new Vector3(), sc = new Vector3(), o3: [number, number, number] = [0, 0, 0];
const put = (m: InstancedMesh, i: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number): void => { e.set(rx, ry, rz); m4.compose(v.set(x, y, z), q.setFromEuler(e), sc.setScalar(s)); m4.toArray(m.instanceMatrix.array, i * 16); };

/** Seconds from the slope into the clouds, and how far apart they set off. */
const FALL = 4.6, SOFT = 7.4;
/** Where one stands to pull at the table. */ const HAUL: V3 = [-3.45, DECK.y, 1.35];
/** Cups are as big as they feel in the morning. */ const CUP = 1.5;

export class Verbs {
  /** Seconds since the last crank, for each verb. */ private readonly t: Record<StemId, number> = { ake: 0, ochi: 0, waki: 0, hakobi: 0, nomi: 0, ki: 0, yasumi: 0 };
  readonly how: Record<StemId, How>;
  /** Where the kettle was sent last: whoever comes later has the right of way. */ private errand = 0;
  guests!: Guests;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly p: Place, readonly kettle: Kettle, readonly s: State) { this.how = { ...s.how }; for (let i = 0; i < STONES.n; i++) { this.sp.push({ x: 0, y: 0, z: 0, a: i * 1.3, b: 0, c: 0, hx: 0, hy: 0, hz: 0, sink: 0, load: 0 }); } }
  get her(): Courier { return this.ctx.player as Courier; }
  private pan(x: number): number { return clamp((x - 1) / 11, -0.8, 0.8); }
  sfx(n: Parameters<typeof audio.sfx>[0], x: number, gain = 0.6, pitch = 0): void { audio.sfx(n, { gain, pan: this.pan(x), pitch }); }

  /** The crank has gone round. */
  set(stem: StemId, live: boolean): void {
    const was = this.how[stem], now = this.s.how[stem]; this.how[stem] = now; this.t[stem] = 0;
    switch (stem) { case 'ake': this.ake(was, now, live); break; case 'ochi': this.ochi(was, now, live); break; case 'waki': this.waki(was, now, live); break; case 'hakobi': this.hakobi(was, now, live); break; case 'nomi': this.nomi(was, now, live); break; case 'ki': this.ki(was, now, live); break; case 'yasumi': this.guests.rest(now, live); if (live && now === 'both') this.nap(); break; }
  }
  /** 休みましょう: she as well, and the kettle. For five seconds nobody is awake on this mountain. */
  private nap(): void { const { ctx, her, kettle } = this, t = ++this.tea; void this.seat().then(async (ok) => { if (!ok || t !== this.tea) return; void her.play('sleep' as never); kettle.settle('sleep'); this.g.fox.settle('sleep'); await ctx.wait(5.5); if (ctx.gone) return; this.g.fox.settle('sit'); kettle.settle('stand'); if (her.act === 'sleep') { her.relax(); void her.play('surprise' as never); } }); }
  /** Everything as it stands in the state. */
  jump(): void { for (const id of Object.keys(this.how) as StemId[]) this.set(id, false); this.home(false); }

  // ─────────────────────────────────────────────────────────────── the kettle

  /** Where it is when nobody needs it. */
  spot(): V3 { const s = this.s; return s.here || s.out ? KETTLE.seat : s.over && s.open ? KETTLE.fire : KETTLE.start; }
  /** Sends it somewhere. false = something else came between. */
  private async send(to: V3, yaw: number, live = true): Promise<boolean> {
    const mine = ++this.errand, k = this.kettle; k.low = to === KETTLE.fire ? 0 : 1; if (!live) { k.nav = null; k.place(to, yaw); return true; }
    k.nav = this.ctx.nav; k.relax(); k.settle('trot'); const far = Math.hypot(to[0] - k.pos.x, to[2] - k.pos.z); if (far > 0.25) { if (Math.abs(to[1] - k.pos.y) > 0.6 || !(await k.walkTo(to, { near: 0.1 }))) { if (mine !== this.errand) return false; k.place(to, yaw); } } if (mine !== this.errand || this.ctx.gone) return false; k.nav = null; k.place(to, yaw); return true;
  }
  home(live: boolean): void { const p = this.spot(), fire = p === KETTLE.fire; void this.send(p, fire ? 0.35 : p === KETTLE.table ? 0.9 : p === KETTLE.seat ? -0.42 : 0.5, live).then((ok) => { if (ok) this.kettle.settle(fire ? (this.how.waki === 'now' || this.how.waki === 'both' ? 'simmer' : this.how.waki === 'not' || this.how.waki === 'held' ? 'ice' : 'perch') : 'stand'); }); }
  /** She goes over for water, and it knows what for: it trots along the stones ahead of her and waits at the spring. */
  over(): void { const mine = ++this.errand, k = this.kettle; k.low = 1; k.nav = this.ctx.nav; k.relax(); k.settle('trot'); void k.walkTo([SPRING[0] - 1.1, SPRING[1], SPRING[2] + 0.9], { near: 0.3, speed: 3.6 }).then(() => { if (mine === this.errand && !this.ctx.gone) k.lookAt(this.her); }); }
  /** With the water in it: back over the stones on its own feet, and to its place. */
  back(): void { const mine = ++this.errand, k = this.kettle; k.nav = this.ctx.nav; k.lookAt(null); k.relax(); k.settle('trot'); void k.walkTo([GAP.from[0] - 0.8, 0, GAP.from[2] + 0.4], { near: 0.3, speed: 3.6 }).then(() => { if (mine === this.errand && !this.ctx.gone) this.home(true); }); }
  /** ましょう: two of them. She comes, takes hold, and stays for as long as it lasts. */ private hand = 0; private helping = false;
  private async join(to: V3, yaw: number, pose: string): Promise<void> { const h = this.her, mine = ++this.hand; this.helping = false; if (h.pos.x > 8) return; await Promise.race([h.walkTo(to, { near: 0.15 }), this.ctx.wait(4)]); if (mine !== this.hand || this.ctx.gone) return; if (Math.hypot(h.pos.x - to[0], h.pos.z - to[2]) < 0.6) { h.stop(); h.place([h.pos.x, h.pos.y, h.pos.z], yaw); h.settle(pose as never); this.helping = true; } }
  private release(): void { this.hand++; if (this.helping) { this.helping = false; this.her.settle('stand' as never); void this.her.play('nod' as never); } }

  /** Left alone it cannot keep still. */ private idle = 4;
  private fidget(dt: number): void {
    const k = this.kettle; if ((this.idle -= dt) > 0 || k.act || k.walking || (k.base !== 'stand' && k.base !== 'perch')) return; const n = Math.floor(this.ctx.time * 7.3); this.idle = 4.5 + (n % 5); if (k.boil > 0.5 && n % 2) { void k.play('nod'); return; }
    void k.play((['look', 'wave', 'nod', 'peek', 'listen', 'yawn', 'scratch'] as const)[n % 7]);
  }

  // ─────────────────────────────────────────────────────────────── 開け: the shutters

  private lift = 0; private stage = 0; /** both have hold of it */ private two = false;
  private hang(): void { this.p.shutters.rotation.x = -1.46 * this.lift; }
  /** Somebody has knocked at the shutters. */ rattle(): void { if (this.lift > 0.02) return; void this.ctx.tween(0.5, (k) => { this.p.shutters.rotation.x = this.lift > 0.02 ? -1.46 * this.lift : -0.05 * (1 - k) * Math.abs(Math.sin(k * 16)); }, ease.linear); }
  private ake(was: How, now: How, live: boolean): void {
    this.stage = 0; this.p.nest.visible = this.s.open && now !== 'both'; this.p.bird.visible = !this.s.open;
    if (now === 'done') { this.lift = 1; if (live && was !== 'done') this.home(false); }
    else if (now === 'rest' || now === 'not') { if (this.lift > 0 && live) { this.sfx('slap', -6, 0.8, -4); became.slam(); this.ctx.cam.shake(0.05); } this.lift = 0; if (live) { this.kettle.play('shake').catch(() => { /* never */ }); } }
    else if (now === 'now' || now === 'both') { if (live && now === 'both') { this.two = false; void this.join([-6.35, HOUSE.floor, 0.85], 3.05, 'aloft').then(() => { this.two = true; }); } if (this.lift > 0.2) { this.lift = 0; if (live) this.sfx('slap', -6, 0.7, -4); } if (live) void this.send(KETTLE.push, Math.PI + HOUSE.yaw).then((ok) => { if (ok && (this.how.ake === 'now' || this.how.ake === 'both')) { this.kettle.settle('heave'); this.stage = 1; this.t.ake = 0; } }); else { this.lift = now === 'both' ? 1 : 0; this.stage = 1; } }
    this.hang();
  }
  private tickAke(dt: number): void {
    const h = this.how.ake, t = (this.t.ake += dt);
    if (this.stage === 0 || (h !== 'now' && h !== 'both')) return;
    if (h === 'both') { if (!this.two) return; if (this.lift < 1) { const w = this.lift; this.lift = Math.min(1, this.lift + dt * 0.55); if (w === 0) this.sfx('creak', -6, 0.6); if (this.lift === 1) { this.sfx('tok', -6, 0.7); this.stage = 0; void this.kettle.play('yes'); this.release(); void this.ctx.wait(1.6).then(() => { if (this.how.ake === 'both') this.home(true); }); } this.hang(); } return; }
    // just far enough to see that there are cups in there, and down it comes
    const u = t % 8.5, w = this.lift; this.lift = u < 4.6 ? 0.50 * smoothstep(0, 3.2, u) + 0.010 * Math.sin(t * 40) * smoothstep(0.8, 3, u) : u < 4.72 ? 0.50 * (1 - (u - 4.6) / 0.12) : 0; if (w < 0.2 && this.lift >= 0.2) void this.g.tell('d4.shut');
    if (w > 0.03 && this.lift === 0) { became.slam(); this.sfx('slap', -6, 0.6, -5); this.kettle.settle('stand'); void this.kettle.play('oops'); this.ctx.cam.shake(0.04); } else if (w === 0 && this.lift > 0) { this.kettle.settle('heave'); this.sfx('creak', -6, 0.5, 3); } if (this.kettle.base === 'stand' && u > 7.0) this.kettle.settle('heave'); this.hang();
  }

  // ─────────────────────────────────────────────────────────────── おち: the stones

  private readonly sp: { x: number; y: number; z: number; a: number; b: number; c: number; /** from where it glides into its place */ hx: number; hy: number; hz: number; /** how deep it hangs under somebody's feet */ sink: number; load: number }[] = [];
  /** Somebody has pointed out to the hare where it is. */ fright = 0; private clock = 0; private readonly odd = [{ x: 0, y: 0, z: 0, a: 0 }, { x: 0, y: 0, z: 0, a: 0 }];
  /** Somewhere on the way down: u = 0 on the slope … 1 in the clouds. */
  private drop(i: number, u: number, out: { x: number; y: number; z: number }): void {
    const p = this.p.pile[i % this.p.pile.length], k = i % STONES.n, tx = 6.2 + ((k * 0.37) % 1) * 5.4, tz = 0.4 + ((k * 0.61) % 1) * 1.5; const roll = smoothstep(0, 0.30, u); out.x = lerp(p[0], tx, roll); out.z = lerp(p[2], tz, roll); out.y = lerp(p[1], p[1] - 1.4, roll) - Math.max(0, u - 0.16) ** 1.7 * 21; if (out.y < p[1] - 25) out.y = p[1] - 25;
  }
  private ochi(was: How, now: How, live: boolean): void {
    if (now === 'held' && was !== 'held') { for (const p of this.sp) { p.hx = p.x; p.hy = Math.max(p.y, -7); p.hz = p.z; } if (live) this.sfx('freeze', 8, 0.6, -3); }
    if (now === 'now' || now === 'both') { this.clock = was === 'now' || was === 'both' ? this.clock : 0; if (live) this.sfx('pebbles', 9, 0.8, -4); }
    if (now === 'done' && live) this.sfx('hush', 9, 0.5);
    this.stones(live ? 0 : 9);
  }
  private tickOchi(dt: number): void { const h = this.how.ochi; this.t.ochi += dt; if (h === 'now' || h === 'both') { this.clock += dt; this.stones(dt); } else if (h === 'held') this.stones(dt); }
  /** Which stone is under these feet, and how much of it is left above them? */
  private stones(dt: number): void {
    const h = this.how.ochi, t = this.t.ochi, S = this.p.stones, slow = h === 'both' ? SOFT : FALL;
    for (let i = 0; i < STONES.n; i++) {
      const p = this.sp[i], step = i < STONES.steps, size = step ? 0.95 : 0.5 + 0.1 * (i % 3), was = p.y;
      if (h === 'rest' || h === 'not') { const a = this.p.pile[i]; p.x = a[0]; p.y = a[1]; p.z = a[2]; p.b = p.c = 0; }
      else if (h === 'done') p.y = -40;
      else if (h === 'now' || h === 'both') { const pair = h === 'both' ? i - (i % 2) : i, u = ((this.clock + 0.4 + (pair * slow) / STONES.n) % slow) / slow; this.drop(pair, u, p); p.a += dt * (h === 'both' ? 0.5 : 1.1 + (i % 4) * 0.3); p.b += dt * (h === 'both' ? 0.2 : 0.7); p.c = p.b * 0.6; if (h === 'both') { const w = this.clock * 1.1 + pair, r = i % 2 ? 0.46 : -0.46; p.x += Math.cos(w) * r; p.z += Math.sin(w) * r; } if (was > -8.6 && p.y <= -8.6) this.splash(p.x, p.z, size); }
      else { // held: a long flat curve, and a few that found no place in it
        const k = ease.soft(clamp((t - (i % 5) * 0.05) / 0.85, 0, 1)); if (step) stair((i + 0.5) / STONES.steps, o3); else { o3[0] = 8.4 + ((i * 0.77) % 1) * 4; o3[1] = 1.4 + ((i * 0.43) % 1) * 3.6; o3[2] = -1.6 - ((i * 0.29) % 1) * 1.8; }
        const bob = Math.sin(t * 0.8 + i * 1.7) * 0.03; p.sink += (p.load - p.sink) * Math.min(1, dt * 7); p.x = lerp(p.hx, o3[0], k); p.y = lerp(p.hy, o3[1] - 0.30, k) + bob * k - p.sink; p.z = lerp(p.hz, o3[2], k); const full = Math.PI * 2; p.b = lerp(p.b, Math.round(p.b / full) * full, k * 0.12); p.c = lerp(p.c, Math.round(p.c / full) * full, k * 0.12); } // flat, so that one can walk on them, however long they have been falling
      put(S, i, p.x, p.y, p.z, p.b, p.a, p.c, size);
    }
    // the hare and the small fir
    const H = this.p.hare, F = this.p.fir, a = this.odd[0], b = this.odd[1];
    if (h === 'rest' || h === 'not') { H.position.set(STONES.top[0] + 0.7, STONES.top[1] + 0.75, STONES.top[2] + 0.5); H.rotation.set(0, -0.7, 0); F.position.set(STONES.top[0] - 0.9, STONES.top[1] - 0.1, STONES.top[2] + 1.9); F.rotation.set(0, 0, 0.12); }
    else if (h === 'done') { H.position.y = F.position.y = -40; }
    else if (h === 'now') { this.drop(7, ((this.clock + 1.0) % (FALL * 1.6)) / (FALL * 1.6), a); this.drop(12, ((this.clock + 3.1) % (FALL * 1.3)) / (FALL * 1.3), b); H.position.set(a.x + 0.6, a.y + 0.6, a.z + 0.6); H.rotation.set(this.clock * 2.2, -0.5, 0.4); F.position.set(b.x - 0.8, b.y, b.z); F.rotation.set(0.3, this.clock, this.clock * 1.4); }
    else if (h === 'both') { this.drop(9, ((this.clock + 1.5) % (SOFT * 1.7)) / (SOFT * 1.7), a); const w = Math.sin(this.clock * 1.3) * 0.35; H.position.set(a.x + 0.35, a.y, a.z + 1.0); H.rotation.set(0, 0.3, w); F.position.set(a.x - 0.35, a.y + 0.55, a.z + 1.0); F.rotation.set(0, 0, w); }
    else { const k = ease.soft(clamp(t / 0.85, 0, 1)); if (k < 1) { if (t < 0.05) { a.x = H.position.x; a.y = Math.max(-6, H.position.y); a.z = H.position.z; b.x = F.position.x; b.y = Math.max(-6, F.position.y); b.z = F.position.z; } H.position.set(lerp(a.x, 8.6, k), lerp(a.y, 2.0, k), lerp(a.z, 0.2, k)); F.position.set(lerp(b.x, 10.9, k), lerp(b.y, 1.9, k), lerp(b.z, -1.6, k)); }
      this.fright = Math.max(0, this.fright - dt * 0.5); H.rotation.set(this.fright * 0.5 * Math.sin(t * 5), 1.3, Math.sin(t * (9 + 14 * Math.ceil(this.fright))) * (0.14 * (Math.sin(t * 0.7) > 0 ? 1 : 0) + 0.30 * this.fright)); F.rotation.set(0, 0, Math.sin(t * 0.8) * 0.1); }
  }
  splash: (x: number, z: number, size: number) => void = () => { /* a4d.air.ts */ };
  /** She or the kettle walks over them: every stone sinks by a hand's breadth and remembers. */
  tread(x: number, z: number, y: number): void { const on = this.how.ochi === 'held'; for (let i = 0; i < STONES.steps; i++) { const p = this.sp[i]; if (!on) { p.load = 0; continue; } const d = Math.hypot(p.x - x, p.z - z), near = d < 0.55 && Math.abs(p.y + 0.4 - y) < 0.9; if (near && p.load < 0.12) { p.load = 0.13; this.sfx('tok', p.x, 0.5, -3 + i); } } }

  // ─────────────────────────────────────────────────────────────── わき: the kettle on the fire

  heat = 0; private beat = -1; private blub = 0; private watched = 0; private caught = 0;
  /** Is somebody looking? (The pointer is on it.) */ looking: () => boolean = () => false;
  private waki(was: How, now: How, live: boolean): void {
    const k = this.kettle; this.blub = 0; this.caught = 0;
    if (now === 'done') { this.heat = 1; k.boil = 1; if (live && was !== 'done') { this.sfx('kettle', -7, 0.9); void k.play('scream'); } if (k.pos.y > 0.5) k.settle('perch'); }
    else if (now === 'not' || now === 'held') { this.heat = 0; k.boil = 0; if (live) this.sfx('freeze', -7, 0.8, 2); k.settle('ice'); if (live) this.guests.all_('surprise'); }
    else if (now === 'now' || now === 'both') { this.heat = now === 'both' ? 0.8 : 0.45; k.boil = 0; if (live) this.sfx('light', -7, 0.6); k.settle(now === 'both' ? 'perch' : 'innocent'); }
    else { this.heat = 0; k.boil = 0; }
    this.p.pot.visible = now === 'both'; this.potAt(0); this.fire();
  }
  private fire(): void { const f = this.p.fire, s = Math.max(0.001, this.heat); f.scale.set(0.6 + 0.6 * s, s * 1.1, 0.6 + 0.6 * s); f.visible = this.heat > 0.01; }
  /** The small pot sits beside it, wherever that is. Now one of them hops, now the other. */
  private potAt(h: number): void { const k = this.kettle.pos; this.p.pot.position.set(k.x + 0.62, k.y + h, k.z + 0.10); this.p.pot.rotation.set(0, -0.35, h * 1.2); }
  private tickWaki(dt: number): void {
    const h = this.how.waki; this.t.waki += dt; if (this.heat > 0) { this.p.fire.scale.y = this.heat * (1.05 + 0.10 * Math.sin(this.ctx.time * 9) + 0.06 * Math.sin(this.ctx.time * 23)); }
    if (h === 'both') { const t = this.t.waki % 1.4, a = Math.max(0, Math.sin((t / 0.7) * Math.PI)), one = t < 0.7; this.kettle.boil = one ? 1.2 : 0.2; this.potAt(one ? 0 : Math.abs(a) * 0.12 + Math.abs(Math.sin(((t - 0.7) / 0.7) * Math.PI)) * 0.12); const n = Math.floor(this.t.waki / 0.7); if (n !== this.beat) { this.beat = n; this.sfx('bubble', -7, 0.5, n % 2 ? 5 : -2); if (n % 2 === 0 && !this.kettle.act) this.kettle.hop(0.07); } return; }
    if (h !== 'now') return; const k = this.kettle;
    // it does not boil while somebody is looking
    if (this.looking()) { if (this.blub > 0.2) { this.caught++; if (this.caught === 2) void this.g.tell('d4.boil'); this.sfx('tick', -7, 0.4, -6); } this.blub = 0; this.watched = 0.9; k.boil = 0; if (k.base !== 'innocent') k.settle('innocent'); return; }
    if (this.watched > 0) { this.watched -= dt; return; } const w = this.blub; this.blub += dt; if (k.base !== 'simmer') k.settle('simmer'); k.boil = 0.7; if (Math.floor(w / 0.62) !== Math.floor(this.blub / 0.62)) { this.sfx('bubble', -7, 0.6, ((Math.floor(this.blub / 0.62) * 5) % 7) - 3); k.hop(0.07); const F = KETTLE.fire; magic.smoke([F[0] + 0.12, F[1] + 0.78, F[2] + 0.5], { n: 2, size: 0.62, color: '#ffffff' }); }
  }

  // ─────────────────────────────────────────────────────────────── はこび: the table

  /** 0 = in the house, 1 = out in the sun. */ private way = 0; private lastPull = 0;
  private tableAt(): void {
    const T = this.p.table, a = TABLE.in, b = TABLE.out, k = this.way; T.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], Math.min(1, k * 2.5)), lerp(a[2], b[2], k)); T.rotation.y = lerp(HOUSE.yaw, 0, k); T.scale.x = lerp(0.5, 1, k); const out = this.how.hakobi === 'done' || (this.how.hakobi === 'both' && k === 1); this.p.parasol.visible = out; this.p.furled.visible = !out; this.p.cushion.visible = out; this.p.cushion.position.set(TABLE.out[0], TABLE.out[1], TABLE.out[2] + 0.92); this.cups();
  }
  /** Where the cups are when they are not in somebody's hands. */
  cups(): void { for (let i = 0; i < CUPS; i++) this.cup(i); }
  private hop = 0; /** Everything on the table hops a little: somebody has hit it. */ jolt(h: number, loud: number): void { this.hop = h * Math.min(1, 0.3 + loud * 0.12); }
  /** Seat i, 0..14: where its cup stands. */
  cupAt(i: number, o: [number, number, number]): void { if (this.guests?.shown) { o[0] = TABLE.out[0] + this.guests.seatX(i); o[1] = TABLE.out[1] + TABLE.h + (this.way < 0.9 ? 0.10 : 0); o[2] = TABLE.out[2] + this.guests.seatZ(i); return; } const T = this.p.table, a = (this.guests?.seatX(i) ?? 0) * T.scale.x, dz = this.guests?.seatZ(i) ?? 0, c = Math.cos(T.rotation.y), s = Math.sin(T.rotation.y); o[0] = T.position.x + a * c + dz * s; o[1] = T.position.y + TABLE.h; o[2] = T.position.z - a * s + dz * c; }
  cup(i: number): void {
    this.cupAt(i, o3); const G = this.guests, up = G?.turned(i) ?? true, l = G?.raised(i) ?? 0, h = this.her.pos;
    if (i === 14) { const k = Math.max(this.mine, l); if (k > 0 && Math.abs(h.x - TABLE.out[0]) < 1.2 && Math.abs(h.z - TABLE.out[2] - 1) < 0.9) { // (when she is not at the table it stays where it is)
        o3[0] = lerp(o3[0], h.x + Math.sin(this.her.yaw) * 0.27, k); o3[1] = lerp(o3[1], h.y + (l > this.mine ? 0.86 : 0.47), k) + Math.sin(k * Math.PI) * 0.06; o3[2] = lerp(o3[2], h.z + Math.cos(this.her.yaw) * 0.27, k); } }
    else { if (i === SECOND && this.slide > 0 && this.slide < 1) { const k = 1 - ease.out(this.slide); o3[0] += (this.seatOf(14) - o3[0]) * k; o3[2] += 0.42 * k; } o3[1] += l * 0.52; o3[2] -= l * (G?.seatZ(i) ?? 0) * 0.35; }
    if (i < 15) this.lifted[i] = o3[1] - TABLE.out[1] - TABLE.h; o3[1] += this.hop * (0.5 + 0.5 * ((i * 7) % 5) / 4); if (G?.shown && this.how.nomi === 'done' && !up) { put(this.p.cups, i, o3[0], o3[1] + 0.055 * CUP, o3[2], Math.PI * 0.47, (i * 2.4) % 6.2, 0, CUP); return; } // over: they lie on their sides, and nobody knows how it was
    put(this.p.cups, i, o3[0], o3[1] + (up ? 0.125 * CUP : 0), o3[2], up ? Math.PI : 0, i, 0, CUP);
  }
  /** How high every cup is over the table, for its steam. */ readonly lifted = new Float32Array(15);
  private seatOf(i: number): number { return TABLE.out[0] + this.guests.seatX(i); }
  private hakobi(was: How, now: How, live: boolean): void {
    this.lastPull = 0; const k = this.kettle; if (now === 'done') { this.way = 1; if (live && was !== 'done') this.home(false); }
    else if (now === 'rest' || now === 'not') { this.way = 0; if (live) this.home(true); }
    else if (now === 'now') { this.way = 0; if (live) void this.send(HAUL, -2.35).then((ok) => { if (ok && this.how.hakobi === 'now') { k.settle('haul'); this.lastPull = 1; this.t.hakobi = 0; } }); }
    else if (now === 'both') { if (this.way > 0.9) this.way = 0; if (!live) this.way = 1; else { this.pair = false; void this.send(HAUL, -2.35); void this.join([-4.2, HOUSE.floor, 0.9], 3.7, 'plough').then(() => { this.pair = true; }); } } else if (now === 'held' && live) this.kettle.settle('cross');
    this.p.rope.visible = false; this.tableAt();
  }
  private pair = false;
  /** The rope between the kettle and the corner of the table. */
  private tie(): void { const r = this.p.rope, k = this.kettle, T = this.p.table.position; r.visible = k.base === 'haul' || this.how.hakobi === 'both'; if (!r.visible) return; const x = k.pos.x - 0.30, y = k.pos.y + 0.32, z = k.pos.z - 0.32, dx = T.x + 1.25 - x, dy = T.y + TABLE.h - 0.05 - y, dz = T.z + 0.3 - z, l = Math.hypot(dx, dz); r.position.set(x, y, z); r.rotation.set(-Math.atan2(dy, l), Math.atan2(dx, dz), 0); r.scale.z = Math.hypot(l, dy); }
  private tickHakobi(dt: number): void {
    const h = this.how.hakobi, t = (this.t.hakobi += dt);
    if (h === 'now' || (h === 'both' && this.way < 0.3)) this.tie(); else if (this.p.rope.visible) this.p.rope.visible = false;
    if (h === 'both' && !this.pair) return;
    if (h === 'both' && this.way < 1) { if (this.way === 0) this.sfx('creak', -4, 0.5); this.way = Math.min(1, this.way + dt / 3.4); this.tableAt(); this.p.table.position.y += 0.10 * Math.abs(Math.sin(this.way * 22)) * (this.way < 1 ? 1 : 0); if (this.way === 1) { this.sfx('thud', 0, 0.6); this.release(); this.home(true); } }
    if (h === 'now' && this.lastPull > 0) { // by a finger's breadth for every pull; after five it has to sit down
      const n = Math.floor(t / 1.6), u = t % 1.6; if (n >= 5) { if (this.kettle.base === 'haul') { this.kettle.settle('stand'); void this.kettle.play('oops'); this.sfx('tub', -4, 0.4); } if (t > 11.5) { this.t.hakobi = 0; this.kettle.settle('haul'); } return; }
      const w = this.way; this.way = Math.min(0.03, (n + smoothstep(0.1, 0.6, u)) * 0.006); if (w !== this.way) this.tableAt(); if (u < dt) this.sfx('creak', -4, 0.3, n);
    }
  }

  // ─────────────────────────────────────────────────────────────── のみ: tea

  /** She goes to her place and sits down. false = she has something else in mind. */ seat: () => Promise<boolean> = async () => false;
  /** Her cup: 0 on the table, 1 at her lips. */ private mine = 0; private lips = 0; private tea = 0;
  private nomi(_was: How, now: How, live: boolean): void {
    this.tea++; if (this.s.here && this.how.ki === 'done') { this.lips = 0; this.guests.drink(now, live); return; }
    this.guests.alone(now); if (now !== 'held') this.lips = 0; this.slide = now === 'both' ? (live ? 0.001 : 1) : 0; this.cups(); if (live) { if (now === 'both') this.sfx('glass', 0, 0.5, -4); void this.alone(now); }
  }
  /** One person, and a table for fifteen. */
  private async alone(now: How): Promise<void> {
    const { ctx, her, kettle } = this, mine = this.tea, on = (): boolean => mine === this.tea && !ctx.gone && !this.guests.shown, act = (a: string): void => { void her.play(a as never); };
    kettle.settle(now === 'not' || now === 'held' ? 'sad' : 'hope'); if (!(await this.seat()) || !on()) return;
    if (now === 'now' && (this.how.waki === 'not' || this.how.waki === 'held')) { // the flag at the door has been right all the time
      act('warm'); this.lips = 1; await ctx.wait(1.5); if (!on()) return; this.sfx('knock', 0, 0.6, 5); await ctx.wait(0.9); if (!on()) return; this.lips = 0; act('shake'); audio.cue('secret'); this.g.confirm('氷', 'cup', { quiet: true }); void this.g.tell('d4.ice'); return; }
    if (now === 'now') while (on()) { act('warm'); this.lips = 1; await ctx.wait(0.7); if (!on()) return; this.sfx('bubble', 0, 0.4, 4); await ctx.wait(2.0); if (!on()) return; this.lips = 0; her.relax(); her.lookAt(kettle); act('delight'); await ctx.wait(0.6); if (!on()) return; void kettle.play('yes'); await ctx.wait(2.6); her.lookAt(null); await ctx.wait(4.9); }
    else if (now === 'done') { this.sfx('tok', 0, 0.4, 4); act('nod'); } else if (now === 'not') act('shake'); else if (now === 'both') { her.lookAt([TABLE.out[0], 0.9, TABLE.out[2] - 0.8]); await ctx.wait(3); her.lookAt(null); }
  }
  /** The second cup, on its way to the other side of the table. */ slide = 0;
  /** Fifteen cups go up, hers as well. */ toast(up: boolean): void { this.tea++; this.lips = 0; if (up) void this.her.play('show' as never); else { this.lips = 1; void this.her.play('warm' as never); void this.ctx.wait(2.2).then(() => { this.lips = 0; if (!this.ctx.gone) { this.her.relax(); void this.her.play('delight' as never); } }); } }

  // ─────────────────────────────────────────────────────────────── 来: somebody on the way up

  /** Bends behind him. The first two lie in the clouds. */ at = 2.3; private face = 1;
  private ki(was: How, now: How, live: boolean): void {
    const W = this.p.walker; W.visible = now !== 'done' && now !== 'rest'; W.rotation.z = 0; this.guests.show(now === 'done', live); if (now === 'now' && (was === 'done' || was === 'rest')) this.at = 2.3; if ((now === 'not' || now === 'held') && was !== 'now' && was !== 'both') this.at = Math.max(3.2, this.at);
    if (live && now === 'now') this.sfx('step', 8, 0.2, 6); if (live && (now === 'not' || now === 'held')) this.kettle.settle('hats'); else if (live && this.kettle.base === 'hats') this.kettle.settle('stand'); if (live && now === 'both') { void this.her.play('wave' as never); void this.kettle.play('wave'); } this.walker(); this.cups();
  }
  private walker(): void { const a = clamp(this.at, 0, BENDS - 0.001), A = this.p.way(a / BENDS), B = this.p.way((a + 0.05) / BENDS), W = this.p.walker; W.position.set(A[0], A[1] + 0.02 + Math.abs(Math.sin(a * 21)) * 0.12, A[2] + 0.15); W.rotation.y = this.face * (B[0] > A[0] ? 1.2 : -1.2); }
  private tickKi(dt: number): void {
    const h = this.how.ki, t = (this.t.ki += dt); if (h !== 'now' && h !== 'not' && h !== 'held' && h !== 'both') return;
    if (h === 'now') { const v0 = 0.36 * (1 - smoothstep(9.5, 11.6, this.at)); this.face = 1; if (v0 > 0.001) { this.at += v0 * dt; this.walker(); } } else if (h !== 'both' && t > 1.1 && t < 4.5) { this.face = -1; this.at = Math.max(2.3, this.at - dt * 0.30); this.walker(); } else if (h === 'both') { this.p.walker.rotation.z = Math.sin(t * 7) * 0.4; }
  }
  /** How long he has been on his way, 0..1: the shadows turn with it. */ get journey(): number { return this.how.ki === 'now' ? clamp((this.at - 2.3) / 9.7, 0, 1) : 0; }

  update(dt: number): void { if (dt <= 0) return; this.fidget(dt); if (this.p.bird.visible) { const t = this.ctx.time; this.p.bird.rotation.z = Math.sin(t * 0.7) * 0.05; } this.tickAke(dt); this.tickOchi(dt); this.tickWaki(dt); this.tickHakobi(dt); this.tickKi(dt); if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 0.16); this.cups(); } else if (this.guests.lifting) this.cups(); if (this.slide > 0 && this.slide < 1) { this.slide = Math.min(1, this.slide + dt / 1.4); this.cup(SECOND); } if (this.mine !== this.lips) { const d = this.lips - this.mine; this.mine = Math.abs(d) < 0.01 ? this.lips : this.mine + d * Math.min(1, dt * 4.5); this.cup(14); } }
}
