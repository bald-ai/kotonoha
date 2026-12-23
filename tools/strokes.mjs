#!/usr/bin/env node
// Compiles KanjiVG stroke data into the compact asset the ink renderer reads.
//
//   node tools/strokes.mjs            fetch what is missing, compile, write assets/strokes/strokes.ts
//   node tools/strokes.mjs --check    compile from the cache only and fail if the asset on disk is stale
//
// Input : src/ink/glyphs.txt (characters), KanjiVG SVGs (cached under node_modules/.cache/kanjivg)
// Output: assets/strokes/strokes.ts — three strings, see the FORMAT note at the bottom. Decoder: src/ink/strokes.ts
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(root, 'node_modules/.cache/kanjivg');
const OUT = join(root, 'assets/strokes/strokes.ts');
const SOURCE = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/';
const BOX = 109; // KanjiVG's view box

// ---------------------------------------------------------------------------------------------- glyph list

export function readGlyphList(file = join(root, 'src/ink/glyphs.txt')) {
  const text = readFileSync(file, 'utf8').split('\n').filter((l) => !l.startsWith('#')).join('');
  return [...new Set([...text].filter((c) => c.trim()))];
}
const hex = (c) => c.codePointAt(0).toString(16).padStart(5, '0');

// ---------------------------------------------------------------------------------------------- how strokes end
//
// Endings are what separates writing from drawing. KanjiVG names the stroke type for kanji; for kana it does not,
// so the endings of every kana are written down here, stroke by stroke, the way a school copybook teaches them.
//   t stop (tome)          l sweep that thins to a point (harai)      f soft lift, half thinned
//   h hook (hane)          r the pressed right sweep of kanji (㇏)     u flick upwards
//   d dot                  o small ring (゜ 。)
const KANA_ENDS = {
  あ: 'ttl', い: 'ht', う: 'dl', え: 'dt', お: 'tld', か: 'hfd', き: 'ttht', く: 't', け: 'htl', こ: 'ht',
  さ: 'tht', し: 'l', す: 'tl', せ: 'tht', そ: 't', た: 'tftt', ち: 'tl', つ: 'l', て: 't', と: 'dt',
  な: 'tfdt', に: 'htt', ぬ: 'tt', ね: 'tt', の: 'l', は: 'htt', ひ: 't', ふ: 'dhhd', へ: 't', ほ: 'httt',
  ま: 'ttt', み: 'fl', む: 'tfd', め: 'tl', も: 'ltt', や: 'hdt', ゆ: 'll', よ: 'tt', ら: 'dl', り: 'hl',
  る: 't', れ: 'tu', ろ: 'l', わ: 'tl', ゐ: 't', ゑ: 't', を: 'ttt', ん: 'u',
  ア: 'll', イ: 'lt', ウ: 'ttl', エ: 'ttt', オ: 'thl', カ: 'hl', キ: 'ttt', ク: 'll', ケ: 'ltl', コ: 'tt',
  サ: 'ttl', シ: 'ddu', ス: 'lt', セ: 'lt', ソ: 'dl', タ: 'lld', チ: 'ltl', ツ: 'ddl', テ: 'ttl', ト: 'tt',
  ナ: 'tl', ニ: 'tt', ヌ: 'lt', ネ: 'dltt', ノ: 'l', ハ: 'lt', ヒ: 'tt', フ: 'l', ヘ: 't', ホ: 'thld',
  マ: 'lt', ミ: 'ttt', ム: 'tt', メ: 'lt', モ: 'ttt', ヤ: 'lt', ユ: 'tt', ヨ: 'ttt', ラ: 'tl', リ: 'tl',
  ル: 'lu', レ: 'u', ロ: 'ttt', ワ: 'tl', ヰ: 'tttt', ヱ: 'ltt', ヲ: 'ttl', ン: 'du',
  ー: 't', '、': 'd', '。': 'o', '・': 'd', '！': 'ld', 々: 'lld',
};
const SMALL = { ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ',
  ァ: 'ア', ィ: 'イ', ゥ: 'ウ', ェ: 'エ', ォ: 'オ', ッ: 'ツ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ', ヮ: 'ワ', ヵ: 'カ', ヶ: 'ケ' };

function kanaEnds(c, count) {
  if (KANA_ENDS[c]) return KANA_ENDS[c];
  if (SMALL[c]) return KANA_ENDS[SMALL[c]];
  const [base, mark] = [...c.normalize('NFD')]; // が = か + ゛
  const own = KANA_ENDS[base];
  if (own && mark) return own + (mark === '\u309a' ? 'o' : 'dd');
  throw new Error(`no stroke endings for ${c} (${count} strokes): add it to KANA_ENDS`);
}

