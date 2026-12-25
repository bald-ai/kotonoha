// The second blindfold: Japanese SOUNDS that stand on the screen in Latin letters are shown as other sounds, always the same ones. ka, te and mi become three
// syllables that do not exist in Japanese, so a tester who knows the language recognises nothing and has to learn them here, like everybody else.
//
// Only for playtests: tools/play.mjs --blind puts blindfold() into the page BEFORE the game runs. The game itself knows nothing about it, so it works with every
// file that has been given away already. (The SHAPES of the signs are swapped by the game: src/lang/blind.ts, #blind=7.)
//
// What a real player can hear stays: か が are still a pair (tre, dre), は ば ぱ three of a kind, the rows and columns of the table of sounds keep their order, a double
// consonant stays double, a word keeps its number of beats. Loanwords can not be heard any more (coffee, piano): Act III needs `--true-sounds`.

/** By family: what takes raindrops stays together. Every one of them ends in a sound that Japanese has not got at that place. */
const ONSET = { '': 'l', k: 'tr', g: 'dr', s: 'pl', z: 'bl', t: 'cr', d: 'gr', n: 'sl', h: 'kl', b: 'gl', p: 'skl', m: 'st', y: 'sm', r: 'sn', w: 'sp', v: 'thr' };
const VOWEL = { a: 'e', i: 'u', u: 'o', e: 'i', o: 'a' }, LONG = { ā: 'ē', ī: 'ū', ū: 'ō', ē: 'ī', ō: 'ā' };
const FINAL = 'x';
/**
 * Names that are Japanese words, in the English lines too: otherwise Gama's name would give away how がま sounds. The same for words that English has borrowed: who
 * reads "origami" under おりがみ knows four sounds at once. (A real beginner has this help; behind the blindfold it is gone.)
 * The title stays as it is: every tester knows the name of the game, and swapped it would give four sounds away.
 */
export const NAMES = ['tegami', 'koishi', 'nagi', 'gama', 'kachi', 'chika', 'beru', 'moka', 'taro', 'tanuki', 'kimono', 'origami', 'sushi', 'samurai', 'futon', 'haiku', 'soba', 'ninja', 'karate', 'miso', 'wasabi', 'tsunami', 'manga', 'emoji', 'bonsai', 'karaoke', 'mon', 'cha', 'hashi', 'kami'];

