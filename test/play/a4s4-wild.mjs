// Nonsense in the last chapter: from every moment of it, half a minute of random clicks, drags and keys, then the sensible player goes on from there.
// Nothing may break, no moment may be jumped over, and one touch never reads more than one word.
//   node test/play/a4s4-wild.mjs [--seconds 25] [--seed 1] [--only read,fold]
import { player } from '../../tools/dry.mjs';
import { now, play } from './a4s4.mjs';
const o = {}, a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i];
const ORDER = ['word', 'bend', 'ask', 'open', 'doubt', 'deliver1', 'deliver2', 'deliver3', 'envelope', 'read', 'fold', 'inside', 'walk', 'back', 'still', 'alive', 'window', 'home'];
const FROM = [['word', 'a4s4', 'a4s4-bend'], ['bend', 'a4s4-bend', 'a4s4'], ['ask', 'a4s4', 'a4s4-letter'], ['open', 'a4s4', 'a4s4-letter'], ['doubt', 'a4s4', 'a4s4-letter'], ['deliver2', 'a4s4', 'a4s4-letter'], ['envelope', 'a4s4-letter', 'a4s4'], ['read', 'a4s4-letter', 'a4s4', 20], ['fold', 'a4s4-letter', 'a4s4', 55], ['inside', 'a4s4-letter', 'a4s4', 60], ['walk', 'a4s4-letter', 'a4s4'], ['back', 'a4s4-letter', 'a4s4'], ['still', 'a4s4', 'a4s4-home'], ['alive', 'a4s4', 'a4s4-home'], ['window', 'a4s4-home', ''], ['home', 'a4s4-home', '']];
const KEYS = ['Space', 'Enter', 'e', 'h', 'w', 'a', 's', 'd', 'Escape', 'ArrowLeft'], seconds = Number(o.seconds ?? 25), W = 1000, H = 562; let r = Number(o.seed ?? 1) * 7919, bad = 0; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
const make = await player({ size: [W, H] }), only = o.only ? String(o.only).split(',') : null;
for (const [phase, scene, until, words] of FROM) {
  if (only && !only.includes(phase)) continue; const t0 = Date.now(), b = await make(`${scene}&at=${phase}${words ? `&words=${words}` : ''}`, { fresh: true }); let clicks = 0, at = ORDER.indexOf(phase), n0 = words ?? 0, note = '';
  try {
    await b.step(0.6);
    for (let t = 0; t < seconds;) {
      const q = rnd(), x = 8 + rnd() * (W - 16), y = 8 + rnd() * (H - 16); clicks++;
      if (q < 0.72) await b.tap(x, y); else if (q < 0.94) { const k = KEYS[Math.floor(rnd() * KEYS.length)]; await b.key(k, 'down'); await b.step(0.1 + rnd() * 0.4); await b.key(k, 'up'); } else await b.move(x, y);
      const d = 0.05 + rnd() * 0.45; await b.step(d); t += d; const s = await b.st(), l = s.letter, ev = s.evening; if (s.scene === 'a4s4' && ev && ORDER.includes(ev.phase)) at = ORDER.indexOf(ev.phase);
      if (s.scene === 'a4s4-letter' && l) { const i = ORDER.indexOf(l.phase); if (i > at + 1) throw new Error(`jumped from ${ORDER[at]} to ${l.phase}`); at = i; if (l.words > n0 + 2) throw new Error(`${l.words - n0} words with one touch`); n0 = l.words; }
      const e = b.problems().filter((p) => !/^warn/.test(p)); if (e.length) throw new Error(e[0]);
    }
    const s = await b.st(); note = `${s.scene}:${now(s).now}${s.letter && s.scene === 'a4s4-letter' ? ` ${s.letter.words} words` : ''}`;
    if (until && s.scene !== until && !(until === 'a4s4' && s.scene === 'a4s4-home') ) await play(b, { until: [until, 'a4s4-home'], max: 420 });
    const e = b.problems().filter((p) => !/^warn/.test(p)); if (e.length) throw new Error(e[0]);
    console.log(`ok   ${phase.padEnd(9)} ${clicks} touches of nonsense → ${note}${until ? ', then on to ' + (await b.st()).scene : ''}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  } catch (e) { bad++; console.log(`FAIL ${phase.padEnd(9)} ${note} ${String(e.message ?? e).slice(0, 400)}`); }
  await b.close();
}
console.log(bad ? `${bad} moments broke` : 'nothing broke'); process.exit(bad ? 1 : 0);
