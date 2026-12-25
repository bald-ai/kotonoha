import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { THEMES, LAYERS } = await load('src/audio/themes/index.ts');
const { chord, changes, parse, pitch, length } = await load('src/audio/score.ts');
const { Orchestra, Rack, BLOCK } = await load('src/audio/orchestra.ts');
const { SCENES, CUES, SFX, LOOPS } = await load('src/audio/names.ts');
const { SOUNDS, LOOP_SOUNDS } = await load('src/audio/sfx.ts');
const { piece } = await load('src/audio/cues.ts');
const { READ } = await load('src/audio/read.ts');
const { Biquad } = await load('src/audio/dsp.ts');
const { impulse } = await load('src/audio/space.ts');
const { beatsOf, tuneLine } = await load('src/audio/kana.ts');
const { LETTER } = await load('src/lang/letter.ts');

const forms = (th) => [th.form, th.void ?? '', ...Object.values(th.moods ?? {})].join(' ').split(/\s+/).filter((x) => x && x !== '?');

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
  for (const id of SCENES) { const th = THEMES[id], lays = new Set(); for (const n of th.form.split(/\s+/)) for (const p of Object.keys(th.sec[n].p)) lays.add(th.parts[p].lay); assert.ok(lays.size >= (['seasons', 'credits', 'home'].includes(id) ? 1 : 5), `${id} has only ${lays.size} layers`); assert.ok(Math.max(...lays) <= LAYERS, id); }
});

test('somebody has the tune in every section, however many words are back and whatever the band wears', () => {
  const sr = 1000, rack = new Rack(sr), b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)); // (nobody listens: only who plays what)
  for (const id of ['trailhead', 'shrine', 'grove', 'terraces', 'gate', 'ferry', 'pools', 'theatre', 'garden', 'bamboo', 'cablecar', 'shops', 'market', 'steles']) for (const layers of [1, 4, 5, 7]) {
    const o = new Orchestra(THEMES[id], sr, rack, { seed: layers, layers }), sing = new Set([...'solo mel day night tree1 riff sing hi'.split(' '), ...(THEMES[id].front?.[1] ?? '').split(' ')]), secs = []; o.log = (t, n) => secs.push({ t, n, k: 0 }); o.onNote = (t, p) => { if (sing.has(p) && secs.length) secs.at(-1).k++; };
    for (let i = 0; i < 400 * sr; i += BLOCK) o.render(...b); secs.pop(); for (const s of secs) assert.ok(s.k > 2 || /^O/.test(s.n), `${id} with ${layers} layers: nobody has the tune in ${s.n} at ${s.t.toFixed(0)} s`);
  }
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

