/**
 * Jokes and magic. main.ts calls installFx(app, game) once; everybody else:
 *
 *   import { fx } from '../fx';
 *   fx.puff([x, y, z]);                    // one line for every small effect, see magic.ts and docs/FX.md
 *   await gags.play('休', { at, size, ctx });   // for two seconds that thing is resting (the game does this by itself through game.gag)
 *   await gags.extra('岩', ctx);                // five seconds: a boulder lands beside her, politely (game.extra)
 *
 * Everything is made once, in the first seconds of the game, a slice per frame, and never again.
 */
import type { App } from '../core/app';
import type { Vector3 } from 'three';
import type { Actor } from '../core/actor';
import { bus } from '../core/events';
import type { SceneCtx } from '../core/scene';
import type { Fox } from '../chars';
import { WORDS } from '../lang/words';
import { Act, type ActDef } from './act';
import { installKnock } from './knock';
import { installLife } from './life';
import { Magic } from './magic';
import { prepare, probe, type Thing } from './probe';
import { EXTRAS, GAGS } from './registry';
import { FloatingSigns } from './signs';
import { refuse } from './refuse';
import './gags/index';
import { U } from '../core/materials';

export type { ActDef } from './act';
export { GAGS, EXTRAS } from './registry';
export type { FxOpts } from './magic';

const sound = new Map<string, string>();
type Ready = ReturnType<Act['bake']>;
interface On { readonly at: readonly [number, number, number]; readonly size: number; readonly ctx: SceneCtx }

interface Gaze { lookTo: unknown; lookFix: Vector3 | null }
/** Whoever stands near turns an eye on it. The function that comes back lets them look where they looked before, unless somebody has told them otherwise meanwhile. */
function glances(ctx: SceneCtx, k: Thing): () => void {
  const list: { x: Actor; to: unknown; fix: Vector3 | null; mine: Vector3 | null }[] = [];
  for (const x of ctx.actors) { if (x === k.actor || !x.visible || (x.pos.x - k.x) ** 2 + (x.pos.z - k.z) ** 2 > 170) continue; const g = x as unknown as Gaze, to = g.lookTo, fix = g.lookFix; x.lookAt([k.x, k.y + k.h * 0.6, k.z]); list.push({ x, to, fix, mine: g.lookFix }); }
  return () => { if (ctx.gone) return; for (const q of list) { const g = q.x as unknown as Gaze; if (g.lookTo || g.lookFix !== q.mine) continue; g.lookTo = q.to; g.lookFix = q.fix; } };
}

export class Gags {
  readonly act: Act;
  readonly event: Act;
  private readonly made = new Map<ActDef, Ready>();
  constructor(readonly app: App, readonly m: Magic) { this.act = new Act(app, m, true); this.event = new Act(app, m, false); }

  /** The joke for a sign or a compound; compounds without one of their own borrow from their last sign, then from the first. Words in kana mean what they sound like: やま is 山. */
  static of(sign: string): ActDef | undefined { if (!sound.size) for (const w of WORDS) if (w.kanji && !sound.has(w.kana)) sound.set(w.kana, w.kanji); sign = sound.get(sign) ?? sign; const c = [...sign]; return GAGS.get(sign) ?? GAGS.get(c[c.length - 1]) ?? GAGS.get(c[0]) ?? GAGS.get('?'); }
  private ready(d: ActDef, a: Act): Ready { let r = this.made.get(d); if (!r) { r = a.bake(d, this.made.size + 1); this.made.set(d, r); } return r; }

  /** Whatever is at this point does its best to be what she called it, for two seconds. */
  play(sign: string, on: On): Promise<void> {
    const d = Gags.of(sign); if (!d || on.ctx.gone) return Promise.resolve(); const c = this.app.cam.right, k = probe(on.ctx, on.at, on.size, c.x, c.z);
    if (k.who === 'fox') return refuse(sign, k.actor as Fox, on.ctx, this.m);
    this.back?.(); const back = this.back = glances(on.ctx, k);
    return this.act.play(this.ready(d, this.act), k, on.ctx).then(() => { if (this.back === back) { this.back = null; back(); } });
  }
  private back: (() => void) | null = null;
  /** The leaf is on its way: the camera makes room for what will happen there (core/lens.ts, joke). */
  room(sign: string, on: On, seconds: number): void { const d = Gags.of(sign); if (!d || on.ctx.gone) return; const c = this.app.cam.right; this.act.tell(this.ready(d, this.act), probe(on.ctx, on.at, on.size, c.x, c.z), seconds); }
  /** Something happens beside her, wherever she is. */
  extra(sign: string, ctx: SceneCtx): Promise<void> {
    const d = EXTRAS.get(sign), p = this.app.player; if (ctx.gone) return Promise.resolve();
    if (!d) return this.play(sign, { at: [p.pos.x, p.pos.y + 0.55, p.pos.z], size: 0.7, ctx }); // a join that everybody needs somewhere, only not here: she tries it on herself
    const c = this.app.cam, s = { x: 0, y: 0 }, at = p.pos.clone();
    // On the side of the picture where there is more room, as near as the ground allows.
    c.project(p.pos.x, p.pos.y, p.pos.z, s); const side = s.x < this.app.width * 0.55 ? 1 : -1; at.addScaledVector(c.right, side * 1.55); at.x += c.right.z * -0.25; at.z += c.right.x * 0.25; if (!ctx.nav.empty) ctx.nav.snap(at, p.pos); if (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 0.8) { at.copy(p.pos).addScaledVector(c.right, side * 1.2); }
    this.event.v[15] = side; const px = c.pixelsPerMetre(at.x, at.y, at.z) * (900 / this.app.height), S = Math.max(1, 96 / Math.max(1, px));
    const r = this.event.play(this.ready(d, this.event), { who: 'thing', actor: null, x: at.x, y: at.y, z: at.z, h: S, w: S, block: -1, front: 0.1, paper: NaN, part: false }, ctx, S); this.event.v[15] = side;
    // She turns towards it, a little towards us, too, and looks; so does the fox.
    const to: [number, number, number] = [at.x, at.y + 0.55 * S, at.z]; if (!p.walking) void p.turnTo([at.x - c.right.z * 1.1, at.y, at.z + c.right.x * 1.1]); for (const x of ctx.actors) if (x === p || (x.name === 'fox' && x.visible)) x.lookAt(to);
    return r.then(() => { if (!ctx.gone) for (const x of ctx.actors) if (x === p || x.name === 'fox') x.lookAt(null); });
  }
  stop(): void { this.act.stop(); this.event.stop(); }
  update(dt: number): void { this.act.update(dt); this.event.update(dt); }

