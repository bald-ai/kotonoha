#!/usr/bin/env node
// Every Japanese string of the game, with reading and meaning, and a hunt for strings that src/lang does not know.
//
//   node tools/lang-list.mjs                 write docs/LEDGER.md (all strings on record, letter proof, sign homes)
//   node tools/lang-list.mjs --check         look through src/ (except src/lang) and docs/acts for Japanese that is not on record
//   node tools/lang-list.mjs --check f.html  the same for a built page
//
// "On record" means: the string is in src/lang, or it can be cut completely into words that are. Everything else needs the language lead.
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = mkdtempSync(path.join(tmpdir(), 'kotonoha-list-'));
await build({ entryPoints: [path.join(root, 'src/lang/index.ts')], bundle: true, format: 'esm', outfile: path.join(dir, 'lang.mjs'), logLevel: 'silent', charset: 'utf8' });
const L = await import(pathToFileURL(path.join(dir, 'lang.mjs')).href);
rmSync(dir, { recursive: true, force: true });

/** text, how it is read, what it means, where it lives */
export const records = [];
const add = (kind, text, reading, meaning, where) => records.push({ kind, text, reading, meaning, where });
for (const k of L.KANJI) add('kanji', k.char, k.readings.map((r) => r.kana + (r.tail ? `(${r.tail})` : '')).join(', '), k.meanings.join('; '), `${k.scene}${k.tier === 'extra' ? ' (extra)' : ''}`);
for (const w of L.WORDS) {
  const where = [w.kanjiAt && `picture ${w.kanjiAt}`, w.kanaAt && `sound ${w.kanaAt}`].filter(Boolean).join(', ');
  if (w.kanji) add('word', w.kanji, `${w.kana} · ${w.romaji}`, w.meaning, where);
  add('word', w.kana, w.romaji, w.meaning, where);
}
for (const l of L.LINES) add('line', l.text, l.romaji || '(no sound)', l.meaning + (l.double ? ` // later: ${l.double}` : ''), `${l.scene}, ${l.who}`);
for (const l of L.LETTER) add('letter', L.lineText(l), L.lineRomaji(l), l.english, l.fold ? 'inside the fold' : l.echo ? `also ${l.echo.scene}: ${l.echo.where}` : 'the page');
add('letter', L.envelope().text, L.envelope().romaji, L.envelope().english, 'envelope, no name given');
add('letter', L.signature().text, L.signature().romaji, L.signature().english.join(' / '), 'foot of the page, no name given');
for (const c of L.CAST) add('name', c.name, c.romaji, c.says, 'a person');
add('name', L.TITLE.text, `${L.TITLE.kana} · ${L.TITLE.romaji}`, L.TITLE.meaning, 'the title');
for (const p of L.PHRASES) add('phrase', p.text, p.romaji, p.meaning, p.who);
for (const s of L.SOUNDS) { add('sound', s.kata, s.romaji, s.meaning, ''); if (s.once) add('sound', s.once, L.toRomaji(s.once), `${s.meaning} (once)`, ''); }
for (const e of L.ECHO) for (const r of e.results) add('pool', e.kana + (r.kanji ? ` ${r.kanji}` : ''), e.romaji, r.meaning, r.needsKanji ? `only with ${r.kanji}` : '');
for (const w of L.LOANWORDS) add('foreign', w.kata, w.romaji, w.english, w.tags.join(' '));
for (const s of L.SIGN_WORDS) add('sign', `${s.from} → ${s.to}`, s.romaji, s.meaning, `lamp ${s.how}`);
for (const p of L.STELE_PAIRS) for (const [k, ids] of [['from', p.from], ['to', p.to]]) { const r = L.carve(ids); add('stele', L.steleText(ids), r.ok ? r.romaji : '', r.ok ? r.english : '', `${p.id}, ${k}`); }
for (const t of L.TENDER) add('theatre', t.japanese, L.play(t.tiles).romaji, t.english, 'reward');
for (const n of [...L.PUPPETS, ...L.PROPS, ...L.SPOTS, ...L.ACTIONS, ...L.THEATRE_ADJS]) add('tile', n.kana, L.toRomaji(n.kana), Array.isArray(n.en) ? n.en[1] : n.en, 'Paper Theatre');
for (const n of [...L.STELE_NOUNS, ...L.STELE_ADJS, ...L.STELE_VERBS]) add('tile', n.kanji ?? n.kana, `${n.kana} · ${L.toRomaji(n.kana)}`, Array.isArray(n.en) ? n.en[1] : n.en, 'Steles');

