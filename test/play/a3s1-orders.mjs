// The cable car in other orders than test/play/a3s1.txt: every press may come at any time and must do something, and the way out is always open.
//   node test/play/a3s1-orders.mjs [name] [--reload]
import { player } from '../../tools/dry.mjs';
import { errors, reload } from '../../tools/player.mjs';
const ORDERS = {
  // presses before anybody is awake, doors last, driving off without a lamp, a halt in mid-air, the lamp off among the stars; at the moon the wrong things first, and the soup through Chika
  hasty: `walk -19.7,1.4 | use car:start | use car:bell | use car:stop | put 火 chika | until badge | use car:start | use car:stop | use car:light | use car:bell | use car:paper | use car:open | use car:shut | use car:start | use car:light | until night
    | use car:light | use car:start | use car:open | use car:shut | use car:light | use car:start | wait 6 | ? use car:light | wait 9 | ? use car:bell | ? use car:light | ? use car:stop | wait 2 | ? use car:open | ? use car:start | ? use car:start | until yama | wait 10
    | ? use car:open | ? use car:start | ? use car:stop | ? use car:start | ? use car:light | ? use car:light | ? use car:shut | ? use car:open | until zero
    | use vend:ice | use chika | use vend:ice | use beru | use vend:toast | use beru | use vend:toast | use chika | use vend:soup | use chika | use lever | use vend:ice | use chika | use vend:toast | use chika | use bill | use vend:toast | use beru | use lever | use lever | use vend:soup | use chika | until round2
    | walk 17.1,-1.0 | wait 3 | use car2:start | use car2:light | use car2:stop | use car2:bell | use car2:light | use car2:open | use car2:shut | use car2:start | use car2:light | use car2:start | wait 14 | expect left`,
  // straight to the point: nobody reads a sign, nobody plays
  short: `put 火 chika | until badge | use car:paper | use car:shut | use car:light | until night | use car:start | until yama | wait 12 | use car:stop | use car:open | until zero | use lever | use vend:soup | use beru | until round2 | walk 17.1,-1.0 | use car2:shut | use car2:light | use car2:start | wait 14 | expect left`,
  // the funny ways first: a pine, a beard, a big brother
  silly: `put 木 chika | back chika | put 山 chika | back chika | put 口 chika | back chika | put 水 chika | back chika | put 火 chika | until badge | use car:bell | use car:bell | use car:bell | use car:bell | use car:bell | use car:bell | use car:paper | use car:open | use car:open | use car:shut | use car:light | until night | use car:start | until stop-or-end`,
};
const [name, ...rest] = process.argv.slice(2).filter((x) => !x.startsWith('--')), again = process.argv.includes('--reload'), make = await player({}); void rest; let bad = 0;
for (const [k, text] of Object.entries(ORDERS)) {
  if (name && name !== k) continue;
  const b = await make('a3s1', {}), t0 = Date.now(); b.from = 'a3s1'; let n = 0, now = '';
  try {
    await b.settle();
    for (let line of text.split('|').map((x) => x.trim())) {
      const free = line.startsWith('?'); if (free) { line = line.slice(1).trim(); const id = line.split(' ')[1]; if (!(await b.st()).items.find((i) => i.id === id)?.active) continue; } // ? = only if it is there now: with reloads she is sometimes further than without
      if (line === 'until stop-or-end') break; n++; now = line; if (/^back/.test(line) && !(await b.st()).game.rings.find((r) => r.id === 'chika')?.value) continue; // she has given it back by herself
      await b.do(line); const e = errors(b); if (e.length) throw new Error(e[0]); if (again && /^(wait|until|expect)/.test(line) === false) { await reload(b); const f = (await b.st()).flags; if (f['a3s1.go'] && !f['a3s1.stop']) await b.step(6); } // (the car is back at the last place it remembers and rides on)
    }
    console.log(`a3s1 ${k}: ${n} steps, ${b.clicks} clicks${again ? ', reloaded after every step' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s. OK`);
  } catch (e) { bad++; console.error(`STUCK a3s1 ${k}, step ${n} "${now}": ${e.message}`); }
  await b.close();
}
process.exit(bad ? 1 : 0);
