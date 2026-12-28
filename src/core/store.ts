/**
 * What the game remembers: story flags plus one free-form section per module. Saved to localStorage when that works
 * (it throws inside some sandboxed frames; then the game still runs, it just forgets when the tab closes).
 *
 *   store.set('grove.guard.asleep', true);
 *   if (store.get('grove.guard.asleep')) ...
 *   const book = store.section('book', () => ({ known: [] as string[], guesses: {} as Record<string, string> }));
 *   book.known.push('木'); store.touch();          // touch() = "I changed a section, please save soon"
 */
import { bus } from './events';

export type Flag = boolean | number | string;
export const SAVE_VERSION = 1;
/** Her own copy (src/ui/copy.ts writes a gift with an id into the page) has a drawer of its own: the giver may have tried the game in the same browser, and her present must still begin with the envelope. */
const OWNER = ((): { id?: unknown; kana?: unknown; name?: unknown } | null => { try { return JSON.parse(globalThis.document?.getElementById('gift')?.textContent || 'null'); } catch { return null; } })();
const KEY = OWNER ? `kotonoha.her.${String(OWNER.id ?? '').slice(0, 24)}` : 'kotonoha.save', WHO = String(OWNER?.kana || OWNER?.name || '').slice(0, 40);

export interface SaveFile { v: number; scene: string; spawn: string; flags: Record<string, Flag>; sec: Record<string, unknown>; /** When it was written last (saves from before 24 December have none). */ t?: number; /** Whose copy wrote it: her name, if the giver gave one. */ who?: string; /** The drawer it was taken from, see take(). */ from?: string }
/** A climb in another drawer of this browser: an older copy of the game, or the one this copy has put aside. */
export interface Drawer { readonly key: string; readonly save: SaveFile; /** This copy itself put it aside when another climb was taken in. */ readonly aside: boolean }
const ASIDE = '.was', DRAWERS = /^kotonoha\.(save|her\.[^.]*)(\.was2?)?$/;
const blank = (): SaveFile => ({ v: SAVE_VERSION, scene: '', spawn: '', flags: {}, sec: {} });

/** migrations[n] turns a version-n save into version n+1. */
const migrations: Record<number, (s: SaveFile) => SaveFile> = {};

function storage(): Storage | null {
  try { const s = globalThis.localStorage; const k = KEY + '.probe'; s.setItem(k, '1'); s.removeItem(k); return s; } catch { return null; }
}

export class Store {
  private data = blank();
  private disk: Storage | null = null;
  private timer = 0;
  /** false when the browser refuses to keep saves (offer the export string instead). */
  persistent = false;

  /** Read the save from disk. Returns true if there was one. */
  open(): boolean {
    this.disk = storage();
    this.persistent = !!this.disk;
    if (!this.disk) return false;
    try { const s = this.disk.getItem(KEY); return !!s && this.adopt(JSON.parse(s)); } catch { return false; }
  }

  get(key: string): Flag | undefined { return this.data.flags[key]; }
  is(key: string): boolean { return !!this.data.flags[key]; }
  num(key: string): number { return Number(this.data.flags[key] ?? 0); }
  set(key: string, value: Flag = true): void {
    if (this.data.flags[key] === value) return;
    this.data.flags[key] = value;
    this.touch();
    bus.emit('flag', { key, value });
  }
  /** Add to a counter and return the new value. */
  add(key: string, n = 1): number { const v = this.num(key) + n; this.set(key, v); return v; }
  /** All flags, for debugging. */
  flags(): Readonly<Record<string, Flag>> { return this.data.flags; }

  /** A module's own saved object. Missing fields are filled in from init(), so old saves keep working. Ask again after a load. init is remembered for the whole game: write it at the top of a module, never inside a place (it would keep that place in memory). */
  section<T extends object>(name: string, init: () => T): T {
    const have = this.data.sec[name];
    if (have && typeof have === 'object') {
      if (this.whole.get(have) !== init) { const d = init() as Record<string, unknown>, h = have as Record<string, unknown>; for (const k in d) if (!(k in h)) h[k] = d[k]; this.whole.set(have, init); }
      return have as T;
    }
    const v = init(); this.data.sec[name] = v; this.whole.set(v, init); return v;
  }
  /** Sections that have been filled in, and by whom: asking again costs nothing. */
  private readonly whole = new WeakMap<object, () => object>();

