// Plays the game from outside, step by step. The same player works in a real browser (tools/bot.mjs) and without one (tools/dry.mjs).
//
// A play file is test/play/<scene>.txt, one step per line, # starts a comment:
//   take 山                 click the leaf 山 in the world
//   hang 山 valley/peak     click the tag (or slip), pick the leaf         put 木 guard      the same with a ring (guard/1 = its second hollow)
//   drag 山 valley/peak     from the bag onto the tag   (pull 山 valley/peak: from where it lies in the world)                      give 火 chika     a leaf for somebody
//   wear 大                 drops the leaf on herself: in the middle of her, not on a ring
//   back valley/peak        take a leaf down again                         join 田 力         drop leaves on each other
//   look A   leave          onto a looking stone, and back                 use bell          click a thing and wait until it is done
//   walk 3,-2               go there                                       write             wait for the brush (it is written by itself after every step)
//   point sign:road         only look: the pointer rests on it             say               click the speech bubble
//   greet nagi              click somebody who is no part of a puzzle (his name, or part of it)
//   option yes              press an answer                                type Jan Novák    write on the line that is open (then: option write)
//   spell かわ              put sounds in the water                         spell はし+橋     with a picture beside them
//   slot 2  tile ある        the sentence strip                             hang 人 slip:answer  any target by its full id
//   visit a1s2              from the mountain page to a place she knows     home              back to where she was
//   flame a1s4              finds the light that hides there (docs/design/fourteen-lights.md): goes there from the mountain page, touches it, waits until it is gone, and comes back. `flame` alone: the one here
//   wait 2                  seconds                                        until named       until the flag <scene>.named is set (or a full flag)
//   help                    call the fox                                   press Enter       a key
//   fox                     only the fox, until nothing is left to solve   rub words         move the flame over the paper until <scene>.words is set
//   use lane:left &         belongs together with the next step: --reload does not press F5 in between
//   tap 0.5,0.7             click there, in parts of the picture           ? use box:door    only when it is there (a place that begins differently after another one)
//   if mix:0   else   end  the steps between them only when that thing is there and awake (else: only when it is not): the same, for more than one step
//   expect set:valley | ring:rest=休 | flag | !flag | known:山 | left (she is in the next place, whichever is built) | scene:a1s2
//
// --goals (both players, any place, --all too): what the pause page says after every step, next to the puzzle that is open then. Whoever is lost opens that page:
// an open puzzle without a line is a fault, and so is a line that is another one after F5 (with --reload). docs/GOALS.md has the table.
// The scripts that play a place in other orders (test/play/*-orders.mjs) check it, too, when KOTONOHA_GOALS=1 is set.
//
// A driver `b` brings: st() state · step(seconds) · tap(x, y) · top(x, y) → { id, dom } what the pointer is on there · dom(k) press a button of the
// interface by its data-k · hasDom(k) · key(name, 'down' | 'up' | undefined) · drag(leaf, to) · call(name, ...args) with join, walk, knows, save, rows,
// signs · move(x, y) · reopen() like F5 · problems() · shot(name) · size [w, h]. steps(b) adds everything else.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export class Stuck extends Error {}
/** The light of II-2 lies too deep to be reached: whoever spells its word, in any pool, has it. */
const ASKED = { a2s2: { word: 'ひ', at: ['cup', 'moon', 'moon2'] } };
/** --flames: she looks around. As soon as one of the fourteen lights is in the picture and free, she touches it. true = all of them, 'a1s1,a2s2' = only these. */
const wants = (o, id) => !!o.flames && (o.flames === true || String(o.flames).split(',').includes(id));
async function lookAround(b, id, o) {
  if (!wants(o, id)) return; const s = await b.st(), f = s.game?.flame; if (s.scene !== id || f?.mode !== 'hides' || midway(s) || s.game.looking || s.game.hand || s.locked.length) return;
  if (ASKED[id] && !ASKED[id].at.some((x) => s.items.some((k) => k.id === x && k.active))) return; // nobody to ask just now: later
  const i = s.items.find((x) => x.id === 'flame'); if (!i?.active || !i.onScreen || (await b.top(i.x, i.y)).dom) return; await b.do('flame'); o.say?.(`     (the light of ${id})`);
}
export const playFile = (id) => path.join(root, 'test/play', `${id}.txt`);
/** A fork: she reads both signs and goes one of two ways (src/scenes/fork.ts). No play file: the same steps everywhere, and `detours` decides which way. */
export const isFork = (id) => /-fork$/.test(id ?? '');
export const stepsOf = (id, detours = false) => isFork(id) ? ['point sign:road', '? point sign:detour', `use way:${detours ? 'detour' : 'road'}`, 'expect left'] : isStub(id) ? ['use thing', 'use on', 'expect left'] : fs.readFileSync(playFile(id), 'utf8').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
/** What the console has said, without warnings. */
export const errors = (b) => b.problems().filter((x) => !/^warning/.test(x));

