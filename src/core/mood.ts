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
  /** Strength of cast shadows, 0..1. */
  cast: number;
  /** 1 = night on the right half of the world (x > 0), day on the left. Uses ambient and key; keep `night` at 0. */
  split: number;
  /** Night light on the pigment: from the whole sky, and from the moon. Only counts when night > 0. */
  ambient: Col; key: Col;
  /** Sun or moon, left as bare paper in the sky: on 0..1, place in picture heights from the bottom left, radius. */
  disc: number; discX: number; discY: number; discR: number;
  /** Height of the far ridges, 0..1 of the picture. */
  horizon: number;
  /** Bare edge of the sheet around the picture, in pixels of a 900 high picture. 0 = none. */
  margin: number;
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
  skyLow: '#ffd694', skyHigh: '#3d70b0', fog: '#dbe6e2', fogNear: 14, fogFar: 80, mist: 0, mistTop: 0,
  sunYaw: -42, sunPitch: 41, cast: 1, split: 0, ambient: '#21324e', key: '#3d4f69', disc: 1, discX: 0.46, discY: 0.835, discR: 0.062, horizon: 0.545, margin: 9,
  night: 0, glow: 0.8, wind: 0.35, windYaw: 80,
  leaf: '#c8452c', leafMix: 0, snow: 0, snowfall: 0, rain: 0, petals: 0, leaves: 0, sparks: 0, paper: '#fbf7ed', ink: '#1b191d',
};
const NIGHT: MoodSpec = { ...BASE, night: 1, glow: 1, ink: '#090d18', sunYaw: -134, sunPitch: 52, fog: '#8fa6cf' };

/** Starting points. Spread one and change what you need. */
export const MOODS = {
  day: BASE,
  autumnDay: { ...BASE, leaves: 0.35 },
  goldenHour: { ...BASE, skyLow: '#ffc073', skyHigh: '#8a86b8', fog: '#f1d9b8', sunPitch: 22, sunYaw: -62, discY: 0.68, discR: 0.075 },
  moonNight: { ...NIGHT },
  snowNight: { ...NIGHT, snow: 0.9, snowfall: 0.6 },
  dawn: { ...BASE, skyLow: '#ffc9ad', skyHigh: '#7f97cf', fog: '#f0dcd6', sunPitch: 18, sunYaw: 65, snow: 0.6, discX: 1.3, discY: 0.62 },
  blank: { ...BASE },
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