// KanjiVG stroke type -> ending. The first character of the type is the CJK stroke symbol.
const TYPE_ENDS = {
  '㇐': 't', '㇑': 't', '㇒': 'l', '㇓': 'l', '㇏': 'r', '㇔': 'd', '㇀': 'u', '㇕': 't', '㇆': 'h', '㇇': 'l',
  '㇖': 'h', '㇗': 't', '㇄': 't', '㇙': 'u', '㇚': 'h', '㇛': 't', '㇜': 't', '㇟': 'h', '㇁': 'h', '㇂': 'h',
  '㇃': 'h', '㇈': 'h', '㇋': 'l',
};

// Drawn by hand: marks KanjiVG does not have. Same 109 box, same rules.
const HAND = {
  '「': { ends: 'f', paths: ['M91,24 C80,23 66,23.4 58,24 C57.6,38 57.6,58 58,76'] },
  '」': { ends: 'f', paths: ['M51,32 C51.6,50 51.6,70 51,85 C42,85.6 28,86 17,85'] },
  '？': { ends: 'fd', paths: ['M34,36 C36,20 52,14 64,20 C78,27 76,42 64,50 C56,56 53,62 53.4,72', 'M51.6,87 C53,88.4 54.6,90.4 55.4,92'] },
  '〜': { ends: 'f', paths: ['M17,60 C27,42 41,44 54,54 C67,64 82,66 92,47'] },
  '…': { ends: 'ddd', paths: ['M22,52 C23.4,53.2 25,55.4 25.6,57', 'M52.6,52 C54,53.2 55.6,55.4 56.2,57', 'M83.2,52 C84.6,53.2 86.2,55.4 86.8,57'] },
};

// ---------------------------------------------------------------------------------------------- SVG

/** Absolute cubics [x0,y0, x1,y1,x2,y2,x3,y3, ...] from an SVG path using M/m C/c S/s (all KanjiVG ever uses). */
export function parsePath(d) {
  const tok = d.match(/[a-zA-Z]|[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:e[-+]?\d+)?/g) ?? [];
  const p = [];
  let i = 0, cmd = '', x = 0, y = 0, cx = 0, cy = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
        if (p.length) throw new Error('second subpath in ' + d);
        x = ox + num(); y = oy + num(); p.push(x, y); cx = x; cy = y;
        break;
      case 'C': case 'S': {
        let x1 = 2 * x - cx, y1 = 2 * y - cy;
        if (cmd.toUpperCase() === 'C') { x1 = ox + num(); y1 = oy + num(); }
        cx = ox + num(); cy = oy + num();
        x = ox + num(); y = oy + num();
        p.push(x1, y1, cx, cy, x, y);
        break;
      }
      default: throw new Error(`path command ${cmd} in ${d}`);
    }
  }
  return p;
}

/** Strokes and component groups of one KanjiVG file. A plain tag scan: these files are machine written and regular. */
export function parseSvg(svg) {
  const body = svg.slice(svg.indexOf('kvg:StrokePaths'), svg.indexOf('kvg:StrokeNumbers'));
  const strokes = [], groups = [], stack = [];
  const attr = (tag, name) => tag.match(new RegExp(`kvg:${name}="([^"]*)"`))?.[1] ?? '';
  for (const [tag] of body.matchAll(/<\/?(?:g|path)\b[^>]*>/g)) {
    if (tag.startsWith('</g')) { const g = stack.pop(); if (g) g.end = strokes.length; continue; }
    if (tag.startsWith('<g')) {
      const g = { el: attr(tag, 'element'), orig: attr(tag, 'original'), part: attr(tag, 'part'), start: strokes.length, end: 0, depth: stack.length };
      stack.push(g);
      if (g.el) groups.push(g);
      continue;
    }
    strokes.push({ type: attr(tag, 'type'), path: parsePath(tag.match(/\sd="([^"]*)"/)[1]) });
  }
  for (const g of stack) if (g) g.end = strokes.length;
  return { strokes, groups };
}

// ---------------------------------------------------------------------------------------------- geometry

function flatten(p, step = 0.4) {
  const pts = [[p[0], p[1]]];
  for (let k = 2; k < p.length; k += 6) {
    const x0 = p[k - 2], y0 = p[k - 1], [x1, y1, x2, y2, x3, y3] = p.slice(k, k + 6);
    const rough = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
    const n = Math.max(6, Math.ceil(rough / step));
    for (let i = 1; i <= n; i++) {
      const t = i / n, s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, e = t * t * t;
      pts.push([a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3]);
    }
  }
  return pts;
}

/** Even samples along the curve: {x,y,tx,ty,s}, `gap` apart. */
function evenly(p, gap = 0.5) {
  const f = flatten(p), len = [0];
  for (let i = 1; i < f.length; i++) len.push(len[i - 1] + Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]));
  const L = len.at(-1), n = Math.max(4, Math.round(L / gap)), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = (L * i) / n;
    while (k < f.length - 2 && len[k + 1] < s) k++;
    const u = (s - len[k]) / Math.max(1e-6, len[k + 1] - len[k]);
    out.push({ x: f[k][0] + (f[k + 1][0] - f[k][0]) * u, y: f[k][1] + (f[k + 1][1] - f[k][1]) * u, s });
  }
  for (let i = 0; i <= n; i++) {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    out[i].tx = (b.x - a.x) / d; out[i].ty = (b.y - a.y) / d;
  }
  return { pts: out, len: L };
}

