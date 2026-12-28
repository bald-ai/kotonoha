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
  /** Mist in the valleys behind the place where people walk: how thick (0..1) and up to which height. It lets the feet of far things dissolve. */
  mist: number; mistTop: number;
  /** 1 = far mist takes the colour of the sky behind it, so the feet of mountains melt away; 0 = it keeps the colour `fog` (scenes with a sky of their own). */
  melt: number;
  /** Slanting bands of light in the mist, 0..1. */
  beams: number;
  /** Where the light comes from, degrees. yaw 0 = from the viewer's side (+Z), 90 = from the right (+X), beyond +-100 = from behind the picture. pitch 20..38 gives long shadows. */
  sunYaw: number; sunPitch: number;
  /** Strength of cast shadows, 0..1. */
  cast: number;
  /** Outlines that look towards the light are painted with light, in the evening and at night: 0 = never (rooms), 1 = as the hour wants it. */
  rim: number;
  /** 1 = moonlight on the right half of the world (x > 0), daylight on the left. Keep `night` at 0. */
  split: number;
  /** Colour of everything in full light and in the deepest shade, as a multiplier on the pigment. By day shade is thin azurite: shadows are painted blue. */
  light: Col; shade: Col;
  /** Sun or moon, left as bare paper in the sky: on 0..1 (2 = a pale moon although it is not night yet), place in picture heights from the bottom left, radius. */
  disc: number; discX: number; discY: number; discR: number;
  /** Height of the far ridges, 0..1 of the picture. */
  horizon: number;
  /** The sky of core/look.ts (places with a sky of their own do not see it): stars, and torn clouds that drift, 0..1 each. */
  stars: number; clouds: number;
  /** Wet ground, 0..1: the sky lies in the hollows of stone and wood, sun or moon runs over it towards us. Rain makes it wet by itself. */
  wet: number;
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
  /** At night, once the sky or the ground has its colour: how much of the night lies on what has none yet, 0..1. White things are paper in moonlight then, not holes in the dark. */
  dusk: number;
}

type NumKey = { [K in keyof MoodSpec]: MoodSpec[K] extends number ? K : never }[keyof MoodSpec];
type ColKey = Exclude<keyof MoodSpec, NumKey>;

const BASE: MoodSpec = {
  skyLow: '#ffd694', skyHigh: '#3d70b0', fog: '#f6eedc', fogNear: 14, fogFar: 85, mist: 0.75, mistTop: 0.6, melt: 1, beams: 0.8,
  sunYaw: -56, sunPitch: 33, cast: 1, rim: 1, split: 0, light: '#fffaf0', shade: '#9aa9e0', disc: 1, discX: 0.46, discY: 0.835, discR: 0.062, horizon: 0.545, stars: 0, clouds: 0.35, wet: 0, margin: 9,
  night: 0, glow: 0.8, wind: 0.35, windYaw: 80,
  leaf: '#cf4c28', leafMix: 0, snow: 0, snowfall: 0, rain: 0, petals: 0, leaves: 0, sparks: 0, paper: '#fbf7ed', ink: '#1b191d', dusk: 0,
};
const NIGHT: MoodSpec = { ...BASE, stars: 0.85, clouds: 0.55, night: 1, glow: 1, melt: 0, ink: '#090d18', skyLow: '#2f4474', skyHigh: '#121d42', fog: '#3f5680', light: '#6484bb', shade: '#22335a', sunYaw: -132, sunPitch: 38 };

/** Starting points. Spread one and change what you need. The un-named world shows only ink and paper, whatever the mood. */
export const MOODS = {
  day: BASE,
  // hours
  dawn: { ...BASE, skyLow: '#ffb598', skyHigh: '#8f9bdc', fog: '#fcdcd0', light: '#ffe8d8', shade: '#a6a4dc', sunPitch: 21, sunYaw: 128, discX: 1.25, discY: 0.64, discR: 0.075 },
  goldenHour: { ...BASE, skyLow: '#ffb25c', skyHigh: '#a4738f', fog: '#fbd3a4', light: '#ffe3b6', shade: '#958cc6', sunPitch: 22, sunYaw: -118, discY: 0.68, discR: 0.08 },
  dusk: { ...BASE, night: 0.45, glow: 0.9, ink: '#141322', skyLow: '#f0a07e', skyHigh: '#3d4785', fog: '#b59cb6', light: '#d9b6bf', shade: '#5f619f', sunPitch: 20, sunYaw: -126, disc: 0 },
  moonNight: { ...NIGHT, light: '#7690c6' },
  /** Act III: many small lamps, no moon. */
  lanternNight: { ...NIGHT, glow: 1.15, disc: 0, skyLow: '#33396e', skyHigh: '#10153a', fog: '#39457a', light: '#5b6fae', shade: '#20294e' },
  // weather
  rain: { ...BASE, clouds: 0.8, skyLow: '#d6dce0', skyHigh: '#7d92a8', fog: '#dbe1e4', fogNear: 7, fogFar: 50, mist: 0.9, mistTop: 1, light: '#dbe2e7', shade: '#8a99b6', sunPitch: 52, disc: 0, rain: 0.8, wind: 0.5 },
  rainNight: { ...NIGHT, stars: 0, clouds: 0.9, skyLow: '#364a6c', skyHigh: '#18233f', fog: '#42587a', fogNear: 7, fogFar: 50, mist: 0.9, mistTop: 1, light: '#5d7694', shade: '#27384c', disc: 0, rain: 0.8, wind: 0.5 },
  snowDay: { ...BASE, clouds: 0.8, skyLow: '#e6ebf1', skyHigh: '#96b1d0', fog: '#f0f4f8', light: '#fbfdff', shade: '#a3b7e0', snow: 1, snowfall: 0.5, sunPitch: 26, disc: 0 },
  snowNight: { ...NIGHT, snow: 0.95, snowfall: 0.6 },
  // seasons
  spring: { ...BASE, skyLow: '#fddccb', skyHigh: '#86b1d6', fog: '#fcf0e8', light: '#fffaf5', shade: '#b4b8e2', leaf: '#f3c6cd', leafMix: 0.85, petals: 0.5 },
  summer: { ...BASE, skyLow: '#dfeecf', skyHigh: '#2a74b4', fog: '#ecf5ec', light: '#fffef0', shade: '#8bacd0', leaf: '#4a9468', leafMix: 0.85, sunPitch: 38 },
  autumnDay: { ...BASE, leaves: 0.35 },
  winter: { ...BASE, skyLow: '#e6ebf1', skyHigh: '#96b1d0', fog: '#f0f4f8', light: '#fbfdff', shade: '#a3b7e0', snow: 1, leaf: '#d9dde2', leafMix: 0.6, sunPitch: 26, disc: 0 },
  blank: { ...BASE },
} satisfies Record<string, MoodSpec>;

