/**
 * The rules: one for every action. A play is rule x actor x other; nothing here is made for a pair, with very few exceptions that the story needs
 * (the moon, the cat that loves the fish). 2 to 5 seconds each. The joke is in the pause.
 */
import { ease } from '../../core/ease';
import type { ActorId } from './cast';
import type { Cut } from './cut';
import { LANE, WING, type Plan, type Role, type Show } from './show';
import { away, TRAITS } from './traits';

type Act = (s: Show, p: Plan) => Promise<void>;
const S = Math.sin, PI = Math.PI, clampX = (x: number): number => Math.max(-4.0, Math.min(4.0, x));
const trait = (s: Show, c: Cut) => TRAITS[s.id(c)];
const alive = (c: Cut): boolean => !c.def.thing;
/** How far apart two of them stand when they touch. */
const touch = (a: Cut, b: Cut, k = 0.42): number => (a.def.w * a.size + b.def.w * b.size) * k;
const YOU: Role = { id: 'anata', n: 0, size: 1 };
/** Goes to b and stops within reach. */
async function reach(s: Show, a: Cut, b: Cut, o: { speed?: number; k?: number; extra?: number } = {}): Promise<number> {
  const d = a.x <= b.x ? -1 : 1, x = clampX(b.x + d * (touch(a, b, o.k) + (o.extra ?? 0.1)));
  await s.walk(a, x, { speed: o.speed ?? 1.15 }); a.faceTo(b.x); return -d;
}
const say = (s: Show, c: Cut, k = 1): void => { const v = trait(s, c).voice; s.sfx(v.s, { at: c, gain: 0.8 * k, ...(v.p !== undefined ? { pitch: v.p - (c.size > 1.2 ? 5 : 0) + (c.size < 0.7 ? 6 : 0) } : {}), ...(v.who ? { who: v.who } : {}) }); };
/** Everybody who is named and not here yet comes in, on the side where there is room. */
async function gather(s: Show, left: readonly Role[], right: readonly Role[]): Promise<[Cut[], Cut[]]> {
  const L = left.map((r) => s.make(r.id, r.n)), R = right.map((r) => s.make(r.id, r.n)), jobs: Promise<unknown>[] = [];
  left.forEach((r, i) => { const was = L[i].visible; s.role(r); if (!was) { L[i].z = i ? LANE.middle : LANE.front; jobs.push(s.bring(r, -2.2 - i * 1.3, L[i].z)); } });
  right.forEach((r, i) => { const was = R[i].visible; s.role(r); if (!was) { s.home(R[i], WING); jobs.push(s.bring(r, 1.8 + i * 1.5, R[i].def.mass > 4 ? LANE.back : LANE.middle)); } });
  for (const c of [...L, ...R]) if (c.visible && c.def.thing) c.eye = 0;
  if (jobs.length) await Promise.all(jobs);
  return [L, R];
}

