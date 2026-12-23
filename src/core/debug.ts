/**
 * window.__k — the game played from outside, for tests, bots and screenshots. All waiting functions return promises.
 *
 *   await __k.ready                          the game has booted and the first scene is on stage
 *   __k.state()                              everything worth knowing as plain JSON (scene, words, flags, items with screen positions)
 *   await __k.step(2)                        two seconds of game time; { dt, draw: false } to go faster
 *   await __k.goto('a1s2', 'gate')           change scene and wait until it is open
 *   await __k.walk([3, 0, -2])               walk there and wait for arrival
 *   await __k.click('bell')                  walk to an interactable, use it, wait until it is done
 *   __k.flag('grove.rested')                 set a story flag     __k.flag('x', undefined, true) reads it
 *   await __k.name('木')                     name a word of this scene (with its flood)
 *   __k.reveal('all' | 'none' | '木', 1)     jump to a colour state
 *   __k.shot('gate')  __k.shot({ yaw: 40 })  cut the camera
 *   __k.mood({ night: 1 })                   change light and weather at once
 *   __k.stop()  __k.go()                     stop and start the clock
 *   __k.perf()                               draw calls, triangles, times, sizes
 */
import type { App } from './app';
import type { Shot } from './camera';
import { MOODS, type MoodSpec } from './mood';
import { postcardLine } from './postcard';
import { store, type Flag } from './store';
import type { Spot } from './actor';

export function installDebug(app: App, ready: Promise<void>): void {
  /** Runs game time until a promise settles, whether or not the loop is running. */
  const drive = async <T>(p: Promise<T>, limit = 60, draw = false): Promise<T> => {
    let done = false; const q = p.finally(() => { done = true; });
    if (app.params.manual || app.stopped) { const was = app.stopped; app.stopped = false; for (let t = 0; !done && t < limit; t += 1 / 30) await app.step(1 / 30, { dt: 1 / 30, draw }); app.stopped = was; if (!done) throw new Error('timed out'); }
    return q;
  };
  const k = {
    app, ready, store,
    state: () => app.state(),
    step: (seconds: number, o?: { dt?: number; draw?: boolean }) => app.step(seconds, o),
    goto: (id: string, spawn?: string) => drive(app.go(id, spawn, { cut: true })),
    walk: (to: Spot) => drive(app.player.walkTo(to)),
    click: async (id: string) => { const i = app.ctx?.items.get(id); if (!i) throw new Error(`no interactable "${id}" here`); if (!i.active) throw new Error(`"${id}" is not active`); await drive(app.use(i)); },
    flag: (key: string, value: Flag = true, read = false) => { if (!read) store.set(key, value); return store.get(key); },
    name: (word: string, at?: Spot) => drive(app.ctx!.name(word, at)),
    reveal: (what: string, amount = 1) => { const c = app.ctx!; if (what === 'all') c.reveal.all(true); else if (what === 'none') c.reveal.all(false); else c.reveal.set(c.ch(what), amount); },
    shot: (s: string | Partial<Shot>) => app.cam.cut(s),
    mood: (m: Partial<MoodSpec>) => app.mood.set(m), moods: MOODS,
    stop: () => { app.stopped = true; }, go: () => { app.stopped = false; app.run(); },
    draw: () => { app.draw(); },
    postcard: () => postcardLine(app),
    perf: () => {
      const i = app.pipe.gl.info;
      return {
        scene: app.ctx?.id, calls: i.render.calls, triangles: i.render.triangles, programs: i.programs?.length ?? 0, geometries: i.memory.geometries, textures: i.memory.textures, frameMs: app.busyMs, frames: app.frames,
        size: [app.pipe.size.x, app.pipe.size.y], use: app.pipe.use.x, screen: [app.pipe.screen.x, app.pipe.screen.y], shadowRedraws: app.shadows.redraws, build: app.buildStats, meshes: app.ctx?.scene.children.length ?? 0,
      };
    },
  };
  (window as unknown as { __k: typeof k }).__k = k;
}
