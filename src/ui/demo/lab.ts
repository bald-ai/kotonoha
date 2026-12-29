/** The interface without the game: every screen over a still picture, for looking at. tools/uishot.mjs builds and photographs it. Not part of the shipped file. */
import { snaps } from '../snaps';
import { makePaper } from '../paper';
import { loadFonts } from '../fonts';
import { inkGlyph, drawInk, InkWriter } from '../brush';
import { leafArt } from '../leaf';
import { el, ja, svg, words } from '../dom';
import { sealPath } from '../cut';
import { Desk, type Stage } from '../desk';
import { Script } from '../../core/script';
import { Speech } from '../say';
import { Teller } from '../tell';
import { Todo } from '../todo';
import { card } from '../cards';
import { settings } from '../settings';
import { mockGame } from './mock';
import { Hand } from '../hand';
import { bus } from '../../core/events';
import { Marks } from '../marks';
import { Road } from '../road';
import { StripView } from '../strip';
import { Menu } from '../menu';
import { OldPage } from '../old';
import { Cover } from '../cover';
import { Book } from '../book';
import { PrintTable } from '../print/table';
import { again, press, seal } from '../print/prints';
import { SHEETS } from '../print/sheets';
import type { BlockId } from '../print/blocks';
import { Giver } from '../giver';
import { LetterPage } from '../letter';
import { Ghost } from '../show';
import { PLAYS, ruleDrawing } from '../howto.draw';
import { RULES, ruleText, type RuleId } from '../../game/rules';
import { placesAll } from '../../game/climb';
import { store } from '../../core/store';
import { HowTo } from '../howto';
import { NO_GIFT, saveDraft } from '../gift';
import { KANA, kanji, WORDS } from '../../lang';
import { carded } from '../news';
import { blindfoldInk } from '../../ink/blindfold';
import { setGlyphSwap } from '../../ink';
import { blindGlyph } from '../../lang/blind';
import type { LeafView, SignView } from '../../game/ports';
import type { Anchor } from '../../game/ports';

const q = new Map(location.hash.slice(1).split('&').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), decodeURIComponent(p.slice(i + 1))] as const; }));
document.getElementById('wait')?.remove();
const ui = document.getElementById('ui')!, view = document.getElementById('view')!;
view.style.display = 'none';
const bg = q.get('bg'); if (bg) document.body.style.background = `center/cover url("${bg}")`;
if (q.has('night')) ui.classList.add('night');