// ───────────────────────────────────────────────────────────────── たべる: you are what you eat
const taberu: Act = async (s, p) => {
  if (!p.agents.length && !p.objects.length) { s.crowd('candy'); await s.wait(2.6); return; }
  const [A, O] = await gather(s, p.agents, p.objects);
  for (const a of A) s.wake(a);
  if (!A.length) {
    if (O.length > 1) { s.crowd('spoons'); for (const o of O) { s.wake(o); o.scared = 1; o.eye = 1.3; } await s.wait(2.6); return; } // we would eat them both. The front row puts its spoons away
    const o = O[0]; s.wake(o); o.eye = 1.3; o.look(0, -0.6); await s.wait(0.4);
    if (s.id(o) === 'tsuki') { await biteMoon(s, null, o); return; }
    if (s.out.tongue) await s.out.tongue(o, s); else { await s.slide(o, o.x, -3, 0.3, ease.in); o.hide(); }
    s.crowd('laugh'); await s.wait(1.2); return;
  }
  if (!O.length) { await dinner(s, A); return; }
  for (let i = 0; i < O.length; i++) {
    const a = A[i % A.length], o = O[i];
    if (s.loves && ((s.id(a) === 'neko' && s.id(o) === 'sakana') || (s.id(a) === 'sakana' && s.id(o) === 'neko'))) { await cannot(s, a, o); continue; }
    if (s.id(o) === 'tsuki') { await biteMoon(s, a, o); continue; }
    await gulp(s, a, o);
    // two of them at one dish: the other one gets a share of it
    if (O.length === 1 && A.length > 1) for (const b of A.slice(1)) { b.look(1, 0); b.eye = 1.3; await s.wait(0.25); s.grow(b, s.id(o)); }
  }
  await s.wait(0.45);
};
async function gulp(s: Show, a: Cut, o: Cut): Promise<void> {
  const id = s.id(o), big = o.def.mass * o.size ** 2 > a.def.mass * a.size ** 2 * 1.7;
  s.wake(o); a.faceTo(o.x); a.look(1, 0.1); o.look(-1, 0);
  await s.wait(0.18);
  const d = await reach(s, a, o, { speed: 1.25, k: 0.44 });
  o.faceTo(a.x); o.eye = 1.35; o.scared = 1; o.look(1, 0);
  if (id === 'obake') o.joy = 0;
  a.jaw = big ? 2.0 : 1.65; a.sq = 0.16; a.lean = -0.16; if (big) { a.puff = 1; a.size *= 1.22; }
  s.sfx('open', { at: a, gain: 0.7, pitch: big ? -5 : 0 });
  await s.wait(big ? 0.62 : 0.42);                                              // it holds the pose. Everybody knows what comes now
  a.lean = 0.42; s.sfx('whoosh', { at: a, pitch: big ? -4 : 3 });
  await s.swallow(a, o, big ? 0.3 : 0.2);
  a.jaw = 0; a.lean = 0; a.sq = big ? -0.1 : -0.2; a.bump(-0.7); s.sfx('pon', { at: a, pitch: big ? -7 : -1 });
  a.puff = big ? 0.85 : 0.22; if (big) a.size /= 1.22;
  await s.wait(0.24); a.sq = 0; a.look(0, 0); a.eye = 1; a.joy = 0;
  await s.wait(0.36);                                                           // nothing. It looks at us
  s.grow(a, id); s.crowd('laugh', 1); a.eye = 1.3;
  await s.wait(0.36);
  await proof(s, a, id, d);
}
/** Now it moves and sounds like what it has eaten. */
async function proof(s: Show, a: Cut, id: ActorId, d: number): Promise<void> {
  const v = TRAITS[id].voice, noise = (): void => { s.sfx(v.s, { at: a, gain: 0.8, ...(v.p !== undefined ? { pitch: v.p } : {}), ...(v.who ? { who: v.who } : {}) }); }, y = a.y, back = d > 0 ? Math.min(3.6, a.x + 1.5) : Math.max(-3.6, a.x - 1.5);
  a.look(-0.8, 0.5);
  switch (a.gait) {
    case 'swim': case 'float': case 'flap': noise(); a.eye = 1; { const x = a.x; a.dir = back > x ? 1 : -1; await s.tween(1.25, (k) => { a.x = x + (back - x) * k; a.y = y + 0.55 * S(k * PI) + (a.def.hover ? 0 : 0.10 * k); }); } break;
    case 'hop': for (let i = 0; i < 2; i++) { noise(); await s.hop(a, a.x + (back - a.x) * 0.5, y, 0.6, 0.32); } break;
    case 'stomp': noise(); await s.walk(a, back, { speed: 0.9 }); break;
    default: noise(); a.eye = 1; await s.wait(0.3); a.dir = -a.dir; await s.wait(0.4); a.dir = -a.dir; noise(); await s.wait(0.3);
  }
}
/** Three bites, on the stage and in the sky. */
async function biteMoon(s: Show, a: Cut | null, m: Cut): Promise<void> {
  s.wake(m); m.eye = 1; m.look(0, -0.3); s.crowd('lean');
  if (a) { a.look(0.6, 1); await reach(s, a, m, { k: 0.12, extra: 0 }); a.dir = m.x >= a.x ? 1 : -1; }
  for (let i = 1; i <= 3; i++) {
    if (a) {
      a.jaw = 1.5; a.sq = -0.12; await s.wait(0.16);
      const up = Math.max(0.35, (m.y + 0.35 * m.size) - (s.spot(a, 'mouth').y - a.y));
      a.sq = 0.16; const y = a.y; await s.tween(0.17, (k) => { a.y = y + (up - y) * k; }, ease.out);
      a.jaw = 0; s.sfx('thud', { at: a, gain: 0.6, pitch: 7 }); s.sfx('pon', { at: a, pitch: -i * 2 });
      s.bite(m, i); m.eye = 1.35; m.scared = i > 1 ? 1 : 0; m.knock(0.4);
      await s.tween(0.18, (k) => { a.y = up + (y - up) * k; }, ease.in); a.sq = -0.14; a.bump(-0.4); await s.wait(0.15); a.sq = 0;
    } else { await s.wait(0.3); s.bite(m, i); s.sfx('pon', { at: m, pitch: -i * 2 }); m.eye = 1.3; }
    if (i === 1) { await s.wait(0.12); s.crowd('gasp'); }
    await s.wait(i === 3 ? 0.05 : 0.26);
  }
  m.hide(); s.crowd('hush');
  if (!a) { await s.wait(1.4); return; }
  await s.wait(0.55);
  a.look(0, 0); a.eye = 1.2; s.wardrobe.wear(a, 'tsuki'); s.eater = a; a.bump(0.5); s.sfx('light', { at: a, gain: 0.5 });
  await s.wait(0.5); a.look(0, -1); await s.wait(0.6); a.look(0, 0);
  a.bump(0.9); a.jaw = 0.5; s.sfx('boing', { at: a, gain: 0.35, pitch: 9 }); await s.wait(0.12); a.jaw = 0; await s.wait(0.5);
}
/** It cannot do it any more. */
async function cannot(s: Show, a: Cut, o: Cut): Promise<void> {
  await reach(s, a, o, { k: 0.40 }); o.eye = 1.3; o.scared = 1; a.jaw = 1.65; a.lean = -0.14; a.sq = 0.14; s.sfx('open', { at: a, gain: 0.6 });
  await s.wait(0.9); a.look(0.4, 0.3); await s.wait(0.5);
  a.jaw = 0; a.lean = 0; a.sq = 0; o.scared = 0; await s.wait(0.25); a.lean = 0.22; a.joy = 1; o.eye = 1; s.emote('heart', a, { n: 2 }); s.sfx('chime', { at: a, gain: 0.4 }); s.crowd('aww');
  await s.wait(1.1);
}
/** Nothing is named, so there is a table. */
async function dinner(s: Show, A: readonly Cut[]): Promise<void> {
  s.lay(LANE.middle);
  const seat = [-1.55, 1.55, -3.1, 3.1];
  await Promise.all(A.map((a, i) => s.walk(a, seat[i % 4], { speed: 1.3 })));
  await Promise.all(A.map(async (a, i) => { a.dir = seat[i % 4] < 0 ? 1 : -1; if (i < 2) { a.z = LANE.middle - 0.02; await s.hop(a, seat[i], a.def.hover ? a.def.hover + 0.35 : 0.5, 0.35, 0.3); } }));
  const two = A.length === 2 ? new Set(A.map((a) => s.id(a))) : null, story = !!two && two.has('neko') && two.has('sakana'), shy = story && !s.loves;
  if (shy) { const cat = A.find((a) => s.id(a) === 'neko')!, fish = A.find((a) => s.id(a) === 'sakana')!; cat.look(1, 0); cat.eye = 1.3; fish.scared = 1; await s.wait(0.35); void s.slide(fish, fish.x + Math.sign(fish.x) * 0.7, fish.y, 0.35); s.sfx('step', { at: fish, on: 'wood' }); await s.wait(0.6); }
  s.sfx('clap', { gain: 0.4, pitch: 5 });                                       // hands together before the first bite
  for (const a of A) a.lean = 0.16; await s.wait(0.32); for (const a of A) a.lean = 0;
  for (let r = 0; r < Math.min(3, A.length === 1 ? 2 : A.length); r++) {
    const a = A[r % A.length]; a.jaw = 1.2; await s.wait(0.12); await s.bun(a); a.jaw = 0; a.puff = 0.3; s.sfx('pon', { at: a, pitch: 2 + r * 2, gain: 0.7 }); await s.wait(0.18); a.puff = 0; if (!shy || s.id(a) !== 'neko') a.joy = 1; await s.wait(0.14);
  }
  if (!shy) { for (const a of A) { a.joy = 1; s.emote('heart', a, { n: 1 }); } s.crowd('aww'); } else s.crowd('none');
  await s.wait(0.9);
}

