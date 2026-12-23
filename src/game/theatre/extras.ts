/**
 * What eaten things leave behind (marks), what floats in the air for a moment (emotes), and the furniture.
 * You are what you eat: whoever swallows a fish has a fin until the curtain falls.
 */
import { Puppet, type Joint } from '../../core/puppet';
import type { V2 } from '../../kit/geo';
import type { ActorId } from './cast';
import { C } from './cast';
import { cutGeometry, cutRig, type Cut, type CutDef, type Gait, type Piece, type Place } from './cut';
import { arc, brush, burst, flipX, oval, smooth } from './paper';
import type { WorldMaterialOptions } from '../../core/materials';

/** Pieces are drawn around 0,0: that point sits on the wearer's spot. */
interface MarkPiece extends Piece { spot: string; /** idle movement */ life?: (j: Joint, t: number, w: Cut) => void }
export interface Mark { pieces: readonly MarkPiece[]; /** whoever wears it moves like this from now on */ gait?: Gait; /** the noise it makes now */ says?: string; size?: number; ghost?: boolean; glow?: boolean }
const S = Math.sin, z = 7;
const ear = (s: 1 | -1, p: V2[], q: V2[], c: string, d: string): Pick<MarkPiece, 'p' | 'c' | 'deco'> => ({ p: s > 0 ? p : flipX(p), c, deco: [{ p: s > 0 ? q : flipX(q), c: d }] });
const catEar = smooth([[-0.16, -0.08], [-0.13, 0.32, 1], [0.15, 0.02]], 0.08), catIn = smooth([[-0.09, 0], [-0.08, 0.20, 1], [0.07, 0.04]], 0.1);
const dogEar = smooth([[-0.12, 0.02], [-0.02, 0.14], [0.13, 0.05], [0.10, -0.08], [-0.02, -0.10], [-0.10, -0.32], [-0.24, -0.26], [-0.24, -0.08]], 0.07), dogIn = smooth([[-0.16, -0.08], [-0.12, -0.26], [-0.19, -0.22]], 0.08);
const wing = smooth([[0.06, 0.10], [0.02, -0.16], [-0.30, -0.24], [-0.74, 0.02, 1], [-0.62, 0.10], [-0.84, 0.26, 1], [-0.66, 0.30], [-0.80, 0.50, 1], [-0.42, 0.40]], 0.08);

