// II-4 and II-F in other orders than their play files: wrong ways first, pictures before cuts, everything that is not on the way.
//   node test/play/a2s4-orders.mjs [name] [--reload]
import { player } from '../../tools/dry.mjs';
import { errors, reload } from '../../tools/player.mjs';
const ORDERS = {
  // every wrong gap at the gate, the greengrocer, then the right knots from the back to the front, a leaf nobody asked for, and the two leaves the other way round
  pictures: ['a2s4', `wait 4 | use sign:6 | use sign:9 | use sign:1 | walk 0.75,12.0 | wait 2 | use plum:5 | use plum:5 | use plum:3 | use plum:4 | use plum:6 | use plum:7 | use plum:9 | until fruit | wait 6 | walk -3,13 & | wait 2 & | use sign:4 | use sign:3 | until dressed | use gate | until hung
    | use gap:10 | use gap:6 | use gap:4 | use gap:2 | wait 2 | use stone:niwa & | hang 庭 ribbon/0 | wait 3 | use stone:wa & | hang 羽 ribbon/5 | wait 1 | use stone:two & | hang 二 ribbon/4 | until sung | wait 2 | ? use egg:1 | ? use egg:4 | until chased | until afloat | use raft | expect left`],
  // everything that comes out of the ground, one joke on top of the other, leaves where they do not belong, 口 + 鳥
  silly: ['a2s4', `wait 2 | use sign:4 | wait 1 | use sign:3 | until dressed | use gate | until hung | use gama | use gap:1 | use gap:3 | wait 4 | ? use croc | use gap:5 | use gap:7 | use gap:8 | use gap:9 | use gap:12 | wait 4 | use gap:2 | use gap:2 | use gap:6 | use gap:3 | wait 1 | ? use clay | use gap:4 | use gap:10 | wait 1 | use stone:two & | hang 二 ribbon/1 | wait 2 | use stone:tori & | hang 鳥 ribbon/8 | wait 3 | join 口 鳥 | wait 4
    | use stone:one & | hang 一 ribbon/6 | wait 2 | use stone:two & | hang 二 ribbon/4 | wait 2 | use stone:wa & | hang 羽 ribbon/5 | until sung | until chased | until afloat | use way:1 | expect left`],
  // straight to the word, nobody helps ひ (the river does it by itself), and she never throws anything
  patient: ['a2f', `wait 3 | until met | hang 花 tube/left | hang 火 tube/right | until pictures | use sound:4 | use sound:2 | use sound:0 | until wilted | wait 29 | until sounds | use light | until fired | until shown | until quiet | use spark | until lamps | use lights | expect left`],
  // a volcano, a cough, sparks; wrong sounds; the bucket; and then every leaf she has, one after the other, while the frogs sing
  clumsy: ['a2f', `until met | hang 山 tube/left | hang 木 tube/right | wait 2 | hang 火 tube/left | hang 山 tube/right | wait 4 | hang 火 tube/left | hang 花 tube/right | wait 6 | hang 火 tube/left | hang 火 tube/right | hang 花 tube/left | until pictures | use nagi | use frog:1 | walk -5.6,0.4 | walk -4.6,-3.4
    | use hole:1 | wait 1 | use sound:1 | use sound:3 | use sound:4 | use sound:1 | use sound:2 | use sound:3 | use sound:0 | until wilted | use drop:bucket | until sounds | use light | until fired | all sky | until shown | until quiet | hang 花 sky | use spark | until lamps | hang 火 sky | use lights | expect left`],
};
/** Verbs of this file. all sky: every leaf she has, in the order of her bag, one after the other. */
const more = { all: async (b, [to]) => { for (const l of (await b.st()).game.bag.map((x) => String(x).replace(/^\*/, ''))) if ([...l].length === 1) await b.do(`hang ${l} ${to}`); } };
const [name] = process.argv.slice(2).filter((x) => !x.startsWith('--')), again = process.argv.includes('--reload'), make = await player({}); let bad = 0;
for (const [k, [id, text]] of Object.entries(ORDERS)) {
  if (name && name !== k) continue;
  const b = await make(id, {}), t0 = Date.now(); b.from = id; let n = 0, now = '';
  try {
    await b.settle();
    for (let line of text.split('|').map((x) => x.trim())) {
      if (line.startsWith('?')) { line = line.slice(1).trim(); if (!(await b.st()).items.find((i) => i.id === line.split(' ')[1])?.active) continue; }
      const on = line.endsWith('&'); if (on) line = line.slice(0, -1).trim(); n++; now = line; const [verb, ...rest] = line.split(' '); await (more[verb] ? more[verb](b, rest) : b.do(line)); const e = errors(b); if (e.length) throw new Error(e[0]);
      if (again && !on && !/^(wait|until|expect)/.test(line)) await reload(b);
    }
    console.log(`${id} ${k}: ${n} steps, ${b.clicks} clicks${again ? ', reloaded after every step' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s. OK`);
  } catch (e) { bad++; console.error(`STUCK ${id} ${k}, step ${n} "${now}": ${e.message}`); }
  await b.close();
}
process.exit(bad ? 1 : 0);