// ───────────────────────────────────────────────────────────────── みる: a long look
const miru: Act = async (s, p) => {
  if (!p.agents.length) {
    if (!p.objects.length) { s.crowd('lean'); await s.wait(1.8); return; }
    const [, O] = await gather(s, [], p.objects); const o = O[0];
    if (s.id(o) === 'tsuki') { s.crowd('moon'); s.wake(o); await s.wait(3.2); return; }
    s.crowd('lean'); s.wake(o); o.look(0, 0); o.eye = 1.1; await s.wait(0.9); await trait(s, o).posed(s, o); await s.wait(0.3); return;
  }
  const [A, O] = await gather(s, p.agents, p.objects);
  for (const a of A) { s.wake(a); if (s.id(a) === 'tsuki') s.sfx('rin', { at: a, gain: 0.5 }); }
  if (!O.length) { for (const a of A) { a.look(0, 0); a.eye = 1.3; } await s.wait(0.7); for (const a of A) { a.size *= 1.12; a.look(0, -0.4); } s.crowd('lean'); await s.wait(1.0); for (const a of A) a.eye = 1; await s.wait(0.3); return; }
  const o = O[0]; for (const q of O) { s.wake(q); q.eye = 1; }
  for (const a of A) { a.faceTo(o.x); const dy = (o.y + o.def.h * 0.6) - (a.y + a.def.h * 0.7); a.look(1, Math.max(-1, Math.min(1, dy))); a.eye = 1.25; a.lean = 0.12; }
  s.gaze(A[0], o, true); s.sfx('sniff', { at: A[0], gain: 0.4 });
  await s.wait(0.75);
  for (const q of O) q.faceTo(A[0].x);
  await s.wait(0.25);
  await Promise.all(O.map((q) => trait(s, q).posed(s, q)));
  s.gaze(A[0], o, false); s.crowd('laugh', 0.4);
  for (const a of A) { a.lean = 0; a.eye = 1; if (s.id(o) !== 'neko' || s.id(a) !== 'sakana') a.joy = 1; }
  await s.wait(0.45);
};

// ───────────────────────────────────────────────────────────────── おいかける: once round, through the front row
const oikakeru: Act = async (s, p) => {
  const [A, O] = await gather(s, p.agents, p.objects), run = [...O, ...A]; for (const c of run) s.wake(c);
  if (!run.length) { s.crowd('dance', 0.4); await s.wait(1.6); return; }
  for (const a of A) { a.faceTo(O[0]?.x ?? 9); a.lean = 0.2; }
  for (const o of O) { o.eye = 1.35; o.look(-1, 0); if (O[0] && A[0] && o.def.mass > A[0].def.mass) { o.scared = 1; s.emote('drop', o, { n: 2, g: 4 }); } }
  await s.wait(0.35);
  // the slower one sets the pace, so nobody is ever caught
  const v = Math.max(6.2, Math.min(7.6, Math.max(...run.map((c) => c.def.speed)) * 3.1)), hunted = O.length > 0, dir = hunted && A[0] && A[0].x > O[0].x ? -1 : 1, x0 = run.map((c) => c.x), z0 = run.map((c) => c.z), y0 = run.map((c) => c.y), E = WING + 0.8, lag = 2.3;
  if (!A.length) for (const o of O) o.look(-1, 0.2);
  // where a runner is after u metres: out at one side, back in front of the audience, in again at the other side
  const L1 = (i: number) => E - dir * x0[i], L2 = 2 * E, end = (i: number) => (i < O.length ? 1.6 : -1.6) * dir + (i % 2) * 0.5, L3 = (i: number) => E + dir * end(i), total = (i: number) => L1(i) + L2 + L3(i);
  s.crowd('duck'); let front = false;
  const T = Math.max(...run.map((_, i) => total(i) / v)) + (hunted ? 0 : 0);
  await s.tween(T, (k) => {
    run.forEach((c, i) => {
      const u = Math.min(total(i), k * T * v); let x: number, f = 0;
      if (u < L1(i)) x = x0[i] + dir * u; else if (u < L1(i) + L2) { f = 1; x = dir * (E - (u - L1(i))); } else x = -dir * E + dir * (u - L1(i) - L2);
      if (f && !front) { front = true; s.sfx('whoosh', { gain: 0.5 }); }
      c.dir = f ? -dir : dir; c.x = x; c.z = f ? 3.1 + i * 0.3 : z0[i]; c.y = f ? y0[i] - 1.72 : y0[i];
      if (c.vx * dir * (f ? -1 : 1) < 0) c.vx = -c.vx;
    });
  }, ease.linear);
  void lag;
  for (const a of A) { a.lean = 0; a.jaw = 0.6; a.sq = -0.06; }
  for (const o of O) { o.scared = 0; o.eye = 1; o.faceTo(A[0]?.x ?? 0); if (o.def.mass <= (A[0]?.def.mass ?? 9)) { o.joy = 1; say(s, o, 0.7); await s.hop(o, o.x, o.y, 0.3, 0.26); } }
  s.crowd('laugh', 0.8); await s.wait(0.5); for (const a of A) a.jaw = 0; await s.wait(0.2);
};

// ───────────────────────────────────────────────────────────────── あげる
const ageru: Act = async (s, p) => {
  const givers = p.agents.length ? p.agents : [YOU], [A, G] = await gather(s, givers, p.goal?.at ? [p.goal.at] : []), a = A[0], g = G[0];
  s.wake(a); if (g) s.wake(g);
  let gift: Cut | null = null;
  if (p.objects.length) { gift = s.role(p.objects[0]); s.wake(gift); if (gift === a) gift = null; }
  if (gift) {
    if (Math.abs(gift.x - a.x) > 0.6) await reach(s, a, gift, { speed: 1.5, k: 0.4 });
    s.sfx('leaf', { at: a }); const k = Math.min(1, 0.9 / Math.max(0.5, gift.def.h * 0.8)); gift.size *= k; s.mount(gift, a, 'hand'); gift.eye = gift.def.thing ? gift.eye : 1.2; gift.look(0, 0.6); await s.wait(0.25);
  }
  if (g) { await reach(s, a, g, { speed: 1.05, k: 0.5, extra: 0.25 }); g.faceTo(a.x); } else { await s.walk(a, 0, { speed: 1.2 }); a.dir = 1; a.look(0, -0.4); }
  a.lean = 0.4; s.sfx('ear', { at: a }); await s.wait(0.45);                     // the bow first
  if (gift) {
    s.dismount(gift); gift.spin = 0;
    if (g) { gift.z = g.z + 0.24; await s.slide(gift, g.x + (g.x > a.x ? -1 : 1) * 0.35, g.y + g.def.h * g.size * 0.30, 0.35); s.mount(gift, g, 'hand'); }
    else { await s.hop(gift, 0, -4.2, 1.6, 0.6); gift.hide(); s.crowd('clap'); }
  } else if (g) { s.emote('star', a, { n: 2 }); s.sfx('sparkle', { gain: 0.4 }); }
  a.lean = 0; await s.wait(0.2);
  if (g) { g.eye = 1.3; await s.wait(0.35); g.joy = 1; g.bump(0.6); s.emote('heart', g, { n: 2 }); say(s, g, 0.7); s.crowd('aww'); if (s.id(g) === 'anata') g.pose = (c) => { c.j.tieA.rz -= 1.1; c.j.tieB.rz -= 0.4; }; } else { a.joy = 1; }
  a.joy = 1; await s.wait(0.95);
};