export const MARKS: Readonly<Record<ActorId, Mark>> = {
  neko: { says: 'nyaa', pieces: [
    { id: 'nekoL', spot: 'earL', z, ...ear(1, catEar, catIn, C.ink, C.pink), life: (j, t) => { j.rz += S(t * 0.9) > 0.94 ? 0.25 : 0; } }, { id: 'nekoR', spot: 'earR', z, ...ear(-1, catEar, catIn, C.ink, C.pink) },
    { id: 'nekoW', spot: 'mouth', z: 9, deco: [0.06, 0, -0.06].flatMap((d) => [{ p: brush([[-0.20, 0.02 + d * 0.4], [-0.50, 0.06 + d * 1.8]], 0.022), c: C.ink }, { p: brush([[0.20, 0.02 + d * 0.4], [0.50, 0.06 + d * 1.8]], 0.022), c: C.ink }]) } ] },
  inu: { gait: 'pad', says: 'wan', pieces: [
    { id: 'inuT', spot: 'rump', z: 3, p: smooth([[0.10, -0.06], [-0.14, 0.02], [-0.28, 0.22], [-0.16, 0.42], [0.06, 0.44], [0.18, 0.28], [0.10, 0.16], [-0.02, 0.22], [0.02, 0.30], [-0.08, 0.28], [-0.12, 0.16], [0.12, 0.06]], 0.06), c: C.ochre, life: (j, t) => { j.rz += S(t * 17) * 0.34; } },
    { id: 'inuL', spot: 'earL', z, ...ear(1, dogEar, dogIn, C.ochre, C.cream), life: (j, t) => { j.rz += S(t * 3.1) * 0.06; } }, { id: 'inuR', spot: 'earR', z, ...ear(-1, dogEar, dogIn, C.ochre, C.cream), life: (j, t) => { j.rz -= S(t * 3.1) * 0.06; } } ] },
  kitsune: { pieces: [
    { id: 'kitA', spot: 'rump', z: 2, p: smooth([[0.12, 0.08], [0.10, -0.10], [-0.22, -0.22], [-0.50, -0.12], [-0.60, 0.10], [-0.40, 0.24], [-0.14, 0.20]]), c: C.persimmon, deco: [{ p: smooth([[-0.42, -0.14], [-0.38, 0.22], [-0.62, 0.36], [-0.92, 0.44, 1], [-0.84, 0.12], [-0.66, -0.08]]), c: C.white }], life: (j, t) => { j.rz += S(t * 2.4) * 0.26 + 0.2; } } ] },
  kaeru: { gait: 'hop', says: 'kero', pieces: [
    { id: 'kaeL', spot: 'earL', z, p: oval(0, 0.10, 0.17, 0.18), c: C.green, deco: [{ p: oval(0, 0.12, 0.115, 0.115), c: C.ink }, { p: oval(0, 0.12, 0.10, 0.10), c: '#f3c65a' }, { p: oval(0, 0.12, 0.07, 0.04), c: C.ink }], life: (j, t) => { j.sy *= S(t * 1.3) > 0.97 ? 0.15 : 1; } },
    { id: 'kaeR', spot: 'earR', z, p: oval(0, 0.10, 0.17, 0.18), c: C.green, deco: [{ p: oval(0, 0.12, 0.115, 0.115), c: C.ink }, { p: oval(0, 0.12, 0.10, 0.10), c: '#f3c65a' }, { p: oval(0, 0.12, 0.07, 0.04), c: C.ink }], life: (j, t) => { j.sy *= S(t * 1.3) > 0.97 ? 0.15 : 1; } } ] },
  sakana: { gait: 'swim', pieces: [
    { id: 'sakF', spot: 'back', z: 2, p: smooth([[0.26, -0.08], [0.18, 0.24], [-0.02, 0.38, 1], [-0.08, 0.24], [-0.24, 0.30, 1], [-0.26, 0.12], [-0.40, 0.08, 1], [-0.24, -0.08]]), c: C.gold, deco: [{ p: brush([[0.12, 0.0], [0.04, 0.26]], 0.024), c: C.persimmon }, { p: brush([[-0.06, 0.0], [-0.14, 0.18]], 0.022), c: C.persimmon }], life: (j, t) => { j.rz += S(t * 3) * 0.08; } },
    { id: 'sakT', spot: 'rump', z: 2, p: smooth([[0.08, 0.08], [-0.16, 0.28], [-0.48, 0.44, 1], [-0.38, 0.14], [-0.30, -0.02], [-0.42, -0.22], [-0.52, -0.46, 1], [-0.18, -0.28], [0.08, -0.08]]), c: C.gold, deco: [{ p: brush([[-0.04, 0.06], [-0.34, 0.28]], 0.024), c: C.persimmon }, { p: brush([[-0.04, -0.06], [-0.34, -0.30]], 0.024), c: C.persimmon }], life: (j, t) => { j.sx *= 1 - 0.35 * Math.abs(S(t * 4)); } } ] },
  kuma: { gait: 'stomp', says: 'low', size: 1.22, pieces: [
    { id: 'kumL', spot: 'earL', z, p: oval(-0.02, 0.10, 0.19), c: C.brown, deco: [{ p: oval(-0.01, 0.09, 0.10), c: C.barkPale }] }, { id: 'kumR', spot: 'earR', z, p: oval(0.02, 0.10, 0.19), c: C.brown, deco: [{ p: oval(0.01, 0.09, 0.10), c: C.barkPale }] },
    { id: 'kumC', spot: 'neck', z: 8.5, p: smooth([[-0.30, 0.06], [-0.16, -0.12], [0, -0.18], [0.16, -0.12], [0.30, 0.06], [0.14, -0.02], [0, -0.05], [-0.14, -0.02]]), c: C.white } ] },
  tori: { gait: 'flap', says: 'chun', pieces: [
    { id: 'torL', spot: 'wingL', z: -3, p: wing, c: C.blue, deco: [{ p: brush([[-0.08, 0.06], [-0.60, 0.16]], 0.03), c: C.bluePale }, { p: brush([[-0.08, 0.14], [-0.54, 0.34]], 0.03), c: C.bluePale }], life: (j, t) => { j.rz += S(t * 19) * 0.55 - 0.15; } },
    { id: 'torR', spot: 'wingR', z: 6, p: flipX(wing), c: C.blue, deco: [{ p: flipX(brush([[-0.08, 0.06], [-0.60, 0.16]], 0.03)), c: C.bluePale }, { p: flipX(brush([[-0.08, 0.14], [-0.54, 0.34]], 0.03)), c: C.bluePale }], life: (j, t) => { j.rz -= S(t * 19) * 0.55 - 0.15; } } ] },
  obake: { gait: 'float', says: 'hyuu', ghost: true, pieces: [
    { id: 'obaC', spot: 'crown', z: 9, p: smooth([[-0.20, -0.14], [0, 0.22, 1], [0.20, -0.14], [0, -0.11]], 0.09), c: C.white, deco: [{ p: brush([[-0.34, -0.14], [0, -0.09], [0.34, -0.14]], 0.05, { blunt: 0.8 }), c: C.violet }] } ] },
  anata: { pieces: [
    { id: 'anaA', spot: 'neck', z: 3, p: smooth([[-0.10, 0.06], [-0.08, -0.08], [-0.44, -0.16], [-0.80, -0.04], [-0.78, 0.12], [-0.42, 0.04]]), c: C.scarf, life: (j, t) => { j.rz += S(t * 2.6) * 0.12; } },
    { id: 'anaB', spot: 'neck', z: 2, p: smooth([[-0.72, 0.10], [-0.74, -0.06], [-1.10, -0.06], [-1.42, 0.10, 1], [-1.34, 0.18], [-1.42, 0.30, 1], [-1.06, 0.14]]), c: C.scarf, life: (j, t) => { j.rz += S(t * 2.6 - 0.8) * 0.14; } },
    { id: 'anaC', spot: 'neck', z: 9, p: smooth([[-0.27, 0.10], [0, 0.03], [0.27, 0.10], [0.28, -0.05], [0, -0.13], [-0.28, -0.05]], 0.07), c: C.scarf } ] },
  tsuki: { glow: true, pieces: [
    { id: 'tsuG', spot: 'belly', z: 4, p: oval(0, 0, 0.27, 0.27, 0, 26), c: '#fff3c4', kind: 'emissive', deco: [{ p: oval(-0.09, 0.08, 0.06, 0.045), c: '#ffe08a', kind: 'emissive' }, { p: oval(0.11, -0.08, 0.045, 0.04), c: '#ffe08a', kind: 'emissive' }], life: (j, t) => { const k = 1 + S(t * 3.2) * 0.05; j.sx *= k; j.sy *= k; } } ] },
  ringo: { gait: 'pad', pieces: [
    { id: 'rinL', spot: 'mouth', z: 9, deco: [{ p: oval(-0.24, 0.05, 0.10, 0.085), c: '#d8452e' }, { p: oval(0.24, 0.05, 0.10, 0.085), c: '#d8452e' }, { p: oval(-0.27, 0.08, 0.025, 0.02), c: C.white }, { p: oval(0.21, 0.08, 0.025, 0.02), c: C.white }] },
    { id: 'rinB', spot: 'crown', z: 6, p: smooth([[-0.03, -0.06], [0.03, -0.06], [0.05, 0.10], [0.24, 0.22], [0.40, 0.18, 1], [0.24, 0.08], [0.06, 0.10], [0.10, 0.24, 1], [0.02, 0.22]], 0.06), c: C.green, life: (j, t) => { j.rz += S(t * 2.1) * 0.15; } } ] },
  onigiri: { gait: 'waddle', pieces: [
    { id: 'oniB', spot: 'belly', z: 7, p: smooth([[0, 0.34], [-0.10, 0.30], [-0.36, -0.14], [-0.34, -0.26], [0, -0.28], [0.34, -0.26], [0.36, -0.14], [0.10, 0.30]]), c: C.white, deco: [{ p: smooth([[-0.15, 0.02, 1], [0.15, 0.02, 1], [0.15, -0.28, 1], [-0.15, -0.28, 1]], 0.1), c: '#25302c' }] } ] },
  hana: { pieces: [
    { id: 'hanB', spot: 'earR', z: 10, p: burst(0, 0.04, 0.12, 0.24, 5, 0.3).length ? smooth([0, 1, 2, 3, 4].flatMap((i) => { const a = (i / 5) * Math.PI * 2 + 0.3, b = a + 0.62; return [[Math.cos(a) * 0.23, 0.04 + S(a) * 0.23], [Math.cos(b) * 0.10, 0.04 + S(b) * 0.10]] as const; }), 0.05) : [], c: C.peony, deco: [{ p: oval(0, 0.04, 0.075), c: C.gold }], life: (j, t) => { j.rz += S(t * 1.6) * 0.12; } } ] },
  kasa: { pieces: [
    { id: 'kasB', spot: 'crown', z: 5, p: smooth([[-0.62, 0.16, 1], [-0.46, 0.40], [0, 0.58], [0.46, 0.40], [0.62, 0.16, 1], [0.40, 0.22, 1], [0.20, 0.16, 1], [0, 0.22, 1], [-0.20, 0.16, 1], [-0.40, 0.22, 1]], 0.08), c: C.plum, deco: [{ p: smooth([[-0.54, 0.30], [-0.42, 0.42], [0, 0.50], [0.42, 0.42], [0.54, 0.30], [0, 0.36]]), c: C.cream }, { p: [[-0.018, -0.1], [0.018, -0.1], [0.018, 0.2], [-0.018, 0.2]], c: C.wood }], life: (j, t) => { const k = S(t * 1.7) > 0.7 ? 0.28 : 1; j.sx *= k; } } ] },
  hako: { gait: 'waddle', pieces: [
    { id: 'hakB', spot: 'belly', z: 7, p: smooth([[-0.36, -0.30, 1], [0.36, -0.30, 1], [0.36, 0.30, 1], [-0.36, 0.30, 1]], 0.12), c: C.wood, kind: 'wood', deco: [{ p: [[-0.36, 0.14], [0.36, 0.14], [0.36, 0.19], [-0.36, 0.19]], c: C.woodDeep }, { p: oval(0, 0.05, 0.05), c: C.gold }] } ] },
  ie: { pieces: [
    { id: 'ieB', spot: 'belly', z: 7, p: oval(0, 0, 0.23), c: '#ffd98c', kind: 'emissive', deco: [{ p: [[-0.02, -0.22], [0.02, -0.22], [0.02, 0.22], [-0.02, 0.22]], c: C.woodDeep }, { p: [[-0.22, -0.02], [0.22, -0.02], [0.22, 0.02], [-0.22, 0.02]], c: C.woodDeep }] },
    { id: 'ieR', spot: 'crown', z: 8, p: smooth([[-0.46, -0.08, 1], [-0.20, 0.22], [0, 0.32], [0.20, 0.22], [0.46, -0.08, 1], [0, 0.0]], 0.08), c: C.straw, kind: 'straw' } ] },
  hon: { pieces: [{ id: 'honG', spot: 'eyes', z: 10, deco: [{ p: [...oval(-0.17, 0, 0.145, 0.135), ...oval(-0.17, 0, 0.115, 0.105).reverse()], c: C.ink }, { p: [...oval(0.17, 0, 0.145, 0.135), ...oval(0.17, 0, 0.115, 0.105).reverse()], c: C.ink }, { p: arc(0, 0.0, 0.05, 160, 20, 0.03), c: C.ink }] }] },
  yama: { gait: 'stomp', pieces: [{ id: 'yamB', spot: 'crown', z: 8, p: smooth([[-0.40, -0.16], [-0.16, 0.26], [0, 0.44], [0.16, 0.26], [0.40, -0.16], [0.26, -0.06], [0.14, -0.20], [0, -0.05], [-0.14, -0.20], [-0.26, -0.06]]), c: C.white, deco: [{ p: brush([[0.10, 0.22], [0.20, 0.0]], 0.03), c: C.bluePale }] }] },
  kawa: { gait: 'swim', pieces: [{ id: 'kawB', spot: 'belly', z: 7, p: smooth([[-0.46, -0.14], [-0.42, 0.10], [-0.28, 0.02], [-0.14, 0.14], [0, 0.02], [0.14, 0.14], [0.28, 0.02], [0.42, 0.10], [0.46, -0.14], [0, -0.24]], 0.07), c: C.stream, deco: [{ p: brush([[-0.30, -0.08], [-0.14, -0.02], [0.02, -0.08], [0.18, -0.02], [0.32, -0.08]], 0.026), c: C.bluePale }], life: (j, t) => { j.x += S(t * 2.6) * 0.05; j.rz += S(t * 2.0) * 0.1; } }] },
  fune: { gait: 'rock', pieces: [{ id: 'funS', spot: 'back', z: -4, p: smooth([[-0.42, 0.98, 1], [0.34, 0.98, 1], [0.40, 0.68], [0.32, 0.36, 1], [-0.40, 0.36, 1], [-0.34, 0.68]], 0.1), c: C.white, deco: [{ p: oval(-0.02, 0.67, 0.14), c: C.vermilion }, { p: [[-0.03, -0.1], [0.02, -0.1], [0.02, 0.38], [-0.03, 0.38]], c: C.woodDeep }], life: (j, t) => { j.rz += S(t * 1.4) * 0.07; } }] },
};
/** Not from eating: things that actors put on. */
const TAG: MarkPiece = { id: 'tag', spot: 'earR', z: 12, p: smooth([[-0.02, 0.0], [0.10, -0.06], [0.16, -0.42, 1], [-0.14, -0.42, 1], [-0.12, -0.06]], 0.1), c: C.white, deco: [{ p: oval(0.0, -0.09, 0.028), c: C.ink }, { p: brush([[0, 0.06], [0, -0.09]], 0.016), c: C.scarf }, { p: burst(0.01, -0.27, 0.05, 0.10, 6), c: C.vermilion }], life: (j, t) => { j.rz += S(t * 1.8) * 0.16; } };
const NAPKIN: MarkPiece = { id: 'napkin', spot: 'neck', z: 11, p: smooth([[-0.24, 0.04], [0.24, 0.04], [0.16, -0.30], [0, -0.42, 1], [-0.16, -0.30]], 0.08), c: C.white, deco: [{ p: brush([[-0.10, -0.06], [0, -0.26]], 0.016), c: '#cfc6b2' }] };
const EXTRA: readonly MarkPiece[] = [TAG, NAPKIN];

