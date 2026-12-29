/**
 * Scenes. One file per place in src/scenes, picked up automatically (files need `export default defineScene({...})`).
 * See src/scenes/_example.ts for a complete one with comments, docs/ARCH.md for the long version.
 */
import { Box3, BufferGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Scene, Vector3, Euler, type Material, type Object3D, type RawShaderMaterial } from 'three';
import { Geo, inPoly, type Col, type V2, type V3 } from '../kit/geo';
import type { App } from './app';
import { loosen, type Actor, type Spot } from './actor';
import type { CameraRig, Shot } from './camera';
import { damp, type Ease } from './ease';
import { bus, type Bus } from './events';
import { Halos, type Light } from './fx';
import { Interactable, Interactables, type InteractDef } from './interact';
import { MAT, U } from './materials';
import type { Mood, MoodSpec } from './mood';
import { Nav } from './nav';
import { looks, things, triangles } from './order';
import { CH_ALWAYS } from '../kit/geo';
import { Reveal } from './reveal';
import { Script } from './script';
import { store, type Store } from './store';

export interface SpawnPoint { at: V3; /** facing in degrees: 0 = towards the viewer, 90 = right */ yaw?: number }

export interface SceneDef {
  /** 'a1s2': act 1, scene 2. Used in saves and in the address (#scene=a1s2). */
  id: string;
  /** Shown to the player when the scene opens. */
  title?: string;
  /** The words of this scene, one reveal channel each. ctx.ch('木') gives the number to paint with. */
  words?: readonly string[];
  /** Light, sky and weather when the scene opens. */
  mood?: Partial<MoodSpec>;
  /** Camera pictures. `main` is where the scene opens. */
  shots: { main: Shot } & Record<string, Shot>;
  /** Named entrances. The first one is the default. */
  spawns: Record<string, SpawnPoint>;
  /** 'steps' (default): the unnamed ground gains a little colour with every word found. 'manual': you drive channel 0 yourself. */
  base?: 'steps' | 'manual';
  /** Scenes that can follow from here (for the climb page and tests). They need no preparing: building is faster than the ink closes. */
  next?: readonly string[];
  /** Make everything. Call `await ctx.breathe()` between big pieces so the ink animation stays smooth. */
  build(ctx: SceneCtx): void | Promise<void>;
  /** Runs when the scene is on stage, while the ink opens (await ctx.opened to wait for a clear view). Cutscenes and set-up from saved flags go here. */
  start?(ctx: SceneCtx, spawn: string): void | Promise<void>;
  /**
   * start() does nothing but dress the place (from its flags) until `await ctx.opened`: no story, no words, no silence. Then it runs behind the title already, and
   * the cover shows the place in the colours she has given it, not as white paper. `opened` comes when she goes on.
   */
  early?: boolean;
  /** Every frame, dt in seconds. Don't create objects here. */
  update?(dt: number, ctx: SceneCtx): void;
}
/** Only gives you type checking and completion. */
export const defineScene = (d: SceneDef): SceneDef => d;

export interface AddOptions {
  /** Cast a shadow. Default true. */
  shadow?: boolean;
  /** A surface from worldMaterial(); `depth` from depthMaterial() if it moves vertices. */
  material?: RawShaderMaterial;
  depth?: RawShaderMaterial;
  /** ctx.instances: they move all the time (27 at most). Write into instanceMatrix.array; nothing has to be marked and nothing is sent as a buffer. With a material of your own: live() in core/materials. */
  live?: boolean;
}
export interface PropOptions {
  /** 'still' (default): shadow map is redrawn only when the prop moves. 'live': always moving (a swinging lantern). false: none. */
  shadow?: 'still' | 'live' | false;
  material?: RawShaderMaterial;
  depth?: RawShaderMaterial;
}
export interface Placement {
  at: V3;
  /** Radians around the vertical axis. */
  yaw?: number;
  scale?: number | V3;
  /** Tilt in radians [x, z]. */
  tilt?: V2;
  /** Word channel; default: what the geometry was painted with. */
  word?: number;
  /** Brightness, 1 = as painted. */
  bright?: number;
}