// ───────────────────────────────────────────────────────────────── のる
const noru: Act = async (s, p) => {
  const riders = p.agents.length ? p.agents : [YOU], [A, G] = await gather(s, riders, p.goal?.at ? [p.goal.at] : []), h = G[0];
  for (const a of A) s.wake(a);
  if (!h) { // on what? On the edge of the picture, then
    const a = A[0]; a.look(0.4, 1); await s.wait(0.3); await s.hop(a, a.x, 2.9 - a.def.h * 0.35 * a.size, 1.0, 0.5); a.eye = 1.3; a.look(0, -1); s.crowd('lean'); await s.wait(0.7); s.sfx('ear', { at: a }); await s.wait(0.25); await s.slide(a, a.x, a.def.hover ?? 0, 0.24, ease.in); a.bump(-1.2); s.sfx('thud', { at: a }); s.crowd('laugh', 0.6); await s.wait(0.7); return;
  }
  const a = A[0]; s.wake(h); h.look(-1, 0.3);
  if (p.goal?.where === 'under') { await beneath(s, a, h); return; }
  if (p.goal?.where === 'in') { await inside(s, a, h, true); return; }
  await reach(s, a, h, { k: 0.5, extra: 0.2, speed: 1.2 });
  const top = s.spot(h, 'seat');
  await s.hop(a, top.x, top.y - 0.10 * a.size, 0.6, 0.42);
  if (a.def.mass * a.size ** 2 > h.def.mass * h.size ** 2 * 3.2) { // flat as paper
    s.sfx('pof', { at: h, pitch: -5 }); s.sfx('thud', { at: h }); s.out.shake?.(0.35); h.sq = -0.94; h.eye = 1.3; a.y = 0.05; s.puff(h.x, 0.1, h.z + 0.3, 6); s.crowd('gasp'); a.look(0, 0);
    await s.wait(0.85); a.look(0, -1); a.eye = 1.3; await s.wait(0.4); await s.hop(a, away(h, 2.2), a.def.hover ?? 0, 0.5, 0.36); await s.wait(0.2);
    h.lean = 0.3; h.sq = -0.6; s.sfx('page', { at: h }); await s.wait(0.25); h.sq = -0.2; h.lean = -0.1; s.sfx('page', { at: h }); await s.wait(0.22); h.sq = 0; h.lean = 0; h.bump(0.8); s.crowd('laugh'); await s.wait(0.55); return;
  }
  s.mount(a, h); a.dir = h.dir; a.look(1, 0); a.joy = 1; h.eye = 1.2; h.bump(-0.5); s.sfx('pof', { at: h, gain: 0.4 });
  await s.wait(0.3); h.eye = 1;
  for (const b of A.slice(1)) { b.faceTo(h.x); b.joy = 1; }
  await trait(s, h).ridden(s, h, a);
  await s.wait(0.35);
};
async function beneath(s: Show, a: Cut, h: Cut): Promise<void> {
  await reach(s, a, h, { k: 0.4 }); s.sfx('leaf', { at: a }); a.z = h.z - 0.2; void s.slide(h, h.x, h.y + a.def.h * a.size * 0.8, 0.5); await s.walk(a, h.x, { speed: 1.2 }); a.look(0, 1); a.sq = -0.12; a.eye = 1.2; s.sfx('thud', { at: h, gain: 0.5 }); await s.wait(0.5); a.scared = 1; s.emote('drop', a, { n: 2, g: 4 }); await s.wait(0.9);
}

