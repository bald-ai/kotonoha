/**
 * What the things of each place answer while it is not their turn, by their id (or the beginning of it: 'lamp:', or without its number: 'mile'). The words are in docs/acts/answers.md, the rules in
 * asleep.ts. A thing whose answer needs to know what only its scene knows says it itself: ctx.interact({ not: … }). That one wins.
 *
 * Read it like this: she has clicked it, she stands in front of it, and it does not do anything. What would a kind and slightly bored narrator say, if at all?
 */
import type { Interactable, Not, Why } from '../core/interact';
import type { Stage } from './stage';

export type Answers = Readonly<Record<string, Not | ((g: Stage, i: Interactable) => Not)>>;
/** She has something large in her arms. */
export const FULL: Why = { say: ['not.full1', 'not.full2', 'not.full3'], why: 'full' };
const full = (g: Stage): Not => (g.full?.() ? FULL : null);
/** The market, before the first lamps burn. */
const dark = (g: Stage): Not => (g.is('arch') ? null : { say: ['not.3-4.dark1', 'not.3-4.dark2'], why: 'dark' });
/** Not yet: two notes that go down. */
const later = (say: Why['say']): Why => ({ say, why: 'later' } as Why);

export const ANSWERS: Readonly<Record<string, Answers>> = {
  systems: { box: ['not.box1', 'not.box2'] },

  prologue: { window: 'not.p.window', door: 'not.p.door' },

  // ── Act I
  a1s1: {
    exit: later(['not.1-1.gate1', 'not.1-1.gate2']), koi: (g) => (g.ctx.named('川') ? null : 'not.1-1.river'), water: (g) => (g.ctx.named('川') ? null : 'not.1-1.river'),
    mile: (g) => (g.is('met') ? null : 'not.1-1.mile'),
    pine: 'not.1-1.pine',
  },
  a1s2: { exit: (g) => (g.is('met') ? null : later('not.1-2.door')), 'old.basin': 'not.1-2.basin', 'old.lamp': 'not.1-2.lamp', 'old.cup': 'not.1-2.cup', 'old.bowl': 'not.1-2.fire' }, // (they only sleep when the two have met)
  a1s3: {
    cedar: (g) => (g.is('rest') ? null : later('not.1-3.cedar')), hill: (g) => (g.is('rest') ? null : later('not.1-3.hill')), exit: later('not.1-3.up'), echo: later('not.1-3.echo'),
  },
  a1s4: { plough: (g) => (g.is('ploughed') ? 'not.1-4.plough' : null), 'look:': (g) => (g.is('family') ? 'not.1-4.look' : null) },
  a1s5: { bar: (g) => (g.is('turned') ? false : later('not.1-5.bar')) },

  // ── Act II
  a2s1: {
    crank: (g) => (g.is('up') ? 'not.2-1.crank2' : later('not.2-1.crank1')),
    post: 'not.2-1.posts', isle: (g) => (g.is('risen') ? false : g.is('eye') ? null : later('not.2-1.isle')), logs: (g) => (g.is('wani') ? false : later('not.2-1.logs')), 'way.up': later('not.2-1.up'), 'way.down': later('not.2-1.down'),
  },
  a2s4: {
    'gap:': (g) => (g.is('solved') ? 'not.2-4.gap2' : g.is('gate') ? null : later('not.2-4.gap1')), 'hen:': (g) => (g.is('gate') && !g.is('solved') ? later('not.2-4.hen') : null),
    way: later('not.2-4.way'), raft: later('not.2-4.way'), 'stone:': (g) => (g.is('gate') ? null : later('not.2-4.garden')), gama: (g) => (g.is('gate') ? null : later('not.2-4.garden')),
  },
  a2f: { light: later('not.2-f.tube'), 'drop:bucket': 'not.2-f.bucket' },
  a2s3: { exit: later('not.2-3.road'), ledge: false },

  // ── Act III
  a3s2: {
    'lamp:': full, plate: full, 'shop:': full, 'board:': full, keeper: full,
    switch1: (g) => (g.is('lower') ? 'not.3-2.switch' : null), switch2: (g) => (g.is('upper') ? 'not.3-2.switch' : later('not.3-2.switch2')), 'parcel:': (g) => (g.is('upper') ? 'not.3-2.parcel' : g.is('sled') ? full(g) : later('not.3-2.parcel0')), 'label:': (g) => (g.is('lower') ? 'not.3-2.parcel' : null),
  },
  a3s3: {
    taro: full, crank: (g) => (g.is('handle') ? null : later('not.3-3.crank')), lift: (g) => (g.is('heap') ? null : later('not.3-3.lift')), foot: (g) => (g.is('bark') ? null : { say: 'not.3-3.foot', why: 'asleep' }),
    'sock:': (g) => (g.full?.() ? 'not.3-3.sock' : null), body: (g) => (g.is('name') ? 'not.3-3.karel' : null),
    'for:tea': (g) => (g.full?.() ? null : g.is('mended') ? 'not.3-3.tea2' : 'not.3-3.tea1'), /* (the drawers: a3s3.play.ts) */
  },
  a3s4: {
    'chika:asks': full, crate: full, 'mix:': full, 'to:noel': full, switch: full, machine: full,
    brazier: (g) => dark(g) ?? 'not.3-4.fire', 'hot:fire': (g) => dark(g) ?? 'not.3-4.fire', 'hot:tree': (g) => (g.is('tree') ? 'not.3-4.tree2' : dark(g) ?? later('not.3-4.tree1')), 'hot:moka': false, 'hot:': false,
    'table:': (g) => dark(g) ?? (g.is('orders') ? 'not.3-4.table' : full(g)), stand: (g) => dark(g) ?? (g.is('orders') ? 'not.3-4.moka' : null), 'take:': (g) => dark(g) ?? (g.is('orders') ? 'not.3-4.moka' : null), 'tray:': false,
    socket: (g) => dark(g) ?? (g.is('to') ? null : later('not.3-4.socket')), 'lamp:': (g) => dark(g) ?? (g.is('star') ? full(g) : 'not.3-4.lamp'), 'slip:': (g) => dark(g) ?? 'not.3-4.slip',
    'stall:': (g) => dark(g) ?? (g.is('stalls') ? 'not.3-4.stall' : full(g)), 'stone:': (g) => dark(g) ?? (g.is('read') ? 'not.3-4.stones' : null), frame: (g) => dark(g) ?? (g.is('read') ? 'not.3-4.stones' : null), hut: dark,
    giveback: false, bag: false, 'ring:badge': false,
  },

  // ── Act IV
  a4s1: { persimmon: false, crystal: false, 'leaf:': false, 'far:': false, 'read:board': { say: 'not.4-1.board', stay: true } } /* (the bed, the vines and the way out: a4s1.play.ts) */,
  a4s2: { on: later('not.4-2.on') },
};