interface PropRec { mesh: Object3D; last: Float32Array; live: boolean; /** pictures in which it moved, less those in which it stood */ busy: number }
interface Zone { poly: readonly V2[]; in: boolean; enter?: () => void; leave?: () => void }

const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), sv = new Vector3(), pv = new Vector3();

/** Everything a scene can do. One per visit; gone when the player leaves. */
export class SceneCtx {
  /** What is drawn. You normally never touch it: use add, prop, instances, actor. */
  readonly scene = new Scene();
  /** See-through things drawn on the finished print: halos, weather, floating lettering. Materials: fxMaterial() + FX_HIDE in look.ts. */
  readonly fx = new Scene();
  /** Coloured brush strokes laid over the pigment layer (grass, needles, bark): grey ink before a thing is named, colour after. paintMaterial(). */
  readonly paint = new Scene();
  /** Black ink on top of everything painted: r = contour weight / 2, g = stroke, b = greenish. inkMaterial(). */
  readonly ink = new Scene();
  readonly castStill = new Scene();
  readonly castLive = new Scene();
  /** A close view in front of which nothing else can be seen (hands before a painted wall): only these are drawn, in this order. Everything else, sky, shadows and weather included, costs nothing meanwhile. null = everything. */
  /** This place composes all of its pictures itself: nothing that stands before her is torn open (app.ts, peek). */ whole = false;
  only: { readonly world: readonly Object3D[]; readonly fx: readonly Object3D[]; readonly letters: readonly Object3D[] } | null = null;
  readonly nav = new Nav();
  readonly reveal = new Reveal();
  readonly items = new Interactables();
  readonly script = new Script();
  readonly actors: Actor[] = [];
  readonly flags: Store = store;
  readonly bus: Bus = bus;
  /** Size of everything still that casts a shadow, for the shadow map. */
  readonly bounds = new Box3();
  /** Resolves when the ink has opened and the picture is clear. */
  readonly opened: Promise<void>;
  openedNow!: () => void;
  /** The picture is clear, even if it is only the one behind the title. */
  readonly shown: Promise<void>;
  shownNow!: () => void;
  /** Dressed, but the title still lies over it (SceneDef.early). */
  behind = false;
  /** Seconds since the scene opened. */
  time = 0;
  /** Set once the player has left. */
  gone = false;
  private moving = new Group();
  private props: PropRec[] = [];
  private zones: Zone[] = [];
  private updates: ((dt: number) => void)[] = [];
  private owned: { dispose(): void }[] = [];
  private offs: (() => void)[] = [];
  readonly halos = new Halos();
  /** No birds and fireflies here (src/fx/life.ts). Set it in build(). */
  quiet = false;
  private chans = new Map<string, number>();

  constructor(readonly app: App, readonly def: SceneDef) {
    this.opened = new Promise((r) => { this.openedNow = r; }); this.shown = new Promise((r) => { this.shownNow = r; });
    (def.words ?? []).forEach((w, i) => { this.chans.set(w, i + 1); if (store.is(`named.${def.id}.${w}`)) this.found.add(w); });
    this.on('flag', (e) => { const k = `named.${def.id}.`; if (e.key.startsWith(k)) { if (e.value) this.found.add(e.key.slice(k.length)); else this.found.delete(e.key.slice(k.length)); } });
    if ((def.words?.length ?? 0) > CH_ALWAYS - 1) throw new Error(`Scene ${def.id}: more than ${CH_ALWAYS - 1} words`);
    for (const s of [this.scene, this.fx, this.paint, this.ink, this.castStill, this.castLive]) s.matrixWorldAutoUpdate = false;
    this.scene.add(this.moving);
    this.moving.matrixAutoUpdate = false;
  }

  // --- shortcuts
  get id(): string { return this.def.id; }
  get player(): Actor { return this.app.player; }
  get cam(): CameraRig { return this.app.cam; }
  get mood(): Mood { return this.app.mood; }

