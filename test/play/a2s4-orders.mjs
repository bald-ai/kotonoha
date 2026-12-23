// II-4 and II-F in other orders than their play files: wrong ways first, pictures before cuts, everything that is not on the way.
//   node test/play/a2s4-orders.mjs [name] [--reload]
import { player } from '../../tools/dry.mjs';
import { errors, reload } from '../../tools/player.mjs';
const ORDERS = {
  // every wrong knot at the gate, the greengrocer, then the ribbon with stones only: no gap is touched
  pictures: ['a2s4', `wait 4 | use sign:6 | use sign:9 | use sign:1 | walk 0.75,12.0 | wait 2 | use plum:5 | use plum:5 | use plum:3 | use plum:4 | use plum:6 | use plum:7 | use plum:9 | until fruit | wait 6 | walk -3,13 & | wait 2 & | use sign:4 | use sign:3 | until hung
    | use stone:niwa & | hang 庭 ribbon/0 | wait 3 | use stone:two & | hang 二 ribbon/4 | use stone:wa & | hang 羽 ribbon/5 | wait 2 | use stone:niwa & | hang 庭 ribbon/6 | wait 2 | use stone:tori & | hang 鳥 ribbon/8 | until sung | wait 2 | ? use egg:1 | ? use egg:4 | until chased | until afloat | use raft | expect left`],
  // everything that comes out of the ground, stones where they do not belong, stones taken off again, 口 + 鳥, and the way out at last
  silly: ['a2s4', `wait 2 | use sign:3 | until hung | use gama | use gap:1 | use gap:3 | wait 4 | ? use croc | use gap:5 | use gap:7 | wait 4 | use gap:8 | use gap:9 | use gap:12 | wait 4 | use stone:two & | hang 二 ribbon/1 | wait 1 | use stone:tori & | hang 鳥 ribbon/8 | wait 3 | join 口 鳥 | wait 4
    | use stone:one & | hang 一 ribbon/6 | use gap:1 | use gap:3 | use gap:5 | use gap:7 | wait 3 | use gap:2 | use gap:6 | use gap:3 | wait 4 | use clay | use gap:4 | wait 3 | use stone:two & | hang 二 ribbon/4 | use stone:wa & | hang 羽 ribbon/5 | wait 3 | ? use gap:10 | ? use gap:11 | ? use gap:8 | ? use gap:9 | ? use gap:12 | wait 4 | fox | expect left`],
  // straight to the word, and nobody helps ひ: the river does it by itself
  patient: ['a2f', `wait 3 | until met | hang 花 tube/left | hang 火 tube/right | until pictures | use sound:4 | use sound:2 | use sound:0 | until wilted | wait 26 | until sounds | until shown | until quiet | until closed | wait 4 | expect left`],
  // a volcano, a cough, sparks; wrong sounds; the bucket
  clumsy: ['a2f', `until met | hang 山 tube/left | hang 川 tube/right | wait 2 | hang 火 tube/left | hang 山 tube/right | wait 4 | hang 火 tube/left | hang 花 tube/right | wait 6 | hang 火 tube/left | hang 火 tube/right | hang 花 tube/left | until pictures | use nagi | use frog:1 | walk -5.6,0.4 | walk -4.6,-3.4
    | use sound:1 | use sound:2 | use sound:3 | wait 3 | use sound:4 | use sound:2 | use sound:1 | wait 3 | use sound:0 | until wilted | use drop:bucket | until sounds | until shown | until quiet | until closed | wait 4 | expect left`],
};
const [name] = process.argv.slice(2).filter((x) => !x.startsWith('--')), again = process.argv.includes('--reload'), make = await player({}); let bad = 0;
for (const [k, [id, text]] of Object.entries(ORDERS)) {
  if (name && name !== k) continue;
  const b = await make(id, {}), t0 = Date.now(); b.from = id; let n = 0, now = '';
  try {
    await b.settle();
    for (let line of text.split('|').map((x) => x.trim())) {
      if (line.startsWith('?')) { line = line.slice(1).trim(); if (!(await b.st()).items.find((i) => i.id === line.split(' ')[1])?.active) continue; }
      const on = line.endsWith('&'); if (on) line = line.slice(0, -1).trim(); n++; now = line; await b.do(line); const e = errors(b); if (e.length) throw new Error(e[0]);
      if (again && !on && !/^(wait|until|expect)/.test(line)) await reload(b);
    }
    console.log(`${id} ${k}: ${n} steps, ${b.clicks} clicks${again ? ', reloaded after every step' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s. OK`);
  } catch (e) { bad++; console.error(`STUCK ${id} ${k}, step ${n} "${now}": ${e.message}`); }
  await b.close();
}
process.exit(bad ? 1 : 0);