  /** Everything that will ever be drawn is made here, a little per frame. */
  *warm(): Generator<'wait' | undefined> {
    const lean = this.app.pipe.lean, m = this.m, signs = (m.signs ??= new FloatingSigns(this.app)); lean.compileMaterial(signs.glyphs.mesh.material as never);
    for (const x of [m.blobs.mesh, m.flakes.mesh, m.marks.mesh, m.winds.mesh, this.act.face.mesh, this.event.face.mesh]) { lean.compileMaterial(x.material as never); yield; }
    while (!lean.compiled()) yield 'wait';
    for (const x of [m.blobs.mesh, m.flakes.mesh, m.marks.mesh, m.winds.mesh, this.act.face.mesh, this.event.face.mesh]) lean.upload1(x); lean.upload1(signs.glyphs.mesh as never); yield;
    for (const c of '休？言') { signs.glyphs.atlas.slot(c); yield; }
    for (const [set, a] of [[GAGS, this.act], [EXTRAS, this.event]] as const) for (const d of set.values()) { if (this.made.has(d)) continue; const r = this.ready(d, a); a.reach(r); if (r.mesh) { lean.upload1(r.mesh); const s = r.mesh.userData.shadow; if (s) lean.upload1(s as never); } yield; }
    for (let k = 0; k < 4; k++) for (const w of ['森', '川', '人', '雪', 'かに', '花', '口', '金']) { const d = GAGS.get(w); if (d) this.act.rehearse(d, 24); yield; }
  }
}

/** Set by installFx(), before the first scene is built. */
export let fx!: Magic;
export let gags!: Gags;

export function installFx(app: App, game?: { gag: unknown; extra: unknown }): Gags {
  fx = new Magic(app); gags = new Gags(app, fx);
  if (game) { game.gag = (sign: string, on: On) => gags.play(sign, on); game.extra = (sign: string, ctx: SceneCtx) => gags.extra(sign, ctx); }
  const g = gags, m = fx; let warm = false; installLife(app); installKnock(app, m);
  bus.on('scene:enter', () => attach()); bus.on('scene:backdrop', () => attach());
  const attach = (): void => {
    const c = app.ctx; if (!c) return; m.ctx = c; if (!m.signs) m.signs = new FloatingSigns(app);
    for (const x of [m.blobs.mesh, m.flakes.mesh]) c.scene.add(x); c.fx.add(m.marks.mesh, m.winds.mesh); app.chore(prepare(c), c);
  };
  bus.on('scene:leave', () => { g.stop(); });
  // A word is found: the thing itself jumps for joy, and the picture breathes in.
  bus.on('word:named', (e) => { const c = app.ctx; if (!c || c.id !== e.scene || app.input.lockNames.includes('scene')) return; const [x, y, z] = e.at; app.touch.pop({ x, y, z }, 1.9, c.cam); if (!c.cam.shot.eye) c.cam.breathe(0.8); });
  bus.on('step', (e) => m.step(e.who, e.surface, e.x, e.z));
  app.late.push((dt) => {
    if (m.ctx !== app.ctx) { if (m.ctx) { g.stop(); m.clear(); } m.ctx = null; attach(); }
    U.uTime.value = app.time; // what starts in this frame starts now, also in frames that are not drawn
    m.update(dt); g.update(dt);
  });
  // Every joke is made ahead of time, in the pauses between frames. (One that is wanted before that is made when it is played.) The first picture is more urgent.
  app.behind(() => app.chore((function* () { yield* g.warm(); warm = true; })()));
  app.report('fx', () => ({ gag: g.act.playing ? Math.round(g.act.t * 100) / 100 : null, extra: g.event.playing ? Math.round(g.event.t * 100) / 100 : null, warm }));
  return g;
}
