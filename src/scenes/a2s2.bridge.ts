/**
 * The way across. First two lacquered chopsticks, eighteen metres long, laid over the ravine as carefully as you lay yours on a plate.
 * Later sixteen red planks on top of them, bent up into an arch, with rails and amber lanterns: the same place is a bridge and still chopsticks.
 */
import { Vector3, type InstancedMesh, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease, type Ease } from '../core/ease';
import { worldMaterial } from '../core/materials';
import type { NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import type { Hand } from '../game/pool/hand';
import { OWN_HEAD, ownEnd } from '../game/pool/night';
import type { PoolTools } from '../game/pool/pool';
import type { PoolWater } from '../game/pool/water';
import { CH_ALWAYS, lerp, type Geo, type V2, type V3 } from '../kit/geo';
import { land, SPAN, type Channels } from './a2s2.place';

const { x0, x1, z: Z } = SPAN, L = x1 - x0 + 1.0, MID = (x0 + x1) / 2, HALF = (x1 - x0) / 2, N = 16;
/** Thick end on this bank, thin end over there. */
const thick = (t: number): number => lerp(0.31, 0.135, t);
const BASE = 0.12, ARCH = 1.25;
const v = new Vector3();
/** Half the distance between the two of them. */
const APART = 0.62;
/** The deck runs from here to there. */
const D0 = x0 + 0.55, D1 = x1 - 0.55, PLANK = (D1 - D0) / N, WIDE = 3.7;

const top = (x: number): number => { const t = Math.max(0, Math.min(1, (x - x0 + 0.5) / L)); return BASE + thick(t); };

/** Colours along the stick, from the thick end: [to, colour]. Lacquer with gold rings, hard edges. */
const BANDS: readonly (readonly [number, string])[] = [[0.115, '#c4301f'], [0.128, '#eab84c'], [0.137, '#1e1a20'], [0.143, '#eab84c'], [0.300, '#1e1a20'], [0.309, '#eab84c'], [0.918, '#b9271d'], [0.927, '#eab84c'], [1, '#1e1a20']];
function stick(g: Geo, word: number): void {
  let t0 = 0; const id = g.newId();
  for (const [t1, color] of BANDS) {
    const n = Math.max(1, Math.round((t1 - t0) / 0.045)), s = g.begin({ color, kind: 'gold', word, line: 'bold', id }), rows: number[][] = [];
    for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n, r = thick(t), x = -L / 2 + t * L, b = 0.24 * r, ring = [[r, r - b], [r - b, r], [b - r, r], [-r, r - b], [-r, b - r], [b - r, -r], [r - b, -r], [r, b - r]]; rows.push(ring.map(([z, y]) => g.v(x, y, z))); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; g.q(rows[i][k], rows[i + 1][k], rows[i + 1][j], rows[i][j]); }
    for (const [t, row, f] of [[t0, rows[0], 1], [t1, rows[n], -1]] as const) { if (t > 0 && t < 1) continue; const r = thick(t), c = g.v(-L / 2 + t * L - f * r * 0.12, 0, 0); for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; if (f > 0) g.t(c, row[k], row[j]); else g.t(c, row[j], row[k]); } }
    g.end(s).flat(); t0 = t1;
  }
}