test('no tune of ours runs along a carol or another well-known song (8 notes or more, whatever the key and the rhythm)', () => {
  const KNOWN = { jingleBells: 'E4 E4 E4 E4 E4 E4 E4 G4 C4 D4 E4', jingleVerse: 'G3 E4 D4 C4 G3 G3 G3 G3 E4 D4 C4 A3', silentNight: 'G4 A4 G4 E4 G4 A4 G4 E4 D5 D5 B4 C5 C5 G4', deckTheHalls: 'G4 F4 E4 D4 C4 D4 E4 C4 D4 E4 F4 D4 E4 D4 C4 B3 C4', joyToTheWorld: 'C5 B4 A4 G4 F4 E4 D4 C4 G4 A4 A4 B4 B4 C5', tannenbaum: 'G3 C4 C4 C4 D4 E4 E4 E4 D4 E4 F4 B3 D4 C4', weWishYou: 'G3 C4 C4 D4 C4 B3 A3 A3 A3 D4 D4 E4 D4 C4 B3 G3', rudolph: 'G4 A4 G4 E4 C5 A4 G4 G4 A4 G4 A4 G4 C5 B4', frosty: 'G4 E4 F4 G4 C5 B4 C5 D5 C5 B4 A4 G4', letItSnow: 'G3 G3 G4 G4 F4 E4 D4 C4 G3', firstNoel: 'E4 D4 C4 D4 E4 F4 G4 A4 B4 C5 B4 A4 G4', holyNight: 'E4 E4 E4 G4 G4 A4 A4 F4 A4 C5 G4 G4 E4 D4 C4 E4 F4 G4 F4 D4 C4', manger: 'G4 G4 F4 E4 E4 D4 C4 C4 B3 A3 G3', hark: 'G3 C4 C4 B3 C4 E4 E4 D4 G4 G4 G4 F4 E4 D4 E4', godRest: 'A3 A3 E4 E4 D4 C4 B3 A3 G3 A3 B3 C4 D4 E4', wenceslas: 'C4 C4 C4 D4 C4 C4 G3 A3 G3 A3 B3 C4 C4', adeste: 'C4 C4 G3 C4 D4 G3 E4 D4 E4 F4 E4 D4 C4', angels: 'E4 E4 E4 G4 G4 F4 E4 E4 D4 E4 G4 E4 D4 C4', gloria: 'G4 A4 G4 F4 E4 F4 G4 F4 E4 D4 E4 F4 E4 D4 C4 D4', greensleeves: 'A4 C5 D5 E5 F5 E5 D5 B4 G4 A4 B4 C5 A4 A4 G#4 A4 B4 G#4 E4', whiteChristmas: 'E4 F4 E4 D#4 E4 F4 F#4 G4', lastChristmas: 'D5 D5 C5 G4 D5 D5 E5 C5 A4', sakura: 'A4 A4 B4 A4 A4 B4 A4 B4 C5 B4 A4 B4 A4 F4', akatombo: 'G3 C4 C4 D4 E4 G4 C5 A4 G4 A4 C4 C4 D4 E4', furusato: 'C4 C4 C4 D4 E4 D4 E4 E4 F4 G4', twinkle: 'C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4', auldLangSyne: 'C4 F4 F4 F4 A4 G4 F4 G4 A4 F4 F4 A4 C5 D5', myBonnie: 'G3 E4 D4 C4 D4 C4 A3 G3 E3', amazingGrace: 'G3 C4 E4 C4 E4 D4 C4 A3 G3', rainbow: 'C4 C5 B4 G4 A4 B4 C5 C4 A4 G4', edelweiss: 'E4 G4 D5 C5 G4 F4 E4 E4 E4 F4 G4 A4 G4', moonRiver: 'G4 D5 C5 B4 A4 G4 F4 G4 C4' };
  const steps = (m) => m.slice(1).map((x, i) => x - m[i]), known = Object.entries(KNOWN).map(([n, t]) => [n, steps(t.split(' ').map((x) => pitch(x)[0]))]);
  for (const id of SCENES) { const th = THEMES[id], scale = th.scale.split(' ').map((x) => pitch(x + '4')[0] % 12); for (const n of new Set(forms(th))) for (const [p, t] of Object.entries(th.sec[n].p)) {
    if (t[0] === '@' || (th.parts[p].in.startsWith('drum:') && t[0] !== '=')) continue; const a = steps(parse(t.replace(/^=/, ''), th.beats, scale).filter((e) => !e.roll).map((e) => e.m));
    for (const [song, b] of known) for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { let l = 0; while (i + l < a.length && j + l < b.length && a[i + l] === b[j + l]) l++; assert.ok(l < 7 || b.slice(j, j + l).every((x) => x === 0), `${id}/${n}.${p} runs along ${song} for ${l + 1} notes`); }
  } }
});

test('themes render: no gaps in the numbers, no clipping, no standing current', () => {
  const sr = 8000, rack = new Rack(sr), b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK));
  for (const id of SCENES) for (const layers of [0, LAYERS]) {
    const o = new Orchestra(THEMES[id], sr, rack, { seed: 2, layers }); let peak = 0, sum = 0, e = 0, n = 0;
    for (let i = 0; i < (layers ? 2.5 : 1) * sr; i += BLOCK) { o.render(...b); for (const c of b.slice(0, 2)) for (const x of c) { assert.ok(Number.isFinite(x), `${id}: not a number`); peak = Math.max(peak, Math.abs(x)); sum += x; e += x * x; n++; } }
    assert.ok(peak < 0.95, `${id} at ${layers}: peak ${peak}`); assert.ok(e / n > 1e-8, `${id} at ${layers} is silent`); assert.ok(Math.abs(sum / n) < 2e-3, `${id}: dc`);
  }
});

test('every effect, loop and cue exists and is sane', () => {
  const sr = 8000, fine = (ch, what) => { let p = 0; for (const c of ch) for (const x of c) { assert.ok(Number.isFinite(x), what); p = Math.max(p, Math.abs(x)); } assert.ok(p > 0.0005 && p < 0.8, `${what}: peak ${p}`); };
  for (const n of SFX) { const keys = ['step', 'land', 'say', 'touch', 'answer'].includes(n) ? Object.keys(SOUNDS).filter((k) => k.startsWith(n + ':')) : [n]; assert.ok(keys.length && keys.every((k) => SOUNDS[k]), `no recipe for ${n}`); for (const k of keys) { const s = SOUNDS[k].make(sr, 0); fine([s.l], k); } }
  for (const n of LOOPS) { assert.ok(LOOP_SOUNDS[n], n); fine(LOOP_SOUNDS[n](sr), `loop ${n}`); }
  const rack = new Rack(sr); for (const k of [...CUES.map((n) => `cue/${n}/river/1`), 'beat/か/river', 'beat/が/lantern', 'beat/っ/stone', 'tune/アナタへ/lantern/box', 'tune/キャロルへ/lantern/all', 'read/0/stone', 'read/dai/stone']) { const g = piece(k, sr, rack), whole = !k.startsWith('cue/') || /word|found|tegami/.test(k); let r, n = 0; do r = g.next(); while (!r.done && (whole || n++ < 2)); if (r.done && k !== 'beat/っ/stone') fine(r.value, k); }
});

