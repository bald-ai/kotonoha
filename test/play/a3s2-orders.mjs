// The lamp street in other orders than test/play/a3s2.txt, and for other names: the signs of the upper street come from her name.
//   node test/play/a3s2-orders.mjs [order] [--reload] [--name=テレザ]        node test/play/a3s2-orders.mjs --names            twelve names, straight through
import { player } from '../../tools/dry.mjs';
import { errors, reload } from '../../tools/player.mjs';
const LOWER = 'use board:カメラ & | use shop:camera | use board:ピアノ & | use shop:piano | use board:コーヒー & | use shop:coffee | use board:ホテル & | use shop:hotel | use switch1 | until lower | until cup | until sled | walk 5.5,2.6 &';
const ORDERS = {
  // the switch before anything hangs, every sign over the wrong door, judged three times (then one falls); the frozen イ, the gate and the post box too early; the parcels likewise wrong three times; ラ into the hut first (a tiger)
  hasty: `use switch1 | use shop:coffee | use board:ピアノ & | use shop:camera | use switch1 | use board:カメラ & | use shop:hotel | use board:コーヒー & | use shop:piano | use board:ホテル & | use shop:coffee | use switch1 | use switch1 | use switch1
    | @lower | use switch1 | until lower | until cup | until sled | walk 5.5,2.6 &
    | use plate | use gate | use post | @wrong | use switch2 | use switch2 | use switch2 | @right | use switch2 | until upper | use keeper | walk -17,1.6 | use lamp:カメラ:2 & | walk 14.6,0.6 & | use socket:hut | @la | use socket:gate | until la | use keeper | use gate | use plate & | use socket:hut | until relief | until out | walk 15.7,-3.4 | wait 2 | expect left`,
  // straight to the point, the hut first
  short: `${LOWER} | @right | use switch2 | until upper | use plate & | use socket:hut | until relief | walk -17,1.6 | use lamp:カメラ:2 & | walk 14.6,0.6 & | use socket:gate | until out | walk 15.7,-3.4 | wait 2 | expect left`,
  // everything is a toy: signs change places, letters go for a walk, the person sits in the boots for a moment, the turtle is photographed, the person is put into the gate, and a street that is upside down can still be left
  silly: `use label:0 | use label:1 | use label:3 | ${LOWER} | walk -14,1.8 & | use shop:camera & | use shop:piano | use shop:coffee & | use shop:hotel | use shop:piano & | use shop:camera | use lamp:コーヒー:2 | wait 9 | walk 5.5,2.6 & | @right | use switch2 | until upper | @swap | wait 3 | @swap | use plate & | use lamp:ブーツ:0 | ? use lamp:イ & | ? use plate & | use socket:gate | ? use lamp:イ & | ? use plate & | use socket:hut | until relief
    | walk -17,1.6 | use lamp:ホテル:1 & | use socket:ホテル:1 | walk -13,1.6 | use lamp:カメラ:2 | wait 14 | use kame | use lamp:カメラ:0 | @la | use socket:gate | until out | walk 0,1 | @swap | use post | walk -7,3 & | look S | leave | walk 5.5,2.6 & | walk 15.7,-3.4 | wait 2 | expect left`,
};
// what nobody has to find: スキ over the ski shop, タ from the guitar in the hotel (ホタル), a target instead of tomatoes; every lamp goes back into its own gap
ORDERS.secrets = `${LOWER} | @right | use switch2 | until upper | use lamp:スキー:2 & | until suki | use socket:スキー:2 | use lamp:トマト:0 & | wait 3 | use socket:トマト:0 | use lamp:ギター:1 & | walk -8,1.6 & | use lamp:ホテル:1 & | until hotaru | wait 4 | use lamp:ホテル:0 & | use socket:ホテル:0
    | walk -17,1.6 & | use lamp:カメラ:2 & | walk 14.6,0.6 & | use socket:gate | use plate & | use socket:hut | until out | walk 15.7,-3.4 | wait 2 | expect left`;
// a child with ten fingers: sixty lamps, gaps and signs at random. No lamp may get lost, and after that the fox alone must be able to bring the story to its end
for (const k of [1, 2, 3]) ORDERS[`mess${k}`] = `${LOWER} | @right | use switch2 | until upper | @mess${k} | fox | until out | walk 5.5,2.6 & | walk 15.7,-3.4 | wait 2 | expect left`;
const WHO = { secrets: 'エマ' }; // her set has a guitar in it
const NAMES = ['テレザ', 'エリシュカ', 'カテジナ', 'ヴェロニカ', 'エマ', 'シュテパーン', 'キャサリン', 'グウェンドリン', 'ジェニファー', 'アレクサンドラ', 'オリヴィア', 'ギゼラ', 'イザベラ', 'クリスティーナ'];
const argv = process.argv.slice(2), only = argv.find((x) => !x.startsWith('--')), again = argv.includes('--reload'), who = argv.find((x) => x.startsWith('--name='))?.slice(7), make = await player({}); let bad = 0;

