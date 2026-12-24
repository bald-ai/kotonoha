// Jokes are plain functions of time, so all of them can be played here without a browser: on a stone, a post, a tree and a person.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { GAGS, EXTRAS, KANJI, FUSIONS, WORDS, bakeProps, Soft } = await load('src/fx/lab.ts');

const calm = { on: 0, x: 0, y: 0.5, z: 0, s: 1, tilt: 0, roll: 0, l: 1, r: 1, lx: 0, ly: 0, cross: 0, wide: 1, dot: 1, heavy: 0, happy: false, tight: false, brows: 0, up: 0, frown: 0, one: 0, mouth: '', mw: 1, mh: 1, mx: 0, my: 0, blush: 0, sweat: 0, sweatY: 0, bubble: 0, bubbleX: 0.1, gap: 0.2 };
/** Stands in for src/fx/act.ts: same words, but it only writes down what a joke asks for. */
class Stage {
  constructor(what, S, W, H, front = W * 0.5) { Object.assign(this, { what, S, W, H, person: what === 'person', near: 1, thing: { x: 0, y: 0, z: 0, front, h: H, w: W }, v: new Float32Array(16), put: new Map(), sz: [1, 1, 1] }); this.soft = new Soft(); this.face = { ...calm, eyes(k) { this.l = this.r = k; }, blink(t, b) { if (t > b && t < b + 0.11) this.l = this.r = 0; } }; this.app = { cam: { right: { x: 1, y: 0, z: 0 }, cam: { position: { x: 0, y: 4, z: 12 } } } }; this.eyes = this.person ? H * 0.7 : Math.min(H * 0.56, H); this.head = this.person ? H * 0.42 : Math.min(S * 0.95, W * 1.3); this.props = { point: () => {}, push: () => {}, pop: () => {} }; }
  begin() { this.put.clear(); this.soft.rest(); Object.assign(this.face, calm, { y: this.H * 0.56, s: this.head }); }
  size(x, y = 1, z = 1) { this.sz = [x, y, z]; return this; }
  mark(i, ...n) { for (const q of [...n, ...this.sz]) if (!Number.isFinite(q)) throw new Error(`prop ${i}: ${n} (${this.sz})`); this.put.set(i, { x: n[0], y: n[1], s: Math.abs(n[3]) * Math.max(...this.sz.map(Math.abs)) }); this.sz = [1, 1, 1]; }
  hx(u) { return (u * this.W * 0.5) / this.S; } hy() { return 0; }
  top(i, x, y, z, s = 1, rz = 0, ry = 0, rx = 0) { this.mark(i, x * this.S, this.H + y * this.S, z, s, rz, ry, rx); }
  foot(i, x, y, z, s = 1, rz = 0, ry = 0, rx = 0) { this.mark(i, x * this.S, y * this.S, z, s, rz, ry, rx); }
  mid(i, x, y, z, s = 1, rz = 0, ry = 0, rx = 0) { this.mark(i, x * this.S, this.H / 2 + y * this.S, z, s, rz, ry, rx); }
  on(i, x, y, s = 1, rz = 0, ry = 0, rx = 0, z = 0.05) { this.mark(i, x * this.head, this.eyes + y * this.head, z, s, rz, ry, rx); }
  side(i, d, x, h, s = 1, rz = 0, ry = 0, rx = 0, z = 0) { this.mark(i, d * (this.W / 2 + x * this.S), this.H * h, z, s, rz, ry, rx); }
  at(x, y, z) { return [x, y, z]; } above(y = 0, x = 0) { return [x, this.H + y, 0]; } belly(y = 0.5, x = 0) { return [x, this.H * y, 0]; } ground(x = 0, z = 0) { return [x, 0, z]; } sign() {}
}
const stages = () => [new Stage('stone', 0.88, 1, 0.76), new Stage('post', 0.5, 0.2, 1.5), new Stage('tree', 2.4, 3, 4), new Stage('person', 1.18, 0.55, 1.6)];
const all = [...GAGS].map(([k, d]) => ['gag', k, d]).concat([...EXTRAS].map(([k, d]) => ['extra', k, d]));