  // --- words and colour
  /** Channel of a word of this scene, for the Geo brush: g.paint({ word: ctx.ch('木') }). */
  ch(word: string): number {
    const c = this.chans.get(word);
    if (c === undefined) throw new Error(`Scene ${this.id}: "${word}" is not in words: [${[...this.chans.keys()].join(' ')}]`);
    return c;
  }
  /** Has the player named it (now or on an earlier visit)? Cheap: fine to ask every frame. */
  named(word: string): boolean { return this.found.has(word); }
  private found = new Set<string>();
  /** Words of this scene that are named. */
  get namedCount(): number { let n = 0; for (const w of this.chans.keys()) if (this.named(w)) n++; return n; }
  /** The word is understood: its colour floods out from `at`, it is remembered, and everyone is told. Resolves when the flood has passed. */
  async name(word: string, at: Spot = this.player, o: { seconds?: number; reach?: number } = {}): Promise<void> {
    const c = this.ch(word), p = 'pos' in at ? at.pos : at, x: V3 = Array.isArray(p) ? (p.length === 3 ? (p as unknown as V3) : [p[0], 0, p[1]]) : [(p as Vector3).x, (p as Vector3).y, (p as Vector3).z];
    if (this.named(word) && this.reveal.isOpen(c)) return;
    store.set(`named.${this.id}.${word}`);
    bus.emit('word:named', { word, scene: this.id, at: x });
    this.baseTint();
    await this.reveal.flood(c, x, o);
  }
  /** Engine: colour state for a fresh visit. */
  restoreWords(): void { for (const [w, c] of this.chans) if (this.named(w)) this.reveal.set(c, 1); if (this.namedCount) this.reveal.set(0, 0.001); this.baseTint(true); }
  private baseTint(now = false): void {
    if (this.def.base === 'manual' || !this.chans.size) return;
    const k = this.namedCount / this.chans.size, s = k >= 1 ? 1 : k * 0.55;
    if (now) this.reveal.set(0, s); else this.reveal.tint(0, s);
  }

