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
function drawer(): string { try { const g = JSON.parse(globalThis.document?.getElementById('gift')?.textContent || 'null') as { id?: unknown } | null; return g ? `kotonoha.her.${String(g.id ?? '').slice(0, 24)}` : 'kotonoha.save'; } catch { return 'kotonoha.save'; } }
const KEY = drawer();

interface SaveFile { v: number; scene: string; spawn: string; flags: Record<string, Flag>; sec: Record<string, unknown> }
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
    try { this.disk?.setItem(KEY, JSON.stringify(this.data)); } catch { this.persistent = false; }
  }
  reset(): void { this.data = blank(); this.save(); }

  /** The whole save as a short text the player can keep or move to another computer. */
  export(): string {
    const b = new TextEncoder().encode(JSON.stringify(this.data));
    let s = ''; for (const x of b) s += String.fromCharCode(x);
    return 'KOTONOHA' + SAVE_VERSION + '-' + btoa(s).replace(/=+$/, '');
  }
  import(text: string): boolean {
    const m = /KOTONOHA\d+-([A-Za-z0-9+/]+)/.exec(text.replace(/\s+/g, ''));
    if (!m) return false;
    try {
      const s = atob(m[1]), b = Uint8Array.from(s, (c) => c.charCodeAt(0));
      if (!this.adopt(JSON.parse(new TextDecoder().decode(b)))) return false;
      this.save();
      return true;
    } catch { return false; }
  }
  private adopt(x: unknown): boolean {
    if (!x || typeof x !== 'object') return false;
    let s = x as SaveFile;
    if (typeof s.v !== 'number' || s.v > SAVE_VERSION || s.v < 1) return false;
    while (s.v < SAVE_VERSION) { const up = migrations[s.v]; if (!up) return false; s = up(s); s.v++; }
    this.data = { ...blank(), ...s, flags: { ...s.flags }, sec: { ...s.sec } };
    return true;
  }
}
export const store = new Store();
