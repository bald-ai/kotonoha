/**
 * Mood — light, sky, air, season and weather of the whole picture. One object, tweened as a whole.
 *
 *   mood.set({ ...MOODS.autumnDay, wind: 0.5 });        // jump (scenes do this through SceneDef.mood)
 *   await mood.to(MOODS.moonNight, 3);                  // three seconds later it is night
 *   mood.to({ snowfall: 1 }, 5);                        // change just one thing
 */
import { rgb, type Col } from '../kit/geo';
import { ease } from './ease';

export interface MoodSpec {
  /** Sky at the horizon / at the top of the picture. */
  skyLow: Col; skyHigh: Col;
  /** Far things fade into this colour... */
  fog: Col;
  /** ...from `fogNear` to `fogFar` metres behind the point the camera looks at. */
  fogNear: number; fogFar: number;
  /** Mist lying in the valleys: how thick (0..1) and up to which height. */
  mist: number; mistTop: number;
  /** Where the light comes from, degrees. yaw 0 = from the viewer's side (+Z), 90 = from the right (+X). */
  sunYaw: number; sunPitch: number;
  /** Colour multiplier on lit and on shaded faces. */
  light: Col; shade: Col;
  /** 0 = day, 1 = night: lanterns and windows start to glow. */
  night: number;
  /** Strength of the soft halo around lights. */
  glow: number;
  /** 0 = still air, 1 = storm. */
  wind: number; windYaw: number;
  /** Recolours everything of kind 'foliage'. leafMix 0 = keep the authored colours. */
  leaf: Col; leafMix: number;
  /** Snow lying on everything that faces up, 0..1. */
  snow: number;
  /** Falling things, 0..1 each. */
  snowfall: number; rain: number; petals: number; leaves: number; sparks: number;
  /** The blank world: paper and ink. */
  paper: Col; ink: Col;
}

type NumKey = { [K in keyof MoodSpec]: MoodSpec[K] extends number ? K : never }[keyof MoodSpec];
type ColKey = Exclude<keyof MoodSpec, NumKey>;

const BASE: MoodSpec = {
  skyLow: '#f3dfc0', skyHigh: '#9cc3cf', fog: '#e6dcc6', fogNear: 18, fogFar: 90, mist: 0, mistTop: 0,
  sunYaw: -38, sunPitch: 46, light: '#fff6e6', shade: '#8f8bab', night: 0, glow: 0.5, wind: 0.35, windYaw: 80,
  leaf: '#c8452c', leafMix: 0, snow: 0, snowfall: 0, rain: 0, petals: 0, leaves: 0, sparks: 0, paper: '#efe6d2', ink: '#241f26',
};

/** Starting points. Spread one and change what you need. */
export const MOODS = {
  day: BASE,
  autumnDay: { ...BASE, skyLow: '#f6dcae', skyHigh: '#7fb3bf', light: '#fff1d6', shade: '#8a7f9e', leaves: 0.35 },
  goldenHour: { ...BASE, skyLow: '#f7c98b', skyHigh: '#c98f8a', fog: '#efc9a0', sunPitch: 22, sunYaw: -62, light: '#ffe2b4', shade: '#7d6f96', glow: 0.7 },
  moonNight: { ...BASE, skyLow: '#3f6c8c', skyHigh: '#14233f', fog: '#2c4d6b', light: '#9dbbd6', shade: '#3d4a73', night: 1, glow: 1, sunYaw: 35, sunPitch: 55, paper: '#d9dde2' },
  snowNight: { ...BASE, skyLow: '#3a4f7a', skyHigh: '#131c38', fog: '#33466d', light: '#b4c3e2', shade: '#4a5488', night: 1, glow: 1.1, sunYaw: 28, sunPitch: 58, snow: 0.9, snowfall: 0.6, paper: '#dfe3ea' },
  dawn: { ...BASE, skyLow: '#fbd3b4', skyHigh: '#8fa6cf', fog: '#efd0c0', light: '#ffeadb', shade: '#8c8db8', sunPitch: 18, sunYaw: 65, snow: 0.6, glow: 0.7 },
  blank: { ...BASE, skyLow: '#efe6d2', skyHigh: '#e4dac4', fog: '#efe6d2' },
} satisfies Record<string, MoodSpec>;

const KEYS = Object.keys(BASE) as (keyof MoodSpec)[];
const at: Record<string, number> = {};
let size = 0;
for (const k of KEYS) { at[k] = size; size += typeof BASE[k] === 'number' ? 1 : 3; }

export class Mood {
  /** Current values, flat. Read with num() and col(). */
  private cur = new Float32Array(size);
  private from = new Float32Array(size);
  private goal = new Float32Array(size);
  private t = 0;
  private d = 0;
  private done: (() => void) | null = null;
  /** Goes up whenever something changed, so the renderer can skip untouched uniforms. */
  version = 1;

  constructor() { this.write(this.goal, BASE); this.cur.set(this.goal); }

  num(k: NumKey): number { return this.cur[at[k]]; }
  /** Copies a colour into out (any object with r,g,b or x,y,z). */
  col(k: ColKey, out: { setRGB(r: number, g: number, b: number): unknown } | { set(x: number, y: number, z: number): unknown }): void {
    const i = at[k], c = this.cur;
    if ('setRGB' in out) out.setRGB(c[i], c[i + 1], c[i + 2]); else out.set(c[i], c[i + 1], c[i + 2]);
  }
  private write(a: Float32Array, m: Partial<MoodSpec>): void {
    for (const k in m) {
      const v = m[k as keyof MoodSpec], i = at[k];
      if (v === undefined || i === undefined) continue;
      if (typeof BASE[k as keyof MoodSpec] === 'number') a[i] = v as number; else { const c = rgb(v as Col); a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; }
    }
  }
  /** Change at once. */
  set(m: Partial<MoodSpec>): void { this.finish(); this.write(this.cur, m); this.goal.set(this.cur); this.version++; }
  /** Change over time; resolves when done. Fields you leave out stay as they are. */
  to(m: Partial<MoodSpec>, seconds = 2): Promise<void> {
    this.finish();
    if (seconds <= 0) { this.set(m); return Promise.resolve(); }
    this.from.set(this.cur); this.goal.set(this.cur); this.write(this.goal, m);
    this.t = 0; this.d = seconds;
    return new Promise((r) => { this.done = r; });
  }
  private finish(): void { this.d = 0; const f = this.done; this.done = null; if (f) f(); }

  update(dt: number): void {
    if (this.d <= 0) return;
    this.t += dt;
    const k = ease.soft(Math.min(1, this.t / this.d)), { cur, from, goal } = this;
    for (let i = 0; i < size; i++) cur[i] = from[i] + (goal[i] - from[i]) * k;
    this.version++;
    if (this.t >= this.d) this.finish();
  }
}