// ───────────────────────────────────────────────────────────────── かくれる, はいる
const kakureru: Act = async (s, p) => {
  const who = p.agents.length ? p.agents : [YOU], [A, G] = await gather(s, who, p.goal?.at ? [p.goal.at] : []), a = A[0], h = G[0]; for (const c of A) s.wake(c);
  a.look(1, 0); a.eye = 1.25; await s.wait(0.2); a.dir = -a.dir; await s.wait(0.25);         // is anybody looking?
  s.sfx('foxstep', { at: a });
  const t = trait(s, a), tell = t.tell;
  if (!h) { // behind the edge of the stage
    const w = a.x < 0 ? -1 : 1; await s.walk(a, w * 5.6, { speed: 1.6 }); await s.wait(0.6); s.crowd('lean'); await s.walk(a, w * 4.9, { speed: 0.5 }); a.dir = -w; a.eye = 1.2; await s.wait(0.6); await s.walk(a, w * 5.7, { speed: 2 }); s.crowd('laugh', 0.5); await s.wait(0.5); return;
  }
  if (p.goal?.where === 'on') { await s.hop(a, s.spot(h, 'seat').x, s.spot(h, 'seat').y, 0.6, 0.4); s.mount(a, h); a.sq = -0.35; a.eye = 0.05; await s.wait(1.1); a.eye = 1; s.crowd('laugh', 0.6); await s.wait(0.6); return; }
  await reach(s, a, h, { k: 0.45, speed: 1.35 });
  if (tell === 'nose' && a.def.mass > h.def.mass * 1.6) { // the bear holds the box before its nose. Everything else is still there
    const n = s.spot(a, 'mouth'), k = Math.min(1, 0.8 / h.def.w); h.size *= k; h.z = a.z + 0.4; await s.slide(h, n.x, n.y - h.def.h * h.size * 0.3, 0.4); a.eye = 0.05; s.crowd('lean'); await s.wait(1.2); a.eye = 1.2; s.crowd('laugh'); await s.wait(0.6); return;
  }
  const box = s.id(h) === 'hako' || s.id(h) === 'ie';
  if (box) { h.pose = (c) => { if (c.j.lid) c.j.lid.rz += 0.9; if (c.j.door) c.j.door.sx *= 0.25; }; s.sfx('clap', { at: h, gain: 0.4 }); await s.wait(0.18); }
  // down behind it: what is taller than the hiding place looks out over the edge
  const over = tell === 'top' ? 0.22 : tell === 'side' ? 0.05 : -0.1, sink = h.y + h.def.h * h.size * 0.92 + over - a.def.h * a.size, x = h.x + (tell === 'side' ? -a.dir * 0 : 0);
  await s.hop(a, x, Math.min(a.def.hover ?? 0, sink) + 0.05, 0.9, 0.42); a.z = s.id(h) === 'hako' ? h.z : h.z - 0.32;
  await s.slide(a, x, Math.min(a.def.hover ?? 0, sink), 0.16);
  if (box) { h.pose = tell === 'top' && s.id(h) === 'hako' ? (c) => { c.j.lid.rz += 0.16; } : null; s.sfx('clap', { at: h, gain: 0.5 }); }
  a.look(0, 0); a.eye = 0.6; await s.wait(0.45); s.crowd('lean');
  if (tell === 'air') { s.sfx('bubble', { at: h }); for (let i = 0; i < 3; i++) { s.emote(s.id(a) === 'tori' ? 'crumb' : 'bubble', h, { vy: 0.8, d: 0.9, s: 0.6 + i * 0.2 }); await s.wait(0.3); } }
  else if (tell === 'sound') { say(s, a, 0.5); h.bump(0.4); await s.wait(0.6); say(s, a, 0.5); h.bump(0.4); await s.wait(0.4); }
  else if (tell === 'light') { s.emote('star', h, { n: 3, vy: 0.3, d: 1.2 }); await s.wait(1.0); }
  else if (tell === 'none') { await s.wait(1.5); }                               // nothing. That is the joke
  else { await s.wait(0.4); h.bump(0.25); await s.wait(0.6); }
  s.crowd('laugh', 0.6); await s.wait(0.45);
};
const hairu: Act = async (s, p) => {
  const who = p.agents.length ? p.agents : [YOU], [A, G] = await gather(s, who, p.goal?.at ? [p.goal.at] : []), h = G[0]; for (const c of A) s.wake(c);
  if (!h) { for (const a of A) { const w = a.x < 0 ? -1 : 1; await s.walk(a, w * (WING - 0.2), { speed: 1.2 }); a.hide(); } s.sfx('clap', { gain: 0.5 }); await s.wait(0.9); return; }
  if (p.goal?.where === 'under') { await beneath(s, A[0], h); return; }
  if (p.goal?.where === 'on') { await noru(s, p); return; }
  for (let i = 0; i < Math.min(2, A.length); i++) await inside(s, A[i], h, false);
};
/** Into something, each in its own way: boxes, houses, books, rivers, the moon, and very polite bears. */
async function inside(s: Show, a: Cut, h: Cut, brief: boolean): Promise<void> {
  const id = s.id(h);
  await reach(s, a, h, { k: 0.5, speed: 1.25 });
  if (id === 'hako') {
    h.pose = (c) => { c.j.lid.rz += 1.15; }; s.sfx('clap', { at: h, gain: 0.4 }); a.look(1, -0.6); await s.wait(0.2);
    const k = Math.min(1, 1.15 / (a.def.w * a.size)); a.size *= k; await s.hop(a, h.x, 0.62, 1.1, 0.45); a.z = h.z; a.sq = -0.1; await s.slide(a, h.x, Math.max(-0.55, 1.02 - a.def.h * a.size * 0.50), 0.16);
    if (!brief) { a.dir = -a.dir; await s.wait(0.28); a.dir = -a.dir; await s.wait(0.28); } a.sq = -0.16; a.eye = 0.4; a.joy = 1; h.bump(-0.4); s.sfx('pof', { at: h, gain: 0.5 }); s.crowd('aww'); await s.wait(1.0); return;
  }
  if (id === 'ie' || id === 'yama') {
    if (h.j.door) { h.pose = (c) => { c.j.door.sx *= 0.12; }; s.sfx('gate', { at: h, gain: 0.4, pitch: 6 }); await s.wait(0.25); }
    const x = h.x + (h.j.door ? -0.29 * h.dir : 0.1), k = Math.min(0.62, 0.8 / (a.def.h * a.size)); a.z = h.z + 0.10; a.size *= k; await s.walk(a, x, { speed: 1.1 }); a.size *= 0.7; await s.wait(0.12); a.hide(); h.pose = h.j.window ? (c) => { c.j.window.sx *= 1 + 0.06 * S(c.t * 9); c.j.window.sy *= 1 + 0.06 * S(c.t * 9); } : null; s.sfx('clap', { at: h, gain: 0.6 });
    await s.wait(0.3); s.sfx('light', { at: h }); s.emote('star', h, { spot: 'belly', n: 2, vy: 0.3 }); h.bump(0.3); await s.wait(0.5); say(s, a, 0.4); h.bump(0.3); await s.wait(0.7); return;
  }
  if (id === 'kawa' || id === 'fune') { const y = id === 'kawa' ? -a.def.h * 0.55 * a.size : 0.34; await s.hop(a, h.x + 0.1, y, 1.0, 0.45); a.z = h.z + 0.07; s.sfx('splash', { at: h }); s.emote('drop', h, { n: 4, g: 6, vy: 2.4, spot: 'seat' }); h.bump(-0.6); await s.wait(0.35); a.joy = 1; if (id === 'kawa') { const x = a.x; await s.tween(1.1, (k) => { a.x = x + S(k * PI * 2) * 0.5; a.y = y + S(k * PI * 4) * 0.08; }); } else await s.walk(h, away(h, 1.4)).then(() => { /* off they go */ }); await s.wait(0.2); return; }
  if (id === 'hon' || id === 'tsuki') { // into the picture
    a.look(1, 0.2); await s.wait(0.15); const k = 0.42 / Math.max(0.6, a.def.h); const f = s.spot(h, 'face'); await s.hop(a, f.x, f.y, 0.7, 0.4); a.size *= k; a.z = h.z + 0.14; a.y = f.y - a.def.h * a.size * 0.5; a.carried = true; s.sfx(id === 'hon' ? 'page' : 'rin', { at: h }); s.puff(f.x, f.y, h.z + 0.4, 4, 0.7); h.eye = 0; await s.wait(0.5); a.joy = 1; a.bump(0.5); await s.wait(0.9); return;
  }
  // somebody living: a polite mouth
  s.wake(h); h.faceTo(a.x); h.eye = 1.3; await s.wait(0.25); h.jaw = 1.7; h.lean = 0.06; h.sq = 0.08; await s.wait(0.3); a.lean = 0.3; await s.wait(0.25); a.lean = 0; await s.swallow(h, a, 0.4); h.jaw = 0; h.puff = Math.min(1, 0.35 + a.def.mass * 0.3); s.sfx('pon', { at: h, pitch: -4 }); await s.wait(0.5); h.look(0, -1); say(s, a, 0.4); h.bump(0.5); await s.wait(0.6); h.look(0, 0); s.crowd('laugh', 0.6); await s.wait(0.4);
}