// Signs of the long way round whose jokes are still to be written, by whoever builds the place that teaches them (24 Dec, 22:30). Until then they get the joke of '?'.
// The list may only grow shorter: a sign that has its joke must not stand here any more.
const OWED = new Set('竹電枚杯匹傘台冊頭車茶');
test('every sign she can hold has a joke of its own, every word at least a borrowed one', () => {
  for (const k of KANJI) assert.equal(GAGS.has(k.char), !OWED.has(k.char), GAGS.has(k.char) ? `${k.char} has its joke now: take it out of OWED` : `no joke for ${k.char}`);
  for (const w of WORDS) { if (!w.kanji) continue; const c = [...w.kanji]; assert.ok(GAGS.has(w.kanji) || GAGS.has(c[c.length - 1]) || GAGS.has(c[0]) || OWED.has(w.kanji), `no joke for ${w.kanji}`); }
  assert.ok(GAGS.has('?'));
});
test('joins that nobody needs have their five seconds', () => { const extra = new Set(KANJI.filter((k) => k.tier === 'extra').map((k) => k.char)); for (const f of FUSIONS) if (extra.has(f.result) && !OWED.has(f.result)) assert.ok(EXTRAS.has(f.result), `nothing happens for ${f.result}`); });
test('short, in order, few parts', () => {
  for (const [kind, k, d] of all) {
    const len = d.d ?? 2; assert.ok(len <= (kind === 'gag' ? 2.2 : 6), `${k} takes ${len} s`); assert.ok((d.props?.length ?? 0) <= 24, `${k}: ${d.props?.length} props`);
    for (const list of [d.cues ?? [], d.fx ?? []]) for (let i = 0; i < list.length; i++) { assert.ok(list[i][0] >= (list[i - 1]?.[0] ?? 0), `${k}: cue ${i} (${list[i][0]}) comes before the one before it`); assert.ok(list[i][0] < len, `${k}: cue ${i} never plays`); }
  }
});
test('small meshes', () => { let sum = 0; for (const [, k, d] of all) { if (!d.props?.length) continue; const g = bakeProps(d.props, 1), n = g.index.count / 3; sum += n; assert.ok(n < 24000, `${k}: ${n} triangles`); } assert.ok(sum < 1.6e6, `${sum} triangles for all jokes`); });
test('all numbers are numbers, and nobody is left standing about at the end', () => {
  const bad = [];
  for (const [kind, k, d] of all) for (const a of kind === 'gag' ? stages() : [stages()[0]]) {
    const len = d.d ?? 2, n = d.props?.length ?? 0; let last = null;
    for (let f = 0; f <= len * 60; f++) { const t = f / 60; a.begin(); try { d.act(a, t); } catch (e) { bad.push(`${k} on a ${a.what} at ${t.toFixed(2)}: ${e.message}`); break; } for (const i of a.put.keys()) if (!(i >= 0 && i < n)) bad.push(`${k}: prop ${i} of ${n}`); for (const [q, v] of [...Object.entries(a.soft), ...Object.entries(a.face)]) if (typeof v === 'number' && !Number.isFinite(v)) { bad.push(`${k} on a ${a.what} at ${t.toFixed(2)}: ${q} is ${v}`); f = 1e9; break; } last = t; }
    if (last === null) continue; const s = a.soft, S = a.S, off = [['x', s.x / S], ['y', s.y / S], ['z', s.z / S], ['sr', s.sr - 1], ['su', s.su - 1], ['sn', s.sn - 1], ['lean', s.lean], ['bow', s.bow], ['twist', Math.sin(s.twist / 2)], ['belly', s.belly], ['split', s.split / S], ['lid', s.lid]].filter(([, v]) => Math.abs(v) > 0.09);
    if (off.length) bad.push(`${k} on a ${a.what} snaps back at the end: ${off.map(([q, v]) => `${q} ${v.toFixed(2)}`).join(', ')}`);
    for (const [i, p] of a.put) if (p.s > 0.16 && Math.abs(p.x / S) < 1.6 && p.y / S > -0.2 && (p.y - a.H) / S < 2.2) bad.push(`${k} on a ${a.what}: prop ${i} vanishes at size ${p.s.toFixed(2)}`);
    if (a.face.on > 0.3) bad.push(`${k} on a ${a.what}: the face is still there`);
  }
  assert.equal(bad.length, 0, `\n${bad.join('\n')}\n… ${bad.length} in all`);
});