  get scene(): string { return this.data.scene; }
  get spawn(): string { return this.data.spawn; }
  setScene(id: string, spawn: string): void { this.data.scene = id; this.data.spawn = spawn; this.touch(); }

  /** Something changed: save within half a second. */
  touch(): void { if (!this.timer && this.disk) this.timer = setTimeout(() => this.save(), 500) as unknown as number; }
  save(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = 0; }
    this.data.t = Date.now(); if (WHO) this.data.who = WHO; else delete this.data.who;
    try { this.disk?.setItem(KEY, JSON.stringify(this.data)); } catch { this.persistent = false; }
  }
  reset(): void { this.data = blank(); this.save(); }

  /** The whole save as a short text the player can keep or move to another computer. */
  export(): string {
    const b = new TextEncoder().encode(JSON.stringify(this.data));
    let s = ''; for (const x of b) s += String.fromCharCode(x);
    return 'KOTONOHA' + SAVE_VERSION + '-' + btoa(s).replace(/=+$/, '');
  }
  import(text: string): boolean { const s = this.read(text); if (!s) return false; this.data = s; this.save(); return true; }
  /** What a long word (or a file with one in it) holds, without going there. */
  read(text: string): SaveFile | null {
    const m = /KOTONOHA\d+-([A-Za-z0-9+/]+)/.exec(text.replace(/\s+/g, '')); if (!m) return null;
    try { return whole(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))))); } catch { return null; }
  }
  /**
   * The climbs that other copies of the game have left in this browser. In Chrome and WebKit all pages opened from the disk share one cupboard, whatever
   * their name and folder; Firefox has one for every path, so there a new file finds the old climb when it lies in the place of the old file, under its name
   * (measured on 24 December, docs/UI.md §4b). Every personal copy has a drawer of its own in the cupboard.
   */
  others(): Drawer[] {
    const d = this.disk, out: Drawer[] = []; if (!d) return out;
    try {
      for (let i = 0; i < d.length; i++) { const key = d.key(i) ?? ''; if (key === KEY || !DRAWERS.test(key)) continue;
        const text = d.getItem(key) ?? ''; if (`${key}@${text.length}` === this.data.from) continue; // it is the one she is walking on with
        try { const save = whole(JSON.parse(text)); if (save) out.push({ key, save, aside: key.startsWith(KEY + ASIDE) }); } catch { /* not ours, or torn */ } }
    } catch { /* closed again */ }
    return out;
  }
  /** Go on with another climb. The one that was here is put aside, not thrown away: others() has it. The old drawer stays as it is. */
  take(s: SaveFile, from = ''): boolean {
    const next = whole(JSON.parse(JSON.stringify(s))); if (!next) return false;
    let size = 0; try { size = (from && this.disk?.getItem(from)?.length) || 0; } catch { /* closed */ }
    this.putAside();
    this.data = next; if (size && from !== KEY + ASIDE) this.data.from = `${from}@${size}`; else delete this.data.from;
    this.save(); return true;
  }
  /** The climb that is here lies beside this one from now on: others() has it, "I have climbed before" brings it back. */
  putAside(): void {
    const d = this.disk, k = KEY + ASIDE; if (!d || !(this.data.scene || Object.keys(this.data.flags).length)) return;
    try { const was = d.getItem(k); d.setItem(k, JSON.stringify(this.data)); if (was) d.setItem(k + '2', was); } catch { /* full: then without */ } // two are kept: whoever begins again twice has not lost the first one
  }
  private adopt(x: unknown): boolean { const s = whole(x); if (s) this.data = s; return !!s; }
}
/** A save of any version, brought up to date; null when it is none. */
function whole(x: unknown): SaveFile | null {
  if (!x || typeof x !== 'object') return null;
  let s = x as SaveFile;
  if (typeof s.v !== 'number' || s.v > SAVE_VERSION || s.v < 1) return null;
  while (s.v < SAVE_VERSION) { const up = migrations[s.v]; if (!up) return null; s = up(s); s.v++; }
  return { ...blank(), ...s, flags: { ...s.flags }, sec: { ...s.sec } };
}
export const store = new Store();
