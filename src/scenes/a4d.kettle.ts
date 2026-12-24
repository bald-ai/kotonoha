/**
 * The kettle of the tea house. A hundred years old, and at that age things get legs. It has everything ready for guests and is always at the
 * wrong time: too early, too late. It trots, it rattles with its lid, it whistles, and it wants somebody to say "delicious".
 *
 *   const kettle = ctx.actor(new Kettle({ word: C.hearth }), [-3.4, 0, 1.6]);
 *   kettle.settle('heave');  await kettle.play('oops');  kettle.settle('perch')    legs over the rim of the fire: it sits
 *   kettle.boil = 0..1       bubbles under the lid
 */
import type { Rig } from '../core/puppet';
import { Geo } from '../kit/geo';
import { face, mitten, P, Skin, sleeve } from '../chars/clay';
import { Folk, bump, hold, pose, ramp, wave, type Build, type FJ, type FolkOptions } from '../chars/folk';
import type { Clips } from '../chars/perform';

const YAKAN: Build = {
  h: 0.82, hips: [0, 0.17, 0], chest: [0, 0.24, 0], head: [0, 0.40, 0], eye: [0.098, 0.375, 0.27], mouth: [0, 0.302, 0.28], hat: [0, 0.540, 0],
  arm: [[0.300, 0.330, 0.060], 0.120, 0.120], leg: [[0.115, 0.165, 0.01], [0.115, 0.03, 0.02]], lap: [0, 0.27, 0.36], hang: 0.42, clear: [0.36, 0.60, 1.5], extra: [['chest', [0, 0.50, 0]], ['chest', [-0.29, 0.36, 0]]], walk: 'step',
};
export type KettleAct = 'heave' | 'oops' | 'perch' | 'simmer' | 'innocent' | 'scream' | 'ice' | 'haul' | 'hats' | 'trot' | 'yes' | 'hope';
const IRON = '#4d5663', IRON2 = '#39414d', COPPER = '#c9813f';

function yakan(rig: Rig<FJ>, w?: number): Geo {
  const g = new Geo(77).paint({ line: 'bold' }), j = rig.id, id = g.newId();
  // the belly: wide and low, a hundred small bumps in two rings round it
  const body = g.lathe([[0, 0.165], [0.17, 0.168], [0.255, 0.200], [0.312, 0.265], [0.322, 0.325], [0.300, 0.395], [0.235, 0.465], [0.155, 0.505], [0.128, 0.512], [0, 0.514]], { sides: 26, color: IRON, kind: 'metal', word: w, id, joint: j.chest }).shade(0.62, 1).gradient(IRON2, '#66727f', 'y', 0.05, 0.9);
  const s = new Skin(g, body);
  face(g, s, YAKAN, j, { rx: 0.026, ry: 0.034, m: 0.034, ink: '#fdf6e4', shine: false, word: w, id });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) { const a = (i + r * 0.5) / 26 * Math.PI * 2; if (Math.cos(a) > 0.30) continue; const R = r ? 0.268 : 0.306, y = r ? 0.436 : 0.375; g.sphere(0.0125, { seg: 5, color: '#7c8996', kind: 'metal', word: w, joint: j.chest, id }).move(Math.sin(a) * R, y, Math.cos(a) * R); }
  // it was broken once, and somebody mended it with gold
  g.tube([[0.235, 0.462, 0.02], [0.268, 0.42, 0.075], [0.262, 0.385, 0.150], [0.285, 0.34, 0.145], [0.272, 0.30, 0.175]], 0.0075, { sides: 5, color: P.goldLeaf, kind: 'gold', word: w, joint: j.chest });
  // spout to its right, handle over the top (they swing a little)
  g.tube([[-0.255, 0.300, 0.0], [-0.360, 0.345, 0.0], [-0.415, 0.430, 0.0], [-0.468, 0.485, 0.0]], (t) => 0.062 - 0.032 * t, { sides: 9, color: IRON, kind: 'metal', word: w, joint: j.x2 });
  g.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [Math.cos(a) * 0.235, 0.475 + Math.sin(a) * 0.330, 0] as const; }), 0.0165, { sides: 7, color: COPPER, kind: 'metal', word: w, joint: j.x1 });
  g.tube(Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (0.38 + 0.24 * (i / 4)); return [Math.cos(a) * 0.236, 0.475 + Math.sin(a) * 0.331, 0] as const; }), 0.027, { sides: 7, color: P.straw, kind: 'straw', word: w, joint: j.x1 });
  // the lid, and its knob: a plum
  g.lathe([[0, 0.560], [0.060, 0.556], [0.112, 0.540], [0.140, 0.518], [0.136, 0.508], [0, 0.505]], { sides: 20, color: COPPER, kind: 'metal', word: w, joint: j.hat }); g.sphere(0.030, { seg: 8, color: '#b5452a', kind: 'wood', word: w, joint: j.hat }).move(0, 0.585, 0);
  for (const k of [1, -1] as const) { sleeve(g, YAKAN, j, k, (t) => 0.026 - 0.004 * t, { color: IRON2, kind: 'metal', word: w, line: 'normal' }); mitten(g, YAKAN, j, k, 0.042, { color: P.straw, kind: 'cloth', word: w, line: 'normal' });
    g.cyl(0.030, 0.026, 0.13, { sides: 7, color: IRON2, kind: 'metal', word: w, joint: k > 0 ? j.legL : j.legR }).move(k * 0.115, 0.045, 0.01); g.sphere(1, { seg: 8, color: P.straw, kind: 'straw', word: w, joint: k > 0 ? j.footL : j.footR }).scale(0.058, 0.032, 0.090).move(k * 0.115, 0.030, 0.035); }
  return g;
}