export class Crossing {
  readonly arc = { value: 0 }; readonly rail = { value: 0 }; private readonly lamp = { value: 0 };
  readonly sticks: Mesh[]; private readonly planks: InstancedMesh; private readonly rails: Mesh;
  readonly sticksWay: NavPiece; readonly deckWay: NavPiece;
  /** Metres above its place, for every plank. */
  private readonly lift = new Float32Array(N).fill(-60);
  state: 0 | 1 | 2 = 0;
  /** Whose time the great works of the Hand take: the pool's own, which a click makes run three times as fast. */
  clock: { pause(s: number): Promise<void>; tween(s: number, f: (k: number) => void, e?: Ease): Promise<void> };
  constructor(readonly ctx: SceneCtx, readonly W: Channels, readonly tools: PoolTools, readonly water: PoolWater) {
    this.clock = { pause: (s) => ctx.wait(s), tween: (s, f, e) => ctx.tween(s, f, e) };
    const U = { uArc: this.arc, uRail: this.rail, uLamp: this.lamp }, head = OWN_HEAD + 'uniform float uArc; uniform float uRail; uniform float uLamp;';
    const bow = `{ float q = clamp((wp.x - ${MID.toFixed(3)}) / ${HALF.toFixed(3)}, -1., 1.); wp.y += uArc * (1. - q * q); }`;
    // lacquer keeps its colour at night: it is the only thing that has any
    const own = `ownC = C;`, keep = ownEnd('.72');
    const mat = ctx.own(worldMaterial({ uniforms: U, head, vert: bow, surface: `if (kind == 21) { float hl = smoothstep(.55, .95, N.y) * smoothstep(.35, .55, nf.r + .25 * sin(W.x * 1.3)); C = mix(C, C * 1.25 + .10, hl * .55); kind = 0; } ` + own, frag: keep }));
    this.sticks = [-1, 1].map((k, i) => {
      const g = ctx.geo(41 + i); stick(g, W.hashi);
      // weed that has been growing on them since the quarrel
      for (let q = 0; q < 5; q++) { const x = -L / 2 + L * (0.16 + q * 0.17 + i * 0.05), r = thick((x + L / 2) / L); g.tube([[x, r * 1.02, r * 0.4], [x + 0.05, r * 0.6, r * 1.08], [x - 0.04, -r * 0.7, r * 1.15], [x + 0.03, -r * 1.6 - 0.35, r * 1.05]], (t) => 0.045 * (1 - t * 0.7), { sides: 4, color: '#4f8a5a', kind: 'foliage', sway: 0.5, word: W.hashi, line: 'thin' }); }
      const m = ctx.prop(g, { material: mat, shadow: false }); m.position.set(MID, BASE, Z + k * APART); m.visible = false; return m;
    });
    const g = ctx.geo(43); g.box(PLANK - 0.035, 0.085, WIDE, { color: '#c23a28', kind: 'wood', word: W.bridge, bevel: 0.018 }).cuts(2, 'z');
    const inst = ctx.own(worldMaterial({ inst: true, uniforms: U, head, vert: bow, surface: own, frag: keep }));
    this.planks = ctx.instances(g, Array.from({ length: N }, (_, i) => ({ at: [D0 + (i + 0.5) * PLANK, -60, Z] as V3, bright: 0.92 + 0.16 * ((i * 7) % 5) / 4 })), { material: inst, shadow: false }); this.planks.frustumCulled = false; this.planks.visible = false;
    const r = ctx.geo(44), R = '#c8412c', posts = 9;
    for (const s of [-1, 1]) {
      const z = Z + s * (WIDE / 2 - 0.12); for (let i = 0; i < posts; i++) { const x = lerp(D0 + 0.2, D1 - 0.2, i / (posts - 1)), y = top(x) + 0.08; r.box(0.15, 1.02, 0.15, { color: R, kind: 'wood', word: W.bridge, bevel: 0.02 }).move(x, y, z); r.lathe([[0.10, 0], [0.12, 0.05], [0.085, 0.12], [0.02, 0.19], [0, 0.20]], { sides: 9, color: '#4c6f66', kind: 'metal', word: W.bridge }).move(x, y + 1.02, z);
        if (i % 2 === 1) { r.lathe([[0.07, 0], [0.15, 0.05], [0.165, 0.18], [0.14, 0.31], [0.06, 0.36]], { sides: 12, color: '#ffc46b', kind: 'emissive', word: W.bridge }).move(x, y + 1.24, z); r.cyl(0.075, 0.075, 0.035, { sides: 9, color: '#2a2328', word: W.bridge }).move(x, y + 1.585, z); r.cyl(0.075, 0.075, 0.03, { sides: 9, color: '#2a2328', word: W.bridge }).move(x, y + 1.215, z); } }
      for (const [h, t] of [[0.86, 0.075], [0.48, 0.05]] as const) r.tube(Array.from({ length: 25 }, (_, i): V3 => { const x = lerp(D0 + 0.05, D1 - 0.05, i / 24); return [x, top(x) + 0.08 + h, z]; }), t, { sides: 7, color: R, kind: 'wood', word: W.bridge });
    }
    const railMat = ctx.own(worldMaterial({ uniforms: U, head, vert: `{ float t0 = clamp((wp.x - ${(x0 - 0.5).toFixed(3)}) / ${L.toFixed(3)}, 0., 1.), y0 = ${BASE.toFixed(3)} + mix(.31, .135, t0) + .08, k = clamp(uRail * 1.6 - abs(wp.x - ${MID.toFixed(3)}) / ${HALF.toFixed(3)} * .6, 0., 1.); wp.y = y0 + (wp.y - y0) * k - (1. - step(.001, k)) * 80.; } ` + bow, surface: own + ' if (kind == 3) { emit = .9 * uLamp; }', frag: ownEnd('kind == 3 ? 0. : .72') }));
    this.rails = ctx.prop(r, { material: railMat, shadow: false }); this.rails.visible = false;
    for (let i = 1; i < posts; i += 2) for (const s of [-1, 1]) { const x = lerp(D0 + 0.2, D1 - 0.2, i / (posts - 1)); ctx.light([x, top(x) + 1.5 + ARCH * (1 - ((x - MID) / HALF) ** 2), Z + s * (WIDE / 2 - 0.12)], { r: 1.5, word: W.bridge }); }
    // floors: the two sticks, later the deck with room for three lanes
    const lane = (w: number): V2[] => [[x0 - 0.7, Z - w], [x1 + 0.7, Z - w], [x1 + 0.7, Z + w], [x0 - 0.7, Z + w]], y = (extra: number) => (x: number): number => { const e = Math.min(1, Math.max(0, Math.min(x - (x0 - 0.7), x1 + 0.7 - x) / 0.75)), q = (x - MID) / HALF; return lerp(land(x, Z), top(x) + extra, e) + this.arc.value * Math.max(0, 1 - q * q); };
    this.sticksWay = ctx.nav.area(lane(0.80), y(0), { on: false }); this.deckWay = ctx.nav.area(lane(WIDE / 2 - 0.32), y(0.085), { on: false }); this.height = y(0.085);
  }
  readonly height: (x: number) => number;
  static readonly z = Z; static readonly from = x0; static readonly to = x1; static readonly mid = MID;
  /** Where 大 is cut into the front of the thick end. */
  sign(k: 0 | 1): V3 { return [x0 + 0.75, BASE + 0.0, Z + (k ? 1 : -1) * APART + thick(0.07) + 0.012]; }