test('a room is as loud at half the sample rate as at the whole one, or the tools measure another game than she hears', () => {
  const gain = (id, sr) => { const h = impulse(id, sr)[0]; let q = 0, n = 0; for (let f = 250; f < 2000; f += 50) { const w = (2 * Math.PI * f) / sr; let c = 0, s = 0; for (let i = 0; i < h.length; i++) { c += h[i] * Math.cos(w * i); s += h[i] * Math.sin(w * i); } q += c * c + s * s; n++; } return 10 * Math.log10(q / n); };
  for (const id of ['snow', 'room']) { const a = gain(id, 12000), b = gain(id, 24000); assert.ok(Math.abs(a - b) < 1.6, `${id}: ${a.toFixed(1)} dB at 12 kHz, ${b.toFixed(1)} at 24`); assert.ok(b < 6, `${id} is too wet: ${b.toFixed(1)} dB`); }
});

test('a laptop, which plays nothing below 180 Hz, still has the heart, the gate and the drums', () => {
  const sr = 8000; for (const k of ['heart', 'drum', 'gong', 'gate', 'say:gate', 'giantstep', 'thud', 'roll']) { const { l } = SOUNDS[k].make(sr, 0), a = new Biquad('hp', 180, 0.541, sr), b = new Biquad('hp', 180, 1.307, sr); let all = 0, high = 0; for (const x of l) { const y = b.tick(a.tick(x)); all += x * x; high += y * y; } assert.ok(high > all * 0.12, `${k}: only ${(10 * Math.log10(high / all)).toFixed(1)} dB are left`); }
});