// ───────────────────────────────────────────────────────────────── おどる
const odoru: Act = async (s, p) => {
  const [A, M] = await gather(s, p.agents, p.mates), all = [...A, ...M];
  if (!all.length) { s.crowd('dance', 1); for (const c of s.cuts.values()) if (c.visible) { s.wake(c); all.push(c); } }
  else s.crowd('dance', 0.35);
  for (const c of all) { s.wake(c); c.eye = 1; }
  if (all.length > 1) await Promise.all(all.map((c, i) => s.walk(c, all.length === 2 ? (i ? 1.05 : -1.05) : -2.6 + (5.2 * i) / Math.max(1, all.length - 1), { speed: 1.6 })));
  all.forEach((c, i) => { c.faceTo(all.length > 1 ? 0 : 9); void i; });
  s.sfx('drum', { gain: 0.6 });
  const ghost = all.find((c) => s.id(c) === 'obake'), mate = all.find((c) => c !== ghost), x0 = ghost?.x ?? 0, x1 = mate?.x ?? 0; let b0 = -1;
  await s.tween(3.4, (k) => {
    const b = k * 7; if (Math.floor(b) !== b0) { b0 = Math.floor(b); s.sfx(b0 & 1 ? 'clap' : 'drum', { gain: 0.45 }); if (b0 % 2 === 0) s.emote('note', all[b0 % all.length] ?? s.table, { n: 1 }); if (all.some((c) => s.id(c) === 'kuma' || s.id(c) === 'yama')) s.out.shake?.(0.18); }
    all.forEach((c, i) => { const q = b + (i & 1 ? 0.5 : 0); c.pose = (d) => { TRAITS[s.id(d)].dance(d, q); }; });
    if (ghost && mate) { ghost.x = x0 + (x1 - x0) * 1.6 * (0.5 - 0.5 * Math.cos(k * PI * 4)); }          // it keeps falling through its partner
    else if (all.length === 2) { const q = Math.floor(k * 3.99) & 1; all[0].x += ((q ? 1.05 : -1.05) - all[0].x) * 0.08; all[1].x += ((q ? -1.05 : 1.05) - all[1].x) * 0.08; }
  }, ease.linear);
  for (const c of all) { c.pose = null; c.lift = 0; c.spin = 0; c.lean = 0; c.dir = 1; c.joy = 1; c.sq = 0; }
  s.crowd('clap', 0.6); await s.wait(0.6);
};

// ───────────────────────────────────────────────────────────────── ねる
const neru: Act = async (s, p) => {
  const [A, M] = await gather(s, p.agents, p.mates), all = [...A, ...M];
  if (!all.length) { s.crowd('yawn', 1); await s.wait(3); return; }
  for (const c of all) s.wake(c);
  if (all.length > 1) await Promise.all(all.map((c, i) => s.walk(c, i ? 0.75 + (i - 1) * 1.5 : -0.75, { speed: 1.1 })));
  for (const c of all) { c.jaw = 0.8; c.sq = 0.1; c.eye = 0.4; s.sfx('breathe', { at: c }); } await s.wait(0.42);
  const night = s.out.night?.() ?? true, snow = s.out.snow?.() ?? false;
  const can = all.map((c) => { const h = trait(s, c).sleeps; return h === 'snow' ? snow : h === 'night' ? night : !night; });
  for (const c of all) { c.jaw = 0; c.sq = -0.26; c.asleep = true; c.lean = 0.05; s.sfx('pof', { at: c, gain: 0.3 }); }
  if (all.some((c) => s.id(c) === 'tsuki')) s.crowd('yawn', 0.7);
  await s.wait(0.3);
  for (let r = 0; r < 2; r++) { s.sfx('snore', { at: all[0], gain: 0.45 }); for (const c of all) s.emote('bubble', c, { spot: 'mouth', vy: 0.12, d: 0.95, s: 1.1 }); await s.wait(0.75); }
  if (can.every(Boolean)) { await s.wait(0.5); return; }
  // the wrong hour: one eye, two eyes, and up
  all.forEach((c, i) => { if (can[i]) return; c.asleep = false; c.eye = 1.35; c.look(0, 0); });
  await s.wait(0.65); all.forEach((c, i) => { if (can[i]) return; c.dir = -c.dir; c.eye = 0.05; }); await s.wait(0.4); all.forEach((c, i) => { if (can[i]) return; c.eye = 1.4; c.sq = 0.08; c.bump(0.7); say(s, c, 0.6); }); s.crowd('laugh', 0.6); await s.wait(0.6);
};

// ───────────────────────────────────────────────────────────────── よむ, かく
const yomu: Act = async (s, p) => {
  const who = p.agents.length ? p.agents : [YOU], [A, O] = await gather(s, who, p.objects.length ? p.objects : [{ id: 'hon', n: 0, size: 1 }]), a = A[0], o = O[0]; for (const c of A) s.wake(c);
  await reach(s, a, o, { k: 0.45 }); s.wardrobe.wear(a, 'hon'); s.sfx('ding', { at: a, gain: 0.4 }); a.bump(0.3); await s.wait(0.3);
  if (s.id(o) === 'hon') { a.look(1, -0.4); a.lean = 0.16; for (let i = 0; i < 3; i++) { o.pose = (c) => { c.j.pageR.sx *= Math.cos((c.t * 7) % PI); }; s.sfx('page', { at: o }); if (a.j.tail1) a.knock(0.15); await s.wait(0.42); o.pose = null; await s.wait(0.22); } a.joy = 1; s.emote('note', a, { n: 1 }); await s.wait(0.5); return; }
  // reading somebody: from top to bottom, from the front and from the back, and once upside down
  s.wake(o); o.eye = 1.25; a.lean = 0.2; await s.tween(0.8, (k) => { a.look(1, 1 - 2 * k); }); s.sfx('page', { at: o }); o.dir = -o.dir; await s.wait(0.45); s.sfx('page', { at: o });
  const y = o.y; await s.tween(0.4, (k) => { o.spin = PI * k; o.y = y + o.def.h * o.size * k; }); o.eye = 1.35; a.look(1, 0.3); await s.wait(0.65); s.crowd('laugh', 0.7); await s.tween(0.35, (k) => { o.spin = PI * (1 - k); o.y = y + o.def.h * o.size * (1 - k); }); o.spin = 0; a.lean = 0; a.bump(0.3); await s.wait(0.4);
};
const kaku: Act = async (s, p) => {
  const who = p.agents.length ? p.agents : [YOU], [A] = await gather(s, who, []), a = A[0]; for (const c of A) s.wake(c);
  const what = p.objects[0] ?? { id: s.id(a), n: 0 as const, size: 1 }, sat = p.objects.length ? s.role(what) : null;
  if (sat) { s.wake(sat); if (sat.x === 0 || Math.abs(sat.x) > 5) await s.bring(what, 2.4); sat.faceTo(a.x); sat.sq = 0.08; }
  await s.walk(a, sat && sat.x < 0 ? 2.6 : -2.7, { speed: 1.4 }); a.dir = a.x < 0 ? 1 : -1; a.look(1, 0.6);
  s.sfx('brushdown', { at: a }); a.pose = (c) => { c.lean = 0.12 + S(c.t * 11) * 0.10; if (c.j.armR) c.j.armR.rz += 1.6 + S(c.t * 11) * 0.3; if (c.j.legA) c.j.legA.rz += 1.1 + S(c.t * 11) * 0.3; };
  await s.sketch(what.id, 0.2, 1.5); a.pose = null; a.lean = 0; s.sfx('brushup', { at: a }); await s.wait(0.3);
  a.joy = 1; if (sat) { sat.dir = sat.x < 0.2 ? 1 : -1; sat.eye = 1.3; sat.sq = 0; await s.wait(0.5); sat.joy = 1; } s.crowd('clap', 0.6); await s.wait(0.55);
};