const setOf = (ids: readonly ActorId[], more: readonly MarkPiece[] = []): CutDef => ({ id: `marks-${ids[0]}`, w: 1, h: 1, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {}, pieces: [...ids.flatMap((i) => MARKS[i].pieces), ...more] });
export const MARKS_LIVING = setOf(['neko', 'inu', 'kitsune', 'kaeru', 'sakana', 'kuma', 'tori', 'obake', 'anata', 'tsuki']);
export const MARKS_THINGS = setOf(['ringo', 'onigiri', 'hana', 'kasa', 'hako', 'ie', 'hon', 'yama', 'kawa', 'fune'], EXTRA);

interface Worn { cut: Cut; j: Joint; q: MarkPiece; k: number; v: number; to: number; drop: boolean }
const at: Place = { x: 0, y: 0, z: 0, a: 0, sx: 1, sy: 1 }, ZERO = { x: 0, y: 0, z: 0 };
/** Everything worn on the stage: two sheets, two draw calls at most, none when nobody wears anything. */
export class Wardrobe {
  readonly sheets: Puppet[] = [];
  readonly defs = [MARKS_LIVING, MARKS_THINGS];
  readonly worn: Worn[] = [];
  private readonly home = new Map<string, { p: Puppet; q: MarkPiece }>();
  private t = 0;
  constructor(o: { word?: number; material?: WorldMaterialOptions } = {}) {
    for (const d of this.defs) {
      const rig = cutRig(d), p = new Puppet(rig, cutGeometry(d, rig, o), { ...o.material, double: true });
      p.visible = false; for (const j of p.list) { j.sx = j.sy = 0; }
      p.j.root.sx = p.j.root.sy = 1;
      this.sheets.push(p);
      for (const q of d.pieces) this.home.set(q.id, { p, q: q as MarkPiece });
    }
  }
  /** Is this piece free? Two actors can't wear the same ears. */
  private put(c: Cut, id: string): void {
    const h = this.home.get(id); if (!h) return;
    const old = this.worn.findIndex((w) => w.q.id === id); if (old >= 0) this.worn.splice(old, 1);
    this.worn.push({ cut: c, j: h.p.j[id], q: h.q, k: 0, v: 0, to: 1, drop: false }); h.p.visible = true;
  }
  /** The mark of `from` grows on c. */
  wear(c: Cut, from: ActorId): Mark { const m = MARKS[from]; for (const q of m.pieces) this.put(c, q.id); return m; }
  /** A price tag or a napkin. */
  give(c: Cut, id: 'tag' | 'napkin'): void { this.put(c, id); }
  wears(c: Cut, from: ActorId): boolean { const id = MARKS[from].pieces[0].id; return this.worn.some((w) => w.cut === c && w.q.id === id && !w.drop); }
  /** Marks shrink away. */
  lose(c: Cut | null = null, now = false): void { for (const w of this.worn) if (!c || w.cut === c) { w.to = 0; w.drop = true; if (now) w.k = 0; } if (now) this.update(0); }
  update(dt: number): void {
    this.t += dt;
    const l = this.worn; if (!l.length) { for (const s of this.sheets) if (s.visible) s.visible = false; return; }
    for (let i = l.length - 1; i >= 0; i--) {
      const w = l[i], j = w.j;
      if (dt > 0) { const m = Math.min(4, Math.ceil(dt / 0.014)), h = dt / m; for (let s = 0; s < m; s++) { w.v = (w.v + (w.to - w.k) * 340 * h) / (1 + 2 * 0.34 * 18.4 * h); w.k += w.v * h; } }
      if (w.drop && w.k < 0.04) { j.sx = j.sy = 0; l.splice(i, 1); continue; }
      j.zero();
      const c = w.cut; c.spot(w.q.spot, at);
      const k = c.visible ? Math.max(0, w.k) : 0;
      j.x = at.x; j.y = at.y; j.z = at.z - (w.q.z ?? 0) * 0; j.rz = at.a; j.sx = k; j.sy = k;
      w.q.life?.(j, this.t + i, c);
      // mirrored with the wearer: the turn has to be mirrored, too
      const m = Math.sign(at.sx) || 1, turn = j.rz - at.a; j.rz = at.a + turn * m; j.sx *= at.sx; j.sy *= at.sy;
    }
    for (const s of this.sheets) { let on = false; for (const w of l) if (s.j[w.q.id] === w.j) on = true; s.visible = on; if (on) s.place(ZERO, 0, 1); }
  }
  dispose(): void { for (const s of this.sheets) s.dispose(); }
}