test('one word of the letter, one note: the melody and the text agree', () => {
  const words = LETTER.flatMap((l) => l.tokens.filter((t) => t.word).map((t) => ({ line: l.id, text: t.text, word: t.word }))); assert.equal(READ.length, words.length, 'as many notes as words'); words.forEach((w, i) => assert.equal(READ[i].line, w.line, `word ${i} ${w.text}`));
  words.forEach((w, i) => { const who = /[\u30a0-\u30ff]/.test(w.text) ? 'lantern' : /[\u4e00-\u9fff]/.test(w.text) ? 'stone' : 'river'; assert.equal(READ[i].who, who, `${w.text} belongs to`); if (w.text === 'あなた') assert.equal(READ[i].note, 'A5', 'she is always the same note'); if (w.word === 'daisuki') assert.equal(READ[i].note, 'D5', 'the last note'); if (w.word === 'p.ne') assert.equal(READ[i].note, 'E5'); });
  const closed = READ.filter((r) => !['l8', 'l9', 'l10'].includes(r.line)); assert.ok(closed.every((r) => !/^(C#|G)/.test(r.note)), 'the two missing notes of the scale are inside the fold'); assert.ok(READ.some((r) => r.line === 'l8' && r.note.startsWith('C#')) && READ.some((r) => r.line === 'l9' && r.note.startsWith('G')));
});

test('every sign has one note, and te-ga-mi is always the same three', () => {
  for (const w of ['てがみ', 'テガミ']) assert.equal(tuneLine(w, 'river').line, 'D5:1 A5:1 B5:1'); assert.equal(tuneLine('にわ', 'river').notes.join(), tuneLine('わに', 'river').notes.reverse().join()); assert.equal(beatsOf('きゃっと').length, 3); assert.equal(beatsOf('コーヒー').length, 2);
  for (const k of 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん') assert.equal(beatsOf(k).length, 1, k);
});

test('without a browser (or without sound) every call is a quiet no-op', async () => {
  const { audio } = await load('src/audio/index.ts'); audio.init(); audio.scene('grove', { layers: 1, of: 4 }); audio.layers(2, 4); audio.mood('night'); audio.cue('word'); audio.sfx('step', { on: 'snow' }); audio.loop('river', 1); audio.brush(0.5); audio.brush(0); audio.intensity(1); audio.hush(0); audio.beat('か'); audio.tune('アナタへ'); audio.read(3); audio.folk(2); audio.scene(null);
  assert.equal(audio.settings({ music: 0.3 }).music, 0.3);
});

test('the white world has enough music for as long as somebody thinks', async () => {
  const sec = (th, n) => { const x = th.sec[n]; return ((x.ch ? length(x.ch) : length(Object.values(x.p).find((t) => t.includes('|')))) * th.beats * 60) / (th.bpm * (x.tempo ?? 1)); };
  for (const id of ['trailhead', 'shrine', 'grove', 'terraces', 'gate', 'ferry', 'pools', 'theatre', 'garden', 'cablecar', 'shops', 'market', 'seasons', 'steles', 'elders', 'tree']) { const th = THEMES[id], l = th.void.split(/\s+/).filter((x) => x && x !== '?'); assert.ok(th.void.startsWith('?') && l.length >= 3, `${id}: always the same`); const t = l.reduce((a, n) => a + sec(th, n), 0); assert.ok(t > 85, `${id}: comes back after ${t.toFixed(0)} s`); }
});

test('the room behind the music is the same as adding up every echo by hand', async () => {
  const { Behind, echo } = await load('src/audio/behind.ts'), size = 256, h = [0, 1].map((c) => Float32Array.from({ length: 700 }, (_, i) => Math.sin(i * (c + 1)) * Math.exp(-i / 200))), n = size * 5, x = [0, 1].map((c) => Float32Array.from({ length: n }, (_, i) => Math.sin(i * i * 0.013 + c))), out = [new Float32Array(n), new Float32Array(n)], b = new Behind(echo(h, size));
  for (let p = 0; p < n; p += size) b.run(x[0].subarray(p, p + size), x[1].subarray(p, p + size), out[0].subarray(p, p + size), out[1].subarray(p, p + size));
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i += 41) { let s = 0; for (let j = 0; j < h[c].length && j <= i; j++) s += h[c][j] * x[c][i - j]; assert.ok(Math.abs(s - out[c][i]) < 1e-4, `channel ${c}, sample ${i}`); }
});

test('what a place is said to need exists', async () => {
  const { KANA, NEEDS } = await load('src/audio/needs.ts'); for (const [m, l] of Object.entries(NEEDS)) { assert.ok(THEMES[m], m); for (const k of l.split(' ')) assert.ok(SOUNDS[k], `${m}: no sound ${k}`); } for (const [m, l] of Object.entries(KANA)) for (const k of l) assert.ok(k === 'ー' || beatsOf(k).length === 1, `${m}: ${k}`);
});

test('whoever lives around her has a voice, a seat and the time to breathe', async () => {
  const { LIFE, LIFE_SOUNDS, Flock } = await load('src/audio/life.ts'); let x = 5; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (const [loop, kinds] of Object.entries(LIFE)) { assert.ok(LOOPS.includes(loop), loop); for (const k of kinds) { assert.ok(LIFE_SOUNDS[k.what] && SOUNDS[`life:${k.what}`], k.what);
    const f = new Flock(k, r), pans = []; for (let t = 0; t < 1200; t += 0.25) { const c = f.step(0.25); if (c) { assert.ok(Math.abs(c.pan) <= 1 && c.far >= 0 && c.far <= 1 && c.gain <= 1); pans.push(c.pan); } }
    assert.ok(pans.length >= 8 && pans.length < 1200 / Math.min(1, k.every[0]), `${k.what}: ${pans.length} in twenty minutes`); if (loop !== 'fire') assert.ok(Math.min(...pans) < -0.25 && Math.max(...pans) > 0.25, `${k.what} never changes its side`); } }
});

test('a thing sounds like what it is made of', async () => {
  const { madeOf } = await load('src/game/touch.ts'); for (const [id, sign, is] of [['bell', '', 'metal'], ['lamp-3', '', 'glass'], ['door', '', 'wood'], ['stone2', '', 'stone'], ['koi', '', 'water'], ['x7', '木', 'wood'], ['x8', '川', 'water'], ['nobody-knows', '', 'paper']]) assert.equal(madeOf(id, sign), is, id);
});

test('a recipe that breaks does not take the music with it', async () => {
  const { Core } = await load('src/audio/core.ts'), got = [], c = new Core((a) => got.push(a), 8000), warn = console.warn; let warned = 0; console.warn = () => { warned++; };
  try { c.ask({ t: 'piece', key: 'cue/no-such-cue/stone/0' }); c.ask({ t: 'loop', name: 'no-such-loop' }); c.ask({ t: 'sound', key: 'plip', take: 0 }); let n = 0; while (c.run(20) && n++ < 500); } finally { console.warn = warn; }
  assert.equal(warned, 2); assert.deepEqual(got.map((a) => a.t).sort(), ['loop', 'piece', 'sound']); assert.ok(got.find((a) => a.t === 'sound').ch[0].length > 100); assert.equal(got.find((a) => a.t === 'piece').ch[0].length, 1);
});
