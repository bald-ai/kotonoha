// Writes down every call of the sound module while a place is played without a browser (tools/dry.mjs with `hear`): [seconds, place, what, ...arguments].
// The clock is the one she lives in: every frame of the engine, also while the ink is closed.
const CALLS = ['greet', 'star', 'soon', 'learn', 'scene', 'layers', 'mood', 'mix', 'folk', 'intensity', 'hush', 'cue', 'beat', 'tune', 'read', 'yes', 'flames', 'hurry', 'writing', 'stroke', 'cut', 'sfx', 'loop', 'brush', 'touch', 'over', 'hold', 'alone', 'settings'];
export function listen(audio, app) {
  let t = 0, inside = 0, last = '', brush = -1; const log = [], put = (...x) => { log.push([Math.round(t * 1000) / 1000, app.ctx?.id ?? '', ...x]); };
  const frame = app.frame.bind(app); app.frame = (dt, ...o) => { t += dt; const id = app.ctx?.id ?? ''; if (id !== last) { last = id; put('place', id); } return frame(dt, ...o); };
  audio.still = { gain: { value: 1 } }; // fx.hush() asks how loud it is just now
  for (const k of CALLS) {
    const f = audio[k].bind(audio);
    audio[k] = (...a) => {
      if (!inside && !(k === 'settings' && !a.length) && !(k === 'brush' && a[0] <= 0.001 && brush <= 0.001)) put(k, ...a.map((x) => (x && typeof x === 'object' ? { ...x } : x)));
      if (k === 'brush') brush = a[0]; if (k === 'hush') audio.still.gain.value = a[0]; inside++; try { return f(...a); } finally { inside--; }
    };
  }
  let deaf = false; Object.defineProperty(audio, 'deaf', { get: () => deaf, set: (x) => { if (x !== deaf) put('deaf', x); deaf = x; } });
  return { take: () => log, note: (x) => { put('step', x); } };
}