// ───────────────────────────────────────────────────────────────── いる, ある
const exists: Act = async (s, p) => {
  const iru = p.verb === 'iru', here = p.goal?.at, [A, G] = await gather(s, p.agents, here ? [here] : []), a = A[0], h = G[0];
  const life = async (c: Cut): Promise<void> => {
    if (iru) { if (c.def.thing) { c.eye = 0; await s.wait(0.55); c.eye = 1.3; s.sfx('ear', { at: c, pitch: 3 }); c.bump(0.35); await s.wait(0.5); c.look(-0.8, 0); await s.wait(0.32); c.look(0.8, 0); await s.wait(0.32); c.look(0, 0); s.crowd('lean'); } else { c.look(0, 0); c.eye = 1.15; say(s, c, 0.7); c.bump(0.4); await s.wait(0.6); c.joy = 1; } }
    else if (alive(c)) { c.eye = 1.1; await s.wait(0.25); c.stiff = 1; c.eye = 0.95; s.sfx('thud', { at: c, pitch: 8, gain: 0.5 }); c.sq = 0; await s.wait(0.35); s.wardrobe.give(c, 'tag'); s.sfx('pon', { at: c, pitch: 6 }); s.crowd('laugh', 0.6); await s.wait(1.0); }
    else { c.eye = 0; await s.wait(0.5); s.emote('star', c, { n: 1 }); s.sfx('ding', { at: c, gain: 0.5 }); await s.wait(0.8); }
  };
  if (!a) { if (h) { s.wake(h, false); h.bump(0.3); s.sfx('sniff', { at: h }); await s.wait(0.6); h.knock(0.3); s.crowd('lean'); await s.wait(0.7); if (h.j.lid) { h.pose = (c) => { c.j.lid.rz += 0.25; }; s.sfx('clap', { at: h, gain: 0.3 }); await s.wait(0.5); h.pose = null; } await s.wait(0.5); } else { s.crowd('lean', 1); await s.wait(1.9); } return; }
  if (p.mates.length) { const M = await Promise.all(p.mates.map((m) => s.bring(m, a.x + 1.4))); for (const m of M) { s.wake(m); await reach(s, m, a, { k: 0.42 }); m.lean = 0.14; m.joy = 1; } a.faceTo(M[0].x); a.lean = 0.14; a.joy = 1; s.emote('heart', a, { n: 1 }); await s.wait(1.1); return; }
  if (!h) { await Promise.all(A.map((c) => s.walk(c, A.length > 1 ? c.x * 0.6 : c.x * 0.3, { speed: 0.9 }))); for (const c of A) { c.dir = 1; } await Promise.all(A.map(life)); await s.wait(0.5); return; }
  const w = p.goal!.where; s.wake(h, false);
  if (w === 'on' || w === 'to') { const above = s.id(a) === 'tsuki'; const t = s.spot(h, above ? 'crown' : 'seat'); if (above) await s.slide(a, t.x, t.y + 0.35, 0.8); else { await reach(s, a, h, { k: 0.5 }); await s.hop(a, t.x, t.y - 0.1 * a.size, 0.6, 0.4); s.mount(a, h); h.bump(-0.4); if (a.def.mass > h.def.mass * 2.4) h.sq = -0.4; } await life(a); await s.wait(0.35); return; }
  if (w === 'under') { await beneath(s, a, h); return; }
  // in: boxes open, living things open their mouths and show you
  if (alive(h)) {
    const k = 0.34 / Math.max(0.6, a.def.h) * (s.id(h) === 'kuma' || s.id(h) === 'kaeru' ? 1.4 : 1); const glow = s.id(a) === 'tsuki';
    if (a.visible && Math.abs(a.x - h.x) > 0.3) { h.faceTo(a.x); h.jaw = 1.5; await s.wait(0.2); await s.swallow(h, a, 0.25); h.jaw = 0; await s.wait(0.35); }
    h.dir = 1; h.look(0, 0); if (glow) { s.wardrobe.wear(h, 'tsuki'); if (!s.bites) { s.bites = 3; s.out.bites?.(3); } } await s.wait(0.3);
    h.jaw = 1.7; s.sfx('open', { at: h }); a.size = k; a.snapSize(); a.show(); a.eye = 1; a.joy = 0; a.z = h.z + 0.26; a.carried = true; a.pose = (c) => { const m = s.spot(h, 'mouth'); c.x = m.x; c.y = m.y - c.def.h * k * 0.55; };
    await s.wait(0.9); if (iru) { a.look(0, 0); a.bump(0.4); say(s, a, 0.4); } await s.wait(0.7); a.pose = null; a.hide(); h.jaw = 0; s.sfx('close', { at: h }); s.crowd('laugh', 0.5); await s.wait(0.5); return;
  }
  if (s.id(h) === 'hako' && s.id(a) === 'obake' && iru) { a.hide(); await s.wait(0.4); h.pose = (c) => { c.j.lid.rz += 0.5; }; s.sfx('gate', { at: h, gain: 0.3, pitch: 8 }); await s.wait(1.1); s.crowd('lean'); h.pose = null; s.sfx('clap', { at: h, gain: 0.6 }); await s.wait(0.9); return; }
  await inside(s, a, h, true); if (a.visible) await life(a); else await s.wait(0.3);
};