/** Teaches a driver the steps of the play files. */
export function steps(b, { film = false, touch = false } = {}) {
  const { st: bare, step } = b, [W, H] = b.size, st = async () => { const s0 = await bare(); b.goals?.seen(s0); return s0; };
  b.st = st; b.shots ??= 0; b.clicks ??= 0; b.shot ??= async () => { /* no pictures */ };
  /** Turn the clock until nothing is going on any more. A leaf that wants to be written on gets its strokes: Space held down. */
  b.settle = async (limit = 120) => { // the longest set piece (the name, III-4) takes a good minute
    let calm = 0, t = 0, s0, brush = false, away = 0; const from = (await st()).scene;
    for (; t < limit; t += 0.25) {
      await step(0.25); s0 = await st(); if (s0.scene !== from && s0.scene && (away += 0.25) > 4) return s0; // another place: what happens there belongs to its own steps
      if (b.filming || (film && t % 1 === 0.5)) await b.shot(b.filming || 'film'); // b.filming = 'name': four pictures a second from now on
      const g = s0.game ?? {}, busy = s0.player.walking || s0.using || s0.locked.some((x) => x !== 'ui') || s0.busy || Object.values(s0).some((x) => x?.busy === true) || g.flying > 0 || [...(g.sets ?? []), ...(g.stones ?? [])].some((x) => x.busy) || (g.rings ?? []).some((x) => !x.usable && x.busy);
      calm = busy ? 0 : calm + 1; if (calm >= 3) return s0;
      if (t > 20 && b.from && s0.scene !== b.from) return s0; // the story has gone on: what keeps the next place busy (IV-4 is one long locked scene) is not ours
      const w = s0.locked.includes('write');
      if (b.finger) { if (w && s0.pen) { await b.trace(s0.pen); t -= 0.25; } else if (w && s0.brush) await b.trace(s0.brush, 0.12); continue; } // no keys: the hand follows the guide, stroke by stroke
      if (brush && (!w || t % 3 === 0)) { await b.key('Space', 'up'); brush = false; } if (w && !brush) { await b.key('Space', 'down'); brush = true; }
    }
    throw new Stuck(`still busy after ${limit} s: ${JSON.stringify({ walking: s0.player.walking, using: s0.using, locked: s0.locked, busy: s0.busy, sets: s0.game?.sets?.map((x) => [x.id, x.busy]) })}`);
  };
  /** A point on the screen where the pointer really is on this thing. */
  b.spot = async (id) => {
    let last = 1e9, turnd = -1; for (let tries = 0, aims = 0, naps = 0, tapped = false; tries < 14; tries++) {
      const s0 = await st(), i = s0.items.find((x) => x.id === id);
      if (!i) throw new Stuck(`there is no "${id}" here. Things: ${s0.items.filter((x) => x.active).map((x) => x.id).join(' ')}`);
      if (!i.active) { await step(1); if (naps++ < 45) tries--; /* a film may still be going on; a person waits, too */ else throw new Stuck(`"${id}" is not active`); continue; }
      if (i.onScreen) {
        let over = null, paper = null;
        for (const [dx, dy] of [[0, 0], [0, -9], [9, 0], [-9, 0], [0, 9], [15, -12], [-15, -12], [15, 12], [-15, 12], [22, 0], [-22, 0], [0, 22], [0, -22]]) {
          const x = Math.max(2, Math.min(W - 2, i.x + dx)), y = Math.max(2, Math.min(H - 2, i.y + dy)), hit = await b.top(x, y);
          if (!hit.dom && (hit.id === id || (id === 'flame' && !s0.game?.hand && (dx * dx + dy * dy < 200 || s0.game?.flame?.over?.includes(hit.id))))) return { x, y }; // (a click right on the light is always meant for it; if it sits in somebody, a click on him, too)
          over ??= hit.dom ?? hit.id; paper ??= hit.dom;
        }
        // Papers of the interface live on the real clock, not on ours. The card of an act goes away when she clicks it, like for everybody
        if (paper && tries < 13) { if (!tapped && (/^act-/.test(paper) || tries === 3)) { tapped = true; await b.tap(i.x, i.y); } await step(0.4); await new Promise((r) => { setTimeout(r, 300); }); continue; }
        if (tries < 3) { await step(0.4); continue; } // it has only just become usable, or something is passing by
        throw new Stuck(`"${id}" is at ${i.x},${i.y} but ${over ?? 'nothing'} answers there`);
      }
      // Outside the near picture (src/core/lens.ts): she points that way, and the picture slides there.
      if (s0.near > 0.05 && aims++ < 5 && Number.isFinite(i.x)) { await b.move(Math.max(3, Math.min(W - 3, i.x)), Math.max(3, Math.min(H - 3, i.y))); await step(0.5); tries--; continue; }
      // Not in the picture: walk in that direction. She clicks on the ground there, not on her bag and not on some other thing that happens to lie on the way.
      const x0 = Math.max(40, Math.min(W - 40, i.x)), y0 = Math.max(60, Math.min(H - 60, i.y)); let at = [x0, y0];
      const gap = i.world ? Math.hypot(i.world[0] - s0.player.at[0], i.world[2] - s0.player.at[2]) : 0; if (gap < last - 0.4) { last = gap; if (s0.player.walking) { await step(0.8); tries--; continue; } } else if (gap) turnd++; last = Math.min(last, gap || last); /* she is on her way: let her walk */
      for (let k = (turnd % 4) * 0.12; k < 1; k += 0.12) { const x = x0 + (W / 2 - x0) * k, y = y0 + (H * 0.7 - y0) * k, hit = await b.top(x, y); if (!hit.dom && !hit.id) { at = [x, y]; break; } }
      await b.tap(...at); await step(1.2);
    }
    throw new Stuck(`"${id}" never came into the picture`);
  };
  b.click = async (id) => { const p = await b.spot(id); await b.tap(p.x, p.y); };
  const names = (name) => { const [a, n] = name.split('/'); return { tag: `tag:${name}`, slip: `slip:${name}`, ring: `ring:${n === undefined ? a : `${a}/${n}`}`, give: `give:${name}` }; };
  /** The thing this name means here: a tag or a slip for `hang`, a ring for `put`, somebody for `give`. */
  b.find = async (name, kinds) => { if (name.includes(':')) return name; const t = names(name), s0 = await st(); return kinds.map((k) => t[k]).find((x) => s0.items.some((i) => i.id === x)) ?? t[kinds[0]]; };
  b.do = async (line) => {
    const [verb, ...a] = line.split(/\s+/);
    // if mix:0 … else … end: a place may ask for other things from somebody who has come the whole way. Is the thing there and awake? Not one inside another.
    if (verb === 'if') { b.off = !(await st()).items.some((i) => i.id === a[0] && i.active); return st(); } if (verb === 'else') { b.off = !b.off; return st(); } if (verb === 'end') { b.off = false; return st(); } if (b.off) return st();
    if (verb === '?') { // is what it needs there?
      const [v, ...x] = a, id = v === 'use' || v === 'point' ? x[0] : v === 'take' ? `leaf:${x[0]}` : v === 'look' ? `look:${x[0]}` : /^(hang|put|give)$/.test(v) ? await b.find(x[1], v === 'hang' ? ['tag', 'slip'] : v === 'put' ? ['ring'] : ['give']) : null;
      if (id && !(await st()).items.some((i) => i.id === id && i.active)) return st();
      return b.do(a.join(' '));
    }
    switch (verb) {
      case 'take': await b.click(`leaf:${a[0]}`); break;
      case 'use': await b.click(a[0]); break;
      case 'point': { const p = await b.spot(a[0]); await b.move(p.x, p.y); await step(0.6); break; }
      case 'hang': case 'put': case 'give': {
        let id = await b.find(a[1], verb === 'hang' ? ['tag', 'slip'] : verb === 'put' ? ['ring'] : ['give']);
        // The other two ways (--first hand, --first drag): the leaf comes out of the bag before anything is clicked, or she drags it. And if the thing has stones on the ground that mean it too, then onto those.
        if (b.first) { for (let k = 0; k < 40 && !(await st()).items.some((i) => i.id === id && i.active); k++) await step(0.5); const l = (await st()).items, i = l.find((x) => x.id === id), low = l.find((x) => x.id === `${id}:foot` && x.active); if (i && low && Math.hypot(low.x - i.x, low.y - i.y) > 12) id = low.id; }
        if (b.first === 'drag') { await b.drag(a[0], () => b.spot(id)); await step(0.2); break; }
        if (b.first === 'hand') { const p = await b.spot(id); await b.call('hold', a[0]); await b.tap(p.x, p.y); await step(0.2); break; } // (in this order: a click on the ground on the way there would put it away)
        const s0 = (await st()).game ?? {}, held = s0.hand === a[0], low = s0.lying ?? []; // a leaf in her hand goes straight to what she clicks, without a question
        // Only one leaf lies there: a click on the empty place sends it. Another one is meant (out of the bag): then it is in her hand before she clicks.
        if (!held && low.length === 1 && low[0] !== a[0]) { const p = await b.spot(id); await b.call('hold', a[0]); await b.tap(p.x, p.y); await step(0.2); break; }
        await b.click(id); await step(0.2); if (held) break;
        for (let t = 0; t < 3; t += 0.2) { const g = (await st()).game ?? {}; if (g.flying > 0) return b.settle(); if (g.asked || !('asked' in g)) break; await step(0.2); } // (she looks at it first)
        await b.dom(`leaf:${a[0]}`); break;
      }
      case 'wear': await b.drag(a[0], async () => { const p = (await st()).player; return { x: p.x, y: p.y }; }); await step(0.4); break;
      case 'back': await b.click(await b.find(a[0], ['tag', 'slip', 'ring'])); await step(0.2); await b.dom('back'); break;
      case 'drag': { const id = a[1].startsWith('=') ? a[1].slice(1) /* any other thing: drag 雨 =cup */ : await b.find(a[1], ['tag', 'slip', 'ring', 'give']); await b.drag(a[0], () => b.spot(id)); break; }
      case 'pull': { // straight from where it lies in the world, in one movement; its place may open only under the pull
        const p = await b.spot(`leaf:${a[0]}`), id = await b.find(a[1], ['tag', 'slip', 'ring', 'give']); await b.press(p.x, p.y); await step(0.05); await b.move(p.x + 8, p.y - 30); await step(0.15);
        let q; for (let k = 0; k < 30; k++) { q = (await st()).items.find((i) => i.id === id); if (q?.active && q.onScreen) break; await step(0.1); } if (!q?.active) throw new Stuck(`"${id}" does not open while she pulls ${a[0]}`);
        await b.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.1); await b.move(q.x, q.y); await step(0.15); q = (await st()).items.find((i) => i.id === id); await b.move(q.x, q.y); await step(0.1); await b.lift(); break;
      }
      case 'join': { const r = await b.call('join', a); if (!r || r.reason) throw new Stuck(`${a.join(' + ')}: ${r?.reason ?? 'nothing'}`); break; }
      case 'greet': { const p = await b.call('person', a[0]); if (!p) throw new Stuck(`nobody called ${a[0]} can be clicked`); await b.tap(p.x, p.y); await step(3); break; }
      case 'look': await b.click(`look:${a[0]}`); break;
      case 'leave': if ((await st()).game?.looking) { if (b.finger) await b.dom('leave'); else await b.key('Escape'); } break; // after a reload she stands beside the stone already
      case 'walk': if (b.finger) await b.go(a[0].split(',').map(Number)); else await b.call('walk', a[0].split(',').map(Number)); break;
      case 'visit': case 'home': { const from = (await st()).scene; await b.call(verb, a[0]); for (let t = 0; (await st()).scene === from; t += 0.5) { if (t > 30) throw new Stuck(`still in ${from}`); await step(0.5); } break; }
      case 'flame': {
        const back = (await st()).scene, id = a[0] ?? back; if (id !== back) await b.do(`visit ${id}`);
        const f = async () => (await st()).game?.flame; for (let t = 0; !(await f()); t += 0.5) { if (t > 30) throw new Stuck(`no light hides in ${id}`); await step(0.5); } // (a place that is still being built)
        for (let t = 0; (await f()).mode === 'away'; t += 0.5) { if (t > 20) throw new Stuck(`the light of ${id} is not there`); await step(0.5); }
        const asks = ASKED[id], shown = async () => (await st()).items.find((i) => i.id === 'flame')?.onScreen; if (!(await shown())) { const q = (await f()).at; for (const [x, z] of [[0, 2.4], [2.4, 1], [-2.4, 1], [3.4, 0], [0, 4]]) { await b.call('walk', [q[0] + x, q[2] + z]); await b.settle(); if (await shown()) break; } } // she goes there
        if ((await f()).mode === 'hides') { // (one of them does not come for a click: it has to be asked for)
          if (asks) { const l = (await st()).items, pool = asks.at.find((x) => l.some((i) => i.id === x && i.active)); if (!pool) throw new Stuck(`nobody to ask for the light of ${id}`); await b.do(`use ${pool}`); const p = (await st()).items.find((i) => i.id === 'flame'); if (p?.onScreen && (await b.top(p.x, p.y)).id === 'flame') { await b.tap(p.x, p.y); await step(1); if ((await f()).mode !== 'hides') throw new Stuck(`the light of ${id} came without being asked`); } await b.do(`spell ${asks.word}`); } else await b.click('flame');
          for (let t = 0; (await f())?.mode !== 'gone'; t += 0.25) { if (t > 30) throw new Stuck(`the light of ${id} did not come home: ${JSON.stringify(await f())}`); await step(0.25); }
          if (asks) { if (b.finger) await b.instead('Escape'); else await b.key('Escape'); await b.settle(); }
        }
        if (!(await st()).flags[`flame.${id}`]) throw new Stuck(`the light of ${id} is not kept`);
        if (id !== back) await b.do('home'); break;
      }
      case 'write': await step(1); break; // settle() writes
      case 'say': await b.dom('say'); break;
      case 'option': await b.dom(`option:${a[0]}`); break;
      case 'type': if (b.type) await b.type(a.join(' ')); else await b.dom(`line:${a.join(' ')}`); break;
      case 'spell': { // the board may need a while to come back: a thing rises out of the water first
        const [word, pic] = a[0].split('+'); if (pic) await b.dom(`leaf:${pic}`, 40);
        for (const c of word) { const [base, mark] = c.normalize('NFD'); await b.dom(`spell:${base}`, 40); await step(0.1); if (mark) { await b.dom(`option:${mark === '\u3099' ? 'rain' : 'bubble'}`); await step(0.1); } }
        await b.dom('spell:go'); break;
      }
      case 'slot': await b.dom(`slot:${a[0]}`); break;
      case 'tile': await b.dom(`tile:${a[0]}`); break;
      case 'press': if (b.finger) await b.instead(a[0]); else await b.key(a[0]); break;
      case 'help': // without keys: a click on the fox. When something stands in front of it, she waits: it comes by itself
        if (!b.finger) await b.key('h'); else try { await b.click('fox'); } catch (e) { if (!(e instanceof Stuck)) throw e; await step(20); }
        await step(3); break;
      case 'fox': await onlyFox(b); return st();
      case 'tap': { const [x, y] = a[0].split(',').map(Number); await b.tap(x * W, y * H); break; }
      case 'rub': { const done = async () => { const f = (await st()).flags; return f[a[0]] || f[`${b.from}.${a[0]}`]; }; let t = 0; for (; !(await done()); t += 0.25) { if (t > 120) throw new Stuck(`"${a[0]}" never came out`); await b.move(W * (0.5 + 0.08 * Math.sin(t * 3)), H * (0.25 + 0.5 * ((t % 9) / 9))); await step(0.25); } break; }
      case 'wait': await step(Number(a[0])); return st();
      case 'until': { for (let t = 0; t < 60; t += 0.5) { const s0 = await st(); if (s0.flags[a[0]] || s0.flags[`${s0.scene}.${a[0]}`] || s0.flags[`${b.from}.${a[0]}`]) return s0; await step(0.5); } throw new Stuck(`"${a[0]}" never happened`); }
      case 'expect': {
        for (let late = 0; ; late++) { // (what stands at the end of a long film comes late: a person would watch it, too)
        const s0 = await st(), [k, v] = a[0].split(/:(.*)/), g = s0.game ?? {};
        const ok = k === 'set' ? g.sets?.find((x) => x.id === v)?.done : k === 'ring' ? (() => { const [id, val] = v.split('='), r = g.rings?.find((x) => x.id === id); return val ? r?.value === val || r?.made.includes(val) : r?.made.length > 0; })() : k === 'left' ? s0.scene !== b.from : k === 'scene' ? s0.scene === v : k === 'known' ? await b.call('knows', v) : a[0][0] === '!' ? !s0.flags[a[0].slice(1)] : s0.flags[a[0]] || s0.flags[`${s0.scene}.${a[0]}`];
        if (!ok && late < 60 && !/^(set|ring)/.test(k) && a[0][0] !== '!') { await step(0.5); continue; }
        if (!ok) throw new Stuck(`expected ${a[0]}. ${JSON.stringify({ sets: g.sets, rings: g.rings })}`);
        return s0; }
      }
      default: throw new Error(`unknown step "${line}"`);
    }
    return b.settle();
  };
  /** A click on the picture that hits nothing: no thing, no paper. */
  b.nothing = async () => { for (const [x, y] of [[0.5, 0.42], [0.62, 0.36], [0.4, 0.3], [0.7, 0.5], [0.3, 0.5], [0.5, 0.2], [0.8, 0.3], [0.2, 0.35]]) { const h = await b.top(x * W, y * H); if (!h.dom && !h.id) { await b.tap(x * W, y * H); return true; } } return false; };
  /** Without keys: what a hand does where the play file presses one. Esc = the mark that leads out, if there is one, else a click beside everything. */
  b.instead = async (k) => { if (k === 'Escape') { try { await b.dom('leave', 1.5); return; } catch (e) { if (!(e instanceof Stuck)) throw e; } } if (!(await b.nothing())) throw new Stuck(`no free place in the picture to click instead of ${k}`); };
  /** Without keys: she walks where one clicks on the ground. */
  b.go = async ([x, z]) => {
    let last = Infinity;
    for (let n = 0; n < 24; n++) { // (the picture may be showing something else for a while: she watches and tries again)
      const p = await b.call('ground', [x, z]), s0 = await st(); if (s0.scene !== b.from && b.from) return; const d = Math.hypot(s0.player.at[0] - x, s0.player.at[2] - z); if (d < 1.3) return;
      if (Math.abs(last - d) < 0.05) await step(1.5); last = d;
      const x0 = Math.max(30, Math.min(W - 30, p.x)), y0 = Math.max(60, Math.min(H - 30, p.y));
      const near = Array.from({ length: 33 }, (_, i) => { const r = i ? 16 + 14 * Math.floor((i - 1) / 8) : 0, q = i * 0.785; return [x0 + Math.cos(q) * r, y0 + Math.sin(q) * r * 0.6]; }), way = Array.from({ length: 9 }, (_, i) => [x0 + (W / 2 - x0) * (i + 1) * 0.1, y0 + (H * 0.68 - y0) * (i + 1) * 0.1]);
      for (const [u, v] of [...near.slice(n % 3), ...way]) { if (u < 4 || v < 4 || u > W - 4 || v > H - 4) continue; const h = await b.top(u, v); if (!h.dom && !h.id) { await b.tap(u, v); break; } }
      await step(0.6); for (let t = 0; t < 14 && (await st()).player.walking; t += 0.4) await step(0.4);
    }
    if (b.onward) return; // only a point on the way: the next one counts
    throw new Stuck(`clicks on the ground do not lead to ${x},${z}: she stands at ${JSON.stringify((await st()).player.at)}`);
  };
  /** The cover is up: press its first button. */
  b.enter = async () => { if ((await st()).locked.includes('title')) { await step(1); await b.dom('option:begin'); await step(2); } };
  void touch;
  return b;
}

