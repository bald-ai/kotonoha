/** What makes each of the twenty different: how it carries, how it takes being looked at, how it dances, what still shows when it hides, when it sleeps. */
import type { ActorId } from './cast';
import type { Cut } from './cut';
import type { Show } from './show';

const S = Math.sin, PI = Math.PI;
export interface Trait {
  /** Somebody looks at it. */
  posed(s: Show, c: Cut): Promise<void>;
  /** Somebody sits on it. The rider follows by itself. */
  ridden(s: Show, c: Cut, rider: Cut): Promise<void>;
  /** Every frame while it dances. b = beats (half a second each) */
  dance(c: Cut, b: number): void;
  /** What still shows: 'top' = its ears or hat peep out over the edge, 'side' = a tail or an end of cloth at the side, 'air' = bubbles or a feather, 'light', 'none', 'nose' = everything but the nose */
  tell: 'top' | 'side' | 'air' | 'light' | 'none' | 'nose' | 'sound';
  /** Its hours. */
  sleeps: 'day' | 'night' | 'snow';
  voice: { s: string; p?: number; who?: string };
}
const beat = (b: number): number => Math.abs(S(b * PI));
const hold = async (s: Show, c: Cut, t: number): Promise<void> => { await s.wait(t); void c; };
const plain = { posed: (s: Show, c: Cut) => hold(s, c, 0.4), ridden: async (s: Show, c: Cut) => { await s.walk(c, away(c, 1.8), { speed: 0.8 }); }, tell: 'top' as const, sleeps: 'night' as const, voice: { s: 'pon' } };
/** A place d metres off, away from the nearer wall. */
export const away = (c: Cut, d: number): number => (c.x > 0 ? c.x - d : c.x + d);
const step = (b: number): number => Math.floor(b) & 1;