// The long ways round (docs/EXPANSION.md): hiding places, counters, the till. Everything they can put together at run time.
for (const h of L.HIDEOUTS) { add('hide', h.kana, h.romaji, h.meaning, 'a2.bamboo'); for (const t of h.ta) add('hide', t, L.toRomaji(t), `${h.meaning}, with one た too many${L.TA_JOKES[t] ? ` (${L.TA_JOKES[t]})` : ''}`, 'a2.bamboo'); if (h.drops) add('hide', h.drops, L.toRomaji(h.drops), `${h.meaning}, with the wrong drops`, 'a2.bamboo'); for (const s of h.spots) add('hide', `${h.kana}の ${s}`, `${h.romaji} no ${L.toRomaji(s)}`, `${{ なか: 'in', うえ: 'on', した: 'under' }[s]} the ${h.meaning}`, 'a2.bamboo, a note'); }
for (const k of L.KATA_HIDEOUTS) add('hide', k.ta, L.toRomaji(k.ta), `${k.kata}, with one タ too many`, 'a2.bamboo, after Act III');
for (const n of L.TANUKI_NOTES) { add('hide', n.plates, '(た comes off)', n.meaning, 'a2.bamboo'); add('hide', n.keep, n.romaji, n.meaning, 'a2.bamboo'); }
for (const c of L.COUNTERS) c.says.forEach((s, i) => { const x = L.counted(c.sign, i + 1); add('count', x.kata, x.romaji, `${i + 1}: ${c.counts}`, `a3.office, ${c.sign}`); });
for (const t of L.LOST_THINGS) add('count', t.kata, t.romaji, `${t.meaning}, counted ${t.right.map((s) => `一${s}`).join(' or ')}`, 'a3.office');
for (const s of L.STEMS) for (const t of L.TILL_TAILS) { const f = L.flag(s.id, t); add('till', f.text, `${f.kana} · ${f.romaji}`, f.english, 'a4.teahouse'); }
for (const g of L.GUESTS) for (const t of ['ます', 'ません', 'ましょう']) { const f = L.flag('utai', t, g.id); add('till', f.text, f.romaji, f.english, 'a4.teahouse, one verb for all'); }

// ───────────────────────── the designers' own sign tables (docs/acts/act*.md), gathered in one place for GATE B5

export function plannedSigns() {
  const out = [];
  let names = [];
  try { names = readdirSync(path.join(root, 'docs/acts')).filter((f) => /^act\d\.md$/.test(f)).sort(); } catch { return out; }
  for (const f of names) {
    const lines = readFileSync(path.join(root, 'docs/acts', f), 'utf8').split('\n');
    const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
    for (let i = 0; i < lines.length; i++) {
      if (!/^\| ?Signs? /.test(lines[i])) continue;
      const head = cells(lines[i]);
      const col = (re) => head.findIndex((h) => re.test(h));
      const ok = col(/^(confirmed|judged)/i);
      if (ok < 0) continue;
      const back = col(/comes back/i);
      const seen = head.map((h, k) => k).filter((k) => k > 0 && k !== ok && k !== back);
      for (let j = i + 2; j < lines.length && lines[j].startsWith('|'); j++) {
        const c = cells(lines[j]);
        out.push({ act: f.slice(3, 4), sign: c[0], seen: seen.map((k) => c[k]).filter(Boolean).join(' · '), confirmed: c[ok], back: back < 0 ? '' : c[back] });
      }
    }
  }
  return out;
}

// ───────────────────────── check

const squeeze = (s) => s.replace(/[\s\u2009\u3000、。！？…・「」『』（）()→·|]/g, '');
const known = new Set(records.flatMap((r) => [squeeze(r.text), ...r.text.split(/[\s、。！？…→]+/).map(squeeze)]).filter(Boolean));
for (const n of L.knownNames()) known.add(n.kana);
for (const c of ['一つ', '二つ', '三つ', '四つ', '五つ', 'ふたつ', 'みっつ', 'です', 'ます', 'た', 'か', 'ね', 'よ', 'だ', 'は', 'が', 'を', 'に', 'へ', 'と', 'も', 'の', 'で', 'より', 'から', 'さん', 'ー', 'っ']) known.add(c);
const longest = Math.max(...[...known].map((k) => k.length));

/** Can the text be cut into strings on record? Single kana count too: a lone sign is always allowed. */
function onRecord(text) {
  const s = squeeze(text);
  if (s === '' || known.has(s)) return true;
  const ok = new Array(s.length + 1).fill(false);
  ok[0] = true;
  for (let i = 1; i <= s.length; i++) for (let n = Math.min(i, longest); n >= 1 && !ok[i]; n--) if (ok[i - n] && known.has(s.slice(i - n, i))) ok[i] = true;
  return ok[s.length];
}
const JP = /[々぀-ヿ一-鿿][々぀-ヿ一-鿿、。！？…・ \u2009\u3000]*/g;

