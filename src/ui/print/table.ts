/**
 * The printer's table: a sheet with black lines and red signs, the colour blocks below it, a wet cloth, and her seal when all fields have a colour.
 * Take a block (click, touch or keys) and press it on a field; or drag it there. Any colour may lie anywhere. Nothing counts, nothing ends it.
 */
import { keep } from '../../core/keep';
import { str } from '../../game/strings';
import { drawInk } from '../brush';
import { button, el, leave, sentences, svg, words } from '../dom';
import { handOut } from '../copy';
import { onKeys, type Desk } from '../desk';
import { settings } from '../settings';
import { BLOCKS, type BlockId } from './blocks';
import { covered, draw, fieldAt, finished, state, type Look, type Sheet, type Wet } from './engine';
import { rand } from './pen';
import { carved } from './carved';
import { again, hung, press, seal, see, table, wipe, written, type On } from './prints';
import { blockName, remark } from './say';

export const redInk = (g: CanvasRenderingContext2D) => (c: string, x: number, y: number, z: number, color: string): void => { drawInk(g, c, x - z / 2, y - z / 2, z, { color, weight: 1.15, hairs: false }); };
let grainPic: HTMLCanvasElement | null = null;
/** Where the ink did not take: the streaks of the wood, the fibres of the paper. */
export function grain(): HTMLCanvasElement {
  if (grainPic) return grainPic; const c = el('canvas'), r = rand(77); c.width = 1200; c.height = 800; const paint = (): void => {
    const g = c.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, 1200, 800); g.lineCap = 'round';
    for (let i = 0; i < 620; i++) { const y = r() * 800, x = r() * 1200 - 200, l = 160 + r() * 620, b = (r() - 0.5) * 9; g.strokeStyle = `rgba(246,238,220,${0.03 + r() * 0.085})`; g.lineWidth = 0.6 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + b, x + l * 0.7, y - b, x + l, y + b * 0.4); g.stroke(); }
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(247,240,224,${0.1 + r() * 0.3})`; g.fillRect(r() * 1200, r() * 800, 0.7 + r() * 1.3, 0.7 + r() * 0.8); }
    for (let i = 0; i < 260; i++) { const x = r() * 1200, y = r() * 800, a = r() * 3.2, l = 7 + r() * 22; g.strokeStyle = `rgba(250,244,230,${0.08 + r() * 0.16})`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.7) * l * 1.7, y + Math.sin(a + 0.7) * l * 1.7); g.stroke(); }
  }; paint(); keep(c, paint); return (grainPic = c);
}
/** A finished picture in any size, for the notebook and for keeping. */
export function paintPrint(c: HTMLCanvasElement, s: Sheet, on: On, o: Partial<Look> = {}): void { const g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(c.width / 1200, 0, 0, c.height / 800, 0, 0); draw(g, s, { on, t: 0, alive: 0, ink: redInk(g), grain: grain(), ...o }); }

export class PrintTable {
  private root: HTMLElement | null = null;
  private shut: (() => void) | null = null;
  constructor(private readonly desk: Desk) {}
  get open(): boolean { return this.root !== null; }
  close(): void { this.shut?.(); }

  show(sheet: Sheet, done: () => void = () => {}): void {
    if (this.root) return; const s = written(this.desk.game, sheet); const d = this.desk, free = d.stage.hold('print'), unlock = d.stage.input.lock('ui'), root = (this.root = el('div', 'prt')), touch = d.stage.input.touch;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str(`prt.t.${s.id}` as 'prt.t.morning')); see(s.id);
    const paper = el('div', 'prt-sheet'), c = el('canvas'), k = Math.min(2, Math.max(1, devicePixelRatio || 1)); paper.append(c);
    const row = el('div', 'prt-blocks'), slip = el('p', 'prt-said paper t'), after = el('div', 'prt-after'), ghost = el('div', 'prt-ghost');
    let shown = '', hand: BlockId | 'cloth' | null = null, wet: (Wet & { t: number; long: number })[] = [], alive = 0, sealed = 0, clock = 0, dirty = true, off = false, tries = 0;

    const look = (): Look => ({ on: table(s.id), t: clock, alive, wet, seal: sealed, ink: redInk(c.getContext('2d', { willReadFrequently: true })!), grain: grain() });
    let cost = 8, share = 1;
    const paint = (): void => { const t0 = performance.now(), g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(c.width / 1200, 0, 0, c.height / 800, 0, 0); draw(g, s, look()); cost += (performance.now() - t0 - cost) * 0.2; };
    const fit = (): void => { const r = paper.getBoundingClientRect(), w = Math.min(1800, Math.round(r.width * k * share)); if (w > 10 && w !== c.width) { c.width = w; c.height = Math.round((w * 2) / 3); dirty = true; } };

    // ── the ink runs, the picture breathes ──
    let last = 0, raf = 0, due = 0;
    const tick = (now: number): void => {
      raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; clock += dt;
      if (wet.length) { for (const w of wet) { w.t += dt; w.p = Math.min(1, 1 - Math.pow(1 - Math.min(1, w.t / w.long), 2.2)); } const dry = wet.filter((w) => w.p >= 1); wet = wet.filter((w) => w.p < 1); dirty = true; if (dry.length) { this.settle(); } }
      const full = (finished(s, table(s.id)) || shown === 'kept') && !wet.length; // her own colours live, too, as soon as her seal is on them
      if (full && alive < 1) { alive = Math.min(1, alive + dt / 2.6); dirty = true; } if (!full && alive > 0) { alive = Math.max(0, alive - dt * 2); dirty = true; }
      if (sealed && sealed < 1) { sealed = Math.min(1, sealed + dt * 5); dirty = true; }
      // alive: as many pictures a second as the machine gives without sweating
      if (alive && !settings.calm && now >= due) { dirty = true; due = now + Math.min(160, Math.max(33, cost * 2.2)); if (cost > 45 && share === 1) { share = 0.8; cost = 20; fit(); } }
      if (dirty) { dirty = false; paint(); }
    };

    // ── words ──
    let sayOff: (() => void) | null = null;
    const say = (text: string | null, s0 = 0): void => { sayOff?.(); if (!text) { slip.classList.remove('on'); return; } slip.replaceChildren(sentences(text)); slip.classList.add('on'); sayOff = d.after(s0 || 1.8 + text.length * 0.06, () => slip.classList.remove('on')); };

    // ── blocks ──
    /** The block in her hand has printed since she took it: a click on it means "once more", not "put it down" (one of the first players lost the second tree of 林 that way). */
    let used = false;
    const pick = (b: BlockId | 'cloth' | null, quiet = false): void => { if (b && b === hand && !quiet) { if (used) { used = false; d.sfx('tok', { gain: 0.6 }); return; } b = null; } used = false; hand = b; for (const x of row.children) x.classList.toggle('held', (x as HTMLElement).dataset.b === b); root.classList.toggle('holding', !!b); ghost.replaceChildren(...(b ? [b === 'cloth' ? cloth() : carved(b)] : [])); if (!quiet) d.sfx(b ? 'tok' : 'click', { gain: 0.6 }); if (b && !tries && !Object.keys(table(s.id)).length && b !== 'cloth') say(str('prt.how2')); };
    const at = (x: number, y: number): readonly [number, number] => { const r = c.getBoundingClientRect(); return [((x - r.left) / r.width) * 1200, ((y - r.top) / r.height) * 800]; };
    const put = (x: number, y: number, field = fieldAt(s, x, y)): boolean => {
      if (!hand) { if (field) { say(str('prt.how')); row.classList.remove('look'); void row.offsetWidth; row.classList.add('look'); } return false; } if (!field) { if (x > 30 && x < 1170 && y > 30 && y < 770) say(str('prt.none')); return false; }
      const f = s.fields.find((q) => q.id === field)!, on = table(s.id)[field] ?? [], q = state(f, on);
      if (hand === 'cloth') { if (!on.length) { say(str('prt.clean')); return false; } wipe(s.id, field); wet = wet.filter((w) => w.field !== field); d.sfx('sweep'); d.sfx('plip', { delay: 0.12, gain: 0.6 }); dirty = true; this.settle(); return true; }
      if (q.ok && f.want.includes(hand)) { d.sfx('thud', { gain: 0.4 }); say(str('prt.same')); return false; }
      if (on.length > 2) { d.sfx('thud', { gain: 0.4 }); say(str('prt.full')); return false; }
      tries++; used = true; press(s.id, field, hand); const z = state(f, table(s.id)[field]); wet.push({ field, x, y, p: 0, t: 0, long: settings.calm ? 0.15 : 1.05 });
      ghost.classList.add('down'); d.after(0.16, () => ghost.classList.remove('down')); d.sfx('stamp'); d.sfx(z.ok ? 'flood' : 'brushdown', { delay: 0.08, gain: z.ok ? 0.55 : 0.7 }); if (z.ok) d.sfx('right', { delay: 0.5, gain: 0.5 }); else if (z.other) d.sfx(['pof', 'boing', 'pon'][tries % 3] as 'pof', { delay: 0.35, gain: 0.5 });
      const line = z.other ? remark(f, table(s.id)[field]) : !z.ok ? str('prt.half') : null; if (line) d.after(0.45, () => { if (this.root === root) say(line); }); else say(null);
      return true;
    };
    const cloth = (): SVGSVGElement => svg('0 0 100 100', '<path class="cl" d="M12 40C20 22 34 26 48 20 66 12 84 22 88 38 92 54 82 60 84 74 66 88 52 78 38 84 24 88 10 78 14 62 16 54 8 50 12 40z"/><path class="cl-l" d="M24 42c14 6 22-6 40 0M22 60c18-8 30 6 52-2M46 24c-2 14 6 20 0 34"/>');
    for (const b of [...s.blocks, 'cloth'] as (BlockId | 'cloth')[]) {
      const e = button(`prt-block${b === 'cloth' ? ' cloth' : ''}`, str(b === 'cloth' ? 'prt.cloth' : blockName(b)), (ev) => { if (ev.detail === 0) pick(b); }, b === 'cloth' ? cloth() : carved(b)); e.dataset.b = b; e.dataset.k = `option:${b}`; if (b !== 'cloth') e.style.setProperty('--ink', BLOCKS[b].tint);
      e.addEventListener('pointerdown', (ev) => { if (ev.button) return; ev.preventDefault(); const had = hand === b; if (!had) pick(b); drag = { x: ev.clientX, y: ev.clientY, moved: false, had, id: ev.pointerId }; follow(ev); }); row.append(e);
    }
    // ── a finger or a mouse ──
    let drag: { x: number; y: number; moved: boolean; had: boolean; id: number } | null = null;
    const lift = (ev: PointerEvent): number => (ev.pointerType === 'mouse' ? 0 : 3.2 * parseFloat(getComputedStyle(document.documentElement).fontSize));
    const follow = (ev: PointerEvent): void => { ghost.style.transform = `translate(${ev.clientX}px,${ev.clientY - (drag ? lift(ev) : 0)}px)`; ghost.classList.toggle('on', !!hand && (ev.pointerType === 'mouse' || !!drag?.moved)); };
    root.addEventListener('pointermove', (ev) => { if (drag && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 9) drag.moved = true; follow(ev); });
    root.addEventListener('pointerup', (ev) => { if (!drag) return; const g = drag; drag = null; if (g.moved) { const [x, y] = at(ev.clientX, ev.clientY - lift(ev)); if (x > 0 && x < 1200 && y > 0 && y < 800) put(x, y); if (ev.pointerType !== 'mouse') ghost.classList.remove('on'); } else if (g.had) pick(hand); });
    root.addEventListener('pointercancel', () => { drag = null; ghost.classList.remove('on'); }); root.addEventListener('pointerleave', () => { if (!drag) ghost.classList.remove('on'); });
    c.addEventListener('pointerdown', (ev) => { if (ev.button || drag) return; ev.preventDefault(); const [x, y] = at(ev.clientX, ev.clientY); put(x, y); follow(ev); if (touch) ghost.classList.remove('on'); });
    // the same with keys: every red sign is a button nobody sees
    for (const f of s.fields) { const e = button('prt-field', f.sign, () => { put(f.at[0], f.at[1], f.id); }); e.dataset.k = `field:${f.id}`; e.style.left = `${f.at[0] / 12}%`; e.style.top = `${f.at[1] / 8}%`; e.setAttribute('aria-label', f.sign); e.lang = 'ja'; paper.append(e); }

    // ── what comes when every field has a colour ──
    this.settle = () => {
      const on = table(s.id), ok = finished(s, on), all = covered(s, on), was = hung(s.id), same = !!was && JSON.stringify(was) === JSON.stringify(on), what = !all ? '' : same ? 'kept' : ok ? 'ok' : 'own'; if (what === shown) return; const before = shown; shown = what; sealed = same ? sealed || 1 : 0; dirty = true;
      after.replaceChildren(); after.classList.toggle('on', !!what); if (!what) return;
      if (what !== 'kept') { const b = button('prt-seal', str('prt.seal'), () => { seal(s); pick(null, true); ghost.classList.remove('on'); sealed = 0.02; d.sfx('stamp'); d.sfx('drum', { gain: 0.5, delay: 0.05 }); if (!ok) say(str('prt.own')); this.settle(); }, svg('0 0 100 100', '<path d="M18 8h64v44H18z" class="sl-w"/><path d="M18 52h64v14H18z" class="sl-r"/><path d="M30 8c0-10 40-10 40 0" class="sl-w"/>'), words(str('prt.seal'))); b.dataset.k = 'option:seal'; after.append(b); if (ok && before !== 'ok') { d.sfx('chime', { delay: 0.7, gain: 0.7 }); d.after(1.1, () => { if (this.root === root && shown === 'ok') say(str(`prt.d.${s.id}` as 'prt.d.morning')); }); } return; }
      const a = button('btn', str('prt.keep'), () => { void this.save(s, on).then((r) => say(str(r ? 'prt.kept' : 'prt.nokeep'))); }, words(str('prt.keep'))), b = button('btn', str('prt.again'), () => { again(s.id); d.sfx('peel'); const back = done; done = () => {}; this.close(); this.show(sheet, back); }, words(str('prt.again'))), e = button('btn', str('prt.hang'), () => this.close(), words(str('prt.hang')));
      a.dataset.k = 'option:keep'; b.dataset.k = 'option:again'; e.dataset.k = 'option:hang'; after.append(e, a, b);
    };
    const close = button('nb-close', str('prt.hang'), () => this.close(), svg('0 0 40 40', '<path d="M10 9c7 6 13 13 20 22M30 9C23 16 17 23 10 31"/>')); close.dataset.k = 'close';
    root.append(el('i', 'prt-wood'), el('div', 'prt-in', paper, slip, row), after, ghost, close); d.full.append(root); paint0(); d.show(root); d.sfx('page'); d.sfx('tray', { delay: 0.2, gain: 0.6 }); this.settle();
    function paint0(): void { fit(); paint(); }
    keep(c, () => { dirty = true; }); raf = requestAnimationFrame(tick); const size = (): void => { off = off || !root.isConnected; if (!off) fit(); }; window.addEventListener('resize', size);
    if (!Object.keys(table(s.id)).length) d.after(0.9, () => { if (this.root === root) say(str(s === sheet ? 'prt.how' : 'prt.pulled'), s === sheet ? 7 : 4); });
    const keys = onKeys((e) => { if (e.code === 'Escape') { if (hand) pick(null); else this.close(); return true; } const n = /^Digit([1-9])$/.exec(e.code); if (n) { const b = row.children[+n[1] - 1] as HTMLElement | undefined; if (b) pick(b.dataset.b as BlockId); return true; }
      if (e.code.startsWith('Arrow')) { const all = [...root.querySelectorAll<HTMLElement>('button')], i = all.indexOf(document.activeElement as HTMLElement); all[(i + (e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : all.length - 1)) % all.length]?.focus({ preventScroll: true }); return true; }
      return !((e.code === 'Space' || e.code === 'Enter' || e.code === 'Tab') && document.activeElement instanceof HTMLButtonElement) && e.code !== 'Tab'; });
    this.shut = () => { if (this.root !== root) return; this.root = this.shut = null; cancelAnimationFrame(raf); window.removeEventListener('resize', size); keys(); free(); unlock(); sayOff?.(); root.classList.remove('on'); leave(root, 'out', 480); d.sfx('page'); done(); };
  }
  private settle: () => void = () => {};
  /** The print as a picture file, large enough for a wall. */
  private async save(s: Sheet, on: On): Promise<boolean> {
    const c = el('canvas'); c.width = 2400; c.height = 1600; paintPrint(c, s, on, { t: 0, alive: 1, seal: 1 }); // (t = 0: everything at its best)
    const b = await new Promise<Blob | null>((r) => { c.toBlob(r, 'image/jpeg', 0.92); }); c.width = c.height = 0; return b ? handOut(`kotonoha-${s.id}.jpg`, b, 'image/jpeg') : false;
  }
}