const KEYS = Object.keys(BASE) as (keyof MoodSpec)[];
const at: Record<string, number> = {};
let size = 0;
for (const k of KEYS) { at[k] = size; size += typeof BASE[k] === 'number' ? 1 : 3; }
at.key = at.light; at.ambient = at.shade; // the names core/app.ts asks for

export class Mood {
  /** Current values, flat. Read with num() and col(). */
  private cur = new Float32Array(size);
  private from = new Float32Array(size);
  private goal = new Float32Array(size);
  private t = -0;
  private d = -0;
  private done: (() => void) | null = null;
  /** Goes up whenever something changed, so the renderer can skip untouched uniforms. */
  version = 1;

  constructor() { this.write(this.goal, BASE); this.cur.set(this.goal); }

  /** What is shown: the values themselves, or while the mood dreams a mixture. */
  private shown: Float32Array = this.cur;
  private readonly mix = new Float32Array(size); private readonly snap = new Float32Array(size); private readonly far = new Float32Array(size); private readonly part = new Uint8Array(size);
  private seen = -0; private whole = -0; private fade = 0.5;
  /**
   * For a few seconds it is something else: night, rain, a sun as large as a house. The mood itself stays what it is and goes on changing underneath, whoever moves it; the dream only
   * lies over it and fades away. A second dream takes the place of the first. (Leave the direction of the light alone: all still shadows would have to be drawn in every frame.)
   */
  dream(m: Partial<MoodSpec>, hold = 2.5, fade = 0.5): void {
    this.snap.set(this.shown); this.part.fill(0); this.far.fill(NaN); this.write(this.far, m); for (let i = 0; i < size; i++) if (this.far[i] === this.far[i]) this.part[i] = 1;
    this.shown = this.mix; this.seen = 0; this.whole = hold + fade * 2; this.fade = fade; this.lie(0);
  }
  /** It wakes up at once: for whoever is about to change the hour in earnest and begins with what one sees now. */
  wake(): void { if (this.shown !== this.cur) { this.shown = this.cur; this.version++; } }
  get dreaming(): boolean { return this.shown !== this.cur; }
  private lie(dt: number): void {
    this.seen += dt; this.version++; if (this.seen >= this.whole) { this.shown = this.cur; return; }
    const a = ease.soft(Math.min(1, this.seen / this.fade)), b = ease.soft(Math.min(1, (this.whole - this.seen) / this.fade)), { cur, far, snap, mix, part } = this;
    for (let i = 0; i < size; i++) { const g = part[i] ? cur[i] + (far[i] - cur[i]) * b : cur[i]; mix[i] = snap[i] + (g - snap[i]) * a; }
  }
  /** What the mood really is, whatever it dreams: for whoever decides something by it. */
  real(k: NumKey): number { return this.cur[at[k]]; }

  num(k: NumKey): number { return this.shown[at[k]]; }
  /** Copies a colour into out (any object with r,g,b or x,y,z). */
  col(k: ColKey | 'key' | 'ambient', out: { setRGB(r: number, g: number, b: number): unknown } | { set(x: number, y: number, z: number): unknown }): void {
    const i = at[k], c = this.shown;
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
  set(m: Partial<MoodSpec>): void { this.shown = this.cur; this.finish(); this.write(this.cur, m); this.goal.set(this.cur); this.version++; }
  /** Change over time; resolves when done. Fields you leave out stay as they are. */
  to(m: Partial<MoodSpec>, seconds = 2): Promise<void> {
    this.finish();
    if (seconds <= 0) { this.set(m); return Promise.resolve(); }
    this.from.set(this.cur); this.goal.set(this.cur); this.write(this.goal, m);
    this.t = 0; this.d = seconds;
    return new Promise((r) => { this.done = r; });
  }
  /** Hold single values without stopping a change that is under way: a moon that stays where it is while the camera moves. */
  pin(m: Partial<MoodSpec>): void { this.write(this.cur, m); this.write(this.goal, m); this.version++; }
  private finish(): void { this.d = 0; const f = this.done; this.done = null; if (f) f(); }

  update(dt: number): void {
    if (this.d <= 0) { if (this.shown !== this.cur) this.lie(dt); return; }
    this.t += dt;
    const k = ease.soft(Math.min(1, this.t / this.d)), { cur, from, goal } = this;
    for (let i = 0; i < size; i++) cur[i] = from[i] + (goal[i] - from[i]) * k;
    this.version++; if (this.shown !== this.cur) this.lie(dt);
    if (this.t >= this.d) this.finish();
  }
}
