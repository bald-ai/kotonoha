// Prints the scores of all themes as lead sheets and puts them into docs/AUDIO.md between the two marks, so that what stands there is what is played: node tools/audio-score.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { THEMES } from '../src/audio/themes/index.ts';
import { READ } from '../src/audio/read.ts';

const FAMILY = [
  ['Title and prologue', ['title', 'prologue']], ['Act I, Stone', ['trailhead', 'shrine', 'grove', 'terraces', 'gate']], ['Act II, River', ['ferry', 'pools', 'theatre', 'garden', 'finale']],
  ['Act III, Lantern', ['cablecar', 'shops', 'robot', 'market']], ['Act IV, Summit', ['seasons', 'steles', 'elders', 'tree']], ['The letter, the credits, the room, everybody together', ['letter', 'credits', 'home', 'band']],
];
const names = (s) => s.split(/\s+/).filter((x) => x && x !== '?'), out = [];
const line = (t) => { const b = t.replace(/^=/, '').split('|').map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/^((?:pp|p|mp|mf|f|ff)\s+)?-(:[\d.]+)?$/, '$1·')); while (b.length > 1 && b.at(-1) === '·') b.pop(); return b.join(' | '); };
const silent = (t) => !/[A-G]/.test(t), seen = new Map(), chords = new Map();
for (const [title, ids] of FAMILY) {
  out.push(`### ${title}`, ''); const used = new Map();
  for (const id of ids) {
    const t = THEMES[id], lay = {}, playing = new Set(), secs = [...new Set([t.void ?? '', t.form, ...Object.values(t.moods ?? {}), ...(t.stages ?? []).map((x) => x[1])].flatMap(names))];
    for (const s of secs) for (const p of Object.keys(t.sec[s].p)) playing.add(p);
    for (const [k, p] of Object.entries(t.parts)) if (playing.has(k) && !(p.until < 7)) (lay[p.lay] ??= []).push(`${k}${p.in.startsWith('drum:') ? '' : ` (${p.in})`}`);
    out.push(`**${id}** · ${t.beats} beats at ${t.bpm} · ${t.key} · room: ${t.space}`, '', `order ${t.form}${t.void ? `; white world ${t.void}` : ''}${t.moods ? `; ${Object.entries(t.moods).map(([k, v]) => `${k}: ${v}`).join(', ')}` : ''}${t.stages ? `; from layer ${t.stages.map(([n, f]) => `${n}: ${f}`).join(', ')}` : ''}  `, Object.entries(lay).map(([n, p]) => `${n}: ${p.join(', ')}`).join(' · '), '', '```');
    for (const s of secs) {
      const x = t.sec[s], key = JSON.stringify(x); if (seen.has(key)) { if (seen.get(key) !== `${id} ${s}`) out.push(`${s.padEnd(3)} as in ${seen.get(key)}`); continue; } seen.set(key, `${id} ${s}`);
      out.push(`${s.padEnd(3)} ${x.ch ? x.ch.replace(/\s*\|\s*$/, '') : ''}${x.tempo ? `   (pace x${x.tempo})` : ''}`); if (x.ch) for (const c of x.ch.split(/[|\s]+/)) { const n = c.split(':')[0]; if (n) used.set(n, t.chords[n]); }
      const same = new Map(), back = [];
      for (const [p, v] of Object.entries(x.p)) { if (v[0] === '@' || (t.parts[p].in.startsWith('drum:') && v[0] !== '=')) back.push(v[0] === '@' ? `${p} ${v}` : p); else if (!silent(v)) { const l = line(v); same.set(l, [...(same.get(l) ?? []), p]); } }
      for (const [l, p] of same) out.push(`    ${p.join('+').padEnd(9)} ${l}`); if (back.length) out.push(`    with ${back.join(', ')}`);
    }
    out.push('```', '');
  }
  out.push(`Chords (bass : pad): ${[...used].map(([n, c]) => { const [b, , p] = c.split('/').map((q) => q.trim()); return `${n} = ${b.split(' ')[0]} : ${p}`; }).join(' · ')}`, '');
}
out.push('### Reading the letter', '', 'One word, one note (`=` is the chord that comes in with it):', '', '```'); const by = new Map(); for (const r of READ) by.set(r.line, [...(by.get(r.line) ?? []), r.note + (r.chord ? `=${r.chord}` : '')]); for (const [l, n] of by) out.push(`${l.padEnd(4)} ${n.join(' ')}`); out.push('```');
const f = new URL('../docs/AUDIO.md', import.meta.url), doc = readFileSync(f, 'utf8'), a = '<!-- scores: written by tools/audio-score.mjs -->', b = '<!-- end of scores -->', i = doc.indexOf(a), j = doc.indexOf(b);
if (i < 0 || j < 0) { console.log(out.join('\n')); console.error('marks not found in docs/AUDIO.md, printed instead'); process.exit(1); }
writeFileSync(f, doc.slice(0, i + a.length) + '\n\n' + out.join('\n') + '\n\n' + doc.slice(j)); console.log(`docs/AUDIO.md: ${out.length} lines of scores`);
