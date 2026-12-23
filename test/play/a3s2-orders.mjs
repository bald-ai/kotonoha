// The lamp street in other orders than test/play/a3s2.txt, and for other names: the signs of the upper street come from her name.
//   node test/play/a3s2-orders.mjs [order] [--reload] [--name=テレザ]        node test/play/a3s2-orders.mjs --names            twelve names, straight through
import { player } from '../../tools/dry.mjs';
import { errors, reload } from '../../tools/player.mjs';
const LOWER = 'use board:カメラ | use shop:camera | use board:ピアノ | use shop:piano | use board:コーヒー | use shop:coffee | use board:ホテル | use shop:hotel | use switch1 | until lower | until cup | until sled | walk 5.5,2.6 &';
const ORDERS = {
  // the switch before anything hangs, every sign over the wrong door, judged three times (then one falls), a sign taken down again; the parcels likewise; ラ into the hut, イ into the gate, ス stays frozen
  hasty: `use switch1 | use shop:coffee | use board:ピアノ | use shop:camera | use switch1 | use board:カメラ | use shop:hotel | use board:コーヒー | use shop:piano | use board:ホテル | use shop:coffee | use switch1 | use switch1 | use switch1
    | ? use board:カメラ | use shop:camera | ? use board:ピアノ | use shop:piano | ? use board:コーヒー | use shop:coffee | ? use board:ホテル | use shop:hotel | use switch1 | until lower | until cup | until sled | walk 5.5,2.6 &
    | use plate | use gate | use post | @wrong | use switch2 | use switch2 | use switch2 | @right | use switch2 | until upper | use keeper | walk -17,1.6 | use lamp:カメラ:2 & | walk 14.6,0.6 & | use socket:hut | use lamp:カメラ:2 & | use socket:gate | until la | use keeper | use gate | until fir
    | ? use plate & | ? use socket:hut | ? use lamp:イ & | ? use socket:hut | until relief | until out | walk 15.7,-3.4 | wait 2 | expect left`,
  // straight to the point, the hut first
  short: `${LOWER} | @right | use switch2 | until upper | use plate & | use socket:hut | until relief | walk -17,1.6 | use lamp:カメラ:2 & | walk 14.6,0.6 & | use socket:gate | until out | walk 15.7,-3.4 | wait 2 | expect left`,
  // everything is a toy: signs change places, letters go for a walk, the turtle is photographed, the person is put into the gate, and a street that is upside down can still be left
  silly: `use label:0 | use label:1 | use label:3 | ${LOWER} | use shop:camera & | use shop:piano | use shop:coffee & | use shop:hotel | use shop:piano & | use shop:camera | use lamp:コーヒー:2 | wait 9 | @right | use switch2 | until upper | @swap | wait 3 | @swap | use plate & | use socket:gate | use lamp:イ & | use socket:hut | until relief
    | walk -17,1.6 | use lamp:ホテル:1 | walk -13,1.6 | use lamp:カメラ:2 | wait 14 | use kame | use lamp:カメラ:0 | use lamp:カメラ:2 & | walk 14.6,0.6 & | use socket:gate | until out | walk 0,1 | @swap | use post | look S | leave | walk 15.7,-3.4 | wait 2 | expect left`,
};
const NAMES = ['テレザ', 'エリシュカ', 'カテジナ', 'ヴェロニカ', 'エマ', 'シュテパーン', 'キャサリン', 'グウェンドリン', 'ジェニファー', 'アレクサンドラ', 'オリヴィア', 'ギゼラ', 'イザベラ', 'クリスティーナ'];
const argv = process.argv.slice(2), only = argv.find((x) => !x.startsWith('--')), again = argv.includes('--reload'), who = argv.find((x) => x.startsWith('--name='))?.slice(7), make = await player({}); let bad = 0;

/** Steps that depend on her name: @right = every parcel to its door, @wrong = each to the next one, @swap = the first two shops of the upper street change places. */
async function own(b, what) {
  const s = await b.st(), ids = s.items.filter((i) => i.id.startsWith('parcel:')).map((i) => i.id.slice(7)); if (what === '@swap') return [`use shop:${ids[0]} &`, `use shop:${ids[1]}`];
  return ids.flatMap((id, k) => [`use parcel:${id} &`, `use shop:${what === '@wrong' ? ids[(k + 1) % ids.length] : id}`]);
}
async function run(label, text, name) {
  const b = await make(name ? `a3s2&name=${name}` : 'a3s2', {}), t0 = Date.now(); b.from = 'a3s2'; let n = 0, now = '';
  try {
    await b.settle(); const todo = text.split('|').map((x) => x.trim()).filter(Boolean);
    while (todo.length) {
      let line = todo.shift(); if (line.startsWith('@')) { todo.unshift(...(await own(b, line))); continue; }
      const free = line.startsWith('?'); if (free) { line = line.slice(1).trim(); const id = line.replace(/\s*&$/, '').split(' ')[1]; if (!(await b.st()).items.find((i) => i.id === id)?.active) continue; }
      const hold = line.endsWith('&'); line = line.replace(/\s*&$/, ''); n++; now = line; await b.do(line); const e = errors(b); if (e.length) throw new Error(e[0]); if (again && !hold && !/^(wait|until|expect|walk)/.test(line)) await reload(b);
    }
    const w = (await b.st()).street?.boxes?.map((x) => x[0]).join(' ') ?? ''; console.log(`a3s2 ${label}${name ? ` ${name}` : ''}: ${n} steps, ${b.clicks} clicks${again ? ', reloaded' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s ${w}. OK`);
  } catch (e) { bad++; const s = await b.st().catch(() => ({})); console.error(`STUCK a3s2 ${label} ${name ?? ''}, step ${n} "${now}": ${e.message.split('\n')[0]}\n   ${JSON.stringify({ at: s.player && [s.player.x, s.player.z], street: s.street, locked: s.locked, using: s.using })}`); }
  await b.close();
}
if (argv.includes('--names')) for (const name of NAMES) await run('short', ORDERS.short, name); else for (const [k, text] of Object.entries(ORDERS)) if (!only || only === k) await run(k, text, who);
process.exit(bad ? 1 : 0);