// ───────────────────────────────────────────────────────────────── things in the air
const heart = smooth([[0, 0.10], [-0.07, 0.17], [-0.16, 0.13], [-0.16, 0.0], [0, -0.17, 1], [0.16, 0.0], [0.16, 0.13], [0.07, 0.17]], 0.05), cloud = smooth([[-0.24, -0.08], [-0.28, 0.06], [-0.14, 0.18], [0.02, 0.22], [0.18, 0.18], [0.28, 0.04], [0.22, -0.10], [0.04, -0.16], [-0.12, -0.15]], 0.05), drop = smooth([[0, 0.14, 1], [-0.07, 0.0], [0, -0.09], [0.07, 0.0]], 0.05), note = [...oval(-0.05, -0.12, 0.075, 0.055, 0.4, 10)], star = burst(0, 0, 0.06, 0.15, 5, 0.31);
export type Emote = 'puff' | 'heart' | 'drop' | 'note' | 'star' | 'crumb' | 'leaf' | 'bubble';
const LOOK: Record<Emote, { n: number; p: V2[]; c: string; deco?: Piece['deco'] }> = {
  puff: { n: 6, p: cloud, c: C.white, deco: [{ p: arc(-0.02, 0.02, 0.13, 200, 330, 0.02), c: '#cfc6b2' }] },
  heart: { n: 4, p: heart, c: C.peony, deco: [{ p: oval(-0.07, 0.08, 0.03, 0.02, 0.5), c: C.white }] },
  drop: { n: 4, p: drop, c: C.bluePale }, note: { n: 3, p: note, c: C.ink, deco: [{ p: [[0.012, -0.10], [0.032, -0.10], [0.032, 0.16], [0.012, 0.16]], c: C.ink }, { p: smooth([[0.02, 0.16], [0.14, 0.08], [0.12, -0.02, 1], [0.08, 0.05], [0.02, 0.08]], 0.05), c: C.ink }] },
  star: { n: 3, p: star, c: C.gold }, crumb: { n: 2, p: oval(0, 0, 0.05, 0.04, 0.3, 7), c: C.cream }, leaf: { n: 1, p: smooth([[-0.20, 0], [-0.08, 0.10], [0.10, 0.09], [0.24, 0, 1], [0.10, -0.08], [-0.08, -0.09]], 0.06), c: C.maple, deco: [{ p: brush([[-0.26, 0.0], [0, 0.01], [0.20, 0.0]], 0.02), c: C.brown }] }, bubble: { n: 1, p: oval(0, 0, 0.16, 0.16, 0, 18), c: '#cfe3ee', deco: [{ p: oval(-0.05, 0.06, 0.04, 0.025, 0.5), c: C.white }] },
};
const EMOTES: CutDef = { id: 'emotes', w: 1, h: 1, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {}, pieces: (Object.keys(LOOK) as Emote[]).flatMap((e) => Array.from({ length: LOOK[e].n }, (_, i): Piece => ({ id: `${e}${i}`, z: 0, p: LOOK[e].p, c: LOOK[e].c, ...(LOOK[e].deco ? { deco: LOOK[e].deco } : {}) }))) };
interface Mote { j: Joint; on: boolean; t: number; d: number; x: number; y: number; z: number; vx: number; vy: number; g: number; s: number; r: number; vr: number; kind: Emote }
/** Puffs, hearts, tears, notes, stars. One sheet, one draw call, nothing is made while playing. */
export class Air {
  readonly def = EMOTES;
  readonly puppet: Puppet;
  private readonly pool: Record<Emote, Mote[]>;
  private next: Record<string, number> = {};
  constructor(o: { material?: WorldMaterialOptions } = {}) {
    const rig = cutRig(EMOTES);
    this.puppet = new Puppet(rig, cutGeometry(EMOTES, rig, { line: 'normal' }), { ...o.material, double: true }); this.puppet.visible = false;
    this.pool = {} as Record<Emote, Mote[]>;
    for (const e of Object.keys(LOOK) as Emote[]) this.pool[e] = Array.from({ length: LOOK[e].n }, (_, i) => { const j = this.puppet.j[`${e}${i}`]; j.sx = j.sy = 0; return { j, on: false, t: 0, d: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, g: 0, s: 1, r: 0, vr: 0, kind: e }; });
  }
  add(kind: Emote, x: number, y: number, zz: number, o: { vx?: number; vy?: number; g?: number; d?: number; s?: number; r?: number; vr?: number } = {}): void {
    const l = this.pool[kind]; if (!l.length) return; const i = (this.next[kind] = ((this.next[kind] ?? -1) + 1) % l.length), m = l[i];
    m.on = true; m.t = 0; m.d = o.d ?? 0.8; m.x = x; m.y = y; m.z = zz; m.vx = o.vx ?? 0; m.vy = o.vy ?? 0; m.g = o.g ?? 0; m.s = o.s ?? 1; m.r = o.r ?? 0; m.vr = o.vr ?? 0;
  }
  clear(): void { for (const e in this.pool) for (const m of this.pool[e as Emote]) { m.on = false; m.j.sx = m.j.sy = 0; } this.puppet.visible = false; }
  update(dt: number): void {
    let any = false;
    for (const e in this.pool) for (const m of this.pool[e as Emote]) {
      if (!m.on) continue;
      m.t += dt; const u = m.t / m.d; if (u >= 1) { m.on = false; m.j.sx = m.j.sy = 0; continue; }
      any = true; m.vy -= m.g * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.r += m.vr * dt;
      const k = m.kind === 'puff' ? Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2)) ** 0.5 * (0.7 + 0.7 * u) : u < 0.18 ? u / 0.18 : u > 0.75 ? (1 - u) / 0.25 : 1;
      m.j.x = m.x + (m.kind === 'heart' || m.kind === 'note' ? Math.sin(m.t * 5 + m.vx * 9) * 0.07 : 0); m.j.y = m.y; m.j.z = m.z; m.j.rz = m.r; m.j.sx = m.j.sy = Math.max(0.001, k * m.s);
    }
    this.puppet.visible = any; if (any) this.puppet.place(ZERO, 0, 1);
  }
  dispose(): void { this.puppet.dispose(); }
}