/** Places where the brush stops and turns: [{u, turn}] with u in 0..1 along the stroke, turn in radians. */
function findCorners({ pts, len }) {
  const reach = Math.min(3.2, len * 0.14), k = Math.max(1, Math.round(reach / (len / (pts.length - 1)))), turn = [];
  const dir = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / d, (b.y - a.y) / d]; };
  for (let i = 0; i < pts.length; i++) {
    if (i < k || i >= pts.length - k) { turn.push(0); continue; }
    const [ax, ay] = dir(pts[i - k], pts[i]), [bx, by] = dir(pts[i], pts[i + k]);
    turn.push(Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))));
  }
  const out = [];
  for (let i = 1; i < pts.length - 1; i++) {
    if (turn[i] < 0.72) continue; // ~41 degrees within a couple of units: a turn, not a curve
    let best = true;
    for (let j = Math.max(0, i - 2 * k); j <= Math.min(pts.length - 1, i + 2 * k); j++) if (turn[j] > turn[i] || (turn[j] === turn[i] && j < i)) best = false;
    if (best) out.push({ u: pts[i].s / len, turn: turn[i] });
  }
  return out;
}

/** The first `u` (0..1, by length) of a Bézier chain. */
function cutAt(p, u) {
  const segs = [];
  let total = 0;
  for (let k = 2; k < p.length; k += 6) {
    const c = p.slice(k - 2, k + 6), f = flatten(c, 0.1);
    let len = 0; const acc = [0];
    for (let i = 1; i < f.length; i++) acc.push((len += Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1])));
    segs.push({ c, len, acc }); total += len;
  }
  let left = total * u; const out = [p[0], p[1]];
  for (const { c, len, acc } of segs) {
    if (left >= len) { out.push(...c.slice(2)); left -= len; continue; }
    if (left < 0.05) break;
    const t = acc.findIndex((a) => a >= left) / (acc.length - 1), mix = (a, b) => a + (b - a) * t;
    for (const [i, q] of [0, 1].map((o) => [o, [c[o], c[o + 2], c[o + 4], c[o + 6]]])) {
      const a = mix(q[0], q[1]), b = mix(q[1], q[2]), d = mix(q[2], q[3]), e = mix(a, b), f = mix(b, d), g = mix(e, f);
      if (i === 0) out.push(a, 0, e, 0, g, 0); else { const n = out.length; out[n - 5] = a; out[n - 3] = e; out[n - 1] = g; }
    }
    break;
  }
  return out;
}

/** Distance from a point to the nearest stroke already on the paper. */
function touches(all, si, p) {
  let best = 99;
  all.forEach((o, i) => { if (i < si) for (const q of o.pts) best = Math.min(best, Math.hypot(q.x - p.x, q.y - p.y)); });
  return best;
}

/** How far the nearest other stroke runs alongside this one (robust: a low percentile over the stroke). */
function clearance(all, si) {
  const me = all[si].pts, near = [];
  for (let i = 0; i < me.length; i += 3) {
    const p = me[i];
    let best = 99;
    all.forEach((other, oi) => {
      if (oi === si) return;
      for (const q of other.pts) {
        const dx = q.x - p.x, dy = q.y - p.y, along = dx * p.tx + dy * p.ty, across = Math.abs(dx * -p.ty + dy * p.tx);
        if (across < best && across > 1.3 && Math.abs(along) < 1.6 && Math.abs(q.tx * p.tx + q.ty * p.ty) > 0.8) best = across;
      }
    });
    near.push(best);
  }
  near.sort((a, b) => a - b);
  return near[Math.floor(near.length * 0.3)];
}