  /** Puts everything where it belongs, without a show. */
  set(state: 0 | 1 | 2): void {
    this.state = state; for (const m of this.sticks) { m.visible = state > 0; m.position.y = BASE; m.rotation.z = 0; m.position.x = MID; } this.sticks.forEach((m, i) => { m.position.z = Z + (i ? 1 : -1) * APART; });
    this.sticksWay.on = state === 1; this.deckWay.on = state === 2; this.planks.visible = this.rails.visible = state === 2; this.arc.value = state === 2 ? ARCH : 0; this.rail.value = state === 2 ? 1 : 0; this.lamp.value = state === 2 ? 1 : 0;
    this.lift.fill(state === 2 ? 0 : -60); this.write(); this.ctx.nav.touch();
  }
  private write(): void { const a = this.planks.instanceMatrix.array as Float32Array; for (let i = 0; i < N; i++) { const x = D0 + (i + 0.5) * PLANK; a[i * 16 + 13] = top(x) + 0.0425 + this.lift[i]; a[i * 16 + 14] = Z; } this.planks.instanceMatrix.needsUpdate = true; }

  /** One stick comes up in the Hand, turns level and is laid down. The near end first, then the far one: donnn. */
  async lay(k: 0 | 1, hand: Hand): Promise<void> {
    const c = this.ctx, o = this.clock, u = k ? 0.6 : 0.9, m = this.sticks[k], z1 = Z + (k ? 1 : -1) * APART, y0 = this.water.at[1]; m.visible = true; // (the second one comes quicker: by then one knows what it is)
    const from = { y: y0 - 9.5, r: 1.05 }; m.position.set(MID, from.y, z1 - 0.6); m.rotation.z = from.r;
    this.water.ring(MID, Z, 1.5); this.tools.drops.splash(MID - 4, y0, Z, 2.6, 30); this.tools.drops.splash(MID + 3, y0, Z, 2.2, 26); audio.sfx('rise', { pitch: -12 }); hand.settle('pinch');
    await o.tween(2.0 * u, (q) => { m.position.y = lerp(from.y, 4.0, q); m.rotation.z = lerp(from.r, 0.10, ease.inOut(Math.max(0, (q - 0.42) / 0.58))); }, ease.inOut);
    for (let i = 0; i < 7; i++) { const x = MID - 7 + i * 2.3; this.tools.drops.drip(x, 4 + (x - MID) * 0.10, z1, 1.6, y0, 6, 0.9); }
    await o.pause(0.25 * u);
    await o.tween(1.15 * u, (q) => { m.position.y = lerp(4.0, BASE, q); m.position.z = lerp(z1 - 0.6, z1, q); m.rotation.z = lerp(0.10, 0.035, q); }, ease.in);
    // the near end touches …
    audio.sfx('lacquer', { pitch: k ? -3 : -5, pan: -0.5 }); c.cam.shake(0.035, 0.35); this.dust(x0 - 0.2, z1);
    await o.tween(0.34 * u, (q) => { m.rotation.z = lerp(0.035, 0, q); }, ease.in);
    // … and then the far one
    audio.sfx('lacquer', { pitch: k ? -8 : -10, pan: 0.5 }); c.cam.shake(0.07, 0.6); this.dust(x1 + 0.2, z1); m.position.set(MID, BASE, z1);
    void c.tween(0.5, (q) => { m.position.y = BASE + Math.sin(q * 9.4) * 0.05 * (1 - q); }, ease.linear);
  }
  private dust(x: number, z: number): void { for (let i = 0; i < 5; i++) this.tools.drops.splash(x, land(x, z) + 0.05, z + (i - 2) * 0.25, 0.35, 5); }