/**
 * What the pause page says (--goals). It is told every state the player looks at, four a second, and keeps what is said while which puzzle is open.
 * docs/GOALS.md names the lines for every puzzle. A fault is: an open puzzle without a line, or with one that is not in its row, for more than a second and
 * a half (whoever is lost needs longer than that to open the page), and another line after F5.
 */
export class Goals {
  constructor(say) { this.say = say; this.rows = []; this.faults = []; this.step = ''; this.bare = 0; this.plan = planned(); }
  seen(s) {
    const g = s.game ?? {}, scene = s.scene, goal = g.goal ?? null, puzzle = g.puzzle && !g.puzzle.startsWith('leaf:') ? g.puzzle : g.puzzle ?? null, l = this.last, t = s.sceneTime ?? 0;
    const may = this.plan[scene]?.[puzzle], bad = !puzzle ? null : !goal ? 'nothing' : may && !may.includes(goal) ? `“${goal}”, not ${may.map((x) => `“${x}”`).join(' or ')}` : null;
    if (!bad) this.since = undefined; else { if (this.since === undefined || t < this.since || l?.scene !== scene || l?.puzzle !== puzzle) this.since = t; if (t - this.since > 1.5) this.fault(scene, puzzle, bad); }
    if (l && l.scene === scene && l.goal === goal && l.puzzle === puzzle) return;
    this.last = { scene, goal, puzzle }; this.rows.push({ scene, at: t, step: this.step, puzzle, goal, open: g.open ?? [] });
    this.say?.(`        ${scene} ${t.toFixed(1).padStart(6)} s   ${(puzzle ?? '-').padEnd(18)} ${goal ? `“${goal}”` : '-'}${(g.open ?? []).length > 1 ? `   (open: ${g.open.join(' ')})` : ''}`);
  }
  sum(say) { for (const f of this.faults) say(`GOAL  ${f.x}  (step ${f.step})`); say(`goals: ${new Set(this.rows.map((r) => r.goal).filter(Boolean)).size} lines, ${new Set(this.rows.filter((r) => r.puzzle).map((r) => `${r.scene}/${r.puzzle}`)).size} puzzles, ${this.faults.length} faults`); }
  fault(scene, puzzle, what) { const x = `${scene} ${puzzle}: the pause page says ${what}`; if (!this.faults.some((f) => f.x === x)) { this.faults.push({ x, step: this.step }); this.say?.(`        FAULT ${x}`); } }
  /** The same line before and after F5? */
  again(a, z) { const p = a.game?.goal ?? null, q = z.game?.goal ?? null; if (a.scene === z.scene && p !== q && (a.game?.puzzle ?? null) === (z.game?.puzzle ?? null)) this.fault(a.scene, a.game?.puzzle ?? 'no puzzle', `${p ? `“${p}”` : 'nothing'} before F5 and ${q ? `“${q}”` : 'nothing'} after it`); }
}
/** docs/GOALS.md, rows of its tables: | place | puzzle, puzzle | goal.id | line | … → { a2s3: { puzzle: [line, …] } }. A puzzle may stand in several rows. */
function planned() {
  const f = path.join(root, 'docs/GOALS.md'), out = {}; if (!fs.existsSync(f)) return out;
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
    const c = l.split('|').slice(1, -1).map((x) => x.trim()); if (c.length < 4 || !/^(a\d(s\d|f)|prologue)$/.test(c[0])) continue;
    for (const p of c[1].replace(/`/g, '').split(/,\s*/).filter((x) => x && x !== '-')) ((out[c[0]] ??= {})[p] ??= []).push(c[3]);
  }
  return out;
}

/** A detour without a scene file, and dry.mjs was started with --stubs: an empty place with a way out (test/_detour-stub.ts). */
const isStub = (id) => /^a\d[a-z]$/.test(id ?? '') && id !== 'a2f' && !fs.existsSync(path.join(root, 'src/scenes', `${id}.ts`));
/** A place whose story has no list of steps plays itself: test/play/<scene>.mjs with play(b, o). */
const ownPlay = (id) => path.join(root, 'test/play', `${id}.mjs`);
export const playable = (id) => isFork(id) || isStub(id) || fs.existsSync(playFile(id)) || fs.existsSync(ownPlay(id));
/** Two different signs that lie on each other (tools/doubles.mjs), each pair once. */
const pairs = new Map();
/** At a fork: go on with the road (or the long way round) until a place begins. Returns the scene she is in then. For tools that play place after place. */
export async function throughForks(b, o = {}) {
  for (let s = (await b.st()).scene; ; s = (await b.st()).scene) { if (!isFork(s)) return s; await play(b, s, o); for (let t = 0; (await b.st()).scene === s; t++) { if (t > 40) throw new Stuck(`did not get out of ${s}`); await b.step(0.5); } }
}
/** Plays a whole file. o: detours (at a fork: the long way round), until (stop after step n), do ('step; step' instead of the file, or after step n of it), reload (F5 after every step), say (a line per step). */
export async function play(b, id, o = {}) {
  let n = 0; b.from = id;
  if (!fs.existsSync(playFile(id)) && fs.existsSync(ownPlay(id))) return (await import(ownPlay(id))).play(b, { say: o.say, reload: o.reload });
  const mine = o.do ? String(o.do).split(';').map((x) => x.trim()).filter(Boolean) : null, file = !mine || o.until ? stepsOf(id, o.detours).slice(0, o.until ? Number(o.until) : undefined) : [];
  const lines = [...file, ...(mine ?? [])];
  for (const [i, l] of lines.entries()) {
    const line = l.replace(/\s*&$/, ''); b.onward = /^walk/.test(line) && /^walk/.test(lines[i + 1] ?? '');
    n++;
    const t0 = Date.now(); if (b.goals) { b.goals.step = `${id} ${n} "${line}"`; b.goals.say?.(`  ${String(n).padStart(2)} ${line}`); } await b.sounds?.(line);
    try { await b.do(line); } catch (e) { await b.shot(`${id}-STUCK-${line}`); if (!(e instanceof Stuck) && !/unknown step/.test(e.message)) throw e; throw new Stuck(`${id}, step ${n} "${line}": ${e.message.split('\n')[0]}`); }
    o.say?.(`  ${String(n).padStart(2)} ${line}  (${Date.now() - t0} ms)`);
    if (o.pace) await b.step(Number(o.pace)); // somebody who looks and thinks: tools/audio-hear.mjs
    if (errors(b).length) throw new Stuck(`${id}, step ${n} "${line}": ${errors(b)[0]}`);
    if (b.hints && b.tips) for (const x of await b.tips()) { const k = [id, x.id, x.thing, x.a, x.b, x.line].join('|'); if (!b.hints.has(k)) b.hints.set(k, { scene: id, step: n, after: line, ...x }); }
    let two = b.doubles ? await b.doubles() : []; if (two.length) { await b.step(1.5); const still = await b.doubles(); two = two.filter((x) => still.includes(x)); } // (leaves that fly into the bag meet there)
    for (const x of two) { const key = `${id}: ${x.replace(/ at .*/, '')}`; if (!pairs.has(key)) pairs.set(key, `${id}, step ${n} "${line}": ${x}`); }
    await b.shot(`${id}-${line}`);
    if (line === l) await lookAround(b, id, o);
    if (o.reload && (o.reload === true || n >= Number(o.reload)) && l === line && !/^(wait|expect|until|look|leave)/.test(line) && !midway(await b.st())) {
      try { await reload(b); } catch (e) { throw e instanceof Stuck ? new Stuck(`${id}, after step ${n} "${line}": ${e.message}`) : e; } }
  }
  return n;
}
/** She holds a word, or leans over a pool: after a reload the hand is empty and she stands beside it. The next step would miss that. */
const midway = (s) => !!s.heard?.held || Object.entries(s).some(([k, v]) => k.startsWith('pool ') && v?.open);
/** Press F5 in the middle of everything: nothing may be lost. (The story may have gone on by itself meanwhile.) */
export async function reload(b) {
  await b.call('save');
  const a = await b.st(); await b.reopen(); await b.enter();
  try { await b.step(2.5); const e = await b.call('eye'); b.opening = e && { ...e, locked: (await b.st()).locked }; } catch { b.opening = null; } // the first picture: is she in it? (src/core/found.ts)
  await b.settle(); const z = await b.st(); b.goals?.again(a, z); const bad = (what) => { throw new Stuck(`reload lost ${what}`); };
  if (a.scene !== z.scene) bad(`the place: ${a.scene} -> ${z.scene}`);
  const gone = (l, m) => (l ?? []).filter((x) => !(m ?? []).includes(x)), leaves = gone(a.game?.bag, z.game?.bag), known = gone([...(a.game?.known ?? '')], [...(z.game?.known ?? '')]), words = Object.keys(a.words).filter((w) => a.words[w] && !z.words[w]);
  if (leaves.length) bad(`leaves ${leaves.join(' ')}`); if (known.length) bad(`signs ${known.join('')}`); if (words.length) bad(`the colour of ${words.join(' ')}`);
  if (a.ground >= 0.99 && z.ground < 0.5) bad(`the colour of the ground: ${a.ground} -> ${z.ground}`); // (white sky and white land until the end of the place: IV-2, 24 December)
  for (const x of a.game?.sets ?? []) { const y = z.game?.sets?.find((q) => q.id === x.id); if (!y || (x.done && !y.done) || (!x.done && !y.done && JSON.stringify([x.on, x.misses]) !== JSON.stringify([y.on, y.misses]))) bad(`the set ${x.id}: ${JSON.stringify([x.done, x.on, x.misses])} -> ${JSON.stringify(y && [y.done, y.on, y.misses])}`); }
  const flags = Object.keys(a.flags).filter((f) => a.flags[f] && !z.flags[f] && !/^(n\.|nud|told)/.test(f)); if (flags.length) bad(`flags ${flags.map((f) => `${f}: ${JSON.stringify(a.flags[f])} -> ${JSON.stringify(z.flags[f])}`).join(', ')}`);
}
/** Never thinks: picks up leaves and calls the fox until nothing is left to solve. Hints must lead to the end (GATE B11). */
export async function onlyFox(b, max = 240) { // (four questions for one puzzle: look, think, shall I?, done)
  let n = 0, quiet = 0; const from = (await b.settle(120)).scene;
  for (; n < max; ) {
    const s = await b.st(); if (s.scene !== from) break; const leaf = s.items.find((i) => i.active && i.onScreen && i.id.startsWith('leaf:'));
    if (leaf && n % 4 === 0) { try { await b.click(leaf.id); await b.settle(120); n++; continue; } catch (e) { if (!(e instanceof Stuck)) throw e; } }
    if (!s.game.puzzle) { if (++quiet > 14) break; await b.step(3); await b.settle(120); continue; } // something may still be going on (the old ending in the theatre takes 20 s, and the run ended there without a word)
    quiet = 0; n++; await b.do('help'); await b.step(6); await b.settle(120);
  }
  const z = await b.st(); return { calls: n, left: z.scene === from ? z.game.puzzle ?? null : null }; // gone on to the next place: nothing was left here
}
/** Understands nothing, remembers everything: how many times must it ask the wind? (GATE B5) `open` makes a fresh game. */
export async function guess(open, runs, each) {
  const tries = {};
  for (let r = 0; r < runs; r++) {
    const b = await open(), mem = {}; let quiet = 0; await b.settle();
    for (let guard = 0; guard < 160; guard++) { // leaves first, then blind hanging; anything that is no set of tags is left to the fox
      let s = await b.st(); const leaf = s.items.find((i) => i.active && i.onScreen && i.id.startsWith('leaf:')); if (leaf && guard % 3) { try { await b.click(leaf.id); await b.settle(); continue; } catch (e) { if (!(e instanceof Stuck)) throw e; } }
      s = await b.st(); const set = s.game.sets.find((x) => x.open && !x.done);
      const bag = set ? s.game.bag.filter((x) => !s.game.known.includes(x) || set.tags.some((t) => t.is.includes(x))) : []; // a word she knows comes back at once from a wrong tag: she needs no wind to see that
      if (!set || bag.length < set.tags.length) { if (s.game.puzzle) { quiet = 0; await b.do('help'); await b.step(5); } else if (++quiet > 4) break; else await b.step(3); await b.settle(); continue; }
      const seen = (mem[set.id] ??= { no: [], fixed: {} }), before = set.misses;
      let plan; for (let k = 0; k < 400; k++) { const pool = [...bag].sort(() => Math.random() - 0.5); plan = set.tags.map((t) => seen.fixed[t.id] ?? pool.pop()); if (new Set(plan).size === plan.length && !seen.no.some((x) => x.every((q, i) => q === null || q === plan[i]))) break; }
      for (let i = 0; i < set.tags.length; i++) { const now = (await b.st()).game.sets.find((x) => x.id === set.id); if (now.done || now.on[set.tags[i].id] === plan[i]) continue; await b.do(`hang ${plan[i]} ${set.id}/${set.tags[i].id}`); }
      await b.step(4); const s2 = await b.settle(), after = s2.game.sets.find((x) => x.id === set.id);
      if (after.done) { (tries[set.id] ??= []).push(after.tries); continue; }
      if (after.misses > before) { seen.no.push(plan); const gone = set.tags.findIndex((t) => after.on[t.id] === undefined); if (gone >= 0) { for (let i = 0; i < gone; i++) seen.fixed[set.tags[i].id] = plan[i]; seen.no.push(plan.map((q, i) => (i === gone ? q : null))); } }
    }
    await b.close(); each?.(r + 1, tries);
  }
  return Object.fromEntries(Object.entries(tries).map(([k, v]) => [k, { average: v.reduce((a, x) => a + x, 0) / v.length, min: Math.min(...v), max: Math.max(...v), solved: v.length }]));
}
/** Nonsense for so many seconds. Returns what the console said; afterwards nothing may be stuck. */
export async function wild(b, seconds, seed = 1) {
  const R = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000), [W, H] = b.size;
  for (let t = 0; t < seconds;) {
    const r = R(), x = R() * W, y = R() * H;
    if (r < 0.6) await b.tap(x, y); else if (r < 0.7) await b.key(['h', 'b', 'Escape', 'e', 'Space'][Math.floor(R() * 5)]);
    else if (r < 0.85) { const k = ['w', 'a', 's', 'd'][Math.floor(R() * 4)]; await b.key(k, 'down'); await b.step(0.6); await b.key(k, 'up'); t += 0.6; } else { const items = (await b.st()).items.filter((i) => i.active && i.onScreen); if (items.length) { const i = items[Math.floor(R() * items.length)]; await b.tap(i.x, i.y); } }
    if (R() < 0.3) await b.anyDom(R());
    await b.step(0.5); t += 0.5; if (errors(b).length) break;
  }
  for (let k = 0; k < 4 && (k === 0 || (await b.st()).locked.includes('ui')); k++) { await b.key('Escape'); await b.step(1); } // out of whatever page is open
  const s = await b.st();
  if (!errors(b).length) await b.settle(90);
  return { clicks: b.clicks, errors: errors(b), scene: s.scene, locks: s.locked };
}
const wideOf = (s) => [...String(s ?? '')].reduce((k, x) => k + (x.charCodeAt(0) > 0x2e80 ? 2 : 1), 0);
export function table(rows, cols, say) { const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => wideOf(r[c])))), pad = (s, n) => String(s ?? '') + ' '.repeat(Math.max(0, n - wideOf(s))); say(cols.map((c, i) => pad(c, w[i])).join('  ')); for (const r of rows) say(cols.map((c, i) => pad(r[c], w[i])).join('  ')); }
/** Both ledgers (docs/GATE.md §5) from the climb as it is now. guessTries comes from src/game/sets.ts. */
export async function ledger(b, guessTries, say) {
  const L = await b.call('signs'), P = await b.call('rows');
  say('\nSIGNS'); table(L.map((r) => ({ sign: r.sign, means: r.meaning, first: r.first, 'other clues': r.others.join(' '), 'on offer': r.known ? r.offered : '', confirmed: r.confirmed + (r.made ? ` = ${r.made}` : ''), 'used later': r.usedLater.join(' '), problem: r.problems.join('; ') })), ['sign', 'means', 'first', 'other clues', 'on offer', 'confirmed', 'used later', 'problem'], say);
  // How many unknown signs does she carry in her head at the same time? (B5: never more than 12)
  const most = (kind) => { const l = L.filter((r) => (r.script === 'kanji') === (kind === 'kanji') && r.known && r.made !== 'given'); let top = 0, at = ''; for (const r of l) { const open = l.filter((x) => x.met <= r.met && x.known > r.met); if (open.length > top) { top = open.length; at = open.map((x) => x.sign).join(''); } } return `${top}${top ? ` (${at})` : ''}`; };
  say(`\nmost unknown at the same time: kanji ${most('kanji')}, kana ${most('kana')}. Met but never confirmed: ${L.filter((r) => !r.known).map((r) => r.sign).join('') || 'none'}. Told, not solved: ${L.filter((r) => r.made === 'given').map((r) => r.sign).join('') || 'none'}`);
  const blind = (r) => { if (!r.tags) return ''; const pool = [...new Set(r.tags.flatMap((t) => t.is.slice(0, 1)))]; try { return guessTries(r.tags, pool, 400).toFixed(1); } catch { return '> 60000'; } };
  say('\nPUZZLES'); table(P.map((r) => ({ puzzle: r.id, verb: r.about?.verb ?? '?', needs: r.about?.needs ?? '', 'what the kanji does': r.about?.kanji ?? '-', 'funny wrong answer': r.about?.funny ?? '-', solved: r.solved ? 'yes' : 'no', sec: r.seconds, tries: r.tries ?? '', 'blind guesser': blind(r), help: r.hints })), ['puzzle', 'verb', 'needs', 'what the kanji does', 'funny wrong answer', 'solved', 'sec', 'tries', 'blind guesser', 'help'], say);
  const n = P.length, k = P.filter((r) => r.about?.kanji).length, no = P.filter((r) => !r.about).map((r) => r.id);
  say(`\n${n} puzzles, ${k} turn on a kanji (${n ? Math.round((100 * k) / n) : 0} %, GATE B6 wants 60).${no.length ? ` Without \`about\`: ${no.join(', ')}` : ''}`);
  return { signs: L, puzzles: P };
}
/** The whole climb: place after place as long as there are play files. */
/** The fourteen places with a light, src/game/flames.ts. */
const LIGHTS = ['a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a3s1', 'a3s2', 'a3s3', 'a3s4'];
/** The last window: she only looks, and somebody comes down the mountain, in any case (docs/design/fourteen-lights.md §6). */
async function arrives(b, say) {
  for (let t = 0; t < 320; t += 1) { const s = await b.st(); if (s.scene !== 'a4s4-home') return; const bad = errors(b); if (bad.length) throw new Stuck(`the last window: ${bad[0]}`); if (s.flags['home.came']) { say(`a4s4-home  he has come down after ${Math.round(s.sceneTime)} s, ${LIGHTS.filter((p) => s.flags[`flame.${p}`]).length} lights on his way`); return; } await b.step(1); }
  throw new Stuck(`the last window: nobody came. ${JSON.stringify((await b.st()).guest)}`);
}
export async function climb(b, o, say) {
  let total = 0;
  for (let guard = 0; guard < Number(o.places ?? 60); guard++) {
    const s = await b.st(); if (!s.scene || !playable(s.scene)) { say(`${s.scene}: no play file, stop here`); break; }
    if (o.saves && b.saved) { fs.mkdirSync(String(o.saves), { recursive: true }); await b.call('save'); fs.writeFileSync(path.join(String(o.saves), `${s.scene}.json`), JSON.stringify(Object.fromEntries(await b.saved()))); }
    if (o.flames && s.scene === 'a4s1') for (const p of LIGHTS) if (wants(o, p) && !s.flags[`flame.${p}`]) { await b.do(`flame ${p}`); say(`        the light of ${p}: found on a second visit`); }
    const t0 = Date.now(); total += await play(b, s.scene, o);
    for (let t = 0; (await b.st()).scene === s.scene && t < 20; t++) await b.step(0.5);
    say(`${s.scene}  done  ${((Date.now() - t0) / 1000).toFixed(0)} s${o.heap && b.heap ? `   ${await b.heap()}` : ''}`);
    if ((await b.st()).scene === 'a4s4-home') { await arrives(b, say); break; }
    if ((await b.st()).scene === s.scene) break;
  }
  return total;
}
/**
 * She walks from the mountain page to every place that is behind her, looks round, presses F5 there and goes back. A finished place must open calm: nobody
 * holds her, it does not send her on by itself, and she comes back to the very spot she left.
 */
export async function visits(b, ids, say) {
  const s0 = await b.settle(120), from = s0.scene, spot = (s) => s.player?.at ?? null, first = JSON.stringify(spot(s0)), bad = []; let n = 0;
  const all = ids.length ? ids : (await b.call('map')).places.map((p) => p.id).filter((id) => id !== from);
  for (const id of all) {
    const wrong = [], t0 = Date.now(); let s;
    try {
      await b.do(`visit ${id}`); s = await b.settle(60); if (s.scene !== id) wrong.push(`is in ${s.scene}`);
      for (let t = 0; t < 40 && !wrong.length; t += 2) { await b.step(2); s = await b.st(); if (s.scene !== id) wrong.push(`left by itself for ${s.scene} after ${t + 2} s`); }
      if (!wrong.length) { if (s.locked.length) wrong.push(`she is held: ${s.locked}`); const open = (s.game?.sets ?? []).filter((x) => x.open && !x.done).map((x) => x.id); if (open.length) wrong.push(`not finished: ${open.join(' ')}`); await reload(b); s = await b.st(); if (s.scene !== id) wrong.push(`after F5 in ${s.scene}`); }
      wrong.push(...errors(b)); await b.do('home'); s = await b.settle(120); if (s.scene !== from) wrong.push(`back in ${s.scene}, not in ${from}`); else if (JSON.stringify(spot(s)) !== first) { const p = spot(s), q = JSON.parse(first), d = p && q ? Math.hypot(p[0] - q[0], p[2] - q[2]) : 9; if (d > 0.3) wrong.push(`comes back ${d.toFixed(1)} m beside the spot she left`); }
    } catch (e) { wrong.push(`in ${(await b.st()).scene}: ${e.message}`); }
    n++; say(`${id}  ${wrong.length ? wrong.join(' · ') : 'calm'}  ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (wrong.length) { bad.push(id); if ((await b.st()).scene !== from) { try { await b.call('home'); await b.settle(120); } catch { /* the next visit says it */ } } }
  }
  say(`${n} visits from ${from}, ${bad.length ? `not calm: ${bad.join(' ')}` : 'all calm'}`); return bad;
}
/** The command line that both players share. session(scene, { fresh }) opens a game; needs(…) loads src/game/sets.ts. Returns the exit code. */
export async function command(o, { name, session: open, sets, say = (...a) => console.log(...a) }) {
  const vsay = o.verbose ? say : undefined, result = {}, hints = o.hints ? new Map() : null, session = async (...a) => Object.assign(await open(...a), { first: o.first, ...(goals ? { goals } : {}), ...(hints ? { hints } : {}) }), goals = o.goals ? new Goals(o.goals === 'quiet' ? null : say) : undefined; let code = 0;
  try {
    if (o.all) {
      const b = await session(null, { fresh: false }); if (o.load) await b.load(Object.entries(JSON.parse(fs.readFileSync(String(o.load), 'utf8'))));
      result.steps = await climb(b, { reload: o.reload, heap: o.heap, places: o.places, saves: o.saves, detours: o.detours, flames: o.flames, say: vsay }, say);
      if (o.leaks && b.leaks) { for (const l of await b.leaks()) say(l); await b.close(); return 0; }
      result.ledger = await ledger(b, (await sets()).guessTries, say); await b.close();
    } else if (o.visits) {
      const b = await session(null, { fresh: false }); await b.load(Object.entries(JSON.parse(fs.readFileSync(String(o.load ?? 'test/saves-whole/a4s3.json'), 'utf8'))));
      result.visits = await visits(b, [...(typeof o.visits === 'string' ? [o.visits] : []), ...o._], say); if (result.visits.length) code = 1; await b.close();
    } else if (o.steps) { // a list of steps of its own, test/play/<name>.txt, from a save
      const b = await session(null, { fresh: false }); await b.load(Object.entries(JSON.parse(fs.readFileSync(String(o.load ?? 'test/saves-whole-1/a4s1.json'), 'utf8')))); await b.settle();
      const n = await play(b, (await b.st()).scene, { do: stepsOf(String(o.steps)).join('; '), reload: o.reload, say: vsay }); say(`${o.steps}: ${n} steps, ${b.clicks} clicks${o.reload ? ', reloaded after every step' : ''}. OK`); await b.close();
    } else {
      const id = o._[0]; if (!id) { console.error(`which scene? node tools/${name}.mjs a1s1`); return 2; }
      if (o.random) {
        const runs = o.random === true ? 10 : Number(o.random); result.random = await guess(() => session(id, { fresh: true }), runs, (r, t) => vsay?.(`run ${r}`, JSON.stringify(t)));
        say(`${id}: blind guessing, ${runs} runs`); for (const [k, v] of Object.entries(result.random)) say(`  ${k}: ${v.average.toFixed(1)} tries on average (${v.min} to ${v.max}, ${v.solved} solved)`);
      } else if (o.wild) {
        const b = await session(id, { fresh: true }), sec = o.wild === true ? 60 : Number(o.wild), r = await wild(b, sec, Number(o.seed ?? 1));
        say(`${id}: ${sec} s of nonsense, ${r.clicks} clicks, ${r.errors.length} errors, scene ${r.scene}, locks [${r.locks}]`); for (const e of r.errors.slice(0, 5)) say('  ' + e); if (r.errors.length) code = 1; await b.close();
      } else if (o['help-only']) {
        const b = await session(id, { fresh: true }), r = await onlyFox(b, o.until ? Number(o.until) : undefined); say(`${id}: only the fox, ${r.calls} calls, left over: ${r.left ?? 'nothing'}`); if (r.left) code = 1; await b.close();
      } else {
        const b = await session(id, {}), n = await play(b, id, { until: o.until, do: o.do, reload: o.reload, detours: o.detours, flames: o.flames, say: vsay }), s = await b.st(); say(`${id}: ${n} steps, ${b.clicks} clicks, ${s.sceneTime} s of play${o.reload ? ', reloaded after every step' : ''}. OK`);
        if (o.ledger) result.ledger = await ledger(b, (await sets()).guessTries, say); if (o.keep) say(JSON.stringify(s.game, null, 1)); await b.close();
      }
    }
  } catch (e) { say(e instanceof Stuck ? `STUCK  ${e.message}` : e.stack); code = 1; }
  for (const x of pairs.values()) say(`TWO SIGNS IN ONE PLACE  ${x}`);
  if (goals) { goals.sum(say); if (goals.faults.length) code ||= 1; result.goals = goals.rows; }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(result, null, 1));
  if (hints) { fs.writeFileSync(String(o.hints), JSON.stringify([...hints.values()], null, 1)); say(`hints: ${hints.size} different ones -> ${o.hints}`); }
  return code;
}
