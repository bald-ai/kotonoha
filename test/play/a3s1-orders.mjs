// The cable car in other orders than test/play/a3s1.txt: what she has read once is a toy at any time, and the way out is always open.
//   node test/play/a3s1-orders.mjs [name] [--reload]
import { player } from '../../tools/dry.mjs';
import { errors, reload } from '../../tools/player.mjs';
const ORDERS = {
  // the door open and shut again, the lamp off among the stars, every toy on the way; at the moon the wrong things first, and the soup through Chika
  hasty: `walk -19.7,1.4 | put 火 chika | until badge | use car:door | use car:open | use car:shut | use car:bell | use car:bell | use car:door | use car:door | use car:light | until night
    | use car:light | use car:light | use car:bell | use car:light | use car:start | use car:light | use car:start | wait 1 | ? use car:light | wait 5 | ? use car:bell | ? use car:light | ? use car:door | until yama | wait 6 | ? use car:light | use car:stop | until stop | use car:bell | use car:door | until zero
    | use vend:ice | use chika | use vend:ice | use beru | use vend:toast | use beru | use vend:toast | use chika | use vend:soup | use chika | use lever | use vend:ice | use chika | use vend:toast | use chika | use bill | use vend:toast | use beru | use lever | use lever | use vend:soup | use chika | until round2
    | walk 17.1,-1.0 | use car2:start | use car2:light | use car2:stop | use car2:bell | use car2:light | use car2:open | use car2:shut | use car2:start | use car2:light | use car2:start | wait 9 | expect left`,
  // straight to the point: nobody reads the board, nobody looks out of the window, nobody plays
  short: `put 火 chika | until badge | use car:door | use car:bell | use car:light | until night | use car:start | until yama | use car:stop | until stop | use car:door | until zero | use lever | use vend:soup | use beru | until round2 | walk 17.1,-1.0 | use car2:door | use car2:light | use car2:start | wait 9 | expect left`,
  // the funny ways first: a pine, a beard, a big brother
  silly: `put 木 chika | back chika | put 山 chika | back chika | put 口 chika | back chika | put 水 chika | back chika | put 火 chika | until badge | use car:door | use car:bell | use car:bell | use car:bell | use car:bell | use car:bell | use car:bell | use car:open | use car:shut | use car:light | until night | use car:start | until stop-or-end`,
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
