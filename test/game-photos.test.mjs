// Every photo in the notebook has a line of its own under it, in every place. Two of them once carried the name they have in the code ("d2you", "d2guest").
// A caption is a text (it has a space, or it is Japanese) or a name, and then the documents have pic.<name>.a. The dry player says the same while it plays (test/_hands.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from '../tools/strings.mjs';
import { load } from './_load.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'src/scenes'), { strings } = collect();
/** Calls whose name is only known while playing: every name they can have. A new one has to be entered here. */
const LATER = { 'a1s2.flow.ts': ['sea', 'stars'], 'a3s4.name.ts': ['Kateřina'] /* her own name, as it stands on the envelope */ };
/** (this.keep(…) and this.print(…) are helpers of a place itself: what they call is looked at.) Helpers that only pass on what somebody else has said; that somebody is looked at, too (.print). */
const PASSES = [/^\s*print\(id: string, caption: string/];
const isName = (s) => /^(?:[a-z][\w.-]*)?$/.test(s);

export function photos(text) {
  const out = [];
  for (const [i, line] of text.split('\n').entries()) {
    if (PASSES.some((r) => r.test(line))) continue;
    for (const m of line.matchAll(/(?<!\bthis)\.(keep|print)\(\s*(?:'((?:[^'\\]|\\.)*)'|`([^`]*)`|([A-Za-z_][\w.]*))\s*(?:,\s*(?:'((?:[^'\\]|\\.)*)'|`([^`]*)`|"([^"]*)"|str\('([\w.]+)'\)|([A-Za-z_][\w.]*)))?/g)) {
      if (m[1] === 'print' && m[2] === undefined) continue;              // printing something else than a photo (boxes in III-2)
      out.push({ line: i + 1, caption: m[8] ? (strings.get(m[8]) ?? '') : m[5] ?? m[6] ?? m[7] ?? (m[9] ? null : m[2] ?? null), name: m[2] ?? null });
    }
  }
  return out;
}

test('every photo that a place takes has a caption of its own', () => {
  let n = 0; const bad = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.ts')).sort()) for (const p of photos(fs.readFileSync(path.join(dir, f), 'utf8'))) {
    n++; const names = p.caption === null ? LATER[f] : [p.caption];
    if (!names) { bad.push(`${f}:${p.line} takes a photo whose name is made while playing: enter its names in LATER of this test`); continue; }
    for (const c of names) if (isName(c) && !strings.has(`pic.${c}.a`)) bad.push(`${f}:${p.line} takes the photo "${c}", and nobody has written pic.${c}.a: the notebook would show "${c}"`);
  }
  assert.ok(n > 40, `Error: only ${n} photos found, this test does not read the places any more`);
  assert.deepEqual(bad, [], `Error: photos without a caption\n${bad.join('\n')}`);
});
test('every empty corner of the album has its half sentence, and there is a photo that fills it', async () => {
  const { ALBUM } = await load('src/game/album.ts'), bad = [], own = new Map();
  for (const f of [...fs.readdirSync(dir)].filter((x) => x.endsWith('.ts'))) { const id = /^(prologue|a\d(?:s\d|[a-z]))/.exec(f)?.[1]; if (!id) continue; const l = own.get(id) ?? []; for (const p of photos(fs.readFileSync(path.join(dir, f), 'utf8'))) l.push(...(p.name ? [p.name] : LATER[f] ?? [])); own.set(id, l); }
  for (const [place, names] of Object.entries(ALBUM)) for (const n of names) { if (!strings.has(`pic.${n}.q`)) bad.push(`${place}: pic.${n}.q is missing`); if (!(own.get(place) ?? []).includes(n)) bad.push(`${place}: nobody takes the photo "${n}"`); }
  assert.deepEqual(bad, [], `Error: ${bad.join('\n')}`);
});
test('the test itself: a photo that has only its name is found', () => {
  assert.deepEqual(photos("g.keep(`guest${n}`, 'd2guest'); x.keep('moon'); y.keep('dear', 'Two metres. And then none.'); z.keep(kind);").map((p) => p.caption), ['d2guest', 'moon', 'Two metres. And then none.', null]);
});