/** The whole blindfold as ONE function without anything around it, so that it can be sent into a page. Returns { encode, decode, prose, table }. */
export function cipher(ONSET, VOWEL, LONG, FINAL, NAMES) {
  const V = 'aiueoāīūēō', vow = (c) => VOWEL[c] ?? LONG[c];
  /** 'kyo' -> [onset, small y or w, vowel, length]. null: no Japanese syllable begins here. */
  const HEADS = [['sh', 's', 'y'], ['ch', 't', 'y'], ['ts', 't', ''], ['j', 'z', 'y'], ['f', 'h', 'w'], ['ky', 'k', 'y'], ['gy', 'g', 'y'], ['sy', 's', 'y'], ['zy', 'z', 'y'], ['ty', 't', 'y'], ['dy', 'd', 'y'], ['ny', 'n', 'y'], ['hy', 'h', 'y'], ['by', 'b', 'y'], ['py', 'p', 'y'], ['my', 'm', 'y'], ['ry', 'r', 'y'], ...'kgsztdnhbpmyrwv'.split('').map((c) => [c, c, '']), ['', '', '']];
  const syllable = (s, i) => {
    for (const [h, on, mid] of HEADS) { const v = s[i + h.length]; if (!s.startsWith(h, i) || !v || !V.includes(v)) continue; const own = (h === 'sh' || h === 'ch' || h === 'j') && v === 'i' || h === 'f' && v === 'u'; return { on, mid: own ? '' : mid, v, n: h.length + 1 }; } return null;
  };
  /** One run of letters, or null when it is no Japanese. */
  const run = (word) => {
    const s = word.toLowerCase(); let out = '', i = 0;
    while (i < s.length) {
      if (s[i] === s[i + 1] && !V.includes(s[i]) && s[i] !== 'n' || s.startsWith('tch', i)) { const y = syllable(s, i + 1); if (!y) return null; out += ONSET[y.on][0]; i++; }
      if (s[i] === 'n' && !(s[i + 1] && (V + 'y').includes(s[i + 1]))) { out += FINAL; i++; if (s[i] === "'" || s[i] === '’') i++; continue; }
      const y = syllable(s, i); if (!y) return null; out += ONSET[y.on] + y.mid + vow(y.v); i += y.n;
    }
    return word === word.toUpperCase() && word.length > 1 ? out.toUpperCase() : word[0] === word[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
  };
  const LETTERS = /[A-Za-zāīūēōĀĪŪĒŌ]+(?:['’](?=[aiueoy])[A-Za-zāīūēō]+)*/g;
  /** A line of sounds: every word in it that can be Japanese. What can not (an English word beside it) stays. */
  const encode = (text) => text.replace(LETTERS, (w) => run(w) ?? w);
  const names = new RegExp(`\\b(${NAMES.join('|')})\\b`, 'gi');
  /** An English line: only names, and syllables said one by one (te-ga-mi). */
  const prose = (text) => text.replace(names, (w) => run(w) ?? w).replace(/\b[a-z]{1,3}(?:-[a-z]{1,3})+\b/gi, (w) => { const p = w.split('-').map(run); return p.every(Boolean) ? p.join('-') : w; });
  /** Backwards, for what a tester types: 'plusnu' -> 'kawa'. */
  const heads = Object.entries(ONSET).sort((a, b) => b[1].length - a[1].length), back = Object.fromEntries([...Object.entries(VOWEL), ...Object.entries(LONG)].map(([a, b]) => [b, a]));
  const decode = (text) => {
    let out = '', i = 0; const s = text.toLowerCase();
    next: while (i < s.length) {
      if (s[i] === FINAL) { out += 'n'; i++; continue; }
      for (const [on, h] of heads) { if (!s.startsWith(h, i)) continue; let j = i + h.length, mid = ''; if (s[j] === 'y' || (s[j] === 'w' && on === 'h')) mid = s[j++]; if (back[s[j]] === undefined) continue; out += spell(on, mid, back[s[j]]); i = j + 1; continue next; }
      const two = heads.find(([, h]) => s[i] === h[0] && s.startsWith(h, i + 1) && (s[i + 1 + h.length] === 'y' || back[s[i + 1 + h.length]] !== undefined)); if (two && s[i] === s[i + 1]) { out += spell(two[0], '', 'a')[0]; i++; continue; }
      out += text[i++];
    }
    return out;
  };
  const spell = (on, mid, v) => (on === 's' && (v === 'i' || mid) ? `sh${v}` : on === 't' && (v === 'i' || mid) ? `ch${v}` : on === 't' && v === 'u' ? 'tsu' : on === 'z' && (v === 'i' || mid) ? `j${v}` : on === 'h' && (v === 'u' || mid === 'w') ? `f${v}` : on + mid + v);
  return { encode, decode, prose, run };
}
export const ARGS = [ONSET, VOWEL, LONG, FINAL, NAMES];
export const sounds = cipher(...ARGS);

/** Which boxes of the page hold nothing but sounds (src/ui: say, tell, book, hand, letter, mountain). */
/** … and which hold either a meaning or a sound, alone: under a leaf with か on it stands "ka". (Never look at single words of a line: "to" and "so" are English there. The
 * first tester behind this blindfold learnt three sounds from the narrator.) */
export const EITHER = '.leaf-gloss';
export const SOUND_BOXES = '.say-sound,.gloss-sound,.nb-ro,.nb-sound,.read-sound,.spell-sound,.spell-key-sound,.sound-only,[data-sound]';
/** `words`: every sound that can stand alone under a thing (a leaf with か on it says "ka"). Runs in the page, before the game. */
export function blindfold([make, args, boxes, words, either]) {
  const c = new Function(`return (${make})`)()(...args), known = new Set(words), mine = new WeakMap(), log = (globalThis.__heard = []);
  const swap = (text, sound, alone) => (sound || (alone && known.has(text.trim().toLowerCase())) ? c.encode(text) : c.prose(text));
  const node = (n) => { const t = n.data; if (!/[A-Za-zāīūēō]/.test(t) || mine.get(n) === t) return; const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TITLE)$/.test(p.tagName)) return; const sound = !!p.closest(boxes), to = swap(t, sound, !!p.closest(either)); mine.set(n, to); if (globalThis.__listen) log.push([t, to, sound ? 1 : 0, p.className?.baseVal ?? p.className ?? '']); if (to !== t) n.data = to; };
  const all = (e) => { if (e.nodeType === 3) node(e); else if (e.nodeType === 1) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) node(n); } };
  // What hangs beside a word is put there before it is drawn: the watcher runs at the end of the same turn, so no picture ever shows the true sound.
  const watch = new MutationObserver((l) => { for (const m of l) if (m.type === 'characterData') node(m.target); else for (const e of m.addedNodes) all(e); });
  watch.observe(document, { subtree: true, childList: true, characterData: true });
  // Lamps and signs in the world: a syllable painted on a canvas.
  for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) if (C) for (const f of ['fillText', 'strokeText', 'measureText']) {
    const was = C.prototype[f]; C.prototype[f] = function (t, ...a) { const s = String(t), to = /[A-Za-z]/.test(s) ? swap(s, false, true) : s; if (globalThis.__listen && f === 'fillText' && /[A-Za-z]/.test(s)) log.push([s, to, 2, 'canvas']); return was.call(this, to, ...a); };
  }
  globalThis.__blindsound = c;
}
/** Everything for page.addInitScript(blindfold, await forPage(root)). */
export async function forPage(root) {
  const { WORDS, KANA } = await language(root), words = new Set();
  for (const w of WORDS) words.add(w.romaji.toLowerCase()); for (const k of KANA) if (k.romaji) words.add(k.romaji);
  return [cipher.toString(), ARGS, SOUND_BOXES, [...words], EITHER];
}
/** The dictionary of the game, bundled on the fly. */
export async function language(root) {
  const { build } = await import('esbuild'), { mkdtempSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), path = await import('node:path'), { pathToFileURL } = await import('node:url');
  const dir = mkdtempSync(path.join(tmpdir(), 'kotonoha-lang-')), out = path.join(dir, 'lang.mjs');
  try { await build({ entryPoints: [path.join(root, 'src/lang/index.ts')], outfile: out, bundle: true, format: 'esm', platform: 'node', logLevel: 'error', define: { __DEV__: 'false' }, loader: { '.json': 'json', '.txt': 'text' } }); return await import(pathToFileURL(out).href); } finally { rmSync(dir, { recursive: true, force: true }); }
}