function* files(p) {
  if (!statSync(p).isDirectory()) return yield p;
  for (const f of readdirSync(p)) if (!['node_modules', 'demo'].includes(f)) yield* files(path.join(p, f));
}

const args = process.argv.slice(2);
if (args.includes('--check')) {
  const given = args.filter((a) => !a.startsWith('--')).map((a) => path.resolve(a));
  const list = given.length ? given : [...files(path.join(root, 'src')), ...(() => { try { return [...files(path.join(root, 'docs/acts'))]; } catch { return []; } })()].filter((f) => !f.includes('/src/lang/'));
  let bad = 0;
  for (const f of list.filter((x) => /\.(ts|md|html|css)$/.test(x))) {
    const seen = new Set();
    readFileSync(f, 'utf8').split('\n').forEach((lineText, i) => {
      for (const m of lineText.matchAll(JP)) {
        const t = m[0].trim();
        // sign lists (stroke data, charts) are not text; one or two loose signs are not text either
        if (t.length > 60 || squeeze(t).length < 2 || seen.has(t) || onRecord(t)) continue;
        seen.add(t);
        bad++;
        console.log(`${path.relative(root, f)}:${i + 1}  ${t}`);
      }
    });
  }
  console.log(bad === 0 ? 'every Japanese string is on record' : `${bad} strings are not on record: the language lead has to look at them`);
} else if (!args.includes('--quiet')) {
  const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');
  const table = (kinds, title, note = '') => `\n## ${title}\n${note}\n| Japanese | Read | Means | Where |\n|---|---|---|---|\n${records.filter((r) => kinds.includes(r.kind)).map((r) => `| ${esc(r.text)} | ${esc(r.reading)} | ${esc(r.meaning)} | ${esc(r.where)} |`).join('\n')}\n`;
  const proof = L.letterProof(L.SPINE);
  const once = new Set();
  const rows = proof.filter((p) => !once.has(p.word) && once.add(p.word)).map((p) => `| ${p.text} | ${p.kanji.map((k) => `${k.char} ${k.at ?? '—'}`).join(', ') || '(kana)'} | ${p.sound ?? '—'} | ${L.kanaHome(L.word(p.word)) ?? '—'} |`);
  const homes = L.PLACES.map((p) => { const n = L.newIn(p.id); return `| ${p.title} | ${n.kanji.join(' ') || '–'} | ${n.signs.join(' ') || '–'} | ${n.words.filter((w) => !w.secret).map((w) => w.kana).join(' · ') || '–'} |`; });
  const md = `# LEDGER.md: every Japanese string on record

Made by \`node tools/lang-list.mjs\` from src/lang. Do not edit. **Contains the ending.**
Strings that are not here do not belong on the screen: \`node tools/lang-list.mjs --check\` finds them.
What the player really met, where and how often, is recorded while playing: \`ledger()\` in src/game/lexicon.ts.

${records.length} entries.

## Signs she has to work out: met, confirmed, used again
Gathered from the act designs. GATE B5: at least two situations before a sign is confirmed, and one place later where it comes back.

| Act | Sign | Met in | Confirmed | Comes back |
|---|---|---|---|---|
${plannedSigns().map((r) => `| ${r.act} | ${r.sign} | ${r.seen} | ${r.confirmed} | ${r.back} |`).join('\n')}

## What is new in each place
| Place | Pictures | Signs with a sound | Words |
|---|---|---|---|
${homes.join('\n')}

## The Letter: where every word was met
On the twelve-place spine; the last column is its home in the full game.

| Word | Its kanji | Its sound | Sound, full game |
|---|---|---|---|
${rows.join('\n')}
${table(['letter'], 'The Letter')}${table(['line'], 'What characters say')}${table(['name'], 'Names')}${table(['phrase'], 'Phrases and signs')}${table(['kanji'], 'Kanji')}${table(['word'], 'Words')}${table(['tile', 'theatre', 'stele'], 'Tiles and sentences')}${table(['pool'], 'Echo Pool')}${table(['foreign', 'sign'], 'Foreign words')}${table(['sound'], 'Sound words')}${table(['hide'], 'Hiding in the bamboo')}${table(['count'], 'Counting lost things')}${table(['till'], 'The till of the tea house')}`;
  writeFileSync(path.join(root, 'docs/LEDGER.md'), md);
  console.log(`docs/LEDGER.md: ${records.length} strings`);
}