blindfoldInk();
async function materials(): Promise<void> {
  const at = (x: number, y: number, w: number, h: number, ...kids: HTMLElement[]) => { for (const k of kids) { k.style.position = 'absolute'; k.style.left = x + 'rem'; k.style.top = y + 'rem'; if (w) k.style.width = w + 'rem'; if (h) k.style.height = h + 'rem'; ui.append(k); } };
  const sh = (c: string, ...k: (Node | string)[]) => { const e = el('div', c, el('i', 'shade'), ...k); return e; };
  const s1 = sh('paper s', words('A very small stone. It has waited a long time for company.')); s1.style.padding = '.62rem 1.5rem .7rem'; s1.style.fontSize = 'var(--t3)'; at(18, 37, 0, 0, s1);
  const s2 = sh('paper l'); at(3, 3, 32, 24, s2);
  const g = el('div', ''); g.style.cssText = 'position:absolute;inset:2rem;display:flex;flex-wrap:wrap;gap:1rem;align-content:start'; s2.append(g);
  let i = 0; for (const c of '山川木日月火水明林森休本人') g.append(inkGlyph(c, 74, { seed: ++i }));
  const g2 = el('div', ''); g2.style.cssText = 'position:absolute;left:2rem;right:2rem;bottom:1.6rem;display:flex;flex-wrap:wrap;gap:.5rem'; s2.append(g2);
  for (const c of 'てがみがいるにわとりコーヒースタート') g2.append(inkGlyph(c, 34, { seed: ++i }));
  const b1 = el('div', 'block'); b1.style.setProperty('--field', 'var(--shu)'); at(38, 3, 5, 16, b1); b1.classList.add('v');
  const col = el('div', ''); col.style.cssText = 'position:absolute;inset:1rem 0;display:grid;justify-items:center;align-content:space-around'; for (const c of '言ノ葉') col.append(inkGlyph(c, 66, { color: '#fdf6e6', seed: ++i })); b1.append(col);
  const b2 = el('div', 'block'); b2.style.setProperty('--field', 'var(--ai)'); at(45, 3, 14, 5, b2);
  const b3 = el('div', 'block s'); at(45, 10, 14, 3.4, b3); b3.append('Go on'); b3.style.display = 'grid'; b3.style.placeItems = 'center';
  for (let k = 0; k < 5; k++) { const l = el('div'); l.append(leafArt(k, [undefined, undefined, '#c4512d', '#5a9fbd', '#e0903f'][k])); const o = el('div'); o.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;padding-bottom:3%'; o.append(inkGlyph('木水火川光'[k], 62, { seed: k + 1, color: k > 1 ? '#fff8ea' : undefined })); l.append(o); at(37 + k * 8, 21, 8.4, 9.6, l); }
  const se = el('div', 'seal'); se.append(svg('0 0 100 100', `<path d="${sealPath(3)}" fill="var(--shu)"/>`), inkGlyph('葉', 46, { color: '#fdf6e6', weight: 1.15 })); at(63, 3, 4.4, 4.4, se);
  const wr = el('canvas'); wr.width = wr.height = 500; at(62, 8, 14, 14, wr); const cx = wr.getContext('2d')!; const w = new InkWriter(cx, '森', 50, 50, 400); w.to(0.62);
  const big = el('canvas'); big.width = big.height = 500; at(66, 23, 12, 12, big); drawInk(big.getContext('2d')!, '休', 50, 50, 400);
  void ja;
}

// A stage without a world: anchors are given in picture coordinates, [x, y] from 0 to 1.
const script = new Script(), late: ((dt: number) => void)[] = [];
const stage: Stage = {
  ui, get width() { return innerWidth; }, get height() { return innerHeight; }, late, script, frames: 1,
  cam: { project: (x, y, _z, out) => { out.x = x * innerWidth; out.y = y * innerHeight; return true; }, pixelsPerMetre: () => 45 },
  input: { lock: () => () => {}, touch: q.has('touch') }, mood: { num: () => (q.has('night') ? 1 : 0) }, hold: () => () => {},
};
let last = 0; const tick = (t: number) => { requestAnimationFrame(tick); const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; script.update(dt); for (const f of late) f(dt); }; requestAnimationFrame(tick);
const game = mockGame();
let desk!: Desk, speech!: Speech, tell!: Teller, hand!: Hand, marks!: Marks, strip!: StripView, menu!: Menu, todo!: Todo;
/** A fresh interface on an empty page. */
function mount(): void {
desk = new Desk(stage, game); speech = new Speech(desk); tell = new Teller(desk);
hand = new Hand(desk, game); marks = new Marks(desk, game, { book: () => {}, bag: () => hand.toggleBag(), menu: () => {}, how: () => {}, out: () => {} }); strip = new StripView(desk); todo = new Todo(desk, () => console.log('look')); const mine = todo; late.push((dt) => mine.update(dt, true)); menu = new Menu(desk, game, { how: () => { void pages.how(); }, old: () => { void new OldPage(desk, game).show(); }, book: () => {}, cover: () => {}, quality: () => {}, postcard: () => 'KOTONOHA 1a2b3c4 | Intel(R) Iris(R) Xe Graphics | screen 1536x864 @1.25 | painted 1920x1080 | 60 Hz | median 16.7 ms | worst 1% 17.1 ms | longest 21.0 ms | on time 99.8% of 7200 | scene a1s2 built in 212 ms' });
Object.assign(window, { todo, hand, marks, strip, desk, speech, tell, game, settings, card, P });
}
const P = (x: number, y: number): Anchor => [x, y, 0];

const pages: Record<string, () => void | Promise<void>> = {
  materials,
  fan: () => { marks.show(true); void hand.chooseLeaf({ leaves: game.leaves(), at: P(0.7, 0.3), current: 'leaf.木', purpose: 'hang' }).then((a) => console.log('chose', JSON.stringify(a))); },
  giver: () => { saveDraft({ ...NO_GIFT, name: q.get('name') ?? 'Tereza', kana: 'テレザ', from: 'Martin', fromKana: 'マルティン', note: 'Merry Christmas, lásko.', drawing: [] }); void new Giver(desk, game).show(); },
  letter: () => { const p = new LetterPage({ gift: { ...NO_GIFT, from: 'Martin', fromKana: 'マルティン' }, fold: (q.get('fold') as 'shut') ?? 'shut', furigana: q.has('furi'), size: 31, word: (t, _l, b) => { const r = b.getBoundingClientRect(); tell.readCard({ at: { x: r.left + r.width / 2, y: r.top }, base: t.text, kana: t.kana, romaji: t.romaji, meaning: t.gloss }); } }); p.root.style.cssText = 'position:absolute;inset:0'; ui.prepend(p.root); },
  snap: () => { marks.show(true); marks.book.classList.remove('none'); const p = game.album()[0].pics[0]; void marks.print(snaps.get(p.id) ?? ''); },
  /** #word=森: the page of one sign; on an upright phone it lies on top at once. */
  /** … #cards=森,水: she has just been shown these cards (newest first): it opens at the first one. */
  book: () => { const b = new Book(desk, game); for (const c of (q.get('cards') ?? '').split(',').filter(Boolean).reverse()) carded({ kanji: c }); Object.assign(window, { book: b }); const w = q.get('word')?.split(',')[0]; b.show(w ? { word: WORDS.find((x) => x.kanji === w)?.id ?? w } : (q.get('tab') as 'words') ?? undefined); if (w) document.querySelector('.nb')?.classList.add('detail'); },
  /** The large card: #sign=山 (#kana=やま: with the word it teaches) #x=.6 #y=.3; #far=1: no room beside its thing (a thread); #held=1: pinned; #talk=1: somebody speaks, the narrator, too; #two=水: a second one waits */
  voice: () => {
    const g = q.get('sign') ?? '山', X = innerWidth * +(q.get('x') ?? 0.6), Y = innerHeight * +(q.get('y') ?? 0.35); marks.show(true); if (q.has('far')) desk.pins.eyes = (to) => { for (const [a, b, c, d] of [[X - 330, Y - 170, X + 330, Y + 190]]) to.add(a, b, c, d, 2); };
    if (q.has('talk')) { todo.goal('Wake the big pool. Ask it for a hand.'); setTimeout(() => { void speech.say(P(+(q.get('x') ?? 0.6), +(q.get('y') ?? 0.35)), { who: 'river', text: 'ありがとう。', romaji: 'arigatou.', hold: 60 }); }, 500); }
    if (q.has('held')) setTimeout(() => document.querySelector<HTMLElement>('.label .card')?.click(), 700); const two = q.get('two'); if (two) setTimeout(() => tell.label({ at: P(0.3, 0.4), kanji: two, meaning: kanji(two)?.meanings[0] ?? '' }), 60); tell.label({ at: P(+(q.get('x') ?? 0.6), +(q.get('y') ?? 0.35)), kanji: g, ...(q.has('kana') ? { kana: q.get('kana')! } : {}), meaning: q.get('mean') ?? kanji(g)?.meanings[0] ?? WORDS.find((x) => x.kanji === g)?.meaning ?? '', seconds: 60 }); },
  cover: () => { game.climb = () => (q.get('climb') as 'new') ?? 'new'; void new Cover(desk, game, () => menu.show(undefined, { fromCover: true }), () => { void new Giver(desk, game).show(); }).show().then((c) => console.log(JSON.stringify(c))); },
  old: () => { void new OldPage(desk, game).show().then((c) => console.log('climb', c?.title ?? 'none')); },
  menu: () => { const at = q.get('at'); if (at) Object.assign(game, { way: () => ({ at: Number(at), of: 18, fresh: false }) }); menu.show(); },
  road: () => { document.body.style.background = q.get('dark') ? '#17131c' : '#f6f1e4'; Object.assign(game, { way: () => ({ at: Number(q.get('at') ?? 4), of: 18, fresh: true }) }); new Road(desk, game, () => !!q.get('dark')); bus.emit('scene:leave', { id: 'a1s3', to: 'a1s4' }); },
  settings: () => { menu.show('settings'); },
  save: () => { menu.show('save'); },
  letterset: () => { menu.show('letter'); },
  /** The ribbon "what to do": #line=…&of=4&done=1&how=…&draw=drag&next=… (the line after it: the old one is ticked). */
  todo: () => { marks.show(true); marks.confirmed(); todo.goal(q.get('line') ?? 'Hang the leaf on the mountain.', { of: Number(q.get('of') ?? 0), done: Number(q.get('done') ?? 0) }); if (q.get('rule')) todo.how({ id: `rule.${q.get('rule')}`, text: ruleText(q.get('rule') as RuleId), draw: 'drag' }); if (q.get('how')) todo.how({ ...(q.has('gold') ? { rule: true } : {}), text: q.get('how')!, draw: (q.get('draw') as 'drag') ?? 'drag' }); if (q.get('next')) setTimeout(() => todo.goal(q.get('next')!), Number(q.get('at') ?? 2200)); if (q.has('narr')) void tell.narrate('A very small stone. It has waited a long time for company.', { hold: 60 }); if (q.has('close')) { marks.wayOut(true); } },
  slips: () => { tell.hover({ at: P(0.5, 0.45), label: 'The old bell', action: 'Look' }); void hand.spell({ signs: KANA.filter((k) => k.script === 'hira' && k.mark === 'plain').map((k): SignView => ({ glyph: k.char, script: 'hira', state: 'known', sound: k.romaji })), marks: ['rain', 'bubble'], max: 4, leaves: game.leaves().slice(0, 6), rings: () => 3, start: { text: 'かわ', leaf: '*山' }, changed: () => {} }); },
  credits: () => { menu.show('credits'); },
  postcard: () => { menu.show('postcard'); },
  marks: () => { marks.show(true); marks.confirmed(); void tell.narrate('A very small stone. It has waited a long time for company.', { hold: 60 }); },
  bag: () => { marks.show(true); hand.openBag(); },
  many: () => { const more: LeafView[] = [...'山川木人日月火水明林森休本田力男女子好門口耳手'].map((g, i) => ({ id: `x${g}`, kind: 'leaf', glyph: g, script: 'kanji', here: i > 19 })); void hand.chooseLeaf({ leaves: more, purpose: 'hang' }); },
  kinds: () => { const list: LeafView[] = [{ id: 'a', kind: 'leaf', glyph: 'かわ', script: 'hira' }, { id: 'b', kind: 'lamp', glyph: 'カ', script: 'kata' }, { id: 'c', kind: 'lamp', glyph: 'ピ', script: 'kata', isNew: true }, { id: 'd', kind: 'tile', glyph: 'ねこ', script: 'hira' }, { id: 'e', kind: 'thing', glyph: '', script: 'hira', pic: 'soup', label: 'hot soup' }, { id: 'f', kind: 'thing', glyph: '', script: 'hira', pic: 'toast', label: 'toast' }, { id: 'g', kind: 'thing', glyph: '', script: 'hira', pic: 'cake', label: 'cake' }, { id: 'h', kind: 'thing', glyph: '', script: 'hira', pic: 'coffee', label: 'coffee' }, { id: 'i', kind: 'thing', glyph: '', script: 'hira', pic: 'whistle', label: 'a whistle' }]; void hand.chooseLeaf({ leaves: list, purpose: 'give' }); },
  spell: () => { const signs = KANA.filter((k) => k.script === 'hira' && (k.mark === 'plain')).map((k): SignView => ({ glyph: k.char, script: 'hira', state: 'known', sound: k.romaji })); void hand.spell({ signs, marks: ['rain', 'bubble'], max: 5, changed: () => {} }); },
  spell2: () => { const signs = KANA.filter((k) => k.script === 'hira' && k.mark === 'plain').map((k): SignView => ({ glyph: k.char, script: 'hira', state: 'known', sound: k.romaji })); void hand.spell({ signs, marks: ['rain', 'bubble'], max: 8, bare: true, leaves: game.leaves().slice(0, 7), rings: (l) => (l ? 2 : 8), changed: (t, l, f) => console.log('changed', t, l, JSON.stringify(f)) }).then((r) => console.log('spelled', JSON.stringify(r))); },
  read: () => { tell.readCard({ at: P(0.3, 0.5), base: '手紙', kana: 'てがみ', romaji: 'tegami', meaning: 'letter', giver: 'from the small stone, Nagi and Beru' }); tell.caption(['From someone who loves you', 'From someone you love']); },
  plate: () => { const mk = (turn: number) => ({ id: 'last', parts: [{ text: '手紙', kind: 'cut' as const }, { text: 'が', kind: 'cut' as const }, { text: 'ある', back: 'いる', kind: 'plate' as const, turn }], tray: [], slot: () => {}, tile: () => {} }); strip.set(mk(0)); setTimeout(() => strip.set(mk(0.3)), 500); },
  /** How to play, for somebody who is at far=a1s1 … a4s3; seen=take,put = shown in the place where she is; act=2 opens that slip; at=ring a rule. */
  how: () => {
    const far = q.get('far') ?? 'a1s3', all = placesAll().map((p) => p.id), been = all.slice(0, all.indexOf(far) + 1).filter((x) => !['a3c', 'a2e', 'a4d'].includes(x)); for (const r of RULES) store.set(`rule.${r.id}`, 0); for (const id of (q.get('seen') ?? '').split(',')) if (id) store.set(`rule.${id}`, 1);
    marks.show(true); marks.book.classList.remove('none', 'bump'); const h = new HowTo(desk, { ...game, places: () => been.map((id) => ({ id, title: '', act: 1 })), map: () => ({ ...game.map(), at: far, home: far }), lookup: (t: string) => game.lookup(t) }); Object.assign(window, { how: h }); h.show((q.get('at') ?? undefined) as RuleId | undefined); if (q.has('act')) document.querySelector<HTMLElement>(`[data-k="option:act${q.get('act')}"]`)?.click();
  },
  /** The small drawings of the rules as film strips: only=take,put… w=150; the last one is the still. */
  draws: () => {
    const g = el('div', ''), w = +(q.get('w') ?? 150); g.style.cssText = 'position:absolute;inset:0;overflow:auto;background:#f1ead8;display:grid;gap:4px 6px;grid-template-columns:5rem repeat(7,max-content);align-content:start;padding:6px;align-items:center'; document.getElementById('ui')!.append(g);
    for (const id of (q.get('only')?.split(',') ?? Object.keys(PLAYS)) as RuleId[]) { const T = PLAYS[id].seconds; g.append(el('div', '', id)); for (const f of [0.12, 0.26, 0.38, 0.5, 0.64, 0.82]) { const c = ruleDrawing(id, w, T * f); c.style.outline = '1px solid #cbbf9f'; g.append(c); } const c = ruleDrawing(id, w, PLAYS[id].still); c.style.outline = '2px solid #c1301f'; g.append(c); }
  },
  /** A new rule, shown by the ghost: how=put|two|press|walk|write, bag=1 with the leaves at the lower edge. */
  show: () => {
    marks.show(true); const how = q.get('how') ?? 'put', g = new Ghost(desk, game, () => false, () => [420, 260, 470, 250, 540, 248, 620, 256, 700, 270, 780, 262]); if (q.has('bag')) hand.openBag();
    if (how === 'two') g.set({ how: 'put', leaf: ['日', '月'], from: P(0.34, 0.66), to: [P(0.5, 0.3), P(0.6, 0.3)], size: 1.9 });
    else if (how === 'put') g.set({ how: 'put', leaf: [q.get('leaf') ?? '山'], from: P(0.34, 0.66), to: [P(+(q.get('x') ?? 0.62), +(q.get('y') ?? 0.3))], size: 2 });
    else if (how === 'walk') g.set({ how: 'walk', from: P(0.32, 0.72), to: [P(0.6, 0.6)] });
    else if (how === 'lay') g.set({ how: 'lay', leaf: [q.get('leaf') ?? '山'], from: P(0.34, 0.66), to: [P(0.48, 0.14)], size: 4 });
    else if (how === 'write') g.set({ how: 'write', to: [] });
    else g.set({ how: 'press', to: [P(0.4, 0.4), P(0.62, 0.5)] });
  },
  choose: () => { void hand.choose({ at: P(0.5, 0.5), text: 'She holds out a cup.', options: [{ id: 'a', text: 'Take it' }, { id: 'b', text: 'Not yet' }] }); },
  print: () => { const s = SHEETS.find((x) => x.id === q.get('sheet')) ?? SHEETS[0], on = q.get('on') ?? ''; if (on === 'all') for (const f of s.fields) for (const b of f.want) press(s.id, f.id, b); else for (const p of on.split(',').filter(Boolean)) { const [k, v] = p.split('='); for (const b of v) press(s.id, k, b as BlockId); } if (q.has('sealed')) seal(s); for (let i = 0; i < Number(q.get('pull') ?? 0); i++) again(s.id); new PrintTable(desk).show(s); },
  /** Signs in a grid with numbers, drawn as the game draws them (with #blind=7: as a tester has seen them). For docs/playtests/LEARN.md. */
  exam: () => { if (q.has('whole')) setGlyphSwap(blindGlyph); /* put-together signs as whole other signs: files before 25 December */ const all = (q.get('signs') ?? '山川木').split(','), g = el('div', ''); g.style.cssText = 'position:absolute;inset:0;background:var(--washi);display:grid;grid-template-columns:repeat(5,1fr);padding:1.5rem;gap:.6rem;align-items:center'; ui.append(g);
    all.forEach((t, i) => { const c = el('div', ''), n = [...t].length, w = el('div', ''); c.style.cssText = 'display:grid;justify-items:center;gap:.4rem;font-size:1.3rem;color:#8d8379'; w.style.cssText = 'display:flex;height:7rem;align-items:center'; for (const x of t) w.append(inkGlyph(x, n > 1 ? 240 / n : 104)); c.append(w, el('span', '', String(i + 1))); g.append(c); }); },
  prints: async () => { const s = SHEETS[0]; for (const f of s.fields) press(s.id, f.id, '火' as BlockId); seal(s); again(s.id); for (const f of s.fields) for (const b of f.want) press(s.id, f.id, b); seal(s); await pages.book(); },
  strip: () => { const S = (g: string, m?: string, s2?: string): SignView => ({ glyph: g, script: 'kanji', state: m ? 'known' : 'seen', ...(m ? { meaning: m } : {}), ...(s2 ? { sound: s2 } : {}) }); strip.set({ id: 'stele', parts: [{ text: '川', kind: 'slot', shape: 'thing', sign: S('川', 'river') }, { text: 'は', kind: 'cut', sign: S('は', undefined, 'wa') }, { text: '大きい', kind: 'slot', shape: 'how', sign: S('大きい', 'big') }, { text: 'ある', kind: 'plate', sign: S('ある') }, { text: '', kind: 'slot', shape: 'little' }], tray: [{ id: 't1', kind: 'tile', glyph: '小さい', script: 'hira', shape: 'how' }, { id: 't2', kind: 'tile', glyph: '山', script: 'kanji', shape: 'thing' }, { id: 't3', kind: 'tile', glyph: 'が', script: 'hira', shape: 'little', isNew: true }, { id: 't4', kind: 'tile', glyph: '高い', script: 'kanji', shape: 'how' }], slot: (n) => console.log('slot', n), tile: (id, n) => console.log('tile', id, n) }); },
  talk: () => {
    speech.say(P(0.72, 0.74), { who: 'stone', text: '人？', hold: 60 });
    speech.say(P(0.45, 0.79), { who: 'river', text: 'てがみが いる！', romaji: 'tegami ga iru!', hold: 60 });
    speech.say(P(0.2, 0.62), { who: 'lantern', text: 'ドア、ヨシ！', romaji: 'doa, yoshi!', hold: 60 });
    void tell.narrate('A very small stone. It has waited a long time for company.', { hold: 60 });
    tell.label({ at: P(0.6, 0.2), kanji: '山', kana: 'やま', meaning: 'mountain', seconds: 60 });
    tell.hover({ at: P(0.86, 0.62), label: 'A stone lantern', action: 'Look', signs: [game.lookup('山')!, game.lookup('木')!, game.lookup('川')!] });
    void card(desk, { kind: 'scene', sign: '山', title: 'The Smallest Stone' });
  },
  talk2: () => {
    speech.say(P(0.3, 0.6), { who: 'river', text: 'ねこは さかなが すきです。だから、たべます。', romaji: 'neko wa sakana ga suki desu. dakara, tabemasu', hold: 60 });
    speech.say(P(0.75, 0.6), { who: 'robot', text: 'ピカピカ', hold: 60 });
    speech.say(P(0.6, 0.35), { who: 'stone', text: '休', hold: 'click' });
    tell.hint('The fox is looking at the tall tree. It is probably nothing.');
    tell.hover({ at: P(0.14, 0.3), label: 'An old bell', action: 'Ring' });
  },
  act: () => { void card(desk, { kind: 'act', act: 1, title: 'The Stone Folk', line: 'They write what they see. They are in no hurry.' }); },
  end: () => { void card(desk, { kind: 'end', title: 'The path goes on from here. It is still being drawn.', line: 'Thank you for walking this far.', options: [{ id: 'cover', text: 'Back to the cover' }, { id: 'stay', text: 'Look around a little' }] }); },
};
/** Another page in the same window: lab('book', 'tab=words'). For tools/uicheck.mjs, which looks at all of them. */
async function lab(name: string, hash = ''): Promise<void> {
  for (const k of [...q.keys()]) if (k !== 'touch' && k !== 'bg') q.delete(k); for (const h of hash.split('&')) if (h) { const i = h.indexOf('='); q.set(i < 0 ? h : h.slice(0, i), i < 0 ? '' : decodeURIComponent(h.slice(i + 1))); }
  ui.replaceChildren(); mount(); await pages[name]();
}
Object.assign(window, { lab, labPages: Object.keys(pages), idOf: (g: string) => WORDS.find((x) => x.kanji === g)?.id ?? g });
void (async () => { settings.apply(); await loadFonts(); await makePaper(); mount(); await pages[q.get('page') ?? 'materials'](); (window as unknown as { __ready: boolean }).__ready = true; })();