// ---------------------------------------------------------------------------------------------- one glyph

const isHira = (c) => /[\u3041-\u309f]/.test(c), isKata = (c) => /[\u30a0-\u30ff]/.test(c);
const isKanji = (c) => /[\u4e00-\u9fff]/.test(c);
const isSmall = (c) => c in SMALL;

function compileGlyph(c, svg) {
  let strokes, groups = [];
  if (HAND[c]) strokes = HAND[c].paths.map((d) => ({ type: '', path: parsePath(d) }));
  else ({ strokes, groups } = parseSvg(svg));
  const kanji = isKanji(c);
  const ends = HAND[c]?.ends ?? (kanji ? strokes.map((s) => TYPE_ENDS[s.type[0]] ?? '?').join('') : kanaEnds(c, strokes.length));
  if (ends.length !== strokes.length || ends.includes('?')) throw new Error(`${c}: ${strokes.length} strokes, endings "${ends}" (${strokes.map((s) => s.type)})`);

  const n = strokes.length;
  // KanjiVG lets some kana dots curl back towards the next stroke. Under a real brush that turns into a blob: cut the curl.
  strokes.forEach((s, i) => {
    const e = evenly(s.path), curl = findCorners(e).at(-1), left = curl && (1 - curl.u) * e.len;
    if (curl && ((ends[i] === 'd' && left < 9 && curl.turn > 0.95) || (/[ただ]/.test(c) && i === 2))) s.path = cutAt(s.path, curl.u);
  });
  const even = strokes.map((s) => evenly(s.path));
  // Overall weight: the more strokes, the finer the brush; then nobody may crowd a neighbour.
  let base = kanji ? Math.max(4.6, 11.0 - 0.36 * n) : isHira(c) ? 8.6 : isKata(c) ? 9.4 : 7.4;
  if (isSmall(c)) base *= 0.8;
  const out = strokes.map((s, i) => {
    const e = ends[i];
    let w = base;
    if (kanji) w = Math.min(w, Math.max(3.1, clearance(even, i) * 0.6));
    if (!kanji && (e === 'd' || e === 'o') && i >= n - 2 && c.normalize('NFD').length > 1) w *= e === 'o' ? 0.5 : 0.74; // ゛ ゜
    else if (e === 'o') w *= 0.62;
    const pts = even[i].pts, head = touches(even, i, pts[0]), tail = touches(even, i, pts.at(-1));
    return { path: s.path, end: e, w, corners: findCorners(even[i]).slice(0, 7), len: even[i].len, startsOn: head < 0.36 * w, startsNear: head < 0.9 * w, endsOn: tail < 0.45 * w };
  });
  // One group per named element; split elements (kvg:part) are joined again.
  const merged = [];
  for (const g of groups) {
    if (g.depth === 0) continue; // the character itself
    const twin = g.part && g.part !== '1' ? merged.find((m) => m.el === g.el && m.part && m.end <= g.start) : null;
    if (twin) { twin.ranges.push([g.start, g.end - 1]); twin.end = g.end; continue; }
    merged.push({ el: g.el, orig: g.orig, part: g.part, end: g.end, ranges: [[g.start, g.end - 1]] });
  }
  return { char: c, strokes: out, groups: merged };
}

// ---------------------------------------------------------------------------------------------- packing

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const START = { press: 0, soft: 1, thin: 2, join: 3 };
const END = { t: 0, l: 1, r: 2, h: 3, u: 4, d: 5, o: 6, f: 7 };

/** Strokes that begin on another stroke grow out of it; ㇏ starts with the bare tip; kana are laid in gently. */
function startOf(c, s) {
  if (s.end === 'r') return START.thin;
  if (s.end === 'd') return isHira(c) ? START.soft : START.press;
  if (s.startsOn) return START.join;
  if (isHira(c) || s.end === 'o' || s.startsNear) return START.soft;
  return START.press;
}