export const TRAITS: Readonly<Record<ActorId, Trait>> = {
  neko: { ...plain, sleeps: 'day', tell: 'side', voice: { s: 'say', p: 7, who: 'child' },
    async posed(s, c) { c.look(0.4, 0.2); await s.wait(0.35); c.look(-1, 0.3); c.eye = 0.5; c.lean = -0.06; await s.wait(0.3); c.dir = -c.dir; await s.wait(0.5); },
    async ridden(s, c) { await s.walk(c, away(c, 2.2), { speed: 0.7 }); c.sq = -0.2; c.lean = -0.18; s.sfx('pof', { at: c, gain: 0.4 }); c.jaw = 0.5; c.eye = 0.2; await s.wait(0.5); c.jaw = 0; c.eye = 0.6; await s.wait(0.4); },
    dance(c, b) { const k = step(b); c.j.legA.rz += k ? 0.9 * beat(b) : 0; c.j.legC.rz += k ? 0 : 0.7 * beat(b); c.j.head.rz += k ? 0.12 : -0.12; c.lean = k ? 0.06 : -0.06; c.lift = beat(b) * 0.06; } },
  inu: { ...plain, voice: { s: 'bark' },
    async posed(s, c) { c.joy = 1; await s.hop(c, c.x, c.y, 0.35, 0.3); s.sfx('bark', { at: c }); await s.hop(c, c.x, c.y, 0.25, 0.26); await s.wait(0.3); },
    async ridden(s, c, r) { c.joy = 1; await s.walk(c, away(c, 3.4), { speed: 1.7 }); r.lean = 0.5; await s.wait(0.12); c.sq = -0.15; s.sfx('bark', { at: c }); r.lean = 0; await s.wait(0.5); },
    dance(c, b) { c.spin = S(b * PI * 0.5) * 0.18; c.lift = beat(b) * 0.22; c.joy = 1; } },
  kitsune: { ...plain, sleeps: 'day', voice: { s: 'fox' },
    async posed(s, c) { c.look(-0.6, -0.6); c.eye = 0.4; for (let i = 0; i < 3; i++) { c.lean = 0.16; await s.wait(0.13); c.lean = 0.02; await s.wait(0.13); } c.look(1, 0); c.eye = 1; await s.wait(0.3); },
    async ridden(s, c) { const x = c.x, z = c.z, d = c.dir; await s.walk(c, away(c, 1.7), { speed: 1.2 }); c.z = z - 0.45; await s.walk(c, x, { speed: 1.2 }); c.z = z; c.dir = d; await s.wait(0.15); },
    dance(c, b) { const q = (b * 0.5) % 1; c.dir = q < 0.5 ? 1 : -1; c.lift = beat(b) * 0.18; c.lean = 0.12; c.j.tail1.rz += S(b * PI) * 0.5; } },
  kaeru: { ...plain, tell: 'sound', voice: { s: 'say', who: 'frog', p: 0 },
    async posed(s, c) { c.eye = 1.35; c.look(1, 0); await s.wait(1.1); c.eye = 1.1; },
    async ridden(s, c) { const d = c.x > 0 ? -1 : 1; for (let i = 0; i < 3; i++) { s.sfx('say', { at: c, who: 'frog', gain: 0.6, pitch: i * 2 }); await s.hop(c, c.x + d * 0.8, c.y, 0.75, 0.32); } },
    dance(c, b) { const k = Math.floor(b) % 8, u = b - Math.floor(b); if (k < 4) { c.lift = 4 * u * (1 - u) * 0.35; c.j.legL.rz -= k & 1 ? 0.9 : 0.1; c.j.legR.rz += k & 1 ? 0.1 : 0.9; c.spin = 0; } else if (k < 6) { c.spin = -(b - Math.floor(b / 8) * 8 - 4) * PI; c.lift = 0.45; } else { c.spin = 0; c.lift = beat(b) * 0.2; c.j.armL.rz -= 1.6; c.j.armR.rz += 1.6; } } },
  sakana: { ...plain, tell: 'air', voice: { s: 'bubble' },
    async posed(s, c) { const d = c.dir; c.dir = -d; await s.wait(0.32); c.dir = d; await s.wait(0.32); c.lean = -0.22; c.sq = 0.06; s.emote('star', c, { n: 1, dx: 0.3 }); s.sfx('sparkle', { at: c, gain: 0.5 }); await s.wait(0.55); c.lean = 0; c.sq = 0; },
    async ridden(s, c, r) { const x0 = c.x, y0 = c.y, d = x0 > 0 ? -1 : 1; c.dir = d; await s.tween(1.5, (k) => { c.x = x0 + d * 2.4 * S(k * PI * 0.5) * 1.0; c.y = y0 + 0.55 * S(k * PI * 2); c.lean = -Math.cos(k * PI * 2) * 0.18; }); s.sfx('splash', { at: c, gain: 0.5 }); s.emote('drop', r, { n: 4, g: 5, vy: 1.6, spot: 'face' }); c.lean = 0; await s.wait(0.35); },
    dance(c, b) { const k = b % 4; c.spin = k > 3 ? -(k - 3) * PI * 2 : 0; c.lift = 0.12 * S(b * PI) + (k > 3 ? 0.4 * S((k - 3) * PI) : 0); c.lean = 0.14 * S(b * PI); } },
  kuma: { ...plain, sleeps: 'snow', tell: 'nose', voice: { s: 'say', who: 'gate', p: -4 },
    async posed(s, c) { c.pose = () => { c.j.armR.rz += 2.1 + S(c.t * 11) * 0.3; }; c.joy = 1; await s.wait(1.0); c.pose = null; },
    async ridden(s, c) { await s.walk(c, away(c, 1.6), { speed: 0.9 }); c.pose = () => { c.j.armR.rz -= 1.0; c.j.head.rz += 0.1; }; c.jaw = 0.5; s.sfx('plip', { at: c }); await s.wait(0.3); c.jaw = 0; c.joy = 1; c.pose = null; s.emote('heart', c, { n: 1 }); await s.wait(0.35); },
    dance(c, b) { const k = step(b); c.lean = k ? 0.13 : -0.13; c.lift = beat(b) * 0.13; c.j.armL.rz -= 0.7 * beat(b); c.j.armR.rz += 0.7 * beat(b); } },
  tori: { ...plain, tell: 'air', voice: { s: 'quack', p: 5 },
    async posed(s, c) { c.puff = 1; c.sq = -0.05; c.eye = 0.7; s.sfx('boing', { at: c, gain: 0.4, pitch: 6 }); await s.wait(0.8); c.puff = 0; c.sq = 0; },
    async ridden(s, c) { const x0 = c.x, y0 = c.y, z0 = c.z; c.dir = 1; c.lift = 0.1; s.sfx('flutter', { at: c }); await s.tween(0.7, (k) => { c.x = x0 + (WINGS - x0) * k * k; c.y = y0 + 2.0 * k; }); c.z = 5.2; c.dir = -1; s.crowd('duck'); await s.tween(1.15, (k) => { c.x = WINGS - 2 * WINGS * k; c.y = 0.4 + 0.5 * S(k * PI); c.lean = 0.1; }); c.z = z0; c.dir = 1; await s.tween(0.7, (k) => { const u = 1 - (1 - k) * (1 - k); c.x = -WINGS + (x0 + WINGS) * u; c.y = y0 + 2.0 * (1 - u); }); c.lift = 0; c.lean = 0; c.bump(-0.5); },
    dance(c, b) { const u = b - Math.floor(b); c.lift = 4 * u * (1 - u) * 0.055; c.spin = step(b) ? 0.14 : -0.14; c.dir = Math.floor(b / 4) & 1 ? -1 : 1; } },
  obake: { ...plain, sleeps: 'day', tell: 'none', voice: { s: 'whoosh', p: 3 },
    async posed(s, c) { c.pose = () => { c.j.armL.rz += 1.35; c.j.armR.rz += 0.4; c.j.armR.x -= 0.32; c.j.armR.y += 0.28; c.j.armL.y += 0.05; }; c.joy = 1; c.lean = -0.15; await s.wait(0.9); c.pose = null; c.joy = 0; c.lean = 0; },
    async ridden(s, c, r) { r.eye = 1.3; await s.tween(1.1, (k) => { r.sink = 1.25 * k; }); r.look(0, -1); s.sfx('whoosh', { at: c, gain: 0.5, pitch: 5 }); await s.wait(0.5); r.sink = 0; },
    dance(c, b) { c.lift = 0.16 + S(b * PI) * 0.12; c.lean = S(b * PI * 0.5) * 0.35; c.dir = Math.floor(b / 2) & 1 ? -1 : 1; } },
  anata: { ...plain, tell: 'side', voice: { s: 'pon', p: 4 },
    async posed(s, c) { c.lean = 0.55; s.sfx('ear', { at: c }); await s.wait(0.55); c.lean = 0; await s.wait(0.35); },
    async ridden(s, c) { c.sq = -0.08; await s.walk(c, away(c, 2), { speed: 0.6 }); c.lean = 0.35; await s.wait(0.4); c.lean = 0; c.sq = 0; await s.wait(0.2); },
    dance(c, b) { const k = step(b); c.lift = beat(b) * 0.18; c.j.armL.rz -= 1.9 + (k ? 0.4 : 0); c.j.armR.rz += 1.9 + (k ? 0 : 0.4); c.j.tieA.rz += S(b * PI) * 0.7; c.j.tieB.rz += S(b * PI - 0.8) * 0.8; c.lean = k ? 0.09 : -0.09; c.joy = 1; } },
  ringo: { ...plain, voice: { s: 'boing', p: 2 },
    async posed(s, c) { const x = c.x; await s.walk(c, x + 0.4, { speed: 0.5 }); await s.walk(c, x, { speed: 0.5 }); await s.wait(0.2); },
    async ridden(s, c, r) { r.pose = (q) => { q.ph += 0.05; q.go = 1; }; await s.walk(c, away(c, 3.0), { speed: 1.0 }); await s.walk(c, away(c, 1.2), { speed: 1.0 }); r.pose = null; },
    dance(c, b) { c.spin = 0; c.lift = beat(b) * 0.16; c.lean = S(b * PI) * 0.35; } },
  onigiri: { ...plain, voice: { s: 'pof', p: 3 },
    async posed(s, c) { c.sq = 0.14; s.sfx('pon', { at: c, pitch: 5 }); await s.wait(0.7); c.sq = 0; },
    async ridden(s, c, r) { await s.walk(c, away(c, 1.2)); r.knock(0.6); await s.wait(0.25); r.lift = 0.12; r.sq = 0.2; await s.wait(0.3); r.lift = 0; r.sq = -0.1; s.sfx('pof', { at: c }); await s.wait(0.3); },
    dance(c, b) { c.spin = (step(b) ? 1 : -1) * 0.16 * beat(b); c.lift = beat(b) * 0.08; } },
  hana: { ...plain, voice: { s: 'chime', p: 4 },
    async posed(s, c) { c.size = c.size * 1.18; c.joy = 1; s.sfx('chime', { at: c, gain: 0.5 }); await s.wait(0.8); },
    async ridden(s, c, r) { c.pose = () => { c.j.stalk.rz -= 0.9; c.j.stalk.sy *= 0.8; }; await s.wait(0.6); r.eye = 1.3; c.pose = () => { c.j.stalk.rz += 0.25; }; s.sfx('boing', { at: c }); const d = c.x > 0 ? -1 : 1; r.on = null; c.pose = null; await s.hop(r, r.x + d * 2.2, r.def.hover ?? 0, 1.4, 0.6); await s.wait(0.2); },
    dance(c, b) { c.j.stalk.rz += S(b * PI) * 0.28; c.j.body.rz += S(b * PI - 0.7) * 0.3; c.lift = beat(b) * 0.05; } },
  kasa: { ...plain, voice: { s: 'pon', p: -2 },
    async posed(s, c) { s.sfx('whoosh', { at: c, gain: 0.5 }); for (let i = 0; i < 4; i++) { c.dir = -c.dir; await s.wait(0.17); } await s.wait(0.2); },
    async ridden(s, c) { s.sfx('pof', { at: c }); const y = c.y, x = c.x, d = x > 0 ? -1 : 1; await s.tween(1.8, (k) => { c.y = y + 1.5 * S(k * PI); c.x = x + d * 1.8 * k; c.lean = 0.14 * S(k * 9); }); c.lean = 0; },
    dance(c, b) { c.dir = Math.floor(b * 2) & 1 ? -1 : 1; c.lift = beat(b) * 0.16; } },
  hako: { ...plain, tell: 'top', voice: { s: 'clap', p: -4 },
    async posed(s, c) { c.pose = () => { c.j.lid.rz += 0.16; }; s.sfx('clap', { at: c, gain: 0.4 }); await s.wait(0.6); c.pose = null; s.sfx('clap', { at: c, gain: 0.5 }); await s.wait(0.3); },
    async ridden(s, c, r) { await s.walk(c, away(c, 0.9)); c.pose = () => { c.j.lid.rz += 0.55; }; s.sfx('boing', { at: c }); r.lift = 0.7; r.eye = 1.3; await s.wait(0.22); c.pose = null; r.lift = 0; await s.wait(0.25); s.sfx('clap', { at: c }); },
    dance(c, b) { c.lift = beat(b) * 0.1; c.spin = step(b) ? 0.07 : -0.07; c.j.lid.rz += 0.5 * beat(b); } },
  fune: { ...plain, voice: { s: 'splash', p: 2 },
    async posed(s, c) { c.lean = -0.14; await s.wait(0.3); c.lean = 0.1; await s.wait(0.3); c.lean = 0; s.sfx('ding', { at: c, gain: 0.5 }); await s.wait(0.3); },
    async ridden(s, c, r) { s.sfx('splash', { at: c, gain: 0.4 }); await s.walk(c, away(c, 3.2), { speed: 1.1 }); r.look(1, 0.4); await s.wait(0.3); },
    dance(c, b) { c.spin = S(b * PI) * 0.22; c.lift = beat(b) * 0.06; } },
  ie: { ...plain, voice: { s: 'gate' },
    async posed(s, c) { c.pose = () => { c.j.door.sx *= 0.35; }; s.sfx('light', { at: c }); await s.wait(0.7); c.pose = null; s.sfx('clap', { at: c, gain: 0.4 }); await s.wait(0.2); },
    async ridden(s, c) { c.sq = 0.1; await s.wait(0.3); await s.walk(c, away(c, 1.1)); c.sq = 0; s.sfx('thud', { at: c }); await s.wait(0.3); },
    dance(c, b) { c.spin = (step(b) ? 1 : -1) * 0.06 * beat(b); c.sq = S(b * PI * 2) * 0.05; c.lift = beat(b) * 0.07; } },
  tsuki: { ...plain, sleeps: 'day', tell: 'light', voice: { s: 'rin' },
    async posed(s, c) { c.joy = 1; s.emote('puff', c, { spot: 'mouth', n: 3, vy: 0.05, d: 1.3, s: 1.4 }); c.lean = 0.12; await s.wait(1.0); c.joy = 0; c.lean = 0; },
    async ridden(s, c) { const y = c.y; s.sfx('rise', { at: c }); await s.tween(1.2, (k) => { c.y = y + 1.5 * k; }); await s.wait(0.7); await s.tween(0.8, (k) => { c.y = y + 1.5 * (1 - k); }); },
    dance(c, b) { const a = S(b * PI * 0.5); c.spin = a * 0.22; c.pose = (q) => { q.j.root.x += a * 0.6; }; c.lift = -Math.abs(a) * 0.1; } },
  yama: { ...plain, sleeps: 'snow', voice: { s: 'thud', p: -5 },
    async posed(s, c) { c.sq = 0.1; c.size = c.size * 1.06; s.sfx('thud', { at: c }); s.out.shake?.(0.3); await s.wait(0.8); },
    async ridden(s, c, r) { s.sfx('thud', { at: c, pitch: -4 }); s.out.shake?.(0.4); for (let i = 0; i < 4; i++) { c.lean = i & 1 ? 0.05 : -0.05; await s.wait(0.12); } c.lean = 0; r.look(0, 0.8); r.joy = 1; await s.wait(0.5); },
    dance(c, b) { c.sq = -0.06 * beat(b); c.spin = (step(b) ? 1 : -1) * 0.04 * beat(b); } },
  kawa: { ...plain, tell: 'air', voice: { s: 'splash' },
    async posed(s, c) { s.emote('star', c, { n: 3, vy: 0.4 }); s.sfx('sparkle', { at: c, gain: 0.6 }); await s.wait(0.8); },
    async ridden(s, c) { s.sfx('splash', { at: c }); await s.walk(c, away(c, 2.6), { speed: 1.5 }); },
    dance(c, b) { c.sq = 0.22 * S(b * PI); c.lean = 0.06 * S(b * PI * 0.5); } },
  hon: { ...plain, voice: { s: 'page' },
    async posed(s, c) { c.pose = () => { c.j.pageR.sx *= Math.cos(c.t * 12); }; s.sfx('page', { at: c }); await s.wait(0.7); c.pose = null; s.sfx('page', { at: c }); await s.wait(0.2); },
    async ridden(s, c) { const y = c.y, x = c.x, d = x > 0 ? -1 : 1; c.lift = 0.1; s.sfx('flutter', { at: c }); await s.tween(1.5, (k) => { c.y = y + 1.0 * S(k * PI); c.x = x + d * 2.2 * k; }); c.lift = 0; },
    dance(c, b) { const f = beat(b) * 0.7; c.j.pageL.sx *= 1 - f; c.j.pageR.sx *= 1 - f; c.lift = 0.1 + beat(b) * 0.2; } },
};
const WINGS = 7.4;