// ───────────────────────────────────────────────────────────────── furniture
/** One table, two chairs, three dumplings. */
export const TABLE: CutDef = {
  id: 'table', w: 2.6, h: 1.0, mass: 9, gait: 'waddle', speed: 1, stride: 1, spots: { plate: ['top', 0, 0.86], left: ['chairL', -1.55, 0.52], right: ['chairR', 1.55, 0.52] },
  pieces: [
    { id: 'chairL', at: [-1.55, 0], z: -8, part: 1, p: smooth([[-2.02, 0, 1], [-1.94, 0, 1], [-1.90, 0.40, 1], [-1.22, 0.40, 1], [-1.18, 0, 1], [-1.10, 0, 1], [-1.12, 0.52, 1], [-1.90, 0.52, 1], [-1.98, 1.30, 1], [-2.08, 1.30, 1]], 0.12), c: C.vermilion },
    { id: 'chairR', at: [1.55, 0], z: -8, part: 1, p: flipX(smooth([[-2.02, 0, 1], [-1.94, 0, 1], [-1.90, 0.40, 1], [-1.22, 0.40, 1], [-1.18, 0, 1], [-1.10, 0, 1], [-1.12, 0.52, 1], [-1.90, 0.52, 1], [-1.98, 1.30, 1], [-2.08, 1.30, 1]], 0.12)), c: C.vermilion },
    { id: 'legs', at: [0, 0], z: 9, part: 2, p: smooth([[-0.10, 0.74], [0.10, 0.74], [0.08, 0.16], [0.42, 0, 1], [-0.42, 0, 1], [-0.08, 0.16]], 0.1), c: C.woodDeep, kind: 'wood' },
    { id: 'top', at: [0, 0.76], z: 10, part: 0, p: smooth([[-0.86, 0.84, 1], [0.86, 0.84, 1], [0.80, 0.70, 1], [-0.80, 0.70, 1]], 0.12), c: C.wood, kind: 'wood' },
    { id: 'plate', on: 'top', at: [0, 0.86], z: 11, part: 3, p: smooth([[-0.40, 0.92, 1], [0.40, 0.92, 1], [0.24, 0.84], [-0.24, 0.84]], 0.08), c: C.stream },
    ...[-0.22, 0.02, 0.26].map((x, i): Piece => ({ id: `bun${i}`, on: 'plate', at: [x, 0.96], z: 10.5 - i * 0.1, part: 1, p: smooth([[x - 0.13, 0.92], [x - 0.12, 1.04], [x, 1.12, 1], [x + 0.12, 1.04], [x + 0.13, 0.92]], 0.05), c: C.white, deco: [{ p: brush([[x, 1.10], [x - 0.03, 1.0]], 0.014), c: '#a59f90' }, { p: brush([[x + 0.01, 1.10], [x + 0.06, 1.02]], 0.014), c: '#a59f90' }] })),
    { id: 'steam', on: 'top', at: [0, 1.16], z: 9, deco: [{ p: brush([[-0.10, 1.16], [-0.16, 1.30], [-0.06, 1.42], [-0.12, 1.58]], 0.04), c: '#d9d2c2' }, { p: brush([[0.12, 1.16], [0.06, 1.30], [0.16, 1.44], [0.10, 1.56]], 0.04), c: '#d9d2c2' }] },
  ],
  live(c) { c.j.steam.x += S(c.t * 1.7) * 0.03; c.j.steam.sy *= 1 + S(c.t * 2.3) * 0.12; },
};
