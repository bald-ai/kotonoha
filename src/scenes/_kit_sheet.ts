/**
 * TEST PLACE for the fox that opens: #scene=sheet. Click the fox: it unfolds; click the page: it folds itself with the writing outside.
 * window.__sheet.set('in' | 'out' | 'fox', open) puts it into one state for pictures.
 */
import { defineScene, type SceneCtx } from '../core/scene';
import { MOODS } from '../core/mood';
import { CH, Fox, FoxSheet } from '../chars';
import { LetterInk } from './a4s4.page';
import { layoutLetter } from './a4s4.layout';

let made: { fox: Fox; inside: FoxSheet; outside: FoxSheet } | null = null;
export default defineScene({
  id: 'sheet', title: 'One sheet', mood: { ...MOODS.snowDay, snowfall: 0.1 },
  shots: { main: { look: [0.05, 0.22, 0], yaw: 24, pitch: 22, frame: [1.9, 1.07], fov: 20 }, page: { look: [0, 0, 0], yaw: 0, pitch: 62, frame: [1.0, 0.56], fov: 20 }, close: { look: [0, 0.3, 0], yaw: 24, pitch: 12, frame: [1.2, 0.68], fov: 20 } },
  spawns: { start: { at: [-1.2, 0, 0.3], yaw: 90 } },
  async build(ctx) {
    const g = ctx.geo(3); g.terrain(14, 14, 20, 20, () => -0.002, { kind: 'ground', color: '#e8e4da' }); ctx.add(g); ctx.nav.area([[-6, -6], [6, -6], [6, 6], [-6, 6]]);
    const L = layoutLetter({}), ink = new LetterInk(L), t = ink.uniforms.tPage; ctx.own(ink); await ink.paint(() => ctx.breathe());
    const c = L.signs.find((s) => s.line === 2 && s.c === '、')!, eye: [number, number] = [1 - c.x / L.w, c.y / L.h];
    const inside = new FoxSheet({ inside: true, last: 'R' }).addTo(ctx).letter(t.value, { eye }), outside = new FoxSheet({ inside: false }).addTo(ctx).letter(t.value, { eye });
    const fox = ctx.actor(new Fox(), [0, 0, 0], Math.PI / 2).letter(t.value); made = { fox, inside, outside };
  },
  async start(ctx: SceneCtx) {
    const { fox, inside, outside } = made!; fox.settle('sit'); fox.lookAt(null); fox.wag = 0; ctx.player.place([-1.15, 0, 0.35], Math.PI / 2);
    const only = (w: 'fox' | 'in' | 'out') => { fox.visible = w === 'fox'; inside.visible = w === 'in'; outside.visible = w === 'out'; };
    only('fox'); for (const s of [inside, outside]) { s.at(fox); s.width = 0.72; s.pose(); }
    let state = 0; ctx.interact({ id: 'fox', at: [0, 0.2, 0], r: 0.6, label: 'open', remote: true, use: async () => { if (state === 0) { inside.open = 0; only('in'); await inside.unfold(); state = 1; } else if (state === 1) { outside.open = 5; only('out'); await outside.fold(true); only('fox'); fox.ink = 1; void fox.play('sneeze'); state = 2; } else { fox.ink = 0.1; state = 0; } } });
    (window as unknown as Record<string, unknown>).__sheet = { fox, inside, outside, CH, set: (w: 'fox' | 'in' | 'out', open: number, ink = 1) => { only(w); if (w === 'fox') { fox.ink = ink; fox.cutNow = true; } else { const s = w === 'in' ? inside : outside; s.open = open; s.tip = w === 'in' ? Math.max(0, 1 - Math.max(0, open - 1)) : 1; s.pose(); } }, named: (k: number) => ctx.reveal.set(CH.fox, k) };
  },
});