export class Kettle extends Folk<KettleAct> {
  boil = 0; /** 0 = its legs hang over the rim of the fire, 1 = it sits on the ground */ low = 1;
  constructor(o: FolkOptions = {}) { super('kettle', YAKAN, (r) => yakan(r, o.word).bake(), ACTS); this.scale = o.scale ?? 1; this.speed = 2.6; this.stride = 0.19; this.spring(20, 0.30, 'hat'); this.spring(9, 0.30, 'x1', 'x2'); }
}
type K = Kettle;
/** The lid: hops when there is something under it. */
const lid = (p: K, t: number, k: number): void => { const n = Math.floor(t * 7), a = ((n * 7919) % 13) / 13, u = (t * 7) % 1, s = Math.sin(u * Math.PI) * k; p.g.hat.y += s * (0.012 + 0.045 * a); p.g.hat.rz += (a - 0.5) * 0.7 * s; p.g.hat.rx += (((n * 104729) % 11) / 11 - 0.5) * 0.4 * s; };
const sink = (p: Folk<KettleAct>): void => { p.g.hips.y -= 0.118 * (p as K).low; };
const ACTS: Clips<never, KettleAct> = {
  // a shoulder under it, both hands up, and everything it has
  heave: { d: 0, f: (p: K, t) => { const q = wave(t, 8.5) * 0.010, s = ramp(t % 2.2, 0, 0.6) * (1 - ramp(t % 2.2, 1.8, 2.2)); p.reach(1, 0.20, 0.72 + q, 0.12); p.reach(-1, -0.20, 0.72 - q, 0.12); p.g.hips.y = -0.045 + 0.05 * s + q * 0.4; p.g.hips.sy = 0.96 + 0.06 * s; p.g.head.rx = -0.05; p.lids(0.30); p.lips(0, 0.7); lid(p, t, 0.35 + 0.4 * s); p.g.legL.rz = 0.22; p.g.legR.rz = -0.22; }, eyes: false, k: 1.4 },
  // it was too heavy. It sits down where it stood and blows out its cheeks
  oops: { d: 2.4, f: (p: K, t) => { const k = hold(t, 0.02, 0.14, 1.9, 2.3), b = bump(t, 0.10, 0.45); p.hang(0.5 * k); p.g.hips.y = -0.12 * k + 0.05 * b; p.g.legL.rx = p.g.legR.rx = -1.35 * k; p.g.legL.rz = 0.25 * k; p.g.legR.rz = -0.25 * k; p.g.chest.rx = 0.12 * bump(t, 0.6, 1.8); p.lids(1 - 0.85 * hold(t, 0.1, 0.2, 0.9, 1.1)); p.lips(0, 0.6 + 0.8 * bump(t, 0.6, 1.5)); p.g.hat.y += 0.09 * b; }, eyes: false },
  // on the fire: legs folded over the rim
  perch: pose<KettleAct>((p, t) => { sink(p); p.breathe(wave(t, 0.24)); p.hang(0.05); p.g.legL.rx = p.g.legR.rx = -1.30; p.g.legL.rz = 0.20; p.g.legR.rz = -0.20; p.g.footL.rx = wave(t, 0.5) * 0.18; p.g.footR.rx = wave(t, 0.5, 0.4) * 0.18; p.lips(1); lid(p as K, t, (p as K).boil); }),
  simmer: pose<KettleAct>((p, t) => { sink(p); const s = 0.5 + 0.5 * wave(t, 0.7); p.g.legL.rx = p.g.legR.rx = -1.30; p.g.legL.rz = 0.20; p.g.legR.rz = -0.20; p.g.hips.sy = 1 + 0.03 * s; p.g.hips.sx = p.g.hips.sz = 1 + 0.02 * s; p.hang(0.12 * s); p.lids(0.7); p.lips(0, 0.4 + 0.5 * s); lid(p as K, t, 0.7); }),
  // who, me? Boiling? No
  innocent: pose<KettleAct>((p, t) => { sink(p); p.g.legL.rx = p.g.legR.rx = -1.30; p.g.legL.rz = 0.20; p.g.legR.rz = -0.20; p.hang(); p.g.eyeL.x = p.g.eyeR.x = 0.020 * (wave(t, 0.22) > 0 ? 1 : -1); p.g.eyeL.y = p.g.eyeR.y = 0.010; p.g.head.rx = -0.05; p.lids(1); p.lips(0.6); }, { eyes: false }),
  // for joy, with everything it has
  scream: { d: 3.0, f: (p: K, t) => { const k = hold(t, 0.02, 0.12, 2.4, 2.9), q = wave(t, 13) * 0.012 * k, a = Math.abs(wave(t, 2.6)) * k; p.g.hips.y = a * 0.07; p.g.hips.sy = 1 + 0.08 * k - 0.06 * (1 - a) * k; p.g.hips.rz = q * 2; p.reach(1, 0.44, 0.78 + q, 0.05, k); p.reach(-1, -0.44, 0.78 - q, 0.05, k); p.g.x2.rz = -0.25 * k; p.lids(1 - 0.91 * k); p.lips(0, 1.5 * k); lid(p, t, 1.4 * k); p.g.legL.rx = p.g.legR.rx = -1.2 * (1 - a); }, eyes: false, k: 1.6 },
  // frozen stiff. Only the eyes can still say what they think of it
  ice: pose<KettleAct>((p, t) => { sink(p); const s = wave(t, 11) * hold(t % 3.4, 0.1, 0.3, 0.9, 1.2) * 0.012; p.g.hips.rz = s; p.hang(0.75); p.g.handL.rx = p.g.handR.rx = -0.05; p.g.legL.rx = p.g.legR.rx = -1.30; p.g.legL.rz = 0.20; p.g.legR.rz = -0.20; p.lids(0.42); p.lips(0.6); p.g.hat.rz = 0.16; }, { k: 2 }),
  // hauls at a rope that goes to something very heavy
  haul: { d: 1.6, loop: true, f: (p: K, t) => { const k = ramp(t, 0.1, 0.6) * (1 - ramp(t, 1.1, 1.5)); p.both(0, 0.31, 0.44 - 0.20 * k, 0.06); p.g.hips.rx = -0.40 * k + 0.10; p.g.legL.rx = 0.45 * k; p.g.legR.rx = 0.30 * k; p.lids(1 - 0.88 * k); p.lips(0, 0.5 + 0.5 * k); lid(p, t, 0.6 * k); }, eyes: false, k: 1.3 },
  // both hands on its lid: oh no
  hats: pose<KettleAct>((p, t) => { p.reach(1, 0.13, 0.62, 0.02); p.reach(-1, -0.13, 0.62, 0.02); p.g.head.rx = 0.12; p.g.chest.rx = 0.08 + wave(t, 0.3) * 0.02; p.g.hat.y -= 0.02; p.wide(0.25); p.lips(0, 0.6); p.g.hips.sy = 0.95; }),
  trot: { d: 0, f: (p: K, t) => { p.hang(); lid(p, t, 0.4); p.lips(1.3); }, walk: true },
  // somebody has said it
  yes: { d: 2.6, begin: (p: K) => { p.hopIn(0.1, 0.16); }, f: (p: K, t) => { const k = hold(t, 0.02, 0.2, 2.1, 2.5), s = Math.abs(wave(t, 1.9)) * k; p.hang(); p.reach(1, 0.10, 0.34, 0.30, k); p.reach(-1, -0.10, 0.34, 0.30, k); p.g.hips.ry = wave(t, 0.8) * 0.5 * k; p.g.hips.y += s * 0.05; p.lids(1 - 0.91 * k); p.lips(1.7); lid(p, t, 0.8 * k); }, eyes: false },
  // stands on its toes and looks at her: and? how is it?
  hope: pose<KettleAct>((p, t) => { const s = Math.abs(wave(t, 0.55)); p.g.hips.y = 0.030 * s; p.both(0, 0.33, 0.31, 0.10); p.g.head.rx = -0.18; p.wide(0.22 + 0.06 * s); p.lips(1.5); p.g.hat.rx = -0.10 * s; }),
};