// ───────────────────────────────────────────────────────────────── すき
const suki: Act = async (s, p) => {
  if (!p.agents.length) { const [, O] = await gather(s, [], p.objects); if (!O.length) { s.crowd('aww'); await s.wait(1.6); return; } for (const o of O) { s.wake(o); o.look(0, 0); } s.crowd('aww', 1); for (let i = 0; i < 3; i++) { for (const o of O) s.emote('heart', o, { n: 1, dx: (i - 1) * 0.4 }); s.sfx('chime', { gain: 0.35, pitch: i * 2 }); await s.wait(0.4); } for (const o of O) o.joy = 1; await s.wait(0.6); return; }
  const [A, O] = await gather(s, p.agents, p.objects), a = A[0], o = O[0]; for (const c of [...A, ...O]) s.wake(c);
  if (s.id(a) === 'kitsune' && s.id(o) === 'anata') { await reach(s, a, o, { k: 0.5, extra: 0.35, speed: 0.7 }); o.faceTo(a.x); await s.wait(0.5); a.lean = 0.5; s.crowd('hush'); await s.wait(1.1); o.lean = 0.45; await s.wait(1.2); a.lean = 0; o.lean = 0; await s.wait(0.6); return; }
  a.look(1, 0); await s.wait(0.25); await reach(s, a, o, { k: 0.40, extra: 0.02, speed: 0.75 });
  a.lean = 0.26; a.joy = 1; s.emote('heart', a, { n: 1 }); s.sfx('chime', { at: a, gain: 0.45 }); await s.wait(0.7);
  o.faceTo(a.x); o.eye = 1.3; await s.wait(0.45);
  if (s.id(o) === 'sakana' && s.id(a) === 'neko' && !s.loves) { o.dir = -o.dir; o.look(1, 0); s.emote('drop', o, { n: 1, g: 3 }); s.crowd('laugh', 0.6); await s.wait(0.9); return; }  // it looks at the exit
  o.look(0, -0.3); await s.wait(0.35); o.joy = 1; o.lean = 0.14; s.emote('heart', o, { n: 2 }); s.sfx('chime', { at: o, gain: 0.45, pitch: 4 }); s.crowd('aww'); await s.wait(0.9);
};

// ───────────────────────────────────────────────────────────────── おおきい, ちいさい, です
const size = (big: boolean): Act => async (s, p) => {
  const [A] = await gather(s, p.agents, []); if (!A.length) { s.crowd('gasp'); s.out.shake?.(0.2); await s.wait(1.6); return; }
  for (const a of A) s.wake(a); await s.wait(0.25); s.sfx(big ? 'grow' : 'boing', { at: A[0], pitch: big ? -4 : 7 });
  for (let i = 0; i < 3; i++) { for (const a of A) { a.size *= big ? 1.2 : 0.74; a.bump(big ? 0.5 : -0.4); } s.sfx('pon', { at: A[0], pitch: big ? -i * 3 : 3 + i * 3, gain: 0.6 }); await s.wait(0.3); }
  for (const a of A) { a.eye = 1.3; a.look(0, big ? -1 : 1); } if (big) s.out.shake?.(0.2); await s.wait(0.6); for (const a of A) { a.look(0, 0); say(s, a, 0.8); } s.crowd(big ? 'gasp' : 'aww', 0.7); await s.wait(0.7);
};
const is: Act = async (s, p) => {
  const what = p.goal?.at, [A] = await gather(s, p.agents, []); if (!what) { await s.wait(0.6); return; }
  if (!A.length) { const c = await s.bring(what, 0); s.wake(c); await s.walk(c, 0); c.dir = 1; c.look(0, 0); s.puff(c.x, c.def.h * 0.5); s.sfx('pof', { at: c }); c.bump(0.8); c.joy = 1; s.crowd('clap', 0.6); await s.wait(1.4); return; }
  const real = s.make(what.id, what.n); if (real.visible && !A.includes(real)) await s.leave(real);
  for (const a of A) { s.wake(a); a.dir = -a.dir; await s.wait(0.3); if (s.id(a) !== what.id) s.grow(a, what.id); else s.puff(a.x, a.def.h * 0.5); await s.wait(0.25); a.dir = -a.dir; a.sq = 0.06; a.look(0, 0); a.joy = 1; await s.wait(0.35); if (s.id(a) !== what.id) { a.joy = 0; const v = TRAITS[what.id].voice; s.sfx(v.s, { at: a, ...(v.p !== undefined ? { pitch: v.p } : {}), ...(v.who ? { who: v.who } : {}) }); await proof(s, a, what.id, a.x > 0 ? -1 : 1); } else { a.joy = 0; a.eye = 0.5; await s.wait(0.6); } }
  s.crowd('laugh', 0.6); await s.wait(0.4);
};

export const ACTS: Readonly<Record<string, Act>> = { taberu, miru, oikakeru, ageru, noru, kakureru, hairu, odoru, neru, yomu, kaku, iru: exists, aru: exists, suki, ookii: size(true), chiisai: size(false), is };

// ───────────────────────────────────────────────────────────────── when the row is not a sentence
/** The engine has named the problem, the stage shows it. `who` = the word that is stuck, if it is somebody. */
export const SHRUGS: Readonly<Record<string, (s: Show, who: Cut | null) => Promise<void>>> = {
  async empty(s) { s.crowd('lean'); await s.wait(1.2); },
  async 'no-action'(s) { for (const c of s.cuts.values()) if (c.visible) { c.eye = 1.3; c.puff = 0.5; c.sq = 0.08; } s.crowd('hush'); await s.wait(1.6); for (const c of s.cuts.values()) if (c.visible) { c.puff = 0; c.sq = 0; c.eye = 1; } s.sfx('breathe'); s.crowd('what'); await s.wait(0.6); },
  async jobless(s, who) { if (who) { s.wake(who); who.look(-0.6, 0); await s.wait(0.4); who.look(0.6, 0); await s.wait(0.4); who.look(0, -1); who.lean = 0.08; who.eye = 0.6; } s.crowd('lean'); await s.wait(1.1); },
  async twice(s) { const l = [...s.cuts.values()].filter((c) => c.visible).slice(0, 2); for (const c of l) s.wake(c); if (l.length === 2) { await Promise.all(l.map((c, i) => s.walk(c, i ? 0.55 : -0.55, { speed: 1.5 }))); l[0].faceTo(9); l[1].faceTo(-9); s.sfx('thud', { gain: 0.6, pitch: 6 }); for (const c of l) { c.knock(-1); c.eye = 0.2; } s.emote('star', l[0], { n: 3 }); s.crowd('laugh', 0.7); } await s.wait(1.2); },
  async 'no-room'(s, who) { if (who) { s.wake(who); s.wardrobe.give(who, 'napkin'); who.look(1, 0); } await s.wait(0.9); s.crowd('what'); await s.wait(0.9); },
  async 'two-actions'(s) { for (const c of s.cuts.values()) if (c.visible) { s.wake(c); c.dir = -c.dir; } await s.wait(0.35); for (const c of s.cuts.values()) if (c.visible) c.dir = -c.dir; await s.wait(0.35); s.crowd('what'); await s.wait(0.9); },
};
/** Any other problem looks like nobody knowing what to do. */
export const shrugOf = (problem: string): ((s: Show, who: Cut | null) => Promise<void>) => SHRUGS[problem] ?? SHRUGS.jobless;
export type { Act };