  /** Sixteen planks, tok, tok, tok, each a note higher. `under`: the Hand follows them. */
  async planksDown(hand: Hand, note: (i: number) => void): Promise<void> {
    const c = this.ctx, o = this.clock, z0 = hand.pos.z, x00 = hand.pos.x; this.planks.visible = true; hand.settle('rest');
    await Promise.all(Array.from({ length: N }, async (_, i) => { await o.pause(i * 0.13); this.lift[i] = 5; void o.tween(0.13, (q) => { hand.pos.x = lerp(D0, D1, (i + q) / N) - 0.6; }); await o.tween(0.30, (q) => { this.lift[i] = 5 * (1 - q); this.write(); }, ease.in); this.lift[i] = 0; note(i); await c.tween(0.22, (q) => { this.lift[i] = Math.sin(q * Math.PI) * 0.12; this.write(); }, ease.linear); this.lift[i] = 0; this.write(); }));
    await o.tween(0.4, (q) => { hand.pos.x = lerp(D1 - 0.6, x00, q); }); hand.pos.z = z0;
  }
  /** Bends it up into an arch; rails and lanterns grow out of it. */
  async bend(colour?: () => void): Promise<void> {
    const c = this.ctx, o = this.clock; audio.sfx('creak', { pitch: -5 }); await o.tween(1.2, (k) => { this.arc.value = ARCH * k; }, ease.back); this.rails.visible = true; colour?.(); audio.sfx('grow'); await o.tween(0.7, (k) => { this.rail.value = k; }, ease.out); audio.sfx('light'); void c.tween(1.2, (k) => { this.lamp.value = k; }); this.ctx.nav.touch();
  }
  /** Two fingers run along the planks: they are a xylophone, too. */
  async tune(hand: Hand): Promise<void> {
    const c = this.ctx, x00 = hand.pos.x, up = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 21, 19, 16, 12, 24]; hand.settle('scissors'); await c.tween(0.5, (k) => { hand.pos.x = lerp(x00, D0, k); hand.tiltX = 1.0 * k; });
    for (let i = 0; i < N; i++) { audio.sfx('xylo', { pitch: up[i] - 7, pan: (i / N - 0.5) * 1.2 }); const j = i; void c.tween(0.3, (q) => { this.lift[j] = -Math.sin(q * Math.PI) * 0.09; this.write(); }, ease.linear); hand.poke(j % 2); await c.tween(0.115, (q) => { hand.pos.x = lerp(D0, D1, (i + q) / N) - 0.2; }, ease.linear); }
    await c.wait(0.2); hand.settle('thumb'); await c.tween(0.5, (k) => { hand.pos.x = lerp(D1 - 0.2, x00, k); hand.tiltX = 1 - k; }); hand.tiltX = 0; await c.wait(0.9);
  }
  /** Cloud, moon and all: is somebody standing on it? */
  on(p: { x: number; z: number }): boolean { return p.x > x0 && p.x < x1 && Math.abs(p.z - Z) < WIDE / 2; }
}
void v; void CH_ALWAYS;