function pack(glyphs) {
  let data = '';
  const six = (v) => { if (v < 0 || v > 63 || !Number.isInteger(v)) throw new Error('six ' + v); data += B64[v]; };
  const twelve = (v) => { const q = Math.round(((v / BOX) * 0.8 + 0.1) * 4095); if (q < 0 || q > 4095) throw new Error('outside the box ' + v); six(q >> 6); six(q & 63); };
  for (const g of glyphs) {
    six(g.strokes.length);
    for (const s of g.strokes) {
      six((s.endsOn && s.end === 't' ? 32 : 0) + startOf(g.char, s) * 8 + END[s.end]);
      six(Math.min(63, Math.round((s.w / BOX) * 512)));
      const cubics = (s.path.length - 2) / 6;
      six(cubics); six(s.corners.length);
      for (const k of s.corners) { six(Math.round(k.u * 63)); six(Math.min(63, Math.round((k.turn / Math.PI) * 63))); }
      for (const v of s.path) twelve(v);
    }
  }
  const chars = glyphs.map((g) => g.char).join('');
  // Kept as text: readable when debugging, and small.
  const comps = glyphs.filter((g) => g.groups.length).map((g) => g.char + g.groups.map((p) => `${p.el}${p.orig ? '=' + p.orig : ''}:${p.ranges.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join('+')}`).join(',')).join(';');
  return { chars, comps, data };
}

// ---------------------------------------------------------------------------------------------- main

const NOTICE = `Stroke data derived from KanjiVG (http://kanjivg.tagaini.net), copyright (C) 2009/2010/2011 Ulrich Apel,
Creative Commons Attribution-ShareAlike 3.0 (http://creativecommons.org/licenses/by-sa/3.0/).
Changes: curves quantised, stroke weights, turns and endings added, a few punctuation marks drawn by hand.
This derived file is distributed under the same licence. See assets/strokes/LICENSE.`;

async function fetchAll(chars, offline) {
  mkdirSync(CACHE, { recursive: true });
  const queue = chars.filter((c) => !HAND[c] && !existsSync(join(CACHE, hex(c) + '.svg')));
  if (offline && queue.length) throw new Error('not in the cache: ' + queue.join(''));
  if (queue.length) console.log(`fetching ${queue.length} glyphs from KanjiVG`);
  const failed = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let c; (c = queue.pop()); ) {
      const h = hex(c);
      try {
        const { stdout } = await run('curl', ['-sSf', '-m', '30', '--retry', '3', `${SOURCE}${h}.svg`], { maxBuffer: 1e7 });
        writeFileSync(join(CACHE, h + '.svg'), stdout);
      } catch (e) { failed.push(`${c} (${h}): ${String(e.stderr || e.message).trim()}`); }
    }
  }));
  if (failed.length) throw new Error('KanjiVG does not have, or could not deliver:\n  ' + failed.join('\n  '));
}
export async function build({ offline = false } = {}) {
  const chars = readGlyphList();
  await fetchAll(chars, offline);
  const glyphs = chars.map((c) => compileGlyph(c, HAND[c] ? '' : readFileSync(join(CACHE, hex(c) + '.svg'), 'utf8')));
  const { chars: list, comps, data } = pack(glyphs);
  const text = `/* Generated by tools/strokes.mjs from src/ink/glyphs.txt. Do not edit.
${NOTICE} */
export const CHARS = ${JSON.stringify(list)};
export const COMPONENTS = ${JSON.stringify(comps)};
export const DATA = ${JSON.stringify(data)};
`;
  return { text, glyphs, chars: list, comps, data };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { text, glyphs } = await build({ offline: check });
  if (check) {
    if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) { console.error('assets/strokes/strokes.ts is stale: run node tools/strokes.mjs'); process.exit(1); }
  } else { mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, text); }
  const strokes = glyphs.reduce((n, g) => n + g.strokes.length, 0);
  console.log(`${glyphs.length} glyphs, ${strokes} strokes, ${(Buffer.byteLength(text) / 1024).toFixed(1)} KB -> assets/strokes/strokes.ts`);
}

/* FORMAT (DATA): one character per 6 bits, alphabet A-Za-z0-9-_
     glyph  := strokeCount stroke*
     stroke := joined*32+start*8+end  width*512  cubicCount  cornerCount  (cornerU*63 turn/pi*63)*  point{3*cubicCount+1}
     point  := x x y y, 12 bits each, box coordinate = v/4095*1.25-0.125 (so ink may leave the box a little); y grows downwards
   COMPONENTS: "休亻=人:0-1,木:2-5;…" element, optional original form, stroke ranges (inclusive, joined by +). */