const DOOR = { カメラ: 'camera', ピアノ: 'piano', コーヒー: 'coffee', ホテル: 'hotel' }, NEAR = ['camera', 'piano', 'coffee', 'hotel'];
/** @la = the ラ of カメラ, wherever it is now, comes along to the gate. @lower = the first of the four signs that hangs wrong goes to its own door, again and again until all are right. Steps that depend on her name: @right = every parcel to its door, @wrong = each to the next one, @swap = the first two shops of the upper street change places. */
async function own(b, what) {
  const s = await b.st(); if (what === '@la') return s.street.hand === 'ラ' ? [] : [...(s.street.over.some(([t, at]) => t === 'カメラ' && typeof at === 'number') || s.player.y < 1 ? ['walk -14,1.8 &'] : []), 'use lamp:カメラ:2 &', 'walk 14.6,0.6 &']; if (what === '@lower') { const w = s.street.over.slice(0, 4).find(([t, at]) => NEAR[at] !== DOOR[t]); return w ? [typeof w[1] === 'number' ? `use shop:${NEAR[w[1]]} &` : `use board:${w[0]} &`, `use shop:${DOOR[w[0]]}`, '@lower'] : []; }
  const ids = s.items.filter((i) => i.id.startsWith('parcel:')).map((i) => i.id.slice(7)); if (what === '@swap') return [`use shop:${ids[0]} &`, `use shop:${ids[1]}`];
  return ids.flatMap((id, k) => [`use parcel:${id} &`, `use shop:${what === '@wrong' ? ids[(k + 1) % ids.length] : id}`]);
}
async function run(label, text, name) {
  const b = await make(name ? `a3s2&name=${name}` : 'a3s2', {}), t0 = Date.now(); b.from = 'a3s2'; let n = 0, now = '';
  /** Every lamp is in a socket, in her hand, or in the air for a moment. */
  const whole = async () => { for (let k = 0; ; k++) { const s = await b.st(); if (s.scene !== 'a3s2' || !(s.street?.lost > 0)) return; if (k > 9) throw new Error(`${s.street.lost} lamp(s) lost`); await b.step(0.5); } };
  const mess = async (seed) => {
    let r = seed * 7919; const rnd = (k) => Math.floor(((r = (r * 16807) % 2147483647) / 2147483647) * k);
    for (let k = 0; k < 60; k++) {
      if (k % 8 === 7) await b.do(`walk ${[-16, -9, 1, 7, 13][rnd(5)]},1.6`); const s = await b.st(); if (s.scene !== 'a3s2') return; const l = s.items.filter((i) => i.active && i.onScreen && /^(lamp:|socket:|plate$|shop:)/.test(i.id)); if (!l.length) continue;
      now = `mess ${seed}.${k} ${l[rnd(l.length)].id}`; try { await b.do(`use ${now.split(' ').pop()}`); } catch (e) { if (!/answers there|never came|not active/.test(e.message)) throw e; } await whole(); const e = errors(b); if (e.length) throw new Error(e[0]);
    }
  };
  try {
    await b.settle(); const todo = text.split('|').map((x) => x.trim()).filter(Boolean);
    while (todo.length) {
      let line = todo.shift(); if (line.startsWith('@mess')) { await mess(Number(line.slice(5))); continue; } if (line.startsWith('@')) { todo.unshift(...(await own(b, line))); continue; }
      const free = line.startsWith('?'); if (free) { line = line.slice(1).trim(); const id = line.replace(/\s*&$/, '').split(' ')[1]; if (!(await b.st()).items.find((i) => i.id === id)?.active) continue; }
      const hold = line.endsWith('&'); line = line.replace(/\s*&$/, ''); n++; now = line; await b.do(line); const e = errors(b); if (e.length) throw new Error(e[0]); await whole(); if (again && !hold && !/^(wait|until|expect|walk)/.test(line)) await reload(b);
    }
    const w = (await b.st()).street?.boxes?.map((x) => x[0]).join(' ') ?? ''; console.log(`a3s2 ${label}${name ? ` ${name}` : ''}: ${n} steps, ${b.clicks} clicks${again ? ', reloaded' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s ${w}. OK`);
  } catch (e) { bad++; const s = await b.st().catch(() => ({})); console.error(`STUCK a3s2 ${label} ${name ?? ''}, step ${n} "${now}": ${e.message.split('\n')[0]}\n   ${JSON.stringify({ at: s.player && [s.player.x, s.player.z], street: s.street, locked: s.locked, using: s.using })}`); }
  await b.close();
}
if (argv.includes('--names')) for (const name of NAMES) await run('short', ORDERS.short, name); else for (const [k, text] of Object.entries(ORDERS)) if (!only || only === k) await run(k, text, who ?? WHO[k]);
process.exit(bad ? 1 : 0);