  // --- building
  /** A mesh builder. Same number, same result. */
  geo(seed = 1): Geo { return new Geo(seed); }
  /** Lets a frame pass when this frame's building time is used up. Call it often; it costs nothing when there is time left. */
  breathe(): Promise<void> { return this.app.breathe(); }
  /**
   * Work for things that are not in the first picture of this place (a page still in its envelope, signs in the next street). Behind the first cover it is done
   * after the cover is up, and she cannot go on before it is finished; everywhere else at once.
   */
  async later(job: () => Promise<void>): Promise<void> { if (this.app.hurry) this.rest.push(job); else await job(); }
  /** Engine: what later() has put off. */
  readonly rest: (() => Promise<void>)[] = [];
  /** Something that never moves: one draw call. Put as much as you can into one Geo, split by region (left, right, far) so what is out of view can be skipped. */
  add(g: Geo | BufferGeometry, o: AddOptions = {}): Mesh {
    const geometry = g instanceof Geo ? g.bake() : g, m = new Mesh(geometry, o.material ?? MAT.world);
    m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false;
    this.scene.add(m); if (o.shadow !== false) this.grow(geometry, null);
    if (o.shadow !== false) this.caster(m, o.depth ?? MAT.worldDepth, this.castStill);
    return m;
  }
  /** Something you will move, turn or hide: a door, a lever, a boat. Change position/rotation/scale/visible freely, the rest follows. */
  prop(g: Geo | BufferGeometry, o: PropOptions = {}): Mesh {
    const m = new Mesh(g instanceof Geo ? g.bake() : g, o.material ?? MAT.world);
    m.rotation.order = 'YXZ';
    this.moving.add(m);
    if (o.shadow !== false) this.caster(m, o.depth ?? MAT.worldDepth, o.shadow === 'live' ? this.castLive : this.castStill);
    this.props.push({ mesh: m, last: new Float32Array(17).fill(NaN), live: o.shadow === 'live' || o.shadow === false, busy: 0 });
    return m;
  }
  /** Many copies of one shape in one draw call: grass, stones, trees, fence posts. */
  instances(g: Geo | BufferGeometry, list: readonly Placement[], o: AddOptions = {}): InstancedMesh {
    const geometry = g instanceof Geo ? g.bake() : g, n = list.length, m = new InstancedMesh(geometry, o.material ?? (o.live ? MAT.instLive : MAT.inst), n), x = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const p = list[i], s = p.scale ?? 1;
      e.set(p.tilt?.[0] ?? 0, p.yaw ?? 0, p.tilt?.[1] ?? 0);
      m4.compose(pv.set(p.at[0], p.at[1], p.at[2]), q.setFromEuler(e), typeof s === 'number' ? sv.setScalar(s) : sv.set(s[0], s[1], s[2]));
      m4.toArray(m.instanceMatrix.array, i * 16);
      x[i * 4] = p.word ?? 255; x[i * 4 + 1] = (i * 97) & 255; x[i * 4 + 2] = Math.max(0, Math.min(255, Math.round((p.bright ?? 1) * 128))); x[i * 4 + 3] = (i * 5) % 250;
    }
    geometry.setAttribute('iaux', new InstancedBufferAttribute(x, 4));
    m.computeBoundingSphere(); m.computeBoundingBox();
    m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false;
    this.scene.add(m); if (o.shadow !== false) this.grow(null, m);
    if (o.shadow !== false) {
      const c = new InstancedMesh(geometry, o.depth ?? (o.live ? MAT.instLiveDepth : MAT.instDepth), n);
      c.instanceMatrix = m.instanceMatrix; c.boundingSphere = m.boundingSphere; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false;
      this.castStill.add(c); this.app.shadows.dirty = true;
    }
    return m;
  }
  /**
   * Any other mesh with its own material (leaf cards, special water). `layer`: 'world' writes the pigment layer (same outputs as WORLD_FRAG),
   * 'paint' lays strokes over it, 'ink' the ink layer, 'fx' goes on top of the finished print. It must not move; give it a bounding sphere or set frustumCulled = false.
   */
  mesh<M extends Mesh>(m: M, layer: 'world' | 'paint' | 'ink' | 'fx' = 'world', depth?: RawShaderMaterial): M {
    m.matrixAutoUpdate = false; m.updateMatrix(); m.matrixWorld.copy(m.matrix); m.matrixWorldAutoUpdate = false;
    (layer === 'world' ? this.scene : layer === 'paint' ? this.paint : layer === 'ink' ? this.ink : this.fx).add(m);
    if (layer === 'fx') this.owned.push(m.geometry); // the other layers are cleared as a whole; this one also holds the weather
    if (depth) {
      const inst = (m as unknown as InstancedMesh).isInstancedMesh, c = inst ? new InstancedMesh(m.geometry, depth, (m as unknown as InstancedMesh).count) : new Mesh(m.geometry, depth);
      if (inst) { (c as unknown as InstancedMesh).instanceMatrix = (m as unknown as InstancedMesh).instanceMatrix; (c as unknown as InstancedMesh).boundingSphere = (m as unknown as InstancedMesh).boundingSphere; }
      c.frustumCulled = m.frustumCulled; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld = m.matrixWorld; this.castStill.add(c); this.app.shadows.dirty = true;
    }
    return m;
  }
  /** Painted light around a lantern or window. Brighter at night, appears with its word. Keep what it returns to carry it about (.move) or to turn it down (.power 0..1). */
  light(at: V3, o: { r?: number; color?: Col; word?: number } = {}): Light { return this.halos.add(at, o.r ?? 1.6, o.color ?? '#ffb455', o.word ?? CH_ALWAYS); }
  /** Bring someone on stage. They are updated, drawn, given a shadow and taught the floor plan. */
  actor<A extends Actor>(a: A, at?: Spot, yaw = 0): A {
    a.nav = this.nav; loosen(a);
    if (!this.actors.includes(a)) this.actors.push(a);
    this.moving.add(a.root);
    a.root.traverse((o) => { if ((o as Mesh).isMesh) this.caster(o as Mesh, MAT.worldDepth, this.castLive); });
    for (const p of a.puppets) { this.scene.add(p.mesh); this.castLive.add(p.shadow); }
    if (at) a.place(at, yaw);
    return a;
  }
  /** Take someone off stage (they are not destroyed). */
  dismiss(a: Actor): void {
    const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1);
    a.stop(); a.root.removeFromParent(); for (const p of a.puppets) { p.mesh.removeFromParent(); p.shadow.removeFromParent(); }
    for (const c of this.castLive.children.slice()) if (c.userData.of && !this.inTree(c.userData.of as Object3D)) c.removeFromParent();
  }
  private inTree(o: Object3D): boolean { let x: Object3D | null = o; while (x) { if (x === this.scene) return true; x = x.parent; } return false; }
  private caster(m: Mesh, mat: Material, to: Scene): void {
    const c = new Mesh(m.geometry, mat);
    c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld = m.matrixWorld; c.userData.of = m;
    Object.defineProperty(c, 'visible', { get: () => m.visible, set: () => { /* follows the original */ } });
    to.add(c);
    if (to === this.castStill) this.app.shadows.dirty = true;
  }
  private grow(g: BufferGeometry | null, m: InstancedMesh | null): void {
    if (m) { if (m.boundingBox) this.bounds.union(m.boundingBox); return; }
    if (!g) return;
    if (!g.boundingBox) g.computeBoundingBox();
    this.bounds.union(g.boundingBox!);
  }
  /** Something with dispose() that should go when the scene goes. */
  own<T extends { dispose(): void }>(x: T): T { this.owned.push(x); return x; }
  /** A handle for film scripts and tests (#manual), never in her game: window[name], as long as this place is on stage. (Hung there by hand it would keep the whole place in memory for ever.) */
  expose(name: string, value: unknown): void { if (!this.app.params.manual) return; const w = globalThis as Record<string, unknown>; w[name] = value; this.own({ dispose: () => { if (w[name] === value) w[name] = undefined; } }); }

  // --- living
  /** Something to click. See core/interact.ts. */
  interact(d: InteractDef): Interactable { return this.items.add(d); }
  /** Runs when the player walks into / out of an area. */
  zone(poly: readonly V2[], o: { enter?: () => void; leave?: () => void }): void { this.zones.push({ poly, in: false, ...o }); }
  /** Glide to a shot while the player is inside the area, and back to `out` after. */
  shotZone(poly: readonly V2[], shot: string, o: { out?: string; seconds?: number } = {}): void {
    this.zone(poly, { enter: () => { void this.cam.play(shot, o.seconds ?? 1.8); }, leave: () => { void this.cam.play(o.out ?? 'main', o.seconds ?? 1.8); } });
  }
  /** Called every frame. Returns a function that removes it. */
  onUpdate(fn: (dt: number) => void): () => void { this.updates.push(fn); return () => { const i = this.updates.indexOf(fn); if (i >= 0) this.updates.splice(i, 1); }; }
  /** Listen while this scene is on. */
  on: Bus['on'] = (name, fn) => { const off = bus.on(name, fn); this.offs.push(off); return off; };

  // --- time (see core/script.ts)
  wait(seconds: number): Promise<void> { return this.script.wait(seconds); }
  tween(seconds: number, fn: (k: number) => void, ez?: Ease): Promise<void> { return this.script.tween(seconds, fn, ez); }
  until(cond: () => boolean): Promise<void> { return this.script.until(cond); }
  after(seconds: number, fn: () => void): () => void { return this.script.after(seconds, fn); }
  every(seconds: number, fn: () => void): () => void { return this.script.every(seconds, fn); }
  /** Cutscene: the player can't walk or click until fn is done. The view keeps moving. `skip: true`: the player may run it to its end at once. */
  async cutscene(fn: () => Promise<void>, o: { skip?: boolean } = {}): Promise<void> {
    const unlock = this.app.input.lock('cutscene'), p = fn();
    if (o.skip) this.app.skippable(p);
    try { await p; } finally { unlock(); }
  }
  /** A sound by name, optionally at a place. */
  sfx(name: string, at?: V3): void { bus.emit('sfx', at ? { name, at } : { name }); }
  /** Leave for another scene. */
  go(scene: string, spawn?: string): Promise<void> { return this.app.go(scene, spawn); }

  // --- engine side
  finishBuild(): void { this.halos.build(this.fx); if (this.bounds.isEmpty()) this.bounds.set(new Vector3(-5, 0, -5), new Vector3(5, 5, 5)); this.nav.build(); this.sortScene(); }
  /** Near things first, so hidden pixels are never painted (order.ts). */
  private sortScene(): void { things(this.scene, looks(this.def.shots.main)); }
  /** The same inside the large drawings, a few milliseconds in all. */
  order(): Generator<void> { return triangles(this.scene, looks(this.def.shots.main)); }
  update(dt: number): void {
    this.time += dt;
    this.script.update(dt);
    this.def.update?.(dt, this);
    for (let i = 0; i < this.updates.length; i++) this.updates[i](dt);
    for (let i = 0; i < this.actors.length; i++) { const a = this.actors[i]; a.preUpdate(dt); a.update(dt); }
    this.items.update();
    if (this.navSeen !== this.nav.version) { this.navSeen = this.nav.version; for (const a of this.actors) a.rescue(); }
    if (this.behind) return; // (behind the title nobody walks in or out: whoever closed the game on the way out goes on when she goes on)
    const p = this.player.pos, s = this.stood; if (s[0] === p.x && s[1] === p.z && s[2] === this.zones.length) return; // she stands where she stood
    s[0] = p.x; s[1] = p.z; s[2] = this.zones.length;
    for (let i = 0; i < this.zones.length; i++) { const z = this.zones[i], now = inPoly(z.poly, p.x, p.z); if (now !== z.in) { z.in = now; if (now) z.enter?.(); else z.leave?.(); } }
  }
  private readonly stood = new Float64Array([NaN, NaN, -1]);
  /** For the shaders: lanterns near the look point, and what can be used right now (its lines are drawn double). Returns the number of lanterns. */
  marks(at: Vector3, dt: number): number {
    const u = U.uUsable.value, l = this.items.list; let n = 0;
    for (let i = 0; i < l.length && n < 16; i++) {
      const it = l[i]; if (it.def.quiet) continue;
      it.seen = damp(it.seen, it.on ? 1 : 0, 5, dt);
      if (it.seen < 0.02) continue;
      const o = n++ * 4; u[o] = it.pos.x; u[o + 1] = it.pos.y; u[o + 2] = it.pos.z; u[o + 3] = Math.floor(Math.max(1.2, (it.def.r ?? 0.7) * 1.8) * 100) + Math.min(0.98, it.seen);
    }
    for (let o = n * 4 + 3; o < 64; o += 4) u[o] = 0;
    return this.halos.light(at, this.reveal);
  }
  private navSeen = 0;
  /** World matrices of everything that moves; asks for a new still shadow map when a still prop moved. */
  private restless = false; private nth = 0;
  matrices(): void {
    this.moving.updateMatrixWorld();
    for (let k = 0; k < this.props.length; k++) {
      const r = this.props[k]; if (r.live) continue;
      const w = r.mesh.matrixWorld.elements, l = r.last, v = r.mesh.visible ? 1 : 0;
      let same = l[16] === v;
      // Less than a quarter of a point of the shadow map is no move: whatever glides to its place comes closer and closer for ever, and had the whole map drawn again in every frame.
      for (let i = 0; same && i < 16; i++) if (!(Math.abs(w[i] - l[i]) < (i < 12 ? 0.0015 : 0.004))) same = false;
      if (!same) for (let i = 0; i < 16; i++) l[i] = w[i];
      // What has not come to rest for four seconds never will (somebody plays with it): from then on the big map follows in every fourth picture only.
      if (!same) { l[16] = v; if (r.busy < 240) { r.busy++; this.app.shadows.dirty = true; } else this.restless = true; } else if (r.busy > 0) r.busy--;
    }
    if (this.restless && (++this.nth & 3) === 0) { this.restless = false; this.app.shadows.dirty = true; }
  }
  dispose(): void {
    this.gone = true;
    this.script.clear();
    for (const f of this.offs) f();
    for (const a of this.actors.slice()) { if (this.app.keeps(a)) this.dismiss(a); else a.dispose(); }
    for (const s of [this.scene, this.paint, this.ink]) s.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); if ((m as InstancedMesh).isInstancedMesh) (m as InstancedMesh).dispose(); } });
    this.halos.dispose();
    for (const o of this.owned) o.dispose();
    this.owned.length = this.updates.length = this.zones.length = this.actors.length = 0;
  }
}
