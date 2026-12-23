import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { THEMES, LAYERS } = await load('src/audio/themes/index.ts');
const { chord, changes, parse, pitch, length } = await load('src/audio/score.ts');
const { Orchestra, Rack, BLOCK } = await load('src/audio/orchestra.ts');
const { SCENES, CUES, SFX, LOOPS } = await load('src/audio/names.ts');
const { SOUNDS, LOOP_SOUNDS } = await load('src/audio/sfx.ts');
const { cueSound } = await load('src/audio/cues.ts');

const forms = (th) => [th.form, th.void ?? '', ...Object.values(th.moods ?? {})].join(' ').split(/\s+/).filter(Boolean);

test('every place has music, and every bar of every part adds up', () => {
  for (const id of SCENES) {
    const th = THEMES[id]; assert.ok(th, `no theme for ${id}`); const scale = th.scale.split(' ').map((x) => pitch(x + '4')[0] % 12), dict = Object.fromEntries(Object.entries(th.chords).map(([k, v]) => [k, chord(v)]));
    for (const n of new Set(forms(th))) {
      const s = th.sec[n]; assert.ok(s, `${id}: the form names ${n}, which does not exist`); const bars = s.ch ? length(s.ch) : 0; if (s.ch) changes(s.ch, th.beats, dict, `${id}/${n}`);
      for (const [p, t] of Object.entries(s.p)) {
        const d = th.parts[p]; assert.ok(d, `${id}/${n}: no player ${p}`);
        if (t[0] === '@') { const k = /^@(\S+)/.exec(t)[1]; assert.ok(k === 'pad' || th.pats[k], `${id}/${n}.${p}: no pattern ${k}`); assert.ok(bars, `${id}/${n}.${p}: a pattern needs chords`); continue; }
        if (d.in.startsWith('drum:') && t[0] !== '=') { assert.match(t, /^[Xxo,.\s/|]+$/, `${id}/${n}.${p}`); continue; }
        parse(t.replace(/^=/, ''), th.beats, scale, `${id}/${n}.${p}`); if (bars) assert.equal(length(t), bars, `${id}/${n}.${p}: bars`);
      }
    }
  }
});

test('the more words are back, the more people play, up to all seven layers', () => {
  for (const id of SCENES) { const th = THEMES[id], lays = new Set(); for (const n of th.form.split(/\s+/)) for (const p of Object.keys(th.sec[n].p)) lays.add(th.parts[p].lay); assert.ok(lays.size >= 5, `${id} has only ${lays.size} layers`); assert.ok(Math.max(...lays) <= LAYERS, id); }
});

test('the letter theme is hidden in every act at its own pitch, one phrase each, and is whole only at the end', () => {
  const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const line = (th, part) => th.form.split(/\s+/).map((n) => th.sec[n].p[part]).filter(Boolean).map((t) => (t.match(/[A-G][#b]?(?=\d)/g) ?? []).map((x) => PC[x]).join(' '));
  const phrase = { ki: 'D A B F# E B D E', sho: 'D A B D B A F# E F#', ten: 'F# E D C# B A F#', ketsu: 'D A B F# E' }, pc = (s) => s.split(' ').map((x) => PC[x]).join(' ');
  const has = (id, part, p) => line(THEMES[id], part).some((l) => l.includes(pc(phrase[p])));
  assert.ok(has('trailhead', 'letter', 'ki'), 'Act I'); assert.ok(has('ferry', 'letter', 'sho'), 'Act II'); assert.ok(has('shops', 'letter', 'ten'), 'Act III'); assert.ok(has('market', 'letter', 'ten'), 'market'); assert.ok(has('steles', 'letter', 'ketsu'), 'Act IV');
  const whole = pc(`${phrase.ki} ${phrase.sho}`); assert.ok(line(THEMES.letter, 'box').some((l) => l.startsWith(whole) && l.includes(pc(phrase.ten)) && l.endsWith(pc('D A B F# E D'))), 'whole in the letter');
  for (const id of ['steles', 'seasons', 'summit', 'elders']) for (const s of Object.values(THEMES[id]?.sec ?? {})) { if (!s.p.letter) continue; const ev = parse(s.p.letter, THEMES[id].beats, [], id); ev.forEach((e, i) => { const n = ev[i + 1]; if (i && ev[i - 1].m % 12 === 6 && e.m % 12 === 4) assert.ok(!n || n.m % 12 !== 2 || n.b - e.b - e.d > 2, `${id}: the last note belongs to the letter`); }); }
});

test('themes render: no gaps in the numbers, no clipping, no standing current', () => {
  const sr = 12000, rack = new Rack(sr), b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK));
  for (const id of SCENES) for (const layers of [0, LAYERS]) {
    const o = new Orchestra(THEMES[id], sr, rack, { seed: 2, layers }); let peak = 0, sum = 0, e = 0, n = 0;
    for (let i = 0; i < 2.5 * sr; i += BLOCK) { o.render(...b); for (const c of b.slice(0, 2)) for (const x of c) { assert.ok(Number.isFinite(x), `${id}: not a number`); peak = Math.max(peak, Math.abs(x)); sum += x; e += x * x; n++; } }
    assert.ok(peak < 0.95, `${id} at ${layers}: peak ${peak}`); assert.ok(e / n > 1e-8, `${id} at ${layers} is silent`); assert.ok(Math.abs(sum / n) < 2e-3, `${id}: dc`);
  }
});

test('every effect, loop and cue exists and is sane', () => {
  const sr = 12000, fine = (ch, what) => { let p = 0; for (const c of ch) for (const x of c) { assert.ok(Number.isFinite(x), what); p = Math.max(p, Math.abs(x)); } assert.ok(p > 0.0005 && p < 0.8, `${what}: peak ${p}`); };
  for (const n of SFX) { const keys = ['step', 'land', 'say'].includes(n) ? Object.keys(SOUNDS).filter((k) => k.startsWith(n + ':')) : [n]; assert.ok(keys.length && keys.every((k) => SOUNDS[k]), `no recipe for ${n}`); for (const k of keys) { const s = SOUNDS[k].make(sr, 0); fine([s.l], k); } }
  for (const n of LOOPS) { assert.ok(LOOP_SOUNDS[n], n); } fine(LOOP_SOUNDS.river(sr), 'river');
  const rack = new Rack(sr); for (const n of CUES) { if (n === 'wind' || n === 'treelight') continue; const g = cueSound(n, 'ferry', 1, sr, rack); let r; do r = g.next(); while (!r.done); fine(r.value, n); }
});

test('without a browser (or without sound) every call is a quiet no-op', async () => {
  const { audio } = await load('src/audio/index.ts'); audio.init(); audio.scene('grove', { layers: 1, of: 4 }); audio.layers(2, 4); audio.mood('night'); audio.cue('word'); audio.sfx('step', { on: 'snow' }); audio.loop('river', 1); audio.brush(0.5); audio.brush(0); audio.intensity(1); audio.hush(0); audio.scene(null);
  assert.equal(audio.settings({ music: 0.3 }).music, 0.3);
});
