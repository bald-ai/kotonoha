#!/usr/bin/env node
// What two testers behind the blindfold have learnt (docs/playtests/LEARN.md): reads their notes and turns signs and sounds back into the real ones.
//
//   node tools/learned.mjs mia tom            one table, sign by sign: the last word of each about it, and where it was said
//   node tools/learned.mjs mia --notes        her notes about signs in order, with place, time and the real sign behind each
import fs from 'node:fs';
import path from 'node:path';
import { language, sounds } from './blindsound.mjs';
import { args } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), HOME = process.env.KOTONOHA_PLAYTESTS ?? '/home/claude/playtests', { KANA, KANJI, blindGlyph } = await language(root), back = new Map();
for (const c of [...KANA.map((k) => k.char), ...KANJI.map((k) => k.char)]) if (!back.has(blindGlyph(c))) back.set(blindGlyph(c), c); // (the sign that is met first wins)
const real = (t) => [...t].map((c) => back.get(c) ?? c).join(''), JA = /[\u3040-\u30ff\u3400-\u9fff]+/;
const WORD = /\b(KNOW|GUESS|NO|KEPT|LOST|READ AGAIN|SOLVED WITHOUT UNDERSTANDING)\b:?\s*/g;
function notes(name) {
  const f = path.join(HOME, name, '.trace.jsonl'), out = []; if (!fs.existsSync(f)) return out;
  for (const l of fs.readFileSync(f, 'utf8').trim().split('\n')) {
    const r = JSON.parse(l); if (r.cmd !== 'note' || !r.text) continue; const cut = [...r.text.matchAll(WORD)];
    cut.forEach((m, i) => { const text = r.text.slice(m.index + m[0].length, cut[i + 1]?.index).trim(), signs = [...text.matchAll(new RegExp(JA, 'g'))].map((x) => x[0]); out.push({ kind: m[1], text, sign: signs[0] ? real(signs[0]) : '', seen: signs[0] ?? '', signs: signs.map(real), place: r.scene, t: r.t }); });
  }
  return out;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, say = (...a) => console.log(...a);
if (o.notes) { for (const n of o._.flatMap(notes)) say(`${clock(n.t)}  ${n.place}  ${n.kind}  ${n.signs.join(' ')}  | ${n.text.replace(new RegExp(JA, 'g'), (x) => `${real(x)}(${x})`).replace(/says ([a-z]+)/g, (_m, s) => `says ${sounds.decode(s)}(${s})`)}`); process.exit(0); }
const rows = new Map(); for (const who of o._) for (const n of notes(who)) for (const s of n.kind === 'KEPT' || n.kind === 'LOST' || n.kind === 'NO' ? n.signs : [n.sign]) { if (!s) continue; const r = rows.get(s) ?? rows.set(s, {}).get(s); (r[who] ??= []).push(n); }
say(['sign', 'meaning', ...o._].join(' | '));
for (const [s, r] of rows) say([s, (KANJI.find((k) => k.char === s)?.meanings[0]) ?? KANA.find((k) => k.char === s)?.romaji ?? '', ...o._.map((w) => (r[w] ?? []).map((n) => `${n.kind}@${n.place}${n.kind === 'KNOW' || n.kind === 'GUESS' ? ` "${n.text.replace(JA, '').slice(0, 40).trim()}"` : ''}`).join('; '))].join(' | '));
