#!/usr/bin/env node
// Does the blindfold for sounds (tools/blindsound.mjs) hold? Plays the climb in Chrome with both blindfolds on, listens to every text that comes on the page and to
// every word painted on a canvas, turns every page of the notebook, and looks for a true Japanese sound that still stands there.
//
//   node tools/blindcheck.mjs --from /home/claude/playtests/mia/.heard.jsonl     only judges what a tester has really had on the screen (tools/play.mjs writes it)
//                                   --again   the same texts through the blindfold as it is NOW
//   tools/slot.sh node tools/blindcheck.mjs [--file dist/index.html] [--places 11] [--load save.json] [--shots dir] [--json file]
//
// Prints the words that were left alone although they could be Japanese (to be read by a person: "to", "no" and "me" are English here). Exit code 1 when one of
// them is a word or a syllable of the game's dictionary and not on the list of English words below.
import fs from 'node:fs';
import path from 'node:path';
import { blindfold, forPage, language, NAMES, sounds } from './blindsound.mjs';
import { args, boot } from './chrome.mjs';
import { root } from './build.mjs';
import { climb } from './player.mjs';

const o = args(), ENGLISH = new Set('a i me he she we be no so to go do on in an one ten here are more made take name same time home some gone done use sure men pen wine eye sea tea fire ripe side wide note page page game game came come late tofu ramen piano tomato banana pen santa opera sauna panda'.split(' '));
const say = (...a) => console.log(...a), heard = new Map(), want = Number(o.places ?? 11); let been = 0, book = false;
if (o.from) { for (const l of fs.readFileSync(String(o.from), 'utf8').trim().split('\n')) { const h = JSON.parse(l); if (o.again) h.to = h.kind === 1 ? sounds.encode(h.from) : sounds.prose(h.from); heard.set(`${h.kind}|${h.from}|${h.box}`, h); } } else await listen();
const { WORDS, KANA } = await language(root), dict = new Set([...WORDS.map((w) => w.romaji.toLowerCase()), ...WORDS.flatMap((w) => w.romaji.toLowerCase().split(/[ -]/)), ...KANA.map((k) => k.romaji).filter(Boolean)]);
const left = new Map(), all = [...heard.values()]; let n = 0;
for (const h of all) { if (/pencil/.test(h.box)) continue; if (h.kind === 1) n++; // (pencil: her own words) for (const w of h.to.toLowerCase().split(/[^a-zāīūēō']+/)) if (w && (dict.has(w) || (h.kind !== 0 && sounds.run(w)))) { const e = left.get(w) ?? { word: w, times: 0, where: h }; e.times++; left.set(w, e); } }
const bad = [...left.values()].filter((e) => !ENGLISH.has(e.word) || e.where.kind !== 0);
// The other way round: an English word that was swapped gives a sound away as well ("to" in a line of the narrator).
const words = (t) => t.split(/[^A-Za-zāīūēō'’]+/).filter(Boolean), lost = new Map();
for (const h of all) { if (h.kind !== 0 || h.from === h.to || /leaf-gloss/.test(h.box)) continue; const a = words(h.from), z = words(h.to); a.forEach((w, i) => { if (z[i] !== w && !NAMES.includes(w.toLowerCase()) && !new RegExp(`${w}-|-${w}`).test(h.from)) lost.set(w, h); }); }
say(`${all.length} different texts, ${n} of them in boxes for sounds, ${all.filter((h) => h.from !== h.to).length} changed`);
say(`left alone, English here: ${[...left.values()].filter((e) => !bad.includes(e)).map((e) => `${e.word} ${e.times}`).join(', ')}`);
for (const e of bad) say(`TRUE SOUND  ${e.word}  in "${e.where.from.slice(0, 80)}" -> "${e.where.to.slice(0, 80)}"  (.${e.where.box}, ${e.where.where})`);
for (const [w, h] of lost) { say(`ENGLISH SWAPPED  ${w}  in "${h.from.slice(0, 60)}" -> "${h.to.slice(0, 60)}"  (.${h.box}, ${h.where})`); bad.push(h); }
// (A run that has heard nothing proves nothing.)
const short = o.from ? n < 1 : been < want || !book || n < 100; say(o.from && short && !bad.length ? 'no Japanese sound has been on this screen yet' : short ? `NOT FINE: only ${been} of ${want} places, the notebook ${book ? 'read' : 'NOT read'}, ${n} sounds heard` : bad.length ? `NOT FINE: ${bad.length}` : `FINE: ${been} places, ${n} sounds, nobody can hear Japanese here`); process.exit(short || bad.length ? 1 : 0);

/** Plays, and writes down every text that comes on the screen. */
async function listen() {
  const bot = await import('./bot.mjs'), b = await bot.session(null, { hash: 'blind=7' }), { page } = b, shotDir = o.shots;
  await page.addInitScript(blindfold, await forPage(root)); await page.addInitScript(() => { globalThis.__listen = true; });
  const put = o.load ? JSON.parse(fs.readFileSync(String(o.load), 'utf8')) : {};
  await page.evaluate((x) => { localStorage.clear(); for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v); window.__k.store.open(); history.replaceState(null, '', location.pathname + '#manual&cut&cover&blind=7'); }, put); await page.reload(); await boot(page); await b.enter();
  const take = async (where) => { for (const [from, to, kind, box] of await page.evaluate(() => globalThis.__heard.splice(0))) { const k = `${kind}|${from}|${box}`; if (!heard.has(k)) heard.set(k, { from, to, kind, box, where }); } if (o.json) fs.writeFileSync(String(o.json), [...heard.values()].map((h) => JSON.stringify(h)).join('\n')); };
  const shot = async (n) => { if (shotDir) { fs.mkdirSync(o.shots, { recursive: true }); await page.evaluate(() => { window.__k.app.frame(0, true); }); await page.screenshot({ path: path.join(o.shots, `${n}.png`) }); } };
  const every = setInterval(() => { void take('?').catch(() => {}); }, 4000);
  try { await climb(b, { places: want, say: undefined }, (l) => { say(l); if (/  done  /.test(l)) been++; }); } catch (e) { say(String(e.stack ?? e).slice(0, 400)); }
  clearInterval(every); await take('climb');
  try {
  // the notebook, every page
  for (let t = 0; !(await page.locator('.nb-book').count()); t++) { if (t > 30) throw new Error('it does not open'); await b.step(1); await page.locator('[data-k="book"]').click({ timeout: 2000 }).catch(() => {}); await b.step(0.3); await page.waitForTimeout(400); }
  await b.step(1); await page.waitForTimeout(900);
  for (let t = 0; t < 40; t++) { const prev = page.locator('[data-k="option:prev"]:not([disabled])'); if (!(await prev.count())) break; await prev.click({ timeout: 5000 }).catch(() => {}); await b.step(0.9); await page.waitForTimeout(650); }
  for (let i = 0; i < 60; i++) { await take('notebook'); if (i < 14) await shot(`book-${String(i).padStart(2, '0')}`); const next = page.locator('[data-k="option:next"]:not([disabled])'); for (const w of await page.locator('.nb-page.l .nb-word').all()) { await w.click({ timeout: 2000 }).catch(() => {}); await b.step(0.1); } if (!(await next.count())) break; await next.click({ timeout: 5000 }).catch(() => {}); await b.step(0.9); await page.waitForTimeout(650); }
  await take('notebook'); book = true;
  } catch (e) { say(`the notebook was not read to its end: ${e.message.split('\n')[0]}`); }
  await b.close().catch(() => {});
}
